/**
 * Encaminhamento institucional Direção → Coordenação (DI-02; B2.2).
 *
 * Regras aprovadas (DEC-03, alternativa A; Governança v1.1, DI-02):
 * - estados, só estes: Enviado → Recebido → Em andamento → Concluído, e a
 *   alternativa Devolvido à Direção;
 * - a situação é CALCULADA pelos eventos; não há campo de situação gravado;
 * - a confirmação de recebimento é obrigatória e explícita, feita pela
 *   Coordenação. Abrir a C-03 não confirma (`coordination.seen` continua só
 *   como marcador de leitura e não é lido aqui);
 * - providência, conclusão e devolução só depois da confirmação;
 * - a Direção não confirma nem executa o próprio encaminhamento: envia,
 *   atualiza, reenvia e encerra o que foi devolvido;
 * - o tempo não muda a situação (prazo vencido é só indicação);
 * - só a providência compartilhável é guardada; a fundamentação da Direção
 *   fica restrita à decisão da D-02 e nunca é copiada para cá;
 * - encerrar o pedido não encerra o encaminhamento (DI-04, procedimento C).
 */
import type {
  Forwarding,
  ForwardingEvent,
  ForwardingEventType,
  PortalState,
} from "./models.ts";
import { uid } from "./records.ts";

export const FORWARDING_STATES = [
  "Enviado",
  "Recebido",
  "Em andamento",
  "Concluído",
  "Devolvido à Direção",
] as const;
export type ForwardingStatus = (typeof FORWARDING_STATES)[number];
type Origin = ForwardingEvent["origin"];

const STATUS_BY_EVENT: Partial<Record<ForwardingEventType, ForwardingStatus>> =
  {
    envio: "Enviado",
    atualizacao: "Enviado",
    reenvio: "Enviado",
    recebimento: "Recebido",
    providencia: "Em andamento",
    conclusao: "Concluído",
    devolucao: "Devolvido à Direção",
  };

/** Situação calculada pelo último evento que muda a situação. */
export function forwardingStatus(f: Forwarding): ForwardingStatus {
  for (let i = f.events.length - 1; i >= 0; i--) {
    const s = STATUS_BY_EVENT[f.events[i].type];
    if (s) return s;
  }
  return "Enviado";
}
/** Dados vigentes: os do último evento que os registrou, ou os do envio. */
export function forwardingCurrent(f: Forwarding) {
  const last = <
    K extends "request" | "responsible" | "due" | "decisionVersion",
  >(
    k: K,
  ) => {
    for (let i = f.events.length - 1; i >= 0; i--)
      if (f.events[i][k] !== undefined) return f.events[i][k];
    return f[k];
  };
  return {
    request: last("request") as string,
    responsible: last("responsible") as string,
    due: last("due") as string,
    decisionVersion: Number(last("decisionVersion")),
  };
}
/** Evento mais recente do tipo informado (por exemplo, quem confirmou). */
export const lastEvent = (f: Forwarding, type: ForwardingEventType) =>
  f.events.findLast((e) => e.type === type);
export const isOpen = (f: Forwarding) => forwardingStatus(f) !== "Concluído";
/** Pendente com a Coordenação (C-01): enviado, recebido ou em andamento. */
export const pendingWithCoordination = (f: Forwarding) =>
  ["Enviado", "Recebido", "Em andamento"].includes(forwardingStatus(f));

export const forwardings = (state: PortalState): Forwarding[] =>
  Array.isArray(state.forwardings) ? state.forwardings : [];
export const forwardingsOf = (state: PortalState, supportId: string) =>
  forwardings(state).filter((f) => f.supportId === supportId);
/** Encaminhamento ainda não concluído do pedido (no máximo um). */
export const openForwardingOf = (state: PortalState, supportId: string) =>
  forwardingsOf(state, supportId).findLast(isOpen);

export const STALE_FORWARDING =
  "O encaminhamento mudou. Confira o histórico antes de registrar.";

/**
 * Validação de forma na leitura da sessão (`decode`). Lista ausente é aceita
 * (sessão anterior ao B2.2); forma incompatível é recusada sem alterar os
 * dados originais.
 */
export function validForwardings(value: unknown): boolean {
  if (value === undefined) return true;
  return (
    Array.isArray(value) &&
    value.every(
      (f) =>
        !!f &&
        typeof f === "object" &&
        typeof f.id === "string" &&
        typeof f.supportId === "string" &&
        typeof f.person === "string" &&
        typeof f.request === "string" &&
        Array.isArray(f.events) &&
        f.events.length > 0 &&
        f.events.every(
          (e: unknown) =>
            !!e &&
            typeof e === "object" &&
            typeof (e as ForwardingEvent).type === "string" &&
            typeof (e as ForwardingEvent).at === "string",
        ),
    )
  );
}

export interface DecisionData {
  supportId: string;
  person: string;
  decisionKey: string;
  decisionVersion: number;
  /** "Providência solicitada à Coordenação" (texto compartilhável). */
  request: string;
  responsible: string;
  due: string;
  at: string;
  author: string;
}
const event = (
  type: ForwardingEventType,
  at: string,
  author: string,
  origin: Origin,
  extra: Partial<ForwardingEvent> = {},
): ForwardingEvent => ({ id: uid(), type, at, author, origin, ...extra });
const replace = (state: PortalState, next: Forwarding): PortalState => ({
  ...state,
  forwardings: forwardings(state).map((f) => (f.id === next.id ? next : f)),
});

/**
 * Efeito de uma decisão da D-02 (versão já gravada por `saveRecord`):
 * - sem providência: nenhum encaminhamento criado nem alterado;
 * - com providência e sem encaminhamento aberto: cria um, "Enviado";
 * - com encaminhamento aberto e providência alterada: evento "atualizacao",
 *   volta a "Enviado" e exige nova confirmação;
 * - com encaminhamento aberto e só responsável ou prazo alterados (com a
 *   providência repetida ou em branco): evento "ajuste", sem mudar a situação;
 * - providência em branco com encaminhamento aberto: a providência vigente
 *   continua (o campo não vem preenchido na D-02, para não recriar
 *   encaminhamentos por engano);
 * - nada alterado: nenhum evento.
 * Decisões antigas nunca são convertidas: só a gravação nova chama aqui.
 */
export function applyDecision(
  state: PortalState,
  d: DecisionData,
): PortalState {
  const request = d.request.trim();
  const open = openForwardingOf(state, d.supportId);
  // Sem providência e sem encaminhamento aberto: nada a encaminhar.
  if (!request && !open) return state;
  const data = {
    decisionVersion: d.decisionVersion,
    request,
    responsible: d.responsible.trim(),
    due: d.due,
  };
  if (!open)
    return {
      ...state,
      forwardings: [
        ...forwardings(state),
        {
          id: uid(),
          supportId: d.supportId,
          person: d.person,
          decisionKey: d.decisionKey,
          ...data,
          origin: "direcao",
          events: [event("envio", d.at, d.author, "direcao", data)],
        },
      ],
    };
  const cur = forwardingCurrent(open);
  // Providência em branco numa nova versão: a providência vigente continua.
  const type: ForwardingEventType | "" =
    request && cur.request !== request
      ? "atualizacao"
      : cur.responsible !== data.responsible || cur.due !== data.due
        ? "ajuste"
        : "";
  if (!type) return state;
  const changed =
    type === "atualizacao"
      ? data
      : {
          decisionVersion: d.decisionVersion,
          responsible: data.responsible,
          due: data.due,
        };
  return replace(state, {
    ...open,
    events: [...open.events, event(type, d.at, d.author, "direcao", changed)],
  });
}

export interface ForwardingAct {
  at: string;
  author: string;
  /** Contexto de atuação de quem registra (`useActingAuthor().direction`). */
  origin: Origin;
  text?: string;
  /** Quantidade de eventos exibida na tela (conferência de concorrência). */
  expectedEvents: number;
}
const RULES: Record<
  | "recebimento"
  | "providencia"
  | "conclusao"
  | "devolucao"
  | "reenvio"
  | "encerramento",
  {
    from: ForwardingStatus[];
    by: Origin;
    text: string;
    type: ForwardingEventType;
  }
> = {
  recebimento: {
    from: ["Enviado"],
    by: "coordenacao",
    text: "",
    type: "recebimento",
  },
  providencia: {
    from: ["Recebido", "Em andamento"],
    by: "coordenacao",
    text: "Descreva a providência registrada.",
    type: "providencia",
  },
  conclusao: {
    from: ["Recebido", "Em andamento"],
    by: "coordenacao",
    text: "Registre a conclusão da providência.",
    type: "conclusao",
  },
  devolucao: {
    from: ["Recebido", "Em andamento"],
    by: "coordenacao",
    text: "Informe o motivo da devolução à Direção.",
    type: "devolucao",
  },
  reenvio: {
    from: ["Devolvido à Direção"],
    by: "direcao",
    text: "Registre a orientação do reenvio.",
    type: "reenvio",
  },
  encerramento: {
    from: ["Devolvido à Direção"],
    by: "direcao",
    text: "Registre a justificativa do encerramento.",
    type: "conclusao",
  },
};
export type ForwardingAction = keyof typeof RULES;
/** Ações permitidas pela situação e pelo contexto de atuação (só leitura). */
export function allowedActions(
  f: Forwarding,
  origin: Origin,
): ForwardingAction[] {
  const s = forwardingStatus(f);
  return (Object.keys(RULES) as ForwardingAction[]).filter(
    (a) => RULES[a].by === origin && RULES[a].from.includes(s),
  );
}
/**
 * Registra um ato sobre o encaminhamento, com as regras da DEC-03:
 * confirmação explícita antes de providência, conclusão ou devolução; a
 * Direção não confirma nem executa o próprio encaminhamento; a Coordenação
 * não reenvia nem encerra em nome da Direção.
 */
export function actOnForwarding(
  state: PortalState,
  id: string,
  action: ForwardingAction,
  act: ForwardingAct,
): PortalState {
  const f = forwardings(state).find((x) => x.id === id);
  if (!f) throw new Error("Encaminhamento não encontrado.");
  if (f.events.length !== act.expectedEvents) throw new Error(STALE_FORWARDING);
  const rule = RULES[action];
  if (rule.by !== act.origin)
    throw new Error(
      rule.by === "coordenacao"
        ? "O recebimento e as providências do encaminhamento são registrados pela Coordenação. A Direção acompanha."
        : "Só a Direção reenvia ou encerra um encaminhamento devolvido.",
    );
  const status = forwardingStatus(f);
  if (!rule.from.includes(status))
    throw new Error(
      status === "Enviado"
        ? "Confirme o recebimento antes de registrar providência, conclusão ou devolução."
        : "Esta ação não corresponde à situação atual do encaminhamento (" +
          status +
          ").",
    );
  const text = (act.text || "").trim();
  if (rule.text && !text) throw new Error(rule.text);
  return replace(state, {
    ...f,
    events: [
      ...f.events,
      event(rule.type, act.at, act.author, act.origin, text ? { text } : {}),
    ],
  });
}

/** Nomes dos eventos, para os históricos (C-03, D-02, D-04). */
export const EVENT_LABEL: Record<ForwardingEventType, string> = {
  envio: "Encaminhamento enviado pela Direção",
  atualizacao: "Providência atualizada pela Direção",
  ajuste: "Responsável ou prazo atualizados pela Direção",
  recebimento: "Recebimento confirmado",
  providencia: "Providência registrada",
  conclusao: "Encaminhamento concluído",
  devolucao: "Devolvido à Direção",
  reenvio: "Reenviado pela Direção",
};
export const eventLabel = (e: ForwardingEvent) =>
  e.type === "conclusao" && e.origin === "direcao"
    ? "Encerrado pela Direção após devolução"
    : EVENT_LABEL[e.type] || "Evento do encaminhamento";
