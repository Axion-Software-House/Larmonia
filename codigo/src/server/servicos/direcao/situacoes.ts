/**
 * D-02 · Situações Sensíveis: leituras da Direção sobre os pedidos de apoio.
 *
 * - Lista (`listarSituacoes`): todos os pedidos (a Direção vê todos os
 *   núcleos), com a decisão institucional vigente (versão e próxima revisão),
 *   o estado da situação institucional e quem tem impedimento ativo (CT-15).
 * - Situação completa (`lerSituacaoCompleta`): a leitura já existente
 *   (`lerSituacaoDoPedido`: decisões com a fundamentação, C2; histórico com a
 *   autoria interna; encaminhamentos) mais o que a D-02 mostra do pedido e da
 *   Jornada: dados do pedido, histórico no modelo do domínio, titular, se há
 *   Singular ativo (sem o conteúdo, que fica na C-11), quantidade de trocas,
 *   impedimentos e se a sessão pode decidir agora (a gravação confere de novo).
 *
 * Só leitura; a leitura C1/C2 da Direção é registrada (LR) por
 * `lerSituacaoDoPedido`.
 */
import type pg from "pg";
import type { LogEntry } from "../../../domain/models.ts";
import { autorizarDecisaoMerito, garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { erro, ErroServico } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { carregarPedido } from "../apoio/pedido-db.ts";
import { NEGADO } from "../coordenacao/comum.ts";
import { listarFila, type ItemFila } from "../coordenacao/pedidos.ts";
import { singularAtivo } from "../coordenacao/singular.ts";
import { carregarEncaminhamentos, lerSituacaoDoPedido } from "./decisoes.ts";

export interface ItemSituacao extends ItemFila {
  /** Decisão institucional vigente (versão e próxima revisão), se houver. */
  decisao: { versao: number; proximaRevisao: string; registradoEm: string } | null;
  /** Estado da situação institucional ("aberta" sem registro). */
  situacaoInstitucional: string;
  /** Diretoras com impedimento ativo nesta situação (CT-15). */
  impedidas: string[];
}

export async function listarSituacoes(db: pg.Pool, sessao: SessaoPortal): Promise<ItemSituacao[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const fila = await listarFila(db, sessao);
  const ids = fila.map((x) => x.id);
  if (!ids.length) return [];
  const dec = new Map(
    (
      await db.query<{ pedido_id: string; versao: number; proxima: string; em: string }>(
        `SELECT DISTINCT ON (pedido_id) pedido_id, versao, proxima_revisao::text AS proxima,
                to_char(registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS em
           FROM decisao_institucional WHERE pedido_id = ANY($1::uuid[])
          ORDER BY pedido_id, versao DESC`,
        [ids],
      )
    ).rows.map((x) => [x.pedido_id, { versao: x.versao, proximaRevisao: x.proxima, registradoEm: x.em }]),
  );
  const sit = new Map(
    (
      await db.query<{ referencia: string; estado: string; impedidas: string[] | null }>(
        `SELECT s.referencia, s.estado,
                array_agg(p.nome_exibicao ORDER BY p.nome_exibicao) FILTER (WHERE i.id IS NOT NULL) AS impedidas
           FROM situacao_institucional s
           LEFT JOIN impedimento i ON i.situacao_id = s.id AND i.ativo
           LEFT JOIN profissional p ON p.id = i.profissional_id
          WHERE s.referencia = ANY($1::text[])
          GROUP BY s.referencia, s.estado`,
        [ids.map((id) => "pedido:" + id)],
      )
    ).rows.map((x) => [x.referencia.slice("pedido:".length), x]),
  );
  return fila.map((x) => ({
    ...x,
    decisao: dec.get(x.id) ?? null,
    situacaoInstitucional: sit.get(x.id)?.estado ?? "aberta",
    impedidas: sit.get(x.id)?.impedidas ?? [],
  }));
}

export interface ImpedimentoLido {
  id: string;
  profissionalId: string;
  nome: string;
  motivo: string;
  registradoPorNome: string;
  registradoEm: string;
}

export async function lerSituacaoCompleta(db: pg.Pool, sessao: SessaoPortal, pedidoId: string) {
  const base = await lerSituacaoDoPedido(db, sessao, pedidoId);
  const c = await carregarPedido(db, pedidoId);
  if (!c) throw erro("E-PERM", NEGADO);
  const s = c.pedido;
  const j = (
    await db.query<{ pessoaNome: string; descricao: string; nucleoNome: string; titular: string | null; periodos: number }>(
      `SELECT pe.nome AS "pessoaNome", j.descricao, n.nome AS "nucleoNome",
              (SELECT pr.nome_exibicao FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
                WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
                  AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje()) LIMIT 1) AS titular,
              (SELECT count(*)::int FROM periodo_titularidade pt WHERE pt.jornada_id = j.id) AS periodos
         FROM jornada j JOIN pessoa pe ON pe.id = j.pessoa_id JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.id = $1`,
      [c.linha.jornada_id],
    )
  ).rows[0];
  const sit = (
    await db.query<{
      id: string;
      versao: number;
      encaminhamentoRef: string | null;
      encerradaEm: string | null;
      encerradaPorNome: string | null;
    }>(
      `SELECT si.id, si.versao, si.encaminhamento_ref AS "encaminhamentoRef",
              to_char(si.encerrada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "encerradaEm",
              ep.nome_exibicao AS "encerradaPorNome"
         FROM situacao_institucional si
         LEFT JOIN profissional ep ON ep.id = si.encerrada_por
        WHERE si.referencia = $1`,
      ["pedido:" + pedidoId],
    )
  ).rows[0];
  const acionamentos = sit
    ? (
        await db.query<{
          id: string;
          instrumentoId: string;
          referenciaAto: string;
          atuanteId: string;
          atuanteNome: string;
          acionadoPorNome: string;
          fundamento: string;
          ativo: boolean;
          acionadoEm: string;
          encerradoEm: string | null;
        }>(
          `SELECT ad.id, ad.instrumento_id AS "instrumentoId", idg.referencia_ato AS "referenciaAto",
                  ad.atuante_id AS "atuanteId", atu.nome_exibicao AS "atuanteNome",
                  acp.nome_exibicao AS "acionadoPorNome", ad.fundamento, ad.ativo,
                  to_char(ad.acionado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "acionadoEm",
                  to_char(ad.encerrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "encerradoEm"
             FROM acionamento_designacao ad
             JOIN instrumento_designacao idg ON idg.id = ad.instrumento_id
             JOIN profissional atu ON atu.id = ad.atuante_id
             JOIN profissional acp ON acp.id = ad.acionado_por
            WHERE ad.situacao_id = $1
            ORDER BY ad.acionado_em DESC`,
          [sit.id],
        )
      ).rows
    : [];
  const desfecho = sit?.encerradaEm
    ? {
        encaminhamentoRef: sit.encaminhamentoRef ?? "",
        encerradaEm: sit.encerradaEm,
        encerradaPorNome: sit.encerradaPorNome ?? "",
      }
    : null;
  const profissionais = (
    await db.query<{ id: string; nome: string }>(
      `SELECT DISTINCT p.id, p.nome_exibicao AS nome
         FROM profissional p JOIN conta c ON c.profissional_id = p.id AND c.situacao = 'ativa'
        ORDER BY p.nome_exibicao, p.id`,
    )
  ).rows;
  const impedimentos = sit
    ? (
        await db.query<ImpedimentoLido>(
          `SELECT i.id, i.profissional_id AS "profissionalId", p.nome_exibicao AS nome, i.motivo,
                  r.nome_exibicao AS "registradoPorNome",
                  to_char(i.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
             FROM impedimento i JOIN profissional p ON p.id = i.profissional_id
             JOIN profissional r ON r.id = i.registrado_por
            WHERE i.situacao_id = $1 AND i.ativo ORDER BY i.registrado_em`,
          [sit.id],
        )
      ).rows
    : [];
  // Mesma regra da gravação (CT-15, CT-21), só para a tela; sem situação
  // registrada ainda, a primeira decisão é da Direção.
  let podeDecidir = true;
  let motivoSemDecisao = "";
  if (sit)
    try {
      await autorizarDecisaoMerito(db, sessao, sit.id);
    } catch (e) {
      if (!(e instanceof ErroServico)) throw e;
      podeDecidir = false;
      motivoSemDecisao = e.message;
    }
  const registro: LogEntry[] = s.log;
  // Diretoras com conta ativa e competência vigente (destino do impedimento).
  const diretoras = (
    await db.query<{ id: string; nome: string }>(
      `SELECT DISTINCT p.id, p.nome_exibicao AS nome
         FROM profissional p JOIN conta c ON c.profissional_id = p.id AND c.situacao = 'ativa'
         JOIN competencia_conta k ON k.conta_id = c.id AND k.competencia = 'direcao'
          AND k.inicio <= larmonia_hoje() AND (k.fim IS NULL OR k.fim >= larmonia_hoje())
        ORDER BY p.nome_exibicao`,
    )
  ).rows;
  return {
    ...base,
    assunto: s.kind,
    contexto: s.context,
    estrategias: s.strategies,
    prioridadeCoordenacao: s.coordPriority ?? null,
    responsavel: s.responsible ?? null,
    prazo: s.deadline || null,
    proximoAtor: s.nextActor ?? null,
    /** Histórico completo no modelo do domínio, com a autoria interna (D-02). */
    registro,
    pessoaNome: j?.pessoaNome ?? "",
    descricao: j?.descricao ?? "",
    nucleoNome: j?.nucleoNome ?? "",
    titular: j?.titular ?? null,
    trocas: Math.max(0, (j?.periodos ?? 0) - 1),
    singularAtivo: !!(await singularAtivo(db, c.linha.jornada_id)),
    situacaoId: sit?.id ?? null,
    /** Versão da situação institucional: enviar no impedimento e na designação. */
    versaoSituacao: sit?.versao ?? 0,
    impedimentos,
    acionamentos,
    desfecho,
    diretoras,
    profissionais,
    /** Quem está na sessão (para o impedimento declarado pela própria diretora). */
    eu: sessao.profissionalId,
    podeDecidir,
    motivoSemDecisao,
    /** Encaminhamentos no modelo do domínio (`Forwarding`), para as ações da D-02. */
    encaminhamentosDominio: await carregarEncaminhamentos(db, pedidoId, c.linha.jornada_id),
  };
}
