"""QA de navegador · B2.6: natureza, competência e histórico dos atos (DI-01, matriz de competências v1.1).
Semente: ../qa-state-b251.json (estado final do qa_b2_5_1.py; dados fictícios), com dois registros históricos incompletos
acrescentados em memória (decisão sem origem e sem autoria; orientação sem origem). Cenários 13 a 24 da autorização B2.6,
seção 13, e o comportamento ATUAL da PA-B26-01 (só verificado e documentado; nada implementado).
Uso: python3 qa_b2_6.py <url> [estado-final.json]"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "..", "qa-state-b251.json")))
hist = next(x for x in S["supports"] if x["id"] == "qa-b24-hist")
hist["log"].append({"text": "DECISAO ANTIGA SEM ORIGEM", "at": "2026-09-03T10:00:00Z", "author": "", "kind": "decision"})
SEED = json.dumps(S)
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
DIR = "Priscilla · Direção (demonstração)"
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(s, sid): return next(x for x in s["supports"] if x["id"] == sid)
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def mt(pg): return await pg.locator("main").inner_text()
async def confirm(pg):
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
async def pertinencia(f, escolhas):
    """B2.6.1 · DB26-01: escolha consciente da pertinência de cada solicitação anterior (sem pré-seleção)."""
    itens = f.locator(".op-pertinence-item"); n = await itens.count()
    livre = await f.locator(".op-pertinence input:checked").count() == 0
    for i in range(n): await itens.nth(i).locator(f"input[value='{escolhas[i] if isinstance(escolhas, list) else escolhas}']").check()
    return n, livre
async def c03(pg, sid, person, action, text, purpose=None, reason=None, acting=False, submit=True, pert=None):
    await go(pg, f"/coordenacao/pedido/?j={person}&s={sid}" + ("&acting=direcao" if acting else ""))
    f = pg.locator(".ls-decision form")
    await f.locator(f"input[type=radio][value='{action}']").check()
    if purpose: await f.locator(f".op-purpose input[value='{purpose}']").check()
    if reason is not None: await f.locator("textarea.ls-reason").fill(reason)
    if pert is not None: await pertinencia(f, pert)
    await f.locator("textarea.ls-shared").fill(text)
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    if action not in ("Encerrar pedido", "Cancelar pedido"): await f.locator("input[type=date]").fill("2026-11-30")
    if submit:
        await f.locator(".ls-submit").click(); await pg.wait_for_timeout(250); await confirm(pg)
async def p13_details(pg, person, text):
    await go(pg, f"/professor/historico/?j={person}")
    card = pg.locator("article.lp-tl-card").filter(has_text=text).first
    await card.evaluate("c => c.querySelectorAll('details').forEach(d => d.open = true)"); await pg.wait_for_timeout(150)
    return await card.inner_text()
async def d04_detail(pg, entry_prefix, title_part=None):
    await go(pg, "/direcao/d-04/")
    rows = pg.locator(f'.dg-row[data-entry^="{entry_prefix}"]')
    if title_part: rows = rows.filter(has_text=title_part)
    await rows.first.click(); await pg.wait_for_timeout(300)
    return await pg.locator("section[aria-label='Identificação do registro']").first.inner_text()

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await go(pg, "/coordenacao/inicio/")
        s0 = await st(pg); plans0 = json.dumps(s0["professor"].get("plans"), sort_keys=True)

        # ---------- 13, 14, 17 · P-13 (Luiza): encerramento pela Direção, reabertura pela Coordenação, motivo
        t = await p13_details(pg, "luiza-b", "ORIENTACAO ENCERRADO B23")
        ok("Encerramento de pedido · Direção" in t, "14 P-13: encerramento identificado com a origem Direção")
        ok("Reabertura de pedido · Coordenação" in t and "Motivo da reabertura:" in t, "13/17 P-13: reabertura pela Coordenação, com o motivo")
        ok("Pedido de apoio" in t and "Competência" not in t and "Natureza:" not in t, "P-13: atos identificados, sem classificação interna de competência ao professor")
        # 15, 16 · P-13 (Ana): orientação respondida e complemento atendido
        t = await p13_details(pg, "ana-v", "ORIENTACAO B251")
        ok("Respondida" in t and "Retorno à orientação de" in t, "15 P-13: orientação respondida e resposta vinculada")
        ok("Pedido de complemento · Atendido" in t and "Complemento ao pedido de" in t, "16 P-13: complemento atendido e envio vinculado")
        ok("Orientação da Direção" in t and "Orientação da Coordenação" in t, "13/14 P-13: origem de cada orientação")
        # 18 · registro histórico incompleto (Bruno, qa-b24-hist)
        t = await p13_details(pg, "bruno-v", "ORIENTACAO HISTORICA SEM ID")
        ok("Autoria não informada" in t and "Registro institucional" in t and "DECISAO ANTIGA SEM ORIGEM" in t, "18 P-13: registro incompleto com rótulos neutros")
        ok("Orientação pedagógica" in t and "Orientação da Coordenação" not in t.split("ORIENTACAO HISTORICA SEM ID")[0][-200:], "18 P-13: orientação sem origem não recebe origem presumida")
        ok("Marina" not in t.split("DECISAO ANTIGA SEM ORIGEM")[0][-120:], "18 P-13: registro antigo não atribuído ao titular atual")

        # ---------- 22 · C-03: histórico integrado (Luiza)
        await go(pg, "/coordenacao/pedido/?j=luiza-b&s=stitch-s3")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Decisão da Direção · Encerramento de pedido" in h and "Decisão da coordenação · Reabertura de pedido" in h, "22 C-03: decisões com a origem registrada (Direção não vira Coordenação)")
        ok("Natureza: Acompanhamento pedagógico · Direção · competência transversal" in h and "Natureza: Acompanhamento pedagógico · Coordenação" in h and "Professor · retorno ao pedido" in h, "22 C-03: natureza e competência de cada ato")
        ok("Pedido de complemento · Atendido" in h and "Complemento do professor · Atende ao pedido de complemento de" in h, "22 C-03: complementos preservados (B2.5.1)")
        await go(pg, "/coordenacao/pedido/?j=bruno-v&s=qa-b24-hist")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Decisão registrada" in h and "Natureza não informada · Competência não informada" in h and "Autoria não informada" not in h.split("DECISAO ANTIGA SEM ORIGEM")[0][-10:], "6/7 C-03: decisão antiga sem origem com rótulo neutro")
        ok("Competência não informada" in h.split("ORIENTACAO HISTORICA SEM ID")[0], "6 C-03: orientação antiga sem origem, competência não presumida")

        # ---------- 23 · D-02: compartilháveis e restritos
        await go(pg, "/direcao/d-02/?s=stitch-s3")
        dt = await mt(pg)
        ok("Encerramento de pedido · Direção" in dt and "Reabertura de pedido · Coordenação" in dt, "23 D-02: movimentações com ato e origem registrados")
        ok("Natureza: Decisão institucional · Direção · competência própria" in dt and "Fundamentação (restrita à Direção)" in dt, "23 D-02: decisão institucional própria; fundamentação restrita só aqui")
        await go(pg, "/direcao/d-02/?s=qa-b24-hist")
        ok("Movimentação do pedido · origem não registrada" in await mt(pg), "23 D-02: movimentação antiga sem origem, neutra")

        # ---------- 19, 20, 21 · D-04
        t = await d04_detail(pg, "registro:decision:")
        tl = t.lower()
        ok("área do registro" in tl and "natureza do ato\ndecisão institucional\n" in tl and "origem institucional\ndireção\n" in tl and "direção · competência própria" in tl, "19/20 D-04: decisão institucional, origem Direção, competência própria")
        t = await d04_detail(pg, "encaminhamento:", "Recebimento confirmado")
        ok("Execução operacional · Execução do encaminhamento" in t and "origem institucional\ncoordenação\n" in t.lower() and "competência exercida\ncoordenação" in t.lower(), "19/20 D-04: execução do encaminhamento pela Coordenação")
        t = await d04_detail(pg, "encaminhamento:", "enviado pela Direção")
        ok("Decisão institucional · Encaminhamento institucional" in t and "Direção · competência própria" in t, "19 D-04: encaminhamento enviado pela Direção")
        t = await d04_detail(pg, "evento:", "Retorno à Coordenação")
        ok("Acompanhamento pedagógico · Retorno do professor" in t and "Registro do professor" in t, "19 D-04: retorno do professor")
        t = await d04_detail(pg, "registro:ops:")
        ok("Não classificada nesta etapa" in t and "Não registrada neste tipo de registro" in t, "21 D-04: sem origem registrada, nada inferido")
        ok("Fundamentação" not in t, "D-04: nada restrito na identificação")

        # ---------- 24 · P-06 e P-12 sem mudança funcional
        await go(pg, "/professor/orientacoes/?s=stitch-s3")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Complemento pendente" in det and await pg.locator(".lp-ori-detail .lp-ori-reply-open", has_text="Enviar complemento").count() == 1, "24 P-12: comportamento do B2.5.1 preservado")
        await go(pg, "/professor/apoio/?j=luiza-b&s=stitch-s3")
        ok(await pg.locator("main form button[type=submit]").count() >= 1 and "Pedido de complemento · Pendente" in await mt(pg), "24 P-06: formulário e situação do complemento preservados")
        ok(json.dumps((await st(pg))["supports"]) == json.dumps(S["supports"]), "24 navegar pelas telas não altera nenhum pedido")

        # ---------- Direção transversal plena
        await c03(pg, "stitch-s4", "ana-v", "Orientar o professor", "ORIENTACAO B26 DIRECAO", purpose="info", acting=True)
        e = sup(await st(pg), "stitch-s4")["log"][-1]
        ok(e.get("origin") == "direcao" and e["author"] == DIR, "Direção atua na C-03 sem restrição, com origem e autoria próprias")
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        ok("Direção · competência transversal" in await pg.locator("section[aria-labelledby='ls-history']").inner_text(), "competência transversal da Direção identificada")

        # ---------- PA-B26-01 · comportamento ATUAL (verificado e documentado; nada implementado)
        await c03(pg, "stitch-s4", "ana-v", "Orientar o professor", "ORIENTACAO PA-B26-01", purpose="reply")
        await c03(pg, "stitch-s4", "ana-v", "Solicitar complemento", "COMPLEMENTO PA-B26-01")
        r = sup(await st(pg), "stitch-s4")
        ok(r["state"] == "Precisa de complemento" and r["nextActor"] == "Aguardando professor", "PA 1/2 antes: duas pendências com o professor")
        await c03(pg, "stitch-s4", "ana-v", "Encerrar pedido", "Encerrado com pendências.")
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("aguarda" not in det.lower() and "Complemento pendente" not in det and await pg.locator(".lp-ori-detail .lp-ori-reply-open").count() == 0, "PA 1/2 encerrado: pendências deixam de aparecer; sem resposta")
        # B2.6.1 · DB26-01-g (ajuste autorizado): a reabertura passa a exigir a pertinência de cada pendência
        # anterior. Expectativas originais (comportamento anterior à DB26-01) registradas em B2_6_1_RESULTADOS_TESTES.md.
        # Ordem do histórico: orientação (mantida), complemento (sem efeito).
        await c03(pg, "stitch-s4", "ana-v", "Reabrir pedido", "Retomamos.", reason="Nova necessidade apontada pela família.", pert=["mantida", "sem-efeito"])
        r = sup(await st(pg), "stitch-s4")
        ok(r["state"] == "Reaberto" and r["nextActor"] == "Aguardando professor", "PA 5 reabertura: Reaberto, próximo ator com o professor (orientação mantida)")
        await go(pg, "/professor/orientacoes/?s=stitch-s4")
        det = await pg.locator(".lp-ori-detail").inner_text()
        ok("Aguardando sua resposta" in det and "Sem efeito após reabertura" in det and "2 solicitações" not in det.lower(), "PA 3 reabertura: só a solicitação mantida aguarda; a outra fica sem efeito")
        ok("Com a Coordenação" not in det and await pg.locator(".lp-ori-detail .lp-ori-reply-open").count() == 1, "PA 5/9 P-12: ação de resposta sem a etiqueta contraditória 'Com a Coordenação'")
        ok("Orientação retomada em" in det, "PA 8 pendência retomada identificada")
        await go(pg, "/coordenacao/pedido/?j=ana-v&s=stitch-s4")
        h = await pg.locator("section[aria-labelledby='ls-history']").inner_text()
        ok("Decisão da coordenação · Encerramento de pedido" in h and "Decisão da coordenação · Reabertura de pedido" in h and "Sem efeito após reabertura" in h and "Pertinência:" in h, "PA 4/9 C-03: encerramento, reabertura e pertinência das pendências identificáveis")

        s = await st(pg)
        ok(json.dumps(s["professor"].get("plans"), sort_keys=True) == plans0, "planejamento privado inalterado")
        old = {x["id"]: x for x in S["supports"]}
        ok(all(x["log"][:len(old[x["id"]]["log"])] == old[x["id"]]["log"] for x in s["supports"] if x["id"] in old), "histórico anterior preservado em todos os pedidos")
        if OUT: json.dump(s, open(OUT, "w"), ensure_ascii=False)
        ok(not errs, "sem erros de página: %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
