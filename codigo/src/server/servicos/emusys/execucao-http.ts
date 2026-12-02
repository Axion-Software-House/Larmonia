/**
 * INT-01 · Execução agendada do conector (Vercel Cron ou chamada técnica).
 *
 * GET /nova/api/integracao/emusys/reconciliar/ com
 * `Authorization: Bearer <CRON_SECRET>`. Responde 404, sem detalhe, quando o
 * conector não está ativado ou o segredo não confere. Reprocessa os eventos
 * com falha (ou parados em "recebido") e relê o Emusys, só leitura.
 * Devolve só contagens, sem dado pessoal.
 */
import type pg from "pg";
import { ErroServico } from "../../erros.ts";
import {
  criarConectorAutorizado,
  situacaoAtivacao,
  type AmbienteEmusys,
} from "./ativacao.ts";
import { executarReconciliacao } from "./sincronizacao.ts";
import { receptorPostgres, type RespostaWebhook } from "./webhook-http.ts";
import { origemAutentica } from "./webhooks.ts";

const NAO_ENCONTRADO: RespostaWebhook = { status: 404, corpo: {} };

/** Confere `Authorization: Bearer <CRON_SECRET>` em tempo constante. */
export function chamadaAgendadaAutorizada(
  env: AmbienteEmusys,
  authorization: string | null,
): boolean {
  const segredo = env.CRON_SECRET?.trim();
  if (!segredo || segredo.length < 16 || !authorization) return false;
  const m = /^Bearer\s+(.+)$/.exec(authorization.trim());
  return origemAutentica(m?.[1] ?? null, segredo);
}

/** Reprocessa eventos com falha e os parados em "recebido" há 5 minutos. */
export async function reprocessarEventosPendentes(db: pg.Pool) {
  const r = await db.query<{ chave: string }>(
    `SELECT chave FROM evento_integracao
      WHERE situacao = 'falha_reprocessavel'
         OR (situacao = 'recebido' AND recebido_em < now() - interval '5 minutes')
      ORDER BY recebido_em LIMIT 200`,
  );
  const receptor = await receptorPostgres(db);
  let processados = 0;
  for (const { chave } of r.rows)
    if ((await receptor.reprocessar(chave)).situacao === "processado")
      processados++;
  return { pendentes: r.rows.length, processados };
}

export async function executarAgendada(
  db: pg.Pool,
  env: AmbienteEmusys,
  authorization: string | null,
): Promise<RespostaWebhook> {
  if (!situacaoAtivacao(env).ativo) return NAO_ENCONTRADO;
  if (!chamadaAgendadaAutorizada(env, authorization)) return NAO_ENCONTRADO;
  try {
    const eventos = await reprocessarEventosPendentes(db);
    const r = await executarReconciliacao(db, criarConectorAutorizado(env), {
      incluirAulas: true,
    });
    return {
      status: 200,
      corpo: {
        eventos,
        situacao: r.situacao,
        matriculasLidas: r.matriculasLidas,
        divergencias: r.divergencias,
      },
    };
  } catch (e) {
    return {
      status: 503,
      corpo: { codigo: e instanceof ErroServico ? e.codigo : "E-TMP" },
    };
  }
}
