/**
 * ESC-10, ESC-11 e ESC-12 · Pedidos de apoio do professor (EN-16, EN-17,
 * P-06).
 *
 * As regras de negócio são as do domínio já validado (`domain/support.ts`),
 * aplicadas no servidor sobre o pedido lido do banco: assunto, observação,
 * estratégias e prioridade obrigatórios; um pedido aberto por assunto e
 * Jornada; retorno ligado a uma orientação ou pedido de complemento que
 * aguarda resposta; atualização espontânea só sem solicitação pendente;
 * situação e próximo ator recalculados pelo próprio domínio.
 *
 * Servidor:
 * - quem pede e responde é o professor vigente da Jornada (titular ou
 *   substituto; inventário D-PD-20, ESC-10 e ESC-11);
 * - o professor nunca lê entradas internas da Coordenação (C1);
 * - concorrência: o professor envia quantas entradas visíveis viu
 *   (`historicoEsperado`); se mudou, E-VER (mesma regra do B2.1);
 * - chave de operação, auditoria referencial (sem texto) e eventos da linha
 *   do tempo ("Pedido de apoio registrado", "Retorno à Coordenação");
 * - ESC-12: marca de leitura técnica por pessoa, para a novidade; não é
 *   confirmação de recebimento.
 */
import type pg from "pg";
import type { LogEntry, PortalState, Support } from "../../../domain/models.ts";
import {
  actor,
  awaitingReply,
  closed,
  createSupport,
  publicLog,
  reply,
} from "../../../domain/support.ts";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao, registrarEvento } from "./comum.ts";

const NEGADO = "Acesso não autorizado.";

async function professorVigente(db: Executor, sessao: SessaoPortal, jornadaId: string) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) return false;
  const r = await db.query(
    `SELECT 1 FROM periodo_titularidade
      WHERE jornada_id = $1 AND profissional_id = $2 AND tipo IN ('titular', 'substituicao')
        AND inicio <= current_date AND (fim IS NULL OR fim >= current_date) LIMIT 1`,
    [jornadaId, sessao.profissionalId],
  );
  return (r.rowCount ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// Pedido do banco ↔ formato do domínio
// ---------------------------------------------------------------------------

interface LinhaPedido {
  id: string;
  jornada_id: string;
  assunto: string;
  contexto: string;
  estrategias: string[];
  prioridade_professor: string;
  prioridade_coordenacao: string | null;
  situacao: string;
  proximo_ator: string;
  responsavel: string | null;
  prazo: string | null;
  versao: number;
}

async function carregar(db: Executor, pedidoId: string, bloquear = false): Promise<
  { linha: LinhaPedido; pedido: Support } | null
> {
  const p = (
    await db.query<LinhaPedido>(
      `SELECT id, jornada_id, assunto, contexto, estrategias, prioridade_professor,
              prioridade_coordenacao, situacao, proximo_ator, responsavel, prazo::text AS prazo, versao
         FROM pedido_apoio WHERE id = $1 ${bloquear ? "FOR UPDATE" : ""}`,
      [pedidoId],
    )
  ).rows[0];
  if (!p) return null;
  const e = await db.query<{
    id: string;
    tipo: string;
    texto: string;
    autor: string;
    interna: boolean;
    origem: "direcao" | "coordenacao" | null;
    decisao: string | null;
    espera_resposta: boolean | null;
    responder_a: string | null;
    em_resposta_a: string | null;
    resultado: string | null;
    tipo_retorno: string | null;
    motivo: string | null;
    pertinencia: unknown;
    at: string;
  }>(
    `SELECT e.id, e.tipo, e.texto, pr.nome_exibicao AS autor, e.interna, e.origem, e.decisao,
            e.espera_resposta, e.responder_a, e.em_resposta_a, e.resultado, e.tipo_retorno,
            e.motivo, e.pertinencia,
            to_char(e.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at
       FROM pedido_apoio_entrada e JOIN profissional pr ON pr.id = e.autor_id
      WHERE e.pedido_id = $1 ORDER BY e.ordem`,
    [pedidoId],
  );
  const log: LogEntry[] = e.rows.map((x) => ({
    id: x.id,
    text: x.texto,
    at: x.at,
    author: x.autor,
    kind: x.tipo,
    ...(x.interna ? { internal: true } : {}),
    ...(x.origem ? { origin: x.origem } : {}),
    ...(x.decisao ? { decision: x.decisao } : {}),
    ...(x.espera_resposta !== null ? { expectsReply: x.espera_resposta } : {}),
    ...(x.responder_a ? { replyTo: x.responder_a as "coordenacao" } : {}),
    ...(x.em_resposta_a ? { inReplyTo: x.em_resposta_a } : {}),
    ...(x.resultado ? { outcome: x.resultado } : {}),
    ...(x.tipo_retorno ? { returnKind: "atualizacao" as const } : {}),
    ...(x.motivo ? { reason: x.motivo } : {}),
    ...(x.pertinencia ? { pertinence: x.pertinencia as LogEntry["pertinence"] } : {}),
  }));
  return {
    linha: p,
    pedido: {
      id: p.id,
      person: p.jornada_id,
      members: [p.jornada_id],
      kind: p.assunto,
      scope: "Este aluno",
      context: p.contexto,
      strategies: p.estrategias,
      priority: p.prioridade_professor,
      teacherPriority: p.prioridade_professor,
      ...(p.prioridade_coordenacao ? { coordPriority: p.prioridade_coordenacao } : {}),
      ...(p.responsavel ? { responsible: p.responsavel } : {}),
      deadline: p.prazo ?? "",
      nextActor: p.proximo_ator,
      state: p.situacao,
      log,
    },
  };
}

/** Estado mínimo para as funções puras do domínio. */
const estado = (supports: Support[]): PortalState =>
  ({ supports, events: [], professor: { read: {} } }) as unknown as PortalState;

// ---------------------------------------------------------------------------
// Leitura (P-06)
// ---------------------------------------------------------------------------

export interface EntradaVisivel {
  id: string;
  tipo: string;
  texto: string;
  autorNome: string;
  registradoEm: string;
  origem: "direcao" | "coordenacao" | null;
  esperaResposta: boolean;
  emRespostaA: string | null;
  resultado: string | null;
  /** Orientação ou pedido de complemento que aguarda resposta do professor. */
  aguardaResposta: boolean;
}

export interface PedidoVisivel {
  id: string;
  jornadaId: string;
  assunto: string;
  contexto: string;
  estrategias: string[];
  prioridade: string;
  situacao: string;
  /** "Ação da coordenação", "Aguardando professor" ou "Encerrados". */
  ator: string;
  responsavel: string | null;
  prazo: string | null;
  /** Quantidade de entradas visíveis: enviar de volta ao responder. */
  historicoEsperado: number;
  /** Há orientação que o professor ainda não viu (ESC-12). */
  novaOrientacao: boolean;
  historico: EntradaVisivel[];
}

const chaveLeitura = (s: Support) =>
  publicLog(s)
    .filter((l) => l.kind === "orientation")
    .map((l) => l.id)
    .join("|");

function visivel(s: Support, lidaChave: string | null): PedidoVisivel {
  const pub = publicLog(s);
  const chave = chaveLeitura(s);
  return {
    id: s.id,
    jornadaId: s.person,
    assunto: s.kind,
    contexto: s.context,
    estrategias: s.strategies,
    prioridade: s.teacherPriority ?? s.priority,
    situacao: s.state,
    ator: actor(s),
    responsavel: s.responsible ?? null,
    prazo: s.deadline || null,
    historicoEsperado: pub.length,
    novaOrientacao: !!chave && chave !== lidaChave,
    historico: pub.map((l) => ({
      id: l.id!,
      tipo: l.kind ?? "",
      texto: l.text,
      autorNome: l.author,
      registradoEm: l.at,
      origem: l.origin ?? null,
      esperaResposta: l.expectsReply === true,
      emRespostaA: l.inReplyTo ?? null,
      resultado: (l.outcome as string | undefined) || null,
      aguardaResposta: awaitingReply(s, l),
    })),
  };
}

export async function listarPedidos(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId?: string,
): Promise<PedidoVisivel[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  if (jornadaId && !(await professorVigente(db, sessao, jornadaId))) throw erro("E-PERM", NEGADO);
  const ids = (
    await db.query<{ id: string; chave: string | null }>(
      `SELECT pa.id, l.chave FROM pedido_apoio pa
         LEFT JOIN leitura_pedido_apoio l ON l.pedido_id = pa.id AND l.profissional_id = $1
        WHERE EXISTS (SELECT 1 FROM periodo_titularidade pt
                       WHERE pt.jornada_id = pa.jornada_id AND pt.profissional_id = $1
                         AND pt.tipo IN ('titular', 'substituicao')
                         AND pt.inicio <= current_date AND (pt.fim IS NULL OR pt.fim >= current_date))
          AND ($2::uuid IS NULL OR pa.jornada_id = $2)
        ORDER BY pa.criado_em DESC, pa.id`,
      [sessao.profissionalId, jornadaId ?? null],
    )
  ).rows;
  const out: PedidoVisivel[] = [];
  for (const x of ids) out.push(visivel((await carregar(db, x.id))!.pedido, x.chave));
  return out;
}

export async function lerPedido(
  db: pg.Pool,
  sessao: SessaoPortal,
  pedidoId: string,
): Promise<PedidoVisivel> {
  const c = await carregar(db, pedidoId);
  if (!c || !(await professorVigente(db, sessao, c.linha.jornada_id))) throw erro("E-PERM", NEGADO);
  const lida = (
    await db.query<{ chave: string }>(
      `SELECT chave FROM leitura_pedido_apoio WHERE pedido_id = $1 AND profissional_id = $2`,
      [pedidoId, sessao.profissionalId],
    )
  ).rows[0];
  return visivel(c.pedido, lida?.chave ?? null);
}

// ---------------------------------------------------------------------------
// ESC-10 · Criar pedido
// ---------------------------------------------------------------------------

export interface PedidoNovoApoio {
  jornadaId: string;
  chaveOperacao: string;
  assunto: string;
  contexto: string;
  estrategias: string[];
  /** "Preciso de orientação", "Precisa ser visto em breve" ou "É urgente". */
  prioridade: string;
}

async function proximaOrdem(tx: Executor, pedidoId: string) {
  return (
    await tx.query<{ n: number }>(
      `SELECT COALESCE(max(ordem), 0) + 1 AS n FROM pedido_apoio_entrada WHERE pedido_id = $1`,
      [pedidoId],
    )
  ).rows[0].n;
}

export async function criarPedido(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoNovoApoio,
): Promise<{ pedidoId: string; repetida: boolean }> {
  const entrada = {
    person: p?.jornadaId,
    kind: String(p?.assunto ?? "").trim(),
    context: String(p?.contexto ?? "").trim(),
    strategies: (Array.isArray(p?.estrategias) ? p.estrategias : [])
      .map((x) => String(x).trim())
      .filter(Boolean),
    priority: String(p?.prioridade ?? ""),
  };
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "apoio.esc-10", ator, async () => {
      await tx.query(`SELECT 1 FROM jornada WHERE id = $1 FOR UPDATE`, [p.jornadaId]);
      if (!(await professorVigente(tx, sessao, p.jornadaId))) throw erro("E-PERM", NEGADO);
      // Regras do domínio: campos e um pedido aberto por assunto.
      const abertos: Support[] = [];
      for (const r of (
        await tx.query<{ id: string }>(
          `SELECT id FROM pedido_apoio WHERE jornada_id = $1 AND situacao NOT IN ('Concluído', 'Cancelado')`,
          [p.jornadaId],
        )
      ).rows)
        abertos.push((await carregar(tx, r.id))!.pedido);
      try {
        createSupport(estado(abertos), entrada, "novo", "agora");
      } catch (e) {
        throw erro("E-VAL", (e as Error).message);
      }
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO pedido_apoio (jornada_id, assunto, contexto, estrategias, prioridade_professor, criado_por)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [p.jornadaId, entrada.kind, entrada.context, entrada.strategies, entrada.priority, ator],
        )
      ).rows[0].id;
      await tx.query(
        `INSERT INTO pedido_apoio_entrada (pedido_id, ordem, tipo, texto, autor_id) VALUES ($1, 1, 'request', $2, $3)`,
        [id, entrada.context, ator],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'apoio.esc-10', 'pedido_apoio', $2, NULL, 1, 'B', $3)`, [
        ator,
        id,
        JSON.stringify({ jornada: p.jornadaId }),
      ]);
      await registrarEvento(tx, {
        titulo: "Pedido de apoio registrado",
        texto: entrada.kind,
        autorId: ator,
        operacao: "apoio.esc-10",
        referenciaId: id,
        jornadas: [p.jornadaId],
      });
      return { pedidoId: id };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-11 · Responder, complementar ou atualizar
// ---------------------------------------------------------------------------

export interface PedidoRetorno {
  pedidoId: string;
  chaveOperacao: string;
  /** Quantidade de entradas visíveis exibidas (`historicoEsperado`). */
  historicoEsperado: number;
  texto: string;
  /** Como a orientação ajudou (obrigatório ao responder orientação). */
  resultado?: string;
  /** Orientação ou pedido de complemento respondido. */
  emRespostaA?: string;
  /** "atualizacao": atualização espontânea sobre o pedido. */
  tipoRetorno?: "atualizacao";
}

export async function responderPedido(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoRetorno,
): Promise<{ situacao: string; ator: string; repetida: boolean }> {
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "apoio.esc-11", ator, async () => {
      const c = await carregar(tx, p.pedidoId, true);
      if (!c || !(await professorVigente(tx, sessao, c.linha.jornada_id))) throw erro("E-PERM", NEGADO);
      if (closed(c.pedido)) throw erro("E-VAL", "Este pedido está encerrado. Consulte o histórico.");
      if (publicLog(c.pedido).length !== p.historicoEsperado)
        throw erro("E-VER", "O pedido mudou. Confira o histórico antes de registrar.");
      let depois: Support;
      try {
        depois = reply(
          estado([c.pedido]),
          c.pedido.id,
          String(p.texto ?? ""),
          String(p.resultado ?? ""),
          "agora",
          undefined,
          p.emRespostaA || undefined,
          p.tipoRetorno,
        ).supports[0];
      } catch (e) {
        throw erro("E-VAL", (e as Error).message);
      }
      const nova = depois.log.at(-1)!;
      await tx.query(
        `INSERT INTO pedido_apoio_entrada (pedido_id, ordem, tipo, texto, autor_id, responder_a,
           em_resposta_a, resultado, tipo_retorno)
         VALUES ($1, $2, 'teacher-return', $3, $4, $5, $6, $7, $8)`,
        [
          c.pedido.id,
          await proximaOrdem(tx, c.pedido.id),
          nova.text,
          ator,
          nova.replyTo ?? null,
          nova.inReplyTo ?? null,
          (nova.outcome as string) || null,
          nova.returnKind ?? null,
        ],
      );
      await tx.query(
        `UPDATE pedido_apoio SET situacao = $2, proximo_ator = $3, versao = versao + 1, atualizado_em = now()
          WHERE id = $1`,
        [c.pedido.id, depois.state, depois.nextActor],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'apoio.esc-11', 'pedido_apoio', $2, $3, $4, 'B', $5)`,
        [
          ator,
          c.pedido.id,
          c.linha.versao,
          c.linha.versao + 1,
          JSON.stringify({ jornada: c.linha.jornada_id, ...(nova.inReplyTo ? { emRespostaA: nova.inReplyTo } : {}) }),
        ],
      );
      // O professor viu as orientações ao responder.
      await marcar(tx, c.pedido, ator);
      await registrarEvento(tx, {
        titulo: "Retorno à Coordenação",
        texto: nova.text.split(" · ")[0],
        autorId: ator,
        operacao: "apoio.esc-11",
        referenciaId: c.pedido.id,
        jornadas: [c.linha.jornada_id],
      });
      return { situacao: depois.state, ator: actor(depois) };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-12 · Marcar como lido
// ---------------------------------------------------------------------------

async function marcar(tx: Executor, s: Support, profissionalId: string) {
  await tx.query(
    `INSERT INTO leitura_pedido_apoio (pedido_id, profissional_id, chave) VALUES ($1, $2, $3)
     ON CONFLICT (pedido_id, profissional_id) DO UPDATE SET chave = EXCLUDED.chave, lida_em = now()`,
    [s.id, profissionalId, chaveLeitura(s)],
  );
}

export async function marcarPedidoLido(
  db: pg.Pool,
  sessao: SessaoPortal,
  pedidoId: string,
): Promise<{ lido: true }> {
  const c = await carregar(db, pedidoId);
  if (!c || !(await professorVigente(db, sessao, c.linha.jornada_id))) throw erro("E-PERM", NEGADO);
  await marcar(db, c.pedido, sessao.profissionalId);
  return { lido: true };
}
