"use client";
/**
 * C-09 · Experiências Musicais (composição Stitch final, desktop e mobile).
 * Análise e acompanhamento pedagógico das indicações feitas pelos
 * professores na P-07. Não é agenda de eventos nem lista de apresentações.
 *
 * Fontes: `state.indications` (P-07, sem cópia), Momento Atual da Jornada
 * (`registeredMoment`), ofertas e presença da C-13, Recital da C-12. A
 * decisão usa o formulário existente `experience-decision:` (variante C-09).
 * O Recital tem decisão em camadas na C-12: aqui ele é só consultado e
 * encaminhado, sem duplicar a avaliação.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { personById, momentLabels, journeyLabel } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { list, str, strings, type RecordData } from "@/domain/records";
import { isTestRecord, registeredMoment } from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import {
  EXPERIENCE_TYPES,
  RECITAL,
  STATUS_ORDER,
  experienceStatus,
  offerOf,
  organizationOf,
  realizationOf,
  transitionsOf,
  typeLabel,
  vacancies,
  type ExperienceStatus,
} from "@/domain/experiences";
import { teacherOf } from "./directory";
import { ExperienceDecisionForm } from "@/features/professor/experiences";
import { internalNotesOf } from "@/domain/experience-internal-note";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Pages, Pill } from "./registry-ui";

const initial = {
  query: "",
  type: "Todas",
  edition: "Todas",
  situation: "Todas",
  instrument: "Todas",
  teacher: "Todos",
  nucleus: "Todos",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const tone = (s: string) =>
  s === "Indicada" || s === "Em análise" || s === "Complemento solicitado"
    ? "secondary"
    : s === "Aguardando vaga"
      ? "info"
      : s === "Aprovada" || s === "Confirmada" || s === "Realizada"
        ? "primary"
        : "neutral";
const editionOf = (i: RecordData) =>
  str(i.type) !== RECITAL && str(i.edition) === "Recital Larmonia 2026"
    ? ""
    : str(i.edition);

export function ExperiencesView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("c09-experiences", initial);
  const v = { ...initial, ...draft.value };
  const tests = q.get("registros") === "teste";
  const all = list(state.indications).filter((i) => {
    const p = personById(str(i.person));
    return !!p && (tests || !isTestRecord(p));
  });
  const journey = q.get("j") || "";
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const status = (i: RecordData) => experienceStatus(state, i);
  const person = (i: RecordData) => personById(str(i.person))!;
  const query = searchText(v.query);
  const filtered = all.filter((i) => {
    const p = person(i);
    return (
      (!journey || p.id === journey) &&
      searchText(
        p.name +
          " " +
          p.instrument +
          " " +
          teacherOf(state, p) +
          " " +
          str(i.author),
      ).includes(query) &&
      (v.type === "Todas" || str(i.type) === v.type) &&
      (v.edition === "Todas" || (editionOf(i) || "Sem edição") === v.edition) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.teacher === "Todos" || teacherOf(state, p) === v.teacher) &&
      (v.nucleus === "Todos" || nucleusOf(p) === v.nucleus)
    );
  });
  const rows = filtered
    .filter((i) => v.situation === "Todas" || status(i) === v.situation)
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(status(a)) - STATUS_ORDER.indexOf(status(b)) ||
        str(b.date || b.at).localeCompare(str(a.date || a.at)) ||
        person(a).name.localeCompare(person(b).name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const pickedId = q.get("item-experiences") || "";
  const current =
    all.find((i) => str(i.id) === pickedId) ||
    (journey
      ? all
          .filter((i) => str(i.person) === journey)
          .sort((a, b) => str(b.at).localeCompare(str(a.at)))[0]
      : undefined);
  const [queueOpen, setQueueOpen] = useState(false);
  const queueCollapsed = !!current && !queueOpen;
  const count = (s: ExperienceStatus[]) =>
    all.filter((i) => s.includes(status(i))).length;
  const keep = {
    ...(journey ? { j: journey } : {}),
    ...(tests ? { registros: "teste" } : {}),
  };
  return (
    <div className="lr-page lk-page lx-page">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow d-only">Acompanhamento pedagógico</p>
          <h1 id="page-title" tabIndex={-1}>
            Experiências Musicais
          </h1>
          <p className="lr-lead">
            Analise indicações e organize os próximos passos de cada
            experiência.
          </p>
        </div>
        <p className="lr-hero-chips lx-counts">
          <span className="lr-chip-soft is-secondary">
            <span className="lq-dot" aria-hidden />
            {count(["Indicada", "Em análise", "Complemento solicitado"])}{" "}
            aguardando análise
          </span>
          <span className="lr-chip-soft is-info">
            <span className="lq-dot" aria-hidden />
            {count(["Aguardando vaga"])} aguardando vaga
          </span>
          <span className="lr-chip-soft is-primary">
            <span className="lq-dot" aria-hidden />
            {count([
              "Aprovada",
              "Aguardando vaga",
              "Confirmada",
              "Realizada",
            ])}{" "}
            com decisão favorável
          </span>
          <span className="lr-chip-soft is-neutral">
            <span className="lq-dot" aria-hidden />
            {count(["Não indicada neste momento"])} não indicadas neste momento
          </span>
        </p>
      </header>

      <section
        className="lr-filters lx-filters"
        aria-label="Filtros de experiências"
      >
        <div className="lr-pills">
          <Pill
            label="Experiência"
            value={v.type}
            options={["Todas", ...EXPERIENCE_TYPES]}
            onChange={(x) => set({ type: x })}
          />
          <Pill
            label="Edição"
            value={v.edition}
            options={[
              "Todas",
              ...uniq(all.map((i) => editionOf(i) || "Sem edição")).sort(),
            ]}
            onChange={(x) => set({ edition: x })}
          />
          <Pill
            label="Situação"
            value={v.situation}
            options={["Todas", ...STATUS_ORDER]}
            onChange={(x) => set({ situation: x })}
          />
          <Pill
            label="Núcleo"
            value={v.nucleus}
            options={[
              "Todos",
              ...uniq(all.map((i) => nucleusOf(person(i)))).sort(),
            ]}
            onChange={(x) => set({ nucleus: x })}
          />
          <Pill
            label="Modalidade"
            value={v.instrument}
            options={[
              "Todas",
              ...uniq(all.map((i) => person(i).instrument)).sort(),
            ]}
            onChange={(x) => set({ instrument: x })}
          />
          <Pill
            label="Professor"
            value={v.teacher}
            options={[
              "Todos",
              ...uniq(all.map((i) => teacherOf(state, person(i)))).sort(
                (a, b) => a.localeCompare(b, "pt-BR"),
              ),
            ]}
            onChange={(x) => set({ teacher: x })}
          />
        </div>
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
        {journey && personById(journey) && (
          <p className="lr-note lx-journey-note">
            <Icon name="filter_alt" size={16} />
            Indicações da Jornada {journeyLabel(personById(journey)!)}.{" "}
            <PortalLink
              screen="C-09"
              params={tests ? { registros: "teste" } : {}}
              className="lr-link"
            >
              Ver todas
            </PortalLink>
          </p>
        )}
      </section>

      <div className="lk-review">
        <section
          className={`lr-list lk-queue ${queueCollapsed ? "is-collapsed" : ""}`}
          aria-labelledby="lx-queue-title"
        >
          <p className="lr-list-head">
            <span id="lx-queue-title">
              <span className="d-only">Fila de indicações</span>
              <span className="m-only">Outras indicações</span>
            </span>
            <span>
              {slice.rows.length} de {slice.total}
            </span>
            {current && (
              <button
                type="button"
                className="lr-fold-toggle m-only"
                aria-expanded={!queueCollapsed}
                aria-controls="lx-queue-body"
                aria-label={
                  (queueCollapsed ? "Abrir " : "Recolher ") +
                  "Outras indicações"
                }
                onClick={() => setQueueOpen(queueCollapsed)}
              >
                <Icon
                  name={queueCollapsed ? "expand_more" : "expand_less"}
                  size={22}
                />
              </button>
            )}
          </p>
          <div className="lk-queue-body" id="lx-queue-body">
            {slice.rows.map((i) => {
              const p = person(i);
              const s = status(i);
              const isSel = current?.id === i.id;
              return (
                <article
                  key={str(i.id)}
                  className={`lr-row lk-queue-row lx-queue-row ${isSel ? "is-selected" : ""}`}
                  data-indication={str(i.id)}
                  data-journey={p.id}
                >
                  <div className="lr-row-main">
                    <p className="lk-queue-top">
                      <span>
                        {p.instrument} · {p.nucleus}
                      </span>
                      <span className={`lr-tag tone-${tone(s)}`}>{s}</span>
                    </p>
                    <h2>{p.name}</h2>
                    <p className="lr-row-sub">{teacherOf(state, p)}</p>
                    <p className="lx-row-exp">
                      <Icon
                        name={
                          str(i.type) === RECITAL ? "theater_comedy" : "groups"
                        }
                        size={16}
                      />
                      <span>
                        {typeLabel(str(i.type))}
                        {editionOf(i) ? " · " + editionOf(i) : ""}
                      </span>
                      <span className="lk-when">
                        {dateLabel(str(i.date || i.at))}
                      </span>
                    </p>
                  </div>
                  {!isSel && (
                    <PortalLink
                      screen="C-09"
                      params={{ ...keep, "item-experiences": str(i.id) }}
                      className="lr-open"
                    >
                      <span className="visually-hidden">
                        Abrir indicação de{" "}
                      </span>
                      <span className="lk-open-label">Abrir</span>
                    </PortalLink>
                  )}
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">Nenhuma indicação nesta seleção.</p>
            )}
            <Pages
              {...slice}
              label="indicações"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {current ? (
          <IndicationDetail key={str(current.id)} i={current} />
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="music_note" size={28} />
            <p>
              Selecione uma indicação na fila para analisar o objetivo, o
              momento da Jornada, os cuidados e as condições de participação.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function IndicationDetail({ i }: { i: RecordData }) {
  const { state } = usePortal();
  const { author: actingAuthor } = useActingAuthor();
  const p = personById(str(i.person))!;
  const status = experienceStatus(state, i);
  const recital = str(i.type) === RECITAL;
  const org = organizationOf(str(i.type));
  const moment = registeredMoment(state, p.id);
  const offer = offerOf(state, i);
  const vac = offer ? vacancies(state, offer) : undefined;
  const done = realizationOf(state, i);
  const transitions = transitionsOf(i);
  const internalNotes = internalNotesOf(i);
  const [historyOpen, setHistoryOpen] = useState(false);
  const requested = [
    typeLabel(str(i.type)),
    str(i.type) === "Outra experiência" ? str(i.other) : "",
    editionOf(i),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <div className="lk-doc">
        <section className="lr-card lk-doc-head lx-head">
          <div className="lr-profile-id">
            <span className="lr-avatar lr-avatar--lg" aria-hidden>
              {initials(p.name)}
            </span>
            <div>
              <p className="lk-kicker">
                {p.instrument} · {p.nucleus}
              </p>
              <h2 className="lr-profile-name">{p.name}</h2>
              <p className="lr-row-sub">
                Professor responsável: {teacherOf(state, p)}
              </p>
            </div>
            <p className="lk-doc-chips">
              <span className={`lr-tag tone-${tone(status)}`}>{status}</span>
              <small>Indicado em {dateLabel(str(i.date || i.at))}</small>
            </p>
          </div>
          <dl className="lk-facts lx-facts">
            <div>
              <dt>Docente autor da indicação</dt>
              <dd>{str(i.author) || "Autoria não registrada"}</dd>
            </div>
            <div>
              <dt>Experiência solicitada</dt>
              <dd>{requested}</dd>
            </div>
          </dl>
        </section>
        <p className="lk-authorship">
          <Icon name="verified_user" size={18} />
          <span>
            <strong>Autoria docente preservada:</strong> a Coordenação analisa a
            indicação sem alterar o registro original do professor (P-07).
          </span>
        </p>

        <section className="lr-card lx-card" aria-labelledby="lx-goal">
          <h3 id="lx-goal" className="lx-card-title">
            <Icon name="format_quote" size={20} /> Objetivo pedagógico da
            indicação
          </h3>
          <blockquote className="lx-quote">
            {str(i.contribution) || "Objetivo não registrado na indicação."}
          </blockquote>
          <div className="lx-pairs">
            <div>
              <p className="ln-box-label">
                Evidências que sustentam a indicação
              </p>
              <p>{str(i.evidence) || "Não registradas."}</p>
            </div>
            {recital && (
              <div>
                <p className="ln-box-label">
                  Leitura do professor para a edição
                </p>
                <p>{str(i.reading) || "Não registrada."}</p>
              </div>
            )}
            {str(i.type) === "Prática de Banda" && (
              <div>
                <p className="ln-box-label">
                  Função, instrumento e disponibilidade
                </p>
                <p>{str(i.bandRole) || "Não informados."}</p>
              </div>
            )}
          </div>
          <p className="lx-meta">
            Autor da indicação: {str(i.author) || "não registrado"} · Data da
            indicação: {dateLabel(str(i.date || i.at))}
          </p>
        </section>

        <section className="lr-card lx-card" aria-labelledby="lx-moment">
          <h3 id="lx-moment" className="lx-card-title">
            <Icon name="timeline" size={20} /> Momento da Jornada
          </h3>
          {moment ? (
            <div className="lx-moment">
              {moment.values.slice(0, momentLabels.length).map((val, n) => (
                <div key={n}>
                  <p className="ln-box-label">{momentLabels[n]}</p>
                  <p>
                    {/^\d{4}-\d{2}-\d{2}$/.test(val)
                      ? dateLabel(val)
                      : val || "Não registrado"}
                  </p>
                </div>
              ))}
              <p className="lx-meta lx-span">
                Momento Atual · versão {String(moment.version || 1)} ·{" "}
                {str(moment.author)} · {dateLabel(str(moment.date))}
              </p>
            </div>
          ) : (
            <p className="lr-empty-inline">
              Momento Atual ainda não registrado nesta Jornada.
            </p>
          )}
          <PortalLink screen="C-05" params={{ j: p.id }} className="lr-link">
            Consultar a Jornada completa
            <Icon name="north_east" size={16} />
          </PortalLink>
        </section>

        <section className="lr-card lx-card" aria-labelledby="lx-care">
          <h3 id="lx-care" className="lx-card-title">
            <Icon name="favorite_border" size={20} /> Cuidados e condições de
            participação
          </h3>
          <p className="lx-care">
            {str(i.care) || "Nenhum cuidado ou apoio informado na indicação."}
          </p>
        </section>

        <div className="lx-viability">
          <section className="lr-card lx-card" aria-labelledby="lx-cond">
            <p id="lx-cond" className="ln-box-label">
              Condição de participação
            </p>
            <span
              className={`lr-tag tone-${str(i.conditions) === "Sim" ? "primary" : "neutral"}`}
            >
              {str(i.conditions) === "Sim"
                ? "Condições conferidas"
                : "Condições ainda não conferidas"}
            </span>
            <p className="lx-meta">Registradas pela Coordenação na decisão.</p>
          </section>
          <section className="lr-card lx-card" aria-labelledby="lx-vac">
            <p id="lx-vac" className="ln-box-label">
              Disponibilidade de vaga ou agenda
            </p>
            {offer && vac ? (
              <>
                <span
                  className={`lr-tag tone-${vac.free ? "info" : "neutral"}`}
                >
                  {vac.free}{" "}
                  {vac.free === 1 ? "vaga disponível" : "vagas disponíveis"} de{" "}
                  {vac.capacity}
                </span>
                <p className="lx-meta">
                  {str(offer.title)} · {dateLabel(str(offer.date))} ·{" "}
                  {str(offer.state)}
                </p>
              </>
            ) : (
              <span className="lr-tag tone-neutral">
                {recital
                  ? "Organizada na C-12"
                  : org.screen
                    ? "Sem oferta vinculada"
                    : "Sem oferta estruturada"}
              </span>
            )}
            {str(i.availability) === "Aguardando vaga" && (
              <p className="lx-wait">
                <Icon name="hourglass_top" size={16} />
                <span>
                  <strong>Aguardando vaga:</strong> {str(i.availabilityReason)}.
                  Não garante vaga futura.
                </span>
              </p>
            )}
            <p className="lx-meta">
              A disponibilidade é operacional e independente da análise
              pedagógica.
            </p>
            {org.screen && (
              <PortalLink
                screen={org.screen}
                params={{ "item-experiences": str(i.id) }}
                className="lr-link"
              >
                {org.label}
                <Icon name="north_east" size={16} />
              </PortalLink>
            )}
          </section>
        </div>

        {done && (
          <section
            className="lr-card lx-card lx-done"
            aria-labelledby="lx-done"
          >
            <h3 id="lx-done" className="lx-card-title">
              <Icon name="task_alt" size={20} /> Realização registrada
            </h3>
            <p>
              {done.where}
              {done.what ? " · " + done.what : ""}
              {done.date ? " · " + dateLabel(done.date) : ""}
              {done.participation
                ? " · participação: " + done.participation
                : ""}
            </p>
            {done.note && <p className="lx-meta">{done.note}</p>}
          </section>
        )}
      </div>

      <aside className="lk-side" aria-label="Decisão, participação e histórico">
        <section
          className="lr-card lk-decision lx-decision"
          id="lx-decision"
          aria-labelledby="lx-decision-title"
        >
          <div className="lr-fold-head">
            <h2 id="lx-decision-title">Decisão da Coordenação</h2>
          </div>
          <p className="lk-note">
            A decisão favorável expressa adequação pedagógica neste momento. Não
            garante vaga, horário, grupo, resposta da família nem participação.
          </p>
          {recital ? (
            <p className="lk-decision-state">
              O Recital tem leitura e decisão em camadas próprias. A análise
              desta indicação segue na C-12, sem duplicar a avaliação aqui.{" "}
              <PortalLink
                screen="C-12"
                params={{ "item-experiences": str(i.id) }}
                className="lr-link"
              >
                Analisar no Recital
                <Icon name="north_east" size={16} />
              </PortalLink>
            </p>
          ) : status === "Realizada" ? (
            <p className="lk-decision-state">
              Experiência realizada: o registro de participação está na C-13.
            </p>
          ) : (
            <>
              <ExperienceDecisionForm i={i} c09 />
              <p className="lx-meta">
                Responsável pela análise: {actingAuthor}. A devolutiva é
                mostrada ao professor na P-07; a justificativa interna fica só
                com a Coordenação e a Direção. Cancelar exige motivo.
              </p>
            </>
          )}
        </section>

        <section
          className="lr-card lx-family"
          aria-labelledby="lx-family-title"
        >
          <h2 id="lx-family-title" className="lx-side-title">
            <Icon name="family_restroom" size={20} /> Resposta da família e
            participação
          </h2>
          <dl className="lx-dl">
            <div>
              <dt>Resposta da família</dt>
              <dd>{str(i.family) || "Aguardando"}</dd>
            </div>
            <div>
              <dt>Participação</dt>
              <dd>{str(i.participation) || "Não confirmada"}</dd>
            </div>
          </dl>
          <p className="lx-rule">
            <Icon name="policy" size={16} />
            <span>
              <strong>Regra institucional:</strong> aprovação pedagógica,
              disponibilidade de vaga, confirmação e realização são etapas
              distintas.
            </span>
          </p>
        </section>

        <section
          className={`lr-card lk-versions ${historyOpen ? "" : "is-collapsed"}`}
          aria-labelledby="lx-history-title"
        >
          <div className="lr-fold-head">
            <h2 id="lx-history-title">Histórico da indicação</h2>
            <Icon name="history" size={20} className="d-only" />
            <button
              type="button"
              className="lr-fold-toggle m-only"
              aria-expanded={historyOpen}
              aria-controls="lx-history-body"
              aria-label={
                (historyOpen ? "Recolher " : "Abrir ") +
                "Histórico da indicação"
              }
              onClick={() => setHistoryOpen(!historyOpen)}
            >
              <Icon
                name={historyOpen ? "expand_less" : "expand_more"}
                size={22}
              />
            </button>
          </div>
          <p className="lk-versions-summary m-only">
            {transitions.length + 1}{" "}
            {transitions.length ? "registros" : "registro"} · situação atual:{" "}
            {status}
          </p>
          <div className="lk-versions-body" id="lx-history-body">
            <ol className="ls-history lk-history">
              {transitions.map((t, n) => (
                <li key={n} className={n === 0 ? "is-current" : ""}>
                  <p className="ls-history-meta">
                    <time>{dateLabel(str(t.at))}</time>
                    <span>Decisão da Coordenação</span>
                  </p>
                  <p className="ls-history-author">
                    {str(t.author) || "Autoria não registrada"}
                  </p>
                  {strings(t.changes).length ? (
                    <p className="lk-decision-line">
                      {strings(t.changes).join(" · ")}
                    </p>
                  ) : (
                    <p className="lk-decision-line">Sem mudança de situação</p>
                  )}
                  {str(t.justification) && (
                    <p className="lk-decision-line">
                      Devolutiva: {str(t.justification)}
                    </p>
                  )}
                  {internalNotes
                    .filter((note) => note.at === str(t.at))
                    .map((note) => (
                      <p className="lk-decision-line" key={note.version}>
                        Justificativa interna (versão {note.version}):{" "}
                        {note.text || "removida"}
                      </p>
                    ))}
                </li>
              ))}
              <li className={transitions.length ? "" : "is-current"}>
                <p className="ls-history-meta">
                  <time>{dateLabel(str(i.date || i.at))}</time>
                  <span>Indicação enviada pelo professor</span>
                </p>
                <p className="ls-history-author">
                  {str(i.author) || "Autoria não registrada"}
                </p>
                <p className="lk-decision-line">{requested}</p>
              </li>
            </ol>
          </div>
        </section>
      </aside>
    </>
  );
}
