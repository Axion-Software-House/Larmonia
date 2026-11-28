import { cpSync, existsSync, rmSync, readFileSync, writeFileSync } from "node:fs";
if (!existsSync("out/index.html"))
  throw new Error("Exportação Next.js não encontrada.");
// Only the generated preview subdirectory is replaced. Legacy assets stay intact.
rmSync("dist/nova", { recursive: true, force: true });
cpSync("out", "dist/nova", { recursive: true });
if (!existsSync('dist/referencia.html')) throw new Error('Referência original ausente.');
const routes=Object.fromEntries([...readFileSync('src/domain/navigation.ts','utf8').matchAll(/"([PCFDATS]-\d+)": "([^"]+)"/g)].map(m=>[m[1],m[2]]));
writeFileSync('dist/index.html',`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portal Larmonia</title><script>const routes=${JSON.stringify(routes)};const parts=location.hash.slice(1).split('?');location.replace('/nova'+(routes[parts[0]]||'/professor/inicio/')+(parts[1]?'?'+parts[1]:location.search));</script></head><body><p><a href="/nova/">Abrir Portal Larmonia</a></p></body></html>`);
console.log("Next.js exportado em dist/nova; portal de referência preservado.");
