"use client";
/**
 * C-10 · Inconsistências (composição Stitch final, desktop e mobile).
 * Identifica, encaminha e acompanha divergências entre registros
 * administrativos, vínculos pedagógicos e o que o Portal apresenta.
 *
 * Fontes: `state.inconsistencies` (o mesmo relato da P-14), retorno do
 * Atendimento (A-01) e os dados do próprio Portal para a comparação, só
 * leitura. A C-10 não edita cadastro, matrícula, agenda ou vínculo e não
 * simula integração com o Emusys. As ações continuam no formulário existente
 * `issue-response:` (rótulos da C-10, mesmos valores gravados).
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { personById, occurrences } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  assertVersion,
  list,
  obj,
  str,
  stamp,
  type RecordData,
} from "@/domain/records";
import {
  isTestRecord,
  currentTeacher,
  definitiveChanges,
} from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import {
  ISSUE_KINDS,
  STATUS_ORDER,
  isOpen,
  issueStatus,
  kindOf,
  operationalReturns,
  originOf,
  protocolOf,
  stepsOf,
} from "@/domain/inconsistencies";
import { RecordForm } from "@/components/organisms/record-form";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Pages, Pill } from "./registry-ui";

const initial = {
  query: "",
  situation: "Todas",
  origin: "Todas",
  kind: "Todos",
  destination: "Todos",
  instrument: "Todas",
  nucleus: "Todos",
  period: "Todos",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const tone = (s: string) =>
  s === "Encerrada"
    ? "neutral"
    : s === "Conferida no Portal" || s.startsWith("Correção informada")
      ? "primary"
      : s.startsWith("Encaminhada")
        ? "info"
        : "secondary";
const month = (d: string) =>
  d ? d.slice(5, 7) + "/" + d.slice(0, 4) : "Sem data";
/** Rótulos da C-10 para as ações existentes (valores gravados iguais). */
const ACTIONS: [string, string][] = [
  ["Registrar devolutiva ao professor", "Registrar devolutiva"],
  ["Encaminhar ao Atendimento", "Encaminhar ao Atendimento"],
  ["Registrar conferência no Portal", "Confirmar sincronização"],
  ["Encerrar após conferência", "Encerrar após conferência"],
  ["Reabrir", "Reabrir"],
];
const actionValue = (label: string) =>
  ACTIONS.find(([l]) => l === label)?.[1] || label;
const actionLabel = (value: string) =>
  ACTIONS.find(([, v]) => v === value)?.[0] || value;

export function InconsistenciesView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("c10-issues", initial);
  const v = { ...initial, ...draft.value };
  const tests = q.get("registros") === "teste";
  const all = list(state.inconsistencies).filter((i) => {
    const p = personById(str(i.person));
    return !p || tests || !isTestRecord(p);
  });
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const person = (i: RecordData) => personById(str(i.person));
  const nameOf = (i: RecordData) =>
    person(i)?.name || str(i.name) || "Aluno não informado";
  const query = searchText(v.query);
  const filtered = all.filter((i) => {
    const p = person(i);
    return (
      searchText(
        [
          nameOf(i),
          p?.instrument,
          p ? currentTeacher(state, p) : "",
          str(i.author),
          protocolOf(str(i.id)),
          str(i.description || i.text),
        ].join(" "),
      ).includes(query) &&
      (v.origin === "Todas" || originOf(kindOf(i)).key === v.origin) &&
      (v.kind === "Todos" || kindOf(i) === v.kind) &&
      (v.destination === "Todos" || str(i.destination) === v.destination) &&
      (v.instrument === "Todas" || p?.instrument === v.instrument) &&
      (v.nucleus === "Todos" ||
        (p ? nucleusOf(p) : "Sem Jornada vinculada") === v.nucleus) &&
      (v.period === "Todos" || month(str(i.date)) === v.period)
    );
  });
  const rows = filtered
    .filter((i) => v.situation === "Todas" || issueStatus(i) === v.situation)
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(issueStatus(a)) -
          STATUS_ORDER.indexOf(issueStatus(b)) ||
        str(b.at || b.date).localeCompare(str(a.at || a.date)),
    );
  const slice = pageSlice(rows, v.page, 20);
  const picked = q.get("item-issues") || "";
  const current = all.find((i) => str(i.id) === picked);
  const [queueOpen, setQueueOpen] = useState(false);
  const queueCollapsed = !!current && !queueOpen;
  const count = (f: (s: string) => boolean) =>
    all.filter((i) => f(issueStatus(i))).length;
  return (
    <div className="lr-page lk-page li-page">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow d-only">Coordenação pedagógica</p>
          <h1 id="page-title" tabIndex={-1}>
            Inconsistências
          </h1>
          <p className="lr-lead">
            Acompanhe divergências até a correção na origem e a conferência no
            Portal.
          </p>
        </div>
        <p className="lr-hero-chips li-counts">
          <span className="lr-chip-soft is-secondary">
            <span className="lq-dot" aria-hidden />
            {count(
              (s) =>
                s === "Aguardando triagem" ||
                s === "Reaberta" ||
                s === "Devolutiva registrada",
            )}{" "}
            aguardando triagem
          </span>
          <span className="lr-chip-soft is-info">
            <span className="lq-dot" aria-hidden />
            {count((s) => s.startsWith("Encaminhada"))} aguardando correção na
            origem
          </span>
          <span className="lr-chip-soft is-primary">
            <span className="lq-dot" aria-hidden />
            {count(
              (s) =>
                s.startsWith("Correção informada") ||
                s === "Conferida no Portal",
            )}{" "}
            aguardando conferência
          </span>
          <span className="lr-chip-soft is-neutral">
            <Icon name="check_circle" size={14} />
            {count((s) => s === "Encerrada")} encerradas
          </span>
        </p>
      </header>

      <section
        className="lr-filters li-filters"
        aria-label="Filtros de inconsistências"
      >
        <div className="lr-pills">
          <Pill
            label="Situação"
            value={v.situation}
            options={["Todas", ...STATUS_ORDER]}
            onChange={(x) => set({ situation: x })}
          />
          <Pill
            label="Origem"
            value={v.origin}
            options={["Todas", "Administrativa", "Vínculo docente"]}
            onChange={(x) => set({ origin: x })}
          />
          <Pill
            label="Tipo"
            value={v.kind}
            options={["Todos", ...ISSUE_KINDS]}
            onChange={(x) => set({ kind: x })}
          />
          <Pill
            label="Destino"
            value={v.destination}
            options={[
              "Todos",
              ...uniq(all.map((i) => str(i.destination))).sort(),
            ]}
            onChange={(x) => set({ destination: x })}
          />
          <Pill
            label="Modalidade"
            value={v.instrument}
            options={[
              "Todas",
              ...uniq(all.map((i) => person(i)?.instrument || "")).sort(),
            ]}
            onChange={(x) => set({ instrument: x })}
          />
          <Pill
            label="Núcleo"
            value={v.nucleus}
            options={[
              "Todos",
              ...uniq(
                all.map((i) => {
                  const p = person(i);
                  return p ? nucleusOf(p) : "Sem Jornada vinculada";
                }),
              ).sort(),
            ]}
            onChange={(x) => set({ nucleus: x })}
          />
          <Pill
            label="Período"
            value={v.period}
            options={[
              "Todos",
              ...uniq(all.map((i) => month(str(i.date)))).sort(),
            ]}
            onChange={(x) => set({ period: x })}
          />
        </div>
        <label className="lq-search lr-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Buscar por protocolo, aluno ou professor"
            placeholder="Buscar por protocolo, aluno ou professor..."
            value={v.query}
            onChange={(e) => set({ query: e.target.value })}
          />
        </label>
      </section>

      <div className="lk-review">
        <section
          className={`lr-list lk-queue ${queueCollapsed ? "is-collapsed" : ""}`}
          aria-labelledby="li-queue-title"
        >
          <p className="lr-list-head">
            <span id="li-queue-title">
              <span className="d-only">Fila de ocorrências</span>
              <span className="m-only">Outras ocorrências</span>
            </span>
            <span>
              {slice.rows.length} de {slice.total} · {all.filter(isOpen).length}{" "}
              ativas
            </span>
            {current && (
              <button
                type="button"
                className="lr-fold-toggle m-only"
                aria-expanded={!queueCollapsed}
                aria-controls="li-queue-body"
                aria-label={
                  (queueCollapsed ? "Abrir " : "Recolher ") +
                  "Outras ocorrências"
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
          <div className="lk-queue-body" id="li-queue-body">
            {slice.rows.map((i) => {
              const p = person(i);
              const s = issueStatus(i);
              const isSel = current?.id === i.id;
              return (
                <article
                  key={str(i.id)}
                  className={`lr-row lk-queue-row li-queue-row ${isSel ? "is-selected" : ""}`}
                  data-issue={str(i.id)}
                  data-journey={p?.id || ""}
                >
                  <div className="lr-row-main">
                    <p className="lk-queue-top">
                      <span className="li-protocol">
                        {protocolOf(str(i.id))}
                      </span>
                      <span className={`lr-tag tone-${tone(s)}`}>{s}</span>
                    </p>
                    <h2>{nameOf(i)}</h2>
                    <p className="lr-row-sub">
                      {p
                        ? p.nucleus + " · " + p.instrument
                        : "Sem Jornada vinculada"}
                    </p>
                    <p className="li-kind">
                      <Icon name="report" size={16} />
                      {kindOf(i)}
                    </p>
                    <p className="li-row-meta">
                      <span>Por: {str(i.author) || "não registrado"}</span>
                      <span>Origem do dado: {originOf(kindOf(i)).short}</span>
                      <span className="lk-when">
                        {dateLabel(str(i.date || i.at))}
                      </span>
                    </p>
                  </div>
                  {!isSel && (
                    <PortalLink
                      screen="C-10"
                      params={{
                        ...(tests ? { registros: "teste" } : {}),
                        "item-issues": str(i.id),
                      }}
                      className="lr-open"
                    >
                      <span className="visually-hidden">
                        Abrir ocorrência de{" "}
                      </span>
                      <span className="lk-open-label">Abrir</span>
                    </PortalLink>
                  )}
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">Nenhuma inconsistência nesta seleção.</p>
            )}
            <Pages
              {...slice}
              label="inconsistências"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {current ? (
          <IssueDetail key={str(current.id)} i={current} />
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="report" size={28} />
            <p>
              Selecione uma ocorrência na fila para consultar a divergência, a
              origem do dado e o encaminhamento.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** O que o Portal apresenta hoje para o tipo relatado (somente leitura). */
function PortalValue({ i }: { i: RecordData }) {
  const { state } = usePortal();
  const p = personById(str(i.person));
  const kind = kindOf(i);
  if (!p)
    return (
      <p>Nenhuma Jornada vinculada: o aluno não foi localizado no Portal.</p>
    );
  if (kind === "Horário") {
    const mine = occurrences
      .filter((o) => o.members.includes(p.id) && o.state !== "Cancelada")
      .filter((o) => !str(i.relatedDate) || o.date === str(i.relatedDate));
    return mine.length ? (
      <ul className="li-values">
        {mine.slice(0, 3).map((o) => (
          <li key={o.id}>
            {str(o.day)} · {dateLabel(str(o.date))} · {str(o.time)} ·{" "}
            {str(o.kind)}
          </li>
        ))}
      </ul>
    ) : (
      <p>
        Nenhuma aula desta Jornada na agenda do Portal
        {str(i.relatedDate) ? " em " + dateLabel(str(i.relatedDate)) : ""}.
      </p>
    );
  }
  if (kind === "Modalidade")
    return (
      <p>
        {p.instrument} · {p.nucleus}
      </p>
    );
  if (kind === "Professor vinculado") {
    const t = definitiveChanges(state, p.id);
    return (
      <p>
        Professor titular: {currentTeacher(state, p)}
        {t.length
          ? ` · ${t.length} ${t.length === 1 ? "troca definitiva registrada" : "trocas definitivas registradas"} na C-14`
          : ""}
      </p>
    );
  }
  return (
    <p>A situação da matrícula não é mantida pelo Portal (dado do Emusys).</p>
  );
}

function IssueDetail({ i }: { i: RecordData }) {
  const { state } = usePortal();
  const { author: actingAuthor } = useActingAuthor();
  const p = personById(str(i.person));
  const status = issueStatus(i);
  const origin = originOf(kindOf(i));
  const steps = stepsOf(i);
  const history = list(i.history);
  const forward = history
    .filter((h) => str(h.action) === "Encaminhar ao Atendimento")
    .at(-1);
  const returns = operationalReturns(state, i);
  const [historyOpen, setHistoryOpen] = useState(false);
  const events = [
    {
      at: str(i.at || i.date),
      who: str(i.author) || "Autoria não registrada",
      kind: "Relato original",
      what: "Inconsistência informada na P-14 (" + kindOf(i) + ")",
      text: str(i.description || i.text),
      tone: "report",
    },
    ...history.map((h) => ({
      at: str(h.at),
      who: str(h.author) || "Autoria não registrada",
      kind: "Coordenação",
      what:
        actionLabel(str(h.action)) +
        (str(h.from) && str(h.to) ? ` (${str(h.from)} → ${str(h.to)})` : ""),
      text: str(h.text),
      tone:
        str(h.action) === "Confirmar sincronização"
          ? "check"
          : str(h.action) === "Encaminhar ao Atendimento"
            ? "forward"
            : "coord",
    })),
    ...returns.map((r) => ({
      at: str(r.at),
      who: str(r.author) || "Atendimento",
      kind: "Atendimento",
      what: "Retorno: " + str(obj(r)["Situação"]),
      text: str(obj(r)["Retorno para a coordenação"]),
      tone: "ops",
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const next =
    status === "Encerrada"
      ? "Ocorrência encerrada. Reabrir somente se a divergência voltar."
      : status === "Conferida no Portal"
        ? "Encerrar após a conferência registrada."
        : status.startsWith("Correção informada")
          ? "Conferir no Portal se a informação está coerente e registrar a conferência."
          : status.startsWith("Encaminhada")
            ? "Aguardar o retorno do Atendimento sobre a correção na origem."
            : "Identificar a origem e encaminhar ou registrar devolutiva.";
  return (
    <>
      <div className="lk-doc">
        <section className="lr-card lk-doc-head li-head">
          <p className="li-head-top">
            <span className="li-protocol-tag">{protocolOf(str(i.id))}</span>
            <span>Registrada em {dateLabel(str(i.date || i.at))}</span>
            <span className={`lr-tag tone-${tone(status)}`}>{status}</span>
          </p>
          <div className="lr-profile-id">
            <span className="lr-avatar lr-avatar--lg" aria-hidden>
              {initials(p?.name || str(i.name) || "?")}
            </span>
            <div>
              <h2 className="lr-profile-name">
                {p?.name || str(i.name) || "Aluno não informado"}
              </h2>
              <p className="lr-row-sub">
                {p
                  ? p.instrument + " · " + p.nucleus
                  : "Sem Jornada vinculada no Portal"}
              </p>
            </div>
            <p className="li-reporter">
              <small>Informado por</small>
              <strong>{str(i.author) || "não registrado"}</strong>
              <small>via P-14 · Informar inconsistência</small>
            </p>
          </div>
        </section>
        <p className="lk-authorship li-origin-note">
          <Icon name="domain" size={18} />
          <span>
            <strong>{origin.label}:</strong>{" "}
            {origin.key === "Administrativa"
              ? "dados administrativos são corrigidos no Emusys pelo Atendimento. O Portal não edita esses dados."
              : "o vínculo da matrícula é corrigido no Emusys; a titularidade registrada no Portal segue as transições da C-14."}
          </span>
        </p>

        <section className="lr-card lx-card" aria-labelledby="li-div">
          <p id="li-div" className="ln-box-label">
            Divergência relatada
          </p>
          <blockquote className="li-quote">
            “{str(i.description || i.text) || "Sem descrição"}”
          </blockquote>
          {str(i.relatedDate) && (
            <p className="lx-meta">
              Data relacionada: {dateLabel(str(i.relatedDate))}
            </p>
          )}
          {!p && str(i.name) && (
            <p className="lx-meta">
              Nome informado pelo professor: {str(i.name)}. A ocorrência não é
              associada a nenhuma Jornada pelo nome.
            </p>
          )}
        </section>

        <section className="lr-card lx-card" aria-labelledby="li-cmp">
          <p className="li-cmp-head">
            <span id="li-cmp" className="ln-box-label">
              Comparação para conferência
            </span>
            <span className="li-readonly">
              <Icon name="lock" size={14} /> Somente leitura
            </span>
          </p>
          <div className="li-cmp">
            <div>
              <p className="li-cmp-label">No Portal</p>
              <PortalValue i={i} />
            </div>
            <div>
              <p className="li-cmp-label">Informado na ocorrência</p>
              <p>{str(i.description || i.text)}</p>
            </div>
          </div>
          <p className="lx-meta">
            Nenhum valor do Emusys é exibido: não há integração ativa. A
            comparação não permite edição.
          </p>
        </section>

        <section className="lr-card lx-card" aria-labelledby="li-steps">
          <p id="li-steps" className="ln-box-label">
            Percurso da ocorrência
          </p>
          <ol className="li-steps">
            {steps.map((s, n) => (
              <li
                key={s.key}
                className={s.done ? "is-done" : ""}
                data-step={s.key}
              >
                <span className="li-step-dot" aria-hidden>
                  {s.done ? <Icon name="check" size={16} /> : n + 1}
                </span>
                <span>{s.label}</span>
              </li>
            ))}
          </ol>
          <p className="lx-meta">
            Etapas concluídas apenas com registro correspondente. Não há
            atualização automática vinda do Emusys.
          </p>
        </section>

        <section
          className="lr-card lx-card li-route"
          aria-labelledby="li-route"
        >
          <p id="li-route" className="ln-box-label">
            Origem do dado e tratamento
          </p>
          <dl className="li-dl">
            <div>
              <dt>Origem do dado</dt>
              <dd>{origin.short}</dd>
            </div>
            <div>
              <dt>Destino do encaminhamento</dt>
              <dd>{str(i.destination) || "Não definido"}</dd>
            </div>
            <div>
              <dt>Encaminhado por</dt>
              <dd>{forward ? str(forward.author) : "Ainda não encaminhado"}</dd>
            </div>
            <div>
              <dt>Data do encaminhamento</dt>
              <dd>{forward ? dateLabel(str(forward.at)) : "Sem registro"}</dd>
            </div>
            <div>
              <dt>Retorno do Atendimento</dt>
              <dd>
                {str(i.operationalStatus)
                  ? str(i.operationalStatus) +
                    " · " +
                    dateLabel(str(i.operationalAt))
                  : "Sem retorno registrado"}
              </dd>
            </div>
            <div>
              <dt>Conferência no Portal</dt>
              <dd>
                {str(i.syncCheckedAt)
                  ? "Registrada em " + dateLabel(str(i.syncCheckedAt))
                  : "Pendente"}
              </dd>
            </div>
          </dl>
          {forward && str(forward.text) && (
            <p className="li-context">
              <strong>Contexto do encaminhamento:</strong> “{str(forward.text)}”
            </p>
          )}
          {str(i.operationalReturn) && (
            <p className="li-context">
              <strong>Retorno informado pelo Atendimento:</strong> “
              {str(i.operationalReturn)}”
            </p>
          )}
          <p className="li-links">
            {p && (
              <PortalLink
                screen="C-05"
                params={{ j: p.id }}
                className="lr-link"
              >
                Jornada (C-05) <Icon name="north_east" size={16} />
              </PortalLink>
            )}
            {p && kindOf(i) === "Professor vinculado" && (
              <>
                <PortalLink
                  screen="C-04"
                  params={{ prof: currentTeacher(state, p) }}
                  className="lr-link"
                >
                  Professor (C-04) <Icon name="north_east" size={16} />
                </PortalLink>
                <PortalLink
                  screen="C-14"
                  params={{ j: p.id }}
                  className="lr-link"
                >
                  Trocas e substituições (C-14){" "}
                  <Icon name="north_east" size={16} />
                </PortalLink>
              </>
            )}
            <PortalLink screen="A-01" className="lr-link">
              Fila do Atendimento <Icon name="north_east" size={16} />
            </PortalLink>
          </p>
        </section>
      </div>

      <aside className="lk-side" aria-label="Ação, acompanhamento e histórico">
        <section
          className="lr-card lk-decision li-action"
          id="li-action"
          aria-labelledby="li-action-title"
        >
          <div className="lr-fold-head">
            <h2 id="li-action-title">Ação da Coordenação</h2>
          </div>
          <div className="li-now">
            <p className="ln-box-label">Situação atual</p>
            <strong>{status}</strong>
            <p>Próxima ação: {next}</p>
          </div>
          <IssueResponseForm i={i} />
          <p className="lx-meta">
            Responsável: {actingAuthor}. Encaminhar não corrige o cadastro. A
            conferência exige a correção informada pelo Atendimento; o
            encerramento exige a conferência registrada.
          </p>
        </section>

        <section
          className={`lr-card lk-versions ${historyOpen ? "" : "is-collapsed"}`}
          aria-labelledby="li-history-title"
        >
          <div className="lr-fold-head">
            <h2 id="li-history-title">Histórico do protocolo</h2>
            <Icon name="history" size={20} className="d-only" />
            <button
              type="button"
              className="lr-fold-toggle m-only"
              aria-expanded={historyOpen}
              aria-controls="li-history-body"
              aria-label={
                (historyOpen ? "Recolher " : "Abrir ") +
                "Histórico do protocolo"
              }
              onClick={() => setHistoryOpen(!historyOpen)}
            >
              <Icon
                name={historyOpen ? "expand_less" : "expand_more"}
                size={22}
              />
            </button>
          </div>
          <p className="lk-versions-summary m-only">
            {events.length} {events.length === 1 ? "registro" : "registros"} ·
            situação atual: {status}
          </p>
          <div className="lk-versions-body" id="li-history-body">
            <ol className="ls-history lk-history">
              {events.map((e, n) => (
                <li
                  key={n}
                  className={n === 0 ? "is-current" : ""}
                  data-event={e.kind}
                >
                  <p className="ls-history-meta">
                    <time>{dateLabel(e.at)}</time>
                    <span>{e.kind}</span>
                  </p>
                  <p className="ls-history-author">
                    <strong>{e.what}</strong> · {e.who}
                  </p>
                  {e.text && <p className="lk-decision-line">{e.text}</p>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </aside>
    </>
  );
}

/** Formulário existente `issue-response:` (regras e valores inalterados). */
function IssueResponseForm({ i }: { i: RecordData }) {
  const { author } = useActingAuthor();
  return (
    <RecordForm
      id={"issue-response:" + i.id}
      key={JSON.stringify(i)}
      submit="Conferir ação"
      reviewTitle="Conferir ação na ocorrência"
      initial={{ action: ACTIONS[0][0], checked: "Não" }}
      fields={[
        {
          name: "action",
          label: "Ação na inconsistência",
          options: ACTIONS.map(([l]) => l),
          required: true,
        },
        {
          name: "checked",
          label: "Informação corrigida conferida no portal?",
          options: ["Não", "Sim"],
          required: true,
        },
        {
          name: "text",
          label: "Encaminhamento ou devolutiva",
          required: true,
        },
      ]}
      onSave={(s, raw) => {
        const v: Record<string, string> = {
          ...raw,
          action: actionValue(raw.action),
        };
        assertVersion(
          list(s.inconsistencies).find((r) => r.id === i.id),
          i,
        );
        if (
          ["Confirmar sincronização", "Encerrar após conferência"].includes(
            v.action,
          ) &&
          (i.operationalStatus !== "Correção na origem concluída" ||
            v.checked !== "Sim")
        )
          throw Error(
            "É necessário o retorno da correção na origem e a conferência no portal.",
          );
        if (v.action === "Encerrar após conferência" && !i.syncCheckedAt)
          throw Error("Registre primeiro a conferência da sincronização.");
        const to =
          v.action === "Encerrar após conferência"
            ? "Encerrada"
            : v.action === "Reabrir"
              ? "Reaberta"
              : v.action === "Confirmar sincronização"
                ? "Sincronização conferida"
                : v.action === "Encaminhar ao Atendimento"
                  ? "Aguardando Atendimento"
                  : "Devolutiva disponível";
        return {
          ...s,
          inconsistencies: list(s.inconsistencies).map((r) =>
            r.id !== i.id
              ? r
              : {
                  ...r,
                  response: v.text,
                  destination:
                    v.action === "Encaminhar ao Atendimento"
                      ? "Atendimento"
                      : r.destination,
                  state: to,
                  syncCheckedAt:
                    v.action === "Reabrir"
                      ? undefined
                      : v.action === "Confirmar sincronização"
                        ? stamp()
                        : r.syncCheckedAt,
                  history: [
                    ...list(r.history),
                    // `from`/`to`: situação anterior e posterior (aditivo).
                    {
                      text: v.text,
                      action: v.action,
                      at: stamp(),
                      author,
                      from: str(r.state),
                      to,
                    },
                  ],
                },
          ),
        };
      }}
    />
  );
}
