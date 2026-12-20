/**
 * INT-01 · Conector Emusys: tipos.
 *
 * Estruturas conferidas na documentação pública da API 1.8.3
 * (emusys.gitbook.io/emusys/api-emusys, 02/12/2026). O uso real depende da
 * ativação (`ativacao.ts`): produção, autorização registrada e credencial.
 *
 * Duas famílias de tipos:
 * - `Bruto*`: o que o fornecedor devolve. Só os campos usados estão nomeados;
 *   o resto é **descartado** pela minimização (lista de permissão).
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
 * mapeamento institucional disciplina → modalidade (IM1, IM2, IM3, regular ou
 * não contemplada; PDV-06 e D-PD-25, adendo de 03/12/2026). O núcleo é
 * classificado por matrícula, nunca pela disciplina inteira. */
export interface DisciplinaMinimizada {
  disciplinaId: string;
  /** Modalidade informada pelo fornecedor (individual ou turma). */
  tipo: string | null;
  /** Professor da disciplina no Emusys: **indício**, nunca titularidade. */
  idProfessorIndicio: string | null;
  /** `contrato_atual.disciplinas[].nome`: nome da disciplina, usado só na
   * planilha do mapeamento (G-03). Ausente quando o fornecedor não informa.
   * Não é gravado com a matrícula. */
  nome?: string;
}

/** Responsável da matrícula: sempre o contratante (PDV-03). Nunca é
 * responsável legal. Contatos ficam fora até a análise jurídica (C-02). */
export interface ResponsavelFinanceiroMinimizado {
  papel: "responsavel_financeiro_contratante";
  nome: string | null;
}

export type MotivoInativa = "interrompida" | "concluida";

export type StatusMatricula = "ativa" | "inativa" | "trancada";

export interface MatriculaMinimizada {
  /** Id da matrícula no Emusys (`id` em GET /matriculas; `matricula.matricula_id`
   * nos webhooks). Não é id de contrato, de pessoa nem de Jornada. */
  idMatricula: string;
  status: StatusMatricula | null;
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
  /** Data de nascimento do aluno (AAAA-MM-DD), usada **só em memória** para a
   * classificação inicial e a referência de transição (D-PD-25, adendo de
   * 03/12/2026). Nunca é gravada. `null` quando ausente ou inválida. */
  nascimento: string | null;
}

export interface ProfessorMinimizado {
  /** Vínculo de integração do Profissional (EN-05, EN-34). */
  idProfessor: string;
  nome: string | null;
}

/** Ocorrência de aula (EN-10). O professor da aula não define titularidade. */
export interface AulaMinimizada {
  idAluno: IdPessoaEmusys;
  /** `id` da aula no Emusys (chave da ocorrência na agenda); `null` sem id. */
  idAula: string | null;
  /** `data_hora_fim`, quando informado. */
  dataFim: string | null;
  /** `curso_id` nas aulas refere-se à disciplina (resposta oficial, item 2). */
  disciplinaId: string | null;
  /** `curso_nome` nas aulas: nome da disciplina (usado só na planilha do
   * mapeamento, G-03; nunca classifica núcleo). */
  disciplinaNome: string | null;
  tipo: string | null;
  /** `data_hora_inicio`. */
  data: string | null;
  /** Aula cancelada não serve de indício de professor. */
  cancelada: boolean;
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

/** Webhooks de matrícula documentados (1.8.3, conferidos em 02/12/2026) e,
 * desde 20/12/2026 (BC-D-04), `aula_cancelada`, que dispara a releitura da
 * agenda da pessoa. Os de lead, aula experimental e contrato não interessam
 * ao Portal e não têm rota. */
export type TipoWebhook =
  | "matricula_nova"
  | "matricula_alterada"
  | "matricula_finalizacao"
  | "matricula_renovacao"
  | "matricula_trancamento"
  | "matricula_excluida"
  | "matricula_aviso_previo_adicionado"
  | "matricula_aviso_previo_editado"
  | "matricula_aviso_previo_removido"
  | "aula_cancelada";
