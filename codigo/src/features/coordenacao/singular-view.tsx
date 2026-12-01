"use client";
/**
 * C-11 · Núcleo Singular (composição Stitch final, desktop e mobile).
 * Suporte pedagógico individualizado por Jornada, aberto por leitura e
 * encaminhamento humanos. Não é modalidade, diagnóstico nem classificação.
 *
 * Fonte: `state.professor.singular[jornada]` e o pedido de apoio vinculado.
 * A tela separa o que é compartilhado com o professor (P-03 e P-06) do que é
 * restrito à Coordenação. A decisão usa o formulário existente `singular:`
 * (mesmas regras), com os rótulos da C-11: manter, ajustar, encerrar, reabrir.
 */
import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { people, personById, journeyLabel } from "@/data/catalog";
import { singularLevels } from "@/data/singular";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { hrefFor } from "@/domain/navigation";
import {
  assertVersion,
  str,
  stamp,
  today,
  uid,
  versions,
} from "@/domain/records";
import {
  isTestRecord,
  currentTeacher,
  definitiveChanges,
} from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import { exceptionsOf } from "@/domain/levelings";
import {
  STATUS_ORDER,
  decisionOf,
  levelInfo,
  orientationsSent,
  planLines,
  records,
  singularStatus,
  teacherReturns,
} from "@/domain/singular";
import type { Person, Singular } from "@/domain/models";
import {
  EXCERPT_FIELDS,
  MSG as COUNCIL_MSG,
  closeCouncil,
  contributeCouncil,
  contributionVersions,
  councilExcerpt,
  councilsOf,
  openCouncil,
  reviseContribution,
  type Council,
} from "@/domain/singular-council";
import {
  SINGULAR_NATURE,
  levelThreeTrack,
  singularLessons,
} from "@/domain/singular-level3";
import { openLinked, orientSingular, type Purpose } from "@/domain/support";
import { actOf, natureLine, singularDecisionAct } from "@/domain/act-nature";
import {
  ENCERRAR,
  NO_EMISSION_NOTE,
  singularEmission,
  singularOrientationText,
} from "@/domain/singular-emission";
import {
  PurposeChoice,
  PURPOSE_REQUIRED,
} from "@/components/molecules/purpose-choice";
import { RecordForm } from "@/components/organisms/record-form";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Pages, Pill } from "./registry-ui";

const initial = {
  query: "",
  situation: "Todas",
  responsible: "Todos",
  teacher: "Todos",
  instrument: "Todas",
  nucleus: "Todos",
  period: "Todos",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const tone = (s: string) =>
  s === "Encerrado" || s === "Sem acompanhamento"
    ? "neutral"
    : s === "Revisão pendente"
      ? "secondary"
      : "primary";
const month = (d: string) =>
  d ? d.slice(5, 7) + "/" + d.slice(0, 4) : "Sem revisão";

export function SingularView({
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
  const draft = useDraft("c11-singular", initial);
  const v = { ...initial, ...draft.value };
  const tests = q.get("registros") === "teste";
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const all = records(state)
    .map(([pid, s]) => ({ p: personById(pid), s }))
    .filter(
      (r): r is { p: Person; s: Singular } =>
        !!r.p && (tests || !isTestRecord(r.p)),
    );
  const query = searchText(v.query);
  const filtered = all.filter(
    ({ p, s }) =>
      searchText(
        [p.name, p.instrument, currentTeacher(state, p), s.responsible].join(
          " ",
        ),
      ).includes(query) &&
      (v.responsible === "Todos" || str(s.responsible) === v.responsible) &&
      (v.teacher === "Todos" || currentTeacher(state, p) === v.teacher) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.nucleus === "Todos" || nucleusOf(p) === v.nucleus) &&
      (v.period === "Todos" || month(str(s.review)) === v.period),
  );
  const rows = filtered
    .filter(
      ({ s }) => v.situation === "Todas" || singularStatus(s) === v.situation,
    )
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(singularStatus(a.s)) -
          STATUS_ORDER.indexOf(singularStatus(b.s)) ||
        str(a.s.review).localeCompare(str(b.s.review)) ||
        a.p.name.localeCompare(b.p.name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const current = selected ? personById(personId) : undefined;
  const [queueOpen, setQueueOpen] = useState(false);
  const queueCollapsed = !!current && !queueOpen;
  const count = (f: (s: string) => boolean) =>
    all.filter(({ s }) => f(singularStatus(s))).length;
  const candidates = people.filter(
    (p) => !p.other && (tests || !isTestRecord(p)),
  );
  return (
    <div className="lr-page lk-page lg-page">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow">Suporte pedagógico transversal</p>
          <h1 id="page-title" tabIndex={-1}>
            Núcleo Singular
          </h1>
          <p className="lr-lead">
            Organize suportes pedagógicos com continuidade, responsabilidade e
            revisão.
          </p>
        </div>
        <p className="lr-hero-chips lg-counts">
          <span className="lr-chip-soft is-primary">
            <span className="lq-dot" aria-hidden />
            {count(
              (s) =>
                s.startsWith("Em acompanhamento") || s.startsWith("Reaberto"),
            )}{" "}
            em acompanhamento
          </span>
          <span className="lr-chip-soft is-secondary">
            <span className="lq-dot" aria-hidden />
            {count((s) => s === "Revisão pendente")} com revisão pendente
          </span>
          <span className="lr-chip-soft is-neutral">
            <span className="lq-dot" aria-hidden />
            {count((s) => s === "Encerrado")} encerrados
          </span>
        </p>
      </header>
      <p className="lk-authorship lg-principle">
        <Icon name="info" size={18} />
        <span>
          <strong>Princípio institucional:</strong> o Núcleo Singular atua de
          forma transversal, fortalecendo a permanência do aluno em sua Jornada
          e núcleo de origem. Não é modalidade, diagnóstico nem classificação; a
          entrada depende de leitura pedagógica e encaminhamento humano.
        </span>
      </p>

      <section
        className="lr-filters lg-filters"
        aria-label="Filtros do Núcleo Singular"
      >
        <div className="lr-pills">
          <Pill
            label="Situação"
            value={v.situation}
            options={["Todas", ...STATUS_ORDER]}
            onChange={(x) => set({ situation: x })}
          />
          <Pill
            label="Próxima revisão"
            value={v.period}
            options={[
              "Todos",
              ...uniq(all.map(({ s }) => month(str(s.review)))).sort(),
            ]}
            onChange={(x) => set({ period: x })}
          />
          <Pill
            label="Responsável"
            value={v.responsible}
            options={[
              "Todos",
              ...uniq(all.map(({ s }) => str(s.responsible))).sort(),
            ]}
            onChange={(x) => set({ responsible: x })}
          />
          <Pill
            label="Professor"
            value={v.teacher}
            options={[
              "Todos",
              ...uniq(all.map(({ p }) => currentTeacher(state, p))).sort(),
            ]}
            onChange={(x) => set({ teacher: x })}
          />
          <Pill
            label="Modalidade"
            value={v.instrument}
            options={[
              "Todas",
              ...uniq(all.map(({ p }) => p.instrument)).sort(),
            ]}
            onChange={(x) => set({ instrument: x })}
          />
          <Pill
            label="Núcleo"
            value={v.nucleus}
            options={[
              "Todos",
              ...uniq(all.map(({ p }) => nucleusOf(p))).sort(),
            ]}
            onChange={(x) => set({ nucleus: x })}
          />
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
        <label className="lg-open">
          <span>Registrar acompanhamento (após triagem) para a Jornada</span>
          <select
            aria-label="Registrar acompanhamento para a Jornada"
            value=""
            onChange={(e) => {
              const t = candidates.find((p) => p.id === e.target.value);
              if (t)
                router.push(
                  hrefFor("C-11", {
                    j: t.id,
                    acting: direction ? "direcao" : undefined,
                  }),
                );
            }}
          >
            <option value="">Selecionar Jornada</option>
            {candidates.map((p) => (
              <option key={p.id} value={p.id}>
                {journeyLabel(p)}
              </option>
            ))}
          </select>
        </label>
      </section>

      <div className="lk-review">
        <section
          className={`lr-list lk-queue ${queueCollapsed ? "is-collapsed" : ""}`}
          aria-labelledby="lg-queue-title"
        >
          <p className="lr-list-head">
            <span id="lg-queue-title">
              <span className="d-only">Acompanhamentos</span>
              <span className="m-only">Outros acompanhamentos</span>
            </span>
            <span>
              {slice.rows.length} de {slice.total}
            </span>
            {current && (
              <button
                type="button"
                className="lr-fold-toggle m-only"
                aria-expanded={!queueCollapsed}
                aria-controls="lg-queue-body"
                aria-label={
                  (queueCollapsed ? "Abrir " : "Recolher ") +
                  "Outros acompanhamentos"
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
          <div className="lk-queue-body" id="lg-queue-body">
            {slice.rows.map(({ p, s }) => {
              const st = singularStatus(s);
              const isSel = current?.id === p.id;
              return (
                <article
                  key={p.id}
                  className={`lr-row lk-queue-row lg-queue-row ${isSel ? "is-selected" : ""}`}
                  data-journey={p.id}
                >
                  <div className="lr-row-main">
                    <p className="lk-queue-top">
                      <span className={`lr-tag tone-${tone(st)}`}>{st}</span>
                      {s.active && str(s.review) && (
                        <span className="lk-when">
                          Revisão {dateLabel(str(s.review))}
                        </span>
                      )}
                    </p>
                    <h2>{p.name}</h2>
                    <p className="lr-row-sub">
                      {p.instrument} · {p.nucleus}
                    </p>
                    <dl className="lg-row-dl">
                      <div>
                        <dt>Professor</dt>
                        <dd>{currentTeacher(state, p)}</dd>
                      </div>
                      <div>
                        <dt>Intensidade</dt>
                        <dd>{str(s.level) || "Não registrada"}</dd>
                      </div>
                      <div>
                        <dt>Responsável</dt>
                        <dd>{str(s.responsible) || "Não registrado"}</dd>
                      </div>
                    </dl>
                  </div>
                  {!isSel && (
                    <PortalLink
                      screen="C-11"
                      params={{
                        j: p.id,
                        ...(tests ? { registros: "teste" } : {}),
                      }}
                      className="lr-open"
                    >
                      <span className="visually-hidden">
                        Abrir acompanhamento de{" "}
                      </span>
                      <span className="lk-open-label">Abrir</span>
                    </PortalLink>
                  )}
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">Nenhum acompanhamento nesta seleção.</p>
            )}
            <Pages
              {...slice}
              label="acompanhamentos"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {current ? (
          <SingularDetail key={current.id} p={current} />
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="volunteer_activism" size={28} />
            <p>
              Selecione um acompanhamento na fila ou registre um novo para uma
              Jornada, depois da triagem humana.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Block({
  title,
  icon,
  badge,
  tone = "",
  children,
  id,
}: {
  title: string;
  icon: string;
  badge?: ReactNode;
  tone?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <section
      className={`lr-card lg-block ${tone}`}
      aria-labelledby={id}
      data-block={id}
    >
      <div className="lg-block-head">
        <Icon name={icon} size={20} />
        <h3 id={id}>{title}</h3>
        {badge}
      </div>
      {children}
    </section>
  );
}

function SingularDetail({ p }: { p: Person }) {
  const { state } = usePortal();
  const s = state.professor.singular[p.id];
  const status = singularStatus(s);
  const level = levelInfo(str(s?.level));
  const plan = planLines(s);
  // B2.7: devolutivas de todos os pedidos vinculados ao acompanhamento
  // (identificadores das versões), cada uma com o seu próprio pedido.
  const returns = teacherReturns(state, s);
  const sent = orientationsSent(state, s);
  const changes = definitiveChanges(state, p.id);
  const na = exceptionsOf(state, p).length;
  const [historyOpen, setHistoryOpen] = useState(false);
  const shared = (
    <span className="lg-vis is-shared">
      <Icon name="visibility" size={14} /> Compartilhado com o professor
    </span>
  );
  const restricted = (
    <span className="lg-vis is-restricted">
      <Icon name="lock" size={14} /> Restrito à Coordenação
    </span>
  );
  return (
    <>
      <div className="lk-doc">
        <section className="lr-card lk-doc-head lg-head">
          <div className="lr-profile-id">
            <span className="lr-avatar lr-avatar--lg" aria-hidden>
              {initials(p.name)}
            </span>
            <div>
              <p className="lk-kicker">
                Acompanhamento pedagógico
                {s ? " · versão " + String(s.version || 1) : ""}
              </p>
              <h2 className="lr-profile-name">{p.name}</h2>
              <p className="lr-row-sub">
                Núcleo de origem: {p.nucleus} · Modalidade: {p.instrument}
              </p>
            </div>
            <p className="lk-doc-chips">
              <span className={`lr-tag tone-${tone(status)}`}>{status}</span>
            </p>
          </div>
          <dl className="lk-facts lg-facts">
            <div>
              <dt>Professor titular</dt>
              <dd>{currentTeacher(state, p)}</dd>
            </div>
            <div>
              <dt>Responsável pelo suporte</dt>
              <dd>{str(s?.responsible) || "Não definido"}</dd>
            </div>
            <div>
              <dt>Data de abertura</dt>
              <dd>{s?.since ? dateLabel(str(s.since)) : "Sem abertura"}</dd>
            </div>
            <div>
              <dt>Próxima revisão</dt>
              <dd>
                {s?.active && str(s.review)
                  ? dateLabel(str(s.review))
                  : "Sem revisão prevista"}
              </dd>
            </div>
          </dl>
          <p className="lx-meta">
            Jornada {journeyLabel(p)}. O acompanhamento pertence a esta Jornada;
            outras Jornadas da mesma pessoa têm registros próprios.
          </p>
        </section>

        {!s && (
          <p className="lr-empty">
            Nenhum acompanhamento Singular registrado nesta Jornada. Registre
            somente após leitura pedagógica e encaminhamento humano.
          </p>
        )}
        {na > 0 && (
          <p className="lr-note lg-na">
            <Icon name="rule" size={16} />
            Esta Jornada tem {na} {na === 1 ? "exceção" : "exceções"} Não
            aplicável no nivelamento (C-08). Isso não abre nem altera
            acompanhamento Singular.
          </p>
        )}

        {s && (
          <>
            <Block
              id="lg-restricted"
              title="Barreira observada e registros internos"
              icon="lock"
              badge={restricted}
              tone="is-restricted"
            >
              <div className="lg-pairs">
                <div>
                  <p className="ln-box-label">Barreira observada</p>
                  <p>{str(s.barrier) || "Não registrada nesta versão."}</p>
                </div>
                <div>
                  <p className="ln-box-label">Síntese da última decisão</p>
                  <p>{str(s.note) || "Não registrada."}</p>
                </div>
                <div>
                  <p className="ln-box-label">Decisão conjunta</p>
                  <p>{str(s.jointDecision) || "Não registrada."}</p>
                </div>
                <div>
                  <p className="ln-box-label">Comunicação à família</p>
                  <p>{str(s.familyCommunication) || "Não registrada."}</p>
                </div>
              </div>
              <p className="lx-meta">
                Linguagem descritiva e pedagógica, sem diagnóstico ou termo
                clínico. Estes registros não aparecem nas telas do professor.
              </p>
            </Block>

            <Block
              id="lg-plan"
              title="Plano de suporte e orientação ao professor"
              icon="assignment_turned_in"
              badge={shared}
            >
              <div className="lg-pairs">
                <div>
                  <p className="ln-box-label">Objetivo do suporte (foco)</p>
                  <p>{str(s.focus) || "Não registrado."}</p>
                </div>
                <div>
                  <p className="ln-box-label">Intensidade do suporte</p>
                  <p>{str(s.level) || "Não registrada."}</p>
                  {level && <p className="lx-meta">{level.description}</p>}
                </div>
                <div>
                  <p className="ln-box-label">Professor especializado</p>
                  <p>{str(s.specialist) || "Não registrado."}</p>
                </div>
              </div>
              <p className="ln-box-label">Estratégias para a aula</p>
              {plan.length ? (
                <ul className="lg-strategies">
                  {plan.map((line, i) => (
                    <li key={i}>
                      <Icon name="check_circle" size={16} />
                      {line}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="lr-empty-inline">Sem estratégias registradas.</p>
              )}
              <p className="lx-meta">
                O professor vê na P-03 o foco, a intensidade, o especialista, as
                estratégias, o responsável e a revisão; a conversa segue na
                P-06. Estratégia planejada não é estratégia aplicada.
              </p>
            </Block>

            <Block
              id="lg-application"
              title="Aplicação e retornos do professor"
              icon="co_present"
            >
              {returns.length ? (
                <ol className="lg-returns">
                  {[...returns].reverse().map((r, i) => (
                    <li key={i}>
                      <p>
                        <strong>
                          {/* B2.7 · seção 8: resposta, complemento e atualização (B2.6). */}
                          {actOf(r.support, r).act}
                          {str(r.outcome) ? " · " + str(r.outcome) : ""}
                        </strong>{" "}
                        ·{" "}
                        {str(r.author)} · {dateLabel(str(r.at))}
                        {r.support.id !== s.supportId
                          ? " · pedido vinculado anterior"
                          : ""}
                      </p>
                      <p>{str(r.text)}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="lr-empty-inline">
                  Nenhum retorno do professor sobre a aplicação ainda.{" "}
                  {sent.length}{" "}
                  {sent.length === 1
                    ? "orientação enviada"
                    : "orientações enviadas"}
                  .
                </p>
              )}
              {s.supportId && (
                <PortalLink
                  screen="C-03"
                  params={{ j: p.id, s: str(s.supportId) }}
                  className="lr-link"
                >
                  Conversa com o professor (C-03){" "}
                  <Icon name="north_east" size={16} />
                </PortalLink>
              )}
            </Block>

            <Block
              id="lg-continuity"
              title="Continuidade da Jornada"
              icon="published_with_changes"
            >
              <p>
                Professor titular atual:{" "}
                <strong>{currentTeacher(state, p)}</strong>.
                {changes.length
                  ? ` ${changes.length} ${changes.length === 1 ? "troca definitiva registrada" : "trocas definitivas registradas"} na C-14; o plano e o histórico continuam nesta Jornada, e as orientações compartilhadas seguem com o titular atual.`
                  : " Sem troca definitiva registrada."}
              </p>
              <p className="li-links">
                <PortalLink
                  screen="C-05"
                  params={{ j: p.id }}
                  className="lr-link"
                >
                  Jornada (C-05) <Icon name="north_east" size={16} />
                </PortalLink>
                <PortalLink
                  screen="C-14"
                  params={{ j: p.id }}
                  className="lr-link"
                >
                  Trocas e substituições (C-14){" "}
                  <Icon name="north_east" size={16} />
                </PortalLink>
              </p>
            </Block>

            <LevelThreeBlock p={p} />
            <CouncilBlock p={p} />
          </>
        )}
      </div>

      <aside className="lk-side" aria-label="Revisão, decisão e histórico">
        <section
          className="lr-card lk-decision lg-decision"
          id="lg-decision"
          aria-labelledby="lg-decision-title"
        >
          <div className="lr-fold-head">
            <h2 id="lg-decision-title">
              {s ? "Revisão do plano e decisão" : "Registrar acompanhamento"}
            </h2>
          </div>
          <p className="lk-note">
            A Coordenação ou a Direção podem manter, ajustar, encerrar ou
            reabrir. Nada encerra por prazo; o histórico é preservado.
          </p>
          <SingularForm personId={p.id} />
        </section>

        <section
          className={`lr-card lk-versions ${historyOpen ? "" : "is-collapsed"}`}
          aria-labelledby="lg-history-title"
        >
          <div className="lr-fold-head">
            <h2 id="lg-history-title">Histórico e versões</h2>
            <Icon name="history" size={20} className="d-only" />
            <button
              type="button"
              className="lr-fold-toggle m-only"
              aria-expanded={historyOpen}
              aria-controls="lg-history-body"
              aria-label={
                (historyOpen ? "Recolher " : "Abrir ") + "Histórico e versões"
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
            {versions(s).length}{" "}
            {versions(s).length === 1 ? "versão" : "versões"} · {status}
          </p>
          <div className="lk-versions-body" id="lg-history-body">
            {s ? (
              <ol className="ls-history lk-history">
                {versions(s).map((ver, i) => (
                  <li
                    key={i}
                    className={i === 0 ? "is-current" : ""}
                    data-version={str(ver.version)}
                  >
                    <p className="ls-history-meta">
                      <time>{dateLabel(str(ver.at) || str(ver.since))}</time>
                      <span>
                        Versão {str(ver.version)} · {decisionOf(ver)}
                      </span>
                    </p>
                    <p className="ls-history-author">
                      {str(ver.author) || "Autoria não registrada"}
                      {/* B2.7: origem só quando registrada na versão. */}
                      {singularDecisionAct(ver).origin
                        ? " · Origem: " + singularDecisionAct(ver).origin
                        : ""}{" "}
                      ·{" "}
                      {ver.active ? "Em acompanhamento" : "Encerrado"}
                      {str(ver.from) && str(ver.to)
                        ? ` (${str(ver.from)} → ${str(ver.to)})`
                        : ""}
                    </p>
                    <p className="lk-decision-line">
                      {str(ver.level) || "Intensidade não registrada"} ·{" "}
                      {str(ver.responsible)} · revisão{" "}
                      {str(ver.review)
                        ? dateLabel(str(ver.review))
                        : "não prevista"}
                    </p>
                    {/* B2.7 · natureza e competência (Governança v1.1, §14). */}
                    <p className="ls-history-nature">
                      {natureLine(singularDecisionAct(ver))}
                    </p>
                    {str(ver.note) && (
                      <p className="lk-decision-line">
                        Síntese (restrita): {str(ver.note)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="lr-empty-inline">Sem versões.</p>
            )}
          </div>
        </section>

        <section className="lr-card lg-rules">
          <p className="lk-kicker">
            <Icon name="verified" size={16} /> Regras do Núcleo
          </p>
          <ul>
            {singularLevels.map((l) => (
              <li key={l.label}>{l.label}</li>
            ))}
            <li>Sem filtros clínicos nem diagnósticos automáticos.</li>
            <li>Histórico e versões preservados.</li>
          </ul>
          <p className="lx-meta">
            <Icon name="lock" size={14} /> Os registros restritos dependem, em
            produção, de autorização no servidor.
          </p>
        </section>
      </aside>
    </>
  );
}

/**
 * VT-11 · Efeitos do Nível 3 (CT-10, CT-09): a C-11 acompanha o caso depois
 * da troca pela C-14. Só leitura; sem tela nova e sem vínculo do
 * especializado (VC-07 retirado). Depois da troca, um só titular.
 */
function LevelThreeBlock({ p }: { p: Person }) {
  const { state } = usePortal();
  const track = levelThreeTrack(state, p);
  const lessons = singularLessons(state, p.id);
  if (!track && !lessons.length) return null;
  const steps = track
    ? [
        {
          label: "Nível 3 registrado na C-11",
          detail:
            dateLabel(track.levelAt) +
            ". O registro do nível não troca o titular.",
          done: true,
        },
        {
          label: "Troca efetiva pela C-14",
          detail: track.swap
            ? `${track.swap.from} → ${track.swap.teacher}, desde ${dateLabel(track.swap.start)}.`
            : track.scheduled
              ? `Programada: ${track.scheduled.teacher} a partir de ${dateLabel(track.scheduled.start)}.`
              : "Ainda não registrada. A troca só ocorre pelo ato da Coordenação na C-14.",
          done: !!track.swap,
        },
        {
          label: "Novo titular registra na P-04",
          detail: track.newTitularRecords.length
            ? `${track.newTitularRecords.length} ${track.newTitularRecords.length === 1 ? "registro" : "registros"} com a natureza "${SINGULAR_NATURE}".`
            : "Sem registro do novo titular até agora.",
          done: track.newTitularRecords.length > 0,
        },
        {
          label: "A C-11 acompanha o caso",
          detail: track.active
            ? "Acompanhamento em andamento nesta tela."
            : "Acompanhamento encerrado; histórico preservado.",
          done: track.active,
        },
      ]
    : [];
  return (
    <Block
      id="lg-level3"
      title={
        track
          ? "Nível 3 · troca pela C-14 e acompanhamento"
          : "Registros de Atendimento Singular"
      }
      icon="swap_horiz"
    >
      {track && (
        <>
          <ol className="lg-track" aria-label="Sequência do Nível 3">
            {steps.map((st) => (
              <li key={st.label} className={st.done ? "is-done" : "is-pending"}>
                <Icon
                  name={st.done ? "check_circle" : "radio_button_unchecked"}
                  size={18}
                />
                <div>
                  <p className="lg-track-label">
                    {st.label}
                    <span className="visually-hidden">
                      {st.done ? " · concluído" : " · pendente"}
                    </span>
                  </p>
                  <p className="lx-meta">{st.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <p>
            Professor titular atual: <strong>{track.titular}</strong>.
            {track.swap
              ? " Depois da troca há um só titular; os registros do titular anterior continuam com a autoria original."
              : ""}
          </p>
        </>
      )}
      <p className="ln-box-label">
        Registros da P-04 com a natureza &quot;{SINGULAR_NATURE}&quot;
      </p>
      {lessons.length ? (
        <ol className="lg-returns">
          {lessons.map((r) => (
            <li key={r.id}>
              <p>
                <strong>
                  {SINGULAR_NATURE}
                  {r.supportLevel ? " · " + r.supportLevel : ""}
                </strong>{" "}
                · {r.author} · {dateLabel(r.date)}
                {r.presence ? " · " + r.presence : ""}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="lr-empty-inline">
          Nenhum registro com essa natureza na P-04 até agora.
        </p>
      )}
      {track && !track.swap && (
        <p className="li-links">
          <PortalLink screen="C-14" params={{ j: p.id }} className="lr-link">
            Registrar a troca na C-14 <Icon name="north_east" size={16} />
          </PortalLink>
        </p>
      )}
    </Block>
  );
}

/**
 * VT-11 · Conselho Pedagógico Singular (CT-20): abrir, contribuir, síntese,
 * encaminhamentos e encerrar. A Direção acompanha (leitura). Sem reabertura
 * na V1.0 (CT20-R). O Conselho não altera acompanhamento, Jornada nem
 * titularidade; o recorte não inclui C1 por padrão nem C2.
 */
function CouncilBlock({ p }: { p: Person }) {
  const { state } = usePortal();
  const { author, direction } = useActingAuthor();
  const origin = direction ? "direcao" : "coordenacao";
  const councils = councilsOf(state, p.id);
  return (
    <Block
      id="lg-council"
      title="Conselho Pedagógico Singular"
      icon="groups"
      badge={
        <span className="lg-vis is-shared">
          <Icon name="visibility" size={14} /> Só o recorte disponibilizado
        </span>
      }
    >
      <p className="lx-meta">
        Discussão colaborativa entre coordenadores, com autoria e histórico.
        Contribuições e encaminhamentos não são decisão oficial: a decisão
        segue pela revisão do plano nesta tela ou pela troca na C-14. Encerrar
        a discussão não encerra o acompanhamento nem altera a Jornada, o
        professor ou a titularidade.
      </p>
      {councils.length ? (
        <ol className="lg-councils">
          {councils.map((c) => (
            <CouncilItem
              key={c.id}
              c={c}
              author={author}
              origin={origin}
              direction={direction}
            />
          ))}
        </ol>
      ) : (
        <p className="lr-empty-inline">
          Nenhuma discussão no Conselho para este acompanhamento.
        </p>
      )}
      {direction ? (
        <p className="lr-note">
          <Icon name="visibility" size={16} />
          A Direção acompanha o Conselho. Abrir, contribuir e encerrar cabem à
          Coordenação.
        </p>
      ) : (
        <details className="lg-council-new">
          <summary>
            <Icon name="add_comment" size={18} />
            <strong>Abrir discussão no Conselho</strong>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          <p className="lx-meta">
            Quem abre é o coordenador responsável pela Jornada e passa a
            responder pela discussão. Disponibilize só o necessário: os
            registros internos da Coordenação e as informações restritas não
            entram no recorte.
          </p>
          <RecordForm
            id={"council-open:" + p.id}
            submit="Conferir abertura"
            reviewTitle="Conferir abertura da discussão"
            fields={[
              {
                name: "purpose",
                label: "Finalidade da discussão",
                required: true,
              },
              {
                name: "excerpt",
                label: "Recorte pedagógico disponibilizado",
                options: EXCERPT_FIELDS.map((f) => f.label),
                display: "checks",
                help: "Os campos vêm da versão vigente do acompanhamento, por referência.",
              },
            ]}
            onSave={(s, v) =>
              openCouncil(
                s,
                p.id,
                { purpose: v.purpose, excerpt: v.excerpt },
                author,
                origin,
              )
            }
          />
        </details>
      )}
      <p className="lx-meta">
        <Icon name="lock" size={14} /> Participantes sem o núcleo da Jornada
        veem só o recorte disponibilizado e as contribuições; a participação
        não dá acesso a outras telas nem registros da Jornada. Em produção, o
        servidor aplica o recorte, os participantes autorizados e os
        impedimentos.
      </p>
    </Block>
  );
}

function CouncilItem({
  c,
  author,
  origin,
  direction,
}: {
  c: Council;
  author: string;
  origin: "coordenacao" | "direcao";
  direction: boolean;
}) {
  const { state } = usePortal();
  const excerpt = councilExcerpt(state, c);
  const open = c.state === "Em discussão";
  const mine = c.contributions.filter((x) => x.author === author);
  const mineLabel = (i: number) =>
    "Contribuição " +
    (c.contributions.indexOf(mine[i]) + 1) +
    " · " +
    dateLabel(mine[i].at);
  return (
    <li className="lg-council" data-council={c.id}>
      <div className="lg-council-head">
        <span className={`lr-tag tone-${open ? "primary" : "neutral"}`}>
          {c.state}
        </span>
        <h4>{c.purpose}</h4>
      </div>
      <p className="lx-meta">
        Responsável pela discussão: {c.responsible} · aberta em{" "}
        {dateLabel(c.at)} · recorte da versão {c.singularVersion} do
        acompanhamento
      </p>
      <div className="lg-pairs">
        {excerpt.map((x) => (
          <div key={x.key}>
            <p className="ln-box-label">{x.label}</p>
            <p>{x.value || "Não registrado."}</p>
          </div>
        ))}
      </div>
      <p className="ln-box-label">Contribuições</p>
      {c.contributions.length ? (
        <ol className="ls-history lk-history">
          {c.contributions.map((x, i) => (
            <li key={x.id}>
              <p className="ls-history-meta">
                <time>{dateLabel(x.at)}</time>
                <span>
                  Contribuição {i + 1} · versão {x.version}
                </span>
              </p>
              <p className="ls-history-author">{x.author}</p>
              <p className="lk-decision-line">{x.text}</p>
              {x.version > 1 && (
                <p className="lx-meta">
                  {contributionVersions(x).length - 1}{" "}
                  {contributionVersions(x).length === 2
                    ? "versão anterior preservada"
                    : "versões anteriores preservadas"}
                  .
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="lr-empty-inline">Sem contribuições registradas.</p>
      )}
      {!open && (
        <div className="lg-council-close">
          <p className="ln-box-label">Síntese</p>
          <p>{str(c.synthesis)}</p>
          <p className="ln-box-label">Encaminhamentos</p>
          {c.referrals?.length ? (
            <ul className="lg-strategies">
              {c.referrals.map((r, i) => (
                <li key={i}>
                  <Icon name="arrow_forward" size={16} />
                  {r}
                </li>
              ))}
            </ul>
          ) : (
            <p className="lr-empty-inline">Sem encaminhamentos registrados.</p>
          )}
          <p className="lx-meta">
            Encerrada em {dateLabel(str(c.closedAt))} por {str(c.closedBy)}. O
            histórico fica disponível para consulta autorizada.
          </p>
        </div>
      )}
      {open && !direction && (
        <details className="lg-council-actions">
          <summary>
            <Icon name="forum" size={18} />
            <strong>Contribuir ou encerrar</strong>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          <RecordForm
            key={"c" + c.version}
            id={"council-contribute:" + c.id + ":" + c.version}
            submit="Conferir contribuição"
            reviewTitle="Conferir contribuição ao Conselho"
            fields={[{ name: "text", label: "Contribuição", required: true }]}
            onSave={(s, v) => contributeCouncil(s, c.id, v.text, author, origin)}
          />
          {mine.length > 0 && (
            <RecordForm
              key={"r" + c.version}
              id={"council-revise:" + c.id + ":" + c.version}
              submit="Conferir nova versão"
              reviewTitle="Conferir nova versão da contribuição"
              initial={{ which: mineLabel(mine.length - 1) }}
              fields={[
                {
                  name: "which",
                  label: "Contribuição a alterar (sua autoria)",
                  options: mine.map((_, i) => mineLabel(i)),
                },
                {
                  name: "text",
                  label: "Novo texto · a versão anterior é preservada",
                  required: true,
                },
              ]}
              onSave={(s, v) => {
                const i = mine.findIndex((_, n) => mineLabel(n) === v.which);
                if (i < 0) throw Error(COUNCIL_MSG.notAuthor);
                return reviseContribution(
                  s,
                  c.id,
                  mine[i],
                  v.text,
                  author,
                  origin,
                );
              }}
            />
          )}
          {author === c.responsible ? (
            <RecordForm
              key={"e" + c.version}
              id={"council-close:" + c.id + ":" + c.version}
              submit="Conferir encerramento"
              reviewTitle="Conferir síntese e encerramento"
              fields={[
                { name: "synthesis", label: "Síntese objetiva", required: true },
                {
                  name: "referrals",
                  label: "Encaminhamentos · um por linha",
                  help: "Encaminhamento não é decisão oficial: segue o procedimento próprio (revisão do plano na C-11 ou troca na C-14).",
                },
              ]}
              onSave={(s, v) =>
                closeCouncil(
                  s,
                  c,
                  { synthesis: v.synthesis, referrals: v.referrals },
                  author,
                  origin,
                )
              }
            />
          ) : (
            <p className="lr-note">
              <Icon name="lock" size={16} />
              {COUNCIL_MSG.notResponsible} Responsável: {c.responsible}.
            </p>
          )}
        </details>
      )}
    </li>
  );
}

/** Rótulos da C-11 para as decisões existentes (mesmos valores gravados). */
const DECISIONS: Record<string, string> = {
  "Manter acompanhamento": "Atualizar plano",
  "Ajustar plano": "Atualizar plano",
  "Encerrar acompanhamento": "Encerrar acompanhamento",
  "Reabrir acompanhamento": "Ativar acompanhamento",
  "Ativar acompanhamento": "Ativar acompanhamento",
};

/** Valores da decisão na forma da regra de emissão (DN-03). */
const emissionValues = (v: Record<string, string>) => ({
  action: DECISIONS[str(v.action)] || str(v.action),
  focus: v.focus,
  plan: v.plan,
  level: v.level,
  specialist: v.specialist,
});
const emissionOf = (
  old: Parameters<typeof singularEmission>[0],
  v: Record<string, string>,
) => singularEmission(old, emissionValues(v));

/** Formulário existente `singular:` (regras inalteradas; campos aditivos: barreira, decisão, autoria, situação anterior e posterior). */
function SingularForm({ personId }: { personId: string }) {
  const { state } = usePortal();
  const { author, direction } = useActingAuthor();
  const old = state.professor.singular[personId];
  // Histórico do pedido vinculado como exibido nesta tela (conferência, B2.1).
  const shownLength =
    openLinked(state.supports, old?.supportId)?.log.length ?? 0;
  const options = old?.active
    ? ["Manter acompanhamento", "Ajustar plano", "Encerrar acompanhamento"]
    : old
      ? ["Reabrir acompanhamento"]
      : ["Ativar acompanhamento"];
  return (
    <RecordForm
      key={JSON.stringify(old)}
      id={"singular:" + personId + ":" + (old?.version || 0)}
      submit="Conferir decisão"
      reviewTitle="Conferir decisão do acompanhamento"
      initial={{
        action: options[0],
        level: old?.level || "",
        specialist: old?.specialist || "",
        jointDecision: "",
        familyCommunication: "",
        barrier: str(old?.barrier),
        focus: old?.focus || "",
        plan: Array.isArray(old?.plan) ? old.plan.join("\n") : str(old?.plan),
        owner: old?.responsible || "Coordenação Pedagógica",
        review: old?.review || "",
      }}
      fields={[
        { name: "action", label: "Decisão", options },
        {
          name: "barrier",
          label: "Barreira observada · restrito à Coordenação",
          help: "Situação concreta observada em aula, descrita sem diagnóstico, termo clínico ou inferência pessoal.",
        },
        { name: "focus", label: "Foco do acompanhamento · compartilhado" },
        {
          name: "level",
          label: "Nível de suporte",
          options: ["", ...singularLevels.map((l) => l.label)],
          help: "Definido pela necessidade pedagógica observada, em decisão conjunta. Não é um diagnóstico.",
        },
        {
          name: "specialist",
          label: "Professor especializado do Singular",
          type: "text",
          help: "No Nível 3, a condução passa ao novo titular só pela troca na C-14: registrar o nível não troca o titular. Registre sua formação ou experiência na síntese da decisão.",
        },
        {
          name: "jointDecision",
          label: "Decisão conjunta · restrito",
          help: "Registre a participação do professor titular, do especialista e da coordenação nesta ativação ou mudança de nível.",
        },
        {
          name: "familyCommunication",
          label: "Comunicação à família · restrito",
          help: "Na ativação ou mudança de nível, registre data, responsável e síntese da comunicação. O portal não envia essa mensagem.",
        },
        { name: "plan", label: "Estratégias para a aula · compartilhado" },
        { name: "owner", label: "Responsável", type: "text" },
        { name: "review", label: "Próxima revisão", type: "date" },
        {
          name: "note",
          label: "Síntese da decisão · restrito",
          required: true,
        },
      ]}
      // B2.3 · DV-02: a finalidade é exigida só quando a decisão emite a
      // orientação (acompanhamento ativo); encerrar não emite orientação.
      // B2.3 · DN-03 (alternativa B ampliada): a finalidade só existe quando a
      // decisão emite orientação; sem emissão, a C-11 avisa de forma discreta.
      insert={{
        after: "plan",
        render: (v, set) =>
          emissionOf(old, v).emit ? (
            <PurposeChoice
              name={"purpose-c11-" + personId}
              value={v.__finalidade || ""}
              help="Vale para a orientação enviada ao professor no pedido vinculado. Os campos restritos continuam restritos."
              onChange={(x) => set({ __finalidade: x })}
            />
          ) : (DECISIONS[str(v.action)] || str(v.action)) !== ENCERRAR ? (
            <p className="op-after" role="note">
              {NO_EMISSION_NOTE}
            </p>
          ) : null,
      }}
      validate={(v) =>
        emissionOf(old, v).emit && !v.__finalidade ? PURPOSE_REQUIRED : ""
      }
      reviewExtra={(v) =>
        v.__finalidade && emissionOf(old, v).emit ? (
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
      onSave={(s, raw) => {
        const label = str(raw.action);
        const v: Record<string, string> = {
          ...raw,
          action: DECISIONS[label] || label,
        };
        assertVersion(s.professor.singular[personId], old);
        const active = v.action !== "Encerrar acompanhamento";
        if (
          label === "Manter acompanhamento" &&
          old &&
          (v.focus !== (old.focus || "") ||
            v.plan !==
              (Array.isArray(old.plan) ? old.plan.join("\n") : str(old.plan)) ||
            v.level !== (old.level || "") ||
            v.specialist !== (old.specialist || "") ||
            v.owner !== (old.responsible || ""))
        )
          throw Error(
            "Manter preserva o plano. Para mudar foco, estratégias, nível, especialista ou responsável, escolha Ajustar plano.",
          );
        if (
          active &&
          (!singularLevels.some((l) => l.label === v.level) ||
            !v.specialist?.trim())
        )
          throw Error("Informe o nível de suporte e o professor especialista.");
        if (
          active &&
          (!old?.active || old?.level !== v.level) &&
          (!v.jointDecision?.trim() || !v.familyCommunication?.trim())
        )
          throw Error(
            "Registre a decisão conjunta e a comunicação à família para ativar ou mudar o nível de suporte.",
          );
        if (
          active &&
          (!v.focus?.trim() || !v.plan?.trim() || !v.owner?.trim() || !v.review)
        )
          throw Error("Informe plano, responsável e revisão.");
        let supports = [...s.supports];
        let supportId = old?.supportId;
        // DN-03: o plano sempre ganha nova versão; a orientação só quando há emissão.
        const emission = emissionOf(old, raw);
        if (emission.emit) {
          // Ponto único de gravação (B2.1): efeitos desta tela inalterados.
          const sent = orientSingular(
            { ...s, supports },
            personId,
            {
              supportId,
              focus: v.focus,
              // Texto da orientação: síntese do que mudou e estratégias vigentes.
              plan: singularOrientationText(old, emissionValues(raw), emission),
              review: v.review,
              owner: v.owner,
              at: stamp(),
              author,
              // Origem explícita pelo contexto de atuação (A6.2).
              origin: direction ? "direcao" : "coordenacao",
              newId: uid(),
              purpose:
                raw.__finalidade === "reply" || raw.__finalidade === "info"
                  ? (raw.__finalidade as Purpose)
                  : undefined,
            },
            shownLength,
          );
          supportId = sent.supportId;
          supports = sent.state.supports;
        }
        const from = old
          ? old.active
            ? "Em acompanhamento"
            : "Encerrado"
          : "Sem acompanhamento";
        return {
          ...s,
          supports,
          professor: {
            ...s.professor,
            singular: {
              ...s.professor.singular,
              [personId]: {
                active,
                supportId,
                level: active ? v.level : old?.level,
                specialist: active ? v.specialist : old?.specialist,
                jointDecision: v.jointDecision || old?.jointDecision,
                familyCommunication:
                  v.familyCommunication || old?.familyCommunication,
                barrier: v.barrier || str(old?.barrier),
                focus: active ? v.focus : old?.focus || "",
                plan: active ? v.plan.split("\n") : old?.plan || [],
                responsible: active ? v.owner : old?.responsible || "",
                review: active ? v.review : old?.review || "",
                note: v.note,
                decision: label,
                author,
                // B2.7 · origem institucional explícita (Governança v1.1, §14).
                origin: direction ? "direcao" : "coordenacao",
                from,
                to: active ? "Em acompanhamento" : "Encerrado",
                since: old?.since || today,
                at: stamp(),
                version: Number(old?.version || 0) + 1,
                previous: old || null,
              },
            },
          },
        };
      }}
    />
  );
}
