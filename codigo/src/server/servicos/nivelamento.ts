/**
 * P-08 e C-08 · Nivelamento (EN-13; ESC-07, ESC-25, ESC-29; M4).
 *
 * Regras dos formulários existentes (P-08 `Map`, C-08 `ExceptionForm` e
 * `ReadingSupportForm`; `domain/closure.ts`, `domain/levelings.ts`), no
 * servidor:
 * - a matriz é a publicada para o instrumento da Jornada (o instrumento é a
 *   descrição da Jornada); Iniciação Musical (IM1 a IM3) não usa os cinco
 *   níveis: usa a Evolução da criança (MISA, P-16);
 * - ESC-07 · o titular revisa o mapa completo: confirma a revisão de todos os
 *   níveis nas duas dimensões (Conteúdo Musical e Conteúdo Técnico); leituras
 *   "Em desenvolvimento", "Alcançado" ou "Consolidado"; "Não aplicável" é
 *   exceção, com justificativa e, se temporária, data de revisão; cada
 *   revisão é uma versão nova;
 * - ESC-29 · a Coordenação valida a exceção ou a devolve, com justificativa;
 *   validar exige justificativa e, se temporária, revisão futura; a validação
 *   vale para a exceção como estava (assinatura);
 * - ESC-25 · a Coordenação (ou a Direção) orienta a continuidade da leitura
 *   no pedido "Leitura pedagógica", com finalidade, pelo ponto único
 *   `orientReading` (B2.1).
 */
import type pg from "pg";
import type { Support } from "../../domain/models.ts";
import { openReading, orientReading, STALE_LOG, type Purpose } from "../../domain/support.ts";
import { autorizarLeituraCategoria, garantirSessaoApta } from "../autorizacao/politica.ts";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro, ErroServico } from "../erros.ts";
import type { SessaoPortal } from "../identidade/sessao.ts";
import { carregarPedido, estadoDominio, gravarConducao, gravarEntradasNovas } from "./apoio/pedido-db.ts";
import { atuacaoNoNucleo, NEGADO, nucleosDaGestao } from "./coordenacao/comum.ts";
import { listarObservacoesMisa, type ObservacaoMisaLida } from "./professor/misa.ts";
import { matrizDaJornada, type MatrizPublicada } from "./matrizes.ts";
import { comChaveOperacao, exigirTitularVigente, hoje, registrarEvento, textoObrigatorio } from "./professor/comum.ts";

export const LEITURAS = ["Em desenvolvimento", "Alcançado", "Consolidado"] as const;
export const NAO_APLICAVEL = "Não aplicável";
export const DIMENSOES = [1, 2] as const;
export const REVISAO_COMPLETA =
  "Confirme a revisão dos cinco níveis em ambas as dimensões. Itens sem evidência podem permanecer Não observado.";
export const EXCECAO_INCOMPLETA = "Preencha justificativa e revisão das exceções temporárias.";

export interface Conteudo {
  state: string;
  reason?: string;
  duration?: string;
  review?: string;
}

/** Mesma assinatura de `exceptionSignature` (domain/closure.ts). */
export const assinatura = (c: Conteudo) =>
  JSON.stringify([c.state, c.reason || "", c.duration || "Temporária", c.review || ""]);

const ehMisa = (etapa: string | null) => /^IM[123]$/.test(etapa ?? "");

async function jornada(db: Executor, jornadaId: string) {
  return (
    await db.query<{ id: string; nucleo_id: string; etapa: string | null; descricao: string }>(
      `SELECT id, nucleo_id, etapa, descricao FROM jornada WHERE id = $1`,
      [jornadaId],
    )
  ).rows[0];
}

async function mapaAtual(db: Executor, jornadaId: string, bloquear = false) {
  return (
    await db.query<{ id: string; versao_conteudo: number; versao: number }>(
      `SELECT id, versao_conteudo, versao FROM mapa_nivelamento WHERE jornada_id = $1 ${bloquear ? "FOR UPDATE" : ""}`,
      [jornadaId],
    )
  ).rows[0];
}

async function versaoVigente(db: Executor, mapaId: string) {
  return (
    await db.query<{
      versao_conteudo: number;
      matriz_id: string;
      conteudos: Record<string, Conteudo>;
      notas: Record<string, string>;
      revisados: Record<string, boolean>;
      autor: string;
      data: string;
    }>(
      `SELECT v.versao_conteudo, v.matriz_id, v.conteudos, v.notas, v.revisados, p.nome_exibicao AS autor, v.data::text AS data
         FROM mapa_versao v JOIN profissional p ON p.id = v.autor_id
        WHERE v.mapa_id = $1 ORDER BY v.versao_conteudo DESC LIMIT 1`,
      [mapaId],
    )
  ).rows[0];
}

/** Situação da exceção (mesma regra de `exceptionStatus`, data do servidor). */
async function situacoesExcecoes(db: Executor, mapaId: string, conteudos: Record<string, Conteudo>, dataRef: string) {
  const vs = (
    await db.query<{ chave: string; assinatura: string; situacao: string; nota: string; autor: string; registrado_em: string }>(
      `SELECT v.chave, v.assinatura, v.situacao, v.nota, p.nome_exibicao AS autor,
              to_char(v.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS registrado_em
         FROM mapa_excecao_validacao v JOIN profissional p ON p.id = v.autor_id
        WHERE v.mapa_id = $1 ORDER BY v.registrado_em, v.id`,
      [mapaId],
    )
  ).rows;
  return Object.entries(conteudos)
    .filter(([, c]) => c.state === NAO_APLICAVEL)
    .map(([chave, c]) => {
      const historico = vs.filter((v) => v.chave === chave);
      const ultima = historico.at(-1);
      let situacao = "Aguardando validação";
      if (ultima && ultima.assinatura === assinatura(c)) {
        situacao =
          ultima.situacao === "Validado" && c.duration !== "Permanente" && (c.review ?? "") < dataRef
            ? "Revisão vencida"
            : ultima.situacao;
      }
      return {
        chave,
        conteudo: c,
        situacao,
        historico: historico.map((h) => ({ situacao: h.situacao, nota: h.nota, autorNome: h.autor, registradoEm: h.registrado_em })),
      };
    });
}

/**
 * D-01 · exceções "Não aplicável" de todos os mapas, pela mesma regra da C-08
 * (`situacoesExcecoes`): quantas aguardam validação e quantas têm a revisão
 * vencida. Só mapas cuja versão vigente tem exceção.
 */
export async function resumoExcecoesNivelamento(
  db: Executor,
  dataRef: string,
  nucleos?: string[],
): Promise<{ waiting: number; overdue: number }> {
  if (nucleos && !nucleos.length) return { waiting: 0, overdue: 0 };
  const mapas = (
    await db.query<{ mapa_id: string; conteudos: Record<string, Conteudo> }>(
      `SELECT DISTINCT ON (v.mapa_id) v.mapa_id, v.conteudos
         FROM mapa_versao v
         JOIN mapa_nivelamento m ON m.id = v.mapa_id
         JOIN jornada j ON j.id = m.jornada_id
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
        ORDER BY v.mapa_id, v.versao_conteudo DESC`,
      [nucleos ?? null],
    )
  ).rows.filter((m) => Object.values(m.conteudos ?? {}).some((c) => c.state === NAO_APLICAVEL));
  let waiting = 0;
  let overdue = 0;
  for (const m of mapas)
    for (const e of await situacoesExcecoes(db, m.mapa_id, m.conteudos, dataRef)) {
      if (e.situacao === "Aguardando validação") waiting++;
      if (e.situacao === "Revisão vencida") overdue++;
    }
  return { waiting, overdue };
}

/** Exceções "Não aplicável" ainda não validadas (conclusão da tarefa do ciclo). */
export async function excecoesPendentes(db: Executor, jornadaId: string): Promise<number> {
  const m = await mapaAtual(db, jornadaId);
  if (!m) return 0;
  const v = await versaoVigente(db, m.id);
  const ex = await situacoesExcecoes(db, m.id, v?.conteudos ?? {}, await hoje(db));
  return ex.filter((e) => e.situacao !== "Validado").length;
}

// ---------------------------------------------------------------------------
// Leitura (P-08, C-08)
// ---------------------------------------------------------------------------

export interface MapaLido {
  jornadaId: string;
  pessoaNome?: string;
  descricao?: string;
  nucleoNome?: string;
  etapa?: string | null;
  titularNome?: string | null;
  /** Iniciação Musical: usa a Evolução da criança (MISA), sem níveis. */
  misa: boolean;
  observacoesMisa?: ObservacaoMisaLida[];
  matriz: MatrizPublicada | null;
  /** 0 sem mapa: enviar como `versaoEsperada`. */
  versao: number;
  versaoConteudo: number;
  conteudos: Record<string, Conteudo>;
  notas: Record<string, string>;
  revisados: Record<string, boolean>;
  autorNome: string | null;
  data: string | null;
  excecoes: Awaited<ReturnType<typeof situacoesExcecoes>>;
  pedidoLeituraAberto?: { id: string; historicoEsperado: number } | null;
  tarefaCicloAberta?: {
    cicloId: string;
    cicloNome: string;
    tarefaId: string;
    situacao: string;
    versao: number;
    notaDevolucao: string | null;
  } | null;
  versoesAnteriores?: { versaoConteudo: number; data: string; autorNome: string }[];
}

export async function lerMapa(db: pg.Pool, sessao: SessaoPortal, jornadaId: string): Promise<MapaLido> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const dataRef = await hoje(db);
  const meta = (
    await db.query<{
      id: string;
      nucleo_id: string;
      etapa: string | null;
      descricao: string;
      pessoaNome: string;
      nucleoNome: string;
      titularNome: string | null;
    }>(
      `SELECT j.id, j.nucleo_id, j.etapa, j.descricao, pe.nome AS "pessoaNome", n.nome AS "nucleoNome",
              (SELECT pr.nome_exibicao FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
                WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
                  AND pt.inicio <= $2::date AND (pt.fim IS NULL OR pt.fim >= $2::date)
                ORDER BY pt.inicio DESC LIMIT 1) AS "titularNome"
         FROM jornada j
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.id = $1`,
      [jornadaId, dataRef],
    )
  ).rows[0]!;
  const misa = ehMisa(meta.etapa);
  const matriz = misa ? null : await matrizDaJornada(db, meta.descricao);
  const m = await mapaAtual(db, jornadaId);
  const v = m ? await versaoVigente(db, m.id) : undefined;
  const pedidoAbertoRow = (
    await db.query<{ id: string; historico: number }>(
      `SELECT pa.id, (SELECT count(*)::int FROM pedido_apoio_entrada e WHERE e.pedido_id = pa.id) AS historico
         FROM pedido_apoio pa
        WHERE pa.jornada_id = $1 AND pa.assunto = 'Leitura pedagógica'
          AND pa.situacao NOT IN ('Concluído', 'Cancelado')
        ORDER BY pa.criado_em DESC LIMIT 1`,
      [jornadaId],
    )
  ).rows[0];
  const tarefaRow = (
    await db.query<{
      cicloId: string;
      cicloNome: string;
      tarefaId: string;
      situacao: string;
      versao: number;
      notaDevolucao: string | null;
    }>(
      `SELECT c.id AS "cicloId", c.nome AS "cicloNome", t.id AS "tarefaId",
              COALESCE(t.analise_situacao, 'Em andamento') AS situacao, t.versao,
              (SELECT a.nota FROM ciclo_tarefa_analise a WHERE a.tarefa_id = t.id ORDER BY a.registrado_em DESC LIMIT 1) AS "notaDevolucao"
         FROM ciclo_tarefa t JOIN ciclo c ON c.id = t.ciclo_id
        WHERE t.jornada_id = $1 AND c.tipo = 'Revisão do mapa' AND c.situacao = 'Aberto'
        ORDER BY c.criado_em DESC LIMIT 1`,
      [jornadaId],
    )
  ).rows[0];
  const versoesAnteriores = m
    ? (
        await db.query<{ versaoConteudo: number; data: string; autorNome: string }>(
          `SELECT mv.versao_conteudo AS "versaoConteudo", mv.data::text AS data, p.nome_exibicao AS "autorNome"
             FROM mapa_versao mv JOIN profissional p ON p.id = mv.autor_id
            WHERE mv.mapa_id = $1
            ORDER BY mv.versao_conteudo DESC`,
          [m.id],
        )
      ).rows
    : [];
  return {
    jornadaId,
    pessoaNome: meta.pessoaNome,
    descricao: meta.descricao,
    nucleoNome: meta.nucleoNome,
    etapa: meta.etapa,
    titularNome: meta.titularNome,
    misa,
    ...(misa ? { observacoesMisa: await listarObservacoesMisa(db, sessao, jornadaId) } : {}),
    matriz,
    versao: m?.versao ?? 0,
    versaoConteudo: m?.versao_conteudo ?? 0,
    conteudos: v?.conteudos ?? {},
    notas: v?.notas ?? {},
    revisados: v?.revisados ?? {},
    autorNome: v?.autor ?? null,
    data: v?.data ?? null,
    excecoes: m ? await situacoesExcecoes(db, m.id, v?.conteudos ?? {}, dataRef) : [],
    pedidoLeituraAberto: pedidoAbertoRow
      ? { id: pedidoAbertoRow.id, historicoEsperado: pedidoAbertoRow.historico }
      : null,
    tarefaCicloAberta: tarefaRow ?? null,
    versoesAnteriores,
  };
}

export interface ItemNivelamentoInstrumental {
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  nucleoNome: string;
  etapa: string | null;
  titularNome: string | null;
  versao: number;
  versaoConteudo: number;
  dataUltimaRevisao: string | null;
  resumoEstados: Record<string, number>;
  excecoes: { total: number; aguardando: number; devolvidas: number; vencidas: number; validadas: number };
  situacaoCiclo: string | null;
}

export interface ItemNivelamentoMisa {
  jornadaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  etapa: string;
  titularNome: string | null;
  totalObservacoes: number;
  ultimaObservacaoEm: string | null;
  dimensoesObservadas: string[];
}

/** C-08 · Lista consolidada das trilhas Instrumental e MISA nos núcleos da sessão. */
export async function listarNivelamentos(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<{
  dataReferencia: string;
  instrumental: ItemNivelamentoInstrumental[];
  misa: ItemNivelamentoMisa[];
}> {
  const meus = await nucleosDaGestao(db, sessao);
  const dataReferencia = await hoje(db);
  if (meus && !meus.length) return { dataReferencia, instrumental: [], misa: [] };

  const jornadas = (
    await db.query<{
      id: string;
      pessoaNome: string;
      descricao: string;
      nucleoId: string;
      nucleoNome: string;
      etapa: string | null;
      titularNome: string | null;
      mapaId: string | null;
      versao: number | null;
      versaoConteudo: number | null;
      dataRevisao: string | null;
      conteudos: Record<string, Conteudo> | null;
      situacaoCiclo: string | null;
    }>(
      `SELECT j.id, pe.nome AS "pessoaNome", j.descricao, j.nucleo_id AS "nucleoId",
              n.nome AS "nucleoNome", j.etapa,
              (SELECT pr.nome_exibicao FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
                WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
                  AND pt.inicio <= $2::date AND (pt.fim IS NULL OR pt.fim >= $2::date)
                ORDER BY pt.inicio DESC LIMIT 1) AS "titularNome",
              m.id AS "mapaId", m.versao, m.versao_conteudo AS "versaoConteudo",
              mv.data::text AS "dataRevisao", mv.conteudos,
              (SELECT t.analise_situacao FROM ciclo_tarefa t JOIN ciclo c ON c.id = t.ciclo_id
                WHERE t.jornada_id = j.id AND c.tipo = 'Revisão do mapa' AND c.situacao = 'Aberto'
                ORDER BY c.criado_em DESC LIMIT 1) AS "situacaoCiclo"
         FROM jornada j
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
         LEFT JOIN mapa_nivelamento m ON m.jornada_id = j.id
         LEFT JOIN LATERAL (
           SELECT data, conteudos FROM mapa_versao WHERE mapa_id = m.id ORDER BY versao_conteudo DESC LIMIT 1
         ) mv ON true
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
        ORDER BY pe.nome, j.descricao`,
      [meus, dataReferencia],
    )
  ).rows;

  const instrumental: ItemNivelamentoInstrumental[] = [];
  const misa: ItemNivelamentoMisa[] = [];

  for (const j of jornadas) {
    if (ehMisa(j.etapa)) {
      const obs = (
        await db.query<{ data: string; dimensoes: string[] }>(
          `SELECT v.data::text AS data, v.dimensoes
             FROM observacao_misa om
             JOIN LATERAL (
               SELECT data, dimensoes FROM observacao_misa_versao WHERE observacao_id = om.id ORDER BY versao DESC LIMIT 1
             ) v ON true
            WHERE om.jornada_id = $1
            ORDER BY v.data DESC, om.criada_em DESC`,
          [j.id],
        )
      ).rows;
      const dims = [...new Set(obs.flatMap((o) => o.dimensoes ?? []))];
      misa.push({
        jornadaId: j.id,
        pessoaNome: j.pessoaNome,
        descricao: j.descricao,
        nucleoId: j.nucleoId,
        etapa: j.etapa!,
        titularNome: j.titularNome,
        totalObservacoes: obs.length,
        ultimaObservacaoEm: obs[0]?.data ?? null,
        dimensoesObservadas: dims,
      });
      continue;
    }

    const resumoEstados: Record<string, number> = {};
    for (const c of Object.values(j.conteudos ?? {})) {
      resumoEstados[c.state] = (resumoEstados[c.state] ?? 0) + 1;
    }
    const exs = j.mapaId ? await situacoesExcecoes(db, j.mapaId, j.conteudos ?? {}, dataReferencia) : [];
    instrumental.push({
      jornadaId: j.id,
      pessoaNome: j.pessoaNome,
      descricao: j.descricao,
      nucleoId: j.nucleoId,
      nucleoNome: j.nucleoNome,
      etapa: j.etapa,
      titularNome: j.titularNome,
      versao: j.versao ?? 0,
      versaoConteudo: j.versaoConteudo ?? 0,
      dataUltimaRevisao: j.dataRevisao ?? null,
      resumoEstados,
      excecoes: {
        total: exs.length,
        aguardando: exs.filter((e) => e.situacao === "Aguardando validação").length,
        devolvidas: exs.filter((e) => e.situacao === "Devolvido para ajuste").length,
        vencidas: exs.filter((e) => e.situacao === "Revisão vencida").length,
        validadas: exs.filter((e) => e.situacao === "Validado").length,
      },
      situacaoCiclo: j.situacaoCiclo,
    });
  }

  return { dataReferencia, instrumental, misa };
}

// ---------------------------------------------------------------------------
// ESC-07 · Revisão do mapa pelo titular
// ---------------------------------------------------------------------------

export interface PedidoMapa {
  jornadaId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  conteudos: Record<string, Conteudo>;
  notas?: Record<string, string>;
  revisados: Record<string, boolean>;
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;

function conteudosValidos(matriz: MatrizPublicada, recebidos: unknown): Record<string, Conteudo> {
  const entrada = recebidos && typeof recebidos === "object" ? (recebidos as Record<string, Conteudo>) : {};
  const out: Record<string, Conteudo> = {};
  for (const [chave, c] of Object.entries(entrada)) {
    const [n, a, i] = chave.split("-").map(Number);
    const criterio = matriz.niveis[n]?.columns[a]?.[i];
    if (!DIMENSOES.includes(a as 1 | 2) || !criterio) throw erro("E-VAL", "Critério fora da matriz publicada.");
    if (!c || (!LEITURAS.includes(c.state as (typeof LEITURAS)[number]) && c.state !== NAO_APLICAVEL))
      throw erro("E-VAL", "Escolha a leitura do critério.");
    if (c.state === NAO_APLICAVEL) {
      const duracao = c.duration === "Permanente" ? "Permanente" : "Temporária";
      const motivo = typeof c.reason === "string" ? c.reason.trim() : "";
      const revisao = typeof c.review === "string" ? c.review : "";
      if (!motivo || (duracao !== "Permanente" && !DATA.test(revisao))) throw erro("E-VAL", EXCECAO_INCOMPLETA);
      out[chave] = { state: c.state, reason: motivo, duration: duracao, ...(duracao === "Permanente" ? {} : { review: revisao }) };
    } else out[chave] = { state: c.state };
  }
  return out;
}

export async function registrarMapa(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoMapa,
): Promise<{ versaoConteudo: number; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p?.chaveOperacao, "nivelamento.esc-07", ator, async () => {
      await tx.query(`SELECT 1 FROM jornada WHERE id = $1 FOR UPDATE`, [p.jornadaId]);
      await exigirTitularVigente(tx, sessao, p.jornadaId);
      const j = (await jornada(tx, p.jornadaId))!;
      if (ehMisa(j.etapa))
        throw erro("E-VAL", "A Iniciação Musical (MISA) não usa os cinco níveis instrumentais. Registre na Evolução da criança.");
      const matriz = await matrizDaJornada(tx, j.descricao);
      if (!matriz) throw erro("E-VAL", "A matriz desta modalidade ainda não está carregada.");
      const m = await mapaAtual(tx, p.jornadaId, true);
      if ((m?.versao ?? 0) !== p.versaoEsperada)
        throw erro("E-VER", "O mapa mudou depois da leitura. Reabra a tela para conferir a versão mais recente.");
      const revisados = p.revisados && typeof p.revisados === "object" ? p.revisados : {};
      if (!matriz.niveis.every((_, n) => DIMENSOES.every((a) => revisados[`${n}-${a}`] === true)))
        throw erro("E-VAL", REVISAO_COMPLETA);
      const conteudos = conteudosValidos(matriz, p.conteudos);
      const notas = Object.fromEntries(
        Object.entries(p.notas && typeof p.notas === "object" ? p.notas : {})
          .filter(([, v]) => typeof v === "string" && v.trim())
          .map(([k, v]) => [k, v.trim()]),
      );
      let mapaId = m?.id;
      const versaoConteudo = (m?.versao_conteudo ?? 0) + 1;
      if (!m)
        mapaId = (
          await tx.query<{ id: string }>(
            `INSERT INTO mapa_nivelamento (jornada_id, versao_conteudo) VALUES ($1, 1) RETURNING id`,
            [p.jornadaId],
          )
        ).rows[0].id;
      else
        await tx.query(
          `UPDATE mapa_nivelamento SET versao_conteudo = $2, versao = versao + 1, atualizado_em = now() WHERE id = $1`,
          [m.id, versaoConteudo],
        );
      await tx.query(
        `INSERT INTO mapa_versao (mapa_id, versao_conteudo, matriz_id, conteudos, notas, revisados, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [mapaId, versaoConteudo, matriz.id, JSON.stringify(conteudos), JSON.stringify(notas), JSON.stringify(revisados), ator],
      );
      const versao = (m?.versao ?? 0) + 1;
      await tx.query(
        `SELECT registrar_auditoria($1, 'nivelamento.esc-07', 'mapa_nivelamento', $2, $3, $4, 'B', $5)`,
        [ator, mapaId, m?.versao ?? null, versao, JSON.stringify({ jornada: p.jornadaId, matriz: matriz.id })],
      );
      await registrarEvento(tx, {
        titulo: "Mapa por conteúdo atualizado",
        texto: "Leitura individual preservada",
        autorId: ator,
        operacao: "nivelamento.esc-07",
        referenciaId: mapaId!,
        jornadas: [p.jornadaId],
      });
      return { versaoConteudo, versao };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-29 · Validação da exceção
// ---------------------------------------------------------------------------

export async function validarExcecao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { jornadaId: string; chaveOperacao: string; versaoEsperada: number; chave: string; decisao: string; nota: string; atuacao?: string },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (p?.decisao !== "Validado" && p?.decisao !== "Devolvido para ajuste") throw erro("E-VAL", "Escolha a validação da exceção.");
  const nota = textoObrigatorio(p.nota, "Registre a justificativa da decisão.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "nivelamento.esc-29", ator, async () => {
      const j = await jornada(tx, p.jornadaId);
      if (!j) throw erro("E-PERM", NEGADO);
      const origem = await atuacaoNoNucleo(tx, sessao, j.nucleo_id, p.atuacao);
      const m = await mapaAtual(tx, p.jornadaId, true);
      if (!m) throw erro("E-VAL", "Não há mapa registrado.");
      if (m.versao !== p.versaoEsperada)
        throw erro("E-VER", "O mapa mudou depois da leitura. Reabra a tela para conferir a versão mais recente.");
      const c = (await versaoVigente(tx, m.id))?.conteudos[String(p.chave)];
      if (!c || c.state !== NAO_APLICAVEL) throw erro("E-VAL", "Não há exceção registrada neste critério.");
      if (p.decisao === "Validado" && (!c.reason?.trim() || (c.duration !== "Permanente" && (c.review ?? "") <= (await hoje(tx)))))
        throw erro("E-VAL", "Confira justificativa e data futura de revisão.");
      await tx.query(
        `INSERT INTO mapa_excecao_validacao (mapa_id, chave, assinatura, situacao, nota, origem, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [m.id, p.chave, assinatura(c), p.decisao, nota, origem, ator],
      );
      await tx.query(`UPDATE mapa_nivelamento SET versao = versao + 1, atualizado_em = now() WHERE id = $1`, [m.id]);
      await tx.query(
        `SELECT registrar_auditoria($1, 'nivelamento.esc-29', 'mapa_nivelamento', $2, $3, $4, 'B', $5)`,
        [ator, m.id, m.versao, m.versao + 1, JSON.stringify({ chave: p.chave, decisao: p.decisao, origem })],
      );
      return { situacao: p.decisao, versao: m.versao + 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-25 · Orientação sobre a leitura
// ---------------------------------------------------------------------------

export async function orientarLeitura(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: {
    jornadaId: string;
    chaveOperacao: string;
    texto: string;
    prazo: string;
    finalidade: Purpose;
    /** Tamanho do histórico do pedido "Leitura pedagógica" aberto (0 sem pedido). */
    historicoEsperado: number;
    atuacao?: string;
  },
): Promise<{ pedidoId: string; repetida: boolean }> {
  garantirSessaoApta(sessao);
  const texto = textoObrigatorio(p?.texto, "Escreva a orientação sobre esta leitura.");
  if (!DATA.test(String(p.prazo))) throw erro("E-VAL", "Informe a próxima revisão.");
  if (p.finalidade !== "reply" && p.finalidade !== "info") throw erro("E-VAL", "Escolha a finalidade da orientação.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "nivelamento.esc-25", ator, async () => {
      await tx.query(`SELECT 1 FROM jornada WHERE id = $1 FOR UPDATE`, [p.jornadaId]);
      const j = await jornada(tx, p.jornadaId);
      if (!j) throw erro("E-PERM", NEGADO);
      const origem = await atuacaoNoNucleo(tx, sessao, j.nucleo_id, p.atuacao);
      const abertos = (
        await tx.query<{ id: string }>(
          `SELECT id FROM pedido_apoio WHERE jornada_id = $1 AND assunto = 'Leitura pedagógica'
             AND situacao NOT IN ('Concluído', 'Cancelado') ORDER BY criado_em DESC`,
          [p.jornadaId],
        )
      ).rows;
      const pedidos: Support[] = [];
      for (const a of abertos) pedidos.push((await carregarPedido(tx, a.id, true))!.pedido);
      const aberto = openReading(pedidos, p.jornadaId);
      const antes = aberto?.log.length ?? 0;
      if (antes !== p.historicoEsperado) throw erro("E-VER", STALE_LOG);
      let depois: Support;
      try {
        depois = orientReading(
          estadoDominio(pedidos),
          p.jornadaId,
          { text: texto, deadline: p.prazo, at: "agora", author: "", origin: origem, newId: "novo", purpose: p.finalidade },
          antes,
        ).supports.find((s) => s.id === (aberto?.id ?? "novo"))!;
      } catch (e) {
        if (e instanceof ErroServico) throw e;
        const m = (e as Error).message;
        throw erro(m === STALE_LOG ? "E-VER" : "E-VAL", m);
      }
      let pedidoId = aberto?.id;
      if (aberto) {
        const c = (await carregarPedido(tx, aberto.id))!;
        await gravarEntradasNovas(tx, aberto.id, antes, depois, ator);
        await gravarConducao(tx, c.linha, depois);
      } else {
        pedidoId = (
          await tx.query<{ id: string }>(
            `INSERT INTO pedido_apoio (jornada_id, assunto, contexto, estrategias, prioridade_professor, situacao,
               proximo_ator, responsavel, prazo, criado_por, origem)
             VALUES ($1, 'Leitura pedagógica', $2, '{}', 'Preciso de orientação', $3, $4, $5, $6::date, $7, 'leitura')
             RETURNING id`,
            [p.jornadaId, depois.context, depois.state, depois.nextActor, depois.responsible ?? null, depois.deadline || null, ator],
          )
        ).rows[0].id;
        await gravarEntradasNovas(tx, pedidoId, 0, depois, ator);
      }
      await tx.query(
        `SELECT registrar_auditoria($1, 'nivelamento.esc-25', 'pedido_apoio', $2, NULL, NULL, 'B', $3)`,
        [ator, pedidoId, JSON.stringify({ jornada: p.jornadaId, origem })],
      );
      return { pedidoId: pedidoId! };
    }),
  );
}

// ---------------------------------------------------------------------------
// CT-12 · Marco consolidado de evolução (efeito da ESC-28)
// ---------------------------------------------------------------------------

const NAO_OBSERVADO = "Não observado";
const NOMES_DIMENSAO: Record<number, string> = { 1: "Conteúdo Musical", 2: "Conteúdo Técnico" };

export interface MudancaMarco {
  dimensao: string;
  nivel: string;
  conteudo: string;
  antes: string;
  depois: string;
}

/**
 * Gera o marco da validação formal do mapa (mesma regra de
 * `domain/milestones.ts`): base é a versão validada anterior ou, sem ela, a
 * versão salva imediatamente antes; entram só os conteúdos cuja leitura
 * mudou (sem voltar a "Não observado"); sem mudança, não há marco; a mesma
 * versão validada de novo não duplica. Um evento na linha do tempo (P-13).
 */
export async function gerarMarco(
  tx: Executor,
  a: { jornadaId: string; versaoValidada: number; analiseId: string; autorId: string },
): Promise<{ mudancas: number } | null> {
  const existe = await tx.query(`SELECT 1 FROM marco_evolucao WHERE jornada_id = $1 AND versao_mapa = $2`, [
    a.jornadaId,
    a.versaoValidada,
  ]);
  if (existe.rowCount) return null;
  const m = await mapaAtual(tx, a.jornadaId);
  if (!m) return null;
  const anterior = (
    await tx.query<{ v: number | null }>(
      `SELECT max(an.versao_entrega) AS v FROM ciclo_tarefa_analise an
         JOIN ciclo_tarefa t ON t.id = an.tarefa_id JOIN ciclo c ON c.id = t.ciclo_id
        WHERE c.tipo = 'Revisão do mapa' AND t.jornada_id = $1 AND an.situacao = 'Concluído' AND an.versao_entrega < $2`,
      [a.jornadaId, a.versaoValidada],
    )
  ).rows[0].v;
  const base = anterior ?? a.versaoValidada - 1;
  if (base < 1) return null;
  const versoes = (
    await tx.query<{ versao_conteudo: number; conteudos: Record<string, Conteudo>; niveis: { title: string; columns: string[][] }[]; instrumento: string }>(
      `SELECT v.versao_conteudo, v.conteudos, mm.niveis, mm.instrumento
         FROM mapa_versao v JOIN matriz_mil mm ON mm.id = v.matriz_id
        WHERE v.mapa_id = $1 AND v.versao_conteudo = ANY($2::int[])`,
      [m.id, [base, a.versaoValidada]],
    )
  ).rows;
  const antes = versoes.find((v) => v.versao_conteudo === base);
  const depois = versoes.find((v) => v.versao_conteudo === a.versaoValidada);
  if (!antes || !depois) return null;
  const leitura = (c: Record<string, Conteudo>, k: string) => c[k]?.state || NAO_OBSERVADO;
  const mudancas: MudancaMarco[] = [];
  depois.niveis.forEach((nivel, n) =>
    DIMENSOES.forEach((eixo) =>
      nivel.columns[eixo].forEach((conteudo, i) => {
        const k = `${n}-${eixo}-${i}`;
        const x = leitura(antes.conteudos, k);
        const y = leitura(depois.conteudos, k);
        if (x !== y && y !== NAO_OBSERVADO)
          mudancas.push({ dimensao: NOMES_DIMENSAO[eixo], nivel: nivel.title, conteudo, antes: x, depois: y });
      }),
    ),
  );
  if (!mudancas.length) return null;
  const id = (
    await tx.query<{ id: string }>(
      `INSERT INTO marco_evolucao (jornada_id, versao_mapa, instrumento, mudancas, analise_id, autor_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [a.jornadaId, a.versaoValidada, depois.instrumento, JSON.stringify(mudancas), a.analiseId, a.autorId],
    )
  ).rows[0].id;
  await registrarEvento(tx, {
    titulo: "Marco consolidado de evolução musical",
    texto: `${depois.instrumento} · ${mudancas.length} ${mudancas.length === 1 ? "conteúdo com nova leitura" : "conteúdos com nova leitura"}`,
    autorId: a.autorId,
    operacao: "ciclo.esc-28",
    referenciaId: id,
    jornadas: [a.jornadaId],
  });
  return { mudancas: mudancas.length };
}

/** P-13 · marcos da Jornada, do mais recente ao mais antigo. */
export async function listarMarcos(db: pg.Pool, sessao: SessaoPortal, jornadaId: string) {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  return (
    await db.query<{ id: string; versaoMapa: number; instrumento: string; mudancas: MudancaMarco[]; autorNome: string; registradoEm: string }>(
      `SELECT m.id, m.versao_mapa AS "versaoMapa", m.instrumento, m.mudancas, p.nome_exibicao AS "autorNome",
              to_char(m.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM marco_evolucao m JOIN profissional p ON p.id = m.autor_id
        WHERE m.jornada_id = $1 ORDER BY m.registrado_em DESC, m.id`,
      [jornadaId],
    )
  ).rows;
}
