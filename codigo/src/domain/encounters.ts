/**
 * C-13 · Encontros e Sessões Musicais: leituras dos registros existentes.
 * Nada aqui grava. Fontes:
 * - `coordination.offers` (oferta: tipo, objetivo, público e critérios,
 *   condição de acesso, data, horário, vagas, grupo, situação, histórico);
 * - `indications` dos tipos "Encontro Musical" e "Sessão Musical" (P-07),
 *   decididas e confirmadas na C-09 (`experience-decision:`, com a oferta);
 * - presença por participante (`attendance`, `attendanceNote`).
 * O Recital não entra aqui (C-12).
 */
import { list, obj, str, type RecordData } from "./records";
import type { PortalState } from "./models";

export const ENCOUNTER = "Encontro Musical";
export const SESSION = "Sessão Musical";
export const KINDS = [ENCOUNTER, SESSION] as const;
export type Kind = (typeof KINDS)[number];
export const kindPlural = (k: string) =>
  k === ENCOUNTER ? "Encontros Musicais" : "Sessões Musicais";

/**
 * Regras institucionais de cada experiência (documentação da Etapa 10).
 * `portal` lista o que o Portal registra hoje; `later`, o que é fase
 * posterior e não existe como estrutura.
 */
export const KIND_INFO: Record<
  Kind,
  {
    purpose: string;
    composition: string;
    decision: string;
    access: string;
    portal: string[];
    later: string[];
  }
> = {
  [ENCOUNTER]: {
    purpose: "Experiência coletiva da Jornada Musical.",
    composition:
      "Idade, núcleo, nível, instrumento, indicação e vagas, conforme os dados existentes.",
    decision:
      "O professor sinaliza interesse ou necessidade (P-07); a Coordenação compõe e organiza.",
    access:
      "Incluída, inscrição específica ou exceção autorizada, sempre registrada na oferta (D6).",
    portal: [
      "Sinalização pelo professor (P-07)",
      "Oferta com objetivo, público e critérios, data e vagas",
      "Decisão e confirmação na C-09",
      "Presença por participante e realização da oferta",
    ],
    later: [
      "Elegibilidade calculada pelo Portal",
      "Composição estruturada de grupos",
    ],
  },
  [SESSION]: {
    purpose: "Segundo encontro semanal em grupo, com objetivo específico.",
    composition:
      "Idade, nível, instrumento, repertório ou habilidade, capacidade e confirmação.",
    decision:
      "O professor sinaliza (P-07); a Coordenação organiza e acompanha a adesão.",
    access:
      "Incluída, inscrição específica ou exceção autorizada, com o detalhe da sessão registrado na oferta (D6).",
    portal: [
      "Sinalização pelo professor (P-07)",
      "Oferta com objetivo, regra de acesso, data e vagas",
      "Decisão e confirmação na C-09",
      "Presença por participante e realização da oferta",
    ],
    later: [
      "Inscrição pela família",
      "Composição estruturada de grupos",
    ],
  },
};

export const offersOf = (state: PortalState) =>
  // Tipos cadastrados pela Direção (BC-C-02) também contam: toda oferta com tipo.
  list(obj(state.coordination).offers).filter((o) => !!str(o.type));
export const kindIndications = (state: PortalState) =>
  list(state.indications).filter((i) =>
    (KINDS as readonly string[]).includes(str(i.type)),
  );
/** Indicações vinculadas à oferta na decisão da C-09 (não é inscrição). */
export const linkedTo = (state: PortalState, o: RecordData) =>
  kindIndications(state).filter((i) => str(i.offerId) === str(o.id));
export const confirmedIn = (state: PortalState, o: RecordData) =>
  linkedTo(state, o).filter((i) => str(i.participation) === "Confirmada");
/** Indicações do tipo sem oferta vinculada (preservadas, sem vaga). */
export const withoutOffer = (state: PortalState) =>
  kindIndications(state).filter(
    (i) =>
      !str(i.offerId) ||
      !offersOf(state).some((o) => str(o.id) === str(i.offerId)),
  );
/** Condição de acesso registrada (Encontros) ou regra da sessão. */
export function accessOf(o: RecordData) {
  const mode = str(o.access);
  return {
    mode,
    detail: str(o.conditions),
    legacy: str(o.type) === ENCOUNTER && !mode,
  };
}
export function attendanceCount(state: PortalState, o: RecordData) {
  const c = confirmedIn(state, o);
  return {
    present: c.filter((i) => str(i.attendance) === "Presente").length,
    absent: c.filter((i) => str(i.attendance) === "Ausente").length,
    pending: c.filter(
      (i) => !["Presente", "Ausente"].includes(str(i.attendance)),
    ).length,
  };
}
