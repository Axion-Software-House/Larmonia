"use client";
/**
 * P-12 · Orientações — no padrão visual do novo Início do Professor
 * (06/12/2026, aprovado pela Direção): cartão de cabeçalho, números por
 * situação, barra de situação, filtro em menu suspenso e itens com a cor da
 * situação. Os blocos de domínio (orientação, complemento, respondida, sem
 * efeito, retorno da P-06) não mudam. Composição anterior: Stitch.
 * Orientações da Coordenação ligadas aos pedidos de apoio (mesma fonte da
 * lista anterior: pedidos com orientação pública). Resumo útil visível
 * (orientação vigente + próximo passo); pedido original e histórico sob
 * demanda. O retorno do professor usa o mesmo formulário da P-06.
 * Não há notas pedagógicas nem anotação interna.
 *
 * F2 (09/12/2026): os mesmos pedidos da P-06, lidos do servidor
 * (GET /api/professor/apoio/, só das Jornadas em que o professor é vigente,
 * sem entradas internas); "nova" pela marca de leitura do servidor (ESC-12);
 * o retorno usa o TeacherReply da P-06 (POST /apoio/{id}/retorno/).
 */
import { useContext, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageLoading } from "@/components/molecules/page-loading";
import { useDraft } from "@/infrastructure/use-draft";
import { actor, closed, originName, publicLog } from "@/domain/support";
import { searchText } from "@/domain/collections";
import { dateLabel, dayLabel as dayLabelLong } from "@/domain/selectors";
import type { Support } from "@/domain/models";
import { Dropdown } from "@/components/molecules/dropdown";
import { SegmentedBar } from "@/components/organisms/charts";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { Avatar } from "@/components/molecules/ds";
import { SupportTimeline } from "@/components/organisms/support-timeline";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ApoioServidor, TeacherReply, replyMode, useApoioServidor } from "./support";
import type { SupportDoServidor } from "@/domain/professor-servidor";

/** Novidade: orientação que o professor ainda não viu (servidor, ESC-12). */
const isNew = (r: Support) => !!(r as SupportDoServidor).novaOrientacao;
import {
  dayLabel,
  complementSituation,
  complementsOf,
  isComplementRequest,
  orientationRef,
  orientationSituation,
  orientationTitle,
  orientationsOf,
  pendingRequests,
  replyTarget,
  responseOf,
  returnAfter,
  resumedAt,
  resumedLabel,
  WITHDRAWN_LABEL,
  withdrawnAt,
  withdrawnNow,
} from "@/domain/orientation";
import type { LogEntry } from "@/domain/models";
import { shownAuthor } from "@/domain/direction-signature";

const filters = [
  "Todas",
  "Novas",
  "Com você",
  "Com a Coordenação",
  "Encerradas",
];
const when = (at?: string) =>
  at
    ? new Date(at).toLocaleString("pt-BR", {
        timeZone: "America/Fortaleza",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

function statusOf(r: Support) {
  const a = actor(r);
  // B2.3 · DV-06: orientações que aguardam resposta (finalidade gravada).
  // B2.5.1: orientações e pedidos de complemento pendentes.
  const pending = pendingRequests(r).length;
  if (pending && a === "Aguardando professor")
    return {
      label:
        pending > 1
          ? pending + " aguardam sua resposta"
          : "Aguardando sua resposta",
      tone: "amber",
      icon: "bolt",
    };
  return a === "Encerrados"
    ? { label: "Encerrada", tone: "neutral", icon: "task_alt" }
    : a === "Aguardando professor"
      ? { label: "Próximo passo com você", tone: "amber", icon: "bolt" }
      : { label: "Com a Coordenação", tone: "neutral", icon: "hourglass_top" };
}
/** Orientação mais recente informativa, com o pedido aberto e com a Coordenação. */
const informativeWithCoordination = (r: Support) =>
  actor(r) === "Ação da coordenação" &&
  latestOrientation(r)?.expectsReply === false;
function nextStep(r: Support, short = false) {
  const a = actor(r);
  if (pendingRequests(r).length > 1 && a === "Aguardando professor")
    return pendingRequests(r).some(isComplementRequest)
      ? "Atender a cada solicitação. Cada uma recebe a sua própria resposta; atender a uma não encerra a outra."
      : "Responder a cada orientação. Cada uma recebe a sua própria resposta; responder a uma não encerra a outra.";
  // Não atribui à Coordenação a análise de um retorno que não foi enviado (B2.3).
  if (informativeWithCoordination(r))
    return short
      ? "nenhuma resposta pedida por esta orientação. O pedido segue com a Coordenação."
      : "O pedido segue com a Coordenação. Esta orientação é informativa e não pede resposta.";
  if (a === "Encerrados")
    // B2.3: encerramento registrado pela Direção não é atribuído à
    // Coordenação. Registros sem origem mantêm o texto anterior.
    return publicLog(r)
      .filter((l) => l.kind === "decision")
      .at(-1)?.origin === "direcao"
      ? "Acompanhamento encerrado pela Direção. O histórico fica preservado."
      : "Acompanhamento encerrado pela Coordenação. O histórico fica preservado.";
  if (a === "Aguardando professor")
    // B2.6.1: complemento mantido na reabertura (situação "Reaberto").
    return r.state === "Precisa de complemento" ||
      (pendingRequests(r).length === 1 &&
        isComplementRequest(pendingRequests(r)[0]))
      ? "Enviar o complemento pedido pela Coordenação."
      : "Aplicar a orientação e registrar seu retorno à Coordenação.";
  return "Aguardando a análise da Coordenação sobre o seu retorno.";
}
const latestOrientation = (r: Support) =>
  publicLog(r)
    .filter((l) => l.kind === "orientation")
    .at(-1);

/** Tom da situação no novo padrão: com você (coral), com a Coordenação (azul), encerrada (cinza). */
const situacaoTom = (r: Support) =>
  actor(r) === "Encerrados" ? "encerrada" : actor(r) === "Aguardando professor" ? "comvoce" : "coordenacao";

function Tags({ r, isNew }: { r: Support; isNew: boolean }) {
  const st = statusOf(r);
  return (
    <span className="lp-ori-tags">
      {isNew && (
        <span className="tv-chip is-blue">
          <span className="tg-new-dot" aria-hidden />
          Nova orientação
        </span>
      )}
      <span className={`tg-state st-${situacaoTom(r)}`}>
        <Icon name={st.icon} size={14} />
        {st.label}
      </span>
    </span>
  );
}

function Detail({ r }: { r: Support }) {
  const { pessoaOf } = useContext(ApoioServidor);
  const p = pessoaOf(r.person);
  const log = publicLog(r);
  const request = log.find((l) => l.kind === "request");
  const latest = latestOrientation(r);
  // B2.3 · DV-06: todas as orientações que aguardam resposta, cada uma com
  // bloco próprio; B2.5.1 (DB25-01): também os pedidos de complemento.
  const pending = pendingRequests(r);
  const onlyOrientations = !pending.some(isComplementRequest);
  // Sem pendência: a solicitação mais recente (orientação ou complemento com finalidade).
  const shownLatest = [latest, complementsOf(r).at(-1)]
    .filter((l): l is LogEntry => !!l)
    .sort((a, b) => r.log.indexOf(a) - r.log.indexOf(b))
    .at(-1);
  // O retorno fica recolhido até o professor decidir responder; um rascunho
  // já iniciado reabre o formulário (mesma chave de rascunho da P-06).
  const [replying, setReplying] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("larmonia-next-draft:reply-" + r.id))
        setReplying(true);
    } catch {}
  }, [r.id]);
  // B2.4 · DV-03: a ação de resposta só aparece quando o pedido espera o
  // professor; sem pendência, a mesma área registra uma atualização sobre o
  // pedido, com rótulo próprio (sem ação duplicada).
  const update = replyMode(r) === "update";
  // DB25-01: a ação acompanha a solicitação pendente.
  const replyLabel = pending.length
    ? pending.every(isComplementRequest)
      ? "Enviar complemento"
      : "Responder à Coordenação"
    : r.state === "Precisa de complemento"
      ? "Enviar complemento"
      : update
        ? "Enviar atualização sobre o pedido"
        : "Responder à Coordenação";
  // B2.4: orientações já respondidas neste pedido (consulta no histórico).
  const answered = orientationsOf(r).filter(
    (l) => orientationSituation(r, l) === "Respondida",
  );
  const attended = complementsOf(r).filter(
    (l) => complementSituation(r, l) === "Atendido",
  );
  return (
    <section
      className="lp-rec-card lp-ori-detail"
      aria-labelledby={"ori-detail-" + r.id}
    >
      <Tags r={r} isNew={isNew(r)} />
      <div className="lp-ori-detail-id">
        <Avatar name={p?.name} tone="blue" size="lg" />
        <div>
          <h2 id={"ori-detail-" + r.id}>{p?.name || "Jornada"}</h2>
          <span className="lp-rec-sub">
            {p ? `${p.instrument} · ${p.nucleus}` : ""}
          </span>
        </div>
      </div>
      <p className="lp-ori-subject">
        Assunto: <strong>{r.kind}</strong>
      </p>
      {(pending.length > 1 ||
        (pending.length === 1 &&
          answered.length + attended.length > 0)) && (
        <p className="ds-label op-pending-title">
          {onlyOrientations
            ? pending.length > 1
              ? pending.length + " orientações aguardam sua resposta"
              : "1 orientação aguarda sua resposta"
            : pending.length > 1
              ? pending.length + " solicitações aguardam sua resposta"
              : "1 solicitação aguarda sua resposta"}
        </p>
      )}
      {[
        ...(pending.length ? pending : shownLatest ? [shownLatest] : []),
        // B2.6.1 · DB26-01: decisões "sem efeito" da reabertura atual,
        // consultáveis e sem ação de resposta.
        ...(closed(r) ? [] : withdrawnNow(r)).filter(
          (l) => l !== shownLatest || pending.length > 0,
        ),
      ].map(
        (l, i) =>
          isComplementRequest(l) ? (
            <ComplementBlock key={l.id || l.at + "-" + i} r={r} l={l} />
          ) : (
            <OrientationBlock key={l.id || l.at + "-" + i} r={r} l={l} />
          ),
      )}
      {pending.length > 0 && answered.length > 0 && (
        <p className="op-line op-line-sm">
          Já respondida{answered.length > 1 ? "s" : ""}:{" "}
          {answered.map((l) => orientationRef(l)).join("; ")}. Consulte no
          histórico do acompanhamento.
        </p>
      )}
      {pending.length > 0 && attended.length > 0 && (
        <p className="op-line op-line-sm">
          Já atendido{attended.length > 1 ? "s" : ""}:{" "}
          {attended.map((l) => orientationRef(l)).join("; ")}. Consulte no
          histórico do acompanhamento.
        </p>
      )}
      <div className="lp-ori-next">
        <span className="lp-rec-head-icon is-warm" aria-hidden>
          <Icon name="flag" size={20} />
        </span>
        <div>
          <span className="ds-label">Próximo passo</span>
          <p>{nextStep(r)}</p>
          {r.deadline && !closed(r) && (
            <small>
              Retorno previsto até {r.deadline.split("-").reverse().join("/")}
              {r.responsible ? " · " + r.responsible : ""}
            </small>
          )}
        </div>
      </div>
      {!closed(r) ? (
        <>
          {!replying && (
            <button
              type="button"
              className={(update ? "tv-btn tv-btn-ghost" : "tv-btn tv-btn-primary") + " lp-ori-reply-open"}
              aria-expanded={false}
              aria-controls={"ori-reply-" + r.id}
              onClick={() => setReplying(true)}
            >
              <Icon name={update ? "edit_note" : "reply"} size={20} />
              {replyLabel}
            </button>
          )}
          {replying && (
            <div className="lp-ori-reply" id={"ori-reply-" + r.id}>
              <TeacherReply key={r.id} id={r.id} />
              <button
                type="button"
                className="lp-link lp-ori-reply-close"
                onClick={() => setReplying(false)}
              >
                {update
                  ? "Recolher atualização (o rascunho fica salvo)"
                  : "Recolher resposta (o rascunho fica salvo)"}
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="lp-rec-note">
          <Icon name="info" size={18} />
          <span>
            {latest?.expectsReply === false
              ? "Pedido encerrado. Esta orientação informativa não reabre o pedido e fica disponível para consulta."
              : "Acompanhamento encerrado. Encerrar esta orientação não encerra a Jornada nem outros acompanhamentos."}
          </span>
        </p>
      )}
      {(request || r.context) && (
        <details className="lp-rec-more lp-ori-request">
          <summary>
            <span>
              <Icon name="record_voice_over" size={18} />
              Pedido original do professor
              {request ? " · " + dateLabel(request.at) : ""}
            </span>
            <Icon name="expand_more" size={18} />
          </summary>
          <blockquote>{request?.text || r.context}</blockquote>
          {r.strategies.length > 0 && (
            <p className="lp-rec-muted">
              Já tentado: {r.strategies.join(" · ")}
            </p>
          )}
        </details>
      )}
      <details className="lp-rec-more lp-ori-history">
        <summary>
          <span>
            <Icon name="history" size={18} />
            Histórico do acompanhamento ({log.length})
          </span>
          <Icon name="expand_more" size={18} />
        </summary>
        <div className="lp-sup-thread">
          <SupportTimeline entries={log} support={r} />
        </div>
      </details>
      {/* Ações lado a lado e do mesmo tamanho (padrão das telas novas). */}
      <div className="lp-ori-links tg-actions">
        <PortalLink screen="P-03" params={{ j: r.person }} className="tv-btn tv-btn-ghost">
          <Icon name="auto_stories" size={18} />
          Abrir jornada
        </PortalLink>
        <PortalLink screen="P-06" params={{ j: r.person, s: r.id }} className="tv-btn tv-btn-ghost">
          <Icon name="support_agent" size={18} />
          Abrir pedido de apoio
        </PortalLink>
      </div>
      {request && <p className="tg-sent">Pedido de apoio enviado em {dateLabel(request.at)}.</p>}
    </section>
  );
}

export function OrientationsView() {
  const { ctx, pedidos } = useApoioServidor();
  if (!pedidos.dados)
    return (
      <div className="lp-rec ds-scope">
        <h1 id="page-title" tabIndex={-1}>
          Orientações
        </h1>
        {pedidos.erro ? <p role="alert">{pedidos.erro}</p> : <PageLoading label="Abrindo as orientações…" />}
      </div>
    );
  return (
    <ApoioServidor.Provider value={ctx}>
      <OrientationsList />
    </ApoioServidor.Provider>
  );
}

function OrientationsList() {
  const { supports, pessoaOf, ref } = useContext(ApoioServidor);
  const q = useSearchParams();
  // Orientações das Jornadas em que o professor é vigente (escopo do
  // servidor), com as encerradas como histórico.
  const rows = supports.filter(
    (r) =>
      r.log.some((l) => l.kind === "orientation" && !l.internal) ||
      // B2.5.1 · DB25-01: pedidos de complemento com devolutiva própria.
      complementsOf(r).length > 0,
  );
  const view = useDraft("orientations-view", {
    id: "",
    query: "",
    filter: "Todas",
  });
  const { query, filter } = view.value;
  const match = (r: Support, f: string) =>
    f === "Todas" ||
    (f === "Novas" && isNew(r)) ||
    (f === "Com você" && actor(r) === "Aguardando professor") ||
    (f === "Com a Coordenação" && actor(r) === "Ação da coordenação") ||
    (f === "Encerradas" && actor(r) === "Encerrados");
  const found = rows.filter((r) => {
    const p = pessoaOf(r.person);
    return searchText([p?.name, p?.instrument, r.kind].join(" ")).includes(
      searchText(query),
    );
  });
  const shown = found
    .filter((r) => match(r, filter))
    .sort((a, b) => Number(closed(a)) - Number(closed(b)));
  const selectedId =
    q.get("s") && shown.some((r) => r.id === q.get("s")) && !view.value.id
      ? q.get("s")
      : view.value.id;
  const selected =
    shown.find((r) => r.id === selectedId) ||
    shown.find((r) => !closed(r)) ||
    shown[0];
  const active = rows.filter((r) => !closed(r)).length;
  const done = rows.length - active;
  const selIndex = selected ? shown.indexOf(selected) : -1;
  const hoje = useHojeServidor();
  const comVoce = rows.filter((r) => actor(r) === "Aguardando professor").length;
  const comCoord = rows.filter((r) => actor(r) === "Ação da coordenação").length;
  const novas = rows.filter((r) => isNew(r)).length;
  const porSituacao = [
    { key: "comvoce", label: "Com você", value: comVoce },
    { key: "coordenacao", label: "Com a Coordenação", value: comCoord },
    { key: "encerrada", label: "Encerradas", value: done },
  ];
  return (
    <div className="lp-rec lp-rec-ori tg-guidance ds-scope">
      <header className="tv-welcome tg-head">
        <div className="tv-welcome-text">
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? (ref ? dayLabelLong(ref) : ""))}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Orientações
          </h1>
          <p className="tv-lead">
            Retornos da Coordenação e da Direção sobre as jornadas dos seus alunos:{" "}
            <strong>{active === 1 ? "1 ativa" : `${active} ativas`}</strong>
            {done ? ` e ${done === 1 ? "1 encerrada" : `${done} encerradas`}` : ""}.
          </p>
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
          <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
          <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
        </div>
      </header>

      <section className="tv-kpis" aria-label="Resumo das orientações">
        <div className="tv-kpi tone-coral">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="bolt" size={22} />
          </span>
          <span className="tv-kpi-value">{comVoce}</span>
          <span className="tv-kpi-label">Com você</span>
          <span className="tv-kpi-note">Aguardando sua resposta</span>
        </div>
        <div className="tv-kpi tone-blue">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="hourglass_top" size={22} />
          </span>
          <span className="tv-kpi-value">{comCoord}</span>
          <span className="tv-kpi-label">Com a Coordenação</span>
          <span className="tv-kpi-note">Em análise</span>
        </div>
        <div className="tv-kpi tone-yellow">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="mark_email_unread" size={22} />
          </span>
          <span className="tv-kpi-value">{novas}</span>
          <span className="tv-kpi-label">{novas === 1 ? "Nova" : "Novas"}</span>
          <span className="tv-kpi-note">Ainda não lidas</span>
        </div>
        <div className="tv-kpi tone-soft">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="task_alt" size={22} />
          </span>
          <span className="tv-kpi-value">{done}</span>
          <span className="tv-kpi-label">{done === 1 ? "Encerrada" : "Encerradas"}</span>
          <span className="tv-kpi-note">Histórico preservado</span>
        </div>
      </section>

      <section className="tv-card tg-controls" aria-label="Situação, busca e filtro">
        <div className="tg-controls-status">
          <span className="tg-controls-label">Situação das orientações</span>
          {rows.length > 0 && <SegmentedBar caption="Situação das orientações" data={porSituacao} />}
        </div>
        <div className="tg-controls-row">
          <label className="ts-search">
            <Icon name="search" size={20} />
            <span className="visually-hidden">Buscar aluno ou assunto</span>
            <input
              type="search"
              placeholder="Buscar aluno ou assunto…"
              value={query}
              onChange={(e) => view.save({ ...view.value, query: e.target.value })}
            />
          </label>
          <Dropdown
            label="Situação"
            icon="filter_list"
            options={filters.map((f) => ({ value: f, label: f, count: found.filter((r) => match(r, f)).length }))}
            value={filter}
            allValue="Todas"
            onChange={(f) => view.save({ ...view.value, filter: f, id: "" })}
          />
        </div>
      </section>

      {shown.length ? (
        <div
          className="lp-ori-grid"
          style={
            {
              "--ori-template": `repeat(${shown.length}, auto) 1fr`,
              "--ori-rows": `1 / ${shown.length + 2}`,
            } as React.CSSProperties
          }
        >
          {shown.map((r, i) => {
            const p = pessoaOf(r.person);
            const latest =
              latestOrientation(r) ||
              // B2.5.1: pedido só com complemento.
              complementsOf(r).at(-1);
            const isSel = r === selected;
            return (
              <button
                type="button"
                key={r.id}
                className={`lp-rec-card lp-ori-item st-${situacaoTom(r)} ${isSel ? "is-selected" : ""} ${closed(r) ? "is-closed" : ""}`}
                style={{ order: i * 2 }}
                aria-pressed={isSel}
                aria-controls="ori-detail"
                onClick={() => view.save({ ...view.value, id: r.id })}
              >
                <Tags r={r} isNew={isNew(r)} />
                <span className="lp-ori-item-name">
                  <strong>{p?.name || "Jornada"}</strong>
                  <Icon name="chevron_right" size={20} />
                </span>
                <span className="lp-rec-sub">
                  {p?.instrument} · {r.kind}
                </span>
                {latest && (
                  <span className="lp-ori-item-text">
                    {latest.expectsReply === false && (
                      <strong>Informativa · </strong>
                    )}
                    {isComplementRequest(latest) && (
                      <strong>Pedido de complemento · </strong>
                    )}
                    {latest.text}
                  </span>
                )}
                <span className="lp-ori-item-next">
                  <Icon name="arrow_forward" size={16} />
                  <span>
                    <strong>Próximo passo:</strong> {nextStep(r, true)}
                  </span>
                </span>
                <span className="lp-ori-item-foot">
                  {latest
                    ? when(latest.at) + " · " + shownAuthor(latest)
                    : r.state}
                </span>
              </button>
            );
          })}
          {selected && (
            <div
              className="lp-ori-detail-wrap"
              id="ori-detail"
              style={{ order: selIndex * 2 + 1 }}
            >
              <Detail key={selected.id} r={selected} />
            </div>
          )}
        </div>
      ) : (
        <div className="lp-rec-card lp-pend-empty">
          <Icon name="psychology" size={28} />
          <p>
            {rows.length
              ? "Nenhuma orientação com esta busca ou filtro."
              : "Nenhuma orientação da Coordenação no momento. Quando um pedido de apoio receber orientação, ela aparece aqui."}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Bloco de uma orientação (B2.3, VIS-03). Registros sem finalidade (anteriores
 * ao B2.3) mantêm a apresentação anterior, sem situação própria.
 */
function OrientationBlock({ r, l }: { r: Support; l: LogEntry }) {
  const situation = orientationSituation(r, l);
  const after = situation === "Aguardando resposta" ? returnAfter(r, l) : undefined;
  return (
    <div
      className={
        "lp-ori-current" + (situation === "Sem efeito" ? " is-withdrawn" : "")
      }
    >
      <span className="lp-ori-current-head">
        <span className="lp-ori-current-label">
          <Icon name="psychology" size={18} />
          {l.expectsReply === undefined
            ? originName(l)
              ? `Orientação vigente da ${originName(l)}`
              : "Orientação vigente"
            : orientationTitle(l)}
        </span>
        <small>{when(l.at)}</small>
      </span>
      <span className="lp-ori-author">{shownAuthor(l)}</span>
      <Resumed r={r} l={l} />
      <p>{l.text}</p>
      {situation === "Sem efeito" && <Withdrawn r={r} l={l} />}
      {situation === "Aguardando resposta" && (
        <div className="op-status">
          <span className="lp-state-tag tone-amber">
            <Icon name="reply" size={14} />
            Aguardando sua resposta
          </span>
          <small>
            Requer resposta
            {replyTarget(l) ? " · sua resposta vai para a " + replyTarget(l) : ""}
          </small>
        </div>
      )}
      {situation === "Informativa" && (
        <div className="op-status">
          <span className="lp-state-tag">
            <Icon name="info" size={14} />
            Informativa
          </span>
          <small>Para conhecimento. Não exige resposta.</small>
        </div>
      )}
      {situation === "Respondida" && <Answered r={r} l={l} />}
      {l.expectsReply === true && situation === "" && (
        <div className="op-status">
          <small>Requer resposta · pedido encerrado</small>
        </div>
      )}
      {after && (
        <p className="op-line op-line-sm">
          Você enviou um retorno ao pedido em {dayLabel(after.at)}.
        </p>
      )}
    </div>
  );
}

/**
 * B2.6.1 · DB26-01 · solicitação mantida na reabertura: data da retomada,
 * com a data original preservada no cabeçalho.
 */
function Resumed({ r, l }: { r: Support; l: LogEntry }) {
  const at = resumedAt(r, l);
  if (!at) return null;
  return (
    <small className="op-resumed">
      <strong>{resumedLabel(l, at)}</strong> Data original preservada:{" "}
      {when(l.at)}.
    </small>
  );
}
/**
 * B2.6.1 · DB26-01 · solicitação declarada sem efeito na reabertura: nunca
 * "Respondida" nem "Atendido"; consultável e sem ação de resposta.
 */
function Withdrawn({ r, l }: { r: Support; l: LogEntry }) {
  return (
    <div className="op-status">
      <span className="lp-state-tag">
        <Icon name="block" size={14} />
        {WITHDRAWN_LABEL}
      </span>
      <small>
        Decisão registrada na reabertura de {dayLabel(withdrawnAt(r, l))} ·
        não exige mais {isComplementRequest(l) ? "envio" : "resposta"}
      </small>
    </div>
  );
}
/** B2.4 · Orientação respondida: situação, data e o retorno vinculado. */
function Answered({ r, l }: { r: Support; l: LogEntry }) {
  const ret = responseOf(r, l);
  if (!ret) return null;
  return (
    <>
      <div className="op-status">
        <span className="lp-state-tag op-answered">
          <Icon name="task_alt" size={14} />
          Respondida
        </span>
        <small>
          Seu retorno em {dayLabel(ret.at)}
          {replyTarget(ret) ? " · enviado à " + replyTarget(ret) : ""}
        </small>
      </div>
      <details className="op-answer">
        <summary>Consultar seu retorno</summary>
        <p>{ret.text}</p>
      </details>
    </>
  );
}

/**
 * B2.5.1 · DB25-01 · bloco de um pedido de complemento com devolutiva
 * própria. Não é orientação pedagógica: rótulo, situação e envio próprios.
 */
function ComplementBlock({ r, l }: { r: Support; l: LogEntry }) {
  const situation = complementSituation(r, l);
  const ret = responseOf(r, l);
  return (
    <div
      className={
        "lp-ori-current op-complement" +
        (situation === "Sem efeito" ? " is-withdrawn" : "")
      }
    >
      <span className="lp-ori-current-head">
        <span className="lp-ori-current-label">
          <Icon name="add_comment" size={18} />
          Pedido de complemento
        </span>
        <small>{when(l.at)}</small>
      </span>
      <span className="lp-ori-author">{shownAuthor(l)}</span>
      <Resumed r={r} l={l} />
      <p>{l.text}</p>
      {situation === "Sem efeito" && <Withdrawn r={r} l={l} />}
      {situation === "Pendente" && (
        <div className="op-status">
          <span className="lp-state-tag tone-amber">
            <Icon name="add_comment" size={14} />
            Complemento pendente
          </span>
          <small>
            Envie as informações pedidas
            {replyTarget(l) ? " · seu envio vai para a " + replyTarget(l) : ""}
          </small>
        </div>
      )}
      {situation === "Atendido" && ret && (
        <>
          <div className="op-status">
            <span className="lp-state-tag op-answered">
              <Icon name="task_alt" size={14} />
              Atendido
            </span>
            <small>
              Seu complemento em {dayLabel(ret.at)}
              {replyTarget(ret) ? " · enviado à " + replyTarget(ret) : ""}
            </small>
          </div>
          <details className="op-answer">
            <summary>Consultar seu complemento</summary>
            <p>{ret.text}</p>
          </details>
        </>
      )}
    </div>
  );
}
