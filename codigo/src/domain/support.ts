import type { Actor, LogEntry, PortalState, Support } from "./models.ts";
import { uid } from "./records.ts";

export const teacherPriorities = [
  "Preciso de orientação",
  "Precisa ser visto em breve",
  "É urgente",
] as const;
export const priorities = ["A definir", "Regular", "Alta", "Urgente"] as const;
export const actions = {
  "Orientar o professor": "Orientação disponível",
  "Solicitar complemento": "Precisa de complemento",
  "Manter em acompanhamento": "Em acompanhamento",
  "Encerrar pedido": "Concluído",
  "Cancelar pedido": "Cancelado",
  "Reabrir pedido": "Reaberto",
} as const;
export type Decision = keyof typeof actions;
export const closed = (s: Support) =>
  ["Concluído", "Cancelado"].includes(s.state);
export const actor = (s: Support): Actor =>
  closed(s)
    ? "Encerrados"
    : s.nextActor === "Aguardando professor" ||
        (!s.nextActor &&
          ["Orientação disponível", "Precisa de complemento"].includes(s.state))
      ? "Aguardando professor"
      : "Ação da coordenação";
export const publicLog = (s: Support) => s.log.filter((l) => !l.internal);
/**
 * Conferência de concorrência do histórico do pedido (B2.1): mesma mensagem
 * da C-03. A gravação é recusada quando o histórico mudou depois da leitura
 * exibida na tela; nada é sobrescrito nem duplicado.
 */
export const STALE_LOG =
  "O pedido mudou. Confira o histórico antes de registrar.";
export function assertLogLength(
  current: Support | undefined,
  expectedLogLength: number,
) {
  if ((current?.log.length ?? 0) !== expectedLogLength)
    throw new Error(STALE_LOG);
}
/**
 * Entrada nova do histórico com identificador único (B2.1). Só para entradas
 * novas: os registros antigos continuam sem `id` (nada é atribuído
 * retroativamente). O `id` vai ao fim, sem mudar os demais campos.
 */
export const withId = (entry: LogEntry): LogEntry => ({
  ...entry,
  id: uid(),
});
/**
 * Registro de orientação ao professor (B2.1): ponto único usado pelos quatro
 * gravadores (C-03 por `decide`, D-02, C-08 e C-11).
 *
 * Nesta etapa a função centraliza só a GRAVAÇÃO: conferência do histórico,
 * identificador da entrada nova, acréscimo ao fim do histórico e posição do
 * pedido na lista. Os efeitos próprios de cada tela sobre o pedido (situação,
 * próximo ator, responsável, prazo, prioridade, criação) chegam prontos em
 * `support`, exatamente como cada tela já os definia. A harmonização desses
 * efeitos pertence a blocos posteriores e não é feita aqui.
 */
export interface OrientationRecord {
  /** Pedido como está agora no estado lido para gravar (ausente se ainda não existe). */
  current: Support | undefined;
  /** Tamanho do histórico que a tela exibia ao preparar o registro (0 para pedido novo). */
  expectedLogLength: number;
  /** Pedido com os efeitos da tela, com o histórico anterior e ainda sem a orientação. */
  support: Support;
  /** Entrada da orientação, sem identificador (é atribuído aqui); a origem (A6.2) vem da tela. */
  entry: LogEntry;
  /** Entradas do mesmo ato gravadas logo após a orientação (justificativa restrita da C-03). */
  trailing?: LogEntry[];
  /** "keep": o pedido mantém a posição na lista; "last": vai para o fim (C-08 e C-11, como antes). */
  position: "keep" | "last";
  /**
   * Finalidade escolhida na tela (B2.3, DV-01/DV-02). Ausente: chamadas
   * anteriores ao B2.3 (efeitos da tela inalterados, sem finalidade gravada).
   */
  purpose?: Purpose;
}
/** Finalidade da orientação (B2.3): "reply" requer resposta; "info" informativa. */
export type Purpose = "reply" | "info";
/** DI-04 · DV-07: orientação que requer resposta não é registrada em pedido encerrado. */
export const CLOSED_REPLY =
  "Este pedido está encerrado. Uma orientação que requer resposta não é registrada em pedido encerrado: reabra o pedido na C-03 ou solicite uma providência à Coordenação, que gera novo encaminhamento institucional.";
/**
 * Regra comum de finalidade dos quatro gravadores (B2.3, matriz B1):
 * - requer resposta, pedido aberto: "Orientação disponível", próximo ator o professor;
 * - informativa: situação e próximo ator do pedido inalterados (pedido novo:
 *   "Em acompanhamento", com a Coordenação, sem pendência do professor);
 * - requer resposta em pedido encerrado: recusada (DI-04).
 * Os demais efeitos da tela (responsável, prazo, prioridade) não mudam.
 */
export function purposeEffects(
  current: Support | undefined,
  support: Support,
  purpose: Purpose,
): Support {
  if (current && closed(current)) {
    if (purpose === "reply") throw new Error(CLOSED_REPLY);
    return { ...support, state: current.state, nextActor: current.nextActor };
  }
  if (purpose === "reply")
    return {
      ...support,
      state: "Orientação disponível",
      nextActor: "Aguardando professor",
    };
  return current
    ? { ...support, state: current.state, nextActor: current.nextActor }
    : { ...support, state: "Em acompanhamento", nextActor: "Ação da coordenação" };
}
/** Campos da finalidade na entrada (DEC-01: destinatário explícito, nunca inferido da origem). */
export const purposeFields = (purpose: Purpose): Partial<LogEntry> =>
  purpose === "reply"
    ? { expectsReply: true, replyTo: "coordenacao" }
    : { expectsReply: false };
export function registerOrientation(
  state: PortalState,
  r: OrientationRecord,
): PortalState {
  assertLogLength(r.current, r.expectedLogLength);
  const support = r.purpose
    ? purposeEffects(r.current, r.support, r.purpose)
    : r.support;
  const entry = r.purpose ? { ...r.entry, ...purposeFields(r.purpose) } : r.entry;
  const next: Support = {
    ...support,
    log: [
      ...support.log,
      withId({ ...entry, kind: "orientation" }),
      ...(r.trailing || []).map(withId),
    ],
  };
  if (r.position === "keep" && !state.supports.some((x) => x.id === next.id))
    throw new Error("Pedido não encontrado.");
  return {
    ...state,
    supports:
      r.position === "keep"
        ? state.supports.map((x) => (x.id === next.id ? next : x))
        : [...state.supports.filter((x) => x.id !== next.id), next],
  };
}
/**
 * Origem de uma orientação (A6.2): só a registrada explicitamente na entrada.
 * Registros antigos sem `origin` ficam sem origem; nunca se infere pelo autor,
 * pelo cargo, pelo texto, pela titularidade ou pela tela.
 */
export const originName = (l?: LogEntry) =>
  l?.origin === "direcao"
    ? "Direção"
    : l?.origin === "coordenacao"
      ? "Coordenação"
      : "";
export function novelty(state: PortalState, request: Support): string {
  const seen = (
    state.coordination as { seen?: Record<string, string> } | undefined
  )?.seen;
  const last = publicLog(request).at(-1);
  if (!last || seen?.[request.id] === last.at) return "";
  return last.kind === "teacher-return"
    ? "Novo retorno"
    : request.log.length === 1 && !last.internal
      ? "Novo pedido"
      : "";
}
export function markCoordSeen(state: PortalState, id: string): PortalState {
  const request = state.supports.find((r) => r.id === id);
  const latest = request && publicLog(request).at(-1)?.at;
  const coordination = (state.coordination || {}) as Record<string, unknown> & {
    seen?: Record<string, string>;
  };
  if (!latest || coordination.seen?.[id] === latest) return state;
  return {
    ...state,
    coordination: {
      ...coordination,
      seen: { ...coordination.seen, [id]: latest },
    },
  };
}
export const orientationKey = (s: Support) =>
  publicLog(s)
    .filter((l) => l.kind === "orientation")
    .map((l) => l.at + "|" + l.text)
    .join("||");
export const unread = (state: PortalState, s: Support) =>
  !!orientationKey(s) && state.professor.read[s.id] !== orientationKey(s);
/**
 * Gravadores de orientação das telas (B2.1). Cada um reproduz exatamente o
 * efeito que a tela já produzia em `95e2d34` e grava pelo ponto único
 * `registerOrientation`. A C-03 grava por `decide()`.
 */
/** D-02 · "Orientação compartilhável": só o histórico recebe a orientação. */
export function orientFromDirection(
  state: PortalState,
  supportId: string,
  input: {
    text: string;
    at: string;
    author: string;
    purpose?: Purpose;
    /** GOV-06: opção e assinatura exibida (autoria interna em `author`). */
    identifyDirector?: "Sim" | "Não";
    signature?: string;
  },
  expectedLogLength: number,
): PortalState {
  const current = state.supports.find((x) => x.id === supportId);
  if (!current) throw new Error("Pedido não encontrado.");
  return registerOrientation(state, {
    purpose: input.purpose,
    current,
    expectedLogLength,
    support: current,
    entry: {
      text: input.text,
      at: input.at,
      author: input.author,
      kind: "orientation",
      origin: "direcao",
      ...(input.signature
        ? {
            identifyDirector: input.identifyDirector,
            signature: input.signature,
          }
        : {}),
    },
    position: "keep",
  });
}
const OPEN = (r: Support) => !["Concluído", "Cancelado"].includes(r.state);
/** Pedido "Leitura pedagógica" aberto da Jornada (C-08). */
export const openReading = (supports: Support[], person: string) =>
  supports.find(
    (r) => r.person === person && r.kind === "Leitura pedagógica" && OPEN(r),
  );
/** C-08 · "Orientar continuidade": cria ou atualiza o pedido "Leitura pedagógica". */
export function orientReading(
  state: PortalState,
  person: string,
  input: {
    text: string;
    deadline: string;
    at: string;
    author: string;
    origin: NonNullable<LogEntry["origin"]>;
    newId: string;
    purpose?: Purpose;
  },
  expectedLogLength: number,
): PortalState {
  const current = openReading(state.supports, person);
  const id = current?.id || input.newId;
  return registerOrientation(state, {
    purpose: input.purpose,
    current,
    expectedLogLength,
    support: {
      ...current,
      id,
      person,
      members: [person],
      kind: "Leitura pedagógica",
      context:
        current?.context ||
        "Acompanhamento da leitura individual pela coordenação.",
      strategies: current?.strategies || [],
      priority: current?.priority || "Preciso de orientação",
      state: "Em acompanhamento",
      responsible: "Coordenação Pedagógica",
      deadline: input.deadline,
      nextActor: "Aguardando professor",
      log: [...(current?.log || [])],
    },
    entry: {
      text: input.text,
      at: input.at,
      author: input.author,
      kind: "orientation",
      // Origem explícita pelo contexto de atuação (A6.2).
      origin: input.origin,
    },
    position: "last",
  });
}
/** Pedido vinculado aberto do acompanhamento Singular (C-11). */
export const openLinked = (supports: Support[], supportId?: string) =>
  supports.find((r) => r.id === supportId && OPEN(r));
/**
 * C-11 · plano do Singular enviado como orientação no pedido vinculado
 * "Acompanhamento Singular" (só quando o acompanhamento fica ativo).
 */
export function orientSingular(
  state: PortalState,
  person: string,
  input: {
    supportId?: string;
    focus: string;
    plan: string;
    review: string;
    owner: string;
    at: string;
    author: string;
    origin: NonNullable<LogEntry["origin"]>;
    newId: string;
    purpose?: Purpose;
  },
  expectedLogLength: number,
): { state: PortalState; supportId: string } {
  const existing = openLinked(state.supports, input.supportId);
  const supportId = existing?.id || input.newId;
  return {
    supportId,
    state: registerOrientation(state, {
      purpose: input.purpose,
      current: existing,
      expectedLogLength,
      support: {
        ...existing,
        id: supportId,
        person,
        members: [person],
        kind: "Acompanhamento Singular",
        context: input.focus,
        strategies: existing?.strategies || [],
        priority: existing?.priority || "Preciso de orientação",
        state: existing?.state || "Em acompanhamento",
        deadline: input.review,
        responsible: input.owner,
        nextActor: "Ação da coordenação",
        log: [...(existing?.log || [])],
      },
      entry: {
        text: input.plan,
        kind: "orientation",
        // Origem explícita pelo contexto de atuação (A6.2).
        origin: input.origin,
        author: input.author,
        responsible: input.owner,
        at: input.at,
      },
      position: "last",
    }),
  };
}
export interface NewSupport {
  person: string;
  kind: string;
  context: string;
  strategies: string[];
  priority: string;
}
export function createSupport(
  state: PortalState,
  input: NewSupport,
  id: string,
  at: string,
): PortalState {
  if (
    !input.kind.trim() ||
    !input.context.trim() ||
    !input.strategies.length ||
    !teacherPriorities.includes(
      input.priority as (typeof teacherPriorities)[number],
    )
  )
    throw new Error(
      "Informe o assunto, a observação, as estratégias e a prioridade.",
    );
  if (
    state.supports.some(
      (r) =>
        r.person === input.person &&
        r.kind.toLocaleLowerCase("pt-BR").trim() ===
          input.kind.toLocaleLowerCase("pt-BR").trim() &&
        !closed(r),
    )
  )
    throw new Error(
      "Já existe um pedido aberto sobre este assunto. Complemente o acompanhamento existente.",
    );
  const request: Support = {
    ...input,
    id,
    scope: "Este aluno",
    members: [input.person],
    teacherPriority: input.priority,
    state: "Aguardando orientação",
    deadline: "",
    nextActor: "Ação da coordenação",
    log: [
      withId({
        text: input.context,
        at,
        author: "Prof(a) Marina Alves",
        kind: "request",
      }),
    ],
  };
  return {
    ...state,
    supports: [...state.supports, request],
    events: [
      ...state.events,
      {
        id: "evento-" + id,
        title: "Pedido de apoio registrado",
        text: input.kind,
        members: [input.person],
        at,
        author: "Prof(a) Marina Alves",
      },
    ],
  };
}
/**
 * Registro de decisão da Coordenação (C-03).
 * - `text` é o conteúdo COMPARTILHÁVEL com o professor (orientação, pedido de
 *   complemento ou informação da decisão). Vai para o log público (P-06/P-12).
 * - `justification` é a JUSTIFICATIVA INSTITUCIONAL da decisão: memória do caso,
 *   restrita à Coordenação. Só existe vinculada a uma decisão (ação, responsável,
 *   prazo), nunca como nota livre. Fica em entrada própria `kind:
 *   "decision-record"`, `internal: true`, fora de `publicLog`.
 * - `internal: true` sem ação é o formato ANTIGO ("Nota interna"). Continua
 *   aceito só por compatibilidade de dados/integrações; a interface não o cria.
 */
export interface DecisionInput {
  action: Decision;
  internal: boolean;
  justification?: string;
  text: string;
  owner: string;
  priority: string;
  deadline: string;
  expectedLogLength: number;
  /** Finalidade da orientação (B2.3), só na ação "Orientar o professor". */
  purpose?: Purpose;
  /**
   * Motivo da reabertura (B2.5, DI-04 B, VIS-04; DB25-02). Obrigatório em toda
   * reabertura nova: ausente, vazio ou só com espaços, a reabertura é recusada.
   */
  reason?: string;
  /**
   * B2.5.1 · DB25-01: na ação "Solicitar complemento", a C-03 registra que a
   * solicitação exige devolutiva própria (`expectsReply`, `replyTo`).
   * Ausente: chamadas anteriores (equivalência do B2.1), efeito anterior.
   */
  requestReply?: boolean;
  /**
   * B2.6.1 · DB26-01: avaliação explícita de cada solicitação anterior sem
   * resposta, na ação "Reabrir pedido" (`reopenCandidates`). Sem pré-seleção:
   * cada candidata exige um resultado escolhido.
   */
  pertinence?: PertinenceItem[];
}
/** B2.6.1 · DB26-01 · resultado da avaliação de pertinência na reabertura. */
export type PertinenceResult = "mantida" | "sem-efeito";
export interface PertinenceItem {
  /** Identificador real da orientação ou do pedido de complemento. */
  ref: string;
  result: PertinenceResult;
}
export const PERTINENCE_RESULTS: readonly PertinenceResult[] = [
  "mantida",
  "sem-efeito",
];
export const PERTINENCE_REQUIRED =
  "Indique, para cada solicitação anterior, se ela foi mantida ou ficou sem efeito.";
export const PERTINENCE_INVALID =
  "A avaliação das solicitações anteriores não corresponde ao histórico atual. Confira o pedido antes de registrar.";
/** Avaliações de pertinência gravadas na entrada (só reaberturas B2.6.1). */
export const pertinenceOf = (l: LogEntry): PertinenceItem[] =>
  l.kind === "decision" && !l.internal && Array.isArray(l.pertinence)
    ? (l.pertinence as PertinenceItem[])
    : [];
/**
 * Reabertura mais recente que avaliou a solicitação, com o resultado. Só o
 * registro explícito conta: nada é inferido por data, texto ou ordem.
 */
export function pertinenceDecision(s: Support, l: LogEntry) {
  if (!l.id) return undefined;
  for (let i = s.log.length - 1; i >= 0; i--) {
    const item = pertinenceOf(s.log[i]).find((p) => p.ref === l.id);
    if (item) return { entry: s.log[i], result: item.result };
  }
  return undefined;
}
/** DB26-01-d: "Sem efeito" é definitivo para a solicitação. */
export const withdrawn = (s: Support, l: LogEntry) =>
  !!l.id &&
  s.log.some((e) =>
    pertinenceOf(e).some((p) => p.ref === l.id && p.result === "sem-efeito"),
  );
/** DI-04 B · VIS-04: reabertura exige motivo identificável. */
export const REOPEN_REASON = "Informe o motivo da reabertura.";
export function decide(
  state: PortalState,
  id: string,
  input: DecisionInput,
  at: string,
  author = "Coordenação",
  origin?: LogEntry["origin"],
): PortalState {
  const previous = state.supports.find((r) => r.id === id);
  if (!previous) throw new Error("Pedido não encontrado.");
  if (previous.log.length !== input.expectedLogLength)
    throw new Error("O pedido mudou. Confira o histórico antes de registrar.");
  if (!input.text.trim())
    throw new Error("Escreva o registro antes de continuar.");
  const closing = ["Encerrar pedido", "Cancelar pedido"].includes(input.action);
  if (!input.internal) {
    if (
      !Object.hasOwn(actions, input.action) ||
      !input.owner.trim() ||
      !priorities
        .slice(1)
        .includes(input.priority as "Regular" | "Alta" | "Urgente") ||
      (!closing && !/^\d{4}-\d{2}-\d{2}$/.test(input.deadline))
    )
      throw new Error("Informe a ação, o responsável, a prioridade e o prazo.");
    if (closed(previous) !== (input.action === "Reabrir pedido"))
      throw new Error("A ação não corresponde à situação atual do pedido.");
    // DB25-02: motivo obrigatório no domínio, qualquer que seja a tela.
    if (input.action === "Reabrir pedido" && !input.reason?.trim())
      throw new Error(REOPEN_REASON);
  }
  // B2.6.1 · DB26-01-f: avaliação de pertinência obrigatória no domínio.
  const reopening = !input.internal && input.action === "Reabrir pedido";
  const pertinence = reopening
    ? checkPertinence(previous, input.pertinence)
    : [];
  const next = { ...previous };
  const changes: string[] = [];
  if (!input.internal) {
    Object.assign(next, {
      state: actions[input.action],
      responsible: input.owner,
      coordPriority: input.priority,
      deadline: closing ? "" : input.deadline,
      // DB26-01-c: na reabertura, o próximo ator segue as solicitações mantidas.
      nextActor:
        ["Orientar o professor", "Solicitar complemento"].includes(
          input.action,
        ) || pertinence.some((p) => p.result === "mantida")
          ? "Aguardando professor"
          : "Ação da coordenação",
    });
    // Finalidade (B2.3): a situação e o próximo ator seguem a regra comum.
    if (input.action === "Orientar o professor" && input.purpose)
      Object.assign(next, purposeEffects(previous, next, input.purpose));
    changes.push(
      `Situação: ${previous.state} → ${next.state}`,
      `Responsável: ${previous.responsible || "Sem responsável"} → ${next.responsible}`,
      `Prioridade da coordenação: ${previous.coordPriority || "A definir"} → ${next.coordPriority}`,
      `Prazo: ${previous.deadline || "Sem prazo"} → ${next.deadline || "Sem prazo"}`,
    );
  }
  const orienting = !input.internal && input.action === "Orientar o professor";
  const entry = {
    text: input.text.trim(),
    at,
    author,
    kind: orienting ? "orientation" : "decision",
    internal: input.internal,
    changes,
    ...(origin ? { origin } : {}),
    // B2.5.1 · DB25-01: solicitação de complemento com devolutiva própria.
    ...(!input.internal &&
    input.action === COMPLEMENT &&
    input.requestReply
      ? {
          decision: COMPLEMENT,
          expectsReply: true,
          replyTo: "coordenacao" as const,
        }
      : {}),
    // B2.5: o motivo integra a própria entrada da decisão de reabertura.
    ...(!input.internal &&
    input.action === "Reabrir pedido" &&
    input.reason?.trim()
      ? { reason: input.reason.trim() }
      : {}),
    // B2.6.1 · DB26-01-a: pertinência na própria entrada da reabertura.
    ...(pertinence.length
      ? { pertinence: pertinence.map(({ ref, result }) => ({ ref, result })) }
      : {}),
  };
  const trailing =
    !input.internal && input.justification?.trim()
      ? [
          {
            text: input.justification.trim(),
            at,
            author,
            kind: "decision-record",
            internal: true,
            decision: input.action,
            changes,
            ...(origin ? { origin } : {}),
          },
        ]
      : [];
  // Orientação ao professor: ponto único de gravação (B2.1), com os mesmos efeitos.
  if (orienting)
    return registerOrientation(state, {
      current: previous,
      expectedLogLength: input.expectedLogLength,
      support: { ...next, log: previous.log },
      entry,
      trailing,
      position: "keep",
      purpose: input.purpose,
    });
  next.log = [...previous.log, withId(entry), ...trailing.map(withId)];
  return {
    ...state,
    supports: state.supports.map((r) => (r.id === id ? next : r)),
  };
}
/**
 * B2.4 · Retorno vinculado (inReplyTo). A orientação aguarda resposta quando
 * requer resposta, tem identificador real, o pedido está aberto e nenhum
 * retorno registrado aponta para ela. Nada é inferido por data, texto ou
 * proximidade: só o vínculo gravado conta.
 */
export const linkedReturn = (s: Support, l: LogEntry) =>
  l.id
    ? s.log.find(
        (x) =>
          x.kind === "teacher-return" && !x.internal && x.inReplyTo === l.id,
      )
    : undefined;
/**
 * B2.5.1 · DB25-01: pedido de complemento com devolutiva própria. Continua
 * `kind: "decision"` (não é orientação); as solicitações novas da C-03 gravam
 * `decision: "Solicitar complemento"`, `expectsReply` e `replyTo`. As antigas,
 * sem finalidade, seguem o fluxo anterior.
 */
export const COMPLEMENT = "Solicitar complemento";
export const isComplementRequest = (l: LogEntry) =>
  l.kind === "decision" && l.decision === COMPLEMENT;
export const awaitingReply = (s: Support, l: LogEntry) =>
  (l.kind === "orientation" || isComplementRequest(l)) &&
  !l.internal &&
  l.expectsReply === true &&
  !!l.id &&
  !closed(s) &&
  !linkedReturn(s, l) &&
  // B2.6.1 · DB26-01: solicitação declarada sem efeito não exige devolutiva.
  !withdrawn(s, l);
/**
 * B2.6.1 · DB26-01 · solicitações anteriores que a reabertura deve avaliar:
 * as que voltariam a aguardar devolutiva com o pedido aberto (orientações e
 * pedidos de complemento com finalidade, identificador real, públicos, sem
 * retorno vinculado e ainda não declarados sem efeito), na ordem do histórico.
 */
export const reopenCandidates = (s: Support) =>
  s.log.filter((l) => awaitingReply({ ...s, state: "Reaberto" }, l));
/**
 * Validação da avaliação (DB26-01-f): cada candidata uma vez, com resultado
 * reconhecido; nenhuma referência fora das candidatas. Sem candidatas, nada é
 * exigido nem gravado (DB26-01: sem etapa desnecessária).
 */
function checkPertinence(
  s: Support,
  given: PertinenceItem[] | undefined,
): PertinenceItem[] {
  const candidates = reopenCandidates(s).map((l) => l.id as string);
  const items = Array.isArray(given) ? given : [];
  if (!candidates.length) {
    if (items.length) throw new Error(PERTINENCE_INVALID);
    return [];
  }
  const refs = items.map((p) => p?.ref);
  if (
    items.some(
      (p) =>
        !p ||
        typeof p.ref !== "string" ||
        !candidates.includes(p.ref) ||
        (!!p.result && !PERTINENCE_RESULTS.includes(p.result)),
    ) ||
    new Set(refs).size !== refs.length
  )
    throw new Error(PERTINENCE_INVALID);
  // Sem escolha (nenhuma pré-seleção é presumida): avaliação incompleta.
  if (
    !candidates.every((c) => items.some((p) => p.ref === c && !!p.result))
  )
    throw new Error(PERTINENCE_REQUIRED);
  // Ordem do histórico, independente da ordem recebida.
  return candidates.map((c) => items.find((p) => p.ref === c)!);
}
/** DB26-03: atualização espontânea só sem solicitação aguardando devolutiva. */
export const SPONTANEOUS_UPDATE =
  "Há solicitação aguardando sua resposta. Responda a ela antes de enviar uma atualização sobre o pedido.";
/** Orientação escolhida que já não aguarda resposta (respondida, alterada ou inexistente). */
export const REPLY_TARGET =
  "Esta orientação não aguarda mais resposta. Confira o histórico antes de registrar.";
/**
 * Retorno do professor ao pedido.
 *
 * B2.4: com `inReplyTo`, o retorno responde a UMA orientação (DEC-02): grava o
 * identificador real dela e o destinatário registrado nela (`replyTo`, DEC-01).
 * Sem `inReplyTo`, é um retorno ao pedido sem vínculo (chamadas anteriores ao
 * B2.4 e atualizações espontâneas), como antes.
 *
 * Próximo passo: se ainda restam orientações aguardando resposta, o pedido
 * fica com o professor e mantém a situação; sem pendências, segue para a
 * Coordenação ("Em acompanhamento"), como antes. O pedido nunca é encerrado
 * pelo retorno.
 */
export function reply(
  state: PortalState,
  id: string,
  text: string,
  outcome: string,
  at: string,
  /** Tamanho do histórico exibido ao professor (B2.1); sem ele, sem conferência. */
  expectedLogLength?: number,
  /** Identificador da orientação respondida (B2.4). */
  inReplyTo?: string,
  /**
   * B2.6.1 · DB26-03-a: atualização espontânea registrada explicitamente no
   * modo "Atualização sobre o pedido" da P-06. Nunca com `inReplyTo`, nunca
   * com solicitação aguardando devolutiva; a pergunta sobre a orientação não
   * é exigida (DB26-03-b).
   */
  returnKind?: "atualizacao",
): PortalState {
  const r = state.supports.find((r) => r.id === id);
  if (!r || closed(r))
    throw new Error("Este pedido está encerrado. Consulte o histórico.");
  if (expectedLogLength !== undefined) assertLogLength(r, expectedLogLength);
  const target = inReplyTo
    ? publicLog(r).find(
        (l) =>
          (l.kind === "orientation" || isComplementRequest(l)) &&
          l.id === inReplyTo,
      )
    : undefined;
  if (inReplyTo && (!target || !awaitingReply(r, target)))
    throw new Error(REPLY_TARGET);
  const update = returnKind === "atualizacao";
  if (
    returnKind !== undefined &&
    (!update ||
      inReplyTo ||
      r.log.some((l) => awaitingReply(r, l)) ||
      actor(r) === "Aguardando professor")
  )
    throw new Error(SPONTANEOUS_UPDATE);
  // DB25-01: o envio de complemento não pergunta como a orientação ajudou.
  const complement = !!target && isComplementRequest(target);
  if (complement && !text.trim())
    throw new Error("Escreva o complemento solicitado.");
  if (update && !text.trim())
    throw new Error("Escreva a atualização sobre o pedido.");
  if (
    !text.trim() ||
    (!complement &&
      !update &&
      (target
        ? target.kind === "orientation"
        : publicLog(r).some((l) => l.kind === "orientation")) &&
      !outcome)
  )
    throw new Error("Preencha o retorno e informe como a orientação ajudou.");
  if (complement) outcome = "";
  // Prefixo: a avaliação informada; sem ela, o tipo do registro.
  const label = outcome || (update ? "Atualização" : "Complemento");
  const entry = withId({
    text: label + " · " + text.trim(),
    outcome,
    at,
    author: "Prof(a) Marina Alves",
    kind: "teacher-return",
    ...(target
      ? {
          inReplyTo: target.id,
          ...(target.replyTo ? { replyTo: target.replyTo } : {}),
        }
      : {}),
    ...(update ? { returnKind: "atualizacao" as const } : {}),
  });
  const log = [...r.log, entry];
  const left = log.filter((l) => awaitingReply({ ...r, log }, l));
  const remaining = left.length;
  // Situação do pedido com pendências restantes (DB25-01): complemento ainda
  // pendente, "Precisa de complemento"; complemento atendido e só orientações
  // pendentes, "Orientação disponível"; nos demais casos, como no B2.4.
  const pendingState = left.some(isComplementRequest)
    ? { state: "Precisa de complemento" }
    : complement
      ? { state: "Orientação disponível" }
      : {};
  return {
    ...state,
    professor: {
      ...state.professor,
      read: { ...state.professor.read, [id]: orientationKey(r) },
    },
    events: [
      ...state.events,
      {
        id: "retorno-" + id + "-" + at,
        title: "Retorno à Coordenação",
        text: label,
        members: r.members,
        at,
        author: "Prof(a) Marina Alves",
      },
    ],
    supports: state.supports.map((s) =>
      s.id === id
        ? {
            ...s,
            ...(remaining
              ? { ...pendingState, nextActor: "Aguardando professor" as const }
              : {
                  state: "Em acompanhamento",
                  nextActor: "Ação da coordenação" as const,
                }),
            log: [...s.log, entry],
          }
        : s,
    ),
  };
}
export function markRead(state: PortalState, id: string): PortalState {
  const s = state.supports.find((r) => r.id === id);
  return !s
    ? state
    : {
        ...state,
        professor: {
          ...state.professor,
          read: { ...state.professor.read, [id]: orientationKey(s) },
        },
      };
}
