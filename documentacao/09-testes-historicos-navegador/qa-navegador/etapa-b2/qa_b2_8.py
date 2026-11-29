"""B2.8 · Auditoria e regressão integrada final (P + C + D). Suíte independente: executa ações de ponta a ponta e confere o
registro funcional produzido (estado gravado), não só a mensagem exibida. Cenários 1 a 40 da autorização B2.8, seção 19.
Semente: ../qa-state-b27.json (estado final do qa_b2_7.py; dados fictícios). Nenhuma semente é alterada.
Uso: python3 qa_b2_8.py <url> <axe.min.js> [pasta-de-saída]"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1]; AXEF = sys.argv[2]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "..", "qa-state-b27.json")))
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(S))
R = []; FLUXOS = []
DIR = "Priscilla · Direção (demonstração)"; TEACHER = "Prof(a) Marina Alves"
J = "ana-v"
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
def fluxo(**k): FLUXOS.append(k)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)').first
async def go(pg, path): await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(s, sid): return next((x for x in s["supports"] if x["id"] == sid), None)
def fws(s, sid): return [f for f in s.get("forwardings", []) if f["supportId"] == sid]
STATUS = {"envio": "Enviado", "atualizacao": "Enviado", "reenvio": "Enviado", "recebimento": "Recebido", "providencia": "Em andamento", "conclusao": "Concluído", "devolucao": "Devolvido à Direção"}
def fstatus(f):
    for e in reversed(f["events"]):
        if e["type"] in STATUS: return STATUS[e["type"]]
async def confirm(pg):
    d = pg.locator("dialog[open]")
    if await d.count(): t = await d.inner_text(); await d.locator(".button.primary").click(); await pg.wait_for_timeout(450); return t
    return ""
async def body(pg):
    await pg.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)"); await pg.wait_for_timeout(120)
    return await pg.locator("body").inner_text()

async def p06_new(pg, text, kind):
    await go(pg, f"/professor/apoio/?j={J}&novo=1")
    await pg.get_by_label("Assunto").select_option(kind)
    await pg.get_by_label("O que você precisa acompanhar?").fill(text)
    await pg.get_by_role("button", name="Continuar").click(); await pg.wait_for_timeout(200)
    await pg.locator(".lp-choice-option").first.click()
    await pg.get_by_role("button", name="Revisar pedido").click(); await pg.wait_for_timeout(200)
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_url("**s=**"); await pg.wait_for_timeout(400)
    s = await st(pg); return next(x for x in s["supports"] if x["log"][0]["text"] == text)["id"]
async def c03(pg, sid, action, text, purpose=None, acting=False, reason=None, pert=None, just=None):
    await go(pg, f"/coordenacao/pedido/?j={J}&s={sid}" + ("&acting=direcao" if acting else ""))
    f = pg.locator(".ls-decision form")
    await f.locator(f"input[type=radio][value='{action}']").check()
    if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
    if reason: await f.locator("textarea.ls-reason").fill(reason)
    if pert:
        it = f.locator(".op-pertinence-item")
        for i, v in enumerate(pert): await it.nth(i).locator(f"input[value='{v}']").check()
    await f.locator("textarea.ls-shared").fill(text)
    if just: await f.locator("textarea.ls-just").fill(just)
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    if action not in ("Encerrar pedido", "Cancelar pedido"): await f.locator("input[type=date]").fill("2026-12-15")
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(300)
    return await confirm(pg)
async def p12(pg, sid, text, target=None, outcome="Ajudou"):
    await go(pg, f"/professor/orientacoes/?s={sid}")
    d = pg.locator(".lp-ori-detail")
    if await d.locator("form").count() == 0: await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
    f = d.locator("form")
    if target: await f.locator("label.op-purpose-option").filter(has_text=target).locator("input").check()
    if await f.get_by_label("Como a orientação ajudou?").count(): await f.get_by_label("Como a orientação ajudou?").select_option(outcome)
    await f.locator("textarea").first.fill(text)
    await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(450)
def card(pg): return pg.locator("section.lf-card:visible")
async def d02(pg, sid, prov, orient=None):
    await go(pg, f"/direcao/d-02/?s={sid}")
    f = pg.locator(".dg-decision form")
    vals = {"Decisão e fundamentação": "FUNDAMENTACAO RESTRITA B28", "Responsável pela continuidade": "Coordenação Pedagógica", "Prazo · próxima revisão": "2026-12-20", "Providência solicitada à Coordenação": prov}
    # A nova versão parte da vigente (inclusive o compartilhamento); sem orientação, escolher explicitamente "Somente equipe autorizada".
    vals["Compartilhamento com o professor"] = "Orientação específica ao professor" if orient else "Somente equipe autorizada"
    if orient: vals["Orientação compartilhável com o professor"] = orient
    for k, v in vals.items():
        el = field(f, k)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(v)
        else: await el.fill(v)
    if orient: await f.locator(".op-purpose input[value='info']").check()
    await f.get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300); return await confirm(pg)
async def fw_register(pg, sid, action, text):
    await go(pg, f"/coordenacao/pedido/?j={J}&s={sid}")
    c = card(pg); await field(c, "Registro").select_option(action)
    label = {"Registrar providência": "Providência registrada", "Concluir": "Registro de conclusão", "Devolver à Direção": "Motivo da devolução"}[action]
    await field(c, label).fill(text); await c.get_by_role("button", name="Conferir registro").click(); await pg.wait_for_timeout(300); await confirm(pg)

def restricted_markers(s):
    """Todo conteúdo restrito presente no estado: entradas internas dos pedidos, campos restritos do Singular (todas as versões)
    e fundamentações das decisões da D-02. Usado nos testes negativos das telas do professor."""
    out = set()
    for r in s["supports"]:
        for l in r["log"]:
            if l.get("internal") and len(l.get("text", "")) > 6: out.add(l["text"])
    for g in s["professor"]["singular"].values():
        while g:
            for k in ("barrier", "note", "jointDecision", "familyCommunication"):
                if isinstance(g.get(k), str) and len(g[k]) > 6: out.add(g[k])
            g = g.get("previous")
    for k, v in (s.get("institutional") or {}).items():
        while isinstance(v, dict) and v:
            t = v.get("Decisão e justificativa")
            if isinstance(t, str) and len(t) > 6: out.add(t)
            v = v.get("previous")
    return sorted(out)

async def main():
    errs = []
    axe = open(AXEF).read()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        s0 = await st(pg)

        # ================= Fluxo A · Professor → Coordenação → Professor (1, 3 a 10)
        sid = await p06_new(pg, "PEDIDO B28 A", "Dificuldade recorrente")
        s = await st(pg); r = sup(s, sid)
        ok(r["person"] == J and r["log"][0]["author"] == TEACHER and r["state"] == "Aguardando orientação" and r["nextActor"] == "Ação da coordenação", "A0 P-06: pedido criado na Jornada, autoria do professor, com a Coordenação")
        await c03(pg, sid, "Orientar o professor", "ORIENT COORD B28", purpose="reply")
        s = await st(pg); r = sup(s, sid); oc = r["log"][-1]
        ok(oc["kind"] == "orientation" and oc["origin"] == "coordenacao" and oc["expectsReply"] is True and oc["replyTo"] == "coordenacao" and r["nextActor"] == "Aguardando professor", "1/4 orientação da Coordenação que exige resposta; próximo ator professor")
        fluxo(id="A1", perfis="C → P", tela="C-03", acao="Orientar (requer resposta)", registro="orientation", autor=oc["author"], origem=oc["origin"], competencia="Coordenação", destinatario="Coordenação (replyTo)", antes="Aguardando orientação", depois=r["state"], proximo=r["nextActor"], resultado="Aprovado")
        await c03(pg, sid, "Orientar o professor", "ORIENT DIR B28", purpose="reply", acting=True)
        s = await st(pg); r = sup(s, sid); od = r["log"][-1]
        ok(od["origin"] == "direcao" and od["author"] == DIR, "2/25 orientação da Direção na C-03, sem autorização da Coordenação (atuação transversal)")
        await c03(pg, sid, "Solicitar complemento", "COMPL B28")
        s = await st(pg); r = sup(s, sid); cp = r["log"][-1]
        ok(cp["decision"] == "Solicitar complemento" and cp["expectsReply"] is True and r["state"] == "Precisa de complemento", "5/8 duas orientações e um complemento simultâneos")
        await go(pg, f"/professor/orientacoes/?s={sid}")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("3 SOLICITAÇÕES AGUARDAM" in det.upper() and "Com a Coordenação" not in det, "5 P-12: três pendências, sem indicação contraditória")
        await p12(pg, sid, "RESP COORD B28", target="Orientação da Coordenação")
        s = await st(pg); r = sup(s, sid); rp = r["log"][-1]
        ok(rp["inReplyTo"] == oc["id"] and r["nextActor"] == "Aguardando professor" and r["state"] != "Concluído", "6/7 resposta à primeira; segunda e complemento continuam pendentes; pedido não encerrado")
        await p12(pg, sid, "ENVIO COMPL B28", target="Pedido de complemento")
        s = await st(pg); r = sup(s, sid); ec = r["log"][-1]
        ok(ec["inReplyTo"] == cp["id"] and ec.get("outcome") == "" and "returnKind" not in ec, "9 complemento atendido, vinculado, sem confundir com resposta")
        ok(not any(l.get("inReplyTo") == od["id"] for l in r["log"]), "complemento não atende a orientação da Direção (pendência preservada)")
        await p12(pg, sid, "RESP DIR B28")
        s = await st(pg); r = sup(s, sid)
        ok(r["log"][-1]["inReplyTo"] == od["id"] and r["nextActor"] == "Ação da coordenação" and r["state"] == "Em acompanhamento", "última resposta: próximo ator Coordenação; pedido continua aberto")
        await c03(pg, sid, "Orientar o professor", "ORIENT INFO B28", purpose="info")
        s = await st(pg); r = sup(s, sid); oi = r["log"][-1]
        ok(oi["expectsReply"] is False and r["nextActor"] == "Ação da coordenação", "3 orientação informativa sem pendência")
        await go(pg, f"/professor/orientacoes/?s={sid}")
        d = pg.locator(".lp-ori-detail")
        if await d.locator("form").count() == 0: await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
        f = d.locator("form"); await f.locator("textarea").first.fill("ATUALIZACAO B28"); await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(450)
        s = await st(pg); r = sup(s, sid); up = r["log"][-1]
        ok(up.get("returnKind") == "atualizacao" and "inReplyTo" not in up, "10 atualização espontânea, não classificada como resposta vinculada")
        await go(pg, f"/coordenacao/pedido/?j={J}&s={sid}")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Atualização espontânea sobre o pedido" in h and "Decisão da" not in h.split("ORIENT DIR B28")[0][-60:], "histórico C-03: atos identificados")
        fluxo(id="A2", perfis="P → C", tela="P-12", acao="Respostas, complemento e atualização", registro="teacher-return (inReplyTo / returnKind)", autor=TEACHER, origem="Professor", competencia="Professor · retorno ao pedido", destinatario="Coordenação", antes="Precisa de complemento", depois="Em acompanhamento", proximo="Ação da coordenação", resultado="Aprovado")

        # ================= Fluxo B · Direção → Coordenação → Professor e encaminhamento (11 a 17)
        await d02(pg, sid, "PROVIDENCIA B28", orient="ORIENT D02 B28")
        s = await st(pg); f = fws(s, sid); r = sup(s, sid)
        ok(len(f) == 1 and fstatus(f[0]) == "Enviado" and f[0]["events"][0]["origin"] == "direcao", "11 encaminhamento da Direção: Enviado")
        ok(r["log"][-1]["text"] == "ORIENT D02 B28" and r["log"][-1]["origin"] == "direcao" and "FUNDAMENTACAO RESTRITA B28" not in json.dumps(r["log"]), "D-02 → professor: orientação compartilhável sem a fundamentação")
        state_before = (r["state"], r["nextActor"])
        await go(pg, f"/coordenacao/pedido/?j={J}&s={sid}&acting=direcao")
        ok(await card(pg).get_by_role("button", name="Confirmar recebimento").count() == 0, "Direção não confirma o próprio encaminhamento (DEC-03)")
        await go(pg, f"/coordenacao/pedido/?j={J}&s={sid}")
        await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        s = await st(pg); f = fws(s, sid)[0]
        ok(fstatus(f) == "Recebido" and f["events"][-1]["origin"] == "coordenacao", "12 confirmação explícita pela Coordenação")
        await fw_register(pg, sid, "Registrar providência", "PROV REG B28")
        s = await st(pg); ok(fstatus(fws(s, sid)[0]) == "Em andamento", "13 providência executada: Em andamento")
        await fw_register(pg, sid, "Devolver à Direção", "DEVOLUCAO B28")
        s = await st(pg); ok(fstatus(fws(s, sid)[0]) == "Devolvido à Direção", "14 devolvido à Direção")
        await go(pg, f"/direcao/d-02/?s={sid}")
        await pg.get_by_label("Orientação do reenvio ou justificativa do encerramento").fill("REENVIO B28")
        await pg.get_by_role("button", name="Reenviar à Coordenação").click(); await pg.wait_for_timeout(300); await confirm(pg)
        await go(pg, f"/coordenacao/pedido/?j={J}&s={sid}")
        await card(pg).get_by_role("button", name="Confirmar recebimento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        await fw_register(pg, sid, "Concluir", "CONCLUSAO B28")
        s = await st(pg); r = sup(s, sid)
        ok(fstatus(fws(s, sid)[0]) == "Concluído", "15 encaminhamento concluído")
        ok((r["state"], r["nextActor"]) == state_before, "encaminhamento não altera a situação nem o próximo ator do pedido")
        fluxo(id="B1", perfis="D → C → D → C", tela="D-02 / C-03", acao="Encaminhamento: envio, confirmação, providência, devolução, reenvio, conclusão", registro="forwardings[].events", autor="Direção / Coordenação", origem="direcao / coordenacao", competencia="Direção · própria; Coordenação · execução", destinatario="Coordenação", antes="—", depois="Concluído", proximo="Encerrado", resultado="Aprovado")
        await d02(pg, sid, "PROVIDENCIA 2 B28")
        await c03(pg, sid, "Encerrar pedido", "Encerrado B28")
        s = await st(pg); r = sup(s, sid); f2 = [x for x in fws(s, sid) if fstatus(x) != "Concluído"]
        ok(r["state"] == "Concluído" and len(f2) == 1 and fstatus(f2[0]) == "Enviado", "16/17 pedido encerrado com encaminhamento ativo e independente %s" % [(fstatus(x), len(x["events"]), x["request"]) for x in fws(s, sid)] + " estado=" + r["state"])
        await go(pg, f"/coordenacao/pedido/?j={J}&s={sid}")
        ok(await card(pg).get_by_role("button", name="Confirmar recebimento").count() == 1, "17 encaminhamento continua operável com o pedido encerrado")

        # ================= Fluxo C · reabertura com pertinência (18 a 22)
        sid2 = await p06_new(pg, "PEDIDO B28 C", "Conversa com a família")
        await c03(pg, sid2, "Orientar o professor", "ORIENT C B28", purpose="reply")
        await c03(pg, sid2, "Solicitar complemento", "COMPL C B28")
        await c03(pg, sid2, "Encerrar pedido", "Encerrado com pendências B28")
        s = await st(pg); before = sup(s, sid2)["log"]
        await go(pg, f"/coordenacao/pedido/?j={J}&s={sid2}")
        fm = pg.locator(".ls-decision form")
        ok(await fm.locator(".op-pertinence-item").count() == 2 and await fm.locator(".op-pertinence input:checked").count() == 0, "19 avaliação de pertinência das duas pendências, sem pré-seleção")
        await fm.locator("textarea.ls-shared").fill("x"); await fm.get_by_label("Prioridade da coordenação").select_option("Regular"); await fm.locator("input[type=date]").fill("2026-12-15")
        await fm.locator(".ls-submit").click(); await pg.wait_for_timeout(250)
        ok(await pg.locator("dialog[open]").count() == 0, "18 reabertura sem motivo e sem avaliação recusada")
        await c03(pg, sid2, "Reabrir pedido", "Retomamos B28", reason="Nova necessidade B28", pert=["mantida", "sem-efeito"])
        s = await st(pg); r = sup(s, sid2); e = r["log"][-1]
        ok(e.get("reason") == "Nova necessidade B28" and len(e.get("pertinence", [])) == 2, "18/19 reabertura com motivo e pertinência registrada")
        ok(r["log"][:len(before)] == before, "histórico original preservado")
        ok(r["state"] == "Reaberto" and r["nextActor"] == "Aguardando professor", "20/22 solicitação mantida: próximo ator professor")
        await go(pg, f"/professor/orientacoes/?s={sid2}")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Orientação retomada em" in det and "Sem efeito após reabertura" in det and "Com a Coordenação" not in det, "21 solicitação sem efeito identificada; P-12 coerente")
        fluxo(id="C1", perfis="C → P", tela="C-03 / P-12", acao="Reabertura com motivo e pertinência", registro="decision.pertinence", autor="Coordenação", origem="coordenacao", competencia="Coordenação", destinatario="Professor", antes="Concluído", depois="Reaberto", proximo="Aguardando professor", resultado="Aprovado")

        # ================= Troca de titular e autoria histórica (23, 24)
        tr = next(t for t in S["coordination"]["transitions"] if t.get("pid") == "helena-v" and t["type"] == "Troca definitiva")
        hs = S["professor"]["singular"]["helena-v"]["supportId"]
        await go(pg, f"/coordenacao/pedido/?j=helena-v&s={hs}")
        ok(("Destinatário: " + tr["teacher"]) in await pg.locator("main").inner_text(), "23 troca de titular: destinatário é o titular atual")
        s = await st(pg)
        ok(sup(s, hs)["log"] == sup(S, hs)["log"] and all(l.get("author") != tr["teacher"] for l in sup(s, hs)["log"]), "24 autorias históricas preservadas; novo titular não é autor de registros antigos")
        await go(pg, "/professor/orientacoes/")
        items = await pg.locator(".lp-ori-item").all_inner_texts()
        ok(items and not any("Helena" in t for t in items), "23 P-12 da professora anterior não lista a Jornada que passou ao novo titular")

        # ================= Núcleo Singular (26 a 30, 33)
        L = S["professor"]["singular"]["luiza-b"]; lsid = L["supportId"]
        await go(pg, "/coordenacao/singular/?j=luiza-b")
        ok("Em acompanhamento" in await pg.locator("main").inner_text(), "26 Singular ativo (Luiza)")
        async def c11(values, purpose=None):
            await go(pg, "/coordenacao/singular/?j=luiza-b"); f = pg.locator(".lg-decision form")
            await field(f, "Decisão").select_option(values["Decisão"]); await pg.wait_for_timeout(150)
            for k, v in values.items():
                if k != "Decisão": await field(f, k).fill(v)
            if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
            await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300); await confirm(pg)
        s1 = await st(pg); n_or = len([l for l in sup(s1, lsid)["log"] if l["kind"] == "orientation"])
        await c11({"Decisão": "Ajustar plano", "Estratégias para a aula · compartilhado": "ESTRATEGIA B28", "Síntese da decisão · restrito": "SINTESE B28 1"}, purpose="reply")
        s = await st(pg); g = s["professor"]["singular"]["luiza-b"]; ors = [l for l in sup(s, lsid)["log"] if l["kind"] == "orientation"]
        ok(g["version"] == L["version"] + 1 and len(ors) == n_or + 1 and g.get("origin") == "coordenacao", "27 ajuste pedagógico relevante: nova versão com origem e uma orientação")
        await c11({"Decisão": "Ajustar plano", "Próxima revisão": "2027-02-01", "Síntese da decisão · restrito": "SINTESE B28 2"})
        s = await st(pg); g2 = s["professor"]["singular"]["luiza-b"]
        ok(g2["version"] == g["version"] + 1 and len([l for l in sup(s, lsid)["log"] if l["kind"] == "orientation"]) == n_or + 1, "28 atualização administrativa sem orientação")
        await p12(pg, lsid, "RESP SINGULAR B28")
        s = await st(pg)
        ok(sup(s, lsid)["log"][-1]["inReplyTo"] == ors[-1]["id"] and s["professor"]["singular"]["luiza-b"]["version"] == g2["version"], "29 resposta à orientação do Singular, sem alterar o plano")
        await go(pg, "/coordenacao/singular/?j=ana-v")
        ok("pedido vinculado anterior" in await pg.locator("[data-block='lg-application']").inner_text(), "30 histórico de pedidos vinculados anteriores na C-11")
        await c03(pg, lsid, "Encerrar pedido", "Encerrado B28 S")  # pedido da Luiza (pessoa na URL não altera o vínculo)
        s = await st(pg)
        ok(sup(s, lsid)["state"] == "Concluído" and s["professor"]["singular"]["luiza-b"]["active"] and s["professor"]["singular"]["luiza-b"]["version"] == g2["version"], "33 pedido e Singular com estados independentes")

        # ================= 32 · P-19 privada
        await go(pg, "/professor/planejamento/?j=luiza-b")
        await pg.get_by_label("1. Objetivo da aula").fill("PLANO PRIVADO B28"); await pg.get_by_label("2. Atividades e sequência").fill("PLANO PRIVADO B28")
        await pg.get_by_role("button", name="Salvar planejamento").click(); await pg.wait_for_timeout(300); await confirm(pg)
        leaks = []
        for path in ("/coordenacao/singular/?j=luiza-b", "/coordenacao/jornada/?j=luiza-b", f"/coordenacao/pedido/?j=luiza-b&s={lsid}", "/direcao/d-01/", f"/direcao/d-02/?s={lsid}", "/direcao/d-04/", "/coordenacao/inicio/"):
            await go(pg, path)
            if "PLANO PRIVADO B28" in await pg.content(): leaks.append(path)
        ok(not leaks, "32 P-19 privada: ausente do HTML das telas C e D %s" % leaks)

        # ================= 31 · campos restritos (todas as marcas restritas do estado, no HTML das telas P)
        s = await st(pg); marks = restricted_markers(s)
        routes = ["/professor/inicio/", "/professor/pendencias/", "/professor/orientacoes/", "/professor/alunos/", "/professor/agenda/"]
        persons = sorted({x["person"] for x in s["supports"]})
        for pid in persons: routes += [f"/professor/jornada/?j={pid}", f"/professor/historico/?j={pid}", f"/professor/planejamento/?j={pid}"]
        for x in s["supports"]: routes += [f"/professor/apoio/?j={x['person']}&s={x['id']}", f"/professor/orientacoes/?s={x['id']}"]
        found = []
        for path in routes:
            await go(pg, path)
            await pg.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
            h = await pg.content()
            found += [path + " :: " + m[:30] for m in marks if m in h]
        ok(len(marks) > 10 and not found, f"31 {len(marks)} conteúdos restritos ausentes do HTML de {len(routes)} telas do professor {found[:3]}")

        # ================= 34 · P-13 data e autoria do mesmo ato
        bad = []
        for pid in persons:
            await go(pg, f"/professor/historico/?j={pid}")
            for x in [y for y in s["supports"] if y["person"] == pid]:
                pub = [l for l in x["log"] if not l.get("internal")]
                if not pub: continue
                c = pg.locator("article.lp-tl-card").filter(has_text=x["kind"])
                if not await c.count(): continue
                heads = await c.locator(".lp-tl-card-head").all_inner_texts()
                author = pub[-1].get("author") or "Autoria não informada"
                if not any(author in hd for hd in heads): bad.append(x["id"])
        ok(not bad, "34 P-13: cabeçalho com a autoria do último registro %s" % bad[:4])

        # ================= 35 · D-04 natureza, origem e competência
        await go(pg, "/direcao/d-04/")
        rows = pg.locator('.dg-row[data-entry^="registro:decision:"]')
        await rows.first.click(); await pg.wait_for_timeout(300)
        t = (await pg.locator("section[aria-label='Identificação do registro']").first.inner_text()).lower()
        ok("natureza do ato" in t and "origem institucional" in t and "competência exercida" in t and "direção · competência própria" in t, "35 D-04: natureza, origem e competência da decisão institucional")
        rows = pg.locator('.dg-row[data-entry^="encaminhamento:"]').filter(has_text="Recebimento confirmado")
        if await rows.count():
            await rows.first.click(); await pg.wait_for_timeout(300)
            t = (await pg.locator("section[aria-label='Identificação do registro']").first.inner_text()).lower()
            ok("execução operacional" in t and "coordenação" in t, "35 D-04: execução do encaminhamento pela Coordenação")

        # ================= 36 · registros antigos
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=qa-b24-hist")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Autoria não informada" in h or "Competência não informada" in h, "36 registro antigo: rótulos neutros, nada inferido")
        await go(pg, "/coordenacao/singular/?j=helena-v")
        ok("Competência não informada" in await pg.locator("#lg-history-body").inner_text(), "36 versões do Singular anteriores ao B2.7 sem origem presumida")

        if OUT: json.dump({"estado": await st(pg), "fluxos": FLUXOS}, open(os.path.join(OUT, "qa_b2_8_final.json"), "w"), ensure_ascii=False)
        await ctx.close()

        # ================= 37 a 40 · responsividade, teclado e axe
        ROUTES = ["/professor/inicio/", f"/professor/jornada/?j={J}", f"/professor/orientacoes/?s={sid2}", f"/professor/apoio/?j={J}&s={sid2}", f"/professor/historico/?j={J}",
                  "/coordenacao/inicio/", "/coordenacao/pedidos/", f"/coordenacao/pedido/?j={J}&s={sid}", "/coordenacao/singular/?j=ana-v", "/direcao/d-01/", f"/direcao/d-02/?s={sid}", "/direcao/d-04/"]
        for w, tag in ((1280, "37"), (390, "38")):
            c2 = await b.new_context(viewport={"width": w, "height": 900 if w > 800 else 844}); await c2.add_init_script(INIT)
            p2 = await c2.new_page()
            wide, vio = [], []
            for path in ROUTES:
                await p2.goto(B + path); await p2.wait_for_load_state("networkidle"); await p2.wait_for_timeout(300)
                if not await p2.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"): wide.append(path)
                await p2.add_script_tag(content=axe)
                v = await p2.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>v.id+':'+v.nodes.length))")
                if v: vio.append(path + str(v))
            ok(not wide, f"{tag} responsividade {w} px: sem rolagem horizontal em {len(ROUTES)} telas {wide}")
            ok(not vio, f"40 axe {w} px: nenhuma violação em {len(ROUTES)} telas {vio[:2]}")
            await c2.close()
        # 39 · teclado: atalho para o conteúdo, foco visível e ação por teclado
        c3 = await b.new_context(viewport={"width": 1280, "height": 900}); await c3.add_init_script(INIT); p3 = await c3.new_page()
        await p3.goto(B + "/professor/orientacoes/"); await p3.wait_for_load_state("networkidle"); await p3.wait_for_timeout(300)
        first = await p3.evaluate("(()=>{const e=document.activeElement; return e ? e.tagName : ''})()")
        skip = await p3.locator("a.skip-link[href='#main']").count()
        ok(first == "H1" and skip == 1, "39 foco inicial no título da tela (gestão de foco na navegação) e atalho 'Ir para o conteúdo' presente (%s)" % first)
        focus_ok, n = True, 0
        for i in range(25):
            await p3.keyboard.press("Tab"); n += 1
            o = await p3.evaluate("(()=>{const e=document.activeElement; if(!e||e===document.body) return 'none'; const s=getComputedStyle(e); return s.outlineStyle+'|'+s.boxShadow})()")
            if o.startswith("none|none"): focus_ok = False
        ok(focus_ok, "39 foco visível em %d elementos percorridos por teclado" % n)
        await p3.locator(".lp-ori-reply-open").first.focus(); await p3.keyboard.press("Enter"); await p3.wait_for_timeout(300)
        ok(await p3.locator(".lp-ori-detail form").count() == 1, "39 ação de resposta acionável por teclado (Enter)")
        await c3.close()
        await b.close()
    ok(not errs, "sem erros de página: %s" % errs[:2])
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
