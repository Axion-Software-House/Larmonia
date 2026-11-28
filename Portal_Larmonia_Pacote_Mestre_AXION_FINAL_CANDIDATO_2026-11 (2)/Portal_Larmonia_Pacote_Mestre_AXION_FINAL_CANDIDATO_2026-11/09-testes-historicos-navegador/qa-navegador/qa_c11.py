"""QA de navegador · Etapa 8 (C-11 Núcleo Singular).
Usa a semente qa-state-c11.json (mk_c11_seed.py). Confere consulta, filtros,
homônimos, Jornada, barreira, plano, responsáveis, estratégias, aplicação,
manter, ajustar, encerrar, reabrir, histórico, autoria, visibilidade restrita
nas telas do professor (P-03, P-06, P-11, P-12, P-13), C-05, C-08, C-14 e
1280/390 px. Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys, copy
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c11.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
RESTRICTED = ["BARREIRA RESTRITA QA", "NOTA RESTRITA QA", "DECISAO CONJUNTA RESTRITA QA", "COMUNICACAO FAMILIA RESTRITA QA",
              "BARREIRA ANA QA", "NOTA ANA QA", "CONJUNTA ANA QA", "FAMILIA ANA QA"]
CLINICAL = r"\b(TDAH|TEA|autismo|autista|transtorno|laudo|CID-?\d|síndrome|deficit de atenção|déficit de atenção)\b"
EXPECT = {"davi-v": "Revisão pendente", "helena-v": "Em acompanhamento", "luiza-b": "Reaberto · em acompanhamento", "caio-g": "Encerrado"}
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def rows(pg): return await pg.locator(".lg-queue-row").evaluate_all("e=>e.map(x=>x.dataset.journey)")
async def confirm(pg):
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
async def pill(pg, label, value):
    await pg.locator(f'label.lq-pill select[aria-label="{label}"]').select_option(value); await pg.wait_for_timeout(250)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    await f.locator(f".op-purpose input[value='{valor}']").check()
async def decide(pg, **v):
    f = pg.locator(".lg-decision form")
    for label, val in v.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
    if await f.locator(".op-purpose").count(): await finalidade(f, "info")  # só quando a decisão emite orientação
    await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count(): await confirm(pg)
    alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
    if await pg.locator("dialog[open]").count():
        alert += " " + await pg.locator("dialog[open]").inner_text(); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
    return alert
async def setst(pg, s): await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(s))
async def leak(pg, path):
    await go(pg, path); t = await pg.locator("main").text_content()
    return [r for r in RESTRICTED if r in t], t

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        async def ctx(w):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script(INIT); pg = await x.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return x, pg
        seen = {}
        for w in (1280, 390):
            x, pg = await ctx(w)
            await go(pg, "/coordenacao/singular/")
            ok(await pg.locator("h1#page-title").inner_text() == "Núcleo Singular", f"{w}: título da C-11")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: sem rolagem horizontal")
            ok(await pg.locator("main form").count() == 0, f"{w}: fila sem formulários")
            r = await rows(pg); seen[w] = r
            ok(r == list(EXPECT), f"{w}: fila com os acompanhamentos registrados, por situação {r}")
            tags = await pg.locator(".lg-queue-row").evaluate_all("e=>Object.fromEntries(e.map(x=>[x.dataset.journey, x.querySelector('.lr-tag').textContent]))")
            ok(tags == EXPECT, f"{w}: situação lida das versões {tags}")
            ok("helena-c" not in r, f"{w}: homônimo sem acompanhamento fora da fila")
            opts = " ".join(await pg.locator(".lg-filters select").evaluate_all("e=>e.map(s=>[...s.options].map(o=>o.text).join(' '))"))
            ok(not re.search(CLINICAL, opts, re.I) and not re.search(r"diagnóstico|grau|dificuldade", opts, re.I), f"{w}: filtros sem diagnóstico nem grau de dificuldade")
            await pill(pg, "Situação", "Encerrado"); ok(await rows(pg) == ["caio-g"], f"{w}: filtro por situação")
            await pill(pg, "Situação", "Todas"); await pill(pg, "Professor", "Prof. André Siqueira"); ok(await rows(pg) == ["luiza-b"], f"{w}: filtro por professor")
            await pill(pg, "Professor", "Todos"); await pill(pg, "Modalidade", "Guitarra"); ok(await rows(pg) == ["caio-g"], f"{w}: filtro por modalidade")
            await pill(pg, "Modalidade", "Todas"); await pill(pg, "Núcleo", "Base Musical"); ok(await rows(pg) == ["davi-v"], f"{w}: filtro por núcleo")
            await pill(pg, "Núcleo", "Todos"); await pill(pg, "Próxima revisão", "09/2026"); ok(await rows(pg) == ["davi-v"], f"{w}: filtro por período de revisão")
            await pill(pg, "Próxima revisão", "Todos"); await pill(pg, "Responsável", "Ana Lima · Coordenação"); ok(len(await rows(pg)) == 4, f"{w}: filtro por responsável")
            await pill(pg, "Responsável", "Todos")
            await pg.locator(".lg-filters input[type=search]").fill("leandro"); await pg.wait_for_timeout(250); ok(await rows(pg) == ["caio-g"], f"{w}: busca por professor")
            await pg.locator(".lg-filters input[type=search]").fill("")
            # detalhe
            await go(pg, "/coordenacao/singular/?j=helena-v")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: detalhe sem rolagem horizontal")
            rb = await pg.locator("[data-block='lg-restricted']").inner_text()
            ok(all(x in rb for x in RESTRICTED[:4]) and "Restrito à Coordenação" in rb, f"{w}: registros restritos identificados na C-11")
            pb = await pg.locator("[data-block='lg-plan']").inner_text()
            ok("Compartilhado com o professor" in pb and "Pausa combinada a cada bloco de prática" in pb and "Sustentar propostas musicais" in pb and not any(x in pb for x in RESTRICTED), f"{w}: plano compartilhado sem conteúdo restrito")
            ok("Ajudou parcialmente" in await pg.locator("[data-block='lg-application']").inner_text(), f"{w}: aplicação vem do retorno do professor (P-06)")
            ok("Violino" in await pg.locator(".lg-head").inner_text() and "Formação Musical" in await pg.locator(".lg-head").inner_text(), f"{w}: Jornada correta (Violino · Formação Musical)")
            ok(not re.search(CLINICAL, await pg.locator("main").inner_text(), re.I), f"{w}: nenhum termo clínico ou diagnóstico")
            await go(pg, "/coordenacao/singular/?j=helena-c")
            t = await pg.locator("main").inner_text()
            ok("Nenhum acompanhamento Singular registrado nesta Jornada" in t and not any(x in t for x in RESTRICTED), f"{w}: homônimo (Canto) não herda o acompanhamento")
            await x.close()
        ok(seen[1280] == seen[390], "desktop e mobile com os mesmos resultados")

        # ================= fluxos (1280) =================
        x, pg = await ctx(1280)
        # visibilidade nas telas do professor (Helena · Violino)
        # AUD-01 (Correção 2): na semente, Helena passou ao Prof. Rafael Mendonça em 01/09/2026 (qa-t0).
        # 1) Como professora anterior: nada restrito e nenhuma orientação ativa de Helena em P-12, P-11 e P-01.
        for path, name in [("/professor/jornada/?j=helena-v", "P-03"), ("/professor/orientacoes/", "P-12"), ("/professor/historico/?j=helena-v", "P-13"),
                           ("/professor/pendencias/", "P-11"), ("/professor/apoio/?j=helena-v&s=qa-c11-sup-helena", "P-06"), ("/professor/inicio/", "P-01")]:
            lk, t = await leak(pg, path)
            ok(not lk, f"{name} não mostra informação restrita {lk}")
            if name == "P-03":
                ok("Apresentar uma proposta por vez" in t and "Acompanhamento Singular" in t, "P-03 mostra a orientação pedagógica necessária")
                ok("Prof. Rafael Mendonça" in t, "AUD-03 P-03 identifica o titular atual (Prof. Rafael Mendonça)")
            if name in ("P-12", "P-11", "P-01"):
                ok("Helena" not in t, f"AUD-01 {name} da professora anterior sem orientações e pendências ativas de Helena")
        # 2) Como titular: nova troca definitiva para a professora (histórico preservado; só nesta sessão de teste).
        s = await st(pg); s0 = copy.deepcopy(s)
        s["coordination"]["transitions"].append({"id": "qa-c11-retorno", "pid": "helena-v", "type": "Troca definitiva", "teacher": "Prof(a) Marina Alves",
                                                 "previous": "Prof. Rafael Mendonça", "start": "2026-09-10", "end": "", "at": "2026-09-10T10:00:00Z", "author": "Coordenação"})
        await setst(pg, s)
        for path, name in [("/professor/orientacoes/", "P-12"), ("/professor/pendencias/", "P-11"), ("/professor/inicio/", "P-01")]:
            lk, t = await leak(pg, path)
            ok(not lk and "Helena" in t, f"{name} da titular mostra Helena sem informação restrita {lk}")
        lk, t = await leak(pg, "/professor/orientacoes/")
        ok("Apresentar uma proposta por vez" in t, "P-12 da titular mostra o plano compartilhado do Singular")
        await setst(pg, s0)
        # NA não abre Singular
        s0 = await st(pg)
        ok("bruno-v" not in s0["professor"]["singular"] and any(v.get("state") == "Não aplicável" for v in s0["maps"]["bruno-v"]["contents"].values()), "Jornada com Não aplicável sem acompanhamento Singular automático")
        await go(pg, "/coordenacao/singular/?j=bruno-v")
        ok("não abre nem altera acompanhamento Singular" in await pg.locator("main").inner_text(), "C-11 explica que Não aplicável não abre acompanhamento")
        # abrir (Ana)
        await go(pg, "/coordenacao/singular/?j=ana-v")
        ok("Nenhum acompanhamento Singular registrado" in await pg.locator("main").inner_text(), "Ana sem acompanhamento antes da triagem")
        al = await decide(pg, **{"Síntese da decisão · restrito": "Tentativa sem nível"})
        ok("nível de suporte" in al.lower() and "ana-v" not in (await st(pg))["professor"]["singular"], "Abertura exige nível e especialista")
        base = {"Barreira observada · restrito à Coordenação": "BARREIRA ANA QA: perde a referência rítmica ao tocar em grupo.",
                "Foco do acompanhamento · compartilhado": "Sustentar a pulsação nas práticas em grupo.",
                "Nível de suporte": "Nível 1 — Suporte consultivo", "Professor especialista do Singular": "Profª Marta Lins",
                "Decisão conjunta · restrito": "CONJUNTA ANA QA: titular, especialista e coordenação.",
                "Comunicação à família · restrito": "FAMILIA ANA QA: contato em 10/09/2026.",
                "Estratégias para a aula · compartilhado": "Contar a entrada em voz alta.\nTocar primeiro com o professor.",
                "Responsável": "Ana Lima · Coordenação", "Próxima revisão": "2026-10-30", "Síntese da decisão · restrito": "NOTA ANA QA: abertura após escuta."}
        await decide(pg, **base)
        s = await st(pg); a = s["professor"]["singular"].get("ana-v", {})
        ok(a.get("active") and a["version"] == 1 and a["decision"] == "Ativar acompanhamento" and a["author"] == "Coordenação" and a["from"] == "Sem acompanhamento", "Abertura com decisão, autoria e situação anterior")
        ok(a["barrier"].startswith("BARREIRA ANA QA") and a["plan"] == ["Contar a entrada em voz alta.", "Tocar primeiro com o professor."] and a["responsible"] == "Ana Lima · Coordenação", "Barreira, estratégias e responsável registrados")
        sup = [r for r in s["supports"] if r["id"] == a["supportId"]][0]
        ok(sup["person"] == "ana-v" and sup["log"][-1]["kind"] == "orientation" and "BARREIRA" not in json.dumps(sup), "Orientação compartilhada vai ao pedido de apoio sem a barreira")
        # manter com mudança: recusado
        al = await decide(pg, **{"Decisão": "Manter acompanhamento", "Estratégias para a aula · compartilhado": "Outra estratégia.", "Síntese da decisão · restrito": "Manter"})
        ok("Ajustar plano" in al and (await st(pg))["professor"]["singular"]["ana-v"]["version"] == 1, "Manter não aceita mudança no plano")
        await go(pg, "/coordenacao/singular/?j=ana-v")
        await decide(pg, **{"Decisão": "Manter acompanhamento", "Estratégias para a aula · compartilhado": "Contar a entrada em voz alta.\nTocar primeiro com o professor.", "Síntese da decisão · restrito": "Revisão: plano mantido."})
        a = (await st(pg))["professor"]["singular"]["ana-v"]
        ok(a["version"] == 2 and a["decision"] == "Manter acompanhamento" and a["plan"] == ["Contar a entrada em voz alta.", "Tocar primeiro com o professor."], "Manter registra a revisão sem mudar o plano")
        await decide(pg, **{"Decisão": "Ajustar plano", "Estratégias para a aula · compartilhado": "Contar a entrada em voz alta.\nTocar primeiro com o professor.\nGravar a prática para ouvir junto.", "Síntese da decisão · restrito": "Ajuste: nova estratégia."})
        a = (await st(pg))["professor"]["singular"]["ana-v"]
        ok(a["version"] == 3 and len(a["plan"]) == 3 and a["previous"]["version"] == 2, "Ajustar cria nova versão e preserva a anterior")
        lk, t = await leak(pg, "/professor/jornada/?j=ana-v")
        ok(not lk and "Gravar a prática para ouvir junto" in t, "P-03 recebe a estratégia ajustada sem informação restrita")
        # AUD-01 (Correção 2): Ana é da Profª Larissa Prado na semente; a orientação nova vai à titular.
        await go(pg, "/professor/pendencias/")
        await pg.get_by_placeholder("Buscar aluno ou pendência").fill("Ana Costa"); await pg.wait_for_timeout(400)
        t = await pg.locator("main").text_content()
        ok("Nova orientação" not in t and not any(r in t for r in RESTRICTED), "AUD-01 P-11 de outra professora não recebe a orientação de Ana")
        s = await st(pg); s["coordination"]["teachers"]["ana-v"] = "Prof(a) Marina Alves"; await setst(pg, s)
        await go(pg, "/professor/pendencias/")
        await pg.get_by_placeholder("Buscar aluno ou pendência").fill("Ana Costa"); await pg.wait_for_timeout(400)
        t = await pg.locator("main").text_content()
        ok("Nova orientação" in t and not any(r in t for r in RESTRICTED), "P-11 do professor titular recebe a orientação nova pela regra existente, sem conteúdo restrito")
        s = await st(pg); s["coordination"]["teachers"]["ana-v"] = "Profª Larissa Prado"; await setst(pg, s)
        lk, _ = await leak(pg, "/professor/historico/?j=ana-v"); ok(not lk, "P-13 de Ana sem informação restrita")
        lk, _ = await leak(pg, "/professor/orientacoes/"); ok(not lk, "P-12 sem informação restrita")
        # troca de professor (C-14)
        await go(pg, "/coordenacao/transicoes/?j=ana-v")
        # C-14 (Etapa 11): professor escolhido na lista ou informado; motivo obrigatório.
        f = pg.locator(".lw-composer form")
        await f.locator('label.field:has(> span:text-is("Tipo")) select').select_option("Troca definitiva")
        await f.locator('label.field:has(> span:text-is("Professor que receberá")) select').select_option("Outro professor (informar o nome)")
        await f.locator('label.field:has(> span:text-is("Nome do professor")) input').fill("Prof. Novo Titular QA")
        await f.locator('label.field:has(> span:text-is("Início")) input').fill("2026-09-01")
        await f.locator('label.field:has(> span:text-is("Motivo")) textarea').fill("Redistribuição de carteira.")
        await f.locator('label.field:has(> span:text-is("Orientação de continuidade")) textarea').fill("Manter as estratégias do acompanhamento Singular.")
        await f.get_by_role("button").last.click(); await pg.wait_for_timeout(300); await confirm(pg)
        await go(pg, "/coordenacao/singular/?j=ana-v")
        a2 = (await st(pg))["professor"]["singular"]["ana-v"]
        ok("Prof. Novo Titular QA" in await pg.locator(".lg-head").inner_text() and a2["version"] == 3 and a2["active"], "Troca de professor não apaga o acompanhamento; titular atualizado")
        ok("1 troca definitiva registrada" in await pg.locator("[data-block='lg-continuity']").inner_text(), "Continuidade mostra a troca e preserva o plano")
        # encerrar e reabrir
        await decide(pg, **{"Decisão": "Encerrar acompanhamento", "Síntese da decisão · restrito": "Objetivo alcançado."})
        a = (await st(pg))["professor"]["singular"]["ana-v"]
        ok(not a["active"] and a["version"] == 4 and a["to"] == "Encerrado" and a["previous"]["previous"]["previous"]["version"] == 1, "Encerrar preserva todas as versões")
        ok("Encerrado" in await pg.locator(".lg-head").inner_text() and await pg.locator(".lk-versions li").count() == 4, "C-11 mostra o histórico completo após o encerramento")
        lk, t = await leak(pg, "/professor/jornada/?j=ana-v"); ok(not lk and await pg.locator(".lp-singular").count() == 0, "P-03 deixa de mostrar o cartão do acompanhamento encerrado")
        await go(pg, "/coordenacao/singular/?j=ana-v")
        al = await decide(pg, **{"Decisão": "Reabrir acompanhamento", "Síntese da decisão · restrito": "Retomar."})
        ok("decisão conjunta" in al.lower() and not (await st(pg))["professor"]["singular"]["ana-v"]["active"], "Reabrir exige decisão conjunta e comunicação à família")
        await go(pg, "/coordenacao/singular/?j=ana-v")
        await decide(pg, **{"Decisão": "Reabrir acompanhamento", "Decisão conjunta · restrito": "Titular e coordenação.", "Comunicação à família · restrito": "Família informada.", "Próxima revisão": "2026-11-30", "Síntese da decisão · restrito": "Retomar após nova leitura."})
        a = (await st(pg))["professor"]["singular"]["ana-v"]
        ok(a["active"] and a["version"] == 5 and a["decision"] == "Reabrir acompanhamento" and a["previous"]["active"] is False and a["from"] == "Encerrado", "Reabrir cria nova versão sem apagar decisões anteriores")
        hv = await pg.locator(".lk-versions").inner_text()
        ok(all(x in hv for x in ["Reabrir acompanhamento", "Encerrar acompanhamento", "Ajustar plano", "Manter acompanhamento", "Ativar acompanhamento"]) and hv.count("Coordenação") >= 5, "Histórico com cada decisão e autoria")
        ok("Reaberto · em acompanhamento" in await pg.locator(".lg-head").inner_text(), "Situação mostra a reabertura")
        # C-05 e Direção
        await go(pg, "/coordenacao/jornada/?j=ana-v")
        ok("Ana Costa" in await pg.locator("main").inner_text(), "C-05 mantém a Jornada")
        await go(pg, "/coordenacao/singular/?j=davi-v&acting=direcao")
        await decide(pg, **{"Decisão": "Manter acompanhamento", "Próxima revisão": "2026-10-10", "Síntese da decisão · restrito": "Direção acompanha a revisão."})
        d_ = (await st(pg))["professor"]["singular"]["davi-v"]
        ok("Direção" in d_["author"] and d_["version"] == 2, "Direção decide com autoria identificada")
        s = await st(pg)
        ok("bruno-v" not in s["professor"]["singular"], "Nenhum acompanhamento criado sem decisão")
        await x.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
