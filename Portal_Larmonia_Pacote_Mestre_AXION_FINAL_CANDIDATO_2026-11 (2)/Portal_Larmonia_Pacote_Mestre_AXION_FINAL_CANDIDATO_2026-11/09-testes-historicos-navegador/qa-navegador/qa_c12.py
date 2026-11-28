"""QA de navegador · Etapa 9 (C-12 Recital Larmonia).
Usa a semente qa-state-c12.json (mk_c12_seed.py). Confere consulta, edição,
cinco leituras, filtros, homônimos, repertório por Jornada, limite de 3
minutos, formação, acompanhamento necessário, decisão, confirmação,
realização única, histórico, independência entre edições, P-07, C-05, C-09,
C-13 e 1280/390 px, além dos 11 testes explícitos da Etapa 9.
Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c12.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
EXPECT = {  # indicação → leitura do professor (cinco estados)
    "qa-c12-leo": "Avaliação da coordenação", "qa-c12-bruno": "Apto com acompanhamento",
    "qa-c12-ana": "Apto", "qa-c12-davi": "Apto", "qa-c12-helena-c": "Apto", "qa-c01-ind1": "Apto", "qa-c12-luiza": "Apto",
    "qa-c12-caio": "Ainda não apto", "qa-c12-lia": "Não avaliado"}
CLINICAL = r"\b(TDAH|TEA|autismo|autista|transtorno|laudo|CID-?\d|síndrome|diagnóstico de)\b"
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def ind(s, id): return [i for i in s["indications"] if i["id"] == id][0]
async def rows(pg): return await pg.locator(".lt-queue-row").evaluate_all("e=>e.map(x=>x.dataset.indication)")
async def tags(pg): return await pg.locator(".lt-queue-row").evaluate_all("e=>Object.fromEntries(e.map(x=>[x.dataset.indication, x.querySelector('.lr-tag').textContent]))")
async def pill(pg, label, value):
    await pg.locator(f'label.lq-pill select[aria-label="{label}"]').select_option(value); await pg.wait_for_timeout(300)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(select, textarea, input)').first
async def decide(pg, **v):
    f = pg.locator("#lt-decision form")
    for label, val in v.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
    await f.get_by_role("button", name="Conferir registro").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count():
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
    if await pg.locator("dialog[open]").count():
        alert += " " + await pg.locator("dialog[open]").inner_text(); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
    return alert
async def detail(pg, id, extra=""):
    await go(pg, "/coordenacao/recital/?item-experiences=" + id + extra)
    return await pg.locator("main").text_content()
async def noscroll(pg, w): return await pg.evaluate("document.documentElement.scrollWidth") == w

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        async def ctx(w):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script(INIT); pg = await x.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return x, pg
        for w in (1280, 390):
            x, pg = await ctx(w)
            await go(pg, "/coordenacao/recital/")
            t = await pg.locator("main").text_content()
            ok(await pg.locator("h1#page-title").inner_text() == "Recital Larmonia", f"{w}: título da C-12")
            ok(await noscroll(pg, w), f"{w}: fila sem rolagem horizontal")
            ok("Não é exame, ranking nem requisito de permanência" in t and "continua pertencendo integralmente à sua Jornada" in t, f"{w}: princípio institucional (não define pertencimento)")
            ok("9 a 11 de outubro de 2026" in t and "Sesc Cajuína" in t and "até 3 minutos por canção" in t, f"{w}: dados da edição registrada (fonte única)")
            ok(not re.search(r"ranking dos|nota final|média|pontuação|classifica", t, re.I) and not re.search(CLINICAL, t), f"{w}: sem ranking, nota ou termo clínico")
            r = await rows(pg)
            ok(sorted(r) == sorted(EXPECT) and "qa-c12-helena-2025" not in r, f"{w}: fila da edição 2026 com as nove indicações, sem a de 2025")
            tg = await tags(pg)
            ok(tg == EXPECT, f"{w}: leitura do professor nos cinco estados {tg}")
            tabs = await pg.locator(".lk-tabs button").evaluate_all("e=>e.map(x=>x.textContent)")
            ok(tabs == ["Todos9", "Avaliação da coordenação1", "Apto5", "Apto com acompanhamento1", "Ainda não apto1", "Não avaliado1"], f"{w}: abas pelos cinco estados, sem estado novo {tabs}")
            ok(await pg.locator("main form").count() == 0, f"{w}: fila sem formulários")
            # T5 Não avaliado ≠ Ainda não apto
            await pg.locator(".lk-tabs button", has_text="Não avaliado").click(); await pg.wait_for_timeout(300)
            ok(await rows(pg) == ["qa-c12-lia"], f"{w}: T5 Não avaliado mostra só a indicação sem leitura")
            await pg.locator(".lk-tabs button", has_text="Ainda não apto").click(); await pg.wait_for_timeout(300)
            ok(await rows(pg) == ["qa-c12-caio"], f"{w}: T5 Ainda não apto separado de Não avaliado")
            await pg.locator(".lk-tabs button", has_text="Todos").click(); await pg.wait_for_timeout(300)
            # filtros
            await pg.locator('input[type=search]').fill("minueto"); await pg.wait_for_timeout(300)
            ok(sorted(await rows(pg)) == ["qa-c12-ana", "qa-c12-bruno"], f"{w}: busca pelo repertório")
            await pg.locator('input[type=search]').fill(""); await pg.wait_for_timeout(200)
            await pill(pg, "Participação", "Confirmada")
            ok(sorted(await rows(pg)) == ["qa-c12-ana", "qa-c12-bruno", "qa-c12-davi", "qa-c12-helena-c"], f"{w}: filtro de participação")
            await pill(pg, "Participação", "Todas"); await pill(pg, "Modalidade", "Canto")
            ok(await rows(pg) == ["qa-c12-helena-c"], f"{w}: filtro de modalidade")
            await pill(pg, "Modalidade", "Todas"); await pill(pg, "Data", "09/10/2026")
            ok(sorted(await rows(pg)) == ["qa-c12-ana", "qa-c12-bruno", "qa-c12-davi"], f"{w}: filtro de data da apresentação")
            await pill(pg, "Data", "Todas")
            # homônimos: duas Jornadas, sem agrupar por nome
            j = await pg.locator(".lt-queue-row", has_text="Helena Duarte").evaluate_all("e=>e.map(x=>x.dataset.journey)")
            ok(sorted(j) == ["helena-c", "helena-v"], f"{w}: homônimos em linhas próprias por Jornada")
            # T8 sem misturar repertório
            tv = await detail(pg, "qa-c01-ind1")
            ok(await noscroll(pg, w), f"{w}: detalhe sem rolagem horizontal")
            ok("Repertório ainda não registrado" in tv and "Canção do Rio QA" not in await pg.locator(".lt-main").text_content(), f"{w}: T8 Helena · Violino sem o repertório da Helena · Canto")
            ok("EDICAO 2025 QA" not in tv, f"{w}: T11 histórico de 2025 fora da edição 2026")
            tc = await detail(pg, "qa-c12-helena-c")
            ok("Canção do Rio QA" in tc and "Helena Duarte · Canto (Canto)" in tc and "Helena Duarte · Violino" not in await pg.locator("[data-layer=preparacao]").text_content(), f"{w}: T8 repertório e participante da própria Jornada")
            ok("2 min 30 s" in tc and "Dentro do limite de 3 minutos por canção" in tc, f"{w}: T7 duração e limite de 3 minutos")
            # camadas
            layers = await pg.evaluate("[...document.querySelectorAll('.recital-layers [data-layer]')].map(e=>e.dataset.layer)")
            ok(layers == ["leitura", "decisao", "familia", "confirmacao", "preparacao", "realizacao"], f"{w}: seis camadas separadas")
            # T3 Apto com acompanhamento
            tb = await detail(pg, "qa-c12-bruno")
            acc = await pg.locator(".lt-accomp").text_content()
            ok("Entrada no palco ao lado do professor" in acc and "o professor titular acompanha na coxia" in acc and "não é diagnóstico" in acc, f"{w}: T3 acompanhamento necessário preservado (professor e Coordenação)")
            ok(await pg.locator(".lt-main a[href*='/coordenacao/singular']").count() == 0 and not re.search(CLINICAL, acc), f"{w}: T3 acompanhamento sem diagnóstico e sem encaminhamento ao Singular")
            prep = await pg.locator("[data-layer=preparacao]").text_content()
            ok("Bruno Rocha · Violino (Violino 1)" in prep and "Ana Costa · Violino (Violino 2)" in prep and "Dupla" in prep, f"{w}: formação com integrantes ligados às próprias Jornadas")
            ok("Versão 2" in tb and "Versão 1" in tb and "2 min 40 s" in tb, f"{w}: versões do repertório preservadas")
            # T9 confirmado ≠ realizado
            ok("Confirmada" in await pg.locator("[data-layer=confirmacao]").text_content() and "Ainda não registrada" in await pg.locator("[data-layer=realizacao]").text_content(), f"{w}: T9 confirmada sem realização")
            ok(await pg.locator("summary", has_text="Registrar realização").count() == 1, f"{w}: realização disponível só depois da confirmação")
            # T10 realizada não oferece novo registro
            td = await detail(pg, "qa-c12-davi")
            ok("participação: Presente" in await pg.locator("[data-layer=realizacao]").text_content() and await pg.locator("summary", has_text="Registrar realização").count() == 0, f"{w}: T10 realização registrada uma vez, sem novo registro")
            # T2 favorável não confirmado
            await detail(pg, "qa-c12-luiza")
            ok("Não confirmada" in await pg.locator("[data-layer=confirmacao]").text_content() and await pg.locator("summary", has_text="Registrar realização").count() == 0, f"{w}: T2 Apto e favorável sem confirmação")
            # T4 Ainda não apto continua na Jornada
            await detail(pg, "qa-c12-caio")
            ok(await pg.locator("[data-layer=leitura] .lr-tag").text_content() == "Ainda não apto" and await pg.locator("a[href*='/coordenacao/jornada/'][href*='j=caio-g']").count() >= 1, f"{w}: T4 Ainda não apto segue com a Jornada vinculada")
            # T11 edição 2025
            await go(pg, "/coordenacao/recital/")
            await pill(pg, "Edição", "Recital Larmonia 2025")
            ok(sorted(await rows(pg)) == ["qa-c12-helena-2025", "qa-c12-lia-2025"] and "Edição sem datas registradas no Portal" in await pg.locator("main").text_content(), f"{w}: T11 edição 2025 com fila própria, sem datas copiadas")
            t25 = await detail(pg, "qa-c12-helena-2025")
            ok("EDICAO 2025 QA" in t25 and "Recital Larmonia 2025" in t25 and "Repertório ainda não registrado" in t25, f"{w}: T11 histórico da edição 2025 independente")
            # mobile: faixa horizontal
            if w == 390:
                await detail(pg, "qa-c12-bruno")
                sw = await pg.evaluate("(()=>{const b=document.getElementById('lt-queue-body');return [b.scrollWidth>b.clientWidth,b.scrollLeft>0]})()")
                ok(sw == [True, True] and await noscroll(pg, w), "390: participantes em faixa horizontal, indicação aberta visível, página sem rolagem")
                ok(await pg.locator(".lk-versions.is-collapsed").count() == 1, "390: histórico recolhido no mobile")
            await x.close()

        # ---------------- fluxos (1280)
        x, pg = await ctx(1280)
        # T1 P-07 → C-12 sem aprovação
        await go(pg, "/professor/experiencias/?j=bento-im")
        await pg.get_by_role("button", name="Indicar Bento para o Recital").click(); await pg.wait_for_timeout(300)
        f = pg.locator("#exp-form")
        ok(await field(f, "Leitura para esta edição do Recital").input_value() == "Não avaliado", "V5 ficha da P-07 começa com a leitura Não avaliado")
        await field(f, "Por que esta experiência faz sentido agora?").fill("Primeira apresentação em grupo.")
        await field(f, "Quais evidências sustentam a indicação?").fill("Registros de outubro.")
        await f.get_by_role("button", name=re.compile("Conferir")).click(); await pg.wait_for_timeout(300)
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
        s = await st(pg); nb = [i for i in s["indications"] if i["person"] == "bento-im" and i["type"] == "Recital / apresentação"]
        ok(len(nb) == 1 and nb[0]["state"] == "Em análise" and nb[0]["participation"] == "Não confirmada", "T1 nova indicação da P-07 sem aprovação nem confirmação")
        ok(nb[0]["reading"] == "" and nb[0]["edition"] == "Recital Larmonia 2026" and nb[0]["author"] and nb[0]["date"], "V5 nova indicação gravada sem leitura (Não avaliado), com edição, autoria e data")
        await go(pg, "/coordenacao/recital/")
        row = pg.locator(f'.lt-queue-row[data-indication="{nb[0]["id"]}"]')
        ok(await row.count() == 1 and "Decisão: Em análise" in await row.text_content() and "Participação: Não confirmada" in await row.text_content(), "T1 C-12 recebe a indicação em análise")
        ok(await row.locator(".lr-tag").text_content() == "Não avaliado", "V5 C-12 mostra a nova indicação como Não avaliado")
        # V6 Apto só com leitura registrada pelo professor
        await go(pg, "/professor/experiencias/?j=clara-im")
        await pg.get_by_role("button", name="Indicar Clara para o Recital").click(); await pg.wait_for_timeout(300)
        f = pg.locator("#exp-form")
        await field(f, "Leitura para esta edição do Recital").select_option("Apto para esta edição")
        await field(f, "Por que esta experiência faz sentido agora?").fill("Canta com o grupo.")
        await field(f, "Quais evidências sustentam a indicação?").fill("Aulas de outubro.")
        await f.get_by_role("button", name=re.compile("Conferir")).click(); await pg.wait_for_timeout(300)
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
        nc = [i for i in (await st(pg))["indications"] if i["person"] == "clara-im" and i["type"] == "Recital / apresentação"]
        await go(pg, "/coordenacao/recital/")
        ok(len(nc) == 1 and nc[0]["reading"] == "Apto para esta edição" and (await tags(pg))[nc[0]["id"]] == "Apto", "V6 Apto aparece só quando o professor registra a leitura")
        # V8 aprovação da Coordenação não confirma participação
        await detail(pg, nc[0]["id"])
        a = await decide(pg, **{"Decisão pedagógica": "Favorável", "Condições institucionais conferidas?": "Sim", "Orientação / justificativa": "APROVA QA"})
        c2 = ind(await st(pg), nc[0]["id"])
        ok(not a and c2["state"] == "Favorável" and c2["participation"] == "Não confirmada" and c2["reading"] == "Apto para esta edição", "V8 aprovação da Coordenação sem confirmar participação; V7 leitura do professor preservada")
        offers0 = json.dumps(s["coordination"].get("offers", []))
        # T2 Apto não confirma: confirmar sem família aplicável é recusado
        await detail(pg, "qa-c12-luiza")
        a = await decide(pg, **{"Situação da participação": "Confirmada", "Orientação / justificativa": "QA tentativa"})
        s = await st(pg)
        ok("Confirmação requer decisão favorável, condições conferidas e resposta aplicável da família" in a and ind(s, "qa-c12-luiza")["participation"] == "Não confirmada", "T2 Apto e favorável não confirma sem a resposta da família")
        await detail(pg, "qa-c01-ind1")
        a = await decide(pg, **{"Situação da participação": "Confirmada", "Orientação / justificativa": "QA tentativa"})
        ok("Confirmação requer" in a and ind(await st(pg), "qa-c01-ind1")["participation"] == "Não confirmada", "T2 leitura Apto em análise não confirma participação")
        # T6 avaliação da Coordenação preserva a leitura do professor
        await detail(pg, "qa-c12-leo")
        before = ind(await st(pg), "qa-c12-leo")
        a = await decide(pg, **{"Decisão pedagógica": "Favorável", "Orientação / justificativa": "DECISAO LEO QA"})
        s = await st(pg); leo = ind(s, "qa-c12-leo")
        ok(not a and leo["state"] == "Favorável" and leo["reading"] == before["reading"] == "Avaliar com a Coordenação" and leo["author"] == before["author"], "T6 decisão da Coordenação grava sem alterar a leitura e a autoria do professor")
        ok(leo["history"][0]["transition"]["changes"] == ["Decisão: Pedir complemento → Favorável"] and len(leo["history"]) == 2, "T6 histórico acrescenta a decisão (anterior → posterior), sem sobrescrever")
        await go(pg, "/coordenacao/recital/")
        ok((await tags(pg))["qa-c12-leo"] == "Avaliação da coordenação", "T6 fila mantém a leitura do professor")
        # T3 atualizar o acompanhamento necessário
        await detail(pg, "qa-c12-bruno")
        a = await decide(pg, **{"Acompanhamento necessário · o que preparar, quem acompanha e próximo passo": "PLANO QA: passagem de palco na sexta; acompanha o professor titular; próximo passo: ensaio geral.",
                                "Orientação / justificativa": "AJUSTE QA"})
        s = await st(pg); br = ind(s, "qa-c12-bruno")
        ok(not a and br["accompanimentPlan"].startswith("PLANO QA") and br["reading"] == "Apto com acompanhamento" and br["participation"] == "Confirmada" and br["history"][0]["transition"]["changes"] == ["Acompanhamento necessário atualizado"], "T3 acompanhamento atualizado com histórico, leitura e confirmação preservadas")
        ok(br["history"][0]["accompanimentPlan"].startswith("Preparar a entrada"), "T3 versão anterior do acompanhamento preservada no histórico")
        ok(not s["professor"].get("singular", {}).get("bruno-v"), "T3 nenhum acompanhamento Singular criado")
        # T7 limite de 3 minutos (P-07)
        await go(pg, "/professor/experiencias/?j=helena-c")
        await pg.get_by_role("button", name="Preparar apresentação").first.click(); await pg.wait_for_timeout(300)
        await pg.get_by_label("Música").fill("CANCAO LONGA QA"); await pg.get_by_label("Autoria / compositor").fill("Autor QA")
        await pg.get_by_label("Duração · de 1 a 180 segundos").fill("200")
        await pg.get_by_label("Motivo da alteração").fill("Teste de duração QA")
        await pg.get_by_role("button", name=re.compile("Conferir")).last.click(); await pg.wait_for_timeout(200)
        if await pg.locator("dialog[open]").count(): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(300)
        msg = " ".join(await pg.locator("[role=alert]").all_inner_texts()) + (await pg.locator("dialog[open]").inner_text() if await pg.locator("dialog[open]").count() else "")
        ok("duração de 1 a 180 segundos" in msg and not [p for p in (await st(pg))["presentations"] if p["song"] == "CANCAO LONGA QA"], "T7 canção acima de 3 minutos recusada")
        if await pg.locator("dialog[open]").count(): await pg.keyboard.press("Escape")
        # V1/V2 participantes só da mesma edição (Lia confirmada só em 2025)
        form = await pg.locator(".lp-exp-presentation-form").text_content()
        ok("Lia Campos" not in form and "Bruno Rocha" in form and "Helena Duarte" in form, "V1/V2 formulário de 2026 oferece só confirmados em 2026 (Lia, confirmada em 2025, não aparece)")
        await pg.get_by_label("Duração · de 1 a 180 segundos").fill("140")
        await pg.get_by_role("button", name=re.compile("Conferir")).last.click(); await pg.wait_for_timeout(200)
        if await pg.locator("dialog[open]").count(): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
        s = await st(pg); cv = [p for p in s["presentations"] if p["id"] == "qa-c12-canto"][0]
        ok(cv["edition"] == "Recital Larmonia 2026" and cv["version"] == 2 and cv["previous"]["edition"] == "Recital Larmonia 2026" and len([p for p in s["presentations"] if p["id"] == "qa-c12-canto"]) == 1, "V3 nova versão preserva a edição, sem duplicar a apresentação")
        await go(pg, "/professor/experiencias/?j=lia-t")
        tl = await pg.locator("main").text_content()
        ok(await pg.get_by_role("button", name="Preparar apresentação").count() == 1 and "Recital Larmonia 2025" in tl, "V1 P-07 da Lia: só a indicação confirmada de 2025 abre a preparação; a de 2026 não")
        # V4 histórico e repertório por edição
        t25 = await detail(pg, "qa-c12-lia-2025")
        ok("Ciranda QA 2025" in await pg.locator("[data-layer=preparacao]").text_content() and "participação: Presente" in await pg.locator("[data-layer=realizacao]").text_content(), "V4 edição 2025 mantém repertório e realização próprios")
        await detail(pg, "qa-c12-lia")
        ok("Ciranda QA 2025" not in await pg.locator(".lt-main").text_content() and "Ainda não registrada" in await pg.locator("[data-layer=realizacao]").text_content(), "V4 edição 2026 sem repertório, realização ou histórico de 2025")
        # apresentação antiga sem edição: preservada, não atribuída
        await detail(pg, "qa-c12-caio")
        pc = await pg.locator("[data-layer=preparacao]").text_content()
        ok("Repertório ainda não registrado" in pc and "Registrada sem edição e não atribuída a esta edição: Estudo antigo QA" in pc, "apresentação antiga sem edição preservada e não migrada para 2026")
        # T10 realização única
        await detail(pg, "qa-c12-bruno")
        await pg.locator("summary", has_text="Registrar realização").click(); await pg.wait_for_timeout(300)
        await pg.get_by_label("Registro geral da experiência").fill("REALIZACAO QA")
        await pg.get_by_role("button", name="Conferir registro").last.click(); await pg.wait_for_timeout(200)
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
        s = await st(pg)
        duo = [p for p in s["presentations"] if p["id"] == "qa-c12-duo"][0]
        recs = [l for l in s["lessons"] if l.get("focus") == "Experiência realizada · Minueto em Sol QA"]
        ok(duo["preparation"] == "Realizada" and len(recs) == 1 and sorted(m["id"] for m in recs[0]["members"]) == ["ana-v", "bruno-v"], "T10 realização registrada uma vez para a dupla, presença por Jornada")
        ok(ind(s, "qa-c12-bruno")["participation"] == "Confirmada" and len(ind(s, "qa-c12-bruno")["history"]) == 2, "T9 realização não reescreve confirmação nem decisão")
        await detail(pg, "qa-c12-ana")
        ok("participação: Presente" in await pg.locator("[data-layer=realizacao]").text_content() and await pg.locator("summary", has_text="Registrar realização").count() == 0, "T10 integrante da dupla vê a realização e não há segundo registro")
        # T11 decisão em 2026 não altera 2025
        await detail(pg, "qa-c01-ind1")
        a11 = await decide(pg, **{"Decisão pedagógica": "Pedir complemento", "Situação da participação": "Não confirmada", "Orientação / justificativa": "DECISAO 2026 QA"})
        s = await st(pg); s0 = json.loads(SEED)
        ok(not a11 and ind(s, "qa-c12-helena-2025") == ind(s0, "qa-c12-helena-2025") and ind(s, "qa-c01-ind1")["state"] == "Pedir complemento", "T11 decisão na edição 2026 sem alterar a edição 2025 da mesma Jornada")
        # C-13 e C-09
        ok(json.dumps(s["coordination"].get("offers", [])) == offers0, "C-13 sem oferta ou evento criado pelo Recital")
        await detail(pg, "qa-c12-bruno")
        ok(await pg.locator("a[href*='/coordenacao/experiencias/'][href*='item-experiences=qa-c12-bruno']").count() == 1, "C-09 só como link")
        await go(pg, "/coordenacao/experiencias/")
        ok(await pg.locator("main form").count() == 0 or "Camada 2" not in await pg.locator("main").text_content(), "C-09 sem decisão do Recital duplicada")
        await go(pg, "/coordenacao/encontros/")
        ok(await pg.locator("h1").count() >= 1 and "Recital Larmonia" not in await pg.locator("h1").first.inner_text(), "C-13 segue na própria tela")
        # P-07 lê as camadas
        await go(pg, "/professor/experiencias/?j=bruno-v")
        tp = await pg.locator("main").text_content()
        ok("Confirmada" in tp and "Minueto em Sol QA" in tp, "P-07 mostra confirmação e repertório do aluno")
        # Exportação
        async with pg.expect_download() as dl:
            await go(pg, "/coordenacao/recital/"); await pg.get_by_role("button", name="Exportar confirmados").click()
        path = await (await dl.value).path(); csv = open(path, encoding="utf-8-sig").read()
        ok("Bruno Rocha" in csv and "Helena Duarte" in csv and "Luiza Costa" not in csv and "Recital Larmonia 2025" not in csv, "exportação só com confirmados da edição")
        ok(not errs, "sem erros de página " + str(errs[:2]))
        await x.close(); await b.close()
        print(sum(R), "/", len(R))
        if not all(R): sys.exit(1)
asyncio.run(main())
