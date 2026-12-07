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
  if (/forma/i.test(category)) return { kind: "formacao", icon: "school" };
  if (/recital/i.test(category)) return { kind: "recital", icon: "theater_comedy" };
  if (/encontro|conjunto/i.test(category)) return { kind: "encontros", icon: "groups" };
  if (/evento|festival|semana|apresenta/i.test(category)) return { kind: "evento", icon: "celebration" };
  if (/comunicad|aviso|institucional/i.test(category)) return { kind: "comunicado", icon: "campaign" };
  return { kind: "outro", icon: "campaign" };
}
function MuralCta({ p }: { p: Record<string, unknown> }) {
  return p.cta && p.destination ? (
    <a className="th-mural-cta" href={str(p.destination)}>
      <span>{str(p.cta)}</span>
      <Icon name="arrow_forward" size={16} />
    </a>
  ) : null;
}
/**
 * P-01 · Mural Larmonia (ESC-38): o que está acontecendo na escola, publicado
 * pela Coordenação ou pela Direção. Vigência, público e ordem pelas regras de
 * `domain/mural.ts`; a primeira publicação vira o destaque.
 */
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
  const [featured, ...others] = rows;
  return (
    <section className="th-mural" aria-labelledby="mural-title">
      <header className="th-section-head">
        <span className="th-section-icon" aria-hidden>
          <Icon name="campaign" size={22} />
        </span>
        <div>
          <h2 id="mural-title">Mural Larmonia</h2>
          <p>Recitais, eventos e comunicados da escola</p>
        </div>
      </header>
      {!featured && (
        <p className="th-mural-empty">Nenhuma novidade no mural por enquanto.</p>
      )}
      {featured && (
        <article className={`th-mural-feature kind-${muralKind(str(featured.category)).kind}`}>
          <span className="th-mural-tag">{str(featured.category)}</span>
          <h3>{str(featured.title)}</h3>
          <p>{str(featured.description)}</p>
          <MuralCta p={featured} />
        </article>
      )}
      {others.length > 0 && (
        <div className="th-mural-list">
          {others.map((p) => {
            const k = muralKind(str(p.category));
            return (
              <article className={`th-mural-card kind-${k.kind}`} key={p.key}>
                <div className="th-mural-top">
                  <span className="th-mural-icon" aria-hidden>
                    <Icon name={k.icon} size={20} />
                  </span>
                  <span className="th-mural-tag">{str(p.category)}</span>
                </div>
                <h3>{str(p.title)}</h3>
                <p>{str(p.description)}</p>
                <MuralCta p={p} />
              </article>
            );
          })}
        </div>
      )}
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
