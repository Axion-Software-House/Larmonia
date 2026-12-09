import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classificarErro,
  ErroEnvio,
} from "../src/domain/estado-envio.ts";

test("códigos padronizados do servidor viram o estado do modal", () => {
  assert.equal(classificarErro(new ErroEnvio("E-PERM")), "E-PERM");
  assert.equal(classificarErro(new ErroEnvio("E-VER")), "E-VER");
  assert.equal(classificarErro(new ErroEnvio("E-TMP")), "E-TMP");
  assert.equal(classificarErro(new ErroEnvio("E-DUP")), "E-DUP");
  // Corpo da resposta da API ({ codigo, mensagem }).
  assert.equal(classificarErro({ codigo: "E-VER", mensagem: "x" }), "E-VER");
});

test("status HTTP sem código também é traduzido", () => {
  assert.equal(classificarErro({ status: 403 }), "E-PERM");
  assert.equal(classificarErro({ status: 409 }), "E-VER");
  assert.equal(classificarErro({ status: 503 }), "E-TMP");
});

test("falha de rede vira sem conexão", () => {
  assert.equal(classificarErro(new TypeError("Failed to fetch")), "offline");
});

test("validação da tela (E-VAL e erros sem código) fica no formulário", () => {
  assert.equal(classificarErro(new Error("Conclua a revisão.")), null);
  assert.equal(classificarErro(new ErroEnvio("E-VAL")), null);
  assert.equal(classificarErro({ status: 400 }), null);
  assert.equal(classificarErro(null), null);
});
