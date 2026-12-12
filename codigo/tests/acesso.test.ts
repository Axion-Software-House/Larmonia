/**
 * F1.3 · S-01 e S-04 ligadas ao servidor de identidade. Domínio e
 * conferências de código, sem navegador nem banco (o servidor está coberto
 * em tests/fase1/identidade.test.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chaveLegivel, destinoAposEntrada, regrasSenha, telaInicial } from "../src/domain/acesso.ts";

test("S-01 · a área inicial vem das competências da conta; sem competência, S-03", () => {
  assert.equal(telaInicial(["professor"]), "P-01");
  assert.equal(telaInicial(["coordenacao"]), "C-01");
  assert.equal(telaInicial(["direcao"]), "D-01");
  assert.equal(telaInicial(["professor", "direcao"]), "D-01");
  assert.equal(telaInicial(["coordenacao", "professor"]), "C-01");
  assert.equal(telaInicial([]), "S-03");
  assert.equal(telaInicial(["perfil-inventado"]), "S-03");
  // A-01 e T-01 a T-04 na V1.0 desde 11/12/2026.
  assert.equal(telaInicial(["atendimento"]), "A-01");
  assert.equal(telaInicial(["tecnico"]), "T-01");
  assert.equal(telaInicial(["tecnico", "professor"]), "P-01");
});

test("S-01/S-04 · regra da senha igual à do servidor (8+, letras e números)", () => {
  const ok = (s: string) => regrasSenha(s).every((r) => r.ok);
  assert.equal(ok("senha123"), true);
  assert.equal(ok("curta1"), false);
  assert.equal(ok("somenteletras"), false);
  assert.equal(ok("12345678"), false);
});

test("Segundo fator · chave do autenticador em grupos de quatro", () => {
  assert.equal(chaveLegivel("ABCDEFGHIJKL"), "ABCD EFGH IJKL");
  assert.equal(chaveLegivel("ABCDE"), "ABCD E");
});

test("S-01 · o usuário não escolhe perfil ao entrar e nada de senha fica no navegador", () => {
  const src = readFileSync("src/features/access/access.tsx", "utf8");
  assert.ok(!/localStorage|sessionStorage/.test(src), "sem armazenamento local de credenciais");
  assert.ok(!/Versão de demonstração|access-areas/.test(src), "sem seletor de perfil");
  assert.ok(src.includes("telaInicial("), "área definida pelas competências");
  const cliente = readFileSync("src/infrastructure/acesso-cliente.ts", "utf8");
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(cliente));
});

test("S-01 · depois da entrada só volta para endereço interno do Portal", () => {
  assert.equal(destinoAposEntrada("/direcao/d-02/?x=1"), "/direcao/d-02/?x=1");
  for (const v of [undefined, "", "https://exemplo.test/", "//exemplo.test/", "/\\exemplo.test", "/login/?voltar=/x", "direcao/d-01/"])
    assert.equal(destinoAposEntrada(v), null, String(v));
});
