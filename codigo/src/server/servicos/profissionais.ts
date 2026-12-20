/**
 * G-03 · Registro de Profissional por procedimento administrativo (LF-01B).
 *
 * Os professores vêm da carga inicial do Emusys. Este registro serve para
 * quem não está no Emusys (por exemplo, a Direção), antes da conta.
 *
 * Decisor com Direção vigente. Exceção única, a carga inicial (mesma regra
 * de `criarConta`): enquanto nenhuma conta tem Direção vigente, o registro é
 * aceito com o decisor informado (se houver, precisa existir) e a auditoria
 * marca `cargaInicial`. Chave de operação, auditoria referencial sem o nome.
 */
import type pg from "pg";
import { transacao } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { conferirDecisor, type PedidoLF01B } from "./contas.ts";

const OPERACAO = "profissional.lf-01b.registrar";

export interface ResultadoProfissional {
  profissionalId: string;
  repetida: boolean;
}

export async function registrarProfissional(
  db: pg.Pool,
  p: Omit<PedidoLF01B, "decididoPor"> & { decididoPor?: string },
  n: { nome: string },
): Promise<ResultadoProfissional> {
  if (!p?.chaveOperacao?.trim()) throw erro("E-VAL", "Chave de operação ausente.");
  const nome = n?.nome?.trim();
  if (!nome) throw erro("E-VAL", "Informe o nome de exibição.");
  return transacao(db, async (tx) => {
    const anterior = await tx.query<{
      operacao: string;
      resultado: ResultadoProfissional;
    }>(`SELECT operacao, resultado FROM chave_operacao WHERE chave = $1`, [
      p.chaveOperacao,
    ]);
    if (anterior.rowCount) {
      if (anterior.rows[0].operacao !== OPERACAO)
        throw erro("E-DUP", "Chave de operação já usada em outra operação.");
      return { ...anterior.rows[0].resultado, repetida: true };
    }
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext('lf-01b-direcao'))`);
    const direcao = await tx.query(
      `SELECT 1 FROM competencia_conta k JOIN conta c ON c.id = k.conta_id
        WHERE k.competencia = 'direcao' AND c.situacao = 'ativa'
          AND k.inicio <= larmonia_hoje() AND (k.fim IS NULL OR k.fim >= larmonia_hoje())
        LIMIT 1`,
    );
    const cargaInicial = !direcao.rowCount;
    if (!cargaInicial) {
      if (!p.decididoPor) throw erro("E-VAL", "Informe quem decidiu o pedido.");
      await conferirDecisor(tx, p.decididoPor, false);
    } else if (p.decididoPor) {
      const existe = await tx.query(`SELECT 1 FROM profissional WHERE id = $1`, [
        p.decididoPor,
      ]);
      if (!existe.rowCount) throw erro("E-VAL", "Decisor não encontrado.");
    }
    const id = (
      await tx.query<{ id: string }>(
        `INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`,
        [nome],
      )
    ).rows[0].id;
    const ator = p.decididoPor || id;
    await tx.query(
      `SELECT registrar_auditoria($1, $2, 'profissional', $3, NULL, 1, 'A', $4)`,
      [
        ator,
        OPERACAO,
        id,
        JSON.stringify({
          executor: "gestao-tecnica",
          ...(p.referencia ? { pedido: p.referencia } : {}),
          ...(cargaInicial ? { cargaInicial: true } : {}),
        }),
      ],
    );
    const resultado: ResultadoProfissional = { profissionalId: id, repetida: false };
    await tx.query(
      `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
      [p.chaveOperacao, OPERACAO, ator, JSON.stringify(resultado)],
    );
    return resultado;
  });
}
