"""Acessibilidade · B2.3 (VIS-03): telas com finalidade e situação das orientações, a 1280 e 390 px.
Semente: ../qa-state-b23.json (estado gerado pelos fluxos do qa_b2_3.py; dados fictícios).
Uso: python3 a11y_b2_3.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = open(os.path.join(HERE, "..", "qa-state-b23.json")).read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []; DET = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
async def prep_c03(pg):
    await pg.locator(".ls-decision input[type=radio][value='Orientar o professor']").check()
async def prep_d02(pg):
    await pg.locator("main form.record-form select").last.select_option("Orientação específica ao professor"); await pg.wait_for_timeout(200)
async def prep_c08(pg):
    await pg.evaluate("document.querySelectorAll('details.ln-orient').forEach(d=>d.open=true)"); await pg.wait_for_timeout(200)
async def prep_c11(pg):
    # DN-03: a finalidade aparece quando a decisão emite orientação (estratégias alteradas).
    f = pg.locator("main form.record-form").filter(has=pg.get_by_label("Síntese da decisão · restrito")).first
    await f.locator("select").first.select_option("Ajustar plano"); await pg.wait_for_timeout(150)
    await f.get_by_label("Estratégias para a aula · compartilhado").fill("Apresentar uma proposta por vez."); await pg.wait_for_timeout(150)
ROUTES = [
    ("C-03 finalidade", "/coordenacao/pedido/?j=bruno-v&s=stitch-s2", prep_c03, True),
    ("D-02 pedido aberto", "/direcao/d-02/?s=stitch-s2", prep_d02, True),
    ("D-02 pedido encerrado", "/direcao/d-02/?s=stitch-s3", prep_d02, True),
    ("C-08", "/coordenacao/nivelamento/?j=helena-v&c=cic-niv-2026-2", prep_c08, True),
    ("C-11", "/coordenacao/singular/?j=helena-v", prep_c11, True),
    ("C-11 sem emissão", "/coordenacao/singular/?j=helena-v", None, False),
    ("P-12 duas pendentes", "/professor/orientacoes/?s=stitch-s4", None, False),
    ("P-12 informativa", "/professor/orientacoes/?s=stitch-s2", None, False),
    ("P-12 encerrado", "/professor/orientacoes/?s=stitch-s3", None, False),
    ("P-06", "/professor/apoio/?j=ana-v&s=stitch-s4", None, False),
    ("P-13", "/professor/historico/?j=ana-v", None, False),
    ("P-03 orientação geral", "/professor/jornada/?j=ana-v", None, False),
]
async def main():
    axe = open(AXEF).read(); errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            for name, path, prep, form in ROUTES:
                ctx = await b.new_context(viewport={"width": w, "height": 900 if w > 800 else 844}); await ctx.add_init_script(INIT)
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
                if prep: await prep(pg)
                await pg.add_script_tag(content=axe)
                v = await pg.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(x=>({id:x.id,n:x.nodes.length,t:x.nodes.map(n=>n.target.join(' ')).slice(0,3)})))")
                DET.append({"tela": name, "largura": w, "violacoes": v})
                ok(not v, f"{name} {w}: axe sem violações {v if v else ''}")
                ok(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), f"{name} {w}: sem rolagem horizontal")
                hs = await pg.evaluate("[...document.querySelectorAll('main h1,main h2,main h3,main h4')].filter(h=>h.offsetParent).map(h=>+h.tagName[1])")
                ok(all(b2 - a2 <= 1 for a2, b2 in zip(hs, hs[1:])), f"{name} {w}: títulos sem salto")
                if form:
                    fs = pg.locator("fieldset.op-purpose").last
                    ok(await fs.count() == 1 and await fs.locator("legend").inner_text() != "", f"{name} {w}: finalidade em grupo com legenda")
                    first = fs.locator("input:not(:disabled)").first
                    await first.focus(); await pg.keyboard.press("Space"); await pg.wait_for_timeout(150)
                    ok(await fs.locator("input:checked").count() == 1, f"{name} {w}: escolha pelo teclado")
                    ok(await pg.evaluate("el => getComputedStyle(el.closest('label')).outlineStyle !== 'none'", await first.element_handle()), f"{name} {w}: indicador de foco visível")
                await ctx.close()
        ok(not errs, "sem erros de página")
        await b.close()
    if OUT: json.dump(DET, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
