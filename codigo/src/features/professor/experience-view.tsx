"use client";
/**
 * P-07 · Experiências (composição Stitch) — visão do professor.
 * O professor INDICA; a Coordenação analisa e confirma. Nada aqui inscreve o
 * aluno, garante vaga ou confirma participação. Ofertas vêm apenas da base
 * (Recital da programação institucional e ofertas criadas pela Coordenação).
 * Regras de indicação e de apresentação: experiences.tsx (inalteradas).
 */
import { useEffect, useState } from "react";
import { personById, calendarOffers } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import {
  author,
  list,
  obj,
  str,
  strings,
  type RecordData,
} from "@/domain/records";
import type { Person } from "@/domain/models";
import { dateLabel } from "@/domain/selectors";
import {
  RecordForm,
  type FormField,
  type FormSection,
} from "@/components/organisms/record-form";
import {
  ContextPanel,
  RecordIdentity,
  RecordTitle,
  RecordTop,
  SoftChip,
} from "@/components/molecules/record-layout";
import { Empty } from "@/components/molecules/section";
import { Icon } from "@/components/atoms/icon";
import { presentationMatches } from "@/domain/recital";
import { withoutInternalNote } from "@/domain/experience-internal-note";
import { setAvailability } from "@/domain/shared-rules";
import {
  participationLabel,
  reachesNucleus,
  staffRecord,
  staffStatus,
} from "@/domain/encounter-flow";
import { PortalLink } from "@/components/atoms/portal-link";
import {
  indicationFields,
  indicationInitial,
  saveIndication,
  PresentationForm,
} from "./experiences";

interface Available {
  key: string;
  type: string;
  title: string;
  when?: string;
  where?: string;
  details: [string, string][];
  state?: string;
  open: boolean;
  initial: Record<string, string>;
  draftKey: string;
  offerId?: string;
}

const RECITAL = "Recital / apresentação";
const typeLabel = (t: string) =>
  t === RECITAL
    ? "Recital"
    : t === "Quero avaliar com a Coordenação"
      ? "Avaliar com a Coordenação"
      : t;

function decisionTone(state: string) {
  return state === "Favorável" ? "blue" : "amber";
}

/** Formulário de indicação (mesmos campos e regra; campos condicionais). */
function IndicationForm({
  person,
  item,
  onClose,
}: {
  person: Person;
  item: Available;
  onClose: () => void;
}) {
  const { notice } = usePortal();
  const fields: FormField[] = indicationFields.map((f) => {
    const base = {
      ...f,
      group: ["contribution", "evidence", "care"].includes(f.name)
        ? "leitura"
        : "experiencia",
    };
    if (f.name === "reading")
      return { ...base, when: (v) => v.type === RECITAL };
    if (f.name === "other")
      return {
        ...base,
        label: "Qual outra experiência?",
        placeholder: "Digite o nome da experiência",
        required: true,
        when: (v) => v.type === "Outra experiência",
      };
    if (f.name === "bandRole")
      return {
        ...base,
        label: "Função / instrumento e disponibilidade",
        placeholder: "Ex.: violão base, disponível às terças à tarde.",
        when: (v) => v.type === "Prática de Banda",
      };
    if (f.name === "edition")
      return {
        ...base,
        help: "Preenchido com a experiência escolhida; a Coordenação vincula a oferta.",
      };
    if (f.name === "contribution")
      return {
        ...base,
        label: "Por que esta experiência faz sentido agora?",
        placeholder: "Conte o que no momento do aluno motiva a indicação.",
        help: "O que ela pode favorecer na jornada, em linguagem observável.",
      };
    return base;
  });
  const sections: Record<string, FormSection> = {
    experiencia: {
      number: 1,
      title: "Experiência indicada",
      lead: (
        <p className="lp-exp-context">
          <Icon name="link" size={16} />
          <span>
            Vinculada a <strong>{person.name}</strong> · {person.instrument} ·{" "}
            {person.nucleus} · {author}
          </span>
        </p>
      ),
    },
    leitura: {
      number: 2,
      title: "Leitura pedagógica da indicação",
      note: (
        <p className="lp-rec-note">
          <Icon name="info" size={18} />
          <span>
            A indicação é pedagógica; a confirmação da participação é
            organizacional e cabe à Coordenação.
          </span>
        </p>
      ),
    },
  };
  return (
    <section
      className="lp-rec-card lp-exp-form"
      id="exp-form"
      aria-labelledby="exp-form-title"
    >
      <div className="lp-rec-card-head">
        <span className="lp-rec-head-icon" aria-hidden>
          <Icon name="assignment" size={22} />
        </span>
        <div>
          <span className="ds-label">Ficha de indicação docente</span>
          <h2 id="exp-form-title">
            Indicar {person.name.split(" ")[0]} · {item.title}
          </h2>
        </div>
        <SoftChip>Em edição</SoftChip>
      </div>
      <RecordForm
        key={item.draftKey}
        id={item.draftKey}
        fields={fields}
        initial={item.initial}
        onSave={saveIndication(person.id)}
        onSaved={() => {
          notice("Indicação enviada para análise da Coordenação.");
          onClose();
        }}
        variant="stitch"
        sections={sections}
        draftLabel="Rascunho salvo"
        submitIcon="send"
        submit="Conferir e enviar à Coordenação"
        reviewTitle="Conferir indicação"
        actions={
          <button type="button" className="lp-form-secondary" onClick={onClose}>
            Fechar ficha
          </button>
        }
      />
    </section>
  );
}

export function TeacherExperiences({ personId }: { personId: string }) {
  const { state, update, notice } = usePortal();
  const p = personById(personId);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<RecordData | null>(null);
  const view = useDraft("experience-view:" + personId, { type: "Todos" });
  useEffect(() => {
    if (selected)
      document
        .getElementById("exp-form")
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [selected]);
  if (!p)
    return (
      <div className="lp-rec ds-scope">
        <RecordTitle title="Experiências Musicais" />
        <Empty>Jornada não encontrada.</Empty>
      </div>
    );
  const first = p.name.split(" ")[0];
  // CT-02: o professor vê a oferta só depois de publicada para o núcleo da
  // Jornada (ofertas antigas, sem núcleos, continuam como estavam).
  const offers = list(obj(state.coordination).offers).filter((o) =>
    reachesNucleus(o, p.nucleus),
  );
  // CT-01: a P-07 lê a indicação sem a justificativa interna (C1).
  const indications = list(state.indications)
    .filter((i) => i.person === p.id)
    .map(withoutInternalNote);
  const presentations = list(state.presentations).filter((x) =>
    strings(x.members).includes(p.id),
  );
  const available: Available[] = [
    {
      key: "recital",
      type: RECITAL,
      title: "Recital Larmonia 2026",
      when: "9 a 11 de outubro",
      where: "Sesc Cajuína",
      details: [
        [
          "Datas de apresentação",
          "09/10, 10/10 ou 11/10 — definidas pela Coordenação",
        ],
      ],
      open: true,
      initial: indicationInitial,
      draftKey: "experience:" + p.id,
    },
    ...offers.map(
      (o): Available => ({
        key: "offer-" + str(o.id),
        type: str(o.type),
        title: str(o.title),
        when: [
          /^\d{4}-\d{2}-\d{2}$/.test(str(o.date))
            ? dateLabel(str(o.date))
            : str(o.date),
          str(o.time),
        ]
          .filter(Boolean)
          .join(" · "),
        where: str(o.group),
        details: [
          ["Objetivo", str(o.objective)],
          ["Público e critérios", str(o.audience)],
          [
            "Condição de participação",
            [participationLabel(o), str(o.conditions)]
              .filter(Boolean)
              .join(" · "),
          ],
          [
            "Vagas",
            list(state.indications).filter(
              (i) => i.offerId === o.id && i.participation === "Confirmada",
            ).length +
              " de " +
              str(o.capacity) +
              " confirmadas pela Coordenação",
          ],
        ],
        state: str(o.state),
        open: o.state === "Aberta",
        initial: {
          type: str(o.type),
          edition: str(o.title) + " · " + str(o.date),
        },
        draftKey: "experience:" + p.id + ":" + str(o.id),
        offerId: str(o.id),
      }),
    ),
    {
      key: "other",
      type: "Outras",
      title: "Outra experiência musical",
      details: [
        [
          "Tipos",
          "Encontro Musical, Sessão Musical, Prática de Banda, outra experiência ou avaliação com a Coordenação",
        ],
        ["Oferta", "A Coordenação vincula a oferta quando houver"],
      ],
      open: true,
      initial: { type: "Encontro Musical", edition: "" },
      draftKey: "experience:" + p.id + ":outra",
    },
  ];
  const types = [
    "Todos",
    ...new Set(available.map((a) => (a.type === RECITAL ? "Recital" : a.type))),
  ];
  const filter = view.value.type;
  const shown = available.filter(
    (a) =>
      filter === "Todos" ||
      (a.type === RECITAL ? "Recital" : a.type) === filter,
  );
  const current = available.find((a) => a.key === selected);
  const existing = (a: Available) =>
    indications.find(
      (i) =>
        i.participation !== "Cancelada" &&
        (a.offerId
          ? i.offerId === a.offerId ||
            (i.type === a.type && i.edition === a.initial.edition)
          : a.type === RECITAL && i.type === RECITAL),
    );
  const offerTitle = (i: RecordData) =>
    str(offers.find((o) => o.id === i.offerId)?.title) ||
    (i.type !== RECITAL && i.edition === "Recital Larmonia 2026"
      ? ""
      : str(i.edition)) ||
    "Não vinculada";
  return (
    <div className="lp-rec lp-rec-exp ds-scope">
      <RecordTop
        crumbs={["Professor", "Meus alunos", p.name, "Experiências"]}
        journey={{ j: p.id }}
        reverse
      />
      <RecordTitle
        title="Experiências Musicais"
        icon="celebration"
        chip={<SoftChip tone="blue">Indicação pedagógica</SoftChip>}
        lead="Oportunidades de palco, prática compartilhada e vivência musical. O professor indica; a Coordenação analisa e confirma a participação."
      />
      <RecordIdentity
        person={p}
        note={author}
        side={
          <span className="lp-rec-journey-tag">
            <span className="ds-label">Jornada</span>
            <strong>
              {p.instrument} · {p.nucleus}
            </strong>
          </span>
        }
      />
      <div className="lp-exp-bar">
        <nav className="ds-segmented lp-exp-tabs" aria-label="Seções da página">
          <a href="#exp-available">
            <span className="d-only">Experiências disponíveis</span>
            <span className="m-only">Disponíveis</span>
            <span className="ds-segmented-count">{available.length}</span>
          </a>
          <a href="#exp-indications">
            <span className="d-only">Indicações da jornada</span>
            <span className="m-only">Indicações</span>
            <span className="ds-segmented-count">{indications.length}</span>
          </a>
        </nav>
        <div
          className="lp-exp-types"
          role="group"
          aria-label="Filtrar experiências por tipo"
        >
          <span className="ds-label d-only">Tipo:</span>
          {types.map((t) => (
            <button
              type="button"
              key={t}
              aria-pressed={filter === t}
              onClick={() => view.save({ type: t })}
            >
              {t === "Todos" ? "Todos os tipos" : t}
            </button>
          ))}
        </div>
      </div>
      <div className="lp-rec-grid">
        <aside className="lp-rec-side" aria-label="Indicações e programação">
          <section
            className="lp-rec-card lp-exp-indications"
            id="exp-indications"
            aria-labelledby="exp-ind-title"
          >
            <div className="lp-exp-side-head">
              <h2 id="exp-ind-title">
                <Icon name="history_edu" size={22} />
                Indicações da jornada
              </h2>
              <span className="lp-rec-muted">
                {indications.length === 1
                  ? "1 registrada"
                  : indications.length + " registradas"}
              </span>
            </div>
            {indications.map((i) => (
              <article className="lp-exp-ind" key={str(i.id)}>
                <div className="lp-exp-ind-head">
                  <strong>{typeLabel(str(i.type))}</strong>
                  <span
                    className={`lp-state-tag tone-${decisionTone(str(i.state))}`}
                  >
                    {str(i.state) || "Em análise"}
                  </span>
                </div>
                <p className="lp-exp-ind-meta">
                  {offerTitle(i)}
                  {str(i.date)
                    ? " · enviada em " +
                      str(i.date).split("-").reverse().join("/")
                    : ""}
                </p>
                <p className="lp-exp-ind-part">
                  Participação: <strong>{str(i.participation)}</strong>
                </p>
                <details className="lp-rec-more">
                  <summary>
                    Ver indicação e devolutiva
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <div className="lp-exp-ind-body">
                    {i.type === RECITAL && str(i.reading) && (
                      <p>
                        <span className="ds-label">Leitura para a edição</span>
                        {str(i.reading)}
                      </p>
                    )}
                    {str(i.other) && <p>{str(i.other)}</p>}
                    <p>
                      <span className="ds-label">Por que agora</span>
                      {str(i.contribution)}
                    </p>
                    <p>
                      <span className="ds-label">Evidências</span>
                      {str(i.evidence)}
                    </p>
                    {str(i.care) && (
                      <p>
                        <span className="ds-label">Cuidados e apoios</span>
                        {str(i.care)}
                      </p>
                    )}
                    <p>
                      <span className="ds-label">Oferta</span>
                      {offerTitle(i)}
                    </p>
                    {(str(i.attendance) || str(i.attendanceNote)) && (
                      <p>
                        <span className="ds-label">
                          Participação registrada
                        </span>
                        {str(i.attendance)} · {str(i.attendanceNote)}
                      </p>
                    )}
                    <p>
                      <span className="ds-label">
                        Devolutiva da Coordenação
                      </span>
                      {str(i.response) || "Aguardando análise"}
                    </p>
                    {list(i.history).length > 0 && (
                      <div>
                        <span className="ds-label">Histórico de decisões</span>
                        {list(i.history).map((h, n) => (
                          <p key={n}>
                            {str(h.state)} · {str(h.participation)} ·{" "}
                            {str(h.response)}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
                {i.participation === "Confirmada" && i.type === RECITAL && (
                  <button
                    type="button"
                    className="lp-rec-soft-button"
                    onClick={() =>
                      setEditing(
                        presentations.find((x) =>
                          presentationMatches(x, i),
                        ) || {
                          edition: str(i.edition),
                        },
                      )
                    }
                  >
                    <Icon name="mic" size={18} />
                    Preparar apresentação
                  </button>
                )}
              </article>
            ))}
            {!indications.length && (
              <p className="lp-rec-muted">
                Nenhuma indicação nesta jornada. Escolha uma experiência para
                indicar.
              </p>
            )}
            {presentations.length > 0 && (
              <div className="lp-exp-presentations">
                <span className="ds-label">Apresentações</span>
                {presentations.map((x) => (
                  <div className="lp-exp-pres" key={str(x.id)}>
                    <strong>{str(x.song)}</strong>
                    <small>
                      {str(x.edition) || "Edição não registrada"} ·{" "}
                      {str(x.formation)} · {str(x.duration)}s ·{" "}
                      {str(x.eventDate)} · {str(x.preparation)}
                    </small>
                    <button
                      type="button"
                      className="lp-link"
                      onClick={() => setEditing(x)}
                    >
                      Editar apresentação
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
          <ContextPanel
            icon="event"
            title="Programação institucional"
            meta="Encontros Musicais · sua disponibilidade"
          >
            {calendarOffers.map((o) => (
              <div className="lp-exp-avail" key={o.id}>
                <strong>{o.title}</strong>
                <small>
                  {o.date} · {o.time} ·{" "}
                  {staffStatus(staffRecord(state, String(o.id), author))}
                </small>
                <div className="lp-exp-avail-actions">
                  {["Disponível", "Indisponível"].map((a, n) => (
                    <button
                      type="button"
                      key={a}
                      aria-pressed={state.availability[o.id] === a}
                      onClick={() => {
                        try {
                          // CT-03: resposta por professor; após a confirmação, vira sinalização.
                          update((s) => setAvailability(s, String(o.id), a));
                          notice("Disponibilidade registrada.");
                        } catch {}
                      }}
                    >
                      {n ? "Não posso" : "Posso participar"}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <p className="lp-rec-muted">
              Disponibilidade do professor para a escala. A Coordenação confirma
              a escala após receber as respostas.
            </p>
          </ContextPanel>
        </aside>
        <div className="lp-rec-main" id="exp-available">
          <div className="lp-exp-main-head">
            <h2>Experiências abertas para indicação</h2>
            <span className="lp-rec-muted">
              {shown.length === 1 ? "1 opção" : shown.length + " opções"}
            </span>
          </div>
          {shown.map((a) => {
            const ind = existing(a);
            return (
              <article
                className={`lp-rec-card lp-xp-card ${a.key === "recital" ? "is-featured" : ""}`}
                key={a.key}
              >
                <div className="lp-xp-card-top">
                  <span className="lp-exp-type">
                    {a.type === "Outras"
                      ? "Outras experiências"
                      : typeLabel(a.type)}
                  </span>
                  {a.state && (
                    <span
                      className={`lp-state-tag tone-${a.state === "Aberta" ? "blue" : "neutral"}`}
                    >
                      {a.state}
                    </span>
                  )}
                  {(a.when || a.where) && (
                    <span className="lp-exp-when">
                      <Icon name="calendar_month" size={16} />
                      {[a.when, a.where].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </div>
                <h3>{a.title}</h3>
                <dl className="lp-exp-details">
                  {a.details
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                </dl>
                <div className="lp-xp-card-actions">
                  {ind ? (
                    <a className="lp-link" href="#exp-indications">
                      <Icon name="check" size={16} />
                      Indicação já registrada · {str(ind.state)}
                    </a>
                  ) : (
                    <span className="lp-rec-muted lp-exp-hint">
                      {a.open
                        ? "Indicação para análise da Coordenação"
                        : "Oferta sem novas indicações"}
                    </span>
                  )}
                  {a.open && !ind && (
                    <button
                      type="button"
                      className={
                        a.key === "recital"
                          ? "lp-rec-primary"
                          : "lp-rec-soft-button"
                      }
                      aria-expanded={selected === a.key}
                      aria-controls="exp-form"
                      onClick={() => setSelected(a.key)}
                    >
                      <Icon name="person_add" size={20} />
                      {a.key === "other"
                        ? "Indicar outra experiência"
                        : `Indicar ${first} para ${a.key === "recital" ? "o Recital" : "esta experiência"}`}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
          {current && (
            <IndicationForm
              person={p}
              item={current}
              onClose={() => setSelected(null)}
            />
          )}
          {editing && (
            <div className="lp-rec-card lp-exp-presentation-form">
              <PresentationForm
                key={str(editing.id) || "new:" + str(editing.edition)}
                personId={p.id}
                old={editing}
                onDone={() => setEditing(null)}
              />
            </div>
          )}
          <p className="lp-rec-footnote">
            <Icon name="info" size={16} />
            Indicar não inscreve o aluno nem garante vaga. A participação só é
            confirmada pela Coordenação.
          </p>
          <PortalLink screen="P-03" params={{ j: p.id }} className="lp-link">
            Voltar à Jornada
          </PortalLink>
        </div>
      </div>
    </div>
  );
}
