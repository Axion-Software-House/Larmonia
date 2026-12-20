/**
 * C-06 · Ciclos pedagógicos e tarefas por Jornada (EN-27; ESC-26, ESC-27,
 * ESC-28; `domain/cycles.ts`, `domain/closure.ts`).
 *
 * - ESC-26 · abrir: Coordenação, para as Jornadas elegíveis dos seus núcleos
 *   (todas ou uma selecionada). Elegível: Jornada com titular vigente; na
 *   revisão do mapa, fora da Iniciação Musical (IM1 a IM3 usam a observação
 *   MISA). Cada Jornada recebe uma tarefa com a versão da entrega na
 *   abertura (base). O ciclo não abre nem encerra sozinho por data.
 * - ESC-27 · atualizar prazo, encerrar ou reabrir, com motivo e versão
 *   esperada; encerrar exige todas as tarefas concluídas.
 * - ESC-28 · analisar a tarefa (Momento Atual e mapa): concluir ou devolver
 *   para ajuste, com orientação; só depois do envio do professor; devolvida,
 *   só conclui depois do reenvio. O relatório é analisado na C-07 (ESC-05).
 *
 * Situação da tarefa (mesma regra de `taskStatus`): versão da entrega até a
 * base, "Aguardando professor"; relatório, pela situação do relatório
 * (Aprovado ou Retificado: "Concluído"); demais, pela análise da versão
 * atual ou "Em análise".
 * - Na revisão do mapa, concluir exige as exceções "Não aplicável"
 *   validadas (ESC-29), e a devolução indica a dimensão ou a exceção a
 *   revisar (C-08).
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { comChaveOperacao, textoObrigatorio } from "../professor/comum.ts";
import { excecoesPendentes, gerarMarco } from "../nivelamento.ts";
import { escolherAtuacao, NEGADO } from "./comum.ts";

export const TIPOS_CICLO = ["Relatório semestral", "Revisão do mapa", "Revisão do Momento Atual"] as const;
export type TipoCiclo = (typeof TIPOS_CICLO)[number];
/** Alvos da devolução da leitura de nivelamento (C-08). */
export const ALVOS_NIVELAMENTO = ["Conteúdo Musical", "Conteúdo Técnico", "Exceção Não aplicável"] as const;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

/** Versão da entrega do professor, por tipo de ciclo. */
export async function versaoEntrega(db: Executor, jornadaId: string, tipo: string): Promise<number> {
  const sql =
    tipo === "Relatório semestral"
      ? `SELECT COALESCE(max(versao_conteudo), 0)::int AS v FROM relatorio_semestral WHERE jornada_id = $1`
      : tipo === "Revisão do Momento Atual"
        ? `SELECT COALESCE(max(versao), 0)::int AS v FROM momento_atual WHERE jornada_id = $1`
        : tipo === "Revisão do mapa"
          ? `SELECT COALESCE(max(versao_conteudo), 0)::int AS v FROM mapa_nivelamento WHERE jornada_id = $1`
          : null;
  if (!sql) return 0;
  return (await db.query<{ v: number }>(sql, [jornadaId])).rows[0].v;
}

interface Tarefa {
  id: string;
  jornada_id: string;
  base: number;
  analise_situacao: string | null;
  analise_versao: number | null;
  analise_nota: string | null;
  analise_dimensao: string | null;
  versao: number;
}

export async function situacaoTarefa(db: Executor, t: Tarefa, tipo: string): Promise<string> {
  const v = await versaoEntrega(db, t.jornada_id, tipo);
  if (v <= t.base) return "Aguardando professor";
  if (tipo === "Relatório semestral") {
    const s = (await db.query<{ situacao: string }>(`SELECT situacao FROM relatorio_semestral WHERE jornada_id = $1`, [t.jornada_id]))
      .rows[0]?.situacao;
    return s === "Aprovado" || s === "Retificado" ? "Concluído" : s || "Em análise";
  }
  return t.analise_versao === v && t.analise_situacao ? t.analise_situacao : "Em análise";
}

async function exigirCoordenacao(db: Executor, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  const meus = temCompetencia(sessao, "coordenacao") ? await nucleosVigentes(db, sessao.profissionalId) : [];
  if (!meus.length) throw erro("E-PERM", NEGADO);
  return meus;
}

// ---------------------------------------------------------------------------
// ESC-26 · Abrir
// ---------------------------------------------------------------------------

export async function abrirCiclo(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { chaveOperacao: string; tipo: string; nome: string; prazo: string; jornadaId?: string },
): Promise<{ cicloId: string; tarefas: number; repetida: boolean }> {
  if (!TIPOS_CICLO.includes(p?.tipo as TipoCiclo)) throw erro("E-VAL", "Escolha o tipo de atividade.");
  const nome = textoObrigatorio(p.nome, "Informe o nome do ciclo.");
  if (!DATA.test(String(p.prazo))) throw erro("E-VAL", "Informe o prazo.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "ciclo.esc-26", ator, async () => {
      const meus = await exigirCoordenacao(tx, sessao);
      const elegiveis = (
        await tx.query<{ id: string }>(
          `SELECT DISTINCT j.id FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
            WHERE j.nucleo_id = ANY($1) AND pt.tipo = 'titular'
              AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
              AND ($2::text <> 'Revisão do mapa' OR COALESCE(j.etapa, '') !~ '^IM[123]$')
              AND ($3::text IS NULL OR j.id::text = $3)
            ORDER BY j.id`,
          [meus, p.tipo, p.jornadaId ?? null],
        )
      ).rows.map((x) => x.id);
      if (!elegiveis.length) throw erro("E-VAL", "Selecione jornadas compatíveis com a atividade.");
      const cicloId = (
        await tx.query<{ id: string }>(
          `INSERT INTO ciclo (tipo, nome, prazo, origem, criado_por) VALUES ($1, $2, $3::date, 'coordenacao', $4) RETURNING id`,
          [p.tipo, nome, p.prazo, ator],
        )
      ).rows[0].id;
      for (const j of elegiveis)
        await tx.query(`INSERT INTO ciclo_tarefa (ciclo_id, jornada_id, base) VALUES ($1, $2, $3)`, [
          cicloId,
          j,
          await versaoEntrega(tx, j, p.tipo),
        ]);
      await tx.query(
        `INSERT INTO ciclo_historico (ciclo_id, versao, acao, prazo, autor_id) VALUES ($1, 1, 'Abertura', $2::date, $3)`,
        [cicloId, p.prazo, ator],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'ciclo.esc-26', 'ciclo', $2, NULL, 1, 'B', $3)`, [
        ator,
        cicloId,
        JSON.stringify({ tipo: p.tipo, tarefas: elegiveis.length }),
      ]);
      return { cicloId, tarefas: elegiveis.length };
    }),
  );
}

// ---------------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------------

export interface TarefaLida {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  descricao: string;
  titularNome: string | null;
  situacao: string;
  analise: { situacao: string; versao: number; nota: string | null; dimensao: string | null } | null;
  versao: number;
}
export interface CicloLido {
  id: string;
  tipo: string;
  nome: string;
  prazo: string;
  situacao: string;
  versao: number;
  contagem: { total: number; aguardando: number; emAnalise: number; devolvidas: number; concluidas: number };
  tarefas: TarefaLida[];
  historico: { versao: number; acao: string; prazo: string; motivo: string | null; autorNome: string }[];
}

/** Ciclos com tarefa em Jornada dos núcleos da sessão (Direção: todos). */
export async function listarCiclos(db: pg.Pool, sessao: SessaoPortal): Promise<CicloLido[]> {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  const meus = direcao ? null : await exigirCoordenacao(db, sessao);
  const ids = (
    await db.query<{ id: string }>(
      `SELECT c.id FROM ciclo c
        WHERE $1::text[] IS NULL OR EXISTS (SELECT 1 FROM ciclo_tarefa t JOIN jornada j ON j.id = t.jornada_id
                                             WHERE t.ciclo_id = c.id AND j.nucleo_id = ANY($1))
        ORDER BY c.criado_em DESC, c.id`,
      [meus],
    )
  ).rows;
  const out: CicloLido[] = [];
  for (const { id } of ids) out.push(await lerCicloInterno(db, id, meus));
  return out;
}

async function lerCicloInterno(db: Executor, id: string, meus: string[] | null): Promise<CicloLido> {
  const c = (
    await db.query<{ id: string; tipo: string; nome: string; prazo: string; situacao: string; versao: number }>(
      `SELECT id, tipo, nome, prazo::text AS prazo, situacao, versao FROM ciclo WHERE id = $1`,
      [id],
    )
  ).rows[0];
  const ts = (
    await db.query<Tarefa & { pessoa_nome: string; nucleo_id: string; descricao: string; titular_nome: string | null }>(
      `SELECT t.id, t.jornada_id, t.base, t.analise_situacao, t.analise_versao, t.analise_nota, t.analise_dimensao, t.versao,
              pe.nome AS pessoa_nome, j.nucleo_id, j.descricao,
              (SELECT pr.nome_exibicao FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
                WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
                  AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
                ORDER BY pt.inicio DESC LIMIT 1) AS titular_nome
         FROM ciclo_tarefa t JOIN jornada j ON j.id = t.jornada_id JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE t.ciclo_id = $1 AND ($2::text[] IS NULL OR j.nucleo_id = ANY($2))
        ORDER BY pe.nome, t.id`,
      [id, meus],
    )
  ).rows;
  const tarefas: TarefaLida[] = [];
  for (const t of ts)
    tarefas.push({
      id: t.id,
      jornadaId: t.jornada_id,
      pessoaNome: t.pessoa_nome,
      nucleoId: t.nucleo_id,
      descricao: t.descricao,
      titularNome: t.titular_nome,
      situacao: await situacaoTarefa(db, t, c.tipo),
      analise: t.analise_situacao
        ? { situacao: t.analise_situacao, versao: t.analise_versao!, nota: t.analise_nota, dimensao: t.analise_dimensao }
        : null,
      versao: t.versao,
    });
  const conta = (f: (s: string) => boolean) => tarefas.filter((t) => f(t.situacao)).length;
  const historico = (
    await db.query<CicloLido["historico"][number]>(
      `SELECT h.versao, h.acao, h.prazo::text AS prazo, h.motivo, p.nome_exibicao AS "autorNome"
         FROM ciclo_historico h JOIN profissional p ON p.id = h.autor_id WHERE h.ciclo_id = $1 ORDER BY h.versao`,
      [id],
    )
  ).rows;
  return {
    ...c,
    contagem: {
      total: tarefas.length,
      aguardando: conta((s) => s === "Aguardando professor"),
      devolvidas: conta((s) => s === "Devolvido para ajuste"),
      concluidas: conta((s) => s === "Concluído"),
      emAnalise: conta((s) => !["Aguardando professor", "Devolvido para ajuste", "Concluído"].includes(s)),
    },
    tarefas,
    historico,
  };
}

export async function lerCiclo(db: pg.Pool, sessao: SessaoPortal, id: string): Promise<CicloLido> {
  const lista = await listarCiclos(db, sessao);
  const c = lista.find((x) => x.id === id);
  if (!c) throw erro("E-PERM", NEGADO);
  return c;
}

// ---------------------------------------------------------------------------
// ESC-27 · Prazo, encerrar, reabrir
// ---------------------------------------------------------------------------

export const ACOES_CICLO = ["Atualizar prazo", "Encerrar ciclo", "Reabrir ciclo"] as const;

export async function alterarCiclo(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { cicloId: string; chaveOperacao: string; versaoEsperada: number; acao: string; prazo: string; motivo: string },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  if (!ACOES_CICLO.includes(p?.acao as (typeof ACOES_CICLO)[number])) throw erro("E-VAL", "Escolha a ação no ciclo.");
  if (!DATA.test(String(p.prazo))) throw erro("E-VAL", "Informe o prazo revisado.");
  const motivo = textoObrigatorio(p.motivo, "Informe o motivo.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "ciclo.esc-27", ator, async () => {
      const meus = await exigirCoordenacao(tx, sessao);
      const c = (
        await tx.query<{ id: string; tipo: string; situacao: string; versao: number }>(
          `SELECT id, tipo, situacao, versao FROM ciclo WHERE id::text = $1 FOR UPDATE`,
          [p.cicloId],
        )
      ).rows[0];
      const alcance = c
        ? await tx.query(
            `SELECT 1 FROM ciclo_tarefa t JOIN jornada j ON j.id = t.jornada_id WHERE t.ciclo_id = $1 AND j.nucleo_id = ANY($2) LIMIT 1`,
            [c.id, meus],
          )
        : null;
      if (!c || !alcance?.rowCount) throw erro("E-PERM", NEGADO);
      if (c.versao !== p.versaoEsperada) throw erro("E-VER", "O ciclo mudou depois da leitura. Confira a situação atual.");
      if (p.acao === "Encerrar ciclo") {
        const ts = (
          await tx.query<Tarefa>(
            `SELECT id, jornada_id, base, analise_situacao, analise_versao, analise_nota, analise_dimensao, versao
               FROM ciclo_tarefa WHERE ciclo_id = $1`,
            [c.id],
          )
        ).rows;
        for (const t of ts)
          if ((await situacaoTarefa(tx, t, c.tipo)) !== "Concluído")
            throw erro("E-VAL", "Conclua a análise de todas as atividades antes de encerrar o ciclo.");
      }
      const situacao = p.acao === "Encerrar ciclo" ? "Encerrado" : p.acao === "Reabrir ciclo" ? "Aberto" : c.situacao;
      await tx.query(
        `UPDATE ciclo SET prazo = $2::date, situacao = $3, versao = versao + 1, atualizado_em = now() WHERE id = $1`,
        [c.id, p.prazo, situacao],
      );
      await tx.query(
        `INSERT INTO ciclo_historico (ciclo_id, versao, acao, prazo, motivo, autor_id) VALUES ($1, $2, $3, $4::date, $5, $6)`,
        [c.id, c.versao + 1, p.acao, p.prazo, motivo, ator],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'ciclo.esc-27', 'ciclo', $2, $3, $4, 'B', $5)`, [
        ator,
        c.id,
        c.versao,
        c.versao + 1,
        JSON.stringify({ acao: p.acao }),
      ]);
      return { situacao, versao: c.versao + 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-28 · Analisar a tarefa
// ---------------------------------------------------------------------------

export async function analisarTarefa(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: {
    tarefaId: string;
    chaveOperacao: string;
    versaoEsperada: number;
    decisao: string;
    nota: string;
    dimensao?: string;
    atuacao?: string;
  },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  if (p?.decisao !== "Concluído" && p?.decisao !== "Devolvido para ajuste") throw erro("E-VAL", "Escolha o resultado da análise.");
  const nota = textoObrigatorio(p.nota, "Registre a orientação ou a síntese.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "ciclo.esc-28", ator, async () => {
      garantirSessaoApta(sessao);
      const t = (
        await tx.query<Tarefa & { tipo: string; ciclo_situacao: string; nucleo_id: string }>(
          `SELECT t.id, t.jornada_id, t.base, t.analise_situacao, t.analise_versao, t.analise_nota, t.analise_dimensao, t.versao,
                  c.tipo, c.situacao AS ciclo_situacao, j.nucleo_id
             FROM ciclo_tarefa t JOIN ciclo c ON c.id = t.ciclo_id JOIN jornada j ON j.id = t.jornada_id
            WHERE t.id::text = $1 FOR UPDATE OF t`,
          [p.tarefaId],
        )
      ).rows[0];
      const coordenacao =
        !!t && temCompetencia(sessao, "coordenacao") && (await nucleosVigentes(tx, ator)).includes(t.nucleo_id);
      if (!t || !coordenacao) throw erro("E-PERM", NEGADO);
      const origem = escolherAtuacao(sessao, coordenacao, p.atuacao ?? "coordenacao");
      if (t.versao !== p.versaoEsperada) throw erro("E-VER", "A tarefa mudou depois da leitura. Confira a situação atual.");
      if (t.tipo === "Relatório semestral") throw erro("E-VAL", "O relatório é analisado na C-07.");
      if (t.ciclo_situacao === "Encerrado") throw erro("E-VAL", "O ciclo está encerrado.");
      const v = await versaoEntrega(tx, t.jornada_id, t.tipo);
      if (t.analise_situacao === "Devolvido para ajuste" && t.analise_versao === v && p.decisao === "Concluído")
        throw erro("E-VAL", "Aguarde o reenvio da atividade corrigida.");
      if (v <= t.base) throw erro("E-VAL", "Aguarde o envio do professor.");
      if (p.decisao === "Concluído" && t.tipo === "Revisão do mapa" && (await excecoesPendentes(tx, t.jornada_id)) > 0)
        throw erro("E-VAL", "Valide as exceções do mapa antes de concluir.");
      let dimensao = p.decisao === "Devolvido para ajuste" && typeof p.dimensao === "string" ? p.dimensao.trim() || null : null;
      if (p.decisao === "Devolvido para ajuste" && t.tipo === "Revisão do mapa") {
        dimensao = dimensao ?? ALVOS_NIVELAMENTO[0];
        if (!ALVOS_NIVELAMENTO.includes(dimensao as (typeof ALVOS_NIVELAMENTO)[number]))
          throw erro("E-VAL", "Escolha a dimensão a revisar.");
      }
      await tx.query(
        `UPDATE ciclo_tarefa SET analise_situacao = $2, analise_versao = $3, analise_nota = $4, analise_dimensao = $5,
                versao = versao + 1 WHERE id = $1`,
        [t.id, p.decisao, v, nota, dimensao],
      );
      const analiseId = (
        await tx.query<{ id: string }>(
          `INSERT INTO ciclo_tarefa_analise (tarefa_id, situacao, versao_entrega, nota, dimensao, origem, autor_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [t.id, p.decisao, v, nota, dimensao, origem, ator],
        )
      ).rows[0].id;
      // CT-12: a validação formal do mapa gera o marco consolidado, quando há evolução.
      if (p.decisao === "Concluído" && t.tipo === "Revisão do mapa")
        await gerarMarco(tx, { jornadaId: t.jornada_id, versaoValidada: v, analiseId, autorId: ator });
      await tx.query(`SELECT registrar_auditoria($1, 'ciclo.esc-28', 'ciclo_tarefa', $2, $3, $4, 'B', $5)`, [
        ator,
        t.id,
        t.versao,
        t.versao + 1,
        JSON.stringify({ jornada: t.jornada_id, decisao: p.decisao, versaoEntrega: v }),
      ]);
      return { situacao: p.decisao, versao: t.versao + 1 };
    }),
  );
}
