/**
 * ESC-13 · Orientações pedagógicas gerais aplicáveis à Jornada e leitura
 * pelo professor (EN-31, P-03).
 *
 * - Aplicável: mesmo núcleo da Jornada e, quando definidos, mesma etapa,
 *   mesma disciplina do Emusys ou a própria Jornada. Escopos compatíveis são
 *   cumulativos (geral e individual aparecem juntas).
 * - Vale a versão mais recente; versões anteriores ficam preservadas.
 * - Leitura: o professor vigente registra que leu a versão vigente. Não é
 *   confirmação de recebimento. Nova versão volta a aparecer como novidade.
 * - Coordenação do núcleo e Direção leem as orientações da Jornada; só o
 *   professor registra leitura.
 * - `orientacoesVigentes` também dá o retrato das orientações no primeiro
 *   registro da aula (ESC-01).
 */
import type pg from "pg";
import {
  autorizarLeituraCategoria,
  garantirSessaoApta,
  temCompetencia,
} from "../../autorizacao/politica.ts";
import type { Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";

const NEGADO = "Acesso não autorizado.";

export interface OrientacaoAplicavel {
  orientacaoId: string;
  versao: number;
  /** Assunto da versão (sem ele, o rótulo pela origem). */
  titulo: string | null;
  texto: string;
  origem: "coordenacao" | "direcao";
  autorNome: string;
  publicadaEm: string;
  escopo: { etapa: string | null; disciplinaEmusysId: string | null; individual: boolean };
}

export async function orientacoesVigentes(
  db: Executor,
  jornadaId: string,
): Promise<OrientacaoAplicavel[]> {
  const r = await db.query<OrientacaoAplicavel & { etapa: string | null; disc: string | null; ind: boolean }>(
    `SELECT o.id AS "orientacaoId", v.versao, v.titulo, v.texto, COALESCE(v.origem, o.origem) AS origem,
            p.nome_exibicao AS "autorNome",
            to_char(v.publicada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "publicadaEm",
            o.etapa, o.disciplina_emusys_id AS disc, o.jornada_id IS NOT NULL AS ind
       FROM jornada j
       JOIN orientacao_geral o ON o.nucleo_id = j.nucleo_id
        AND (o.etapa IS NULL OR o.etapa = j.etapa)
        AND (o.disciplina_emusys_id IS NULL OR o.disciplina_emusys_id = j.disciplina_emusys_id)
        AND (o.jornada_id IS NULL OR o.jornada_id = j.id)
       JOIN LATERAL (SELECT versao, titulo, texto, origem, autor_id, publicada_em FROM orientacao_geral_versao
                      WHERE orientacao_id = o.id ORDER BY versao DESC LIMIT 1) v ON true
       JOIN profissional p ON p.id = v.autor_id
      WHERE j.id = $1
      ORDER BY v.publicada_em DESC, o.id`,
    [jornadaId],
  );
  return r.rows.map(({ etapa, disc, ind, ...x }) => ({
    ...x,
    escopo: { etapa, disciplinaEmusysId: disc, individual: ind },
  }));
}

export async function listarOrientacoes(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<(OrientacaoAplicavel & { lida: boolean })[]> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const lidas = new Set(
    (
      await db.query<{ k: string }>(
        `SELECT orientacao_id || ':' || versao AS k FROM leitura_orientacao
          WHERE jornada_id = $1 AND profissional_id = $2`,
        [jornadaId, sessao.profissionalId],
      )
    ).rows.map((x) => x.k),
  );
  return (await orientacoesVigentes(db, jornadaId)).map((o) => ({
    ...o,
    lida: lidas.has(o.orientacaoId + ":" + o.versao),
  }));
}

export async function registrarLeituraOrientacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { jornadaId: string; orientacaoId: string; versao: number },
): Promise<{ lida: true }> {
  garantirSessaoApta(sessao);
  const vigente = temCompetencia(sessao, "professor")
    ? await db.query(
        `SELECT 1 FROM periodo_titularidade
          WHERE jornada_id = $1 AND profissional_id = $2 AND tipo IN ('titular', 'substituicao')
            AND inicio <= larmonia_hoje() AND (fim IS NULL OR fim >= larmonia_hoje()) LIMIT 1`,
        [p?.jornadaId, sessao.profissionalId],
      )
    : { rowCount: 0 };
  if (!vigente.rowCount) throw erro("E-PERM", NEGADO);
  const o = (await orientacoesVigentes(db, p.jornadaId)).find((x) => x.orientacaoId === p.orientacaoId);
  if (!o) throw erro("E-PERM", NEGADO);
  if (o.versao !== p.versao)
    throw erro("E-VER", "A orientação mudou. Reabra para ler a versão mais recente.");
  await db.query(
    `INSERT INTO leitura_orientacao (orientacao_id, jornada_id, profissional_id, versao)
     VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
    [p.orientacaoId, p.jornadaId, sessao.profissionalId, p.versao],
  );
  return { lida: true };
}
