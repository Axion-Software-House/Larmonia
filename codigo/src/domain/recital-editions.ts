/**
 * CT-11 · Edições do Recital (D5, P-R1). VT-12 / VC-10 na C-12.
 *
 * Em preparação → Realizada → Encerrada. Edição encerrada não aceita
 * alteração comum: só retificação pela Coordenação, com justificativa, sem
 * autorização prévia da Direção, gravada como "retificação posterior ao
 * encerramento", com valores anteriores, autoria e data; a edição continua
 * encerrada (não reabre). Nova edição nunca sobrescreve outra; não há edição
 * por núcleo. Edições antigas fixas (`EDITIONS`) continuam visíveis.
 *
 * Protótipo: autoria e data do navegador; no servidor (F2) entram sessão,
 * versão esperada e chave de operação.
 */
import type { PortalState } from "./models.ts";
import { assertVersion, list, obj, stamp, str, type RecordData } from "./records.ts";
import { EDITIONS } from "./recital.ts";

export type EditionState = "Em preparação" | "Realizada" | "Encerrada";
export interface Edition {
  id: string;
  name: string;
  period: string;
  place: string;
  state: EditionState;
  version: number;
  author?: string;
  at?: string;
  history: RecordData[];
  rectifications: RecordData[];
  /** Edição fixa anterior ao registro de edições (só leitura até gravar). */
  legacy?: boolean;
}

const stored = (s: PortalState) => list(obj(s.coordination).recitalEditions);

/** Edições: as gravadas e as fixas ainda não gravadas, sem duplicar. */
export function editionsOf(s: PortalState): Edition[] {
  const saved = stored(s).map((e) => e as unknown as Edition);
  const legacy = Object.entries(EDITIONS)
    .filter(([name]) => !saved.some((e) => e.name === name))
    .map(
      ([name, e]): Edition => ({
        id: name,
        name,
        period: e.period,
        place: e.place,
        state: "Em preparação",
        version: 0,
        history: [],
        rectifications: [],
        legacy: true,
      }),
    );
  return [...saved, ...legacy].sort((a, b) => b.name.localeCompare(a.name));
}
export const editionByName = (s: PortalState, name: string) =>
  editionsOf(s).find((e) => e.name === name);
export const isEditionClosed = (s: PortalState, name: string) =>
  editionByName(s, name)?.state === "Encerrada";

function save(s: PortalState, e: Edition): PortalState {
  const others = stored(s).filter((x) => str(x.id) !== e.id);
  return {
    ...s,
    coordination: {
      ...obj(s.coordination),
      recitalEditions: [...others, e as unknown as RecordData],
    },
  };
}
const current = (s: PortalState, e: Edition) =>
  stored(s).find((x) => str(x.id) === e.id);
/** Edição fixa ainda não gravada: a primeira gravação a registra. */
const expected = (e: Edition) => (e.legacy ? undefined : e);

/* Criar edição (em preparação). */
export function createEdition(
  s: PortalState,
  v: { name: string; period: string; place: string },
  author: string,
): PortalState {
  const name = v.name?.trim();
  if (!name) throw Error("Informe a identificação da edição.");
  if (editionsOf(s).some((e) => e.name === name))
    throw Error("Já existe uma edição com essa identificação.");
  const at = stamp();
  return save(s, {
    id: name,
    name,
    period: v.period?.trim() || "",
    place: v.place?.trim() || "",
    state: "Em preparação",
    version: 1,
    author,
    at,
    history: [{ action: "Edição criada", at, author }],
    rectifications: [],
  });
}

/* Alteração comum (até o encerramento) e registro da realização. */
export function updateEdition(
  s: PortalState,
  e: Edition,
  v: { period: string; place: string; action: string; note?: string },
  author: string,
): PortalState {
  assertVersion(current(s, e), expected(e));
  if (e.state === "Encerrada")
    throw Error(
      "Edição encerrada não aceita alteração comum. Use a retificação, com justificativa.",
    );
  const at = stamp();
  const realize = v.action === "Registrar realização";
  const close = v.action === "Encerrar edição";
  if (close && e.state !== "Realizada")
    throw Error("Só a edição realizada pode ser encerrada.");
  if (realize && e.state !== "Em preparação")
    throw Error("A realização desta edição já está registrada.");
  const next: EditionState = close
    ? "Encerrada"
    : realize
      ? "Realizada"
      : e.state;
  return save(s, {
    ...e,
    legacy: undefined,
    period: close ? e.period : v.period?.trim() || e.period,
    place: close ? e.place : v.place?.trim() || e.place,
    state: next,
    version: e.version + 1,
    history: [
      ...e.history,
      {
        action: close
          ? "Edição encerrada"
          : realize
            ? "Realização registrada"
            : "Alteração",
        before: { period: e.period, place: e.place, state: e.state },
        note: v.note || "",
        at,
        author,
      },
    ],
  });
}

/* Retificação posterior ao encerramento (P-R1): continua encerrada. */
export function rectifyEdition(
  s: PortalState,
  e: Edition,
  v: { period: string; place: string; justification: string },
  author: string,
): PortalState {
  assertVersion(current(s, e), expected(e));
  if (e.state !== "Encerrada")
    throw Error("A retificação vale só para edição encerrada.");
  if (!v.justification?.trim())
    throw Error("Informe a justificativa da retificação.");
  const at = stamp();
  const record = {
    kind: "Retificação posterior ao encerramento",
    justification: v.justification.trim(),
    before: { period: e.period, place: e.place },
    after: {
      period: v.period?.trim() || e.period,
      place: v.place?.trim() || e.place,
    },
    at,
    author,
  };
  return save(s, {
    ...e,
    ...record.after,
    state: "Encerrada",
    version: e.version + 1,
    rectifications: [...e.rectifications, record],
    history: [...e.history, { action: record.kind, at, author }],
  });
}
