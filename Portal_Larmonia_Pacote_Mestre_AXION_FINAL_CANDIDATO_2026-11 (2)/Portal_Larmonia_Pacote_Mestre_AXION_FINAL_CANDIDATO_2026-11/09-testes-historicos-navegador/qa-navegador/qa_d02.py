"""QA de navegador · D-02 Situações Sensíveis (cenários 1 a 14 do pedido).
Usa a semente qa-state-c14.json e a base. Confere lista pelo recorte de
leitura da D-01, busca, filtros, detalhe, decisão vinculada à situação,
versões, autoria da Direção demonstrativa, informação restrita fora das telas
do Professor, desktop × mobile, navegação D-01 ↔ D-02, Direção ↔
Coordenação, estado vazio, registros antigos e ausência de operações não
previstas. Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c14.json").read()
DIRECTION = "Priscilla · Direção (demonstração)"
FORBIDDEN = ["#SIT", "Homologado", "Ativo para deliberação", "Helena Albuquerque", "sincronizad", "Solicitar parecer",
             "anotações preliminares", "Atualizar registros", "Assinatura concluída", "Deliberação certificada",
             "Autorização validada", "Sessão segura", "Acesso certificado", "Sigilo garantido", "Autenticação validada",
             "Permissão verificada", "Exportar registros", "Ciclo II"]
FUND = "FUNDAMENTACAO RESTRITA DIRECAO QA"
ORIENT = "ORIENTACAO COMPARTILHAVEL DIRECAO QA"

async def ctx_for(b, w, seed=None):
    ctx = await b.new_context(viewport={"width": w, "height": 900})
    if seed:
        await ctx.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(seed))
    return ctx
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or "{}")
async def rows(pg): return await pg.evaluate("[...document.querySelectorAll('.dg-row')].map(e=>e.dataset.support)")
async def no_hscroll(pg): return await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    await f.locator(f".op-purpose input[value='{valor}']").check()
async def decide(pg, values):
    f = pg.locator(".dg-decision form")
    for label, val in values.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
        await pg.wait_for_timeout(80)
    if values.get("Compartilhamento com o professor") == "Orientação específica ao professor": await finalidade(f, "info")
    await f.get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300)
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---------- 12. ausência de dados (base)
        ctx = await ctx_for(b, 1280); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-02/")
        t = await pg.locator("main").inner_text()
        ok("Nenhuma situação nesta seleção" in t and "Não há situações institucionais correspondentes aos filtros utilizados." in t, "12 base: estado vazio da lista")
        ok("Selecione uma situação" in t and "Consulte seu contexto, seus encaminhamentos e seu histórico." in t, "12 base: estado vazio do detalhe")
        ok(not [f for f in FORBIDDEN if f.lower() in t.lower()], "Sem termos do Stitch sem fonte nem de segurança declarada " + str([f for f in FORBIDDEN if f.lower() in t.lower()]))
        ok(await pg.locator(".ds-nav [aria-current=page]").inner_text() == "Situações sensíveis", "Shell: só o item ativo muda para Situações sensíveis")
        await ctx.close()
        # ---------- c14 desktop
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-02/")
        s = await st(pg)
        expected = [x["id"] for x in s["supports"] if x["state"] not in ("Concluído", "Cancelado") and (x.get("coordPriority") in ("Urgente", "Alta") or (x.get("deadline") and x["deadline"] < "2026-09-14"))]
        got = await rows(pg)
        ok(sorted(got) == sorted(expected) and len(got) == 3, f"1 lista: só os pedidos do recorte sustentado pelo domínio {got}")
        await go(pg, "/direcao/d-01/")
        d01 = await pg.evaluate("[...document.querySelectorAll('.di-att[data-kind=support] .di-action')].map(a=>new URL(a.href).searchParams.get('s'))")
        ok(sorted(d01) == sorted(got), "1 lista: mesmos pedidos que a D-01 encaminha à D-02")
        await go(pg, "/direcao/d-02/")
        # 3. filtros
        await pg.get_by_role("button", name=re.compile("Todos os pedidos")).click(); await pg.wait_for_timeout(200)
        ok(len(await rows(pg)) == len(s["supports"]), "3 filtros: Todos os pedidos mostra o histórico completo (inclui encerrados)")
        await pg.locator(".dg-select select").select_option("Concluído"); await pg.wait_for_timeout(200)
        conc = [x["id"] for x in s["supports"] if x["state"] == "Concluído"]
        ok(sorted(await rows(pg)) == sorted(conc), "3 filtros: situação do pedido usa o estado existente")
        opts = await pg.locator(".dg-select select option").all_inner_texts()
        ok(set(opts[1:]) <= {x["state"] for x in s["supports"]}, "3 filtros: só estados existentes no domínio")
        await pg.locator(".dg-select select").select_option(""); await pg.wait_for_timeout(150)
        # 2. busca
        await pg.locator(".dg-search input").fill("davi"); await pg.wait_for_timeout(200)
        found = await rows(pg)
        ok(found and all(next(x for x in s["supports"] if x["id"] == i)["person"] == "davi-v" for i in found), f"2 busca: só a Jornada encontrada {found}")
        await pg.locator(".dg-search input").fill("helena duarte"); await pg.wait_for_timeout(200)
        hel = await rows(pg)
        ok(hel and all(next(x for x in s["supports"] if x["id"] == i)["person"] == "helena-v" for i in hel), "2 busca: Helena (Violino) sem misturar a Jornada de Canto")
        await pg.locator(".dg-search input").fill("zzz sem resultado"); await pg.wait_for_timeout(200)
        ok("Nenhuma situação nesta seleção" in await pg.locator(".dg-list").inner_text(), "12 filtros sem resultado: estado vazio")
        await pg.locator(".dg-search input").fill(""); await pg.get_by_role("button", name=re.compile("Atenção institucional")).click(); await pg.wait_for_timeout(200)
        # 4. detalhe
        target = "stitch-s2"
        await pg.locator(f'.dg-row[data-support="{target}"]').click(); await pg.wait_for_timeout(300)
        sup = next(x for x in s["supports"] if x["id"] == target)
        ok(await pg.locator(".dg-selected-title").inner_text() == sup["kind"] and sup["context"][:60] in await pg.locator(".dg-detail").inner_text(), "4 detalhe: mesmo registro do card")
        ok(await pg.locator(f'.dg-row[data-support="{target}"]').get_attribute("aria-pressed") == "true", "4 detalhe: card selecionado marcado")
        det = await pg.locator(".dg-detail").inner_text()
        internal = [l["text"] for x in s["supports"] for l in x["log"] if l.get("internal")]
        ok(not any(t[:30] in det for t in internal), "Restrito: entradas internas da Coordenação não aparecem")
        # 14. sem operações não previstas
        ok(await pg.locator(".dg-detail form").count() == 1, "14 um único formulário (decisão do domínio)")
        btn = [x.strip() for x in await pg.locator(".dg-detail button").all_inner_texts()]
        ok(btn == ["Conferir decisão institucional"], f"14 nenhuma outra operação na tela {btn}")
        # 5/6/7. decisão
        before = await st(pg)
        await decide(pg, {"Decisão e fundamentação": FUND, "Responsável pela continuidade": "Coordenação", "Prazo · próxima revisão": "2026-10-15", "Compartilhamento com o professor": "Orientação específica ao professor", "Orientação compartilhável com o professor": ORIENT})
        after = await st(pg)
        rec = after.get("institutional", {}).get("decision:" + target, {})
        ok(rec.get("version") == 1 and rec.get("Decisão e justificativa") == FUND, "5 decisão registrada na situação correta")
        others = [k for k in after.get("institutional", {}) if k.startswith("decision:") and k != "decision:" + target]
        ok(not others, "5 nenhuma outra situação recebeu decisão")
        changed = [x["id"] for x, y in zip(before["supports"], after["supports"]) if x != y]
        ok(changed == [target], f"5 só o pedido correspondente mudou {changed}")
        tgt_b = next(x for x in before["supports"] if x["id"] == target); tgt_a = next(x for x in after["supports"] if x["id"] == target)
        ok(tgt_a["log"][:len(tgt_b["log"])] == tgt_b["log"] and len(tgt_a["log"]) == len(tgt_b["log"]) + 1, "6 histórico acrescido sem apagar registros")
        ok(rec.get("author") == DIRECTION and tgt_a["log"][-1]["author"] == DIRECTION, "7 autoria da Direção demonstrativa: " + str(rec.get("author")))
        ok(tgt_a["state"] == tgt_b["state"], "Estado do pedido não alterado pela deliberação")
        ok(FUND not in json.dumps(after["supports"]), "8 fundamentação fora do pedido")
        det = await pg.locator(".dg-detail").inner_text()
        ok("Decisão institucional · versão 1" in det and DIRECTION in det, "6 histórico mostra a nova decisão")
        # 13. registros antigos preservam autoria e data
        old = tgt_b["log"][0]
        ok(old["author"] in det and ("Pedido registrado" in det), "13 registro antigo com autoria original")
        # segunda versão
        await decide(pg, {"Decisão e fundamentação": FUND + " V2", "Compartilhamento com o professor": "Somente equipe autorizada"})
        rec2 = (await st(pg))["institutional"]["decision:" + target]
        ok(rec2["version"] == 2 and rec2["previous"]["version"] == 1 and rec2["previous"]["Decisão e justificativa"] == FUND and rec2["previous"]["at"] == rec["at"], "6/13 v2 preserva a v1 com autoria e data")
        # 9. desktop × mobile
        state_now = await st(pg)
        dtxt = await pg.locator(".dg-selected").inner_text()
        await ctx.close()
        mctx = await b.new_context(viewport={"width": 390, "height": 844}); m = await mctx.new_page(); m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(B + "/"); await m.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(state_now))
        await go(m, f"/direcao/d-02/?s={target}")
        mtxt = await m.locator(".dg-selected").inner_text()
        ok("versão 2" in dtxt and "versão 2" in mtxt and await rows(m) == got, "9 desktop e mobile: mesma decisão (v2) e mesma lista")
        ok(await no_hscroll(m), "16 390 px: sem rolagem horizontal")
        items = await m.evaluate("[...document.querySelectorAll('.ds-bottomnav .ds-bottomnav-item')].map(a=>a.innerText.replace(/\\s+/g,' ').trim().split(' ').pop())")
        cur = await m.evaluate("[...document.querySelectorAll('.ds-bottomnav [aria-current=page]')].map(a=>a.innerText.trim().split('\\n').pop())")
        ok(items == ["Visão", "Sensíveis", "Acessos", "Auditoria", "Menu"] and cur == ["Sensíveis"], "16 barra inferior do shell, Sensíveis ativa")
        await m.locator(".dg-history-m summary").click(); await m.wait_for_timeout(200)
        ok("Decisão institucional · versão 1" in await m.locator(".dg-history-m").inner_text(), "16 histórico recolhível no mobile com as versões")
        await m.locator('.dg-row[data-support="stitch-s1"]').click(); await m.wait_for_timeout(500)
        top = await m.evaluate("document.querySelector('.dg-detail').getBoundingClientRect().top")
        ok(abs(top) < 120 and "Dificuldade de retomada" in await m.locator(".dg-selected-title").inner_text(), "16 mobile: selecionar leva ao detalhe")
        await mctx.close()
        # 8. professor não vê a fundamentação
        pctx = await b.new_context(viewport={"width": 1280, "height": 900}); pp = await pctx.new_page(); pp.on("pageerror", lambda e: errs.append(str(e)))
        await pp.goto(B + "/"); await pp.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(state_now))
        seen_orient = False
        for path in [f"/professor/jornada/?j={sup['person']}", f"/professor/apoio/?j={sup['person']}&s={target}", "/professor/orientacoes/", f"/professor/historico/?j={sup['person']}", "/professor/inicio/"]:
            await go(pp, path); body = await pp.locator("body").inner_text()
            ok(FUND not in body, f"8 {path}: fundamentação da Direção ausente")
            seen_orient = seen_orient or ORIENT in body
        ok(seen_orient, "8 a orientação compartilhável chega ao professor")
        await pctx.close()
        # 10/11. navegação
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-01/")
        await pg.locator(".di-att[data-kind=support] .di-action").first.click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-02/" in pg.url and await pg.locator(".dg-selected").count() == 1, "10 D-01 → D-02 abre a situação encaminhada")
        await pg.locator(".ds-nav a", has_text="Visão institucional").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-01/" in pg.url and await pg.locator(".di-home").count() == 1, "10 D-02 → D-01")
        await go(pg, "/direcao/d-02/?s=stitch-s1")
        await pg.locator(".dg-link", has_text="Pedido na Coordenação").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        body = await pg.locator("body").inner_text()
        ok("/coordenacao/pedido/" in pg.url and "acting=direcao" in pg.url and DIRECTION in body and "Você está na Área da Coordenação como Direção" in body, "11 D-02 → C-03 como Direção")
        await pg.get_by_role("link", name="Voltar à Direção").first.click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-01/" in pg.url, "11 Voltar à Direção retorna ao ambiente da Direção")
        await go(pg, "/direcao/d-02/")
        await pg.locator(".ds-nav a", has_text="Acessar Coordenação").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok(pg.url.endswith("/coordenacao/inicio/?acting=direcao"), "11 Acessar Coordenação a partir da D-02")
        await ctx.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
