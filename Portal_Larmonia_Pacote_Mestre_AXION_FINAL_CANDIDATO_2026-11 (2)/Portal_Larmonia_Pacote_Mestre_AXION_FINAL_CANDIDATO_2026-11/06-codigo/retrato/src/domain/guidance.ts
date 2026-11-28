import type { Person, Occurrence, PortalState } from "./models.ts";
export const nucleusOf = (p: Person) =>
  /IM[123]/.test(p.nucleus) ? "Iniciação Musical" : p.nucleus;
export function applicableGuidance(
  state: PortalState,
  person: Person,
  occurrences: Occurrence[],
) {
  return Object.entries(state.professor.guidance).filter(
    ([key, g]) =>
      (g.nucleus || key) === nucleusOf(person) &&
      (!g.stage ||
        g.stage === "Todas" ||
        g.stage === person.nucleus.match(/IM[123]/)?.[0]) &&
      (!g.instrument ||
        g.instrument === "Todas" ||
        g.instrument === person.instrument) &&
      (!g.person || g.person === person.id) &&
      (!g.group ||
        occurrences.some(
          (o) => o.group === g.group && o.members.includes(person.id),
        )),
  );
}
export const guidanceReadKey = (key: string, person: string) =>
  "guidance:" + key + ":" + person;
/**
 * B2.3 · C-06: rótulo da orientação pedagógica geral pela origem registrada
 * no contexto de atuação (A6.2). Sem origem (registros antigos): neutro.
 * Nunca se infere por nome, cargo ou texto.
 */
export const guidanceLabel = (g: Record<string, unknown>) =>
  g.origin === "direcao"
    ? "Orientação da Direção"
    : g.origin === "coordenacao"
      ? "Orientação da Coordenação"
      : "Orientação pedagógica";
