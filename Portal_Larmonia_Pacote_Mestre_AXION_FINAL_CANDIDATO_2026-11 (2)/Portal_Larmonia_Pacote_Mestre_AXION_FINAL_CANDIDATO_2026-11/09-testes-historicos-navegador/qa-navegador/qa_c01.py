import asyncio, json, re
from playwright.async_api import async_playwright
B = "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = json.load(open('./qa-state-c01.json'))
NAV = ["Visão Geral", "Central", "Professores", "Alunos", "Ciclos", "Relatórios", "Nivelamentos", "Experiências", "Inconsistências",
       "Núcleo Singular", "Recital", "Encontros e Sessões", "Trocas e Substituições"]
DEST = {"Visão Geral": "/coordenacao/inicio/", "Central": "/coordenacao/pedidos/", "Professores": "/coordenacao/professores/",
        "Alunos": "/coordenacao/jornada/", "Ciclos": "/coordenacao/ciclos/", "Relatórios": "/coordenacao/relatorios/",
        "Nivelamentos": "/coordenacao/nivelamento/", "Experiências": "/coordenacao/experiencias/",
        "Inconsistências": "/coordenacao/inconsistencias/", "Núcleo Singular": "/coordenacao/singular/",
        "Recital": "/coordenacao/recital/", "Encontros e Sessões": "/coordenacao/encontros/",
        "Trocas e Substituições": "/coordenacao/transicoes/"}
async def ctx_for(b, w, seed=None):
    ctx = await b.new_context(viewport={'width': w, 'height': 844 if w <= 850 else 900})
    if seed:
        await ctx.add_init_script("if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}" % json.dumps(json.dumps(seed)))
    return ctx
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        # ---------------- desktop
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        groups = await pg.evaluate("[...document.querySelectorAll('.ds-nav-group')].map(g=>[g.querySelector('p').textContent,[...g.querySelectorAll('a')].map(a=>[...a.querySelectorAll('span:not(.ds-icon)')].pop().textContent.trim())])")
        ok(groups == [["Jornada Musical", NAV[:9]], ["Expansão da Jornada", NAV[9:]]], "Sidebar: grupos e itens na ordem aprovada " + str(groups)[:80])
        cur = await pg.evaluate("[...document.querySelectorAll('.ds-sidebar [aria-current=page]')].map(a=>[...a.querySelectorAll('span:not(.ds-icon)')].pop().textContent.trim())")
        ok(cur == ["Visão Geral"], "Sidebar: item ativo na C-01 = Visão Geral")
        shell = await pg.evaluate("document.querySelector('.ds-sidebar').innerText + ' ' + document.querySelector('.ds-topbar').innerText + ' ' + document.querySelector('main').innerText")
        ok(not re.search(r"\b[CPDS]-\d{2}\b", shell), "Sem IDs internos no menu, barra superior e conteúdo da C-01")
        hrefs = await pg.evaluate("Object.fromEntries([...document.querySelectorAll('.ds-nav a')].map(a=>[[...a.querySelectorAll('span:not(.ds-icon)')].pop().textContent.trim(), new URL(a.href).pathname.replace('/nova','')]))")
        ok(all(hrefs.get(k) == v for k, v in DEST.items()), "Sidebar: destinos = rotas funcionais existentes")
        h1 = await pg.locator("main h1").all_inner_texts()
        ok(len(h1) == 1 and "Olá" in h1[0], "C-01 com um único h1")
        # navegação por todos os destinos e estado ativo
        bad = []
        for label in NAV:
            await go(pg, "/coordenacao/inicio/")
            await pg.locator(".ds-nav").get_by_role("link", name=label, exact=True).click()
            await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(250)
            c = await pg.evaluate("[...document.querySelectorAll('.ds-sidebar [aria-current=page]')].map(a=>[...a.querySelectorAll('span:not(.ds-icon)')].pop().textContent.trim())")
            if DEST[label] not in pg.url or c != [label] or await pg.locator("main h1").count() < 1: bad.append((label, pg.url, c))
        ok(not bad, "Sidebar: os 13 destinos abrem e marcam o item ativo " + str(bad)[:120])
        await go(pg, "/coordenacao/pedido/?j=helena-v&s=apoio-demo-1")
        c = await pg.evaluate("[...document.querySelectorAll('.ds-sidebar [aria-current=page]')].map(a=>[...a.querySelectorAll('span:not(.ds-icon)')].pop().textContent.trim())")
        ok(c == ["Central"], "C-03 (detalhe) marca Central na sidebar")
        await go(pg, "/formacao/f-11/")
        c = await pg.evaluate("[...document.querySelectorAll('.ds-sidebar [aria-current=page]')].map(a=>[...a.querySelectorAll('span:not(.ds-icon)')].pop().textContent.trim())")
        ok("Gestão da formação" in c, "Destino existente preservado: Gestão da formação (F-11) no rodapé do menu, ativo " + str(c))
        # C-01 dados reais e links
        await go(pg, "/coordenacao/inicio/")
        att = await pg.evaluate("[...document.querySelectorAll('.lc-att')].map(a=>a.querySelector('.lc-btn').getAttribute('href'))")
        ok(any('/coordenacao/pedido/' in h and 's=qa-c01-s1' in h for h in att) and any('/coordenacao/relatorios/?j=caio-g' in h for h in att)
           and any('/coordenacao/singular/?j=helena-v' in h for h in att) and any('item-issues=qa-c01-i1' in h for h in att) and len(att) == 4,
           "Precisa da sua atenção: pedido priorizado, relatório em análise, revisão Singular do dia e inconsistência aberta (4)")
        tri = await pg.evaluate("[...document.querySelectorAll('.lc-triage-row')].map(a=>a.getAttribute('href'))")
        ok(len(tri) == 2 and any('s=qa-c01-s2' in h for h in tri) and any('/coordenacao/recital/' in h and 'qa-c01-ind1' in h for h in tri),
           "Aguardando triagem: pedido sem prioridade definida e indicação ao Recital em análise")
        marks = await pg.locator(".lc-mark").count()
        ok(marks == 4, "Próximos prazos e marcos: datas futuras reais (até 4)")
        txt = await pg.locator("main").inner_text()
        ok("6 situações aguardam a Coordenação" in txt and "4 situações" in txt, "Contagens derivadas dos registros (4 + 2)")
        await go(pg, "/coordenacao/inicio/")
        await pg.locator(".lc-att .lc-btn", has_text="Ver situação").click(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
        ok("s=qa-c01-s1" in pg.url and "Condução da aula" in await pg.locator("main").inner_text(), "Ver situação abre o pedido correto na C-03")
        await ctx.close()
        # vazio: sem dados inventados
        ctx = await ctx_for(b, 1280); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        t = await pg.locator("main").inner_text()
        ok("Nenhuma situação aguardando ação" in t and "Nenhum pedido ou indicação aguardando triagem" in t and "Nenhum ciclo aberto" not in t and "0 situações" in t,
           "Estado da base sem pendências: mensagens vazias, sem contagens inventadas")
        # Direção atuando na Coordenação
        await go(pg, "/coordenacao/inicio/?acting=direcao")
        t = await pg.locator("body").inner_text()
        ok("Voltar à Direção" in t and "Priscilla · Direção (demonstração)" in t, "Direção na área da Coordenação: identificação e retorno preservados")
        hrefs = await pg.evaluate("[...document.querySelectorAll('.ds-nav a')].map(a=>a.href)")
        ok(all("acting=direcao" in h for h in hrefs), "Direção: links do menu preservam o contexto acting")
        await ctx.close()
        # ---------------- mobile
        ctx = await ctx_for(b, 390, SEED); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        items = await pg.evaluate("[...document.querySelectorAll('.ds-bottomnav .ds-bottomnav-item')].map(a=>a.innerText.replace(/\\s+/g,' ').trim())")
        ok([i.split(' ')[-1] for i in items] == ["Início", "Central", "Alunos", "Mais"], "Barra inferior: Início · Central · Alunos · Mais " + str(items))
        cur = await pg.evaluate("[...document.querySelectorAll('.ds-bottomnav [aria-current=page]')].map(a=>a.innerText.trim().split('\\n').pop())")
        ok(cur == ["Início"], "Barra inferior: Início ativo na C-01")
        box = await pg.evaluate("(()=>{const r=document.querySelector('.ds-bottomnav').getBoundingClientRect();const i=[...document.querySelectorAll('.ds-bottomnav-item')].map(e=>e.getBoundingClientRect());return {bottom:r.bottom,h:r.height,minw:Math.min(...i.map(x=>x.width)),minh:Math.min(...i.map(x=>x.height))}})()")
        ok(box['bottom'] == 844 and box['h'] >= 64 and box['minw'] >= 44 and box['minh'] >= 44, "Barra inferior fixa, 64 px, áreas de toque ≥ 44 px " + str(box))
        css = await pg.evaluate("getComputedStyle(document.querySelector('.ds-bottomnav')).paddingBottom")
        src = open('/home/claude/work2/base/codigo/src/styles/ds-shell.css').read()
        ok("env(safe-area-inset-bottom)" in src, "Área segura: padding com env(safe-area-inset-bottom) (valor no navegador: %s)" % css)
        await pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); await pg.wait_for_timeout(200)
        last = await pg.evaluate("(()=>{const q=[...document.querySelectorAll('.lc-quick-card')].pop().getBoundingClientRect();return q.bottom})()")
        ok(last <= 844 - 64, "Último conteúdo da C-01 não fica sob a barra inferior")
        sw = await pg.evaluate("document.documentElement.scrollWidth")
        ok(sw == 390, "Sem rolagem horizontal em 390 px")
        # mesmas situações no desktop e no mobile (mesma fonte)
        names_m = await pg.evaluate("[...document.querySelectorAll('.lc-att h3')].map(h=>h.textContent)")
        ok(len(names_m) == 4 and names_m[0].startswith("Caio Mendes"), "Mobile mostra as mesmas 4 situações, na mesma ordem")
        # Mais abre o menu completo
        await pg.get_by_role("button", name="Mais").click(); await pg.wait_for_timeout(400)
        vis = await pg.evaluate("getComputedStyle(document.querySelector('.ds-sidebar')).visibility")
        labels = await pg.evaluate("[...document.querySelectorAll('.ds-nav a')].map(a=>[...a.querySelectorAll('span:not(.ds-icon)')].pop().textContent.trim())")
        ok(vis == "visible" and labels == NAV and await pg.locator("#mobile-menu[aria-expanded=true]").count() == 1, "Mais abre a gaveta com os 13 itens")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
        ok(await pg.locator("#mobile-menu[aria-expanded=false]").count() == 1, "Esc fecha a gaveta")
        for path, exp in [("/coordenacao/pedidos/", "Central"), ("/coordenacao/pedido/?j=helena-v&s=apoio-demo-1", "Central"), ("/coordenacao/jornada/", "Alunos")]:
            await go(pg, path)
            c = await pg.evaluate("[...document.querySelectorAll('.ds-bottomnav [aria-current=page]')].map(a=>a.innerText.trim().split('\\n').pop())")
            ok(c == [exp], "Barra inferior: %s ativo em %s" % (exp, path))
        await go(pg, "/coordenacao/ciclos/")
        ok(await pg.locator("#mobile-menu[data-current=true]").count() == 1 and await pg.locator(".ds-bottomnav [aria-current=page]").count() == 0, "Telas fora da barra (ex.: Ciclos) destacam Mais")
        await go(pg, "/coordenacao/inicio/")
        await pg.locator(".ds-bottomnav a", has_text="Central").click(); await pg.wait_for_url("**/coordenacao/pedidos/**")
        ok("/coordenacao/pedidos/" in pg.url, "Barra inferior: Central abre a central")
        await ctx.close()
        # ---------------- Cards temáticos (Relatório, Nivelamento, Recital)
        TEMAS = json.load(open('./qa-state-c01-temas.json'))
        for w in (1280, 390):
            ctx = await ctx_for(b, w, TEMAS); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            await go(pg, "/coordenacao/inicio/")
            cards = await pg.evaluate("[...document.querySelectorAll('[data-theme-card]')].map(c=>({k:c.dataset.themeCard,t:c.innerText.replace(/\\s+/g,' '),h:c.querySelector('a').getAttribute('href')}))")
            ok([c['k'] for c in cards] == ['relatorio', 'nivelamento', 'recital'], "%d px: três cards temáticos na ordem do Stitch" % w)
            r, n, rc = cards
            ok('1 aguardando revisão' in r['t'] and 'Relatório Semestral' in r['t'] and '/coordenacao/relatorios/' in r['h'], "%d px: Relatório = relatórios 'Em análise' (1), ação abre a C-07" % w)
            ok('2 acompanhamentos para revisão' in n['t'] and '1 aguardando validação' in n['t'] and '1 com revisão vencida' in n['t'] and '/coordenacao/nivelamento/' in n['h'],
               "%d px: Nivelamento = exceções da C-08 na data de referência (1 aguardando + 1 vencida em 01/09; a de 01/10 e a permanente fora), ação abre a C-08" % w)
            ok('Recital Larmonia 2026' in rc['t'] and '2 indicações ao Recital' in rc['t'] and '/coordenacao/recital/' in rc['h'], "%d px: Recital = indicações não canceladas (2 de 3), edição da própria indicação, ação abre a C-12" % w)
            allt = ' '.join(c['t'] for c in cards)
            ok(not any(x in allt for x in ['Planejamento e ensaios', 'Ciclo contínuo', '09 a 11', '9 a 11', 'Encontro']), "%d px: sem estado, ciclo ou data inventados e sem experiências fora do Recital" % w)
            if w == 1280:
                ok('experiência institucional' in rc['t'].lower() and 'Prazo' not in rc['t'], "Recital sem prazo, identificado como experiência institucional")
                cyc = {c['id']: (c['state'], c['deadline']) for c in json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))['coordination']['cycles']}
                ok(cyc == {'qa-c01-c1': ('Aberto', '2026-10-04'), 'qa-c01-c2': ('Aberto', '2026-10-15')}, "Ciclos não são encerrados nem têm a data alterada pela C-01")
            await ctx.close()
        # ---------------- Referência temporal única (data de referência do portal: 14/09/2026)
        REF_TXT = "14 de setembro"
        def scen(rel, lev, lev_state='Aberto'):
            d = json.loads(json.dumps(TEMAS))
            d['coordination']['cycles'][0]['deadline'] = rel
            d['coordination']['cycles'][1]['deadline'] = lev
            d['coordination']['cycles'][1]['state'] = lev_state
            return d
        cases = [
            ("antes do prazo", scen('2026-10-04', '2026-10-15'), 'no-prazo', ('Prazo do ciclo: 04 out', '· Prazo: 04 out'), True),
            ("igual ao prazo", scen('2026-09-14', '2026-09-14'), 'hoje', ('Prazo do ciclo: hoje, 14 set', '· Prazo hoje: 14 set'), True),
            ("depois do prazo", scen('2026-09-10', '2026-09-10'), 'vencido', ('Prazo vencido em 10 set · ciclo aberto', '· Prazo vencido: 10 set'), False),
        ]
        for name, data, exp, (dtxt, mtxt), in_marks in cases:
            seen = {}
            for w in (1280, 390):
                ctx = await ctx_for(b, w, data); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                await go(pg, "/coordenacao/inicio/")
                sel = '.d-only[data-deadline-state]' if w == 1280 else '.m-only[data-deadline-state]'
                states = [await pg.locator('[data-theme-card=%s] %s' % (k, sel)).get_attribute('data-deadline-state') for k in ('relatorio', 'nivelamento')]
                r = (await pg.locator('[data-theme-card=relatorio]').inner_text()).replace('\n', ' ')
                head = await pg.locator('.lc-hero').inner_text()
                marks = await pg.evaluate("[...document.querySelectorAll('.lc-mark')].map(m=>m.innerText.replace(/\\s+/g,' '))")
                cyc_in_marks = any('Relatório 2026.2' in m for m in marks)
                ok(states == [exp, exp] and (dtxt if w == 1280 else mtxt) in r and REF_TXT in head.lower(),
                   "%s, %d px: cabeçalho em 14/09 e os dois cards em '%s'" % (name, w, exp))
                ok(cyc_in_marks == in_marks, "%s, %d px: Próximos prazos coerente com o card (%s)" % (name, w, "lista o ciclo" if in_marks else "não lista prazo já vencido"))
                seen[w] = (states, cyc_in_marks)
                await ctx.close()
            ok(seen[1280] == seen[390], "%s: desktop e mobile com o mesmo estado de prazo" % name)
        # ciclo encerrado
        CLOSED = scen('2026-09-10', '2026-09-10', 'Encerrado')
        for w in (1280, 390):
            ctx = await ctx_for(b, w, CLOSED); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            await go(pg, "/coordenacao/inicio/")
            n = (await pg.locator('[data-theme-card=nivelamento]').inner_text()).replace('\n', ' ')
            ok('Prazo' not in n and 'Aberto' not in n and '2 acompanhamentos para revisão' in n, "ciclo encerrado, %d px: não aparece no card; contagem preservada" % w)
            await ctx.close()
        ctx = await ctx_for(b, 1280); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        t = ' '.join(await pg.locator('[data-theme-card]').all_inner_texts()).replace('\n', ' ')
        ok('0 aguardando revisão' in t and '0 acompanhamentos para revisão' in t and '0 indicações ao Recital' in t and 'Prazo' not in t and 'Aberto' not in t,
           "Base sem registros: zeros, sem prazo nem situação de ciclo")
        await pg.locator('[data-theme-card=nivelamento] a').click(); await pg.wait_for_url("**/coordenacao/nivelamento/**")
        ok(await pg.locator("main h1").count() == 1, "Ação do Nivelamento abre a C-08")
        await go(pg, "/coordenacao/inicio/")
        await pg.locator('[data-theme-card=recital] a').click(); await pg.wait_for_url("**/coordenacao/recital/**")
        ok(await pg.locator("main h1").count() == 1, "Ação do Recital abre a C-12")
        await go(pg, "/coordenacao/inicio/")
        await pg.locator('[data-theme-card=relatorio] a').click(); await pg.wait_for_url("**/coordenacao/relatorios/**")
        ok(await pg.locator("main h1").count() == 1, "Ação do Relatório abre a C-07")
        await ctx.close()
        # ---------------- P preservado
        ctx = await ctx_for(b, 390); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await go(pg, "/professor/inicio/")
        items = await pg.evaluate("[...document.querySelectorAll('.ds-bottomnav .ds-bottomnav-item')].map(a=>a.innerText.trim().split('\\n').pop())")
        ok(items == ["Início", "Alunos", "Agenda", "Pendências", "Menu"], "Professor: barra inferior original (5 itens) " + str(items))
        ok(await pg.locator(".ds-shell--coord").count() == 0, "Professor: shell sem a variante da Coordenação")
        await ctx.close()
        ok(not errs, "Sem erros de página " + str(errs[:2]))
        await b.close()
        print(sum(R), "/", len(R))
asyncio.run(main())
