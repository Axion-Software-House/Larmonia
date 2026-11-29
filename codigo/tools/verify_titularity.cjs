// Correção 2 (AUD-01, AUD-02, AUD-03): regra única de titularidade e
// responsabilidade do professor. Funções puras de domain/people.ts e
// domain/responsibility.ts, carregadas como em verify_native_routes.cjs.
// Não é QA de navegador.
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript"), assert = require("node:assert/strict");
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
  if (cache.has(file)) return cache.get(file).exports;
  const m = { exports: {} };
  cache.set(file, m);
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const req = (n) => {
    if (n.startsWith("@/") || n.startsWith(".")) {
      let f = n.startsWith("@/") ? path.resolve("src", n.slice(2)) : path.resolve(path.dirname(file), n);
      if (!path.extname(f)) f = [".ts", ".tsx", ".json"].map((x) => f + x).find((x) => fs.existsSync(x));
      return load(f);
    }
    return require(n);
  };
  Function("require", "module", "exports", js)(req, m, m.exports);
  return m.exports;
}
const P = load("src/domain/people.ts");
const R = load("src/domain/responsibility.ts");
const S = load("src/domain/selectors.ts");
const { occurrences, people, personById } = load("src/data/catalog.ts");
const fixture = require("../src/data/legacy-v18.json");
const M = "Prof(a) Marina Alves", N = "Prof. Novo Titular", X = "Prof. Substituto";
const base = () => structuredClone(fixture.integrated);
const withCoord = (s, transitions, teachers) => ({
  ...s,
  coordination: { ...s.coordination, transitions, ...(teachers ? { teachers: { ...(s.coordination?.teachers || {}), ...teachers } } : {}) },
});
const def = (id, pid, teacher, start, extra = {}) => ({ id, pid, type: "Troca definitiva", teacher, start, end: "", at: start + "T10:00:00Z", ...extra });
const sub = (id, pid, teacher, start, end, occ) => ({ id, pid, type: "Substituição pontual", teacher, start, end, occurrences: occ, at: start + "T09:00:00Z" });
const hv = personById("helena-v"), hc = personById("helena-c"), luiza = personById("luiza-b");
const agendaIds = (s, t) => R.teacherAgenda(s, S.schedule(s, occurrences), t).map((o) => o.id + ":" + o.members.join("+"));
const att = (s, t) => R.teacherAttention(s, people, S.schedule(s, occurrences), t);
const attIds = (s, t) => att(s, t).map((a) => a.id);
const journeyItems = (s, t, pid) => att(s, t).filter((a) => !a.occurrence && a.person === pid);
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };

// 0 · currentTeacher continua igual à regra anterior em todas as sementes de QA
{
  const old = (s, p) => {
    const d = (s.coordination?.transitions || []).filter((t) => t.pid === p.id && t.type === "Troca definitiva" && t.start && t.start <= "2026-09-14")
      .sort((a, b) => (a.start + (a.at || "")).localeCompare(b.start + (b.at || "")));
    return d.at(-1)?.teacher || String(s.coordination?.teachers?.[p.id] || "") || p.teacher || (p.other ? "" : M);
  };
  const dir = process.env.QA_SEEDS || path.resolve("..", "qa-navegador");
  const seeds = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^qa-state-.*\.json$/.test(f)) : [];
  for (const s of [base(), ...seeds.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))])
    for (const p of people) eq(P.currentTeacher(s, p), old(s, p), "currentTeacher preservado: " + p.id);
  console.log(`TITULARIDADE 0: currentTeacher igual à regra anterior em ${n} Jornadas (${seeds.length} sementes de QA + base).`);
}
const n0 = n;

// 1 · sem troca
{
  const s = base();
  eq(P.currentTeacher(s, hv), M, "C1 titular original");
  ok(agendaIds(s, M).includes("p-a7:helena-v+bruno-v"), "C1 aula futura na agenda do titular");
  ok(attIds(s, M).includes("lesson-p-a1"), "C1 registro pendente com o titular");
  ok(journeyItems(s, M, "helena-v").length > 0, "C1 pendências da Jornada com o titular");
  ok(load("src/features/professor/planning.tsx").plannable(s, "helena-v").some((o) => o.id === "p-a7"), "C1 titular planeja");
}

// 2 e 4 · troca definitiva efetiva (com e sem o registro da Coordenação)
for (const [label, teachers] of [["C2 com coordination.teachers", { "helena-v": N }], ["C4 só no histórico de transições", null]]) {
  const before = base();
  const s = withCoord(before, [def("t1", "helena-v", N, "2026-09-12", { previous: M })], teachers);
  const snapshot = JSON.stringify(s);
  eq(P.currentTeacher(s, hv), N, label + ": novo titular");
  ok(!P.inActiveRoster(s, hv, M) && P.inActiveRoster(s, hv, N), label + ": carteira transferida");
  eq(P.teacherOn(s, hv, "2026-09-11"), M, label + ": antes da data, titular anterior");
  eq(P.teacherOn(s, hv, "2026-09-12"), N, label + ": na data, novo titular");
  const ma = agendaIds(s, M), na = agendaIds(s, N);
  ok(ma.includes("a1:helena-v") && ma.includes("a4:helena-v+bruno-v"), label + ": aulas anteriores continuam com quem as conduziu");
  ok(!ma.some((x) => x.startsWith("p-a1:")) && na.includes("p-a1:helena-v"), label + ": aula de 14/09 passa ao novo titular");
  ok(ma.includes("p-a7:bruno-v") && na.includes("p-a7:helena-v"), label + ": dupla futura dividida por titular, sem duplicar Helena");
  ok(ma.includes("a6:helena-v+bruno-v"), label + ": aula registrada continua do autor");
  ok(ma.includes("p-a4:caio-g") && !na.some((x) => x.startsWith("p-a4:")), label + ": aula cancelada de outra Jornada continua na agenda do titular dela");
  ok(attIds(s, M).includes("lesson-a1") && !attIds(s, N).includes("lesson-a1"), label + ": registro pendente anterior à troca fica com quem deu a aula");
  ok(!attIds(s, M).includes("lesson-p-a1") && attIds(s, N).includes("lesson-p-a1"), label + ": registro pendente posterior à troca vai ao novo titular");
  eq(journeyItems(s, M, "helena-v"), [], label + ": ex-titular sem pendências da Jornada");
  ok(journeyItems(s, N, "helena-v").length > 0, label + ": novo titular recebe as pendências da Jornada");
  ok(!att(s, M).some((a) => a.support === "apoio-demo-1") && att(s, N).some((a) => a.support === "apoio-demo-1"), label + ": orientação em aberto com o novo titular");
  const sp = s.supports.find((x) => x.id === "apoio-demo-1");
  ok(!R.supportVisibleTo(s, sp, M) && R.supportVisibleTo(s, sp, N), label + ": P-12 da Jornada com o titular atual");
  const plan = load("src/features/professor/planning.tsx").plannable;
  ok(!plan(s, "helena-v").some((o) => o.id === "p-a7"), label + ": ex-titular não planeja (AUD-02)");
  eq(P.closedLinks(s, M).map((x) => x.person.id), ["helena-v"], label + ": vínculo encerrado consultável");
  eq(JSON.stringify(s), snapshot, label + ": leitura não altera o estado");
}

// Aula cancelada da Jornada transferida: segue a data, como as demais (não é apagada da agenda de ninguém)
{
  const s = withCoord(base(), [def("t1x", "caio-g", N, "2026-09-12", { previous: M })], null);
  ok(agendaIds(s, M).includes("a2:caio-g") && !agendaIds(s, N).some((x) => x.startsWith("a2:")), "Cancelada antes da troca: na agenda de quem era titular");
  ok(agendaIds(s, N).includes("p-a4:caio-g") && !agendaIds(s, M).some((x) => x.startsWith("p-a4:")), "Cancelada depois da troca: na agenda do novo titular");
}

// Novo titular pode planejar: Luiza passa de André para a professora da demonstração
{
  const s = withCoord(base(), [def("t2", "luiza-b", M, "2026-09-12", { previous: "Prof. André Siqueira" })], { "luiza-b": M });
  const plan = load("src/features/professor/planning.tsx").plannable;
  ok(plan(s, "luiza-b").some((o) => o.id === "p-a6"), "C2 novo titular planeja a aula da Jornada recebida");
  ok(agendaIds(s, M).includes("p-a6:luiza-b"), "C2 novo titular recebe a aula na agenda");
  const s0 = withCoord(base(), [], { "luiza-b": "Prof. André Siqueira" });
  ok(!plan(s0, "luiza-b").length && !agendaIds(s0, M).some((x) => x.startsWith("p-a6")), "Jornada de outro titular: sem agenda e sem planejamento");
}

// 3 · troca programada
{
  const s = withCoord(base(), [def("t3", "helena-v", N, "2026-09-16", { previous: M })], null);
  eq(P.currentTeacher(s, hv), M, "C3 antes da data: titular anterior");
  ok(P.inActiveRoster(s, hv, M), "C3 carteira ainda do titular anterior");
  ok(journeyItems(s, M, "helena-v").length > 0 && !journeyItems(s, N, "helena-v").length, "C3 pendências com o titular vigente");
  ok(agendaIds(s, M).includes("p-a1:helena-v"), "C3 aula antes da data com o titular anterior");
  ok(agendaIds(s, M).includes("p-a7:bruno-v") && agendaIds(s, N).includes("p-a7:helena-v"), "C3 aula depois da data com o novo titular");
  eq(P.teacherOn(s, hv, "2026-09-16"), N, "C3 depois da data o novo assume");
}

// 5 · substituição temporária
{
  const s = withCoord(base(), [sub("s1", "helena-v", X, "2026-09-10", "2026-09-15", ["a4", "a5", "p-a1"])], null);
  eq(P.currentTeacher(s, hv), M, "C5 substituição não transfere titularidade");
  ok(P.inActiveRoster(s, hv, M) && !P.inActiveRoster(s, hv, X), "C5 carteira inalterada");
  const ma = agendaIds(s, M), xa = agendaIds(s, X);
  ok(xa.includes("p-a1:helena-v") && xa.includes("a4:helena-v+bruno-v") && !ma.some((x) => x.startsWith("p-a1:")), "C5 aulas da vigência com o substituto");
  ok(ma.includes("p-a7:helena-v+bruno-v") && !xa.some((x) => x.startsWith("p-a7:")), "C5 depois da vigência, de volta ao titular");
  ok(ma.includes("a1:helena-v"), "C5 aula anterior com o titular");
  ok(attIds(s, X).includes("lesson-p-a1") && !attIds(s, M).includes("lesson-p-a1"), "C5 registro da aula substituída com o substituto");
  ok(journeyItems(s, M, "helena-v").length > 0 && !journeyItems(s, X, "helena-v").length, "C5 pendências da Jornada continuam com o titular");
  eq(R.lessonTeachers(s, S.schedule(s, occurrences).find((o) => o.id === "p-a1")), [X], "C5 responsável pela ocorrência");
  // a professora da demonstração substitui André na aula de Luiza
  const s2 = withCoord(base(), [sub("s2", "luiza-b", M, "2026-09-15", "2026-09-20", ["p-a6"])], { "luiza-b": "Prof. André Siqueira" });
  s2.moments = { ...s2.moments, "luiza-b": { version: 1, date: "2026-09-10", author: "Prof. André Siqueira", values: [], confirmed: false } };
  ok(agendaIds(s2, M).includes("p-a6:luiza-b"), "C5 substituta recebe a aula autorizada");
  ok(!journeyItems(s2, M, "luiza-b").length && journeyItems(s2, "Prof. André Siqueira", "luiza-b").length > 0, "C5 substituta não recebe a Jornada");
  ok(!load("src/features/professor/planning.tsx").plannable(s2, "luiza-b").length, "C5 substituta não planeja (P-19 só do titular)");
  const s3 = withCoord(base(), [sub("s3", "luiza-b", M, "2026-09-01", "2026-09-10", ["p-a6"])], { "luiza-b": "Prof. André Siqueira" });
  ok(!agendaIds(s3, M).some((x) => x.startsWith("p-a6")), "C5 aula fora da vigência não fica com a substituta");
}

// 6 · trocas sucessivas
{
  const s = withCoord(base(), [def("a", "helena-v", "Prof. B", "2026-09-01", { previous: M }), def("b", "helena-v", "Prof. C", "2026-09-10", { previous: "Prof. B" })], null);
  eq(P.currentTeacher(s, hv), "Prof. C", "C6 última troca vigente");
  eq([P.teacherOn(s, hv, "2026-08-31"), P.teacherOn(s, hv, "2026-09-05"), P.teacherOn(s, hv, "2026-09-12")], [M, "Prof. B", "Prof. C"], "C6 titular por data");
  eq(P.teacherHistory(s, hv).map((x) => [x.from, x.teacher]), [[M, "Prof. B"], ["Prof. B", "Prof. C"]], "C6 histórico preservado");
  ok(agendaIds(s, "Prof. B").includes("a1:helena-v") && agendaIds(s, "Prof. C").includes("p-a1:helena-v") && agendaIds(s, M).includes("a6:helena-v+bruno-v"), "C6 aulas com quem conduziu em cada período");
  ok(!journeyItems(s, "Prof. B", "helena-v").length && journeyItems(s, "Prof. C", "helena-v").length > 0, "C6 pendências só com o titular vigente");
}

// 7 · mesma pessoa, duas modalidades
{
  const s = withCoord(base(), [def("t7", "helena-v", N, "2026-09-12")], null);
  eq(P.currentTeacher(s, hc), P.currentTeacher(base(), hc), "C7 troca em Violino não muda Canto");
  const a = { id: "x-v", name: "Pessoa X", instrument: "Violino", nucleus: "Formação Musical", personRef: "px" }, b = { ...a, id: "x-c", instrument: "Canto" };
  const s2 = withCoord(base(), [def("t8", "x-v", N, "2026-09-12")], null);
  eq([P.currentTeacher(s2, a), P.currentTeacher(s2, b)], [N, M], "C7 mesma pessoa, outra modalidade independente");
}

// 8 · homônimos
{
  const a = { id: "hom-1", name: "Mesmo Nome", instrument: "Violino", nucleus: "Formação Musical" }, b = { ...a, id: "hom-2" };
  const s = withCoord(base(), [def("t9", "hom-1", N, "2026-09-12")], null);
  eq([P.currentTeacher(s, a), P.currentTeacher(s, b)], [N, M], "C8 homônimo sem troca não é afetado");
  ok(P.inActiveRoster(s, b, M) && !P.inActiveRoster(s, a, M), "C8 carteira por Jornada, não por nome");
}

// P-12 · histórico de orientação encerrada
{
  const s = withCoord(base(), [def("t10", "helena-v", N, "2026-09-12")], null);
  const closedSupport = { ...s.supports[0], id: "enc", state: "Concluído", log: [{ kind: "request", text: "Pedido", author: M, at: "2026-09-02T10:00:00Z" }, { kind: "orientation", text: "Orientação", author: "Coordenação", at: "2026-09-03T10:00:00Z" }] };
  ok(R.supportVisibleTo(s, closedSupport, M), "P-12 ex-titular mantém o histórico encerrado de que participou");
  ok(!R.supportVisibleTo(s, { ...closedSupport, log: closedSupport.log.map((l) => ({ ...l, author: "Outro" })) }, M), "P-12 sem participação, sem histórico de outro titular");
}

console.log(`TITULARIDADE: ${n - n0} verificações (8 cenários, agenda por aula, pendências por Jornada, P-12, P-19 e estado sem alteração).`);
