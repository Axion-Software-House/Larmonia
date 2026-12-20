"use client";
/**
 * C-01 · Início da Coordenação, padrão leve (09/12/2026), ligado ao servidor
 * (`GET /api/coordenacao/visao/`).
 *
 * Escopo estrito pelos núcleos vigentes da sessão; datas e prazos avaliados
 * pela `dataReferencia` do servidor (nunca pela data do navegador).
 */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { dateLabel } from "@/domain/selectors";
import { today } from "@/domain/records";
import { periodOf } from "@/domain/institutional-overview";
import type {
  ItemAtencaoCoordenacaoServidor,
  MarcoCalendarioCoordenacaoServidor,
} from "@/domain/coordenacao-servidor";
import { useVisaoCoordenacao } from "./servidor";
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
import { EmusysSync } from "@/features/institutional/emusys-sync";
import {
  ChartCard,
  Kpi,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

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

const daysInMonth = (y: number, m: number) =>
  [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || 30;

const addDays = (date: string, delta: number) => {
  const [y0, m0, d0] = date.split("-").map(Number);
  if (!y0 || !m0 || !d0) return date;
  let y = y0;
  let m = m0;
  let d = d0 + delta;
  while (d > daysInMonth(y, m)) {
    d -= daysInMonth(y, m);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

const weekdayOf = (iso: string) => {
  const [y0, m, d] = iso.split("-").map(Number);
  if (!y0 || !m || !d) return 0;
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  const y = m < 3 ? y0 - 1 : y0;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[m - 1] + d) % 7;
};

const monthDay = (date: string) =>
  date.slice(8, 10) + " " + months[Number(date.slice(5, 7)) - 1];

const dayTag = (date: string, refToday: string) =>
  date === refToday
    ? "Hoje"
    : date === addDays(refToday, 1)
      ? "Amanhã"
      : monthDay(date);

const VISIBLE = 5;

const KIND_ORDER: [string, string, Tone, string][] = [
  ["apoio", "Pedido de apoio", "blue", "support"],
  ["encaminhamento", "Encaminhamento da Direção", "coral", "forward_to_inbox"],
  ["relatorio", "Relatório semestral", "green", "description"],
  ["singular", "Núcleo Singular", "yellow", "psychology"],
  ["inconsistencia", "Inconsistência", "neutral", "report_problem"],
];

const kindMeta = (tipo: string): { label: string; short: string; tone: Tone; icon: string } => {
  const found = KIND_ORDER.find(([k]) => k === tipo);
  if (!found) return { label: "Acompanhamento", short: "Apoio", tone: "neutral", icon: "info" };
  return {
    label: found[1],
    short: tipo === "encaminhamento" ? "Direção" : tipo === "relatorio" ? "Relatório" : tipo === "singular" ? "Singular" : tipo === "inconsistencia" ? "Inconsist." : "Apoio",
    tone: found[2],
    icon: found[3],
  };
};

const MARK_TONE: Record<string, Tone> = {
  apoio: "blue",
  singular: "yellow",
  ciclo: "green",
  transicao: "coral",
};

const MARK_LEGEND: [string, Tone][] = [
  ["Pedido de apoio", "blue"],
  ["Revisão Singular", "yellow"],
  ["Ciclo", "green"],
  ["Transição", "coral"],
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

const dayLong = (date: string, refToday: string) =>
  WEEKDAYS_LONG[weekdayOf(date)] +
  ", " +
  monthDay(date) +
  (date === refToday ? " · hoje" : "");

const MARK_ICON: Record<Tone, string> = {
  blue: "support",
  yellow: "psychology",
  green: "sync_alt",
  coral: "swap_horiz",
  neutral: "event",
};

const cycleIcon = (kind: string) =>
  kind === "Relatório semestral"
    ? "description"
    : kind === "Revisão do mapa"
      ? "stairs"
      : "sync_alt";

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

function AttentionRow({ item }: { item: ItemAtencaoCoordenacaoServidor }) {
  const m = kindMeta(item.tipo);
  return (
    <li className="ch-row" data-tone={m.tone}>
      <span className={`ch-row-icon tone-${m.tone}`} aria-hidden>
        <Icon name={m.icon} size={18} />
      </span>
      <div className="ch-row-body">
        <p className="ch-row-top">
          <strong>{item.titulo}</strong>
          {item.urgente && (
            <span className="ch-prio" data-p="Urgente">
              <Icon name="priority_high" size={14} />
              Urgente
            </span>
          )}
          {item.subtitulo && <span className="ch-pill">{item.subtitulo}</span>}
        </p>
        <p className="ch-row-sub">
          <span className={`ch-kind tone-${m.tone}`}>
            <span className="d-only">{m.label}</span>
            <span className="m-only">{m.short}</span>
          </span>
          {item.data && <span>{dateLabel(item.data.slice(0, 10))}</span>}
        </p>
      </div>
      <Link href={item.destino || "/coordenacao/apoio/"} className="ch-row-act">
        <span className="ch-row-act-label">Abrir</span>
        <span className="visually-hidden">{" · " + item.titulo}</span>
        <Icon name="chevron_right" size={18} />
      </Link>
    </li>
  );
}

export function CoordinationHome() {
  const visaoLeitura = useVisaoCoordenacao();
  const visao = visaoLeitura.dados;
  const refToday = visao?.dataReferencia || today;
  const [showAll, setShowAll] = useState(false);

  const attention = visao?.atencao ?? [];
  const triage = visao?.triagem ?? [];
  const marks: (MarcoCalendarioCoordenacaoServidor & { tone: Tone; detail?: string })[] = (
    visao?.marcos ?? []
  ).map((m) => ({
    ...m,
    tone: MARK_TONE[m.tipo] || "neutral",
    detail: m.subtitulo,
  }));
  const cycles = visao?.ciclos.abertos ?? [];
  const reports = visao?.relatorios ?? {
    aprovados: 0,
    total: 0,
    emAnalise: 0,
    devolvidos: 0,
  };
  const apoio = visao?.apoio ?? {
    triagem: 0,
    comVoce: 0,
    comProfessor: 0,
    encerrados: 0,
  };
  const nivelamento = visao?.nivelamento ?? {
    excecoesAguardando: 0,
    excecoesVencidas: 0,
  };
  const recital = visao?.recital ?? {
    edicaoAtual: null,
    indicacoesTotal: 0,
    confirmadas: 0,
  };
  const kpis = visao?.kpis ?? {
    atencaoTotal: 0,
    atencaoUrgente: 0,
    triagemTotal: 0,
    proximoPrazo: null,
    singularAtivos: 0,
    singularRevisaoVencida: 0,
  };
  const period = periodOf();
  const next = kpis.proximoPrazo;

  const byDate = marks.reduce(
    (acc, m) => {
      (acc[m.data] ||= []).push({ tone: m.tone, label: m.titulo });
      return acc;
    },
    {} as Record<string, CalendarMark[]>,
  );
  const [month, setMonth] = useState(refToday.slice(0, 7));
  const activeMonth = month || refToday.slice(0, 7);
  const monthMarks = marks.filter((m) => m.data.startsWith(activeMonth));
  const [day, setDay] = useState<string | null>(null);
  const current =
    day && day.startsWith(activeMonth)
      ? day
      : monthMarks[0]?.data ||
        (refToday.startsWith(activeMonth) ? refToday : activeMonth + "-01");
  const dayMarks = marks.filter((m) => m.data === current);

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

  const byKind = KIND_ORDER.map(([key, label, tone]) => ({
    key: label,
    label,
    tone,
    value: attention.filter((a) => a.tipo === key).length,
  }));
  const urgent = kpis.atencaoUrgente;
  const totalSupports =
    apoio.triagem + apoio.comVoce + apoio.comProfessor + apoio.encerrados;
  const flow = [
    {
      key: "triagem",
      label: "Triagem",
      value: apoio.triagem,
      tone: "yellow" as Tone,
      icon: "pending_actions",
    },
    {
      key: "voce",
      label: "Com você",
      value: apoio.comVoce,
      tone: "coral" as Tone,
      icon: "person_pin",
    },
    {
      key: "professor",
      label: "Com o professor",
      value: apoio.comProfessor,
      tone: "blue" as Tone,
      icon: "record_voice_over",
    },
    {
      key: "encerrados",
      label: "Encerrados",
      value: apoio.encerrados,
      tone: "green" as Tone,
      icon: "task_alt",
    },
  ];
  const cycleTotal = visao?.ciclos.total ?? 0;
  const cycleDone = visao?.ciclos.concluidas ?? 0;
  const shown = showAll ? attention : attention.slice(0, VISIBLE);
  const hidden = attention.length - shown.length;
  const singularAhead = Math.max(
    0,
    kpis.singularAtivos - kpis.singularRevisaoVencida,
  );
  const triageSupportsCount = triage.filter((t) => t.tipo === "apoio").length;
  const triageIndsCount = triage.filter((t) => t.tipo === "indicacao").length;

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
        <EmusysSync />
      </ScreenHero>

      <section className="dv-kpis ch-kpis" aria-labelledby="ch-summary">
        <h2 id="ch-summary" className="visually-hidden">
          Resumo do dia · {period}
        </h2>
        <Kpi
          icon="notifications_active"
          tone="coral"
          value={kpis.atencaoTotal}
          label="Precisam da sua atenção"
          note={
            urgent
              ? plural(urgent, "urgente ou alta", "urgentes ou altas")
              : kpis.atencaoTotal
                ? "Nenhuma urgente"
                : "Nada pendente agora"
          }
        />
        <Kpi
          icon="pending_actions"
          tone="yellow"
          value={kpis.triagemTotal}
          label="Aguardando triagem"
          note={`${plural(triageSupportsCount, "pedido", "pedidos")} · ${plural(triageIndsCount, "indicação", "indicações")}`}
        />
        <Kpi
          icon="event_upcoming"
          tone="blue"
          value={next ? dayTag(next.data, refToday) : "—"}
          label="Próximo prazo"
          note={next ? next.titulo : "Nenhum a partir de hoje"}
        />
        <Kpi
          icon="psychology"
          tone="green"
          value={kpis.singularAtivos}
          label="Singular ativos"
          note={
            kpis.singularRevisaoVencida
              ? plural(
                  kpis.singularRevisaoVencida,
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
                    {KIND_ORDER.map(([, label, tone]) => (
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
              totalSupports,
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
                  value={reports.aprovados}
                  total={reports.total}
                  label="Relatórios"
                  sub="aprovados"
                  detail={
                    reports.total
                      ? `${reports.emAnalise} em análise · ${reports.devolvidos} ${reports.devolvidos === 1 ? "devolvido" : "devolvidos"}`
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
                  value={singularAhead}
                  total={kpis.singularAtivos}
                  label="Singular"
                  sub="revisão em dia"
                  detail={
                    kpis.singularRevisaoVencida
                      ? plural(
                          kpis.singularRevisaoVencida,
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
                    <strong>{nivelamento.excecoesAguardando}</strong>
                    <span>aguardando validação</span>
                  </p>
                  <p data-tone="coral">
                    <strong>{nivelamento.excecoesVencidas}</strong>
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
                month={activeMonth}
                today={refToday}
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
                  <strong>{dayLong(current, refToday)}</strong>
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
                          <strong>{m.titulo}</strong>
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
              count={triage.length}
              open={open.triage}
              onToggle={() => toggle("triage")}
              summary={
                triage.length
                  ? `${plural(triageSupportsCount, "pedido", "pedidos")} · ${plural(triageIndsCount, "indicação", "indicações")}`
                  : "Nada pendente agora"
              }
              action={
                <PortalLink screen="C-02" className="ch-head-link">
                  Abrir central
                  <Icon name="chevron_right" size={16} />
                </PortalLink>
              }
            >
              {triage.length ? (
                <ul className="ch-list">
                  {triage.map((t) => {
                    const tone = t.tipo === "apoio" ? "blue" : "yellow";
                    const icon = t.tipo === "apoio" ? "support" : "theater_comedy";
                    const what = t.tipo === "apoio" ? "Pedido novo" : "Indicação";
                    return (
                      <li className="ch-row" data-tone={tone} key={t.id}>
                        <span
                          className={`ch-row-icon tone-${tone}`}
                          aria-hidden
                        >
                          <Icon name={icon} size={18} />
                        </span>
                        <div className="ch-row-body">
                          <p className="ch-row-top">
                            <strong>{t.titulo}</strong>
                          </p>
                          <p className="ch-row-sub">
                            <span className={`ch-kind tone-${tone}`}>
                              {what}
                            </span>
                            {t.subtitulo && <span>{t.subtitulo}</span>}
                            {t.data && <span>{dateLabel(t.data.slice(0, 10))}</span>}
                          </p>
                        </div>
                        <Link
                          href={t.destino || "/coordenacao/apoio/"}
                          className="ch-row-act"
                        >
                          <span className="ch-row-act-label">Avaliar</span>
                          <span className="visually-hidden">
                            {" · " + what + " · " + t.titulo}
                          </span>
                          <Icon name="chevron_right" size={18} />
                        </Link>
                      </li>
                    );
                  })}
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
                  const f = c.total ? c.concluidas / c.total : 0;
                  const dlState = !c.prazo
                    ? "sem-prazo"
                    : c.prazo < refToday
                      ? "vencido"
                      : c.prazo === refToday
                        ? "hoje"
                        : "no-prazo";
                  return (
                    <li
                      key={c.id}
                      className="ch-cyc-card"
                      data-deadline-state={dlState}
                    >
                      <span className="ch-cyc-icon" aria-hidden>
                        <Icon name={cycleIcon(c.tipo)} size={20} />
                      </span>
                      <div className="ch-cyc-body">
                        <p className="ch-cyc-kind">{c.tipo}</p>
                        <h3>{c.nome}</h3>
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
                              ? `${c.concluidas} de ${c.total} ${
                                  c.tipo === "Relatório semestral"
                                    ? "aprovadas"
                                    : "concluídas"
                                }`
                              : "Sem tarefas registradas"}
                          </span>
                          <span className="ch-cyc-due">
                            <Icon
                              name={
                                dlState === "vencido" ? "event_busy" : "event"
                              }
                              size={14}
                            />
                            {c.prazo
                              ? (dlState === "vencido"
                                  ? "Vencido "
                                  : dlState === "hoje"
                                    ? "Hoje"
                                    : "") +
                                (dlState === "hoje" ? "" : monthDay(c.prazo))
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
              <h3>{recital.edicaoAtual?.nome || "Recital Larmonia"}</h3>
              <p className="dv-exp-stats">
                <strong>{recital.indicacoesTotal}</strong>{" "}
                {recital.indicacoesTotal === 1 ? "indicação" : "indicações"} ·{" "}
                <strong>{recital.confirmadas}</strong>{" "}
                {recital.confirmadas === 1 ? "confirmada" : "confirmadas"}
              </p>
            </div>
            <PortalLink screen="C-12" className="dv-exp-link">
              <span className="visually-hidden">
                Acompanhar Recital ·{" "}
                {recital.edicaoAtual?.nome || "Recital Larmonia"}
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
