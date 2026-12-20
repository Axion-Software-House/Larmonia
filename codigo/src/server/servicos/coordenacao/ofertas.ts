/**
 * C-13 · Ofertas de Encontro e Sessão Musical (EN-28; CT-02, CT-04, CT-05,
 * CT-16, CT-17; D2, D6, D-PD-26, P-R2, P-R3).
 *
 * Operações:
 * - ESC-31 · propor: qualquer coordenador com atribuição vigente, inclusive
 *   com núcleos fora da sua atribuição (P-R2), ou a Direção. Nasce
 *   "Proposta"; nenhum campo financeiro;
 * - ESC-75 · resposta do núcleo (CT-16): coordenador com o núcleo vigente,
 *   uma resposta por núcleo, com autoria. Dois ao mesmo tempo: vale a
 *   primeira, e o segundo recebe o resultado existente;
 * - publicar e atualizar a publicação (CT-02): só para os núcleos que
 *   confirmaram; confirmação tardia só entra por nova publicação registrada;
 * - ESC-32 · alterar situação, vagas, datas, horário e grupo, com síntese;
 * - CT-04 · respostas dos professores por data, com o professor
 *   identificado;
 * - ESC-63 · confirmar participação (CT-05) e ESC-76 · decidir sobre a
 *   sinalização (CT-17): Coordenação de núcleo participante ou Direção.
 *
 * "Coordenação competente pela oferta" (CT-02, item 8): o proponente e os
 * coordenadores dos núcleos convidados, com atribuição vigente; e a Direção.
 * Quem pode ver a proposta: os mesmos (CT-02, item 7).
 *
 * Com as indicações de alunos (ESC-30) e a presença (ESC-33): as vagas não
 * ficam abaixo das confirmações; "Realizada" exige a presença de todos os
 * confirmados; cancelar a oferta cancela as participações dos alunos, com a
 * síntese como devolutiva e o registro no histórico de cada indicação.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { comChaveOperacao, hoje } from "../professor/comum.ts";
import { escolherAtuacao, NEGADO, textoObrigatorio, type Atuacao } from "./comum.ts";

export const TIPOS_OFERTA = ["Encontro Musical", "Sessão Musical"] as const;
export const CONDICOES = ["Incluída", "Inscrição específica", "Exceção autorizada"] as const;
export const SITUACOES_OFERTA = ["Aberta", "Inscrições encerradas", "Realizada", "Cancelada"] as const;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

// ---------------------------------------------------------------------------
// Leitura comum
// ---------------------------------------------------------------------------

export interface DataOferta {
  id: string;
  data: string;
  hora: string;
}
export interface NucleoOferta {
  nucleoId: string;
  nucleoNome: string;
  resposta: "Pendente" | "Confirmado" | "Recusou";
  respondidoPor: string | null;
  respondidoEm: string | null;
  publicado: boolean;
}
export interface OfertaResumo {
  id: string;
  tipo: string;
  titulo: string;
  objetivo: string;
  publico: string;
  condicao: string;
  detalheCondicao: string;
  vagas: number;
  grupo: string;
  situacao: string;
  /** Situação institucional (CT-02, item 6). */
  fase: string;
  versao: number;
  criadaPor: string;
  criadaPorNome: string;
  publicadaEm: string | null;
  datas: DataOferta[];
  nucleos: NucleoOferta[];
  confirmados: number;
  pendenciasDocentes: number;
}

const ISO = (c: string) => `to_char(${c} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export async function carregarOferta(db: Executor, id: string, bloquear = false): Promise<OfertaResumo | null> {
  const o = (
    await db.query<Omit<OfertaResumo, "fase" | "datas" | "nucleos" | "confirmados" | "pendenciasDocentes">>(
      `SELECT o.id, o.tipo, o.titulo, o.objetivo, o.publico, o.condicao, o.detalhe_condicao AS "detalheCondicao",
              o.vagas, o.grupo, o.situacao, o.versao, o.criada_por AS "criadaPor", p.nome_exibicao AS "criadaPorNome",
              ${ISO("o.publicada_em")} AS "publicadaEm"
         FROM oferta o JOIN profissional p ON p.id = o.criada_por
        WHERE o.id = $1 ${bloquear ? "FOR UPDATE OF o" : ""}`,
      [id],
    )
  ).rows[0];
  if (!o) return null;
  const datas = (
    await db.query<DataOferta>(
      `SELECT id, data::text AS data, to_char(hora, 'HH24:MI') AS hora FROM oferta_data
        WHERE oferta_id = $1 ORDER BY data, hora`,
      [id],
    )
  ).rows;
  const nucleos = (
    await db.query<NucleoOferta>(
      `SELECT n.nucleo_id AS "nucleoId", nf.nome AS "nucleoNome", n.resposta, p.nome_exibicao AS "respondidoPor",
              ${ISO("n.respondido_em")} AS "respondidoEm", n.publicado
         FROM oferta_nucleo n JOIN nucleo_formacao nf ON nf.id = n.nucleo_id
         LEFT JOIN profissional p ON p.id = n.respondido_por
        WHERE n.oferta_id = $1 ORDER BY nf.ordem`,
      [id],
    )
  ).rows;
  const counts = (
    await db.query<{ confirmados: number; pendencias: number }>(
      `SELECT
         (SELECT count(*)::int FROM indicacao_experiencia i WHERE i.oferta_id = $1 AND i.participacao = 'Confirmada') AS confirmados,
         (SELECT count(*)::int FROM participacao_docente pd JOIN oferta_data d ON d.id = pd.oferta_data_id
           WHERE d.oferta_id = $1 AND (pd.confirmacao IS NULL OR pd.sinal_resposta = 'Pendente')) AS pendencias`,
      [id],
    )
  ).rows[0];
  return {
    ...o,
    fase: fase(o.situacao, nucleos),
    datas,
    nucleos,
    confirmados: counts?.confirmados ?? 0,
    pendenciasDocentes: counts?.pendencias ?? 0,
  };
}

/** Mesma regra de `domain/encounter-flow.ts` (`offerPhase`). */
function fase(situacao: string, nucleos: NucleoOferta[]) {
  if (situacao !== "Proposta") return situacao === "Aberta" ? "Publicada" : situacao;
  return nucleos.every((n) => n.resposta === "Pendente") ? "Proposta" : "Aguardando confirmação dos núcleos";
}

/** Proponente ou coordenador de núcleo convidado, com atribuição vigente. */
async function coordenacaoCompetente(db: Executor, sessao: SessaoPortal, o: OfertaResumo) {
  if (!temCompetencia(sessao, "coordenacao")) return false;
  const meus = await nucleosVigentes(db, sessao.profissionalId);
  if (!meus.length) return false;
  return o.criadaPor === sessao.profissionalId || o.nucleos.some((n) => meus.includes(n.nucleoId));
}

async function ofertaNaGestao(db: Executor, sessao: SessaoPortal, id: string, bloquear = false) {
  garantirSessaoApta(sessao);
  const o = await carregarOferta(db, id, bloquear);
  if (!o) throw erro("E-PERM", NEGADO);
  const coordenacao = await coordenacaoCompetente(db, sessao, o);
  if (!coordenacao && !temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  return { o, coordenacao };
}

async function registrarHistorico(
  tx: Executor,
  h: {
    ofertaId: string;
    versao: number;
    acao: string;
    nucleoId?: string;
    detalhe?: Record<string, unknown>;
    texto?: string | null;
    origem: Atuacao;
    autorId: string;
  },
) {
  await tx.query(
    `INSERT INTO oferta_historico (oferta_id, versao, acao, nucleo_id, detalhe, texto, origem, autor_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [h.ofertaId, h.versao, h.acao, h.nucleoId ?? null, JSON.stringify(h.detalhe ?? {}), h.texto ?? null, h.origem, h.autorId],
  );
}

async function novaVersao(tx: Executor, o: OfertaResumo, campos: Record<string, unknown> = {}) {
  const sets = Object.keys(campos).map((k, i) => `${k} = $${i + 2}`);
  await tx.query(
    `UPDATE oferta SET ${[...sets, "versao = versao + 1", "atualizada_em = now()"].join(", ")} WHERE id = $1`,
    [o.id, ...Object.values(campos)],
  );
  return o.versao + 1;
}

const auditar = (tx: Executor, ator: string, operacao: string, o: OfertaResumo, depois: number, ref: object) =>
  tx.query(`SELECT registrar_auditoria($1, $2, 'oferta', $3, $4, $5, 'B', $6)`, [
    ator,
    operacao,
    o.id,
    o.versao,
    depois,
    JSON.stringify(ref),
  ]);

// ---------------------------------------------------------------------------
// Leituras (C-13)
// ---------------------------------------------------------------------------

/** Ofertas que a sessão acompanha: Direção, todas; Coordenação, as competentes. */
export async function listarOfertas(db: pg.Pool, sessao: SessaoPortal): Promise<OfertaResumo[]> {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  if (!direcao && !temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
  const meus = direcao ? [] : await nucleosVigentes(db, sessao.profissionalId);
  if (!direcao && !meus.length) return [];
  const ids = (
    await db.query<{ id: string }>(
      `SELECT o.id FROM oferta o
        WHERE $1 OR o.criada_por = $2
           OR EXISTS (SELECT 1 FROM oferta_nucleo n WHERE n.oferta_id = o.id AND n.nucleo_id = ANY($3))
        ORDER BY (SELECT min(data) FROM oferta_data d WHERE d.oferta_id = o.id) DESC NULLS LAST, o.id`,
      [direcao, sessao.profissionalId, meus],
    )
  ).rows;
  const out: OfertaResumo[] = [];
  for (const { id } of ids) out.push((await carregarOferta(db, id))!);
  return out;
}

export interface ParticipacaoNaData {
  id: string;
  ofertaDataId: string;
  profissionalId: string;
  professorNome: string;
  resposta: string;
  confirmacao: string | null;
  confirmadaPor: string | null;
  sinal: string | null;
  sinalEm: string | null;
  confirmadaEm: string | null;
  situacao: string;
  versao: number;
  historico: {
    versao: number;
    acao: string;
    resposta: string | null;
    decisao: string | null;
    justificativa: string | null;
    autorNome: string;
    registradoEm: string;
  }[];
}

export interface OfertaDetalhe extends OfertaResumo {
  historico: {
    versao: number;
    acao: string;
    nucleoId: string | null;
    detalhe: Record<string, unknown>;
    texto: string | null;
    origem: Atuacao;
    autorNome: string;
    registradoEm: string;
  }[];
  /** CT-04 · respostas dos professores por data, com o professor identificado. */
  participacoes: ParticipacaoNaData[];
}

/** Situação da participação (mesma regra de `staffStatus`). */
export function situacaoParticipacao(p: { resposta?: string; confirmacao?: string | null; sinal?: string | null } | null) {
  if (p?.sinal) return "Mudança sinalizada, aguardando decisão da Coordenação";
  if (p?.confirmacao === "Confirmada") return "Participação confirmada";
  if (p?.confirmacao === "Alterada") return "Participação alterada";
  if (p?.confirmacao === "Cancelada") return "Confirmação cancelada";
  if (p?.resposta) return "Disponibilidade informada: " + p.resposta;
  return "Aguardando sua resposta";
}

export async function lerOferta(db: pg.Pool, sessao: SessaoPortal, id: string): Promise<OfertaDetalhe> {
  const { o } = await ofertaNaGestao(db, sessao, id);
  const historico = (
    await db.query<OfertaDetalhe["historico"][number]>(
      `SELECT h.versao, h.acao, h.nucleo_id AS "nucleoId", h.detalhe, h.texto, h.origem,
              p.nome_exibicao AS "autorNome", ${ISO("h.registrado_em")} AS "registradoEm"
         FROM oferta_historico h JOIN profissional p ON p.id = h.autor_id
        WHERE h.oferta_id = $1 ORDER BY h.registrado_em, h.id`,
      [id],
    )
  ).rows;
  const participacoes = (
    await db.query<Omit<ParticipacaoNaData, "situacao" | "historico">>(
      `SELECT pd.id, pd.oferta_data_id AS "ofertaDataId", pd.profissional_id AS "profissionalId",
              p.nome_exibicao AS "professorNome", pd.resposta, pd.confirmacao, c.nome_exibicao AS "confirmadaPor",
              pd.sinal_resposta AS sinal, ${ISO("pd.sinal_em")} AS "sinalEm",
              ${ISO("pd.confirmada_em")} AS "confirmadaEm", pd.versao
         FROM participacao_docente pd
         JOIN oferta_data d ON d.id = pd.oferta_data_id
         JOIN profissional p ON p.id = pd.profissional_id
         LEFT JOIN profissional c ON c.id = pd.confirmada_por
        WHERE d.oferta_id = $1
        ORDER BY d.data, d.hora, p.nome_exibicao`,
      [id],
    )
  ).rows;
  const partIds = participacoes.map((x) => x.id);
  const histMap = new Map<string, ParticipacaoNaData["historico"]>();
  if (partIds.length) {
    const hs = (
      await db.query<ParticipacaoNaData["historico"][number] & { participacaoId: string }>(
        `SELECT h.participacao_id AS "participacaoId", h.versao, h.acao, h.resposta, h.decisao, h.justificativa,
                p.nome_exibicao AS "autorNome", ${ISO("h.registrado_em")} AS "registradoEm"
           FROM participacao_docente_historico h JOIN profissional p ON p.id = h.autor_id
          WHERE h.participacao_id = ANY($1::uuid[])
          ORDER BY h.versao, h.registrado_em`,
        [partIds],
      )
    ).rows;
    for (const { participacaoId, ...item } of hs) {
      histMap.set(participacaoId, [...(histMap.get(participacaoId) ?? []), item]);
    }
  }
  return {
    ...o,
    historico,
    participacoes: participacoes.map((x) => ({
      ...x,
      situacao: situacaoParticipacao(x),
      historico: histMap.get(x.id) ?? [],
    })),
  };
}

// ---------------------------------------------------------------------------
// Tipos de oferta (BC-C-02): só a Direção cadastra; a Coordenação usa os ativos.
// ---------------------------------------------------------------------------

export interface TipoOferta {
  id: string;
  nome: string;
  finalidade: string;
  situacao: string;
}

/** Tipos que a sessão pode usar: a Direção vê todos; a Coordenação, os ativos. */
export async function listarTiposOferta(db: pg.Pool, sessao: SessaoPortal): Promise<TipoOferta[]> {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  if (!direcao && !temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
  return (
    await db.query<TipoOferta>(
      `SELECT id, nome, finalidade, situacao FROM tipo_oferta
        WHERE $1 OR situacao = 'ativa' ORDER BY criado_em, nome`,
      [direcao],
    )
  ).rows;
}

export async function criarTipoOferta(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { nome: string; finalidade: string },
): Promise<{ tipoId: string }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const nome = textoObrigatorio(p?.nome, "Informe o nome do tipo de oferta.");
  const finalidade = textoObrigatorio(p?.finalidade, "Informe a finalidade do tipo de oferta.");
  return transacao(db, async (tx) => {
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext('tipo_oferta'))`);
    const igual = await tx.query(`SELECT 1 FROM tipo_oferta WHERE lower(btrim(nome)) = lower($1)`, [nome]);
    if (igual.rowCount) throw erro("E-VAL", "Já existe um tipo de oferta com esse nome.");
    const id = (
      await tx.query<{ id: string }>(
        `INSERT INTO tipo_oferta (nome, finalidade, criado_por) VALUES ($1, $2, $3) RETURNING id`,
        [nome, finalidade, sessao.profissionalId],
      )
    ).rows[0].id;
    await tx.query(`SELECT registrar_auditoria($1, 'oferta.tipo-criar', 'tipo_oferta', $2, NULL, 1, 'B', $3)`, [
      sessao.profissionalId,
      id,
      JSON.stringify({ nome }),
    ]);
    return { tipoId: id };
  });
}

// ESC-31 · Propor
// ---------------------------------------------------------------------------

export interface PedidoOferta {
  chaveOperacao: string;
  tipo: string;
  titulo: string;
  objetivo: string;
  publico: string;
  /** Identificadores dos núcleos convidados. */
  nucleos: string[];
  condicao: string;
  detalheCondicao: string;
  datas: { data: string; hora: string }[];
  vagas: number;
  grupo: string;
  atuacao?: string;
}

function datasValidas(v: unknown): { data: string; hora: string }[] {
  const ds = Array.isArray(v) ? v : [];
  if (!ds.length || ds.some((d) => !DATA.test(String(d?.data)) || !HORA.test(String(d?.hora))))
    throw erro("E-VAL", "Informe ao menos uma data, com horário válido.");
  const chaves = ds.map((d) => d.data + " " + d.hora);
  if (new Set(chaves).size !== chaves.length) throw erro("E-VAL", "Há data e horário repetidos.");
  return ds.map((d) => ({ data: String(d.data), hora: String(d.hora) }));
}
const vagasValidas = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw erro("E-VAL", "Informe um número inteiro positivo de vagas.");
  return n;
};

export async function proporOferta(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoOferta,
): Promise<{ ofertaId: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (typeof p?.tipo !== "string" || !p.tipo.trim()) throw erro("E-VAL", "Escolha o tipo de oferta.");
  const titulo = textoObrigatorio(p.titulo, "Informe o nome da oferta.");
  const objetivo = textoObrigatorio(p.objetivo, "Informe o objetivo.");
  const publico = textoObrigatorio(p.publico, "Informe o público e os critérios.");
  const nucleos = [...new Set((Array.isArray(p.nucleos) ? p.nucleos : []).map(String))];
  if (!nucleos.length) throw erro("E-VAL", "Escolha ao menos um núcleo participante.");
  if (!CONDICOES.includes(p.condicao as (typeof CONDICOES)[number]))
    throw erro("E-VAL", "Informe a condição de acesso: Incluída, Inscrição específica ou Exceção autorizada.");
  const detalhe = textoObrigatorio(p.detalheCondicao, "Informe o detalhe da condição.");
  const datas = datasValidas(p.datas);
  const vagas = vagasValidas(p.vagas);
  const grupo = textoObrigatorio(p.grupo, "Informe o grupo ou a turma.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "oferta.esc-31", ator, async () => {
      // P-R2: qualquer coordenador com atribuição vigente, inclusive com núcleos fora dela.
      const origem = escolherAtuacao(sessao, (await nucleosVigentes(tx, ator)).length > 0, p.atuacao);
      const tipoAtivo = await tx.query(`SELECT 1 FROM tipo_oferta WHERE nome = $1 AND situacao = 'ativa'`, [p.tipo]);
      if (!tipoAtivo.rowCount) throw erro("E-VAL", "Escolha um tipo de oferta cadastrado e ativo.");
      const existentes = (await tx.query(`SELECT id FROM nucleo_formacao WHERE id = ANY($1)`, [nucleos])).rowCount;
      if (existentes !== nucleos.length) throw erro("E-VAL", "Escolha ao menos um núcleo participante.");
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext('oferta|' || $1))`, [titulo]);
      const repetida = await tx.query(
        `SELECT 1 FROM oferta o JOIN oferta_data d ON d.oferta_id = o.id
          WHERE o.titulo = $1 AND d.data = ANY($2::date[]) LIMIT 1`,
        [titulo, datas.map((d) => d.data)],
      );
      if (repetida.rowCount)
        throw erro("E-VAL", "Já existe oferta com esse nome e data. Use um nome que identifique a turma.");
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO oferta (tipo, titulo, objetivo, publico, condicao, detalhe_condicao, vagas, grupo, origem, criada_por)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
          [p.tipo, titulo, objetivo, publico, p.condicao, detalhe, vagas, grupo, origem, ator],
        )
      ).rows[0].id;
      for (const d of datas)
        await tx.query(`INSERT INTO oferta_data (oferta_id, data, hora) VALUES ($1, $2::date, $3::time)`, [id, d.data, d.hora]);
      for (const n of nucleos) await tx.query(`INSERT INTO oferta_nucleo (oferta_id, nucleo_id) VALUES ($1, $2)`, [id, n]);
      await registrarHistorico(tx, { ofertaId: id, versao: 1, acao: "Proposta", detalhe: { nucleos }, origem, autorId: ator });
      await tx.query(`SELECT registrar_auditoria($1, 'oferta.esc-31', 'oferta', $2, NULL, 1, 'B', $3)`, [
        ator,
        id,
        JSON.stringify({ nucleos, origem }),
      ]);
      return { ofertaId: id, versao: 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-75 · Resposta do núcleo (CT-16)
// ---------------------------------------------------------------------------

export interface PedidoRespostaNucleo {
  ofertaId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  nucleoId: string;
  resposta: "Confirmado" | "Recusou";
  observacao?: string;
}

export async function responderPeloNucleo(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoRespostaNucleo,
): Promise<{ resposta: string; respondidoPor: string | null; jaRespondido: boolean; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (p?.resposta !== "Confirmado" && p?.resposta !== "Recusou")
    throw erro("E-VAL", "Escolha confirmar ou recusar pelo núcleo.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "oferta.esc-75", ator, async () => {
      const o = await carregarOferta(tx, p.ofertaId, true);
      // Só o coordenador com o núcleo vigente responde por ele (a Direção acompanha).
      if (
        !o ||
        !temCompetencia(sessao, "coordenacao") ||
        !(await nucleosVigentes(tx, ator)).includes(String(p.nucleoId))
      )
        throw erro("E-PERM", NEGADO);
      const n = o.nucleos.find((x) => x.nucleoId === p.nucleoId);
      if (!n) throw erro("E-VAL", "Este núcleo não foi convidado para a oferta.");
      if (o.situacao === "Cancelada") throw erro("E-VAL", "A oferta está cancelada.");
      // CT-16, item 12: a primeira resposta vale; quem chega depois recebe o resultado.
      if (n.resposta !== "Pendente")
        return { resposta: n.resposta, respondidoPor: n.respondidoPor, jaRespondido: true, versao: o.versao };
      if (o.versao !== p.versaoEsperada)
        throw erro("E-VER", "A oferta mudou depois da leitura. Confira a situação atual.");
      await tx.query(
        `UPDATE oferta_nucleo SET resposta = $3, respondido_por = $4, respondido_em = now(), observacao = $5
          WHERE oferta_id = $1 AND nucleo_id = $2`,
        [o.id, p.nucleoId, p.resposta, ator, typeof p.observacao === "string" ? p.observacao.trim() || null : null],
      );
      const versao = await novaVersao(tx, o);
      await registrarHistorico(tx, {
        ofertaId: o.id,
        versao,
        acao: "Resposta do núcleo",
        nucleoId: p.nucleoId,
        detalhe: { resposta: p.resposta },
        origem: "coordenacao",
        autorId: ator,
      });
      await auditar(tx, ator, "oferta.esc-75", o, versao, { nucleo: p.nucleoId, resposta: p.resposta });
      const nome = (await tx.query<{ n: string }>(`SELECT nome_exibicao AS n FROM profissional WHERE id = $1`, [ator])).rows[0].n;
      return { resposta: p.resposta, respondidoPor: nome, jaRespondido: false, versao };
    }),
  );
}

// ---------------------------------------------------------------------------
// Publicar (CT-02)
// ---------------------------------------------------------------------------

export async function publicarOferta(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { ofertaId: string; chaveOperacao: string; versaoEsperada: number; atuacao?: string },
): Promise<{ nucleosPublicados: string[]; versao: number; repetida: boolean }> {
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p?.chaveOperacao, "oferta.publicacao", ator, async () => {
      const { o, coordenacao } = await ofertaNaGestao(tx, sessao, p.ofertaId, true);
      const origem = escolherAtuacao(sessao, coordenacao, p.atuacao);
      if (o.versao !== p.versaoEsperada)
        throw erro("E-VER", "A oferta mudou depois da leitura. Confira a situação atual.");
      if (o.situacao === "Cancelada") throw erro("E-VAL", "A oferta está cancelada.");
      const confirmados = o.nucleos.filter((n) => n.resposta === "Confirmado").map((n) => n.nucleoId);
      if (!confirmados.length) throw erro("E-VAL", "Nenhum núcleo confirmou. A oferta não pode ser publicada.");
      const proposta = o.situacao === "Proposta";
      if (!proposta && o.nucleos.filter((n) => n.resposta === "Confirmado").every((n) => n.publicado))
        throw erro("E-VAL", "Todos os núcleos confirmados já estão na publicação.");
      await tx.query(`UPDATE oferta_nucleo SET publicado = true WHERE oferta_id = $1 AND resposta = 'Confirmado'`, [o.id]);
      await tx.query(
        `UPDATE oferta SET situacao = $2, publicada_em = COALESCE(publicada_em, now()), versao = versao + 1,
                atualizada_em = now() WHERE id = $1`,
        [o.id, proposta ? "Aberta" : o.situacao],
      );
      const versao = o.versao + 1;
      await registrarHistorico(tx, {
        ofertaId: o.id,
        versao,
        acao: proposta ? "Publicação" : "Atualização da publicação",
        detalhe: { nucleos: confirmados },
        origem,
        autorId: ator,
      });
      await auditar(tx, ator, "oferta.publicacao", o, versao, { nucleos: confirmados, origem });
      return { nucleosPublicados: confirmados, versao };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-32 · Alterar
// ---------------------------------------------------------------------------

export interface PedidoAlteracaoOferta {
  ofertaId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  situacao: string;
  vagas: number;
  grupo: string;
  /** Datas existentes (com `id`) a ajustar e novas (sem `id`) a incluir. */
  datas?: { id?: string; data: string; hora: string }[];
  /** Síntese ou motivo (obrigatório). */
  sintese: string;
  atuacao?: string;
}

export async function alterarOferta(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoAlteracaoOferta,
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  const sintese = textoObrigatorio(p?.sintese, "Registre a síntese ou o motivo.");
  const vagas = vagasValidas(p.vagas);
  const grupo = textoObrigatorio(p.grupo, "Informe o grupo ou a turma.");
  const ajustes = p.datas === undefined ? [] : datasValidas(p.datas).map((d, i) => ({ ...d, id: p.datas![i].id }));
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "oferta.esc-32", ator, async () => {
      const { o, coordenacao } = await ofertaNaGestao(tx, sessao, p.ofertaId, true);
      const origem = escolherAtuacao(sessao, coordenacao, p.atuacao);
      if (o.versao !== p.versaoEsperada)
        throw erro("E-VER", "A oferta mudou depois da leitura. Confira a situação atual.");
      // A proposta só vira "Aberta" pela publicação, para os núcleos confirmados.
      if (o.situacao === "Proposta" ? p.situacao !== "Proposta" : !SITUACOES_OFERTA.includes(p.situacao as never))
        throw erro(
          "E-VAL",
          o.situacao === "Proposta"
            ? "A oferta só é publicada para os núcleos que confirmaram. Publique antes de mudar a situação."
            : "Escolha a situação da oferta.",
        );
      for (const d of ajustes)
        if (d.id && !o.datas.some((x) => x.id === d.id)) throw erro("E-VAL", "Data não pertence à oferta.");
      const datasDepois = [
        ...o.datas.map((x) => ajustes.find((a) => a.id === x.id) ?? x),
        ...ajustes.filter((a) => !a.id),
      ];
      const chaves = datasDepois.map((d) => d.data + " " + d.hora);
      if (new Set(chaves).size !== chaves.length) throw erro("E-VAL", "Há data e horário repetidos.");
      const dataRef = await hoje(tx);
      const confirmados = (
        await tx.query<{ n: number; sem: number }>(
          `SELECT count(*)::int AS n, count(*) FILTER (WHERE presenca IS NULL)::int AS sem
             FROM indicacao_experiencia WHERE oferta_id = $1 AND participacao = 'Confirmada'`,
          [o.id],
        )
      ).rows[0];
      if (vagas < confirmados.n) throw erro("E-VAL", "As vagas não podem ser inferiores às confirmações.");
      if (p.situacao === "Realizada" && (datasDepois.some((d) => d.data > dataRef) || confirmados.sem > 0))
        throw erro("E-VAL", "Confira a data e registre a presença de todos antes de concluir.");
      for (const d of ajustes)
        if (d.id)
          await tx.query(`UPDATE oferta_data SET data = $2::date, hora = $3::time WHERE id = $1`, [d.id, d.data, d.hora]);
        else
          await tx.query(`INSERT INTO oferta_data (oferta_id, data, hora) VALUES ($1, $2::date, $3::time)`, [
            o.id,
            d.data,
            d.hora,
          ]);
      if (p.situacao === "Cancelada" && o.situacao !== "Cancelada") {
        // As participações dos alunos acompanham o cancelamento da oferta.
        const afetadas = (
          await tx.query<{ id: string; versao: number; participacao: string }>(
            `SELECT id, versao, participacao FROM indicacao_experiencia
              WHERE oferta_id = $1 AND participacao <> 'Cancelada' ORDER BY id FOR UPDATE`,
            [o.id],
          )
        ).rows;
        for (const i of afetadas) {
          await tx.query(
            `UPDATE indicacao_experiencia SET participacao = 'Cancelada', devolutiva = $2, versao = versao + 1,
                    atualizada_em = now() WHERE id = $1`,
            [i.id, sintese],
          );
          await tx.query(
            `INSERT INTO indicacao_historico (indicacao_id, versao, acao, alteracoes, texto, origem, autor_id)
             VALUES ($1, $2, 'Cancelamento da oferta', $3, $4, $5, $6)`,
            [i.id, i.versao + 1, [`Participação: ${i.participacao} → Cancelada`], sintese, origem, ator],
          );
        }
      }
      const versao = await novaVersao(tx, o, { situacao: p.situacao, vagas, grupo });
      await registrarHistorico(tx, {
        ofertaId: o.id,
        versao,
        acao: "Alteração da oferta",
        detalhe: { situacao: { antes: o.situacao, depois: p.situacao }, vagas: { antes: o.vagas, depois: vagas } },
        texto: sintese,
        origem,
        autorId: ator,
      });
      await auditar(tx, ator, "oferta.esc-32", o, versao, { situacao: p.situacao, origem });
      return { situacao: p.situacao, versao };
    }),
  );
}
