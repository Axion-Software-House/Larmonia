"use client";
/**
 * P-02 · Meus alunos — no padrão visual do novo Início do Professor
 * (06/12/2026, aprovado pela Direção): cartão de cabeçalho com a marca,
 * números em cores da logo, gráfico de alunos por instrumento e cartões de
 * atendimento com a cor do formato. Composição anterior: Stitch
 * (p02_carteira_de_alunos / p02_carteira_de_alunos_desktop).
 * Mesmos dados, filtros, paginação, agrupamento por dia e destinos da versão
 * anterior; a carteira continua organizada por atendimento (ocorrência), e cada
 * participante de dupla/turma mantém o acesso à própria Jornada.
 *
 * F2 (09/12/2026): carteira, aulas e pendências vêm do servidor
 * (`/api/professor/jornadas/`, `/api/professor/agenda/` e
 * `/api/professor/pendencias/`), só do professor da sessão. Período das
 * aulas: da data de referência do servidor até o sábado da semana seguinte.
 * "Vínculos encerrados" (11/12/2026): `/api/professor/vinculos-encerrados/`,
 * só os do professor da sessão, sem ligação para a Jornada (o antigo titular
 * deixa de ter acesso a ela; E5 v1.6).
 */
import { createContext, useContext, useState } from "react";
import { pageSlice, searchText } from "@/domain/collections";
import { Pagination } from "@/components/molecules/pagination";
import { dayLabel, moveDay } from "@/domain/selectors";
import { useDraft } from "@/infrastructure/use-draft";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Avatar } from "@/components/molecules/ds";
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustButton, AdjustPanel, adjustGroups } from "@/components/molecules/adjust-filters";
import { RankedBars, SegmentedBar } from "@/components/organisms/charts";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { useLeitura } from "@/infrastructure/api-portal";
import type { Attention, Occurrence } from "@/domain/models";
import {
  atencaoDaAula,
  pessoasDasJornadas,
  semanaDe,
  type PessoaDaJornada,
} from "@/domain/professor-servidor";
import {
  EsperaServidor,
  useAgendaProfessor,
  useJornadasProfessor,
  usePendenciasProfessor,
} from "./servidor";

type Situacao = "proxima" | "agendada" | "realizada" | "cancelada";
/** Situação da aula: cor e texto padronizados em cartões, lista e gráfico. */
const SITUACAO: Record<Situacao, { label: string; icon: string }> = {
  proxima: { label: "Próxima aula", icon: "alarm" },
  agendada: { label: "Agendada", icon: "event" },
  realizada: { label: "Realizada", icon: "task_alt" },
  cancelada: { label: "Cancelada", icon: "event_busy" },
};
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const span = (o: Occurrence) => o.time + (o.end ? " – " + o.end : "");

/** Dados do servidor compartilhados pelos cartões e linhas da carteira. */
const Carteira = createContext<{ itens: Attention[]; pessoas: Map<string, PessoaDaJornada> }>({
  itens: [],
  pessoas: new Map(),
});

export function Students() {
  const hoje = useHojeServidor();
  const pend = usePendenciasProfessor();
  const jornadas = useJornadasProfessor();
  const referencia = hoje?.iso || pend.dados?.dataReferencia || "";
  const agenda = useAgendaProfessor(
    referencia ? { de: referencia, ate: semanaDe(moveDay(referencia, 7)).ate } : null,
  );
  const [showFilters, setShowFilters] = useState(false);
  const { value, save, error } = useDraft("roster", {
    search: "",
    format: "Todos os formatos",
    view: "Todos",
    map: "Todos os mapas",
    page: 1,
    layout: "list",
  });
  const layout = value.layout === "cards" ? "cards" : "list";
  const dataReferencia = agenda.dados?.dataReferencia || referencia;
  const itens = pend.itens;
  // Carteira ativa = titularidade vigente (servidor); as aulas que conduzo
  // na data (titular ou substituto) também vêm filtradas pelo servidor.
  const carteira = (jornadas.dados?.jornadas ?? []).filter((j) => j.papel === "titular");
  const pessoas = pessoasDasJornadas(jornadas.dados?.jornadas ?? [], agenda.dados?.aulas ?? []);
  const nome = (id: string) => pessoas.get(id)?.name ?? "";
  const all = agenda.aulas.filter((o) => o.date >= dataReferencia);
  // Mesmos critérios da versão anterior; o período é aplicado por último para
  // que as contagens de Hoje/Todos reflitam os demais filtros.
  const mapaPendente = (id: string) => itens.some((a) => a.pending && a.screen === "P-08" && a.person === id);
  const matching = all.filter(
    (o) =>
      (value.format === "Todos os formatos" || o.kind === value.format) &&
      searchText(o.name + " " + o.members.map(nome).join(" ")).includes(searchText(value.search)) &&
      (value.map === "Todos os mapas" || o.members.some(mapaPendente)),
  );
  const todayCount = matching.filter((o) => o.date === dataReferencia).length;
  const rows = matching.filter(
    (o) => value.view === "Todos" || o.date === dataReferencia,
  );
  const paged = pageSlice(
    [...rows].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    value.page,
  );
  const pendingTotal = itens.filter((a) => a.pending).length;
  // Grupo = mesmos participantes (o servidor não tem identificador de grupo).
  const grupos = (k: string) =>
    new Set(all.filter((o) => o.kind === k).map((o) => [...o.members].sort().join("|"))).size;
  const duplas = grupos("Dupla");
  const turmas = grupos("Turma");
  const journeys = carteira.length;
  const activeFilters =
    Number(value.format !== "Todos os formatos") +
    Number(value.map !== "Todos os mapas");
  const anyFilter =
    !!value.search || value.view !== "Todos" || activeFilters > 0;
  // Alunos da carteira por instrumento (informativo; sem meta nem desempenho).
  const byInstrument = Object.entries(
    carteira.reduce<Record<string, number>>((acc, j) => {
      const k = j.descricao || "Outro";
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {}),
  ).map(([label, value]) => ({ label, value }));
  const studentsShown = new Set(rows.flatMap((o) => o.members)).size;
  // "Próxima aula": a primeira aula agendada a partir da data de referência
  // do servidor, sem relógio do navegador (AUD-04/05).
  const nextId = [...all]
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .find((o) => o.state === "Agendada")?.id;
  const situacao = (o: Occurrence): Situacao =>
    o.state === "Cancelada"
      ? "cancelada"
      : o.state === "Realizada"
        ? "realizada"
        : o.id === nextId
          ? "proxima"
          : "agendada";
  const porSituacao = (["realizada", "proxima", "agendada", "cancelada"] as Situacao[]).map(
    (k) => ({ key: k, label: SITUACAO[k].label, value: all.filter((o) => situacao(o) === k).length }),
  );
  const clear = () =>
    save({
      search: "",
      view: "Todos",
      format: "Todos os formatos",
      map: "Todos os mapas",
      page: 1,
      layout,
    });
  const formatChoices = ["Todos os formatos", "Individual", "Dupla", "Turma"].map((f) => ({
    value: f,
    label: f === "Todos os formatos" ? "Todos" : f,
    count: all.filter((o) => f === "Todos os formatos" || o.kind === f).length,
  }));
  const days = [...new Set(paged.rows.map((o) => o.date))].sort();
  const espera = EsperaServidor({ leituras: [agenda, pend, jornadas], title: "Meus alunos", label: "Abrindo seus alunos…" });
  if (espera) return espera;
  return (
    <Carteira.Provider value={{ itens, pessoas }}>
    <div className={`ts-students ds-scope layout-${layout}`}>
      <header className="tv-welcome ts-head">
        <div className="tv-welcome-text">
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? dayLabel(dataReferencia))}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Meus alunos
          </h1>
          <p className="tv-lead">
            Você acompanha <strong>{plural(journeys, "aluno", "alunos")}</strong> em{" "}
            {plural(all.length, "atendimento previsto", "atendimentos previstos")}.
          </p>
          <div className="tv-welcome-actions">
            <PortalLink screen="P-18" className="tv-btn tv-btn-primary">
              <Icon name="calendar_month" size={18} />
              Abrir agenda
            </PortalLink>
            <PortalLink screen="P-11" className="tv-btn tv-btn-ghost">
              Ver pendências
            </PortalLink>
          </div>
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
          <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
          <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
        </div>
      </header>

      <section className="tv-kpis" id="roster-metrics" aria-label="Resumo da carteira">
        <div className="tv-kpi tone-blue">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="group" size={22} />
          </span>
          <span className="tv-kpi-value">{journeys}</span>
          <span className="tv-kpi-label">{journeys === 1 ? "Aluno e jornada" : "Alunos e jornadas"}</span>
          <span className="tv-kpi-note">Sob a sua titularidade</span>
        </div>
        <PortalLink screen="P-11" className="tv-kpi tone-coral">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="assignment_late" size={22} />
          </span>
          <span className="tv-kpi-value">{pendingTotal}</span>
          <span className="tv-kpi-label">{pendingTotal === 1 ? "Pendência" : "Pendências"}</span>
          <span className="tv-kpi-note">Nas jornadas da carteira</span>
        </PortalLink>
        <div className="tv-kpi tone-yellow">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="people" size={22} />
          </span>
          <span className="tv-kpi-value">{duplas}</span>
          <span className="tv-kpi-label">{duplas === 1 ? "Dupla" : "Duplas"}</span>
          <span className="tv-kpi-note">Cada aluno com a própria jornada</span>
        </div>
        <div className="tv-kpi tone-soft">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="groups" size={22} />
          </span>
          <span className="tv-kpi-value">{turmas}</span>
          <span className="tv-kpi-label">{turmas === 1 ? "Turma" : "Turmas"}</span>
          <span className="tv-kpi-note">Vivências e práticas em grupo</span>
        </div>
      </section>

      <div className="ts-grid">
        <div className="ts-main">
          <section className="tv-card ts-status-card" aria-labelledby="status-title">
            <div className="tv-card-head">
              <div>
                <h2 id="status-title">Situação das aulas</h2>
                <p className="tv-card-sub">
                  {plural(all.length, "atendimento", "atendimentos")} a partir do dia da agenda
                </p>
              </div>
            </div>
            <SegmentedBar caption="Situação das aulas" data={porSituacao} />
          </section>

          <section className="tv-card ts-controls" aria-label="Busca, visualização e filtros">
            <div className="ts-controls-row">
              <label className="ts-search">
                <Icon name="search" size={20} />
                <span className="visually-hidden">Buscar aluno ou grupo</span>
                <input
                  type="search"
                  placeholder="Buscar aluno, dupla ou turma…"
                  value={value.search}
                  onChange={(e) => save({ ...value, search: e.target.value, page: 1 })}
                />
              </label>
              <AdjustButton
                open={showFilters}
                controls="roster-filters"
                onToggle={() => setShowFilters(!showFilters)}
              />
            </div>
            <AdjustPanel
              id="roster-filters"
              open={showFilters}
              groups={adjustGroups(
                <>
              <Dropdown
                label="Período"
                icon="event"
                options={[
                  { value: "Hoje", label: "Do dia", count: todayCount },
                  { value: "Todos", label: "Todos", count: matching.length },
                ]}
                value={value.view}
                onChange={(view) => save({ ...value, view, page: 1 })}
              />
              <Dropdown
                label="Visualização"
                icon="grid_view"
                options={[
                  { value: "cards", label: "Cartões" },
                  { value: "list", label: "Lista" },
                ]}
                value={layout}
                onChange={(l) => save({ ...value, layout: l as typeof layout })}
              />
              <Dropdown
                label="Formato"
                icon="category"
                options={formatChoices}
                value={value.format}
                allValue="Todos os formatos"
                onChange={(format) => save({ ...value, format, page: 1 })}
              />
              <Dropdown
                label="Nivelamento"
                icon="tune"
                options={[
                  { value: "Todos os mapas", label: "Todos" },
                  { value: "Com avaliação ou revisão pendente", label: "Avaliação ou revisão pendente" },
                ]}
                value={value.map}
                allValue="Todos os mapas"
                onChange={(map) => save({ ...value, map, page: 1 })}
              />
                </>,
              )}
            />
            {anyFilter && (
              <div className="ts-adjust-clear">
                <button type="button" className="ts-clear" onClick={clear}>
                  <Icon name="close" size={16} />
                  Limpar filtros
                </button>
              </div>
            )}
          </section>

          {error && <p role="alert">{error}</p>}
          <div className="ts-list-head">
            <p className="ts-count" role="status">
              <strong>{plural(studentsShown, "aluno", "alunos")}</strong> em{" "}
              {plural(rows.length, "atendimento", "atendimentos")}
            </p>
            <ul className="ts-legend" aria-label="Legenda das situações">
              {(["proxima", "agendada", "realizada", "cancelada"] as Situacao[]).map((k) => (
                <li key={k} className={`sit-${k}`}>
                  <span className="ts-legend-dot" aria-hidden />
                  {SITUACAO[k].label}
                </li>
              ))}
            </ul>
          </div>

          {days.map((d) => (
            <section className="ts-day" key={d} aria-label={dayLabel(d)}>
              <h2 className="ts-day-title">
                <span className="ts-day-dot" aria-hidden />
                {capital(dayLabel(d))}
                {d === dataReferencia && <span className="tv-chip is-blue">Dia da agenda</span>}
              </h2>
              {layout === "cards" ? (
                <div className="ts-cards">
                  {paged.rows
                    .filter((o) => o.date === d)
                    .map((o, i) => (
                      <RosterCard key={o.id} o={o} index={i} sit={situacao(o)} />
                    ))}
                </div>
              ) : (
                <ul className="ts-rows" aria-label={`Aulas de ${dayLabel(d)}`}>
                  {paged.rows
                    .filter((o) => o.date === d)
                    .map((o, i) => (
                      <RosterRow key={o.id} o={o} index={i} sit={situacao(o)} />
                    ))}
                </ul>
              )}
            </section>
          ))}
          {!rows.length && <Empty>Nenhum resultado. Altere a busca ou os filtros.</Empty>}
          <Pagination {...paged} label="atendimentos" onPage={(page) => save({ ...value, page })} />
        </div>

        <aside className="ts-side" aria-label="Visão da carteira">
          <section className="tv-card ts-chart" aria-labelledby="instr-title">
            <div className="tv-card-head">
              <div>
                <h2 id="instr-title">Alunos por instrumento</h2>
                <p className="tv-card-sub">{plural(journeys, "aluno", "alunos")} na carteira</p>
              </div>
            </div>
            {byInstrument.length ? (
              <RankedBars caption="Alunos por instrumento" data={byInstrument} tone="blue" />
            ) : (
              <Empty>Nenhum aluno na carteira.</Empty>
            )}
          </section>
          <ClosedLinks />
        </aside>
      </div>
    </div>
    </Carteira.Provider>
  );
}

/** Informações comuns a cartão e linha (mesma regra de alertas da P-01). */
function useLesson(o: Occurrence) {
  const { itens, pessoas } = useContext(Carteira);
  const first = pessoas.get(o.members[0]);
  const individual = o.kind === "Individual";
  const relevant = o.state === "Cancelada" ? [] : atencaoDaAula(itens, o);
  const pending = relevant.filter((a) => a.pending).length;
  return {
    first,
    individual,
    pending,
    guidance: relevant.length > pending,
    memberPending: (id: string) => relevant.filter((a) => a.pending && a.person === id).length,
    title: individual ? first?.name : o.name,
    kind: individual ? "individual" : o.kind === "Turma" ? "turma" : "dupla",
    target: { j: o.members[0], o: o.id, g: individual ? undefined : o.id },
    person: (id: string) => pessoas.get(id),
  };
}

function SituationBadge({ sit }: { sit: Situacao }) {
  return (
    <span className={`ts-sit sit-${sit}`}>
      {sit === "proxima" ? <span className="ts-sit-pulse" aria-hidden /> : <Icon name={SITUACAO[sit].icon} size={14} />}
      {SITUACAO[sit].label}
    </span>
  );
}

function LessonTags({ o, pending, guidance }: { o: Occurrence; pending: number; guidance: boolean }) {
  if (o.state === "Cancelada" || (!pending && !guidance && !o.substitute)) return null;
  return (
    <div className="ts-tags">
      {pending > 0 && (
        <span className="tv-chip is-coral">
          <Icon name="assignment_late" size={14} />
          {pending === 1 ? "1 pendência" : `${pending} pendências`}
        </span>
      )}
      {guidance && (
        <span className="tv-chip is-blue">
          <Icon name="lightbulb" size={14} />
          Nova orientação
        </span>
      )}
      {o.substitute && (
        <span className="tv-chip is-muted">
          <Icon name="swap_horiz" size={14} />
          Substituição
        </span>
      )}
    </div>
  );
}

function RosterCard({ o, index, sit }: { o: Occurrence; index: number; sit: Situacao }) {
  const l = useLesson(o);
  return (
    <article
      data-roster-entry
      className={`ts-card sit-${sit} kind-${l.kind}`}
      style={{ ["--i" as string]: Math.min(index, 8) }}
    >
      <header className="ts-card-head">
        <Avatar
          name={l.individual ? l.first?.name : undefined}
          icon={l.individual ? undefined : o.kind === "Turma" ? "groups" : "group"}
          tone={sit === "cancelada" ? "neutral" : l.individual ? "blue" : o.kind === "Turma" ? "yellow" : "orange"}
          size="lg"
        />
        <div className="ts-card-id">
          <h3>{l.title}</h3>
          <p>
            {l.first?.instrument ? l.first.instrument + " · " : ""}
            {o.kind}
            {!l.individual && ` (${o.members.length})`}
          </p>
        </div>
      </header>
      <div className="ts-card-meta">
        <SituationBadge sit={sit} />
        <span className="ts-when">
          <Icon name="schedule" size={16} />
          {span(o)}
          {o.room ? ` · ${o.room}` : ""}
        </span>
      </div>
      <LessonTags o={o} pending={l.pending} guidance={l.guidance} />
      {o.kind === "Dupla" && (
        <ul className="ts-members" aria-label="Participantes">
          {o.members.map((id) => {
            const p = l.person(id);
            const n = l.memberPending(id);
            return (
              <li key={id}>
                <Avatar name={p?.name} size="sm" tone="neutral" />
                <span className="ts-member-text">
                  <strong>{p?.name}</strong>
                  <small className={n ? "is-pending" : ""}>
                    {n ? plural(n, "pendência na jornada", "pendências na jornada") : [p?.instrument, p?.nucleus].filter(Boolean).join(" · ")}
                  </small>
                </span>
                <PortalLink screen="P-03" params={{ j: id }} className="tv-link">
                  Abrir
                  <span className="visually-hidden"> jornada de {p?.name}</span>
                  <Icon name="arrow_forward" size={14} />
                </PortalLink>
              </li>
            );
          })}
        </ul>
      )}
      {o.kind === "Turma" && (
        <div className="ts-class">
          <span className="ts-class-label">{plural(o.members.length, "aluno", "alunos")} · jornadas individuais:</span>
          <span className="ts-class-names">
            {o.members.map((id) => (
              <PortalLink key={id} screen="P-03" params={{ j: id }}>
                {l.person(id)?.name}
              </PortalLink>
            ))}
          </span>
        </div>
      )}
      {/* Ações padronizadas em todos os cartões, lado a lado e do mesmo tamanho. */}
      <footer className="ts-actions">
        <PortalLink screen="P-03" params={l.target} className="tv-btn tv-btn-primary">
          <Icon name="auto_stories" size={18} />
          Abrir jornada
        </PortalLink>
        <PortalLink screen="P-14" params={{ j: o.members[0], o: o.id }} className="tv-btn tv-btn-ghost">
          <Icon name="report" size={18} />
          Informar inconsistência
        </PortalLink>
      </footer>
    </article>
  );
}

/** Linha da lista: mesma informação do cartão, em uma faixa compacta. */
function RosterRow({ o, index, sit }: { o: Occurrence; index: number; sit: Situacao }) {
  const l = useLesson(o);
  return (
    <li
      data-roster-entry
      className={`ts-row sit-${sit} kind-${l.kind}`}
      style={{ ["--i" as string]: Math.min(index, 10) }}
    >
      <span className="ts-row-time">
        <strong>{o.time}</strong>
        {o.end && <span>{o.end}</span>}
      </span>
      <span className="ts-row-main">
        <PortalLink screen="P-03" params={l.target} className="ts-row-title">
          {l.title}
        </PortalLink>
        <span className="ts-row-sub">
          {l.first?.instrument ? l.first.instrument + " · " : ""}
          {o.kind}
          {!l.individual && ` (${o.members.length})`}
          {o.room ? ` · ${o.room}` : ""}
        </span>
        {!l.individual && (
          <span className="ts-row-members">
            {o.members.map((id) => (
              <PortalLink key={id} screen="P-03" params={{ j: id }}>
                {l.person(id)?.name}
                {l.memberPending(id) > 0 && <span className="visually-hidden"> (com pendência)</span>}
              </PortalLink>
            ))}
          </span>
        )}
      </span>
      <span className="ts-row-status">
        <SituationBadge sit={sit} />
        <LessonTags o={o} pending={l.pending} guidance={l.guidance} />
      </span>
      <span className="ts-row-actions">
        <PortalLink screen="P-03" params={l.target} className="ts-row-open" title="Abrir jornada">
          <Icon name="arrow_forward" size={20} />
          <span className="visually-hidden">Abrir jornada de {l.title}</span>
        </PortalLink>
        <PortalLink screen="P-14" params={{ j: o.members[0], o: o.id }} className="ts-row-issue" title="Informar inconsistência">
          <Icon name="report" size={18} />
          <span className="visually-hidden">Informar inconsistência</span>
        </PortalLink>
      </span>
    </li>
  );
}

interface VinculoEncerrado {
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  novoTitular: string | null;
  desde: string;
}

/**
 * Vínculos encerrados por troca definitiva (guia funcional P-02; CFF-01.1,
 * item 4): saem da carteira ativa; os registros feitos continuam preservados
 * na Jornada, que passa ao novo titular.
 */
function ClosedLinks() {
  const lista = useLeitura<VinculoEncerrado[]>("/api/professor/vinculos-encerrados/").dados ?? [];
  if (!lista.length) return null;
  return (
    <section className="tv-card ts-chart" aria-labelledby="roster-closed">
      <div className="tv-card-head">
        <div>
          <h2 id="roster-closed">Vínculos encerrados por troca definitiva</h2>
          <p className="tv-card-sub">Fora da carteira ativa · registros preservados na Jornada</p>
        </div>
      </div>
      <ul className="ts-closed">
        {lista.map((v) => (
          <li key={v.jornadaId}>
            <strong>
              {v.pessoaNome} · {v.descricao}
            </strong>
            <p className="tv-card-sub">
              {v.novoTitular ? `Transferida para ${v.novoTitular}` : "Transferida"} em{" "}
              {v.desde.split("-").reverse().join("/")}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
