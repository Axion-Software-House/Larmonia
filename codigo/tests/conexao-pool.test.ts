/**
 * Conexão neutra quanto ao provedor: tamanho do pool configurável
 * (docs/COMPATIBILIDADE-BANCO-GERENCIADO.md). Não abre conexão.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { tamanhoPool } from "../src/server/db/conexao.ts";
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

test("conexão · CA do banco gerenciado vem do código, com verificação completa", async () => {
  const { configuracaoConexao } = await import("../src/server/db/conexao.ts");
  const { CA_SUPABASE_2021 } = await import("../src/server/db/ca-supabase.ts");
  const c = configuracaoConexao(
    "postgresql://u:s@exemplo.invalid:6543/postgres?sslmode=verify-full&sslrootcert=certs/supabase-prod-ca-2021.crt&pgbouncer=true",
  );
  assert.deepEqual(c.ssl, { ca: CA_SUPABASE_2021, rejectUnauthorized: true });
  assert.ok(!c.connectionString?.includes("sslrootcert"));
  assert.ok(!c.connectionString?.includes("sslmode"));
  assert.ok(c.connectionString?.includes("pgbouncer=true"));
  assert.match(CA_SUPABASE_2021, /^-----BEGIN CERTIFICATE-----\n[\s\S]+\n-----END CERTIFICATE-----\n$/);
});

test("conexão · outras URLs (banco local) seguem sem mudança", async () => {
  const { configuracaoConexao } = await import("../src/server/db/conexao.ts");
  const url = "postgresql://u:s@localhost:5432/larmonia";
  assert.deepEqual(configuracaoConexao(url), { connectionString: url });
});
