"use client";
import { registeredMoment } from "@/domain/people";
/**
 * P-06 · Pedido de apoio pedagógico (composição Stitch).
 * Mesmo fluxo de antes: lista por jornada, pedido em duas etapas com
 * conferência, acompanhamento com conversa pública e retorno do professor.
 * Sem SLA, protocolo ou severidade; regra de pedido duplicado no domínio.
 */
import { author, uid } from "@/domain/records";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  demoDate,
  momentLabels,
  personById,
  supportKinds,
} from "@/data/catalog";
import {
  closed,
  publicLog,
  markRead,
  unread,
  reply,
  createSupport,
  teacherPriorities,
  actor,
  originName,
} from "@/domain/support";
import { hrefFor } from "@/domain/navigation";
import { dateLabel } from "@/domain/selectors";
import type { Person, Support } from "@/domain/models";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { Empty } from "@/components/molecules/section";
import { TextArea, Select, Field } from "@/components/molecules/field";
import { Button } from "@/components/atoms/button";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";
import { SupportTimeline } from "@/components/organisms/support-timeline";
import {
  dayLabel,
  isComplementRequest,
  orientationsOf,
  pendingRequests,
  replyTarget,
} from "@/domain/orientation";
import { REPLY_CHOICE, ReplyTarget } from "@/components/molecules/reply-target";
import { shownAuthor } from "@/domain/direction-signature";
import {
  ContextPanel,
  useRecordBack,
} from "@/components/molecules/record-layout";
import { Avatar } from "@/components/molecules/ds";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { dayLabel as dayLabelOf } from "@/domain/selectors";

const nextStep = (r: Support) =>
  actor(r) === "Encerrados"
    ? "Histórico preservado"
    : actor(r) === "Aguardando professor"
      ? "Próximo passo com você"
      : "Próximo passo com a coordenação";
const startedAt = (r: Support) => dateLabel(r.log[0]?.at);
const when = (at: string) =>
  new Date(at).toLocaleString("pt-BR", {
    timeZone: "America/Fortaleza",
    dateStyle: "short",
    timeStyle: "short",
  });

/** Cor da situação do pedido: com você (coral), com a Coordenação (azul), encerrado (cinza). */
const toneOf = (r: Support) =>
  closed(r)
    ? "is-closed"
    : actor(r) === "Aguardando professor"
      ? "st-voce"
      : "st-coordenacao";

/** Números dos pedidos da jornada (informativos; sem prazo nem desempenho). */
function SupportNumbers({ person }: { person: Person }) {
  const { state } = usePortal();
  const related = state.supports.filter(
    (s) => s.person === person.id || s.members.includes(person.id),
  );
  const open = related.filter((r) => !closed(r));
  const withYou = open.filter((r) => actor(r) === "Aguardando professor");
  const withCoord = open.length - withYou.length;
  const past = related.length - open.length;
  return (
    <section className="tv-kpis" aria-label="Resumo dos pedidos de apoio">
      <div className="tv-kpi">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="forum" size={22} />
        </span>
        <span className="tv-kpi-value">{open.length}</span>
        <span className="tv-kpi-label">Em acompanhamento</span>
        <span className="tv-kpi-note">Pedidos abertos nesta jornada</span>
      </div>
      <div className="tv-kpi tone-coral">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="reply" size={22} />
        </span>
        <span className="tv-kpi-value">{withYou.length}</span>
        <span className="tv-kpi-label">Com você</span>
        <span className="tv-kpi-note">Aguardam o seu retorno</span>
      </div>
      <div className="tv-kpi tone-yellow">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="support_agent" size={22} />
        </span>
        <span className="tv-kpi-value">{withCoord}</span>
        <span className="tv-kpi-label">Com a Coordenação</span>
        <span className="tv-kpi-note">Em análise ou orientação</span>
      </div>
      <div className="tv-kpi tone-soft">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="task_alt" size={22} />
        </span>
        <span className="tv-kpi-value">{past}</span>
        <span className="tv-kpi-label">{past === 1 ? "Encerrado" : "Encerrados"}</span>
        <span className="tv-kpi-note">Diálogo preservado</span>
      </div>
    </section>
  );
}

/** Voltar pela trilha real (mesma regra do RecordTop). */
function SupportBack({ person }: { person: Person }) {
  const backTo = useRecordBack({ j: person.id });
  return (
    <button type="button" className="tv-btn tv-btn-ghost tj-tool" onClick={backTo.go}>
      <Icon name="arrow_back" size={18} />
      <span className="d-only">{backTo.desktop}</span>
      <span className="m-only">{backTo.mobile}</span>
    </button>
  );
}

/** Moldura comum às três visões da P-06 (cabeçalho do novo padrão). */
function SupportFrame({
  person,
  title = "Pedido de Apoio Pedagógico",
  lead = "Canal de diálogo com a coordenação para orientar a condução pedagógica da jornada.",
  numbers = true,
  children,
}: {
  person?: Person;
  title?: string;
  lead?: ReactNode;
  /** Números dos pedidos (lista e acompanhamento; não no pedido novo). */
  numbers?: boolean;
  children: ReactNode;
}) {
  const hoje = useHojeServidor();
  return (
    <div className="lp-rec lp-rec-support-page tr-record tsp-support ds-scope">
      <header className="tv-welcome tsp-head">
        <div className="tv-welcome-text">
          {person && (
            <div className="tj-head-tools">
              <SupportBack person={person} />
            </div>
          )}
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? dayLabelOf(demoDate))}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            {title}
          </h1>
          <p className="tv-lead">{lead}</p>
          {person && (
            <div className="tj-name tr-student">
              <Avatar name={person.name} tone="strong" size="md" />
              <div className="tj-name-text">
                <strong className="tr-student-name">{person.name}</strong>
                <span className="tj-tag">
                  <Icon name="music_note" size={16} />
                  Jornada · {person.instrument} · {person.nucleus}
                </span>
              </div>
            </div>
          )}
          {person && (
            <p className="tj-meta">
              <span>
                <Icon name="person" size={16} />
                {author}
              </span>
            </p>
          )}
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
          <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
          <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
        </div>
      </header>
      {person && numbers && <SupportNumbers person={person} />}
      {children}
    </div>
  );
}

/** Contexto lateral: Momento Atual e registros, só para consulta. */
function JourneyContext({ person }: { person: Person }) {
  const { state } = usePortal();
  const moment = registeredMoment(state, person.id);
  const lastLesson = state.lessons
    .filter((l) => l.members.some((m) => m.id === person.id))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return (
    <ContextPanel
      icon="psychology"
      title="Momento Atual"
      className="tr-tone-yellow"
      meta="Consulta da jornada"
    >
      {moment?.values[1] ? (
        <div className="lp-rec-quote is-neutral">
          <span className="ds-label">{momentLabels[1]}</span>
          <p>{moment.values[1]}</p>
        </div>
      ) : (
        <p className="lp-rec-muted">Momento Atual ainda não registrado.</p>
      )}
      {lastLesson && (
        <p className="lp-rec-meta">
          <Icon name="event_available" size={16} />
          Última aula registrada: {dateLabel(lastLesson.date)}
        </p>
      )}
      <PortalLink screen="P-05" params={{ j: person.id }} className="lp-link">
        Abrir Momento Atual
        <Icon name="arrow_forward" size={16} />
      </PortalLink>
      <PortalLink screen="P-13" params={{ j: person.id }} className="lp-link">
        Consultar registros de aula
        <Icon name="arrow_forward" size={16} />
      </PortalLink>
    </ContextPanel>
  );
}

export function TeacherSupport({
  personId,
  supportId,
  isNew,
}: {
  personId: string;
  supportId?: string;
  isNew?: boolean;
}) {
  const { state, update } = usePortal();
  const p = personById(personId);
  const request = state.supports.find(
    (s) =>
      s.id === supportId &&
      (s.person === personId || s.members.includes(personId)),
  );
  const isUnread = !!request && unread(state, request);
  useEffect(() => {
    if (request && isUnread) {
      try {
        update((s) => markRead(s, request.id));
      } catch {}
    }
  }, [request?.id, isUnread]);
  if (!p)
    return (
      <SupportFrame>
        <Empty>Aluno não encontrado.</Empty>
      </SupportFrame>
    );
  if (isNew)
    return (
      <SupportFrame
        person={p}
        title="Novo pedido de apoio"
        numbers={false}
        lead="Descreva o que precisa de apoio. A coordenação analisa o pedido e responde no acompanhamento desta jornada."
      >
        <NewRequest key={p.id} personId={p.id} />
      </SupportFrame>
    );
  if (supportId && !request)
    return (
      <SupportFrame person={p}>
        <Empty>
          Pedido não encontrado nesta jornada.{" "}
          <PortalLink screen="P-06" params={{ j: p.id }}>
            Consultar pedidos do aluno
          </PortalLink>
        </Empty>
      </SupportFrame>
    );
  const related = state.supports.filter(
    (s) => s.person === personId || s.members.includes(personId),
  );
  if (request) {
    const log = publicLog(request);
    return (
      <SupportFrame person={p}>
        <div className="lp-rec-grid">
          <aside className="lp-rec-side" aria-label="Contexto do pedido">
            <ContextPanel
              icon="history"
              title="Outros pedidos"
              className="tr-tone-soft"
              meta={
                related.length > 1
                  ? related.length - 1 + " nesta jornada"
                  : "Nenhum outro pedido nesta jornada"
              }
            >
              <ul className="lp-sup-history">
                {related
                  .filter((r) => r.id !== request.id)
                  .map((r) => (
                    <li key={r.id}>
                      <strong>{r.kind}</strong>
                      <small>
                        {r.state} · {startedAt(r)}
                      </small>
                      <PortalLink
                        screen="P-06"
                        params={{ j: p.id, s: r.id }}
                        className="lp-link"
                      >
                        Abrir acompanhamento
                        <Icon name="arrow_forward" size={16} />
                      </PortalLink>
                    </li>
                  ))}
              </ul>
              <PortalLink
                screen="P-06"
                params={{ j: p.id }}
                className="lp-link"
              >
                Ver todos os pedidos desta jornada
                <Icon name="arrow_forward" size={16} />
              </PortalLink>
            </ContextPanel>
            <JourneyContext person={p} />
          </aside>
          <div className="lp-rec-main">
            <section
              className={`lp-rec-card lp-sup-card ${toneOf(request)}`}
              aria-labelledby="support-kind"
            >
              <div className="lp-sup-band">
                <span className="lp-sup-band-title">
                  <Icon
                    name={closed(request) ? "task_alt" : "lightbulb"}
                    size={20}
                  />
                  {nextStep(request)}
                </span>
                <span className="lp-sup-state">{request.state}</span>
              </div>
              <div className="lp-sup-body">
                <div className="lp-sup-head">
                  <div>
                    <span className="ds-label">Assunto em diálogo</span>
                    <h2 id="support-kind">{request.kind}</h2>
                  </div>
                  <span className="lp-sup-meta">
                    <Icon name="schedule" size={16} />
                    Iniciado em {startedAt(request)}
                  </span>
                </div>
                <p className="lp-sup-owner">
                  {request.responsible || "Coordenação Pedagógica"}
                  {request.deadline
                    ? " · Até " +
                      request.deadline.split("-").reverse().join("/")
                    : ""}
                </p>
                <PendingNext request={request} />
                <div className="lp-sup-thread">
                  <h3>Conversa e orientações</h3>
                  <SupportTimeline entries={log} support={request} />
                </div>
                <details className="lp-rec-more">
                  <summary>
                    Contexto do pedido
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <p>{request.context}</p>
                  <ul className="lp-sup-strategies">
                    {request.strategies.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </details>
              </div>
            </section>
            {!closed(request) && (
              <TeacherReply key={request.id} id={request.id} />
            )}
          </div>
        </div>
      </SupportFrame>
    );
  }
  const open = related.filter((r) => !closed(r));
  const past = related.filter((r) => closed(r));
  return (
    <SupportFrame person={p}>
      <div className="lp-rec-grid">
        <aside className="lp-rec-side" aria-label="Histórico e contexto">
          <ContextPanel
            icon="history"
            title="Histórico de apoios"
            className="tr-tone-soft"
            meta={
              past.length === 1
                ? "1 pedido encerrado"
                : past.length
                  ? past.length + " pedidos encerrados"
                  : "Nenhum pedido encerrado"
            }
          >
            <p className="lp-rec-muted">
              Pedidos concluídos ou cancelados desta jornada, com o diálogo
              preservado.
            </p>
            {past.length > 0 && (
              <ul className="lp-sup-history">
                {past.map((r) => (
                  <li key={r.id}>
                    <strong>{r.kind}</strong>
                    <small>
                      {r.state} · {startedAt(r)}
                    </small>
                    <PortalLink
                      screen="P-06"
                      params={{ j: p.id, s: r.id }}
                      className="lp-link"
                    >
                      Ver registro
                      <Icon name="arrow_forward" size={16} />
                    </PortalLink>
                  </li>
                ))}
              </ul>
            )}
            <PortalLink screen="P-13" params={{ j: p.id }} className="lp-link">
              Ver Linha do tempo da jornada
              <Icon name="arrow_forward" size={16} />
            </PortalLink>
          </ContextPanel>
          <JourneyContext person={p} />
        </aside>
        <div className="lp-rec-main">
          <h2 className="visually-hidden">Pedidos por assunto</h2>
          {open.map((r) => {
            const last = publicLog(r).at(-1);
            return (
              <section
                className={`lp-rec-card lp-sup-card ${toneOf(r)}`}
                key={r.id}
                aria-labelledby={"kind-" + r.id}
              >
                <div className="lp-sup-band">
                  <span className="lp-sup-band-title">
                    <Icon name="lightbulb" size={20} />
                    Pedido em acompanhamento
                  </span>
                  <span className="lp-sup-state">{r.state}</span>
                </div>
                <div className="lp-sup-body">
                  <div className="lp-sup-head">
                    <div>
                      <span className="ds-label">Assunto em diálogo</span>
                      <h3 id={"kind-" + r.id}>{r.kind}</h3>
                    </div>
                    <span className="lp-sup-meta">
                      <Icon name="schedule" size={16} />
                      Iniciado em {startedAt(r)}
                    </span>
                  </div>
                  {last && (
                    <blockquote className="lp-sup-last">
                      <span className="lp-sup-last-head">
                        <strong>{shownAuthor(last)}</strong>
                        <small>
                          {last.kind === "orientation" &&
                            (originName(last)
                              ? "Orientação da " + originName(last)
                              : "Orientação") + " · "}
                          Última mensagem em {when(last.at)}
                        </small>
                      </span>
                      <p>{last.text}</p>
                    </blockquote>
                  )}
                  <div className="lp-sup-actions">
                    <span className="lp-sup-next">{nextStep(r)}</span>
                    <PortalLink
                      screen="P-06"
                      params={{ j: p.id, s: r.id }}
                      className="lp-rec-primary"
                    >
                      <Icon name="forum" size={20} />
                      Abrir acompanhamento
                    </PortalLink>
                  </div>
                </div>
              </section>
            );
          })}
          <section
            className={`lp-rec-card lp-sup-new ${open.length ? "" : "is-first"}`}
            aria-labelledby="support-new"
          >
            <span className="lp-rec-head-icon" aria-hidden>
              <Icon name="help" size={22} />
            </span>
            <div>
              <h3 id="support-new">
                {open.length
                  ? "Precisa de apoio sobre outro tema?"
                  : "Precisa de apoio pedagógico?"}
              </h3>
              <p>
                {related.length
                  ? "Para um assunto já em acompanhamento, complemente o pedido existente. Para um tema novo, abra outro pedido."
                  : "Nenhum pedido nesta jornada. Registre uma solicitação quando precisar de apoio."}
              </p>
            </div>
            <PortalLink
              screen="P-06"
              params={{ j: p.id, novo: "1" }}
              className="lp-rec-soft-button"
            >
              <Icon name="add_circle" size={20} />
              Novo pedido de apoio
            </PortalLink>
          </section>
        </div>
      </div>
    </SupportFrame>
  );
}
/**
 * B2.4 · DV-03: o retorno do professor tem dois sentidos, sem ações
 * duplicadas.
 * - "reply": há orientação aguardando resposta, ou o pedido está com o
 *   professor (complemento e orientações anteriores ao B2.3, como antes).
 * - "update": atualização espontânea sobre o pedido, quando nenhuma orientação
 *   aguarda resposta e o pedido está com a Coordenação. Só para pedidos com
 *   orientação de finalidade registrada (B2.3); os demais mantêm o fluxo
 *   anterior.
 */
export function replyMode(r: Support): "reply" | "update" {
  if (pendingRequests(r).length || actor(r) === "Aguardando professor")
    return "reply";
  return orientationsOf(r).some((l) => l.expectsReply !== undefined)
    ? "update"
    : "reply";
}
export function TeacherReply({ id }: { id: string }) {
  const { state, update, notice } = usePortal();
  const draft = useDraft("reply-" + id, { text: "", outcome: "", target: "" });
  const [error, setError] = useState("");
  const r = state.supports.find((s) => s.id === id)!;
  const oriented = publicLog(r).some((l) => l.kind === "orientation");
  const mode = replyMode(r);
  // B2.4 · solicitações que aguardam resposta, em ordem cronológica
  // (orientações e, desde o B2.5.1, pedidos de complemento).
  const pending = pendingRequests(r).slice().reverse();
  const target =
    pending.length === 1
      ? (pending[0].id as string)
      : pending.some((l) => l.id === draft.value.target)
        ? draft.value.target
        : "";
  // DB25-01: envio de complemento não pergunta como a orientação ajudou.
  const selected = pending.find((l) => l.id === target);
  const complement =
    (!!selected && isComplementRequest(selected)) ||
    (pending.length > 0 && pending.every(isComplementRequest));
  // DB26-03-b: a atualização espontânea não pergunta como a orientação ajudou.
  const spontaneous = mode === "update" && !pending.length;
  const askOutcome = oriented && !complement && !spontaneous;
  return (
    <form
      className="record-form lp-form lp-sup-form"
      aria-labelledby={"reply-" + id}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending.length && !target) {
          setError(REPLY_CHOICE);
          return;
        }
        try {
          update((s) =>
            reply(
              s,
              id,
              draft.value.text,
              draft.value.outcome,
              new Date().toISOString(),
              // Conferência do histórico exibido ao professor (B2.1).
              r.log.length,
              // B2.4: vínculo com a orientação respondida; nunca inventado.
              pending.length ? target : undefined,
              // B2.6.1 · DB26-03-a: natureza gravada só no modo de atualização.
              spontaneous ? "atualizacao" : undefined,
            ),
          );
          draft.clear();
          setError("");
          notice(
            complement
              ? pending.length > 1
                ? "Complemento enviado. As outras solicitações continuam aguardando sua resposta."
                : "Complemento enviado. O acompanhamento continua aberto."
              : pending.length > 1
              ? "Resposta registrada. As outras orientações continuam aguardando sua resposta."
              : pending.length
                ? "Resposta registrada. O acompanhamento continua aberto."
                : mode === "update"
                  ? "Atualização registrada no pedido. O acompanhamento continua aberto."
                  : "Retorno registrado. O acompanhamento continua aberto.",
          );
        } catch (e) {
          setError(
            e instanceof Error ? e.message : "Não foi possível registrar.",
          );
        }
      }}
    >
      <fieldset className="record-fieldset lp-form-section">
        <legend className="lp-form-legend" id={"reply-" + id}>
          <span className="lp-form-num is-icon" aria-hidden>
            <Icon name="add_comment" size={18} />
          </span>
          <span className="lp-form-legend-text">
            {mode === "update"
              ? "Atualização sobre o pedido"
              : complement
                ? "Complemento solicitado"
                : oriented
                ? "Seu retorno"
                : "Complementar informações"}
          </span>
        </legend>
        {/* B2.4 · DEC-02: a resposta fica vinculada a uma orientação. */}
        <ReplyTarget
          name={"reply-target-" + id}
          pending={pending}
          value={target}
          onChange={(v) => draft.save({ ...draft.value, target: v })}
        />
        {mode === "update" && (
          <p className="op-update-note" role="note">
            <Icon name="info" size={18} />
            <span>
              Nenhuma orientação aguarda sua resposta. Esta atualização fica
              registrada no pedido, para a Coordenação, sem responder a uma
              orientação específica.
            </span>
          </p>
        )}
        {/* B2.3 · DEC-01: destinatário registrado nas orientações novas. */}
        {orientationsOf(r).some((l) => replyTarget(l)) && (
          <p className="op-line">
            <Icon name="send" size={16} /> Destinatário da resposta:{" "}
            <strong>Coordenação Pedagógica</strong>
          </p>
        )}
        {askOutcome && (
          <Select
            label="Como a orientação ajudou?"
            options={[
              "",
              "Ajudou",
              "Ajudou parcialmente",
              "Preciso de novo apoio",
              "Ainda não consegui aplicar",
            ]}
            value={draft.value.outcome}
            required
            onChange={(e) =>
              draft.save({ ...draft.value, outcome: e.target.value })
            }
          />
        )}
        <TextArea
          label={
            complement
              ? "Complemento para a Coordenação"
              : oriented
              ? "Conte o que aconteceu"
              : "Acrescente as informações para a coordenação"
          }
          value={draft.value.text}
          required
          onChange={(e) => draft.save({ ...draft.value, text: e.target.value })}
        />
      </fieldset>
      {(error || draft.error) && (
        <p className="error" role="alert">
          {error || draft.error}
        </p>
      )}
      <div className="form-actions lp-form-actions">
        <span className="draft-status">
          {draft.error
            ? "Rascunho não salvo"
            : "Rascunho guardado nesta sessão"}
        </span>
        <Button type="submit" variant="primary">
          <Icon name="send" size={20} />
          {mode === "update"
            ? "Enviar atualização"
            : complement
              ? "Enviar complemento"
              : oriented
              ? "Enviar retorno"
              : "Enviar complemento"}
        </Button>
      </div>
    </form>
  );
}
function NewRequest({ personId }: { personId: string }) {
  const { update, notice } = usePortal();
  const router = useRouter();
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const draft = useDraft("support-new-" + personId, {
    step: 1,
    kind: "",
    other: "",
    context: "",
    strategies: [] as string[],
    strategyOther: "",
    priority: "Preciso de orientação",
    extra: "",
  });
  const v = draft.value;
  const strategyOptions = [
    "Reduzir o trecho",
    "Oferecer modelo sonoro",
    "Mudar a mediação",
    "Propor uma pausa",
    "Ainda não consegui tentar",
    "Outro",
  ];
  const input = {
    person: personId,
    kind: v.kind === "Outro" ? v.other.trim() : v.kind,
    context: v.context.trim() + (v.extra ? "\n" + v.extra : ""),
    strategies: v.strategies.map((s) =>
      s === "Outro" ? v.strategyOther.trim() : s,
    ),
    priority: v.priority,
  };
  const person = personById(personId);
  return (
    <>
      <ol className="lp-steps" aria-label="Etapas do pedido">
        {["O que precisa de apoio", "Estratégias e contexto"].map((t, i) => (
          <li
            key={t}
            className={
              v.step === i + 1 ? "is-current" : v.step > i + 1 ? "is-done" : ""
            }
            aria-current={v.step === i + 1 ? "step" : undefined}
          >
            <span className="lp-steps-num" aria-hidden>
              {v.step > i + 1 ? <Icon name="check" size={16} /> : i + 1}
            </span>
            <span>
              <span className="visually-hidden">Etapa {i + 1} de 2: </span>
              {t}
            </span>
          </li>
        ))}
      </ol>
      <p className="step-label visually-hidden">
        Etapa {v.step} de 2 ·{" "}
        {v.step === 1 ? "O que precisa de apoio" : "Estratégias e contexto"}
      </p>
      <form
        className="record-form lp-form lp-sup-form"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          if (v.step === 1) {
            draft.save({ ...v, step: 2 });
            return;
          }
          if (
            !v.strategies.length ||
            (v.strategies.includes("Outro") && !v.strategyOther.trim())
          ) {
            setError(
              "Selecione as estratégias utilizadas e descreva a opção Outro.",
            );
            return;
          }
          setReview(true);
        }}
      >
        <fieldset className="record-fieldset lp-form-section">
          <legend className="lp-form-legend">
            <span className="lp-form-num" aria-hidden>
              {v.step}
            </span>
            <span className="lp-form-legend-text">
              {v.step === 1
                ? "O que precisa de apoio?"
                : "Estratégias e contexto"}
            </span>
            {v.step === 1 && (
              <span className="lp-form-badge">
                <span className="lp-form-required">* Campos obrigatórios</span>
              </span>
            )}
          </legend>
          {v.step === 1 ? (
            <>
              <div className="lp-sup-context" aria-label="Contexto vinculado">
                <span className="ds-label">Vinculado a</span>
                <span>
                  {person?.name} · {person?.instrument} · {person?.nucleus} ·{" "}
                  {author}
                </span>
              </div>
              <Select
                label="Assunto"
                options={["", ...supportKinds]}
                value={v.kind}
                required
                onChange={(e) => draft.save({ ...v, kind: e.target.value })}
              />
              {v.kind === "Outro" && (
                <Field
                  label="Qual é o assunto?"
                  value={v.other}
                  required
                  onChange={(e) => draft.save({ ...v, other: e.target.value })}
                />
              )}
              <TextArea
                label="O que você precisa acompanhar?"
                help="Descreva a situação observada na condução da jornada."
                value={v.context}
                required
                onChange={(e) => draft.save({ ...v, context: e.target.value })}
              />
            </>
          ) : (
            <>
              <fieldset className="lp-choice">
                <legend>O que você já tentou?</legend>
                <div className="lp-choice-options">
                  {strategyOptions.map((s) => (
                    <label key={s} className="lp-choice-option">
                      <input
                        type="checkbox"
                        checked={v.strategies.includes(s)}
                        onChange={(e) =>
                          draft.save({
                            ...v,
                            strategies: e.target.checked
                              ? [...v.strategies, s]
                              : v.strategies.filter((x) => x !== s),
                          })
                        }
                      />
                      <span>
                        <Icon
                          name="check"
                          size={16}
                          className="lp-choice-check"
                        />
                        {s}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {v.strategies.includes("Outro") && (
                <TextArea
                  required
                  label="Descreva a outra estratégia"
                  value={v.strategyOther}
                  onChange={(e) =>
                    draft.save({ ...v, strategyOther: e.target.value })
                  }
                />
              )}
              <Select
                label="Prioridade percebida"
                options={teacherPriorities}
                value={v.priority}
                onChange={(e) => draft.save({ ...v, priority: e.target.value })}
              />
              {v.priority === "É urgente" && (
                <p className="lp-rec-note">
                  <Icon name="info" size={18} />
                  <span>
                    Se precisa de atenção imediata, entre em contato diretamente
                    com a coordenação.
                  </span>
                </p>
              )}
              <details className="lp-rec-more" open={!!v.extra || undefined}>
                <summary>
                  Contexto adicional · opcional
                  <Icon name="expand_more" size={18} />
                </summary>
                <TextArea
                  label="Há algo mais que ajude a compreender?"
                  value={v.extra}
                  onChange={(e) => draft.save({ ...v, extra: e.target.value })}
                />
              </details>
            </>
          )}
        </fieldset>
        {(error || draft.error) && (
          <p className="error" role="alert">
            {error || draft.error}
          </p>
        )}
        <div className="form-actions lp-form-actions">
          <span className="draft-status">
            {draft.error
              ? "Rascunho não salvo"
              : "Rascunho guardado nesta sessão"}
          </span>
          {v.step === 2 ? (
            <button
              type="button"
              className="lp-form-secondary"
              onClick={() => draft.save({ ...v, step: 1 })}
            >
              Voltar
            </button>
          ) : (
            <PortalLink
              screen="P-06"
              params={{ j: personId }}
              className="lp-form-secondary"
            >
              Ver pedidos da jornada
            </PortalLink>
          )}
          <Button type="submit" variant="primary" disabled={!draft.ready}>
            {v.step === 1 ? "Continuar" : "Revisar pedido"}
            <Icon name="arrow_forward" size={20} />
          </Button>
        </div>
      </form>
      {review && (
        <ConfirmDialog
          title="Conferir pedido de apoio"
          onClose={() => setReview(false)}
          onConfirm={() => {
            const id = uid();
            update((s) =>
              createSupport(s, input, id, new Date().toISOString()),
            );
            draft.clear();
            notice("Pedido registrado para análise da coordenação.");
            router.push(hrefFor("P-06", { j: personId, s: id }));
          }}
        >
          <h3>{input.kind}</h3>
          <p>{input.context}</p>
          <ul>
            {input.strategies.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
          <p>Prioridade percebida: {input.priority}</p>
          <p>
            A solicitação será analisada pela coordenação. O pedido não ativa
            automaticamente o Singular.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

/**
 * B2.3 · P-06: próximo passo quando há orientações que aguardam resposta
 * (finalidade gravada). Sem orientação pendente, nada é exibido.
 */
function PendingNext({ request }: { request: Support }) {
  // B2.5.1 · DB25-01: orientações e pedidos de complemento pendentes.
  const pending = pendingRequests(request);
  if (!pending.length || actor(request) !== "Aguardando professor") return null;
  const onlyOrientations = !pending.some(isComplementRequest);
  const items = pending
    .slice()
    .reverse()
    .map(
      (l) =>
        (isComplementRequest(l)
          ? "Pedido de complemento"
          : originName(l) || "Orientação") +
        " (" +
        dayLabel(l.at).slice(0, 5) +
        ")",
    );
  const n = pending.length === 2 ? "Duas" : String(pending.length);
  return (
    <div className="lp-ori-next op-next">
      <span className="lp-rec-head-icon is-warm" aria-hidden>
        <Icon name="flag" size={20} />
      </span>
      <div>
        <span className="ds-label">Próximo passo</span>
        <p>
          {pending.length > 1
            ? onlyOrientations
              ? `${n} orientações aguardam sua resposta: ${items.slice(0, -1).join(", ")} e ${items.at(-1)}. Cada uma recebe a sua própria resposta.`
              : `${n} solicitações aguardam sua resposta: ${items.slice(0, -1).join(", ")} e ${items.at(-1)}. Cada uma recebe a sua própria resposta.`
            : onlyOrientations
              ? `Uma orientação aguarda sua resposta: ${items[0]}.`
              : `Um pedido de complemento aguarda seu envio: ${items[0]}.`}
        </p>
      </div>
    </div>
  );
}
