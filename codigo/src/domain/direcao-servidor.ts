/**
 * Direção ligada ao servidor (F2): contratos das respostas de
 * `/api/direcao/*` e conversão para os modelos de apresentação que as telas
 * aprovadas já usam (`Support`, registro de decisão no formato da D-02,
 * `Forwarding`). Só tipos e funções puras: nenhuma regra nova; quem decide é
 * o servidor (src/server/servicos/direcao/).
 */
import type { Forwarding, LogEntry, Support } from "./models.ts";
import type { RecordData } from "./records.ts";
import { itemFilaComoSupport, type ItemFilaServidor, type SupportDaFila } from "./coordenacao-servidor.ts";

// ---------------------------------------------------------------------------
// D-02 · lista de situações
// ---------------------------------------------------------------------------

/** GET /api/direcao/situacoes/ (`ItemSituacao`). */
export interface ItemSituacaoServidor extends ItemFilaServidor {
  decisao: { versao: number; proximaRevisao: string; registradoEm: string } | null;
  situacaoInstitucional: string;
  impedidas: string[];
}

export type SupportDaSituacao = SupportDaFila & {
  decisao: ItemSituacaoServidor["decisao"];
  situacaoInstitucional: string;
  impedidas: string[];
  /** Autoria do pedido (AUD-22) e data de abertura, sem o histórico. */
  aberturaEm: string;
};

export function itemSituacaoComoSupport(i: ItemSituacaoServidor): SupportDaSituacao {
  return {
    ...itemFilaComoSupport(i),
    decisao: i.decisao,
    situacaoInstitucional: i.situacaoInstitucional,
    impedidas: i.impedidas,
    aberturaEm: i.criadoEm,
  };
}

// ---------------------------------------------------------------------------
// D-02 · situação completa
// ---------------------------------------------------------------------------

export interface DecisaoServidor {
  versao: number;
  fundamentacao: string;
  responsavel: string;
  proximaRevisao: string;
  providencia: string | null;
  compartilhamento: string;
  autorNome: string;
  registradoEm: string;
}

export interface ImpedimentoServidor {
  id: string;
  profissionalId: string;
  nome: string;
  motivo: string;
  registradoPorNome: string;
  registradoEm: string;
}

/** GET /api/direcao/situacoes/{pedidoId}/ (`lerSituacaoCompleta`, campos usados). */
export interface SituacaoServidor {
  pedidoId: string;
  jornadaId: string;
  situacaoInstitucional: string;
  situacaoPedido: string;
  historicoEsperado: number;
  versaoDecisao: number;
  decisoes: DecisaoServidor[];
  assunto: string;
  contexto: string;
  estrategias: string[];
  prioridadeCoordenacao: string | null;
  responsavel: string | null;
  prazo: string | null;
  proximoAtor: string | null;
  registro: LogEntry[];
  pessoaNome: string;
  descricao: string;
  nucleoNome: string;
  titular: string | null;
  trocas: number;
  singularAtivo: boolean;
  situacaoId: string | null;
  versaoSituacao: number;
  impedimentos: ImpedimentoServidor[];
  diretoras: { id: string; nome: string }[];
  eu: string;
  podeDecidir: boolean;
  motivoSemDecisao: string;
  encaminhamentosDominio: Forwarding[];
}

export function situacaoComoSupport(s: SituacaoServidor): Support {
  return {
    id: s.pedidoId,
    person: s.jornadaId,
    members: [s.jornadaId],
    kind: s.assunto,
    context: s.contexto,
    strategies: s.estrategias,
    priority: "",
    ...(s.prioridadeCoordenacao ? { coordPriority: s.prioridadeCoordenacao } : {}),
    ...(s.responsavel ? { responsible: s.responsavel } : {}),
    ...(s.prazo ? { deadline: s.prazo } : {}),
    ...(s.proximoAtor ? { nextActor: s.proximoAtor } : {}),
    state: s.situacaoPedido,
    log: s.registro,
  };
}

/** Nomes dos campos da decisão na D-02 (inalterados desde o protótipo). */
export const CAMPOS_DECISAO = {
  fundamentacao: "Decisão e justificativa",
  responsavel: "Responsável pela continuidade",
  proximaRevisao: "Próxima revisão",
  providencia: "Providência solicitada à Coordenação",
  compartilhamento: "Compartilhamento",
} as const;

/** Versão da decisão no formato de registro que a D-02 exibe. */
export function decisaoComoRegistro(d: DecisaoServidor): RecordData {
  return {
    version: d.versao,
    at: d.registradoEm,
    author: d.autorNome,
    [CAMPOS_DECISAO.fundamentacao]: d.fundamentacao,
    [CAMPOS_DECISAO.responsavel]: d.responsavel,
    [CAMPOS_DECISAO.proximaRevisao]: d.proximaRevisao,
    [CAMPOS_DECISAO.providencia]: d.providencia ?? "",
    [CAMPOS_DECISAO.compartilhamento]: d.compartilhamento,
  };
}

// ---------------------------------------------------------------------------
// D-05 · configurações institucionais
// ---------------------------------------------------------------------------

/** Valores das regras no servidor (`ValoresConfiguracao`). */
export interface ValoresConfiguracaoServidor {
  revisaoJornada: string;
  aprovadorRelatorio: string;
  entregaRelatorio: string;
  fusoInstitucional: string;
  condicoesAcesso: string;
  notificacoes: string;
  orientacaoUrgencia: string;
}

/** GET /api/direcao/configuracoes/. */
export interface ConfiguracoesServidor {
  versao: number;
  valores: ValoresConfiguracaoServidor;
  vigencia: string | null;
  historico: {
    versao: number;
    vigencia: string;
    motivo: string;
    autorNome: string;
    registradoEm: string;
    valores: ValoresConfiguracaoServidor;
  }[];
}

/** Campo da D-05 (nome do formulário) ↔ chave do servidor. */
export const CAMPOS_CONFIGURACAO: [string, keyof ValoresConfiguracaoServidor][] = [
  ["Revisão da jornada", "revisaoJornada"],
  ["Aprovador de relatório", "aprovadorRelatorio"],
  ["Entrega do relatório", "entregaRelatorio"],
  ["Fuso institucional", "fusoInstitucional"],
  ["Condições de acesso às experiências", "condicoesAcesso"],
  ["Notificações", "notificacoes"],
  ["Orientação para urgência", "orientacaoUrgencia"],
];

/**
 * Versões do servidor no formato de registro da D-05 (a mais recente, com
 * `previous` encadeando as anteriores); sem versão registrada, `undefined`.
 */
export function configuracaoComoRegistro(c: ConfiguracoesServidor): RecordData | undefined {
  let out: RecordData | undefined;
  for (const h of [...c.historico].reverse()) {
    out = {
      ...Object.fromEntries(CAMPOS_CONFIGURACAO.map(([nome, k]) => [nome, h.valores[k] ?? ""])),
      Vigência: h.vigencia,
      "Motivo da alteração": h.motivo,
      version: h.versao,
      at: h.registradoEm,
      author: h.autorNome,
      previous: out,
    };
  }
  return out;
}

/** Corpo de POST /api/direcao/configuracoes/ a partir dos campos da D-05. */
export function configuracaoParaEnvio(v: Record<string, string | undefined>) {
  return {
    valores: Object.fromEntries(CAMPOS_CONFIGURACAO.map(([nome, k]) => [k, v[nome] ?? ""])),
    vigencia: v["Vigência"] ?? "",
    motivo: v["Motivo da alteração"] ?? "",
  };
}

// ---------------------------------------------------------------------------
// D-01 · visão institucional
// ---------------------------------------------------------------------------

/** Item de atenção institucional (mesma forma de `AttentionItem`). */
export interface AtencaoServidor {
  id: string;
  kind: "support" | "transition" | "singular" | "attribution";
  title: string;
  person: { name: string; instrument: string } | null;
  status: string;
  origin: string;
  responsible: string;
  milestone: string;
  decision?: string;
  action: string;
  screen: string;
  params: Record<string, string>;
  sortKey: string;
}

/** GET /api/direcao/visao/ (`lerVisaoInstitucional`). */
export interface VisaoServidor {
  dataReferencia: string;
  panorama: {
    journeys: number;
    persons: number;
    testRecords: number;
    modalities: string[];
    withTeacher: number;
    byModality: { label: string; value: number }[];
  };
  decisoes: number;
  encaminhamentos: { abertos: number; devolvidos: number };
  ciclos: {
    name: string;
    kind: string;
    deadline: string;
    deadlineState: "vencido" | "hoje" | "no-prazo" | "sem-prazo";
    total: number;
    done: number;
  }[];
  relatorios: { total: number; review: number; returned: number; approved: number };
  nivelamento: { waiting: number; overdue: number };
  apoio: {
    open: number;
    withCoordination: number;
    withTeacher: number;
    singularActive: number;
    singularReviewReached: number;
    singularReviewAhead: number;
  };
  recital: { edition: string; period: string; place: string; indications: number; confirmed: number }[];
  ofertas: { kind: string; upcoming: number; next?: { title: string; date: string }; past: number }[];
  atencao: AtencaoServidor[];
}
