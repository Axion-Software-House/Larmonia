/**
 * B2.4 · Respostas vinculadas às orientações (DEC-01, DEC-02, DV-03).
 * Domínio, sem navegador. Numeração dos cenários: autorização B2.4, seção 18.
 *
 * - O retorno vinculado grava o `id` real da orientação (`inReplyTo`) e o
 *   destinatário registrado nela (`replyTo`).
 * - "Respondida" é calculada pelo vínculo; nunca gravada nem inferida.
 * - Uma resposta não encerra outras orientações nem o pedido.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CLOSED_REPLY,
  REPLY_TARGET,
  STALE_LOG,
  actor,
  createSupport,
  decide,
  orientFromDirection,
  orientSingular,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import {
  answeredBy,
  orientationSituation,
  orientationsOf,
  pendingOrientations,
  responseOf,
  returnAfter,
} from "../src/domain/orientation.ts";
import {
  SessionRepository,
  STORAGE_KEY,
} from "../src/infrastructure/session-repository.ts";
import type { LogEntry, PortalState, Support } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const AT = "2026-11-05T12:00:00.000Z";
const AT2 = "2026-11-06T13:00:00.000Z";
const RET = "2026-11-07T15:00:00.000Z";
const RET2 = "2026-11-08T15:00:00.000Z";
const COORD = "Ana Lima · Coordenação";
const DIR = "Priscilla · Direção (demonstração)";
const TEACHER = "Prof(a) Marina Alves";

function base(): PortalState {
  let s = seed();
  s = createSupport(
    s,
    {
      person: "helena-v",
      kind: "Condução da aula",
      context: "Relato de teste",
      strategies: ["Modelo sonoro"],
      priority: "Preciso de orientação",
    },
    "p1",
    "2026-11-01T09:00:00.000Z",
  );
  const old = (id: string, state: string, nextActor: string, log: LogEntry[]) =>
    ({
      id,
      person: "helena-v",
      members: ["helena-v"],
      kind: "Histórico",
      context: "Registro histórico",
      strategies: [],
      priority: "Preciso de orientação",
      state,
      nextActor,
      log,
    }) as Support;
  s.supports = [
    ...s.supports,
    // Orientação histórica sem id, sem finalidade, sem origem.
    old("p-antigo", "Orientação disponível", "Aguardando professor", [
      { text: "Pedido", at: "2026-08-01T10:00:00Z", author: TEACHER, kind: "request" },
      { text: "Orientação antiga", at: "2026-08-02T10:00:00Z", author: "Ana Lima", kind: "orientation" },
    ]),
    // Resposta histórica sem vínculo a uma orientação com finalidade.
    old("p-resp-antiga", "Em acompanhamento", "Ação da coordenação", [
      { text: "Pedido", at: "2026-08-01T10:00:00Z", author: TEACHER, kind: "request" },
      { id: "o-hist", text: "Orientação com finalidade", at: "2026-08-02T10:00:00Z", author: "Ana Lima", kind: "orientation", origin: "coordenacao", expectsReply: true, replyTo: "coordenacao" },
      { text: "Ajudou · retorno antigo", outcome: "Ajudou", at: "2026-08-03T10:00:00Z", author: TEACHER, kind: "teacher-return" },
    ]),
  ];
  return s;
}
const sup = (s: PortalState, id: string) => s.supports.find((r) => r.id === id)!;
const last = (s: PortalState, id: string) => sup(s, id).log.at(-1)!;
const len = (s: PortalState, id: string) => sup(s, id).log.length;
const orient = (s: PortalState, over: Partial<DecisionInput> = {}) =>
  ({
    action: "Orientar o professor",
    internal: false,
    text: "Orientação da Coordenação",
    owner: "Ana Lima",
    priority: "Alta",
    deadline: "2026-11-20",
    expectedLogLength: len(s, "p1"),
    ...over,
  }) as DecisionInput;
/** Duas orientações que requerem resposta: Coordenação (05/11) e Direção (06/11). */
function two() {
  const s0 = base();
  let s = decide(s0, "p1", orient(s0, { purpose: "reply" }), AT, COORD, "coordenacao");
  s = orientFromDirection(s, "p1", { text: "Orientação da Direção", at: AT2, author: DIR, purpose: "reply" }, len(s, "p1"));
  const [dir, coord] = pendingOrientations(sup(s, "p1"));
  return { s, coord, dir };
}
const situations = (s: PortalState) =>
  orientationsOf(sup(s, "p1")).map((l) => orientationSituation(sup(s, "p1"), l));

test("1 · uma orientação pendente: vínculo pelo id real; Respondida; pedido segue para a Coordenação", () => {
  const s0 = base();
  let s = decide(s0, "p1", orient(s0, { purpose: "reply" }), AT, COORD, "coordenacao");
  const o = last(s, "p1");
  assert.equal(pendingOrientations(sup(s, "p1")).length, 1);
  s = reply(s, "p1", "Apliquei", "Ajudou", RET, len(s, "p1"), o.id);
  const r = last(s, "p1");
  assert.equal(r.kind, "teacher-return");
  assert.equal(r.inReplyTo, o.id);
  assert.ok(r.id && r.id !== o.id);
  assert.equal(orientationSituation(sup(s, "p1"), o), "Respondida");
  assert.equal(responseOf(sup(s, "p1"), o)?.at, RET, "data do retorno disponível");
  assert.equal(answeredBy(sup(s, "p1"), r)?.id, o.id);
  assert.equal(sup(s, "p1").state, "Em acompanhamento");
  assert.equal(actor(sup(s, "p1")), "Ação da coordenação");
});

test("2, 3, 6 e 24 · duas orientações de origens diferentes: responder a uma mantém a outra pendente e o pedido com o professor", () => {
  const { s: s0, coord, dir } = two();
  assert.equal(coord.origin, "coordenacao");
  assert.equal(dir.origin, "direcao");
  const s = reply(s0, "p1", "Sobre a da Coordenação", "Ajudou", RET, len(s0, "p1"), coord.id);
  assert.deepEqual(situations(s), ["Respondida", "Aguardando resposta"]);
  assert.deepEqual(pendingOrientations(sup(s, "p1")).map((l) => l.id), [dir.id]);
  assert.equal(sup(s, "p1").state, "Orientação disponível", "situação do pedido mantida");
  assert.equal(actor(sup(s, "p1")), "Aguardando professor", "próximo ator: o professor");
});

test("4, 16, 17 e 18 · resposta à orientação da Direção: origem e autoria preservadas; destinatário Coordenação", () => {
  const { s: s0, dir } = two();
  const s = reply(s0, "p1", "Sobre a da Direção", "Ajudou parcialmente", RET, len(s0, "p1"), dir.id);
  const r = last(s, "p1");
  const o = orientationsOf(sup(s, "p1")).find((l) => l.id === dir.id)!;
  assert.equal(r.inReplyTo, dir.id);
  assert.equal(r.replyTo, "coordenacao", "destinatário registrado pela orientação (DEC-01)");
  assert.equal(r.author, TEACHER, "autoria real do retorno");
  assert.equal(o.origin, "direcao", "origem da orientação inalterada");
  assert.equal(o.author, DIR, "autoria da orientação não passa à Coordenação");
  assert.deepEqual(situations(s), ["Aguardando resposta", "Respondida"]);
});

test("5 e 7 · resposta à última pendente: Ação da coordenação; 25 · o pedido não é encerrado", () => {
  const { s: s0, coord, dir } = two();
  let s = reply(s0, "p1", "Primeira", "Ajudou", RET, len(s0, "p1"), dir.id);
  s = reply(s, "p1", "Segunda", "Ajudou", RET2, len(s, "p1"), coord.id);
  assert.deepEqual(situations(s), ["Respondida", "Respondida"]);
  assert.equal(pendingOrientations(sup(s, "p1")).length, 0);
  assert.equal(sup(s, "p1").state, "Em acompanhamento");
  assert.equal(actor(sup(s, "p1")), "Ação da coordenação");
  assert.notEqual(actor(sup(s, "p1")), "Encerrados", "resposta não conclui o acompanhamento");
  const rets = sup(s, "p1").log.filter((l) => l.kind === "teacher-return");
  assert.deepEqual(rets.map((l) => l.inReplyTo), [dir.id, coord.id], "cada resposta com a sua orientação");
});

test("DEC-02 · a mesma orientação não recebe segunda resposta; id inexistente ou informativa recusados", () => {
  const { s: s0, coord } = two();
  const s = reply(s0, "p1", "Primeira", "Ajudou", RET, len(s0, "p1"), coord.id);
  assert.throws(() => reply(s, "p1", "De novo", "Ajudou", RET2, len(s, "p1"), coord.id), (e: Error) => e.message === REPLY_TARGET);
  assert.throws(() => reply(s, "p1", "x", "Ajudou", RET2, len(s, "p1"), "nao-existe"), (e: Error) => e.message === REPLY_TARGET);
  const info = orientFromDirection(s, "p1", { text: "Para conhecimento", at: RET2, author: DIR, purpose: "info" }, len(s, "p1"));
  assert.throws(() => reply(info, "p1", "x", "Ajudou", RET2, len(info, "p1"), last(info, "p1").id), (e: Error) => e.message === REPLY_TARGET);
  assert.equal(len(info, "p1"), len(s, "p1") + 1, "nada gravado nas recusas");
});

test("8 · orientação informativa: sem obrigação de resposta; pedido com a Coordenação", () => {
  const s0 = base();
  const s = decide(s0, "p1", orient(s0, { purpose: "info" }), AT, COORD, "coordenacao");
  assert.equal(orientationSituation(sup(s, "p1"), last(s, "p1")), "Informativa");
  assert.equal(pendingOrientations(sup(s, "p1")).length, 0);
  assert.equal(actor(sup(s, "p1")), "Ação da coordenação");
});

test("9 e 10 · pedido aberto sem pendência: atualização espontânea sem vínculo, nada inventado", () => {
  const s0 = base();
  let s = decide(s0, "p1", orient(s0, { purpose: "info" }), AT, COORD, "coordenacao");
  s = reply(s, "p1", "Atualização espontânea", "Ajudou", RET, len(s, "p1"));
  const r = last(s, "p1");
  assert.equal(r.kind, "teacher-return");
  assert.equal("inReplyTo" in r, false, "sem inReplyTo inventado");
  assert.equal("replyTo" in r, false);
  assert.equal(orientationSituation(sup(s, "p1"), orientationsOf(sup(s, "p1"))[0]), "Informativa");
  assert.equal(actor(sup(s, "p1")), "Ação da coordenação");
});

test("11 · orientação histórica sem id: sem situação própria, sem vínculo, fluxo anterior", () => {
  const s0 = base();
  const o = last(s0, "p-antigo");
  assert.equal(orientationSituation(sup(s0, "p-antigo"), o), "");
  assert.equal(pendingOrientations(sup(s0, "p-antigo")).length, 0);
  const s = reply(s0, "p-antigo", "Retorno", "Ajudou", RET, len(s0, "p-antigo"));
  assert.equal("inReplyTo" in last(s, "p-antigo"), false);
  assert.equal(responseOf(sup(s, "p-antigo"), o), undefined);
  assert.equal(actor(sup(s, "p-antigo")), "Ação da coordenação", "como antes");
  assert.deepEqual(sup(s, "p-antigo").log.slice(0, 2), sup(s0, "p-antigo").log, "histórico intacto");
});

test("12 · resposta histórica sem vínculo: não é atribuída à orientação", () => {
  const s = base();
  const r = sup(s, "p-resp-antiga");
  const o = r.log[1];
  assert.equal(responseOf(r, o), undefined, "nenhum vínculo presumido pela data");
  assert.notEqual(orientationSituation(r, o), "Respondida");
  assert.equal(answeredBy(r, r.log[2]), undefined);
  assert.ok(returnAfter(r, o), "o fato do retorno ao pedido continua informado");
});

test("13 · pedido encerrado: sem resposta (DI-04); informativa não cria caminho de resposta", () => {
  const { s: s0, coord } = two();
  const closedS = decide(s0, "p1", { ...orient(s0), action: "Encerrar pedido", text: "Encerrado" }, RET, COORD, "coordenacao");
  assert.equal(pendingOrientations(sup(closedS, "p1")).length, 0);
  assert.throws(() => reply(closedS, "p1", "x", "Ajudou", RET2, len(closedS, "p1"), coord.id));
  assert.throws(() => orientFromDirection(closedS, "p1", { text: "x", at: RET2, author: DIR, purpose: "reply" }, len(closedS, "p1")), (e: Error) => e.message === CLOSED_REPLY);
  const info = orientFromDirection(closedS, "p1", { text: "Registro", at: RET2, author: DIR, purpose: "info" }, len(closedS, "p1"));
  assert.equal(pendingOrientations(sup(info, "p1")).length, 0);
  assert.equal(sup(info, "p1").state, "Concluído");
});

test("13b · respondida antes do encerramento continua Respondida", () => {
  const { s: s0, coord } = two();
  let s = reply(s0, "p1", "Primeira", "Ajudou", RET, len(s0, "p1"), coord.id);
  s = decide(s, "p1", { ...orient(s), action: "Encerrar pedido", text: "Encerrado" }, RET2, COORD, "coordenacao");
  assert.deepEqual(situations(s), ["Respondida", ""], "a outra fica sem pendência impossível");
});

test("14 · alteração de professor titular: o vínculo não depende dos participantes", () => {
  const { s: s0, coord } = two();
  const moved: PortalState = {
    ...s0,
    supports: s0.supports.map((r) => (r.id === "p1" ? { ...r, members: ["outro-aluno"] } : r)),
  };
  const s = reply(moved, "p1", "Resposta", "Ajudou", RET, len(moved, "p1"), coord.id);
  assert.equal(last(s, "p1").inReplyTo, coord.id);
  assert.equal(last(s, "p1").author, TEACHER);
});

test("15 · orientação do Núcleo Singular com resposta: vinculada no pedido associado", () => {
  const s0 = seed();
  const { state: s1, supportId } = orientSingular(
    s0,
    "ana-v",
    { focus: "Foco", plan: "Mudanças no acompanhamento: Foco", review: "2026-12-01", owner: "Ana Lima", at: AT, author: COORD, origin: "coordenacao", newId: "sg1", purpose: "reply" },
    0,
  );
  const o = last(s1, supportId);
  assert.equal(o.expectsReply, true);
  const s = reply(s1, supportId, "Apliquei no Singular", "Ajudou", RET, len(s1, supportId), o.id);
  assert.equal(last(s, supportId).inReplyTo, o.id);
  assert.equal(orientationSituation(sup(s, supportId), o), "Respondida");
  assert.equal(o.origin, "coordenacao");
});

test("19 · histórico completo: nada é reescrito; entradas acrescentadas ao fim", () => {
  const { s: s0, dir } = two();
  const before = JSON.stringify(sup(s0, "p1").log);
  const s = reply(s0, "p1", "Resposta", "Ajudou", RET, len(s0, "p1"), dir.id);
  assert.equal(JSON.stringify(sup(s, "p1").log.slice(0, -1)), before);
  assert.equal(s.events.at(-1)?.title, "Retorno à Coordenação");
});

test("20 · conferência de concorrência: histórico desatualizado recusado", () => {
  const { s: s0, coord } = two();
  assert.throws(() => reply(s0, "p1", "x", "Ajudou", RET, len(s0, "p1") - 1, coord.id), (e: Error) => e.message === STALE_LOG);
});

test("21 · sessões anteriores: estado regravado e relido preserva o vínculo", () => {
  const { s: s0, coord } = two();
  const s = reply(s0, "p1", "Resposta", "Ajudou", RET, len(s0, "p1"), coord.id);
  const store = new Map([[STORAGE_KEY, JSON.stringify(s)]]);
  const repo = new SessionRepository(
    { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    seed(),
  );
  const read = repo.read();
  assert.equal(last(read, "p1").inReplyTo, coord.id);
  assert.deepEqual(situations(read), ["Respondida", "Aguardando resposta"]);
});

test("22 · informações restritas: retorno não depende de entradas internas e não as expõe", () => {
  const s0 = base();
  const s1 = decide(s0, "p1", orient(s0, { purpose: "reply", justification: "FUNDAMENTO RESTRITO" }), AT, COORD, "coordenacao");
  const o = sup(s1, "p1").log.find((l) => l.kind === "orientation")!;
  assert.ok(sup(s1, "p1").log.some((l) => l.internal && l.text === "FUNDAMENTO RESTRITO"));
  const s = reply(s1, "p1", "Resposta", "Ajudou", RET, len(s1, "p1"), o.id);
  const r = last(s, "p1");
  assert.equal(r.internal, undefined);
  assert.ok(!JSON.stringify(r).includes("RESTRITO"));
  assert.equal(r.inReplyTo, o.id, "vínculo com a orientação pública, nunca com a entrada restrita");
});
