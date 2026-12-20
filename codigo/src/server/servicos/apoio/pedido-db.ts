/**
 * Pedido de apoio (EN-16, EN-17): leitura do banco no formato do domínio e
 * gravação das entradas novas do histórico. Comum ao professor (P-06) e à
 * Coordenação (C-02, C-03).
 *
 * As regras são as do domínio já validado (`domain/support.ts`,
 * `domain/support-queue.ts`), aplicadas sobre o pedido lido com trava. O
 * domínio devolve o pedido depois do ato; aqui se gravam as entradas que ele
 * acrescentou e os campos de condução que mudaram.
 *
 * O responsável principal (`holder`) é a conta da Coordenação, pelo
 * identificador do profissional; o nome é só exibição.
 */
import type { LogEntry, PortalState, Support } from "../../../domain/models.ts";
import type { Executor } from "../../db/conexao.ts";

export interface LinhaPedido {
  id: string;
  jornada_id: string;
  nucleo_id: string;
  assunto: string;
  contexto: string;
  estrategias: string[];
  prioridade_professor: string;
  prioridade_coordenacao: string | null;
  situacao: string;
  proximo_ator: string;
  responsavel: string | null;
  prazo: string | null;
  responsavel_principal_id: string | null;
  responsavel_principal_nome: string | null;
  pendente_atribuicao: boolean;
  versao: number;
  criado_em: string;
}

/** Identificadores das entradas do histórico, na ordem. */
export interface PedidoCarregado {
  linha: LinhaPedido;
  pedido: Support;
}

export async function carregarPedido(
  db: Executor,
  pedidoId: string,
  bloquear = false,
): Promise<PedidoCarregado | null> {
  if (bloquear) await db.query(`SELECT 1 FROM pedido_apoio WHERE id = $1 FOR UPDATE`, [pedidoId]);
  const p = (
    await db.query<LinhaPedido>(
      `SELECT pa.id, pa.jornada_id, j.nucleo_id, pa.assunto, pa.contexto, pa.estrategias,
              pa.prioridade_professor, pa.prioridade_coordenacao, pa.situacao, pa.proximo_ator,
              pa.responsavel, pa.prazo::text AS prazo, pa.responsavel_principal_id,
              rp.nome_exibicao AS responsavel_principal_nome, pa.pendente_atribuicao, pa.versao,
              to_char(pa.criado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS criado_em
         FROM pedido_apoio pa
         JOIN jornada j ON j.id = pa.jornada_id
         LEFT JOIN profissional rp ON rp.id = pa.responsavel_principal_id
        WHERE pa.id = $1`,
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
    alteracoes: string[] | null;
    ato_atribuicao: LogEntry["assignment"] | null;
    anterior: string | null;
    novo: string | null;
    justificativa: string | null;
    pendente_atribuicao: boolean | null;
    identificar_diretora: "Sim" | "Não" | null;
    assinatura: string | null;
    at: string;
  }>(
    `SELECT e.id, e.tipo, e.texto, pr.nome_exibicao AS autor, e.interna, e.origem, e.decisao,
            e.espera_resposta, e.responder_a, e.em_resposta_a, e.resultado, e.tipo_retorno,
            e.motivo, e.pertinencia, e.alteracoes, e.ato_atribuicao,
            ra.nome_exibicao AS anterior, rn.nome_exibicao AS novo, e.justificativa,
            e.pendente_atribuicao, e.identificar_diretora, e.assinatura,
            to_char(e.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at
       FROM pedido_apoio_entrada e
       JOIN profissional pr ON pr.id = e.autor_id
       LEFT JOIN profissional ra ON ra.id = e.responsavel_anterior_id
       LEFT JOIN profissional rn ON rn.id = e.responsavel_novo_id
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
    ...(x.alteracoes ? { changes: x.alteracoes } : {}),
    ...(x.ato_atribuicao
      ? { assignment: x.ato_atribuicao, previousHolder: x.anterior ?? "", newHolder: x.novo ?? "" }
      : {}),
    ...(x.justificativa ? { justification: x.justificativa } : {}),
    ...(x.pendente_atribuicao ? { pendingAssignment: true } : {}),
    ...(x.assinatura ? { identifyDirector: x.identificar_diretora ?? "Não", signature: x.assinatura } : {}),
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
      ...(p.responsavel_principal_id
        ? { holder: { id: p.responsavel_principal_id, name: p.responsavel_principal_nome ?? "" } }
        : {}),
      ...(p.pendente_atribuicao ? { pendingAssignment: true } : {}),
      log,
    },
  };
}

/** Estado mínimo para as funções puras do domínio. */
export const estadoDominio = (supports: Support[]): PortalState =>
  ({
    supports,
    events: [],
    professor: { read: {} },
    coordination: {},
  }) as unknown as PortalState;

export async function proximaOrdem(tx: Executor, pedidoId: string): Promise<number> {
  return (
    await tx.query<{ n: number }>(
      `SELECT COALESCE(max(ordem), 0) + 1 AS n FROM pedido_apoio_entrada WHERE pedido_id = $1`,
      [pedidoId],
    )
  ).rows[0].n;
}

/** Identificadores de profissional do ato de fila (o domínio guarda só nomes). */
export interface AtoFila {
  anteriorId: string | null;
  novoId: string | null;
}

/**
 * Grava as entradas que o domínio acrescentou ao histórico (as que vêm
 * depois de `antes`), com o autor da sessão, e devolve os identificadores
 * gravados na mesma ordem.
 */
export async function gravarEntradasNovas(
  tx: Executor,
  pedidoId: string,
  antes: number,
  depois: Support,
  autorId: string,
  fila?: AtoFila,
): Promise<string[]> {
  const ids: string[] = [];
  let ordem = await proximaOrdem(tx, pedidoId);
  for (const l of depois.log.slice(antes)) {
    const r = await tx.query<{ id: string }>(
      `INSERT INTO pedido_apoio_entrada (pedido_id, ordem, tipo, texto, autor_id, interna, origem,
         decisao, espera_resposta, responder_a, em_resposta_a, resultado, tipo_retorno, motivo,
         pertinencia, alteracoes, ato_atribuicao, responsavel_anterior_id, responsavel_novo_id,
         justificativa, pendente_atribuicao, identificar_diretora, assinatura)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19,
         $20, $21, $22, $23) RETURNING id`,
      [
        pedidoId,
        ordem++,
        l.kind ?? "decision",
        l.text,
        autorId,
        !!l.internal,
        l.origin ?? null,
        (l.decision as string | undefined) ?? null,
        l.expectsReply ?? null,
        l.replyTo ?? null,
        l.inReplyTo ?? null,
        (l.outcome as string | undefined) || null,
        l.returnKind ?? null,
        l.reason ?? null,
        l.pertinence ? JSON.stringify(l.pertinence) : null,
        l.changes?.length ? l.changes : null,
        l.assignment ?? null,
        l.assignment ? (fila?.anteriorId ?? null) : null,
        l.assignment ? (fila?.novoId ?? null) : null,
        l.justification ?? null,
        l.pendingAssignment ? true : null,
        l.signature ? (l.identifyDirector ?? "Não") : null,
        typeof l.signature === "string" ? l.signature : null,
      ],
    );
    ids.push(r.rows[0].id);
  }
  return ids;
}

/** Atualiza a condução do pedido (nova versão; o pedido original não muda). */
export async function gravarConducao(
  tx: Executor,
  linha: LinhaPedido,
  depois: Support,
): Promise<number> {
  await tx.query(
    `UPDATE pedido_apoio
        SET situacao = $2, proximo_ator = $3, prioridade_coordenacao = $4, responsavel = $5,
            prazo = $6::date, responsavel_principal_id = $7, pendente_atribuicao = $8,
            versao = versao + 1, atualizado_em = now()
      WHERE id = $1`,
    [
      linha.id,
      depois.state,
      depois.nextActor ?? linha.proximo_ator,
      depois.coordPriority ?? null,
      depois.responsible ?? null,
      depois.deadline || null,
      depois.holder?.id ?? null,
      !!depois.pendingAssignment,
    ],
  );
  return linha.versao + 1;
}
