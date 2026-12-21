/**
 * BC-D-04 · Trava única das sincronizações com o Emusys.
 *
 * Sincronização manual (botão, automática ao abrir a tela), execução agendada
 * e sincronização disparada por webhook usam a mesma trava: nunca duas ao
 * mesmo tempo (limite de chamadas do fornecedor e gravações concorrentes).
 *
 * A trava é uma linha de `carimbo_conector` com prazo de validade, gravada e
 * solta em comandos avulsos. Não reserva conexão do pool nem depende de
 * sessão do banco. Hotfix 0.6.2: a versão anterior usava trava de sessão
 * (`pg_try_advisory_lock`) numa conexão reservada. Com o pool de produção de
 * uma conexão (`LARMONIA_DB_POOL_MAX=1`), a sincronização esperava por ela
 * mesma até a Vercel cortar a função. Além disso, pelo pooler em modo
 * transação (porta 6543), a trava de sessão não é confiável.
 */
import type pg from "pg";

export const CHAVE_TRAVA = "trava:sincronizacao";
/**
 * Prazo da trava. Maior que o tempo máximo de uma função na Vercel
 * (`maxDuration = 300`): uma execução cortada no meio não deixa a trava presa
 * para sempre, e nenhuma execução viva perde a trava.
 */
export const VALIDADE_TRAVA_SEGUNDOS = 360;

/**
 * Tenta obter a trava. Devolve a ficha (o carimbo gravado, usado para soltar
 * só a própria trava) ou `null` se outra execução a tem dentro do prazo.
 */
export async function tentarTrava(db: pg.Pool): Promise<string | null> {
  const r = await db.query<{ ficha: string }>(
    `INSERT INTO carimbo_conector (chave, em) VALUES ($1, clock_timestamp())
     ON CONFLICT (chave) DO UPDATE SET em = clock_timestamp()
       WHERE carimbo_conector.em <= clock_timestamp() - make_interval(secs => $2::int)
     RETURNING em::text AS ficha`,
    [CHAVE_TRAVA, VALIDADE_TRAVA_SEGUNDOS],
  );
  return r.rows[0]?.ficha ?? null;
}

/** Solta a trava, se ainda for a mesma ficha (não solta a de outra execução). */
export async function soltarTrava(db: pg.Pool, ficha: string): Promise<void> {
  await db.query(
    `UPDATE carimbo_conector SET em = to_timestamp(0)
      WHERE chave = $1 AND em = $2::timestamptz`,
    [CHAVE_TRAVA, ficha],
  );
}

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
  let ficha: string | null = null;
  let esperado = 0;
  for (;;) {
    ficha = await tentarTrava(db);
    if (ficha || esperado >= esperaMaxMs) break;
    await new Promise((r) => setTimeout(r, passoMs));
    esperado += passoMs;
  }
  if (!ficha) return { obtida: false };
  try {
    return { obtida: true, valor: await fn() };
  } finally {
    await soltarTrava(db, ficha).catch(() => undefined);
  }
}
