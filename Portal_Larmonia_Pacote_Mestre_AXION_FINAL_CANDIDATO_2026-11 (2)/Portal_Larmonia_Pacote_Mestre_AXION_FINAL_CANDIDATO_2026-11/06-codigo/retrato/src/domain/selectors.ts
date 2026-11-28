import { taskStatus, exceptionStatus } from "./closure.ts";
import { obj, str, today } from "./records.ts";
import { applicableGuidance, guidanceReadKey } from "./guidance.ts";
import type { Attention, Occurrence, Person, PortalState } from "./models.ts";
import { actor, unread } from "./support.ts";
export function dayLabel(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
export const dateLabel = (date?: string) =>
  date ? date.slice(0, 10).split("-").reverse().join("/") : "Sem prazo";
export function moveDay(date: string, delta: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + (delta < 0 ? -1 : 1));
  return d.toISOString().slice(0, 10);
}
export function weekdays(date: string) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return Array.from({ length: 6 }, (_, i) => {
    const x = new Date(d);
    x.setUTCDate(d.getUTCDate() + i);
    return x.toISOString().slice(0, 10);
  });
}
export function schedule(state: PortalState, base: Occurrence[]): Occurrence[] {
  const coord = state.coordination as
    | {
        transitions?: {
          type?: string;
          teacher: string;
          note: string;
          occurrences?: string[];
        }[];
      }
    | undefined;
  return base.map((o) => {
    const transition = coord?.transitions
      ?.filter((t) => t.occurrences?.includes(o.id))
      .at(-1);
    const scheduled = transition
      ? {
          ...o,
          substitute: transition.type !== "Troca definitiva",
          substituteTeacher: transition.teacher,
          substitutionOrientation: transition.note,
          orientation: transition.note,
        }
      : o;
    return scheduled.state !== "Cancelada" &&
      state.lessons.some((l) => l.occurrence === o.id)
      ? { ...scheduled, state: "Realizada" }
      : scheduled;
  });
}
export function attention(
  state: PortalState,
  people: Person[],
  occurrences: Occurrence[],
): Attention[] {
  const out: Attention[] = [];
  const name = (id: string) =>
    people.find((p) => p.id === id)?.name || "Jornada";
  for (const o of occurrences.filter(
    (o) =>
      o.state === "Realizada" &&
      !state.lessons.some((l) => l.occurrence === o.id),
  ))
    out.push({
      id: "lesson-" + o.id,
      title: "Registro de aula pendente",
      note: name(o.members[0]) + " · " + dateLabel(o.date),
      screen: o.substitute ? "P-10" : "P-04",
      person: o.members[0],
      occurrence: o.id,
      pending: true,
    });
  for (const s of state.supports) {
    if (actor(s) === "Aguardando professor")
      out.push({
        id: "reply-" + s.id,
        title:
          s.state === "Precisa de complemento"
            ? "Complementar pedido"
            : "Responder à orientação",
        note: name(s.person),
        screen: "P-06",
        person: s.person,
        support: s.id,
        pending: true,
      });
  }
  for (const [id, r] of Object.entries(state.professor.reports)) {
    if (r.state === "Devolvido para ajuste")
      out.push({
        id: "report-" + id,
        title: "Ajustar relatório",
        note: name(id),
        screen: "P-09",
        person: id,
        pending: true,
      });
  }
  for (const p of people.filter(
    (p) => !p.other && !/IM[123]/.test(p.nucleus),
  )) {
    if (
      Object.values(obj(state.maps[p.id]?.contents)).some(
        (c) =>
          obj(c).state === "Não aplicável" &&
          ["Devolvido para ajuste", "Revisão vencida"].includes(
            exceptionStatus(obj(c)),
          ),
      )
    )
      out.push({
        id: "map-exception-" + p.id,
        title: "Revisar exceção do mapa",
        note: p.name,
        screen: "P-08",
        person: p.id,
        pending: true,
      });
    if (!state.maps[p.id]?.contents)
      out.push({
        id: "map-" + p.id,
        title: "Avaliação ou revisão do mapa pendente",
        note: p.name + " · " + p.instrument,
        screen: "P-08",
        person: p.id,
        pending: true,
      });
  }
  for (const [id, m] of Object.entries(state.moments)) {
    // Revisão pela data de referência do Portal, não pelo dia consultado na
    // Agenda (`professor.date`, só navegação): AUD-04.
    if (!m.confirmed || (m.values[5] && m.values[5] <= today))
      out.push({
        id: "moment-" + id,
        title: "Revisar Momento Atual",
        note: name(id),
        screen: "P-05",
        person: id,
        pending: true,
      });
  }
  const indications = (state.indications || []) as {
    id: string;
    person: string;
    participation: string;
    type: string;
    edition?: string;
  }[];
  const presentations = (state.presentations || []) as {
    members: string[];
    edition?: string;
  }[];
  for (const i of indications)
    if (
      i.participation === "Confirmada" &&
      i.type === "Recital / apresentação" &&
      // Repertório da mesma edição (ver presentationMatches em recital.ts).
      !presentations.some(
        (p) =>
          p.members.includes(i.person) &&
          !!p.edition &&
          p.edition === i.edition,
      )
    )
      out.push({
        id: "recital-" + i.id,
        title: "Informar repertório do Recital",
        note: name(i.person),
        screen: "P-07",
        person: i.person,
        pending: true,
      });
  const coord = state.coordination as
    | {
        cycles?: {
          name: string;
          state?: string;
          tasks: {
            id: string;
            pid: string;
            kind: string;
            baseline: number;
            review?: unknown;
          }[];
        }[];
      }
    | undefined;
  for (const c of (coord?.cycles || []).filter((c) => c.state !== "Encerrado"))
    for (const t of c.tasks) {
      const status = taskStatus(state, t);
      if (["Aguardando professor", "Devolvido para ajuste"].includes(status))
        out.push({
          id: t.id,
          title: c.name,
          note:
            name(t.pid) +
            " · " +
            t.kind +
            (status === "Devolvido para ajuste"
              ? " · " +
                (str(obj(t.review).dimension)
                  ? str(obj(t.review).dimension) + ": "
                  : "") +
                str(obj(t.review).note)
              : ""),
          screen:
            t.kind === "Relatório semestral"
              ? "P-09"
              : t.kind === "Revisão do mapa"
                ? "P-08"
                : "P-05",
          person: t.pid,
          pending: true,
        });
    }
  for (const s of state.supports)
    if (unread(state, s))
      out.push({
        id: "read-" + s.id,
        title: "Nova orientação",
        note: name(s.person),
        screen: "P-06",
        person: s.person,
        support: s.id,
        pending: false,
      });
  for (const p of people.filter((p) => !p.other))
    for (const [key, g] of applicableGuidance(state, p, occurrences))
      if (
        g.at &&
        state.professor.read[guidanceReadKey(key, p.id)] !== String(g.at)
      )
        out.push({
          id: guidanceReadKey(key, p.id),
          title: "Nova orientação pedagógica",
          note: p.name + " · " + (g.title || "Coordenação"),
          screen: "P-17",
          person: p.id,
          pending: false,
        });
  return out;
}
