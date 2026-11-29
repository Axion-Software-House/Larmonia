"""QA de navegador · Etapa 4 (C-06 Ciclos Pedagógicos + C-07 Revisão de Relatórios).
Fluxo de ponta a ponta a partir do estado padrão da base: C-06 abre o ciclo →
tarefa → P-09 envia → C-07 devolve um bloco → P-09 reenvia → C-07 aprova →
entrega com falha e depois entregue. Também confere a semente de demonstração
(qa-state-c06-c07.json) em 1280 e 390 px. Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys, datetime
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c06-c07.json").read()
# Data de referência do Portal (Correção 3): a entrega não pode ser posterior a ela.
TODAY = "2026-09-14"
BASE10 = ["helena-v", "caio-g", "lia-t", "bruno-v", "ana-v", "leo-t", "clara-im", "bento-im", "luiza-b", "davi-v"]
L = ["Conteúdos e experiências", "Evoluções percebidas", "Aspectos em desenvolvimento", "Próximos objetivos", "Observações"]
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg):
    raw = await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')")
    return json.loads(raw) if raw else None
async def mt(pg): return await pg.locator("main").inner_text()
async def confirm(pg):
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        # ================= C-06: abertura =================
        await go(pg, "/coordenacao/ciclos/")
        ok(await pg.locator("h1#page-title").inner_text() == "Ciclos Pedagógicos", "C-06 título")
        ok("Nenhum ciclo aberto ainda" in await mt(pg), "C-06 sem ciclos: estado vazio")
        ok(await pg.locator("form").filter(has=pg.get_by_label("Nome do ciclo")).count() == 0, "Configuração fechada até pedir um novo ciclo")
        await pg.get_by_role("button", name="Novo ciclo").click(); await pg.wait_for_timeout(200)
        rules = await pg.locator(".lk-rules").inner_text()
        ok("Relatório Semestral · 10 Jornadas" in rules and "Nivelamento · 5 Jornadas" in rules and "Revisão da Jornada · 10 Jornadas" in rules, "Público elegível por tipo (10/5/10)")
        # Nivelamento para Jornada de Iniciação Musical: sem público
        await pg.locator('label.field:has(> span:text-is("Tipo de atividade")) select').select_option("Revisão do mapa")
        await pg.get_by_label("Nome do ciclo").fill("Nivelamento IM")
        await pg.get_by_label("Prazo", exact=True).fill("2026-10-20")
        await pg.locator('label.field:has(> span:text-is("Destinatários")) select').select_option("Jornada selecionada")
        await pg.locator("label.field:has(> span:text-is(\"Jornada\")) select").select_option("Lia Campos · Teclado")
        await pg.get_by_role("button", name="Conferir abertura do ciclo").click(); await pg.wait_for_timeout(200)
        await confirm(pg)
        s = await st(pg)
        ok(not (s or {}).get("coordination", {}).get("cycles") and "compatíveis" in await pg.locator("body").inner_text(), "Matriz incompatível (MISA) não gera tarefa")
        if await pg.locator("dialog[open]").count(): await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
        # Relatório semestral para todas
        await pg.locator('label.field:has(> span:text-is("Tipo de atividade")) select').select_option("Relatório semestral")
        await pg.get_by_label("Nome do ciclo").fill("Relatório QA 2026")
        await pg.locator('label.field:has(> span:text-is("Destinatários")) select').select_option("Todas as jornadas")
        await pg.get_by_role("button", name="Conferir abertura do ciclo").click(); await pg.wait_for_timeout(200)
        await confirm(pg)
        s = await st(pg); cy = s["coordination"]["cycles"]
        rel = [c for c in cy if c["name"] == "Relatório QA 2026"]
        ok(len(rel) == 1, "Abertura grava um ciclo")
        c = rel[0]; pids = [t["pid"] for t in c["tasks"]]
        ok(sorted(pids) == sorted(BASE10) and len(set(pids)) == len(pids), "Tarefas = público elegível, sem duplicar e sem registros de teste (%d)" % len(pids))
        ok(all(t["kind"] == "Relatório semestral" and t["id"].startswith(c["id"]) for t in c["tasks"]), "Tarefas vinculadas ao ciclo correto")
        ok(c["state"] == "Aberto" and c["author"] and c["at"], "Ciclo aberto com autoria e data")
        hv = [t for t in c["tasks"] if t["pid"] == "helena-v"][0]
        ok(hv["baseline"] == 1, "Versão de partida = versão já existente (Helena v1)")
        await go(pg, "/coordenacao/ciclos/"); await pg.reload(); await pg.wait_for_load_state("networkidle")
        s = await st(pg)
        ok(len(s["coordination"]["cycles"]) == 1 and len(s["coordination"]["cycles"][0]["tasks"]) == 10, "Recarregar não reprocessa nem duplica tarefas")
        # Nivelamento para todas: Iniciação Musical fora
        await go(pg, "/coordenacao/ciclos/?novo=1")
        await pg.locator('label.field:has(> span:text-is("Tipo de atividade")) select').select_option("Revisão do mapa")
        await pg.get_by_label("Nome do ciclo").fill("Nivelamento QA")
        await pg.get_by_label("Prazo", exact=True).fill("2026-10-20")
        await pg.locator('label.field:has(> span:text-is("Destinatários")) select').select_option("Todas as jornadas")
        await pg.get_by_role("button", name="Conferir abertura do ciclo").click(); await pg.wait_for_timeout(200)
        await confirm(pg)
        s = await st(pg); niv = [c for c in s["coordination"]["cycles"] if c["name"] == "Nivelamento QA"][0]
        im = {"lia-t", "leo-t", "clara-im", "bento-im", "luiza-b"}
        ok(len(niv["tasks"]) == 5 and not (im & {t["pid"] for t in niv["tasks"]}), "Nivelamento sem Jornadas de Iniciação Musical (5)")
        # Acompanhamento
        await go(pg, "/coordenacao/ciclos/?c=" + c["id"])
        board = dict(await pg.locator(".lk-board > div").evaluate_all("e=>e.map(x=>[x.dataset.bucket, Number(x.querySelector('dd').textContent)])"))
        ok(board == {"waiting": 10, "review": 0, "returned": 0, "done": 0}, "Quadro inicial = 10 aguardando envio %s" % board)
        ok(not re.search(r"\b" + re.escape(c["id"]) + r"\b", await mt(pg)), "C-06 sem identificadores na interface")
        ok(not re.search(r"produtividade docente\b(?! )", "") and "Não mede produtividade docente" in await mt(pg), "C-06 sem indicador de produtividade")
        # Encerrar com pendências: bloqueado
        await pg.get_by_role("button", name="Abrir Prazo e encerramento").click() if await pg.get_by_role("button", name="Abrir Prazo e encerramento").is_visible() else None
        await pg.locator('label.field:has(> span:text-is("Ação no ciclo")) select').select_option("Encerrar ciclo")
        await pg.get_by_label("Motivo").fill("Teste de encerramento")
        await pg.locator("#lk-actions-body").get_by_role("button", name=re.compile("Conferir")).click(); await pg.wait_for_timeout(200)
        await confirm(pg)
        s = await st(pg)
        ok([x for x in s["coordination"]["cycles"] if x["id"] == c["id"]][0]["state"] == "Aberto" and "Conclua a análise" in await pg.locator("body").inner_text(), "Encerrar com tarefas pendentes é bloqueado")
        if await pg.locator("dialog[open]").count(): await pg.keyboard.press("Escape")
        # C-06 → C-07 (contexto do ciclo)
        await go(pg, "/coordenacao/ciclos/?c=" + c["id"])
        await pg.locator(".lk-tasks li[data-task$='helena-v'] a").click(); await pg.wait_for_url("**/coordenacao/relatorios/**"); await pg.wait_for_timeout(300)
        ok("j=helena-v" in pg.url and "c=" + c["id"] in pg.url, "C-06 → C-07 leva Jornada e ciclo")
        t = await mt(pg)
        ok("Relatório QA 2026" in t and c["id"] not in t, "C-07 mostra o ciclo de origem pelo nome")
        ok(await pg.locator(".lk-queue-row").count() == 10, "C-07 fila restrita ao público do ciclo")
        # ================= P-09 → C-07: devolução por bloco =================
        await go(pg, "/professor/relatorio/?j=helena-v")
        await pg.get_by_role("button", name="Conferir e reenviar à Coordenação").click(); await confirm(pg)
        r = (await st(pg))["professor"]["reports"]["helena-v"]
        ok(r["version"] == 2 and r["state"] == "Em análise" and r["previous"]["version"] == 1, "P-09 envia a versão 2 (v1 preservada)")
        await go(pg, "/coordenacao/ciclos/?c=" + c["id"])
        board = dict(await pg.locator(".lk-board > div").evaluate_all("e=>e.map(x=>[x.dataset.bucket, Number(x.querySelector('dd').textContent)])"))
        ok(board["review"] == 1 and board["waiting"] == 9, "Quadro reflete o envio (1 em revisão)")
        await go(pg, "/coordenacao/relatorios/?j=helena-v&c=" + c["id"])
        blocks = await pg.locator(".lk-block h3").all_inner_texts()
        ok(blocks == L, "C-07 mostra exatamente os cinco blocos")
        ok(await pg.locator(".lk-block textarea, .lk-block input").count() == 0, "Texto do professor sem edição na C-07")
        await pg.locator(".lk-block[data-block='2'] button", has_text="Devolver este bloco").click(); await pg.wait_for_timeout(300)
        ok(await pg.get_by_label("Bloco para ajuste").input_value() == L[1], "Devolver do bloco preenche a decisão com o bloco")
        await pg.get_by_label("Comentário / orientação").fill("ORIENTACAO QA BLOCO 2")
        await pg.get_by_role("button", name="Conferir decisão").click(); await confirm(pg)
        r = (await st(pg))["professor"]["reports"]["helena-v"]
        d = r["decisions"][-1]
        ok(r["state"] == "Devolvido para ajuste" and r["reviewBlock"] == L[1] and d["block"] == L[1] and d["version"] == 2 and d["author"] and d["at"], "Devolução identifica o bloco, com autoria, data e versão")
        ok(r["values"] == r["previous"]["values"] or r["values"][0] == r["previous"]["values"][0], "Conteúdo enviado preservado na devolução")
        ok(await pg.locator(".lk-decision form").count() == 0 and "Aguardando nova versão" in await pg.locator(".lk-decision").inner_text(), "Versão devolvida não pode ser aprovada")
        await go(pg, "/professor/relatorio/?j=helena-v")
        ok("ORIENTACAO QA BLOCO 2" in await pg.locator("[data-section='Evoluções percebidas']").inner_text(), "P-09 recebe a orientação no bloco devolvido")
        await pg.locator("[data-section='Evoluções percebidas'] textarea").fill("Evolução detalhada com evidência observada.")
        await pg.get_by_role("button", name="Conferir e reenviar à Coordenação").click(); await confirm(pg)
        r = (await st(pg))["professor"]["reports"]["helena-v"]
        ok(r["version"] == 3 and r["previous"]["version"] == 2 and r["previous"]["state"] == "Devolvido para ajuste", "P-09 envia a versão 3; v2 devolvida preservada")
        # ================= aprovação e congelamento =================
        await go(pg, "/coordenacao/relatorios/?j=helena-v&c=" + c["id"])
        ok("Orientação da versão anterior" in await pg.locator(".lk-block[data-block='2']").inner_text(), "C-07 mostra a orientação anterior no bloco revisado")
        ok(await pg.get_by_role("button", name="Conferir registro de entrega").count() == 0, "Sem entrega antes da aprovação")
        await pg.locator('label.field:has(> span:text-is("Decisão")) select').select_option("Aprovar esta versão")
        await pg.get_by_label("Comentário / orientação").fill("Versão conferida")
        await pg.get_by_role("button", name="Conferir decisão").click(); await confirm(pg)
        r = (await st(pg))["professor"]["reports"]["helena-v"]
        ok(r["state"] == "Aprovado" and r["version"] == 3 and r["values"][1] == "Evolução detalhada com evidência observada." and r["decisions"][-1]["action"] == "Aprovado", "Aprovação da versão 3 com o conteúdo enviado")
        ok(not r.get("deliveries"), "Aprovação não marca entrega")
        dec = await pg.locator(".lk-decision").inner_text()
        ok("Conteúdo congelado" in dec and await pg.locator(".lk-decision form").count() == 0, "Versão aprovada congelada (sem decisão nem edição)")
        ok("Aprovado · aguarda entrega" in await mt(pg), "Situação separa aprovação e entrega")
        # ================= entrega: falha e sucesso =================
        f = pg.locator(".lk-delivery form")
        await f.locator('label.field:has(> span:text-is("Meio da entrega")) select').select_option("E-mail")
        await f.get_by_label("Data da tentativa / entrega").fill(TODAY)
        await f.get_by_label("Responsável pela entrega").fill("Atendimento")
        await f.locator('label.field:has(> span:text-is("Resultado")) select').select_option("Falha na entrega")
        await f.get_by_label("Comprovante ou observação").fill("Endereço inválido")
        await f.get_by_role("button", name="Conferir registro de entrega").click(); await confirm(pg)
        r = (await st(pg))["professor"]["reports"]["helena-v"]
        ok(r["deliveries"][-1]["result"] == "Falha na entrega" and r["deliveries"][-1]["version"] == 3, "Falha registrada como falha, na versão aprovada")
        t = await mt(pg)
        ok("Aprovado · falha na entrega" in t and "Entregue" not in await pg.locator(".lk-doc-head").inner_text(), "Falha não aparece como entregue")
        f = pg.locator(".lk-delivery form")
        await f.locator('label.field:has(> span:text-is("Meio da entrega")) select').select_option("Presencial")
        await f.get_by_label("Data da tentativa / entrega").fill(TODAY)
        await f.get_by_label("Responsável pela entrega").fill("Atendimento")
        await f.locator('label.field:has(> span:text-is("Resultado")) select').select_option("Entregue")
        await f.get_by_label("Comprovante ou observação").fill("Entregue em mãos")
        await f.get_by_role("button", name="Conferir registro de entrega").click(); await confirm(pg)
        r = (await st(pg))["professor"]["reports"]["helena-v"]
        ok(len(r["deliveries"]) == 2 and r["deliveries"][-1]["result"] == "Entregue", "Entrega registrada; tentativa anterior preservada")
        ok("Entregue" in await pg.locator(".lk-doc-head").inner_text(), "C-07 mostra Entregue")
        hist = await pg.locator(".lk-versions li").count()
        ok(hist == 3, "Histórico com as 3 versões (%d)" % hist)
        await go(pg, "/coordenacao/ciclos/?c=" + c["id"])
        board = dict(await pg.locator(".lk-board > div").evaluate_all("e=>e.map(x=>[x.dataset.bucket, Number(x.querySelector('dd').textContent)])"))
        ok(board["done"] == 1 and "1 entregues à família" in await pg.locator(".lk-board").inner_text(), "Quadro: 1 aprovado e 1 entregue")
        await go(pg, "/professor/relatorio/?j=helena-v")
        ok("Prof(a) Marina Alves" in json.dumps((await st(pg))["professor"]["reports"]["helena-v"]["author"]), "Autoria do professor preservada")
        # Direção: competência de revisão preservada
        await go(pg, "/coordenacao/relatorios/?j=caio-g&acting=direcao")
        ok(await mt(pg) != "" and await pg.locator(".lk-decision").count() == 1, "Direção acessa a revisão pela rota existente")
        # ================= semente de demonstração · 1280 e 390 =================
        init = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
        for w in (1280, 390):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850); await x.add_init_script(init)
            xp = await x.new_page(); xp.on("pageerror", lambda e: errs.append(str(e)))
            await go(xp, "/coordenacao/ciclos/?c=cic-rel-2026-2")
            ok(await xp.evaluate("document.documentElement.scrollWidth") == w, f"C-06 {w} px sem rolagem horizontal")
            board = dict(await xp.locator(".lk-board > div").evaluate_all("e=>e.map(x=>[x.dataset.bucket, Number(x.querySelector('dd').textContent)])"))
            ok(board == {"waiting": 4, "review": 2, "returned": 1, "done": 3}, f"C-06 {w} px: quadro pelos registros {board}")
            ok("vencido" in await xp.locator("article[data-cycle='cic-niv-2026-2']").inner_text(), f"C-06 {w} px: prazo vencido pela data de referência")
            await go(xp, "/coordenacao/relatorios/?j=helena-v&c=cic-rel-2026-2")
            ok(await xp.evaluate("document.documentElement.scrollWidth") == w, f"C-07 {w} px sem rolagem horizontal")
            tabs = await xp.locator(".lk-tabs button").evaluate_all("e=>e.map(x=>x.textContent)")
            ok(tabs == ["Todos10", "Aguardando revisão2", "Devolvidos1", "Aprovados2", "Entregues1"], f"C-07 {w} px: abas com contagens reais {tabs}")
            if w == 390:
                pos = await xp.evaluate("['.lk-doc','.lk-side','.lk-queue'].map(s=>document.querySelector(s).getBoundingClientRect().top)")
                ok(pos[0] < pos[1] < pos[2], "C-07 mobile: relatório, decisão e depois a fila")
                ok(await xp.locator("#mobile-menu[data-current=true]").count() == 1, "C-07 mobile: Mais em destaque na barra")
            await x.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
