/**
 * F1.2 · Escopo por núcleo de formação (diretriz da Direção, 23/11/2026).
 *
 * Preparação para a política central (F1.4): consultas que a política vai
 * usar. Ainda NÃO é autorização: não há sessão (F1.3) nem competência
 * registrada (PS-06 C1). Nenhuma rota expõe estas consultas.
 *
 * Regras de dados:
 * - o núcleo é da Jornada, não da Pessoa;
 * - um coordenador pode ter um, dois ou os três núcleos, por atribuição
 *   vigente registrada (com decisor e vigência), nunca pelo nome;
 * - o Núcleo Singular é transversal e não aparece aqui como núcleo.
 */
import type { Executor } from "../db/conexao.ts";

/** Núcleos atribuídos ao profissional e vigentes na data (data do servidor se omitida). */
export async function nucleosVigentes(
  db: Executor,
  profissionalId: string,
  data?: string,
): Promise<string[]> {
  const r = await db.query<{ nucleo_id: string }>(
    `SELECT DISTINCT nucleo_id FROM atribuicao_nucleo
      WHERE profissional_id = $1
        AND inicio <= COALESCE($2::date, larmonia_hoje())
        AND (fim IS NULL OR fim >= COALESCE($2::date, larmonia_hoje()))
      ORDER BY nucleo_id`,
    [profissionalId, data ?? null],
  );
  return r.rows.map((x) => x.nucleo_id);
}

/** A Jornada pertence a um dos núcleos vigentes do coordenador? */
export async function jornadaNoEscopoDoCoordenador(
  db: Executor,
  profissionalId: string,
  jornadaId: string,
  data?: string,
): Promise<boolean> {
  const r = await db.query(
    `SELECT 1 FROM jornada j
       JOIN atribuicao_nucleo a ON a.nucleo_id = j.nucleo_id
      WHERE j.id = $2 AND a.profissional_id = $1
        AND a.inicio <= COALESCE($3::date, larmonia_hoje())
        AND (a.fim IS NULL OR a.fim >= COALESCE($3::date, larmonia_hoje()))`,
    [profissionalId, jornadaId, data ?? null],
  );
  return (r.rowCount ?? 0) > 0;
}
