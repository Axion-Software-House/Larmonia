/**
 * D-04 · Auditoria Institucional: consulta só da Direção (competência
 * exclusiva; E5 v1.6), sem gravar nada. Duas fontes, como na tela aprovada:
 * - registros institucionais versionados da Direção, lidos das próprias
 *   tabelas: decisões institucionais (D-02, com a fundamentação, C2, que a
 *   tela marca como restrita) e configurações (D-05);
 * - eventos da auditoria central, só referenciais (ato, entidade, versões,
 *   categoria, autor e data), pela função `consultar_auditoria` (a aplicação
 *   não lê a tabela diretamente). Os atos que já aparecem como registro
 *   versionado (decisão, configuração) não se repetem como evento.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { NEGADO } from "../coordenacao/comum.ts";
import { lerConfiguracoes } from "./mural-configuracoes.ts";

/** Atos que a D-04 mostra como registro versionado, não como evento. */
const COMO_REGISTRO = ["decisao.esc-41", "configuracao.esc-43"];
const LIMITE = 2000;

export interface EventoAuditoria {
  id: string;
  operacao: string;
  entidade: string;
  entidadeId: string;
  versaoAntes: number | null;
  versaoDepois: number | null;
  categoria: string;
  autorNome: string | null;
  registradoEm: string;
  /**
   * Só no pedido de apoio (C-03) e no Singular (C-11), para o bloco VT-19:
   * Jornada de referência e referência legível (pessoa e, no pedido, o
   * assunto registrado), sem conteúdo.
   */
  jornadaId?: string;
  referencia?: string;
}

export interface VersaoDecisaoAuditoria {
  versao: number;
  fundamentacao: string;
  responsavel: string;
  proximaRevisao: string;
  providencia: string | null;
  compartilhamento: string;
  autorNome: string;
  registradoEm: string;
}

export async function lerAuditoria(db: pg.Pool, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const ev = (
    await db.query<{
      id: string;
      operacao: string;
      entidade: string;
      entidade_id: string;
      versao_antes: number | null;
      versao_depois: number | null;
      categoria: string;
      ator_id: string | null;
      em: string;
    }>(
      `SELECT id::text, operacao, entidade, entidade_id, versao_antes, versao_depois, categoria, ator_id,
              to_char(ocorrido_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS em
         FROM consultar_auditoria($1)`,
      [LIMITE],
    )
  ).rows.filter((x) => !COMO_REGISTRO.includes(x.operacao));
  const ids = [...new Set(ev.map((x) => x.ator_id).filter((x): x is string => !!x))];
  const nomes = new Map(
    ids.length
      ? (
          await db.query<{ id: string; nome: string }>(
            `SELECT id, nome_exibicao AS nome FROM profissional WHERE id = ANY($1::uuid[])`,
            [ids],
          )
        ).rows.map((x) => [x.id, x.nome])
      : [],
  );
  const eventos: EventoAuditoria[] = ev.map((x) => ({
    id: x.id,
    operacao: x.operacao,
    entidade: x.entidade,
    entidadeId: x.entidade_id,
    versaoAntes: x.versao_antes,
    versaoDepois: x.versao_depois,
    categoria: x.categoria,
    autorNome: x.ator_id ? (nomes.get(x.ator_id) ?? null) : null,
    registradoEm: x.em,
  }));
  const pedidos = [...new Set(eventos.filter((e) => e.entidade === "pedido_apoio").map((e) => e.entidadeId))];
  const refPedido = new Map(
    pedidos.length
      ? (
          await db.query<{ id: string; jornada: string; ref: string }>(
            `SELECT pa.id::text AS id, pa.jornada_id::text AS jornada, pe.nome || ' · ' || pa.assunto AS ref
               FROM pedido_apoio pa JOIN jornada j ON j.id = pa.jornada_id JOIN pessoa pe ON pe.id = j.pessoa_id
              WHERE pa.id::text = ANY($1::text[])`,
            [pedidos],
          )
        ).rows.map((x) => [x.id, x])
      : [],
  );
  const jornadas = [...new Set(eventos.filter((e) => e.entidade === "singular_versao").map((e) => e.entidadeId))];
  const refJornada = new Map(
    jornadas.length
      ? (
          await db.query<{ id: string; ref: string }>(
            `SELECT j.id::text AS id, pe.nome || ' · ' || j.descricao AS ref
               FROM jornada j JOIN pessoa pe ON pe.id = j.pessoa_id WHERE j.id::text = ANY($1::text[])`,
            [jornadas],
          )
        ).rows.map((x) => [x.id, x.ref])
      : [],
  );
  for (const e of eventos) {
    const p = e.entidade === "pedido_apoio" ? refPedido.get(e.entidadeId) : undefined;
    if (p) Object.assign(e, { jornadaId: p.jornada, referencia: p.ref });
    const j = e.entidade === "singular_versao" ? refJornada.get(e.entidadeId) : undefined;
    if (j) Object.assign(e, { jornadaId: e.entidadeId, referencia: j });
  }

  const dec = (
    await db.query<
      VersaoDecisaoAuditoria & {
        pedidoId: string;
        jornadaId: string;
        assunto: string;
        situacaoPedido: string;
        pessoaNome: string;
        descricao: string;
      }
    >(
      `SELECT d.pedido_id AS "pedidoId", pa.jornada_id AS "jornadaId", pa.assunto, pa.situacao AS "situacaoPedido",
              pe.nome AS "pessoaNome", j.descricao,
              d.versao, d.fundamentacao, d.responsavel, d.proxima_revisao::text AS "proximaRevisao", d.providencia,
              d.compartilhamento, p.nome_exibicao AS "autorNome",
              to_char(d.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM decisao_institucional d
         JOIN profissional p ON p.id = d.autor_id
         JOIN pedido_apoio pa ON pa.id = d.pedido_id
         JOIN jornada j ON j.id = pa.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
        ORDER BY d.pedido_id, d.versao DESC`,
    )
  ).rows;
  const decisoes: {
    pedidoId: string;
    jornadaId: string;
    assunto: string;
    situacaoPedido: string;
    pessoaNome: string;
    descricao: string;
    versoes: VersaoDecisaoAuditoria[];
  }[] = [];
  for (const { pedidoId, jornadaId, assunto, situacaoPedido, pessoaNome, descricao, ...v } of dec) {
    let d = decisoes.find((x) => x.pedidoId === pedidoId);
    if (!d) decisoes.push((d = { pedidoId, jornadaId, assunto, situacaoPedido, pessoaNome, descricao, versoes: [] }));
    d.versoes.push(v);
  }
  return { decisoes, configuracoes: await lerConfiguracoes(db, sessao), eventos, limite: LIMITE };
}
