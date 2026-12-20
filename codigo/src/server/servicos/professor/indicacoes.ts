/**
 * P-07 · ESC-14 · Indicação de experiência musical pelo professor (EN-25).
 *
 * Regras da P-07 (`saveIndication`), no servidor:
 * - quem indica é o titular vigente da Jornada (inventário D-PD-20);
 * - tipo do catálogo existente; "Outra experiência" exige a descrição;
 *   Recital exige a edição (registro da C-12, CT-11); sem leitura escolhida,
 *   "Não avaliado" (não presumir aptidão);
 * - o que a experiência favorece e as evidências são obrigatórios;
 * - não repete indicação ativa para a mesma experiência e edição; "Não
 *   indicada neste momento" não impede nova indicação (exceto no Recital);
 * - nasce "Em análise", participação "Não confirmada"; o professor não altera
 *   depois (a condução é da Coordenação, ESC-30).
 *
 * Leitura (P-07): o titular vê as indicações das suas Jornadas, com a
 * devolutiva e o histórico das decisões; nunca a justificativa interna (C1).
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao, exigirTitularVigente, registrarEvento, textoObrigatorio } from "./comum.ts";

const NEGADO = "Acesso não autorizado.";
export const RECITAL = "Recital / apresentação";
export const TIPOS_EXPERIENCIA = [
  RECITAL,
  "Encontro Musical",
  "Sessão Musical",
  "Prática de Banda",
  "Outra experiência",
  "Quero avaliar com a Coordenação",
] as const;
export const LEITURAS = [
  "Apto para esta edição",
  "Apto com acompanhamento",
  "Continuar em preparação para outra oportunidade",
  "Avaliar com a Coordenação",
] as const;

export interface PedidoIndicacao {
  jornadaId: string;
  chaveOperacao: string;
  tipo: string;
  /** Recital: identificador da edição (C-12). */
  edicaoId?: string;
  /** Demais tipos: oferta ou edição informada (opcional). */
  referencia?: string;
  /** Recital: leitura ("Não avaliado" ou ausente: sem leitura). */
  leitura?: string;
  outra?: string;
  contribuicao: string;
  evidencias: string;
  cuidados?: string;
  funcaoBanda?: string;
}

const opcional = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export async function indicarExperiencia(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoIndicacao,
): Promise<{ indicacaoId: string; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!TIPOS_EXPERIENCIA.includes(p?.tipo as (typeof TIPOS_EXPERIENCIA)[number]))
    throw erro("E-VAL", "Escolha a experiência.");
  const recital = p.tipo === RECITAL;
  const outra = p.tipo === "Outra experiência" ? textoObrigatorio(p.outra, "Descreva a outra experiência.") : null;
  if (recital && !opcional(p.edicaoId)) throw erro("E-VAL", "Informe a edição do Recital.");
  const leitura = recital && p.leitura && p.leitura !== "Não avaliado" ? p.leitura : null;
  if (leitura && !LEITURAS.includes(leitura as (typeof LEITURAS)[number])) throw erro("E-VAL", "Escolha a leitura.");
  const contribuicao = textoObrigatorio(p.contribuicao, "Informe o que esta experiência pode favorecer.");
  const evidencias = textoObrigatorio(p.evidencias, "Informe as evidências que sustentam a indicação.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "experiencia.esc-14", ator, async () => {
      await tx.query(`SELECT 1 FROM jornada WHERE id = $1 FOR UPDATE`, [p.jornadaId]);
      await exigirTitularVigente(tx, sessao, p.jornadaId);
      const edicaoId = recital ? String(p.edicaoId) : null;
      if (edicaoId && !(await tx.query(`SELECT 1 FROM recital_edicao WHERE id::text = $1`, [edicaoId])).rowCount)
        throw erro("E-VAL", "Informe a edição do Recital.");
      const referencia = recital ? null : opcional(p.referencia);
      const repetida = await tx.query(
        `SELECT 1 FROM indicacao_experiencia
          WHERE jornada_id = $1 AND tipo = $2 AND edicao_id IS NOT DISTINCT FROM $3::uuid
            AND referencia IS NOT DISTINCT FROM $4 AND participacao <> 'Cancelada'
            AND NOT (decisao = 'Continuar em preparação' AND tipo <> $5)
          LIMIT 1`,
        [p.jornadaId, p.tipo, edicaoId, referencia, RECITAL],
      );
      if (repetida.rowCount) throw erro("E-VAL", "Já existe indicação para esta experiência e edição.");
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO indicacao_experiencia (jornada_id, tipo, outra, referencia, edicao_id, leitura, contribuicao,
             evidencias, cuidados, funcao_banda, autor_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
          [
            p.jornadaId,
            p.tipo,
            outra,
            referencia,
            edicaoId,
            leitura,
            contribuicao,
            evidencias,
            opcional(p.cuidados),
            opcional(p.funcaoBanda),
            ator,
          ],
        )
      ).rows[0].id;
      await tx.query(
        `INSERT INTO indicacao_historico (indicacao_id, versao, acao, autor_id) VALUES ($1, 1, 'Indicação', $2)`,
        [id, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'experiencia.esc-14', 'indicacao_experiencia', $2, NULL, 1, 'B', $3)`,
        [ator, id, JSON.stringify({ jornada: p.jornadaId, tipo: p.tipo })],
      );
      await registrarEvento(tx, {
        titulo: "Indicação enviada",
        texto: p.tipo,
        autorId: ator,
        operacao: "experiencia.esc-14",
        referenciaId: id,
        jornadas: [p.jornadaId],
      });
      return { indicacaoId: id };
    }),
  );
}

// ---------------------------------------------------------------------------
// Situação e leitura
// ---------------------------------------------------------------------------

export interface LinhaIndicacao {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  titularNome: string | null;
  tipo: string;
  outra: string | null;
  referencia: string | null;
  edicaoId: string | null;
  edicaoNome: string | null;
  leitura: string | null;
  contribuicao: string;
  evidencias: string;
  cuidados: string | null;
  funcaoBanda: string | null;
  autorNome: string;
  data: string;
  decisao: string;
  disponibilidade: string | null;
  motivoEspera: string | null;
  familia: string;
  condicoes: boolean;
  participacao: string;
  devolutiva: string | null;
  planoAcompanhamento: string | null;
  ofertaId: string | null;
  ofertaTitulo: string | null;
  presenca: string | null;
  observacaoPresenca: string | null;
  versao: number;
  decisoes: number;
  /** Recital: apresentação realizada na mesma edição, com a Jornada (C-12). */
  recitalRealizado: boolean;
}

export const CONSULTA_INDICACAO = `
  SELECT i.id, i.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", j.nucleo_id AS "nucleoId",
         n.nome AS "nucleoNome", j.descricao,
         (SELECT pr.nome_exibicao FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
           WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
             AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
           ORDER BY pt.inicio DESC LIMIT 1) AS "titularNome",
         i.tipo, i.outra,
         i.referencia, i.edicao_id AS "edicaoId", e.nome AS "edicaoNome", i.leitura, i.contribuicao, i.evidencias,
         i.cuidados, i.funcao_banda AS "funcaoBanda", a.nome_exibicao AS "autorNome", i.data::text AS data,
         i.decisao, i.disponibilidade, i.motivo_espera AS "motivoEspera", i.familia, i.condicoes, i.participacao,
         i.devolutiva, i.plano_acompanhamento AS "planoAcompanhamento", i.oferta_id AS "ofertaId",
         o.titulo AS "ofertaTitulo", i.presenca, i.observacao_presenca AS "observacaoPresenca", i.versao,
         (SELECT count(*)::int FROM indicacao_historico h WHERE h.indicacao_id = i.id AND h.acao = 'Decisão') AS decisoes,
         EXISTS (SELECT 1 FROM apresentacao_recital ar
                  WHERE ar.edicao_id = i.edicao_id AND i.jornada_id = ANY(ar.participantes)
                    AND ar.preparacao = 'Realizada') AS "recitalRealizado"
    FROM indicacao_experiencia i
    JOIN jornada j ON j.id = i.jornada_id
    JOIN pessoa pe ON pe.id = j.pessoa_id
    JOIN nucleo_formacao n ON n.id = j.nucleo_id
    JOIN profissional a ON a.id = i.autor_id
    LEFT JOIN recital_edicao e ON e.id = i.edicao_id
    LEFT JOIN oferta o ON o.id = i.oferta_id`;

/**
 * Situação exibida (mesma regra de `domain/experiences.ts`,
 * `experienceStatus`): realização pela presença na oferta (C-13) ou pela
 * apresentação realizada na mesma edição do Recital (C-12).
 */
export function situacaoIndicacao(
  i: Pick<LinhaIndicacao, "participacao" | "presenca" | "decisao" | "disponibilidade" | "decisoes"> & {
    recitalRealizado?: boolean;
  },
) {
  if (i.participacao === "Cancelada") return "Cancelada";
  if (i.presenca || i.recitalRealizado) return "Realizada";
  if (i.participacao === "Confirmada") return "Confirmada";
  if (i.decisao === "Favorável") return i.disponibilidade === "Aguardando vaga" ? "Aguardando vaga" : "Aprovada";
  if (i.decisao === "Continuar em preparação") return "Não indicada neste momento";
  if (i.decisao === "Pedir complemento") return "Complemento solicitado";
  return i.decisoes ? "Em análise" : "Indicada";
}

export interface DecisaoRegistrada {
  versao: number;
  acao: string;
  alteracoes: string[];
  texto: string | null;
  origem: string | null;
  autorNome: string;
  registradoEm: string;
}

export async function historicoIndicacao(db: Executor, id: string): Promise<DecisaoRegistrada[]> {
  return (
    await db.query<DecisaoRegistrada>(
      `SELECT h.versao, h.acao, h.alteracoes, h.texto, h.origem, p.nome_exibicao AS "autorNome",
              to_char(h.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM indicacao_historico h JOIN profissional p ON p.id = h.autor_id
        WHERE h.indicacao_id = $1 ORDER BY h.versao DESC, h.registrado_em DESC`,
      [id],
    )
  ).rows;
}

/** P-07: indicações das Jornadas em que o professor é titular vigente. */
export async function listarMinhasIndicacoes(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<(LinhaIndicacao & { situacao: string; historico: DecisaoRegistrada[] })[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  const r = await db.query<LinhaIndicacao>(
    `${CONSULTA_INDICACAO}
      WHERE EXISTS (SELECT 1 FROM periodo_titularidade pt
                     WHERE pt.jornada_id = i.jornada_id AND pt.profissional_id = $1 AND pt.tipo = 'titular'
                       AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje()))
      ORDER BY i.criada_em DESC, i.id`,
    [sessao.profissionalId],
  );
  const out = [];
  for (const x of r.rows) out.push({ ...x, situacao: situacaoIndicacao(x), historico: await historicoIndicacao(db, x.id) });
  return out;
}
