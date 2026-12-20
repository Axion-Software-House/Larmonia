/**
 * BC-D-01 · Sincronização com o Emusys disparada pelo Portal (Direção e
 * Coordenação). Reaproveita os passos do cron (vigências, eventos pendentes,
 * reconciliação), sempre SOMENTE LEITURA no Emusys.
 *
 * - Nunca duas ao mesmo tempo: trava de sessão no banco + execução em curso
 *   registrada em `execucao_conector`.
 * - `origem: "automatica"` (ao abrir a tela) respeita o intervalo mínimo;
 *   `origem: "manual"` (botão) pode forçar.
 * - Sem ativação do conector: estado "inativa", sem erro.
 */
import type pg from "pg";
import { erro, ErroServico } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { aplicarVigenciasDevidas } from "../transicao-curricular.ts";
import {
  criarConectorAutorizado,
  situacaoAtivacao,
  type AmbienteEmusys,
} from "./ativacao.ts";
import type { ConectorEmusys } from "./cliente.ts";
import { reprocessarEventosPendentes } from "./execucao-http.ts";
import { executarReconciliacao } from "./sincronizacao.ts";
import { CHAVE_TRAVA } from "./trava.ts";

export const INTERVALO_MINIMO_MINUTOS = 15;
/** Execução "em_reconciliacao" mais velha que isto é tida como abandonada. */
export const EXECUCAO_ABANDONADA_MINUTOS = 10;
const OPERACAO = "conector.emusys.sincronizacao";

export type OrigemSincronizacao = "manual" | "automatica";

export interface UltimaExecucao {
  iniciadaEm: string;
  concluidaEm: string | null;
  situacao: string;
  origem: "manual" | "automatica" | "agendada";
  /** Data e hora no fuso de Fortaleza, formatadas pelo banco. */
  rotulo: string;
}
export interface EstadoSincronizacao {
  ativa: boolean;
  emAndamento: boolean;
  /** Sem execução, ou a última começou há mais do intervalo mínimo (relógio do banco). */
  deveSincronizar: boolean;
  ultima: UltimaExecucao | null;
}
export type ResultadoSincronizacao =
  | { estado: "inativa" }
  | { estado: "em_andamento"; ultima: UltimaExecucao | null }
  | { estado: "recente"; ultima: UltimaExecucao | null }
  | {
      estado: "concluida";
      situacao: string;
      matriculasLidas: number;
      divergencias: number;
      ultima: UltimaExecucao | null;
    };

/** Só aceita exatamente "manual" ou "automatica"; o resto é E-VAL (422). */
export function validarOrigem(v: unknown): OrigemSincronizacao {
  if (v === "manual" || v === "automatica") return v;
  throw erro("E-VAL", "Origem da sincronização inválida.");
}

export function exigirDirecaoOuCoordenacao(s: SessaoPortal) {
  if (!s.competencias.some((c) => c === "direcao" || c === "coordenacao"))
    throw erro("E-PERM", "Acesso não autorizado.");
}

export async function estadoSincronizacao(
  db: pg.Pool,
  env: AmbienteEmusys,
): Promise<EstadoSincronizacao> {
  const r = await db.query<{
    iniciada: string;
    concluida: string | null;
    situacao: string;
    origem: string | null;
    em_andamento: boolean;
    recente: boolean;
    rotulo: string;
  }>(
    `SELECT e.iniciada_em::text AS iniciada, e.concluida_em::text AS concluida,
            e.situacao,
            (SELECT substr(a.operacao, length($1) + 2) FROM consultar_auditoria(5000) a
              WHERE a.operacao LIKE $1 || '.%' AND a.entidade_id = e.id::text LIMIT 1) AS origem,
            (e.situacao = 'em_reconciliacao'
              AND e.iniciada_em > now() - make_interval(mins => $2::int)) AS em_andamento,
            (e.iniciada_em > now() - make_interval(mins => $3::int)) AS recente,
            to_char(COALESCE(e.concluida_em, e.iniciada_em) AT TIME ZONE 'America/Fortaleza',
                    'DD/MM/YYYY HH24:MI') AS rotulo
       FROM execucao_conector e WHERE e.tipo = 'reconciliacao'
      ORDER BY e.iniciada_em DESC LIMIT 1`,
    [OPERACAO, EXECUCAO_ABANDONADA_MINUTOS, INTERVALO_MINIMO_MINUTOS],
  );
  const l = r.rows[0];
  return {
    ativa: situacaoAtivacao(env).ativo,
    emAndamento: l?.em_andamento ?? false,
    deveSincronizar: !l || (!l.recente && !l.em_andamento),
    ultima: l
      ? {
          iniciadaEm: l.iniciada,
          concluidaEm: l.concluida,
          situacao: l.situacao,
          rotulo: l.rotulo,
          origem: l.origem === "manual" || l.origem === "automatica" ? l.origem : "agendada",
        }
      : null,
  };
}

export async function sincronizarAgora(
  db: pg.Pool,
  env: AmbienteEmusys,
  sessao: SessaoPortal,
  origem: OrigemSincronizacao,
  /** Só para testes: conector simulado. Em produção vem da ativação. */
  conector?: ConectorEmusys,
): Promise<ResultadoSincronizacao> {
  exigirDirecaoOuCoordenacao(sessao);
  if (!conector && !situacaoAtivacao(env).ativo) return { estado: "inativa" };

  const cliente = await db.connect();
  try {
    const trava = (
      await cliente.query<{ ok: boolean }>(`SELECT pg_try_advisory_lock($1) AS ok`, [CHAVE_TRAVA])
    ).rows[0].ok;
    const antes = await estadoSincronizacao(db, env);
    if (!trava || antes.emAndamento)
      return { estado: "em_andamento", ultima: antes.ultima };
    if (origem === "automatica" && !antes.deveSincronizar)
      return { estado: "recente", ultima: antes.ultima };
    try {
      await aplicarVigenciasDevidas(db);
      await reprocessarEventosPendentes(db);
      const r = await executarReconciliacao(db, conector ?? criarConectorAutorizado(env), {
        incluirAulas: true,
        ator: { contaId: sessao.contaId, profissionalId: sessao.profissionalId },
      });
      await db.query(
        `SELECT registrar_auditoria($1, $2, 'execucao_conector', $3, NULL, NULL, 'A', $4)`,
        [sessao.contaId, `${OPERACAO}.${origem}`, r.execucaoId, JSON.stringify({ origem })],
      );
      const depois = await estadoSincronizacao(db, env);
      return {
        estado: "concluida",
        situacao: r.situacao,
        matriculasLidas: r.matriculasLidas,
        divergencias: r.divergencias,
        ultima: depois.ultima,
      };
    } catch (e) {
      if (e instanceof ErroServico && e.codigo === "E-PERM") throw e;
      throw erro("E-TMP", "Não foi possível sincronizar com o Emusys agora.");
    }
  } finally {
    await cliente
      .query(`SELECT pg_advisory_unlock($1)`, [CHAVE_TRAVA])
      .catch(() => undefined);
    cliente.release();
  }
}
