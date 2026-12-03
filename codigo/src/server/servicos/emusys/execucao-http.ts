/**
 * INT-01 · Execução agendada do conector (Vercel Cron ou chamada técnica).
 *
 * GET /nova/api/integracao/emusys/reconciliar/. Com `CRON_SECRET`
 * configurado, exige `Authorization: Bearer <CRON_SECRET>`. Sem ele (decisão
 * da Direção de 02/12/2026: só o token), a rota é pública e roda no máximo
 * uma vez a cada 20 horas, para não gastar o limite do fornecedor. Responde
 * 404, sem detalhe, quando o conector não está ativado ou o segredo
 * configurado não confere, e 429 quando já rodou dentro da janela. Reprocessa os eventos
 * com falha (ou parados em "recebido") e relê o Emusys, só leitura.
 * Devolve só contagens, sem dado pessoal.
 */
import { aplicarVigenciasDevidas } from "../transicao-curricular.ts";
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

export const JANELA_SEM_SEGREDO_HORAS = 20;

/**
 * Confere `Authorization: Bearer <CRON_SECRET>` em tempo constante. Sem
 * `CRON_SECRET` configurado não há o que conferir: devolve `true` e a
 * execução fica limitada pela janela (`executarAgendada`).
 */
export function chamadaAgendadaAutorizada(
  env: AmbienteEmusys,
  authorization: string | null,
): boolean {
  const segredo = env.CRON_SECRET?.trim();
  if (!segredo) return true;
  if (segredo.length < 16 || !authorization) return false;
  const m = /^Bearer\s+(.+)$/.exec(authorization.trim());
  return origemAutentica(m?.[1] ?? null, segredo);
}

/** Alguma execução começou nas últimas `horas`? Relógio do banco. */
export async function execucaoRecente(db: pg.Pool, horas: number) {
  const r = await db.query(
    `SELECT 1 FROM execucao_conector
      WHERE iniciada_em > now() - make_interval(hours => $1::int) LIMIT 1`,
    [horas],
  );
  return r.rows.length === 1;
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
  if (
    !env.CRON_SECRET?.trim() &&
    (await execucaoRecente(db, JANELA_SEM_SEGREDO_HORAS))
  )
    return { status: 429, corpo: {} };
  try {
    // D-PD-25: transições autorizadas cuja vigência começou (antes da releitura).
    const vigenciasAplicadas = await aplicarVigenciasDevidas(db);
    const eventos = await reprocessarEventosPendentes(db);
    const r = await executarReconciliacao(db, criarConectorAutorizado(env), {
      incluirAulas: true,
    });
    return {
      status: 200,
      corpo: {
        eventos,
        vigenciasAplicadas,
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
