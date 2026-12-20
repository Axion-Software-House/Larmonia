"use client";
/**
 * C-13 · Encontros e Sessões Musicais no padrão leve (10/12/2026), irmã da
 * C-07 à C-12: painel com a logo, quatro números, gráficos, ofertas em
 * ingressos (canhoto da data, tipo, situação e ocupação), a oferta aberta em
 * modo de leitura e os formulários de criar e gerir a oferta em modais
 * sempre montados. Estilos em `ev-coordenacao-encontros.css`. Organiza e acompanha as ofertas de experiências coletivas e as
 * indicações correspondentes, sem transformá-las em turma, modalidade ou
 * Jornada coletiva.
 *
 * Fontes e formulários existentes: ofertas (`offer-create`, `offer-manage`),
 * presença (`attendance`). A decisão e a confirmação de cada indicação ficam
 * na C-09 (`experience-decision:`), fonte única: a C-13 consulta e encaminha.
 * O Recital segue na C-12.
 *
 * VT-10 (CT-02 a CT-05, CT-16, CT-17): a oferta nasce "Proposta", os núcleos
 * respondem (VC-04) e a publicação vale só para os confirmados; condição de
 * participação D6; disponibilidade dos professores por Encontro, com
 * confirmação e decisão sobre a sinalização (VC-03, VC-05).
 */
import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { personById, journeyLabel } from "@/data/catalog";
import {
  AVAILABLE,
  isLegacyOffer,
  isProposal,
  offerPhase,
  participationLabel,
} from "@/domain/encounter-flow";
import type {
  IndicacaoGestaoServidor,
  OfertaDetalheServidor,
  OfertaResumoServidor,
} from "@/domain/coordenacao-servidor";
import { RecordForm } from "@/components/organisms/record-form";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { list, str, today, type RecordData } from "@/domain/records";
import { isTestRecord } from "@/domain/people";
import { experienceStatus, vacancies } from "@/domain/experiences";
import {
  ENCOUNTER,
  SESSION,
  KINDS,
  KIND_INFO,
  type Kind,
  accessOf,
  attendanceCount,
  confirmedIn,
  kindPlural,
  linkedTo,
  withoutOffer,
} from "@/domain/encounters";
import type { Person, PortalState } from "@/domain/models";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Dropdown } from "@/components/molecules/dropdown";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { Modal } from "@/components/organisms/modal";
import {
  DonutChart,
  StageBars,
  type StageStep,
} from "@/components/organisms/charts";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { AdjustPills, Pages, Pill } from "./registry-ui";
import {
  AttendanceForm,
  OfferCreateForm,
  OfferManageForm,
  OfferTypeCreateForm,
} from "./offers";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import {
  useAtuacao,
  useIndicacoesCoordenacao,
  useOfertaDetalheCoordenacao,
  useOfertasCoordenacao,
  useTiposOferta,
} from "./servidor";

const initial = { query: "", kind: "Todos", state: "Todas", page: 1 };
const STATES = [
  "Proposta",
  "Aberta",
  "Inscrições encerradas",
  "Realizada",
  "Cancelada",
];
/** Cor e ícone de cada situação da oferta. */
const STATE_LOOK: Record<string, { tone: Tone; icon: string; hint: string }> = {
  Proposta: {
    tone: "yellow",
    icon: "edit_note",
    hint: "Aguardam a resposta dos núcleos",
  },
  Aberta: { tone: "blue", icon: "campaign", hint: "Publicadas aos núcleos" },
  "Inscrições encerradas": {
    tone: "coral",
    icon: "lock_clock",
    hint: "Sem novas confirmações",
  },
  Realizada: { tone: "green", icon: "task_alt", hint: "Presença registrada" },
  Cancelada: { tone: "neutral", icon: "cancel", hint: "Não acontecerão" },
};
const stateLook = (s: string) =>
  STATE_LOOK[s] || { tone: "neutral" as Tone, icon: "help", hint: "" };
const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
const kindTag = (k: string) =>
  k === ENCOUNTER ? "is-encounter" : k === SESSION ? "is-session" : "is-custom";
const isFixedKind = (k: string): k is Kind =>
  (KINDS as readonly string[]).includes(k);
const kindLabel = (k: string) => (isFixedKind(k) ? kindPlural(k) : k);
const pl = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const when = (o: RecordData) =>
  [dateLabel(str(o.date)), str(o.time)].filter(Boolean).join(" · ") ||
  "Data não registrada";

const mapOferta = (x: OfertaResumoServidor): RecordData => ({
  id: x.id,
  versao: x.versao,
  type: x.tipo,
  title: x.titulo,
  objective: x.objetivo,
  audience: x.publico,
  access: x.condicao,
  conditions: x.detalheCondicao,
  capacity: x.vagas,
  group: x.grupo,
  state: x.situacao,
  fase: x.fase,
  author: x.criadaPorNome,
  at: x.publicadaEm || "",
  date: x.datas[0]?.data || "",
  time: x.datas[0]?.hora || "",
  nuclei: x.nucleos.map((n) => n.nucleoNome).join(", "),
  nucleusResponses: Object.fromEntries(
    x.nucleos.map((n) => [
      n.nucleoNome,
      {
        answer: n.resposta,
        author: n.respondidoPor || "",
        at: n.respondidoEm || "",
      },
    ]),
  ),
  publishedNuclei: x.nucleos.filter((n) => n.publicado).map((n) => n.nucleoNome),
  confirmadas: x.confirmados,
});

const mapIndicacao = (x: IndicacaoGestaoServidor): RecordData => ({
  id: x.id,
  versao: x.versao,
  person: x.jornadaId,
  pessoaNome: x.pessoaNome,
  nucleoNome: x.nucleoNome,
  descricaoJornada: x.descricaoJornada,
  titularNome: x.titularNome || "",
  type: x.tipo,
  edition: x.edicao,
  offerId: x.ofertaId || "",
  contribution: x.contribuicao,
  evidence: x.evidencias,
  care: x.cuidados || "",
  decision: x.decisao,
  availability: x.disponibilidade || "",
  availabilityReason: x.motivoEspera || "",
  family: x.familia,
  conditions: x.condicoes ? "Sim" : "Não",
  participation: x.participacao,
  attendance: x.presenca || "",
  attendanceNote: x.presencaNota || "",
  author: x.autorNome,
  date: x.criadaEm.slice(0, 10),
  at: x.criadaEm,
  situacao: x.situacao,
});

export function EncountersView() {
  const ofertasLeitura = useOfertasCoordenacao();
  const tiposLeitura = useTiposOferta();
  const { competenciaDirecao: ehDirecao } = useAtuacao();
  const indicacoesLeitura = useIndicacoesCoordenacao();
  const q = useSearchParams();
  const draft = useDraft("c13-encounters", initial);
  const v = { ...initial, ...draft.value };
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const ofertasBrutas = ofertasLeitura.dados ?? [];
  const offers = ofertasBrutas.map(mapOferta);
  const indications = (indicacoesLeitura.dados ?? []).map(mapIndicacao);
  const serverState = {
    indications,
    coordination: { offers },
  } as unknown as PortalState;
  const recarregarTudo = () => {
    ofertasLeitura.recarregar();
    indicacoesLeitura.recarregar();
  };
  // Indicação encaminhada pela C-09: abre a oferta vinculada, se houver.
  const fromIndication = indications.find(
    (i) => str(i.id) === (q.get("item-experiences") || ""),
  );
  const picked =
    offers.find((o) => str(o.id) === (q.get("item-offers-coord") || "")) ||
    (fromIndication
      ? offers.find((o) => str(o.id) === str(fromIndication.offerId))
      : undefined);
  const query = searchText(v.query);
  const byKind = (o: RecordData) =>
    v.kind === "Todos" || str(o.type) === v.kind;
  const filtered = offers.filter(
    (o) =>
      (v.state === "Todas" || str(o.state) === v.state) &&
      searchText(
        [o.title, o.type, o.group, o.audience, o.objective].map(str).join(" "),
      ).includes(query),
  );
  const rows = filtered
    .filter(byKind)
    .sort(
      (a, b) =>
        STATES.indexOf(str(a.state)) - STATES.indexOf(str(b.state)) ||
        str(a.date).localeCompare(str(b.date)),
    );
  const slice = pageSlice(rows, v.page, 20);
  const pending = withoutOffer(serverState).filter((i) => {
    const p = personById(str(i.person));
    return (
      (!p || !isTestRecord(p)) &&
      (v.kind === "Todos" || str(i.type) === v.kind) &&
      str(i.participation) !== "Cancelada"
    );
  });
  const [creating, setCreating] = useState(false);
  const [creatingType, setCreatingType] = useState(false);
  const count = (st: string) =>
    offers.filter((o) => str(o.state) === st).length;
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Propostas",
      value: count("Proposta"),
      note: "Aguardam a resposta dos núcleos",
      icon: "edit_note",
      tone: "yellow",
    },
    {
      label: "Publicadas",
      value: count("Aberta"),
      note: "Abertas aos núcleos confirmados",
      icon: "campaign",
      tone: "blue",
    },
    {
      label: "Realizadas",
      value: count("Realizada"),
      note: "Com presença registrada",
      icon: "task_alt",
      tone: "green",
    },
    {
      label: "Indicações sem oferta",
      value: pending.length,
      note: "Aguardam vínculo com uma oferta",
      icon: "inbox",
      tone: "coral",
    },
  ];
  const steps: StageStep[] = STATES.map((st) => ({
    key: st,
    label:
      st === "Aberta"
        ? "Publicadas"
        : st === "Proposta"
          ? "Propostas"
          : st === "Realizada"
            ? "Realizadas"
            : st === "Cancelada"
              ? "Canceladas"
              : st,
    hint: stateLook(st).hint,
    value: count(st),
    tone: stateLook(st).tone,
    icon: stateLook(st).icon,
  }));
  const tiposAtivos = (tiposLeitura.dados ?? [])
    .filter((t) => t.situacao === "ativa")
    .map((t) => t.nome);
  const finalidades = Object.fromEntries(
    (tiposLeitura.dados ?? []).map((t) => [t.nome, t.finalidade]),
  );
  const kindList: string[] = [
    ...new Set([
      ...KINDS,
      ...tiposAtivos,
      ...offers.map((o) => str(o.type)).filter(Boolean),
    ]),
  ];
  const kindData = kindList.map((k, n) => ({
    key: k,
    label: kindLabel(k),
    value: offers.filter((o) => str(o.type) === k).length,
    tone: (["blue", "green", "coral"][n % 3]) as Tone,
  })).filter((d) => d.value > 0);
  const idx = picked ? rows.findIndex((x) => x.id === picked.id) : -1;
  return (
    <div className="lr-page lk-page ct-page ca-page cr-page ev-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Encontros e Sessões"
        lead="Organize experiências coletivas, participantes e realização com sensibilidade formativa."
      >
        <p className="dv-hero-period">
          <Icon name="diversity_3" size={16} />
          <span>
            {pl(offers.length, "oferta", "ofertas")} ·{" "}
            {pl(
              pending.length,
              "indicação sem oferta",
              "indicações sem oferta",
            )}
          </span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            onClick={() => setCreating(true)}
          >
            <Icon name="add_circle" size={18} />
            <span>Nova oferta</span>
          </button>
          {ehDirecao && (
            <button
              type="button"
              className="tv-btn tv-btn-ghost"
              onClick={() => setCreatingType(true)}
            >
              <Icon name="category" size={18} />
              <span>Novo tipo de oferta</span>
            </button>
          )}
        </div>
      </ScreenHero>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        icon="add_circle"
        eyebrow="Encontros e Sessões"
        title="Nova oferta"
        lead="Uma oferta abre vagas para um Encontro ou uma Sessão. Ela não inscreve ninguém: os alunos entram pela indicação do professor e pela confirmação em Experiências Musicais."
        closeLabel="Fechar nova oferta"
        className="ev-modal"
      >
        <OfferCreateForm
          tipos={
            tiposAtivos.length
              ? kindList.filter((k) => tiposAtivos.includes(k))
              : ["Encontro Musical", "Sessão Musical"]
          }
          onSaved={() => {
            setCreating(false);
            recarregarTudo();
          }}
        />
      </Modal>

      {ehDirecao && (
        <Modal
          open={creatingType}
          onClose={() => setCreatingType(false)}
          icon="category"
          eyebrow="Encontros e Sessões"
          title="Novo tipo de oferta"
          lead="Só a Direção cadastra tipos. A Coordenação passa a escolher entre os tipos ativos ao criar uma oferta."
          closeLabel="Fechar novo tipo de oferta"
          className="ev-modal"
        >
          <OfferTypeCreateForm
            onSaved={() => {
              setCreatingType(false);
              tiposLeitura.recarregar();
            }}
          />
        </Modal>
      )}

      {picked ? (
        <OfferDetail
          key={str(picked.id)}
          o={picked}
          from={fromIndication}
          serverState={serverState}
          onSaved={recarregarTudo}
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
            className="dv-kpis ch-kpis ct-kpis ev-kpis"
            aria-label="Situação das ofertas"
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

          <p className="cr-note ev-principle">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="diversity_3" size={18} />
            </span>
            <span>
              <strong>Princípio formativo:</strong> Encontros e Sessões são
              vivências coletivas integradas à Jornada Musical. Não são turmas
              fixas, matrículas adicionais nem Jornadas coletivas: cada
              participante continua na sua Jornada individual, com a própria
              leitura.
            </span>
          </p>

          <section
            className="le-kinds ev-kinds"
            aria-label="Experiências institucionais"
          >
            {kindList.map((k) => (
              <KindCard
                key={k}
                kind={k}
                offers={offers}
                purpose={finalidades[k]}
              />
            ))}
          </section>

          {offers.length > 0 && (
            <section className="dv-section" aria-labelledby="ev-charts">
              <SectionHead
                id="ev-charts"
                icon="insights"
                tone="blue"
                title="Como estão as ofertas"
              />
              <div className="ch-panels ev-panels">
                <ChartCard
                  id="ev-ch-states"
                  tone="blue"
                  title="Ofertas por situação"
                  sub={pl(offers.length, "oferta", "ofertas")}
                >
                  <StageBars
                    caption="Ofertas por situação"
                    steps={steps}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="ev-ch-kinds"
                  tone="green"
                  title="Ofertas por tipo"
                  sub="Encontros e Sessões Musicais"
                >
                  <DonutChart
                    caption="Ofertas por tipo de experiência"
                    data={kindData}
                    centerLabel={offers.length === 1 ? "oferta" : "ofertas"}
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section ev-queue"
            aria-labelledby="le-queue-title"
          >
            <SectionHead
              id="le-queue-title"
              icon="confirmation_number"
              tone="coral"
              title="Ofertas de experiências"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
              aria-label="Filtros das ofertas"
            >
              <label className="lq-search lr-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar oferta, grupo ou objetivo"
                  placeholder="Buscar oferta, grupo ou objetivo..."
                  value={v.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </label>
              <AdjustPills id="le-adjust">
                <Dropdown
                  label="Tipo de experiência"
                  icon="category"
                  value={v.kind}
                  options={["Todos", ...kindList].map((k) => ({
                    value: k,
                    label: k === "Todos" ? "Todos" : kindLabel(k),
                    count: filtered.filter(
                      (o) => k === "Todos" || str(o.type) === k,
                    ).length,
                  }))}
                  onChange={(x) => set({ kind: x })}
                />
                <Pill
                  label="Situação"
                  value={v.state}
                  options={["Todas", ...STATES]}
                  onChange={(x) => set({ state: x })}
                />
              </AdjustPills>
            </div>

            {slice.total ? (
              <div className="ev-tickets">
                {slice.rows.map((o) => {
                  const vac = vacancies(serverState, o);
                  const lk = stateLook(str(o.state));
                  const d = str(o.date);
                  const pct = vac.capacity
                    ? Math.min(1, vac.confirmed / vac.capacity)
                    : 0;
                  return (
                    <article
                      key={str(o.id)}
                      className={`lr-row le-offer ev-ticket tone-${lk.tone} ${kindTag(str(o.type))}`}
                      data-offer={str(o.id)}
                      data-kind={str(o.type)}
                    >
                      <span className="ev-stub" aria-hidden>
                        {d ? (
                          <>
                            <strong>{d.slice(8, 10)}</strong>
                            <small>{MONTHS[Number(d.slice(5, 7)) - 1]}</small>
                            <small>{str(o.time)}</small>
                          </>
                        ) : (
                          <Icon name="event_busy" size={24} />
                        )}
                      </span>
                      <div className="ev-ticket-main">
                        <p className="ev-ticket-top">
                          <span className={`ev-kind ${kindTag(str(o.type))}`}>
                            {str(o.type)}
                          </span>
                          <span className={`ev-pill tone-${lk.tone}`}>
                            <Icon name={lk.icon} size={14} />
                            <span>
                              {offerPhase(o) || "Situação não registrada"}
                            </span>
                          </span>
                        </p>
                        <h3>{str(o.title)}</h3>
                        <p className="ev-ticket-sub">
                          {when(o)}
                          {str(o.group) ? " · " + str(o.group) : ""}
                        </p>
                        <div className="ev-cap">
                          <p>
                            <span>Vagas</span>
                            <strong>
                              {vac.confirmed}/{vac.capacity} confirmados
                            </strong>
                          </p>
                          <span
                            className="ev-bar"
                            aria-hidden
                            style={{ ["--f" as string]: pct }}
                          >
                            <span />
                          </span>
                        </div>
                      </div>
                      <PortalLink
                        screen="C-13"
                        params={{ "item-offers-coord": str(o.id) }}
                        className="ev-open"
                      >
                        <span className="visually-hidden">
                          Abrir oferta {str(o.title)}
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
                  <Icon name="confirmation_number" size={26} />
                </span>
                <h3>Nenhuma oferta nesta seleção</h3>
                <p>
                  Sem oferta, não há vaga, data ou grupo a mostrar. Crie uma
                  oferta pelo botão “Nova oferta”.
                </p>
              </div>
            )}
            <Pages
              {...slice}
              label="ofertas"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>

          <section
            className="dv-section ev-pending"
            aria-labelledby="le-pending-title"
          >
            <SectionHead
              id="le-pending-title"
              icon="inbox"
              tone="yellow"
              title="Indicações sem oferta vinculada"
              count={pending.length}
            />
            <p className="ev-lead">
              Indicações dos professores preservadas como foram registradas. Sem
              oferta, não há vaga nem inscrição: a decisão e o vínculo com uma
              oferta são feitos em Experiências Musicais.
            </p>
            {pending.length ? (
              <ul className="le-indications ev-indications">
                {pending.map((i) => (
                  <IndicationRow
                    key={str(i.id)}
                    i={i}
                    status={experienceStatus(serverState, i)}
                    highlight={str(i.id) === str(fromIndication?.id)}
                  />
                ))}
              </ul>
            ) : (
              <p className="lr-empty-inline">
                Nenhuma indicação aguardando oferta nesta seleção.
              </p>
            )}
          </section>

          <StaffAvailability ofertas={ofertasBrutas} onSaved={recarregarTudo} />
        </>
      )}
    </div>
  );
}

function ReaderNav({ prev, next }: { prev?: RecordData; next?: RecordData }) {
  return (
    <nav className="cr-reader-nav" aria-label="Navegação entre ofertas">
      <PortalLink screen="C-13" className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar às ofertas
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-13"
            params={{ "item-offers-coord": str(prev.id) }}
            className="cr-nav-step"
            title={"Oferta anterior: " + str(prev.title)}
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-13"
            params={{ "item-offers-coord": str(next.id) }}
            className="cr-nav-step"
            title={"Próxima oferta: " + str(next.title)}
          >
            <span className="cr-nav-text">Próxima</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
  );
}

function KindCard({
  kind,
  offers,
  purpose,
}: {
  kind: string;
  offers: RecordData[];
  purpose?: string;
}) {
  const info = isFixedKind(kind) ? KIND_INFO[kind] : null;
  const mine = offers.filter((o) => str(o.type) === kind);
  const [closed, setClosed] = useState(true);
  return (
    <article
      className={`lr-card le-kind-card ${kindTag(kind)} ${closed ? "is-collapsed" : ""}`}
      data-kind-card={kind}
    >
      <p className="le-kind-head">
        <span className={`le-kind ${kindTag(kind)}`}>{kindLabel(kind)}</span>
        <span className="lx-meta">
          {mine.length}{" "}
          {mine.length === 1 ? "oferta registrada" : "ofertas registradas"}
        </span>
      </p>
      <p className="le-purpose">{info ? info.purpose : purpose}</p>
      {info && (
      <button
        type="button"
        className="le-kind-toggle m-only"
        aria-expanded={!closed}
        aria-controls={"le-kind-" + kindTag(kind)}
        onClick={() => setClosed(!closed)}
      >
        {closed ? "Ver regras da experiência" : "Recolher regras"}
        <Icon name={closed ? "expand_more" : "expand_less"} size={18} />
      </button>
      )}
      {info && (
      <div className="le-kind-body" id={"le-kind-" + kindTag(kind)}>
        <dl className="le-dl">
          <div>
            <dt>Composição considera</dt>
            <dd>{info.composition}</dd>
          </div>
          <div>
            <dt>Decisão</dt>
            <dd>{info.decision}</dd>
          </div>
          <div>
            <dt>Condição de acesso</dt>
            <dd>{info.access}</dd>
          </div>
        </dl>
        <details className="le-maturity">
          <summary>O que o Portal registra hoje</summary>
          <ul>
            {info.portal.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="ln-box-label">Fase posterior (indisponível)</p>
          <ul className="is-later">
            {info.later.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </details>
      </div>
      )}
    </article>
  );
}

function Fold({
  id,
  title,
  icon,
  meta,
  collapsed = false,
  children,
}: {
  id: string;
  title: string;
  icon: string;
  meta?: ReactNode;
  collapsed?: boolean;
  children: ReactNode;
}) {
  const [closed, setClosed] = useState(collapsed);
  return (
    <section
      className={`lr-card le-fold ev-fold ${closed ? "is-collapsed" : ""}`}
      data-section={id}
      aria-labelledby={"le-" + id}
    >
      <div className="le-section-head cr-card-head ev-fold-head">
        <span className="cr-card-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <h3 id={"le-" + id}>{title}</h3>
        {meta}
        <button
          type="button"
          className="lr-fold-toggle m-only"
          aria-expanded={!closed}
          aria-controls={"le-" + id + "-body"}
          aria-label={(closed ? "Abrir " : "Recolher ") + title}
          onClick={() => setClosed(!closed)}
        >
          <Icon name={closed ? "expand_more" : "expand_less"} size={22} />
        </button>
      </div>
      <div className="le-fold-body" id={"le-" + id + "-body"}>
        {children}
      </div>
    </section>
  );
}

function OfferDetail({
  o,
  from,
  serverState,
  onSaved,
  nav,
}: {
  o: RecordData;
  from?: RecordData;
  serverState: PortalState;
  onSaved: () => void;
  nav: ReactNode;
}) {
  const detalhe = useOfertaDetalheCoordenacao(str(o.id));
  const vac = vacancies(serverState, o);
  const linked = linkedTo(serverState, o);
  const confirmed = confirmedIn(serverState, o);
  const awaiting = linked.filter(
    (i) => str(i.participation) === "Não confirmada",
  );
  const cancelled = linked.filter((i) => str(i.participation) === "Cancelada");
  const access = accessOf(o);
  const att = attendanceCount(serverState, o);
  const people = confirmed
    .map((i) => personById(str(i.person)))
    .filter((p): p is Person => !!p);
  const confirmedInstruments = people.length
    ? people.map((p) => p.instrument)
    : confirmed
        .map((i) => str(i.descricaoJornada).split("·")[0]?.trim() || "")
        .filter(Boolean);
  const confirmedNuclei = confirmed
    .map((i) => str(i.nucleoNome) || personById(str(i.person))?.nucleus || "")
    .filter(Boolean);
  const recarregarTudo = () => {
    detalhe.recarregar();
    onSaved();
  };
  const count = (xs: string[]) =>
    Object.entries(
      xs.reduce<Record<string, number>>(
        (a, x) => ({ ...a, [x]: (a[x] || 0) + 1 }),
        {},
      ),
    )
      .map(([k, n]) => `${k} (${n})`)
      .join(", ");
  const pct = vac.capacity
    ? Math.min(100, (vac.confirmed / vac.capacity) * 100)
    : 0;
  const isEncounter = str(o.type) === ENCOUNTER;
  const lk = stateLook(str(o.state));
  const [managing, setManaging] = useState(false);
  return (
    <div className="cr-reader ev-reader" aria-label={"Oferta " + str(o.title)}>
      {nav}
      <section
        className={`lr-card ca-sheet cr-sheet ev-sheet tone-${lk.tone}`}
        aria-labelledby="le-title"
      >
        <div className="ca-sheet-head">
          <span className="ev-sheet-icon" aria-hidden>
            <Icon name={isEncounter ? "groups" : "queue_music"} size={28} />
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">{str(o.type)}</p>
            <h2 id="le-title" className="lr-profile-name">
              {str(o.title)}
            </h2>
            <p className="ca-sheet-sub">
              Oferta criada em{" "}
              {dateLabel(str(o.at).slice(0, 10)) || "data não registrada"}
              {str(o.author) ? " por " + str(o.author) : ""}.
            </p>
            <p className="ca-row-chips">
              <span className={`ev-pill tone-${lk.tone}`}>
                <Icon name={lk.icon} size={14} />
                <span>{offerPhase(o) || "Situação não registrada"}</span>
              </span>
            </p>
          </div>
          <button
            type="button"
            className="tv-btn tv-btn-primary ev-manage-btn"
            onClick={() => setManaging(true)}
          >
            <Icon name="edit_calendar" size={18} />
            Gerir oferta
          </button>
        </div>
        <dl className="ca-quick cr-quick">
          <div className="tone-blue">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="schedule" size={18} />
            </span>
            <dt>Data e horário</dt>
            <dd>{when(o)}</dd>
          </div>
          <div className="tone-yellow">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="groups" size={18} />
            </span>
            <dt>Grupo registrado</dt>
            <dd>{str(o.group) || "Não registrado"}</dd>
          </div>
          <div className="tone-green">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="how_to_reg" size={18} />
            </span>
            <dt>Confirmados</dt>
            <dd>
              {vac.confirmed} de {vac.capacity}
            </dd>
          </div>
          <div className="tone-coral">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="event_seat" size={18} />
            </span>
            <dt>Vagas disponíveis</dt>
            <dd>{vac.free}</dd>
          </div>
        </dl>
      </section>
      {from && (
        <p className="cr-note">
          <span className="cr-note-icon" aria-hidden>
            <Icon name="link" size={18} />
          </span>
          <span>
            Aberta a partir da indicação de{" "}
            {str(from.pessoaNome) || personById(str(from.person))?.name}{" "}
            ({str(from.type)}).{" "}
            <PortalLink
              screen="C-09"
              params={{ "item-experiences": str(from.id) }}
              className="lr-link"
            >
              Voltar à indicação
            </PortalLink>
          </span>
        </p>
      )}
      <Modal
        open={managing}
        onClose={() => setManaging(false)}
        icon="edit_calendar"
        eyebrow={str(o.title)}
        title="Situação da oferta, vagas e realização"
        lead="A realização é registrada depois da presença de todos os confirmados."
        closeLabel="Fechar gestão da oferta"
        className="ev-modal"
      >
        {isProposal(o) ? (
          <p className="ev-lead">
            A situação, as vagas e a realização são geridas depois da publicação
            para os núcleos confirmados.
          </p>
        ) : (
          <OfferManageForm
            offer={{
              ...o,
              confirmadas: confirmed.length,
              pendenciasPresenca: confirmed.some(
                (i) => !["Presente", "Ausente"].includes(str(i.attendance)),
              ),
            }}
            onSaved={() => {
              setManaging(false);
              recarregarTudo();
            }}
          />
        )}
      </Modal>
      <div className="ev-detail">
        {!isLegacyOffer(o) && (
          <NucleiFold
            o={o}
            detalhe={detalhe.dados ?? null}
            onSaved={recarregarTudo}
          />
        )}

        <Fold
          id="objetivo"
          title="Objetivo da experiência e condições de acesso"
          icon="flag"
        >
          <div className="le-grid">
            <div className="le-box">
              <p className="ln-box-label">Objetivo</p>
              <p>{str(o.objective) || "Objetivo não registrado na oferta."}</p>
            </div>
            <div className="le-box">
              <p className="ln-box-label">Público e critérios</p>
              <p>{str(o.audience) || "Público e critérios não registrados."}</p>
              <p className="lx-meta">
                Critérios registrados pela Coordenação. O Portal não calcula
                elegibilidade nem seleciona alunos; elegível não é confirmado.
              </p>
            </div>
            <div className="le-box">
              <p className="ln-box-label">Condição de participação</p>
              {(isEncounter || access.mode) && (
                <p>
                  <span
                    className={`le-access ${access.mode ? "" : "is-missing"}`}
                  >
                    {participationLabel(o) || "Condição não classificada"}
                  </span>
                </p>
              )}
              <p>{access.detail || "Não registrada."}</p>
              {access.legacy && (
                <p className="lx-meta">
                  Oferta registrada antes da classificação da condição de
                  participação; o texto original é preservado e nada é
                  presumido.
                </p>
              )}
              <p className="lx-meta">
                A condição de acesso não inscreve, não matricula e não confirma
                participação.
              </p>
            </div>
            <div className="le-box">
              <p className="ln-box-label">Vagas e ocupação</p>
              <p className="le-cap">
                <span>
                  Capacidade: <strong>{vac.capacity} vagas</strong>
                </span>
                <span>
                  <strong>
                    {pl(vac.confirmed, "confirmado", "confirmados")}
                  </strong>
                </span>
              </p>
              <span className="le-bar" aria-hidden>
                <span style={{ width: pct + "%" }} />
              </span>
              <p className="le-cap lx-meta">
                <span>
                  {pl(
                    awaiting.length,
                    "vinculado aguardando",
                    "vinculados aguardando",
                  )}{" "}
                  confirmação
                </span>
                <span>
                  {vac.free}{" "}
                  {vac.free === 1 ? "vaga disponível" : "vagas disponíveis"}
                </span>
              </p>
            </div>
          </div>
        </Fold>

        <Fold
          id="participantes"
          title="Participantes e confirmações"
          icon="group"
          meta={
            <span className="le-chip">
              {pl(confirmed.length, "confirmado", "confirmados")} ·{" "}
              {pl(vac.free, "vaga", "vagas")}
            </span>
          }
        >
          <p className="lr-note le-note">
            <Icon name="info" size={16} />
            <span>
              Indicação não é inscrição, elegibilidade não é vaga e vaga não é
              participação confirmada. A confirmação é feita em Experiências
              Musicais, com decisão favorável, condições conferidas e resposta
              da família.
            </span>
          </p>
          <ul className="le-people">
            {[...confirmed, ...awaiting, ...cancelled].map((i) => (
              <ParticipantRow
                key={str(i.id)}
                i={i}
                o={o}
                onSaved={recarregarTudo}
              />
            ))}
          </ul>
          {!linked.length && (
            <p className="lr-empty-inline">
              Nenhuma indicação vinculada a esta oferta. A vinculação é feita na
              decisão em Experiências Musicais.
            </p>
          )}
        </Fold>

        <Fold id="composicao" title="Composição do grupo" icon="tune" collapsed>
          <div className="le-grid">
            <div className="le-box">
              <p className="ln-box-label">Modalidades dos confirmados</p>
              <p>
                {confirmedInstruments.length
                  ? count(confirmedInstruments)
                  : "Sem participantes confirmados."}
              </p>
            </div>
            <div className="le-box">
              <p className="ln-box-label">Núcleos dos confirmados</p>
              <p>
                {confirmedNuclei.length
                  ? count(confirmedNuclei)
                  : "Sem participantes confirmados."}
              </p>
            </div>
          </div>
          <p className="lx-meta">
            O grupo não recebe nível musical próprio: cada participante mantém a
            leitura individual da sua Jornada. Formação prevista, sala e
            cuidados do grupo não têm registro estruturado no Portal.
          </p>
        </Fold>

        <Fold id="presenca" title="Presença e realização" icon="how_to_reg">
          <div className="le-grid is-3">
            <div className="le-box">
              <p className="ln-box-label">Presentes</p>
              <p className="le-num">{att.present}</p>
            </div>
            <div className="le-box">
              <p className="ln-box-label">Ausentes</p>
              <p className="le-num">{att.absent}</p>
            </div>
            <div className="le-box">
              <p className="ln-box-label">Sem presença registrada</p>
              <p className="le-num">{att.pending}</p>
            </div>
          </div>
          <p className="lx-meta">
            {str(o.state) === "Realizada"
              ? "Experiência realizada: registrada pela Coordenação após a presença de todos os confirmados."
              : "Experiência ainda não realizada. A presença é registrada por participante após a data; a realização é registrada na situação da oferta, depois da presença de todos. Ausência não cancela a participação."}
          </p>
          <button
            type="button"
            className="tv-btn tv-btn-ghost ev-inline-btn"
            onClick={() => setManaging(true)}
          >
            <Icon name="edit_calendar" size={18} />
            Situação da oferta, vagas e realização
          </button>
        </Fold>

        <Fold
          id="historico"
          title="Histórico da oferta"
          icon="history"
          collapsed
        >
          <ol className="ls-history lk-history le-history">
            {[...list(o.history)].reverse().map((h, n) => (
              <li key={n} className={n === 0 ? "is-current" : ""}>
                <p className="ls-history-meta">
                  <time>{dateLabel(str(h.at).slice(0, 10))}</time>
                  <span>
                    {str(h.action) || str(h.state) || "Atualização"}
                    {str(h.nucleus)
                      ? " · " + str(h.nucleus) + ": " + str(h.answer)
                      : str(h.nuclei)
                        ? " · " + str(h.nuclei)
                        : ""}
                  </span>
                </p>
                {str(h.author) && (
                  <p className="ls-history-author">{str(h.author)}</p>
                )}
                {str(h.capacity) && (
                  <p className="lk-decision-line">
                    Vagas: {str(h.capacity)} ·{" "}
                    {[dateLabel(str(h.date)), str(h.time)]
                      .filter(Boolean)
                      .join(" · ")}
                    {str(h.group) ? " · " + str(h.group) : ""}
                  </p>
                )}
                {str(h.note) && (
                  <p className="lk-decision-line">Síntese: {str(h.note)}</p>
                )}
              </li>
            ))}
            <li className={list(o.history).length ? "" : "is-current"}>
              <p className="ls-history-meta">
                <time>{dateLabel(str(o.at).slice(0, 10)) || "Sem data"}</time>
                <span>Oferta criada</span>
              </p>
              {str(o.author) && (
                <p className="ls-history-author">{str(o.author)}</p>
              )}
              <p className="lk-decision-line">
                {str(o.type)} · histórico próprio desta oferta
              </p>
            </li>
          </ol>
        </Fold>
      </div>
    </div>
  );
}

function ParticipantRow({
  i,
  o,
  onSaved,
}: {
  i: RecordData;
  o: RecordData;
  onSaved: () => void;
}) {
  const p = personById(str(i.person));
  const nome = str(i.pessoaNome) || p?.name;
  if (!nome) return null;
  const part = str(i.participation) || "Não confirmada";
  const confirmed = part === "Confirmada";
  const status = confirmed
    ? "Confirmada"
    : part === "Cancelada"
      ? "Cancelada"
      : "Aguardando confirmação";
  const subtitulo =
    str(i.descricaoJornada) ||
    (p
      ? `${journeyLabel(p).replace(p.name + " · ", "")} · ${p.nucleus}`
      : str(i.nucleoNome));
  const titular = str(i.titularNome) || "Não atribuído";
  return (
    <li
      className={`le-person ${confirmed ? "" : "is-waiting"}`}
      data-indication={str(i.id)}
      data-journey={str(i.person)}
    >
      <span className="lr-avatar" aria-hidden>
        {initials(nome)}
      </span>
      <div className="le-person-main">
        <p className="le-person-name">
          <strong>{nome}</strong>
          <span className="le-chip">{subtitulo}</span>
        </p>
        <p className="lx-meta">
          {p?.age ? p.age + " anos · " : ""}Professor titular: {titular}
        </p>
        {confirmed && (
          <p className="lx-meta">
            Presença: {str(i.attendance) || "não registrada"}
            {str(i.attendanceNote) ? " · " + str(i.attendanceNote) : ""}
          </p>
        )}
        {confirmed && str(o.state) !== "Cancelada" && str(o.date) > today && (
          <p className="lx-meta">
            Registro de presença disponível após a data da oferta.
          </p>
        )}
        {confirmed && str(o.state) !== "Cancelada" && str(o.date) <= today && (
          <details className="le-attendance">
            <summary>Registrar presença</summary>
            <AttendanceForm offer={o} i={i} onSaved={onSaved} />
          </details>
        )}
      </div>
      <p className="le-person-side">
        <span
          className={`le-status ${confirmed ? "is-ok" : status === "Cancelada" ? "is-off" : "is-wait"}`}
        >
          {status}
        </span>
        <PortalLink
          screen="C-09"
          params={{ "item-experiences": str(i.id) }}
          className="lr-link"
        >
          Ver indicação
        </PortalLink>
      </p>
    </li>
  );
}

function IndicationRow({
  i,
  status,
  highlight,
}: {
  i: RecordData;
  status: string;
  highlight: boolean;
}) {
  const p = personById(str(i.person));
  const nome = str(i.pessoaNome) || p?.name || "Pessoa não identificada";
  const subtitulo =
    str(i.descricaoJornada) ||
    (p
      ? `${journeyLabel(p).replace(p.name + " · ", "")} · ${p.nucleus}`
      : str(i.nucleoNome));
  return (
    <li
      className={`le-indication ${highlight ? "is-selected" : ""}`}
      data-indication={str(i.id)}
      data-journey={str(i.person)}
      data-kind={str(i.type)}
    >
      <p className="le-offer-top">
        <span className={`le-kind ${kindTag(str(i.type))}`}>{str(i.type)}</span>
        <span className="le-state tone-neutral">{status}</span>
      </p>
      <p className="le-person-name">
        <strong>{nome}</strong>
        <span className="le-chip">{subtitulo}</span>
      </p>
      <p className="lx-meta">
        {p?.age ? p.age + " anos · " : ""}Indicada por{" "}
        {str(i.author) || "autoria não registrada"} em{" "}
        {dateLabel(str(i.date || i.at))}
      </p>
      {str(i.edition) && (
        <p className="lx-meta">
          Oferta sugerida pelo professor: {str(i.edition)} (sem vínculo nem vaga
          até a decisão)
        </p>
      )}
      <p>
        <strong>Objetivo:</strong> {str(i.contribution) || "não registrado"}
      </p>
      <p>
        <strong>Justificativa:</strong> {str(i.evidence) || "não registrada"}
      </p>
      {str(i.care) && (
        <p>
          <strong>Cuidados:</strong> {str(i.care)}
        </p>
      )}
      {str(i.availability) === "Aguardando vaga" && (
        <p className="lx-meta">
          Aguardando vaga: {str(i.availabilityReason)}. Não garante vaga futura.
        </p>
      )}
      <PortalLink
        screen="C-09"
        params={{ "item-experiences": str(i.id) }}
        className="lr-link"
      >
        Analisar a indicação <Icon name="north_east" size={16} />
      </PortalLink>
    </li>
  );
}

/**
 * VC-04 · Núcleos participantes da oferta (CT-02, CT-16): resposta por núcleo
 * (basta um coordenador do núcleo) e publicação só para os confirmados.
 */
function NucleiFold({
  o,
  detalhe,
  onSaved,
}: {
  o: RecordData;
  detalhe: OfertaDetalheServidor | null;
  onSaved: () => void;
}) {
  const { atuacao } = useAtuacao();
  const [error, setError] = useState("");
  const nuclei = detalhe?.nucleos ?? [];
  const pending = nuclei.filter((n) => n.resposta === "Pendente");
  const confirmed = nuclei.filter((n) => n.resposta === "Confirmado");
  const canPublish =
    confirmed.length > 0 &&
    (isProposal(o) || confirmed.some((n) => !n.publicado));
  return (
    <Fold
      id="nucleos"
      title="Núcleos participantes"
      icon="hub"
      meta={
        <span className="le-chip">
          {pl(confirmed.length, "confirmado", "confirmados")} de {nuclei.length}
        </span>
      }
    >
      <ul className="le-nuclei">
        {nuclei.map((n) => {
          const a = n.resposta;
          return (
            <li key={n.nucleoId}>
              <strong>{n.nucleoNome}</strong>
              <span
                className={`le-state tone-${a === "Confirmado" ? "primary" : a === "Recusou" ? "neutral" : "secondary"}`}
              >
                {a}
                {n.publicado ? " · publicada" : ""}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="lx-meta">
        A publicação alcança só os núcleos que confirmaram. Núcleo que recusou
        ou não respondeu não recebe a oferta; confirmação tardia entra por nova
        publicação registrada.
      </p>
      {pending.length > 0 && (
        <RecordForm
          key={JSON.stringify(nuclei)}
          id={"offer-nucleus:" + str(o.id)}
          submit="Conferir resposta do núcleo"
          reviewTitle="Conferir resposta pelo núcleo"
          onSaved={onSaved}
          fields={[
            {
              name: "nucleus",
              label: "Núcleo",
              options: pending.map((n) => n.nucleoNome),
              required: true,
            },
            {
              name: "answer",
              label: "Resposta do núcleo",
              options: ["Confirmado", "Recusou"],
              required: true,
            },
            { name: "note", label: "Observação · opcional" },
          ]}
          initial={{ nucleus: pending[0].nucleoNome, answer: "Confirmado" }}
          onSubmit={async (v) => {
            const target = pending.find((n) => n.nucleoNome === v.nucleus);
            if (!target) throw Error("Escolha um núcleo pendente.");
            await enviarApi(
              `/api/coordenacao/ofertas/${str(o.id)}/resposta-nucleo/`,
              {
                chaveOperacao: novaChave(),
                versaoEsperada: Number(detalhe?.versao ?? o.versao ?? 0),
                nucleoId: target.nucleoId,
                resposta: v.answer,
                observacao: v.note || undefined,
              },
            );
          }}
        />
      )}
      {canPublish && (
        <p className="le-publish">
          <button
            type="button"
            className="lr-btn"
            onClick={async () => {
              try {
                await enviarApi(
                  `/api/coordenacao/ofertas/${str(o.id)}/publicacao/`,
                  {
                    chaveOperacao: novaChave(),
                    versaoEsperada: Number(detalhe?.versao ?? o.versao ?? 0),
                    atuacao: atuacao || undefined,
                  },
                );
                setError("");
                onSaved();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <Icon name="campaign" size={18} />
            {isProposal(o)
              ? "Publicar para os núcleos confirmados"
              : "Atualizar publicação com os novos confirmados"}
          </button>
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Fold>
  );
}

/**
 * VC-03 e VC-05 · Disponibilidade dos professores para os Encontros
 * (CT-03, CT-04, CT-05, CT-17): respostas por data com o professor
 * identificado, confirmação pela Coordenação e decisão sobre a sinalização.
 */
function StaffAvailability({
  ofertas,
  onSaved,
}: {
  ofertas: OfertaResumoServidor[];
  onSaved: () => void;
}) {
  const encontros = ofertas.filter((o) => o.tipo === ENCOUNTER);
  return (
    <section
      className="lr-card le-staff ev-staff"
      aria-labelledby="le-staff-title"
    >
      <div className="cr-card-head ev-fold-head">
        <span className="cr-card-icon" aria-hidden>
          <Icon name="event_available" size={20} />
        </span>
        <h2 id="le-staff-title">Disponibilidade dos professores</h2>
      </div>
      <p className="lx-meta">
        Disponibilidade não é confirmação. A Coordenação confirma cada
        participação; depois disso, uma mudança do professor chega como
        sinalização e a participação continua até a decisão daqui.
      </p>
      <ul className="le-staff-list">
        {encontros.map((e) => (
          <StaffOfferAvailability key={e.id} offer={e} onSaved={onSaved} />
        ))}
      </ul>
    </section>
  );
}

function StaffOfferAvailability({
  offer: e,
  onSaved,
}: {
  offer: OfertaResumoServidor;
  onSaved: () => void;
}) {
  const detalhe = useOfertaDetalheCoordenacao(e.id);
  const { atuacao } = useAtuacao();
  const [error, setError] = useState("");
  const rows = detalhe.dados?.participacoes ?? [];
  const can = rows.filter((r) => r.resposta === AVAILABLE).length;
  const recarregar = () => {
    detalhe.recarregar();
    onSaved();
  };
  return (
    <li className="le-staff-item">
      <p className="le-staff-head">
        <strong>{e.titulo}</strong>
        <span className="lx-meta">
          {e.datas[0]?.data || ""} · {e.datas[0]?.hora || ""} ·{" "}
          {pl(can, "pode", "podem")} participar
        </span>
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {rows.length ? (
        <ul className="le-staff-rows">
          {rows.map((r) => (
            <li key={r.id}>
              <span className="le-staff-who">
                <strong>{r.professorNome}</strong>
                <small>
                  {r.confirmacao === "Confirmada"
                    ? r.sinal
                      ? "Confirmada · sinalização pendente"
                      : "Confirmada"
                    : r.resposta}
                </small>
              </span>
              {r.resposta === AVAILABLE && !r.confirmacao && (
                <button
                  type="button"
                  className="lr-btn"
                  onClick={async () => {
                    try {
                      await enviarApi(
                        `/api/coordenacao/participacoes/${r.id}/confirmacao/`,
                        {
                          chaveOperacao: novaChave(),
                          versaoEsperada: r.versao,
                          atuacao: atuacao || undefined,
                        },
                      );
                      setError("");
                      recarregar();
                    } catch (x) {
                      setError((x as Error).message);
                    }
                  }}
                >
                  <Icon name="how_to_reg" size={18} />
                  Confirmar participação
                </button>
              )}
              {r.sinal && (
                <div className="le-staff-signal">
                  <p className="lx-meta">
                    Sinalizou: {r.sinal}. A participação continua{" "}
                    {(r.confirmacao || "").toLowerCase()} até a decisão.
                  </p>
                  <RecordForm
                    key={r.sinalEm || r.id}
                    id={"staff-signal:" + e.id + ":" + r.professorNome}
                    submit="Conferir decisão"
                    reviewTitle="Conferir decisão sobre a sinalização"
                    onSaved={recarregar}
                    fields={[
                      {
                        name: "decision",
                        label: "Decisão",
                        options: ["Manter", "Alterar", "Cancelar"],
                        required: true,
                      },
                      {
                        name: "note",
                        label: "Justificativa",
                        required: true,
                      },
                    ]}
                    initial={{ decision: "Manter" }}
                    onSubmit={async (v) => {
                      await enviarApi(
                        `/api/coordenacao/participacoes/${r.id}/decisao/`,
                        {
                          chaveOperacao: novaChave(),
                          versaoEsperada: r.versao,
                          decisao: v.decision,
                          justificativa: v.note,
                          atuacao: atuacao || undefined,
                        },
                      );
                    }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="lr-empty-inline">
          Nenhum professor respondeu ainda. As respostas chegam pela agenda do
          professor.
        </p>
      )}
    </li>
  );
}
