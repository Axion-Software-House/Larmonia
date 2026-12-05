/**
 * C-13 · Participação docente no Encontro Musical (CT-05, CT-17; D2, P-R3).
 *
 * - ESC-63 · confirmar: Coordenação de núcleo participante da oferta (E5
 *   v1.6, nota 1) ou Direção. Nunca automática: só quem informou "Posso
 *   participar" naquela data, ainda professor de núcleo participante, e sem
 *   confirmação vigente. O servidor grava responsável, data e hora.
 * - ESC-76 · decidir sobre a sinalização ou a participação confirmada:
 *   manter, alterar ou cancelar, com justificativa. A sinalização fica no
 *   histórico; só esta decisão muda o estado. O professor nunca altera o
 *   estado oficial.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { comChaveOperacao } from "../professor/comum.ts";
import { alcanca, historico, nucleosDoProfessor, POSSO } from "../professor/ofertas.ts";
import { escolherAtuacao, NEGADO } from "./comum.ts";
import { carregarOferta, situacaoParticipacao } from "./ofertas.ts";

interface Linha {
  id: string;
  oferta_id: string;
  profissional_id: string;
  resposta: string;
  confirmacao: string | null;
  sinal_resposta: string | null;
  versao: number;
}

async function participacaoNaGestao(tx: Executor, sessao: SessaoPortal, id: string, pedida?: string) {
  garantirSessaoApta(sessao);
  const pd = (
    await tx.query<Linha>(
      `SELECT pd.id, d.oferta_id, pd.profissional_id, pd.resposta, pd.confirmacao, pd.sinal_resposta, pd.versao
         FROM participacao_docente pd JOIN oferta_data d ON d.id = pd.oferta_data_id
        WHERE pd.id = $1 FOR UPDATE OF pd`,
      [id],
    )
  ).rows[0];
  const o = pd ? await carregarOferta(tx, pd.oferta_id, true) : null;
  if (!pd || !o) throw erro("E-PERM", NEGADO);
  const participantes = o.nucleos.filter((n) => n.publicado).map((n) => n.nucleoId);
  const coordenacao =
    temCompetencia(sessao, "coordenacao") &&
    (await nucleosVigentes(tx, sessao.profissionalId)).some((n) => participantes.includes(n));
  if (!coordenacao && !temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  return { pd, o, origem: escolherAtuacao(sessao, coordenacao, pedida) };
}

const auditar = (tx: Executor, ator: string, op: string, pd: Linha, ref: object) =>
  tx.query(`SELECT registrar_auditoria($1, $2, 'participacao_docente', $3, $4, $5, 'B', $6)`, [
    ator,
    op,
    pd.id,
    pd.versao,
    pd.versao + 1,
    JSON.stringify(ref),
  ]);

export async function confirmarParticipacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { participacaoId: string; chaveOperacao: string; versaoEsperada: number; atuacao?: string },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p?.chaveOperacao, "oferta.esc-63", ator, async () => {
      const { pd, o, origem } = await participacaoNaGestao(tx, sessao, p.participacaoId, p.atuacao);
      if (pd.versao !== p.versaoEsperada)
        throw erro("E-VER", "A resposta do professor mudou depois da leitura. Confira a situação atual.");
      if (o.situacao === "Cancelada") throw erro("E-VAL", "A oferta está cancelada.");
      if (pd.resposta !== POSSO) throw erro("E-VAL", "Só é possível confirmar quem informou Posso participar.");
      if (pd.confirmacao === "Confirmada" || pd.confirmacao === "Alterada")
        throw erro("E-VAL", "Esta participação já está confirmada.");
      if (!alcanca(o, await nucleosDoProfessor(tx, pd.profissional_id)))
        throw erro("E-VAL", "O professor não é de núcleo participante da oferta.");
      await tx.query(
        `UPDATE participacao_docente SET confirmacao = 'Confirmada', confirmada_por = $2, confirmada_em = now(),
                versao = versao + 1, atualizada_em = now() WHERE id = $1`,
        [pd.id, ator],
      );
      await historico(tx, pd.id, pd.versao + 1, "Participação confirmada", pd.resposta, ator);
      await auditar(tx, ator, "oferta.esc-63", pd, { oferta: o.id, professor: pd.profissional_id, origem });
      return { situacao: situacaoParticipacao({ resposta: pd.resposta, confirmacao: "Confirmada" }), versao: pd.versao + 1 };
    }),
  );
}

export const DECISOES_SINAL = ["Manter", "Alterar", "Cancelar"] as const;

export async function decidirSinalizacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: {
    participacaoId: string;
    chaveOperacao: string;
    versaoEsperada: number;
    decisao: string;
    justificativa: string;
    atuacao?: string;
  },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  if (!DECISOES_SINAL.includes(p?.decisao as never)) throw erro("E-VAL", "Escolha manter, alterar ou cancelar.");
  const justificativa = typeof p.justificativa === "string" ? p.justificativa.trim() : "";
  if (!justificativa) throw erro("E-VAL", "Registre a justificativa da decisão.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "oferta.esc-76", ator, async () => {
      const { pd, o, origem } = await participacaoNaGestao(tx, sessao, p.participacaoId, p.atuacao);
      if (pd.versao !== p.versaoEsperada)
        throw erro("E-VER", "A participação mudou depois da leitura. Confira a situação atual.");
      const confirmada = pd.confirmacao === "Confirmada" || pd.confirmacao === "Alterada";
      if (!pd.sinal_resposta && !confirmada)
        throw erro("E-VAL", "Não há participação confirmada nem sinalização para decidir.");
      // Mesma regra de `decideSignal` (domain/encounter-flow.ts).
      const confirmacao =
        p.decisao === "Manter" ? pd.confirmacao || "Confirmada" : p.decisao === "Alterar" ? "Alterada" : "Cancelada";
      const resposta = p.decisao === "Manter" ? pd.resposta : pd.sinal_resposta || pd.resposta;
      await tx.query(
        `UPDATE participacao_docente SET confirmacao = $2, resposta = $3, sinal_resposta = NULL, sinal_em = NULL,
                confirmada_por = COALESCE(confirmada_por, $4), confirmada_em = COALESCE(confirmada_em, now()),
                versao = versao + 1, atualizada_em = now() WHERE id = $1`,
        [pd.id, confirmacao, resposta, ator],
      );
      await historico(tx, pd.id, pd.versao + 1, "Decisão da Coordenação", resposta, ator, {
        decisao: p.decisao,
        justificativa,
      });
      await auditar(tx, ator, "oferta.esc-76", pd, { oferta: o.id, decisao: p.decisao, origem });
      return { situacao: situacaoParticipacao({ resposta, confirmacao }), versao: pd.versao + 1 };
    }),
  );
}
