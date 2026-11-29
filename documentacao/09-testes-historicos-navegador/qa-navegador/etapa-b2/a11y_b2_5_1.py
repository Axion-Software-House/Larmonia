"""Acessibilidade · B2.5.1 (DB25-01 a DB25-04), a 1280 e 390 px (axe-core, teclado, rolagem).
Semente: ../qa-state-b251.json (estado final do qa_b2_5_1.py; dados fictícios). A tela com orientação e complemento
pendentes ao mesmo tempo é preparada pelas próprias telas (C-03), sem regravar a semente.
Uso: python3 a11y_b2_5_1.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = open(os.path.join(HERE, "..", "qa-state-b251.json")).read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []; DET = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def c03(pg, action, text, purpose=None):
    await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
    f = pg.locator(".ls-decision form")
    await f.locator(f"input[type=radio][value='{action}']").check()
    if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
    await f.locator("textarea.ls-shared").fill(text)
    await f.get_by_label("Prioridade da coordenação").select_option("Regular"); await f.locator("input[type=date]").fill("2026-11-30")
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
async def mixed(pg, path):
    await c03(pg, "Orientar o professor", "ORIENTACAO A11Y", "reply"); await c03(pg, "Solicitar complemento", "COMPLEMENTO A11Y")
    await go(pg, path)
async def form(pg):
    d = pg.locator(".lp-ori-detail")
    if await d.count() and await d.locator("form").count() == 0 and await d.locator(".lp-ori-reply-open").count():
        await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(250)
async def details(pg):
    await pg.evaluate("document.querySelectorAll('.lp-ori-detail details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(150)
ROUTES = [
    ("P-12 orientação e complemento · escolha", "/professor/orientacoes/?s=stitch-s4", "mixed", form),
    ("P-06 orientação e complemento · escolha", "/professor/apoio/?j=ana-v&s=stitch-s4", "mixed", None),
    ("P-12 complemento único · identificação", "/professor/orientacoes/?s=stitch-s3", None, form),
    ("P-06 complemento único", "/professor/apoio/?j=luiza-b&s=stitch-s3", None, None),
    ("P-12 complemento atendido", "/professor/orientacoes/?s=stitch-s4", None, details),
    ("P-13 complemento pendente", "/professor/historico/?j=luiza-b", None, None),
    ("C-03 rastreabilidade do complemento", "/coordenacao/pedido/?j=ana-v&s=stitch-s4", None, None),
    ("D-02 rastreabilidade do complemento", "/direcao/d-02/?s=stitch-s4", None, None),
    ("C-03 encerrado · encaminhamento devolvido · ajuda do motivo", "/coordenacao/pedido/?j=bruno-v&s=stitch-s2", None, None),
]
async def main():
    axe = open(AXEF).read(); errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            for name, path, prep0, prep in ROUTES:
                ctx = await b.new_context(viewport={"width": w, "height": 900 if w > 800 else 844}); await ctx.add_init_script(INIT)
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
                if prep0 == "mixed": await mixed(pg, path)
                else: await go(pg, path)
                if prep: await prep(pg)
                await pg.add_script_tag(content=axe)
                v = await pg.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(x=>({id:x.id,n:x.nodes.length,t:x.nodes.map(n=>n.target.join(' ')).slice(0,3)})))")
                DET.append({"tela": name, "largura": w, "violacoes": v})
                ok(not v, f"{name} {w}: axe sem violações {v if v else ''}")
                ok(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{name} {w}: sem rolagem horizontal")
                if await pg.locator(".op-target").count():
                    await pg.locator(".op-target input").first.focus(); await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(100)
                    stt = await pg.evaluate("""() => { const a = document.activeElement, l = a.closest('label'), c = getComputedStyle(l);
                        return {checked: a.checked, radio: a.type, outline: c.outlineStyle}; }""")
                    leg = (await pg.locator(".op-target legend").inner_text()).lower()
                    ok(stt["radio"] == "radio" and stt["checked"] and stt["outline"] != "none" and "solicitação" in leg, f"{name} {w}: escolha pelo teclado, foco visível, rótulo do grupo")
                    labels = await pg.locator(".op-target .op-purpose-option").all_inner_texts()
                    ok(any("Pedido de complemento" in x and "Complemento pendente" in x for x in labels), f"{name} {w}: complemento identificado em texto (não só por cor)")
                if await pg.locator(".op-target-one").count():
                    ok("complemento solicitado" in (await pg.locator(".op-target-one").first.inner_text()) and await pg.locator(".op-target-one").first.get_attribute("role") == "note", f"{name} {w}: identificação em nota textual")
                await ctx.close()
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    if OUT: json.dump(DET, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
