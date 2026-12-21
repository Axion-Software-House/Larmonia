// Matriz MIL da Jornada: a disciplina do Emusys ("Piano Individual") encontra
// a matriz conferida publicada pelo instrumento ("Piano").
import { test } from "node:test";
import assert from "node:assert/strict";
import { instrumentoDaDisciplina } from "../src/server/servicos/matrizes.ts";

test("instrumento da disciplina: tira só o sufixo da modalidade individual", () => {
  assert.equal(instrumentoDaDisciplina("Piano Individual"), "Piano");
  assert.equal(instrumentoDaDisciplina("Violão  Individual "), "Violão");
  assert.equal(instrumentoDaDisciplina("Canto individual"), "Canto");
  assert.equal(instrumentoDaDisciplina("Teclado Ind"), "Teclado");
  assert.equal(instrumentoDaDisciplina("Teclado Ind."), "Teclado");
  assert.equal(instrumentoDaDisciplina("Bateria"), "Bateria");
  assert.equal(instrumentoDaDisciplina("Guitarra"), "Guitarra");
  assert.equal(instrumentoDaDisciplina("Individual"), "Individual", "nome só com a palavra fica como está");
});
