// CT-12 (VT-13) · Marco consolidado de evolução musical na P-13.
// Critério de aceite (CA v1.6): validação com três conteúdos alterados gera um
// único marco com os três; avaliação sem mudança não gera marco; repetição da
// validação não duplica; nenhum nível geral calculado.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

function scenario() {
  const h = createHarness();
  const m = h.load("src/domain/milestones.ts");
  const p = h.fixture.people.find((x) => x.id === "helena-v");
  const v1 = { version: 1, date: "2026-08-01", author: "Prof(a) Marina Alves", contents: { "0-1-0": { state: "Em desenvolvimento" }, "0-1-1": { state: "Em desenvolvimento" }, "0-2-0": { state: "Em desenvolvimento" } }, previous: null };
  const v2 = { version: 2, date: "2026-09-01", author: "Prof(a) Marina Alves", contents: { "0-1-0": { state: "Alcançado" }, "0-1-1": { state: "Consolidado" }, "0-2-0": { state: "Alcançado" } }, previous: v1 };
  const v3 = { version: 3, date: "2026-09-10", author: "Prof(a) Marina Alves", contents: v2.contents, previous: v2 };
  return { h, m, p, v1, v2, v3 };
}
const cycle = (id, version, at) => ({ id, kind: "Revisão do mapa", tasks: [{ id: "t-" + id, pid: "helena-v", kind: "Revisão do mapa", review: { state: "Concluído", version, at, author: "Coordenação Teste" } }] });

test("CT-12 · validação com três conteúdos alterados gera um único marco com os três", () => {
  const { h, m, p, v1, v2 } = scenario();
  h.state.maps["helena-v"] = v2;
  h.state.coordination = { ...h.state.coordination, cycles: [cycle("c1", 1, "2026-08-02"), cycle("c2", 2, "2026-09-02")] };
  const out = m.consolidatedMilestones(h.state, p);
  assert.equal(out.length, 1, "um marco (a primeira validação é a base)");
  assert.equal(out[0].changes.length, 3);
  assert.deepEqual(out[0].changes.map((c) => [c.before, c.after]), [["Em desenvolvimento", "Alcançado"], ["Em desenvolvimento", "Consolidado"], ["Em desenvolvimento", "Alcançado"]]);
  assert.equal(out[0].author, "Coordenação Teste");
  assert.ok(!("level" in out[0]) && !("overall" in out[0]), "sem nível geral do aluno");
  assert.ok(v1);
});

test("CT-12 · validação sem mudança não gera marco; repetição não duplica", () => {
  const { h, m, p, v3 } = scenario();
  h.state.maps["helena-v"] = v3;
  h.state.coordination = { ...h.state.coordination, cycles: [cycle("c1", 1, "2026-08-02"), cycle("c2", 2, "2026-09-02"), cycle("c2b", 2, "2026-09-03"), cycle("c3", 3, "2026-09-11")] };
  const out = m.consolidatedMilestones(h.state, p);
  assert.equal(out.length, 1, "v2 gera marco; v2 repetida e v3 sem mudança não geram");
  assert.equal(out[0].version, 2);
});
