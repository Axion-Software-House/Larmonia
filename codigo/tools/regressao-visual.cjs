// DS-LARMONIA · Regressão visual (plano E6 da Fase 0, executado na F1.2).
// Compara, pixel a pixel, as mesmas rotas em duas instâncias do Portal
// (referência e candidata), com a mesma fixture fictícia, fuso e idioma
// fixos e animações desligadas. Somente ambiente de desenvolvimento.
//
// Uso: REF=http://127.0.0.1:3100 CAND=http://127.0.0.1:3000 CONTAS=contas.json \
//        node tools/regressao-visual.cjs [saida.json]
//
// Login obrigatório (src/proxy.ts): sem sessão, toda tela vira o acesso
// (S-01) e a comparação não diria nada. `CONTAS` aponta um JSON, fora do
// repositório, com uma conta FICTÍCIA por perfil das rotas:
//   { "professor": { "email": "...", "senha": "..." },
//     "coordenacao": { ... }, "direcao": { ... } }
// Cada instância recebe o login pela API do Better Auth uma vez por perfil.
// Cada instância precisa de LARMONIA_URL_BASE com o próprio endereço, senão
// o Better Auth recusa a origem (403).
// Captura que termine no acesso (sessão recusada) é reprovada.
//
// Requer o pacote `playwright` e um navegador: `npx playwright install
// chromium` ou um navegador instalado, com PLAYWRIGHT_CHANNEL (ex.: msedge).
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

/** Perfil da rota: o primeiro segmento (`professor`, `coordenacao`...). */
const perfilDa = (rota) => rota.split("/")[0];

function lerContas() {
  const arq = process.env.CONTAS;
  if (!arq) throw new Error("Defina CONTAS (JSON com uma conta fictícia por perfil).");
  const contas = JSON.parse(fs.readFileSync(arq, "utf8"));
  for (const perfil of new Set(ROTAS.map(perfilDa)))
    if (!contas[perfil]?.email || !contas[perfil]?.senha)
      throw new Error(`CONTAS sem e-mail e senha do perfil ${perfil}.`);
  return contas;
}

/** Entra com a conta do perfil e devolve o estado da sessão (cookies). */
async function entrar(b, base, conta, perfil) {
  const ctx = await b.newContext();
  let r;
  // O login tem limite de 5 tentativas por minuto (src/server/identidade/
  // auth.ts); com 429, espera a janela passar e tenta de novo.
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    r = await ctx.request.post(base + "/api/auth/sign-in/email/", {
      data: { email: conta.email, password: conta.senha },
      headers: { origin: base },
    });
    if (r.status() !== 429) break;
    console.log(`Limite de login atingido; aguardando 61 s (perfil ${perfil}).`);
    await new Promise((ok) => setTimeout(ok, 61_000));
  }
  if (!r.ok()) throw new Error(`Login recusado em ${base} (perfil ${perfil}, HTTP ${r.status()}).`);
  const estado = await ctx.storageState();
  await ctx.close();
  return estado;
}

async function capturar(b, base, rota, w, h, sessao) {
  const ctx = await b.newContext({
    storageState: sessao,
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
    timezoneId: "America/Fortaleza",
    locale: "pt-BR",
  });
  const p = await ctx.newPage();
  await p.goto(base + "/" + rota, { waitUntil: "networkidle" });
  if (new URL(p.url()).pathname.startsWith("/login")) {
    await ctx.close();
    return null; // sessão recusada: a tela pedida não foi capturada
  }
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
  const contas = lerContas();
  const canal = process.env.PLAYWRIGHT_CHANNEL;
  const b = await chromium.launch(canal ? { channel: canal } : {});
  const sessoes = new Map();
  for (const base of [REF, CAND])
    for (const perfil of new Set(ROTAS.map(perfilDa)))
      sessoes.set(base + "|" + perfil, await entrar(b, base, contas[perfil], perfil));
  const r = [];
  for (const [w, h] of TAMANHOS)
    for (const rota of ROTAS) {
      const perfil = perfilDa(rota);
      const a = await capturar(b, REF, rota, w, h, sessoes.get(REF + "|" + perfil)),
        c = await capturar(b, CAND, rota, w, h, sessoes.get(CAND + "|" + perfil));
      if (!a || !c) {
        r.push({ rota, largura: w, referencia: a ? "ok" : "acesso", candidata: c ? "ok" : "acesso",
          pixelsDiferentes: null, percentual: 100, aprovado: false });
        continue;
      }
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
