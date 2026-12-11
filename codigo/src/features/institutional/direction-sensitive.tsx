"use client";
/**
 * D-02 · Situações Sensíveis (composição Stitch final, desktop e mobile).
 *
 * Fonte funcional preservada (mesma da D-02 anterior):
 * - situações = pedidos de apoio, criados na P-06 e
 *   conduzidos pela Coordenação (C-02/C-03). O domínio não tem campo de
 *   "situação sensível" nem de encaminhamento à Direção; o recorte padrão
 *   "Atenção institucional" é a mesma regra já aprovada na D-01
 *   (`needsInstitutionalAttention`), e todos os pedidos continuam
 *   consultáveis em "Todos os pedidos";
 * - decisão = `institutional["decision:<id>"]`, gravada por `saveRecord`
 *   (versão, autor, data, `previous` e auditoria da D-04), com os mesmos
 *   cinco campos e o mesmo efeito: só a "Orientação compartilhável" entra no
 *   histórico do pedido (visível ao professor); a fundamentação fica no
 *   registro institucional.
 *
 * Não foram trazidos do Stitch: protocolos "#SIT", "Ciclo II", "Atualizar
 * registros", "sincronizados", "Homologado", "Ativo para deliberação",
 * "Solicitar parecer", "Salvar anotações preliminares", tarefas agendadas,
 * nomes e datas fictícios. Desktop e mobile leem o mesmo pedido e a mesma
 * decisão.
 *
 * Controles v1.6 acrescentados (VIS VT-16), sem reformular a composição:
 * - VC-13 (CT-14): "7. Histórico de Ocorrências Institucionais", com a
 *   seleção da categoria entre as cinco;
 * - VC-14 (CT-15): "6. Impedimento"; com as duas diretoras impedidas, a
 *   situação "Decisão pendente de encaminhamento institucional"; a decisão
 *   fica indisponível à impedida (consulta mantida) e a gravação recusa
 *   (E-PERM);
 * - VC-15 (GOV-06): "Identificar a diretora responsável: Sim / Não" na
 *   orientação compartilhada; padrão Não ("Direção Larmonia").
 * HOI e impedimento: ativação condicionada à validação jurídica (E8 C-01).
 *
 * F2 (10/12/2026): lista em `GET /api/direcao/situacoes/` e situação em
 * `GET /api/direcao/situacoes/{id}/` (decisões com a fundamentação, histórico
 * com a autoria interna, encaminhamentos, impedimentos e se a sessão pode
 * decidir). A decisão vai a `POST …/decisao/`, que aplica as mesmas regras
 * (versão, encaminhamento, orientação compartilhada, GOV-06, CT-15). Datas
 * comparadas com o hoje do servidor.
 */
import {
  SPONTANEOUS_LABEL,
  actOf,
  institutionalDecisionAct,
  natureLine,
} from "@/domain/act-nature";
import { useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { RankedBars, SegmentedBar } from "@/components/organisms/charts";
import { ChartCard, kindColor, Kpi, SectionHead } from "./direction-light";
import { RecordForm, type FormField } from "@/components/organisms/record-form";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { dateLabel } from "@/domain/selectors";
import {
  CLOSED_REPLY,
  actor,
  closed,
  publicLog,
  type Purpose,
} from "@/domain/support";
import {
  PurposeChoice,
  PURPOSE_REQUIRED,
} from "@/components/molecules/purpose-choice";
import {
  orientationSituation,
  responseOf,
  answeredBy,
  complementSituation,
  pertinenceLines,
  resumedAt,
  WITHDRAWN_LABEL,
  isComplementRequest,
  purposeLabel,
  replyTarget,
} from "@/domain/orientation";
import { str, today } from "@/domain/records";
import type { LogEntry, Support } from "@/domain/models";
import { needsInstitutionalAttention } from "@/domain/institutional-overview";
import {
  decisaoComoRegistro,
  situacaoComoSupport,
  type SituacaoServidor,
  type SupportDaSituacao,
} from "@/domain/direcao-servidor";
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustFilters } from "@/components/molecules/adjust-filters";
import { ScreenHero } from "./screen-hero";
import { IDENTIFY, IdentifyChoice } from "./direction-controls";
import {
  ChipsImpedimento,
  DecisaoIndisponivel,
  EncaminhamentosDaDirecao,
  PainelDesignacao,
  PainelImpedimento,
  PainelOcorrencias,
  useSituacaoDirecao,
  useSituacoesDirecao,
} from "./direcao-servidor";
import { EsperaServidor } from "@/features/professor/servidor";
import { PageLoading } from "@/components/molecules/page-loading";
import { shownAuthor, signatureFor } from "@/domain/direction-signature";

type Cut = "atencao" | "decididos" | "todos";
const CUTS: [Cut, string][] = [
  ["atencao", "Atenção institucional"],
  ["decididos", "Com decisão registrada"],
  ["todos", "Todos os pedidos"],
];
const SPECIFIC = "Orientação específica ao professor";
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
/** B2.3: finalidade da orientação no rascunho do formulário (não é campo da decisão). */
const PURPOSE = "__finalidade";
const NO_AUTHOR = "Autoria não informada";
const PROVIDENCE = "Providência solicitada à Coordenação";

/** Carimbo real do registro (data e hora em Fortaleza). */
const when = (at: string) => {
  if (!at) return "Data não informada";
  if (at.length <= 10) return dateLabel(at);
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  return (
    d.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" }) +
    " · " +
    d.toLocaleTimeString("pt-BR", {
      timeZone: "America/Fortaleza",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};
const fold = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/**
 * B2.6: movimentações identificadas pelo ato e pela origem registrados; a
 * atuação da Direção não é atribuída à Coordenação. Sem origem, neutro.
 */
const movementLabel = (l: LogEntry, s?: Support) => {
  const a = s ? actOf(s, l) : undefined;
  const act =
    a && a.act !== "Registro institucional" ? a.act : "Movimentação do pedido";
  return (
    act +
    (l.origin === "direcao"
      ? " · Direção"
      : l.origin === "coordenacao"
        ? " · Coordenação"
        : " · origem não registrada")
  );
};
const entryLabel = (l: LogEntry, s?: Support) =>
  l.kind === "request"
    ? "Pedido registrado"
    : l.kind === "orientation"
      ? "Orientação compartilhada com o professor"
      : l.kind === "teacher-return"
        ? // B2.6.1 · DB26-03: só com a natureza gravada no registro.
          l.returnKind === "atualizacao"
          ? SPONTANEOUS_LABEL
          : "Retorno do professor"
        : movementLabel(l, s);

/** Campos do domínio D-02 (nomes inalterados; só os rótulos explicam o uso). */
const FIELDS: FormField[] = [
  {
    name: "Decisão e justificativa",
    label: "Decisão e fundamentação",
    type: "textarea",
    required: true,
    help: "Registro interno da Direção. Não é enviado ao professor.",
  },
  {
    name: "Responsável pela continuidade",
    label: "Responsável pela continuidade",
    type: "text",
    required: true,
    // B2.6.1 · DB26-02-b: esclarecimento aprovado (alternativa A ratificada).
    help: "Informe o responsável pelo acompanhamento desta providência na Coordenação. A atuação direta da Direção ocorre pelos fluxos institucionais próprios.",
  },
  {
    name: "Próxima revisão",
    label: "Prazo · próxima revisão",
    type: "date",
    required: true,
  },
  {
    name: PROVIDENCE,
    label: PROVIDENCE,
    type: "textarea",
    required: false,
    help: "Opcional. Preenchida, gera um encaminhamento à Coordenação, que confirma o recebimento e registra as providências. Escreva só o que a Coordenação precisa executar: a fundamentação acima não é compartilhada. Em branco, um encaminhamento já aberto continua como está.",
  },
  {
    name: "Compartilhamento",
    // DV-04: rótulo visível; o nome do campo no domínio não muda.
    label: "Compartilhamento com o professor",
    options: ["Somente equipe autorizada", SPECIFIC],
    required: true,
  },
  {
    name: "Orientação compartilhável",
    label: "Orientação compartilhável com o professor",
    type: "textarea",
    required: false,
    help: "Entra no histórico do pedido e fica visível ao professor da Jornada.",
    when: (v) => v.Compartilhamento === SPECIFIC,
  },
];

function Section({
  n,
  icon,
  title,
  aside,
  children,
  className = "",
}: {
  n: number;
  icon: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`dg-card ${className}`} aria-label={title}>
      <div className="dg-card-head">
        <span className="dg-card-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <h2>
          <span className="m-only">{n}. </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Grupos da linha do tempo, na mesma ordem e cor da faixa de cada pedido. */
const ROW_GROUPS = [
  { tone: "coral", label: "Pedem atenção", icon: "priority_high" },
  { tone: "green", label: "Com decisão", icon: "gavel" },
  { tone: "blue", label: "Em acompanhamento", icon: "pending_actions" },
  { tone: "neutral", label: "Encerrados", icon: "inventory_2" },
] as const;

const PRIORITY_ORDER = ["Urgente", "Alta", "Regular", "A definir"];

/** Cor da faixa do cartão: atenção, decisão registrada, encerrado ou em curso. */
const rowToneOf = (s: SupportDaSituacao, now: string) =>
  closed(s)
    ? "neutral"
    : needsInstitutionalAttention(s, now)
      ? "coral"
      : s.decisao
        ? "green"
        : "blue";

/** Hoje do servidor (sem resposta: a data de referência). */
function useHoje() {
  return useHojeServidor()?.iso ?? today;
}

export function DirectionSensitive() {
  const lista = useSituacoesDirecao();
  const now = useHoje();
  const params = useSearchParams();
  const [selected, setSelected] = useState(params.get("s") || "");
  const [cut, setCut] = useState<Cut>("atencao");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);
  const espera = EsperaServidor({
    leituras: [lista],
    title: "Situações Sensíveis",
    label: "Carregando as situações",
    profile: "direcao",
  });
  if (espera) return espera;
  const supports = lista.situacoes;

  const inCut = (s: SupportDaSituacao) =>
    cut === "atencao"
      ? needsInstitutionalAttention(s, now)
      : cut === "decididos"
        ? !!s.decisao
        : true;
  const counts = Object.fromEntries(
    CUTS.map(([k]) => [
      k,
      supports.filter((s) =>
        k === "atencao"
          ? needsInstitutionalAttention(s, now)
          : k === "decididos"
            ? !!s.decisao
            : true,
      ).length,
    ]),
  ) as Record<Cut, number>;
  const base = supports.filter(inCut);
  const states = [...new Set(base.map((s) => s.state))].sort();
  const q = fold(query.trim());
  const rows = base.filter(
    (s) =>
      (!status || s.state === status) &&
      (!q ||
        fold([s.pessoaNome, s.kind, s.responsible].join(" ")).includes(q)),
  );
  const support = supports.find((s) => s.id === selected);
  const rowTone = (s: SupportDaSituacao) => rowToneOf(s, now);

  // Leitura de relance (só contagens dos próprios pedidos).
  const open = supports.filter((s) => !closed(s));
  const overdue = open.filter((s) => !!s.deadline && s.deadline < now).length;
  const byActor = (a: string) => open.filter((s) => actor(s) === a).length;
  const withTeacher = byActor("Aguardando professor");
  const byPriority = PRIORITY_ORDER.map((p) => ({
    label: p === "A definir" ? "Não definida" : p,
    value: open.filter((s) => (s.coordPriority || "A definir") === p).length,
  })).filter((d) => d.value > 0);
  const kinds = [...new Set(open.map((s) => s.kind))]
    .map((k) => ({ label: k, value: open.filter((s) => s.kind === k).length }))
    .sort((a, b) => b.value - a.value);

  const choose = (id: string) => {
    setSelected(id);
    requestAnimationFrame(() => {
      const el = detailRef.current;
      if (!el) return;
      el.scrollTop = 0;
      if (window.matchMedia("(max-width: 1150px)").matches)
        el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    });
  };

  return (
    <div className="dg-page dv">
      <ScreenHero
        className="di-screen-hero dv-hero"
        title={
          <>
            Situações Sensíveis
            <span className="dg-count">{rows.length} no recorte</span>
          </>
        }
        lead="Contexto, responsabilidade e decisões institucionais conduzidas com respeito às pessoas e às suas Jornadas."
      >
        <p className="dv-hero-period">
          <Icon name="policy" size={16} />
          <span>Direção · Deliberação institucional</span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <PortalLink screen="C-02" className="tv-btn tv-btn-primary">
            <Icon name="support" size={18} />
            Central de pedidos
          </PortalLink>
        </div>
      </ScreenHero>

      <section className="dv-kpis" aria-label="Resumo dos pedidos">
        <Kpi
          icon="notifications_active"
          tone="coral"
          value={counts.atencao}
          label="Em atenção institucional"
          note="Prioridade alta, urgente ou prazo vencido"
        />
        <Kpi
          icon="gavel"
          tone="green"
          value={counts.decididos}
          label="Com decisão registrada"
          note="Decisões da Direção nesta base"
        />
        <Kpi
          icon="support"
          tone="blue"
          value={open.length}
          label={open.length === 1 ? "Pedido em aberto" : "Pedidos em aberto"}
          note={`${counts.todos} no total, com os encerrados`}
        />
        <Kpi
          icon="event_busy"
          tone="yellow"
          value={overdue}
          label="Com prazo vencido"
          note="Prazo da coordenação já passou"
        />
      </section>

      <section className="dv-section" aria-labelledby="dg-charts">
        <SectionHead
          id="dg-charts"
          icon="bar_chart"
          tone="blue"
          title="Como estão os pedidos"
        />
        <div className="dv-charts is-wide">
          <ChartCard
            id="dg-ch-kind"
            tone="blue"
            title="Pedidos em aberto por tipo"
            sub={plural(open.length, "pedido em aberto", "pedidos em aberto")}
          >
            {kinds.length ? (
              <RankedBars
                caption="Pedidos em aberto por tipo"
                data={kinds}
                tone="blue"
              />
            ) : (
              <p className="dv-chart-empty">Nenhum pedido em aberto.</p>
            )}
          </ChartCard>
          <ChartCard
            id="dg-ch-prio"
            tone="coral"
            title="Prioridade e próximo passo"
            sub={plural(open.length, "pedido em aberto", "pedidos em aberto")}
          >
            {open.length ? (
              <div className="dv-chart-split">
                <div className="dv-chart-part">
                  <h4>Prioridade da coordenação</h4>
                  <RankedBars
                    caption="Pedidos em aberto por prioridade da coordenação"
                    data={byPriority}
                    tone="coral"
                  />
                </div>
                <div className="dv-chart-part">
                  <h4>Com quem está</h4>
                  <SegmentedBar
                    percent={false}
                    caption="Pedidos em aberto por próximo responsável"
                    data={[
                      {
                        key: "coordenacao",
                        label: "Com a Coordenação",
                        value: open.length - withTeacher,
                      },
                      {
                        key: "professor",
                        label: "Aguardando professor",
                        value: withTeacher,
                      },
                    ]}
                  />
                </div>
              </div>
            ) : (
              <p className="dv-chart-empty">Nenhum pedido em aberto.</p>
            )}
          </ChartCard>
        </div>
      </section>

      <section
        className="dv-board au-board tone-coral"
        aria-labelledby="dg-list-title"
      >
        <div className="dv-board-head au-head">
          <div className="au-head-row">
            <SectionHead
              id="dg-list-title"
              icon="list_alt"
              tone="coral"
              title="Situações"
              count={rows.length}
            />
          </div>
          <div className="au-tools ct-adjust-host">
            <label className="dg-search au-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">
                Buscar por aluno, assunto ou responsável
              </span>
              <input
                type="search"
                value={query}
                placeholder="Buscar por aluno, assunto ou responsável"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <AdjustFilters id="ds-adjust">
              <Dropdown
                label="Recorte"
                icon="tune"
                keepMounted
                value={cut}
                onChange={(k) => {
                  setCut(k);
                  setStatus("");
                }}
                options={CUTS.map(([k, label]) => ({
                  value: k,
                  label: `${label} (${counts[k]})`,
                }))}
              />
              <Dropdown
                label="Situação"
                icon="filter_list"
                value={status}
                allValue=""
                onChange={setStatus}
                options={[
                  { value: "", label: "Todas as situações" },
                  ...states.map((x) => ({ value: x, label: x })),
                ]}
              />
            </AdjustFilters>
          </div>
          <p className="dg-cut-note au-cut-note">
            <Icon name="info" size={14} />
            {cut === "atencao"
              ? "Pedidos abertos com prioridade da coordenação urgente ou alta, ou com prazo vencido. É um recorte de leitura, não uma classificação."
              : cut === "decididos"
                ? "Pedidos com decisão institucional registrada nesta sessão."
                : "Todos os pedidos de apoio, inclusive encerrados, para consulta do histórico."}
          </p>
        </div>
        <div className="dg-layout dv-board-body au-body">
          <section
            className="dg-list au-list au-timeline"
            aria-label="Situações"
          >
            {rows.length ? (
              ROW_GROUPS.map((g) => ({
                ...g,
                items: rows.filter((s) => rowTone(s) === g.tone),
              }))
                .filter((g) => g.items.length)
                .map((g) => (
                  <div className="au-tl-day" key={g.tone}>
                    <h3 className="au-tl-date" data-group={g.tone}>
                      <Icon name={g.icon} size={14} />
                      {g.label} · {g.items.length}
                    </h3>
                    <ol className="au-tl">
                      {g.items.map((s) => {
                        const d = s.decisao;
                        const hot =
                          s.coordPriority === "Urgente" ||
                          s.coordPriority === "Alta";
                        const late =
                          !d &&
                          !!s.deadline &&
                          s.deadline < now &&
                          !closed(s);
                        return (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="au-tl-item"
                              data-kc={kindColor(s.kind)}
                              aria-pressed={s.id === selected}
                              data-support={s.id}
                              onClick={() => choose(s.id)}
                            >
                              <span className="au-tl-icon" aria-hidden>
                                <Icon name={g.icon} size={20} />
                              </span>
                              <span className="au-tl-card">
                                <span className="au-tl-top">
                                  <span className="au-tl-kind">{s.state}</span>
                                  {s.coordPriority &&
                                    s.coordPriority !== "A definir" && (
                                      <span
                                        className="au-phase"
                                        data-tone={hot ? "coral" : "neutral"}
                                      >
                                        Prioridade{" "}
                                        {s.coordPriority.toLowerCase()}
                                      </span>
                                    )}
                                  {d && (
                                    <span
                                      className="au-phase"
                                      data-tone="green"
                                    >
                                      Decisão registrada
                                    </span>
                                  )}
                                  <ChipsImpedimento
                                    impedidas={s.impedidas.length}
                                    situacaoInstitucional={
                                      s.situacaoInstitucional
                                    }
                                  />
                                </span>
                                <strong className="au-tl-title">
                                  {s.kind}
                                </strong>
                                <span className="au-tl-scope">
                                  {s.pessoaNome
                                    ? `${s.pessoaNome} · ${s.descricao}`
                                    : "Jornada não encontrada"}
                                </span>
                                <span className="au-tl-meta">
                                  <Icon name="person_outline" size={14} />
                                  {s.docente
                                    ? "Pedido de "
                                    : "Primeiro registro: "}
                                  {s.docente || NO_AUTHOR}
                                  {s.aberturaEm
                                    ? " · " +
                                      when(s.aberturaEm).split(" · ")[0]
                                    : ""}
                                </span>
                                <span className="au-tl-meta">
                                  <Icon name="badge" size={14} />
                                  {s.responsible
                                    ? "Coordenação: " + s.responsible
                                    : "Sem responsável informado"}
                                </span>
                                <span
                                  className="au-tl-next"
                                  data-late={late || undefined}
                                >
                                  <Icon
                                    name={late ? "warning" : "event_upcoming"}
                                    size={14}
                                  />
                                  {d && d.proximaRevisao
                                    ? "Próxima revisão da Direção: " +
                                      dateLabel(d.proximaRevisao)
                                    : s.deadline
                                      ? (s.deadline < now
                                          ? "Prazo da coordenação vencido em "
                                          : "Prazo da coordenação: ") +
                                        dateLabel(s.deadline)
                                      : "Sem prazo registrado"}
                                </span>
                              </span>
                              {s.id === selected && (
                                <span className="visually-hidden">
                                  Situação selecionada · detalhes abaixo
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))
            ) : (
              <div className="dg-empty" role="status">
                <strong>Nenhuma situação nesta seleção</strong>
                <p>
                  Não há situações institucionais correspondentes aos filtros
                  utilizados.
                </p>
              </div>
            )}
          </section>

          <div
            className="dg-detail"
            ref={detailRef}
            tabIndex={-1}
            aria-label="Situação selecionada"
          >
            {support ? (
              <Detail
                key={support.id}
                pedidoId={support.id}
                now={now}
                onChange={lista.recarregar}
              />
            ) : (
              <div className="dg-empty dg-empty--detail">
                <Icon name="touch_app" size={28} />
                <strong>Selecione uma situação</strong>
                <p>
                  Consulte seu contexto, seus encaminhamentos e seu histórico.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Detail({
  pedidoId,
  now,
  onChange,
}: {
  pedidoId: string;
  now: string;
  onChange: () => void;
}) {
  const leitura = useSituacaoDirecao(pedidoId);
  if (leitura.dados === undefined)
    return (
      <div className="dg-empty dg-empty--detail" role="status">
        {leitura.erro ? (
          <>
            <Icon name="error" size={28} />
            <strong>Não foi possível abrir a situação</strong>
            <p>{leitura.erro}</p>
          </>
        ) : (
          <PageLoading label="Carregando a situação" />
        )}
      </div>
    );
  return (
    <DetailBody
      sit={leitura.dados!}
      now={now}
      onChange={() => {
        leitura.recarregar();
        onChange();
      }}
    />
  );
}

function DetailBody({
  sit,
  now,
  onChange,
}: {
  sit: SituacaoServidor;
  now: string;
  onChange: () => void;
}) {
  const support = situacaoComoSupport(sit);
  const author =
    sit.diretoras.find((d) => d.id === sit.eu)?.nome || "Direção";
  const versions = sit.decisoes.map(decisaoComoRegistro);
  const current = versions[0];
  const first = support.log[0];
  const pub = publicLog(support);
  const internal = support.log.length - pub.length;
  const chave = useRef(novaChave());
  const orientations = pub.filter((l) => l.kind === "orientation");
  const history = [
    ...versions.map((v) => ({
      at: str(v.at),
      author: str(v.author) || NO_AUTHOR,
      title: "Decisão institucional · versão " + str(v.version),
      text: [
        str(v["Compartilhamento"]),
        str(v["Responsável pela continuidade"]) &&
          "Responsável: " + str(v["Responsável pela continuidade"]),
        str(v["Próxima revisão"]) &&
          "Próxima revisão: " + dateLabel(str(v["Próxima revisão"])),
      ]
        .filter(Boolean)
        .join(" · "),
      restricted: str(v["Decisão e justificativa"]),
      kind: "direction",
      nature: natureLine(institutionalDecisionAct(str(v.author))),
    })),
    ...pub.map((l) => ({
      at: str(l.at),
      author: str(l.author) || NO_AUTHOR,
      // B2.5.1 · DB25-01: pedido de complemento e envio vinculado identificados.
      title: complementSituation(support, l)
        ? "Pedido de complemento ao professor · " +
          (complementSituation(support, l) === "Sem efeito"
            ? WITHDRAWN_LABEL
            : complementSituation(support, l)) +
          (resumedAt(support, l)
            ? " · Retomada em " + when(resumedAt(support, l))
            : "")
        : l.kind === "teacher-return" &&
            answeredBy(support, l) &&
            isComplementRequest(answeredBy(support, l)!)
          ? "Complemento do professor · pedido de " +
            when(str(answeredBy(support, l)!.at))
          : entryLabel(l, support),
      // B2.5: motivo da reabertura junto da decisão (DI-04 B).
      text:
        str(l.text) +
        (str(l.reason) ? " · Motivo da reabertura: " + str(l.reason) : "") +
        // B2.6.1 · DB26-01: avaliação registrada na reabertura.
        pertinenceLines(support, l)
          .map((t) => " · Pertinência: " + t)
          .join(""),
      restricted: "",
      kind: str(l.kind) || "coordination",
      nature: natureLine(actOf(support, l)),
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const reviewDate = current ? str(current["Próxima revisão"]) : "";
  // CT-15: impedimento atinge só decidir, aprovar e encerrar o mérito
  // (o servidor informa e confere de novo na gravação).
  const decides = sit.podeDecidir;

  const historyBody = (
    <>
      <ol className="dg-timeline">
        {history.map((h, i) => (
          <li key={i} data-kind={h.kind}>
            <p className="dg-tl-head">
              <strong>{h.title}</strong>
              <span>{when(h.at)}</span>
            </p>
            <p className="dg-tl-author">{h.author}</p>
            {/* B2.6: natureza e competência do ato (DI-01). */}
            <p className="dg-tl-nature">{h.nature}</p>
            {h.text && <p>{h.text}</p>}
            {h.restricted && (
              <p className="dg-restricted-text">
                <Icon name="lock" size={14} />
                <span>Fundamentação (restrita à Direção): {h.restricted}</span>
              </p>
            )}
          </li>
        ))}
      </ol>
      {!history.length && (
        <p className="dg-muted">Nenhum registro no histórico deste pedido.</p>
      )}
      {internal > 0 && (
        <p className="dg-muted">
          {internal}{" "}
          {internal === 1
            ? "registro interno da Coordenação não é exibido"
            : "registros internos da Coordenação não são exibidos"}{" "}
          aqui (restritos à Coordenação, consultáveis na C-03).
        </p>
      )}
    </>
  );

  return (
    <>
      <div className="dg-selected">
        <span className="dg-card-icon" aria-hidden>
          <Icon name="verified_user" size={20} />
        </span>
        <div>
          <p className="dg-eyebrow">Situação selecionada</p>
          <h2 className="dg-selected-title">{support.kind}</h2>
          <p className="dg-selected-chips">
            <span className="di-status di-tone--primary">{support.state}</span>
            <span
              className={`di-status ${current ? "di-tone--secondary" : "dg-tone--neutral"}`}
            >
              {current
                ? "Decisão institucional registrada · versão " +
                  str(current.version)
                : "Sem decisão institucional registrada"}
            </span>
            <ChipsImpedimento
              impedidas={sit.impedimentos.length}
              situacaoInstitucional={sit.situacaoInstitucional}
              total={sit.diretoras.length}
            />
          </p>
        </div>
      </div>

      <Section n={1} icon="subject" title="Contexto da situação">
        <dl className="dg-facts">
          <div>
            <dt>Assunto</dt>
            <dd>{support.kind}</dd>
          </div>
          <div>
            <dt>Origem</dt>
            <dd>
              Pedido de apoio · Central da Coordenação (C-02/C-03) ·{" "}
              {first?.kind === "request"
                ? "registrado por "
                : "primeiro registro: "}
              {str(first?.author) || NO_AUTHOR}
            </dd>
          </div>
          <div>
            <dt>Jornada</dt>
            <dd>
              {sit.pessoaNome
                ? `${sit.pessoaNome} · ${sit.descricao} · titular atual: ${sit.titular || "não informado"}`
                : "Jornada não encontrada"}
            </dd>
          </div>
          <div>
            <dt>Abertura</dt>
            <dd>{first ? when(str(first.at)) : "Data não informada"}</dd>
          </div>
          <div>
            <dt>Responsável na Coordenação</dt>
            <dd>{support.responsible || "Não informado"}</dd>
          </div>
          <div>
            <dt>Prioridade e prazo da coordenação</dt>
            <dd>
              {(support.coordPriority || "A definir") +
                " · " +
                (support.deadline
                  ? dateLabel(support.deadline)
                  : "sem prazo registrado")}
            </dd>
          </div>
        </dl>
        <h3 className="dg-sub">Descrição registrada no pedido</h3>
        <p className="dg-narrative">
          {support.context || "Sem descrição registrada."}
        </p>
        {support.strategies?.length > 0 && (
          <>
            <h3 className="dg-sub">Estratégias já tentadas pelo professor</h3>
            <ul className="dg-bullets">
              {support.strategies.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section n={2} icon="folder_open" title="Registros relacionados">
        <ul className="dg-links">
          <li>
            <PortalLink
              screen="C-03"
              params={{ j: support.person, s: support.id }}
              className="dg-link"
            >
              <Icon name="forum" size={20} />
              <span>
                <strong>Pedido na Coordenação (C-03)</strong>
                <small>
                  {pub.length}{" "}
                  {pub.length === 1 ? "movimentação" : "movimentações"} no
                  histórico do pedido
                </small>
              </span>
              <Icon name="chevron_right" size={18} />
            </PortalLink>
          </li>
          {sit.singularAtivo && (
            <li>
              <PortalLink
                screen="C-11"
                params={{ j: support.person }}
                className="dg-link"
              >
                <Icon name="psychology" size={20} />
                <span>
                  <strong>Acompanhamento Singular ativo (C-11)</strong>
                  <small>
                    Conteúdo restrito: consultar na Coordenação. Não é copiado
                    para esta tela.
                  </small>
                </span>
                <Icon name="chevron_right" size={18} />
              </PortalLink>
            </li>
          )}
          {sit.trocas > 0 && (
            <li>
              <PortalLink
                screen="C-14"
                params={{ j: support.person }}
                className="dg-link"
              >
                <Icon name="swap_horiz" size={20} />
                <span>
                  <strong>Trocas e substituições da Jornada (C-14)</strong>
                  <small>
                    {sit.trocas} {sit.trocas === 1 ? "registro" : "registros"}
                  </small>
                </span>
                <Icon name="chevron_right" size={18} />
              </PortalLink>
            </li>
          )}
        </ul>
        <p className="dg-muted">
          <Icon name="lock" size={14} />
          <span>
            O Portal não registra anexos, laudos, pareceres externos nem
            documentos jurídicos.
          </span>
        </p>
      </Section>

      <Section
        n={3}
        icon="gavel"
        title="Decisão da Direção"
        aside={
          current ? (
            <span className="dg-pill">Versão {str(current.version)}</span>
          ) : undefined
        }
        className="dg-decision"
      >
        {current && (
          <p className="dg-muted">
            Decisão vigente registrada por {str(current.author) || NO_AUTHOR} em{" "}
            {when(str(current.at))}. Um novo registro cria a versão{" "}
            {Number(current.version || 0) + 1} e preserva as anteriores.
          </p>
        )}
        <DecisaoIndisponivel sit={sit} action="Decisão da Direção" />
        {decides && (
          <RecordForm
            key={support.id + ":" + sit.versaoDecisao}
            id={
              "institutional:decision:" +
              support.id +
              ":" +
              str(current?.version)
            }
            fields={FIELDS}
            submit="Conferir decisão institucional"
            reviewTitle="Conferir decisão institucional"
            initial={{
              Compartilhamento: "Somente equipe autorizada",
              "Responsável pela continuidade": "Coordenação",
              ...Object.fromEntries(
                Object.entries(current || {}).filter(
                  ([, v]) => typeof v === "string",
                ),
              ),
              // Nunca pré-preenchida: evita recriar encaminhamento por engano.
              [PROVIDENCE]: "",
            }}
            insert={{
              after: "Orientação compartilhável",
              render: (v, set) => (
                <>
                  <PurposeChoice
                    name={"purpose-d02-" + support.id}
                    value={v[PURPOSE] || ""}
                    closedRequest={closed(support)}
                    help="A resposta do professor vai para a Coordenação, que acompanha o pedido. A origem continua identificada como Direção."
                    onChange={(p) => set({ [PURPOSE]: p })}
                    after={
                      <PurposeAfter support={support} purpose={v[PURPOSE]} />
                    }
                  />
                  {/* VC-15 · GOV-06: assinatura da resposta (padrão Não). */}
                  <IdentifyChoice
                    name={"identify-d02-" + support.id}
                    value={v[IDENTIFY] || ""}
                    author={author}
                    onChange={(c) => set({ [IDENTIFY]: c })}
                  />
                </>
              ),
            }}
            validate={(v) =>
              v.Compartilhamento !== SPECIFIC
                ? ""
                : !v[PURPOSE]
                  ? PURPOSE_REQUIRED
                  : closed(support) && v[PURPOSE] === "reply"
                    ? CLOSED_REPLY
                    : ""
            }
            reviewExtra={(v) =>
              v.Compartilhamento === SPECIFIC && v[PURPOSE] ? (
                <div className="topic">
                  <h3>Finalidade da orientação</h3>
                  <p>
                    {v[PURPOSE] === "reply"
                      ? "Requer resposta · resposta à Coordenação"
                      : "Informativa"}
                  </p>
                  <h3>Assinatura exibida</h3>
                  <p>{signatureFor(v[IDENTIFY], author)}</p>
                </div>
              ) : null
            }
            onSubmit={async (values) => {
              // A finalidade pertence à orientação, não à decisão (B2.3).
              const { [PURPOSE]: chosen, [IDENTIFY]: identify, ...v } = values;
              const purpose =
                chosen === "reply" || chosen === "info"
                  ? (chosen as Purpose)
                  : undefined;
              const especifica = v.Compartilhamento === SPECIFIC;
              // ESC-41: decisão versionada; encaminhamento (só a
              // providência) e orientação compartilhada (GOV-06) no servidor.
              await enviarApi(`/api/direcao/situacoes/${support.id}/decisao/`, {
                chaveOperacao: chave.current,
                versaoEsperada: sit.versaoDecisao,
                fundamentacao: v["Decisão e justificativa"] ?? "",
                responsavel: v["Responsável pela continuidade"] ?? "",
                proximaRevisao: v["Próxima revisão"] ?? "",
                providencia: v[PROVIDENCE] ?? "",
                compartilhamento: v.Compartilhamento ?? "",
                ...(especifica
                  ? {
                      orientacao: v["Orientação compartilhável"] ?? "",
                      ...(purpose ? { finalidade: purpose } : {}),
                      ...(identify ? { identificar: identify } : {}),
                      historicoEsperado: sit.historicoEsperado,
                    }
                  : {}),
              });
              chave.current = novaChave();
            }}
            onSaved={onChange}
          />
        )}
        <p className="dg-muted">Registrado como {author}.</p>
      </Section>

      <Section n={4} icon="event_note" title="Encaminhamentos">
        {current ? (
          <dl className="dg-facts">
            <div>
              <dt>Responsável pela continuidade</dt>
              <dd>
                {str(current["Responsável pela continuidade"]) ||
                  "Não informado"}
              </dd>
            </div>
            <div>
              <dt>Prazo · próxima revisão</dt>
              <dd>
                {reviewDate
                  ? dateLabel(reviewDate) +
                    (reviewDate < now ? " · vencida" : "")
                  : "Não informado"}
              </dd>
            </div>
            <div>
              <dt>Compartilhamento com o professor</dt>
              <dd>{str(current["Compartilhamento"]) || "Não informado"}</dd>
            </div>
          </dl>
        ) : (
          <p className="dg-muted">
            Nenhum encaminhamento da Direção registrado para esta situação.
          </p>
        )}
        <EncaminhamentosDaDirecao
          list={sit.encaminhamentosDominio}
          hoje={now}
          onDone={onChange}
        />
        <h3 className="dg-sub">Orientações compartilhadas com o professor</h3>
        {orientations.length ? (
          <ul className="dg-orientations">
            {orientations
              .slice()
              .reverse()
              .map((l, i) => (
                <li key={i}>
                  <p>{l.text}</p>
                  <small>
                    {shownAuthor(l) || NO_AUTHOR}
                    {shownAuthor(l) !== l.author && l.author
                      ? " · autoria interna: " + l.author
                      : ""}{" "}
                    · {when(str(l.at))}
                  </small>
                  {purposeLabel(l) && (
                    <p className="op-line op-line-sm">
                      <strong>{purposeLabel(l)}</strong>
                      {orientationSituation(support, l) ===
                      "Aguardando resposta"
                        ? " · Aguardando resposta do professor"
                        : ""}
                      {orientationSituation(support, l) === "Respondida"
                        ? " · Respondida em " +
                          when(str(responseOf(support, l)!.at))
                        : ""}
                      {orientationSituation(support, l) === "Sem efeito"
                        ? " · " + WITHDRAWN_LABEL
                        : ""}
                      {resumedAt(support, l)
                        ? " · Retomada em " + when(resumedAt(support, l))
                        : ""}
                      {replyTarget(l) ? " · resposta à " + replyTarget(l) : ""}
                    </p>
                  )}
                  {/* B2.4: retorno vinculado a esta orientação, para consulta. */}
                  {responseOf(support, l) && (
                    <details className="op-answer">
                      <summary>Consultar o retorno do professor</summary>
                      <p>{str(responseOf(support, l)!.text)}</p>
                      <small>
                        {str(responseOf(support, l)!.author) || NO_AUTHOR} ·{" "}
                        {when(str(responseOf(support, l)!.at))}
                        {replyTarget(responseOf(support, l)!)
                          ? " · destinatário: " +
                            replyTarget(responseOf(support, l)!)
                          : ""}
                      </small>
                    </details>
                  )}
                </li>
              ))}
          </ul>
        ) : (
          <p className="dg-muted">Nenhuma orientação compartilhada.</p>
        )}
      </Section>

      <Section
        n={5}
        icon="history"
        title="Histórico institucional"
        className="d-only"
      >
        {historyBody}
      </Section>
      <details className="dg-card dg-history-m m-only">
        <summary className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="history" size={20} />
          </span>
          <h2>5. Histórico institucional</h2>
          <span className="dg-pill">{history.length}</span>
        </summary>
        {historyBody}
      </details>

      <PainelImpedimento
        sit={sit}
        rota={`/api/direcao/situacoes/${sit.pedidoId}/impedimento/`}
        id={"support:" + sit.pedidoId}
        n={6}
        onDone={onChange}
      />
      <PainelOcorrencias pedidoId={support.id} hoje={now} n={7} />
      <PainelDesignacao sit={sit} hoje={now} n={8} onDone={onChange} />
    </>
  );
}

/** DV-08: efeito da finalidade escolhida, antes do registro. */
function PurposeAfter({
  support,
  purpose,
}: {
  support: Support;
  purpose?: string;
}) {
  if (purpose !== "reply" && purpose !== "info") return null;
  return (
    <p className="op-after">
      Situação após registro:{" "}
      {purpose === "reply" ? (
        <>
          <strong>&quot;Orientação disponível&quot;</strong>, com o próximo
          passo do professor. A orientação fica{" "}
          <strong>&quot;Aguardando resposta&quot;</strong>.
        </>
      ) : closed(support) ? (
        <>
          o pedido continua <strong>encerrado</strong> (&quot;{support.state}
          &quot;). A orientação aparece ao professor como{" "}
          <strong>&quot;Informativa&quot;</strong>.
        </>
      ) : (
        <>
          <strong>inalterada</strong> (&quot;{support.state}&quot;), com o mesmo
          próximo passo. A orientação aparece ao professor como{" "}
          <strong>&quot;Informativa&quot;</strong>.
        </>
      )}
    </p>
  );
}
