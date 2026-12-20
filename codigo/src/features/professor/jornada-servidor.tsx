"use client";
/**
 * F2 · Jornada do aluno lida do servidor (P-03 e, pela mesma fonte, P-13).
 *
 * Junta as leituras da Jornada: detalhe e titular, aulas registradas,
 * Momento Atual, Singular compartilhado, pedidos de apoio, indicações,
 * mapa ou observações MISA, relatório, marcos consolidados e orientações.
 * Monta os mesmos registros (`JourneyRecord`) e blocos que as telas
 * aprovadas já exibem. Nenhuma regra aqui: escopo, autoria e versões são do
 * servidor (src/server/servicos/).
 */
import { useState } from "react";
import { enviarApi, useLeitura, type Leitura } from "@/infrastructure/api-portal";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { dateLabel, moveDay } from "@/domain/selectors";
import { momentLabels } from "@/data/catalog";
import {
  aulaDaJornadaComoLesson,
  momentoComoMoment,
  type AulaDaJornadaServidor,
  type DetalheJornadaServidor,
  type LeituraMomentoServidor,
  type PedidoApoioServidor,
  type PedidoVisivelServidor,
  pedidoComoSupport,
} from "@/domain/professor-servidor";
import type { Lesson, Occurrence, Person } from "@/domain/models";
import {
  LessonVersionTopics,
  RecordTopics,
  type JourneyRecord,
} from "@/components/organisms/journey-history";
import { Disclosure } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { useAgendaProfessor, useJornadasProfessor } from "./servidor";

// ---------------------------------------------------------------------------
// Contratos (subconjunto do que as telas mostram)
// ---------------------------------------------------------------------------

export interface SingularServidor {
  ativo: boolean;
  foco: string;
  nivel: string;
  especialista: string;
  estrategias: string[];
  responsavel: string;
  revisao: string | null;
  situacao: string;
}
export interface PedidoApoioCompleto extends PedidoApoioServidor {
  contexto: string;
  historico: { id: string; tipo: string; texto: string; autorNome: string; registradoEm: string }[];
}
export interface IndicacaoServidor {
  id: string;
  jornadaId: string;
  tipo: string;
  outra: string | null;
  edicaoNome: string | null;
  cuidados: string | null;
  contribuicao: string;
  evidencias: string;
  autorNome: string;
  data: string;
  participacao: string;
  situacao: string;
}
export interface MapaResumoServidor {
  misa: boolean;
  versao: number;
  versaoConteudo: number;
  /** Leitura por conteúdo da versão vigente (chave: conteúdo-dimensão-…). */
  conteudos: Record<string, { state?: string }>;
  autorNome: string | null;
  data: string | null;
}
export interface ObservacaoMisaServidor {
  id: string;
  autorNome: string;
  data: string;
  referencia: string;
  descricao: string;
  mediacao: string | null;
  editadaEm: string | null;
}
export interface RelatorioResumoServidor {
  situacao: string;
  ajuste: { bloco: string | null; pedido: string | null } | null;
  versoes: { versaoConteudo: number; blocos: string[]; retificacao: boolean; autorNome: string; data: string }[];
  decisoes: { versaoConteudo: number; acao: string; comentario: string | null; autorNome: string }[];
}
export interface MarcoServidor {
  id: string;
  versaoMapa: number;
  instrumento: string;
  mudancas: { dimensao: string; nivel: string; conteudo: string; antes: string; depois: string }[];
  autorNome: string;
  registradoEm: string;
}
export interface OrientacaoServidor {
  orientacaoId: string;
  versao: number;
  titulo: string | null;
  texto: string;
  origem: "coordenacao" | "direcao";
  autorNome: string;
  publicadaEm: string;
  lida: boolean;
}

/** Marco consolidado no formato da linha do tempo (CT-12). */
export interface MarcoDaJornada {
  id: string;
  date: string;
  author: string;
  instrument: string;
  version: number;
  changes: { content: string; dimension: string; level: string; before: string; after: string }[];
}

const im = (etapa: string | null | undefined) => /^IM[123]$/.test(etapa ?? "");

// ---------------------------------------------------------------------------
// Leituras
// ---------------------------------------------------------------------------

/** Resposta que não é lista conta como sem itens, nunca como exceção. */
const lista = <T,>(x: T[] | null | undefined): T[] => (Array.isArray(x) ? x : []);

export function useJornadaServidor(jornadaId: string) {
  const hoje = useHojeServidor();
  const base = `/api/professor/jornadas/${jornadaId}/`;
  const detalhe = useLeitura<DetalheJornadaServidor>(base);
  const d = detalhe.dados;
  const misa = im(d?.etapa);
  const aulas = useLeitura<AulaDaJornadaServidor[]>(base + "aulas/");
  const momento = useLeitura<LeituraMomentoServidor>(base + "momento-atual/");
  const singular = useLeitura<SingularServidor | null>(base + "singular/");
  const titular = d?.meuPapel === "titular" || d?.meuPapel === "substituicao";
  const apoios = useLeitura<(PedidoApoioCompleto & PedidoVisivelServidor)[]>(
    titular ? `/api/professor/apoio/?jornada=${jornadaId}` : null,
  );
  const indicacoes = useLeitura<IndicacaoServidor[]>(d?.meuPapel === "titular" ? "/api/professor/indicacoes/" : null);
  const mapa = useLeitura<MapaResumoServidor>(d && !misa ? base + "mapa/" : null);
  const obs = useLeitura<ObservacaoMisaServidor[]>(d && misa ? base + "misa/" : null);
  const relatorio = useLeitura<RelatorioResumoServidor>(base + "relatorio/");
  const marcos = useLeitura<MarcoServidor[]>(base + "marcos/");
  const orientacoesLidas = useLeitura<{ orientacoes: OrientacaoServidor[] }>(base + "orientacoes/");
  const orientacoes: Leitura<OrientacaoServidor[]> = {
    ...orientacoesLidas,
    dados: orientacoesLidas.dados?.orientacoes,
  };
  const ref = hoje?.iso || momento.dados?.dataReferencia || "";
  const jornadas = useJornadasProfessor();
  const agenda = useAgendaProfessor(ref ? { de: moveDay(ref, -55), ate: moveDay(ref, 6) } : null);

  const person: Person | undefined = d
    ? {
        id: d.id,
        name: d.pessoaNome,
        instrument: d.descricao,
        nucleus: d.nucleoNome + (d.etapa ? " · " + d.etapa : ""),
        age: 0,
      }
    : undefined;
  const lessons: Lesson[] = lista(aulas.dados).map((a) => aulaDaJornadaComoLesson(a, jornadaId));
  const moment = momento.dados?.vigente ? momentoComoMoment(momento.dados.vigente) : undefined;
  const momentHistory = (momento.dados?.historico ?? []).map(momentoComoMoment);
  const rows: Occurrence[] = agenda.aulas;
  // Próxima aula planejável (de hoje em diante, sem registro, como titular).
  const next = rows
    .filter(
      (o) =>
        o.members.includes(jornadaId) &&
        o.state !== "Cancelada" &&
        !o.registered &&
        !o.substitute &&
        o.date >= ref,
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const milestones: MarcoDaJornada[] = lista(marcos.dados).map((m) => ({
    id: m.id,
    date: m.registradoEm,
    author: m.autorNome,
    instrument: m.instrumento,
    version: m.versaoMapa,
    changes: m.mudancas.map((c) => ({
      content: c.conteudo,
      dimension: c.dimensao,
      level: c.nivel,
      before: c.antes,
      after: c.depois,
    })),
  }));
  // Leituras obrigatórias para abrir a tela; as demais completam os painéis.
  const essenciais: Leitura<unknown>[] = [detalhe, aulas, momento];
  return {
    ref,
    detalhe,
    essenciais,
    person,
    misa,
    lessons,
    moment,
    momentHistory,
    singular: singular.dados?.ativo ? singular.dados : null,
    apoios: lista(apoios.dados).filter((x) => x.ator !== "Encerrados"),
    todosApoios: lista(apoios.dados),
    /** Os mesmos pedidos no modelo `Support` (regras de exibição do domínio). */
    supports: lista(apoios.dados).map(pedidoComoSupport),
    /** Outras Jornadas da mesma pessoa na carteira (pelo identificador, nunca pelo nome). */
    jornadasDaPessoa: (jornadas.dados?.jornadas ?? []).filter((x) => d && x.pessoaId === d.pessoaId),
    indicacoes: lista(indicacoes.dados).filter((x) => x.jornadaId === jornadaId),
    mapa: mapa.dados,
    observacoes: lista(obs.dados),
    relatorio: relatorio.dados,
    milestones,
    orientacoes,
    rows,
    agenda,
    next,
    reler: () => {
      aulas.recarregar();
      momento.recarregar();
      agenda.recarregar();
      orientacoes.recarregar();
    },
  };
}
export type JornadaServidor = ReturnType<typeof useJornadaServidor>;

// ---------------------------------------------------------------------------
// Registros da linha do tempo (mesmos tipos e blocos de useJourneyRecords)
// ---------------------------------------------------------------------------

export function registrosDaJornada(j: JornadaServidor, jornadaId: string): JourneyRecord[] {
  const out: JourneyRecord[] = [];
  for (const l of j.lessons) {
    const m = l.members[0];
    out.push({
      id: l.id,
      type: "Aulas",
      date: l.date,
      title: String(l.focus || "") || l.work,
      author: l.author,
      body: (
        <>
          <p>Participação: {m?.presence}</p>
          {m?.presence === "Presente" && (
            <>
              <div className="topic">
                <h3>Trabalho realizado</h3>
                <p>{l.work}</p>
              </div>
              <div className="topic">
                <h3>Observação individual</h3>
                <p>{m.note || "Sem observação adicional"}</p>
              </div>
              <div className="topic">
                <h3>Continuidade</h3>
                <p>{l.next}</p>
              </div>
            </>
          )}
          <Disclosure title="Versão vigente">
            <div className="topic">
              <strong>
                Versão {l.version} · {l.author}
              </strong>
              <LessonVersionTopics record={l} personId={jornadaId} />
            </div>
          </Disclosure>
          <PortalLink screen={l.substitution ? "P-10" : "P-04"} params={{ j: jornadaId, o: l.occurrence }}>
            Consultar registro
          </PortalLink>
        </>
      ),
    });
  }
  for (const m of [...j.momentHistory, ...(j.moment ? [j.moment] : [])])
    out.push({
      id: "moment" + m.version,
      type: "Momento Atual",
      date: m.date,
      title: "Momento Atual · versão " + m.version,
      author: m.author,
      body: <RecordTopics record={m} labels={momentLabels} />,
    });
  for (const r of j.todosApoios) {
    const last = r.historico.at(-1);
    out.push({
      id: r.id,
      type: "Apoios",
      date: last?.registradoEm ?? "",
      title: r.assunto,
      author: "Professor e coordenação",
      body: (
        <>
          <p>{r.situacao}</p>
          {r.historico.map((h) => (
            <div className="topic" key={h.id}>
              <strong>{h.autorNome}</strong>
              <p>{h.texto}</p>
            </div>
          ))}
          <PortalLink screen="P-06" params={{ j: jornadaId, s: r.id }}>
            Abrir acompanhamento
          </PortalLink>
        </>
      ),
    });
  }
  if (j.mapa && j.mapa.versao > 0)
    out.push({
      id: "map" + j.mapa.versaoConteudo,
      type: "Nivelamento",
      date: j.mapa.data ?? "",
      title: "Mapa · versão " + j.mapa.versaoConteudo,
      author: j.mapa.autorNome ?? "",
      body: (
        <>
          <p>Leitura individual por conteúdo preservada.</p>
          <PortalLink screen="P-08" params={{ j: jornadaId }}>
            Consultar mapa e versões
          </PortalLink>
        </>
      ),
    });
  for (const v of lista(j.relatorio?.versoes))
    out.push({
      id: "report" + v.versaoConteudo,
      type: "Relatórios",
      date: v.data,
      title: "Relatório · versão " + v.versaoConteudo,
      author: v.autorNome,
      body: (
        <>
          <p>{j.relatorio?.situacao}</p>
          <PortalLink screen="P-09" params={{ j: jornadaId }}>
            Consultar relatório atual
          </PortalLink>
        </>
      ),
    });
  for (const o of j.observacoes)
    out.push({
      id: o.id,
      type: "Evolução individual",
      date: o.data,
      title: o.referencia,
      author: o.autorNome,
      body: (
        <>
          <p>{o.descricao}</p>
          {o.mediacao && <p>{o.mediacao}</p>}
        </>
      ),
    });
  for (const i of j.indicacoes)
    out.push({
      id: i.id,
      type: "Experiências",
      date: i.data,
      title: i.tipo,
      author: i.autorNome,
      body: (
        <>
          <p>{i.contribuicao}</p>
          <p>{i.evidencias}</p>
          <p>{i.situacao}</p>
          <PortalLink screen="P-07" params={{ j: jornadaId }}>
            Consultar experiência
          </PortalLink>
        </>
      ),
    });
  return out;
}

// ---------------------------------------------------------------------------
// Orientações da coordenação (cartão da P-03, ESC-13)
// ---------------------------------------------------------------------------

const rotuloOrigem = (o: OrientacaoServidor) =>
  o.origem === "direcao" ? "Orientação da Direção" : "Orientação da coordenação";

export function GuidanceCardServidor({
  jornadaId,
  orientacoes,
  referencia,
}: {
  jornadaId: string;
  orientacoes: Leitura<OrientacaoServidor[]>;
  /** Referência institucional do núcleo (MISA ou núcleo), sempre disponível. */
  referencia: { im: boolean; nucleus: string; text: string };
}) {
  const [erro, setErro] = useState("");
  const lista = orientacoes.dados ?? [];
  const naoLidas = lista.filter((o) => !o.lida).length;
  const latest = lista[0];
  const marcar = async (o: OrientacaoServidor) => {
    setErro("");
    try {
      await enviarApi(`/api/professor/jornadas/${jornadaId}/orientacoes/leitura/`, {
        orientacaoId: o.orientacaoId,
        versao: o.versao,
      });
      orientacoes.recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível registrar a leitura.");
    }
  };
  const item = (o: OrientacaoServidor, resumo: boolean) => (
    <article className={`lp-guidance-item ${resumo ? "is-summary" : ""}`} key={o.orientacaoId + ":" + o.versao}>
      <header>
        <strong>
          {rotuloOrigem(o)} · {o.autorNome}
        </strong>
        <span>{dateLabel(o.publicadaEm)}</span>
      </header>
      <span className="lp-guidance-title">
        {o.titulo || rotuloOrigem(o)}
        {resumo ? "" : " · versão " + o.versao}
      </span>
      <p className={resumo ? "lp-clamp-3" : undefined}>{o.texto}</p>
      <div className="lp-guidance-actions">
        {!o.lida ? (
          <button type="button" className="lp-chip-button" onClick={() => marcar(o)}>
            Marcar como consultada
          </button>
        ) : (
          !resumo && (
            <span className="lp-guidance-read">
              <Icon name="done" size={16} />
              Consultada
            </span>
          )
        )}
      </div>
    </article>
  );
  return (
    <section className="lp-journey-card lp-side-card lp-guidance">
      <div className="lp-side-row">
        <span className="lp-side-eyebrow is-orange">
          <Icon name="forum" size={16} />
          Orientação pedagógica
        </span>
        {naoLidas > 0 && <span className="lp-new-tag">Nova</span>}
      </div>
      <h2>Orientações da coordenação</h2>
      {latest ? (
        item(latest, true)
      ) : (
        <p className="lp-side-text">
          Sem orientação específica para esta jornada. A referência institucional de{" "}
          {referencia.im ? "MISA" : referencia.nucleus} está disponível abaixo.
        </p>
      )}
      {erro && (
        <p role="alert" className="error">
          {erro}
        </p>
      )}
      <details id="orientacoes-pedagogicas" className="lp-more">
        <summary>
          {lista.length > 1
            ? `Ver as ${lista.length} orientações`
            : "Ver orientação completa e referência"}
          <Icon name="expand_more" size={18} />
        </summary>
        <div className="lp-side-body">
          {lista.map((o) => item(o, false))}
          <div className="lp-guidance-reference">
            <strong>Referência institucional · {referencia.im ? "MISA" : referencia.nucleus}</strong>
            <p>{referencia.text}</p>
            {referencia.im && (
              <ul>
                <li>Movimento: participação corporal nas propostas musicais.</li>
                <li>Interação: encontros musicais com o professor e com o grupo.</li>
                <li>Som: escuta, exploração e intenção sonora.</li>
                <li>Acolhimento: segurança e confiança ao longo de toda a aula.</li>
              </ul>
            )}
          </div>
          <small className="lp-side-note">Consulta para o planejamento.</small>
        </div>
      </details>
      <PortalLink screen="P-12" className="lp-link lp-side-link">
        Abrir Orientações
        <Icon name="arrow_forward" size={16} />
      </PortalLink>
    </section>
  );
}
