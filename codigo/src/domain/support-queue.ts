/**
 * VC-06 · Fila compartilhada de demandas (C-02, C-03).
 * Contratos: CT-06 (assumir), CT-07 (transferir, devolver à fila, reatribuir
 * pela Direção) e CT-18 (devolução por perda de atribuição do núcleo).
 * Decisões: D3 e P-R4 (E1 v1.6); permissões: E5 v1.6 ("Fila de demandas do
 * núcleo", "Transferir ou devolver demanda").
 *
 * Estados da demanda na fila (CT-06 item 6; CT-07 item 6):
 *   Disponível na fila → Em condução (um único responsável, vinculado à conta)
 *   → transferir (novo responsável) ou devolver (disponível na fila).
 *   Perda de atribuição sem outro coordenador vigente no núcleo → Pendente de
 *   atribuição institucional, visível à Direção.
 *
 * O responsável principal (`holder`) é distinto de `responsible` ("Responsável
 * pelo próximo passo" da decisão da C-03), que continua como estava. As
 * entradas do histórico são restritas (`internal`): só Coordenação do núcleo
 * e Direção consultam (CT-07 item 7); nunca vão às telas P (`publicLog`).
 *
 * Protótipo: a conta em uso e as atribuições de núcleo vêm de dados
 * fictícios (`src/data/coordination-accounts.ts`); versão esperada = tamanho
 * do histórico exibido. No servidor (F2) entram sessão, atribuição vigente
 * registrada, chave de operação e data/hora do servidor.
 */
import type {
  AssignmentAct,
  LogEntry,
  PortalState,
  Support,
} from "./models.ts";
import { closed, STALE_LOG, withId } from "./support.ts";

/** Conta da Coordenação com os núcleos de formação vigentes (atribuição registrada). */
export interface CoordinationAccount {
  id: string;
  name: string;
  nuclei: readonly string[];
}
export interface QueueContext {
  accounts: readonly CoordinationAccount[];
  /** Núcleo de formação da Jornada da demanda ("" quando desconhecido: nega). */
  nucleusOf: (s: Support) => string;
}
export type QueueErrorCode = "E-PERM" | "E-VAL" | "E-VER";
/** Erro da fila com o código do contrato (E-PERM, E-VAL, E-VER). */
export class QueueError extends Error {
  code: QueueErrorCode;
  constructor(code: QueueErrorCode, message: string) {
    super(message);
    this.name = "QueueError";
    this.code = code;
  }
}

export const QUEUE_AVAILABLE = "Disponível na fila";
export const QUEUE_HELD = "Em condução";
export const QUEUE_PENDING = "Pendente de atribuição institucional";
export type QueueStatus =
  | typeof QUEUE_AVAILABLE
  | typeof QUEUE_HELD
  | typeof QUEUE_PENDING;

export const NO_NUCLEUS =
  "Sua conta não tem atribuição vigente no núcleo desta demanda.";
export const NOT_HOLDER =
  "Só o responsável atual transfere ou devolve esta demanda. A Direção reatribui.";
export const DIRECTION_ONLY = "Só a Direção reatribui a demanda.";
export const TARGET_NO_NUCLEUS =
  "A conta de destino não tem atribuição vigente no núcleo desta demanda.";
export const TARGET_REQUIRED = "Escolha a conta de destino.";
export const TARGET_SAME = "A demanda já está com esta conta.";
export const JUSTIFICATION_REQUIRED = "Informe a justificativa.";
export const CLOSED_DEMAND =
  "Este pedido está encerrado. Consulte o histórico.";
export const NOT_FOUND = "Pedido não encontrado.";
/** CT-06 item 12: o perdedor da concorrência vê o responsável atual. */
export const takenBy = (name: string) =>
  `Esta demanda já está em condução por ${name}. Confira o responsável atual.`;

export const queueStatus = (s: Support): QueueStatus =>
  s.holder ? QUEUE_HELD : s.pendingAssignment ? QUEUE_PENDING : QUEUE_AVAILABLE;
/** Rótulo com o responsável identificado (C-02 e C-03). */
export const queueStatusLabel = (s: Support) =>
  s.holder ? `${QUEUE_HELD} · ${s.holder.name}` : queueStatus(s);

export const hasNucleus = (
  a: CoordinationAccount | undefined,
  nucleus: string,
) => !!a && !!nucleus && a.nuclei.includes(nucleus);
/** Contas com o núcleo da demanda (destinos possíveis de transferência). */
export const eligibleAccounts = (ctx: QueueContext, s: Support) =>
  ctx.accounts.filter((a) => hasNucleus(a, ctx.nucleusOf(s)));
const accountOf = (ctx: QueueContext, id: string) =>
  ctx.accounts.find((a) => a.id === id);

function find(state: PortalState, id: string) {
  const s = state.supports.find((x) => x.id === id);
  if (!s) throw new QueueError("E-VAL", NOT_FOUND);
  return s;
}
/** Versão esperada (B2.1): o histórico exibido não pode ter mudado. */
function assertVersion(s: Support, expectedLogLength: number) {
  if (s.log.length !== expectedLogLength)
    throw new QueueError(
      "E-VER",
      s.holder ? takenBy(s.holder.name) : STALE_LOG,
    );
}
function assertOpen(s: Support) {
  if (closed(s)) throw new QueueError("E-VAL", CLOSED_DEMAND);
}
const justified = (text: string | undefined) => {
  const t = (text || "").trim();
  if (!t) throw new QueueError("E-VAL", JUSTIFICATION_REQUIRED);
  return t;
};
/** Destino: conta escolhida, com o núcleo da demanda e diferente da atual. */
function target(ctx: QueueContext, s: Support, to: string) {
  if (!to) throw new QueueError("E-VAL", TARGET_REQUIRED);
  const dest = accountOf(ctx, to);
  if (!hasNucleus(dest, ctx.nucleusOf(s)))
    throw new QueueError("E-PERM", TARGET_NO_NUCLEUS);
  if (s.holder?.id === dest!.id) throw new QueueError("E-VAL", TARGET_SAME);
  return dest!;
}

const QUEUE = QUEUE_AVAILABLE;
const TEXT: Record<AssignmentAct, (from: string, to: string) => string> = {
  assumir: (_f, to) => `Demanda assumida por ${to}.`,
  transferir: (from, to) => `Demanda transferida de ${from} para ${to}.`,
  devolver: (from) => `Demanda devolvida à fila por ${from}.`,
  reatribuir: (from, to) =>
    `Demanda reatribuída pela Direção: ${from || QUEUE} → ${to}.`,
  "perda-de-atribuicao": (from) =>
    `Demanda devolvida à fila por encerramento da atribuição de ${from}.`,
};

/** Grava o ato no histórico (autoria, data, anterior, novo, justificativa). */
function record(
  state: PortalState,
  s: Support,
  act: AssignmentAct,
  next: Pick<Support, "holder" | "pendingAssignment">,
  meta: {
    at: string;
    author: string;
    /** Origem registrada (A6.2); ausente no efeito do CT-18, sem tela. */
    origin?: LogEntry["origin"];
    justification?: string;
  },
): PortalState {
  const from = s.holder?.name || "";
  const to = next.holder?.name || "";
  const after = to || (next.pendingAssignment ? QUEUE_PENDING : QUEUE);
  const entry: LogEntry = withId({
    text: TEXT[act](from, to),
    at: meta.at,
    author: meta.author,
    kind: "assignment",
    internal: true,
    ...(meta.origin ? { origin: meta.origin } : {}),
    assignment: act,
    previousHolder: from,
    newHolder: to,
    ...(next.pendingAssignment ? { pendingAssignment: true } : {}),
    ...(meta.justification ? { justification: meta.justification } : {}),
    changes: [`Responsável pela demanda: ${from || queueStatus(s)} → ${after}`],
  });
  return {
    ...state,
    supports: state.supports.map((x) => {
      if (x.id !== s.id) return x;
      const { holder: _h, pendingAssignment: _p, ...rest } = x;
      return {
        ...rest,
        ...(next.holder ? { holder: next.holder } : {}),
        ...(next.pendingAssignment ? { pendingAssignment: true } : {}),
        log: [...x.log, entry],
      };
    }),
  };
}

/**
 * CT-06 · assumir demanda disponível na fila (ou pendente de atribuição
 * institucional, E5: "assume quando passar a ter o núcleo"). Concorrência:
 * o primeiro grava; o segundo recebe E-VER com o responsável atual.
 */
export function assumeSupport(
  state: PortalState,
  id: string,
  input: { account: string; expectedLogLength: number; at: string },
  ctx: QueueContext,
): PortalState {
  const s = find(state, id);
  const me = accountOf(ctx, input.account);
  if (!hasNucleus(me, ctx.nucleusOf(s)))
    throw new QueueError("E-PERM", NO_NUCLEUS);
  if (s.holder) throw new QueueError("E-VER", takenBy(s.holder.name));
  assertVersion(s, input.expectedLogLength);
  assertOpen(s);
  return record(
    state,
    s,
    "assumir",
    { holder: { id: me!.id, name: me!.name } },
    { at: input.at, author: me!.name, origin: "coordenacao" },
  );
}

/** Responsável atual com o núcleo vigente: único que transfere ou devolve. */
function asHolder(ctx: QueueContext, s: Support, account: string) {
  const me = accountOf(ctx, account);
  if (!s.holder || !me || s.holder.id !== me.id)
    throw new QueueError("E-PERM", NOT_HOLDER);
  if (!hasNucleus(me, ctx.nucleusOf(s)))
    throw new QueueError("E-PERM", NO_NUCLEUS);
  return me;
}

/** CT-07 · transferir: só o responsável atual, com justificativa, a conta do mesmo núcleo. */
export function transferSupport(
  state: PortalState,
  id: string,
  input: {
    account: string;
    to: string;
    justification: string;
    expectedLogLength: number;
    at: string;
  },
  ctx: QueueContext,
): PortalState {
  const s = find(state, id);
  const me = asHolder(ctx, s, input.account);
  assertVersion(s, input.expectedLogLength);
  assertOpen(s);
  const justification = justified(input.justification);
  const dest = target(ctx, s, input.to);
  return record(
    state,
    s,
    "transferir",
    { holder: { id: dest.id, name: dest.name } },
    { at: input.at, author: me.name, origin: "coordenacao", justification },
  );
}

/** CT-07 · devolver à fila: só o responsável atual, com justificativa. */
export function returnToQueue(
  state: PortalState,
  id: string,
  input: {
    account: string;
    justification: string;
    expectedLogLength: number;
    at: string;
  },
  ctx: QueueContext,
): PortalState {
  const s = find(state, id);
  const me = asHolder(ctx, s, input.account);
  assertVersion(s, input.expectedLogLength);
  assertOpen(s);
  const justification = justified(input.justification);
  return record(
    state,
    s,
    "devolver",
    {},
    { at: input.at, author: me.name, origin: "coordenacao", justification },
  );
}

/** CT-07 · reatribuir: a Direção, com justificativa, a conta com o núcleo. */
export function reassignSupport(
  state: PortalState,
  id: string,
  input: {
    profile: "direcao" | "coordenacao";
    author: string;
    to: string;
    justification: string;
    expectedLogLength: number;
    at: string;
  },
  ctx: QueueContext,
): PortalState {
  const s = find(state, id);
  if (input.profile !== "direcao")
    throw new QueueError("E-PERM", DIRECTION_ONLY);
  assertVersion(s, input.expectedLogLength);
  assertOpen(s);
  const justification = justified(input.justification);
  const dest = target(ctx, s, input.to);
  return record(
    state,
    s,
    "reatribuir",
    { holder: { id: dest.id, name: dest.name } },
    { at: input.at, author: input.author, origin: "direcao", justification },
  );
}

/**
 * CT-18 · efeito do encerramento da atribuição do núcleo (sem tela): as
 * demandas abertas da conta naquele núcleo voltam à fila; sem outro
 * coordenador vigente no núcleo, ficam pendentes de atribuição institucional.
 * Demandas encerradas permanecem como estão. `ctx.accounts` já reflete o
 * encerramento.
 */
export function releaseOnAssignmentEnd(
  state: PortalState,
  input: { account: string; nucleus: string; at: string; author: string },
  ctx: QueueContext,
): PortalState {
  const others = ctx.accounts.some(
    (a) => a.id !== input.account && hasNucleus(a, input.nucleus),
  );
  return state.supports
    .filter(
      (s) =>
        s.holder?.id === input.account &&
        !closed(s) &&
        ctx.nucleusOf(s) === input.nucleus,
    )
    .reduce(
      (st, s) =>
        record(
          st,
          s,
          "perda-de-atribuicao",
          others ? {} : { pendingAssignment: true },
          {
            at: input.at,
            author: input.author,
            justification: "Encerramento da atribuição",
          },
        ),
      state,
    );
}

/** Rótulo do ato no histórico da C-03. */
export const ASSIGNMENT_LABEL: Record<AssignmentAct, string> = {
  assumir: "Demanda assumida",
  transferir: "Demanda transferida",
  devolver: "Demanda devolvida à fila",
  reatribuir: "Demanda reatribuída pela Direção",
  "perda-de-atribuicao": "Devolução por encerramento da atribuição",
};
