"use client";
/**
 * D-04 · Auditoria Institucional (composição Stitch final, desktop e mobile).
 *
 * Consulta, sem gravar nada, as duas fontes existentes
 * (`auditEntries` em `domain/institutional-overview.ts`): registros
 * institucionais versionados e eventos pedagógicos simples. Não é auditoria
 * imutável nem autenticada. Não há exportação (AUD-23), formulário, edição ou
 * correção de registros. Autoria ausente aparece como "Autoria não
 * informada" (AUD-22). Registros de formação mostram só metadados (decisão
 * E1); conteúdo restrito da D-02 e da D-03 só no detalhe. Desktop e mobile
 * leem a mesma lista e o mesmo registro selecionado.
 *
 * VT-19 (D-PD-06; EN-32): abaixo da consulta, o bloco "Eventos do Singular e
 * da C-03" lista os eventos referenciais da auditoria central (ato, data,
 * autoria e origem, sem conteúdo), com o caminho para a tela de origem. É
 * composição dentro da D-04, sem tela nova.
 *
 * Layout leve (09/12/2026, pedido do usuário): lista em linhas finas
 * agrupadas por dia e detalhe em propriedades (rótulo · valor), sem cartões
 * numerados. Mesmas informações e regras de antes.
 *
 * F2 (10/12/2026): `GET /api/direcao/auditoria/` (só a Direção). Registros
 * versionados da Direção (decisões da D-02 e configurações da D-05), lidos
 * das próprias tabelas e montados pela mesma `auditEntries`; eventos da
 * auditoria central do servidor, só referenciais (ato, autoria, data). O
 * bloco VT-19 lê os eventos do pedido de apoio e do Singular da mesma fonte.
 */
import { Dropdown } from "@/components/molecules/dropdown";
import { DatePicker } from "@/components/molecules/date-picker";
import { AdjustFilters } from "@/components/molecules/adjust-filters";
import { ScreenHero } from "./screen-hero";
import { useRef, useState, type ReactNode } from "react";
import { useLeitura } from "@/infrastructure/api-portal";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { EsperaServidor } from "@/features/professor/servidor";
import { today } from "@/domain/records";
import {
  eventoCentral,
  eventoComoEntrada,
  registrosDaAuditoria,
  type AuditoriaServidor,
} from "@/domain/direcao-servidor";
import type { CentralAuditEvent } from "@/domain/central-audit";
import type { PortalState, Support } from "@/domain/models";
import { SegmentedBar } from "@/components/organisms/charts";
import {
  byDay,
  ChartCard,
  kindColor,
  screenName,
  withoutCodes,
  Kpi,
  Fact as Prop,
  SectionHead,
  SheetTitle,
  timeLabel,
} from "./direction-light";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { dateLabel } from "@/domain/selectors";
import { obj, str } from "@/domain/records";
import {
  auditEntries,
  changedFields,
  concessionPhase,
  recordFields,
  type AuditEntry,
} from "@/domain/institutional-overview";
import { CentralAuditBlock } from "./direction-controls";

const NO_AUTHOR = "Autoria não informada";
type Source = "" | "registro" | "evento";
const when = (at: string) => {
  if (!at) return "Data não informada";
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
const sourceLabel = (e: AuditEntry) =>
  e.source === "registro" ? "Registro institucional" : "Evento pedagógico";

const NOTICE =
  "Consulta dos registros versionados da Direção e dos eventos da auditoria central do servidor (ato, autoria e data, sem conteúdo). Nada é gravado nesta tela.";
const SOURCES: [Source, string][] = [
  ["", "Todas as fontes"],
  ["registro", "Registros institucionais"],
  ["evento", "Eventos pedagógicos"],
];
/**
 * Nomes em português dos campos gravados com nome interno em inglês (ex.:
 * publicações do mural). Campos já em português aparecem como estão.
 */
const FIELD_LABELS: Record<string, string> = {
  action: "Ação",
  audience: "Público",
  category: "Categoria",
  comment: "Comentário",
  cta: "Texto do botão",
  date: "Data",
  deadline: "Prazo",
  decision: "Decisão",
  description: "Descrição",
  destination: "Destino do botão",
  edition: "Edição",
  end: "Término",
  focus: "Foco",
  group: "Grupo",
  image: "Imagem",
  justification: "Justificativa",
  kind: "Tipo",
  link: "Link",
  name: "Nome",
  next: "Próximo passo",
  note: "Observação",
  nucleus: "Núcleo",
  objective: "Objetivo",
  order: "Ordem de exibição",
  other: "Outro",
  owner: "Responsável",
  period: "Período",
  person: "Pessoa",
  place: "Local",
  priority: "Prioridade",
  reason: "Motivo",
  role: "Papel",
  scope: "Escopo",
  start: "Início",
  status: "Situação",
  summary: "Resumo",
  support: "Apoio",
  text: "Texto",
  time: "Horário",
  title: "Título",
  type: "Tipo",
};
const fieldLabel = (k: string) => FIELD_LABELS[k] || k;
/** Ícone de cada tipo de registro (linha do tempo da lista). */
const KIND_ICON: Record<string, string> = {
  "Publicação do mural": "campaign",
  "Decisão institucional": "gavel",
  "Concessão extraordinária": "key",
  "Ocorrência institucional": "report",
  Impedimento: "block",
  "Configuração institucional": "settings",
  "Conferência administrativa": "fact_check",
  "Registro técnico": "build",
  "Registro de formação": "school",
  Acesso: "login",
  "Encaminhamento institucional": "forward",
};
const kindIcon = (k: string) => KIND_ICON[k] || "music_note";
/**
 * Título próprio do registro (ex.: "Recital Larmonia 2026"), para as linhas
 * não ficarem iguais. Só de registro com conteúdo exibível e campo não
 * restrito: formação e restritos nunca aparecem na lista.
 */
const ownTitle = (e: AuditEntry) => {
  if (e.source !== "registro" || e.origin.content === "metadata") return "";
  for (const k of ["title", "Título"])
    if (!e.origin.restrictedFields.includes(k) && str(e.record[k]))
      return str(e.record[k]);
  return "";
};
/** Cor da linha: a categoria do registro (ex.: Recital), senão o tipo. */
const entryColor = (e: AuditEntry) =>
  kindColor(
    str(e.record?.category) || str(e.record?.Categoria) || e.origin.kind,
  );
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

type KindRow = {
  label: string;
  value: number;
  current: number;
  previous: number;
  events: number;
  noAuthor: number;
  last: string;
};
/** Resumo por tipo: total, versões, eventos, sem autoria e último carimbo. */
function kindSummary(all: AuditEntry[]): KindRow[] {
  const map = new Map<string, KindRow>();
  for (const e of all) {
    const k = e.origin.kind;
    const r = map.get(k) || {
      label: k,
      value: 0,
      current: 0,
      previous: 0,
      events: 0,
      noAuthor: 0,
      last: "",
    };
    r.value++;
    if (e.source === "evento") r.events++;
    else if (e.isCurrent) r.current++;
    else r.previous++;
    if (!e.author) r.noAuthor++;
    if (e.at > r.last) r.last = e.at;
    map.set(k, r);
  }
  return [...map.values()].sort(
    (a, b) => b.value - a.value || a.label.localeCompare(b.label),
  );
}

/** Tipos visíveis antes de "Ver todos": o cartão para num tamanho padrão. */
const KIND_LIMIT = 5;

/**
 * Registros por tipo: a altura acompanha o número de tipos (um tipo, uma
 * linha) até o tamanho padrão; cada linha traz a parte do total e o resumo
 * de versões, eventos, autoria e último registro.
 */
function KindList({ rows, total }: { rows: KindRow[]; total: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, KIND_LIMIT);
  const rest = rows.length - KIND_LIMIT;
  return (
    <div className="au-kinds">
      <ul>
        {shown.map((r) => {
          const parts = [
            r.current && plural(r.current, "vigente", "vigentes"),
            r.previous &&
              plural(r.previous, "versão anterior", "versões anteriores"),
            r.events && plural(r.events, "evento", "eventos"),
            r.noAuthor && `${r.noAuthor} sem autoria`,
            r.last && `último em ${dateLabel(r.last)}`,
          ].filter(Boolean);
          return (
            <li
              key={r.label}
              className="au-kind"
              data-kc={kindColor(r.label)}
              style={{ ["--f" as string]: total ? r.value / total : 0 }}
            >
              <span className="au-kind-top">
                <strong>
                  <span className="au-dot" aria-hidden />
                  {r.label}
                </strong>
                <span className="au-kind-n">
                  {r.value}
                  <small> de {total}</small>
                </span>
              </span>
              <span className="au-kind-track" aria-hidden>
                <span className="au-kind-bar" />
              </span>
              <span className="au-kind-meta">{parts.join(" · ")}</span>
            </li>
          );
        })}
      </ul>
      {rest > 0 && (
        <button
          type="button"
          className="au-kinds-more"
          aria-expanded={all}
          onClick={() => setAll(!all)}
        >
          {all ? "Mostrar menos" : `Ver mais ${plural(rest, "tipo", "tipos")}`}
          <Icon name={all ? "expand_less" : "expand_more"} size={18} />
        </button>
      )}
    </div>
  );
}

export function DirectionAudit() {
  const leitura = useLeitura<AuditoriaServidor>("/api/direcao/auditoria/");
  const hoje = useHojeServidor()?.iso ?? today;
  const [selected, setSelected] = useState("");
  const [source, setSource] = useState<Source>("");
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);
  const espera = EsperaServidor({
    leituras: [leitura],
    title: "Auditoria Institucional",
    label: "Carregando a auditoria",
    profile: "direcao",
  });
  if (espera) return espera;
  const dados = leitura.dados!;
  const { institutional, supports } = registrosDaAuditoria(dados);
  const all = [
    ...auditEntries({ supports, institutional, events: [] } as unknown as PortalState),
    ...dados.eventos.map(eventoComoEntrada),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const central = dados.eventos
    .map(eventoCentral)
    .filter((e): e is CentralAuditEvent => !!e);

  const kinds = [...new Set(all.map((e) => e.origin.kind))].sort();
  const q = fold(query.trim());
  const rows = all.filter(
    (e) =>
      (!source || e.source === source) &&
      (!kind || e.origin.kind === kind) &&
      (!from || e.at.slice(0, 10) >= from) &&
      (!to || e.at.slice(0, 10) <= to) &&
      (!q ||
        fold(
          [e.title, e.subtitle, e.origin.area, e.author || NO_AUTHOR].join(" "),
        ).includes(q)),
  );
  // Sem escolha explícita, o registro mais recente da seleção fica aberto
  // (padrão do Stitch); desktop e mobile mostram o mesmo.
  const current = rows.find((e) => e.id === selected) || rows[0];
  const count = (s: Source) => all.filter((e) => !s || e.source === s).length;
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

  // Leitura de relance: só contagens das duas fontes existentes.
  const records = all.filter((e) => e.source === "registro");
  const previous = records.filter((e) => !e.isCurrent).length;
  const events = all.length - records.length;
  const noAuthor = all.filter((e) => !e.author).length;
  const byKind = kindSummary(all);

  return (
    <div className="dg-page dz-page dv">
      <ScreenHero
        className="di-screen-hero dv-hero"
        title="Auditoria Institucional"
        lead="Rastreabilidade das decisões e dos registros que sustentam a continuidade institucional. Não é instrumento de avaliação individual."
      >
        <p className="dv-hero-period">
          <Icon name="policy" size={16} />
          <span>Direção · Registros e decisões</span>
        </p>
        <p className="dv-hero-note">
          <Icon name="shield" size={16} />
          <span>{NOTICE}</span>
        </p>
      </ScreenHero>

      <section className="dv-kpis" aria-label="Resumo dos registros">
        <Kpi
          icon="description"
          tone="blue"
          value={records.length}
          label="Registros institucionais"
          note={plural(
            records.length - previous,
            "versão vigente",
            "versões vigentes",
          )}
        />
        <Kpi
          icon="history"
          tone="green"
          value={previous}
          label={
            previous === 1
              ? "Versão anterior preservada"
              : "Versões anteriores preservadas"
          }
          note="Cada alteração gera nova versão"
        />
        <Kpi
          icon="music_note"
          tone="yellow"
          value={events}
          label={events === 1 ? "Evento pedagógico" : "Eventos pedagógicos"}
          note="Registros simples, sem versões"
        />
        <Kpi
          icon="person_off"
          tone="coral"
          value={noAuthor}
          label="Sem autoria registrada"
          note="Mostrados sem nome atribuído"
        />
      </section>

      <section className="dv-section" aria-labelledby="dz-charts">
        <SectionHead
          id="dz-charts"
          icon="bar_chart"
          tone="blue"
          title="O que foi registrado"
        />
        <div className="dv-charts is-wide au-charts">
          <ChartCard
            id="dz-ch-kind"
            tone="blue"
            title="Registros por tipo"
            sub={`${plural(all.length, "registro", "registros")} em ${plural(byKind.length, "tipo", "tipos")}`}
          >
            {byKind.length ? (
              <KindList rows={byKind} total={all.length} />
            ) : (
              <p className="dv-chart-empty">Nenhum registro ainda.</p>
            )}
          </ChartCard>
          <ChartCard
            id="dz-ch-source"
            tone="yellow"
            title="Fonte, versão e autoria"
            sub={plural(all.length, "registro", "registros")}
          >
            {all.length ? (
              <div className="dv-chart-split">
                <div className="dv-chart-part">
                  <h4>Fonte e versão</h4>
                  <SegmentedBar
                    percent={false}
                    caption="Registros por fonte e versão"
                    data={[
                      {
                        key: "vigente",
                        label: "Versão vigente",
                        value: records.length - previous,
                      },
                      {
                        key: "anterior",
                        label: "Versão anterior",
                        value: previous,
                      },
                      {
                        key: "evento",
                        label: "Evento pedagógico",
                        value: events,
                      },
                    ]}
                  />
                </div>
                <div className="dv-chart-part">
                  <h4>Autoria</h4>
                  <SegmentedBar
                    percent={false}
                    caption="Registros com e sem autoria registrada"
                    data={[
                      {
                        key: "comautor",
                        label: "Com autoria",
                        value: all.length - noAuthor,
                      },
                      {
                        key: "semautor",
                        label: "Sem autoria",
                        value: noAuthor,
                      },
                    ]}
                  />
                </div>
              </div>
            ) : (
              <p className="dv-chart-empty">Nenhum registro ainda.</p>
            )}
          </ChartCard>
        </div>
      </section>

      <section
        className="dv-board au-board tone-blue"
        aria-labelledby="dz-list-title"
      >
        <div className="dv-board-head au-head">
          <div className="au-head-row">
            <SectionHead
              id="dz-list-title"
              icon="manage_search"
              tone="blue"
              title="Registros"
              count={rows.length}
              countLabel="registros"
            />
          </div>
          <div className="au-tools ct-adjust-host">
            <label className="dg-search au-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">
                Buscar por registro, origem, Jornada ou autoria
              </span>
              <input
                type="search"
                value={query}
                placeholder="Buscar por registro, origem, Jornada ou autoria"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <AdjustFilters id="dau-adjust">
              <Dropdown
                label="Fonte"
                icon="tune"
                value={source}
                allValue=""
                onChange={(k) => setSource(k as Source)}
                options={SOURCES.map(([k, label]) => ({
                  value: k,
                  label: `${label} (${count(k)})`,
                }))}
              />
              <Dropdown
                label="Tipo"
                icon="filter_list"
                value={kind}
                allValue=""
                onChange={setKind}
                options={[
                  { value: "", label: "Todos os tipos" },
                  ...kinds.map((x) => ({ value: x, label: x })),
                ]}
              />
            </AdjustFilters>
            <div className="au-dates" role="group" aria-label="Período">
              <label>
                <span>De</span>
                <DatePicker
                  label="De"
                  value={from}
                  onChange={setFrom}
                  placeholder="Qualquer data"
                  clearable
                  reference={hoje}
                  referenceLabel="Hoje"
                />
              </label>
              <label>
                <span>Até</span>
                <DatePicker
                  label="Até"
                  value={to}
                  onChange={setTo}
                  placeholder="Qualquer data"
                  clearable
                  reference={hoje}
                  referenceLabel="Hoje"
                />
              </label>
            </div>
          </div>
          <p className="au-count">
            {rows.length} {rows.length === 1 ? "registro" : "registros"} nesta
            consulta · datas dos carimbos de cada registro
          </p>
        </div>
        <div className="dg-layout dv-board-body au-body">
          <section
            className="dg-list au-list au-timeline"
            aria-label="Registros"
          >
            {rows.length ? (
              byDay(rows, (e) => e.at).map((g) => (
                <div className="au-tl-day" key={g.day}>
                  <h3 className="au-tl-date">
                    <Icon name="calendar_today" size={14} />
                    {g.day}
                  </h3>
                  <ol className="au-tl">
                    {g.rows.map((e) => {
                      const own = ownTitle(e);
                      return (
                        <li key={e.id}>
                          <button
                            type="button"
                            className="au-tl-item"
                            data-kc={entryColor(e)}
                            aria-pressed={current?.id === e.id}
                            data-entry={e.id}
                            onClick={() => choose(e.id)}
                          >
                            <span className="au-tl-icon" aria-hidden>
                              <Icon name={kindIcon(e.origin.kind)} size={20} />
                            </span>
                            <span className="au-tl-card">
                              <span className="au-tl-top">
                                <span className="au-tl-kind">
                                  {own ? e.title : e.origin.kind}
                                </span>
                                {e.source === "registro" && e.versions > 1 && (
                                  <span className="au-ver">
                                    v{e.version}
                                    {!e.isCurrent && " · anterior"}
                                  </span>
                                )}
                                {timeLabel(e.at) && (
                                  <span className="au-tl-time">
                                    {timeLabel(e.at)}
                                  </span>
                                )}
                              </span>
                              <strong className="au-tl-title">
                                {own || e.title}
                              </strong>
                              <span className="au-tl-meta">
                                <Icon name="person_outline" size={14} />
                                {e.subtitle && !own ? e.subtitle + " · " : ""}
                                {e.author || NO_AUTHOR}
                              </span>
                            </span>
                            {current?.id === e.id && (
                              <span className="visually-hidden">
                                Registro selecionado · detalhes abaixo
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
                <strong>Nenhum registro nesta seleção</strong>
                <p>
                  Não há registros ou eventos disponíveis no Portal para os
                  filtros utilizados.
                </p>
              </div>
            )}
          </section>

          <div
            className="dg-detail"
            ref={detailRef}
            tabIndex={-1}
            aria-label="Registro selecionado"
          >
            {current ? (
              <Detail
                e={current}
                all={all}
                supports={supports}
                onSelect={choose}
              />
            ) : (
              <div className="dg-empty dg-empty--detail">
                <Icon name="touch_app" size={28} />
                <strong>Selecione um registro</strong>
                <p>
                  Consulte sua origem, sua autoria, suas versões e seu
                  histórico.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
      <CentralAuditBlock events={central} />
    </div>
  );
}

/**
 * Conteúdo registrado como prévia: categoria em etiqueta, título em
 * destaque, descrição em parágrafo, textos longos em blocos e o restante em
 * mini-cartões. Todos os campos aparecem uma vez, com o selo de restrito.
 */
function ContentDoc({
  fields,
  restricted,
}: {
  fields: [string, string][];
  restricted: (k: string) => ReactNode;
}) {
  const pick = (keys: string[]) => fields.find(([k]) => keys.includes(k));
  const cat = pick(["category", "Categoria"]);
  const head = pick(["title", "Título"]);
  const lead = pick(["description", "Descrição"]);
  const used = new Set([cat, head, lead].filter(Boolean).map((f) => f![0]));
  const rest = fields.filter(([k]) => !used.has(k));
  const long = rest.filter(([, v]) => v.length > 70);
  const short = rest.filter(([, v]) => v.length <= 70);
  return (
    <div className="au-doc">
      {(cat || head || lead) && (
        <div className="au-doc-head">
          {cat && (
            <span className="au-doc-cat">
              <span className="visually-hidden">{fieldLabel(cat[0])}: </span>
              {cat[1] || "Não informado"}
              {restricted(cat[0])}
            </span>
          )}
          {head && (
            <h4 className="au-doc-title">
              <span className="visually-hidden">{fieldLabel(head[0])}: </span>
              {head[1] || "Não informado"}
              {restricted(head[0])}
            </h4>
          )}
          {lead && (
            <p className="au-doc-lead">
              <span className="visually-hidden">{fieldLabel(lead[0])}: </span>
              {lead[1] || "Não informado"}
              {restricted(lead[0])}
            </p>
          )}
        </div>
      )}
      {long.length > 0 && (
        <dl className="au-doc-long">
          {long.map(([k, v]) => (
            <div key={k}>
              <dt>
                {fieldLabel(k)}
                {restricted(k)}
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {short.length > 0 && (
        <dl className="au-doc-tiles">
          {short.map(([k, v]) => (
            <div key={k}>
              <dt>
                {fieldLabel(k)}
                {restricted(k)}
              </dt>
              <dd>{v || "Não informado"}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Detail({
  e,
  all,
  supports,
  onSelect,
}: {
  e: AuditEntry;
  all: AuditEntry[];
  supports: Support[];
  onSelect: (id: string) => void;
}) {
  const o = e.origin;
  const versions = all
    .filter((x) => x.source === "registro" && x.key === e.key)
    .sort((a, b) => b.version - a.version);
  const vigente = versions[0]?.record || {};
  const changes = changedFields(e.record, e.previous);
  const fields = recordFields(e.record);
  const support =
    e.key.startsWith("decision:") &&
    supports.find((s) => s.id === e.key.slice(9));
  const restricted = (k: string) =>
    o.restrictedFields.includes(k) && (
      <span className="au-restricted">
        <Icon name="lock" size={12} />
        Restrito à Direção
      </span>
    );
  return (
    <article className="au-sheet" data-kc={entryColor(e)}>
      <header className="dg-selected au-sheet-head">
        <p className="au-eyebrow">
          <span className="au-dot" aria-hidden />
          {sourceLabel(e)} ·{" "}
          {e.source === "registro"
            ? `versão ${e.version} de ${e.versions}${e.isCurrent ? " · vigente" : ""}`
            : "sem versões"}
        </p>
        <h2 className="dg-selected-title">{ownTitle(e) || e.title}</h2>
        {(ownTitle(e) || e.subtitle) && (
          <p className="au-sub">
            {ownTitle(e)
              ? e.title + (e.subtitle ? " · " + e.subtitle : "")
              : e.subtitle}
          </p>
        )}
      </header>

      <section className="au-block" aria-label="Identificação do registro">
        <SheetTitle icon="fingerprint" tone="blue">
          Identificação
        </SheetTitle>
        <dl className="au-facts">
          <Prop icon="person_outline" tone="blue" label="Autoria">
            {e.author || NO_AUTHOR}
          </Prop>
          <Prop icon="schedule" tone="yellow" label="Data e hora">
            {when(e.at)}
          </Prop>
          {/* B2.6: área da tela, distinta da origem institucional do ato. */}
          <Prop icon="folder_open" tone="green" label="Área do registro">
            {withoutCodes(o.area)}
          </Prop>
          <Prop icon="gavel" tone="orange" label="Natureza do ato">
            {e.act
              ? (e.act.nature || "Natureza não informada") +
                (e.act.act !== e.act.nature ? " · " + e.act.act : "")
              : "Não classificada nesta etapa"}
          </Prop>
          <Prop
            icon="account_balance"
            tone="olive"
            label="Origem institucional"
          >
            {e.act
              ? e.act.origin || "Origem não registrada"
              : "Não registrada neste tipo de registro"}
          </Prop>
          <Prop icon="verified_user" tone="coral" label="Competência exercida">
            {e.act ? e.act.competence : "Não registrada neste tipo de registro"}
          </Prop>
        </dl>
        <p className="au-note">
          <Icon name="info" size={14} />
          <span>
            Autoria registrada pelo servidor, a partir da sessão autenticada.
          </span>
        </p>
      </section>

      <section className="au-block" aria-label="Conteúdo registrado">
        <SheetTitle icon="article" tone="green">
          Conteúdo registrado
        </SheetTitle>
        {o.content === "metadata" ? (
          <p className="au-note">
            <Icon name="lock" size={14} />
            <span>
              Conteúdo não exibido na Auditoria: registro de formação ou com
              dado pessoal. Consulte no módulo de origem, conforme o
              compartilhamento definido lá.
            </span>
          </p>
        ) : e.source === "evento" ? (
          <div className="au-doc">
            <p className="au-doc-lead">
              {e.text || "Sem descrição registrada."}
            </p>
          </div>
        ) : fields.length ? (
          <ContentDoc fields={fields} restricted={restricted} />
        ) : (
          <p className="au-note">Sem campos registrados.</p>
        )}
      </section>

      {e.source === "registro" && (
        <section className="au-block" aria-label="Alterações e versões">
          <SheetTitle icon="history" tone="orange">
            Versões
            <span className="au-badge">{e.versions}</span>
          </SheetTitle>
          {!Object.keys(e.previous).length ? (
            <p className="au-note">
              Registro original: não há versão anterior.
            </p>
          ) : o.content === "metadata" ? (
            <p className="au-note">
              {changes.length}{" "}
              {changes.length === 1 ? "campo alterado" : "campos alterados"} em
              relação à versão {Number(e.version) - 1}; conteúdo não exibido.
            </p>
          ) : changes.length ? (
            <ul className="au-changes" aria-label="Alterações nesta versão">
              {changes.map((c) => (
                <li key={c.field}>
                  <strong>
                    {fieldLabel(c.field)}
                    {restricted(c.field)}
                  </strong>
                  <span className="au-change">
                    <span className="au-before">
                      <span className="visually-hidden">Antes: </span>
                      {c.before || "vazio"}
                    </span>
                    <Icon name="arrow_forward" size={14} />
                    <span className="au-after">
                      <span className="visually-hidden">Depois: </span>
                      {c.after || "vazio"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="au-note">
              Nenhum campo mudou em relação à versão anterior.
            </p>
          )}
          <ol className="au-versions">
            {versions.map((v) => (
              <li key={v.id} aria-current={v.id === e.id || undefined}>
                <span className="au-v-dot" aria-hidden />
                <span className="au-v-main">
                  <strong>
                    Versão {v.version}
                    {v.isCurrent ? " · vigente" : ""}
                    {v.version === 1 ? " · registro original" : ""}
                  </strong>
                  <span>
                    {v.author || NO_AUTHOR} · {when(v.at)}
                  </span>
                </span>
                {v.id === e.id ? (
                  <span className="au-v-here">Em consulta</span>
                ) : (
                  <button
                    type="button"
                    className="au-v-open"
                    onClick={() => onSelect(v.id)}
                  >
                    Consultar esta versão
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {e.key.startsWith("decision:") && (
        <section
          className="au-block"
          aria-label="Situação atual e encaminhamentos"
        >
          <SheetTitle icon="flag" tone="coral">
            Situação atual
          </SheetTitle>
          <dl className="au-facts">
            <Prop icon="flag" tone="coral" label="Situação do pedido">
              {support ? support.state : "Pedido não encontrado"}
            </Prop>
            <Prop
              icon="badge"
              tone="blue"
              label="Responsável pela continuidade"
            >
              {str(vigente["Responsável pela continuidade"]) || "Não informado"}
            </Prop>
            <Prop icon="event" tone="yellow" label="Próxima revisão">
              {str(vigente["Próxima revisão"])
                ? dateLabel(str(vigente["Próxima revisão"]))
                : "Não informada"}
            </Prop>
            <Prop icon="share" tone="green" label="Encaminhamento">
              {str(vigente["Compartilhamento"]) || "Não informado"}
            </Prop>
          </dl>
        </section>
      )}
      {e.key.startsWith("access:") && (
        <section
          className="au-block"
          aria-label="Situação atual e encaminhamentos"
        >
          <SheetTitle icon="flag" tone="coral">
            Situação atual
          </SheetTitle>
          <dl className="au-facts">
            <Prop
              icon="flag"
              tone="coral"
              label="Situação na data de referência"
            >
              {concessionPhase(obj(vigente))}
            </Prop>
            <Prop icon="date_range" tone="yellow" label="Vigência registrada">
              {(str(vigente["Início"])
                ? dateLabel(str(vigente["Início"]))
                : "Início não informado") +
                " a " +
                (str(vigente["Expiração"])
                  ? dateLabel(str(vigente["Expiração"]))
                  : "término não registrado")}
            </Prop>
          </dl>
        </section>
      )}

      {(o.screen || (e.source === "evento" && e.members.length === 1)) && (
        <div className="au-links">
          {o.screen && (
            <PortalLink screen={o.screen} params={o.params} className="au-link">
              <Icon name="open_in_new" size={18} />
              <span>Consultar na tela de origem</span>
              <small>{withoutCodes(o.area)}</small>
            </PortalLink>
          )}
          {e.source === "evento" && e.members.length === 1 && (
            <PortalLink
              screen="C-05"
              params={{ j: e.members[0] }}
              className="au-link"
            >
              <Icon name="route" size={18} />
              <span>Ver a Jornada em {screenName("C-05")}</span>
              <small>Coordenação · {e.subtitle}</small>
            </PortalLink>
          )}
        </div>
      )}
      <p className="au-note au-foot">
        <Icon name="visibility" size={14} />
        <span>
          A Auditoria só consulta: não registra decisões, não altera concessões
          nem corrige registros históricos.
        </span>
      </p>
    </article>
  );
}
