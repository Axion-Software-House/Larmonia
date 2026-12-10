"use client";
import type { Attention, Occurrence } from "@/domain/models";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Empty } from "@/components/molecules/section";

/**
 * P-01 · Linha do tempo das aulas do dia (mesmos dados e alertas da
 * `TodayLessons`). O ponto mostra a situação com cor E texto: aula prevista,
 * com pendência ou cancelada. Cada aula abre a jornada do aluno ou da turma.
 */
export function DayTimeline({
  rows,
  attention,
  personOf,
}: {
  rows: Occurrence[];
  /** Itens de atenção da aula (mesma fonte da P-11). */
  attention: (o: Occurrence) => Attention[];
  personOf: (id: string) => { name: string; instrument?: string } | undefined;
}) {
  if (!rows.length) return <Empty>Nenhuma aula prevista para este dia.</Empty>;
  return (
    <ol className="tv-timeline">
      {rows.map((o, i) => {
        const p = personOf(o.members[0]);
        const title = o.kind === "Individual" ? p?.name : o.name;
        const relevant = attention(o);
        const pending = relevant.filter((x) => x.pending).length;
        const cancelled = o.state === "Cancelada";
        const status = cancelled ? "cancelled" : pending ? "pending" : "ok";
        return (
          <li
            key={o.id}
            className={`tv-slot is-${status}`}
            style={{ ["--i" as string]: i }}
          >
            <time className="tv-slot-time">
              <strong>{o.time}</strong>
              {o.end && <span>{o.end}</span>}
            </time>
            <span className="tv-slot-dot" aria-hidden />
            <PortalLink
              screen="P-03"
              params={{ j: o.members[0], o: o.id, g: o.kind === "Individual" ? undefined : o.id }}
              className="tv-slot-card"
            >
              <span className="tv-slot-main">
                <strong>{title}</strong>
                <span>
                  {p?.instrument ? `${p.instrument} · ` : ""}
                  {o.kind}
                  {o.room ? ` · ${o.room}` : ""}
                </span>
              </span>
              <span className="tv-slot-tags">
                {cancelled && <span className="tv-chip is-muted">Cancelada</span>}
                {!cancelled && pending > 0 && (
                  <span className="tv-chip is-coral">
                    <Icon name="edit_note" size={14} />
                    {pending === 1 ? "1 pendência" : `${pending} pendências`}
                  </span>
                )}
                {!cancelled && relevant.length > pending && (
                  <span className="tv-chip is-blue">
                    <Icon name="lightbulb" size={14} />
                    Nova orientação
                  </span>
                )}
                {o.substitute && (
                  <span className="tv-chip is-muted">
                    <Icon name="swap_horiz" size={14} />
                    Substituição
                  </span>
                )}
              </span>
              <Icon name="chevron_right" size={18} className="tv-slot-go" />
            </PortalLink>
          </li>
        );
      })}
    </ol>
  );
}
