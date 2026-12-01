// VT-14 (C-05 · Jornada completa, D-PD-07) e VC-08 (P-03 · titular único).
// Regras de exibição do CT v1.6: núcleo com os nomes da D-PD-25 e etapa da
// MIL; responsável da matrícula como "responsável financeiro (contratante)"
// (PDV-03); "Responsável pelo acompanhamento" e "Professor especializado"
// (D-PD-04; CF-10); no Nível 3, um só titular depois da troca pela C-14
// (SIN-F); orientação geral (ESC-37) só nos núcleos do coordenador (GOV-03).
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const main = (html) => html.split("<main")[1].split("</main>")[0];
const text = (html) => main(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const LEVEL3 = "Nível 3 — Atendimento especializado";
const SPECIALIST = "Profª Especialista Fictícia";
const singular = (level) => ({
  active: true,
  responsible: "Coordenação de demonstração",
  since: "2026-09-01",
  review: "2026-09-30",
  version: 1,
  date: "2026-09-01",
  focus: "Foco fictício",
  plan: ["Estratégia fictícia"],
  level,
  specialist: SPECIALIST,
});

test("VT-14 · C-05 Jornada completa: cabeçalho próprio sobre a composição aprovada", () => {
  const h = createHarness();
  const html = h.render("C-05", "helena-v");
  assert.ok(!html.includes("page-heading"), "sem o cabeçalho anterior do shell");
  assert.match(html, /<h1 id="page-title"[^>]*>Jornada completa<\/h1>/);
  for (const cls of ["lr-card lr-profile", "lr-card lr-journey", "lj-layout"]) assert.ok(html.includes(cls), cls);
  assert.ok(!main(html).includes("/professor/"), "sem links do perfil Professor");
  assert.ok(text(html).includes("Professor titular: Prof(a) Marina Alves"));
  // A lista (sem ?j=) continua a mesma composição.
  assert.ok(h.render("C-05", "").includes('<article class="lr-row'));
  // Jornada inexistente: mantém o cabeçalho do shell (com h1).
  const missing = h.render("C-05", "jornada-inexistente");
  assert.ok(missing.includes("<h1") && missing.includes("Jornada não encontrada"));
});

test("PDV-03 · responsável da matrícula como responsável financeiro (contratante), nunca legal", () => {
  const h = createHarness();
  const jv = h.load("src/domain/journey-view.ts");
  assert.equal(jv.FINANCIAL_GUARDIAN, "Responsável financeiro (contratante)");
  for (const id of ["helena-v", "lia-t"]) {
    const t = text(h.render("C-05", id));
    assert.ok(t.includes("Responsável financeiro (contratante)"), id);
    assert.doesNotMatch(t, /respons[aá]vel legal/i, id);
  }
});

test("D-PD-25 · núcleo de formação com os nomes da GOV-03 e etapa da MIL", () => {
  const h = createHarness();
  const { formationNucleus } = h.load("src/domain/journey-view.ts");
  assert.deepEqual(formationNucleus("Iniciação Musical · IM2"), { nucleus: "KIDS", stage: "IM2", label: "Núcleo KIDS · etapa IM2" });
  assert.equal(formationNucleus("Base Musical").label, "Núcleo Base Musical");
  assert.equal(formationNucleus("Formação Musical").label, "Núcleo Formação Musical 7+");
  assert.equal(formationNucleus("Disciplina sem mapeamento").nucleus, "", "sem classificação por nome");
  assert.ok(text(h.render("C-05", "lia-t")).includes("Núcleo KIDS · etapa IM2"));
  assert.ok(text(h.render("C-05", "helena-v")).includes("Núcleo Formação Musical 7+"));
});

test("SIN-F · papéis do Singular: Nível 3 com um só titular; Níveis 1 e 2 com professor especializado", () => {
  const h = createHarness();
  const { singularRoles, singularTeacherRole } = h.load("src/domain/journey-view.ts");
  const r3 = singularRoles(singular(LEVEL3), "Prof. Titular Fictício");
  assert.deepEqual(r3.map((r) => r.label), ["Responsável pelo acompanhamento", "Professor titular"]);
  assert.equal(r3[1].value, "Prof. Titular Fictício");
  assert.ok(!JSON.stringify(r3).includes(SPECIALIST), "especialista não aparece ao lado do titular");
  const r1 = singularTeacherRole(singular("Nível 1 — Suporte consultivo"), "Prof. Titular Fictício");
  assert.deepEqual(r1, { label: "Professor especializado", value: SPECIALIST });
  assert.equal(singularTeacherRole(undefined, "X"), null);
});

test("VC-08 · P-03 no Nível 3 exibe um só titular, antes e depois da troca pela C-14", () => {
  const h = createHarness();
  h.state.professor.singular["helena-v"] = singular(LEVEL3);
  let t = text(h.render("P-03", "helena-v"));
  assert.ok(t.includes("Responsável pelo acompanhamento: Coordenação de demonstração"));
  assert.ok(t.includes(LEVEL3 + " · Professor titular: Prof(a) Marina Alves"));
  assert.ok(!t.includes(SPECIALIST), "sem titular e especializado separados");
  assert.doesNotMatch(t, /Especialista:|Professor especializado/);
  // Troca definitiva registrada na C-14: o especialista passa a ser o titular.
  h.state.coordination.transitions = [
    ...(h.state.coordination.transitions || []),
    { id: "t-nivel3", pid: "helena-v", type: "Troca definitiva", teacher: SPECIALIST, previous: "Prof(a) Marina Alves", start: "2026-09-10", at: "2026-09-10T10:00:00Z" },
  ];
  t = text(h.render("P-03", "helena-v"));
  assert.ok(t.includes(LEVEL3 + " · Professor titular: " + SPECIALIST));
  assert.doesNotMatch(t, /Especialista:|Professor especializado/);
  const c05 = text(h.render("C-05", "helena-v"));
  assert.ok(c05.includes("Professor titular: " + SPECIALIST));
  assert.ok(c05.includes("Professor anterior: Prof(a) Marina Alves"));
  assert.doesNotMatch(c05, /Professor especializado/);
});

test("CF-10 · Níveis 1 e 2: titular mantido e professor especializado identificado (P-03 e C-05)", () => {
  const h = createHarness();
  h.state.professor.singular["helena-v"] = singular("Nível 2 — Adaptação pedagógica integrada");
  const p03 = text(h.render("P-03", "helena-v"));
  assert.ok(p03.includes("Professor especializado: " + SPECIALIST));
  assert.ok(!p03.includes("Especialista:"));
  const c05 = text(h.render("C-05", "helena-v"));
  assert.ok(c05.includes("Professor titular: Prof(a) Marina Alves"));
  assert.ok(c05.includes("Professor especializado: " + SPECIALIST));
  assert.ok(c05.includes("Responsável pelo acompanhamento: Coordenação de demonstração"));
});

test("ESC-37 · orientação geral só para destinos nos núcleos do coordenador (nega por padrão)", () => {
  const h = createHarness();
  const jv = h.load("src/domain/journey-view.ts");
  assert.equal(jv.inCoordinationScope(["KIDS"], "Iniciação Musical · IM1"), true);
  assert.equal(jv.inCoordinationScope(["KIDS"], "Iniciação Musical"), true, "nome do formulário de publicação");
  assert.equal(jv.inCoordinationScope(["KIDS"], "Formação Musical"), false);
  assert.equal(jv.inCoordinationScope([], "Base Musical"), false, "sem atribuição, nega");
  assert.equal(jv.inCoordinationScope(["KIDS", "Base Musical", "Formação Musical 7+"], "Núcleo inexistente"), false);
  // Coordenação de demonstração (três núcleos): a publicação da C-06 continua.
  h.render("C-06", "helena-v");
  const f = h.form("guidance-publish");
  const s = f.onSave(h.state, { title: "Assunto", stage: "Todas", instrument: "Todas", person: "Todos", group: "Todas", nucleus: "Formação Musical", text: "Orientação fictícia" });
  assert.equal(s.professor.guidance["Formação Musical"].text, "Orientação fictícia");
  h.state = s;
  assert.ok(text(h.render("C-05", "helena-v")).includes("Orientação fictícia"), "C-05 mostra a orientação aplicável");
});

test("GOV-03 · coordenação sem o núcleo: sem contato, sem publicar e recusa (E-PERM) na C-06", () => {
  const h = createHarness();
  const accounts = h.load("src/data/coordination-accounts.ts");
  const demo = accounts.COORDINATION_ACCOUNTS.find((a) => a.id === accounts.DEMO_COORDINATION_ACCOUNT);
  demo.nuclei = ["KIDS"]; // só nesta instância do harness (dados fictícios)
  const outside = text(h.render("C-05", "helena-v"));
  assert.ok(!outside.includes("Responsável financeiro (contratante)"), "contato só nos núcleos do coordenador");
  assert.ok(!outside.includes("Publicar orientação"));
  assert.ok(text(h.render("C-05", "lia-t")).includes("Responsável financeiro (contratante)"), "KIDS no escopo");
  h.render("C-06", "helena-v");
  const { OUT_OF_SCOPE } = h.load("src/domain/journey-view.ts");
  const f = h.form("guidance-publish");
  const v = { title: "Assunto", stage: "Todas", instrument: "Todas", person: "Todos", group: "Todas", text: "Orientação fictícia" };
  assert.throws(() => f.onSave(h.state, { ...v, nucleus: "Formação Musical" }), (e) => e.message === OUT_OF_SCOPE);
  assert.ok(f.onSave(h.state, { ...v, nucleus: "Iniciação Musical" }).professor.guidance["Iniciação Musical"]);
  // Direção: visão consolidada dos três núcleos.
  assert.ok(text(h.render("C-05", "helena-v", undefined, { acting: "direcao" })).includes("Responsável financeiro (contratante)"));
});
