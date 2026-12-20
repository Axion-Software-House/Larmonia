/**
 * INT-01 · Divergências para a C-10 (INT-01 §7: Coordenação e Direção veem
 * divergências; E5 v1.6).
 *
 * Autorização no servidor, negando por padrão:
 * - Direção: todas;
 * - Coordenação: só as de pessoas com Jornada em núcleo atribuído a ela
 *   (atribuição vigente); a de disciplina sem mapeamento institucional é
 *   configuração (PDV-06) e fica com a Direção. A matrícula sem
 *   classificação curricular (D-PD-25, adendo de 03/12/2026) ainda não tem
 *   Jornada nem núcleo: aparece para toda a Coordenação, para análise;
 * - demais perfis: E-PERM, sem revelar se há divergências (RQ-30).
 * A sessão já passou por `exigirSessao` (conta ativa e, quando exigido,
 * segundo fator).
 */
import type pg from "pg";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";

export interface DivergenciaListada {
  id: string;
  tipo: string;
  /** Rótulo da C-10 (P-14), quando o tipo tem um. */
  tipoC10: string | null;
  referencias: Record<string, unknown>;
  /** Pessoa do Portal ligada ao id do Emusys, quando houver vínculo. */
  pessoaId: string | null;
  situacao: "aberta" | "conferida";
  detectadaEm: string;
  ultimaDeteccaoEm: string;
}

const ROTULO_C10: Record<string, string> = {
  professor_disciplina_diverge_do_titular: "Professor vinculado",
  professor_da_aula_diverge_da_disciplina: "Professor vinculado",
};

export async function listarDivergencias(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<DivergenciaListada[]> {
  const direcao = sessao.competencias.includes("direcao");
  const coordenacao = sessao.competencias.includes("coordenacao");
  if (!direcao && !coordenacao)
    throw erro("E-PERM", "Você não tem acesso a esta consulta.");
  const r = await db.query<{
    id: string;
    tipo: string;
    referencias: Record<string, unknown>;
    pessoa_id: string | null;
    situacao: "aberta" | "conferida";
    detectada_em: Date;
    ultima_deteccao_em: Date;
  }>(
    `SELECT d.id, d.tipo, d.referencias, v.pessoa_id, d.situacao, d.detectada_em, d.ultima_deteccao_em
       FROM divergencia_integracao d
       LEFT JOIN vinculo_integracao v
         ON v.tipo = 'pessoa' AND v.id_externo = d.referencias->>'idPessoa'
      WHERE d.situacao = 'aberta'
        AND ($1::boolean OR d.tipo = 'classificacao_curricular_pendente' OR (
              d.tipo <> 'disciplina_sem_mapeamento_institucional'
          AND EXISTS (
            SELECT 1 FROM jornada j
              JOIN atribuicao_nucleo a ON a.nucleo_id = j.nucleo_id
             WHERE j.pessoa_id = v.pessoa_id AND a.profissional_id = $2
               AND a.inicio <= larmonia_hoje() AND (a.fim IS NULL OR a.fim >= larmonia_hoje()))))
      ORDER BY d.detectada_em, d.id`,
    [direcao, sessao.profissionalId],
  );
  return r.rows.map((x) => ({
    id: x.id,
    tipo: x.tipo,
    tipoC10: ROTULO_C10[x.tipo] ?? null,
    referencias: x.referencias,
    pessoaId: x.pessoa_id,
    situacao: x.situacao,
    detectadaEm: x.detectada_em.toISOString(),
    ultimaDeteccaoEm: x.ultima_deteccao_em.toISOString(),
  }));
}
