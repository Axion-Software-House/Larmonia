/**
 * ESC-46 (serviço) · Publicação das matrizes MIL conferidas (M4; DPD20 E3,
 * casos pendentes: o serviço entra na V1.0; a tela técnica T-03 fica para
 * depois). Sem tela: a gestão técnica executa `tools/matrizes.mts` com o
 * pedido decidido pela Direção, no padrão do LF-01B (`contas.ts`):
 * decisor com Direção vigente, chave de operação, auditoria referencial
 * (categoria A) e data do servidor.
 *
 * Cada publicação é uma versão nova da matriz do instrumento; a anterior
 * fica preservada (mapas já registrados continuam ligados a ela). Estrutura
 * conferida: níveis com título e quatro colunas (foco pedagógico, Conteúdo
 * Musical, Conteúdo Técnico e indicadores de progressão).
 */
import type pg from "pg";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { conferirDecisor, type PedidoLF01B } from "./contas.ts";

export interface NivelMatriz {
  title: string;
  columns: string[][];
}

export interface MatrizPublicada {
  id: string;
  instrumento: string;
  versao: number;
  niveis: NivelMatriz[];
}

function estruturaValida(niveis: unknown): niveis is NivelMatriz[] {
  return (
    Array.isArray(niveis) &&
    niveis.length > 0 &&
    niveis.every(
      (n) =>
        n &&
        typeof n.title === "string" &&
        n.title.trim() &&
        Array.isArray(n.columns) &&
        n.columns.length === 4 &&
        n.columns.every((c: unknown) => Array.isArray(c) && c.every((x) => typeof x === "string" && x.trim())),
    )
  );
}

/** Versão vigente da matriz do instrumento (comparação sem caixa e espaços). */
export async function matrizVigente(db: Executor, instrumento: string): Promise<MatrizPublicada | null> {
  return (
    (
      await db.query<MatrizPublicada>(
        `SELECT id, instrumento, versao, niveis FROM matriz_mil
          WHERE lower(btrim(instrumento)) = lower(btrim($1)) ORDER BY versao DESC LIMIT 1`,
        [instrumento],
      )
    ).rows[0] ?? null
  );
}

/**
 * Instrumento da matriz a partir da disciplina da Jornada. A carga do Emusys
 * grava como descrição o nome da disciplina ("Piano Individual", "Canto
 * Individual"), e as matrizes conferidas são publicadas pelo instrumento
 * ("Piano", "Canto"). Só o sufixo de modalidade individual sai; o resto do
 * nome fica como está.
 */
export function instrumentoDaDisciplina(descricao: string): string {
  return descricao
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ (individual|ind\.?)$/i, "")
    .trim();
}

/** Matriz vigente para a Jornada: primeiro pelo nome exato da disciplina,
 * depois pelo instrumento (`instrumentoDaDisciplina`). */
export async function matrizDaJornada(db: Executor, descricao: string): Promise<MatrizPublicada | null> {
  const exata = await matrizVigente(db, descricao);
  if (exata) return exata;
  const instrumento = instrumentoDaDisciplina(descricao);
  return instrumento && instrumento.toLowerCase() !== descricao.trim().toLowerCase()
    ? matrizVigente(db, instrumento)
    : null;
}

export async function publicarMatriz(
  db: pg.Pool,
  p: PedidoLF01B,
  m: { instrumento: string; niveis: unknown },
): Promise<{ matrizId: string; instrumento: string; versao: number; repetida: boolean }> {
  const instrumento = typeof m?.instrumento === "string" ? m.instrumento.trim() : "";
  if (!instrumento) throw erro("E-VAL", "Informe o instrumento.");
  if (!estruturaValida(m.niveis))
    throw erro("E-VAL", "Matriz fora da estrutura conferida: níveis com título e quatro colunas preenchidas.");
  if (!p?.chaveOperacao?.trim()) throw erro("E-VAL", "Chave de operação ausente.");
  if (!p.decididoPor) throw erro("E-VAL", "Informe quem autorizou a publicação.");
  const operacao = "matriz.publicacao";
  return transacao(db, async (tx) => {
    const a = (
      await tx.query<{ operacao: string; ator_id: string; resultado: { matrizId: string; instrumento: string; versao: number } }>(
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
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext('matriz|' || lower($1)))`, [instrumento]);
    const atual = await matrizVigente(tx, instrumento);
    if (atual && JSON.stringify(atual.niveis) === JSON.stringify(m.niveis))
      throw erro("E-VAL", "Esta matriz já é a versão publicada.");
    const versao = (atual?.versao ?? 0) + 1;
    const id = (
      await tx.query<{ id: string }>(
        `INSERT INTO matriz_mil (instrumento, versao, niveis, decidido_por, referencia) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [atual?.instrumento ?? instrumento, versao, JSON.stringify(m.niveis), p.decididoPor, p.referencia ?? null],
      )
    ).rows[0].id;
    await tx.query(`SELECT registrar_auditoria($1, $2, 'matriz_mil', $3, $4, $5, 'A', $6)`, [
      p.decididoPor,
      operacao,
      id,
      atual?.versao ?? null,
      versao,
      JSON.stringify({ executor: "gestao-tecnica", instrumento, ...(p.referencia ? { pedido: p.referencia } : {}) }),
    ]);
    const resultado = { matrizId: id, instrumento: atual?.instrumento ?? instrumento, versao };
    await tx.query(`INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`, [
      p.chaveOperacao,
      operacao,
      p.decididoPor,
      JSON.stringify(resultado),
    ]);
    return { ...resultado, repetida: false };
  });
}
