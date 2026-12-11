"use client";
/**
 * C-11 · Núcleo Singular no padrão leve (10/12/2026), irmã da C-07 à C-10:
 * painel com a logo, quatro números, gráficos, busca com "Ajustes", agenda de
 * revisões (acompanhamentos agrupados pela próxima revisão, nada encerra por
 * prazo) e o acompanhamento aberto em modo de leitura. Estilos em
 * `sg-coordenacao-singular.css` (sobre a base `.cr-page`).
 * Suporte pedagógico individualizado por Jornada, aberto por leitura e
 * encaminhamento humanos. Não é modalidade, diagnóstico nem classificação.
 *
 * Fonte: `state.professor.singular[jornada]` e o pedido de apoio vinculado.
 * A tela separa o que é compartilhado com o professor (P-03 e P-06) do que é
 * restrito à Coordenação. A decisão usa o formulário existente `singular:`
 * (mesmas regras), com os rótulos da C-11: manter, ajustar, encerrar, reabrir.
 */
import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { people, personById, journeyLabel } from "@/data/catalog";
import { singularLevels } from "@/data/singular";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { hrefFor } from "@/domain/navigation";
import {
  assertVersion,
  str,
  stamp,
  today,
  uid,
  versions,
} from "@/domain/records";
import {
  isTestRecord,
  currentTeacher,
  definitiveChanges,
} from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import { exceptionsOf } from "@/domain/levelings";
import {
  STATUS_ORDER,
  decisionOf,
  levelInfo,
  orientationsSent,
  planLines,
  records,
  singularStatus,
  teacherReturns,
} from "@/domain/singular";
import type { Person, Singular } from "@/domain/models";
import {
  EXCERPT_FIELDS,
  MSG as COUNCIL_MSG,
  closeCouncil,
  contributeCouncil,
  contributionVersions,
  councilExcerpt,
  councilsOf,
  openCouncil,
  reviseContribution,
  type Council,
} from "@/domain/singular-council";
import {
  SINGULAR_NATURE,
  levelThreeTrack,
  singularLessons,
} from "@/domain/singular-level3";
import { openLinked, orientSingular, type Purpose } from "@/domain/support";
import { actOf, natureLine, singularDecisionAct } from "@/domain/act-nature";
import {
  ENCERRAR,
  NO_EMISSION_NOTE,
  singularEmission,
  singularOrientationText,
} from "@/domain/singular-emission";
import {
  PurposeChoice,
  PURPOSE_REQUIRED,
} from "@/components/molecules/purpose-choice";
import { RecordForm } from "@/components/organisms/record-form";
import { Modal } from "@/components/organisms/modal";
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
  situation: "Todas",
  responsible: "Todos",
  teacher: "Todos",
  instrument: "Todas",
  nucleus: "Todos",
  period: "Todos",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
/** Cor e ícone de cada situação do acompanhamento. */
const LOOK: Record<string, { tone: Tone; icon: string }> = {
  "Revisão pendente": { tone: "coral", icon: "event_busy" },
  "Em acompanhamento": { tone: "blue", icon: "volunteer_activism" },
  "Reaberto · em acompanhamento": { tone: "yellow", icon: "replay" },
  Encerrado: { tone: "neutral", icon: "inventory_2" },
  "Sem acompanhamento": { tone: "neutral", icon: "remove" },
};
const lookOf = (s: string) =>
  LOOK[s] || { tone: "neutral" as Tone, icon: "help" };
const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const SHORT = MONTHS.map((m) => m.slice(0, 3));
/** Grupo da agenda: revisão vencida, mês da próxima revisão ou encerrado. */
function agendaOf(s: Singular): { key: string; label: string; rank: number } {
  const st = singularStatus(s);
  const r = str(s.review);
  if (st === "Encerrado")
    return { key: "closed", label: "Encerrados", rank: 99999 };
  if (st === "Revisão pendente")
    return { key: "late", label: "Revisão vencida", rank: 0 };
  if (!r) return { key: "none", label: "Sem revisão prevista", rank: 99998 };
  return {
    key: r.slice(0, 7),
    label: `Revisões de ${MONTHS[Number(r.slice(5, 7)) - 1]} de ${r.slice(0, 4)}`,
    rank: Number(r.slice(0, 4)) * 12 + Number(r.slice(5, 7)),
  };
}
const month = (d: string) =>
  d ? d.slice(5, 7) + "/" + d.slice(0, 4) : "Sem revisão";

export function SingularView({
  personId,
  selected,
}: {
  personId: string;
  selected: boolean;
}) {
  const { state } = usePortal();
  const q = useSearchParams();
  const router = useRouter();
  const { direction } = useActingAuthor();
  const draft = useDraft("c11-singular", initial);
  const v = { ...initial, ...draft.value };
  const tests = q.get("registros") === "teste";
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const all = records(state)
    .map(([pid, s]) => ({ p: personById(pid), s }))
    .filter(
      (r): r is { p: Person; s: Singular } =>
        !!r.p && (tests || !isTestRecord(r.p)),
    );
  const query = searchText(v.query);
  const filtered = all.filter(
    ({ p, s }) =>
      searchText(
        [p.name, p.instrument, currentTeacher(state, p), s.responsible].join(
          " ",
        ),
      ).includes(query) &&
      (v.responsible === "Todos" || str(s.responsible) === v.responsible) &&
      (v.teacher === "Todos" || currentTeacher(state, p) === v.teacher) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.nucleus === "Todos" || nucleusOf(p) === v.nucleus) &&
      (v.period === "Todos" || month(str(s.review)) === v.period),
  );
  const rows = filtered
    .filter(
      ({ s }) => v.situation === "Todas" || singularStatus(s) === v.situation,
    )
    .sort(
      (a, b) =>
        agendaOf(a.s).rank - agendaOf(b.s).rank ||
        str(a.s.review).localeCompare(str(b.s.review)) ||
        a.p.name.localeCompare(b.p.name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const current = selected ? personById(personId) : undefined;
  const count = (f: (s: string) => boolean) =>
    all.filter(({ s }) => f(singularStatus(s))).length;
  const candidates = people.filter(
    (p) => !p.other && (tests || !isTestRecord(p)),
  );
  const keep: Record<string, string> = tests ? { registros: "teste" } : {};
  const active = count((s) => s !== "Encerrado");
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Em acompanhamento",
      value: count(
        (s) => s.startsWith("Em acompanhamento") || s.startsWith("Reaberto"),
      ),
      note: "Com revisão em dia",
      icon: "volunteer_activism",
      tone: "blue",
    },
    {
      label: "Com revisão pendente",
      value: count((s) => s === "Revisão pendente"),
      note: "Data de revisão já passou",
      icon: "event_busy",
      tone: "coral",
    },
    {
      label: "Reabertos",
      value: count((s) => s.startsWith("Reaberto")),
      note: "Voltaram ao acompanhamento",
      icon: "replay",
      tone: "yellow",
    },
    {
      label: "Encerrados",
      value: count((s) => s === "Encerrado"),
      note: "Histórico preservado",
      icon: "inventory_2",
      tone: "green",
    },
  ];
  const steps: StageStep[] = STATUS_ORDER.map((st) => ({
    key: st,
    label: st,
    value: count((x) => x === st),
    tone: lookOf(st).tone,
    icon: lookOf(st).icon,
  }));
  const nuclei = uniq(all.map(({ p }) => p.nucleus));
  const byNucleus = nuclei
    .map((n, i) => ({
      key: n,
      label: n,
      value: all.filter(({ p }) => p.nucleus === n).length,
      tone: (["blue", "coral", "yellow", "green", "neutral"] as Tone[])[i % 5],
    }))
    .sort((a, b) => b.value - a.value);
  // Agenda: a página atual agrupada pela próxima revisão, na ordem do tempo.
  const groups = new Map<
    string,
    { label: string; rank: number; items: typeof slice.rows }
  >();
  for (const r of slice.rows) {
    const g = agendaOf(r.s);
    if (!groups.has(g.key))
      groups.set(g.key, { label: g.label, rank: g.rank, items: [] });
    groups.get(g.key)!.items.push(r);
  }
  const agenda = [...groups.entries()].sort((a, b) => a[1].rank - b[1].rank);
  const idx = current ? rows.findIndex((r) => r.p.id === current.id) : -1;
  const registerPicker = (
    <label className="sg-new">
      <span className="sg-new-icon" aria-hidden>
        <Icon name="add_circle" size={20} />
      </span>
      <span className="sg-new-text">
        <strong>Registrar acompanhamento</strong>
        <small>Somente após leitura pedagógica e triagem humana</small>
      </span>
      <select
        aria-label="Registrar acompanhamento para a Jornada"
        value=""
        onChange={(e) => {
          const t = candidates.find((p) => p.id === e.target.value);
          if (t)
            router.push(
              hrefFor("C-11", {
                j: t.id,
                acting: direction ? "direcao" : undefined,
              }),
            );
        }}
      >
        <option value="">Selecionar Jornada</option>
        {candidates.map((p) => (
          <option key={p.id} value={p.id}>
            {journeyLabel(p)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="lr-page lk-page ct-page ca-page cr-page sg-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Núcleo Singular"
        lead="Organize suportes pedagógicos com continuidade, responsabilidade e revisão."
      >
        <p className="dv-hero-period">
          <Icon name="volunteer_activism" size={16} />
          <span>
            {plural(all.length, "acompanhamento", "acompanhamentos")} ·{" "}
            {plural(active, "ativo", "ativos")}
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
        <SingularDetail
          key={current.id}
          p={current}
          nav={
            <ReaderNav
              keep={keep}
              prev={idx > 0 ? rows[idx - 1].p : undefined}
              next={idx >= 0 ? rows[idx + 1]?.p : undefined}
            />
          }
        />
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis sg-kpis"
            aria-label="Situação dos suportes"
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

          <p className="cr-note sg-principle">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="info" size={18} />
            </span>
            <span>
              <strong>Princípio institucional:</strong> o Núcleo Singular atua
              de forma transversal, fortalecendo a permanência do aluno em sua
              Jornada e núcleo de origem. Não é modalidade, diagnóstico nem
              classificação; a entrada depende de leitura pedagógica e
              encaminhamento humano.
            </span>
          </p>

          {all.length > 0 && (
            <section className="dv-section" aria-labelledby="sg-charts">
              <SectionHead
                id="sg-charts"
                icon="insights"
                tone="blue"
                title="Como estão os acompanhamentos"
              />
              <div className="ch-panels sg-panels">
                <ChartCard
                  id="sg-ch-status"
                  tone="blue"
                  title="Acompanhamentos por situação"
                  sub={plural(all.length, "acompanhamento", "acompanhamentos")}
                >
                  <StageBars
                    caption="Acompanhamentos por situação"
                    steps={steps}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="sg-ch-nucleus"
                  tone="yellow"
                  title="Por núcleo de origem"
                  sub="O aluno segue no seu núcleo"
                >
                  <DonutChart
                    caption="Acompanhamentos por núcleo de origem"
                    data={byNucleus}
                    centerLabel={all.length === 1 ? "Jornada" : "Jornadas"}
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section sg-queue"
            aria-labelledby="lg-queue-title"
          >
            <SectionHead
              id="lg-queue-title"
              icon="event_note"
              tone="coral"
              title="Agenda de revisões"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
              aria-label="Filtros do Núcleo Singular"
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
              <AdjustPills id="lg-adjust">
                <Pill
                  label="Situação"
                  value={v.situation}
                  options={["Todas", ...STATUS_ORDER]}
                  onChange={(x) => set({ situation: x })}
                />
                <Pill
                  label="Próxima revisão"
                  value={v.period}
                  options={[
                    "Todos",
                    ...uniq(all.map(({ s }) => month(str(s.review)))).sort(),
                  ]}
                  onChange={(x) => set({ period: x })}
                />
                <Pill
                  label="Responsável"
                  value={v.responsible}
                  options={[
                    "Todos",
                    ...uniq(all.map(({ s }) => str(s.responsible))).sort(),
                  ]}
                  onChange={(x) => set({ responsible: x })}
                />
                <Pill
                  label="Professor"
                  value={v.teacher}
                  options={[
                    "Todos",
                    ...uniq(
                      all.map(({ p }) => currentTeacher(state, p)),
                    ).sort(),
                  ]}
                  onChange={(x) => set({ teacher: x })}
                />
                <Pill
                  label="Modalidade"
                  value={v.instrument}
                  options={[
                    "Todas",
                    ...uniq(all.map(({ p }) => p.instrument)).sort(),
                  ]}
                  onChange={(x) => set({ instrument: x })}
                />
                <Pill
                  label="Núcleo"
                  value={v.nucleus}
                  options={[
                    "Todos",
                    ...uniq(all.map(({ p }) => nucleusOf(p))).sort(),
                  ]}
                  onChange={(x) => set({ nucleus: x })}
                />
              </AdjustPills>
            </div>
            {registerPicker}

            {slice.total ? (
              <div className="sg-agenda">
                {agenda.map(([key, g]) => (
                  <section
                    key={key}
                    className={`sg-group is-${key === "late" ? "late" : key === "closed" ? "closed" : key === "none" ? "none" : "month"}`}
                    aria-labelledby={"sg-group-" + key}
                  >
                    <h3 className="sg-group-head" id={"sg-group-" + key}>
                      <span>{g.label}</span>
                      <span className="sg-group-count">{g.items.length}</span>
                    </h3>
                    <div className="sg-items">
                      {g.items.map(({ p, s }) => {
                        const st = singularStatus(s);
                        const lk = lookOf(st);
                        const r = s.active ? str(s.review) : "";
                        return (
                          <article
                            key={p.id}
                            className={`lr-row lk-queue-row lg-queue-row sg-item tone-${lk.tone}`}
                            data-journey={p.id}
                          >
                            <span className="sg-date" aria-hidden>
                              {r ? (
                                <>
                                  <strong>{r.slice(8, 10)}</strong>
                                  <small>
                                    {SHORT[Number(r.slice(5, 7)) - 1]}
                                  </small>
                                </>
                              ) : (
                                <Icon name={lk.icon} size={22} />
                              )}
                            </span>
                            <div className="sg-item-main">
                              <p className="sg-item-top">
                                <span className={`sg-pill tone-${lk.tone}`}>
                                  <Icon name={lk.icon} size={14} />
                                  <span>{st}</span>
                                </span>
                                {r && (
                                  <span className="sg-item-when">
                                    Revisão {dateLabel(r)}
                                  </span>
                                )}
                              </p>
                              <h4>{p.name}</h4>
                              <p className="sg-item-sub">
                                {p.instrument} · {p.nucleus}
                              </p>
                            </div>
                            <dl className="sg-item-dl">
                              <div>
                                <dt>Professor</dt>
                                <dd>{currentTeacher(state, p)}</dd>
                              </div>
                              <div>
                                <dt>Intensidade</dt>
                                <dd>{str(s.level) || "Não registrada"}</dd>
                              </div>
                              <div>
                                <dt>Responsável</dt>
                                <dd>
                                  {str(s.responsible) || "Não registrado"}
                                </dd>
                              </div>
                            </dl>
                            <PortalLink
                              screen="C-11"
                              params={{ j: p.id, ...keep }}
                              className="sg-open"
                            >
                              <span className="visually-hidden">
                                Abrir acompanhamento de {p.name}
                              </span>
                              <Icon name="chevron_right" size={22} />
                            </PortalLink>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className="lr-card cr-empty">
                <span className="cr-placeholder-icon" aria-hidden>
                  <Icon name="volunteer_activism" size={26} />
                </span>
                <h3>
                  {all.length
                    ? "Nenhum acompanhamento nesta seleção"
                    : "Nenhum acompanhamento registrado"}
                </h3>
                <p>
                  {all.length
                    ? "Confira a busca ou limpe os ajustes."
                    : "Registre um acompanhamento para uma Jornada depois da triagem humana."}
                </p>
              </div>
            )}
            <Pages
              {...slice}
              label="acompanhamentos"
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
  prev?: Person;
  next?: Person;
}) {
  return (
    <nav className="cr-reader-nav" aria-label="Navegação entre acompanhamentos">
      <PortalLink screen="C-11" params={keep} className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar à agenda
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-11"
            params={{ j: prev.id, ...keep }}
            className="cr-nav-step"
            title={"Acompanhamento anterior: " + prev.name}
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-11"
            params={{ j: next.id, ...keep }}
            className="cr-nav-step"
            title={"Próximo acompanhamento: " + next.name}
          >
            <span className="cr-nav-text">Próximo</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
  );
}

function Block({
  title,
  icon,
  badge,
  tone = "",
  children,
  id,
}: {
  title: string;
  icon: string;
  badge?: ReactNode;
  tone?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <section
      className={`lr-card lg-block sg-block ${tone}`}
      aria-labelledby={id}
      data-block={id}
    >
      <div className="cr-card-head sg-block-head">
        <span className="cr-card-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <h3 id={id}>{title}</h3>
        {badge}
      </div>
      {children}
    </section>
  );
}

function SingularDetail({ p, nav }: { p: Person; nav: ReactNode }) {
  const { state } = usePortal();
  const s = state.professor.singular[p.id];
  const status = singularStatus(s);
  const level = levelInfo(str(s?.level));
  const plan = planLines(s);
  // B2.7: devolutivas de todos os pedidos vinculados ao acompanhamento
  // (identificadores das versões), cada uma com o seu próprio pedido.
  const returns = teacherReturns(state, s);
  const sent = orientationsSent(state, s);
  const changes = definitiveChanges(state, p.id);
  const na = exceptionsOf(state, p).length;
  const lk = lookOf(status);
  // O formulário fica num modal sempre montado; fecha quando a decisão grava
  // uma nova versão (o acompanhamento muda).
  const stamped = String(s?.version || 0) + String(s?.active);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const deciding = openedAt === stamped;
  const shared = (
    <span className="lg-vis is-shared">
      <Icon name="visibility" size={14} /> Compartilhado com o professor
    </span>
  );
  const restricted = (
    <span className="lg-vis is-restricted">
      <Icon name="lock" size={14} /> Restrito à Coordenação
    </span>
  );
  return (
    <div
      className="cr-reader sg-reader"
      aria-label={"Acompanhamento de " + p.name}
    >
      {nav}
      <section className={`lr-card ca-sheet cr-sheet sg-sheet tone-${lk.tone}`}>
        <div className="ca-sheet-head">
          <span
            className="lr-avatar lr-avatar--lg ca-sheet-avatar cr-avatar"
            aria-hidden
          >
            {initials(p.name)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">
              Acompanhamento pedagógico
              {s ? " · versão " + String(s.version || 1) : ""}
            </p>
            <h2 className="lr-profile-name">{p.name}</h2>
            <p className="ca-sheet-sub">
              Núcleo de origem: {p.nucleus} · Modalidade: {p.instrument}
            </p>
            <p className="ca-row-chips">
              <span className={`sg-pill tone-${lk.tone}`}>
                <Icon name={lk.icon} size={14} />
                <span>{status}</span>
              </span>
            </p>
          </div>
        </div>
        <dl className="ca-quick cr-quick">
          <div className="tone-blue">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="person" size={18} />
            </span>
            <dt>Professor titular</dt>
            <dd>{currentTeacher(state, p)}</dd>
          </div>
          <div className="tone-yellow">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="support_agent" size={18} />
            </span>
            <dt>Responsável pelo suporte</dt>
            <dd>{str(s?.responsible) || "Não definido"}</dd>
          </div>
          <div className="tone-green">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="event" size={18} />
            </span>
            <dt>Data de abertura</dt>
            <dd>{s?.since ? dateLabel(str(s.since)) : "Sem abertura"}</dd>
          </div>
          <div className="tone-coral">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="event_repeat" size={18} />
            </span>
            <dt>Próxima revisão</dt>
            <dd>
              {s?.active && str(s.review)
                ? dateLabel(str(s.review))
                : "Sem revisão prevista"}
            </dd>
          </div>
        </dl>
      </section>
      <p className="cr-note">
        <span className="cr-note-icon" aria-hidden>
          <Icon name="link" size={18} />
        </span>
        <span>
          Jornada {journeyLabel(p)}. O acompanhamento pertence a esta Jornada;
          outras Jornadas da mesma pessoa têm registros próprios.
        </span>
      </p>

      <div className="cr-reader-grid">
        <div className="cr-reader-main">
          {!s && (
            <p className="lr-empty">
              Nenhum acompanhamento Singular registrado nesta Jornada. Registre
              somente após leitura pedagógica e encaminhamento humano.
            </p>
          )}
          {na > 0 && (
            <p className="lr-note lg-na">
              <Icon name="rule" size={16} />
              Esta Jornada tem {na} {na === 1 ? "exceção" : "exceções"} Não
              aplicável no nivelamento (C-08). Isso não abre nem altera
              acompanhamento Singular.
            </p>
          )}

          {s && (
            <>
              <Block
                id="lg-restricted"
                title="Barreira observada e registros internos"
                icon="lock"
                badge={restricted}
                tone="is-restricted"
              >
                <div className="lg-pairs">
                  <div>
                    <p className="ln-box-label">Barreira observada</p>
                    <p>{str(s.barrier) || "Não registrada nesta versão."}</p>
                  </div>
                  <div>
                    <p className="ln-box-label">Síntese da última decisão</p>
                    <p>{str(s.note) || "Não registrada."}</p>
                  </div>
                  <div>
                    <p className="ln-box-label">Decisão conjunta</p>
                    <p>{str(s.jointDecision) || "Não registrada."}</p>
                  </div>
                  <div>
                    <p className="ln-box-label">Comunicação à família</p>
                    <p>{str(s.familyCommunication) || "Não registrada."}</p>
                  </div>
                </div>
                <p className="lx-meta">
                  Linguagem descritiva e pedagógica, sem diagnóstico ou termo
                  clínico. Estes registros não aparecem nas telas do professor.
                </p>
              </Block>

              <Block
                id="lg-plan"
                title="Plano de suporte e orientação ao professor"
                icon="assignment_turned_in"
                badge={shared}
              >
                <div className="lg-pairs">
                  <div>
                    <p className="ln-box-label">Objetivo do suporte (foco)</p>
                    <p>{str(s.focus) || "Não registrado."}</p>
                  </div>
                  <div>
                    <p className="ln-box-label">Intensidade do suporte</p>
                    <p>{str(s.level) || "Não registrada."}</p>
                    {level && <p className="lx-meta">{level.description}</p>}
                  </div>
                  <div>
                    <p className="ln-box-label">Professor especializado</p>
                    <p>{str(s.specialist) || "Não registrado."}</p>
                  </div>
                </div>
                <p className="ln-box-label">Estratégias para a aula</p>
                {plan.length ? (
                  <ul className="lg-strategies">
                    {plan.map((line, i) => (
                      <li key={i}>
                        <Icon name="check_circle" size={16} />
                        {line}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="lr-empty-inline">
                    Sem estratégias registradas.
                  </p>
                )}
                <p className="lx-meta">
                  O professor vê na P-03 o foco, a intensidade, o especialista,
                  as estratégias, o responsável e a revisão; a conversa segue na
                  P-06. Estratégia planejada não é estratégia aplicada.
                </p>
              </Block>

              <Block
                id="lg-application"
                title="Aplicação e retornos do professor"
                icon="co_present"
              >
                {returns.length ? (
                  <ol className="lg-returns">
                    {[...returns].reverse().map((r, i) => (
                      <li key={i}>
                        <p>
                          <strong>
                            {/* B2.7 · seção 8: resposta, complemento e atualização (B2.6). */}
                            {actOf(r.support, r).act}
                            {str(r.outcome) ? " · " + str(r.outcome) : ""}
                          </strong>{" "}
                          · {str(r.author)} · {dateLabel(str(r.at))}
                          {r.support.id !== s.supportId
                            ? " · pedido vinculado anterior"
                            : ""}
                        </p>
                        <p>{str(r.text)}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="lr-empty-inline">
                    Nenhum retorno do professor sobre a aplicação ainda.{" "}
                    {sent.length}{" "}
                    {sent.length === 1
                      ? "orientação enviada"
                      : "orientações enviadas"}
                    .
                  </p>
                )}
                {s.supportId && (
                  <PortalLink
                    screen="C-03"
                    params={{ j: p.id, s: str(s.supportId) }}
                    className="lr-link"
                  >
                    Conversa com o professor (C-03){" "}
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                )}
              </Block>

              <Block
                id="lg-continuity"
                title="Continuidade da Jornada"
                icon="published_with_changes"
              >
                <p>
                  Professor titular atual:{" "}
                  <strong>{currentTeacher(state, p)}</strong>.
                  {changes.length
                    ? ` ${changes.length} ${changes.length === 1 ? "troca definitiva registrada" : "trocas definitivas registradas"} em Trocas e substituições; o plano e o histórico continuam nesta Jornada, e as orientações compartilhadas seguem com o titular atual.`
                    : " Sem troca definitiva registrada."}
                </p>
                <p className="li-links">
                  <PortalLink
                    screen="C-05"
                    params={{ j: p.id }}
                    className="lr-link"
                  >
                    Ver a Jornada completa <Icon name="north_east" size={16} />
                  </PortalLink>
                  <PortalLink
                    screen="C-14"
                    params={{ j: p.id }}
                    className="lr-link"
                  >
                    Ver trocas e substituições{" "}
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </p>
              </Block>

              <LevelThreeBlock p={p} />
              <CouncilBlock p={p} />
            </>
          )}
        </div>

        <aside
          className="cr-reader-side"
          aria-label="Revisão, decisão e histórico"
        >
          <section
            className="lr-card cr-decision lg-decision"
            id="lg-decision"
            aria-labelledby="lg-decision-title"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon tone-blue" aria-hidden>
                <Icon name="gavel" size={20} />
              </span>
              <h2 id="lg-decision-title">
                {s ? "Revisão do plano e decisão" : "Registrar acompanhamento"}
              </h2>
            </div>
            <p className="lk-note">
              A Coordenação ou a Direção podem manter, ajustar, encerrar ou
              reabrir. Nada encerra por prazo; o histórico é preservado.
            </p>
            {s && (
              <dl className="sg-decision-facts">
                <div>
                  <dt>Situação</dt>
                  <dd>
                    <span className={`sg-pill tone-${lk.tone}`}>
                      <Icon name={lk.icon} size={14} />
                      <span>{status}</span>
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>Última decisão</dt>
                  <dd>{decisionOf(s)}</dd>
                </div>
                <div>
                  <dt>Próxima revisão</dt>
                  <dd>
                    {s.active && str(s.review)
                      ? dateLabel(str(s.review))
                      : "Sem revisão prevista"}
                  </dd>
                </div>
              </dl>
            )}
            <button
              type="button"
              className="tv-btn tv-btn-primary sg-decide"
              onClick={() => setOpenedAt(stamped)}
            >
              <Icon name={s ? "rate_review" : "add_circle"} size={18} />
              {s ? "Revisar plano e decidir" : "Registrar acompanhamento"}
            </button>
          </section>
          <Modal
            open={deciding}
            onClose={() => setOpenedAt(null)}
            icon={s ? "rate_review" : "add_circle"}
            eyebrow={p.name}
            title={
              s ? "Revisão do plano e decisão" : "Registrar acompanhamento"
            }
            lead="Manter, ajustar, encerrar ou reabrir. Nada encerra por prazo; o histórico é preservado."
            closeLabel="Fechar revisão do plano"
            className="sg-modal"
          >
            <SingularForm personId={p.id} />
          </Modal>

          <Fold
            id="lg-history-title"
            title="Histórico e versões"
            icon="history"
            count={versions(s).length}
            tone="green"
          >
            {s ? (
              <ol className="ls-history lk-history">
                {versions(s).map((ver, i) => (
                  <li
                    key={i}
                    className={i === 0 ? "is-current" : ""}
                    data-version={str(ver.version)}
                  >
                    <p className="ls-history-meta">
                      <time>{dateLabel(str(ver.at) || str(ver.since))}</time>
                      <span>
                        Versão {str(ver.version)} · {decisionOf(ver)}
                      </span>
                    </p>
                    <p className="ls-history-author">
                      {str(ver.author) || "Autoria não registrada"}
                      {/* B2.7: origem só quando registrada na versão. */}
                      {singularDecisionAct(ver).origin
                        ? " · Origem: " + singularDecisionAct(ver).origin
                        : ""}{" "}
                      · {ver.active ? "Em acompanhamento" : "Encerrado"}
                      {str(ver.from) && str(ver.to)
                        ? ` (${str(ver.from)} → ${str(ver.to)})`
                        : ""}
                    </p>
                    <p className="lk-decision-line">
                      {str(ver.level) || "Intensidade não registrada"} ·{" "}
                      {str(ver.responsible)} · revisão{" "}
                      {str(ver.review)
                        ? dateLabel(str(ver.review))
                        : "não prevista"}
                    </p>
                    {/* B2.7 · natureza e competência (Governança v1.1, §14). */}
                    <p className="ls-history-nature">
                      {natureLine(singularDecisionAct(ver))}
                    </p>
                    {str(ver.note) && (
                      <p className="lk-decision-line">
                        Síntese (restrita): {str(ver.note)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="lr-empty-inline">Sem versões.</p>
            )}
          </Fold>

          <section className="lr-card lg-rules">
            <p className="lk-kicker">
              <Icon name="verified" size={16} /> Regras do Núcleo
            </p>
            <ul>
              {singularLevels.map((l) => (
                <li key={l.label}>{l.label}</li>
              ))}
              <li>Sem filtros clínicos nem diagnósticos automáticos.</li>
              <li>Histórico e versões preservados.</li>
            </ul>
            <p className="lx-meta">
              <Icon name="lock" size={14} /> Os registros restritos dependem, em
              produção, de autorização no servidor.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

/**
 * VT-11 · Efeitos do Nível 3 (CT-10, CT-09): a C-11 acompanha o caso depois
 * da troca pela C-14. Só leitura; sem tela nova e sem vínculo do
 * especializado (VC-07 retirado). Depois da troca, um só titular.
 */
function LevelThreeBlock({ p }: { p: Person }) {
  const { state } = usePortal();
  const track = levelThreeTrack(state, p);
  const lessons = singularLessons(state, p.id);
  if (!track && !lessons.length) return null;
  const steps = track
    ? [
        {
          label: "Nível 3 registrado na C-11",
          detail:
            dateLabel(track.levelAt) +
            ". O registro do nível não troca o titular.",
          done: true,
        },
        {
          label: "Troca efetiva pela C-14",
          detail: track.swap
            ? `${track.swap.from} → ${track.swap.teacher}, desde ${dateLabel(track.swap.start)}.`
            : track.scheduled
              ? `Programada: ${track.scheduled.teacher} a partir de ${dateLabel(track.scheduled.start)}.`
              : "Ainda não registrada. A troca só ocorre pelo ato da Coordenação na C-14.",
          done: !!track.swap,
        },
        {
          label: "Novo titular registra na P-04",
          detail: track.newTitularRecords.length
            ? `${track.newTitularRecords.length} ${track.newTitularRecords.length === 1 ? "registro" : "registros"} com a natureza "${SINGULAR_NATURE}".`
            : "Sem registro do novo titular até agora.",
          done: track.newTitularRecords.length > 0,
        },
        {
          label: "A C-11 acompanha o caso",
          detail: track.active
            ? "Acompanhamento em andamento nesta tela."
            : "Acompanhamento encerrado; histórico preservado.",
          done: track.active,
        },
      ]
    : [];
  return (
    <Block
      id="lg-level3"
      title={
        track
          ? "Nível 3 · troca pela C-14 e acompanhamento"
          : "Registros de Atendimento Singular"
      }
      icon="swap_horiz"
    >
      {track && (
        <>
          <ol className="lg-track" aria-label="Sequência do Nível 3">
            {steps.map((st) => (
              <li key={st.label} className={st.done ? "is-done" : "is-pending"}>
                <Icon
                  name={st.done ? "check_circle" : "radio_button_unchecked"}
                  size={18}
                />
                <div>
                  <p className="lg-track-label">
                    {st.label}
                    <span className="visually-hidden">
                      {st.done ? " · concluído" : " · pendente"}
                    </span>
                  </p>
                  <p className="lx-meta">{st.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <p>
            Professor titular atual: <strong>{track.titular}</strong>.
            {track.swap
              ? " Depois da troca há um só titular; os registros do titular anterior continuam com a autoria original."
              : ""}
          </p>
        </>
      )}
      <p className="ln-box-label">
        Registros da P-04 com a natureza &quot;{SINGULAR_NATURE}&quot;
      </p>
      {lessons.length ? (
        <ol className="lg-returns">
          {lessons.map((r) => (
            <li key={r.id}>
              <p>
                <strong>
                  {SINGULAR_NATURE}
                  {r.supportLevel ? " · " + r.supportLevel : ""}
                </strong>{" "}
                · {r.author} · {dateLabel(r.date)}
                {r.presence ? " · " + r.presence : ""}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="lr-empty-inline">
          Nenhum registro com essa natureza na P-04 até agora.
        </p>
      )}
      {track && !track.swap && (
        <p className="li-links">
          <PortalLink screen="C-14" params={{ j: p.id }} className="lr-link">
            Registrar a troca na C-14 <Icon name="north_east" size={16} />
          </PortalLink>
        </p>
      )}
    </Block>
  );
}

/**
 * VT-11 · Conselho Pedagógico Singular (CT-20): abrir, contribuir, síntese,
 * encaminhamentos e encerrar. A Direção acompanha (leitura). Sem reabertura
 * na V1.0 (CT20-R). O Conselho não altera acompanhamento, Jornada nem
 * titularidade; o recorte não inclui C1 por padrão nem C2.
 */
function CouncilBlock({ p }: { p: Person }) {
  const { state } = usePortal();
  const { author, direction } = useActingAuthor();
  const origin = direction ? "direcao" : "coordenacao";
  const councils = councilsOf(state, p.id);
  return (
    <Block
      id="lg-council"
      title="Conselho Pedagógico Singular"
      icon="groups"
      badge={
        <span className="lg-vis is-shared">
          <Icon name="visibility" size={14} /> Só o recorte disponibilizado
        </span>
      }
    >
      <p className="lx-meta">
        Discussão colaborativa entre coordenadores, com autoria e histórico.
        Contribuições e encaminhamentos não são decisão oficial: a decisão segue
        pela revisão do plano nesta tela ou pela troca na C-14. Encerrar a
        discussão não encerra o acompanhamento nem altera a Jornada, o professor
        ou a titularidade.
      </p>
      {councils.length ? (
        <ol className="lg-councils">
          {councils.map((c) => (
            <CouncilItem
              key={c.id}
              c={c}
              author={author}
              origin={origin}
              direction={direction}
            />
          ))}
        </ol>
      ) : (
        <p className="lr-empty-inline">
          Nenhuma discussão no Conselho para este acompanhamento.
        </p>
      )}
      {direction ? (
        <p className="lr-note">
          <Icon name="visibility" size={16} />A Direção acompanha o Conselho.
          Abrir, contribuir e encerrar cabem à Coordenação.
        </p>
      ) : (
        <details className="lg-council-new">
          <summary>
            <Icon name="add_comment" size={18} />
            <strong>Abrir discussão no Conselho</strong>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          <p className="lx-meta">
            Quem abre é o coordenador responsável pela Jornada e passa a
            responder pela discussão. Disponibilize só o necessário: os
            registros internos da Coordenação e as informações restritas não
            entram no recorte.
          </p>
          <RecordForm
            id={"council-open:" + p.id}
            submit="Conferir abertura"
            reviewTitle="Conferir abertura da discussão"
            fields={[
              {
                name: "purpose",
                label: "Finalidade da discussão",
                required: true,
              },
              {
                name: "excerpt",
                label: "Recorte pedagógico disponibilizado",
                options: EXCERPT_FIELDS.map((f) => f.label),
                display: "checks",
                help: "Os campos vêm da versão vigente do acompanhamento, por referência.",
              },
            ]}
            onSave={(s, v) =>
              openCouncil(
                s,
                p.id,
                { purpose: v.purpose, excerpt: v.excerpt },
                author,
                origin,
              )
            }
          />
        </details>
      )}
      <p className="lx-meta">
        <Icon name="lock" size={14} /> Participantes sem o núcleo da Jornada
        veem só o recorte disponibilizado e as contribuições; a participação não
        dá acesso a outras telas nem registros da Jornada. Em produção, o
        servidor aplica o recorte, os participantes autorizados e os
        impedimentos.
      </p>
    </Block>
  );
}

function CouncilItem({
  c,
  author,
  origin,
  direction,
}: {
  c: Council;
  author: string;
  origin: "coordenacao" | "direcao";
  direction: boolean;
}) {
  const { state } = usePortal();
  const excerpt = councilExcerpt(state, c);
  const open = c.state === "Em discussão";
  const mine = c.contributions.filter((x) => x.author === author);
  const mineLabel = (i: number) =>
    "Contribuição " +
    (c.contributions.indexOf(mine[i]) + 1) +
    " · " +
    dateLabel(mine[i].at);
  return (
    <li className="lg-council" data-council={c.id}>
      <div className="lg-council-head">
        <span className={`lr-tag tone-${open ? "primary" : "neutral"}`}>
          {c.state}
        </span>
        <h4>{c.purpose}</h4>
      </div>
      <p className="lx-meta">
        Responsável pela discussão: {c.responsible} · aberta em{" "}
        {dateLabel(c.at)} · recorte da versão {c.singularVersion} do
        acompanhamento
      </p>
      <div className="lg-pairs">
        {excerpt.map((x) => (
          <div key={x.key}>
            <p className="ln-box-label">{x.label}</p>
            <p>{x.value || "Não registrado."}</p>
          </div>
        ))}
      </div>
      <p className="ln-box-label">Contribuições</p>
      {c.contributions.length ? (
        <ol className="ls-history lk-history">
          {c.contributions.map((x, i) => (
            <li key={x.id}>
              <p className="ls-history-meta">
                <time>{dateLabel(x.at)}</time>
                <span>
                  Contribuição {i + 1} · versão {x.version}
                </span>
              </p>
              <p className="ls-history-author">{x.author}</p>
              <p className="lk-decision-line">{x.text}</p>
              {x.version > 1 && (
                <p className="lx-meta">
                  {contributionVersions(x).length - 1}{" "}
                  {contributionVersions(x).length === 2
                    ? "versão anterior preservada"
                    : "versões anteriores preservadas"}
                  .
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="lr-empty-inline">Sem contribuições registradas.</p>
      )}
      {!open && (
        <div className="lg-council-close">
          <p className="ln-box-label">Síntese</p>
          <p>{str(c.synthesis)}</p>
          <p className="ln-box-label">Encaminhamentos</p>
          {c.referrals?.length ? (
            <ul className="lg-strategies">
              {c.referrals.map((r, i) => (
                <li key={i}>
                  <Icon name="arrow_forward" size={16} />
                  {r}
                </li>
              ))}
            </ul>
          ) : (
            <p className="lr-empty-inline">Sem encaminhamentos registrados.</p>
          )}
          <p className="lx-meta">
            Encerrada em {dateLabel(str(c.closedAt))} por {str(c.closedBy)}. O
            histórico fica disponível para consulta autorizada.
          </p>
        </div>
      )}
      {open && !direction && (
        <details className="lg-council-actions">
          <summary>
            <Icon name="forum" size={18} />
            <strong>Contribuir ou encerrar</strong>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          <RecordForm
            key={"c" + c.version}
            id={"council-contribute:" + c.id + ":" + c.version}
            submit="Conferir contribuição"
            reviewTitle="Conferir contribuição ao Conselho"
            fields={[{ name: "text", label: "Contribuição", required: true }]}
            onSave={(s, v) =>
              contributeCouncil(s, c.id, v.text, author, origin)
            }
          />
          {mine.length > 0 && (
            <RecordForm
              key={"r" + c.version}
              id={"council-revise:" + c.id + ":" + c.version}
              submit="Conferir nova versão"
              reviewTitle="Conferir nova versão da contribuição"
              initial={{ which: mineLabel(mine.length - 1) }}
              fields={[
                {
                  name: "which",
                  label: "Contribuição a alterar (sua autoria)",
                  options: mine.map((_, i) => mineLabel(i)),
                },
                {
                  name: "text",
                  label: "Novo texto · a versão anterior é preservada",
                  required: true,
                },
              ]}
              onSave={(s, v) => {
                const i = mine.findIndex((_, n) => mineLabel(n) === v.which);
                if (i < 0) throw Error(COUNCIL_MSG.notAuthor);
                return reviseContribution(
                  s,
                  c.id,
                  mine[i],
                  v.text,
                  author,
                  origin,
                );
              }}
            />
          )}
          {author === c.responsible ? (
            <RecordForm
              key={"e" + c.version}
              id={"council-close:" + c.id + ":" + c.version}
              submit="Conferir encerramento"
              reviewTitle="Conferir síntese e encerramento"
              fields={[
                {
                  name: "synthesis",
                  label: "Síntese objetiva",
                  required: true,
                },
                {
                  name: "referrals",
                  label: "Encaminhamentos · um por linha",
                  help: "Encaminhamento não é decisão oficial: segue o procedimento próprio (revisão do plano na C-11 ou troca na C-14).",
                },
              ]}
              onSave={(s, v) =>
                closeCouncil(
                  s,
                  c,
                  { synthesis: v.synthesis, referrals: v.referrals },
                  author,
                  origin,
                )
              }
            />
          ) : (
            <p className="lr-note">
              <Icon name="lock" size={16} />
              {COUNCIL_MSG.notResponsible} Responsável: {c.responsible}.
            </p>
          )}
        </details>
      )}
    </li>
  );
}

/** Rótulos da C-11 para as decisões existentes (mesmos valores gravados). */
const DECISIONS: Record<string, string> = {
  "Manter acompanhamento": "Atualizar plano",
  "Ajustar plano": "Atualizar plano",
  "Encerrar acompanhamento": "Encerrar acompanhamento",
  "Reabrir acompanhamento": "Ativar acompanhamento",
  "Ativar acompanhamento": "Ativar acompanhamento",
};

/** Valores da decisão na forma da regra de emissão (DN-03). */
const emissionValues = (v: Record<string, string>) => ({
  action: DECISIONS[str(v.action)] || str(v.action),
  focus: v.focus,
  plan: v.plan,
  level: v.level,
  specialist: v.specialist,
});
const emissionOf = (
  old: Parameters<typeof singularEmission>[0],
  v: Record<string, string>,
) => singularEmission(old, emissionValues(v));

/** Formulário existente `singular:` (regras inalteradas; campos aditivos: barreira, decisão, autoria, situação anterior e posterior). */
function SingularForm({ personId }: { personId: string }) {
  const { state } = usePortal();
  const { author, direction } = useActingAuthor();
  const old = state.professor.singular[personId];
  // Histórico do pedido vinculado como exibido nesta tela (conferência, B2.1).
  const shownLength =
    openLinked(state.supports, old?.supportId)?.log.length ?? 0;
  const options = old?.active
    ? ["Manter acompanhamento", "Ajustar plano", "Encerrar acompanhamento"]
    : old
      ? ["Reabrir acompanhamento"]
      : ["Ativar acompanhamento"];
  return (
    <RecordForm
      key={JSON.stringify(old)}
      id={"singular:" + personId + ":" + (old?.version || 0)}
      submit="Conferir decisão"
      reviewTitle="Conferir decisão do acompanhamento"
      initial={{
        action: options[0],
        level: old?.level || "",
        specialist: old?.specialist || "",
        jointDecision: "",
        familyCommunication: "",
        barrier: str(old?.barrier),
        focus: old?.focus || "",
        plan: Array.isArray(old?.plan) ? old.plan.join("\n") : str(old?.plan),
        owner: old?.responsible || "Coordenação Pedagógica",
        review: old?.review || "",
      }}
      fields={[
        { name: "action", label: "Decisão", options },
        {
          name: "barrier",
          label: "Barreira observada · restrito à Coordenação",
          help: "Situação concreta observada em aula, descrita sem diagnóstico, termo clínico ou inferência pessoal.",
        },
        { name: "focus", label: "Foco do acompanhamento · compartilhado" },
        {
          name: "level",
          label: "Nível de suporte",
          options: ["", ...singularLevels.map((l) => l.label)],
          help: "Definido pela necessidade pedagógica observada, em decisão conjunta. Não é um diagnóstico.",
        },
        {
          name: "specialist",
          label: "Professor especializado do Singular",
          type: "text",
          help: "No Nível 3, a condução passa ao novo titular só pela troca na C-14: registrar o nível não troca o titular. Registre sua formação ou experiência na síntese da decisão.",
        },
        {
          name: "jointDecision",
          label: "Decisão conjunta · restrito",
          help: "Registre a participação do professor titular, do especialista e da coordenação nesta ativação ou mudança de nível.",
        },
        {
          name: "familyCommunication",
          label: "Comunicação à família · restrito",
          help: "Na ativação ou mudança de nível, registre data, responsável e síntese da comunicação. O portal não envia essa mensagem.",
        },
        { name: "plan", label: "Estratégias para a aula · compartilhado" },
        { name: "owner", label: "Responsável", type: "text" },
        { name: "review", label: "Próxima revisão", type: "date" },
        {
          name: "note",
          label: "Síntese da decisão · restrito",
          required: true,
        },
      ]}
      // B2.3 · DV-02: a finalidade é exigida só quando a decisão emite a
      // orientação (acompanhamento ativo); encerrar não emite orientação.
      // B2.3 · DN-03 (alternativa B ampliada): a finalidade só existe quando a
      // decisão emite orientação; sem emissão, a C-11 avisa de forma discreta.
      insert={{
        after: "plan",
        render: (v, set) =>
          emissionOf(old, v).emit ? (
            <PurposeChoice
              name={"purpose-c11-" + personId}
              value={v.__finalidade || ""}
              help="Vale para a orientação enviada ao professor no pedido vinculado. Os campos restritos continuam restritos."
              onChange={(x) => set({ __finalidade: x })}
            />
          ) : (DECISIONS[str(v.action)] || str(v.action)) !== ENCERRAR ? (
            <p className="op-after" role="note">
              {NO_EMISSION_NOTE}
            </p>
          ) : null,
      }}
      validate={(v) =>
        emissionOf(old, v).emit && !v.__finalidade ? PURPOSE_REQUIRED : ""
      }
      reviewExtra={(v) =>
        v.__finalidade && emissionOf(old, v).emit ? (
          <div className="topic">
            <h3>Finalidade da orientação</h3>
            <p>
              {v.__finalidade === "reply"
                ? "Requer resposta · resposta à Coordenação"
                : "Informativa"}
            </p>
          </div>
        ) : null
      }
      onSave={(s, raw) => {
        const label = str(raw.action);
        const v: Record<string, string> = {
          ...raw,
          action: DECISIONS[label] || label,
        };
        assertVersion(s.professor.singular[personId], old);
        const active = v.action !== "Encerrar acompanhamento";
        if (
          label === "Manter acompanhamento" &&
          old &&
          (v.focus !== (old.focus || "") ||
            v.plan !==
              (Array.isArray(old.plan) ? old.plan.join("\n") : str(old.plan)) ||
            v.level !== (old.level || "") ||
            v.specialist !== (old.specialist || "") ||
            v.owner !== (old.responsible || ""))
        )
          throw Error(
            "Manter preserva o plano. Para mudar foco, estratégias, nível, especialista ou responsável, escolha Ajustar plano.",
          );
        if (
          active &&
          (!singularLevels.some((l) => l.label === v.level) ||
            !v.specialist?.trim())
        )
          throw Error("Informe o nível de suporte e o professor especialista.");
        if (
          active &&
          (!old?.active || old?.level !== v.level) &&
          (!v.jointDecision?.trim() || !v.familyCommunication?.trim())
        )
          throw Error(
            "Registre a decisão conjunta e a comunicação à família para ativar ou mudar o nível de suporte.",
          );
        if (
          active &&
          (!v.focus?.trim() || !v.plan?.trim() || !v.owner?.trim() || !v.review)
        )
          throw Error("Informe plano, responsável e revisão.");
        let supports = [...s.supports];
        let supportId = old?.supportId;
        // DN-03: o plano sempre ganha nova versão; a orientação só quando há emissão.
        const emission = emissionOf(old, raw);
        if (emission.emit) {
          // Ponto único de gravação (B2.1): efeitos desta tela inalterados.
          const sent = orientSingular(
            { ...s, supports },
            personId,
            {
              supportId,
              focus: v.focus,
              // Texto da orientação: síntese do que mudou e estratégias vigentes.
              plan: singularOrientationText(old, emissionValues(raw), emission),
              review: v.review,
              owner: v.owner,
              at: stamp(),
              author,
              // Origem explícita pelo contexto de atuação (A6.2).
              origin: direction ? "direcao" : "coordenacao",
              newId: uid(),
              purpose:
                raw.__finalidade === "reply" || raw.__finalidade === "info"
                  ? (raw.__finalidade as Purpose)
                  : undefined,
            },
            shownLength,
          );
          supportId = sent.supportId;
          supports = sent.state.supports;
        }
        const from = old
          ? old.active
            ? "Em acompanhamento"
            : "Encerrado"
          : "Sem acompanhamento";
        return {
          ...s,
          supports,
          professor: {
            ...s.professor,
            singular: {
              ...s.professor.singular,
              [personId]: {
                active,
                supportId,
                level: active ? v.level : old?.level,
                specialist: active ? v.specialist : old?.specialist,
                jointDecision: v.jointDecision || old?.jointDecision,
                familyCommunication:
                  v.familyCommunication || old?.familyCommunication,
                barrier: v.barrier || str(old?.barrier),
                focus: active ? v.focus : old?.focus || "",
                plan: active ? v.plan.split("\n") : old?.plan || [],
                responsible: active ? v.owner : old?.responsible || "",
                review: active ? v.review : old?.review || "",
                note: v.note,
                decision: label,
                author,
                // B2.7 · origem institucional explícita (Governança v1.1, §14).
                origin: direction ? "direcao" : "coordenacao",
                from,
                to: active ? "Em acompanhamento" : "Encerrado",
                since: old?.since || today,
                at: stamp(),
                version: Number(old?.version || 0) + 1,
                previous: old || null,
              },
            },
          },
        };
      }}
    />
  );
}
