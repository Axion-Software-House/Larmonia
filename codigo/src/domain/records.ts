import type { PortalState } from "./models";
export type RecordData = Record<string, unknown>;
export function obj(value: unknown): RecordData {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as RecordData)
    : {};
}
export function list(value: unknown): RecordData[] {
  return Array.isArray(value) ? value.map(obj) : [];
}
export function str(value: unknown): string {
  return typeof value === "string"
    ? value
    : typeof value === "number"
      ? String(value)
      : "";
}
export function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(str) : [];
}
export function versions(value: unknown): RecordData[] {
  const out: RecordData[] = [];
  let r = obj(value);
  const seen = new Set<unknown>();
  while (Object.keys(r).length && !seen.has(r)) {
    seen.add(r);
    out.push(r);
    r = obj(r.previous);
  }
  return out;
}
export function approved(s: PortalState) {
  return obj(s.professor.approved);
}
export function patchApproved(s: PortalState, patch: RecordData): PortalState {
  return {
    ...s,
    professor: { ...s.professor, approved: { ...approved(s), ...patch } },
  };
}
export const author = "Prof(a) Marina Alves";
/**
 * Referência temporal operacional do Portal (AUD-04, AUD-05): fonte única
 * para prazo, vencimento, revisão, vigência, situação de ofertas e
 * disponibilidade de ações, em P e C. Na demonstração é fixa
 * (`DEMO_REFERENCE_DATE`); quando houver servidor, só `referenceDate` muda e
 * passa a devolver a data operacional fornecida por ele.
 * Não é o relógio do navegador, não é o dia consultado na Agenda
 * (`state.professor.date`) e não serve para carimbos de registro (`stamp`).
 */
export const DEMO_REFERENCE_DATE = "2026-09-14";
export const referenceDate = (): string => DEMO_REFERENCE_DATE;
/** Data de referência do Portal (o "hoje" operacional), lida de `referenceDate`. */
export const today = referenceDate();
/** Carimbo de registro: data e hora reais da gravação (autoria e histórico). */
export const stamp = () => new Date().toISOString();
export const uid = (): string => {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
};
export function assertVersion(current: unknown, previous: unknown) {
  if (JSON.stringify(current ?? null) !== JSON.stringify(previous ?? null))
    throw new Error(
      "Este registro mudou. Reabra a tela para conferir a versão mais recente.",
    );
}
export function event(
  s: PortalState,
  title: string,
  text: string,
  members: string[],
  eventAuthor = author,
): PortalState {
  return {
    ...s,
    events: [
      { id: uid(), title, text, members, at: stamp(), author: eventAuthor },
      ...s.events,
    ],
  };
}
export function taskVersion(s: PortalState, pid: string, kind: string) {
  return Number(
    (kind === "Relatório semestral"
      ? s.professor.reports[pid]
      : kind === "Revisão do mapa"
        ? s.maps[pid]
        : s.moments[pid]
    )?.version || 0,
  );
}
