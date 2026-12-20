"use client";
import { useLessonModal, usePlanModal } from "./lesson-modal";
import { ROLE_CONDUCTOR, singularTeacherRole } from "@/domain/journey-view";
import {
  applicableGuidance,
  guidanceLabel,
  guidanceReadKey,
} from "@/domain/guidance";
import { Button } from "@/components/atoms/button";
import { Icon } from "@/components/atoms/icon";
import { useEffect, useState } from "react";
import { lerApi } from "@/infrastructure/api-portal";
import {
  aulaDaJornadaComoLesson,
  pessoasDasJornadas,
  type AulaDaJornadaServidor,
} from "@/domain/professor-servidor";
import { EsperaServidor } from "./servidor";
import { GuidanceCardServidor, registrosDaJornada, useJornadaServidor } from "./jornada-servidor";
import { BookOpenText } from "lucide-react";
import { occurrences } from "@/data/catalog";
import { dateLabel, dayLabel } from "@/domain/selectors";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { usePortal } from "@/infrastructure/portal-provider";
import { Disclosure, Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import type { Lesson, Person } from "@/domain/models";
import {
  versions,
  str,
} from "@/domain/records";
import { useBack } from "@/infrastructure/use-back";
import { Avatar } from "@/components/molecules/ds";
import { JourneyTimeline } from "./journey-timeline";
import { MomentReview } from "./records";
import { GroupFacts, GroupMembers, GroupTimeline, GrupoServidor } from "./group-journey";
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
                {latest[1].author || "Autoria não informada"}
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
                      {g.author || "Autoria não informada"}
                    </strong>
                    <span>{g.date}</span>
                  </header>
                  <span className="lp-guidance-title">
                    {g.title || guidanceLabel(g)} · versão {g.version}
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
      <button
        type="button"
        className="tv-btn tv-btn-ghost tj-tool"
        onClick={back}
      >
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

/** Aulas registradas de várias Jornadas (participantes de uma dupla/turma). */
function useAulasDasJornadas(ids: string[]) {
  const [dados, setDados] = useState<Record<string, AulaDaJornadaServidor[]>>({});
  const chave = ids.join("|");
  useEffect(() => {
    if (!chave) return;
    let ativo = true;
    Promise.all(
      chave.split("|").map(async (id) => [id, await lerApi<AulaDaJornadaServidor[]>(`/api/professor/jornadas/${id}/aulas/`).catch(() => [])] as const),
    ).then((r) => ativo && setDados(Object.fromEntries(r)));
    return () => {
      ativo = false;
    };
  }, [chave]);
  // Um registro por ocorrência, com a presença de cada participante.
  const records = new Map<string, Lesson>();
  for (const [id, aulas] of Object.entries(dados))
    for (const a of aulas) {
      const l = aulaDaJornadaComoLesson(a, id);
      const cur = records.get(a.ocorrenciaId);
      if (cur) cur.members.push(...l.members);
      else records.set(a.ocorrenciaId, l);
    }
  return records;
}

/**
 * P-03 ligada ao servidor (F2, 09/12/2026): todas as leituras vêm de
 * jornada-servidor.tsx (detalhe, aulas, Momento Atual, Singular, apoios,
 * indicações, mapa ou MISA, relatório, marcos, orientações e agenda). Os ids
 * são os do servidor (Jornada e ocorrência); o grupo (`g`) é a ocorrência
 * aberta pela Agenda.
 */
export function Journey({
  personId,
  occurrenceId,
  groupId,
}: {
  personId: string;
  occurrenceId?: string;
  groupId?: string;
}) {
  const j = useJornadaServidor(personId);
  const lessonModal = useLessonModal({ onChanged: j.reler });
  const planModal = usePlanModal({ onChanged: j.reler });
  const [choosing, setChoosing] = useState(false);
  // Data do cabeçalho lida do servidor (mesma regra das telas renovadas).
  const hoje = useHojeServidor();
  const hojeRotulo =
    hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? (j.ref ? dayLabel(j.ref) : ""));
  const rows = j.rows;
  const group = groupId
    ? rows.find((o) => o.id === groupId && o.members.includes(personId))
    : undefined;
  const groupRecords = useAulasDasJornadas(group ? group.members : []);
  if (j.detalhe.codigo === "E-PERM")
    return <Empty>Jornada não encontrada. Volte à lista de alunos.</Empty>;
  const espera = EsperaServidor({
    leituras: j.essenciais,
    title: "Jornada do aluno",
    label: "Abrindo a jornada…",
  });
  if (espera || !j.person) return espera;
  const p = j.person;
  const pessoas = pessoasDasJornadas([], j.agenda.dados?.aulas ?? []);
  const titularNome = j.detalhe.dados?.titular?.nome ?? "";
  const ref = institutionalReference(p);
  if (group)
    return (
      <GrupoServidor.Provider value={{ records: groupRecords, pessoas, ref: j.ref, onChanged: j.reler }}>
      <div className="lp-journey tj-journey ds-scope is-group">
        <header className="tv-welcome tj-head" aria-label="Grupo">
          <div className="tv-welcome-text">
            <JourneyTop
              personId={p.id}
              name={group.name}
              occurrenceId={group.id}
            />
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
                <ul className="trw-pills" aria-label="Grupo e núcleo">
                  <li className="trw-pill is-instrument">
                    <Icon
                      name={group.kind === "Turma" ? "groups" : "group"}
                      size={16}
                    />
                    {group.kind}
                  </li>
                  <li className="trw-pill is-nucleus">
                    <Icon name="school" size={16} />
                    <span className="trw-pill-label">Núcleo</span>
                    {p.nucleus.split(" · ")[0]}
                  </li>
                  {p.nucleus.split(" · ")[1] && (
                    <li className="trw-pill is-stage">
                      <span className="trw-pill-label">Etapa</span>
                      {p.nucleus.split(" · ")[1]}
                    </li>
                  )}
                </ul>
              </div>
            </div>
            <GroupFacts group={group} rows={rows} />
          </div>
          <div className="tv-welcome-art" aria-hidden>
            <span className="tv-welcome-halo" />
            <img
              className="tv-art-s"
              src="/marca/marca-s.png"
              alt=""
              width="640"
              height="640"
            />
            <img
              className="tv-art-dots"
              src="/marca/marca-pontos.png"
              alt=""
              width="640"
              height="640"
            />
            <img
              className="tv-art-star"
              src="/marca/marca-estrela.png"
              alt=""
              width="640"
              height="640"
            />
          </div>
        </header>
        <div className="lp-journey-grid">
          <div className="lp-journey-main">
            <GroupTimeline group={group} rows={rows} personId={p.id} />
          </div>
          <aside className="lp-journey-side" aria-label="Contexto do grupo">
            <GroupMembers group={group} rows={rows} />
            <GuidanceCardServidor jornadaId={p.id} orientacoes={j.orientacoes} referencia={{ im: ref.im, nucleus: ref.nucleus, text: ref.text }} />
          </aside>
        </div>
      </div>
      </GrupoServidor.Provider>
    );
  const latest = j.lessons[0];
  const singular = j.singular;
  const teacherRole = singularTeacherRole(
    singular ? { level: singular.nivel, specialist: singular.especialista } : undefined,
    titularNome,
  );
  const moment = j.moment;
  const choices = rows
    .filter((o) => o.members.includes(p.id) && o.state !== "Cancelada")
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  const im = ref.im;
  const supports = j.apoios;
  // O retorno pedido pela Coordenação é do titular atual (AUD-01).
  const mine = j.detalhe.dados?.meuPapel === "titular";
  const indications = j.indicacoes;
  const map = j.mapa;
  const evolutions = j.observacoes;
  const firstName = p.name.split(" ")[0];
  const lessonCount = j.lessons.length;
  const next = j.next;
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
          <JourneyTop
            personId={p.id}
            name={p.name}
            occurrenceId={occurrenceId}
          />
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
              {titularNome || "Professor não informado nesta base"}
            </span>
          </p>
          <div
            className="tv-welcome-actions tj-actions"
            aria-label="Ações da jornada"
          >
            <button
              type="button"
              className="tj-act is-main"
              aria-expanded={choosing}
              aria-controls="journey-lesson-picker"
              onClick={() => setChoosing(!choosing)}
            >
              <span className="tj-act-icon" aria-hidden>
                <Icon name="edit_note" size={22} />
              </span>
              <span className="tj-act-text">
                <span className="d-only">Registrar aula de {firstName}</span>
                <span className="m-only">Registrar aula</span>
              </span>
              <Icon
                name={choosing ? "expand_less" : "expand_more"}
                size={20}
                className="tj-act-go"
              />
            </button>
            <button
              type="button"
              className="tj-act tone-green"
              aria-haspopup="dialog"
              onClick={() => planModal.open({ j: p.id })}
            >
              <span className="tj-act-icon" aria-hidden>
                <Icon name="event_note" size={22} />
              </span>
              <span className="tj-act-text">Planejar aula</span>
              <Icon name="arrow_forward" size={18} className="tj-act-go" />
            </button>
            <PortalLink
              screen="P-06"
              params={{ j: p.id }}
              className="tj-act tone-coral"
            >
              <span className="tj-act-icon" aria-hidden>
                <Icon name="support_agent" size={22} />
              </span>
              <span className="tj-act-text">
                <span className="d-only">Pedir apoio à coordenação</span>
                <span className="m-only">Pedir apoio</span>
              </span>
              <Icon name="arrow_forward" size={18} className="tj-act-go" />
            </PortalLink>
            <PortalLink
              screen="P-07"
              params={{ j: p.id }}
              className="tj-act tone-yellow"
            >
              <span className="tj-act-icon" aria-hidden>
                <Icon name="stars" size={22} />
              </span>
              <span className="tj-act-text">
                <span className="d-only">Indicar experiência musical</span>
                <span className="m-only">Indicar experiência</span>
              </span>
              <Icon name="arrow_forward" size={18} className="tj-act-go" />
            </PortalLink>
          </div>
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img
            className="tv-art-s"
            src="/marca/marca-s.png"
            alt=""
            width="640"
            height="640"
          />
          <img
            className="tv-art-dots"
            src="/marca/marca-pontos.png"
            alt=""
            width="640"
            height="640"
          />
          <img
            className="tv-art-star"
            src="/marca/marca-estrela.png"
            alt=""
            width="640"
            height="640"
          />
        </div>
      </header>

      <div id="journey-lesson-picker">
        {choosing && (
          <section
            className="tv-card tj-picker"
            aria-labelledby="tj-picker-title"
          >
            <div className="tv-card-head">
              <div>
                <h2 id="tj-picker-title">Qual aula deseja registrar?</h2>
                <p className="tv-card-sub">
                  Aulas de {firstName}, da mais recente para a mais antiga.
                </p>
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
                  <button
                    type="button"
                    className="tv-btn tv-btn-ghost"
                    aria-haspopup="dialog"
                    onClick={() =>
                      lessonModal.open({ j: p.id, o: o.id, substitution: !!o.substitute })
                    }
                  >
                    Abrir registro
                    <Icon name="arrow_forward" size={16} />
                  </button>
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
              {supports[0].ator === "Aguardando professor"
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
            {indications.length === 1
              ? "Experiência indicada"
              : "Experiências indicadas"}
          </span>
          <span className="tv-kpi-note">Vivência musical</span>
        </PortalLink>
        {next ? (
          <button
            type="button"
            className="tv-kpi tone-soft"
            aria-haspopup="dialog"
            onClick={() => planModal.open({ j: p.id, o: next.id })}
          >
            <span className="tv-kpi-icon" aria-hidden>
              <Icon name="event_note" size={22} />
            </span>
            <span className="tv-kpi-value">
              {dateLabel(next.date).slice(0, 5)}
            </span>
            <span className="tv-kpi-label">Próxima aula</span>
            <span className="tv-kpi-note">
              {next.time} ·{" "}
              {next.planned ? "Planejada" : "Sem planejamento"}
            </span>
          </button>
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
          <JourneyTimeline
            personId={p.id}
            firstName={p.name.split(" ")[0]}
            latest={latest}
            records={registrosDaJornada(j, p.id)}
            marcos={j.milestones}
            next={next}
            plan={next?.planned ? { objective: "" } : undefined}
            onChanged={j.reler}
          />
        </div>

        <aside className="lp-journey-side" aria-label="Contexto da jornada">
          {singular && (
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
                {ROLE_CONDUCTOR}: {singular.responsavel} · próxima revisão{" "}
                {singular.revisao ? dateLabel(singular.revisao) : "—"}
              </p>
              <p className="lp-singular-focus lp-clamp-2">
                <span className="lp-box-label">Foco</span>
                {singular.foco}
              </p>
              <details className="lp-more">
                <summary>
                  Ver acompanhamento
                  <Icon name="expand_more" size={18} />
                </summary>
                <div className="lp-side-body">
                  {singular.nivel && (
                    <div className="lp-side-box">
                      <span className="lp-box-label">Nível de suporte</span>
                      <p>
                        {singular.nivel}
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
                      {singular.estrategias.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  {/* F2: o servidor expõe ao professor só a versão vigente
                      compartilhada (sem campos restritos nem pedido vinculado). */}
                  <p className="lp-side-note">{singular.situacao}</p>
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
            canReview={mine}
            onChanged={j.reler}
          />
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
                      {evolutions[0].referencia} ·{" "}
                      {dateLabel(evolutions[0].data)}
                    </p>
                  </>
                ) : (
                  <p>Ainda sem observação registrada.</p>
                )
              ) : map && map.versao > 0 ? (
                <>
                  <span className="lp-box-label">
                    Última leitura registrada
                  </span>
                  <p>
                    Versão {map.versaoConteudo}
                    {map.data ? " · " + dateLabel(map.data) : ""}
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

          <GuidanceCardServidor
            jornadaId={p.id}
            orientacoes={j.orientacoes}
            referencia={{ im: ref.im, nucleus: ref.nucleus, text: ref.text }}
          />

          {supports.length > 0 && (
            <section className="lp-journey-card lp-side-card lp-support-card d-only">
              <div className="lp-side-row">
                <span className="lp-side-eyebrow is-orange">
                  <Icon name="support_agent" size={16} />
                  Apoio pedagógico
                </span>
              </div>
              {supports.map((r) => {
                const last = r.historico.at(-1);
                return (
                  <article className="lp-side-box" key={r.id}>
                    <div className="lp-side-row">
                      <strong className="lp-support-kind">{r.assunto}</strong>
                      <span className="lp-new-tag is-soft">{r.situacao}</span>
                    </div>
                    {last && <p>{last.texto}</p>}
                    <div className="lp-side-row lp-side-foot">
                      <span>
                        {last ? "Atualizado em " + dateLabel(last.registradoEm) : ""}
                      </span>
                      <span className="is-orange">
                        {r.ator === "Aguardando professor"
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
                <article className="lp-side-box lp-exp-item" key={r.id}>
                  <span className="lp-exp-icon" aria-hidden>
                    <Icon name="theater_comedy" size={20} />
                  </span>
                  <span>
                    <strong>{r.tipo}</strong>
                    <small>
                      Indicação de {r.autorNome || "autoria não informada"}
                    </small>
                    {r.situacao && (
                      <span className="lp-exp-state">
                        {r.situacao}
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
        </aside>
      </div>
      {lessonModal.modal}
      {planModal.modal}
    </div>
  );
}

function MomentCard({
  personId,
  version,
  date,
  author,
  blocks,
  canReview,
  onChanged,
}: {
  personId: string;
  version?: number;
  date?: string;
  author?: string;
  blocks: { label: string; values: string[] }[];
  /** Titular da jornada: revisa aqui mesmo, em modal (a P-05 segue aberta). */
  canReview: boolean;
  onChanged?: () => void;
}) {
  // Aberto no computador; recolhido no celular (referência mobile).
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      if (window.matchMedia("(max-width: 850px)").matches) setOpen(false);
    } catch {}
  }, []);
  const [reviewing, setReviewing] = useState(false);
  const [first, ...rest] = blocks;
  const actions = (
    <div className="tj-moment-actions">
      {canReview && (
        <button
          type="button"
          className="tv-btn tj-moment-review"
          aria-haspopup="dialog"
          onClick={() => setReviewing(true)}
        >
          <Icon name="edit_note" size={18} />
          {first ? "Revisar Momento Atual" : "Registrar Momento Atual"}
        </button>
      )}
      <PortalLink
        screen="P-05"
        params={{ j: personId }}
        className="tv-btn tv-btn-ghost"
      >
        <Icon name="manage_history" size={18} />
        Versões e registros
      </PortalLink>
    </div>
  );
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
                {actions}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="lp-moment-body" id="moment-body">
          <p className="lp-muted">
            Momento Atual ainda não registrado nesta Jornada.
          </p>
          {actions}
        </div>
      )}
      {reviewing && (
        <MomentReview personId={personId} onClose={() => setReviewing(false)} onChanged={onChanged} />
      )}
    </section>
  );
}

/** Próxima aula (P-19) em forma compacta: mesma ocorrência, estado e acesso. */
