"""QA de navegador · B2.5.1: decisões DB25-01 a DB25-04.
DB25-01 pedidos de complemento com devolutiva própria; DB25-02 motivo obrigatório; DB25-03 ajuda de visibilidade do
motivo; DB25-04 aviso do encaminhamento conforme a situação. Semente: ../qa-state-b25.json (estado final do qa_b2_5.py;
dados fictícios). Fluxos reais pelas telas C-03, D-02, P-12, P-06 e P-13.
Uso: python3 qa_b2_5_1.py <url> [estado-final.json]"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = open(os.path.join(HERE, "..", "qa-state-b25.json")).read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
DIR = "Priscilla · Direção (demonstração)"
TEACHER = "Prof(a) Marina Alves"
NOTE_A = "Este pedido está encerrado, mas existe um encaminhamento institucional em acompanhamento."
NOTE_B = "Este pedido está encerrado, mas o encaminhamento foi devolvido à Direção."
HELP = "Este motivo poderá ser consultado pelo professor. Registre uma justificativa adequada ao acompanhamento pedagógico, sem informações restritas."
STATUS = {"envio": "Enviado", "atualizacao": "Enviado", "reenvio": "Enviado", "recebimento": "Recebido", "providencia": "Em andamento", "conclusao": "Concluído", "devolucao": "Devolvido à Direção"}
def status(f):
    for e in reversed(f["events"]):
        if e["type"] in STATUS: return STATUS[e["type"]]
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(s, sid): return next(x for x in s["supports"] if x["id"] == sid)
def fws(s, sid): return [f for f in s.get("forwardings", []) if f["supportId"] == sid]
def comps(r): return [l for l in r["log"] if l.get("kind") == "decision" and l.get("decision") == "Solicitar complemento"]
def linked(r, l): return [x for x in r["log"] if x.get("kind") == "teacher-return" and l.get("id") and x.get("inReplyTo") == l["id"]]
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
async def c03(pg, sid, person, action, text, acting=False, purpose=None, reason=None, justification=None, submit=True, pert=None):
    await go(pg, f"/coordenacao/pedido/?j={person}&s={sid}" + ("&acting=direcao" if acting else ""))
    f = pg.locator(".ls-decision form")
    await f.locator(f"input[type=radio][value='{action}']").check()
    if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
    if reason is not None: await f.locator("textarea.ls-reason").fill(reason)
    await f.locator("textarea.ls-shared").fill(text)
    if justification: await f.locator("textarea.ls-just").fill(justification)
    if pert is not None: await pertinencia(f, pert)
    await f.get_by_label("Responsável pelo próximo passo").fill("Camila Souza")
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    if action not in ("Encerrar pedido", "Cancelar pedido"): await f.locator("input[type=date]").fill("2026-11-30")
    after = await f.locator(".ls-after").inner_text()
    if submit:
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
    return after
async def d02(pg, sid, prov):
    await go(pg, "/direcao/d-02/"); await pg.get_by_role("button", name=re.compile("Todos os pedidos")).click(); await pg.wait_for_timeout(200)
    await pg.locator(f'.dg-row[data-support="{sid}"]').click(); await pg.wait_for_timeout(300)
    f = pg.locator(".dg-decision form")
    for label, val in {"Decisão e fundamentação": "FUNDAMENTACAO RESTRITA B251", "Responsável pela continuidade": "Coordenação Pedagógica",
                       "Prazo · próxima revisão": "2026-11-30", "Providência solicitada à Coordenação": prov}.items():
        await field(f, label).fill(val)
    # Decisão só com encaminhamento: sem orientação ao professor.
    await field(f, "Compartilhamento com o professor").select_option("Somente equipe autorizada"); await pg.wait_for_timeout(150)
    await f.get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300); await confirm(pg)
async def fw_register(pg, action, text):
    c = card(pg); await field(c, "Registro").select_option(action)
    label = {"Registrar providência": "Providência registrada", "Concluir": "Registro de conclusão", "Devolver à Direção": "Motivo da devolução"}[action]
    await field(c, label).fill(text); await c.get_by_role("button", name="Conferir registro").click(); await pg.wait_for_timeout(300); await confirm(pg)
async def open_reply(pg, sid):
    await go(pg, f"/professor/orientacoes/?s={sid}")
    d = pg.locator(".lp-ori-detail")
    if await d.locator("form").count() == 0:
        await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
    return d
async def notes(pg): return " ".join(await pg.locator(".lf-closed-note:visible").all_inner_texts())

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        s0 = await st(pg); plans0 = json.dumps(s0["professor"].get("plans"), sort_keys=True)

        # ================= DB25-01 · A · complemento sem orientação pendente (Luiza, stitch-s3 reaberto)
        after = await c03(pg, "stitch-s3", "luiza-b", "Solicitar complemento", "COMPLEMENTO B251 A: envie o registro da aula.", submit=False)
        ok('"Pendente"' in after and "até o envio do professor" in after, "C-03: situação após registro informa o complemento pendente")
        await pg.locator(".ls-decision .ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
        r = sup(await st(pg), "stitch-s3"); c = r["log"][-1]
        ok(c["kind"] == "decision" and c.get("decision") == "Solicitar complemento" and c.get("expectsReply") is True and c.get("replyTo") == "coordenacao" and c.get("id"), "registro: tipo próprio (decisão), id, finalidade e destinatário")
        ok(r["state"] == "Precisa de complemento" and r["nextActor"] == "Aguardando professor", "7 complemento pendente: próximo passo com o professor")
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("pedido de complemento" in det.lower() and "Complemento pendente" in det and "COMPLEMENTO B251 A" in det, "P-12: complemento pendente apresentado, distinto da orientação")
        ok(await pg.locator(".lp-ori-detail .lp-ori-reply-open", has_text="Enviar complemento").count() == 1 and "Responder à Coordenação" not in det, "P-12: ação contextual Enviar complemento")
        d = await open_reply(pg, "stitch-s3"); f = d.locator("form"); ft = await f.inner_text()
        ok(re.search(r"Você está enviando o complemento solicitado em \d{2}/\d{2}/\d{4}\.", ft) is not None, "1 identificação: complemento solicitado em [data]")
        ok(await f.get_by_label("Como a orientação ajudou?").count() == 0, "1 sem a pergunta sobre a orientação")
        await f.locator("textarea").first.fill("COMPLEMENTO ENVIADO B251 A")
        await f.get_by_role("button", name="Enviar complemento").click(); await pg.wait_for_timeout(450)
        r = sup(await st(pg), "stitch-s3"); e = r["log"][-1]
        ok(e["kind"] == "teacher-return" and e.get("inReplyTo") == c["id"] and e.get("replyTo") == "coordenacao" and e.get("outcome") == "" and e["author"] == TEACHER, "1/6/15 envio vinculado à solicitação correta, com autoria real")
        ok(r["state"] == "Em acompanhamento" and r["nextActor"] == "Ação da coordenação", "9 última pendência atendida: Coordenação")
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Atendido" in det and "Seu complemento em" in det and "Consultar seu complemento" in det and "Complemento pendente" not in det, "6 P-12: Atendido, consultável")

        # ================= DB25-01 · B · duas orientações e um complemento (Ana, stitch-s4)
        await c03(pg, "stitch-s4", "ana-v", "Orientar o professor", "ORIENTACAO B251 COORD", purpose="reply")
        await c03(pg, "stitch-s4", "ana-v", "Orientar o professor", "ORIENTACAO B251 DIR", purpose="reply", acting=True)
        await c03(pg, "stitch-s4", "ana-v", "Solicitar complemento", "COMPLEMENTO B251 B: descreva a turma.", acting=True, justification="JUSTIFICATIVA RESTRITA B251")
        s = await st(pg); r = sup(s, "stitch-s4"); cb = comps(r)[-1]
        ok(cb.get("origin") == "direcao" and cb["author"] == DIR and cb.get("replyTo") == "coordenacao", "13/14 complemento pela Direção: origem e autoria; resposta à Coordenação")
        oc = [l for l in r["log"] if l.get("text") == "ORIENTACAO B251 COORD"][0]; od = [l for l in r["log"] if l.get("text") == "ORIENTACAO B251 DIR"][0]
        await go(pg, "/professor/historico/?j=ana-v")
        card13 = await pg.locator("article.lp-tl-card").filter(has_text="ORIENTACAO B251").first.inner_text()
        ok("pedido de complemento de" in card13 and "aguarda seu envio" in card13, "P-13: complemento pendente junto do pedido")
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("3 solicitações aguardam sua resposta" in det.lower() or "3 SOLICITAÇÕES" in det.upper(), "3 P-12: contador de solicitações (não só orientações)")
        ok(await pg.locator(".lp-ori-detail .lp-ori-current").count() == 3 and await pg.locator(".lp-ori-detail .op-complement").count() == 1, "3 P-12: um bloco por solicitação, complemento distinto")
        ok("JUSTIFICATIVA RESTRITA B251" not in await mt(pg), "18 justificativa restrita fora da P-12")
        d = await open_reply(pg, "stitch-s4"); f = d.locator("form")
        ft = await f.inner_text()
        ok("qual solicitação você deseja atender?" in ft.lower(), "3 escolha: Qual solicitação você deseja atender?")
        opts = await f.locator(".op-target .op-purpose-option").all_inner_texts()
        ok(len(opts) == 3 and sum("Pedido de complemento · " in o for o in opts) == 1 and sum("Orientação da " in o for o in opts) == 2 and await f.locator(".op-target input:checked").count() == 0, "3 opções identificadas, sem pré-seleção")
        # 5 · responde à orientação da Direção (pergunta preservada) sem atender ao complemento
        await f.locator(f".op-target input[value='{od['id']}']").check(); await pg.wait_for_timeout(150)
        ok(await f.get_by_label("Como a orientação ajudou?").count() == 1, "5 orientação escolhida: pergunta preservada")
        await f.get_by_label("Como a orientação ajudou?").select_option("Ajudou")
        await f.locator("textarea").first.fill("RESPOSTA B251 DIR")
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(450)
        r = sup(await st(pg), "stitch-s4")
        ok(linked(r, od) and not linked(r, cb) and not linked(r, oc), "5 resposta à orientação sem atender ao complemento")
        ok(r["state"] == "Precisa de complemento" and r["nextActor"] == "Aguardando professor", "8 próximo ator com pendências simultâneas")
        # 4 · complemento sem responder à orientação
        d = await open_reply(pg, "stitch-s4"); f = d.locator("form")
        await f.locator(f".op-target input[value='{cb['id']}']").check(); await pg.wait_for_timeout(150)
        ft = await f.inner_text()
        ok(await f.get_by_label("Como a orientação ajudou?").count() == 0 and "complemento solicitado" in ft.lower(), "4 complemento escolhido: sem a pergunta da orientação")
        await f.locator("textarea").first.fill("COMPLEMENTO ENVIADO B251 B")
        await f.get_by_role("button", name="Enviar complemento").click(); await pg.wait_for_timeout(450)
        r = sup(await st(pg), "stitch-s4")
        ok(linked(r, cb) and not linked(r, oc) and len(linked(r, cb)) == 1, "4/16 complemento atendido; orientação continua pendente; sem duplicação")
        ok(r["state"] == "Orientação disponível" and r["nextActor"] == "Aguardando professor", "8 complemento atendido, orientação pendente: com o professor")
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        det = await pg.locator(".lp-ori-detail").inner_text()
        line = next((x for x in det.splitlines() if x.startswith("Já respondida")), "")
        ok("Já atendido: Pedido de complemento · " in det and "Orientação da Direção · " in line and "ORIENTACAO B251 COORD" in det, "P-12: atendidos e respondidas identificados; a pendente continua em bloco")
        await go(pg, "/professor/apoio/?j=ana-v&s=stitch-s4")
        body = await mt(pg)
        ok("Uma orientação aguarda sua resposta" in body and "Complemento ao pedido de" in body and "Pedido de complemento · Atendido" in body, "P-06: próximo passo e histórico do complemento atendido")
        # 9 · última pendência (orientação da Coordenação)
        d = await open_reply(pg, "stitch-s4"); f = d.locator("form")
        ok("emitida pela Coordenação" in await f.inner_text(), "última pendência identificada")
        await f.get_by_label("Como a orientação ajudou?").select_option("Ajudou")
        await f.locator("textarea").first.fill("RESPOSTA B251 COORD"); await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(450)
        r = sup(await st(pg), "stitch-s4")
        ok(r["state"] == "Em acompanhamento" and r["nextActor"] == "Ação da coordenação" and r["state"] not in ("Concluído", "Cancelado"), "9 todas atendidas: Coordenação, sem encerramento automático")
        # Rastreabilidade C-03 e D-02
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Pedido de complemento · Atendido" in h and "Complemento do professor · Atende ao pedido de complemento de" in h and "Complemento ao pedido de" in h and "Origem do pedido: Direção" in h, "C-03: solicitação, devolutiva, origem e situação identificadas")
        ok("COMPLEMENTO B25: envie o trecho gravado." in h and h.count("Pedido de complemento · ") == 1, "11 C-03: complemento histórico sem situação nem vínculo presumidos")
        await go(pg, "/direcao/d-02/?s=stitch-s4")
        dt = await mt(pg)
        ok("Pedido de complemento ao professor · Atendido" in dt and "Complemento do professor · pedido de" in dt, "D-02: complemento e devolutiva rastreáveis")

        # ================= DB25-04 e DB25-01 (10) · Luiza: encaminhamento em pedido aberto, depois complemento e encerramento
        await d02(pg, "stitch-s3", "PROVIDENCIA B251 LUIZA")
        await go(pg, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3")
        ok(await card(pg).count() == 1 and not await notes(pg), "DB25-04 pedido aberto: sem aviso")
        await c03(pg, "stitch-s3", "luiza-b", "Solicitar complemento", "COMPLEMENTO B251 C")
        await c03(pg, "stitch-s3", "luiza-b", "Encerrar pedido", "Encerrado com complemento pendente.")
        s = await st(pg); r = sup(s, "stitch-s3")
        ok(r["state"] == "Concluído" and not linked(r, comps(r)[-1]), "10 pedido encerrado com complemento sem envio")
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok(await pg.locator(".lp-ori-detail .lp-ori-reply-open").count() == 0 and "Complemento pendente" not in det, "10 P-12: sem envio nem pendência em pedido encerrado")
        await go(pg, "/professor/apoio/?j=luiza-b&s=stitch-s3")
        ok(await pg.locator("main form button[type=submit]").count() == 0, "10 P-06: sem formulário")
        await go(pg, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3")
        n = await notes(pg)
        ok(NOTE_A in n and NOTE_B not in n and status(fws(await st(pg), "stitch-s3")[0]) == "Enviado", "DB25-04 Enviado: aviso de acompanhamento")
        ok(HELP in await pg.locator(".ls-decision").inner_text(), "DB25-03 ajuda de visibilidade junto ao motivo")
        await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        ok(NOTE_A in await notes(pg) and status(fws(await st(pg), "stitch-s3")[0]) == "Recebido", "DB25-04 Recebido: aviso de acompanhamento")
        await fw_register(pg, "Registrar providência", "Providência B251.")
        ok(NOTE_A in await notes(pg) and status(fws(await st(pg), "stitch-s3")[0]) == "Em andamento", "DB25-04 Em andamento: aviso de acompanhamento")
        await fw_register(pg, "Concluir", "Concluído B251.")
        ok(not await notes(pg) and status(fws(await st(pg), "stitch-s3")[0]) == "Concluído", "DB25-04 Concluído: sem aviso")
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2")
        n = await notes(pg)
        ok(NOTE_B in n and "O próximo passo depende de uma decisão da Direção." in n and NOTE_A not in n, "DB25-04 Devolvido à Direção: aviso próprio")
        before = json.dumps(s0.get("forwardings", [])[:2])
        ok(json.dumps((await st(pg)).get("forwardings", [])[:2]) == before, "DB25-04 só apresentação: encaminhamentos anteriores intactos")

        # ================= DB25-02 e DB25-03 · reabertura
        await go(pg, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3")
        f = pg.locator(".ls-decision form"); n0 = len(sup(await st(pg), "stitch-s3")["log"])
        await f.locator("textarea.ls-reason").fill("   "); await f.locator("textarea.ls-shared").fill("Retomar.")
        await f.get_by_label("Prioridade da coordenação").select_option("Regular"); await f.locator("input[type=date]").fill("2026-11-30")
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
        ok(await pg.locator("dialog[open]").count() == 0 and len(sup(await st(pg), "stitch-s3")["log"]) == n0, "DB25-02 espaços recusados")
        # B2.6.1 · DB26-01-g (ajuste autorizado): o complemento anterior sem resposta exige escolha explícita.
        await c03(pg, "stitch-s3", "luiza-b", "Reabrir pedido", "Retomamos.", reason="A família pediu nova conversa sobre a rotina.", justification="FUNDAMENTO RESTRITO B251", pert="mantida")
        r = sup(await st(pg), "stitch-s3"); e = [l for l in r["log"] if not l.get("internal")][-1]
        ok(r["state"] == "Reaberto" and e.get("reason") == "A família pediu nova conversa sobre a rotina.", "DB25-02 reabertura válida com motivo")
        await go(pg, "/professor/apoio/?j=luiza-b&s=stitch-s3")
        body = await mt(pg)
        ok("Motivo da reabertura: A família pediu nova conversa sobre a rotina." in body and "FUNDAMENTO RESTRITO B251" not in body, "DB25-03 motivo compartilhável; restrito fora")
        ok("Motivo da reabertura: A família relatou nova dificuldade na leitura rítmica." in body, "DB25-03 motivo histórico inalterado")

        # ================= 17, 23 e histórico
        s = await st(pg)
        ok(json.dumps(s["professor"].get("plans"), sort_keys=True) == plans0, "planejamento privado inalterado")
        old = {x["id"]: x for x in s0["supports"]}
        ok(all(x["log"][:len(old[x["id"]]["log"])] == old[x["id"]]["log"] for x in s["supports"] if x["id"] in old), "histórico anterior preservado em todos os pedidos")
        ok("JUSTIFICATIVA RESTRITA B251" not in json.dumps([l for x in s["supports"] for l in x["log"] if not l.get("internal")]), "18 restrito só em entrada restrita")
        if OUT: json.dump(s, open(OUT, "w"), ensure_ascii=False)
        c2 = await b.new_context(viewport={"width": 390, "height": 844})
        await c2.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(open(os.path.join(HERE, "..", "qa-state-c14.json")).read()))
        m = await c2.new_page(); m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(B + "/professor/orientacoes/"); await m.wait_for_load_state("networkidle"); await m.wait_for_timeout(300)
        ok("Recuperação" not in await m.locator("body").inner_text() and "Complemento pendente" not in await m.locator("main").inner_text(), "17 sessão anterior sem situação presumida")
        await c2.close()
        errs_ok = not errs
        ok(errs_ok, "sem erros de página: %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
