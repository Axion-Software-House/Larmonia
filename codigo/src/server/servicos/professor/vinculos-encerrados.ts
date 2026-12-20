/**
 * P-02 · Vínculos encerrados por troca definitiva (guia funcional P-02:
 * "Vínculos encerrados deixam a carteira ativa, preservando o histórico
 * autorizado"; CFF-01.1, item 4).
 *
 * Só do próprio professor (identidade da sessão): Jornadas em que o período
 * de titularidade dele terminou e começou o de outro titular (C-14), sem
 * período vigente dele na mesma Jornada. Devolve o mínimo para a carteira
 * (pessoa, descrição da Jornada, novo titular e data da troca); a Jornada em
 * si deixa de ser acessível ao antigo titular (E5 v1.6: acesso na vigência
 * da titularidade), por isso não há ligação para o histórico.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";

export interface VinculoEncerrado {
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  novoTitular: string | null;
  /** Primeiro dia do novo titular (data da troca). */
  desde: string;
}

export async function listarVinculosEncerrados(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
): Promise<VinculoEncerrado[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", "Acesso não autorizado.");
  return (
    await db.query<VinculoEncerrado>(
      `SELECT DISTINCT ON (pt.jornada_id)
              pt.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", j.descricao,
              novo.nome AS "novoTitular", novo.inicio::text AS desde
         FROM periodo_titularidade pt
         JOIN jornada j ON j.id = pt.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN LATERAL (
               SELECT p2.inicio, pr.nome_exibicao AS nome
                 FROM periodo_titularidade p2 JOIN profissional pr ON pr.id = p2.profissional_id
                WHERE p2.jornada_id = pt.jornada_id AND p2.tipo = 'titular'
                  AND p2.profissional_id <> pt.profissional_id AND p2.inicio > pt.inicio
                ORDER BY p2.inicio LIMIT 1) novo ON true
        WHERE pt.profissional_id = $1 AND pt.tipo = 'titular'
          AND pt.fim IS NOT NULL AND pt.fim < larmonia_hoje()
          AND NOT EXISTS (
                SELECT 1 FROM periodo_titularidade v
                 WHERE v.jornada_id = pt.jornada_id AND v.profissional_id = $1
                   AND v.tipo IN ('titular', 'substituicao')
                   AND v.inicio <= larmonia_hoje() AND (v.fim IS NULL OR v.fim >= larmonia_hoje()))
        ORDER BY pt.jornada_id, pt.fim DESC`,
      [sessao.profissionalId],
    )
  ).rows.sort((a, b) => b.desde.localeCompare(a.desde));
}
