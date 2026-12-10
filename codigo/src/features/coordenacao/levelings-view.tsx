"use client";
/**
 * C-08 · Acompanhamento de Nivelamentos no padrão leve (10/12/2026). Acompanha,
 * confere e valida as leituras feitas pelos professores. Layout próprio: duas
 * trilhas (Instrumental e MISA) em cartões, números de relance, gráficos, fila
 * em tabela com a leitura de cada dimensão em barras e, ao abrir uma Jornada,
 * o modo de leitura com as duas dimensões lado a lado e a faixa de decisão
 * (validação, orientação e versões). Estilos em `nv-coordenacao-nivelamentos.css`.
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
import { type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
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
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { DonutChart, RingGauge } from "@/components/organisms/charts";
import { AdjustPills, Fold, Pages, Pill } from "./registry-ui";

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
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
/** Cor e ícone de cada situação (só aparência). */
const LOOK: Record<string, { tone: Tone; icon: string }> = {
  "Aguardando validação": { tone: "blue", icon: "pending_actions" },
  "Aguardando validação da exceção": { tone: "blue", icon: "pending_actions" },
  "Devolvido para revisão": { tone: "coral", icon: "undo" },
  "Devolvido para ajuste": { tone: "coral", icon: "undo" },
  "Aguardando envio do professor": { tone: "yellow", icon: "hourglass_top" },
  Validado: { tone: "green", icon: "task_alt" },
  "Revisão vencida": { tone: "coral", icon: "event_busy" },
  "Leitura registrada fora de ciclo": { tone: "yellow", icon: "event_note" },
  "Evolução individual": { tone: "green", icon: "child_care" },
};
const lookOf = (s: string) =>
  LOOK[s] || { tone: "neutral" as Tone, icon: "radio_button_unchecked" };
const tone = (s: string) => lookOf(s).tone;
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
/** Etapas do fluxo da leitura instrumental (gráfico). */
const FLOW: [LevelingStatus, string, string][] = [
  ["Sem leitura registrada", "Sem leitura", "O professor ainda não registrou"],
  [
    "Aguardando envio do professor",
    "Aguardando envio",
    "Tarefa aberta em um ciclo",
  ],
  ["Aguardando validação", "Aguardando validação", "Com a Coordenação"],
  ["Devolvido para revisão", "Devolvidas", "Aguardam nova versão"],
  ["Validado", "Validadas", "Leitura conferida no ciclo"],
];
const GROUP_TONES: Tone[] = ["blue", "coral", "yellow", "green"];

export function LevelingsView({
  personId,
  selected,
}: {
  personId: string;
  selected: boolean;
}) {
  const { state } = usePortal();
  const q = useSearchParams();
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
  const observations = (p: Person) =>
    list(approved(state).evolution).filter((r) => r.person === p.id).length;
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
  const count = (s: LevelingStatus) =>
    base.filter((p) => status(p) === s).length;
  const keep = {
    ...(cycleId ? { c: cycleId } : {}),
    ...(tests ? { registros: "teste" } : {}),
  };
  const pickTrack = (key: "Instrumental" | "MISA") =>
    set({ tab: key, nucleus: "Todos", situation: "Todas" });

  const withObs = misa.filter((p) => observations(p) > 0).length;
  const pendingExceptions = base.reduce(
    (n, p) =>
      n + exceptionsOf(state, p).filter((e) => e.status !== "Validado").length,
    0,
  );
  const kpis = misaTab
    ? [
        {
          label: "Jornadas MISA",
          value: misa.length,
          note: "IM1, IM2 e IM3",
          icon: "child_care",
          tone: "blue",
        },
        {
          label: "Com observação",
          value: withObs,
          note: "Evolução individual registrada",
          icon: "visibility",
          tone: "green",
        },
        {
          label: "Sem observação",
          value: misa.length - withObs,
          note: "Ainda sem registro na P-16",
          icon: "hourglass_top",
          tone: "yellow",
        },
        {
          label: "Observações",
          value: misa.reduce((n, p) => n + observations(p), 0),
          note: "Registros aprovados",
          icon: "edit_note",
          tone: "coral",
        },
      ]
    : [
        {
          label: "Aguardando validação",
          value: count("Aguardando validação"),
          note: "Leituras com a Coordenação",
          icon: "pending_actions",
          tone: "blue",
        },
        {
          label: "Devolvidas",
          value: count("Devolvido para revisão"),
          note: "Aguardam nova versão do professor",
          icon: "undo",
          tone: "coral",
        },
        {
          label: "Validadas",
          value: count("Validado"),
          note: cycle ? "Neste ciclo" : "Em ciclos de nivelamento",
          icon: "task_alt",
          tone: "green",
        },
        {
          label: "Exceções a validar",
          value: pendingExceptions,
          note: "Critérios Não aplicável",
          icon: "rule",
          tone: "yellow",
        },
      ];
  const flow: StageDatum[] = FLOW.map(([s, label, hint]) => ({
    key: s,
    label,
    hint,
    value: count(s),
    tone: s === "Sem leitura registrada" ? "neutral" : lookOf(s).tone,
    icon: lookOf(s).icon,
  }));
  const groups = uniq(base.map(groupOf)).sort();
  const byGroup = groups.map((g, i) => ({
    key: g,
    label: g,
    value: base.filter((p) => groupOf(p) === g).length,
    tone: GROUP_TONES[i % GROUP_TONES.length],
  }));
  const tracks = [
    {
      key: "Instrumental" as const,
      label: "Nivelamento Instrumental",
      sub: "Base e Formação · duas dimensões por conteúdo",
      icon: "piano",
      n: instrumental.length,
      tone: "blue",
    },
    {
      key: "MISA" as const,
      label: "Evolução da Criança · MISA",
      sub: "IM1, IM2 e IM3 · sem níveis instrumentais",
      icon: "child_care",
      n: misa.length,
      tone: "yellow",
    },
  ];

  return (
    <div className="lr-page lk-page ln-page ct-page ca-page cr-page nv-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Acompanhamento de Nivelamentos"
        lead="Confira leituras pedagógicas, evidências e exceções antes de validar ou devolver."
      >
        <p className="dv-hero-period">
          <Icon name="calendar_today" size={16} />
          <span>
            {cycle
              ? "Ciclo: " + cycleName(cycle)
              : misaTab
                ? "Evolução da criança · sem ciclo de nivelamento"
                : "Todos os ciclos de nivelamento"}
          </span>
        </p>
        {fromCycle && cycle && (
          <div className="tv-welcome-actions dv-hero-actions">
            <PortalLink
              screen="C-06"
              params={{ c: fromCycle }}
              className="tv-btn tv-btn-ghost nv-back"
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

      {/* Trilhas só na fila: a Jornada aberta já define a estrutura. */}
      {!current && (
        <div
          className="nv-tracks"
          role="group"
          aria-label="Estrutura pedagógica"
        >
          {tracks.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`nv-track tone-${t.tone}`}
              aria-pressed={tab === t.key}
              onClick={() => pickTrack(t.key)}
            >
              <span className="nv-track-icon" aria-hidden>
                <Icon name={t.icon} size={24} />
              </span>
              <span className="nv-track-text">
                <strong>{t.label}</strong>
                <small>{t.sub}</small>
              </span>
              <span className="nv-track-count">
                {plural(t.n, "Jornada", "Jornadas")}
              </span>
              {tab === t.key && (
                <span className="nv-track-check" aria-hidden>
                  <Icon name="check" size={16} />
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {current ? (
        isMisa(current) ? (
          <MisaDetail
            key={current.id}
            p={current}
            nav={<ReaderNav p={current} rows={rows} keep={keep} />}
          />
        ) : (
          <LevelingDetail
            key={current.id}
            p={current}
            cycleId={cycleId}
            nav={<ReaderNav p={current} rows={rows} keep={keep} />}
          />
        )
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis nv-kpis"
            aria-label={misaTab ? "Resumo MISA" : "Situação dos nivelamentos"}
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
            <section className="dv-section" aria-labelledby="nv-charts">
              <SectionHead
                id="nv-charts"
                icon="insights"
                tone="blue"
                title={
                  misaTab
                    ? "Como está a Evolução da Criança"
                    : "Como estão as leituras"
                }
              />
              <div className="ch-panels nv-panels">
                {misaTab ? (
                  <ChartCard
                    id="nv-ch-obs"
                    tone="green"
                    title="Observações registradas"
                    sub="Jornadas com evolução individual"
                  >
                    <div className="ca-rings">
                      <RingGauge
                        value={withObs}
                        total={misa.length}
                        label="Com observação"
                        sub="das Jornadas MISA"
                        tone="green"
                        detail={plural(
                          misa.length - withObs,
                          "sem observação",
                          "sem observação",
                        )}
                      />
                    </div>
                  </ChartCard>
                ) : (
                  <ChartCard
                    id="nv-ch-flow"
                    tone="blue"
                    title="Leituras por etapa"
                    sub={plural(base.length, "Jornada", "Jornadas")}
                  >
                    <StageBars
                      caption="Leituras de nivelamento por etapa"
                      data={flow}
                    />
                  </ChartCard>
                )}
                <ChartCard
                  id="nv-ch-group"
                  tone="yellow"
                  title={misaTab ? "Jornadas por etapa" : "Jornadas por núcleo"}
                  sub={plural(base.length, "Jornada", "Jornadas")}
                >
                  <DonutChart
                    caption={
                      misaTab ? "Jornadas por etapa" : "Jornadas por núcleo"
                    }
                    data={byGroup}
                    centerLabel="Jornadas"
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section nv-queue"
            aria-labelledby="ln-queue-title"
          >
            <SectionHead
              id="ln-queue-title"
              icon={misaTab ? "child_care" : "fact_check"}
              tone="coral"
              title={misaTab ? "Jornadas MISA" : "Fila de conferência"}
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host nv-toolbar"
              role="search"
              aria-label="Filtros de nivelamento"
            >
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
              <AdjustPills id="ln-adjust">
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
                  options={[
                    "Todas",
                    ...uniq(base.map((p) => p.instrument)).sort(),
                  ]}
                  onChange={(x) => set({ instrument: x })}
                />
                <Pill
                  label={misaTab ? "Etapa" : "Núcleo"}
                  value={v.nucleus}
                  options={["Todos", ...groups]}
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
              </AdjustPills>
            </div>
            {misaTab && (
              <p className="nv-hint">
                <Icon name="info" size={16} />A Iniciação Musical usa a Evolução
                da criança (MISA): sem níveis instrumentais e fora dos ciclos de
                nivelamento.
              </p>
            )}

            <div className={`nv-table ${misaTab ? "is-misa" : ""}`}>
              <div className="nv-thead" aria-hidden>
                <span>Aluno</span>
                <span>Professor</span>
                <span>{misaTab ? "Observações" : "Leitura por dimensão"}</span>
                <span>Situação</span>
                <span />
              </div>
              {slice.rows.map((p) => {
                const s = status(p);
                const look = lookOf(s);
                const map = state.maps[p.id];
                const na = exceptionsOf(state, p).length;
                const obs = misaTab ? observations(p) : 0;
                return (
                  <article
                    key={p.id}
                    className={`lr-row lk-queue-row ln-queue-row nv-row tone-${look.tone}`}
                    data-journey={p.id}
                  >
                    <div className="nv-cell nv-who">
                      <span className="nv-avatar" aria-hidden>
                        {initials(p.name)}
                      </span>
                      <span className="nv-who-text">
                        <strong>{p.name}</strong>
                        <small>
                          {p.instrument} · {misaTab ? stageOf(p) : p.nucleus}
                        </small>
                      </span>
                    </div>
                    <p className="nv-cell nv-teacher">
                      <Icon name="person" size={14} />
                      <span>{teacherOf(state, p)}</span>
                    </p>
                    <div className="nv-cell nv-reading">
                      {misaTab ? (
                        <span className="nv-obs">
                          <Icon name="edit_note" size={16} />
                          {obs
                            ? plural(obs, "observação", "observações")
                            : "Nenhuma observação"}
                        </span>
                      ) : (
                        <>
                          {DIMENSIONS.map((d) => {
                            const r = dimensionReading(state, p, d.axis);
                            const pct = r.total
                              ? Math.round((r.read / r.total) * 100)
                              : 0;
                            return (
                              <span key={d.axis} className="nv-meter">
                                <span className="nv-meter-label">
                                  {d.axis === 1 ? "Musical" : "Técnico"}
                                </span>
                                <span className="nv-meter-track" aria-hidden>
                                  <span
                                    className={`is-${d.axis}`}
                                    style={{ width: pct + "%" }}
                                  />
                                </span>
                                <span className="nv-meter-value">
                                  {r.read}/{r.total}
                                </span>
                              </span>
                            );
                          })}
                          {na > 0 && (
                            <span className="ln-na-count nv-na">
                              <Icon name="rule" size={14} />
                              {na} Não aplicável
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <div className="nv-cell nv-state">
                      <span className={`nv-pill tone-${look.tone}`}>
                        <Icon name={look.icon} size={14} />
                        <span>{s}</span>
                      </span>
                      {map && !misaTab && (
                        <small>
                          v{str(map.version)}
                          {str(map.date)
                            ? " · " + dateLabel(str(map.date))
                            : ""}
                        </small>
                      )}
                    </div>
                    <PortalLink
                      screen="C-08"
                      params={{ j: p.id, ...keep }}
                      className="nv-open"
                    >
                      <span className="visually-hidden">
                        Abrir nivelamento de {p.name}
                      </span>
                      <span className="nv-open-text" aria-hidden>
                        {s === "Aguardando validação" ? "Conferir" : "Abrir"}
                      </span>
                      <Icon name="arrow_forward" size={18} />
                    </PortalLink>
                  </article>
                );
              })}
              {!slice.total && (
                <p className="nv-none">
                  <Icon name="search_off" size={20} />
                  Nenhuma Jornada nesta seleção.
                </p>
              )}
            </div>
            <Pages
              {...slice}
              label="jornadas"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>
        </>
      )}
    </div>
  );
}

type StageDatum = {
  key: string;
  label: string;
  hint: string;
  value: number;
  tone: Tone;
  icon: string;
};
/**
 * Etapas da leitura em ordem, uma por linha: ícone na cor da etapa, nome,
 * número e barra proporcional à maior etapa. A lista é o próprio texto
 * acessível (sem tabela escondida).
 */
function StageBars({ caption, data }: { caption: string; data: StageDatum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ol className="nv-stages" aria-label={caption}>
      {data.map((d, i) => (
        <li
          key={d.key}
          className={`nv-stage tone-${d.tone} ${d.value ? "" : "is-empty"}`}
          style={{ ["--f" as string]: d.value / max, ["--i" as string]: i }}
        >
          <span className="nv-stage-icon" aria-hidden>
            <Icon name={d.icon} size={18} />
          </span>
          <span className="nv-stage-text">
            <strong>{d.label}</strong>
            <small>{d.hint}</small>
          </span>
          <span className="nv-stage-value">{d.value}</span>
          <span className="nv-stage-track" aria-hidden>
            <span />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Voltar à fila e ir à Jornada anterior ou seguinte da mesma seleção. */
function ReaderNav({
  p,
  rows,
  keep,
}: {
  p: Person;
  rows: Person[];
  keep: Record<string, string>;
}) {
  const i = rows.findIndex((x) => x.id === p.id);
  const prev = i > 0 ? rows[i - 1] : undefined;
  const next = i >= 0 ? rows[i + 1] : undefined;
  return (
    <nav className="cr-reader-nav nv-nav" aria-label="Navegação entre Jornadas">
      <PortalLink screen="C-08" params={keep} className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar à fila
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-08"
            params={{ j: prev.id, ...keep }}
            className="cr-nav-step"
            title={"Jornada anterior: " + prev.name}
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-08"
            params={{ j: next.id, ...keep }}
            className="cr-nav-step"
            title={"Próxima Jornada: " + next.name}
          >
            <span className="cr-nav-text">Próxima</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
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
  facts: { label: string; value: ReactNode; icon: string; tone: Tone }[];
  author: string;
  /** Substitui a linha de autoria quando o conjunto não tem um autor único (MISA). */
  authorLine?: ReactNode;
}) {
  const look = lookOf(status);
  return (
    <section className={`lr-card ca-sheet nv-sheet tone-${look.tone}`}>
      <div className="ca-sheet-head">
        <span
          className="lr-avatar lr-avatar--lg ca-sheet-avatar nv-sheet-avatar"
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
            {authorLine ?? (
              <>Docente autor: {author || "Autoria não informada"}</>
            )}
          </p>
          <p className="ca-row-chips">
            <span className={`nv-pill tone-${look.tone}`}>
              <Icon name={look.icon} size={14} />
              <span>{status}</span>
            </span>
            {!!version && (
              <span className="ca-chip cr-chip-version">Versão {version}</span>
            )}
          </p>
        </div>
      </div>
      <dl className="ca-quick cr-quick">
        {facts.map((k) => (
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

function LevelingDetail({
  p,
  cycleId,
  nav,
}: {
  p: Person;
  cycleId: string;
  nav: ReactNode;
}) {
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
  const facts: { label: string; value: ReactNode; icon: string; tone: Tone }[] =
    [
      {
        label: "Ciclo",
        value: cycle ? str(cycle.name) : "Sem ciclo de nivelamento vinculado",
        icon: "autorenew",
        tone: "blue",
      },
      {
        label: "Registrada em",
        value: map ? dateLabel(str(map.date)) : "Não registrada",
        icon: "event",
        tone: "green",
      },
      {
        label: "Professor responsável",
        value: teacherOf(state, p),
        icon: "person",
        tone: "yellow",
      },
      {
        label: "Estrutura",
        value: structureOf(p),
        icon: "account_tree",
        tone: "coral",
      },
    ];
  return (
    <div
      className="cr-reader nv-reader"
      aria-label={"Nivelamento de " + p.name}
    >
      {nav}
      <DetailHead
        p={p}
        status={status}
        version={version}
        facts={facts}
        author={str(map?.author)}
      />
      <p className="cr-note">
        <span className="cr-note-icon" aria-hidden>
          <Icon name="shield" size={18} />
        </span>
        <span>
          <strong>Autoria preservada</strong>A validação da Coordenação não
          altera o registro original do professor, feito na P-08. Cada conteúdo
          tem sua própria leitura, em duas dimensões; os níveis organizam as
          referências da matriz e não existe nível geral do aluno.
        </span>
      </p>

      {!map?.contents ? (
        <section className="lr-card nv-empty" aria-labelledby="nv-empty-title">
          <span className="cr-placeholder-icon" aria-hidden>
            <Icon name="edit_note" size={26} />
          </span>
          <h3 id="nv-empty-title">Nenhuma leitura registrada</h3>
          <p>
            O professor ainda não registrou leitura de nivelamento nesta
            Jornada.
          </p>
          <div className="nv-matrix">
            <p className="nv-matrix-title">Matriz de referência</p>
            <ol>
              {dimensionReading(state, p, 1).levels.map((l) => (
                <li key={l.level}>
                  <span className="nv-level-num" aria-hidden>
                    {l.level + 1}
                  </span>
                  <span>
                    <span className="visually-hidden">
                      Nível {l.level + 1} ·{" "}
                    </span>
                    {l.title}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : (
        <div className="nv-dims">
          {DIMENSIONS.map((d, i) => (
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
        </div>
      )}
      {guidance && str(guidance.dimension) === "Exceção Não aplicável" && (
        <GuidanceBox g={guidance} prior={prior} />
      )}
      {guidance && !str(guidance.dimension) && (
        <GuidanceBox g={guidance} prior={prior} />
      )}

      <section
        className="nv-decide"
        aria-label="Validação, orientação e versões"
      >
        <section
          className="lr-card nv-card nv-validation tone-blue"
          id="ln-validation"
          aria-labelledby="ln-validation-title"
        >
          <div className="cr-card-head">
            <span className="cr-card-icon" aria-hidden>
              <Icon name="verified" size={20} />
            </span>
            <h2 id="ln-validation-title">Validação pedagógica</h2>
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
            <p className={`cr-decision-state tone-${tone(status)}`}>
              <Icon name={lookOf(status).icon} size={20} />
              <span>
                {!task
                  ? map?.contents
                    ? "Esta leitura não está em um ciclo de nivelamento. A validação acontece pela tarefa de um ciclo de Nivelamento aberto na C-06; as exceções podem ser validadas acima."
                    : "Aguardando o primeiro registro do professor."
                  : status === "Aguardando envio do professor"
                    ? "Aguardando o envio do professor neste ciclo."
                    : status === "Devolvido para revisão"
                      ? `Devolvida em ${dateLabel(str(review.at))}${str(review.author) ? " por " + str(review.author) : ""}${str(review.dimension) ? " (" + str(review.dimension) + ")" : ""}. Aguardando nova versão do professor.`
                      : status === "Validado"
                        ? `Versão ${str(review.version)} validada em ${dateLabel(str(review.at))}${str(review.author) ? " por " + str(review.author) : ""}. Uma nova leitura só nasce de novo registro na P-08.`
                        : "Ciclo encerrado: consulta."}
              </span>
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

        <OrientCard p={p} />

        <Fold
          id="ln-versions-title"
          title="Histórico de versões"
          icon="history"
          tone="green"
          count={map ? versions(map).length : 0}
        >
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
        </Fold>
      </section>

      <details className="lr-card nv-support">
        <summary>
          <span className="cr-card-icon tone-green" aria-hidden>
            <Icon name="folder_open" size={20} />
          </span>
          <span className="nv-support-text">
            <strong>Dados de apoio</strong>
            <small>
              Focos pedagógicos e indicadores da matriz, registros da Jornada
            </small>
          </span>
          <Icon name="expand_more" size={22} className="nv-chev" />
        </summary>
        <div className="nv-support-body">
          {dimensionReading(state, p, 1).levels.map((l) => (
            <div key={l.level} className="nv-ref">
              <h4>
                <span className="nv-level-num" aria-hidden>
                  {l.level + 1}
                </span>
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
  );
}

/** Orientar continuidade: cartão com o formulário existente, aberto sob pedido. */
function OrientCard({ p, open }: { p: Person; open?: boolean }) {
  return (
    <section
      className="lr-card nv-card nv-orient tone-yellow"
      aria-labelledby={"nv-orient-" + p.id}
    >
      <div className="cr-card-head">
        <span className="cr-card-icon" aria-hidden>
          <Icon name="rate_review" size={20} />
        </span>
        <h2 id={"nv-orient-" + p.id}>Orientar continuidade</h2>
      </div>
      <p className="lk-note">
        Registre uma orientação ao professor sobre esta leitura, com a próxima
        revisão.
      </p>
      <details className="nv-orient-form" open={open || undefined}>
        <summary>
          <Icon name="edit" size={18} />
          Escrever orientação
        </summary>
        <ReadingSupportForm p={p} />
      </details>
    </section>
  );
}

function MisaDetail({ p, nav }: { p: Person; nav: ReactNode }) {
  const { state } = usePortal();
  const all = list(approved(state).evolution).filter((r) => r.person === p.id);
  const status = levelingStatus(state, p);
  return (
    <div className="cr-reader nv-reader" aria-label={"Evolução de " + p.name}>
      {nav}
      <DetailHead
        p={p}
        status={status}
        facts={[
          {
            label: "Etapa",
            value: stageOf(p),
            icon: "child_care",
            tone: "yellow",
          },
          {
            label: "Observações registradas",
            value: String(all.length),
            icon: "edit_note",
            tone: "green",
          },
          {
            label: "Professor responsável",
            value: teacherOf(state, p),
            icon: "person",
            tone: "blue",
          },
          {
            label: "Estrutura",
            value: structureOf(p),
            icon: "account_tree",
            tone: "coral",
          },
        ]}
        author=""
        authorLine={<>Professor titular atual: {teacherOf(state, p)}</>}
      />
      <p className="cr-note">
        <span className="cr-note-icon" aria-hidden>
          <Icon name="shield" size={18} />
        </span>
        <span>
          <strong>Autoria preservada</strong>A Coordenação consulta e orienta; a
          observação é do professor, registrada na P-16. A Evolução da criança
          não tem níveis nem validação de leitura.
        </span>
      </p>
      <section className="lr-card nv-card nv-misa tone-yellow">
        <div className="cr-card-head">
          <span className="cr-card-icon" aria-hidden>
            <Icon name="child_care" size={20} />
          </span>
          <h2>Evolução da Criança · MISA</h2>
        </div>
        <div className="ln-misa">
          <MisaReading key={p.id} personId={p.id} />
        </div>
      </section>
      <section className="nv-decide is-single" aria-label="Orientação">
        <OrientCard p={p} open />
      </section>
    </div>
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
