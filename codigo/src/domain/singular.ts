/**
 * C-11 · Núcleo Singular: leituras dos registros existentes. Nada aqui grava.
 * Fonte: `state.professor.singular[jornada]` (plano versionado, `previous`) e
 * o pedido de apoio vinculado (`supportId`, tipo "Acompanhamento Singular"),
 * onde ficam as orientações enviadas e os retornos do professor (P-06).
 *
 * Visibilidade (regra existente, sem ampliação):
 * - compartilhado com o professor (P-03 e conversa da P-06): foco, nível,
 *   especialista, estratégias para a aula, responsável e próxima revisão;
 * - restrito à Coordenação: barreira observada, síntese da decisão, decisão
 *   conjunta e comunicação à família (não aparecem em nenhuma tela P).
 */
import { singularLevels } from "@/data/singular";
import { obj, str, strings, today, versions, type RecordData } from "./records";
import type { PortalState, Singular, Support } from "./models";

export const SHARED_FIELDS = [
  "focus",
  "level",
  "specialist",
  "plan",
  "responsible",
  "review",
];
export const RESTRICTED_FIELDS = [
  "barrier",
  "note",
  "jointDecision",
  "familyCommunication",
];

export const planLines = (s: unknown) => {
  const p = obj(s).plan;
  return Array.isArray(p)
    ? strings(p).filter(Boolean)
    : str(p).split("\n").filter(Boolean);
};
export const levelInfo = (label: string) =>
  singularLevels.find((l) => l.label === label);

/** Situação exibida, lida de `active`, das versões e da próxima revisão. */
export function singularStatus(s: Singular | undefined) {
  if (!s) return "Sem acompanhamento";
  if (!s.active) return "Encerrado";
  const reopened = versions(s)
    .slice(1)
    .some((v) => v.active === false);
  if (str(s.review) && str(s.review) < today) return "Revisão pendente";
  return reopened ? "Reaberto · em acompanhamento" : "Em acompanhamento";
}
export const STATUS_ORDER = [
  "Revisão pendente",
  "Em acompanhamento",
  "Reaberto · em acompanhamento",
  "Encerrado",
];
/** Decisão registrada na versão (campo aditivo `decision`, ou pela ação). */
export function decisionOf(v: RecordData) {
  if (str(v.decision)) return str(v.decision);
  const prev = obj(v.previous);
  if (!v.active) return "Encerramento";
  if (!Object.keys(prev).length) return "Abertura";
  return prev.active ? "Atualização do plano" : "Reabertura";
}
/**
 * B2.7 · pedidos de apoio vinculados ao acompanhamento, pelos identificadores
 * gravados nas versões do plano (`supportId`), do mais antigo ao vigente. Um
 * pedido encerrado e substituído por um novo vínculo continua sendo do
 * acompanhamento; nada é ligado por pessoa, data ou texto.
 */
export function linkedSupports(state: PortalState, s: Singular | undefined) {
  const ids = [
    ...new Set(
      versions(s)
        .map((v) => str(v.supportId))
        .filter(Boolean)
        .reverse(),
    ),
  ];
  return ids
    .map((id) => state.supports.find((x) => x.id === id))
    .filter((x): x is Support => !!x);
}
/** Retornos e orientações dos pedidos vinculados (P-06), com o pedido de cada um. */
export function supportLog(state: PortalState, s: Singular | undefined) {
  return linkedSupports(state, s).flatMap((r) =>
    r.log.map((l) => ({ ...l, support: r })),
  );
}
export const teacherReturns = (state: PortalState, s: Singular | undefined) =>
  supportLog(state, s).filter((l) => l.kind === "teacher-return");
export const orientationsSent = (state: PortalState, s: Singular | undefined) =>
  supportLog(state, s).filter((l) => l.kind === "orientation");
export const records = (state: PortalState) =>
  Object.entries(state.professor.singular).filter(([, s]) => !!s);
