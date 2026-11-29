"""Etapa B2 · B2.2 · Encaminhamento institucional Direção → Coordenação, nas telas.

D-02 (criação e acompanhamento), C-01 (item de atenção), C-02 (marca), C-03 (cartão "Encaminhamento da Direção"),
D-01 (contagem), D-04 (eventos), telas P (nada do encaminhamento). Casos 1 a 18 da autorização e complementares.
Uso: python3 qa_b2_2.py [url]  (padrão http://localhost:4180/nova). Semente: ../qa-state-c14.json (não é regravada)."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = json.load(open(os.path.join(HERE, "..", "qa-state-c14.json")))
FUND = "FUNDAMENTACAO RESTRITA B22"
PROV = "Organizar com o titular a revisão da retomada rítmica."
PROV2 = "Providência revista: registrar o resultado com a família."
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def ctx_for(b, w, seed):
    ctx = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844})
    if seed is not None:
        await ctx.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(seed)))
    return ctx
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or "{}")
def fws(s, sid=None): return [f for f in s.get("forwardings", []) if sid is None or f["supportId"] == sid]
STATUS = {"envio": "Enviado", "atualizacao": "Enviado", "reenvio": "Enviado", "recebimento": "Recebido", "providencia": "Em andamento", "conclusao": "Concluído", "devolucao": "Devolvido à Direção"}
def status(f):
    for e in reversed(f["events"]):
        if e["type"] in STATUS: return STATUS[e["type"]]
async def confirm(pg): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
async def main_text(pg): return await pg.locator("main").inner_text()

async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    await f.locator(f".op-purpose input[value='{valor}']").check()
async def d02(pg, sid, prov, fund=FUND, due="2026-10-15", resp="Coordenação Pedagógica", orient=None):
    await go(pg, "/direcao/d-02/"); await pg.get_by_role("button", name=re.compile("Todos os pedidos")).click(); await pg.wait_for_timeout(200)
    await pg.locator(f'.dg-row[data-support="{sid}"]').click(); await pg.wait_for_timeout(300)
    f = pg.locator(".dg-decision form")
    vals = {"Decisão e fundamentação": fund, "Responsável pela continuidade": resp, "Prazo · próxima revisão": due,
            "Providência solicitada à Coordenação": prov}
    if orient: vals.update({"Compartilhamento com o professor": "Orientação específica ao professor", "Orientação compartilhável com o professor": orient})
    for label, val in vals.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
    if orient: await finalidade(f, "info")
    await f.get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300); await confirm(pg)
def card(pg): return pg.locator("section.lf-card:visible")
async def c03(pg, sid, person, acting=False):
    await go(pg, f"/coordenacao/pedido/?j={person}&s={sid}" + ("&acting=direcao" if acting else ""))
async def register(pg, action, text):
    c = card(pg); await field(c, "Registro").select_option(action)
    label = {"Registrar providência": "Providência registrada", "Concluir": "Registro de conclusão", "Devolver à Direção": "Motivo da devolução"}[action]
    await field(c, label).fill(text); await c.get_by_role("button", name="Conferir registro").click(); await pg.wait_for_timeout(300); await confirm(pg)
async def visible_h2(pg):
    return await pg.evaluate("""()=>[...document.querySelectorAll('.ls-main h2, .ls-decision h2')].filter(h=>h.offsetParent!==null).map(h=>h.textContent.trim())""")

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        # ---- 1 decisão sem providência
        teachers_before = json.dumps(SEED.get("coordination", {}).get("teachers"))
        await go(pg, "/coordenacao/pedidos/"); new_before = await pg.locator(".lq-chip--new").count()
        await d02(pg, "stitch-s3", "")
        s = await st(pg)
        ok("decision:stitch-s3" in s.get("institutional", {}) and not fws(s), "1 decisão sem providência: decisão registrada, nenhum encaminhamento")
        # ---- 2, 3 decisão com providência
        await d02(pg, "stitch-s1", PROV)
        s = await st(pg); f = fws(s, "stitch-s1")
        ok(len(f) == 1 and status(f[0]) == "Enviado", "2, 3 decisão com providência: encaminhamento criado, situação inicial Enviado")
        ok(f and f[0]["decisionVersion"] == s["institutional"]["decision:stitch-s1"]["version"] and f[0]["request"] == PROV, "2 vínculo com a versão da decisão e providência gravados")
        ok(f and "status" not in f[0] and "state" not in f[0], "situação não gravada no objeto (calculada pelos eventos)")
        ok(FUND not in json.dumps(s.get("forwardings")), "12 fundamentação não copiada para o encaminhamento")
        d02t = await main_text(pg)
        ok("Encaminhamento à Coordenação · Enviado" in d02t and "Encaminhamento enviado pela Direção" in d02t, "D-02 acompanha: situação e evento de envio")
        # ---- C-01, C-02, D-01
        await go(pg, "/coordenacao/inicio/"); t = await main_text(pg)
        link = pg.get_by_role("link", name=re.compile("Ver encaminhamento"))
        ok("Encaminhamento da Direção" in t and await link.count() == 1, "C-01 item 'Encaminhamento da Direção' com situação e acesso")
        ok("Prazo: 15/10/2026" in t and "Responsável: Coordenação Pedagógica" in t, "C-01 item com prazo e responsável")
        href = await link.first.get_attribute("href")
        ok("s=stitch-s1" in (href or ""), "C-01 acesso leva ao pedido correspondente (C-03)")
        ok(FUND not in t, "12 C-01 sem a fundamentação")
        await go(pg, "/coordenacao/pedidos/")
        mark = pg.locator('.lq-row[data-support="stitch-s1"] .lq-chip--forwarding')
        ok(await mark.count() == 1 and "Enviado" in await mark.inner_text(), "C-02 marca do encaminhamento no cartão do pedido")
        ok(await pg.locator(".lq-chip--new").count() == new_before, "C-02 marcas 'Novo pedido' e 'Novo retorno' preservadas")
        ok(await pg.locator('.lq-row[data-support="stitch-s1"] .lq-state').count() >= 1, "C-02 situação do pedido mantida ao lado da marca")
        await go(pg, "/direcao/d-01/"); t = await main_text(pg)
        ok("1 encaminhamento à Coordenação em acompanhamento" in t, "D-01 contagem derivada dos encaminhamentos")
        ok(re.search(r"\d+ decis(ão|ões) institucion", t) is not None, "D-01 contagem de decisões preservada e separada")
        # ---- 4 visualização sem confirmação
        for _ in range(3): await c03(pg, "stitch-s1", "helena-v")
        s = await st(pg)
        ok(status(fws(s, "stitch-s1")[0]) == "Enviado" and "stitch-s1" in s.get("coordination", {}).get("seen", {}), "4 abrir a C-03 três vezes: continua Enviado (só o marcador de leitura muda)")
        c = card(pg); ct = await c.inner_text()
        ok(await c.count() == 1 and "Abrir esta tela não confirma o recebimento." in ct, "C-03 cartão no estado Enviado com o aviso")
        ok(PROV in ct and "Coordenação Pedagógica" in ct and "15/10/2026" in ct and "versão" in ct, "C-03 cartão: providência, responsável, prazo e referência à decisão")
        ok(FUND not in await main_text(pg), "12 C-03 sem a fundamentação")
        ok(await c.get_by_role("button", name="Confirmar recebimento").count() == 1 and await field(c, "Registro").count() == 0, "C-03 Enviado: só 'Confirmar recebimento' (sem providência, conclusão ou devolução)")
        h = await visible_h2(pg)
        ok(h[:5] == ["Pedido original", "Tentativas e mediações já realizadas pelo docente", "Contexto da Jornada Musical", "Encaminhamento da Direção", "Histórico da situação"], f"VIS-02 computador: cartão entre o contexto e o histórico {h[:5]}")
        # ---- 13 Direção atuando na C-03
        await c03(pg, "stitch-s1", "helena-v", True); c = card(pg); ct = await c.inner_text()
        ok(await c.get_by_role("button", name="Confirmar recebimento").count() == 0 and "A Direção acompanha este encaminhamento" in ct, "13 Direção atuando na C-03: não confirma o próprio encaminhamento")
        # ---- 5 confirmação explícita
        await c03(pg, "stitch-s1", "helena-v")
        await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        s = await st(pg); f = fws(s, "stitch-s1")[0]; e = f["events"][-1]
        ok(status(f) == "Recebido" and e["type"] == "recebimento" and e["author"] == "Coordenação" and e["origin"] == "coordenacao", "5 confirmação explícita: Recebido, com autor e origem")
        ct = await card(pg).inner_text()
        ok("Recebimento confirmado por Coordenação" in ct and "Recebido" in ct, "C-03 Recebido: quem confirmou e quando")
        ok(await field(card(pg), "Registro").count() == 1, "C-03 Recebido: providência, conclusão e devolução disponíveis")
        # ---- 6 providência
        await register(pg, "Registrar providência", "Reunião marcada com o titular para 18/09.")
        s = await st(pg); ok(status(fws(s, "stitch-s1")[0]) == "Em andamento", "6 providência registrada: Em andamento")
        ok("1 providência registrada" in await card(pg).inner_text(), "C-03 Em andamento: providências apresentadas")
        # ---- 8 devolução com motivo
        c = card(pg); await field(c, "Registro").select_option("Devolver à Direção"); await c.get_by_role("button", name="Conferir registro").click(); await pg.wait_for_timeout(300)
        ok(await pg.locator("dialog[open]").count() == 0, "8 devolução sem motivo não chega à conferência (campo obrigatório)")
        await register(pg, "Devolver à Direção", "Depende de decisão sobre o horário da aula.")
        s = await st(pg); f = fws(s, "stitch-s1")[0]
        ok(status(f) == "Devolvido à Direção" and f["events"][-1]["text"].startswith("Depende"), "8 devolução com motivo: Devolvido à Direção")
        ct = await card(pg).inner_text()
        ok("Motivo: Depende de decisão" in ct and await field(card(pg), "Registro").count() == 0 and await card(pg).get_by_role("button").count() == 0, "C-03 Devolvido: motivo e nenhuma ação da Coordenação")
        ok(await card(pg).get_by_role("button", name=re.compile("Reenviar")).count() == 0, "C-03 Coordenação não reenvia em nome da Direção")
        await go(pg, "/coordenacao/inicio/")
        ok(await pg.get_by_role("link", name=re.compile("Ver encaminhamento")).count() == 0, "C-01 devolvido sai da lista da Coordenação")
        await go(pg, "/direcao/d-01/"); ok("1 devolvido à Direção" in await main_text(pg), "D-01 destaca o devolvido")
        # ---- 9 reenvio pela Direção
        await go(pg, "/direcao/d-02/?s=stitch-s1"); await pg.wait_for_timeout(300)
        t = await main_text(pg)
        ok("Devolvido à Direção" in t and await pg.get_by_role("button", name="Reenviar à Coordenação").count() == 1, "D-02 devolvido: Direção pode reenviar ou encerrar")
        await pg.get_by_label("Orientação do reenvio ou justificativa do encerramento").fill("Horário definido: terças às 15h.")
        await pg.get_by_role("button", name="Reenviar à Coordenação").click(); await pg.wait_for_timeout(300); await confirm(pg)
        s = await st(pg); f = fws(s, "stitch-s1")[0]
        ok(status(f) == "Enviado" and f["events"][-1]["type"] == "reenvio" and f["events"][-1]["origin"] == "direcao", "9 reenvio pela Direção: volta a Enviado")
        await c03(pg, "stitch-s1", "helena-v")
        ok(await card(pg).get_by_role("button", name="Confirmar recebimento").count() == 1, "9 reenvio exige nova confirmação na C-03")
        # ---- 7 conclusão
        await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        await register(pg, "Concluir", "Revisão feita e registrada com o titular.")
        s = await st(pg); f = fws(s, "stitch-s1")[0]
        ok(status(f) == "Concluído", "7 conclusão com registro: Concluído")
        ct = await card(pg).inner_text()
        ok("Concluído por Coordenação" in ct and await card(pg).get_by_role("button").count() == 0 and await field(card(pg), "Registro").count() == 0, "C-03 Concluído: conclusão, autoria e data, sem ações")
        await go(pg, "/coordenacao/inicio/"); ok(await pg.get_by_role("link", name=re.compile("Ver encaminhamento")).count() == 0, "C-01 concluído sai da lista")
        await go(pg, "/coordenacao/pedidos/"); ok(await pg.locator('.lq-row[data-support="stitch-s1"] .lq-chip--forwarding').count() == 0, "C-02 concluído: marca retirada")
        await go(pg, "/direcao/d-01/"); ok("encaminhamento à Coordenação em acompanhamento" not in await main_text(pg), "D-01 concluído deixa de contar")
        # ---- 10 nova versão da decisão; alteração de prazo; simultâneos
        await d02(pg, "stitch-s4", PROV, due="2026-10-20")
        await c03(pg, "stitch-s4", "ana-v"); await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        await d02(pg, "stitch-s4", "", due="2026-10-30")
        s = await st(pg); f = fws(s, "stitch-s4")[0]
        ok(status(f) == "Recebido" and f["events"][-1]["type"] == "ajuste" and f["events"][-1]["due"] == "2026-10-30", "complementar · alteração de prazo: evento de ajuste, situação mantida")
        await d02(pg, "stitch-s4", PROV2, due="2026-10-30")
        s = await st(pg); f = fws(s, "stitch-s4"); v = s["institutional"]["decision:stitch-s4"]["version"]
        ok(len(f) == 1 and status(f[0]) == "Enviado" and f[0]["events"][-1]["type"] == "atualizacao" and f[0]["events"][-1]["decisionVersion"] == v, "10 nova versão com providência alterada: evento de atualização, volta a Enviado, nova versão referenciada")
        ok(f[0]["decisionVersion"] == 1 and len(f[0]["events"]) == 4, "10 histórico e versão original preservados")
        await c03(pg, "stitch-s4", "ana-v"); ct = await card(pg).inner_text()
        ok(PROV2 in ct and await card(pg).get_by_role("button", name="Confirmar recebimento").count() == 1, "10 C-03 mostra a providência nova e exige nova confirmação")
        await d02(pg, "stitch-s7", "Conferir com a professora a postura no instrumento.", due="2026-10-25")
        await go(pg, "/coordenacao/inicio/")
        ok(await pg.get_by_role("link", name=re.compile("Ver encaminhamento")).count() == 2, "complementar · encaminhamentos simultâneos na C-01")
        await go(pg, "/direcao/d-01/"); ok("2 encaminhamentos à Coordenação em acompanhamento" in await main_text(pg), "complementar · D-01 conta os simultâneos")
        # ---- 11 encerramento do pedido com encaminhamento aberto
        await go(pg, "/coordenacao/pedido/?j=lia-t&s=stitch-s7")
        fm = pg.locator(".ls-decision form")
        await fm.locator("input[type=radio][value='Encerrar pedido']").check()
        await fm.locator("textarea").nth(0).fill("Encerrado pela Coordenação.")
        await fm.get_by_label("Responsável pelo próximo passo").fill("Camila Souza")
        await fm.get_by_label("Prioridade da coordenação").select_option("Regular")
        await fm.locator(".ls-submit").click(); await pg.wait_for_timeout(200); await confirm(pg)
        s = await st(pg); sup = next(x for x in s["supports"] if x["id"] == "stitch-s7")
        ok(sup["state"] == "Concluído" and status(fws(s, "stitch-s7")[0]) == "Enviado", "11 pedido encerrado: encaminhamento continua aberto")
        ok(await card(pg).count() == 1, "11 C-03 do pedido encerrado mantém o cartão do encaminhamento aberto")
        # ---- 17 orientação ao professor preservada junto com a providência
        await d02(pg, "stitch-s2", "Combinar retorno com o professor.", orient="ORIENTACAO AO PROFESSOR B22")
        s = await st(pg); sup = next(x for x in s["supports"] if x["id"] == "stitch-s2"); last = sup["log"][-1]
        ok(last["kind"] == "orientation" and last.get("origin") == "direcao" and last["text"] == "ORIENTACAO AO PROFESSOR B22" and len(fws(s, "stitch-s2")) == 1, "17 orientação ao professor preservada (origem Direção) e encaminhamento separado")
        ok("Combinar retorno" not in json.dumps(sup["log"], ensure_ascii=False), "17 o encaminhamento não entra no histórico do pedido")
        # ---- D-04
        await go(pg, "/direcao/d-04/"); t = await main_text(pg)
        ok("Encaminhamento · Recebimento confirmado" in t and "Encaminhamento · Encaminhamento enviado pela Direção" in t, "D-04 eventos de encaminhamento com natureza")
        # ---- 16 titularidade; 18 registros históricos
        s = await st(pg)
        ok(json.dumps(s.get("coordination", {}).get("teachers")) == teachers_before, "16 titularidade inalterada")
        old = {x["id"]: x["log"] for x in SEED["supports"]}
        ok(all(next(y for y in s["supports"] if y["id"] == k)["log"][:len(v)] == v for k, v in old.items()), "18 registros históricos preservados (só acréscimos)")
        ok(not any(f["supportId"] not in ("stitch-s1", "stitch-s4", "stitch-s7", "stitch-s2") for f in s["forwardings"]), "18 decisões antigas não convertidas em encaminhamentos")
        # ---- 12 telas P sem o encaminhamento
        leak = []
        for path in ("/professor/orientacoes/", "/professor/apoio/?j=helena-v", "/professor/historico/?j=helena-v", "/professor/inicio/", "/professor/pendencias/", "/professor/apoio/?j=ana-v"):
            await go(pg, path); t = await main_text(pg)
            if any(x in t for x in (PROV, PROV2, FUND, "Encaminhamento da Direção", "Providência solicitada")): leak.append(path)
        ok(not leak, f"12 telas P não mostram o encaminhamento nem a fundamentação {leak}")
        await ctx.close()
        # ---- VIS-02 celular
        ctx = await ctx_for(b, 390, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await d02(pg, "stitch-s1", PROV)
        await c03(pg, "stitch-s1", "helena-v"); h = await visible_h2(pg)
        i = h.index("Histórico da situação") if "Histórico da situação" in h else -1
        ok(i >= 0 and h[i + 1:i + 3] == ["Encaminhamento da Direção", "Condução da situação"], f"VIS-02 celular: depois do histórico e antes da condução {h}")
        ok(await card(pg).get_by_role("button", name="Confirmar recebimento").count() == 1, "VIS-02 celular: ação disponível")
        await ctx.close()
        # ---- 14 sessão antiga; 15 estrutura inválida
        ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/pedido/?j=helena-v&s=stitch-s1")
        ok(await pg.locator("section.lf-card").count() == 0 and "forwardings" not in await st(pg), "14 sessão antiga sem forwardings: C-03 sem cartão; nada criado retroativamente")
        await go(pg, "/coordenacao/inicio/"); ok(await pg.get_by_role("link", name=re.compile("Ver encaminhamento")).count() == 0, "14 C-01 sem item de encaminhamento")
        await ctx.close()
        bad = dict(SEED); bad["forwardings"] = {"x": 1}
        ctx = await ctx_for(b, 1280, bad); pg = await ctx.new_page()
        await pg.goto(B + "/coordenacao/inicio/"); await pg.wait_for_timeout(800); t = await pg.locator("body").inner_text()
        ok("Vamos preservar seus registros" in t and "encaminhamentos" in t, "15 estrutura inválida: tela de recuperação, dados preservados")
        raw = await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')")
        ok(json.loads(raw).get("forwardings") == {"x": 1}, "15 dados originais não sobrescritos")
        await ctx.close(); await b.close()
    ok(not errs, "sem erros de página " + str(errs[:3]))
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
