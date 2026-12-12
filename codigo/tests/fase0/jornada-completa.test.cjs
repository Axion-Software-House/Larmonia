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
// F2 (09/12/2026, migração autorizada pelo responsável): a P-03 lê do
// servidor; aqui, com respostas fictícias da API (harness). A C-05 continua
// no estado de demonstração até a Coordenação ser ligada.
const JH = "00000000-0000-4000-8000-0000000000a1";
const p03Api = (h, { titular, nivel, especialista }) => {
  h.hoje = { iso: "2026-12-09", rotulo: "Quarta-feira, 9 de dezembro" };
  const base = `/api/professor/jornadas/${JH}/`;
  h.api[base + "aulas/"] = [];
  h.api[base + "momento-atual/"] = { vigente: null, historico: [], revisaoPendente: false, dataReferencia: "2026-12-09" };
  h.api[base + "singular/"] = {
    ativo: true, foco: "Foco fictício", nivel, especialista, estrategias: ["Estratégia fictícia"],
    responsavel: "Coordenação de demonstração", revisao: "2026-12-30", situacao: "Em acompanhamento",
  };
  h.api[base + "orientacoes/"] = { orientacoes: [] };
  h.api[base + "relatorio/"] = { situacao: "Em elaboração", versoes: [] };
  h.api[base + "marcos/"] = [];
  h.api[base + "mapa/"] = { misa: false, versao: 0, versaoConteudo: 0, autorNome: null, data: null };
  h.api["/api/professor/apoio/"] = [];
  h.api["/api/professor/indicacoes/"] = [];
  h.api["/api/professor/agenda/"] = { dataReferencia: "2026-12-09", aulas: [] };
  h.api[base] = {
    id: JH, versao: 1, pessoaId: "x", pessoaNome: "Helena", nucleoId: "base-musical", nucleoNome: "Base Musical",
    descricao: "Violino", etapa: null, titular: { profissionalId: "t", nome: titular, desde: "2026-02-01" }, meuPapel: "titular",
  };
};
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
  h.usarApiCoordenacao();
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
  // Jornada do servidor (UUID): vai à leitura da Jornada completa, sem a
  // recusa pelos dados de demonstração (conferência no navegador, 12/12/2026).
  const doServidor = h.render("C-05", "00000000-0000-4000-8000-0000000000c5");
  assert.ok(doServidor.includes("lj-page"), "leitura da Jornada completa");
  assert.ok(!doServidor.includes("Voltar à lista"), "sem a recusa da demonstração");
});

test("PDV-03 · responsável da matrícula como responsável financeiro (contratante), nunca legal", () => {
  const h = createHarness();
  h.usarApiCoordenacao();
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
  h.usarApiCoordenacao();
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
  h.usarApiCoordenacao();
  h.state.professor.singular["helena-v"] = singular(LEVEL3);
  p03Api(h, { titular: "Prof(a) Marina Alves", nivel: LEVEL3, especialista: SPECIALIST });
  let t = text(h.render("P-03", JH));
  assert.ok(t.includes("Responsável pelo acompanhamento: Coordenação de demonstração"));
  assert.ok(t.includes(LEVEL3 + " · Professor titular: Prof(a) Marina Alves"));
  assert.ok(!t.includes(SPECIALIST), "sem titular e especializado separados");
  assert.doesNotMatch(t, /Especialista:|Professor especializado/);
  // Troca definitiva registrada na C-14: o especialista passa a ser o titular.
  h.state.coordination.transitions = [
    ...(h.state.coordination.transitions || []),
    { id: "t-nivel3", pid: "helena-v", type: "Troca definitiva", teacher: SPECIALIST, previous: "Prof(a) Marina Alves", start: "2026-09-10", at: "2026-09-10T10:00:00Z" },
  ];
  // No servidor, a troca definitiva muda o titular vigente da Jornada.
  p03Api(h, { titular: SPECIALIST, nivel: LEVEL3, especialista: SPECIALIST });
  t = text(h.render("P-03", JH));
  assert.ok(t.includes(LEVEL3 + " · Professor titular: " + SPECIALIST));
  assert.doesNotMatch(t, /Especialista:|Professor especializado/);
  const c05 = text(h.render("C-05", "helena-v"));
  assert.ok(c05.includes("Professor titular: " + SPECIALIST));
  assert.ok(c05.includes("Professor anterior: Prof(a) Marina Alves"));
  assert.doesNotMatch(c05, /Professor especializado/);
});

test("CF-10 · Níveis 1 e 2: titular mantido e professor especializado identificado (P-03 e C-05)", () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  h.state.professor.singular["helena-v"] = singular("Nível 2 — Adaptação pedagógica integrada");
  p03Api(h, { titular: "Prof(a) Marina Alves", nivel: "Nível 2 — Adaptação pedagógica integrada", especialista: SPECIALIST });
  const p03 = text(h.render("P-03", JH));
  assert.ok(p03.includes("Professor especializado: " + SPECIALIST));
  assert.ok(!p03.includes("Especialista:"));
  const c05 = text(h.render("C-05", "helena-v"));
  assert.ok(c05.includes("Professor titular: Prof(a) Marina Alves"));
  assert.ok(c05.includes("Professor especializado: " + SPECIALIST));
  assert.ok(c05.includes("Responsável pelo acompanhamento: Coordenação de demonstração"));
});

test("ESC-37 · orientação geral só para destinos nos núcleos do coordenador (nega por padrão)", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  const jv = h.load("src/domain/journey-view.ts");
  assert.equal(jv.inCoordinationScope(["KIDS"], "Iniciação Musical · IM1"), true);
  assert.equal(jv.inCoordinationScope(["KIDS"], "Iniciação Musical"), true, "nome do formulário de publicação");
  assert.equal(jv.inCoordinationScope(["KIDS"], "Formação Musical"), false);
  assert.equal(jv.inCoordinationScope([], "Base Musical"), false, "sem atribuição, nega");
  assert.equal(jv.inCoordinationScope(["KIDS", "Base Musical", "Formação Musical 7+"], "Núcleo inexistente"), false);
  // Coordenação de demonstração (três núcleos): a publicação da C-06 continua.
  h.render("C-06", "helena-v");
  const f = h.form("guidance-publish");
  await f.onSubmit({ title: "Assunto", stage: "Todas", instrument: "Todas", person: "Todos", group: "Todas", nucleus: "Formação Musical", text: "Orientação fictícia" });
  assert.equal(h.state.professor.guidance["Formação Musical"].text, "Orientação fictícia");
  assert.ok(text(h.render("C-05", "helena-v")).includes("Orientação fictícia"), "C-05 mostra a orientação aplicável");
});

test("GOV-03 · coordenação sem o núcleo: sem contato, sem publicar e recusa (E-PERM) na C-06", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  const accounts = h.load("src/data/coordination-accounts.ts");
  const demo = accounts.COORDINATION_ACCOUNTS.find((a) => a.id === accounts.DEMO_COORDINATION_ACCOUNT);
  demo.nuclei = ["KIDS"]; // só nesta instância do harness (dados fictícios)
  const outside = text(h.render("C-05", "helena-v"));
  assert.ok(!outside.includes("Responsável financeiro (contratante)"), "contato só nos núcleos do coordenador");
  assert.ok(!outside.includes("Publicar orientação"));
  assert.ok(text(h.render("C-05", "lia-t")).includes("Responsável financeiro (contratante)"), "KIDS no escopo");
  h.render("C-06", "helena-v");
  const f = h.form("guidance-publish");
  const v = { title: "Assunto", stage: "Todas", instrument: "Todas", person: "Todos", group: "Todas", text: "Orientação fictícia" };
  await assert.rejects(() => f.onSubmit({ ...v, nucleus: "Formação Musical" }), (e) => e.codigo === "E-PERM");
  await f.onSubmit({ ...v, nucleus: "Iniciação Musical" });
  assert.ok(h.state.professor.guidance["Iniciação Musical"]);
  // Direção: visão consolidada dos três núcleos.
  assert.ok(text(h.render("C-05", "helena-v", undefined, { acting: "direcao" })).includes("Responsável financeiro (contratante)"));
});
