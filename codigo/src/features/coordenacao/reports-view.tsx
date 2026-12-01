"use client";
/**
 * C-07 · Revisão de Relatórios (composição Stitch final, desktop e mobile).
 *
 * Fonte funcional: `state.professor.reports[jornada]`, o mesmo documento que
 * o professor elabora na P-09 (uma única fonte; a C-07 não copia o texto).
 * - Cinco blocos institucionais (`pedagogy.reportLabels`), exibidos sem edição.
 * - Decisão: o formulário existente `report-decision` (devolver um bloco com
 *   orientação ou aprovar a versão), com autoria, data e versão em
 *   `decisions`. Só existe enquanto a versão está "Em revisão".
 * - Retificação (CT-19, VT-20): decidir a solicitação do professor (autorizar
 *   ou recusar) e revisar a nova versão; estados e mensagens da P-R7.
 * - Aprovação congela a versão: a C-07 não altera o texto; uma nova versão só
 *   nasce de um reenvio na P-09, e a aprovada continua no histórico
 *   (`previous`).
 * - Entrega: `ReportDelivery` (só após aprovação; falha fica como falha).
 * - Ciclo de origem: `?c=` (vindo da C-06) e `reportCyclesOf`.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { people, personById } from "@/data/catalog";
import pedagogy from "@/data/pedagogy.json";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { list, obj, str, strings, type RecordData } from "@/domain/records";
import {
  STATUS_TABS,
  reportCyclesOf,
  reportStatus,
  reportVersions,
  statusMatches,
} from "@/domain/cycles";
import { isTestRecord } from "@/domain/people";
import { decideReport } from "@/domain/shared-rules";
import {
  RECTIFICATION_DONE,
  RECTIFICATION_DURING,
  decideRectification,
  decideRectifiedVersion,
  isFrozenReport,
  pendingRectification,
  rectificationHistory,
  rectificationStage,
  reportStateLabel,
} from "@/domain/report-rectification";
import type { Person } from "@/domain/models";
import { teacherOf } from "./directory";
import { ReportDelivery } from "./closure";
import { RecordForm } from "@/components/organisms/record-form";
import { RecordTopics } from "@/components/organisms/journey-history";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Pages, Pill } from "./registry-ui";

const labels = pedagogy.reportLabels;
const initial = {
  query: "",
  tab: "Todos",
  instrument: "Todas",
  teacher: "Todos",
  cycle: "Todos",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs)];
// Situações com os nomes da P-R7 (reportStatus, src/domain/cycles.ts).
const needsCoordination = (s: string) =>
  s === "Em revisão" ||
  s.endsWith("retificação solicitada") ||
  s === "Em retificação · em revisão";
const order = (s: string) =>
  needsCoordination(s)
    ? 0
    : s === "Ajustes solicitados" || s.startsWith("Em retificação")
      ? 1
      : s.endsWith("aguarda entrega") || s.endsWith("falha na entrega")
        ? 2
        : s.endsWith("entregue")
          ? 3
          : 4;
const tone = (s: string) =>
  needsCoordination(s)
    ? "secondary"
    : s === "Ajustes solicitados" || s.startsWith("Em retificação")
      ? "tertiary"
      : s.startsWith("Aprovado") || s.startsWith("Retificado")
        ? "primary"
        : "neutral";

export function ReportsView({
  personId,
  selected,
}: {
  personId: string;
  selected: boolean;
}) {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("c07-reports", initial);
  const v = { ...initial, ...draft.value };
  const fromCycle = q.get("c") || "";
  const cycles = list(obj(state.coordination).cycles).filter(
    (c) => str(c.kind) === "Relatório semestral",
  );
  const cycleId = fromCycle || (v.cycle !== "Todos" ? v.cycle : "");
  const cycle = cycles.find((c) => str(c.id) === cycleId);
  // Rótulo do ciclo sem identificador interno (nome e data de abertura).
  const cycleName = (c: RecordData) =>
    str(c.name) +
    (cycles.filter((x) => str(x.name) === str(c.name)).length > 1
      ? " · " + dateLabel(str(c.at))
      : "");
  const tests = q.get("registros") === "teste";
  const base = people.filter(
    (p) =>
      !p.other &&
      (tests || !isTestRecord(p)) &&
      (!cycle || list(cycle.tasks).some((t) => str(t.pid) === p.id)),
  );
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const status = (p: Person) => {
    const r = state.professor.reports[p.id];
    const s = reportStatus(r);
    // Nova versão da retificação aguardando a Coordenação.
    return s === "Em retificação" && rectificationStage(r) === "Em revisão"
      ? "Em retificação · em revisão"
      : s;
  };
  const query = searchText(v.query);
  const filtered = base.filter(
    (p) =>
      searchText(
        p.name + " " + p.instrument + " " + teacherOf(state, p),
      ).includes(query) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.teacher === "Todos" || teacherOf(state, p) === v.teacher),
  );
  const rows = filtered
    .filter((p) => statusMatches(status(p), v.tab))
    .sort(
      (a, b) =>
        order(status(a)) - order(status(b)) ||
        str(state.professor.reports[a.id]?.date).localeCompare(
          str(state.professor.reports[b.id]?.date),
        ) ||
        a.name.localeCompare(b.name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const current = selected ? personById(personId) : undefined;
  /** No mobile, "Outros relatórios" inicia recolhido quando há relatório aberto. */
  const [queueOpen, setQueueOpen] = useState(false);
  const queueCollapsed = !!current && !queueOpen;
  const awaiting = base.filter((p) => needsCoordination(status(p))).length;
  const keep = {
    ...(cycleId ? { c: cycleId } : {}),
    ...(tests ? { registros: "teste" } : {}),
  };
  return (
    <div className="lr-page lk-page lk-page--reports">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow d-only">Acompanhamento pedagógico</p>
          <h1 id="page-title" tabIndex={-1}>
            Revisão de Relatórios
          </h1>
          <p className="lr-lead">
            Revise as versões enviadas e registre orientações antes da
            aprovação.
          </p>
        </div>
        <p className="lr-hero-chips">
          <span className="lr-chip-soft">
            <span className="lq-dot lk-dot-warn" aria-hidden />
            {awaiting} aguardando revisão
          </span>
        </p>
      </header>

      <section
        className="lr-filters lk-report-filters"
        aria-label="Filtros de relatórios"
      >
        <label className="lq-search lr-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Buscar aluno ou professor"
            placeholder="Buscar por aluno ou professor..."
            value={v.query}
            onChange={(e) => set({ query: e.target.value })}
          />
        </label>
        <div className="lr-pills">
          <Pill
            label="Ciclo"
            value={cycle ? cycleName(cycle) : "Todos"}
            options={["Todos", ...cycles.map(cycleName)]}
            onChange={(x) =>
              set({
                cycle:
                  str(cycles.find((c) => cycleName(c) === x)?.id) || "Todos",
              })
            }
          />
          <Pill
            label="Modalidade"
            value={v.instrument}
            options={["Todas", ...uniq(base.map((p) => p.instrument)).sort()]}
            onChange={(x) => set({ instrument: x })}
          />
          <Pill
            label="Professor"
            value={v.teacher}
            options={[
              "Todos",
              ...uniq(base.map((p) => teacherOf(state, p))).sort((a, b) =>
                a.localeCompare(b, "pt-BR"),
              ),
            ]}
            onChange={(x) => set({ teacher: x })}
          />
        </div>
        <div
          className="lk-tabs"
          role="group"
          aria-label="Situação do relatório"
        >
          {STATUS_TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={v.tab === key}
              onClick={() => set({ tab: key })}
            >
              {label}
              <span className="tab-count">
                {filtered.filter((p) => statusMatches(status(p), key)).length}
              </span>
            </button>
          ))}
        </div>
        {fromCycle && cycle && (
          <PortalLink
            screen="C-06"
            params={{ c: fromCycle }}
            className="lr-link lk-back"
          >
            <Icon name="arrow_back" size={16} />
            Voltar ao ciclo {str(cycle.name)}
          </PortalLink>
        )}
      </section>

      <div className="lk-review">
        <section
          className={`lr-list lk-queue ${queueCollapsed ? "is-collapsed" : ""}`}
          aria-labelledby="lk-queue-title"
        >
          <p className="lr-list-head">
            <span id="lk-queue-title">
              <span className="d-only">Fila de revisão</span>
              <span className="m-only">Outros relatórios</span>
            </span>
            <span>
              {slice.rows.length} de {slice.total}
            </span>
            {current && (
              <button
                type="button"
                className="lr-fold-toggle m-only"
                aria-expanded={!queueCollapsed}
                aria-controls="lk-queue-body"
                aria-label={
                  (queueCollapsed ? "Abrir " : "Recolher ") +
                  "Outros relatórios"
                }
                onClick={() => setQueueOpen(queueCollapsed)}
              >
                <Icon
                  name={queueCollapsed ? "expand_more" : "expand_less"}
                  size={22}
                />
              </button>
            )}
          </p>
          <div className="lk-queue-body" id="lk-queue-body">
            {slice.rows.map((p) => {
              const r = state.professor.reports[p.id];
              const s = status(p);
              const isSel = current?.id === p.id;
              return (
                <article
                  key={p.id}
                  className={`lr-row lk-queue-row ${isSel ? "is-selected" : ""}`}
                  data-journey={p.id}
                >
                  <div className="lr-row-main">
                    <p className="lk-queue-top">
                      <span>
                        {p.instrument} · {p.nucleus}
                      </span>
                      {r && (
                        <span className="lr-tag">Versão {str(r.version)}</span>
                      )}
                    </p>
                    <h2>{p.name}</h2>
                    <p className="lr-row-sub">{teacherOf(state, p)}</p>
                    <p className={`lk-status is-${tone(s)}`}>
                      <span className="lq-dot" aria-hidden />
                      {s}
                      {r && str(r.date) ? (
                        <span className="lk-when">
                          {" "}
                          · {dateLabel(str(r.date))}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  {!isSel && (
                    <PortalLink
                      screen="C-07"
                      params={{ j: p.id, ...keep }}
                      className="lr-open"
                    >
                      <span className="visually-hidden">
                        Abrir relatório de{" "}
                      </span>
                      <span className="lk-open-label">Abrir</span>
                    </PortalLink>
                  )}
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">Nenhum relatório nesta seleção.</p>
            )}
            <Pages
              {...slice}
              label="relatórios"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {current ? (
          <ReportDetail key={current.id} p={current} cycleId={cycleId} />
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="description" size={28} />
            <p>
              Selecione um relatório na fila para revisar os cinco blocos,
              registrar a decisão e consultar as versões.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ReportDetail({ p, cycleId }: { p: Person; cycleId: string }) {
  const { state } = usePortal();
  const { author: actingAuthor } = useActingAuthor();
  const old = state.professor.reports[p.id];
  const values = strings(old?.values);
  const currentVersion = old?.version || 0;
  const st0 = str(old?.state);
  const pending = pendingRectification(old);
  const rectifying = st0 === "Em retificação";
  const reviewingRectification =
    rectifying && rectificationStage(old) === "Em revisão";
  // Mesmo formulário para devolver um bloco: revisão comum ou da retificação.
  const formId =
    (reviewingRectification ? "rectified-decision:" : "report-decision:") +
    p.id +
    ":" +
    currentVersion;
  const [formKey, setFormKey] = useState(0);
  /** No mobile, o histórico completo de versões inicia recolhido. */
  const [versionsOpen, setVersionsOpen] = useState(false);
  // Decisões de todas as versões (cada versão guarda as próprias).
  const decisions = reportVersions(old)
    .flatMap((r) => list(r.decisions))
    .sort((a, b) => str(a.at).localeCompare(str(b.at)));
  const lastReturn = decisions
    .filter((d) =>
      ["Devolvido para ajuste", "Ajuste solicitado na retificação"].includes(
        str(d.action),
      ),
    )
    .at(-1);
  const approval = decisions
    .filter((d) =>
      ["Aprovado", "Retificação aprovada"].includes(str(d.action)),
    )
    .at(-1);
  const cycles = reportCyclesOf(state, p.id);
  const cycle = cycles.find((c) => str(c.id) === cycleId) || cycles.at(-1);
  const st = str(old?.state);
  const status = reportStatus(old);
  // Bloco com orientação: o devolvido na versão atual ou, na revisão de uma
  // nova versão, o bloco devolvido na versão anterior (contexto do ajuste).
  const underReview = st === "Em análise" || reviewingRectification;
  const priorGuidance =
    underReview &&
    !!lastReturn &&
    Number(lastReturn.version) < currentVersion;
  const returnedBlock =
    st === "Devolvido para ajuste" ||
    rectificationStage(old) === "Ajustes solicitados"
      ? str(old?.reviewBlock)
      : priorGuidance
        ? str(lastReturn?.block)
        : "";
  const pickBlock = (label: string) => {
    // Preenche a decisão com o bloco escolhido, sem perder o comentário já digitado.
    try {
      const key = "larmonia-next-draft:" + formId;
      const cur = JSON.parse(sessionStorage.getItem(key) || "{}");
      sessionStorage.setItem(
        key,
        JSON.stringify({ ...cur, action: "Solicitar ajuste", block: label }),
      );
    } catch {}
    setFormKey((k) => k + 1);
    requestAnimationFrame(() =>
      document
        .getElementById("lk-decision")
        ?.scrollIntoView({ block: "start" }),
    );
  };
  return (
    <>
      <div className="lk-doc">
        <section className="lr-card lk-doc-head">
          <div className="lr-profile-id">
            <span className="lr-avatar lr-avatar--lg" aria-hidden>
              {initials(p.name)}
            </span>
            <div>
              <p className="lk-kicker">
                {p.instrument} · {p.nucleus}
              </p>
              <h2 className="lr-profile-name">{p.name}</h2>
              <p className="lr-row-sub">
                Professor autor: {str(old?.author) || "Autoria não informada"}
              </p>
            </div>
            <p className="lk-doc-chips">
              <span className={`lr-tag tone-${tone(status)}`}>{status}</span>
              {old && (
                <span className="lr-tag tone-primary">
                  Versão {currentVersion}
                </span>
              )}
            </p>
          </div>
          <dl className="lk-facts">
            <div>
              <dt>Ciclo</dt>
              <dd>
                {cycle ? str(cycle.name) : "Sem ciclo de relatório vinculado"}
              </dd>
            </div>
            <div>
              <dt>Recebida em</dt>
              <dd>{old ? dateLabel(str(old.date)) : "Não enviada"}</dd>
            </div>
            <div>
              <dt>Última devolução</dt>
              <dd>{lastReturn ? dateLabel(str(lastReturn.at)) : "Nenhuma"}</dd>
            </div>
          </dl>
        </section>
        <p className="lk-authorship">
          <Icon name="menu_book" size={18} />
          Texto autoral do professor, registrado na P-09. A Coordenação não
          altera o texto: registra a orientação no bloco e decide sobre a
          versão.
        </p>
        {!old && (
          <p className="lr-empty">
            Nenhum relatório encaminhado pelo professor.
          </p>
        )}
        {old &&
          labels.map((label, i) => {
            const returned = returnedBlock === label;
            return (
              <section
                key={label}
                className={`lr-card lk-block ${returned ? "is-returned" : ""}`}
                aria-labelledby={"lk-block-" + i}
                data-block={i + 1}
              >
                <div className="lk-block-head">
                  <span className="lk-num" aria-hidden>
                    {i + 1}
                  </span>
                  <h3 id={"lk-block-" + i}>{label}</h3>
                  {returned && (
                    <span className="lr-tag tone-secondary">
                      {priorGuidance
                        ? "Orientação da versão anterior"
                        : "Ajuste solicitado"}
                    </span>
                  )}
                </div>
                <p className="lk-block-text preserve-lines">
                  {values[i] || "Não preenchido nesta versão."}
                </p>
                {returned && lastReturn && (
                  <div className="lk-guidance" role="note">
                    <p className="lk-guidance-head">
                      <Icon name="rate_review" size={18} />
                      <strong>Orientação da Coordenação</strong>
                      <small>
                        {str(lastReturn.author)} ·{" "}
                        {dateLabel(str(lastReturn.at))} · versão{" "}
                        {str(lastReturn.version)}
                      </small>
                    </p>
                    <blockquote>{str(lastReturn.comment)}</blockquote>
                  </div>
                )}
                {underReview && (
                  <button
                    type="button"
                    className="lq-link lk-block-action"
                    onClick={() => pickBlock(label)}
                  >
                    <Icon name="undo" size={16} />
                    Devolver este bloco para ajuste
                  </button>
                )}
              </section>
            );
          })}
        <p className="lk-support">
          <Icon name="folder_open" size={18} />
          <PortalLink screen="C-05" params={{ j: p.id }}>
            Dados de apoio: Momento Atual e registros da Jornada
          </PortalLink>
        </p>
      </div>

      <aside className="lk-side" aria-label="Decisão, versões e entrega">
        <section
          className="lr-card lk-decision"
          id="lk-decision"
          aria-labelledby="lk-decision-title"
        >
          <div className="lr-fold-head">
            <h2 id="lk-decision-title">Decisão pedagógica</h2>
            {old && (
              <span className="lr-tag tone-primary">
                Versão {currentVersion}
              </span>
            )}
          </div>
          {pending && old ? (
            // ESC-78 · decidir a solicitação de retificação do professor.
            <RecordForm
              id={"rectification-decision:" + p.id + ":" + currentVersion}
              submit="Conferir decisão"
              reviewTitle="Conferir decisão sobre a retificação"
              fields={[
                {
                  name: "action",
                  label: "Decisão",
                  options: ["Autorizar retificação", "Recusar retificação"],
                  required: true,
                },
                { name: "comment", label: "Comentário ao professor" },
              ]}
              initial={{ action: "Autorizar retificação" }}
              onSave={(s, v) =>
                decideRectification(s, p.id, old, v, actingAuthor)
              }
            >
              <div className="rt-request-box">
                <p className="lk-note">
                  <strong>Retificação solicitada</strong> por{" "}
                  {str(pending.requestedBy)} em{" "}
                  {dateLabel(str(pending.requestedAt))} sobre a versão{" "}
                  {str(pending.version)} ({reportStateLabel(old)}).
                </p>
                <blockquote>{str(pending.justification)}</blockquote>
                <p className="lk-note">
                  Autorizar abre uma nova versão para o professor, que passa
                  por nova análise; a versão aprovada fica no histórico.
                  Recusar mantém o relatório {reportStateLabel(old)}.
                </p>
              </div>
            </RecordForm>
          ) : old && underReview ? (
            <RecordForm
              key={formKey}
              id={formId}
              submit="Conferir decisão"
              reviewTitle={
                reviewingRectification
                  ? "Conferir decisão sobre a retificação"
                  : "Conferir decisão sobre a versão"
              }
              fields={[
                {
                  name: "action",
                  label: "Decisão",
                  options: [
                    "Solicitar ajuste",
                    reviewingRectification
                      ? "Aprovar retificação"
                      : "Aprovar esta versão",
                  ],
                  required: true,
                },
                {
                  name: "block",
                  label: "Bloco para ajuste",
                  options: labels,
                },
                { name: "comment", label: "Comentário / orientação" },
              ]}
              initial={{
                action: "Solicitar ajuste",
                block: labels[0],
              }}
              onSave={(s, v) =>
                reviewingRectification
                  ? decideRectifiedVersion(s, p.id, old, v, actingAuthor)
                  : // Regra única (DV-04): src/domain/shared-rules.ts.
                    decideReport(s, p.id, old, v, actingAuthor)
              }
            >
              <p className="lk-note">
                {reviewingRectification
                  ? RECTIFICATION_DURING
                  : "Devolver identifica um bloco e preserva a versão enviada. Aprovar congela esta versão; a entrega à família é uma etapa separada."}
              </p>
            </RecordForm>
          ) : (
            <p className="lk-decision-state">
              {!old
                ? "Aguardando o primeiro envio do professor."
                : st === "Devolvido para ajuste"
                  ? `Ajustes solicitados${lastReturn ? ` em ${dateLabel(str(lastReturn.at))}` : ""}${str(old.reviewBlock) ? ` (${str(old.reviewBlock)})` : ""}. Aguardando nova versão do professor.`
                  : rectifying
                    ? rectificationStage(old) === "Ajustes solicitados"
                      ? `Em retificação: ajustes solicitados${str(old.reviewBlock) ? ` (${str(old.reviewBlock)})` : ""}. Aguardando nova versão do professor.`
                      : "Retificação autorizada. Aguardando a nova versão do professor."
                    : st === "Retificado"
                      ? `${RECTIFICATION_DONE} Versão ${currentVersion}${approval ? ` aprovada em ${dateLabel(str(approval.at))} por ${str(approval.author)}` : ""}.`
                      : `Versão ${currentVersion} aprovada${approval ? ` em ${dateLabel(str(approval.at))} por ${str(approval.author)}` : ""}. Conteúdo congelado: uma correção só existe por retificação solicitada pelo professor e autorizada aqui; esta versão permanece no histórico.`}
            </p>
          )}
          {rectificationHistory(old).length > 0 && (
            <details className="rt-history">
              <summary>
                Retificações ({rectificationHistory(old).length})
              </summary>
              <ul>
                {rectificationHistory(old).map((r, n) => (
                  <li key={n}>
                    <strong>{str(r.state)}</strong> · versão {str(r.version)}{" "}
                    · {str(r.requestedBy)} ({dateLabel(str(r.requestedAt))}):{" "}
                    {str(r.justification)}
                    {str(r.decidedBy)
                      ? ` · decisão de ${str(r.decidedBy)} em ${dateLabel(str(r.decidedAt))}${str(r.comment) ? ": " + str(r.comment) : ""}`
                      : ""}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        <section
          className={`lr-card lk-versions ${versionsOpen ? "" : "is-collapsed"}`}
          aria-labelledby="lk-versions-title"
        >
          <div className="lr-fold-head">
            <h2 id="lk-versions-title">Histórico de versões</h2>
            <Icon name="history" size={20} className="d-only" />
            <button
              type="button"
              className="lr-fold-toggle m-only"
              aria-expanded={versionsOpen}
              aria-controls="lk-versions-body"
              aria-label={
                (versionsOpen ? "Recolher " : "Abrir ") + "Histórico de versões"
              }
              onClick={() => setVersionsOpen(!versionsOpen)}
            >
              <Icon
                name={versionsOpen ? "expand_less" : "expand_more"}
                size={22}
              />
            </button>
          </div>
          {old && (
            <p className="lk-versions-summary m-only">
              {reportVersions(old).length}{" "}
              {reportVersions(old).length === 1 ? "versão" : "versões"} · atual:
              versão {currentVersion}, {status}
            </p>
          )}
          <div className="lk-versions-body" id="lk-versions-body">
            {old ? (
              <ol className="ls-history lk-history">
                {reportVersions(old).map((r: RecordData, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <p className="ls-history-meta">
                      <time>Versão {str(r.version)}</time>
                      <span>
                        {i === 0 ? status : reportStateLabel(r)}
                      </span>
                    </p>
                    <p className="ls-history-author">
                      {str(r.author) || "Professor"} ·{" "}
                      {str(r.date) ? dateLabel(str(r.date)) : "sem data"}
                    </p>
                    {list(r.decisions)
                      .filter(
                        (d) =>
                          d.version === r.version || d.version === undefined,
                      )
                      .map((d, n) => (
                        <p key={n} className="lk-decision-line">
                          <strong>{str(d.action)}</strong>
                          {str(d.block) && str(d.action) !== "Aprovado"
                            ? " · " + str(d.block)
                            : ""}
                          {" · "}
                          {str(d.author)} · {dateLabel(str(d.at))}
                          {str(d.comment) ? ": " + str(d.comment) : ""}
                        </p>
                      ))}
                    {i > 0 && (
                      <details>
                        <summary>Consultar texto desta versão</summary>
                        <RecordTopics record={r} labels={labels} />
                      </details>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="lr-empty-inline">Sem versões enviadas.</p>
            )}
          </div>
        </section>

        <div className="lk-delivery">
          <ReportDelivery personId={p.id} coordination />
          {old && !isFrozenReport(old) && (
            <p className="lr-note">
              <Icon name="local_shipping" size={16} />
              Entrega disponível após a aprovação da versão, pelo perfil
              autorizado.
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
