/**
 * C-13 · Encontros e Sessões Musicais: proposta, núcleos e disponibilidade
 * docente (VT-10; VC-03, VC-04, VC-05; D6, D-PD-26).
 *
 * Ofertas (CT-02, CT-16):
 *   Proposta → núcleos respondem (confirmado / recusou; pendente não entra)
 *   → publicada ("Aberta") só para os núcleos confirmados. Confirmação tardia
 *   entra por nova publicação registrada. Nenhum campo financeiro.
 * Disponibilidade docente (CT-03, CT-04, CT-05, CT-17), por Encontro e data:
 *   "Posso participar" / "Não posso" (não é confirmação) → a Coordenação
 *   confirma → depois disso, mudança vira sinalização, sem cancelar a
 *   participação; só a decisão da Coordenação (manter, alterar, cancelar)
 *   muda o estado.
 *
 * Protótipo: autoria e data do navegador; no servidor (F2) entram sessão,
 * atribuição de núcleo (E-PERM), versão esperada e chave de operação.
 */
import type { PortalState } from "./models.ts";
import {
  assertVersion,
  list,
  obj,
  stamp,
  str,
  today,
  type RecordData,
} from "./records.ts";

/** Núcleos de formação (GOV-03; migração f12_fundacoes). */
export const NUCLEI = ["KIDS", "Base Musical", "Formação Musical 7+"] as const;
/** Condições de participação (D6, D-PD-26). Sem valor financeiro. */
export const PARTICIPATION = [
  "Incluída",
  "Inscrição específica",
  "Exceção autorizada",
] as const;
/** Ofertas antigas, anteriores à v1.6: só exibição, sem regravar. */
const LEGACY_ACCESS: Record<string, string> = {
  Incluído: "Incluída",
  Exceção: "Exceção autorizada",
  Pagamento: "Inscrição específica",
};
export const participationLabel = (o: RecordData) =>
  LEGACY_ACCESS[str(o.access)] || str(o.access);

/** Núcleo institucional da Jornada (mesma regra da carga fictícia). */
export const nucleusOfJourney = (nucleus: string) =>
  /Iniciação Musical|IM[123]/.test(nucleus)
    ? "KIDS"
    : /Base Musical/.test(nucleus)
      ? "Base Musical"
      : /Formação Musical/.test(nucleus)
        ? "Formação Musical 7+"
        : "";

export const offerNuclei = (o: RecordData) =>
  str(o.nuclei)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
export type NucleusAnswer = "Pendente" | "Confirmado" | "Recusou";
export const nucleusAnswer = (o: RecordData, n: string): NucleusAnswer =>
  (str(obj(obj(o.nucleusResponses)[n]).state) as NucleusAnswer) || "Pendente";
export const publishedNuclei = (o: RecordData) =>
  str(o.publishedNuclei)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
/** Oferta antiga sem núcleos: preservada como estava (publicada). */
export const isLegacyOffer = (o: RecordData) => !offerNuclei(o).length;
export const isProposal = (o: RecordData) => str(o.state) === "Proposta";

/** Situação institucional da oferta (CT-02, item 6). */
export function offerPhase(o: RecordData) {
  if (!isProposal(o)) return str(o.state) === "Aberta" ? "Publicada" : str(o.state);
  const answers = offerNuclei(o).map((n) => nucleusAnswer(o, n));
  return answers.every((a) => a === "Pendente")
    ? "Proposta"
    : "Aguardando confirmação dos núcleos";
}
/** A oferta publicada alcança a Jornada deste núcleo? */
export const reachesNucleus = (o: RecordData, journeyNucleus: string) =>
  isLegacyOffer(o) ||
  (!isProposal(o) &&
    publishedNuclei(o).includes(nucleusOfJourney(journeyNucleus)));

function patchOffer(
  s: PortalState,
  id: string,
  fn: (o: RecordData) => RecordData,
): PortalState {
  return {
    ...s,
    coordination: {
      ...obj(s.coordination),
      offers: list(obj(s.coordination).offers).map((o) =>
        str(o.id) === id ? fn(o) : o,
      ),
    },
  };
}
const currentOffer = (s: PortalState, id: string) =>
  list(obj(s.coordination).offers).find((o) => str(o.id) === id);

/* CT-16 · resposta de um núcleo convidado (basta um coordenador por núcleo). */
export function respondNucleus(
  s: PortalState,
  old: RecordData,
  v: { nucleus: string; answer: string; note?: string },
  author: string,
): PortalState {
  assertVersion(currentOffer(s, str(old.id)), old);
  if (!offerNuclei(old).includes(v.nucleus))
    throw Error("Este núcleo não foi convidado para a oferta.");
  if (nucleusAnswer(old, v.nucleus) !== "Pendente")
    throw Error("Este núcleo já respondeu.");
  if (!["Confirmado", "Recusou"].includes(v.answer))
    throw Error("Escolha confirmar ou recusar pelo núcleo.");
  const at = stamp();
  return patchOffer(s, str(old.id), (o) => ({
    ...o,
    nucleusResponses: {
      ...obj(o.nucleusResponses),
      [v.nucleus]: { state: v.answer, by: author, at, note: v.note || "" },
    },
    history: [
      ...list(o.history),
      { action: "Resposta do núcleo", nucleus: v.nucleus, answer: v.answer, at, author },
    ],
  }));
}

/* CT-02 · publicar (ou atualizar a publicação) para os núcleos confirmados. */
export function publishOffer(
  s: PortalState,
  old: RecordData,
  author: string,
): PortalState {
  assertVersion(currentOffer(s, str(old.id)), old);
  const confirmed = offerNuclei(old).filter(
    (n) => nucleusAnswer(old, n) === "Confirmado",
  );
  if (!confirmed.length)
    throw Error("Nenhum núcleo confirmou. A oferta não pode ser publicada.");
  const already = publishedNuclei(old);
  if (!isProposal(old) && confirmed.every((n) => already.includes(n)))
    throw Error("Todos os núcleos confirmados já estão na publicação.");
  const at = stamp();
  return patchOffer(s, str(old.id), (o) => ({
    ...o,
    state: isProposal(o) ? "Aberta" : o.state,
    publishedNuclei: confirmed.join(", "),
    publishedAt: str(o.publishedAt) || at,
    history: [
      ...list(o.history),
      {
        action: isProposal(o) ? "Publicação" : "Atualização da publicação",
        nuclei: confirmed.join(", "),
        at,
        author,
      },
    ],
  }));
}

/* ---------------- Disponibilidade docente ----------------
 * Datas pela data de referência do Portal (AUD-05), como a regra anterior,
 * para que os dois caminhos (mural e P-07) gravem o mesmo resultado (DV-04).
 */
export const AVAILABLE = "Posso participar";
export const UNAVAILABLE = "Não posso";
/** Valores já gravados em `availability` (P-07 e mural) → resposta por data. */
const ANSWER: Record<string, string> = {
  Disponível: AVAILABLE,
  Indisponível: UNAVAILABLE,
};
export type Confirmation = "" | "Confirmada" | "Alterada" | "Cancelada";
export interface StaffRecord {
  answer: string;
  answeredAt: string;
  version: number;
  confirmation: Confirmation;
  confirmedBy?: string;
  confirmedAt?: string;
  signal?: { answer: string; at: string; state: string };
  history: RecordData[];
}
const staffOf = (s: PortalState) => obj(s.encounterStaff);
/** Respostas registradas para o Encontro, com o professor identificado (CT-04). */
export function staffResponses(s: PortalState, encounterId: string) {
  return Object.entries(obj(staffOf(s)[encounterId])).map(
    ([teacher, r]) => ({ teacher, ...(r as unknown as StaffRecord) }),
  );
}
export const staffRecord = (s: PortalState, encounterId: string, teacher: string) =>
  obj(obj(staffOf(s)[encounterId])[teacher]) as unknown as StaffRecord | Record<string, never>;

function putStaff(
  s: PortalState,
  encounterId: string,
  teacher: string,
  record: StaffRecord,
): PortalState {
  return {
    ...s,
    encounterStaff: {
      ...staffOf(s),
      [encounterId]: { ...obj(staffOf(s)[encounterId]), [teacher]: record },
    },
  };
}

/* CT-03 · o professor informa (ou altera) a disponibilidade sobre si. */
export function answerAvailability(
  s: PortalState,
  encounterId: string,
  teacher: string,
  value: string,
): PortalState {
  const answer = ANSWER[value] || value;
  if (![AVAILABLE, UNAVAILABLE].includes(answer))
    throw Error("Responda Posso participar ou Não posso.");
  const old = staffRecord(s, encounterId, teacher) as StaffRecord;
  const at = today;
  const confirmed = ["Confirmada", "Alterada"].includes(str(old.confirmation));
  const record: StaffRecord = confirmed
    ? {
        // Depois da confirmação: só sinaliza; a participação continua.
        ...old,
        signal:
          answer === old.answer
            ? undefined
            : { answer, at, state: "Aguardando decisão da Coordenação" },
        history: [...list(old.history), { action: "Sinalização", answer, at }],
      }
    : {
        answer,
        answeredAt: at,
        version: Number(old.version || 0) + 1,
        confirmation: (str(old.confirmation) as Confirmation) || "",
        history: [...list(old.history), { action: "Resposta", answer, at }],
      };
  // Valor de compatibilidade lido pelo mural e pela P-07.
  return putStaff(
    { ...s, availability: { ...s.availability, [encounterId]: value } },
    encounterId,
    teacher,
    record,
  );
}

/* CT-05 · a Coordenação confirma a participação (nunca automática). */
export function confirmParticipation(
  s: PortalState,
  encounterId: string,
  teacher: string,
  author: string,
): PortalState {
  const old = staffRecord(s, encounterId, teacher) as StaffRecord;
  if (old.answer !== AVAILABLE)
    throw Error("Só é possível confirmar quem informou Posso participar.");
  if (["Confirmada", "Alterada"].includes(str(old.confirmation)))
    throw Error("Esta participação já está confirmada.");
  const at = today;
  return putStaff(s, encounterId, teacher, {
    ...old,
    confirmation: "Confirmada",
    confirmedBy: author,
    confirmedAt: at,
    history: [...list(old.history), { action: "Participação confirmada", at, author }],
  });
}

/* CT-17 · a Coordenação decide sobre a sinalização: manter, alterar, cancelar. */
export function decideSignal(
  s: PortalState,
  encounterId: string,
  teacher: string,
  v: { decision: string; note: string },
  author: string,
): PortalState {
  const old = staffRecord(s, encounterId, teacher) as StaffRecord;
  if (!old.signal && !["Confirmada", "Alterada"].includes(str(old.confirmation)))
    throw Error("Não há participação confirmada nem sinalização para decidir.");
  if (!["Manter", "Alterar", "Cancelar"].includes(v.decision))
    throw Error("Escolha manter, alterar ou cancelar.");
  if (!v.note?.trim()) throw Error("Registre a justificativa da decisão.");
  const at = today;
  const confirmation: Confirmation =
    v.decision === "Manter"
      ? (str(old.confirmation) as Confirmation) || "Confirmada"
      : v.decision === "Alterar"
        ? "Alterada"
        : "Cancelada";
  return putStaff(s, encounterId, teacher, {
    ...old,
    answer: v.decision === "Manter" ? old.answer : old.signal?.answer || old.answer,
    confirmation,
    signal: undefined,
    history: [
      ...list(old.history),
      { action: "Decisão da Coordenação", decision: v.decision, note: v.note, at, author },
    ],
  });
}

/** Situação mostrada ao professor na P-07 (CT-03, CT-05, CT-17). */
export function staffStatus(r: StaffRecord | Record<string, never>) {
  const rec = r as StaffRecord;
  if (rec.signal) return "Mudança sinalizada, aguardando decisão da Coordenação";
  if (rec.confirmation === "Confirmada") return "Participação confirmada";
  if (rec.confirmation === "Alterada") return "Participação alterada";
  if (rec.confirmation === "Cancelada") return "Confirmação cancelada";
  if (rec.answer) return "Disponibilidade informada: " + rec.answer;
  return "Aguardando sua resposta";
}
