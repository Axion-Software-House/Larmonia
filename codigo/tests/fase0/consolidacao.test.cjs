// Fase 0 · Consolidação das regras duplicadas (DV-04).
// Compara o resultado de cada caminho de interface com a definição única em
// src/domain/shared-rules.ts, com as mesmas entradas. Campos voláteis (id, at,
// edited) são normalizados. Executado antes e depois da troca nos componentes.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const norm = (x) => JSON.parse(JSON.stringify(x, (k, v) => (["id", "at", "edited"].includes(k) ? "*" : v)));
const MARINA = "Prof(a) Marina Alves";

test("DV-04 · ESC-04 envio do relatório: caminho da P-09 = submitReport", async () => {
  // F2 (09/12/2026, migração autorizada pelo responsável): a regra única do
  // envio está no servidor (enviarRelatorio, tests/fase1/relatorio-ciclos.test.ts).
  // A P-09 não aplica regra própria: só envia os blocos, na ordem oficial.
  const h = createHarness();
  const pedagogy = h.load("src/data/pedagogy.json");
  const J = "00000000-0000-4000-8000-0000000000a1";
  const base = h.stubJornada(J);
  h.api[base + "relatorio/"] = {
    jornadaId: J, situacao: "Ajustes solicitados", situacaoNaFila: "", etapaRetificacao: null, versao: 2, versaoConteudo: 1,
    blocos: ["", "", "", "", ""], ajuste: null, mensagem: null,
    versoes: [{ versaoConteudo: 1, blocos: ["", "", "", "", ""], retificacao: false, autorNome: MARINA, data: "2026-12-01" }],
    decisoes: [], retificacoes: [], entregas: [],
  };
  const v = { r0: "a", r1: "b", r2: "c", r3: "d", r4: "e" };
  h.render("P-09", J);
  await h.form("report:" + J).onSubmit(v);
  assert.deepEqual(h.sent[0].corpo.blocos, pedagogy.reportLabels.map((_, i) => v["r" + i]));
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../src/features/professor/records.tsx"), "utf8");
  const teacher = src.slice(src.indexOf("function TeacherReport("), src.indexOf("function CoordinationReport("));
  assert.ok(!/submitReport|submitRectification/.test(teacher), "a P-09 não grava pela regra do navegador");
});

test("DV-04 · ESC-05 decisão sobre relatório: caminho da C-07 = decideReport (aprovar e ajustar)", () => {
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  const pedagogy = h.load("src/data/pedagogy.json");
  // F2 (migração autorizada): a P-09 envia ao servidor; a C-07 segue no estado
  // de demonstração, então o envio entra pela regra única (submitReport).
  h.state = rules.submitReport(h.state, "helena-v", h.state.professor.reports["helena-v"], { r0: "a", r1: "b", r2: "c", r3: "d" }, { labels: pedagogy.reportLabels, author: MARINA, today: "2026-09-14" });
  const old = h.state.professor.reports["helena-v"];
  for (const v of [{ action: "Aprovar esta versão", block: "Bloco", comment: "" }, { action: "Solicitar ajuste", block: "Bloco", comment: "Detalhar" }]) {
    h.render("C-07", "helena-v");
    const f = h.forms.find((x) => String(x.id).includes("helena-v"));
    const ui = f.onSave(h.state, v);
    const author = ui.professor.reports["helena-v"].decisions.at(-1).author;
    const shared = rules.decideReport(h.state, "helena-v", old, v, author);
    assert.deepEqual(norm(ui), norm(shared));
  }
});

test("DV-04 · ESC-08 observação MISA: P-16 (com dimensões) e P-08 IM (sem dimensões) = saveMisaObservation", async () => {
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  const child = h.fixture.people.find((p) => /IM[123]/.test(p.nucleus));
  const v = { date: "2026-09-14", text: "Observação", support: "Apoio", dimensions: "Som", next: "Convite" };
  // P-16 · F2 (migração autorizada): a P-16 envia ao servidor, que aplica a
  // mesma regra (registrarObservacaoMisa, tests/fase1/misa-marco.test.ts),
  // com as dimensões MISA filtradas na tela.
  const { EvolutionView, misa } = h.load("src/features/professor/evolution-view.tsx");
  const J = "00000000-0000-4000-8000-0000000000a9";
  h.stubJornada(J, { etapa: child.nucleus.match(/IM[123]/)[0], nucleoNome: "KIDS" });
  h.forceEditing = "0";
  h.renderComponent(EvolutionView, { personId: J });
  const f16 = h.forms.find((x) => String(x.id).startsWith("evolution:"));
  await f16.onSubmit(v);
  const dims = String(v.dimensions).split(",").map((x) => x.trim()).filter((x) => misa.some((m) => m.key === x));
  const c16 = h.sent.at(-1).corpo;
  assert.deepEqual([c16.descricao, c16.mediacao, c16.proximoConvite, c16.dimensoes], [v.text, v.support, v.next, dims]);
  // Mesmo registro pela regra única, para seguir conferindo o caminho da P-08.
  const ref0 = h.load("src/data/pedagogy.json").im[child.nucleus.match(/IM[123]/)[0]].refs[0];
  const ui16 = rules.saveMisaObservation(h.state, v, { personId: child.id, stage: child.nucleus.match(/IM[123]/)[0], reference: ref0, old: undefined, author: MARINA, today: "2026-09-14", dimensions: dims });
  const rec16 = ui16.professor.approved.evolution.find((r) => r.text === "Observação");
  assert.deepEqual(rec16.dimensions, dims);
  // P-08 (Jornada IM): componente Evolution do mapa
  const { Evolution } = h.load("src/features/professor/learning.tsx");
  h.renderComponent(Evolution, { personId: child.id });
  const f08 = h.forms.find((x) => String(x.id).startsWith("evolution:"));
  assert.ok(f08, "formulário MISA no caminho da P-08");
  const ui08 = f08.onSave(h.state, v);
  const rec08 = ui08.professor.approved.evolution.find((r) => r.text === "Observação");
  assert.equal(rec08.dimensions, undefined, "caminho P-08 não registra dimensões (diferença preservada)");
  const sh08 = rules.saveMisaObservation(h.state, v, { personId: child.id, stage: rec08.stage, reference: rec08.reference, old: undefined, author: MARINA, today: "2026-09-14" });
  assert.deepEqual(norm(ui08), norm(sh08));
  // Edição pelo caminho P-08 de uma observação criada na P-16: dimensões preservadas (spread), versão sem elas.
  h.state = ui16;
  const created = rec16;
  const ed = rules.saveMisaObservation(h.state, { ...v, text: "Editada" }, { personId: child.id, stage: created.stage, reference: created.reference, old: created, author: MARINA, today: "2026-09-14" });
  const after = ed.professor.approved.evolution.find((r) => r.id === created.id);
  assert.deepEqual(after.dimensions, created.dimensions, "dimensões atuais mantidas");
  assert.equal(after.versions[0].dimensions, undefined, "registrado: versão anterior perde dimensões nesse caminho");
});

test("DV-04 · ESC-15 disponibilidade: caminho do mural (P-01) = setAvailability", () => {
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  const { ParticipationProgramming } = h.load("src/components/organisms/mural.tsx");
  assert.ok(ParticipationProgramming, "componente do mural");
  h.renderComponent(ParticipationProgramming, {});
  const b = h.button(/Posso participar/);
  assert.ok(b, "ação de disponibilidade no mural");
  const before = h.state;
  b.onClick();
  const key = Object.keys(h.state.availability).find((k) => h.state.availability[k] !== before.availability[k]);
  assert.ok(key, "uma oferta recebeu disponibilidade");
  assert.deepEqual(h.state, rules.setAvailability(before, key, "Disponível"));
});

test("DV-04 · ESC-51 recuperação de acesso: caminho ativo (S-04) não grava o e-mail como registro (D1)", () => {
  const h = createHarness();
  const src = require("node:fs").readFileSync(require("node:path").join(require("./harness.cjs").ROOT, "src/features/access/access.tsx"), "utf8");
  const body = src.slice(src.indexOf("export function RecoveryScreen"));
  const send = body.slice(body.indexOf("const send"), body.indexOf("const reset"));
  assert.ok(!send.includes("saveRecord"), "envio do pedido não grava registro institucional com o e-mail");
  assert.ok(send.includes("emailOk"), "formato do e-mail continua validado");
  void h;
});
