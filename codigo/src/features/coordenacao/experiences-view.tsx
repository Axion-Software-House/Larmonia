"use client";
/**
 * C-09 · Experiências Musicais no padrão leve (10/12/2026), irmã da C-07 e
 * da C-08: painel com a logo, quatro números, gráficos (indicações por etapa
 * e por experiência), busca com "Ajustes", fila em cartões com a trilha
 * da indicação (aprovação, vaga, confirmação e realização, etapas distintas)
 * e a indicação aberta em modo de leitura. Estilos em
 * `xp-coordenacao-experiencias.css` (sobre a base `.cr-page`).
 * Análise e acompanhamento pedagógico das indicações feitas pelos
 * professores na P-07. Não é agenda de eventos nem lista de apresentações.
 *
 * Fontes: `state.indications` (P-07, sem cópia), Momento Atual da Jornada
 * (`registeredMoment`), ofertas e presença da C-13, Recital da C-12. A
 * decisão usa o formulário existente `experience-decision:` (variante C-09).
 * O Recital tem decisão em camadas na C-12: aqui ele é só consultado e
 * encaminhado, sem duplicar a avaliação.
 */
import { type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { personById, momentLabels, journeyLabel } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { list, str, strings, type RecordData } from "@/domain/records";
import { isTestRecord, registeredMoment } from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import {
  EXPERIENCE_TYPES,
  RECITAL,
  STATUS_ORDER,
  experienceStatus,
  offerOf,
  organizationOf,
  realizationOf,
  transitionsOf,
  typeLabel,
  vacancies,
  type ExperienceStatus,
} from "@/domain/experiences";
import { teacherOf } from "./directory";
import { ExperienceDecisionForm } from "@/features/professor/experiences";
import { internalNotesOf } from "@/domain/experience-internal-note";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import {
  DonutChart,
  StageBars,
  type StageStep,
} from "@/components/organisms/charts";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { AdjustPills, Fold, Pages, Pill } from "./registry-ui";

const initial = {
  query: "",
  type: "Todas",
  edition: "Todas",
  situation: "Todas",
  instrument: "Todas",
  teacher: "Todos",
  nucleus: "Todos",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const PENDING: ExperienceStatus[] = [
  "Indicada",
  "Em análise",
  "Complemento solicitado",
];
const FAVORABLE: ExperienceStatus[] = [
  "Aprovada",
  "Aguardando vaga",
  "Confirmada",
  "Realizada",
];
/** Cor e ícone de cada situação (a mesma leitura na fila e na indicação). */
const LOOK: Record<ExperienceStatus, { tone: Tone; icon: string }> = {
  Indicada: { tone: "coral", icon: "pending_actions" },
  "Em análise": { tone: "coral", icon: "manage_search" },
  "Complemento solicitado": { tone: "coral", icon: "help" },
  "Aguardando vaga": { tone: "yellow", icon: "hourglass_top" },
  Aprovada: { tone: "blue", icon: "thumb_up" },
  Confirmada: { tone: "blue", icon: "event_available" },
  Realizada: { tone: "green", icon: "task_alt" },
  "Não indicada neste momento": { tone: "neutral", icon: "do_not_disturb_on" },
  Cancelada: { tone: "neutral", icon: "cancel" },
};
const look = (s: ExperienceStatus) =>
  LOOK[s] || { tone: "neutral" as Tone, icon: "help" };
/** Ícone e cor de cada tipo de experiência (catálogo da P-07). */
const TYPE_LOOK: Record<string, { tone: Tone; icon: string }> = {
  [RECITAL]: { tone: "yellow", icon: "theater_comedy" },
  "Encontro Musical": { tone: "blue", icon: "groups" },
  "Sessão Musical": { tone: "green", icon: "queue_music" },
  "Prática de Banda": { tone: "coral", icon: "music_note" },
  "Outra experiência": { tone: "neutral", icon: "star" },
  "Quero avaliar com a Coordenação": { tone: "neutral", icon: "forum" },
};
const typeLook = (t: string) =>
  TYPE_LOOK[t] || { tone: "neutral" as Tone, icon: "music_note" };
/**
 * Trilha da indicação: as quatro etapas que a regra institucional mantém
 * distintas. Só lê a situação; não decide nada.
 */
const TRAIL = ["Aprovação", "Vaga", "Confirmação", "Realização"];
function trailOf(s: ExperienceStatus): {
  done: number;
  stop: boolean;
  waiting: boolean;
} {
  if (s === "Realizada") return { done: 4, stop: false, waiting: false };
  if (s === "Confirmada") return { done: 3, stop: false, waiting: false };
  if (s === "Aprovada") return { done: 1, stop: false, waiting: false };
  if (s === "Aguardando vaga") return { done: 1, stop: false, waiting: true };
  if (s === "Não indicada neste momento" || s === "Cancelada")
    return { done: 0, stop: true, waiting: false };
  return { done: 0, stop: false, waiting: false };
}
function Trail({ s, large }: { s: ExperienceStatus; large?: boolean }) {
  const t = trailOf(s);
  return (
    <ol
      className={`xp-trail ${large ? "is-large" : ""} ${t.stop ? "is-stopped" : ""}`}
      aria-label={"Etapas da experiência: " + s}
    >
      {TRAIL.map((label, n) => {
        const state =
          n < t.done ? "done" : n === t.done && !t.stop ? "now" : "next";
        return (
          <li
            key={label}
            className={`is-${state} ${state === "now" && t.waiting ? "is-waiting" : ""}`}
          >
            <span className="xp-trail-dot" aria-hidden>
              {state === "done" ? (
                <Icon name="check" size={large ? 16 : 12} />
              ) : null}
            </span>
            <span className="xp-trail-label">
              {label}
              <span className="visually-hidden">
                {state === "done"
                  ? " (concluída)"
                  : state === "now"
                    ? " (etapa atual)"
                    : ""}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
const editionOf = (i: RecordData) =>
  str(i.type) !== RECITAL && str(i.edition) === "Recital Larmonia 2026"
    ? ""
    : str(i.edition);

export function ExperiencesView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("c09-experiences", initial);
  const v = { ...initial, ...draft.value };
  const tests = q.get("registros") === "teste";
  const all = list(state.indications).filter((i) => {
    const p = personById(str(i.person));
    return !!p && (tests || !isTestRecord(p));
  });
  const journey = q.get("j") || "";
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const status = (i: RecordData) => experienceStatus(state, i);
  const person = (i: RecordData) => personById(str(i.person))!;
  const query = searchText(v.query);
  const filtered = all.filter((i) => {
    const p = person(i);
    return (
      (!journey || p.id === journey) &&
      searchText(
        p.name +
          " " +
          p.instrument +
          " " +
          teacherOf(state, p) +
          " " +
          str(i.author),
      ).includes(query) &&
      (v.type === "Todas" || str(i.type) === v.type) &&
      (v.edition === "Todas" || (editionOf(i) || "Sem edição") === v.edition) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.teacher === "Todos" || teacherOf(state, p) === v.teacher) &&
      (v.nucleus === "Todos" || nucleusOf(p) === v.nucleus)
    );
  });
  const rows = filtered
    .filter((i) => v.situation === "Todas" || status(i) === v.situation)
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(status(a)) - STATUS_ORDER.indexOf(status(b)) ||
        str(b.date || b.at).localeCompare(str(a.date || a.at)) ||
        person(a).name.localeCompare(person(b).name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const pickedId = q.get("item-experiences") || "";
  const current =
    all.find((i) => str(i.id) === pickedId) ||
    (journey
      ? all
          .filter((i) => str(i.person) === journey)
          .sort((a, b) => str(b.at).localeCompare(str(a.at)))[0]
      : undefined);
  const count = (s: ExperienceStatus[]) =>
    all.filter((i) => s.includes(status(i))).length;
  const keep = {
    ...(journey ? { j: journey } : {}),
    ...(tests ? { registros: "teste" } : {}),
  };
  const pending = count(PENDING);
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Aguardando análise",
      value: pending,
      note: "Indicadas, em análise ou com complemento",
      icon: "pending_actions",
      tone: "coral",
    },
    {
      label: "Aguardando vaga",
      value: count(["Aguardando vaga"]),
      note: "Favoráveis, sem vaga garantida",
      icon: "hourglass_top",
      tone: "yellow",
    },
    {
      label: "Com decisão favorável",
      value: count(FAVORABLE),
      note: "Aprovadas, confirmadas ou realizadas",
      icon: "task_alt",
      tone: "green",
    },
    {
      label: "Não indicadas neste momento",
      value: count(["Não indicada neste momento"]),
      note: "Podem ser revistas depois",
      icon: "do_not_disturb_on",
      tone: "blue",
    },
  ];
  const steps: StageStep[] = [
    {
      key: "pending",
      label: "Aguardando análise",
      hint: "Com a Coordenação",
      value: pending,
      tone: "coral",
      icon: "pending_actions",
    },
    {
      key: "approved",
      label: "Aprovadas",
      hint: "Aguardam vaga ou agenda",
      value: count(["Aprovada"]),
      tone: "blue",
      icon: "thumb_up",
    },
    {
      key: "waiting",
      label: "Aguardando vaga",
      hint: "Não garante vaga futura",
      value: count(["Aguardando vaga"]),
      tone: "yellow",
      icon: "hourglass_top",
    },
    {
      key: "confirmed",
      label: "Confirmadas",
      hint: "Família e condições conferidas",
      value: count(["Confirmada"]),
      tone: "blue",
      icon: "event_available",
    },
    {
      key: "done",
      label: "Realizadas",
      hint: "Participação registrada",
      value: count(["Realizada"]),
      tone: "green",
      icon: "task_alt",
    },
    {
      key: "closed",
      label: "Não indicadas ou canceladas",
      hint: "Encerradas neste momento",
      value: count(["Não indicada neste momento", "Cancelada"]),
      tone: "neutral",
      icon: "do_not_disturb_on",
    },
  ];
  const types = uniq(all.map((i) => str(i.type)));
  const byType = types
    .map((t) => ({
      key: t,
      label: typeLabel(t),
      value: all.filter((i) => str(i.type) === t).length,
      tone: typeLook(t).tone,
    }))
    .sort((a, b) => b.value - a.value);
  const idx = current ? rows.findIndex((x) => x.id === current.id) : -1;

  return (
    <div className="lr-page lk-page ct-page ca-page cr-page xp-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Experiências Musicais"
        lead="Analise as indicações dos professores e acompanhe cada experiência até a realização."
      >
        <p className="dv-hero-period">
          <Icon name="music_note" size={16} />
          <span>
            {plural(all.length, "indicação", "indicações")} · {pending}{" "}
            aguardando análise
          </span>
        </p>
      </ScreenHero>

      {tests && (
        <p className="lr-test-notice" role="note">
          <Icon name="science" size={18} />
          Exibindo registros de teste da demonstração e do QA. Eles não são
          matrículas reais.
        </p>
      )}

      {current ? (
        <IndicationDetail
          key={str(current.id)}
          i={current}
          nav={
            <ReaderNav
              keep={keep}
              prev={idx > 0 ? rows[idx - 1] : undefined}
              next={idx >= 0 ? rows[idx + 1] : undefined}
            />
          }
        />
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis xp-kpis"
            aria-label="Situação das experiências"
          >
            {kpis.map((k) => (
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

          {all.length > 0 && (
            <section className="dv-section" aria-labelledby="xp-charts">
              <SectionHead
                id="xp-charts"
                icon="insights"
                tone="blue"
                title="Como estão as experiências"
              />
              <div className="ch-panels xp-panels">
                <ChartCard
                  id="xp-ch-stages"
                  tone="blue"
                  title="Indicações por etapa"
                  sub={plural(all.length, "indicação", "indicações")}
                >
                  <StageBars
                    caption="Indicações de experiência por etapa"
                    steps={steps}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="xp-ch-types"
                  tone="yellow"
                  title="Indicações por experiência"
                  sub={plural(types.length, "tipo", "tipos")}
                >
                  <DonutChart
                    caption="Indicações por tipo de experiência"
                    data={byType}
                    centerLabel={all.length === 1 ? "indicação" : "indicações"}
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section xp-queue"
            aria-labelledby="xp-queue-title"
          >
            <SectionHead
              id="xp-queue-title"
              icon="inbox"
              tone="coral"
              title="Indicações"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
              aria-label="Filtros de experiências"
            >
              <label className="lq-search lr-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar aluno ou professor"
                  placeholder="Buscar aluno ou professor..."
                  value={v.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </label>
              <AdjustPills id="lx-adjust">
                <Pill
                  label="Situação"
                  value={v.situation}
                  options={["Todas", ...STATUS_ORDER]}
                  onChange={(x) => set({ situation: x })}
                />
                <Pill
                  label="Experiência"
                  value={v.type}
                  options={["Todas", ...EXPERIENCE_TYPES]}
                  onChange={(x) => set({ type: x })}
                />
                <Pill
                  label="Edição"
                  value={v.edition}
                  options={[
                    "Todas",
                    ...uniq(
                      all.map((i) => editionOf(i) || "Sem edição"),
                    ).sort(),
                  ]}
                  onChange={(x) => set({ edition: x })}
                />
                <Pill
                  label="Núcleo"
                  value={v.nucleus}
                  options={[
                    "Todos",
                    ...uniq(all.map((i) => nucleusOf(person(i)))).sort(),
                  ]}
                  onChange={(x) => set({ nucleus: x })}
                />
                <Pill
                  label="Modalidade"
                  value={v.instrument}
                  options={[
                    "Todas",
                    ...uniq(all.map((i) => person(i).instrument)).sort(),
                  ]}
                  onChange={(x) => set({ instrument: x })}
                />
                <Pill
                  label="Professor"
                  value={v.teacher}
                  options={[
                    "Todos",
                    ...uniq(all.map((i) => teacherOf(state, person(i)))).sort(
                      (a, b) => a.localeCompare(b, "pt-BR"),
                    ),
                  ]}
                  onChange={(x) => set({ teacher: x })}
                />
              </AdjustPills>
            </div>
            {journey && personById(journey) && (
              <p className="lr-note xp-journey-note">
                <Icon name="filter_alt" size={16} />
                Indicações da Jornada {journeyLabel(personById(journey)!)}.{" "}
                <PortalLink
                  screen="C-09"
                  params={tests ? { registros: "teste" } : {}}
                  className="lr-link"
                >
                  Ver todas
                </PortalLink>
              </p>
            )}

            {slice.total ? (
              <div className="xp-grid">
                {slice.rows.map((i) => {
                  const p = person(i);
                  const s = status(i);
                  const st = look(s);
                  const tl = typeLook(str(i.type));
                  return (
                    <article
                      key={str(i.id)}
                      className={`lr-row lk-queue-row lx-queue-row xp-card tone-${st.tone}`}
                      data-indication={str(i.id)}
                      data-journey={p.id}
                    >
                      <p className={`xp-card-type tone-${tl.tone}`}>
                        <span className="xp-type-icon" aria-hidden>
                          <Icon name={tl.icon} size={18} />
                        </span>
                        <span className="xp-type-text">
                          <strong>{typeLabel(str(i.type))}</strong>
                          {editionOf(i) && <small>{editionOf(i)}</small>}
                        </span>
                        <time className="xp-card-when">
                          {dateLabel(str(i.date || i.at))}
                        </time>
                      </p>
                      <div className="xp-card-who">
                        <span className="cr-avatar xp-avatar" aria-hidden>
                          {initials(p.name)}
                        </span>
                        <div>
                          <h3>{p.name}</h3>
                          <p>
                            {p.instrument} · {p.nucleus}
                          </p>
                          <p className="xp-card-teacher">
                            <Icon name="person" size={14} />
                            {teacherOf(state, p)}
                          </p>
                        </div>
                      </div>
                      <Trail s={s} />
                      <p className="xp-card-foot">
                        <span className={`xp-pill tone-${st.tone}`}>
                          <Icon name={st.icon} size={14} />
                          <span>{s}</span>
                        </span>
                        <PortalLink
                          screen="C-09"
                          params={{ ...keep, "item-experiences": str(i.id) }}
                          className="xp-open"
                        >
                          <span className="visually-hidden">
                            Abrir indicação de {p.name}
                          </span>
                          <span className="xp-open-text" aria-hidden>
                            {PENDING.includes(s) ? "Analisar" : "Ver"}
                          </span>
                          <Icon name="arrow_forward" size={18} />
                        </PortalLink>
                      </p>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="lr-card cr-empty xp-empty">
                <span className="cr-placeholder-icon" aria-hidden>
                  <Icon name="music_note" size={26} />
                </span>
                <h3>
                  {all.length
                    ? "Nenhuma indicação nesta seleção"
                    : "Nenhuma indicação de experiência"}
                </h3>
                <p>
                  {all.length
                    ? "Confira a busca ou limpe os ajustes."
                    : "As indicações feitas pelos professores na P-07 aparecem aqui para análise."}
                </p>
              </div>
            )}
            <Pages
              {...slice}
              label="indicações"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>
        </>
      )}
    </div>
  );
}

function ReaderNav({
  keep,
  prev,
  next,
}: {
  keep: Record<string, string>;
  prev?: RecordData;
  next?: RecordData;
}) {
  const name = (i: RecordData) => personById(str(i.person))?.name || "";
  return (
    <nav className="cr-reader-nav" aria-label="Navegação entre indicações">
      <PortalLink screen="C-09" params={keep} className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar às indicações
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-09"
            params={{ ...keep, "item-experiences": str(prev.id) }}
            className="cr-nav-step"
            title={"Indicação anterior: " + name(prev)}
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-09"
            params={{ ...keep, "item-experiences": str(next.id) }}
            className="cr-nav-step"
            title={"Próxima indicação: " + name(next)}
          >
            <span className="cr-nav-text">Próxima</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
  );
}

function IndicationDetail({ i, nav }: { i: RecordData; nav: ReactNode }) {
  const { state } = usePortal();
  const { author: actingAuthor } = useActingAuthor();
  const p = personById(str(i.person))!;
  const status = experienceStatus(state, i);
  const st = look(status);
  const tl = typeLook(str(i.type));
  const recital = str(i.type) === RECITAL;
  const org = organizationOf(str(i.type));
  const moment = registeredMoment(state, p.id);
  const offer = offerOf(state, i);
  const vac = offer ? vacancies(state, offer) : undefined;
  const done = realizationOf(state, i);
  const transitions = transitionsOf(i);
  const internalNotes = internalNotesOf(i);
  const requested = [
    typeLabel(str(i.type)),
    str(i.type) === "Outra experiência" ? str(i.other) : "",
    editionOf(i),
  ]
    .filter(Boolean)
    .join(" · ");
  const facts: { label: string; value: ReactNode; icon: string; tone: Tone }[] =
    [
      {
        label: "Experiência solicitada",
        value: requested,
        icon: tl.icon,
        tone: tl.tone === "neutral" ? "blue" : tl.tone,
      },
      {
        label: "Indicada em",
        value: dateLabel(str(i.date || i.at)),
        icon: "event",
        tone: "green",
      },
      {
        label: "Professor responsável",
        value: teacherOf(state, p),
        icon: "person",
        tone: "yellow",
      },
      {
        label: "Docente autor",
        value: str(i.author) || "Autoria não registrada",
        icon: "edit_note",
        tone: "coral",
      },
    ];
  return (
    <div className="cr-reader xp-reader" aria-label={"Indicação de " + p.name}>
      {nav}
      <section className={`lr-card ca-sheet cr-sheet xp-sheet tone-${st.tone}`}>
        <div className="ca-sheet-head">
          <span
            className="lr-avatar lr-avatar--lg ca-sheet-avatar cr-avatar"
            aria-hidden
          >
            {initials(p.name)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">
              {p.instrument} · {p.nucleus}
            </p>
            <h2 className="lr-profile-name">{p.name}</h2>
            <p className="ca-row-chips">
              <span className={`xp-pill tone-${st.tone}`}>
                <Icon name={st.icon} size={14} />
                <span>{status}</span>
              </span>
            </p>
          </div>
          <Trail s={status} large />
        </div>
        <dl className="ca-quick cr-quick">
          {facts.map((k) => (
            <div key={k.label} className={`tone-${k.tone}`}>
              <span className="ca-quick-icon" aria-hidden>
                <Icon name={k.icon} size={18} />
              </span>
              <dt>{k.label}</dt>
              <dd>{k.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="cr-note">
        <span className="cr-note-icon" aria-hidden>
          <Icon name="verified_user" size={18} />
        </span>
        <span>
          <strong>Autoria docente preservada:</strong> a Coordenação analisa a
          indicação sem alterar o registro original do professor (P-07).
        </span>
      </p>

      <div className="cr-reader-grid">
        <div className="cr-reader-main">
          <section
            className="lr-card xp-block tone-blue"
            aria-labelledby="lx-goal"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="format_quote" size={20} />
              </span>
              <h2 id="lx-goal">Objetivo pedagógico da indicação</h2>
            </div>
            <blockquote className="xp-quote">
              {str(i.contribution) || "Objetivo não registrado na indicação."}
            </blockquote>
            <div className="xp-pairs">
              <div>
                <p className="xp-label">Evidências que sustentam a indicação</p>
                <p>{str(i.evidence) || "Não registradas."}</p>
              </div>
              {recital && (
                <div>
                  <p className="xp-label">Leitura do professor para a edição</p>
                  <p>{str(i.reading) || "Não registrada."}</p>
                </div>
              )}
              {str(i.type) === "Prática de Banda" && (
                <div>
                  <p className="xp-label">
                    Função, instrumento e disponibilidade
                  </p>
                  <p>{str(i.bandRole) || "Não informados."}</p>
                </div>
              )}
            </div>
          </section>

          <section
            className="lr-card xp-block tone-green"
            aria-labelledby="lx-moment"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="timeline" size={20} />
              </span>
              <h2 id="lx-moment">Momento da Jornada</h2>
            </div>
            {moment ? (
              <>
                <dl className="xp-moment">
                  {moment.values.slice(0, momentLabels.length).map((val, n) => (
                    <div key={n}>
                      <dt>{momentLabels[n]}</dt>
                      <dd>
                        {/^\d{4}-\d{2}-\d{2}$/.test(val)
                          ? dateLabel(val)
                          : val || "Não registrado"}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="xp-meta">
                  Momento Atual · versão {String(moment.version || 1)} ·{" "}
                  {str(moment.author)} · {dateLabel(str(moment.date))}
                </p>
              </>
            ) : (
              <p className="xp-empty-line">
                Momento Atual ainda não registrado nesta Jornada.
              </p>
            )}
            <PortalLink
              screen="C-05"
              params={{ j: p.id }}
              className="lr-link xp-link"
            >
              Consultar a Jornada completa
              <Icon name="north_east" size={16} />
            </PortalLink>
          </section>

          <section
            className="lr-card xp-block tone-coral"
            aria-labelledby="lx-care"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="favorite_border" size={20} />
              </span>
              <h2 id="lx-care">Cuidados e condições de participação</h2>
            </div>
            <p className="xp-text">
              {str(i.care) || "Nenhum cuidado ou apoio informado na indicação."}
            </p>
          </section>

          <div className="xp-viability">
            <section
              className="lr-card xp-block xp-fact tone-blue"
              aria-labelledby="lx-cond"
            >
              <p id="lx-cond" className="xp-label">
                <Icon name="fact_check" size={18} />
                Condição de participação
              </p>
              <span
                className={`xp-pill tone-${str(i.conditions) === "Sim" ? "green" : "neutral"}`}
              >
                {str(i.conditions) === "Sim"
                  ? "Condições conferidas"
                  : "Condições ainda não conferidas"}
              </span>
              <p className="xp-meta">
                Registradas pela Coordenação na decisão.
              </p>
            </section>
            <section
              className="lr-card xp-block xp-fact tone-yellow"
              aria-labelledby="lx-vac"
            >
              <p id="lx-vac" className="xp-label">
                <Icon name="event_seat" size={18} />
                Disponibilidade de vaga ou agenda
              </p>
              {offer && vac ? (
                <>
                  <span
                    className={`xp-pill tone-${vac.free ? "blue" : "neutral"}`}
                  >
                    {vac.free}{" "}
                    {vac.free === 1 ? "vaga disponível" : "vagas disponíveis"}{" "}
                    de {vac.capacity}
                  </span>
                  <p className="xp-meta">
                    {str(offer.title)} · {dateLabel(str(offer.date))} ·{" "}
                    {str(offer.state)}
                  </p>
                </>
              ) : (
                <span className="xp-pill tone-neutral">
                  {recital
                    ? "Organizada na C-12"
                    : org.screen
                      ? "Sem oferta vinculada"
                      : "Sem oferta estruturada"}
                </span>
              )}
              {str(i.availability) === "Aguardando vaga" && (
                <p className="xp-wait">
                  <Icon name="hourglass_top" size={16} />
                  <span>
                    <strong>Aguardando vaga:</strong>{" "}
                    {str(i.availabilityReason)}. Não garante vaga futura.
                  </span>
                </p>
              )}
              <p className="xp-meta">
                A disponibilidade é operacional e independente da análise
                pedagógica.
              </p>
              {org.screen && (
                <PortalLink
                  screen={org.screen}
                  params={{ "item-experiences": str(i.id) }}
                  className="lr-link xp-link"
                >
                  {org.label}
                  <Icon name="north_east" size={16} />
                </PortalLink>
              )}
            </section>
          </div>

          {done && (
            <section
              className="lr-card xp-block tone-green"
              aria-labelledby="lx-done"
            >
              <div className="cr-card-head">
                <span className="cr-card-icon" aria-hidden>
                  <Icon name="task_alt" size={20} />
                </span>
                <h2 id="lx-done">Realização registrada</h2>
              </div>
              <p className="xp-text">
                {done.where}
                {done.what ? " · " + done.what : ""}
                {done.date ? " · " + dateLabel(done.date) : ""}
                {done.participation
                  ? " · participação: " + done.participation
                  : ""}
              </p>
              {done.note && <p className="xp-meta">{done.note}</p>}
            </section>
          )}
        </div>

        <aside
          className="cr-reader-side"
          aria-label="Decisão, participação e histórico"
        >
          <section
            className="lr-card cr-decision xp-decision"
            id="lx-decision"
            aria-labelledby="lx-decision-title"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon tone-blue" aria-hidden>
                <Icon name="gavel" size={20} />
              </span>
              <h2 id="lx-decision-title">Decisão da Coordenação</h2>
            </div>
            <p className="lk-note">
              A decisão favorável expressa adequação pedagógica neste momento.
              Não garante vaga, horário, grupo, resposta da família nem
              participação.
            </p>
            {recital ? (
              <p className="cr-decision-state">
                <Icon name="theater_comedy" size={20} />
                <span>
                  O Recital tem leitura e decisão em camadas próprias. A análise
                  desta indicação segue na C-12, sem duplicar a avaliação aqui.{" "}
                  <PortalLink
                    screen="C-12"
                    params={{ "item-experiences": str(i.id) }}
                    className="lr-link"
                  >
                    Analisar no Recital
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </span>
              </p>
            ) : status === "Realizada" ? (
              <p className="cr-decision-state">
                <Icon name="task_alt" size={20} />
                <span>
                  Experiência realizada: o registro de participação está na
                  C-13.
                </span>
              </p>
            ) : (
              <>
                <ExperienceDecisionForm i={i} c09 />
                <p className="xp-meta">
                  Responsável pela análise: {actingAuthor}. A devolutiva é
                  mostrada ao professor na P-07; a justificativa interna fica só
                  com a Coordenação e a Direção. Cancelar exige motivo.
                </p>
              </>
            )}
          </section>

          <section
            className="lr-card xp-block xp-family tone-yellow"
            aria-labelledby="lx-family-title"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="family_restroom" size={20} />
              </span>
              <h2 id="lx-family-title">Família e participação</h2>
            </div>
            <dl className="xp-dl">
              <div>
                <dt>Resposta da família</dt>
                <dd>{str(i.family) || "Aguardando"}</dd>
              </div>
              <div>
                <dt>Participação</dt>
                <dd>{str(i.participation) || "Não confirmada"}</dd>
              </div>
            </dl>
            <p className="xp-rule">
              <Icon name="policy" size={16} />
              <span>
                <strong>Regra institucional:</strong> aprovação pedagógica,
                disponibilidade de vaga, confirmação e realização são etapas
                distintas.
              </span>
            </p>
          </section>

          <Fold
            id="lx-history-title"
            title="Histórico da indicação"
            icon="history"
            count={transitions.length + 1}
            tone="green"
          >
            <ol className="ls-history lk-history">
              {transitions.map((t, n) => (
                <li key={n} className={n === 0 ? "is-current" : ""}>
                  <p className="ls-history-meta">
                    <time>{dateLabel(str(t.at))}</time>
                    <span>Decisão da Coordenação</span>
                  </p>
                  <p className="ls-history-author">
                    {str(t.author) || "Autoria não registrada"}
                  </p>
                  {strings(t.changes).length ? (
                    <p className="lk-decision-line">
                      {strings(t.changes).join(" · ")}
                    </p>
                  ) : (
                    <p className="lk-decision-line">Sem mudança de situação</p>
                  )}
                  {str(t.justification) && (
                    <p className="lk-decision-line">
                      Devolutiva: {str(t.justification)}
                    </p>
                  )}
                  {internalNotes
                    .filter((note) => note.at === str(t.at))
                    .map((note) => (
                      <p className="lk-decision-line" key={note.version}>
                        Justificativa interna (versão {note.version}):{" "}
                        {note.text || "removida"}
                      </p>
                    ))}
                </li>
              ))}
              <li className={transitions.length ? "" : "is-current"}>
                <p className="ls-history-meta">
                  <time>{dateLabel(str(i.date || i.at))}</time>
                  <span>Indicação enviada pelo professor</span>
                </p>
                <p className="ls-history-author">
                  {str(i.author) || "Autoria não registrada"}
                </p>
                <p className="lk-decision-line">{requested}</p>
              </li>
            </ol>
          </Fold>
        </aside>
      </div>
    </div>
  );
}
