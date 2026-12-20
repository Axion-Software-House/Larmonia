// D-04 Auditoria Institucional e AUD-22: leitura das duas fontes existentes
// (registros institucionais versionados e eventos pedagógicos), versões e
// alterações, autoria preservada ou "Autoria não informada", conteúdo restrito
// fora da lista, formação só com metadados, nenhuma exportação ou edição, e
// os pontos de autoria corrigidos (C-02/C-03, experiências, P-03, chamados,
// C-08). Renderização em React, sem navegador.
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript"), assert = require("node:assert/strict");
const React = require("react"), { renderToStaticMarkup } = require("react-dom/server");
const fixture = require("../src/data/legacy-v18.json");
let state = structuredClone(fixture.integrated);
let pathname = "/direcao/d-04/";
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
// F2 (10/12/2026, autorizado pelo responsável): a D-04 lê `GET
// /api/direcao/auditoria/` (decisões e configurações versionadas e eventos
// referenciais da auditoria central); aqui, a API simulada projeta o estado
// como o servidor (tools/api-simulada-direcao.cjs). As verificações de
// domínio (`auditEntries`) não mudaram; as de tela seguem as fontes do servidor.
const api = require("./api-simulada-direcao.cjs").criarApiDirecao({ load, getState: () => state, setState: (x) => { state = x; }, autor: "Priscilla · Direção (demonstração)" });
const apiPortal = {
  useLeitura: (p) => ({ dados: p ? api.ler(p) : undefined, erro: "", carregando: false, recarregar() {} }),
  lerApi: async (p) => api.ler(p),
  enviarApi: async () => { throw Error("D-04 não grava"); },
  novaChave: () => "chave-verificador",
  ErroApi: Error,
};
let n = 0;
const ok = (c, msg) => { assert.ok(c, msg); n++; };
const { DirectionAudit } = load("src/features/institutional/direction-audit.tsx");
const o = load("src/domain/institutional-overview.ts");
const { saveRecord } = load("src/features/institutional/shared.tsx");
const { requester } = load("src/features/coordenacao/overview.tsx");
const R = load("src/domain/records.ts");
const render = () => { forms = []; return renderToStaticMarkup(React.createElement(DirectionAudit)); };
const split = (h) => { const i = h.indexOf('class="dg-detail"'); return [h.slice(0, i), h.slice(i)]; };
const DIR = "Priscilla · Direção (demonstração)";

// Base: sem registros (F2: sem pedidos nem Singular, que a auditoria central do servidor também lista).
const base0 = state;
state = { ...state, supports: [], professor: { ...state.professor, singular: {} } };
let h = render();
state = base0;
ok(h.includes("Nenhum registro nesta seleção") && h.includes("Selecione um registro"), "base: estados vazios");
// F2: o aviso deixou de ser "demonstrativo"; a consulta é do servidor.
ok(h.includes("Consulta dos registros versionados da Direção e dos eventos da auditoria central do servidor (ato, autoria e data, sem conteúdo). Nada é gravado nesta tela."), "aviso da consulta no servidor");
for (const f of ["Exportar", "PDF", "#REG", "Homologad", "Histórico Seguro", "Integridade de Registros", "Rastreamento", "Auditabilidade", "auditados", "Sessão de Governança", "Autoria Efetiva", "certificad", "imutável garantid"])
  ok(!h.toLowerCase().includes(f.toLowerCase()), "sem termo sem fonte, de certificação ou exportação: " + f);
ok(forms.length === 0 && !h.includes("<form"), "D-04 sem formulário nem operação de edição");

// Registros com e sem autor, versões, restritos e formação.
const s0 = structuredClone(state);
state = structuredClone(state);
const sup = state.supports[0];
state = saveRecord(state, "decision:" + sup.id, { "Decisão e justificativa": "FUNDAMENTACAO RESTRITA V1", "Responsável pela continuidade": "Coordenação", "Próxima revisão": "2026-09-30", Compartilhamento: "Somente equipe autorizada", "Orientação compartilhável": "" }, DIR, undefined);
const v1 = state.institutional["decision:" + sup.id];
state = saveRecord(state, "decision:" + sup.id, { ...v1, "Decisão e justificativa": "FUNDAMENTACAO RESTRITA V2", "Próxima revisão": "2026-10-15" }, DIR, v1);
state = saveRecord(state, "access:Prof. QA", { Papel: "Apoio autorizado", Escopo: "ESCOPO QA", Início: "2026-09-10", Expiração: "2026-09-20", Situação: "Ativo", Justificativa: "JUSTIFICATIVA RESTRITA D03" }, DIR, undefined);
state = saveRecord(state, "reflection:qa", { "Minha reflexão": "REFLEXAO PESSOAL QA" }, "Prof(a) Marina Alves", undefined);
state.institutional["settings"] = { "Revisão da jornada": "Mensal", version: 1, at: "2026-09-01T10:00:00Z" };
state = { ...state, events: [{ id: "ev-sem-autor", title: "Registro de aula salvo", text: "FOCO DA AULA QA", members: ["helena-v"], at: "2026-09-02T10:00:00Z", author: "" }, ...state.events] };
const audit0 = JSON.stringify(state.institutional.audit);
const all = o.auditEntries(state);
const dec = all.filter((e) => e.key === "decision:" + sup.id);
ok(dec.length === 2 && dec.every((e) => e.author === DIR) && dec[0].version === 2 && dec[0].isCurrent && !dec[1].isCurrent, "decisão D-02: duas versões com autoria da Direção");
ok(o.changedFields(dec[0].record, dec[0].previous).map((c) => c.field).sort().join("|") === "Decisão e justificativa|Próxima revisão", "alterações entre versões");
ok(dec[1].previous && !Object.keys(dec[1].previous).length, "versão 1 é o registro original");
const acc = all.find((e) => e.key === "access:Prof. QA");
ok(acc && acc.author === DIR && acc.origin.restrictedFields.includes("Justificativa"), "concessão D-03 com autoria e campo restrito");
const set = all.find((e) => e.key === "settings");
ok(set && set.author === "", "registro sem autor: autoria vazia preservada");
const ev = all.find((e) => e.id === "evento:ev-sem-autor");
ok(ev && ev.source === "evento" && ev.versions === 0 && ev.author === "", "evento simples sem versões e sem autor");
ok(all.find((e) => e.key === "reflection:qa").origin.content === "metadata", "formação: só metadados (E1)");
ok(!all.some((e) => e.key === "audit"), "institutional.audit não é listado de novo (sem duplicar)");
ok(all.filter((e) => e.source === "registro").length === 5 && all.filter((e) => e.source === "evento").length === 1, "duas fontes, sem terceira");
ok(all.every((e, i) => !i || all[i - 1].at >= e.at), "ordem cronológica decrescente");

h = render();
const [listHtml, detailHtml] = split(h);
// F2: na tela, só as fontes do servidor: decisões (2), configuração (1),
// eventos pedagógicos (1) e eventos centrais do pedido e do Singular; a
// concessão (D-03) e a formação ficam no domínio, conferidas acima.
const centrais = load("src/domain/central-audit.ts").centralAuditEvents(state);
ok(h.includes(`${4 + centrais.length} registros nesta consulta`), "contagem dos registros");
ok(!listHtml.includes("FUNDAMENTACAO RESTRITA") && !listHtml.includes("JUSTIFICATIVA RESTRITA") && !listHtml.includes("FOCO DA AULA QA") && !h.includes("REFLEXAO PESSOAL QA"), "lista sem conteúdo restrito; formação nunca exibida");
ok(listHtml.includes("Autoria não informada"), "lista: autoria ausente declarada");
ok((listHtml.match(/Autoria não informada/g) || []).length === 2 + centrais.filter((e) => !e.author).length, "os registros sem autor (configuração e evento) aparecem como Autoria não informada, sem nome atribuído");
ok(forms.length === 0, "nenhum formulário");
ok(JSON.stringify(state.institutional.audit) === audit0, "consulta não grava");

// Autoria nos pontos corrigidos do AUD-22.
ok(requester(state, { ...sup, log: [{ text: "x", at: "2026-09-01", author: "Coordenação", kind: "decision" }] }) === "Autoria não informada", "C-02/C-03: pedido sem registro de pedido não presume o titular");
ok(requester(state, { ...sup, log: [{ text: "x", at: "2026-09-01", author: "Prof. Autor QA", kind: "request" }] }) === "Prof. Autor QA", "C-02/C-03: autor registrado preservado");
const ev2 = R.event(state, "Decisão da experiência", "x", ["helena-v"], "Coordenação").events[0];
ok(ev2.author === "Coordenação", "evento aceita o autor de quem age");
const src = fs.readFileSync("src/features/professor/experiences.tsx", "utf8");
const indSrv = fs.readFileSync("src/server/servicos/coordenacao/indicacoes.ts", "utf8");
ok(src.includes("/api/coordenacao/indicacoes/${str(i.id)}/decisao/") && !src.includes('"Decisão da experiência"') && indSrv.includes("sessao?.profissionalId"), "decisão de experiência envia para o servidor (atuacao) e grava autoria pela sessão");
ok(!fs.readFileSync("src/features/professor/journey.tsx", "utf8").includes('|| "Prof(a) Marina Alves"'), "P-03 sem nome fixo na indicação");
ok(!fs.readFileSync("src/features/institutional/technical-support.tsx", "utf8").includes('str(t.author) || "Prof(a) Marina Alves"'), "chamado sem nome fixo");
ok(!fs.readFileSync("src/features/coordenacao/levelings-view.tsx", "utf8").includes("author || teacherOf(state, p)"), "C-08 sem titular como reserva de autoria");
const subst = fs.readFileSync("src/features/professor/substitution-view.tsx", "utf8");
// F2 (09/12/2026, autorizado pelo responsável): o substituto vem do servidor (responsável pela aula na data).
const lessonSrc = fs.readFileSync("src/features/professor/records.tsx", "utf8");
ok(/substitute=\{r\.responsavelNome/.test(lessonSrc) && !/(^|[^.\w])author\b/m.test(subst.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")) && subst.includes("(você)"), "P-10: substituto registrado pelo servidor e identidade atuante (você), sem nome fixo (ponto 7)");
state = s0;
console.log(`D-04: ${n} verificações (fontes, versões, alterações, autoria, restritos, formação, sem exportação e AUD-22).`);
