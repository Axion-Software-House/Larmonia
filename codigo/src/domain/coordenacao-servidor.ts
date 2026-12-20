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
  /** ESC-44 · retornos do Atendimento (A-01), do mais recente ao mais antigo. */
  retornosAtendimento?: {
    situacao: string;
    texto: string;
    origem: "atendimento" | "direcao";
    autorNome: string;
    registradoEm: string;
  }[];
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

// ---------------------------------------------------------------------------
// C-08 · Nivelamentos e MISA
// ---------------------------------------------------------------------------

export interface ItemNivelamentoInstrumentalServidor {
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  nucleoNome: string;
  etapa: string | null;
  titularNome: string | null;
  versao: number;
  versaoConteudo: number;
  dataUltimaRevisao: string | null;
  resumoEstados: Record<string, number>;
  excecoes: { total: number; aguardando: number; devolvidas: number; vencidas: number; validadas: number };
  situacaoCiclo: string | null;
}

export interface ItemNivelamentoMisaServidor {
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  etapa: string;
  titularNome: string | null;
  totalObservacoes: number;
  ultimaObservacaoEm: string | null;
  dimensoesObservadas: string[];
}

export interface ExcecaoNivelamentoServidor {
  chave: string;
  titulo: string;
  justificativa: string;
  duracao: string;
  revisao: string | null;
  situacao: string;
  nota: string | null;
}

export interface ObservacaoMisaServidor {
  id: string;
  autorNome: string;
  versao: number;
  data: string;
  etapa: string;
  referencia: string;
  descricao: string;
  mediacao: string | null;
  dimensoes: string[];
  proximoConvite: string | null;
  editadaEm: string | null;
  anteriores: {
    versao: number;
    data: string;
    etapa: string;
    referencia: string;
    descricao: string;
    mediacao: string | null;
    dimensoes: string[];
    proximoConvite: string | null;
  }[];
}

export interface MapaNivelamentoServidor {
  jornadaId: string;
  pessoaNome?: string;
  descricao?: string;
  nucleoNome?: string;
  etapa?: string | null;
  titularNome?: string | null;
  misa: boolean;
  observacoesMisa?: ObservacaoMisaServidor[];
  matriz: {
    id: string;
    instrumento: string;
    versao: number;
    grupos: {
      dimensao: string;
      niveis: number[];
      itens: { chave: string; titulo: string; nivel: number }[];
    }[];
  } | null;
  versao: number;
  versaoConteudo: number;
  conteudos: Record<string, { estado?: string; justificativa?: string; duracao?: string; revisao?: string | null }>;
  notas: Record<string, string>;
  revisados: Record<string, boolean>;
  autorNome: string | null;
  data: string | null;
  excecoes: ExcecaoNivelamentoServidor[];
  pedidoLeituraAberto?: { id: string; historicoEsperado: number } | null;
  tarefaCicloAberta?: {
    cicloId: string;
    cicloNome: string;
    tarefaId: string;
    situacao: string;
    versao: number;
    notaDevolucao: string | null;
  } | null;
  versoesAnteriores?: { versaoConteudo: number; data: string; autorNome: string }[];
}

// ---------------------------------------------------------------------------
// C-09 / C-12 / C-13 · Indicações, Recital e Ofertas
// ---------------------------------------------------------------------------

export interface IndicacaoGestaoServidor {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricaoJornada: string;
  etapa: string | null;
  momentoAtual: string | null;
  momentoVersao: number | null;
  titularNome: string | null;
  tipo: string;
  edicao: string;
  edicaoId: string | null;
  ofertaId: string | null;
  outraExperiencia: string | null;
  leitura: string;
  contribuicao: string;
  evidencias: string;
  cuidados: string | null;
  funcaoBanda: string | null;
  decisao: string;
  disponibilidade: string | null;
  motivoEspera: string | null;
  familia: string;
  condicoes: boolean;
  participacao: string;
  devolutiva: string | null;
  presenca: string | null;
  presencaNota: string | null;
  autorNome: string;
  versao: number;
  criadaEm: string;
  situacao: string;
}

export interface IndicacaoDetalheServidor extends IndicacaoGestaoServidor {
  historico: {
    versao: number;
    decisaoAntes: string;
    decisaoDepois: string;
    familiaAntes: string;
    familiaDepois: string;
    condicoesAntes: boolean;
    condicoesDepois: boolean;
    participacaoAntes: string;
    participacaoDepois: string;
    mudancas: string[];
    devolutiva: string;
    origem: string;
    autorNome: string;
    registradaEm: string;
  }[];
  justificativaInterna: { versao: number; texto: string; autorNome: string; registradoEm: string }[];
}

export interface EdicaoRecitalServidor {
  id: string;
  nome: string;
  periodo: string;
  local: string;
  situacao: "Em preparação" | "Realizada" | "Encerrada";
  versao: number;
}

export interface EdicaoRecitalDetalheServidor extends EdicaoRecitalServidor {
  historico: {
    versao: number;
    acao: string;
    antes: Record<string, unknown> | null;
    depois: Record<string, unknown> | null;
    texto: string | null;
    autorNome: string;
    registradoEm: string;
  }[];
}

export interface ApresentacaoRecitalServidor {
  id: string;
  edicaoId: string;
  edicaoNome: string;
  musica: string;
  autoria: string;
  arranjo: string | null;
  duracao: number;
  formacao: string;
  dataApresentacao: string | null;
  preparacao: string;
  acompanhamento: string | null;
  cuidados: string | null;
  participantes: {
    jornadaId: string;
    pessoaNome: string;
    funcao: string;
    presenca: string | null;
    observacao?: string | null;
  }[];
  versao: number;
  realizacao: { texto: string; data: string; autorNome: string; registradoEm: string } | null;
  versoes: { versao: number; motivo: string | null; origem: string; autorNome: string; registradoEm: string }[];
}

export interface OfertaResumoServidor {
  id: string;
  tipo: string;
  titulo: string;
  objetivo: string;
  publico: string;
  condicao: string;
  detalheCondicao: string;
  vagas: number;
  grupo: string;
  situacao: string;
  fase: string;
  versao: number;
  criadaPor: string;
  criadaPorNome: string;
  publicadaEm: string | null;
  datas: { id: string; data: string; hora: string }[];
  nucleos: {
    nucleoId: string;
    nucleoNome: string;
    resposta: "Pendente" | "Confirmado" | "Recusou";
    respondidoPor: string | null;
    respondidoEm: string | null;
    publicado: boolean;
  }[];
  confirmados: number;
  pendenciasDocentes: number;
}

export interface OfertaDetalheServidor extends OfertaResumoServidor {
  historico: {
    versao: number;
    acao: string;
    nucleoId: string | null;
    detalhe: Record<string, unknown>;
    texto: string | null;
    origem: "coordenacao" | "direcao";
    autorNome: string;
    registradoEm: string;
  }[];
  participacoes: {
    id: string;
    ofertaDataId: string;
    profissionalId: string;
    professorNome: string;
    resposta: string;
    confirmacao: string | null;
    confirmadaPor: string | null;
    sinal: string | null;
    sinalEm: string | null;
    confirmadaEm: string | null;
    situacao: string;
    versao: number;
    historico: {
      versao: number;
      acao: string;
      resposta: string | null;
      decisao: string | null;
      justificativa: string | null;
      autorNome: string;
      registradoEm: string;
    }[];
  }[];
}

// ---------------------------------------------------------------------------
// C-11 · Núcleo Singular e Conselho Pedagógico Singular
// ---------------------------------------------------------------------------

export interface ItemSingularServidor {
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  descricao: string;
  situacao: string;
  nivel: string;
  responsavel: string;
  revisao: string | null;
  versao: number;
}

export interface VersaoSingularServidor {
  versao: number;
  ativo: boolean;
  foco: string;
  nivel: string;
  especialista: string;
  estrategias: string[];
  responsavel: string;
  revisao: string | null;
  decisao: string;
  origem: "coordenacao" | "direcao";
  situacaoAntes: string;
  situacaoDepois: string;
  autorNome: string;
  registradoEm: string;
  pedidoId: string | null;
  barreira: string | null;
  sintese: string | null;
  decisaoConjunta: string | null;
  comunicacaoFamilia: string | null;
}

export interface ConselhoSingularDetalheServidor {
  id: string;
  jornadaId: string;
  situacao: string;
  finalidade: string;
  responsavelId: string;
  responsavelNome: string;
  souResponsavel: boolean;
  criadoEm: string;
  encerradoEm: string | null;
  versaoEsperada: number;
  recorte: { chave: string; rotulo: string; valor: string }[];
  contribuicoes: {
    id: string;
    autorId: string;
    autorNome: string;
    texto: string;
    versao: number;
    registradoEm: string;
    minha: boolean;
    versoesAnteriores: { versao: number; texto: string; registradoEm: string }[];
  }[];
  sintese: string | null;
  encaminhamentos: string[];
}

export interface AcompanhamentoSingularServidor {
  jornadaId: string;
  pessoaNome?: string;
  descricao?: string;
  nucleoNome?: string;
  etapa?: string | null;
  titularNome?: string | null;
  situacao: string;
  desde: string | null;
  versaoAtual: number;
  decisoes: string[];
  pedidoVinculado: { id: string; situacao: string; historicoEsperado: number } | null;
  historico: VersaoSingularServidor[];
  conselhos?: ConselhoSingularDetalheServidor[];
  aulasSingulares?: {
    id: string;
    data: string;
    autorNome: string;
    presenca: string;
    nivelSuporte: string | null;
  }[];
  nivel3?: {
    ativo: boolean;
    nivelEm: string;
    titularAtual: string;
    troca: { anterior: string; novo: string; inicio: string } | null;
    programada: { novo: string; inicio: string } | null;
    registrosNovoTitular: number;
  } | null;
}

export interface ConselhoListaItemServidor {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  nucleoNome: string;
  situacao: string;
  finalidade: string;
  responsavelNome: string;
  criadoEm: string;
  encerradoEm: string | null;
  contribuicoes: number;
  recorte: { chave: string; rotulo: string }[];
}

// ---------------------------------------------------------------------------
// Onda 4 · C-01 (visão), C-05 (detalhe da jornada) e C-14 (transições)
// ---------------------------------------------------------------------------

export interface ItemAtencaoCoordenacaoServidor {
  id: string;
  tipo: "apoio" | "encaminhamento" | "relatorio" | "singular" | "inconsistencia";
  titulo: string;
  subtitulo: string;
  urgente: boolean;
  data: string | null;
  destino: string;
}

export interface ItemTriagemCoordenacaoServidor {
  id: string;
  tipo: "apoio" | "indicacao";
  titulo: string;
  subtitulo: string;
  data: string;
  destino: string;
}

export interface MarcoCalendarioCoordenacaoServidor {
  id: string;
  data: string;
  tipo: "apoio" | "singular" | "ciclo" | "transicao";
  titulo: string;
  subtitulo: string;
  destino: string;
}

export interface VisaoCoordenacaoServidor {
  dataReferencia: string;
  nucleos: { id: string; nome: string }[];
  kpis: {
    atencaoTotal: number;
    atencaoUrgente: number;
    triagemTotal: number;
    proximoPrazo: MarcoCalendarioCoordenacaoServidor | null;
    singularAtivos: number;
    singularRevisaoVencida: number;
  };
  apoio: {
    triagem: number;
    comVoce: number;
    comProfessor: number;
    encerrados: number;
  };
  relatorios: {
    aprovados: number;
    total: number;
    emAnalise: number;
    devolvidos: number;
  };
  ciclos: {
    abertos: {
      id: string;
      nome: string;
      tipo: string;
      prazo: string;
      total: number;
      concluidas: number;
      pendentes: number;
      emRevisao: number;
    }[];
    concluidas: number;
    total: number;
  };
  nivelamento: {
    excecoesAguardando: number;
    excecoesVencidas: number;
  };
  recital: {
    edicaoAtual: { id: string; nome: string; periodo: string | null; situacao: string } | null;
    indicacoesTotal: number;
    confirmadas: number;
  };
  atencao: ItemAtencaoCoordenacaoServidor[];
  triagem: ItemTriagemCoordenacaoServidor[];
  marcos: MarcoCalendarioCoordenacaoServidor[];
}

export interface JornadaDetalheCoordenacaoServidor {
  dataReferencia: string;
  jornada: {
    id: string;
    versao: number;
    pessoaId: string;
    pessoaNome: string;
    nucleoId: string;
    nucleoNome: string;
    descricao: string;
    etapa: string | null;
    disciplinaEmusysId: string | null;
  };
  titular: { id: string; nome: string; desde: string } | null;
  substitutoAtual: { id: string; nome: string; inicio: string; fim: string } | null;
  historicoTitularidade: {
    id: string;
    tipo: string;
    profissionalId: string;
    profissionalNome: string;
    inicio: string;
    fim: string | null;
    motivo: string | null;
    registradoPorNome: string;
    registradoEm: string;
  }[];
  proximasAulas: {
    id: string;
    data: string;
    horaInicio: string;
    tipo: string;
    descricao: string;
  }[];
  formatosAula: string[];
  outrasJornadasDaPessoa: {
    id: string;
    nucleoId: string;
    nucleoNome: string;
    descricao: string;
    etapa: string | null;
  }[];
  vigenciasCurriculares: {
    id: string;
    tipo: string;
    nucleoOrigem: string | null;
    etapaOrigem: string | null;
    nucleoId: string;
    etapa: string | null;
    inicio: string;
    aplicadaEm: string | null;
    decididoPorNome: string;
    decididoEm: string;
  }[];
  acompanhamentos: {
    apoiosAbertos: number;
    inconsistenciasAbertas: number;
    relatorioSituacao: string;
    singularAtivo: boolean;
    singularNivel: number | null;
  };
}

export interface TransicaoCoordenacaoServidor {
  id: string;
  jornadaId: string;
  jornadaVersao: number;
  pessoaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  nucleoNome: string;
  tipo: "Substituição pontual" | "Troca definitiva";
  situacao: "Programada" | "Em vigor" | "Efetivada" | "Encerrada";
  professorAnterior: { id: string; nome: string } | null;
  professorNovo: { id: string; nome: string };
  inicio: string;
  fim: string | null;
  motivo: string | null;
  registradoPorNome: string;
  registradoEm: string;
  origem: "emusys" | null;
  aulasNoPeriodo: {
    id: string;
    data: string;
    horaInicio: string;
    tipo: string;
    registrada: boolean;
  }[];
}

export interface RespostaTransicoesCoordenacaoServidor {
  dataReferencia: string;
  transicoes: TransicaoCoordenacaoServidor[];
}
