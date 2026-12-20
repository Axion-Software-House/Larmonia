/**
 * INT-01 · Execução da conciliação por releitura (adendo técnico, §4).
 *
 * Sem consulta incremental: relê `GET /matriculas` (todas as páginas) e,
 * opcionalmente, as aulas a partir de 30 dias atrás das pessoas vinculadas
 * com matrícula ativa (uma consulta por pessoa, no ritmo do cliente, até
 * `MAXIMO_PESSOAS_AULAS`, em rodízio pela leitura mais antiga). Resultado:
 * - aulas lidas viram ocorrências da agenda do Portal (EN-10, `agenda.ts`);
 * - matrícula minimizada gravada por matrícula do Emusys, só para pessoas
 *   com vínculo (EN-03), sem nome, responsável, contatos ou financeiro;
 * - matrícula marcada por webhook cuja pessoa não tem vínculo: divergência
 *   `evento_sem_vinculo` (C-10), sem cadastro automático;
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
  type DivergenciaRegistro,
} from "./persistencia.ts";
import { compararMatriculas, indiciosDeAulas } from "./reconciliacao.ts";
import { gravarAgenda } from "./agenda.ts";
import {
  sincronizarCadastros,
  type AtorSincronizacao,
  type ResultadoCadastros,
} from "./criacao-automatica.ts";
import { sincronizarSubstituicoes, type ResultadoSubstituicoes } from "./substituicoes.ts";
import type {
  AulaMinimizada,
  MatriculaMinimizada,
  SituacaoSincronizacao,
} from "./tipos.ts";

/** Máximo de pessoas com aulas relidas por execução (limite do fornecedor). */
export const MAXIMO_PESSOAS_AULAS = 120;
/** Janela de aulas relidas para indícios de professor (dias). */
export const JANELA_AULAS_DIAS = 30;

export interface ResultadoExecucao {
  execucaoId: string;
  situacao: SituacaoSincronizacao;
  matriculasLidas: number;
  divergencias: number;
  /** BC-D-02: cadastros criados/atualizados ao fim da releitura. */
  cadastros?: ResultadoCadastros;
  /** BC-C-05: substituições reconhecidas pela agenda ao fim da releitura. */
  substituicoes?: ResultadoSubstituicoes;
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
  op: {
    incluirAulas?: boolean;
    /** Padrão: cria o que falta e aplica troca de professor (BC-D-02). */
    criarCadastros?: boolean;
    /** Quem disparou (botão ou automática); a execução agendada não tem. */
    ator?: AtorSincronizacao;
  } = {},
): Promise<ResultadoExecucao> {
  const execucaoId = (
    await db.query<{ id: string }>(
      `INSERT INTO execucao_conector (tipo) VALUES ('reconciliacao') RETURNING id::text`,
    )
  ).rows[0].id;
  try {
    const matriculas = await conector.listarMatriculas();
    // BC-D-02: antes da comparação, para que pessoas e Jornadas novas entrem
    // na gravação das matrículas. Falha aqui não perde a releitura: é
    // relançada ao final.
    let cadastros: ResultadoCadastros | undefined;
    let falhaCadastros: unknown;
    if (op.criarCadastros !== false)
      try {
        cadastros = await sincronizarCadastros(db, conector, matriculas, execucaoId, op.ator);
      } catch (e) {
        falhaCadastros = e;
      }
    const portal = leituraPortalPostgres(db);
    const vinculados = new Set(await portal.vinculosPessoa());
    const hoje = (
      await db.query<{ d: string }>(`SELECT larmonia_hoje()::text AS d`)
    ).rows[0].d;
    const divergencias: DivergenciaRegistro[] = await compararMatriculas(
      matriculas,
      portal,
      hoje,
    );
    const aulasLidas = new Map<string, AulaMinimizada[]>();
    if (op.incluirAulas) {
      const desde = (
        await db.query<{ d: string }>(
          `SELECT to_char(now() - make_interval(days => $1), 'YYYY-MM-DD HH24:MI:SS') AS d`,
          [JANELA_AULAS_DIAS],
        )
      ).rows[0].d;
      // Rodízio: primeiro quem nunca teve a agenda lida, depois a leitura
      // mais antiga (limite de chamadas por execução).
      const ordem = (
        await db.query<{ id_externo: string }>(
          `SELECT id_externo FROM vinculo_integracao
            WHERE tipo = 'pessoa' ORDER BY agenda_lida_em NULLS FIRST, id_externo`,
        )
      ).rows.map((x) => x.id_externo);
      const ativos = new Set(
        matriculas
          .filter((x) => x.status !== "inativa" && vinculados.has(x.idPessoa))
          .map((x) => x.idPessoa),
      );
      const alvo = ordem.filter((p) => ativos.has(p)).slice(0, MAXIMO_PESSOAS_AULAS);
      for (const idPessoa of alvo) {
        const aulas = await conector.listarAulas({ pessoaId: idPessoa, desde });
        aulasLidas.set(idPessoa, aulas);
        for (const x of matriculas.filter((y) => y.idPessoa === idPessoa))
          divergencias.push(...indiciosDeAulas(x, aulas));
      }
    }

    await transacao(db, async (tx) => {
      await tx.query(
        `UPDATE vinculo_integracao
            SET situacao = CASE WHEN id_externo = ANY($1::text[]) THEN 'ativo' ELSE 'sem_correspondente' END,
                atualizado_em = now()
          WHERE tipo = 'pessoa'
            AND situacao <> CASE WHEN id_externo = ANY($1::text[]) THEN 'ativo' ELSE 'sem_correspondente' END`,
        [matriculas.map((m) => m.idPessoa)],
      );
      for (const m of matriculas) {
        const d = await gravarMatricula(tx, m);
        if (d) divergencias.push(d);
      }
      // Matrícula que sumiu da leitura (excluída no Emusys) deixa de valer;
      // o registro e o histórico ficam (regra "Jornada ativa").
      if (matriculas.length)
        await tx.query(
          `UPDATE matricula_emusys SET status = 'inativa', atualizado_em = now()
            WHERE vinculo_id IS NOT NULL AND status IS DISTINCT FROM 'inativa' AND NOT (id_matricula_emusys = ANY($1::text[]))`,
          [matriculas.map((m) => m.idMatricula)],
        );
      // Marcadas por webhook e ausentes da leitura (ex.: excluídas): nada a
      // reler; o registro fica como estava.
      await tx.query(
        `UPDATE matricula_emusys SET releitura_pendente = false, atualizado_em = now()
          WHERE releitura_pendente AND NOT (id_matricula_emusys = ANY($1::text[]))`,
        [matriculas.map((m) => m.idMatricula)],
      );
      for (const d of divergencias) await registrarDivergencia(tx, d);
      // Agenda (EN-10) a partir das aulas lidas.
      for (const [idPessoa, aulas] of aulasLidas) {
        await gravarAgenda(tx, idPessoa, aulas);
        await tx.query(
          `UPDATE vinculo_integracao SET agenda_lida_em = now() WHERE tipo = 'pessoa' AND id_externo = $1`,
          [idPessoa],
        );
      }
      await tx.query(
        `UPDATE execucao_conector SET situacao = 'em_dia', concluida_em = now(),
           matriculas_lidas = $2, divergencias = $3 WHERE id = $1::bigint`,
        [execucaoId, matriculas.length, divergencias.length],
      );
    });
    // BC-C-05: depois da agenda gravada. Falha aqui não perde a releitura.
    let substituicoes: ResultadoSubstituicoes | undefined;
    let falhaSubstituicoes: unknown;
    if (aulasLidas.size && op.criarCadastros !== false)
      try {
        substituicoes = await sincronizarSubstituicoes(db, aulasLidas, matriculas, op.ator);
      } catch (e) {
        falhaSubstituicoes = e;
      }
    await auditarExecucao(db, execucaoId, {
      situacao: "em_dia",
      matriculasLidas: matriculas.length,
      divergencias: divergencias.length,
      ...(substituicoes
        ? { substituicoes: { registradas: substituicoes.registradas, desfeitas: substituicoes.desfeitas } }
        : {}),
    });
    if (falhaCadastros) throw falhaCadastros;
    if (falhaSubstituicoes) throw falhaSubstituicoes;
    return {
      execucaoId,
      situacao: "em_dia",
      matriculasLidas: matriculas.length,
      divergencias: divergencias.length,
      cadastros,
      substituicoes,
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

/**
 * Grava a matrícula minimizada (por id do Emusys) quando a pessoa tem
 * vínculo. Sem vínculo: nada é gravado, salvo a baixa da marcação de um
 * webhook, que vira divergência `evento_sem_vinculo`.
 */
export async function gravarMatricula(
  tx: Parameters<Parameters<typeof transacao>[1]>[0],
  m: MatriculaMinimizada,
): Promise<DivergenciaRegistro | null> {
  const v = await tx.query<{ id: string }>(
    `SELECT id FROM vinculo_integracao WHERE tipo = 'pessoa' AND id_externo = $1`,
    [m.idPessoa],
  );
  if (!v.rowCount) {
    const marcada = await tx.query(
      `UPDATE matricula_emusys SET releitura_pendente = false, atualizado_em = now()
        WHERE id_matricula_emusys = $1 AND vinculo_id IS NULL`,
      [m.idMatricula],
    );
    return marcada.rowCount
      ? {
          tipo: "evento_sem_vinculo",
          idPessoa: m.idPessoa,
          idMatricula: m.idMatricula,
        }
      : null;
  }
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
    `INSERT INTO matricula_emusys (id_matricula_emusys, vinculo_id, status, disciplinas,
       qtd_contratos, motivo_inativa, data_prevista_ultima_aula, releitura_pendente, lida_em)
     VALUES ($1, $2, $3, $4, $5, $6, $7::date, false, now())
     ON CONFLICT (id_matricula_emusys) DO UPDATE SET vinculo_id = EXCLUDED.vinculo_id,
       status = EXCLUDED.status, disciplinas = EXCLUDED.disciplinas,
       qtd_contratos = EXCLUDED.qtd_contratos, motivo_inativa = EXCLUDED.motivo_inativa,
       data_prevista_ultima_aula = EXCLUDED.data_prevista_ultima_aula,
       releitura_pendente = false, lida_em = now(), atualizado_em = now()`,
    [
      m.idMatricula,
      v.rows[0].id,
      m.status,
      JSON.stringify(disciplinas),
      m.qtdContratos,
      m.motivoInativa,
      prevista,
    ],
  );
  return null;
}
