// Gera o protótipo clicável em arquivo único: prototipo/dist/portal-larmonia-prototipo.html
// Uso: node tools/build-prototype.mjs
import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const logo = "data:image/png;base64," + readFileSync("public/logo-larmonia-recorte.png").toString("base64");
const novaAssets = {
  name: "nova-assets",
  setup(b) {
    b.onResolve({ filter: /^\/nova\// }, (a) => ({ path: path.join(root, "public", a.path.slice(6)) }));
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
const js = result.outputFiles.find((f) => f.path.endsWith(".js")).text
  .replaceAll("/nova/logo-larmonia-recorte.png", logo)
  .replaceAll("</script", "<\\/script");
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
