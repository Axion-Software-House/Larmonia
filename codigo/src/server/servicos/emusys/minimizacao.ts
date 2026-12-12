/**
 * INT-01 · Minimização antes de persistir.
 *
 * Lista de permissão: só os campos nomeados aqui saem do conector. Qualquer
 * outro campo (CPF, endereço, dados financeiros, contatos, `lead_id`, campos
 * personalizados, anotações, campos novos ou desconhecidos) é descartado por
 * construção, sem precisar ser listado.
 *
 * Estruturas conferidas na documentação pública 1.8.3 (02/12/2026):
 * - GET /matriculas: `{ items: Matricula[], paginacao }`, com `id`, `status`,
 *   `motivo_inativa`, `qtd_contratos`, `aluno.id`, `responsavel`,
 *   `contrato_atual.data_original_ultima_aula` e
 *   `contrato_atual.disciplinas[].{disciplina_id, tipo, id_professor, nome}`;
 * - GET /professores: `{ professores: [{ id, nome }] }`;
 * - GET /aulas: `{ items: Aula[], paginacao }`, com `curso_id` (disciplina),
 *   `tipo`, `cancelada`, `data_hora_inicio`, `professores[]` e `alunos[]`;
 * - GET /instrumentos: `{ instrumentos: [{ id, nome }] }`.
 *
 * Data de nascimento do aluno (D-PD-25, adendo de 03/12/2026): conferida na
 * especificação OpenAPI 1.8.3 do fornecedor em 12/12/2026 como
 * `aluno.data_nascimento` (`format: date`, ex.: `2010-05-15`). Nos webhooks o
 * nome é outro (`data_nascimento_aluno`), mas webhooks não são lidos para isso.
 * Os demais nomes de `CAMPOS_NASCIMENTO` ficam como tolerância, e DD/MM/AAAA
 * também é aceito. Sem campo válido, `nascimento` é `null` e a matrícula
 * regular fica para análise (nunca se classifica sem a idade). A data só é
 * usada em memória; não é gravada.
 */
import type {
  AulaMinimizada,
  Bruto,
  DisciplinaMinimizada,
  InstrumentoEscola,
  MatriculaMinimizada,
  MotivoInativa,
  ProfessorMinimizado,
  ResponsavelFinanceiroMinimizado,
  StatusMatricula,
} from "./tipos.ts";
import { normalizarData } from "../../../domain/classificacao-curricular.ts";

/** Campo de nascimento em `aluno`: `data_nascimento` (conferido na 1.8.3);
 * os demais são tolerância (D-PD-25). */
export const CAMPOS_NASCIMENTO = [
  "data_nascimento",
  "dt_nascimento",
  "nascimento",
  "data_de_nascimento",
] as const;

function nascimento(aluno: Bruto): string | null {
  for (const c of CAMPOS_NASCIMENTO) {
    const d = normalizarData(aluno[c]);
    if (d) return d;
  }
  return null;
}

export const obj = (v: unknown): Bruto =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Bruto) : {};
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const id = (v: unknown): string | null =>
  typeof v === "string" && v.trim()
    ? v.trim()
    : typeof v === "number" && Number.isFinite(v)
      ? String(v)
      : null;
const texto = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;
const inteiro = (v: unknown): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null;

export function motivo(v: unknown): MotivoInativa | null {
  const t = texto(v)?.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (!t) return null;
  if (t.startsWith("interromp")) return "interrompida";
  if (t.startsWith("conclu")) return "concluida";
  return null;
}

function status(v: unknown): StatusMatricula | null {
  const t = texto(v)?.toLowerCase();
  if (t === "finalizada") return "inativa"; // sinônimo documentado
  return t === "ativa" || t === "inativa" || t === "trancada" ? t : null;
}

function disciplina(d: unknown): DisciplinaMinimizada | null {
  const b = obj(d);
  const disciplinaId = id(b.disciplina_id);
  if (!disciplinaId) return null;
  const nome = texto(b.nome);
  return {
    disciplinaId,
    tipo: texto(b.tipo),
    idProfessorIndicio: id(b.id_professor),
    ...(nome ? { nome } : {}),
  };
}

function responsavel(v: unknown): ResponsavelFinanceiroMinimizado | null {
  if (v === undefined || v === null) return null;
  // Só o nome. Contatos de responsáveis dependem da análise jurídica (C-02,
  // D-PD-16) e ficam fora até lá. Documento, endereço e cobrança: descartados.
  return {
    papel: "responsavel_financeiro_contratante",
    nome: texto(obj(v).nome),
  };
}

/** Uma matrícula de `GET /matriculas`. Devolve `null` sem id da matrícula ou
 * da pessoa. */
export function minimizarMatricula(bruta: unknown): MatriculaMinimizada | null {
  const b = obj(bruta);
  const aluno = obj(b.aluno);
  const idPessoa = id(aluno.id);
  const idMatricula = id(b.id);
  if (!idPessoa || !idMatricula) return null;
  const contrato = obj(b.contrato_atual);
  return {
    idMatricula,
    status: status(b.status),
    idPessoa,
    nomeAluno: texto(aluno.nome),
    disciplinas: lista(contrato.disciplinas)
      .map(disciplina)
      .filter((d): d is DisciplinaMinimizada => d !== null),
    qtdContratos: inteiro(b.qtd_contratos),
    motivoInativa: motivo(b.motivo_inativa),
    dataPrevistaUltimaAula: texto(contrato.data_original_ultima_aula),
    responsavel: responsavel(b.responsavel),
    nascimento: nascimento(aluno),
  };
}

export function minimizarProfessor(bruto: unknown): ProfessorMinimizado | null {
  const b = obj(bruto);
  const idProfessor = id(b.id);
  if (!idProfessor) return null;
  return { idProfessor, nome: texto(b.nome) };
}

/** Uma aula de `GET /aulas` do ponto de vista de um aluno (`pessoaId`). A aula
 * só entra se o aluno estiver em `alunos[]`. */
export function minimizarAula(
  bruta: unknown,
  pessoaId: string,
): AulaMinimizada | null {
  const b = obj(bruta);
  const presente = lista(b.alunos).some(
    (a) => id(obj(a).id_aluno) === pessoaId,
  );
  if (!presente) return null;
  const profs = lista(b.professores)
    .map((p) => id(obj(p).id))
    .filter((p): p is string => p !== null);
  return {
    idAluno: pessoaId,
    idAula: id(b.id),
    dataFim: texto(b.data_hora_fim),
    disciplinaId: id(b.curso_id),
    disciplinaNome: texto(b.curso_nome),
    tipo: texto(b.tipo),
    data: texto(b.data_hora_inicio),
    cancelada: b.cancelada === true,
    idProfessorDaAula: profs[0] ?? null,
    idsProfessoresAdicionais: profs.slice(1),
  };
}

export function minimizarInstrumento(bruto: unknown): InstrumentoEscola | null {
  const b = obj(bruto);
  const i = id(b.id);
  return i ? { id: i, nome: texto(b.nome) } : null;
}

/** Itens de uma resposta: `items` (paginadas), a chave nomeada
 * (`professores`, `instrumentos`) ou lista direta. */
export function itensDe(corpo: unknown, chave = "items"): unknown[] {
  if (Array.isArray(corpo)) return corpo;
  return lista(obj(corpo)[chave]);
}

/** Próximo cursor da paginação, ou `null` quando não há mais páginas. */
export function proximoCursor(corpo: unknown): string | null {
  const p = obj(obj(corpo).paginacao);
  if (p.tem_mais !== true) return null;
  return texto(p.proximo_cursor);
}

/** Aplica `fn` a uma lista de itens, omitindo os inválidos. */
export function minimizarItens<T>(
  itens: unknown[],
  fn: (x: unknown) => T | null,
): T[] {
  return itens.map(fn).filter((x): x is T => x !== null);
}
