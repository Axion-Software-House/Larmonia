"use client";
/**
 * C-02 · Central de Acompanhamento no padrão leve (09/12/2026), irmã da C-01:
 * painel com a logo, números que filtram a lista, gráficos de leitura rápida
 * (fluxo dos pedidos, prioridade na fila e assuntos em aberto), filas em
 * cartões, lista fina e calendário com os prazos dos pedidos em aberto.
 * Estilos em `cn-coordenacao-central.css`. As regras abaixo não mudaram.
 *
 * Fonte funcional: os pedidos de apoio (`state.supports`), os mesmos que a
 * C-03 detalha. Nada é copiado: a C-03 abre o mesmo registro pelo `s`.
 * - VC-06 (CT-06): cada pedido aberto mostra o responsável principal na fila
 *   compartilhada ("Disponível na fila" ou "Em condução · conta") e, quando a
 *   conta em uso tem o núcleo, "Assumir". A coluna "Responsável" continua
 *   sendo o responsável pelo próximo passo registrado na decisão da C-03.
 * - Filas = `actor()` do domínio: "Ação da coordenação" (exibida como "Com a
 *   Coordenação"), "Aguardando professor" e "Encerrados".
 * - Situação = estado real do pedido; prioridade = prioridade da coordenação
 *   (e a urgência sinalizada pelo professor, quando ainda não há prioridade).
 * - Panorama: "Aguardando triagem" (com a Coordenação e sem prioridade
 *   definida, a mesma definição da C-01), "Em acompanhamento", "Aguardando
 *   complemento" (estado "Precisa de complemento") e "Prazo vencido" (o mesmo
 *   critério do filtro "Vencidos"). "Próximos do prazo" do Stitch não tem
 *   regra no domínio e não foi criado.
 * - Referência temporal: a Central compara prazos com a data atual, como já
 *   fazia antes da incorporação (filtro "Vencidos"). Ver docs.
 * Os filtros ficam no rascunho "coordination-queue" (preservados ao voltar da
 * C-03). Desktop pagina de 10 em 10; o mobile carrega mais na mesma lista.
 */
import { useState } from "react";
import { searchText } from "@/domain/collections";
import { personById } from "@/data/catalog";
import { actor, priorities, novelty, closed } from "@/domain/support";
import { forwardingStatus, openForwardingOf } from "@/domain/forwarding";
import type { Support } from "@/domain/models";
import { referenceDate } from "@/domain/records";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { teacherOf } from "@/features/coordenacao/directory";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import {
  DonutChart,
  FlowSteps,
  MonthCalendar,
  SegmentedBar,
  type CalendarMark,
} from "@/components/organisms/charts";
import { AssumeButton, QueueChip } from "@/features/coordenacao/queue-card";

const initial = {
  tab: "Ação da coordenação",
  search: "",
  priority: "Todas",
  owner: "Todos",
  sort: "Prioridade",
  page: 1,
  kind: "Todos",
  deadline: "Todos",
  situation: "Todas",
};
const TABS = [
  ["Ação da coordenação", "Com a Coordenação", "assignment_ind"],
  ["Aguardando professor", "Aguardando professor", "person_raised_hand"],
  ["Encerrados", "Encerrados", "check_circle"],
] as const;
export const queueLabel = (a: string) =>
  a === "Ação da coordenação" ? "Com a Coordenação" : a;
const months = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
export const shortDate = (d: string) =>
  d.slice(8, 10) + " " + months[Number(d.slice(5, 7)) - 1];
/** Data de referência do Portal para "Vencidos", "Hoje" e "Amanhã" (AUD-05). */
export const currentDate = referenceDate;
const nextDay = (d: string) => {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
};
export const isLate = (r: Support, now = currentDate()) =>
  !!r.deadline && r.deadline < now && !closed(r);
/** Professor que fez o pedido (autor do relato original). */
export const requester = (
  // Assinatura preservada para os chamadores; o estado não é mais lido.
  _state: Parameters<typeof teacherOf>[0],
  r: Support,
) => {
  // AUD-22: sem autor registrado no pedido, não presumir o titular atual.
  return (
    r.log.find((l) => l.kind === "request")?.author || "Autoria não informada"
  );
};
export const stateTone = (s: string) =>
  s === "Aguardando orientação" || s === "Reaberto"
    ? "secondary"
    : s === "Precisa de complemento"
      ? "tertiary"
      : s === "Concluído" || s === "Cancelado"
        ? "outline"
        : "primary";
export function PriorityChip({ r }: { r: Support }) {
  if (r.coordPriority === "Urgente" || r.coordPriority === "Alta")
    return (
      <span className="lq-chip lq-chip--priority">
        <Icon name="priority_high" size={13} />
        {r.coordPriority === "Urgente" ? "Urgente" : "Prioridade alta"}
      </span>
    );
  if (!r.coordPriority && r.priority === "É urgente")
    return (
      <span className="lq-chip lq-chip--priority">
        <Icon name="priority_high" size={13} />
        Urgência sinalizada pelo professor
      </span>
    );
  return null;
}
export function Deadline({ r }: { r: Support }) {
  const now = currentDate();
  if (!r.deadline)
    return <span className="lq-deadline is-empty">Sem prazo definido</span>;
  const late = isLate(r, now);
  const rel =
    r.deadline === now
      ? " (Hoje)"
      : r.deadline === nextDay(now)
        ? " (Amanhã)"
        : "";
  return (
    <span className={`lq-deadline ${late ? "is-late" : ""}`}>
      <Icon name={late ? "event_busy" : "event"} size={15} />
      {late ? "Vencido · " : ""}
      {shortDate(r.deadline)}
      {rel}
    </span>
  );
}

/** Aparência de cada fila nas abas (cor, nome curto e frase). */
const TAB_LOOK: Record<string, { tone: Tone; short: string; desc: string }> = {
  "Ação da coordenação": {
    tone: "coral",
    short: "Coordenação",
    desc: "Pedem sua ação",
  },
  "Aguardando professor": {
    tone: "blue",
    short: "Professor",
    desc: "Esperando o retorno",
  },
  Encerrados: {
    tone: "green",
    short: "Encerrados",
    desc: "Concluídos ou cancelados",
  },
};

/** Cor da linha pela prioridade da coordenação (encerrados em verde).
 *  Sem prioridade definida a linha fica azul, a cor da fila, e não cinza. */
const rowTone = (r: Support): Tone =>
  closed(r)
    ? "green"
    : r.coordPriority === "Urgente"
      ? "coral"
      : r.coordPriority === "Alta"
        ? "yellow"
        : "blue";
const KIND_TONES: Tone[] = ["blue", "coral", "yellow", "green", "neutral"];
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const WEEKDAYS_LONG = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
const dayLong = (date: string, now: string) =>
  WEEKDAYS_LONG[new Date(date + "T12:00:00Z").getUTCDay()] +
  ", " +
  shortDate(date) +
  (date === now ? " · hoje" : "");

/** Selo de prazo da linha (mesma leitura do Deadline). */
function DueChip({ r, now }: { r: Support; now: string }) {
  if (!r.deadline) return <span className="cn-due is-empty">Sem prazo</span>;
  const late = isLate(r, now);
  const rel =
    r.deadline === now
      ? " · hoje"
      : r.deadline === nextDay(now)
        ? " · amanhã"
        : "";
  return (
    <span className={`cn-due ${late ? "is-late" : ""}`}>
      <Icon name={late ? "event_busy" : "event"} size={14} />
      {late ? "Vencido · " : ""}
      {shortDate(r.deadline)}
      {rel}
    </span>
  );
}

export function SupportQueue() {
  const { state } = usePortal();
  const { value, save, error } = useDraft("coordination-queue", initial);
  const v = { ...initial, ...value };
  const [filtersOpen, setFiltersOpen] = useState(false);
  const now = currentDate();
  const owners = [
    "Todos",
    "Sem responsável",
    ...new Set(
      state.supports.map((s) => s.responsible).filter((s): s is string => !!s),
    ),
  ];
  const inTab = state.supports.filter((r) => actor(r) === v.tab);
  const situations = ["Todas", ...new Set(inTab.map((r) => r.state))];
  const query = searchText(v.search);
  const rows = inTab
    .filter(
      (r) =>
        (v.situation === "Todas" || r.state === v.situation) &&
        (v.kind === "Todos" || r.kind === v.kind) &&
        (v.deadline === "Todos" ||
          (v.deadline === "Sem prazo" ? !r.deadline : isLate(r, now))) &&
        (v.priority === "Todas" ||
          (r.coordPriority || "A definir") === v.priority) &&
        (v.owner === "Todos" ||
          (r.responsible || "Sem responsável") === v.owner) &&
        searchText(
          [
            personById(r.person)?.name,
            personById(r.person)?.instrument,
            r.kind,
            r.log[0]?.author,
            requester(state, r),
            r.id,
          ].join(" "),
        ).includes(query),
    )
    .sort((a, b) => {
      if (v.sort === "Prazo")
        return (a.deadline || "9999").localeCompare(b.deadline || "9999");
      if (v.sort === "Mais antigos")
        return (a.log[0]?.at || "").localeCompare(b.log[0]?.at || "");
      const rank: Record<string, number> = {
        Urgente: 0,
        Alta: 1,
        Regular: 2,
        "A definir": 3,
      };
      return (
        (rank[a.coordPriority || "A definir"] ?? 3) -
          (rank[b.coordPriority || "A definir"] ?? 3) ||
        (a.deadline || "9999").localeCompare(b.deadline || "9999")
      );
    });
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const page = Math.min(v.page, pages);
  const set = (patch: Partial<typeof initial>) =>
    save({ ...v, page: 1, ...patch });
  const coord = state.supports.filter(
    (s) => actor(s) === "Ação da coordenação",
  );
  const open = state.supports.filter((s) => !closed(s));
  const panorama: {
    label: string;
    tone: Tone;
    icon: string;
    count: number;
    note: string;
    active: boolean;
    apply: () => void;
  }[] = [
    {
      label: "Aguardando triagem",
      tone: "yellow",
      icon: "pending_actions",
      count: coord.filter((s) => !s.coordPriority).length,
      note: "Sem prioridade definida",
      active: v.tab === "Ação da coordenação" && v.priority === "A definir",
      apply: () =>
        set({ ...initial, tab: "Ação da coordenação", priority: "A definir" }),
    },
    {
      label: "Em acompanhamento",
      tone: "blue",
      icon: "timeline",
      count: state.supports.filter((s) => s.state === "Em acompanhamento")
        .length,
      note: "Com a Coordenação",
      active:
        v.tab === "Ação da coordenação" && v.situation === "Em acompanhamento",
      apply: () =>
        set({
          ...initial,
          tab: "Ação da coordenação",
          situation: "Em acompanhamento",
        }),
    },
    {
      label: "Aguardando complemento",
      tone: "green",
      icon: "edit_note",
      count: state.supports.filter((s) => s.state === "Precisa de complemento")
        .length,
      note: "Com o professor",
      active:
        v.tab === "Aguardando professor" &&
        v.situation === "Precisa de complemento",
      apply: () =>
        set({
          ...initial,
          tab: "Aguardando professor",
          situation: "Precisa de complemento",
        }),
    },
    {
      label: "Prazo vencido",
      tone: "coral",
      icon: "event_busy",
      count: state.supports.filter((s) => isLate(s, now)).length,
      note: "Pedidos em aberto",
      active: v.deadline === "Vencidos",
      apply: () => set({ ...v, deadline: "Vencidos" }),
    },
  ];
  const activeFilters = [
    v.situation !== "Todas",
    v.kind !== "Todos",
    v.priority !== "Todas",
    v.owner !== "Todos",
    v.deadline !== "Todos",
  ].filter(Boolean).length;
  const closedCount = state.supports.filter(
    (s) => actor(s) === "Encerrados",
  ).length;
  const shown = rows.slice(0, page * 10);

  // Gráficos: fluxo, prioridade na fila da Coordenação e assuntos em aberto.
  const triageCount = coord.filter((s) => !s.coordPriority).length;
  const flow = [
    {
      key: "triagem",
      label: "Triagem",
      value: triageCount,
      tone: "yellow" as Tone,
      icon: "pending_actions",
    },
    {
      key: "voce",
      label: "Com você",
      value: coord.length - triageCount,
      tone: "coral" as Tone,
      icon: "person_pin",
    },
    {
      key: "professor",
      label: "Com o professor",
      value: state.supports.filter((s) => actor(s) === "Aguardando professor")
        .length,
      tone: "blue" as Tone,
      icon: "record_voice_over",
    },
    {
      key: "encerrados",
      label: "Encerrados",
      value: closedCount,
      tone: "green" as Tone,
      icon: "task_alt",
    },
  ];
  const prio = (p: string) =>
    coord.filter((s) => (s.coordPriority || "A definir") === p).length;
  const kinds = [
    ...open
      .reduce(
        (m, s) => m.set(s.kind, (m.get(s.kind) ?? 0) + 1),
        new Map<string, number>(),
      )
      .entries(),
  ].sort((a, b) => b[1] - a[1]);
  const topKinds = kinds.slice(0, 4);
  const otherKinds = kinds.slice(4).reduce((n, [, c]) => n + c, 0);
  const kindData = [
    ...topKinds.map(([label, value], i) => ({
      key: label,
      label,
      value,
      tone: KIND_TONES[i],
    })),
    ...(otherKinds
      ? [
          {
            key: "outros",
            label: "Outros assuntos",
            value: otherKinds,
            tone: "neutral" as Tone,
          },
        ]
      : []),
  ];

  // Calendário de prazos dos pedidos em aberto.
  const byDate = open
    .filter((s) => s.deadline)
    .reduce(
      (acc, s) => {
        (acc[s.deadline!] ||= []).push({
          tone: rowTone(s),
          label: personById(s.person)?.name || s.kind,
        });
        return acc;
      },
      {} as Record<string, CalendarMark[]>,
    );
  const [month, setMonth] = useState(now.slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  const firstInMonth = Object.keys(byDate)
    .filter((d) => d.startsWith(month) && d >= now)
    .sort()[0];
  const current =
    day && day.startsWith(month)
      ? day
      : firstInMonth || (now.startsWith(month) ? now : month + "-01");
  const dayRows = open.filter((s) => s.deadline === current);

  const pill = (
    label: string,
    val: string,
    options: readonly string[],
    key: keyof typeof initial,
    shownLabel = label,
  ) => (
    <Dropdown
      label={shownLabel}
      options={options.map((o) => ({ value: o, label: o }))}
      value={val}
      onChange={(x) => set({ [key]: x })}
      allValue={/^Tod[oa]s?$/.test(options[0] ?? "") ? options[0] : undefined}
    />
  );
  return (
    <div className="cn-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Central de Acompanhamento"
        lead="Pedidos de apoio que pedem leitura, decisão ou continuidade."
      >
        <p className="dv-hero-period">
          <Icon name="support" size={16} />
          <span>
            {plural(open.length, "pedido em aberto", "pedidos em aberto")}
          </span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <PortalLink screen="C-01" className="tv-btn tv-btn-ghost">
            <Icon name="space_dashboard" size={18} />
            Visão geral
          </PortalLink>
        </div>
      </ScreenHero>

      <section
        className="dv-kpis ch-kpis cn-kpis"
        aria-label="Resumo dos pedidos"
      >
        {panorama.map((p) => (
          <button
            type="button"
            key={p.label}
            className={`dv-kpi cn-kpi tone-${p.tone}`}
            aria-pressed={p.active}
            onClick={p.apply}
          >
            <span className="dv-kpi-icon" aria-hidden>
              <Icon name={p.icon} size={22} />
            </span>
            <span className="dv-kpi-value">{p.count}</span>
            <span className="dv-kpi-label">{p.label}</span>
            <span className="dv-kpi-note">
              {p.active ? "Filtro aplicado" : p.note}
            </span>
          </button>
        ))}
      </section>

      <section className="dv-section" aria-labelledby="cn-charts">
        <SectionHead
          id="cn-charts"
          icon="insights"
          tone="blue"
          title="Como estão os pedidos"
        />
        <div className="ch-panels">
          <ChartCard
            id="cn-ch-flow"
            tone="blue"
            title="Onde estão os pedidos"
            sub={plural(
              state.supports.length,
              "pedido registrado",
              "pedidos registrados",
            )}
          >
            <FlowSteps
              caption="Pedidos de apoio por etapa"
              steps={flow}
              renderIcon={(name) => <Icon name={name} size={18} />}
            />
            <div className="cn-prio">
              <p className="cn-prio-title">Prioridade na fila da Coordenação</p>
              {coord.length ? (
                <SegmentedBar
                  percent={false}
                  caption="Pedidos com a Coordenação por prioridade"
                  data={[
                    {
                      key: "urgente",
                      label: "Urgente",
                      value: prio("Urgente"),
                    },
                    { key: "alta", label: "Alta", value: prio("Alta") },
                    {
                      key: "regular",
                      label: "Regular",
                      value: prio("Regular"),
                    },
                    {
                      key: "adefinir",
                      label: "A definir",
                      value: prio("A definir"),
                    },
                  ]}
                />
              ) : (
                <p className="dv-chart-empty">
                  Nenhum pedido com a Coordenação.
                </p>
              )}
            </div>
          </ChartCard>
          <ChartCard
            id="cn-ch-kind"
            tone="coral"
            title="Assuntos em aberto"
            sub={plural(kinds.length, "assunto", "assuntos")}
          >
            {open.length ? (
              <DonutChart
                caption="Pedidos em aberto por assunto"
                data={kindData}
                centerLabel={open.length === 1 ? "em aberto" : "em aberto"}
              />
            ) : (
              <p className="dv-chart-empty">Nenhum pedido em aberto.</p>
            )}
          </ChartCard>
        </div>
      </section>

      <div className="pz-grid dv-grid ch-grid">
        <div className="pz-main dv-main">
          <section className="cn-board" aria-labelledby="cn-board-title">
            <h2 id="cn-board-title" className="visually-hidden">
              Pedidos de apoio
            </h2>
            <div
              className="cn-tabs"
              role="group"
              aria-label="Quem precisa agir"
            >
              {TABS.map(([t, label, icon]) => {
                const count = state.supports.filter(
                  (s) => actor(s) === t,
                ).length;
                const look = TAB_LOOK[t];
                return (
                  <button
                    key={t}
                    type="button"
                    className={`cn-tab tone-${look.tone}`}
                    aria-pressed={v.tab === t}
                    onClick={() =>
                      set({ ...initial, search: v.search, tab: t })
                    }
                  >
                    <span className="cn-tab-icon" aria-hidden>
                      <Icon name={icon} size={20} />
                    </span>
                    <span className="cn-tab-text">
                      <span className="cn-tab-label">
                        <span className="d-only">{label}</span>
                        <span className="m-only">{look.short}</span>
                      </span>
                      <small className="cn-tab-desc d-only">{look.desc}</small>
                    </span>
                    <span className="cn-tab-count">{count}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="cn-filters"
              aria-label="Filtros dos pedidos"
              role="group"
            >
              <label className="cn-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Aluno, professor, assunto ou protocolo"
                  placeholder="Buscar por aluno, professor, assunto ou protocolo..."
                  value={v.search}
                  onChange={(e) => set({ search: e.target.value })}
                />
              </label>
              <div className="cn-filter-bar m-only">
                <button
                  type="button"
                  className="cn-filter-toggle"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen(!filtersOpen)}
                >
                  <Icon name="tune" size={18} />
                  Filtros
                  {activeFilters > 0 && (
                    <span className="cn-badge">{activeFilters}</span>
                  )}
                </button>
                {pill(
                  "Ordenar por",
                  v.sort,
                  ["Prioridade", "Prazo", "Mais antigos"],
                  "sort",
                  "Ordenar",
                )}
              </div>
              <div className={`cn-pills ${filtersOpen ? "is-open" : ""}`}>
                {pill("Situação", v.situation, situations, "situation")}
                {pill(
                  "Assunto",
                  v.kind,
                  ["Todos", ...new Set(state.supports.map((s) => s.kind))],
                  "kind",
                )}
                {pill(
                  "Prioridade da coordenação",
                  v.priority,
                  ["Todas", ...priorities],
                  "priority",
                  "Prioridade",
                )}
                {pill("Responsável", v.owner, owners, "owner")}
                {pill(
                  "Prazo",
                  v.deadline,
                  ["Todos", "Vencidos", "Sem prazo"],
                  "deadline",
                )}
                <span className="d-only cn-pill-sep" aria-hidden />
                <span className="d-only">
                  {pill(
                    "Ordenar por",
                    v.sort,
                    ["Prioridade", "Prazo", "Mais antigos"],
                    "sort",
                    "Ordenar",
                  )}
                </span>
                {activeFilters > 0 && (
                  <button
                    type="button"
                    className="cn-clear"
                    onClick={() => save({ ...initial, tab: v.tab })}
                  >
                    <Icon name="filter_alt_off" size={16} />
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>
            {error && <p role="alert">{error}</p>}

            <ul className="ch-list cn-list" aria-label={queueLabel(v.tab)}>
              {shown.map((r, i) => {
                const p = personById(r.person);
                const nov = novelty(state, r);
                // Marca do encaminhamento institucional (B2.2): não substitui
                // "Novo pedido" nem "Novo retorno" nem a situação do pedido.
                const fw = openForwardingOf(state, r.id);
                const tone = rowTone(r);
                const high =
                  r.coordPriority === "Urgente" || r.coordPriority === "Alta";
                return (
                  <li
                    key={r.id}
                    className={`ch-row cn-row ${i < (page - 1) * 10 ? "cn-prev" : ""}`}
                    data-tone={tone}
                    data-priority={r.coordPriority || undefined}
                  >
                    {/* Marcador da linha (verify_native_routes conta 10 por
                        página); `display: contents` mantém a grade da linha. */}
                    <article className="lq-row" data-support={r.id}>
                      <span className={`ch-row-icon tone-${tone}`} aria-hidden>
                        <Icon name="help_center" size={18} />
                      </span>
                      <div className="ch-row-body">
                        <p className="ch-row-top">
                          <strong>
                            {p?.name || "Jornada"}
                            {p && (
                              <span className="ch-row-inst">
                                {" "}
                                · {p.instrument}
                              </span>
                            )}
                          </strong>
                          {high && (
                            <span className="ch-prio" data-p={r.coordPriority}>
                              <Icon name="priority_high" size={14} />
                              {r.coordPriority}
                            </span>
                          )}
                          {!r.coordPriority && r.priority === "É urgente" && (
                            <span className="ch-prio">
                              <Icon name="priority_high" size={14} />
                              Urgência sinalizada pelo professor
                            </span>
                          )}
                          {nov && <span className="cn-new">{nov}</span>}
                          <span
                            className={`ch-pill cn-state tone-${stateTone(r.state)}`}
                          >
                            {r.state}
                          </span>
                        </p>
                        <p className="cn-kind">{r.kind}</p>
                        <p className="ch-row-sub cn-meta">
                          <span>
                            <Icon name="school" size={14} />
                            {requester(state, r)}
                          </span>
                          <span className={r.responsible ? "" : "is-empty"}>
                            <Icon name="badge" size={14} />
                            {r.responsible || "Sem responsável definido"}
                          </span>
                          <DueChip r={r} now={now} />
                        </p>
                        <div className="cn-tags">
                          {fw && (
                            <span className="cn-forwarding">
                              <Icon name="assignment_turned_in" size={13} />
                              Encaminhamento da Direção · {forwardingStatus(fw)}
                            </span>
                          )}
                          {/* VC-06 · CT-06: responsável identificado na fila compartilhada. */}
                          {!closed(r) && <QueueChip r={r} />}
                          <AssumeButton r={r} />
                        </div>
                      </div>
                      <PortalLink
                        screen="C-03"
                        params={{ j: r.person, s: r.id }}
                        className="ch-row-act"
                      >
                        <span className="ch-row-act-label">Ver situação</span>
                        <span className="visually-hidden">
                          {" · " + (p?.name || r.kind)}
                        </span>
                        <Icon name="chevron_right" size={18} />
                      </PortalLink>
                    </article>
                  </li>
                );
              })}
            </ul>
            {!rows.length && (
              <div className="ch-fold-empty cn-empty">
                <span className="ch-fold-empty-icon" aria-hidden>
                  <Icon name="search_off" size={24} />
                </span>
                <p>
                  <strong>Nenhum pedido nesta seleção</strong>
                  <small>Confira as outras filas ou limpe os filtros.</small>
                </p>
              </div>
            )}

            <nav className="cn-foot d-only" aria-label="Paginação de pedidos">
              <span className="cn-foot-text">
                <span role="status">
                  Mostrando{" "}
                  <strong>
                    {rows.length ? (page - 1) * 10 + 1 : 0}–
                    {Math.min(page * 10, rows.length)}
                  </strong>{" "}
                  de <strong>{rows.length}</strong> pedidos
                </span>
                {v.tab !== "Encerrados" && (
                  <button
                    type="button"
                    className="cn-link"
                    onClick={() => set({ ...initial, tab: "Encerrados" })}
                  >
                    Ver pedidos encerrados ({closedCount})
                    <Icon name="arrow_forward" size={16} />
                  </button>
                )}
              </span>
              <span className="cn-pages">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => save({ ...v, page: page - 1 })}
                >
                  <Icon name="chevron_left" size={18} />
                  <span className="visually-hidden">Anterior</span>
                </button>
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                  <button
                    type="button"
                    key={n}
                    aria-current={n === page ? "page" : undefined}
                    className="cn-page-n"
                    onClick={() => save({ ...v, page: n })}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={page === pages}
                  onClick={() => save({ ...v, page: page + 1 })}
                >
                  <span className="visually-hidden">Próxima</span>
                  <Icon name="chevron_right" size={18} />
                </button>
              </span>
            </nav>
            <div className="cn-more m-only">
              {shown.length < rows.length && (
                <button
                  type="button"
                  className="ch-more"
                  onClick={() => save({ ...v, page: page + 1 })}
                >
                  Carregar mais ({rows.length - shown.length} restantes)
                  <Icon name="expand_more" size={18} />
                </button>
              )}
              <p>
                Exibindo {shown.length} de {rows.length} pedidos
              </p>
              {v.tab !== "Encerrados" && (
                <button
                  type="button"
                  className="cn-link"
                  onClick={() => set({ ...initial, tab: "Encerrados" })}
                >
                  Ver pedidos encerrados ({closedCount})
                </button>
              )}
            </div>
          </section>
        </div>

        <aside
          className="pz-aside dv-aside ch-aside"
          aria-label="Prazos dos pedidos"
        >
          <section
            className="dv-chart tone-yellow cn-cal"
            aria-labelledby="cn-cal-title"
          >
            <div className="dv-chart-head">
              <div>
                <h3 id="cn-cal-title">Prazos dos pedidos</h3>
                <p>Pedidos em aberto com prazo</p>
              </div>
            </div>
            <MonthCalendar
              month={month}
              today={now}
              marks={byDate}
              selected={current}
              onSelect={setDay}
              onMonth={(m) => {
                setMonth(m);
                setDay(null);
              }}
            />
            <div className="ch-day" aria-live="polite">
              <p className="ch-day-title">
                <strong>{dayLong(current, now)}</strong>
                <span>
                  {dayRows.length
                    ? plural(dayRows.length, "pedido", "pedidos")
                    : "Livre"}
                </span>
              </p>
              {dayRows.length ? (
                <ul className="ch-day-list">
                  {dayRows.map((r) => {
                    const p = personById(r.person);
                    const tone = rowTone(r);
                    return (
                      <li key={r.id} className="cn-day-item">
                        <span
                          className={`ch-day-icon tone-${tone}`}
                          aria-hidden
                        >
                          <Icon name="help_center" size={16} />
                        </span>
                        <span className="ch-day-text">
                          <strong>{p?.name || "Jornada"}</strong>
                          <small>{r.kind}</small>
                        </span>
                        <PortalLink
                          screen="C-03"
                          params={{ j: r.person, s: r.id }}
                          className="cn-day-link"
                        >
                          <span className="visually-hidden">
                            Ver situação · {p?.name || r.kind}
                          </span>
                          <Icon name="chevron_right" size={18} />
                        </PortalLink>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="ch-day-empty">Nenhum prazo neste dia.</p>
              )}
            </div>
            <ul className="ch-legend" aria-hidden>
              {(
                [
                  ["Urgente", "coral"],
                  ["Alta", "yellow"],
                  ["Regular ou a definir", "blue"],
                ] as const
              ).map(([label, tone]) => (
                <li key={label}>
                  <span className="ds-cal-dot" data-tone={tone} />
                  {label}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
