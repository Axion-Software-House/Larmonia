"use client";
import type { Occurrence } from "@/domain/models";
import { people } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Empty } from "@/components/molecules/section";
import { lessonAttention } from "@/components/organisms/agenda-list";

/**
 * P-01 · Aulas de hoje no padrão Stitch.
 * Mesmos dados, alertas e acessos da AgendaList compacta: o cartão é o
 * resumo de um bloco expansível com participantes, alertas e acesso à jornada.
 */
export function TodayLessons({ rows }: { rows: Occurrence[] }) {
  const { state } = usePortal();
  if (!rows.length) return <Empty>Nenhuma aula prevista para este dia.</Empty>;
  return (
    <div className="lp-lessons">
      {rows.map((o) => {
        const p = people.find((p) => p.id === o.members[0]);
        const title = o.kind === "Individual" ? p?.name : o.name;
        const relevant = lessonAttention(state, o);
        const pending = relevant.filter((x) => x.pending).length;
        const cancelled = o.state === "Cancelada";
        const flagged = !cancelled && relevant.length > 0;
        const target = {
          j: o.members[0],
          o: o.id,
          g: o.kind === "Individual" ? undefined : o.id,
        };
        return (
          <details
            className={`lp-lesson ${cancelled ? "is-cancelled" : ""} ${flagged ? "is-flagged" : ""}`}
            key={o.id}
          >
            <summary>
              <span className="lp-lesson-top">
                <span className="lp-lesson-when">
                  <span className="lp-lesson-time">
                    <Icon name="schedule" size={16} className="d-only" />
                    <time>
                      {o.time}
                      {o.end ? ` – ${o.end}` : ""}
                    </time>
                  </span>
                  <span className="lp-lesson-kind m-only">{o.kind}</span>
                </span>
                {cancelled ? (
                  <span className="lp-pill lp-pill-neutral">Cancelada</span>
                ) : (
                  <>
                    {o.room && <span className="lp-tag d-only">{o.room}</span>}
                    <Icon
                      name="more_vert"
                      size={18}
                      className="lp-lesson-more m-only"
                    />
                  </>
                )}
              </span>
              <span className="lp-lesson-body">
                <strong className="lp-lesson-title">{title}</strong>
                <span className="lp-lesson-meta">
                  {p?.instrument}
                  <span className="d-only"> · {o.kind}</span>
                  {o.room && <span className="m-only"> · {o.room}</span>}
                </span>
              </span>
              {!cancelled &&
                (pending > 0 || relevant.length > pending || o.substitute) && (
                  <span className="lp-lesson-chips">
                    {pending > 0 && (
                      <span className="lp-pill lp-pill-amber">
                        <span className="lp-dot d-only" aria-hidden />
                        <Icon name="warning" size={14} className="m-only" />
                        Pendência · {pending}
                      </span>
                    )}
                    {relevant.length > pending && (
                      <span className="lp-pill lp-pill-guidance">
                        <Icon name="lightbulb" size={12} className="d-only" />
                        <Icon name="star" size={14} className="m-only" />
                        Nova orientação
                      </span>
                    )}
                    {o.substitute && (
                      <span className="lp-pill lp-pill-swap">
                        <Icon name="swap_horiz" size={13} />
                        Aula de substituição
                      </span>
                    )}
                  </span>
                )}
              {cancelled && o.substitute && (
                <span className="lp-lesson-chips">
                  <span className="lp-pill lp-pill-swap">
                    <Icon name="swap_horiz" size={13} />
                    Aula de substituição
                  </span>
                </span>
              )}
            </summary>
            <div className="lp-lesson-details">
              {o.kind !== "Individual" && (
                <div className="lp-lesson-participants">
                  <span className="lp-label">Participantes</span>
                  {o.members.map((id) => (
                    <PortalLink key={id} screen="P-03" params={{ j: id }}>
                      {people.find((p) => p.id === id)?.name}
                    </PortalLink>
                  ))}
                </div>
              )}
              {relevant.length > 0 && !cancelled && (
                <div className="lp-lesson-attention">
                  <span className="lp-label">Precisa da sua atenção</span>
                  {relevant.map((a) => (
                    <PortalLink
                      key={a.id}
                      screen={a.screen}
                      params={{ j: a.person, o: a.occurrence, s: a.support }}
                    >
                      {a.title}
                      {o.kind !== "Individual" ? " · " + a.note : ""}
                      <Icon name="chevron_right" size={16} />
                    </PortalLink>
                  ))}
                </div>
              )}
              <PortalLink
                screen={o.substitute && !cancelled ? "P-10" : "P-03"}
                params={target}
                className="lp-btn lp-btn-tonal"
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
