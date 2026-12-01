/**
 * CT-01 · D1 (VC-01) · Justificativa interna da decisão sobre a indicação de
 * experiência, separada da devolutiva ao professor.
 *
 * - Dois campos distintos: a devolutiva continua em `response` (mostrada na
 *   P-07); a justificativa interna, categoria C1, fica em `internalNotes`.
 * - Sem cópia automática: nenhum campo é preenchido a partir do outro.
 * - Histórico: cada mudança da justificativa interna gera nova versão, com
 *   autoria e data; a anterior é preservada (append-only).
 * - C1 nunca chega ao professor (notificação, lista, exportação ou
 *   devolutiva): as telas P leem a indicação por `withoutInternalNote`, e o
 *   histórico de decisões (snapshots) não leva a justificativa interna.
 *
 * Protótipo: não há servidor; a negação ao professor (E-PERM) é contrato da
 * camada de serviços (CT-01, linha 13) e fica para a Fase 1.
 */
import { list, str, type RecordData } from "./records";

export const INTERNAL_NOTE_KEY = "internalNotes";

export interface InternalNoteVersion {
  version: number;
  text: string;
  at: string;
  author: string;
}

/** Versões registradas, da mais recente para a mais antiga. */
export function internalNotesOf(i: RecordData): InternalNoteVersion[] {
  return list(i[INTERNAL_NOTE_KEY]).map((n) => ({
    version: Number(n.version) || 0,
    text: str(n.text),
    at: str(n.at),
    author: str(n.author),
  }));
}

/** Texto vigente da justificativa interna ("" sem registro). */
export const currentInternalNote = (i: RecordData): string =>
  internalNotesOf(i)[0]?.text ?? "";

/**
 * Nova lista de versões após a decisão. `text` ausente (chamada sem o campo)
 * ou igual ao vigente: nada muda. Caso contrário, acrescenta nova versão no
 * topo, sem apagar as anteriores.
 */
export function appendInternalNote(
  i: RecordData,
  text: string | undefined,
  at: string,
  author: string,
): InternalNoteVersion[] {
  const notes = internalNotesOf(i);
  if (text === undefined) return notes;
  const next = text.trim();
  if (next === (notes[0]?.text ?? "")) return notes;
  return [
    {
      version: (notes[0]?.version ?? 0) + 1,
      text: next,
      at,
      author,
    },
    ...notes,
  ];
}

/** Leitura da indicação para as telas P: sem o conteúdo C1. */
export function withoutInternalNote(i: RecordData): RecordData {
  if (!(INTERNAL_NOTE_KEY in i)) return i;
  const rest = { ...i };
  delete rest[INTERNAL_NOTE_KEY];
  return rest;
}
