/**
 * Direção ligada ao servidor (F2): contratos das respostas de
 * `/api/direcao/*` e conversão para os modelos de apresentação que as telas
 * aprovadas já usam (`Support`, registro de decisão no formato da D-02,
 * `Forwarding`). Só tipos e funções puras: nenhuma regra nova; quem decide é
 * o servidor (src/server/servicos/direcao/).
 */
import type { Forwarding, LogEntry, Support } from "./models.ts";
import type { AuditEntry } from "./institutional-overview.ts";
import type { CentralAuditEvent } from "./central-audit.ts";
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
export interface InstrumentoDesignacaoServidor {
  id: string;
  referenciaAto: string;
  designado: { id: string; nome: string };
  suplente: { id: string; nome: string } | null;
  competenciasAutorizadas: string[];
  tiposSituacao: string[];
  limites: string;
  fundamento: string;
  inicio: string;
  fim: string;
  estado: string;
  vigenteHoje: boolean;
  autorNome: string;
  registradoEm: string;
}

export interface AcionamentoDesignacaoServidor {
  id: string;
  instrumentoId: string;
  referenciaAto: string;
  atuanteId: string;
  atuanteNome: string;
  acionadoPorNome: string;
  fundamento: string;
  ativo: boolean;
  acionadoEm: string;
  encerradoEm: string | null;
}

export interface DesfechoDesignacaoServidor {
  encaminhamentoRef: string;
  encerradaEm: string;
  encerradaPorNome: string;
}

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
  acionamentos?: AcionamentoDesignacaoServidor[];
  desfecho?: DesfechoDesignacaoServidor | null;
  diretoras: { id: string; nome: string }[];
  profissionais?: { id: string; nome: string }[];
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

// ---------------------------------------------------------------------------
// D-04 · auditoria institucional
// ---------------------------------------------------------------------------

/** Evento referencial da auditoria central (GET /api/direcao/auditoria/). */
export interface EventoAuditoriaServidor {
  id: string;
  operacao: string;
  entidade: string;
  entidadeId: string;
  versaoAntes: number | null;
  versaoDepois: number | null;
  categoria: string;
  autorNome: string | null;
  registradoEm: string;
  jornadaId?: string;
  referencia?: string;
}

export interface AuditoriaServidor {
  decisoes: {
    pedidoId: string;
    jornadaId: string;
    assunto: string;
    situacaoPedido: string;
    pessoaNome: string;
    descricao: string;
    versoes: DecisaoServidor[];
  }[];
  configuracoes: ConfiguracoesServidor;
  eventos: EventoAuditoriaServidor[];
  limite: number;
}

/**
 * Área do ato pelo prefixo da operação gravada na auditoria (rótulo, área do
 * Portal e tela de origem). Sem correspondência, o próprio código.
 */
const AREA_OPERACAO: Record<string, [string, string, string?]> = {
  apoio: ["Pedido de apoio", "Pedidos de apoio (P-06, C-03)", "C-02"],
  ciclo: ["Ciclo pedagógico", "Coordenação · Ciclos (C-06)", "C-06"],
  concessao: ["Concessão extraordinária", "Direção · Governança de acessos (D-03)", "D-03"],
  conector: ["Integração Emusys", "Área Técnica · Integração (T-01)", "T-01"],
  conselho: ["Conselho Pedagógico Singular", "Coordenação · Núcleo Singular (C-11)", "C-11"],
  conta: ["Gestão de contas", "Acesso · Contas (LF-01B)"],
  designacao: ["Designação excepcional", "Direção · Situações sensíveis (D-02)", "D-02"],
  emusys: ["Integração Emusys", "Área Técnica · Integração (T-01)", "T-01"],
  encaminhamento: ["Encaminhamento institucional", "Direção e Coordenação · Encaminhamentos (D-02, C-03)", "D-02"],
  experiencia: ["Experiência", "Experiências (P-07, C-09)", "C-09"],
  impedimento: ["Impedimento", "Direção · Situações sensíveis (D-02)", "D-02"],
  inconsistencia: ["Inconsistência", "Inconsistências (P-14, C-10)", "C-10"],
  jornada: ["Classificação curricular", "Jornada (D-PD-25)"],
  leitura: ["Leitura registrada", "Leitura de conteúdo restrito (LR)"],
  matriz: ["Matriz MIL", "Área Técnica · Matrizes (T-03)", "T-03"],
  misa: ["Observação MISA", "Professor · Evolução (P-16)"],
  "momento-atual": ["Momento Atual", "Professor · Momento Atual (P-05)"],
  mural: ["Publicação do mural", "Coordenação · Mural"],
  nivelamento: ["Nivelamento", "Nivelamento (P-08, C-08)", "C-08"],
  ocorrencia: ["Ocorrência institucional", "Direção · Histórico de Ocorrências Institucionais (D-02)", "D-02"],
  oferta: ["Oferta musical", "Coordenação · Encontros e Sessões (C-13)", "C-13"],
  orientacao: ["Orientação pedagógica", "Coordenação · Orientações (C-06)", "C-06"],
  planejamento: ["Planejamento de aula", "Professor · Planejar aula (P-19)"],
  "proc-01": ["Atribuição de núcleo", "Direção · Atribuição de núcleo (PROC-01)"],
  profissional: ["Gestão de contas", "Acesso · Contas (LF-01B)"],
  recital: ["Recital", "Coordenação · Recital (C-12)", "C-12"],
  "registro-aula": ["Registro de aula", "Professor · Registro de aula (P-04)"],
  relatorio: ["Relatório semestral", "Relatórios (P-09, C-07)", "C-07"],
  singular: ["Núcleo Singular", "Coordenação · Núcleo Singular (C-11)", "C-11"],
  situacao: ["Situação institucional", "Direção · Situações sensíveis (D-02)", "D-02"],
  titularidade: ["Titularidade", "Coordenação · Trocas e substituições (C-14)", "C-14"],
};

/** Código do ato (ex.: "ESC-23") a partir da operação gravada. */
const codigoDoAto = (op: string) => op.split(".").slice(1).join(" · ").toUpperCase();

export function areaDaOperacao(op: string): { rotulo: string; area: string; tela?: string } {
  const a = AREA_OPERACAO[op.split(".")[0]];
  return a ? { rotulo: a[0], area: a[1], tela: a[2] } : { rotulo: op, area: "Registro institucional" };
}

/** Evento referencial como entrada da D-04 (só metadados, sem versões). */
export function eventoComoEntrada(e: EventoAuditoriaServidor): AuditEntry {
  const a = areaDaOperacao(e.operacao);
  const codigo = codigoDoAto(e.operacao);
  return {
    id: "evento:" + e.id,
    source: "evento",
    key: e.entidade + ":" + e.entidadeId,
    title: a.rotulo + (codigo ? " · " + codigo : ""),
    subtitle: e.referencia ?? "",
    at: e.registradoEm,
    author: e.autorNome ?? "",
    version: e.versaoDepois ?? 0,
    versions: 1,
    isCurrent: true,
    record: {},
    previous: {},
    members: e.jornadaId ? [e.jornadaId] : [],
    text: "",
    origin: {
      area: a.area,
      kind: a.rotulo,
      ...(a.tela ? { screen: a.tela } : {}),
      content: "metadata",
      restrictedFields: [],
    },
  };
}

/**
 * VT-19 · eventos do Singular e da C-03 vindos da auditoria central: ato,
 * data, autoria e origem, sem conteúdo. Outras entidades: `null`.
 */
export function eventoCentral(e: EventoAuditoriaServidor): CentralAuditEvent | null {
  const pedido = e.entidade === "pedido_apoio";
  if (!pedido && e.entidade !== "singular_versao") return null;
  const a = areaDaOperacao(e.operacao);
  const jornada = e.jornadaId ?? (pedido ? "" : e.entidadeId);
  return {
    id: "central:" + e.id,
    area: pedido ? "pedido" : "singular",
    operation: a.rotulo + " · " + codigoDoAto(e.operacao),
    entity: pedido ? "Pedido de apoio" : "Acompanhamento Singular",
    entityId: e.entidadeId,
    person: jornada,
    reference: e.referencia ?? (pedido ? "Pedido " + e.entidadeId : "Jornada " + jornada),
    at: e.registradoEm,
    author: e.autorNome ?? "",
    version: pedido ? 0 : (e.versaoDepois ?? 0),
    restricted: e.categoria === "C1",
    screen: pedido ? "C-03" : "C-11",
    params: pedido ? { j: jornada, s: e.entidadeId } : { j: jornada },
  };
}

/**
 * Registros versionados da Direção no formato que `auditEntries` lê
 * (`institutional["decision:<id>"]` e `institutional.settings`, com
 * `previous`), e os pedidos de referência (assunto, pessoa e instrumento no
 * texto exibido, pois a Jornada é do servidor).
 */
export function registrosDaAuditoria(a: AuditoriaServidor): {
  institutional: Record<string, RecordData>;
  supports: Support[];
} {
  const institutional: Record<string, RecordData> = {};
  for (const d of a.decisoes) {
    let chain: RecordData | undefined;
    for (const v of [...d.versoes].sort((x, y) => x.versao - y.versao))
      chain = { ...decisaoComoRegistro(v), previous: chain };
    if (chain) institutional["decision:" + d.pedidoId] = chain;
  }
  const settings = configuracaoComoRegistro(a.configuracoes);
  if (settings) institutional.settings = settings;
  const supports = a.decisoes.map(
    (d) =>
      ({
        id: d.pedidoId,
        person: d.jornadaId,
        members: [d.jornadaId],
        kind: [d.assunto, d.pessoaNome && d.pessoaNome + " · " + d.descricao].filter(Boolean).join(" · "),
        context: "",
        strategies: [],
        priority: "",
        state: d.situacaoPedido,
        log: [],
      }) as Support,
  );
  return { institutional, supports };
}

// ---------------------------------------------------------------------------
// D-03 · concessões extraordinárias
// ---------------------------------------------------------------------------

export interface VersaoConcessaoServidor {
  versao: number;
  papel: string | null;
  escopo: string;
  justificativa: string;
  inicio: string;
  fim: string;
  situacao: string;
  autorNome: string;
  registradoEm: string;
  encerradaEm: string | null;
}

export interface ConcessaoServidor {
  id: string;
  beneficiario: { id: string; nome: string };
  solicitante?: { id: string; nome: string } | null;
  aprovador?: { id: string; nome: string } | null;
  versao: number;
  versoes: VersaoConcessaoServidor[];
  situacaoInstitucional: string;
  impedimentos: ImpedimentoServidor[];
  podeDecidir: boolean;
  motivoSemDecisao: string;
  podeAprovar?: boolean;
  motivoSemAprovacao?: string;
  versaoSituacao: number;
}

/** GET /api/direcao/concessoes/. */
export interface ConcessoesServidor {
  concessoes: ConcessaoServidor[];
  diretoras: { id: string; nome: string }[];
  eu: string;
}

/** Versão do servidor com os campos da D-03 (nomes inalterados). */
export function versaoConcessaoComoRegistro(v: VersaoConcessaoServidor): RecordData {
  return {
    Papel: v.papel ?? "",
    Escopo: v.escopo,
    Início: v.inicio,
    Expiração: v.fim,
    Situação: v.situacao,
    Justificativa: v.justificativa,
    version: v.versao,
    at: v.registradoEm,
    author: v.autorNome,
  };
}

/** Concessão no modelo de apresentação da D-03 (`Concession`, mais o servidor). */
export function concessaoComoConcession(c: ConcessaoServidor) {
  const versions = c.versoes.map(versaoConcessaoComoRegistro);
  return {
    key: "concessao:" + c.id,
    name: c.beneficiario.nome,
    record: versions[0] ?? {},
    versions,
    servidor: c,
  };
}

/** Corpo da gravação a partir dos campos da D-03. */
export function concessaoParaEnvio(v: Record<string, string | undefined>) {
  return {
    papel: v.Papel ?? "",
    escopo: v.Escopo ?? "",
    justificativa: v.Justificativa ?? "",
    inicio: v["Início"] ?? "",
    fim: v["Expiração"] ?? "",
    situacao: v["Situação"] ?? "Ativo",
  };
}
