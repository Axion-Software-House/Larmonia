"use client";
/**
 * C-01 · Início da Coordenação, padrão leve (09/12/2026): painel com a logo
 * (ScreenHero) e atalhos, quatro números de relance, gráficos curtos e, em
 * fluxo contínuo, a lista do que precisa da Coordenação com uma coluna
 * lateral de prazos, ciclos e Recital. Mesmo padrão da D-01 (escopo `.dv`);
 * o que é só desta tela fica em `ch-coordenacao-inicio.css` (escopo `.ch`).
 *
 * Só apresenta dados que já existem no domínio; nada é criado para imitar os
 * exemplos do Stitch. Fontes:
 * - Pedidos de apoio (`supports`): com a Coordenação (`actor`) e prioridade da
 *   coordenação definida → "Precisa da sua atenção"; ainda sem prioridade
 *   definida (triagem) → "Aguardando triagem".
 * - Encaminhamentos da Direção pendentes com a Coordenação → atenção.
 * - Relatórios (`professor.reports`) em "Em análise" → atenção (revisão C-07).
 * - Núcleo Singular (`professor.singular`): ativo com data de revisão já
 *   alcançada → atenção; revisões futuras → prazos e marcos.
 * - Inconsistências abertas que não estão com o Atendimento → atenção (C-10).
 * - Indicações de experiências em "Em análise" → triagem (C-09 / C-12).
 * - Ciclos (`coordination.cycles`) não encerrados → ciclos em andamento.
 * - Datas futuras reais (prazo de pedido, revisão Singular, prazo de ciclo,
 *   fim de acesso temporário) → próximos prazos e marcos.
 * Os gráficos só contam esses mesmos registros (nunca meta nem desempenho
 * docente).
 *
 * Referência temporal única: toda leitura de "hoje" nesta tela usa `today`
 * de `domain/records`, a data de referência do portal, a mesma convenção das
 * telas P. Nenhum ponto da C-01 compara com a data do navegador.
 */
import { useState, type ReactNode } from "react";
import { personById } from "@/data/catalog";
import { actor, closed } from "@/domain/support";
import {
  forwardingCurrent,
  forwardingStatus,
  forwardings,
  pendingWithCoordination,
} from "@/domain/forwarding";
import { exceptionStatus } from "@/domain/closure";
import { dateLabel } from "@/domain/selectors";
import { list, obj, str, today } from "@/domain/records";
import {
  openCycles,
  periodOf,
  reportSummary,
  supportSummary,
} from "@/domain/institutional-overview";
import type { Person, PortalState } from "@/domain/models";
import { usePortal } from "@/infrastructure/portal-provider";
import { teacherOf } from "@/features/coordenacao/directory";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import {
  DonutChart,
  FlowSteps,
  RingGauge,
  MonthCalendar,
  type CalendarMark,
} from "@/components/organisms/charts";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  Kpi,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import type { RouteParams } from "@/domain/navigation";

type Item = {
  id: string;
  /** Categoria (nome completo, nome curto). */
  kind: [string, string];
  tone: Tone;
  status: string;
  /** Prioridade da coordenação (só pedidos de apoio). */
  priority?: string;
  icon: string;
  when: string;
  person?: Person;
  /** Rótulo conforme a natureza do registro (autoria não é titularidade). */
  teacherLabel: string;
  teacher: string;
  text: string;
  action: string;
  screen: string;
  params: RouteParams;
};
const rank: Record<string, number> = { Urgente: 0, Alta: 1, Regular: 2 };
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const short = (iso: string) =>
  iso
    ? dateLabel(iso.slice(0, 10)) +
      (iso.length > 10
        ? ", " +
          new Date(iso).toLocaleTimeString("pt-BR", {
            timeZone: "America/Fortaleza",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "")
    : "";
const months = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];
const addDays = (date: string, n: number) => {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const monthDay = (date: string) =>
  date.slice(8, 10) + " " + months[Number(date.slice(5, 7)) - 1];
const dayTag = (date: string) =>
  date === today
    ? "Hoje"
    : date === addDays(today, 1)
      ? "Amanhã"
      : monthDay(date);

function attentionItems(state: PortalState): Item[] {
  const out: Item[] = [];
  state.supports
    .filter((s) => actor(s) === "Ação da coordenação" && !!s.coordPriority)
    .sort(
      (a, b) =>
        (rank[a.coordPriority || ""] ?? 3) -
          (rank[b.coordPriority || ""] ?? 3) ||
        (a.deadline || "9999").localeCompare(b.deadline || "9999"),
    )
    .forEach((s) =>
      out.push({
        id: s.id,
        kind: ["Pedido de apoio", "Apoio"],
        tone: "blue",
        status: s.state,
        priority: s.coordPriority,
        icon: "support",
        when: s.deadline
          ? "Prazo: " + dateLabel(s.deadline)
          : short(s.log.filter((l) => !l.internal).at(-1)?.at || ""),
        person: personById(s.person),
        teacherLabel: "Pedido de",
        teacher: s.log[0]?.author || "",
        text: s.kind,
        action: "Ver situação",
        screen: "C-03",
        params: { j: s.person, s: s.id },
      }),
    );
  // Encaminhamentos da Direção pendentes com a Coordenação (B2.2, VIS-02):
  // item próprio, separado de pedido novo e de retorno do professor.
  forwardings(state)
    .filter(pendingWithCoordination)
    .forEach((f) => {
      const cur = forwardingCurrent(f);
      const s = state.supports.find((x) => x.id === f.supportId);
      out.push({
        id: "forwarding-" + f.id,
        kind: ["Encaminhamento da Direção", "Encaminhamento"],
        tone: "coral",
        status: forwardingStatus(f),
        icon: "assignment_turned_in",
        when: cur.due ? "Prazo: " + dateLabel(cur.due) : "Sem prazo registrado",
        person: personById(f.person),
        teacherLabel: "Responsável",
        teacher: cur.responsible || "Não informado",
        text: (s ? s.kind + " · " : "") + cur.request,
        action: "Ver encaminhamento",
        screen: "C-03",
        params: { j: f.person, s: f.supportId },
      });
    });
  Object.entries(state.professor.reports)
    .filter(([, r]) => str(obj(r).state) === "Em análise")
    .forEach(([pid, r]) => {
      const rec = obj(r);
      out.push({
        id: "report-" + pid,
        kind: ["Relatório semestral", "Relatório"],
        tone: "green",
        status: "Em análise · versão " + str(rec.version),
        icon: "description",
        when: dateLabel(str(rec.date)),
        person: personById(pid),
        teacherLabel: "Autor",
        teacher: str(rec.author) || "Autoria não informada",
        text: "Versão enviada pelo professor aguardando revisão da Coordenação.",
        action: "Revisar relatório",
        screen: "C-07",
        params: { j: pid },
      });
    });
  Object.entries(state.professor.singular)
    .filter(([, g]) => g?.active && !!g.review && g.review <= today)
    .forEach(([pid, g]) => {
      const p = personById(pid);
      out.push({
        id: "singular-" + pid,
        kind: ["Núcleo Singular", "Singular"],
        tone: "yellow",
        status: g.review < today ? "Revisão vencida" : "Revisão hoje",
        icon: "psychology",
        when: "Revisão: " + dateLabel(g.review),
        person: p,
        teacherLabel: "Professor titular",
        teacher: p ? teacherOf(state, p) : "",
        text: str(g.focus),
        action: "Acompanhar Singular",
        screen: "C-11",
        params: { j: pid },
      });
    });
  list(state.inconsistencies)
    .filter(
      (i) => !["Encerrada", "Aguardando Atendimento"].includes(str(i.state)),
    )
    .forEach((i) => {
      out.push({
        id: "issue-" + str(i.id),
        kind: ["Inconsistência", "Inconsistência"],
        tone: "neutral",
        status: str(i.state),
        icon: "flag",
        when: dateLabel(str(i.date)),
        person: personById(str(i.person)),
        teacherLabel: "Registrado por",
        teacher: str(i.author),
        text: [str(i.issue || i.kind), str(i.text)].filter(Boolean).join(": "),
        action: "Ver inconsistência",
        screen: "C-10",
        params: { "item-issues": str(i.id) },
      });
    });
  return out;
}

function triageItems(state: PortalState) {
  const supports = state.supports
    .filter((s) => actor(s) === "Ação da coordenação" && !s.coordPriority)
    .map((s) => ({
      id: s.id,
      person: personById(s.person),
      icon: "help_outline",
      tone: "blue" as Tone,
      what: "Pedido de apoio",
      teacher: s.log[0]?.author || "",
      when: dateLabel(s.log[0]?.at || ""),
      screen: "C-03",
      params: { j: s.person, s: s.id } as RouteParams,
    }));
  const indications = list(state.indications)
    .filter((i) => str(i.state) === "Em análise")
    .map((i) => ({
      id: str(i.id),
      person: personById(str(i.person)),
      icon: "recommend",
      tone: "yellow" as Tone,
      what: "Indicação: " + str(i.type),
      teacher: str(i.author),
      when: dateLabel(str(i.date)),
      screen: i.type === "Recital / apresentação" ? "C-12" : "C-09",
      params: { "item-experiences": str(i.id) } as RouteParams,
    }));
  return { supports, indications, all: [...supports, ...indications] };
}

function milestones(state: PortalState) {
  const rows: { date: string; title: string; detail: string; tone: Tone }[] =
    [];
  const who = (id?: string) => {
    const p = id ? personById(id) : undefined;
    return p ? p.name + " · " + p.instrument : "";
  };
  state.supports
    .filter((s) => !closed(s) && s.deadline)
    .forEach((s) =>
      rows.push({
        date: s.deadline!,
        title: "Prazo do pedido de apoio",
        detail: [who(s.person), s.kind].filter(Boolean).join(" · "),
        tone: "blue",
      }),
    );
  Object.entries(state.professor.singular)
    .filter(([, g]) => g?.active && g.review)
    .forEach(([pid, g]) =>
      rows.push({
        date: g.review,
        title: "Revisão do acompanhamento Singular",
        detail: who(pid),
        tone: "yellow",
      }),
    );
  list(obj(state.coordination).cycles)
    .filter((c) => str(c.state) !== "Encerrado" && str(c.deadline))
    .forEach((c) =>
      rows.push({
        date: str(c.deadline),
        title: "Prazo do ciclo · " + str(c.name),
        detail: str(c.kind),
        tone: "green",
      }),
    );
  list(obj(state.coordination).transitions)
    .filter((t) => str(t.end))
    .forEach((t) =>
      rows.push({
        date: str(t.end),
        title: "Fim do acesso temporário",
        detail: [who(str(t.pid)), str(t.teacher)].filter(Boolean).join(" · "),
        tone: "coral",
      }),
    );
  return rows
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Nivelamento e Recital (mesmas leituras da C-08 e da C-12):
 * - exceções "Não aplicável" dos mapas, contadas com `exceptionStatus` (a
 *   mesma função que a C-08 usa para cada exceção);
 * - indicações ao Recital que não estão canceladas; a edição vem do campo
 *   `edition` das próprias indicações. A data do evento não tem fonte de
 *   dados e é omitida.
 */
function themeCards(state: PortalState) {
  const exceptions = Object.entries(state.maps)
    .filter(([pid]) => !!personById(pid))
    .flatMap(([, m]) =>
      Object.values(obj(m?.contents)).filter(
        (c) => obj(c).state === "Não aplicável",
      ),
    )
    .map((c) => exceptionStatus(obj(c), today));
  const leveling = {
    waiting: exceptions.filter((x) => x === "Aguardando validação").length,
    overdue: exceptions.filter((x) => x === "Revisão vencida").length,
  };
  const indications = list(state.indications).filter(
    (i) =>
      str(i.type) === "Recital / apresentação" &&
      str(i.participation) !== "Cancelada" &&
      str(i.state) !== "Cancelada",
  );
  const editions = [
    ...new Set(indications.map((i) => str(i.edition)).filter(Boolean)),
  ];
  const recital = {
    count: indications.length,
    confirmed: indications.filter((i) => str(i.participation) === "Confirmada")
      .length,
    title: editions.length === 1 ? editions[0] : "Recital Larmonia",
  };
  return { leveling, recital };
}

/** Quantas linhas aparecem antes de "Mostrar mais" (lista curta). */
const VISIBLE = 5;

/** Cor e nome de cada tipo de situação (rosca e linhas usam os mesmos). */
const KIND_ORDER: [string, Tone][] = [
  ["Pedido de apoio", "blue"],
  ["Encaminhamento da Direção", "coral"],
  ["Relatório semestral", "green"],
  ["Núcleo Singular", "yellow"],
  ["Inconsistência", "neutral"],
];
const MARK_LEGEND: [string, Tone][] = [
  ["Pedido de apoio", "blue"],
  ["Revisão Singular", "yellow"],
  ["Ciclo", "green"],
  ["Acesso temporário", "coral"],
];

const WEEKDAYS_LONG = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
const dayLong = (date: string) =>
  WEEKDAYS_LONG[new Date(date + "T12:00:00Z").getUTCDay()] +
  ", " +
  monthDay(date) +
  (date === today ? " · hoje" : "");
const MARK_ICON: Record<Tone, string> = {
  blue: "support",
  yellow: "psychology",
  green: "sync_alt",
  coral: "key",
  neutral: "event",
};
const cycleIcon = (kind: string) =>
  kind === "Relatório semestral"
    ? "description"
    : kind === "Revisão do mapa"
      ? "stairs"
      : "sync_alt";

/** Seção do painel único que abre e fecha (atenção e triagem). */
function Fold({
  id,
  icon,
  tone,
  title,
  count,
  summary,
  open,
  onToggle,
  action,
  children,
}: {
  id: string;
  icon: string;
  tone: Tone;
  title: string;
  count: number;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={`ch-fold tone-${tone}`}
      data-open={open || undefined}
      aria-labelledby={id}
    >
      <div className="ch-fold-head">
        <h2>
          <button
            type="button"
            className="ch-fold-btn"
            aria-expanded={open}
            aria-controls={id + "-body"}
            onClick={onToggle}
          >
            <span className="ch-fold-icon" aria-hidden>
              <Icon name={icon} size={18} />
            </span>
            <span className="ch-fold-title">
              <span id={id}>{title}</span>
              {summary && <small>{summary}</small>}
            </span>
            {count ? (
              <span className="ch-fold-count">{count}</span>
            ) : (
              <span className="ch-fold-count is-zero">
                <Icon name="check" size={18} />
                <span className="visually-hidden">0</span>
              </span>
            )}
            <Icon name="expand_more" size={22} className="ch-fold-chev" />
          </button>
        </h2>
        {action && <span className="ch-fold-action d-only">{action}</span>}
      </div>
      <div id={id + "-body"} className="ch-fold-body" hidden={!open}>
        {children}
        {action && <span className="ch-fold-action m-only">{action}</span>}
      </div>
    </section>
  );
}

/** Aviso de seção vazia (centralizado, com ícone em tom suave). */
function FoldEmpty({ title, text }: { title: string; text: string }) {
  return (
    <div className="ch-fold-empty">
      <span className="ch-fold-empty-icon" aria-hidden>
        <Icon name="task_alt" size={24} />
      </span>
      <p>
        <strong>{title}</strong>
        <small>{text}</small>
      </p>
    </div>
  );
}

function AttentionRow({ item }: { item: Item }) {
  const high = item.priority === "Urgente" || item.priority === "Alta";
  return (
    <li className="ch-row" data-tone={item.tone}>
      <span className={`ch-row-icon tone-${item.tone}`} aria-hidden>
        <Icon name={item.icon} size={18} />
      </span>
      <div className="ch-row-body">
        <p className="ch-row-top">
          <strong>
            {item.person ? item.person.name : item.kind[0]}
            {item.person && (
              <span className="ch-row-inst"> · {item.person.instrument}</span>
            )}
          </strong>
          {high && (
            <span className="ch-prio" data-p={item.priority}>
              <Icon name="priority_high" size={14} />
              {item.priority}
            </span>
          )}
          {item.status && <span className="ch-pill">{item.status}</span>}
        </p>
        <p className="ch-row-sub">
          <span className={`ch-kind tone-${item.tone}`}>
            <span className="d-only">{item.kind[0]}</span>
            <span className="m-only">{item.kind[1]}</span>
          </span>
          {item.when && <span>{item.when}</span>}
          {item.teacher && (
            <span className="d-only">
              {item.teacherLabel}: {item.teacher}
            </span>
          )}
        </p>
        {item.text && <p className="ch-row-text">{item.text}</p>}
      </div>
      <PortalLink
        screen={item.screen}
        params={item.params}
        className="ch-row-act"
      >
        <span className="ch-row-act-label">{item.action}</span>
        <span className="visually-hidden">
          {" · " + item.kind[0] + (item.person ? " · " + item.person.name : "")}
        </span>
        <Icon name="chevron_right" size={18} />
      </PortalLink>
    </li>
  );
}

export function CoordinationHome() {
  const { state } = usePortal();
  const [showAll, setShowAll] = useState(false);
  const attention = attentionItems(state);
  const triage = triageItems(state);
  const marks = milestones(state);
  const cycles = openCycles(state);
  const reports = reportSummary(state);
  const support = supportSummary(state);
  const { leveling, recital } = themeCards(state);
  const period = periodOf();
  const next = marks[0];
  // Agenda: mês exibido e dia escolhido (o primeiro com marco, ou hoje).
  const byDate = marks.reduce(
    (acc, m) => {
      (acc[m.date] ||= []).push({ tone: m.tone, label: m.title });
      return acc;
    },
    {} as Record<string, CalendarMark[]>,
  );
  const [month, setMonth] = useState(today.slice(0, 7));
  const monthMarks = marks.filter((m) => m.date.startsWith(month));
  const [day, setDay] = useState<string | null>(null);
  const current =
    day && day.startsWith(month)
      ? day
      : monthMarks[0]?.date ||
        (today.startsWith(month) ? today : month + "-01");
  const dayMarks = marks.filter((m) => m.date === current);
  // Seções do painel único: atenção aberta, triagem fechada.
  // Sem escolha da pessoa: atenção aberta só quando há itens; triagem fechada.
  const [choice, setChoice] = useState<{
    attention?: boolean;
    triage?: boolean;
  }>({});
  const open = {
    attention: choice.attention ?? attention.length > 0,
    triage: choice.triage ?? false,
  };
  const toggle = (k: "attention" | "triage") =>
    setChoice((c) => ({ ...c, [k]: !open[k] }));

  const byKind = KIND_ORDER.map(([label, tone]) => ({
    key: label,
    label,
    tone,
    value: attention.filter((a) => a.kind[0] === label).length,
  }));
  const urgent = attention.filter(
    (a) => a.priority === "Urgente" || a.priority === "Alta",
  ).length;
  const closedCount = state.supports.filter(closed).length;
  const flow = [
    {
      key: "triagem",
      label: "Triagem",
      value: triage.supports.length,
      tone: "yellow" as Tone,
      icon: "pending_actions",
    },
    {
      key: "voce",
      label: "Com você",
      value: support.withCoordination - triage.supports.length,
      tone: "coral" as Tone,
      icon: "person_pin",
    },
    {
      key: "professor",
      label: "Com o professor",
      value: support.withTeacher,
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
  const cycleTotal = cycles.reduce((n, c) => n + c.total, 0);
  const cycleDone = cycles.reduce((n, c) => n + c.done, 0);
  const shown = showAll ? attention : attention.slice(0, VISIBLE);
  const hidden = attention.length - shown.length;

  return (
    <div className="ch-home dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Olá, Coordenação Pedagógica."
        lead="O que precisa de você hoje, de relance."
      >
        <p className="dv-hero-period">
          <Icon name="school" size={16} />
          <span>Coordenação · {period}</span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <PortalLink screen="C-02" className="tv-btn tv-btn-primary">
            <Icon name="timeline" size={18} />
            Central de acompanhamento
          </PortalLink>
          <PortalLink screen="C-06" className="tv-btn tv-btn-ghost">
            <Icon name="sync_alt" size={18} />
            Ciclos
          </PortalLink>
        </div>
      </ScreenHero>

      <section className="dv-kpis ch-kpis" aria-labelledby="ch-summary">
        <h2 id="ch-summary" className="visually-hidden">
          Resumo do dia · {period}
        </h2>
        <Kpi
          icon="notifications_active"
          tone="coral"
          value={attention.length}
          label="Precisam da sua atenção"
          note={
            urgent
              ? plural(urgent, "urgente ou alta", "urgentes ou altas")
              : attention.length
                ? "Nenhuma urgente"
                : "Nada pendente agora"
          }
        />
        <Kpi
          icon="pending_actions"
          tone="yellow"
          value={triage.all.length}
          label="Aguardando triagem"
          note={`${plural(triage.supports.length, "pedido", "pedidos")} · ${plural(triage.indications.length, "indicação", "indicações")}`}
        />
        <Kpi
          icon="event_upcoming"
          tone="blue"
          value={next ? dayTag(next.date) : "—"}
          label="Próximo prazo"
          note={next ? next.title : "Nenhum a partir de hoje"}
        />
        <Kpi
          icon="psychology"
          tone="green"
          value={support.singularActive}
          label="Singular ativos"
          note={
            support.singularReviewReached
              ? plural(
                  support.singularReviewReached,
                  "revisão alcançada",
                  "revisões alcançadas",
                )
              : "Revisões em dia"
          }
        />
      </section>

      <section className="dv-section" aria-labelledby="ch-charts">
        <SectionHead
          id="ch-charts"
          icon="insights"
          tone="blue"
          title="Panorama da Coordenação"
        />
        <div className="ch-panels">
          <ChartCard
            id="ch-ch-att"
            tone="coral"
            title="O que pede sua atenção"
            sub="Por tipo de situação"
          >
            {attention.length ? (
              <DonutChart
                caption="Situações que precisam da Coordenação, por tipo"
                data={byKind}
                centerLabel={attention.length === 1 ? "situação" : "situações"}
              />
            ) : (
              <div className="ds-donut ch-calm">
                <div className="ds-donut-plot" aria-hidden>
                  <svg viewBox="0 0 100 100">
                    <circle
                      className="ch-calm-ring"
                      cx="50"
                      cy="50"
                      r="40"
                      strokeWidth="12"
                    />
                  </svg>
                  <p className="ds-donut-center ch-calm-center">
                    <Icon name="task_alt" size={36} />
                  </p>
                </div>
                <div className="ch-calm-text">
                  <strong>Tudo em dia</strong>
                  <span>Nenhuma situação aguarda a Coordenação agora.</span>
                  <ul className="ch-calm-kinds" aria-hidden>
                    {KIND_ORDER.map(([label, tone]) => (
                      <li key={label}>
                        <span className="ds-cal-dot" data-tone={tone} />
                        {label}
                        <strong>0</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </ChartCard>
          <ChartCard
            id="ch-ch-flow"
            tone="blue"
            title="Onde estão os pedidos de apoio"
            sub={plural(
              state.supports.length,
              "pedido registrado",
              "pedidos registrados",
            )}
            link={{ screen: "C-02", label: "Central" }}
          >
            <FlowSteps
              caption="Pedidos de apoio por etapa"
              steps={flow}
              renderIcon={(name) => <Icon name={name} size={18} />}
            />
          </ChartCard>
          <ChartCard
            id="ch-ch-prog"
            tone="green"
            title="Andamento do semestre"
            sub="Quanto já foi concluído"
          >
            <div className="ch-prog">
              <div className="ch-rings">
                <RingGauge
                  tone="green"
                  value={reports.approved}
                  total={reports.total}
                  label="Relatórios"
                  sub="aprovados"
                  detail={
                    reports.total
                      ? `${reports.review} em análise · ${reports.returned} ${reports.returned === 1 ? "devolvido" : "devolvidos"}`
                      : "Nenhum registrado"
                  }
                />
                <RingGauge
                  tone="yellow"
                  value={cycleDone}
                  total={cycleTotal}
                  label="Ciclos"
                  sub="tarefas concluídas"
                  detail={
                    cycles.length
                      ? plural(cycles.length, "ciclo aberto", "ciclos abertos")
                      : "Nenhum ciclo aberto"
                  }
                />
                <RingGauge
                  tone="blue"
                  value={support.singularReviewAhead}
                  total={support.singularActive}
                  label="Singular"
                  sub="revisão em dia"
                  detail={
                    support.singularReviewReached
                      ? plural(
                          support.singularReviewReached,
                          "revisão alcançada",
                          "revisões alcançadas",
                        )
                      : "Nenhuma revisão pendente"
                  }
                />
              </div>
              <div className="ch-prog-foot">
                <p className="ch-prog-foot-title">
                  <span className="ch-prog-foot-icon" aria-hidden>
                    <Icon name="stairs" size={16} />
                  </span>
                  <strong>Nivelamento MIL</strong>
                  <PortalLink screen="C-08" className="dv-chart-link">
                    <span>Abrir</span>
                    <Icon name="chevron_right" size={16} />
                  </PortalLink>
                </p>
                <div className="ch-mini-stats">
                  <p data-tone="yellow">
                    <strong>{leveling.waiting}</strong>
                    <span>aguardando validação</span>
                  </p>
                  <p data-tone="coral">
                    <strong>{leveling.overdue}</strong>
                    <span>com revisão vencida</span>
                  </p>
                </div>
              </div>
            </div>
          </ChartCard>
          <ChartCard
            id="ch-ch-days"
            tone="yellow"
            title="Agenda"
            sub={
              monthMarks.length
                ? plural(
                    monthMarks.length,
                    "prazo ou revisão",
                    "prazos e revisões",
                  ) + " neste mês"
                : "Nenhum prazo ou revisão neste mês"
            }
          >
            <div className="ch-agenda">
              <MonthCalendar
                month={month}
                today={today}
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
                  <strong>{dayLong(current)}</strong>
                  <span>
                    {dayMarks.length
                      ? plural(dayMarks.length, "marco", "marcos")
                      : "Livre"}
                  </span>
                </p>
                {dayMarks.length ? (
                  <ul className="ch-day-list">
                    {dayMarks.map((m, i) => (
                      <li key={i} data-tone={m.tone}>
                        <span
                          className={`ch-day-icon tone-${m.tone}`}
                          aria-hidden
                        >
                          <Icon name={MARK_ICON[m.tone]} size={16} />
                        </span>
                        <span className="ch-day-text">
                          <strong>{m.title}</strong>
                          {m.detail && <small>{m.detail}</small>}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ch-day-empty">Nada marcado para este dia.</p>
                )}
              </div>
            </div>
            <ul className="ch-legend" aria-hidden>
              {MARK_LEGEND.map(([label, tone]) => (
                <li key={label}>
                  <span className="ds-cal-dot" data-tone={tone} />
                  {label}
                </li>
              ))}
            </ul>
          </ChartCard>
        </div>
      </section>

      <div className="pz-grid dv-grid ch-grid">
        <div className="pz-main dv-main">
          <div className="ch-inbox">
            <Fold
              id="lc-attention"
              icon="inbox"
              tone="coral"
              title="Precisa da sua atenção"
              count={attention.length}
              open={open.attention}
              onToggle={() => toggle("attention")}
              summary={
                !attention.length
                  ? "Nada pendente agora"
                  : urgent
                    ? plural(urgent, "urgente ou alta", "urgentes ou altas")
                    : "Nenhuma urgente"
              }
            >
              {attention.length ? (
                <>
                  <ul className="ch-list">
                    {shown.map((a) => (
                      <AttentionRow key={a.id} item={a} />
                    ))}
                  </ul>
                  {attention.length > VISIBLE && (
                    <button
                      type="button"
                      className="ch-more"
                      aria-expanded={showAll}
                      onClick={() => setShowAll((v) => !v)}
                    >
                      {showAll ? "Mostrar menos" : `Mostrar mais ${hidden}`}
                      <Icon
                        name={showAll ? "expand_less" : "expand_more"}
                        size={18}
                      />
                    </button>
                  )}
                </>
              ) : (
                <FoldEmpty
                  title="Nenhuma situação pede sua atenção"
                  text="Quando um pedido, relatório ou revisão precisar de você, ele aparece aqui."
                />
              )}
            </Fold>

            <Fold
              id="lc-triage"
              icon="pending_actions"
              tone="yellow"
              title="Aguardando triagem"
              count={triage.all.length}
              open={open.triage}
              onToggle={() => toggle("triage")}
              summary={
                triage.all.length
                  ? `${plural(triage.supports.length, "pedido", "pedidos")} · ${plural(triage.indications.length, "indicação", "indicações")}`
                  : "Nada pendente agora"
              }
              action={
                <PortalLink screen="C-02" className="ch-head-link">
                  Abrir central
                  <Icon name="chevron_right" size={16} />
                </PortalLink>
              }
            >
              {triage.all.length ? (
                <ul className="ch-list">
                  {triage.all.map((t) => (
                    <li className="ch-row" data-tone={t.tone} key={t.id}>
                      <span
                        className={`ch-row-icon tone-${t.tone}`}
                        aria-hidden
                      >
                        <Icon name={t.icon} size={18} />
                      </span>
                      <div className="ch-row-body">
                        <p className="ch-row-top">
                          <strong>
                            {t.person?.name || "Jornada"}
                            {t.person && (
                              <span className="ch-row-inst">
                                {" "}
                                · {t.person.instrument}
                              </span>
                            )}
                          </strong>
                        </p>
                        <p className="ch-row-sub">
                          <span className={`ch-kind tone-${t.tone}`}>
                            {t.what}
                          </span>
                          {t.when && <span>{t.when}</span>}
                          {t.teacher && (
                            <span className="d-only">{t.teacher}</span>
                          )}
                        </p>
                      </div>
                      <PortalLink
                        screen={t.screen}
                        params={t.params}
                        className="ch-row-act"
                      >
                        <span className="ch-row-act-label">Avaliar</span>
                        <span className="visually-hidden">
                          {" · " +
                            t.what +
                            (t.person ? " · " + t.person.name : "")}
                        </span>
                        <Icon name="chevron_right" size={18} />
                      </PortalLink>
                    </li>
                  ))}
                </ul>
              ) : (
                <FoldEmpty
                  title="Nada aguardando triagem"
                  text="Pedidos novos e indicações em análise chegam aqui primeiro."
                />
              )}
            </Fold>
          </div>
        </div>

        <aside
          className="pz-aside dv-aside ch-aside"
          aria-label="Ciclos e Recital"
        >
          <section className="ch-cyc" aria-labelledby="lc-cycles">
            <div className="ch-cyc-head">
              <span className="ch-cyc-head-icon" aria-hidden>
                <Icon name="sync_alt" size={18} />
              </span>
              <h2 id="lc-cycles">Ciclos em andamento</h2>
              {cycles.length > 0 && (
                <span
                  className="di-count"
                  aria-label={plural(cycles.length, "ciclo", "ciclos")}
                >
                  {cycles.length}
                </span>
              )}
            </div>
            {cycles.length ? (
              <ul className="ch-cyc-list">
                {cycles.map((c) => {
                  const f = c.total ? c.done / c.total : 0;
                  return (
                    <li
                      key={c.name}
                      className="ch-cyc-card"
                      data-deadline-state={c.deadlineState}
                    >
                      <span className="ch-cyc-icon" aria-hidden>
                        <Icon name={cycleIcon(c.kind)} size={20} />
                      </span>
                      <div className="ch-cyc-body">
                        <p className="ch-cyc-kind">{c.kind}</p>
                        <h3>{c.name}</h3>
                        <span
                          className="ch-cyc-track"
                          aria-hidden
                          style={{ ["--f" as string]: f }}
                        >
                          <span className="ch-cyc-bar" />
                        </span>
                        <p className="ch-cyc-meta">
                          <span className="ch-cyc-count">
                            {c.total
                              ? `${c.done} de ${c.total} ${
                                  c.kind === "Relatório semestral"
                                    ? "aprovadas"
                                    : "concluídas"
                                }`
                              : "Sem tarefas registradas"}
                          </span>
                          <span className="ch-cyc-due">
                            <Icon
                              name={
                                c.deadlineState === "vencido"
                                  ? "event_busy"
                                  : "event"
                              }
                              size={14}
                            />
                            {c.deadline
                              ? (c.deadlineState === "vencido"
                                  ? "Vencido "
                                  : c.deadlineState === "hoje"
                                    ? "Hoje"
                                    : "") +
                                (c.deadlineState === "hoje"
                                  ? ""
                                  : monthDay(c.deadline))
                              : "Sem prazo"}
                          </span>
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="ch-cyc-empty">
                <span className="ch-cyc-empty-art" aria-hidden>
                  <Icon name="event_available" size={28} />
                </span>
                <p>
                  <strong>Nenhum ciclo aberto agora</strong>
                  <span>
                    Relatório semestral e revisão do mapa aparecem aqui quando
                    abertos.
                  </span>
                </p>
              </div>
            )}
            <PortalLink screen="C-06" className="ch-cyc-link">
              {cycles.length ? "Acompanhar ciclos" : "Abrir um ciclo"}
              <Icon name="arrow_forward" size={18} />
            </PortalLink>
          </section>
          <article className="dv-exp tone-coral ch-recital">
            <span className="dv-exp-icon" aria-hidden>
              <Icon name="theater_comedy" size={22} />
            </span>
            <div className="dv-exp-body">
              <p className="dv-exp-kicker">Experiência institucional</p>
              <h3>{recital.title}</h3>
              <p className="dv-exp-stats">
                <strong>{recital.count}</strong>{" "}
                {recital.count === 1 ? "indicação" : "indicações"} ·{" "}
                <strong>{recital.confirmed}</strong>{" "}
                {recital.confirmed === 1 ? "confirmada" : "confirmadas"}
              </p>
            </div>
            <PortalLink screen="C-12" className="dv-exp-link">
              <span className="visually-hidden">
                Acompanhar Recital · {recital.title}
              </span>
              <Icon name="chevron_right" size={20} />
            </PortalLink>
          </article>

          <blockquote className="dv-quote">
            <Icon name="music_note" size={18} />
            <p>A música é o meio. O desenvolvimento humano é o propósito.</p>
          </blockquote>
        </aside>
      </div>
    </div>
  );
}
