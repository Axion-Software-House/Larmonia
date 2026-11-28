"""QA de navegador · D-03 Governança de Acessos (cenários 1 a 17 do pedido).
Usa a base (sem concessões) e a semente qa-state-c14.json (uma concessão
registrada pela Direção). Confere lista, estados vazios, busca, filtros,
detalhe, registro com revisão, autoria, vigência pela data de referência,
versões, titularidade e C-14 inalteradas, D-04, desktop × mobile, navegação
Direção ↔ Coordenação, ausência de linguagem de permissão aplicada e de
operações sem fonte. Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c14.json").read()
DIRECTION = "Priscilla · Direção (demonstração)"
FORBIDDEN = ["#CON", "Acesso ativado", "Permissão aplicada", "Usuário liberado", "Autorização validada", "Acesso seguro",
             "Sessão segura", "Sigilo garantido", "Permissão verificada", "Ilustrativo", "Helena Albuquerque", "Aguardando autorização",
             "Solicitar ajustes", "Homologação", "restam ", "Primeiro acesso", "Exportar registros", "Clarice Antunes"]
NAME = "Prof. Concessão QA"

async def ctx_for(b, w, seed=None):
    ctx = await b.new_context(viewport={"width": w, "height": 900})
    if seed:
        await ctx.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(seed))
    return ctx
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or "{}")
async def rows(pg): return await pg.evaluate("[...document.querySelectorAll('.dg-row')].map(e=>e.dataset.concession)")
async def no_hscroll(pg): return await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def register(pg, name, values, confirm=True):
    await pg.locator(".da-who input").fill(name); await pg.wait_for_timeout(250)
    f = pg.locator(".da-form form")
    for label, val in values.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
        await pg.wait_for_timeout(60)
    await f.get_by_role("button", name="Registrar concessão").click(); await pg.wait_for_timeout(300)
    dlg = await pg.locator("dialog[open]").inner_text() if await pg.locator("dialog[open]").count() else ""
    if confirm and dlg: await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    return dlg

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---------- 2. estado vazio (base)
        ctx = await ctx_for(b, 1280); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-03/")
        t = await pg.locator("main").inner_text()
        ok("Nenhuma concessão registrada" in t and "Não há concessões extraordinárias nesta seleção." in t, "2 base: estado vazio da lista")
        ok("Selecione uma concessão" in t and "Consulte sua finalidade, seu escopo, sua vigência e seu histórico." in t, "2 base: estado vazio do detalhe")
        ok(not [f for f in FORBIDDEN if f.lower() in t.lower()], "16 sem linguagem de permissão aplicada nem dados do Stitch " + str([f for f in FORBIDDEN if f.lower() in t.lower()]))
        ok(await pg.locator(".da-who input").input_value() == "", "Sem destinatário fixo pré-preenchido")
        ok(await pg.locator(".ds-nav [aria-current=page]").inner_text() == "Governança de acessos", "Shell: só o item ativo muda")
        await ctx.close()
        # ---------- c14 desktop
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-03/")
        s0 = await st(pg)
        keys = sorted(k[7:] for k in s0.get("institutional", {}) if k.startswith("access:"))
        ok(sorted(await rows(pg)) == keys, f"1 lista: concessões do domínio {keys}")
        cards = [await pg.locator(".da-cards .di-card-value").nth(i).inner_text() for i in range(4)]
        ok(cards == ["1", "1", "0", "0"], f"Panorama derivado dos registros {cards}")
        # 5. detalhe
        await pg.locator('.dg-row[data-concession="Profª Juliana Meireles"]').click(); await pg.wait_for_timeout(300)
        det = await pg.locator(".dg-detail").inner_text()
        rec0 = s0["institutional"]["access:Profª Juliana Meireles"]
        ok("Profª Juliana Meireles" in det and rec0["Escopo"] in det and rec0["Justificativa"] in det and "12/09/2026" in det and "16/09/2026" in det, "5 detalhe: mesmo registro")
        ok("Em vigor" in det and "na data de referência (14/09/2026)" in det.lower(), "9 vigência pela data de referência (12 a 16/09 em vigor em 14/09)")
        ok("Nenhuma movimentação adicional registrada." in det, "Histórico vazio: texto do pedido")
        ok("Substituição temporária na C-14" in det, "Relação com a C-14 só como consulta (mesmo nome)")
        # 3/4. busca e filtros
        await pg.locator(".dg-search input").fill("davi melo"); await pg.wait_for_timeout(200)
        ok(await rows(pg) == ["Profª Juliana Meireles"], "3 busca pelo escopo encontra a concessão")
        await pg.locator(".dg-search input").fill("inexistente qa"); await pg.wait_for_timeout(200)
        ok("Nenhuma concessão registrada" in await pg.locator(".dg-list").inner_text(), "3 busca sem resultado: estado vazio")
        await pg.locator(".dg-search input").fill("")
        await pg.get_by_role("button", name=re.compile(r"^Programadas")).click(); await pg.wait_for_timeout(200)
        ok(await rows(pg) == [], "4 filtro Programadas usa a situação calculada")
        await pg.get_by_role("button", name=re.compile(r"^Todas")).click(); await pg.wait_for_timeout(150)
        opts = await pg.locator(".dg-select select option").all_inner_texts()
        ok(opts == ["Todos", "Professor substituto"], f"4 filtro Papel só com papéis registrados {opts}")
        # 17. operações sem fonte
        btns = [x.strip() for x in await pg.locator("main button").all_inner_texts()]
        ok(not any(re.search(r"Encerrar concessão|Editar vigência|Renovar", x) for x in btns), "17 sem botões de encerrar, editar ou renovar simulados")
        # 6/7/8. registro com revisão
        before = await st(pg)
        dlg = await register(pg, NAME, {"Papel": "Apoio autorizado", "Escopo registrado": "Consulta às sínteses da Jornada de Caio QA", "Início": "2026-09-20", "Término": "2026-10-20", "Situação registrada": "Ativo", "Finalidade e justificativa": "Finalidade QA registrada"})
        ok(NAME in dlg and DIRECTION in dlg and "Consulta às sínteses da Jornada de Caio QA" in dlg and "2026-09-20" in dlg and "2026-10-20" in dlg and "Finalidade QA registrada" in dlg, "7 revisão mostra destinatário, escopo, vigência, finalidade e responsável")
        after = await st(pg)
        rec = after["institutional"].get("access:" + NAME, {})
        ok(rec.get("version") == 1 and rec.get("Escopo") == "Consulta às sínteses da Jornada de Caio QA", "6 concessão registrada")
        ok(rec.get("author") == DIRECTION, "8 autoria da Direção demonstrativa")
        changed = [k for k in after if after[k] != before.get(k)]
        ok(changed == ["institutional"] or sorted(changed) == ["institutional", "professor"], f"6 só a estrutura institucional mudou {changed}")
        if "professor" in changed:
            diff = [k for k in after["professor"] if after["professor"][k] != before["professor"].get(k)]
            ok(diff == ["nextDraftResolved"], f"6 professor: só o marcador de rascunho do formulário {diff}")
        ok(after["institutional"]["access:Profª Juliana Meireles"] == before["institutional"]["access:Profª Juliana Meireles"], "6 outra concessão inalterada")
        ok(after["coordination"] == before["coordination"], "11/12 transições e titulares da C-14 inalterados")
        ok(after["institutional"]["audit"][0]["key"] == "access:" + NAME, "13 evento consultável na D-04")
        ok(sorted(await rows(pg)) == sorted(keys + [NAME]), "1 lista inclui a nova concessão")
        await pg.locator(f'.dg-row[data-concession="{NAME}"]').click(); await pg.wait_for_timeout(300)
        ok("Programada" in await pg.locator(".dg-selected").inner_text(), "9 início em 20/09: programada em 14/09")
        # 10. nova versão (operação existente)
        await pg.get_by_role("button", name=re.compile("Registrar nova versão")).click(); await pg.wait_for_timeout(400)
        ok(await pg.locator(".da-who input").input_value() == NAME and "Nova versão 2" in await pg.locator(".da-form").inner_text(), "10 nova versão pré-preenche o mesmo registro")
        await register(pg, NAME, {"Situação registrada": "Revogado"})
        rec2 = (await st(pg))["institutional"]["access:" + NAME]
        ok(rec2["version"] == 2 and rec2["previous"]["version"] == 1 and rec2["previous"]["Situação"] == "Ativo" and rec2["previous"]["at"] == rec["at"] and rec2["previous"]["author"] == DIRECTION, "10 versão anterior preservada com autoria e data")
        await pg.locator(f'.dg-row[data-concession="{NAME}"]').click(); await pg.wait_for_timeout(300)
        det = await pg.locator(".dg-detail").inner_text()
        ok("Encerrada" in det and "Versão 1" in det and "Revogado" in det, "10 histórico com a versão anterior; situação encerrada")
        # validações
        dlg = await register(pg, "Prof. Datas QA", {"Escopo registrado": "x", "Início": "2026-10-10", "Término": "2026-10-01", "Finalidade e justificativa": "y"})
        await pg.wait_for_timeout(300)
        s_bad = await st(pg)
        ok("access:Prof. Datas QA" not in s_bad["institutional"], "Validação existente: término antes do início não grava")
        if await pg.locator("dialog[open]").count(): await pg.keyboard.press("Escape")
        # 11. titularidade em todas as Jornadas (C-14)
        await go(pg, "/coordenacao/transicoes/?j=davi-v&acting=direcao")
        body = await pg.locator("body").inner_text()
        ok("Prof. Rafael Mendonça" in body and "JUSTIFICATIVA RESTRITA" not in body, "11/12 C-14: titular preservado e justificativa da D-03 não exibida")
        # 13. D-04
        await go(pg, "/direcao/d-04/")
        # Sonda atualizada na incorporação Stitch da D-04: a D-04 não mostra mais a chave bruta,
        # e sim uma linha por versão da concessão (mesma intenção do cenário 13).
        ents = await pg.evaluate("[...document.querySelectorAll('.dg-row')].map(e=>e.dataset.entry)")
        ok(("registro:access:" + NAME + ":1") in ents and ("registro:access:" + NAME + ":2") in ents and NAME in await pg.locator("main").inner_text(), "13 D-04 lista os registros da concessão")
        # 15. navegação
        await go(pg, "/direcao/d-03/")
        await pg.locator(".ds-nav a", has_text="Acessar Coordenação").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok(pg.url.endswith("/coordenacao/inicio/?acting=direcao") and DIRECTION in await pg.locator("body").inner_text(), "15 D-03 → Coordenação como Direção")
        await pg.get_by_role("link", name="Voltar à Direção").first.click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-01/" in pg.url, "15 Voltar à Direção")
        await pg.locator(".ds-nav a", has_text="Governança de acessos").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-03/" in pg.url and NAME in await pg.locator(".dg-list").inner_text(), "15 de volta à D-03 com o registro preservado")
        state_now = await st(pg)
        await ctx.close()
        # ---------- 14. mobile com o mesmo estado
        m = await b.new_context(viewport={"width": 390, "height": 844}); mp = await m.new_page(); mp.on("pageerror", lambda e: errs.append(str(e)))
        await mp.goto(B + "/"); await mp.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(state_now))
        await go(mp, "/direcao/d-03/")
        mcards = [await mp.locator(".da-cards .di-card-value").nth(i).inner_text() for i in range(4)]
        ok(mcards == ["2", "1", "0", "1"] and sorted(await rows(mp)) == sorted(keys + [NAME]), f"14 mobile: mesmos dados e estados {mcards}")
        ok(await no_hscroll(mp), "14 390 px: sem rolagem horizontal")
        items = await mp.evaluate("[...document.querySelectorAll('.ds-bottomnav .ds-bottomnav-item')].map(a=>a.innerText.replace(/\\s+/g,' ').trim().split(' ').pop())")
        cur = await mp.evaluate("[...document.querySelectorAll('.ds-bottomnav [aria-current=page]')].map(a=>a.innerText.trim().split('\\n').pop())")
        ok(items == ["Visão", "Sensíveis", "Acessos", "Auditoria", "Menu"] and cur == ["Acessos"], "14 barra inferior do shell, Acessos ativa")
        await mp.locator(f'.dg-row[data-concession="{NAME}"]').click(); await mp.wait_for_timeout(500)
        top = await mp.evaluate("document.querySelector('.dg-detail').getBoundingClientRect().top")
        ok(abs(top) < 120 and "Encerrada" in await mp.locator(".dg-selected").inner_text(), "14 mobile: seleção leva ao detalhe, mesma situação")
        await m.close()
        # 8. justificativa fora das telas do Professor e da Coordenação
        pc = await b.new_context(viewport={"width": 1280, "height": 900}); pp = await pc.new_page()
        await pp.goto(B + "/"); await pp.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(state_now))
        for path in ["/professor/inicio/", "/professor/jornada/?j=caio-g", "/coordenacao/inicio/", "/coordenacao/transicoes/?j=caio-g"]:
            await go(pp, path)
            ok("Finalidade QA registrada" not in await pp.locator("body").inner_text(), f"Restrito: justificativa ausente em {path}")
        await pc.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
