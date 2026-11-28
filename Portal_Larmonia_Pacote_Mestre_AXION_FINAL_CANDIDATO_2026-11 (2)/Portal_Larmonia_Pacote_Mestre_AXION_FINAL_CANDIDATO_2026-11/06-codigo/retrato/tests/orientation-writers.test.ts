/**
 * B2.1 · Equivalência dos gravadores do histórico do pedido.
 *
 * Compara, campo a campo, o efeito de cada gravador em `95e2d34` (referência
 * congelada em `tests/fixtures/legacy-writers-95e2d34.ts`) com o efeito atual,
 * que grava pelo ponto único `registerOrientation`. A única diferença admitida
 * é o identificador (`id`) nas entradas NOVAS do histórico. Também verifica:
 * identificadores únicos, registros antigos sem `id`, ordem dos pedidos,
 * situação, próximo ator, origem (A6.2) e a conferência de concorrência.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STALE_LOG,
  createSupport,
  decide,
  orientFromDirection,
  orientReading,
  orientSingular,
  registerOrientation,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import {
  SessionRepository,
  STORAGE_KEY,
} from "../src/infrastructure/session-repository.ts";
import type { LogEntry, PortalState, Support } from "../src/domain/models.ts";
import {
  legacyC08,
  legacyC11,
  legacyCreateSupport,
  legacyD02,
  legacyDecide,
  legacyReply,
} from "./fixtures/legacy-writers-95e2d34.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const AT = "2026-09-15T12:00:00.000Z";
const COORD = "Coordenação";
const DIR = "Priscilla · Direção (demonstração)";

/** Estado de teste com pedidos variados: aberto, encerrado, leitura e Singular. */
function fixture(): PortalState {
  let s = seed();
  s = createSupport(
    s,
    {
      person: "caio-g",
      kind: "Condução da aula",
      context: "Relato de teste",
      strategies: ["Oferecer modelo sonoro"],
      priority: "É urgente",
    },
    "p-aberto",
    "2026-09-14T09:00:00.000Z",
  );
  // Pedidos antigos, sem `id` nas entradas, como os registros históricos.
  const old = (id: string, person: string, kind: string, state: string) =>
    ({
      id,
      person,
      members: [person],
      kind,
      context: "Registro histórico",
      strategies: [],
      priority: "Preciso de orientação",
      state,
      nextActor: "Ação da coordenação",
      log: [
        {
          text: "Entrada histórica",
          at: "2026-08-01T10:00:00Z",
          author: "Autor histórico",
          kind: "request",
        },
      ],
    }) as Support;
  s.supports = [
    ...s.supports,
    old("p-encerrado", "ana-v", "Condução da aula", "Concluído"),
    old("p-leitura", "leo-t", "Leitura pedagógica", "Em acompanhamento"),
    old("p-leitura-fechada", "bia-p", "Leitura pedagógica", "Concluído"),
    old(
      "p-singular",
      "helena-v",
      "Acompanhamento Singular",
      "Em acompanhamento",
    ),
    old("p-singular-fechado", "lia-t", "Acompanhamento Singular", "Concluído"),
  ];
  return s;
}

/** Remove o `id` das entradas que não existiam antes e confere que elas têm `id`. */
function stripNewIds(before: PortalState, after: PortalState) {
  const known = new Set(
    before.supports.flatMap((r) =>
      r.log.map((l) => r.id + "|" + JSON.stringify(l)),
    ),
  );
  const ids: string[] = [];
  const supports = after.supports.map((r) => ({
    ...r,
    log: r.log.map((l) => {
      if (known.has(r.id + "|" + JSON.stringify(l))) return l;
      assert.equal(typeof l.id, "string", "entrada nova sem id");
      ids.push(l.id as string);
      const { id: _id, ...rest } = l;
      return rest as LogEntry;
    }),
  }));
  assert.equal(new Set(ids).size, ids.length, "ids repetidos");
  return { state: { ...after, supports }, ids };
}
function equivalent(
  base: PortalState,
  legacy: PortalState,
  current: PortalState,
  label: string,
) {
  const { state, ids } = stripNewIds(base, current);
  assert.deepStrictEqual(state, legacy, label + ": efeito diferente");
  assert.deepStrictEqual(
    current.supports.map((r) => r.id),
    legacy.supports.map((r) => r.id),
    label + ": ordem dos pedidos",
  );
  return ids;
}
const orient = (over: Partial<DecisionInput> = {}): DecisionInput => ({
  action: "Orientar o professor",
  internal: false,
  text: " Orientação de teste ",
  justification: "Justificativa restrita",
  owner: "Ana Lima · Coordenação",
  priority: "Alta",
  deadline: "2026-09-30",
  expectedLogLength: 1,
  ...over,
});

test("C-03 · decide: mesmo efeito em todas as ações, com id nas entradas novas", () => {
  const cases: [string, Partial<DecisionInput>, string, string][] = [
    ["orientar, Coordenação", {}, COORD, "coordenacao"],
    ["orientar, Direção", {}, DIR, "direcao"],
    [
      "orientar, sem justificativa",
      { justification: "" },
      COORD,
      "coordenacao",
    ],
    ["complemento", { action: "Solicitar complemento" }, COORD, "coordenacao"],
    ["manter", { action: "Manter em acompanhamento" }, DIR, "direcao"],
    [
      "encerrar",
      { action: "Encerrar pedido", deadline: "" },
      COORD,
      "coordenacao",
    ],
    ["formato antigo interno", { internal: true }, COORD, "coordenacao"],
  ];
  for (const [label, over, author, origin] of cases) {
    const base = fixture();
    const legacy = legacyDecide(
      structuredClone(base),
      "p-aberto",
      orient(over),
      AT,
      author,
      origin as "direcao",
    );
    const current = decide(
      structuredClone(base),
      "p-aberto",
      orient(over),
      AT,
      author,
      origin as "direcao",
    );
    const ids = equivalent(base, legacy, current, "C-03 " + label);
    assert.ok(ids.length >= 1, label);
  }
  // Reabrir pedido encerrado.
  // B2.5.1 · DB25-02 (adequação autorizada): toda reabertura nova exige
  // motivo. O motivo entra no cenário e é o único acréscimo ao efeito
  // anterior, na própria entrada da decisão de reabertura.
  const base = fixture();
  const REASON = "Motivo de teste da reabertura";
  const input = orient({
    action: "Reabrir pedido",
    expectedLogLength: 1,
    reason: REASON,
  });
  const legacyReopen = legacyDecide(
    structuredClone(base),
    "p-encerrado",
    input,
    AT,
    COORD,
    "coordenacao",
  );
  legacyReopen.supports.find((r) => r.id === "p-encerrado")!.log[1].reason =
    REASON;
  equivalent(
    base,
    legacyReopen,
    decide(
      structuredClone(base),
      "p-encerrado",
      input,
      AT,
      COORD,
      "coordenacao",
    ),
    "C-03 reabrir",
  );
});

test("C-03 · validações e conferência continuam iguais", () => {
  const base = fixture();
  for (const over of [
    { expectedLogLength: 0 },
    { text: "  " },
    { owner: "" },
    { action: "Reabrir pedido" as const },
  ]) {
    let a = "";
    let b = "";
    try {
      legacyDecide(base, "p-aberto", orient(over), AT);
    } catch (e) {
      a = (e as Error).message;
    }
    try {
      decide(base, "p-aberto", orient(over), AT);
    } catch (e) {
      b = (e as Error).message;
    }
    assert.ok(a && a === b, JSON.stringify(over) + ": " + a + " / " + b);
  }
});

test("D-02 · orientação compartilhável: mesmo efeito, só no histórico", () => {
  for (const id of ["p-aberto", "p-encerrado", "apoio-demo-1"]) {
    const base = fixture();
    const len = base.supports.find((r) => r.id === id)!.log.length;
    const legacy = legacyD02(
      structuredClone(base),
      id,
      "Orientação da Direção",
      AT,
      DIR,
    );
    const current = orientFromDirection(
      structuredClone(base),
      id,
      { text: "Orientação da Direção", at: AT, author: DIR },
      len,
    );
    equivalent(base, legacy, current, "D-02 " + id);
    const r = current.supports.find((x) => x.id === id)!;
    const b = base.supports.find((x) => x.id === id)!;
    assert.equal(r.state, b.state);
    assert.equal(r.nextActor, b.nextActor);
    assert.equal(r.log.at(-1)!.origin, "direcao");
  }
});

test("C-08 · Orientar continuidade: cria, atualiza e move ao fim como antes", () => {
  const cases: [string, boolean][] = [
    ["leo-t", false], // pedido aberto existente: atualiza e vai ao fim
    ["leo-t", true],
    ["bia-p", false], // só pedido encerrado: cria novo
    ["helena-v", true], // sem pedido de leitura: cria novo
  ];
  for (const [pid, direction] of cases) {
    const base = fixture();
    const shown =
      base.supports.find(
        (r) =>
          r.person === pid &&
          r.kind === "Leitura pedagógica" &&
          !["Concluído", "Cancelado"].includes(r.state),
      )?.log.length ?? 0;
    const author = direction ? DIR : COORD;
    const legacy = legacyC08(
      structuredClone(base),
      pid,
      { text: "Continuidade", deadline: "2026-12-01" },
      AT,
      author,
      direction,
      "novo-c08",
    );
    const current = orientReading(
      structuredClone(base),
      pid,
      {
        text: "Continuidade",
        deadline: "2026-12-01",
        at: AT,
        author,
        origin: direction ? "direcao" : "coordenacao",
        newId: "novo-c08",
      },
      shown,
    );
    equivalent(base, legacy, current, `C-08 ${pid} ${direction}`);
    assert.equal(
      current.supports.at(-1)!.log.at(-1)!.origin,
      direction ? "direcao" : "coordenacao",
    );
  }
});

test("C-11 · plano do Singular: mesmo pedido vinculado, mesmo próximo ator", () => {
  const v = {
    focus: "Foco",
    plan: "Estratégia 1\nEstratégia 2",
    review: "2026-10-30",
    owner: "Ana Lima · Coordenação",
  };
  const cases: [string, string | undefined, boolean][] = [
    ["helena-v", "p-singular", false], // vinculado aberto: atualiza e vai ao fim
    ["helena-v", "p-singular", true],
    ["lia-t", "p-singular-fechado", false], // vinculado encerrado: cria novo
    ["ana-v", undefined, true], // sem vínculo: cria novo
  ];
  for (const [pid, sid, direction] of cases) {
    const base = fixture();
    const shown =
      base.supports.find(
        (r) => r.id === sid && !["Concluído", "Cancelado"].includes(r.state),
      )?.log.length ?? 0;
    const author = direction ? DIR : COORD;
    const legacy = legacyC11(
      structuredClone(base),
      pid,
      sid,
      v,
      AT,
      author,
      direction,
      "novo-c11",
    );
    const current = orientSingular(
      structuredClone(base),
      pid,
      {
        supportId: sid,
        ...v,
        at: AT,
        author,
        origin: direction ? "direcao" : "coordenacao",
        newId: "novo-c11",
      },
      shown,
    );
    assert.equal(current.supportId, legacy.supportId);
    equivalent(
      base,
      { ...base, supports: legacy.supports },
      current.state,
      `C-11 ${pid} ${direction}`,
    );
    const r = current.state.supports.at(-1)!;
    assert.equal(r.nextActor, "Ação da coordenação");
  }
});

test("Resposta do professor e pedido novo: mesmo efeito, com id", () => {
  const base = fixture();
  const withOrientation = decide(
    base,
    "p-aberto",
    orient(),
    AT,
    COORD,
    "coordenacao",
  );
  const legacy = legacyReply(
    structuredClone(withOrientation),
    "p-aberto",
    " Retorno ",
    "Ajudou",
    AT,
  );
  const current = reply(
    structuredClone(withOrientation),
    "p-aberto",
    " Retorno ",
    "Ajudou",
    AT,
    3,
  );
  equivalent(withOrientation, legacy, current, "reply com conferência");
  equivalent(
    withOrientation,
    legacy,
    reply(
      structuredClone(withOrientation),
      "p-aberto",
      " Retorno ",
      "Ajudou",
      AT,
    ),
    "reply sem conferência",
  );
  const input = {
    person: "bia-p",
    kind: "Outro assunto",
    context: "Relato",
    strategies: ["x"],
    priority: "É urgente",
  };
  equivalent(
    base,
    legacyCreateSupport(structuredClone(base), input, "novo", AT),
    createSupport(structuredClone(base), input, "novo", AT),
    "createSupport",
  );
});

test("Conferência de concorrência: recusa clara, nada gravado nem duplicado", () => {
  const base = fixture();
  const frozen = JSON.stringify(base);
  const stale = (f: () => unknown) => assert.throws(f, { message: STALE_LOG });
  stale(() =>
    orientFromDirection(
      base,
      "p-aberto",
      { text: "x", at: AT, author: DIR },
      0,
    ),
  );
  stale(() =>
    orientReading(
      base,
      "leo-t",
      {
        text: "x",
        deadline: "2026-12-01",
        at: AT,
        author: COORD,
        origin: "coordenacao",
        newId: "n",
      },
      0,
    ),
  );
  stale(() =>
    orientReading(
      base,
      "helena-v",
      {
        text: "x",
        deadline: "2026-12-01",
        at: AT,
        author: COORD,
        origin: "coordenacao",
        newId: "n",
      },
      2,
    ),
  );
  stale(() =>
    orientSingular(
      base,
      "helena-v",
      {
        supportId: "p-singular",
        focus: "f",
        plan: "p",
        review: "2026-10-30",
        owner: "o",
        at: AT,
        author: COORD,
        origin: "coordenacao",
        newId: "n",
      },
      0,
    ),
  );
  stale(() =>
    reply(
      decide(base, "p-aberto", orient(), AT),
      "p-aberto",
      "r",
      "Ajudou",
      AT,
      2,
    ),
  );
  stale(() => decide(base, "p-aberto", orient({ expectedLogLength: 2 }), AT));
  assert.equal(JSON.stringify(base), frozen, "estado de entrada alterado");
  // Duplo envio com a mesma leitura: a segunda gravação é recusada.
  const once = orientFromDirection(
    base,
    "p-aberto",
    { text: "x", at: AT, author: DIR },
    1,
  );
  stale(() =>
    orientFromDirection(
      once,
      "p-aberto",
      { text: "x", at: AT, author: DIR },
      1,
    ),
  );
  // registerOrientation "keep" não cria pedido inexistente.
  assert.throws(() =>
    registerOrientation(base, {
      current: undefined,
      expectedLogLength: 0,
      support: { ...base.supports[0], id: "inexistente" },
      entry: { text: "x", at: AT, author: COORD, kind: "orientation" },
      position: "keep",
    }),
  );
});

test("Registros históricos: sem id retroativo, ordem e campos preservados", () => {
  const base = fixture();
  let s = decide(base, "p-aberto", orient(), AT, COORD, "coordenacao");
  s = orientFromDirection(
    s,
    "apoio-demo-1",
    { text: "y", at: AT, author: DIR },
    1,
  );
  s = orientReading(
    s,
    "leo-t",
    {
      text: "z",
      deadline: "2026-12-01",
      at: AT,
      author: COORD,
      origin: "coordenacao",
      newId: "n",
    },
    1,
  );
  for (const r of base.supports) {
    const after = s.supports.find((x) => x.id === r.id)!;
    assert.deepStrictEqual(
      after.log.slice(0, r.log.length),
      r.log,
      r.id + ": histórico anterior alterado",
    );
  }
  const demo = s.supports.find((x) => x.id === "apoio-demo-1")!;
  assert.equal(demo.log[0].id, undefined, "registro antigo recebeu id");
  assert.equal(demo.log[0].origin, undefined, "registro antigo recebeu origem");
});

test("Sessão anterior (sem ids) abre e grava pelo repositório sem migração", () => {
  const raw = JSON.stringify(seed());
  const store = new Map<string, string>([[STORAGE_KEY, raw]]);
  const repo = new SessionRepository(
    {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
    },
    seed(),
  );
  const read = repo.read();
  assert.deepStrictEqual(read.supports, seed().supports);
  const next = repo.update((s) =>
    orientFromDirection(
      s,
      "apoio-demo-1",
      { text: "Nova", at: AT, author: DIR },
      1,
    ),
  );
  assert.equal(next.schema, 1);
  const saved = JSON.parse(store.get(STORAGE_KEY)!) as PortalState;
  const log = saved.supports.find((r) => r.id === "apoio-demo-1")!.log;
  assert.equal(log[0].id, undefined);
  assert.equal(typeof log[1].id, "string");
});
