// Preparação de banco gerenciado (Supabase) para o Portal Larmonia.
//
// Autorização: informada pelo responsável pelo projeto em 02/12/2026 (ver
// docs/COMPATIBILIDADE-BANCO-GERENCIADO.md). Só esquema: NENHUM dado é
// carregado (a carga fictícia nunca roda em produção).
//
// Segredos: lidos de um arquivo fora do Git (padrão `.env.supabase`). Nenhuma
// senha ou URL é impressa. As senhas dos papéis do Portal são geradas aqui,
// aleatórias, e gravadas só no arquivo, para a gestão técnica levar ao cofre.
//
// Uso (em codigo/):
//   node tools/banco-gerenciado.mjs <ação> [--arquivo .env.supabase]
// Ações:
//   diagnostico  versão, permissões do usuário administrador e estado do esquema
//   papeis       cria larmonia_migracao, larmonia_app e larmonia_auditoria e
//                grava DATABASE_URL_MIGRACAO e DATABASE_URL no arquivo
//   isolar       tira da API de dados do Supabase o acesso ao esquema public
//   ensaio       aplica todas as migrações numa transação e DESFAZ (prova)
//   conferir     depois do `prisma migrate deploy`: migrações, donos e
//                ausência de acesso dos papéis da API do Supabase
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pg from "pg";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { arquivo: { type: "string", default: ".env.supabase" } },
});
const ARQUIVO = values.arquivo;
const PAPEIS_API = ["anon", "authenticated", "service_role"];

function lerArquivo() {
  const env = {};
  for (const linha of readFileSync(ARQUIVO, "utf8").split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

function exigir(env, nome) {
  if (!env[nome]) throw new Error(`Defina ${nome} em ${ARQUIVO}.`);
  return env[nome];
}

/** Monta a URL de um papel a partir da URL administrativa, sem imprimi-la. */
function urlDoPapel(admin, papel, senha, porta) {
  const u = new URL(admin);
  // No pooler do Supabase o usuário é `<papel>.<ref do projeto>`.
  const ponto = decodeURIComponent(u.username).indexOf(".");
  const sufixo = ponto >= 0 ? decodeURIComponent(u.username).slice(ponto) : "";
  u.username = encodeURIComponent(papel + sufixo);
  u.password = encodeURIComponent(senha);
  if (porta) u.port = String(porta);
  return u.toString();
}

async function comCliente(url, fn) {
  // Banco de produção: só com TLS e certificado conferido pela CA do
  // Supabase (sem isso o pooler aceita conexão sem criptografia).
  const p = new URL(url).searchParams;
  if (p.get("sslmode") !== "verify-full" || !p.get("sslrootcert"))
    throw new Error("A URL precisa de sslmode=verify-full&sslrootcert=<CA do Supabase>.");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

const valor = async (c, sql, p = []) => (await c.query(sql, p)).rows;

async function diagnostico(env) {
  const admin = exigir(env, "LARMONIA_SUPABASE_URL_ADMIN");
  const host = new URL(admin).hostname;
  return comCliente(admin, async (c) => {
    const [v] = await valor(c, "SELECT current_user AS usuario, current_database() AS banco, current_setting('server_version') AS versao");
    const [r] = await valor(c, "SELECT rolcreaterole AS cria_papeis, rolsuper AS superusuario FROM pg_roles WHERE rolname = current_user");
    const [s] = await valor(c, "SELECT pg_get_userbyid(nspowner) AS dono_public FROM pg_namespace WHERE nspname = 'public'");
    const tabelas = await valor(c, "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY 1");
    const papeis = await valor(c, "SELECT rolname FROM pg_roles WHERE rolname LIKE 'larmonia_%' ORDER BY 1");
    return {
      host,
      ...v,
      ...r,
      ...s,
      tabelas_em_public: tabelas.map((t) => t.tablename),
      papeis_larmonia: papeis.map((p) => p.rolname),
    };
  });
}

/**
 * A API de dados do Supabase não alcança o Portal (regra 9: autorização
 * sempre no servidor). No PostgreSQL 15+ o esquema public dá USAGE a PUBLIC
 * por padrão; o contêiner local já revoga (docker/postgres/init/01-papeis.sh).
 * Os papéis do Portal, postgres e service_role mantêm USAGE explícito.
 * Reversível: GRANT USAGE ON SCHEMA public TO PUBLIC (e a anon, authenticated).
 */
async function isolarDaApi(c) {
  await c.query("REVOKE ALL ON SCHEMA public FROM anon, authenticated");
  await c.query("REVOKE ALL ON SCHEMA public FROM PUBLIC");
}

async function isolar(env) {
  const admin = exigir(env, "LARMONIA_SUPABASE_URL_ADMIN");
  return comCliente(admin, async (c) => {
    await isolarDaApi(c);
    return { isolado: true };
  });
}

async function papeis(env) {
  const admin = exigir(env, "LARMONIA_SUPABASE_URL_ADMIN");
  if (env.DATABASE_URL_MIGRACAO || env.DATABASE_URL)
    throw new Error(`${ARQUIVO} já tem DATABASE_URL*. Nada foi feito.`);
  const senhaMig = randomBytes(24).toString("base64url");
  const senhaApp = randomBytes(24).toString("base64url");
  await comCliente(admin, async (c) => {
    const existentes = await valor(c, "SELECT rolname FROM pg_roles WHERE rolname LIKE 'larmonia_%'");
    if (existentes.length)
      throw new Error(`Papéis já existem (${existentes.map((r) => r.rolname).join(", ")}). Nada foi feito.`);
    await c.query("BEGIN");
    try {
      // Senhas como literais: CREATE ROLE não aceita parâmetros.
      const lit = (s) => `'${s.replace(/'/g, "''")}'`;
      await c.query(`CREATE ROLE larmonia_migracao LOGIN PASSWORD ${lit(senhaMig)}`);
      await c.query(`CREATE ROLE larmonia_app LOGIN PASSWORD ${lit(senhaApp)}`);
      await c.query("CREATE ROLE larmonia_auditoria NOLOGIN");
      // O papel de migração transfere a função de auditoria (migração F1.2).
      await c.query("GRANT larmonia_auditoria TO larmonia_migracao");
      // O esquema public continua do Supabase; o papel de migração cria nele
      // e repassa CREATE ao larmonia_auditoria (por isso GRANT OPTION).
      await c.query("GRANT USAGE, CREATE ON SCHEMA public TO larmonia_migracao WITH GRANT OPTION");
      await isolarDaApi(c);
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    }
  });
  const pooler = new URL(admin).hostname.endsWith("pooler.supabase.com");
  appendFileSync(
    ARQUIVO,
    [
      "",
      "# Gerado por tools/banco-gerenciado.mjs. Levar ao cofre e apagar daqui.",
      `DATABASE_URL_MIGRACAO=${urlDoPapel(admin, "larmonia_migracao", senhaMig)}`,
      // Aplicação: pooler em modo transação (6543) quando for o pooler.
      `DATABASE_URL=${urlDoPapel(admin, "larmonia_app", senhaApp, pooler ? 6543 : undefined)}`,
      "",
    ].join("\n"),
  );
  return { criados: ["larmonia_migracao", "larmonia_app", "larmonia_auditoria"], gravado_em: ARQUIVO };
}

async function ensaio(env) {
  const url = exigir(env, "DATABASE_URL_MIGRACAO");
  return comCliente(url, async (c) => {
    const resultado = [];
    await c.query("BEGIN");
    try {
      for (const nome of readdirSync("prisma/migrations").filter((n) => /^\d{14}_/.test(n)).sort()) {
        await c.query(readFileSync(join("prisma/migrations", nome, "migration.sql"), "utf8"));
        resultado.push(nome);
      }
      return { aplicaveis: resultado, observacao: "Ensaio desfeito (ROLLBACK). Nada foi gravado." };
    } catch (e) {
      throw new Error(`Ensaio falhou depois de ${resultado.length} migração(ões): ${e.message}`);
    } finally {
      await c.query("ROLLBACK");
    }
  });
}

async function conferir(env) {
  const admin = exigir(env, "LARMONIA_SUPABASE_URL_ADMIN");
  return comCliente(admin, async (c) => {
    const migracoes = await valor(c, "SELECT migration_name, finished_at IS NOT NULL AS concluida FROM _prisma_migrations ORDER BY 1");
    const tabelas = await valor(c, "SELECT tablename, tableowner FROM pg_tables WHERE schemaname = 'public' ORDER BY 1");
    const [f] = await valor(c, "SELECT pg_get_userbyid(proowner) AS dono FROM pg_proc WHERE proname = 'registrar_auditoria'");
    const acessoApi = await valor(
      c,
      `SELECT grantee, table_name, privilege_type FROM information_schema.role_table_grants
        WHERE table_schema = 'public' AND grantee = ANY($1) ORDER BY 1, 2`,
      [PAPEIS_API],
    );
    const usoEsquema = await valor(
      c,
      "SELECT r AS papel, has_schema_privilege(r, 'public', 'USAGE') AS usa_public FROM unnest($1::text[]) r",
      [["anon", "authenticated"]],
    );
    // registrar_auditoria é SECURITY DEFINER e, por padrão do PostgreSQL,
    // executável por PUBLIC. A API não pode alcançá-la: sem USAGE no esquema,
    // a chamada é recusada antes de chegar à função.
    const chamaAuditoria = await valor(
      c,
      `SELECT r AS papel,
              has_schema_privilege(r, 'public', 'USAGE')
              AND has_function_privilege(r, 'public.registrar_auditoria(uuid,text,text,text,integer,integer,text,jsonb)', 'EXECUTE') AS alcanca
         FROM unnest($1::text[]) r`,
      [["anon", "authenticated"]],
    );
    return {
      migracoes,
      api_alcanca_registrar_auditoria: chamaAuditoria,
      total_tabelas: tabelas.length,
      tabelas_fora_do_papel_de_migracao: tabelas.filter((t) => t.tableowner !== "larmonia_migracao").map((t) => t.tablename),
      dono_registrar_auditoria: f?.dono ?? null,
      acesso_da_api_supabase_nas_tabelas: acessoApi,
      uso_do_esquema_pela_api: usoEsquema,
    };
  });
}

const acoes = { diagnostico, papeis, isolar, ensaio, conferir };
try {
  const acao = acoes[positionals[0]];
  if (!acao) throw new Error("Ação desconhecida. Veja o cabeçalho do arquivo.");
  console.log(JSON.stringify(await acao(lerArquivo()), null, 2));
} catch (e) {
  // Mensagens do pg não trazem a senha; mesmo assim, nunca imprimimos URLs.
  console.error("Falha:", e.message);
  process.exitCode = 1;
}
