let sessaoTeste = null;
// D-01 Visão Institucional: leituras de domain/institutional-overview.ts e a
// tela renderizada em React (sem navegador), com a base e com um estado em
// memória (pedido de prioridade alta, pedido vencido, troca definitiva
// programada, substituição em vigor, revisão Singular alcançada). Confere que
// a D-01 não grava, não mostra conteúdo restrito nem dados do Stitch sem
// fonte, que a substituição não aparece como troca de titularidade e que o
// shell da Direção oferece "Acessar Coordenação" com acting=direcao.
// F2 (10/12/2026, autorizado pelo responsável): a D-01 lê `GET
// /api/direcao/visao/`; aqui, a API simulada (tools/api-simulada-direcao.cjs)
// calcula a visão com as mesmas funções de institutional-overview.ts sobre o
// estado. Nenhuma asserção mudou.
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript"), assert = require("node:assert/strict");
const React = require("react"), { renderToStaticMarkup } = require("react-dom/server");
const fixture = require("../src/data/legacy-v18.json");
let state = structuredClone(fixture.integrated);
let pathname = "/direcao/d-01/";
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
    if (n === "next/navigation") return { useSearchParams: () => new URLSearchParams(), usePathname: () => pathname, useRouter: () => ({ push() {}, back() {} }) };
    if (n === "next/link") return { __esModule: true, default: ({ children, ...p }) => React.createElement("a", p, children) };
    if (n.includes("infrastructure/portal-provider")) return { usePortal: () => ({ state, update: () => { throw Error("D-01 não grava"); }, notice() {} }) };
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
const api = require("./api-simulada-direcao.cjs").criarApiDirecao({ load, getState: () => state, setState: (x) => { state = x; }, autor: "Priscilla · Direção (demonstração)" });
const apiPortal = {
  // BC-X-01 (20/12/2026, autorizado pelo responsável): sessão fixada por trecho.
  useLeitura: (p) => ({ dados: p ? (p === "/api/sessao/" && sessaoTeste ? sessaoTeste : api.ler(p)) : undefined, erro: "", carregando: false, recarregar() {} }),
  lerApi: async (p) => api.ler(p),
  enviarApi: async () => { throw Error("D-01 não grava"); },
  novaChave: () => "chave-verificador",
  ErroApi: Error,
};
let n = 0;
const ok = (c, msg) => { assert.ok(c, msg); n++; };
const o = load("src/domain/institutional-overview.ts");
const { DirectionHome } = load("src/features/institutional/direction-home.tsx");
const { PortalShell } = load("src/components/templates/portal-shell.tsx");
const { today } = load("src/domain/records.ts");
const html = () => renderToStaticMarkup(React.createElement(DirectionHome));
const shell = (profile, screen) => renderToStaticMarkup(React.createElement(PortalShell, { profile, screen, title: "t", customHeading: true }, null));

// Base
ok(today === "2026-09-14", "data de referência do protótipo");
const pano = o.panorama(state);
ok(pano.journeys === 20 && pano.persons === 19 && pano.testRecords === 9, "panorama da base: 20 Jornadas, 19 pessoas, 9 registros de teste");
ok(o.attentionItems(state).length === 0, "base: nenhuma situação");
let h = html();
ok(h.includes("Nenhuma situação institucional exige acompanhamento nesta seleção."), "base: estado vazio");
ok(h.includes("Sesc Cajuína") && h.includes("9 a 11 de outubro de 2026"), "Recital do domínio");
for (const f of ["Teatro Carlos Gomes", "148", "Helena Albuquerque", "Sessão Diretiva", "Protocolo de Deliberação", "%", "Exportar"])
  ok(!h.includes(f), "sem dado do Stitch sem fonte: " + f);

// Estado em memória
const before = structuredClone(state);
state = structuredClone(state);
state.supports = [
  { ...state.supports[0], id: "q-alta", coordPriority: "Alta", deadline: "2026-09-30", state: "Em acompanhamento", context: "CONTEXTO RESTRITO QA" },
  { ...state.supports[0], id: "q-vencido", coordPriority: "Regular", deadline: "2026-09-01", state: "Aguardando orientação", context: "CONTEXTO RESTRITO QA 2" },
  { ...state.supports[0], id: "q-regular", coordPriority: "Regular", deadline: "2026-09-30", state: "Em acompanhamento" },
  { ...state.supports[0], id: "q-fechado", coordPriority: "Urgente", deadline: "2026-09-01", state: "Concluído" },
];
state.coordination = { ...(state.coordination || {}), transitions: [
  { id: "t1", type: "Troca definitiva", pid: "caio-g", teacher: "Prof. Novo QA", previous: "Prof(a) Marina Alves", start: "2026-09-20", end: "" },
  { id: "t2", type: "Substituição pontual", pid: "ana-v", teacher: "Prof. Substituto QA", previous: "Prof(a) Marina Alves", start: "2026-09-10", end: "2026-09-20" },
  { id: "t3", type: "Substituição pontual", pid: "bruno-v", teacher: "Prof. Antigo QA", start: "2026-08-01", end: "2026-08-10" },
  { id: "t4", type: "Troca definitiva", pid: "lia-t", teacher: "Prof. Efetivado QA", start: "2026-09-01", end: "" },
] };
state.professor = { ...state.professor, singular: { ...state.professor.singular, "davi-v": { active: true, review: "2026-09-01", focus: "FOCO RESTRITO QA" } } };
state.institutional = { "decision:q-alta": { at: "2026-09-12T10:00:00Z", author: "Priscilla · Direção (demonstração)", "Decisão e justificativa": "JUSTIFICATIVA RESTRITA QA" } };
const items = o.attentionItems(state);
ok(items.map((i) => i.id).join() === "support-q-alta,support-q-vencido,transition-t1,transition-t2,singular-davi-v", "atenção: ordem e seleção " + items.map((i) => i.id));
ok(!items.some((i) => i.id.includes("q-regular") || i.id.includes("q-fechado") || i.id.includes("t3") || i.id.includes("t4")), "fora da atenção: regular no prazo, concluído, substituição encerrada, troca já efetivada");
ok(items[0].decision.startsWith("Decisão institucional registrada em 12/09/2026") && items[1].decision === "Sem decisão institucional registrada", "situação da decisão da D-02");
const sub = items.find((i) => i.id === "transition-t2"), def = items.find((i) => i.id === "transition-t1");
ok(sub.status === "Em vigor" && sub.responsible.startsWith("Substituto:") && sub.responsible.includes("titular mantido") && !sub.responsible.includes("Titularidade"), "substituição não transfere titularidade");
ok(def.status === "Programada" && def.responsible === "Titularidade: Prof(a) Marina Alves → Prof. Novo QA" && def.milestone === "Início em 20/09/2026", "troca definitiva programada");
ok(items.every((i) => i.screen === "D-02" || /^C-/.test(i.screen)), "encaminhamento por competência");
ok(o.decisionCount(state) === 1, "contagem de decisões");
h = html();
for (const f of ["CONTEXTO RESTRITO QA", "JUSTIFICATIVA RESTRITA QA", "FOCO RESTRITO QA"]) ok(!h.includes(f), "sem conteúdo restrito: " + f);
const coordLinks = [...h.matchAll(/href="([^"]*\/coordenacao\/[^"]*)"/g)].map((x) => x[1]);
ok(h.includes("/direcao/d-02/?s=q-alta") && coordLinks.length >= 6 && coordLinks.every((x) => x.includes("acting=direcao")), "links: D-02 e Coordenação sempre com acting=direcao");
ok((h.match(/class="di-att"/g) || []).length === 5, "cinco cartões renderizados");
state = before;

// Shell da Direção
const d = shell("direcao", "D-01");
ok(d.includes('href="/coordenacao/inicio/?acting=direcao"') || d.includes("/coordenacao/inicio/?acting=direcao"), "Acessar Coordenação com acting=direcao");
ok(d.includes("Acessar Coordenação") && d.includes("Mantém a autoria da Direção"), "rótulo e aviso da transição");
ok(d.includes("/direcao/d-05/"), "D-05 preservada no menu");
ok(!d.includes("/professor/"), "Direção não assume Professor");
// BC-X-05 (20/12/2026, autorizado pelo responsável): rótulo neutro, sem pessoa de demonstração.
const dPessoa = d.slice(d.indexOf('class="ds-person')).slice(0, 800);
ok(dPessoa.includes("Direção") && !dPessoa.includes("demonstração"), "barra lateral da Direção sem pessoa de demonstração");
pathname = "/coordenacao/inicio/";
sessaoTeste = { autenticado: true, competencias: ["coordenacao"] };
const c = shell("coordenacao", "C-01");
ok(!c.includes("/direcao/") && !c.includes("Acessar Coordenação"), "shell da Coordenação sem Direção");
// BC-X-01: a conta da Direção, na Coordenação, volta pela barra lateral.
sessaoTeste = { autenticado: true, competencias: ["direcao"] };
const cd = shell("coordenacao", "C-01");
ok(cd.includes("Voltar à Direção") && cd.includes("/direcao/d-01/") && !cd.includes("Acessar Coordenação"), "conta da Direção volta pela barra lateral da Coordenação");
sessaoTeste = null;
console.log(`D-01: ${n} verificações (base, estado em memória e shell da Direção).`);
