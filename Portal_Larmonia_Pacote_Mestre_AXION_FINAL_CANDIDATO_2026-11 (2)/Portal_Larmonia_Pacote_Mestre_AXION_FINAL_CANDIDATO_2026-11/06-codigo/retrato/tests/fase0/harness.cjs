// Fase 0 · Harness de testes: carrega os módulos TS/TSX do protótipo (transpilação
// em memória, como em tools/verify_native_routes.cjs), renderiza telas em React no
// servidor e captura os formulários (RecordForm) e diálogos para chamar os
// callbacks reais de gravação. Dados fictícios (src/data/legacy-v18.json).
// Não é QA de navegador e não comprova autorização no servidor (não há servidor).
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
