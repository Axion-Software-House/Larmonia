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
