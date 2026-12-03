/**
 * INT-01 · Ativação do conector e transporte HTTP real.
 *
 * O Emusys não tem ambiente de homologação: qualquer chamada com credencial
 * lê dados reais da escola. Por isso o conector real só é criado quando as
 * DUAS condições valem ao mesmo tempo (INT-01 §14; adendo técnico §5;
 * E9 v1.6, §2):
 *
 * 1. `NODE_ENV=production`: nenhuma credencial real em desenvolvimento;
 * 2. `LARMONIA_EMUSYS_TOKEN` no cofre do servidor.
 *
 * A autorização da Direção (uso real, somente leitura) foi manifestada em
 * 02/12/2026 e fica registrada em `REFERENCIA_AUTORIZACAO`, sem variável
 * própria, por decisão da Direção. Faltando uma condição, a criação é
 * recusada (E-PERM) e as rotas do conector respondem 404. Variáveis lidas
 * (nenhuma outra):
 * - `LARMONIA_EMUSYS_ESCOLA_ID` (opcional): recusa eventos de outra escola;
 * - `CRON_SECRET` (opcional): se configurado, a execução agendada o exige
 *   (a Vercel o envia como `Authorization: Bearer`);
 * - `LARMONIA_CARGA_SEGREDO` (lida só por `carga-http.ts`): libera a rota da
 *   carga inicial (G-03). Sem ela, a rota responde 404.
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
  LARMONIA_EMUSYS_TOKEN?: string;
  LARMONIA_EMUSYS_ESCOLA_ID?: string;
  CRON_SECRET?: string;
}

/** Autorização da Direção para o uso real, somente leitura. */
export const REFERENCIA_AUTORIZACAO =
  "Direção · manifestação de 02/12/2026 · Emusys real, somente leitura";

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
  if (!env.LARMONIA_EMUSYS_TOKEN?.trim())
    return { ativo: false, motivo: "Credencial do conector não configurada." };
  return { ativo: true, autorizacao: REFERENCIA_AUTORIZACAO };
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

/** Conector real, só com as duas condições de ativação. */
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
