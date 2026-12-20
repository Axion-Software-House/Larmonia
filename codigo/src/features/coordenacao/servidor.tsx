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
  type AcompanhamentoSingularServidor,
  type ApresentacaoRecitalServidor,
  type CicloLidoServidor,
  type ConselhoListaItemServidor,
  type ConselhoSingularDetalheServidor,
  type DivergenciaIntegracaoServidor,
  type EdicaoRecitalDetalheServidor,
  type EdicaoRecitalServidor,
  type InconsistenciaGestaoServidor,
  type IndicacaoDetalheServidor,
  type IndicacaoGestaoServidor,
  type ItemFilaRelatorioServidor,
  type ItemFilaServidor,
  type ItemNivelamentoInstrumentalServidor,
  type ItemNivelamentoMisaServidor,
  type ItemSingularServidor,
  type JornadaCoordenacaoServidor,
  type JornadaDetalheCoordenacaoServidor,
  type MapaNivelamentoServidor,
  type OfertaDetalheServidor,
  type OfertaResumoServidor,
  type OrientacaoPublicadaServidor,
  type PedidoCoordenacaoServidor,
  type ProfessorCoordenacaoServidor,
  type PublicacaoMuralServidor,
  type RelatorioLidoServidor,
  type RespostaTransicoesCoordenacaoServidor,
  type VisaoCoordenacaoServidor,
} from "@/domain/coordenacao-servidor";
import {
  momentoComoMoment,
  type AulaDaJornadaServidor,
  type LeituraMomentoServidor,
} from "@/domain/professor-servidor";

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
  /** Competência real de Direção na sessão (não o modo de navegação). */
  competenciaDirecao: boolean;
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
    competenciaDirecao: c.includes("direcao"),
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

/** C-08 · fila consolidada das trilhas Instrumental e MISA. */
export function useNivelamentosCoordenacao() {
  return useLeitura<{
    dataReferencia: string;
    instrumental: ItemNivelamentoInstrumentalServidor[];
    misa: ItemNivelamentoMisaServidor[];
  }>("/api/coordenacao/nivelamento/");
}

/** C-08 · leitura detalhada do mapa ou MISA da Jornada. */
export function useNivelamentoCoordenacao(jornadaId: string | undefined) {
  return useLeitura<MapaNivelamentoServidor>(
    jornadaId ? `/api/coordenacao/nivelamento/${jornadaId}/` : null,
  );
}

/** C-09 / C-12 / C-13 · indicações de experiência nos núcleos da sessão. */
export function useIndicacoesCoordenacao() {
  return useLeitura<IndicacaoGestaoServidor[]>("/api/coordenacao/indicacoes/");
}

/** C-09 / C-12 · indicação com histórico e justificativa interna (C1). */
export function useIndicacaoCoordenacao(id: string | undefined) {
  return useLeitura<IndicacaoDetalheServidor>(
    id ? `/api/coordenacao/indicacoes/${id}/` : null,
  );
}

/** C-11 · acompanhamentos do Núcleo Singular nos núcleos da sessão. */
export function useSingularListaCoordenacao() {
  return useLeitura<ItemSingularServidor[]>("/api/coordenacao/singular/");
}

/** C-11 · detalhe do Singular com versões, campos C1 e conselhos. */
export function useSingularDetalheCoordenacao(jornadaId: string | undefined) {
  return useLeitura<AcompanhamentoSingularServidor>(
    jornadaId ? `/api/coordenacao/singular/${jornadaId}/` : null,
  );
}

/** C-11 · discussões do Conselho Pedagógico Singular. */
export function useConselhosCoordenacao() {
  return useLeitura<ConselhoListaItemServidor[]>("/api/coordenacao/conselhos/");
}

/** C-11 · discussão detalhada do Conselho com contribuições e síntese. */
export function useConselhoDetalheCoordenacao(id: string | undefined) {
  return useLeitura<ConselhoSingularDetalheServidor>(
    id ? `/api/coordenacao/conselhos/${id}/` : null,
  );
}

/** C-12 · edições do Recital Larmonia. */
export function useEdicoesRecitalCoordenacao() {
  return useLeitura<EdicaoRecitalServidor[]>("/api/coordenacao/recital/edicoes/");
}

/** C-12 · detalhe de uma edição do Recital com histórico. */
export function useEdicaoRecitalCoordenacao(id: string | undefined) {
  return useLeitura<EdicaoRecitalDetalheServidor>(
    id ? `/api/coordenacao/recital/edicoes/${id}/` : null,
  );
}

/** C-12 · apresentações do Recital (opcionalmente filtradas por edição). */
export function useApresentacoesRecital(edicaoId?: string) {
  const qs = edicaoId ? `?edicaoId=${encodeURIComponent(edicaoId)}` : "";
  return useLeitura<ApresentacaoRecitalServidor[]>(`/api/recital/apresentacoes/${qs}`);
}

/** C-13 · ofertas de Encontros e Sessões nos núcleos da sessão. */
export function useOfertasCoordenacao() {
  return useLeitura<OfertaResumoServidor[]>("/api/coordenacao/ofertas/");
}

/** C-13 · tipos de oferta que a sessão pode usar (ativos; a Direção vê todos). */
export function useTiposOferta() {
  return useLeitura<
    { id: string; nome: string; finalidade: string; situacao: string }[]
  >("/api/coordenacao/tipos-oferta/");
}

/** C-13 · detalhe da oferta com histórico e participações docentes. */
export function useOfertaDetalheCoordenacao(id: string | undefined) {
  return useLeitura<OfertaDetalheServidor>(
    id ? `/api/coordenacao/ofertas/${id}/` : null,
  );
}

/** C-01 · visão inicial consolidada da Coordenação. */
export function useVisaoCoordenacao() {
  return useLeitura<VisaoCoordenacaoServidor>("/api/coordenacao/visao/");
}

/** C-05 · detalhe completo de uma Jornada para a Coordenação. */
export function useJornadaDetalheCoordenacao(id: string | undefined) {
  return useLeitura<JornadaDetalheCoordenacaoServidor>(
    id ? `/api/coordenacao/jornadas/${id}/` : null,
  );
}

/** C-14 · lista de substituições e trocas definitivas de titularidade. */
export function useTransicoesCoordenacao() {
  return useLeitura<RespostaTransicoesCoordenacaoServidor>(
    "/api/coordenacao/transicoes/",
  );
}

/** C-05 · aulas registradas de uma Jornada. */
export function useAulasJornadaCoordenacao(id: string | undefined) {
  return useLeitura<AulaDaJornadaServidor[]>(
    id ? `/api/professor/jornadas/${id}/aulas/` : null,
  );
}

/** C-05 · marcos da Jornada. */
export function useMarcosJornadaCoordenacao(id: string | undefined) {
  return useLeitura<{ id: string; titulo: string; data: string; detalhe: string }[]>(
    id ? `/api/professor/jornadas/${id}/marcos/` : null,
  );
}
