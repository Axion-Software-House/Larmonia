"use client";
/**
 * C-08 · Acompanhamento de Nivelamentos (composição Stitch final, desktop e
 * mobile). Acompanha, confere e valida as leituras feitas pelos professores.
 *
 * Fontes (as mesmas da P-08, da P-16, da C-01 e da C-06):
 * - leitura instrumental: `state.maps[jornada]` (P-08), sem cópia;
 * - Iniciação Musical: `MisaReading` (registro da P-16), sem níveis;
 * - validação da leitura: tarefa do ciclo "Revisão do mapa" (C-06), pelo
 *   formulário existente de análise da tarefa (`TaskReviewForm`);
 * - exceções "Não aplicável": formulário existente `exception:`;
 * - orientação de continuidade: formulário existente `reading-support:`.
 * Não há nota, ranking, nível global nem soma de dimensões. A C-08 não altera
 * o registro do professor e não gera tarefas ao ser aberta.
 */
import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { hrefFor } from "@/domain/navigation";
import { people, personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  approved,
  list,
  obj,
  str,
  stamp,
  uid,
  versions,
} from "@/domain/records";
import type { RecordData } from "@/domain/records";
import { isTestRecord } from "@/domain/people";
import type { Person } from "@/domain/models";
import { openReading, orientReading, type Purpose } from "@/domain/support";
import {
  PurposeChoice,
  PURPOSE_REQUIRED,
} from "@/components/molecules/purpose-choice";
import {
  DIMENSIONS,
  NA,
  STATUS_ORDER,
  dimensionReading,
  exceptionsOf,
  isMisa,
  levelingStatus,
  mapCycles,
  mapTaskOf,
  stageOf,
  structureOf,
  type ExceptionEntry,
  type LevelingStatus,
} from "@/domain/levelings";
import { nucleusOf } from "@/domain/guidance";
import { teacherOf } from "./directory";
import { ExceptionForm, TaskReviewForm } from "./closure";
import { MisaReading } from "./misa-reading";
import { RecordForm } from "@/components/organisms/record-form";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Pages, Pill } from "./registry-ui";

const initial = {
  query: "",
  tab: "Instrumental",
  cycle: "Todos",
  instrument: "Todas",
  nucleus: "Todos",
  situation: "Todas",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs)];
const tone = (s: string) =>
  s === "Aguardando validação" || s === "Aguardando validação da exceção"
    ? "secondary"
    : s === "Devolvido para revisão" || s === "Devolvido para ajuste"
      ? "tertiary"
      : s === "Validado"
        ? "primary"
        : s === "Revisão vencida"
          ? "error"
          : "neutral";
const SITUATIONS = [
  "Todas",
  "Aguardando validação",
  "Devolvido para revisão",
  "Aguardando envio do professor",
  "Validado",
  "Leitura registrada fora de ciclo",
  "Sem leitura registrada",
  "Com exceção (Não aplicável)",
];

export function LevelingsView({
  personId,
  selected,
}: {
  personId: string;
  selected: boolean;
}) {
  const { state } = usePortal();
  const q = useSearchParams();
  const router = useRouter();
  const { direction } = useActingAuthor();
  const draft = useDraft("c08-levelings", initial);
  const v = { ...initial, ...draft.value };
  const current = selected ? personById(personId) : undefined;
  // A Jornada aberta define a visão (MISA ou instrumental), sem misturar.
  const tab = current ? (isMisa(current) ? "MISA" : "Instrumental") : v.tab;
  const misaTab = tab === "MISA";
  const fromCycle = q.get("c") || "";
  const cycles = mapCycles(state);
  const cycleId = misaTab
    ? ""
    : fromCycle || (v.cycle !== "Todos" ? v.cycle : "");
  const cycle = cycles.find((c) => str(c.id) === cycleId);
  const cycleName = (c: RecordData) =>
    str(c.name) +
    (cycles.filter((x) => str(x.name) === str(c.name)).length > 1
      ? " · " + dateLabel(str(c.at))
      : "");
  const tests = q.get("registros") === "teste";
  const visible = people.filter((p) => !p.other && (tests || !isTestRecord(p)));
  const instrumental = visible.filter((p) => !isMisa(p));
  const misa = visible.filter(isMisa);
  const base = (misaTab ? misa : instrumental).filter(
    (p) => !cycle || list(cycle.tasks).some((t) => str(t.pid) === p.id),
  );
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const status = (p: Person) => levelingStatus(state, p, cycleId);
  const hasException = (p: Person) => exceptionsOf(state, p).length > 0;
  const groupOf = (p: Person) => (misaTab ? stageOf(p) : nucleusOf(p));
  const query = searchText(v.query);
  const filtered = base.filter(
    (p) =>
      searchText(
        p.name + " " + p.instrument + " " + teacherOf(state, p),
      ).includes(query) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.nucleus === "Todos" || groupOf(p) === v.nucleus),
  );
  const rows = filtered
    .filter(
      (p) =>
        misaTab ||
        v.situation === "Todas" ||
        (v.situation === "Com exceção (Não aplicável)"
          ? hasException(p)
          : status(p) === v.situation),
    )
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(status(a)) - STATUS_ORDER.indexOf(status(b)) ||
        a.name.localeCompare(b.name, "pt-BR") ||
        a.instrument.localeCompare(b.instrument, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const [queueOpen, setQueueOpen] = useState(false);
  const queueCollapsed = !!current && !queueOpen;
  const count = (s: LevelingStatus) =>
    instrumental.filter(
      (p) =>
        (!cycle || list(cycle.tasks).some((t) => str(t.pid) === p.id)) &&
        status(p) === s,
    ).length;
  const keep = {
    ...(cycleId ? { c: cycleId } : {}),
    ...(tests ? { registros: "teste" } : {}),
  };
  return (
    <div className="lr-page lk-page ln-page">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow ln-eyebrow">
            <Icon name="calendar_today" size={16} />
            {cycle
              ? "Ciclo: " + cycleName(cycle)
              : misaTab
                ? "Evolução da criança · sem ciclo de nivelamento"
                : "Todos os ciclos de nivelamento"}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Acompanhamento de Nivelamentos
          </h1>
          <p className="lr-lead">
            Confira leituras pedagógicas, evidências e exceções antes de validar
            ou devolver.
          </p>
        </div>
        {!misaTab && (
          <p className="lr-hero-chips ln-counts">
            <span className="lr-chip-soft is-secondary">
              <span className="lq-dot" aria-hidden />
              {count("Aguardando validação")} aguardando validação
            </span>
            <span className="lr-chip-soft is-tertiary">
              <span className="lq-dot" aria-hidden />
              {count("Devolvido para revisão")}{" "}
              {count("Devolvido para revisão") === 1
                ? "devolvido"
                : "devolvidos"}
            </span>
            <span className="lr-chip-soft is-primary">
              <span className="lq-dot" aria-hidden />
              {count("Validado")}{" "}
              {count("Validado") === 1 ? "validado" : "validados"}
            </span>
          </p>
        )}
      </header>

      <section
        className="lr-filters ln-filters"
        aria-label="Filtros de nivelamento"
      >
        <div
          className="ln-views"
          role="group"
          aria-label="Estrutura pedagógica"
        >
          {(
            [
              [
                "Instrumental",
                "Nivelamento Instrumental",
                "Base e Formação",
                "piano",
                instrumental.length,
              ],
              [
                "MISA",
                "Evolução da Criança · MISA",
                "IM1, IM2 e IM3",
                "child_care",
                misa.length,
              ],
            ] as const
          ).map(([key, label, sub, icon, n]) => (
            <button
              key={key}
              type="button"
              className="ln-view"
              aria-pressed={tab === key}
              onClick={() => {
                set({ tab: key, nucleus: "Todos", situation: "Todas" });
                if (current && tab !== key)
                  router.push(
                    hrefFor("C-08", {
                      ...(tests ? { registros: "teste" } : {}),
                      acting: direction ? "direcao" : undefined,
                    }),
                  );
              }}
            >
              <Icon name={icon} size={18} />
              <span>
                <strong>{label}</strong>
                <small>{sub}</small>
              </span>
              <span className="tab-count">{n}</span>
            </button>
          ))}
        </div>
        <div className="ln-filter-row">
          <div className="lr-pills">
            {!misaTab && (
              <Pill
                label="Ciclo"
                value={cycle ? cycleName(cycle) : "Todos"}
                options={["Todos", ...cycles.map(cycleName)]}
                onChange={(x) =>
                  set({
                    cycle:
                      str(cycles.find((c) => cycleName(c) === x)?.id) ||
                      "Todos",
                  })
                }
              />
            )}
            <Pill
              label="Modalidade"
              value={v.instrument}
              options={["Todas", ...uniq(base.map((p) => p.instrument)).sort()]}
              onChange={(x) => set({ instrument: x })}
            />
            <Pill
              label={misaTab ? "Etapa" : "Núcleo"}
              value={v.nucleus}
              options={["Todos", ...uniq(base.map(groupOf)).sort()]}
              onChange={(x) => set({ nucleus: x })}
            />
            {!misaTab && (
              <Pill
                label="Situação"
                value={v.situation}
                options={SITUATIONS}
                onChange={(x) => set({ situation: x })}
              />
            )}
          </div>
          <label className="lq-search lr-search">
            <Icon name="search" size={20} />
            <input
              type="search"
              aria-label="Buscar aluno ou professor"
              placeholder="Buscar aluno ou professor..."
              value={v.query}
              onChange={(e) => set({ query: e.target.value })}
            />
          </label>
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
        {misaTab && (
          <p className="lr-note">
            <Icon name="info" size={16} />A Iniciação Musical usa a Evolução da
            criança (MISA): sem níveis instrumentais e fora dos ciclos de
            nivelamento.
          </p>
        )}
      </section>

      <div className="lk-review">
        <section
          className={`lr-list lk-queue ${queueCollapsed ? "is-collapsed" : ""}`}
          aria-labelledby="ln-queue-title"
        >
          <p className="lr-list-head">
            <span id="ln-queue-title">
              <span className="d-only">
                {misaTab ? "Jornadas MISA" : "Fila de revisão"}
              </span>
              <span className="m-only">Outras Jornadas</span>
            </span>
            <span>
              {slice.rows.length} de {slice.total}
            </span>
            {current && (
              <button
                type="button"
                className="lr-fold-toggle m-only"
                aria-expanded={!queueCollapsed}
                aria-controls="ln-queue-body"
                aria-label={
                  (queueCollapsed ? "Abrir " : "Recolher ") + "Outras Jornadas"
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
          <div className="lk-queue-body" id="ln-queue-body">
            {slice.rows.map((p) => {
              const s = status(p);
              const map = state.maps[p.id];
              const na = exceptionsOf(state, p).length;
              const obs = isMisa(p)
                ? list(approved(state).evolution).filter(
                    (r) => r.person === p.id,
                  ).length
                : 0;
              const isSel = current?.id === p.id;
              return (
                <article
                  key={p.id}
                  className={`lr-row lk-queue-row ln-queue-row ${isSel ? "is-selected" : ""}`}
                  data-journey={p.id}
                >
                  <div className="lr-row-main">
                    <p className="lk-queue-top">
                      <span>
                        {p.instrument} · {p.nucleus}
                      </span>
                      {map && !isMisa(p) && (
                        <span className="lr-tag">
                          Versão {str(map.version)}
                        </span>
                      )}
                    </p>
                    <h2>{p.name}</h2>
                    <p className="lr-row-sub">{teacherOf(state, p)}</p>
                    <p className={`lk-status is-${tone(s)}`}>
                      <span className="lq-dot" aria-hidden />
                      {s}
                      {map && !isMisa(p) && str(map.date) ? (
                        <span className="lk-when">
                          {" "}
                          · {dateLabel(str(map.date))}
                        </span>
                      ) : null}
                      {isMisa(p) && obs ? (
                        <span className="lk-when">
                          {" "}
                          · {obs} {obs === 1 ? "observação" : "observações"}
                        </span>
                      ) : null}
                    </p>
                    {na > 0 && (
                      <p className="ln-na-count">
                        {na} {na === 1 ? "critério" : "critérios"} Não aplicável
                      </p>
                    )}
                  </div>
                  {!isSel && (
                    <PortalLink
                      screen="C-08"
                      params={{ j: p.id, ...keep }}
                      className="lr-open"
                    >
                      <span className="visually-hidden">
                        Abrir nivelamento de{" "}
                      </span>
                      <span className="lk-open-label">Abrir</span>
                    </PortalLink>
                  )}
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">Nenhuma Jornada nesta seleção.</p>
            )}
            <Pages
              {...slice}
              label="jornadas"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {current ? (
          isMisa(current) ? (
            <MisaDetail key={current.id} p={current} />
          ) : (
            <LevelingDetail key={current.id} p={current} cycleId={cycleId} />
          )
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="tune" size={28} />
            <p>
              Selecione uma Jornada na fila para conferir as duas dimensões, as
              evidências e as exceções registradas pelo professor.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailHead({
  p,
  status,
  version,
  facts,
  author,
  authorLine,
}: {
  p: Person;
  status: string;
  version?: number;
  facts: [string, ReactNode][];
  author: string;
  /** Substitui a linha de autoria quando o conjunto não tem um autor único (MISA). */
  authorLine?: ReactNode;
}) {
  return (
    <section className="lr-card lk-doc-head ln-head">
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
            {authorLine ?? (
              <>Docente autor: {author || "Autoria não informada"}</>
            )}
          </p>
        </div>
        <p className="lk-doc-chips">
          <span className={`lr-tag tone-${tone(status)}`}>{status}</span>
          {!!version && (
            <span className="lr-tag tone-primary">Versão {version}</span>
          )}
        </p>
      </div>
      <dl className="lk-facts ln-facts">
        {facts.map(([dt, dd]) => (
          <div key={dt}>
            <dt>{dt}</dt>
            <dd>{dd}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function LevelingDetail({ p, cycleId }: { p: Person; cycleId: string }) {
  const { state } = usePortal();
  const map = state.maps[p.id];
  const { cycle, task } = mapTaskOf(state, p.id, cycleId);
  const status = levelingStatus(state, p, str(cycle?.id));
  const version = Number(map?.version || 0);
  const review = obj(task?.review);
  const history = list(task?.history);
  const lastReturn = history
    .filter((h) => str(h.decision) === "Devolvido para ajuste")
    .at(-1);
  // Orientação a exibir: a devolução vigente ou, na conferência de uma nova
  // versão, a devolução da versão anterior (contexto do ajuste).
  const guidance =
    status === "Devolvido para revisão"
      ? lastReturn
      : status === "Aguardando validação" &&
          lastReturn &&
          Number(lastReturn.version) < version
        ? lastReturn
        : undefined;
  const prior = !!guidance && status === "Aguardando validação";
  const exceptions = exceptionsOf(state, p);
  const pendingNa = exceptions.filter((e) => e.status !== "Validado");
  const [versionsOpen, setVersionsOpen] = useState(false);
  const facts: [string, ReactNode][] = [
    ["Ciclo", cycle ? str(cycle.name) : "Sem ciclo de nivelamento vinculado"],
    ["Registrada em", map ? dateLabel(str(map.date)) : "Não registrada"],
    ["Professor responsável", teacherOf(state, p)],
    ["Estrutura", structureOf(p)],
  ];
  return (
    <>
      <div className="lk-doc">
        <DetailHead
          p={p}
          status={status}
          version={version}
          facts={facts}
          author={str(map?.author)}
        />
        <p className="lk-authorship">
          <Icon name="shield" size={18} />
          <span>
            <strong>Autoria preservada:</strong> a validação da Coordenação não
            altera o registro original do professor, feito na P-08.
          </span>
        </p>
        <p className="ln-principle">
          Cada conteúdo tem sua própria leitura, em duas dimensões; os níveis
          organizam as referências da matriz e não existe nível geral do aluno.
        </p>
        {!map?.contents && (
          <div className="lr-card ln-empty">
            <p className="lr-empty">
              Nenhuma leitura de nivelamento registrada pelo professor nesta
              Jornada.
            </p>
            <p className="ln-box-label">Matriz de referência</p>
            <ul className="ln-matrix">
              {dimensionReading(state, p, 1).levels.map((l) => (
                <li key={l.level}>
                  Nível {l.level + 1} · {l.title}
                </li>
              ))}
            </ul>
          </div>
        )}
        {!!map?.contents &&
          DIMENSIONS.map((d, i) => (
            <DimensionCard
              key={d.axis}
              p={p}
              axis={d.axis}
              name={d.name}
              n={i + 1}
              notes={str(obj(map.notes)[d.axis])}
              exceptions={exceptions.filter((e) => e.axis === d.axis)}
              guidance={
                guidance && str(guidance.dimension) === d.name
                  ? guidance
                  : undefined
              }
              prior={prior}
            />
          ))}
        {guidance && str(guidance.dimension) === "Exceção Não aplicável" && (
          <GuidanceBox g={guidance} prior={prior} />
        )}
        {guidance && !str(guidance.dimension) && (
          <GuidanceBox g={guidance} prior={prior} />
        )}
        <details className="lr-card ln-support">
          <summary>
            <Icon name="folder_open" size={18} />
            <span className="ln-summary-text">
              <strong>Dados de apoio</strong>
              <small>
                Focos pedagógicos e indicadores da matriz, registros da Jornada
              </small>
            </span>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          <div className="ln-support-body">
            {dimensionReading(state, p, 1).levels.map((l) => (
              <div key={l.level} className="ln-ref">
                <h4>
                  Nível {l.level + 1} · {l.title}
                </h4>
                <p>
                  <strong>Foco pedagógico:</strong> {l.focus.join("; ")}.
                </p>
                <p>
                  <strong>Indicadores de progressão:</strong>{" "}
                  {l.indicators.join("; ")}.
                </p>
              </div>
            ))}
            <PortalLink screen="C-05" params={{ j: p.id }} className="lr-link">
              Momento Atual e registros da Jornada
              <Icon name="north_east" size={16} />
            </PortalLink>
          </div>
        </details>
      </div>

      <aside className="lk-side" aria-label="Validação, orientação e versões">
        <section
          className="lr-card lk-decision ln-validation"
          id="ln-validation"
          aria-labelledby="ln-validation-title"
        >
          <div className="lr-fold-head">
            <h2 id="ln-validation-title">Validação pedagógica</h2>
            {!!version && (
              <span className="lr-tag tone-primary">Versão {version}</span>
            )}
          </div>
          {task &&
          cycle &&
          status === "Aguardando validação" &&
          str(cycle.state) !== "Encerrado" ? (
            <>
              <p className="lk-note">
                Valide a leitura quando as evidências fundamentam as duas
                dimensões, ou devolva indicando a dimensão ou a exceção que
                precisa de complemento.
              </p>
              {pendingNa.length > 0 && (
                <p className="lr-note ln-warn">
                  <Icon name="rule" size={16} />
                  {pendingNa.length}{" "}
                  {pendingNa.length === 1
                    ? "exceção aguarda"
                    : "exceções aguardam"}{" "}
                  validação: a leitura só pode ser validada depois delas.
                </p>
              )}
              <TaskReviewForm cycle={cycle} t={task} leveling />
              <p className="ln-tip">
                <Icon name="tips_and_updates" size={16} />A devolução orienta o
                professor no Mapa de Nivelamento, com clareza e respeito, sem
                termos avaliativos punitivos.
              </p>
            </>
          ) : (
            <p className="lk-decision-state">
              {!task
                ? map?.contents
                  ? "Esta leitura não está em um ciclo de nivelamento. A validação acontece pela tarefa de um ciclo de Nivelamento aberto na C-06; as exceções podem ser validadas abaixo."
                  : "Aguardando o primeiro registro do professor."
                : status === "Aguardando envio do professor"
                  ? "Aguardando o envio do professor neste ciclo."
                  : status === "Devolvido para revisão"
                    ? `Devolvida em ${dateLabel(str(review.at))}${str(review.author) ? " por " + str(review.author) : ""}${str(review.dimension) ? " (" + str(review.dimension) + ")" : ""}. Aguardando nova versão do professor.`
                    : status === "Validado"
                      ? `Versão ${str(review.version)} validada em ${dateLabel(str(review.at))}${str(review.author) ? " por " + str(review.author) : ""}. Uma nova leitura só nasce de novo registro na P-08.`
                      : "Ciclo encerrado: consulta."}
            </p>
          )}
          {cycle && (
            <PortalLink
              screen="C-06"
              params={{ c: str(cycle.id) }}
              className="lr-link"
            >
              Ver ciclo {str(cycle.name)}
              <Icon name="north_east" size={16} />
            </PortalLink>
          )}
        </section>

        <details className="lr-card ln-orient">
          <summary>
            <Icon name="rate_review" size={18} />
            <strong>Orientar continuidade</strong>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          <ReadingSupportForm p={p} />
        </details>

        <section
          className={`lr-card lk-versions ${versionsOpen ? "" : "is-collapsed"}`}
          aria-labelledby="ln-versions-title"
        >
          <div className="lr-fold-head">
            <h2 id="ln-versions-title">Histórico de versões</h2>
            <Icon name="history" size={20} className="d-only" />
            <button
              type="button"
              className="lr-fold-toggle m-only"
              aria-expanded={versionsOpen}
              aria-controls="ln-versions-body"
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
          {map && (
            <p className="lk-versions-summary m-only">
              {versions(map).length}{" "}
              {versions(map).length === 1 ? "versão" : "versões"} · atual:
              versão {version}, {status}
            </p>
          )}
          <div className="lk-versions-body" id="ln-versions-body">
            {map ? (
              <ol className="ls-history lk-history">
                {versions(map).map((m, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <p className="ls-history-meta">
                      <time>Versão {str(m.version)}</time>
                      <span>{i === 0 ? "Atual" : "Anterior"}</span>
                    </p>
                    <p className="ls-history-author">
                      {str(m.author) || "Professor"} ·{" "}
                      {str(m.date) ? dateLabel(str(m.date)) : "sem data"}
                    </p>
                    {history
                      .filter((h) => Number(h.version) === Number(m.version))
                      .map((h, n) => (
                        <p key={n} className="lk-decision-line">
                          <strong>
                            {str(h.decision) === "Concluído"
                              ? "Leitura validada"
                              : "Devolvida para revisão"}
                          </strong>
                          {str(h.dimension) ? " · " + str(h.dimension) : ""} ·{" "}
                          {str(h.author) || "Autoria não registrada"} ·{" "}
                          {dateLabel(str(h.at))}
                          {str(h.note) ? ": " + str(h.note) : ""}
                        </p>
                      ))}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="lr-empty-inline">Sem versões registradas.</p>
            )}
          </div>
        </section>

        <section className="lr-card ln-misa-card">
          <p className="lk-kicker">
            <Icon name="child_care" size={16} /> Dimensões MISA
          </p>
          <h3>Evolução da Criança · MISA (IM1 a IM3)</h3>
          <p>
            A Iniciação Musical tem acompanhamento descritivo próprio, sem os
            níveis instrumentais.
          </p>
        </section>
      </aside>
    </>
  );
}

function GuidanceBox({ g, prior }: { g: RecordData; prior: boolean }) {
  return (
    <div className="lk-guidance ln-guidance" role="note">
      <p className="lk-guidance-head">
        <Icon name="rate_review" size={18} />
        <strong>
          {prior
            ? "Orientação da versão anterior"
            : "Orientação da Coordenação"}
        </strong>
        <small>
          {str(g.author) || "Autoria não registrada"} · {dateLabel(str(g.at))} ·
          versão {str(g.version)}
          {str(g.dimension) ? " · " + str(g.dimension) : ""}
        </small>
      </p>
      <blockquote>{str(g.note)}</blockquote>
    </div>
  );
}

function DimensionCard({
  p,
  axis,
  name,
  n,
  notes,
  exceptions,
  guidance,
  prior,
}: {
  p: Person;
  axis: number;
  name: string;
  n: number;
  notes: string;
  exceptions: ExceptionEntry[];
  guidance?: RecordData;
  prior: boolean;
}) {
  const { state } = usePortal();
  const r = dimensionReading(state, p, axis);
  const withReading = r.levels.filter((l) => l.read.length);
  const without = r.levels
    .filter((l) => !l.read.length)
    .map((l) => l.level + 1);
  return (
    <section
      className={`lr-card lk-block ln-dim ${guidance ? "is-returned" : ""}`}
      aria-labelledby={"ln-dim-" + axis}
      data-dimension={name}
    >
      <div className="lk-block-head">
        <span className={`ln-dim-icon is-${axis}`} aria-hidden>
          <Icon name={axis === 1 ? "music_note" : "fitness_center"} size={20} />
        </span>
        <h3 id={"ln-dim-" + axis}>
          {n}. {name}
        </h3>
        <span className={`lr-tag ln-dim-tag is-${axis}`}>
          {r.read} de {r.total} critérios com leitura
        </span>
      </div>
      <p className="ln-summary" data-summary={name}>
        {(["Em desenvolvimento", "Alcançado", "Consolidado", NA] as const).map(
          (st) => {
            const n = r.levels.reduce(
              (t, l) => t + l.items.filter((x) => x.state === st).length,
              0,
            );
            return n ? (
              <span key={st} data-state={st}>
                {st} <strong>{n}</strong>
              </span>
            ) : null;
          },
        )}
      </p>
      <div className="ln-box">
        <p className="ln-box-label">Critérios registrados pelo docente</p>
        {withReading.length ? (
          withReading.map((l) => (
            <div key={l.level} className="ln-level" data-level={l.level + 1}>
              <p className="ln-level-title">
                Nível {l.level + 1} · {l.title}
              </p>
              <ul className="ln-criteria">
                {l.read.map((c) => (
                  <li key={c.key} data-key={c.key}>
                    <span>{c.criterion}</span>
                    <span
                      className={`ln-reading is-${searchText(c.state).replace(/\s+/g, "-")}`}
                    >
                      {c.state}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <p className="lr-empty-inline">
            Nenhum critério com leitura nesta dimensão.
          </p>
        )}
        {without.length > 0 && withReading.length > 0 && (
          <p className="ln-muted">
            Sem leitura registrada{" "}
            {without.length === 1 ? "no nível" : "nos níveis"}{" "}
            {without.join(", ")} (itens podem permanecer Não observado).
          </p>
        )}
      </div>
      <p className="ln-box-label">Evidências registradas pelo docente</p>
      <p className="ln-evidence preserve-lines">
        {notes || "Sem evidência registrada nesta dimensão."}
      </p>
      {guidance && <GuidanceBox g={guidance} prior={prior} />}
      {exceptions.map((e) => (
        <ExceptionCard key={e.key} p={p} e={e} />
      ))}
    </section>
  );
}

function ExceptionCard({ p, e }: { p: Person; e: ExceptionEntry }) {
  const c = e.content;
  const decision = obj(c.validation);
  const permanent = str(c.duration) === "Permanente";
  const q = useSearchParams();
  const open = q.get("item-exceptions:" + p.id) === e.key;
  return (
    <div className="ln-exception" data-exception={e.key} data-status={e.status}>
      <p className="ln-exception-head">
        <Icon name="rule_folder" size={18} />
        <strong>{e.criterion}</strong>
        <span className="lr-tag ln-na">{NA}</span>
      </p>
      <p className="ln-muted">
        Nível {e.level + 1} · exceção pedagógica, não é nível nem leitura de
        desenvolvimento.
      </p>
      <div className="ln-just">
        <p className="ln-box-label">Justificativa pedagógica do docente</p>
        <p>{str(c.reason) || "Justificativa não registrada."}</p>
      </div>
      <p className="ln-validity">
        <Icon name="update" size={16} />
        <span className="ln-validity-text">
          <strong>Vigência:</strong> {permanent ? "Permanente" : "Temporária"}
          {!permanent &&
            (str(c.review)
              ? " · Revisão prevista para " + dateLabel(str(c.review))
              : " · Revisão não informada")}
        </span>
        <span
          className={`lr-tag tone-${tone(e.status === "Aguardando validação" ? "Aguardando validação da exceção" : e.status)}`}
        >
          {e.status}
        </span>
      </p>
      {!!decision.state && (
        <p className="ln-muted">
          Última decisão: {str(decision.state)} ·{" "}
          {str(decision.author) || "Autoria não registrada"} ·{" "}
          {dateLabel(str(decision.at))}
          {str(decision.note) ? ": " + str(decision.note) : ""}
          {e.status === "Aguardando validação"
            ? " (a exceção mudou depois da decisão)"
            : ""}
        </p>
      )}
      <p className="ln-institutional">
        <Icon name="info" size={16} />
        <span>
          <strong>Informação institucional:</strong> “Não aplicável” é uma
          exceção pedagógica contextual e não aciona o Núcleo Singular
          automaticamente.
        </span>
      </p>
      <details className="ln-exception-action" open={open || undefined}>
        <summary>Registrar validação da exceção</summary>
        <ExceptionForm personId={p.id} k={e.key} v={c} />
      </details>
      {list(c.validationHistory).length > 0 && (
        <details className="ln-exception-history">
          <summary>
            Histórico da validação ({list(c.validationHistory).length})
          </summary>
          <ol>
            {list(c.validationHistory).map((d, i) => (
              <li key={i}>
                {str(d.state)} · {str(d.author) || "Autoria não registrada"} ·{" "}
                {dateLabel(str(d.at))}
                {str(d.note) ? ": " + str(d.note) : ""}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

function MisaDetail({ p }: { p: Person }) {
  const { state } = usePortal();
  const all = list(approved(state).evolution).filter((r) => r.person === p.id);
  const status = levelingStatus(state, p);
  return (
    <>
      <div className="lk-doc">
        <DetailHead
          p={p}
          status={status}
          facts={[
            ["Etapa", stageOf(p)],
            ["Observações registradas", String(all.length)],
            ["Professor responsável", teacherOf(state, p)],
            ["Estrutura", structureOf(p)],
          ]}
          author=""
          authorLine={<>Professor titular atual: {teacherOf(state, p)}</>}
        />
        <p className="lk-authorship">
          <Icon name="shield" size={18} />
          <span>
            <strong>Autoria preservada:</strong> a Coordenação consulta e
            orienta; a observação é do professor, registrada na P-16.
          </span>
        </p>
        <div className="ln-misa">
          <MisaReading key={p.id} personId={p.id} />
        </div>
      </div>
      <aside className="lk-side" aria-label="Orientação">
        <section className="lr-card lk-decision ln-validation">
          <div className="lr-fold-head">
            <h2>Consulta MISA</h2>
          </div>
          <p className="lk-decision-state">
            A Evolução da criança não tem níveis nem validação de leitura. A
            Coordenação acompanha as observações e pode orientar a continuidade.
          </p>
        </section>
        <details className="lr-card ln-orient" open>
          <summary>
            <Icon name="rate_review" size={18} />
            <strong>Orientar continuidade</strong>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          <ReadingSupportForm p={p} />
        </details>
      </aside>
    </>
  );
}

/** Formulário existente "Orientar continuidade" (regras inalteradas). */
function ReadingSupportForm({ p }: { p: Person }) {
  const { author, direction } = useActingAuthor();
  const { state } = usePortal();
  // Histórico do pedido "Leitura pedagógica" como exibido nesta tela (conferência, B2.1).
  const shownLength = openReading(state.supports, p.id)?.log.length ?? 0;
  return (
    <RecordForm
      id={"reading-support:" + p.id}
      fields={[
        {
          name: "text",
          label: "Orientação sobre esta leitura",
          required: true,
        },
        {
          name: "deadline",
          label: "Próxima revisão",
          type: "date",
          required: true,
        },
      ]}
      insert={{
        after: "text",
        render: (v, set) => (
          <PurposeChoice
            name={"purpose-c08-" + p.id}
            value={v.__finalidade || ""}
            onChange={(x) => set({ __finalidade: x })}
          />
        ),
      }}
      validate={(v) => (v.__finalidade ? "" : PURPOSE_REQUIRED)}
      reviewExtra={(v) =>
        v.__finalidade ? (
          <div className="topic">
            <h3>Finalidade da orientação</h3>
            <p>
              {v.__finalidade === "reply"
                ? "Requer resposta · resposta à Coordenação"
                : "Informativa"}
            </p>
          </div>
        ) : null
      }
      onSave={(s, v) => {
        // Ponto único de gravação (B2.1), com a finalidade escolhida (B2.3).
        return orientReading(
          s,
          p.id,
          {
            text: v.text,
            deadline: v.deadline,
            at: stamp(),
            author,
            // Origem explícita pelo contexto de atuação (A6.2).
            origin: direction ? "direcao" : "coordenacao",
            newId: uid(),
            purpose:
              v.__finalidade === "reply" || v.__finalidade === "info"
                ? (v.__finalidade as Purpose)
                : undefined,
          },
          shownLength,
        );
      }}
    />
  );
}
