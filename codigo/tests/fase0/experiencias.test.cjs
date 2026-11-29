// Fase 0 · Experiências, Recital e Encontros.
// Operações: ESC-14, ESC-15, ESC-16, ESC-17, ESC-30, ESC-31, ESC-32, ESC-33.
// Contratos: D-PD-20 Etapa 3, E2 · FECHAMENTO-FUNCIONAL-P-C (C13/P07) · C-12 (camadas).
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

function newOffer(h, extra = {}) {
  const { OfferCreateForm } = h.load("src/features/coordenacao/offers.tsx");
  h.renderComponent(OfferCreateForm, {});
  const f = h.form("offer-create");
  return f.onSave(h.state, {
    title: "Encontro de cordas", type: "Encontro Musical", objective: "Tocar em grupo", audience: "Violino",
    access: "Incluído", conditions: "Matrícula ativa", date: "2026-09-10", time: "10:00", capacity: "1", group: "Turma A", ...extra,
  });
}
const decisionForm = (h, i, props = {}) => {
  const { ExperienceDecisionForm } = h.load("src/features/professor/experiences.tsx");
  h.renderComponent(ExperienceDecisionForm, { i, ...props });
  return h.form("experience-decision:" + i.id);
};

test("ESC-31 · C-13 criação de oferta: tipo, condição de acesso do Encontro, vagas e duplicidade", () => {
  const h = createHarness();
  const { OfferCreateForm } = h.load("src/features/coordenacao/offers.tsx");
  h.renderComponent(OfferCreateForm, {});
  const f = h.form("offer-create");
  const base = { title: "T", type: "Encontro Musical", objective: "o", audience: "a", access: "Incluído", conditions: "c", date: "2026-09-10", time: "10:00", capacity: "2", group: "g" };
  assert.throws(() => f.onSave(h.state, { ...base, type: "Recital" }), /Encontro Musical ou Sessão/);
  assert.throws(() => f.onSave(h.state, { ...base, access: "Selecione a condição" }), /condição de acesso/);
  assert.throws(() => f.onSave(h.state, { ...base, capacity: "0" }), /inteiro positivo/);
  const s1 = f.onSave(h.state, base);
  const o = s1.coordination.offers.at(-1);
  assert.equal(o.state, "Aberta");
  assert.ok(o.id && o.author);
  assert.throws(() => f.onSave(s1, base), /Já existe oferta/);
  const s2 = f.onSave(h.state, { ...base, type: "Sessão Musical", access: "Incluído" });
  assert.equal(s2.coordination.offers.at(-1).access, "", "Sessão não guarda condição de acesso");
});

test("ESC-14 · P-07 indicação: obrigatórios, sem presumir aptidão, sem duplicidade", () => {
  const h = createHarness();
  const { saveIndication } = h.load("src/features/professor/experiences.tsx");
  const save = saveIndication("helena-v");
  assert.throws(() => save(h.state, { type: "Outra experiência", other: " " }), /Descreva/);
  assert.throws(() => save(h.state, { type: "Recital / apresentação", edition: " " }), /edição do Recital/);
  const s1 = save(h.state, { type: "Recital / apresentação", edition: "Recital Larmonia 2026", reading: "" });
  const i = s1.indications.at(-1);
  assert.equal(i.state, "Em análise");
  assert.equal(i.participation, "Não confirmada");
  assert.equal(i.reading, "", "sem leitura escolhida: Não avaliado");
  assert.ok(s1.events.some((e) => e.title === "Indicação enviada"));
  assert.throws(() => save(s1, { type: "Recital / apresentação", edition: "Recital Larmonia 2026" }), /Já existe indicação/);
});

test("ESC-30 · C-09 decisão: confirmação exige favorável, condições e família; vagas e duplicidade na oferta", () => {
  const h = createHarness();
  h.state = newOffer(h);
  const offer = h.state.coordination.offers.at(-1);
  const label = offer.title + " · " + offer.date;
  const { saveIndication } = h.load("src/features/professor/experiences.tsx");
  h.state = saveIndication("helena-v")(h.state, { type: "Encontro Musical" });
  h.state = saveIndication("bruno-v")(h.state, { type: "Encontro Musical" });
  const [iH, iB] = h.state.indications.slice(-2);
  let f = decisionForm(h, iH, { c09: true });
  assert.throws(() => f.onSave(h.state, { offer: label, decision: "Em análise", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "x" }), /Confirmação requer/);
  assert.throws(() => f.onSave(h.state, { offer: label, decision: "Em análise", availability: "Aguardando vaga", availabilityReason: "", participation: "Não confirmada", family: "Aguardando", conditions: "Não", text: "x" }), /favorável/);
  h.state = f.onSave(h.state, { offer: label, decision: "Favorável", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok" });
  const confirmed = h.state.indications.find((x) => x.id === iH.id);
  assert.equal(confirmed.participation, "Confirmada");
  assert.equal(confirmed.offerId, offer.id);
  assert.ok(Array.isArray(confirmed.history) && confirmed.history.length >= 1, "transição registrada no histórico");
  // Versão desatualizada: o formulário lido antes da confirmação não grava de novo.
  assert.throws(() => f.onSave(h.state, { offer: label, decision: "Favorável", availability: "Não registrada", participation: "Não confirmada", family: "Aguardando", conditions: "Não", text: "x" }), /mudou/);
  f = decisionForm(h, iB, { c09: true });
  assert.throws(() => f.onSave(h.state, { offer: label, decision: "Favorável", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok" }), /não possui vagas/);
});

test("ESC-32 e ESC-33 · C-13 presença só após a data; vagas não inferiores às confirmações; realização exige presença", () => {
  const h = createHarness();
  h.state = newOffer(h, { capacity: "2" });
  const offer = h.state.coordination.offers.at(-1);
  const label = offer.title + " · " + offer.date;
  const { saveIndication } = h.load("src/features/professor/experiences.tsx");
  h.state = saveIndication("helena-v")(h.state, { type: "Encontro Musical" });
  const i = h.state.indications.at(-1);
  h.state = decisionForm(h, i, { c09: true }).onSave(h.state, { offer: label, decision: "Favorável", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok" });
  const { OfferManageForm, AttendanceForm } = h.load("src/features/coordenacao/offers.tsx");
  const o1 = h.state.coordination.offers.find((x) => x.id === offer.id);
  h.renderComponent(OfferManageForm, { offer: o1 });
  const m = h.form("offer-manage:" + offer.id);
  assert.throws(() => m.onSave(h.state, { state: "Aberta", capacity: "0", date: o1.date, time: o1.time, group: "g", note: "" }), /inferiores às confirmações/);
  assert.throws(() => m.onSave(h.state, { state: "Realizada", capacity: "2", date: o1.date, time: o1.time, group: "g", note: "" }), /presença de todos/);
  const ic = h.state.indications.find((x) => x.id === i.id);
  h.renderComponent(AttendanceForm, { offer: { ...o1, date: "2099-01-01" }, i: ic });
  assert.throws(() => h.form("attendance:" + i.id).onSave(h.state, { attendance: "Presente", note: "n" }), /após a data/);
  h.renderComponent(AttendanceForm, { offer: o1, i: ic });
  h.state = h.form("attendance:" + i.id).onSave(h.state, { attendance: "Presente", note: "Participou" });
  assert.equal(h.state.indications.find((x) => x.id === i.id).attendance, "Presente");
  h.state = m.onSave(h.state, { state: "Realizada", capacity: "2", date: o1.date, time: o1.time, group: "g", note: "" });
  const done = h.state.coordination.offers.find((x) => x.id === offer.id);
  assert.equal(done.state, "Realizada");
  assert.ok(done.history.length >= 1, "histórico da oferta");
});

test("ESC-16 e ESC-17 · Recital: apresentação só com confirmados na edição; duração 1 a 180 s; realização única", () => {
  const h = createHarness();
  const { saveIndication, PresentationForm, PerformanceForm } = h.load("src/features/professor/experiences.tsx");
  h.state = saveIndication("helena-v")(h.state, { type: "Recital / apresentação", edition: "Recital Larmonia 2026", reading: "" });
  const i = h.state.indications.at(-1);
  h.state = decisionForm(h, i, { recital: true }).onSave(h.state, { decision: "Favorável", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok", accompanimentPlan: "" });
  h.renderComponent(PresentationForm, { personId: "helena-v", old: { edition: "Recital Larmonia 2026" }, onDone() {} });
  const f = h.forms.find((x) => String(x.id).startsWith("presentation:helena-v"));
  assert.ok(f, "formulário de apresentação");
  const base = { song: "Canção", composer: "Autor", arrangement: "", formation: "Solo", eventDate: "A definir", preparation: "Em preparação", "member-helena-v": "Participa", "role-helena-v": "Violino", accompaniment: "", care: "" };
  assert.throws(() => f.onSave(h.state, { ...base, duration: "181" }), /1 a 180/);
  assert.throws(() => f.onSave(h.state, { ...base, duration: "60", formation: "Dupla" }), /formação/);
  h.state = f.onSave(h.state, { ...base, duration: "90" });
  const p = h.state.presentations.at(-1);
  assert.equal(p.version, 1);
  assert.deepEqual(p.members, ["helena-v"]);
  h.renderComponent(PerformanceForm, { p });
  const perf = h.form("performance:" + p.id);
  h.state = perf.onSave(h.state, { text: "Apresentação realizada", "presence-helena-v": "Presente" });
  assert.equal(h.state.presentations.find((x) => x.id === p.id).preparation, "Realizada");
  assert.throws(() => perf.onSave(h.state, { text: "de novo", "presence-helena-v": "Presente" }), /já está registrada/);
});

test("ESC-15 · disponibilidade do professor para oferta: mesma regra nos dois caminhos (P-01 e P-07)", () => {
  const h = createHarness();
  h.state = newOffer(h, { date: "2026-10-10" });
  const offer = h.state.coordination.offers.at(-1);
  const rules = h.load("src/domain/shared-rules.ts");
  const s1 = rules.setAvailability(h.state, offer.id, "Disponível");
  assert.equal(s1.availability[offer.id], "Disponível");
  const s2 = rules.setAvailability(s1, offer.id, "Indisponível");
  assert.equal(s2.availability[offer.id], "Indisponível");
});
