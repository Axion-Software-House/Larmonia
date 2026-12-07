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
 */
import { useState } from "react";
import { pageSlice, searchText } from "@/domain/collections";
import { Pagination } from "@/components/molecules/pagination";
import { people, occurrences, demoDate } from "@/data/catalog";
import { dayLabel, schedule } from "@/domain/selectors";
import { teacherAttention } from "@/domain/responsibility";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Avatar, FilterChip, Segmented } from "@/components/molecules/ds";
import { RankedBars } from "@/components/organisms/charts";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { lessonAttention } from "@/components/organisms/agenda-list";
import type { Occurrence } from "@/domain/models";
import { author } from "@/domain/records";
import { closedLinks, inActiveRoster } from "@/domain/people";

const FORMATS = ["Todos os formatos", "Individual", "Dupla", "Turma"];
const MAPS = ["Todos os mapas", "Com avaliação ou revisão pendente"];
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const weekday = (date: string) =>
  capital(
    new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
      weekday: "long",
    }),
  );
const person = (id: string) => people.find((p) => p.id === id);
const span = (o: Occurrence) => o.time + (o.end ? " – " + o.end : "");

export function Students() {
  const { state } = usePortal();
  const [showFilters, setShowFilters] = useState(false);
  const { value, save, error } = useDraft("roster", {
    search: "",
    format: "Todos os formatos",
    view: "Todos",
    map: "Todos os mapas",
    page: 1,
  });
  // Carteira ativa = titularidade atual (mesma regra da C-04, C-05 e Jornada
  // completa). Jornadas transferidas por troca definitiva saem da carteira;
  // participantes de dupla/turma continuam apenas os que são do professor.
  const active = (id: string) => {
    const p = person(id);
    return !!p && inActiveRoster(state, p, author);
  };
  const all = schedule(state, occurrences)
    .filter((o) => o.date >= demoDate)
    .map((o) =>
      o.members.every(active) ? o : { ...o, members: o.members.filter(active) },
    )
    .filter((o) => o.members.length > 0);
  const closed = closedLinks(state, author);
  // Mesmos critérios da versão anterior; o período é aplicado por último para
  // que as contagens de Hoje/Todos reflitam os demais filtros.
  const matching = all.filter(
    (o) =>
      (value.format === "Todos os formatos" || o.kind === value.format) &&
      searchText(
        o.name + " " + o.members.map((id) => person(id)?.name).join(" "),
      ).includes(searchText(value.search)) &&
      (value.map === "Todos os mapas" ||
        o.members.some((id) => {
          const p = person(id);
          return p && !/IM[123]/.test(p.nucleus) && !state.maps[id]?.contents;
        })),
  );
  const todayCount = matching.filter((o) => o.date === demoDate).length;
  const rows = matching.filter(
    (o) => value.view === "Todos" || o.date === demoDate,
  );
  const paged = pageSlice(
    [...rows].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    value.page,
  );
  const pendingTotal = teacherAttention(
    state,
    people.filter((p) => active(p.id)),
    all,
    author,
  ).filter((a) => a.pending).length;
  const duplas = new Set(
    all.filter((o) => o.kind === "Dupla").map((o) => o.group),
  ).size;
  const turmas = new Set(
    all.filter((o) => o.kind === "Turma").map((o) => o.group),
  ).size;
  const journeys = people.filter((p) => active(p.id)).length;
  const activeFilters =
    Number(value.format !== "Todos os formatos") +
    Number(value.map !== "Todos os mapas");
  const anyFilter =
    !!value.search || value.view !== "Todos" || activeFilters > 0;
  const hoje = useHojeServidor();
  // Alunos da carteira por instrumento (informativo; sem meta nem desempenho).
  const byInstrument = Object.entries(
    people
      .filter((p) => active(p.id))
      .reduce<Record<string, number>>((acc, p) => {
        const k = p.instrument || "Outro";
        acc[k] = (acc[k] || 0) + 1;
        return acc;
      }, {}),
  ).map(([label, value]) => ({ label, value }));
  const studentsShown = new Set(rows.flatMap((o) => o.members)).size;
  const clear = () =>
    save({
      search: "",
      view: "Todos",
      format: "Todos os formatos",
      map: "Todos os mapas",
      page: 1,
    });
  const chips = (
    <>
      <FilterChip
        label="Formato"
        options={FORMATS}
        value={value.format}
        active={value.format !== "Todos os formatos"}
        onChange={(e) => save({ ...value, format: e.target.value, page: 1 })}
      />
      <FilterChip
        label="Nivelamento"
        options={MAPS}
        value={value.map}
        active={value.map !== "Todos os mapas"}
        onChange={(e) => save({ ...value, map: e.target.value, page: 1 })}
      />
    </>
  );
  return (
    <div className="ts-students ds-scope">
      <header className="tv-welcome ts-head">
        <div className="tv-welcome-text">
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? dayLabel(demoDate))}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Meus alunos
          </h1>
          <p className="tv-lead">
            Você acompanha <strong>{plural(journeys, "aluno", "alunos")}</strong> em{" "}
            {plural(all.length, "atendimento previsto", "atendimentos previstos")}. Busque, filtre
            e abra a jornada de cada um.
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
          <section className="tv-card ts-controls" aria-label="Busca e filtros">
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
              <Segmented
                label="Período"
                className="ts-period"
                value={value.view as "Hoje" | "Todos"}
                options={[
                  { value: "Hoje", label: "Hoje", count: todayCount },
                  { value: "Todos", label: "Todos", count: matching.length },
                ]}
                onChange={(view) => save({ ...value, view, page: 1 })}
              />
              <button
                type="button"
                className="ts-filter-toggle m-only"
                aria-expanded={showFilters}
                aria-controls="roster-filters"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Icon name="tune" size={18} />
                Filtros
                {activeFilters > 0 && <span className="ts-filter-count">{activeFilters}</span>}
              </button>
            </div>
            <div className={`ts-filters ${showFilters ? "is-open" : ""}`} id="roster-filters">
              <span className="ts-filters-label d-only">Filtros</span>
              {chips}
              {anyFilter && (
                <button type="button" className="ts-clear" onClick={clear}>
                  <Icon name="close" size={16} />
                  Limpar filtros
                </button>
              )}
            </div>
          </section>

          {error && <p role="alert">{error}</p>}
          <p className="ts-count" role="status">
            <strong>{plural(studentsShown, "aluno", "alunos")}</strong> em{" "}
            {plural(rows.length, "atendimento", "atendimentos")}
          </p>

          {[...new Set(paged.rows.map((o) => o.date))].sort().map((d) => (
            <section className="ts-day" key={d} aria-label={dayLabel(d)}>
              <h2 className="ts-day-title">
                <span className="ts-day-dot" aria-hidden />
                {capital(dayLabel(d))}
                {d === demoDate && <span className="tv-chip is-blue">Dia da agenda</span>}
              </h2>
              <div className="ts-cards">
                {paged.rows
                  .filter((o) => o.date === d)
                  .map((o, i) => (
                    <RosterCard key={o.id} o={o} index={i} />
                  ))}
              </div>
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
          {closed.length > 0 && (
            <section className="tv-card ts-closed" aria-labelledby="roster-closed">
              <div className="tv-card-head">
                <h2 id="roster-closed">Vínculos encerrados</h2>
              </div>
              <p className="tv-card-sub">Por troca definitiva · registros e histórico preservados</p>
              <ul>
                {closed.map((c) => (
                  <li key={c.person.id}>
                    <span>
                      <strong>
                        {c.person.name} · {c.person.instrument}
                      </strong>
                      <small>
                        Transferida para {c.to} em {c.start.split("-").reverse().join("/")}
                      </small>
                    </span>
                    <PortalLink screen="P-13" params={{ j: c.person.id }} className="tv-link">
                      Consultar histórico
                    </PortalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function RosterCard({ o, index }: { o: Occurrence; index: number }) {
  const { state } = usePortal();
  const first = person(o.members[0]);
  const individual = o.kind === "Individual";
  const cancelled = o.state === "Cancelada";
  const relevant = lessonAttention(state, o);
  const pending = relevant.filter((a) => a.pending).length;
  const guidance = relevant.length > pending;
  const memberPending = (id: string) =>
    relevant.filter((a) => a.pending && a.person === id).length;
  const title = individual ? first?.name : o.name;
  const kind = individual ? "individual" : o.kind === "Turma" ? "turma" : "dupla";
  const status = cancelled ? "is-cancelled" : pending > 0 ? "is-pending" : "";
  return (
    <article
      data-roster-entry
      className={`ts-card kind-${kind} ${status}`}
      style={{ ["--i" as string]: Math.min(index, 8) }}
    >
      <header className="ts-card-head">
        <Avatar
          name={individual ? first?.name : undefined}
          icon={individual ? undefined : o.kind === "Turma" ? "groups" : "group"}
          tone={cancelled ? "neutral" : individual ? "blue" : o.kind === "Turma" ? "yellow" : "orange"}
          size="lg"
        />
        <div className="ts-card-id">
          <h3>{title}</h3>
          <p>
            {first?.instrument} · {o.kind}
            {!individual && ` (${o.members.length})`}
          </p>
        </div>
        <span className={`ts-state state-${searchText(o.state)}`}>
          {o.substitute && !cancelled ? "Substituição" : o.state}
        </span>
      </header>
      <p className="ts-when">
        <Icon name="schedule" size={18} />
        <span>
          {weekday(o.date)} · {span(o)}
        </span>
        {o.room && (
          <>
            <span aria-hidden>·</span>
            <span>{o.room}</span>
          </>
        )}
      </p>
      {(pending > 0 || guidance || o.substitute) && !cancelled && (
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
              Aula de substituição
            </span>
          )}
        </div>
      )}
      {o.kind === "Dupla" && (
        <ul className="ts-members" aria-label="Participantes">
          {o.members.map((id) => {
            const p = person(id);
            const n = memberPending(id);
            return (
              <li key={id}>
                <Avatar name={p?.name} size="sm" tone="neutral" />
                <span className="ts-member-text">
                  <strong>{p?.name}</strong>
                  <small className={n ? "is-pending" : ""}>
                    {n
                      ? plural(n, "pendência na jornada", "pendências na jornada")
                      : `${p?.instrument} · ${p?.nucleus}`}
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
          <span className="ts-class-label">
            {plural(o.members.length, "aluno", "alunos")} · jornadas individuais:
          </span>
          <span className="ts-class-names">
            {o.members.map((id) => (
              <PortalLink key={id} screen="P-03" params={{ j: id }}>
                {person(id)?.name}
              </PortalLink>
            ))}
          </span>
        </div>
      )}
      <footer className="ts-actions">
        <PortalLink
          screen="P-03"
          params={{ j: o.members[0], o: o.id, g: individual ? undefined : o.id }}
          className="tv-btn tv-btn-primary"
        >
          {individual
            ? "Abrir jornada"
            : `Ver alunos e jornadas (${o.members.length})`}
          <Icon name="arrow_forward" size={18} />
        </PortalLink>
        <PortalLink screen="P-14" params={{ j: o.members[0], o: o.id }} className="ts-issue">
          Informar inconsistência
        </PortalLink>
      </footer>
    </article>
  );
}
