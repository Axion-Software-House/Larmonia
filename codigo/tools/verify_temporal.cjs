// Correção 3 (AUD-04, AUD-05): referência temporal única. Funções puras,
// carregadas como em verify_titularity.cjs, com o relógio do processo
// deslocado para 31/12/2026 para provar que nada operacional depende dele.
// Não é QA de navegador.
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript"), assert = require("node:assert/strict");
const RealDate = Date;
const FAKE = RealDate.parse("2026-12-31T15:00:00Z");
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [FAKE])); }
  static now() { return FAKE; }
}
globalThis.Date = FakeDate;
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
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const REC = load("src/domain/records.ts");
const CAT = load("src/data/catalog.ts");
const S = load("src/domain/selectors.ts");
const C = load("src/domain/closure.ts");
const P = load("src/domain/people.ts");
const T = load("src/domain/transitions.ts");
const MU = load("src/domain/mural.ts");
const R = load("src/domain/responsibility.ts");
const fixture = require("../src/data/legacy-v18.json");
const base = () => structuredClone(fixture.integrated);
const M = "Prof(a) Marina Alves";

// 1 · fonte única
eq(REC.referenceDate(), "2026-09-14", "C1 data de referência da demonstração");
eq([REC.today, CAT.demoDate], ["2026-09-14", "2026-09-14"], "C1 today e demoDate leem a mesma fonte");
ok(new Date().toISOString().startsWith("2026-12-31"), "C1 relógio do processo deslocado (controle)");
const files = [];
const walk = (d) => fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f)) files.push(p); });
walk("src");
const literal = files.filter((f) => fs.readFileSync(f, "utf8").includes('"2026-09-14"'));
eq(literal, [path.join("src", "domain", "records.ts")], "C1 a data de demonstração só está definida em records.ts");
const clock = files.flatMap((f) => (fs.readFileSync(f, "utf8").match(/new Date\(\)\.toISOString\(\)\.slice\(0, 10\)|Date\.now\(\)/g) || []).map((x) => f + ": " + x));
eq(clock, [], "C1 nenhuma comparação operacional com o relógio do navegador");
const stamps = files.filter((f) => /new Date\(\)/.test(fs.readFileSync(f, "utf8"))).sort();
// F2 (09/12/2026, autorizado pelo responsável): a P-06 grava no servidor, que carimba a data; saiu da lista.
// F2 (10/12/2026, autorizado pelo responsável): a C-03 também (a decisão é carimbada no servidor).
eq(stamps, ["src/domain/records.ts"].map((x) => path.join(...x.split("/"))).sort(), "C1 new Date() só em carimbos de registro");

// 2 · navegação na Agenda não cria pendência (AUD-04)
{
  const s = base();
  s.moments = { "helena-v": { version: 1, date: "2026-09-10", author: M, values: ["Objetivo", "", "", "", "", "2026-10-15"], confirmed: true } };
  const ids = (st) => S.attention(st, CAT.people, S.schedule(st, CAT.occurrences)).map((a) => a.id).sort();
  const at14 = ids({ ...s, professor: { ...s.professor, date: "2026-09-14" } });
  const at2311 = ids({ ...s, professor: { ...s.professor, date: "2026-11-23" } });
  const atNone = ids({ ...s, professor: { ...s.professor, date: "" } });
  eq(at2311, at14, "C2 consultar 23/11 na Agenda não muda as pendências");
  eq(atNone, at14, "C2 sem dia consultado, mesmas pendências");
  ok(!at14.includes("moment-helena-v"), "C2 revisão em 15/10 ainda não pedida em 14/09");
  const due = structuredClone(s); due.moments["helena-v"].values[5] = "2026-09-14";
  ok(ids({ ...due, professor: { ...due.professor, date: "2026-09-01" } }).includes("moment-helena-v"), "C2 revisão no dia de referência é pedida mesmo com outro dia na Agenda");
  const att = (st) => R.teacherAttention(st, CAT.people, S.schedule(st, CAT.occurrences), M).map((a) => a.id).sort();
  eq(att({ ...s, professor: { ...s.professor, date: "2026-11-23" } }), att(s), "C2 P-01/P-11 do professor também não mudam");
}

// 3 e 4 · exceções "Não aplicável": futura e vencida
{
  const exc = (review) => { const c = { state: "Não aplicável", reason: "Motivo QA", duration: "Temporária", review }; c.validation = { state: "Validado", signature: C.exceptionSignature(c) }; return c; };
  eq(C.exceptionStatus(exc("2026-10-01")), "Validado", "C3 revisão em 01/10 não está vencida em 14/09 (relógio em 31/12)");
  eq(C.exceptionStatus(exc("2026-09-10")), "Revisão vencida", "C4 revisão em 10/09 está vencida em 14/09");
  eq(C.exceptionStatus(exc("2026-09-14")), "Validado", "C4 no próprio dia ainda não vencida (regra existente)");
  const withMap = (review) => { const s = base(); s.maps = { "bruno-v": { contents: { "0-2-5": exc(review) } } }; return s; };
  const has = (s) => S.attention(s, CAT.people, S.schedule(s, CAT.occurrences)).some((a) => a.id === "map-exception-bruno-v");
  ok(!has(withMap("2026-10-01")), "C3 P-01/P-11 sem pendência de exceção futura");
  ok(has(withMap("2026-09-10")), "C4 P-01/P-11 com pendência de exceção vencida");
  const L = load("src/domain/levelings.ts");
  const bruno = CAT.personById("bruno-v");
  eq(L.exceptionsOf(withMap("2026-10-01"), bruno).map((e) => e.status), ["Validado"], "C3 C-08 (exceptionsOf): mesma situação, não vencida");
  eq(L.exceptionsOf(withMap("2026-09-10"), bruno).map((e) => e.status), ["Revisão vencida"], "C4 C-08 (exceptionsOf): mesma situação, vencida");
}

// 5 e 6 · ofertas: a regra de presença/realização compara com a referência
{
  ok("2026-10-03" > REC.today, "C5 oferta de 03/10 é futura para o Portal");
  ok("2026-09-10" <= REC.today, "C6 oferta de 10/09 é passada para o Portal");
  const src = ["src/features/coordenacao/encounters-view.tsx", "src/features/coordenacao/offers.tsx"].map((f) => fs.readFileSync(f, "utf8")).join("\n");
  ok(/str\(o\.date\) > today/.test(src) && /str\(o\.date\) <= today/.test(src) && /v\.date > today/.test(src), "C5/C6 presença e realização pela data de referência");
}

// 7, 8 e 9 · titularidade (Correção 2 preservada) com o relógio deslocado
{
  const hv = CAT.personById("helena-v");
  const de = (id, t, start, prev) => ({ id, pid: "helena-v", type: "Troca definitiva", teacher: t, previous: prev, start, end: "", at: start + "T10:00:00Z" });
  const prog = base(); prog.coordination = { ...prog.coordination, transitions: [de("p", "Prof. N", "2026-09-20", M)] };
  eq(P.currentTeacher(prog, hv), M, "C7 troca programada (20/09) não muda a titularidade atual");
  eq(T.statusOf(prog.coordination.transitions[0]), "Programada", "C7 C-14 Programada");
  eq(P.teacherOn(prog, hv, "2026-09-20"), "Prof. N", "C7 na data da aula posterior, o novo titular");
  const ef = base(); ef.coordination = { ...ef.coordination, transitions: [de("e", "Prof. N", "2026-09-12", M)] };
  eq(P.currentTeacher(ef, hv), "Prof. N", "C8 troca efetivada atualiza a titularidade");
  eq(T.statusOf(ef.coordination.transitions[0]), "Efetivada", "C8 C-14 Efetivada");
  eq(P.teacherOn(ef, hv, "2026-09-09"), M, "C9 aula anterior à troca continua com quem a conduziu");
  const sub = { type: "Substituição pontual", start: "2026-09-10", end: "2026-09-20" };
  eq(T.statusOf(sub), "Em vigor", "C-14 substituição em vigor em 14/09");
  eq(T.statusOf({ ...sub, end: "2026-09-12" }), "Encerrada", "C-14 substituição encerrada antes de 14/09");
  eq(T.statusOf({ ...sub, start: "2026-09-15" }), "Programada", "C-14 substituição programada");
}

// mural: vigência pela referência
{
  const pub = { status: "Publicado", audience: "Todos os professores", start: "2026-09-01", end: "2026-09-30" };
  ok(MU.activePublication(pub, M), "Mural vigente em 14/09 (relógio em 31/12)");
  ok(!MU.activePublication({ ...pub, start: "2026-10-01", end: "2026-10-31" }, M), "Mural de outubro ainda não vigente");
}

// 10 · carimbo de registro continua real
{
  const st = REC.stamp();
  ok(st.startsWith("2026-12-31"), "C10 carimbo de registro usa o relógio real, não 14/09/2026");
  ok(!st.startsWith(REC.today), "C10 carimbo não substituído pela data de referência");
}

globalThis.Date = RealDate;
console.log(`TEMPORAL: ${n} verificações (10 cenários; relógio do processo deslocado para 31/12/2026).`);
