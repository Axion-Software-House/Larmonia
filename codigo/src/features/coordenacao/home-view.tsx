"use client";
/**
 * C-01 · Visão Geral da Coordenação (composição Stitch final, desktop e mobile).
 *
 * Só apresenta dados que já existem no domínio; nada é criado para imitar os
 * exemplos do Stitch. Fontes:
 * - Pedidos de apoio (`supports`): com a Coordenação (`actor`) e prioridade da
 *   coordenação definida → "Precisa da sua atenção"; ainda sem prioridade
 *   definida (triagem) → "Aguardando triagem".
 * - Relatórios (`professor.reports`) em "Em análise" → atenção (revisão C-07).
 * - Núcleo Singular (`professor.singular`): ativo com data de revisão já
 *   alcançada → atenção; revisões futuras → prazos e marcos.
 * - Inconsistências abertas que não estão com o Atendimento → atenção (C-10).
 * - Indicações de experiências em "Em análise" → triagem (C-09 / C-12).
 * - Ciclos (`coordination.cycles`) não encerrados → ciclos em andamento.
 * - Datas futuras reais (prazo de pedido, revisão Singular, prazo de ciclo,
 *   fim de acesso temporário) → próximos prazos e marcos.
 * Desktop e mobile leem a mesma lista; muda só a composição.
 *
 * Referência temporal única: toda leitura de "hoje" nesta tela (cabeçalho,
 * período, próximos prazos, revisões do Singular, prazos dos ciclos e
 * revisão vencida das exceções) usa `today` de `domain/records`, a data de
 * referência do portal, a mesma convenção das telas P. Nenhum ponto da C-01
 * compara com a data do navegador.
 */
import type { ReactNode } from "react";
import { personById } from "@/data/catalog";
import { actor, closed } from "@/domain/support";
import {
  forwardingCurrent,
  forwardingStatus,
  forwardings,
  pendingWithCoordination,
} from "@/domain/forwarding";
import { exceptionStatus } from "@/domain/closure";
import { dateLabel, dayLabel } from "@/domain/selectors";
import { list, obj, str, today, type RecordData } from "@/domain/records";
import type { Person, PortalState } from "@/domain/models";
import { usePortal } from "@/infrastructure/portal-provider";
import { teacherOf } from "@/features/coordenacao/directory";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import type { RouteParams } from "@/domain/navigation";

type Tone = "primary" | "secondary" | "tertiary" | "error" | "neutral";
type Item = {
  id: string;
  /** Categoria (desktop, mobile). */
  kind: [string, string];
  kindTone: Tone;
  status: string;
  statusTone: Tone;
  icon: string;
  when: string;
  person?: Person;
  /** Rótulo conforme a natureza do registro (autoria não é titularidade). */
  teacherLabel: string;
  teacher: string;
  text: string;
  action: string;
  primary?: boolean;
  screen: string;
  params: RouteParams;
};
const rank: Record<string, number> = { Urgente: 0, Alta: 1, Regular: 2 };
const short = (iso: string) =>
  iso
    ? dateLabel(iso.slice(0, 10)) +
      (iso.length > 10
        ? ", " +
          new Date(iso).toLocaleTimeString("pt-BR", {
            timeZone: "America/Fortaleza",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "")
    : "";
const months = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];
const addDays = (date: string, n: number) => {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dayTag = (date: string) =>
  date === today
    ? "Hoje"
    : date === addDays(today, 1)
      ? "Amanhã"
      : date.slice(8, 10) + " " + months[Number(date.slice(5, 7)) - 1];
const monthDay = (date: string) =>
  date.slice(8, 10) + " " + months[Number(date.slice(5, 7)) - 1];

function attentionItems(state: PortalState): Item[] {
  const out: Item[] = [];
  state.supports
    .filter((s) => actor(s) === "Ação da coordenação" && !!s.coordPriority)
    .sort(
      (a, b) =>
        (rank[a.coordPriority || ""] ?? 3) -
          (rank[b.coordPriority || ""] ?? 3) ||
        (a.deadline || "9999").localeCompare(b.deadline || "9999"),
    )
    .forEach((s) =>
      out.push({
        id: s.id,
        kind: ["Pedido de apoio", "Apoio"],
        kindTone: "primary",
        status: s.state,
        statusTone: "secondary",
        icon: "support",
        when: s.deadline
          ? "Prazo: " + dateLabel(s.deadline)
          : short(s.log.filter((l) => !l.internal).at(-1)?.at || ""),
        person: personById(s.person),
        teacherLabel: "Pedido de",
        teacher: s.log[0]?.author || "",
        text: s.kind,
        action: "Ver situação",
        screen: "C-03",
        params: { j: s.person, s: s.id },
      }),
    );
  // Encaminhamentos da Direção pendentes com a Coordenação (B2.2, VIS-02):
  // item próprio, separado de pedido novo e de retorno do professor.
  forwardings(state)
    .filter(pendingWithCoordination)
    .forEach((f) => {
      const cur = forwardingCurrent(f);
      const s = state.supports.find((x) => x.id === f.supportId);
      out.push({
        id: "forwarding-" + f.id,
        kind: ["Encaminhamento da Direção", "Encaminhamento"],
        kindTone: "tertiary",
        status: forwardingStatus(f),
        statusTone: "secondary",
        icon: "assignment_turned_in",
        when: cur.due ? "Prazo: " + dateLabel(cur.due) : "Sem prazo registrado",
        person: personById(f.person),
        teacherLabel: "Responsável",
        teacher: cur.responsible || "Não informado",
        text: (s ? s.kind + " · " : "") + cur.request,
        action: "Ver encaminhamento",
        screen: "C-03",
        params: { j: f.person, s: f.supportId },
      });
    });
  Object.entries(state.professor.reports)
    .filter(([, r]) => str(obj(r).state) === "Em análise")
    .forEach(([pid, r]) => {
      const p = personById(pid);
      const rec = obj(r);
      out.push({
        id: "report-" + pid,
        kind: ["Relatório semestral", "Relatório"],
        kindTone: "neutral",
        status: "Em análise · versão " + str(rec.version),
        statusTone: "tertiary",
        icon: "description",
        when: dateLabel(str(rec.date)),
        person: p,
        teacherLabel: "Autor",
        teacher: str(rec.author) || "Autoria não informada",
        text: "Versão enviada pelo professor aguardando revisão da Coordenação.",
        action: "Revisar relatório",
        primary: true,
        screen: "C-07",
        params: { j: pid },
      });
    });
  Object.entries(state.professor.singular)
    .filter(([, g]) => g?.active && !!g.review && g.review <= today)
    .forEach(([pid, g]) => {
      const p = personById(pid);
      out.push({
        id: "singular-" + pid,
        kind: ["Núcleo Singular", "Singular"],
        kindTone: "primary",
        status: g.review < today ? "Revisão vencida" : "Revisão hoje",
        statusTone: "secondary",
        icon: "psychology",
        when: "Revisão: " + dateLabel(g.review),
        person: p,
        teacherLabel: "Professor titular",
        teacher: p ? teacherOf(state, p) : "",
        text: str(g.focus),
        action: "Acompanhar Singular",
        screen: "C-11",
        params: { j: pid },
      });
    });
  list(state.inconsistencies)
    .filter(
      (i) => !["Encerrada", "Aguardando Atendimento"].includes(str(i.state)),
    )
    .forEach((i) => {
      const p = personById(str(i.person));
      out.push({
        id: "issue-" + str(i.id),
        kind: ["Inconsistência", "Inconsistência"],
        kindTone: "error",
        status: str(i.state),
        statusTone: "neutral",
        icon: "flag",
        when: dateLabel(str(i.date)),
        person: p,
        teacherLabel: "Registrado por",
        teacher: str(i.author),
        text: [str(i.issue || i.kind), str(i.text)].filter(Boolean).join(": "),
        action: "Ver inconsistência",
        screen: "C-10",
        params: { "item-issues": str(i.id) },
      });
    });
  return out;
}

function triageItems(state: PortalState) {
  const supports = state.supports
    .filter((s) => actor(s) === "Ação da coordenação" && !s.coordPriority)
    .map((s) => ({
      id: s.id,
      person: personById(s.person),
      icon: "help_outline",
      tone: "primary" as Tone,
      what: "Pedido de apoio",
      teacher: s.log[0]?.author || "",
      when: dateLabel(s.log[0]?.at || ""),
      screen: "C-03",
      params: { j: s.person, s: s.id },
    }));
  const indications = list(state.indications)
    .filter((i) => str(i.state) === "Em análise")
    .map((i) => ({
      id: str(i.id),
      person: personById(str(i.person)),
      icon: "recommend",
      tone: "secondary" as Tone,
      what: "Indicação: " + str(i.type),
      teacher: str(i.author),
      when: dateLabel(str(i.date)),
      screen: i.type === "Recital / apresentação" ? "C-12" : "C-09",
      params: { "item-experiences": str(i.id) },
    }));
  return [...supports, ...indications];
}

function milestones(state: PortalState) {
  const rows: { date: string; title: string; detail: string }[] = [];
  const who = (id?: string) => {
    const p = id ? personById(id) : undefined;
    return p ? p.name + " · " + p.instrument : "";
  };
  state.supports
    .filter((s) => !closed(s) && s.deadline)
    .forEach((s) =>
      rows.push({
        date: s.deadline!,
        title: "Prazo do pedido de apoio",
        detail: [who(s.person), s.kind].filter(Boolean).join(" · "),
      }),
    );
  Object.entries(state.professor.singular)
    .filter(([, g]) => g?.active && g.review)
    .forEach(([pid, g]) =>
      rows.push({
        date: g.review,
        title: "Revisão do acompanhamento Singular",
        detail: who(pid),
      }),
    );
  list(obj(state.coordination).cycles)
    .filter((c) => str(c.state) !== "Encerrado" && str(c.deadline))
    .forEach((c) =>
      rows.push({
        date: str(c.deadline),
        title: "Prazo do ciclo · " + str(c.name),
        detail: str(c.kind),
      }),
    );
  list(obj(state.coordination).transitions)
    .filter((t) => str(t.end))
    .forEach((t) =>
      rows.push({
        date: str(t.end),
        title: "Fim do acesso temporário",
        detail: [who(str(t.pid)), str(t.teacher)].filter(Boolean).join(" · "),
      }),
    );
  return rows
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Três cards temáticos da faixa "Ciclos pedagógicos em andamento" (Stitch).
 * Cada um preserva a natureza do seu objeto:
 * - Relatório Semestral: relatórios em "Em análise" (mesmo estado que a C-07
 *   revisa) + o ciclo "Relatório semestral" aberto mais próximo, se houver.
 * - Nivelamento Formativo MIL: exceções "Não aplicável" dos mapas, contadas
 *   com `exceptionStatus` (a mesma função que a C-08 usa para cada exceção):
 *   "Aguardando validação" e "Revisão vencida" + o ciclo "Revisão do mapa"
 *   aberto mais próximo, se houver.
 * - Recital Larmonia: experiência institucional, não ciclo. Indicações ao
 *   Recital que não estão canceladas; a edição vem do campo `edition` das
 *   próprias indicações. A data do evento não tem fonte de dados e é omitida.
 */
function themeCards(state: PortalState) {
  const open = (kind: string) =>
    list(obj(state.coordination).cycles)
      .filter((c) => str(c.kind) === kind && str(c.state) !== "Encerrado")
      .sort((a, b) => str(a.deadline).localeCompare(str(b.deadline)))[0];
  const report = {
    pending: Object.values(state.professor.reports).filter(
      (r) => str(obj(r).state) === "Em análise",
    ).length,
    cycle: open("Relatório semestral"),
  };
  const exceptions = Object.entries(state.maps)
    .filter(([pid]) => !!personById(pid))
    .flatMap(([, m]) =>
      Object.values(obj(m?.contents)).filter(
        (c) => obj(c).state === "Não aplicável",
      ),
    )
    .map((c) => exceptionStatus(obj(c), today));
  const leveling = {
    waiting: exceptions.filter((x) => x === "Aguardando validação").length,
    overdue: exceptions.filter((x) => x === "Revisão vencida").length,
    cycle: open("Revisão do mapa"),
  };
  const indications = list(state.indications).filter(
    (i) =>
      str(i.type) === "Recital / apresentação" &&
      str(i.participation) !== "Cancelada" &&
      str(i.state) !== "Cancelada",
  );
  const editions = [
    ...new Set(indications.map((i) => str(i.edition)).filter(Boolean)),
  ];
  const recital = {
    count: indications.length,
    title: editions.length === 1 ? editions[0] : "Recital Larmonia",
  };
  return { report, leveling, recital };
}

/**
 * Prazo de um ciclo da C-06 (estado e data gravados pela própria C-06).
 * A condição é só a leitura da data, sempre contra a referência temporal da
 * C-01 (`today`, a data de referência do portal, a mesma das telas P):
 * prazo futuro, prazo hoje ou prazo vencido com o ciclo ainda aberto.
 * Nada é encerrado nem alterado.
 */
type DeadlineState = "no-prazo" | "hoje" | "vencido";
const deadlineState = (deadline: string): DeadlineState =>
  deadline < today ? "vencido" : deadline === today ? "hoje" : "no-prazo";
function CycleDeadline({
  cycle,
  mobile = false,
}: {
  cycle: RecordData;
  mobile?: boolean;
}) {
  const date = monthDay(str(cycle.deadline)).toLowerCase();
  const st = deadlineState(str(cycle.deadline));
  const cls =
    st === "vencido" ? "lc-late" : st === "hoje" ? "lc-due-today" : "";
  const label = {
    vencido: ["Prazo vencido em ", " · Prazo vencido: "],
    hoje: ["Prazo do ciclo: hoje, ", " · Prazo hoje: "],
    "no-prazo": ["Prazo do ciclo: ", " · Prazo: "],
  }[st];
  if (mobile)
    return (
      <span className={`m-only ${cls}`} data-deadline-state={st}>
        {label[1]}
        <strong>{date}</strong>
      </span>
    );
  return (
    <p className={`lc-cycle-date d-only ${cls}`} data-deadline-state={st}>
      <Icon name={st === "vencido" ? "event_busy" : "event"} size={16} />
      <span>
        {label[0]}
        <strong>{date}</strong>
        {st === "vencido" && " · ciclo aberto"}
      </span>
    </p>
  );
}

function SectionHead({
  icon,
  title,
  sub,
  aside,
}: {
  icon?: string;
  title: ReactNode;
  sub?: string;
  aside?: ReactNode;
}) {
  return (
    <div className="lc-head">
      <div>
        <h2>
          {icon && <Icon name={icon} size={20} />}
          {title}
        </h2>
        {sub && <p className="d-only">{sub}</p>}
      </div>
      {aside}
    </div>
  );
}

export function CoordinationHome() {
  const { state } = usePortal();
  const attention = attentionItems(state);
  const triage = triageItems(state);
  const marks = milestones(state);
  const { report, leveling, recital } = themeCards(state);
  const period = `${Number(today.slice(5, 7)) > 6 ? 2 : 1}º semestre · ${today.slice(0, 4)}`;
  const day = dayLabel(today);
  const dayText = day.charAt(0).toUpperCase() + day.slice(1);
  const near = (date: string) => date === today || date === addDays(today, 1);
  const total = attention.length + triage.length;
  return (
    <div className="lc-home">
      <header className="lc-hero">
        <div className="lc-hero-text">
          <p className="lc-eyebrow">
            <span className="lc-chip lc-chip--primary">
              <Icon name="psychology_alt" size={14} className="d-only" />
              <span className="d-only">Coordenação Pedagógica</span>
              <span className="m-only">Coordenação</span>
            </span>
            <span className="d-only lc-dot-sep">·</span>
            <span className="d-only">Portal Larmonia</span>
            <span className="m-only lc-eyebrow-date">{dayText}</span>
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Olá, Coordenação Pedagógica.
          </h1>
          <p className="lc-lead">
            <span className="d-only">
              Acompanhe o que precisa da sua atenção hoje para sustentar a
              continuidade pedagógica e o desenvolvimento humano da escola.
            </span>
            <span className="m-only">
              Acompanhe o que precisa da sua atenção hoje com serenidade e
              presença.
            </span>
          </p>
        </div>
        <div className="lc-period d-only">
          <span className="lc-period-icon">
            <Icon name="calendar_today" size={18} />
          </span>
          <span>
            <small>Hoje</small>
            <strong>
              {dayText} de {today.slice(0, 4)} · {period.split(" · ")[0]}
            </strong>
          </span>
        </div>
      </header>

      <section className="lc-principle" aria-label="Princípio norteador">
        <p>
          <Icon name="auto_stories" size={18} className="d-only" />
          <Icon name="music_note" size={18} className="m-only" />
          <span>
            <strong>
              “A música é o meio. O desenvolvimento humano é o propósito.”
            </strong>
            <span className="d-only">
              {" "}
              Princípio norteador: escuta ativa e respeito aos ritmos
              singulares.
            </span>
          </span>
        </p>
        <span className="lc-principle-count d-only">
          <span className="lc-dot" aria-hidden />
          {total === 1
            ? "1 situação aguarda a Coordenação"
            : `${total} situações aguardam a Coordenação`}
        </span>
      </section>

      <section
        className="lc-block lc-block--attention"
        aria-labelledby="lc-attention"
      >
        <SectionHead
          icon="inbox"
          title={<span id="lc-attention">Precisa da sua atenção</span>}
          sub="Situações que aguardam ação da Coordenação Pedagógica"
          aside={
            <span className="lc-count">
              <span className="d-only">
                {attention.length}{" "}
                {attention.length === 1 ? "situação" : "situações"}
              </span>
              <span className="m-only lc-count-dot">{attention.length}</span>
            </span>
          }
        />
        {attention.length ? (
          <div className="lc-attention">
            {attention.map((a) => (
              <article className="lc-card lc-att" key={a.id}>
                <span className={`lc-att-icon tone-${a.kindTone} d-only`}>
                  <Icon name={a.icon} size={20} />
                </span>
                <div className="lc-att-body">
                  <p className="lc-att-tags">
                    <span className={`lc-chip lc-chip--${a.kindTone}`}>
                      <span className="d-only">{a.kind[0]}</span>
                      <span className="m-only">{a.kind[1]}</span>
                    </span>
                    {a.status && (
                      <span className={`lc-chip lc-chip--${a.statusTone}`}>
                        {a.status}
                      </span>
                    )}
                    <span className="d-only lc-meta">
                      {a.when && <>· {a.when}</>}
                      {a.person && (
                        <>
                          {" · "}
                          <strong>{a.person.name}</strong> ·{" "}
                          {a.person.instrument}
                        </>
                      )}
                    </span>
                    <Icon
                      name={a.icon}
                      size={18}
                      className="m-only lc-att-mark"
                    />
                  </p>
                  {a.teacher && (
                    <p className="lc-att-teacher d-only">
                      {a.teacherLabel}: {a.teacher}
                    </p>
                  )}
                  <h3 className="m-only">
                    {a.person
                      ? a.person.name + " · " + a.person.instrument
                      : a.kind[0]}
                  </h3>
                  {a.teacher && (
                    <p className="lc-att-teacher-m m-only">{a.teacher}</p>
                  )}
                  <p className="lc-att-text">{a.text}</p>
                </div>
                <PortalLink
                  screen={a.screen}
                  params={a.params}
                  className={`lc-btn ${a.primary ? "lc-btn--primary" : ""}`}
                >
                  {a.action}
                  <Icon name="arrow_forward" size={16} />
                </PortalLink>
              </article>
            ))}
          </div>
        ) : (
          <p className="lc-card lc-empty">
            Nenhuma situação aguardando ação da Coordenação neste momento.
          </p>
        )}
      </section>

      <div className="lc-split">
        <section className="lc-block" aria-labelledby="lc-triage">
          <SectionHead
            title={
              <>
                <span id="lc-triage">Aguardando triagem</span>
                <span className="lc-chip lc-chip--secondary">
                  {triage.length}{" "}
                  {triage.length === 1 ? "pendente" : "pendentes"}
                </span>
              </>
            }
            aside={
              <PortalLink screen="C-02" className="lc-link">
                Abrir central
                <Icon name="arrow_forward" size={16} />
              </PortalLink>
            }
          />
          <div className="lc-card lc-triage">
            {triage.length ? (
              triage.map((t) => (
                <PortalLink
                  key={t.id}
                  screen={t.screen}
                  params={t.params}
                  className="lc-triage-row"
                >
                  <span className={`lc-triage-icon tone-${t.tone} d-only`}>
                    <Icon name={t.icon} size={18} />
                  </span>
                  <span className="lc-triage-text">
                    <strong>
                      {t.person?.name || "Jornada"}
                      {t.person && (
                        <span>
                          <span className="d-only">
                            {" "}
                            · {t.person.instrument}
                          </span>
                          <span className="m-only">
                            {" "}
                            ({t.person.instrument})
                          </span>
                        </span>
                      )}
                    </strong>
                    <small>
                      {t.what}
                      {t.teacher && " · " + t.teacher}
                      <span className="d-only">{t.when && " · " + t.when}</span>
                    </small>
                  </span>
                  <span className="lc-triage-act d-only">Avaliar</span>
                  <span className="lc-triage-when m-only">{t.when}</span>
                </PortalLink>
              ))
            ) : (
              <p className="lc-empty-inline">
                Nenhum pedido ou indicação aguardando triagem.
              </p>
            )}
          </div>
        </section>

        <section className="lc-block" aria-labelledby="lc-marks">
          <SectionHead
            title={
              <span id="lc-marks">
                <span className="d-only">Próximos prazos e marcos</span>
                <span className="m-only">Próximos prazos</span>
              </span>
            }
            aside={
              <Icon
                name="calendar_today"
                size={18}
                className="m-only lc-muted"
              />
            }
          />
          <div className="lc-card lc-marks">
            {marks.length ? (
              marks.slice(0, 4).map((m, i) => (
                <div className="lc-mark" key={i}>
                  <span
                    className={`lc-mark-day ${m.date === today ? "is-today" : ""} ${near(m.date) ? "is-near" : ""}`}
                  >
                    <small>
                      {near(m.date) ? dayTag(m.date) : monthDay(m.date)}
                    </small>
                    <strong className="d-only">{m.date.slice(8, 10)}</strong>
                  </span>
                  <span className="lc-mark-text">
                    <strong>{m.title}</strong>
                    {m.detail && <small>{m.detail}</small>}
                  </span>
                </div>
              ))
            ) : (
              <p className="lc-empty-inline">
                Nenhum prazo ou revisão registrada a partir de hoje.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="lc-block" aria-labelledby="lc-cycles">
        <SectionHead
          icon="sync_alt"
          title={
            <span id="lc-cycles">
              <span className="d-only">Ciclos pedagógicos em andamento</span>
              <span className="m-only">Ciclos em andamento</span>
            </span>
          }
          sub="Relatório e nivelamento em acompanhamento, e o Recital como experiência institucional"
          aside={<span className="m-only lc-muted-label">{period}</span>}
        />
        <div className="lc-cycles">
          <article className="lc-card lc-cycle" data-theme-card="relatorio">
            <div className="lc-cycle-top d-only">
              <span className="lc-cycle-kind">
                <span className="lc-cycle-icon">
                  <Icon name="assignment" size={18} />
                </span>
                {report.cycle
                  ? str(report.cycle.name)
                  : "Processo de relatório"}
              </span>
              {report.cycle && (
                <span className="lc-chip lc-chip--neutral">
                  {str(report.cycle.state) || "Aberto"}
                </span>
              )}
            </div>
            <h3>
              Relatório Semestral
              <Icon
                name="assignment_turned_in"
                size={20}
                className="m-only lc-cycle-mark"
              />
            </h3>
            <p className="lc-cycle-metric">
              <Icon name="rate_review" size={18} className="d-only" />
              <span>
                <strong>{report.pending}</strong> aguardando revisão
                {report.cycle && <CycleDeadline cycle={report.cycle} mobile />}
              </span>
            </p>
            {report.cycle && <CycleDeadline cycle={report.cycle} />}
            <PortalLink screen="C-07" className="lc-cycle-link">
              Revisar relatórios
              <Icon name="arrow_forward" size={16} className="d-only" />
              <Icon name="chevron_right" size={15} className="m-only" />
            </PortalLink>
          </article>

          <article className="lc-card lc-cycle" data-theme-card="nivelamento">
            <div className="lc-cycle-top d-only">
              <span className="lc-cycle-kind">
                <span className="lc-cycle-icon">
                  <Icon name="stairs" size={18} />
                </span>
                {leveling.cycle
                  ? str(leveling.cycle.name)
                  : "Nivelamento por conteúdo"}
              </span>
              {leveling.cycle && (
                <span className="lc-chip lc-chip--neutral">
                  {str(leveling.cycle.state) || "Aberto"}
                </span>
              )}
            </div>
            <h3>
              Nivelamento Formativo MIL
              <Icon
                name="equalizer"
                size={20}
                className="m-only lc-cycle-mark lc-cycle-mark--secondary"
              />
            </h3>
            <p className="lc-cycle-metric lc-cycle-metric--secondary">
              <Icon name="visibility" size={18} className="d-only" />
              <span>
                <strong>{leveling.waiting + leveling.overdue}</strong>{" "}
                {leveling.waiting + leveling.overdue === 1
                  ? "acompanhamento para revisão"
                  : "acompanhamentos para revisão"}
                {leveling.cycle && (
                  <CycleDeadline cycle={leveling.cycle} mobile />
                )}
              </span>
            </p>
            <p className="lc-cycle-sub">
              Exceções “Não aplicável”: {leveling.waiting} aguardando validação
              · {leveling.overdue} com revisão vencida
            </p>
            {leveling.cycle && <CycleDeadline cycle={leveling.cycle} />}
            <PortalLink
              screen="C-08"
              className="lc-cycle-link lc-cycle-link--secondary"
            >
              Acessar nivelamentos
              <Icon name="arrow_forward" size={16} className="d-only" />
              <Icon name="chevron_right" size={15} className="m-only" />
            </PortalLink>
          </article>

          <article
            className="lc-card lc-cycle lc-cycle--experience"
            data-theme-card="recital"
          >
            <div className="lc-cycle-top d-only">
              <span className="lc-cycle-kind">
                <span className="lc-cycle-icon lc-cycle-icon--experience">
                  <Icon name="theater_comedy" size={18} />
                </span>
                Experiência institucional
              </span>
            </div>
            <h3>
              {recital.title}
              <Icon
                name="festival"
                size={20}
                className="m-only lc-cycle-mark lc-cycle-mark--tertiary"
              />
            </h3>
            <p className="lc-cycle-metric">
              <Icon name="groups" size={18} className="d-only" />
              <span>
                <strong>{recital.count}</strong>{" "}
                {recital.count === 1 ? "indicação" : "indicações"} ao Recital
              </span>
            </p>
            <PortalLink
              screen="C-12"
              className="lc-cycle-link lc-cycle-link--tertiary"
            >
              Acompanhar Recital
              <Icon name="arrow_forward" size={16} className="d-only" />
              <Icon name="chevron_right" size={15} className="m-only" />
            </PortalLink>
          </article>
        </div>
      </section>

      <section className="lc-block" aria-labelledby="lc-quick">
        <SectionHead
          title={
            <span id="lc-quick">
              <span className="d-only">Acessos rápidos da Coordenação</span>
              <span className="m-only">Acesso rápido</span>
            </span>
          }
          sub="Atalhos para as rotinas de acompanhamento pedagógico"
        />
        <div className="lc-quick">
          {(
            [
              [
                "C-02",
                "Central",
                "Pedidos de apoio e acompanhamentos",
                "timeline",
                "primary",
              ],
              [
                "C-04",
                "Professores",
                "Carteiras e acompanhamento docente",
                "record_voice_over",
                "neutral",
              ],
              [
                "C-05",
                "Alunos",
                "Jornadas, registros e matrículas",
                "school",
                "secondary",
              ],
              [
                "C-11",
                "Núcleo Singular",
                "Suporte pedagógico individualizado",
                "psychology",
                "tertiary",
              ],
            ] as const
          ).map(([id, label, sub, icon, tone]) => (
            <PortalLink key={id} screen={id} className="lc-card lc-quick-card">
              <span className="lc-quick-top">
                <span className={`lc-quick-icon tone-${tone}`}>
                  <Icon name={icon} size={20} />
                </span>
                <Icon
                  name="arrow_forward"
                  size={16}
                  className="d-only lc-muted"
                />
              </span>
              <strong>{label}</strong>
              <small>{sub}</small>
            </PortalLink>
          ))}
        </div>
      </section>

      <footer className="lc-foot d-only">
        <span>
          <Icon name="volunteer_activism" size={18} />
          Cuidado formativo contínuo · Larmonia Música para a Vida
        </span>
        <span>{period}</span>
      </footer>
    </div>
  );
}
