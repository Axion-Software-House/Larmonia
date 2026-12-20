/**
 * C-09 · Indicações de experiência pela Coordenação (EN-25; CT-01; D1,
 * D-PD-08, D-PD-26).
 *
 * - ESC-30 · decidir: Coordenação com o núcleo da Jornada ou Direção. Regras
 *   do formulário existente (`ExperienceDecisionForm`, variante C-09):
 *   - devolutiva ao professor obrigatória; justificativa interna (C1) em
 *     campo próprio, versionada, sem cópia automática e nunca mostrada ao
 *     professor;
 *   - "Aguardando vaga" exige decisão favorável, motivo e participação ainda
 *     não confirmada;
 *   - confirmar exige decisão favorável, condições conferidas e resposta
 *     aplicável da família; em Encontro ou Sessão, oferta aberta do mesmo
 *     tipo, publicada para o núcleo da Jornada, com vaga, sem o aluno já
 *     confirmado nela;
 *   - trocar a oferta desfaz a presença registrada na anterior;
 *   - cada decisão guarda as mudanças por camada, anterior → posterior.
 * - ESC-33 · presença: participante confirmado em oferta não cancelada, depois
 *   da data da oferta, com observação.
 */
import type pg from "pg";
import { autorizarLeituraCategoria, garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao, hoje, registrarEvento } from "../professor/comum.ts";
import {
  CONSULTA_INDICACAO,
  historicoIndicacao,
  situacaoIndicacao,
  type DecisaoRegistrada,
  type LinhaIndicacao,
} from "../professor/indicacoes.ts";
import { atuacaoNoNucleo, NEGADO, nucleosDaGestao, textoObrigatorio } from "./comum.ts";
import { carregarOferta } from "./ofertas.ts";

const ENCONTRO_OU_SESSAO = ["Encontro Musical", "Sessão Musical"];
export const NAO_AGORA = "Não indicada neste momento";
const DECISOES = ["Em análise", "Pedir complemento", "Favorável", "Continuar em preparação"];
const FAMILIA = ["Aguardando", "Confirmou interesse", "Não participará", "Não se aplica"];
const PARTICIPACAO = ["Não confirmada", "Confirmada", "Cancelada"];

/** Confirmações de alunos na oferta (vagas, CT-02 e ESC-32). */
export async function confirmadosNaOferta(db: Executor, ofertaId: string): Promise<number> {
  return (
    await db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM indicacao_experiencia WHERE oferta_id = $1 AND participacao = 'Confirmada'`,
      [ofertaId],
    )
  ).rows[0].n;
}

// ---------------------------------------------------------------------------
// Leitura (C-09)
// ---------------------------------------------------------------------------

export type IndicacaoGestao = LinhaIndicacao & { situacao: string };

export async function listarIndicacoes(db: pg.Pool, sessao: SessaoPortal): Promise<IndicacaoGestao[]> {
  const nucleos = await nucleosDaGestao(db, sessao);
  const r = await db.query<LinhaIndicacao>(
    `${CONSULTA_INDICACAO} WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1)) ORDER BY i.criada_em DESC, i.id`,
    [nucleos],
  );
  return r.rows.map((x) => ({ ...x, situacao: situacaoIndicacao(x) }));
}

export interface IndicacaoDetalhe extends IndicacaoGestao {
  historico: DecisaoRegistrada[];
  /** Justificativa interna (C1), da mais recente à mais antiga. */
  justificativaInterna: { versao: number; texto: string; autorNome: string; registradoEm: string }[];
}

async function lerLinha(db: Executor, id: string) {
  return (await db.query<LinhaIndicacao>(`${CONSULTA_INDICACAO} WHERE i.id = $1`, [id])).rows[0];
}

export async function lerIndicacao(db: pg.Pool, sessao: SessaoPortal, id: string): Promise<IndicacaoDetalhe> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "coordenacao") && !temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const i = await lerLinha(db, id);
  if (!i) throw erro("E-PERM", NEGADO);
  // C1: Coordenação com o núcleo; Direção com leitura registrada. Professor: E-PERM (CT-01, item 13).
  await autorizarLeituraCategoria(db, sessao, { categoria: "C1", jornadaId: i.jornadaId });
  const justificativaInterna = (
    await db.query<IndicacaoDetalhe["justificativaInterna"][number]>(
      `SELECT j.versao, j.texto, p.nome_exibicao AS "autorNome",
              to_char(j.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM indicacao_justificativa_interna j JOIN profissional p ON p.id = j.autor_id
        WHERE j.indicacao_id = $1 ORDER BY j.versao DESC`,
      [id],
    )
  ).rows;
  return { ...i, situacao: situacaoIndicacao(i), historico: await historicoIndicacao(db, id), justificativaInterna };
}

// ---------------------------------------------------------------------------
// ESC-30 · Decidir
// ---------------------------------------------------------------------------

export interface PedidoDecisaoIndicacao {
  indicacaoId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  /** "Em análise", "Pedir complemento", "Favorável" ou "Não indicada neste momento". */
  decisao: string;
  /** "Não registrada" ou "Aguardando vaga". */
  disponibilidade?: string;
  motivoEspera?: string;
  familia: string;
  condicoes: boolean;
  participacao: string;
  /** Devolutiva ao professor (obrigatória; mostrada na P-07). */
  devolutiva: string;
  /** Justificativa interna (C1). Ausente: não muda. */
  justificativaInterna?: string;
  /** Encontro ou Sessão: oferta vinculada (`null`: não vinculada). */
  ofertaId?: string | null;
  /** Recital: acompanhamento necessário. */
  planoAcompanhamento?: string;
  atuacao?: string;
}

export async function decidirIndicacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoDecisaoIndicacao,
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  const decisao = p?.decisao === NAO_AGORA ? "Continuar em preparação" : p?.decisao;
  if (!DECISOES.includes(decisao)) throw erro("E-VAL", "Escolha a decisão pedagógica.");
  if (!FAMILIA.includes(p.familia)) throw erro("E-VAL", "Escolha a resposta da família ou do aluno.");
  if (!PARTICIPACAO.includes(p.participacao)) throw erro("E-VAL", "Escolha a situação da participação.");
  if (typeof p.condicoes !== "boolean") throw erro("E-VAL", "Informe se as condições institucionais foram conferidas.");
  const devolutiva = textoObrigatorio(p.devolutiva, "Escreva a devolutiva ao professor.");
  const aguardando = p.disponibilidade === "Aguardando vaga";
  if (p.disponibilidade !== undefined && p.disponibilidade !== "Não registrada" && !aguardando)
    throw erro("E-VAL", "Escolha a disponibilidade de vaga ou agenda.");
  if (aguardando && decisao !== "Favorável") throw erro("E-VAL", "Aguardando vaga exige decisão pedagógica favorável.");
  if (aguardando && p.participacao === "Confirmada")
    throw erro("E-VAL", "Uma participação confirmada não está aguardando vaga.");
  const motivo = typeof p.motivoEspera === "string" ? p.motivoEspera.trim() : "";
  if (aguardando && !motivo) throw erro("E-VAL", "Informe o motivo da espera.");
  if (
    p.participacao === "Confirmada" &&
    (decisao !== "Favorável" || !p.condicoes || !["Confirmou interesse", "Não se aplica"].includes(p.familia))
  )
    throw erro("E-VAL", "Confirmação requer decisão favorável, condições conferidas e resposta aplicável da família.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "experiencia.esc-30", ator, async () => {
      await tx.query(`SELECT 1 FROM indicacao_experiencia WHERE id = $1 FOR UPDATE`, [p.indicacaoId]);
      const i = await lerLinha(tx, p.indicacaoId);
      if (!i) throw erro("E-PERM", NEGADO);
      const origem = await atuacaoNoNucleo(tx, sessao, i.nucleoId, p.atuacao);
      if (i.versao !== p.versaoEsperada)
        throw erro("E-VER", "A indicação mudou depois da leitura. Confira o histórico.");
      const encontro = ENCONTRO_OU_SESSAO.includes(i.tipo);
      const ofertaId = encontro ? (p.ofertaId === undefined ? i.ofertaId : p.ofertaId || null) : null;
      if (!encontro && p.ofertaId) throw erro("E-VAL", "Só Encontro ou Sessão Musical tem oferta vinculada.");
      if (ofertaId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ofertaId))
        throw erro("E-VAL", "Selecione uma oferta aberta do mesmo tipo.");
      if (ofertaId) {
        const o = await carregarOferta(tx, ofertaId, true);
        // Proposta não recebe vínculo: só oferta publicada do mesmo tipo (CT-02).
        if (!o || o.tipo !== i.tipo || o.situacao === "Proposta")
          throw erro("E-VAL", "Selecione uma oferta aberta do mesmo tipo.");
        if (p.participacao === "Confirmada") {
          const jaConfirmadaAqui = i.participacao === "Confirmada" && i.ofertaId === ofertaId;
          if (o.situacao !== "Aberta" && !(jaConfirmadaAqui && o.situacao === "Inscrições encerradas"))
            throw erro("E-VAL", "Selecione uma oferta aberta do mesmo tipo.");
          // CT-02: a publicação não amplia o acesso a Jornadas de outros núcleos.
          if (!o.nucleos.some((n) => n.publicado && n.nucleoId === i.nucleoId))
            throw erro("E-VAL", "A oferta não foi publicada para o núcleo desta Jornada.");
          const outros = (
            await tx.query<{ n: number; mesmo: number }>(
              `SELECT count(*)::int AS n, count(*) FILTER (WHERE jornada_id = $3)::int AS mesmo
                 FROM indicacao_experiencia WHERE oferta_id = $1 AND participacao = 'Confirmada' AND id <> $2`,
              [ofertaId, i.id, i.jornadaId],
            )
          ).rows[0];
          if (outros.n >= o.vagas) throw erro("E-VAL", "Esta oferta não possui vagas disponíveis.");
          if (outros.mesmo) throw erro("E-VAL", "Este aluno já está confirmado nesta oferta.");
        }
      } else if (encontro && p.participacao === "Confirmada")
        throw erro("E-VAL", "Selecione uma oferta aberta do mesmo tipo.");

      const disponibilidade = aguardando ? "Aguardando vaga" : null;
      const plano =
        i.tipo === "Recital / apresentação" && typeof p.planoAcompanhamento === "string"
          ? p.planoAcompanhamento.trim()
          : i.planoAcompanhamento;
      // Mudanças por camada, anterior → posterior (sem a justificativa interna).
      const rotulo = (d: string) => (d === "Continuar em preparação" ? NAO_AGORA : d);
      const alteracoes = [
        ["Decisão", rotulo(i.decisao), rotulo(decisao)],
        ["Condições", i.condicoes ? "Sim" : "Não", p.condicoes ? "Sim" : "Não"],
        ["Família", i.familia, p.familia],
        ["Participação", i.participacao, p.participacao],
        ["Disponibilidade", i.disponibilidade ?? "Não registrada", disponibilidade ?? "Não registrada"],
        ["Oferta", i.ofertaTitulo ?? "Não vinculada", ofertaId === i.ofertaId ? (i.ofertaTitulo ?? "Não vinculada") : ofertaId ? "Outra oferta" : "Não vinculada"],
      ]
        .filter(([, a, b]) => a !== b)
        .map(([k, a, b]) => `${k}: ${a} → ${b}`);
      if ((plano ?? "") !== (i.planoAcompanhamento ?? "")) alteracoes.push("Acompanhamento necessário atualizado");

      // Justificativa interna: nova versão só quando muda.
      let notaMudou = false;
      if (typeof p.justificativaInterna === "string") {
        const atual = (
          await tx.query<{ versao: number; texto: string }>(
            `SELECT versao, texto FROM indicacao_justificativa_interna WHERE indicacao_id = $1 ORDER BY versao DESC LIMIT 1`,
            [i.id],
          )
        ).rows[0];
        const nova = p.justificativaInterna.trim();
        if (nova !== (atual?.texto ?? "")) {
          notaMudou = true;
          await tx.query(
            `INSERT INTO indicacao_justificativa_interna (indicacao_id, versao, texto, autor_id) VALUES ($1, $2, $3, $4)`,
            [i.id, (atual?.versao ?? 0) + 1, nova, ator],
          );
          alteracoes.push("Justificativa interna atualizada");
        }
      }
      const mesmaOferta = ofertaId === i.ofertaId;
      await tx.query(
        `UPDATE indicacao_experiencia
            SET decisao = $2, disponibilidade = $3, motivo_espera = $4, familia = $5, condicoes = $6,
                participacao = $7, devolutiva = $8, plano_acompanhamento = $9, oferta_id = $10,
                presenca = CASE WHEN $11 THEN presenca END,
                observacao_presenca = CASE WHEN $11 THEN observacao_presenca END,
                versao = versao + 1, atualizada_em = now()
          WHERE id = $1`,
        [i.id, decisao, disponibilidade, aguardando ? motivo : null, p.familia, p.condicoes, p.participacao, devolutiva, plano, ofertaId, mesmaOferta],
      );
      const versao = i.versao + 1;
      await tx.query(
        `INSERT INTO indicacao_historico (indicacao_id, versao, acao, alteracoes, texto, origem, autor_id)
         VALUES ($1, $2, 'Decisão', $3, $4, $5, $6)`,
        [i.id, versao, alteracoes, devolutiva, origem, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'experiencia.esc-30', 'indicacao_experiencia', $2, $3, $4, $5, $6)`,
        [ator, i.id, i.versao, versao, notaMudou ? "C1" : "B", JSON.stringify({ jornada: i.jornadaId, origem, oferta: ofertaId })],
      );
      await registrarEvento(tx, {
        titulo: "Decisão da experiência",
        texto: `${i.tipo} · ${p.participacao}`,
        autorId: ator,
        operacao: "experiencia.esc-30",
        referenciaId: i.id,
        jornadas: [i.jornadaId],
      });
      return {
        situacao: situacaoIndicacao({
          participacao: p.participacao,
          presenca: mesmaOferta ? i.presenca : null,
          recitalRealizado: i.recitalRealizado,
          decisao,
          disponibilidade,
          decisoes: i.decisoes + 1,
        }),
        versao,
      };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-33 · Presença
// ---------------------------------------------------------------------------

export async function registrarPresenca(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { indicacaoId: string; chaveOperacao: string; versaoEsperada: number; presenca: string; observacao: string; atuacao?: string },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  if (p?.presenca !== "Presente" && p?.presenca !== "Ausente") throw erro("E-VAL", "Informe a presença.");
  const observacao = textoObrigatorio(p.observacao, "Registre a observação da participação.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "experiencia.esc-33", ator, async () => {
      await tx.query(`SELECT 1 FROM indicacao_experiencia WHERE id = $1 FOR UPDATE`, [p.indicacaoId]);
      const i = await lerLinha(tx, p.indicacaoId);
      if (!i) throw erro("E-PERM", NEGADO);
      const origem = await atuacaoNoNucleo(tx, sessao, i.nucleoId, p.atuacao);
      if (i.versao !== p.versaoEsperada)
        throw erro("E-VER", "A indicação mudou depois da leitura. Confira o histórico.");
      if (!i.ofertaId || i.participacao !== "Confirmada")
        throw erro("E-VAL", "Registre a presença de participante confirmado na oferta.");
      const o = (await carregarOferta(tx, i.ofertaId))!;
      if (o.situacao === "Cancelada") throw erro("E-VAL", "A oferta está cancelada.");
      if (!o.datas.length || o.datas[0].data > (await hoje(tx)))
        throw erro("E-VAL", "Registre a presença após a data da oferta.");
      await tx.query(
        `UPDATE indicacao_experiencia SET presenca = $2, observacao_presenca = $3, versao = versao + 1, atualizada_em = now()
          WHERE id = $1`,
        [i.id, p.presenca, observacao],
      );
      await tx.query(
        `INSERT INTO indicacao_historico (indicacao_id, versao, acao, alteracoes, texto, origem, autor_id)
         VALUES ($1, $2, 'Presença', $3, $4, $5, $6)`,
        [i.id, i.versao + 1, [`Presença: ${i.presenca ?? "Não registrada"} → ${p.presenca}`], observacao, origem, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'experiencia.esc-33', 'indicacao_experiencia', $2, $3, $4, 'B', $5)`,
        [ator, i.id, i.versao, i.versao + 1, JSON.stringify({ oferta: i.ofertaId, origem })],
      );
      return { situacao: "Realizada", versao: i.versao + 1 };
    }),
  );
}
