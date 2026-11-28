/**
 * B2.5.1 · DB25-01 · pedidos de complemento com devolutiva própria (mecanismo
 * de vínculo do B2.4). Domínio, sem navegador. Numeração: autorização B2.5.1,
 * seção 14 (DB25-01, cenários 1 a 18).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  REPLY_TARGET,
  STALE_LOG,
  actor,
  createSupport,
  decide,
  orientFromDirection,
  publicLog,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import {
  answeredBy,
  complementSituation,
  orientationSituation,
  pendingOrientations,
  pendingRequests,
} from "../src/domain/orientation.ts";
import {
  SessionRepository,
  STORAGE_KEY,
} from "../src/infrastructure/session-repository.ts";
import type { LogEntry, PortalState, Support } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const COORD = "Ana Lima · Coordenação";
const DIR = "Priscilla · Direção (demonstração)";
const TEACHER = "Prof(a) Marina Alves";
const at = (n: number) => `2026-11-1${n}T12:00:00.000Z`;
const sup = (s: PortalState, id = "p1") => s.supports.find((r) => r.id === id)!;
const last = (s: PortalState, id = "p1") => sup(s, id).log.at(-1)!;
const len = (s: PortalState, id = "p1") => sup(s, id).log.length;
const input = (s: PortalState, over: Partial<DecisionInput> = {}) =>
  ({
    action: "Orientar o professor",
    internal: false,
    text: "Orientação",
    owner: "Ana Lima",
    priority: "Alta",
    deadline: "2026-11-30",
    expectedLogLength: len(s),
    ...over,
  }) as DecisionInput;
function base(): PortalState {
  return createSupport(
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
}
const orient = (s: PortalState, n = 1, author = COORD, origin: "coordenacao" | "direcao" = "coordenacao") =>
  decide(s, "p1", input(s, { purpose: "reply", text: "Orientação " + n }), at(n), author, origin);
const complement = (s: PortalState, n = 2, author = COORD, origin: "coordenacao" | "direcao" = "coordenacao", justification = "") =>
  decide(s, "p1", input(s, { action: "Solicitar complemento", text: "Envie o trecho gravado " + n, requestReply: true, justification }), at(n), author, origin);
const findComplement = (s: PortalState) =>
  sup(s).log.filter((l) => l.kind === "decision" && l.decision === "Solicitar complemento").at(-1)!;

test("registro · solicitação nova: tipo próprio (decisão), id, finalidade e destinatário", () => {
  const s = complement(base());
  const c = last(s);
  assert.equal(c.kind, "decision", "não vira orientação");
  assert.equal(c.decision, "Solicitar complemento");
  assert.equal(c.expectsReply, true);
  assert.equal(c.replyTo, "coordenacao");
  assert.ok(c.id);
  assert.equal(sup(s).state, "Precisa de complemento");
  assert.equal(actor(sup(s)), "Aguardando professor");
  assert.equal(complementSituation(sup(s), c), "Pendente");
  assert.equal(pendingOrientations(sup(s)).length, 0, "não é contado como orientação");
});

test("1, 6 e 9 · complemento sem orientação: envio vinculado, sem 'como ajudou', Atendido; Coordenação", () => {
  let s = complement(base());
  const c = last(s);
  s = reply(s, "p1", "Trecho enviado", "", at(3), len(s), c.id);
  const r = last(s);
  assert.equal(r.kind, "teacher-return");
  assert.equal(r.inReplyTo, c.id);
  assert.equal(r.replyTo, "coordenacao");
  assert.equal(r.outcome, "");
  assert.ok(r.text.startsWith("Complemento · "), "identificado como complemento");
  assert.equal(complementSituation(sup(s), c), "Atendido");
  assert.equal(answeredBy(sup(s), r)?.id, c.id);
  assert.equal(sup(s).state, "Em acompanhamento");
  assert.equal(actor(sup(s)), "Ação da coordenação");
});

test("2, 4, 7 e 8 · com orientação pendente: complemento atendido sem responder à orientação", () => {
  let s = orient(base(), 1);
  const o = last(s);
  s = complement(s, 2);
  const c = findComplement(s);
  assert.deepEqual(pendingRequests(sup(s)).map((l) => l.id), [c.id, o.id]);
  s = reply(s, "p1", "Trecho enviado", "Ajudou", at(3), len(s), c.id);
  assert.equal(complementSituation(sup(s), c), "Atendido");
  assert.equal(orientationSituation(sup(s), o), "Aguardando resposta", "orientação não marcada como respondida");
  assert.equal(last(s).outcome, "", "o envio do complemento não registra 'como a orientação ajudou'");
  assert.equal(actor(sup(s)), "Aguardando professor", "8 próximo passo com o professor");
  assert.equal(sup(s).state, "Orientação disponível");
});

test("5 · resposta à orientação sem atender ao complemento", () => {
  let s = orient(base(), 1);
  const o = last(s);
  s = complement(s, 2);
  const c = findComplement(s);
  assert.throws(() => reply(s, "p1", "x", "", at(3), len(s), o.id), "a orientação continua pedindo 'como ajudou'");
  s = reply(s, "p1", "Apliquei", "Ajudou", at(3), len(s), o.id);
  assert.equal(orientationSituation(sup(s), o), "Respondida");
  assert.equal(complementSituation(sup(s), c), "Pendente", "complemento não atendido pela resposta");
  assert.equal(sup(s).state, "Precisa de complemento");
  assert.equal(actor(sup(s)), "Aguardando professor");
});

test("3 e 9 · duas orientações e um complemento: cada envio só à sua solicitação; última leva à Coordenação", () => {
  let s = orient(base(), 1);
  s = orient(s, 2, DIR, "direcao");
  s = complement(s, 3);
  const [c, d, o] = pendingRequests(sup(s));
  assert.equal(pendingRequests(sup(s)).length, 3);
  s = reply(s, "p1", "Complemento", "", at(4), len(s), c.id);
  assert.equal(pendingRequests(sup(s)).length, 2);
  s = reply(s, "p1", "Sobre a da Direção", "Ajudou", at(5), len(s), d.id);
  assert.equal(actor(sup(s)), "Aguardando professor");
  s = reply(s, "p1", "Sobre a da Coordenação", "Ajudou", at(6), len(s), o.id);
  assert.equal(pendingRequests(sup(s)).length, 0);
  assert.equal(sup(s).state, "Em acompanhamento");
  assert.equal(actor(sup(s)), "Ação da coordenação");
  assert.notEqual(sup(s).state, "Concluído", "nenhum encerramento automático");
});

test("15 e 16 · solicitação correta, sem duplicação; id inexistente recusado", () => {
  let s = complement(base());
  const c = last(s);
  s = reply(s, "p1", "Enviado", "", at(3), len(s), c.id);
  assert.throws(() => reply(s, "p1", "De novo", "", at(4), len(s), c.id), (e: Error) => e.message === REPLY_TARGET);
  assert.throws(() => reply(s, "p1", "x", "", at(4), len(s), "nao-existe"), (e: Error) => e.message === REPLY_TARGET);
  assert.equal(sup(s).log.filter((l) => l.inReplyTo === c.id).length, 1);
});

test("10 · pedido encerrado: sem envio e sem pendência", () => {
  let s = complement(base());
  const c = last(s);
  s = decide(s, "p1", input(s, { action: "Encerrar pedido", text: "Encerrado" }), at(3), COORD, "coordenacao");
  assert.equal(complementSituation(sup(s), c), "");
  assert.equal(pendingRequests(sup(s)).length, 0);
  assert.throws(() => reply(s, "p1", "x", "", at(4), len(s), c.id));
});

test("11 e 17 · registros históricos sem finalidade: fluxo anterior, sem vínculo; sessão relida", () => {
  // Chamada anterior (sem requestReply): efeito anterior, sem finalidade.
  let s = decide(base(), "p1", input(base(), { action: "Solicitar complemento", text: "Antigo" }), at(2), COORD, "coordenacao");
  const old = last(s);
  assert.equal("expectsReply" in old, false);
  assert.equal(complementSituation(sup(s), old), "");
  assert.equal(pendingRequests(sup(s)).length, 0);
  s = reply(s, "p1", "Complemento antigo", "", at(3), len(s));
  assert.equal("inReplyTo" in last(s), false, "nenhum vínculo inferido");
  assert.equal(actor(sup(s)), "Ação da coordenação");
  let n = complement(base());
  const c = last(n);
  n = reply(n, "p1", "Enviado", "", at(3), len(n), c.id);
  const store = new Map([[STORAGE_KEY, JSON.stringify(n)]]);
  const read = new SessionRepository({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }, seed()).read();
  assert.equal(complementSituation(sup(read), c), "Atendido");
});

test("12 · professor titular alterado: o vínculo não depende dos participantes", () => {
  let s = complement(base());
  const c = last(s);
  s = { ...s, supports: s.supports.map((r) => (r.id === "p1" ? ({ ...r, members: ["outro"] } as Support) : r)) };
  s = reply(s, "p1", "Enviado", "", at(3), len(s), c.id);
  assert.equal(last(s).inReplyTo, c.id);
});

test("13 e 14 · autoria e origem preservadas (Direção atuando na C-03)", () => {
  let s = complement(base(), 2, DIR, "direcao");
  const c = last(s);
  assert.equal(c.author, DIR);
  assert.equal(c.origin, "direcao");
  s = reply(s, "p1", "Enviado", "", at(3), len(s), c.id);
  assert.equal(last(s).author, TEACHER);
  assert.equal(findComplement(s).author, DIR, "autoria da solicitação inalterada");
  assert.equal(last(s).replyTo, "coordenacao", "destinatário pela solicitação, não pela origem");
});

test("18 · restritos: justificativa do pedido de complemento fica restrita; envio não a expõe", () => {
  let s = complement(base(), 2, COORD, "coordenacao", "JUSTIFICATIVA RESTRITA DO COMPLEMENTO");
  const c = findComplement(s);
  assert.ok(sup(s).log.some((l: LogEntry) => l.internal && l.text === "JUSTIFICATIVA RESTRITA DO COMPLEMENTO"));
  assert.ok(!JSON.stringify(publicLog(sup(s))).includes("JUSTIFICATIVA RESTRITA"));
  s = reply(s, "p1", "Enviado", "", at(3), len(s), c.id);
  assert.equal(last(s).inReplyTo, c.id, "vínculo com a solicitação pública, nunca com a entrada restrita");
});

test("concorrência e B2.4 · histórico alterado recusado; informativa não cria pendência", () => {
  const s = complement(base());
  assert.throws(() => reply(s, "p1", "x", "", at(3), len(s) - 1, last(s).id), (e: Error) => e.message === STALE_LOG);
  const i = orientFromDirection(s, "p1", { text: "Para conhecimento", at: at(3), author: DIR, purpose: "info" }, len(s));
  assert.equal(pendingRequests(sup(i)).length, 1, "só o complemento");
});
