/**
 * Conexão com o PostgreSQL e transações da camada de serviços (F1.2).
 *
 * TEMPORÁRIO: acesso pelo driver `pg`, porque o motor do Prisma não pôde ser
 * baixado no ambiente isolado (autorização da Direção, 23/11/2026). O Prisma
 * continua sendo a ferramenta oficial; os serviços dependem apenas da
 * interface `Executor`, para que a troca pelo cliente Prisma
 * (`$transaction` com `$queryRaw`, ou consultas tipadas) fique restrita a
 * este arquivo e aos serviços, sem tocar nas telas.
 *
 * Somente servidor: nunca importar em componente de cliente.
 */
import pg from "pg";
import { erro } from "../erros.ts";
import { CA_SUPABASE_2021, NOME_ARQUIVO_CA_SUPABASE } from "./ca-supabase.ts";

export interface Executor {
  query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    sql: string,
    params?: unknown[],
  ): Promise<pg.QueryResult<T>>;
}

let pool: pg.Pool | undefined;

/**
 * Tamanho do pool. Neutro quanto ao provedor: no contêiner local o padrão
 * (5) basta; num banco gerenciado com pooler (ex.: Supabase/Supavisor, modo
 * transação) usa-se um valor pequeno por instância. SSL vai na própria URL
 * (`sslmode`, `sslrootcert`), sem código específico de provedor.
 * Ver docs/COMPATIBILIDADE-BANCO-GERENCIADO.md.
 */
export function tamanhoPool(valor = process.env.LARMONIA_DB_POOL_MAX): number {
  if (valor === undefined || valor === "") return 5;
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1 || n > 50)
    throw erro("E-TMP", "LARMONIA_DB_POOL_MAX deve ser inteiro de 1 a 50.");
  return n;
}

/**
 * Configuração do `pg` a partir da URL. Quando a URL aponta, em
 * `sslrootcert`, para a CA pública do banco gerenciado, a CA vem do código
 * (ca-supabase.ts) em vez do arquivo: o Proxy do Next roda num pacote sem a
 * pasta certs/. A verificação continua completa (cadeia e nome do servidor),
 * como em `sslmode=verify-full`. Qualquer outra URL segue sem mudança.
 */
export function configuracaoConexao(url: string): pg.PoolConfig {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { connectionString: url };
  }
  const raiz = u.searchParams.get("sslrootcert") ?? "";
  if (raiz.split(/[\\/]/).pop() !== NOME_ARQUIVO_CA_SUPABASE) return { connectionString: url };
  u.searchParams.delete("sslrootcert");
  u.searchParams.delete("sslmode");
  return {
    connectionString: u.toString(),
    ssl: { ca: CA_SUPABASE_2021, rejectUnauthorized: true },
  };
}

/** Pool da aplicação, com o papel `larmonia_app` (DATABASE_URL). */
export function poolAplicacao(url = process.env.DATABASE_URL): pg.Pool {
  if (!url) throw erro("E-TMP", "Banco não configurado.");
  if (!pool) pool = new pg.Pool({ ...configuracaoConexao(url), max: tamanhoPool() });
  return pool;
}

export async function encerrarPool() {
  await pool?.end();
  pool = undefined;
}

/**
 * Executa `fn` numa transação. Qualquer erro desfaz tudo (gravação e
 * auditoria juntas). Nível READ COMMITTED com bloqueio explícito das linhas
 * versionadas (SELECT ... FOR UPDATE) nos serviços.
 */
export async function transacao<T>(
  db: pg.Pool,
  fn: (tx: Executor) => Promise<T>,
): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const r = await fn(client);
    await client.query("COMMIT");
    return r;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw e;
  } finally {
    client.release();
  }
}
