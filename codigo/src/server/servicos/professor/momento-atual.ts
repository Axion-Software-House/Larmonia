/**
 * ESC-03 · Momento Atual da Jornada (EN-12, P-05).
 *
 * - Escrita: só o professor titular vigente da Jornada (inventário D-PD-20,
 *   ESC-03: "Titular da Jornada"). Substituto, Coordenação e Direção leem.
 * - Seis campos obrigatórios, na ordem da P-05: objetivo, foco atual,
 *   conteúdos e repertório, estratégias, cuidados pedagógicos e próxima
 *   revisão (data).
 * - Cada gravação é uma nova versão; a anterior vai para o histórico, que
 *   nunca é reescrito (trigger só inclusão). A vigente é a de maior versão.
 * - Versão esperada: a versão do Momento Atual que a tela mostrou (0 quando
 *   ainda não há). Diferente: E-VER.
 * - Chave de operação, auditoria referencial (sem o texto, categoria B) e
 *   evento "Momento Atual revisado" na linha do tempo (ESC-60).
 * - Revisão pendente: próxima revisão na data de referência ou antes.
 */
import type pg from "pg";
import { autorizarLeituraCategoria } from "../../autorizacao/politica.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import {
  comChaveOperacao,
  dataValida,
  exigirTitularVigente,
  hoje,
  registrarEvento,
  textoObrigatorio,
} from "./comum.ts";

const OPERACAO = "momento-atual.esc-03";

export interface CamposMomento {
  objetivo: string;
  focoAtual: string;
  conteudos: string;
  estrategias: string;
  cuidados: string;
  /** AAAA-MM-DD */
  proximaRevisao: string;
}

export interface VersaoMomento extends CamposMomento {
  id: string;
  versao: number;
  autorId: string;
  autorNome: string;
  dataReferencia: string;
  registradoEm: string;
}

export interface LeituraMomento {
  vigente: VersaoMomento | null;
  /** Versões anteriores, da mais recente para a mais antiga. */
  historico: VersaoMomento[];
  /** Próxima revisão na data de referência ou antes. */
  revisaoPendente: boolean;
  dataReferencia: string;
}

export async function lerMomentoAtual(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<LeituraMomento> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const r = await db.query<VersaoMomento>(
    `SELECT m.id, m.versao, m.objetivo, m.foco_atual AS "focoAtual", m.conteudos,
            m.estrategias, m.cuidados, m.proxima_revisao::text AS "proximaRevisao",
            m.autor_id AS "autorId", p.nome_exibicao AS "autorNome",
            m.data_referencia::text AS "dataReferencia",
            to_char(m.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM momento_atual m JOIN profissional p ON p.id = m.autor_id
      WHERE m.jornada_id = $1
      ORDER BY m.versao DESC`,
    [jornadaId],
  );
  const dataReferencia = await hoje(db);
  const [vigente = null, ...historico] = r.rows;
  return {
    vigente,
    historico,
    revisaoPendente: !!vigente && vigente.proximaRevisao <= dataReferencia,
    dataReferencia,
  };
}

export interface PedidoMomento {
  jornadaId: string;
  /** Versão do Momento Atual exibida (0 quando ainda não havia). */
  versaoEsperada: number;
  chaveOperacao: string;
  campos: CamposMomento;
}

export interface ResultadoMomento {
  momentoId: string;
  versao: number;
}

export async function registrarMomentoAtual(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoMomento,
): Promise<ResultadoMomento & { repetida: boolean }> {
  const c = p?.campos;
  const campos: CamposMomento = {
    objetivo: textoObrigatorio(c?.objetivo, "Informe o objetivo."),
    focoAtual: textoObrigatorio(c?.focoAtual, "Informe o foco atual."),
    conteudos: textoObrigatorio(c?.conteudos, "Informe os conteúdos e o repertório."),
    estrategias: textoObrigatorio(c?.estrategias, "Informe as estratégias."),
    cuidados: textoObrigatorio(c?.cuidados, "Informe os cuidados pedagógicos."),
    proximaRevisao: dataValida(c?.proximaRevisao, "Informe a data da próxima revisão."),
  };
  if (!Number.isInteger(p.versaoEsperada) || p.versaoEsperada < 0)
    throw erro("E-VAL", "Versão esperada inválida.");
  await exigirTitularVigente(db, sessao, p.jornadaId);
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, OPERACAO, ator, async () => {
      // Serializa as gravações da mesma Jornada.
      await tx.query(`SELECT 1 FROM jornada WHERE id = $1 FOR UPDATE`, [p.jornadaId]);
      // A titularidade é conferida de novo dentro da transação.
      await exigirTitularVigente(tx, sessao, p.jornadaId);
      const atual =
        (
          await tx.query<{ v: number | null }>(
            `SELECT max(versao) AS v FROM momento_atual WHERE jornada_id = $1`,
            [p.jornadaId],
          )
        ).rows[0].v ?? 0;
      if (atual !== p.versaoEsperada)
        throw erro(
          "E-VER",
          "O Momento Atual mudou depois da leitura. Reabra a tela para conferir a versão mais recente.",
        );
      const versao = atual + 1;
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO momento_atual (jornada_id, versao, objetivo, foco_atual, conteudos,
             estrategias, cuidados, proxima_revisao, autor_id, data_referencia)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date, $9, larmonia_hoje()) RETURNING id`,
          [
            p.jornadaId,
            versao,
            campos.objetivo,
            campos.focoAtual,
            campos.conteudos,
            campos.estrategias,
            campos.cuidados,
            campos.proximaRevisao,
            ator,
          ],
        )
      ).rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'momento_atual', $3, $4, $5, 'B', $6)`,
        [ator, OPERACAO, id, atual || null, versao, JSON.stringify({ jornada: p.jornadaId })],
      );
      await registrarEvento(tx, {
        titulo: "Momento Atual revisado",
        texto: campos.objetivo,
        autorId: ator,
        operacao: OPERACAO,
        referenciaId: id,
        jornadas: [p.jornadaId],
      });
      return { momentoId: id, versao };
    }),
  );
}
