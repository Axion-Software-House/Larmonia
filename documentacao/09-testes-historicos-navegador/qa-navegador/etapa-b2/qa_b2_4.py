"""QA de navegador · B2.4: respostas vinculadas às orientações (DEC-01, DEC-02, DV-03).
Semente: ../qa-state-b23.json (estado gerado pelos fluxos do qa_b2_3.py), com dois pedidos históricos de
demonstração acrescentados aqui (orientação sem id; resposta antiga sem vínculo). Dados fictícios.
Fluxos reais pelas telas P-12, P-06, P-13, C-02, C-03, D-02 e C-11. Cenários 1 a 25 da autorização B2.4, seção 18.
Uso: python3 qa_b2_4.py <url> [estado-final.json]"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__))
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
STALE = "O pedido mudou. Confira o histórico antes de registrar."
TEACHER = "Prof(a) Marina Alves"
S = json.load(open(os.path.join(HERE, "..", "qa-state-b23.json")))
REQ = lambda person, at: {"text": "Pedido de apoio registrado.", "at": at, "author": TEACHER, "kind": "request"}
def hist(sid, person, state, nxt, log):
    return {"id": sid, "person": person, "members": [person], "kind": "Condução da aula", "context": "Registro histórico de demonstração",
            "strategies": [], "priority": "Preciso de orientação", "state": state, "nextActor": nxt, "log": log}
S["supports"] += [
    # 11 · orientação histórica sem id e sem finalidade, pedido com o professor (fluxo anterior)
    hist("qa-b24-hist", "bruno-v", "Orientação disponível", "Aguardando professor", [
        REQ("bruno-v", "2026-09-01T10:00:00Z"),
        {"text": "ORIENTACAO HISTORICA SEM ID", "at": "2026-09-02T10:00:00Z", "author": "Ana Lima · Coordenação", "kind": "orientation"}]),
    # 12 · orientação com finalidade e retorno antigo SEM vínculo (comportamento do B2.3)
    hist("qa-b24-resp-antiga", "ana-v", "Em acompanhamento", "Ação da coordenação", [
        REQ("ana-v", "2026-10-01T10:00:00Z"),
        {"text": "ORIENTACAO COM FINALIDADE B23", "at": "2026-10-02T10:00:00Z", "author": "Coordenação", "kind": "orientation",
         "origin": "coordenacao", "expectsReply": True, "replyTo": "coordenacao", "id": "qa-b24-ori-hist"},
        {"text": "Ajudou · RETORNO ANTIGO SEM VINCULO", "outcome": "Ajudou", "at": "2026-10-03T10:00:00Z", "author": TEACHER,
         "kind": "teacher-return", "id": "qa-b24-ret-hist"}]),
]
SEED = json.dumps(S)
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
async def state(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(st, sid): return next(s for s in st["supports"] if s["id"] == sid)
def oris(r): return [l for l in r["log"] if l.get("kind") == "orientation" and not l.get("internal")]
def rets(r): return [l for l in r["log"] if l.get("kind") == "teacher-return"]
def answered(r, o): return any(x.get("inReplyTo") == o.get("id") for x in rets(r)) if o.get("id") else False
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def mt(pg): return await pg.locator("main").inner_text()
async def confirm(pg):
    dlg = pg.locator("dialog[open]"); txt = await dlg.inner_text()
    await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(400); return txt
async def open_reply(pg, sid):
    await go(pg, f"/professor/orientacoes/?s={sid}")
    d = pg.locator(".lp-ori-detail")
    # Um rascunho já iniciado reabre o formulário (comportamento da P-12).
    if await d.locator("form").count() == 0:
        await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
    return d
async def fill_reply(d, text, outcome="Ajudou parcialmente"):
    if await d.get_by_label("Como a orientação ajudou?").count(): await d.get_by_label("Como a orientação ajudou?").select_option(outcome)
    await d.locator("form textarea").first.fill(text)
async def submit(pg, d):
    await d.locator("form button[type=submit]").click(); await pg.wait_for_timeout(450)

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/professor/inicio/")
        st0 = await state(pg); plans0 = json.dumps(st0["professor"].get("plans"), sort_keys=True)
        fw0 = json.dumps(st0.get("forwardings", []), sort_keys=True)
        r0 = sup(st0, "stitch-s4"); coord, dirx = oris(r0)
        ok(coord.get("origin") == "coordenacao" and dirx.get("origin") == "direcao" and coord.get("id") and dirx.get("id"), "3 duas orientações pendentes de origens diferentes, com id real")

        # ---------- 2 · duas pendentes: escolha obrigatória, sem pré-seleção
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        body = await mt(pg)
        ok("2 aguardam sua resposta" in body and "2 orientações aguardam sua resposta" in body.lower(), "2 P-12: contador com duas pendentes")
        d = await open_reply(pg, "stitch-s4")
        f = d.locator("form")
        ok(await f.locator(".op-target").count() == 1 and "Qual orientação você deseja responder?" in await f.inner_text(), "2 P-06/P-12: controle de escolha no formulário de retorno")
        opts = await f.locator(".op-target .op-purpose-option").all_inner_texts()
        ok(len(opts) == 2 and "Orientação da Coordenação · " in opts[0] and "Orientação da Direção · " in opts[1], "2 opções com origem e data, em ordem cronológica")
        ok("ORIENTACAO COORD REQUER B23" in opts[0] and "ORIENTACAO DIRECAO REQUER B23" in opts[1] and all("Aguardando sua resposta" in o for o in opts), "2 opções com síntese e situação pendente")
        ok(await f.locator(".op-target input:checked").count() == 0, "2 nenhuma orientação pré-selecionada (nem a mais recente)")
        await fill_reply(d, "RESPOSTA B24 DIRECAO")
        n0 = len(sup(await state(pg), "stitch-s4")["log"])
        await submit(pg, d)
        ok(len(sup(await state(pg), "stitch-s4")["log"]) == n0 and await f.locator(".op-target input:invalid").count() >= 1, "2 sem escolha nada é registrado (validação do formulário)")
        # Acessibilidade: teclado e foco
        await f.locator(".op-target input").first.focus(); await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(150)
        focus = await pg.evaluate("""() => { const a = document.activeElement; const l = a.closest('label');
            const cs = getComputedStyle(l); return {v: a.value, name: a.name, outline: cs.outlineStyle, w: cs.outlineWidth}; }""")
        ok(focus["v"] == dirx["id"] and focus["outline"] != "none", f"acessibilidade: escolha pelo teclado com indicador de foco ({focus['outline']} {focus['w']})")
        ok(await f.locator(".op-target legend").count() == 1 and await f.locator(".op-target").get_attribute("aria-describedby"), "acessibilidade: grupo com rótulo e ajuda associada")
        await submit(pg, d)
        st = await state(pg); r = sup(st, "stitch-s4"); last = r["log"][-1]
        ok(last.get("kind") == "teacher-return" and last.get("inReplyTo") == dirx["id"], "4 resposta à orientação da Direção vinculada pelo id real")
        ok(last.get("replyTo") == "coordenacao", "17 destinatário registrado conforme o replyTo da orientação (DEC-01)")
        ok(last.get("author") == TEACHER and last.get("id") and last["id"] != dirx["id"], "18 autoria real do retorno, com identificador próprio")
        o2 = oris(r)
        ok(o2[1].get("origin") == "direcao" and o2[1].get("author") == dirx["author"] and o2[0].get("author") == coord["author"], "16 origem e autoria das orientações preservadas")
        ok(answered(r, o2[1]) and not answered(r, o2[0]), "6 a orientação da Coordenação continua pendente")
        ok(r["state"] == "Orientação disponível" and r["nextActor"] == "Aguardando professor", "24 restam pendências: o pedido permanece com o professor")
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        body = await mt(pg); det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Aguardando sua resposta" in body and "2 aguardam sua resposta" not in body and "1 orientação aguarda sua resposta" in det.lower(), "P-12: contador atualizado (1 orientação aguarda sua resposta)")
        ok(await pg.locator(".lp-ori-detail .lp-ori-current").count() == 1 and "ORIENTACAO COORD REQUER B23" in await pg.locator(".lp-ori-detail .lp-ori-current").inner_text(), "P-12: respondida deixa a lista de pendências")
        ok("Já respondida: Orientação da Direção · " in det, "P-12: respondida identificada, para consulta no histórico")
        await pg.evaluate("document.querySelectorAll('details.lp-ori-history').forEach(d=>d.open=true)")
        hist_t = await pg.locator(".lp-ori-history").inner_text()
        ok("Respondida em" in hist_t and "Retorno à orientação de" in hist_t and "Origem da orientação: Direção" in hist_t and "Destinatário: Coordenação" in hist_t, "P-12: histórico com a orientação respondida e o retorno vinculado")

        # ---------- 1 e 7 · uma pendente: identificação automática; última resposta
        d = await open_reply(pg, "stitch-s4"); f = d.locator("form")
        ft = await f.inner_text()
        ok(await f.locator(".op-target").count() == 0 and await f.locator("input[type=radio]").count() == 0, "1 uma pendente: sem escolha redundante")
        ok(re.search(r"Você está respondendo à orientação de \d{2}/\d{2}/\d{4}, emitida pela Coordenação\.", ft) is not None, "1 identificação: data e origem da orientação respondida")
        await fill_reply(d, "RESPOSTA B24 COORDENACAO", "Ajudou")
        await submit(pg, d)
        st = await state(pg); r = sup(st, "stitch-s4"); last = r["log"][-1]
        ok(last.get("inReplyTo") == coord["id"] and last.get("replyTo") == "coordenacao", "1/5 resposta à orientação da Coordenação vinculada")
        ok(all(answered(r, o) for o in oris(r)), "7 todas respondidas")
        ok(r["state"] == "Em acompanhamento" and r["nextActor"] == "Ação da coordenação", "7/24 última resposta: Ação da coordenação")
        ok(r["state"] not in ("Concluído", "Cancelado"), "25 nenhuma conclusão automática do pedido")
        ok([x.get("inReplyTo") for x in rets(r)] == [dirx["id"], coord["id"]], "DEC-02 cada resposta com a sua orientação")
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Respondida" in det and "Seu retorno em" in det and "aguarda sua resposta" not in det.lower(), "P-12: Respondida, com a data do retorno")
        ok("Consultar seu retorno" in det, "P-12: retorno correspondente consultável")
        item = await pg.locator(".lp-ori-item").filter(has_text="Ana").first.inner_text()
        ok("Com a Coordenação" in item, "P-12: lista com a Coordenação")
        ok(await pg.locator(".lp-ori-detail .lp-ori-reply-open", has_text="Responder à Coordenação").count() == 0 and await pg.locator(".lp-ori-detail .lp-ori-reply-open", has_text="Enviar atualização sobre o pedido").count() == 1, "P-12: sem pendência, sem botão de resposta; atualização distinta (DV-03)")

        # ---------- 10 · atualização espontânea
        d = await open_reply(pg, "stitch-s4"); f = d.locator("form"); ft = await f.inner_text()
        ok("Atualização sobre o pedido".lower() in ft.lower() and "sem responder a uma orientação específica" in ft and await f.locator(".op-target, .op-target-one").count() == 0, "10 atualização espontânea distinta, sem vínculo")
        await fill_reply(d, "ATUALIZACAO ESPONTANEA B24", "Ajudou")
        await f.get_by_role("button", name="Enviar atualização").click(); await pg.wait_for_timeout(450)
        r = sup(await state(pg), "stitch-s4"); last = r["log"][-1]
        ok(last.get("kind") == "teacher-return" and "inReplyTo" not in last and "replyTo" not in last, "10 atualização sem inReplyTo inventado")
        ok(all(answered(r, o) for o in oris(r)) and r["nextActor"] == "Ação da coordenação", "10 situações das orientações e do pedido coerentes")

        # ---------- C-02, C-03, D-02
        await go(pg, "/coordenacao/pedidos/")
        rows = pg.locator("main :is(li, article, tr, a)").filter(has_text="Novo retorno").filter(has_text="Ana")
        ok(await rows.count() >= 1, "C-02: marca Novo retorno no pedido correspondente")
        c02 = await mt(pg)
        ok("Concluído" not in (await rows.first.inner_text()), "C-02: resposta recebida não é pedido concluído")
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok(h.count("Retorno à orientação de") >= 2 and "Origem da orientação: Direção" in h and "Origem da orientação: Coordenação" in h, "C-03: retorno vinculado à orientação correspondente, com a origem")
        ok("Destinatário: Coordenação" in h and h.count("· Respondida") >= 2, "C-03: destinatário e orientações respondidas individualizadas")
        ok(dirx["author"] in h, "C-03: autoria da orientação da Direção preservada")
        await go(pg, "/direcao/d-02/?s=stitch-s4")
        dt = await mt(pg)
        ok("Respondida em" in dt and "Consultar o retorno do professor" in dt and "Aguardando resposta do professor" not in dt, "D-02: situação Respondida e retorno vinculado consultável")
        await pg.evaluate("document.querySelectorAll('details.op-answer').forEach(d=>d.open=true)")
        ok("RESPOSTA B24 DIRECAO" in await mt(pg), "D-02: conteúdo do retorno à orientação da Direção")
        ok(json.dumps((await state(pg)).get("forwardings", []), sort_keys=True) == fw0, "D-02: nenhum encaminhamento criado ou alterado pela resposta")
        await go(pg, "/professor/apoio/?j=ana-v&s=stitch-s4")
        body = await mt(pg)
        ok("aguardam sua resposta" not in body and "Retorno à orientação de" in body, "P-06: sem pendência; retornos vinculados na conversa")
        await go(pg, "/professor/historico/?j=ana-v")
        card = await pg.locator("article.lp-tl-card").filter(has_text="ORIENTACAO DIRECAO REQUER B23").first.inner_text()
        ok("Respondida" in card and "Com a Coordenação" in card, "P-13: orientação Respondida e situação do pedido")

        # ---------- 8 e 9 · informativa: sem obrigação de resposta
        await go(pg, "/professor/orientacoes/?s=stitch-s2")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Informativa" in det and "Responder à Coordenação" not in det and "Enviar atualização sobre o pedido" in det, "8/9 informativa: sem botão de resposta; só a atualização sobre o pedido")

        # ---------- 20 · concorrência (orientação nova da Coordenação em stitch-s2)
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2")
        fc = pg.locator(".ls-decision form")
        await fc.locator("input[type=radio][value='Orientar o professor']").check()
        await fc.locator(".op-purpose input[value='reply']").check()
        await fc.locator("textarea.ls-shared").fill("ORIENTACAO B24 BRUNO")
        await fc.get_by_label("Responsável pelo próximo passo").fill("Camila Souza")
        await fc.get_by_label("Prioridade da coordenação").select_option("Regular")
        await fc.locator("input[type=date]").fill("2026-11-30")
        await fc.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
        d = await open_reply(pg, "stitch-s2"); await fill_reply(d, "RESPOSTA CONFLITO B24")
        await pg.evaluate("""() => { const s = JSON.parse(sessionStorage.getItem('larmonia-integrated-v1'));
          s.supports.find(x => x.id === 'stitch-s2').log.push({text:'ALTERACAO EXTERNA', at:'2026-11-13T12:00:00Z', author:'Coordenação', kind:'decision'});
          sessionStorage.setItem('larmonia-integrated-v1', JSON.stringify(s)); }""")
        before = sup(await state(pg), "stitch-s2")["log"]
        await submit(pg, d)
        alert = await d.locator("[role=alert]").all_inner_texts()
        after = sup(await state(pg), "stitch-s2")["log"]
        ok(any(STALE in a for a in alert) and after == before and after[-1]["text"] == "ALTERACAO EXTERNA", "20 conferência de concorrência: recusa clara, nada sobrescrito")
        d = await open_reply(pg, "stitch-s2"); f = d.locator("form")
        ok("emitida pela Coordenação" in await f.inner_text(), "20 após recarregar, a pendência continua identificada")
        await fill_reply(d, "RESPOSTA B24 BRUNO", "Ajudou"); await submit(pg, d)
        r = sup(await state(pg), "stitch-s2"); o = oris(r)[-1]
        ok(r["log"][-1].get("inReplyTo") == o["id"] and r["nextActor"] == "Ação da coordenação", "5 resposta à orientação da Coordenação; pedido com a Coordenação")
        ok(oris(r)[0].get("expectsReply") is False and not answered(r, oris(r)[0]), "8 a informativa continua informativa, sem resposta vinculada")

        # ---------- 11 · orientação histórica sem id
        await go(pg, "/professor/orientacoes/?s=qa-b24-hist")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("orientação vigente" in det.lower() and "Respondida" not in det and "Responder à Coordenação" in det, "11 P-12: orientação histórica como antes")
        d = await open_reply(pg, "qa-b24-hist"); f = d.locator("form")
        ok(await f.locator(".op-target, .op-target-one").count() == 0, "11 sem identificador: nenhum vínculo oferecido")
        await fill_reply(d, "RETORNO B24 HISTORICO"); await submit(pg, d)
        r = sup(await state(pg), "qa-b24-hist")
        ok(r["log"][-1].get("kind") == "teacher-return" and "inReplyTo" not in r["log"][-1] and r["nextActor"] == "Ação da coordenação", "11 retorno sem vínculo e próximo passo como antes")
        ok(r["log"][1] == S["supports"][-2]["log"][1], "11 registro histórico intacto, sem id retroativo")

        # ---------- 12 · resposta histórica sem vínculo
        await go(pg, "/professor/orientacoes/?s=qa-b24-resp-antiga")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Respondida" not in det and "Você enviou um retorno ao pedido em" in det, "12 P-12: retorno antigo não presumido como resposta; o fato fica informado")
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=qa-b24-resp-antiga")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Retorno à orientação de" not in h and "Respondida" not in h, "12 C-03: resposta histórica permanece vinculada só ao pedido")

        # ---------- 13 · pedido encerrado
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        ok(await pg.locator(".lp-ori-detail .lp-ori-reply-open").count() == 0 and await pg.locator(".lp-ori-detail form").count() == 0, "13 P-12: pedido encerrado sem resposta")
        await go(pg, "/professor/apoio/?j=luiza-b&s=stitch-s3")
        ok(await pg.locator("main form button[type=submit]").count() == 0, "13 P-06: pedido encerrado sem formulário de retorno")

        # ---------- 14 · professor titular alterado (Helena com outro titular na semente)
        await go(pg, "/professor/orientacoes/?s=stitch-s1")
        ok("ORIENTACAO HELENA B23" not in await mt(pg), "14 P-12: orientação da Jornada transferida não é respondida pelo professor anterior")
        r = sup(await state(pg), "stitch-s1")
        ok(not rets(r) and r["nextActor"] == "Aguardando professor", "14 pendência preservada para o titular atual")

        # ---------- 15 · Núcleo Singular (Luiza): emissão que requer resposta e resposta vinculada
        await go(pg, "/coordenacao/singular/?j=luiza-b")
        g0 = (await state(pg))["professor"]["singular"]["luiza-b"]
        fs = pg.locator(".lg-decision form")
        await fs.locator('label.field:has(> span:text-is("Decisão")) select').select_option("Ajustar plano"); await pg.wait_for_timeout(150)
        await fs.locator('label.field:has(> span:text-is("Estratégias para a aula · compartilhado")) textarea').fill("Estratégia B24 com resposta.")
        await fs.locator('label.field:has(> span:text-is("Síntese da decisão · restrito")) :is(textarea, input)').fill("SINTESE RESTRITA B24")
        await fs.locator(".op-purpose input[value='reply']").check()
        await fs.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300); await confirm(pg)
        st = await state(pg); g1 = st["professor"]["singular"]["luiza-b"]; sid = g1["supportId"]; o = oris(sup(st, sid))[-1]
        ok(o.get("expectsReply") is True and o.get("origin") == "coordenacao" and g1["version"] == g0["version"] + 1, "15 C-11: orientação do Singular que requer resposta (DN-03 preservada)")
        d = await open_reply(pg, sid); f = d.locator("form")
        ok("emitida pela Coordenação" in await f.inner_text(), "15 P-12: orientação do Singular identificada")
        await fill_reply(d, "RESPOSTA B24 SINGULAR", "Ajudou"); await submit(pg, d)
        st = await state(pg); r = sup(st, sid)
        ok(r["log"][-1].get("inReplyTo") == o["id"], "15 resposta vinculada no pedido associado ao Singular")
        ok(st["professor"]["singular"]["luiza-b"] == g1, "15 plano do Singular inalterado pela resposta (versão e campos)")
        blob = json.dumps(st["supports"], ensure_ascii=False)
        ok("SINTESE RESTRITA B24" not in blob and "FUNDAMENTACAO RESTRITA" not in blob, "22 informações restritas fora dos pedidos")

        # ---------- 19, 23
        st = await state(pg)
        ok(json.dumps(st["professor"].get("plans"), sort_keys=True) == plans0, "23 planejamento privado inalterado")
        old = {s["id"]: s for s in st0["supports"]}
        ok(all(s["log"][:len(old[s["id"]]["log"])] == old[s["id"]]["log"] for s in st["supports"] if s["id"] in old), "19 histórico completo preservado em todos os pedidos")
        if OUT: json.dump(st, open(OUT, "w"), ensure_ascii=False)

        # ---------- 21 · sessão anterior (semente c14, sem ids nem finalidade)
        c2 = await b.new_context(viewport={"width": 390, "height": 844})
        c14 = open(os.path.join(HERE, "..", "qa-state-c14.json")).read()
        await c2.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(c14))
        mp = await c2.new_page(); mp.on("pageerror", lambda e: errs.append(str(e)))
        await mp.goto(B + "/professor/orientacoes/"); await mp.wait_for_load_state("networkidle"); await mp.wait_for_timeout(300)
        ok("Recuperação" not in await mp.locator("body").inner_text() and "Respondida" not in await mp.locator("main").inner_text(), "21 sessão anterior lida sem recuperação e sem situação presumida")
        await c2.close()

        # ---------- 390 px: escolha da orientação sem rolagem horizontal
        c3 = await b.new_context(viewport={"width": 390, "height": 844}); await c3.add_init_script(INIT)
        m = await c3.new_page(); m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(B + "/professor/orientacoes/?s=stitch-s4"); await m.wait_for_load_state("networkidle"); await m.wait_for_timeout(350)
        await m.locator(".lp-ori-detail .lp-ori-reply-open").click(); await m.wait_for_timeout(200)
        ok(await m.locator(".op-target .op-purpose-option").count() == 2 and await m.evaluate("document.documentElement.scrollWidth <= innerWidth"), "390 px: escolha visível, sem rolagem horizontal")
        await m.goto(B + "/professor/apoio/?j=ana-v&s=stitch-s4"); await m.wait_for_load_state("networkidle"); await m.wait_for_timeout(350)
        ok(await m.locator(".op-target").count() == 1 and await m.evaluate("document.documentElement.scrollWidth <= innerWidth"), "390 px P-06: escolha no formulário existente, sem rolagem horizontal")
        await c3.close()
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
