"use client";
/**
 * D-01 · Visão Institucional (composição Stitch final, desktop e mobile).
 *
 * Só lê o estado real do protótipo (`domain/institutional-overview.ts`).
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
const kindTone = {
  support: "primary",
  transition: "secondary",
  singular: "tertiary",
  attribution: "primary",
} as const;

function Card({
  label,
  icon,
  tone = "neutral",
  value,
  children,
}: {
  label: string;
  icon: string;
  tone?: "neutral" | "primary" | "attention";
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className={`di-card di-card--${tone}`}>
      <div className="di-card-head">
        <h3>{label}</h3>
        <span className="di-card-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
      </div>
      <p className="di-card-value">{value}</p>
      {children && <div className="di-card-foot">{children}</div>}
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
  return (
    <article className="di-att" data-kind={item.kind}>
      <span
        className={`di-att-icon di-tone--${kindTone[item.kind]}`}
        aria-hidden
      >
        <Icon name={kindIcon[item.kind]} size={20} />
      </span>
      <div className="di-att-body">
        <p className="di-att-origin m-only">{item.origin}</p>
        <h3>{item.title}</h3>
        <span className={`di-status di-tone--${kindTone[item.kind]}`}>
          {item.status}
        </span>
        <div className="d-only">
          <Meta item={item} />
        </div>
      </div>
      <div className="di-att-side">
        {item.milestone && (
          <p className="di-att-milestone">
            <Icon name="event_upcoming" size={18} />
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
  const attentionParts = [
    [byKind("support"), "pedido de apoio", "pedidos de apoio"],
    [byKind("transition"), "troca ou substituição", "trocas ou substituições"],
    [byKind("singular"), "revisão Singular", "revisões Singular"],
    [
      byKind("attribution"),
      "demanda pendente de atribuição institucional",
      "demandas pendentes de atribuição institucional",
    ],
  ] as const;
  const offersUpcoming = offers.reduce((n, o) => n + o.upcoming, 0);
  const recitalIndications = recital.reduce((n, r) => n + r.indications, 0);
  const nextCycle = cycles.find((c) => c.deadlineState !== "vencido");
  return (
    <div className="di-home">
      <header className="di-hero">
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
        <h1 id="page-title" tabIndex={-1}>
          Visão institucional
        </h1>
        <p className="di-intro">
          Uma visão integrada das Jornadas, dos acompanhamentos e das decisões
          que sustentam a experiência Larmonia.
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
      </header>

      <section className="di-section" aria-labelledby="di-panorama">
        <div className="di-section-head di-section-head--compact">
          <h2 id="di-panorama">Panorama vigente</h2>
          <span className="di-section-aside">{period}</span>
        </div>
        <div className="di-cards">
          <Card
            label="Jornadas em acompanhamento"
            icon="auto_stories"
            tone="primary"
            value={plural(pano.journeys, "Jornada", "Jornadas")}
          >
            <p>
              {plural(pano.persons, "pessoa", "pessoas")} ·{" "}
              {plural(pano.modalities.length, "modalidade", "modalidades")}
            </p>
            <p className="d-only">{pano.modalities.join(", ")}</p>
            <p className="di-foot-strong">
              {pano.withTeacher} de {pano.journeys} com titular registrado
            </p>
            {pano.testRecords > 0 && (
              <p className="d-only">
                Inclui {plural(pano.testRecords, "registro", "registros")} de
                teste da demonstração
              </p>
            )}
          </Card>
          <Card
            label="Ciclos pedagógicos"
            icon="event_repeat"
            value={plural(cycles.length, "ciclo aberto", "ciclos abertos")}
          >
            {nextCycle ? (
              <p>
                Próximo prazo: {nextCycle.name} em{" "}
                {dateLabel(nextCycle.deadline)}
              </p>
            ) : (
              <p>Nenhum prazo futuro de ciclo registrado</p>
            )}
            {cycles.some((c) => c.deadlineState === "vencido") && (
              <p className="di-foot-strong">
                {plural(
                  cycles.filter((c) => c.deadlineState === "vencido").length,
                  "ciclo aberto com prazo vencido",
                  "ciclos abertos com prazo vencido",
                )}
              </p>
            )}
          </Card>
          <Card
            label="Atenção e decisões"
            icon="verified_user"
            tone={attention.length ? "attention" : "neutral"}
            value={plural(attention.length, "situação", "situações")}
          >
            <p className="d-only">
              {attentionParts
                .filter(([n]) => n > 0)
                .map(([n, one, many]) => plural(n, one, many))
                .join(", ") || "Nenhuma situação registrada"}
            </p>
            <p className="di-foot-strong">
              {plural(
                decisions,
                "decisão institucional registrada",
                "decisões institucionais registradas",
              )}
            </p>
            {forwardingsOpen > 0 && (
              <p className="di-foot-strong">
                {plural(
                  forwardingsOpen,
                  "encaminhamento à Coordenação em acompanhamento",
                  "encaminhamentos à Coordenação em acompanhamento",
                )}
                {forwardingsBack > 0 &&
                  " · " +
                    plural(
                      forwardingsBack,
                      "devolvido à Direção",
                      "devolvidos à Direção",
                    )}
              </p>
            )}
          </Card>
          <Card
            label="Experiências coletivas"
            icon="groups"
            value="Recital e Encontros"
          >
            <p>
              {plural(
                recitalIndications,
                "indicação ao Recital",
                "indicações ao Recital",
              )}
            </p>
            <p className="di-foot-strong">
              {plural(
                offersUpcoming,
                "oferta futura de Encontros e Sessões",
                "ofertas futuras de Encontros e Sessões",
              )}
            </p>
          </Card>
        </div>
      </section>

      <section className="di-section" aria-labelledby="di-attention">
        <div className="di-section-head">
          <div>
            <h2 id="di-attention">
              Atenção institucional
              <span
                className="di-count"
                aria-label={`${attention.length} situações`}
              >
                {attention.length}
              </span>
            </h2>
            <p className="d-only">
              Pedidos de apoio com prioridade alta, urgente ou prazo vencido,
              trocas e substituições programadas ou em vigor, revisões do
              Núcleo Singular já alcançadas e demandas pendentes de atribuição
              institucional.
            </p>
          </div>
        </div>
        {attention.length ? (
          <div className="di-att-list">
            {attention.map((item) => (
              <AttentionCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="di-empty">
            Nenhuma situação institucional exige acompanhamento nesta seleção.
          </p>
        )}
        <p className="di-note">
          A deliberação continua na D-02 e o acompanhamento pedagógico na
          Coordenação. Esta visão não registra decisões.
        </p>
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
        <div className="di-section-head">
          <div>
            <h2 id="di-expansion">Expansão da Jornada</h2>
            <p className="d-only">
              Experiências coletivas que consolidam a prática musical em
              ambiente seguro, expressivo e não competitivo.
            </p>
          </div>
        </div>
        <div className="di-exp-list">
          {recital.map((r) => (
            <article className="di-exp" key={r.edition}>
              <span className="di-exp-icon di-tone--tertiary" aria-hidden>
                <Icon name="theater_comedy" size={24} />
              </span>
              <div className="di-exp-body">
                <p className="di-exp-kicker">
                  <span>Recital</span>
                  <span>{r.period}</span>
                </p>
                <h3>{r.edition}</h3>
                <p>
                  {r.place} · {plural(r.indications, "indicação", "indicações")}{" "}
                  ·{" "}
                  {plural(
                    r.confirmed,
                    "participação confirmada",
                    "participações confirmadas",
                  )}
                </p>
              </div>
              <PortalLink screen="C-12" className="di-action">
                <span>Consultar na Coordenação</span>
                <span className="visually-hidden"> · {r.edition}</span>
                <Icon name="chevron_right" size={18} />
              </PortalLink>
            </article>
          ))}
          {offers.map((o) => (
            <article className="di-exp" key={o.kind}>
              <span
                className={`di-exp-icon di-tone--${o.kind === "Encontro Musical" ? "primary" : "secondary"}`}
                aria-hidden
              >
                <Icon
                  name={o.kind === "Encontro Musical" ? "groups" : "music_note"}
                  size={24}
                />
              </span>
              <div className="di-exp-body">
                <p className="di-exp-kicker">
                  <span>
                    {o.kind === "Encontro Musical"
                      ? "Encontros Musicais"
                      : "Sessões Musicais"}
                  </span>
                  <span>
                    {o.next ? dateLabel(str(o.next.date)) : "Sem data futura"}
                  </span>
                </p>
                <h3>{o.next ? str(o.next.title) : "Nenhuma oferta futura"}</h3>
                <p>
                  {plural(o.upcoming, "oferta futura", "ofertas futuras")} ·{" "}
                  {plural(o.past, "já ocorrida", "já ocorridas")}
                </p>
              </div>
              <PortalLink screen="C-13" className="di-action">
                <span>Consultar na Coordenação</span>
                <span className="visually-hidden">
                  {" · " +
                    (o.kind === "Encontro Musical"
                      ? "Encontros Musicais"
                      : "Sessões Musicais")}
                </span>
                <Icon name="chevron_right" size={18} />
              </PortalLink>
            </article>
          ))}
        </div>
      </section>

      <section className="di-section di-transition" aria-labelledby="di-env">
        <h2 id="di-env" className="visually-hidden">
          Transição de ambiente
        </h2>
        <PortalLink screen="C-01" className="di-env-link">
          <Icon name="swap_horiz" size={22} />
          <span>
            <strong>Acessar Coordenação</strong>
            <small>
              C-01 a C-14 mantendo a autoria da Direção. Não troca a pessoa nem
              a titularidade.
            </small>
          </span>
          <Icon name="arrow_forward" size={20} />
        </PortalLink>
      </section>
    </div>
  );
}
