import fixture from "./legacy-v18.json";
import { modalityDemoPeople, modalityDemoOccurrences } from "./demo-modalities";
import { demoMural } from "./demo-mural";
import type { Person, Occurrence, PortalState } from "@/domain/models";
import { today } from "@/domain/records";
export const people: Person[] = [...fixture.people, ...modalityDemoPeople];
export const occurrences: Occurrence[] = [
  ...fixture.occurrences,
  ...modalityDemoOccurrences,
];
export const supportKinds = fixture.supportKinds.slice(1);
export const momentLabels = fixture.MOMENT.map((m) => m[0]);
export const calendarOffers = fixture.calendarOffers;
/** Data de referência do Portal (fonte única em `domain/records.ts`). */
export const demoDate = today;
// Mural de demonstração (fictício) para a P-01 abrir com conteúdo na versão
// de teste; ver src/data/demo-mural.ts.
export const initialState = {
  ...fixture.integrated,
  institutional: demoMural,
} as unknown as PortalState;
export const personById = (id: string) => people.find((p) => p.id === id);

export const defaultMoment = {
  version: 1,
  date: "2026-09-07",
  author: "Prof(a) Marina Alves",
  values: fixture.MOMENT.map((m, i) => (i === 5 ? "2026-09-23" : m[1])),
  confirmed: false,
};

export function journeyLabel(person: Person) {
  const label = person.name + " · " + person.instrument;
  return people.some(
    (p) =>
      p.id !== person.id &&
      p.name === person.name &&
      p.instrument === person.instrument,
  )
    ? label + " · " + person.nucleus + " · jornada " + person.id
    : label;
}
