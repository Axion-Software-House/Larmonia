/**
 * C-09 · Experiências Musicais: leituras dos registros existentes. Nada aqui
 * grava dados. Fonte única com a P-07: `state.indications` (a indicação do
 * professor, com autoria e data). A decisão continua no formulário existente
 * `experience-decision:` (variante da C-09). Ofertas e presença vêm da C-13
 * (`coordination.offers`, `attendance`); a realização do Recital vem da C-12
 * (`presentations`, preparação "Realizada").
 *
 * Situações (sem novos valores gravados; leitura dos campos existentes):
 * Indicada → Em análise → Aprovada / Não indicada neste momento /
 * Aguardando vaga → Confirmada → Realizada; Cancelada (com motivo, a
 * justificativa obrigatória da decisão). "Complemento solicitado" é a decisão
 * existente "Pedir complemento".
 */
import pedagogy from "@/data/pedagogy.json";
import { list, obj, str, type RecordData } from "./records";
import type { PortalState } from "./models";
import { presentationMatches } from "./recital";

export const RECITAL = "Recital / apresentação";
export const MEETING_TYPES = ["Encontro Musical", "Sessão Musical"];
/** Tipos do catálogo existente (P-07), sem acrescentar nenhum. */
export const EXPERIENCE_TYPES = pedagogy.experiences.filter(
  (x) => x !== "Selecione",
);
export const typeLabel = (t: string) =>
  t === RECITAL
    ? "Recital ou apresentação"
    : t === "Quero avaliar com a Coordenação"
      ? "Avaliar com a Coordenação"
      : t;

/** Onde a experiência é organizada, pelo que existe hoje no Portal. */
export function organizationOf(type: string) {
  if (type === RECITAL)
    return {
      screen: "C-12",
      label: "Recital (C-12)",
      note: "Leitura, decisão em camadas, preparação e realização seguem a estrutura do Recital.",
    };
  if (MEETING_TYPES.includes(type))
    return {
      screen: "C-13",
      label: "Encontros e Sessões (C-13)",
      note: "Oferta, vagas, presença e realização são organizadas na C-13.",
    };
  return {
    screen: "",
    label: "Sem oferta estruturada no Portal",
    note: "Este tipo ainda não tem oferta, vaga ou registro de realização definidos institucionalmente.",
  };
}

export type ExperienceStatus =
  | "Indicada"
  | "Em análise"
  | "Complemento solicitado"
  | "Aprovada"
  | "Aguardando vaga"
  | "Não indicada neste momento"
  | "Confirmada"
  | "Realizada"
  | "Cancelada";
export const STATUS_ORDER: ExperienceStatus[] = [
  "Indicada",
  "Em análise",
  "Complemento solicitado",
  "Aguardando vaga",
  "Aprovada",
  "Confirmada",
  "Realizada",
  "Não indicada neste momento",
  "Cancelada",
];

export const offerOf = (state: PortalState, i: RecordData) =>
  list(obj(state.coordination).offers).find((o) => o.id === i.offerId);
/** Vagas reais de uma oferta (C-13): capacidade menos confirmados. */
export function vacancies(state: PortalState, offer: RecordData) {
  const confirmed = list(state.indications).filter(
    (x) => x.offerId === offer.id && x.participation === "Confirmada",
  ).length;
  return {
    capacity: Number(offer.capacity) || 0,
    confirmed,
    free: Math.max(0, (Number(offer.capacity) || 0) - confirmed),
  };
}
/** Realização registrada na estrutura própria (C-13 ou C-12). */
export function realizationOf(state: PortalState, i: RecordData) {
  if (i.type === RECITAL) {
    const p = list(state.presentations).find(
      (x) => presentationMatches(x, i) && str(x.preparation) === "Realizada",
    );
    return p
      ? {
          where: "Recital (C-12)",
          what: str(p.song),
          date: str(p.eventDate),
          participation: "",
        }
      : undefined;
  }
  if (["Presente", "Ausente"].includes(str(i.attendance))) {
    const o = offerOf(state, i);
    return {
      where: "Encontros e Sessões (C-13)",
      what: str(o?.title),
      date: str(o?.date),
      participation: str(i.attendance),
      note: str(i.attendanceNote),
    };
  }
  return undefined;
}

export function experienceStatus(
  state: PortalState,
  i: RecordData,
): ExperienceStatus {
  if (str(i.participation) === "Cancelada") return "Cancelada";
  if (realizationOf(state, i)) return "Realizada";
  if (str(i.participation) === "Confirmada") return "Confirmada";
  const s = str(i.state);
  if (s === "Favorável")
    return str(i.availability) === "Aguardando vaga"
      ? "Aguardando vaga"
      : "Aprovada";
  if (s === "Continuar em preparação") return "Não indicada neste momento";
  if (s === "Pedir complemento") return "Complemento solicitado";
  return list(i.history).length ? "Em análise" : "Indicada";
}

/** Transições da decisão (autoria, data, anterior → posterior, justificativa). */
export const transitionsOf = (i: RecordData) =>
  list(i.history)
    .map((h) => obj(h.transition))
    .filter((t) => Object.keys(t).length);
