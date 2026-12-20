/**
 * ESC-18 · Inconsistência cadastral informada pelo professor (EN-29, P-14).
 *
 * - Qualquer professor sobre as suas Jornadas (titular ou substituto
 *   vigente). "Aluno não aparece" não tem Jornada: informa o nome.
 * - Tipos da P-14: Horário, Modalidade, Professor vinculado, Situação da
 *   matrícula, Aluno não aparece. Descrição obrigatória; data relacionada
 *   opcional. Validação no servidor (corrige a DV-09, só na interface).
 * - Segue para conferência pela Coordenação (C-10, ESC-34) na situação
 *   "Aguardando conferência". O professor não altera cadastro, matrícula ou
 *   agenda; necessidade pedagógica é pedido de apoio.
 * - Chave de operação (o reenvio não duplica) e auditoria sem o texto.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao, dataValida, textoObrigatorio } from "./comum.ts";

const NEGADO = "Acesso não autorizado.";
export const TIPOS_INCONSISTENCIA = [
  "Horário",
  "Modalidade",
  "Professor vinculado",
  "Situação da matrícula",
  "Aluno não aparece",
] as const;

export interface PedidoInconsistencia {
  chaveOperacao: string;
  tipo: string;
  jornadaId?: string | null;
  nomeInformado?: string | null;
  dataRelacionada?: string | null;
  descricao: string;
}

export async function informarInconsistencia(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoInconsistencia,
): Promise<{ inconsistenciaId: string; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  if (!(TIPOS_INCONSISTENCIA as readonly string[]).includes(p?.tipo))
    throw erro("E-VAL", "Escolha o tipo de inconsistência.");
  const descricao = textoObrigatorio(p.descricao, "Descreva brevemente a inconsistência.");
  const semJornada = p.tipo === "Aluno não aparece";
  const nome = semJornada ? textoObrigatorio(p.nomeInformado, "Informe o nome do aluno.") : null;
  const data = p.dataRelacionada ? dataValida(p.dataRelacionada, "Data relacionada inválida.") : null;
  if (!semJornada && !p.jornadaId) throw erro("E-VAL", "Informe a Jornada.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "inconsistencia.esc-18", ator, async () => {
      if (!semJornada) {
        const vigente = await tx.query(
          `SELECT 1 FROM periodo_titularidade
            WHERE jornada_id = $1 AND profissional_id = $2 AND tipo IN ('titular', 'substituicao')
              AND inicio <= larmonia_hoje() AND (fim IS NULL OR fim >= larmonia_hoje()) LIMIT 1`,
          [p.jornadaId, ator],
        );
        if (!vigente.rowCount) throw erro("E-PERM", NEGADO);
      }
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO inconsistencia (jornada_id, tipo, nome_informado, data_relacionada, descricao, autor_id)
           VALUES ($1, $2, $3, $4::date, $5, $6) RETURNING id`,
          [semJornada ? null : p.jornadaId, p.tipo, nome, data, descricao, ator],
        )
      ).rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, 'inconsistencia.esc-18', 'inconsistencia', $2, NULL, 1, 'B', $3)`,
        [ator, id, JSON.stringify({ tipo: p.tipo, ...(semJornada ? {} : { jornada: p.jornadaId }) })],
      );
      return { inconsistenciaId: id };
    }),
  );
}

export interface InconsistenciaVisivel {
  id: string;
  jornadaId: string | null;
  pessoaNome: string | null;
  tipo: string;
  nomeInformado: string | null;
  dataRelacionada: string | null;
  descricao: string;
  situacao: string;
  registradaEm: string;
  /** Devolutiva da Coordenação (C-10), quando houver. */
  devolutiva: string | null;
  /** "Equipe administrativa" até o encaminhamento ao Atendimento. */
  destino: string;
  /** Acompanhamento: ações da Coordenação, da mais antiga à mais recente. */
  historico: { acao: string; texto: string; autorNome: string; registradaEm: string }[];
}

/** As inconsistências que o próprio professor informou (P-14). */
export async function listarMinhasInconsistencias(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<InconsistenciaVisivel[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  const r = await db.query<InconsistenciaVisivel>(
    `SELECT i.id, i.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", i.tipo,
            i.nome_informado AS "nomeInformado", i.data_relacionada::text AS "dataRelacionada",
            i.descricao, i.situacao, i.devolutiva, COALESCE(i.destino, 'Equipe administrativa') AS destino,
            to_char(i.registrada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradaEm",
            COALESCE((SELECT json_agg(json_build_object('acao', a.acao, 'texto', a.texto,
                        'autorNome', ap.nome_exibicao,
                        'registradaEm', to_char(a.registrada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
                        ORDER BY a.registrada_em, a.id)
                        FROM inconsistencia_acao a JOIN profissional ap ON ap.id = a.autor_id
                       WHERE a.inconsistencia_id = i.id), '[]'::json) AS historico
       FROM inconsistencia i
       LEFT JOIN jornada j ON j.id = i.jornada_id LEFT JOIN pessoa pe ON pe.id = j.pessoa_id
      WHERE i.autor_id = $1
      ORDER BY i.registrada_em DESC, i.id`,
    [sessao.profissionalId],
  );
  return r.rows;
}
