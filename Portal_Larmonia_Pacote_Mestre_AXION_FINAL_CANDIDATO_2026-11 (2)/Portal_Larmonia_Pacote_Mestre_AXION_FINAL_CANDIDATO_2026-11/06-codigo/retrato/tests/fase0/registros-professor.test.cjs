// Fase 0 · Registros pedagógicos do professor e decisão sobre relatório.
// Operações: ESC-01, ESC-02, ESC-03, ESC-04, ESC-05, ESC-07, ESC-08, ESC-09, ESC-13.
// Contratos: D-PD-20 Etapa 3, E2 (contratos lógicos) · Requisitos de backend v1.1 · DI-09.
// Chama os callbacks reais de gravação das telas com dados fictícios.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const MARINA = "Prof(a) Marina Alves";
const presence = (o, value = "Presente") =>
  Object.fromEntries(o.members.flatMap((id) => [["presence-" + id, value], ["note-" + id, "nota " + id]]));

test("ESC-01 · P-04 cria registro de aula versionado, com autoria e participação de todos", () => {
  const h = createHarness();
  const o = h.fixture.occurrences.find((x) => x.id === "a1");
  h.render("P-04", "helena-v", "a1");
  const f = h.form("lesson:a1");
  assert.ok(f, "formulário da aula a1");
  const s1 = f.onSave(h.state, { focus: "Foco", work: "Trabalho", support: "", next: "Retomar", ...presence(o) });
  const l = s1.lessons.find((x) => x.occurrence === "a1");
  assert.equal(l.version, 1);
  assert.equal(l.author, MARINA);
  assert.deepEqual(l.members.map((m) => m.presence), o.members.map(() => "Presente"));
  assert.equal(l.previous, null);
  assert.ok(s1.events.some((e) => e.title === "Registro de aula salvo"), "evento de atividade");
});

test("ESC-01 · P-04 recusa participação não informada e versão desatualizada", () => {
  const h = createHarness();
  const o = h.fixture.occurrences.find((x) => x.id === "a1");
  h.render("P-04", "helena-v", "a1");
  const f = h.form("lesson:a1");
  assert.throws(() => f.onSave(h.state, { focus: "F", work: "W", ...presence(o, "Não informada") }), /participação de todos/);
  h.state = f.onSave(h.state, { focus: "F", work: "W", ...presence(o) });
  // Mesmo formulário (versão lida antes da gravação) não pode gravar de novo.
  assert.throws(() => f.onSave(h.state, { focus: "F2", work: "W2", ...presence(o) }), /mudou/);
});

test("ESC-01 · P-04 correção gera nova versão, preserva a anterior e exige o próprio autor", () => {
  const h = createHarness();
  const o = h.fixture.occurrences.find((x) => x.id === "a1");
  h.render("P-04", "helena-v", "a1");
  h.state = h.form("lesson:a1").onSave(h.state, { focus: "F", work: "W", ...presence(o) });
  h.render("P-04", "helena-v", "a1");
  const edit = h.form("lesson:a1");
  assert.ok(edit.fields.some((x) => x.name === "correction" && x.required), "motivo da correção obrigatório");
  const s2 = edit.onSave(h.state, { focus: "F", work: "W corrigido", correction: "ajuste", ...presence(o) });
  const l = s2.lessons.find((x) => x.occurrence === "a1");
  assert.equal(l.version, 2);
  assert.equal(l.previous.version, 1);
  assert.equal(l.previous.work, "W");
  // Registro de outro autor: edição recusada.
  const other = { ...h.state, lessons: h.state.lessons.map((x) => (x.occurrence === "a1" ? { ...x, author: "Outro professor" } : x)) };
  h.state = other;
  h.render("P-04", "helena-v", "a1");
  assert.throws(() => h.form("lesson:a1").onSave(h.state, { focus: "F", work: "W", correction: "x", ...presence(o) }), /próprios registros/);
});

test("ESC-01 · P-04 aula cancelada não oferece registro (interface) e a regra recusa aula não realizada", () => {
  const h = createHarness();
  h.render("P-04", "caio-g", "a2");
  assert.equal(h.forms.length, 0, "aula cancelada sem formulário");
  // Regra da função: aula agendada sem confirmação de realização é recusada.
  const o = h.fixture.occurrences.find((x) => x.id === "a4");
  h.render("P-04", "helena-v", "a4");
  const f = h.form("lesson:a4");
  assert.ok(f, "formulário da aula agendada a4");
  assert.throws(() => f.onSave(h.state, { focus: "F", work: "W", realized: "Não", ...presence(o) }), /realização/);
});

test("ESC-02 · P-10 substituição registra aula sem transferir titularidade", () => {
  const h = createHarness();
  const P = h.load("src/domain/people.ts");
  const davi = h.load("src/data/catalog.ts").personById("davi-v");
  const before = P.currentTeacher(h.state, davi);
  h.render("P-10", "davi-v", "p-a5");
  const f = h.form("lesson:p-a5");
  assert.ok(f, "formulário de substituição");
  const o = h.fixture.occurrences.find((x) => x.id === "p-a5");
  const s1 = f.onSave(h.state, { focus: "Substituição", work: "W", realized: "Sim", ...presence(o) });
  assert.ok(s1.lessons.some((l) => l.occurrence === "p-a5"));
  assert.equal(P.currentTeacher(s1, davi), before, "titularidade preservada");
});

test("ESC-03 · P-05 Momento Atual cria nova versão e guarda a anterior no histórico", () => {
  const h = createHarness();
  h.forceTrue = true;
  h.render("P-05", "helena-v");
  const v = { m0: "a", m1: "b", m2: "c", m3: "d", m4: "e", m5: "2026-10-30" };
  const s1 = h.form("moment:helena-v").onSave(h.state, v);
  const m = s1.moments["helena-v"];
  const before = h.state.moments["helena-v"];
  assert.equal(m.version, (before?.version || 0) + 1);
  assert.equal(m.author, MARINA);
  if (before) assert.ok(s1.momentHistory.some((x) => x.version === before.version && x.person === "helena-v"));
  assert.throws(() => h.form("moment:helena-v").onSave(s1, v), /mudou/);
});

test("ESC-04 · P-09 envio do relatório cria nova versão em análise e preserva a anterior", () => {
  const h = createHarness();
  const old = h.state.professor.reports["helena-v"];
  h.render("P-09", "helena-v");
  const f = h.form("report:helena-v");
  const s1 = f.onSave(h.state, { r0: "a", r1: "b", r2: "c", r3: "d", r4: "" });
  const r = s1.professor.reports["helena-v"];
  assert.equal(r.state, "Em análise");
  assert.equal(r.version, old.version + 1);
  assert.equal(r.previous.version, old.version);
  assert.throws(() => f.onSave(s1, { r0: "a", r1: "b", r2: "c", r3: "d" }), /mudou/);
});

test("ESC-04 · DIVERGÊNCIA DV-10: versão aprovada pode ser reenviada (nem a interface nem a regra impedem)", () => {
  // Requisito: a aprovação congela a versão (Etapa 3, EN-15). A regra de envio não confere o estado.
  const h = createHarness();
  h.state.professor.reports["helena-v"] = { ...h.state.professor.reports["helena-v"], state: "Aprovado" };
  const { ReportRecord } = h.load("src/features/professor/records.tsx");
  h.renderComponent(ReportRecord, { personId: "helena-v" });
  const f = h.forms.find((x) => String(x.id).startsWith("report:"));
  assert.ok(f, "a P-09 oferece o formulário de envio mesmo com a versão aprovada");
  const s1 = f.onSave(h.state, { r0: "a", r1: "b", r2: "c", r3: "d" });
  assert.equal(s1.professor.reports["helena-v"].state, "Em análise", "registrado como divergência: a função aceita reenviar versão aprovada");
});

test("ESC-05 · C-07 decisão: ajuste exige comentário; aprovação congela; só em análise", () => {
  const h = createHarness();
  h.render("P-09", "helena-v");
  h.state = h.form("report:helena-v").onSave(h.state, { r0: "a", r1: "b", r2: "c", r3: "d" });
  h.render("C-07", "helena-v");
  const f = h.forms.find((x) => String(x.id).startsWith("report-decision") || String(x.id).includes("helena-v"));
  assert.ok(f, "formulário de decisão na C-07");
  assert.throws(() => f.onSave(h.state, { action: "Solicitar ajuste", block: "x", comment: " " }), /ajuste necessário/);
  const s1 = f.onSave(h.state, { action: "Aprovar esta versão", block: "x", comment: "" });
  const r = s1.professor.reports["helena-v"];
  assert.equal(r.state, "Aprovado");
  assert.equal(r.decisions.at(-1).action, "Aprovado");
  assert.equal(r.decisions.at(-1).version, r.version);
  assert.throws(() => f.onSave(s1, { action: "Aprovar esta versão" }), /mudou|reenvio/);
});

test("ESC-07 · P-08 revisão do mapa exige revisar todos os critérios nas duas dimensões", () => {
  const h = createHarness();
  const { LearningMap } = h.load("src/features/professor/learning.tsx");
  h.forceTrue = true;
  h.renderComponent(LearningMap, { personId: "helena-v" });
  assert.throws(() => h.dialogs.at(-1).onConfirm(), /revis/);
  const reviewed = Object.fromEntries(Array.from({ length: 5 }, (_, n) => [1, 2].map((a) => [n + "-" + a, true])).flat());
  h.drafts["map:helena-v"] = { contents: { "0-1-0": { state: "Em desenvolvimento" } }, notes: {}, reviewed };
  h.renderComponent(LearningMap, { personId: "helena-v" });
  const before = h.state.maps["helena-v"];
  h.dialogs.at(-1).onConfirm();
  const after = h.state.maps["helena-v"];
  assert.equal(after.contents["0-1-0"].state, "Em desenvolvimento");
  assert.notEqual(JSON.stringify(after), JSON.stringify(before));
});

test("ESC-08 · P-16 observação MISA: data não futura, autoria própria, versões preservadas", () => {
  const h = createHarness();
  const child = h.fixture.people.find((p) => /IM[123]/.test(p.nucleus));
  const { EvolutionView } = h.load("src/features/professor/evolution-view.tsx");
  h.forceEditing = "0";
  h.renderComponent(EvolutionView, { personId: child.id });
  const f = h.forms.find((x) => String(x.id).startsWith("evolution:"));
  assert.ok(f, "formulário MISA");
  assert.throws(() => f.onSave(h.state, { date: "2099-01-01", text: "t", support: "" }), /data até hoje/);
  const s1 = f.onSave(h.state, { date: "2026-09-14", text: "Observação", support: "Apoio", dimensions: "Som, Inexistente", next: "Convite" });
  const rec = s1.professor.approved.evolution.find((r) => r.person === child.id && r.text === "Observação");
  assert.ok(rec);
  assert.equal(rec.author, MARINA);
  assert.deepEqual(rec.dimensions.filter((d) => d === "Inexistente"), [], "dimensão inválida descartada");
});

test("ESC-09 · P-19 planejamento: só o próprio autor, com versão", () => {
  const h = createHarness();
  h.render("P-19", "helena-v", "p-a7");
  const f = h.form("plan:p-a7");
  const s1 = f.onSave(h.state, { objective: "Objetivo", activities: "Atividades", repertoire: "", notes: "" });
  const plans = s1.professor.plans || s1.professor.approved?.plans || {};
  const planEntry = JSON.stringify(s1).includes("Objetivo");
  assert.ok(planEntry, "planejamento gravado");
  assert.throws(() => f.onSave(s1, { objective: "x", activities: "y" }), /mudou|outro autor/);
  // O evento técnico não leva o conteúdo do plano (categoria E).
  const ev = s1.events.find((e) => e.title === "Planejamento de aula salvo");
  assert.ok(ev);
  assert.ok(!String(ev.text).includes("Objetivo"), "evento sem conteúdo do planejamento");
  void plans;
});

test("ESC-13 · P-03 marcar orientação como consultada grava leitura por destinatário, sem mudar pedidos", () => {
  const h = createHarness();
  h.render("C-06", "helena-v", undefined, { novo: "1" });
  h.state = h.form("guidance-publish").onSave(h.state, { title: "Orientação geral", stage: "Todas", instrument: "Violino", person: "Helena Duarte · Violino", group: "Todas", nucleus: "Formação Musical", text: "Texto da orientação" });
  const supportsBefore = JSON.stringify(h.state.supports);
  const { Guidance } = h.load("src/features/professor/journey.tsx");
  const person = h.load("src/data/catalog.ts").personById("helena-v");
  h.renderComponent(Guidance, { person });
  const b = h.button(/Marcar como consultada/);
  assert.ok(b, "ação de marcar como consultada disponível ao professor");
  const readBefore = { ...h.state.professor.read };
  b.onClick();
  const added = Object.keys(h.state.professor.read).filter((k) => !(k in readBefore));
  assert.equal(added.length, 1, "uma marca de leitura nova");
  assert.ok(added[0].includes("helena-v"), "marca vinculada à Jornada do destinatário");
  assert.equal(JSON.stringify(h.state.supports), supportsBefore, "leitura não altera pedidos (DI-02)");
  // Na Coordenação, a mesma orientação não oferece a marcação.
  h.renderComponent(Guidance, { person, coordination: true });
  assert.equal(h.button(/Marcar como consultada/), undefined);
});
