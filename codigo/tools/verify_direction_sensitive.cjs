// D-02 Situações Sensíveis: tela renderizada em React (sem navegador) e o
// mesmo onSave que o formulário usa. Confere estados vazios, recorte de
// leitura (regra da D-01), detalhe, registros relacionados sem conteúdo
// restrito, decisão vinculada só à situação selecionada, versões preservadas,
// autoria da Direção demonstrativa e "Autoria não informada" (AUD-22).
// F2 (10/12/2026, autorizado pelo responsável): a D-02 lê e grava no servidor;
// aqui, a API simulada (tools/api-simulada-direcao.cjs) projeta o mesmo estado
// e grava com as mesmas funções de domínio do servidor. A gravação passa a
// ser `onSubmit` (assíncrona); as asserções sobre o estado não mudaram.
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript"), assert = require("node:assert/strict");
const React = require("react"), { renderToStaticMarkup } = require("react-dom/server");
const fixture = require("../src/data/legacy-v18.json");
let state = structuredClone(fixture.integrated);
let pathname = "/direcao/d-02/";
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
    if (n.includes("infrastructure/portal-provider")) return { usePortal: () => ({ state, update: (fn) => { state = fn(state); }, notice() {} }) };
    if (n.includes("organisms/record-form")) return { RecordForm: (p) => { forms.push(p); return React.createElement("form", null, p.fields.map((f) => React.createElement("label", { key: f.name }, f.label))); } };
    if (n.includes("infrastructure/use-route-position")) return { useRoutePosition() {} };
    if (n.includes("infrastructure/api-portal")) return apiPortal;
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
const AUTHOR = "Priscilla · Direção (demonstração)";
const api = require("./api-simulada-direcao.cjs").criarApiDirecao({ load, getState: () => state, setState: (x) => { state = x; }, autor: AUTHOR });
const apiPortal = {
  useLeitura: (p) => ({ dados: p ? api.ler(p) : undefined, erro: "", carregando: false, recarregar() {} }),
  lerApi: async (p) => api.ler(p),
  enviarApi: async (p, corpo) => api.enviar(p, corpo),
  novaChave: () => "chave-verificador",
  ErroApi: Error,
};
let n = 0;
const ok = (c, msg) => { assert.ok(c, msg); n++; };
const { DirectionSensitive } = load("src/features/institutional/direction-sensitive.tsx");
const render = (s) => { params = new URLSearchParams(s ? { s } : {}); forms = []; return renderToStaticMarkup(React.createElement(DirectionSensitive)); };

// Base: recorte padrão vazio, sem seleção.
let h = render();
ok(h.includes("Nenhuma situação nesta seleção") && h.includes("Não há situações institucionais correspondentes aos filtros utilizados."), "base: estado vazio da lista");
ok(h.includes("Selecione uma situação") && h.includes("Consulte seu contexto, seus encaminhamentos e seu histórico."), "base: estado vazio do detalhe");
ok(h.includes("Todos os pedidos (1)") && h.includes("Atenção institucional (0)"), "base: recortes com contagens reais");
for (const f of ["#SIT", "Homologado", "Ativo para deliberação", "Helena Albuquerque", "sincronizad", "Solicitar parecer", "anotações preliminares", "Sessão segura", "Sigilo garantido", "Exportar"])
  ok(!h.includes(f), "sem termo do Stitch sem fonte: " + f);

// Estado em memória.
const s0 = state.supports[0];
state = structuredClone(state);
state.supports = [
  { ...s0, id: "q-alta", person: "helena-v", coordPriority: "Alta", deadline: "2026-09-30", state: "Em acompanhamento", context: "CONTEXTO DO PEDIDO QA",
    log: [{ text: "Pedido registrado", at: "2026-09-01T12:00:00Z", author: "Prof(a) Marina Alves", kind: "request" },
          { text: "NOTA INTERNA COORDENACAO QA", at: "2026-09-02T12:00:00Z", author: "Coordenação", internal: true, kind: "decision-record" },
          { text: "Movimentação sem autor QA", at: "2026-09-03T12:00:00Z", author: "", kind: "decision" }] },
  { ...s0, id: "q-vencido", person: "caio-g", coordPriority: "Regular", deadline: "2026-09-01", state: "Aguardando orientação", log: [{ text: "x", at: "2026-08-20T12:00:00Z", author: "Prof(a) Marina Alves", kind: "request" }] },
  { ...s0, id: "q-regular", person: "ana-v", coordPriority: "Regular", deadline: "2026-09-30", state: "Em acompanhamento" },
  { ...s0, id: "q-fechado", person: "bruno-v", coordPriority: "Urgente", deadline: "2026-09-01", state: "Concluído" },
];
state.professor = { ...state.professor, singular: { ...state.professor.singular, "helena-v": { active: true, review: "2026-10-01", focus: "FOCO RESTRITO SINGULAR QA", barrier: "BARREIRA RESTRITA QA" } } };
h = render();
ok((h.match(/data-support="/g) || []).length === 2 && h.includes('data-support="q-alta"') && h.includes('data-support="q-vencido"'), "lista: só os pedidos do recorte (alta e vencido)");
ok(!h.includes('data-support="q-regular"') && !h.includes('data-support="q-fechado"'), "lista: regular no prazo e encerrado fora do recorte padrão");
ok(h.includes("Todos os pedidos (4)") && h.includes("Com decisão registrada (0)"), "contagens dos recortes");

// Detalhe e registros relacionados.
h = render("q-alta");
ok(h.includes("CONTEXTO DO PEDIDO QA") && h.includes("Helena Duarte"), "detalhe do registro selecionado");
ok(!h.includes("NOTA INTERNA COORDENACAO QA") && h.includes("registro interno da Coordenação não é exibido"), "registro interno da Coordenação fora da tela, só a contagem");
ok(!h.includes("FOCO RESTRITO SINGULAR QA") && !h.includes("BARREIRA RESTRITA QA") && h.includes("Acompanhamento Singular ativo (C-11)"), "Singular: só o vínculo, sem campos restritos");
ok(h.includes("Autoria não informada"), "AUD-22: autoria ausente declarada, sem nome fixo");
ok(h.includes("/coordenacao/pedido/?j=helena-v&amp;s=q-alta&amp;acting=direcao"), "C-03 com acting=direcao");
ok(forms.length === 1 && forms[0].id === "institutional:decision:q-alta:", "um único formulário: a decisão da situação selecionada");
ok(forms[0].fields.map((f) => f.name).join("|") === "Decisão e justificativa|Responsável pela continuidade|Próxima revisão|Providência solicitada à Coordenação|Compartilhamento|Orientação compartilhável", "campos do domínio preservados");

(async () => {
// Decisão 1: só equipe autorizada.
const supportsBefore = JSON.stringify(state.supports);
await forms[0].onSubmit({ "Decisão e justificativa": "FUNDAMENTACAO RESTRITA V1", "Responsável pela continuidade": "Coordenação", "Próxima revisão": "2026-09-30", Compartilhamento: "Somente equipe autorizada", "Orientação compartilhável": "" });
let rec = state.institutional["decision:q-alta"];
ok(rec.version === 1 && rec.author === AUTHOR && rec.at, "decisão v1 com autoria da Direção e carimbo");
ok(JSON.stringify(state.supports) === supportsBefore, "decisão restrita não altera nenhum pedido");
ok(!state.institutional["decision:q-vencido"], "outra situação não recebe decisão");
ok(state.institutional.audit.length >= 1 && state.institutional.audit[0].key === "decision:q-alta", "auditoria (D-04) recebe o evento");
const staleForm = forms[0];

// Decisão 2: orientação específica, nova versão.
h = render("q-alta");
ok(forms[0].id === "institutional:decision:q-alta:1" && h.includes("Versão 1"), "formulário da próxima versão");
await forms[0].onSubmit({ "Decisão e justificativa": "FUNDAMENTACAO RESTRITA V2", "Responsável pela continuidade": "Coordenação", "Próxima revisão": "2026-10-15", Compartilhamento: "Orientação específica ao professor", "Orientação compartilhável": "ORIENTACAO COMPARTILHAVEL QA" });
rec = state.institutional["decision:q-alta"];
ok(rec.version === 2 && rec.previous.version === 1 && rec.previous["Decisão e justificativa"] === "FUNDAMENTACAO RESTRITA V1" && rec.previous.author === AUTHOR, "v2 preserva v1 com autoria e data originais");
const target = state.supports.find((x) => x.id === "q-alta");
ok(target.log.at(-1).kind === "orientation" && target.log.at(-1).author === AUTHOR && target.log.at(-1).text === "ORIENTACAO COMPARTILHAVEL QA", "orientação compartilhável entra no histórico do pedido como Direção");
ok(target.log.length === 4 && target.log[0].author === "Prof(a) Marina Alves", "histórico anterior do pedido preservado");
ok(state.supports.filter((x) => x.id !== "q-alta").every((x) => JSON.stringify(x) === JSON.stringify(JSON.parse(supportsBefore).find((y) => y.id === x.id))), "demais pedidos inalterados");
ok(!JSON.stringify(state.supports).includes("FUNDAMENTACAO RESTRITA"), "fundamentação não vai para o pedido (área do professor)");
await assert.rejects(staleForm.onSubmit({}), /mudou/); n++;
await assert.rejects(forms[0].onSubmit({ Compartilhamento: "Orientação específica ao professor", "Orientação compartilhável": " " }), /mudou|orientação/); n++;

h = render("q-alta");
ok(h.includes("Versão 2") && h.includes("Decisão institucional · versão 2") && h.includes("Decisão institucional · versão 1"), "histórico com as duas versões");
ok(h.includes("ORIENTACAO COMPARTILHAVEL QA") && h.includes("15/10/2026"), "encaminhamentos da decisão vigente");
ok(h.includes("Com decisão registrada (1)"), "recorte com decisão registrada");
console.log(`D-02: ${n} verificações (estados vazios, recorte, detalhe, decisão, versões, autoria e restritos).`);
})().catch((e) => { console.error(e); process.exit(1); });
