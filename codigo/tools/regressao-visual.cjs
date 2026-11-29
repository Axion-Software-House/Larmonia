// DS-LARMONIA · Regressão visual (plano E6 da Fase 0, executado na F1.2).
// Compara, pixel a pixel, as mesmas rotas em duas instâncias do Portal
// (referência e candidata), com a mesma fixture fictícia, fuso e idioma
// fixos e animações desligadas. Somente ambiente de desenvolvimento.
//
// Uso: REF=http://127.0.0.1:3100 CAND=http://127.0.0.1:3000 node tools/regressao-visual.cjs [saida.json]
// Requer Playwright com Chromium disponível no ambiente (npx playwright install chromium).
"use strict";
const fs = require("fs");
const { chromium } = require("playwright");
const { PNG } = require("pngjs");

// Telas de prioridade 1 e 2 do plano E6 (Fase 0), com Jornadas fictícias.
const ROTAS = [
  "professor/inicio/",
  "professor/registro/?j=helena-v",
  "professor/apoio/?j=helena-v",
  "professor/nivelamento/?j=lia-t",
  "professor/relatorio/?j=helena-v",
  "professor/evolucao/?j=lia-t",
  "coordenacao/inicio/",
  "coordenacao/pedido/?j=helena-v",
  "coordenacao/relatorios/",
  "coordenacao/singular/",
  "coordenacao/transicoes/?j=helena-v",
  "direcao/d-01/",
  "direcao/d-02/",
];
const TAMANHOS = [
  [1280, 800],
  [390, 844],
];
const LIMITE = 0.1; // % de pixels diferentes por captura (critério E6)

async function capturar(b, base, rota, w, h) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
    timezoneId: "America/Fortaleza",
    locale: "pt-BR",
  });
  const p = await ctx.newPage();
  await p.goto(base + "/nova/" + rota, { waitUntil: "networkidle" });
  await p.addStyleTag({
    content:
      "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}",
  });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const png = PNG.sync.read(await p.screenshot({ fullPage: true }));
  await ctx.close();
  return png;
}

(async () => {
  const REF = process.env.REF,
    CAND = process.env.CAND;
  if (!REF || !CAND) throw new Error("Defina REF e CAND.");
  const b = await chromium.launch();
  const r = [];
  for (const [w, h] of TAMANHOS)
    for (const rota of ROTAS) {
      const a = await capturar(b, REF, rota, w, h),
        c = await capturar(b, CAND, rota, w, h);
      const mesma = a.width === c.width && a.height === c.height;
      let dif = 0;
      if (mesma)
        for (let i = 0; i < a.data.length; i += 4)
          if (
            a.data[i] !== c.data[i] ||
            a.data[i + 1] !== c.data[i + 1] ||
            a.data[i + 2] !== c.data[i + 2]
          )
            dif++;
      const pct = mesma ? (100 * dif) / (a.width * a.height) : 100;
      r.push({
        rota,
        largura: w,
        referencia: `${a.width}x${a.height}`,
        candidata: `${c.width}x${c.height}`,
        pixelsDiferentes: mesma ? dif : null,
        percentual: +pct.toFixed(4),
        aprovado: mesma && pct <= LIMITE,
      });
    }
  await b.close();
  if (process.argv[2])
    fs.writeFileSync(process.argv[2], JSON.stringify(r, null, 2) + "\n");
  for (const x of r)
    console.log(
      `${x.aprovado ? "OK " : "DIF"} ${x.largura} ${x.rota} ${x.percentual}%`,
    );
  const falhas = r.filter((x) => !x.aprovado).length;
  console.log(
    `${r.length - falhas}/${r.length} capturas dentro do limite de ${LIMITE}%.`,
  );
  process.exit(falhas ? 1 : 0);
})();
