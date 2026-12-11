// CT-20 (VT-11) · Conselho Pedagógico Singular: abrir, contribuir, síntese,
// encaminhamentos e encerrar; CT-10 · efeitos do Nível 3 acompanhados na C-11.
// Critério de aceite (CA v1.6, CT-20): só o responsável encerra; sem síntese,
// E-VAL; depois de encerrada, contribuição recusada; acompanhamento Singular,
// Jornada e titularidade inalterados; participante sem o núcleo da Jornada vê
// só o recorte. Protótipo sem identidade: a autoria é o texto do autor.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHarness } = require("./harness.cjs");

const PID = "helena-v";
const COORD = "Coordenação";
const OTHER = "Coordenação · outro núcleo";

function setup() {
  const h = createHarness();
  h.usarApiCoordenacao();
  const cs = h.load("src/domain/singular-council.ts");
  h.state.professor.singular[PID] = {
    ...h.state.professor.singular[PID],
    barrier: "BARREIRA RESTRITA C1",
    note: "SINTESE RESTRITA C1",
    jointDecision: "DECISAO CONJUNTA C1",
    familyCommunication: "COMUNICACAO FAMILIA C1",
    level: "Nível 2 — Adaptação pedagógica integrada",
  };
  return { h, cs };
}
const only = (s) => s.coordination.singularCouncils;
const untouched = (h, before, after) => {
  const people = h.load("src/domain/people.ts");
  const { personById } = h.load("src/data/catalog.ts");
  assert.deepEqual(after.professor.singular, before.professor.singular, "acompanhamento Singular inalterado");
  assert.deepEqual(after.coordination.transitions, before.coordination.transitions, "trocas inalteradas");
  assert.deepEqual(after.lessons, before.lessons, "registros da Jornada inalterados");
  assert.equal(people.currentTeacher(after, personById(PID)), people.currentTeacher(before, personById(PID)), "titularidade inalterada");
};

test("CT-20 · abrir: exige acompanhamento, finalidade e recorte sem C1/C2; Direção só acompanha", () => {
  const { h, cs } = setup();
  const s0 = h.state;
  assert.throws(() => cs.openCouncil(s0, "bruno-v", { purpose: "x", excerpt: ["focus"] }, COORD), /Não há acompanhamento Singular/);
  assert.throws(() => cs.openCouncil(s0, PID, { purpose: "x", excerpt: ["focus"] }, "Direção", "direcao"), /A Direção acompanha/);
  assert.throws(() => cs.openCouncil(s0, PID, { purpose: " ", excerpt: ["focus"] }, COORD), /finalidade/);
  assert.throws(() => cs.openCouncil(s0, PID, { purpose: "x", excerpt: [] }, COORD), /ao menos um item/);
  for (const k of cs.PROTECTED_FIELDS)
    assert.throws(() => cs.openCouncil(s0, PID, { purpose: "x", excerpt: ["focus", k] }, COORD), /C1/, "C1 fora do recorte: " + k);
  const s = cs.openCouncil(s0, PID, { purpose: "Estratégias de transição", excerpt: "Objetivo do suporte (foco), Estratégias para a aula" }, COORD);
  const [c] = cs.councilsOf(s, PID);
  assert.equal(c.state, "Em discussão");
  assert.equal(c.responsible, COORD, "quem abre responde pela discussão");
  assert.deepEqual(c.excerpt, ["focus", "plan"]);
  assert.equal(c.singularVersion, 2, "recorte por referência à versão vigente");
  untouched(h, s0, s);
});

test("CT-20 · recorte: participante vê só os campos disponibilizados, nunca C1, pela versão referenciada", () => {
  const { h, cs } = setup();
  let s = cs.openCouncil(h.state, PID, { purpose: "x", excerpt: ["focus", "plan"] }, COORD);
  const c = cs.councilsOf(s, PID)[0];
  const seen = JSON.stringify(cs.councilExcerpt(s, c));
  assert.ok(seen.includes("Favorecer a participação"));
  assert.ok(seen.includes("Apresentar uma sequência visual curta"));
  for (const t of ["BARREIRA RESTRITA C1", "SINTESE RESTRITA C1", "DECISAO CONJUNTA C1", "COMUNICACAO FAMILIA C1", "Nível 2"])
    assert.ok(!seen.includes(t), "fora do recorte: " + t);
  // Nova versão do acompanhamento depois da abertura: o recorte continua o disponibilizado.
  const old = s.professor.singular[PID];
  s = { ...s, professor: { ...s.professor, singular: { [PID]: { ...old, focus: "FOCO POSTERIOR", version: 3, previous: old } } } };
  const later = JSON.stringify(cs.councilExcerpt(s, c));
  assert.ok(later.includes("Favorecer a participação") && !later.includes("FOCO POSTERIOR"));
});

test("CT-20 · contribuir: cada contribuição é uma entrada; autor altera por nova versão; nada é apagado", () => {
  const { h, cs } = setup();
  let s = cs.openCouncil(h.state, PID, { purpose: "x", excerpt: ["focus"] }, COORD);
  const id = cs.councilsOf(s, PID)[0].id;
  assert.throws(() => cs.contributeCouncil(s, id, " ", OTHER), /Escreva/);
  assert.throws(() => cs.contributeCouncil(s, id, "x", "Direção", "direcao"), /A Direção acompanha/);
  // Contribuições simultâneas de participantes diferentes: as duas ficam.
  s = cs.contributeCouncil(s, id, "Antecipar a transição com sinal sonoro.", OTHER);
  s = cs.contributeCouncil(s, id, "Registrar o tempo de resposta.", COORD);
  let c = cs.councilById(s, id);
  assert.equal(c.contributions.length, 2);
  assert.deepEqual(c.contributions.map((x) => x.author), [OTHER, COORD]);
  const first = c.contributions[0];
  assert.throws(() => cs.reviseContribution(s, id, first, "outro texto", COORD), /Só o autor/);
  const s2 = cs.reviseContribution(s, id, first, "Antecipar com sinal sonoro e visual.", OTHER);
  assert.throws(() => cs.reviseContribution(s2, id, first, "de novo", OTHER), /mudou/, "versão esperada (E-VER)");
  c = cs.councilById(s2, id);
  assert.equal(c.contributions.length, 2);
  assert.equal(c.contributions[0].version, 2);
  assert.equal(c.contributions[0].previous.text, "Antecipar a transição com sinal sonoro.", "versão anterior preservada");
  assert.equal(cs.contributionVersions(c.contributions[0]).length, 2);
});

test("CT-20 · encerrar: só o responsável, com síntese (E-VAL); E-VER contra contribuição concorrente", () => {
  const { h, cs } = setup();
  const s0 = h.state;
  let s = cs.openCouncil(s0, PID, { purpose: "x", excerpt: ["focus"] }, COORD);
  const id = cs.councilsOf(s, PID)[0].id;
  s = cs.contributeCouncil(s, id, "Contribuição.", OTHER);
  const seen = cs.councilById(s, id);
  assert.throws(() => cs.closeCouncil(s, seen, { synthesis: "Síntese" }, OTHER), /Só o coordenador responsável/);
  assert.throws(() => cs.closeCouncil(s, seen, { synthesis: "Síntese" }, "Direção", "direcao"), /A Direção acompanha/);
  assert.throws(() => cs.closeCouncil(s, seen, { synthesis: "  " }, COORD), /síntese/);
  // Contribuição registrada depois da leitura: o encerramento com a versão antiga é recusado.
  const raced = cs.contributeCouncil(s, id, "Chegou antes do encerramento.", OTHER);
  assert.throws(() => cs.closeCouncil(raced, seen, { synthesis: "Síntese" }, COORD), /mudou/);
  s = cs.closeCouncil(raced, cs.councilById(raced, id), { synthesis: "Manter as estratégias e rever em outubro.", referrals: "Rever o plano na C-11\n\nConversar com o professor titular" }, COORD);
  const c = cs.councilById(s, id);
  assert.equal(c.state, "Encerrada");
  assert.equal(c.synthesis, "Manter as estratégias e rever em outubro.");
  assert.deepEqual(c.referrals, ["Rever o plano na C-11", "Conversar com o professor titular"]);
  assert.equal(c.contributions.length, 2, "contribuições preservadas");
  assert.deepEqual(c.history.map((x) => x.action), ["Discussão aberta", "Contribuição registrada", "Contribuição registrada", "Discussão encerrada"]);
  // Depois de encerrada: contribuição e nova versão recusadas; sem reabertura na V1.0.
  assert.throws(() => cs.contributeCouncil(s, id, "Depois.", OTHER), /encerrada/);
  assert.throws(() => cs.reviseContribution(s, id, c.contributions[0], "Depois.", OTHER), /encerrada/);
  assert.throws(() => cs.closeCouncil(s, c, { synthesis: "De novo" }, COORD), /já está encerrada/);
  assert.equal(Object.keys(cs).filter((k) => /reopen|reabr/i.test(k)).length, 0, "reabertura fora da V1.0");
  // Acompanhamento Singular, Jornada e titularidade inalterados pelo Conselho.
  untouched(h, s0, s);
  assert.equal(s.professor.singular[PID].active, true, "encerrar a discussão não encerra o acompanhamento");
});

test("CT-20 · C-11: bloco do Conselho com abertura, contribuição e encerramento; Direção só lê; sem reabrir", async () => {
  const { h, cs } = setup();
  let html = h.render("C-11", PID);
  assert.ok(html.includes("Conselho Pedagógico Singular"));
  assert.ok(html.includes("Nenhuma discussão no Conselho"));
  const open = h.form("council-open:");
  assert.ok(open, "formulário de abertura");
  const labels = open.fields.find((f) => f.name === "excerpt").options;
  assert.ok(!labels.some((l) => /Barreira|Síntese|Decisão conjunta|Comunicação/.test(l)), "C1 não é opção do recorte");
  await open.onSubmit({ purpose: "Ampliar autonomia nas transições", excerpt: "Objetivo do suporte (foco)" });
  html = h.render("C-11", PID);
  assert.ok(html.includes("Ampliar autonomia nas transições"));
  assert.ok(html.includes("Em discussão"));
  const block = html.slice(html.indexOf('data-block="lg-council"'));
  const council = block.slice(0, block.indexOf("</section>"));
  assert.ok(council.includes("Favorecer a participação"), "o recorte aparece no bloco");
  for (const t of ["BARREIRA RESTRITA C1", "SINTESE RESTRITA C1", "DECISAO CONJUNTA C1", "COMUNICACAO FAMILIA C1"])
    assert.ok(!council.includes(t), "o bloco do Conselho não mostra C1: " + t);
  await h.form("council-contribute:").onSubmit({ text: "Sequência visual antes da troca de proposta." });
  h.render("C-11", PID);
  assert.ok(h.form("council-revise:"), "o autor pode registrar nova versão da própria contribuição");
  const close = h.form("council-close:");
  await assert.rejects(() => close.onSubmit({ synthesis: "" }), /síntese/);
  await close.onSubmit({ synthesis: "Plano mantido.", referrals: "Rever o plano na C-11" });
  html = h.render("C-11", PID);
  assert.ok(html.includes("Encerrada") && html.includes("Plano mantido.") && html.includes("Rever o plano na C-11"));
  assert.ok(!h.form("council-contribute:") && !h.form("council-close:"), "encerrada: sem contribuir nem encerrar");
  assert.ok(!/Reabrir discussão/i.test(html), "sem botão de reabrir");
  // Direção acompanha: lê, sem formulários do Conselho.
  html = h.render("C-11", PID, undefined, { acting: "direcao" });
  assert.ok(html.includes("Plano mantido."));
  assert.ok(!h.forms.some((f) => String(f.id).startsWith("council-")), "Direção sem operações do Conselho");
  assert.ok(html.includes("A Direção acompanha o Conselho"));
  assert.equal(cs.councilsOf(h.state, PID).length, 1);
});

test("CT-10 · Nível 3: registrar o nível não troca o titular; a troca na C-14 troca; C-11 acompanha os registros", () => {
  const h = createHarness();
  h.usarApiCoordenacao();
  const l3 = h.load("src/domain/singular-level3.ts");
  const people = h.load("src/domain/people.ts");
  const { personById } = h.load("src/data/catalog.ts");
  const p = personById(PID);
  const before = people.currentTeacher(h.state, p);
  const old = h.state.professor.singular[PID];
  h.state.professor.singular[PID] = { ...old, level: "Nível 3 — Atendimento especializado", version: 3, at: "2026-09-11T10:00:00.000Z", previous: old };
  let t = l3.levelThreeTrack(h.state, p);
  assert.ok(t, "Nível 3 vigente");
  assert.equal(t.swap, undefined, "sem troca na C-14");
  assert.equal(t.titular, before, "o registro do nível não troca o titular");
  let html = h.render("C-11", PID);
  assert.ok(html.includes("Nível 3 · troca pela C-14 e acompanhamento"));
  assert.ok(html.includes("A troca só ocorre pelo ato da Coordenação na C-14"));
  const NEW = "Prof(a) Teste Singular";
  h.state.coordination = { ...h.state.coordination, transitions: [{ id: "t-l3", pid: PID, type: "Troca definitiva", teacher: NEW, previous: before, start: "2026-09-12", at: "2026-09-11T12:00:00.000Z" }] };
  h.state.lessons = [
    ...h.state.lessons,
    { id: "l-l3", occurrence: "o-l3", date: "2026-09-13", author: NEW, version: 1, work: "", evidence: "", next: "", members: [{ id: PID, presence: "Presente", note: "", nature: "Atendimento Singular", supportLevel: "Nível 3 — Atendimento especializado" }] },
  ];
  t = l3.levelThreeTrack(h.state, p);
  assert.equal(t.swap.teacher, NEW);
  assert.equal(t.titular, NEW, "a troca na C-14 muda a titularidade");
  assert.equal(t.newTitularRecords.length, 1, "novo titular registra na P-04");
  assert.equal(l3.singularLessons(h.state, PID).length, 1);
  html = h.render("C-11", PID);
  assert.ok(html.includes(before + " → " + NEW));
  assert.ok(html.includes("Depois da troca há um só titular"));
  assert.ok(html.includes("Atendimento Singular · Nível 3 — Atendimento especializado"));
  assert.ok(!/Vínculo do especializado|vínculo do professor especializado/i.test(html), "VC-07 retirado");
});
