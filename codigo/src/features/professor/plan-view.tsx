"use client";
import { registeredMoment } from "@/domain/people";
/**
 * P-19 · Planejar aula — composição Stitch final.
 * Planejamento OPCIONAL de uma ocorrência futura específica (plannable()).
 * Privado do professor autor (planFor): não vai para Coordenação, Direção nem
 * substituto (a P-10 não o exibe). Quatro campos oficiais; Objetivo e Atividades
 * obrigatórios só ao salvar. Salvar não registra aula, não altera Momento Atual
 * nem mapa. Versões preservadas; revalidação da ocorrência e conflito de versão
 * no salvamento (mesma regra de antes). Referências da Jornada são consultivas:
 * nada é pré-preenchido no plano.
 */
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { occurrences, personById } from "@/data/catalog";
import { dateLabel, dayLabel, schedule } from "@/domain/selectors";
import {
  assertVersion,
  author,
  event,
  str,
  stamp,
  uid,
  versions,
} from "@/domain/records";
import { hrefFor } from "@/domain/navigation";
import { usePortal } from "@/infrastructure/portal-provider";
import { RecordForm, type FormField } from "@/components/organisms/record-form";
import { RecordTop, SoftChip } from "@/components/molecules/record-layout";
import { Avatar } from "@/components/molecules/ds";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { plannable, planFor, plans, PlanTopics } from "./planning";

export function PlanView({
  personId,
  occurrenceId,
  groupId,
}: {
  personId: string;
  occurrenceId?: string;
  groupId?: string;
}) {
  const { state } = usePortal();
  const router = useRouter();
  const refsBox = useRef<HTMLDetailsElement>(null);
  // Referências consultivas: abertas no computador, recolhidas no celular/tablet.
  useEffect(() => {
    try {
      if (window.matchMedia("(max-width: 1199px)").matches && refsBox.current)
        refsBox.current.open = false;
    } catch {}
  }, []);
  const p = personById(personId);
  if (!p)
    return (
      <div className="lp-rec ds-scope">
        <h1 id="page-title" tabIndex={-1}>
          Planejar aula
        </h1>
        <Empty>Jornada não encontrada. Volte à lista de alunos.</Empty>
      </div>
    );
  const rows = schedule(state, occurrences);
  const options = plannable(state, p.id);
  const o =
    rows.find(
      (x) =>
        x.id === occurrenceId &&
        x.members.includes(p.id) &&
        (options.some((a) => a.id === x.id) || planFor(state, x.id)),
    ) || (occurrenceId ? undefined : options[0]);
  const journey = {
    j: p.id,
    ...(groupId ? { g: groupId, o: occurrenceId } : {}),
  };
  const top = (
    <RecordTop
      journey={journey}
      crumbs={[
        <PortalLink key="a" screen="P-18">
          Agenda
        </PortalLink>,
        <PortalLink key="j" screen="P-03" params={{ j: p.id }}>
          {p.name}
        </PortalLink>,
        <span key="t" aria-current="page">
          Planejar aula
        </span>,
      ]}
    />
  );
  if (!o)
    return (
      <div className="lp-rec lp-rec-plan ds-scope">
        {top}
        <section className="lp-rec-card lp-plan-hero">
          <h1 id="page-title" tabIndex={-1}>
            Planejar aula
          </h1>
          <p className="lp-rec-muted">
            {occurrenceId
              ? "Esta aula não pode mais ser planejada: ela foi cancelada, já foi realizada ou não pertence a este aluno."
              : "Não há aulas futuras na agenda para planejar."}
          </p>
          <PortalLink screen="P-18" className="lp-link">
            Abrir agenda
            <Icon name="chevron_right" size={16} />
          </PortalLink>
        </section>
      </div>
    );
  const old = planFor(state, o.id);
  const editable = options.some((x) => x.id === o.id);
  const moment = registeredMoment(state, p.id);
  const prior = [...state.lessons]
    .filter(
      (l) =>
        l.occurrence !== o.id &&
        l.date <= o.date &&
        l.members.length === o.members.length &&
        l.members.every((m) => o.members.includes(m.id)) &&
        rows.some(
          (x) =>
            x.id === l.occurrence &&
            x.kind === o.kind &&
            x.group === o.group &&
            x.date + x.time < o.date + o.time,
        ),
    )
    .sort((a, b) => {
      return (
        (
          b.date + (rows.find((x) => x.id === b.occurrence)?.time || "")
        ).localeCompare(
          a.date + (rows.find((x) => x.id === a.occurrence)?.time || ""),
        ) || str(b.at).localeCompare(str(a.at))
      );
    })[0];
  const singular = state.professor.singular[p.id];
  const members = o.members.map((id) => personById(id)?.name).filter(Boolean);
  const collective = o.kind !== "Individual";
  const fields: FormField[] = [
    {
      name: "objective",
      label: "1. Objetivo da aula",
      placeholder: "O que você quer que o aluno desenvolva nesta aula?",
      type: "text",
      required: true,
      help: "O que você deseja favorecer nesta aula.",
    },
    {
      name: "activities",
      label: "2. Atividades e sequência",
      placeholder: "Liste as atividades na ordem em que pretende conduzir.",
      required: true,
      help: "Propostas, ordem e estratégias (não é um roteiro engessado).",
    },
    {
      name: "repertoire",
      label: "3. Repertório e materiais · opcional",
      placeholder: "Músicas, exercícios, partituras ou materiais de apoio.",
      help: "Músicas, métodos, partituras ou recursos de apoio.",
    },
    {
      name: "notes",
      label: "4. Observações do plano · opcional",
      placeholder: "Algo a lembrar antes ou durante a aula.",
      help: "Somente deste plano de aula; não é nota da Jornada.",
    },
  ];
  const initial = old
    ? {
        objective: str(old.objective),
        activities: str(old.activities),
        repertoire: str(old.repertoire),
        notes: str(old.notes),
      }
    : { objective: "", activities: "", repertoire: "", notes: "" };
  const all = old ? versions(old) : [];
  const refs = (
    <>
      <article className="lp-rec-card lp-plan-ref">
        <div className="lp-plan-ref-head">
          <h3>
            <span className="lp-dot tone-blue" aria-hidden />
            Momento Atual{collective ? " · " + p.name : ""}
          </h3>
          {moment && (
            <SoftChip tone="blue">
              P-05 · {dateLabel(str(moment.date))}
            </SoftChip>
          )}
        </div>
        {moment ? (
          <dl className="lp-plan-dl">
            <div>
              <dt>Foco atual</dt>
              <dd>{moment.values[1] || "Não registrado"}</dd>
            </div>
            <div>
              <dt>Conteúdos e repertório</dt>
              <dd>{moment.values[2] || "Não registrado"}</dd>
            </div>
            <div>
              <dt>Estratégias</dt>
              <dd>{moment.values[3] || "Não registrado"}</dd>
            </div>
            <div>
              <dt>Cuidados pedagógicos</dt>
              <dd>{moment.values[4] || "Não registrado"}</dd>
            </div>
          </dl>
        ) : (
          <p className="lp-rec-muted">Momento Atual ainda não registrado.</p>
        )}
        <PortalLink screen="P-05" params={{ j: p.id }} className="lp-link">
          Consultar Momento Atual
          <Icon name="north_east" size={16} />
        </PortalLink>
      </article>
      <article className="lp-rec-card lp-plan-ref">
        <div className="lp-plan-ref-head">
          <h3>
            <span className="lp-dot tone-orange" aria-hidden />
            {o.orientation
              ? "Orientação desta aula"
              : "Continuidade da aula anterior"}
          </h3>
          {prior && !o.orientation && (
            <SoftChip tone="amber">P-04 · {dateLabel(prior.date)}</SoftChip>
          )}
        </div>
        <p className="lp-plan-quote">
          {str(o.orientation) ||
            prior?.next ||
            "Sem continuidade anterior registrada."}
        </p>
      </article>
      {singular?.active && (
        <article className="lp-rec-card lp-plan-ref">
          <div className="lp-plan-ref-head">
            <h3>
              <span className="lp-dot tone-yellow" aria-hidden />
              Orientações do Singular
            </h3>
          </div>
          <ul className="lp-plan-list">
            {(Array.isArray(singular.plan)
              ? singular.plan
              : String(singular.plan).split("\n")
            ).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </article>
      )}
      {o.members
        .filter((id) => id !== p.id)
        .map((id) => {
          const m = state.moments[id];
          return (
            <details className="lp-rec-card lp-plan-ref is-member" key={id}>
              <summary>
                Referências individuais · {personById(id)?.name || id}
                <Icon name="expand_more" size={18} />
              </summary>
              <dl className="lp-plan-dl">
                <div>
                  <dt>Foco atual</dt>
                  <dd>{m?.values[1] || "Não registrado"}</dd>
                </div>
                <div>
                  <dt>Estratégias</dt>
                  <dd>{m?.values[3] || "Não registrado"}</dd>
                </div>
                <div>
                  <dt>Cuidados</dt>
                  <dd>{m?.values[4] || "Não registrado"}</dd>
                </div>
              </dl>
              <PortalLink screen="P-03" params={{ j: id }} className="lp-link">
                Consultar jornada individual
                <Icon name="chevron_right" size={16} />
              </PortalLink>
            </details>
          );
        })}
    </>
  );
  return (
    <div className="lp-rec lp-rec-plan ds-scope">
      {top}
      <section
        className="lp-rec-card lp-plan-hero"
        aria-labelledby="page-title"
      >
        <div className="lp-plan-hero-main">
          <div className="lp-plan-chips">
            <span className="lp-plan-chip tone-blue">
              <Icon name="event" size={16} />
              {editable ? "Aula futura" : "Aula"} · {dateLabel(o.date)} ·{" "}
              {o.time}
              {o.end ? "–" + o.end : ""}
            </span>
            <span className="lp-plan-chip tone-amber">
              <Icon name="person" size={16} />
              {p.instrument} · {collective ? o.name : "Individual"} · {author}
            </span>
          </div>
          <h1 id="page-title" tabIndex={-1}>
            Planejar aula
          </h1>
          <p className="lp-rec-lead">
            Apoio intencional para conduzir a aula. O preenchimento é opcional e
            flexível: planejar não é meta nem avaliação.
          </p>
        </div>
        <div className="lp-plan-hero-side">
          <div className="lp-plan-person">
            <Avatar name={collective ? o.name : p.name} tone="blue" />
            <div>
              <strong>
                {collective ? o.name : p.name}
                {!collective && p.age ? ` · ${p.age} anos` : ""}
              </strong>
              <span>
                {collective
                  ? members.join(", ")
                  : p.instrument + " · " + p.nucleus}
              </span>
            </div>
          </div>
          {options.length > 1 && (
            <label className="lp-plan-switch">
              <Icon name="swap_horiz" size={18} />
              <span className="visually-hidden">Trocar aula</span>
              <select
                value={editable ? o.id : ""}
                onChange={(e) =>
                  router.push(
                    hrefFor("P-19", {
                      j: p.id,
                      o: e.target.value,
                      g: groupId,
                    }),
                  )
                }
              >
                {!editable && <option value="">Trocar aula</option>}
                {options.slice(0, 12).map((x) => (
                  <option key={x.id} value={x.id}>
                    {dateLabel(x.date)} · {x.time}
                    {x.kind !== "Individual" ? " · " + x.name : ""}
                    {planFor(state, x.id) ? " · planejada" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <p className="lp-plan-private">
          <Icon name="lock" size={16} />
          Planejamento privado do professor autor. Não é compartilhado com a
          Coordenação, a Direção ou o substituto.
          {collective && members.length
            ? " Vale para toda a aula: " + members.join(", ") + "."
            : ""}
        </p>
      </section>

      <div className="lp-plan-grid">
        <aside className="lp-plan-refs" aria-labelledby="plan-refs-title">
          <details className="lp-plan-refs-box" open ref={refsBox}>
            <summary>
              <h2 id="plan-refs-title">
                <Icon name="menu_book" size={22} />
                Referências pedagógicas
              </h2>
              <SoftChip>Consultivo</SoftChip>
              <Icon name="expand_more" size={20} className="lp-plan-caret" />
            </summary>
            <div className="lp-plan-refs-body">{refs}</div>
          </details>
        </aside>
        <section className="lp-plan-main" aria-labelledby="plan-main-title">
          <div className="lp-plan-main-head">
            <h2 id="plan-main-title">
              <Icon name="edit_note" size={22} />
              Plano da aula
            </h2>
            {old && (
              <SoftChip tone="blue">Versão {str(old.version)} salva</SoftChip>
            )}
          </div>
          {editable ? (
            <>
              <p className="lp-plan-info">
                <Icon name="info" size={18} />
                <span>
                  Os campos <strong>1 e 2</strong> são obrigatórios apenas ao
                  salvar o planejamento. O rascunho aceita preenchimento
                  parcial.
                </span>
              </p>
              <div className="lp-rec-card lp-plan-form">
                <RecordForm
                  variant="stitch"
                  key={o.id + "-" + str(old?.version || 0)}
                  id={"plan:" + o.id}
                  submit="Salvar planejamento"
                  submitIcon="check"
                  reviewTitle="Conferir planejamento"
                  initial={initial}
                  fields={fields}
                  onSave={(s, v) => {
                    const current = planFor(s, o.id);
                    if (plans(s)[o.id] && !current)
                      throw Error(
                        "Planejamento de outro autor: solicite a conferência do vínculo docente.",
                      );
                    assertVersion(current, old);
                    const actual = plannable(s, p.id).find(
                      (x) => x.id === o.id,
                    );
                    if (
                      !actual ||
                      actual.members.join("|") !== o.members.join("|") ||
                      actual.group !== o.group
                    )
                      throw Error(
                        "A situação ou os participantes da aula mudaram. Reabra o planejamento antes de salvar.",
                      );
                    const plan = {
                      id: str(old?.id) || uid(),
                      occurrence: o.id,
                      members: o.members,
                      date: o.date,
                      at: stamp(),
                      author,
                      owner: author,
                      version: Number(old?.version || 0) + 1,
                      objective: v.objective,
                      activities: v.activities,
                      repertoire: v.repertoire || "",
                      notes: v.notes || "",
                      previous: old || null,
                    };
                    return event(
                      {
                        ...s,
                        professor: {
                          ...s.professor,
                          plans: { ...plans(s), [o.id]: plan },
                        },
                      },
                      "Planejamento de aula salvo",
                      // Auditoria registra autoria e data, sem o conteúdo: o plano é só do professor.
                      "Conteúdo visível somente ao professor.",
                      o.members,
                    );
                  }}
                />
              </div>
            </>
          ) : (
            <div className="lp-rec-card lp-plan-form">
              <p className="lp-plan-info">
                <Icon name="lock_clock" size={18} />
                <span>
                  Aula encerrada, passada ou cancelada: o planejamento fica
                  preservado somente para consulta.
                </span>
              </p>
              {old && <PlanTopics plan={old} />}
            </div>
          )}
          {all.length > 0 && (
            <details className="lp-rec-card lp-plan-versions">
              <summary>
                <Icon name="history" size={18} />
                Histórico do planejamento ({all.length}{" "}
                {all.length === 1 ? "versão" : "versões"})
                <Icon name="expand_more" size={18} />
              </summary>
              {all.map((v, i) => (
                <div className="topic" key={i}>
                  <h3>
                    Versão {str(v.version)} · {dateLabel(str(v.at))}
                  </h3>
                  <PlanTopics plan={v} />
                </div>
              ))}
            </details>
          )}
          <p className="lp-plan-foot">
            <Icon name="event_note" size={16} />
            <span>
              {dayLabel(o.date)}. Planejar é intenção; o que aconteceu é
              registrado depois do encontro.{" "}
              <PortalLink
                screen={o.substitute ? "P-10" : "P-04"}
                params={{ j: p.id, o: o.id, g: groupId }}
                className="lp-link"
              >
                Registrar esta aula depois do encontro
              </PortalLink>
            </span>
          </p>
        </section>
      </div>
    </div>
  );
}
