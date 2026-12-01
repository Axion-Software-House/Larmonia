export interface Person {
  id: string;
  name: string;
  instrument: string;
  nucleus: string;
  age: number;
  teacher?: string;
  other?: boolean;
  /**
   * Identificador da pessoa que liga Jornadas da mesma pessoa. Na integração
   * real vem do Emusys; na demonstração, só existe onde foi declarado.
   * Pessoas nunca são conciliadas pelo nome.
   */
  personRef?: string;
}
export interface Occurrence {
  id: string;
  date: string;
  time: string;
  end?: string;
  kind: string;
  name: string;
  members: string[];
  state: string;
  room?: string;
  group?: string;
  substitute?: boolean;
  [key: string]: unknown;
}
export interface LogEntry {
  /**
   * Identificador da entrada (B2.1). Só as entradas novas recebem; as antigas
   * continuam sem `id` e não recebem identificador retroativo.
   */
  id?: string;
  text: string;
  at: string;
  author: string;
  kind?: string;
  internal?: boolean;
  changes?: string[];
  outcome?: string;
  /** Origem institucional explícita da entrada (A6.2). Ausente nos registros antigos: não se infere. */
  origin?: "direcao" | "coordenacao";
  /**
   * Finalidade da orientação (B2.3, VIS-03): `true` requer resposta, `false`
   * informativa. Ausente nos registros antigos: nada é presumido.
   */
  expectsReply?: boolean;
  /** Destinatário operacional da resposta (B2.3, DEC-01), gravado explicitamente. */
  replyTo?: "coordenacao";
  /**
   * Orientação respondida por este retorno do professor (B2.4): o `id` real
   * da orientação. Só nos retornos novos vinculados; os retornos antigos e as
   * atualizações espontâneas não têm vínculo, que nunca é inferido.
   */
  inReplyTo?: string;
  /**
   * Motivo da reabertura (B2.5, DI-04 B), na entrada `decision` da ação
   * "Reabrir pedido". Ausente nas reaberturas antigas: nada é criado depois.
   */
  reason?: string;
  /**
   * B2.6.1 · DB26-01-a: avaliação explícita das solicitações anteriores sem
   * resposta, só na entrada "Reabrir pedido" quando havia candidatas.
   * `ref` é o `id` real da orientação ou do pedido de complemento; `result`,
   * "mantida" ou "sem-efeito". Ausente nas reaberturas anteriores: nada é
   * inferido nem migrado. Só identificadores e resultados (sem texto livre).
   */
  pertinence?: { ref: string; result: "mantida" | "sem-efeito" }[];
  /**
   * B2.6.1 · DB26-03-a: natureza explícita do retorno do professor, só nos
   * retornos novos registrados no modo "Atualização sobre o pedido" da P-06.
   * Nunca coexiste com `inReplyTo`. Ausente: retorno sem identificação
   * suficiente (rótulo neutro); nada é inferido pela ausência de vínculo.
   */
  returnKind?: "atualizacao";
  /**
   * VC-06 · CT-06/CT-07/CT-18: entrada da condução da demanda na fila
   * compartilhada (`kind: "assignment"`, sempre restrita). Ausente nos
   * registros anteriores: nada é inferido.
   */
  assignment?: AssignmentAct;
  /** Responsável anterior (nome da conta); "" quando a demanda estava na fila. */
  previousHolder?: string;
  /** Novo responsável (nome da conta); "" quando a demanda voltou à fila. */
  newHolder?: string;
  /** Justificativa da transferência, devolução ou reatribuição (CT-07). */
  justification?: string;
  /**
   * GOV-06 (VC-15) · só nas respostas novas da Direção: a opção "Identificar
   * a diretora responsável" e a assinatura exibida ("Direção Larmonia" ou o
   * nome). `author` continua sendo a autoria interna. Ausente nas entradas
   * anteriores: nada é presumido.
   */
  identifyDirector?: "Sim" | "Não";
  signature?: string;
  [key: string]: unknown;
}
/** VC-06 · atos da condução da demanda (CT-06, CT-07, CT-18). */
export type AssignmentAct =
  | "assumir"
  | "transferir"
  | "devolver"
  | "reatribuir"
  | "perda-de-atribuicao";
/** VC-06 · responsável principal pela demanda, vinculado à conta (EN-07). */
export interface SupportHolder {
  /** Identificador da conta da Coordenação. */
  id: string;
  /** Nome de exibição da conta no momento do registro. */
  name: string;
}
export interface Support {
  id: string;
  person: string;
  members: string[];
  kind: string;
  scope?: string;
  group?: string;
  context: string;
  strategies: string[];
  priority: string;
  teacherPriority?: string;
  coordPriority?: string;
  responsible?: string;
  deadline?: string;
  nextActor?: string;
  state: string;
  log: LogEntry[];
  related?: string;
  /**
   * VC-06 · CT-06/CT-07 (D3): responsável principal pela demanda na fila
   * compartilhada. Ausente: disponível na fila. Distinto de `responsible`
   * ("Responsável pelo próximo passo" da decisão da C-03), que continua como
   * estava e é o que o professor vê.
   */
  holder?: SupportHolder;
  /**
   * VC-06 · CT-18 (P-R4): devolvida por perda de atribuição sem outro
   * coordenador vigente no núcleo; visível à Direção até ser assumida ou
   * reatribuída.
   */
  pendingAssignment?: boolean;
  [key: string]: unknown;
}
/**
 * Encaminhamento institucional Direção → Coordenação (DI-02, B2.2).
 * Nasce de uma decisão da D-02 que solicita providência à Coordenação. A
 * situação NÃO é gravada: é calculada pelos eventos (`forwardingStatus`).
 * Só guarda a providência compartilhável; a fundamentação da Direção fica
 * restrita à decisão (`institutional["decision:<pedido>"]`).
 */
export type ForwardingEventType =
  | "envio"
  | "atualizacao"
  | "ajuste"
  | "recebimento"
  | "providencia"
  | "conclusao"
  | "devolucao"
  | "reenvio";
export interface ForwardingEvent {
  id: string;
  type: ForwardingEventType;
  at: string;
  author: string;
  origin: "direcao" | "coordenacao";
  text?: string;
  /** Dados da decisão vigentes a partir deste evento (envio, atualização, ajuste). */
  decisionVersion?: number;
  request?: string;
  responsible?: string;
  due?: string;
}
export interface Forwarding {
  id: string;
  supportId: string;
  person: string;
  decisionKey: string;
  decisionVersion: number;
  request: string;
  responsible: string;
  due: string;
  origin: "direcao";
  events: ForwardingEvent[];
}
export interface Lesson {
  id: string;
  occurrence: string;
  date: string;
  author: string;
  version: number;
  work: string;
  evidence: string;
  next: string;
  support?: string;
  members: {
    id: string;
    presence: string;
    note: string;
    /** CT-09: "Atendimento Singular" quando havia acompanhamento ativo. */
    nature?: string;
    /** Nível de suporte registrado na C-11 no momento da aula. */
    supportLevel?: string;
  }[];
  [key: string]: unknown;
}
export interface Moment {
  version: number;
  date: string;
  author: string;
  values: string[];
  confirmed?: boolean;
  [key: string]: unknown;
}
export interface Singular {
  level?: string;
  specialist?: string;
  jointDecision?: string;
  familyCommunication?: string;
  active: boolean;
  responsible: string;
  review: string;
  plan: string[];
  focus: string;
  supportId?: string;
  /**
   * B2.7 · origem institucional explícita da decisão desta versão (Governança
   * v1.1, §14 e DI-09), pelo contexto de atuação na C-11. Ausente nas versões
   * anteriores ao B2.7: nada é inferido do nome do autor.
   */
  origin?: "coordenacao" | "direcao";
  [key: string]: unknown;
}
export interface PortalState {
  schema: 1;
  person: string;
  occurrence: string;
  supports: Support[];
  lessons: Lesson[];
  moments: Record<string, Moment>;
  maps: Record<string, { contents?: unknown; [key: string]: unknown }>;
  events: {
    id: string;
    title: string;
    text: string;
    members: string[];
    at: string;
    author: string;
    [key: string]: unknown;
  }[];
  notices: { title: string; text: string; [key: string]: unknown }[];
  /** Encaminhamentos institucionais (B2.2). Opcional: sessões antigas não têm. */
  forwardings?: Forwarding[];
  availability: Record<string, string>;
  professor: {
    date: string;
    group: string | null;
    read: Record<string, string>;
    singular: Record<string, Singular>;
    reports: Record<
      string,
      { state: string; version: number; [key: string]: unknown }
    >;
    guidance: Record<
      string,
      {
        title?: string;
        text?: string;
        version?: number;
        author?: string;
        date?: string;
        [key: string]: unknown;
      }
    >;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}
export type Profile =
  | "professor"
  | "coordenacao"
  | "direcao"
  | "atendimento"
  | "tecnico"
  | "formacao"
  | "ministrante"
  | "compartilhado";
export type Actor =
  | "Ação da coordenação"
  | "Aguardando professor"
  | "Encerrados";
export interface Attention {
  id: string;
  title: string;
  note: string;
  screen: string;
  person?: string;
  occurrence?: string;
  support?: string;
  pending: boolean;
}
