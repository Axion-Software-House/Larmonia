// Fase 0 · Harness de testes: carrega os módulos TS/TSX do protótipo (transpilação
// em memória, como em tools/verify_native_routes.cjs), renderiza telas em React no
// servidor e captura os formulários (RecordForm) e diálogos para chamar os
// callbacks reais de gravação. Dados fictícios (src/data/legacy-v18.json).
// Não é QA de navegador e não comprova autorização no servidor (não há servidor).
// F2 (09/12/2026): telas ligadas ao servidor leem respostas fictícias de `h.api`
// (rota → resposta, ou { __erro: { mensagem, codigo } }); `enviarApi` registra o
// envio em `h.sent` e simula a recusa do servidor por `h.apiErrors[rota]`. As
// regras em si são testadas no servidor (tests/fase1). `h.hoje` fixa a data do
// servidor (padrão: undefined, como na renderização sem navegador).
// F2 (10/12/2026): `h.usarApiDirecao(autor)` liga a API simulada da Direção
// (tools/api-simulada-direcao.cjs), que projeta `h.state` como o servidor e
// grava com as mesmas funções de domínio; `h.api` continua valendo antes dela.
// F2 (11/12/2026): `h.usarApiAtendimentoTecnico(autor)` faz o mesmo para a
// A-01, a Área Técnica e os chamados (tools/api-simulada-atendimento-tecnico.cjs).
"use strict";
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript");
const ROOT = path.resolve(__dirname, "..", "..");
const React = require(path.join(ROOT, "node_modules/react"));
const { renderToStaticMarkup } = require(path.join(ROOT, "node_modules/react-dom/server"));
const fixture = require(path.join(ROOT, "src/data/legacy-v18.json"));

function createHarness() {
  const h = {
    state: structuredClone(fixture.integrated),
    forms: [], dialogs: [], params: new URLSearchParams(), pathname: "/",
    drafts: {}, forceTrue: false, forceEditing: null, buttons: [],
    api: {}, apiErrors: {}, sent: [], hoje: undefined, chaves: 0,
  };
  const rota = (p) => {
    const k = Object.prototype.hasOwnProperty.call(h.api, p)
      ? p
      : Object.keys(h.api)
          .filter((x) => p.startsWith(x))
          .sort((a, b) => b.length - a.length)[0];
    return k === undefined ? undefined : h.api[k];
  };
  const apiPortal = {
    useLeitura: (p) => {
      let r = p ? rota(p) : undefined;
      if (r === undefined && p && h.apiDinamica) r = h.apiDinamica.ler(p);
      const erro = r && r.__erro;
      return {
        dados: r === undefined || erro ? undefined : r,
        erro: erro ? erro.mensagem : "",
        codigo: erro ? erro.codigo : undefined,
        carregando: false,
        recarregar() {},
      };
    },
    lerApi: async (p) => {
      const r = rota(p);
      return r === undefined && h.apiDinamica ? h.apiDinamica.ler(p) : r;
    },
    enviarApi: async (p, corpo) => {
      h.sent.push({ p, corpo });
      const e = h.apiErrors[p];
      if (e) {
        const err = new Error(e.mensagem);
        err.codigo = e.codigo;
        throw err;
      }
      if (h.apiDinamica && h.apiDinamica.trata(p)) return h.apiDinamica.enviar(p, corpo);
      return { repetida: false };
    },
    novaChave: () => "chave-" + ++h.chaves,
    ErroApi: Error,
  };
  const cache = new Map();
  function load(rel) {
    let file = path.isAbsolute(rel) ? rel : path.resolve(ROOT, rel);
    if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
    if (cache.has(file)) return cache.get(file).exports;
    const m = { exports: {} };
    cache.set(file, m);
    const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const req = (n) => {
      if (n === "react") return { ...React, useState: (init) => React.useState(h.forceTrue && init === false ? true : h.forceEditing !== null && init === null ? h.forceEditing : init) };
      if (n === "next/navigation") return { useSearchParams: () => h.params, usePathname: () => h.pathname, useRouter: () => ({ push() {}, back() {}, replace() {} }) };
      if (n === "next/link") return { __esModule: true, default: ({ children, ...p }) => React.createElement("a", p, children) };
      if (n.includes("infrastructure/portal-provider")) return { usePortal: () => ({ state: h.state, update: (fn) => { h.state = fn(h.state); }, notice() {} }) };
      if (n.includes("atoms/button")) return { Button: (p) => { h.buttons.push(p); return React.createElement("button", null, p.children); } };
      if (n.includes("organisms/confirm-dialog")) return { ConfirmDialog: (p) => { h.dialogs.push(p); return React.createElement("section", null, p.title, p.children); } };
      if (n.includes("organisms/record-form")) return { RecordForm: (p) => { h.forms.push(p); return React.createElement("form", null, (p.fields || []).map((f) => React.createElement("label", { key: f.name }, f.label))); } };
      if (n.includes("infrastructure/api-portal")) return apiPortal;
      if (n.includes("infrastructure/hora-servidor")) {
        const real = load(path.resolve(ROOT, "src/infrastructure/hora-servidor.ts"));
        return { ...real, useHojeServidor: () => h.hoje };
      }
      if (n.includes("infrastructure/use-draft")) return { useDraft: (k, init) => ({ value: h.drafts[k] || init, save() {}, clear() {}, ready: true, error: "" }) };
      if (n.startsWith("@/") || n.startsWith(".")) {
        let f = n.startsWith("@/") ? path.resolve(ROOT, "src", n.slice(2)) : path.resolve(path.dirname(file), n);
        if (!path.extname(f)) f = [".ts", ".tsx", ".json"].map((x) => f + x).find((x) => fs.existsSync(x));
        return load(f);
      }
      return require(path.join(ROOT, "node_modules", n));
    };
    Function("require", "module", "exports", js)(req, m, m.exports);
    return m.exports;
  }
  h.load = load;
  h.usarApiDirecao = (autor) => {
    const { criarApiDirecao } = require(path.join(ROOT, "tools/api-simulada-direcao.cjs"));
    const prev = h.apiDinamica;
    const dir = criarApiDirecao({ load, getState: () => h.state, setState: (x) => { h.state = x; }, autor });
    h.apiDinamica = prev
      ? {
          ler: (p) => { const r = dir.ler(p); return r !== undefined ? r : prev.ler(p); },
          trata: (p) => dir.trata(p) || prev.trata(p),
          enviar: (p, c) => (dir.trata(p) ? dir.enviar(p, c) : prev.enviar(p, c)),
        }
      : dir;
    return h.apiDinamica;
  };
  // F2 (11/12/2026, autorizado pelo responsável): A-01, T-01 a T-04 e chamados.
  h.usarApiAtendimentoTecnico = (autor) => {
    const { criarApiAtendimentoTecnico } = require(path.join(ROOT, "tools/api-simulada-atendimento-tecnico.cjs"));
    const prev = h.apiDinamica;
    const at = criarApiAtendimentoTecnico({
      load,
      getState: () => h.state,
      setState: (x) => { h.state = x; },
      autor,
      getParams: () => h.params,
    });
    h.apiDinamica = prev
      ? {
          ler: (p) => { const r = at.ler(p); return r !== undefined ? r : prev.ler(p); },
          trata: (p) => at.trata(p) || prev.trata(p),
          enviar: (p, c) => (at.trata(p) ? at.enviar(p, c) : prev.enviar(p, c)),
        }
      : at;
    return h.apiDinamica;
  };
  // F2 (11/12/2026, autorizado pelo responsável): Formação MIL (F-01 a F-11).
  h.usarApiFormacao = (autor) => {
    const { criarApiFormacao } = require(path.join(ROOT, "tools/api-simulada-formacao.cjs"));
    const prev = h.apiDinamica;
    const fo = criarApiFormacao({ load, getState: () => h.state, setState: (x) => { h.state = x; }, autor });
    h.apiDinamica = prev
      ? {
          ler: (p) => { const r = fo.ler(p); return r !== undefined ? r : prev.ler(p); },
          trata: (p) => fo.trata(p) || prev.trata(p),
          enviar: (p, c) => (fo.trata(p) ? fo.enviar(p, c) : prev.enviar(p, c)),
        }
      : fo;
    return h.apiDinamica;
  };
  h.usarApiCoordenacao = (autor) => {
    const { criarApiCoordenacao } = require(path.join(ROOT, "tools/api-simulada-coordenacao.cjs"));
    const prev = h.apiDinamica;
    const coord = criarApiCoordenacao({
      load,
      getState: () => h.state,
      setState: (x) => { h.state = x; },
      autor,
      getParams: () => h.params,
    });
    h.apiDinamica = prev
      ? {
          ler: (p) => { const r = coord.ler(p); return r !== undefined ? r : prev.ler(p); },
          trata: (p) => coord.trata(p) || prev.trata(p),
          enviar: (p, c) => (coord.trata(p) ? coord.enviar(p, c) : prev.enviar(p, c)),
        }
      : coord;
    return h.apiDinamica;
  };
  /**
   * F2: respostas fictícias das leituras de uma Jornada (detalhe, aulas,
   * Momento Atual e demais painéis), para telas P ligadas ao servidor.
   */
  h.stubJornada = (id, o = {}) => {
    const base = `/api/professor/jornadas/${id}/`;
    const nome = o.nome || "Helena";
    h.hoje = h.hoje || { iso: "2026-12-09", rotulo: "Quarta-feira, 9 de dezembro" };
    h.api[base] = {
      id, versao: 1, pessoaId: "p-" + id, pessoaNome: nome, nucleoId: o.nucleoId || "base-musical",
      nucleoNome: o.nucleoNome || "Base Musical", descricao: o.instrumento || "Violino", etapa: o.etapa || null,
      titular: { profissionalId: "t", nome: o.titular || "Prof(a) Marina Alves", desde: "2026-02-01" }, meuPapel: o.papel || "titular",
    };
    h.api[base + "aulas/"] = o.aulas || [];
    h.api[base + "momento-atual/"] = { vigente: null, historico: [], revisaoPendente: false, dataReferencia: h.hoje.iso };
    h.api[base + "orientacoes/"] = { orientacoes: [] };
    h.api[base + "marcos/"] = [];
    h.api[base + "singular/"] = null;
    h.api[base + "misa/"] = o.misa || [];
    h.api["/api/professor/jornadas/"] = h.api["/api/professor/jornadas/"] || { dataReferencia: h.hoje.iso, jornadas: [] };
    h.api["/api/professor/apoio/"] = h.api["/api/professor/apoio/"] || [];
    h.api["/api/professor/indicacoes/"] = h.api["/api/professor/indicacoes/"] || [];
    h.api["/api/professor/agenda/"] = h.api["/api/professor/agenda/"] || { dataReferencia: h.hoje.iso, aulas: [] };
    return base;
  };
  h.render = (screen, j, o, extra = {}) => {
    const { ScreenPage } = load("src/components/templates/screen-page.tsx");
    const { screenRoutes } = load("src/domain/navigation.ts");
    h.forms = []; h.dialogs = []; h.buttons = [];
    h.params = new URLSearchParams({ ...(j ? { j } : {}), ...(o ? { o } : {}), ...extra });
    h.pathname = screenRoutes[screen];
    return renderToStaticMarkup(React.createElement(ScreenPage, { screen }));
  };
  h.renderComponent = (Comp, props) => { h.forms = []; h.dialogs = []; h.buttons = []; return renderToStaticMarkup(React.createElement(Comp, props)); };
  h.form = (prefix) => h.forms.find((f) => String(f.id).startsWith(prefix));
  h.text = (node) => (node == null || typeof node === "boolean" ? "" : Array.isArray(node) ? node.map(h.text).join("") : typeof node === "object" ? h.text(node.props && node.props.children) : String(node));
  h.button = (re) => h.buttons.find((b) => re.test(h.text(b.children)));
  h.fixture = fixture;
  h.React = React;
  return h;
}
module.exports = { createHarness, ROOT };
