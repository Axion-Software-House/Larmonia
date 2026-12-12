/**
 * Professor ligado ao servidor (F2): contratos das respostas de
 * `/api/professor/*` e conversão para os modelos de apresentação que as telas
 * aprovadas já usam (`Occurrence`, `Attention`). Só tipos e funções puras:
 * nenhuma regra nova; quem decide é o servidor
 * (src/server/servicos/professor/).
 *
 * Os identificadores passam a ser os do servidor: `members` e `person` são
 * ids de Jornada, e `id` da aula é o id da ocorrência.
 */
import type { Attention, Lesson, LogEntry, Moment, Occurrence, Support } from "./models.ts";

// ---------------------------------------------------------------------------
// Contratos (espelho das respostas do servidor)
// ---------------------------------------------------------------------------

/** GET /api/professor/jornadas/ (`JornadaDoProfessor`). */
export interface JornadaServidor {
  id: string;
  versao: number;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  etapa: string | null;
  papel: "titular" | "substituicao";
  momentoVersao: number;
  proximaRevisao: string | null;
  revisaoPendente: boolean;
}
export interface RespostaJornadas {
  dataReferencia: string;
  jornadas: JornadaServidor[];
}

/** GET /api/professor/jornadas/{id}/ (`DetalheJornada`). */
export interface DetalheJornadaServidor {
  id: string;
  versao: number;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  etapa: string | null;
  titular: { profissionalId: string; nome: string; desde: string } | null;
  meuPapel: "titular" | "substituicao" | "coordenacao" | "direcao" | "concessao";
}

/** GET /api/professor/agenda/ (`ItemAgenda`). */
export interface AulaServidor {
  id: string;
  data: string;
  horaInicio: string;
  horaFim: string | null;
  tipo: string;
  descricao: string;
  cancelada: boolean;
  participantes: { jornadaId: string; pessoaNome: string }[];
  meuPapel: "titular" | "substituicao";
  registro: { versao: number; meu: boolean } | null;
  planejada: boolean;
}
export interface RespostaAgenda {
  dataReferencia: string;
  aulas: AulaServidor[];
}

/** GET /api/professor/pendencias/ (`Pendencia`). */
export interface PendenciaServidor {
  id: string;
  titulo: string;
  nota: string;
  tela: string;
  jornadaId: string;
  ocorrenciaId?: string;
  pedidoId?: string;
  pendente: boolean;
}
export interface RespostaPendencias {
  dataReferencia: string;
  itens: PendenciaServidor[];
}

/** GET /api/professor/mural/ (`PublicacaoLida`). */
export interface PublicacaoServidor {
  id: string;
  categoria: string;
  titulo: string;
  descricao: string;
  situacao: string;
  inicio: string | null;
  fim: string | null;
  publicoProfissionalId: string | null;
  prioridade: string;
  ordem: number;
  acaoTexto: string | null;
  acaoDestino: string | null;
  versao: number;
}

// ---------------------------------------------------------------------------
// Conversões para as telas
// ---------------------------------------------------------------------------

const FORMATO: Record<string, string> = {
  individual: "Individual",
  dupla: "Dupla",
  turma: "Turma",
  ensaio: "Ensaio",
};

/**
 * Aula do servidor no modelo `Occurrence`. Situação: cancelada; realizada
 * quando já tem registro ou a data passou; senão agendada (a data de
 * referência é a do servidor, nunca o relógio do navegador: AUD-04/05).
 */
export function aulaComoOcorrencia(a: AulaServidor, dataReferencia: string): Occurrence {
  return {
    id: a.id,
    date: a.data,
    time: a.horaInicio,
    end: a.horaFim ?? undefined,
    kind: FORMATO[a.tipo] ?? a.tipo,
    name: a.descricao,
    members: a.participantes.map((p) => p.jornadaId),
    state: a.cancelada ? "Cancelada" : a.registro || a.data < dataReferencia ? "Realizada" : "Agendada",
    substitute: a.meuPapel === "substituicao",
    registered: !!a.registro,
    planned: a.planejada,
  };
}

export function pendenciaComoAtencao(p: PendenciaServidor): Attention {
  return {
    id: p.id,
    title: p.titulo,
    note: p.nota,
    screen: p.tela,
    person: p.jornadaId,
    occurrence: p.ocorrenciaId,
    support: p.pedidoId,
    pending: p.pendente,
  };
}

/**
 * Itens de atenção de uma aula (mesma regra de `lessonAttention`): os da
 * própria aula e os das Jornadas dos participantes.
 */
export function atencaoDaAula(itens: Attention[], o: Occurrence): Attention[] {
  return itens.filter(
    (a) => a.occurrence === o.id || (!a.occurrence && !!a.person && o.members.includes(a.person)),
  );
}

/** Nome, instrumento e núcleo por Jornada (lista do professor e agenda). */
export interface PessoaDaJornada {
  id: string;
  name: string;
  instrument: string;
  nucleus: string;
  etapa: string | null;
}

export function pessoasDasJornadas(
  jornadas: JornadaServidor[],
  aulas: AulaServidor[] = [],
): Map<string, PessoaDaJornada> {
  const m = new Map<string, PessoaDaJornada>();
  for (const a of aulas)
    for (const p of a.participantes)
      if (!m.has(p.jornadaId))
        m.set(p.jornadaId, { id: p.jornadaId, name: p.pessoaNome, instrument: "", nucleus: "", etapa: null });
  for (const j of jornadas)
    m.set(j.id, {
      id: j.id,
      name: j.pessoaNome,
      instrument: j.descricao,
      nucleus: j.nucleoNome + (j.etapa ? " · " + j.etapa : ""),
      etapa: j.etapa,
    });
  return m;
}

/** Segunda a sábado da semana de uma data (AAAA-MM-DD). */
export function semanaDe(date: string): { de: string; ate: string } {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  const de = d.toISOString().slice(0, 10);
  d.setUTCDate(d.getUTCDate() + 5);
  return { de, ate: d.toISOString().slice(0, 10) };
}

// ---------------------------------------------------------------------------
// Ciclo da aula (P-04, P-10, P-19)
// ---------------------------------------------------------------------------

/** Ocorrência lida (`OcorrenciaLida`). */
export interface OcorrenciaServidor {
  id: string;
  data: string;
  horaInicio: string;
  horaFim: string | null;
  tipo: string;
  descricao: string;
  cancelada: boolean;
  participantes: { jornadaId: string; pessoaNome: string; descricao: string }[];
}

export interface VersaoRegistroServidor {
  versao: number;
  foco: string;
  trabalho: string;
  apoios: string;
  retomar: string;
  motivoCorrecao: string | null;
  registradoEm: string;
  participacoes: {
    jornadaId: string;
    presenca: "presente" | "ausente";
    observacao: string;
    natureza: "aula" | "atendimento_singular";
    nivelSuporte: number | null;
    nivelSuporteRotulo: string;
  }[];
}

/** GET /api/professor/aulas/{id}/registro/ (`LeituraRegistroAula`). */
export interface LeituraRegistroServidor {
  ocorrencia: OcorrenciaServidor;
  meuPapel: "titular" | "substituicao" | null;
  responsavelNome: string | null;
  anterior: { data: string; foco: string; trabalho: string; retomar: string } | null;
  singular: { jornadaId: string; nivel: number; rotulo: string }[];
  /** P-10: período e observação da substituição (C-14), só para o substituto. */
  substituicao?: { inicio: string; fim: string | null; motivo: string | null } | null;
  registro: {
    id: string;
    autorId: string;
    autorNome: string;
    substituicao: boolean;
    versao: number;
    vigente: VersaoRegistroServidor;
    historico: VersaoRegistroServidor[];
  } | null;
}

export interface VersaoPlanoServidor {
  versao: number;
  objetivo: string;
  atividades: string;
  repertorio: string;
  observacoes: string;
  registradoEm: string;
}

/** GET /api/professor/aulas/{id}/planejamento/ (`LeituraPlano`). */
export interface LeituraPlanoServidor {
  ocorrencia: OcorrenciaServidor;
  planejavel: boolean;
  vigente: VersaoPlanoServidor | null;
  historico: VersaoPlanoServidor[];
}

/** Item de GET /api/professor/apoio/ (só o que a P-04 mostra). */
export interface PedidoApoioServidor {
  id: string;
  jornadaId: string;
  assunto: string;
  situacao: string;
  ator: string;
}

/** Ocorrência lida no modelo `Occurrence` (mesma regra de `aulaComoOcorrencia`). */
export function ocorrenciaLidaComoOcorrencia(
  o: OcorrenciaServidor,
  extra: { substituicao: boolean; registrada: boolean; dataReferencia: string },
): Occurrence {
  return {
    id: o.id,
    date: o.data,
    time: o.horaInicio,
    end: o.horaFim ?? undefined,
    kind: FORMATO[o.tipo] ?? o.tipo,
    name: o.descricao,
    members: o.participantes.map((p) => p.jornadaId),
    state: o.cancelada
      ? "Cancelada"
      : extra.registrada || o.data < extra.dataReferencia
        ? "Realizada"
        : "Agendada",
    substitute: extra.substituicao,
    registered: extra.registrada,
  };
}

const PRESENCA: Record<string, string> = { presente: "Presente", ausente: "Ausente" };

/**
 * Registro do servidor no modelo `Lesson`, com as versões anteriores
 * encadeadas em `previous` (formato lido por `versions()`).
 */
export function registroComoLesson(
  r: NonNullable<LeituraRegistroServidor["registro"]>,
  ocorrencia: OcorrenciaServidor,
): Lesson {
  const comoLesson = (v: VersaoRegistroServidor, previous: Lesson | null): Lesson => ({
    id: r.id,
    occurrence: ocorrencia.id,
    date: ocorrencia.data,
    at: v.registradoEm,
    author: r.autorNome,
    version: v.versao,
    focus: v.foco,
    work: v.trabalho,
    support: v.apoios,
    evidence: "",
    next: v.retomar,
    correction: v.motivoCorrecao ?? "",
    members: v.participacoes.map((p) => ({
      id: p.jornadaId,
      presence: PRESENCA[p.presenca] ?? p.presenca,
      note: p.observacao,
      ...(p.natureza === "atendimento_singular"
        ? {
            nature: "Atendimento Singular",
            supportLevel: p.nivelSuporteRotulo,
          }
        : {}),
    })),
    previous,
  });
  const ordem = [r.vigente, ...r.historico].sort((a, b) => a.versao - b.versao);
  let atual: Lesson | null = null;
  for (const v of ordem) atual = comoLesson(v, atual);
  return atual!;
}

/** Continuidade anterior (P-04, P-10) no formato de `Lesson` lido pelas telas. */
export function anteriorComoLesson(a: NonNullable<LeituraRegistroServidor["anterior"]>): Lesson {
  return {
    id: "anterior",
    occurrence: "",
    date: a.data,
    author: "",
    version: 0,
    focus: a.foco,
    work: a.trabalho,
    evidence: "",
    next: a.retomar,
    members: [],
  };
}

/** Plano do servidor no formato de `PlanTopics` (`planFields`), com versões. */
export function planoComoRegistro(
  v: VersaoPlanoServidor,
  historico: VersaoPlanoServidor[] = [],
  autor = "",
): Record<string, unknown> {
  const um = (x: VersaoPlanoServidor, previous: Record<string, unknown> | null) => ({
    version: x.versao,
    objective: x.objetivo,
    activities: x.atividades,
    repertoire: x.repertorio,
    notes: x.observacoes,
    at: x.registradoEm,
    author: autor,
    previous,
  });
  let atual: Record<string, unknown> | null = null;
  for (const x of [...historico].sort((a, b) => a.versao - b.versao)) atual = um(x, atual);
  return um(v, atual);
}

// ---------------------------------------------------------------------------
// Jornada: Momento Atual e aulas registradas (P-03, P-05, P-13)
// ---------------------------------------------------------------------------

export interface VersaoMomentoServidor {
  id: string;
  versao: number;
  objetivo: string;
  focoAtual: string;
  conteudos: string;
  estrategias: string;
  cuidados: string;
  proximaRevisao: string;
  autorId: string;
  autorNome: string;
  dataReferencia: string;
  registradoEm: string;
}

/** GET /api/professor/jornadas/{id}/momento-atual/ (`LeituraMomento`). */
export interface LeituraMomentoServidor {
  vigente: VersaoMomentoServidor | null;
  historico: VersaoMomentoServidor[];
  revisaoPendente: boolean;
  dataReferencia: string;
}

/** Ordem dos campos do Momento Atual nas telas (`momentLabels`). */
export const CAMPOS_MOMENTO = [
  "objetivo",
  "focoAtual",
  "conteudos",
  "estrategias",
  "cuidados",
  "proximaRevisao",
] as const;

/** Versão do servidor no modelo `Moment` (valores na ordem de `momentLabels`). */
export function momentoComoMoment(v: VersaoMomentoServidor): Moment {
  return {
    version: v.versao,
    date: v.dataReferencia,
    author: v.autorNome,
    values: CAMPOS_MOMENTO.map((k) => v[k]),
    confirmed: true,
  };
}

/** Item de GET /api/professor/jornadas/{id}/aulas/ (`AulaDaJornada`). */
export interface AulaDaJornadaServidor {
  ocorrenciaId: string;
  data: string;
  horaInicio: string;
  tipo: string;
  descricao: string;
  registroId: string;
  versao: number;
  autorNome: string;
  substituicao: boolean;
  foco: string;
  trabalho: string;
  apoios: string;
  retomar: string;
  presenca: "presente" | "ausente";
  observacao: string;
  natureza: "aula" | "atendimento_singular";
  registradoEm: string;
}

/** Aula registrada da Jornada no modelo `Lesson` (só esta Jornada em `members`). */
export function aulaDaJornadaComoLesson(a: AulaDaJornadaServidor, jornadaId: string): Lesson {
  return {
    id: a.registroId,
    occurrence: a.ocorrenciaId,
    date: a.data,
    at: a.registradoEm,
    author: a.autorNome,
    version: a.versao,
    focus: a.foco,
    work: a.trabalho,
    support: a.apoios,
    evidence: "",
    next: a.retomar,
    substitution: a.substituicao,
    kind: FORMATO[a.tipo] ?? a.tipo,
    time: a.horaInicio,
    name: a.descricao,
    members: [
      {
        id: jornadaId,
        presence: PRESENCA[a.presenca] ?? a.presenca,
        note: a.observacao,
        ...(a.natureza === "atendimento_singular" ? { nature: "Atendimento Singular" } : {}),
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Pedidos de apoio (P-06, P-12)
// ---------------------------------------------------------------------------

/** Item completo de GET /api/professor/apoio/ (`PedidoVisivel`). */
export interface PedidoVisivelServidor extends PedidoApoioServidor {
  contexto: string;
  estrategias: string[];
  prioridade: string;
  responsavel: string | null;
  prazo: string | null;
  historicoEsperado: number;
  novaOrientacao: boolean;
  /** Entradas públicas no modelo do domínio (autoria pela assinatura). */
  registro: LogEntry[];
}

/** Pedido do servidor no modelo `Support`, mais a leitura e a versão vista. */
export type SupportDoServidor = Support & { novaOrientacao: boolean; historicoEsperado: number };

export function pedidoComoSupport(p: PedidoVisivelServidor): SupportDoServidor {
  return {
    id: p.id,
    person: p.jornadaId,
    members: [p.jornadaId],
    kind: p.assunto,
    context: p.contexto,
    strategies: p.estrategias,
    priority: p.prioridade,
    teacherPriority: p.prioridade,
    responsible: p.responsavel ?? undefined,
    deadline: p.prazo ?? undefined,
    state: p.situacao,
    log: p.registro,
    novaOrientacao: p.novaOrientacao,
    historicoEsperado: p.historicoEsperado,
  };
}

// ---------------------------------------------------------------------------
// Relatório semestral (P-09)
// ---------------------------------------------------------------------------

/** GET /api/professor/jornadas/{id}/relatorio/ (`RelatorioLido`). */
export interface RelatorioServidor {
  jornadaId: string;
  situacao: string;
  situacaoNaFila: string;
  etapaRetificacao: string | null;
  versao: number;
  versaoConteudo: number;
  blocos: string[];
  ajuste: { bloco: string | null; pedido: string | null } | null;
  mensagem: string | null;
  versoes: { versaoConteudo: number; blocos: string[]; retificacao: boolean; autorNome: string; data: string }[];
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
  entregas: { versaoConteudo: number; meio: string; data: string; responsavel: string; resultado: string; observacao: string }[];
}

/** Nome institucional (P-R7) → situação do domínio (`domain/report-rectification.ts`). */
const SITUACAO_DOMINIO: Record<string, string> = {
  "Em revisão": "Em análise",
  "Ajustes solicitados": "Devolvido para ajuste",
  Aprovado: "Aprovado",
  "Em retificação": "Em retificação",
  Retificado: "Retificado",
};

/**
 * Relatório do servidor no modelo do domínio (`professor.reports[j]`): versão
 * vigente com as anteriores em `previous`, decisões, pedido de ajuste e
 * retificação. `undefined` sem relatório enviado.
 */
export function relatorioComoReport(r: RelatorioServidor): Record<string, unknown> & { state: string; version: number } | undefined {
  if (!r.versao) return undefined;
  const ordem = [...r.versoes].sort((a, b) => a.versaoConteudo - b.versaoConteudo);
  let anterior: Record<string, unknown> | null = null;
  for (const v of ordem.slice(0, -1))
    anterior = { version: v.versaoConteudo, values: v.blocos, date: v.data, author: v.autorNome, previous: anterior };
  const vigente = ordem.at(-1);
  const pendente = r.retificacoes.find((x) => x.estado === "Aguardando decisão");
  const ultimaDecidida = [...r.retificacoes].reverse().find((x) => x.estado !== "Aguardando decisão");
  const comoRetificacao = (x: RelatorioServidor["retificacoes"][number]) => ({
    state: x.estado,
    justification: x.justificativa,
    requestedAt: x.solicitadoEm,
    version: x.versaoConteudo,
    from: x.situacaoOrigem,
    comment: x.comentario ?? "",
  });
  return {
    state: SITUACAO_DOMINIO[r.situacao] ?? r.situacao,
    version: r.versaoConteudo,
    values: vigente?.blocos ?? r.blocos,
    date: vigente?.data ?? "",
    author: vigente?.autorNome ?? "",
    request: r.ajuste?.pedido ?? "",
    reviewBlock: r.ajuste?.bloco ?? "",
    decisions: r.decisoes.map((d) => ({
      action: d.acao,
      block: d.bloco ?? "",
      comment: d.comentario ?? "",
      author: d.autorNome,
      at: d.registradoEm,
      version: d.versaoConteudo,
    })),
    rectification: pendente
      ? comoRetificacao(pendente)
      : r.etapaRetificacao
        ? { ...(ultimaDecidida ? comoRetificacao(ultimaDecidida) : {}), stage: r.etapaRetificacao }
        : undefined,
    rectifications: r.retificacoes.filter((x) => x.estado !== "Aguardando decisão").map(comoRetificacao),
    deliveries: r.entregas.map((e) => ({
      date: e.data,
      result: e.resultado,
      medium: e.meio,
      owner: e.responsavel,
      note: e.observacao,
      version: e.versaoConteudo,
    })),
    previous: anterior,
  };
}

// ---------------------------------------------------------------------------
// Evolução da criança · MISA (P-16)
// ---------------------------------------------------------------------------

/** Item de GET /api/professor/jornadas/{id}/misa/ (`ObservacaoMisaLida`). */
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

/** Observação do servidor no registro da Evolução (`approved.evolution`). */
export function observacaoComoRegistro(o: ObservacaoMisaServidor, jornadaId: string): Record<string, unknown> {
  return {
    id: o.id,
    person: jornadaId,
    stage: o.etapa,
    reference: o.referencia,
    date: o.data,
    at: o.editadaEm ?? o.data,
    text: o.descricao,
    support: o.mediacao ?? "",
    next: o.proximoConvite ?? "",
    dimensions: o.dimensoes,
    author: o.autorNome,
    version: o.versao,
    versions: o.anteriores.map((a) => ({
      version: a.versao,
      date: a.data,
      text: a.descricao,
      support: a.mediacao ?? "",
      next: a.proximoConvite ?? "",
      dimensions: a.dimensoes,
    })),
  };
}
