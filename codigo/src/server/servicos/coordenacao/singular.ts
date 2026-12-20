/**
 * C-11 · ESC-35 · Acompanhamento Singular (EN-21; MIL Parte 2, cap. 10;
 * CT-09 e CT-10; DN-03).
 *
 * Regras do formulário existente da C-11, no servidor:
 * - decisões pela situação: sem acompanhamento, "Ativar"; ativo, "Manter",
 *   "Ajustar plano" ou "Encerrar"; encerrado, "Reabrir";
 * - "Manter" preserva o plano (foco, estratégias, nível, especialista e
 *   responsável iguais);
 * - ativo exige nível de suporte e professor especialista; ativar ou mudar o
 *   nível exige a decisão conjunta e a comunicação à família (registros
 *   restritos; o Portal não envia a mensagem à família); ativo exige foco,
 *   estratégias, responsável e próxima revisão; a síntese da decisão é
 *   sempre obrigatória;
 * - toda decisão cria uma versão do plano. A orientação ao professor só é
 *   emitida na ativação, na reabertura ou quando mudam foco, estratégias,
 *   nível ou especialista (DN-03, `domain/singular-emission.ts`), no pedido
 *   vinculado "Acompanhamento Singular" (`orientSingular`), com a finalidade
 *   escolhida. Encerrar não emite orientação;
 * - o registro do nível não troca o titular: no Nível 3, a troca é o ato da
 *   C-14 (ESC-36, CT-10).
 *
 * Nível 3: o uso definitivo depende da homologação formal pela Coordenação
 * (B-01; E9 v1.6; regra 10 do AGENTS.md). Até lá o servidor recusa o Nível 3,
 * salvo com `LARMONIA_HOMOLOGACAO_NIVEL3` (referência do ato de homologação)
 * configurada.
 *
 * Visibilidade: Coordenação com o núcleo da Jornada e Direção (leitura de C1
 * registrada). O professor vê só os campos compartilhados (P-03), nunca
 * barreira, síntese, decisão conjunta e comunicação à família.
 */
import type pg from "pg";
import type { Support } from "../../../domain/models.ts";
import {
  ENCERRAR,
  singularEmission,
  singularOrientationText,
  type SingularPlanLike,
} from "../../../domain/singular-emission.ts";
import { orientSingular, STALE_LOG, type Purpose } from "../../../domain/support.ts";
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
} from "../apoio/pedido-db.ts";
import { comChaveOperacao, hoje } from "../professor/comum.ts";
import { atuacaoNoNucleo, NEGADO, nucleosDaGestao, textoObrigatorio } from "./comum.ts";
import { conselhosDaJornada } from "./conselho.ts";

/** MIL Parte 2, cap. 10, §§10.3–10.6 (mesmos rótulos de `src/data/singular.ts`). */
export const NIVEIS_SUPORTE = [
  "Nível 1 — Suporte consultivo",
  "Nível 2 — Adaptação pedagógica integrada",
  "Nível 3 — Atendimento especializado",
] as const;
const rotuloNivel = (n: number | null) => (n ? NIVEIS_SUPORTE[n - 1] : "");
const numeroNivel = (rotulo: string) => NIVEIS_SUPORTE.indexOf(rotulo as (typeof NIVEIS_SUPORTE)[number]) + 1;

export const DECISOES_SINGULAR = [
  "Ativar acompanhamento",
  "Manter acompanhamento",
  "Ajustar plano",
  "Encerrar acompanhamento",
  "Reabrir acompanhamento",
] as const;
export type DecisaoSingular = (typeof DECISOES_SINGULAR)[number];
/** Ação equivalente na regra de emissão (DN-03). */
const ACAO: Record<DecisaoSingular, string> = {
  "Manter acompanhamento": "Atualizar plano",
  "Ajustar plano": "Atualizar plano",
  "Encerrar acompanhamento": ENCERRAR,
  "Reabrir acompanhamento": "Ativar acompanhamento",
  "Ativar acompanhamento": "Ativar acompanhamento",
};

export const NIVEL3_PENDENTE =
  "O Nível 3 aguarda a homologação formal pela Coordenação (B-01). Registre o Nível 1 ou 2 até lá.";
export const MANTER_PRESERVA =
  "Manter preserva o plano. Para mudar foco, estratégias, nível, especialista ou responsável, escolha Ajustar plano.";
export const FINALIDADE_OBRIGATORIA = "Escolha a finalidade da orientação.";

interface LinhaVersao {
  id: string;
  versao: number;
  ativo: boolean;
  decisao: string;
  nivel: number | null;
  especialista: string | null;
  foco: string;
  estrategias: string[];
  responsavel: string;
  revisao: string | null;
  pedido_id: string | null;
  origem: "coordenacao" | "direcao";
  situacao_antes: string;
  situacao_depois: string;
  desde: string;
  autor: string;
  registrado_em: string;
  barreira: string | null;
  sintese: string | null;
  decisao_conjunta: string | null;
  comunicacao_familia: string | null;
}

async function versoes(db: Executor, jornadaId: string): Promise<LinhaVersao[]> {
  return (
    await db.query<LinhaVersao>(
      `SELECT v.id, v.versao, v.ativo, v.decisao, v.nivel, v.especialista, v.foco, v.estrategias,
              v.responsavel, v.revisao::text AS revisao, v.pedido_id, v.origem, v.situacao_antes,
              v.situacao_depois, v.desde::text AS desde, p.nome_exibicao AS autor,
              to_char(v.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS registrado_em,
              r.barreira, r.sintese, r.decisao_conjunta, r.comunicacao_familia
         FROM singular_versao v
         JOIN profissional p ON p.id = v.autor_id
         LEFT JOIN singular_versao_restrita r ON r.versao_id = v.id
        WHERE v.jornada_id = $1
        ORDER BY v.versao DESC`,
      [jornadaId],
    )
  ).rows;
}

/** Mesma regra de `domain/singular.ts` (`singularStatus`). */
function situacao(vs: LinhaVersao[], dataRef: string): string {
  const v = vs[0];
  if (!v) return "Sem acompanhamento";
  if (!v.ativo) return "Encerrado";
  if (v.revisao && v.revisao < dataRef) return "Revisão pendente";
  return vs.slice(1).some((x) => !x.ativo) ? "Reaberto · em acompanhamento" : "Em acompanhamento";
}

/** Acompanhamento Singular ativo da Jornada (para a natureza da P-04, CT-09). */
export async function singularAtivo(
  db: Executor,
  jornadaId: string,
): Promise<{ nivel: number } | null> {
  const v = (
    await db.query<{ ativo: boolean; nivel: number | null }>(
      `SELECT ativo, nivel FROM singular_versao WHERE jornada_id = $1 ORDER BY versao DESC LIMIT 1`,
      [jornadaId],
    )
  ).rows[0];
  return v?.ativo && v.nivel ? { nivel: v.nivel } : null;
}

// ---------------------------------------------------------------------------
// Leituras
// ---------------------------------------------------------------------------

export interface PlanoCompartilhado {
  ativo: boolean;
  foco: string;
  nivel: string;
  especialista: string;
  estrategias: string[];
  responsavel: string;
  revisao: string | null;
}

export interface VersaoSingular extends PlanoCompartilhado {
  versao: number;
  decisao: string;
  origem: "coordenacao" | "direcao";
  situacaoAntes: string;
  situacaoDepois: string;
  autorNome: string;
  registradoEm: string;
  pedidoId: string | null;
  /** Restritos à Coordenação e à Direção (C1). */
  barreira: string | null;
  sintese: string | null;
  decisaoConjunta: string | null;
  comunicacaoFamilia: string | null;
}

export interface AcompanhamentoSingular {
  jornadaId: string;
  pessoaNome?: string;
  descricao?: string;
  nucleoNome?: string;
  etapa?: string | null;
  titularNome?: string | null;
  situacao: string;
  desde: string | null;
  /** 0 sem acompanhamento: enviar como `versaoEsperada`. */
  versaoAtual: number;
  /** Decisões possíveis agora. */
  decisoes: DecisaoSingular[];
  /** Pedido vinculado aberto e o tamanho do histórico (concorrência, B2.1). */
  pedidoVinculado: { id: string; situacao: string; historicoEsperado: number } | null;
  historico: VersaoSingular[];
  conselhos?: Awaited<ReturnType<typeof conselhosDaJornada>>;
  aulasSingulares?: {
    id: string;
    data: string;
    autorNome: string;
    presenca: string;
    nivelSuporte: string | null;
  }[];
  nivel3?: {
    ativo: boolean;
    nivelEm: string;
    titularAtual: string;
    troca: { anterior: string; novo: string; inicio: string } | null;
    programada: { novo: string; inicio: string } | null;
    registrosNovoTitular: number;
  } | null;
}

const compartilhado = (v: LinhaVersao): PlanoCompartilhado => ({
  ativo: v.ativo,
  foco: v.foco,
  nivel: rotuloNivel(v.nivel),
  especialista: v.especialista ?? "",
  estrategias: v.estrategias,
  responsavel: v.responsavel,
  revisao: v.revisao,
});

const decisoesPossiveis = (v: LinhaVersao | undefined): DecisaoSingular[] =>
  !v
    ? ["Ativar acompanhamento"]
    : v.ativo
      ? ["Manter acompanhamento", "Ajustar plano", "Encerrar acompanhamento"]
      : ["Reabrir acompanhamento"];

async function pedidoAberto(db: Executor, v: LinhaVersao | undefined) {
  if (!v?.pedido_id) return null;
  const c = await carregarPedido(db, v.pedido_id);
  if (!c || ["Concluído", "Cancelado"].includes(c.pedido.state)) return null;
  return c;
}

async function jornadaNaGestao(db: Executor, sessao: SessaoPortal, jornadaId: string) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao") && !temCompetencia(sessao, "coordenacao"))
    throw erro("E-PERM", NEGADO);
  await autorizarLeituraCategoria(db, sessao, { categoria: "C1", jornadaId });
}

export async function lerSingular(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<AcompanhamentoSingular> {
  await jornadaNaGestao(db, sessao, jornadaId);
  const dataRef = await hoje(db);
  const meta = (
    await db.query<{
      pessoaNome: string;
      descricao: string;
      nucleoNome: string;
      etapa: string | null;
      titularNome: string | null;
    }>(
      `SELECT pe.nome AS "pessoaNome", j.descricao, n.nome AS "nucleoNome", j.etapa,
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
  ).rows[0];
  const vs = await versoes(db, jornadaId);
  const aberto = await pedidoAberto(db, vs[0]);
  const conselhos = await conselhosDaJornada(db, sessao, jornadaId);
  const aulasRaw = (
    await db.query<{
      id: string;
      data: string;
      autorNome: string;
      presenca: string;
      nivelSuporte: number | null;
    }>(
      `SELECT ra.id, rav.data_referencia::text AS data, pr.nome_exibicao AS "autorNome",
              rap.presenca, rap.nivel_suporte AS "nivelSuporte"
         FROM registro_aula ra
         JOIN registro_aula_versao rav
           ON rav.registro_id = ra.id AND rav.versao = ra.versao
         JOIN registro_aula_participacao rap ON rap.versao_id = rav.id
         JOIN profissional pr ON pr.id = ra.autor_id
        WHERE rap.jornada_id = $1 AND rap.natureza = 'atendimento_singular'
        ORDER BY rav.data_referencia DESC, rav.registrado_em DESC`,
      [jornadaId],
    )
  ).rows;
  const aulasSingulares = aulasRaw.map((r) => ({
    id: r.id,
    data: r.data,
    autorNome: r.autorNome,
    presenca:
      r.presenca === "presente"
        ? "Presente"
        : r.presenca === "ausente"
          ? "Ausente"
          : r.presenca,
    nivelSuporte: r.nivelSuporte ? rotuloNivel(r.nivelSuporte) : null,
  }));
  let nivel3: AcompanhamentoSingular["nivel3"] = null;
  const vigente = vs[0];
  if (vigente && vigente.nivel === 3) {
    const periodos = (
      await db.query<{
        nome: string;
        inicio: string;
        registradoEm: string;
      }>(
        `SELECT pr.nome_exibicao AS nome, pt.inicio::text AS inicio, pt.registrado_em::text AS "registradoEm"
           FROM periodo_titularidade pt
           JOIN profissional pr ON pr.id = pt.profissional_id
          WHERE pt.jornada_id = $1 AND pt.tipo = 'titular'
          ORDER BY pt.inicio ASC, pt.registrado_em ASC`,
        [jornadaId],
      )
    ).rows;
    const nivelEm = vigente.registrado_em;
    const trocaIdx = periodos.findIndex(
      (pt, i) => i > 0 && pt.registradoEm >= nivelEm,
    );
    let troca: { anterior: string; novo: string; inicio: string } | null = null;
    let programada: { novo: string; inicio: string } | null = null;
    if (trocaIdx > 0) {
      const pt = periodos[trocaIdx];
      const anterior = periodos[trocaIdx - 1].nome;
      if (pt.inicio <= dataRef) {
        troca = { anterior, novo: pt.nome, inicio: pt.inicio };
      } else {
        programada = { novo: pt.nome, inicio: pt.inicio };
      }
    }
    const registrosNovoTitular = troca
      ? aulasSingulares.filter(
          (a) => a.autorNome === troca.novo && a.data >= troca.inicio,
        ).length
      : 0;
    nivel3 = {
      ativo: vigente.ativo,
      nivelEm,
      titularAtual: meta?.titularNome || "Não atribuído",
      troca,
      programada,
      registrosNovoTitular,
    };
  }
  return {
    jornadaId,
    pessoaNome: meta?.pessoaNome,
    descricao: meta?.descricao,
    nucleoNome: meta?.nucleoNome,
    etapa: meta?.etapa,
    titularNome: meta?.titularNome,
    situacao: situacao(vs, dataRef),
    desde: vs[0]?.desde ?? null,
    versaoAtual: vs[0]?.versao ?? 0,
    decisoes: decisoesPossiveis(vs[0]),
    pedidoVinculado: aberto
      ? { id: aberto.pedido.id, situacao: aberto.pedido.state, historicoEsperado: aberto.pedido.log.length }
      : null,
    historico: vs.map((v) => ({
      ...compartilhado(v),
      versao: v.versao,
      decisao: v.decisao,
      origem: v.origem,
      situacaoAntes: v.situacao_antes,
      situacaoDepois: v.situacao_depois,
      autorNome: v.autor,
      registradoEm: v.registrado_em,
      pedidoId: v.pedido_id,
      barreira: v.barreira,
      sintese: v.sintese,
      decisaoConjunta: v.decisao_conjunta,
      comunicacaoFamilia: v.comunicacao_familia,
    })),
    conselhos,
    aulasSingulares,
    nivel3,
  };
}

export interface ItemSingular {
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  descricao: string;
  situacao: string;
  nivel: string;
  responsavel: string;
  revisao: string | null;
  versao: number;
}

/** C-11 · lista dos acompanhamentos nos núcleos da gestão (sem campos C1). */
export async function listarSingular(db: pg.Pool, sessao: SessaoPortal): Promise<ItemSingular[]> {
  const nucleos = await nucleosDaGestao(db, sessao);
  const r = await db.query<{
    jornadaId: string;
    pessoaNome: string;
    nucleoId: string;
    descricao: string;
    ativo: boolean;
    nivel: number | null;
    responsavel: string;
    revisao: string | null;
    versao: number;
    reaberto: boolean;
  }>(
    `SELECT j.id AS "jornadaId", pe.nome AS "pessoaNome", j.nucleo_id AS "nucleoId", j.descricao,
            v.ativo, v.nivel, v.responsavel, v.revisao::text AS revisao, v.versao,
            EXISTS (SELECT 1 FROM singular_versao x WHERE x.jornada_id = j.id AND x.versao < v.versao AND NOT x.ativo) AS reaberto
       FROM jornada j
       JOIN pessoa pe ON pe.id = j.pessoa_id
       JOIN LATERAL (SELECT * FROM singular_versao WHERE jornada_id = j.id ORDER BY versao DESC LIMIT 1) v ON true
      WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
      ORDER BY pe.nome, j.id`,
    [nucleos],
  );
  const dataRef = await hoje(db);
  return r.rows.map(({ ativo, nivel, reaberto, ...x }) => ({
    ...x,
    nivel: rotuloNivel(nivel),
    situacao: !ativo
      ? "Encerrado"
      : x.revisao && x.revisao < dataRef
        ? "Revisão pendente"
        : reaberto
          ? "Reaberto · em acompanhamento"
          : "Em acompanhamento",
  }));
}

/** P-03 · o professor vê só o plano compartilhado vigente. */
export async function lerSingularCompartilhado(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<(PlanoCompartilhado & { situacao: string }) | null> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const vs = await versoes(db, jornadaId);
  if (!vs[0]) return null;
  return { ...compartilhado(vs[0]), situacao: situacao(vs, await hoje(db)) };
}

// ---------------------------------------------------------------------------
// ESC-35 · Decisão
// ---------------------------------------------------------------------------

export interface PedidoDecisaoSingular {
  jornadaId: string;
  chaveOperacao: string;
  /** Versão vigente lida (0 sem acompanhamento). */
  versaoEsperada: number;
  decisao: DecisaoSingular;
  /** Campos ausentes valem como os da versão vigente (como o formulário). */
  barreira?: string;
  foco?: string;
  /** Rótulo do nível (`NIVEIS_SUPORTE`). */
  nivel?: string;
  especialista?: string;
  decisaoConjunta?: string;
  comunicacaoFamilia?: string;
  /** Uma estratégia por linha (texto) ou lista. */
  estrategias?: string | string[];
  responsavel?: string;
  /** AAAA-MM-DD */
  revisao?: string;
  /** Síntese da decisão (restrita, obrigatória). */
  sintese: string;
  /** Finalidade da orientação, quando a decisão a emite. */
  finalidade?: Purpose;
  /** Tamanho do histórico do pedido vinculado aberto, quando houver. */
  historicoPedidoEsperado?: number;
  atuacao?: string;
}

const linhas = (v: unknown): string[] =>
  (Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split("\n") : [])
    .map((x) => x.trim())
    .filter(Boolean);
const texto = (v: unknown, padrao: string) => (typeof v === "string" ? v.trim() : padrao);

function traduzir(e: unknown): never {
  if (e instanceof ErroServico) throw e;
  const m = (e as Error).message;
  throw erro(m === STALE_LOG ? "E-VER" : "E-VAL", m);
}

export async function registrarDecisaoSingular(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoDecisaoSingular,
  ambiente: Readonly<Record<string, string | undefined>> = process.env as Record<string, string | undefined>,
): Promise<{ versao: number; situacao: string; orientacaoEmitida: boolean; pedidoId: string | null; repetida: boolean }> {
  if (!DECISOES_SINGULAR.includes(p?.decisao)) throw erro("E-VAL", "Escolha a decisão.");
  if (!Number.isInteger(p.versaoEsperada) || p.versaoEsperada < 0)
    throw erro("E-VAL", "Versão esperada inválida.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "singular.esc-35", ator, async () => {
      const j = (
        await tx.query<{ nucleo_id: string }>(`SELECT nucleo_id FROM jornada WHERE id = $1 FOR UPDATE`, [
          p.jornadaId,
        ])
      ).rows[0];
      if (!j) throw erro("E-PERM", NEGADO);
      const origem = await atuacaoNoNucleo(tx, sessao, j.nucleo_id, p.atuacao);
      const vs = await versoes(tx, p.jornadaId);
      const old = vs[0];
      if ((old?.versao ?? 0) !== p.versaoEsperada)
        throw erro("E-VER", "O acompanhamento mudou depois da leitura. Reabra antes de registrar.");
      if (!decisoesPossiveis(old).includes(p.decisao))
        throw erro("E-VAL", "A decisão não corresponde à situação do acompanhamento.");

      const ativo = p.decisao !== "Encerrar acompanhamento";
      const v = {
        foco: texto(p.foco, old?.foco ?? ""),
        estrategias: p.estrategias === undefined ? (old?.estrategias ?? []) : linhas(p.estrategias),
        nivel: texto(p.nivel, rotuloNivel(old?.nivel ?? null)),
        especialista: texto(p.especialista, old?.especialista ?? ""),
        responsavel: texto(p.responsavel, old?.responsavel || "Coordenação Pedagógica"),
        revisao: texto(p.revisao, old?.revisao ?? ""),
        barreira: texto(p.barreira, ""),
        decisaoConjunta: texto(p.decisaoConjunta, ""),
        comunicacaoFamilia: texto(p.comunicacaoFamilia, ""),
      };
      const sintese = textoObrigatorio(p.sintese, "Registre a síntese da decisão.");
      if (
        p.decisao === "Manter acompanhamento" &&
        old &&
        (v.foco !== old.foco ||
          v.estrategias.join("\n") !== old.estrategias.join("\n") ||
          v.nivel !== rotuloNivel(old.nivel) ||
          v.especialista !== (old.especialista ?? "") ||
          v.responsavel !== old.responsavel)
      )
        throw erro("E-VAL", MANTER_PRESERVA);
      const nivel = numeroNivel(v.nivel);
      if (ativo && (!nivel || !v.especialista))
        throw erro("E-VAL", "Informe o nível de suporte e o professor especialista.");
      if (ativo && (!old?.ativo || old.nivel !== nivel) && (!v.decisaoConjunta || !v.comunicacaoFamilia))
        throw erro(
          "E-VAL",
          "Registre a decisão conjunta e a comunicação à família para ativar ou mudar o nível de suporte.",
        );
      if (ativo && (!v.foco || !v.estrategias.length || !v.responsavel || !v.revisao))
        throw erro("E-VAL", "Informe plano, responsável e revisão.");
      if (ativo && v.revisao && !/^\d{4}-\d{2}-\d{2}$/.test(v.revisao))
        throw erro("E-VAL", "Data de revisão inválida.");
      if (ativo && nivel === 3 && !ambiente.LARMONIA_HOMOLOGACAO_NIVEL3?.trim())
        throw erro("E-VAL", NIVEL3_PENDENTE);

      // DN-03: a orientação só quando há emissão.
      const anterior: SingularPlanLike | null = old
        ? {
            active: old.ativo,
            focus: old.foco,
            plan: old.estrategias,
            level: rotuloNivel(old.nivel),
            specialist: old.especialista ?? "",
          }
        : null;
      const valores = {
        action: ACAO[p.decisao],
        focus: v.foco,
        plan: v.estrategias.join("\n"),
        level: v.nivel,
        specialist: v.especialista,
      };
      const emissao = singularEmission(anterior, valores);
      let pedidoId = old?.pedido_id ?? null;
      if (emissao.emit) {
        if (p.finalidade !== "reply" && p.finalidade !== "info") throw erro("E-VAL", FINALIDADE_OBRIGATORIA);
        pedidoId = await emitirOrientacao(tx, {
          jornadaId: p.jornadaId,
          aberto: await pedidoAberto(tx, old),
          historicoEsperado: p.historicoPedidoEsperado,
          texto: singularOrientationText(anterior, valores, emissao),
          foco: v.foco,
          revisao: v.revisao,
          responsavel: v.responsavel,
          origem,
          finalidade: p.finalidade,
          ator,
        });
      }

      const versao = (old?.versao ?? 0) + 1;
      const versaoId = (
        await tx.query<{ id: string }>(
          `INSERT INTO singular_versao (jornada_id, versao, ativo, decisao, nivel, especialista, foco,
             estrategias, responsavel, revisao, pedido_id, origem, situacao_antes, situacao_depois, desde, autor_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11, $12, $13, $14,
             COALESCE($15::date, larmonia_hoje()), $16) RETURNING id`,
          [
            p.jornadaId,
            versao,
            ativo,
            p.decisao,
            nivel || old?.nivel || null,
            v.especialista || null,
            v.foco,
            v.estrategias,
            v.responsavel,
            v.revisao || null,
            pedidoId,
            origem,
            old ? (old.ativo ? "Em acompanhamento" : "Encerrado") : "Sem acompanhamento",
            ativo ? "Em acompanhamento" : "Encerrado",
            old?.desde ?? null,
            ator,
          ],
        )
      ).rows[0].id;
      // Restritos: barreira, decisão conjunta e comunicação seguem da versão anterior quando vazios.
      await tx.query(
        `INSERT INTO singular_versao_restrita (versao_id, barreira, sintese, decisao_conjunta, comunicacao_familia)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          versaoId,
          v.barreira || old?.barreira || null,
          sintese,
          v.decisaoConjunta || old?.decisao_conjunta || null,
          v.comunicacaoFamilia || old?.comunicacao_familia || null,
        ],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'singular.esc-35', 'singular_versao', $2, $3, $4, 'C1', $5)`,
        [
          ator,
          p.jornadaId,
          old?.versao ?? null,
          versao,
          JSON.stringify({
            decisao: p.decisao,
            origem,
            nivel: ativo ? nivel : null,
            orientacao: emissao.emit,
            ...(pedidoId ? { pedido: pedidoId } : {}),
          }),
        ],
      );
      return {
        versao,
        situacao: ativo ? "Em acompanhamento" : "Encerrado",
        orientacaoEmitida: emissao.emit,
        pedidoId,
      };
    }),
  );
}

/**
 * Orientação no pedido vinculado "Acompanhamento Singular" (B2.1, ponto
 * único `orientSingular`). Sem pedido aberto, a Coordenação abre um novo
 * (origem "singular"), na Jornada, visível ao professor na P-06.
 */
async function emitirOrientacao(
  tx: Executor,
  a: {
    jornadaId: string;
    aberto: Awaited<ReturnType<typeof pedidoAberto>>;
    historicoEsperado?: number;
    texto: string;
    foco: string;
    revisao: string;
    responsavel: string;
    origem: "coordenacao" | "direcao";
    finalidade: Purpose;
    ator: string;
  },
): Promise<string> {
  const antes = a.aberto?.pedido.log.length ?? 0;
  if (a.aberto && a.historicoEsperado !== antes) throw erro("E-VER", STALE_LOG);
  let depois: Support;
  try {
    const r = orientSingular(
      estadoDominio(a.aberto ? [a.aberto.pedido] : []),
      a.jornadaId,
      {
        supportId: a.aberto?.pedido.id,
        focus: a.foco,
        plan: a.texto,
        review: a.revisao,
        owner: a.responsavel,
        at: "agora",
        author: "",
        origin: a.origem,
        newId: "novo",
        purpose: a.finalidade,
      },
      antes,
    );
    depois = r.state.supports.find((s) => s.id === r.supportId)!;
  } catch (e) {
    traduzir(e);
  }
  if (a.aberto) {
    await gravarEntradasNovas(tx, a.aberto.pedido.id, antes, depois, a.ator);
    await gravarConducao(tx, a.aberto.linha, depois);
    return a.aberto.pedido.id;
  }
  const id = (
    await tx.query<{ id: string }>(
      `INSERT INTO pedido_apoio (jornada_id, assunto, contexto, estrategias, prioridade_professor, situacao,
         proximo_ator, responsavel, prazo, criado_por, origem)
       VALUES ($1, 'Acompanhamento Singular', $2, '{}', 'Preciso de orientação', $3, $4, $5, $6::date, $7, 'singular')
       RETURNING id`,
      [a.jornadaId, depois.context, depois.state, depois.nextActor, depois.responsible ?? null, depois.deadline || null, a.ator],
    )
  ).rows[0].id;
  await gravarEntradasNovas(tx, id, 0, depois, a.ator);
  return id;
}
