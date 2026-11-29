/**
 * Referência congelada dos gravadores do histórico em `95e2d34` (Etapa A
 * concluída), usada só pelo teste de equivalência do B2.1.
 *
 * - `legacyCreateSupport`, `legacyDecide` e `legacyReply`: cópia literal de
 *   `src/domain/support.ts` em `95e2d34`, só com os nomes trocados.
 * - `legacyD02`, `legacyC08`, `legacyC11`: cópia literal da parte que grava o
 *   pedido nos `onSave` de `direction-sensitive.tsx` (D-02),
 *   `levelings-view.tsx` (C-08) e `singular-view.tsx` (C-11) em `95e2d34`,
 *   com `stamp()` e `uid()` recebidos como parâmetros para o teste ser
 *   determinístico.
 * Não é usada pelo Portal.
 */
import type {
  LogEntry,
  PortalState,
  Support,
} from "../../src/domain/models.ts";
import {
  actions,
  closed,
  orientationKey,
  priorities,
  publicLog,
  teacherPriorities,
  type DecisionInput,
  type NewSupport,
} from "../../src/domain/support.ts";

export function legacyCreateSupport(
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
      {
        text: input.context,
        at,
        author: "Prof(a) Marina Alves",
        kind: "request",
      },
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
export function legacyDecide(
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
  }
  const next = { ...previous };
  const changes: string[] = [];
  if (!input.internal) {
    Object.assign(next, {
      state: actions[input.action],
      responsible: input.owner,
      coordPriority: input.priority,
      deadline: closing ? "" : input.deadline,
      nextActor: ["Orientar o professor", "Solicitar complemento"].includes(
        input.action,
      )
        ? "Aguardando professor"
        : "Ação da coordenação",
    });
    changes.push(
      `Situação: ${previous.state} → ${next.state}`,
      `Responsável: ${previous.responsible || "Sem responsável"} → ${next.responsible}`,
      `Prioridade da coordenação: ${previous.coordPriority || "A definir"} → ${next.coordPriority}`,
      `Prazo: ${previous.deadline || "Sem prazo"} → ${next.deadline || "Sem prazo"}`,
    );
  }
  next.log = [
    ...previous.log,
    {
      text: input.text.trim(),
      at,
      author,
      kind:
        !input.internal && input.action === "Orientar o professor"
          ? "orientation"
          : "decision",
      internal: input.internal,
      changes,
      ...(origin ? { origin } : {}),
    },
    ...(!input.internal && input.justification?.trim()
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
      : []),
  ];
  return {
    ...state,
    supports: state.supports.map((r) => (r.id === id ? next : r)),
  };
}
export function legacyReply(
  state: PortalState,
  id: string,
  text: string,
  outcome: string,
  at: string,
): PortalState {
  const r = state.supports.find((r) => r.id === id);
  if (!r || closed(r))
    throw new Error("Este pedido está encerrado. Consulte o histórico.");
  if (
    !text.trim() ||
    (publicLog(r).some((l) => l.kind === "orientation") && !outcome)
  )
    throw new Error("Preencha o retorno e informe como a orientação ajudou.");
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
        text: outcome || "Complemento",
        members: r.members,
        at,
        author: "Prof(a) Marina Alves",
      },
    ],
    supports: state.supports.map((s) =>
      s.id === id
        ? {
            ...s,
            state: "Em acompanhamento",
            nextActor: "Ação da coordenação",
            log: [
              ...s.log,
              {
                text: (outcome || "Complemento") + " · " + text.trim(),
                outcome,
                at,
                author: "Prof(a) Marina Alves",
                kind: "teacher-return",
              },
            ],
          }
        : s,
    ),
  };
}

/** D-02 · `onSave` em `95e2d34`, depois de `saveRecord` (que não altera `supports`). */
export function legacyD02(
  next: PortalState,
  supportId: string,
  text: string,
  at: string,
  author: string,
): PortalState {
  return {
    ...next,
    supports: next.supports.map((x) =>
      x.id === supportId
        ? {
            ...x,
            log: [
              ...x.log,
              {
                text,
                at,
                author,
                kind: "orientation",
                origin: "direcao",
              },
            ],
          }
        : x,
    ),
  };
}
/** C-08 · `ReadingSupportForm.onSave` em `95e2d34`. */
export function legacyC08(
  s: PortalState,
  pid: string,
  v: { text: string; deadline: string },
  at: string,
  author: string,
  direction: boolean,
  newId: string,
): PortalState {
  const current = s.supports.find(
    (r) =>
      r.person === pid &&
      r.kind === "Leitura pedagógica" &&
      !["Concluído", "Cancelado"].includes(r.state),
  );
  const id = current?.id || newId;
  const r = {
    ...current,
    id,
    person: pid,
    members: [pid],
    kind: "Leitura pedagógica",
    context:
      current?.context ||
      "Acompanhamento da leitura individual pela coordenação.",
    strategies: current?.strategies || [],
    priority: current?.priority || "Preciso de orientação",
    state: "Em acompanhamento",
    responsible: "Coordenação Pedagógica",
    deadline: v.deadline,
    nextActor: "Aguardando professor",
    log: [
      ...(current?.log || []),
      {
        text: v.text,
        at,
        author,
        kind: "orientation",
        origin: direction ? ("direcao" as const) : ("coordenacao" as const),
      },
    ],
  };
  return {
    ...s,
    supports: [...s.supports.filter((x) => x.id !== id), r],
  };
}
/** C-11 · parte do `SingularForm.onSave` em `95e2d34` que grava o pedido vinculado. */
export function legacyC11(
  s: PortalState,
  personId: string,
  oldSupportId: string | undefined,
  v: { focus: string; plan: string; review: string; owner: string },
  at: string,
  author: string,
  direction: boolean,
  newId: string,
): { supports: PortalState["supports"]; supportId: string } {
  let supports = [...s.supports];
  let supportId = oldSupportId;
  const existing = supports.find(
    (r) => r.id === supportId && !["Concluído", "Cancelado"].includes(r.state),
  );
  supportId = existing?.id || newId;
  const r = {
    ...existing,
    id: supportId,
    person: personId,
    members: [personId],
    kind: "Acompanhamento Singular",
    context: v.focus,
    strategies: existing?.strategies || [],
    priority: existing?.priority || "Preciso de orientação",
    state: existing?.state || "Em acompanhamento",
    deadline: v.review,
    responsible: v.owner,
    nextActor: "Ação da coordenação",
    log: [
      ...(existing?.log || []),
      {
        text: v.plan,
        kind: "orientation",
        origin: direction ? ("direcao" as const) : ("coordenacao" as const),
        author,
        responsible: v.owner,
        at,
      },
    ] as LogEntry[],
  };
  supports = [...supports.filter((x) => x.id !== supportId), r];
  return { supports, supportId };
}
