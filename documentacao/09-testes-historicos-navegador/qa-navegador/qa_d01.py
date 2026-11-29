"""QA de navegador · D-01 Visão Institucional e shell da Direção.
Confere: composição desktop e mobile (1280 e 390 px) a partir do estado real
(base e semente qa-state-c14.json), estados vazios, ausência de dados do
Stitch sem fonte, menu e barra inferior da Direção, D-05 preservada no menu,
navegação Direção ↔ Coordenação e autoria: uma decisão feita na Coordenação
a partir da D-01 fica com "Priscilla · Direção (demonstração)" e nunca com
"Coordenação". Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c14.json").read()
DIRECTION = "Priscilla · Direção (demonstração)"
FORBIDDEN = ["Teatro Carlos Gomes", "148 alunos", "Helena Albuquerque", "Sessão Diretiva", "Protocolo de Deliberação",
             "92 participantes", "Semana 12 de 18", "67%", "100%", "Portal v30", "Exportar registros", "Assinar Termo",
             "Deliberar", "Confirmar Apoio", "psicopedagogia", "terapeutas", "bolsa"]

async def ctx_for(b, w, seed=None):
    ctx = await b.new_context(viewport={"width": w, "height": 900})
    if seed:
        await ctx.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(seed))
    return ctx
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or "{}")
async def no_hscroll(pg): return await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
async def hrefs(pg, sel): return await pg.evaluate("s=>[...document.querySelectorAll(s)].map(a=>a.getAttribute('href'))", sel)

async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    await f.locator(f".op-purpose input[value='{valor}']").check()
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---------- base, desktop
        ctx = await ctx_for(b, 1280); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-01/")
        main_t = await pg.locator("main").inner_text()
        ok(await pg.locator("h1#page-title").inner_text() == "Visão institucional", "D-01: título próprio no cabeçalho Stitch")
        ok(await pg.locator(".page-heading").count() == 0, "D-01: sem cabeçalho genérico duplicado")
        ok("20 Jornadas" in main_t and "19 pessoas" in main_t, "Base: Jornadas e pessoas lidas do catálogo (agrupadas por identificador)")
        ok("Nenhuma situação institucional exige acompanhamento nesta seleção." in main_t, "Base: estado vazio da atenção institucional")
        ok("Nenhum ciclo aberto na C-06." in main_t and "Nenhuma oferta futura" in main_t, "Base: estados vazios de ciclos e ofertas")
        ok("14/09/2026" in main_t and "não tem autenticação" in main_t.lower() and "controle de acesso" in main_t, "Aviso de demonstração com data de referência e sem autenticação")
        ok("Sesc Cajuína" in main_t and "9 a 11 de outubro de 2026" in main_t, "Recital: edição, período e local do domínio")
        low = main_t.lower()
        ok(not [f for f in FORBIDDEN if f.lower() in low], "Sem dados do Stitch sem fonte nem ações de deliberação " + str([f for f in FORBIDDEN if f.lower() in low]))
        ok(await no_hscroll(pg), "1280 px base: sem rolagem horizontal")
        nav = await hrefs(pg, ".ds-nav a")
        groups = await pg.evaluate("[...document.querySelectorAll('.ds-nav-group > p')].map(p=>p.innerText.trim().toLowerCase())")
        ok(groups == ["governança institucional", "transição de ambiente", "outras áreas institucionais", "configurações"], "Menu da Direção em grupos " + str(groups))
        ok([h.split("?")[0] for h in nav[:4]] == ["/nova/direcao/d-01/", "/nova/direcao/d-02/", "/nova/direcao/d-03/", "/nova/direcao/d-04/"], "Menu: D-01 a D-04")
        ok(any(h.startswith("/nova/direcao/d-05/") for h in nav), "Menu: D-05 preservada")
        coord = [h for h in nav if "/coordenacao/" in h]
        ok(coord == ["/nova/coordenacao/inicio/?acting=direcao"], "Menu: um único acesso à Coordenação, com acting=direcao " + str(coord))
        ok(not any("/professor/" in h for h in nav), "Menu: Direção não assume o perfil Professor")
        ok("Acessar Coordenação" in await pg.locator(".ds-nav").inner_text(), "Menu: rótulo Acessar Coordenação")
        ok(await pg.locator(".ds-person").inner_text() and DIRECTION in await pg.locator(".ds-person").inner_text(), "Topo: pessoa demonstrativa da Direção")
        ok(await pg.locator("text=Exportar registros").count() == 0, "AUD-23: sem exportação integral")
        await ctx.close()
        # ---------- c14, desktop
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-01/")
        cards = await pg.locator(".di-att").count()
        kinds = await pg.evaluate("[...document.querySelectorAll('.di-att')].map(e=>e.dataset.kind)")
        ok(cards == 6 and kinds.count("support") == 3 and kinds.count("transition") == 2 and kinds.count("singular") == 1, "c14: 6 situações (3 pedidos, 2 substituições, 1 revisão Singular) " + str(kinds))
        ok("6 situações" in await pg.locator(".di-cards").inner_text(), "Panorama e lista contam o mesmo")
        att = await pg.locator(".di-att-list").inner_text()
        ok("titular mantido" in att and "Titularidade:" not in att, "Substituição não aparece como troca de titularidade (regra única)")
        links = await hrefs(pg, ".di-att .di-action")
        ok(all(("/direcao/d-02/" in h) or ("acting=direcao" in h) for h in links), "Atenção: cada item leva à D-02 ou à C com acting=direcao")
        ok(not any(x in att for x in ["NOTA RESTRITA", "Síntese da decisão", "Barreira"]), "Atenção: sem conteúdo restrito")
        s = await st(pg)
        # Contextos que não repetem o próprio tipo do pedido (na semente, alguns são iguais ao tipo).
        ctxs = [x["context"] for x in s["supports"] if x.get("context") and x["context"][:40].rstrip(".") not in x["kind"]]
        mt = await pg.locator("main").inner_text()
        ok(ctxs and not any(c[:40] in mt for c in ctxs), "Contexto dos pedidos não é exibido na D-01")
        ok("Encontro de Cordas" in await pg.locator(".di-exp-list").inner_text(), "Expansão: próxima oferta real da C-13")
        ok(await no_hscroll(pg), "1280 px c14: sem rolagem horizontal")
        before = json.dumps(await st(pg), sort_keys=True)
        await pg.reload(); await pg.wait_for_load_state("networkidle")
        ok(json.dumps(await st(pg), sort_keys=True) == before, "D-01 não grava no estado")
        # ---------- navegação Direção -> Coordenação -> Direção e autoria
        await pg.locator(".ds-nav a", has_text="Acessar Coordenação").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok(pg.url.endswith("/coordenacao/inicio/?acting=direcao"), "Acessar Coordenação abre a C-01 com acting=direcao")
        body = await pg.locator("body").inner_text()
        ok("Você está na Área da Coordenação como Direção" in body and DIRECTION in body, "C-01: identificação da Direção mantida")
        ok(all("acting=direcao" in h for h in await hrefs(pg, ".ds-nav a")), "C: menu da Coordenação preserva acting")
        await pg.get_by_role("link", name="Voltar à Direção").first.click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-01/" in pg.url, "Voltar à Direção retorna à D-01")
        await pg.locator(".di-att[data-kind=singular] .di-action").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
        ok("/coordenacao/singular/" in pg.url and "acting=direcao" in pg.url, "Revisão Singular abre a C-11 na competência da Coordenação, como Direção")
        f = pg.locator(".lg-decision form")
        async def fill(label, val):
            el = f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
            if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
            else: await el.fill(val)
        await fill("Decisão", "Manter acompanhamento"); await fill("Próxima revisão", "2026-10-10")
        await fill("Síntese da decisão · restrito", "Direção acompanha a revisão.")
        if await f.locator(".op-purpose").count(): await finalidade(f, "info")  # DN-03: só quando a decisão emite orientação
        await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
        if await pg.locator("dialog[open]").count():
            await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
        g = (await st(pg))["professor"]["singular"]["davi-v"]
        ok(g.get("author") == DIRECTION, "Decisão na C-11 feita a partir da D-01 registrada como Direção: " + str(g.get("author")))
        ok(g.get("author") != "Coordenação", "Autoria não foi trocada para Coordenação")
        await go(pg, "/direcao/d-01/")
        ok(await pg.locator(".di-att[data-kind=singular]").count() == 0, "Depois da decisão, a revisão sai da atenção (data futura)")
        await ctx.close()
        # ---------- mobile
        for seed, tag in [(None, "base"), (SEED, "c14")]:
            ctx = await ctx_for(b, 390, seed); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await go(pg, "/direcao/d-01/")
            ok(await no_hscroll(pg), f"390 px {tag}: sem rolagem horizontal")
            items = await pg.evaluate("[...document.querySelectorAll('.ds-bottomnav .ds-bottomnav-item')].map(a=>a.innerText.replace(/\\s+/g,' ').trim().split(' ').pop())")
            ok(items == ["Visão", "Sensíveis", "Acessos", "Auditoria", "Menu"], f"390 px {tag}: barra inferior " + str(items))
            cur = await pg.evaluate("[...document.querySelectorAll('.ds-bottomnav [aria-current=page]')].map(a=>a.innerText.trim().split('\\n').pop())")
            ok(cur == ["Visão"], f"390 px {tag}: Visão ativa")
            ok(await pg.locator(".di-env-link").is_visible(), f"390 px {tag}: Acessar Coordenação visível no conteúdo")
            await pg.locator("#mobile-menu").click(); await pg.wait_for_timeout(300)
            ok(await pg.locator(".ds-nav a", has_text="Acessar Coordenação").is_visible(), f"390 px {tag}: gaveta com Acessar Coordenação")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
            if seed:
                n = await pg.locator(".di-att").count()
                ok(n == 6, f"390 px {tag}: mesmas 6 situações do desktop")
                await pg.locator(".di-att-more summary").first.click()
                ok("Origem:" in await pg.locator(".di-att-more").first.inner_text(), f"390 px {tag}: detalhes recolhíveis com a origem")
            await ctx.close()
        # ---------- D-02 a D-05 continuam com o conteúdo funcional (sondas da D-02, da D-03 e da D-04 atualizadas nas respectivas incorporações Stitch)
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        for path, probe in [("/direcao/d-02/", "Situações Sensíveis"), ("/direcao/d-03/", "Governança de Acessos"),
                            ("/direcao/d-04/", "Auditoria Institucional"), ("/direcao/d-05/", "Regras e vigência")]:
            await go(pg, path)
            t = await pg.locator("main").inner_text()
            ok(probe.lower() in t.lower() and await pg.locator(".di-home").count() == 0, f"{path}: conteúdo funcional preservado, sem composição D-01")
        await ctx.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
