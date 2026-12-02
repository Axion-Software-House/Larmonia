"use client";
/**
 * C-13 · Encontros e Sessões Musicais (composição Stitch final, desktop e
 * mobile). Organiza e acompanha as ofertas de experiências coletivas e as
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
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { personById, journeyLabel, calendarOffers } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import {
  AVAILABLE,
  confirmParticipation,
  decideSignal,
  isLegacyOffer,
  isProposal,
  nucleusAnswer,
  offerNuclei,
  offerPhase,
  participationLabel,
  publishOffer,
  publishedNuclei,
  respondNucleus,
  staffResponses,
  staffStatus,
} from "@/domain/encounter-flow";
import { RecordForm } from "@/components/organisms/record-form";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { list, str, today, type RecordData } from "@/domain/records";
import { isTestRecord, currentTeacher } from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import { experienceStatus, vacancies } from "@/domain/experiences";
import {
  ENCOUNTER,
  KINDS,
  KIND_INFO,
  type Kind,
  accessOf,
  attendanceCount,
  confirmedIn,
  kindPlural,
  linkedTo,
  offersOf,
  withoutOffer,
} from "@/domain/encounters";
import type { Person } from "@/domain/models";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Pages, Pill } from "./registry-ui";
import { AttendanceForm, OfferCreateForm, OfferManageForm } from "./offers";

const initial = { query: "", kind: "Todos", state: "Todas", page: 1 };
const STATES = [
  "Proposta",
  "Aberta",
  "Inscrições encerradas",
  "Realizada",
  "Cancelada",
];
const stateTone = (s: string) =>
  s === "Proposta"
    ? "secondary"
    : s === "Aberta"
      ? "info"
      : s === "Realizada"
        ? "primary"
        : s === "Inscrições encerradas"
          ? "secondary"
          : "neutral";
const kindTag = (k: string) =>
  k === ENCOUNTER ? "is-encounter" : "is-session";
const pl = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const when = (o: RecordData) =>
  [dateLabel(str(o.date)), str(o.time)].filter(Boolean).join(" · ") ||
  "Data não registrada";

export function EncountersView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("c13-encounters", initial);
  const v = { ...initial, ...draft.value };
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const offers = offersOf(state);
  // Indicação encaminhada pela C-09: abre a oferta vinculada, se houver.
  const fromIndication = list(state.indications).find(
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
  const pickedId = str(picked?.id);
  useEffect(() => {
    const body = document.getElementById("le-queue-body");
    const row = body?.querySelector<HTMLElement>(".le-offer.is-selected");
    if (body && row && body.scrollWidth > body.clientWidth)
      body.scrollLeft +=
        row.getBoundingClientRect().left - body.getBoundingClientRect().left;
  }, [pickedId]);
  const pending = withoutOffer(state).filter((i) => {
    const p = personById(str(i.person));
    return (
      !!p &&
      !isTestRecord(p) &&
      (v.kind === "Todos" || str(i.type) === v.kind) &&
      str(i.participation) !== "Cancelada"
    );
  });
  return (
    <div className="lr-page lk-page le-page">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow">Expansão da Jornada</p>
          <h1 id="page-title" tabIndex={-1}>
            Encontros e Sessões
          </h1>
          <p className="lr-lead">
            Organize experiências coletivas, participantes e realização com
            sensibilidade formativa.
          </p>
        </div>
        <p className="le-hero-actions">
          <button
            type="button"
            className="lr-btn le-new-link"
            onClick={() => {
              const d = document.getElementById(
                "le-new",
              ) as HTMLDetailsElement | null;
              if (d) {
                d.open = true;
                d.scrollIntoView({ block: "start", behavior: "smooth" });
              }
            }}
          >
            <Icon name="add_circle" size={18} />
            <span>Nova oferta</span>
          </button>
        </p>
      </header>
      <p className="lk-authorship le-principle">
        <Icon name="diversity_3" size={18} />
        <span>
          <strong>Princípio formativo:</strong> Encontros e Sessões são
          vivências coletivas integradas à Jornada Musical. Não são turmas
          fixas, matrículas adicionais nem Jornadas coletivas: cada participante
          continua na sua Jornada individual, com a própria leitura.
        </span>
      </p>

      <section className="le-kinds" aria-label="Experiências institucionais">
        {KINDS.map((k) => (
          <KindCard key={k} kind={k} offers={offers} />
        ))}
      </section>

      <section
        className="lr-filters le-filters"
        aria-label="Filtros das ofertas"
      >
        <div className="lk-tabs" role="group" aria-label="Tipo de experiência">
          {["Todos", ...KINDS].map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={v.kind === k}
              onClick={() => set({ kind: k })}
            >
              {k === "Todos" ? "Todos" : kindPlural(k)}
              <span className="tab-count">
                {
                  filtered.filter((o) => k === "Todos" || str(o.type) === k)
                    .length
                }
              </span>
            </button>
          ))}
        </div>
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
        <div className="lr-pills">
          <Pill
            label="Situação"
            value={v.state}
            options={["Todas", ...STATES]}
            onChange={(x) => set({ state: x })}
          />
        </div>
      </section>

      <div className="le-review">
        <section
          className="lr-list lk-queue le-queue"
          aria-labelledby="le-queue-title"
        >
          <p className="lr-list-head">
            <span id="le-queue-title">Ofertas de experiências</span>
            <span>
              {slice.rows.length} de {slice.total}
            </span>
          </p>
          <div className="lk-queue-body le-queue-body" id="le-queue-body">
            {slice.rows.map((o) => {
              const vac = vacancies(state, o);
              const isSel = picked?.id === o.id;
              return (
                <article
                  key={str(o.id)}
                  className={`lr-row le-offer ${isSel ? "is-selected" : ""}`}
                  data-offer={str(o.id)}
                  data-kind={str(o.type)}
                >
                  <p className="le-offer-top">
                    <span className={`le-kind ${kindTag(str(o.type))}`}>
                      {str(o.type)}
                    </span>
                    <span
                      className={`le-state tone-${stateTone(str(o.state))}`}
                    >
                      {offerPhase(o) || "Situação não registrada"}
                    </span>
                  </p>
                  <h2>{str(o.title)}</h2>
                  <p className="le-line">
                    <Icon name="calendar_today" size={14} /> {when(o)}
                  </p>
                  <p className="le-offer-foot">
                    <span>
                      Vagas:{" "}
                      <strong>
                        {vac.confirmed}/{vac.capacity} confirmados
                      </strong>
                    </span>
                    {!isSel && (
                      <PortalLink
                        screen="C-13"
                        params={{ "item-offers-coord": str(o.id) }}
                        className="lr-open"
                      >
                        <span className="visually-hidden">Abrir oferta </span>
                        <span className="lk-open-label">Ver experiência</span>
                      </PortalLink>
                    )}
                  </p>
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">
                Nenhuma oferta registrada nesta seleção. Sem oferta, não há
                vaga, data ou grupo a mostrar.
              </p>
            )}
            <Pages
              {...slice}
              label="ofertas"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {picked ? (
          <OfferDetail key={str(picked.id)} o={picked} from={fromIndication} />
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="diversity_3" size={28} />
            <p>
              Selecione uma oferta para consultar objetivo, condições de acesso,
              participantes, presença e histórico.
            </p>
          </div>
        )}
      </div>

      <StaffAvailability />

      <section
        className="lr-card le-pending"
        aria-labelledby="le-pending-title"
      >
        <div className="le-section-head">
          <Icon name="inbox" size={20} />
          <h2 id="le-pending-title">Indicações sem oferta vinculada</h2>
          <span className="tab-count">{pending.length}</span>
        </div>
        <p className="lx-meta">
          Indicações da P-07 preservadas como foram registradas. Sem oferta, não
          há vaga nem inscrição: a decisão e o vínculo com uma oferta são feitos
          na C-09.
        </p>
        {pending.length ? (
          <ul className="le-indications">
            {pending.map((i) => (
              <IndicationRow
                key={str(i.id)}
                i={i}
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

      <details className="lr-card le-new" id="le-new">
        <summary>
          <Icon name="add_circle" size={20} />
          <strong>Nova oferta</strong>
          <Icon name="expand_more" size={20} className="ln-chev" />
        </summary>
        <p className="lx-meta">
          Uma oferta abre vagas para um Encontro ou uma Sessão. Ela não inscreve
          ninguém: os alunos entram pela indicação do professor e pela
          confirmação na C-09.
        </p>
        <OfferCreateForm />
      </details>
    </div>
  );
}

function KindCard({ kind, offers }: { kind: Kind; offers: RecordData[] }) {
  const info = KIND_INFO[kind];
  const mine = offers.filter((o) => str(o.type) === kind);
  const [closed, setClosed] = useState(true);
  return (
    <article
      className={`lr-card le-kind-card ${kindTag(kind)} ${closed ? "is-collapsed" : ""}`}
      data-kind-card={kind}
    >
      <p className="le-kind-head">
        <span className={`le-kind ${kindTag(kind)}`}>{kindPlural(kind)}</span>
        <span className="lx-meta">
          {mine.length}{" "}
          {mine.length === 1 ? "oferta registrada" : "ofertas registradas"}
        </span>
      </p>
      <p className="le-purpose">{info.purpose}</p>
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
      className={`lr-card le-fold ${closed ? "is-collapsed" : ""}`}
      data-section={id}
      aria-labelledby={"le-" + id}
    >
      <div className="le-section-head">
        <Icon name={icon} size={20} />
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

function OfferDetail({ o, from }: { o: RecordData; from?: RecordData }) {
  const { state } = usePortal();
  const vac = vacancies(state, o);
  const linked = linkedTo(state, o);
  const confirmed = confirmedIn(state, o);
  const awaiting = linked.filter(
    (i) => str(i.participation) === "Não confirmada",
  );
  const cancelled = linked.filter((i) => str(i.participation) === "Cancelada");
  const access = accessOf(o);
  const att = attendanceCount(state, o);
  const people = confirmed
    .map((i) => personById(str(i.person)))
    .filter((p): p is Person => !!p);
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
  return (
    <div className="le-main">
      <section className="lr-card le-head" aria-labelledby="le-title">
        <p className="le-offer-top">
          <span className={`le-kind ${kindTag(str(o.type))}`}>
            {str(o.type)}
          </span>
          <span className={`le-state tone-${stateTone(str(o.state))}`}>
            {offerPhase(o) || "Situação não registrada"}
          </span>
        </p>
        <h2 id="le-title" className="le-title">
          {str(o.title)}
        </h2>
        <p className="le-line">
          <Icon name="schedule" size={16} /> {when(o)}
        </p>
        <p className="le-line">
          <Icon name="groups" size={16} /> Grupo / turma registrado:{" "}
          {str(o.group) || "não registrado"}
        </p>
        <p className="lx-meta">
          Oferta criada em{" "}
          {dateLabel(str(o.at).slice(0, 10)) || "data não registrada"}
          {str(o.author) ? " por " + str(o.author) : ""}.
        </p>
        {from && (
          <p className="le-from">
            <Icon name="link" size={16} />
            <span>
              Aberta a partir da indicação de{" "}
              {personById(str(from.person))?.name} ({str(from.type)}).{" "}
              <PortalLink
                screen="C-09"
                params={{ "item-experiences": str(from.id) }}
                className="lr-link"
              >
                Voltar à indicação na C-09
              </PortalLink>
            </span>
          </p>
        )}
      </section>

      {!isLegacyOffer(o) && <NucleiFold o={o} />}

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
                participação; o texto original é preservado e nada é presumido.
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
            participação confirmada. A confirmação é feita na C-09, com decisão
            favorável, condições conferidas e resposta da família.
          </span>
        </p>
        <ul className="le-people">
          {[...confirmed, ...awaiting, ...cancelled].map((i) => (
            <ParticipantRow key={str(i.id)} i={i} o={o} />
          ))}
        </ul>
        {!linked.length && (
          <p className="lr-empty-inline">
            Nenhuma indicação vinculada a esta oferta. A vinculação é feita na
            decisão da C-09.
          </p>
        )}
      </Fold>

      <Fold id="composicao" title="Composição do grupo" icon="tune" collapsed>
        <div className="le-grid">
          <div className="le-box">
            <p className="ln-box-label">Modalidades dos confirmados</p>
            <p>
              {people.length
                ? count(people.map((p) => p.instrument))
                : "Sem participantes confirmados."}
            </p>
          </div>
          <div className="le-box">
            <p className="ln-box-label">Núcleos dos confirmados</p>
            <p>
              {people.length
                ? count(people.map(nucleusOf))
                : "Sem participantes confirmados."}
            </p>
          </div>
        </div>
        <p className="lx-meta">
          O grupo não recebe nível musical próprio: cada participante mantém a
          leitura individual da sua Jornada (C-08). Formação prevista, sala e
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
        <details className="le-manage" id="le-manage">
          <summary>
            <Icon name="edit_calendar" size={18} />
            <strong>Situação da oferta, vagas e realização</strong>
            <Icon name="expand_more" size={20} className="ln-chev" />
          </summary>
          {isProposal(o) ? (
            <p className="lx-meta">
              A situação, as vagas e a realização são geridas depois da
              publicação para os núcleos confirmados.
            </p>
          ) : (
            <OfferManageForm offer={o} />
          )}
        </details>
      </Fold>

      <Fold id="historico" title="Histórico da oferta" icon="history" collapsed>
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
  );
}

function ParticipantRow({ i, o }: { i: RecordData; o: RecordData }) {
  const { state } = usePortal();
  const p = personById(str(i.person));
  if (!p) return null;
  const part = str(i.participation) || "Não confirmada";
  const confirmed = part === "Confirmada";
  const status = confirmed
    ? "Confirmada"
    : part === "Cancelada"
      ? "Cancelada"
      : "Aguardando confirmação";
  return (
    <li
      className={`le-person ${confirmed ? "" : "is-waiting"}`}
      data-indication={str(i.id)}
      data-journey={p.id}
    >
      <span className="lr-avatar" aria-hidden>
        {initials(p.name)}
      </span>
      <div className="le-person-main">
        <p className="le-person-name">
          <strong>{p.name}</strong>
          <span className="le-chip">
            {journeyLabel(p).replace(p.name + " · ", "")} · {p.nucleus}
          </span>
        </p>
        <p className="lx-meta">
          {p.age ? p.age + " anos · " : ""}Professor titular:{" "}
          {currentTeacher(state, p)}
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
            <AttendanceForm offer={o} i={i} />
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
          Indicação na C-09
        </PortalLink>
      </p>
    </li>
  );
}

function IndicationRow({
  i,
  highlight,
}: {
  i: RecordData;
  highlight: boolean;
}) {
  const { state } = usePortal();
  const p = personById(str(i.person))!;
  return (
    <li
      className={`le-indication ${highlight ? "is-selected" : ""}`}
      data-indication={str(i.id)}
      data-journey={p.id}
      data-kind={str(i.type)}
    >
      <p className="le-offer-top">
        <span className={`le-kind ${kindTag(str(i.type))}`}>{str(i.type)}</span>
        <span className="le-state tone-neutral">
          {experienceStatus(state, i)}
        </span>
      </p>
      <p className="le-person-name">
        <strong>{p.name}</strong>
        <span className="le-chip">
          {journeyLabel(p).replace(p.name + " · ", "")} · {p.nucleus}
        </span>
      </p>
      <p className="lx-meta">
        {p.age ? p.age + " anos · " : ""}Indicada por{" "}
        {str(i.author) || "autoria não registrada"} em{" "}
        {dateLabel(str(i.date || i.at))}
      </p>
      {str(i.edition) && (
        <p className="lx-meta">
          Oferta sugerida pelo professor: {str(i.edition)} (sem vínculo nem vaga
          até a decisão na C-09)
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
        Analisar na C-09 <Icon name="north_east" size={16} />
      </PortalLink>
    </li>
  );
}

/**
 * VC-04 · Núcleos participantes da oferta (CT-02, CT-16): resposta por núcleo
 * (basta um coordenador do núcleo) e publicação só para os confirmados.
 */
function NucleiFold({ o }: { o: RecordData }) {
  const { update } = usePortal();
  const { author } = useActingAuthor();
  const [error, setError] = useState("");
  const nuclei = offerNuclei(o);
  const pending = nuclei.filter((n) => nucleusAnswer(o, n) === "Pendente");
  const confirmed = nuclei.filter((n) => nucleusAnswer(o, n) === "Confirmado");
  const published = publishedNuclei(o);
  const canPublish =
    confirmed.length > 0 &&
    (isProposal(o) || confirmed.some((n) => !published.includes(n)));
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
          const a = nucleusAnswer(o, n);
          return (
            <li key={n}>
              <strong>{n}</strong>
              <span
                className={`le-state tone-${a === "Confirmado" ? "primary" : a === "Recusou" ? "neutral" : "secondary"}`}
              >
                {a}
                {published.includes(n) ? " · publicada" : ""}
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
          key={JSON.stringify(o.nucleusResponses)}
          id={"offer-nucleus:" + str(o.id)}
          submit="Conferir resposta do núcleo"
          reviewTitle="Conferir resposta pelo núcleo"
          fields={[
            {
              name: "nucleus",
              label: "Núcleo",
              options: pending,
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
          initial={{ nucleus: pending[0], answer: "Confirmado" }}
          onSave={(s, v) =>
            respondNucleus(
              s,
              o,
              { nucleus: v.nucleus, answer: v.answer, note: v.note },
              author,
            )
          }
        />
      )}
      {canPublish && (
        <p className="le-publish">
          <button
            type="button"
            className="lr-btn"
            onClick={() => {
              try {
                update((s) => publishOffer(s, o, author));
                setError("");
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
function StaffAvailability() {
  const { state, update } = usePortal();
  const { author } = useActingAuthor();
  const [error, setError] = useState("");
  return (
    <section className="lr-card le-staff" aria-labelledby="le-staff-title">
      <div className="le-section-head">
        <Icon name="event_available" size={20} />
        <h2 id="le-staff-title">Disponibilidade dos professores</h2>
      </div>
      <p className="lx-meta">
        Disponibilidade não é confirmação. A Coordenação confirma cada
        participação; depois disso, uma mudança do professor chega como
        sinalização e a participação continua até a decisão daqui.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ul className="le-staff-list">
        {calendarOffers.map((e) => {
          const rows = staffResponses(state, String(e.id));
          const can = rows.filter((r) => r.answer === AVAILABLE).length;
          return (
            <li key={e.id} className="le-staff-item">
              <p className="le-staff-head">
                <strong>{e.title}</strong>
                <span className="lx-meta">
                  {e.date} · {e.time} · {pl(can, "pode", "podem")} participar
                </span>
              </p>
              {rows.length ? (
                <ul className="le-staff-rows">
                  {rows.map((r) => (
                    <li key={r.teacher}>
                      <span className="le-staff-who">
                        <strong>{r.teacher}</strong>
                        <small>{staffStatus(r)}</small>
                      </span>
                      {r.answer === AVAILABLE && !r.confirmation && (
                        <button
                          type="button"
                          className="lr-btn"
                          onClick={() => {
                            try {
                              update((s) =>
                                confirmParticipation(
                                  s,
                                  String(e.id),
                                  r.teacher,
                                  author,
                                ),
                              );
                              setError("");
                            } catch (x) {
                              setError((x as Error).message);
                            }
                          }}
                        >
                          <Icon name="how_to_reg" size={18} />
                          Confirmar participação
                        </button>
                      )}
                      {r.signal && (
                        <div className="le-staff-signal">
                          <p className="lx-meta">
                            Sinalizou: {r.signal.answer}. A participação
                            continua {r.confirmation.toLowerCase()} até a
                            decisão.
                          </p>
                          <RecordForm
                            key={r.signal.at}
                            id={"staff-signal:" + e.id + ":" + r.teacher}
                            submit="Conferir decisão"
                            reviewTitle="Conferir decisão sobre a sinalização"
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
                            onSave={(s, v) =>
                              decideSignal(
                                s,
                                String(e.id),
                                r.teacher,
                                { decision: v.decision, note: v.note },
                                author,
                              )
                            }
                          />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="lr-empty-inline">
                  Nenhum professor respondeu ainda. As respostas chegam pela
                  P-07.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
