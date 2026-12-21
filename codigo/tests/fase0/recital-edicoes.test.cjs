// CT-11 (VT-12) · Edições do Recital: criar, realizar, encerrar e retificar.
// Critério de aceite (CA v1.6): retificação em edição encerrada mantém
// "encerrada" e os valores anteriores no histórico; sem justificativa, E-VAL.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

test("CT-11 · ciclo da edição: preparação → realizada → encerrada; retificação não reabre", () => {
  const h = createHarness();
  const ed = h.load("src/domain/recital-editions.ts");
  let s = ed.createEdition(h.state, { name: "Recital Larmonia 2027", period: "Outubro de 2027", place: "Sala A" }, "Coordenação");
  assert.throws(() => ed.createEdition(s, { name: "Recital Larmonia 2027", period: "", place: "" }, "C"), /Já existe/, "nova edição não sobrescreve");
  const get = () => ed.editionByName(s, "Recital Larmonia 2027");
  assert.equal(get().state, "Em preparação");
  assert.throws(() => ed.updateEdition(s, get(), { period: "", place: "", action: "Encerrar edição" }, "C"), /realizada/);
  s = ed.updateEdition(s, get(), { period: "", place: "", action: "Registrar realização" }, "C");
  assert.equal(get().state, "Realizada");
  s = ed.updateEdition(s, get(), { period: "", place: "", action: "Encerrar edição" }, "C");
  assert.equal(get().state, "Encerrada");
  assert.throws(() => ed.updateEdition(s, get(), { period: "Novembro", place: "", action: "Salvar alterações" }, "C"), /não aceita alteração comum/);
  assert.throws(() => ed.rectifyEdition(s, get(), { period: "Novembro", place: "", justification: " " }, "C"), /justificativa/);
  s = ed.rectifyEdition(s, get(), { period: "Novembro de 2027", place: "Sala A", justification: "Data corrigida" }, "Coordenação");
  const e = get();
  assert.equal(e.state, "Encerrada", "a retificação não reabre");
  assert.equal(e.period, "Novembro de 2027");
  assert.equal(e.rectifications.at(-1).before.period, "Outubro de 2027", "valores anteriores preservados");
  assert.equal(e.rectifications.at(-1).kind, "Retificação posterior ao encerramento");
  assert.ok(ed.isEditionClosed(s, "Recital Larmonia 2027"));
});

test("CT-11 · edição fixa anterior continua visível e passa a ser gravada na primeira alteração", () => {
  const h = createHarness();
  const ed = h.load("src/domain/recital-editions.ts");
  const legacy = ed.editionByName(h.state, "Recital Larmonia 2026");
  assert.ok(legacy && legacy.legacy);
  const s = ed.updateEdition(h.state, legacy, { period: legacy.period, place: legacy.place, action: "Registrar realização" }, "C");
  const saved = ed.editionByName(s, "Recital Larmonia 2026");
  assert.equal(saved.state, "Realizada");
  assert.ok(!saved.legacy);
  assert.equal(ed.editionsOf(s).filter((e) => e.name === "Recital Larmonia 2026").length, 1, "sem duplicar");
});

test("C-12 · sem edição registrada no servidor: nenhuma edição fixa de demonstração", () => {
  const h = createHarness();
  h.api["/api/coordenacao/recital/edicoes/"] = [];
  h.api["/api/coordenacao/indicacoes/"] = [];
  h.api["/api/recital/apresentacoes/"] = [];
  const html = h.render("C-12", "");
  assert.match(html, /Nenhuma edição registrada/);
  assert.match(html, /Gerenciar edições/);
  assert.ok(!html.includes("Recital Larmonia 2026"), "sem o nome fixo do protótipo");
});
