/**
 * C-02 e C-03 · Fila e condução dos pedidos de apoio pela Coordenação.
 *
 * Operações:
 * - leitura da fila (C-02) e do pedido completo (C-03), inclusive as
 *   entradas internas (C1): Coordenação com o núcleo da Jornada; Direção com
 *   leitura registrada (LR, E5 v1.6);
 * - ESC-23 · conduzir: orientar, solicitar complemento, manter em
 *   acompanhamento, encerrar, cancelar ou reabrir (`domain/support.ts`,
 *   `decide`), com a justificativa interna (C1) e a origem pelo contexto de
 *   atuação (A6.2);
 * - ESC-24 · marcar como visto pela Coordenação (novidade; não é confirmação
 *   de recebimento nem ato auditado);
 * - ESC-64 · assumir demanda da fila (CT-06);
 * - ESC-65 · transferir ou devolver à fila (CT-07), só o responsável atual;
 * - ESC-66 · reatribuir, só a Direção (CT-07).
 *
 * Concorrência: o cliente envia o tamanho do histórico que viu
 * (`historicoEsperado`, todas as entradas, B2.1). Mudou: E-VER, sem gravar.
 * Na fila, quem chega depois vê o responsável atual (CT-06, item 12).
 * Auditoria referencial, sem texto; categoria C1 quando o ato grava entrada
 * interna.
 */
import type pg from "pg";
import type { Forwarding, LogEntry, Support } from "../../../domain/models.ts";
import { forwardingStatus, isOpen } from "../../../domain/forwarding.ts";
import {
  actor,
  awaitingReply,
  closed,
  decide,
  publicLog,
  reopenCandidates,
  STALE_LOG,
  type DecisionInput,
} from "../../../domain/support.ts";
import {
  assumeSupport,
  eligibleAccounts,
  QueueError,
  queueStatus,
  reassignSupport,
  returnToQueue,
  transferSupport,
  type QueueContext,
  type QueueStatus,
} from "../../../domain/support-queue.ts";
import {
  autorizarLeituraCategoria,
  garantirSessaoApta,
  temCompetencia,
} from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro, ErroServico } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import {
  carregarPedido,
  estadoDominio,
  gravarConducao,
  gravarEntradasNovas,
  type AtoFila,
  type PedidoCarregado,
} from "../apoio/pedido-db.ts";
import { carregarEncaminhamentos } from "../direcao/decisoes.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { comChaveOperacao } from "../professor/comum.ts";
import { atuacaoNoNucleo, contasCoordenacao, NEGADO, nucleosDaGestao } from "./comum.ts";

/**
 * Núcleos em que a sessão atua como Coordenação (atribuição vigente), para
 * dizer à tela quem pode assumir. Só informa: cada ato confere de novo.
 */
async function nucleosDaCoordenacao(db: Executor, sessao: SessaoPortal): Promise<string[]> {
  return temCompetencia(sessao, "coordenacao") ? nucleosVigentes(db, sessao.profissionalId) : [];
}

// ---------------------------------------------------------------------------
// Fila (C-02)
// ---------------------------------------------------------------------------

export interface ItemFila {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  /** Descrição da Jornada (instrumento ou curso). */
  descricao: string;
  nucleoId: string;
  nucleoNome: string;
  assunto: string;
  prioridadeProfessor: string;
  prioridadeCoordenacao: string | null;
  situacao: string;
  /** Responsável pelo próximo passo registrado na condução (texto). */
  responsavel: string | null;
  /** Autor do pedido (AUD-22: sem registro, `null`; nunca o titular atual). */
  docente: string | null;
  /** "Ação da coordenação", "Aguardando professor" ou "Encerrados". */
  ator: string;
  /** "Disponível na fila", "Em condução" ou "Pendente de atribuição institucional". */
  fila: QueueStatus;
  responsavelPrincipal: { id: string; nome: string } | null;
  /** "Novo pedido", "Novo retorno" ou "" (ESC-24). */
  novidade: string;
  prazo: string | null;
  criadoEm: string;
  /** Situação do encaminhamento da Direção ainda aberto (B2.2), se houver. */
  encaminhamento: string | null;
  /** A sessão tem o núcleo e a demanda está disponível (CT-06). */
  podeAssumir: boolean;
  /** Tamanho do histórico completo: enviar de volta ao assumir. */
  historicoEsperado: number;
}

export interface FiltroFila {
  /** Só um estado da fila. */
  fila?: QueueStatus;
  /** Só as demandas sob a responsabilidade de quem consulta. */
  minhas?: boolean;
}

export async function listarFila(
  db: pg.Pool,
  sessao: SessaoPortal,
  filtro: FiltroFila = {},
): Promise<ItemFila[]> {
  const nucleos = await nucleosDaGestao(db, sessao);
  const meus = await nucleosDaCoordenacao(db, sessao);
  const r = await db.query<
    Omit<ItemFila, "ator" | "fila" | "responsavelPrincipal" | "novidade" | "encaminhamento" | "podeAssumir" | "historicoEsperado"> & {
      proximoAtor: string;
      rpId: string | null;
      rpNome: string | null;
      pendente: boolean;
      ultimaId: string | null;
      ultimaTipo: string | null;
      total: number;
      vista: string | null;
    }
  >(
    `SELECT pa.id, pa.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", j.descricao,
            j.nucleo_id AS "nucleoId",
            n.nome AS "nucleoNome", pa.assunto, pa.prioridade_professor AS "prioridadeProfessor",
            pa.prioridade_coordenacao AS "prioridadeCoordenacao", pa.situacao, pa.responsavel,
            d.nome AS docente,
            pa.proximo_ator AS "proximoAtor", pa.prazo::text AS prazo,
            pa.responsavel_principal_id AS "rpId", rp.nome_exibicao AS "rpNome",
            pa.pendente_atribuicao AS pendente,
            u.id AS "ultimaId", u.tipo AS "ultimaTipo", t.total, v.entrada_id AS vista,
            to_char(pa.criado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "criadoEm"
       FROM pedido_apoio pa
       JOIN jornada j ON j.id = pa.jornada_id
       JOIN pessoa pe ON pe.id = j.pessoa_id
       JOIN nucleo_formacao n ON n.id = j.nucleo_id
       LEFT JOIN profissional rp ON rp.id = pa.responsavel_principal_id
       LEFT JOIN LATERAL (SELECT id, tipo FROM pedido_apoio_entrada
                           WHERE pedido_id = pa.id AND NOT interna ORDER BY ordem DESC LIMIT 1) u ON true
       JOIN LATERAL (SELECT count(*)::int AS total FROM pedido_apoio_entrada WHERE pedido_id = pa.id) t ON true
       LEFT JOIN LATERAL (SELECT pr.nome_exibicao AS nome FROM pedido_apoio_entrada e
                            JOIN profissional pr ON pr.id = e.autor_id
                           WHERE e.pedido_id = pa.id AND e.tipo = 'request' ORDER BY e.ordem LIMIT 1) d ON true
       LEFT JOIN visto_coordenacao_pedido v ON v.pedido_id = pa.id AND v.profissional_id = $2
      WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
        AND (NOT $3 OR pa.responsavel_principal_id = $2)
      ORDER BY pa.criado_em DESC, pa.id`,
    [nucleos, sessao.profissionalId, !!filtro.minhas],
  );
  const encaminhamentos = await encaminhamentosAbertos(
    db,
    r.rows.map((x) => ({ id: x.id, jornadaId: x.jornadaId })),
  );
  return r.rows
    .map(({ proximoAtor, rpId, rpNome, pendente, ultimaId, ultimaTipo, total, vista, ...x }) => {
      const s = {
        state: x.situacao,
        nextActor: proximoAtor,
        ...(rpId ? { holder: { id: rpId, name: rpNome ?? "" } } : {}),
        ...(pendente ? { pendingAssignment: true } : {}),
      } as Support;
      return {
        ...x,
        ator: actor(s),
        fila: queueStatus(s),
        responsavelPrincipal: rpId ? { id: rpId, nome: rpNome ?? "" } : null,
        novidade: novidade(ultimaId, ultimaTipo, total, vista),
        encaminhamento: encaminhamentos.get(x.id) ?? null,
        podeAssumir: !rpId && !closed(s) && meus.includes(x.nucleoId),
        historicoEsperado: total,
      };
    })
    .filter((x) => !filtro.fila || x.fila === filtro.fila);
}

/** Situação do encaminhamento aberto de cada pedido que tem algum (B2.2). */
async function encaminhamentosAbertos(
  db: Executor,
  pedidos: { id: string; jornadaId: string }[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!pedidos.length) return out;
  const com = new Set(
    (
      await db.query<{ pedido_id: string }>(
        `SELECT DISTINCT pedido_id FROM encaminhamento WHERE pedido_id = ANY($1::uuid[])`,
        [pedidos.map((p) => p.id)],
      )
    ).rows.map((x) => x.pedido_id),
  );
  for (const p of pedidos.filter((x) => com.has(x.id))) {
    const aberto = (await carregarEncaminhamentos(db, p.id, p.jornadaId)).findLast(isOpen);
    if (aberto) out.set(p.id, forwardingStatus(aberto));
  }
  return out;
}

/** Mesma regra de `domain/support.ts` (`novelty`), pela última entrada vista. */
function novidade(ultimaId: string | null, tipo: string | null, total: number, vista: string | null) {
  if (!ultimaId || vista === ultimaId) return "";
  if (tipo === "teacher-return") return "Novo retorno";
  return total === 1 ? "Novo pedido" : "";
}

// ---------------------------------------------------------------------------
// Pedido completo (C-03)
// ---------------------------------------------------------------------------

export interface EntradaCoordenacao {
  id: string;
  tipo: string;
  texto: string;
  autorNome: string;
  registradoEm: string;
  interna: boolean;
  origem: "direcao" | "coordenacao" | null;
  decisao: string | null;
  esperaResposta: boolean;
  emRespostaA: string | null;
  resultado: string | null;
  motivo: string | null;
  alteracoes: string[];
  ato: LogEntry["assignment"] | null;
  responsavelAnterior: string | null;
  responsavelNovo: string | null;
  justificativa: string | null;
  aguardaResposta: boolean;
  /** GOV-06: assinatura exibida da resposta da Direção, quando houver. */
  assinatura: string | null;
}

export interface PedidoCoordenacao {
  id: string;
  jornadaId: string;
  nucleoId: string;
  assunto: string;
  contexto: string;
  estrategias: string[];
  prioridadeProfessor: string;
  prioridadeCoordenacao: string | null;
  situacao: string;
  ator: string;
  responsavel: string | null;
  prazo: string | null;
  fila: QueueStatus;
  responsavelPrincipal: { id: string; nome: string } | null;
  /** Destinos possíveis de transferência (contas com o núcleo, menos o atual). */
  destinosTransferencia: { id: string; nome: string }[];
  /** Solicitações que a reabertura precisa avaliar (DB26-01). */
  avaliarNaReabertura: string[];
  /** Tamanho do histórico completo: enviar de volta em toda escrita. */
  historicoEsperado: number;
  historico: EntradaCoordenacao[];
  /**
   * O mesmo histórico no modelo do domínio (`domain/support.ts`), com as
   * entradas internas (C1) e a autoria exibida pela assinatura (GOV-06),
   * para a C-03 usar as funções já validadas sem regra nova.
   */
  registro: LogEntry[];
  pessoaNome: string;
  descricao: string;
  nucleoNome: string;
  /** Autor do pedido (AUD-22). */
  docente: string | null;
  /** Encaminhamentos da Direção vinculados ao pedido (B2.2), em ordem. */
  encaminhamentos: Forwarding[];
  /** O que a sessão pode fazer na fila (CT-06, CT-07); cada ato confere de novo. */
  podeAssumir: boolean;
  souResponsavel: boolean;
  podeReatribuir: boolean;
}

type VisaoBase = Omit<
  PedidoCoordenacao,
  "pessoaNome" | "descricao" | "nucleoNome" | "docente" | "encaminhamentos" | "podeAssumir" | "souResponsavel" | "podeReatribuir"
>;

function visao(c: PedidoCarregado, contas: QueueContext["accounts"]): VisaoBase {
  const s = c.pedido;
  const ctx: QueueContext = { accounts: contas, nucleusOf: () => c.linha.nucleo_id };
  return {
    id: s.id,
    jornadaId: c.linha.jornada_id,
    nucleoId: c.linha.nucleo_id,
    assunto: s.kind,
    contexto: s.context,
    estrategias: s.strategies,
    prioridadeProfessor: c.linha.prioridade_professor,
    prioridadeCoordenacao: s.coordPriority ?? null,
    situacao: s.state,
    ator: actor(s),
    responsavel: s.responsible ?? null,
    prazo: s.deadline || null,
    fila: queueStatus(s),
    responsavelPrincipal: s.holder ? { id: s.holder.id, nome: s.holder.name } : null,
    destinosTransferencia: eligibleAccounts(ctx, s)
      .filter((a) => a.id !== s.holder?.id)
      .map((a) => ({ id: a.id, nome: a.name })),
    avaliarNaReabertura: reopenCandidates(s).map((l) => l.id!),
    historicoEsperado: s.log.length,
    historico: s.log.map((l) => ({
      id: l.id!,
      tipo: l.kind ?? "",
      texto: l.text,
      // GOV-06: a Coordenação vê a assinatura exibida; a autoria interna fica na D-02.
      autorNome: (typeof l.signature === "string" && l.signature) || l.author,
      registradoEm: l.at,
      interna: !!l.internal,
      origem: l.origin ?? null,
      decisao: (l.decision as string | undefined) ?? null,
      esperaResposta: l.expectsReply === true,
      emRespostaA: l.inReplyTo ?? null,
      resultado: (l.outcome as string | undefined) || null,
      motivo: l.reason ?? null,
      alteracoes: l.changes ?? [],
      ato: l.assignment ?? null,
      responsavelAnterior: l.assignment ? l.previousHolder || null : null,
      responsavelNovo: l.assignment ? l.newHolder || null : null,
      justificativa: l.justification ?? null,
      aguardaResposta: awaitingReply(s, l),
      assinatura: typeof l.signature === "string" ? l.signature : null,
    })),
    registro: s.log.map((l) => ({
      ...l,
      author: (typeof l.signature === "string" && l.signature) || l.author,
    })),
  };
}

/** Pedido no escopo da gestão (C1): Coordenação do núcleo; Direção com LR. */
async function pedidoNaGestao(db: Executor, sessao: SessaoPortal, pedidoId: string, bloquear = false) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao") && !temCompetencia(sessao, "coordenacao"))
    throw erro("E-PERM", NEGADO);
  const c = await carregarPedido(db, pedidoId, bloquear);
  if (!c) throw erro("E-PERM", NEGADO);
  await autorizarLeituraCategoria(db, sessao, { categoria: "C1", jornadaId: c.linha.jornada_id });
  return c;
}

export async function lerPedidoCoordenacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  pedidoId: string,
): Promise<PedidoCoordenacao> {
  const c = await pedidoNaGestao(db, sessao, pedidoId);
  const base = visao(c, await contasCoordenacao(db));
  const j = (
    await db.query<{ pessoaNome: string; descricao: string; nucleoNome: string }>(
      `SELECT pe.nome AS "pessoaNome", j.descricao, n.nome AS "nucleoNome"
         FROM jornada j JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.id = $1`,
      [c.linha.jornada_id],
    )
  ).rows[0];
  const s = c.pedido;
  const aberto = !closed(s);
  const meus = await nucleosDaCoordenacao(db, sessao);
  return {
    ...base,
    pessoaNome: j?.pessoaNome ?? "",
    descricao: j?.descricao ?? "",
    nucleoNome: j?.nucleoNome ?? "",
    docente: s.log.find((l) => l.kind === "request")?.author || null,
    encaminhamentos: await carregarEncaminhamentos(db, s.id, c.linha.jornada_id),
    podeAssumir: aberto && !s.holder && meus.includes(c.linha.nucleo_id),
    souResponsavel: aberto && s.holder?.id === sessao.profissionalId,
    podeReatribuir: aberto && temCompetencia(sessao, "direcao"),
  };
}

// ---------------------------------------------------------------------------
// ESC-24 · Visto pela Coordenação
// ---------------------------------------------------------------------------

export async function marcarPedidoVisto(
  db: pg.Pool,
  sessao: SessaoPortal,
  pedidoId: string,
): Promise<{ visto: boolean }> {
  const c = await pedidoNaGestao(db, sessao, pedidoId);
  const ultima = publicLog(c.pedido).at(-1);
  if (!ultima?.id) return { visto: false };
  await db.query(
    `INSERT INTO visto_coordenacao_pedido (pedido_id, profissional_id, entrada_id) VALUES ($1, $2, $3)
     ON CONFLICT (pedido_id, profissional_id) DO UPDATE SET entrada_id = EXCLUDED.entrada_id, visto_em = now()`,
    [pedidoId, sessao.profissionalId, ultima.id],
  );
  return { visto: true };
}

// ---------------------------------------------------------------------------
// ESC-23 · Conduzir
// ---------------------------------------------------------------------------

export interface PedidoConducao {
  pedidoId: string;
  chaveOperacao: string;
  historicoEsperado: number;
  /** Ação da C-03 (`domain/support.ts`, `actions`). */
  acao: DecisionInput["action"];
  /** Conteúdo compartilhado com o professor. */
  texto: string;
  /** Justificativa institucional da decisão (C1, só Coordenação e Direção). */
  justificativa?: string;
  /** Responsável pelo próximo passo. */
  responsavel: string;
  /** "Regular", "Alta" ou "Urgente". */
  prioridade: string;
  /** AAAA-MM-DD; dispensado ao encerrar ou cancelar. */
  prazo?: string;
  /** Só em "Orientar o professor": "reply" (requer resposta) ou "info". */
  finalidade?: "reply" | "info";
  /** Só em "Reabrir pedido". */
  motivo?: string;
  /** Só em "Solicitar complemento": exige devolutiva própria. */
  solicitarResposta?: boolean;
  /** Só em "Reabrir pedido": avaliação das solicitações anteriores. */
  pertinencia?: DecisionInput["pertinence"];
  /** "coordenacao" ou "direcao", quando a pessoa tem as duas. */
  atuacao?: string;
}

/** Erros do domínio viram códigos do contrato. */
function traduzir(e: unknown): never {
  if (e instanceof ErroServico) throw e;
  if (e instanceof QueueError) throw erro(e.code, e.message);
  const m = (e as Error).message;
  throw erro(m === STALE_LOG ? "E-VER" : "E-VAL", m);
}

export async function conduzirPedido(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoConducao,
): Promise<{ situacao: string; ator: string; versao: number; repetida: boolean }> {
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p?.chaveOperacao, "apoio.esc-23", ator, async () => {
      const c = await pedidoNaGestao(tx, sessao, p.pedidoId, true);
      const origem = await atuacaoNoNucleo(tx, sessao, c.linha.nucleo_id, p.atuacao);
      const antes = c.pedido.log.length;
      if (!Number.isInteger(p.historicoEsperado) || p.historicoEsperado !== antes)
        throw erro("E-VER", STALE_LOG);
      let depois: Support;
      try {
        depois = decide(
          estadoDominio([c.pedido]),
          c.pedido.id,
          {
            action: p.acao,
            internal: false,
            text: String(p.texto ?? ""),
            justification: typeof p.justificativa === "string" ? p.justificativa : undefined,
            owner: String(p.responsavel ?? ""),
            priority: String(p.prioridade ?? ""),
            deadline: String(p.prazo ?? ""),
            expectedLogLength: antes,
            ...(p.finalidade === "reply" || p.finalidade === "info" ? { purpose: p.finalidade } : {}),
            ...(typeof p.motivo === "string" ? { reason: p.motivo } : {}),
            ...(p.solicitarResposta === true ? { requestReply: true } : {}),
            ...(Array.isArray(p.pertinencia) ? { pertinence: p.pertinencia } : {}),
          },
          "agora",
          "",
          origem,
        ).supports[0];
      } catch (e) {
        traduzir(e);
      }
      const novas = depois.log.slice(antes);
      await gravarEntradasNovas(tx, c.pedido.id, antes, depois, ator);
      const versao = await gravarConducao(tx, c.linha, depois);
      await tx.query(
        `SELECT registrar_auditoria($1, 'apoio.esc-23', 'pedido_apoio', $2, $3, $4, $5, $6)`,
        [
          ator,
          c.pedido.id,
          c.linha.versao,
          versao,
          novas.some((l) => l.internal) ? "C1" : "B",
          JSON.stringify({ jornada: c.linha.jornada_id, acao: p.acao, origem }),
        ],
      );
      return { situacao: depois.state, ator: actor(depois), versao };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-64, ESC-65, ESC-66 · Fila compartilhada
// ---------------------------------------------------------------------------

interface PedidoFila {
  pedidoId: string;
  chaveOperacao: string;
  historicoEsperado: number;
}

async function atoFila(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoFila,
  operacao: string,
  executar: (c: PedidoCarregado, ctx: QueueContext) => { depois: Support; fila: AtoFila },
): Promise<{ fila: QueueStatus; responsavelPrincipal: string | null; versao: number; repetida: boolean }> {
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p?.chaveOperacao, operacao, ator, async () => {
      const c = await pedidoNaGestao(tx, sessao, p.pedidoId, true);
      if (!Number.isInteger(p.historicoEsperado)) throw erro("E-VAL", "Versão esperada inválida.");
      const ctx: QueueContext = {
        accounts: await contasCoordenacao(tx),
        nucleusOf: () => c.linha.nucleo_id,
      };
      let r: { depois: Support; fila: AtoFila };
      try {
        r = executar(c, ctx);
      } catch (e) {
        traduzir(e);
      }
      const antes = c.pedido.log.length;
      await gravarEntradasNovas(tx, c.pedido.id, antes, r.depois, ator, r.fila);
      const versao = await gravarConducao(tx, c.linha, r.depois);
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'pedido_apoio', $3, $4, $5, 'C1', $6)`,
        [
          ator,
          operacao,
          c.pedido.id,
          c.linha.versao,
          versao,
          JSON.stringify({
            jornada: c.linha.jornada_id,
            responsavelAnterior: r.fila.anteriorId,
            responsavelNovo: r.fila.novoId,
          }),
        ],
      );
      return { fila: queueStatus(r.depois), responsavelPrincipal: r.depois.holder?.id ?? null, versao };
    }),
  );
}

const unico = (s: Support[]) => s[0];

/** ESC-64 · CT-06: assumir demanda disponível (ou pendente de atribuição). */
export async function assumirDemanda(db: pg.Pool, sessao: SessaoPortal, p: PedidoFila) {
  return atoFila(db, sessao, p, "apoio.esc-64", (c, ctx) => {
    if (!temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
    const depois = unico(
      assumeSupport(
        estadoDominio([c.pedido]),
        c.pedido.id,
        { account: sessao.profissionalId, expectedLogLength: p.historicoEsperado, at: "agora" },
        ctx,
      ).supports,
    );
    return { depois, fila: { anteriorId: null, novoId: sessao.profissionalId } };
  });
}

export interface PedidoTransferencia extends PedidoFila {
  /** Profissional de destino (conta da Coordenação com o núcleo). */
  destinoId: string;
  justificativa: string;
}

/** ESC-65 · CT-07: transferir, só o responsável atual, com justificativa. */
export async function transferirDemanda(db: pg.Pool, sessao: SessaoPortal, p: PedidoTransferencia) {
  return atoFila(db, sessao, p, "apoio.esc-65", (c, ctx) => {
    if (!temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
    const depois = unico(
      transferSupport(
        estadoDominio([c.pedido]),
        c.pedido.id,
        {
          account: sessao.profissionalId,
          to: String(p.destinoId ?? ""),
          justification: String(p.justificativa ?? ""),
          expectedLogLength: p.historicoEsperado,
          at: "agora",
        },
        ctx,
      ).supports,
    );
    return { depois, fila: { anteriorId: sessao.profissionalId, novoId: depois.holder!.id } };
  });
}

/** ESC-65 · CT-07: devolver à fila, só o responsável atual, com justificativa. */
export async function devolverDemanda(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoFila & { justificativa: string },
) {
  return atoFila(db, sessao, p, "apoio.esc-65", (c, ctx) => {
    if (!temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
    const depois = unico(
      returnToQueue(
        estadoDominio([c.pedido]),
        c.pedido.id,
        {
          account: sessao.profissionalId,
          justification: String(p.justificativa ?? ""),
          expectedLogLength: p.historicoEsperado,
          at: "agora",
        },
        ctx,
      ).supports,
    );
    return { depois, fila: { anteriorId: sessao.profissionalId, novoId: null } };
  });
}

/** ESC-66 · CT-07: reatribuir, só a Direção, a conta com o núcleo. */
export async function reatribuirDemanda(db: pg.Pool, sessao: SessaoPortal, p: PedidoTransferencia) {
  return atoFila(db, sessao, p, "apoio.esc-66", (c, ctx) => {
    const depois = unico(
      reassignSupport(
        estadoDominio([c.pedido]),
        c.pedido.id,
        {
          profile: temCompetencia(sessao, "direcao") ? "direcao" : "coordenacao",
          author: "",
          to: String(p.destinoId ?? ""),
          justification: String(p.justificativa ?? ""),
          expectedLogLength: p.historicoEsperado,
          at: "agora",
        },
        ctx,
      ).supports,
    );
    return { depois, fila: { anteriorId: c.pedido.holder?.id ?? null, novoId: depois.holder!.id } };
  });
}
