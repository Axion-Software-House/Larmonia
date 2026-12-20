"use client";
/**
 * F2 · Cliente das rotas autenticadas do Portal (`/api/professor/*` …).
 *
 * Só transporte: sessão no cookie HttpOnly, sem cache, e nenhuma regra no
 * navegador (autorização, escopo e datas são do servidor). Sessão ausente ou
 * expirada (401) volta ao acesso (S-01). As mensagens de erro do servidor já
 * vêm em português e sem detalhe técnico.
 */
import { useCallback, useEffect, useState } from "react";
import { criarCacheLeituras, estadoLeitura } from "./cache-leituras";

const GENERICA = "Não foi possível carregar agora. Tente de novo em instantes.";

export class ErroApi extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly codigo?: string,
  ) {
    super(message);
  }
}

export function lerApi<T>(caminho: string, signal?: AbortSignal): Promise<T> {
  return pedir<T>(caminho, { signal });
}

/**
 * Gravação (POST JSON). Quem chama envia `chaveOperacao` e `versaoEsperada`;
 * o servidor decide e devolve E-VAL, E-VER, E-PERM ou E-DUP com mensagem.
 */
export function enviarApi<T>(caminho: string, corpo: unknown): Promise<T> {
  return pedir<T>(caminho, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corpo),
  });
}

/** Chave de operação nova (idempotência no servidor), aleatória e sem relógio. */
export const novaChave = () => crypto.randomUUID();

async function pedir<T>(caminho: string, init: RequestInit): Promise<T> {
  let r: Response;
  const gravacao = !!init.method && init.method !== "GET";
  if (gravacao) limparCacheLeituras();
  try {
    r = await fetch(caminho, { credentials: "same-origin", cache: "no-store", ...init });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    throw new ErroApi("Sem conexão com o Portal. Confira a internet e tente de novo.", 0);
  } finally {
    // Também ao concluir: um GET em voo não repovoa com dado anterior à gravação.
    if (gravacao) limparCacheLeituras();
  }
  let corpo: unknown = null;
  try {
    corpo = await r.json();
  } catch {}
  if (r.ok) return corpo as T;
  const c = (corpo ?? {}) as { codigo?: string; mensagem?: string };
  if (r.status === 401 && typeof window !== "undefined") window.location.assign("/login/");
  throw new ErroApi(c.mensagem || GENERICA, r.status, c.codigo);
}

const cache = criarCacheLeituras();
const cacheAtivo = () => typeof window !== "undefined";
/** Esquece as respostas guardadas (saída da conta, entrada e gravações). */
export function limparCacheLeituras() {
  cache.limpar();
}

export interface Leitura<T> {
  dados: T | undefined;
  erro: string;
  /** Código padronizado do servidor (E-PERM, E-TMP…), quando houver. */
  codigo?: string;
  carregando: boolean;
  recarregar: () => void;
}

/**
 * Leitura de uma rota. `caminho` nulo não consulta (espera outra leitura).
 * Ao mudar o caminho, mantém os dados anteriores até chegarem os novos,
 * para a tela não piscar na navegação entre datas.
 */
/**
 * Leitura de uma rota. `caminho` nulo não consulta (espera outra leitura).
 * Ao mudar o caminho, mantém os dados anteriores (com `carregando`) até
 * chegarem os novos, para a tela não piscar na navegação entre datas; com
 * cache válido do novo caminho, mostra o cache e revalida em silêncio.
 */
export function useLeitura<T>(caminho: string | null): Leitura<T> {
  const [lido, setLido] = useState<{ caminho: string; dados: T }>();
  const [concluido, setConcluido] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [codigo, setCodigo] = useState<string>();
  const [rodada, setRodada] = useState(0);
  useEffect(() => {
    if (!caminho) return;
    const ctl = new AbortController();
    const geracao = cache.geracao();
    let descartada = false;
    setErro("");
    setCodigo(undefined);
    // Nova tentativa (caminho novo, "Tentar de novo" ou releitura): volta a carregando.
    setConcluido(null);
    lerApi<T>(caminho, ctl.signal)
      .then((d) => {
        if (ctl.signal.aborted) return;
        if (cacheAtivo()) cache.gravar(caminho, d, geracao);
        // GET iniciado antes de uma gravação: descartado, relê.
        if (geracao !== cache.geracao()) {
          descartada = true;
          return setRodada((n) => n + 1);
        }
        setLido({ caminho, dados: d });
      })
      .catch((e) => {
        if ((e as Error)?.name === "AbortError") return;
        setErro(e instanceof Error ? e.message : GENERICA);
        setCodigo(e instanceof ErroApi ? e.codigo : undefined);
      })
      .finally(() => {
        if (!ctl.signal.aborted && !descartada) setConcluido(caminho);
      });
    return () => ctl.abort();
  }, [caminho, rodada]);
  const recarregar = useCallback(() => setRodada((n) => n + 1), []);
  const { dados, carregando } = estadoLeitura<T>(
    caminho,
    lido,
    concluido,
    cacheAtivo() ? cache : criarCacheLeituras(),
  );
  return { dados, erro, codigo, carregando, recarregar };
}
