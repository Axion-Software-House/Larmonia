/**
 * INT-01 · Execução agendada do conector (Vercel Cron ou chamada técnica).
 *
 * GET /api/integracao/emusys/reconciliar/. Com `CRON_SECRET`
 * configurado, exige `Authorization: Bearer <CRON_SECRET>`. Sem ele (decisão
 * da Direção de 02/12/2026: só o token), a rota é pública e roda no máximo
 * uma vez a cada 20 horas, para não gastar o limite do fornecedor. Responde
 * 404, sem detalhe, quando o conector não está ativado ou o segredo
 * configurado não confere, e 429 quando já rodou dentro da janela. Reprocessa os eventos
 * com falha (ou parados em "recebido") e relê o Emusys, só leitura.
 *
 * Com `CRON_SECRET` (BC-D-04) é seguro chamar com frequência, por exemplo de
 * 15 em 15 minutos: a chamada usa a trava única das sincronizações (nunca
 * duas ao mesmo tempo) e, se outra execução começou nos últimos
 * `JANELA_COM_SEGREDO_MINUTOS`, responde 200 "recente" sem reler o Emusys.
 * Não muda a regra sem segredo. A frequência em `vercel.json` depende do
 * plano da Vercel.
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
import { comTrava } from "./trava.ts";
import { receptorPostgres, type RespostaWebhook } from "./webhook-http.ts";
import { origemAutentica } from "./webhooks.ts";

const NAO_ENCONTRADO: RespostaWebhook = { status: 404, corpo: {} };

export const JANELA_SEM_SEGREDO_HORAS = 20;
/** Com segredo: execução iniciada há menos disto adia a seguinte. */
export const JANELA_COM_SEGREDO_MINUTOS = 10;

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

/** Alguma execução começou nos últimos `minutos`? Relógio do banco. */
export async function execucaoRecenteMinutos(db: pg.Pool, minutos: number) {
  const r = await db.query(
    `SELECT 1 FROM execucao_conector
      WHERE iniciada_em > now() - make_interval(mins => $1::int) LIMIT 1`,
    [minutos],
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
  if (env.CRON_SECRET?.trim()) {
    const r = await comTrava(db, () => rodarAgendada(db, env, true));
    return r.obtida ? r.valor : { status: 200, corpo: { situacao: "em_andamento" } };
  }
  return rodarAgendada(db, env, false);
}

async function rodarAgendada(
  db: pg.Pool,
  env: AmbienteEmusys,
  espacada: boolean,
): Promise<RespostaWebhook> {
  if (espacada && (await execucaoRecenteMinutos(db, JANELA_COM_SEGREDO_MINUTOS)))
    return { status: 200, corpo: { situacao: "recente" } };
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
