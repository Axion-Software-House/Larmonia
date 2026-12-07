"use client";
import { people, occurrences, demoDate } from "@/data/catalog";
import { dayLabel, schedule } from "@/domain/selectors";
import { author } from "@/domain/records";
import { teacherAgenda, teacherAttention } from "@/domain/responsibility";
import { usePortal } from "@/infrastructure/portal-provider";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Mural } from "@/components/organisms/mural";
import { TodayLessons } from "@/components/organisms/today-lessons";
import { Icon } from "@/components/atoms/icon";
import type { Attention } from "@/domain/models";
import catalog from "@/data/screen-catalog.json";
/** Rótulos de apresentação por tipo de item (derivados da tela de destino). */
function attentionKind(a: Attention) {
  if (!a.pending)
    return {
      icon: "mark_email_unread",
      mobileIcon: "tips_and_updates",
      tone: "blue",
      tag: "Orientação",
      action: "Abrir orientação",
      short: "Acessar",
    };
  if (a.screen === "P-04" || a.screen === "P-10")
    return {
      icon: "edit_note",
      tone: "orange",
      tag: "Aula",
      short: "Registrar",
    };
  if (a.id.startsWith("reply-"))
    return {
      icon: "chat_bubble",
      tone: "yellow",
      tag:
        a.title === "Complementar pedido" ? "Complemento" : "Retorno esperado",
      short: a.title === "Complementar pedido" ? "Complementar" : "Responder",
    };
  if (a.screen === "P-09")
    return {
      icon: "description",
      tone: "orange",
      tag: "Relatório",
      short: "Abrir",
    };
  if (a.screen === "P-08")
    return {
      icon: "map",
      tone: "orange",
      tag: "Nivelamento",
      short: "Revisar",
    };
  if (a.screen === "P-05")
    return {
      icon: "auto_awesome",
      tone: "orange",
      tag: "Momento Atual",
      short: "Revisar",
    };
  if (a.screen === "P-07")
    return {
      icon: "music_note",
      tone: "orange",
      tag: "Experiência",
      short: "Informar",
    };
  return { icon: "assignment_late", tone: "orange", tag: "", short: "Abrir" };
}
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
export function ProfessorHome({ title }: { title: string }) {
  const { state } = usePortal();
  // Só o que é do professor: aulas que ele conduz e Jornadas sob a
  // titularidade dele (AUD-01; regra única em domain/responsibility.ts).
  const scheduled = schedule(state, occurrences);
  const rows = teacherAgenda(state, scheduled, author);
  const items = teacherAttention(state, people, scheduled, author);
  const shown = [
    ...items.filter((a) => a.pending).slice(0, 3),
    ...items.filter((a) => !a.pending).slice(0, 1),
  ];
  const today = rows.filter((o) => o.date === demoDate);
  const lessonsToday = today.filter((o) => o.state !== "Cancelada").length;
  const pendingCount = items.filter((a) => a.pending).length;
  const guidanceCount = items.filter((a) => !a.pending).length;
  const purpose = catalog.find((s) => s.id === "P-01")?.purpose;
  // O primeiro item vira o cartão "Próxima ação"; a lista mostra os demais,
  // assim os mesmos itens continuam acessíveis sem aparecer duas vezes.
  const next = shown[0];
  const rest = shown.slice(1);
  const [nextName, ...nextMeta] = (next?.note || "").split(" · ");
  const day = dayLabel(demoDate);
  return (
    <div className="th-home">
      {/* Boas-vindas nas cores da marca, com o resumo do dia. */}
      <header className="th-hero">
        <span className="th-hero-aurora" aria-hidden>
          <i />
          <i />
        </span>
        <img
          className="th-hero-star"
          src="/marca/marca-estrela.png"
          alt=""
          aria-hidden
          width="640"
          height="640"
        />
        <div className="th-hero-text">
          <p className="th-hero-date">
            <Icon name="calendar_month" size={18} />
            <span>{day}</span>
          </p>
          <h1 id="page-title" tabIndex={-1}>
            {title}
          </h1>
          {purpose && <p className="th-hero-lead">{purpose}</p>}
        </div>
        <nav className="th-hero-stats" aria-label="Resumo do dia">
          <PortalLink screen="P-18" className="th-stat">
            <strong>{lessonsToday}</strong>
            <span>{lessonsToday === 1 ? "aula hoje" : "aulas hoje"}</span>
          </PortalLink>
          <PortalLink screen="P-11" className="th-stat is-pending">
            <strong>{pendingCount}</strong>
            <span>{pendingCount === 1 ? "pendência" : "pendências"}</span>
          </PortalLink>
          <PortalLink screen="P-12" className="th-stat">
            <strong>{guidanceCount}</strong>
            <span>{guidanceCount === 1 ? "nova orientação" : "novas orientações"}</span>
          </PortalLink>
        </nav>
      </header>

      <div className="th-grid">
        <div className="th-main">
          <Mural />
          <section className="th-card th-attention" aria-labelledby="attention-title">
            <div className="th-card-head">
              <h2 id="attention-title">
                <Icon name="assignment_late" size={20} />
                Precisa da sua atenção
                <span className="th-count" aria-label={plural(items.length, "item", "itens")}>
                  {items.length}
                </span>
              </h2>
            </div>
            <div className="th-attention-list">
              {rest.map((a) => {
                const k = attentionKind(a);
                return (
                  <PortalLink
                    key={a.id}
                    screen={a.screen}
                    params={{ j: a.person, o: a.occurrence, s: a.support }}
                    className={`th-attention-item tone-${k.tone}`}
                  >
                    <span className="th-attention-icon" aria-hidden>
                      <Icon name={k.icon} size={18} />
                    </span>
                    <span className="th-attention-text">
                      <strong>{a.title}</strong>
                      <span>{a.note}</span>
                    </span>
                    <Icon name="chevron_right" size={18} className="th-attention-go" />
                  </PortalLink>
                );
              })}
              {!items.length && <Empty>Tudo em dia por aqui.</Empty>}
              {items.length > 0 && !rest.length && (
                <Empty>O item que precisa de você está em destaque acima.</Empty>
              )}
            </div>
            <div className="th-card-foot">
              <PortalLink screen="P-11" className="th-link">
                Ver todas as pendências
                <Icon name="chevron_right" size={16} />
              </PortalLink>
              <PortalLink screen="P-12" className="th-link th-link-muted">
                Orientações
              </PortalLink>
            </div>
          </section>
        </div>
        <aside className="th-side" aria-label="Seu dia">
          {next ? (
            <section className="th-next" aria-labelledby="next-action-title">
              <p className="th-next-tags">
                <span className="th-next-tag">Próxima ação</span>
                <span className="th-next-type">{next.pending ? "Pendência" : "Orientação"}</span>
              </p>
              <h2 id="next-action-title">{next.title}</h2>
              {next.note && (
                <p className="th-next-person">
                  <Icon name="person" size={18} />
                  <strong>{nextName}</strong>
                  {nextMeta.length > 0 && <span> · {nextMeta.join(" · ")}</span>}
                </p>
              )}
              <div className="th-next-actions">
                <PortalLink
                  screen={next.screen}
                  params={{ j: next.person, o: next.occurrence, s: next.support }}
                  className="th-btn th-btn-primary"
                >
                  {next.pending ? "Resolver agora" : "Abrir orientação"}
                  <Icon name="arrow_forward" size={18} />
                </PortalLink>
                {next.person && (
                  <PortalLink screen="P-03" params={{ j: next.person }} className="th-btn th-btn-ghost">
                    Ver jornada
                  </PortalLink>
                )}
              </div>
            </section>
          ) : (
            <section className="th-next is-calm" aria-label="Próxima ação">
              <p className="th-next-tags">
                <span className="th-next-tag">Próxima ação</span>
              </p>
              <h2>Tudo em dia por aqui.</h2>
              <p className="th-next-person">Nenhum registro ou retorno aguardando você.</p>
            </section>
          )}

          <section className="th-card th-today" aria-labelledby="today-title">
            <div className="th-card-head">
              <h2 id="today-title">
                <Icon name="calendar_today" size={20} />
                Aulas de hoje
              </h2>
              <PortalLink screen="P-18" className="th-link">
                Ver agenda
                <Icon name="chevron_right" size={16} />
              </PortalLink>
            </div>
            <TodayLessons rows={today} />
          </section>

        </aside>
      </div>
    </div>
  );
}
export { Students } from "./roster";
