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
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import { Dropdown } from "@/components/molecules/dropdown";
import { LessonStrip, SideCard, TeacherHead } from "./teacher-head";
import { Modal } from "@/components/organisms/modal";
import { useLessonModal } from "./lesson-modal";
import type { PortalState } from "@/domain/models";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { plannable, planFor, plans, PlanTopics } from "./planning";

export function PlanView({
  personId,
  occurrenceId,
  groupId,
  onClose,
  onSelect,
}: {
  personId: string;
  occurrenceId?: string;
  groupId?: string;
  /** Abre em modal sobre a tela de origem (Agenda, Jornada). */
  onClose?: () => void;
  /** No modal, trocar de aula troca o conteúdo sem sair da tela. */
  onSelect?: (occurrenceId: string) => void;
}) {
  const { state, notice } = usePortal();
  const router = useRouter();
  const refsBox = useRef<HTMLDetailsElement>(null);
  const lessonModal = useLessonModal();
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
  if (!o && onClose)
    return (
      <Modal
        icon="edit_calendar"
        tone="green"
        eyebrow={p.name}
        title="Planejar aula"
        closeLabel="Fechar o planejamento"
        onClose={onClose}
      >
        <div className="pz-empty">
          <span className="pz-empty-icon" aria-hidden>
            <Icon name="event_busy" size={28} />
          </span>
          <strong>
            {occurrenceId ? "Esta aula não pode mais ser planejada" : "Nenhuma aula futura para planejar"}
          </strong>
          <p className="pz-muted">
            {occurrenceId
              ? "Ela foi cancelada, já foi realizada ou não pertence a este aluno."
              : "Quando houver aulas futuras na agenda, você poderá planejá-las aqui."}
          </p>
        </div>
      </Modal>
    );
  if (!o)
    return (
      <div className="pz pz-plan ds-scope">
        <TeacherHead
          kicker="Agenda · Planejamento"
          icon="edit_calendar"
          tone="green"
          title="Planejar aula"
          journey={journey}
          person={p}
        />
        <div className="pz-panel">
          <div className="pz-empty tone-green">
            <span className="pz-empty-icon" aria-hidden>
              <Icon name="event_busy" size={28} />
            </span>
            <strong>
              {occurrenceId ? "Esta aula não pode mais ser planejada" : "Nenhuma aula futura para planejar"}
            </strong>
            <p className="pz-muted">
              {occurrenceId
                ? "Ela foi cancelada, já foi realizada ou não pertence a este aluno."
                : "Quando houver aulas futuras na agenda, você poderá planejá-las aqui."}
            </p>
            <PortalLink screen="P-18" className="pz-btn is-primary">
              <Icon name="calendar_month" size={18} />
              Abrir agenda
            </PortalLink>
          </div>
        </div>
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
      label: "Objetivo da aula",
      group: "intencao",
      placeholder: "O que você quer que o aluno desenvolva nesta aula?",
      type: "text",
      required: true,
      help: "O que você deseja favorecer nesta aula.",
    },
    {
      name: "activities",
      label: "Atividades e sequência",
      group: "intencao",
      placeholder: "Liste as atividades na ordem em que pretende conduzir.",
      required: true,
      help: "Propostas, ordem e estratégias (não é um roteiro engessado).",
    },
    {
      name: "repertoire",
      label: "Repertório e materiais",
      group: "recursos",
      placeholder: "Músicas, exercícios, partituras ou materiais de apoio.",
      help: "Músicas, métodos, partituras ou recursos de apoio.",
    },
    {
      name: "notes",
      label: "Observações do plano",
      group: "recursos",
      placeholder: "Algo a lembrar antes ou durante a aula.",
      help: "Somente deste plano de aula; não é nota da Jornada.",
    },
  ];
  const sections: Record<string, FormSection> = {
    intencao: {
      number: 1,
      title: "Intenção e condução",
      badge: <span className="pz-pill">Obrigatório ao salvar</span>,
    },
    recursos: {
      number: 2,
      title: "Recursos e lembretes",
      badge: <span className="pz-pill">Opcional</span>,
    },
  };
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
      <article className="pz-ref tone-orange">
        <header className="pz-ref-head">
          <span className="pz-ref-icon" aria-hidden>
            <Icon name="auto_awesome" size={18} />
          </span>
          <h3>
            Momento Atual{collective ? " · " + p.name : ""}
            <small>{moment ? "Revisado em " + dateLabel(str(moment.date)) : "Ainda não registrado"}</small>
          </h3>
        </header>
        {moment ? (
          <dl className="pz-ref-dl">
            <div><dt>Foco atual</dt><dd>{moment.values[1] || "Não registrado"}</dd></div>
            <div><dt>Conteúdos e repertório</dt><dd>{moment.values[2] || "Não registrado"}</dd></div>
            <div><dt>Estratégias</dt><dd>{moment.values[3] || "Não registrado"}</dd></div>
            <div><dt>Cuidados pedagógicos</dt><dd>{moment.values[4] || "Não registrado"}</dd></div>
          </dl>
        ) : (
          <p className="pz-muted">Registre o Momento Atual para ter a síntese aqui.</p>
        )}
        <PortalLink screen="P-05" params={{ j: p.id }} className="pz-ref-link">
          Consultar Momento Atual
          <Icon name="north_east" size={16} />
        </PortalLink>
      </article>
      <article className="pz-ref tone-blue">
        <header className="pz-ref-head">
          <span className="pz-ref-icon" aria-hidden>
            <Icon name={o.orientation ? "lightbulb" : "redo"} size={18} />
          </span>
          <h3>
            {o.orientation ? "Orientação desta aula" : "Continuidade da aula anterior"}
            {prior && !o.orientation && <small>Aula de {dateLabel(prior.date)}</small>}
          </h3>
        </header>
        <blockquote className="pz-ref-quote">
          {str(o.orientation) || prior?.next || "Sem continuidade anterior registrada."}
        </blockquote>
      </article>
      {singular?.active && (
        <article className="pz-ref tone-yellow">
          <header className="pz-ref-head">
            <span className="pz-ref-icon" aria-hidden>
              <Icon name="psychology" size={18} />
            </span>
            <h3>Orientações do Singular</h3>
          </header>
          <ul className="pz-ref-list">
            {(Array.isArray(singular.plan)
              ? singular.plan
              : String(singular.plan).split("\n")
            ).map((line, i) => (
              <li key={i}>
                <Icon name="check" size={16} />
                {line}
              </li>
            ))}
          </ul>
        </article>
      )}
      {o.members
        .filter((id) => id !== p.id)
        .map((id) => {
          const m = state.moments[id];
          return (
            <details className="pz-ref tone-neutral is-member" key={id}>
              <summary className="pz-ref-head">
                <span className="pz-ref-icon" aria-hidden>
                  <Icon name="person" size={18} />
                </span>
                <h3>
                  {personById(id)?.name || id}
                  <small>Referências individuais</small>
                </h3>
                <Icon name="expand_more" size={18} className="pz-chev" />
              </summary>
              <dl className="pz-ref-dl">
                <div><dt>Foco atual</dt><dd>{m?.values[1] || "Não registrado"}</dd></div>
                <div><dt>Estratégias</dt><dd>{m?.values[3] || "Não registrado"}</dd></div>
                <div><dt>Cuidados</dt><dd>{m?.values[4] || "Não registrado"}</dd></div>
              </dl>
              <PortalLink screen="P-03" params={{ j: id }} className="pz-ref-link">
                Consultar jornada individual
                <Icon name="chevron_right" size={16} />
              </PortalLink>
            </details>
          );
        })}
    </>
  );
  const when = dateLabel(o.date) + " · " + o.time + (o.end ? "–" + o.end : "");
  const savePlan = (s: PortalState, v: Values) => {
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
  };
  const switcher =
    options.length > 1 ? (
      <Dropdown
        label="Aula"
        icon="swap_horiz"
        options={[
          ...(editable ? [] : [{ value: "", label: "Selecione uma aula" }]),
          ...options.slice(0, 12).map((x) => ({
            value: x.id,
            label:
              `${dateLabel(x.date)} · ${x.time}` +
              (x.kind !== "Individual" ? " · " + x.name : "") +
              (planFor(state, x.id) ? " · planejada" : ""),
          })),
        ]}
        value={editable ? o.id : ""}
        onChange={(id) =>
          id &&
          (onSelect
            ? onSelect(id)
            : router.push(hrefFor("P-19", { j: p.id, o: id, g: groupId })))
        }
      />
    ) : undefined;
  if (onClose)
    return (
      <Modal
        className="pz-plan-dialog"
        icon="edit_calendar"
        tone="green"
        eyebrow={(collective ? o.name : p.name) + " · " + dateLabel(o.date).slice(0, 5) + " · " + o.time}
        title={old ? "Planejamento da aula" : "Planejar aula"}
        lead="Apoio intencional para conduzir a aula. O preenchimento é opcional e flexível: planejar não é meta nem avaliação."
        closeLabel="Fechar o planejamento"
        onClose={onClose}
      >
        <div className="pz pz-plan pz-plan-modal">
          <LessonStrip
            person={collective ? undefined : p}
            group={collective ? o.name + " · " + members.join(", ") : undefined}
            facts={[
              { icon: "event", text: when },
              { icon: "history_edu", text: old ? "Versão " + str(old.version) + " salva" : "Ainda não salvo" },
              { icon: "lock", text: "Só você vê" },
            ]}
          />
          {switcher && <div className="pz-plan-switch">{switcher}</div>}
          <details className="pz-lm-context" open ref={refsBox}>
            <summary>
              <Icon name="menu_book" size={18} />
              Referências pedagógicas
              <small>Consultivo · nada é pré-preenchido</small>
              <Icon name="expand_more" size={18} className="pz-chev" />
            </summary>
            <div className="pz-lm-context-list pz-refs-grid">{refs}</div>
          </details>
          {editable ? (
            <RecordForm
              variant="stitch"
              key={o.id + "-" + str(old?.version || 0)}
              id={"plan:" + o.id}
              submit="Salvar planejamento"
              submitIcon="check"
              reviewTitle="Conferir planejamento"
              initial={initial}
              fields={fields}
              sections={sections}
              onSave={savePlan}
              onSaved={() => {
                onClose();
                notice("Planejamento salvo.");
              }}
              actions={
                <button type="button" className="lp-form-secondary" onClick={onClose}>
                  Cancelar
                </button>
              }
            />
          ) : (
            <>
              <p className="pz-note">
                <Icon name="lock_clock" size={16} />
                Aula encerrada, passada ou cancelada: o planejamento fica
                preservado somente para consulta.
              </p>
              {old && <PlanTopics plan={old} />}
            </>
          )}
          {all.length > 1 && (
            <details className="pz-lm-context">
              <summary>
                <Icon name="history" size={18} />
                Histórico do planejamento
                <small>{all.length} versões</small>
                <Icon name="expand_more" size={18} className="pz-chev" />
              </summary>
              <ol className="pz-versions pz-lm-context-list">
                {all.map((v, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <details>
                      <summary>
                        <span className="pz-version-dot" aria-hidden />
                        <span className="pz-version-text">
                          <strong>
                            Versão {str(v.version)}
                            {i === 0 ? " · atual" : ""}
                          </strong>
                          <small>{dateLabel(str(v.at))}</small>
                        </span>
                        <Icon name="expand_more" size={18} className="pz-chev" />
                      </summary>
                      <div className="pz-version-body">
                        <PlanTopics plan={v} />
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      </Modal>
    );
  return (
    <div className="pz pz-plan ds-scope">
      <TeacherHead
        kicker="Agenda · Planejamento"
        icon="edit_calendar"
        tone="green"
        title="Planejar aula"
        lead="Apoio intencional para conduzir a aula. O preenchimento é opcional e flexível: planejar não é meta nem avaliação."
        journey={journey}
        person={collective ? undefined : p}
        facts={[
          { icon: "event", label: editable ? "Aula futura" : "Aula", value: when },
          {
            icon: collective ? "groups" : "music_note",
            label: collective ? o.name : "Formato",
            value: collective ? members.join(", ") : p.instrument + " · Individual",
          },
          {
            icon: "history_edu",
            label: "Planejamento",
            value: old ? "Versão " + str(old.version) + " salva" : "Ainda não salvo",
          },
        ]}
        actions={switcher}
      />

      <div className="pz-grid is-refs">
        <aside className="pz-aside pz-refs" aria-labelledby="plan-refs-title">
          <details className="pz-refs-box" open ref={refsBox}>
            <summary className="pz-refs-summary">
              <span className="pz-side-icon" aria-hidden>
                <Icon name="menu_book" size={18} />
              </span>
              <h2 id="plan-refs-title">Referências pedagógicas</h2>
              <span className="pz-pill">Consultivo</span>
              <Icon name="expand_more" size={20} className="pz-chev" />
            </summary>
            <div className="pz-refs-body">{refs}</div>
          </details>
        </aside>

        <div className="pz-main">
          <section className="pz-panel tone-green" aria-labelledby="plan-main-title">
            <div className="pz-panel-head">
              <div>
                <h2 id="plan-main-title">Plano da aula</h2>
                <p className="pz-lock">
                  <Icon name="lock" size={16} />
                  Só você vê este plano. Não é compartilhado com a Coordenação,
                  a Direção ou o substituto
                  {collective && members.length ? "; vale para toda a aula" : ""}.
                </p>
              </div>
              {old && (
                <span className="pz-pill is-on">
                  <Icon name="verified" size={16} />
                  Versão {str(old.version)} salva
                </span>
              )}
            </div>
            {editable ? (
              <div className="pz-form">
                <RecordForm
                  variant="stitch"
                  key={o.id + "-" + str(old?.version || 0)}
                  id={"plan:" + o.id}
                  submit="Salvar planejamento"
                  submitIcon="check"
                  reviewTitle="Conferir planejamento"
                  initial={initial}
                  fields={fields}
                  sections={sections}
                  onSave={savePlan}
                />
              </div>
            ) : (
              <>
                <p className="pz-note">
                  <Icon name="lock_clock" size={16} />
                  Aula encerrada, passada ou cancelada: o planejamento fica
                  preservado somente para consulta.
                </p>
                {old && <PlanTopics plan={old} />}
              </>
            )}
          </section>
        </div>

        <aside className="pz-aside pz-plan-side" aria-label="Depois da aula e versões">
          <SideCard icon="event_note" title="Depois do encontro" tone="blue">
            <p className="pz-muted">
              {dayLabel(o.date)}. Planejar é intenção; o que aconteceu é
              registrado depois do encontro.
            </p>
            <button
              type="button"
              className="pz-btn pz-wide"
              aria-haspopup="dialog"
              onClick={() =>
                lessonModal.open({ j: p.id, o: o.id, g: groupId, substitution: !!o.substitute })
              }
            >
              <Icon name="edit_note" size={18} />
              Registrar esta aula
            </button>
          </SideCard>
          {all.length > 0 && (
            <SideCard
              icon="history"
              title="Histórico do planejamento"
              tone="green"
              meta={all.length === 1 ? "1 versão" : all.length + " versões"}
            >
              <ol className="pz-versions">
                {all.map((v, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <details>
                      <summary>
                        <span className="pz-version-dot" aria-hidden />
                        <span className="pz-version-text">
                          <strong>
                            Versão {str(v.version)}
                            {i === 0 ? " · atual" : ""}
                          </strong>
                          <small>{dateLabel(str(v.at))}</small>
                        </span>
                        <Icon name="expand_more" size={18} className="pz-chev" />
                      </summary>
                      <div className="pz-version-body">
                        <PlanTopics plan={v} />
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </SideCard>
          )}
        </aside>
      </div>
      {lessonModal.modal}
    </div>
  );
}
