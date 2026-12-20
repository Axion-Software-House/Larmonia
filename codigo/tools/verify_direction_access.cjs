// D-03 Governança de Acessos: tela renderizada em React (sem navegador) e o
// mesmo saveRecord do formulário. Confere estados vazios, campos do domínio,
// validações, situação temporal pela data de referência, versões, autoria da
// Direção demonstrativa, "Autoria não informada" (AUD-22) e que a concessão
// não altera transições nem titularidade.
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript"), assert = require("node:assert/strict");
const React = require("react"), { renderToStaticMarkup } = require("react-dom/server");
const fixture = require("../src/data/legacy-v18.json");
let state = structuredClone(fixture.integrated);
let pathname = "/direcao/d-03/";
let params = new URLSearchParams();
let forms = [];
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
    if (n === "next/navigation") return { useSearchParams: () => params, usePathname: () => pathname, useRouter: () => ({ push() {}, back() {} }) };
    if (n === "next/link") return { __esModule: true, default: ({ children, ...p }) => React.createElement("a", p, children) };
    if (n.includes("infrastructure/api-portal")) return apiPortal;
    if (n.includes("infrastructure/portal-provider")) return { usePortal: () => ({ state, update: (fn) => { state = fn(state); }, notice() {} }) };
    if (n.includes("organisms/record-form")) return { RecordForm: (p) => { forms.push(p); return React.createElement("form", null, p.fields.map((f) => React.createElement("label", { key: f.name }, f.label))); } };
    if (n.includes("infrastructure/use-route-position")) return { useRoutePosition() {} };
    if (n.startsWith("@/") || n.startsWith(".")) {
      let f = n.startsWith("@/") ? path.resolve("src", n.slice(2)) : path.resolve(path.dirname(file), n);
      if (!path.extname(f) || !fs.existsSync(f)) f = [".ts", ".tsx", ".json"].map((x) => f.replace(/\.(ts|tsx)$/, "") + x).find((x) => fs.existsSync(x));
      return load(f);
    }
    return require(n);
  };
  Function("require", "module", "exports", js)(req, m, m.exports);
  return m.exports;
}
// F2 (10/12/2026, autorizado pelo responsável): a D-03 lê e grava no
// servidor; aqui, a API simulada (tools/api-simulada-direcao.cjs) projeta as
// concessões do estado e grava com o mesmo `saveRecord`. A validação das
// datas e do destinatário passou do `onSave` para o `validate` do formulário.
const api = require("./api-simulada-direcao.cjs").criarApiDirecao({ load, getState: () => state, setState: (x) => { state = x; }, autor: "Priscilla · Direção (demonstração)" });
const apiPortal = {
  useLeitura: (p) => ({ dados: p ? api.ler(p) : undefined, erro: "", carregando: false, recarregar() {} }),
  lerApi: async (p) => api.ler(p),
  enviarApi: async (p, corpo) => api.enviar(p, corpo),
  novaChave: () => "chave-verificador",
  ErroApi: Error,
};
let n = 0;
const ok = (c, msg) => { assert.ok(c, msg); n++; };
const { DirectionAccess } = load("src/features/institutional/direction-access.tsx");
const o = load("src/domain/institutional-overview.ts");
const render = () => { forms = []; return renderToStaticMarkup(React.createElement(DirectionAccess)); };
const AUTHOR = "Priscilla · Direção (demonstração)";

// Base: sem concessões.
let h = render();
ok(h.includes("Nenhuma concessão registrada") && h.includes("Não há concessões extraordinárias nesta seleção."), "base: estado vazio da lista");
ok(h.includes("Selecione uma concessão") && h.includes("Consulte sua finalidade, seu escopo, sua vigência e seu histórico."), "base: estado vazio do detalhe");
ok(!h.includes("Marina Alves"), "sem destinatário fixo pré-preenchido");
for (const f of ["#CON", "Acesso ativado", "Permissão aplicada", "Usuário liberado", "Autorização validada", "Acesso seguro", "Ilustrativo", "Helena Albuquerque", "Exportar", "Aguardando autorização", "Homologação"])
  ok(!h.includes(f), "sem termo sem fonte ou de segurança declarada: " + f);
ok(forms.length === 1 && forms[0].id.startsWith("institutional:access:") && forms[0].submit === "Registrar concessão", "um formulário, ação Registrar concessão");
ok(forms[0].fields.map((f) => f.name).join("|") === "Papel|Escopo|Início|Expiração|Situação|Justificativa", "campos do domínio preservados");
ok(!forms[0].fields.some((f) => /módulo|permiss/i.test(f.name)), "sem matriz de permissões");
assert.match(forms[0].validate({ Início: "2026-09-30", Expiração: "2026-09-01" }), /expiração/); n++;
assert.match(forms[0].validate({ Início: "2026-09-01", Expiração: "2026-09-30" }), /destinatário/); n++;

// Situação temporal pela data de referência (14/09/2026).
const ph = (x) => o.concessionPhase(x);
ok(ph({ Situação: "Ativo", Início: "2026-09-20", Expiração: "2026-10-01" }) === "Programada", "início futuro: programada");
ok(ph({ Situação: "Ativo", Início: "2026-09-01", Expiração: "2026-09-14" }) === "Em vigor", "término na data de referência: em vigor");
ok(ph({ Situação: "Ativo", Início: "2026-09-01", Expiração: "2026-09-13" }) === "Encerrada", "término passado: encerrada");
ok(ph({ Situação: "Revogado", Início: "2026-09-01", Expiração: "2026-12-01" }) === "Encerrada" && ph({ Situação: "Encerrado", Início: "2026-09-20", Expiração: "2026-12-01" }) === "Encerrada", "Revogado ou Encerrado registrados: encerrada");
ok(ph({ Situação: "Ativo", Início: "2026-09-01" }) === "Em vigor" && o.noEnd({ Início: "2026-09-01" }), "sem término: em vigor com aviso, não permanente");
const realNow = Date.now; Date.now = () => Date.parse("2026-12-31T12:00:00Z");
ok(ph({ Situação: "Ativo", Início: "2026-09-01", Expiração: "2026-09-30" }) === "Em vigor", "relógio do processo não afeta a situação");
Date.now = realNow;

// Registro e versões em estado em memória.
const SAVE = { Papel: "Professor substituto", Escopo: "ESCOPO QA", Início: "2026-09-10", Expiração: "2026-09-20", Situação: "Ativo", Justificativa: "JUSTIFICATIVA RESTRITA D03 QA" };
const before = structuredClone(state);
const { saveRecord } = load("src/features/institutional/shared.tsx");
state = saveRecord(state, "access:Prof. Teste QA", SAVE, AUTHOR, undefined);
ok(state.institutional["access:Prof. Teste QA"].version === 1 && state.institutional["access:Prof. Teste QA"].author === AUTHOR, "registro v1 com autoria da Direção");
ok(JSON.stringify(state.coordination || {}) === JSON.stringify(before.coordination || {}) && JSON.stringify(state.supports) === JSON.stringify(before.supports) && JSON.stringify(state.professor) === JSON.stringify(before.professor), "registro não toca transições, pedidos nem professor");
ok(state.institutional.audit[0].key === "access:Prof. Teste QA", "evento na auditoria (D-04)");
h = render();
ok(h.includes('data-concession="Prof. Teste QA"') && h.includes("Em vigor (1)") && h.includes("ESCOPO QA"), "lista com a concessão e a situação");
state = saveRecord(state, "access:Prof. Teste QA", { ...SAVE, Situação: "Encerrado" }, AUTHOR, state.institutional["access:Prof. Teste QA"]);
const rec = state.institutional["access:Prof. Teste QA"];
ok(rec.version === 2 && rec.previous.version === 1 && rec.previous.Situação === "Ativo" && rec.previous.author === AUTHOR, "nova versão preserva a anterior");
ok(o.concessions(state)[0].versions.length === 2 && ph(rec) === "Encerrada", "encerramento por nova versão (operação existente)");
h = render();
ok(h.includes("Encerradas (1)") && h.includes("Em vigor (0)"), "contagens atualizadas");
state.institutional["access:Sem Autor QA"] = { Papel: "Apoio autorizado", Escopo: "x", Início: "2026-09-01", Expiração: "2026-09-30", Situação: "Ativo", Justificativa: "y", version: 1 };
h = render();
ok(h.includes("Registro: Autoria não informada"), "AUD-22: autoria ausente declarada");
const { currentTeacher } = load("src/domain/people.ts");
const { people } = load("src/data/catalog.ts");
ok(people.every((p) => currentTeacher(state, p) === currentTeacher(before, p)), "titularidade inalterada em todas as Jornadas");
console.log(`D-03: ${n} verificações (estados vazios, campos, validações, vigência, versões, autoria e titularidade).`);
