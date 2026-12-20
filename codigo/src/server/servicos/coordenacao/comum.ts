/**
 * Módulo da Coordenação · utilidades comuns da camada de serviços.
 *
 * - Contexto de atuação (A6.2): a origem do ato ("coordenacao" ou "direcao")
 *   é a competência com que a pessoa atua, nunca o nome ou o cargo. Quem tem
 *   as duas competências aplicáveis informa com qual atua.
 * - Coordenação só atua nos núcleos com atribuição vigente (GOV-03; E5 v1.6);
 *   Direção, em todos. Fora disso: E-PERM, igual a registro inexistente
 *   (RQ-30).
 * - Contas da Coordenação para a fila (CT-06, CT-07): profissionais com conta
 *   ativa, competência de Coordenação vigente e os núcleos com atribuição
 *   vigente, na data do servidor.
 */
import type { CoordinationAccount } from "../../../domain/support-queue.ts";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import type { Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";

export const NEGADO = "Acesso não autorizado.";

export type Atuacao = "coordenacao" | "direcao";

export const ATUACAO_AMBIGUA = "Informe se atua como Coordenação ou como Direção.";

/**
 * Contexto de atuação no núcleo. `pedida` vem do cliente e só escolhe entre
 * as competências que a sessão já tem; nunca concede nada.
 */
export async function atuacaoNoNucleo(
  db: Executor,
  sessao: SessaoPortal,
  nucleoId: string | null,
  pedida?: unknown,
): Promise<Atuacao> {
  garantirSessaoApta(sessao);
  const coordenacao =
    !!nucleoId &&
    temCompetencia(sessao, "coordenacao") &&
    (await nucleosVigentes(db, sessao.profissionalId)).includes(nucleoId);
  return escolherAtuacao(sessao, coordenacao, pedida);
}

/**
 * Escolhe o contexto de atuação quando a regra de competência da Coordenação
 * já foi avaliada (`coordenacao`). A Direção atua em todos os núcleos.
 */
export function escolherAtuacao(sessao: SessaoPortal, coordenacao: boolean, pedida?: unknown): Atuacao {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  coordenacao = coordenacao && temCompetencia(sessao, "coordenacao");
  if (pedida === "direcao" || pedida === "coordenacao") {
    if ((pedida === "direcao" && direcao) || (pedida === "coordenacao" && coordenacao)) return pedida;
    throw erro("E-PERM", NEGADO);
  }
  if (pedida !== undefined && pedida !== null && pedida !== "") throw erro("E-VAL", ATUACAO_AMBIGUA);
  if (direcao && coordenacao) throw erro("E-VAL", ATUACAO_AMBIGUA);
  if (direcao) return "direcao";
  if (coordenacao) return "coordenacao";
  throw erro("E-PERM", NEGADO);
}

/** Núcleo da Jornada (ou `null` se a Jornada não existe). */
export async function nucleoDaJornada(db: Executor, jornadaId: string): Promise<string | null> {
  return (
    (await db.query<{ nucleo_id: string }>(`SELECT nucleo_id FROM jornada WHERE id = $1`, [jornadaId]))
      .rows[0]?.nucleo_id ?? null
  );
}

/**
 * Núcleos que a sessão enxerga na gestão: todos para a Direção (`null`), os
 * vigentes para a Coordenação. Sem nenhuma das duas: E-PERM.
 */
export async function nucleosDaGestao(db: Executor, sessao: SessaoPortal): Promise<string[] | null> {
  garantirSessaoApta(sessao);
  if (temCompetencia(sessao, "direcao")) return null;
  if (temCompetencia(sessao, "coordenacao")) return nucleosVigentes(db, sessao.profissionalId);
  throw erro("E-PERM", NEGADO);
}

/** Contas da Coordenação aptas na data do servidor, com os núcleos vigentes. */
export async function contasCoordenacao(db: Executor): Promise<CoordinationAccount[]> {
  const r = await db.query<{ id: string; name: string; nuclei: string[] }>(
    `SELECT p.id, p.nome_exibicao AS name, array_agg(DISTINCT a.nucleo_id ORDER BY a.nucleo_id) AS nuclei
       FROM profissional p
       JOIN conta c ON c.profissional_id = p.id AND c.situacao = 'ativa'
       JOIN competencia_conta k ON k.conta_id = c.id AND k.competencia = 'coordenacao'
        AND k.inicio <= larmonia_hoje() AND (k.fim IS NULL OR k.fim >= larmonia_hoje())
       JOIN atribuicao_nucleo a ON a.profissional_id = p.id
        AND a.inicio <= larmonia_hoje() AND (a.fim IS NULL OR a.fim >= larmonia_hoje())
      GROUP BY p.id
      ORDER BY p.nome_exibicao, p.id`,
  );
  return r.rows;
}

export function textoObrigatorio(v: unknown, mensagem: string): string {
  const t = typeof v === "string" ? v.trim() : "";
  if (!t) throw erro("E-VAL", mensagem);
  return t;
}
