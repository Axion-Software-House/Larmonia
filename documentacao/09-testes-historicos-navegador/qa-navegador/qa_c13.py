"""QA de navegador · Etapa 10 (C-13 Encontros e Sessões Musicais).
Usa a semente qa-state-c13.json (mk_c13_seed.py). Confere distinção entre
Encontros e Sessões, ofertas, objetivo, público e critérios, condição de
acesso, vagas, participantes (confirmados, aguardando, cancelados),
indicações sem oferta, homônimos, composição sem nível de grupo, presença,
realização, cancelamento, histórico próprio, P-07, C-09, separação da C-12,
1280/390 px e os 10 testes explícitos (E1 a E10).
Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c13.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
ENC = ["qa-off-cordas", "qa-off-setembro", "qa-c13-cordas-b", "qa-c13-percussao"]
SES = ["qa-off-sessao", "qa-c13-improviso"]
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def ind(s, id): return [i for i in s["indications"] if i["id"] == id][0]
def offer(s, id): return [o for o in s["coordination"]["offers"] if o["id"] == id][0]
async def rows(pg): return await pg.locator(".le-offer").evaluate_all("e=>e.map(x=>x.dataset.offer)")
async def pill(pg, label, value):
    await pg.locator(f'label.lq-pill select[aria-label="{label}"]').select_option(value); await pg.wait_for_timeout(300)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(select, textarea, input)').first
async def submit(pg, f, **v):
    for label, val in v.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
    await f.get_by_role("button", name=re.compile("Conferir")).last.click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count():
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
    if await pg.locator("dialog[open]").count():
        alert += " " + await pg.locator("dialog[open]").inner_text(); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
    return alert
async def detail(pg, id):
    await go(pg, "/coordenacao/encontros/?item-offers-coord=" + id)
    return await pg.locator(".le-main").text_content()
async def noscroll(pg, w): return await pg.evaluate("document.documentElement.scrollWidth") == w

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        async def ctx(w):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script(INIT); pg = await x.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return x, pg
        for w in (1280, 390):
            x, pg = await ctx(w)
            await go(pg, "/coordenacao/encontros/")
            t = await pg.locator("main").text_content()
            ok(await pg.locator("h1#page-title").inner_text() == "Encontros e Sessões", f"{w}: título da C-13")
            ok(await noscroll(pg, w), f"{w}: sem rolagem horizontal")
            ok("Não são turmas fixas, matrículas adicionais nem Jornadas coletivas" in t, f"{w}: princípio (não é turma, matrícula ou Jornada coletiva)")
            ke = await pg.locator('[data-kind-card="Encontro Musical"]').text_content()
            ks = await pg.locator('[data-kind-card="Sessão Musical"]').text_content()
            ok("Experiência coletiva da Jornada Musical" in ke and "Incluído, pagamento ou exceção" in ke and "Segundo encontro semanal em grupo" not in ke, f"{w}: Encontros com finalidade e condição próprias")
            ok("Segundo encontro semanal em grupo, com objetivo específico" in ks and "Regra própria e configurável" in ks and "Incluído, pagamento ou exceção" not in ks, f"{w}: Sessões com finalidade e regra próprias")
            ok("Pagamento em status simplificado" in ks and "Inscrição pela família" in ks and "Pagamento em status simplificado" not in ke, f"{w}: fase posterior declarada como indisponível, por experiência")
            ok(sorted(await rows(pg)) == sorted(ENC + SES), f"{w}: ofertas existentes de Encontros e Sessões")
            tabs = await pg.locator(".le-filters .lk-tabs button").evaluate_all("e=>e.map(x=>x.textContent)")
            ok(tabs == ["Todos6", "Encontros Musicais4", "Sessões Musicais2"], f"{w}: abas por tipo com contagem {tabs}")
            await pg.locator(".le-filters .lk-tabs button", has_text="Sessões Musicais").click(); await pg.wait_for_timeout(300)
            ok(sorted(await rows(pg)) == sorted(SES) and set(await pg.locator(".le-indication").evaluate_all("e=>e.map(x=>x.dataset.kind)")) <= {"Sessão Musical"}, f"{w}: E1 Sessões com cadastro próprio (ofertas e indicações)")
            await pg.locator(".le-filters .lk-tabs button", has_text="Encontros Musicais").click(); await pg.wait_for_timeout(300)
            ok(sorted(await rows(pg)) == sorted(ENC) and set(await pg.locator(".le-indication").evaluate_all("e=>e.map(x=>x.dataset.kind)")) <= {"Encontro Musical"}, f"{w}: E1 Encontros com cadastro próprio (ofertas e indicações)")
            await pg.locator(".le-filters .lk-tabs button", has_text="Todos").click(); await pg.wait_for_timeout(300)
            await pill(pg, "Situação", "Cancelada")
            ok(await rows(pg) == ["qa-c13-improviso"], f"{w}: filtro de situação")
            await pill(pg, "Situação", "Todas")
            await pg.locator('input[type=search]').fill("percuss"); await pg.wait_for_timeout(300)
            ok(await rows(pg) == ["qa-c13-percussao"], f"{w}: busca")
            await pg.locator('input[type=search]').fill(""); await pg.wait_for_timeout(200)
            ok(not re.search(r"Recital", await pg.locator(".le-pending").text_content()), f"{w}: C-12 separada (sem Recital nas indicações)")
            ok(await pg.get_by_text("Decisão pedagógica", exact=True).count() == 0, f"{w}: C-13 sem formulário de decisão (fonte única na C-09)")
            # homônimos: Helena · Violino (Encontro) e Helena · Canto (Sessão)
            hc = pg.locator('.le-indication[data-journey="helena-c"]')
            ok(await hc.count() == 1 and await hc.get_attribute("data-kind") == "Sessão Musical" and await pg.locator('.le-indication[data-journey="helena-v"]').count() == 0, f"{w}: homônimo da Jornada de Canto só como indicação de Sessão")
            ok("Canto · Formação Musical" in await hc.text_content() and "INDICACAO DA JORNADA DE CANTO" in await hc.text_content(), f"{w}: indicação preserva Jornada, objetivo e autoria")
            # E4 sem oferta, sem vaga
            ok(not re.search(r"vagas? disponíve", await pg.locator(".le-pending").text_content()), f"{w}: E4 indicação sem oferta não mostra vaga")
            # detalhe Encontro de Cordas B
            tb = await detail(pg, "qa-c13-cordas-b")
            ok(await noscroll(pg, w), f"{w}: detalhe sem rolagem horizontal")
            ok("Escuta compartilhada e afinação coletiva." in tb and "violino ou viola" in tb, f"{w}: objetivo e público registrados")
            ok(await pg.locator(".le-access").text_content() == "Incluído" and "não inscreve, não matricula e não confirma" in tb, f"{w}: condição de acesso registrada, sem efeito de matrícula")
            ok("Capacidade: 3 vagas" in tb and "1 confirmado" in tb and "1 vinculado aguardando confirmação" in tb and "2 vagas disponíveis" in tb, f"{w}: capacidade, confirmados, aguardando e vagas reais")
            pv = pg.locator('.le-person[data-journey="helena-v"]'); pa = pg.locator('.le-person[data-journey="ana-v"]')
            ok(await pv.count() == 1 and "Confirmada" in await pv.text_content() and "Violino · Formação Musical" in await pv.text_content(), f"{w}: participante confirmado ligado à própria Jornada")
            ok(await pa.count() == 1 and "Aguardando confirmação" in await pa.text_content(), f"{w}: E3 favorável com condições conferidas segue aguardando confirmação")
            ok(await pg.locator('.le-person[data-journey="helena-c"]').count() == 0, f"{w}: homônimo de outra Jornada fora do Encontro")
            comp = await pg.locator('[data-section="composicao"]').text_content()
            ok("Violino (1)" in comp and "não recebe nível musical próprio" in comp and not re.search(r"Nível [1-5]", comp), f"{w}: E7 composição sem nível musical global")
            ok("Registro de presença disponível após a data" in tb and await pg.locator(".le-attendance").count() == 0, f"{w}: E8 presença só depois da data, sem registro automático")
            # Percussão: objetivo ausente, exceção
            tp = await detail(pg, "qa-c13-percussao")
            ok("Objetivo não registrado na oferta." in tp and await pg.locator(".le-access").text_content() == "Exceção" and "0 confirmados" in tp, f"{w}: objetivo ausente declarado, exceção registrada, sem participantes inventados")
            # Cordas (registro anterior): condição em texto livre
            tl = await detail(pg, "qa-off-cordas")
            ok("Condição não classificada" in tl and "Repertório do nível 1 consolidado" in tl and "nada é presumido" in tl, f"{w}: condição antiga preservada, sem presumir incluído ou pagamento")
            # histórico próprio
            te = await detail(pg, "qa-off-setembro")
            ok("HISTORICO ENCONTRO QA: encontro realizado" in te and "HISTORICO SESSAO QA" not in te, f"{w}: E10 histórico do Encontro sem registros de Sessão")
            ts = await detail(pg, "qa-c13-improviso")
            ok("HISTORICO SESSAO QA: cancelada por falta de quórum" in ts and "HISTORICO ENCONTRO QA" not in ts and "Regra de acesso da sessão" in ts and "REGRA SESSAO QA" in ts, f"{w}: E10 histórico e regra próprios da Sessão")
            ok("Cancelada" in await pg.locator('.le-person[data-journey="lia-t"]').text_content(), f"{w}: participação cancelada preservada na Sessão cancelada")
            if w == 390:
                await detail(pg, "qa-c13-percussao")
                sw = await pg.evaluate("(()=>{const b=document.getElementById('le-queue-body');return [b.scrollWidth>b.clientWidth,b.scrollLeft>0]})()")
                ok(sw == [True, True] and await noscroll(pg, w), "390: ofertas em faixa horizontal, oferta aberta visível")
                ok(await pg.locator(".le-fold.is-collapsed").count() == 2 and await pg.locator(".le-kind-card.is-collapsed").count() == 2, "390: composição, histórico e regras recolhidos")
            await x.close()

        # ---------------- fluxos (1280)
        x, pg = await ctx(1280)
        s0 = json.loads(SEED)
        # E2 indicação na P-07 não gera inscrição
        await go(pg, "/professor/experiencias/?j=leo-t")
        card = pg.locator("article", has_text="Encontro de Cordas B QA").filter(has=pg.get_by_role("button", name=re.compile("Indicar")))
        await card.get_by_role("button", name=re.compile("Indicar")).first.click(); await pg.wait_for_timeout(300)
        f = pg.locator("#exp-form")
        await field(f, "Por que esta experiência faz sentido agora?").fill("Tocar com outros instrumentistas.")
        await field(f, "Quais evidências sustentam a indicação?").fill("Leitura de partitura estável.")
        await f.get_by_role("button", name=re.compile("Conferir")).click(); await pg.wait_for_timeout(300)
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
        s = await st(pg); nl = [i for i in s["indications"] if i["person"] == "leo-t" and i["type"] == "Encontro Musical"]
        ok(len(nl) == 1 and not nl[0].get("offerId") and nl[0]["participation"] == "Não confirmada" and nl[0]["state"] == "Em análise", "E2 indicação da P-07 sem inscrição, vínculo ou confirmação")
        await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-c13-cordas-b")
        ok("1 confirmado" in await pg.locator(".le-main").text_content() and await pg.locator('.le-person[data-journey="leo-t"]').count() == 0, "E2 a oferta não ganha participante pela indicação")
        row = pg.locator(f'.le-indication[data-indication="{nl[0]["id"]}"]')
        ok(await row.count() == 1 and "Oferta sugerida pelo professor: Encontro de Cordas B QA" in await row.text_content(), "E2 indicação preservada sem oferta, com a sugestão do professor")
        # E5 condição de acesso não cria matrícula; sem condição, recusa
        await go(pg, "/coordenacao/encontros/")
        await pg.get_by_role("button", name="Nova oferta").click(); await pg.wait_for_timeout(400)
        f = pg.locator("#le-new form")
        n0 = len(s["indications"])
        vals = {"Nome da oferta": "ENCONTRO NOVO QA", "Objetivo": "Pulso coletivo.", "Público e critérios": "Base Musical; 8 a 11 anos.",
                "Condição de acesso": "Pagamento à parte, valor definido fora do Portal.", "Data": "2026-12-05", "Horário": "10:00", "Vagas": "5", "Grupo / turma": "Pulso A"}
        a = await submit(pg, f, **vals)
        ok("condição de acesso do Encontro" in a and not [o for o in (await st(pg))["coordination"]["offers"] if o["title"] == "ENCONTRO NOVO QA"], "E5 Encontro sem condição de acesso registrada é recusado (nada é presumido)")
        a = await submit(pg, f, **{"Condição de acesso do Encontro": "Pagamento"})
        s = await st(pg); no = [o for o in s["coordination"]["offers"] if o["title"] == "ENCONTRO NOVO QA"]
        ok(not a and len(no) == 1 and no[0]["access"] == "Pagamento" and no[0]["state"] == "Aberta" and no[0]["author"] and len(s["indications"]) == n0, "E5 oferta com condição Pagamento, sem inscrição ou matrícula criada")
        ok(not any(i.get("offerId") == no[0]["id"] for i in s["indications"]), "E5 oferta nova sem participantes")
        # Sessão: regra própria em texto
        await go(pg, "/coordenacao/encontros/")
        await pg.get_by_role("button", name="Nova oferta").click(); await pg.wait_for_timeout(400)
        f = pg.locator("#le-new form")
        await field(f, "Tipo de oferta").select_option("Sessão Musical"); await pg.wait_for_timeout(200)
        ok(await field(f, "Condição de acesso do Encontro").count() == 0, "Sessão não herda a classificação de acesso dos Encontros")
        a = await submit(pg, f, **{**vals, "Nome da oferta": "SESSAO NOVA QA", "Condição de acesso": "Adesão semanal confirmada pela família."})
        so = [o for o in (await st(pg))["coordination"]["offers"] if o["title"] == "SESSAO NOVA QA"]
        ok(not a and len(so) == 1 and so[0]["type"] == "Sessão Musical" and so[0]["access"] == "" and so[0]["conditions"].startswith("Adesão"), "Sessão registrada com regra própria")
        # AUD-05 (Correção 3): a oferta de 03/10/2026 é futura na data de referência do Portal (14/09/2026):
        # sem registro de presença nem realização antecipada.
        t0 = await detail(pg, "qa-off-cordas")
        ok("Registro de presença disponível após a data" in t0 and await pg.locator(".le-attendance").count() == 0, "AUD-05 oferta futura sem registro de presença")
        mg = pg.locator("#le-manage"); await mg.locator("summary").click(); await pg.wait_for_timeout(200)
        a = await submit(pg, mg.locator("form"), **{"Situação da oferta": "Realizada", "Síntese / motivo": "QA antecipada"})
        ok("Confira a data" in a and offer(await st(pg), "qa-off-cordas")["state"] == "Aberta", "AUD-05 oferta futura sem realização antecipada")
        # A oferta passa a 12/09/2026 nesta sessão de teste (já ocorrida) para os fluxos E8 e E9.
        s_ = await st(pg)
        for o_ in s_["coordination"]["offers"]:
            if o_["id"] == "qa-off-cordas": o_["date"] = "2026-09-12"
        await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(s_))
        for k_ in [k for k in await pg.evaluate("Object.keys(sessionStorage)") if "offer-manage" in k or "qa-off-cordas" in k]:
            await pg.evaluate("k=>sessionStorage.removeItem(k)", k_)
        # E8 presença não automática; E9 realização ≠ confirmação
        await detail(pg, "qa-off-cordas")
        ok(await pg.locator('[data-section="presenca"] .le-num').all_inner_texts() == ["0", "0", "2"], "E8 confirmados sem presença registrada")
        mg = pg.locator("#le-manage"); await mg.locator("summary").click(); await pg.wait_for_timeout(200)
        a = await submit(pg, mg.locator("form"), **{"Situação da oferta": "Realizada", "Síntese / motivo": "QA tentativa"})
        ok("registre a presença de todos" in a and offer(await st(pg), "qa-off-cordas")["state"] == "Aberta", "E9 confirmação não basta para realizar: exige presença de todos")
        await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas")
        pb = pg.locator('.le-person[data-journey="bruno-v"]')
        await pb.locator(".le-attendance summary").click(); await pg.wait_for_timeout(200)
        a = await submit(pg, pb.locator("form"), **{"Presença": "Presente", "Observação da participação": "PRESENCA QA: tocou a segunda voz."})
        s = await st(pg)
        ok(not a and ind(s, "qa-c09-bruno")["attendance"] == "Presente" and not ind(s, "qa-c09-davi-cordas").get("attendance") and offer(s, "qa-off-cordas")["state"] == "Aberta", "E8 presença registrada só para quem teve a ação; oferta segue não realizada")
        await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas")
        pd = pg.locator('.le-person[data-journey="davi-v"]')
        await pd.locator(".le-attendance summary").click(); await pg.wait_for_timeout(200)
        await submit(pg, pd.locator("form"), **{"Presença": "Ausente", "Observação da participação": "AUSENCIA QA: família avisou."})
        s = await st(pg)
        ok(ind(s, "qa-c09-davi-cordas")["participation"] == "Confirmada" and ind(s, "qa-c09-davi-cordas")["attendance"] == "Ausente", "ausência não cancela a participação")
        await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas")
        mg = pg.locator("#le-manage"); await mg.locator("summary").click(); await pg.wait_for_timeout(200)
        a = await submit(pg, mg.locator("form"), **{"Situação da oferta": "Realizada", "Síntese / motivo": "REALIZACAO QA: encontro concluído."})
        s = await st(pg); oc = offer(s, "qa-off-cordas")
        ok(not a and oc["state"] == "Realizada" and oc["history"][-1]["note"].startswith("REALIZACAO QA") and oc["history"][-1]["author"], "E9 realização registrada pela Coordenação, com autoria, depois da presença")
        ok(offer(s, "qa-off-setembro")["history"] == offer(s0, "qa-off-setembro")["history"] and offer(s, "qa-c13-improviso")["history"] == offer(s0, "qa-c13-improviso")["history"], "E10 histórico das outras ofertas inalterado")
        t = await detail(pg, "qa-off-cordas")
        ok("REALIZACAO QA" in t and "Presença: Presente" in t and "PRESENCA QA" in t, "histórico e presença visíveis na oferta")
        # E6 Jornada individual
        await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c09-bruno")
        tc = await pg.locator("main").text_content()
        ok("Realizada" in tc and "PRESENCA QA" in tc, "C-09 lê a realização registrada na C-13, sem segunda confirmação")
        await go(pg, "/coordenacao/jornada/?j=bruno-v")
        ok("Encontro Musical" in await pg.locator("main").text_content(), "E6 a experiência integra a Jornada individual")
        # cancelamento de oferta
        await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-c13-percussao")
        mg = pg.locator("#le-manage"); await mg.locator("summary").click(); await pg.wait_for_timeout(200)
        a = await submit(pg, mg.locator("form"), **{"Situação da oferta": "Cancelada", "Síntese / motivo": "CANCELAMENTO QA"})
        s = await st(pg)
        ok(not a and offer(s, "qa-c13-percussao")["state"] == "Cancelada" and ind(s, "qa-c13-helena-v")["participation"] == "Confirmada", "cancelamento da oferta não atinge participantes de outra oferta")
        # C-09 → C-13 → C-09
        await go(pg, "/coordenacao/experiencias/?item-experiences=qa-c13-helena-v")
        await pg.locator("a[href*='/coordenacao/encontros/'][href*='item-experiences=qa-c13-helena-v']").first.click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
        ok("Encontro de Cordas B QA" in await pg.locator(".le-title").inner_text() and "Aberta a partir da indicação de Helena Duarte" in await pg.locator(".le-from").inner_text(), "C-09 → C-13 abre a oferta vinculada com o contexto da indicação")
        await pg.locator(".le-from a").click(); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
        ok("item-experiences=qa-c13-helena-v" in pg.url and "/coordenacao/experiencias/" in pg.url, "C-13 → C-09 volta à mesma indicação")
        await go(pg, "/coordenacao/encontros/?item-experiences=qa-c09-caio")
        ok(await pg.locator('.le-indication.is-selected[data-indication="qa-c09-caio"]').count() == 1, "indicação sem oferta encaminhada pela C-09 fica destacada")
        # P-07
        await go(pg, "/professor/experiencias/?j=helena-v")
        ok("Encontro Musical" in await pg.locator("main").text_content(), "P-07 mostra a indicação do professor")
        ok(not errs, "sem erros de página " + str(errs[:2]))
        await x.close(); await b.close()
        print(sum(R), "/", len(R))
        if not all(R): sys.exit(1)
asyncio.run(main())
