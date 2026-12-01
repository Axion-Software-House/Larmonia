/**
 * INT-01 · Cliente de leitura do Emusys (PROTÓTIPO).
 *
 * Único ponto de contato com a API (adendo técnico v1.6, seção 1):
 * - só consultas: o transporte não recebe método HTTP, e nenhuma função de
 *   escrita existe neste módulo (D-PD-18; a restrição é da aplicação, porque
 *   o token do fornecedor tem acesso total);
 * - credencial no cabeçalho `token` (`Authorization: Bearer` não é aceito);
 *   nunca em mensagem de erro, log, retorno ou navegador;
 * - limite de 120 requisições por minuto (por escola e por IP): respeita
 *   `X-RateLimit-Remaining`/`X-RateLimit-Reset` e, no HTTP 429, espera o
 *   reinício e tenta de novo um número limitado de vezes, sem rajadas;
 * - devolve só o modelo minimizado (minimizacao.ts).
 *
 * Não há transporte real aqui: quem cria o conector precisa injetar um. Nos
 * testes, o simulador com dados sintéticos. Conexão com o ambiente real só por
 * procedimento institucional e técnico autorizado pela Direção (INT-01 §14).
 *
 * Paginação e envelope das respostas: CONFERIR na documentação 1.8.3.
 */
import { erro } from "../../erros.ts";
import {
  minimizarAula,
  minimizarColecao,
  minimizarInstrumento,
  minimizarMatricula,
  minimizarProfessor,
} from "./minimizacao.ts";
import type {
  AulaMinimizada,
  IdPessoaEmusys,
  InstrumentoEscola,
  MatriculaMinimizada,
  ProfessorMinimizado,
} from "./tipos.ts";

export const URL_BASE_EMUSYS = "https://api.emusys.com.br/v1";
export const LIMITE_POR_MINUTO = 120;

/** Caminhos de consulta permitidos. Nenhum outro é chamado. */
export const ENDPOINTS_LEITURA = Object.freeze({
  matriculas: "/matriculas",
  professores: "/professores",
  aulas: "/aulas", // CONFERIR: caminho de aulas com filtro por pessoa_id.
  instrumentos: "/instrumentos",
});

export interface RespostaHttp {
  status: number;
  cabecalho(nome: string): string | null;
  json(): Promise<unknown>;
}

/** Transporte só de leitura: recebe URL e cabeçalhos, nunca método nem corpo. */
export type TransporteLeitura = (
  url: string,
  cabecalhos: Readonly<Record<string, string>>,
) => Promise<RespostaHttp>;

export interface OpcoesConector {
  transporte: TransporteLeitura;
  /** Lida do cofre do servidor a cada chamada (permite rotação). */
  obterCredencial: () => string | Promise<string>;
  urlBase?: string;
  /** Novas tentativas depois de um 429 (padrão 3). */
  tentativas429?: number;
  /** Relógio e espera injetáveis (testes). */
  agoraMs?: () => number;
  esperar?: (ms: number) => Promise<void>;
}

export interface ConectorEmusys {
  listarMatriculas(): Promise<MatriculaMinimizada[]>;
  listarProfessores(): Promise<ProfessorMinimizado[]>;
  listarAulas(filtro: { pessoaId: IdPessoaEmusys }): Promise<AulaMinimizada[]>;
  listarInstrumentos(): Promise<InstrumentoEscola[]>;
  /** "limitada_429" enquanto houver espera por limite; "em_dia" depois. */
  situacaoLimite(): "em_dia" | "limitada_429";
}

const ESPERA_PADRAO_MS = 60_000;

/** `X-RateLimit-Reset`: aceita segundos restantes ou instante Unix (s). */
export function esperaAteReinicio(valor: string | null, agoraMs: number) {
  const n = valor === null ? NaN : Number(valor);
  if (!Number.isFinite(n) || n < 0) return ESPERA_PADRAO_MS;
  const ms = n > 1e9 ? n * 1000 - agoraMs : n * 1000;
  return Math.min(Math.max(ms, 1000), ESPERA_PADRAO_MS);
}

export function criarConectorEmusys(op: OpcoesConector): ConectorEmusys {
  if (typeof op?.transporte !== "function")
    throw erro("E-TMP", "Conector Emusys sem transporte configurado.");
  const base = (op.urlBase ?? URL_BASE_EMUSYS).replace(/\/+$/, "");
  const tentativas = op.tentativas429 ?? 3;
  const agora = op.agoraMs ?? Date.now;
  const esperar =
    op.esperar ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  let liberadoEm = 0;
  let limitada = false;

  async function consultar(
    caminho: string,
    params?: Record<string, string>,
  ): Promise<unknown> {
    const url = new URL(base + caminho);
    for (const [k, v] of Object.entries(params ?? {}))
      url.searchParams.set(k, v);

    for (let tentativa = 0; ; tentativa++) {
      const falta = liberadoEm - agora();
      if (falta > 0) await esperar(falta);

      const token = await op.obterCredencial();
      if (typeof token !== "string" || !token.trim())
        throw erro("E-TMP", "Credencial do conector não configurada.");

      let r: RespostaHttp;
      try {
        r = await op.transporte(url.toString(), {
          token,
          accept: "application/json",
        });
      } catch {
        // A mensagem original é descartada: pode conter dados da requisição.
        throw erro("E-TMP", "Falha de comunicação com o Emusys.");
      }

      const reset = r.cabecalho("X-RateLimit-Reset");
      if (r.status === 429) {
        limitada = true;
        liberadoEm = agora() + esperaAteReinicio(reset, agora());
        if (tentativa >= tentativas)
          throw erro("E-TMP", "Limite de requisições do Emusys atingido.");
        continue;
      }
      if (r.cabecalho("X-RateLimit-Remaining") === "0")
        liberadoEm = agora() + esperaAteReinicio(reset, agora());
      if (r.status < 200 || r.status >= 300)
        throw erro("E-TMP", `Emusys respondeu HTTP ${r.status}.`);
      limitada = false;
      try {
        return await r.json();
      } catch {
        throw erro("E-TMP", "Resposta do Emusys em formato inesperado.");
      }
    }
  }

  return Object.freeze({
    async listarMatriculas() {
      return minimizarColecao(
        await consultar(ENDPOINTS_LEITURA.matriculas),
        minimizarMatricula,
      );
    },
    async listarProfessores() {
      return minimizarColecao(
        await consultar(ENDPOINTS_LEITURA.professores),
        minimizarProfessor,
      );
    },
    async listarAulas({ pessoaId }: { pessoaId: IdPessoaEmusys }) {
      if (typeof pessoaId !== "string" || !pessoaId.trim())
        throw erro("E-VAL", "Informe o id da pessoa para consultar aulas.");
      return minimizarColecao(
        await consultar(ENDPOINTS_LEITURA.aulas, { pessoa_id: pessoaId }),
        minimizarAula,
      );
    },
    async listarInstrumentos() {
      return minimizarColecao(
        await consultar(ENDPOINTS_LEITURA.instrumentos),
        minimizarInstrumento,
      );
    },
    situacaoLimite: () => (limitada ? "limitada_429" : "em_dia"),
  });
}
