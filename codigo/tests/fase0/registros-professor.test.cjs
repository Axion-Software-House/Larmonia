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

// F2 (09/12/2026, migração autorizada pelo responsável): P-04, P-10 e P-19
// gravam no servidor. Estes testes conferem o lado da tela com respostas
// fictícias da API (campos, Singular, motivo, aula cancelada, corpo enviado
// com versão esperada e chave) e a mensagem quando o servidor recusa. As
// regras são testadas no servidor em tests/fase1/professor-aula.test.ts e
// tests/fase1/professor-ciclo-aula.test.ts.
const J = {
  helena: "00000000-0000-4000-8000-0000000000a1",
  bruno: "00000000-0000-4000-8000-0000000000a2",
  davi: "00000000-0000-4000-8000-0000000000a3",
};
const HOJE = { iso: "2026-12-09", rotulo: "Quarta-feira, 9 de dezembro" };
const ocorr = (id, data, membros, extra = {}) => ({
  id,
  data,
  horaInicio: "14:00",
  horaFim: "14:50",
  tipo: membros.length > 1 ? "dupla" : "individual",
  descricao: "Aula fictícia",
  cancelada: false,
  participantes: membros.map(([jornadaId, pessoaNome]) => ({ jornadaId, pessoaNome, descricao: "Violino" })),
  ...extra,
});
const OID = {
  a1: "00000000-0000-4000-8000-0000000000b1",
  a2: "00000000-0000-4000-8000-0000000000b2",
  a4: "00000000-0000-4000-8000-0000000000b4",
  sub: "00000000-0000-4000-8000-0000000000b5",
  plano: "00000000-0000-4000-8000-0000000000b7",
};
const regRota = (id) => `/api/professor/aulas/${id}/registro/`;
const leitura = (o, extra = {}) => ({
  ocorrencia: o,
  meuPapel: "titular",
  responsavelNome: MARINA,
  anterior: null,
  singular: [],
  registro: null,
  ...extra,
});
const versao = (v, trabalho, participacoes) => ({
  versao: v,
  foco: "F",
  trabalho,
  apoios: "",
  retomar: "Retomar",
  motivoCorrecao: v > 1 ? "ajuste" : null,
  registradoEm: "2026-12-08T15:00:00.000Z",
  participacoes,
});
const presente = (jornadaId) => ({
  jornadaId,
  presenca: "presente",
  observacao: "",
  natureza: "aula",
  nivelSuporte: null,
  nivelSuporteRotulo: "",
});
const harnessComAula = (o, extra = {}) => {
  const h = createHarness();
  h.hoje = HOJE;
  h.api[regRota(o.id)] = leitura(o, extra);
  h.api["/api/professor/apoio/"] = [];
  h.api["/api/professor/jornadas/"] = { dataReferencia: HOJE.iso, jornadas: [] };
  return h;
};
const membrosDe = (o) => ({ members: o.participantes.map((x) => x.jornadaId) });

test("ESC-01 · P-04 cria registro de aula versionado, com autoria e participação de todos", async () => {
  const o = ocorr(OID.a1, "2026-12-08", [[J.helena, "Helena"]]);
  const h = harnessComAula(o);
  const html = h.render("P-04", J.helena, o.id);
  const f = h.form("lesson:" + o.id);
  assert.ok(f, "formulário da aula a1");
  assert.ok(html.includes("Docente responsável: " + MARINA), "autoria pela sessão do servidor");
  assert.ok(!f.fields.some((x) => x.name === "realized"), "aula passada já realizada");
  await f.onSubmit({ focus: "Foco", work: "Trabalho", support: "", next: "Retomar", ...presence(membrosDe(o)) });
  assert.equal(h.sent.length, 1);
  assert.equal(h.sent[0].p, regRota(o.id));
  const c = h.sent[0].corpo;
  assert.equal(c.versaoEsperada, 0, "primeira versão");
  assert.equal(c.realizada, true);
  assert.ok(c.chaveOperacao, "chave de operação");
  assert.deepEqual(c.participacoes.map((m) => m.presenca), ["Presente"]);
  assert.equal(c.motivoCorrecao, undefined);
});

test("CT-09 (VT-15) · P-04 com Singular ativo grava a natureza Atendimento Singular e o nível registrado", async () => {
  const o = ocorr(OID.a1, "2026-12-08", [[J.helena, "Helena"]]);
  const nivel = "Nível 3 — Atendimento especializado";
  const h = harnessComAula(o, { singular: [{ jornadaId: J.helena, nivel: 3, rotulo: nivel }] });
  h.render("P-04", J.helena, o.id);
  const f = h.form("lesson:" + o.id);
  assert.ok(f.fields.some((x) => x.name === "singular-" + J.helena), "campo da natureza");
  const lvl = f.fields.find((x) => x.name === "level-" + J.helena);
  assert.ok(lvl, "campo do nível registrado na C-11");
  assert.deepEqual(lvl.options, [nivel]);
  await f.onSubmit({ focus: "F", work: "W", ...presence(membrosDe(o)) });
  // Natureza e nível não vão do cliente: o servidor lê o Singular na gravação.
  assert.ok(!("natureza" in h.sent[0].corpo.participacoes[0]));
  // A versão salva traz a natureza e o nível lidos no servidor.
  const h2 = harnessComAula(o, {
    registro: {
      id: "r1", autorId: "p1", autorNome: MARINA, substituicao: false, versao: 1, historico: [],
      vigente: versao(1, "W", [{ ...presente(J.helena), natureza: "atendimento_singular", nivelSuporte: 3, nivelSuporteRotulo: nivel }]),
    },
  });
  h2.render("P-04", J.helena, o.id);
  const ini = h2.form("lesson:" + o.id).initial;
  assert.equal(ini["presence-" + J.helena], "Presente");
});

test("ESC-01 · P-04 recusa participação não informada e versão desatualizada", async () => {
  const o = ocorr(OID.a1, "2026-12-08", [[J.helena, "Helena"], [J.bruno, "Bruno"]]);
  const h = harnessComAula(o);
  h.render("P-04", J.helena, o.id);
  const f = h.form("lesson:" + o.id);
  await assert.rejects(f.onSubmit({ focus: "F", work: "W", ...presence(membrosDe(o), "Não informada") }), /participação de todos/);
  assert.equal(h.sent.length, 0, "nada enviado sem a participação de todos");
  h.apiErrors[regRota(o.id)] = {
    codigo: "E-VER",
    mensagem: "O registro mudou depois da leitura. Reabra a tela para conferir a versão mais recente.",
  };
  await assert.rejects(f.onSubmit({ focus: "F2", work: "W2", ...presence(membrosDe(o)) }), /mudou/);
});

test("ESC-01 · P-04 correção gera nova versão, preserva a anterior e exige o próprio autor", async () => {
  const o = ocorr(OID.a1, "2026-12-08", [[J.helena, "Helena"]]);
  const h = harnessComAula(o, {
    registro: {
      id: "r1", autorId: "p1", autorNome: MARINA, substituicao: false, versao: 2,
      vigente: versao(2, "W corrigido", [presente(J.helena)]),
      historico: [versao(1, "W", [presente(J.helena)])],
    },
  });
  const html = h.render("P-04", J.helena, o.id);
  const edit = h.form("lesson:" + o.id);
  assert.ok(edit.fields.some((x) => x.name === "correction" && x.required), "motivo da correção obrigatório");
  assert.ok(html.includes("Versão 2"), "versão vigente exibida; a anterior fica no histórico");
  await edit.onSubmit({ focus: "F", work: "W", correction: "ajuste", ...presence(membrosDe(o)) });
  assert.equal(h.sent[0].corpo.versaoEsperada, 2, "correção sobre a versão lida");
  assert.equal(h.sent[0].corpo.motivoCorrecao, "ajuste");
  // Registro de outro autor: o servidor recusa e a tela mostra a mensagem.
  h.apiErrors[regRota(o.id)] = { codigo: "E-PERM", mensagem: "Você pode editar apenas os próprios registros." };
  await assert.rejects(edit.onSubmit({ focus: "F", work: "W", correction: "x", ...presence(membrosDe(o)) }), /próprios registros/);
});

test("ESC-01 · P-04 aula cancelada não oferece registro (interface) e a regra recusa aula não realizada", async () => {
  const cancelada = ocorr(OID.a2, "2026-12-08", [[J.helena, "Helena"]], { cancelada: true });
  const h = harnessComAula(cancelada);
  h.render("P-04", J.helena, cancelada.id);
  assert.equal(h.forms.length, 0, "aula cancelada sem formulário");
  // Aula de hoje: a realização precisa ser confirmada; o servidor recusa sem ela.
  const o = ocorr(OID.a4, HOJE.iso, [[J.helena, "Helena"]]);
  const h2 = harnessComAula(o);
  h2.render("P-04", J.helena, o.id);
  const f = h2.form("lesson:" + o.id);
  assert.ok(f, "formulário da aula agendada a4");
  assert.ok(f.fields.some((x) => x.name === "realized" && x.required), "confirmação da realização");
  h2.apiErrors[regRota(o.id)] = { codigo: "E-VAL", mensagem: "Confirme a realização da aula." };
  await assert.rejects(f.onSubmit({ focus: "F", work: "W", realized: "Não", ...presence(membrosDe(o)) }), /realização/);
  assert.equal(h2.sent[0].corpo.realizada, false);
});

test("ESC-02 · P-10 substituição registra aula sem transferir titularidade", async () => {
  const o = ocorr(OID.sub, "2026-12-08", [[J.davi, "Davi"]]);
  const h = harnessComAula(o, { meuPapel: "substituicao" });
  h.api[`/api/professor/jornadas/${J.davi}/`] = {
    id: J.davi, versao: 1, pessoaId: "x", pessoaNome: "Davi", nucleoId: "base-musical", nucleoNome: "Base Musical",
    descricao: "Violino", etapa: null, titular: { profissionalId: "t", nome: "Prof(a) Outro Professor Fictício", desde: "2026-02-01" },
    meuPapel: "substituicao",
  };
  h.api[`/api/professor/jornadas/${J.davi}/momento-atual/`] = { vigente: null };
  const html = h.render("P-10", J.davi, o.id);
  const f = h.form("lesson:" + o.id);
  assert.ok(f, "formulário de substituição");
  assert.ok(html.includes("Prof(a) Outro Professor Fictício"), "titular preservado e exibido");
  await f.onSubmit({ focus: "Substituição", work: "W", realized: "Sim", ...presence(membrosDe(o)) });
  assert.equal(h.sent.length, 1, "só o registro da aula; nenhuma troca de titularidade");
  assert.equal(h.sent[0].p, regRota(o.id));
});

test("ESC-03 · P-05 Momento Atual cria nova versão e guarda a anterior no histórico", async () => {
  const h = createHarness();
  h.forceTrue = true;
  h.hoje = HOJE;
  const base = `/api/professor/jornadas/${J.helena}/`;
  const v1 = {
    id: "m1", versao: 1, objetivo: "a0", focoAtual: "b0", conteudos: "c0", estrategias: "d0", cuidados: "e0",
    proximaRevisao: "2026-12-30", autorId: "p1", autorNome: MARINA, dataReferencia: "2026-12-01",
    registradoEm: "2026-12-01T10:00:00.000Z",
  };
  h.api[base] = {
    id: J.helena, versao: 1, pessoaId: "x", pessoaNome: "Helena", nucleoId: "base-musical", nucleoNome: "Base Musical",
    descricao: "Violino", etapa: null, titular: { profissionalId: "p1", nome: MARINA, desde: "2026-02-01" }, meuPapel: "titular",
  };
  h.api[base + "momento-atual/"] = { vigente: v1, historico: [], revisaoPendente: false, dataReferencia: HOJE.iso };
  h.api[base + "aulas/"] = [];
  h.render("P-05", J.helena);
  const f = h.form("moment:" + J.helena);
  assert.ok(f, "formulário do Momento Atual");
  assert.equal(f.initial.m0, "a0", "versão vigente lida do servidor");
  const v = { m0: "a", m1: "b", m2: "c", m3: "d", m4: "e", m5: "2026-12-30" };
  await f.onSubmit(v);
  assert.equal(h.sent[0].p, base + "momento-atual/");
  assert.equal(h.sent[0].corpo.versaoEsperada, 1, "nova versão sobre a vigente; a anterior fica no histórico (servidor)");
  assert.deepEqual(h.sent[0].corpo.campos, {
    objetivo: "a", focoAtual: "b", conteudos: "c", estrategias: "d", cuidados: "e", proximaRevisao: "2026-12-30",
  });
  h.apiErrors[base + "momento-atual/"] = {
    codigo: "E-VER",
    mensagem: "O Momento Atual mudou depois da leitura. Reabra a tela para conferir a versão mais recente.",
  };
  await assert.rejects(f.onSubmit(v), /mudou/);
});

const relatorioApi = (situacao, extra = {}) => ({
  jornadaId: J.helena, situacao, situacaoNaFila: situacao, etapaRetificacao: null, versao: 1, versaoConteudo: 1,
  blocos: ["a", "b", "c", "d", ""], ajuste: null, mensagem: null,
  versoes: [{ versaoConteudo: 1, blocos: ["a", "b", "c", "d", ""], retificacao: false, autorNome: MARINA, data: "2026-12-01" }],
  decisoes: [], retificacoes: [], entregas: [], ...extra,
});

test("ESC-04 · P-09 envio do relatório cria nova versão em análise e preserva a anterior", async () => {
  // F2 (09/12/2026, migração autorizada pelo responsável): a P-09 envia ao
  // servidor (ESC-04), que cria a versão e preserva a anterior
  // (tests/fase1/relatorio-ciclos.test.ts). Aqui, o envio e a recusa E-VER.
  const h = createHarness();
  const base = h.stubJornada(J.helena);
  h.api[base + "relatorio/"] = relatorioApi("Ajustes solicitados", { ajuste: { bloco: "Evoluções percebidas", pedido: "Detalhar" } });
  h.render("P-09", J.helena);
  const f = h.form("report:" + J.helena);
  assert.ok(f, "formulário de envio do relatório");
  await f.onSubmit({ r0: "a", r1: "b", r2: "c", r3: "d", r4: "" });
  assert.equal(h.sent[0].p, base + "relatorio/");
  assert.deepEqual(h.sent[0].corpo.blocos, ["a", "b", "c", "d", ""]);
  assert.equal(h.sent[0].corpo.versaoEsperada, 1, "nova versão sobre a lida");
  h.apiErrors[base + "relatorio/"] = { codigo: "E-VER", mensagem: "O relatório mudou depois da leitura. Reabra a tela para conferir a versão mais recente." };
  await assert.rejects(f.onSubmit({ r0: "a", r1: "b", r2: "c", r3: "d" }), /mudou/);
});

test("ESC-04 · DV-10 (CT-19, VT-20): a P-09 não oferece reenvio da versão aprovada; oferece a retificação", async () => {
  // DV-10 ratificada (F1.1) e CT-19 v1.6: reenvio comum sobre versão aprovada é
  // recusado; a correção segue pela retificação (ESC-77/ESC-78). F2: leitura e
  // gravação no servidor.
  const h = createHarness();
  const base = h.stubJornada(J.helena);
  h.api[base + "relatorio/"] = relatorioApi("Aprovado");
  h.render("P-09", J.helena);
  assert.ok(!h.forms.some((x) => String(x.id).startsWith("report:")), "a P-09 não oferece o formulário de envio com a versão aprovada");
  const req = h.forms.find((x) => String(x.id).startsWith("report-rectification:"));
  assert.ok(req, "a P-09 oferece a solicitação de retificação");
  h.apiErrors[base + "relatorio/retificacao/"] = { codigo: "E-VAL", mensagem: "Informe a justificativa da retificação." };
  await assert.rejects(req.onSubmit({ justification: " " }), /justificativa/);
  delete h.apiErrors[base + "relatorio/retificacao/"];
  await req.onSubmit({ justification: "Corrigir repertório do bloco 1" });
  const envio = h.sent.at(-1);
  assert.equal(envio.p, base + "relatorio/retificacao/");
  assert.equal(envio.corpo.justificativa, "Corrigir repertório do bloco 1");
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
  assert.equal(rr.reportStateLabel(undefined), "Não iniciado");
  // Registro com conteúdo e sem estado é rascunho do professor: "Em elaboração", não "Não iniciado".
  assert.equal(rr.reportStateLabel({ values: { b1: "texto" } }), "Em elaboração");
});

test("ESC-05 · C-07 decisão: ajuste exige comentário; aprovação congela; só em análise", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  const rules = h.load("src/domain/shared-rules.ts");
  const pedagogy = h.load("src/data/pedagogy.json");
  h.state = rules.submitReport(h.state, "helena-v", h.state.professor.reports["helena-v"], { r0: "a", r1: "b", r2: "c", r3: "d" }, { labels: pedagogy.reportLabels, author: MARINA, today: "2026-09-14" });
  h.render("C-07", "helena-v");
  const f = h.forms.find((x) => String(x.id).startsWith("report-decision") || String(x.id).includes("helena-v"));
  assert.ok(f, "formulário de decisão na C-07");
  await assert.rejects(() => f.onSubmit({ action: "Solicitar ajuste", block: "x", comment: " " }), /ajuste necessário/);
  await f.onSubmit({ action: "Aprovar esta versão", block: "x", comment: "" });
  const r = h.state.professor.reports["helena-v"];
  assert.equal(r.state, "Aprovado");
  assert.equal(r.decisions.at(-1).action, "Aprovado");
  assert.equal(r.decisions.at(-1).version, r.version);
  await assert.rejects(() => f.onSubmit({ action: "Aprovar esta versão" }), /mudou|reenvio/);
});

test("ESC-07 · P-08 revisão do mapa exige revisar todos os critérios nas duas dimensões", async () => {
  // F2 (migração autorizada): a P-08 grava no servidor (ESC-07), que também
  // exige a revisão completa (tests/fase1/nivelamento.test.ts).
  const h = createHarness();
  const pedagogy = h.load("src/data/pedagogy.json");
  const base = h.stubJornada(J.helena);
  h.api[base + "mapa/"] = {
    jornadaId: J.helena, misa: false, matriz: { id: "m1", instrumento: "Violino", versao: 1, niveis: pedagogy.matrices.Violino },
    versao: 0, versaoConteudo: 0, conteudos: {}, notas: {}, revisados: {}, autorNome: null, data: null, excecoes: [],
  };
  const { LearningMap } = h.load("src/features/professor/learning.tsx");
  h.forceTrue = true;
  h.renderComponent(LearningMap, { personId: J.helena });
  await assert.rejects(h.dialogs.at(-1).onConfirm(), /revis/);
  assert.equal(h.sent.length, 0, "nada enviado sem a revisão completa");
  const reviewed = Object.fromEntries(Array.from({ length: 5 }, (_, n) => [1, 2].map((a) => [n + "-" + a, true])).flat());
  h.drafts["map:" + J.helena] = { contents: { "0-1-0": { state: "Em desenvolvimento" }, "0-1-1": { state: "Não observado" } }, notes: {}, reviewed };
  h.renderComponent(LearningMap, { personId: J.helena });
  await h.dialogs.at(-1).onConfirm();
  assert.equal(h.sent[0].p, base + "mapa/");
  assert.deepEqual(h.sent[0].corpo.conteudos, { "0-1-0": { state: "Em desenvolvimento" } }, "Não observado não é gravado");
  assert.equal(h.sent[0].corpo.versaoEsperada, 0);
});

test("ESC-08 · P-16 observação MISA: data não futura, autoria própria, versões preservadas", async () => {
  // F2 (migração autorizada): a P-16 grava no servidor (ESC-08), que confere
  // data, autoria e versões (tests/fase1/misa-marco.test.ts).
  const h = createHarness();
  const base = h.stubJornada(J.helena, { etapa: "IM1", nucleoNome: "KIDS" });
  const { EvolutionView } = h.load("src/features/professor/evolution-view.tsx");
  h.forceEditing = "0";
  h.renderComponent(EvolutionView, { personId: J.helena });
  const f = h.forms.find((x) => String(x.id).startsWith("evolution:"));
  assert.ok(f, "formulário MISA");
  h.apiErrors[base + "misa/"] = { codigo: "E-VAL", mensagem: "Informe uma data até hoje." };
  await assert.rejects(f.onSubmit({ date: "2099-01-01", text: "t", support: "" }), /data até hoje/);
  delete h.apiErrors[base + "misa/"];
  await f.onSubmit({ date: "2026-09-14", text: "Observação", support: "Apoio", dimensions: "Som, Inexistente", next: "Convite" });
  const c = h.sent.at(-1).corpo;
  assert.equal(c.descricao, "Observação");
  assert.equal(c.versaoEsperada, 0);
  assert.deepEqual(c.dimensoes, ["Som"], "dimensão inválida descartada");
  assert.ok(!("autor" in c), "autoria pela sessão do servidor, nunca do formulário");
});

test("ESC-09 · P-19 planejamento: só o próprio autor, com versão", async () => {
  const h = createHarness();
  h.hoje = HOJE;
  const o = ocorr(OID.plano, "2026-12-12", [[J.helena, "Helena"]]);
  h.api["/api/professor/jornadas/"] = {
    dataReferencia: HOJE.iso,
    jornadas: [{
      id: J.helena, versao: 1, pessoaId: "x", pessoaNome: "Helena", nucleoId: "base-musical", nucleoNome: "Base Musical",
      descricao: "Violino", etapa: null, papel: "titular", momentoVersao: 0, proximaRevisao: null, revisaoPendente: true,
    }],
  };
  h.api["/api/professor/agenda/"] = {
    dataReferencia: HOJE.iso,
    aulas: [{
      id: o.id, data: o.data, horaInicio: "14:00", horaFim: "14:50", tipo: "individual", descricao: "Aula fictícia",
      cancelada: false, participantes: [{ jornadaId: J.helena, pessoaNome: "Helena" }], meuPapel: "titular",
      registro: null, planejada: false,
    }],
  };
  const planoRota = `/api/professor/aulas/${o.id}/planejamento/`;
  h.api[planoRota] = { ocorrencia: o, planejavel: true, vigente: null, historico: [] };
  h.api[regRota(o.id)] = leitura(o);
  h.api[`/api/professor/jornadas/${J.helena}/momento-atual/`] = { vigente: null };
  h.api[`/api/professor/jornadas/${J.helena}/singular/`] = null;
  h.render("P-19", J.helena, o.id);
  const f = h.form("plan:" + o.id);
  assert.ok(f, "formulário do planejamento");
  await f.onSubmit({ objective: "Objetivo", activities: "Atividades", repertoire: "", notes: "" });
  assert.equal(h.sent.length, 1);
  assert.equal(h.sent[0].p, planoRota, "planejamento gravado só na rota do plano");
  assert.equal(h.sent[0].corpo.versaoEsperada, 0);
  assert.equal(h.sent[0].corpo.objetivo, "Objetivo");
  h.apiErrors[planoRota] = { codigo: "E-VER", mensagem: "O planejamento mudou depois da leitura. Reabra antes de salvar." };
  await assert.rejects(f.onSubmit({ objective: "x", activities: "y" }), /mudou|outro autor/);
  h.apiErrors[planoRota] = { codigo: "E-PERM", mensagem: "Planejamento de outro autor: solicite a conferência do vínculo docente." };
  await assert.rejects(f.onSubmit({ objective: "x", activities: "y" }), /outro autor/);
  // O evento técnico sem o conteúdo do plano (categoria E) é do servidor:
  // tests/fase1/professor-aula.test.ts.
});

test("ESC-13 · P-03 marcar orientação como consultada grava leitura por destinatário, sem mudar pedidos", async () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  h.render("C-06", "helena-v", undefined, { novo: "1" });
  await h.form("guidance-publish").onSubmit({ title: "Orientação geral", stage: "Todas", instrument: "Violino", person: "Helena Duarte · Violino", group: "Todas", nucleus: "Formação Musical", text: "Texto da orientação" });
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
