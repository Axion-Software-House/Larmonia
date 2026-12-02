/**
 * CT-15 · Impedimento e impedimento simultâneo das diretoras (PS-06; 3.5;
 * A-01, arts. 4º a 6º e 11). VC-14 na D-02 (situações) e na D-03
 * (concessões, onde houver decisão).
 *
 * Regras:
 * - registro: integrante da Direção, ou a própria pessoa por autodeclaração,
 *   com motivo obrigatório e autoria individual (A-01, art. 5º);
 * - a situação precisa existir; a pessoa impedida é uma das diretoras;
 * - a diretora impedida mantém acesso integral (GOV-02; A-01, art. 4º):
 *   consulta tudo, mas não aprova nem encerra o mérito (art. 6º, I). O Portal
 *   devolve E-PERM se ela tentar;
 * - com uma impedida, a outra decide, se não tiver impedimento próprio;
 * - com as duas impedidas: "Decisão pendente de encaminhamento
 *   institucional" (art. 6º). Só um encaminhamento institucional válido e
 *   documentado (CT-21, designação excepcional) leva a "encerrada
 *   administrativamente"; sem ele, permanece pendente;
 * - o Portal nunca designa autoridade automaticamente (arts. 6º, II, e 12),
 *   nunca retira o acesso da impedida e não retarda providência urgente de
 *   proteção (art. 6º, IV);
 * - alteração só por nova versão, com histórico (nada é apagado).
 *
 * ATIVAÇÃO CONDICIONADA (E8 C-01; CT-15, pergunta 14): fluxo sensível, ligado
 * à validação jurídica. Demonstração com dados fictícios.
 *
 * Gravação: `institutional["impediment:<situação>"]`, uma cadeia versionada
 * por situação; cada versão acrescenta um registro (pessoas, motivo, data,
 * forma). O conjunto de impedidas é a união das versões.
 *
 * Situação: "support:<id>" (D-02) ou "access:<nome>" (D-03).
 */
import type { PortalState } from "./models.ts";
import {
  assertVersion,
  list,
  obj,
  stamp,
  str,
  uid,
  versions,
  type RecordData,
} from "./records.ts";

/**
 * As duas integrantes da Direção (GOV-01). A identidade de demonstração da
 * primeira é a do Portal (`useActingAuthor`); a segunda é só um rótulo
 * fictício, sem nome de pessoa real.
 */
export const DIRECTORS = [
  "Priscilla · Direção (demonstração)",
  "Diretora 2 · Direção (demonstração)",
] as const;
export const SELF_DECLARED = "Autodeclaração";
export const BY_DIRECTION = "Registro por integrante da Direção";
export const FORMS = [BY_DIRECTION, SELF_DECLARED] as const;

export const PENDING_INSTITUTIONAL =
  "Decisão pendente de encaminhamento institucional";
export const IMPEDED_LABEL = "Diretora impedida nesta situação";
export const IMPEDED_ACTION =
  "E-PERM · Diretora impedida nesta situação: a consulta continua integral, mas ela não aprova nem encerra o mérito (CT-15; A-01, art. 6º, I).";
export const BOTH_IMPEDED_ACTION =
  "E-PERM · As duas diretoras estão impedidas: decisão pendente de encaminhamento institucional. O encerramento depende de encaminhamento válido e documentado (CT-21); o Portal não designa autoridade automaticamente.";

const PREFIX = "impediment:";
const store = (s: PortalState) => obj(s.institutional);
export const supportSubject = (id: string) => "support:" + id;
export const accessSubject = (name: string) => "access:" + name;

/** A situação existe no Portal (pedido da D-02 ou concessão da D-03)? */
export function subjectExists(state: PortalState, subject: string) {
  if (subject.startsWith("support:"))
    return state.supports.some((s) => s.id === subject.slice(8));
  if (subject.startsWith("access:"))
    return !!Object.keys(obj(store(state)[subject])).length;
  return false;
}

/** Registros de impedimento da situação, do mais recente ao mais antigo. */
export const impedimentsOf = (state: PortalState, subject: string) =>
  versions(store(state)[PREFIX + subject]);

const people = (r: RecordData) =>
  str(r["Pessoas impedidas"])
    .split(";")
    .map((x) => x.trim())
    .filter(Boolean);

/** Diretoras impedidas na situação (união dos registros). */
export function impededDirectors(state: PortalState, subject: string) {
  const all = new Set(impedimentsOf(state, subject).flatMap(people));
  return DIRECTORS.filter((d) => all.has(d));
}
export const isImpeded = (
  state: PortalState,
  subject: string,
  director: string,
) => impededDirectors(state, subject).includes(director as never);
export const bothImpeded = (state: PortalState, subject: string) =>
  impededDirectors(state, subject).length === DIRECTORS.length;

/** Situação institucional da decisão, lida dos impedimentos registrados. */
export function decisionSituation(
  state: PortalState,
  subject: string,
): "" | typeof PENDING_INSTITUTIONAL {
  return bothImpeded(state, subject) ? PENDING_INSTITUTIONAL : "";
}

/**
 * Guarda das ações de mérito (aprovar, decidir, encerrar): E-PERM para a
 * diretora impedida e para qualquer uma quando as duas estão impedidas. A
 * consulta nunca passa por aqui: o acesso continua integral.
 */
export function assertCanDecide(
  state: PortalState,
  subject: string,
  director: string,
) {
  if (bothImpeded(state, subject)) throw Error(BOTH_IMPEDED_ACTION);
  if (isImpeded(state, subject, director)) throw Error(IMPEDED_ACTION);
}
export const canDecide = (
  state: PortalState,
  subject: string,
  director: string,
) => !bothImpeded(state, subject) && !isImpeded(state, subject, director);

export interface ImpedimentInput {
  subject: string;
  /** Diretoras impedidas (uma ou as duas). */
  impeded: string[];
  reason: string;
  /** Data do impedimento (AAAA-MM-DD). */
  date: string;
  form: string;
}

/** Validação do CT-15 (pergunta 4). Devolve a mensagem ("" se válido). */
export function impedimentError(
  state: PortalState,
  v: ImpedimentInput,
  author: string,
): string {
  if (!subjectExists(state, v.subject))
    return "E-VAL · Situação não encontrada para registrar o impedimento.";
  if (!v.impeded.length)
    return "E-VAL · Indique a diretora ou as diretoras impedidas.";
  if (v.impeded.some((p) => !(DIRECTORS as readonly string[]).includes(p)))
    return "E-VAL · O impedimento registrado aqui é de integrante da Direção.";
  if (!v.reason.trim()) return "E-VAL · O motivo do impedimento é obrigatório.";
  if (!v.date) return "E-VAL · Informe a data do impedimento.";
  if (!(FORMS as readonly string[]).includes(v.form))
    return "E-VAL · Indique a forma do registro.";
  if (!(DIRECTORS as readonly string[]).includes(author))
    return "E-PERM · O impedimento é registrado por integrante da Direção ou pela própria pessoa, com autoria individual.";
  if (
    v.form === SELF_DECLARED &&
    (v.impeded.length !== 1 || v.impeded[0] !== author)
  )
    return "E-VAL · Na autodeclaração, a pessoa impedida é quem registra.";
  const already = impededDirectors(state, v.subject);
  if (v.impeded.every((p) => already.includes(p as never)))
    return "E-VAL · Este impedimento já está registrado nesta situação.";
  return "";
}

/** Registra o impedimento como nova versão da cadeia da situação. */
export function registerImpediment(
  state: PortalState,
  v: ImpedimentInput,
  author: string,
  expected: unknown,
): PortalState {
  const key = PREFIX + v.subject;
  const current = store(state)[key];
  assertVersion(current, expected);
  const error = impedimentError(state, v, author);
  if (error) throw Error(error);
  const record: RecordData = {
    "Pessoas impedidas": v.impeded.join("; "),
    Motivo: v.reason.trim(),
    Data: v.date,
    Forma: v.form,
    situation: v.subject,
    version: Number(obj(current).version || 0) + 1,
    at: stamp(),
    author,
    previous: current,
  };
  return {
    ...state,
    institutional: {
      ...store(state),
      [key]: record,
      audit: [
        {
          id: uid(),
          key,
          at: record.at,
          author,
          before: current,
          after: record,
        },
        ...list(store(state).audit),
      ],
    },
  };
}
