"use client";
/**
 * P-18 · Agenda — composição Stitch final (as referências internas "p09_agenda"
 * pertencem à P-18). Organiza a rotina de segunda a sábado; não mede
 * produtividade. Ocorrências e estados vêm de schedule(); pendências de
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
import { RecordTitle, SoftChip } from "@/components/molecules/record-layout";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";

const kinds = [
  ["Todas", "Todas"],
  ["Individual", "Individual"],
  ["Coletivas", "Turmas e duplas"],
] as const;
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
const monthName = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { month: "long" });

function Lesson({ o }: { o: Occurrence }) {
  const { state } = usePortal();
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
  return (
    <article
      className={`lp-rec-card lp-ag-item ${cancelled ? "is-cancelled" : ""} ${o.substitute && !cancelled ? "is-sub" : ""}`}
    >
      <div
        className="lp-ag-time"
        aria-label={`Das ${o.time} às ${o.end || ""}`}
      >
        {cancelled ? <s>{o.time}</s> : <strong>{o.time}</strong>}
        {o.end && <span>{o.end}</span>}
        <Icon
          name={
            cancelled
              ? "block"
              : o.substitute
                ? "swap_horiz"
                : lesson || o.state === "Realizada"
                  ? "task_alt"
                  : "schedule"
          }
          size={18}
        />
      </div>
      <div className="lp-ag-body">
        <div className="lp-ag-tags">
          {cancelled && (
            <span className="lp-ag-tag tone-neutral">
              <Icon name="event_busy" size={14} />
              Aula cancelada
            </span>
          )}
          {o.substitute && !cancelled && (
            <span className="lp-ag-tag tone-amber">
              <Icon name="swap_horiz" size={14} />
              Aula de substituição
            </span>
          )}
          {pending.length > 0 && (
            <span className="lp-ag-tag tone-amber">
              <Icon name="assignment_late" size={14} />
              {pending.length === 1
                ? pending[0].title
                : `${pending.length} pendências`}
            </span>
          )}
          {news.length > 0 && (
            <span className="lp-ag-tag tone-blue">
              <Icon name="chat" size={14} />
              Nova orientação
            </span>
          )}
          {lesson && !cancelled && (
            <span className="lp-ag-tag tone-neutral">
              <Icon name="done_all" size={14} />
              Registro concluído
            </span>
          )}
          {plan && !cancelled && (
            <span className="lp-ag-tag tone-neutral">
              <Icon name="task_alt" size={14} />
              Planejamento disponível
            </span>
          )}
        </div>
        <h3 className="lp-ag-title">{cancelled ? <s>{title}</s> : title}</h3>
        <p className="lp-ag-sub">
          {p?.instrument} · {o.kind}
          {o.room ? " · " + o.room : ""}
          {o.substitute && !cancelled ? (
            <span className="lp-ag-titular">
              {" "}
              (aluno de {teacherOf(state, p || people[0])})
            </span>
          ) : null}
        </p>
        {!individual && (
          <details className="lp-ag-more">
            <summary>
              Participantes ({o.members.length})
              <Icon name="expand_more" size={16} />
            </summary>
            <div className="lp-ag-members">
              {o.members.map((id) => (
                <PortalLink
                  key={id}
                  screen="P-03"
                  params={{ j: id }}
                  className="lp-link"
                >
                  {personById(id)?.name}
                </PortalLink>
              ))}
            </div>
          </details>
        )}
        {(others.length > 0 || news.length > 0) && (
          <details className="lp-ag-more">
            <summary>
              Precisa da sua atenção ({others.length + news.length})
              <Icon name="expand_more" size={16} />
            </summary>
            <div className="lp-ag-members">
              {[...others, ...news].map((a) => (
                <PortalLink
                  key={a.id}
                  screen={a.screen}
                  params={{ j: a.person, o: a.occurrence, s: a.support }}
                  className="lp-link"
                >
                  {a.title}
                  {!individual ? " · " + a.note : ""}
                  <Icon name="chevron_right" size={16} />
                </PortalLink>
              ))}
            </div>
          </details>
        )}
        <div className="lp-ag-actions">
          <PortalLink screen="P-03" params={journey} className="lp-link">
            {individual ? "Abrir jornada" : "Abrir jornada do grupo"}
            <Icon name="arrow_forward" size={16} />
          </PortalLink>
          {primary && (
            <PortalLink
              screen={primary.screen}
              params={primary.params}
              className="lp-rec-primary lp-ag-primary"
            >
              <Icon name={primary.icon} size={18} />
              {primary.label}
            </PortalLink>
          )}
        </div>
      </div>
    </article>
  );
}

export function AgendaView() {
  const { state, update } = usePortal();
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
  const range = `${Number(week[0].slice(8))}${week[0].slice(5, 7) !== week[5].slice(5, 7) ? " de " + monthName(week[0]) : ""} a ${Number(week[5].slice(8))} de ${monthName(week[5])}`;
  return (
    <div className="lp-rec lp-rec-ag ds-scope">
      <RecordTitle
        title="Agenda"
        chip={
          <SoftChip tone="blue" dot>
            Rotina pedagógica
          </SoftChip>
        }
        lead="Organize o dia e acesse cada jornada no contexto da aula."
        side={
          <div className="lp-ag-head-actions">
            <div
              className="lp-ag-seg"
              role="group"
              aria-label="Filtrar por formato"
            >
              {kinds.map(([k, label]) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={kind === k}
                  onClick={() => view.save({ kind: k })}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="lp-rec-soft-button"
              onClick={() => setDate(demoDate)}
            >
              <Icon name="today" size={18} />
              <span className="lp-ag-today-label">Hoje</span>
            </button>
          </div>
        }
      />
      <section
        className="lp-rec-card lp-ag-week"
        aria-labelledby="ag-week-title"
      >
        <div className="lp-ag-week-head">
          <span className="lp-ag-week-icon d-only" aria-hidden>
            <Icon name="calendar_month" size={22} />
          </span>
          <h2 id="ag-week-title">
            <span className="d-only">Semana de {range}</span>
            <span className="m-only">{dayLabel(date)}</span>
          </h2>
          <div className="lp-ag-week-nav">
            <button
              type="button"
              aria-label="Semana anterior"
              onClick={() => setDate(moveDay(week[0], -7))}
            >
              <Icon name="chevron_left" size={20} />
            </button>
            <label className="lp-ag-date">
              <span className="visually-hidden">Consultar data</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <button
              type="button"
              aria-label="Próxima semana"
              onClick={() => setDate(moveDay(week[5], 2))}
            >
              <Icon name="chevron_right" size={20} />
            </button>
          </div>
        </div>
        <div className="lp-ag-days" role="group" aria-label="Dias da semana">
          {week.map((d) => (
            <button
              type="button"
              key={d}
              aria-pressed={d === date}
              onClick={() => setDate(d)}
            >
              {d === demoDate && <span className="lp-ag-today">Hoje</span>}
              <span className="lp-ag-wd d-only">{long(d)}</span>
              <span className="lp-ag-wd m-only">{short(d)}</span>
              <strong>{Number(d.slice(8))}</strong>
              <small className="d-only">
                {count(d) === 1 ? "1 aula" : count(d) + " aulas"}
              </small>
              {count(d) > 0 && (
                <span className="lp-ag-dot m-only" aria-hidden />
              )}
            </button>
          ))}
        </div>
      </section>

      <div className="lp-rec-grid lp-ag-grid">
        <section
          className="lp-rec-main"
          aria-labelledby="ag-day-title"
          onClickCapture={(e) => {
            if ((e.target as Element).closest("a"))
              try {
                sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
              } catch {}
          }}
        >
          <div className="lp-ag-day-head">
            <h2 id="ag-day-title">
              <span className="lp-dot tone-orange" aria-hidden />
              <span className="lp-ag-cap d-only">{dayLabel(date)}</span>
              <span className="m-only">Cronograma do dia</span>
            </h2>
            <span className="lp-rec-muted">
              {day.length === 1 ? "1 aula" : day.length + " aulas"}
            </span>
          </div>
          {day.length ? (
            <div className="lp-ag-list">
              {day.map((o) => (
                <Lesson key={o.id} o={o} />
              ))}
            </div>
          ) : (
            <Empty>Nenhuma aula prevista para este dia.</Empty>
          )}
        </section>
        <aside className="lp-rec-side" aria-label="Contexto do dia">
          {subs.map((o) => {
            const p = personById(o.members[0]);
            return (
              <section
                className="lp-rec-card lp-ag-ctx is-sub"
                key={o.id}
                aria-label="Substituição do dia"
              >
                <div className="lp-ag-ctx-head">
                  <span className="lp-ag-tag tone-amber">
                    Substituição do dia
                  </span>
                  <span className="lp-rec-muted">
                    {o.time}
                    {o.end ? " — " + o.end : ""}
                  </span>
                </div>
                <h2>Contexto da substituição</h2>
                <div className="lp-ag-ctx-person">
                  <strong>{p?.name}</strong>
                  <span>
                    {p?.instrument} · {p?.nucleus}
                  </span>
                  <small>Titular: {teacherOf(state, p || people[0])}</small>
                </div>
                {str(o.orientation) && (
                  <div className="lp-ag-ctx-block">
                    <p className="lp-ag-ctx-label">
                      <Icon name="lightbulb" size={16} />
                      Orientação da Coordenação
                    </p>
                    <p>{str(o.orientation)}</p>
                  </div>
                )}
                <p className="lp-rec-muted">
                  A continuidade autorizada fica na P-10; o planejamento do
                  titular é privado.
                </p>
                <PortalLink
                  screen="P-10"
                  params={{ j: o.members[0], o: o.id }}
                  className="lp-rec-primary lp-ag-ctx-go"
                >
                  <Icon name="swap_horiz" size={18} />
                  Consultar substituição
                </PortalLink>
              </section>
            );
          })}
          <section
            className="lp-rec-card lp-ag-ctx is-day"
            aria-labelledby="ag-ctx-day"
          >
            <h2 id="ag-ctx-day">Neste dia</h2>
            <ul className="lp-ag-ctx-list">
              <li>
                <Icon name="assignment_late" size={18} />
                {pendingToday.length === 0
                  ? "Nenhuma pendência ligada às aulas do dia"
                  : pendingToday.length === 1
                    ? "1 pendência ligada às aulas do dia"
                    : pendingToday.length +
                      " pendências ligadas às aulas do dia"}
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
            <PortalLink screen="P-11" className="lp-link">
              Ver todas as pendências
              <Icon name="chevron_right" size={16} />
            </PortalLink>
          </section>
        </aside>
      </div>
    </div>
  );
}
