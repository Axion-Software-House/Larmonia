/**
 * B2.3 · Finalidade, destinatário e situação das orientações (VIS-03,
 * DV-01 a DV-08, DEC-01 a DEC-03, DI-04). Domínio, sem navegador.
 *
 * Distinção registrada (autorização B2.3, seção 15):
 * - orientação que requer resposta: `expectsReply: true`, `replyTo`;
 * - retorno genérico ao pedido: `teacher-return` sem vínculo (como hoje);
 * - resposta efetivamente vinculada: `inReplyTo` (B2.4, inexistente aqui).
 * Por isso nenhuma orientação aparece como "Respondida" nesta etapa.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CLOSED_REPLY,
  STALE_LOG,
  createSupport,
  decide,
  orientFromDirection,
  orientReading,
  orientSingular,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import {
  orientationSituation,
  orientationTitle,
  orientationsOf,
  pendingOrientations,
  purposeLabel,
  replyTarget,
  returnAfter,
} from "../src/domain/orientation.ts";
import { guidanceLabel } from "../src/domain/guidance.ts";
import {
  SessionRepository,
  STORAGE_KEY,
  decode,
} from "../src/infrastructure/session-repository.ts";
import type { LogEntry, PortalState, Support } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const AT = "2026-11-12T12:00:00.000Z";
const AT2 = "2026-11-12T13:00:00.000Z";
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
    "2026-11-10T09:00:00.000Z",
  );
  const old = (id: string, state: string, log: LogEntry[]) =>
    ({
      id,
      person: "helena-v",
      members: ["helena-v"],
      kind: "Histórico",
      context: "Registro histórico",
      strategies: [],
      priority: "Preciso de orientação",
      state,
      nextActor: "Ação da coordenação",
      log,
    }) as Support;
  s.supports = [
    ...s.supports,
    old("p-fechado", "Concluído", [
      { text: "Pedido", at: "2026-08-01T10:00:00Z", author: TEACHER, kind: "request" },
    ]),
    // Registros históricos: sem finalidade, sem origem, sem autoria, sem id.
    old("p-antigo", "Orientação disponível", [
      { text: "Pedido", at: "2026-08-01T10:00:00Z", author: TEACHER, kind: "request" },
      { text: "Orientação antiga", at: "2026-08-02T10:00:00Z", author: "", kind: "orientation" },
    ]),
    old("p-leitura", "Em acompanhamento", [
      { text: "Pedido", at: "2026-08-01T10:00:00Z", author: TEACHER, kind: "request" },
    ]),
  ];
  s.supports.find((r) => r.id === "p-leitura")!.kind = "Leitura pedagógica";
  s.supports.find((r) => r.id === "p-leitura")!.person = "leo-t";
  return s;
}
const sup = (s: PortalState, id: string) =>
  s.supports.find((r) => r.id === id)!;
const last = (s: PortalState, id: string) => sup(s, id).log.at(-1)!;
const orient = (s: PortalState, over: Partial<DecisionInput> = {}) =>
  ({
    action: "Orientar o professor",
    internal: false,
    text: "Orientação",
    owner: "Ana Lima",
    priority: "Alta",
    deadline: "2026-11-20",
    expectedLogLength: sup(s, "p1").log.length,
    ...over,
  }) as DecisionInput;

test("1 · Coordenação: orientação que requer resposta", () => {
  const s0 = base();
  const s = decide(s0, "p1", orient(s0, { purpose: "reply" }), AT, COORD, "coordenacao");
  const l = last(s, "p1");
  assert.equal(l.kind, "orientation");
  assert.equal(l.expectsReply, true);
  assert.equal(l.replyTo, "coordenacao");
  assert.equal(l.origin, "coordenacao");
  assert.equal(typeof l.id, "string");
  assert.equal(sup(s, "p1").state, "Orientação disponível");
  assert.equal(sup(s, "p1").nextActor, "Aguardando professor");
  assert.equal(orientationSituation(sup(s, "p1"), l), "Aguardando resposta");
  assert.equal(purposeLabel(l), "Requer resposta");
  assert.equal(replyTarget(l), "Coordenação");
});

test("2 · Direção (D-02): requer resposta; origem Direção, resposta à Coordenação (DEC-01, DV-08)", () => {
  const s0 = base();
  const s = orientFromDirection(
    s0,
    "p1",
    { text: "Orientação da Direção", at: AT, author: DIR, purpose: "reply" },
    sup(s0, "p1").log.length,
  );
  const l = last(s, "p1");
  assert.equal(l.origin, "direcao");
  assert.equal(l.replyTo, "coordenacao", "destinatário explícito, não inferido da origem");
  assert.equal(l.expectsReply, true);
  assert.equal(sup(s, "p1").state, "Orientação disponível");
  assert.equal(sup(s, "p1").nextActor, "Aguardando professor");
  assert.equal(orientationTitle(l), "Orientação da Direção");
  // Nenhuma fila de respostas da Direção: o destinatário é a Coordenação.
  assert.notEqual(l.replyTo, "direcao");
});

test("3 · informativa: situação e próximo ator do pedido inalterados, sem pendência", () => {
  const s0 = base();
  const before = sup(s0, "p1");
  const viaC03 = decide(s0, "p1", orient(s0, { purpose: "info" }), AT, COORD, "coordenacao");
  assert.equal(sup(viaC03, "p1").state, before.state);
  assert.equal(sup(viaC03, "p1").nextActor, before.nextActor);
  assert.equal(last(viaC03, "p1").expectsReply, false);
  assert.equal(last(viaC03, "p1").replyTo, undefined);
  assert.equal(pendingOrientations(sup(viaC03, "p1")).length, 0);
  assert.equal(orientationSituation(sup(viaC03, "p1"), last(viaC03, "p1")), "Informativa");
  // Os efeitos próprios da tela (responsável, prazo) continuam.
  assert.equal(sup(viaC03, "p1").responsible, "Ana Lima");
  const viaD02 = orientFromDirection(
    s0,
    "p1",
    { text: "Informativa", at: AT, author: DIR, purpose: "info" },
    before.log.length,
  );
  assert.equal(sup(viaD02, "p1").state, before.state);
  assert.equal(sup(viaD02, "p1").nextActor, before.nextActor);
  // C-08 com pedido existente e com pedido novo.
  const c08 = orientReading(
    s0,
    "leo-t",
    { text: "Leitura", deadline: "2026-11-30", at: AT, author: COORD, origin: "coordenacao", newId: "n1", purpose: "info" },
    sup(s0, "p-leitura").log.length,
  );
  assert.equal(sup(c08, "p-leitura").state, "Em acompanhamento");
  assert.equal(sup(c08, "p-leitura").nextActor, "Ação da coordenação");
  const c08new = orientReading(
    s0,
    "caio-g",
    { text: "Leitura", deadline: "2026-11-30", at: AT, author: COORD, origin: "coordenacao", newId: "n2", purpose: "info" },
    0,
  );
  assert.equal(sup(c08new, "n2").state, "Em acompanhamento");
  assert.equal(sup(c08new, "n2").nextActor, "Ação da coordenação", "pedido novo informativo não fica com o professor");
});

test("4 · duas orientações pendentes: individualizadas; retorno genérico não as responde", () => {
  const s0 = base();
  let s = decide(s0, "p1", orient(s0, { purpose: "reply", text: "Da Coordenação" }), AT, COORD, "coordenacao");
  s = orientFromDirection(s, "p1", { text: "Da Direção", at: AT2, author: DIR, purpose: "reply" }, sup(s, "p1").log.length);
  const p = pendingOrientations(sup(s, "p1"));
  assert.deepEqual(p.map((l) => l.text), ["Da Direção", "Da Coordenação"], "mais recente primeiro");
  assert.notEqual(p[0].id, p[1].id);
  // Retorno genérico (comportamento atual, sem vínculo): nenhuma vira "Respondida".
  s = reply(s, "p1", "Apliquei", "Ajudou", "2026-11-12T15:00:00.000Z", sup(s, "p1").log.length);
  for (const l of orientationsOf(sup(s, "p1")))
    assert.equal(orientationSituation(sup(s, "p1"), l), "Aguardando resposta");
  assert.ok(returnAfter(sup(s, "p1"), p[0]), "o fato do retorno é informado, sem vínculo presumido");
  assert.equal(
    sup(s, "p1").log.some((l) => "inReplyTo" in l),
    false,
    "inReplyTo pertence ao B2.4",
  );
});

test("5 e 6 · registros históricos sem finalidade, origem, autoria ou id: nada é presumido", () => {
  const s = base();
  const l = last(s, "p-antigo");
  assert.equal(purposeLabel(l), "");
  assert.equal(orientationSituation(sup(s, "p-antigo"), l), "");
  assert.equal(pendingOrientations(sup(s, "p-antigo")).length, 0);
  assert.equal(orientationTitle(l), "Orientação", "sem origem: rótulo neutro");
  assert.equal(replyTarget(l), "");
  assert.equal(l.author, "", "sem autoria presumida");
  assert.equal(l.id, undefined, "sem migração");
  // Chamadas sem finalidade (anteriores ao B2.3) não gravam finalidade.
  const legacy = orientFromDirection(s, "p1", { text: "x", at: AT, author: DIR }, sup(s, "p1").log.length);
  assert.equal("expectsReply" in last(legacy, "p1"), false);
  assert.equal("replyTo" in last(legacy, "p1"), false);
  assert.equal(sup(legacy, "p1").state, sup(s, "p1").state);
});

test("7 · pedido encerrado: requer resposta recusada (DI-04); informativa aceita sem reabrir", () => {
  const s0 = base();
  assert.throws(
    () => orientFromDirection(s0, "p-fechado", { text: "x", at: AT, author: DIR, purpose: "reply" }, 1),
    (e: Error) => e.message === CLOSED_REPLY,
  );
  assert.equal(sup(s0, "p-fechado").log.length, 1, "nada gravado");
  const s = orientFromDirection(s0, "p-fechado", { text: "Para registro", at: AT, author: DIR, purpose: "info" }, 1);
  assert.equal(sup(s, "p-fechado").state, "Concluído", "pedido continua encerrado");
  assert.equal(sup(s, "p-fechado").nextActor, sup(s0, "p-fechado").nextActor);
  assert.equal(orientationSituation(sup(s, "p-fechado"), last(s, "p-fechado")), "Informativa");
  assert.equal(pendingOrientations(sup(s, "p-fechado")).length, 0, "sem pendência impossível");
  assert.ok(CLOSED_REPLY.includes("reabra o pedido") && CLOSED_REPLY.includes("encaminhamento"));
});

test("8 · Direção atuando na C-03: origem Direção, destinatário Coordenação", () => {
  const s0 = base();
  const s = decide(s0, "p1", orient(s0, { purpose: "reply" }), AT, DIR, "direcao");
  assert.equal(last(s, "p1").origin, "direcao");
  assert.equal(last(s, "p1").author, DIR);
  assert.equal(last(s, "p1").replyTo, "coordenacao");
});

test("9 · Direção atuando na C-08: finalidade e regra comum", () => {
  const s0 = base();
  const s = orientReading(
    s0,
    "leo-t",
    { text: "Leitura", deadline: "2026-11-30", at: AT, author: DIR, origin: "direcao", newId: "x", purpose: "reply" },
    sup(s0, "p-leitura").log.length,
  );
  const r = sup(s, "p-leitura");
  assert.equal(r.state, "Orientação disponível");
  assert.equal(r.nextActor, "Aguardando professor");
  assert.equal(r.responsible, "Coordenação Pedagógica", "efeito próprio da tela preservado");
  assert.equal(r.log.at(-1)!.origin, "direcao");
  assert.equal(r.log.at(-1)!.replyTo, "coordenacao");
});

test("10 · Direção atuando na C-11: informativa mantém o pedido com a Coordenação; requer resposta o leva ao professor", () => {
  const s0 = base();
  const info = orientSingular(
    s0,
    "ana-v",
    { focus: "Foco", plan: "Estratégia", review: "2026-11-30", owner: "Coordenação", at: AT, author: DIR, origin: "direcao", newId: "sg", purpose: "info" },
    0,
  );
  const r = sup(info.state, "sg");
  assert.equal(r.nextActor, "Ação da coordenação");
  assert.equal(r.log.at(-1)!.expectsReply, false);
  assert.equal(r.log.at(-1)!.origin, "direcao");
  const req = orientSingular(
    info.state,
    "ana-v",
    { supportId: "sg", focus: "Foco", plan: "Estratégia 2", review: "2026-11-30", owner: "Coordenação", at: AT2, author: DIR, origin: "direcao", newId: "zz", purpose: "reply" },
    r.log.length,
  );
  assert.equal(sup(req.state, "sg").state, "Orientação disponível");
  assert.equal(sup(req.state, "sg").nextActor, "Aguardando professor");
  assert.equal(req.supportId, "sg");
});

test("11 · C-06: rótulo pela origem registrada; antigas neutras", () => {
  assert.equal(guidanceLabel({ origin: "coordenacao" }), "Orientação da Coordenação");
  assert.equal(guidanceLabel({ origin: "direcao" }), "Orientação da Direção");
  assert.equal(guidanceLabel({}), "Orientação pedagógica");
  assert.equal(guidanceLabel({ author: "Priscilla · Direção (demonstração)" }), "Orientação pedagógica", "não infere pelo nome");
});

test("12 · troca definitiva: destinatário e situação não dependem do titular (visibilidade verificada no navegador)", () => {
  const s0 = base();
  let s = decide(s0, "p1", orient(s0, { purpose: "reply" }), AT, COORD, "coordenacao");
  const entry = last(s, "p1");
  s = {
    ...s,
    coordination: {
      ...(s.coordination as Record<string, unknown>),
      transitions: [
        ...(((s.coordination as Record<string, unknown>).transitions as unknown[]) || []),
        { id: "t-b23", pid: "helena-v", type: "Troca definitiva", teacher: "Prof. Rafael Mendonça", previous: TEACHER, start: "2026-09-01", at: AT },
      ],
    },
  };
  assert.deepEqual(last(s, "p1"), entry, "a troca não altera a orientação");
  assert.equal(last(s, "p1").replyTo, "coordenacao");
  assert.equal(JSON.stringify(entry).includes(TEACHER), false, "sem professor gravado como destinatário");
  assert.equal(orientationSituation(sup(s, "p1"), last(s, "p1")), "Aguardando resposta");
});

test("14 · encerramento pela Direção: pendências deixam de aguardar; histórico preservado", () => {
  const s0 = base();
  let s = decide(s0, "p1", orient(s0, { purpose: "reply" }), AT, COORD, "coordenacao");
  const before = sup(s, "p1").log;
  s = decide(
    s,
    "p1",
    { action: "Encerrar pedido", internal: false, text: "Encerrado pela Direção", owner: "Direção", priority: "Regular", deadline: "", expectedLogLength: before.length },
    AT2,
    DIR,
    "direcao",
  );
  assert.equal(sup(s, "p1").state, "Concluído");
  assert.equal(pendingOrientations(sup(s, "p1")).length, 0, "nunca 'Aguardando sua resposta' em pedido encerrado");
  assert.equal(last(s, "p1").origin, "direcao");
  assert.deepEqual(sup(s, "p1").log.slice(0, before.length), before);
});

test("16 e 17 · histórico, titularidade e planejamento privado preservados", () => {
  const s0 = base();
  let s = decide(s0, "p1", orient(s0, { purpose: "reply" }), AT, COORD, "coordenacao");
  s = orientFromDirection(s, "p1", { text: "D", at: AT2, author: DIR, purpose: "info" }, sup(s, "p1").log.length);
  assert.deepEqual(sup(s, "p1").log.slice(0, sup(s0, "p1").log.length), sup(s0, "p1").log);
  for (const id of ["p-antigo", "p-fechado", "p-leitura"])
    assert.deepEqual(sup(s, id), sup(s0, id));
  assert.deepEqual(s.professor, s0.professor, "planejamento privado e área do professor intactos");
  assert.deepEqual(s.coordination, s0.coordination, "titularidade intacta");
  assert.deepEqual(s.institutional, s0.institutional);
});

test("18 · C-11: só o plano compartilhável vai para a orientação", () => {
  const s0 = base();
  const out = orientSingular(
    s0,
    "ana-v",
    { focus: "Foco compartilhado", plan: "Estratégias compartilhadas", review: "2026-11-30", owner: "Coordenação", at: AT, author: COORD, origin: "coordenacao", newId: "sg", purpose: "reply" },
    0,
  );
  const l = last(out.state, "sg");
  assert.equal(l.text, "Estratégias compartilhadas");
  assert.deepEqual(
    Object.keys(l).sort(),
    ["at", "author", "expectsReply", "id", "kind", "origin", "replyTo", "responsible", "text"],
    "nenhum campo restrito do Singular na orientação",
  );
});

test("19 · conferência de concorrência preservada com finalidade", () => {
  const s0 = base();
  assert.throws(
    () => decide(s0, "p1", orient(s0, { purpose: "reply", expectedLogLength: 0 }), AT, COORD, "coordenacao"),
    /O pedido mudou/,
  );
  assert.throws(
    () => orientFromDirection(s0, "p1", { text: "x", at: AT, author: DIR, purpose: "info" }, 99),
    (e: Error) => e.message === STALE_LOG,
  );
  assert.throws(
    () =>
      orientReading(
        s0,
        "leo-t",
        { text: "x", deadline: "2026-11-30", at: AT, author: COORD, origin: "coordenacao", newId: "n", purpose: "reply" },
        0,
      ),
    (e: Error) => e.message === STALE_LOG,
  );
});

test("20 · compatibilidade com sessões anteriores e com as novas entradas", () => {
  const old = base();
  const raw = JSON.stringify(old);
  assert.deepEqual(decode(raw, seed()), JSON.parse(raw));
  const s = decide(old, "p1", orient(old, { purpose: "reply" }), AT, COORD, "coordenacao");
  const store = new Map([[STORAGE_KEY, JSON.stringify(s)]]);
  const repo = new SessionRepository(
    { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    seed(),
  );
  const read = repo.read();
  assert.equal(last(read, "p1").expectsReply, true);
  assert.equal(last(read, "p1").replyTo, "coordenacao");
  // Valor inesperado não vira finalidade presumida.
  const odd = { ...last(read, "p1"), expectsReply: "sim" as unknown as boolean };
  assert.equal(purposeLabel(odd), "");
  assert.equal(orientationSituation(sup(read, "p1"), odd), "");
});
