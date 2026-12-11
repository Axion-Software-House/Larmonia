// Fase 0 · Experiências, Recital e Encontros.
// Operações: ESC-14, ESC-15, ESC-16, ESC-17, ESC-30, ESC-31, ESC-32, ESC-33.
// Contratos: D-PD-20 Etapa 3, E2 · FECHAMENTO-FUNCIONAL-P-C (C13/P07) · C-12 (camadas).
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

// CT-02/CT-16 (v1.6): a oferta nasce Proposta; o núcleo confirma e a
// publicação vale para os confirmados. helena-v é da Formação Musical 7+.
async function newOffer(h, extra = {}) {
  const { OfferCreateForm } = h.load("src/features/coordenacao/offers.tsx");
  const flow = h.load("src/domain/encounter-flow.ts");
  h.renderComponent(OfferCreateForm, {});
  const f = h.form("offer-create");
  await f.onSubmit({
    title: "Encontro de cordas", type: "Encontro Musical", objective: "Tocar em grupo", audience: "Violino",
    nuclei: "Formação Musical 7+", access: "Incluída", conditions: "Matrícula ativa", date: "2026-09-10", time: "10:00", capacity: "1", group: "Turma A", ...extra,
  });
  let s = flow.respondNucleus(h.state, h.state.coordination.offers.at(-1), { nucleus: "Formação Musical 7+", answer: "Confirmado" }, "Coordenação");
  return flow.publishOffer(s, s.coordination.offers.at(-1), "Coordenação");
}
const decisionForm = (h, i, props = {}) => {
  const { ExperienceDecisionForm } = h.load("src/features/professor/experiences.tsx");
  h.renderComponent(ExperienceDecisionForm, { i, ...props });
  return h.form("experience-decision:" + i.id);
};

test("ESC-31 · C-13 criação de oferta: tipo, condição de acesso do Encontro, vagas e duplicidade", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  const { OfferCreateForm } = h.load("src/features/coordenacao/offers.tsx");
  h.renderComponent(OfferCreateForm, {});
  const f = h.form("offer-create");
  const base = { title: "T", type: "Encontro Musical", objective: "o", audience: "a", nuclei: "KIDS, Formação Musical 7+", access: "Incluída", conditions: "c", date: "2026-09-10", time: "10:00", capacity: "2", group: "g" };
  await assert.rejects(() => f.onSubmit({ ...base, type: "Recital" }), /Encontro Musical ou Sessão/);
  await assert.rejects(() => f.onSubmit({ ...base, nuclei: "" }), /núcleo/, "CT-02: ao menos um núcleo");
  await assert.rejects(() => f.onSubmit({ ...base, access: "Selecione a condição" }), /condição de acesso/);
  await assert.rejects(() => f.onSubmit({ ...base, access: "Pagamento" }), /condição de acesso/, "D6: sem condição financeira");
  await assert.rejects(() => f.onSubmit({ ...base, capacity: "0" }), /inteiro positivo/);
  await f.onSubmit(base);
  const o = h.state.coordination.offers.at(-1);
  assert.equal(o.state, "Proposta", "CT-02: a oferta nasce proposta");
  assert.equal(o.nuclei, "KIDS, Formação Musical 7+");
  assert.ok(o.id && o.author);
  await assert.rejects(() => f.onSubmit(base), /Já existe oferta/);
  // CT-02 (v1.6): Encontros e Sessões registram a condição de participação D6.
  await f.onSubmit({ ...base, title: "T2", type: "Sessão Musical", access: "Inscrição específica" });
  assert.equal(h.state.coordination.offers.at(-1).access, "Inscrição específica");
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

test("ESC-30 · C-09 decisão: confirmação exige favorável, condições e família; vagas e duplicidade na oferta", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  h.state = await newOffer(h);
  const offer = h.state.coordination.offers.at(-1);
  const label = offer.title + " · " + offer.date;
  const { saveIndication } = h.load("src/features/professor/experiences.tsx");
  h.state = saveIndication("helena-v")(h.state, { type: "Encontro Musical" });
  h.state = saveIndication("bruno-v")(h.state, { type: "Encontro Musical" });
  const [iH, iB] = h.state.indications.slice(-2);
  let f = decisionForm(h, iH, { c09: true });
  await assert.rejects(() => f.onSubmit({ offer: label, decision: "Em análise", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "x" }), /Confirmação requer/);
  await assert.rejects(() => f.onSubmit({ offer: label, decision: "Em análise", availability: "Aguardando vaga", availabilityReason: "", participation: "Não confirmada", family: "Aguardando", conditions: "Não", text: "x" }), /favorável/);
  await f.onSubmit({ offer: label, decision: "Favorável", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok" });
  const confirmed = h.state.indications.find((x) => x.id === iH.id);
  assert.equal(confirmed.participation, "Confirmada");
  assert.equal(confirmed.offerId, offer.id);
  assert.ok(Array.isArray(confirmed.history) && confirmed.history.length >= 1, "transição registrada no histórico");
  // Versão desatualizada: o formulário lido antes da confirmação não grava de novo.
  await assert.rejects(() => f.onSubmit({ offer: label, decision: "Favorável", availability: "Não registrada", participation: "Não confirmada", family: "Aguardando", conditions: "Não", text: "x" }), /mudou/);
  f = decisionForm(h, iB, { c09: true });
  await assert.rejects(() => f.onSubmit({ offer: label, decision: "Favorável", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok" }), /não possui vagas/);
});

test("ESC-32 e ESC-33 · C-13 presença só após a data; vagas não inferiores às confirmações; realização exige presença", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  h.state = await newOffer(h, { capacity: "2" });
  const offer = h.state.coordination.offers.at(-1);
  const label = offer.title + " · " + offer.date;
  const { saveIndication } = h.load("src/features/professor/experiences.tsx");
  h.state = saveIndication("helena-v")(h.state, { type: "Encontro Musical" });
  const i = h.state.indications.at(-1);
  await decisionForm(h, i, { c09: true }).onSubmit({ offer: label, decision: "Favorável", availability: "Não registrada", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok" });
  const { OfferManageForm, AttendanceForm } = h.load("src/features/coordenacao/offers.tsx");
  const o1 = h.state.coordination.offers.find((x) => x.id === offer.id);
  h.renderComponent(OfferManageForm, { offer: o1 });
  const m = h.form("offer-manage:" + offer.id);
  await assert.rejects(() => m.onSubmit({ state: "Aberta", capacity: "0", date: o1.date, time: o1.time, group: "g", note: "" }), /inferiores às confirmações/);
  await assert.rejects(() => m.onSubmit({ state: "Realizada", capacity: "2", date: o1.date, time: o1.time, group: "g", note: "" }), /presença de todos/);
  const ic = h.state.indications.find((x) => x.id === i.id);
  h.renderComponent(AttendanceForm, { offer: { ...o1, date: "2099-01-01" }, i: ic });
  await assert.rejects(() => h.form("attendance:" + i.id).onSubmit({ attendance: "Presente", note: "n" }), /após a data/);
  h.renderComponent(AttendanceForm, { offer: o1, i: ic });
  await h.form("attendance:" + i.id).onSubmit({ attendance: "Presente", note: "Participou" });
  assert.equal(h.state.indications.find((x) => x.id === i.id).attendance, "Presente");
  await m.onSubmit({ state: "Realizada", capacity: "2", date: o1.date, time: o1.time, group: "g", note: "" });
  const done = h.state.coordination.offers.find((x) => x.id === offer.id);
  assert.equal(done.state, "Realizada");
  assert.ok(done.history.length >= 1, "histórico da oferta");
});

test("ESC-16 e ESC-17 · Recital: apresentação só com confirmados na edição; duração 1 a 180 s; realização única", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  const { saveIndication, PresentationForm, PerformanceForm } = h.load("src/features/professor/experiences.tsx");
  h.state = saveIndication("helena-v")(h.state, { type: "Recital / apresentação", edition: "Recital Larmonia 2026", reading: "" });
  const i = h.state.indications.at(-1);
  await decisionForm(h, i, { recital: true }).onSubmit({ decision: "Favorável", participation: "Confirmada", family: "Confirmou interesse", conditions: "Sim", text: "ok", accompanimentPlan: "" });
  // F2 (09/12/2026, migração autorizada pelo responsável): a P-07 envia a
  // preparação ao servidor (ESC-16), que exige duração de 1 a 180 s, formação
  // coerente e participantes confirmados na edição
  // (tests/fase1/coordenacao-recital.test.ts). Aqui, só os confirmados são
  // oferecidos e o corpo enviado; a recusa do servidor chega à tela.
  const enviados = [];
  let recusa = null;
  h.renderComponent(PresentationForm, {
    personId: "helena-v",
    old: { edition: "Recital Larmonia 2026", edicaoId: "ed-1" },
    onDone() {},
    confirmados: [{ id: "helena-v", name: "Helena" }],
    onSubmit: async (corpo) => {
      if (recusa) throw new Error(recusa);
      enviados.push(corpo);
    },
  });
  const f = h.forms.find((x) => String(x.id).startsWith("presentation:helena-v"));
  assert.ok(f, "formulário de apresentação");
  assert.deepEqual(f.fields.filter((x) => x.name.startsWith("member-")).map((x) => x.name), ["member-helena-v"], "só confirmados na edição");
  const base = { song: "Canção", composer: "Autor", arrangement: "", formation: "Solo", eventDate: "", preparation: "Em preparação", "member-helena-v": "Participa", "role-helena-v": "Violino", accompaniment: "", care: "" };
  recusa = "Informe participantes e duração de 1 a 180 segundos.";
  await assert.rejects(f.onSubmit({ ...base, duration: "181" }), /1 a 180/);
  recusa = null;
  await f.onSubmit({ ...base, duration: "90" });
  assert.deepEqual(
    { edicaoId: enviados[0].edicaoId, duracao: enviados[0].duracao, versaoEsperada: enviados[0].versaoEsperada, participantes: enviados[0].participantes, dataApresentacao: enviados[0].dataApresentacao },
    { edicaoId: "ed-1", duracao: 90, versaoEsperada: 0, participantes: [{ jornadaId: "helena-v", funcao: "Violino" }], dataApresentacao: null },
  );
  // A C-12 (realização) segue no estado de demonstração: a apresentação
  // preparada entra direto no estado, como a P-07 a gravava.
  h.state.presentations = [
    { id: "ap-1", edition: "Recital Larmonia 2026", song: "Canção", composer: "Autor", duration: 90, members: ["helena-v"], roles: { "helena-v": "Violino" }, formation: "Solo", eventDate: "A definir", preparation: "Em preparação", version: 1 },
    ...(h.state.presentations || []),
  ];
  const p = h.state.presentations[0];
  assert.equal(p.version, 1);
  assert.deepEqual(p.members, ["helena-v"]);
  h.renderComponent(PerformanceForm, { p });
  const perf = h.form("performance:" + p.id);
  await perf.onSubmit({ text: "Apresentação realizada", "presence-helena-v": "Presente" });
  assert.equal(h.state.presentations.find((x) => x.id === p.id).preparation, "Realizada");
  await assert.rejects(() => perf.onSubmit({ text: "de novo", "presence-helena-v": "Presente" }), /já está registrada/);
});

test("ESC-15 · disponibilidade do professor para oferta: mesma regra nos dois caminhos (P-01 e P-07)", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  h.state = await newOffer(h, { date: "2026-10-10" });
  const offer = h.state.coordination.offers.at(-1);
  const rules = h.load("src/domain/shared-rules.ts");
  const s1 = rules.setAvailability(h.state, offer.id, "Disponível");
  assert.equal(s1.availability[offer.id], "Disponível");
  const s2 = rules.setAvailability(s1, offer.id, "Indisponível");
  assert.equal(s2.availability[offer.id], "Indisponível");
});

test("CT-02 e CT-16 · núcleos: um por resposta; publicação só para os confirmados", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  const { OfferCreateForm } = h.load("src/features/coordenacao/offers.tsx");
  const flow = h.load("src/domain/encounter-flow.ts");
  h.renderComponent(OfferCreateForm, {});
  await h.form("offer-create").onSubmit({ title: "Conjunto", type: "Encontro Musical", objective: "o", audience: "a", nuclei: "KIDS, Base Musical, Formação Musical 7+", access: "Incluída", conditions: "c", date: "2026-09-20", time: "10:00", capacity: "4", group: "g" });
  let s = h.state;
  const at = () => s.coordination.offers.at(-1);
  assert.throws(() => flow.publishOffer(s, at(), "C"), /Nenhum núcleo confirmou/);
  s = flow.respondNucleus(s, at(), { nucleus: "Base Musical", answer: "Confirmado" }, "C");
  assert.throws(() => flow.respondNucleus(s, at(), { nucleus: "Base Musical", answer: "Recusou" }, "C"), /já respondeu/);
  s = flow.respondNucleus(s, at(), { nucleus: "KIDS", answer: "Recusou" }, "C");
  assert.equal(flow.offerPhase(at()), "Aguardando confirmação dos núcleos");
  s = flow.publishOffer(s, at(), "C");
  assert.equal(at().state, "Aberta");
  assert.equal(at().publishedNuclei, "Base Musical", "recusa e falta de resposta não entram");
  assert.ok(flow.reachesNucleus(at(), "Base Musical"));
  assert.ok(!flow.reachesNucleus(at(), "Formação Musical"), "núcleo pendente não recebe");
  s = flow.respondNucleus(s, at(), { nucleus: "Formação Musical 7+", answer: "Confirmado" }, "C");
  assert.ok(!flow.reachesNucleus(at(), "Formação Musical"), "confirmação tardia só entra por nova publicação");
  s = flow.publishOffer(s, at(), "C");
  assert.ok(flow.reachesNucleus(at(), "Formação Musical"));
});

test("CT-03, CT-05 e CT-17 · disponibilidade não é confirmação; sinalização não cancela", () => {
  const h = createHarness();
  const flow = h.load("src/domain/encounter-flow.ts");
  const T = "Prof(a) Marina Alves";
  let s = flow.answerAvailability(h.state, "encontro-set", T, "Indisponível");
  assert.throws(() => flow.confirmParticipation(s, "encontro-set", T, "C"), /Posso participar/);
  s = flow.answerAvailability(s, "encontro-set", T, "Disponível");
  assert.equal(flow.staffStatus(flow.staffRecord(s, "encontro-set", T)), "Disponibilidade informada: Posso participar");
  s = flow.confirmParticipation(s, "encontro-set", T, "Coordenação");
  assert.equal(flow.staffStatus(flow.staffRecord(s, "encontro-set", T)), "Participação confirmada");
  assert.throws(() => flow.confirmParticipation(s, "encontro-set", T, "C"), /já está confirmada/);
  s = flow.answerAvailability(s, "encontro-set", T, "Indisponível");
  const r = flow.staffRecord(s, "encontro-set", T);
  assert.equal(r.confirmation, "Confirmada", "a sinalização não cancela");
  assert.ok(r.signal);
  assert.throws(() => flow.decideSignal(s, "encontro-set", T, { decision: "Cancelar", note: " " }, "C"), /justificativa/);
  s = flow.decideSignal(s, "encontro-set", T, { decision: "Cancelar", note: "Indisponível na data" }, "Coordenação");
  assert.equal(flow.staffStatus(flow.staffRecord(s, "encontro-set", T)), "Confirmação cancelada");
  assert.ok(flow.staffResponses(s, "encontro-set").every((x) => x.teacher), "resposta com professor identificado");
});
