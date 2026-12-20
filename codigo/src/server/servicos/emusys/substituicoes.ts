/**
 * BC-C-05 · Substituição pontual reconhecida pela agenda do Emusys.
 *
 * Decisão da Direção de 20/12/2026 (`docs/DECISAO-DADOS-REAIS-PRODUCAO.md`,
 * "Complemento: titularidade a partir do Emusys"): quando uma aula do Emusys
 * é dada por outro professor e o professor da disciplina na matrícula continua
 * o titular, a sincronização registra sozinha a substituição nas datas dessas
 * aulas. O Emusys não marca substituição: o Portal a deduz e registra a
 * dedução na auditoria, com a origem "emusys". Somente leitura no Emusys.
 *
 * Para cada aula (pessoa + disciplina = Jornada):
 * 1. o professor da aula é traduzido para o profissional do Portal (vínculo);
 *    sem vínculo, ou aula de turma/ensaio com mais de um professor: nada é
 *    registrado e a divergência segue na C-10;
 * 2. compara-se com o TITULAR DO PORTAL vigente na data da aula. Só vale se o
 *    professor da disciplina na matrícula ainda é esse titular; se o professor
 *    do contrato mudou, é troca definitiva (BC-D-02), não substituição;
 * 3. registra por `registrarTransicao` (tipo substituição, início = fim = data
 *    da aula, origem "emusys"), com chave `emusys-sub:<idAula>:<idProfessor>:<n>`
 *    (n = períodos anteriores dessa aula e desse professor): idempotente, e o
 *    retorno do substituto depois de outro (A → B → A) gera novo registro;
 *    o que a Coordenação desfez não volta;
 * 4. se a releitura mostra a aula cancelada, ou dada pelo titular, ou por
 *    outro professor, a substituição de origem Emusys é desfeita (período
 *    mantido no histórico, `substituicao_cancelada`);
 * 5. substituição já registrada à mão para o mesmo dia não é duplicada nem
 *    desfeita: só as de origem "emusys" são tocadas.
 *
 * Autoria: Direção vigente (`decisorDaDirecao`); sem ela, nada é feito.
 */
import type pg from "pg";
import { ErroServico } from "../../erros.ts";
import {
  cancelarSubstituicaoEmusys,
  registrarTransicao,
  SUBSTITUICAO,
} from "../titularidade.ts";
import { partesDataHora } from "./agenda.ts";
import { decisorDaDirecao, type AtorSincronizacao } from "./criacao-automatica.ts";
import type { AulaMinimizada, MatriculaMinimizada } from "./tipos.ts";

export const MOTIVO_SUBSTITUICAO_EMUSYS = "Substituição registrada na agenda do Emusys";

export interface ResultadoSubstituicoes {
  executado: boolean;
  registradas: number;
  desfeitas: number;
  /** Pedidos que o servidor recusou (ficam como divergência na C-10). */
  recusadas: number;
}

interface PeriodoEmusys {
  id: string;
  profissional_id: string;
  tipo: string;
}

export async function sincronizarSubstituicoes(
  db: pg.Pool,
  aulasPorPessoa: Map<string, AulaMinimizada[]>,
  matriculas: MatriculaMinimizada[],
  ator?: AtorSincronizacao,
): Promise<ResultadoSubstituicoes> {
  const r: ResultadoSubstituicoes = { executado: false, registradas: 0, desfeitas: 0, recusadas: 0 };
  const decisor = await decisorDaDirecao(db, ator?.profissionalId);
  if (!decisor) return r;
  r.executado = true;
  const porDecisor = { profissionalId: decisor };

  const profissionalDe = async (idExterno: string | null) =>
    idExterno
      ? ((
          await db.query<{ profissional_id: string }>(
            `SELECT profissional_id FROM vinculo_integracao
              WHERE tipo = 'profissional' AND id_externo = $1 AND profissional_id IS NOT NULL LIMIT 1`,
            [idExterno],
          )
        ).rows[0]?.profissional_id ?? null)
      : null;

  for (const [idPessoa, aulas] of aulasPorPessoa) {
    const ativas = matriculas.filter((m) => m.idPessoa === idPessoa && m.status === "ativa");
    for (const a of aulas) {
      const quando = partesDataHora(a.data);
      if (!a.idAula || !a.disciplinaId || !quando) continue;
      const jornada = (
        await db.query<{ id: string }>(
          `SELECT j.id FROM jornada j
             JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
            WHERE v.id_externo = $1 AND j.disciplina_emusys_id = $2
            ORDER BY j.criado_em LIMIT 1`,
          [idPessoa, a.disciplinaId],
        )
      ).rows[0];
      if (!jornada) continue;

      const existentes = (
        await db.query<PeriodoEmusys>(
          `SELECT id, profissional_id, tipo FROM periodo_titularidade
            WHERE jornada_id = $1 AND origem = 'emusys' AND origem_ref = $2 AND tipo = 'substituicao'`,
          [jornada.id, a.idAula],
        )
      ).rows;
      const desfazer = async (p: PeriodoEmusys, motivo: "aula_cancelada" | "professor_da_aula_mudou") => {
        try {
          const c = await cancelarSubstituicaoEmusys(db, porDecisor, { periodoId: p.id, motivo });
          if (!c.repetida) r.desfeitas++;
        } catch (e) {
          if (!(e instanceof ErroServico)) throw e;
          r.recusadas++;
        }
      };

      // Aula cancelada na releitura: desfaz o que dela veio.
      if (a.cancelada) {
        for (const p of existentes) await desfazer(p, "aula_cancelada");
        continue;
      }

      const profAula = await profissionalDe(a.idProfessorDaAula);
      const umProfessor = !!a.idProfessorDaAula && a.idsProfessoresAdicionais.length === 0;
      // Mudou para turma com vários professores ou outro professor: o anterior não vale mais.
      for (const p of existentes)
        if (!umProfessor || p.profissional_id !== profAula) await desfazer(p, "professor_da_aula_mudou");
      if (!umProfessor || !profAula) continue;

      const titular = (
        await db.query<{ profissional_id: string; id_externo: string | null }>(
          `SELECT t.profissional_id, vp.id_externo
             FROM periodo_titularidade t
             LEFT JOIN vinculo_integracao vp ON vp.tipo = 'profissional' AND vp.profissional_id = t.profissional_id
            WHERE t.jornada_id = $1 AND t.tipo = 'titular'
              AND t.inicio <= $2::date AND (t.fim IS NULL OR t.fim >= $2::date)
            ORDER BY t.inicio DESC LIMIT 1`,
          [jornada.id, quando.data],
        )
      ).rows[0];
      if (!titular || titular.profissional_id === profAula) continue;
      // Troca definitiva é do BC-D-02: o professor do contrato não é o titular.
      const contrato = ativas
        .flatMap((m) => m.disciplinas)
        .find((d) => d.disciplinaId === a.disciplinaId)?.idProfessorIndicio;
      if (!contrato || contrato !== titular.id_externo) continue;

      // Já existe substituição (registrada à mão ou por esta aula) cobrindo o dia.
      const coberta = await db.query(
        `SELECT 1 FROM periodo_titularidade
          WHERE jornada_id = $1 AND tipo = 'substituicao' AND inicio <= $2::date AND fim >= $2::date LIMIT 1`,
        [jornada.id, quando.data],
      );
      if (coberta.rowCount) continue;

      // Chave com contador: o retorno de A depois de B (A → B → A) gera novo registro.
      // O que a Coordenação desfez não volta.
      const anteriores = (
        await db.query<{ tipo: string; cancelada_motivo: string | null }>(
          `SELECT tipo, cancelada_motivo FROM periodo_titularidade
            WHERE jornada_id = $1 AND origem = 'emusys' AND origem_ref = $2 AND profissional_id = $3
            ORDER BY registrado_em DESC`,
          [jornada.id, a.idAula, profAula],
        )
      ).rows;
      if (anteriores[0]?.cancelada_motivo === "coordenacao") continue;
      try {
        const versao = (await db.query<{ versao: number }>(`SELECT versao FROM jornada WHERE id = $1`, [jornada.id]))
          .rows[0].versao;
        const res = await registrarTransicao(db, porDecisor, {
          jornadaId: jornada.id,
          versaoEsperada: versao,
          chaveOperacao: `emusys-sub:${a.idAula}:${a.idProfessorDaAula}:${anteriores.length}`,
          tipo: SUBSTITUICAO,
          profissionalId: profAula,
          inicio: quando.data,
          fim: quando.data,
          motivo: MOTIVO_SUBSTITUICAO_EMUSYS,
          origemExterna: "emusys",
          origemRef: a.idAula,
        });
        if (!res.repetida) r.registradas++;
      } catch (e) {
        if (!(e instanceof ErroServico)) throw e;
        r.recusadas++;
      }
    }
  }
  return r;
}
