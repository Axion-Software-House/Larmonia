/**
 * B2.2 · Encaminhamento institucional Direção → Coordenação (DI-02; DEC-03).
 * Casos obrigatórios 1 a 18 da autorização, no domínio. O fluxo nas telas
 * (D-02, C-01, C-02, C-03, D-01, D-04) é verificado em `qa_b2_2.py`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  actOnForwarding,
  allowedActions,
  applyDecision,
  forwardingCurrent,
  forwardingStatus,
  forwardings,
  isOpen,
  openForwardingOf,
  pendingWithCoordination,
  STALE_FORWARDING,
  validForwardings,
  type DecisionData,
} from "../src/domain/forwarding.ts";
import {
  createSupport,
  decide,
  markCoordSeen,
  orientFromDirection,
  publicLog,
} from "../src/domain/support.ts";
import {
  SessionRepository,
  STORAGE_KEY,
  decode,
} from "../src/infrastructure/session-repository.ts";
import type { PortalState } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const DIR = "Priscilla · Direção (demonstração)";
const COORD = "Coordenação";
const FUND = "FUNDAMENTACAO RESTRITA DA DIRECAO";
const at = (n: number) => `2026-09-14T1${n}:00:00.000Z`;
function base(): PortalState {
  return createSupport(
    seed(),
    {
      person: "caio-g",
      kind: "Condução da aula",
      context: "Relato",
      strategies: ["x"],
      priority: "É urgente",
    },
    "p2",
    at(0),
  );
}
const decision = (over: Partial<DecisionData> = {}): DecisionData => ({
  supportId: "apoio-demo-1",
  person: "helena-v",
  decisionKey: "decision:apoio-demo-1",
  decisionVersion: 1,
  request: "Revisar a proposta com o titular e registrar o resultado.",
  responsible: "Coordenação",
  due: "2026-09-30",
  at: at(1),
  author: DIR,
  ...over,
});
const act = (
  s: PortalState,
  action: Parameters<typeof actOnForwarding>[2],
  origin: "direcao" | "coordenacao",
  text = "",
  n = 2,
) => {
  const f = forwardings(s)[0];
  return actOnForwarding(s, f.id, action, {
    at: at(n),
    author: origin === "direcao" ? DIR : COORD,
    origin,
    text,
    expectedEvents: f.events.length,
  });
};
const status = (s: PortalState, i = 0) => forwardingStatus(forwardings(s)[i]);

test("1 · decisão sem providência não cria encaminhamento", () => {
  const s = base();
  assert.equal(applyDecision(s, decision({ request: "  " })), s);
  assert.equal(
    forwardings(applyDecision(s, decision({ request: "" }))).length,
    0,
  );
});

test("2, 3 · decisão com providência cria encaminhamento Enviado, vinculado à versão", () => {
  const s = applyDecision(base(), decision());
  const f = forwardings(s)[0];
  assert.equal(forwardings(s).length, 1);
  assert.equal(status(s), "Enviado");
  assert.equal(f.supportId, "apoio-demo-1");
  assert.equal(f.decisionKey, "decision:apoio-demo-1");
  assert.equal(f.decisionVersion, 1);
  assert.equal(f.origin, "direcao");
  assert.equal(f.events[0].type, "envio");
  assert.equal(f.events[0].author, DIR);
  assert.ok(typeof f.id === "string" && typeof f.events[0].id === "string");
  assert.equal("status" in f || "state" in f, false, "situação não é gravada");
});

test("4 · visualização na C-03 (marcador de leitura) não confirma", () => {
  let s = applyDecision(base(), decision());
  s = markCoordSeen(s, "apoio-demo-1");
  assert.equal(status(s), "Enviado");
  assert.deepEqual(allowedActions(forwardings(s)[0], "coordenacao"), [
    "recebimento",
  ]);
});

test("5 a 7 · confirmação explícita, providência e conclusão", () => {
  let s = applyDecision(base(), decision());
  s = act(s, "recebimento", "coordenacao", "", 2);
  assert.equal(status(s), "Recebido");
  const r = forwardings(s)[0].events.at(-1)!;
  assert.equal(r.author, COORD);
  assert.equal(r.at, at(2));
  s = act(s, "providencia", "coordenacao", "Reunião marcada com o titular.", 3);
  assert.equal(status(s), "Em andamento");
  s = act(s, "providencia", "coordenacao", "Reunião feita.", 4);
  assert.equal(status(s), "Em andamento");
  assert.throws(() => act(s, "conclusao", "coordenacao", " ", 5), /conclusão/);
  s = act(s, "conclusao", "coordenacao", "Proposta revista e registrada.", 5);
  assert.equal(status(s), "Concluído");
  assert.equal(isOpen(forwardings(s)[0]), false);
  assert.deepEqual(allowedActions(forwardings(s)[0], "coordenacao"), []);
  assert.deepEqual(allowedActions(forwardings(s)[0], "direcao"), []);
});

test("Proibições: concluir, devolver ou registrar providência sem recebimento", () => {
  const s = applyDecision(base(), decision());
  for (const a of ["providencia", "conclusao", "devolucao"] as const)
    assert.throws(
      () => act(s, a, "coordenacao", "texto"),
      /Confirme o recebimento/,
    );
});

test("8, 9 · devolução com motivo; reenvio e encerramento só pela Direção", () => {
  let s = act(applyDecision(base(), decision()), "recebimento", "coordenacao");
  assert.throws(() => act(s, "devolucao", "coordenacao", ""), /motivo/);
  s = act(
    s,
    "devolucao",
    "coordenacao",
    "Depende de decisão sobre horário.",
    3,
  );
  assert.equal(status(s), "Devolvido à Direção");
  assert.equal(pendingWithCoordination(forwardings(s)[0]), false);
  assert.throws(() => act(s, "reenvio", "coordenacao", "x"), /Só a Direção/);
  assert.throws(
    () => act(s, "encerramento", "coordenacao", "x"),
    /Só a Direção/,
  );
  assert.throws(() => act(s, "reenvio", "direcao", ""), /reenvio/);
  const resent = act(s, "reenvio", "direcao", "Horário definido: terças.", 4);
  assert.equal(status(resent), "Enviado");
  assert.deepEqual(allowedActions(forwardings(resent)[0], "coordenacao"), [
    "recebimento",
  ]);
  const closed = act(
    s,
    "encerramento",
    "direcao",
    "Providência dispensada.",
    4,
  );
  assert.equal(status(closed), "Concluído");
  assert.equal(forwardings(closed)[0].events.at(-1)!.origin, "direcao");
});

test("10 · nova versão da decisão: atualização exige nova confirmação; ajuste de prazo não muda a situação", () => {
  let s = applyDecision(base(), decision());
  s = act(s, "recebimento", "coordenacao", "", 2);
  s = act(s, "providencia", "coordenacao", "Primeira providência.", 3);
  // Mesma providência, prazo e responsável alterados: ajuste.
  s = applyDecision(
    s,
    decision({
      decisionVersion: 2,
      due: "2026-10-15",
      responsible: "Ana Lima",
      at: at(4),
    }),
  );
  assert.equal(status(s), "Em andamento");
  assert.equal(forwardings(s)[0].events.at(-1)!.type, "ajuste");
  assert.equal(forwardingCurrent(forwardings(s)[0]).due, "2026-10-15");
  // Providência em branco numa nova versão: nada muda.
  const blank = applyDecision(
    s,
    decision({
      decisionVersion: 3,
      request: "",
      due: "2026-10-15",
      responsible: "Ana Lima",
      at: at(5),
    }),
  );
  assert.equal(blank, s);
  // Providência alterada: atualização, volta a Enviado, histórico preservado.
  const before = forwardings(s)[0].events.length;
  s = applyDecision(
    s,
    decision({
      decisionVersion: 3,
      request: "Nova providência.",
      due: "2026-10-15",
      responsible: "Ana Lima",
      at: at(6),
    }),
  );
  const f = forwardings(s)[0];
  assert.equal(forwardings(s).length, 1);
  assert.equal(status(s), "Enviado");
  assert.equal(f.events.length, before + 1);
  assert.equal(f.events.at(-1)!.type, "atualizacao");
  assert.equal(forwardingCurrent(f).decisionVersion, 3);
  assert.equal(forwardingCurrent(f).request, "Nova providência.");
  assert.equal(f.decisionVersion, 1, "vínculo original preservado");
  assert.deepEqual(allowedActions(f, "coordenacao"), ["recebimento"]);
  // Concluído e nova providência: novo encaminhamento.
  s = act(s, "recebimento", "coordenacao", "", 7);
  s = act(s, "conclusao", "coordenacao", "Feito.", 8);
  s = applyDecision(
    s,
    decision({ decisionVersion: 4, request: "Outra necessidade.", at: at(9) }),
  );
  assert.equal(forwardings(s).length, 2);
  assert.equal(openForwardingOf(s, "apoio-demo-1")!.decisionVersion, 4);
});

test("11 · encerrar o pedido não encerra o encaminhamento", () => {
  let s = applyDecision(
    base(),
    decision({ supportId: "p2", person: "caio-g", decisionKey: "decision:p2" }),
  );
  s = decide(
    s,
    "p2",
    {
      action: "Encerrar pedido",
      internal: false,
      text: "Encerrado.",
      owner: "Ana",
      priority: "Regular",
      deadline: "",
      expectedLogLength: 1,
    },
    at(3),
  );
  assert.equal(s.supports.find((x) => x.id === "p2")!.state, "Concluído");
  assert.equal(status(s), "Enviado");
  assert.equal(act(s, "recebimento", "coordenacao").forwardings!.length, 1);
});

test("12 · só a providência compartilhável vai para o encaminhamento", () => {
  const s = applyDecision(base(), decision());
  const json = JSON.stringify(s.forwardings);
  assert.ok(!json.includes(FUND));
  const keys = Object.keys(forwardings(s)[0]).sort();
  assert.deepEqual(keys, [
    "decisionKey",
    "decisionVersion",
    "due",
    "events",
    "id",
    "origin",
    "person",
    "request",
    "responsible",
    "supportId",
  ]);
});

test("13 · a Direção não confirma nem executa o próprio encaminhamento", () => {
  const s = applyDecision(base(), decision());
  assert.deepEqual(allowedActions(forwardings(s)[0], "direcao"), []);
  assert.throws(
    () => act(s, "recebimento", "direcao"),
    /registrados pela Coordenação/,
  );
  const r = act(s, "recebimento", "coordenacao");
  assert.throws(
    () => act(r, "providencia", "direcao", "x"),
    /registrados pela Coordenação/,
  );
});

test("14, 15 · sessão antiga sem forwardings; estrutura inválida recusada sem alterar os dados", () => {
  const old = seed();
  assert.equal("forwardings" in old, false);
  assert.deepEqual(forwardings(decode(JSON.stringify(old), seed())), []);
  assert.equal(validForwardings(undefined), true);
  for (const bad of [
    {},
    "x",
    [{ id: 1 }],
    [{ id: "a", supportId: "b", person: "c", request: "d", events: [] }],
    [
      {
        id: "a",
        supportId: "b",
        person: "c",
        request: "d",
        events: [{ type: 1 }],
      },
    ],
  ]) {
    const raw = JSON.stringify({ ...old, forwardings: bad });
    assert.throws(() => decode(raw, seed()), /encaminhamentos/);
    const store = new Map([[STORAGE_KEY, raw]]);
    const repo = new SessionRepository(
      {
        getItem: (k) => store.get(k) ?? null,
        setItem: (k, v) => void store.set(k, v),
      },
      seed(),
    );
    assert.throws(() => repo.read());
    assert.equal(store.get(STORAGE_KEY), raw, "dados originais preservados");
  }
  const ok = applyDecision(old, decision());
  assert.equal(forwardings(decode(JSON.stringify(ok), seed())).length, 1);
});

test("16 a 18 · titularidade, orientação ao professor e registros históricos preservados", () => {
  const before = base();
  let s = applyDecision(before, decision());
  s = act(s, "recebimento", "coordenacao");
  // Titularidade e demais áreas intactas.
  assert.deepEqual(s.coordination, before.coordination);
  assert.deepEqual(s.professor, before.professor);
  assert.deepEqual(
    s.supports,
    before.supports,
    "pedidos e históricos inalterados",
  );
  assert.deepEqual(
    s.institutional,
    before.institutional,
    "decisões antigas não convertidas",
  );
  assert.deepEqual(s.events, before.events);
  // A orientação ao professor continua só no histórico do pedido; o encaminhamento não entra nele.
  const o = orientFromDirection(
    s,
    "apoio-demo-1",
    { text: "Orientação ao professor", at: at(3), author: DIR },
    1,
  );
  const log = publicLog(o.supports.find((x) => x.id === "apoio-demo-1")!);
  assert.equal(log.at(-1)!.text, "Orientação ao professor");
  assert.ok(!JSON.stringify(log).includes(decision().request));
});

test("Complementares: simultâneos, tempo, concorrência", () => {
  let s = applyDecision(base(), decision());
  s = applyDecision(
    s,
    decision({
      supportId: "p2",
      person: "caio-g",
      decisionKey: "decision:p2",
      request: "Outra providência",
    }),
  );
  assert.equal(forwardings(s).length, 2);
  assert.deepEqual(forwardings(s).map(forwardingStatus), [
    "Enviado",
    "Enviado",
  ]);
  // O tempo não muda a situação (prazo vencido é só indicação).
  const late = applyDecision(base(), decision({ due: "2026-01-01" }));
  assert.equal(status(late), "Enviado");
  // Conferência de concorrência.
  const f = forwardings(s)[0];
  assert.throws(
    () =>
      actOnForwarding(s, f.id, "recebimento", {
        at: at(2),
        author: COORD,
        origin: "coordenacao",
        expectedEvents: 0,
      }),
    { message: STALE_FORWARDING },
  );
  assert.throws(
    () =>
      actOnForwarding(s, "inexistente", "recebimento", {
        at: at(2),
        author: COORD,
        origin: "coordenacao",
        expectedEvents: 1,
      }),
    /não encontrado/,
  );
});
