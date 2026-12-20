/**
 * BC-D-04 · Trava única das sincronizações com o Emusys.
 *
 * Sincronização manual (botão, automática ao abrir a tela), execução agendada
 * e sincronização disparada por webhook usam a mesma trava de sessão do banco:
 * nunca duas ao mesmo tempo (limite de chamadas do fornecedor e gravações
 * concorrentes). A trava é de sessão, então fica numa conexão própria.
 */
import type pg from "pg";

export const CHAVE_TRAVA = 7_204_021;

export type ResultadoComTrava<T> = { obtida: true; valor: T } | { obtida: false };

/**
 * Executa `fn` com a trava. Sem a trava, tenta de novo a cada `passoMs` até
 * `esperaMaxMs` (0 = uma tentativa só) e, esgotado o prazo, devolve
 * `{ obtida: false }` sem executar.
 */
export async function comTrava<T>(
  db: pg.Pool,
  fn: () => Promise<T>,
  { esperaMaxMs = 0, passoMs = 1000 }: { esperaMaxMs?: number; passoMs?: number } = {},
): Promise<ResultadoComTrava<T>> {
  const cliente = await db.connect();
  let travou = false;
  try {
    const limite = esperaMaxMs;
    let esperado = 0;
    for (;;) {
      travou = (
        await cliente.query<{ ok: boolean }>(`SELECT pg_try_advisory_lock($1) AS ok`, [CHAVE_TRAVA])
      ).rows[0].ok;
      if (travou || esperado >= limite) break;
      await new Promise((r) => setTimeout(r, passoMs));
      esperado += passoMs;
    }
    if (!travou) return { obtida: false };
    return { obtida: true, valor: await fn() };
  } finally {
    if (travou)
      await cliente.query(`SELECT pg_advisory_unlock($1)`, [CHAVE_TRAVA]).catch(() => undefined);
    cliente.release();
  }
}
