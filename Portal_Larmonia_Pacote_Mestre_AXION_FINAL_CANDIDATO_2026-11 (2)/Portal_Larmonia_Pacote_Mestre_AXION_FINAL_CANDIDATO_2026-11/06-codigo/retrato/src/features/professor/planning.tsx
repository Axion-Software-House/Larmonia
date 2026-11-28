"use client";
/*
 * P-19 · Planejar aula.
 * Plano opcional por aula da agenda, escrito antes do encontro. Não é meta, nota
 * nem indicador de desempenho. Não altera Momento Atual, mapa ou registro de aula.
 * Visibilidade: somente o professor titular (decisão da Direção). Não aparece para
 * substituto, Coordenação ou Direção; a auditoria guarda apenas autoria e data.
 * Armazenamento demonstrativo: state.professor.plans[ocorrência] com versões.
 */
import { ClipboardList } from "lucide-react";
import { occurrences, personById } from "@/data/catalog";
import { dateLabel, schedule } from "@/domain/selectors";
import { author, obj, str, today, type RecordData } from "@/domain/records";
import { teacherOn } from "@/domain/people";
import type { Occurrence, PortalState } from "@/domain/models";
import { usePortal } from "@/infrastructure/portal-provider";
import { Section } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";

export const planFields: [string, string][] = [
  ["objective", "Objetivo da aula"],
  ["activities", "Atividades e sequência"],
  ["repertoire", "Repertório e materiais"],
  ["notes", "Observações"],
];

/** Planos guardados por ocorrência. */
export function plans(s: PortalState): Record<string, RecordData> {
  return obj(s.professor.plans) as Record<string, RecordData>;
}
export function planFor(s: PortalState, occurrenceId?: string) {
  const p = occurrenceId ? plans(s)[occurrenceId] : undefined;
  return p && p.author === author ? p : undefined;
}
/**
 * Aulas que ainda podem ser planejadas: de hoje em diante, não canceladas nem
 * realizadas, e só pelo titular de todos os participantes na data da aula
 * (regra única `teacherOn`, que considera as trocas definitivas da C-14).
 */
export function plannable(s: PortalState, personId: string): Occurrence[] {
  return schedule(s, occurrences)
    .filter(
      (o) =>
        o.members.includes(personId) &&
        o.members.every((id) => {
          const p = personById(id);
          return !p || teacherOn(s, p, o.date) === author;
        }) &&
        o.date >= today &&
        o.state !== "Cancelada" &&
        o.state !== "Realizada",
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/** Conteúdo de um plano, usado aqui e no Registrar aula. */
export function PlanTopics({ plan }: { plan: RecordData }) {
  return (
    <>
      {planFields.map(([key, label]) =>
        str(plan[key]) ? (
          <section className="topic" key={key}>
            <h3>{label}</h3>
            <p>{str(plan[key])}</p>
          </section>
        ) : null,
      )}
      <small>
        Versão {str(plan.version)} · {str(plan.author)}
      </small>
    </>
  );
}

/** Resumo usado na Jornada: próxima aula e seu plano, se houver. */
export function NextPlanSummary({ personId }: { personId: string }) {
  const { state } = usePortal();
  const next = plannable(state, personId)[0];
  if (!next) return null;
  const plan = planFor(state, next.id);
  return (
    <Section
      title={
        <>
          <ClipboardList size={20} aria-hidden />
          Próxima aula
        </>
      }
      className="next-plan"
    >
      <p className="next-plan-when">
        {dateLabel(next.date)} · {next.time} ·{" "}
        {next.kind === "Individual" ? "Individual" : next.name}
      </p>
      {plan ? (
        <p className="next-plan-objective">
          <span className="badge blue">Planejada</span> {str(plan.objective)}
        </p>
      ) : (
        <p className="next-plan-objective">
          <span className="badge neutral">Sem planejamento</span> Opcional.
        </p>
      )}
      <PortalLink
        screen="P-19"
        params={{ j: personId, o: next.id, g: next.group }}
        className="button secondary"
      >
        {plan ? "Consultar planejamento" : "Planejar esta aula"}
      </PortalLink>
    </Section>
  );
}
