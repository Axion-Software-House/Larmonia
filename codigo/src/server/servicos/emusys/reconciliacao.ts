/**
 * INT-01 · Reconciliação por releitura.
 *
 * Não há consulta incremental: reconcilia-se relendo `GET /matriculas`. O
 * resultado são **divergências para conferência humana** (C-10). Nada é
 * gravado no Emusys nem alterado automaticamente no Portal:
 * - titularidade oficial é do Portal (PDV-02; carga inicial conferida ou C-14);
 *   o professor da disciplina e o professor da aula são só indícios;
 * - disciplina → núcleo e etapa vem do mapeamento institucional (PDV-06),
 *   nunca do nome da disciplina nem da idade;
 * - pessoa excluída no Emusys: o vínculo fica sem correspondente e o
 *   histórico do Portal é preservado.
 */
import type { ConectorEmusys } from "./cliente.ts";
import type {
  AulaMinimizada,
  IdPessoaEmusys,
  MatriculaMinimizada,
  SituacaoSincronizacao,
} from "./tipos.ts";

/** Leituras do Portal de que a reconciliação precisa (somente leitura). */
export interface LeituraPortal {
  /** Ids de pessoa do Emusys com vínculo de integração no Portal (EN-34). */
  vinculosPessoa(): Promise<IdPessoaEmusys[]>;
  /**
   * Id Emusys do titular registrado no Portal para a Jornada dessa pessoa
   * nessa disciplina. `undefined`: sem Jornada correspondente. `null`: Jornada
   * sem titular com vínculo de integração.
   */
  titularRegistrado(
    idPessoa: IdPessoaEmusys,
    disciplinaId: string,
  ): Promise<string | null | undefined>;
  /** Mapeamento institucional controlado. `null` quando não mapeada. */
  mapeamentoDisciplina(
    disciplinaId: string,
    tipo: string | null,
  ): Promise<{ nucleoId: string; etapa: string } | null>;
}

export type Divergencia =
  | {
      tipo: "professor_disciplina_diverge_do_titular";
      /** Tipo existente na P-14/C-10. */
      tipoC10: "Professor vinculado";
      idPessoa: IdPessoaEmusys;
      disciplinaId: string;
      idProfessorIndicio: string | null;
      idTitularPortal: string | null;
    }
  | {
      tipo: "professor_da_aula_diverge_da_disciplina";
      tipoC10: "Professor vinculado";
      idPessoa: IdPessoaEmusys;
      disciplinaId: string;
      idProfessorDaAula: string;
      idProfessorIndicio: string;
    }
  | {
      tipo: "disciplina_sem_mapeamento_institucional";
      idPessoa: IdPessoaEmusys;
      disciplinaId: string;
    }
  | { tipo: "vinculo_sem_correspondente"; idPessoa: IdPessoaEmusys };

export interface ResultadoReconciliacao {
  situacao: SituacaoSincronizacao;
  matriculasLidas: number;
  divergencias: Divergencia[];
}

/** Compara matrículas minimizadas com o Portal. Função de leitura. */
export async function compararMatriculas(
  matriculas: MatriculaMinimizada[],
  portal: LeituraPortal,
): Promise<Divergencia[]> {
  const out: Divergencia[] = [];
  const presentes = new Set(matriculas.map((m) => m.idPessoa));

  for (const m of matriculas) {
    for (const d of m.disciplinas) {
      if (!(await portal.mapeamentoDisciplina(d.disciplinaId, d.tipo)))
        out.push({
          tipo: "disciplina_sem_mapeamento_institucional",
          idPessoa: m.idPessoa,
          disciplinaId: d.disciplinaId,
        });
      const titular = await portal.titularRegistrado(
        m.idPessoa,
        d.disciplinaId,
      );
      if (titular === undefined) continue; // sem Jornada: nada a comparar
      if (titular !== d.idProfessorIndicio)
        out.push({
          tipo: "professor_disciplina_diverge_do_titular",
          tipoC10: "Professor vinculado",
          idPessoa: m.idPessoa,
          disciplinaId: d.disciplinaId,
          idProfessorIndicio: d.idProfessorIndicio,
          idTitularPortal: titular,
        });
    }
  }
  for (const idPessoa of await portal.vinculosPessoa())
    if (!presentes.has(idPessoa))
      out.push({ tipo: "vinculo_sem_correspondente", idPessoa });
  return out;
}

/** Professor da aula diferente do professor da disciplina: indício (C-10),
 * por exemplo de substituição. Não define titularidade. */
export function indiciosDeAulas(
  matricula: MatriculaMinimizada,
  aulas: AulaMinimizada[],
): Divergencia[] {
  const out: Divergencia[] = [];
  const vistos = new Set<string>();
  for (const a of aulas) {
    if (a.idAluno !== matricula.idPessoa || !a.idProfessorDaAula || a.cancelada)
      continue;
    const d = matricula.disciplinas.find(
      (x) => x.disciplinaId === a.disciplinaId,
    );
    if (!d?.idProfessorIndicio || d.idProfessorIndicio === a.idProfessorDaAula)
      continue;
    const k = d.disciplinaId + "|" + a.idProfessorDaAula;
    if (vistos.has(k)) continue;
    vistos.add(k);
    out.push({
      tipo: "professor_da_aula_diverge_da_disciplina",
      tipoC10: "Professor vinculado",
      idPessoa: matricula.idPessoa,
      disciplinaId: d.disciplinaId,
      idProfessorDaAula: a.idProfessorDaAula,
      idProfessorIndicio: d.idProfessorIndicio,
    });
  }
  return out;
}

/**
 * Releitura completa. `aoMudarSituacao` permite expor "em_reconciliacao"
 * durante a execução. Se o limite do fornecedor esgotar, a situação final é
 * "limitada_429" e o erro E-TMP é propagado (reprocessável depois).
 */
export async function reconciliar(
  conector: ConectorEmusys,
  portal: LeituraPortal,
  aoMudarSituacao?: (s: SituacaoSincronizacao) => void,
): Promise<ResultadoReconciliacao> {
  aoMudarSituacao?.("em_reconciliacao");
  try {
    const matriculas = await conector.listarMatriculas();
    const divergencias = await compararMatriculas(matriculas, portal);
    aoMudarSituacao?.("em_dia");
    return {
      situacao: "em_dia",
      matriculasLidas: matriculas.length,
      divergencias,
    };
  } catch (e) {
    aoMudarSituacao?.(
      conector.situacaoLimite() === "limitada_429"
        ? "limitada_429"
        : "em_reconciliacao",
    );
    throw e;
  }
}
