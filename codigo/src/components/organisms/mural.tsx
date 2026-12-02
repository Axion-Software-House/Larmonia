"use client";
import { CalendarDays, Megaphone, Users } from "lucide-react";
import { calendarOffers, personById } from "@/data/catalog";
import { list, str } from "@/domain/records";
import { usePortal } from "@/infrastructure/portal-provider";
import { Button } from "@/components/atoms/button";
import { PortalLink } from "@/components/atoms/portal-link";
import { Section } from "@/components/molecules/section";
import { publications, activePublication } from "@/domain/mural";
import { author } from "@/domain/records";
import { Icon } from "@/components/atoms/icon";
import { presentationMatches } from "@/domain/recital";
import { setAvailability } from "@/domain/shared-rules";
import {
  staffRecord,
  staffStatus,
} from "@/domain/encounter-flow";
/** Apresentação por categoria editorial (só aparência; o conteúdo vem da publicação). */
function muralKind(category: string) {
  if (/forma/i.test(category))
    return { kind: "formacao", icon: "school", mobileIcon: "psychology" };
  if (/recital/i.test(category))
    return { kind: "recital", icon: "theater_comedy", mobileIcon: "festival" };
  if (/encontro|conjunto/i.test(category))
    return { kind: "encontros", icon: "groups", mobileIcon: "groups" };
  if (/comunicad|aviso|institucional/i.test(category))
    return { kind: "comunicado", icon: "article", mobileIcon: "campaign" };
  return { kind: "outro", icon: "campaign", mobileIcon: "campaign" };
}
export function Mural() {
  const { state } = usePortal();
  const rows = publications(state)
    .filter((p) => activePublication(p, author))
    .sort(
      (a, b) =>
        Number(b.priority === "Destaque") - Number(a.priority === "Destaque") ||
        Number(a.order || 0) - Number(b.order || 0) ||
        a.key.localeCompare(b.key),
    );
  if (!rows.length) return null;
  return (
    <section className="lp-mural" aria-labelledby="mural-title">
      <div className="lp-mural-head">
        <div className="lp-block-title">
          <span className="lp-round-icon is-neutral d-only" aria-hidden>
            <Icon name="campaign" size={18} />
          </span>
          <Icon
            name="auto_stories"
            size={22}
            className="lp-block-icon is-muted m-only"
          />
          <h2 id="mural-title">Mural Larmonia</h2>
        </div>
        <p className="d-only">
          Informações institucionais, eventos pedagógicos e comunicados da
          escola
        </p>
      </div>
      <div className="lp-mural-grid">
        {rows.map((p) => {
          const k = muralKind(str(p.category));
          return (
            <article className={`lp-mural-card kind-${k.kind}`} key={p.key}>
              <div className="lp-mural-top">
                <span className="lp-mural-icon" aria-hidden>
                  <Icon name={k.icon} size={20} className="d-only" />
                  <Icon name={k.mobileIcon} size={20} className="m-only" />
                </span>
                <span className="lp-mural-heading">
                  <span className="lp-mural-tag">{str(p.category)}</span>
                  <h3>{str(p.title)}</h3>
                </span>
              </div>
              <p className="lp-mural-text">{str(p.description)}</p>
              {p.cta && p.destination ? (
                <a className="lp-mural-cta" href={str(p.destination)}>
                  <span>{str(p.cta)}</span>
                  <Icon name="arrow_forward" size={16} />
                </a>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
/** Operational actions stay available even when there are no publications. */
export function ParticipationProgramming() {
  const { state, update, notice } = usePortal();
  return (
    <Section
      title={
        <>
          <Megaphone size={21} />
          Programação e participações
        </>
      }
      className="mural"
    >
      <div className="mural-grid">
        <details className="mural-tile">
          <summary>
            <CalendarDays aria-hidden />
            <strong>Recital Larmonia 2026</strong>
            <small>9 a 11 de outubro</small>
            <span>Ver informações</span>
          </summary>
          <div>
            <p>Sesc Cajuína · acompanhe as participações e a preparação.</p>
            <PortalLink screen="P-07" params={{ j: state.person }}>
              Consultar experiência do aluno
            </PortalLink>
            {list(state.indications)
              .filter(
                (i) =>
                  i.type === "Recital / apresentação" &&
                  i.participation === "Confirmada",
              )
              .map((i) => (
                <article key={str(i.id)}>
                  <h3>{personById(str(i.person))?.name}</h3>
                  {list(state.presentations)
                    .filter((p) => presentationMatches(p, i))
                    .map((p) => (
                      <p key={str(p.id)}>
                        {str(p.song)} · {str(p.duration)}s · {str(p.formation)}
                      </p>
                    ))}
                  <PortalLink screen="P-07" params={{ j: str(i.person) }}>
                    Consultar preparação
                  </PortalLink>
                </article>
              ))}
          </div>
        </details>
        <details className="mural-tile">
          <summary>
            <Users aria-hidden />
            <strong>Encontros Musicais</strong>
            <small>Datas e disponibilidade</small>
            <span>Consultar programação</span>
          </summary>
          <div>
            {calendarOffers.map((o) => (
              <article key={o.id}>
                <h3>{o.title}</h3>
                <p>
                  {o.date} · {o.time}
                </p>
                <small>
                  {staffStatus(staffRecord(state, String(o.id), author))}
                </small>
                <div className="inline-actions">
                  {["Disponível", "Indisponível"].map((a, i) => (
                    <Button
                      key={a}
                      aria-pressed={state.availability[o.id] === a}
                      onClick={() => {
                        try {
                          // CT-03: resposta por professor; após a confirmação, vira sinalização.
                          update((s) => setAvailability(s, String(o.id), a));
                          notice("Disponibilidade registrada.");
                        } catch {}
                      }}
                    >
                      {i ? "Não posso" : "Posso participar"}
                    </Button>
                  ))}
                </div>
              </article>
            ))}
            <small>
              A coordenação confirma a escala após receber as disponibilidades.
            </small>
          </div>
        </details>
      </div>
    </Section>
  );
}
