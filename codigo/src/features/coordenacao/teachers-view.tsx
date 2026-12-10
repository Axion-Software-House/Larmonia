"use client";
/**
 * C-04 · Professores no padrão leve (09/12/2026), irmã da C-01 a C-03:
 * painel com a logo, números da equipe, Jornadas por núcleo e modalidade
 * (somas da equipe, nunca comparação entre professores), lista com busca num
 * cartão e o detalhe do professor em cartões coloridos. Estilos em
 * `ct-coordenacao-professores.css`.
 *
 * Fonte funcional: as Jornadas da base (`people`, fora das de outra carteira)
 * e o professor responsável de cada uma (`journeyTeacher`, a mesma regra de
 * `teacherOf`, incluindo troca definitiva registrada na C-14). Não há cadastro
 * docente próprio: modalidades e núcleos exibidos são os das Jornadas sob
 * responsabilidade do professor, nunca uma habilitação presumida.
 * Acompanhamentos vêm dos registros reais (pedidos de apoio, relatórios em
 * análise, inconsistências e transições). Nada é ranqueado nem avaliado: a
 * ordem é só por nome.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { people } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { nucleusOf } from "@/domain/guidance";
import { dateLabel } from "@/domain/selectors";
import { today } from "@/domain/records";
import {
  followUps,
  isTestRecord,
  journeyTeacher,
  lessonKinds,
  nextLesson,
  openGuidance,
  shortDay,
  teacherTransitions,
} from "@/domain/people";
import type { Person } from "@/domain/models";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { DonutChart, type ToneDatum } from "@/components/organisms/charts";
import { Fold, Pages } from "./registry-ui";

const initial = {
  query: "",
  filters: {} as Record<string, string>,
  page: 1,
  sort: "Nome (A–Z)",
};
const teacherInitials = (n: string) =>
  initials(n.replace(/^Prof(\(a\)|ª|\.)?\s*/, ""));
/** Modalidade · núcleo das Jornadas sob responsabilidade (sem repetição). */
const links = (journeys: Person[]) => {
  const map = new Map<string, Person[]>();
  for (const p of journeys) {
    const k = p.instrument + " · " + p.nucleus;
    map.set(k, [...(map.get(k) || []), p]);
  }
  return [...map.entries()];
};
const uniq = (xs: string[]) => [...new Set(xs)];
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const SHARE_TONES: ToneDatum["tone"][] = ["blue", "coral", "yellow", "green"];
/** Contagem por categoria, quatro maiores e "Outros" (sem ranking docente). */
const shares = (values: string[], other: string): ToneDatum[] => {
  const counts = new Map<string, number>();
  for (const x of values) counts.set(x, (counts.get(x) || 0) + 1);
  const sorted = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"),
  );
  const top = sorted.slice(0, 4).map(([label, value], i) => ({
    key: label,
    label,
    value,
    tone: SHARE_TONES[i],
  }));
  const rest = sorted.slice(4).reduce((n, [, v]) => n + v, 0);
  return rest
    ? [...top, { key: "outros", label: other, value: rest, tone: "neutral" }]
    : top;
};

export function TeachersView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("collection:teachers", initial);
  const v = { ...initial, ...draft.value };
  const f = v.filters || {};
  // Filtros atrás do botão "Ajustes", ao lado da busca.
  const [adjust, setAdjust] = useState(false);
  // Registros de teste ficam fora da experiência institucional (só com
  // `?registros=teste`, para demonstração e QA).
  const tests = q.get("registros") === "teste";
  const active = people.filter((p) => !p.other && (tests || !isTestRecord(p)));
  const carteira = (n: string) =>
    active.filter((p) => journeyTeacher(state, p) === n);
  const teachers = uniq(active.map((p) => journeyTeacher(state, p))).sort(
    (a, b) => a.localeCompare(b, "pt-BR"),
  );
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const setFilter = (key: string, value: string) =>
    set({
      filters: {
        ...f,
        [key]: value === "Todas" || value === "Todos" ? "" : value,
      },
    });
  const query = searchText(v.query);
  const rows = teachers
    .filter((n) => {
      const js = carteira(n);
      return (
        searchText(n).includes(query) &&
        (!f.instrument || js.some((p) => p.instrument === f.instrument)) &&
        (!f.nucleus || js.some((p) => nucleusOf(p) === f.nucleus))
      );
    })
    .sort((a, b) =>
      v.sort === "Nome (Z–A)"
        ? b.localeCompare(a, "pt-BR")
        : a.localeCompare(b, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  // Números da equipe inteira (somas, sem comparar professores).
  const allFollow = active.flatMap((p) => followUps(state, p)).length;
  const allGuidance = active.flatMap((p) => openGuidance(state, p)).length;
  const team: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Professores",
      value: teachers.length,
      note: "Com Jornadas sob responsabilidade",
      icon: "groups",
      tone: "blue",
    },
    {
      label: "Jornadas",
      value: active.length,
      note: plural(uniq(active.map(nucleusOf)).length, "núcleo", "núcleos"),
      icon: "school",
      tone: "green",
    },
    {
      label: "Acompanhamentos",
      value: allFollow,
      note: "Em aberto nas carteiras",
      icon: "assignment_late",
      tone: "coral",
    },
    {
      label: "Orientações",
      value: allGuidance,
      note: "Aguardando retorno",
      icon: "lightbulb",
      tone: "yellow",
    },
  ];
  const chosen = q.get("prof");
  const selected =
    (chosen && teachers.includes(chosen) ? chosen : "") || slice.rows[0] || "";
  return (
    <div className="lr-page lr-page--teachers ct-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Professores"
        lead="Vínculos, carteiras e acompanhamentos pedagógicos da equipe docente."
      >
        <p className="dv-hero-period">
          <Icon name="groups" size={16} />
          <span>
            {plural(teachers.length, "professor", "professores")} com Jornadas
          </span>
        </p>
      </ScreenHero>

      <section
        className="dv-kpis ch-kpis ct-kpis"
        aria-label="Resumo da equipe"
      >
        {team.map((k) => (
          <div key={k.label} className={`dv-kpi tone-${k.tone}`}>
            <span className="dv-kpi-icon" aria-hidden>
              <Icon name={k.icon} size={22} />
            </span>
            <span className="dv-kpi-value">{k.value}</span>
            <span className="dv-kpi-label">{k.label}</span>
            <span className="dv-kpi-note">{k.note}</span>
          </div>
        ))}
      </section>

      <section className="dv-section" aria-labelledby="ct-charts">
        <SectionHead
          id="ct-charts"
          icon="insights"
          tone="blue"
          title="Como estão as Jornadas da equipe"
        />
        <div className="ch-panels ct-panels">
          <ChartCard
            id="ct-ch-nucleus"
            tone="blue"
            title="Jornadas por núcleo"
            sub={plural(active.length, "Jornada", "Jornadas")}
          >
            <DonutChart
              caption="Jornadas por núcleo"
              data={shares(active.map(nucleusOf), "Outros núcleos")}
              centerLabel="Jornadas"
            />
          </ChartCard>
          <ChartCard
            id="ct-ch-mod"
            tone="coral"
            title="Jornadas por modalidade"
            sub={plural(
              uniq(active.map((p) => p.instrument)).length,
              "modalidade",
              "modalidades",
            )}
          >
            <DonutChart
              caption="Jornadas por modalidade"
              data={shares(
                active.map((p) => p.instrument),
                "Outras modalidades",
              )}
              centerLabel="Jornadas"
            />
          </ChartCard>
        </div>
      </section>

      <div className="lr-layout">
        <section className="lr-list ct-board" aria-labelledby="lr-list-title">
          <div
            className="lr-filters ct-filters"
            role="group"
            aria-label="Filtros de professores"
          >
            <div className="ct-search-row">
              <label className="lq-search lr-search ct-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar professor"
                  placeholder="Buscar professor..."
                  value={v.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </label>
              <button
                type="button"
                className="ct-adjust"
                aria-expanded={adjust}
                aria-controls="ct-adjust-panel"
                title="Ajustes: filtros e ordem"
                onClick={() => setAdjust((o) => !o)}
              >
                <Icon name="tune" size={20} />
                <span className="visually-hidden">Ajustes</span>
              </button>
            </div>
            <div
              className="ct-adjust-panel"
              id="ct-adjust-panel"
              hidden={!adjust}
            >
              {(
                [
                  {
                    key: "instrument",
                    title: "Modalidade",
                    icon: "music_note",
                    all: "Todas",
                    value: f.instrument || "Todas",
                    options: uniq(active.map((p) => p.instrument)).sort(),
                    pick: (x: string) => setFilter("instrument", x),
                  },
                  {
                    key: "nucleus",
                    title: "Núcleo",
                    icon: "school",
                    all: "Todos",
                    value: f.nucleus || "Todos",
                    options: uniq(active.map(nucleusOf)).sort(),
                    pick: (x: string) => setFilter("nucleus", x),
                  },
                  {
                    key: "sort",
                    title: "Ordenar por",
                    icon: "sort_by_alpha",
                    all: "",
                    value: v.sort,
                    options: ["Nome (A–Z)", "Nome (Z–A)"],
                    pick: (x: string) => set({ sort: x }),
                  },
                ] as const
              ).map((g) => (
                <fieldset key={g.key} className="ct-adjust-group">
                  <legend>
                    <Icon name={g.icon} size={16} />
                    {g.title}
                  </legend>
                  <ul>
                    {[...(g.all ? [g.all] : []), ...g.options].map((o) => (
                      <li key={o}>
                        <button
                          type="button"
                          aria-pressed={g.value === o}
                          onClick={() => g.pick(o)}
                        >
                          <span>{o}</span>
                          {g.value === o && <Icon name="check" size={18} />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              ))}
            </div>
          </div>
          <p className="lr-list-head">
            <span id="lr-list-title" className="d-only">
              Professores
            </span>
            <span className="m-only lr-list-title-m">
              Outros docentes da equipe
            </span>
            <span>
              Exibindo {slice.rows.length} de {slice.total}
            </span>
          </p>
          {slice.rows.map((n) => {
            const js = carteira(n);
            const open = js.flatMap((p) => followUps(state, p)).length;
            const guidance = js.flatMap((p) => openGuidance(state, p)).length;
            const mods = uniq(js.map((p) => p.instrument));
            const isSel = n === selected;
            return (
              <article
                key={n}
                className={`lr-row ${isSel ? "is-selected" : ""}`}
                data-teacher={n}
              >
                <span className="lr-avatar" aria-hidden>
                  {teacherInitials(n)}
                </span>
                <div className="lr-row-main">
                  <h2>{n}</h2>
                  <p className="lr-row-sub">
                    {mods.join(" · ")}
                    <span className="m-only">
                      {" "}
                      · {js.length} {js.length === 1 ? "Jornada" : "Jornadas"}
                    </span>
                  </p>
                  <p className="lr-row-tags d-only">
                    <span className="lr-tag">
                      {js.length} {js.length === 1 ? "Jornada" : "Jornadas"} na
                      carteira
                    </span>
                    {open > 0 && (
                      <span className="lr-tag tone-secondary">
                        {open}{" "}
                        {open === 1 ? "acompanhamento" : "acompanhamentos"}
                      </span>
                    )}
                    {guidance > 0 && (
                      <span className="lr-tag tone-primary">
                        {guidance}{" "}
                        {guidance === 1
                          ? "orientação aguardando retorno"
                          : "orientações aguardando retorno"}
                      </span>
                    )}
                    {!open && !guidance && (
                      <span className="lr-tag tone-neutral">
                        Sem acompanhamentos em aberto
                      </span>
                    )}
                  </p>
                </div>
                {isSel ? (
                  <span className="lr-selected" aria-current="true">
                    <Icon name="check_circle" size={16} />
                    Selecionado
                  </span>
                ) : (
                  <PortalLink
                    screen="C-04"
                    params={{
                      prof: n,
                      ...(tests ? { registros: "teste" } : {}),
                    }}
                    className="lr-open"
                  >
                    Ver professor
                    <Icon name="chevron_right" size={18} />
                  </PortalLink>
                )}
              </article>
            );
          })}
          {!slice.total && (
            <p className="lr-empty">Nenhum resultado para esta busca.</p>
          )}
          <Pages
            {...slice}
            label="professores"
            onPage={(n) => draft.save({ ...v, page: n })}
          />
        </section>
        {selected && (
          <TeacherDetail key={selected} name={selected} tests={tests} />
        )}
      </div>
    </div>
  );
}

function TeacherDetail({ name, tests }: { name: string; tests: boolean }) {
  const { state } = usePortal();
  const [filter, setFilter] = useState("");
  const [all, setAll] = useState(false);
  const journeys = people.filter(
    (p) =>
      !p.other &&
      (tests || !isTestRecord(p)) &&
      journeyTeacher(state, p) === name,
  );
  const follow = journeys.flatMap((p) => followUps(state, p));
  const guidance = journeys.flatMap((p) => openGuidance(state, p));
  const transitions = teacherTransitions(
    state,
    name,
    people.filter((p) => tests || !isTestRecord(p)),
  );
  const groups = links(journeys);
  const nameOf = (id: string) => people.find((p) => p.id === id);
  const shown = journeys.filter((p) =>
    searchText(p.name + " " + p.instrument).includes(searchText(filter)),
  );
  const visible = all || filter ? shown : shown.slice(0, 5);
  return (
    <div className="lr-detail" aria-label={"Professor selecionado: " + name}>
      <section className="lr-card lr-profile">
        <div className="lr-profile-id">
          <span className="lr-avatar lr-avatar--lg" aria-hidden>
            {teacherInitials(name)}
          </span>
          <div>
            <h2 className="lr-profile-name">{name}</h2>
            <p className="lr-row-sub">
              {uniq(journeys.map((p) => p.instrument)).join(" · ")}
            </p>
          </div>
        </div>
        <dl className="lr-stats">
          <div>
            <dt>Jornadas sob responsabilidade</dt>
            <dd>{journeys.length}</dd>
          </div>
          <div className="tone-secondary">
            <dt>Acompanhamentos em aberto</dt>
            <dd>{follow.length}</dd>
          </div>
          <div className="tone-primary">
            <dt>Orientações aguardando retorno</dt>
            <dd>{guidance.length}</dd>
          </div>
        </dl>
      </section>

      <Fold
        id="lr-links"
        title="Vínculos pedagógicos na Larmonia"
        icon="hub"
        tone="primary"
      >
        <ul className="lr-items">
          {groups.map(([k, js]) => (
            <li key={k}>
              <div>
                <strong>{k}</strong>
                <small>
                  {js.length} {js.length === 1 ? "Jornada" : "Jornadas"} ·{" "}
                  {uniq(js.flatMap((p) => lessonKinds(p.id))).join(", ") ||
                    "Sem aulas previstas"}
                </small>
              </div>
            </li>
          ))}
        </ul>
        <p className="lr-note">
          <Icon name="info" size={16} />
          Modalidades com Jornadas sob responsabilidade do professor. Outras
          habilitações não constam nesta base.
        </p>
      </Fold>

      <Fold
        id="lr-follow"
        title="Acompanhamentos e pendências pedagógicas"
        icon="assignment_late"
        tone="secondary"
        count={follow.length}
        mobileOpen
      >
        {follow.length ? (
          <ul className="lr-items">
            {follow.map((x) => {
              const p = nameOf(x.journey);
              return (
                <li key={x.id} className="lr-follow">
                  <div>
                    <strong>
                      {x.kind} · {p?.name} ({p?.instrument})
                    </strong>
                    <small>
                      {x.status}
                      {x.when ? " · Prazo: " + dateLabel(x.when) : ""}
                    </small>
                  </div>
                  <PortalLink
                    screen={x.screen}
                    params={x.params}
                    className="lr-link"
                  >
                    {x.action}
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="lr-empty-inline">
            Nenhum acompanhamento em aberto nas Jornadas deste professor.
          </p>
        )}
        <p className="lr-note">
          <Icon name="info" size={16} />
          Registros das filas pedagógicas compartilhadas com a Coordenação.
        </p>
      </Fold>

      <Fold
        id="lr-guidance"
        title="Orientações pedagógicas em vigência"
        icon="lightbulb"
        tone="tertiary"
        count={guidance.length}
      >
        {guidance.length ? (
          <ul className="lr-items">
            {guidance.map((s) => {
              const p = nameOf(s.person);
              const pub = s.log
                .filter((l) => !l.internal && l.kind === "orientation")
                .at(-1);
              return (
                <li key={s.id}>
                  <div>
                    <strong>
                      {s.kind} · {p?.name} ({p?.instrument})
                    </strong>
                    <small>
                      {pub ? "Publicada em " + dateLabel(pub.at) + " · " : ""}
                      Aguardando retorno do professor
                    </small>
                  </div>
                  <PortalLink
                    screen="C-03"
                    params={{ j: s.person, s: s.id }}
                    className="lr-link"
                  >
                    Ver situação
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="lr-empty-inline">Nenhuma orientação em vigência.</p>
        )}
      </Fold>

      <Fold
        id="lr-carteira"
        title={`Carteira de Jornadas (${journeys.length})`}
        icon="school"
        tone="green"
        meta="Consulta institucional sob visão da Coordenação"
      >
        <label className="lq-search lr-search lr-search--sm">
          <Icon name="search" size={18} />
          <input
            type="search"
            aria-label="Filtrar aluno na carteira"
            placeholder="Filtrar aluno na carteira..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
        <ul className="lr-items lr-journeys">
          {visible.map((p) => {
            const n = nextLesson(p.id);
            const open = followUps(state, p);
            return (
              <li key={p.id} data-journey={p.id}>
                <span className="lr-avatar lr-avatar--sm" aria-hidden>
                  {initials(p.name)}
                </span>
                <div>
                  <strong>
                    {p.name}
                    {isTestRecord(p) && (
                      <span className="lr-tag lr-test">Registro de teste</span>
                    )}
                  </strong>
                  <small>
                    {p.instrument} · {p.nucleus}
                    {n ? ` · Próxima aula: ${shortDay(n.date)}, ${n.time}` : ""}
                  </small>
                  {open[0] && (
                    <span className="lr-tag tone-secondary">
                      {open[0].kind}: {open[0].status}
                    </span>
                  )}
                </div>
                <PortalLink
                  screen="C-05"
                  params={{ j: p.id }}
                  className="lr-link"
                >
                  Ver Jornada
                  <Icon name="north_east" size={16} />
                </PortalLink>
              </li>
            );
          })}
          {!shown.length && (
            <li className="lr-empty-inline">Nenhum aluno com esse nome.</li>
          )}
        </ul>
        {!filter && shown.length > 5 && (
          <button
            type="button"
            className="lq-link lr-more"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all
              ? "Mostrar menos"
              : `Exibir todas as ${shown.length} Jornadas da carteira`}
            <Icon name={all ? "expand_less" : "expand_more"} size={18} />
          </button>
        )}
      </Fold>

      {transitions.length > 0 && (
        <Fold
          id="lr-transitions"
          title="Transições registradas"
          icon="swap_horiz"
          tone="primary"
          count={transitions.length}
        >
          <ul className="lr-items">
            {transitions.map((t) => {
              const p = t.person;
              const definitive = t.type === "Troca definitiva";
              const left = definitive && t.from === name && t.teacher !== name;
              const ended = left || (!definitive && !!t.end && t.end < today);
              return (
                <li key={t.id + (left ? "-from" : "")}>
                  <div>
                    <strong>
                      {t.type} · {p.name} ({p.instrument})
                    </strong>
                    <small>
                      {definitive
                        ? left
                          ? `Jornada transferida para ${t.teacher} em ${dateLabel(t.start)}`
                          : `Recebida de ${t.from || "professor não informado"} em ${dateLabel(t.start)}`
                        : `Com ${t.teacher} de ${dateLabel(t.start)}${t.end ? " até " + dateLabel(t.end) : ""}`}
                      {ended
                        ? " · Vínculo encerrado, preservado no histórico"
                        : ""}
                    </small>
                  </div>
                  <PortalLink
                    screen="C-14"
                    params={{ j: p.id }}
                    className="lr-link"
                  >
                    Ver transição
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        </Fold>
      )}

      <section className="lr-dev">
        <span className="lr-fold-icon tone-tertiary" aria-hidden>
          <Icon name="menu_book" size={20} />
        </span>
        <div>
          <strong>Desenvolvimento docente</strong>
          <small>
            {name === "Prof(a) Marina Alves"
              ? "Síntese qualitativa da formação, sem notas nem ranking"
              : "Sem registros formativos deste professor nesta base"}
          </small>
        </div>
        {name === "Prof(a) Marina Alves" && (
          <PortalLink screen="F-10" className="lr-dev-link">
            Consultar síntese
          </PortalLink>
        )}
      </section>
    </div>
  );
}
