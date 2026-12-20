/**
 * CT-19 · Retificação de relatório aprovado (DV-10 ratificada; P-R7).
 * Operações ESC-77 (solicitar) e ESC-78 (decidir), mais o envio e a revisão
 * da nova versão durante a retificação. VT-20 (P-09 e C-07).
 *
 * Estados institucionais (P-R7) × estados técnicos já gravados (E2 v1.3 §3):
 *   Não iniciado ← sem relatório · Em elaboração ← rascunho · Em revisão ← "Em análise" ·
 *   Ajustes solicitados ← "Devolvido para ajuste" · Aprovado · Em retificação ·
 *   Retificado (novos).
 * A solicitação aguardando decisão e a recusa não são estados: ficam no
 * histórico (`rectifications`) e o relatório continua Aprovado/Retificado.
 * A entrega à família é situação separada (aprovar não equivale a entregar).
 *
 * Protótipo: autoria e data do navegador. No servidor (F2) entram sessão,
 * versão esperada, chave de operação e auditoria (CT-19, item 12).
 */
import type { PortalState } from "./models.ts";
import {
  assertVersion,
  event,
  list,
  obj,
  stamp,
  str,
  type RecordData,
} from "./records.ts";

type Values = Record<string, string>;
type Report = PortalState["professor"]["reports"][string];

/** Mensagens exatas do critério de aceite (CA v1.6, CT-19). */
export const RECTIFICATION_DURING =
  "Este relatório possui uma versão aprovada. A correção será registrada como uma nova versão, preservando o histórico anterior.";
export const RECTIFICATION_DONE =
  "Relatório retificado. A versão anterior permanece preservada no histórico.";

const LABELS: Record<string, string> = {
  "Em análise": "Em revisão",
  "Devolvido para ajuste": "Ajustes solicitados",
  Aprovado: "Aprovado",
  "Em retificação": "Em retificação",
  Retificado: "Retificado",
};
/** Nome institucional (P-R7) do estado técnico gravado. */
export function reportStateLabel(r: RecordData | Report | undefined): string {
  const st = str(r?.state);
  if (!r || !Object.keys(r).length) return "Não iniciado";
  if (!st) return "Em elaboração";
  return LABELS[st] || st;
}
/** Versão aprovada (Aprovado ou Retificado): conteúdo congelado. */
export const isFrozenReport = (r: RecordData | Report | undefined) =>
  ["Aprovado", "Retificado"].includes(str(r?.state));

export type RectificationStage =
  | "Em preparação"
  | "Em revisão"
  | "Ajustes solicitados";
/** Etapa da nova versão enquanto o relatório está "Em retificação". */
export const rectificationStage = (r: RecordData | Report | undefined) =>
  str(obj(r?.rectification).stage) as RectificationStage | "";
/** Solicitação registrada e ainda sem decisão da Coordenação. */
export const pendingRectification = (r: RecordData | Report | undefined) => {
  const req = obj(r?.rectification);
  return str(req.state) === "Aguardando decisão" ? req : undefined;
};
/** Histórico de solicitações e decisões de retificação (mais antiga primeiro). */
export const rectificationHistory = (r: RecordData | Report | undefined) =>
  list(r?.rectifications);

/* ESC-77 · Professor autor solicita retificação, com justificativa. */
export function requestRectification(
  s: PortalState,
  personId: string,
  old: Report | undefined,
  v: Values,
  ctx: { author: string; today: string },
): PortalState {
  assertVersion(s.professor.reports[personId], old);
  if (!old || !isFrozenReport(old))
    throw Error("A retificação só vale para relatório Aprovado ou Retificado.");
  if (pendingRectification(old))
    throw Error("Já existe uma solicitação aguardando a decisão da Coordenação.");
  if (!v.justification?.trim())
    throw Error("Informe a justificativa da retificação.");
  const request = {
    state: "Aguardando decisão",
    justification: v.justification.trim(),
    requestedBy: ctx.author,
    requestedAt: stamp(),
    version: old.version,
    from: old.state,
  };
  return event(
    {
      ...s,
      professor: {
        ...s.professor,
        reports: {
          ...s.professor.reports,
          [personId]: { ...old, rectification: request },
        },
      },
    },
    "Retificação de relatório solicitada",
    "Aguardando decisão da Coordenação",
    [personId],
  );
}

/* ESC-78 · Coordenação autoriza ou recusa a solicitação. */
export function decideRectification(
  s: PortalState,
  personId: string,
  old: Report,
  v: Values,
  actingAuthor: string,
): PortalState {
  assertVersion(s.professor.reports[personId], old);
  const req = pendingRectification(old);
  if (!req) throw Error("Não há solicitação de retificação aguardando decisão.");
  const authorize = v.action === "Autorizar retificação";
  if (!authorize && !v.comment?.trim())
    throw Error("Explique ao professor o motivo da recusa.");
  const decided = {
    ...req,
    state: authorize ? "Autorizada" : "Recusada",
    decidedBy: actingAuthor,
    decidedAt: stamp(),
    comment: v.comment || "",
  };
  const next: Report = authorize
    ? {
        ...old,
        state: "Em retificação",
        rectification: { ...decided, stage: "Em preparação" },
        rectifications: [...list(old.rectifications), decided],
      }
    : {
        // Recusada: continua Aprovado/Retificado; a recusa fica no histórico.
        ...old,
        rectification: undefined,
        rectifications: [...list(old.rectifications), decided],
      };
  return event(
    {
      ...s,
      professor: {
        ...s.professor,
        reports: { ...s.professor.reports, [personId]: next },
      },
    },
    authorize ? "Retificação autorizada" : "Retificação recusada",
    authorize ? "Nova versão em preparação pelo professor" : "Relatório mantido",
    [personId],
  );
}

/* ESC-04 na retificação · nova versão, sem sobrescrever a aprovada. */
export function submitRectification(
  s: PortalState,
  personId: string,
  old: Report,
  v: Values,
  ctx: { labels: string[]; author: string; today: string },
): PortalState {
  assertVersion(s.professor.reports[personId], old);
  if (str(old.state) !== "Em retificação")
    throw Error("A retificação precisa ser autorizada pela Coordenação.");
  if (rectificationStage(old) === "Em revisão")
    throw Error("A nova versão já está em revisão pela Coordenação.");
  const req = obj(old.rectification);
  // Primeira rodada: a anterior é a versão aprovada, preservada como tal.
  const firstRound = rectificationStage(old) === "Em preparação";
  const previous = firstRound
    ? { ...old, state: str(req.from) || "Aprovado", rectification: undefined }
    : old;
  return event(
    {
      ...s,
      professor: {
        ...s.professor,
        reports: {
          ...s.professor.reports,
          [personId]: {
            values: ctx.labels.map((_, i) => v["r" + i] || ""),
            state: "Em retificação",
            version: Number(old.version || 0) + 1,
            date: ctx.today,
            author: ctx.author,
            // A versão aprovada (ou a da rodada anterior) fica ligada à nova.
            previous,
            rectification: { ...req, stage: "Em revisão" },
            rectifications: list(old.rectifications),
            deliveries: list(old.deliveries),
          },
        },
      },
    },
    "Relatório retificado encaminhado",
    "Nova versão aguardando revisão da Coordenação",
    [personId],
  );
}

/* ESC-05 na retificação · aprovar a nova versão ou pedir ajuste. */
export function decideRectifiedVersion(
  s: PortalState,
  personId: string,
  old: Report,
  v: Values,
  actingAuthor: string,
): PortalState {
  assertVersion(s.professor.reports[personId], old);
  if (str(old.state) !== "Em retificação" || rectificationStage(old) !== "Em revisão")
    throw Error("Aguarde a nova versão do professor antes de decidir.");
  const approve = v.action === "Aprovar retificação";
  if (!approve && !v.comment?.trim())
    throw Error("Descreva o ajuste necessário.");
  const req = obj(old.rectification);
  const decision = {
    action: approve ? "Retificação aprovada" : "Ajuste solicitado na retificação",
    at: stamp(),
    author: actingAuthor,
    comment: v.comment,
    block: v.block,
    version: old.version,
  };
  return {
    ...s,
    professor: {
      ...s.professor,
      reports: {
        ...s.professor.reports,
        [personId]: approve
          ? {
              ...old,
              state: "Retificado",
              request: "",
              rectification: undefined,
              decisions: [...list(old.decisions), decision],
            }
          : {
              // Ajuste durante a revisão da correção: continua "Em retificação".
              ...old,
              request: v.block + ": " + v.comment,
              reviewBlock: v.block,
              rectification: { ...req, stage: "Ajustes solicitados" },
              decisions: [...list(old.decisions), decision],
            },
      },
    },
  } as PortalState;
}
