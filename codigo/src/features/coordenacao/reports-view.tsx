"use client";
/**
 * C-07 · Revisão de Relatórios no padrão leve (F2 · ligada ao servidor).
 *
 * Lê a fila em `/api/coordenacao/relatorios/`, os ciclos em
 * `/api/coordenacao/ciclos/` e o relatório selecionado em
 * `/api/coordenacao/relatorios/{jornadaId}/`. Grava decisão (ESC-05),
 * autorização/recusa de retificação (ESC-78) e entrega à família (ESC-06)
 * exclusivamente no servidor.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import pedagogy from "@/data/pedagogy.json";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { STATUS_TABS, statusMatches } from "@/domain/cycles";
import { RECTIFICATION_DONE, RECTIFICATION_DURING } from "@/domain/report-rectification";
import type {
  ItemFilaRelatorioServidor,
  RelatorioLidoServidor,
} from "@/domain/coordenacao-servidor";
import { ReportDelivery } from "./closure";
import {
  EsperaServidor,
  useAtuacao,
  useCiclosCoordenacao,
  useRelatorioCoordenacao,
  useRelatoriosCoordenacao,
} from "./servidor";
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

const needsCoordination = (s: string) =>
  s === "Em revisão" ||
  s.endsWith("retificação solicitada") ||
  s === "Em retificação · em revisão";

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
    icon: "hourglass_empty",
    label: "Não iniciados",
    lane: "Professor ainda não enviou",
  },
};
const LANES: Stage[] = ["review", "returned", "approved", "delivered", "draft"];
const lookOf = (s: string) => STAGE[stageOf(s)];
const BLOCK_TONES: Tone[] = ["blue", "coral", "yellow", "green", "blue"];

const statusFilaEfetivo = (r: { situacao: string; situacaoNaFila: string; etapaRetificacao?: string | null }) =>
  r.situacao === "Em retificação" && r.etapaRetificacao === "Em revisão"
    ? "Em retificação · em revisão"
    : r.situacaoNaFila;

export function ReportsView({
  personId,
  selected,
}: {
  personId: string;
  selected: boolean;
}) {
  const q = useSearchParams();
  const draft = useDraft("c07-reports", initial);
  const v = { ...initial, ...draft.value };
  const fromCycle = q.get("c") || "";
  const fila = useRelatoriosCoordenacao();
  const ciclosLeitura = useCiclosCoordenacao();

  if (fila.carregando || (fila.erro && fila.dados === undefined)) {
    return (
      <EsperaServidor
        leituras={[fila]}
        title="Revisão de Relatórios"
        label="fila de relatórios"
        profile="coordenacao"
      />
    );
  }

  const todosRelatorios = fila.dados ?? [];
  const cycles = (ciclosLeitura.dados ?? []).filter((c) => c.tipo === "Relatório semestral");
  const cycleId = fromCycle || (v.cycle !== "Todos" ? v.cycle : "");
  const cycle = cycles.find((c) => c.id === cycleId);
  const cycleName = (c: { id: string; nome: string; prazo: string }) =>
    c.nome +
    (cycles.filter((x) => x.nome === c.nome).length > 1 ? " · " + dateLabel(c.prazo) : "");

  const base: ItemFilaRelatorioServidor[] = todosRelatorios.filter(
    (r) => !cycle || cycle.tarefas.some((t) => t.jornadaId === r.jornadaId),
  );
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });

  const query = searchText(v.query);
  const filtered = base.filter(
    (r) =>
      searchText(`${r.pessoaNome} ${r.descricao} ${r.titularNome ?? ""}`).includes(query) &&
      (v.instrument === "Todas" || r.descricao === v.instrument) &&
      (v.teacher === "Todos" || (r.titularNome ?? "") === v.teacher),
  );
  const rows = filtered
    .filter((r) => statusMatches(r.situacaoNaFila, v.tab))
    .sort(
      (a, b) =>
        lookOf(a.situacaoNaFila).order - lookOf(b.situacaoNaFila).order ||
        a.pessoaNome.localeCompare(b.pessoaNome, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const keep: Record<string, string> = cycleId ? { c: cycleId } : {};

  const count: Record<Stage, number> = {
    review: 0,
    returned: 0,
    approved: 0,
    delivered: 0,
    draft: 0,
  };
  for (const r of base) count[stageOf(r.situacaoNaFila)] += 1;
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
      note: plural(count.delivered, "entregue à família", "entregues à família"),
      icon: "task_alt",
      tone: "green",
    },
    {
      label: "Não iniciados",
      value: count.draft,
      note: "Professor ainda não enviou",
      icon: "hourglass_empty",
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

  const currentIdx = selected ? rows.findIndex((x) => x.jornadaId === personId) : -1;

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
            {cycle ? ` no ciclo ${cycle.nome}` : ""} · {count.review} aguardando revisão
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
              Voltar ao ciclo {cycle.nome}
            </PortalLink>
          </div>
        )}
      </ScreenHero>

      {selected && personId ? (
        <ReportDetailServidor
          key={personId}
          jornadaId={personId}
          filaItem={todosRelatorios.find((x) => x.jornadaId === personId)}
          cycleId={cycleId}
          keep={keep}
          prev={currentIdx > 0 ? rows[currentIdx - 1] : undefined}
          next={currentIdx >= 0 ? rows[currentIdx + 1] : undefined}
          onAlterado={() => fila.recarregar()}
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
                    count: filtered.filter((r) => statusMatches(r.situacaoNaFila, key))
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
                      cycle: cycles.find((c) => cycleName(c) === x)?.id || "Todos",
                    })
                  }
                />
                <Pill
                  label="Modalidade"
                  value={v.instrument}
                  options={["Todas", ...uniq(base.map((r) => r.descricao)).sort()]}
                  onChange={(x) => set({ instrument: x })}
                />
                <Pill
                  label="Professor"
                  value={v.teacher}
                  options={[
                    "Todos",
                    ...uniq(base.map((r) => r.titularNome ?? "").filter(Boolean)).sort((a, b) =>
                      a.localeCompare(b, "pt-BR"),
                    ),
                  ]}
                  onChange={(x) => set({ teacher: x })}
                />
              </AdjustPills>
            </div>

            {LANES.map((stage) => {
              const lane = slice.rows.filter((r) => stageOf(r.situacaoNaFila) === stage);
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
                    {lane.map((r) => (
                      <article
                        key={r.jornadaId}
                        className={`lr-row lk-queue-row cr-card tone-${look.tone}`}
                        data-journey={r.jornadaId}
                      >
                        <div className="cr-card-top">
                          <span className="cr-avatar" aria-hidden>
                            {initials(r.pessoaNome)}
                          </span>
                          <div className="cr-card-id">
                            <h4>{r.pessoaNome}</h4>
                            <p>
                              <Icon name="music_note" size={14} />
                              {r.descricao} · {r.nucleoNome}
                            </p>
                          </div>
                        </div>
                        <p className="cr-card-teacher">
                          <Icon name="person" size={14} />
                          <span>{r.titularNome || "Autoria não informada"}</span>
                        </p>
                        <p className="cr-card-foot">
                          <span className={`cr-status tone-${look.tone}`}>
                            <Icon name={look.icon} size={14} />
                            <span>{r.situacaoNaFila}</span>
                          </span>
                          {r.versaoConteudo > 0 && (
                            <span className="cr-card-meta">v{r.versaoConteudo}</span>
                          )}
                        </p>
                        <PortalLink
                          screen="C-07"
                          params={{ j: r.jornadaId, ...keep }}
                          className="cr-card-link"
                        >
                          <span className="visually-hidden">
                            Abrir relatório de {r.pessoaNome}
                          </span>
                          <span className="cr-card-cta" aria-hidden>
                            {stage === "review" ? "Revisar" : "Abrir"}
                          </span>
                          <Icon name="arrow_forward" size={18} />
                        </PortalLink>
                      </article>
                    ))}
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

function ReportDetailServidor({
  jornadaId,
  filaItem,
  cycleId,
  keep,
  prev,
  next,
  onAlterado,
}: {
  jornadaId: string;
  filaItem?: ItemFilaRelatorioServidor;
  cycleId: string;
  keep: Record<string, string>;
  prev?: ItemFilaRelatorioServidor;
  next?: ItemFilaRelatorioServidor;
  onAlterado: () => void;
}) {
  const leitura = useRelatorioCoordenacao(jornadaId);
  const { atuacao } = useAtuacao();
  const [formKey, setFormKey] = useState(0);

  if (leitura.carregando || leitura.erro || !leitura.dados) {
    return (
      <EsperaServidor
        leituras={[leitura]}
        title="Revisão de Relatórios"
        label="relatório"
        profile="coordenacao"
      />
    );
  }

  const r: RelatorioLidoServidor = leitura.dados;
  const nome = r.pessoaNome ?? filaItem?.pessoaNome ?? "Aluno";
  const instrumento = r.descricao ?? filaItem?.descricao ?? "";
  const nucleo = r.nucleoNome ?? filaItem?.nucleoNome ?? "";
  const hasReport = r.versaoConteudo > 0;
  const currentVersion = r.versaoConteudo;
  const st = r.situacao;
  const pending = r.retificacoes.find((x) => x.estado === "Aguardando decisão");
  const rectifying = st === "Em retificação";
  const reviewingRectification = rectifying && r.etapaRetificacao === "Em revisão";
  const formId =
    (reviewingRectification ? "rectified-decision:" : "report-decision:") +
    jornadaId +
    ":" +
    currentVersion;

  const lastReturn = r.decisoes
    .filter((d) =>
      ["Devolvido para ajuste", "Ajuste solicitado na retificação"].includes(d.acao),
    )
    .at(-1);
  const approval = r.decisoes
    .filter((d) => ["Aprovado", "Retificação aprovada"].includes(d.acao))
    .at(-1);

  const cycle =
    filaItem?.ciclos.find((c) => c.id === cycleId) ?? filaItem?.ciclos[0];
  const statusEfetivo = statusFilaEfetivo(r);
  const look = lookOf(statusEfetivo);
  const underReview = st === "Em revisão" || reviewingRectification;
  const priorGuidance =
    underReview && !!lastReturn && lastReturn.versaoConteudo < currentVersion;
  const returnedBlock =
    st === "Ajustes solicitados" || r.etapaRetificacao === "Ajustes solicitados"
      ? r.ajuste?.bloco || ""
      : priorGuidance
        ? lastReturn?.bloco || ""
        : "";

  const pickBlock = (label: string) => {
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
      value: cycle ? cycle.nome : "Sem ciclo vinculado",
      icon: "autorenew",
      tone: "blue",
    },
    {
      label: "Recebida em",
      value: hasReport && r.versoes[0]?.data ? dateLabel(r.versoes[0].data) : "Não enviada",
      icon: "inbox",
      tone: "green",
    },
    {
      label: "Última devolução",
      value: lastReturn ? dateLabel(lastReturn.registradoEm) : "Nenhuma",
      icon: "undo",
      tone: lastReturn ? "coral" : "green",
    },
    {
      label: "Versões",
      value: hasReport
        ? `${plural(r.versoes.length, "versão", "versões")} · atual ${currentVersion}`
        : "Nenhuma",
      icon: "history",
      tone: "yellow",
    },
  ];

  const aposSalvar = () => {
    leitura.recarregar();
    onAlterado();
  };

  return (
    <div className="cr-reader" aria-label={"Relatório aberto: " + nome}>
      <nav className="cr-reader-nav" aria-label="Navegação entre relatórios">
        <PortalLink screen="C-07" params={keep} className="cr-nav-back">
          <Icon name="arrow_back" size={18} />
          Voltar à fila
        </PortalLink>
        <span className="cr-nav-steps">
          {prev && (
            <PortalLink
              screen="C-07"
              params={{ j: prev.jornadaId, ...keep }}
              className="cr-nav-step"
              title={"Relatório anterior: " + prev.pessoaNome}
            >
              <Icon name="chevron_left" size={20} />
              <span className="cr-nav-text">Anterior</span>
            </PortalLink>
          )}
          {next && (
            <PortalLink
              screen="C-07"
              params={{ j: next.jornadaId, ...keep }}
              className="cr-nav-step"
              title={"Próximo relatório: " + next.pessoaNome}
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
            {initials(nome)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">
              {instrumento} · {nucleo}
            </p>
            <h2 className="lr-profile-name">{nome}</h2>
            <p className="ca-sheet-sub">
              Professor autor:{" "}
              {r.versoes[0]?.autorNome ||
                r.titularNome ||
                filaItem?.titularNome ||
                "Autoria não informada"}
            </p>
            <p className="ca-row-chips">
              <span className={`cr-status cr-status--chip tone-${look.tone}`}>
                <Icon name={look.icon} size={14} />
                <span>{statusEfetivo}</span>
              </span>
              {hasReport && (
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

          {!hasReport ? (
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
                  {labels.length} blocos institucionais · versão {currentVersion}
                </small>
              </div>
              {labels.map((label, i) => {
                const returned = returnedBlock === label;
                const val = r.blocos[i] ?? "";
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
                      className={`cr-block-text preserve-lines ${val ? "" : "is-empty"}`}
                    >
                      {val || "Não preenchido nesta versão."}
                    </p>
                    {returned && lastReturn && (
                      <div className="cr-guidance" role="note">
                        <p className="cr-guidance-head">
                          <Icon name="rate_review" size={18} />
                          <strong>Orientação da Coordenação</strong>
                          <small>
                            {lastReturn.autorNome} ·{" "}
                            {dateLabel(lastReturn.registradoEm)} · versão{" "}
                            {lastReturn.versaoConteudo}
                          </small>
                        </p>
                        <blockquote>{lastReturn.comentario}</blockquote>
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
              {hasReport && (
                <span className="ca-chip cr-chip-version">
                  Versão {currentVersion}
                </span>
              )}
            </div>
            {pending && hasReport ? (
              <RecordForm
                id={"rectification-decision:" + jornadaId + ":" + currentVersion}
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
                onSubmit={async (v) => {
                  await enviarApi(`/api/coordenacao/relatorios/${jornadaId}/retificacao/`, {
                    chaveOperacao: novaChave(),
                    versaoEsperada: r.versao,
                    acao: v.action,
                    comentario: v.comment || undefined,
                  });
                  aposSalvar();
                }}
              >
                <div className="rt-request-box cr-request">
                  <p className="lk-note">
                    <strong>Retificação solicitada</strong> em{" "}
                    {dateLabel(pending.solicitadoEm)} sobre a versão{" "}
                    {pending.versaoConteudo} ({st}).
                  </p>
                  <blockquote>{pending.justificativa}</blockquote>
                  <p className="lk-note">
                    Autorizar abre uma nova versão para o professor, que passa
                    por nova análise; a versão aprovada fica no histórico.
                    Recusar mantém o relatório {st}.
                  </p>
                </div>
              </RecordForm>
            ) : hasReport && underReview ? (
              <RecordForm
                key={`${formKey}:${r.versao}`}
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
                onSubmit={async (v) => {
                  await enviarApi(`/api/coordenacao/relatorios/${jornadaId}/decisao/`, {
                    chaveOperacao: novaChave(),
                    versaoEsperada: r.versao,
                    acao: v.action === "Solicitar ajuste" ? "Solicitar ajuste" : "Aprovar",
                    bloco: v.block || undefined,
                    comentario: v.comment || undefined,
                    ...(atuacao ? { atuacao } : {}),
                  });
                  aposSalvar();
                }}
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
                  {!hasReport
                    ? "Aguardando o primeiro envio do professor."
                    : st === "Ajustes solicitados"
                      ? `Ajustes solicitados${lastReturn ? ` em ${dateLabel(lastReturn.registradoEm)}` : ""}${r.ajuste?.bloco ? ` (${r.ajuste.bloco})` : ""}. Aguardando nova versão do professor.`
                      : rectifying
                        ? r.etapaRetificacao === "Ajustes solicitados"
                          ? `Em retificação: ajustes solicitados${r.ajuste?.bloco ? ` (${r.ajuste.bloco})` : ""}. Aguardando nova versão do professor.`
                          : "Retificação autorizada. Aguardando a nova versão do professor."
                        : st === "Retificado"
                          ? `${RECTIFICATION_DONE} Versão ${currentVersion}${approval ? ` aprovada em ${dateLabel(approval.registradoEm)} por ${approval.autorNome}` : ""}.`
                          : `Versão ${currentVersion} aprovada${approval ? ` em ${dateLabel(approval.registradoEm)} por ${approval.autorNome}` : ""}. Conteúdo congelado: uma correção só existe por retificação solicitada pelo professor e autorizada aqui; esta versão permanece no histórico.`}
                </span>
              </p>
            )}
            {r.retificacoes.length > 0 && (
              <details className="rt-history">
                <summary>Retificações ({r.retificacoes.length})</summary>
                <ul>
                  {r.retificacoes.map((ret, n) => (
                    <li key={n}>
                      <strong>{ret.estado}</strong> · versão {ret.versaoConteudo} ·{" "}
                      {dateLabel(ret.solicitadoEm)}: {ret.justificativa}
                      {ret.comentario ? `: ${ret.comentario}` : ""}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          {hasReport && (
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
              <ReportDelivery
                personId={jornadaId}
                coordination
                relatorio={r}
                onSalvo={aposSalvar}
              />
              {st !== "Aprovado" && st !== "Retificado" && (
                <p className="lr-note">
                  <Icon name="info" size={16} />
                  Entrega disponível após a aprovação da versão, pelo perfil autorizado.
                </p>
              )}
            </section>
          )}

          <Fold
            id="lk-versions-title"
            title="Histórico de versões"
            icon="history"
            tone="green"
            count={r.versoes.length}
          >
            {hasReport ? (
              <ol className="ls-history lk-history">
                {r.versoes.map((ver, i) => {
                  const decisoesVersao = r.decisoes.filter(
                    (d) => d.versaoConteudo === ver.versaoConteudo,
                  );
                  return (
                    <li key={ver.versaoConteudo} className={i === 0 ? "is-current" : ""}>
                      <p className="ls-history-meta">
                        <time>Versão {ver.versaoConteudo}</time>
                        <span>{i === 0 ? st : ver.retificacao ? "Retificada" : "Anterior"}</span>
                      </p>
                      <p className="ls-history-author">
                        {ver.autorNome || "Professor"} ·{" "}
                        {ver.data ? dateLabel(ver.data) : "sem data"}
                      </p>
                      {decisoesVersao.map((d, n) => (
                        <p key={n} className="lk-decision-line">
                          <strong>{d.acao}</strong>
                          {d.bloco && d.acao !== "Aprovado" ? " · " + d.bloco : ""}
                          {" · "}
                          {d.autorNome} · {dateLabel(d.registradoEm)}
                          {d.comentario ? ": " + d.comentario : ""}
                        </p>
                      ))}
                      {i > 0 && (
                        <details>
                          <summary>Consultar texto desta versão</summary>
                          <RecordTopics
                            record={{ values: ver.blocos }}
                            labels={labels}
                          />
                        </details>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="lr-empty-inline">Sem versões enviadas.</p>
            )}
          </Fold>

          <PortalLink
            screen="C-05"
            params={{ j: jornadaId }}
            className="lr-card cr-support"
          >
            <span className="cr-card-icon tone-green" aria-hidden>
              <Icon name="folder_open" size={20} />
            </span>
            <span>
              <strong>Dados de apoio</strong>
              Momento Atual e registros da Jornada de {nome}
            </span>
            <Icon name="north_east" size={18} />
          </PortalLink>
        </aside>
      </div>
    </div>
  );
}
