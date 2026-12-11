/**
 * Coordenação ligada ao servidor (F2): contratos das respostas de
 * `/api/coordenacao/*` e conversão para os modelos de apresentação que as
 * telas aprovadas já usam (`Support`, `Forwarding`). Só tipos e funções
 * puras: nenhuma regra nova; quem decide é o servidor
 * (src/server/servicos/coordenacao/).
 *
 * Os identificadores são os do servidor: `person` é o id da Jornada e `id`
 * é o id do pedido.
 */
import type { Forwarding, LogEntry, Support } from "./models.ts";

// ---------------------------------------------------------------------------
// Fila de pedidos de apoio (C-02)
// ---------------------------------------------------------------------------

/** GET /api/coordenacao/apoio/ (`ItemFila`). */
export interface ItemFilaServidor {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  nucleoNome: string;
  assunto: string;
  prioridadeProfessor: string;
  prioridadeCoordenacao: string | null;
  situacao: string;
  responsavel: string | null;
  docente: string | null;
  ator: string;
  fila: string;
  responsavelPrincipal: { id: string; nome: string } | null;
  novidade: string;
  prazo: string | null;
  criadoEm: string;
  encaminhamento: string | null;
  podeAssumir: boolean;
  historicoEsperado: number;
}

/** Dados que a fila mostra além do modelo `Support`. */
export interface DadosDaFila {
  pessoaNome: string;
  descricao: string;
  nucleoNome: string;
  docente: string | null;
  novidade: string;
  encaminhamento: string | null;
  podeAssumir: boolean;
  historicoEsperado: number;
  criadoEm: string;
}
export type SupportDaFila = Support & DadosDaFila;

/**
 * `nextActor` reproduz o `ator` calculado no servidor pela mesma função do
 * domínio (`actor`): "Aguardando professor" ou qualquer outro valor (com a
 * Coordenação). Encerrados saem da situação.
 */
const proximoAtor = (ator: string) =>
  ator === "Aguardando professor" ? "Aguardando professor" : "Coordenação";

export function itemFilaComoSupport(i: ItemFilaServidor): SupportDaFila {
  return {
    id: i.id,
    person: i.jornadaId,
    members: [i.jornadaId],
    kind: i.assunto,
    context: "",
    strategies: [],
    priority: i.prioridadeProfessor,
    teacherPriority: i.prioridadeProfessor,
    ...(i.prioridadeCoordenacao ? { coordPriority: i.prioridadeCoordenacao } : {}),
    ...(i.responsavel ? { responsible: i.responsavel } : {}),
    ...(i.prazo ? { deadline: i.prazo } : {}),
    nextActor: proximoAtor(i.ator),
    state: i.situacao,
    log: [],
    ...(i.responsavelPrincipal
      ? { holder: { id: i.responsavelPrincipal.id, name: i.responsavelPrincipal.nome } }
      : {}),
    ...(i.fila === "Pendente de atribuição institucional" ? { pendingAssignment: true } : {}),
    pessoaNome: i.pessoaNome,
    descricao: i.descricao,
    nucleoNome: i.nucleoNome,
    docente: i.docente,
    novidade: i.novidade,
    encaminhamento: i.encaminhamento,
    podeAssumir: i.podeAssumir,
    historicoEsperado: i.historicoEsperado,
    criadoEm: i.criadoEm,
  };
}

// ---------------------------------------------------------------------------
// Pedido completo (C-03)
// ---------------------------------------------------------------------------

/** GET /api/coordenacao/apoio/{id}/ (`PedidoCoordenacao`, campos usados). */
export interface PedidoCoordenacaoServidor {
  id: string;
  jornadaId: string;
  nucleoId: string;
  assunto: string;
  contexto: string;
  estrategias: string[];
  prioridadeProfessor: string;
  prioridadeCoordenacao: string | null;
  situacao: string;
  ator: string;
  responsavel: string | null;
  prazo: string | null;
  fila: string;
  responsavelPrincipal: { id: string; nome: string } | null;
  destinosTransferencia: { id: string; nome: string }[];
  avaliarNaReabertura: string[];
  historicoEsperado: number;
  registro: LogEntry[];
  pessoaNome: string;
  descricao: string;
  nucleoNome: string;
  docente: string | null;
  encaminhamentos: Forwarding[];
  podeAssumir: boolean;
  souResponsavel: boolean;
  podeReatribuir: boolean;
}

/** Dados da C-03 além do modelo `Support`. */
export interface DadosDoPedido {
  pessoaNome: string;
  descricao: string;
  nucleoNome: string;
  docente: string | null;
  destinosTransferencia: { id: string; nome: string }[];
  encaminhamentos: Forwarding[];
  podeAssumir: boolean;
  souResponsavel: boolean;
  podeReatribuir: boolean;
  historicoEsperado: number;
}
export type SupportDoPedido = Support & DadosDoPedido;

export function pedidoCoordenacaoComoSupport(p: PedidoCoordenacaoServidor): SupportDoPedido {
  return {
    id: p.id,
    person: p.jornadaId,
    members: [p.jornadaId],
    kind: p.assunto,
    context: p.contexto,
    strategies: p.estrategias,
    priority: p.prioridadeProfessor,
    teacherPriority: p.prioridadeProfessor,
    ...(p.prioridadeCoordenacao ? { coordPriority: p.prioridadeCoordenacao } : {}),
    ...(p.responsavel ? { responsible: p.responsavel } : {}),
    ...(p.prazo ? { deadline: p.prazo } : {}),
    nextActor: proximoAtor(p.ator),
    state: p.situacao,
    log: p.registro,
    ...(p.responsavelPrincipal
      ? { holder: { id: p.responsavelPrincipal.id, name: p.responsavelPrincipal.nome } }
      : {}),
    ...(p.fila === "Pendente de atribuição institucional" ? { pendingAssignment: true } : {}),
    pessoaNome: p.pessoaNome,
    descricao: p.descricao,
    nucleoNome: p.nucleoNome,
    docente: p.docente,
    destinosTransferencia: p.destinosTransferencia,
    encaminhamentos: p.encaminhamentos,
    podeAssumir: p.podeAssumir,
    souResponsavel: p.souResponsavel,
    podeReatribuir: p.podeReatribuir,
    historicoEsperado: p.historicoEsperado,
  };
}

// ---------------------------------------------------------------------------
// C-07 · Revisão de relatórios semestrais
// ---------------------------------------------------------------------------

export interface ItemFilaRelatorioServidor {
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  titularNome: string | null;
  situacao: string;
  situacaoNaFila: string;
  versaoConteudo: number;
  versao: number;
  temRetificacaoPendente: boolean;
  ultimaEntrega: { resultado: string; data: string } | null;
  ciclos: { id: string; nome: string }[];
}

export interface RelatorioLidoServidor {
  jornadaId: string;
  pessoaNome?: string;
  descricao?: string;
  nucleoNome?: string;
  titularNome?: string | null;
  situacao: string;
  situacaoNaFila: string;
  etapaRetificacao: string | null;
  versao: number;
  versaoConteudo: number;
  blocos: string[];
  ajuste: { bloco: string | null; pedido: string | null } | null;
  mensagem: string | null;
  versoes: {
    versaoConteudo: number;
    blocos: string[];
    retificacao: boolean;
    autorNome: string;
    data: string;
  }[];
  decisoes: {
    versaoConteudo: number;
    acao: string;
    bloco: string | null;
    comentario: string | null;
    origem: string;
    autorNome: string;
    registradoEm: string;
  }[];
  retificacoes: {
    versaoConteudo: number;
    situacaoOrigem: string;
    justificativa: string;
    estado: string;
    comentario: string | null;
    solicitadoEm: string;
  }[];
  entregas: {
    versaoConteudo: number;
    meio: string;
    data: string;
    responsavel: string;
    resultado: string;
    observacao: string;
  }[];
}

// ---------------------------------------------------------------------------
// C-10 · Inconsistências e divergências de integração
// ---------------------------------------------------------------------------

export interface AcaoInconsistenciaServidor {
  acao: string;
  texto: string;
  situacaoAntes: string;
  situacaoDepois: string;
  origem: "coordenacao" | "direcao";
  autorNome: string;
  registradaEm: string;
}

export interface InconsistenciaGestaoServidor {
  id: string;
  jornadaId: string | null;
  pessoaNome: string | null;
  nucleoId: string | null;
  nucleoNome: string | null;
  descricaoJornada: string | null;
  tipo: string;
  nomeInformado: string | null;
  dataRelacionada: string | null;
  descricao: string;
  situacao: string;
  destino: string | null;
  devolutiva: string | null;
  conferidaEm: string | null;
  situacaoAtendimento: string | null;
  autorNome: string;
  versao: number;
  registradaEm: string;
  historico: AcaoInconsistenciaServidor[];
}

export interface DivergenciaIntegracaoServidor {
  id: string;
  tipo: string;
  tipoC10: string;
  referencias: Record<string, unknown>;
  pessoaId: string | null;
  situacao: string;
  detectadaEm: string;
  ultimaDeteccaoEm: string;
}

// ---------------------------------------------------------------------------
// C-06 · Ciclos, Orientações e Mural (+ listas de apoio C-05/C-04)
// ---------------------------------------------------------------------------

export interface TarefaLidaServidor {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  descricao: string;
  titularNome: string | null;
  situacao: string;
  analise: { situacao: string; versao: number; nota: string | null; dimensao: string | null } | null;
  versao: number;
}

export interface CicloLidoServidor {
  id: string;
  tipo: string;
  nome: string;
  prazo: string;
  situacao: string;
  versao: number;
  contagem: {
    total: number;
    aguardando: number;
    emAnalise: number;
    devolvidas: number;
    concluidas: number;
  };
  tarefas: TarefaLidaServidor[];
  historico: {
    versao: number;
    acao: string;
    prazo: string;
    motivo: string | null;
    autorNome: string;
  }[];
}

export interface OrientacaoPublicadaServidor {
  id: string;
  nucleoId: string;
  nucleoNome: string;
  etapa: string | null;
  disciplinaEmusysId: string | null;
  jornadaId: string | null;
  pessoaNome: string | null;
  versao: number;
  titulo: string | null;
  texto: string;
  origem: string;
  autorNome: string;
  registradoEm: string;
}

export interface PublicacaoMuralServidor {
  id: string;
  categoria: string;
  titulo: string;
  descricao: string;
  situacao: string;
  inicio: string | null;
  fim: string | null;
  publicoProfissionalId: string | null;
  publicoNome: string | null;
  prioridade: string;
  ordem: number;
  acaoTexto: string | null;
  acaoDestino: string | null;
  versao: number;
  origem: string;
  autorNome: string;
  registradoEm: string;
}

export interface JornadaCoordenacaoServidor {
  id: string;
  versao: number;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  etapa: string | null;
  disciplinaEmusysId: string | null;
  titular: { id: string; nome: string; desde: string } | null;
  substitutoAtual: { id: string; nome: string; inicio: string; fim: string } | null;
  momentoAtual: {
    versao: number;
    data: string;
    proximaRevisao: string;
    revisaoPendente: boolean;
  } | null;
  proximaAula: { id: string; data: string; horaInicio: string; tipo: string } | null;
  formatosAula: string[];
  acompanhamentos: {
    apoiosAbertos: number;
    singularAtivo: boolean;
    singularNivel: number | null;
    relatorioSituacao: string;
    inconsistenciasAbertas: number;
  };
}

export interface ProfessorCoordenacaoServidor {
  id: string;
  nome: string;
  jornadas: {
    id: string;
    pessoaId: string;
    pessoaNome: string;
    nucleoId: string;
    nucleoNome: string;
    descricao: string;
    etapa: string | null;
    desde: string;
    formatosAula: string[];
    proximaAula: { id: string; data: string; horaInicio: string; tipo: string } | null;
  }[];
  acompanhamentos: {
    apoiosAbertos: number;
    relatoriosEmAnalise: number;
    inconsistenciasAbertas: number;
    orientacoesAguardandoRetorno: number;
    singularAtivos: number;
  };
  transicoes: {
    id: string;
    jornadaId: string;
    pessoaNome: string;
    tipo: string;
    inicio: string;
    fim: string | null;
  }[];
}
