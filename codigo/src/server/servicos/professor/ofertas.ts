/**
 * P-07 · Ofertas publicadas para o professor e ESC-15 · disponibilidade
 * para o Encontro Musical (CT-03; D2, P-R3).
 *
 * - O professor vê as ofertas publicadas que alcançam um núcleo em que tem
 *   Jornada como titular ou substituto vigente (núcleo participante), nunca
 *   as propostas, e só a própria disponibilidade (CT-03, item 9).
 * - Disponibilidade por data: "Posso participar" ou "Não posso". Não é
 *   confirmação. Antes da confirmação, cada resposta é nova versão.
 * - Depois da confirmação, a mudança é só sinalização: a participação
 *   continua como está até a decisão da Coordenação (CT-17). Voltar à
 *   resposta original retira a sinalização (`domain/encounter-flow.ts`).
 * - Só Encontro Musical publicado e não cancelado; data da própria oferta.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { carregarOferta, situacaoParticipacao, type OfertaResumo } from "../coordenacao/ofertas.ts";
import { comChaveOperacao } from "./comum.ts";

const NEGADO = "Acesso não autorizado.";
export const POSSO = "Posso participar";
export const NAO_POSSO = "Não posso";

/** Núcleos em que o profissional tem Jornada como titular ou substituto vigente. */
export async function nucleosDoProfessor(db: Executor, profissionalId: string): Promise<string[]> {
  return (
    await db.query<{ nucleo_id: string }>(
      `SELECT DISTINCT j.nucleo_id FROM periodo_titularidade pt JOIN jornada j ON j.id = pt.jornada_id
        WHERE pt.profissional_id = $1 AND pt.tipo IN ('titular', 'substituicao')
          AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())`,
      [profissionalId],
    )
  ).rows.map((x) => x.nucleo_id);
}

/** A oferta publicada alcança algum núcleo da lista? */
export const alcanca = (o: OfertaResumo, nucleos: string[]) =>
  o.situacao !== "Proposta" && o.nucleos.some((n) => n.publicado && nucleos.includes(n.nucleoId));

export interface MinhaData {
  ofertaDataId: string;
  data: string;
  hora: string;
  participacaoId: string | null;
  resposta: string | null;
  confirmacao: string | null;
  sinal: string | null;
  situacao: string;
  /** 0 sem resposta: enviar como `versaoEsperada`. */
  versao: number;
}

export interface OfertaDoProfessor {
  id: string;
  tipo: string;
  titulo: string;
  objetivo: string;
  publico: string;
  condicao: string;
  detalheCondicao: string;
  grupo: string;
  situacao: string;
  nucleosPublicados: string[];
  datas: MinhaData[];
}

export async function listarOfertasDoProfessor(db: pg.Pool, sessao: SessaoPortal): Promise<OfertaDoProfessor[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  const meus = await nucleosDoProfessor(db, sessao.profissionalId);
  if (!meus.length) return [];
  const ids = (
    await db.query<{ id: string }>(
      `SELECT DISTINCT o.id FROM oferta o JOIN oferta_nucleo n ON n.oferta_id = o.id
        WHERE o.situacao <> 'Proposta' AND n.publicado AND n.nucleo_id = ANY($1)`,
      [meus],
    )
  ).rows;
  const out: OfertaDoProfessor[] = [];
  for (const { id } of ids) {
    const o = (await carregarOferta(db, id))!;
    const minhas = (
      await db.query<{ ofertaDataId: string; id: string; resposta: string; confirmacao: string | null; sinal: string | null; versao: number }>(
        `SELECT pd.oferta_data_id AS "ofertaDataId", pd.id, pd.resposta, pd.confirmacao, pd.sinal_resposta AS sinal, pd.versao
           FROM participacao_docente pd JOIN oferta_data d ON d.id = pd.oferta_data_id
          WHERE d.oferta_id = $1 AND pd.profissional_id = $2`,
        [id, sessao.profissionalId],
      )
    ).rows;
    out.push({
      id: o.id,
      tipo: o.tipo,
      titulo: o.titulo,
      objetivo: o.objetivo,
      publico: o.publico,
      condicao: o.condicao,
      detalheCondicao: o.detalheCondicao,
      grupo: o.grupo,
      situacao: o.situacao,
      nucleosPublicados: o.nucleos.filter((n) => n.publicado).map((n) => n.nucleoNome),
      datas: o.datas.map((d) => {
        const m = minhas.find((x) => x.ofertaDataId === d.id);
        return {
          ofertaDataId: d.id,
          data: d.data,
          hora: d.hora,
          participacaoId: m?.id ?? null,
          resposta: m?.resposta ?? null,
          confirmacao: m?.confirmacao ?? null,
          sinal: m?.sinal ?? null,
          situacao: situacaoParticipacao(m ?? null),
          versao: m?.versao ?? 0,
        };
      }),
    });
  }
  return out.sort((a, b) => (b.datas[0]?.data ?? "").localeCompare(a.datas[0]?.data ?? ""));
}

export interface PedidoDisponibilidade {
  ofertaDataId: string;
  chaveOperacao: string;
  /** 0 sem resposta anterior. */
  versaoEsperada: number;
  resposta: string;
}

export async function informarDisponibilidade(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoDisponibilidade,
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  if (p?.resposta !== POSSO && p?.resposta !== NAO_POSSO) throw erro("E-VAL", "Responda Posso participar ou Não posso.");
  if (!Number.isInteger(p.versaoEsperada) || p.versaoEsperada < 0) throw erro("E-VAL", "Versão esperada inválida.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "oferta.esc-15", ator, async () => {
      const d = (
        await tx.query<{ oferta_id: string }>(`SELECT oferta_id FROM oferta_data WHERE id = $1`, [p.ofertaDataId])
      ).rows[0];
      const o = d ? await carregarOferta(tx, d.oferta_id, true) : null;
      if (!o || !alcanca(o, await nucleosDoProfessor(tx, ator))) throw erro("E-PERM", NEGADO);
      if (o.tipo !== "Encontro Musical") throw erro("E-VAL", "A disponibilidade docente é informada para Encontro Musical.");
      if (o.situacao === "Cancelada") throw erro("E-VAL", "A oferta está cancelada.");
      const atual = (
        await tx.query<{ id: string; resposta: string; confirmacao: string | null; versao: number }>(
          `SELECT id, resposta, confirmacao, versao FROM participacao_docente
            WHERE oferta_data_id = $1 AND profissional_id = $2 FOR UPDATE`,
          [p.ofertaDataId, ator],
        )
      ).rows[0];
      if ((atual?.versao ?? 0) !== p.versaoEsperada)
        throw erro("E-VER", "A resposta mudou depois da leitura. Confira a situação atual.");
      let id: string;
      let versao: number;
      let situacao: string;
      if (!atual) {
        id = (
          await tx.query<{ id: string }>(
            `INSERT INTO participacao_docente (oferta_data_id, profissional_id, resposta) VALUES ($1, $2, $3) RETURNING id`,
            [p.ofertaDataId, ator, p.resposta],
          )
        ).rows[0].id;
        versao = 1;
        situacao = situacaoParticipacao({ resposta: p.resposta });
        await historico(tx, id, versao, "Resposta", p.resposta, ator);
      } else {
        id = atual.id;
        versao = atual.versao + 1;
        const confirmada = atual.confirmacao === "Confirmada" || atual.confirmacao === "Alterada";
        if (confirmada) {
          // Só sinaliza: a participação confirmada continua (CT-03, CT-17).
          const sinal = p.resposta === atual.resposta ? null : p.resposta;
          await tx.query(
            `UPDATE participacao_docente SET sinal_resposta = $2, sinal_em = CASE WHEN $2::text IS NULL THEN NULL ELSE now() END,
                    versao = versao + 1, atualizada_em = now() WHERE id = $1`,
            [id, sinal],
          );
          situacao = situacaoParticipacao({ resposta: atual.resposta, confirmacao: atual.confirmacao, sinal });
          await historico(tx, id, versao, "Sinalização", p.resposta, ator);
        } else {
          await tx.query(
            `UPDATE participacao_docente SET resposta = $2, versao = versao + 1, atualizada_em = now() WHERE id = $1`,
            [id, p.resposta],
          );
          situacao = situacaoParticipacao({ resposta: p.resposta, confirmacao: atual.confirmacao });
          await historico(tx, id, versao, "Resposta", p.resposta, ator);
        }
      }
      await tx.query(
        `SELECT registrar_auditoria($1, 'oferta.esc-15', 'participacao_docente', $2, $3, $4, 'B', $5)`,
        [ator, id, atual?.versao ?? null, versao, JSON.stringify({ oferta: o.id, data: p.ofertaDataId })],
      );
      return { situacao, versao };
    }),
  );
}

export const historico = (
  tx: Executor,
  participacaoId: string,
  versao: number,
  acao: string,
  resposta: string | null,
  autorId: string,
  extra: { decisao?: string; justificativa?: string } = {},
) =>
  tx.query(
    `INSERT INTO participacao_docente_historico (participacao_id, versao, acao, resposta, decisao, justificativa, autor_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [participacaoId, versao, acao, resposta, extra.decisao ?? null, extra.justificativa ?? null, autorId],
  );
