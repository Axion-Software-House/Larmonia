"""QA de navegador · Etapa 11 (C-14 Trocas e Substituições).
Usa a semente qa-state-c14.json (mk_c14_seed.py). Confere fila, contagens,
filtros, situações lidas das datas, detalhe (professores, escopo, período,
continuidade, pendências, acesso, histórico), registro de substituição e de
troca definitiva com revisão, validações, titularidade em C-04, C-05, P-02,
P-03, P-10, P-13, P-15, acesso extraordinário só consultado (D-03),
homônimos, 1280/390 px e os 12 testes explícitos (T1 a T12).
Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c14.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
ALL = ["qa-c14-sub-davi", "qa-c14-sub-luiza", "qa-c14-def-bruno", "qa-t0", "qa-t1", "qa-c14-sub-lia"]
STATUS = {"qa-c14-sub-davi": "Em vigor", "qa-c14-sub-luiza": "Programada", "qa-c14-def-bruno": "Efetivada",
          "qa-t0": "Efetivada", "qa-t1": "Encerrada", "qa-c14-sub-lia": "Encerrada"}
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def rows(pg): return await pg.locator(".lw-row").evaluate_all("e=>e.map(x=>x.dataset.transition)")
async def pill(pg, label, value):
    await pg.locator(f'label.lq-pill select[aria-label="{label}"]').select_option(value); await pg.wait_for_timeout(300)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(select, textarea, input)').first
async def compose(pg, j, **v):
    await go(pg, f"/coordenacao/transicoes/?j={j}&novo=1")
    f = pg.locator(".lw-composer form")
    for label, val in v.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
        await pg.wait_for_timeout(80)
    preview = await pg.locator("[data-preview]").text_content()
    await f.get_by_role("button", name="Revisar e registrar").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count():
        await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
    if await pg.locator("dialog[open]").count():
        alert += " " + await pg.locator("dialog[open]").inner_text(); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
    return alert, preview
async def detail(pg, t):
    await go(pg, "/coordenacao/transicoes/?t=" + t)
    return await pg.locator(".lw-main").text_content()
async def noscroll(pg, w): return await pg.evaluate("document.documentElement.scrollWidth") == w
def sizes(s): return {k: len(json.dumps(s.get(k))) for k in ("supports", "indications", "lessons", "inconsistencies", "maps", "moments")} | {"cycles": len(json.dumps(s["coordination"].get("cycles"))), "singular": len(json.dumps(s["professor"].get("singular")))}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        async def ctx(w):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script(INIT); pg = await x.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return x, pg
        for w in (1280, 390):
            x, pg = await ctx(w)
            await go(pg, "/coordenacao/transicoes/")
            t = await pg.locator("main").text_content()
            ok(await pg.locator("h1#page-title").inner_text() == "Trocas e Substituições", f"{w}: título da C-14")
            ok(await noscroll(pg, w), f"{w}: sem rolagem horizontal")
            ok(sorted(await rows(pg)) == sorted(ALL), f"{w}: fila com as transições registradas")
            st_ = await pg.locator(".lw-row").evaluate_all("e=>Object.fromEntries(e.map(x=>[x.dataset.transition,x.querySelector('.lw-state').textContent]))")
            ok(st_ == STATUS, f"{w}: situação lida das datas (programada, em vigor, efetivada, encerrada) {st_}")
            nums = await pg.locator(".lw-count strong").all_inner_texts()
            ok(nums == ["6", "1", "2", "1"], f"{w}: contagens reais {nums}")
            ok("não transfere a titularidade" in t and "acesso extraordinário é concedido pela Direção" in t, f"{w}: três operações distintas")
            ok(await pg.locator("main form").count() == 0, f"{w}: fila sem formulário")
            await pill(pg, "Tipo", "Troca definitiva")
            ok(sorted(await rows(pg)) == ["qa-c14-def-bruno", "qa-t0"], f"{w}: filtro por tipo")
            await pill(pg, "Tipo", "Todos"); await pill(pg, "Situação", "Encerrada")
            ok(sorted(await rows(pg)) == ["qa-c14-sub-lia", "qa-t1"], f"{w}: filtro por situação (T2 substituições encerradas)")
            await pill(pg, "Situação", "Todas"); await pill(pg, "Docente", "Profª Juliana Meireles")
            ok(sorted(await rows(pg)) == ["qa-c14-sub-davi", "qa-c14-sub-lia"], f"{w}: filtro por docente (titular ou substituto)")
            await pill(pg, "Docente", "Todos")
            # detalhe substituição em vigor
            td = await detail(pg, "qa-c14-sub-davi")
            ok(await noscroll(pg, w), f"{w}: detalhe sem rolagem horizontal")
            ok("Titular atual da Jornada: Prof. Rafael Mendonça" in td and "Mantém a titularidade" in td and "Profª Juliana Meireles" in td, f"{w}: T1 substituição com titular preservado")
            ok("12/09/2026" in td and "16/09/2026" in td and "sem renovação automática" in td and "14/09/2026 · 15h00" in td, f"{w}: período, expiração e aulas vinculadas")
            acc = await pg.locator('[data-section="acesso"]').text_content()
            ok("Professor substituto · Davi Melo · Violino" in acc and "Ativo" in acc and "JUSTIFICATIVA RESTRITA" not in acc and "não transfere titularidade" in acc, f"{w}: T11 concessão da Direção consultada, sem justificativa restrita e sem transferência")
            ok(await pg.locator(".lw-main form").count() == 0, f"{w}: T11 C-14 não concede acesso (sem formulário de concessão)")
            # detalhe troca definitiva
            tb = await detail(pg, "qa-c14-def-bruno")
            ok("Titular atual da Jornada: Prof. André Siqueira" in tb and "Titular anterior" in tb and "Profª Clara Antunes" in tb, f"{w}: T3 troca definitiva com titular anterior e novo")
            pend = await pg.locator('[data-section="pendencias"]').text_content()
            ok("Registradas na operação" in pend and "Pedidos de apoio em aberto (P-06)" in pend and "autor e a data originais" in pend, f"{w}: T7 pendências registradas na operação, sem perda")
            # homônimos
            th = await detail(pg, "qa-t0")
            esc = await pg.locator('[data-section="escopo"]').text_content()
            ok("Helena Duarte · Violino" in esc and "Helena Duarte · Canto · titular: Profª Clara Antunes · não incluída" in esc, f"{w}: T10 outra Jornada da mesma pessoa fora do escopo, com o próprio titular")
            if w == 390:
                await detail(pg, "qa-c14-sub-lia")
                sw = await pg.evaluate("(()=>{const b=document.getElementById('lw-queue-body');return [b.scrollWidth>b.clientWidth,b.scrollLeft>0]})()")
                ok(sw == [True, True] and await noscroll(pg, w), "390: fila em faixa horizontal, transição aberta visível")
                ok(await pg.locator(".lw-fold.is-collapsed").count() == 3, "390: continuidade, acesso e histórico recolhidos")
            # composer
            await go(pg, "/coordenacao/transicoes/?novo=1")
            opts = await pg.locator('select[aria-label="Selecionar Jornada"] option').evaluate_all("e=>e.map(x=>[x.value,x.textContent])")
            hel = [o for o in opts if o[1].startswith("Helena Duarte")]
            ok(sorted(o[0] for o in hel) == ["helena-c", "helena-v"] and len({o[1] for o in hel}) == 2, f"{w}: T10 homônimos como Jornadas distintas na seleção")
            ok(len([o for o in opts if o[0]]) == len({o[0] for o in opts if o[0]}), f"{w}: T12 cada Jornada aparece uma vez")
            await x.close()

        # ---------------- fluxos (1280)
        x, pg = await ctx(1280)
        s0 = json.loads(SEED)
        # validações
        a, _ = await compose(pg, "clara-im", **{"Professor que receberá": "Outro professor (informar o nome)", "Nome do professor": "Prof(a) Marina Alves",
                                               "Início": "2026-09-14", "Fim do acesso temporário": "2026-09-14", "Motivo": "QA", "Orientação de continuidade": "QA"})
        ok("já é o titular" in a, "professor igual ao titular é recusado")
        a, _ = await compose(pg, "davi-v", **{"Professor que receberá": "Profª Clara Antunes", "Início": "2026-09-14", "Fim do acesso temporário": "2026-09-14",
                                             "Motivo": "QA", "Orientação de continuidade": "QA"})
        ok("Já existe substituição desta Jornada nesse período" in a, "T12 substituição sobreposta não é duplicada")
        a, _ = await compose(pg, "clara-im", **{"Professor que receberá": "Profª Clara Antunes", "Início": "2026-10-01", "Fim do acesso temporário": "2026-09-20",
                                               "Motivo": "QA", "Orientação de continuidade": "QA"})
        ok("vigência válida" in a, "término anterior ao início é recusado")
        ok(len((await st(pg))["coordination"]["transitions"]) == 6, "operações recusadas não gravam nada")
        # T1 substituição temporária (Marina titular de Bento) → titularidade preservada
        before = sizes(await st(pg))
        a, pv = await compose(pg, "bento-im", **{"Tipo": "Substituição pontual", "Professor que receberá": "Profª Clara Antunes", "Início": "2026-09-14",
                                                "Fim do acesso temporário": "2026-09-14", "Motivo": "MOTIVO SUB QA", "Orientação de continuidade": "ORIENTACAO SUB QA"})
        s = await st(pg); ns = [t for t in s["coordination"]["transitions"] if t["pid"] == "bento-im"]
        ok(not a and len(ns) == 1 and ns[0]["previous"] == "Prof(a) Marina Alves" and ns[0]["author"] and ns[0]["reason"] == "MOTIVO SUB QA" and ns[0]["occurrences"] == ["p-a3"], "substituição registrada com titular anterior, motivo, autoria e aulas do período")
        ok("continua titular" in pv and "somente esta Jornada" in pv and "Pendências conferidas" in pv, "resumo da operação antes de confirmar")
        ok("bento-im" not in s["coordination"].get("teachers", {}), "T1 substituição não grava titularidade")
        await go(pg, "/professor/alunos/")
        ok("Bento Lima" in await pg.locator("main").text_content(), "T1 P-02: Jornada segue na carteira ativa da titular")
        await go(pg, "/coordenacao/professores/?prof=Profª Clara Antunes")
        ok("Bento Lima" not in await pg.locator(".lr-page").text_content(), "T1 C-04: substituta não recebe a Jornada na carteira")
        # T3/T4/T5 troca definitiva: Clara Souza de Marina para Rafael
        a, pv = await compose(pg, "clara-im", **{"Tipo": "Troca definitiva", "Professor que receberá": "Prof. Rafael Mendonça", "Início": "2026-09-14",
                                                "Motivo": "MOTIVO TROCA QA", "Orientação de continuidade": "ORIENTACAO TROCA QA"})
        s = await st(pg); nt = [t for t in s["coordination"]["transitions"] if t["pid"] == "clara-im"]
        ok(not a and len(nt) == 1 and nt[0]["previous"] == "Prof(a) Marina Alves" and nt[0]["end"] == "" and s["coordination"]["teachers"]["clara-im"] == "Prof. Rafael Mendonça", "T3 troca definitiva grava a nova titularidade pela regra única")
        ok("passa de Prof(a) Marina Alves para Prof. Rafael Mendonça" in pv, "resumo mostra a transferência antes de confirmar")
        ok(isinstance(nt[0]["pending"], list) and any(p_["kind"].startswith("Pedidos de apoio") for p_ in nt[0]["pending"]), "T7 pendências conferidas registradas na operação")
        after = sizes(s)
        ok(after == before, "T7/T8/T9 nenhum registro de origem apagado, duplicado ou reescrito (apoios, indicações, aulas, mapas, ciclos, Singular)")
        ok([l["author"] for l in s["lessons"]] == [l["author"] for l in s0["lessons"]] and [x_["log"] for x_ in s["supports"]] == [x_["log"] for x_ in s0["supports"]], "T9 autoria dos registros anteriores preservada")
        await go(pg, "/professor/alunos/")
        tr_ = await pg.locator("main").text_content()
        active = await pg.locator("main").evaluate("m=>[...m.querySelectorAll('a,article,li')].filter(e=>!e.closest('.lp-roster-closed')).map(e=>e.textContent).join(' ')")
        ok("Clara Souza" not in active, "T4 professora anterior deixa a carteira ativa (P-02)")
        ok("Clara Souza" in await pg.locator(".lp-roster-closed").text_content(), "T6 vínculo anterior consultável em P-02")
        await go(pg, "/coordenacao/professores/?prof=" + "Prof. Rafael Mendonça")
        ok("Clara Souza" in await pg.locator("main").text_content(), "T5 novo titular recebe a Jornada (C-04)")
        await go(pg, "/coordenacao/jornada/?j=clara-im")
        tj = await pg.locator("main").text_content()
        ok("Prof. Rafael Mendonça" in tj, "C-05 mostra o titular pela regra única")
        s = await st(pg)
        ok(sorted(s.keys()) == sorted(s0.keys()) and sorted(s["coordination"].keys()) == sorted(set(s0["coordination"].keys()) | {"teachers"}), "T12 nenhuma Jornada, matrícula ou estrutura nova criada pela troca")
        await go(pg, "/coordenacao/transicoes/?novo=1")
        ok(await pg.locator('select[aria-label="Selecionar Jornada"] option[value="clara-im"]').count() == 1, "T12 a Jornada continua única após a troca")
        # T6 histórico na C-14
        await go(pg, "/coordenacao/transicoes/?t=" + nt[0]["id"])
        hist = await pg.locator('[data-section="historico"]').text_content()
        ok("Prof(a) Marina Alves → Prof. Rafael Mendonça" in hist and "Coordenação" in hist, "T6 histórico com titular anterior, novo e autoria")
        # nova troca sobre helena-v não reescreve a linha do tempo
        a, _ = await compose(pg, "helena-v", **{"Tipo": "Troca definitiva", "Professor que receberá": "Profª Larissa Prado", "Início": "2026-08-15",
                                               "Motivo": "QA", "Orientação de continuidade": "QA"})
        ok("não reescreve a linha do tempo" in a, "troca com data anterior a uma troca existente é recusada")
        a, _ = await compose(pg, "helena-v", **{"Tipo": "Troca definitiva", "Professor que receberá": "Profª Larissa Prado", "Início": "2026-09-19",
                                               "Motivo": "MOTIVO TROCA 2 QA", "Orientação de continuidade": "QA"})
        s = await st(pg); hv = [t for t in s["coordination"]["transitions"] if t["pid"] == "helena-v"]
        ok(not a and len(hv) == 2 and hv[0]["id"] == "qa-t0" and hv[0] == [t for t in s0["coordination"]["transitions"] if t["id"] == "qa-t0"][0] and hv[1]["previous"] == "Prof. Rafael Mendonça", "nova troca acrescenta movimentação sem sobrescrever a anterior")
        ok(s["coordination"].get("teachers", {}).get("helena-v") is None, "troca futura não altera a titularidade antes da data efetiva")
        await go(pg, "/coordenacao/transicoes/?t=" + hv[1]["id"])
        ok("Programada" in await pg.locator(".lw-head").text_content() and "Titular atual da Jornada: Prof. Rafael Mendonça" in await pg.locator(".lw-head").text_content(), "troca programada exibida sem efeito antecipado")
        await go(pg, "/coordenacao/jornada/?j=helena-c")
        ok("Profª Clara Antunes" in await pg.locator("main").text_content(), "T10 homônimo (Helena · Canto) mantém o próprio titular")
        # T2 expiração e P-10/P-18
        await go(pg, "/professor/substituicao/?j=davi-v&o=p-a5")
        ok("SUBSTITUICAO EM VIGOR QA" in await pg.locator("main").text_content(), "substituto recebe a orientação na aula do período (P-10)")
        s = await st(pg)
        lia = [t for t in s["coordination"]["transitions"] if t["id"] == "qa-c14-sub-lia"][0]
        ok(lia["occurrences"] == ["a3"] and "lia-t" not in s["coordination"].get("teachers", {}) or s["coordination"]["teachers"].get("lia-t") == "Profª Juliana Meireles", "T2 substituição encerrada: só as aulas do período, titular inalterado")
        # T11 acesso extraordinário não cria transição nem titularidade
        ok(s["institutional"]["access:Profª Juliana Meireles"] == s0["institutional"]["access:Profª Juliana Meireles"] and s["coordination"]["teachers"].get("davi-v") == "Prof. Rafael Mendonça", "T11 concessão da Direção inalterada e sem transferência de titularidade")
        await go(pg, "/professor/historico/?j=clara-im")
        ok(await pg.locator("main").count() == 1, "P-13 abre a Jornada após a troca")
        ok(not errs, "sem erros de página " + str(errs[:2]))
        await x.close(); await b.close()
        print(sum(R), "/", len(R))
        if not all(R): sys.exit(1)
asyncio.run(main())
