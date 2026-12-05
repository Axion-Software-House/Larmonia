/**
 * ESC-37 · Publicar orientação pedagógica geral (C-05; GOV-03; DI-03).
 *
 * Regras do formulário existente da C-05, no servidor:
 * - destino: núcleo e, quando definidos, etapa, disciplina do Emusys ou uma
 *   Jornada específica. Nulos valem para todos dentro do núcleo;
 * - Coordenação só publica para destinos nos seus núcleos (GOV-03); Direção,
 *   em todos. A origem de cada versão é o contexto de atuação (A6.2);
 * - a combinação precisa ter destinatários (ao menos uma Jornada);
 * - nova publicação no mesmo destino é nova versão (versão esperada); as
 *   anteriores ficam preservadas e a leitura do professor volta a ser
 *   novidade (ESC-13);
 * - assunto opcional: sem ele, o rótulo pela origem ("Orientação da
 *   Coordenação" ou "Orientação da Direção", `domain/guidance.ts`).
 *
 * Grupo (dupla ou turma) do protótipo ainda não existe no servidor: fica
 * fora até a agenda ter o grupo como entidade.
 */
import type pg from "pg";
import { guidanceLabel } from "../../../domain/guidance.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao } from "../professor/comum.ts";
import { atuacaoNoNucleo, nucleosDaGestao, textoObrigatorio } from "./comum.ts";

export const SEM_DESTINATARIOS = "Esta combinação não possui destinatários. Revise os filtros.";

export interface PedidoOrientacao {
  chaveOperacao: string;
  nucleoId: string;
  etapa?: string | null;
  disciplinaEmusysId?: string | null;
  jornadaId?: string | null;
  titulo?: string;
  texto: string;
  /** 0 para destino novo; senão a versão vigente lida. */
  versaoEsperada: number;
  atuacao?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const opcional = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export async function publicarOrientacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoOrientacao,
): Promise<{ orientacaoId: string; versao: number; repetida: boolean }> {
  const texto = textoObrigatorio(p?.texto, "Escreva a orientação para os professores.");
  if (!Number.isInteger(p.versaoEsperada) || p.versaoEsperada < 0)
    throw erro("E-VAL", "Versão esperada inválida.");
  const destino = {
    nucleo: String(p.nucleoId ?? ""),
    etapa: opcional(p.etapa),
    disciplina: opcional(p.disciplinaEmusysId),
    jornada: opcional(p.jornadaId),
  };
  if (destino.jornada && !UUID.test(destino.jornada)) throw erro("E-VAL", SEM_DESTINATARIOS);
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "orientacao.esc-37", ator, async () => {
      const origem = await atuacaoNoNucleo(tx, sessao, destino.nucleo || null, p.atuacao);
      const alvo = await tx.query(
        `SELECT 1 FROM jornada
          WHERE nucleo_id = $1 AND ($2::text IS NULL OR etapa = $2)
            AND ($3::text IS NULL OR disciplina_emusys_id = $3) AND ($4::uuid IS NULL OR id = $4)
          LIMIT 1`,
        [destino.nucleo, destino.etapa, destino.disciplina, destino.jornada],
      );
      if (!alvo.rowCount) throw erro("E-VAL", SEM_DESTINATARIOS);
      // Um destino por combinação: trava a combinação até o fim da transação.
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
        ["orientacao", destino.nucleo, destino.etapa, destino.disciplina, destino.jornada].join("|"),
      ]);
      const atual = (
        await tx.query<{ id: string; versao: number }>(
          `SELECT o.id, COALESCE(max(v.versao), 0)::int AS versao
             FROM orientacao_geral o LEFT JOIN orientacao_geral_versao v ON v.orientacao_id = o.id
            WHERE o.nucleo_id = $1 AND o.etapa IS NOT DISTINCT FROM $2
              AND o.disciplina_emusys_id IS NOT DISTINCT FROM $3 AND o.jornada_id IS NOT DISTINCT FROM $4::uuid
            GROUP BY o.id ORDER BY o.criada_em, o.id LIMIT 1`,
          [destino.nucleo, destino.etapa, destino.disciplina, destino.jornada],
        )
      ).rows[0];
      if ((atual?.versao ?? 0) !== p.versaoEsperada)
        throw erro("E-VER", "A orientação deste destino mudou depois da leitura. Reabra antes de publicar.");
      const id =
        atual?.id ??
        (
          await tx.query<{ id: string }>(
            `INSERT INTO orientacao_geral (nucleo_id, etapa, disciplina_emusys_id, jornada_id, origem, criada_por)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
            [destino.nucleo, destino.etapa, destino.disciplina, destino.jornada, origem, ator],
          )
        ).rows[0].id;
      const versao = (atual?.versao ?? 0) + 1;
      await tx.query(
        `INSERT INTO orientacao_geral_versao (orientacao_id, versao, texto, titulo, origem, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, versao, texto, opcional(p.titulo) ?? guidanceLabel({ origin: origem }), origem, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'orientacao.esc-37', 'orientacao_geral', $2, $3, $4, 'B', $5)`,
        [ator, id, atual?.versao || null, versao, JSON.stringify({ nucleo: destino.nucleo, origem })],
      );
      return { orientacaoId: id, versao };
    }),
  );
}

export interface OrientacaoPublicada {
  orientacaoId: string;
  nucleoId: string;
  etapa: string | null;
  disciplinaEmusysId: string | null;
  jornadaId: string | null;
  versao: number;
  titulo: string | null;
  texto: string;
  origem: "coordenacao" | "direcao";
  autorNome: string;
  publicadaEm: string;
}

/** Orientações publicadas nos núcleos da gestão, com a versão vigente. */
export async function listarOrientacoesPublicadas(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<OrientacaoPublicada[]> {
  const nucleos = await nucleosDaGestao(db, sessao);
  const r = await db.query<OrientacaoPublicada>(
    `SELECT o.id AS "orientacaoId", o.nucleo_id AS "nucleoId", o.etapa,
            o.disciplina_emusys_id AS "disciplinaEmusysId", o.jornada_id AS "jornadaId",
            v.versao, v.titulo, v.texto, COALESCE(v.origem, o.origem) AS origem,
            p.nome_exibicao AS "autorNome",
            to_char(v.publicada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "publicadaEm"
       FROM orientacao_geral o
       JOIN LATERAL (SELECT versao, titulo, texto, origem, autor_id, publicada_em FROM orientacao_geral_versao
                      WHERE orientacao_id = o.id ORDER BY versao DESC LIMIT 1) v ON true
       JOIN profissional p ON p.id = v.autor_id
      WHERE ($1::text[] IS NULL OR o.nucleo_id = ANY($1))
      ORDER BY v.publicada_em DESC, o.id`,
    [nucleos],
  );
  return r.rows;
}
