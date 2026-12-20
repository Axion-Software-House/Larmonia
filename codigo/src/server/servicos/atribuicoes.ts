/**
 * PROC-01 · Atribuir ou encerrar núcleo de um coordenador (D7, GOV-03;
 * E5 v1.6, linha "Atribuição de núcleo"). Sem tela.
 *
 * A Direção autoriza; a gestão técnica executa pelo comando
 * `tools/proc01.mts`. Mesmo padrão do LF-01B (`contas.ts`): decisor com
 * competência vigente de Direção, sem autoatribuição, chave de operação,
 * auditoria referencial (categoria A) e data do servidor.
 *
 * - Atribuir: coordenador com conta ativa e competência de Coordenação
 *   vigente; vigência a partir de hoje (sem mudança retroativa).
 * - Encerrar: vale na hora (fim = ontem; iniciada hoje, fica anulada). Na
 *   mesma transação (CT-18), as demandas abertas sob a responsabilidade do
 *   coordenador naquele núcleo voltam à fila; sem outro coordenador vigente
 *   no núcleo, ficam pendentes de atribuição institucional, visíveis à
 *   Direção. Demandas encerradas não mudam. A autoria dos registros
 *   anteriores fica preservada.
 */
import type pg from "pg";
import { releaseOnAssignmentEnd } from "../../domain/support-queue.ts";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { carregarPedido, estadoDominio, gravarConducao, gravarEntradasNovas } from "./apoio/pedido-db.ts";
import { contasCoordenacao } from "./coordenacao/comum.ts";
import { conferirDecisor, type PedidoLF01B } from "./contas.ts";

export interface ResultadoAtribuicao {
  atribuicaoId: string;
  situacao: "vigente" | "encerrada";
  /** Encerramento: demandas devolvidas à fila e as que ficaram pendentes. */
  devolvidas?: number;
  pendentes?: number;
  repetida: boolean;
}

type Operacao = "proc-01.atribuir" | "proc-01.encerrar";

async function comChave(
  db: pg.Pool,
  operacao: Operacao,
  p: PedidoLF01B,
  fn: (tx: Executor) => Promise<Omit<ResultadoAtribuicao, "repetida">>,
): Promise<ResultadoAtribuicao> {
  if (!p?.chaveOperacao?.trim()) throw erro("E-VAL", "Chave de operação ausente.");
  if (!p.decididoPor) throw erro("E-VAL", "Informe quem autorizou o procedimento.");
  return transacao(db, async (tx) => {
    const a = (
      await tx.query<{ operacao: string; ator_id: string; resultado: ResultadoAtribuicao }>(
        `SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`,
        [p.chaveOperacao],
      )
    ).rows[0];
    if (a) {
      if (a.operacao !== operacao || a.ator_id !== p.decididoPor)
        throw erro("E-DUP", "Chave de operação já usada em outra operação.");
      return { ...a.resultado, repetida: true };
    }
    await conferirDecisor(tx, p.decididoPor, false);
    const r = { ...(await fn(tx)), repetida: false };
    await tx.query(
      `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
      [p.chaveOperacao, operacao, p.decididoPor, JSON.stringify(r)],
    );
    return r;
  });
}

const semAutoatribuicao = (decididoPor: string, profissionalId: string) => {
  if (decididoPor === profissionalId)
    throw erro("E-PERM", "Ninguém decide a atribuição do próprio núcleo.");
};

const auditar = (
  tx: Executor,
  p: PedidoLF01B,
  operacao: Operacao,
  atribuicaoId: string,
  referencias: Record<string, unknown>,
) =>
  tx.query(`SELECT registrar_auditoria($1, $2, 'atribuicao_nucleo', $3, NULL, NULL, 'A', $4)`, [
    p.decididoPor,
    operacao,
    atribuicaoId,
    JSON.stringify({
      executor: "gestao-tecnica",
      ...(p.referencia ? { pedido: p.referencia } : {}),
      ...referencias,
    }),
  ]);

export async function atribuirNucleo(
  db: pg.Pool,
  p: PedidoLF01B,
  m: { profissionalId: string; nucleoId: string },
): Promise<ResultadoAtribuicao> {
  return comChave(db, "proc-01.atribuir", p, async (tx) => {
    semAutoatribuicao(p.decididoPor, m?.profissionalId);
    const nucleo = await tx.query(`SELECT 1 FROM nucleo_formacao WHERE id = $1`, [m?.nucleoId]);
    if (!nucleo.rowCount) throw erro("E-VAL", "Núcleo de formação não encontrado.");
    const apto = await tx.query(
      `SELECT 1 FROM conta c JOIN competencia_conta k ON k.conta_id = c.id
        WHERE c.profissional_id = $1 AND c.situacao = 'ativa' AND k.competencia = 'coordenacao'
          AND k.inicio <= larmonia_hoje() AND (k.fim IS NULL OR k.fim >= larmonia_hoje())`,
      [m.profissionalId],
    );
    if (!apto.rowCount)
      throw erro("E-VAL", "Só coordenador com conta ativa e competência de Coordenação recebe núcleo.");
    await tx.query(`SELECT 1 FROM profissional WHERE id = $1 FOR UPDATE`, [m.profissionalId]);
    const aberta = await tx.query(
      `SELECT 1 FROM atribuicao_nucleo WHERE profissional_id = $1 AND nucleo_id = $2 AND fim IS NULL`,
      [m.profissionalId, m.nucleoId],
    );
    if (aberta.rowCount) throw erro("E-VAL", "O coordenador já tem este núcleo em vigor.");
    const id = (
      await tx.query<{ id: string }>(
        `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
         VALUES ($1, $2, $3, larmonia_hoje()) RETURNING id`,
        [m.profissionalId, m.nucleoId, p.decididoPor],
      )
    ).rows[0].id;
    await auditar(tx, p, "proc-01.atribuir", id, { nucleo: m.nucleoId, profissional: m.profissionalId });
    return { atribuicaoId: id, situacao: "vigente" };
  });
}

export async function encerrarAtribuicaoNucleo(
  db: pg.Pool,
  p: PedidoLF01B,
  m: { atribuicaoId: string },
): Promise<ResultadoAtribuicao> {
  return comChave(db, "proc-01.encerrar", p, async (tx) => {
    const a = (
      await tx.query<{ profissional_id: string; nucleo_id: string; fim: string | null }>(
        `SELECT profissional_id, nucleo_id, fim::text AS fim FROM atribuicao_nucleo WHERE id = $1 FOR UPDATE`,
        [m?.atribuicaoId],
      )
    ).rows[0];
    if (!a) throw erro("E-VAL", "Atribuição não encontrada.");
    semAutoatribuicao(p.decididoPor, a.profissional_id);
    if (a.fim !== null) throw erro("E-VAL", "A atribuição já está encerrada.");
    await tx.query(
      `UPDATE atribuicao_nucleo SET fim = GREATEST(larmonia_hoje() - 1, inicio - 1) WHERE id = $1`,
      [m.atribuicaoId],
    );
    // CT-18 · na mesma transação. As contas já refletem o encerramento.
    const ids = (
      await tx.query<{ id: string }>(
        `SELECT pa.id FROM pedido_apoio pa JOIN jornada j ON j.id = pa.jornada_id
          WHERE pa.responsavel_principal_id = $1 AND j.nucleo_id = $2
            AND pa.situacao NOT IN ('Concluído', 'Cancelado')
          ORDER BY pa.id FOR UPDATE OF pa`,
        [a.profissional_id, a.nucleo_id],
      )
    ).rows.map((x) => x.id);
    const contas = await contasCoordenacao(tx);
    let pendentes = 0;
    for (const id of ids) {
      const c = (await carregarPedido(tx, id))!;
      const depois = releaseOnAssignmentEnd(
        estadoDominio([c.pedido]),
        { account: a.profissional_id, nucleus: a.nucleo_id, at: "agora", author: "" },
        { accounts: contas, nucleusOf: () => c.linha.nucleo_id },
      ).supports[0];
      await gravarEntradasNovas(tx, id, c.pedido.log.length, depois, p.decididoPor, {
        anteriorId: a.profissional_id,
        novoId: null,
      });
      const versao = await gravarConducao(tx, c.linha, depois);
      if (depois.pendingAssignment) pendentes++;
      await tx.query(
        `SELECT registrar_auditoria($1, 'proc-01.devolucao', 'pedido_apoio', $2, $3, $4, 'C1', $5)`,
        [
          p.decididoPor,
          id,
          c.linha.versao,
          versao,
          JSON.stringify({ atribuicao: m.atribuicaoId, responsavelAnterior: a.profissional_id }),
        ],
      );
    }
    await auditar(tx, p, "proc-01.encerrar", m.atribuicaoId, {
      nucleo: a.nucleo_id,
      profissional: a.profissional_id,
      devolvidas: ids.length,
      pendentes,
    });
    return { atribuicaoId: m.atribuicaoId, situacao: "encerrada", devolvidas: ids.length, pendentes };
  });
}
