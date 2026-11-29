"""QA de navegador · Etapa 7 (C-10 Inconsistências).
Usa a semente qa-state-c10.json (mk_c10_seed.py). Confere consulta, filtros,
homônimos, origem do dado, comparação somente leitura, encaminhamento,
retorno do Atendimento (A-01), conferência, encerramento, histórico, P-14,
C-04, C-05, C-14, T-01 e 1280/390 px. Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c10.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
EXPECT = {"qa-c01-i1": "Aguardando triagem", "qa-c10-ghost": "Aguardando triagem", "qa-c10-canto": "Aguardando triagem",
          "qa-c10-caio": "Encaminhada · em conferência no Emusys", "qa-c10-bruno": "Correção informada · aguarda conferência",
          "qa-c10-davi": "Conferida no Portal", "qa-c10-ana": "Encerrada"}
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def rows(pg): return await pg.locator(".li-queue-row").evaluate_all("e=>e.map(x=>x.dataset.issue)")
async def confirm(pg):
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
async def pill(pg, label, value):
    await pg.locator(f'label.lq-pill select[aria-label="{label}"]').select_option(value); await pg.wait_for_timeout(250)
def sel(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) select')
def txt(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input)')
def issue(s, id): return [i for i in s["inconsistencies"] if i["id"] == id][0]
async def act(pg, action, text, checked="Não"):
    f = pg.locator(".li-action form")
    await sel(f, "Ação na inconsistência").select_option(action)
    await sel(f, "Informação corrigida conferida no portal?").select_option(checked)
    await txt(f, "Encaminhamento ou devolutiva").fill(text)
    await f.get_by_role("button", name="Conferir ação").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count(): await confirm(pg)
    alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
    if await pg.locator("dialog[open]").count():
        alert += " " + await pg.locator("dialog[open]").inner_text(); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
    return alert

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        async def ctx(w):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script(INIT); pg = await x.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return x, pg
        seen = {}
        for w in (1280, 390):
            x, pg = await ctx(w)
            await go(pg, "/coordenacao/inconsistencias/")
            ok(await pg.locator("h1#page-title").inner_text() == "Inconsistências", f"{w}: título da C-10")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: sem rolagem horizontal")
            ok(await pg.locator("main form").count() == 0, f"{w}: fila sem formulários")
            r = await rows(pg); seen[w] = r
            ok(sorted(r) == sorted(EXPECT), f"{w}: fila com as ocorrências registradas ({len(r)})")
            tags = await pg.locator(".li-queue-row").evaluate_all("e=>Object.fromEntries(e.map(x=>[x.dataset.issue, x.querySelector('.lr-tag').textContent]))")
            ok(tags == EXPECT, f"{w}: situação lida dos registros {[(k, tags.get(k)) for k in EXPECT if tags.get(k) != EXPECT[k]]}")
            hel = await pg.locator(".li-queue-row", has=pg.locator("h2", has_text="Helena Duarte")).evaluate_all("e=>e.map(x=>x.dataset.journey)")
            ok(sorted(hel) == ["", "helena-c", "helena-v"], f"{w}: três 'Helena Duarte' separadas (Violino, Canto, sem Jornada)")
            hero = (await pg.locator(".li-counts").inner_text()).lower()
            ok("3 aguardando triagem" in hero and "1 aguardando correção" in hero and "2 aguardando conferência" in hero and "1 encerradas" in hero, f"{w}: contagens reais {hero!r}")
            ok(not re.search(r"produtividade|ranking", await pg.locator("main").inner_text(), re.I), f"{w}: sem filtros de produtividade")
            await pill(pg, "Origem", "Vínculo docente"); ok(await rows(pg) == ["qa-c10-caio"], f"{w}: filtro por origem")
            await pill(pg, "Origem", "Todas"); await pill(pg, "Tipo", "Horário")
            ok(sorted(await rows(pg)) == ["qa-c01-i1", "qa-c10-ana", "qa-c10-canto"], f"{w}: filtro por tipo")
            await pill(pg, "Tipo", "Todos"); await pill(pg, "Situação", "Encerrada"); ok(await rows(pg) == ["qa-c10-ana"], f"{w}: filtro por situação")
            await pill(pg, "Situação", "Todas"); await pill(pg, "Destino", "Atendimento")
            ok(sorted(await rows(pg)) == ["qa-c10-ana", "qa-c10-bruno", "qa-c10-caio", "qa-c10-davi"], f"{w}: filtro por destino")
            await pill(pg, "Destino", "Todos"); await pill(pg, "Modalidade", "Canto"); ok(await rows(pg) == ["qa-c10-canto"], f"{w}: filtro por modalidade")
            await pill(pg, "Modalidade", "Todas"); await pill(pg, "Núcleo", "Sem Jornada vinculada"); ok(await rows(pg) == ["qa-c10-ghost"], f"{w}: filtro por núcleo")
            await pill(pg, "Núcleo", "Todos"); await pill(pg, "Período", "08/2026"); ok(await rows(pg) == ["qa-c10-ana"], f"{w}: filtro por período")
            await pill(pg, "Período", "Todos")
            s_ = pg.locator(".li-filters input[type=search]")
            await s_.fill("larissa"); await pg.wait_for_timeout(250); ok(await rows(pg) == ["qa-c10-ana"], f"{w}: busca por professor")
            await s_.fill("registro qa-c10-b"); await pg.wait_for_timeout(250); ok(await rows(pg) == ["qa-c10-bruno"], f"{w}: busca por protocolo")
            await s_.fill("")
            # detalhe: correção informada (Bruno)
            await go(pg, "/coordenacao/inconsistencias/?item-issues=qa-c10-bruno")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: detalhe sem rolagem horizontal")
            doc = pg.locator(".lk-doc")
            ok(await doc.locator("input, select, textarea").count() == 0, f"{w}: nenhum campo de edição cadastral (comparação somente leitura)")
            fields = await pg.locator(".li-action form label.field > span").all_inner_texts()
            ok([f.lower() for f in fields] == ["ação na inconsistência", "informação corrigida conferida no portal?", "encaminhamento ou devolutiva"], f"{w}: a ação não permite alterar dados do Emusys {fields}")
            t = await pg.locator("main").inner_text()
            ok("Violino · Formação Musical" in await pg.locator(".li-cmp").inner_text() and "Nenhum valor do Emusys é exibido" in t, f"{w}: comparação com o valor do Portal, sem simular o Emusys")
            ok("Administrativa (Emusys)" in t and "O Portal não edita esses dados" in t, f"{w}: origem administrativa identificada")
            steps = await pg.locator(".li-steps li").evaluate_all("e=>e.map(x=>[x.dataset.step, x.classList.contains('is-done')])")
            ok(steps == [["identified", True], ["forwarded", True], ["corrected", True], ["checked", False], ["closed", False]], f"{w}: percurso pelos registros {steps}")
            # homônimo sem Jornada
            await go(pg, "/coordenacao/inconsistencias/?item-issues=qa-c10-ghost")
            t = await pg.locator("main").inner_text()
            ok("Sem Jornada vinculada" in t and "não é associada a nenhuma Jornada pelo nome" in t and await pg.locator(".lk-doc a[href*='/coordenacao/jornada/']").count() == 0, f"{w}: 'Aluno não aparece' não é ligado pelo nome")
            # Horário: agenda do Portal
            await go(pg, "/coordenacao/inconsistencias/?item-issues=qa-c01-i1")
            ok("14h00" in await pg.locator(".li-cmp").inner_text() and "REGISTRO DA JORNADA DE CANTO" not in await pg.locator("main").inner_text(), f"{w}: horário vem da agenda da própria Jornada")
            await x.close()
        ok(sorted(seen[1280]) == sorted(seen[390]), "desktop e mobile com os mesmos resultados")

        # ================= fluxos (1280) =================
        x, pg = await ctx(1280)
        await go(pg, "/tecnico/t-01/"); t01 = await pg.locator("main").inner_text()
        await go(pg, "/coordenacao/inconsistencias/"); s0 = await st(pg)
        # P-14 → C-10: registro único
        await go(pg, "/professor/inconsistencia/?j=helena-v")
        f = pg.locator(".lp-inc-form form")
        await f.get_by_label("Tipo de inconsistência").select_option("Modalidade")
        await f.get_by_label("Descreva brevemente a inconsistência").fill("QA: modalidade divergente informada na P-14.")
        await f.get_by_role("button", name="Enviar inconsistência").click(); await confirm(pg)
        s = await st(pg); new = [i for i in s["inconsistencies"] if i.get("description") == "QA: modalidade divergente informada na P-14."]
        ok(len(new) == 1 and len(s["inconsistencies"]) == len(s0["inconsistencies"]) + 1, "P-14 cria um único registro")
        nid = new[0]["id"]; orig = {k: new[0][k] for k in ("author", "date", "at", "description", "kind", "person")}
        await go(pg, "/coordenacao/inconsistencias/?item-issues=" + nid)
        ok("QA: modalidade divergente" in await pg.locator("main").inner_text() and "Aguardando triagem" in await pg.locator(".li-head").inner_text(), "C-10 lê o mesmo registro da P-14")
        # encaminhar ≠ corrigir
        await act(pg, "Encaminhar ao Atendimento", "Conferir a modalidade da matrícula no Emusys.")
        r = issue(await st(pg), nid)
        ok(r["state"] == "Aguardando Atendimento" and r["destination"] == "Atendimento" and not r.get("syncCheckedAt") and not r.get("operationalStatus"), "Encaminhar registra o encaminhamento, sem correção")
        h = r["history"][-1]
        ok(h["author"] == "Coordenação" and h["from"] == "Aguardando conferência" and h["to"] == "Aguardando Atendimento" and h["at"], "Movimentação com autor, data, situação anterior e posterior")
        ok("Encaminhada ao Atendimento" in await pg.locator(".li-head").inner_text(), "C-10 mostra Encaminhada, não corrigida")
        al = await act(pg, "Registrar conferência no Portal", "Tentativa", checked="Sim")
        ok(issue(await st(pg), nid)["state"] == "Aguardando Atendimento" and "retorno da correção" in al, "Conferência exige o retorno da correção na origem")
        # P-14 recebe o encaminhamento
        await go(pg, "/professor/inconsistencia/?j=helena-v")
        t = await pg.locator("main").text_content()
        ok("Encaminhado a: Atendimento" in t and "Conferir a modalidade da matrícula no Emusys." in t, "P-14 mostra o encaminhamento e a devolutiva, com o mesmo registro")
        # A-01 informa a correção
        await go(pg, "/atendimento/a-01/")
        sec = pg.locator("section", has=pg.get_by_role("heading", name="Helena Duarte · Modalidade")).first
        await sec.locator("select").first.select_option("Correção na origem concluída")
        await sec.locator("textarea, input[type=text]").first.fill("Modalidade conferida e ajustada no Emusys.")
        await sec.get_by_role("button").last.click(); await pg.wait_for_timeout(300); await confirm(pg)
        r = issue(await st(pg), nid)
        ok(r["operationalStatus"] == "Correção na origem concluída" and r["state"] == "Aguardando Atendimento" and not r.get("syncCheckedAt"), "Correção informada pelo Atendimento não é conferência nem sincronização")
        await go(pg, "/coordenacao/inconsistencias/?item-issues=" + nid)
        ok("Correção informada · aguarda conferência" in await pg.locator(".li-head").inner_text(), "C-10 mostra correção informada aguardando conferência")
        ok("Modalidade conferida e ajustada no Emusys." in await pg.locator(".lk-versions").inner_text() and "Atendimento" in await pg.locator(".lk-versions").inner_text(), "Histórico inclui o retorno do Atendimento com autoria")
        al = await act(pg, "Encerrar após conferência", "Encerrar", checked="Sim")
        ok(issue(await st(pg), nid)["state"] != "Encerrada" and "conferência" in al.lower(), "Encerramento exige a conferência registrada")
        al = await act(pg, "Registrar conferência no Portal", "Sem conferir", checked="Não")
        ok(not issue(await st(pg), nid).get("syncCheckedAt"), "Conferência exige confirmar que o Portal está coerente")
        await act(pg, "Registrar conferência no Portal", "Modalidade conferida no Portal.", checked="Sim")
        r = issue(await st(pg), nid)
        ok(r["state"] == "Sincronização conferida" and r.get("syncCheckedAt"), "Conferência registrada (valor existente), sem simular integração")
        await act(pg, "Encerrar após conferência", "Divergência tratada e conferida.", checked="Sim")
        r = issue(await st(pg), nid)
        ok(r["state"] == "Encerrada" and len(r["history"]) == 3, "Encerrada após conferência, com histórico preservado")
        ok(all(r[k] == orig[k] for k in orig), "Relato original preservado (autor, data, descrição, tipo, Jornada)")
        hv = await pg.locator(".lk-versions").inner_text()
        ok("Relato original" in hv and "Prof(a) Marina Alves" in hv and hv.count("Coordenação") >= 3, "Histórico distingue relato, Coordenação e Atendimento")
        await act(pg, "Reabrir", "Divergência voltou a aparecer.")
        r = issue(await st(pg), nid)
        ok(r["state"] == "Reaberta" and not r.get("syncCheckedAt") and len(r["history"]) == 4, "Reabrir preserva o histórico e exige nova conferência")
        # vínculo docente: C-04 e C-14 sem criar transição
        await go(pg, "/coordenacao/inconsistencias/?item-issues=qa-c10-caio")
        ok(await pg.locator("a[href*='/coordenacao/professores/'][href*='prof=']").count() == 1 and await pg.locator("a[href*='/coordenacao/transicoes/'][href*='j=caio-g']").count() == 1, "Professor vinculado leva à C-04 e à C-14 da Jornada")
        ok("Prof. Leandro Martins" in await pg.locator(".li-cmp").inner_text(), "Comparação mostra o titular atual pela regra de titularidade")
        s = await st(pg)
        ok(json.dumps(obj_get(s, "transitions")) == json.dumps(obj_get(s0, "transitions")), "C-10 não cria transição")
        await go(pg, "/coordenacao/professores/?prof=Prof.%20Leandro%20Martins")
        ok("Caio Mendes" in await pg.locator("main").inner_text(), "C-04 mantém o vínculo docente")
        await go(pg, "/coordenacao/jornada/?j=caio-g")
        ok("Prof. Leandro Martins" in await pg.locator("main").inner_text(), "C-05 mantém Jornada e professor")
        # Direção e estado geral
        await go(pg, "/coordenacao/inconsistencias/?item-issues=qa-c10-canto&acting=direcao")
        await act(pg, "Registrar devolutiva ao professor", "Direção acompanha a ocorrência.")
        r = issue(await st(pg), "qa-c10-canto")
        ok("Direção" in r["history"][-1]["author"] and r["author"] == "Profª Beatriz Nunes", "Direção age com autoria própria; autor original preservado")
        s = await st(pg)
        others = lambda st_: {i["id"]: i for i in st_["inconsistencies"] if i["id"] not in (nid, "qa-c10-canto")}
        ok(others(s) == others(s0), "Ações numa ocorrência não alteram as demais")
        await go(pg, "/tecnico/t-01/")
        ok(await pg.locator("main").inner_text() == t01 and "Emusys não conectado" in t01, "Estado geral da integração inalterado (T-01)")
        await x.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
def obj_get(s, k): return (s.get("coordination") or {}).get(k)
asyncio.run(main())
