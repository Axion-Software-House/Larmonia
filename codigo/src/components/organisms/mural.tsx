"use client";
import { CalendarDays, Megaphone, Users } from "lucide-react";
import { calendarOffers, personById } from "@/data/catalog";
import { list, str } from "@/domain/records";
import { usePortal } from "@/infrastructure/portal-provider";
import { Button } from "@/components/atoms/button";
import { PortalLink } from "@/components/atoms/portal-link";
import { Section } from "@/components/molecules/section";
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
/** Só caminho interno do Portal ou endereço https (nunca `javascript:`). */
const destinoSeguro = (d: string) => (/^\/(?!\/)/.test(d) || /^https:\/\//i.test(d) ? d : "");
function MuralCta({ p }: { p: MuralItem }) {
  const destino = destinoSeguro(p.destination ?? "");
  return p.cta && destino ? (
    <a className="tv-mural-cta" href={destino}>
      <span>{p.cta}</span>
      <Icon name="arrow_forward" size={16} />
    </a>
  ) : null;
}
/** Publicação do mural pronta para exibir (vigência, público e ordem já aplicados). */
export interface MuralItem {
  key: string;
  category: string;
  title: string;
  description: string;
  priority: string;
  cta?: string | null;
  destination?: string | null;
}
/**
 * P-01 · Mural Larmonia (ESC-38): o que está acontecendo na escola, publicado
 * pela Coordenação ou pela Direção. Vigência, público e ordem vêm do servidor
 * (`GET /api/professor/mural/`); a primeira publicação ganha mais espaço.
 */
export function Mural({ rows }: { rows: MuralItem[] }) {
  return (
    <section className="tv-mural" aria-labelledby="mural-title">
      <div className="tv-card-head">
        <div>
          <h2 id="mural-title">Mural Larmonia</h2>
          <p className="tv-card-sub">Recitais, eventos e comunicados da escola</p>
        </div>
      </div>
      {!rows.length ? (
        <div className="tv-mural-empty" role="status">
          <span className="tv-mural-empty-icon" aria-hidden>
            <Icon name="campaign" size={26} />
          </span>
          <div>
            <strong>Nenhuma novidade no mural por enquanto</strong>
            <p>
              Quando a Coordenação ou a Direção publicarem recitais, eventos ou
              comunicados, eles aparecem aqui.
            </p>
          </div>
          <span className="tv-mural-empty-dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        </div>
      ) : (
        <div className="tv-mural-grid">
          {rows.map((p, i) => {
            const k = muralKind(p.category);
            const featured = i === 0;
            return (
              <article
                className={`tv-mural-card kind-${k.kind} ${featured ? "is-featured" : ""}`}
                key={p.key}
                style={{ ["--i" as string]: i }}
              >
                <div className="tv-mural-top">
                  <span className="tv-mural-icon" aria-hidden>
                    <Icon name={k.icon} size={featured ? 26 : 20} />
                  </span>
                  <span className="tv-mural-tag">{p.category}</span>
                  {p.priority === "Destaque" && (
                    <span className="tv-mural-star">
                      <Icon name="star" size={14} />
                      Destaque
                    </span>
                  )}
                </div>
                <h3>{p.title}</h3>
                <p>{p.description}</p>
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
