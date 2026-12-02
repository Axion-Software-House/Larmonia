/**
 * INT-01 · Recebimento HTTP dos webhooks do Emusys.
 *
 * URL: /nova/api/integracao/emusys/<segredo>/<tipo>/ (uma por evento,
 * configurada pela escola no Emusys, com a barra final). O fornecedor não
 * documentou assinatura (E-01): a origem é conferida pela URL secreta, em
 * tempo constante, e, se configurado, pelo `escola_id` do envelope, sem
 * presumir mecanismo inexistente.
 *
 * Depois da resposta, a rota chama `releituraSeDevida`: se algum webhook
 * pediu releitura e ninguém releu nos últimos 10 minutos, relê o Emusys.
 *
 * Responde 404, sem detalhe, quando o conector não está ativado
 * (`ativacao.ts`), quando o segredo não confere ou quando o tipo não é
 * conhecido: quem chama sem autorização não descobre que a rota existe.
 * O corpo não vai para log nem para o registro técnico (só o hash).
 */
import type pg from "pg";
import { ErroServico } from "../../erros.ts";
import {
  criarConectorAutorizado,
  situacaoAtivacao,
  type AmbienteEmusys,
} from "./ativacao.ts";
import {
  aplicarEfeitoWebhook,
  registroEventosPostgres,
  releituraDevida,
} from "./persistencia.ts";
import { executarReconciliacao } from "./sincronizacao.ts";
import {
  TIPOS_WEBHOOK,
  criarReceptorWebhooks,
  lerEnvelope,
  origemAutentica,
} from "./webhooks.ts";
import type { TipoWebhook } from "./tipos.ts";

export const TAMANHO_MAXIMO_CORPO = 64 * 1024;

export interface RespostaWebhook {
  status: number;
  corpo: Record<string, unknown>;
}

const NAO_ENCONTRADO: RespostaWebhook = { status: 404, corpo: {} };

export async function processarWebhook(
  db: pg.Pool,
  env: AmbienteEmusys,
  segredo: string,
  tipo: string,
  corpoTexto: string,
): Promise<RespostaWebhook> {
  if (!situacaoAtivacao(env).ativo) return NAO_ENCONTRADO;
  if (!origemAutentica(segredo, env.LARMONIA_EMUSYS_WEBHOOK_SEGREDO))
    return NAO_ENCONTRADO;
  if (!(TIPOS_WEBHOOK as readonly string[]).includes(tipo))
    return NAO_ENCONTRADO;
  if (Buffer.byteLength(corpoTexto, "utf8") > TAMANHO_MAXIMO_CORPO)
    return { status: 413, corpo: {} };
  let corpo: unknown;
  try {
    corpo = JSON.parse(corpoTexto);
  } catch {
    return { status: 400, corpo: {} };
  }
  const escola = env.LARMONIA_EMUSYS_ESCOLA_ID?.trim();
  if (escola && lerEnvelope(corpo).escolaId !== escola)
    return { status: 403, corpo: {} };
  const receptor = await receptorPostgres(db);
  try {
    const r = await receptor.receber(tipo as TipoWebhook, corpo);
    return { status: 200, corpo: { situacao: r.situacao } };
  } catch (e) {
    if (e instanceof ErroServico && e.codigo === "E-VAL")
      return { status: 422, corpo: {} };
    throw e;
  }
}

/** Receptor com registro e efeitos no PostgreSQL; relógio do banco. */
export async function receptorPostgres(db: pg.Pool) {
  // Data e hora do servidor do banco (sem relógio do processo).
  const agora = (await db.query<{ n: Date }>(`SELECT now() AS n`)).rows[0].n;
  return criarReceptorWebhooks({
    registro: registroEventosPostgres(db),
    aplicar: aplicarEfeitoWebhook(db),
    agora: () => agora,
  });
}

/**
 * Releitura disparada por webhook, depois da resposta: só com o conector
 * ativado e se devida (`releituraDevida`). Falhas ficam em
 * `execucao_conector`; nada vai a log.
 */
export async function releituraSeDevida(db: pg.Pool, env: AmbienteEmusys) {
  try {
    if (!situacaoAtivacao(env).ativo || !(await releituraDevida(db))) return;
    await executarReconciliacao(db, criarConectorAutorizado(env), {
      incluirAulas: true,
    });
  } catch {
    // Situação registrada em execucao_conector; reprocessável.
  }
}
