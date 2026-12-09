"use client";
/**
 * D-01 · Visão Institucional (composição Stitch final, desktop e mobile).
 *
 * Só lê o estado real do protótipo (`domain/institutional-overview.ts`).
 * Layout leve de 08/12/2026 (largura total, cartões com propriedades,
 * quadro de atenção em lista e galeria com capa), no mesmo espírito das
 * telas do professor.
 * Desktop e mobile leem os mesmos objetos; muda só a composição. Nada aqui
 * grava, delibera ou troca de perfil: decisões ficam na D-02 e o trabalho
 * pedagógico na Coordenação (C-01 a C-14), aberta com `acting=direcao` para
 * que a autoria continue sendo da Direção.
 *
 * Não foram trazidos do Stitch: números de alunos, percentuais, semana do
 * ciclo, barra de andamento, local "Teatro Carlos Gomes", contagens de
 * inscritos, fotos, nome "Helena Albuquerque", "Sessão Diretiva Ativa",
 * "Protocolo de Deliberação Ativo", filtro por ciclo e impressão. Não há fonte
 * para eles ou eles declarariam algo que o protótipo não garante.
 */
import type { ReactNode } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { ScreenHero } from "./screen-hero";
import { PortalLink } from "@/components/atoms/portal-link";
import { forwardingStatus, forwardings, isOpen } from "@/domain/forwarding";
import { Icon } from "@/components/atoms/icon";
import { dateLabel } from "@/domain/selectors";
import { str, today } from "@/domain/records";
import {
  attentionItems,
  decisionCount,
  levelingSummary,
  offerSummary,
  openCycles,
  panorama,
  periodOf,
  recitalSummary,
  reportSummary,
  supportSummary,
  type AttentionItem,
} from "@/domain/institutional-overview";

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const kindIcon = {
  support: "support",
  transition: "swap_horiz",
  singular: "psychology",
  // VC-17 (CT-18): demanda devolvida sem coordenador vigente no núcleo.
  attribution: "assignment_late",
} as const;
type Tone = "blue" | "coral" | "yellow" | "green" | "neutral";
const kindTone: Record<AttentionItem["kind"], Tone> = {
  support: "coral",
  transition: "blue",
  singular: "yellow",
  attribution: "coral",
};
/** Frase completa por tipo (singular e plural), lida por leitores de tela. */
const kindPhrase: Record<AttentionItem["kind"], readonly [string, string]> = {
  support: ["pedido de apoio", "pedidos de apoio"],
  transition: ["troca ou substituição", "trocas ou substituições"],
  singular: ["revisão Singular", "revisões Singular"],
  attribution: [
    "demanda pendente de atribuição institucional",
    "demandas pendentes de atribuição institucional",
  ],
};
const kindLabel: Record<AttentionItem["kind"], string> = {
  support: "Pedidos de apoio",
  transition: "Trocas e substituições",
  singular: "Revisões Singular",
  attribution: "Atribuição institucional",
};

/** Cabeçalho de seção no padrão leve (ícone em tom suave, título e apoio). */
function SectionHead({
  id,
  icon,
  tone,
  title,
  count,
  lead,
  aside,
}: {
  id: string;
  icon: string;
  tone: Tone;
  title: string;
  count?: number;
  lead?: string;
  aside?: ReactNode;
}) {
  return (
    <div className={`di-head tone-${tone}`}>
      <span className="di-head-icon" aria-hidden>
        <Icon name={icon} size={20} />
      </span>
      <div className="di-head-text">
        <h2 id={id}>
          {title}
          {count !== undefined && (
            <span className="di-count" aria-label={`${count} situações`}>
              {count}
            </span>
          )}
        </h2>
        {lead && <p className="d-only">{lead}</p>}
      </div>
      {aside && <span className="di-head-aside">{aside}</span>}
    </div>
  );
}

type Prop = readonly [label: string, value: ReactNode, strong?: boolean];

/** Lista de propriedades "rótulo · valor", no estilo de página do Notion. */
function Props({ items }: { items: readonly Prop[] }) {
  return (
    <dl className="di-props">
      {items.map(([label, value, strong]) => (
        <div key={label} className={strong ? "is-strong" : undefined}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Card({
  label,
  icon,
  tone,
  value,
  props,
  children,
}: {
  label: string;
  icon: string;
  tone: Tone;
  value: ReactNode;
  props: readonly Prop[];
  children?: ReactNode;
}) {
  return (
    <article className={`di-stat tone-${tone}`}>
      <div className="di-stat-head">
        <span className="di-stat-icon" aria-hidden>
          <Icon name={icon} size={18} />
        </span>
        <h3>{label}</h3>
      </div>
      <p className="di-stat-value">{value}</p>
      <Props items={props} />
      {children}
    </article>
  );
}

function Meta({ item }: { item: AttentionItem }) {
  return (
    <ul className="di-att-meta">
      {item.person && (
        <li>
          <Icon name="person_outline" size={16} />
          <span>
            Jornada: {item.person.name} · {item.person.instrument}
          </span>
        </li>
      )}
      <li>
        <Icon name="source" size={16} />
        <span>Origem: {item.origin}</span>
      </li>
      {item.responsible && (
        <li>
          <Icon name="badge" size={16} />
          <span>
            {item.kind === "transition" || item.kind === "attribution"
              ? ""
              : "Com: "}
            {item.responsible}
          </span>
        </li>
      )}
      {item.decision && (
        <li>
          <Icon name="gavel" size={16} />
          <span>{item.decision}</span>
        </li>
      )}
    </ul>
  );
}

function AttentionCard({ item }: { item: AttentionItem }) {
  const tone = kindTone[item.kind];
  return (
    <article className="di-att" data-kind={item.kind} data-tone={tone}>
      <span className="di-att-icon" aria-hidden>
        <Icon name={kindIcon[item.kind]} size={18} />
      </span>
      <div className="di-att-body">
        <p className="di-att-origin m-only">{item.origin}</p>
        <div className="di-att-title">
          <h3>{item.title}</h3>
          <span className="di-status">{item.status}</span>
        </div>
        <div className="d-only">
          <Meta item={item} />
        </div>
      </div>
      <div className="di-att-side">
        {item.milestone && (
          <p className="di-att-milestone">
            <Icon name="event_upcoming" size={16} />
            <span>{item.milestone}</span>
          </p>
        )}
        <details className="di-att-more m-only">
          <summary>Detalhes</summary>
          <Meta item={item} />
        </details>
        <PortalLink
          screen={item.screen}
          params={item.params}
          className="di-action"
        >
          <span>{item.action}</span>
          <span className="visually-hidden">
            {" · " + item.title + (item.person ? " · " + item.person.name : "")}
          </span>
          <Icon name="chevron_right" size={18} />
        </PortalLink>
      </div>
    </article>
  );
}

export function DirectionHome() {
  const { state } = usePortal();
  const pano = panorama(state);
  const attention = attentionItems(state);
  const decisions = decisionCount(state);
  // Encaminhamentos (B2.2): contagem derivada dos próprios encaminhamentos,
  // distinta de pedido aberto e de decisão registrada.
  const forwardingsOpen = forwardings(state).filter(isOpen).length;
  const forwardingsBack = forwardings(state).filter(
    (f) => forwardingStatus(f) === "Devolvido à Direção",
  ).length;
  const cycles = openCycles(state);
  const reports = reportSummary(state);
  const leveling = levelingSummary(state);
  const support = supportSummary(state);
  const recital = recitalSummary(state);
  const offers = offerSummary(state);
  const period = periodOf();
  const byKind = (k: AttentionItem["kind"]) =>
    attention.filter((a) => a.kind === k).length;
  const attentionParts = (
    ["support", "transition", "singular", "attribution"] as const
  ).map((k) => [k, byKind(k)] as const);
  const overdueCycles = cycles.filter(
    (c) => c.deadlineState === "vencido",
  ).length;
  const offersUpcoming = offers.reduce((n, o) => n + o.upcoming, 0);
  const recitalIndications = recital.reduce((n, r) => n + r.indications, 0);
  const nextCycle = cycles.find((c) => c.deadlineState !== "vencido");
  return (
    <div className="di-home">
      <ScreenHero
        className="di-screen-hero"
        title="Visão institucional"
        lead="Uma visão integrada das Jornadas, dos acompanhamentos e das decisões que sustentam a experiência Larmonia."
      >
        <p className="di-eyebrow">
            <span className="di-chip di-chip--primary">
              <Icon name="policy" size={14} />
              <span>Direção · {period}</span>
            </span>
            <span className="di-chip di-chip--neutral">
              <Icon name="info" size={14} />
              <span>Demonstração sem autenticação</span>
            </span>
          </p>
        <p className="di-notice">
          <Icon name="shield" size={18} />
          <span>
            Leitura dos registros desta sessão do navegador, com data de
            referência {dateLabel(today)}. O protótipo não tem autenticação nem
            controle de acesso no servidor: conteúdo restrito não deve ser usado
            com pessoas reais até existir backend.
          </span>
        </p>
      </ScreenHero>

      <section className="di-section" aria-labelledby="di-panorama">
        <SectionHead
          id="di-panorama"
          icon="dashboard"
          tone="blue"
          title="Panorama vigente"
          lead="O que está em andamento na escola neste período, lido dos registros vigentes."
          aside={period}
        />
        <div className="di-stats">
          <Card
            label="Jornadas em acompanhamento"
            icon="auto_stories"
            tone="blue"
            value={plural(pano.journeys, "Jornada", "Jornadas")}
            props={[
              ["Pessoas", pano.persons],
              ["Com titular registrado", `${pano.withTeacher} de ${pano.journeys}`, true],
              ...(pano.testRecords > 0
                ? ([["Registros de teste", pano.testRecords]] as const)
                : []),
            ]}
          >
            <ul
              className="di-tags d-only"
              aria-label={plural(pano.modalities.length, "modalidade", "modalidades")}
            >
              {pano.modalities.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </Card>
          <Card
            label="Ciclos pedagógicos"
            icon="event_repeat"
            tone="coral"
            value={plural(cycles.length, "ciclo aberto", "ciclos abertos")}
            props={[
              [
                "Próximo prazo",
                nextCycle
                  ? `${nextCycle.name} · ${dateLabel(nextCycle.deadline)}`
                  : "Nenhum prazo futuro",
              ],
              ...(overdueCycles
                ? ([["Com prazo vencido", overdueCycles, true]] as const)
                : []),
            ]}
          />
          <Card
            label="Atenção e decisões"
            icon="verified_user"
            tone="yellow"
            value={plural(attention.length, "situação", "situações")}
            props={[
              ...attentionParts
                .filter(([, n]) => n > 0)
                .map(([k, n]) => [kindLabel[k], n] as const),
              ["Decisões registradas", decisions, true],
              ...(forwardingsOpen > 0
                ? ([
                    [
                      "Encaminhamentos à Coordenação",
                      forwardingsBack > 0
                        ? `${forwardingsOpen} · ${forwardingsBack} ${forwardingsBack === 1 ? "devolvido" : "devolvidos"} à Direção`
                        : forwardingsOpen,
                    ],
                  ] as const)
                : []),
            ]}
          />
          <Card
            label="Experiências coletivas"
            icon="groups"
            tone="green"
            value="Recital e Encontros"
            props={[
              ["Indicações ao Recital", recitalIndications],
              ["Ofertas futuras de Encontros e Sessões", offersUpcoming, true],
            ]}
          />
        </div>
      </section>

      <section className="di-section" aria-labelledby="di-attention">
        <SectionHead
          id="di-attention"
          icon="notifications_active"
          tone="yellow"
          title="Atenção institucional"
          count={attention.length}
          lead="Pedidos de apoio com prioridade alta, urgente ou prazo vencido, trocas e substituições programadas ou em vigor, revisões do Núcleo Singular já alcançadas e demandas pendentes de atribuição institucional."
        />
        <div className="di-board">
          <ul className="di-legend" aria-label="Situações por tipo">
            {attentionParts.map(([k, n]) => (
              <li key={k} className={`tone-${kindTone[k]}`} data-empty={n === 0 || undefined}>
                <Icon name={kindIcon[k]} size={16} />
                <span aria-hidden>{kindLabel[k]}</span>
                <strong aria-hidden>{n}</strong>
                <span className="visually-hidden">
                  {plural(n, ...kindPhrase[k])}
                </span>
              </li>
            ))}
          </ul>
          {attention.length ? (
            <div className="di-att-list">
              {attention.map((item) => (
                <AttentionCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <p className="di-empty">
              <Icon name="task_alt" size={22} />
              <span>
                Nenhuma situação institucional exige acompanhamento nesta seleção.
              </span>
            </p>
          )}
        </div>
      </section>

      <div className="di-pair">
        <section className="di-panel" aria-labelledby="di-cycles">
          <div className="di-panel-head">
            <span className="di-panel-icon di-tone--primary" aria-hidden>
              <Icon name="calendar_month" size={20} />
            </span>
            <h2 id="di-cycles">Síntese dos ciclos e prazos</h2>
            <span className="di-pill">{period}</span>
          </div>
          <ol className="di-timeline">
            {cycles.map((c) => (
              <li key={c.name} data-deadline-state={c.deadlineState}>
                <strong>{c.name}</strong>
                <span>
                  {c.deadline
                    ? (c.deadlineState === "vencido"
                        ? "Prazo vencido em "
                        : c.deadlineState === "hoje"
                          ? "Prazo hoje, "
                          : "Prazo em ") + dateLabel(c.deadline)
                    : "Sem prazo registrado"}
                  {c.total > 0 &&
                    ` · ${c.done} de ${c.total} ${
                      // Aprovação não é entrega: no relatório semestral, `done` conta aprovações.
                      c.kind === "Relatório semestral"
                        ? "aprovadas"
                        : "concluídas"
                    }`}
                </span>
              </li>
            ))}
            {!cycles.length && (
              <li data-deadline-state="sem-prazo">
                <strong>Ciclos</strong>
                <span>Nenhum ciclo aberto na C-06.</span>
              </li>
            )}
            <li data-deadline-state="sem-prazo">
              <strong>Situação dos relatórios semestrais</strong>
              <span>
                {reports.total
                  ? `${reports.review} em análise · ${reports.returned} devolvidos para ajuste · ${reports.approved} aprovados`
                  : "Nenhum relatório registrado."}
              </span>
            </li>
            <li data-deadline-state="sem-prazo">
              <strong>Exceções de nivelamento</strong>
              <span>
                {leveling.waiting || leveling.overdue
                  ? `${plural(leveling.waiting, "exceção aguardando", "exceções aguardando")} validação · ${plural(leveling.overdue, "revisão vencida", "revisões vencidas")}`
                  : "Nenhuma exceção aguardando validação ou com revisão vencida."}
              </span>
            </li>
          </ol>
          <div className="di-panel-links">
            <PortalLink screen="C-06" className="di-action">
              <span>Ciclos na Coordenação</span>
              <Icon name="arrow_forward" size={18} />
            </PortalLink>
          </div>
          <blockquote className="di-quote">
            <Icon name="shield" size={18} />
            <p>
              A Direção preserva a autonomia técnica da Coordenação e a relação
              professor-aluno, intervindo unicamente para assegurar diretrizes
              institucionais.
            </p>
          </blockquote>
        </section>

        <section className="di-panel" aria-labelledby="di-support">
          <div className="di-panel-head">
            <span className="di-panel-icon di-tone--secondary" aria-hidden>
              <Icon name="psychology_alt" size={20} />
            </span>
            <h2 id="di-support">Governança de suporte e Núcleo Singular</h2>
          </div>
          <div className="di-tiles">
            <div className="di-tile">
              <strong>{plural(support.open, "pedido", "pedidos")}</strong>
              <span>de apoio em aberto</span>
              <p>
                {support.withCoordination} com a Coordenação ·{" "}
                {support.withTeacher} aguardando professor
              </p>
            </div>
            <div className="di-tile">
              <strong>
                {plural(
                  support.singularActive,
                  "acompanhamento",
                  "acompanhamentos",
                )}
              </strong>
              <span>Singular ativos</span>
              <p>
                {support.singularReviewReached} com revisão alcançada ·{" "}
                {support.singularReviewAhead} com revisão futura
              </p>
            </div>
          </div>
          <p className="di-restricted">
            <Icon name="lock" size={16} />
            <span>
              Só contagens. Contexto dos pedidos, plano e campos restritos do
              Singular ficam nas telas de competência.
            </span>
          </p>
          <div className="di-panel-links">
            <PortalLink screen="C-02" className="di-action">
              <span>Central de pedidos</span>
              <Icon name="arrow_forward" size={18} />
            </PortalLink>
            <PortalLink screen="C-11" className="di-action">
              <span>Núcleo Singular</span>
              <Icon name="arrow_forward" size={18} />
            </PortalLink>
          </div>
        </section>
      </div>

      <section className="di-section" aria-labelledby="di-expansion">
        <SectionHead
          id="di-expansion"
          icon="celebration"
          tone="green"
          title="Expansão da Jornada"
          lead="Experiências coletivas que consolidam a prática musical em ambiente seguro, expressivo e não competitivo."
        />
        <div className="di-exp-list">
          {recital.map((r) => (
            <article className="di-exp tone-yellow" key={r.edition}>
              <div className="di-exp-cover" aria-hidden>
                <span className="di-exp-icon">
                  <Icon name="theater_comedy" size={24} />
                </span>
              </div>
              <div className="di-exp-body">
                <p className="di-exp-kicker">Recital</p>
                <h3>{r.edition}</h3>
                <Props
                  items={[
                    ["Período", r.period],
                    ["Local", r.place],
                    ["Indicações", r.indications],
                    ["Participações confirmadas", r.confirmed, true],
                  ]}
                />
              </div>
              <PortalLink screen="C-12" className="di-action">
                <span>Consultar na Coordenação</span>
                <span className="visually-hidden"> · {r.edition}</span>
                <Icon name="chevron_right" size={18} />
              </PortalLink>
            </article>
          ))}
          {offers.map((o) => {
            const encounter = o.kind === "Encontro Musical";
            const name = encounter ? "Encontros Musicais" : "Sessões Musicais";
            return (
              <article
                className={`di-exp tone-${encounter ? "blue" : "coral"}`}
                key={o.kind}
              >
                <div className="di-exp-cover" aria-hidden>
                  <span className="di-exp-icon">
                    <Icon name={encounter ? "groups" : "music_note"} size={24} />
                  </span>
                </div>
                <div className="di-exp-body">
                  <p className="di-exp-kicker">{name}</p>
                  <h3>{o.next ? str(o.next.title) : "Nenhuma oferta futura"}</h3>
                  <Props
                    items={[
                      [
                        "Próxima data",
                        o.next ? dateLabel(str(o.next.date)) : "Sem data futura",
                      ],
                      ["Ofertas futuras", o.upcoming],
                      ["Já ocorridas", o.past],
                    ]}
                  />
                </div>
                <PortalLink screen="C-13" className="di-action">
                  <span>Consultar na Coordenação</span>
                  <span className="visually-hidden">{" · " + name}</span>
                  <Icon name="chevron_right" size={18} />
                </PortalLink>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
