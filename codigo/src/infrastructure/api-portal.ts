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
  try {
    r = await fetch(caminho, { credentials: "same-origin", cache: "no-store", ...init });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    throw new ErroApi("Sem conexão com o Portal. Confira a internet e tente de novo.", 0);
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
export function useLeitura<T>(caminho: string | null): Leitura<T> {
  const [dados, setDados] = useState<T>();
  const [erro, setErro] = useState("");
  const [codigo, setCodigo] = useState<string>();
  const [carregando, setCarregando] = useState(!!caminho);
  const [rodada, setRodada] = useState(0);
  useEffect(() => {
    if (!caminho) return;
    const ctl = new AbortController();
    setCarregando(true);
    lerApi<T>(caminho, ctl.signal)
      .then((d) => {
        setDados(d);
        setErro("");
        setCodigo(undefined);
      })
      .catch((e) => {
        if ((e as Error)?.name === "AbortError") return;
        setErro(e instanceof Error ? e.message : GENERICA);
        setCodigo(e instanceof ErroApi ? e.codigo : undefined);
      })
      .finally(() => {
        if (!ctl.signal.aborted) setCarregando(false);
      });
    return () => ctl.abort();
  }, [caminho, rodada]);
  const recarregar = useCallback(() => setRodada((n) => n + 1), []);
  return { dados, erro, codigo, carregando, recarregar };
}
