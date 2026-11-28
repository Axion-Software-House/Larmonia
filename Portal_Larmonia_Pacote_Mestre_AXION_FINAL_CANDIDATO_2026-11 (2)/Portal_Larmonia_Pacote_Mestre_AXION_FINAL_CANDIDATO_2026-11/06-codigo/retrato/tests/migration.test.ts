import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createSupport,
  decide,
  reply,
  markRead,
  unread,
  publicLog,
  actor,
} from "../src/domain/support.ts";
import {
  SessionRepository,
  STORAGE_KEY,
  BACKUP_KEY,
  decode,
} from "../src/infrastructure/session-repository.ts";
import { moveDay, weekdays, schedule } from "../src/domain/selectors.ts";
import type { PortalState } from "../src/domain/models.ts";
const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const newInput = {
  person: "caio-g",
  kind: "Condução da aula",
  context: "Conferência de migração",
  strategies: ["Oferecer modelo sonoro"],
  priority: "É urgente",
};
test("P → C → P preserves teacher priority, Singular, history, actor and read semantics", () => {
  let s = createSupport(
    seed(),
    newInput,
    "test-support",
    "2026-09-15T12:00:00Z",
  );
  const original = structuredClone(s.professor.singular);
  s = decide(
    s,
    "test-support",
    {
      action: "Orientar o professor",
      internal: false,
      text: "Orientação verificável",
      owner: "Ana Lima",
      priority: "Regular",
      deadline: "2026-09-20",
      expectedLogLength: 1,
    },
    "2026-09-15T13:00:00Z",
  );
  let r = s.supports.at(-1)!;
  assert.equal(r.teacherPriority, "É urgente");
  assert.equal(r.coordPriority, "Regular");
  assert.equal(actor(r), "Aguardando professor");
  assert(unread(s, r));
  s = markRead(s, r.id);
  assert(!unread(s, r));
  assert.equal(actor(r), "Aguardando professor");
  s = reply(s, r.id, "Consegui aplicar", "Ajudou", "2026-09-15T14:00:00Z");
  r = s.supports.at(-1)!;
  assert.equal(actor(r), "Ação da coordenação");
  assert.equal(r.log.length, 3);
  assert.equal(r.log.at(-1)?.kind, "teacher-return");
  assert.deepEqual(s.professor.singular, original);
});
test("private notes remain out of teacher data projection and do not change next actor", () => {
  let s = createSupport(seed(), newInput, "private", "2026-09-15T12:00:00Z");
  s = decide(
    s,
    "private",
    {
      action: "Orientar o professor",
      internal: true,
      text: "Nota reservada",
      owner: "",
      priority: "A definir",
      deadline: "",
      expectedLogLength: 1,
    },
    "2026-09-15T13:00:00Z",
  );
  const r = s.supports.at(-1)!;
  assert.equal(publicLog(r).length, 1);
  assert(!JSON.stringify(publicLog(r)).includes("Nota reservada"));
  assert.equal(actor(r), "Ação da coordenação");
});
test("duplicate open subject and stale coordination edits are rejected", () => {
  const s = createSupport(seed(), newInput, "dupe", "2026-09-15T12:00:00Z");
  assert.throws(
    () => createSupport(s, newInput, "dupe2", "2026-09-15T12:10:00Z"),
    /Já existe/,
  );
  assert.throws(
    () =>
      decide(
        s,
        "dupe",
        {
          action: "Encerrar pedido",
          internal: false,
          text: "Encerramento",
          owner: "Ana",
          priority: "Alta",
          deadline: "",
          expectedLogLength: 0,
        },
        "2026-09-15T12:10:00Z",
      ),
    /pedido mudou/,
  );
});
test("raw backup and unknown fields survive state migration and writes", () => {
  const data = new Map<string, string>();
  const s = seed();
  s.extension = { untouched: ["a", { version: 22 }] };
  s.professor.extension = { nested: true };
  const original = JSON.stringify(s, null, 3);
  data.set(STORAGE_KEY, original);
  const repo = new SessionRepository(
    {
      getItem: (k) => data.get(k) || null,
      setItem: (k, v) => {
        data.set(k, v);
      },
    },
    seed(),
  );
  repo.update((s) => createSupport(s, newInput, "new", "2026-09-15T12:00:00Z"));
  assert.equal(data.get(BACKUP_KEY), original);
  assert.deepEqual(repo.read().extension, s.extension);
  assert.deepEqual(repo.read().professor.extension, s.professor.extension);
  assert.deepEqual(repo.read().lessons, s.lessons);
});
test("incompatible or unavailable storage cannot overwrite the original", () => {
  assert.throws(() => decode('{"schema":9}', seed()), /não reconhecido/);
  const original = JSON.stringify(seed());
  let writes = 0;
  const repo = new SessionRepository(
    {
      getItem: (k) => (k === STORAGE_KEY ? original : null),
      setItem: () => {
        writes++;
        throw new Error("quota");
      },
    },
    seed(),
  );
  assert.throws(
    () => repo.update((s) => ({ ...s, person: "caio-g" })),
    /quota/,
  );
  assert.equal(writes, 1);
  assert.equal(repo.exportRaw(), original);
});
test("each mutation reads latest canonical state instead of overwriting newer records", () => {
  const data = new Map<string, string>();
  const port = {
    getItem: (k: string) => data.get(k) || null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
  };
  const a = new SessionRepository(port, seed()),
    b = new SessionRepository(port, seed());
  a.read();
  b.update((s) => ({ ...s, foreignRecord: { kept: true } }));
  a.update((s) => createSupport(s, newInput, "fresh", "2026-09-15T12:00:00Z"));
  assert.deepEqual(a.read().foreignRecord, { kept: true });
});
test("agenda skips Sundays in both directions", () => {
  assert.equal(moveDay("2026-09-19", 1), "2026-09-21");
  assert.equal(moveDay("2026-09-21", -1), "2026-09-19");
  assert.equal(weekdays("2026-09-15").length, 6);
  assert(
    weekdays("2026-09-15").every(
      (d) => new Date(d + "T12:00:00Z").getUTCDay() !== 0,
    ),
  );
});

test("saved lessons become realized without reviving canceled occurrences", () => {
  const s = seed();
  const lesson = s.lessons[0];
  assert.ok(lesson);
  const occurrence = {
    id: lesson.occurrence,
    state: "Agendada",
    members: lesson.members.map((m) => m.id),
  };
  assert.equal(schedule(s, [occurrence as any])[0].state, "Realizada");
  assert.equal(
    schedule(s, [{ ...occurrence, state: "Cancelada" } as any])[0].state,
    "Cancelada",
  );
  assert.equal(
    schedule({ ...s, lessons: [] }, [occurrence as any])[0].state,
    "Agendada",
  );
});
