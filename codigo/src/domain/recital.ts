/**
 * C-12 · Recital Larmonia: leituras dos registros existentes. Nada aqui grava.
 * Fontes: indicações de Recital da P-07 (`state.indications`, tipo
 * "Recital / apresentação"), apresentações (`state.presentations`) e o
 * registro de realização. Seis camadas independentes (ver
 * docs/transferencia/04-DECISOES-BASE-TELAS-C.md): leitura do professor,
 * decisão da Coordenação, resposta da família, confirmação, preparação e
 * realização. Nenhuma camada atualiza outra.
 */
import { list, str, strings, type RecordData } from "./records";
import type { PortalState } from "./models";

export const RECITAL = "Recital / apresentação";
/** Limite institucional por canção (mesma regra do formulário da P-07). */
export const MAX_SECONDS = 180;
/**
 * Edição registrada no Portal. Os mesmos dados já aparecem na P-07 e no mural
 * (texto fixo); aqui são só lidos para a C-12, sem calendário próprio.
 */
export const EDITIONS: Record<string, { period: string; place: string }> = {
  "Recital Larmonia 2026": {
    period: "9 a 11 de outubro de 2026",
    place: "Sesc Cajuína",
  },
};
/** Leitura do professor (camada 1) nos cinco estados institucionais. */
export const READING_STATES = [
  "Avaliação da coordenação",
  "Apto",
  "Apto com acompanhamento",
  "Ainda não apto",
  "Não avaliado",
] as const;
export function readingOf(i: RecordData): (typeof READING_STATES)[number] {
  const r = str(i.reading);
  if (r === "Apto para esta edição") return "Apto";
  if (r === "Apto com acompanhamento") return "Apto com acompanhamento";
  if (r === "Continuar em preparação para outra oportunidade")
    return "Ainda não apto";
  if (r === "Avaliar com a Coordenação") return "Avaliação da coordenação";
  return "Não avaliado";
}
export const editionOf = (i: RecordData) =>
  str(i.edition) || "Edição não informada";
export const recitalIndications = (state: PortalState) =>
  list(state.indications).filter((i) => str(i.type) === RECITAL);
/**
 * Vínculo com a edição: cada participação pertence a uma edição. A
 * apresentação guarda `edition` (gravada na P-07 a partir da indicação
 * confirmada); só se liga à indicação da mesma Jornada e da mesma edição.
 * Apresentação antiga sem edição não é atribuída a nenhuma edição.
 */
export const presentationMatches = (p: RecordData, i: RecordData) =>
  strings(p.members).includes(str(i.person)) &&
  !!str(p.edition) &&
  str(p.edition) === str(i.edition);
export function presentationsOf(state: PortalState, i: RecordData) {
  return list(state.presentations).filter((p) => presentationMatches(p, i));
}
/** Apresentações da Jornada registradas sem edição (não migradas). */
export function unattributedPresentationsOf(state: PortalState, i: RecordData) {
  return list(state.presentations).filter(
    (p) => strings(p.members).includes(str(i.person)) && !str(p.edition),
  );
}
/** A confirmação vale só para a edição da própria indicação. */
export const confirmedIn = (
  state: PortalState,
  personId: string,
  edition: string,
) =>
  !!edition &&
  list(state.indications).some(
    (i) =>
      str(i.person) === personId &&
      str(i.type) === RECITAL &&
      str(i.edition) === edition &&
      str(i.participation) === "Confirmada",
  );
export const confirmedEditions = (state: PortalState, personId: string) =>
  [
    ...new Set(
      list(state.indications)
        .filter(
          (i) =>
            str(i.person) === personId &&
            str(i.type) === RECITAL &&
            str(i.participation) === "Confirmada" &&
            !!str(i.edition),
        )
        .map((i) => str(i.edition)),
    ),
  ]
    .sort()
    .reverse();
export const durationLabel = (s: unknown) => {
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return "Duração não informada";
  const m = Math.floor(n / 60);
  const r = n % 60;
  return (m ? m + " min" : "") + (m && r ? " " : "") + (r ? r + " s" : "");
};
/** Realização registrada (uma por apresentação) e presença da Jornada. */
export function realizationOf(state: PortalState, p: RecordData, pid: string) {
  if (str(p.preparation) !== "Realizada") return undefined;
  // Pela ocorrência da própria apresentação; registros antigos, pelo título.
  const record =
    state.lessons.find(
      (l) => str(l.occurrence) === "experience-" + str(p.id),
    ) ||
    state.lessons.find(
      (l) => str(l.focus) === "Experiência realizada · " + str(p.song),
    );
  return {
    presence: record?.members.find((m) => m.id === pid)?.presence || "",
    author: record?.author || "",
    date: record?.date || "",
  };
}
