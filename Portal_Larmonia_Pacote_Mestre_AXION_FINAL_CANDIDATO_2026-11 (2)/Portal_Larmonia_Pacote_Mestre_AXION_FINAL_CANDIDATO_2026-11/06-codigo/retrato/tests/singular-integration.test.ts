/**
 * B2.7 · integração do Núcleo Singular à Jornada (P + C + D). Domínio, sem
 * navegador: vínculo por identificador com o pedido "Acompanhamento Singular",
 * DN-03 preservada, independência entre plano, pedido e respostas, origem e
 * competência das versões, restritos fora das telas P. Numeração:
 * autorização B2.7, seção 17.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  actor,
  closed,
  decide,
  openLinked,
  orientSingular,
  publicLog,
  reopenCandidates,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import {
  ENCERRAR,
  singularEmission,
  singularOrientationText,
} from "../src/domain/singular-emission.ts";
// `src/domain/singular.ts` usa o alias "@/" (só no build); suas leituras
// (situação, decisão por versão, campos) são verificadas no qa_b2_7.py.
import { NO_AUTHOR, NO_COMPETENCE, actOf, singularDecisionAct } from "../src/domain/act-nature.ts";
import { orientationSituation } from "../src/domain/orientation.ts";
import { forwardings } from "../src/domain/forwarding.ts";
import type { PortalState } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const COORD = "Ana Lima · Coordenação";
const DIR = "Priscilla · Direção (demonstração)";
const at = (n: number) => `2026-11-${String(10 + n).padStart(2, "0")}T12:00:00.000Z`;
const PERSON = "davi-v";
const sup = (s: PortalState, id: string) => s.supports.find((r) => r.id === id)!;
const len = (s: PortalState, id: string) => sup(s, id)?.log.length ?? 0;
const PLAN = { active: true, focus: "Entrada rítmica", plan: ["Contar a entrada."], level: "Nível 1 — Suporte consultivo", specialist: "Profª Marta Lins" };

/** Emissão como a C-11 faz (ponto único de gravação do B2.1). */
function emit(s: PortalState, supportId: string | undefined, text: string, n: number, author = COORD, origin: "coordenacao" | "direcao" = "coordenacao", purpose: "reply" | "info" = "reply") {
  // Como a C-11: o histórico conferido é o do pedido vinculado ainda aberto.
  return orientSingular(s, PERSON, { supportId, focus: "Entrada rítmica", plan: text, review: "2026-12-10", owner: "Coordenação Pedagógica", at: at(n), author, origin, newId: "sing-" + n, purpose }, openLinked(s.supports, supportId)?.log.length ?? 0);
}
const inp = (s: PortalState, id: string, o: Partial<DecisionInput> = {}) =>
  ({ action: "Encerrar pedido", internal: false, text: "Encerrado", owner: "Ana Lima", priority: "Alta", deadline: "2026-11-30", expectedLogLength: len(s, id), ...o }) as DecisionInput;

test("1 a 5 e 10 · ativação: pedido vinculado por identificador, aluno e Jornada corretos, Coordenação autora", () => {
  const e = singularEmission(undefined, { action: "Ativar acompanhamento", ...PLAN, plan: PLAN.plan.join("\n") });
  assert.equal(e.reason, "ativacao");
  const r = emit(seed(), undefined, singularOrientationText(undefined, { action: "Ativar acompanhamento", plan: "Contar a entrada." }, e), 1);
  const s = sup(r.state, r.supportId);
  assert.equal(r.supportId, "sing-1");
  assert.deepEqual([s.kind, s.person, s.members], ["Acompanhamento Singular", PERSON, [PERSON]]);
  const o = s.log.at(-1)!;
  assert.deepEqual([o.kind, o.author, o.origin, o.expectsReply], ["orientation", COORD, "coordenacao", true]);
  assert.equal(actor(s), "Aguardando professor");
});

test("6, 28 e 17 · Direção atuando: origem e competência próprias, sem autorização da Coordenação", () => {
  const r = emit(seed(), undefined, "Acompanhamento Singular ativado.", 1, DIR, "direcao");
  const o = sup(r.state, r.supportId).log.at(-1)!;
  assert.deepEqual([o.author, o.origin], [DIR, "direcao"]);
  assert.equal(actOf(sup(r.state, r.supportId), o).competence, "Direção · competência transversal");
  const v = singularDecisionAct({ origin: "direcao", author: DIR });
  assert.deepEqual([v.act, v.nature, v.competence, v.origin, v.author], ["Atualização do Núcleo Singular", "Acompanhamento pedagógico", "Direção · participação plena", "Direção", DIR]);
  assert.equal(singularDecisionAct({ origin: "coordenacao", author: COORD }).competence, "Coordenação");
});

test("25 e 35 · versões anteriores ao B2.7: sem origem registrada, rótulos neutros (nada inferido do autor)", () => {
  const old = singularDecisionAct({ author: "Priscilla · Direção (demonstração)" });
  assert.deepEqual([old.origin, old.competence], ["", NO_COMPETENCE], "o nome do autor não vira origem");
  assert.equal(singularDecisionAct({}).author, NO_AUTHOR);
});

test("11 a 17 · DN-03 preservada: emite em reabertura e mudanças relevantes; não emite em manutenção, ajuste administrativo e encerramento", () => {
  const p = PLAN.plan.join("\n");
  const base = { ...PLAN, plan: p };
  assert.equal(singularEmission({ ...PLAN, active: false }, { action: "Ativar acompanhamento", ...base }).reason, "reabertura");
  for (const [k, val] of [["focus", "Novo foco"], ["plan", "Nova estratégia"], ["level", "Nível 2 — Adaptação pedagógica integrada"], ["specialist", "Prof. Outro"]])
    assert.deepEqual(singularEmission(PLAN, { action: "Ajustar plano", ...base, [k]: val }).changed, [k]);
  assert.equal(singularEmission(PLAN, { action: "Manter acompanhamento", ...base }).emit, false, "16 manter");
  assert.equal(singularEmission(PLAN, { action: "Ajustar plano", ...base }).emit, false, "17 só responsável, revisão ou restritos");
  assert.equal(singularEmission(PLAN, { action: ENCERRAR, ...base }).emit, false);
});

test("18 a 20 · finalidade e resposta individual vinculada; a resposta não altera o plano", () => {
  let r = emit(seed(), undefined, "A", 1, COORD, "coordenacao", "info");
  let s = sup(r.state, r.supportId);
  assert.equal(orientationSituation(s, s.log.at(-1)!), "Informativa");
  r = emit(r.state, r.supportId, "B", 2);
  s = sup(r.state, r.supportId);
  const o = s.log.at(-1)!;
  const singularBefore = JSON.stringify(r.state.professor.singular);
  const after = reply(r.state, r.supportId, "Apliquei", "Ajudou", at(3), len(r.state, r.supportId), o.id);
  const a = sup(after, r.supportId);
  assert.equal(a.log.at(-1)!.inReplyTo, o.id);
  assert.equal(orientationSituation(a, o), "Respondida");
  assert.equal(JSON.stringify(after.professor.singular), singularBefore, "resposta não modifica o plano");
});

test("21 e 22 · complemento e atualização espontânea no pedido vinculado; plano intacto", () => {
  let r = emit(seed(), undefined, "A", 1, COORD, "coordenacao", "info");
  const id = r.supportId;
  let s = decide(r.state, id, { ...inp(r.state, id), action: "Solicitar complemento", text: "Envie o trecho", requestReply: true }, at(2), COORD, "coordenacao");
  const c = sup(s, id).log.at(-1)!;
  s = reply(s, id, "Trecho", "", at(3), len(s, id), c.id);
  assert.equal(sup(s, id).log.at(-1)!.inReplyTo, c.id);
  assert.equal(actOf(sup(s, id), sup(s, id).log.at(-1)!).act, "Envio de complemento");
  s = reply(s, id, "Novidade", "", at(4), len(s, id), undefined, "atualizacao");
  assert.equal(actOf(sup(s, id), sup(s, id).log.at(-1)!).act, "Atualização espontânea sobre o pedido");
  assert.equal(JSON.stringify(s.professor.singular), JSON.stringify(r.state.professor.singular));
  assert.equal(sup(s, id).log.filter((l) => l.kind === "teacher-return").length, 2);
  assert.equal(sup(s, id).log.filter((l) => l.kind === "orientation").length, 1);
});

test("29, 31, 32 e 36 · encerrar o pedido não encerra o Singular; nova emissão abre novo pedido vinculado, sem duplicar nem reabrir o anterior", () => {
  let r = emit(seed(), undefined, "A", 1);
  const first = r.supportId;
  const singular = JSON.stringify(r.state.professor.singular);
  const s = decide(r.state, first, inp(r.state, first), at(2), COORD, "coordenacao");
  assert.ok(closed(sup(s, first)));
  assert.equal(JSON.stringify(s.professor.singular), singular, "29 Singular intacto");
  assert.deepEqual(reopenCandidates(sup(s, first)).length, 1, "32 a pendência fica no pedido encerrado, para a DB26-01 numa reabertura");
  r = emit(s, first, "B", 3);
  assert.notEqual(r.supportId, first);
  assert.ok(closed(sup(r.state, first)), "o pedido encerrado não é reaberto automaticamente");
  assert.equal(sup(r.state, r.supportId).log.filter((l) => l.kind === "orientation").length, 1, "36 uma orientação, sem duplicar");
  assert.equal(r.state.supports.filter((x) => x.id === r.supportId).length, 1, "37 sem registro duplicado");
});

test("30 e negativos · encerrar o Singular não emite e não toca o pedido; nenhum encaminhamento criado", () => {
  assert.deepEqual(singularEmission(PLAN, { action: ENCERRAR }), { emit: false, reason: "", changed: [] });
  const r = emit(seed(), undefined, "A", 1);
  assert.equal(forwardings(r.state).length, forwardings(seed()).length, "nenhum encaminhamento institucional automático");
});

test("33 e 10 · campos restritos fora do texto enviado e das telas P", () => {
  const e = singularEmission(PLAN, { action: "Ajustar plano", ...PLAN, plan: "Nova", level: "Nível 2 — Adaptação pedagógica integrada" });
  const t = singularOrientationText(PLAN, { action: "Ajustar plano", plan: "Nova", level: "Nível 2 — Adaptação pedagógica integrada", focus: PLAN.focus, specialist: PLAN.specialist }, e);
  for (const w of ["barrier", "Barreira", "Síntese", "família", "Decisão conjunta"]) assert.ok(!t.includes(w));
  const r = emit(seed(), undefined, t, 1);
  assert.ok(publicLog(sup(r.state, r.supportId)).every((l) => !l.internal));
});

test("38 · integridade: concorrência do histórico do pedido vinculado preservada", () => {
  const r = emit(seed(), undefined, "A", 1);
  assert.throws(() => orientSingular(r.state, PERSON, { supportId: r.supportId, focus: "F", plan: "B", review: "2026-12-10", owner: "C", at: at(2), author: COORD, origin: "coordenacao", newId: "x", purpose: "reply" }, len(r.state, r.supportId) - 1));
});
