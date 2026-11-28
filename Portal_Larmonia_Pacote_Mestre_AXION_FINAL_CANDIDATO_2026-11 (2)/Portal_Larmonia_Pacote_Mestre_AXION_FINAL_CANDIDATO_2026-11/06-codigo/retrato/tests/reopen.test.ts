/**
 * B2.5 · Pedidos encerrados, reabertura e continuidade institucional
 * (DI-04 A, B e C; VIS-04). Domínio, sem navegador. Numeração dos cenários:
 * autorização B2.5, seção 14. O fluxo nas telas está em `qa_b2_5.py`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CLOSED_REPLY,
  REOPEN_REASON,
  actor,
  createSupport,
  decide,
  orientFromDirection,
  publicLog,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import {
  actOnForwarding,
  applyDecision,
  forwardingStatus,
  forwardings,
  isOpen,
} from "../src/domain/forwarding.ts";
import {
  orientationSituation,
  pendingOrientations,
} from "../src/domain/orientation.ts";
import {
  SessionRepository,
  STORAGE_KEY,
} from "../src/infrastructure/session-repository.ts";
import type { PortalState } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const COORD = "Ana Lima · Coordenação";
const DIR = "Priscilla · Direção (demonstração)";
const at = (n: number) => `2026-11-1${n}T12:00:00.000Z`;
const sup = (s: PortalState, id = "p1") => s.supports.find((r) => r.id === id)!;
const last = (s: PortalState, id = "p1") => sup(s, id).log.at(-1)!;
const len = (s: PortalState, id = "p1") => sup(s, id).log.length;
const input = (s: PortalState, over: Partial<DecisionInput> = {}) =>
  ({
    action: "Orientar o professor",
    internal: false,
    text: "Registro",
    owner: "Ana Lima",
    priority: "Alta",
    deadline: "2026-11-30",
    expectedLogLength: len(s),
    ...over,
  }) as DecisionInput;
/** Pedido p1 (Helena) aberto, com uma orientação respondida, depois encerrado. */
function closedCase(): PortalState {
  let s = createSupport(
    seed(),
    {
      person: "helena-v",
      kind: "Condução da aula",
      context: "Relato de teste",
      strategies: ["Modelo sonoro"],
      priority: "Preciso de orientação",
    },
    "p1",
    at(0),
  );
  s = decide(s, "p1", input(s, { purpose: "reply" }), at(1), COORD, "coordenacao");
  s = reply(s, "p1", "Apliquei", "Ajudou", at(2), len(s), last(s).id);
  s = decide(s, "p1", input(s, { action: "Encerrar pedido", text: "Concluído" }), at(3), COORD, "coordenacao");
  return s;
}
const reopen = (s: PortalState, reason: string | undefined, author = COORD, origin: "coordenacao" | "direcao" = "coordenacao") =>
  decide(s, "p1", input(s, { action: "Reabrir pedido", text: "Retomamos o acompanhamento.", reason }), at(5), author, origin);
const forward = (s: PortalState, request = "Rever a proposta com o titular.") =>
  applyDecision(s, {
    supportId: "p1",
    person: "helena-v",
    decisionKey: "decision:p1",
    decisionVersion: 1,
    request,
    responsible: "Coordenação",
    due: "2026-11-30",
    at: at(4),
    author: DIR,
  });
const fwAct = (s: PortalState, action: Parameters<typeof actOnForwarding>[2], origin: "direcao" | "coordenacao", text = "", n = 6) => {
  const f = forwardings(s)[0];
  return actOnForwarding(s, f.id, action, {
    at: at(n),
    author: origin === "direcao" ? DIR : COORD,
    origin,
    text,
    expectedEvents: f.events.length,
  });
};

test("1 e 2 · reabertura sem motivo ou só com espaços: recusada, nada gravado", () => {
  const s = closedCase();
  for (const r of ["", "   ", "\n\t "])
    assert.throws(() => reopen(s, r), (e: Error) => e.message === REOPEN_REASON);
  assert.equal(sup(s).state, "Concluído");
});

test("3 a 6 e 8 · reabertura pela Coordenação: motivo, autor e data na entrada da decisão", () => {
  const s0 = closedCase();
  const s = reopen(s0, "  A família relatou nova dificuldade.  ");
  const e = last(s);
  assert.equal(sup(s).state, "Reaberto");
  assert.equal(actor(sup(s)), "Ação da coordenação");
  assert.equal(e.kind, "decision");
  assert.equal(e.reason, "A família relatou nova dificuldade.", "motivo preservado, sem espaços nas pontas");
  assert.equal(e.author, COORD);
  assert.equal(e.at, at(5));
  assert.equal(e.origin, "coordenacao");
  assert.ok(e.id, "entrada nova com identificador");
  assert.ok(publicLog(sup(s)).includes(e), "motivo no histórico compartilhado da decisão, não restrito");
  assert.deepEqual(sup(s).log.slice(0, -1), sup(s0).log, "registros anteriores intactos");
});

test("7 e 9 · reabertura pela Direção em atuação transversal: origem e autoria da Direção", () => {
  const s = reopen(closedCase(), "Decisão da Direção após reunião com a família.", DIR, "direcao");
  assert.equal(last(s).origin, "direcao");
  assert.equal(last(s).author, DIR, "não atribuída à Coordenação");
  assert.equal(last(s).reason, "Decisão da Direção após reunião com a família.");
});

test("10 e 11 · reabrir não cria orientação, resposta pendente nem encaminhamento", () => {
  const s0 = closedCase();
  const s = reopen(s0, "Retomar.");
  assert.equal(sup(s).log.filter((l) => l.kind === "orientation").length, sup(s0).log.filter((l) => l.kind === "orientation").length);
  assert.equal(pendingOrientations(sup(s)).length, 0, "nenhuma resposta pendente retroativa");
  assert.equal(forwardings(s).length, forwardings(s0).length);
  assert.equal(orientationSituation(sup(s), sup(s).log[1]), "Respondida", "B2.4 preservado");
});

test("12 e 13 · pedido encerrado: informativa aceita sem reabrir; requer resposta recusada", () => {
  const s0 = closedCase();
  const s = orientFromDirection(s0, "p1", { text: "Para registro", at: at(4), author: DIR, purpose: "info" }, len(s0));
  assert.equal(sup(s).state, "Concluído");
  assert.throws(() => orientFromDirection(s0, "p1", { text: "x", at: at(4), author: DIR, purpose: "reply" }, len(s0)), (e: Error) => e.message === CLOSED_REPLY);
  assert.throws(() => reply(s, "p1", "x", "Ajudou", at(5), len(s)), "professor não responde a pedido encerrado");
});

test("14, 15 e 25 · encaminhamento em pedido encerrado: Enviado, pedido continua Concluído", () => {
  const s = forward(closedCase());
  const f = forwardings(s)[0];
  assert.equal(f.supportId, "p1");
  assert.equal(forwardingStatus(f), "Enviado");
  assert.equal(sup(s).state, "Concluído");
  assert.equal(sup(s).log.length, len(closedCase()), "o encaminhamento não entra no histórico do pedido");
});

test("15 · encerrar o pedido não muda o encaminhamento aberto", () => {
  let s = createSupport(seed(), { person: "helena-v", kind: "Condução da aula", context: "c", strategies: ["x"], priority: "Preciso de orientação" }, "p1", at(0));
  s = forward(s);
  s = fwAct(s, "recebimento", "coordenacao");
  const before = JSON.stringify(forwardings(s));
  s = decide(s, "p1", input(s, { action: "Encerrar pedido", text: "Encerrado" }), at(7), COORD, "coordenacao");
  assert.equal(sup(s).state, "Concluído");
  assert.equal(JSON.stringify(forwardings(s)), before, "eventos e situação do encaminhamento intactos");
  assert.equal(forwardingStatus(forwardings(s)[0]), "Recebido");
});

test("16 a 19 · ciclo do encaminhamento independente do pedido encerrado", () => {
  let s = forward(closedCase());
  const pedido = JSON.stringify(sup(s));
  assert.throws(() => fwAct(s, "recebimento", "direcao"), "a Direção não confirma o próprio encaminhamento");
  s = fwAct(s, "recebimento", "coordenacao");
  assert.equal(forwardingStatus(forwardings(s)[0]), "Recebido", "17 confirmação explícita");
  s = fwAct(s, "providencia", "coordenacao", "Reunião marcada com o titular.", 7);
  assert.equal(forwardingStatus(forwardings(s)[0]), "Em andamento", "18 providência após confirmação");
  const dev = fwAct(s, "devolucao", "coordenacao", "Depende de decisão da Direção.", 8);
  assert.equal(forwardingStatus(forwardings(dev)[0]), "Devolvido à Direção", "19 devolução");
  s = fwAct(s, "conclusao", "coordenacao", "Feito.", 8);
  assert.equal(forwardingStatus(forwardings(s)[0]), "Concluído");
  assert.equal(isOpen(forwardings(s)[0]), false);
  assert.equal(JSON.stringify(sup(s)), pedido, "16 concluir o encaminhamento não altera o pedido");
  assert.equal(JSON.stringify(sup(dev)), pedido);
});

test("reabrir com encaminhamento aberto não altera o encaminhamento", () => {
  let s = forward(closedCase());
  s = fwAct(s, "recebimento", "coordenacao");
  const before = JSON.stringify(forwardings(s));
  s = reopen(s, "Retomar o acompanhamento pedagógico.");
  assert.equal(sup(s).state, "Reaberto");
  assert.equal(JSON.stringify(forwardings(s)), before);
});

test("21 e 22 · reabertura histórica sem reason: preservada, sem motivo retroativo", () => {
  const s0 = closedCase();
  // B2.5.1 · DB25-02 (adequação autorizada): reabertura nova sem o campo é
  // recusada. A reabertura histórica sem motivo é um registro já gravado.
  assert.throws(() => reopen(s0, undefined), (e: Error) => e.message === REOPEN_REASON);
  const s: PortalState = {
    ...s0,
    supports: s0.supports.map((r) =>
      r.id === "p1"
        ? { ...r, state: "Reaberto", nextActor: "Ação da coordenação", log: [...r.log, { text: "Reaberto (registro antigo).", at: at(5), author: COORD, kind: "decision", changes: ["Situação: Concluído → Reaberto"] }] }
        : r,
    ),
  };
  assert.equal(sup(s).state, "Reaberto");
  assert.equal("reason" in last(s), false);
  const store = new Map([[STORAGE_KEY, JSON.stringify(s)]]);
  const read = new SessionRepository({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }, seed()).read();
  assert.equal("reason" in last(read), false, "leitura da sessão não cria motivo");
  const r2 = reopen(closedCase(), "Motivo novo");
  const store2 = new Map([[STORAGE_KEY, JSON.stringify(r2)]]);
  const read2 = new SessionRepository({ getItem: (k) => store2.get(k) ?? null, setItem: (k, v) => void store2.set(k, v) }, seed()).read();
  assert.equal(last(read2).reason, "Motivo novo", "motivo preservado na sessão");
});

test("23 · restritos: justificativa da reabertura continua restrita; o motivo não vai para ela", () => {
  const s0 = closedCase();
  const s = decide(s0, "p1", input(s0, { action: "Reabrir pedido", text: "Retomamos.", reason: "Motivo identificável", justification: "JUSTIFICATIVA RESTRITA" }), at(5), COORD, "coordenacao");
  const restricted = sup(s).log.filter((l) => l.internal);
  assert.equal(restricted.at(-1)?.text, "JUSTIFICATIVA RESTRITA");
  assert.ok(!publicLog(sup(s)).some((l) => l.text.includes("JUSTIFICATIVA RESTRITA")));
  assert.equal(publicLog(sup(s)).at(-1)?.reason, "Motivo identificável");
  assert.equal(restricted.at(-1)?.reason, undefined);
});

test("estados independentes · resposta não conclui; informativa não reabre; motivo só na reabertura", () => {
  // Resposta vinculada (B2.4) não conclui: o encerramento é uma decisão própria.
  const decisions = sup(closedCase()).log.filter((l) => l.kind === "decision");
  assert.equal(decisions.length, 1, "o único encerramento é a decisão registrada");
  const enc = decide(closedCase(), "p1", input(closedCase(), { action: "Reabrir pedido", text: "x", reason: "y" }), at(5), COORD, "coordenacao");
  const orient = decide(enc, "p1", input(enc, { purpose: "info", reason: "não deve gravar" }), at(6), COORD, "coordenacao");
  assert.equal("reason" in last(orient), false, "motivo só na decisão de reabertura");
  assert.equal(sup(orient).state, "Reaberto", "informativa mantém a situação");
});
