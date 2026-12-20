/**
 * Módulo do professor · utilidades comuns da camada de serviços.
 *
 * - `exigirTitularVigente`: escrita reservada ao professor titular vigente da
 *   Jornada (ESC-03 e afins). Substituto, Coordenação e Direção recebem E-PERM
 *   (E5 v1.6: o registro pedagógico é do titular).
 * - `comChaveOperacao`: idempotência pela chave de operação (E-DUP quando a
 *   chave já foi usada em outra operação ou por outro ator).
 * - `registrarEvento`: evento de atividade da linha do tempo (ESC-60), na
 *   mesma transação do ato de origem.
 */
import type { Executor } from "../../db/conexao.ts";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { normalizarData } from "../../../domain/classificacao-curricular.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";

const NEGADO = "Acesso não autorizado.";

export async function titularVigente(
  db: Executor,
  profissionalId: string,
  jornadaId: string,
): Promise<boolean> {
  const r = await db.query(
    `SELECT 1 FROM periodo_titularidade
      WHERE jornada_id = $1 AND profissional_id = $2 AND tipo = 'titular'
        AND inicio <= larmonia_hoje() AND (fim IS NULL OR fim >= larmonia_hoje())
      LIMIT 1`,
    [jornadaId, profissionalId],
  );
  return (r.rowCount ?? 0) > 0;
}

export async function exigirTitularVigente(
  db: Executor,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<void> {
  garantirSessaoApta(sessao);
  if (
    !jornadaId ||
    !temCompetencia(sessao, "professor") ||
    !(await titularVigente(db, sessao.profissionalId, jornadaId))
  )
    throw erro("E-PERM", NEGADO);
}

export async function hoje(db: Executor): Promise<string> {
  return (await db.query<{ d: string }>(`SELECT larmonia_hoje()::text AS d`)).rows[0].d;
}

/**
 * Idempotência: devolve o resultado anterior (`repetida: true`) quando a
 * chave já foi usada nesta operação pelo mesmo ator; senão executa e grava.
 */
export async function comChaveOperacao<T extends object>(
  tx: Executor,
  chave: string,
  operacao: string,
  atorId: string,
  fn: () => Promise<T>,
): Promise<T & { repetida: boolean }> {
  if (!chave?.trim()) throw erro("E-VAL", "Chave de operação ausente.");
  const anterior = await tx.query<{ operacao: string; ator_id: string; resultado: T }>(
    `SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`,
    [chave],
  );
  if (anterior.rowCount) {
    const a = anterior.rows[0];
    if (a.operacao !== operacao || a.ator_id !== atorId)
      throw erro("E-DUP", "Chave de operação já usada em outra operação.");
    return { ...a.resultado, repetida: true };
  }
  const resultado = await fn();
  await tx.query(
    `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
    [chave, operacao, atorId, JSON.stringify(resultado)],
  );
  return { ...resultado, repetida: false };
}

/** ESC-60 · evento de atividade em nome do autor do ato de origem. */
export async function registrarEvento(
  tx: Executor,
  e: {
    titulo: string;
    texto: string;
    autorId: string;
    operacao: string;
    referenciaId?: string | null;
    jornadas: string[];
  },
): Promise<string> {
  const id = (
    await tx.query<{ id: string }>(
      `INSERT INTO evento_atividade (titulo, texto, autor_id, operacao, referencia_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [e.titulo, e.texto ?? "", e.autorId, e.operacao, e.referenciaId ?? null],
    )
  ).rows[0].id;
  for (const j of new Set(e.jornadas))
    await tx.query(
      `INSERT INTO evento_atividade_jornada (evento_id, jornada_id) VALUES ($1, $2)`,
      [id, j],
    );
  return id;
}

/** Texto obrigatório, sem espaços nas pontas. */
export function textoObrigatorio(v: unknown, mensagem: string): string {
  const t = typeof v === "string" ? v.trim() : "";
  if (!t) throw erro("E-VAL", mensagem);
  return t;
}

/** Data AAAA-MM-DD existente no calendário. */
export function dataValida(v: unknown, mensagem: string): string {
  const t = typeof v === "string" ? v.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || normalizarData(t) !== t) throw erro("E-VAL", mensagem);
  return t;
}

/**
 * Quem dá a aula da Jornada na data: o substituto, se houver substituição
 * vigente nessa data; senão, o titular vigente nessa data. `null` sem nenhum.
 */
export async function responsavelNaData(
  db: Executor,
  jornadaId: string,
  data: string,
): Promise<{ profissionalId: string; tipo: "titular" | "substituicao" } | null> {
  const r = await db.query<{ profissionalId: string; tipo: "titular" | "substituicao" }>(
    `SELECT profissional_id AS "profissionalId", tipo FROM periodo_titularidade
      WHERE jornada_id = $1 AND tipo IN ('titular', 'substituicao')
        AND inicio <= $2::date AND (fim IS NULL OR fim >= $2::date)
      ORDER BY tipo = 'substituicao' DESC, inicio DESC
      LIMIT 1`,
    [jornadaId, data],
  );
  return r.rows[0] ?? null;
}

export interface OcorrenciaLida {
  id: string;
  data: string;
  horaInicio: string;
  horaFim: string | null;
  tipo: string;
  descricao: string;
  cancelada: boolean;
  participantes: { jornadaId: string; pessoaNome: string; descricao: string }[];
}

export async function lerOcorrencia(db: Executor, id: string): Promise<OcorrenciaLida | null> {
  const o = (
    await db.query<Omit<OcorrenciaLida, "participantes">>(
      `SELECT id, data::text AS data, to_char(hora_inicio, 'HH24:MI') AS "horaInicio",
              to_char(hora_fim, 'HH24:MI') AS "horaFim", tipo, descricao, cancelada
         FROM ocorrencia_aula WHERE id = $1`,
      [id],
    )
  ).rows[0];
  if (!o) return null;
  const p = await db.query<{ jornadaId: string; pessoaNome: string; descricao: string }>(
    `SELECT op.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", j.descricao
       FROM ocorrencia_participante op
       JOIN jornada j ON j.id = op.jornada_id JOIN pessoa pe ON pe.id = j.pessoa_id
      WHERE op.ocorrencia_id = $1 ORDER BY pe.nome, j.id`,
    [id],
  );
  return { ...o, participantes: p.rows };
}

/**
 * Papel de quem consulta na ocorrência: responsável na data por todas as
 * Jornadas participantes (titular ou substituto). `null` quando não é.
 */
export async function papelNaOcorrencia(
  db: Executor,
  profissionalId: string,
  o: OcorrenciaLida,
): Promise<"titular" | "substituicao" | null> {
  if (!o.participantes.length) return null;
  let papel: "titular" | "substituicao" | null = null;
  for (const p of o.participantes) {
    const r = await responsavelNaData(db, p.jornadaId, o.data);
    if (!r || r.profissionalId !== profissionalId) return null;
    if (papel && papel !== r.tipo) return null;
    papel = r.tipo;
  }
  return papel;
}
