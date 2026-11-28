/**
 * C-14 · Trocas e Substituições: leituras dos registros existentes. Nada
 * aqui grava. Fonte: `coordination.transitions` (tipo, Jornada `pid`,
 * professor que recebe, titular anterior `previous`, início, término,
 * orientação, ocorrências vinculadas, autoria e data). A titularidade segue a
 * regra única de `domain/people.ts` (`currentTeacher`): só a troca
 * definitiva em vigor transfere; a substituição pontual não.
 */
import { list, obj, str, strings, today, type RecordData } from "./records";
import type { Person, PortalState } from "./models";
import { currentTeacher, personKey } from "./people";
import { attention, schedule } from "./selectors";
import { closed } from "./support";
import { experienceStatus } from "./experiences";
import { people, occurrences } from "@/data/catalog";

export const SUBSTITUTION = "Substituição pontual";
export const DEFINITIVE = "Troca definitiva";
export const KINDS = [SUBSTITUTION, DEFINITIVE] as const;
export const kindLabel = (k: string) =>
  k === DEFINITIVE ? "Troca definitiva" : "Substituição temporária";

export const allTransitions = (state: PortalState) =>
  list(obj(state.coordination).transitions);
export const transitionsOfJourney = (state: PortalState, pid: string) =>
  allTransitions(state)
    .filter((t) => str(t.pid) === pid)
    .sort((a, b) =>
      (str(a.start) + str(a.at)).localeCompare(str(b.start) + str(b.at)),
    );

/** Situação lida das datas (sem estado gravado): nada expira por ação manual. */
export function statusOf(t: RecordData) {
  const start = str(t.start);
  if (str(t.type) === DEFINITIVE)
    return start && start <= today ? "Efetivada" : "Programada";
  const end = str(t.end);
  if (start > today) return "Programada";
  if (end && end < today) return "Encerrada";
  return "Em vigor";
}
export const STATUSES = ["Programada", "Em vigor", "Efetivada", "Encerrada"];

/** Professores conhecidos no Portal: titulares atuais e já envolvidos. */
export function knownTeachers(state: PortalState) {
  return [
    ...new Set(
      [
        ...people.map((p) => currentTeacher(state, p)),
        ...allTransitions(state).flatMap((t) => [
          str(t.teacher),
          str(t.previous),
        ]),
      ].filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/**
 * Outras Jornadas da mesma pessoa: só pelo identificador explícito
 * (`personKey`), nunca pelo nome. Sem `personRef`, a chave é a própria
 * Jornada e nada é agrupado. Usada pela C-14 e pela P-13 (AUD-06).
 */
export const otherJourneys = (p: Person, journeys: Person[] = people) =>
  journeys.filter((x) => x.id !== p.id && personKey(x) === personKey(p));

/** Substituições da Jornada que se sobrepõem a um período. */
export const overlapping = (
  state: PortalState,
  pid: string,
  start: string,
  end: string,
) =>
  transitionsOfJourney(state, pid).filter(
    (t) =>
      str(t.type) === SUBSTITUTION &&
      str(t.start) <= end &&
      (str(t.end) || str(t.start)) >= start,
  );

export interface PendingItem {
  kind: string;
  count: number;
  detail: string;
}
/**
 * Pendências e compromissos da Jornada no momento da operação. Continuam
 * nos registros de origem, com a autoria original; nada é copiado.
 */
export function pendingFor(state: PortalState, p: Person): PendingItem[] {
  const rows = schedule(state, occurrences);
  const att = attention(state, [p], rows).filter(
    (a) => a.pending && a.person === p.id,
  );
  const supports = state.supports.filter(
    (s) => s.person === p.id && !closed(s),
  );
  const singular = obj(state.professor.singular)[p.id] as
    | RecordData
    | undefined;
  const issues = list(state.inconsistencies).filter(
    (i) => str(i.person) === p.id && str(i.state) !== "Encerrada",
  );
  const experiences = list(state.indications).filter(
    (i) =>
      str(i.person) === p.id &&
      !["Cancelada", "Realizada", "Não indicada neste momento"].includes(
        experienceStatus(state, i),
      ),
  );
  const next = rows.filter(
    (o) =>
      o.members.includes(p.id) && o.date >= today && o.state !== "Cancelada",
  );
  const items: PendingItem[] = [
    {
      kind: "Pendências do professor (P-11)",
      count: att.length,
      detail: [...new Set(att.map((a) => a.title))].join(", "),
    },
    {
      kind: "Pedidos de apoio em aberto (P-06)",
      count: supports.length,
      detail: supports.map((s) => s.kind).join(", "),
    },
    {
      kind: "Acompanhamento Singular ativo (C-11)",
      count: singular && singular.active ? 1 : 0,
      detail: "",
    },
    {
      kind: "Inconsistências em aberto (C-10)",
      count: issues.length,
      detail: "",
    },
    {
      kind: "Experiências em andamento (C-09)",
      count: experiences.length,
      detail: [...new Set(experiences.map((i) => str(i.type)))].join(", "),
    },
    {
      kind: "Próximas aulas na agenda (P-18)",
      count: next.length,
      detail: next
        .slice(0, 3)
        .map((o) => o.date.split("-").reverse().join("/") + " " + o.time)
        .join(", "),
    },
  ];
  return items;
}
export const occurrencesOf = (t: RecordData) => strings(t.occurrences);
