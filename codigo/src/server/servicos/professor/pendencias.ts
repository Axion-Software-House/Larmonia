/**
 * Módulo do professor · pendências e novidades (P-01, P-02, P-11, P-18).
 *
 * Fonte única no servidor, com as mesmas regras de `attention()` e
 * `teacherAttention()` do protótipo (src/domain/selectors.ts e
 * src/domain/responsibility.ts):
 * - pela aula: "Registro de aula pendente" nas aulas que o professor conduz
 *   na data (titular ou substituto vigente nessa data), já ocorridas, não
 *   canceladas e sem registro (substituição leva à P-10);
 * - pela Jornada, só nas Jornadas sob a titularidade vigente do professor:
 *   retorno ou complemento de pedido de apoio, relatório devolvido para
 *   ajuste, mapa sem avaliação ou com exceção devolvida ou vencida (fora da
 *   Iniciação Musical), revisão do Momento Atual, repertório do Recital
 *   confirmado sem apresentação na mesma edição e tarefas de ciclo aguardando
 *   o professor ou devolvidas;
 * - novidades (`pendente: false`): orientação nova em pedido de apoio e
 *   orientação pedagógica vigente ainda não lida.
 *
 * Nenhuma regra nova: cada item reutiliza a leitura do serviço de origem
 * (apoio, relatório, mapa, ciclos, orientações). Pendência some quando o
 * fluxo de origem é concluído; não existe "marcar como resolvido".
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { situacaoTarefa } from "../coordenacao/ciclos.ts";
import { lerMapa } from "../nivelamento.ts";
import { listarPedidos } from "./apoio.ts";
import { hoje } from "./comum.ts";
import { RECITAL } from "./indicacoes.ts";
import { listarMinhasJornadas } from "./jornadas.ts";
import { listarOrientacoes } from "./orientacoes.ts";

export type TelaPendencia = "P-04" | "P-05" | "P-06" | "P-07" | "P-08" | "P-09" | "P-10" | "P-17";

export interface Pendencia {
  id: string;
  titulo: string;
  nota: string;
  tela: TelaPendencia;
  jornadaId: string;
  ocorrenciaId?: string;
  pedidoId?: string;
  /** `false`: novidade para leitura (não é tarefa). */
  pendente: boolean;
}

const dataBr = (d: string) => d.slice(0, 10).split("-").reverse().join("/");
const ehMisa = (etapa: string | null) => /^IM[123]$/.test(etapa ?? "");
const SITUACOES_EXCECAO = ["Devolvido para ajuste", "Revisão vencida"];
const SITUACOES_TAREFA = ["Aguardando professor", "Devolvido para ajuste"];

export async function listarPendencias(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<{ dataReferencia: string; itens: Pendencia[] }> {
  garantirSessaoApta(sessao);
  const dataReferencia = await hoje(db);
  if (!temCompetencia(sessao, "professor")) return { dataReferencia, itens: [] };
  const out: Pendencia[] = [];

  // Pela aula: aulas que conduzo na data, já ocorridas e sem registro.
  const aulas = (
    await db.query<{ id: string; data: string; jornada_id: string; pessoa: string; substituicao: boolean }>(
      `WITH resp AS (
         SELECT o.id AS ocorrencia_id, o.data, op.jornada_id,
                (SELECT pt.profissional_id FROM periodo_titularidade pt
                  WHERE pt.jornada_id = op.jornada_id AND pt.tipo IN ('titular', 'substituicao')
                    AND pt.inicio <= o.data AND (pt.fim IS NULL OR pt.fim >= o.data)
                  ORDER BY pt.tipo = 'substituicao' DESC, pt.inicio DESC LIMIT 1) AS prof,
                (SELECT pt.tipo FROM periodo_titularidade pt
                  WHERE pt.jornada_id = op.jornada_id AND pt.tipo IN ('titular', 'substituicao')
                    AND pt.inicio <= o.data AND (pt.fim IS NULL OR pt.fim >= o.data)
                  ORDER BY pt.tipo = 'substituicao' DESC, pt.inicio DESC LIMIT 1) AS tipo
           FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
          WHERE o.data <= larmonia_hoje() AND NOT o.cancelada
            AND NOT EXISTS (SELECT 1 FROM registro_aula ra WHERE ra.ocorrencia_id = o.id))
       SELECT DISTINCT ON (r.ocorrencia_id) r.ocorrencia_id AS id, r.data::text AS data, r.jornada_id,
              pe.nome AS pessoa,
              bool_or(r.tipo = 'substituicao') OVER (PARTITION BY r.ocorrencia_id) AS substituicao
         FROM resp r JOIN jornada j ON j.id = r.jornada_id JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE r.prof = $1
        ORDER BY r.ocorrencia_id, pe.nome, r.jornada_id`,
      [sessao.profissionalId],
    )
  ).rows.sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
  for (const a of aulas)
    out.push({
      id: "lesson-" + a.id,
      titulo: "Registro de aula pendente",
      nota: a.pessoa + " · " + dataBr(a.data),
      tela: a.substituicao ? "P-10" : "P-04",
      jornadaId: a.jornada_id,
      ocorrenciaId: a.id,
      pendente: true,
    });

  // Pela Jornada: só as de titularidade vigente.
  const jornadas = (await listarMinhasJornadas(db, sessao)).jornadas.filter((j) => j.papel === "titular");
  const minhas = new Map(jornadas.map((j) => [j.id, j]));
  const ids = [...minhas.keys()];
  const nome = (id: string) => minhas.get(id)?.pessoaNome ?? "Jornada";

  const pedidos = (await listarPedidos(db, sessao)).filter((p) => minhas.has(p.jornadaId));
  for (const p of pedidos)
    if (p.ator === "Aguardando professor")
      out.push({
        id: "reply-" + p.id,
        titulo: p.situacao === "Precisa de complemento" ? "Complementar pedido" : "Responder à orientação",
        nota: nome(p.jornadaId),
        tela: "P-06",
        jornadaId: p.jornadaId,
        pedidoId: p.id,
        pendente: true,
      });

  if (ids.length) {
    const devolvidos = await db.query<{ jornada_id: string }>(
      `SELECT jornada_id FROM relatorio_semestral
        WHERE jornada_id = ANY($1::uuid[]) AND situacao = 'Devolvido para ajuste'`,
      [ids],
    );
    for (const r of devolvidos.rows)
      out.push({
        id: "report-" + r.jornada_id,
        titulo: "Ajustar relatório",
        nota: nome(r.jornada_id),
        tela: "P-09",
        jornadaId: r.jornada_id,
        pendente: true,
      });
  }

  for (const j of jornadas.filter((j) => !ehMisa(j.etapa))) {
    const mapa = await lerMapa(db, sessao, j.id);
    if (mapa.excecoes.some((e) => SITUACOES_EXCECAO.includes(e.situacao)))
      out.push({
        id: "map-exception-" + j.id,
        titulo: "Revisar exceção do mapa",
        nota: j.pessoaNome,
        tela: "P-08",
        jornadaId: j.id,
        pendente: true,
      });
    if (!mapa.versao)
      out.push({
        id: "map-" + j.id,
        titulo: "Avaliação ou revisão do mapa pendente",
        nota: j.pessoaNome + " · " + j.descricao,
        tela: "P-08",
        jornadaId: j.id,
        pendente: true,
      });
  }

  for (const j of jornadas.filter((j) => j.revisaoPendente))
    out.push({
      id: "moment-" + j.id,
      titulo: "Revisar Momento Atual",
      nota: j.pessoaNome,
      tela: "P-05",
      jornadaId: j.id,
      pendente: true,
    });

  if (ids.length) {
    const recital = await db.query<{ id: string; jornada_id: string }>(
      `SELECT i.id, i.jornada_id FROM indicacao_experiencia i
        WHERE i.jornada_id = ANY($1::uuid[]) AND i.participacao = 'Confirmada' AND i.tipo = $2
          AND NOT EXISTS (SELECT 1 FROM apresentacao_recital ar
                           WHERE i.edicao_id IS NOT NULL AND ar.edicao_id = i.edicao_id
                             AND i.jornada_id = ANY(ar.participantes))
        ORDER BY i.criada_em, i.id`,
      [ids, RECITAL],
    );
    for (const i of recital.rows)
      out.push({
        id: "recital-" + i.id,
        titulo: "Informar repertório do Recital",
        nota: nome(i.jornada_id),
        tela: "P-07",
        jornadaId: i.jornada_id,
        pendente: true,
      });

    const tarefas = await db.query<{
      id: string;
      jornada_id: string;
      base: number;
      analise_situacao: string | null;
      analise_versao: number | null;
      analise_nota: string | null;
      analise_dimensao: string | null;
      versao: number;
      tipo: string;
      nome: string;
    }>(
      `SELECT t.id, t.jornada_id, t.base, t.analise_situacao, t.analise_versao, t.analise_nota,
              t.analise_dimensao, t.versao, c.tipo, c.nome
         FROM ciclo_tarefa t JOIN ciclo c ON c.id = t.ciclo_id
        WHERE c.situacao <> 'Encerrado' AND t.jornada_id = ANY($1::uuid[])
        ORDER BY c.criado_em, c.id, t.id`,
      [ids],
    );
    for (const t of tarefas.rows) {
      const situacao = await situacaoTarefa(db, t, t.tipo);
      if (!SITUACOES_TAREFA.includes(situacao)) continue;
      const devolvida =
        situacao === "Devolvido para ajuste"
          ? " · " + (t.analise_dimensao ? t.analise_dimensao + ": " : "") + (t.analise_nota ?? "")
          : "";
      out.push({
        id: t.id,
        titulo: t.nome,
        nota: nome(t.jornada_id) + " · " + t.tipo + devolvida,
        tela: t.tipo === "Relatório semestral" ? "P-09" : t.tipo === "Revisão do mapa" ? "P-08" : "P-05",
        jornadaId: t.jornada_id,
        pendente: true,
      });
    }
  }

  for (const p of pedidos)
    if (p.novaOrientacao)
      out.push({
        id: "read-" + p.id,
        titulo: "Nova orientação",
        nota: nome(p.jornadaId),
        tela: "P-06",
        jornadaId: p.jornadaId,
        pedidoId: p.id,
        pendente: false,
      });

  for (const j of jornadas)
    for (const o of await listarOrientacoes(db, sessao, j.id))
      if (!o.lida)
        out.push({
          id: `guidance-${o.orientacaoId}-${o.versao}-${j.id}`,
          titulo: "Nova orientação pedagógica",
          nota: j.pessoaNome + " · " + (o.titulo || "Coordenação"),
          tela: "P-17",
          jornadaId: j.id,
          pendente: false,
        });

  return { dataReferencia, itens: out };
}
