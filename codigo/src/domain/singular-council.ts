/**
 * CT-20 · Conselho Pedagógico Singular (GOV-04; CF-04; D3; CF-05; A-02).
 * VT-11 na C-11. Operações propostas ESC-79 (disponibilizar o caso e abrir a
 * discussão), ESC-80 (registrar contribuição) e ESC-81 (registrar síntese e
 * encaminhamentos e encerrar).
 *
 * Estados implementados na V1.0 (E7A v1.6): Em discussão → Encerrada. A
 * reabertura não foi aprovada nem proibida (CT20-R): não é implementada na
 * V1.0 e nenhuma função aqui a oferece.
 *
 * Regras:
 * - abrir exige acompanhamento Singular existente (EN-21); quem abre é o
 *   coordenador responsável pela Jornada e passa a ser o responsável pela
 *   discussão; a Direção acompanha (leitura), não abre, contribui nem encerra;
 * - o recorte é feito de referências (campos de uma versão do acompanhamento),
 *   não de cópias, e só aceita os campos compartilháveis: C1 (registros
 *   internos da Coordenação) não entra por padrão e C2 nunca (CF-05);
 * - contribuição: texto com autoria; cada uma vira uma entrada (contribuições
 *   simultâneas não se sobrepõem); o autor altera por nova versão enquanto a
 *   discussão estiver em andamento; nada é apagado;
 * - encerrar: só o responsável pela discussão, com síntese obrigatória (E-VAL)
 *   e versão esperada (E-VER contra contribuição concorrente);
 * - nenhuma operação do Conselho altera o acompanhamento Singular, a Jornada,
 *   o professor do atendimento ou a titularidade; encaminhamento não é decisão
 *   oficial (segue o procedimento próprio: decisão da C-11 ou troca na C-14).
 *
 * Protótipo: não há identidade nem núcleos por sessão. Autoria e data vêm do
 * navegador; no servidor (F2) entram sessão, núcleo da Jornada, participantes
 * autorizados, impedimentos (PS-06), versão esperada, chave de operação e
 * auditoria referencial sem conteúdo C1, C2 ou C3.
 */
import type { PortalState, Singular } from "./models.ts";
import {
  assertVersion,
  list,
  obj,
  stamp,
  str,
  strings,
  uid,
  versions,
  type RecordData,
} from "./records.ts";

export type CouncilState = "Em discussão" | "Encerrada";
export type CouncilOrigin = "coordenacao" | "direcao";

export interface CouncilContribution {
  id: string;
  text: string;
  author: string;
  at: string;
  version: number;
  /** Versão anterior da mesma contribuição (nova versão pelo autor). */
  previous?: CouncilContribution | null;
}
export interface Council {
  id: string;
  /** Jornada do acompanhamento (o caso é o acompanhamento Singular dela). */
  pid: string;
  /** Versão do acompanhamento referenciada pelo recorte. */
  singularVersion: number;
  /** Campos compartilháveis disponibilizados (referências, não cópias). */
  excerpt: string[];
  purpose: string;
  /** Coordenador responsável pela discussão (quem abriu). */
  responsible: string;
  state: CouncilState;
  version: number;
  at: string;
  contributions: CouncilContribution[];
  synthesis?: string;
  referrals?: string[];
  closedAt?: string;
  closedBy?: string;
  history: RecordData[];
}

/**
 * Campos que podem compor o recorte: os mesmos que o acompanhamento já
 * compartilha com o professor (P-03), com os rótulos da C-11.
 */
export const EXCERPT_FIELDS = [
  { key: "focus", label: "Objetivo do suporte (foco)" },
  { key: "level", label: "Intensidade do suporte" },
  { key: "specialist", label: "Professor especialista" },
  { key: "plan", label: "Estratégias para a aula" },
  { key: "responsible", label: "Responsável pelo suporte" },
  { key: "review", label: "Próxima revisão" },
] as const;
/** Registros internos da Coordenação (C1): fora do recorte por padrão (CF-05). */
export const PROTECTED_FIELDS = [
  "barrier",
  "note",
  "jointDecision",
  "familyCommunication",
];
export const excerptLabel = (key: string) =>
  EXCERPT_FIELDS.find((f) => f.key === key)?.label || key;
export const excerptKeyOf = (label: string) =>
  EXCERPT_FIELDS.find((f) => f.label === label.trim())?.key;

/** Mensagens das validações (texto único para a tela e os testes). */
export const MSG = {
  noSingular:
    "Não há acompanhamento Singular nesta Jornada. O Conselho discute só casos com acompanhamento registrado.",
  direction:
    "A Direção acompanha o Conselho Pedagógico Singular; abrir, contribuir e encerrar cabem à Coordenação.",
  purpose: "Informe a finalidade da discussão.",
  excerpt:
    "Escolha ao menos um item do recorte pedagógico a disponibilizar.",
  protectedField:
    "O recorte não inclui registros internos da Coordenação (C1) nem informações restritas (C2).",
  closed:
    "A discussão está encerrada e não recebe contribuições.",
  text: "Escreva a contribuição.",
  notAuthor: "Só o autor altera a própria contribuição, por nova versão.",
  notResponsible:
    "Só o coordenador responsável pela discussão registra a síntese e encerra.",
  synthesis: "Registre a síntese objetiva para encerrar a discussão.",
  alreadyClosed: "A discussão já está encerrada.",
  notFound: "Discussão do Conselho não encontrada.",
};

const stored = (s: PortalState) => list(obj(s.coordination).singularCouncils);
/** Discussões do Conselho de uma Jornada, da mais recente para a mais antiga. */
export function councilsOf(s: PortalState, pid: string): Council[] {
  return stored(s)
    .map((c) => c as unknown as Council)
    .filter((c) => c.pid === pid)
    .sort((a, b) => str(b.at).localeCompare(str(a.at)));
}
export const councilById = (s: PortalState, id: string) =>
  stored(s).find((c) => str(c.id) === id) as unknown as Council | undefined;

function save(s: PortalState, c: Council): PortalState {
  const others = stored(s).filter((x) => str(x.id) !== c.id);
  return {
    ...s,
    coordination: {
      ...obj(s.coordination),
      singularCouncils: [...others, c as unknown as RecordData],
    },
  };
}
function denyDirection(origin: CouncilOrigin) {
  if (origin === "direcao") throw Error(MSG.direction);
}

/**
 * Recorte visível aos participantes: só os campos disponibilizados, lidos da
 * versão referenciada do acompanhamento. Nunca devolve C1 nem C2, mesmo que
 * o acompanhamento os tenha; não dá acesso a outras telas nem registros.
 */
export function councilExcerpt(s: PortalState, c: Council) {
  const sg = s.professor.singular[c.pid];
  const ref =
    versions(sg).find((v) => Number(v.version || 1) === c.singularVersion) ||
    obj(sg);
  return c.excerpt
    .filter((k) => EXCERPT_FIELDS.some((f) => f.key === k))
    .map((k) => ({
      key: k,
      label: excerptLabel(k),
      value: Array.isArray(ref[k])
        ? strings(ref[k]).filter(Boolean).join("; ")
        : str(ref[k]),
    }));
}

/* ESC-79 · Disponibilizar o caso e abrir a discussão. */
export function openCouncil(
  s: PortalState,
  pid: string,
  v: { purpose: string; excerpt: string[] | string },
  author: string,
  origin: CouncilOrigin = "coordenacao",
): PortalState {
  denyDirection(origin);
  const sg: Singular | undefined = s.professor.singular[pid];
  if (!sg) throw Error(MSG.noSingular);
  const purpose = v.purpose?.trim();
  if (!purpose) throw Error(MSG.purpose);
  const raw = Array.isArray(v.excerpt)
    ? v.excerpt
    : String(v.excerpt || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
  const keys = raw.map((x) => excerptKeyOf(x) || x.trim()).filter(Boolean);
  if (keys.some((k) => !EXCERPT_FIELDS.some((f) => f.key === k)))
    throw Error(MSG.protectedField);
  if (!keys.length) throw Error(MSG.excerpt);
  const at = stamp();
  return save(s, {
    id: uid(),
    pid,
    singularVersion: Number(sg.version || 1),
    excerpt: [...new Set(keys)],
    purpose,
    responsible: author,
    state: "Em discussão",
    version: 1,
    at,
    contributions: [],
    history: [{ action: "Discussão aberta", at, author }],
  });
}

/* ESC-80 · Registrar contribuição (cada uma é uma entrada própria). */
export function contributeCouncil(
  s: PortalState,
  id: string,
  text: string,
  author: string,
  origin: CouncilOrigin = "coordenacao",
): PortalState {
  denyDirection(origin);
  const c = councilById(s, id);
  if (!c) throw Error(MSG.notFound);
  if (c.state !== "Em discussão") throw Error(MSG.closed);
  if (!text?.trim()) throw Error(MSG.text);
  const at = stamp();
  return save(s, {
    ...c,
    version: c.version + 1,
    contributions: [
      ...c.contributions,
      { id: uid(), text: text.trim(), author, at, version: 1, previous: null },
    ],
    history: [...c.history, { action: "Contribuição registrada", at, author }],
  });
}

/* ESC-80 · Nova versão da contribuição, pelo autor, em andamento. */
export function reviseContribution(
  s: PortalState,
  id: string,
  old: CouncilContribution,
  text: string,
  author: string,
  origin: CouncilOrigin = "coordenacao",
): PortalState {
  denyDirection(origin);
  const c = councilById(s, id);
  if (!c) throw Error(MSG.notFound);
  if (c.state !== "Em discussão") throw Error(MSG.closed);
  const cur = c.contributions.find((x) => x.id === old.id);
  assertVersion(cur, old);
  if (!cur || cur.author !== author) throw Error(MSG.notAuthor);
  if (!text?.trim()) throw Error(MSG.text);
  const at = stamp();
  return save(s, {
    ...c,
    version: c.version + 1,
    contributions: c.contributions.map((x) =>
      x.id === cur.id
        ? {
            ...cur,
            text: text.trim(),
            at,
            version: cur.version + 1,
            previous: cur,
          }
        : x,
    ),
    history: [
      ...c.history,
      { action: "Contribuição: nova versão", at, author },
    ],
  });
}

/* ESC-81 · Síntese, encaminhamentos e encerramento (A-02). */
export function closeCouncil(
  s: PortalState,
  c: Council,
  v: { synthesis: string; referrals?: string },
  author: string,
  origin: CouncilOrigin = "coordenacao",
): PortalState {
  denyDirection(origin);
  assertVersion(councilById(s, c.id), c);
  if (c.state === "Encerrada") throw Error(MSG.alreadyClosed);
  if (author !== c.responsible) throw Error(MSG.notResponsible);
  const synthesis = v.synthesis?.trim();
  if (!synthesis) throw Error(MSG.synthesis);
  const at = stamp();
  return save(s, {
    ...c,
    state: "Encerrada",
    version: c.version + 1,
    synthesis,
    referrals: String(v.referrals || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean),
    closedAt: at,
    closedBy: author,
    history: [...c.history, { action: "Discussão encerrada", at, author }],
  });
}

/** Versões de uma contribuição, da vigente para a primeira. */
export const contributionVersions = (x: CouncilContribution) =>
  versions(x) as unknown as CouncilContribution[];
