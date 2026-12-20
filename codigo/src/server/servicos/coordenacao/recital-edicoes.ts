/**
 * C-12 · CT-11 · Edições do Recital (D5, D-PD-09, P-R1;
 * `domain/recital-editions.ts`).
 *
 * - ESC-70 · criar: Coordenação (coordenador com atribuição vigente).
 *   Identificação única; nunca sobrescreve outra; nenhuma edição por núcleo.
 * - Alteração comum (período e local) e registro da realização, até o
 *   encerramento. ESC-71 · encerrar: só a edição realizada.
 * - ESC-72 · retificar depois do encerramento: Coordenação, sem autorização
 *   prévia da Direção (P-R1), com justificativa; grava os valores anteriores
 *   e a edição continua encerrada (não reabre).
 * - A Direção acompanha (leitura); professores leem a lista para indicar.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { comChaveOperacao } from "../professor/comum.ts";
import { NEGADO, textoObrigatorio } from "./comum.ts";

export interface EdicaoRecital {
  id: string;
  nome: string;
  periodo: string;
  local: string;
  situacao: "Em preparação" | "Realizada" | "Encerrada";
  versao: number;
}

export interface EdicaoDetalhe extends EdicaoRecital {
  historico: {
    versao: number;
    acao: string;
    antes: Record<string, unknown> | null;
    depois: Record<string, unknown> | null;
    texto: string | null;
    autorNome: string;
    registradoEm: string;
  }[];
}

const CAMPOS = `id, nome, periodo, local, situacao, versao`;

async function exigirCoordenacao(db: Executor, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "coordenacao") || !(await nucleosVigentes(db, sessao.profissionalId)).length)
    throw erro("E-PERM", NEGADO);
}

/** Lista: Coordenação, Direção e professores (para indicar ao Recital). */
export async function listarEdicoes(db: pg.Pool, sessao: SessaoPortal): Promise<EdicaoRecital[]> {
  garantirSessaoApta(sessao);
  if (!["coordenacao", "direcao", "professor"].some((c) => temCompetencia(sessao, c as never)))
    throw erro("E-PERM", NEGADO);
  return (await db.query<EdicaoRecital>(`SELECT ${CAMPOS} FROM recital_edicao ORDER BY nome DESC, id`)).rows;
}

export async function lerEdicao(db: pg.Pool, sessao: SessaoPortal, id: string): Promise<EdicaoDetalhe> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "coordenacao") && !temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const e = (await db.query<EdicaoRecital>(`SELECT ${CAMPOS} FROM recital_edicao WHERE id = $1`, [id])).rows[0];
  if (!e) throw erro("E-PERM", NEGADO);
  const historico = (
    await db.query<EdicaoDetalhe["historico"][number]>(
      `SELECT h.versao, h.acao, h.antes, h.depois, h.texto, p.nome_exibicao AS "autorNome",
              to_char(h.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM recital_edicao_historico h JOIN profissional p ON p.id = h.autor_id
        WHERE h.edicao_id = $1 ORDER BY h.versao, h.registrado_em`,
      [id],
    )
  ).rows;
  return { ...e, historico };
}

const historico = (
  tx: Executor,
  h: { edicaoId: string; versao: number; acao: string; antes?: object; depois?: object; texto?: string | null; autorId: string },
) =>
  tx.query(
    `INSERT INTO recital_edicao_historico (edicao_id, versao, acao, antes, depois, texto, autor_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      h.edicaoId,
      h.versao,
      h.acao,
      h.antes ? JSON.stringify(h.antes) : null,
      h.depois ? JSON.stringify(h.depois) : null,
      h.texto ?? null,
      h.autorId,
    ],
  );

const auditar = (tx: Executor, ator: string, op: string, id: string, antes: number | null, depois: number, ref: object) =>
  tx.query(`SELECT registrar_auditoria($1, $2, 'recital_edicao', $3, $4, $5, 'B', $6)`, [
    ator,
    op,
    id,
    antes,
    depois,
    JSON.stringify(ref),
  ]);

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function criarEdicao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { chaveOperacao: string; nome: string; periodo?: string; local?: string },
): Promise<{ edicaoId: string; versao: number; repetida: boolean }> {
  const nome = textoObrigatorio(p?.nome, "Informe a identificação da edição.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "recital.esc-70", ator, async () => {
      await exigirCoordenacao(tx, sessao);
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext('recital-edicao|' || lower($1)))`, [nome]);
      if ((await tx.query(`SELECT 1 FROM recital_edicao WHERE lower(btrim(nome)) = lower($1)`, [nome])).rowCount)
        throw erro("E-VAL", "Já existe uma edição com essa identificação.");
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO recital_edicao (nome, periodo, local, criada_por) VALUES ($1, $2, $3, $4) RETURNING id`,
          [nome, texto(p.periodo), texto(p.local), ator],
        )
      ).rows[0].id;
      await historico(tx, { edicaoId: id, versao: 1, acao: "Edição criada", autorId: ator });
      await auditar(tx, ator, "recital.esc-70", id, null, 1, {});
      return { edicaoId: id, versao: 1 };
    }),
  );
}

async function lerParaGravar(tx: Executor, id: string, versaoEsperada: number) {
  const e = (await tx.query<EdicaoRecital>(`SELECT ${CAMPOS} FROM recital_edicao WHERE id = $1 FOR UPDATE`, [id])).rows[0];
  if (!e) throw erro("E-PERM", NEGADO);
  if (e.versao !== versaoEsperada) throw erro("E-VER", "A edição mudou depois da leitura. Confira a situação atual.");
  return e;
}

export const ACOES_EDICAO = ["Alterar", "Registrar realização", "Encerrar edição"] as const;

/** Alteração comum, registro da realização ou encerramento (ESC-71). */
export async function alterarEdicao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: {
    edicaoId: string;
    chaveOperacao: string;
    versaoEsperada: number;
    acao: (typeof ACOES_EDICAO)[number];
    periodo?: string;
    local?: string;
    observacao?: string;
  },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  if (!ACOES_EDICAO.includes(p?.acao)) throw erro("E-VAL", "Escolha a ação na edição.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, p.acao === "Encerrar edição" ? "recital.esc-71" : "recital.edicao", ator, async () => {
      await exigirCoordenacao(tx, sessao);
      const e = await lerParaGravar(tx, p.edicaoId, p.versaoEsperada);
      if (e.situacao === "Encerrada")
        throw erro("E-VAL", "Edição encerrada não aceita alteração comum. Use a retificação, com justificativa.");
      const encerrar = p.acao === "Encerrar edição";
      const realizar = p.acao === "Registrar realização";
      if (encerrar && e.situacao !== "Realizada") throw erro("E-VAL", "Só a edição realizada pode ser encerrada.");
      if (realizar && e.situacao !== "Em preparação") throw erro("E-VAL", "A realização desta edição já está registrada.");
      const situacao = encerrar ? "Encerrada" : realizar ? "Realizada" : e.situacao;
      const periodo = encerrar ? e.periodo : texto(p.periodo) || e.periodo;
      const local = encerrar ? e.local : texto(p.local) || e.local;
      await tx.query(
        `UPDATE recital_edicao SET periodo = $2, local = $3, situacao = $4, versao = versao + 1, atualizada_em = now()
          WHERE id = $1`,
        [e.id, periodo, local, situacao],
      );
      await historico(tx, {
        edicaoId: e.id,
        versao: e.versao + 1,
        acao: encerrar ? "Edição encerrada" : realizar ? "Realização registrada" : "Alteração",
        antes: { periodo: e.periodo, local: e.local, situacao: e.situacao },
        depois: { periodo, local, situacao },
        texto: texto(p.observacao) || null,
        autorId: ator,
      });
      await auditar(tx, ator, encerrar ? "recital.esc-71" : "recital.edicao", e.id, e.versao, e.versao + 1, {
        situacao,
      });
      return { situacao, versao: e.versao + 1 };
    }),
  );
}

/** ESC-72 · retificação posterior ao encerramento (P-R1): continua encerrada. */
export async function retificarEdicao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { edicaoId: string; chaveOperacao: string; versaoEsperada: number; periodo?: string; local?: string; justificativa: string },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  const justificativa = textoObrigatorio(p?.justificativa, "Informe a justificativa da retificação.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "recital.esc-72", ator, async () => {
      await exigirCoordenacao(tx, sessao);
      const e = await lerParaGravar(tx, p.edicaoId, p.versaoEsperada);
      if (e.situacao !== "Encerrada") throw erro("E-VAL", "A retificação vale só para edição encerrada.");
      const depois = { periodo: texto(p.periodo) || e.periodo, local: texto(p.local) || e.local };
      await tx.query(
        `UPDATE recital_edicao SET periodo = $2, local = $3, versao = versao + 1, atualizada_em = now() WHERE id = $1`,
        [e.id, depois.periodo, depois.local],
      );
      await historico(tx, {
        edicaoId: e.id,
        versao: e.versao + 1,
        acao: "Retificação posterior ao encerramento",
        antes: { periodo: e.periodo, local: e.local },
        depois,
        texto: justificativa,
        autorId: ator,
      });
      await auditar(tx, ator, "recital.esc-72", e.id, e.versao, e.versao + 1, {});
      return { situacao: "Encerrada", versao: e.versao + 1 };
    }),
  );
}
