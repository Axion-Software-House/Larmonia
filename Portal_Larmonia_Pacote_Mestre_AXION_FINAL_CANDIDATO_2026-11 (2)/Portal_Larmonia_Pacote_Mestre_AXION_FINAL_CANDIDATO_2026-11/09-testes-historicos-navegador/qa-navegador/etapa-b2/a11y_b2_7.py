"""Acessibilidade · B2.7: Núcleo Singular integrado (C-11 com origem e devolutivas, P-03, P-06, P-12, P-13, P-19, D-01, D-02), a 1280 e 390 px.
Semente: ../qa-state-b27.json (estado final do qa_b2_7.py; dados fictícios).
Uso: python3 a11y_b2_7.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = open(os.path.join(HERE, "..", "qa-state-b27.json")).read()
S = json.loads(SEED); SID = S["professor"]["singular"]["ana-v"]["supportId"]
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []; DET = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
async def opendet(pg):
    await pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(200)
async def c11(pg):
    t = pg.locator(".lr-fold-toggle")
    for i in range(await t.count()):
        if await t.nth(i).is_visible() and await t.nth(i).get_attribute("aria-expanded") == "false": await t.nth(i).click(); await pg.wait_for_timeout(150)
ROUTES = [
    ("C-11 Ana (origem, competência, devolutivas)", "/coordenacao/singular/?j=ana-v", c11),
    ("C-11 Helena (troca de titular, versões anteriores)", "/coordenacao/singular/?j=helena-v", c11),
    ("P-03 cartão do Singular", "/professor/jornada/?j=luiza-b", opendet),
    ("P-06 pedido vinculado ao Singular", f"/professor/apoio/?j=ana-v&s={SID}", opendet),
    ("P-12 pedido vinculado ao Singular", f"/professor/orientacoes/?s={SID}", None),
    ("P-13 histórico com o Singular", "/professor/historico/?j=ana-v", opendet),
    ("P-19 orientações do Singular", "/professor/planejamento/?j=luiza-b", None),
    ("D-01 governança de suporte", "/direcao/inicio/", None),
    ("D-02 vínculo com a C-11", f"/direcao/d-02/?s={SID}", None),
]
async def main():
    axe = open(AXEF).read(); errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            for name, path, prep in ROUTES:
                ctx = await b.new_context(viewport={"width": w, "height": 900 if w > 800 else 844}); await ctx.add_init_script(INIT)
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
                if prep: await prep(pg)
                await pg.add_script_tag(content=axe)
                v = await pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>({id:v.id,n:v.nodes.length,alvos:v.nodes.map(n=>n.target.join(' '))})))")
                DET.append({"tela": name, "largura": w, "violacoes": v})
                ok(not v, f"{w} axe {name}: {[(x['id'], x['n']) for x in v]}")
                ok(await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f"{w} {name}: sem rolagem horizontal")
                await ctx.close()
        await b.close()
    if OUT: json.dump(DET, open(OUT, "w"), ensure_ascii=False, indent=1)
    ok(not errs, "sem erros de página: %s" % errs[:2])
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
