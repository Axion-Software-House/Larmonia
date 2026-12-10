"use client";
/**
 * F2 · Dados do Professor lidos do servidor (`/api/professor/*`).
 *
 * Fonte das telas ligadas ao servidor (P-01, P-02, P-18): Jornadas da
 * carteira, agenda por período e pendências, sempre do professor da sessão
 * e com a data de referência do servidor. Nada aqui decide regra.
 */
import type { ReactNode } from "react";
import { useMemo } from "react";
import { PageLoading } from "@/components/molecules/page-loading";
import { useLeitura, type Leitura } from "@/infrastructure/api-portal";
import {
  aulaComoOcorrencia,
  pendenciaComoAtencao,
  type RespostaAgenda,
  type RespostaJornadas,
  type RespostaPendencias,
  type PublicacaoServidor,
  type DetalheJornadaServidor,
} from "@/domain/professor-servidor";
import type { Person } from "@/domain/models";
import { FalhaLeitura } from "@/features/institutional/system-screens";
import { ScreenHero } from "@/features/institutional/screen-hero";

export const useJornadasProfessor = () => useLeitura<RespostaJornadas>("/api/professor/jornadas/");

export function usePendenciasProfessor() {
  const l = useLeitura<RespostaPendencias>("/api/professor/pendencias/");
  const itens = useMemo(() => (l.dados?.itens ?? []).map(pendenciaComoAtencao), [l.dados]);
  return { ...l, itens };
}

/** Aulas do período (até 62 dias, regra do servidor); `null` espera. */
export function useAgendaProfessor(periodo: { de: string; ate: string } | null) {
  const l = useLeitura<RespostaAgenda>(
    periodo ? `/api/professor/agenda/?de=${periodo.de}&ate=${periodo.ate}` : null,
  );
  const aulas = useMemo(
    () => (l.dados ? l.dados.aulas.map((a) => aulaComoOcorrencia(a, l.dados!.dataReferencia)) : []),
    [l.dados],
  );
  return { ...l, aulas };
}

export const useMuralProfessor = () => useLeitura<PublicacaoServidor[]>("/api/professor/mural/");

/**
 * Enquanto alguma leitura não chegou: carregamento na composição da S-06
 * (título da tela + esqueleto); falha sem dados: erro recuperável (S-07) ou
 * acesso negado (S-03). Com tudo carregado, devolve `null` e a tela segue.
 */
export function EsperaServidor({
  leituras,
  title,
  label,
  profile = "professor",
}: {
  leituras: Leitura<unknown>[];
  title: string;
  label: string;
  profile?: "professor" | "coordenacao" | "direcao";
}): ReactNode {
  const falha = leituras.find((l) => l.erro && l.dados === undefined);
  if (falha)
    return (
      <FalhaLeitura
        mensagem={falha.erro}
        codigo={falha.codigo}
        profile={profile}
        onRetry={() => leituras.forEach((l) => l.erro && l.recarregar())}
      />
    );
  if (leituras.some((l) => l.dados === undefined))
    return (
      <div className="lp-rec ds-scope sx-screen">
        <ScreenHero title={title} />
        <div className="lp-rec-card sx-loading">
          <PageLoading label={label} />
        </div>
      </div>
    );
  return null;
}


/**
 * Pessoa e titular de uma Jornada (GET /api/professor/jornadas/{id}/), no
 * modelo `Person` das telas. Sem id, não consulta.
 */
export function usePessoaDaJornada(jornadaId: string | undefined) {
  const l = useLeitura<DetalheJornadaServidor>(jornadaId ? `/api/professor/jornadas/${jornadaId}/` : null);
  const d = l.dados;
  const person: Person | undefined = d
    ? {
        id: d.id,
        name: d.pessoaNome,
        instrument: d.descricao,
        nucleus: d.nucleoNome + (d.etapa ? " · " + d.etapa : ""),
        age: 0,
      }
    : undefined;
  return {
    leitura: l,
    person,
    titular: d?.titular?.nome ?? "",
    papel: d?.meuPapel,
    etapa: d?.etapa ?? null,
    nucleoId: d?.nucleoId ?? "",
  };
}
