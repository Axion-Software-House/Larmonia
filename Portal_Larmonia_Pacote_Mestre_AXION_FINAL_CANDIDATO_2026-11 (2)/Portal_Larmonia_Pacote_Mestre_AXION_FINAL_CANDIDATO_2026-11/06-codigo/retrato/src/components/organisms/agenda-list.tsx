"use client";
import { ChevronRight } from "lucide-react";
import type { Occurrence, PortalState } from "@/domain/models";
import { people } from "@/data/catalog";
import { author } from "@/domain/records";
import { teacherAttention } from "@/domain/responsibility";
import { usePortal } from "@/infrastructure/portal-provider";
import { PortalLink } from "@/components/atoms/portal-link";
import { Badge } from "@/components/atoms/badge";
import { Empty } from "@/components/molecules/section";
/**
 * Itens de atenção ligados a uma ocorrência (mesma regra usada na Agenda),
 * só os do professor: a aula que ele conduz e as Jornadas dele.
 */
export function lessonAttention(state: PortalState, o: Occurrence) {
  return teacherAttention(state, people, [o], author).filter(
    (a) =>
      a.occurrence === o.id ||
      (!a.occurrence && a.person && o.members.includes(a.person)),
  );
}
export function AgendaList({
  rows,
  compact = false,
}: {
  rows: Occurrence[];
  compact?: boolean;
}) {
  const { state } = usePortal();
  if (!rows.length) return <Empty>Nenhuma aula prevista para este dia.</Empty>;
  return (
    <div className="agenda-list">
      {rows.map((o) => {
        const p = people.find((p) => p.id === o.members[0]);
        const title = o.kind === "Individual" ? p?.name : o.name;
        const relevant = lessonAttention(state, o);
        const cancelled = o.state === "Cancelada";
        const target = {
          j: o.members[0],
          o: o.id,
          g: o.kind === "Individual" ? undefined : o.id,
        };
        return (
          <details
            className={`agenda-item ${cancelled ? "cancelled" : ""}`}
            key={o.id}
          >
            <summary>
              <time>
                {o.time}
                <small>{o.end}</small>
              </time>
              <span className="agenda-summary">
                <strong>{title}</strong>
                <span>
                  {p?.instrument} · {o.kind}
                </span>
                <span className="badges">
                  {cancelled ? (
                    <Badge tone="neutral">Cancelada</Badge>
                  ) : (
                    <>
                      {relevant.some((x) => x.pending) && (
                        <Badge tone="amber">
                          Pendência · {relevant.filter((x) => x.pending).length}
                        </Badge>
                      )}
                      {relevant.some((x) => !x.pending) && (
                        <Badge>Nova orientação</Badge>
                      )}
                    </>
                  )}
                  {o.substitute && <Badge>Aula de substituição</Badge>}
                </span>
              </span>
              <ChevronRight size={18} aria-hidden />
            </summary>
            <div className="agenda-details">
              {!compact && (
                <p>
                  {o.room || "Sala a confirmar"} · {o.state}
                </p>
              )}
              {o.kind !== "Individual" && (
                <div className="participants">
                  {o.members.map((id) => (
                    <PortalLink key={id} screen="P-03" params={{ j: id }}>
                      {people.find((p) => p.id === id)?.name}
                    </PortalLink>
                  ))}
                </div>
              )}
              {relevant.length > 0 && !cancelled && (
                <div className="agenda-attention">
                  <h3>Precisa da sua atenção</h3>
                  {relevant.map((a) => (
                    <PortalLink
                      key={a.id}
                      screen={a.screen}
                      params={{ j: a.person, o: a.occurrence, s: a.support }}
                    >
                      {a.title}
                      {o.kind !== "Individual" ? " · " + a.note : ""}
                      <ChevronRight size={16} />
                    </PortalLink>
                  ))}
                </div>
              )}
              <PortalLink
                screen={o.substitute && !cancelled ? "P-10" : "P-03"}
                params={target}
                className="button secondary"
              >
                {o.substitute && !cancelled
                  ? "Consultar substituição"
                  : "Abrir jornada"}
              </PortalLink>
            </div>
          </details>
        );
      })}
    </div>
  );
}
