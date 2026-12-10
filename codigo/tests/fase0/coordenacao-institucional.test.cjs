// Fase 0 · Ciclos, exceções, inconsistências, mural, suporte, formação e registros institucionais.
// Operações: ESC-18, ESC-26, ESC-27, ESC-29, ESC-34, ESC-38, ESC-44, ESC-21, ESC-22, ESC-48, ESC-60, ESC-61.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

test("ESC-26 · C-06 abertura de ciclo cria tarefas só para Jornadas elegíveis, sem duplicar", () => {
  const h = createHarness();
  h.render("C-06", "helena-v", undefined, { novo: "1" });
  const f = h.form("cycle-create");
  const s1 = f.onSave(h.state, { kind: "Relatório semestral", name: "Ciclo 1", deadline: "2026-09-30", audience: "Jornada selecionada", person: "Helena Duarte · Violino" });
  const c = s1.coordination.cycles.at(-1);
  assert.equal(c.state, "Aberto");
  assert.deepEqual(c.tasks.map((t) => t.pid), ["helena-v"]);
  assert.equal(new Set(c.tasks.map((t) => t.id)).size, c.tasks.length, "tarefas sem duplicidade");
  const all = f.onSave(h.state, { kind: "Revisão do mapa", name: "Ciclo mapa", deadline: "2026-09-30", audience: "Todas as jornadas" });
  const tasks = all.coordination.cycles.at(-1).tasks;
  assert.ok(tasks.length > 0);
  assert.ok(tasks.every((t) => !/IM[123]/.test(h.load("src/data/catalog.ts").personById(t.pid)?.nucleus || "")), "nivelamento sem Iniciação Musical");
});

test("ESC-27 · C-06 controle do ciclo: encerrar exige atividades concluídas; reabrir e prazo com histórico", () => {
  const h = createHarness();
  h.render("C-06", "helena-v", undefined, { novo: "1" });
  h.state = h.form("cycle-create").onSave(h.state, { kind: "Relatório semestral", name: "Ciclo 2", deadline: "2026-09-30", audience: "Jornada selecionada", person: "Helena Duarte · Violino" });
  const cycle = h.state.coordination.cycles.at(-1);
  const { CycleActions } = h.load("src/features/coordenacao/closure.tsx");
  h.renderComponent(CycleActions, { cycle });
  const f = h.form("cycle-control:" + cycle.id);
  assert.throws(() => f.onSave(h.state, { action: "Encerrar ciclo", deadline: "2026-09-30", reason: "fim" }), /Conclua a análise/);
  const s1 = f.onSave(h.state, { action: "Atualizar prazo", deadline: "2026-10-15", reason: "ajuste" });
  const c1 = s1.coordination.cycles.find((c) => c.id === cycle.id);
  assert.equal(c1.deadline, "2026-10-15");
  assert.equal(c1.history.length, 1);
  assert.throws(() => f.onSave(s1, { action: "Atualizar prazo", deadline: "2026-10-20", reason: "x" }), /mudou/);
});

test("ESC-29 · C-08 validar exceção Não aplicável exige justificativa e revisão futura", () => {
  const h = createHarness();
  const key = "0-1-0";
  h.state.maps["helena-v"] = { ...(h.state.maps["helena-v"] || {}), version: 3, contents: { [key]: { state: "Não aplicável", reason: "", duration: "Temporária", review: "2026-09-01" } } };
  const { ExceptionForm } = h.load("src/features/coordenacao/closure.tsx");
  const v = h.state.maps["helena-v"].contents[key];
  h.renderComponent(ExceptionForm, { personId: "helena-v", k: key, v });
  const f = h.forms.find((x) => String(x.id).startsWith("exception:helena-v"));
  assert.throws(() => f.onSave(h.state, { decision: "Validado", note: "ok" }), /justificativa e data futura/);
  const s1 = f.onSave(h.state, { decision: "Devolvido para ajuste", note: "rever" });
  const c = s1.maps["helena-v"].contents[key];
  assert.equal(c.validation.state, "Devolvido para ajuste");
  assert.equal(c.validationHistory.length, 1);
  const good = { ...v, reason: "Motivo", review: "2026-12-01" };
  h.state.maps["helena-v"].contents[key] = good;
  h.renderComponent(ExceptionForm, { personId: "helena-v", k: key, v: good });
  const f2 = h.forms.find((x) => String(x.id).startsWith("exception:helena-v"));
  assert.equal(f2.onSave(h.state, { decision: "Validado", note: "ok" }).maps["helena-v"].contents[key].validation.state, "Validado");
});

test("ESC-18 e ESC-34 · P-14 → C-10: encerrar só após correção na origem e conferência; histórico com de/para", async () => {
  const h = createHarness();
  // F2 (09/12/2026, migração autorizada pelo responsável): a P-14 envia ao
  // servidor; a C-10 e a A-01 seguem no estado de demonstração, então a
  // inconsistência fictícia entra direto no estado, como a P-14 a gravava.
  const J = "00000000-0000-4000-8000-0000000000a1";
  h.api["/api/professor/inconsistencias/"] = { inconsistencias: [] };
  h.api[`/api/professor/jornadas/${J}/`] = {
    id: J, versao: 1, pessoaId: "x", pessoaNome: "Helena", nucleoId: "base-musical", nucleoNome: "Base Musical",
    descricao: "Violino", etapa: null, titular: { profissionalId: "t", nome: "Prof(a) Marina Alves", desde: "2026-02-01" }, meuPapel: "titular",
  };
  h.render("P-14", J);
  await h.form("issue:" + J).onSubmit({ kind: "Horário", name: "Helena", description: "Conferir horário", relatedDate: "" });
  assert.deepEqual(
    { ...h.sent[0].corpo, chaveOperacao: undefined },
    { chaveOperacao: undefined, tipo: "Horário", jornadaId: J, nomeInformado: null, dataRelacionada: null, descricao: "Conferir horário" },
  );
  h.state.inconsistencies = [
    {
      id: "issue-teste-p14", person: "helena-v", kind: "Horário", issue: "Horário", name: "Helena",
      description: "Conferir horário", text: "Conferir horário", state: "Aguardando conferência",
      destination: "Equipe administrativa", author: "Prof(a) Marina Alves", date: "2026-09-14", at: "2026-09-14T10:00:00.000Z",
    },
    ...(h.state.inconsistencies || []),
  ];
  const i = h.state.inconsistencies[0];
  assert.equal(i.state, "Aguardando conferência");
  assert.equal(i.person, "helena-v");
  h.render("C-10", "helena-v", undefined, { "item-issues": i.id });
  let f = h.form("issue-response:" + i.id);
  assert.ok(f, "formulário de resposta na C-10");
  assert.throws(() => f.onSave(h.state, { action: "Registrar conferência no Portal", checked: "Sim", text: "x" }), /retorno da correção/);
  assert.throws(() => f.onSave(h.state, { action: "Encerrar após conferência", checked: "Sim", text: "x" }), /retorno da correção|conferência da sincronização/);
  h.state = f.onSave(h.state, { action: "Encaminhar ao Atendimento", checked: "Não", text: "Conferir no Emusys" });
  let cur = h.state.inconsistencies.find((x) => x.id === i.id);
  assert.equal(cur.state, "Aguardando Atendimento");
  assert.deepEqual([cur.history.at(-1).from, cur.history.at(-1).to], ["Aguardando conferência", "Aguardando Atendimento"]);
  // ESC-44 · A-01 retorno operacional (tela POS-V1; regra testada)
  h.render("A-01");
  const ops = h.form("institutional:ops:" + i.id);
  assert.ok(ops, "retorno operacional na A-01");
  h.state = ops.onSave(h.state, { "Situação": "Correção na origem concluída", "Retorno para a coordenação": "Corrigido" });
  assert.equal(h.state.inconsistencies.find((x) => x.id === i.id).operationalStatus, "Correção na origem concluída");
  h.render("C-10", "helena-v", undefined, { "item-issues": i.id });
  f = h.form("issue-response:" + i.id);
  assert.throws(() => f.onSave(h.state, { action: "Encerrar após conferência", checked: "Sim", text: "x" }), /conferência da sincronização/);
  h.state = f.onSave(h.state, { action: "Registrar conferência no Portal", checked: "Sim", text: "Conferido" });
  h.render("C-10", "helena-v", undefined, { "item-issues": i.id });
  h.state = h.form("issue-response:" + i.id).onSave(h.state, { action: "Encerrar após conferência", checked: "Sim", text: "Encerrado" });
  cur = h.state.inconsistencies.find((x) => x.id === i.id);
  assert.equal(cur.state, "Encerrada");
});

test("ESC-18 · DIVERGÊNCIA DV-09: campos obrigatórios da P-14 só são exigidos pela interface", async () => {
  // F2 (09/12/2026, migração autorizada pelo responsável): DV-09 resolvida.
  // O servidor também exige os campos (tests/fase1/professor-inconsistencia-
  // orientacao.test.ts, E-VAL sem descrição); a tela mostra a recusa.
  const h = createHarness();
  const J = "00000000-0000-4000-8000-0000000000a1";
  h.api["/api/professor/inconsistencias/"] = { inconsistencias: [] };
  h.render("P-14", J);
  const f = h.form("issue:" + J);
  assert.ok(f.fields.some((x) => x.name === "description" && x.required), "a interface exige a descrição");
  h.apiErrors["/api/professor/inconsistencias/"] = { codigo: "E-VAL", mensagem: "Descreva brevemente a inconsistência." };
  await assert.rejects(f.onSubmit({ kind: "Horário" }), /Descreva/, "o servidor recusa sem descrição");
});

test("ESC-61 · saveRecord: versão, autoria, anterior preservado e conflito; auditoria demonstrativa", () => {
  const h = createHarness();
  const { saveRecord, data } = h.load("src/features/institutional/shared.tsx");
  const s1 = saveRecord(h.state, "teste:1", { Campo: "A" }, "Coordenação", undefined);
  const r1 = data(s1)["teste:1"];
  assert.equal(r1.version, 1);
  assert.equal(r1.author, "Coordenação");
  const s2 = saveRecord(s1, "teste:1", { Campo: "B" }, "Direção", r1);
  const r2 = data(s2)["teste:1"];
  assert.equal(r2.version, 2);
  assert.equal(r2.previous.Campo, "A");
  assert.throws(() => saveRecord(s2, "teste:1", { Campo: "C" }, "Direção", r1), /mudou/);
  const audit = data(s2).audit;
  assert.equal(audit.length, 2);
  // DV-02 registrado: a auditoria demonstrativa copia o conteúdo integral (antes e depois).
  assert.equal(audit[0].after.Campo, "B");
  assert.equal(audit[0].before.Campo, "A");
});

test("ESC-38 · C-01 publicação institucional no mural é versionada", () => {
  const h = createHarness();
  const { SavedForm } = h.load("src/features/institutional/shared.tsx");
  h.renderComponent(SavedForm, { recordKey: "mural:teste", title: "Publicação", fields: [{ name: "title", label: "Título" }] });
  const f = h.form("institutional:mural:teste");
  const s1 = f.onSave(h.state, { title: "Aviso" });
  assert.equal(s1.institutional["mural:teste"].version, 1);
  assert.throws(() => f.onSave(s1, { title: "Aviso 2" }), /mudou/);
});

test("ESC-21 e ESC-22 · S-11 chamado técnico: abertura, retorno técnico e confirmação só após correção", () => {
  const h = createHarness();
  h.render("S-11");
  const f = h.form("technical-new:");
  const s1 = f.onSave(h.state, { kind: "Navegação ou botão", screen: "P-04", occurredAt: "2026-09-14", text: "Botão sem resposta" });
  const t = s1.professor.supportTickets[0];
  assert.equal(t.state, "Aguardando análise técnica");
  assert.equal(t.version, 1);
  const { changeTicket } = h.load("src/features/institutional/technical-support.tsx");
  const s2 = changeTicket(s1, t.id, 1, "Correção publicada", "Técnico", "Correção disponibilizada");
  const t2 = s2.professor.supportTickets.find((x) => x.id === t.id);
  assert.equal(t2.state, "Correção disponibilizada");
  assert.equal(t2.version, 2);
  assert.throws(() => changeTicket(s2, t.id, 1, "stale", "Técnico", "Resolvido"), /mudou|versão|atualiz/i);
  // Solicitante: confirmar solução antes do retorno técnico é recusado.
  h.state = s1;
  h.render("S-11", undefined, undefined, { "item-tech-mine-professor": t.id });
  const reply = h.forms.find((x) => String(x.id).startsWith("tech-reply:" + t.id));
  assert.ok(reply, "retorno do solicitante");
  assert.throws(() => reply.onSave(h.state, { action: "Confirmar solução", text: "ok" }), /Aguarde o retorno técnico/);
  h.state = s2;
  h.render("S-11", undefined, undefined, { "item-tech-mine-professor": t.id });
  const reply2 = h.forms.find((x) => String(x.id).startsWith("tech-reply:" + t.id));
  assert.equal(reply2.onSave(h.state, { action: "Confirmar solução", text: "ok" }).professor.supportTickets.find((x) => x.id === t.id).state, "Resolvido");
});

test("ESC-48 · Formação (POS-V1): reflexão versionada pelo mecanismo comum", () => {
  const h = createHarness();
  h.render("F-07");
  const f = h.forms.find((x) => String(x.id).startsWith("institutional:reflection:"));
  assert.ok(f, "formulário de reflexão");
  const s1 = f.onSave(h.state, { "Minha reflexão": "Reflexão", "Referência da evidência": "" });
  const key = Object.keys(s1.institutional).find((k) => k.startsWith("reflection:"));
  assert.equal(s1.institutional[key].version, 1);
});

test("ESC-60 · event: evento de atividade com autor, data e Jornadas, sem substituir os anteriores", () => {
  const h = createHarness();
  const { event } = h.load("src/domain/records.ts");
  const n = h.state.events.length;
  const s1 = event(h.state, "Título", "Texto", ["helena-v"], "Coordenação");
  assert.equal(s1.events.length, n + 1);
  assert.deepEqual(s1.events[0].members, ["helena-v"]);
  assert.equal(s1.events[0].author, "Coordenação");
  assert.ok(s1.events[0].at);
});
