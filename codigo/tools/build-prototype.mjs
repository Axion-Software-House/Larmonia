// Gera o protótipo clicável em arquivo único: prototipo/dist/portal-larmonia-prototipo.html
// Uso: node tools/build-prototype.mjs
import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const dataUrl = (f) => "data:image/png;base64," + readFileSync(path.join("public", f)).toString("base64");
// Imagens da pasta public/ citadas pelo caminho público (sem prefixo desde
// a retirada do basePath /nova): viram data URL no arquivo único.
const IMAGENS = [
  "logo-larmonia-recorte.png",
  "marca/marca-s.png",
  "marca/marca-pontos.png",
  "marca/marca-estrela.png",
];
const novaAssets = {
  name: "public-assets",
  setup(b) {
    b.onResolve({ filter: /^\/(logo-larmonia[^/]*|marca\/[^/]+)\.png$/ }, (a) => ({
      path: path.join(root, "public", a.path.slice(1)),
    }));
  },
};
const result = await build({
  entryPoints: ["prototipo/entry.tsx"],
  bundle: true,
  write: false,
  outdir: "prototipo/dist/tmp",
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  tsconfig: "tsconfig.json",
  alias: {
    "next/navigation": "./prototipo/shims/next-navigation.ts",
    "next/link": "./prototipo/shims/next-link.tsx",
  },
  loader: { ".woff2": "dataurl", ".woff": "empty", ".png": "dataurl", ".svg": "dataurl" },
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [novaAssets],
  logLevel: "warning",
});
const js = IMAGENS.reduce(
  (t, f) => t.replaceAll(`"/${f}"`, `"${dataUrl(f)}"`),
  result.outputFiles.find((f) => f.path.endsWith(".js")).text,
).replaceAll("</script", "<\\/script");
const css = result.outputFiles.find((f) => f.path.endsWith(".css")).text
  // o esqueleto do Artifact usa 14px no body; o portal define 16px em html/body
  .replaceAll(',url() format("woff")', "")
  .replaceAll("</style", "<\\/style");
const html = `<title>Portal Larmonia · Protótipo</title>
<meta name="description" content="Protótipo clicável do Portal Larmonia — P-01 a P-12 no padrão Stitch (aprovadas)">
<style>${css}</style>
<div id="portal-root"></div>
<script>${js}</script>
`;
mkdirSync("prototipo/dist", { recursive: true });
writeFileSync("prototipo/dist/portal-larmonia-prototipo.html", html);
console.log("Protótipo gerado:", (html.length / 1024 / 1024).toFixed(2), "MB");
