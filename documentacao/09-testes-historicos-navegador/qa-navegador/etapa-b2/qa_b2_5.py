"""QA de navegador · B2.5: pedidos encerrados, reabertura com motivo e continuidade institucional (DI-04 A, B e C; VIS-04).
Semente: ../qa-state-b24.json (estado final do qa_b2_4.py; dados fictícios). Fluxos reais pelas telas C-03, D-02, C-02,
P-12 e P-06. Cenários 1 a 28 da autorização B2.5, seção 14.
Uso: python3 qa_b2_5.py <url> [estado-final.json]"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = open(os.path.join(HERE, "..", "qa-state-b24.json")).read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
REASON_MSG = "Informe o motivo da reabertura."
NOTE = "Este pedido está encerrado, mas existe um encaminhamento institucional em acompanhamento."
DIR = "Priscilla · Direção (demonstração)"
FUND = "FUNDAMENTACAO RESTRITA B25"
PROV = "PROVIDENCIA B25: rever a proposta com o titular."
PROV2 = "PROVIDENCIA B25 NOVA: registrar o resultado com a família."
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(s, sid): return next(x for x in s["supports"] if x["id"] == sid)
def fws(s, sid): return [f for f in s.get("forwardings", []) if f["supportId"] == sid]
STATUS = {"envio": "Enviado", "atualizacao": "Enviado", "reenvio": "Enviado", "recebimento": "Recebido", "providencia": "Em andamento", "conclusao": "Concluído", "devolucao": "Devolvido à Direção"}
def status(f):
    for e in reversed(f["events"]):
        if e["type"] in STATUS: return STATUS[e["type"]]
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def mt(pg): return await pg.locator("main").inner_text()
async def confirm(pg):
    dlg = pg.locator("dialog[open]"); t = await dlg.inner_text()
    await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(450); return t
async def pertinencia(f, escolhas):
    """B2.6.1 · DB26-01: escolha consciente da pertinência de cada solicitação anterior (sem pré-seleção)."""
    itens = f.locator(".op-pertinence-item"); n = await itens.count()
    livre = await f.locator(".op-pertinence input:checked").count() == 0
    for i in range(n): await itens.nth(i).locator(f"input[value='{escolhas[i] if isinstance(escolhas, list) else escolhas}']").check()
    return n, livre
def card(pg): return pg.locator("section.lf-card:visible")
async def c03_form(pg, sid, person, acting=False):
    await go(pg, f"/coordenacao/pedido/?j={person}&s={sid}" + ("&acting=direcao" if acting else ""))
    return pg.locator(".ls-decision form")
async def c03_fill(f, action, text, reason=None):
    await f.locator(f"input[type=radio][value='{action}']").check()
    if reason is not None: await f.locator("textarea.ls-reason").fill(reason)
    await f.locator("textarea.ls-shared").fill(text)
    await f.get_by_label("Responsável pelo próximo passo").fill("Camila Souza")
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    if action not in ("Encerrar pedido", "Cancelar pedido"): await f.locator("input[type=date]").fill("2026-11-30")
async def d02(pg, sid, prov, orient=None):
    await go(pg, "/direcao/d-02/"); await pg.get_by_role("button", name=re.compile("Todos os pedidos")).click(); await pg.wait_for_timeout(200)
    await pg.locator(f'.dg-row[data-support="{sid}"]').click(); await pg.wait_for_timeout(300)
    f = pg.locator(".dg-decision form")
    vals = {"Decisão e fundamentação": FUND, "Responsável pela continuidade": "Coordenação Pedagógica", "Prazo · próxima revisão": "2026-11-30",
            "Providência solicitada à Coordenação": prov}
    if orient: vals.update({"Compartilhamento com o professor": "Orientação específica ao professor", "Orientação compartilhável com o professor": orient})
    for label, val in vals.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
    await pg.wait_for_timeout(150)
    return f
async def fw_register(pg, action, text):
    c = card(pg); await field(c, "Registro").select_option(action)
    label = {"Registrar providência": "Providência registrada", "Concluir": "Registro de conclusão", "Devolver à Direção": "Motivo da devolução"}[action]
    await field(c, label).fill(text); await c.get_by_role("button", name="Conferir registro").click(); await pg.wait_for_timeout(300); await confirm(pg)

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        s0 = await st(pg); plans0 = json.dumps(s0["professor"].get("plans"), sort_keys=True)

        # ---------- VIS-04 · campo do motivo só na reabertura
        f = await c03_form(pg, "stitch-s2", "bruno-v")
        ok(await f.locator("textarea.ls-reason").count() == 0, "26 VIS-04: pedido aberto sem o campo do motivo")
        f = await c03_form(pg, "stitch-s3", "luiza-b")
        order = await pg.evaluate("""() => { const f = document.querySelector('.ls-decision form');
          const a = f.querySelector('.ls-recipient'), r = f.querySelector('textarea.ls-reason'), c = f.querySelector('textarea.ls-shared');
          return !!(a && r && c) && !!(a.compareDocumentPosition(r) & 4) && !!(r.compareDocumentPosition(c) & 4); }""")
        ok(order, "VIS-04: Motivo da reabertura entre o destinatário e o registro ao professor")
        ft = await f.inner_text()
        ok("motivo da reabertura" in ft.lower() and "Registre por que este acompanhamento precisa ser retomado." in ft and await f.locator("textarea.ls-reason[required]").count() == 1, "VIS-04: campo obrigatório com texto explicativo")
        n0 = len(sup(await st(pg), "stitch-s3")["log"])
        # 1 · sem motivo
        await c03_fill(f, "Reabrir pedido", "Retomamos o acompanhamento.", "")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
        ok(await pg.locator("dialog[open]").count() == 0 and await f.locator("textarea.ls-reason:invalid").count() == 1 and len(sup(await st(pg), "stitch-s3")["log"]) == n0, "1 reabertura sem motivo recusada")
        # 2 · só espaços
        await f.locator("textarea.ls-reason").fill("    ")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
        ok(await pg.locator("dialog[open]").count() == 0 and REASON_MSG in await f.locator("[role=alert]").inner_text() and len(sup(await st(pg), "stitch-s3")["log"]) == n0, "2 motivo só com espaços recusado, com mensagem clara")
        # 3 · motivo válido (Coordenação)
        await f.locator("textarea.ls-reason").fill("A família relatou nova dificuldade na leitura rítmica.")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
        dlg = await confirm(pg)
        ok("Motivo da reabertura: A família relatou nova dificuldade na leitura rítmica." in dlg, "3 conferência mostra o motivo")
        s = await st(pg); r = sup(s, "stitch-s3"); e = r["log"][-1]
        ok(r["state"] == "Reaberto" and r["nextActor"] == "Ação da coordenação", "3 pedido Reaberto, com a Coordenação")
        ok(e["kind"] == "decision" and e.get("reason") == "A família relatou nova dificuldade na leitura rítmica." and not e.get("internal"), "4 motivo na entrada da decisão, no histórico do pedido")
        ok(e.get("author") and "Direção" not in e["author"] and e.get("origin") == "coordenacao", "5/8 reabertura pela Coordenação com autoria e origem")
        ok(re.match(r"\d{4}-\d{2}-\d{2}T", e["at"]) and e.get("id"), "6 data registrada e identificador próprio")
        ok(r["log"][:n0] == sup(s0, "stitch-s3")["log"], "histórico anterior intacto")
        ok(len([l for l in r["log"] if l.get("kind") == "orientation"]) == len([l for l in sup(s0, "stitch-s3")["log"] if l.get("kind") == "orientation"]), "10 reabrir não cria orientação")
        ok(not fws(s, "stitch-s3") and len(s.get("forwardings", [])) == len(s0.get("forwardings", [])), "11 reabrir não cria encaminhamento")
        await go(pg, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Motivo da reabertura: A família relatou nova dificuldade na leitura rítmica." in h, "4 C-03: motivo identificável no histórico")
        await go(pg, "/direcao/d-02/?s=stitch-s3")
        ok("Motivo da reabertura: A família relatou nova dificuldade na leitura rítmica." in await mt(pg), "D-02: motivo no histórico institucional")
        # P-12 e P-06 depois da reabertura
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Encerrada" not in det and "aguarda sua resposta" not in det.lower() and "Responder à Coordenação" not in det, "P-12: pedido reaberto sem resposta pendente retroativa")
        await go(pg, "/professor/apoio/?j=luiza-b&s=stitch-s3")
        body = await mt(pg)
        ok("Motivo da reabertura: A família relatou nova dificuldade" in body and await pg.locator("main form button[type=submit]").count() >= 1, "P-06: pedido reaberto volta ao acompanhamento, com o motivo no histórico")

        # ---------- 7 e 9 · reabertura pela Direção em atuação transversal (stitch-s10)
        f = await c03_form(pg, "stitch-s10", "bento-im", acting=True)
        await c03_fill(f, "Reabrir pedido", "Retomada decidida pela Direção.", "Decisão da Direção após reunião com a família.")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
        r = sup(await st(pg), "stitch-s10"); e = r["log"][-1]
        ok(r["state"] == "Reaberto" and e.get("origin") == "direcao" and e.get("author") == DIR and e.get("reason") == "Decisão da Direção após reunião com a família.", "7/9 reabertura pela Direção: origem e autoria da Direção, motivo preservado")

        # ---------- 21 · reabertura histórica sem motivo (stitch-s5, semente)
        await go(pg, "/coordenacao/pedido/?j=davi-v&s=stitch-s5")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Motivo da reabertura" not in h and "reason" not in json.dumps(sup(await st(pg), "stitch-s5")), "21/22 reabertura histórica sem motivo, nada criado depois")

        # ---------- 14, 15, 16, 25, 26 · encaminhamento e pedido encerrado (stitch-s2, Bruno)
        await d02(pg, "stitch-s2", PROV)
        await pg.locator(".dg-decision form").get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300); await confirm(pg)
        s = await st(pg); fw = fws(s, "stitch-s2")
        ok(len(fw) == 1 and status(fw[0]) == "Enviado" and sup(s, "stitch-s2")["state"] == "Em acompanhamento", "encaminhamento em pedido aberto: Enviado, pedido inalterado")
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2")
        ok(await card(pg).count() == 1 and NOTE not in await card(pg).inner_text(), "26 pedido aberto: cartão do encaminhamento sem o aviso")
        await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        before_fw = json.dumps(fws(await st(pg), "stitch-s2"))
        f = await c03_form(pg, "stitch-s2", "bruno-v")
        await c03_fill(f, "Encerrar pedido", "Acompanhamento pedagógico concluído.")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
        s = await st(pg)
        ok(sup(s, "stitch-s2")["state"] == "Concluído" and json.dumps(fws(s, "stitch-s2")) == before_fw and status(fws(s, "stitch-s2")[0]) == "Recebido", "15 encerrar o pedido não conclui nem altera o encaminhamento")
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2")
        ct = await card(pg).inner_text()
        ok(await card(pg).count() == 1 and NOTE in ct and "sem reabrir o pedido pedagógico" in ct, "26 VIS-04: aviso dentro do cartão existente, sem segundo cartão")
        ok(await pg.locator(".lf-closed-note").filter(has_text=NOTE).count() == 2 and await pg.locator(".lf-closed-note:visible").count() == 1, "aviso nas duas posições do cartão (computador e celular), uma visível")
        ok(await pg.locator(".ls-decision textarea.ls-reason").count() == 1, "pedido encerrado oferece a reabertura com motivo")
        pedido = json.dumps(sup(await st(pg), "stitch-s2"))
        await fw_register(pg, "Registrar providência", "Reunião marcada com o titular.")
        s = await st(pg)
        ok(status(fws(s, "stitch-s2")[0]) == "Em andamento" and json.dumps(sup(s, "stitch-s2")) == pedido, "18 providência registrada; pedido encerrado inalterado")
        await fw_register(pg, "Concluir", "Revisão feita com o titular.")
        s = await st(pg)
        ok(status(fws(s, "stitch-s2")[0]) == "Concluído" and json.dumps(sup(s, "stitch-s2")) == pedido, "16 concluir o encaminhamento não reabre nem altera o pedido")
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2")
        ok(NOTE not in await mt(pg), "26 encaminhamento concluído: sem aviso")
        # 14 · novo encaminhamento a partir de decisão em pedido encerrado (DI-04 C), com informativa (DI-04 A)
        f = await d02(pg, "stitch-s2", PROV2, orient="ORIENTACAO INFORMATIVA B25 ENCERRADO")
        ok(await f.locator(".op-purpose input[value='reply']").is_disabled(), "13 D-02: requer resposta indisponível em pedido encerrado")
        await f.locator(".op-purpose input[value='info']").check()
        await f.get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300); await confirm(pg)
        s = await st(pg); fw = fws(s, "stitch-s2"); r = sup(s, "stitch-s2")
        ok(len(fw) == 2 and status(fw[0]) == "Concluído" and status(fw[1]) == "Enviado", "14 novo encaminhamento vinculado ao pedido encerrado, com ciclo próprio")
        ok(r["state"] == "Concluído" and r["log"][-1].get("expectsReply") is False, "12 informativa registrada; pedido continua Concluído (DI-04 A)")
        ok("decision:stitch-s2" in s.get("institutional", {}) and FUND not in json.dumps(s["supports"]) and FUND not in json.dumps(fw), "23 fundamentação restrita fora do pedido e do encaminhamento")
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2")
        ct = await card(pg).inner_text()
        ok(NOTE in ct and PROV2 in ct and await card(pg).get_by_role("button", name="Confirmar recebimento").count() == 1, "17 novo encaminhamento exige confirmação explícita; aviso de volta")
        # 19 · devolução à Direção
        await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        await fw_register(pg, "Devolver à Direção", "Depende de nova decisão da Direção.")
        s = await st(pg)
        ok(status(fws(s, "stitch-s2")[1]) == "Devolvido à Direção" and sup(s, "stitch-s2")["state"] == "Concluído", "19 devolução à Direção; pedido continua encerrado")
        await go(pg, "/professor/orientacoes/?s=stitch-s2")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("ORIENTACAO INFORMATIVA B25 ENCERRADO" in det and await pg.locator(".lp-ori-detail .lp-ori-reply-open").count() == 0 and "aguarda sua resposta" not in det.lower(), "12 P-12: informativa consultável, sem resposta nem pendência")
        ok(PROV2 not in await mt(pg) and "Encaminhamento" not in await mt(pg), "P-12: encaminhamento não aparece ao professor")
        await go(pg, "/professor/apoio/?j=bruno-v&s=stitch-s2")
        ok(await pg.locator("main form button[type=submit]").count() == 0, "13 P-06: sem retorno em pedido encerrado")
        await go(pg, "/direcao/d-02/?s=stitch-s2")
        ok("Devolvido à Direção" in await mt(pg), "D-02: devolução acompanhada")

        # ---------- 20 · continuidade com novo titular (Helena: titular atual Prof. Rafael Mendonça na semente)
        f = await c03_form(pg, "stitch-s1", "helena-v")
        await c03_fill(f, "Encerrar pedido", "Encerrado.")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
        f = await c03_form(pg, "stitch-s1", "helena-v")
        await c03_fill(f, "Reabrir pedido", "Retomar com o titular atual.", "Nova necessidade apontada pelo titular atual.")
        # B2.6.1 · DB26-01-g (ajuste autorizado): a orientação anterior sem resposta exige escolha explícita.
        npert, livre = await pertinencia(f, "mantida")
        ok(npert == 1 and livre, "20 B2.6.1: orientação anterior avaliada conscientemente (sem pré-seleção)")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
        r = sup(await st(pg), "stitch-s1")
        ok(r["state"] == "Reaberto" and "Destinatário: Prof. Rafael Mendonça" in await mt(pg), "20 reaberto segue para o titular atual")
        await go(pg, "/professor/orientacoes/?s=stitch-s1")
        ok("ORIENTACAO HELENA B23" not in await mt(pg), "20 professora anterior não recebe a continuidade nem aparece como autora")
        n1 = len(sup(s0, "stitch-s1")["log"])
        ok(r["log"][:n1] == sup(s0, "stitch-s1")["log"] and all(l.get("author") not in ("Prof. Rafael Mendonça", "Prof(a) Marina Alves") for l in r["log"][n1:]), "20 autoria dos registros históricos preservada; as decisões novas são da Coordenação")

        # ---------- 28 · pedido de complemento (stitch-s4, Ana)
        # B2.5.1 · DB25-01 (proposta de adequação): a solicitação nova exige devolutiva própria,
        # vinculada pelo mecanismo do B2.4; o envio não pergunta como a orientação ajudou.
        f = await c03_form(pg, "stitch-s4", "ana-v")
        await c03_fill(f, "Solicitar complemento", "COMPLEMENTO B25: envie o trecho gravado.")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
        r = sup(await st(pg), "stitch-s4"); e = r["log"][-1]
        ok(r["state"] == "Precisa de complemento" and r["nextActor"] == "Aguardando professor" and e["kind"] == "decision" and e.get("decision") == "Solicitar complemento" and e.get("expectsReply") is True and e.get("replyTo") == "coordenacao", "28 pedido de complemento com devolutiva própria (DB25-01), sem virar orientação")
        comp_id = e.get("id")
        await go(pg, "/professor/apoio/?j=ana-v&s=stitch-s4")
        f = pg.locator("main form").last
        ok(await f.get_by_label("Como a orientação ajudou?").count() == 0, "28 envio do complemento sem a pergunta sobre a orientação (DB25-01)")
        await f.locator("textarea").first.fill("COMPLEMENTO ENVIADO B25")
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(450)
        r = sup(await st(pg), "stitch-s4"); e = r["log"][-1]
        ok(e["kind"] == "teacher-return" and comp_id and e.get("inReplyTo") == comp_id and r["state"] == "Em acompanhamento", "28 complemento vinculado à solicitação correspondente, sem vínculo com orientação")

        # ---------- 24, 23, histórico
        s = await st(pg)
        ok(json.dumps(s["professor"].get("plans"), sort_keys=True) == plans0, "24 planejamento privado inalterado")
        old = {x["id"]: x for x in s0["supports"]}
        ok(all(x["log"][:len(old[x["id"]]["log"])] == old[x["id"]]["log"] for x in s["supports"] if x["id"] in old), "histórico anterior preservado em todos os pedidos")
        ok(not any("reason" in l for x in s["supports"] for l in x["log"] if l.get("kind") != "decision"), "motivo só em decisões")
        if OUT: json.dump(s, open(OUT, "w"), ensure_ascii=False)
        # ---------- 390 px
        c2 = await b.new_context(viewport={"width": 390, "height": 844})
        await c2.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(s)))
        m = await c2.new_page(); m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(B + "/coordenacao/pedido/?j=bruno-v&s=stitch-s2"); await m.wait_for_load_state("networkidle"); await m.wait_for_timeout(350)
        ok(await m.locator(".lf-closed-note:visible").count() == 1 and await m.locator(".ls-decision textarea.ls-reason").is_visible() and await m.evaluate("document.documentElement.scrollWidth <= innerWidth"), "390 px: aviso e motivo visíveis, sem rolagem horizontal")
        await c2.close()
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
