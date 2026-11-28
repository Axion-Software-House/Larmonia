"""Acessibilidade · B2.4: respostas vinculadas, a 1280 e 390 px (axe-core e teclado).
Sementes: ../qa-state-b23.json (duas orientações pendentes) e ../qa-state-b24.json (estado final do qa_b2_4.py:
orientações respondidas, atualização espontânea, Singular respondido). Dados fictícios.
Uso: python3 a11y_b2_4.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
def init(name):
    seed = open(os.path.join(HERE, "..", name)).read()
    return "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(seed)
B23, B24 = init("qa-state-b23.json"), init("qa-state-b24.json")
R = []; DET = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
async def open_form(pg):
    d = pg.locator(".lp-ori-detail")
    if await d.locator("form").count() == 0: await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(250)
async def open_answers(pg):
    await pg.evaluate("document.querySelectorAll('details.op-answer, details.lp-ori-history').forEach(d=>d.open=true)"); await pg.wait_for_timeout(150)
async def one_left(pg):
    # Responde à primeira orientação pelas telas; resta uma, identificada sem escolha.
    await open_form(pg); d = pg.locator(".lp-ori-detail")
    await d.locator(".op-target input").first.check()
    await d.get_by_label("Como a orientação ajudou?").select_option("Ajudou")
    await d.locator("form textarea").first.fill("RESPOSTA A11Y B24")
    await d.locator("form button[type=submit]").click(); await pg.wait_for_timeout(450)
    await open_form(pg)
    assert await d.locator(".op-target-one").count() == 1
ROUTES = [
    ("P-12 duas pendentes · escolha", B23, "/professor/orientacoes/?s=stitch-s4", open_form),
    ("P-06 duas pendentes · escolha", B23, "/professor/apoio/?j=ana-v&s=stitch-s4", None),
    ("P-12 uma pendente · identificação", B23, "/professor/orientacoes/?s=stitch-s4", one_left),
    ("P-12 respondida · atualização", B24, "/professor/orientacoes/?s=stitch-s4", open_form),
    ("P-12 respondida · histórico", B24, "/professor/orientacoes/?s=stitch-s4", open_answers),
    ("P-06 respondidas · atualização", B24, "/professor/apoio/?j=ana-v&s=stitch-s4", None),
    ("P-12 resposta antiga sem vínculo", B24, "/professor/orientacoes/?s=qa-b24-resp-antiga", None),
    ("P-13 respondida", B24, "/professor/historico/?j=ana-v", None),
    ("C-02 novo retorno", B24, "/coordenacao/pedidos/", None),
    ("C-03 retornos vinculados", B24, "/coordenacao/pedido/?j=ana-v&s=stitch-s4", None),
    ("D-02 retornos vinculados", B24, "/direcao/d-02/?s=stitch-s4", open_answers),
]
async def main():
    axe = open(AXEF).read(); errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            for name, seed, path, prep in ROUTES:
                ctx = await b.new_context(viewport={"width": w, "height": 900 if w > 800 else 844}); await ctx.add_init_script(seed)
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
                if prep: await prep(pg)
                await pg.add_script_tag(content=axe)
                v = await pg.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(x=>({id:x.id,n:x.nodes.length,t:x.nodes.map(n=>n.target.join(' ')).slice(0,3)})))")
                DET.append({"tela": name, "largura": w, "violacoes": v})
                ok(not v, f"{name} {w}: axe sem violações {v if v else ''}")
                ok(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{name} {w}: sem rolagem horizontal")
                if path.startswith("/professor/") and await pg.locator(".op-target").count():
                    # Teclado: Tab chega ao grupo; setas trocam a escolha; foco visível.
                    first = pg.locator(".op-target input").first
                    await first.focus(); await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(100)
                    st = await pg.evaluate("""() => { const a = document.activeElement, l = a.closest('label'), c = getComputedStyle(l);
                        return {checked: a.checked, radio: a.type, outline: c.outlineStyle, ow: c.outlineWidth, contrast: getComputedStyle(l.querySelector('strong')).color}; }""")
                    ok(st["radio"] == "radio" and st["checked"] and st["outline"] != "none", f"{name} {w}: escolha pelo teclado com foco visível")
                    names = await pg.locator(".op-target input").evaluate_all("els => els.map(e => e.closest('label').innerText.trim().length)")
                    ok(all(n > 20 for n in names) and await pg.locator(".op-target legend").inner_text(), f"{name} {w}: rótulo do grupo e identificação textual de cada opção")
                await ctx.close()
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    if OUT: json.dump(DET, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
