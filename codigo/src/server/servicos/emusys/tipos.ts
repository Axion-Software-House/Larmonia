/**
 * INT-01 · Conector Emusys: tipos (PROTÓTIPO, sem autorização de fase).
 *
 * Trabalho preparatório: não declara fase nem homologação, não conecta ao
 * Emusys e não usa credencial real (AGENTS.md, regra 6; INT-01 §14). Só roda
 * contra o simulador com dados sintéticos.
 *
 * Duas famílias de tipos:
 * - `Bruto*`: o que o fornecedor devolve. Só os campos que a resposta oficial
 *   (INT_EMUSYS_RESPOSTA_OFICIAL.md) cita estão nomeados; o resto é
 *   desconhecido e **descartado** pela minimização (lista de permissão). A
 *   estrutura exata precisa ser conferida na documentação 1.8.3 antes de
 *   qualquer uso real.
 * - `*Minimizada` / `*Minimizado`: o único formato que chega ao Portal.
 *   Sem CPF, endereço, dados financeiros, `lead_id` ou payload completo.
 */

/** Identificador da pessoa no Emusys (aluno.id = id_aluno = pessoa_id). */
export type IdPessoaEmusys = string;

// ---------------------------------------------------------------------------
// Formato bruto (entrada do fornecedor; nunca sai do conector)
// ---------------------------------------------------------------------------

export type Bruto = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Modelo minimizado (saída para o Portal)
// ---------------------------------------------------------------------------

/** Disciplina do contrato vigente. `disciplinaId` e `tipo` alimentam o
 * mapeamento institucional disciplina → núcleo e etapa (PDV-06); nunca por
 * nome ou idade. */
export interface DisciplinaMinimizada {
  disciplinaId: string;
  /** Modalidade informada pelo fornecedor (individual ou turma). */
  tipo: string | null;
  /** Professor da disciplina no Emusys: **indício**, nunca titularidade. */
  idProfessorIndicio: string | null;
}

/** Responsável da matrícula: sempre o contratante (PDV-03). Nunca é
 * responsável legal. Contatos ficam fora até a análise jurídica (C-02). */
export interface ResponsavelFinanceiroMinimizado {
  papel: "responsavel_financeiro_contratante";
  nome: string | null;
}

export type MotivoInativa = "interrompida" | "concluida";

export interface MatriculaMinimizada {
  /** Vínculo de integração da Pessoa (EN-01, EN-34). Não é id de matrícula,
   * contrato nem Jornada. */
  idPessoa: IdPessoaEmusys;
  nomeAluno: string | null;
  disciplinas: DisciplinaMinimizada[];
  /** Contagem de contratos (`qtd_contratos`); sem contratos anteriores. */
  qtdContratos: number | null;
  /** Situação administrativa. `null` quando ativa ou não informada. */
  motivoInativa: MotivoInativa | null;
  /** `contrato_atual.data_original_ultima_aula`: data **prevista**, nunca a
   * data efetiva de encerramento (a efetiva vem só do webhook). */
  dataPrevistaUltimaAula: string | null;
  responsavel: ResponsavelFinanceiroMinimizado | null;
}

export interface ProfessorMinimizado {
  /** Vínculo de integração do Profissional (EN-05, EN-34). */
  idProfessor: string;
  nome: string | null;
}

/** Ocorrência de aula (EN-10). O professor da aula não define titularidade. */
export interface AulaMinimizada {
  idAluno: IdPessoaEmusys;
  /** `curso_id` nas aulas refere-se à disciplina (resposta oficial, item 2). */
  disciplinaId: string | null;
  tipo: string | null;
  data: string | null;
  /** `professores[0]`: quem ministrou. */
  idProfessorDaAula: string | null;
  /** Professores seguintes (turmas): adicionais. */
  idsProfessoresAdicionais: string[];
}

/** `GET /instrumentos`: lista da escola, não o instrumento da disciplina. */
export interface InstrumentoEscola {
  id: string;
  nome: string | null;
}

// ---------------------------------------------------------------------------
// Estados (INT-01 §6; E7A v1.6, "Eventos de integração")
// ---------------------------------------------------------------------------

export type SituacaoEvento =
  | "recebido"
  | "processado"
  | "duplicado"
  | "falha_reprocessavel";

export type SituacaoSincronizacao =
  | "em_dia"
  | "em_reconciliacao"
  | "limitada_429";

/** Webhooks citados na resposta oficial. Outros documentados podem ser
 * acrescentados só depois de conferidos na documentação. */
export type TipoWebhook =
  | "matricula_alterada"
  | "matricula_finalizacao"
  | "matricula_renovacao";
