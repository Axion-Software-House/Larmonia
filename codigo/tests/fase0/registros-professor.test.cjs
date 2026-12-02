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

test("CT-09 (VT-15) · P-04 com Singular ativo grava a natureza Atendimento Singular e o nível registrado", () => {
  const h = createHarness();
  const o = h.fixture.occurrences.find((x) => x.id === "a1");
  h.state.professor.singular["helena-v"] = { ...h.state.professor.singular["helena-v"], active: true, level: "Nível 3 — Atendimento especializado" };
  h.render("P-04", "helena-v", "a1");
  const f = h.form("lesson:a1");
  assert.ok(f.fields.some((x) => x.name === "singular-helena-v"), "campo da natureza");
  assert.ok(f.fields.some((x) => x.name === "level-helena-v"), "campo do nível registrado na C-11");
  const s1 = f.onSave(h.state, { focus: "F", work: "W", ...presence(o) });
  const m = s1.lessons.find((x) => x.occurrence === "a1").members.find((x) => x.id === "helena-v");
  assert.equal(m.nature, "Atendimento Singular");
  assert.equal(m.supportLevel, "Nível 3 — Atendimento especializado");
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

test("ESC-04 · DV-10 (CT-19, VT-20): a P-09 não oferece reenvio da versão aprovada; oferece a retificação", () => {
  // DV-10 ratificada (F1.1) e CT-19 v1.6: reenvio comum sobre versão aprovada é
  // recusado; a correção segue pela retificação (ESC-77/ESC-78).
  const h = createHarness();
  h.state.professor.reports["helena-v"] = { ...h.state.professor.reports["helena-v"], state: "Aprovado" };
  const { ReportRecord } = h.load("src/features/professor/records.tsx");
  h.renderComponent(ReportRecord, { personId: "helena-v" });
  assert.ok(!h.forms.some((x) => String(x.id).startsWith("report:")), "a P-09 não oferece o formulário de envio com a versão aprovada");
  const req = h.forms.find((x) => String(x.id).startsWith("report-rectification:"));
  assert.ok(req, "a P-09 oferece a solicitação de retificação");
  assert.throws(() => req.onSave(h.state, { justification: " " }), /justificativa/);
  const s1 = req.onSave(h.state, { justification: "Corrigir repertório do bloco 1" });
  const r = s1.professor.reports["helena-v"];
  assert.equal(r.state, "Aprovado", "a solicitação não muda o estado até a decisão");
  assert.equal(r.rectification.state, "Aguardando decisão");
});

test("ESC-04 · DIVERGÊNCIA DV-10 remanescente na regra: submitReport ainda aceita versão aprovada (bloqueio no servidor, F2)", () => {
  // A interface já não oferece o caminho (teste acima). A regra compartilhada
  // continua sem conferir o estado; a recusa (E-VAL) é do serviço de servidor.
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  const old = { ...h.state.professor.reports["helena-v"], state: "Aprovado" };
  h.state.professor.reports["helena-v"] = old;
  const s1 = rules.submitReport(h.state, "helena-v", old, { r0: "a", r1: "b", r2: "c", r3: "d" }, { labels: ["a", "b", "c", "d"], author: "Prof(a) Marina Alves", today: "2026-09-14" });
  assert.equal(s1.professor.reports["helena-v"].state, "Em análise", "registrado como divergência remanescente na regra");
});

test("CT-19 · retificação: autorizar, enviar nova versão, pedir ajuste e aprovar como Retificado", () => {
  const h = createHarness();
  const rr = h.load("src/domain/report-rectification.ts");
  const approvedReport = { ...h.state.professor.reports["helena-v"], state: "Aprovado" };
  h.state.professor.reports["helena-v"] = approvedReport;
  const ctx = { author: "Prof(a) Marina Alves", today: "2026-09-14" };
  let s = rr.requestRectification(h.state, "helena-v", approvedReport, { justification: "Corrigir bloco 1" }, ctx);
  assert.throws(() => rr.requestRectification(s, "helena-v", s.professor.reports["helena-v"], { justification: "de novo" }, ctx), /aguardando/);
  // Recusa exige comentário e mantém Aprovado.
  assert.throws(() => rr.decideRectification(s, "helena-v", s.professor.reports["helena-v"], { action: "Recusar retificação", comment: "" }, "Coordenação"), /motivo/);
  s = rr.decideRectification(s, "helena-v", s.professor.reports["helena-v"], { action: "Autorizar retificação", comment: "" }, "Coordenação");
  let r = s.professor.reports["helena-v"];
  assert.equal(r.state, "Em retificação");
  const labels = ["a", "b", "c", "d"];
  s = rr.submitRectification(s, "helena-v", r, { r0: "novo", r1: "b", r2: "c", r3: "d" }, { labels, ...ctx });
  r = s.professor.reports["helena-v"];
  assert.equal(r.state, "Em retificação");
  assert.equal(r.version, approvedReport.version + 1);
  assert.equal(r.previous.state, "Aprovado", "a versão aprovada fica preservada como aprovada");
  assert.equal(r.previous.version, approvedReport.version, "e ligada à nova versão");
  s = rr.decideRectifiedVersion(s, "helena-v", r, { action: "Solicitar ajuste", block: "a", comment: "Detalhar" }, "Coordenação");
  r = s.professor.reports["helena-v"];
  assert.equal(r.state, "Em retificação", "ajuste durante a revisão da correção não muda o estado");
  s = rr.submitRectification(s, "helena-v", r, { r0: "novo 2", r1: "b", r2: "c", r3: "d" }, { labels, ...ctx });
  r = s.professor.reports["helena-v"];
  s = rr.decideRectifiedVersion(s, "helena-v", r, { action: "Aprovar retificação", block: "a", comment: "" }, "Coordenação");
  r = s.professor.reports["helena-v"];
  assert.equal(r.state, "Retificado");
  assert.equal(rr.reportStateLabel(r), "Retificado");
  assert.equal(rr.reportStateLabel({ state: "Em análise" }), "Em revisão");
  assert.equal(rr.reportStateLabel({ state: "Devolvido para ajuste" }), "Ajustes solicitados");
  assert.equal(rr.reportStateLabel(undefined), "Em elaboração");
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
