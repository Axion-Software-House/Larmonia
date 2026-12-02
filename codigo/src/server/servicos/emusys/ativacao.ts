/**
 * INT-01 · Ativação do conector e transporte HTTP real.
 *
 * O Emusys não tem ambiente de homologação: qualquer chamada com credencial
 * lê dados reais da escola. Por isso o conector real só é criado quando as
 * TRÊS condições valem ao mesmo tempo (INT-01 §14; adendo técnico §5;
 * E9 v1.6, §2):
 *
 * 1. `NODE_ENV=production`: nenhuma credencial real em desenvolvimento;
 * 2. `LARMONIA_EMUSYS_AUTORIZACAO` com a referência do procedimento
 *    autorizado pela Direção (depois de C-03 e E-01 a E-03);
 * 3. `LARMONIA_EMUSYS_TOKEN` no cofre do servidor.
 *
 * Faltando qualquer uma, a criação é recusada (E-PERM) e as rotas do
 * conector respondem 404. Variáveis lidas (nenhuma outra):
 * - `LARMONIA_EMUSYS_WEBHOOK_SEGREDO`: segmento secreto da URL dos webhooks;
 * - `LARMONIA_EMUSYS_ESCOLA_ID` (opcional): recusa eventos de outra escola;
 * - `CRON_SECRET`: protege a execução agendada (a Vercel o envia como
 *   `Authorization: Bearer`).
 */
import { erro } from "../../erros.ts";
import {
  criarConectorEmusys,
  type ConectorEmusys,
  type RespostaHttp,
  type TransporteLeitura,
} from "./cliente.ts";

export interface AmbienteEmusys {
  NODE_ENV?: string;
  LARMONIA_EMUSYS_AUTORIZACAO?: string;
  LARMONIA_EMUSYS_TOKEN?: string;
  LARMONIA_EMUSYS_WEBHOOK_SEGREDO?: string;
  LARMONIA_EMUSYS_ESCOLA_ID?: string;
  CRON_SECRET?: string;
}

export type SituacaoAtivacao =
  | { ativo: true; autorizacao: string }
  | { ativo: false; motivo: string };

export function situacaoAtivacao(
  env: AmbienteEmusys = process.env,
): SituacaoAtivacao {
  if (env.NODE_ENV !== "production")
    return {
      ativo: false,
      motivo:
        "Fora de produção: credencial real não é usada (adendo técnico, §5).",
    };
  const autorizacao = env.LARMONIA_EMUSYS_AUTORIZACAO?.trim();
  if (!autorizacao)
    return {
      ativo: false,
      motivo: "Sem referência de autorização da Direção (INT-01, §14).",
    };
  if (!env.LARMONIA_EMUSYS_TOKEN?.trim())
    return { ativo: false, motivo: "Credencial do conector não configurada." };
  return { ativo: true, autorizacao };
}

const HOSTS_LOCAIS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/**
 * Transporte HTTP só de leitura: GET padrão do fetch, sem corpo, sem seguir
 * redirecionamento (a credencial não vai para outro endereço) e com
 * tempo-limite. Exige HTTPS; `http` só em endereço local, para testes.
 */
export function transporteHttp(
  op: { tempoLimiteMs?: number; permitirHttpLocal?: boolean } = {},
): TransporteLeitura {
  const tempo = op.tempoLimiteMs ?? 15_000;
  return async (url, cabecalhos): Promise<RespostaHttp> => {
    const u = new URL(url);
    const local = op.permitirHttpLocal && HOSTS_LOCAIS.has(u.hostname);
    if (u.protocol !== "https:" && !(local && u.protocol === "http:"))
      throw erro("E-TMP", "O conector do Emusys exige HTTPS.");
    // Sem `method` e sem corpo: o fetch faz GET. Não há como escrever.
    const r = await fetch(u, {
      headers: { ...cabecalhos },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(tempo),
    });
    return {
      status: r.status,
      cabecalho: (n) => r.headers.get(n),
      json: () => r.json(),
    };
  };
}

/** Conector real, só com as três condições de ativação. */
export function criarConectorAutorizado(
  env: AmbienteEmusys = process.env,
): ConectorEmusys {
  const s = situacaoAtivacao(env);
  if (!s.ativo)
    throw erro("E-PERM", `Integração com o Emusys não ativada. ${s.motivo}`);
  return criarConectorEmusys({
    transporte: transporteHttp(),
    // Lida a cada chamada: permite a rotação planejada do token.
    obterCredencial: () => env.LARMONIA_EMUSYS_TOKEN ?? "",
  });
}
