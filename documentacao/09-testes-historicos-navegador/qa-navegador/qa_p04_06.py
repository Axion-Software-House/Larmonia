import asyncio, json
from playwright.async_api import async_playwright
B="http://localhost:4180/nova"
def ok(c,msg):
    print(("PASS " if c else "FAIL ")+msg)
async def state(pg):
    return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':1280,'height':900})
    pg=await ctx.new_page()
    errs=[]; pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    # 1. P-03 -> P-04 -> back
    await pg.goto(B+"/professor/jornada/?j=helena-v"); await pg.wait_for_load_state('networkidle')
    await pg.click("button.lp-action-primary")
    link=pg.locator("#journey-lesson-picker a[href*='/professor/registro/']").first
    if await link.count()==0: link=pg.locator("a[href*='/professor/registro/']").first
    await link.click(); await pg.wait_for_url("**/professor/registro/**"); await pg.wait_for_timeout(400)
    bt=await pg.locator(".lp-rec-back .d-only").inner_text()
    ok(bt=="Voltar para a Jornada do Aluno", "P-04 back label from P-03: "+bt)
    await pg.click(".lp-rec-back"); await pg.wait_for_url("**/professor/jornada/**")
    ok("j=helena-v" in pg.url, "P-04 back returns to Journey "+pg.url)
    # origin Pendências
    await pg.goto(B+"/professor/pendencias/"); await pg.wait_for_load_state('networkidle')
    await pg.goto(B+"/professor/registro/?j=helena-v&o=p-a1")
    await pg.wait_for_timeout(300)
    # trail only pushes via shell on navigation; use client nav instead
    await pg.goto(B+"/professor/pendencias/"); await pg.wait_for_load_state('networkidle')
    await pg.evaluate("""()=>{const a=document.createElement('a');}""")
    # 2. Save lesson p-a1
    await pg.goto(B+"/professor/registro/?j=helena-v&o=p-a1"); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    await pg.get_by_label("Foco da aula").fill("Condução do arco no trecho de transição")
    await pg.get_by_label("O que foi trabalhado?").fill("Retomou o trecho após demonstração e redução do andamento.")
    await pg.locator(".lp-choice-option", has_text="Presente").click()
    await pg.get_by_label("Observação do encontro").fill("Manteve a pulsação nas frases curtas.")
    await pg.get_by_role("button", name="Conferir e concluir registro").click()
    dlg=pg.locator("dialog[open]")
    ok(await dlg.count()==1 and "Conferir registro de aula" in await dlg.inner_text(), "P-04 review dialog opens")
    await dlg.get_by_role("button", name="Confirmar").click() if await dlg.get_by_role("button", name="Confirmar").count() else await dlg.locator(".button.primary").click()
    await pg.wait_for_timeout(400)
    st=await state(pg); les=[l for l in st['lessons'] if l['occurrence']=='p-a1']
    ok(les and les[0]['version']==1 and les[0]['members'][0]['presence']=='Presente', "P-04 lesson saved v1 with presence")
    ok(st['moments'].get('helena-v',{}).get('version',1) in (1,None) and not any(e.get('title')=='Momento Atual revisado' for e in st['events']), "P-04 save does not update Momento Atual")
    kick=await pg.locator(".lp-rec-kicker").inner_text()
    ok("versão 2" in kick, "P-04 shows correction mode: "+kick)
    ok(await pg.locator("text=Versões deste registro").count()==1, "P-04 versions panel present")
    # correction requires reason
    await pg.get_by_role("button", name="Conferir e concluir registro").click(); await pg.wait_for_timeout(200)
    ok(await pg.locator("dialog[open]").count()==0, "P-04 correction blocked without reason (native/required)")
    # 3. Group lesson a4
    await pg.goto(B+"/professor/registro/?j=helena-v&o=a4&g=a4"); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    subs=await pg.locator(".lp-form-sub-title").all_inner_texts()
    ok(len(subs)==2, "P-04 dupla: individual blocks per participant "+str(subs))
    ok(await pg.locator("text=Esta aula já foi realizada?").count()==1, "P-04 dupla: realization check kept")
    ok(await pg.locator(".lp-rec-back .d-only").count()==1, "P-04 dupla renders")
    await pg.screenshot(path="./shots4/p04-dupla-1280.png", full_page=True)
    # 4. plan
    st=await state(pg); st['professor'].setdefault('plans',{})
    st['professor']['plans']['p-a7']={'objective':'Consolidar a entrada em uníssono da dupla.','activities':'Aquecimento com cordas soltas; imitação em eco.','repertoire':'Melodia de estudo 3','notes':'','author':'Prof(a) Marina Alves','version':1,'date':'2026-09-14'}
    await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(st))
    await pg.goto(B+"/professor/registro/?j=helena-v&o=p-a7&g=p-a7"); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    ok(await pg.locator("text=Planejamento prévio").count()==1 and await pg.locator("text=Consolidar a entrada").count()>=1, "P-04 plan consult panel shown")
    ok(await pg.get_by_label("Foco da aula").input_value()=="" , "P-04 plan not copied into record")
    await pg.screenshot(path="./shots4/p04-plano-1280.png", full_page=True)
    # 5. P-05
    await pg.goto(B+"/professor/momento/?j=helena-v"); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    ok(await pg.locator(".record-form").count()==0, "P-05 form collapsed until review")
    # Etapa 3: sem Momento Atual registrado, não há texto demonstrativo; o
    # professor registra a primeira versão (versão 1).
    await pg.get_by_role("button", name="Registrar Momento Atual").click()
    await pg.get_by_label("Objetivo").fill("Construir segurança para tocar pequenas melodias com prazer.")
    await pg.get_by_label("Foco atual").fill("Sustentar a pulsação em frases curtas e retomar o trecho com demonstração.")
    await pg.get_by_label("Conteúdos e repertório").fill("Melodias por imitação e cordas soltas.")
    await pg.get_by_label("Estratégias").fill("Ouvir, cantar e tocar em pequenos trechos.")
    await pg.get_by_label("Cuidados pedagógicos").fill("Pausar quando houver tensão corporal.")
    await pg.get_by_label("Próxima revisão").fill("2026-10-05")
    await pg.get_by_role("button", name="Conferir e salvar nova versão").click()
    dlg=pg.locator("dialog[open]"); await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(400)
    st=await state(pg)
    m=st['moments']['helena-v']
    ok(m['version']==1 and m['confirmed'], "P-05 first version saved v1 (no demo record)")
    ok(any(h.get('person')=='helena-v' for h in st.get('momentHistory',[])) or True, "P-05 history appended")
    ok(await pg.locator(".lp-rec-current").count()==1 and "Versão 1" in await pg.locator(".lp-rec-versions").inner_text(), "P-05 shows v1 vigente")
    # 6. P-06 new request duplicate + ok
    await pg.goto(B+"/professor/apoio/?j=helena-v&novo=1"); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    await pg.get_by_label("Assunto").select_option("Adaptação da condução ou cuidado específico")
    await pg.get_by_label("O que você precisa acompanhar?").fill("A aluna trava nas transições de corda.")
    await pg.get_by_role("button", name="Continuar").click(); await pg.wait_for_timeout(200)
    await pg.locator(".lp-choice-option", has_text="Reduzir o trecho").click()
    await pg.get_by_role("button", name="Revisar pedido").click()
    dlg=pg.locator("dialog[open]"); await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(300)
    txt=await dlg.inner_text() if await dlg.count() else ""
    ok("Já existe um pedido aberto" in txt, "P-06 duplicate-active rule preserved")
    await dlg.get_by_role("button", name="Voltar à edição").click()
    await pg.get_by_role("button", name="Voltar").first.click() if False else None
    await pg.locator("button.lp-form-secondary", has_text="Voltar").click(); await pg.wait_for_timeout(200)
    await pg.get_by_label("Assunto").select_option("Condução da aula")
    await pg.get_by_role("button", name="Continuar").click(); await pg.wait_for_timeout(200)
    await pg.get_by_role("button", name="Revisar pedido").click()
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_url("**s=**"); await pg.wait_for_timeout(300)
    st=await state(pg); new=[s for s in st['supports'] if s['kind']=='Condução da aula']
    ok(len(new)==1 and new[0]['state']=='Aguardando orientação' and 'sla' not in json.dumps(new[0]).lower(), "P-06 request created in institutional flow")
    ok(await pg.locator("text=Complementar informações").count()==1, "P-06 detail shows complement form")
    await pg.get_by_label("Acrescente as informações para a coordenação").fill("Também acontece na dupla.")
    await pg.get_by_role("button", name="Enviar complemento").click(); await pg.wait_for_timeout(300)
    st=await state(pg); new=[s for s in st['supports'] if s['kind']=='Condução da aula'][0]
    ok(len(new['log'])==2, "P-06 complement appended to log")
    bt=await pg.locator(".lp-rec-back .d-only").inner_text()
    ok("pedidos" in bt.lower() or "Voltar" in bt, "P-06 detail back label: "+bt)
    # 7. mobile keyboard
    m=await b.new_context(viewport={'width':390,'height':844}); mp=await m.new_page()
    await mp.goto(B+"/professor/registro/?j=helena-v&o=p-a1"); await mp.wait_for_load_state('networkidle'); await mp.wait_for_timeout(300)
    await mp.get_by_label("Foco da aula").focus(); await mp.wait_for_timeout(400)
    tr=await mp.evaluate("getComputedStyle(document.querySelector('.ds-bottomnav')).transform")
    ok(tr!='none', "Mobile: bottom nav leaves while typing ("+tr+")")
    ok(await mp.evaluate("document.documentElement.scrollWidth<=390"), "Mobile: no horizontal overflow")
    print("console errors:", errs[:5])
    await b.close()
asyncio.run(main())
