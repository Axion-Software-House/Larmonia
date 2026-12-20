/**
 * INT-01 · Recebimento HTTP dos webhooks do Emusys.
 *
 * URL: /api/integracao/emusys/<tipo>/ (uma por evento, configurada
 * pela escola no Emusys, com a barra final). O fornecedor não documentou
 * assinatura (E-01) e a Direção decidiu, em 02/12/2026, não usar URL
 * secreta: a URL é pública e o corpo nunca é tomado como verdade. O efeito
 * se limita a marcar a matrícula para releitura (e guardar a data informada
 * de encerramento); os dados da matrícula vêm da consulta ao Emusys. Se
 * configurado, o `escola_id` do envelope é conferido.
 *
 * Depois da resposta (BC-D-04), a rota chama `sincronizarAposWebhook` com o
 * `gatilho` devolvido: a matrícula (ou a aula cancelada) é sincronizada na
 * hora, só a pessoa envolvida (`sincronia-pessoa.ts`). `releituraSeDevida`
 * continua disponível como releitura geral por marcação pendente.
 *
 * Responde 404, sem detalhe, quando o conector não está ativado
 * (`ativacao.ts`) ou quando o tipo não é conhecido.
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
  ehTipoWebhook,
  criarReceptorWebhooks,
  lerEnvelope,
} from "./webhooks.ts";
import type { Gatilho } from "./sincronia-pessoa.ts";
import type { TipoWebhook } from "./tipos.ts";

export { sincronizarAposWebhook } from "./sincronia-pessoa.ts";
export type { Gatilho } from "./sincronia-pessoa.ts";

export const TAMANHO_MAXIMO_CORPO = 64 * 1024;

export interface RespostaWebhook {
  status: number;
  corpo: Record<string, unknown>;
  /** Evento novo aceito: o que sincronizar depois da resposta (nunca vai no corpo). */
  gatilho?: Gatilho;
}

const NAO_ENCONTRADO: RespostaWebhook = { status: 404, corpo: {} };

export async function processarWebhook(
  db: pg.Pool,
  env: AmbienteEmusys,
  tipo: string,
  corpoTexto: string,
): Promise<RespostaWebhook> {
  if (!situacaoAtivacao(env).ativo) return NAO_ENCONTRADO;
  if (!ehTipoWebhook(tipo)) return NAO_ENCONTRADO;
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
    const ef = r.efeito;
    const recebidoEm = Date.parse(r.recebidoEm);
    const gatilho: Gatilho | undefined =
      r.situacao === "duplicado" || !ef
        ? undefined
        : ef.tipo === "conferir_aula"
          ? { idAula: ef.idAula, recebidoEm }
          : { idMatricula: ef.idMatricula, recebidoEm };
    return { status: 200, corpo: { situacao: r.situacao }, ...(gatilho ? { gatilho } : {}) };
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
