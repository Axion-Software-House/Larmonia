"use client";
/**
 * F2 · Dados da Coordenação lidos do servidor (`/api/coordenacao/*`).
 *
 * Fonte das telas da Coordenação ligadas ao servidor. Escopo de núcleos,
 * competência e datas são do servidor; nada aqui decide regra. As leituras
 * da Jornada (Momento Atual, detalhe) usam as rotas comuns de Jornada, que
 * já aceitam a Coordenação do núcleo.
 */
import { useMemo } from "react";
import { useLeitura } from "@/infrastructure/api-portal";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import {
  itemFilaComoSupport,
  pedidoCoordenacaoComoSupport,
  type ItemFilaServidor,
  type PedidoCoordenacaoServidor,
} from "@/domain/coordenacao-servidor";
import { momentoComoMoment, type LeituraMomentoServidor } from "@/domain/professor-servidor";

export { EsperaServidor } from "@/features/professor/servidor";

/** C-02 · fila de pedidos de apoio dos núcleos da sessão. */
export function useFilaCoordenacao() {
  const l = useLeitura<ItemFilaServidor[]>("/api/coordenacao/apoio/");
  const pedidos = useMemo(() => (l.dados ?? []).map(itemFilaComoSupport), [l.dados]);
  return { ...l, pedidos };
}

/** C-03 · pedido completo; sem id, não consulta. */
export function usePedidoCoordenacao(pedidoId: string | undefined) {
  const l = useLeitura<PedidoCoordenacaoServidor>(pedidoId ? `/api/coordenacao/apoio/${pedidoId}/` : null);
  const pedido = useMemo(() => (l.dados ? pedidoCoordenacaoComoSupport(l.dados) : undefined), [l.dados]);
  return { ...l, pedido };
}

/** Momento Atual vigente da Jornada, no modelo `Moment` (ou `undefined`). */
export function useMomentoDaJornada(jornadaId: string | undefined) {
  const l = useLeitura<LeituraMomentoServidor>(jornadaId ? `/api/professor/jornadas/${jornadaId}/momento-atual/` : null);
  const momento = useMemo(() => (l.dados?.vigente ? momentoComoMoment(l.dados.vigente) : undefined), [l.dados]);
  return { ...l, momento };
}

interface SessaoLida {
  autenticado: boolean;
  competencias?: string[];
  nome?: string | null;
}

/**
 * Contexto de atuação a enviar nas gravações (A6.2). Só quem tem as duas
 * competências precisa informar; a escolha segue o contexto da tela (acesso
 * à Coordenação pela Direção). O servidor confere e nunca concede nada.
 */
export function useAtuacao(): {
  atuacao?: "coordenacao" | "direcao";
  direcao: boolean;
  /** Nome da conta da sessão (para mostrar quem assume ou responde). */
  nome?: string;
} {
  const { direction } = useActingAuthor();
  const sessao = useLeitura<SessaoLida>("/api/sessao/");
  const c = sessao.dados?.competencias ?? [];
  const ambas = c.includes("direcao") && c.includes("coordenacao");
  const direcao = ambas ? direction : c.includes("direcao") || direction;
  return {
    atuacao: ambas ? (direction ? "direcao" : "coordenacao") : undefined,
    direcao,
    nome: sessao.dados?.nome ?? undefined,
  };
}
