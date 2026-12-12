/**
 * F2 · Contratos das respostas do servidor para o Atendimento (A-01), a
 * Área Técnica (T-01 a T-04) e os chamados de suporte (T-04, P-15, S-11),
 * e conversões puras para as telas. Nada aqui decide regra: autorização,
 * escopo, versões e datas são do servidor
 * (src/server/servicos/atendimento, tecnico e chamados.ts).
 */

// ------------------------------------------------------------------ A-01

export interface RetornoAtendimentoServidor {
  situacao: string;
  texto: string;
  origem: "atendimento" | "direcao";
  autorNome: string;
  registradoEm: string;
}

export interface ItemFilaAtendimentoServidor {
  id: string;
  jornadaId: string | null;
  pessoaNome: string | null;
  descricaoJornada: string | null;
  nucleoNome: string | null;
  tipo: string;
  nomeInformado: string | null;
  dataRelacionada: string | null;
  descricao: string;
  situacao: string;
  situacaoAtendimento: string | null;
  versao: number;
  registradaEm: string;
  encaminhamento: { texto: string; autorNome: string; registradaEm: string } | null;
  retornos: RetornoAtendimentoServidor[];
}

/** Nome exibido na fila: a pessoa da Jornada ou, sem Jornada, o nome informado. */
export const pessoaDaFila = (i: ItemFilaAtendimentoServidor) =>
  i.pessoaNome || i.nomeInformado || "Aluno não encontrado";

// ------------------------------------------------------------------ T-01 a T-04

export interface VersaoRegistroTecnicoServidor {
  versao: number;
  campos: Record<string, string>;
  origem: "tecnico" | "direcao";
  autorNome: string;
  registradoEm: string;
}

export interface RegistroTecnicoServidor {
  tipo: "reprocessamento" | "conferencia_matriz" | "verificacao_recuperacao";
  versoes: VersaoRegistroTecnicoServidor[];
}

/** Campos que mudaram de uma versão para a anterior (vazio na primeira). */
export function camposAlterados(
  versoes: VersaoRegistroTecnicoServidor[],
  i: number,
  nomes: string[],
): string[] {
  const atual = versoes[i];
  const anterior = versoes[i + 1];
  if (!atual || !anterior) return [];
  return nomes.filter((n) => (atual.campos[n] ?? "") !== (anterior.campos[n] ?? ""));
}

export interface ExecucaoServidor {
  tipo: string;
  situacao: string;
  iniciadaEm: string;
  concluidaEm: string | null;
  matriculasLidas: number | null;
  divergencias: number | null;
}

export interface AtivacaoServidor {
  ativo: boolean;
  descricao: string;
}

export interface PainelIntegracaoServidor {
  ativacao: AtivacaoServidor;
  ultimaExecucao: ExecucaoServidor | null;
  execucoes: { total: number; comFalha: number; limitadas: number };
  eventos: { recebidos: number; processados: number; falhas: number };
  divergencias: { abertas: number; conferidas: number };
  matriculas: { total: number; releituraPendente: number };
}

/** Rótulo da situação da execução do conector (valores gravados inalterados). */
export function situacaoExecucao(s: string | undefined): string {
  return s === "em_dia"
    ? "Em dia"
    : s === "em_reconciliacao"
      ? "Em reconciliação"
      : s === "limitada_429"
        ? "Limitada pelo Emusys (429)"
        : s === "falha"
          ? "Falha"
          : "Sem execução registrada";
}

export interface MatriculaServidor {
  id: string;
  status: string | null;
  qtdContratos: number | null;
  disciplinas: number;
  dataPrevistaUltimaAula: string | null;
  dataEfetivaEncerramento: string | null;
  releituraPendente: boolean;
  lidaEm: string | null;
}

export interface VinculoTecnicoServidor {
  pessoaId: string;
  pessoaNome?: string;
  vinculo: { idExterno: string; situacao: string; criadoEm: string; agendaLidaEm: string | null } | null;
  matriculas: MatriculaServidor[];
  jornadas: { id: string; nucleoNome: string; disciplinaEmusysId: string | null; descricao?: string }[];
}

export interface RespostaVinculosServidor {
  comNomes: boolean;
  pessoas: VinculoTecnicoServidor[];
}

/** Referência técnica curta (nunca o nome): os 8 primeiros caracteres do id. */
export const referenciaCurta = (id: string) => id.slice(0, 8).toUpperCase();

/** Situação do vínculo para agrupar a T-02. */
export function grupoDoVinculo(v: VinculoTecnicoServidor): string {
  if (!v.vinculo) return "Sem identificador Emusys";
  return v.vinculo.situacao === "sem_correspondente" ? "Sem correspondente no Emusys" : "Com identificador Emusys";
}

export interface MatrizTecnicaServidor {
  instrumento: string;
  versao: number;
  versoes: number;
  niveis: { title: string; columns: string[][] }[];
  referencia: string | null;
  decisorNome: string;
  publicadaEm: string;
}

export interface PainelFuncionamentoServidor {
  banco: "ok" | "indisponivel" | "nao-configurado";
  horaServidor: string | null;
  ativacao: AtivacaoServidor;
  ultimaExecucao: ExecucaoServidor | null;
  chamados: { total: number; aguardando: number; emAndamento: number; resolvidos: number };
}

// ------------------------------------------------------------------ Chamados

export interface EventoChamadoServidor {
  acao: string;
  texto: string;
  situacaoDepois: string;
  origem: "tecnico" | "solicitante";
  autorNome: string;
  registradoEm: string;
}

export interface ChamadoServidor {
  id: string;
  area: string;
  solicitanteNome: string;
  proprio: boolean;
  assunto: string;
  tela: string;
  ocorrido: string;
  texto: string;
  situacao: string;
  versao: number;
  registradoEm: string;
  atualizadoEm: string;
  eventos: EventoChamadoServidor[];
  /**
   * Complementos de chamados antigos do protótipo (antes do servidor), só
   * exibição. O servidor não os envia: cada complemento novo é um evento.
   */
  complements?: string[];
}

export interface RespostaChamadosServidor {
  podeResponder: boolean;
  chamados: ChamadoServidor[];
}

/**
 * Chamado no formato que as telas do protótipo já usam (`kind`, `screen`,
 * `state`, `history`…), para manter a mesma composição.
 */
export function chamadoComoTicket(c: ChamadoServidor): Record<string, unknown> {
  return {
    id: c.id,
    requester: c.area,
    author: c.solicitanteNome,
    proprio: c.proprio,
    kind: c.assunto,
    screen: c.tela,
    occurredAt: c.ocorrido,
    text: c.texto,
    state: c.situacao,
    version: c.versao,
    at: c.registradoEm,
    updatedAt: c.atualizadoEm,
    ...(c.complements ? { complements: c.complements } : {}),
    history: c.eventos.map((e) => ({
      text: e.texto,
      author: e.autorNome,
      at: e.registradoEm,
      state: e.situacaoDepois,
      action: e.acao,
    })),
  };
}

/** Situações em que o chamado ainda espera a análise técnica. */
export const CHAMADO_AGUARDANDO = ["Aguardando análise técnica"];
