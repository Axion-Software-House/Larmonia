/**
 * CT-10 e CT-09 · Efeitos do Nível 3 do Singular acompanhados pela C-11
 * (VT-11). Só leitura: nada aqui grava.
 *
 * Sequência (E7A v1.6, §3): registro do nível na C-11 (ESC-35) → troca
 * efetiva formalizada pela Coordenação na C-14 (ESC-36) → o novo titular
 * registra na P-04 com a natureza "Atendimento Singular" → a C-11 acompanha.
 * O registro do nível não troca o titular por si; depois da troca há um só
 * titular (SIN-F). O vínculo do especializado (VC-07, CT-08) foi retirado.
 */
import type { Person, PortalState, Singular } from "./models.ts";
import {
  list,
  obj,
  str,
  today,
  versions,
  type RecordData,
} from "./records.ts";
import { currentTeacher, teacherHistory } from "./people.ts";

export const SINGULAR_NATURE = "Atendimento Singular";
export const isLevelThree = (level: unknown) =>
  str(level).startsWith("Nível 3");

/**
 * Versão em que o Nível 3 vigente foi registrado: a mais antiga da sequência
 * atual de versões com Nível 3. Sem Nível 3 na versão vigente, nada.
 */
export function levelThreeSince(
  s: Singular | undefined,
): RecordData | undefined {
  const vs = versions(s);
  if (!vs.length || !isLevelThree(vs[0].level)) return undefined;
  let first = vs[0];
  for (const v of vs) {
    if (!isLevelThree(v.level)) break;
    first = v;
  }
  return first;
}

/** Registros da P-04 com natureza "Atendimento Singular" nesta Jornada. */
export function singularLessons(state: PortalState, pid: string) {
  return state.lessons
    .flatMap((l) =>
      l.members
        .filter((m) => m.id === pid && m.nature === SINGULAR_NATURE)
        .map((m) => ({
          id: l.id,
          date: l.date,
          author: str(l.author),
          version: Number(l.version || 1),
          presence: str(m.presence),
          supportLevel: str(m.supportLevel),
        })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Acompanhamento do Nível 3 depois do registro do nível: troca efetiva pela
 * C-14 registrada depois dele, troca programada (ainda sem efeito) e
 * registros do novo titular na P-04. Sem Nível 3 vigente, `undefined`.
 */
export function levelThreeTrack(state: PortalState, p: Person) {
  const s = state.professor.singular[p.id];
  const since = levelThreeSince(s);
  if (!since) return undefined;
  const levelAt = str(since.at) || str(since.since);
  const after = (t: { at?: unknown; start?: unknown }) =>
    (str(t.at) || str(t.start)) >= levelAt;
  const swap = teacherHistory(state, p).filter(after).at(-1);
  const scheduled = list(obj(state.coordination).transitions)
    .filter(
      (t) =>
        str(t.pid) === p.id &&
        str(t.type) === "Troca definitiva" &&
        str(t.start) > today &&
        after(t),
    )
    .sort((a, b) => str(a.start).localeCompare(str(b.start)))[0];
  const records = swap
    ? singularLessons(state, p.id).filter(
        (r) => r.author === swap.teacher && r.date >= swap.start,
      )
    : [];
  return {
    levelAt,
    level: str(since.level),
    swap,
    scheduled: scheduled
      ? { teacher: str(scheduled.teacher), start: str(scheduled.start) }
      : undefined,
    titular: currentTeacher(state, p),
    newTitularRecords: records,
    active: !!s?.active,
  };
}
