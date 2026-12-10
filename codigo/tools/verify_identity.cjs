// Correção 4 (AUD-06): identidade da pessoa por identificador explícito.
// Funções puras e a P-13 renderizada em React (sem navegador). Para os
// cenários que a base de demonstração não tem (homônimos, mesma pessoa em
// duas Jornadas da carteira), o carregador de teste acrescenta Jornadas
// fictícias ao catálogo só na memória deste processo; nenhum arquivo de dados
// é alterado.
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript"), assert = require("node:assert/strict");
const React = require("react"), { renderToStaticMarkup } = require("react-dom/server");
const fixture = require("../src/data/legacy-v18.json");
let state = structuredClone(fixture.integrated);
let extraPeople = [];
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
    if (n === "next/navigation") return { useSearchParams: () => new URLSearchParams(), usePathname: () => "/professor/historico/", useRouter: () => ({ push() {}, back() {} }) };
    if (n === "next/link") return { __esModule: true, default: ({ children, ...p }) => React.createElement("a", p, children) };
    if (n.includes("infrastructure/portal-provider")) return { usePortal: () => ({ state, update: (fn) => { state = fn(state); }, notice() {} }) };
    if (n.includes("infrastructure/use-draft")) return { useDraft: (k, initial) => ({ value: initial, save() {}, clear() {}, ready: true, error: "" }) };
    // F2 (09/12/2026, autorizado pelo responsável): a P-13 lê do servidor. Aqui o
    // servidor é simulado com as mesmas Jornadas fictícias: carteira = Jornadas
    // que não são de outra carteira; identificador da pessoa = personRef (ou a
    // própria Jornada, sem personRef). Nada de nome na comparação.
    if (n.includes("infrastructure/api-portal")) return { useLeitura: (p) => ({ dados: p ? apiSimulada(p) : undefined, erro: "", carregando: false, recarregar() {} }), lerApi: async (p) => apiSimulada(p), enviarApi: async () => ({}), novaChave: () => "chave" };
    if (n.startsWith("@/") || n.startsWith(".")) {
      let f = n.startsWith("@/") ? path.resolve("src", n.slice(2)) : path.resolve(path.dirname(file), n);
      if (!path.extname(f)) f = [".ts", ".tsx", ".json"].map((x) => f + x).find((x) => fs.existsSync(x));
      return load(f);
    }
    return require(n);
  };
  Function("require", "module", "exports", js)(req, m, m.exports);
  // Catálogo de teste: as Jornadas fictícias entram na lista em memória.
  if (file.endsWith(path.join("src", "data", "catalog.ts"))) {
    const real = m.exports.people;
    Object.defineProperty(m.exports, "people", { get: () => [...real, ...extraPeople], configurable: true, enumerable: true });
    const realById = m.exports.personById;
    m.exports.personById = (id) => extraPeople.find((p) => p.id === id) || realById(id);
  }
  return m.exports;
}
function apiSimulada(p) {
  const todas = [...load("src/data/catalog.ts").people];
  const comoJornada = (x) => ({
    id: x.id, versao: 1, pessoaId: x.personRef || "jornada:" + x.id, pessoaNome: x.name, nucleoId: "n",
    nucleoNome: x.nucleus, descricao: x.instrument, etapa: null, papel: "titular", momentoVersao: 0,
    proximaRevisao: null, revisaoPendente: false,
  });
  if (p === "/api/professor/jornadas/") return { dataReferencia: "2026-12-09", jornadas: todas.filter((x) => !x.other).map(comoJornada) };
  const m = /^\/api\/professor\/jornadas\/([^/]+)\/(.*)$/.exec(p);
  if (!m) return undefined;
  const x = todas.find((y) => y.id === m[1]);
  if (!x) return undefined;
  if (m[2] === "") return { ...comoJornada(x), titular: { profissionalId: "t", nome: x.teacher || "Prof(a) Marina Alves", desde: "2026-02-01" }, meuPapel: "titular" };
  if (m[2] === "aulas/") return [];
  if (m[2] === "momento-atual/") return { vigente: null, historico: [], revisaoPendente: false, dataReferencia: "2026-12-09" };
  return undefined;
}
let n = 0;
const ok = (c, msg) => { assert.ok(c, msg); n++; };
const eq = (a, b, msg) => { assert.deepEqual(a, b, msg); n++; };
const P = load("src/domain/people.ts");
const T = load("src/domain/transitions.ts");
const { TimelineView } = load("src/features/professor/timeline-view.tsx");
const M = "Prof(a) Marina Alves";
const J = (id, name, instrument, extra = {}) => ({ id, name, instrument, nucleus: "Formação Musical", age: 11, ...extra });
const ids = (xs) => xs.map((x) => x.id).sort();
const render = (id) => renderToStaticMarkup(React.createElement(TimelineView, { personId: id }));
const switchOptions = (html) => {
  const m = html.match(/<label class="lp-tl-switch">[\s\S]*?<\/label>/);
  return m ? [...m[0].matchAll(/<option value="([^"]+)"/g)].map((x) => x[1]).sort() : [];
};

// Fonte: a P-13 não compara nomes
{
  const src = fs.readFileSync("src/features/professor/timeline-view.tsx", "utf8");
  // F2 (09/12/2026, autorizado pelo responsável): a P-13 lê do servidor; as outras Jornadas vêm pelo identificador da pessoa (pessoaId), nunca pelo nome.
  const srv = fs.readFileSync("src/features/professor/jornada-servidor.tsx", "utf8");
  ok(!/\.name === p\.name|pessoaNome === /.test(src + srv) && /jornadasDaPessoa/.test(src) && /x\.pessoaId === d\.pessoaId/.test(srv), "P-13 usa o identificador da pessoa (servidor), sem comparar nomes");
}
// Base de demonstração: Helena · Violino e Helena · Canto (personRef comum; Canto é de outra carteira)
{
  const hv = load("src/data/catalog.ts").personById("helena-v");
  eq(ids(T.otherJourneys(hv)), ["helena-c"], "Base: Violino e Canto da mesma pessoa pelo personRef");
  eq(switchOptions(render("helena-v")), [], "Base: Canto de outra carteira continua fora da P-13 (comportamento anterior)");
}

// 1 · mesma pessoa, duas modalidades
extraPeople = [J("id-x-v", "Pessoa Teste QA", "Violino", { personRef: "pessoa-qa-x" }), J("id-x-c", "Pessoa Teste QA", "Canto", { personRef: "pessoa-qa-x" })];
eq(ids(T.otherJourneys(extraPeople[0], extraPeople)), ["id-x-c"], "C1 outra Jornada da mesma pessoa");
eq(switchOptions(render("id-x-v")), ["id-x-c", "id-x-v"], "C1 P-13 mostra a outra Jornada no seletor");
{
  const nav = load("src/domain/navigation.ts");
  eq(nav.hrefFor("P-13", { j: "id-x-c" }), "/professor/historico/?j=id-x-c", "C1 o seletor abre a Jornada escolhida");
}
// 2 · homônimos com identificadores diferentes
extraPeople = [J("id-h1", "Mesmo Nome QA", "Violino", { personRef: "pessoa-qa-h1" }), J("id-h2", "Mesmo Nome QA", "Canto", { personRef: "pessoa-qa-h2" })];
eq(T.otherJourneys(extraPeople[0], extraPeople), [], "C2 homônimos não são relacionados");
eq(switchOptions(render("id-h1")), [], "C2 P-13 sem seletor para homônimo");
// 3 · sem identificador explícito
extraPeople = [J("id-s1", "Sem Ref QA", "Violino"), J("id-s2", "Sem Ref QA", "Canto")];
eq([P.personKey(extraPeople[0]), P.personKey(extraPeople[1])], ["jornada:id-s1", "jornada:id-s2"], "C3 sem personRef a chave é a própria Jornada");
eq(T.otherJourneys(extraPeople[0], extraPeople), [], "C3 nome igual sem identificador não agrupa");
eq(switchOptions(render("id-s1")), [], "C3 P-13 sem seletor");
// 4 · grafias diferentes, mesmo identificador
extraPeople = [J("id-g1", "Ana Lúcia QA", "Violino", { personRef: "pessoa-qa-g" }), J("id-g2", "Ana Lucia QA", "Canto", { personRef: "pessoa-qa-g" })];
eq(ids(T.otherJourneys(extraPeople[0], extraPeople)), ["id-g2"], "C4 vínculo pelo identificador, apesar da grafia");
eq(switchOptions(render("id-g1")), ["id-g1", "id-g2"], "C4 P-13 relaciona as duas Jornadas");
// 5 e 6 · professores diferentes e troca definitiva numa delas
{
  extraPeople = [J("id-t-v", "Titular QA", "Violino", { personRef: "pessoa-qa-t", teacher: "Prof. Violino QA" }), J("id-t-c", "Titular QA", "Canto", { personRef: "pessoa-qa-t", teacher: "Prof. Canto QA" })];
  const [v, c] = extraPeople;
  const s0 = structuredClone(fixture.integrated);
  eq([P.currentTeacher(s0, v), P.currentTeacher(s0, c)], ["Prof. Violino QA", "Prof. Canto QA"], "C5 titularidades independentes");
  const s1 = { ...s0, coordination: { ...s0.coordination, transitions: [{ id: "t-qa", pid: "id-t-v", type: "Troca definitiva", teacher: "Prof. Novo QA", previous: "Prof. Violino QA", start: "2026-09-10", end: "", at: "2026-09-10T10:00:00Z" }] } };
  eq([P.currentTeacher(s1, v), P.currentTeacher(s1, c)], ["Prof. Novo QA", "Prof. Canto QA"], "C6 troca em Violino não muda Canto");
  eq(ids(T.otherJourneys(v, extraPeople)), ["id-t-c"], "C6 vínculo de identidade permanece depois da troca");
  eq(P.teacherHistory(s1, v).map((x) => [x.from, x.teacher]), [["Prof. Violino QA", "Prof. Novo QA"]], "C6 histórico da transferência íntegro");
  ok(!P.inActiveRoster(s1, c, "Prof. Novo QA") && P.inActiveRoster(s1, c, "Prof. Canto QA"), "C5/C6 carteiras não combinadas");
  state = s1;
  eq(switchOptions(render("id-t-v")), ["id-t-c", "id-t-v"], "C6 P-13 mantém o vínculo depois da troca");
  state = structuredClone(fixture.integrated);
}
// 7 · homônimos na mesma modalidade
extraPeople = [J("id-m1", "Igual QA", "Violino", { personRef: "pessoa-qa-m1" }), J("id-m2", "Igual QA", "Violino", { personRef: "pessoa-qa-m2" }), J("id-m3", "Igual QA", "Violino")];
for (const p of extraPeople) eq(T.otherJourneys(p, extraPeople), [], "C7 sem agrupamento: " + p.id);
eq(switchOptions(render("id-m1")), [], "C7 P-13 sem seletor");
ok(load("src/data/catalog.ts").journeyLabel(extraPeople[0]).includes("jornada id-m1"), "C7 rótulo distingue as Jornadas homônimas");
// 8 · Jornada de outra carteira (histórica/fora da carteira) não é reativada
extraPeople = [J("id-o-v", "Outra QA", "Violino", { personRef: "pessoa-qa-o" }), J("id-o-c", "Outra QA", "Canto", { personRef: "pessoa-qa-o", other: true })];
eq(ids(T.otherJourneys(extraPeople[0], extraPeople)), ["id-o-c"], "C8 identidade reconhecida");
eq(switchOptions(render("id-o-v")), [], "C8 P-13 não oferece a Jornada de outra carteira");
ok(!P.inActiveRoster(state, extraPeople[1], M), "C8 Jornada de outra carteira não entra na carteira ativa");
// Histórico: renderizar não altera o estado
{
  const before = JSON.stringify(state);
  render("helena-v"); render("id-o-v");
  eq(JSON.stringify(state), before, "Leitura da P-13 não altera registros");
}
extraPeople = [];
console.log(`IDENTIDADE: ${n} verificações (8 cenários; P-13 renderizada com Jornadas fictícias em memória).`);
