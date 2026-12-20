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
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  DIMENSIONS,
  NA,
  STATUS_ORDER,
  type LevelingStatus,
} from "@/domain/levelings";
import type {
  CicloLidoServidor,
  ExcecaoNivelamentoServidor,
  ItemNivelamentoInstrumentalServidor,
  ItemNivelamentoMisaServidor,
  MapaNivelamentoServidor,
} from "@/domain/coordenacao-servidor";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import {
  useAtuacao,
  useCiclosCoordenacao,
  useNivelamentoCoordenacao,
  useNivelamentosCoordenacao,
} from "./servidor";
import {
  PurposeChoice,
  PURPOSE_REQUIRED,
} from "@/components/molecules/purpose-choice";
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
import {
  DonutChart,
  RingGauge,
  StageBars,
  type StageStep,
} from "@/components/organisms/charts";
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

function statusInstrumental(
  item: ItemNivelamentoInstrumentalServidor,
  ciclo?: CicloLidoServidor,
): LevelingStatus {
  const tarefa = ciclo?.tarefas.find((t) => t.jornadaId === item.jornadaId);
  const sit = tarefa?.analise?.situacao || tarefa?.situacao || item.situacaoCiclo;
  if (sit === "Concluído") return "Validado";
  if (sit === "Devolvido para ajuste") return "Devolvido para revisão";
  if (sit === "Em análise" || sit === "Aguardando validação") return "Aguardando validação";
  if (sit === "Em andamento") return "Aguardando envio do professor";
  if (item.versao > 0) return ciclo ? "Aguardando validação" : "Leitura registrada fora de ciclo";
  return "Sem leitura registrada";
}

function statusMapa(m: MapaNivelamentoServidor): LevelingStatus {
  if (m.misa) return "Evolução individual";
  const sit = m.tarefaCicloAberta?.situacao;
  if (sit === "Concluído") return "Validado";
  if (sit === "Devolvido para ajuste") return "Devolvido para revisão";
  if (m.versao > 0) {
    return m.tarefaCicloAberta ? "Aguardando validação" : "Leitura registrada fora de ciclo";
  }
  return m.tarefaCicloAberta ? "Aguardando envio do professor" : "Sem leitura registrada";
}

type LinhaFila = {
  id: string;
  name: string;
  instrument: string;
  nucleus: string;
  group: string;
  teacher: string;
  status: LevelingStatus;
  versao: number;
  dataUltimaRevisao: string | null;
  na: number;
  pendingNa: number;
  obs: number;
  readTotal: number;
};

export function LevelingsView({
  personId,
  selected,
}: {
  personId: string;
  selected: boolean;
}) {
  const q = useSearchParams();
  const draft = useDraft("c08-levelings", initial);
  const v = { ...initial, ...draft.value };
  const nivelamentosLeitura = useNivelamentosCoordenacao();
  const ciclosLeitura = useCiclosCoordenacao();
  const mapaLeitura = useNivelamentoCoordenacao(selected ? personId : undefined);
  const mapa = selected ? mapaLeitura.dados : undefined;
  const cycles = (ciclosLeitura.dados ?? []).filter((c) => c.tipo === "Revisão do mapa");
  const fromCycle = q.get("c") || "";
  const tab = mapa ? (mapa.misa ? "MISA" : "Instrumental") : v.tab;
  const misaTab = tab === "MISA";
  const cycleId = misaTab
    ? ""
    : fromCycle || (v.cycle !== "Todos" ? v.cycle : "");
  const cycle = cycles.find((c) => c.id === cycleId);
  const cycleName = (c: CicloLidoServidor) =>
    c.nome +
    (cycles.filter((x) => x.nome === c.nome).length > 1
      ? " · " + dateLabel(c.prazo)
      : "");
  const instrumentalRaw = nivelamentosLeitura.dados?.instrumental ?? [];
  const misaRaw = nivelamentosLeitura.dados?.misa ?? [];
  const instrumental: LinhaFila[] = instrumentalRaw.map((it) => {
    const readTotal = Object.values(it.resumoEstados).reduce((a, b) => a + b, 0);
    return {
      id: it.jornadaId,
      name: it.pessoaNome,
      instrument: it.descricao,
      nucleus: it.nucleoNome,
      group: it.nucleoNome,
      teacher: it.titularNome || "A atribuir",
      status: statusInstrumental(it, cycle),
      versao: it.versao,
      dataUltimaRevisao: it.dataUltimaRevisao,
      na: it.excecoes.total,
      pendingNa: it.excecoes.total - it.excecoes.validadas,
      obs: 0,
      readTotal,
    };
  });
  const misa: LinhaFila[] = misaRaw.map((it: ItemNivelamentoMisaServidor) => ({
    id: it.jornadaId,
    name: it.pessoaNome,
    instrument: it.descricao,
    nucleus: it.nucleoId,
    group: it.etapa,
    teacher: it.titularNome || "A atribuir",
    status: "Evolução individual",
    versao: 0,
    dataUltimaRevisao: it.ultimaObservacaoEm,
    na: 0,
    pendingNa: 0,
    obs: it.totalObservacoes,
    readTotal: 0,
  }));
  const base = (misaTab ? misa : instrumental).filter(
    (p) => !cycle || cycle.tarefas.some((t) => t.jornadaId === p.id),
  );
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const query = searchText(v.query);
  const filtered = base.filter(
    (p) =>
      searchText(p.name + " " + p.instrument + " " + p.teacher).includes(query) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.nucleus === "Todos" || p.group === v.nucleus),
  );
  const rows = filtered
    .filter(
      (p) =>
        misaTab ||
        v.situation === "Todas" ||
        (v.situation === "Com exceção (Não aplicável)"
          ? p.na > 0
          : p.status === v.situation),
    )
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
        a.name.localeCompare(b.name, "pt-BR") ||
        a.instrument.localeCompare(b.instrument, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const count = (s: LevelingStatus) =>
    base.filter((p) => p.status === s).length;
  const keep = {
    ...(cycleId ? { c: cycleId } : {}),
  };
  const pickTrack = (key: "Instrumental" | "MISA") =>
    set({ tab: key, nucleus: "Todos", situation: "Todas" });

  const withObs = misa.filter((p) => p.obs > 0).length;
  const pendingExceptions = base.reduce((n, p) => n + p.pendingNa, 0);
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
          value: misa.reduce((n, p) => n + p.obs, 0),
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
  const flow: StageStep[] = FLOW.map(([s, label, hint]) => ({
    key: s,
    label,
    hint,
    value: count(s),
    tone: s === "Sem leitura registrada" ? "neutral" : lookOf(s).tone,
    icon: lookOf(s).icon,
  }));
  const groups = uniq(base.map((p) => p.group)).sort();
  const byGroup = groups.map((g, i) => ({
    key: g,
    label: g,
    value: base.filter((p) => p.group === g).length,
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
  const aposSalvar = () => {
    mapaLeitura.recarregar();
    nivelamentosLeitura.recarregar();
    ciclosLeitura.recarregar();
  };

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
              Voltar ao ciclo {cycle.nome}
            </PortalLink>
          </div>
        )}
      </ScreenHero>

      {/* Trilhas só na fila: a Jornada aberta já define a estrutura. */}
      {!mapa && (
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

      {mapa ? (
        mapa.misa ? (
          <MisaDetail
            key={mapa.jornadaId}
            mapa={mapa}
            nav={<ReaderNav id={mapa.jornadaId} rows={rows} keep={keep} />}
            onSaved={aposSalvar}
          />
        ) : (
          <LevelingDetail
            key={mapa.jornadaId}
            mapa={mapa}
            nav={<ReaderNav id={mapa.jornadaId} rows={rows} keep={keep} />}
            onSaved={aposSalvar}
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
                      steps={flow}
                      renderIcon={(name) => <Icon name={name} size={18} />}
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
                          cycles.find((c) => cycleName(c) === x)?.id || "Todos",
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
                const s = p.status;
                const look = lookOf(s);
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
                          {p.instrument} · {p.group}
                        </small>
                      </span>
                    </div>
                    <p className="nv-cell nv-teacher">
                      <Icon name="person" size={14} />
                      <span>{p.teacher}</span>
                    </p>
                    <div className="nv-cell nv-reading">
                      {misaTab ? (
                        <span className="nv-obs">
                          <Icon name="edit_note" size={16} />
                          {p.obs
                            ? plural(p.obs, "observação", "observações")
                            : "Nenhuma observação"}
                        </span>
                      ) : (
                        <>
                          <span className="nv-meter">
                            <span className="nv-meter-label">Critérios</span>
                            <span className="nv-meter-value">{p.readTotal} lidos</span>
                          </span>
                          {p.na > 0 && (
                            <span className="ln-na-count nv-na">
                              <Icon name="rule" size={14} />
                              {p.na} Não aplicável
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
                      {!misaTab && p.versao > 0 && (
                        <small>
                          v{p.versao}
                          {p.dataUltimaRevisao
                            ? " · " + dateLabel(p.dataUltimaRevisao)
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

/** Voltar à fila e ir à Jornada anterior ou seguinte da mesma seleção. */
function ReaderNav({
  id,
  rows,
  keep,
}: {
  id: string;
  rows: LinhaFila[];
  keep: Record<string, string>;
}) {
  const i = rows.findIndex((x) => x.id === id);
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
  nome,
  descricao,
  nucleo,
  status,
  version,
  facts,
  author,
  authorLine,
}: {
  nome: string;
  descricao: string;
  nucleo: string;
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
          {initials(nome)}
        </span>
        <div className="ca-sheet-id">
          <p className="cr-kicker">
            {descricao} · {nucleo}
          </p>
          <h2 className="lr-profile-name">{nome}</h2>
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

function DimensionCard({
  mapa,
  axis,
  name,
  n,
  notes,
  exceptions,
  onSaved,
}: {
  mapa: MapaNivelamentoServidor;
  axis: number;
  name: string;
  n: number;
  notes: string;
  exceptions: ExcecaoNivelamentoServidor[];
  onSaved: () => void;
}) {
  const grupo = mapa.matriz?.grupos.find((g) => g.dimensao === name);
  const niveis = grupo?.niveis ?? [1, 2, 3, 4, 5];
  const itens = grupo?.itens ?? [];
  const lidos = itens.map((it) => ({
    key: it.chave,
    criterion: it.titulo,
    level: it.nivel,
    state: mapa.conteudos[it.chave]?.estado || "",
  }));
  const comLeitura = lidos.filter((x) => x.state);
  const levels = niveis.map((lv) => ({
    level: lv,
    items: lidos.filter((x) => x.level === lv),
    read: comLeitura.filter((x) => x.level === lv),
  }));
  const withReading = levels.filter((l) => l.read.length);
  const without = levels.filter((l) => !l.read.length).map((l) => l.level);
  return (
    <section
      className="lr-card lk-block ln-dim"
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
          {comLeitura.length} de {itens.length} critérios com leitura
        </span>
      </div>
      <p className="ln-summary" data-summary={name}>
        {(["Em desenvolvimento", "Alcançado", "Consolidado", NA] as const).map(
          (st) => {
            const count = comLeitura.filter((x) => x.state === st).length;
            return count ? (
              <span key={st} data-state={st}>
                {st} <strong>{count}</strong>
              </span>
            ) : null;
          },
        )}
      </p>
      <div className="ln-box">
        <p className="ln-box-label">Critérios registrados pelo docente</p>
        {withReading.length ? (
          withReading.map((l) => (
            <div key={l.level} className="ln-level" data-level={l.level}>
              <p className="ln-level-title">Nível {l.level}</p>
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
      {exceptions.map((e) => (
        <ExceptionCard
          key={e.chave}
          mapa={mapa}
          e={e}
          onSaved={onSaved}
        />
      ))}
    </section>
  );
}

function ExceptionCard({
  mapa,
  e,
  onSaved,
}: {
  mapa: MapaNivelamentoServidor;
  e: ExcecaoNivelamentoServidor;
  onSaved: () => void;
}) {
  const c = mapa.conteudos[e.chave];
  const permanent = e.duracao === "Permanente";
  const q = useSearchParams();
  const open = q.get("item-exceptions:" + mapa.jornadaId) === e.chave;
  return (
    <div className="ln-exception" data-exception={e.chave} data-status={e.situacao}>
      <p className="ln-exception-head">
        <Icon name="rule_folder" size={18} />
        <strong>{e.titulo}</strong>
        <span className="lr-tag ln-na">{NA}</span>
      </p>
      <div className="ln-just">
        <p className="ln-box-label">Justificativa pedagógica do docente</p>
        <p>{e.justificativa || "Justificativa não registrada."}</p>
      </div>
      <p className="ln-validity">
        <Icon name="update" size={16} />
        <span className="ln-validity-text">
          <strong>Vigência:</strong> {permanent ? "Permanente" : "Temporária"}
          {!permanent &&
            (e.revisao
              ? " · Revisão prevista para " + dateLabel(e.revisao)
              : " · Revisão não informada")}
        </span>
        <span
          className={`lr-tag tone-${tone(e.situacao === "Aguardando validação" ? "Aguardando validação da exceção" : e.situacao)}`}
        >
          {e.situacao}
        </span>
      </p>
      {!!e.nota && (
        <p className="ln-muted">
          Última decisão: {e.situacao}: {e.nota}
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
        <ExceptionForm
          personId={mapa.jornadaId}
          k={e.chave}
          v={c}
          versaoEsperada={mapa.versao}
          onSaved={onSaved}
        />
      </details>
    </div>
  );
}

function LevelingDetail({
  mapa,
  nav,
  onSaved,
}: {
  mapa: MapaNivelamentoServidor;
  nav: ReactNode;
  onSaved: () => void;
}) {
  const status = statusMapa(mapa);
  const task = mapa.tarefaCicloAberta;
  const exceptions = mapa.excecoes;
  const pendingNa = exceptions.filter((e) => e.situacao !== "Validado");
  const facts: { label: string; value: ReactNode; icon: string; tone: Tone }[] =
    [
      {
        label: "Ciclo",
        value: task ? task.cicloNome : "Sem ciclo de nivelamento vinculado",
        icon: "autorenew",
        tone: "blue",
      },
      {
        label: "Registrada em",
        value: mapa.data ? dateLabel(mapa.data) : "Não registrada",
        icon: "event",
        tone: "green",
      },
      {
        label: "Professor responsável",
        value: mapa.titularNome || "A atribuir",
        icon: "person",
        tone: "yellow",
      },
      {
        label: "Estrutura",
        value: mapa.matriz ? "Duas dimensões · 5 níveis" : "Matriz instrumental",
        icon: "account_tree",
        tone: "coral",
      },
    ];
  return (
    <div
      className="cr-reader nv-reader"
      aria-label={"Nivelamento de " + (mapa.pessoaNome || "")}
    >
      {nav}
      <DetailHead
        nome={mapa.pessoaNome || ""}
        descricao={mapa.descricao || ""}
        nucleo={mapa.nucleoNome || ""}
        status={status}
        version={mapa.versaoConteudo}
        facts={facts}
        author={mapa.autorNome || ""}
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

      {!Object.keys(mapa.conteudos).length ? (
        <section className="lr-card nv-empty" aria-labelledby="nv-empty-title">
          <span className="cr-placeholder-icon" aria-hidden>
            <Icon name="edit_note" size={26} />
          </span>
          <h3 id="nv-empty-title">Nenhuma leitura registrada</h3>
          <p>
            O professor ainda não registrou leitura de nivelamento nesta
            Jornada.
          </p>
        </section>
      ) : (
        <div className="nv-dims">
          {DIMENSIONS.map((d, i) => (
            <DimensionCard
              key={d.axis}
              mapa={mapa}
              axis={d.axis}
              name={d.name}
              n={i + 1}
              notes={mapa.notas[String(d.axis)] || ""}
              exceptions={exceptions.filter((e) => e.chave.startsWith(d.name) || i === 0)}
              onSaved={onSaved}
            />
          ))}
        </div>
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
          {task && status === "Aguardando validação" ? (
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
              <TaskReviewForm
                cycle={{ id: task.cicloId }}
                t={{ id: task.tarefaId, pid: mapa.jornadaId, versao: task.versao }}
                leveling
                onSalvo={onSaved}
              />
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
                  ? Object.keys(mapa.conteudos).length
                    ? "Esta leitura não está em um ciclo de nivelamento. A validação acontece pela tarefa de um ciclo de Nivelamento aberto na C-06; as exceções podem ser validadas acima."
                    : "Aguardando o primeiro registro do professor."
                  : status === "Aguardando envio do professor"
                    ? "Aguardando o envio do professor neste ciclo."
                    : status === "Devolvido para revisão"
                      ? `Devolvida para revisão${task.notaDevolucao ? ": " + task.notaDevolucao : ""}. Aguardando nova versão do professor.`
                      : status === "Validado"
                        ? "Versão validada. Uma nova leitura só nasce de novo registro na P-08."
                        : "Ciclo encerrado: consulta."}
              </span>
            </p>
          )}
          {task && (
            <PortalLink
              screen="C-06"
              params={{ c: task.cicloId }}
              className="lr-link"
            >
              Ver ciclo {task.cicloNome}
              <Icon name="north_east" size={16} />
            </PortalLink>
          )}
        </section>

        <OrientCard mapa={mapa} onSaved={onSaved} />

        <Fold
          id="ln-versions-title"
          title="Histórico de versões"
          icon="history"
          tone="green"
          count={(mapa.versoesAnteriores ?? []).length}
        >
          {(mapa.versoesAnteriores ?? []).length ? (
            <ol className="ls-history lk-history">
              {(mapa.versoesAnteriores ?? []).map((m, i) => (
                <li key={i} className={i === 0 ? "is-current" : ""}>
                  <p className="ls-history-meta">
                    <time>Versão {m.versaoConteudo}</time>
                    <span>{i === 0 ? "Atual" : "Anterior"}</span>
                  </p>
                  <p className="ls-history-author">
                    {m.autorNome || "Professor"} ·{" "}
                    {m.data ? dateLabel(m.data) : "sem data"}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="lr-empty-inline">Sem versões registradas.</p>
          )}
        </Fold>
      </section>
    </div>
  );
}

/** Orientar continuidade: cartão com o formulário existente, aberto sob pedido. */
function OrientCard({
  mapa,
  open,
  onSaved,
}: {
  mapa: MapaNivelamentoServidor;
  open?: boolean;
  onSaved: () => void;
}) {
  return (
    <section
      className="lr-card nv-card nv-orient tone-yellow"
      aria-labelledby={"nv-orient-" + mapa.jornadaId}
    >
      <div className="cr-card-head">
        <span className="cr-card-icon" aria-hidden>
          <Icon name="rate_review" size={20} />
        </span>
        <h2 id={"nv-orient-" + mapa.jornadaId}>Orientar continuidade</h2>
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
        <ReadingSupportForm mapa={mapa} onSaved={onSaved} />
      </details>
    </section>
  );
}

function MisaDetail({
  mapa,
  nav,
  onSaved,
}: {
  mapa: MapaNivelamentoServidor;
  nav: ReactNode;
  onSaved: () => void;
}) {
  const obsCount = (mapa.observacoesMisa ?? []).length;
  const status = "Evolução individual";
  return (
    <div className="cr-reader nv-reader" aria-label={"Evolução de " + (mapa.pessoaNome || "")}>
      {nav}
      <DetailHead
        nome={mapa.pessoaNome || ""}
        descricao={mapa.descricao || ""}
        nucleo={mapa.nucleoNome || ""}
        status={status}
        facts={[
          {
            label: "Etapa",
            value: mapa.etapa || "IM",
            icon: "child_care",
            tone: "yellow",
          },
          {
            label: "Observações registradas",
            value: String(obsCount),
            icon: "edit_note",
            tone: "green",
          },
          {
            label: "Professor responsável",
            value: mapa.titularNome || "A atribuir",
            icon: "person",
            tone: "blue",
          },
          {
            label: "Estrutura",
            value: "Evolução MISA · sem níveis",
            icon: "account_tree",
            tone: "coral",
          },
        ]}
        author=""
        authorLine={<>Professor titular atual: {mapa.titularNome || "A atribuir"}</>}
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
          <MisaReading key={mapa.jornadaId} personId={mapa.jornadaId} />
        </div>
      </section>
      <section className="nv-decide is-single" aria-label="Orientação">
        <OrientCard mapa={mapa} open onSaved={onSaved} />
      </section>
    </div>
  );
}

/** Formulário existente "Orientar continuidade" ligado ao servidor. */
function ReadingSupportForm({
  mapa,
  onSaved,
}: {
  mapa: MapaNivelamentoServidor;
  onSaved: () => void;
}) {
  const { atuacao } = useAtuacao();
  const shownLength = mapa.pedidoLeituraAberto?.historicoEsperado ?? 0;
  return (
    <RecordForm
      id={"reading-support:" + mapa.jornadaId}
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
            name={"purpose-c08-" + mapa.jornadaId}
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
      onSubmit={async (v) => {
        await enviarApi(`/api/coordenacao/nivelamento/${mapa.jornadaId}/orientacao/`, {
          chaveOperacao: novaChave(),
          texto: v.text,
          prazo: v.deadline,
          finalidade: v.__finalidade,
          historicoEsperado: shownLength,
          ...(atuacao ? { atuacao } : {}),
        });
        onSaved();
      }}
    />
  );
}
