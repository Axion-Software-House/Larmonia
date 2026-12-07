"use client";
import { currentTeacher, registeredMoment } from "@/domain/people";
import { ownsJourney } from "@/domain/responsibility";
import { ROLE_CONDUCTOR, singularTeacherRole } from "@/domain/journey-view";
import {
  applicableGuidance,
  guidanceLabel,
  guidanceReadKey,
} from "@/domain/guidance";
import { Button } from "@/components/atoms/button";
import { Icon } from "@/components/atoms/icon";
import { useEffect, useState } from "react";
import { BookOpenText } from "lucide-react";
import { planFor, plannable } from "@/features/professor/planning";
import { demoDate, occurrences, personById } from "@/data/catalog";
import { dateLabel, dayLabel, schedule } from "@/domain/selectors";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { usePortal } from "@/infrastructure/portal-provider";
import { Disclosure, Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import type { Person } from "@/domain/models";
import {
  versions,
  str,
  strings,
  today,
  list,
  approved,
  author,
} from "@/domain/records";
import { actor } from "@/domain/support";
import { useBack } from "@/infrastructure/use-back";
import { Avatar } from "@/components/molecules/ds";
import {
  JourneyHistoryTabs,
  longDate,
} from "@/components/organisms/journey-history-tabs";
/** Referência institucional da orientação pedagógica (P-03 e C-05). */
export function institutionalReference(person: Person) {
  const im = /IM[123]/.test(person.nucleus);
  const nucleus = im ? "Iniciação Musical" : person.nucleus;
  const text = im
    ? "O aprendizado passa por Movimento, Interação, Som e Acolhimento. Esses quatro pontos orientam as decisões pedagógicas e as atividades, junto ao tripé Sensibilidade, Experiência e Técnica."
    : nucleus === "Base Musical"
      ? "Utilize os mesmos cinco níveis do instrumento. Adapte linguagem, recursos, ludicidade, ritmo de consolidação e mediação à maturidade da criança. A escuta precede a leitura e a musicalidade precede a técnica."
      : "Planeje a partir da escuta, dos interesses e do momento do aluno, articulando Sensibilidade, Experiência e Técnica. Consulte o mapa por conteúdo para definir próximos passos.";
  return { im, nucleus, text };
}
export function Guidance({
  person,
  coordination = false,
  variant = "disclosure",
}: {
  person: Person;
  coordination?: boolean;
  /** "card": apresentação Stitch da P-03 (mesmo conteúdo e ações). */
  variant?: "disclosure" | "card";
}) {
  const { state, update } = usePortal();
  const { im, nucleus, text: fallback } = institutionalReference(person);
  const guidance = applicableGuidance(state, person, occurrences);
  const unreadCount = guidance.filter(
    ([key, g]) =>
      g.at &&
      state.professor.read[guidanceReadKey(key, person.id)] !== String(g.at),
  ).length;
  const markRead = (key: string, at: unknown) =>
    update((s) => ({
      ...s,
      professor: {
        ...s.professor,
        read: {
          ...s.professor.read,
          [guidanceReadKey(key, person.id)]: String(at),
        },
      },
    }));
  if (variant === "card") {
    // Síntese no hub (P-03): a orientação mais recente fica visível; a lista
    // completa, versões e a referência institucional ficam sob demanda.
    const latest = guidance[0];
    const latestUnread =
      !!latest &&
      !coordination &&
      !!latest[1].at &&
      state.professor.read[guidanceReadKey(latest[0], person.id)] !==
        String(latest[1].at);
    return (
      <section className="lp-journey-card lp-side-card lp-guidance">
        <div className="lp-side-row">
          <span className="lp-side-eyebrow is-orange">
            <Icon name="forum" size={16} />
            Orientação pedagógica
          </span>
          {unreadCount > 0 && <span className="lp-new-tag">Nova</span>}
        </div>
        <h2>Orientações da coordenação</h2>
        {latest ? (
          <article className="lp-guidance-item is-summary">
            <header>
              <strong>
                {latest[1].origin ? guidanceLabel(latest[1]) + " · " : ""}
                {latest[1].author ||
                  "Autoria não informada"}
              </strong>
              <span>{latest[1].date}</span>
            </header>
            <span className="lp-guidance-title">
              {latest[1].title || guidanceLabel(latest[1])}
            </span>
            <p className="lp-clamp-3">{latest[1].text}</p>
            {latestUnread && (
              <div className="lp-guidance-actions">
                <button
                  type="button"
                  className="lp-chip-button"
                  onClick={() => markRead(latest[0], latest[1].at)}
                >
                  Marcar como consultada
                </button>
              </div>
            )}
          </article>
        ) : (
          <p className="lp-side-text">
            Sem orientação específica para esta jornada. A referência
            institucional de {im ? "MISA" : nucleus} está disponível abaixo.
          </p>
        )}
        <details id="orientacoes-pedagogicas" className="lp-more">
          <summary>
            {guidance.length > 1
              ? `Ver as ${guidance.length} orientações e o histórico`
              : "Ver orientação completa e histórico"}
            <Icon name="expand_more" size={18} />
          </summary>
          <div className="lp-side-body">
            {guidance.map(([key, g]) => {
              const unread =
                !coordination &&
                g.at &&
                state.professor.read[guidanceReadKey(key, person.id)] !==
                  String(g.at);
              return (
                <article className="lp-guidance-item" key={key}>
                  <header>
                    <strong>
                      {g.origin ? guidanceLabel(g) + " · " : ""}
                      {g.author ||
                        "Autoria não informada"}
                    </strong>
                    <span>{g.date}</span>
                  </header>
                  <span className="lp-guidance-title">
                    {g.title || guidanceLabel(g)} · versão{" "}
                    {g.version}
                  </span>
                  <p>{g.text}</p>
                  <div className="lp-guidance-actions">
                    {unread ? (
                      <button
                        type="button"
                        className="lp-chip-button"
                        onClick={() => markRead(key, g.at)}
                      >
                        Marcar como consultada
                      </button>
                    ) : (
                      <span className="lp-guidance-read">
                        <Icon name="done" size={16} />
                        Consultada
                      </span>
                    )}
                  </div>
                  <Disclosure title="Histórico desta orientação">
                    {versions(g.previous).map((v, i) => (
                      <p key={i}>
                        Versão {str(v.version)} · {str(v.author)} ·{" "}
                        {str(v.date)} — {str(v.text)}
                      </p>
                    ))}
                  </Disclosure>
                </article>
              );
            })}
            <div className="lp-guidance-reference">
              <strong>
                Referência institucional · {im ? "MISA" : nucleus}
              </strong>
              <p>{fallback}</p>
              {im && (
                <ul>
                  <li>
                    Movimento: participação corporal nas propostas musicais.
                  </li>
                  <li>
                    Interação: encontros musicais com o professor e com o grupo.
                  </li>
                  <li>Som: escuta, exploração e intenção sonora.</li>
                  <li>
                    Acolhimento: segurança e confiança ao longo de toda a aula.
                  </li>
                </ul>
              )}
            </div>
            <small className="lp-side-note">
              Consulta para o planejamento.
            </small>
          </div>
        </details>
        <PortalLink screen="P-12" className="lp-link lp-side-link">
          Abrir Orientações
          <Icon name="arrow_forward" size={16} />
        </PortalLink>
      </section>
    );
  }
  return (
    <Disclosure
      id="orientacoes-pedagogicas"
      icon={<BookOpenText size={22} />}
      tone="yellow"
      title={
        im
          ? "Orientação pedagógica · MISA"
          : "Orientação pedagógica · " + nucleus
      }
      meta="Referência institucional e orientações da coordenação"
    >
      <h3>Referência institucional</h3>
      <p>{fallback}</p>
      {im && (
        <ul>
          <li>Movimento: participação corporal nas propostas musicais.</li>
          <li>Interação: encontros musicais com o professor e com o grupo.</li>
          <li>Som: escuta, exploração e intenção sonora.</li>
          <li>Acolhimento: segurança e confiança ao longo de toda a aula.</li>
        </ul>
      )}
      {guidance.map(([key, g]) => (
        <div className="topic" key={key}>
          <h3>{g.title || guidanceLabel(g)}</h3>
          <p>{g.text}</p>
          <small>
            {g.author} · {g.date} · versão {g.version}
          </small>
          {!coordination &&
          g.at &&
          state.professor.read[guidanceReadKey(key, person.id)] !==
            String(g.at) ? (
            <Button
              onClick={() =>
                update((s) => ({
                  ...s,
                  professor: {
                    ...s.professor,
                    read: {
                      ...s.professor.read,
                      [guidanceReadKey(key, person.id)]: String(g.at),
                    },
                  },
                }))
              }
            >
              Marcar como consultada
            </Button>
          ) : null}
          <Disclosure title="Histórico desta orientação">
            {versions(g.previous).map((v, i) => (
              <p key={i}>
                Versão {str(v.version)} · {str(v.author)} · {str(v.date)} —{" "}
                {str(v.text)}
              </p>
            ))}
          </Disclosure>
        </div>
      ))}
      <small>Consulta para o planejamento.</small>
    </Disclosure>
  );
}

/* =========================================================
   P-03 · Jornada do aluno — composição das telas finais do Stitch
   (p03_jornada_do_aluno / p03_jornada_do_aluno_desktop).
   Hub da Jornada selecionada: mesmos dados, ações e destinos da versão
   anterior; Registrar aula é a ação principal, as demais são secundárias.
   ========================================================= */
const weekdayOf = (date: string) => {
  const w = new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "long",
  });
  return w.charAt(0).toUpperCase() + w.slice(1);
};

/** Voltar e Informar inconsistência no topo do cartão de cabeçalho. */
function JourneyTop({
  personId,
  name,
  occurrenceId,
}: {
  personId: string;
  name: string;
  occurrenceId?: string;
}) {
  const { back, previousScreen } = useBack("P-02");
  const toRoster = previousScreen === "P-02";
  return (
    <div className="tj-head-tools">
      <button type="button" className="tv-btn tv-btn-ghost tj-tool" onClick={back}>
        <Icon name="arrow_back" size={18} />
        {toRoster ? "Meus alunos" : "Voltar"}
      </button>
      <PortalLink
        screen="P-14"
        params={{ j: personId, o: occurrenceId }}
        className="tv-btn tv-btn-ghost tj-tool tj-tool-issue"
        title={`Informar inconsistência na jornada de ${name}`}
      >
        <Icon name="flag" size={18} />
        Informar inconsistência
      </PortalLink>
    </div>
  );
}

export function Journey({
  personId,
  occurrenceId,
  groupId,
}: {
  personId: string;
  occurrenceId?: string;
  groupId?: string;
}) {
  const { state } = usePortal();
  const [choosing, setChoosing] = useState(false);
  // Data do cabeçalho lida do servidor (mesma regra das telas renovadas).
  const hoje = useHojeServidor();
  const hojeRotulo =
    hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? dayLabel(demoDate));
  const p = personById(personId);
  if (!p)
    return <Empty>Jornada não encontrada. Volte à lista de alunos.</Empty>;
  const rows = schedule(state, occurrences);
  const group = groupId
    ? rows.find((o) => o.id === groupId && o.members.includes(p.id))
    : undefined;
  if (group)
    return (
      <div className="lp-journey tj-journey ds-scope is-group">
        <header className="tv-welcome tj-head" aria-label="Grupo">
          <div className="tv-welcome-text">
            <JourneyTop personId={p.id} name={group.name} occurrenceId={group.id} />
            <p className="tv-eyebrow">
              <span className="tv-eyebrow-dot" aria-hidden />
              {hojeRotulo}
            </p>
            <div className="tj-name">
              <Avatar
                icon={group.kind === "Turma" ? "groups" : "group"}
                tone="strong"
                size="lg"
              />
              <div className="tj-name-text">
                <h1 id="page-title" tabIndex={-1}>
                  {group.name}
                </h1>
                <span className="tj-tag">
                  <Icon name="music_note" size={16} />
                  {group.kind} · {p.nucleus}
                </span>
              </div>
            </div>
            <p className="tj-meta">
              <span>
                <Icon name="groups" size={16} />
                {group.members.length} participantes · jornadas individuais
              </span>
            </p>
          </div>
          <div className="tv-welcome-art" aria-hidden>
            <span className="tv-welcome-halo" />
            <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
            <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
            <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
          </div>
        </header>
        <div className="lp-journey-grid">
          <div className="lp-journey-main">
            <section
              className="lp-journey-card lp-journey-block"
              aria-labelledby="group-lessons"
            >
              <h2 id="group-lessons" className="lp-block-heading">
                <Icon name="calendar_month" size={20} />
                Aulas do grupo
              </h2>
              <ul className="lp-journey-list">
                {rows
                  .filter((o) => o.group === group.group)
                  .map((o) => (
                    <li key={o.id}>
                      <span className="lp-journey-list-text">
                        <strong>
                          {dateLabel(o.date)} · {o.time}
                        </strong>
                        <small>{o.state}</small>
                      </span>
                      {o.state !== "Cancelada" && (
                        <span className="lp-journey-list-actions">
                          {o.state !== "Realizada" && o.date >= today && (
                            <PortalLink
                              screen="P-19"
                              params={{ j: p.id, o: o.id, g: group.id }}
                              className="lp-link"
                            >
                              Planejar
                            </PortalLink>
                          )}
                          <PortalLink
                            screen={o.substitute ? "P-10" : "P-04"}
                            params={{ j: p.id, o: o.id, g: group.id }}
                            className="lp-btn lp-btn-tonal"
                          >
                            Consultar / registrar aula
                          </PortalLink>
                        </span>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
            <section
              className="lp-journey-card lp-journey-block"
              aria-labelledby="group-members"
            >
              <h2 id="group-members" className="lp-block-heading">
                <Icon name="group" size={20} />
                Participantes
              </h2>
              <ul className="lp-journey-list">
                {group.members.map((id) => (
                  <li key={id}>
                    <span className="lp-journey-list-person">
                      <Avatar
                        name={personById(id)?.name}
                        size="sm"
                        tone="blue"
                      />
                      <strong>{personById(id)?.name}</strong>
                    </span>
                    <PortalLink
                      screen="P-03"
                      params={{ j: id }}
                      className="lp-link"
                    >
                      Abrir jornada individual
                      <Icon name="arrow_forward" size={16} />
                    </PortalLink>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <aside className="lp-journey-side" aria-label="Contexto do grupo">
            <Guidance person={p} variant="card" />
          </aside>
        </div>
      </div>
    );
  const latest = [...state.lessons]
    .filter((l) => l.members.some((m) => m.id === p.id))
    .sort((a, b) => b.date.localeCompare(a.date) || b.version - a.version)[0];
  const singular = state.professor.singular[p.id];
  const teacherRole = singularTeacherRole(singular, currentTeacher(state, p));
  const moment = registeredMoment(state, p.id);
  const choices = rows
    .filter((o) => o.members.includes(p.id) && o.state !== "Cancelada")
    .sort((a, b) => b.date.localeCompare(a.date));
  const im = /IM[123]/.test(p.nucleus);
  const supports = state.supports.filter(
    (r) =>
      (r.person === p.id || r.members.includes(p.id)) &&
      actor(r) !== "Encerrados",
  );
  // O retorno pedido pela Coordenação é do titular atual (AUD-01).
  const mine = ownsJourney(state, p.id, author);
  const indications = list(state.indications).filter((r) => r.person === p.id);
  const map = state.maps[p.id];
  const evolutions = list(approved(state).evolution)
    .filter((r) => r.person === p.id)
    .sort((a, b) => str(b.date).localeCompare(str(a.date)));
  const firstName = p.name.split(" ")[0];
  // Aulas com registro (uma por ocorrência, qualquer versão).
  const lessonCount = new Set(
    state.lessons
      .filter((l) => l.members.some((m) => m.id === p.id))
      .map((l) => l.occurrence),
  ).size;
  const next = plannable(state, p.id)[0];
  const momentBlocks = moment
    ? ["Direção da jornada", "Trabalho em desenvolvimento", "Continuidade"].map(
        (label, i) => ({
          label,
          values: moment.values
            .slice(i * 2, i * 2 + 2)
            .map((v) =>
              v
                ? /^\d{4}-\d{2}-\d{2}$/.test(v)
                  ? "Próxima revisão: " + dateLabel(v)
                  : v
                : "Ainda não registrado",
            ),
        }),
      )
    : [];
  return (
    <div className="lp-journey tj-journey ds-scope">
      <header className="tv-welcome tj-head" aria-label="Aluno e jornada">
        <div className="tv-welcome-text">
            <JourneyTop personId={p.id} name={p.name} occurrenceId={occurrenceId} />
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hojeRotulo}
          </p>
          <div className="tj-name">
            <Avatar name={p.name} tone="strong" size="lg" />
            <div className="tj-name-text">
              <h1 id="page-title" tabIndex={-1}>
                {p.name}
              </h1>
              <span className="tj-tag">
                <Icon name="music_note" size={16} />
                Jornada aberta · {p.instrument} · {p.nucleus}
              </span>
            </div>
          </div>
          <p className="tj-meta">
            <span>
              <Icon name="person" size={16} />
              {currentTeacher(state, p) ||
                "Professor não informado nesta base"}
            </span>
            <span>
              <Icon name="cake" size={16} />
              {p.age} anos
            </span>
          </p>
          <div className="tv-welcome-actions tj-actions" aria-label="Ações da jornada">
            <button
              type="button"
              className="tv-btn tv-btn-primary"
              aria-expanded={choosing}
              aria-controls="journey-lesson-picker"
              onClick={() => setChoosing(!choosing)}
            >
              <Icon name="edit_note" size={18} />
              <span className="d-only">Registrar aula de {firstName}</span>
              <span className="m-only">Registrar aula</span>
            </button>
            <PortalLink
              screen="P-19"
              params={{ j: p.id }}
              className="tv-btn tv-btn-ghost"
            >
              <Icon name="event_note" size={18} />
              Planejar aula
            </PortalLink>
            <PortalLink
              screen="P-06"
              params={{ j: p.id }}
              className="tv-btn tv-btn-ghost"
            >
              <Icon name="support_agent" size={18} />
              <span className="d-only">Pedir apoio à coordenação</span>
              <span className="m-only">Pedir apoio</span>
            </PortalLink>
            <PortalLink
              screen="P-07"
              params={{ j: p.id }}
              className="tv-btn tv-btn-ghost"
            >
              <Icon name="stars" size={18} />
              <span className="d-only">Indicar experiência musical</span>
              <span className="m-only">Indicar experiência</span>
            </PortalLink>
          </div>
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
          <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
          <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
        </div>
      </header>

      <div id="journey-lesson-picker">
        {choosing && (
          <section className="tv-card tj-picker" aria-labelledby="tj-picker-title">
            <div className="tv-card-head">
              <div>
                <h2 id="tj-picker-title">Qual aula deseja registrar?</h2>
                <p className="tv-card-sub">Aulas de {firstName}, da mais recente para a mais antiga.</p>
              </div>
            </div>
            <ul className="tj-picker-list">
              {choices.map((o) => (
                <li key={o.id}>
                  <span className="tj-picker-text">
                    <strong>
                      {dateLabel(o.date)} · {o.time}
                    </strong>
                    <small>
                      {o.name} · {o.state}
                    </small>
                  </span>
                  <PortalLink
                    screen={o.substitute ? "P-10" : "P-04"}
                    params={{ j: p.id, o: o.id }}
                    className="tv-btn tv-btn-ghost"
                  >
                    Abrir registro
                    <Icon name="arrow_forward" size={16} />
                  </PortalLink>
                </li>
              ))}
            </ul>
            {!choices.length && (
              <Empty>Nenhuma ocorrência disponível. Confira a agenda.</Empty>
            )}
          </section>
        )}
      </div>

      <section className="tv-kpis" aria-label="Resumo da jornada">
        <a className="tv-kpi" href="#journey-history">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="history_edu" size={22} />
          </span>
          <span className="tv-kpi-value">{lessonCount}</span>
          <span className="tv-kpi-label">
            {lessonCount === 1 ? "Aula registrada" : "Aulas registradas"}
          </span>
          <span className="tv-kpi-note">
            {latest ? "Última em " + dateLabel(latest.date) : "Nenhuma ainda"}
          </span>
        </a>
        {supports.length > 0 ? (
          <PortalLink
            screen="P-06"
            params={{ j: p.id, s: supports[0].id }}
            className="tv-kpi tone-coral"
          >
            <span className="tv-kpi-icon" aria-hidden>
              <Icon name="support_agent" size={22} />
            </span>
            <span className="tv-kpi-value">{supports.length}</span>
            <span className="tv-kpi-label">
              {supports.length === 1 ? "Pedido de apoio" : "Pedidos de apoio"}
            </span>
            <span className="tv-kpi-note">
              {actor(supports[0]) === "Aguardando professor"
                ? mine
                  ? "Há um retorno para você"
                  : "Aguardando o professor titular"
                : "Com a coordenação pedagógica"}
            </span>
          </PortalLink>
        ) : (
          <div className="tv-kpi tone-coral">
            <span className="tv-kpi-icon" aria-hidden>
              <Icon name="support_agent" size={22} />
            </span>
            <span className="tv-kpi-value">0</span>
            <span className="tv-kpi-label">Pedidos de apoio</span>
            <span className="tv-kpi-note">Nenhum em acompanhamento</span>
          </div>
        )}
        <PortalLink
          screen="P-07"
          params={{ j: p.id }}
          className="tv-kpi tone-yellow"
        >
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="theater_comedy" size={22} />
          </span>
          <span className="tv-kpi-value">{indications.length}</span>
          <span className="tv-kpi-label">
            {indications.length === 1 ? "Experiência indicada" : "Experiências indicadas"}
          </span>
          <span className="tv-kpi-note">Vivência musical</span>
        </PortalLink>
        {next ? (
          <PortalLink
            screen="P-19"
            params={{ j: p.id, o: next.id, g: next.group }}
            className="tv-kpi tone-soft"
          >
            <span className="tv-kpi-icon" aria-hidden>
              <Icon name="event_note" size={22} />
            </span>
            <span className="tv-kpi-value">{dateLabel(next.date).slice(0, 5)}</span>
            <span className="tv-kpi-label">Próxima aula</span>
            <span className="tv-kpi-note">
              {next.time} · {planFor(state, next.id) ? "Planejada" : "Sem planejamento"}
            </span>
          </PortalLink>
        ) : (
          <div className="tv-kpi tone-soft">
            <span className="tv-kpi-icon" aria-hidden>
              <Icon name="event_note" size={22} />
            </span>
            <span className="tv-kpi-value">—</span>
            <span className="tv-kpi-label">Próxima aula</span>
            <span className="tv-kpi-note">Nenhuma aula futura</span>
          </div>
        )}
      </section>

      <div className="lp-journey-grid">
        <div className="lp-journey-main">
          <section
            className="lp-journey-card lp-last"
            aria-labelledby="last-title"
          >
            <div className="lp-last-head">
              <div>
                <span className="lp-side-eyebrow is-blue d-only">
                  <Icon name="history_edu" size={16} />
                  Continuidade pedagógica
                </span>
                <h2 id="last-title">
                  <Icon name="history_edu" size={20} className="m-only" />
                  {latest ? (
                    <>
                      <span className="d-only">
                        Última aula registrada · {longDate(latest.date)}
                      </span>
                      <span className="m-only">
                        Última aula · {dateLabel(latest.date)}
                      </span>
                    </>
                  ) : (
                    "Ainda não há aula registrada"
                  )}
                </h2>
              </div>
              {latest && (
                <span className="lp-soft-chip d-only">
                  {weekdayOf(latest.date)}
                </span>
              )}
            </div>
            {latest ? (
              <>
                <div className="lp-last-box">
                  <span className="lp-box-label">
                    <Icon name="target" size={18} className="d-only" />
                    Trabalho realizado
                  </span>
                  <p>{latest.work}</p>
                </div>
                <div className="lp-last-box is-continuity">
                  <span className="lp-box-label">
                    <Icon name="directions" size={20} className="d-only" />
                    <Icon name="lightbulb" size={18} className="m-only" />
                    Continuidade para o próximo encontro
                  </span>
                  <p>{latest.next || "Sem continuidade registrada"}</p>
                  <span className="lp-last-foot d-only">
                    <span>Registrado por {latest.author}</span>
                    <span>{dateLabel(latest.date)}</span>
                  </span>
                </div>
                <div className="lp-last-links">
                  <a className="lp-link" href="#journey-history">
                    Ver histórico de aulas
                  </a>
                  <PortalLink
                    screen={
                      latest.focus === "Aula de substituição" ? "P-10" : "P-04"
                    }
                    params={{ j: p.id, o: latest.occurrence }}
                    className="lp-link"
                  >
                    Consultar registro completo
                    <Icon name="arrow_forward" size={16} />
                  </PortalLink>
                </div>
              </>
            ) : (
              <p className="lp-muted">
                Os registros de aula aparecem aqui depois de salvos.
              </p>
            )}
          </section>

          {singular?.active && (
            <section className="lp-journey-card lp-side-card lp-singular">
              <div className="lp-side-row">
                <span className="lp-side-eyebrow is-green">
                  <Icon name="volunteer_activism" size={16} />
                  Núcleo Singular
                </span>
                <span className="lp-state-pill">Ativo</span>
              </div>
              <h2>Acompanhamento Singular</h2>
              <p className="lp-side-meta">
                {ROLE_CONDUCTOR}: {singular.responsible} · próxima revisão{" "}
                {dateLabel(singular.review)}
              </p>
              <p className="lp-singular-focus lp-clamp-2">
                <span className="lp-box-label">Foco</span>
                {singular.focus}
              </p>
              <details className="lp-more">
                <summary>
                  Ver acompanhamento
                  <Icon name="expand_more" size={18} />
                </summary>
                <div className="lp-side-body">
                  {singular.level && (
                    <div className="lp-side-box">
                      <span className="lp-box-label">Nível de suporte</span>
                      <p>
                        {singular.level}
                        {/* VC-08 (SIN-F): no Nível 3 há um só titular, depois
                            da troca pela C-14; nos Níveis 1 e 2, o professor
                            especializado orienta o titular. */}
                        {teacherRole &&
                          ` · ${teacherRole.label}: ${teacherRole.value}`}
                      </p>
                    </div>
                  )}
                  <div className="lp-side-box">
                    <span className="lp-box-label">
                      Orientações para a aula
                    </span>
                    <ul>
                      {(Array.isArray(singular.plan)
                        ? singular.plan
                        : String(singular.plan).split("\n")
                      ).map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  {/* B2.7: só pelo identificador do pedido vinculado; sem
                      vínculo gravado, nenhum pedido é escolhido por coincidência. */}
                  {singular.supportId && (
                    <PortalLink
                      screen="P-06"
                      params={{ j: p.id, s: singular.supportId }}
                      className="lp-link"
                    >
                      Conversa com a coordenação
                      <Icon name="arrow_forward" size={16} />
                    </PortalLink>
                  )}
                  <Disclosure title="Histórico das orientações">
                    {versions(singular).map((v, i) => (
                      <div key={i} className="topic">
                        <strong>
                          Versão {str(v.version)} · {str(v.responsible)}
                        </strong>
                        <p>
                          {Array.isArray(v.plan)
                            ? strings(v.plan).join("\n")
                            : str(v.plan)}
                        </p>
                      </div>
                    ))}
                  </Disclosure>
                </div>
              </details>
            </section>
          )}

          <MomentCard
            personId={p.id}
            version={moment?.version}
            date={moment?.date}
            author={moment?.author}
            blocks={momentBlocks}
          />

          <JourneyHistoryTabs personId={p.id} />
        </div>

        <aside className="lp-journey-side" aria-label="Contexto da jornada">
          <section className="lp-journey-card lp-side-card lp-map-card">
            <span className="lp-side-eyebrow is-blue">
              <Icon name="hub" size={16} />
              Referencial pedagógico MIL
            </span>
            <h2>{im ? "Evolução da criança" : "Mapa de nivelamento"}</h2>
            <p className="lp-side-text">
              {im
                ? "Observação descritiva e individual por referência da etapa, sem nota, percentual ou comparação."
                : "Leitura por conteúdo, nas dimensões da matriz do instrumento, sem nível geral, média ou pontuação."}
            </p>
            <div className="lp-side-box lp-map-state">
              {im ? (
                evolutions.length ? (
                  <>
                    <span className="lp-box-label">Última observação</span>
                    <p>
                      {str(evolutions[0].reference)} ·{" "}
                      {dateLabel(str(evolutions[0].date))}
                    </p>
                  </>
                ) : (
                  <p>Ainda sem observação registrada.</p>
                )
              ) : map?.contents ? (
                <>
                  <span className="lp-box-label">
                    Última leitura registrada
                  </span>
                  <p>
                    Versão {str(map.version) || "1"}
                    {map.date ? " · " + dateLabel(str(map.date)) : ""}
                  </p>
                </>
              ) : (
                <p>Avaliação ou revisão do mapa pendente.</p>
              )}
            </div>
            <PortalLink
              screen={im ? "P-16" : "P-08"}
              params={{ j: p.id }}
              className="lp-side-button"
            >
              {im
                ? "Acompanhar evolução individual"
                : "Abrir mapa de nivelamento"}
              <Icon name="open_in_new" size={18} />
            </PortalLink>
          </section>

          <Guidance person={p} variant="card" />

          {supports.length > 0 && (
            <section className="lp-journey-card lp-side-card lp-support-card d-only">
              <div className="lp-side-row">
                <span className="lp-side-eyebrow is-orange">
                  <Icon name="support_agent" size={16} />
                  Apoio pedagógico
                </span>
              </div>
              {supports.map((r) => {
                const last = r.log.filter((l) => !l.internal).at(-1);
                return (
                  <article className="lp-side-box" key={r.id}>
                    <div className="lp-side-row">
                      <strong className="lp-support-kind">{r.kind}</strong>
                      <span className="lp-new-tag is-soft">{r.state}</span>
                    </div>
                    {last && <p>{last.text}</p>}
                    <div className="lp-side-row lp-side-foot">
                      <span>
                        {last ? "Atualizado em " + dateLabel(last.at) : ""}
                      </span>
                      <span className="is-orange">
                        {actor(r) === "Aguardando professor"
                          ? mine
                            ? "Aguarda seu retorno"
                            : "Aguarda o professor titular"
                          : "Com a coordenação"}
                      </span>
                    </div>
                    <PortalLink
                      screen="P-06"
                      params={{ j: p.id, s: r.id }}
                      className="lp-link"
                    >
                      Abrir acompanhamento
                      <Icon name="arrow_forward" size={16} />
                    </PortalLink>
                  </article>
                );
              })}
            </section>
          )}

          {indications.length > 0 && (
            <section className="lp-journey-card lp-side-card lp-exp-card">
              <span className="lp-side-eyebrow is-yellow">
                <Icon name="celebration" size={16} />
                Vivência musical
              </span>
              <h2>Experiências indicadas</h2>
              {indications.map((r) => (
                <article className="lp-side-box lp-exp-item" key={str(r.id)}>
                  <span className="lp-exp-icon" aria-hidden>
                    <Icon name="theater_comedy" size={20} />
                  </span>
                  <span>
                    <strong>{str(r.type)}</strong>
                    <small>
                      Indicação de {str(r.author) || "autoria não informada"}
                    </small>
                    {str(r.participation) && (
                      <span className="lp-exp-state">
                        {str(r.participation)}
                      </span>
                    )}
                  </span>
                </article>
              ))}
              <PortalLink
                screen="P-07"
                params={{ j: p.id }}
                className="lp-link"
              >
                Consultar experiências
                <Icon name="arrow_forward" size={16} />
              </PortalLink>
            </section>
          )}
          <NextLessonCompact personId={p.id} />
        </aside>
      </div>
    </div>
  );
}

function MomentCard({
  personId,
  version,
  date,
  author,
  blocks,
}: {
  personId: string;
  version?: number;
  date?: string;
  author?: string;
  blocks: { label: string; values: string[] }[];
}) {
  // Aberto no computador; recolhido no celular (referência mobile).
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      if (window.matchMedia("(max-width: 850px)").matches) setOpen(false);
    } catch {}
  }, []);
  const [first, ...rest] = blocks;
  return (
    <section
      className="lp-journey-card lp-moment"
      aria-labelledby="moment-title"
    >
      <button
        type="button"
        className="lp-moment-head"
        aria-expanded={open}
        aria-controls="moment-body"
        onClick={() => setOpen(!open)}
      >
        <span className="lp-moment-icon" aria-hidden>
          <Icon name="psychology" size={20} />
        </span>
        <span className="lp-moment-title">
          <span id="moment-title" className="lp-moment-h">
            Momento Atual
          </span>
          <small>Síntese pedagógica viva da jornada</small>
        </span>
        {version !== undefined && (
          <span className="lp-soft-chip d-only">
            Versão {version}
            {date ? " · " + dateLabel(date) : ""}
          </span>
        )}
        <span className="lp-moment-toggle">
          <span className="m-only">{open ? "Recolher" : "Expandir"}</span>
          <Icon name={open ? "expand_less" : "expand_more"} size={20} />
        </span>
      </button>
      {first ? (
        <div className="lp-moment-body" id="moment-body">
          <div className="lp-moment-box is-focus">
            <span className="lp-box-label">{first.label}</span>
            {first.values.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
          </div>
          {open && (
            <>
              <div className="lp-moment-pair">
                {rest.map((b, i) => (
                  <div
                    className={`lp-moment-box ${i === 1 ? "is-warm" : ""}`}
                    key={b.label}
                  >
                    <span className="lp-box-label">{b.label}</span>
                    {b.values.map((v, n) => (
                      <p key={n}>{v}</p>
                    ))}
                  </div>
                ))}
              </div>
              <div className="lp-moment-foot">
                {author && <small>{author}</small>}
                <PortalLink
                  screen="P-05"
                  params={{ j: personId }}
                  className="lp-link"
                >
                  Consultar / revisar Momento Atual
                  <Icon name="arrow_forward" size={16} />
                </PortalLink>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="lp-moment-body" id="moment-body">
          <p className="lp-muted">
            Momento Atual ainda não registrado nesta Jornada.
          </p>
          <PortalLink
            screen="P-05"
            params={{ j: personId }}
            className="lp-link"
          >
            Consultar / revisar Momento Atual
            <Icon name="arrow_forward" size={16} />
          </PortalLink>
        </div>
      )}
    </section>
  );
}

/** Próxima aula (P-19) em forma compacta: mesma ocorrência, estado e acesso. */
function NextLessonCompact({ personId }: { personId: string }) {
  const { state } = usePortal();
  const next = plannable(state, personId)[0];
  if (!next) return null;
  const plan = planFor(state, next.id);
  return (
    <section
      className="lp-journey-card lp-next-lesson"
      aria-labelledby="next-lesson-title"
    >
      <span className="lp-next-icon" aria-hidden>
        <Icon name="event_note" size={20} />
      </span>
      <span className="lp-next-text">
        <span id="next-lesson-title" className="ds-label">
          Próxima aula
        </span>
        <strong>
          {dateLabel(next.date)} · {next.time} ·{" "}
          {next.kind === "Individual" ? "Individual" : next.name}
        </strong>
        <small>
          {plan ? (
            <>
              <span className="lp-plan-state is-planned">Planejada</span>{" "}
              {str(plan.objective)}
            </>
          ) : (
            <>
              <span className="lp-plan-state">Sem planejamento</span> Opcional.
            </>
          )}
        </small>
      </span>
      <PortalLink
        screen="P-19"
        params={{ j: personId, o: next.id, g: next.group }}
        className="lp-link lp-next-link"
      >
        {plan ? "Consultar planejamento" : "Planejar esta aula"}
        <Icon name="arrow_forward" size={16} />
      </PortalLink>
    </section>
  );
}
