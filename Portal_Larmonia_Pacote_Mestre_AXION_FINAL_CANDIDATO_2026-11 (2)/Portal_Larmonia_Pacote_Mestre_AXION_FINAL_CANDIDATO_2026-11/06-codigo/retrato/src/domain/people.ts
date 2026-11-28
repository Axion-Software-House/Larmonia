/**
 * Pessoa, Jornada e vínculos docentes para C-04 e C-05.
 *
 * - Cada registro de `people` é uma Jornada (uma matrícula em uma modalidade).
 * - A pessoa só é reconhecida por um identificador explícito (`personRef`), o
 *   campo que a integração Emusys fornecerá. Sem ele, a Jornada é tratada como
 *   uma pessoa própria: nunca se concilia pessoas pelo nome (homônimos ficam
 *   separados).
 * - Nada aqui cria, altera ou soma níveis: só lê os registros existentes.
 */
import { occurrences, people } from "@/data/catalog";
import { closed } from "./support";
import { list, obj, str, today } from "./records";
import type { Moment, Person, PortalState, Support } from "./models";

export const personKey = (p: Person) => p.personRef || "jornada:" + p.id;

export interface PersonGroup {
  key: string;
  name: string;
  journeys: Person[];
}
/** Agrupa Jornadas por pessoa, só pelo identificador explícito. */
export function groupPeople(journeys: Person[]): PersonGroup[] {
  const map = new Map<string, PersonGroup>();
  for (const p of journeys) {
    const key = personKey(p);
    const g = map.get(key) || { key, name: p.name, journeys: [] };
    g.journeys.push(p);
    map.set(key, g);
  }
  return [...map.values()];
}

export interface Transition {
  id: string;
  pid: string;
  type: string;
  teacher: string;
  previous?: string;
  start: string;
  end?: string;
  at?: string;
  note?: string;
}
const transitionsOf = (state: PortalState, id: string): Transition[] =>
  list(obj(state.coordination).transitions)
    .filter((t) => str(t.pid) === id)
    .map((t) => ({
      id: str(t.id),
      pid: str(t.pid),
      type: str(t.type),
      teacher: str(t.teacher),
      previous: str(t.previous) || undefined,
      start: str(t.start),
      end: str(t.end) || undefined,
      at: str(t.at) || undefined,
      note: str(t.note) || undefined,
    }));
const order = (a: Transition, b: Transition) =>
  (a.start + (a.at || "")).localeCompare(b.start + (b.at || ""));
/** Trocas definitivas da Jornada já em vigor, em ordem. */
export const definitiveChanges = (state: PortalState, id: string) =>
  transitionsOf(state, id)
    .filter(
      (t) => t.type === "Troca definitiva" && !!t.start && t.start <= today,
    )
    .sort(order);
/** Professor do cadastro da Jornada, antes de qualquer troca. */
const enrolledTeacher = (p: Person) =>
  p.teacher || (p.other ? "" : "Prof(a) Marina Alves");

/**
 * Titular da Jornada numa data: fonte única para C, P e a Jornada completa.
 * Ordem: a última troca definitiva registrada na C-14 com início até a data;
 * antes da primeira troca, o titular anterior a ela (quando a troca já está
 * em vigor, o registro da Coordenação já aponta o novo titular e não vale
 * para datas anteriores); sem troca em vigor, o registro de titularidade da
 * Coordenação (`coordination.teachers`, gravado pela C-14), o professor do
 * cadastro e a professora da base de demonstração. Jornadas de outra
 * carteira sem professor informado ficam sem nome. Só lê; nada é gravado.
 */
export function teacherOn(state: PortalState, p: Person, date: string): string {
  const all = transitionsOf(state, p.id)
    .filter((t) => t.type === "Troca definitiva" && !!t.start)
    .sort(order);
  const upTo = all.filter((t) => t.start <= date);
  if (upTo.length) return upTo[upTo.length - 1].teacher;
  if (all.some((t) => t.start <= today))
    return previousTeacher(state, p, all[0]);
  return str(obj(obj(state.coordination).teachers)[p.id]) || enrolledTeacher(p);
}
/**
 * Professor titular atual da Jornada: o titular na data de referência do
 * Portal. Substituição pontual não muda a titularidade.
 */
export const currentTeacher = (state: PortalState, p: Person): string =>
  teacherOn(state, p, today);
/** Mantido por compatibilidade com as telas C-04/C-05. */
export const journeyTeacher = currentTeacher;

/**
 * Professor antes de uma transição. Usa o valor gravado na própria transição
 * (`previous`, gravado pela C-14) e, em registros antigos sem esse campo,
 * reconstrói pela mesma regra, considerando só as trocas anteriores.
 */
export function previousTeacher(
  state: PortalState,
  p: Person,
  t: Transition,
): string {
  if (t.previous) return t.previous;
  const before = definitiveChanges(state, p.id).filter(
    (x) => x.id !== t.id && order(x, t) < 0,
  );
  return before.at(-1)?.teacher || enrolledTeacher(p);
}
/** Histórico de titulares da Jornada: cada troca definitiva com o anterior. */
export function teacherHistory(state: PortalState, p: Person) {
  return definitiveChanges(state, p.id).map((t) => ({
    ...t,
    from: previousTeacher(state, p, t),
  }));
}

/**
 * Momento Atual registrado: fonte única (`state.moments`). Sem registro, a
 * Jornada não tem Momento Atual; nenhum texto demonstrativo o substitui.
 */
export function registeredMoment(
  state: PortalState,
  id: string,
): Moment | undefined {
  return state.moments[id];
}
/** Mantido por compatibilidade. */
export const currentMoment = registeredMoment;

/** Jornada fictícia exclusiva da demonstração (não é matrícula real). */
export const isTestRecord = (p: Person) => p.id.startsWith("demo-");

/**
 * Carteira ativa do professor: Jornadas cuja titularidade atual é dele.
 * Só a troca definitiva transfere a carteira; substituição pontual não.
 */
export const inActiveRoster = (
  state: PortalState,
  p: Person,
  teacher: string,
) => !p.other && currentTeacher(state, p) === teacher;
/**
 * Vínculos encerrados do professor por troca definitiva: a Jornada saiu da
 * carteira ativa, mas o histórico continua consultável.
 */
export function closedLinks(state: PortalState, teacher: string) {
  return people.flatMap((p) => {
    if (currentTeacher(state, p) === teacher) return [];
    const t = teacherHistory(state, p)
      .filter((x) => x.from === teacher)
      .at(-1);
    return t ? [{ person: p, to: t.teacher, start: t.start }] : [];
  });
}

const weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const months = [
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
export const shortDay = (d: string) => {
  const x = new Date(d + "T12:00:00Z");
  return `${weekdays[x.getUTCDay()]}, ${Number(d.slice(8, 10))} ${months[Number(d.slice(5, 7)) - 1]}`;
};
/** Próxima aula prevista da Jornada, pela data de referência do portal. */
export function nextLesson(id: string) {
  return occurrences
    .filter(
      (o) =>
        o.members.includes(id) &&
        o.state !== "Cancelada" &&
        !!o.date &&
        o.date >= today,
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
}
/** Formatos de aula da Jornada (individual, dupla, turma), sem repetição. */
export const lessonKinds = (id: string) => [
  ...new Set(
    occurrences.filter((o) => o.members.includes(id)).map((o) => o.kind),
  ),
];

export interface FollowUp {
  id: string;
  journey: string;
  kind: string;
  status: string;
  when?: string;
  screen: string;
  params: Record<string, string>;
  action: string;
}
/** Acompanhamentos em aberto de uma Jornada, a partir dos registros reais. */
export function followUps(state: PortalState, p: Person): FollowUp[] {
  const out: FollowUp[] = [];
  state.supports
    .filter((s) => s.person === p.id && !closed(s))
    .forEach((s: Support) =>
      out.push({
        id: "support-" + s.id,
        journey: p.id,
        kind: "Pedido de apoio",
        status: s.state,
        when: s.deadline || undefined,
        screen: "C-03",
        params: { j: p.id, s: s.id },
        action: "Ver situação",
      }),
    );
  const report = obj(state.professor.reports[p.id]);
  if (str(report.state) === "Em análise")
    out.push({
      id: "report-" + p.id,
      journey: p.id,
      kind: "Relatório semestral",
      status: "Aguardando revisão · versão " + str(report.version),
      screen: "C-07",
      params: { j: p.id },
      action: "Ver relatório",
    });
  list(state.inconsistencies)
    .filter((i) => str(i.person) === p.id && str(i.state) !== "Encerrada")
    .forEach((i) =>
      out.push({
        id: "issue-" + str(i.id),
        journey: p.id,
        kind: "Inconsistência",
        status: str(i.state),
        screen: "C-10",
        params: { "item-issues": str(i.id) },
        action: "Ver inconsistência",
      }),
    );
  list(obj(state.coordination).transitions)
    .filter(
      (t) =>
        str(t.pid) === p.id &&
        (str(t.type) === "Troca definitiva"
          ? str(t.start) > today
          : !str(t.end) || str(t.end) >= today),
    )
    .forEach((t) =>
      out.push({
        id: "transition-" + str(t.id),
        journey: p.id,
        kind: str(t.type),
        status: "Com " + str(t.teacher) + " desde " + str(t.start),
        screen: "C-14",
        params: { j: p.id },
        action: "Ver transição",
      }),
    );
  return out;
}
/** Orientações da Coordenação publicadas e aguardando retorno do professor. */
export const openGuidance = (state: PortalState, p: Person) =>
  state.supports.filter(
    (s) => s.person === p.id && s.state === "Orientação disponível",
  );
/**
 * Transições registradas que envolvem o professor, como quem recebe ou como
 * titular anterior. Nada é apagado: vínculos encerrados continuam listados.
 */
export function teacherTransitions(
  state: PortalState,
  teacher: string,
  journeys: Person[],
) {
  return journeys.flatMap((p) =>
    transitionsOf(state, p.id)
      .map((t) => ({ ...t, from: previousTeacher(state, p, t), person: p }))
      .filter((t) => t.teacher === teacher || t.from === teacher),
  );
}
