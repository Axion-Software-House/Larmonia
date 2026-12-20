/**
 * Conexão neutra quanto ao provedor: tamanho do pool configurável
 * (docs/COMPATIBILIDADE-BANCO-GERENCIADO.md). Não abre conexão.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";
import { opcoesPool, tamanhoPool } from "../src/server/db/conexao.ts";
import { CERTIFICADOS_EMBUTIDOS } from "../src/server/db/certificados.ts";
import { ErroServico } from "../src/server/erros.ts";

test("pool · padrão 5 quando não configurado", () => {
  assert.equal(tamanhoPool(undefined), 5);
  assert.equal(tamanhoPool(""), 5);
});

test("pool · aceita inteiro de 1 a 50", () => {
  assert.equal(tamanhoPool("1"), 1);
  assert.equal(tamanhoPool("50"), 50);
});

test("pool · recusa valor inválido com E-TMP", () => {
  for (const v of ["0", "51", "2.5", "abc", "-1"])
    assert.throws(
      () => tamanhoPool(v),
      (e: unknown) => e instanceof ErroServico && e.codigo === "E-TMP",
      v,
    );
});

// Hotfix 0.6.1: o Proxy roda na Vercel sem a pasta certs/; a CA embutida
// evita a leitura do arquivo (src/server/db/certificados.ts).

const ARQUIVO_CA = "certs/supabase-prod-ca-2021.crt";
const URL_POOLER =
  "postgresql://larmonia_app.ref:s%40nha%2Fx@aws-0-us.pooler.supabase.com:6543/postgres" +
  `?sslmode=verify-full&sslrootcert=${ARQUIVO_CA}&pgbouncer=true`;

test("pool · CA embutida é idêntica ao arquivo versionado", () => {
  assert.equal(
    CERTIFICADOS_EMBUTIDOS[ARQUIVO_CA],
    readFileSync(new URL(`../${ARQUIVO_CA}`, import.meta.url), "utf8"),
  );
});

test("pool · verify-full com CA embutida não lê arquivo e verifica o servidor", () => {
  const o = opcoesPool(URL_POOLER);
  assert.equal(
    o.connectionString,
    "postgresql://larmonia_app.ref:s%40nha%2Fx@aws-0-us.pooler.supabase.com:6543/postgres?pgbouncer=true",
  );
  assert.deepEqual(o.ssl, {
    ca: CERTIFICADOS_EMBUTIDOS[ARQUIVO_CA],
    rejectUnauthorized: true,
  });
  assert.equal(o.options, undefined);
  // Numa pasta sem certs/, montar o cliente não pode tentar abrir o arquivo.
  const antes = process.cwd();
  const vazia = mkdtempSync(join(tmpdir(), "larmonia-sem-certs-"));
  try {
    process.chdir(vazia);
    const c = new pg.Client(o) as unknown as {
      ssl: unknown;
      user: string;
      password: string;
      host: string;
    };
    assert.deepEqual(c.ssl, o.ssl);
    assert.equal(c.user, "larmonia_app.ref");
    assert.equal(c.password, "s@nha/x");
    assert.equal(c.host, "aws-0-us.pooler.supabase.com");
  } finally {
    process.chdir(antes);
    rmSync(vazia, { recursive: true, force: true });
  }
});

test("pool · URL sem CA embutida segue intacta", () => {
  for (const url of [
    "postgresql://u:p@localhost:54329/larmonia",
    "postgresql://u:p@db.x.co:5432/p?sslmode=verify-full&sslrootcert=/outra/ca.crt",
    `postgresql://u:p@db.x.co:5432/p?sslmode=require&sslrootcert=${ARQUIVO_CA}`,
  ]) {
    const o = opcoesPool(url);
    assert.equal(o.connectionString, url);
    assert.equal(o.ssl, undefined);
  }
});
