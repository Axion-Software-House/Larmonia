"use client";
/**
 * C-03 · Detalhe da Situação (composição Stitch final, desktop e mobile).
 *
 * Lê o MESMO registro da C-02 (o pedido do servidor, pelo parâmetro `s`). Nada é
 * copiado. Blocos separados, como no domínio:
 * - Pedido original: assunto (`kind`), relato do professor (`context`) e a
 *   prioridade percebida pelo professor;
 * - Tentativas já realizadas (`strategies` e `related`);
 * - Contexto da Jornada: o Momento Atual, a mesma fonte da C-05;
 * - Histórico: o log do pedido com autoria e data preservadas;
 * - Responsável pela demanda (VC-06, CT-06/CT-07): fila compartilhada, com
 *   "Assumir", "Transferir", "Devolver à fila" e, para a Direção, "Reatribuir"
 *   (`support-queue.ts`); entradas restritas no histórico;
 * - Condução: a decisão (`decide()`), com a orientação ao professor e a
 *   justificativa institucional em campos distintos. A justificativa vira uma
 *   entrada própria e restrita; nunca é fundida ao texto compartilhado.
 * As ações são as do domínio (`actions`); os nomes do Stitch foram mapeados
 * para elas ("Concluir caso" = Encerrar pedido; "Encaminhar" = Manter em
 * acompanhamento com responsável definido). Referência temporal: hoje do
 * servidor, como a C-02.
 *
 * F2: o pedido vem de `GET /api/coordenacao/apoio/{id}/` (histórico completo,
 * com as entradas internas, no modelo do domínio); o "visto" (ESC-24) e a
 * decisão (ESC-23) vão ao servidor, que aplica `decide()` com o histórico
 * esperado. O Momento Atual é o vigente da Jornada no servidor.
 */
import { useEffect, useRef, useState } from "react";
import { momentLabels } from "@/data/catalog";
import {
  actor,
  REOPEN_REASON,
  actions,
  closed,
  priorities,
  PERTINENCE_REQUIRED,
  reopenCandidates,
  type Decision,
  type PertinenceResult,
} from "@/domain/support";
import type { LogEntry, Support } from "@/domain/models";
import { dateLabel } from "@/domain/selectors";
import type { SupportDoPedido } from "@/domain/coordenacao-servidor";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";
import { Modal } from "@/components/organisms/modal";
import {
  PriorityChip,
  isLate,
  queueLabel,
  requester,
  shortDate,
  stateTone,
  useHojeCoordenacao,
} from "@/features/coordenacao/overview";
import type { Tone } from "@/features/institutional/direction-light";
import {
  EsperaServidor,
  useAtuacao,
  useMomentoDaJornada,
  usePedidoCoordenacao,
} from "@/features/coordenacao/servidor";
import { usePessoaDaJornada } from "@/features/professor/servidor";
import { ForwardingCard } from "@/features/coordenacao/forwarding-card";
import { QueueCard } from "@/features/coordenacao/queue-card";
import { ASSIGNMENT_LABEL } from "@/domain/support-queue";
import {
  PurposeChoice,
  PURPOSE_REQUIRED,
} from "@/components/molecules/purpose-choice";
import {
  answeredBy,
  complementSituation,
  dayLabel,
  isComplementRequest,
  orientationSituation,
  pertinenceLines,
  purposeLabel,
  resumedAt,
  WITHDRAWN_LABEL,
} from "@/domain/orientation";
import { ReturnLink } from "@/components/organisms/support-timeline";
import {
  PertinenceChoice,
  pertinenceNext,
  pertinenceTitle,
} from "@/components/molecules/pertinence-choice";
import { SPONTANEOUS_LABEL, actOf, natureLine } from "@/domain/act-nature";
import type { Purpose } from "@/domain/support";
import { shownAuthor } from "@/domain/direction-signature";

const TZ = "America/Fortaleza";
const months = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
/** Data e hora gravadas, exibidas no fuso de Fortaleza (sem alterar o dado). */
const parts = (at: string) => {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(at));
  const g = (t: string) => f.find((p) => p.type === t)?.value || "";
  return {
    day: g("year") + "-" + g("month") + "-" + g("day"),
    time: g("hour") + ":" + g("minute"),
  };
};
const stamp = (at: string) => {
  const p = parts(at);
  return shortDate(p.day) + " · " + p.time;
};
const longDate = (at: string) => {
  const p = parts(at);
  return `${Number(p.day.slice(8, 10))} de ${months[Number(p.day.slice(5, 7)) - 1]} de ${p.day.slice(0, 4)}`;
};
/**
 * B2.6: a decisão leva a origem registrada (A6.2), nunca presumida pela tela:
 * a Direção atuando na C-03 não vira "Coordenação"; sem origem, rótulo neutro.
 */
const decisionPrefix = (l: LogEntry) =>
  l.origin === "direcao"
    ? "Decisão da Direção"
    : l.origin === "coordenacao"
      ? "Decisão da coordenação"
      : "Decisão registrada";
/** B2.6: ato da decisão quando a transição registrada o identifica. */
const decisionAct = (l: LogEntry, r?: Support) => {
  const a = r ? actOf(r, l).act : "";
  return ["Reabertura de pedido", "Encerramento de pedido"].includes(a)
    ? " · " + a
    : "";
};
const entryLabel = (l: LogEntry, r?: Support) =>
  l.kind === "request"
    ? "Pedido registrado"
    : l.kind === "orientation"
      ? "Orientação ao professor" +
        // Finalidade e situação calculada (B2.3); registros antigos sem finalidade, como antes.
        (purposeLabel(l)
          ? " · " +
            purposeLabel(l) +
            (r && orientationSituation(r, l) === "Aguardando resposta"
              ? " · Aguardando resposta"
              : r && orientationSituation(r, l) === "Respondida"
                ? " · Respondida"
                : r && orientationSituation(r, l) === "Sem efeito"
                  ? " · " + WITHDRAWN_LABEL
                  : "") +
            resumedNote(l, r)
          : "")
      : l.kind === "teacher-return"
        ? r && answeredBy(r, l) && isComplementRequest(answeredBy(r, l)!)
          ? // B2.5.1: envio do complemento solicitado (nunca inferido).
            "Complemento do professor · Atende ao pedido de complemento de " +
            dayLabel(answeredBy(r, l)!.at)
          : (l.returnKind === "atualizacao"
              ? // B2.6.1 · DB26-03: natureza gravada; nunca inferida.
                SPONTANEOUS_LABEL
              : "Retorno do professor") +
            // B2.4: retorno vinculado a uma orientação (nunca inferido).
            (r && answeredBy(r, l)
              ? " · Retorno à orientação de " + dayLabel(answeredBy(r, l)!.at)
              : "")
        : r && complementSituation(r, l)
          ? decisionPrefix(l) +
            " · Pedido de complemento · " +
            (complementSituation(r, l) === "Sem efeito"
              ? WITHDRAWN_LABEL
              : complementSituation(r, l)) +
            resumedNote(l, r)
          : l.kind === "assignment"
            ? l.assignment
              ? ASSIGNMENT_LABEL[l.assignment]
              : "Condução da demanda"
            : l.kind === "decision-record"
              ? "Justificativa institucional"
              : l.internal
                ? "Registro institucional anterior"
                : decisionPrefix(l) + decisionAct(l, r);
/** B2.6.1 · DB26-01: retomada na reabertura (data original preservada). */
const resumedNote = (l: LogEntry, r?: Support) =>
  r && resumedAt(r, l) ? " · Retomada em " + dayLabel(resumedAt(r, l)) : "";
/**
 * Fila em que o pedido fica depois da ação (mesma regra de `decide`). Na
 * reabertura, com solicitação mantida, o pedido fica com o professor (DB26-01-c).
 */
const queueAfter = (a: string, kept = false) =>
  ["Encerrar pedido", "Cancelar pedido"].includes(a)
    ? "Encerrados"
    : ["Orientar o professor", "Solicitar complemento"].includes(a) || kept
      ? "Aguardando professor"
      : "Com a Coordenação";

export function SupportDetail({ supportId }: { supportId?: string }) {
  const leitura = usePedidoCoordenacao(supportId);
  const r = leitura.pedido;
  const { momento: moment } = useMomentoDaJornada(r?.person);
  const { titular } = usePessoaDaJornada(r?.person);
  const now = useHojeCoordenacao();
  // ESC-24: o servidor marca a última entrada pública como vista pela
  // Coordenação (novidade da C-02); não é confirmação de recebimento.
  useEffect(() => {
    if (r) void enviarApi(`/api/coordenacao/apoio/${r.id}/visto/`, {}).catch(() => {});
  }, [r?.id, r?.log.length]);
  // Só apresentação no mobile: relato resumido, contexto da Jornada e
  // histórico iniciam recolhidos, com botão para abrir. No desktop tudo fica
  // sempre aberto. O conteúdo é o mesmo nas duas larguras.
  const [fullStory, setFullStory] = useState(false);
  const [openJourney, setOpenJourney] = useState(false);
  const [openHistory, setOpenHistory] = useState(false);
  const espera = supportId
    ? EsperaServidor({
        leituras: [leitura],
        title: "Detalhe da Situação",
        label: "Carregando o pedido",
        profile: "coordenacao",
      })
    : null;
  if (espera) return espera;
  if (!r)
    return (
      <div className="ls-page">
        <h1 id="page-title" tabIndex={-1} className="visually-hidden">
          Detalhe da Situação
        </h1>
        <p className="lq-empty">
          Selecione um pedido para analisar.{" "}
          <PortalLink screen="C-02">Abrir Central de Acompanhamento</PortalLink>
        </p>
      </div>
    );
  const person = r.pessoaNome
    ? { name: r.pessoaNome, instrument: r.descricao }
    : undefined;
  const teacher = requester(null, r);
  // Destinatário da orientação: quem fez o pedido ou, sem esse registro, o
  // titular atual (mesma regra de antes). A autoria exibida acima não presume
  // o titular (AUD-22); o destinatário continua sendo quem recebe.
  const recipient = r.docente || titular || teacher;
  const opened = r.log[0]?.at;
  // Fonte única: só o Momento Atual registrado; sem registro, a ausência aparece.
  const longStory = r.context.length > 220;
  const last = r.log.at(-1);
  const context = [0, 1, 3, 4].map((i) => ({
    label: momentLabels[i],
    value: moment?.values[i] || "Não registrado",
  }));
  // Padrão leve (09/12/2026): números de relance no lugar da tabela do topo.
  const late = isLate(r, now);
  const stTone: Tone =
    stateTone(r.state) === "secondary"
      ? "coral"
      : stateTone(r.state) === "tertiary"
        ? "yellow"
        : stateTone(r.state) === "outline"
          ? "green"
          : "blue";
  const prTone: Tone =
    r.coordPriority === "Urgente"
      ? "coral"
      : r.coordPriority === "Alta" || !r.coordPriority
        ? "yellow"
        : "blue";
  const facts: {
    label: string;
    value: string;
    note: string;
    icon: string;
    tone: Tone;
    empty?: boolean;
  }[] = [
    {
      label: "Situação",
      value: r.state,
      note: queueLabel(actor(r)),
      icon: "flag",
      tone: stTone,
    },
    {
      label: "Prioridade",
      value: r.coordPriority || "A definir",
      note: r.coordPriority ? "Da Coordenação" : "Defina na condução",
      icon: "priority_high",
      tone: prTone,
      empty: !r.coordPriority,
    },
    {
      label: "Responsável",
      value: r.responsible || "Sem responsável",
      note: "Pelo próximo passo",
      icon: "person",
      tone: "blue",
      empty: !r.responsible,
    },
    {
      label: "Prazo",
      value: r.deadline ? shortDate(r.deadline) : "Sem prazo",
      note: late
        ? "Prazo vencido"
        : r.deadline
          ? "Do próximo passo"
          : "Defina na condução",
      icon: "event",
      tone: late ? "coral" : "green",
      empty: !r.deadline,
    },
  ];
  return (
    <div className="ls-page cd-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero cd-hero"
        title={
          <>
            {person?.name || "Jornada"}
            {person && (
              <span className="cd-hero-inst"> · {person.instrument}</span>
            )}
          </>
        }
        lead={
          <>
            {teacher}
            {opened && <> · Aberto em {longDate(opened)}</>}
          </>
        }
      >
        <p className="cd-hero-tags">
          <span className="cd-tag tone-blue">
            <Icon name="help_center" size={16} />
            Pedido de apoio
          </span>
          <span className={`cd-tag tone-${stTone}`}>
            <span className="cd-tag-dot" aria-hidden />
            {queueLabel(actor(r))}
          </span>
          <PriorityChip r={r} />
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <PortalLink screen="C-02" className="tv-btn tv-btn-ghost">
            <Icon name="arrow_back" size={18} />
            <span className="d-only">Voltar para a Central</span>
            <span className="m-only">Central</span>
          </PortalLink>
          <PortalLink
            screen="C-05"
            params={{ j: r.person }}
            className="tv-btn tv-btn-ghost"
          >
            <Icon name="route" size={18} />
            Jornada do aluno
          </PortalLink>
        </div>
      </ScreenHero>

      <section
        className="dv-kpis ch-kpis cd-kpis"
        aria-label="Resumo do pedido"
      >
        {facts.map((f) => (
          <div key={f.label} className={`dv-kpi cd-kpi tone-${f.tone}`}>
            <span className="dv-kpi-icon" aria-hidden>
              <Icon name={f.icon} size={22} />
            </span>
            <span className="dv-kpi-label">{f.label}</span>
            <span className={`dv-kpi-value ${f.empty ? "is-empty" : ""}`}>
              {f.value}
            </span>
            <span className="dv-kpi-note">{f.note}</span>
          </div>
        ))}
      </section>

      <div className="ls-layout">
        <div className="ls-main">
          {/* VC-06 · CT-06/CT-07: responsável pela demanda na fila compartilhada. */}
          <QueueCard
            key={r.id + "-" + r.log.length}
            r={r}
            onDone={leitura.recarregar}
          />
          <section
            className="ls-card cd-card tone-coral"
            aria-labelledby="ls-original"
          >
            <div className="ls-card-head">
              <span className="ls-card-icon" aria-hidden>
                <Icon name="chat_bubble_outline" size={20} />
              </span>
              <div>
                <h2 id="ls-original">Pedido original</h2>
                <p className="d-only">Encaminhado pelo professor</p>
              </div>
              {opened && <span className="ls-time">{stamp(opened)}</span>}
            </div>
            <div className="ls-subject">
              <small>Assunto pedagógico</small>
              <p>{r.kind}</p>
            </div>
            <small className="ls-label">Relato do professor</small>
            <blockquote
              id={"ls-story-" + r.id}
              className={`ls-quote preserve-lines ${longStory && !fullStory ? "is-clamped" : ""}`}
            >
              {r.context}
            </blockquote>
            {longStory && (
              <button
                type="button"
                className="lq-link ls-more m-only"
                aria-expanded={fullStory}
                aria-controls={"ls-story-" + r.id}
                onClick={() => setFullStory(!fullStory)}
              >
                {fullStory ? "Mostrar menos" : "Ler relato completo"}
              </button>
            )}
            <p className="ls-muted">
              {r.teacherPriority
                ? "Prioridade percebida pelo professor"
                : "Prioridade registrada anteriormente"}
              : <strong>{r.teacherPriority || r.priority}</strong>
            </p>
          </section>

          <section
            className="ls-card cd-card tone-green"
            aria-labelledby="ls-attempts"
          >
            <div className="ls-card-head">
              <span className="ls-card-icon" aria-hidden>
                <Icon name="task_alt" size={20} />
              </span>
              <div>
                <h2 id="ls-attempts">
                  Tentativas e mediações já realizadas pelo docente
                </h2>
                <p>
                  Estratégias aplicadas em aula antes do pedido à coordenação
                </p>
              </div>
            </div>
            {r.strategies.length ? (
              <ul className="ls-attempts">
                {r.strategies.map((s, i) => (
                  <li key={i}>
                    <Icon name="task_alt" size={20} />
                    <span>
                      <small>Tentativa {i + 1}</small>
                      {s}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ls-muted">Nenhuma tentativa informada.</p>
            )}
            {r.related && (
              <p className="ls-related">
                <small>Contexto adicional</small>
                {r.related}
              </p>
            )}
          </section>

          <section
            className={`ls-card cd-card tone-yellow ${openJourney ? "" : "is-collapsed"}`}
            aria-labelledby="ls-journey"
          >
            <div className="ls-card-head">
              <span className="ls-card-icon" aria-hidden>
                <Icon name="music_note" size={20} />
              </span>
              <div>
                <h2 id="ls-journey">Contexto da Jornada Musical</h2>
                <p>Síntese consultiva do Momento Atual</p>
              </div>
            </div>
            <p className="ls-links">
              <PortalLink screen="C-05" params={{ j: r.person }}>
                Consultar jornada completa
                <Icon name="north_east" size={16} />
              </PortalLink>
              <PortalLink screen="C-11" params={{ j: r.person }}>
                Avaliar acompanhamento Singular
                <Icon name="north_east" size={16} />
              </PortalLink>
            </p>
            {!moment && (
              <p className="ls-muted ls-moment-empty cd-empty">
                <Icon name="hourglass_empty" size={20} />
                Momento Atual ainda não registrado nesta Jornada.
              </p>
            )}
            {moment && (
              <dl className="ls-context-grid" id={"ls-journey-body-" + r.id}>
                {context.map((c, i) => (
                  <div key={c.label} className={i ? "ls-extra" : ""}>
                    <dt>{c.label}</dt>
                    <dd>{c.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {moment && (
              <button
                type="button"
                className="lq-link ls-more ls-toggle m-only"
                aria-expanded={openJourney}
                aria-controls={"ls-journey-body-" + r.id}
                onClick={() => setOpenJourney(!openJourney)}
              >
                <Icon
                  name={openJourney ? "expand_less" : "expand_more"}
                  size={18}
                />
                {openJourney
                  ? "Recolher contexto"
                  : "Ver foco atual, estratégias e cuidados"}
              </button>
            )}
          </section>

          {/* VIS-02 (B2.2): no computador, entre o contexto e o histórico. */}
          <ForwardingCard
            list={r.encaminhamentos}
            place="d"
            closedSupport={closed(r)}
            today={now}
            onDone={leitura.recarregar}
          />
          <section
            className={`ls-card cd-card tone-blue ${openHistory ? "" : "is-collapsed"}`}
            aria-labelledby="ls-history"
          >
            <div className="ls-card-head">
              <span className="ls-card-icon" aria-hidden>
                <Icon name="history" size={20} />
              </span>
              <div>
                <h2 id="ls-history">Histórico da situação</h2>
                <p className="d-only">
                  {r.log.length} {r.log.length === 1 ? "registro" : "registros"}{" "}
                  · autoria e data preservadas
                </p>
              </div>
            </div>
            {last && (
              <p className="ls-history-summary m-only">
                {r.log.length} {r.log.length === 1 ? "registro" : "registros"} ·
                último em {stamp(last.at)} · {entryLabel(last)}
              </p>
            )}
            <ol className="ls-history" id={"ls-history-body-" + r.id}>
              {r.log.map((l, i) => (
                <li
                  key={l.at + "-" + i}
                  className={i === r.log.length - 1 ? "is-current" : ""}
                  data-kind={l.internal ? "internal" : l.kind || "decision"}
                >
                  <p className="ls-history-meta">
                    <time dateTime={l.at}>{stamp(l.at)}</time>
                    <span>{entryLabel(l, r)}</span>
                    {l.internal && (
                      <span className="ls-restricted">
                        <Icon name="lock" size={13} />
                        {l.kind === "decision-record"
                          ? "Justificativa institucional · restrita à Coordenação"
                          : l.kind === "assignment"
                            ? "Condução da demanda · restrita à Coordenação e à Direção"
                            : "Registro institucional anterior · restrito à Coordenação"}
                      </span>
                    )}
                  </p>
                  <p className="ls-history-author">{shownAuthor(l)}</p>
                  {/* B2.6: natureza e competência do ato (DI-01), sem inferência. */}
                  <p className="ls-history-nature">{natureLine(actOf(r, l))}</p>
                  {l.kind === "teacher-return" && (
                    <ReturnLink support={r} l={l} />
                  )}
                  {typeof l.reason === "string" && l.reason && (
                    <p className="preserve-lines ls-reason-line">
                      <strong>Motivo da reabertura:</strong> {l.reason}
                    </p>
                  )}
                  {/* B2.6.1 · DB26-01: avaliação registrada na reabertura. */}
                  {pertinenceLines(r, l).map((t) => (
                    <p className="ls-reason-line ls-pertinence-line" key={t}>
                      <strong>Pertinência:</strong> {t}
                    </p>
                  ))}
                  <p className="preserve-lines">{l.text}</p>
                  {/* VC-06 · CT-07: responsável anterior, novo e justificativa. */}
                  {l.kind === "assignment" && (
                    <p className="ls-reason-line cq-history-line">
                      <strong>Responsável anterior:</strong>{" "}
                      {l.previousHolder || "Disponível na fila"} ·{" "}
                      <strong>Novo responsável:</strong>{" "}
                      {l.newHolder ||
                        (l.pendingAssignment
                          ? "Pendente de atribuição institucional"
                          : "Disponível na fila")}
                    </p>
                  )}
                  {l.kind === "assignment" && l.justification && (
                    <p className="preserve-lines ls-reason-line">
                      <strong>Justificativa:</strong> {l.justification}
                    </p>
                  )}
                  {l.changes?.length ? (
                    <details>
                      <summary>Consultar alterações</summary>
                      <ul>
                        {l.changes.map((c, n) => (
                          <li key={n}>{c}</li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </li>
              ))}
            </ol>
            <button
              type="button"
              className="lq-link ls-more ls-toggle m-only"
              aria-expanded={openHistory}
              aria-controls={"ls-history-body-" + r.id}
              onClick={() => setOpenHistory(!openHistory)}
            >
              <Icon
                name={openHistory ? "expand_less" : "expand_more"}
                size={18}
              />
              {openHistory ? "Recolher histórico" : "Ver histórico completo"}
            </button>
          </section>
          {/* VIS-02 (B2.2): no celular, depois do histórico e antes da condução. */}
          <ForwardingCard
            list={r.encaminhamentos}
            place="m"
            closedSupport={closed(r)}
            today={now}
            onDone={leitura.recarregar}
          />
        </div>
        <DecisionForm
          key={r.id + "-" + r.log.length}
          r={r}
          teacher={recipient}
          onDone={leitura.recarregar}
        />
      </div>
    </div>
  );
}

/** Rótulo, ícone e rótulo curto do mobile (o nome acessível é o completo). */
const LABELS: Record<Decision, [string, string, string]> = {
  "Orientar o professor": ["Orientar professor", "lightbulb", "Orientar"],
  "Solicitar complemento": ["Pedir complemento", "add_circle", "Complemento"],
  "Manter em acompanhamento": [
    "Manter em acompanhamento",
    "fork_right",
    "Acompanhar",
  ],
  "Encerrar pedido": ["Encerrar pedido", "check_circle", "Encerrar"],
  "Cancelar pedido": ["Cancelar pedido", "cancel", "Cancelar pedido"],
  "Reabrir pedido": ["Reabrir pedido", "replay", "Reabrir pedido"],
};
const SUBMIT: Record<Decision, string> = {
  "Orientar o professor": "Conferir e registrar orientação",
  "Solicitar complemento": "Conferir pedido de complemento",
  "Manter em acompanhamento": "Conferir acompanhamento",
  "Encerrar pedido": "Conferir encerramento",
  "Cancelar pedido": "Conferir cancelamento",
  "Reabrir pedido": "Conferir reabertura",
};

function DecisionForm({
  r,
  teacher,
  onDone,
}: {
  r: SupportDoPedido;
  teacher: string;
  onDone: () => void;
}) {
  const { notice } = usePortal();
  const { atuacao } = useAtuacao();
  const chave = useRef(novaChave());
  const id = r.id;
  // A decisão tem duas partes distintas: o que é compartilhado com o professor
  // (orientação, pedido de complemento ou informação) e a justificativa
  // institucional, restrita à Coordenação. Não existe nota livre/diário.
  const draft = useDraft("decision-" + id, {
    action: closed(r) ? "Reabrir pedido" : "Orientar o professor",
    text: "",
    justification: "",
    owner: r.responsible || "Coordenação Pedagógica",
    priority: r.coordPriority || "A definir",
    deadline: r.deadline || "",
    // Finalidade (B2.3, DV-02): sem pré-seleção.
    purpose: "",
    // Motivo da reabertura (B2.5, VIS-04): só na ação "Reabrir pedido".
    reason: "",
    // B2.6.1 · DB26-01: escolhas de pertinência, sem pré-seleção.
    pertinence: {} as Record<string, string>,
  });
  const v = draft.value;
  const orienting = v.action === "Orientar o professor";
  const purpose = (v.purpose || "") as Purpose | "";
  const action = v.action as Decision;
  const closing = ["Encerrar pedido", "Cancelar pedido"].includes(v.action);
  const reopening = v.action === "Reabrir pedido";
  const reason = v.reason || "";
  // B2.6.1 · DB26-01: solicitações anteriores sem resposta a avaliar.
  const candidates = reopening ? reopenCandidates(r) : [];
  const choices = (v.pertinence || {}) as Record<string, string>;
  const kept = candidates.some((l) => choices[l.id as string] === "mantida");
  const [review, setReview] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [expected, setExpected] = useState(r.historicoEsperado);
  const [error, setError] = useState("");
  const justification = v.justification || "";
  const input = {
    internal: false,
    text: v.text,
    justification,
    action,
    owner: v.owner,
    priority: v.priority,
    deadline: v.deadline,
    expectedLogLength: expected,
    purpose: orienting && purpose ? purpose : undefined,
    // B2.5: a reabertura sempre leva o motivo; vazio é recusado no domínio.
    reason: reopening ? reason : undefined,
    pertinence: reopening
      ? candidates.map((l) => ({
          ref: l.id as string,
          result: choices[l.id as string] as PertinenceResult,
        }))
      : undefined,
    // B2.5.1 · DB25-01: o pedido de complemento exige devolutiva própria.
    requestReply: v.action === "Solicitar complemento" ? true : undefined,
  };
  const options = (
    closed(r)
      ? ["Reabrir pedido"]
      : Object.keys(actions).filter((a) => a !== "Reabrir pedido")
  ) as Decision[];
  const sharedLabel =
    v.action === "Orientar o professor"
      ? "Orientação ao professor"
      : v.action === "Solicitar complemento"
        ? "Pedido de complemento ao professor"
        : closing
          ? "Síntese e motivo do encerramento"
          : "Informação ao professor sobre esta decisão";
  const visibility =
    v.action === "Orientar o professor"
      ? "Esta orientação será compartilhada com o professor e ficará disponível em Orientações e no acompanhamento do pedido."
      : v.action === "Solicitar complemento"
        ? "O pedido de complemento será compartilhado com o professor no acompanhamento do pedido."
        : "Este registro será visível ao professor no acompanhamento do pedido.";
  // Padrão leve (09/12/2026): na página fica só o resumo e o botão; o
  // formulário abre numa janela. O formulário segue montado (rascunho e
  // verificadores) e a janela fecha sozinha depois do registro, porque o
  // componente é recriado quando o histórico cresce.
  const hasDraft = !!(v.text.trim() || justification.trim() || reason.trim());
  return (
    <section className="ls-decision" aria-labelledby="ls-decision">
      <div className="ls-decision-head">
        <span className="ls-card-icon" aria-hidden>
          <Icon name="assignment_turned_in" size={20} />
        </span>
        <div>
          <h2 id="ls-decision">Condução da situação</h2>
          <p>
            Selecione o próximo passo institucional e registre o direcionamento
          </p>
        </div>
      </div>
      <ul className="cd-lead">
        <li>
          <Icon name="inbox" size={18} />
          <span>Fila atual</span>
          <strong>{queueLabel(actor(r))}</strong>
        </li>
        <li>
          <Icon name="school" size={18} />
          <span>Destinatário</span>
          <strong>{teacher}</strong>
        </li>
        {hasDraft && (
          <li className="is-draft">
            <Icon name="edit_note" size={18} />
            <span>Rascunho</span>
            <strong>Em andamento</strong>
          </li>
        )}
      </ul>
      <button
        type="button"
        className="ls-submit cd-open-form"
        onClick={() => setFormOpen(true)}
      >
        <Icon name={closed(r) ? "replay" : "edit_note"} size={20} />
        {closed(r)
          ? "Reabrir pedido"
          : hasDraft
            ? "Continuar condução"
            : "Registrar condução"}
      </button>
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        icon="assignment_turned_in"
        eyebrow="Condução da situação"
        title="Registrar condução"
        lead="Selecione o próximo passo institucional e registre o direcionamento."
        closeLabel="Fechar condução"
        className="cd-decision-modal"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            if (v.priority === "A definir") {
              setError("Defina a prioridade da coordenação.");
              return;
            }
            if (orienting && !purpose) {
              setError(PURPOSE_REQUIRED);
              return;
            }
            if (reopening && !reason.trim()) {
              setError(REOPEN_REASON);
              return;
            }
            // DB26-01-f: nenhuma solicitação anterior sem escolha explícita.
            if (candidates.some((l) => !choices[l.id as string])) {
              setError(PERTINENCE_REQUIRED);
              return;
            }
            setExpected(r.historicoEsperado);
            setReview(true);
          }}
        >
          <fieldset className="ls-actions">
            <legend className="visually-hidden">Próximo passo</legend>
            {options.map((o) => (
              <label
                key={o}
                className={`ls-action ${o === "Cancelar pedido" ? "is-quiet" : ""}`}
              >
                <input
                  type="radio"
                  name={"next-" + id}
                  value={o}
                  aria-label={LABELS[o][0]}
                  checked={v.action === o}
                  onChange={() => draft.save({ ...v, action: o })}
                />
                <Icon name={LABELS[o][1]} size={18} />
                <span className="d-only">{LABELS[o][0]}</span>
                <span className="m-only" aria-hidden>
                  {LABELS[o][2]}
                </span>
              </label>
            ))}
          </fieldset>

          <div className="ls-recipient">
            <Icon name="send" size={18} />
            <p>
              <strong>Destinatário: {teacher}</strong>
              <span>Visibilidade: {visibility}</span>
            </p>
          </div>

          {orienting && (
            <div className="ls-field">
              <PurposeChoice
                name={"purpose-" + id}
                value={purpose}
                legendClassName="ls-field-label"
                onChange={(p) => draft.save({ ...v, purpose: p })}
              />
            </div>
          )}

          {reopening && (
            <div className="ls-field">
              <label className="ls-field-label" htmlFor={"reason-" + id}>
                Motivo da reabertura
              </label>
              <textarea
                id={"reason-" + id}
                className="ls-reason"
                aria-describedby={"reason-help-" + id}
                required
                rows={3}
                placeholder="Ex.: descreva o que mudou e por que o pedido precisa ser reaberto."
                value={reason}
                onChange={(e) => draft.save({ ...v, reason: e.target.value })}
              />
              {/* DB25-03: o motivo é compartilhável com o professor. */}
              <small id={"reason-help-" + id}>
                Registre por que este acompanhamento precisa ser retomado. Este
                motivo poderá ser consultado pelo professor. Registre uma
                justificativa adequada ao acompanhamento pedagógico, sem
                informações restritas.
              </small>
            </div>
          )}

          {/* B2.6.1 · DB26-01-b: depois do motivo, antes da comunicação. */}
          {reopening && (
            <PertinenceChoice
              name={"pertinence-" + id}
              pending={candidates}
              value={choices}
              error={
                error === PERTINENCE_REQUIRED &&
                candidates.some((l) => !choices[l.id as string])
                  ? error
                  : ""
              }
              onInvalid={() => setError(PERTINENCE_REQUIRED)}
              onChange={(ref, result) =>
                draft.save({ ...v, pertinence: { ...choices, [ref]: result } })
              }
            />
          )}

          <div className="ls-field">
            <label className="ls-field-label" htmlFor={"shared-" + id}>
              {sharedLabel}
            </label>
            <textarea
              id={"shared-" + id}
              className="ls-shared"
              aria-describedby={"shared-help-" + id}
              required
              rows={6}
              placeholder="Ex.: escreva a orientação que o professor receberá, em linguagem clara e acolhedora."
              value={v.text}
              onChange={(e) => draft.save({ ...v, text: e.target.value })}
            />
            <small id={"shared-help-" + id}>Visível ao professor.</small>
          </div>

          <div className="ls-field">
            <div className="ls-field-head">
              <label className="ls-field-label" htmlFor={"justification-" + id}>
                Justificativa institucional da decisão · opcional
              </label>
              <span className="ls-lock" id={"justification-lock-" + id}>
                <Icon name="lock" size={14} />
                Visibilidade: somente Coordenação autorizada
              </span>
            </div>
            <textarea
              id={"justification-" + id}
              className="ls-just"
              aria-describedby={`justification-lock-${id} justification-help-${id}`}
              rows={4}
              placeholder="Ex.: registre o critério da decisão para o histórico interno."
              value={justification}
              onChange={(e) =>
                draft.save({ ...v, justification: e.target.value })
              }
            />
            <small id={"justification-help-" + id}>
              Fica no histórico desta decisão, com autoria e data, e não é
              enviada ao professor.
            </small>
          </div>

          <label className="ls-field">
            <span className="ls-field-label">
              Responsável pelo próximo passo
            </span>
            <input
              required
              placeholder="Ex.: nome de quem conduz o próximo passo"
              value={v.owner}
              onChange={(e) => draft.save({ ...v, owner: e.target.value })}
            />
          </label>
          <div className="ls-pair">
            <label className="ls-field">
              <span className="ls-field-label">Prioridade da coordenação</span>
              <select
                value={v.priority}
                onChange={(e) => draft.save({ ...v, priority: e.target.value })}
              >
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            {!closing && (
              <label className="ls-field">
                <span className="ls-field-label">
                  {v.action === "Manter em acompanhamento"
                    ? "Data de revisão"
                    : "Prazo do próximo passo"}
                </span>
                <input
                  type="date"
                  required
                  value={v.deadline}
                  onChange={(e) =>
                    draft.save({ ...v, deadline: e.target.value })
                  }
                />
              </label>
            )}
          </div>
          {((error && error !== PERTINENCE_REQUIRED) || draft.error) && (
            <p className="error" role="alert">
              {(error !== PERTINENCE_REQUIRED && error) || draft.error}
            </p>
          )}
          <button type="submit" className="ls-submit" disabled={!draft.ready}>
            <Icon name="check_circle" size={20} />
            {SUBMIT[action]}
          </button>
          <div className="ls-after">
            <p>
              <span>
                Responsável: <strong>{v.owner || "A definir"}</strong>
              </span>
              {!closing && (
                <span>
                  Prazo:{" "}
                  <strong>
                    {v.deadline ? shortDate(v.deadline) : "A definir"}
                  </strong>
                </span>
              )}
            </p>
            {orienting && purpose === "info" ? (
              <p>
                Situação após registro: <strong>inalterada</strong> (&quot;
                {r.state}&quot;). A orientação aparece ao professor como{" "}
                <strong>&quot;Informativa&quot;</strong>, sem pedido de
                resposta.
              </p>
            ) : (
              <p>
                Situação após registro:{" "}
                <strong>&quot;{actions[action]}&quot;</strong>, na fila{" "}
                <strong>{queueAfter(v.action, kept)}</strong>.
                {orienting && purpose === "reply" && (
                  <>
                    {" "}
                    A orientação fica{" "}
                    <strong>&quot;Aguardando resposta&quot;</strong>.
                  </>
                )}
                {v.action === "Solicitar complemento" && (
                  <>
                    {" "}
                    O pedido de complemento fica{" "}
                    <strong>&quot;Pendente&quot;</strong> até o envio do
                    professor.
                  </>
                )}
              </p>
            )}
            <small>Rascunho guardado nesta sessão</small>
          </div>
        </form>
      </Modal>
      {review && (
        <ConfirmDialog
          title="Conferir decisão"
          onClose={() => setReview(false)}
          onConfirm={async () => {
            // ESC-23: o servidor aplica `decide()` com o histórico esperado;
            // a origem vem do contexto de atuação (A6.2), não do nome.
            await enviarApi(`/api/coordenacao/apoio/${id}/conducao/`, {
              chaveOperacao: chave.current,
              historicoEsperado: input.expectedLogLength,
              acao: input.action,
              texto: input.text,
              justificativa: input.justification,
              responsavel: input.owner,
              prioridade: input.priority,
              prazo: input.deadline,
              ...(input.purpose ? { finalidade: input.purpose } : {}),
              ...(input.reason !== undefined ? { motivo: input.reason } : {}),
              ...(input.requestReply ? { solicitarResposta: true } : {}),
              ...(input.pertinence ? { pertinencia: input.pertinence } : {}),
              ...(atuacao ? { atuacao } : {}),
            });
            chave.current = novaChave();
            draft.clear();
            notice(
              "Decisão registrada. O conteúdo compartilhado está disponível para o professor.",
            );
            onDone();
          }}
        >
          <h3>{v.action}</h3>
          {reopening && (
            <p className="preserve-lines">
              <strong>Motivo da reabertura:</strong> {reason.trim()}
            </p>
          )}
          {/* B2.6.1 · DB26-01: resumo da avaliação antes do registro. */}
          {reopening && candidates.length > 0 && (
            <>
              <p>
                <strong>Solicitações anteriores:</strong>
              </p>
              <ul className="ls-pertinence-summary">
                {candidates.map((l) => (
                  <li key={l.id as string}>
                    {pertinenceTitle(l)} de {dayLabel(l.at)}:{" "}
                    <strong>
                      {choices[l.id as string] === "mantida"
                        ? "Mantida"
                        : "Sem efeito"}
                    </strong>
                  </li>
                ))}
              </ul>
              <p>
                <strong>Próximo passo:</strong>{" "}
                {pertinenceNext(candidates, choices).split(" (")[0]}
              </p>
            </>
          )}
          {orienting && purpose && (
            <p>
              <strong>Finalidade:</strong>{" "}
              {purpose === "reply"
                ? "Requer resposta · resposta à Coordenação"
                : "Informativa"}
            </p>
          )}
          <p>
            {v.owner} · {v.priority}
            {!closing ? " · Até " + dateLabel(v.deadline) : ""}
          </p>
          <p>
            <strong>Visível ao professor:</strong> {v.text}
          </p>
          {justification.trim() && (
            <p>
              <strong>Justificativa institucional (restrita):</strong>{" "}
              {justification}
            </p>
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}
