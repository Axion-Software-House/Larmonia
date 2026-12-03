/**
 * INT-01 · Reconciliação por releitura.
 *
 * Não há consulta incremental: reconcilia-se relendo `GET /matriculas`. O
 * resultado são **divergências para conferência humana** (C-10). Nada é
 * gravado no Emusys nem alterado automaticamente no Portal:
 * - titularidade oficial é do Portal (PDV-02; carga inicial conferida ou C-14);
 *   o professor da disciplina e o professor da aula são só indícios;
 * - disciplina → modalidade vem do mapeamento institucional (PDV-06); o
 *   núcleo é da Jornada e nunca é reescrito pela releitura (D-PD-25, adendo
 *   de 03/12/2026: a sincronização não sobrescreve a etapa validada);
 * - idade de referência da etapa seguinte atingida: só **sinal** para a
 *   Coordenação (C-05/C-10), nunca transição automática. Depois que a
 *   Coordenação registra permanência ou transição para a etapa atual, o sinal
 *   não volta;
 * - pessoa excluída no Emusys: o vínculo fica sem correspondente e o
 *   histórico do Portal é preservado.
 */
import type { Modalidade } from "../../../domain/classificacao-curricular.ts";
import { referenciaAtingida } from "../../../domain/classificacao-curricular.ts";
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
  /** Modalidade do mapeamento institucional vigente. `null` quando não mapeada. */
  mapeamentoDisciplina(
    disciplinaId: string,
    tipo: string | null,
  ): Promise<Modalidade | null>;
  /**
   * Núcleo e etapa vigentes da Jornada dessa pessoa nessa disciplina, e se a
   * Coordenação já decidiu (permanência ou transição) sobre a etapa atual.
   * `undefined`: sem Jornada correspondente.
   */
  jornadaCurricular?(
    idPessoa: IdPessoaEmusys,
    disciplinaId: string,
  ): Promise<JornadaCurricular | undefined>;
}

export interface JornadaCurricular {
  jornadaId: string;
  nucleoId: string;
  etapa: string | null;
  decisaoRegistrada: boolean;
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
  | { tipo: "vinculo_sem_correspondente"; idPessoa: IdPessoaEmusys }
  | {
      /** D-PD-25: sinal para a Coordenação; não muda núcleo nem etapa. */
      tipo: "idade_referencia_atingida";
      idPessoa: IdPessoaEmusys;
      disciplinaId: string;
      jornadaId: string;
      nucleoReferencia: string;
      etapaReferencia: string | null;
    };

export interface ResultadoReconciliacao {
  situacao: SituacaoSincronizacao;
  matriculasLidas: number;
  divergencias: Divergencia[];
}

/** Compara matrículas minimizadas com o Portal. Função de leitura. */
export async function compararMatriculas(
  matriculas: MatriculaMinimizada[],
  portal: LeituraPortal,
  /** Data de hoje (AAAA-MM-DD, relógio do servidor), para a referência de idade. */
  hoje?: string,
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
      if (hoje && portal.jornadaCurricular) {
        const j = await portal.jornadaCurricular(m.idPessoa, d.disciplinaId);
        const ref =
          j && !j.decisaoRegistrada
            ? referenciaAtingida(j.nucleoId, j.etapa, m.nascimento, hoje)
            : null;
        if (j && ref)
          out.push({
            tipo: "idade_referencia_atingida",
            idPessoa: m.idPessoa,
            disciplinaId: d.disciplinaId,
            jornadaId: j.jornadaId,
            nucleoReferencia: ref.nucleoId,
            etapaReferencia: ref.etapa,
          });
      }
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
