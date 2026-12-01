/**
 * F1.3 · Competências vigentes da conta (EN-07) e exigência de segundo fator
 * (D5). A data de referência é sempre a do servidor do banco (`current_date`),
 * nunca a do processo nem a do navegador.
 */
import type { Executor } from "../db/conexao.ts";

export const COMPETENCIAS = ["direcao", "coordenacao", "professor"] as const;
export type Competencia = (typeof COMPETENCIAS)[number];

/** D5: segundo fator obrigatório para Direção e Coordenação. */
export const EXIGEM_SEGUNDO_FATOR: readonly Competencia[] = Object.freeze([
  "direcao",
  "coordenacao",
]);

export const exigeSegundoFator = (cs: readonly Competencia[]) =>
  cs.some((c) => EXIGEM_SEGUNDO_FATOR.includes(c));

export const ehCompetencia = (v: unknown): v is Competencia =>
  typeof v === "string" && (COMPETENCIAS as readonly string[]).includes(v);

export async function competenciasVigentes(
  db: Executor,
  contaId: string,
): Promise<Competencia[]> {
  const r = await db.query<{ competencia: Competencia }>(
    `SELECT DISTINCT competencia FROM competencia_conta
      WHERE conta_id = $1 AND inicio <= current_date
        AND (fim IS NULL OR fim >= current_date)
      ORDER BY competencia`,
    [contaId],
  );
  return r.rows.map((x) => x.competencia);
}
