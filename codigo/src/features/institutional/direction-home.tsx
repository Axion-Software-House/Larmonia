"use client";
/**
 * D-01 · Visão Institucional (composição Stitch final, desktop e mobile).
 *
 * Só lê o estado real do protótipo (`domain/institutional-overview.ts`).
 * Layout de 09/12/2026: painel com a logo (ScreenHero) e botões de ação,
 * cartões coloridos do panorama, gráficos do período (como no início do
 * professor) e grade com conteúdo principal (atenção e expansão) e coluna
 * lateral (ciclos, suporte). Sem selo de demonstração nem aviso de leitura
 * local: o Portal já tem login e autorização no servidor.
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
 *
 * F2 (10/12/2026): tudo vem de `GET /api/direcao/visao/` (mesmas definições
 * de `domain/institutional-overview.ts`, sobre os registros do servidor e na
 * data do servidor). Só leitura.
 */
import { useLeitura } from "@/infrastructure/api-portal";
import { EsperaServidor } from "@/features/professor/servidor";
import type { VisaoServidor, AtencaoServidor } from "@/domain/direcao-servidor";
import { ScreenHero } from "./screen-hero";
import { ChartCard, Kpi, SectionHead, type Tone } from "./direction-light";
import {
  RankedBars,
  SegmentedBar,
} from "@/components/organisms/charts";
import { EmusysSync } from "./emusys-sync";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { dateLabel } from "@/domain/selectors";
import { periodOf } from "@/domain/institutional-overview";

type AttentionItem = AtencaoServidor;

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const kindIcon = {
  support: "support",
  transition: "swap_horiz",
  singular: "psychology",
  // VC-17 (CT-18): demanda devolvida sem coordenador vigente no núcleo.
  attribution: "assignment_late",
} as const;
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
  const leitura = useLeitura<VisaoServidor>("/api/direcao/visao/");
  const espera = EsperaServidor({
    leituras: [leitura],
    title: "Visão institucional",
    label: "Carregando a visão institucional",
    profile: "direcao",
  });
  if (espera) return espera;
  const v = leitura.dados!;
  const pano = v.panorama;
  const attention = v.atencao;
  const decisions = v.decisoes;
  // Encaminhamentos (B2.2): contagem derivada dos próprios encaminhamentos,
  // distinta de pedido aberto e de decisão registrada.
  const forwardingsOpen = v.encaminhamentos.abertos;
  const forwardingsBack = v.encaminhamentos.devolvidos;
  const cycles = v.ciclos;
  const reports = v.relatorios;
  const leveling = v.nivelamento;
  const support = v.apoio;
  const recital = v.recital;
  const offers = v.ofertas;
  const period = periodOf(v.dataReferencia);
  const byKind = (k: AttentionItem["kind"]) =>
    attention.filter((a) => a.kind === k).length;
  const attentionParts = (
    ["support", "transition", "singular", "attribution"] as const
  ).map((k) => [k, byKind(k)] as const);
  return (
    <div className="di-home dv">
      <ScreenHero
        className="di-screen-hero dv-hero"
        title="Visão institucional"
        lead="Uma visão integrada das Jornadas, dos acompanhamentos e das decisões que sustentam a experiência Larmonia."
      >
        <p className="dv-hero-period">
          <Icon name="policy" size={16} />
          <span>Direção · {period}</span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <PortalLink screen="D-02" className="tv-btn tv-btn-primary">
            <Icon name="verified_user" size={18} />
            Situações sensíveis
          </PortalLink>
          <PortalLink screen="D-03" className="tv-btn tv-btn-ghost">
            <Icon name="key" size={18} />
            Governança de acessos
          </PortalLink>
        </div>
        <EmusysSync />
      </ScreenHero>

      <section className="dv-kpis is-3" aria-labelledby="di-panorama">
        <h2 id="di-panorama" className="visually-hidden">
          Panorama vigente · {period}
        </h2>
        <Kpi
          icon="auto_stories"
          tone="blue"
          value={pano.journeys}
          label={pano.journeys === 1 ? "Jornada em acompanhamento" : "Jornadas em acompanhamento"}
          note={
            plural(pano.persons, "pessoa", "pessoas") +
            (pano.testRecords
              ? ` · ${plural(pano.testRecords, "registro de teste", "registros de teste")}`
              : "")
          }
        />
        <Kpi
          icon="gavel"
          tone="green"
          value={decisions}
          label={decisions === 1 ? "Decisão registrada" : "Decisões registradas"}
          note="Deliberações da Direção (D-02)"
        />
        <Kpi
          icon="forward_to_inbox"
          tone="yellow"
          value={forwardingsOpen}
          label={
            forwardingsOpen === 1
              ? "Encaminhamento à Coordenação"
              : "Encaminhamentos à Coordenação"
          }
          note={
            forwardingsBack
              ? plural(forwardingsBack, "devolvido à Direção", "devolvidos à Direção")
              : "Nenhum devolvido à Direção"
          }
        />
      </section>

      <section className="dv-section" aria-labelledby="dv-charts">
        <SectionHead
          id="dv-charts"
          icon="bar_chart"
          tone="blue"
          title="Como está a escola"
        />
        <div className="dv-charts">
          <ChartCard
            id="dv-ch-mod"
            tone="blue"
            title="Jornadas por modalidade"
            sub={`${plural(pano.journeys, "Jornada", "Jornadas")} em ${plural(pano.byModality.length, "modalidade", "modalidades")}`}
          >
            <RankedBars caption="Jornadas por modalidade" data={pano.byModality} tone="blue" />
          </ChartCard>
          <div className="dv-chart-grid">
            <ChartCard
              id="dv-ch-tit"
              tone="green"
              title="Titularidade"
              sub={`${pano.withTeacher} de ${pano.journeys} com titular registrado`}
            >
              <SegmentedBar
                percent={false}
                caption="Titularidade das Jornadas"
                data={[
                  { key: "titular", label: "Com titular", value: pano.withTeacher },
                  { key: "semtitular", label: "Sem titular", value: pano.journeys - pano.withTeacher },
                ]}
              />
            </ChartCard>
            <ChartCard
              id="dv-ch-rel"
              tone="yellow"
              title="Relatórios semestrais"
              sub={plural(reports.total, "relatório registrado", "relatórios registrados")}
            >
              {reports.total ? (
                <SegmentedBar
                  percent={false}
                  caption="Relatórios semestrais por situação"
                  data={[
                    { key: "analise", label: "Em análise", value: reports.review },
                    { key: "devolvido", label: "Devolvidos", value: reports.returned },
                    { key: "aprovado", label: "Aprovados", value: reports.approved },
                  ]}
                />
              ) : (
                <p className="dv-chart-empty">Nenhum relatório registrado.</p>
              )}
            </ChartCard>
            <ChartCard
              id="di-support"
              tone="coral"
              title="Pedidos de apoio em aberto"
              sub="Com quem está o próximo passo"
              link={{ screen: "C-02", label: "Central" }}
            >
              {support.open ? (
                <SegmentedBar
                  percent={false}
                  caption="Pedidos de apoio em aberto por responsável"
                  data={[
                    { key: "coordenacao", label: "Com a Coordenação", value: support.withCoordination },
                    { key: "professor", label: "Aguardando professor", value: support.withTeacher },
                  ]}
                />
              ) : (
                <p className="dv-chart-empty">Nenhum pedido em aberto.</p>
              )}
            </ChartCard>
            <ChartCard
              id="dv-ch-sing"
              tone="blue"
              title="Núcleo Singular"
              sub={plural(support.singularActive, "acompanhamento ativo", "acompanhamentos ativos")}
              link={{ screen: "C-11", label: "Abrir" }}
            >
              {support.singularActive ? (
                <SegmentedBar
                  percent={false}
                  caption="Acompanhamentos Singular por revisão"
                  data={[
                    { key: "alcancada", label: "Revisão alcançada", value: support.singularReviewReached },
                    { key: "futura", label: "Revisão futura", value: support.singularReviewAhead },
                  ]}
                />
              ) : (
                <p className="dv-chart-empty">Nenhum acompanhamento ativo.</p>
              )}
            </ChartCard>
          </div>
        </div>
      </section>

      <div className="pz-grid dv-grid">
        <div className="pz-main dv-main">
          <section className="dv-section" aria-labelledby="di-attention">
            <SectionHead
              id="di-attention"
              icon="notifications_active"
              tone="yellow"
              title="Atenção institucional"
              count={attention.length}
            />
            <ul className="dv-legend" aria-label="Situações por tipo">
              {attentionParts.map(([k, n]) => (
                <li
                  key={k}
                  className={`tone-${kindTone[k]}`}
                  data-empty={n === 0 || undefined}
                >
                  <span className="dv-legend-icon" aria-hidden>
                    <Icon name={kindIcon[k]} size={18} />
                  </span>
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
              <p className="dv-empty">
                <span className="dv-empty-icon" aria-hidden>
                  <Icon name="task_alt" size={22} />
                </span>
                <span>
                  Nenhuma situação institucional exige acompanhamento nesta seleção.
                </span>
              </p>
            )}
          </section>

          <section className="dv-section" aria-labelledby="di-expansion">
            <SectionHead
              id="di-expansion"
              icon="celebration"
              tone="green"
              title="Expansão da Jornada"
            />
            <div className="dv-exp-list">
              {recital.map((r) => (
                <article className="dv-exp tone-yellow" key={r.edition}>
                  <span className="dv-exp-icon" aria-hidden>
                    <Icon name="theater_comedy" size={22} />
                  </span>
                  <div className="dv-exp-body">
                    <p className="dv-exp-kicker">Recital</p>
                    <h3>{r.edition}</h3>
                    <p className="dv-exp-meta">
                      {r.period} · {r.place}
                    </p>
                    <p className="dv-exp-stats">
                      <strong>{r.indications}</strong> indicações ·{" "}
                      <strong>{r.confirmed}</strong> confirmadas
                    </p>
                  </div>
                  <PortalLink screen="C-12" className="dv-exp-link">
                    <span className="visually-hidden">
                      Consultar na Coordenação · {r.edition}
                    </span>
                    <Icon name="chevron_right" size={20} />
                  </PortalLink>
                </article>
              ))}
              {offers.map((o) => {
                const encounter = o.kind === "Encontro Musical";
                const name = encounter ? "Encontros Musicais" : "Sessões Musicais";
                return (
                  <article
                    className={`dv-exp tone-${encounter ? "blue" : "coral"}`}
                    key={o.kind}
                  >
                    <span className="dv-exp-icon" aria-hidden>
                      <Icon name={encounter ? "groups" : "music_note"} size={22} />
                    </span>
                    <div className="dv-exp-body">
                      <p className="dv-exp-kicker">{name}</p>
                      <h3>{o.next ? o.next.title : "Nenhuma oferta futura"}</h3>
                      <p className="dv-exp-meta">
                        {o.next ? dateLabel(o.next.date) : "Sem data futura"}
                      </p>
                      <p className="dv-exp-stats">
                        <strong>{o.upcoming}</strong> futuras ·{" "}
                        <strong>{o.past}</strong> já ocorridas
                      </p>
                    </div>
                    <PortalLink screen="C-13" className="dv-exp-link">
                      <span className="visually-hidden">
                        Consultar na Coordenação · {name}
                      </span>
                      <Icon name="chevron_right" size={20} />
                    </PortalLink>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="pz-aside dv-aside" aria-label="Ciclos e prazos">
          <section className="dv-side tone-coral" aria-labelledby="di-cycles">
            <h2 id="di-cycles" className="dv-side-title">
              <span className="dv-side-icon" aria-hidden>
                <Icon name="calendar_month" size={18} />
              </span>
              Ciclos e prazos
            </h2>
            <ol className="dv-timeline">
              {cycles.map((c) => (
                <li key={c.name} data-deadline-state={c.deadlineState}>
                  <strong>{c.name}</strong>
                  <span>
                    {c.deadline
                      ? (c.deadlineState === "vencido"
                          ? "Vencido em "
                          : c.deadlineState === "hoje"
                            ? "Hoje, "
                            : "Prazo ") + dateLabel(c.deadline)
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
                  <strong>Nenhum ciclo aberto</strong>
                  <span>Os ciclos são abertos na C-06.</span>
                </li>
              )}
              <li data-deadline-state={leveling.overdue ? "vencido" : "sem-prazo"}>
                <strong>Exceções de nivelamento</strong>
                <span>
                  {leveling.waiting || leveling.overdue
                    ? `${leveling.waiting} aguardando · ${leveling.overdue} vencidas`
                    : "Nenhuma pendente"}
                </span>
              </li>
            </ol>
            <PortalLink screen="C-06" className="dv-link">
              <span>Ciclos na Coordenação</span>
              <Icon name="arrow_forward" size={18} />
            </PortalLink>
          </section>

          <blockquote className="dv-quote">
            <Icon name="shield" size={18} />
            <p>
              A Direção preserva a autonomia técnica da Coordenação e a relação
              professor-aluno, intervindo unicamente para assegurar diretrizes
              institucionais.
            </p>
          </blockquote>
        </aside>
      </div>
    </div>
  );
}
