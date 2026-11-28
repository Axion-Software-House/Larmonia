"""QA de navegador · B2.7: integração institucional e pedagógica do Núcleo Singular (P + C + D), pelas telas reais.
Cenários 1 a 39 e testes negativos da autorização B2.7, seção 17 (o 40, acessibilidade, está no a11y_b2_7.py).
Semente: ../qa-state-b261.json (estado final do qa_b2_6_1.py; dados fictícios). A troca de titular dos cenários 26 e 27 é a
troca definitiva já registrada na semente (helena-v: Prof(a) Marina Alves → Prof. Rafael Mendonça). Nenhuma semente é alterada.
Uso: python3 qa_b2_7.py <url> [estado-final.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "..", "qa-state-b261.json")))
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(S))
R = []
RESTR = ["BARREIRA B27", "SINTESE B27", "CONJUNTA B27", "FAMILIA B27"]
PRIV = "PLANO PRIVADO B27"
NOTE = "Esta atualização será registrada no acompanhamento, sem enviar uma nova orientação ao professor."
DIR = "Priscilla · Direção (demonstração)"
P = "ana-v"
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(s, sid): return next((x for x in s["supports"] if x["id"] == sid), None)
def oris(s, sid): return [l for l in (sup(s, sid) or {"log": []})["log"] if l.get("kind") == "orientation"]
def sing(s, pid=P): return s["professor"]["singular"].get(pid)
async def go(pg, path): await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def body(pg):
    await pg.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)"); await pg.wait_for_timeout(150)
    return await pg.locator("body").inner_text()

async def leak(pg):
    t = await body(pg)
    return [x for x in RESTR if x in t]
async def c11(pg, values, acting=False, purpose=None):
    """Decisão na C-11 (mesmo formulário do DN-03). Retorna (antes, depois, finalidade exibida, pré-seleção)."""
    await go(pg, f"/coordenacao/singular/?j={P}" + ("&acting=direcao" if acting else ""))
    before = await st(pg)
    f = pg.locator(".lg-decision form")
    await field(f, "Decisão").select_option(values["Decisão"]); await pg.wait_for_timeout(150)
    for k, v in values.items():
        if k == "Decisão": continue
        el = field(f, k)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(v)
        else: await el.fill(v)
    await pg.wait_for_timeout(150)
    shown = await f.locator(".op-purpose").count() == 1
    checked = await f.locator(".op-purpose input:checked").count() if shown else 0
    note = NOTE in await f.inner_text()
    if shown and purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
    await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count(): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
    return before, await st(pg), shown, checked, note
def emitted(before, after):
    g0, g1 = sing(before), sing(after)
    sid0, sid1 = (g0 or {}).get("supportId"), g1.get("supportId")
    o0 = oris(before, sid1) if sid1 else []
    return oris(after, sid1)[len(o0):]
async def c03(pg, sid, action, text, reason=None, pert=None, purpose=None):
    await go(pg, f"/coordenacao/pedido/?j={P}&s={sid}")
    f = pg.locator(".ls-decision form")
    await f.locator(f"input[type=radio][value='{action}']").check()
    if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
    if reason: await f.locator("textarea.ls-reason").fill(reason)
    if pert:
        it = f.locator(".op-pertinence-item")
        for i in range(await it.count()): await it.nth(i).locator(f"input[value='{pert}']").check()
    await f.locator("textarea.ls-shared").fill(text)
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    if action not in ("Encerrar pedido", "Cancelar pedido"): await f.locator("input[type=date]").fill("2026-11-30")
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count(): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
async def p12_reply(pg, sid, text, target_text=None, outcome="Ajudou"):
    await go(pg, f"/professor/orientacoes/?s={sid}")
    d = pg.locator(".lp-ori-detail")
    if await d.locator("form").count() == 0: await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
    f = d.locator("form")
    if target_text: await f.locator("label.op-purpose-option").filter(has_text=target_text).locator("input").check()
    if await f.get_by_label("Como a orientação ajudou?").count(): await f.get_by_label("Como a orientação ajudou?").select_option(outcome)
    await f.locator("textarea").first.fill(text)
    await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(450)

ACT = {"Decisão": "Ativar acompanhamento", "Barreira observada · restrito à Coordenação": "BARREIRA B27", "Foco do acompanhamento · compartilhado": "FOCO B27 A",
       "Nível de suporte": "Nível 1 — Suporte consultivo", "Professor especialista do Singular": "Profª Marta Lins", "Decisão conjunta · restrito": "CONJUNTA B27",
       "Comunicação à família · restrito": "FAMILIA B27", "Estratégias para a aula · compartilhado": "ESTRATEGIA B27 A", "Responsável": "Ana Lima · Coordenação",
       "Próxima revisão": "2026-12-20", "Síntese da decisão · restrito": "SINTESE B27 1"}

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        s0 = await st(pg); plans0 = json.dumps(s0["professor"].get("plans"), sort_keys=True); fw0 = len(s0.get("forwardings", []))
        ok(sing(s0) is None, "semente: Ana sem acompanhamento Singular")

        # ---------- 1 a 10 e 19 · ativação pela Coordenação
        before, after, shown, checked, _ = await c11(pg, ACT, purpose="reply")
        g = sing(after); sid1 = g.get("supportId"); new = emitted(before, after)
        ok(g["active"] and g["version"] == 1 and g.get("previous") is None, "1/8 acompanhamento criado na versão 1")
        r = sup(after, sid1)
        ok(r and r["kind"] == "Acompanhamento Singular" and r["person"] == P and r["members"] == [P], "2/3 pedido vinculado por identificador ao aluno e à Jornada corretos")
        ok(len(new) == 1 and shown and checked == 0, "10 ativação: uma orientação, finalidade exigida sem pré-seleção")
        ok(new[0].get("expectsReply") is True and r.get("nextActor") == "Aguardando professor", "19/23 orientação que exige resposta; próximo ator com o professor")
        ok(g.get("origin") == "coordenacao" and g.get("author") and "Direção" not in g["author"] and new[0].get("origin") == "coordenacao", "5 Coordenação: autoria e origem na versão e na orientação")
        ok(not any(x in new[0]["text"] for x in RESTR) and "ESTRATEGIA B27 A" in new[0]["text"], "33 orientação só com dados compartilháveis")
        ok(fw0 == len(after.get("forwardings", [])), "negativo: nenhum encaminhamento institucional criado")
        await go(pg, f"/coordenacao/singular/?j={P}")
        c = await pg.locator("main").inner_text()
        ok("Professor titular\nProf(a) Marina Alves" in c or "Prof(a) Marina Alves" in c, "4 professor titular atual identificado na C-11")
        hist = await pg.locator("#lg-history-body").inner_text()
        ok("Origem: Coordenação" in hist and "Natureza: Acompanhamento pedagógico · Coordenação" in hist, "25 C-11: origem, natureza e competência da versão")
        ok("Profª Marta Lins" in c, "7 especialista identificado")
        # P-03: compartilháveis e vínculo por identificador
        await go(pg, f"/professor/jornada/?j={P}")
        card = pg.locator(".lp-singular")
        await card.evaluate("c => c.querySelectorAll('details').forEach(d => d.open = true)"); await pg.wait_for_timeout(150)
        ct = await card.inner_text()
        ok("FOCO B27 A" in ct and "Nível 1" in ct and "Profª Marta Lins" in ct and "ESTRATEGIA B27 A" in ct and "Ana Lima · Coordenação" in ct, "9 P-03: foco, nível, especialista, estratégias, responsável e revisão")
        href = await card.locator("a", has_text="Conversa com a coordenação").get_attribute("href")
        ok(href and f"s={sid1}" in href, "P-03: conversa pelo identificador do pedido vinculado")
        ok(not await leak(pg), "33 P-03 sem campos restritos")

        # ---------- 20 · resposta individual vinculada; resposta não altera o plano
        g_before = json.dumps(sing(await st(pg)), sort_keys=True)
        await p12_reply(pg, sid1, "RESPOSTA B27 1")
        s = await st(pg); last = sup(s, sid1)["log"][-1]
        ok(last.get("inReplyTo") == new[0]["id"], "20 resposta vinculada à orientação do Singular")
        ok(json.dumps(sing(s), sort_keys=True) == g_before, "negativo: a resposta não altera o plano do Singular")
        ok(sup(s, sid1)["nextActor"] == "Ação da coordenação", "23 próximo ator volta à Coordenação")

        # ---------- 16 e 17 · manter e ajuste administrativo sem orientação
        before, after, shown, _, note = await c11(pg, {"Decisão": "Manter acompanhamento", "Síntese da decisão · restrito": "SINTESE B27 2"})
        ok(sing(after)["version"] == 2 and not emitted(before, after) and not shown and note, "16 manter: nova versão, sem orientação, com aviso discreto")
        before, after, shown, _, note = await c11(pg, {"Decisão": "Ajustar plano", "Próxima revisão": "2027-01-10", "Responsável": "Coordenação Pedagógica", "Barreira observada · restrito à Coordenação": "BARREIRA B27 2", "Síntese da decisão · restrito": "SINTESE B27 3"})
        ok(sing(after)["version"] == 3 and not emitted(before, after) and not shown and sup(after, sid1)["log"] == sup(before, sid1)["log"], "17 ajuste administrativo: sem orientação; pedido vinculado intacto")
        ok(sing(after)["previous"]["version"] == 2 and sing(after)["previous"]["previous"]["review"] == "2026-12-20", "9 versões anteriores preservadas")

        # ---------- 12, 6, 28, 18 · mudança de foco pela Direção (informativa)
        before, after, shown, checked, _ = await c11(pg, {"Decisão": "Ajustar plano", "Foco do acompanhamento · compartilhado": "FOCO B27 B", "Síntese da decisão · restrito": "SINTESE B27 4"}, acting=True, purpose="info")
        new = emitted(before, after); g = sing(after)
        ok(len(new) == 1 and "Foco do acompanhamento: FOCO B27 B" in new[0]["text"], "12 mudança de foco emite uma orientação com a síntese")
        ok(new[0].get("origin") == "direcao" and new[0]["author"] == DIR and g.get("origin") == "direcao" and g["author"] == DIR, "6/28 Direção: autoria e origem próprias na orientação e na versão")
        ok(new[0].get("expectsReply") is False and sup(after, sid1)["nextActor"] == "Ação da coordenação", "18 orientação informativa sem pendência")
        await go(pg, f"/coordenacao/singular/?j={P}")
        hist = await pg.locator("#lg-history-body").inner_text()
        ok("Origem: Direção" in hist and "Direção · participação plena" in hist, "28 C-11: competência da Direção identificada (participação plena)")

        # ---------- 13 · estratégias (exige resposta); 14 · nível; 15 · especialista
        before, after, *_ = await c11(pg, {"Decisão": "Ajustar plano", "Estratégias para a aula · compartilhado": "ESTRATEGIA B27 B", "Síntese da decisão · restrito": "SINTESE B27 5"}, purpose="reply")
        n13 = emitted(before, after)
        ok(len(n13) == 1 and "Estratégias para a aula atualizadas." in n13[0]["text"], "13 mudança de estratégias emite")
        before, after, *_ = await c11(pg, {"Decisão": "Ajustar plano", "Nível de suporte": "Nível 2 — Adaptação pedagógica integrada", "Decisão conjunta · restrito": "CONJUNTA B27 2", "Comunicação à família · restrito": "FAMILIA B27 2", "Síntese da decisão · restrito": "SINTESE B27 6"}, purpose="info")
        n14 = emitted(before, after)
        ok(len(n14) == 1 and "Nível de suporte: Nível 1" in n14[0]["text"] and not any(x in n14[0]["text"] for x in RESTR), "14 mudança de nível emite, sem conteúdo restrito")
        before, after, *_ = await c11(pg, {"Decisão": "Ajustar plano", "Professor especialista do Singular": "Prof. Caio Duarte", "Síntese da decisão · restrito": "SINTESE B27 7"}, purpose="info")
        n15 = emitted(before, after)
        ok(len(n15) == 1 and "Especialista: Profª Marta Lins → Prof. Caio Duarte" in n15[0]["text"], "15 mudança de especialista emite")
        s = await st(pg)
        ids = [l.get("id") for l in sup(s, sid1)["log"] if l.get("id")]
        ok(len(ids) == len(set(ids)) and len(oris(s, sid1)) == 5, "36/37/38 cinco orientações, uma por emissão; identificadores únicos")

        # ---------- 21 · complemento solicitado e atendido; 22 · atualização espontânea
        await p12_reply(pg, sid1, "RESPOSTA B27 2")
        await c03(pg, sid1, "Solicitar complemento", "COMPLEMENTO B27")
        s = await st(pg); comp = sup(s, sid1)["log"][-1]
        ok(comp.get("decision") == "Solicitar complemento" and comp.get("expectsReply") is True, "21 complemento solicitado no pedido vinculado")
        await p12_reply(pg, sid1, "ENVIO COMPLEMENTO B27")
        s = await st(pg); env = sup(s, sid1)["log"][-1]
        ok(env.get("inReplyTo") == comp["id"] and "returnKind" not in env, "21 complemento atendido, vinculado")
        await go(pg, f"/professor/orientacoes/?s={sid1}")
        d = pg.locator(".lp-ori-detail")
        if await d.locator("form").count() == 0: await d.locator(".lp-ori-reply-open").click(); await pg.wait_for_timeout(200)
        f = d.locator("form")
        ok(await f.get_by_label("Como a orientação ajudou?").count() == 0, "22 atualização espontânea sem a pergunta da orientação")
        await f.locator("textarea").first.fill("ATUALIZACAO B27"); await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(450)
        s = await st(pg); up = sup(s, sid1)["log"][-1]
        ok(up.get("returnKind") == "atualizacao" and "inReplyTo" not in up, "22 atualização espontânea identificada (returnKind)")
        ok(sing(s)["version"] == 7, "negativo: respostas, complemento e atualização não criam versão do plano")
        await go(pg, f"/coordenacao/singular/?j={P}")
        app = await pg.locator("[data-block='lg-application']").inner_text()
        ok("Resposta à orientação · Ajudou" in app and "Envio de complemento" in app and "Atualização espontânea sobre o pedido" in app, "C-11: devolutivas distinguidas (resposta, complemento, atualização)")

        # ---------- 24 e 25 · históricos
        await go(pg, f"/professor/historico/?j={P}")
        card = pg.locator("article.lp-tl-card").filter(has_text="Acompanhamento Singular").first
        await card.evaluate("c => c.querySelectorAll('details').forEach(d => d.open = true)"); await pg.wait_for_timeout(150)
        ct = await card.inner_text()
        ok("Orientação da Direção" in ct and "Orientação da Coordenação" in ct and "Atualização espontânea sobre o pedido" in ct, "24 P-13: orientações, origens e devolutivas no histórico da Jornada")
        ok(not any(x in ct for x in RESTR) and "Versão" not in ct, "24 P-13 sem restritos e sem duplicar as versões do plano")
        await go(pg, f"/direcao/d-02/?s={sid1}")
        dm = await body(pg)
        ok("Acompanhamento Singular ativo (C-11)" in dm and not any(x in dm for x in RESTR), "25 D-02: vínculo com a C-11 sem conteúdo restrito")
        await go(pg, "/direcao/inicio/")
        ok(not await leak(pg), "D-01: só contagens, sem conteúdo restrito")

        # ---------- 29 e 31 · encerrar o pedido não encerra o Singular; nova emissão abre novo pedido
        await c03(pg, sid1, "Encerrar pedido", "Pedido encerrado B27")
        s = await st(pg)
        ok(sup(s, sid1)["state"] == "Concluído" and sing(s)["active"] and sing(s)["version"] == 7, "29 negativo: encerrar o pedido não encerra nem versiona o Singular")
        before, after, *_ = await c11(pg, {"Decisão": "Ajustar plano", "Estratégias para a aula · compartilhado": "ESTRATEGIA B27 C", "Síntese da decisão · restrito": "SINTESE B27 8"}, purpose="reply")
        sid2 = sing(after)["supportId"]
        ok(sid2 != sid1 and sup(after, sid1)["state"] == "Concluído" and len(oris(after, sid2)) == 1, "31 continuidade: novo pedido vinculado; o encerrado não é reaberto")
        await go(pg, f"/professor/jornada/?j={P}")
        await pg.locator(".lp-singular").evaluate("c => c.querySelectorAll('details').forEach(d => d.open = true)")
        href = await pg.locator(".lp-singular a", has_text="Conversa com a coordenação").get_attribute("href")
        ok(f"s={sid2}" in href, "P-03 acompanha o pedido vinculado vigente")
        await go(pg, f"/coordenacao/singular/?j={P}")
        app = await pg.locator("[data-block='lg-application']").inner_text()
        ok("Atualização espontânea sobre o pedido" in app and "pedido vinculado anterior" in app, "31 C-11: devolutivas do pedido vinculado anterior continuam consultáveis, identificadas")

        # ---------- 30 · encerrar o Singular não encerra o pedido
        before, after, shown, *_ = await c11(pg, {"Decisão": "Encerrar acompanhamento", "Síntese da decisão · restrito": "SINTESE B27 9"})
        ok(not sing(after)["active"] and not emitted(before, after) and not shown, "30 encerramento do Singular sem orientação")
        ok(sup(after, sid2)["state"] == sup(before, sid2)["state"] and sup(after, sid2)["log"] == sup(before, sid2)["log"], "30 negativo: o pedido vinculado não é encerrado automaticamente")
        await go(pg, f"/professor/jornada/?j={P}")
        ok(await pg.locator(".lp-singular").count() == 0, "P-03 deixa de mostrar o cartão do acompanhamento encerrado")

        # ---------- 11 · reabertura com orientação
        before, after, shown, checked, _ = await c11(pg, {"Decisão": "Reabrir acompanhamento", "Foco do acompanhamento · compartilhado": "FOCO B27 B", "Nível de suporte": "Nível 2 — Adaptação pedagógica integrada",
            "Professor especialista do Singular": "Prof. Caio Duarte", "Decisão conjunta · restrito": "CONJUNTA B27 3", "Comunicação à família · restrito": "FAMILIA B27 3",
            "Estratégias para a aula · compartilhado": "ESTRATEGIA B27 C", "Responsável": "Coordenação Pedagógica", "Próxima revisão": "2027-01-20", "Síntese da decisão · restrito": "SINTESE B27 10"}, purpose="reply")
        n11 = emitted(before, after)
        ok(sing(after)["active"] and len(n11) == 1 and n11[0]["text"].startswith("Acompanhamento Singular reaberto.") and shown and checked == 0, "11 reabertura com orientação, finalidade sem pré-seleção")
        ok(sing(after)["supportId"] == sid2, "31 reabertura continua no pedido vinculado aberto")

        # ---------- 32 · DB26-01 no pedido vinculado ao Singular
        await c03(pg, sid2, "Encerrar pedido", "Encerrado com pendências B27")
        await go(pg, f"/coordenacao/pedido/?j={P}&s={sid2}")
        nit = await pg.locator(".op-pertinence-item").count()
        ok(nit == 2 and await pg.locator(".op-pertinence input:checked").count() == 0, "32 reabertura do pedido do Singular: pertinência das 2 pendências, sem pré-seleção")
        await c03(pg, sid2, "Reabrir pedido", "Retomamos B27", reason="Retomada do pedido do Singular.", pert="mantida")
        s = await st(pg)
        ok(sup(s, sid2)["state"] == "Reaberto" and sup(s, sid2)["nextActor"] == "Aguardando professor" and len(sup(s, sid2)["log"][-1].get("pertinence", [])) == 2, "32 DB26-01 preservada: mantidas, próximo ator com o professor")
        ok(sing(s)["version"] == 10 and sing(s)["active"], "negativo: reabrir o pedido não versiona nem altera o Singular")

        # ---------- 34 · P-19 privada (luiza-b: Singular ativo, aula futura e titular da área P)
        await go(pg, "/professor/planejamento/?j=luiza-b")
        main = await pg.locator("main").inner_text()
        lg = sing(await st(pg), "luiza-b")
        ok("Orientações do Singular" in main and lg["plan"][0] in main, "34 P-19 consulta as estratégias compartilhadas do Singular")
        await pg.get_by_label("1. Objetivo da aula").fill(PRIV); await pg.get_by_label("2. Atividades e sequência").fill(PRIV)
        await pg.get_by_role("button", name="Salvar planejamento").click(); await pg.wait_for_timeout(300)
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
        s = await st(pg)
        stores = await pg.evaluate("Object.keys(sessionStorage).filter(k => !k.startsWith('larmonia-next-draft') && (sessionStorage.getItem(k) || '').includes('%s'))" % PRIV)
        ok(stores, "P-19 planejamento salvo (registro privado do professor: %s)" % stores)
        ok(json.dumps(sing(s, "luiza-b"), sort_keys=True) == json.dumps(lg, sort_keys=True), "34 planejamento não incorporado ao plano do Singular")
        leaks = []
        for path in ("/coordenacao/singular/?j=luiza-b", f"/coordenacao/pedido/?j=luiza-b&s={lg['supportId']}", "/coordenacao/jornada/?j=luiza-b", f"/direcao/d-02/?s={lg['supportId']}", "/direcao/d-04/", "/direcao/inicio/"):
            await go(pg, path)
            if PRIV in await body(pg): leaks.append(path)
        ok(not leaks, "34 P-19 não exposta na C-11, C-03, C-05, D-02, D-04 e D-01 %s" % leaks)

        # ---------- 33 · testes negativos de restritos nas telas do professor
        leaks = []
        for path in (f"/professor/jornada/?j={P}", f"/professor/apoio/?j={P}&s={sid1}", f"/professor/apoio/?j={P}&s={sid2}", f"/professor/orientacoes/?s={sid2}", f"/professor/historico/?j={P}", f"/professor/planejamento/?j={P}"):
            await go(pg, path)
            t = await body(pg)
            leaks += [path + ":" + x for x in RESTR if x in t]
        ok(not leaks, "33 nenhum campo restrito nas telas do professor %s" % leaks[:3])

        # ---------- 26 e 27 · troca de professor titular (helena-v, troca definitiva registrada na semente)
        sh = S["professor"]["singular"]["helena-v"]
        tr = next(t for t in S["coordination"]["transitions"] if t.get("pid") == "helena-v" and t["type"] == "Troca definitiva")
        await go(pg, "/coordenacao/singular/?j=helena-v")
        c = await pg.locator("main").inner_text()
        ok(tr["teacher"] in c, "26 C-11: titular atual identificado (" + tr["teacher"] + ")")
        s = await st(pg)
        ok(json.dumps(sing(s, "helena-v"), sort_keys=True) == json.dumps(sh, sort_keys=True), "26 plano, versões, situação e estratégias preservados")
        hist = await pg.locator("#lg-history-body").inner_text()
        ok(tr["teacher"] not in hist, "27 novo titular não aparece como autor das versões")
        hsid = sh["supportId"]
        ok(sup(s, hsid)["log"] == sup(S, hsid)["log"] and all(l.get("author") != tr["teacher"] for l in sup(s, hsid)["log"]), "27 orientações e respostas com as autorias originais")
        ok("Origem:" not in hist and "Competência não informada" in hist, "35 versões anteriores ao B2.7: sem origem presumida, rótulo neutro")
        await go(pg, "/professor/jornada/?j=helena-v")
        t = await body(pg)
        ok(not [x for x in ("SINTESE", "BARREIRA") if x in t], "26 P-03 da Jornada com novo titular: nada restrito")

        # ---------- 39 · responsividade (C-11 e P-03)
        for w in (390,):
            await pg.set_viewport_size({"width": w, "height": 844})
            for path in (f"/coordenacao/singular/?j={P}", f"/professor/jornada/?j={P}"):
                await go(pg, path)
                ok(await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f"39 {path.split('?')[0]} a {w} px sem rolagem horizontal")

        s = await st(pg)
        old = {x["id"]: x for x in S["supports"]}
        ok(all(x["log"][:len(old[x["id"]]["log"])] == old[x["id"]]["log"] for x in s["supports"] if x["id"] in old), "histórico anterior preservado em todos os pedidos")
        ok(all(json.dumps(s["professor"]["singular"][k], sort_keys=True) == json.dumps(v, sort_keys=True) for k, v in S["professor"]["singular"].items() if v), "35 registros Singular históricos preservados")
        if OUT: json.dump(s, open(OUT, "w"), ensure_ascii=False)
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
