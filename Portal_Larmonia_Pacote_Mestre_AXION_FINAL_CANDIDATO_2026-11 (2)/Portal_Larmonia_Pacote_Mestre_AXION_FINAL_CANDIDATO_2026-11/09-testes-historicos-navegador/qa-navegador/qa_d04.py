"""QA de navegador · D-04 Auditoria Institucional e AUD-22 (pontos 1 a 5 e 9).
Usa a base, a semente qa-state-c14.json e a qa-state-c09.json. Confere fontes
(registros versionados e eventos), versões e alterações, autoria, conteúdo
restrito só no detalhe, formação só com metadados, filtros e busca, desktop ×
mobile, navegação, ausência de exportação e de edição, e a autoria nas telas
corrigidas (P-03, P-15, C-03, C-08 e decisão de experiência na C-09).
Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
C14 = json.loads(open("qa-state-c14.json").read())
C09 = json.loads(open("qa-state-c09.json").read())
DIR = "Priscilla · Direção (demonstração)"
FORBIDDEN = ["Exportar", "PDF", "#REG", "Homologad", "Histórico Seguro", "Integridade de Registros", "Rastreamento Ativo",
             "Auditabilidade", "Registros auditados", "Sessão de Governança", "Autoria Efetiva", "certificad", "Teatro Carlos Gomes", "Helena Albuquerque"]
NA = "Autoria não informada"

async def page(b, w, state=None):
    ctx = await b.new_context(viewport={"width": w, "height": 900}); pg = await ctx.new_page()
    await pg.goto(B + "/")
    if state is not None: await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(state))
    return ctx, pg
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or "{}")
async def rows(pg): return await pg.evaluate("[...document.querySelectorAll('.dg-row')].map(e=>e.dataset.entry)")
async def no_hscroll(pg): return await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def fill_submit(pg, form, values, button):
    for label, val in values.items():
        el = field(form, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
        await pg.wait_for_timeout(60)
    await form.get_by_role("button", name=re.compile(button)).click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count(): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
def versions_count(s):
    n = 0
    for k, v in (s.get("institutional") or {}).items():
        if k == "audit": continue
        while isinstance(v, dict) and v: n += 1; v = v.get("previous")
    return n

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---------- base: estados vazios
        ctx, pg = await page(b, 1280); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-04/")
        t = await pg.locator("main").inner_text()
        ok("Nenhum registro nesta seleção" in t and "Selecione um registro" in t, "Base: estados vazios")
        ok("Consulta demonstrativa dos registros disponíveis no Portal. A auditoria institucional efetiva dependerá de autenticação, autorização e registro no servidor." in t, "Aviso de consulta demonstrativa")
        ok(not [f for f in FORBIDDEN if f.lower() in t.lower()], "Sem exportação, protocolo, certificação ou dados do Stitch " + str([f for f in FORBIDDEN if f.lower() in t.lower()]))
        ok(await pg.locator(".ds-nav [aria-current=page]").inner_text() == "Auditoria", "Shell: só Auditoria ativa")
        await ctx.close()
        # ---------- c14: fontes existentes
        ctx, pg = await page(b, 1280, C14); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-04/")
        ok(len(await rows(pg)) == versions_count(C14) + len(C14.get("events", [])), f"Lista = versões dos registros + eventos ({versions_count(C14)})")
        ok(await pg.locator("main form").count() == 0 and not [x for x in await pg.locator("main button").all_inner_texts() if re.search(r"Exportar|Editar|Corrigir|Excluir|Salvar", x)], "Sem formulário, edição ou exportação")
        acc = C14["institutional"]["access:Profª Juliana Meireles"]["Justificativa"]
        lst = await pg.locator(".dg-list").inner_text()
        ok(acc not in lst, "Justificativa da D-03 fora da lista")
        await pg.locator('.dg-row[data-entry^="registro:access:"]').first.click(); await pg.wait_for_timeout(300)
        det = await pg.locator(".dg-detail").inner_text()
        ok(acc in det and "restrito à direção" in det.lower() and DIR in det, "Detalhe da concessão: justificativa marcada como restrita e autoria registrada")
        ok("Em vigor" in det and "Registro original: não há versão anterior." in det, "Situação da concessão pela data de referência; registro original")
        # registros gerados pela interface: D-02 (2 versões) e D-03
        before = await st(pg)
        await go(pg, "/direcao/d-02/?s=stitch-s2")
        await fill_submit(pg, pg.locator(".dg-decision form"), {"Decisão e fundamentação": "FUNDAMENTACAO D04 QA V1", "Prazo · próxima revisão": "2026-09-30"}, "Conferir decisão")
        await fill_submit(pg, pg.locator(".dg-decision form"), {"Decisão e fundamentação": "FUNDAMENTACAO D04 QA V2", "Prazo · próxima revisão": "2026-10-10"}, "Conferir decisão")
        await go(pg, "/direcao/d-03/")
        await pg.locator(".da-who input").fill("Prof. Auditoria QA"); await pg.wait_for_timeout(250)
        await fill_submit(pg, pg.locator(".da-form form"), {"Escopo registrado": "ESCOPO D04 QA", "Início": "2026-09-01", "Término": "2026-09-30", "Finalidade e justificativa": "JUSTIFICATIVA D04 QA"}, "Registrar concessão")
        mid = await st(pg)
        await go(pg, "/direcao/d-04/")
        rs = await rows(pg)
        ok("registro:decision:stitch-s2:2" in rs and "registro:decision:stitch-s2:1" in rs and "registro:access:Prof. Auditoria QA:1" in rs, "Decisões e concessão novas aparecem, uma linha por versão")
        ok(rs[:3] == ["registro:access:Prof. Auditoria QA:1", "registro:decision:stitch-s2:2", "registro:decision:stitch-s2:1"], "Ordem cronológica decrescente; o mais recente aberto por padrão")
        lst = await pg.locator(".dg-list").inner_text()
        ok("FUNDAMENTACAO D04 QA" not in lst and "JUSTIFICATIVA D04 QA" not in lst, "Lista sem conteúdo restrito")
        await pg.locator('.dg-row[data-entry="registro:decision:stitch-s2:2"]').click(); await pg.wait_for_timeout(300)
        det = await pg.locator(".dg-detail").inner_text()
        ok("versão 2 de 2" in det.lower() and DIR in det and "FUNDAMENTACAO D04 QA V2" in det, "Decisão D-02 v2: autoria da Direção e fundamentação no detalhe")
        ok("Antes: FUNDAMENTACAO D04 QA V1" in det and "Depois: FUNDAMENTACAO D04 QA V2" in det and "Antes: 2026-09-30" in det, "Alterações entre versões")
        ok("10/10/2026" in det and "Somente equipe autorizada" in det, "Encaminhamentos da decisão vigente")
        await pg.get_by_role("button", name="Consultar esta versão").first.click(); await pg.wait_for_timeout(300)
        det1 = await pg.locator(".dg-detail").inner_text()
        ok("versão 1 de 2" in det1.lower() and "Registro original: não há versão anterior." in det1, "Versão anterior consultável, registro original preservado")
        # 13. preservação: a consulta não grava
        ok(await st(pg) == mid, "Consulta não altera o estado")
        ok(mid["institutional"]["decision:stitch-s2"]["previous"]["Decisão e justificativa"] == "FUNDAMENTACAO D04 QA V1", "Versão anterior preservada no registro")
        # busca e filtros
        await pg.locator(".dg-search input").fill("auditoria qa"); await pg.wait_for_timeout(200)
        ok(await rows(pg) == ["registro:access:Prof. Auditoria QA:1"], "Busca pelo destinatário")
        await pg.locator(".dg-search input").fill(""); await pg.locator(".dg-select select").select_option("Decisão institucional"); await pg.wait_for_timeout(200)
        ok(sorted(await rows(pg)) == ["registro:decision:stitch-s2:1", "registro:decision:stitch-s2:2"], "Filtro por tipo existente")
        await pg.locator(".dg-select select").select_option("")
        await pg.get_by_role("button", name=re.compile(r"^Eventos pedagógicos")).click(); await pg.wait_for_timeout(200)
        ok(await rows(pg) == [] and "Nenhum registro nesta seleção" in await pg.locator(".dg-list").inner_text(), "Filtro de fonte: sem eventos na c14, estado vazio")
        await pg.get_by_role("button", name=re.compile(r"^Todos")).click()
        await pg.locator(".dz-dates input").nth(0).fill("2099-01-01"); await pg.wait_for_timeout(200)
        ok(await rows(pg) == [], "Filtro de período pelos carimbos reais")
        await pg.locator(".dz-dates input").nth(0).fill(""); await pg.wait_for_timeout(200)
        # links D-02 e navegação
        await pg.locator('.dg-row[data-entry="registro:decision:stitch-s2:2"]').click(); await pg.wait_for_timeout(300)
        await pg.locator(".dg-detail .dg-link", has_text="Consultar na tela de origem").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-02/" in pg.url and "stitch-s2" in pg.url and "versão 2" in await pg.locator(".dg-selected").inner_text(), "Link abre a D-02 com a situação e a mesma versão")
        await pg.locator(".ds-nav a", has_text="Acessar Coordenação").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok(pg.url.endswith("/coordenacao/inicio/?acting=direcao") and DIR in await pg.locator("body").inner_text(), "Direção → Coordenação")
        await pg.get_by_role("link", name="Voltar à Direção").first.click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        await pg.locator(".ds-nav a", has_text="Auditoria").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok("/direcao/d-04/" in pg.url and len(await rows(pg)) == len(rs), "Coordenação → Direção → D-04 com os mesmos registros")
        state_now = await st(pg)
        await ctx.close()
        # ---------- mobile: mesmo estado
        ctx, m = await page(b, 390, state_now); m.on("pageerror", lambda e: errs.append(str(e)))
        await go(m, "/direcao/d-04/")
        ok(await rows(m) == rs, "Mobile: mesma lista e ordem")
        ok(await no_hscroll(m), "390 px: sem rolagem horizontal")
        items = await m.evaluate("[...document.querySelectorAll('.ds-bottomnav .ds-bottomnav-item')].map(a=>a.innerText.replace(/\\s+/g,' ').trim().split(' ').pop())")
        cur = await m.evaluate("[...document.querySelectorAll('.ds-bottomnav [aria-current=page]')].map(a=>a.innerText.trim().split('\\n').pop())")
        ok(items == ["Visão", "Sensíveis", "Acessos", "Auditoria", "Menu"] and cur == ["Auditoria"], "Barra inferior do shell, Auditoria ativa")
        await m.locator('.dg-row[data-entry="registro:decision:stitch-s2:2"]').click(); await m.wait_for_timeout(500)
        top = await m.evaluate("document.querySelector('.dg-detail').getBoundingClientRect().top")
        mdet = await m.locator(".dg-detail").inner_text()
        ok(abs(top) < 120 and "versão 2 de 2" in mdet.lower() and DIR in mdet, "Mobile: seleção leva ao detalhe, mesma versão e autoria")
        await ctx.close()
        # ---------- formação: só metadados (E1); registro sem autor; evento sem autor
        s = json.loads(json.dumps(C14))
        s["institutional"]["reflection:qa"] = {"Minha reflexão": "REFLEXAO PESSOAL QA", "version": 1, "at": "2026-09-13T10:00:00Z", "author": "Prof(a) Marina Alves"}
        s["institutional"]["settings"] = {"Revisão da jornada": "Mensal", "version": 1, "at": "2026-09-13T09:00:00Z"}
        s["events"] = [{"id": "qa-ev", "title": "Registro de aula salvo", "text": "FOCO AULA QA", "members": ["helena-v"], "at": "2026-09-13T08:00:00Z", "author": ""}]
        ctx, pg = await page(b, 1280, s); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/direcao/d-04/")
        await pg.locator('.dg-row[data-entry="registro:reflection:qa:1"]').click(); await pg.wait_for_timeout(300)
        det = await pg.locator(".dg-detail").inner_text()
        ok("REFLEXAO PESSOAL QA" not in await pg.locator("main").inner_text() and "Reflexão de formação" in det and "Prof(a) Marina Alves" in det and "Conteúdo não exibido na D-04" in det, "Formação: tipo, origem, data e autoria registrada, sem conteúdo (E1)")
        await pg.locator('.dg-row[data-entry="registro:settings:1"]').click(); await pg.wait_for_timeout(300)
        ok(NA in await pg.locator(".dg-detail").inner_text(), "Registro institucional sem autor: Autoria não informada")
        await pg.locator('.dg-row[data-entry="evento:qa-ev"]').click(); await pg.wait_for_timeout(300)
        det = await pg.locator(".dg-detail").inner_text()
        ok(NA in det and "FOCO AULA QA" in det and "não guarda versões" in det and "FOCO AULA QA" not in await pg.locator(".dg-list").inner_text(), "Evento simples sem autor: sem versões, texto só no detalhe")
        await ctx.close()
        # ---------- AUD-22 nas telas corrigidas
        a = json.loads(open("../codigo/src/data/legacy-v18.json").read())["integrated"]
        a.setdefault("indications", []).append({"id": "qa-ind-sem-autor", "person": "helena-v", "type": "Encontro Musical", "state": "Em análise", "date": "2026-09-10"})
        a["professor"]["guidance"]["Formação Musical"] = {"title": "Orientação QA sem autor", "text": "Texto QA", "version": 1, "date": "10/09/2026"}
        a["professor"]["supportTickets"] = [{"id": "qa-tk", "kind": "Outro problema", "screen": "P-01", "occurredAt": "hoje", "text": "Chamado QA", "state": "Aguardando análise técnica", "requester": "professor"}]
        ctx, pg = await page(b, 1280, a); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/professor/jornada/?j=helena-v")
        body = await pg.locator("main").inner_text()
        ok("Indicação de autoria não informada" in body and "Indicação de Prof(a) Marina Alves" not in body, "1 P-03: indicação sem autor não recebe nome fixo")
        # B2.3 · DN-02: sem origem registrada não se presume a Coordenação; sem autoria, "Autoria não informada".
        ok("Autoria não informada" in body and "Origem: Coordenação" not in body, "6 P-03: orientação sem autor e sem origem: autoria não informada, sem origem presumida")
        await go(pg, "/professor/perfil/?item-tech-mine-professor=qa-tk")
        body = await pg.locator("main").inner_text()
        ok("Chamado QA" in body and NA in body and "Prof(a) Marina Alves · P-01" not in body, "2 P-15: chamado sem autor")
        await ctx.close()
        c = json.loads(json.dumps(C14)); c["maps"]["caio-g"].pop("author", None)
        ctx, pg = await page(b, 1280, c); pg.on("pageerror", lambda e: errs.append(str(e)))
        sup = [x for x in C14["supports"] if not any(l.get("kind") == "request" for l in x["log"])]
        await go(pg, f"/coordenacao/pedido/?j={sup[0]['person']}&s={sup[0]['id']}")
        ok(NA in await pg.locator("main").inner_text(), f"3 C-03: pedido sem registro do professor ({sup[0]['id']}) não presume o titular")
        body3 = await pg.locator("main").inner_text()
        ok("Destinatário: Autoria não informada" not in body3 and "Destinatário:" in body3, "3 C-03: destinatário da orientação mantém a regra anterior (não vira autoria)")
        withreq = [x for x in C14["supports"] if any(l.get("kind") == "request" for l in x["log"])][0]
        req_author = next(l["author"] for l in withreq["log"] if l.get("kind") == "request")
        await go(pg, f"/coordenacao/pedido/?j={withreq['person']}&s={withreq['id']}")
        ok(req_author in await pg.locator("main").inner_text(), "3 C-03: autor registrado preservado")
        await go(pg, "/coordenacao/nivelamento/?j=caio-g")
        body = await pg.locator("main").inner_text()
        ok("docente autor: autoria não informada" in body.lower(), "4 C-08: mapa sem autor não recebe o titular")
        await go(pg, "/coordenacao/nivelamento/?j=helena-v")
        ok("docente autor: prof. rafael mendonça" in (await pg.locator("main").inner_text()).lower(), "4 C-08: autor registrado preservado")
        await ctx.close()
        # 5. decisão de experiência: evento com a autoria de quem decide
        for acting, who in [("", "Coordenação"), ("&acting=direcao", DIR)]:
            ctx, pg = await page(b, 1280, C09); pg.on("pageerror", lambda e: errs.append(str(e)))
            await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-clara" + acting)
            f = pg.locator(".lx-decision form")
            await f.locator('label.field:has(> span:text-is("Decisão pedagógica")) select').select_option("Em análise")
            await f.locator('label.field:has(> span:text-is("Orientação / justificativa")) :is(textarea, input)').fill("Decisão QA")
            await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
            if await pg.locator("dialog[open]").count(): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
            evs = [e for e in (await st(pg)).get("events", []) if e["title"] == "Decisão da experiência"]
            ok(evs and evs[0]["author"] == who, f"5 evento de decisão de experiência com a autoria de quem decide: {evs[0]['author'] if evs else None}")
            ok(len([e for e in C09.get("events", []) if e["title"] == "Decisão da experiência"]) == len(evs) - 1, "5 eventos antigos não reescritos")
            await go(pg, "/direcao/d-04/" if not acting else "/direcao/d-04/")
            await pg.get_by_role("button", name=re.compile(r"^Eventos pedagógicos")).click(); await pg.wait_for_timeout(200)
            ok(who in await pg.locator(".dg-list").inner_text(), "5 D-04 mostra o evento com a autoria correta")
            await ctx.close()
        # 10. substituição (P-10): regra preservada; conferida em tools/verify_direction_audit.cjs
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
