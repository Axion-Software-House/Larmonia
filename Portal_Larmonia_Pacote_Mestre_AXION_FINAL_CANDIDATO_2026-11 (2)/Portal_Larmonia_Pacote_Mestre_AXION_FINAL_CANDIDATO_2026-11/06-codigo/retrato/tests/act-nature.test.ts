/**
 * B2.6 · natureza, competência, origem e autoria dos atos (DI-01, matriz de
 * competências v1.1). Classificação só de apresentação, pelo que está gravado.
 * Numeração: autorização B2.6, seção 13 (domínio, 1 a 12).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  actor,
  createSupport,
  decide,
  orientFromDirection,
  publicLog,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import {
  NO_AUTHOR,
  NO_COMPETENCE,
  actOf,
  forwardingActOf,
  institutionalDecisionAct,
  natureLine,
} from "../src/domain/act-nature.ts";
import { applyDecision, forwardings, actOnForwarding } from "../src/domain/forwarding.ts";
import { pendingRequests } from "../src/domain/orientation.ts";
import type { LogEntry, PortalState, Support } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const COORD = "Ana Lima · Coordenação";
const DIR = "Priscilla · Direção (demonstração)";
const at = (n: number) => `2026-11-1${n}T12:00:00.000Z`;
const sup = (s: PortalState) => s.supports.find((r) => r.id === "p1")!;
const last = (s: PortalState) => sup(s).log.at(-1)!;
const len = (s: PortalState) => sup(s).log.length;
const inp = (s: PortalState, o: Partial<DecisionInput> = {}) =>
  ({ action: "Orientar o professor", internal: false, text: "Registro", owner: "Ana Lima", priority: "Alta", deadline: "2026-11-30", expectedLogLength: len(s), ...o }) as DecisionInput;
const base = () =>
  createSupport(seed(), { person: "helena-v", kind: "Condução da aula", context: "c", strategies: ["x"], priority: "Preciso de orientação" }, "p1", at(0));

test("1, 2 e 3 · autoria real, origem registrada e competência pela matriz (Coordenação e Direção transversal)", () => {
  let s = decide(base(), "p1", inp(base(), { purpose: "reply" }), at(1), COORD, "coordenacao");
  let a = actOf(sup(s), last(s));
  assert.deepEqual([a.act, a.nature, a.competence, a.origin, a.author], ["Orientação pedagógica", "Acompanhamento pedagógico", "Coordenação", "Coordenação", COORD]);
  s = decide(s, "p1", inp(s, { purpose: "info" }), at(2), DIR, "direcao");
  a = actOf(sup(s), last(s));
  assert.equal(a.origin, "Direção", "Direção na C-03 continua Direção");
  assert.equal(a.competence, "Direção · competência transversal");
  assert.equal(a.author, DIR);
});

test("4 · tipo funcional pelo registro: pedido, complemento, resposta, envio, reabertura, encerramento", () => {
  let s = decide(base(), "p1", inp(base(), { purpose: "reply" }), at(1), COORD, "coordenacao");
  const o = last(s);
  s = decide(s, "p1", inp(s, { action: "Solicitar complemento", text: "C", requestReply: true }), at(2), COORD, "coordenacao");
  const c = last(s);
  s = reply(s, "p1", "Resposta", "Ajudou", at(3), len(s), o.id);
  const r1 = last(s);
  s = reply(s, "p1", "Envio", "", at(4), len(s), c.id);
  const r2 = last(s);
  s = decide(s, "p1", inp(s, { action: "Encerrar pedido", text: "Fim" }), at(5), DIR, "direcao");
  const enc = last(s);
  s = decide(s, "p1", inp(s, { action: "Reabrir pedido", text: "Retomar", reason: "Motivo" }), at(6), COORD, "coordenacao");
  const reab = last(s);
  const acts = [sup(s).log[0], o, c, r1, r2, enc, reab].map((l) => actOf(sup(s), l).act);
  assert.deepEqual(acts, ["Pedido de apoio", "Orientação pedagógica", "Solicitação de complemento", "Resposta à orientação", "Envio de complemento", "Encerramento de pedido", "Reabertura de pedido"]);
  assert.equal(actOf(sup(s), enc).competence, "Direção · competência transversal");
  assert.equal(actOf(sup(s), r1).competence, "Professor · retorno ao pedido");
});

test("5 · destinatário preservado: a classificação não altera replyTo nem inReplyTo", () => {
  let s = orientFromDirection(base(), "p1", { text: "Da Direção", at: at(1), author: DIR, purpose: "reply" }, 1);
  const o = last(s);
  s = reply(s, "p1", "R", "Ajudou", at(2), len(s), o.id);
  const before = JSON.stringify(sup(s));
  sup(s).log.forEach((l) => actOf(sup(s), l));
  assert.equal(JSON.stringify(sup(s)), before, "classificação não grava nada");
  assert.equal(last(s).replyTo, "coordenacao");
  assert.equal(actOf(sup(s), o).origin, "Direção");
});

test("6 e 7 · registros antigos: sem origem, sem autoria, sem transição: rótulos neutros, nada inferido", () => {
  const s: Support = { id: "x", person: "helena-v", members: ["helena-v"], kind: "K", context: "", strategies: [], priority: "", state: "Em acompanhamento", log: [] } as unknown as Support;
  const old: LogEntry[] = [
    { text: "Orientação antiga", at: at(1), author: "", kind: "orientation" },
    { text: "Decisão antiga", at: at(2), author: "Coordenação", kind: "decision" },
    { text: "Retorno antigo", at: at(3), author: "Prof(a) Marina Alves", kind: "teacher-return" },
    { text: "Nota", at: at(4), author: "Coordenação", kind: "decision", internal: true },
  ];
  const [a, b, c, d] = old.map((l) => actOf({ ...s, log: old }, l));
  assert.equal(a.author, NO_AUTHOR);
  assert.equal(a.origin, "");
  assert.equal(a.competence, NO_COMPETENCE, "sem origem, competência não presumida");
  assert.equal(b.act, "Registro institucional", "sem transição registrada, sem tipo presumido");
  assert.equal(b.nature, "");
  assert.equal(b.competence, NO_COMPETENCE, "autor 'Coordenação' não vira origem");
  assert.equal(c.act, "Retorno do professor", "retorno sem vínculo não é atribuído a orientação");
  assert.ok(d.restricted);
  assert.equal(natureLine(b), "Natureza não informada · " + NO_COMPETENCE);
});

test("8 e 9 · respostas vinculadas e complementos preservados (B2.4 e B2.5.1)", () => {
  let s = decide(base(), "p1", inp(base(), { purpose: "reply" }), at(1), COORD, "coordenacao");
  const o = last(s);
  s = decide(s, "p1", inp(s, { action: "Solicitar complemento", text: "C", requestReply: true }), at(2), COORD, "coordenacao");
  assert.equal(pendingRequests(sup(s)).length, 2);
  s = reply(s, "p1", "R", "Ajudou", at(3), len(s), o.id);
  assert.equal(last(s).inReplyTo, o.id);
  assert.equal(actor(sup(s)), "Aguardando professor");
});

test("11 · encaminhamento independente: natureza e competência por evento", () => {
  let s = decide(base(), "p1", inp(base(), { action: "Encerrar pedido", text: "Fim" }), at(1), COORD, "coordenacao");
  s = applyDecision(s, { supportId: "p1", person: "helena-v", decisionKey: "decision:p1", decisionVersion: 1, request: "Providência", responsible: "Coordenação", due: "2026-11-30", at: at(2), author: DIR });
  const f = forwardings(s)[0];
  const env = forwardingActOf(f.events[0]);
  assert.deepEqual([env.act, env.nature, env.competence, env.origin], ["Encaminhamento institucional", "Decisão institucional", "Direção · competência própria", "Direção"]);
  s = actOnForwarding(s, f.id, "recebimento", { at: at(3), author: COORD, origin: "coordenacao", text: "", expectedEvents: 1 });
  const rec = forwardingActOf(forwardings(s)[0].events[1]);
  assert.deepEqual([rec.act, rec.nature, rec.competence], ["Execução do encaminhamento", "Execução operacional", "Coordenação"]);
  assert.equal(sup(s).state, "Concluído", "pedido não muda");
});

test("10 e 12 · decisão institucional (D-02): competência própria, registro restrito; nada exposto", () => {
  const a = institutionalDecisionAct(DIR);
  assert.deepEqual([a.act, a.nature, a.competence, a.origin, a.restricted], ["Decisão institucional", "Decisão institucional", "Direção · competência própria", "Direção", true]);
  let s = decide(base(), "p1", inp(base(), { purpose: "info", justification: "RESTRITO" }), at(1), COORD, "coordenacao");
  const internal = sup(s).log.find((l) => l.internal)!;
  assert.ok(actOf(sup(s), internal).restricted);
  assert.ok(!publicLog(sup(s)).some((l) => actOf(sup(s), l).restricted));
  assert.ok(!JSON.stringify(publicLog(sup(s)).map((l) => actOf(sup(s), l))).includes("RESTRITO"), "a classificação não carrega conteúdo");
});
