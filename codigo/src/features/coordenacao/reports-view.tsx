"use client";
/**
 * C-07 · Revisão de Relatórios no padrão leve (10/12/2026), irmã da C-06
 * (Ciclos) e da C-05 (Alunos): painel com a logo, quatro números de relance,
 * gráficos (relatórios por etapa, revisão e entrega), busca com "Ajustes",
 * fila num cartão com a linha inteira clicável e o relatório aberto em
 * cartões coloridos pela situação. Estilos em `cr-coordenacao-relatorios.css`
 * (sobre a base `.ct-page`/`.ca-page`).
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
 * Os números e gráficos contam situações dos relatórios; não medem
 * desempenho docente.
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
import {
  FlowSteps,
  RingGauge,
  type FlowStep,
} from "@/components/organisms/charts";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Dropdown } from "@/components/molecules/dropdown";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { AdjustPills, Fold, Pages, Pill } from "./registry-ui";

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
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
// Situações com os nomes da P-R7 (reportStatus, src/domain/cycles.ts).
const needsCoordination = (s: string) =>
  s === "Em revisão" ||
  s.endsWith("retificação solicitada") ||
  s === "Em retificação · em revisão";

/** Etapa de cada situação: ordena a fila e dá cor e ícone (só aparência). */
type Stage = "review" | "returned" | "approved" | "delivered" | "draft";
const stageOf = (s: string): Stage =>
  needsCoordination(s)
    ? "review"
    : s === "Ajustes solicitados" || s.startsWith("Em retificação")
      ? "returned"
      : s.endsWith("aguarda entrega") || s.endsWith("falha na entrega")
        ? "approved"
        : s.endsWith("entregue")
          ? "delivered"
          : "draft";
const STAGE: Record<
  Stage,
  { order: number; tone: Tone; icon: string; label: string; lane: string }
> = {
  review: {
    order: 0,
    tone: "blue",
    icon: "rate_review",
    label: "Em revisão",
    lane: "Aguardando a sua revisão",
  },
  returned: {
    order: 1,
    tone: "coral",
    icon: "undo",
    label: "Ajustes",
    lane: "Ajustes com o professor",
  },
  approved: {
    order: 2,
    tone: "yellow",
    icon: "local_shipping",
    label: "Aguardam entrega",
    lane: "Aprovados, aguardando entrega",
  },
  delivered: {
    order: 3,
    tone: "green",
    icon: "task_alt",
    label: "Entregues",
    lane: "Entregues à família",
  },
  draft: {
    order: 4,
    tone: "neutral",
    icon: "edit_note",
    label: "Em elaboração",
    lane: "Em elaboração pelo professor",
  },
};
const LANES: Stage[] = ["review", "returned", "approved", "delivered", "draft"];
const lookOf = (s: string) => STAGE[stageOf(s)];
/** Cor do número de cada bloco do relatório (cores da logo, em rodízio). */
const BLOCK_TONES: Tone[] = ["blue", "coral", "yellow", "green", "blue"];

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
        lookOf(status(a)).order - lookOf(status(b)).order ||
        str(state.professor.reports[a.id]?.date).localeCompare(
          str(state.professor.reports[b.id]?.date),
        ) ||
        a.name.localeCompare(b.name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const current = selected ? personById(personId) : undefined;
  const keep = {
    ...(cycleId ? { c: cycleId } : {}),
    ...(tests ? { registros: "teste" } : {}),
  };

  // Números de relance: situação dos relatórios da base (ou do ciclo).
  const count: Record<Stage, number> = {
    review: 0,
    returned: 0,
    approved: 0,
    delivered: 0,
    draft: 0,
  };
  for (const p of base) count[stageOf(status(p))] += 1;
  const sent = base.length - count.draft;
  const approved = count.approved + count.delivered;
  const kpis = [
    {
      label: "Aguardando revisão",
      value: count.review,
      note: "Versões com a Coordenação",
      icon: "rate_review",
      tone: "blue",
    },
    {
      label: "Ajustes solicitados",
      value: count.returned,
      note: "Aguardam nova versão do professor",
      icon: "undo",
      tone: "coral",
    },
    {
      label: "Aprovados",
      value: approved,
      note: plural(
        count.delivered,
        "entregue à família",
        "entregues à família",
      ),
      icon: "task_alt",
      tone: "green",
    },
    {
      label: "Em elaboração",
      value: count.draft,
      note: "Ainda sem envio do professor",
      icon: "edit_note",
      tone: "yellow",
    },
  ];
  const flow: FlowStep[] = (
    ["draft", "review", "returned", "approved", "delivered"] as Stage[]
  ).map((k) => ({
    key: k,
    label: STAGE[k].label,
    value: count[k],
    tone: STAGE[k].tone,
    icon: STAGE[k].icon,
  }));

  return (
    <div className="lr-page lk-page lk-page--reports ct-page ca-page cr-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Revisão de Relatórios"
        lead="Revise as versões enviadas pelos professores, registre orientações por bloco e decida sobre cada versão."
      >
        <p className="dv-hero-period">
          <Icon name="description" size={16} />
          <span>
            {plural(base.length, "relatório", "relatórios")}
            {cycle ? ` no ciclo ${str(cycle.name)}` : ""} · {count.review}{" "}
            aguardando revisão
          </span>
        </p>
        {fromCycle && cycle && (
          <div className="tv-welcome-actions dv-hero-actions">
            <PortalLink
              screen="C-06"
              params={{ c: fromCycle }}
              className="tv-btn tv-btn-ghost cr-back"
            >
              <Icon name="arrow_back" size={18} />
              Voltar ao ciclo {str(cycle.name)}
            </PortalLink>
          </div>
        )}
      </ScreenHero>

      {tests && (
        <p className="lr-test-notice" role="note">
          <Icon name="science" size={18} />
          Exibindo registros de teste da demonstração e do QA. Eles não são
          matrículas reais.
        </p>
      )}

      {current ? (
        // Modo de leitura: o relatório ocupa a tela, com a fila a um clique.
        <ReportDetail
          key={current.id}
          p={current}
          cycleId={cycleId}
          keep={keep}
          prev={rows[rows.findIndex((x) => x.id === current.id) - 1]}
          next={
            rows.some((x) => x.id === current.id)
              ? rows[rows.findIndex((x) => x.id === current.id) + 1]
              : undefined
          }
        />
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis cr-kpis"
            aria-label="Resumo dos relatórios"
          >
            {kpis.map((k) => (
              <div key={k.label} className={`dv-kpi tone-${k.tone}`}>
                <span className="dv-kpi-icon" aria-hidden>
                  <Icon name={k.icon} size={22} />
                </span>
                <span className="dv-kpi-value">{k.value}</span>
                <span className="dv-kpi-label">{k.label}</span>
                <span className="dv-kpi-note">{k.note}</span>
              </div>
            ))}
          </section>

          {base.length > 0 && (
            <section className="dv-section" aria-labelledby="cr-charts">
              <SectionHead
                id="cr-charts"
                icon="insights"
                tone="blue"
                title="Como estão os relatórios"
              />
              <div className="ch-panels cr-panels">
                <ChartCard
                  id="cr-ch-flow"
                  tone="blue"
                  title="Relatórios por etapa"
                  sub={plural(base.length, "relatório", "relatórios")}
                >
                  <FlowSteps
                    caption="Relatórios por etapa da revisão"
                    steps={flow}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="cr-ch-rings"
                  tone="green"
                  title="Revisão e entrega"
                  sub="A partir dos registros de cada relatório"
                >
                  <div className="ca-rings">
                    <RingGauge
                      value={approved}
                      total={sent}
                      label="Aprovados"
                      sub="dos enviados"
                      tone="green"
                      detail={plural(
                        sent - approved,
                        "ainda em revisão ou ajuste",
                        "ainda em revisão ou ajuste",
                      )}
                    />
                    <RingGauge
                      value={count.delivered}
                      total={approved}
                      label="Entregues"
                      sub="dos aprovados"
                      tone="yellow"
                      detail={plural(
                        count.approved,
                        "aguarda entrega",
                        "aguardam entrega",
                      )}
                    />
                  </div>
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section cr-queue"
            aria-labelledby="cr-queue-title"
          >
            <SectionHead
              id="cr-queue-title"
              icon="inbox"
              tone="coral"
              title="Fila de revisão"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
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
              <AdjustPills id="lkr-adjust">
                <Dropdown
                  label="Situação do relatório"
                  icon="flag"
                  value={v.tab}
                  options={STATUS_TABS.map(([key, label]) => ({
                    value: key,
                    label,
                    count: filtered.filter((p) => statusMatches(status(p), key))
                      .length,
                  }))}
                  onChange={(x) => set({ tab: x })}
                />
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
                <Pill
                  label="Modalidade"
                  value={v.instrument}
                  options={[
                    "Todas",
                    ...uniq(base.map((p) => p.instrument)).sort(),
                  ]}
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
              </AdjustPills>
            </div>

            {/* Raias por etapa: a fila já vem ordenada pela etapa. */}
            {LANES.map((stage) => {
              const lane = slice.rows.filter(
                (p) => stageOf(status(p)) === stage,
              );
              if (!lane.length) return null;
              const look = STAGE[stage];
              return (
                <section
                  key={stage}
                  className={`cr-lane tone-${look.tone}`}
                  aria-labelledby={"cr-lane-" + stage}
                  data-stage={stage}
                >
                  <h3 className="cr-lane-head" id={"cr-lane-" + stage}>
                    <span className="cr-lane-icon" aria-hidden>
                      <Icon name={look.icon} size={18} />
                    </span>
                    {look.lane}
                    <span className="cr-lane-count">{lane.length}</span>
                  </h3>
                  <div className="cr-cards">
                    {lane.map((p) => {
                      const r = state.professor.reports[p.id];
                      const s = status(p);
                      return (
                        <article
                          key={p.id}
                          className={`lr-row lk-queue-row cr-card tone-${look.tone}`}
                          data-journey={p.id}
                        >
                          <div className="cr-card-top">
                            <span className="cr-avatar" aria-hidden>
                              {initials(p.name)}
                            </span>
                            <div className="cr-card-id">
                              <h4>{p.name}</h4>
                              <p>
                                <Icon name="music_note" size={14} />
                                {p.instrument} · {p.nucleus}
                              </p>
                            </div>
                          </div>
                          <p className="cr-card-teacher">
                            <Icon name="person" size={14} />
                            <span>{teacherOf(state, p)}</span>
                          </p>
                          <p className="cr-card-foot">
                            <span className={`cr-status tone-${look.tone}`}>
                              <Icon name={look.icon} size={14} />
                              <span>{s}</span>
                            </span>
                            {r && (
                              <span className="cr-card-meta">
                                v{str(r.version)}
                                {str(r.date)
                                  ? " · " + dateLabel(str(r.date))
                                  : ""}
                              </span>
                            )}
                          </p>
                          <PortalLink
                            screen="C-07"
                            params={{ j: p.id, ...keep }}
                            className="cr-card-link"
                          >
                            <span className="visually-hidden">
                              Abrir relatório de {p.name}
                            </span>
                            <span className="cr-card-cta" aria-hidden>
                              {stage === "review" ? "Revisar" : "Abrir"}
                            </span>
                            <Icon name="arrow_forward" size={18} />
                          </PortalLink>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            {!slice.total && (
              <p className="cr-none">
                <Icon name="search_off" size={20} />
                Nenhum relatório nesta seleção.
              </p>
            )}
            <Pages
              {...slice}
              label="relatórios"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>
        </>
      )}
    </div>
  );
}

function ReportDetail({
  p,
  cycleId,
  keep,
  prev,
  next,
}: {
  p: Person;
  cycleId: string;
  keep: Record<string, string>;
  prev?: Person;
  next?: Person;
}) {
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
    .filter((d) => ["Aprovado", "Retificação aprovada"].includes(str(d.action)))
    .at(-1);
  const cycles = reportCyclesOf(state, p.id);
  const cycle = cycles.find((c) => str(c.id) === cycleId) || cycles.at(-1);
  const st = str(old?.state);
  const status = reportStatus(old);
  const look = lookOf(
    rectifying && reviewingRectification
      ? "Em retificação · em revisão"
      : status,
  );
  const versions = old ? reportVersions(old) : [];
  // Bloco com orientação: o devolvido na versão atual ou, na revisão de uma
  // nova versão, o bloco devolvido na versão anterior (contexto do ajuste).
  const underReview = st === "Em análise" || reviewingRectification;
  const priorGuidance =
    underReview && !!lastReturn && Number(lastReturn.version) < currentVersion;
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
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  const quick: { label: string; value: string; icon: string; tone: Tone }[] = [
    {
      label: "Ciclo",
      value: cycle ? str(cycle.name) : "Sem ciclo vinculado",
      icon: "autorenew",
      tone: "blue",
    },
    {
      label: "Recebida em",
      value: old ? dateLabel(str(old.date)) : "Não enviada",
      icon: "inbox",
      tone: "green",
    },
    {
      label: "Última devolução",
      value: lastReturn ? dateLabel(str(lastReturn.at)) : "Nenhuma",
      icon: "undo",
      tone: lastReturn ? "coral" : "green",
    },
    {
      label: "Versões",
      value: old
        ? `${plural(versions.length, "versão", "versões")} · atual ${currentVersion}`
        : "Nenhuma",
      icon: "history",
      tone: "yellow",
    },
  ];
  return (
    <div className="cr-reader" aria-label={"Relatório aberto: " + p.name}>
      <nav className="cr-reader-nav" aria-label="Navegação entre relatórios">
        <PortalLink screen="C-07" params={keep} className="cr-nav-back">
          <Icon name="arrow_back" size={18} />
          Voltar à fila
        </PortalLink>
        <span className="cr-nav-steps">
          {prev && (
            <PortalLink
              screen="C-07"
              params={{ j: prev.id, ...keep }}
              className="cr-nav-step"
              title={"Relatório anterior: " + prev.name}
            >
              <Icon name="chevron_left" size={20} />
              <span className="cr-nav-text">Anterior</span>
            </PortalLink>
          )}
          {next && (
            <PortalLink
              screen="C-07"
              params={{ j: next.id, ...keep }}
              className="cr-nav-step"
              title={"Próximo relatório: " + next.name}
            >
              <span className="cr-nav-text">Próximo</span>
              <Icon name="chevron_right" size={20} />
            </PortalLink>
          )}
        </span>
      </nav>
      <section className={`lr-card ca-sheet cr-sheet tone-${look.tone}`}>
        <div className="ca-sheet-head">
          <span
            className={`lr-avatar lr-avatar--lg ca-sheet-avatar cr-avatar tone-${look.tone}`}
            aria-hidden
          >
            {initials(p.name)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">
              {p.instrument} · {p.nucleus}
            </p>
            <h2 className="lr-profile-name">{p.name}</h2>
            <p className="ca-sheet-sub">
              Professor autor: {str(old?.author) || "Autoria não informada"}
            </p>
            <p className="ca-row-chips">
              <span className={`cr-status cr-status--chip tone-${look.tone}`}>
                <Icon name={look.icon} size={14} />
                <span>{status}</span>
              </span>
              {old && (
                <span className="ca-chip cr-chip-version">
                  Versão {currentVersion}
                </span>
              )}
            </p>
          </div>
        </div>
        <dl className="ca-quick cr-quick">
          {quick.map((k) => (
            <div key={k.label} className={`tone-${k.tone}`}>
              <span className="ca-quick-icon" aria-hidden>
                <Icon name={k.icon} size={18} />
              </span>
              <dt>{k.label}</dt>
              <dd>{k.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="cr-reader-grid">
        <div className="cr-reader-main">
          <p className="cr-note">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="menu_book" size={18} />
            </span>
            <span>
              <strong>Texto autoral do professor</strong>
              Registrado na P-09. A Coordenação não altera o texto: registra a
              orientação no bloco e decide sobre a versão.
            </span>
          </p>

          {!old ? (
            <div className="lr-card cr-empty">
              <span className="cr-placeholder-icon" aria-hidden>
                <Icon name="edit_note" size={26} />
              </span>
              <h3>Relatório em elaboração</h3>
              <p>Nenhum relatório encaminhado pelo professor até agora.</p>
            </div>
          ) : (
            <section className="cr-blocks" aria-labelledby="cr-blocks-title">
              <div className="cr-blocks-head">
                <h2 id="cr-blocks-title">Relatório do professor</h2>
                <small>
                  {labels.length} blocos institucionais · versão{" "}
                  {currentVersion}
                </small>
              </div>
              {labels.map((label, i) => {
                const returned = returnedBlock === label;
                return (
                  <section
                    key={label}
                    className={`lr-card lk-block cr-block tone-${BLOCK_TONES[i % BLOCK_TONES.length]} ${returned ? "is-returned" : ""}`}
                    aria-labelledby={"lk-block-" + i}
                    id={"cr-block-" + (i + 1)}
                    data-block={i + 1}
                  >
                    <div className="cr-block-head">
                      <span className="cr-num" aria-hidden>
                        {i + 1}
                      </span>
                      <h3 id={"lk-block-" + i}>{label}</h3>
                      {returned && (
                        <span className="cr-status cr-status--chip tone-coral">
                          <Icon name="undo" size={14} />
                          <span>
                            {priorGuidance
                              ? "Orientação da versão anterior"
                              : "Ajuste solicitado"}
                          </span>
                        </span>
                      )}
                    </div>
                    <p
                      className={`cr-block-text preserve-lines ${values[i] ? "" : "is-empty"}`}
                    >
                      {values[i] || "Não preenchido nesta versão."}
                    </p>
                    {returned && lastReturn && (
                      <div className="cr-guidance" role="note">
                        <p className="cr-guidance-head">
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
                        className="cr-block-action"
                        onClick={() => pickBlock(label)}
                      >
                        <Icon name="undo" size={16} />
                        Devolver este bloco para ajuste
                      </button>
                    )}
                  </section>
                );
              })}
            </section>
          )}
        </div>
        <aside
          className="cr-reader-side"
          aria-label="Decisão, entrega e versões"
        >
          <section
            className="lr-card cr-decision"
            id="lk-decision"
            aria-labelledby="lk-decision-title"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon tone-blue" aria-hidden>
                <Icon name="gavel" size={20} />
              </span>
              <h2 id="lk-decision-title">Decisão pedagógica</h2>
              {old && (
                <span className="ca-chip cr-chip-version">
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
                <div className="rt-request-box cr-request">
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
              <p className={`cr-decision-state tone-${look.tone}`}>
                <Icon name={look.icon} size={20} />
                <span>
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
                </span>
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

          {old && (
            <section
              className="lr-card cr-delivery"
              aria-labelledby="cr-delivery-title"
            >
              <div className="cr-card-head">
                <span className="cr-card-icon tone-yellow" aria-hidden>
                  <Icon name="local_shipping" size={20} />
                </span>
                <h2 id="cr-delivery-title">Entrega à família</h2>
              </div>
              <ReportDelivery personId={p.id} coordination />
              {!isFrozenReport(old) && (
                <p className="lr-note">
                  <Icon name="info" size={16} />
                  Entrega disponível após a aprovação da versão, pelo perfil
                  autorizado.
                </p>
              )}
            </section>
          )}

          <Fold
            id="lk-versions-title"
            title="Histórico de versões"
            icon="history"
            tone="green"
            count={versions.length}
          >
            {old ? (
              <ol className="ls-history lk-history">
                {versions.map((r: RecordData, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <p className="ls-history-meta">
                      <time>Versão {str(r.version)}</time>
                      <span>{i === 0 ? status : reportStateLabel(r)}</span>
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
          </Fold>

          <PortalLink
            screen="C-05"
            params={{ j: p.id }}
            className="lr-card cr-support"
          >
            <span className="cr-card-icon tone-green" aria-hidden>
              <Icon name="folder_open" size={20} />
            </span>
            <span>
              <strong>Dados de apoio</strong>
              Momento Atual e registros da Jornada de {p.name}
            </span>
            <Icon name="north_east" size={18} />
          </PortalLink>
        </aside>
      </div>
    </div>
  );
}
