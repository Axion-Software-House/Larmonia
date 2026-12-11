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
