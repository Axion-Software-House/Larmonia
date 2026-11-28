"""Acessibilidade · B2.6.1: avaliação de pertinência na reabertura (C-03), retomada e sem efeito (P-12, P-06),
atualização espontânea (P-06), cartão da P-13 e texto de ajuda da D-02, a 1280 e 390 px.
Sementes: ../qa-state-b26.json (estados interativos da C-03) e ../qa-state-b261.json (estado final do qa_b2_6_1.py).
Dados fictícios. Uso: python3 a11y_b2_6_1.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
def init(seed):
    return "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(open(os.path.join(HERE, "..", seed)).read())
R = []; DET = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
TAGS = "{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}"
async def go(pg, path): await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def axe(pg, axe_src, scope="document"):
    if not await pg.evaluate("typeof axe !== 'undefined'"): await pg.add_script_tag(content=axe_src)
    return await pg.evaluate(f"axe.run({scope},{TAGS}).then(r=>r.violations.map(v=>({{id:v.id,n:v.nodes.length,alvos:v.nodes.map(n=>n.target.join(' '))}})))")
async def opendet(pg):
    await pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(200)
async def reopen_form(pg):
    await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
    f = pg.locator(".ls-decision form")
    await f.locator("input[value='Encerrar pedido']").check(); await f.locator("textarea.ls-shared").fill("Encerrado.")
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
    await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
    t = pg.locator(".ls-toggle")
    if await t.count() and await t.first.is_visible(): await t.first.click(); await pg.wait_for_timeout(200)
    return pg.locator(".ls-decision form")
STATIC = [
    ("P-12 retomada e sem efeito (Luiza)", "/professor/orientacoes/?s=stitch-s3", None),
    ("P-12 sem efeito, sem ação (Ana)", "/professor/orientacoes/?s=qa-b24-resp-antiga", None),
    ("P-06 histórico com pertinência", "/professor/apoio/?j=ana-v&s=stitch-s4", opendet),
    ("P-13 cartão: último registro (Ana)", "/professor/historico/?j=ana-v", opendet),
    ("P-13 cartão: reabertura (Luiza)", "/professor/historico/?j=luiza-b", opendet),
    ("P-13 cartão: sem autoria (Bruno)", "/professor/historico/?j=bruno-v", opendet),
    ("C-03 histórico com pertinência", "/coordenacao/pedido/?j=ana-v&s=stitch-s4", None),
    ("D-02 texto de ajuda e histórico", "/direcao/d-02/?s=stitch-s4", None),
]
async def main():
    axe_src = open(AXEF).read(); errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            vp = {"width": w, "height": 900 if w > 800 else 844}
            for name, path, prep in STATIC:
                ctx = await b.new_context(viewport=vp); await ctx.add_init_script(init("qa-state-b261.json"))
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
                await go(pg, path)
                if prep: await prep(pg)
                v = await axe(pg, axe_src); DET.append({"tela": name, "largura": w, "violacoes": v})
                ok(not v, f"{w} axe {name}: {[(x['id'], x['n']) for x in v]}")
                sw = await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
                ok(sw, f"{w} {name}: sem rolagem horizontal")
                await ctx.close()
            # Estados interativos da C-03 (semente B2.6)
            ctx = await b.new_context(viewport=vp); await ctx.add_init_script(init("qa-state-b26.json"))
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            f = await reopen_form(pg)
            v = await axe(pg, axe_src); DET.append({"tela": "C-03 reabertura inicial", "largura": w, "violacoes": v})
            ok(not v, f"{w} axe C-03 avaliação de pertinência (inicial): {[(x['id'], x['n']) for x in v]}")
            groups = await f.evaluate("f => [...f.querySelectorAll('.op-pertinence-item')].map(g => g.tagName + '|' + (g.querySelector(':scope > legend')?.textContent || ''))")
            ok(len(groups) == 2 and all(g.startswith("FIELDSET|") and len(g) > 12 for g in groups), f"{w} grupos semânticos com legenda própria")
            ok(await f.locator(".op-pertinence input[type=radio][required]").count() == 4, f"{w} opções nativas obrigatórias")
            desc = await f.evaluate("f => [...f.querySelectorAll('.op-pertinence-item')].every(g => { const id = g.getAttribute('aria-describedby'); return id && document.getElementById(id) })")
            ok(desc, f"{w} ajuda ligada aos grupos (aria-describedby)")
            # Teclado: foco no primeiro rádio e seleção por espaço; foco visível
            await f.locator(".op-pertinence-item").first.locator("input[value='mantida']").focus()
            await pg.keyboard.press("Space"); await pg.wait_for_timeout(100)
            ok(await f.locator(".op-pertinence-item").first.locator("input[value='mantida']").is_checked(), f"{w} teclado: seleção por espaço")
            outline = await f.locator(".op-pertinence-item").first.locator("label.op-purpose-option").first.evaluate("l => getComputedStyle(l).outlineStyle")
            ok(outline not in ("none", ""), f"{w} foco visível na opção ({outline})")
            await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(100)
            ok(await f.locator(".op-pertinence-item").first.locator("input[value='sem-efeito']").is_checked(), f"{w} teclado: setas trocam a escolha dentro do grupo")
            sel = await f.locator(".op-pertinence-item").first.locator("label:has(input:checked)").evaluate("l => getComputedStyle(l).boxShadow")
            ok(sel and sel != "none", f"{w} seleção indicada além da cor do texto (borda e botão marcado)")
            # Validação acessível
            await f.locator("textarea.ls-reason").fill("Motivo"); await f.locator("textarea.ls-shared").fill("Retomamos.")
            await f.get_by_label("Prioridade da coordenação").select_option("Regular"); await f.locator("input[type=date]").fill("2026-11-30")
            await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
            ok(await f.locator(".op-pertinence [role=alert]").count() == 1 and await f.locator(".op-pertinence-next[aria-live=polite]").count() == 1, f"{w} mensagem de validação em role=alert; resumo em aria-live")
            v = await axe(pg, axe_src); DET.append({"tela": "C-03 validação", "largura": w, "violacoes": v})
            ok(not v, f"{w} axe C-03 validação: {[(x['id'], x['n']) for x in v]}")
            await f.locator(".op-pertinence-item").nth(1).locator("input[value='mantida']").check()
            await f.locator(".ls-submit").click(); await pg.wait_for_timeout(300)
            v = await axe(pg, axe_src, "document.querySelector('dialog[open]')"); DET.append({"tela": "C-03 conferência", "largura": w, "violacoes": v})
            ok(await pg.locator("dialog[open]").count() == 1 and not v, f"{w} axe conferência com resumo: {[(x['id'], x['n']) for x in v]}")
            sw = await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
            ok(sw, f"{w} C-03: sem rolagem horizontal")
            await ctx.close()
            # P-06 atualização espontânea (semente B2.6.1: stitch-s4 sem pendência)
            ctx = await b.new_context(viewport=vp); await ctx.add_init_script(init("qa-state-b261.json"))
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await go(pg, "/professor/orientacoes/?s=stitch-s4")
            d = pg.locator(".lp-ori-detail")
            if await d.locator("form").count() == 0: await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
            v = await axe(pg, axe_src); DET.append({"tela": "P-12 atualização espontânea", "largura": w, "violacoes": v})
            ok(not v and await d.get_by_label("Como a orientação ajudou?").count() == 0, f"{w} axe formulário de atualização sem a pergunta: {[(x['id'], x['n']) for x in v]}")
            await ctx.close()
        await b.close()
    if OUT: json.dump(DET, open(OUT, "w"), ensure_ascii=False, indent=1)
    ok(not errs, "sem erros de página: %s" % errs[:2])
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
