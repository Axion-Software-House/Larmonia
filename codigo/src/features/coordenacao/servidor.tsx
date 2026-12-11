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
  type CicloLidoServidor,
  type DivergenciaIntegracaoServidor,
  type InconsistenciaGestaoServidor,
  type ItemFilaRelatorioServidor,
  type ItemFilaServidor,
  type JornadaCoordenacaoServidor,
  type OrientacaoPublicadaServidor,
  type PedidoCoordenacaoServidor,
  type ProfessorCoordenacaoServidor,
  type PublicacaoMuralServidor,
  type RelatorioLidoServidor,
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
  profissionalId?: string;
  competencias?: string[];
  nucleosVigentes?: string[];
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
  profissionalId?: string;
  nucleosVigentes: string[];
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
    profissionalId: sessao.dados?.profissionalId,
    nucleosVigentes: sessao.dados?.nucleosVigentes ?? [],
  };
}

/** C-07 · fila de relatórios nos núcleos da sessão. */
export function useRelatoriosCoordenacao() {
  return useLeitura<ItemFilaRelatorioServidor[]>("/api/coordenacao/relatorios/");
}

/** C-07 · leitura completa de um relatório. */
export function useRelatorioCoordenacao(jornadaId: string | undefined) {
  return useLeitura<RelatorioLidoServidor>(
    jornadaId ? `/api/coordenacao/relatorios/${jornadaId}/` : null,
  );
}

/** C-10 · inconsistências nos núcleos da sessão. */
export function useInconsistenciasCoordenacao() {
  return useLeitura<InconsistenciaGestaoServidor[]>("/api/coordenacao/inconsistencias/");
}

/** C-10 · divergências de integração INT-01. */
export function useDivergenciasIntegracao() {
  return useLeitura<{ divergencias: DivergenciaIntegracaoServidor[] }>(
    "/api/integracao/divergencias/",
  );
}

/** C-06 / C-07 / C-08 · ciclos pedagógicos nos núcleos da sessão. */
export function useCiclosCoordenacao() {
  return useLeitura<CicloLidoServidor[]>("/api/coordenacao/ciclos/");
}

/** C-06 · orientações pedagógicas publicadas nos núcleos da sessão. */
export function useOrientacoesCoordenacao() {
  return useLeitura<OrientacaoPublicadaServidor[]>("/api/coordenacao/orientacoes/");
}

/** C-06 · publicações do mural institucional. */
export function useMuralCoordenacao() {
  return useLeitura<PublicacaoMuralServidor[]>("/api/coordenacao/mural/");
}

/** C-05 / C-06 / C-11 / C-14 · Jornadas nos núcleos da sessão. */
export function useJornadasCoordenacao() {
  return useLeitura<{ dataReferencia: string; jornadas: JornadaCoordenacaoServidor[] }>(
    "/api/coordenacao/jornadas/",
  );
}

/** C-04 / C-06 / C-14 · carteira docente e lista de docentes ativos. */
export function useProfessoresCoordenacao() {
  return useLeitura<{
    dataReferencia: string;
    professores: ProfessorCoordenacaoServidor[];
    todosDocentes: { id: string; nome: string }[];
  }>("/api/coordenacao/professores/");
}
