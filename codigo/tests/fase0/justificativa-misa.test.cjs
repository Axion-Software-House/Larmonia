// Fase 0 · VC-01 (C-09): justificativa interna separada da devolutiva.
// Contrato: CT-01 v1.6 (D1). Operação: ESC-30 (modificada).
// A justificativa interna é C1: gravada em campo próprio, versionada, nunca
// copiada para a devolutiva e nunca exibida em telas P (P-01, P-03, P-07,
// P-09, P-13) nem em notificações (events).
// VC-12 (P-08 sem formulário MISA, CT-13) está pendente: o teste existente
// DV-04 de tests/fase0/consolidacao.test.cjs exige o formulário na P-08.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const INTERNA = "JUSTIFICATIVA-INTERNA-C1 ficticia";
const DEVOLUTIVA = "Devolutiva ficticia ao professor";
const base = {
  offer: "Não vinculada",
  decision: "Favorável",
  availability: "Não registrada",
  availabilityReason: "",
  participation: "Não confirmada",
  family: "Aguardando",
  conditions: "Não",
};

function setup() {
  const h = createHarness();
  const { saveIndication } = h.load("src/features/professor/experiences.tsx");
  h.state = saveIndication("helena-v")(h.state, {
    type: "Encontro Musical",
    contribution: "Tocar em grupo",
    evidence: "Evidência fictícia",
  });
  return { h, id: h.state.indications.at(-1).id };
}
const current = (h, id) => h.state.indications.find((x) => x.id === id);
const decisionForm = (h, id) => {
  const { ExperienceDecisionForm } = h.load("src/features/professor/experiences.tsx");
  h.renderComponent(ExperienceDecisionForm, { i: current(h, id), c09: true });
  return h.form("experience-decision:" + id);
};

test("CT-01 · C-09 oferece devolutiva e justificativa interna como campos distintos", () => {
  const { h, id } = setup();
  const f = decisionForm(h, id);
  const names = f.fields.map((x) => x.name);
  assert.ok(names.includes("text") && names.includes("internalNote"), "dois campos");
  assert.equal(f.fields.find((x) => x.name === "text").label, "Devolutiva ao professor");
  assert.match(f.fields.find((x) => x.name === "internalNote").label, /Justificativa interna/);
  assert.ok(!f.fields.find((x) => x.name === "internalNote").required, "justificativa interna opcional");
});

test("CT-01 · justificativa interna gravada separada, sem cópia, versionada e fora do histórico da P-07", () => {
  const { h, id } = setup();
  h.state = decisionForm(h, id).onSave(h.state, { ...base, text: DEVOLUTIVA, internalNote: INTERNA });
  let i = current(h, id);
  assert.equal(i.response, DEVOLUTIVA, "devolutiva em response");
  assert.equal(i.internalNotes.length, 1);
  assert.equal(i.internalNotes[0].text, INTERNA);
  assert.equal(i.internalNotes[0].version, 1);
  assert.ok(i.internalNotes[0].author && i.internalNotes[0].at, "autoria e data");
  assert.ok(!JSON.stringify(i.history).includes(INTERNA), "snapshot do histórico sem C1");
  assert.ok(!JSON.stringify(h.state.events).includes(INTERNA), "notificações sem C1");

  // Sem cópia automática: só a devolutiva preenchida não cria justificativa.
  const other = setup();
  other.h.state = decisionForm(other.h, other.id).onSave(other.h.state, { ...base, text: DEVOLUTIVA });
  const o = current(other.h, other.id);
  assert.equal(o.response, DEVOLUTIVA);
  assert.equal(o.internalNotes, undefined, "nada copiado da devolutiva");

  // Edição: nova versão, a anterior preservada.
  h.state = decisionForm(h, id).onSave(h.state, { ...base, text: DEVOLUTIVA, internalNote: INTERNA + " revista" });
  i = current(h, id);
  assert.deepEqual(i.internalNotes.map((n) => n.version), [2, 1]);
  assert.equal(i.internalNotes[1].text, INTERNA, "versão anterior no histórico");
  assert.ok(i.history[0].transition.changes.includes("Justificativa interna atualizada"));
  assert.ok(!JSON.stringify(i.history).includes(INTERNA), "histórico continua sem C1");

  // Chamada sem o campo (contrato anterior): a justificativa vigente fica.
  h.state = decisionForm(h, id).onSave(h.state, { ...base, text: "Nova devolutiva" });
  assert.equal(current(h, id).internalNotes.length, 2);
});

test("CT-01 · C1 não aparece nas telas P; a C-09 mostra a justificativa à Coordenação", () => {
  const { h, id } = setup();
  h.state = decisionForm(h, id).onSave(h.state, { ...base, text: DEVOLUTIVA, internalNote: INTERNA });
  // F2 (09/12/2026, migração autorizada pelo responsável): as telas P leem do
  // servidor, que nunca envia a justificativa interna (tests/fase1/
  // coordenacao-experiencias.test.ts). A P-07 mostra a devolutiva do servidor.
  const J = "00000000-0000-4000-8000-0000000000a1";
  const rota = h.stubJornada(J);
  h.api[rota + "relatorio/"] = { jornadaId: J, situacao: "Em elaboração", situacaoNaFila: "", etapaRetificacao: null, versao: 0, versaoConteudo: 0, blocos: [], ajuste: null, mensagem: null, versoes: [], decisoes: [], retificacoes: [], entregas: [] };
  h.api["/api/professor/recital-edicoes/"] = [];
  h.api["/api/professor/ofertas/"] = [];
  h.api["/api/recital/apresentacoes/"] = [];
  h.api["/api/professor/pendencias/"] = { dataReferencia: "2026-12-09", itens: [] };
  h.api["/api/professor/mural/"] = [];
  h.api["/api/professor/indicacoes/"] = [{
    id: id, jornadaId: J, pessoaNome: "Helena", tipo: "Recital / apresentação", outra: null, referencia: null,
    edicaoId: "ed-1", edicaoNome: "Recital Larmonia 2026", leitura: null, contribuicao: "c", evidencias: "e", cuidados: null,
    funcaoBanda: null, data: "2026-09-14", participacao: "Confirmada", devolutiva: DEVOLUTIVA, ofertaId: null,
    ofertaTitulo: null, presenca: null, observacaoPresenca: null, situacao: "Confirmada", historico: [],
  }];
  const p07 = h.render("P-07", J);
  assert.ok(p07.includes(DEVOLUTIVA), "P-07 mostra a devolutiva");
  for (const screen of ["P-07", "P-03", "P-09", "P-13", "P-01"])
    assert.ok(!h.render(screen, J).includes(INTERNA), screen + " sem a justificativa interna");
  const c09 = h.render("C-09", "", undefined, { "item-experiences": id });
  assert.ok(c09.includes(INTERNA), "C-09 mostra a justificativa interna");
});

test("CT-01 · leitura para telas P remove o campo C1", () => {
  const h = createHarness();
  const note = h.load("src/domain/experience-internal-note.ts");
  const i = { id: "x", response: "r", internalNotes: [{ version: 1, text: INTERNA, at: "a", author: "b" }] };
  assert.equal("internalNotes" in note.withoutInternalNote(i), false);
  assert.equal(note.currentInternalNote(i), INTERNA);
  assert.equal(note.appendInternalNote(i, undefined, "t", "a").length, 1, "campo ausente não muda");
  assert.equal(note.appendInternalNote(i, ` ${INTERNA} `, "t", "a").length, 1, "texto igual não gera versão");
});

test("VC-12 (MISA-C, CT-13) · a P-08 de Jornada IM só consulta e leva à P-16", () => {
  const h = createHarness();
  // F2 (migração autorizada): a P-08 lê o mapa do servidor; Jornada IM vem
  // com `misa: true` e só consulta a Evolução da criança.
  const J = "00000000-0000-4000-8000-0000000000a9";
  const base = h.stubJornada(J, { etapa: "IM1", nucleoNome: "KIDS" });
  h.api[base + "mapa/"] = { jornadaId: J, misa: true, matriz: null, versao: 0, versaoConteudo: 0, conteudos: {}, notas: {}, revisados: {}, autorNome: null, data: null, excecoes: [] };
  const html = h.render("P-08", J);
  assert.ok(!h.forms.some((x) => String(x.id).startsWith("evolution:")), "sem formulário MISA na P-08");
  assert.match(html, /P-16/, "ligação contextual para a P-16");
});
