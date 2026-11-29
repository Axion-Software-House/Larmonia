"""QA de navegador · Etapa 5 (C-08 Acompanhamento de Nivelamentos).
Usa a semente qa-state-c08.json (mk_c08_seed.py). Confere consulta, filtros,
estruturas pedagógicas (MISA, Base, Formação), duas dimensões, Não aplicável,
validação e devolução, autoria, histórico, P-08, C-06, P-11, homônimos e
1280/390 px. Requer o portal em http://localhost:4180/nova."""
import asyncio, json, re, sys, datetime, copy
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg)
SEED = open("qa-state-c08.json").read()
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(SEED)
INSTR = ["helena-v", "caio-g", "bruno-v", "ana-v", "davi-v"]
MISA = ["lia-t", "leo-t", "clara-im", "bento-im", "luiza-b"]
LEVEL_WORDS = ["Iniciante", "Intermediário", "Avançado"]
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def rows(pg): return await pg.locator(".ln-queue-row").evaluate_all("e=>e.map(x=>x.dataset.journey)")
async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    await f.locator(f".op-purpose input[value='{valor}']").check()
async def confirm(pg):
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
async def pill(pg, label, value):
    await pg.locator(f'label.lq-pill select[aria-label="{label}"]').select_option(value); await pg.wait_for_timeout(250)
def sel(form, label): return form.locator(f'label.field:has(> span:text-is("{label}")) select')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        async def ctx(w):
            x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script(INIT); pg = await x.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return x, pg
        seen = {}
        for w in (1280, 390):
            x, pg = await ctx(w)
            # ---------- consulta e filtros ----------
            await go(pg, "/coordenacao/nivelamento/")
            ok(await pg.locator("h1#page-title").inner_text() == "Acompanhamento de Nivelamentos", f"{w}: título da C-08")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: sem rolagem horizontal (fila)")
            ok(await pg.locator("main form").count() == 0, f"{w}: sem Jornada aberta não há formulários (fila)")
            r = await rows(pg); seen[w] = r
            ok(sorted(r) == sorted(INSTR), f"{w}: fila instrumental = Base e Formação, sem IM {r}")
            ok(len(set(r)) == len(r) and "helena-c" not in r and (await pg.locator(".ln-queue-row h2", has_text="Helena Duarte").count()) == 1, f"{w}: homônimo de outra carteira fora e Jornadas não agrupadas pelo nome")
            await pill(pg, "Ciclo", "Nivelamento · 2º semestre 2026")
            ok(sorted(await rows(pg)) == sorted(INSTR), f"{w}: filtro por ciclo = público do ciclo")
            await pill(pg, "Modalidade", "Guitarra")
            ok(await rows(pg) == ["caio-g"], f"{w}: filtro por modalidade")
            await pill(pg, "Modalidade", "Todas"); await pill(pg, "Núcleo", "Base Musical")
            ok(await rows(pg) == ["davi-v"], f"{w}: filtro por núcleo (Base Musical)")
            await pill(pg, "Núcleo", "Todos"); await pill(pg, "Situação", "Com exceção (Não aplicável)")
            ok(sorted(await rows(pg)) == ["bruno-v", "caio-g", "helena-v"], f"{w}: localizar exceções")
            await pill(pg, "Situação", "Validado")
            ok(await rows(pg) == ["caio-g"], f"{w}: filtro por situação (Validado)")
            await pill(pg, "Situação", "Devolvido para revisão")
            ok(await rows(pg) == ["davi-v"], f"{w}: filtro por situação (Devolvido)")
            await pill(pg, "Situação", "Todas")
            await pg.locator(".ln-filters input[type=search]").fill("rafael"); await pg.wait_for_timeout(250)
            ok(sorted(await rows(pg)) == ["davi-v", "helena-v"], f"{w}: busca por professor")
            await pg.locator(".ln-filters input[type=search]").fill("davi"); await pg.wait_for_timeout(250)
            ok(await rows(pg) == ["davi-v"], f"{w}: busca por aluno")
            await pg.locator(".ln-filters input[type=search]").fill("")
            hero = await pg.locator(".ln-counts").inner_text()
            ok("2 aguardando validação" in hero.lower() and "1 devolvido" in hero.lower() and "1 validado" in hero.lower(), f"{w}: contagens reais da situação {hero!r}")
            # ---------- MISA ----------
            await pg.get_by_role("button", name=re.compile("Evolução da Criança")).click(); await pg.wait_for_timeout(300)
            r = await rows(pg)
            ok(sorted(r) == sorted(MISA), f"{w}: visão MISA lista só IM1, IM2 e IM3 {r}")
            qt = await pg.locator(".lk-queue").inner_text()
            ok(not any(k in qt for k in LEVEL_WORDS) and "Nível" not in qt and "Versão" not in qt, f"{w}: MISA sem níveis instrumentais na fila")
            ok(await pg.locator('label.lq-pill select[aria-label="Ciclo"]').count() == 0, f"{w}: MISA fora dos ciclos de nivelamento")
            await go(pg, "/coordenacao/nivelamento/?j=lia-t")
            t = await pg.locator("main").inner_text()
            ok("Evolução da criança · MISA" in t and "Acompanhou a pulsação com passos e palmas" in t, f"{w}: MISA mostra a observação da P-16")
            ok(not re.search(r"Nível \d|Iniciante|Intermediário|Avançado", t) and await pg.locator(".ln-dim").count() == 0, f"{w}: MISA sem níveis nem dimensões instrumentais")
            ok(await pg.locator("form[id^='leveling-review'], .ln-exception").count() == 0 and "não tem níveis nem validação" in t, f"{w}: MISA sem validação de nível")
            ok(await pg.get_by_role("button", name=re.compile("Evolução da Criança")).get_attribute("aria-pressed") == "true", f"{w}: Jornada IM abre a visão MISA")
            # ---------- Formação: Helena ----------
            await go(pg, "/coordenacao/nivelamento/?j=helena-v&c=cic-niv-2026-2")
            ok(await pg.evaluate("document.documentElement.scrollWidth") == w, f"{w}: sem rolagem horizontal (detalhe)")
            dims = await pg.locator(".ln-dim").evaluate_all("e=>e.map(x=>x.dataset.dimension)")
            ok(dims == ["Conteúdo Musical", "Conteúdo Técnico"], f"{w}: exatamente duas dimensões {dims}")
            keys = {d: await pg.locator(f".ln-dim[data-dimension='{d}'] .ln-criteria li").evaluate_all("e=>e.map(x=>x.dataset.key)") for d in dims}
            ok(all(k.split("-")[1] == "1" for k in keys["Conteúdo Musical"]) and all(k.split("-")[1] == "2" for k in keys["Conteúdo Técnico"]), f"{w}: critérios de cada dimensão vêm só da sua coluna")
            s = await st(pg); m = s["maps"]["helena-v"]
            ok(all(m["contents"][k]["state"] in ("Em desenvolvimento", "Alcançado", "Consolidado") for d in dims for k in keys[d]), f"{w}: leituras exibidas = registro da P-08")
            head = await pg.locator(".ln-head").inner_text()
            ok("Formação Musical" in head and "Prof. Rafael Mendonça" in head and "Versão 2" in head and "12/09/2026" in head and "Nivelamento · 2º semestre 2026" in head, f"{w}: identificação, autoria, versão, data e ciclo")
            ok("Aguardando validação" in head, f"{w}: situação Aguardando validação (enviada, não validada)")
            t = await pg.locator("main").inner_text()
            ok(not re.search(r"Iniciante|Intermediário|Avançado|nível global|nota|ranking|produtividade", t, re.I), f"{w}: sem nível global, nota ou ranking")
            lv = set(re.findall(r"Nível (\d)", await pg.locator(".lk-doc").inner_text()))
            ok(lv <= {"1", "2", "3", "4", "5"}, f"{w}: só os cinco níveis da matriz {sorted(lv)}")
            ok("Foco pedagógico" not in await pg.locator(".ln-dim").first.inner_text(), f"{w}: Foco pedagógico não vira dimensão")
            ok("Detalhar a evidência das trocas de corda" in await pg.locator(".ln-dim[data-dimension='Conteúdo Técnico']").inner_text() and "Orientação da versão anterior" in t, f"{w}: devolução anterior indicada na dimensão")
            ok("REGISTRO DA JORNADA DE CANTO" not in t, f"{w}: homônimo não mistura registros")
            ex = pg.locator(".ln-exception[data-exception='1-2-4']")
            et = await ex.inner_text()
            ok("Não aplicável".upper() in et.upper() and "não é nível" in et and "repertório trabalhado" in et and "Temporária" in et and "15/11/2026" in et and "Aguardando validação" in et, f"{w}: Não aplicável com justificativa, duração, vigência e situação")
            ok("não aciona o Núcleo Singular automaticamente" in et, f"{w}: aviso institucional sobre o Singular")
            summ = await pg.locator(".ln-summary[data-summary='Conteúdo Técnico']").inner_text()
            ok("Não aplicável 1" in summ.replace("\n", " "), f"{w}: Não aplicável contado à parte, não como leitura")
            # P-08: mesma leitura
            c08 = {d: (await pg.locator(f".ln-summary[data-summary='{d}']").inner_text()).replace("\n", " ") for d in dims}
            await go(pg, "/professor/nivelamento/?j=helena-v")
            p8 = (await pg.locator("main").inner_text()).replace("\n", " ")
            seg = lambda a, z: p8.split(a)[1].split(z)[0] if a in p8 else ""
            mus = seg("1. CONTEÚDO MUSICAL", "2. CONTEÚDO TÉCNICO"); tec = seg("2. CONTEÚDO TÉCNICO", "REGISTRO DA LEITURA")
            nums = lambda txt: dict(re.findall(r"(Em desenvolvimento|Alcançado|Consolidado|Não aplicável) (\d+)", txt))
            ok(nums(mus) == nums(c08["Conteúdo Musical"]) and nums(tec) == nums(c08["Conteúdo Técnico"]) and nums(mus), f"{w}: P-08 e C-08 mostram a mesma leitura {nums(mus)} {nums(tec)}")
            # Base Musical
            await go(pg, "/coordenacao/nivelamento/?j=davi-v&c=cic-niv-2026-2")
            t = await pg.locator(".ln-head").inner_text()
            ok("Base Musical" in t and "aplicada na Base Musical" in t and "percurso lúdico" in t, f"{w}: Base Musical com a matriz do domínio e percurso próprio")
            ok("Devolvido para revisão" in t and "Conteúdo Musical" in await pg.locator(".ln-validation").inner_text(), f"{w}: devolução indica a dimensão")
            await x.close()
        ok(sorted(seen[1280]) == sorted(seen[390]), "desktop e mobile com os mesmos resultados")

        # ================= fluxos (1280) =================
        x, pg = await ctx(1280)
        await go(pg, "/coordenacao/nivelamento/?j=helena-v&c=cic-niv-2026-2")
        before = await st(pg)
        tasks_before = sum(len(c["tasks"]) for c in before["coordination"]["cycles"])
        # validar leitura bloqueado pela exceção pendente
        f = pg.locator(".ln-validation form")
        await sel(f, "Decisão").select_option("Validar leitura")
        await f.get_by_label("Orientação ao professor").fill("Leitura conferida")
        await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
        if await pg.locator("dialog[open]").count(): await confirm(pg)
        s = await st(pg)
        task = [t for c in s["coordination"]["cycles"] for t in c["tasks"] if t["pid"] == "helena-v" and c["id"] == "cic-niv-2026-2"][0]
        ok(task["review"]["version"] == 1 and "Valide as exceções" in await pg.locator("main").inner_text(), "Validar leitura exige validar antes as exceções (regra existente)")
        if await pg.locator("dialog[open]").count(): await pg.keyboard.press("Escape")
        # exceção: justificativa obrigatória
        ex = pg.locator(".ln-exception[data-exception='1-2-4']")
        await ex.locator("summary", has_text="Registrar validação").click()
        ef = ex.locator("form")
        await sel(ef, "Validação da exceção").select_option("Validado")
        await ef.get_by_role("button").last.click(); await pg.wait_for_timeout(300)
        if await pg.locator("dialog[open]").count(): await confirm(pg)
        s = await st(pg)
        ok("validation" not in s["maps"]["helena-v"]["contents"]["1-2-4"], "Validação de exceção sem justificativa da decisão é recusada")
        if await pg.locator("dialog[open]").count(): await pg.keyboard.press("Escape")
        ex = pg.locator(".ln-exception[data-exception='1-2-4']")
        if not await ex.locator("form").is_visible(): await ex.locator("summary", has_text="Registrar validação").click()
        ef = ex.locator("form")
        await sel(ef, "Validação da exceção").select_option("Validado")
        await ef.get_by_label("Justificativa da decisão").fill("Justificativa coerente com o momento da Jornada")
        await ef.get_by_role("button").last.click(); await pg.wait_for_timeout(300); await confirm(pg)
        s = await st(pg); c = s["maps"]["helena-v"]["contents"]["1-2-4"]
        ok(c["validation"]["state"] == "Validado" and c["validation"]["author"] == "Coordenação" and c["validation"]["at"] and len(c["validationHistory"]) == 1, "Exceção validada com autoria, data e histórico")
        ok(c["duration"] == "Temporária" and c["review"] == "2026-11-15", "Validação não altera duração nem vigência")
        ok(s["professor"]["singular"] == before["professor"]["singular"] and len(s["supports"]) == len(before["supports"]), "Não aplicável validado não aciona o Singular nem cria encaminhamento")
        await pg.wait_for_timeout(200)
        ok("Validado" in await pg.locator(".ln-exception[data-exception='1-2-4']").inner_text(), "C-08 mostra a exceção validada")
        # validar leitura
        f = pg.locator(".ln-validation form")
        await sel(f, "Decisão").select_option("Validar leitura")
        await f.get_by_label("Orientação ao professor").fill("Leitura fundamentada nas duas dimensões")
        await f.get_by_role("button", name="Conferir decisão").click(); await confirm(pg)
        s = await st(pg)
        task = [t for c in s["coordination"]["cycles"] for t in c["tasks"] if t["pid"] == "helena-v" and c["id"] == "cic-niv-2026-2"][0]
        ok(task["review"]["state"] == "Concluído" and task["review"]["version"] == 2 and task["review"]["author"] == "Coordenação" and len(task["history"]) == 2, "Validar leitura grava decisão, versão, autoria e histórico")
        mb, ma = before["maps"]["helena-v"], s["maps"]["helena-v"]
        strip = lambda mm: {k: {kk: vv for kk, vv in v.items() if kk not in ("validation", "validationHistory")} for k, v in mm["contents"].items()}
        ok(strip(mb) == strip(ma) and mb["notes"] == ma["notes"] and mb["version"] == ma["version"] and mb["author"] == ma["author"] and mb["date"] == ma["date"] and mb["previous"] == ma["previous"], "Validação preserva o registro original do professor")
        t = await pg.locator("main").inner_text()
        ok("Validado" in await pg.locator(".ln-head").inner_text() and "validada em" in await pg.locator(".ln-validation").inner_text() and await pg.locator(".ln-validation form").count() == 0, "Após validar: situação Validado, sem nova decisão sobre a mesma versão")
        hv = await pg.locator(".lk-versions").inner_text()
        ok("Leitura validada" in hv and "Devolvida para revisão" in hv and "Ana Lima" in hv, "Histórico de versões com decisões e autoria")
        await go(pg, "/professor/nivelamento/?j=helena-v")
        await pg.get_by_role("button", name=re.compile("Conteúdo Técnico")).first.click(); await pg.wait_for_timeout(200)
        await pg.get_by_role("button", name=re.compile(r"N[íÍ]vel 2", re.I)).first.click(); await pg.wait_for_timeout(250)
        exs = await pg.locator(".lp-map-exception-status").all_inner_texts()
        ok(any(x.startswith("Validado") for x in exs), f"P-08 reflete a exceção validada {exs}")
        # devolução (Bruno): exceção com revisão vencida
        await go(pg, "/coordenacao/nivelamento/?j=bruno-v&c=cic-niv-2026-2")
        # AUD-05 (Correção 3): revisão em 01/10/2026 ainda não venceu na data de referência do Portal (14/09/2026).
        ok(await pg.locator(".ln-exception[data-exception='0-2-5']").get_attribute("data-status") == "Validado", "AUD-05 revisão em 01/10 não vencida em 14/09 (data de referência do Portal)")
        # Revisão passada (10/09/2026), validada de novo nesta sessão de teste: aparece como Revisão vencida.
        s = await st(pg); c = s["maps"]["bruno-v"]["contents"]["0-2-5"]; c["review"] = "2026-09-10"
        c["validation"]["signature"] = json.dumps([c["state"], c.get("reason") or "", c.get("duration") or "Temporária", c["review"]], ensure_ascii=False, separators=(",", ":"))
        await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(s))
        await go(pg, "/coordenacao/nivelamento/?j=bruno-v&c=cic-niv-2026-2")
        ok("Revisão vencida" in await pg.locator(".ln-exception[data-exception='0-2-5']").inner_text(), "Não aplicável temporário com revisão passada aparece como Revisão vencida (não vira permanente)")
        s = await st(pg); ok(s["maps"]["bruno-v"]["contents"]["0-2-5"]["duration"] == "Temporária", "Vigência não alterada sem ação autorizada")
        f = pg.locator(".ln-validation form")
        await sel(f, "Decisão").select_option("Devolver para revisão")
        await sel(f, "Dimensão a revisar (na devolução)").select_option("Exceção Não aplicável")
        await f.get_by_label("Orientação ao professor").fill("Rever a vigência da exceção do nível 1")
        await f.get_by_role("button", name="Conferir decisão").click(); await confirm(pg)
        s = await st(pg)
        t2 = [t for c in s["coordination"]["cycles"] for t in c["tasks"] if t["pid"] == "bruno-v" and c["id"] == "cic-niv-2026-2"][0]
        ok(t2["review"]["state"] == "Devolvido para ajuste" and t2["review"]["dimension"] == "Exceção Não aplicável" and t2["review"]["author"] == "Coordenação", "Devolução grava a dimensão ou exceção, autoria e data")
        ok("Devolvido para revisão" in await pg.locator(".ln-head").inner_text(), "C-08 mostra Devolvido para revisão")
        await go(pg, "/professor/pendencias/")
        await pg.get_by_placeholder("Buscar aluno ou pendência").fill("Bruno"); await pg.wait_for_timeout(400)
        # AUD-01 (Correção 2): na semente, Bruno é da Profª Clara Antunes; a devolução vai à titular.
        ok("Exceção Não aplicável: Rever a vigência" not in await pg.locator("main").inner_text(), "AUD-01 P-11 de outra professora não recebe a devolução da Jornada de Bruno")
        s = await st(pg); s["coordination"]["teachers"]["bruno-v"] = "Prof(a) Marina Alves"
        await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(s))
        await go(pg, "/professor/pendencias/")
        await pg.get_by_placeholder("Buscar aluno ou pendência").fill("Bruno"); await pg.wait_for_timeout(400)
        ok("Exceção Não aplicável: Rever a vigência" in await pg.locator("main").inner_text(), "P-11 do professor titular recebe a devolução com a dimensão")
        s = await st(pg); s["coordination"]["teachers"]["bruno-v"] = "Profª Clara Antunes"
        await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(s))
        # C-06: contexto e sem tarefas novas
        await go(pg, "/coordenacao/ciclos/?c=cic-niv-2026-2")
        board = dict(await pg.locator(".lk-board > div").evaluate_all("e=>e.map(x=>[x.dataset.bucket, Number(x.querySelector('dd').textContent)])"))
        ok(board == {"waiting": 1, "review": 0, "returned": 2, "done": 2}, f"C-06 reflete as decisões da C-08 {board}")
        lk = pg.locator("li[data-task='cic-niv-2026-2-helena-v'] a", has_text="Abrir no acompanhamento")
        ok(await lk.count() == 1, "C-06 leva à C-08 com a Jornada e o ciclo")
        await lk.click(); await pg.wait_for_url("**/nivelamento/**")
        ok("j=helena-v" in pg.url and "c=cic-niv-2026-2" in pg.url, "Navegação C-06 → C-08 preserva Jornada e ciclo")
        s = await st(pg)
        ok(sum(len(c["tasks"]) for c in s["coordination"]["cycles"]) == tasks_before and len(s["coordination"]["cycles"]) == len(before["coordination"]["cycles"]), "Abrir e consultar a C-08 não cria ciclos nem tarefas")
        ok("Voltar ao ciclo" in await pg.locator("main").inner_text(), "C-08 oferece o retorno ao ciclo")
        # Orientar continuidade (formulário existente)
        await pg.locator(".ln-orient summary").click()
        of = pg.locator(".ln-orient form")
        await of.get_by_label("Orientação sobre esta leitura").fill("Manter o foco em trocas de corda")
        await of.get_by_label("Próxima revisão").fill("2026-12-01")
        await finalidade(of, "reply")
        await of.get_by_role("button").last.click(); await pg.wait_for_timeout(300); await confirm(pg)
        s = await st(pg)
        sup = [r for r in s["supports"] if r["person"] == "helena-v" and r["kind"] == "Leitura pedagógica"]
        ok(len(sup) == 1 and sup[0]["log"][-1]["text"] == "Manter o foco em trocas de corda", "Orientar continuidade usa o registro existente")
        # Direção (competência existente) e registros de teste
        await go(pg, "/coordenacao/nivelamento/?j=caio-g&acting=direcao")
        ok(await pg.locator(".ln-head").count() == 1, "Direção consulta a C-08 pela rota existente")
        await go(pg, "/coordenacao/nivelamento/")
        ok(not any(r.startswith("demo-") for r in await rows(pg)), "Registros de teste fora da fila")
        await go(pg, "/coordenacao/nivelamento/?registros=teste")
        ok(any(r.startswith("demo-") for r in await rows(pg)), "Registros de teste só com ?registros=teste")
        await x.close()
        ok(not errs, "sem erros de página %s" % errs[:2])
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
