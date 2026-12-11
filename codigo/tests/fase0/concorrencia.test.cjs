// Fase 0 · Concorrência e idempotência (Frente 3).
// Mecanismos: assertVersion (registros), assertLogLength (pedidos de apoio),
// expectedEvents (encaminhamentos). Divergências: DV-03 (ESC-36), DV-08 (ESC-26).
// Nada aqui implementa concorrência dependente de banco ou servidor: os testes
// registram o comportamento atual do protótipo e marcam como pendente (todo)
// o comportamento esperado para a futura camada de serviços.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const AT = "2026-09-14T10:00:00.000Z";

test("assertVersion · recusa gravação quando o registro mudou depois da leitura", () => {
  const h = createHarness();
  const { assertVersion } = h.load("src/domain/records.ts");
  const lido = { id: "r1", text: "a", version: 1 };
  assert.doesNotThrow(() => assertVersion({ ...lido }, lido));
  assert.doesNotThrow(() => assertVersion(undefined, undefined), "registro novo: sem versão anterior");
  assert.throws(() => assertVersion({ ...lido, text: "b" }, lido), /Este registro mudou/);
  assert.throws(() => assertVersion(lido, undefined), /Este registro mudou/, "criado por outra sessão entre a leitura e a gravação");
});

test("assertVersion · ESC-04 envio do relatório com versão desatualizada é recusado", () => {
  const h = createHarness();
  const rules = h.load("src/domain/shared-rules.ts");
  const ctx = { labels: ["a"], author: "Prof(a) Teste", today: "2026-09-14" };
  const s1 = rules.submitReport(h.state, "helena-v", h.state.professor.reports["helena-v"], { r0: "v1" }, ctx);
  assert.throws(
    () => rules.submitReport(s1, "helena-v", h.state.professor.reports["helena-v"], { r0: "v1 de novo" }, ctx),
    /mudou/,
    "segundo envio a partir da mesma leitura não grava (sem duplicidade)",
  );
});

test("assertLogLength · pedido de apoio: retorno com histórico desatualizado é recusado", () => {
  const h = createHarness();
  const sup = h.load("src/domain/support.ts");
  const r = h.state.supports.find((x) => x.id === "apoio-demo-1");
  const n = r.log.length;
  assert.throws(() => sup.assertLogLength(r, n + 1), (e) => e.message === sup.STALE_LOG);
  assert.doesNotThrow(() => sup.assertLogLength(r, n));
  assert.doesNotThrow(() => sup.assertLogLength(undefined, 0), "pedido novo: histórico vazio");
});

test("expectedEvents · encaminhamento: ato com contagem de eventos desatualizada é recusado; repetição não duplica", () => {
  const h = createHarness();
  const fw = h.load("src/domain/forwarding.ts");
  let s = fw.applyDecision(h.state, {
    supportId: "apoio-demo-1", person: "helena-v", decisionKey: "decision:apoio-demo-1", decisionVersion: 1,
    request: "Providência fictícia", responsible: "Coordenação", due: "2026-11-30", at: AT, author: "Direção (teste)",
  });
  const f = fw.forwardings(s)[0];
  assert.equal(f.events.length, 1);
  const act = { at: AT, author: "Coordenação (teste)", origin: "coordenacao", text: "", expectedEvents: 1 };
  s = fw.actOnForwarding(s, f.id, "recebimento", act);
  assert.equal(fw.forwardings(s)[0].events.length, 2);
  assert.throws(() => fw.actOnForwarding(s, f.id, "recebimento", act), (e) => e.message === fw.STALE_FORWARDING, "segundo clique com a tela antiga");
  // Mesma decisão reaplicada sem mudança: idempotente (nenhum evento novo).
  const again = fw.applyDecision(s, {
    supportId: "apoio-demo-1", person: "helena-v", decisionKey: "decision:apoio-demo-1", decisionVersion: 1,
    request: "Providência fictícia", responsible: "Coordenação", due: "2026-11-30", at: AT, author: "Direção (teste)",
  });
  assert.equal(again, s);
});

test("Idempotência · pedido de apoio duplicado sobre o mesmo assunto aberto é recusado", () => {
  const h = createHarness();
  const sup = h.load("src/domain/support.ts");
  const r = h.state.supports.find((x) => x.id === "apoio-demo-1");
  const input = { person: r.person, kind: r.kind, context: "c", strategies: ["e"], priority: sup.teacherPriorities[0] };
  assert.throws(() => sup.createSupport(h.state, input, "novo-1", AT), /Já existe um pedido aberto/);
  assert.throws(() => sup.createSupport(h.state, { ...input, kind: "  " + r.kind.toUpperCase() + " " }, "novo-2", AT), /Já existe um pedido aberto/, "comparação sem caixa e espaços");
});

test("DIVERGÊNCIA DV-08 · ESC-26 abertura de ciclo repetida cria dois ciclos idênticos", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  h.render("C-06", "helena-v", undefined, { novo: "1" });
  const f = h.form("cycle-create");
  const v = { kind: "Relatório semestral", name: "Ciclo repetido", deadline: "2026-09-30", audience: "Jornada selecionada", person: "Helena Duarte · Violino" };
  await f.onSubmit(v);
  await f.onSubmit(v);
  const iguais = h.state.coordination.cycles.filter((c) => c.name === "Ciclo repetido");
  assert.equal(iguais.length, 2, "comportamento atual: sem chave de idempotência");
  assert.notEqual(iguais[0].id, iguais[1].id);
});
test.todo("ESPERADO DV-08 · repetir a abertura do mesmo ciclo (mesma chave de requisição) devolve o ciclo já criado (camada de serviços, Fase 1)");

/*
 * ESC-36 · C-14 troca e substituição de professor (DV-03).
 * Comportamento atual: o formulário `transition:<jornada>` não carrega versão
 * nem contagem de transições lidas. `saveTransition` recalcula titular e
 * conflitos sobre o estado do momento da gravação; não confere se a tela que o
 * coordenador via ainda corresponde a esse estado.
 */
function c14(h, pid = "helena-v") {
  h.render("C-14", pid);
  const f = h.form("transition:" + pid);
  assert.ok(f, "formulário C-14 disponível");
  return f;
}

test("ESC-36 · validações atuais da C-14 (sem professor, mesmo titular, vigência, sobreposição)", () => {
  const h = createHarness();
  const { saveTransition } = h.load("src/features/coordenacao/transitions-view.tsx");
  const { personById } = h.load("src/data/catalog.ts");
  const { currentTeacher } = h.load("src/domain/people.ts");
  const p = personById("helena-v");
  const titular = currentTeacher(h.state, p);
  const base = { type: "Substituição pontual", teacher: "Prof(a) Substituta Fictícia", start: "2026-09-10", end: "2026-09-14", note: "", reason: "Teste" };
  assert.throws(() => saveTransition(h.state, p, { ...base, teacher: " " }, "Coord"), /Informe o professor/);
  assert.throws(() => saveTransition(h.state, p, { ...base, teacher: titular }, "Coord"), /já é o titular/);
  assert.throws(() => saveTransition(h.state, p, { ...base, end: "2026-09-01" }, "Coord"), /vigência válida/);
  const s1 = saveTransition(h.state, p, base, "Coord");
  assert.throws(() => saveTransition(s1, p, base, "Coord"), /Já existe substituição/, "repetição da mesma substituição não duplica");
});

test("DIVERGÊNCIA DV-03 · ESC-36 formulário C-14 aberto antes de outra troca ainda grava sobre o estado novo", () => {
  const h = createHarness();
  const { personById } = h.load("src/data/catalog.ts");
  const { currentTeacher } = h.load("src/domain/people.ts");
  const p = personById("helena-v");
  const titularLido = currentTeacher(h.state, p);
  // Coordenador A abre a C-14 (lê o titular atual).
  const telaA = c14(h);
  // Coordenador B, em outra sessão, registra troca definitiva com vigência já iniciada.
  const telaB = c14(h);
  h.state = telaB.onSave(h.state, { type: "Troca definitiva", teacher: "Prof(a) B Fictícia", start: "2026-09-10", end: "", note: "", reason: "Sessão B" });
  assert.equal(currentTeacher(h.state, p), "Prof(a) B Fictícia");
  const transicoesAntes = h.state.coordination.transitions.length;
  // A grava com a tela antiga: nenhuma conferência de versão; a troca de B é sucedida em silêncio.
  h.state = telaA.onSave(h.state, { type: "Troca definitiva", teacher: "Prof(a) A Fictícia", start: "2026-09-11", end: "", note: "", reason: "Sessão A" });
  const ultima = h.state.coordination.transitions.at(-1);
  assert.equal(h.state.coordination.transitions.length, transicoesAntes + 1, "comportamento atual: grava");
  assert.equal(ultima.previous, "Prof(a) B Fictícia", "o anterior registrado não é o titular que A via");
  assert.notEqual(ultima.previous, titularLido);
  assert.equal(currentTeacher(h.state, p), "Prof(a) A Fictícia");
});

test("DIVERGÊNCIA DV-03 · ESC-36 substituição gravada com tela antiga após troca definitiva", () => {
  const h = createHarness();
  const { personById } = h.load("src/data/catalog.ts");
  const p = personById("helena-v");
  const telaA = c14(h);
  h.state = c14(h).onSave(h.state, { type: "Troca definitiva", teacher: "Prof(a) B Fictícia", start: "2026-09-10", end: "", note: "", reason: "Sessão B" });
  h.state = telaA.onSave(h.state, { type: "Substituição pontual", teacher: "Prof(a) C Fictícia", start: "2026-09-11", end: "2026-09-14", note: "", reason: "Sessão A" });
  const sub = h.state.coordination.transitions.at(-1);
  assert.equal(sub.type, "Substituição pontual");
  assert.equal(sub.previous, "Prof(a) B Fictícia", "substitui um titular que A não viu na tela");
});

test.todo("ESPERADO DV-03 · ESC-36 a gravação da C-14 confere a versão da Jornada (titular e transições lidas) e recusa com E-VER quando mudou (camada de serviços, Fase 1)");
test.todo("ESPERADO DV-03 · ESC-36 a conferência e a gravação ocorrem na mesma transação do servidor (sem janela entre ler o titular e gravar a transição)");

test("Idempotência · ESC-18 e ESC-21 envio repetido cria dois registros (sem chave de operação)", async () => {
  const h = createHarness();
  // F2 (09/12/2026, migração autorizada pelo responsável): a P-14 grava no
  // servidor com chave de operação. Dois envios conferidos são dois registros
  // (chaves diferentes); a nova tentativa depois de uma falha repete a mesma
  // chave, e o servidor devolve o resultado anterior sem gravar de novo
  // (tests/fase1/professor-inconsistencia-orientacao.test.ts).
  const J = "00000000-0000-4000-8000-0000000000a1";
  h.api["/api/professor/inconsistencias/"] = { inconsistencias: [] };
  h.render("P-14", J);
  const issue = h.form("issue:" + J);
  const vi = { kind: "Horário", name: "Helena", description: "Conferir horário", relatedDate: "" };
  h.apiErrors["/api/professor/inconsistencias/"] = { codigo: "E-TMP", mensagem: "Falha temporária." };
  await assert.rejects(issue.onSubmit(vi));
  delete h.apiErrors["/api/professor/inconsistencias/"];
  await issue.onSubmit(vi);
  await issue.onSubmit(vi);
  const chaves = h.sent.map((x) => x.corpo.chaveOperacao);
  assert.equal(chaves[0], chaves[1], "nova tentativa depois da falha usa a mesma chave");
  assert.notEqual(chaves[1], chaves[2], "segundo envio conferido: outra chave, outro registro (ESC-18)");
  h.render("S-11");
  const tech = h.form("technical-new:");
  const vt = { kind: "Navegação ou botão", screen: "P-04", occurredAt: "2026-09-14", text: "Botão sem resposta" };
  const s2 = tech.onSave(tech.onSave(h.state, vt), vt);
  assert.equal(s2.professor.supportTickets.filter((x) => x.text === "Botão sem resposta").length, 2, "comportamento atual (ESC-21)");
});
test.todo("ESPERADO E-DUP · ESC-14, ESC-18, ESC-21, ESC-26 e ESC-31 aceitam chave de operação; reenvio com a mesma chave devolve o resultado anterior sem gravar (camada de serviços)");
