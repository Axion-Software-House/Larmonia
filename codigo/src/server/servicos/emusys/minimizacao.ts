/**
 * INT-01 · Minimização antes de persistir (PROTÓTIPO).
 *
 * Lista de permissão: só os campos nomeados aqui saem do conector. Qualquer
 * outro campo (CPF, endereço, dados financeiros, `lead_id`, campos novos ou
 * desconhecidos) é descartado por construção, sem precisar ser listado.
 *
 * Nomes de campos conforme a resposta oficial do fornecedor. Onde a resposta
 * não detalha a estrutura (por exemplo, o campo de data da aula), o nome é
 * provisório e precisa de conferência na documentação 1.8.3 antes do uso
 * real (marcado com "CONFERIR").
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
} from "./tipos.ts";

const obj = (v: unknown): Bruto =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Bruto) : {};
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const id = (v: unknown): string | null =>
  typeof v === "string" && v.trim()
    ? v.trim()
    : typeof v === "number" && Number.isFinite(v)
      ? String(v)
      : null;
const texto = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;
const inteiro = (v: unknown): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null;

function motivo(v: unknown): MotivoInativa | null {
  const t = texto(v)?.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (!t) return null;
  if (t.startsWith("interromp")) return "interrompida";
  if (t.startsWith("conclu")) return "concluida";
  return null;
}

function disciplina(d: unknown): DisciplinaMinimizada | null {
  const b = obj(d);
  const disciplinaId = id(b.disciplina_id);
  if (!disciplinaId) return null;
  return {
    disciplinaId,
    tipo: texto(b.tipo),
    idProfessorIndicio: id(b.id_professor),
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

/** Uma matrícula de `GET /matriculas`. Devolve `null` sem id da pessoa. */
export function minimizarMatricula(bruta: unknown): MatriculaMinimizada | null {
  const b = obj(bruta);
  const aluno = obj(b.aluno);
  const idPessoa = id(aluno.id);
  if (!idPessoa) return null;
  const contrato = obj(b.contrato_atual);
  return {
    idPessoa,
    nomeAluno: texto(aluno.nome),
    disciplinas: lista(contrato.disciplinas)
      .map(disciplina)
      .filter((d): d is DisciplinaMinimizada => d !== null),
    qtdContratos: inteiro(b.qtd_contratos),
    motivoInativa: motivo(b.motivo_inativa),
    dataPrevistaUltimaAula: texto(contrato.data_original_ultima_aula),
    responsavel: responsavel(b.responsavel),
  };
}

export function minimizarProfessor(bruto: unknown): ProfessorMinimizado | null {
  const b = obj(bruto);
  const idProfessor = id(b.id);
  if (!idProfessor) return null;
  return { idProfessor, nome: texto(b.nome) };
}

export function minimizarAula(bruta: unknown): AulaMinimizada | null {
  const b = obj(bruta);
  const idAluno = id(b.id_aluno);
  if (!idAluno) return null;
  const profs = lista(b.professores)
    .map((p) => id(obj(p).id))
    .filter((p): p is string => p !== null);
  return {
    idAluno,
    disciplinaId: id(b.curso_id),
    tipo: texto(b.tipo),
    data: texto(b.data), // CONFERIR: nome do campo de data da aula.
    idProfessorDaAula: profs[0] ?? null,
    idsProfessoresAdicionais: profs.slice(1),
  };
}

export function minimizarInstrumento(bruto: unknown): InstrumentoEscola | null {
  const b = obj(bruto);
  const i = id(b.id);
  return i ? { id: i, nome: texto(b.nome) } : null;
}

/** Aplica `fn` a uma coleção; aceita lista direta ou `{ data: [...] }`
 * (CONFERIR o envelope real na documentação). Itens inválidos são omitidos. */
export function minimizarColecao<T>(
  corpo: unknown,
  fn: (x: unknown) => T | null,
): T[] {
  const itens = Array.isArray(corpo) ? corpo : lista(obj(corpo).data);
  return itens.map(fn).filter((x): x is T => x !== null);
}
