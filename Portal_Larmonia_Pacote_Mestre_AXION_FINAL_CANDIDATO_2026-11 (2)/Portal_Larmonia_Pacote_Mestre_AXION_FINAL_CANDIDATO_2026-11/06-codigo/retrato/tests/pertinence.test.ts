/**
 * B2.6.1 · DB26-01 · pertinência das solicitações anteriores na reabertura.
 * Domínio, sem navegador. Numeração: autorização complementar B2.6.1,
 * seção 13 (DB26-01, 1 a 20; integração 39 e 40).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  PERTINENCE_INVALID,
  PERTINENCE_REQUIRED,
  REOPEN_REASON,
  REPLY_TARGET,
  actor,
  createSupport,
  decide,
  publicLog,
  reopenCandidates,
  reply,
  type DecisionInput,
  type PertinenceItem,
} from "../src/domain/support.ts";
import {
  complementSituation,
  orientationSituation,
  pendingRequests,
  pertinenceLines,
  resumedAt,
  withdrawnAt,
  withdrawnNow,
} from "../src/domain/orientation.ts";
import { actOf } from "../src/domain/act-nature.ts";
import { applyDecision, forwardings, openForwardingOf } from "../src/domain/forwarding.ts";
import { SessionRepository, STORAGE_KEY } from "../src/infrastructure/session-repository.ts";
import type { PortalState, Support } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const COORD = "Ana Lima · Coordenação";
const DIR = "Priscilla · Direção (demonstração)";
const at = (n: number) => `2026-11-${String(10 + n).padStart(2, "0")}T12:00:00.000Z`;
const sup = (s: PortalState) => s.supports.find((r) => r.id === "p1")!;
const last = (s: PortalState) => sup(s).log.at(-1)!;
const len = (s: PortalState) => sup(s).log.length;
const inp = (s: PortalState, o: Partial<DecisionInput> = {}) =>
  ({ action: "Orientar o professor", internal: false, text: "Registro", owner: "Ana Lima", priority: "Alta", deadline: "2026-11-30", expectedLogLength: len(s), ...o }) as DecisionInput;
const base = () =>
  createSupport(seed(), { person: "helena-v", kind: "Condução da aula", context: "c", strategies: ["x"], priority: "Preciso de orientação" }, "p1", at(0));
const orient = (s: PortalState, n: number, author = COORD, origin: "coordenacao" | "direcao" = "coordenacao") =>
  decide(s, "p1", inp(s, { purpose: "reply", text: "Orientação " + n }), at(n), author, origin);
const complement = (s: PortalState, n: number) =>
  decide(s, "p1", inp(s, { action: "Solicitar complemento", text: "Complemento " + n, requestReply: true }), at(n), COORD, "coordenacao");
const close = (s: PortalState, n: number) =>
  decide(s, "p1", inp(s, { action: "Encerrar pedido", text: "Encerrado" }), at(n), COORD, "coordenacao");
const reopen = (s: PortalState, n: number, pertinence?: PertinenceItem[], author = COORD, origin: "coordenacao" | "direcao" = "coordenacao", reason = "Nova necessidade") =>
  decide(s, "p1", inp(s, { action: "Reabrir pedido", text: "Retomamos", reason, pertinence }), at(n), author, origin);
/** Pedido encerrado com uma orientação e um complemento sem resposta. */
function closedWithTwo() {
  let s = orient(base(), 1);
  const o = last(s);
  s = complement(s, 2);
  const c = last(s);
  return { s: close(s, 3), o, c };
}

test("1 · reabertura sem pendências: fluxo normal, sem campo novo; Coordenação", () => {
  const s0 = close(base(), 1);
  assert.equal(reopenCandidates(sup(s0)).length, 0);
  const s = reopen(s0, 2);
  assert.equal(sup(s).state, "Reaberto");
  assert.equal(actor(sup(s)), "Ação da coordenação");
  assert.equal("pertinence" in last(s), false);
  assert.throws(() => reopen(s0, 2, [{ ref: "x", result: "mantida" }]), (e: Error) => e.message === PERTINENCE_INVALID);
});

test("2 e 10 · uma orientação pendente mantida: aguarda resposta, retomada, professor", () => {
  let s = close(orient(base(), 1), 2);
  const o = sup(s).log.find((l) => l.kind === "orientation")!;
  assert.deepEqual(reopenCandidates(sup(s)).map((l) => l.id), [o.id]);
  s = reopen(s, 3, [{ ref: o.id!, result: "mantida" }]);
  assert.equal(orientationSituation(sup(s), o), "Aguardando resposta");
  assert.equal(resumedAt(sup(s), o), at(3));
  assert.equal(sup(s).log.find((l) => l.id === o.id)!.at, at(1), "data original preservada");
  assert.equal(actor(sup(s)), "Aguardando professor");
  assert.equal(sup(s).state, "Reaberto");
});

test("3 e 11 · complemento pendente sem efeito: 'Sem efeito', nunca 'Atendido'; Coordenação", () => {
  let s = close(complement(base(), 1), 2);
  const c = sup(s).log.find((l) => l.decision === "Solicitar complemento")!;
  s = reopen(s, 3, [{ ref: c.id!, result: "sem-efeito" }]);
  assert.equal(complementSituation(sup(s), c), "Sem efeito");
  assert.equal(withdrawnAt(sup(s), c), at(3));
  assert.equal(pendingRequests(sup(s)).length, 0);
  assert.equal(actor(sup(s)), "Ação da coordenação");
  assert.deepEqual(withdrawnNow(sup(s)).map((l) => l.id), [c.id]);
});

test("4, 12 e 13 · várias pendências: uma mantida leva ao professor; nenhuma, à Coordenação", () => {
  const { s, o, c } = closedWithTwo();
  assert.deepEqual(reopenCandidates(sup(s)).map((l) => l.id), [o.id, c.id], "ordem do histórico");
  const a = reopen(s, 4, [{ ref: c.id!, result: "sem-efeito" }, { ref: o.id!, result: "mantida" }]);
  assert.equal(actor(sup(a)), "Aguardando professor");
  assert.deepEqual(pendingRequests(sup(a)).map((l) => l.id), [o.id]);
  assert.deepEqual(last(a).pertinence, [{ ref: o.id, result: "mantida" }, { ref: c.id, result: "sem-efeito" }]);
  const b = reopen(s, 4, [{ ref: o.id!, result: "sem-efeito" }, { ref: c.id!, result: "sem-efeito" }]);
  assert.equal(actor(sup(b)), "Ação da coordenação");
  assert.equal(orientationSituation(sup(b), o), "Sem efeito");
  assert.notEqual(orientationSituation(sup(b), o), "Respondida");
});

test("5, 6 e 7 · sem pré-seleção: reabertura sem avaliação ou incompleta é recusada", () => {
  const { s, o } = closedWithTwo();
  assert.throws(() => reopen(s, 4), (e: Error) => e.message === PERTINENCE_REQUIRED, "6 sem avaliação");
  assert.throws(() => reopen(s, 4, []), (e: Error) => e.message === PERTINENCE_REQUIRED);
  assert.throws(() => reopen(s, 4, [{ ref: o.id!, result: "mantida" }]), (e: Error) => e.message === PERTINENCE_REQUIRED, "7 incompleta");
  assert.throws(() => reopen(s, 4, [{ ref: o.id!, result: "" as never }, { ref: "x", result: "mantida" }]), (e: Error) => e.message === PERTINENCE_INVALID);
  assert.equal(len(s), sup(s).log.length, "nada gravado");
});

test("8 e 9 · identificador inválido, duplicado, resultado desconhecido, não elegível: recusados", () => {
  const { s, o, c } = closedWithTwo();
  const ok = { ref: c.id!, result: "mantida" as const };
  assert.throws(() => reopen(s, 4, [{ ref: "nao-existe", result: "mantida" }, ok]), (e: Error) => e.message === PERTINENCE_INVALID, "8");
  assert.throws(() => reopen(s, 4, [{ ref: o.id!, result: "mantida" }, { ref: o.id!, result: "sem-efeito" }, ok]), (e: Error) => e.message === PERTINENCE_INVALID, "9 duplicada");
  assert.throws(() => reopen(s, 4, [{ ref: o.id!, result: "talvez" as never }, ok]), (e: Error) => e.message === PERTINENCE_INVALID);
  const req = sup(s).log[0];
  assert.throws(() => reopen(s, 4, [{ ref: o.id!, result: "mantida" }, ok, { ref: req.id!, result: "mantida" }]), (e: Error) => e.message === PERTINENCE_INVALID, "não elegível");
});

test("14 · histórico original preservado: entradas avaliadas idênticas", () => {
  const { s, o, c } = closedWithTwo();
  const before = JSON.stringify(sup(s).log);
  const a = reopen(s, 4, [{ ref: o.id!, result: "mantida" }, { ref: c.id!, result: "sem-efeito" }]);
  assert.equal(JSON.stringify(sup(a).log.slice(0, -1)), before);
  assert.equal(sup(a).log.length, sup(s).log.length + 1, "só a entrada da reabertura");
});

test("15 · motivo obrigatório preservado (DB25-02) mesmo com avaliação completa", () => {
  const { s, o, c } = closedWithTwo();
  const p = [{ ref: o.id!, result: "mantida" as const }, { ref: c.id!, result: "mantida" as const }];
  assert.throws(() => reopen(s, 4, p, COORD, "coordenacao", "  "), (e: Error) => e.message === REOPEN_REASON);
});

test("16 e 17 · Coordenação e Direção: autoria, origem, competência", () => {
  const { s, o, c } = closedWithTwo();
  const p = [{ ref: o.id!, result: "mantida" as const }, { ref: c.id!, result: "sem-efeito" as const }];
  const a = reopen(s, 4, p);
  assert.deepEqual([last(a).author, last(a).origin], [COORD, "coordenacao"]);
  const d = reopen(s, 4, p, DIR, "direcao");
  assert.deepEqual([last(d).author, last(d).origin], [DIR, "direcao"]);
  assert.equal(actOf(sup(d), last(d)).competence, "Direção · competência transversal");
  assert.equal(actOf(sup(d), last(d)).act, "Reabertura de pedido");
  assert.equal(actor(sup(d)), "Aguardando professor");
});

test("18 · reabertura histórica sem avaliação: válida, comportamento anterior, nada inferido", () => {
  const { s, o } = closedWithTwo();
  // Entrada como as gravadas antes do B2.6.1 (sem `pertinence`).
  const old: Support = { ...sup(s), state: "Reaberto", nextActor: "Ação da coordenação", log: [...sup(s).log, { id: "r-antiga", text: "Retomamos", at: at(4), author: COORD, kind: "decision", origin: "coordenacao", reason: "M", changes: ["Situação: Concluído → Reaberto"] }] };
  assert.equal(orientationSituation(old, o), "Aguardando resposta");
  assert.equal(resumedAt(old, o), "", "sem retomada presumida");
  assert.equal(actor(old), "Ação da coordenação", "próximo ator gravado preservado");
  assert.deepEqual(pertinenceLines(old, old.log.at(-1)!), []);
  const st = { ...s, supports: s.supports.map((r) => (r.id === "p1" ? old : r)) };
  const store = new Map([[STORAGE_KEY, JSON.stringify(st)]]);
  const read = new SessionRepository({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }, seed()).read();
  assert.equal(sup(read).log.length, old.log.length, "sessão antiga lida sem perda");
});

test("19 e 20 · resposta vinculada à retomada; nenhuma resposta à solicitação sem efeito", () => {
  const { s, o, c } = closedWithTwo();
  let a = reopen(s, 4, [{ ref: o.id!, result: "mantida" }, { ref: c.id!, result: "sem-efeito" }]);
  assert.throws(() => reply(a, "p1", "Envio", "", at(5), len(a), c.id), (e: Error) => e.message === REPLY_TARGET, "20");
  a = reply(a, "p1", "Apliquei", "Ajudou", at(5), len(a), o.id);
  assert.equal(last(a).inReplyTo, o.id);
  assert.equal(orientationSituation(sup(a), o), "Respondida");
  assert.equal(complementSituation(sup(a), c), "Sem efeito");
  assert.equal(actor(sup(a)), "Ação da coordenação");
  assert.equal(sup(a).state, "Em acompanhamento");
});

test("DB26-01-d · sem efeito definitivo; mantida sem resposta volta a ser avaliada; vale a mais recente", () => {
  const { s, o, c } = closedWithTwo();
  let a = reopen(s, 4, [{ ref: o.id!, result: "mantida" }, { ref: c.id!, result: "sem-efeito" }]);
  a = close(a, 5);
  assert.deepEqual(reopenCandidates(sup(a)).map((l) => l.id), [o.id], "sem efeito não volta");
  a = reopen(a, 6, [{ ref: o.id!, result: "sem-efeito" }]);
  assert.equal(orientationSituation(sup(a), o), "Sem efeito");
  assert.equal(withdrawnAt(sup(a), o), at(6));
  assert.equal(pertinenceLines(sup(a), sup(a).log.find((l) => l.at === at(4) && l.kind === "decision")!).length, 2, "avaliação anterior preservada no histórico");
});

test("concorrência · histórico alterado entre a leitura e a reabertura: recusado", () => {
  const { s, o, c } = closedWithTwo();
  assert.throws(() => decide(s, "p1", inp(s, { action: "Reabrir pedido", text: "x", reason: "y", expectedLogLength: len(s) - 1, pertinence: [{ ref: o.id!, result: "mantida" }, { ref: c.id!, result: "mantida" }] }), at(4), COORD, "coordenacao"));
});

test("39 · orientações e complementos simultâneos depois da retomada (B2.5.1 preservado)", () => {
  const { s, o, c } = closedWithTwo();
  let a = reopen(s, 4, [{ ref: o.id!, result: "mantida" }, { ref: c.id!, result: "mantida" }]);
  assert.equal(pendingRequests(sup(a)).length, 2);
  a = reply(a, "p1", "Trecho", "", at(5), len(a), c.id);
  assert.equal(complementSituation(sup(a), c), "Atendido");
  assert.equal(actor(sup(a)), "Aguardando professor");
  assert.equal(sup(a).state, "Orientação disponível");
});

test("40 e 21 · restritos fora da avaliação; encaminhamento independente", () => {
  let s = decide(base(), "p1", inp(base(), { purpose: "reply", text: "O", justification: "RESTRITO B261" }), at(1), COORD, "coordenacao");
  const o = sup(s).log.find((l) => l.kind === "orientation")!;
  s = close(s, 2);
  s = applyDecision(s, { supportId: "p1", person: "helena-v", decisionKey: "decision:p1", decisionVersion: 1, request: "Providência", responsible: "Coordenação", due: "2026-11-30", at: at(3), author: DIR });
  assert.ok(reopenCandidates(sup(s)).every((l) => !l.internal));
  const a = reopen(s, 4, [{ ref: o.id!, result: "mantida" }]);
  assert.ok(!JSON.stringify(publicLog(sup(a))).includes("RESTRITO B261"));
  assert.ok(!JSON.stringify(last(a).pertinence).includes("RESTRITO"));
  assert.deepEqual(forwardings(a), forwardings(s), "encaminhamento inalterado");
  assert.ok(openForwardingOf(a, "p1"));
});
