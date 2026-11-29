/**
 * Responsabilidade do professor nas telas P (AUD-01, AUD-02). Só lê; nada é
 * gravado, copiado ou apagado. A titularidade vem da regra única de
 * `people.ts` (`teacherOn` / `currentTeacher`).
 *
 * Titularidade atual ≠ autoria histórica:
 * - **Jornada** (Momento Atual, mapa, relatório, pedidos e orientações,
 *   experiências, ciclos, orientações pedagógicas): acompanha a Jornada e
 *   fica com o titular atual. O professor anterior deixa de recebê-la depois
 *   da troca definitiva; os registros continuam com a autoria original.
 * - **Aula** (agenda e registro de aula): é de quem conduz aquela ocorrência.
 *   Substituição em vigor que cobre a aula: o substituto (o titular não perde
 *   a Jornada). Sem substituição: o titular na data da aula, de modo que uma
 *   aula anterior à troca continua do professor que a ministrou. Aula já
 *   registrada continua também de quem a registrou.
 */
import { occurrences as agendaBase, personById } from "@/data/catalog";
import { attention } from "./selectors";
import { teacherOn, currentTeacher } from "./people";
import { author as demoTeacher, list, obj, str, strings } from "./records";
import type {
  Attention,
  Occurrence,
  Person,
  PortalState,
  Support,
} from "./models";
import { closed } from "./support";

const DEFINITIVE = "Troca definitiva";

/** Substituição registrada na C-14 que cobre a aula (ocorrência e vigência). */
export function substitutionFor(state: PortalState, o: Occurrence) {
  return list(obj(state.coordination).transitions)
    .filter(
      (t) =>
        str(t.type) !== DEFINITIVE &&
        strings(t.occurrences).includes(o.id) &&
        (!str(t.start) || o.date >= str(t.start)) &&
        (!str(t.end) || o.date <= str(t.end)),
    )
    .at(-1);
}

/**
 * Aula marcada como substituição na própria agenda de demonstração (sem
 * registro na C-14). `schedule()` também marca aulas ligadas a transições;
 * por isso a marca é lida da agenda original.
 */
const demoSubstitution = (o: Occurrence) =>
  !!agendaBase.find((x) => x.id === o.id)?.substitute;

/** A Jornada está hoje sob a titularidade do professor. */
export const ownsJourney = (
  state: PortalState,
  id: string | undefined,
  teacher: string,
) => {
  const p = id ? personById(id) : undefined;
  return !!p && !p.other && currentTeacher(state, p) === teacher;
};

/**
 * Participantes da aula sob a condução do professor. Substituição: todos os
 * da aula ficam com o substituto. Aula marcada como substituição na agenda de
 * demonstração (sem registro na C-14): da professora da demonstração.
 */
export function lessonMembersFor(
  state: PortalState,
  o: Occurrence,
  teacher: string,
): string[] {
  const sub = substitutionFor(state, o);
  if (sub) return str(sub.teacher) === teacher ? o.members : [];
  if (demoSubstitution(o)) return teacher === demoTeacher ? o.members : [];
  if (state.lessons.some((l) => l.occurrence === o.id && l.author === teacher))
    return o.members;
  return o.members.filter((id) => {
    const p = personById(id);
    return !!p && !p.other && teacherOn(state, p, o.date) === teacher;
  });
}

/** Professores que conduzem a aula (para leitura e testes). */
export function lessonTeachers(state: PortalState, o: Occurrence): string[] {
  const sub = substitutionFor(state, o);
  if (sub) return [str(sub.teacher)];
  if (demoSubstitution(o)) return [demoTeacher];
  const out = new Set<string>();
  for (const id of o.members) {
    const p = personById(id);
    if (p && !p.other) out.add(teacherOn(state, p, o.date));
  }
  for (const l of state.lessons)
    if (l.occurrence === o.id && l.author) out.add(l.author);
  return [...out].filter(Boolean);
}

/**
 * Agenda do professor: só as aulas que ele conduz. Em dupla ou turma, ficam
 * só os participantes sob a condução dele (mesmo critério da P-02).
 */
export function teacherAgenda(
  state: PortalState,
  rows: Occurrence[],
  teacher: string,
): Occurrence[] {
  return rows.flatMap((o) => {
    const members = lessonMembersFor(state, o, teacher);
    if (!members.length) return [];
    return members.length === o.members.length ? [o] : [{ ...o, members }];
  });
}

/**
 * Itens de atenção do professor (P-01, P-11, P-18 e P-02), da mesma fonte
 * `attention()`: registro de aula pela aula; os demais pela Jornada.
 */
export function teacherAttention(
  state: PortalState,
  people: Person[],
  rows: Occurrence[],
  teacher: string,
): Attention[] {
  const lessons = attention(
    state,
    people,
    teacherAgenda(state, rows, teacher),
  ).filter((a) => !!a.occurrence);
  const journeys = attention(state, people, rows).filter(
    (a) => !a.occurrence && ownsJourney(state, a.person, teacher),
  );
  return [...lessons, ...journeys];
}

/**
 * Pedidos e orientações visíveis ao professor na P-12: os da Jornada sob a
 * titularidade dele; e, como histórico, os encerrados de que ele participou.
 * Um pedido em aberto passa ao titular atual; não vira ativo para o anterior.
 */
export const supportVisibleTo = (
  state: PortalState,
  s: Support,
  teacher: string,
) =>
  ownsJourney(state, s.person, teacher) ||
  (closed(s) && s.log.some((l) => l.author === teacher));
