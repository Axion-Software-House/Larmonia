"""QA de navegador · B2.3 (VIS-03, DV-01 a DV-08): finalidade, origem, destinatário e situação das orientações.
Semente: ../qa-state-c14.json, com titularidade de demonstração (Ana, Bruno e Luiza com a professora da área P).
Fluxos reais pelas telas C-03, D-02, C-08, C-11, C-06, P-12, P-06, P-13. Nenhum dado real.
Uso: python3 qa_b2_3.py [url]  (padrão http://localhost:4180/nova)."""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
HERE = os.path.dirname(os.path.abspath(__file__))
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
S = json.load(open(os.path.join(HERE, "..", "qa-state-c14.json")))
for j in ("ana-v", "bruno-v", "luiza-b"): S["coordination"]["teachers"].pop(j, None)
S["coordination"]["transitions"] = [t for t in S["coordination"]["transitions"] if t.get("pid") not in ("ana-v", "bruno-v", "luiza-b")]
SEED = json.dumps(S)
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
async def state(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(st, sid): return [s for s in st["supports"] if s["id"] == sid][0]
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def mt(pg): return await pg.locator("main").inner_text()
async def confirm(pg):
    dlg = pg.locator("dialog[open]"); txt = await dlg.inner_text()
    await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(400); return txt

async def c03(pg, sid, person, purpose, text, action="Orientar o professor", acting="", submit=True):
    await go(pg, f"/coordenacao/pedido/?j={person}&s={sid}{acting}")
    f = pg.locator(".ls-decision form")
    await f.locator(f"input[type=radio][value='{action}']").check()
    if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
    await f.locator("textarea.ls-shared").fill(text)
    await f.get_by_label("Responsável pelo próximo passo").fill("Camila Souza")
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    if action != "Encerrar pedido": await f.locator("input[type=date]").fill("2026-11-30")
    after = await f.locator(".ls-after").inner_text()
    if not submit: return after
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
    return after

async def d02(pg, sid, purpose, text, fill_specific=True):
    await go(pg, f"/direcao/d-02/?s={sid}")
    f = pg.locator("main form.record-form").first
    await f.get_by_label("Decisão e fundamentação").fill("FUNDAMENTACAO RESTRITA B23 " + sid)
    await f.get_by_label("Prazo · próxima revisão").fill("2026-11-30")
    await f.get_by_label("Compartilhamento com o professor").select_option("Orientação específica ao professor"); await pg.wait_for_timeout(200)
    await f.get_by_label("Orientação compartilhável com o professor").fill(text)
    if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check(); await pg.wait_for_timeout(150)
    return f

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        st0 = await state(pg); plans0 = json.dumps(st0["professor"].get("plans"), sort_keys=True)

        # ---------- C-03 · posição, sem pré-seleção, obrigatoriedade (DV-01, DV-02)
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        f = pg.locator(".ls-decision form")
        order = await pg.evaluate("""() => { const f = document.querySelector('.ls-decision form');
          const a = f.querySelector('.ls-recipient'), b = f.querySelector('.op-purpose'), c = f.querySelector('textarea.ls-shared');
          return !!(a && b && c) && !!(a.compareDocumentPosition(b) & 4) && !!(b.compareDocumentPosition(c) & 4); }""")
        ok(order, "C-03: finalidade entre Destinatário e Orientação ao professor")
        ok(await f.locator(".op-purpose input:checked").count() == 0, "C-03: nenhuma finalidade pré-selecionada (DV-02)")
        ok(await f.locator(".op-purpose label").count() == 2 and "O professor envia uma devolutiva" in await f.locator(".op-purpose").inner_text(), "C-03: duas opções visíveis com explicação (DV-01)")
        await f.locator(f"input[type=radio][value='Manter em acompanhamento']").check(); await pg.wait_for_timeout(100)
        ok(await f.locator(".op-purpose").count() == 0, "C-03: finalidade só na ação Orientar professor")
        before = len(sup(await state(pg), "stitch-s4")["log"])
        await c03(pg, "stitch-s4", "ana-v", None, "SEM FINALIDADE")
        ok(len(sup(await state(pg), "stitch-s4")["log"]) == before and await pg.locator("dialog[open]").count() == 0, "C-03: sem finalidade nada é registrado")
        after = await c03(pg, "stitch-s4", "ana-v", "reply", "ORIENTACAO COORD REQUER B23", submit=False)
        ok('"Orientação disponível"' in after and "Aguardando resposta" in after, "C-03: situação após registro conforme Requer resposta")
        await pg.locator(".ls-decision .ls-submit").click(); await pg.wait_for_timeout(250)
        d = await confirm(pg)
        ok("Requer resposta" in d, "C-03: conferência mostra a finalidade")
        st = await state(pg); r = sup(st, "stitch-s4"); l = r["log"][-1]
        ok(l.get("expectsReply") is True and l.get("replyTo") == "coordenacao" and l.get("origin") == "coordenacao" and l.get("id"), "1 C-03: requer resposta gravada com finalidade, destinatário e origem")
        ok(r["state"] == "Orientação disponível" and r["nextActor"] == "Aguardando professor", "1 C-03: pedido com o professor")
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        ok("Orientação ao professor · Requer resposta · Aguardando resposta" in await mt(pg), "C-03: finalidade identificável no histórico")

        # ---------- D-02 · rótulo (DV-04), finalidade, DV-08, origem Direção, DEC-01
        await go(pg, "/direcao/d-02/?s=stitch-s4")
        labels = await pg.locator("main form.record-form label.field > span").all_inner_texts()
        ok("Compartilhamento com o professor" in labels and "Encaminhamento" not in labels, "DV-04: rótulo Compartilhamento com o professor")
        ok(await pg.locator("main form.record-form .op-purpose").count() == 0, "D-02: finalidade só com orientação específica")
        f = await d02(pg, "stitch-s4", None, "ORIENTACAO DIRECAO REQUER B23")
        ok(await f.locator(".op-purpose input:checked").count() == 0, "D-02: sem pré-seleção")
        await f.locator(".ls-submit, button[type=submit]").first.click(); await pg.wait_for_timeout(250)
        ok(await pg.locator("dialog[open]").count() == 0 and await f.locator(".op-purpose input:invalid").count() >= 1, "D-02: finalidade obrigatória (validação do formulário)")
        await f.locator(".op-purpose input[value='reply']").check(); await pg.wait_for_timeout(150)
        t = await f.inner_text()
        ok("Situação após registro" in t and "Orientação disponível" in t and "Aguardando resposta" in t, "DV-08: efeito de Requer resposta")
        await f.locator(".op-purpose input[value='info']").check(); await pg.wait_for_timeout(150)
        ok("inalterada" in await f.inner_text(), "DV-08: efeito de Informativa")
        await f.locator(".op-purpose input[value='reply']").check()
        await f.locator("button[type=submit]").first.click(); await pg.wait_for_timeout(250)
        d = await confirm(pg)
        st = await state(pg); r = sup(st, "stitch-s4"); l = r["log"][-1]
        ok(l.get("origin") == "direcao" and l.get("replyTo") == "coordenacao" and l.get("expectsReply") is True, "2 D-02: origem Direção, resposta à Coordenação")
        ok(r["state"] == "Orientação disponível" and r["nextActor"] == "Aguardando professor", "2 D-02: pedido com o professor (DV-08)")
        rec = st["institutional"].get("decision:stitch-s4", {})
        ok("__finalidade" not in json.dumps(rec) and "FUNDAMENTACAO RESTRITA B23" not in json.dumps(st["supports"]), "D-02: finalidade fora da decisão; fundamentação fora do pedido")
        await go(pg, "/direcao/d-02/?s=stitch-s4")
        ok("Aguardando resposta do professor" in await mt(pg), "D-02: situação de cada orientação na lista")

        # ---------- C-03 informativa (bruno)
        prev = dict(sup(await state(pg), "stitch-s2"))
        await c03(pg, "stitch-s2", "bruno-v", "info", "ORIENTACAO INFORMATIVA B23")
        await confirm(pg)
        r = sup(await state(pg), "stitch-s2")
        ok(r["state"] == prev["state"] and r["nextActor"] == prev["nextActor"] and r["log"][-1].get("expectsReply") is False and "replyTo" not in r["log"][-1], "3 informativa: situação e próximo ator inalterados, sem destinatário de resposta")

        # ---------- Encerramento pela Direção (luiza) e D-02 em pedido encerrado (DV-07)
        await c03(pg, "stitch-s3", "luiza-b", None, "Encerrado pela Direção", action="Encerrar pedido", acting="&acting=direcao")
        await confirm(pg)
        r = sup(await state(pg), "stitch-s3")
        ok(r["state"] == "Concluído" and r["log"][-1].get("origin") == "direcao", "14 encerramento pela Direção registrado com origem")
        f = await d02(pg, "stitch-s3", None, "ORIENTACAO ENCERRADO B23")
        ok(await f.locator(".op-purpose input[value='reply']").is_disabled() and "Pedido encerrado" in await f.inner_text() and "reabrir o pedido" in await f.inner_text(), "7 DV-07: Requer resposta indisponível, com os caminhos da DI-04")
        await f.locator(".op-purpose input[value='info']").check()
        await f.locator("button[type=submit]").first.click(); await pg.wait_for_timeout(250)
        await confirm(pg)
        r = sup(await state(pg), "stitch-s3")
        ok(r["state"] == "Concluído" and r["log"][-1].get("expectsReply") is False and r["log"][-1]["text"] == "ORIENTACAO ENCERRADO B23", "7 informativa em pedido encerrado: pedido continua encerrado")

        # ---------- Destinatário atual na C-03 e troca definitiva (helena: troca para Prof. Rafael Mendonça na semente)
        await go(pg, "/coordenacao/pedido/?j=helena-v&s=stitch-s1")
        ok("Destinatário: Prof. Rafael Mendonça" in await mt(pg), "13 C-03: destinatário é o titular atual")
        await c03(pg, "stitch-s1", "helena-v", "reply", "ORIENTACAO HELENA B23")
        await confirm(pg)

        # ---------- C-08 com a Direção atuando
        await go(pg, "/coordenacao/nivelamento/?j=helena-v&c=cic-niv-2026-2&acting=direcao")
        await pg.evaluate("document.querySelectorAll('details.ln-orient').forEach(d=>d.open=true)")
        f = pg.locator("details.ln-orient form").last
        ok(await f.locator(".op-purpose").count() == 1 and await f.locator(".op-purpose input:checked").count() == 0, "C-08: finalidade sem pré-seleção")
        await f.get_by_label("Orientação sobre esta leitura").fill("ORIENTACAO C08 B23")
        await f.get_by_label("Próxima revisão").fill("2026-11-30")
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(250)
        ok(await pg.locator("dialog[open]").count() == 0 and await f.locator(".op-purpose input:invalid").count() >= 1, "C-08: finalidade obrigatória (validação do formulário)")
        await f.locator(".op-purpose input[value='reply']").check()
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(250)
        await confirm(pg)
        st = await state(pg); r = [s for s in st["supports"] if s["person"] == "helena-v" and s["kind"] == "Leitura pedagógica"][-1]; l = r["log"][-1]
        ok(l.get("origin") == "direcao" and l.get("expectsReply") is True and r["state"] == "Orientação disponível" and r["nextActor"] == "Aguardando professor", "9 C-08 com a Direção: origem, finalidade e regra comum")

        # ---------- C-11 com a Direção atuando
        await go(pg, "/coordenacao/singular/?j=helena-v&acting=direcao")
        f = pg.locator("main form.record-form").filter(has=pg.get_by_label("Síntese da decisão · restrito")).first
        # DN-03: "Manter" (ação inicial) não emite orientação; a C-11 avisa e não pede finalidade.
        ok(await f.locator(".op-purpose").count() == 0 and "sem enviar uma nova orientação ao professor" in await f.inner_text(), "C-11: Manter sem emissão, com aviso discreto e sem finalidade (DN-03)")
        await f.locator("select").first.select_option("Encerrar acompanhamento"); await pg.wait_for_timeout(150)
        ok(await f.locator(".op-purpose").count() == 0, "C-11: encerrar (sem orientação) não exige finalidade (DV-02, exceção)")
        await f.locator("select").first.select_option("Ajustar plano"); await pg.wait_for_timeout(150)
        await f.get_by_label("Estratégias para a aula · compartilhado").fill("Apresentar uma proposta por vez.\nPausa combinada a cada bloco.")
        ok(await f.locator(".op-purpose").count() == 1, "C-11: finalidade na decisão que emite orientação (estratégias alteradas)")
        await f.get_by_label("Síntese da decisão · restrito").fill("SINTESE RESTRITA B23")
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(250)
        ok(await pg.locator("dialog[open]").count() == 0, "C-11: emissão exige finalidade")
        await f.locator(".op-purpose input[value='info']").check()
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(250)
        await confirm(pg)
        st = await state(pg); sg = st["professor"]["singular"]["helena-v"]; r = sup(st, sg["supportId"]); l = r["log"][-1]
        ok(l.get("origin") == "direcao" and l.get("expectsReply") is False and r["nextActor"] == "Ação da coordenação", "10 C-11 com a Direção: informativa mantém o pedido com a Coordenação")
        blob = json.dumps(st["supports"], ensure_ascii=False)
        ok(not any(x in blob for x in ["SINTESE RESTRITA B23", "BARREIRA RESTRITA QA", "DECISAO CONJUNTA RESTRITA QA", "COMUNICACAO FAMILIA RESTRITA QA"]), "18 C-11: campos restritos fora do pedido")

        # ---------- C-06 com a Direção atuando
        await go(pg, "/coordenacao/ciclos/?j=ana-v&acting=direcao")
        await pg.locator("details#lk-guidance > summary").click(); await pg.wait_for_timeout(200)
        await pg.get_by_text("Publicar orientação").first.click(); await pg.wait_for_timeout(200)
        f = pg.locator("details#lk-guidance form").first
        ok(await f.locator(".op-purpose").count() == 0, "C-06: orientação geral sem finalidade")
        await f.get_by_label("Orientação para os professores").fill("ORIENTACAO GERAL DIRECAO B23")
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(250)
        await confirm(pg)
        g = [x for x in (await state(pg))["professor"]["guidance"].values() if x.get("text") == "ORIENTACAO GERAL DIRECAO B23"]
        ok(len(g) == 1 and g[0].get("origin") == "direcao" and g[0].get("title") == "Orientação da Direção", "11 C-06: origem Direção registrada pelo contexto de atuação")
        await go(pg, "/professor/jornada/?j=ana-v")
        body = await mt(pg)
        ok("Orientação da Direção" in body and "Marcar como consultada" in body, "11 P-03: Orientação da Direção, consultiva")

        # ---------- P-12 · professor
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        body = await mt(pg)
        ok("Orientações da Coordenação e da Direção" in body, "P-12: abertura com as duas origens")
        ok("2 aguardam sua resposta" in body and "2 orientações aguardam sua resposta" in body.lower(), "4 P-12: duas pendentes individualizadas")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok(await pg.locator(".lp-ori-detail .lp-ori-current").count() == 2 and "ORIENTACAO DIRECAO REQUER B23" in det and "ORIENTACAO COORD REQUER B23" in det, "4 P-12: um bloco por orientação")
        ok(det.count("Aguardando sua resposta") >= 2 and "sua resposta vai para a Coordenação" in det and "orientação da direção" in det.lower() and "orientação da coordenação" in det.lower(), "1/2 P-12: origem, situação e destinatário")
        ok("Responder à Coordenação" in det, "DV-03: botão atual preservado")
        await go(pg, "/professor/orientacoes/?s=stitch-s2")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Informativa" in det and "Para conhecimento. Não exige resposta." in det and "Aguardando a análise da Coordenação sobre o seu retorno" not in det, "3 P-12: informativa, sem análise de retorno inexistente")
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Informativa" in det and "não reabre o pedido" in det, "7 P-12: informativa em pedido encerrado consultável")
        ok("encerrado pela Direção" in await mt(pg) and "Luiza" in await mt(pg), "14 P-12: encerramento pela Direção não atribuído à Coordenação")
        ok("helena" not in (await mt(pg)).lower() or "ORIENTACAO HELENA B23" not in await mt(pg), "12 P-12: orientação da Jornada transferida não aparece à professora anterior")
        ok("Respondida" not in await mt(pg), "P-12: nada aparece como Respondida sem vínculo")

        # ---------- P-06
        await go(pg, "/professor/apoio/?j=ana-v&s=stitch-s4")
        body = await mt(pg)
        ok("Duas orientações aguardam sua resposta" in body and "Cada uma recebe a sua própria resposta" in body, "P-06: próximo passo com as pendentes")
        ok("Orientação da Direção · Requer resposta · Aguardando sua resposta" in body and "Orientação da Coordenação · Requer resposta" in body, "P-06: origem, finalidade e situação na conversa")
        ok("Destinatário da resposta: Coordenação Pedagógica" in body and "Como a orientação ajudou?" in body, "P-06: destinatário; formulário de retorno preservado")

        # ---------- P-13 (DV-05)
        await go(pg, "/professor/historico/?j=ana-v")
        card = pg.locator("article.lp-tl-card").filter(has_text="ORIENTACAO DIRECAO REQUER B23").first
        ct = await card.inner_text()
        ok(await card.locator(".lp-tl-state").count() == 1 and "Próximo passo com você" in ct, "15 P-13: situação do pedido preservada")
        ok("Orientação da Direção: Requer resposta · Aguardando sua resposta" in ct and "Coordenação" in ct and "também aguarda sua resposta" in ct, "P-13: situação de cada orientação junto ao registro")
        ok(await pg.locator("article.lp-tl-card").filter(has_text="ORIENTACAO DIRECAO REQUER B23").count() == 1, "P-13: um cartão por pedido")

        # ---------- Registros históricos (sem finalidade) e preservação
        await go(pg, "/professor/orientacoes/?s=qa-c11-sup-luiza")
        ok("orientação vigente" in (await pg.locator(".lp-ori-detail").inner_text()).lower(), "5 P-12: registro antigo sem finalidade como antes")
        await go(pg, "/coordenacao/pedido/?j=luiza-b&s=qa-c11-sup-luiza")
        ok("Requer resposta" not in await pg.locator("section[aria-labelledby='ls-history']").inner_text(), "5 C-03: registro antigo sem finalidade presumida")
        st = await state(pg)
        ok(json.dumps(st["professor"].get("plans"), sort_keys=True) == plans0, "17 planejamento privado inalterado")
        old_ids = {s["id"]: s for s in st0["supports"]}
        ok(all(s["log"][:len(old_ids[s["id"]]["log"])] == old_ids[s["id"]]["log"] for s in st["supports"] if s["id"] in old_ids), "16 histórico anterior preservado em todos os pedidos")

        if os.environ.get("DUMP"):
            json.dump(await state(pg), open(os.environ["DUMP"], "w"), ensure_ascii=False)
        # ---------- Concorrência (C-03)
        await c03(pg, "stitch-s5", "davi-v", "reply", "CONCORRENCIA B23")
        await pg.evaluate("""() => { const s = JSON.parse(sessionStorage.getItem('larmonia-integrated-v1'));
          s.supports.find(x => x.id === 'stitch-s5').log.push({text:'outra aba', at:'2026-11-12T12:00:00Z', author:'Coordenação', kind:'decision'});
          sessionStorage.setItem('larmonia-integrated-v1', JSON.stringify(s)); }""")
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
        r = sup(await state(pg), "stitch-s5")
        ok(not any(x.get("text") == "CONCURRENCIA B23" or x.get("text") == "CONCORRENCIA B23" for x in r["log"]), "19 concorrência: gravação recusada sem sobrescrever")

        # ---------- Compatibilidade: sessão anterior (semente c14 sem finalidade) abre sem recuperação
        c2 = await b.new_context(viewport={"width": 390, "height": 844})
        await c2.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(json.load(open(os.path.join(HERE, "..", "qa-state-c14.json"))))))
        mp = await c2.new_page(); mp.on("pageerror", lambda e: errs.append(str(e)))
        await mp.goto(B + "/professor/orientacoes/"); await mp.wait_for_load_state("networkidle"); await mp.wait_for_timeout(300)
        ok("Recuperação" not in await mp.locator("body").inner_text() and await mp.locator("h1").count() >= 1, "20 sessão anterior lida sem recuperação")
        await mp.goto(B + "/coordenacao/pedido/?j=ana-v&s=stitch-s4"); await mp.wait_for_load_state("networkidle"); await mp.wait_for_timeout(300)
        order = await mp.evaluate("""() => { const f = document.querySelector('.ls-decision form');
          const a = f.querySelector('.ls-recipient'), b = f.querySelector('.op-purpose'), c = f.querySelector('textarea.ls-shared');
          return !!(a && b && c) && !!(a.compareDocumentPosition(b) & 4) && !!(b.compareDocumentPosition(c) & 4); }""")
        ok(order and await mp.evaluate("document.documentElement.scrollWidth <= innerWidth"), "C-03 390 px: posição aprovada, sem rolagem horizontal")
        await c2.close()
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
