"""QA de navegador · Etapa 4, refinamento final (C-06 e C-07).
1) Apresentação: seções complementares recolhíveis na C-06 (desktop e mobile),
   seções do ciclo recolhíveis no mobile, C-07 mobile com histórico de versões,
   tentativas de entrega e outros relatórios recolhíveis; nada some do documento.
2) Permissões: evidências do que existe hoje (sem servidor). As linhas EVID não
   contam como falha: documentam o comportamento real para o diagnóstico.
Usa a semente qa-state-c06-c07.json. Requer o portal em http://localhost:4180/nova."""
import asyncio, json, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
def evid(msg): print("EVID " + msg)
SEED = open("qa-state-c06-c07.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def vis(pg, sel): return await pg.locator(sel).first.is_visible()
async def confirm(pg):
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        async def ctx(w):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script(INIT); pg = await x.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return x, pg
        # ================= C-06 =================
        for w in (1280, 390):
            x, pg = await ctx(w)
            await go(pg, "/coordenacao/ciclos/?c=cic-rel-2026-2")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"C-06 {w}: sem rolagem horizontal")
            for sel, name in [(".lk-board", "quadro de tarefas"), (".lk-facts", "configuração do ciclo"), ("[aria-label^='Ciclo selecionado']", "identificação do ciclo")]:
                ok(await vis(pg, sel), f"C-06 {w}: {name} visível")
            head = await pg.locator("[aria-label^='Ciclo selecionado']").inner_text()
            ok("Aberto" in head and "Relatório Semestral" in head, f"C-06 {w}: tipo e situação visíveis")
            ok(await pg.get_by_role("button", name="Novo ciclo").is_visible(), f"C-06 {w}: ação Novo ciclo visível")
            for cid, title in [("lk-guidance", "Orientações pedagógicas"), ("lk-mural", "Gestão do Mural Larmonia")]:
                d = pg.locator("details#" + cid)
                ok(await d.count() == 1 and await d.get_attribute("open") is None, f"C-06 {w}: {title} recolhida")
                ok(title in await d.locator("> summary").inner_text(), f"C-06 {w}: resumo de {title}")
            ok(await pg.locator("details#lk-guidance form").count() >= 1, f"C-06 {w}: formulário de orientação preservado no documento")
            await pg.locator("details#lk-guidance > summary").click(); await pg.wait_for_timeout(200)
            ok(await pg.get_by_text("Publicar orientação").first.is_visible(), f"C-06 {w}: abrir Orientações mostra a publicação")
            await pg.locator("details#lk-mural > summary").click(); await pg.wait_for_timeout(200)
            ok(await pg.get_by_role("button", name="Nova publicação").is_visible(), f"C-06 {w}: abrir Mural mostra a gestão")
            folds = {"lk-tasks": "Jornadas e docentes vinculados", "lk-actions": "Prazo e encerramento", "lk-history": "Histórico do ciclo"}
            for fid, title in folds.items():
                body = "#" + fid + "-body"
                if w == 390:
                    ok(not await vis(pg, body), f"C-06 390: {title} recolhida")
                    await pg.get_by_role("button", name="Abrir " + title).click(); await pg.wait_for_timeout(150)
                    ok(await vis(pg, body), f"C-06 390: {title} expande")
                else:
                    ok(await vis(pg, body), f"C-06 1280: {title} aberta")
            ok(await pg.locator("#lk-actions-body form").count() == 1, f"C-06 {w}: ações de prazo e encerramento preservadas")
            await go(pg, "/coordenacao/ciclos/?novo=1")
            ok(await pg.get_by_role("button", name="Conferir abertura do ciclo").is_visible(), f"C-06 {w}: abertura do ciclo visível")
            await x.close()
        # ================= C-07 =================
        for w in (1280, 390):
            x, pg = await ctx(w)
            await go(pg, "/coordenacao/relatorios/?j=helena-v&c=cic-rel-2026-2")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"C-07 {w}: sem rolagem horizontal")
            head = await pg.locator(".lk-doc-head").inner_text()
            ok("Helena Duarte" in head and "Versão 2" in head and "Relatório Semestral" in head and "Prof. Rafael Mendonça" in head, f"C-07 {w}: identificação, ciclo, versão e autoria visíveis")
            ok(await pg.locator(".lk-block").count() == 5 and all([await pg.locator(f".lk-block[data-block='{i}']").is_visible() for i in range(1, 6)]), f"C-07 {w}: cinco blocos visíveis")
            ok(await pg.get_by_role("button", name="Conferir decisão").is_visible(), f"C-07 {w}: decisão pedagógica e ação visíveis")
            ok(await pg.locator(".lk-versions li").count() == 2, f"C-07 {w}: versões no documento")
            if w == 390:
                ok(not await vis(pg, "#lk-versions-body"), "C-07 390: histórico de versões recolhido")
                ok("2 versões" in await pg.locator(".lk-versions-summary").inner_text(), "C-07 390: resumo do histórico visível")
                await pg.get_by_role("button", name="Abrir Histórico de versões").click(); await pg.wait_for_timeout(150)
                hv = await pg.locator("#lk-versions-body").inner_text()
                ok(await vis(pg, "#lk-versions-body") and "Devolvido para ajuste" in hv and "Ana Lima" in hv and "05/09/2026" in hv, "C-07 390: histórico expande com autoria, datas e decisões")
                ok(not await vis(pg, "#lk-queue-body"), "C-07 390: outros relatórios recolhidos")
                await pg.get_by_role("button", name="Abrir Outros relatórios").click(); await pg.wait_for_timeout(150)
                ok(await pg.locator(".lk-queue-row:visible").count() == 9, "C-07 390: outros relatórios expandem (9)")
            else:
                ok(await vis(pg, "#lk-versions-body") and await pg.locator(".lk-queue-row:visible").count() == 10, "C-07 1280: histórico e fila abertos (composição aprovada)")
                ok(not await pg.locator(".lk-versions .lr-fold-toggle").is_visible(), "C-07 1280: sem alternância no desktop")
            # Entrega: falha visível sem abrir as tentativas
            await go(pg, "/coordenacao/relatorios/?j=lia-t&c=cic-rel-2026-2")
            dl = await pg.locator(".lk-delivery").inner_text()
            ok("Falha na entrega" in dl, f"C-07 {w}: falha na entrega visível com tentativas recolhidas")
            ok("falha na entrega" in (await pg.locator(".lk-doc-head").inner_text()).lower(), f"C-07 {w}: situação mostra a falha")
            await pg.locator(".lk-delivery summary", has_text="Tentativas de entrega").click(); await pg.wait_for_timeout(150)
            ok("Falha na entrega" in await pg.locator(".lk-delivery details").inner_text(), f"C-07 {w}: tentativas expandem com o registro")
            # Sem relatório aberto, a fila não fica recolhida
            await go(pg, "/coordenacao/relatorios/")
            ok(await pg.locator(".lk-queue-row:visible").count() >= 1, f"C-07 {w}: sem relatório aberto a fila fica visível")
            await x.close()
        # ================= Permissões: evidências =================
        x, pg = await ctx(1280)
        reqs = []
        pg.on("request", lambda r: reqs.append((r.method, r.url, r.resource_type)))
        await go(pg, "/coordenacao/relatorios/?j=caio-g&c=cic-rel-2026-2")
        reqs.clear()
        await pg.locator('label.field:has(> span:text-is("Decisão")) select').select_option("Aprovar esta versão")
        await pg.get_by_label("Comentário / orientação").fill("Evidência de permissão")
        await pg.get_by_role("button", name="Conferir decisão").click(); await confirm(pg)
        r = (await st(pg))["professor"]["reports"]["caio-g"]
        writes = [q for q in reqs if q[0] not in ("GET", "HEAD")]
        evid(f"Aprovar versão sem autenticação: estado={r['state']} · requisições de escrita ao servidor={len(writes)} · total de requisições={len(reqs)}")
        ok(r["state"] == "Aprovado" and not writes, "Diagnóstico: a aprovação grava só no navegador (nenhuma chamada ao servidor)")
        # Alteração direta do armazenamento do navegador
        s = await st(pg); s["professor"]["reports"]["davi-v"]["state"] = "Aprovado"
        await pg.evaluate("v=>sessionStorage.setItem('larmonia-integrated-v1', v)", json.dumps(s))
        await go(pg, "/coordenacao/relatorios/?j=davi-v&c=cic-rel-2026-2")
        t = await pg.locator(".lk-doc-head").inner_text()
        evid("Edição direta da sessionStorage marca relatório devolvido como aprovado, sem decisão registrada: " + ("sim" if "Aprovado" in t else "não"))
        ok("Aprovado" in t, "Diagnóstico: o estado do navegador é a única fonte (sem validação no servidor)")
        # Autoria pela URL
        await go(pg, "/coordenacao/relatorios/?j=helena-v&c=cic-rel-2026-2&acting=direcao")
        await pg.locator('label.field:has(> span:text-is("Decisão")) select').select_option("Solicitar ajuste")
        await pg.get_by_label("Comentário / orientação").fill("Autoria por parâmetro")
        await pg.get_by_role("button", name="Conferir decisão").click(); await confirm(pg)
        a = (await st(pg))["professor"]["reports"]["helena-v"]["decisions"][-1]["author"]
        evid("Autoria definida pelo parâmetro acting=direcao: " + a)
        ok("Direção" in a, "Diagnóstico: a autoria vem da URL, não de sessão autenticada")
        # Professor acessa a rota da Coordenação no mesmo navegador
        await go(pg, "/professor/inicio/"); await go(pg, "/coordenacao/ciclos/?novo=1")
        evid("Rota da Coordenação aberta diretamente depois da área do Professor, sem login: formulário de abertura " + ("disponível" if await pg.get_by_role("button", name="Conferir abertura do ciclo").count() else "indisponível"))
        ok(await pg.get_by_role("button", name="Conferir abertura do ciclo").count() == 1, "Diagnóstico: nenhuma rota é protegida por perfil")
        await x.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
