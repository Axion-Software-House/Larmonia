"use client";
/**
 * P-18 · Agenda — no padrão visual do novo Início do Professor (06/12/2026,
 * aprovado pela Direção): cartão de cabeçalho, semana como gráfico de aulas
 * por dia, números do dia, linha do tempo com a situação padronizada da P-02
 * e ações lado a lado. Composição anterior: Stitch ("p09_agenda" = P-18).
 * Organiza a rotina de segunda a sábado; não mede produtividade. Ocorrências e estados vêm de schedule(); pendências de
 * lessonAttention() (a mesma fonte da P-01/P-11); substituição leva à P-10 da
 * ocorrência; planejamento opcional leva à P-19 da ocorrência futura.
 * O dia escolhido continua em state.professor.date (mesma regra de antes).
 */
import { useEffect } from "react";
import { people, occurrences, demoDate, personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { dayLabel, moveDay, schedule, weekdays } from "@/domain/selectors";
import { author, str } from "@/domain/records";
import { teacherAgenda } from "@/domain/responsibility";
import type { Occurrence } from "@/domain/models";
import { lessonAttention } from "@/components/organisms/agenda-list";
import { teacherOf } from "@/features/coordenacao/directory";
import { plannable, planFor } from "./planning";
import { Empty } from "@/components/molecules/section";
import { Dropdown } from "@/components/molecules/dropdown";
import { DatePicker } from "@/components/molecules/date-picker";
import { SegmentedBar } from "@/components/organisms/charts";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { PortalLink } from "@/components/atoms/portal-link";
import { useLessonModal, usePlanModal } from "./lesson-modal";
import { Icon } from "@/components/atoms/icon";

const kinds = [
  ["Todas", "Todas"],
  ["Individual", "Individual"],
  ["Coletivas", "Turmas e duplas"],
] as const;
type Situacao = "proxima" | "agendada" | "realizada" | "cancelada";
/** Mesmas cores e textos da P-02 (classes .sit-*, ts-students.css). */
const SITUACAO: Record<Situacao, { label: string; icon: string }> = {
  proxima: { label: "Próxima aula", icon: "alarm" },
  agendada: { label: "Agendada", icon: "event" },
  realizada: { label: "Realizada", icon: "task_alt" },
  cancelada: { label: "Cancelada", icon: "event_busy" },
};
const SCROLL_KEY = "larmonia-next-agenda-scroll";
const short = (d: string) =>
  new Date(d + "T12:00:00")
    .toLocaleDateString("pt-BR", { weekday: "short" })
    .replace(".", "")
    .toUpperCase();
const long = (d: string) =>
  new Date(d + "T12:00:00")
    .toLocaleDateString("pt-BR", { weekday: "long" })
    .replace("-feira", "")
    .toUpperCase();
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const monthName = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { month: "long" });

function Lesson({ o, sit, index }: { o: Occurrence; sit: Situacao; index: number }) {
  const { state } = usePortal();
  const lessonModal = useLessonModal();
  const planModal = usePlanModal();
  const p = personById(o.members[0]);
  const individual = o.kind === "Individual";
  const title = individual ? p?.name : o.name;
  const cancelled = o.state === "Cancelada";
  const relevant = cancelled ? [] : lessonAttention(state, o);
  const pending = relevant.filter((a) => a.pending);
  const news = relevant.filter((a) => !a.pending);
  const lesson = state.lessons.find((l) => l.occurrence === o.id);
  const canPlan =
    !cancelled &&
    !o.substitute &&
    plannable(state, o.members[0]).some((x) => x.id === o.id);
  const plan = planFor(state, o.id);
  const journey = {
    j: o.members[0],
    o: o.id,
    g: individual ? undefined : o.id,
  };
  const register = pending.find((a) => a.screen === "P-04");
  const primary = cancelled
    ? null
    : o.substitute
      ? {
          screen: "P-10",
          params: { j: o.members[0], o: o.id },
          label: "Consultar substituição",
          icon: "swap_horiz",
        }
      : register
        ? {
            screen: "P-04",
            params: journey,
            label: "Registrar aula",
            icon: "edit_note",
          }
        : canPlan
          ? {
              screen: "P-19",
              params: journey,
              label: plan ? "Consultar planejamento" : "Planejar aula",
              icon: "assignment",
            }
          : lesson
            ? {
                screen: "P-04",
                params: journey,
                label: "Ver registro realizado",
                icon: "task_alt",
              }
            : null;
  const others = pending.filter((a) => a !== register);
  const sitInfo = SITUACAO[sit];
  return (
    <li className={`ta-slot sit-${sit}`} style={{ ["--i" as string]: Math.min(index, 10) }}>
      <time className="ta-slot-time" aria-label={`Das ${o.time} às ${o.end || ""}`}>
        <strong>{o.time}</strong>
        {o.end && <span>{o.end}</span>}
      </time>
      <span className="ta-slot-dot" aria-hidden />
      <article className="ta-lesson">
        <header className="ta-lesson-head">
          <div className="ta-lesson-id">
            <h3>{title}</h3>
            <p>
              {p?.instrument} · {o.kind}
              {o.room ? " · " + o.room : ""}
              {o.substitute && !cancelled ? (
                <span className="ta-titular"> (aluno de {teacherOf(state, p || people[0])})</span>
              ) : null}
            </p>
          </div>
          <span className={`ts-sit sit-${sit}`}>
            {sit === "proxima" ? (
              <span className="ts-sit-pulse" aria-hidden />
            ) : (
              <Icon name={sitInfo.icon} size={14} />
            )}
            {sitInfo.label}
          </span>
        </header>
        {(o.substitute || pending.length > 0 || news.length > 0 || lesson || plan) && !cancelled && (
          <div className="ta-tags">
            {o.substitute && (
              <span className="tv-chip is-muted">
                <Icon name="swap_horiz" size={14} />
                Aula de substituição
              </span>
            )}
            {pending.length > 0 && (
              <span className="tv-chip is-coral">
                <Icon name="assignment_late" size={14} />
                {pending.length === 1 ? pending[0].title : `${pending.length} pendências`}
              </span>
            )}
            {news.length > 0 && (
              <span className="tv-chip is-blue">
                <Icon name="chat" size={14} />
                Nova orientação
              </span>
            )}
            {lesson && (
              <span className="tv-chip is-muted">
                <Icon name="done_all" size={14} />
                Registro concluído
              </span>
            )}
            {plan && (
              <span className="tv-chip is-muted">
                <Icon name="task_alt" size={14} />
                Planejamento disponível
              </span>
            )}
          </div>
        )}
        {!individual && (
          <details className="ta-more">
            <summary>
              <Icon name="group" size={16} />
              Participantes ({o.members.length})
              <Icon name="expand_more" size={16} className="ta-more-caret" />
            </summary>
            <div className="ta-more-list">
              {o.members.map((id) => (
                <PortalLink key={id} screen="P-03" params={{ j: id }} className="tv-link">
                  {personById(id)?.name}
                </PortalLink>
              ))}
            </div>
          </details>
        )}
        {(others.length > 0 || news.length > 0) && (
          <details className="ta-more">
            <summary>
              <Icon name="notification_important" size={16} />
              Precisa da sua atenção ({others.length + news.length})
              <Icon name="expand_more" size={16} className="ta-more-caret" />
            </summary>
            <div className="ta-more-list">
              {[...others, ...news].map((a) => (
                <PortalLink
                  key={a.id}
                  screen={a.screen}
                  params={{ j: a.person, o: a.occurrence, s: a.support }}
                  className="tv-link"
                >
                  {a.title}
                  {!individual ? " · " + a.note : ""}
                  <Icon name="chevron_right" size={16} />
                </PortalLink>
              ))}
            </div>
          </details>
        )}
        {/* Ações lado a lado e do mesmo tamanho (padrão da P-02). */}
        <footer className={`ta-actions ${primary ? "" : "is-single"}`}>
          <PortalLink screen="P-03" params={journey} className="tv-btn tv-btn-ghost">
            <Icon name="auto_stories" size={18} />
            {individual ? "Abrir jornada" : "Jornada do grupo"}
          </PortalLink>
          {primary &&
            (primary.screen === "P-19" ? (
              <button
                type="button"
                className="tv-btn tv-btn-primary"
                aria-haspopup="dialog"
                onClick={() => planModal.open(journey)}
              >
                <Icon name={primary.icon} size={18} />
                {primary.label}
              </button>
            ) : primary.screen === "P-04" || primary.screen === "P-10" ? (
              <button
                type="button"
                className="tv-btn tv-btn-primary"
                aria-haspopup="dialog"
                onClick={() =>
                  lessonModal.open({
                    j: o.members[0],
                    o: o.id,
                    g: individual ? undefined : o.id,
                    substitution: primary.screen === "P-10",
                  })
                }
              >
                <Icon name={primary.icon} size={18} />
                {primary.label}
              </button>
            ) : (
              <PortalLink screen={primary.screen} params={primary.params} className="tv-btn tv-btn-primary">
                <Icon name={primary.icon} size={18} />
                {primary.label}
              </PortalLink>
            ))}
        </footer>
      </article>
      {lessonModal.modal}
      {planModal.modal}
    </li>
  );
}

export function AgendaView() {
  const { state, update } = usePortal();
  const lessonModal = useLessonModal();
  const date = state.professor.date || demoDate;
  const view = useDraft("agenda-view", { kind: "Todas" });
  const setDate = (next: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(next)) return;
    const normalized =
      new Date(next + "T12:00:00Z").getUTCDay() === 0 ? moveDay(next, 1) : next;
    try {
      update((s) => ({
        ...s,
        professor: { ...s.professor, date: normalized },
      }));
    } catch {}
  };
  // Retorno de um fluxo contextual: mesma posição da lista.
  useEffect(() => {
    const timers: number[] = [];
    try {
      const y = Number(sessionStorage.getItem(SCROLL_KEY));
      if (!y) return;
      sessionStorage.removeItem(SCROLL_KEY);
      [0, 60, 150, 300, 500].forEach((ms) =>
        timers.push(window.setTimeout(() => window.scrollTo(0, y), ms)),
      );
    } catch {}
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);
  // Aulas que o professor conduz (titular na data da aula ou substituto).
  const rows = teacherAgenda(state, schedule(state, occurrences), author);
  const week = weekdays(date);
  const kind = view.value.kind;
  const matchKind = (o: Occurrence) =>
    kind === "Todas" ||
    (kind === "Individual" ? o.kind === "Individual" : o.kind !== "Individual");
  const day = rows
    .filter((o) => o.date === date && matchKind(o))
    .sort((a, b) => a.time.localeCompare(b.time));
  const count = (d: string) =>
    rows.filter((o) => o.date === d && matchKind(o)).length;
  const subs = day.filter((o) => o.substitute && o.state !== "Cancelada");
  const pendingToday = day.flatMap((o) =>
    o.state === "Cancelada"
      ? []
      : lessonAttention(state, o).filter((a) => a.pending),
  );
  const cancelledCount = day.filter((o) => o.state === "Cancelada").length;
  const hoje = useHojeServidor();
  // "Próxima aula": a primeira aula agendada a partir do dia da agenda (data
  // de referência do Portal), sem relógio do navegador (AUD-04/05).
  const nextId = [...rows]
    .filter((o) => o.date >= demoDate)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .find((o) => o.state === "Agendada")?.id;
  const situacao = (o: Occurrence): Situacao =>
    o.state === "Cancelada"
      ? "cancelada"
      : o.state === "Realizada" || state.lessons.some((l) => l.occurrence === o.id)
        ? "realizada"
        : o.id === nextId
          ? "proxima"
          : "agendada";
  const porSituacao = (["realizada", "proxima", "agendada", "cancelada"] as Situacao[]).map(
    (k) => ({ key: k, label: SITUACAO[k].label, value: day.filter((o) => situacao(o) === k).length }),
  );
  const weekTotal = week.reduce((n, d) => n + count(d), 0);
  const maxDay = Math.max(1, ...week.map(count));
  const range = `${Number(week[0].slice(8))}${week[0].slice(5, 7) !== week[5].slice(5, 7) ? " de " + monthName(week[0]) : ""} a ${Number(week[5].slice(8))} de ${monthName(week[5])}`;
  return (
    <div className="ta-agenda ds-scope">
      <header className="tv-welcome ta-head">
        <div className="tv-welcome-text">
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? dayLabel(demoDate))}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Agenda
          </h1>
          <p className="tv-lead">
            Semana de {range}: <strong>{weekTotal === 1 ? "1 aula" : `${weekTotal} aulas`}</strong>. Organize o dia e
            acesse cada jornada no contexto da aula.
          </p>
          <div className="tv-welcome-actions ta-head-actions">
            <Dropdown
              label="Formato"
              icon="category"
              options={kinds.map(([k, label]) => ({
                value: k as string,
                label,
                count: rows.filter(
                  (o) =>
                    o.date === date &&
                    (k === "Todas" || (k === "Individual" ? o.kind === "Individual" : o.kind !== "Individual")),
                ).length,
              }))}
              value={kind}
              allValue="Todas"
              onChange={(k) => view.save({ kind: k })}
            />
          </div>
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
          <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
          <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
        </div>
      </header>

      {/* Semana: cada dia mostra a quantidade de aulas como uma barra. */}
      <section className="tv-card ta-week" aria-labelledby="ag-week-title">
        <div className="ta-week-head">
          <h2 id="ag-week-title">
            <Icon name="calendar_month" size={22} />
            <span>Semana de {range}</span>
          </h2>
          <div className="ta-week-nav">
            <button type="button" aria-label="Semana anterior" onClick={() => setDate(moveDay(week[0], -7))}>
              <Icon name="chevron_left" size={20} />
            </button>
            <DatePicker
              label="Consultar data"
              value={date}
              onChange={setDate}
              reference={demoDate}
              marks={count}
              isDisabled={(d) => new Date(d + "T12:00:00Z").getUTCDay() === 0}
            />
            <button type="button" aria-label="Próxima semana" onClick={() => setDate(moveDay(week[5], 2))}>
              <Icon name="chevron_right" size={20} />
            </button>
          </div>
        </div>
        <div className="ta-days" role="group" aria-label="Dias da semana">
          {week.map((d, i) => (
            <button
              type="button"
              key={d}
              aria-pressed={d === date}
              onClick={() => setDate(d)}
              style={{ ["--h" as string]: `${(count(d) / maxDay) * 100}%`, ["--i" as string]: i }}
              title={`${dayLabel(d)}: ${count(d) === 1 ? "1 aula" : count(d) + " aulas"}`}
            >
              {d === demoDate && <span className="ta-day-badge">Dia da agenda</span>}
              <span className="ta-day-wd d-only">{long(d)}</span>
              <span className="ta-day-wd m-only">{short(d)}</span>
              <strong>{Number(d.slice(8))}</strong>
              <span className="ta-day-bar" aria-hidden>
                <span />
              </span>
              <small>{count(d) === 1 ? "1 aula" : count(d) + " aulas"}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="tv-kpis" aria-label="Resumo do dia">
        <div className="tv-kpi tone-blue">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="music_note" size={22} />
          </span>
          <span className="tv-kpi-value">{day.length}</span>
          <span className="tv-kpi-label">{day.length === 1 ? "Aula no dia" : "Aulas no dia"}</span>
          <span className="tv-kpi-note">{capital(dayLabel(date))}</span>
        </div>
        <PortalLink screen="P-11" className="tv-kpi tone-coral">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="assignment_late" size={22} />
          </span>
          <span className="tv-kpi-value">{pendingToday.length}</span>
          <span className="tv-kpi-label">{pendingToday.length === 1 ? "Pendência" : "Pendências"}</span>
          <span className="tv-kpi-note">Ligadas às aulas do dia</span>
        </PortalLink>
        <div className="tv-kpi tone-yellow">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="swap_horiz" size={22} />
          </span>
          <span className="tv-kpi-value">{subs.length}</span>
          <span className="tv-kpi-label">{subs.length === 1 ? "Substituição" : "Substituições"}</span>
          <span className="tv-kpi-note">Aulas de outro titular</span>
        </div>
        <div className="tv-kpi tone-soft">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="event_busy" size={22} />
          </span>
          <span className="tv-kpi-value">{cancelledCount}</span>
          <span className="tv-kpi-label">{cancelledCount === 1 ? "Cancelada" : "Canceladas"}</span>
          <span className="tv-kpi-note">Sem registro pendente</span>
        </div>
      </section>

      <div className="ta-grid">
        <section
          className="tv-card ta-day"
          aria-labelledby="ag-day-title"
          onClickCapture={(e) => {
            if ((e.target as Element).closest("a"))
              try {
                sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
              } catch {}
          }}
        >
          <div className="tv-card-head">
            <div>
              <h2 id="ag-day-title">Cronograma do dia</h2>
              <p className="tv-card-sub">
                {capital(dayLabel(date))} · {day.length === 1 ? "1 aula" : day.length + " aulas"}
              </p>
            </div>
            <ul className="ts-legend" aria-label="Legenda das situações">
              {(["proxima", "agendada", "realizada", "cancelada"] as Situacao[]).map((k) => (
                <li key={k} className={`sit-${k}`}>
                  <span className="ts-legend-dot" aria-hidden />
                  {SITUACAO[k].label}
                </li>
              ))}
            </ul>
          </div>
          {day.length ? (
            <ol className="ta-timeline">
              {day.map((o, i) => (
                <Lesson key={o.id} o={o} sit={situacao(o)} index={i} />
              ))}
            </ol>
          ) : (
            <Empty>Nenhuma aula prevista para este dia.</Empty>
          )}
        </section>

        <aside className="ta-side" aria-label="Contexto do dia">
          <section className="tv-card ta-status" aria-labelledby="ag-ctx-day">
            <div className="tv-card-head">
              <div>
                <h2 id="ag-ctx-day">Situação do dia</h2>
                <p className="tv-card-sub">{day.length === 1 ? "1 aula" : day.length + " aulas"} no cronograma</p>
              </div>
            </div>
            {day.length > 0 ? (
              <SegmentedBar caption="Situação das aulas do dia" data={porSituacao} />
            ) : (
              <Empty>Sem aulas neste dia.</Empty>
            )}
            <ul className="ta-ctx-list">
              <li>
                <Icon name="assignment_late" size={18} />
                {pendingToday.length === 0
                  ? "Nenhuma pendência ligada às aulas do dia"
                  : pendingToday.length === 1
                    ? "1 pendência ligada às aulas do dia"
                    : pendingToday.length + " pendências ligadas às aulas do dia"}
              </li>
              <li>
                <Icon name="event_busy" size={18} />
                {cancelledCount === 0
                  ? "Nenhuma aula cancelada"
                  : cancelledCount === 1
                    ? "1 aula cancelada"
                    : cancelledCount + " aulas canceladas"}
              </li>
            </ul>
            <PortalLink screen="P-11" className="tv-link">
              Ver todas as pendências
              <Icon name="chevron_right" size={16} />
            </PortalLink>
          </section>
          {subs.map((o) => {
            const p = personById(o.members[0]);
            return (
              <section className="tv-card ta-sub" key={o.id} aria-label="Substituição do dia">
                <div className="ta-sub-head">
                  <span className="tv-chip is-muted">
                    <Icon name="swap_horiz" size={14} />
                    Substituição do dia
                  </span>
                  <span className="tv-card-sub">
                    {o.time}
                    {o.end ? " — " + o.end : ""}
                  </span>
                </div>
                <h2>Contexto da substituição</h2>
                <div className="ta-sub-person">
                  <strong>{p?.name}</strong>
                  <span>
                    {p?.instrument} · {p?.nucleus}
                  </span>
                  <small>Titular: {teacherOf(state, p || people[0])}</small>
                </div>
                {str(o.orientation) && (
                  <div className="ta-sub-block">
                    <p className="ta-sub-label">
                      <Icon name="lightbulb" size={16} />
                      Orientação da Coordenação
                    </p>
                    <p>{str(o.orientation)}</p>
                  </div>
                )}
                <p className="tv-card-sub">
                  A continuidade autorizada fica na P-10; o planejamento do titular é privado.
                </p>
                <button
                  type="button"
                  className="tv-btn tv-btn-primary"
                  aria-haspopup="dialog"
                  onClick={() => lessonModal.open({ j: o.members[0], o: o.id, substitution: true })}
                >
                  <Icon name="swap_horiz" size={18} />
                  Consultar substituição
                </button>
              </section>
            );
          })}
        </aside>
      </div>
      {lessonModal.modal}
    </div>
  );
}
