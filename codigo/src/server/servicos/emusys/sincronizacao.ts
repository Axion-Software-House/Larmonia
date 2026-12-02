/**
 * INT-01 · Execução da conciliação por releitura (adendo técnico, §4).
 *
 * Sem consulta incremental: relê `GET /matriculas` e, opcionalmente, as aulas
 * das pessoas vinculadas (uma chamada por pessoa, dentro do limite de 120
 * por minuto tratado pelo cliente). Resultado:
 * - matrícula minimizada gravada só para pessoas com vínculo (EN-03), sem
 *   nome, responsável, contatos ou financeiro;
 * - vínculo ausente no Emusys passa a "sem correspondente"; o histórico do
 *   Portal é preservado;
 * - divergências registradas para a C-10; nada muda automaticamente;
 * - execução registrada (EN-32) e auditada sem conteúdo pessoal.
 * Nada é escrito no Emusys.
 */
import type pg from "pg";
import { transacao } from "../../db/conexao.ts";
import type { ConectorEmusys } from "./cliente.ts";
import {
  leituraPortalPostgres,
  registrarDivergencia,
} from "./persistencia.ts";
import {
  compararMatriculas,
  indiciosDeAulas,
  type Divergencia,
} from "./reconciliacao.ts";
import type { MatriculaMinimizada, SituacaoSincronizacao } from "./tipos.ts";

export interface ResultadoExecucao {
  execucaoId: string;
  situacao: SituacaoSincronizacao;
  matriculasLidas: number;
  divergencias: number;
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;

async function auditarExecucao(
  db: pg.Pool,
  execucaoId: string,
  referencias: Record<string, unknown>,
) {
  await db.query(
    `SELECT registrar_auditoria(NULL, 'conector.emusys.reconciliacao', 'execucao_conector', $1, NULL, NULL, 'A', $2)`,
    [execucaoId, JSON.stringify(referencias)],
  );
}

export async function executarReconciliacao(
  db: pg.Pool,
  conector: ConectorEmusys,
  op: { incluirAulas?: boolean } = {},
): Promise<ResultadoExecucao> {
  const execucaoId = (
    await db.query<{ id: string }>(
      `INSERT INTO execucao_conector (tipo) VALUES ('reconciliacao') RETURNING id::text`,
    )
  ).rows[0].id;
  try {
    const matriculas = await conector.listarMatriculas();
    const portal = leituraPortalPostgres(db);
    const vinculados = new Set(await portal.vinculosPessoa());
    const divergencias: Divergencia[] = await compararMatriculas(matriculas, portal);
    if (op.incluirAulas)
      for (const m of matriculas.filter((x) => vinculados.has(x.idPessoa)))
        divergencias.push(
          ...indiciosDeAulas(m, await conector.listarAulas({ pessoaId: m.idPessoa })),
        );

    await transacao(db, async (tx) => {
      await tx.query(
        `UPDATE vinculo_integracao
            SET situacao = CASE WHEN id_externo = ANY($1::text[]) THEN 'ativo' ELSE 'sem_correspondente' END,
                atualizado_em = now()
          WHERE tipo = 'pessoa'
            AND situacao <> CASE WHEN id_externo = ANY($1::text[]) THEN 'ativo' ELSE 'sem_correspondente' END`,
        [matriculas.map((m) => m.idPessoa)],
      );
      for (const m of matriculas) await gravarMatricula(tx, m);
      for (const d of divergencias) await registrarDivergencia(tx, d);
      await tx.query(
        `UPDATE execucao_conector SET situacao = 'em_dia', concluida_em = now(),
           matriculas_lidas = $2, divergencias = $3 WHERE id = $1::bigint`,
        [execucaoId, matriculas.length, divergencias.length],
      );
    });
    await auditarExecucao(db, execucaoId, {
      situacao: "em_dia",
      matriculasLidas: matriculas.length,
      divergencias: divergencias.length,
    });
    return {
      execucaoId,
      situacao: "em_dia",
      matriculasLidas: matriculas.length,
      divergencias: divergencias.length,
    };
  } catch (e) {
    const situacao =
      conector.situacaoLimite() === "limitada_429" ? "limitada_429" : "falha";
    await db.query(
      `UPDATE execucao_conector SET situacao = $2, concluida_em = now() WHERE id = $1::bigint`,
      [execucaoId, situacao],
    );
    await auditarExecucao(db, execucaoId, { situacao });
    throw e;
  }
}

/** Grava a matrícula minimizada da pessoa vinculada; ignora as demais. */
async function gravarMatricula(
  tx: Parameters<Parameters<typeof transacao>[1]>[0],
  m: MatriculaMinimizada,
) {
  const v = await tx.query<{ id: string }>(
    `SELECT id FROM vinculo_integracao WHERE tipo = 'pessoa' AND id_externo = $1`,
    [m.idPessoa],
  );
  if (!v.rowCount) return;
  const disciplinas = m.disciplinas.map((d) => ({
    disciplinaId: d.disciplinaId,
    tipo: d.tipo,
    idProfessorIndicio: d.idProfessorIndicio,
  }));
  const prevista =
    m.dataPrevistaUltimaAula && DATA.test(m.dataPrevistaUltimaAula)
      ? m.dataPrevistaUltimaAula
      : null;
  // A data efetiva não vem da leitura: só do webhook de finalização.
  await tx.query(
    `INSERT INTO matricula_emusys (vinculo_id, disciplinas, qtd_contratos, motivo_inativa,
       data_prevista_ultima_aula, releitura_pendente, lida_em)
     VALUES ($1, $2, $3, $4, $5::date, false, now())
     ON CONFLICT (vinculo_id) DO UPDATE SET disciplinas = EXCLUDED.disciplinas,
       qtd_contratos = EXCLUDED.qtd_contratos, motivo_inativa = EXCLUDED.motivo_inativa,
       data_prevista_ultima_aula = EXCLUDED.data_prevista_ultima_aula,
       releitura_pendente = false, lida_em = now(), atualizado_em = now()`,
    [v.rows[0].id, JSON.stringify(disciplinas), m.qtdContratos, m.motivoInativa, prevista],
  );
}
