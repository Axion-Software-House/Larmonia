"use client";
/**
 * P-10 · Aula de substituição (composição Stitch).
 * Substituição pontual autorizada: contexto da ocorrência, síntese de
 * continuidade para conduzir a aula e o registro PRÓPRIO do substituto.
 * Regras, campos, validações e versões continuam em records.tsx
 * (LessonRecord com substitution). O planejamento do titular (P-19) é privado
 * e não aparece aqui.
 */
import { usePortal } from "@/infrastructure/portal-provider";
import type { Lesson, Occurrence, Person } from "@/domain/models";
import type { RouteParams } from "@/domain/navigation";
import { dateLabel } from "@/domain/selectors";
import { str, versions } from "@/domain/records";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import { ContextPanel } from "@/components/molecules/record-layout";
import { RecordHero } from "./record-hero";
import {
  RecordSteps,
  StepNav,
  useRecordWizard,
  type RecordStep,
} from "./record-steps";
import { useMemo, type ReactNode } from "react";
import { Modal } from "@/components/organisms/modal";
import { LessonStrip } from "./teacher-head";
import { LessonVersionTopics } from "@/components/organisms/journey-history";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";

const order = ["presenca", "aula", "continuidade"];
const STEP_INFO: Record<string, { title: string; short: string }> = {
  presenca: { title: "Frequência e participação", short: "Frequência" },
  aula: { title: "Aula realizada", short: "Aula" },
  continuidade: { title: "Continuidade", short: "Continuidade" },
};
const TONES = ["blue", "coral", "yellow", "green"] as const;

export function SubstitutionView({
  person: p,
  occurrence: o,
  old,
  prior,
  fields,
  initial,
  onSubmit,
  journeyParams,
  grouped,
  onClose,
  titular,
  substitute,
  moment,
  transition,
  nameOf,
}: {
  person: Person;
  occurrence: Occurrence;
  old?: Lesson;
  prior?: Lesson;
  fields: FormField[];
  initial: Values;
  /** F2: gravação no servidor (POST /api/professor/aulas/{id}/registro/). */
  onSubmit: (v: Values) => Promise<void>;
  journeyParams: RouteParams;
  grouped: boolean;
  /** Abre o registro em modal (Agenda, Jornada); fechar volta à tela de origem. */
  onClose?: () => void;
  /** Titular vigente da Jornada (servidor). */
  titular: string;
  /** Substituto responsável pela aula na data (servidor). */
  substitute: string;
  /** Momento Atual vigente da Jornada, quando o substituto pode ler. */
  moment?: { values: string[] };
  /** Período e orientação da substituição, quando o servidor os fornecer. */
  transition?: Record<string, unknown>;
  nameOf: (id: string) => string | undefined;
}) {
  const { notice } = usePortal();
  const collective = o.members.length > 1;
  const continuity = prior?.next;
  const shown: FormField[] = fields
    .map((f): FormField => {
      const member = f.name.replace(/^(presence|note)-/, "");
      const memberName = collective ? nameOf(member) : undefined;
      if (f.name.startsWith("presence-"))
        return {
          ...f,
          label: collective
            ? "Participação"
            : "Presença de " + p.name.split(" ")[0],
          group: "presenca",
          subgroup: memberName,
          display: "choices",
        };
      if (f.name.startsWith("note-"))
        return collective
          ? {
              ...f,
              label: "Observação individual · só quando necessário",
              placeholder: "Só se houver algo específico deste aluno.",
              group: "presenca",
              subgroup: memberName,
            }
          : {
              ...f,
              label: "Observações relevantes · opcional",
              placeholder: "Algo importante para quem acompanha a jornada.",
              group: "aula",
            };
      if (f.name === "realized") return { ...f, group: "aula" };
      if (f.name === "focus") return { ...f, group: "aula" };
      if (f.name === "work")
        return { ...f, label: "O que foi realizado na aula", group: "aula" };
      if (f.name === "support")
        return {
          ...f,
          label: "Estratégias e apoios utilizados · opcional",
          placeholder: "Como você conduziu e que apoios ofereceu?",
          group: "aula",
        };
      if (f.name === "next")
        return {
          ...f,
          label: "Continuidade para o professor titular",
          placeholder: "O que o professor titular precisa saber para seguir.",
          help: "Aparece como continuidade anterior no próximo registro desta jornada.",
          group: "continuidade",
        };
      if (f.name === "correction")
        return {
          ...f,
          group: "continuidade",
          help: "A versão anterior não é sobrescrita: fica no histórico.",
        };
      return f;
    })
    .sort((a, b) => {
      const ga = order.indexOf(a.group || "");
      const gb = order.indexOf(b.group || "");
      if (ga !== gb) return ga - gb;
      // Na aula individual, a observação vem depois do que foi realizado.
      const rank = (f: FormField) =>
        f.name === "realized"
          ? 0
          : f.name === "focus"
            ? 1
            : f.name === "work"
              ? 2
              : f.name.startsWith("note-")
                ? 3
                : 4;
      return a.group === "aula" ? rank(a) - rank(b) : 0;
    });
  // Passo a passo (07/12/2026): só as etapas presentes, na ordem do form.
  const present = order.filter((g) => shown.some((f) => f.group === g));
  const sections: Record<string, FormSection> = Object.fromEntries(
    present.map((g, i) => [g, { number: i + 1, title: STEP_INFO[g].title }]),
  );
  const stepKey = present.join("|");
  const steps = useMemo<RecordStep[]>(
    () =>
      stepKey.split("|").map((g, i) => ({
        key: g,
        number: i + 1,
        title: STEP_INFO[g].title,
        short: STEP_INFO[g].short,
        tone: TONES[i % TONES.length],
      })),
    [stepKey],
  );
  const wizard = useRecordWizard(steps);
  const stateLabel = old
    ? `Registro salvo · versão ${old.version}`
    : o.state === "Realizada"
      ? "Aguardando registro"
      : "Aula agendada";
  const contextList = (
    <>
            <ContextPanel
              collapsed
              icon="auto_stories"
              title="Continuidade pedagógica"
              className="tr-tone-blue"
              meta={
                prior
                  ? "Última aula em " + dateLabel(prior.date)
                  : "Sem aula anterior registrada"
              }
            >
              {!collective && moment?.values[1] && (
                <div className="lp-rec-field">
                  <span className="ds-label">Momento Atual · foco</span>
                  <p>{moment.values[1]}</p>
                </div>
              )}
              <div className="lp-rec-field">
                <span className="ds-label">
                  Última aula{prior ? " · " + dateLabel(prior.date) : ""}
                </span>
                <p>
                  {prior
                    ? str(prior.focus) || prior.work
                    : "Sem aula anterior registrada."}
                </p>
              </div>
              {prior && str(prior.focus) && prior.work && (
                <details className="lp-rec-more">
                  <summary>
                    Ver o que foi trabalhado
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <p>{prior.work}</p>
                </details>
              )}
              {!collective && moment?.values[3] && (
                <div className="lp-rec-field">
                  <span className="ds-label">Estratégias que funcionam</span>
                  <p>{moment.values[3]}</p>
                </div>
              )}
              <p className="lp-sub-private">
                <Icon name="lock" size={14} />O planejamento do titular é
                privado e não é compartilhado na substituição.
              </p>
            </ContextPanel>
            {old && (
              <ContextPanel
                collapsed
                icon="history"
                title="Versões deste registro"
                className="tr-tone-soft"
                meta={`Versão ${old.version} · ${dateLabel(old.date)} · ${old.author}`}
              >
                <div className="lp-rec-topics">
                  {versions(old).map((v, n) => (
                    <div className="topic" key={n}>
                      <h3>Versão {str(v.version)}</h3>
                      <LessonVersionTopics record={v} nameOf={nameOf} />
                    </div>
                  ))}
                </div>
              </ContextPanel>
            )}
    </>
  );
  const main = (first: ReactNode, onSaved?: () => void) => (
        <div
          ref={wizard.ref}
          className={`trw-main ${wizard.isLast ? "is-last" : ""}`}
          data-step={wizard.step.key}
        >
          <section className="tsw-handoff" aria-labelledby="sub-continuity">
            <span className="tsw-handoff-icon" aria-hidden>
              <Icon name="flag" size={22} />
            </span>
            <div>
              <h2 id="sub-continuity">Continuidade registrada pelo titular</h2>
              <p>{continuity || "Sem continuidade registrada."}</p>
            </div>
          </section>
          <RecordSteps
            steps={steps}
            current={wizard.current}
            root={wizard.ref}
            onGo={wizard.go}
          />
          <RecordForm
            key={o.id + "-" + (old?.version || 0)}
            id={"lesson:" + o.id}
            initial={initial}
            fields={shown}
            onSubmit={onSubmit}
            onSaved={onSaved}
            variant="stitch"
            sections={sections}
            draftLabel="Rascunho salvo"
            submit="Conferir e salvar registro"
            reviewTitle="Conferir registro da substituição"
            actions={
              <StepNav
                isFirst={wizard.current === 0}
                isLast={wizard.isLast}
                onPrev={wizard.prev}
                onNext={wizard.next}
                first={first}
              />
            }
          />
          <p className="lp-rec-footnote">
            <Icon name="info" size={16} />O registro fica na Jornada com a sua
            autoria, visível ao titular e à Coordenação. O registro do titular
            não é alterado.
          </p>
        </div>
  );
  if (onClose)
    return (
      <Modal
        className="pz-lesson-modal"
        icon="swap_horiz"
        tone="coral"
        eyebrow={"Substituição · " + (collective ? o.name : p.name)}
        title="Aula de substituição"
        lead="Substituição pontual autorizada pela Coordenação. Você vê só o necessário para conduzir esta aula e registra com a sua autoria."
        closeLabel="Fechar a aula de substituição"
        onClose={onClose}
      >
        <div className="pz-lm tr-record trn-lesson trw tsw">
          <LessonStrip
            person={collective ? undefined : p}
            group={collective ? o.name + " · " + o.kind : undefined}
            facts={[
              { icon: "event", text: dateLabel(o.date) + " · " + o.time + (o.end ? "–" + o.end : "") },
              { icon: "person", text: "Titular: " + titular },
              { icon: "schedule", text: transition && str(transition.end) ? "Acesso até " + dateLabel(str(transition.end)) : "Acesso só a esta aula" },
              { icon: old ? "history" : "edit_note", text: stateLabel },
            ]}
          />
          {transition && str(transition.note) && (
            <p className="pz-note">
              <Icon name="info" size={16} />
              <span>
                <strong>Orientação da Coordenação:</strong> {str(transition.note)}
              </span>
            </p>
          )}
          <details className="pz-lm-context">
            <summary>
              <Icon name="menu_book" size={18} />
              Para consultar, se precisar
              <small>Continuidade pedagógica e versões</small>
              <Icon name="expand_more" size={18} className="pz-chev" />
            </summary>
            <div className="pz-lm-context-list">{contextList}</div>
          </details>
          {main(
            <button type="button" className="lp-form-secondary" onClick={onClose}>
              Cancelar
            </button>,
            () => {
              onClose();
              notice("Registro da substituição salvo com a sua autoria.");
            },
          )}
        </div>
      </Modal>
    );
  return (
    <div className="lp-rec lp-rec-sub tr-record trn-lesson trw tsw ds-scope">
      <RecordHero
        title="Aula de substituição"
        lead="Substituição pontual autorizada pela Coordenação. Você vê só o necessário para conduzir esta aula e registra a sua autoria."
        journey={journeyParams}
        fallbackScreen="P-18"
        person={collective ? undefined : p}
        tags={
          <>
            {collective && (
              <span className="tj-tag">
                <Icon name="groups" size={16} />
                {o.name} · {o.kind}
              </span>
            )}
            <span className="tj-tag">
              <Icon name="swap_horiz" size={16} />
              Substituição pontual
            </span>
            <span className="tj-tag">
              <Icon name="schedule" size={16} />
              {transition && str(transition.end)
                ? "Acesso temporário até " + dateLabel(str(transition.end))
                : "Acesso restrito a esta aula"}
            </span>
          </>
        }
        meta={
          <>
            <span>
              <Icon name="person" size={16} />
              Professor titular: {titular}
            </span>
            <span>
              <Icon name="swap_horiz" size={16} />
              Substituição: {substitute} (você)
            </span>
            {o.room && (
              <span>
                <Icon name="meeting_room" size={16} />
                {o.room}
              </span>
            )}
          </>
        }
      >
        {transition && str(transition.note) && (
          <p className="lp-sub-auth tpx-auth">
            <Icon name="info" size={16} />
            <span>
              <strong>Orientação de continuidade da Coordenação:</strong>{" "}
              {str(transition.note)}
            </span>
          </p>
        )}
        <ul className="trw-facts" aria-label="Sobre a aula">
          <li>
            <Icon name="event" size={18} />
            <span>
              Aula de <strong>{dateLabel(o.date).slice(0, 5)}</strong> ·{" "}
              {o.time}
              {o.end ? "–" + o.end : ""}
            </span>
          </li>
          <li>
            <Icon
              name={o.kind === "Individual" ? "person" : "groups"}
              size={18}
            />
            <span>
              <strong>{o.kind}</strong>
              {collective && ` · ${o.members.length} participantes`}
            </span>
          </li>
          <li>
            <Icon name={old ? "history" : "edit_note"} size={18} />
            <span>
              <strong>{stateLabel}</strong>
            </span>
          </li>
          <li>
            <Icon name="badge" size={18} />
            <span>Registro próprio, com a sua autoria</span>
          </li>
        </ul>
      </RecordHero>

      <div className="trw-body">
        <aside className="trw-context" aria-label="Contexto da substituição">
          <p className="trw-context-title">
            <Icon name="menu_book" size={18} />
            Para consultar, se precisar
          </p>
          <div className="trw-context-list">
            {contextList}
          </div>
        </aside>
        {main(
                  <PortalLink
                    screen="P-03"
                    params={journeyParams}
                    className="lp-form-secondary"
                  >
                    {grouped ? "Voltar à jornada do grupo" : "Voltar à jornada"}
                  </PortalLink>
        )}
      </div>
    </div>
  );
}
