"use client";
/**
 * C-10 · Inconsistências no padrão leve (F2 · ligada ao servidor).
 *
 * Lê as ocorrências em `/api/coordenacao/inconsistencias/` e divergências
 * INT-01 em `/api/integracao/divergencias/`. Grava ações via
 * `POST /api/coordenacao/inconsistencias/{id}/acao/` (ESC-34).
 */
import { type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  ISSUE_KINDS,
  STATUS_ORDER,
  originOf,
  protocolOf,
} from "@/domain/inconsistencies";
import type { InconsistenciaGestaoServidor } from "@/domain/coordenacao-servidor";
import {
  EsperaServidor,
  useAtuacao,
  useDivergenciasIntegracao,
  useInconsistenciasCoordenacao,
} from "./servidor";
import { RecordForm } from "@/components/organisms/record-form";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import {
  DonutChart,
  StageBars,
  type StageStep,
} from "@/components/organisms/charts";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { AdjustPills, Fold, Pages, Pill } from "./registry-ui";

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
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

function statusOf(i: InconsistenciaGestaoServidor): string {
  if (i.situacao === "Encerrada" || i.situacao === "Encerrada após conferência")
    return "Encerrada";
  if (i.conferidaEm || i.situacao === "Sincronização conferida")
    return "Conferida no Portal";
  if (i.situacaoAtendimento === "Correção na origem concluída")
    return "Correção informada (aguarda conferência)";
  if (
    i.situacao === "Aguardando Atendimento" ||
    i.situacao === "Encaminhada ao Atendimento"
  )
    return "Encaminhada ao Atendimento";
  if (i.situacao === "Devolutiva disponível") return "Devolutiva registrada";
  if (i.situacao === "Reaberta") return "Reaberta";
  return "Aguardando triagem";
}

function stepsOfServidor(i: InconsistenciaGestaoServidor) {
  const s = statusOf(i);
  const forwarded =
    s === "Encaminhada ao Atendimento" ||
    !!i.situacaoAtendimento ||
    !!i.conferidaEm ||
    s === "Encerrada" ||
    i.historico.some((h) => h.acao === "Encaminhar ao Atendimento");
  const returned = i.situacaoAtendimento === "Correção na origem concluída";
  const checked = !!i.conferidaEm || s === "Conferida no Portal" || s === "Encerrada";
  const closed = s === "Encerrada";
  return [
    { key: "reported", label: "Relatada", done: true },
    { key: "forwarded", label: "Encaminhada", done: forwarded },
    { key: "returned", label: "Corrigida na origem", done: returned || checked },
    { key: "checked", label: "Conferida", done: checked },
    { key: "closed", label: "Encerrada", done: closed },
  ];
}

type Phase = "triage" | "forwarded" | "corrected" | "checked" | "closed";
const phaseOf = (s: string): Phase =>
  s === "Encerrada"
    ? "closed"
    : s === "Conferida no Portal"
      ? "checked"
      : s.startsWith("Correção informada")
        ? "corrected"
        : s.startsWith("Encaminhada")
          ? "forwarded"
          : "triage";

const PHASE: Record<
  Phase,
  { label: string; hint: string; tone: Tone; icon: string }
> = {
  triage: {
    label: "Aguardando triagem",
    hint: "Com a Coordenação",
    tone: "coral",
    icon: "pending_actions",
  },
  forwarded: {
    label: "Encaminhadas ao Atendimento",
    hint: "Correção na origem",
    tone: "yellow",
    icon: "forward_to_inbox",
  },
  corrected: {
    label: "Correção informada",
    hint: "Aguardam conferência no Portal",
    tone: "blue",
    icon: "fact_check",
  },
  checked: {
    label: "Conferidas no Portal",
    hint: "Prontas para encerrar",
    tone: "green",
    icon: "task_alt",
  },
  closed: {
    label: "Encerradas",
    hint: "Reabrir se a divergência voltar",
    tone: "neutral",
    icon: "inventory_2",
  },
};
const PHASES = Object.keys(PHASE) as Phase[];
const KIND_ICON: Record<string, string> = {
  Horário: "schedule",
  Modalidade: "piano",
  "Professor vinculado": "person_search",
  "Situação da matrícula": "badge",
  "Aluno não aparece": "person_off",
};
const KIND_TONES: Tone[] = ["blue", "coral", "yellow", "green", "neutral"];
const kindIcon = (k: string) => KIND_ICON[k] || "report";

function Steps({
  i,
  large,
}: {
  i: InconsistenciaGestaoServidor;
  large?: boolean;
}) {
  const steps = stepsOfServidor(i);
  const now = steps.findIndex((s) => !s.done);
  return (
    <ol
      className={`iq-steps ${large ? "is-large" : ""}`}
      aria-label="Percurso da ocorrência"
    >
      {steps.map((s, n) => (
        <li
          key={s.key}
          data-step={s.key}
          className={s.done ? "is-done" : n === now ? "is-now" : ""}
        >
          <span className="iq-step-dot" aria-hidden>
            {s.done ? <Icon name="check" size={large ? 16 : 12} /> : null}
          </span>
          <span className="iq-step-label">
            {s.label}
            <span className="visually-hidden">
              {s.done ? " (concluída)" : n === now ? " (etapa atual)" : ""}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const month = (d: string | null) =>
  d ? d.slice(5, 7) + "/" + d.slice(0, 4) : "Sem data";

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
  const q = useSearchParams();
  const draft = useDraft("c10-issues", initial);
  const v = { ...initial, ...draft.value };
  const leitura = useInconsistenciasCoordenacao();
  const divergencias = useDivergenciasIntegracao();

  if (leitura.carregando || (leitura.erro && leitura.dados === undefined)) {
    return (
      <EsperaServidor
        leituras={[leitura]}
        title="Inconsistências"
        label="inconsistências"
        profile="coordenacao"
      />
    );
  }

  const all = leitura.dados ?? [];
  const divList = divergencias.dados?.divergencias ?? [];
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const nameOf = (i: InconsistenciaGestaoServidor) =>
    i.pessoaNome || i.nomeInformado || "Aluno não informado";
  const query = searchText(v.query);

  const filtered = all.filter((i) => {
    return (
      searchText(
        [
          nameOf(i),
          i.descricaoJornada ?? "",
          i.autorNome,
          protocolOf(i.id),
          i.descricao,
        ].join(" "),
      ).includes(query) &&
      (v.origin === "Todas" || originOf(i.tipo).key === v.origin) &&
      (v.kind === "Todos" || i.tipo === v.kind) &&
      (v.destination === "Todos" || (i.destino ?? "") === v.destination) &&
      (v.instrument === "Todas" || (i.descricaoJornada ?? "") === v.instrument) &&
      (v.nucleus === "Todos" ||
        (i.nucleoNome || "Sem Jornada vinculada") === v.nucleus) &&
      (v.period === "Todos" || month(i.dataRelacionada || i.registradaEm) === v.period)
    );
  });
  const rows = filtered
    .filter((i) => v.situation === "Todas" || statusOf(i) === v.situation)
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(statusOf(a)) - STATUS_ORDER.indexOf(statusOf(b)) ||
        b.registradaEm.localeCompare(a.registradaEm),
    );
  const slice = pageSlice(rows, v.page, 20);
  const picked = q.get("item-issues") || "";
  const current = all.find((i) => i.id === picked);
  const inPhase = (ph: Phase) =>
    all.filter((i) => phaseOf(statusOf(i)) === ph).length;
  const open = all.filter((i) => statusOf(i) !== "Encerrada").length;

  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Aguardando triagem",
      value: inPhase("triage"),
      note: "Novas, reabertas ou com devolutiva",
      icon: "pending_actions",
      tone: "coral",
    },
    {
      label: "Aguardando correção na origem",
      value: inPhase("forwarded"),
      note: "Com o Atendimento",
      icon: "forward_to_inbox",
      tone: "yellow",
    },
    {
      label: "Aguardando conferência",
      value: inPhase("corrected") + inPhase("checked"),
      note: "Correção informada ou conferida",
      icon: "fact_check",
      tone: "blue",
    },
    {
      label: "Encerradas",
      value: inPhase("closed"),
      note: "Após correção e conferência",
      icon: "task_alt",
      tone: "green",
    },
  ];
  const steps: StageStep[] = PHASES.map((ph) => ({
    key: ph,
    label: PHASE[ph].label,
    hint: PHASE[ph].hint,
    value: inPhase(ph),
    tone: PHASE[ph].tone,
    icon: PHASE[ph].icon,
  }));
  const kinds = uniq(all.map((i) => i.tipo));
  const byKind = kinds
    .map((k) => ({
      key: k,
      label: k,
      value: all.filter((i) => i.tipo === k).length,
      tone: KIND_TONES[Math.max(0, ISSUE_KINDS.indexOf(k)) % KIND_TONES.length],
    }))
    .sort((a, b) => b.value - a.value);
  const idx = current ? rows.findIndex((x) => x.id === current.id) : -1;

  return (
    <div className="lr-page lk-page ct-page ca-page cr-page iq-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Inconsistências"
        lead="Acompanhe divergências até a correção na origem e a conferência no Portal."
      >
        <p className="dv-hero-period">
          <Icon name="report" size={16} />
          <span>
            {plural(all.length, "ocorrência", "ocorrências")} ·{" "}
            {plural(open, "ativa", "ativas")}
            {divList.length > 0
              ? ` · ${plural(divList.length, "divergência de integração", "divergências de integração")}`
              : ""}
          </span>
        </p>
      </ScreenHero>

      {current ? (
        <IssueDetail
          key={current.id}
          i={current}
          onAlterado={() => leitura.recarregar()}
          nav={
            <ReaderNav
              prev={idx > 0 ? rows[idx - 1] : undefined}
              next={idx >= 0 ? rows[idx + 1] : undefined}
            />
          }
        />
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis iq-kpis"
            aria-label="Situação das inconsistências"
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

          {all.length > 0 && (
            <section className="dv-section" aria-labelledby="iq-charts">
              <SectionHead
                id="iq-charts"
                icon="insights"
                tone="blue"
                title="Como estão as ocorrências"
              />
              <div className="ch-panels iq-panels">
                <ChartCard
                  id="iq-ch-phases"
                  tone="coral"
                  title="Ocorrências por fase"
                  sub={plural(all.length, "ocorrência", "ocorrências")}
                >
                  <StageBars
                    caption="Ocorrências por fase do tratamento"
                    steps={steps}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="iq-ch-kinds"
                  tone="blue"
                  title="Ocorrências por tipo"
                  sub={plural(kinds.length, "tipo", "tipos")}
                >
                  <DonutChart
                    caption="Ocorrências por tipo de divergência"
                    data={byKind}
                    centerLabel={
                      all.length === 1 ? "ocorrência" : "ocorrências"
                    }
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section iq-queue"
            aria-labelledby="iq-queue-title"
          >
            <SectionHead
              id="iq-queue-title"
              icon="inbox"
              tone="coral"
              title="Protocolos"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
              aria-label="Filtros de inconsistências"
            >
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
              <AdjustPills id="li-adjust">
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
                    ...uniq(all.map((i) => i.destino ?? "")).sort(),
                  ]}
                  onChange={(x) => set({ destination: x })}
                />
                <Pill
                  label="Modalidade"
                  value={v.instrument}
                  options={[
                    "Todas",
                    ...uniq(all.map((i) => i.descricaoJornada ?? "")).sort(),
                  ]}
                  onChange={(x) => set({ instrument: x })}
                />
                <Pill
                  label="Núcleo"
                  value={v.nucleus}
                  options={[
                    "Todos",
                    ...uniq(
                      all.map((i) => i.nucleoNome || "Sem Jornada vinculada"),
                    ).sort(),
                  ]}
                  onChange={(x) => set({ nucleus: x })}
                />
                <Pill
                  label="Período"
                  value={v.period}
                  options={[
                    "Todos",
                    ...uniq(
                      all.map((i) => month(i.dataRelacionada || i.registradaEm)),
                    ).sort(),
                  ]}
                  onChange={(x) => set({ period: x })}
                />
              </AdjustPills>
            </div>

            {slice.total ? (
              <div className="iq-list">
                {slice.rows.map((i) => {
                  const s = statusOf(i);
                  const ph = PHASE[phaseOf(s)];
                  const kind = i.tipo;
                  return (
                    <article
                      key={i.id}
                      className={`lr-row lk-queue-row li-queue-row iq-row tone-${ph.tone}`}
                      data-issue={i.id}
                      data-journey={i.jornadaId || ""}
                    >
                      <div className="iq-row-kind" aria-hidden>
                        <Icon name={kindIcon(kind)} size={22} />
                      </div>
                      <div className="iq-row-main">
                        <p className="iq-row-top">
                          <span className="iq-protocol">{protocolOf(i.id)}</span>
                          <span className="iq-row-type">{kind}</span>
                          <time>
                            {dateLabel(i.dataRelacionada || i.registradaEm)}
                          </time>
                        </p>
                        <h3>{nameOf(i)}</h3>
                        <p className="iq-row-sub">
                          {i.jornadaId
                            ? `${i.nucleoNome ?? ""} · ${i.descricaoJornada ?? ""}`
                            : "Sem Jornada vinculada"}{" "}
                          · Por {i.autorNome || "autoria não registrada"}
                        </p>
                        {i.descricao && (
                          <p className="iq-row-quote">“{i.descricao}”</p>
                        )}
                      </div>
                      <div className="iq-row-side">
                        <span className={`iq-pill tone-${ph.tone}`}>
                          <Icon name={ph.icon} size={14} />
                          <span>{s}</span>
                        </span>
                        <Steps i={i} />
                      </div>
                      <PortalLink
                        screen="C-10"
                        params={{ "item-issues": i.id }}
                        className="iq-open"
                      >
                        <span className="visually-hidden">
                          Abrir ocorrência de {nameOf(i)}
                        </span>
                        <Icon name="chevron_right" size={22} />
                      </PortalLink>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="lr-card cr-empty">
                <span className="cr-placeholder-icon" aria-hidden>
                  <Icon name="task_alt" size={26} />
                </span>
                <h3>
                  {all.length
                    ? "Nenhuma ocorrência nesta seleção"
                    : "Nenhuma inconsistência registrada"}
                </h3>
                <p>
                  {all.length
                    ? "Confira a busca ou limpe os ajustes."
                    : "As divergências informadas pelos professores na P-14 aparecem aqui."}
                </p>
              </div>
            )}
            <Pages
              {...slice}
              label="inconsistências"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>
        </>
      )}
    </div>
  );
}

function ReaderNav({
  prev,
  next,
}: {
  prev?: InconsistenciaGestaoServidor;
  next?: InconsistenciaGestaoServidor;
}) {
  return (
    <nav className="cr-reader-nav" aria-label="Navegação entre ocorrências">
      <PortalLink screen="C-10" className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar aos protocolos
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-10"
            params={{ "item-issues": prev.id }}
            className="cr-nav-step"
            title={"Ocorrência anterior: " + protocolOf(prev.id)}
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-10"
            params={{ "item-issues": next.id }}
            className="cr-nav-step"
            title={"Próxima ocorrência: " + protocolOf(next.id)}
          >
            <span className="cr-nav-text">Próxima</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
  );
}

function PortalValue({ i }: { i: InconsistenciaGestaoServidor }) {
  const detalhe = useLeitura<{
    jornada?: { descricao: string; nucleoNome: string };
    titular?: { nome: string } | null;
    proximasAulas?: { id: string; data: string; horaInicio: string; tipo: string }[];
    historicoTitularidade?: { tipo: string }[];
  }>(i.jornadaId ? `/api/coordenacao/jornadas/${i.jornadaId}/` : null);

  if (!i.jornadaId) {
    return (
      <p>Nenhuma Jornada vinculada: o aluno não foi localizado no Portal.</p>
    );
  }
  if (i.tipo === "Horário") {
    const aulas = (detalhe.dados?.proximasAulas ?? []).filter(
      (a) => !i.dataRelacionada || a.data === i.dataRelacionada,
    );
    return aulas.length ? (
      <ul className="li-values">
        {aulas.slice(0, 3).map((a) => (
          <li key={a.id}>
            {dateLabel(a.data)} · {a.horaInicio} · {a.tipo}
          </li>
        ))}
      </ul>
    ) : (
      <p>
        Nenhuma aula desta Jornada na agenda do Portal
        {i.dataRelacionada ? " em " + dateLabel(i.dataRelacionada) : ""}.
      </p>
    );
  }
  if (i.tipo === "Modalidade") {
    return (
      <p>
        {i.descricaoJornada || detalhe.dados?.jornada?.descricao || ""} ·{" "}
        {i.nucleoNome || detalhe.dados?.jornada?.nucleoNome || ""}
      </p>
    );
  }
  if (i.tipo === "Professor vinculado") {
    const trocas = (detalhe.dados?.historicoTitularidade ?? []).filter(
      (x) => x.tipo === "titular",
    ).length;
    return (
      <p>
        Professor titular: {detalhe.dados?.titular?.nome || "Não definido"}
        {trocas > 1
          ? ` · ${trocas - 1} ${trocas - 1 === 1 ? "troca definitiva registrada" : "trocas definitivas registradas"} na C-14`
          : ""}
      </p>
    );
  }
  return (
    <p>A situação da matrícula não é mantida pelo Portal (dado do Emusys).</p>
  );
}

function IssueDetail({
  i,
  nav,
  onAlterado,
}: {
  i: InconsistenciaGestaoServidor;
  nav: ReactNode;
  onAlterado: () => void;
}) {
  const { author: actingAuthor } = useActingAuthor();
  const status = statusOf(i);
  const ph = PHASE[phaseOf(status)];
  const kind = i.tipo;
  const origin = originOf(kind);
  const forward = i.historico
    .filter((h) => h.acao === "Encaminhar ao Atendimento")
    .at(-1);

  const events = [
    {
      at: i.dataRelacionada || i.registradaEm,
      who: i.autorNome || "Autoria não registrada",
      kind: "Relato original",
      what: "Inconsistência informada na P-14 (" + kind + ")",
      text: i.descricao,
    },
    ...i.historico.map((h) => ({
      at: h.registradaEm,
      who: h.autorNome || "Autoria não registrada",
      kind: h.acao === "Retorno do Atendimento" ? "Atendimento" : "Coordenação",
      what:
        actionLabel(h.acao) +
        (h.situacaoAntes && h.situacaoDepois
          ? ` (${h.situacaoAntes} → ${h.situacaoDepois})`
          : ""),
      text: h.texto,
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
  const name = i.pessoaNome || i.nomeInformado || "Aluno não informado";
  const facts: { label: string; value: ReactNode; icon: string; tone: Tone }[] = [
    { label: "Tipo", value: kind, icon: kindIcon(kind), tone: "coral" },
    {
      label: "Origem do dado",
      value: origin.short,
      icon: "domain",
      tone: "blue",
    },
    {
      label: "Informado por",
      value: i.autorNome || "Não registrado",
      icon: "person",
      tone: "yellow",
    },
    {
      label: "Registrada em",
      value: dateLabel(i.dataRelacionada || i.registradaEm),
      icon: "event",
      tone: "green",
    },
  ];

  return (
    <div className="cr-reader iq-reader" aria-label={"Ocorrência de " + name}>
      {nav}
      <section className={`lr-card ca-sheet cr-sheet iq-sheet tone-${ph.tone}`}>
        <div className="ca-sheet-head">
          <span
            className="lr-avatar lr-avatar--lg ca-sheet-avatar cr-avatar"
            aria-hidden
          >
            {initials(name)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">
              <span className="iq-protocol">{protocolOf(i.id)}</span>
            </p>
            <h2 className="lr-profile-name">{name}</h2>
            <p className="ca-sheet-sub">
              {i.jornadaId
                ? `${i.descricaoJornada ?? ""} · ${i.nucleoNome ?? ""}`
                : "Sem Jornada vinculada no Portal"}
            </p>
            <p className="ca-row-chips">
              <span className={`iq-pill tone-${ph.tone}`}>
                <Icon name={ph.icon} size={14} />
                <span>{status}</span>
              </span>
            </p>
          </div>
          <Steps i={i} large />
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

      <p className="cr-note">
        <span className="cr-note-icon" aria-hidden>
          <Icon name="domain" size={18} />
        </span>
        <span>
          <strong>{origin.label}:</strong>{" "}
          {origin.key === "Administrativa"
            ? "dados administrativos são corrigidos no Emusys pelo Atendimento. O Portal não edita esses dados."
            : "o vínculo da matrícula é corrigido no Emusys; a titularidade registrada no Portal segue as transições da C-14."}
        </span>
      </p>

      <div className="cr-reader-grid">
        <div className="cr-reader-main">
          <section
            className="lr-card iq-block tone-coral"
            aria-labelledby="li-div"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="format_quote" size={20} />
              </span>
              <h2 id="li-div">Divergência relatada</h2>
            </div>
            <blockquote className="iq-quote">
              “{i.descricao || "Sem descrição"}”
            </blockquote>
            {i.dataRelacionada && (
              <p className="iq-meta">
                Data relacionada: {dateLabel(i.dataRelacionada)}
              </p>
            )}
            {!i.jornadaId && i.nomeInformado && (
              <p className="iq-meta">
                Nome informado pelo professor: {i.nomeInformado}. A ocorrência
                não é associada a nenhuma Jornada pelo nome.
              </p>
            )}
          </section>

          <section
            className="lr-card iq-block tone-blue"
            aria-labelledby="li-cmp"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="compare_arrows" size={20} />
              </span>
              <h2 id="li-cmp">Comparação para conferência</h2>
              <span className="iq-readonly">
                <Icon name="lock" size={14} /> Somente leitura
              </span>
            </div>
            <div className="iq-cmp">
              <div className="iq-cmp-side">
                <p className="iq-label">
                  <Icon name="desktop_windows" size={16} />
                  No Portal
                </p>
                <PortalValue i={i} />
              </div>
              <span className="iq-cmp-vs" aria-hidden>
                <Icon name="sync_alt" size={20} />
              </span>
              <div className="iq-cmp-side">
                <p className="iq-label">
                  <Icon name="campaign" size={16} />
                  Informado na ocorrência
                </p>
                <p>{i.descricao}</p>
              </div>
            </div>
            <p className="iq-meta">
              Nenhum valor do Emusys é exibido: não há integração ativa. A
              comparação não permite edição.
            </p>
          </section>

          <section
            className="lr-card iq-block tone-yellow"
            aria-labelledby="li-route"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="alt_route" size={20} />
              </span>
              <h2 id="li-route">Origem do dado e tratamento</h2>
            </div>
            <dl className="iq-dl">
              <div>
                <dt>Origem do dado</dt>
                <dd>{origin.short}</dd>
              </div>
              <div>
                <dt>Destino do encaminhamento</dt>
                <dd>{i.destino || "Não definido"}</dd>
              </div>
              <div>
                <dt>Encaminhado por</dt>
                <dd>{forward ? forward.autorNome : "Ainda não encaminhado"}</dd>
              </div>
              <div>
                <dt>Data do encaminhamento</dt>
                <dd>{forward ? dateLabel(forward.registradaEm) : "Sem registro"}</dd>
              </div>
              <div>
                <dt>Retorno do Atendimento</dt>
                <dd>{i.situacaoAtendimento || "Sem retorno registrado"}</dd>
              </div>
              <div>
                <dt>Conferência no Portal</dt>
                <dd>
                  {i.conferidaEm
                    ? "Registrada em " + dateLabel(i.conferidaEm)
                    : "Pendente"}
                </dd>
              </div>
            </dl>
            {forward && forward.texto && (
              <p className="iq-context">
                <strong>Contexto do encaminhamento:</strong> “{forward.texto}”
              </p>
            )}
            {i.retornosAtendimento?.[0] && (
              <p className="iq-context">
                <strong>
                  Retorno do Atendimento ({i.retornosAtendimento[0].autorNome} ·{" "}
                  {dateLabel(i.retornosAtendimento[0].registradoEm)}):
                </strong>{" "}
                “{i.retornosAtendimento[0].texto}”
              </p>
            )}
            <p className="iq-links">
              {i.jornadaId && (
                <PortalLink
                  screen="C-05"
                  params={{ j: i.jornadaId }}
                  className="lr-link"
                >
                  Jornada (C-05) <Icon name="north_east" size={16} />
                </PortalLink>
              )}
              {i.jornadaId && kind === "Professor vinculado" && (
                <>
                  <PortalLink screen="C-04" className="lr-link">
                    Professor (C-04) <Icon name="north_east" size={16} />
                  </PortalLink>
                  <PortalLink
                    screen="C-14"
                    params={{ j: i.jornadaId }}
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

        <aside
          className="cr-reader-side"
          aria-label="Ação, acompanhamento e histórico"
        >
          <section
            className="lr-card cr-decision iq-action"
            id="li-action"
            aria-labelledby="li-action-title"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon tone-blue" aria-hidden>
                <Icon name="gavel" size={20} />
              </span>
              <h2 id="li-action-title">Ação da Coordenação</h2>
            </div>
            <div className={`iq-next tone-${ph.tone}`}>
              <p className="iq-label">Próxima ação</p>
              <strong>{next}</strong>
            </div>
            <IssueResponseForm i={i} onSalvo={onAlterado} />
            <p className="iq-meta">
              Responsável: {actingAuthor}. Encaminhar não corrige o cadastro. A
              conferência exige a correção informada pelo Atendimento; o
              encerramento exige a conferência registrada.
            </p>
          </section>

          <Fold
            id="li-history-title"
            title="Histórico do protocolo"
            icon="history"
            count={events.length}
            tone="green"
          >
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
          </Fold>
        </aside>
      </div>
    </div>
  );
}

function IssueResponseForm({
  i,
  onSalvo,
}: {
  i: InconsistenciaGestaoServidor;
  onSalvo: () => void;
}) {
  const { atuacao } = useAtuacao();
  return (
    <RecordForm
      id={"issue-response:" + i.id}
      key={`${i.id}:${i.versao}`}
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
      onSubmit={async (raw) => {
        await enviarApi(`/api/coordenacao/inconsistencias/${i.id}/acao/`, {
          chaveOperacao: novaChave(),
          versaoEsperada: i.versao,
          acao: actionValue(raw.action),
          texto: raw.text,
          conferidaNoPortal: raw.checked === "Sim",
          ...(atuacao ? { atuacao } : {}),
        });
        onSalvo();
      }}
    />
  );
}
