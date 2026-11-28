import type { Person, Occurrence } from "@/domain/models";

// Jornadas fictícias exclusivas da demonstração; sem vínculo com matrículas reais.
const modalities = [
  ["violao", "Violão"],
  ["ukulele", "Ukulele"],
  ["piano", "Piano"],
  ["teclado", "Teclado"],
  ["canto", "Canto"],
  ["bateria", "Bateria"],
  ["baixo", "Baixo"],
  ["guitarra", "Guitarra"],
  ["violino", "Violino"],
] as const;

export const modalityDemoPeople: Person[] = modalities.map(
  ([slug, instrument]) => ({
    id: `demo-${slug}`,
    name: `Aluno fictício · ${instrument}`,
    instrument,
    nucleus: "Formação Musical",
    age: 12,
    teacher: "Prof(a) Marina Alves",
  }),
);

export const modalityDemoOccurrences: Occurrence[] = modalities.map(
  ([slug, instrument], index) => {
    const hour = 13 + (index % 3);
    return {
      id: `demo-aula-${slug}`,
      date: `2026-09-${16 + Math.floor(index / 3)}`,
      time: `${hour}h00`,
      end: `${hour}h50`,
      kind: "Individual",
      name: `Aluno fictício · ${instrument}`,
      members: [`demo-${slug}`],
      state: "Agendada",
    };
  },
);
