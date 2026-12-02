/**
 * INT-01 · Cliente de leitura do Emusys.
 *
 * Único ponto de contato com a API (adendo técnico v1.6, seção 1):
 * - só consultas: o transporte não recebe método HTTP nem corpo, e nenhuma
 *   função de escrita existe neste módulo (D-PD-18; a restrição é da
 *   aplicação, porque o token do fornecedor tem acesso total);
 * - credencial no cabeçalho `token` (`Authorization: Bearer` não é aceito);
 *   nunca em mensagem de erro, log, retorno ou navegador;
 * - limite: a resposta oficial fala em 120 por minuto (escola e IP) e a
 *   documentação 1.8.3 em 60 por minuto por IP. Vale o menor: intervalo
 *   mínimo de 1 s entre chamadas, `X-RateLimit-*` respeitados quando vierem
 *   e, no HTTP 429, espera e nova tentativa limitada, sem rajadas;
 * - paginação por cursor (`paginacao.proximo_cursor`, `tem_mais`), até 50
 *   itens por página, com teto de páginas para nunca entrar em laço;
 * - devolve só o modelo minimizado (minimizacao.ts).
 *
 * O transporte é injetado: o real (`ativacao.ts`) só com o conector ativado;
 * o simulador nos testes.
 */
import { erro } from "../../erros.ts";
import {
  itensDe,
  minimizarAula,
  minimizarInstrumento,
  minimizarItens,
  minimizarMatricula,
  minimizarProfessor,
  proximoCursor,
} from "./minimizacao.ts";
import type {
  AulaMinimizada,
  IdPessoaEmusys,
  InstrumentoEscola,
  MatriculaMinimizada,
  ProfessorMinimizado,
} from "./tipos.ts";

export const URL_BASE_EMUSYS = "https://api.emusys.com.br/v1";
export const LIMITE_POR_MINUTO = 60;
/** Itens por página (máximo documentado: 50). */
export const ITENS_POR_PAGINA = 50;
/** Teto de páginas por listagem (50 × 200 = 10 000 itens). */
export const MAXIMO_PAGINAS = 200;

/** Caminhos de consulta permitidos. Nenhum outro é chamado. */
export const ENDPOINTS_LEITURA = Object.freeze({
  matriculas: "/matriculas",
  professores: "/professores",
  aulas: "/aulas",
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
  /** Intervalo mínimo entre chamadas (padrão 1 000 ms). */
  intervaloMinimoMs?: number;
  /** Relógio e espera injetáveis (testes). */
  agoraMs?: () => number;
  esperar?: (ms: number) => Promise<void>;
}

export interface ConectorEmusys {
  listarMatriculas(): Promise<MatriculaMinimizada[]>;
  listarProfessores(): Promise<ProfessorMinimizado[]>;
  listarAulas(filtro: {
    pessoaId: IdPessoaEmusys;
    /** `data_hora_inicial` (AAAA-MM-DD HH:MM:SS), opcional. */
    desde?: string;
  }): Promise<AulaMinimizada[]>;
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
  const intervalo = op.intervaloMinimoMs ?? 1000;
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

      liberadoEm = Math.max(liberadoEm, agora() + intervalo);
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
        liberadoEm = Math.max(
          liberadoEm,
          agora() + esperaAteReinicio(reset, agora()),
        );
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

  /** Lê todas as páginas de uma coleção paginada por cursor. */
  async function paginar(
    caminho: string,
    params: Record<string, string>,
  ): Promise<unknown[]> {
    const out: unknown[] = [];
    let cursor: string | null = null;
    for (let p = 0; p < MAXIMO_PAGINAS; p++) {
      const corpo = await consultar(caminho, {
        ...params,
        limite: String(ITENS_POR_PAGINA),
        ...(cursor ? { cursor } : {}),
      });
      out.push(...itensDe(corpo));
      cursor = proximoCursor(corpo);
      if (!cursor) return out;
    }
    throw erro("E-TMP", "Paginação do Emusys excedeu o limite de páginas.");
  }

  return Object.freeze({
    async listarMatriculas() {
      return minimizarItens(
        await paginar(ENDPOINTS_LEITURA.matriculas, { status: "todas" }),
        minimizarMatricula,
      );
    },
    async listarProfessores() {
      return minimizarItens(
        itensDe(await consultar(ENDPOINTS_LEITURA.professores), "professores"),
        minimizarProfessor,
      );
    },
    async listarAulas({
      pessoaId,
      desde,
    }: {
      pessoaId: IdPessoaEmusys;
      desde?: string;
    }) {
      if (typeof pessoaId !== "string" || !/^\d+$/.test(pessoaId.trim()))
        throw erro("E-VAL", "Informe o id da pessoa para consultar aulas.");
      const idp = pessoaId.trim();
      return minimizarItens(
        await paginar(ENDPOINTS_LEITURA.aulas, {
          pessoa_id: idp,
          ...(desde ? { data_hora_inicial: desde } : {}),
        }),
        (a) => minimizarAula(a, idp),
      );
    },
    async listarInstrumentos() {
      return minimizarItens(
        itensDe(
          await consultar(ENDPOINTS_LEITURA.instrumentos),
          "instrumentos",
        ),
        minimizarInstrumento,
      );
    },
    situacaoLimite: () => (limitada ? "limitada_429" : "em_dia"),
  });
}
