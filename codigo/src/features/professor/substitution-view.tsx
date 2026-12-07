"use client";
import { registeredMoment } from "@/domain/people";
/**
 * P-10 · Aula de substituição (composição Stitch).
 * Substituição pontual autorizada: contexto da ocorrência, síntese de
 * continuidade para conduzir a aula e o registro PRÓPRIO do substituto.
 * Regras, campos, validações e versões continuam em records.tsx
 * (LessonRecord com substitution). O planejamento do titular (P-19) é privado
 * e não aparece aqui.
 */
import { personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import type { Lesson, Occurrence, Person, PortalState } from "@/domain/models";
import type { RouteParams } from "@/domain/navigation";
import { dateLabel, dayLabel } from "@/domain/selectors";
import { author, list, obj, str, versions } from "@/domain/records";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import { RecordTop, SoftChip } from "@/components/molecules/record-layout";
import { Avatar } from "@/components/molecules/ds";
import { LessonVersionTopics } from "@/components/organisms/journey-history";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { teacherOf } from "@/features/coordenacao/directory";

const order = ["presenca", "aula", "continuidade"];

export function SubstitutionView({
  person: p,
  occurrence: o,
  old,
  prior,
  fields,
  initial,
  onSave,
  journeyParams,
  grouped,
}: {
  person: Person;
  occurrence: Occurrence;
  old?: Lesson;
  prior?: Lesson;
  fields: FormField[];
  initial: Values;
  onSave: (s: PortalState, v: Values) => PortalState;
  journeyParams: RouteParams;
  grouped: boolean;
}) {
  const { state } = usePortal();
  const collective = o.members.length > 1;
  const transition = list(obj(state.coordination).transitions)
    .filter((t) => (t.occurrences as string[] | undefined)?.includes(o.id))
    .at(-1);
  const titular = teacherOf(state, p);
  const substitute = str(o.substituteTeacher) || author;
  const moment = registeredMoment(state, p.id);
  const continuity = prior?.next;
  const shown: FormField[] = fields
    .map((f): FormField => {
      const member = f.name.replace(/^(presence|note)-/, "");
      const memberName = collective ? personById(member)?.name : undefined;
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
  const sections: Record<string, FormSection> = {
    presenca: {
      title: "Frequência e participação",
      icon: "how_to_reg",
    },
    aula: { title: "Aula realizada", icon: "edit_note" },
    continuidade: { title: "Continuidade", icon: "trending_up" },
  };
  const stateLabel = old
    ? `Registro salvo · versão ${old.version}`
    : o.state === "Realizada"
      ? "Aguardando registro"
      : "Aula agendada";
  const title = collective ? o.name : p.name;
  return (
    <div className="lp-rec lp-rec-sub ds-scope">
      <RecordTop
        crumbs={["Agenda", "Substituição pontual · " + title]}
        journey={journeyParams}
        fallbackScreen="P-18"
      />
      <section
        className="lp-rec-card lp-sub-hero"
        aria-label="Aula de substituição autorizada"
      >
        <div className="lp-sub-hero-main">
          <div className="lp-sub-chips">
            <SoftChip tone="amber">
              <Icon name="swap_horiz" size={16} />
              Aula de substituição pontual
            </SoftChip>
            <SoftChip tone="blue">
              <Icon name="schedule" size={16} />
              {transition && str(transition.end)
                ? "Acesso temporário até " + dateLabel(str(transition.end))
                : "Acesso restrito a esta aula"}
            </SoftChip>
          </div>
          <div className="lp-sub-id">
            <Avatar
              name={collective ? undefined : p.name}
              icon={collective ? "groups" : undefined}
              tone="neutral"
              size="lg"
            />
            <div>
              <h1 id="page-title" tabIndex={-1} className="lp-sub-name">
                <span className="visually-hidden">Aula de substituição · </span>
                {title}
              </h1>
              <span className="lp-sub-meta">
                {collective
                  ? `${o.kind} · ${o.members
                      .map((id) => personById(id)?.name)
                      .join(", ")}`
                  : `${p.age} anos · ${p.instrument} · ${p.nucleus} · Aula individual`}
              </span>
            </div>
          </div>
          <p className="lp-sub-when">
            <span>
              <Icon name="calendar_today" size={18} />
              {dayLabel(o.date)}
            </span>
            <span>
              <Icon name="schedule" size={18} />
              {o.time}
              {o.end ? "–" + o.end : ""}
            </span>
            {o.room && (
              <span>
                <Icon name="meeting_room" size={18} />
                {o.room}
              </span>
            )}
          </p>
        </div>
        <div className="lp-sub-teachers">
          <div>
            <span className="ds-label">Professor titular</span>
            <strong>{titular}</strong>
          </div>
          <div>
            <span className="ds-label">Substituição</span>
            <strong className="is-you">{substitute} (você)</strong>
          </div>
          {transition && str(transition.note) && (
            <p className="lp-sub-auth">
              <Icon name="info" size={16} />
              <span>
                <strong>Orientação de continuidade da Coordenação:</strong>{" "}
                {str(transition.note)}
              </span>
            </p>
          )}
        </div>
      </section>

      <div className="lp-sub-grid">
        <div className="lp-sub-context">
          <section
            className="lp-rec-card lp-sub-card"
            aria-labelledby="sub-continuity"
          >
            <div className="lp-rec-card-head">
              <span className="lp-rec-head-icon" aria-hidden>
                <Icon name="auto_stories" size={22} />
              </span>
              <div>
                <h2 id="sub-continuity">Continuidade pedagógica</h2>
                <p>Só o necessário para conduzir esta aula com continuidade.</p>
              </div>
              <SoftChip tone="blue">Síntese</SoftChip>
            </div>
            {!collective && moment?.values[1] && (
              <div className="lp-sub-moment">
                <span className="ds-label">Momento Atual · foco</span>
                <p>{moment.values[1]}</p>
              </div>
            )}
            <ul className="lp-sub-list">
              <li>
                <span className="lp-sub-list-icon" aria-hidden>
                  <Icon name="history_edu" size={18} />
                </span>
                <div>
                  <span className="ds-label">
                    Última aula
                    {prior ? " · " + dateLabel(prior.date) : ""}
                  </span>
                  <p>
                    {prior
                      ? str(prior.focus) || prior.work
                      : "Sem aula anterior registrada."}
                  </p>
                  {prior && str(prior.focus) && prior.work && (
                    <details className="lp-rec-more">
                      <summary>
                        Ver o que foi trabalhado
                        <Icon name="expand_more" size={18} />
                      </summary>
                      <p>{prior.work}</p>
                    </details>
                  )}
                </div>
              </li>
              <li>
                <span className="lp-sub-list-icon" aria-hidden>
                  <Icon name="flag" size={18} />
                </span>
                <div>
                  <span className="ds-label">
                    Continuidade registrada pelo titular
                  </span>
                  <p>{continuity || "Sem continuidade registrada."}</p>
                </div>
              </li>
              {!collective && moment?.values[3] && (
                <li>
                  <span className="lp-sub-list-icon" aria-hidden>
                    <Icon name="lightbulb" size={18} />
                  </span>
                  <div>
                    <span className="ds-label">Estratégias que funcionam</span>
                    <p>{moment.values[3]}</p>
                  </div>
                </li>
              )}
            </ul>
            <p className="lp-sub-private">
              <Icon name="lock" size={14} />O planejamento do titular é privado
              e não é compartilhado na substituição.
            </p>
          </section>
          {old && (
            <details className="lp-rec-card lp-sub-versions">
              <summary>
                <Icon name="history" size={20} />
                <span>
                  <strong>Versões deste registro</strong>
                  <small>
                    Versão {old.version} · {dateLabel(old.date)} · {old.author}
                  </small>
                </span>
                <Icon name="expand_more" size={20} className="lp-ctx-caret" />
              </summary>
              <div className="lp-rec-topics">
                {versions(old).map((v, i) => (
                  <div className="topic" key={i}>
                    <h3>Versão {str(v.version)}</h3>
                    <LessonVersionTopics record={v} />
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
        <section
          className="lp-rec-card lp-sub-form"
          aria-labelledby="sub-form-title"
        >
          <div className="lp-sub-form-head">
            <h2 id="sub-form-title">
              <span className="lp-dot" aria-hidden />
              Registro da substituição
            </h2>
            <SoftChip tone="amber">{stateLabel}</SoftChip>
          </div>
          <p className="lp-sub-author">
            <Icon name="badge" size={16} />
            Registro próprio do substituto na Jornada · autoria de {author}
          </p>
          <RecordForm
            key={o.id + "-" + (old?.version || 0)}
            id={"lesson:" + o.id}
            initial={initial}
            fields={shown}
            onSave={onSave}
            variant="stitch"
            sections={sections}
            draftLabel="Rascunho salvo"
            submit="Conferir e salvar registro"
            reviewTitle="Conferir registro da substituição"
            actions={
              <PortalLink
                screen="P-03"
                params={journeyParams}
                className="lp-form-secondary"
              >
                {grouped ? "Voltar à jornada do grupo" : "Voltar à jornada"}
              </PortalLink>
            }
          />
          <p className="lp-rec-footnote">
            <Icon name="info" size={16} />O registro fica na Jornada com a sua
            autoria, visível ao titular e à Coordenação. O registro do titular
            não é alterado.
          </p>
        </section>
      </div>
    </div>
  );
}
