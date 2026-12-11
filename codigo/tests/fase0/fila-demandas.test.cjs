// VC-06 · Fila compartilhada de demandas (C-02, C-03): CT-06 (assumir),
// CT-07 (transferir, devolver, reatribuir) e CT-18 (perda de atribuição).
// Critérios de aceite (CA v1.6): só um responsável; o perdedor recebe E-VER e
// vê o responsável atual; histórico com uma única entrada de assunção;
// histórico com responsável anterior, novo e justificativa; destino sem o
// núcleo devolve E-PERM; sem justificativa devolve E-VAL.
// VC-18 · P-06 e notificações sem promessa de sigilo perante as diretoras.
// Dados fictícios (contas de src/data/coordination-accounts.ts).
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const ANA = "ana-lima"; // KIDS, Base Musical, Formação Musical 7+
const B = "coordenacao-ficticia-b"; // KIDS, Base Musical (sem Formação)
const C = "coordenacao-ficticia-c"; // Formação Musical 7+
const AT = "2026-09-15T13:00:00.000Z";

function setup() {
  const h = createHarness();
  const q = h.load("src/domain/support-queue.ts");
  // F2 (10/12/2026, autorizado pelo responsável): a C-02/C-03 deixou de ter o
  // contexto de demonstração (contas e núcleo vêm do servidor). As regras do
  // domínio, que o servidor aplica, seguem testadas com o mesmo contexto
  // fictício, montado aqui como estava em queue-card.tsx.
  const { COORDINATION_ACCOUNTS } = h.load("src/data/coordination-accounts.ts");
  const { personById } = h.load("src/data/catalog.ts");
  const { nucleusOfJourney } = h.load("src/domain/encounter-flow.ts");
  const queueContext = {
    accounts: COORDINATION_ACCOUNTS,
    nucleusOf: (s) => nucleusOfJourney(personById(s.person)?.nucleus || ""),
  };
  const sup = h.state.supports[0]; // helena-v · Formação Musical
  const get = (s) => s.supports.find((x) => x.id === sup.id);
  const code = (c) => (e) => e instanceof q.QueueError && e.code === c;
  return { h, q, ctx: queueContext, id: sup.id, get, code };
}

test("CT-06 · assumir: disponível na fila → em condução pela conta, com uma entrada restrita", () => {
  const { h, q, ctx, id, get } = setup();
  assert.equal(ctx.nucleusOf(get(h.state)), "Formação Musical 7+");
  assert.equal(q.queueStatus(get(h.state)), "Disponível na fila");
  const n = get(h.state).log.length;
  const s = q.assumeSupport(h.state, id, { account: ANA, expectedLogLength: n, at: AT }, ctx);
  const r = get(s);
  assert.deepEqual(r.holder, { id: ANA, name: "Ana Lima · Coordenação" });
  assert.equal(q.queueStatusLabel(r), "Em condução · Ana Lima · Coordenação");
  const entry = r.log.at(-1);
  assert.equal(entry.kind, "assignment");
  assert.equal(entry.assignment, "assumir");
  assert.equal(entry.author, "Ana Lima · Coordenação");
  assert.equal(entry.at, AT);
  assert.equal(entry.internal, true, "restrita: não vai às telas P");
  assert.ok(entry.id, "entrada nova com identificador");
  const sup = h.load("src/domain/support.ts");
  assert.ok(!sup.publicLog(r).some((l) => l.kind === "assignment"));
  assert.equal(r.responsible, get(h.state).responsible, "responsável pelo próximo passo inalterado");
});

test("CT-06 · concorrência: o primeiro grava; o segundo recebe E-VER e vê o responsável atual", () => {
  const { h, q, ctx, id, get, code } = setup();
  const n = get(h.state).log.length; // mesma leitura para as duas contas
  const s1 = q.assumeSupport(h.state, id, { account: ANA, expectedLogLength: n, at: AT }, ctx);
  assert.throws(
    () => q.assumeSupport(s1, id, { account: C, expectedLogLength: n, at: AT }, ctx),
    (e) => code("E-VER")(e) && e.message.includes("Ana Lima · Coordenação"),
  );
  const r = get(s1);
  assert.equal(r.holder.id, ANA, "só um responsável");
  assert.equal(r.log.filter((l) => l.assignment === "assumir").length, 1, "uma única entrada de assunção");
});

test("CT-06 · conta sem o núcleo da demanda não assume (E-PERM); demanda encerrada não é assumida", () => {
  const { h, q, ctx, id, get, code } = setup();
  const n = get(h.state).log.length;
  assert.throws(() => q.assumeSupport(h.state, id, { account: B, expectedLogLength: n, at: AT }, ctx), code("E-PERM"));
  assert.throws(() => q.assumeSupport(h.state, id, { account: "desconhecida", expectedLogLength: n, at: AT }, ctx), code("E-PERM"));
  assert.throws(() => q.assumeSupport(h.state, id, { account: ANA, expectedLogLength: n - 1, at: AT }, ctx), code("E-VER"));
  const closedState = { ...h.state, supports: h.state.supports.map((x) => (x.id === id ? { ...x, state: "Concluído" } : x)) };
  assert.throws(() => q.assumeSupport(closedState, id, { account: ANA, expectedLogLength: n, at: AT }, ctx), code("E-VAL"));
});

test("CT-07 · transferir: sem justificativa E-VAL; destino sem o núcleo E-PERM; só o responsável atual", () => {
  const { h, q, ctx, id, get, code } = setup();
  let s = q.assumeSupport(h.state, id, { account: ANA, expectedLogLength: get(h.state).log.length, at: AT }, ctx);
  const n = get(s).log.length;
  const base = { account: ANA, to: C, justification: "Redistribuição da fila do núcleo.", expectedLogLength: n, at: AT };
  assert.throws(() => q.transferSupport(s, id, { ...base, justification: "   " }, ctx), (e) => code("E-VAL")(e) && e.message === q.JUSTIFICATION_REQUIRED);
  assert.throws(() => q.transferSupport(s, id, { ...base, to: B }, ctx), (e) => code("E-PERM")(e) && e.message === q.TARGET_NO_NUCLEUS);
  assert.throws(() => q.transferSupport(s, id, { ...base, to: "" }, ctx), code("E-VAL"));
  assert.throws(() => q.transferSupport(s, id, { ...base, to: ANA }, ctx), code("E-VAL"));
  assert.throws(() => q.transferSupport(s, id, { ...base, account: C, to: ANA }, ctx), (e) => code("E-PERM")(e) && e.message === q.NOT_HOLDER);
  assert.throws(() => q.transferSupport(s, id, { ...base, expectedLogLength: n - 1 }, ctx), code("E-VER"));
  assert.equal(get(s).log.length, n, "recusas não gravam nada");
  s = q.transferSupport(s, id, base, ctx);
  const r = get(s);
  assert.deepEqual(r.holder, { id: C, name: "Coordenação Fictícia C" });
  const e = r.log.at(-1);
  assert.equal(e.assignment, "transferir");
  assert.equal(e.previousHolder, "Ana Lima · Coordenação");
  assert.equal(e.newHolder, "Coordenação Fictícia C");
  assert.equal(e.justification, "Redistribuição da fila do núcleo.");
  assert.equal(e.author, "Ana Lima · Coordenação");
  assert.equal(e.internal, true);
  // Depois da transferência, só o novo responsável altera (CT-07 item 8).
  assert.throws(() => q.returnToQueue(s, id, { account: ANA, justification: "x", expectedLogLength: r.log.length, at: AT }, ctx), code("E-PERM"));
});

test("CT-07 · devolver à fila: responsável atual, com justificativa; a demanda volta a ficar disponível", () => {
  const { h, q, ctx, id, get, code } = setup();
  let s = q.assumeSupport(h.state, id, { account: ANA, expectedLogLength: get(h.state).log.length, at: AT }, ctx);
  const n = get(s).log.length;
  assert.throws(() => q.returnToQueue(s, id, { account: ANA, justification: "", expectedLogLength: n, at: AT }, ctx), code("E-VAL"));
  s = q.returnToQueue(s, id, { account: ANA, justification: "Afastamento programado.", expectedLogLength: n, at: AT }, ctx);
  const r = get(s);
  assert.equal(r.holder, undefined);
  assert.equal(q.queueStatus(r), "Disponível na fila");
  const e = r.log.at(-1);
  assert.equal(e.assignment, "devolver");
  assert.equal(e.previousHolder, "Ana Lima · Coordenação");
  assert.equal(e.newHolder, "");
  assert.equal(e.justification, "Afastamento programado.");
  // Disponível de novo: outra conta com o núcleo assume.
  s = q.assumeSupport(s, id, { account: C, expectedLogLength: r.log.length, at: AT }, ctx);
  assert.equal(get(s).holder.id, C);
});

test("CT-07 · reatribuir é da Direção, com justificativa e destino com o núcleo", () => {
  const { h, q, ctx, id, get, code } = setup();
  const n = get(h.state).log.length;
  const base = { profile: "direcao", author: "Direção Fictícia", to: C, justification: "Equilíbrio da fila.", expectedLogLength: n, at: AT };
  assert.throws(() => q.reassignSupport(h.state, id, { ...base, profile: "coordenacao" }, ctx), code("E-PERM"));
  assert.throws(() => q.reassignSupport(h.state, id, { ...base, justification: "" }, ctx), code("E-VAL"));
  assert.throws(() => q.reassignSupport(h.state, id, { ...base, to: B }, ctx), code("E-PERM"));
  const s = q.reassignSupport(h.state, id, base, ctx);
  const e = get(s).log.at(-1);
  assert.equal(get(s).holder.id, C);
  assert.equal(e.assignment, "reatribuir");
  assert.equal(e.origin, "direcao");
  assert.equal(e.previousHolder, "");
});

test("CT-18 · perda de atribuição: volta à fila; sem outro coordenador vigente, pendente de atribuição institucional", () => {
  const { h, q, ctx, id, get } = setup();
  let s = q.assumeSupport(h.state, id, { account: C, expectedLogLength: get(h.state).log.length, at: AT }, ctx);
  // Com Ana ainda no núcleo: a demanda volta à fila.
  const after = { ...ctx, accounts: ctx.accounts.filter((a) => a.id !== C) };
  const back = q.releaseOnAssignmentEnd(s, { account: C, nucleus: "Formação Musical 7+", at: AT, author: "Procedimento autorizado" }, after);
  assert.equal(q.queueStatus(get(back)), "Disponível na fila");
  assert.equal(get(back).log.at(-1).assignment, "perda-de-atribuicao");
  // Sem outro coordenador com o núcleo: pendente, visível à Direção, que reatribui.
  const none = { ...ctx, accounts: ctx.accounts.filter((a) => !a.nuclei.includes("Formação Musical 7+")) };
  s = q.releaseOnAssignmentEnd(s, { account: C, nucleus: "Formação Musical 7+", at: AT, author: "Procedimento autorizado" }, none);
  assert.equal(q.queueStatus(get(s)), "Pendente de atribuição institucional");
  assert.equal(get(s).holder, undefined, "nenhuma demanda aberta continua com quem perdeu a atribuição");
  s = q.reassignSupport(s, id, { profile: "direcao", author: "Direção Fictícia", to: ANA, justification: "Atribuição institucional.", expectedLogLength: get(s).log.length, at: AT }, ctx);
  assert.equal(get(s).pendingAssignment, undefined);
  assert.equal(get(s).holder.id, ANA);
});

test("VC-06 · C-02 identifica o responsável e oferece Assumir; C-03 assume pela conferência", async () => {
  // F2 (10/12/2026, autorizado pelo responsável): C-02 e C-03 leem do
  // servidor; aqui, respostas fictícias da API (regras e escopo cobertos em
  // tests/fase1/coordenacao-apoio.test.ts, inclusive "o professor não vê
  // entradas da fila").
  const { h, id } = setup();
  const has = (html, re, msg) => assert.ok(re.test(html), msg || String(re));
  const hasNot = (html, re, msg) => assert.ok(!re.test(html), msg || "sem " + String(re));
  const sup = h.state.supports[0];
  h.hoje = { iso: "2026-09-15", rotulo: "Terça-feira, 15 de setembro" };
  h.api["/api/sessao/"] = { autenticado: true, competencias: ["coordenacao"] };
  const item = (o = {}) => ({
    id, jornadaId: "helena-v", pessoaNome: "Helena", descricao: "Violino", nucleoId: "formacao",
    nucleoNome: "Formação Musical 7+", assunto: sup.kind, prioridadeProfessor: sup.priority,
    prioridadeCoordenacao: null, situacao: sup.state, responsavel: null, docente: "Prof(a) Marina Alves",
    ator: "Aguardando professor", fila: "Disponível na fila", responsavelPrincipal: null, novidade: "",
    prazo: null, criadoEm: "2026-09-10T12:00:00.000Z", encaminhamento: null, podeAssumir: true,
    historicoEsperado: sup.log.length, ...o,
  });
  const pedido = (o = {}) => ({
    ...item(o), contexto: sup.context, estrategias: sup.strategies, destinosTransferencia: [
      { id: C, nome: "Coordenação Fictícia C" },
    ], avaliarNaReabertura: [], historico: [], registro: sup.log, encaminhamentos: [],
    souResponsavel: false, podeReatribuir: false, ...o,
  });
  // O pedido fictício está na fila "Aguardando professor".
  h.api["/api/coordenacao/apoio/"] = [item()];
  h.api[`/api/coordenacao/apoio/${id}/`] = pedido();
  h.drafts["coordination-queue"] = { tab: "Aguardando professor" };
  let html = h.render("C-02");
  has(html, /Disponível na fila/);
  has(html, />Assumir</);
  h.forceTrue = true;
  html = h.render("C-03", "helena-v", undefined, { s: id });
  has(html, /Responsável pela demanda/);
  const dialog = h.dialogs.find((d) => d.title === "Assumir demanda");
  assert.ok(dialog, "conferência antes de assumir");
  await dialog.onConfirm();
  const envio = h.sent.find((x) => x.p === `/api/coordenacao/apoio/${id}/assumir/`);
  assert.ok(envio, "assunção enviada ao servidor");
  assert.equal(envio.corpo.historicoEsperado, sup.log.length, "com o histórico esperado");
  h.forceTrue = false;
  // Resposta do servidor depois da assunção.
  const holder = { id: ANA, nome: "Ana Lima · Coordenação" };
  const assumida = { kind: "assignment", assignment: "assumir", internal: true, text: "Demanda assumida por Ana Lima · Coordenação.", author: "Ana Lima · Coordenação", at: AT, id: "e-assumir", newHolder: "Ana Lima · Coordenação", previousHolder: "" };
  h.api["/api/coordenacao/apoio/"] = [item({ fila: "Em condução", responsavelPrincipal: holder, podeAssumir: false })];
  h.api[`/api/coordenacao/apoio/${id}/`] = pedido({
    fila: "Em condução", responsavelPrincipal: holder, podeAssumir: false, souResponsavel: true,
    registro: [...sup.log, assumida], historicoEsperado: sup.log.length + 1,
  });
  html = h.render("C-02");
  has(html, /Em condução · Ana Lima · Coordenação/);
  html = h.render("C-03", "helena-v", undefined, { s: id });
  has(html, />Transferir</);
  has(html, />Devolver à fila</);
  has(html, /Demanda assumida/, "entrada no histórico da C-03");
  // Direção: reatribui; não assume nem transfere.
  h.api["/api/sessao/"] = { autenticado: true, competencias: ["direcao"] };
  h.api[`/api/coordenacao/apoio/${id}/`] = pedido({
    fila: "Em condução", responsavelPrincipal: holder, podeAssumir: false, podeReatribuir: true,
    registro: [...sup.log, assumida],
  });
  html = h.render("C-03", "helena-v", undefined, { s: id, acting: "direcao" });
  has(html, />Reatribuir</);
  hasNot(html, />Transferir</);
});

test("VC-18 · P-06 e notificações não prometem sigilo de identidade perante as diretoras", () => {
  const h = createHarness();
  const id = h.state.supports[0].id;
  const promise = /sigil|confidencial|anonim|anônim|identidade (será|fica|é) preservada|não (será|é) (compartilhad|informad|revelad)|apenas a coordenação|somente a coordenação|só a coordenação/i;
  for (const html of [
    h.render("P-06", "helena-v"),
    h.render("P-06", "helena-v", undefined, { s: id }),
    h.render("P-06", "helena-v", undefined, { novo: "1" }),
    h.render("S-02"),
  ])
    assert.ok(!promise.test(html), "texto sem promessa de sigilo: " + (html.match(promise) || [""])[0]);
});
