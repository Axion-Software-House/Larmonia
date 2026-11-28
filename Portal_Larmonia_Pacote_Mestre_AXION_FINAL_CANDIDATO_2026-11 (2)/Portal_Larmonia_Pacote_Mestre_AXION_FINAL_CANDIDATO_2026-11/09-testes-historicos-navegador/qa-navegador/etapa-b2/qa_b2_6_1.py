"""QA de navegador · B2.6.1: pertinência na reabertura (DB26-01), responsabilidade nos encaminhamentos (DB26-02),
atualização espontânea (DB26-03) e cartão da P-13 (DB26-04). Autorização complementar B2.6.1, seção 13.
Semente: ../qa-state-b26.json (estado final do qa_b2_6.py; dados fictícios). Nenhuma semente é alterada.
Uso: python3 qa_b2_6_1.py <url> [estado-final.json]"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "..", "qa-state-b26.json")))
SEED = json.dumps(S)
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
REQ = "Indique, para cada solicitação anterior, se ela foi mantida ou ficou sem efeito."
HELP = "Informe o responsável pelo acompanhamento desta providência na Coordenação. A atuação direta da Direção ocorre pelos fluxos institucionais próprios."
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(s, sid): return next(x for x in s["supports"] if x["id"] == sid)
def pub(r): return [l for l in r["log"] if not l.get("internal")]
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def mt(pg): return await pg.locator("main").inner_text()
async def form(pg, sid, person, acting=False):
    await go(pg, f"/coordenacao/pedido/?j={person}&s={sid}" + ("&acting=direcao" if acting else ""))
    return pg.locator(".ls-decision form")
async def fill(f, action, text, reason=None, just=None):
    await f.locator(f"input[type=radio][value='{action}']").check()
    if reason is not None: await f.locator("textarea.ls-reason").fill(reason)
    await f.locator("textarea.ls-shared").fill(text)
    if just: await f.locator("textarea.ls-just").fill(just)
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    if action not in ("Encerrar pedido", "Cancelar pedido"): await f.locator("input[type=date]").fill("2026-11-30")
async def submit(pg, f):
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(300)
    return await pg.locator("dialog[open]").count() == 1
async def confirm(pg):
    dlg = pg.locator("dialog[open]"); t = await dlg.inner_text()
    await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(450); return t
async def close_support(pg, sid, person, acting=False):
    f = await form(pg, sid, person, acting); await fill(f, "Encerrar pedido", "Encerrado para a B2.6.1.")
    await submit(pg, f); await confirm(pg)
async def choose(f, choices):
    items = f.locator(".op-pertinence-item")
    for i, c in enumerate(choices):
        if c: await items.nth(i).locator(f"input[value='{c}']").check()
async def p13_card(pg, person, text):
    await go(pg, f"/professor/historico/?j={person}")
    return pg.locator("article.lp-tl-card").filter(has_text=text).first
async def open_reply(pg, sid):
    await go(pg, f"/professor/orientacoes/?s={sid}")
    d = pg.locator(".lp-ori-detail")
    if await d.locator("form").count() == 0:
        await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
    return d

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        s0 = await st(pg); plans0 = json.dumps(s0["professor"].get("plans"), sort_keys=True)

        # ---------- 18 · reabertura histórica sem avaliação (stitch-s3, reaberto antes da B2.6.1): preservada
        r1 = sup(s0, "stitch-s3")
        ok(r1["state"] == "Reaberto" and not any("pertinence" in l for l in r1["log"]), "18 semente: reabertura histórica sem avaliação registrada")
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Complemento pendente" in det and "retomad" not in det.lower() and "Sem efeito" not in det, "18 P-12: comportamento histórico preservado, sem retomada nem dispensa presumidas")

        # ---------- 1 · reabertura sem pendências (stitch-s2): sem bloco, fluxo normal
        f = await form(pg, "stitch-s2", "bruno-v")
        ok(await f.locator(".op-pertinence").count() == 0, "1 sem pendências anteriores: nenhum bloco de avaliação")
        await fill(f, "Reabrir pedido", "Retomamos.", "Revisão pedida pela família.")
        dlg_ok = await submit(pg, f); t = await confirm(pg)
        r = sup(await st(pg), "stitch-s2"); e = pub(r)[-1]
        ok(dlg_ok and "Solicitações anteriores" not in t and r["state"] == "Reaberto" and r["nextActor"] == "Ação da coordenação" and "pertinence" not in e, "1 reabertura normal: Reaberto, com a Coordenação, sem campo novo")

        # ---------- 2 a 15 · várias pendências (stitch-s4: orientação e complemento sem resposta)
        s = await st(pg); r4 = sup(s, "stitch-s4")
        ori = next(l for l in reversed(r4["log"]) if l.get("kind") == "orientation" and l.get("text") == "ORIENTACAO PA-B26-01")
        com = next(l for l in reversed(r4["log"]) if l.get("decision") == "Solicitar complemento" and l.get("text") == "COMPLEMENTO PA-B26-01")
        await close_support(pg, "stitch-s4", "ana-v")
        before = sup(await st(pg), "stitch-s4")["log"]
        f = await form(pg, "stitch-s4", "ana-v")
        items = f.locator(".op-pertinence-item")
        ft = await f.inner_text()
        ok(await items.count() == 2, "4 várias pendências: um grupo por solicitação")
        ok(await f.locator(".op-pertinence input:checked").count() == 0, "5 nenhuma opção pré-selecionada")
        leg = [await items.nth(i).locator("legend").inner_text() for i in range(2)]
        ok(leg[0].startswith("Orientação da Coordenação ·") and leg[1].startswith("Pedido de complemento ·") and "Origem: Coordenação" in leg[1], "2/3 identificação: tipo, data original e origem registrada")
        ok("ORIENTACAO PA-B26-01" in await items.nth(0).inner_text() and "COMPLEMENTO PA-B26-01" in await items.nth(1).inner_text(), "resumo do conteúdo de cada solicitação")
        order = await f.evaluate("f => { const r = f.querySelector('textarea.ls-reason').closest('.ls-field'), p = f.querySelector('.op-pertinence'), s = f.querySelector('textarea.ls-shared'); return !!(r.compareDocumentPosition(p) & 4) && !!(p.compareDocumentPosition(s) & 4) }")
        ok(order, "posição aprovada: depois do motivo, antes da comunicação ao professor")
        await fill(f, "Reabrir pedido", "Retomamos o acompanhamento.", "Nova necessidade apontada pela família.", "FUNDAMENTO RESTRITO B261")
        ok(not await submit(pg, f) and REQ in await f.locator(".op-pertinence [role=alert]").inner_text(), "6 sem avaliação: conferência não abre; mensagem acessível")
        await choose(f, ["mantida", None])
        ok(not await submit(pg, f) and await f.locator(".op-pertinence [role=alert]").count() == 1, "7 avaliação incompleta recusada")
        ok("Defina cada solicitação" in await f.locator(".op-pertinence-next").inner_text(), "resumo dinâmico aguarda todas as escolhas")
        await choose(f, ["sem-efeito", "sem-efeito"])
        ok("com a Coordenação (nenhuma solicitação mantida)" in await f.locator(".op-pertinence-next").inner_text(), "13 resumo dinâmico: nenhuma mantida, Coordenação")
        await choose(f, ["mantida", "sem-efeito"])
        nx = await f.locator(".op-pertinence-next").inner_text(); after = await f.locator(".ls-after").inner_text()
        ok("Próximo passo após a reabertura: com o professor" in nx and "1 solicitação mantida" in nx and "Aguardando professor" in after, "12 resumo dinâmico e situação após registro: com o professor")
        ok(await f.locator(".op-pertinence [role=alert]").count() == 0, "mensagem some com a avaliação completa")
        await f.locator("textarea.ls-reason").fill("  ")
        ok(not await submit(pg, f), "15 motivo obrigatório preservado com a avaliação completa")
        await f.locator("textarea.ls-reason").fill("Nova necessidade apontada pela família.")
        ok(await submit(pg, f), "conferência abre com a avaliação completa")
        t = await confirm(pg)
        ok("Solicitações anteriores:" in t and "Orientação da Coordenação de" in t and "Mantida" in t and "Sem efeito" in t and "Próximo passo: com o professor" in t, "resumo de conferência antes do registro")
        r = sup(await st(pg), "stitch-s4"); e = pub(r)[-1]
        ok(r["state"] == "Reaberto" and r["nextActor"] == "Aguardando professor", "12 Reaberto, próximo ator com o professor")
        ok(e.get("pertinence") == [{"ref": ori["id"], "result": "mantida"}, {"ref": com["id"], "result": "sem-efeito"}], "15 pertinência registrada na entrada da reabertura, pelos identificadores reais")
        ok(e.get("reason") == "Nova necessidade apontada pela família." and e.get("origin") == "coordenacao" and e.get("author"), "15/16 motivo, autoria e origem da Coordenação preservados")
        ok(r["log"][:len(before)] == before, "14 histórico original preservado (orientação e complemento intactos)")

        # 10, 11, 20, 37 · P-12, P-06 e C-03 coerentes
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Orientação retomada em" in det and "Data original preservada" in det, "10 P-12: orientação retomada, com a data original")
        ok("Sem efeito após reabertura" in det and "Decisão registrada na reabertura de" in det, "11 P-12: complemento sem efeito, decisão da reabertura identificada")
        ok("Atendido" not in det.split("COMPLEMENTO PA-B26-01")[1][:200] and "Respondida" not in det.split("ORIENTACAO PA-B26-01")[1][:120], "11 sem efeito nunca aparece como Atendido ou Respondida")
        ok(await pg.locator(".lp-ori-detail .lp-ori-reply-open", has_text="Responder à Coordenação").count() == 1 and "Com a Coordenação" not in det, "37 P-12: uma ação de resposta, sem a etiqueta contraditória")
        item = await pg.locator(".lp-ori-item").filter(has_text="Ana").first.inner_text()
        ok("Aguardando sua resposta" in item and "aguardam" not in item.lower(), "contador: só a solicitação mantida é pendente")
        await go(pg, "/professor/apoio/?j=ana-v&s=stitch-s4")
        body = await mt(pg)
        ok("Próximo passo com você" in body and "Uma orientação aguarda sua resposta" in body and "Próximo passo com a coordenação" not in body, "37 P-06: mesmo direcionamento da P-12")
        ok("Pertinência:" in body and "FUNDAMENTO RESTRITO B261" not in body, "40 P-06: pertinência visível; justificativa restrita fora")
        d = await open_reply(pg, "stitch-s4"); fr = d.locator("form")
        ok(await fr.locator(".op-target").count() == 0 and "Você está respondendo à orientação" in await fr.inner_text(), "20 sem resposta para a solicitação sem efeito: só a mantida é alvo")
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Pertinência: Orientação da Coordenação" in h and "Mantida" in h and "Sem efeito após reabertura" in h and "Retomada em" in h, "C-03: histórico com pertinência, retomada e sem efeito")
        await go(pg, "/direcao/d-02/?s=stitch-s4")
        dm = await mt(pg)
        ok("Pertinência:" in dm and "Sem efeito após reabertura" in dm, "38 D-02: pertinência e situação no histórico")

        # 19 · resposta vinculada à orientação retomada
        d = await open_reply(pg, "stitch-s4")
        await d.get_by_label("Como a orientação ajudou?").select_option("Ajudou")
        await d.locator("form textarea").first.fill("RESPOSTA RETOMADA B261")
        await d.locator("form button[type=submit]").click(); await pg.wait_for_timeout(450)
        r = sup(await st(pg), "stitch-s4"); e = r["log"][-1]
        ok(e.get("inReplyTo") == ori["id"] and "returnKind" not in e and r["nextActor"] == "Ação da coordenação" and r["state"] == "Em acompanhamento", "19 resposta vinculada à retomada; complemento sem efeito não segura o pedido")

        # 33 · P-13: último registro é a resposta
        card = await p13_card(pg, "ana-v", "Dúvida metodológica")
        head = await card.locator(".lp-tl-card-head").inner_text()
        ok("Prof(a) Marina Alves" in head and "Resposta à orientação" in head, "33/34 P-13: data e autoria da resposta, com a natureza do registro")

        # ---------- 25, 29 · atualização espontânea (stitch-s4 sem pendência, com a Coordenação)
        d = await open_reply(pg, "stitch-s4"); fr = d.locator("form"); ftx = await fr.inner_text()
        ok("atualização sobre o pedido" in ftx.lower() and await fr.get_by_label("Como a orientação ajudou?").count() == 0, "29 atualização espontânea sem a pergunta sobre a orientação")
        await fr.locator("textarea").first.fill("ATUALIZACAO ESPONTANEA B261")
        await fr.get_by_role("button", name="Enviar atualização").click(); await pg.wait_for_timeout(450)
        r = sup(await st(pg), "stitch-s4"); e = r["log"][-1]
        ok(e.get("returnKind") == "atualizacao" and "inReplyTo" not in e and "replyTo" not in e and e.get("outcome") == "", "25 returnKind gravado, sem vínculo nem destinatário inventados")
        ok(e.get("author") == "Prof(a) Marina Alves", "autoria real da atualização")
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Atualização espontânea sobre o pedido" in h, "25 C-03: atualização espontânea identificada")
        card = await p13_card(pg, "ana-v", "Dúvida metodológica")
        ok("Atualização espontânea sobre o pedido" in await card.locator(".lp-tl-card-head").inner_text(), "P-13: natureza do último registro (atualização)")
        # 26, 27, 28 · rótulos existentes preservados
        await card.evaluate("c => c.querySelectorAll('details').forEach(d => d.open = true)"); await pg.wait_for_timeout(150)
        ct = await card.inner_text()
        ok("Retorno à orientação de" in ct and "Complemento ao pedido de" in ct, "26/27 resposta e complemento vinculados mantêm seus rótulos")
        card = await p13_card(pg, "bruno-v", "ORIENTACAO HISTORICA SEM ID")
        await card.evaluate("c => c.querySelectorAll('details').forEach(d => d.open = true)"); await pg.wait_for_timeout(150)
        ct = await card.inner_text()
        ok("Atualização espontânea" not in ct, "28 retorno histórico: nenhuma espontaneidade inferida")
        # 35 · registro sem autoria (decisão antiga sem autor é o último registro)
        ok("Autoria não informada" in await card.locator(".lp-tl-card-head").inner_text(), "35 P-13: último registro sem autoria, rótulo neutro")
        ok("Ana Lima" not in await card.locator(".lp-tl-card-head").inner_text(), "35 autoria da orientação não atribuída ao último registro")

        # ---------- 3, 31 · complemento pendente mantido (stitch-s3, Luiza) e P-13 com reabertura
        await close_support(pg, "stitch-s3", "luiza-b")
        f = await form(pg, "stitch-s3", "luiza-b")
        ok(await f.locator(".op-pertinence-item").count() == 1 and "Pedido de complemento" in await f.locator(".op-pertinence-item legend").inner_text(), "3 complemento pendente: um grupo, identificado como complemento")
        ok("envio do professor" in await f.locator(".op-pertinence-item").inner_text(), "3 textos do complemento falam em envio")
        await fill(f, "Reabrir pedido", "Retomamos.", "Família pediu revisão do envio.")
        await choose(f, ["mantida"]); await submit(pg, f); await confirm(pg)
        r = sup(await st(pg), "stitch-s3")
        ok(r["nextActor"] == "Aguardando professor" and r["state"] == "Reaberto", "3/12 complemento mantido: com o professor")
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Pedido de complemento retomado em" in det and await pg.locator(".lp-ori-detail .lp-ori-reply-open", has_text="Enviar complemento").count() == 1, "3 P-12: complemento retomado, com ação de envio")
        ok("Enviar o complemento pedido pela Coordenação." in det, "próximo passo do professor coerente com o complemento retomado")
        card = await p13_card(pg, "luiza-b", "Alinhamento periódico")
        head = await card.locator(".lp-tl-card-head").inner_text()
        ok("Reabertura de pedido" in head and "Priscilla" not in head, "31/34 P-13: data da reabertura com a autoria da reabertura, não da orientação anterior")
        ok("Orientação da Direção: Informativa · emitida em 13/11/2026 por Priscilla" in await card.inner_text(), "34 orientação identificada com a própria data e autoria")

        # ---------- 2, 13, 17 · uma orientação pendente; Direção atuando, sem efeito (qa-b24-resp-antiga, Ana)
        SID = "qa-b24-resp-antiga"
        await close_support(pg, SID, "ana-v", acting=True)
        f = await form(pg, SID, "ana-v", acting=True)
        ok(await f.locator(".op-pertinence-item").count() == 1, "2 uma orientação pendente: um grupo")
        await fill(f, "Reabrir pedido", "Retomada pela Direção.", "Decisão da Direção após conversa com a família.")
        await choose(f, ["sem-efeito"]); await submit(pg, f); await confirm(pg)
        r = sup(await st(pg), SID); e = pub(r)[-1]
        ok(e.get("origin") == "direcao" and "Direção" in e.get("author", "") and e["pertinence"][0]["result"] == "sem-efeito", "17 Direção atuando: autoria e origem da Direção")
        ok(r["nextActor"] == "Ação da coordenação", "13 nenhuma mantida: próximo ator com a Coordenação")
        await go(pg, f"/professor/orientacoes/?s={SID}")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Sem efeito após reabertura" in det and await pg.locator(".lp-ori-detail .lp-ori-reply-open", has_text="Responder à Coordenação").count() == 0, "20 sem efeito: sem botão de resposta")
        # 32 · último registro é uma orientação (Direção)
        f = await form(pg, SID, "ana-v", acting=True)
        await f.locator("input[type=radio][value='Orientar o professor']").check()
        await f.locator(".op-purpose input[value='info']").check()
        await f.locator("textarea.ls-shared").fill("ORIENTACAO DIRECAO B261")
        await f.get_by_label("Prioridade da coordenação").select_option("Regular"); await f.locator("input[type=date]").fill("2026-11-30")
        await submit(pg, f); await confirm(pg)
        card = await p13_card(pg, "ana-v", "ORIENTACAO DIRECAO B261")
        head = await card.locator(".lp-tl-card-head").inner_text()
        ok("Priscilla" in head and "Orientação pedagógica" in head, "32 P-13: último registro é a orientação, com sua autoria")

        # ---------- 23 · texto de ajuda da D-02; 21, 22, 24 preservados
        await go(pg, "/direcao/d-02/?s=stitch-s2")
        dm = await mt(pg)
        ok(HELP in dm, "23 D-02: texto de ajuda aprovado junto do responsável")
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=stitch-s2")
        c3 = await mt(pg)
        ok("Encaminhamento" in c3 or "encaminhamento" in c3, "22/24 encaminhamento continua com a Coordenação na C-03 (fluxo do B2.2)")

        # ---------- 36 · integridade da linha do tempo
        await go(pg, "/professor/historico/?j=ana-v")
        dates = await pg.locator("article.lp-tl-card time.lp-tl-date").evaluate_all("ts => ts.map(t => t.getAttribute('datetime'))")
        ok(dates == sorted(dates, reverse=True) and len(dates) > 3, "36 linha do tempo em ordem, sem cartão perdido")

        # ---------- 40 · nada restrito exposto
        for path in ("/professor/apoio/?j=ana-v&s=stitch-s4", "/professor/orientacoes/?s=stitch-s4", "/professor/historico/?j=ana-v"):
            await go(pg, path)
            await pg.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
            ok("FUNDAMENTO RESTRITO B261" not in await pg.locator("body").inner_text(), "40 restrito fora de " + path.split("?")[0])

        s = await st(pg)
        ok(json.dumps(s["professor"].get("plans"), sort_keys=True) == plans0, "planejamento privado inalterado")
        ok(all(x["log"][:len(next(y for y in S["supports"] if y["id"] == x["id"])["log"])] == next(y for y in S["supports"] if y["id"] == x["id"])["log"] for x in s["supports"] if any(y["id"] == x["id"] for y in S["supports"])), "histórico anterior preservado em todos os pedidos")
        if OUT: json.dump(s, open(OUT, "w"), ensure_ascii=False)
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
