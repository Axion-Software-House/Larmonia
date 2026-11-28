"""Acessibilidade · B2.5 (VIS-04): motivo da reabertura e aviso de encaminhamento aberto em pedido encerrado, a 1280 e 390 px.
Sementes: ../qa-state-b24.json (pedidos encerrados sem reabertura) e ../qa-state-b25.json (estado final do qa_b2_5.py). Dados fictícios.
Uso: python3 a11y_b2_5.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
def init(name):
    seed = open(os.path.join(HERE, "..", name)).read()
    return "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(seed)
B24, B25 = init("qa-state-b24.json"), init("qa-state-b25.json")
R = []; DET = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
async def spaces(pg):
    f = pg.locator(".ls-decision form")
    await f.locator("textarea.ls-reason").fill("   "); await f.locator("textarea.ls-shared").fill("x")
    await f.get_by_label("Prioridade da coordenação").select_option("Regular"); await f.locator("input[type=date]").fill("2026-11-30")
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
ROUTES = [
    ("C-03 encerrado · motivo da reabertura", B24, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3", None),
    ("C-03 motivo só com espaços · mensagem", B24, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3", spaces),
    ("C-03 encerrado com encaminhamento aberto · aviso", B25, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2", None),
    ("C-03 reaberto · motivo no histórico", B25, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3", None),
    ("C-03 reaberto pela Direção", B25, "/coordenacao/pedido/?j=bento-im&s=stitch-s10&acting=direcao", None),
    ("D-02 reaberto · motivo", B25, "/direcao/d-02/?s=stitch-s3", None),
    ("D-02 encerrado · encaminhamento devolvido", B25, "/direcao/d-02/?s=stitch-s2", None),
    ("P-06 reaberto · motivo", B25, "/professor/apoio/?j=luiza-b&s=stitch-s3", None),
    ("P-12 encerrado · informativa", B25, "/professor/orientacoes/?s=stitch-s2", None),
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
                if await pg.locator("textarea.ls-reason").count():
                    lab = await pg.evaluate("""() => { const t = document.querySelector('textarea.ls-reason'); const l = document.querySelector('label[for="'+t.id+'"]');
                        const d = document.getElementById(t.getAttribute('aria-describedby')); return [!!l && l.textContent.trim(), !!d, t.required]; }""")
                    ok(lab[0] == "Motivo da reabertura" and lab[1] and lab[2], f"{name} {w}: campo com rótulo, ajuda associada e obrigatório")
                    await pg.locator("textarea.ls-reason").focus()
                    oc = await pg.evaluate("getComputedStyle(document.activeElement).outlineStyle + '|' + getComputedStyle(document.activeElement).boxShadow")
                    ok(oc.split("|")[0] != "none" or oc.split("|")[1] != "none", f"{name} {w}: foco visível no campo ({oc[:40]})")
                if await pg.locator(".lf-closed-note:visible").count():
                    ok(await pg.locator(".lf-closed-note:visible").get_attribute("role") == "note", f"{name} {w}: aviso com papel de nota, em texto")
                await ctx.close()
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    if OUT: json.dump(DET, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
