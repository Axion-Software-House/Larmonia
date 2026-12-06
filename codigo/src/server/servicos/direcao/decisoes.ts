/**
 * D-02 · Decisão institucional sobre o pedido (EN-20; ESC-41) e
 * encaminhamento Direção → Coordenação (EN-18, EN-19; ESC-39, ESC-40;
 * DI-02, DEC-03, B2.2; GOV-06).
 *
 * Regras do domínio já validado, aplicadas no servidor:
 * - `domain/forwarding.ts` (`applyDecision`, `actOnForwarding`): a providência
 *   compartilhável cria ou atualiza o encaminhamento; a situação é calculada
 *   pelos eventos; a Coordenação confirma o recebimento antes de providência,
 *   conclusão ou devolução; a Direção reenvia ou encerra o devolvido;
 * - `domain/support.ts` (`orientFromDirection`): a orientação compartilhável
 *   entra no histórico do pedido, com finalidade e conferência do histórico;
 * - `domain/direction-signature.ts` (GOV-06): assinatura "Direção Larmonia"
 *   por padrão; com "Sim", o nome; a autoria interna é sempre gravada.
 *
 * Servidor: a decisão é da Direção, sobre a situação institucional do pedido
 * (CT-15: diretora impedida não decide; duas impedidas, decisão pendente de
 * encaminhamento institucional; designação acionada, quem atua), pela
 * política `autorizarDecisaoMerito`. A fundamentação é C2: só a Direção lê.
 */
import type pg from "pg";
import { signatureFields } from "../../../domain/direction-signature.ts";
import {
  actOnForwarding,
  applyDecision,
  forwardingCurrent,
  forwardingStatus,
  STALE_FORWARDING,
  type ForwardingAction,
} from "../../../domain/forwarding.ts";
import type { Forwarding, PortalState, Support } from "../../../domain/models.ts";
import { orientFromDirection, STALE_LOG, type Purpose } from "../../../domain/support.ts";
import { autorizarDecisaoMerito, autorizarLeituraCategoria, garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro, ErroServico } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { carregarPedido, gravarConducao, gravarEntradasNovas } from "../apoio/pedido-db.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { escolherAtuacao, NEGADO, textoObrigatorio } from "../coordenacao/comum.ts";
import { comChaveOperacao } from "../professor/comum.ts";

export const ESPECIFICA = "Orientação específica ao professor";
export const SOMENTE_EQUIPE = "Somente equipe autorizada";
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function traduzir(e: unknown): never {
  if (e instanceof ErroServico) throw e;
  const m = (e as Error).message;
  throw erro(m === STALE_LOG || m === STALE_FORWARDING ? "E-VER" : "E-VAL", m);
}

/** Situação institucional do pedido (criada na primeira decisão). */
export async function situacaoDoPedido(tx: Executor, pedidoId: string): Promise<string> {
  const ref = "pedido:" + pedidoId;
  await tx.query(
    `INSERT INTO situacao_institucional (referencia, tipo) VALUES ($1, 'esc-41') ON CONFLICT (referencia) DO NOTHING`,
    [ref],
  );
  return (await tx.query<{ id: string }>(`SELECT id FROM situacao_institucional WHERE referencia = $1`, [ref])).rows[0].id;
}

/** Encaminhamentos do pedido no formato do domínio. */
export async function carregarEncaminhamentos(db: Executor, pedidoId: string, jornadaId: string): Promise<Forwarding[]> {
  const fs = (
    await db.query<{ id: string; decisao_versao: number; providencia: string; responsavel: string; prazo: string | null }>(
      `SELECT id, decisao_versao, providencia, responsavel, prazo::text AS prazo FROM encaminhamento
        WHERE pedido_id = $1 ORDER BY criado_em, id`,
      [pedidoId],
    )
  ).rows;
  const out: Forwarding[] = [];
  for (const f of fs) {
    const ev = (
      await db.query<{
        id: string;
        tipo: Forwarding["events"][number]["type"];
        texto: string | null;
        origem: "direcao" | "coordenacao";
        decisao_versao: number | null;
        providencia: string | null;
        responsavel: string | null;
        prazo: string | null;
        autor: string;
        at: string;
      }>(
        `SELECT e.id, e.tipo, e.texto, e.origem, e.decisao_versao, e.providencia, e.responsavel, e.prazo::text AS prazo,
                p.nome_exibicao AS autor,
                to_char(e.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at
           FROM encaminhamento_evento e JOIN profissional p ON p.id = e.autor_id
          WHERE e.encaminhamento_id = $1 ORDER BY e.ordem`,
        [f.id],
      )
    ).rows;
    out.push({
      id: f.id,
      supportId: pedidoId,
      person: jornadaId,
      decisionKey: "decision:" + pedidoId,
      decisionVersion: f.decisao_versao,
      request: f.providencia,
      responsible: f.responsavel,
      due: f.prazo ?? "",
      origin: "direcao",
      events: ev.map((e) => ({
        id: e.id,
        type: e.tipo,
        at: e.at,
        author: e.autor,
        origin: e.origem,
        ...(e.texto ? { text: e.texto } : {}),
        ...(e.decisao_versao !== null ? { decisionVersion: e.decisao_versao } : {}),
        ...(e.providencia !== null ? { request: e.providencia } : {}),
        ...(e.responsavel !== null ? { responsible: e.responsavel } : {}),
        ...(e.prazo !== null ? { due: e.prazo } : {}),
      })),
    });
  }
  return out;
}

/** Grava o que o domínio acrescentou: encaminhamentos novos e eventos novos. */
async function gravarEncaminhamentos(tx: Executor, pedidoId: string, antes: Forwarding[], depois: Forwarding[], autorId: string) {
  for (const f of depois) {
    const anterior = antes.find((x) => x.id === f.id);
    let id = f.id;
    if (!anterior)
      id = (
        await tx.query<{ id: string }>(
          `INSERT INTO encaminhamento (pedido_id, decisao_versao, providencia, responsavel, prazo)
           VALUES ($1, $2, $3, $4, $5::date) RETURNING id`,
          [pedidoId, f.decisionVersion, f.request, f.responsible, f.due || null],
        )
      ).rows[0].id;
    const novos = f.events.slice(anterior?.events.length ?? 0);
    let ordem = anterior?.events.length ?? 0;
    for (const e of novos)
      await tx.query(
        `INSERT INTO encaminhamento_evento (encaminhamento_id, ordem, tipo, texto, origem, decisao_versao, providencia,
           responsavel, prazo, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::date, $10)`,
        [
          id,
          ++ordem,
          e.type,
          e.text ?? null,
          e.origin,
          e.decisionVersion ?? null,
          e.request ?? null,
          e.responsible ?? null,
          e.due || null,
          autorId,
        ],
      );
  }
}

const estado = (supports: Support[], forwardings: Forwarding[]): PortalState =>
  ({ supports, forwardings, events: [], professor: { read: {} }, coordination: {} }) as unknown as PortalState;

// ---------------------------------------------------------------------------
// Leitura (D-02)
// ---------------------------------------------------------------------------

export interface EncaminhamentoLido {
  id: string;
  situacao: string;
  providencia: string;
  responsavel: string;
  prazo: string;
  /** Quantidade de eventos: enviar como `eventosEsperados`. */
  eventosEsperados: number;
  eventos: Forwarding["events"];
}

const lerEncaminhamento = (f: Forwarding): EncaminhamentoLido => {
  const c = forwardingCurrent(f);
  return {
    id: f.id,
    situacao: forwardingStatus(f),
    providencia: c.request,
    responsavel: c.responsible,
    prazo: c.due,
    eventosEsperados: f.events.length,
    eventos: f.events,
  };
};

export async function lerSituacaoDoPedido(db: pg.Pool, sessao: SessaoPortal, pedidoId: string) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const c = await carregarPedido(db, pedidoId);
  if (!c) throw erro("E-PERM", NEGADO);
  // C1 do pedido: leitura da Direção registrada (LR).
  await autorizarLeituraCategoria(db, sessao, { categoria: "C1", jornadaId: c.linha.jornada_id });
  const sit = (
    await db.query<{ id: string; estado: string }>(`SELECT id, estado FROM situacao_institucional WHERE referencia = $1`, [
      "pedido:" + pedidoId,
    ])
  ).rows[0];
  if (sit) await autorizarLeituraCategoria(db, sessao, { categoria: "C2", situacaoId: sit.id });
  const decisoes = (
    await db.query<{
      versao: number;
      fundamentacao: string;
      responsavel: string;
      proximaRevisao: string;
      providencia: string | null;
      compartilhamento: string;
      autorNome: string;
      registradoEm: string;
    }>(
      `SELECT d.versao, d.fundamentacao, d.responsavel, d.proxima_revisao::text AS "proximaRevisao", d.providencia,
              d.compartilhamento, p.nome_exibicao AS "autorNome",
              to_char(d.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM decisao_institucional d JOIN profissional p ON p.id = d.autor_id
        WHERE d.pedido_id = $1 ORDER BY d.versao DESC`,
      [pedidoId],
    )
  ).rows;
  return {
    pedidoId,
    jornadaId: c.linha.jornada_id,
    situacaoInstitucional: sit?.estado ?? "aberta",
    situacaoPedido: c.pedido.state,
    /** Histórico completo, com a autoria interna (D-02) e a assinatura exibida. */
    historico: c.pedido.log.map((l) => ({
      id: l.id!,
      tipo: l.kind ?? "",
      texto: l.text,
      autorNome: l.author,
      assinatura: typeof l.signature === "string" ? l.signature : null,
      interna: !!l.internal,
      origem: l.origin ?? null,
      registradoEm: l.at,
    })),
    historicoEsperado: c.pedido.log.length,
    /** 0 sem decisão: enviar como `versaoEsperada`. */
    versaoDecisao: decisoes[0]?.versao ?? 0,
    decisoes,
    encaminhamentos: (await carregarEncaminhamentos(db, pedidoId, c.linha.jornada_id)).map(lerEncaminhamento),
  };
}

// ---------------------------------------------------------------------------
// ESC-41 · Decisão institucional
// ---------------------------------------------------------------------------

export interface PedidoDecisaoInstitucional {
  pedidoId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  fundamentacao: string;
  responsavel: string;
  proximaRevisao: string;
  providencia?: string;
  compartilhamento: string;
  orientacao?: string;
  finalidade?: Purpose;
  /** GOV-06: "Sim" mostra o nome; padrão "Não" ("Direção Larmonia"). */
  identificar?: string;
  /** Tamanho do histórico do pedido exibido (orientação). */
  historicoEsperado?: number;
}

export async function registrarDecisaoInstitucional(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoDecisaoInstitucional,
): Promise<{ versao: number; encaminhamento: string | null; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const fundamentacao = textoObrigatorio(p?.fundamentacao, "Registre a decisão e a fundamentação.");
  const responsavel = textoObrigatorio(p.responsavel, "Informe o responsável pela continuidade.");
  if (!DATA.test(String(p.proximaRevisao))) throw erro("E-VAL", "Informe o prazo da próxima revisão.");
  if (p.compartilhamento !== SOMENTE_EQUIPE && p.compartilhamento !== ESPECIFICA)
    throw erro("E-VAL", "Escolha o compartilhamento com o professor.");
  const especifica = p.compartilhamento === ESPECIFICA;
  const orientacao = typeof p.orientacao === "string" ? p.orientacao.trim() : "";
  if (especifica && !orientacao) throw erro("E-VAL", "Escreva a orientação que será compartilhada.");
  if (especifica && p.finalidade !== "reply" && p.finalidade !== "info")
    throw erro("E-VAL", "Escolha a finalidade da orientação.");
  const providencia = typeof p.providencia === "string" ? p.providencia.trim() : "";
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "decisao.esc-41", ator, async () => {
      const c = await carregarPedido(tx, p.pedidoId, true);
      if (!c) throw erro("E-PERM", NEGADO);
      const situacaoId = await situacaoDoPedido(tx, p.pedidoId);
      // CT-15 e CT-21: impedimento, decisão pendente e designação acionada.
      await autorizarDecisaoMerito(tx, sessao, situacaoId);
      const atual = (
        await tx.query<{ v: number }>(`SELECT COALESCE(max(versao), 0)::int AS v FROM decisao_institucional WHERE pedido_id = $1`, [
          p.pedidoId,
        ])
      ).rows[0].v;
      if (atual !== p.versaoEsperada) throw erro("E-VER", "A decisão mudou depois da leitura. Confira o histórico.");
      const versao = atual + 1;
      await tx.query(
        `INSERT INTO decisao_institucional (pedido_id, situacao_id, versao, fundamentacao, responsavel, proxima_revisao,
           providencia, compartilhamento, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9)`,
        [p.pedidoId, situacaoId, versao, fundamentacao, responsavel, p.proximaRevisao, providencia || null, p.compartilhamento, ator],
      );
      // Encaminhamento (B2.2): só a providência compartilhável segue.
      const antes = await carregarEncaminhamentos(tx, p.pedidoId, c.linha.jornada_id);
      const depois = applyDecision(estado([c.pedido], antes), {
        supportId: p.pedidoId,
        person: c.linha.jornada_id,
        decisionKey: "decision:" + p.pedidoId,
        decisionVersion: versao,
        request: providencia,
        responsible: responsavel,
        due: p.proximaRevisao,
        at: "agora",
        author: "",
      }).forwardings as Forwarding[];
      await gravarEncaminhamentos(tx, p.pedidoId, antes, depois, ator);
      // Orientação compartilhável (B2.1, ponto único), com a assinatura do GOV-06.
      if (especifica) {
        const nome = (await tx.query<{ n: string }>(`SELECT nome_exibicao AS n FROM profissional WHERE id = $1`, [ator])).rows[0].n;
        let pedidoDepois: Support;
        try {
          pedidoDepois = orientFromDirection(
            estado([c.pedido], []),
            p.pedidoId,
            { text: orientacao, at: "agora", author: nome, purpose: p.finalidade, ...signatureFields(p.identificar, nome) },
            Number.isInteger(p.historicoEsperado) ? p.historicoEsperado! : -1,
          ).supports[0];
        } catch (e) {
          traduzir(e);
        }
        await gravarEntradasNovas(tx, p.pedidoId, c.pedido.log.length, pedidoDepois, ator);
        await gravarConducao(tx, c.linha, pedidoDepois);
      }
      await tx.query(
        `SELECT registrar_auditoria($1, 'decisao.esc-41', 'decisao_institucional', $2, $3, $4, 'C2', $5)`,
        [
          ator,
          p.pedidoId,
          atual || null,
          versao,
          JSON.stringify({ situacao: situacaoId, encaminhamento: !!providencia, compartilhada: especifica }),
        ],
      );
      const aberto = depois.find((f) => forwardingStatus(f) !== "Concluído");
      return { versao, encaminhamento: aberto ? forwardingStatus(aberto) : null };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-39 e ESC-40 · Atos no encaminhamento
// ---------------------------------------------------------------------------

export const ACOES_ENCAMINHAMENTO = ["recebimento", "providencia", "conclusao", "devolucao", "reenvio", "encerramento"] as const;

export async function atuarNoEncaminhamento(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { encaminhamentoId: string; chaveOperacao: string; eventosEsperados: number; acao: string; texto?: string; atuacao?: string },
): Promise<{ situacao: string; eventos: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!ACOES_ENCAMINHAMENTO.includes(p?.acao as ForwardingAction)) throw erro("E-VAL", "Escolha a ação no encaminhamento.");
  const ator = sessao.profissionalId;
  const operacao = ["reenvio", "encerramento"].includes(p.acao) ? "encaminhamento.esc-40" : "encaminhamento.esc-39";
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, operacao, ator, async () => {
      const e = (
        await tx.query<{ pedido_id: string; jornada_id: string; nucleo_id: string }>(
          `SELECT en.pedido_id, pa.jornada_id, j.nucleo_id FROM encaminhamento en
             JOIN pedido_apoio pa ON pa.id = en.pedido_id JOIN jornada j ON j.id = pa.jornada_id
            WHERE en.id::text = $1`,
          [p.encaminhamentoId],
        )
      ).rows[0];
      if (!e) throw erro("E-PERM", NEGADO);
      // Mesma trava da decisão (o pedido): eventos do encaminhamento em série.
      await tx.query(`SELECT 1 FROM pedido_apoio WHERE id = $1 FOR UPDATE`, [e.pedido_id]);
      const coordenacao = temCompetencia(sessao, "coordenacao") && (await nucleosVigentes(tx, ator)).includes(e.nucleo_id);
      const origem = escolherAtuacao(sessao, coordenacao, p.atuacao);
      const antes = await carregarEncaminhamentos(tx, e.pedido_id, e.jornada_id);
      let depois: Forwarding[];
      try {
        depois = actOnForwarding(estado([], antes), p.encaminhamentoId, p.acao as ForwardingAction, {
          at: "agora",
          author: "",
          origin: origem,
          text: typeof p.texto === "string" ? p.texto : "",
          expectedEvents: Number(p.eventosEsperados),
        }).forwardings as Forwarding[];
      } catch (err) {
        traduzir(err);
      }
      await gravarEncaminhamentos(tx, e.pedido_id, antes, depois, ator);
      const f = depois.find((x) => x.id === p.encaminhamentoId)!;
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'encaminhamento', $3, $4, $5, 'B', $6)`,
        [ator, operacao, p.encaminhamentoId, p.eventosEsperados, f.events.length, JSON.stringify({ acao: p.acao, origem })],
      );
      return { situacao: forwardingStatus(f), eventos: f.events.length };
    }),
  );
}

/** C-01 e D-04 · encaminhamentos: Coordenação dos seus núcleos; Direção, todos. */
export async function listarEncaminhamentos(db: pg.Pool, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  const meus = temCompetencia(sessao, "coordenacao") ? await nucleosVigentes(db, sessao.profissionalId) : [];
  if (!direcao && !meus.length) throw erro("E-PERM", NEGADO);
  const pedidos = (
    await db.query<{ pedido_id: string; jornada_id: string; pessoa: string; assunto: string }>(
      `SELECT DISTINCT en.pedido_id, pa.jornada_id, pe.nome AS pessoa, pa.assunto
         FROM encaminhamento en JOIN pedido_apoio pa ON pa.id = en.pedido_id
         JOIN jornada j ON j.id = pa.jornada_id JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE $1 OR j.nucleo_id = ANY($2)
        ORDER BY pe.nome`,
      [direcao, meus],
    )
  ).rows;
  const out = [];
  for (const x of pedidos)
    for (const f of await carregarEncaminhamentos(db, x.pedido_id, x.jornada_id))
      out.push({ ...lerEncaminhamento(f), pedidoId: x.pedido_id, jornadaId: x.jornada_id, pessoaNome: x.pessoa, assunto: x.assunto });
  return out;
}
