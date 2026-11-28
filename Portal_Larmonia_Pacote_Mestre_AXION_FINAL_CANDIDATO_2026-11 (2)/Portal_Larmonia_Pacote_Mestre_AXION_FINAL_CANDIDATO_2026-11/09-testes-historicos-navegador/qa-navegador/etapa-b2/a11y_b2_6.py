"""Acessibilidade · B2.6: históricos com natureza, competência e origem dos atos (P-13, C-03, D-02, D-04, P-06), a 1280 e 390 px.
Semente: ../qa-state-b26.json (estado final do qa_b2_6.py; dados fictícios).
Uso: python3 a11y_b2_6.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = open(os.path.join(HERE, "..", "qa-state-b26.json")).read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []; DET = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
async def p13(pg):
    await pg.evaluate("document.querySelectorAll('article.lp-tl-card details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(200)
def d04(prefix):
    async def f(pg):
        await pg.locator(f'.dg-row[data-entry^="{prefix}"]').first.click(); await pg.wait_for_timeout(300)
    return f
async def c03m(pg):
    t = pg.locator(".ls-toggle")
    if await t.count() and await t.first.is_visible(): await t.first.click(); await pg.wait_for_timeout(200)
ROUTES = [
    ("P-13 Luiza (encerramento e reabertura)", "/professor/historico/?j=luiza-b", p13),
    ("P-13 Ana (respostas e complementos)", "/professor/historico/?j=ana-v", p13),
    ("P-13 Bruno (registro incompleto)", "/professor/historico/?j=bruno-v", p13),
    ("C-03 histórico integrado", "/coordenacao/pedido/?j=luiza-b&s=stitch-s3", c03m),
    ("C-03 registro antigo sem origem", "/coordenacao/pedido/?j=bruno-v&s=qa-b24-hist", c03m),
    ("D-02 histórico com natureza", "/direcao/d-02/?s=stitch-s3", None),
    ("D-04 decisão institucional", "/direcao/d-04/", d04("registro:decision:")),
    ("D-04 encaminhamento", "/direcao/d-04/", d04("encaminhamento:")),
    ("D-04 sem classificação", "/direcao/d-04/", d04("registro:ops:")),
    ("P-06 conversa com atos", "/professor/apoio/?j=ana-v&s=stitch-s4", None),
]
async def main():
    axe = open(AXEF).read(); errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            for name, path, prep in ROUTES:
                ctx = await b.new_context(viewport={"width": w, "height": 900 if w > 800 else 844}); await ctx.add_init_script(INIT)
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
                if prep: await prep(pg)
                await pg.add_script_tag(content=axe)
                v = await pg.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(x=>({id:x.id,n:x.nodes.length,t:x.nodes.map(n=>n.target.join(' ')).slice(0,3)})))")
                DET.append({"tela": name, "largura": w, "violacoes": v})
                ok(not v, f"{name} {w}: axe sem violações (inclui contraste) {v if v else ''}")
                ok(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{name} {w}: sem rolagem horizontal")
                if "/d-04/" in path:
                    dts = await pg.locator("section[aria-label='Identificação do registro'] dt").all_inner_texts()
                    ok(any("natureza" in d.lower() for d in dts) and any("competência" in d.lower() for d in dts), f"{name} {w}: natureza e competência em lista de definições (dt/dd)")
                    await pg.locator('.dg-row').first.focus(); await pg.keyboard.press("Tab"); await pg.wait_for_timeout(100)
                    o = await pg.evaluate("getComputedStyle(document.activeElement).outlineStyle + '|' + getComputedStyle(document.activeElement).boxShadow")
                    ok(o.split("|")[0] != "none" or o.split("|")[1] != "none", f"{name} {w}: foco visível ao navegar pelo teclado")
                if "/historico/" in path:
                    acts = await pg.locator(".op-act").count()
                    ok(acts > 0 and await pg.locator(".op-act strong").count() == acts, f"{name} {w}: ato identificado em texto ({acts}), sem depender de cor")
                await ctx.close()
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    if OUT: json.dump(DET, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
