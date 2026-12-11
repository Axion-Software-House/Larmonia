/**
 * C-11 · CT-20 · Conselho Pedagógico Singular (GOV-04; CF-04, CF-05; A-02;
 * `domain/singular-council.ts`).
 *
 * - ESC-79 · abrir: coordenador responsável pela Jornada (com o núcleo dela),
 *   sobre acompanhamento Singular existente; finalidade; recorte só entre os
 *   campos compartilháveis do plano (sem C1, sem C2). A Direção acompanha.
 * - ESC-80 · contribuir: coordenadores participantes, enquanto em discussão;
 *   contribuições simultâneas viram entradas separadas; o autor altera a
 *   própria por nova versão.
 * - ESC-81 · encerrar: só o responsável, com síntese e encaminhamentos, com
 *   versão esperada (contribuição concorrente: E-VER). Encerrar a discussão
 *   não encerra o acompanhamento nem altera Jornada ou titularidade.
 * - Leitura: participantes veem só o recorte (valores da versão do plano
 *   referenciada); a participação não abre outras telas nem registros.
 * - Reabertura: não aprovada nem proibida; não implementada na V1.0.
 */
import type pg from "pg";
import { EXCERPT_FIELDS, MSG } from "../../../domain/singular-council.ts";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { comChaveOperacao } from "../professor/comum.ts";
import { NEGADO } from "./comum.ts";
import { NIVEIS_SUPORTE } from "./singular.ts";

const CHAVES = EXCERPT_FIELDS.map((f) => f.key) as string[];

async function exigirCoordenacao(db: Executor, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  if (temCompetencia(sessao, "direcao") && !temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", MSG.direction);
  const meus = temCompetencia(sessao, "coordenacao") ? await nucleosVigentes(db, sessao.profissionalId) : [];
  if (!meus.length) throw erro("E-PERM", NEGADO);
  return meus;
}

export async function abrirConselho(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { jornadaId: string; chaveOperacao: string; finalidade: string; recorte: string[] },
): Promise<{ conselhoId: string; versao: number; repetida: boolean }> {
  const finalidade = typeof p?.finalidade === "string" ? p.finalidade.trim() : "";
  if (!finalidade) throw erro("E-VAL", MSG.purpose);
  const recorte = [...new Set((Array.isArray(p.recorte) ? p.recorte : []).map(String))];
  if (recorte.some((k) => !CHAVES.includes(k))) throw erro("E-VAL", MSG.protectedField);
  if (!recorte.length) throw erro("E-VAL", MSG.excerpt);
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "conselho.esc-79", ator, async () => {
      const meus = await exigirCoordenacao(tx, sessao);
      const j = (await tx.query<{ nucleo_id: string }>(`SELECT nucleo_id FROM jornada WHERE id::text = $1`, [p.jornadaId])).rows[0];
      // GOV-04: quem abre é o coordenador responsável pela Jornada.
      if (!j || !meus.includes(j.nucleo_id)) throw erro("E-PERM", NEGADO);
      const sg = (
        await tx.query<{ v: number | null }>(`SELECT max(versao) AS v FROM singular_versao WHERE jornada_id = $1`, [p.jornadaId])
      ).rows[0].v;
      if (!sg) throw erro("E-VAL", MSG.noSingular);
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO conselho_singular (jornada_id, singular_versao, recorte, finalidade, responsavel_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [p.jornadaId, sg, recorte, finalidade, ator],
        )
      ).rows[0].id;
      await tx.query(`SELECT registrar_auditoria($1, 'conselho.esc-79', 'conselho_singular', $2, NULL, 1, 'B', $3)`, [
        ator,
        id,
        JSON.stringify({ jornada: p.jornadaId, recorte }),
      ]);
      return { conselhoId: id, versao: 1 };
    }),
  );
}

interface Linha {
  id: string;
  jornada_id: string;
  singular_versao: number;
  recorte: string[];
  responsavel_id: string;
  situacao: string;
  versao: number;
}

async function conselho(tx: Executor, id: string, bloquear = false) {
  return (
    await tx.query<Linha>(
      `SELECT id, jornada_id, singular_versao, recorte, responsavel_id, situacao, versao FROM conselho_singular
        WHERE id::text = $1 ${bloquear ? "FOR UPDATE" : ""}`,
      [id],
    )
  ).rows[0];
}

export async function contribuirNoConselho(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { conselhoId: string; chaveOperacao: string; texto: string; contribuicaoId?: string; versaoContribuicao?: number },
): Promise<{ contribuicaoId: string; versao: number; repetida: boolean }> {
  const texto = typeof p?.texto === "string" ? p.texto.trim() : "";
  if (!texto) throw erro("E-VAL", MSG.text);
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "conselho.esc-80", ator, async () => {
      await exigirCoordenacao(tx, sessao);
      // Trava compartilhada: contribuições não esperam umas pelas outras.
      const c = (
        await tx.query<Linha>(
          `SELECT id, jornada_id, singular_versao, recorte, responsavel_id, situacao, versao FROM conselho_singular
            WHERE id::text = $1 FOR SHARE`,
          [p.conselhoId],
        )
      ).rows[0];
      if (!c) throw erro("E-PERM", NEGADO);
      if (c.situacao === "Encerrada") throw erro("E-VAL", MSG.closed);
      let contribuicaoId = p.contribuicaoId;
      let versao = 1;
      if (contribuicaoId) {
        const atual = (
          await tx.query<{ autor_id: string; versao: number }>(
            `SELECT autor_id, versao FROM conselho_contribuicao WHERE contribuicao_id::text = $1 AND conselho_id = $2
              ORDER BY versao DESC LIMIT 1`,
            [contribuicaoId, c.id],
          )
        ).rows[0];
        if (!atual) throw erro("E-VAL", "Contribuição não encontrada.");
        if (atual.autor_id !== ator) throw erro("E-PERM", MSG.notAuthor);
        if (atual.versao !== p.versaoContribuicao) throw erro("E-VER", "A contribuição mudou depois da leitura.");
        versao = atual.versao + 1;
      } else contribuicaoId = (await tx.query<{ id: string }>(`SELECT gen_random_uuid() AS id`)).rows[0].id;
      await tx.query(
        `INSERT INTO conselho_contribuicao (conselho_id, contribuicao_id, versao, texto, autor_id) VALUES ($1, $2, $3, $4, $5)`,
        [c.id, contribuicaoId, versao, texto, ator],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'conselho.esc-80', 'conselho_singular', $2, NULL, NULL, 'B', $3)`, [
        ator,
        c.id,
        JSON.stringify({ contribuicao: contribuicaoId, versao }),
      ]);
      return { contribuicaoId: contribuicaoId!, versao };
    }),
  );
}

export async function encerrarConselho(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { conselhoId: string; chaveOperacao: string; versaoEsperada: number; sintese: string; encaminhamentos?: string[] },
): Promise<{ situacao: string; repetida: boolean }> {
  const sintese = typeof p?.sintese === "string" ? p.sintese.trim() : "";
  if (!sintese) throw erro("E-VAL", MSG.synthesis);
  const encaminhamentos = (Array.isArray(p.encaminhamentos) ? p.encaminhamentos : []).map((x) => String(x).trim()).filter(Boolean);
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "conselho.esc-81", ator, async () => {
      await exigirCoordenacao(tx, sessao);
      const c = await conselho(tx, p.conselhoId, true);
      if (!c) throw erro("E-PERM", NEGADO);
      if (c.responsavel_id !== ator) throw erro("E-PERM", MSG.notResponsible);
      if (c.situacao === "Encerrada") throw erro("E-VAL", MSG.alreadyClosed);
      // Versão esperada: a discussão (com o número de contribuições) como estava na leitura.
      const total = (
        await tx.query<{ n: number }>(`SELECT count(*)::int AS n FROM conselho_contribuicao WHERE conselho_id = $1`, [c.id])
      ).rows[0].n;
      if (c.versao + total !== p.versaoEsperada)
        throw erro("E-VER", "A discussão mudou depois da leitura. Confira as contribuições antes de encerrar.");
      await tx.query(
        `UPDATE conselho_singular SET situacao = 'Encerrada', sintese = $2, encaminhamentos = $3, encerrado_em = now(),
                versao = versao + 1 WHERE id = $1`,
        [c.id, sintese, encaminhamentos],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'conselho.esc-81', 'conselho_singular', $2, $3, $4, 'B', '{}')`, [
        ator,
        c.id,
        c.versao,
        c.versao + 1,
      ]);
      return { situacao: "Encerrada" };
    }),
  );
}

async function montarConselho(db: Executor, sessao: SessaoPortal, id: string) {
  const c = (
    await db.query<
      Linha & {
        finalidade: string;
        sintese: string | null;
        encaminhamentos: string[];
        responsavel: string;
        criadoEm: string;
        encerradoEm: string | null;
      }
    >(
      `SELECT cs.id, cs.jornada_id, cs.singular_versao, cs.recorte, cs.responsavel_id, cs.situacao, cs.versao, cs.finalidade,
              cs.sintese, cs.encaminhamentos, p.nome_exibicao AS responsavel,
              to_char(cs.criado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "criadoEm",
              to_char(cs.encerrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "encerradoEm"
         FROM conselho_singular cs JOIN profissional p ON p.id = cs.responsavel_id WHERE cs.id::text = $1`,
      [id],
    )
  ).rows[0];
  if (!c) return null;
  const plano = (
    await db.query<{ foco: string; nivel: number | null; especialista: string | null; estrategias: string[]; responsavel: string; revisao: string | null }>(
      `SELECT foco, nivel, especialista, estrategias, responsavel, revisao::text AS revisao FROM singular_versao
        WHERE jornada_id = $1 AND versao = $2`,
      [c.jornada_id, c.singular_versao],
    )
  ).rows[0];
  const valor: Record<string, string> = {
    focus: plano.foco,
    level: plano.nivel ? NIVEIS_SUPORTE[plano.nivel - 1] : "",
    specialist: plano.especialista ?? "",
    plan: plano.estrategias.join("; "),
    responsible: plano.responsavel,
    review: plano.revisao ?? "",
  };
  const todasContribs = (
    await db.query<{
      contribuicaoId: string;
      versao: number;
      texto: string;
      autorId: string;
      autorNome: string;
      registradoEm: string;
    }>(
      `SELECT cc.contribuicao_id AS "contribuicaoId", cc.versao, cc.texto,
              cc.autor_id AS "autorId", p.nome_exibicao AS "autorNome",
              to_char(cc.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM conselho_contribuicao cc JOIN profissional p ON p.id = cc.autor_id
        WHERE cc.conselho_id = $1 ORDER BY cc.contribuicao_id, cc.versao DESC`,
      [c.id],
    )
  ).rows;
  const porId = new Map<string, typeof todasContribs>();
  for (const row of todasContribs) {
    const arr = porId.get(row.contribuicaoId) ?? [];
    arr.push(row);
    porId.set(row.contribuicaoId, arr);
  }
  const contribuicoes = [...porId.values()]
    .map((versoes) => {
      const atual = versoes[0];
      return {
        contribuicaoId: atual.contribuicaoId,
        versao: atual.versao,
        texto: atual.texto,
        autorNome: atual.autorNome,
        souAutor: atual.autorId === sessao.profissionalId,
        registradoEm: atual.registradoEm,
        anteriores: versoes.slice(1).map((v) => ({
          versao: v.versao,
          texto: v.texto,
          registradoEm: v.registradoEm,
        })),
      };
    })
    .sort((a, b) => a.registradoEm.localeCompare(b.registradoEm));
  const total = todasContribs.length;
  return {
    id: c.id,
    jornadaId: c.jornada_id,
    situacao: c.situacao,
    finalidade: c.finalidade,
    responsavelId: c.responsavel_id,
    responsavelNome: c.responsavel,
    souResponsavel: c.responsavel_id === sessao.profissionalId,
    criadoEm: c.criadoEm,
    encerradoEm: c.encerradoEm,
    /** Enviar como `versaoEsperada` ao encerrar. */
    versaoEsperada: c.versao + total,
    recorte: c.recorte.map((k) => ({ chave: k, rotulo: EXCERPT_FIELDS.find((f) => f.key === k)?.label ?? k, valor: valor[k] })),
    contribuicoes,
    sintese: c.sintese,
    encaminhamentos: c.encaminhamentos,
  };
}

/** Leitura: o recorte (valores da versão referenciada), contribuições e síntese. */
export async function lerConselho(db: pg.Pool, sessao: SessaoPortal, id: string) {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  if (!direcao) await exigirCoordenacao(db, sessao);
  const c = await montarConselho(db, sessao, id);
  if (!c) throw erro("E-PERM", NEGADO);
  return c;
}

/** Lista todos os conselhos da Jornada (para compor `lerSingular`, mantendo só o recorte). */
export async function conselhosDaJornada(db: Executor, sessao: SessaoPortal, jornadaId: string) {
  const ids = (
    await db.query<{ id: string }>(
      `SELECT id FROM conselho_singular WHERE jornada_id = $1 ORDER BY criado_em DESC`,
      [jornadaId],
    )
  ).rows;
  const lista = [];
  for (const row of ids) {
    const item = await montarConselho(db, sessao, row.id);
    if (item) lista.push(item);
  }
  return lista;
}

/** C-11 · CT-20 · Lista todas as discussões do Conselho com apenas o recorte compartilhável. */
export async function listarConselhos(db: pg.Pool, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  if (!direcao) await exigirCoordenacao(db, sessao);
  const rows = (
    await db.query<{
      id: string;
      jornadaId: string;
      pessoaNome: string;
      descricao: string;
      nucleoId: string;
      nucleoNome: string;
    }>(
      `SELECT cs.id, cs.jornada_id AS "jornadaId", pe.nome AS "pessoaNome",
              j.descricao, j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome"
         FROM conselho_singular cs
         JOIN jornada j ON j.id = cs.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
        ORDER BY cs.criado_em DESC`,
    )
  ).rows;
  const out = [];
  for (const r of rows) {
    const c = await montarConselho(db, sessao, r.id);
    if (c) out.push({ ...c, pessoaNome: r.pessoaNome, descricao: r.descricao, nucleoId: r.nucleoId, nucleoNome: r.nucleoNome });
  }
  return out;
}
