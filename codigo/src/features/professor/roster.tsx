"use client";
/**
 * P-02 · Meus alunos — composição das telas finais do Stitch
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
import {
  Avatar,
  ContextTag,
  Crumbs,
  FilterChip,
  Segmented,
} from "@/components/molecules/ds";
import { lessonAttention } from "@/components/organisms/agenda-list";
import type { Occurrence } from "@/domain/models";
import { author } from "@/domain/records";
import { closedLinks, inActiveRoster } from "@/domain/people";
import catalog from "@/data/screen-catalog.json";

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
  const purpose = catalog.find((s) => s.id === "P-02")?.purpose;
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
    <div className="lp-roster ds-scope">
      <header className="ds-page-head">
        <div className="ds-page-head-top d-only">
          <Crumbs items={["Professor", "Meus alunos"]} />
          <p className="ds-page-date">
            <Icon name="calendar_month" size={18} />
            <span>{dayLabel(demoDate)}</span>
          </p>
        </div>
        <p className="ds-eyebrow m-only">
          <Icon name="menu_book" size={16} />
          Professor · Carteira
        </p>
        <div className="ds-page-head-main">
          <div className="ds-page-title">
            <h1 id="page-title" tabIndex={-1}>
              Meus alunos
            </h1>
            {purpose && <p>{purpose}</p>}
          </div>
          <div
            className="lp-roster-summary"
            id="roster-metrics"
            aria-label="Resumo da carteira"
          >
            <span className="lp-roster-pill">
              <Icon name="group" size={18} className="d-only" />
              <span className="lp-dot m-only" aria-hidden />
              <strong>{journeys}</strong> alunos e jornadas
            </span>
            <span className="lp-roster-pill">
              <Icon name="people" size={18} className="d-only" />
              <span className="lp-dot m-only" aria-hidden />
              <strong>{duplas}</strong> {duplas === 1 ? "dupla" : "duplas"}
            </span>
            <span className="lp-roster-pill">
              <Icon name="groups" size={18} className="d-only" />
              <span className="lp-dot m-only" aria-hidden />
              <strong>{turmas}</strong> {turmas === 1 ? "turma" : "turmas"}
            </span>
            <PortalLink screen="P-11" className="lp-roster-pill is-pending">
              <Icon name="assignment_late" size={18} className="d-only" />
              <span className="lp-dot m-only" aria-hidden />
              <strong>{pendingTotal}</strong>{" "}
              {pendingTotal === 1 ? "pendência" : "pendências"}
            </PortalLink>
          </div>
        </div>
      </header>

      <section className="lp-roster-controls" aria-label="Busca e filtros">
        <div className="lp-roster-controls-row">
          <Segmented
            label="Período"
            className="lp-roster-period"
            value={value.view as "Hoje" | "Todos"}
            options={[
              { value: "Hoje", label: "Hoje", count: todayCount },
              { value: "Todos", label: "Todos", count: matching.length },
            ]}
            onChange={(view) => save({ ...value, view, page: 1 })}
          />
          <div className="lp-roster-search-row">
            <label className="ds-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">Buscar aluno ou grupo</span>
              <input
                type="search"
                placeholder="Buscar aluno, dupla ou turma…"
                value={value.search}
                onChange={(e) =>
                  save({ ...value, search: e.target.value, page: 1 })
                }
              />
            </label>
            <button
              type="button"
              className="ds-filter-toggle m-only"
              aria-expanded={showFilters}
              aria-controls="roster-filters"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Icon name="tune" size={18} />
              Filtros
              {activeFilters > 0 && (
                <span className="ds-filter-toggle-count">{activeFilters}</span>
              )}
            </button>
          </div>
        </div>
        <div
          className={`lp-roster-filters ${showFilters ? "is-open" : ""}`}
          id="roster-filters"
        >
          <div className="lp-roster-chips">
            <span className="ds-label d-only">Filtros:</span>
            {chips}
          </div>
          {anyFilter && (
            <button type="button" className="ds-clear" onClick={clear}>
              <Icon name="close" size={16} />
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      {error && <p role="alert">{error}</p>}
      <p className="lp-roster-count" role="status">
        {plural(
          new Set(rows.flatMap((o) => o.members)).size,
          "aluno",
          "alunos",
        )}{" "}
        em {plural(rows.length, "atendimento", "atendimentos")}
      </p>

      {[...new Set(paged.rows.map((o) => o.date))].sort().map((d) => (
        <section className="lp-roster-day" key={d} aria-label={dayLabel(d)}>
          <h2 className="ds-label">{dayLabel(d)}</h2>
          <div className="lp-roster-grid">
            {paged.rows
              .filter((o) => o.date === d)
              .map((o) => (
                <RosterCard key={o.id} o={o} />
              ))}
          </div>
        </section>
      ))}
      {!rows.length && (
        <Empty>Nenhum resultado. Altere a busca ou os filtros.</Empty>
      )}
      <Pagination
        {...paged}
        label="atendimentos"
        onPage={(page) => save({ ...value, page })}
      />
      {closed.length > 0 && (
        <section className="lp-roster-closed" aria-labelledby="roster-closed">
          <h2 id="roster-closed" className="ds-label">
            Vínculos encerrados por troca definitiva
          </h2>
          <ul>
            {closed.map((c) => (
              <li key={c.person.id}>
                <span>
                  <strong>
                    {c.person.name} · {c.person.instrument}
                  </strong>
                  <small>
                    Transferida para {c.to} em{" "}
                    {c.start.split("-").reverse().join("/")} · registros e
                    histórico preservados
                  </small>
                </span>
                <PortalLink
                  screen="P-13"
                  params={{ j: c.person.id }}
                  className="lp-link"
                >
                  Consultar histórico
                </PortalLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function RosterCard({ o }: { o: Occurrence }) {
  const { state } = usePortal();
  const first = person(o.members[0]);
  const individual = o.kind === "Individual";
  const cancelled = o.state === "Cancelada";
  const relevant = lessonAttention(state, o);
  const pending = relevant.filter((a) => a.pending).length;
  const guidance = relevant.length > pending;
  const flagged = !cancelled && relevant.length > 0;
  const memberPending = (id: string) =>
    relevant.filter((a) => a.pending && a.person === id).length;
  const title = individual ? first?.name : o.name;
  return (
    <article
      data-roster-entry
      className={`lp-roster-card ${cancelled ? "is-cancelled" : ""} ${flagged ? "is-flagged" : ""}`}
    >
      <div className="lp-roster-card-body">
        <header className="lp-roster-head">
          <Avatar
            name={individual ? first?.name : undefined}
            icon={
              individual ? undefined : o.kind === "Turma" ? "groups" : "group"
            }
            tone={
              cancelled
                ? "neutral"
                : individual
                  ? "blue"
                  : o.kind === "Turma"
                    ? "yellow"
                    : "orange"
            }
            size="lg"
          />
          <div className="lp-roster-id">
            <h3>{title}</h3>
            <p>
              {first?.instrument} · {o.kind}
              {o.kind !== "Individual" && ` (${o.members.length})`}
              {!individual && <span className="m-only"> · {span(o)}</span>}
            </p>
          </div>
          <span
            className={`lp-roster-state d-only state-${searchText(o.state)}`}
          >
            {o.substitute && !cancelled ? "Substituição" : o.state}
          </span>
          {individual && (
            <span className="lp-roster-time m-only">
              {cancelled ? "Cancelada" : span(o)}
            </span>
          )}
        </header>
        <p className="lp-roster-when d-only">
          <Icon name="schedule" size={18} />
          <span>
            {weekday(o.date)} · {span(o)}
          </span>
          {o.room && (
            <>
              <span className="lp-sep" aria-hidden>
                ·
              </span>
              <span>{o.room}</span>
            </>
          )}
        </p>
        {o.room && (
          <p className="lp-roster-room m-only">
            <Icon name="meeting_room" size={18} />
            <span>
              {o.room}
              {!individual &&
                ` · ${plural(o.members.length, "aluno", "alunos")}`}
            </span>
          </p>
        )}
        {(pending > 0 ||
          guidance ||
          o.substitute ||
          o.state !== "Agendada") && (
          <div className="lp-roster-tags">
            {cancelled && (
              <ContextTag icon="event_busy" tone="neutral">
                Cancelada
              </ContextTag>
            )}
            {o.state === "Realizada" && (
              <span className="m-only">
                <ContextTag icon="task_alt" tone="neutral">
                  Realizada
                </ContextTag>
              </span>
            )}
            {!cancelled && pending > 0 && (
              <ContextTag icon="assignment_late" tone="amber">
                Pendência · {pending}
              </ContextTag>
            )}
            {!cancelled && guidance && (
              <ContextTag icon="lightbulb" tone="blue">
                Nova orientação
              </ContextTag>
            )}
            {o.substitute && (
              <ContextTag icon="swap_horiz" tone="yellow">
                Aula de substituição
              </ContextTag>
            )}
          </div>
        )}
        {o.kind === "Dupla" && (
          <ul className="lp-roster-members" aria-label="Participantes">
            {o.members.map((id) => {
              const p = person(id);
              const n = memberPending(id);
              return (
                <li key={id}>
                  <Avatar name={p?.name} size="sm" tone="neutral" />
                  <span className="lp-roster-member-text">
                    <strong>{p?.name}</strong>
                    <small className={n ? "is-pending" : ""}>
                      {n
                        ? plural(
                            n,
                            "pendência na jornada",
                            "pendências na jornada",
                          )
                        : `${p?.instrument} · ${p?.nucleus}`}
                    </small>
                  </span>
                  <PortalLink
                    screen="P-03"
                    params={{ j: id }}
                    className="lp-roster-member-link"
                  >
                    <span className="d-only">Abrir jornada</span>
                    <span className="m-only">Abrir</span>
                    <span className="visually-hidden"> de {p?.name}</span>
                    <Icon name="arrow_forward" size={14} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        )}
        {o.kind === "Turma" && (
          <div className="lp-roster-class">
            <span className="lp-roster-class-label">
              {plural(o.members.length, "aluno", "alunos")} · jornadas
              individuais:
            </span>
            <span className="lp-roster-class-names">
              {o.members.map((id) => (
                <PortalLink key={id} screen="P-03" params={{ j: id }}>
                  {person(id)?.name}
                </PortalLink>
              ))}
            </span>
          </div>
        )}
      </div>
      <footer className="lp-roster-actions">
        <PortalLink
          screen="P-03"
          params={{
            j: o.members[0],
            o: o.id,
            g: individual ? undefined : o.id,
          }}
          className={`lp-roster-open ${flagged || o.kind === "Turma" ? "is-tonal" : ""}`}
        >
          {individual
            ? "Abrir jornada"
            : `Ver alunos e jornadas da ${o.kind === "Turma" ? "turma" : "dupla"} (${o.members.length})`}
          <Icon name="arrow_forward" size={18} />
        </PortalLink>
        <PortalLink
          screen="P-14"
          params={{ j: o.members[0], o: o.id }}
          className="lp-roster-issue"
        >
          Informar inconsistência
        </PortalLink>
      </footer>
    </article>
  );
}
