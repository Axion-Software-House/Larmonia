// DS-LARMONIA · Verificação automática de uso de tokens (catraca).
//
// Não exige que o CSS existente mude: compara as contagens atuais de valores
// literais (cores, sombras, raios, tamanhos de fonte) com a linha de base
// registrada em tools/design-tokens-baseline.json. Falha se algum arquivo
// passar a ter MAIS literais do que tinha, se surgir arquivo CSS novo com
// literais, ou se uma variável CSS for usada sem definição e sem valor de
// reserva (exceto as definidas em linha pelos componentes, listadas abaixo).
//
// Atualizar a linha de base só quando um literal for REMOVIDO (contagem
// menor): node tools/verify_design_tokens.cjs --atualizar
"use strict";
const fs = require("fs");
const path = require("path");

const DIR = "src/styles";
const BASE = "tools/design-tokens-baseline.json";
const DEFINIDAS_EM_LINHA = ["--ori-template", "--ori-rows"];
const MEDIDAS = {
  cor_hex: /#[0-9a-fA-F]{3,8}\b/g,
  cor_rgb: /rgba?\(/g,
  raio_literal: /border-radius\s*:\s*[0-9]/g,
  sombra_literal: /box-shadow\s*:\s*(?!var|none|inherit)[^;]*\d/g,
  fonte_literal: /font-size\s*:\s*[0-9.]+(px|rem)/g,
};

function medir() {
  const r = {};
  const definidas = new Set();
  const usos = [];
  for (const f of fs
    .readdirSync(DIR)
    .filter((x) => x.endsWith(".css"))
    .sort()) {
    const css = fs.readFileSync(path.join(DIR, f), "utf8");
    r[f] = {};
    for (const [k, re] of Object.entries(MEDIDAS))
      r[f][k] = (css.match(re) || []).length;
    for (const m of css.matchAll(/(--[\w-]+)\s*:/g)) definidas.add(m[1]);
    for (const m of css.matchAll(/var\((--[\w-]+)\s*(,)?/g))
      usos.push({ f, v: m[1], reserva: !!m[2] });
  }
  const semDefinicao = usos.filter(
    (u) =>
      !definidas.has(u.v) && !u.reserva && !DEFINIDAS_EM_LINHA.includes(u.v),
  );
  return { r, semDefinicao };
}

const { r, semDefinicao } = medir();
if (process.argv.includes("--atualizar")) {
  const antiga = fs.existsSync(BASE)
    ? JSON.parse(fs.readFileSync(BASE, "utf8"))
    : {};
  for (const [f, m] of Object.entries(r))
    for (const [k, n] of Object.entries(m))
      if (antiga[f] && n > antiga[f][k]) {
        console.error(
          `Recusado: ${f} ${k} aumentou (${antiga[f][k]} → ${n}). A linha de base só diminui.`,
        );
        process.exit(1);
      }
  fs.writeFileSync(BASE, JSON.stringify(r, null, 2) + "\n");
  console.log("Linha de base atualizada.");
  process.exit(0);
}
const base = JSON.parse(fs.readFileSync(BASE, "utf8"));
const erros = [];
for (const [f, m] of Object.entries(r)) {
  const b = base[f];
  for (const [k, n] of Object.entries(m)) {
    const limite = b ? b[k] : 0;
    if (n > limite)
      erros.push(
        `${f}: ${k} ${limite} → ${n} (use os tokens de tokens.css ou ds-foundation.css)`,
      );
  }
}
for (const u of semDefinicao)
  erros.push(`${u.f}: ${u.v} usada sem definição e sem valor de reserva`);
if (erros.length) {
  console.error("DS-LARMONIA · tokens:\n- " + erros.join("\n- "));
  process.exit(1);
}
console.log(
  "DS-LARMONIA · tokens: OK (" +
    Object.keys(r).length +
    " arquivos CSS dentro da linha de base).",
);
