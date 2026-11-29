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
  const attentionLinks = (
    <>
      <PortalLink screen="P-11" className="lp-link">
        Ver todas as pendências
        <Icon name="chevron_right" size={16} className="m-only" />
      </PortalLink>
      <span className="lp-sep d-only" aria-hidden>
        ·
      </span>
      <PortalLink screen="P-12" className="lp-link lp-link-muted">
        Orientações
        <Icon name="open_in_new" size={16} className="m-only" />
      </PortalLink>
    </>
  );
  return (
    <div className="lp-home">
      <header className="lp-home-head">
        <div className="lp-home-hello">
          <nav className="lp-breadcrumb d-only" aria-label="Caminho">
            <span>Professor</span>
            <Icon name="chevron_right" size={14} />
            <span aria-current="page">Início</span>
          </nav>
          <p className="lp-eyebrow m-only">{day}</p>
          <div className="lp-title-row">
            <h1 id="page-title" tabIndex={-1}>
              {title}
            </h1>
            {purpose && <p>{purpose}</p>}
          </div>
          <span className="lp-home-ornament m-only" aria-hidden>
            <Icon name="music_note" size={24} />
            <span />
          </span>
        </div>
        <div className="lp-home-status">
          <p className="lp-date d-only">
            <Icon name="calendar_month" size={18} />
            <span>{day}</span>
          </p>
          <div className="lp-summary-chips" aria-label="Resumo do dia">
            <PortalLink screen="P-18" className="lp-summary-chip is-lessons">
              <span className="lp-dot d-only" aria-hidden />
              <Icon name="schedule" size={16} className="m-only" />
              {plural(lessonsToday, "aula hoje", "aulas hoje")}
            </PortalLink>
            <PortalLink screen="P-11" className="lp-summary-chip is-pending">
              <Icon name="pending_actions" size={15} />
              {plural(pendingCount, "pendência", "pendências")}
            </PortalLink>
            <PortalLink screen="P-12" className="lp-summary-chip is-guidance">
              <Icon name="tips_and_updates" size={15} className="d-only" />
              <Icon name="lightbulb" size={16} className="m-only" />
              {plural(guidanceCount, "nova orientação", "novas orientações")}
            </PortalLink>
          </div>
        </div>
      </header>
      <div className="lp-home-grid">
        <div className="lp-home-main">
          {next ? (
            <section className="lp-hero" aria-labelledby="next-action-title">
              <svg
                className="lp-hero-art d-only"
                viewBox="0 0 200 200"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M70,140 C55,140 45,150 45,165 C45,180 55,190 70,190 C85,190 95,180 95,165 L95,60 L155,40 L155,120 C140,120 130,130 130,145 C130,160 140,170 155,170 C170,170 180,160 180,145 L180,10 L80,35 L80,140 Z" />
              </svg>
              <span className="lp-hero-glow m-only" aria-hidden />
              <Icon name="timer" size={72} className="lp-hero-timer m-only" />
              <div className="lp-hero-body">
                <div className="lp-hero-tags">
                  <span className="lp-hero-tag">
                    <span className="lp-dot m-only" aria-hidden />
                    Próxima ação
                  </span>
                  <span className="lp-hero-type">
                    {next.pending ? "Pendência" : "Orientação"}
                  </span>
                </div>
                <div className="lp-hero-text">
                  <h2 id="next-action-title">{next.title}</h2>
                  {next.note && (
                    <p className="lp-hero-person">
                      <Icon name="person" size={18} />
                      <strong>{nextName}</strong>
                      {nextMeta.length > 0 && (
                        <span> · {nextMeta.join(" · ")}</span>
                      )}
                    </p>
                  )}
                </div>
                <div className="lp-hero-actions">
                  <PortalLink
                    screen={next.screen}
                    params={{
                      j: next.person,
                      o: next.occurrence,
                      s: next.support,
                    }}
                    className="lp-btn lp-btn-on-primary"
                  >
                    {next.pending ? "Resolver agora" : "Abrir orientação"}
                    <Icon name="arrow_forward" size={18} />
                  </PortalLink>
                  {next.person && (
                    <PortalLink
                      screen="P-03"
                      params={{ j: next.person }}
                      className="lp-btn lp-btn-on-primary-soft"
                    >
                      <Icon name="auto_stories" size={18} className="d-only" />
                      Ver jornada do aluno
                    </PortalLink>
                  )}
                </div>
              </div>
            </section>
          ) : (
            <section className="lp-hero is-calm" aria-label="Próxima ação">
              <div className="lp-hero-body">
                <div className="lp-hero-tags">
                  <span className="lp-hero-tag">Próxima ação</span>
                </div>
                <div className="lp-hero-text">
                  <h2>Tudo em dia por aqui.</h2>
                  <p className="lp-hero-person">
                    Nenhum registro ou retorno aguardando você.
                  </p>
                </div>
              </div>
            </section>
          )}
          <section
            className="lp-block lp-attention"
            aria-labelledby="attention-title"
          >
            <div className="lp-block-head">
              <div className="lp-block-title">
                <span className="lp-round-icon is-orange d-only" aria-hidden>
                  <Icon name="assignment_late" size={18} />
                </span>
                <Icon
                  name="notification_important"
                  size={22}
                  className="lp-block-icon is-orange m-only"
                />
                <h2 id="attention-title">Precisa da sua atenção</h2>
                <span
                  className="lp-count"
                  aria-label={plural(items.length, "item", "itens")}
                >
                  {items.length}
                </span>
              </div>
              <div className="lp-block-links d-only">{attentionLinks}</div>
            </div>
            <div className="lp-attention-list">
              {rest.map((a) => {
                const k = attentionKind(a);
                return (
                  <PortalLink
                    key={a.id}
                    screen={a.screen}
                    params={{ j: a.person, o: a.occurrence, s: a.support }}
                    className={`lp-attention-item tone-${k.tone}`}
                  >
                    <span className="lp-attention-icon" aria-hidden>
                      <Icon
                        name={k.icon}
                        size={20}
                        className={k.mobileIcon ? "d-only" : ""}
                      />
                      {k.mobileIcon && (
                        <Icon
                          name={k.mobileIcon}
                          size={20}
                          className="m-only"
                        />
                      )}
                    </span>
                    <span className="lp-attention-text">
                      <span className="lp-attention-title">
                        <strong>{a.title}</strong>
                        {k.tag && (
                          <span className={`lp-tag d-only tag-${k.tone}`}>
                            {k.tag}
                          </span>
                        )}
                      </span>
                      <span className="lp-attention-note">{a.note}</span>
                    </span>
                    <span className="lp-attention-action d-only">
                      {k.action || "Resolver pendência"}
                      <Icon name="arrow_forward" size={16} />
                    </span>
                    <span className="lp-attention-button m-only">
                      {k.short}
                    </span>
                  </PortalLink>
                );
              })}
              {!items.length && <Empty>Tudo em dia por aqui.</Empty>}
              {items.length > 0 && !rest.length && (
                <Empty>
                  O item que precisa de você está em destaque acima.
                </Empty>
              )}
            </div>
            <div className="lp-block-links lp-block-foot m-only">
              {attentionLinks}
            </div>
          </section>
          <aside className="lp-note d-only">
            <Icon name="spa" size={28} />
            <span>
              <strong>Tempo pedagógico respeitado</strong>
              <span>
                O foco principal das pendências é salvaguardar a memória afetiva
                e técnica de cada estudante, sem pressa.
              </span>
            </span>
          </aside>
        </div>
        <section className="lp-block lp-today" aria-labelledby="today-title">
          <div className="lp-block-head">
            <div className="lp-block-title">
              <span className="lp-round-icon is-blue d-only" aria-hidden>
                <Icon name="calendar_today" size={18} />
              </span>
              <Icon
                name="calendar_month"
                size={22}
                className="lp-block-icon is-blue m-only"
              />
              <h2 id="today-title">Aulas de hoje</h2>
            </div>
            <PortalLink screen="P-18" className="lp-link">
              Ver agenda
              <Icon name="open_in_new" size={14} className="d-only" />
              <Icon name="chevron_right" size={16} className="m-only" />
            </PortalLink>
          </div>
          <TodayLessons rows={today} />
        </section>
      </div>
      <Mural />
    </div>
  );
}
export { Students } from "./roster";
