import type { PortalState } from "./models";
import {
  obj,
  referenceDate as portalDate,
  str,
  taskVersion,
  type RecordData,
} from "./records.ts";
export function taskStatus(s: PortalState, t: RecordData): string {
  const pid = str(t.pid),
    kind = str(t.kind);
  if (taskVersion(s, pid, kind) <= Number(t.baseline))
    return "Aguardando professor";
  const r =
    kind === "Relatório semestral"
      ? s.professor.reports[pid]
      : kind === "Revisão do mapa"
        ? s.maps[pid]
        : s.moments[pid];
  if (kind === "Relatório semestral")
    // Retificado também é versão aprovada (CT-19).
    return ["Aprovado", "Retificado"].includes(str(r?.state))
      ? "Concluído"
      : str(r?.state) || "Em análise";
  const review = obj(t.review);
  if (review.version === r?.version) return str(review.state);
  return "Em análise";
}
export function exceptionSignature(c: RecordData): string {
  return JSON.stringify([
    c.state,
    c.reason || "",
    c.duration || "Temporária",
    c.review || "",
  ]);
}
/**
 * Situação da exceção "Não aplicável". Sem data informada, compara com a data
 * de referência do Portal (fonte única, AUD-05): P-01, P-08, P-11, C-01 e
 * C-08 dão a mesma situação para a mesma exceção.
 */
export function exceptionStatus(
  c: RecordData,
  referenceDate: string = portalDate(),
): string {
  const decision = obj(c.validation);
  if (decision.signature !== exceptionSignature(c))
    return "Aguardando validação";
  if (
    decision.state === "Validado" &&
    c.duration !== "Permanente" &&
    str(c.review) < referenceDate
  )
    return "Revisão vencida";
  return str(decision.state) || "Aguardando validação";
}
