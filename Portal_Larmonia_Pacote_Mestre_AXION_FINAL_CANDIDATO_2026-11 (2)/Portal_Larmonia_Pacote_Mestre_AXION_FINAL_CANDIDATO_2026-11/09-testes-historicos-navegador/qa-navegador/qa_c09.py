"""QA de navegador · Etapa 6 (C-09 Experiências Musicais).
Usa a semente qa-state-c09.json (mk_c09_seed.py). Confere consulta, filtros,
homônimos, Jornada, Momento Atual, motivos, cuidados, situações (indicada,
em análise, aprovada, aguardando vaga, não indicada, confirmada, realizada,
cancelada), fluxo P-07 → C-09 → P-07, vínculos com C-12 e C-13 e 1280/390 px.
Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys, datetime
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c09.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
EXPECT = {"qa-c01-ind1": "Indicada", "qa-c09-helena-canto": "Indicada", "qa-c09-leo": "Em análise", "qa-c09-clara": "Complemento solicitado",
          "qa-c09-caio": "Aguardando vaga", "qa-c09-bruno": "Confirmada", "qa-c09-davi-cordas": "Confirmada", "qa-c09-ana": "Realizada",
          "qa-c09-davi-sessao": "Não indicada neste momento", "qa-c09-luiza": "Cancelada"}
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def rows(pg): return await pg.locator(".lx-queue-row").evaluate_all("e=>e.map(x=>x.dataset.indication)")
async def confirm(pg):
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
async def pill(pg, label, value):
    await pg.locator(f'label.lq-pill select[aria-label="{label}"]').select_option(value); await pg.wait_for_timeout(250)
def sel(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) select')
def ind(s, id): return [i for i in s["indications"] if i["id"] == id][0]
async def decide(pg, f, **v):
    for label, val in v.get("selects", {}).items(): await sel(f, label).select_option(val)
    for label, val in v.get("texts", {}).items(): await f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input)').fill(val)
    await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count(): await confirm(pg)
    await pg.wait_for_timeout(200)
    alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
    if await pg.locator("dialog[open]").count():
        alert += " " + await pg.locator("dialog[open]").inner_text()
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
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
            await go(pg, "/coordenacao/experiencias/")
            ok(await pg.locator("h1#page-title").inner_text() == "Experiências Musicais", f"{w}: título da C-09")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: sem rolagem horizontal")
            ok(await pg.locator("main form").count() == 0, f"{w}: fila sem formulários antes de abrir uma indicação")
            r = await rows(pg); seen[w] = r
            ok(sorted(r) == sorted(EXPECT), f"{w}: fila com as indicações registradas ({len(r)})")
            tags = await pg.locator(".lx-queue-row").evaluate_all("e=>Object.fromEntries(e.map(x=>[x.dataset.indication, x.querySelector('.lr-tag').textContent]))")
            ok(tags == EXPECT, f"{w}: situação de cada indicação pelos registros {[(k, tags.get(k)) for k in EXPECT if tags.get(k) != EXPECT[k]]}")
            hel = await pg.locator(".lx-queue-row", has=pg.locator("h2", has_text="Helena Duarte")).evaluate_all("e=>e.map(x=>x.dataset.journey)")
            ok(sorted(hel) == ["helena-c", "helena-v"], f"{w}: homônimos em linhas separadas, por Jornada")
            hero = (await pg.locator(".lx-counts").inner_text()).lower()
            ok("4 aguardando análise" in hero and "1 aguardando vaga" in hero and "1 não indicadas" in hero, f"{w}: contagens reais {hero!r}")
            ok(not re.search(r"ranking|pontua|nota |produtividade", await pg.locator("main").inner_text(), re.I), f"{w}: sem ranking, nota ou produtividade")
            await pill(pg, "Experiência", "Encontro Musical")
            ok(sorted(await rows(pg)) == sorted(["qa-c09-bruno", "qa-c09-ana", "qa-c09-davi-cordas", "qa-c09-caio"]), f"{w}: filtro por tipo")
            await pill(pg, "Experiência", "Todas"); await pill(pg, "Situação", "Aguardando vaga")
            ok(await rows(pg) == ["qa-c09-caio"], f"{w}: filtro por situação")
            await pill(pg, "Situação", "Todas"); await pill(pg, "Núcleo", "Base Musical")
            ok(sorted(await rows(pg)) == ["qa-c09-davi-cordas", "qa-c09-davi-sessao"], f"{w}: filtro por núcleo (mesma Jornada, duas indicações)")
            await pill(pg, "Núcleo", "Todos"); await pill(pg, "Modalidade", "Guitarra")
            ok(await rows(pg) == ["qa-c09-caio"], f"{w}: filtro por modalidade")
            await pill(pg, "Modalidade", "Todas"); await pill(pg, "Professor", "Prof. André Siqueira")
            ok(await rows(pg) == ["qa-c09-luiza"], f"{w}: filtro por professor")
            await pill(pg, "Professor", "Todos")
            await pg.locator(".lx-filters input[type=search]").fill("leandro"); await pg.wait_for_timeout(250)
            ok(await rows(pg) == ["qa-c09-caio"], f"{w}: busca por professor")
            await pg.locator(".lx-filters input[type=search]").fill("")
            # detalhe: aguardando vaga
            await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-caio")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: detalhe sem rolagem horizontal")
            t = await pg.locator("main").inner_text()
            ok("Ampliar repertório tocando com outros instrumentistas" in t and "Leitura de cifras estável" in t and "Combinar o repertório com antecedência" in t, f"{w}: objetivo, evidências e cuidados da P-07")
            ok("Aguardando vaga:" in t and "Encontro de Cordas sem vagas" in t and "Não garante vaga futura" in t, f"{w}: aguardando vaga com motivo, sem garantia")
            ok("Prof. Leandro Martins" in await pg.locator(".lx-head").inner_text(), f"{w}: autoria docente")
            # Momento Atual
            await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c01-ind1")
            t = await pg.locator("main").inner_text()
            ok("Desenvolver segurança e continuidade nas retomadas do repertório" in t and "foco atual" in t.lower(), f"{w}: Momento Atual da Jornada")
            ok(await pg.locator("form[id^='experience-decision']").count() == 0 and await pg.locator("a[href*='/coordenacao/recital/'][href*='item-experiences=qa-c01-ind1']").count() >= 1, f"{w}: Recital sem decisão duplicada, encaminhado à C-12")
            ok("INDICACAO DA JORNADA DE CANTO" not in t, f"{w}: homônimo não mistura indicações")
            await x.close()
        ok(sorted(seen[1280]) == sorted(seen[390]), "desktop e mobile com os mesmos resultados")

        # ================= fluxos (1280) =================
        x, pg = await ctx(1280)
        await go(pg, "/coordenacao/experiencias/"); s0 = await st(pg); offers0 = json.dumps(s0["coordination"]["offers"])
        # C-13: vagas reais
        await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-bruno")
        ok("0 vagas disponíveis de 2" in await pg.locator(".lx-viability").inner_text(), "Vagas pela oferta da C-13 (capacidade − confirmados), sem inventar")
        await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-ana")
        t = await pg.locator("main").inner_text()
        ok("Realização registrada" in t and "participação: Presente" in t and "Encontro de Setembro" in t, "Realização vem da presença registrada na C-13")
        # P-07 → C-09: nova indicação (Bento, Sessão Musical)
        await go(pg, "/professor/experiencias/?j=bento-im")
        await pg.get_by_role("button", name="Indicar Bento para o Recital").click(); await pg.wait_for_timeout(300)
        f = pg.locator("#exp-form")
        await f.get_by_label("Qual experiência faz sentido agora?").select_option("Sessão Musical"); await pg.wait_for_timeout(150)
        await f.get_by_label("Por que esta experiência faz sentido agora?").fill("Experimentar tocar para outras pessoas.")
        await f.get_by_label("Quais evidências sustentam a indicação?").fill("Toca a canção inteira com apoio.")
        await f.get_by_label("Cuidados e apoios necessários").fill("Proposta curta e acolhedora.")
        await f.get_by_role("button", name="Conferir e enviar à Coordenação").click(); await confirm(pg)
        s = await st(pg); new = [i for i in s["indications"] if i["person"] == "bento-im"]
        ok(len(new) == 1 and new[0]["state"] == "Em análise" and new[0]["participation"] == "Não confirmada", "P-07 cria a indicação (não aprovada, não confirmada)")
        nid = new[0]["id"]; orig = {k: new[0][k] for k in ("author", "date", "at", "contribution", "evidence", "care", "type")}
        await go(pg, "/coordenacao/experiencias/?item-experiences=" + nid)
        ok("Indicada" in await pg.locator(".lx-head").inner_text() and "Proposta curta e acolhedora" in await pg.locator("main").inner_text(), "C-09 recebe a indicação como Indicada, com os cuidados")
        f = pg.locator(".lx-decision form")
        # aprovação
        al = await decide(pg, f, selects={"Decisão pedagógica": "Favorável"}, texts={"Orientação / justificativa": "Adequada ao momento da Jornada."})
        s = await st(pg); r = ind(s, nid)
        ok(r["state"] == "Favorável" and r["participation"] == "Não confirmada" and r["history"][0]["transition"]["author"] == "Coordenação", "Aprovação registrada com autoria; não confirma participação")
        ok("Aprovada" in await pg.locator(".lx-head").inner_text(), "C-09 mostra Aprovada (indicação ≠ aprovação ≠ confirmação)")
        # aguardando vaga exige motivo e aprovação
        f = pg.locator(".lx-decision form")
        al = await decide(pg, f, selects={"Disponibilidade de vaga ou agenda": "Aguardando vaga"}, texts={"Motivo da espera · quando aguardando vaga": ""})
        ok("motivo da espera" in al.lower() and ind(await st(pg), nid).get("availability", "") == "", "Aguardando vaga exige motivo")
        f = pg.locator(".lx-decision form")
        al = await decide(pg, f, selects={"Disponibilidade de vaga ou agenda": "Aguardando vaga"}, texts={"Motivo da espera · quando aguardando vaga": "Sessão de Repertório ainda não vinculada"})
        r = ind(await st(pg), nid)
        ok(r["availability"] == "Aguardando vaga" and r["state"] == "Favorável" and r["participation"] == "Não confirmada" and "Disponibilidade: Não registrada → Aguardando vaga" in r["history"][0]["transition"]["changes"], "Aguardando vaga preserva a aprovação e registra a mudança, sem confirmar")
        ok(r.get("offerId", "") == "", "Aguardar vaga não vincula oferta nem cria vaga")
        # confirmação exige condições, família e oferta aberta com vaga
        f = pg.locator(".lx-decision form")
        al = await decide(pg, f, selects={"Disponibilidade de vaga ou agenda": "Não registrada", "Situação da participação": "Confirmada"}, texts={"Orientação / justificativa": "Confirmar"})
        ok("Confirmação requer" in al and ind(await st(pg), nid)["participation"] == "Não confirmada", "Confirmação exige condições conferidas e resposta da família")
        f = pg.locator(".lx-decision form")
        al = await decide(pg, f, selects={"Oferta vinculada": "Sessão de Repertório · 2026-10-10", "Condições institucionais conferidas?": "Sim", "Resposta da família / aluno": "Confirmou interesse", "Situação da participação": "Confirmada"}, texts={"Orientação / justificativa": "Vaga confirmada na Sessão de Repertório."})
        r = ind(await st(pg), nid)
        ok(r["participation"] == "Confirmada" and r["offerId"] == "qa-off-sessao" and r.get("availability", "") == "", "Confirmação na oferta da C-13 encerra a espera")
        t = await pg.locator("main").inner_text()
        ok("Confirmada" in await pg.locator(".lx-head").inner_text() and "Realização registrada" not in t and "3 vagas disponíveis de 4" in t, "Confirmação não é realização; vaga ocupada na oferta")
        # cancelamento exige motivo
        f = pg.locator(".lx-decision form")
        al = await decide(pg, f, selects={"Situação da participação": "Cancelada"}, texts={"Orientação / justificativa": ""})
        ok(ind(await st(pg), nid)["participation"] == "Confirmada", "Cancelamento sem motivo é recusado")
        if await pg.locator("dialog[open]").count(): await pg.keyboard.press("Escape")
        f = pg.locator(".lx-decision form")
        al = await decide(pg, f, selects={"Situação da participação": "Cancelada"}, texts={"Orientação / justificativa": "Família pediu para remarcar."})
        r = ind(await st(pg), nid)
        ok(r["participation"] == "Cancelada" and r["response"] == "Família pediu para remarcar." and len(r["history"]) == 4, "Cancelamento com motivo e histórico preservado")
        ok(all(r[k] == orig[k] for k in orig), "A indicação original mantém autoria, data e conteúdo")
        hist = await pg.locator(".lk-versions").inner_text()
        ok(hist.count("Decisão da Coordenação") == 4 and "Indicação enviada pelo professor" in hist and "Prof(a) Marina Alves" in hist, "Histórico com cada decisão e a indicação original")
        # não indicada neste momento → retorno ao professor e nova indicação permitida
        await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-leo")
        f = pg.locator(".lx-decision form")
        await decide(pg, f, selects={"Decisão pedagógica": "Não indicada neste momento"}, texts={"Orientação / justificativa": "Retomar após a próxima revisão do Momento Atual."})
        r = ind(await st(pg), "qa-c09-leo")
        ok(r["state"] == "Continuar em preparação" and r["response"].startswith("Retomar") and len(r["history"]) == 2, "Não indicada neste momento grava o valor existente, com motivo e histórico")
        ok("Não indicada neste momento" in await pg.locator(".lx-head").inner_text(), "C-09 mostra Não indicada neste momento")
        await go(pg, "/professor/experiencias/?j=leo-t")
        t = await pg.locator("main").text_content()
        ok("Retomar após a próxima revisão do Momento Atual" in t, "A decisão retorna ao professor na P-07")
        ok(not re.search(r"reprova", t, re.I), "Sem linguagem de reprovação")
        await go(pg, "/professor/experiencias/?j=davi-v")
        ok("Retomar a indicação quando a peça estiver mais segura" in await pg.locator("main").text_content(), "P-07 mostra a devolutiva da Coordenação")
        # nova indicação depois de "não indicada"
        await go(pg, "/professor/experiencias/?j=leo-t")
        await pg.get_by_role("button", name=re.compile("Indicar Léo para o Recital")).click(); await pg.wait_for_timeout(300)
        f = pg.locator("#exp-form")
        await f.get_by_label("Qual experiência faz sentido agora?").select_option("Quero avaliar com a Coordenação"); await pg.wait_for_timeout(150)
        await f.get_by_label("Por que esta experiência faz sentido agora?").fill("Novo contexto após a revisão.")
        await f.get_by_label("Quais evidências sustentam a indicação?").fill("Maior autonomia nas aulas.")
        await f.get_by_role("button", name="Conferir e enviar à Coordenação").click(); await confirm(pg)
        s = await st(pg); leos = [i for i in s["indications"] if i["person"] == "leo-t"]
        ok(len(leos) == 2 and ind(s, "qa-c09-leo")["state"] == "Continuar em preparação", "Não indicada não impede nova indicação; a anterior é preservada")
        # realização pela C-13 entra no histórico
        # AUD-05 (Correção 3): a oferta de 03/10/2026 é futura na data de referência (14/09/2026): sem presença.
        await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas&item-participants:qa-off-cordas:coord=qa-c09-bruno")
        ok(await pg.locator('.le-person[data-indication="qa-c09-bruno"] .le-attendance').count() == 0, "AUD-05 C-13 sem registro de presença antes da data da oferta")
        # A oferta passa a 12/09/2026 nesta sessão de teste (já ocorrida): presença liberada.
        s = await st(pg)
        for o in s["coordination"]["offers"]:
            if o["id"] == "qa-off-cordas": o["date"] = "2026-09-12"
        await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(s))
        await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas&item-participants:qa-off-cordas:coord=qa-c09-bruno")
        # C-13 (Etapa 10): presença por participante, no próprio cartão.
        row = pg.locator('.le-person[data-indication="qa-c09-bruno"]')
        if await row.locator(".le-attendance summary").count(): await row.locator(".le-attendance summary").click(); await pg.wait_for_timeout(200)
        fa = row.locator("form:has(label.field:has(> span:text-is('Presença')))")
        ok(await fa.count() == 1, "C-13 registra a presença (gestão operacional na C-13)")
        if await fa.count():
            await sel(fa, "Presença").select_option("Presente")
            await fa.get_by_label("Observação da participação").fill("Participou com segurança.")
            await fa.get_by_role("button").last.click(); await pg.wait_for_timeout(300); await confirm(pg)
        await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-bruno")
        ok("Realizada" in await pg.locator(".lx-head").inner_text() and "Participou com segurança" in await pg.locator("main").inner_text(), "Realização registrada aparece na C-09")
        await go(pg, "/coordenacao/jornada/?j=bruno-v")
        ok("Encontro Musical" in await pg.locator("main").inner_text(), "A experiência integra o histórico da Jornada")
        s = await st(pg)
        # Desfaz a mudança de data feita só para o teste (a C-09 não altera ofertas).
        for o in s["coordination"]["offers"]:
            if o["id"] == "qa-off-cordas": o["date"] = "2026-10-03"
        await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(s))
        ok(json.dumps(s["coordination"]["offers"]) == offers0, "Nenhuma oferta criada ou alterada pela C-09")
        # C-12: o Recital segue na estrutura própria
        await go(pg, "/coordenacao/recital/?item-experiences=qa-c01-ind1")
        lg = " ".join(await pg.locator("legend").all_text_contents())
        ok("Camada 2" in lg and "Decisão da Coordenação" in lg, "C-12 mantém a decisão em camadas do Recital (sem duplicação na C-09)")
        # Direção
        await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-clara&acting=direcao")
        f = pg.locator(".lx-decision form")
        await decide(pg, f, selects={"Decisão pedagógica": "Em análise"}, texts={"Orientação / justificativa": "Direção acompanha a análise."})
        r = ind(await st(pg), "qa-c09-clara")
        ok("Direção" in r["history"][0]["transition"]["author"], "Direção decide com autoria identificada")
        await go(pg, "/coordenacao/experiencias/")
        ok(not any(str(i).startswith("demo-") for i in await pg.locator(".lx-queue-row").evaluate_all("e=>e.map(x=>x.dataset.journey)")), "Registros de teste fora da fila")
        await x.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
