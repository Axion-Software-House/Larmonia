// Fase 0 · Matriz de testes negativos (Frente 2 · RQ-29 e RQ-30).
// Dimensões: perfil, operação, objeto, Jornada, titularidade, período,
// categoria, concessão, designação, impedimento e finalidade.
//
// Atenção (Frente 2): o protótipo não tem servidor nem autenticação. Um teste
// que passa aqui demonstra a regra no domínio do navegador, NÃO autorização
// segura em produção. Casos que dependem de servidor ficam como `todo` e são
// classificados como Pendente na matriz E3.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const PROF = "Prof(a) Marina Alves"; // autor fictício do protótipo (DV-06)
const OUTRO = "Prof(a) Outro Fictício";

test("NEG Objeto · homônimos são pessoas distintas por identificador, nunca pelo nome", () => {
  const h = createHarness();
  const { personById, people } = h.load("src/data/catalog.ts");
  const a = personById("helena-v");
  const b = personById("helena-c");
  assert.equal(a.name, b.name, "fixture tem homônimos");
  assert.notEqual(a.id, b.id);
  assert.equal(people.filter((p) => p.name === a.name).length, 2);
  // Registros de uma não aparecem na outra.
  const rules = h.load("src/domain/shared-rules.ts");
  const s = rules.submitReport(h.state, "helena-v", h.state.professor.reports["helena-v"], { r0: "x" }, { labels: ["a"], author: PROF, today: "2026-09-14" });
  assert.ok(s.professor.reports["helena-v"]);
  assert.equal(s.professor.reports["helena-c"], h.state.professor.reports["helena-c"]);
});

test("NEG Titularidade · carteira ativa e posse da Jornada só para o titular", () => {
  const h = createHarness();
  const { personById } = h.load("src/data/catalog.ts");
  const resp = h.load("src/domain/responsibility.ts");
  const people = h.load("src/domain/people.ts");
  const v = personById("helena-v");
  const c = personById("helena-c");
  assert.equal(resp.ownsJourney(h.state, "helena-v", PROF), true);
  assert.equal(resp.ownsJourney(h.state, "helena-v", OUTRO), false, "outro professor");
  assert.equal(resp.ownsJourney(h.state, "helena-c", PROF), false, "Jornada de outro professor (other)");
  assert.equal(resp.ownsJourney(h.state, undefined, PROF), false, "sem Jornada");
  assert.equal(resp.ownsJourney(h.state, "inexistente", PROF), false);
  assert.equal(people.inActiveRoster(h.state, v, PROF), true);
  assert.equal(people.inActiveRoster(h.state, v, OUTRO), false);
  assert.equal(people.inActiveRoster(h.state, c, PROF), false);
});

test("NEG Titularidade + período · após troca definitiva, o antigo titular perde a carteira ativa", () => {
  const h = createHarness();
  const { personById } = h.load("src/data/catalog.ts");
  const { saveTransition } = h.load("src/features/coordenacao/transitions-view.tsx");
  const people = h.load("src/domain/people.ts");
  const resp = h.load("src/domain/responsibility.ts");
  const p = personById("helena-v");
  const s = saveTransition(h.state, p, { type: "Troca definitiva", teacher: OUTRO, start: "2026-09-10", end: "", note: "", reason: "teste" }, "Coord");
  assert.equal(people.inActiveRoster(s, p, PROF), false);
  assert.equal(resp.ownsJourney(s, "helena-v", PROF), false);
  assert.equal(resp.ownsJourney(s, "helena-v", OUTRO), true);
});

test("NEG Titularidade · pedido de apoio visível só ao titular (ou a quem atuou num pedido encerrado)", () => {
  const h = createHarness();
  const resp = h.load("src/domain/responsibility.ts");
  const r = h.state.supports.find((x) => x.id === "apoio-demo-1");
  assert.equal(resp.supportVisibleTo(h.state, r, PROF), true);
  assert.equal(resp.supportVisibleTo(h.state, r, OUTRO), false);
  const encerrado = { ...r, state: "Concluído", log: [...r.log, { author: OUTRO, text: "x", at: "2026-09-01" }] };
  assert.equal(resp.supportVisibleTo(h.state, encerrado, OUTRO), true, "histórico de quem atuou");
  const aberto = { ...encerrado, state: "Em acompanhamento" };
  assert.equal(resp.supportVisibleTo(h.state, aberto, OUTRO), false, "aberto: só o titular");
});

test("NEG Finalidade/categoria · entradas internas da Coordenação ficam fora do histórico do professor", () => {
  const h = createHarness();
  const sup = h.load("src/domain/support.ts");
  const r = h.state.supports.find((x) => x.id === "apoio-demo-1");
  const comInterna = { ...r, log: [...r.log, { kind: "note", internal: true, text: "Fundamentação restrita fictícia", author: "Coord", at: "2026-09-14" }] };
  const pub = sup.publicLog(comInterna);
  assert.equal(pub.length, r.log.length);
  assert.ok(!pub.some((l) => l.internal));
  assert.ok(!JSON.stringify(pub).includes("Fundamentação restrita fictícia"));
});

test("NEG Operação · professor não edita observação de outro autor (aula: ESC-01 em registros-professor)", () => {
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  const s1 = rules.saveMisaObservation(h.state, { date: "2026-09-10", text: "obs", support: "" }, { personId: "lia-t", stage: "IM2", reference: "ref", old: undefined, author: PROF, today: "2026-09-14", dimensions: [] });
  const { approved, list } = h.load("src/domain/records.ts");
  const rec = list(approved(s1).evolution).find((r) => r.person === "lia-t" && r.author === PROF);
  assert.ok(rec);
  assert.throws(
    () => rules.saveMisaObservation(s1, { date: "2026-09-11", text: "alterado", support: "" }, { personId: "lia-t", stage: "IM2", reference: "ref", old: rec, author: OUTRO, today: "2026-09-14", dimensions: [] }),
    /observações próprias/,
  );
});

test("NEG Período · observação com data futura é recusada", () => {
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  assert.throws(
    () => rules.saveMisaObservation(h.state, { date: "2026-09-15", text: "obs", support: "" }, { personId: "lia-t", stage: "IM2", reference: "ref", old: undefined, author: PROF, today: "2026-09-14" }),
    /data até hoje/,
  );
});

test("NEG Operação · Coordenação não decide relatório que não está em análise", () => {
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  const old = { values: ["x"], state: "Aprovado", version: 1 };
  const s = { ...h.state, professor: { ...h.state.professor, reports: { ...h.state.professor.reports, "helena-v": old } } };
  assert.throws(() => rules.decideReport(s, "helena-v", old, { action: "Aprovar esta versão" }, "Coord"), /Aguarde o reenvio/);
  const em = { ...old, state: "Em análise" };
  const s2 = { ...s, professor: { ...s.professor, reports: { ...s.professor.reports, "helena-v": em } } };
  assert.throws(() => rules.decideReport(s2, "helena-v", em, { action: "Devolver para ajuste", comment: " " }, "Coord"), /ajuste necessário/);
});

test("NEG Designação · C-14 não transfere a Jornada para o próprio titular", () => {
  const h = createHarness();
  const { personById } = h.load("src/data/catalog.ts");
  const { saveTransition } = h.load("src/features/coordenacao/transitions-view.tsx");
  assert.throws(() => saveTransition(h.state, personById("helena-v"), { type: "Troca definitiva", teacher: PROF, start: "2026-09-10", end: "", note: "", reason: "" }, "Coord"), /já é o titular/);
});

test("DIVERGÊNCIA DV-11 · rota direta para Jornada de outro professor renderiza a tela e oferece o formulário (sem autorização no servidor)", () => {
  // F2 (09/12/2026, migração autorizada pelo responsável): DV-11 resolvida na
  // P-09. A tela lê do servidor, que recusa Jornada fora da carteira com
  // E-PERM, sem revelar se existe (RQ-30; tests/fase1/relatorio-ciclos.test.ts
  // e autorizacao.test.ts). Sem leitura, a tela não oferece o formulário.
  const h = createHarness();
  const J = "00000000-0000-4000-8000-0000000000c1";
  const recusa = { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
  h.api[`/api/professor/jornadas/${J}/`] = recusa;
  h.api[`/api/professor/jornadas/${J}/relatorio/`] = recusa;
  const html = h.render("P-09", J);
  assert.ok(!h.forms.some((x) => String(x.id).startsWith("report:")), "sem formulário para Jornada fora da carteira");
  assert.match(html, /Jornada não encontrada/, "mesma mensagem de Jornada inexistente");
});

// Casos que dependem de servidor, identidade autenticada ou dados que o protótipo não possui.
// Classificados como Pendente (E3). Não são declarados conformes por simulação no navegador.
test.todo("ESPERADO DV-11 · RQ-29 Jornada fora da carteira: o servidor recusa leitura e escrita (E-AUT), independentemente da rota digitada");
test.todo("RQ-29 Perfil · professor autenticado não executa operação da Coordenação ou da Direção (escopo verificado no servidor)");
test.todo("RQ-29 Impedimento · registro bloqueado quando há impedimento declarado da pessoa para o objeto");
test.todo("RQ-29 Concessão · concessão extraordinária vencida não autoriza acesso (relógio do servidor, não do navegador)");
test.todo("RQ-29 Designação · ninguém atribui a si mesmo competência ou designação (autoatribuição recusada)");
test.todo("RQ-29 Finalidade C3 · dado sensível só é lido com finalidade registrada e por perfil autorizado");
test.todo("RQ-29 MFA · Direção e Coordenação sem segundo fator não acessam operações (D5)");
test.todo("RQ-30 Inferência · contagens, listas e mensagens de erro não revelam a existência de registros fora do escopo");
test.todo("RQ-30 Inferência · busca por homônimo não revela Jornada de outro professor");
test.todo("RQ-29 Autoria · autor e data vêm da sessão autenticada e do relógio do servidor, nunca do formulário (DV-06, DV-07)");
