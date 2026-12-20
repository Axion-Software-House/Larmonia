// Controles da Direção (VIS v1.6): VT-19 (D-04), VC-13, VC-14, VC-15 (D-02 e
// D-03) e VC-17 (D-01). Critérios de aceite do CA v1.6: CT-14 (categoria fora
// das cinco devolve E-VAL; nenhuma notificação; nada na P-13), CT-15
// (impedimento com motivo e autoria; impedida consulta, mas recebe E-PERM ao
// decidir; com as duas, situação pendente; nenhuma designação automática),
// GOV-06 (padrão "Direção Larmonia"; Sim mostra o nome; autoria interna
// gravada) e CT-18 (sem outro coordenador, a demanda aparece à Direção).
// Protótipo: regra no domínio do navegador, NÃO autorização no servidor.
// HOI e impedimento: ativação condicionada à validação jurídica (E8 C-01).
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const DIR = "Priscilla · Direção (demonstração)";
const DIR2 = "Diretora 2 · Direção (demonstração)";

test("VT-19 · D-04 lista eventos do Singular e da C-03 só como referência, sem conteúdo", () => {
  const h = createHarness();
  const ca = h.load("src/domain/central-audit.ts");
  const sup = h.state.supports[0];
  h.state.supports = [
    { ...sup, log: [...sup.log, { text: "NOTA INTERNA QA", at: "2026-09-13T10:00:00Z", author: "Coordenação", internal: true, kind: "decision-record" }] },
  ];
  const before = JSON.stringify(h.state);
  const events = ca.centralAuditEvents(h.state);
  const singular = events.filter((e) => e.area === "singular");
  const pedido = events.filter((e) => e.area === "pedido");
  assert.equal(singular.length, 2, "duas versões do acompanhamento Singular da base");
  assert.equal(pedido.length, sup.log.length + 1, "uma referência por entrada do pedido");
  assert.ok(singular.every((e) => e.screen === "C-11" && e.params.j === "helena-v"));
  assert.ok(pedido.every((e) => e.screen === "C-03" && e.params.s === sup.id));
  const internal = pedido.find((e) => e.restricted);
  assert.equal(internal.operation, "Registro interno da Coordenação");
  const json = JSON.stringify(events);
  for (const content of ["NOTA INTERNA QA", "Favorecer a participação", "sequência visual", sup.log[0].text])
    assert.ok(!json.includes(content), "sem conteúdo C1/C3: " + content.slice(0, 20));
  assert.ok(events.every((e, i) => !i || events[i - 1].at >= e.at), "mais recente primeiro");
  // F2 (10/12/2026, migração autorizada pelo responsável): a D-04 lê os
  // eventos referenciais da auditoria central do servidor; a API simulada os
  // projeta do mesmo estado (servidor em tests/fase1/direcao-auditoria.test.ts).
  h.usarApiDirecao(DIR);
  const html = h.render("D-04");
  assert.ok(html.includes("Eventos do Núcleo Singular e do Detalhe da situação") && html.includes("auditoria central"));
  assert.ok(html.includes("Consultar na tela de origem (C-11)") && html.includes("Consultar na tela de origem (C-03)"));
  assert.ok(!html.includes("NOTA INTERNA QA") && !html.includes("Favorecer a participação"));
  assert.ok(html.includes("Restrito à Coordenação: só a referência aparece aqui."));
  assert.equal(JSON.stringify(h.state), before, "a consulta não grava");
});

test("VC-13 · CT-14 categoria entre as cinco; fora delas E-VAL; sem notificação, sem anexo, nada na P-13", async () => {
  const h = createHarness();
  const oc = h.load("src/domain/occurrences.ts");
  assert.deepEqual([...oc.OCCURRENCE_CATEGORIES], [
    "Segurança e integridade",
    "Conduta e convivência",
    "Proteção e cuidado",
    "Funcionamento institucional",
    "Outras ocorrências",
  ]);
  const sup = h.state.supports[0];
  const V = { Data: "2026-09-14", Categoria: "Conduta e convivência", "Descrição objetiva": "DESCRICAO HOI QA", Providências: "PROVIDENCIA HOI QA", Responsável: "Direção", "Situação do acompanhamento": "Em acompanhamento" };
  for (const bad of ["", oc.CATEGORY_PLACEHOLDER, "Diagnóstico", "Conduta"])
    assert.throws(() => oc.saveOccurrence(h.state, { situation: sup.id, values: { ...V, Categoria: bad }, author: DIR, direction: true }), /E-VAL/, "categoria fora das cinco: " + bad);
  assert.throws(() => oc.saveOccurrence(h.state, { situation: sup.id, values: V, author: "Coordenação", direction: false }), /E-PERM/, "só as diretoras registram");

  // Pela tela: D-02 com a situação aberta e o formulário da ocorrência aberto.
  // F2 (10/12/2026, migração autorizada pelo responsável): a D-02 lê e grava
  // no servidor; aqui, a API simulada aplica as mesmas funções de domínio
  // (tools/api-simulada-direcao.cjs). A trava da validação jurídica (C-01) é
  // do servidor e está em tests/fase1/direcao-decisoes.test.ts.
  h.usarApiDirecao(DIR);
  h.forceEditing = "nova";
  let html = h.render("D-02", "", undefined, { s: sup.id });
  h.forceEditing = null;
  assert.ok(html.includes("Histórico de Ocorrências Institucionais") && !html.includes("Ativação condicionada à validação jurídica"));
  assert.ok(!/sigilo/i.test(html), "nenhuma promessa de sigilo");
  const form = h.form("institutional:occurrence:nova:" + sup.id);
  assert.ok(form, "formulário da ocorrência");
  assert.deepEqual(form.fields.map((f) => f.name), ["Data", "Categoria", "Descrição objetiva", "Providências", "Responsável", "Situação do acompanhamento"]);
  assert.ok(!form.fields.some((f) => /anexo|notifica/i.test(f.name + f.label)), "sem anexo nem notificação");
  assert.equal(form.validate({ ...V, Categoria: oc.CATEGORY_PLACEHOLDER }), oc.CATEGORY_REQUIRED);
  const before = h.state;
  await form.onSubmit(V);
  const [o] = oc.occurrencesOf(h.state, sup.id);
  assert.equal(o.record.Categoria, "Conduta e convivência");
  assert.equal(o.record.author, DIR);
  assert.equal(o.record.version, 1);
  assert.deepEqual(h.state.notices, before.notices, "nenhuma notificação");
  assert.deepEqual(h.state.events, before.events, "nenhum evento pedagógico (P-13)");
  assert.deepEqual(h.state.supports, before.supports, "o pedido não muda");
  assert.ok(!h.render("P-13", sup.person).includes("DESCRICAO HOI QA"), "nada na P-13");
  assert.ok(!h.render("P-06", sup.person).includes("DESCRICAO HOI QA"), "nada na área do professor");

  // Nova versão preserva a anterior; versão desatualizada é recusada.
  const s1 = oc.saveOccurrence(h.state, { id: o.id, values: { ...V, "Situação do acompanhamento": "Encerrada" }, author: DIR, direction: true, expected: o.record });
  const [o2] = oc.occurrencesOf(s1, sup.id);
  assert.equal(o2.record.version, 2);
  assert.equal(o2.versions[1]["Situação do acompanhamento"], "Em acompanhamento");
  assert.throws(() => oc.saveOccurrence(s1, { id: o.id, values: V, author: DIR, direction: true, expected: o.record }), /mudou/);
  const audit = h.load("src/domain/institutional-overview.ts").auditEntries(s1).filter((e) => e.key === o.key);
  assert.equal(audit.length, 2, "versões consultáveis na D-04");
  assert.deepEqual(audit[0].origin.restrictedFields, ["Descrição objetiva", "Providências"]);
});

test("VC-14 · CT-15 impedimento: motivo e autoria; impedida consulta mas não decide; duas impedidas: pendente", async () => {
  const h = createHarness();
  const im = h.load("src/domain/impediments.ts");
  const sup = h.state.supports[0];
  const subject = im.supportSubject(sup.id);
  const base = { subject, impeded: [DIR], reason: "Vínculo familiar com a pessoa envolvida", date: "2026-09-14", form: im.BY_DIRECTION };
  assert.throws(() => im.registerImpediment(h.state, { ...base, reason: " " }, DIR, undefined), /E-VAL.*motivo/);
  assert.throws(() => im.registerImpediment(h.state, { ...base, subject: "support:inexistente" }, DIR, undefined), /E-VAL.*Situação/);
  assert.throws(() => im.registerImpediment(h.state, { ...base, impeded: [] }, DIR, undefined), /E-VAL/);
  assert.throws(() => im.registerImpediment(h.state, { ...base, impeded: ["Coordenação"] }, DIR, undefined), /E-VAL/);
  assert.throws(() => im.registerImpediment(h.state, base, "Coordenação", undefined), /E-PERM/, "autoria individual de integrante da Direção");
  assert.throws(() => im.registerImpediment(h.state, { ...base, impeded: [DIR2], form: im.SELF_DECLARED }, DIR, undefined), /autodeclaração/, "autodeclaração só sobre si");

  // Formulário da decisão aberto antes do impedimento (tela desatualizada).
  // F2 (10/12/2026, migração autorizada pelo responsável): a D-02 lê e grava
  // no servidor; aqui, a API simulada aplica as mesmas funções de domínio
  // (tools/api-simulada-direcao.cjs). A trava da validação jurídica (C-01) é
  // do servidor e está em tests/fase1/direcao-decisoes.test.ts.
  h.usarApiDirecao(DIR);
  h.render("D-02", "", undefined, { s: sup.id });
  const staleDecision = h.form("institutional:decision:" + sup.id);
  assert.ok(staleDecision);

  // Uma impedida (autodeclaração): a outra decide.
  h.forceTrue = true;
  h.render("D-02", "", undefined, { s: sup.id });
  h.forceTrue = false;
  const impForm = h.form("institutional:impediment:" + subject);
  assert.ok(impForm, "formulário do impedimento na D-02");
  // A diretora em sessão registra sobre si (autodeclaração).
  await impForm.onSubmit({ "Diretora impedida": DIR, Motivo: "Autodeclaração QA" });
  const rec = h.state.institutional["impediment:" + subject];
  assert.equal(rec.author, DIR);
  assert.equal(rec.Motivo, "Autodeclaração QA");
  assert.equal(im.canDecide(h.state, subject, DIR), false);
  assert.equal(im.canDecide(h.state, subject, DIR2), true, "a outra pode decidir");
  assert.equal(im.decisionSituation(h.state, subject), "");
  await assert.rejects(staleDecision.onSubmit({ "Decisão e justificativa": "x", "Responsável pela continuidade": "Coordenação", "Próxima revisão": "2026-09-30", Compartilhamento: "Somente equipe autorizada" }), /E-PERM/, "impedida recebe E-PERM ao decidir");
  let html = h.render("D-02", "", undefined, { s: sup.id });
  assert.ok(!h.form("institutional:decision:"), "decisão indisponível à impedida");
  assert.ok(html.includes("Decisão da Direção: ação indisponível") && html.includes(sup.context), "consulta integral mantida");
  assert.ok(html.includes("Impedimento registrado · 1 de 2"));

  // Duas impedidas: situação pendente; ninguém decide; nada designado.
  const keysBefore = Object.keys(h.state.institutional).sort();
  h.state = im.registerImpediment(h.state, { ...base, impeded: [DIR2], reason: "Impedimento da segunda diretora" }, DIR, h.state.institutional["impediment:" + subject]);
  assert.equal(im.decisionSituation(h.state, subject), im.PENDING_INSTITUTIONAL);
  assert.throws(() => im.assertCanDecide(h.state, subject, DIR2), /E-PERM.*pendente/);
  assert.deepEqual(Object.keys(h.state.institutional).sort(), keysBefore, "nenhuma designação ou autoridade criada");
  assert.equal(im.impedimentsOf(h.state, subject).length, 2, "histórico preservado por versões");
  assert.throws(() => im.registerImpediment(h.state, base, DIR, h.state.institutional["impediment:" + subject]), /já está registrado/);
  html = h.render("D-02", "", undefined, { s: sup.id });
  assert.ok(html.includes("Decisão pendente de encaminhamento institucional") && html.includes("CT-21"));
  assert.ok(!h.form("institutional:decision:"));

  // D-03: concessão existente com a diretora impedida (onde houver decisão).
  const { saveRecord } = h.load("src/features/institutional/shared.tsx");
  h.state = saveRecord(h.state, "access:Prof. QA", { Papel: "Apoio autorizado", Escopo: "x", Início: "2026-09-10", Expiração: "2026-09-20", Situação: "Ativo", Justificativa: "y" }, DIR, undefined);
  const acc = im.accessSubject("Prof. QA");
  h.state = im.registerImpediment(h.state, { ...base, subject: acc }, DIR, undefined);
  assert.throws(() => im.assertCanDecide(h.state, acc, DIR), /E-PERM/);
  assert.doesNotThrow(() => im.assertCanDecide(h.state, acc, DIR2));
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../src/features/institutional/direction-access.tsx"), "utf8");
  // F2 (10/12/2026, migração autorizada pelo responsável): a D-03 envia a nova
  // versão ao servidor, que recusa a impedida (tests/fase1/direcao-concessoes.test.ts,
  // CT-15); a tela só oferece a ação quando o servidor diz que ela decide.
  assert.ok(
    src.includes("/api/direcao/concessoes/${alvo.servidor.id}/versao/") && src.includes("{alvo.podeDecidir && ("),
    "D-03 recusa nova versão da impedida",
  );
});

test("VC-15 · GOV-06 assinatura: padrão Direção Larmonia; Sim mostra o nome; autoria interna gravada", async () => {
  const h = createHarness();
  const sg = h.load("src/domain/direction-signature.ts");
  const { IDENTIFY } = h.load("src/features/institutional/direction-controls.tsx");
  const sup = h.state.supports[0];
  const SPECIFIC = "Orientação específica ao professor";
  // F2 (10/12/2026, migração autorizada pelo responsável): a D-02 lê e grava
  // no servidor; aqui, a API simulada aplica as mesmas funções de domínio
  // (tools/api-simulada-direcao.cjs). A trava da validação jurídica (C-01) é
  // do servidor e está em tests/fase1/direcao-decisoes.test.ts.
  h.usarApiDirecao(DIR);
  const V = { "Decisão e justificativa": "FUNDAMENTACAO QA", "Responsável pela continuidade": "Coordenação", "Próxima revisão": "2026-09-30", "Providência solicitada à Coordenação": "", Compartilhamento: SPECIFIC, "Orientação compartilhável": "ORIENTACAO GOV06 QA", __finalidade: "info" };
  h.render("D-02", "", undefined, { s: sup.id });
  let form = h.form("institutional:decision:" + sup.id);
  assert.deepEqual(form.fields.map((f) => f.name), ["Decisão e justificativa", "Responsável pela continuidade", "Próxima revisão", "Providência solicitada à Coordenação", "Compartilhamento", "Orientação compartilhável"], "campos do domínio inalterados");
  await form.onSubmit(V);
  let entry = h.state.supports[0].log.at(-1);
  assert.equal(entry.author, DIR, "autoria interna sempre gravada");
  assert.equal(entry.identifyDirector, "Não");
  assert.equal(entry.signature, "Direção Larmonia");
  assert.equal(sg.shownAuthor(entry), "Direção Larmonia");
  assert.ok(!JSON.stringify(entry).includes(IDENTIFY), "a escolha não vaza como campo do formulário");
  // F2 (09/12/2026, migração autorizada pelo responsável): P-06 e P-12 leem
  // do servidor, que já entrega a assinatura no lugar da autoria interna
  // (tests/fase1/professor-apoio.test.ts, GOV-06). Aqui, a tela exibe o que o
  // servidor entrega, sem recompor o nome.
  const J = "00000000-0000-4000-8000-0000000000a1";
  const publico = h.state.supports[0].log
    .filter((l) => !l.internal)
    .map((l) => ({ ...l, author: sg.shownAuthor(l) }));
  h.api["/api/professor/apoio/"] = [{
    id: sup.id, jornadaId: J, assunto: sup.kind, contexto: sup.context, estrategias: sup.strategies,
    prioridade: sup.priority, situacao: h.state.supports[0].state, ator: "Ação da coordenação", responsavel: null,
    prazo: null, historicoEsperado: publico.length, novaOrientacao: false, historico: [], registro: publico,
  }];
  h.api["/api/professor/jornadas/"] = { dataReferencia: "2026-12-09", jornadas: [{
    id: J, versao: 1, pessoaId: "x", pessoaNome: "Helena", nucleoId: "base-musical", nucleoNome: "Base Musical",
    descricao: "Violino", etapa: null, papel: "titular", momentoVersao: 0, proximaRevisao: null, revisaoPendente: false,
  }] };
  h.api[`/api/professor/jornadas/${J}/`] = {
    id: J, versao: 1, pessoaId: "x", pessoaNome: "Helena", nucleoId: "base-musical", nucleoNome: "Base Musical",
    descricao: "Violino", etapa: null, titular: { profissionalId: "t", nome: "Prof(a) Marina Alves", desde: "2026-02-01" }, meuPapel: "titular",
  };
  const p06 = h.render("P-06", J, undefined, { s: sup.id });
  assert.ok(p06.includes("Direção Larmonia") && !p06.includes(DIR), "professor vê só a assinatura (P-06)");
  assert.ok(h.render("P-12", J, undefined, { s: sup.id }).includes("Direção Larmonia"), "P-12 com a assinatura");
  // F2 (10/12/2026, migração autorizada pelo responsável): a C-03 lê do
  // servidor, que entrega o histórico completo com a autoria exibida pela
  // assinatura (tests/fase1/direcao-decisoes.test.ts, GOV-06).
  const registro = h.state.supports[0].log.map((l) => ({ ...l, author: (typeof l.signature === "string" && l.signature) || l.author }));
  h.api["/api/sessao/"] = { autenticado: true, competencias: ["coordenacao"] };
  h.api[`/api/coordenacao/apoio/${sup.id}/`] = {
    id: sup.id, jornadaId: J, nucleoId: "base-musical", assunto: sup.kind, contexto: sup.context, estrategias: sup.strategies,
    prioridadeProfessor: sup.priority, prioridadeCoordenacao: null, situacao: h.state.supports[0].state, ator: "Ação da coordenação",
    responsavel: null, prazo: null, fila: "Disponível na fila", responsavelPrincipal: null, destinosTransferencia: [],
    avaliarNaReabertura: [], historicoEsperado: registro.length, historico: [], registro, pessoaNome: "Helena", descricao: "Violino",
    nucleoNome: "Base Musical", docente: "Prof(a) Marina Alves", encaminhamentos: [], podeAssumir: false, souResponsavel: false, podeReatribuir: false,
  };
  const c03 = h.render("C-03", J, undefined, { s: sup.id });
  assert.ok(c03.includes("Direção Larmonia"), "Coordenação vê a assinatura");

  h.render("D-02", "", undefined, { s: sup.id });
  form = h.form("institutional:decision:" + sup.id);
  await form.onSubmit({ ...V, "Orientação compartilhável": "ORIENTACAO NOMEADA QA", [IDENTIFY]: "Sim" });
  entry = h.state.supports[0].log.at(-1);
  assert.equal(entry.identifyDirector, "Sim");
  assert.equal(entry.signature, DIR, "Sim: aparece o nome");
  assert.equal(sg.shownAuthor({ author: "Coordenação" }), "Coordenação", "entrada antiga sem opção: nada presumido");
  assert.equal(sg.signatureFor("qualquer", DIR), "Direção Larmonia", "valor inválido volta ao padrão");
});

test("VC-17 · CT-18 sem outro coordenador vigente, a demanda aparece à Direção como pendente de atribuição", () => {
  const h = createHarness();
  const ap = h.load("src/domain/attribution-pending.ts");
  const ov = h.load("src/domain/institutional-overview.ts");
  const sup = h.state.supports[0];
  const nucleus = ap.supportNucleus(sup);
  assert.ok(nucleus, "núcleo pela Jornada");
  h.state.supports = [
    { ...sup, id: "d-aberta", responsible: "Coord. QA", state: "Em acompanhamento" },
    { ...sup, id: "d-encerrada", responsible: "Coord. QA", state: "Concluído" },
    { ...sup, id: "d-outro", responsible: "Coord. Outro", state: "Em acompanhamento" },
  ];
  const end = { coordinator: "Coord. QA", nucleus, at: "2026-09-14T10:00:00Z" };
  // Com outro coordenador vigente: volta à fila, sem pendência institucional.
  let s = ap.returnOnAttributionEnd(h.state, { ...end, coordinatorsInForce: ["Coord. QA", "Coord. B"] });
  assert.equal(s.supports[0].responsible, "");
  assert.equal(ap.lastReturn(s.supports[0]).result, ap.BACK_TO_QUEUE);
  assert.equal(ap.pendingAttribution(s).length, 0);
  // Sem outro coordenador: pendente de atribuição institucional.
  s = ap.returnOnAttributionEnd(h.state, { ...end, coordinatorsInForce: [] });
  const r = ap.lastReturn(s.supports[0]);
  assert.deepEqual([r.previousResponsible, r.reason, r.result], ["Coord. QA", "Encerramento da atribuição", ap.PENDING_ATTRIBUTION]);
  assert.deepEqual(ap.pendingAttribution(s).map((x) => x.id), ["d-aberta"]);
  assert.deepEqual(s.supports[1], h.state.supports[1], "demanda encerrada continua encerrada");
  assert.deepEqual(s.supports[2], h.state.supports[2], "demanda de outro coordenador intocada");
  assert.deepEqual(s.supports[0].log, h.state.supports[0].log, "autoria dos registros inalterada");
  const item = ov.attentionItems(s).find((i) => i.kind === "attribution");
  assert.ok(item && item.screen === "C-03" && item.params.s === "d-aberta" && item.status === ap.PENDING_ATTRIBUTION);
  h.state = s;
  // F2 (10/12/2026, migração autorizada pelo responsável): a D-01 lê `GET
  // /api/direcao/visao/`; a API simulada calcula com as mesmas funções de
  // institutional-overview.ts (servidor em tests/fase1/direcao-visao.test.ts).
  h.usarApiDirecao(DIR);
  const html = h.render("D-01");
  assert.ok(html.includes("Demanda pendente de atribuição institucional") && html.includes("1 demanda pendente de atribuição institucional"));
  // Quando alguém assume (CT-06), deixa de ser pendente, sem apagar o histórico.
  const assumed = { ...s, supports: s.supports.map((x) => (x.id === "d-aberta" ? { ...x, responsible: "Coord. Novo" } : x)) };
  assert.equal(ap.pendingAttribution(assumed).length, 0);
  assert.equal(assumed.supports[0].attributionReturns.length, 1);
  assert.throws(() => ap.returnOnAttributionEnd(h.state, { ...end, coordinator: " ", coordinatorsInForce: [] }), /E-VAL/);
});
