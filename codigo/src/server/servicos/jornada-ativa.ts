/**
 * BC-D-02 · Regra única de "Jornada ativa" para as listagens e contagens.
 *
 * `jornada` não tem coluna de situação; a situação é derivada:
 * 1. Titularidade: se a Jornada já teve período de titular, precisa ter ao
 *    menos um aberto ou que ainda não terminou (fim nulo ou de hoje em
 *    diante). Todos encerrados = não ativa. Sem nenhum período (Jornada à
 *    espera de professor) continua ativa: a Coordenação precisa vê-la.
 * 2. Emusys: se há matrícula lida do Emusys para a mesma pessoa e disciplina,
 *    pelo menos uma deve estar ativa (status ativa ou ainda não informado).
 *    Inativa, trancada, finalizada ou excluída (ausente da releitura) = não
 *    ativa. Sem matrícula correspondente ou sem `disciplina_emusys_id`
 *    (dados fictícios de desenvolvimento): ativa. O histórico nunca é apagado.
 */
import type { Executor } from "../db/conexao.ts";

/** Fragmento SQL (sem parâmetros) para WHERE/EXISTS/FILTER; `alias` é o da tabela `jornada`. */
export function JORNADA_ATIVA_SQL(alias = "j"): string {
  const a = alias.replace(/[^a-z0-9_]/gi, "");
  return `(
    (NOT EXISTS (SELECT 1 FROM periodo_titularidade jat WHERE jat.jornada_id = ${a}.id AND jat.tipo = 'titular')
      OR EXISTS (SELECT 1 FROM periodo_titularidade jat WHERE jat.jornada_id = ${a}.id AND jat.tipo = 'titular'
                  AND (jat.fim IS NULL OR jat.fim >= larmonia_hoje())))
    AND (${a}.disciplina_emusys_id IS NULL
      OR NOT EXISTS (SELECT 1 FROM matricula_emusys jam JOIN vinculo_integracao jav ON jav.id = jam.vinculo_id
                      WHERE jav.pessoa_id = ${a}.pessoa_id
                        AND jam.disciplinas @> jsonb_build_array(jsonb_build_object('disciplinaId', ${a}.disciplina_emusys_id)))
      OR EXISTS (SELECT 1 FROM matricula_emusys jam JOIN vinculo_integracao jav ON jav.id = jam.vinculo_id
                  WHERE jav.pessoa_id = ${a}.pessoa_id AND (jam.status IS NULL OR jam.status = 'ativa')
                    AND jam.disciplinas @> jsonb_build_array(jsonb_build_object('disciplinaId', ${a}.disciplina_emusys_id))))
  )`;
}

/** Mesma regra, para uma Jornada. */
export async function jornadaAtiva(db: Executor, jornadaId: string): Promise<boolean> {
  const r = await db.query(`SELECT 1 FROM jornada j WHERE j.id = $1 AND ${JORNADA_ATIVA_SQL("j")}`, [jornadaId]);
  return r.rows.length === 1;
}
