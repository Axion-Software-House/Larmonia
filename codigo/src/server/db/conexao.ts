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
import { CERTIFICADOS_EMBUTIDOS } from "./certificados.ts";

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
 * Fuso da instituição. O servidor do banco (Supabase) roda em UTC; sem isto,
 * `current_date` entre 21h e 24h de Fortaleza já é o dia seguinte e discorda
 * do dia que o layout mostra. Colunas `date` e `to_char(... AT TIME ZONE
 * 'UTC')` não mudam; só `current_date`, `now()::date` e `timestamptz::text`.
 */
export const FUSO_BANCO = "America/Fortaleza";

/**
 * O parâmetro de inicialização `options` não é aceito por pooler em modo
 * transação (Supavisor/PgBouncer, porta 6543): ali o fuso vem do
 * `SET LOCAL` de `transacao()` e, para leituras avulsas, do fuso do papel
 * (`ALTER ROLE larmonia_app SET timezone`, que exige migração).
 */
export function opcoesPool(url: string): pg.PoolConfig {
  let porta = "";
  let host = "";
  try {
    const u = new URL(url);
    porta = u.port;
    host = u.hostname;
  } catch {
    /* URL inválida: o pg acusa depois */
  }
  const viaPooler = porta === "6543" || /pooler/i.test(host);
  const tls = tlsEmbutido(url);
  const base: pg.PoolConfig = tls
    ? { connectionString: tls.url, ssl: tls.ssl }
    : { connectionString: url };
  return viaPooler ? base : { ...base, options: `-c timezone=${FUSO_BANCO}` };
}

/**
 * `sslmode=verify-full` com `sslrootcert` de uma CA embutida
 * (`certificados.ts`): tira os dois parâmetros da URL e passa a CA pela
 * opção `ssl`, com verificação da cadeia e do nome do servidor (o `pg` usa o
 * host como `servername`), o mesmo que `verify-full`. Os parâmetros têm de
 * sair da URL porque o `pg` deixa a URL prevalecer sobre as opções e leria o
 * arquivo. Qualquer outra URL segue intacta, e o `pg` a trata como antes.
 */
function tlsEmbutido(
  url: string,
): { url: string; ssl: { ca: string; rejectUnauthorized: true } } | undefined {
  const i = url.indexOf("?");
  if (i < 0) return undefined;
  const consulta = url.slice(i + 1);
  const params = new URLSearchParams(consulta);
  const raiz = params.get("sslrootcert");
  if (params.get("sslmode") !== "verify-full" || !raiz) return undefined;
  const ca = CERTIFICADOS_EMBUTIDOS[raiz.replace(/^\.\//, "")];
  if (!ca) return undefined;
  // Remove pelo texto, sem remontar a URL: usuário e senha ficam byte a byte.
  const resto = consulta.split("&").filter((par) => {
    const chave = decodeURIComponent(par.split("=")[0] ?? "");
    return chave !== "sslmode" && chave !== "sslrootcert";
  });
  return {
    url: url.slice(0, i) + (resto.length ? `?${resto.join("&")}` : ""),
    ssl: { ca, rejectUnauthorized: true },
  };
}

/** Pool da aplicação, com o papel `larmonia_app` (DATABASE_URL). */
export function poolAplicacao(url = process.env.DATABASE_URL): pg.Pool {
  if (!url) throw erro("E-TMP", "Banco não configurado.");
  if (!pool) pool = new pg.Pool({ ...opcoesPool(url), max: tamanhoPool() });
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
    await client.query(`SET LOCAL TIME ZONE '${FUSO_BANCO}'`);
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
