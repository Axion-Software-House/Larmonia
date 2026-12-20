/**
 * F1.3 · Competências vigentes da conta (EN-07) e exigência de segundo fator. A data de referência é sempre a do servidor do banco (`larmonia_hoje()`),
 * nunca a do processo nem a do navegador.
 */
import type { Executor } from "../db/conexao.ts";

/**
 * `atendimento` (A-01) e `tecnico` (T-01 a T-04) desde 11/12/2026, com a
 * autorização da Direção para trazê-los à V1.0. Nenhuma das duas lê as
 * categorias A a E da E5 v1.6 (a política nega por padrão).
 */
export const COMPETENCIAS = ["direcao", "coordenacao", "professor", "atendimento", "tecnico"] as const;
export type Competencia = (typeof COMPETENCIAS)[number];

/**
 * Competências que só operam com segundo fator ativo. A D5 exigia Direção e
 * Coordenação; a Direção revogou a obrigatoriedade em 08/12/2026
 * (docs/DECISAO-SEGUNDO-FATOR-OPCIONAL.md). O TOTP segue disponível e
 * opcional para qualquer conta.
 */
export const EXIGEM_SEGUNDO_FATOR: readonly Competencia[] = Object.freeze([]);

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
      WHERE conta_id = $1 AND inicio <= larmonia_hoje()
        AND (fim IS NULL OR fim >= larmonia_hoje())
      ORDER BY competencia`,
    [contaId],
  );
  return r.rows.map((x) => x.competencia);
}
