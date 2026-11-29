import asyncio, json, re
from playwright.async_api import async_playwright
B="http://localhost:4180/nova"
R=[]
def ok(c,msg): R.append(bool(c)); print(("PASS " if c else "FAIL ")+msg)
async def state(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def setstate(pg,st): await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(st))
async def ctxwith(b, seed, w=1280):
    ctx=await b.new_context(viewport={'width':w,'height':900 if w>850 else 844})
    await ctx.add_init_script("if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}" % json.dumps(json.dumps(seed)))
    return ctx
async def go(pg,path):
    await pg.goto(B+path); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(350)
async def main_text(pg): return await pg.locator("main").inner_text()
BANNED=["Notas Pedagógicas","anotação interna","Salvar anotação","nota privada","Nível geral","score","ranking","%"]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    # ================= P-16
    seed=json.load(open('./qa-state-p16.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/professor/jornada/?j=lia-t")
    await pg.locator("#main a[href*='/professor/evolucao/?j=lia-t']").first.evaluate("a=>a.click()"); await pg.wait_for_url("**/evolucao/**"); await pg.wait_for_timeout(400)
    t=await main_text(pg)
    ok("IM2 · Exploração e intenção" in t and await pg.locator("main select").count()==0,"P-16 stage IM2 comes from the enrollment (no stage selector)")
    ok(await pg.locator(".lp-evo-refbox .lp-evo-ref").count()==6,"P-16 six official references of the stage")
    ok(await pg.locator(".lp-evo-dimcard").count()==4,"P-16 four MISA dimension cards")
    order=await pg.evaluate("(()=>{const d=document.querySelector('.lp-evo-dims-sec'),r=document.querySelector('.lp-evo-refbox');return !!(d.compareDocumentPosition(r)&Node.DOCUMENT_POSITION_FOLLOWING)})()")
    ok(order,"P-16 hierarchy: MISA dimensions before stage references")
    ok(not await pg.locator(".lp-evo-refbox").evaluate("d=>d.open") and "2 observadas · 4 ainda sem registro" in await pg.locator(".lp-evo-refbox > summary").inner_text(),"P-16 references secondary (collapsed with observed/without counts)")
    mov=pg.locator(".lp-evo-dimcard[data-dim='Movimento']")
    mt_=await mov.inner_text()
    ok("14/09/2026" in mt_ and "Manteve a pulsação com os pés" in mt_,"P-16 dimension shows its most recent real observation")
    aco=pg.locator(".lp-evo-dimcard[data-dim='Acolhimento']")
    await aco.locator("summary").click()
    at_=await aco.inner_text()
    ok("Ainda sem observação marcada nesta dimensão." in at_ and "pend" not in at_.lower(),"P-16 dimension without record: neutral state, no pending")
    await mov.locator(".lp-evo-seeall").click(); await pg.wait_for_timeout(200)
    ok(await pg.locator(".lp-evo-filters button[aria-pressed=true]").inner_text()=="Movimento (1)" and await pg.locator(".lp-evo-list > li").count()==1,"P-16 'Ver observações' filters history by dimension")
    await pg.locator(".lp-evo-filters button", has_text="Todas").click(); await pg.wait_for_timeout(150)
    ok(await pg.locator(".lp-evo-list > li", has_text="Acompanhou a canção de roda").locator(".lp-evo-nodim").count()==1,"P-16 legacy record: 'Dimensão não registrada' (no inference)")
    mt=await pg.locator(".lp-evo-dims-sec").inner_text(); ok(all(d in mt for d in ["Movimento","Interação","Som","Acolhimento"]),"P-16 four MISA dimensions")
    ok(all(x not in t for x in BANNED) and "Nível" not in t and "promov" not in t.lower(),"P-16 no level/score/percent/promotion/Notas")
    ok(await pg.locator(".lp-evo-list > li").count()==3,"P-16 chronological history (3)")
    old=pg.locator(".lp-evo-list > li", has_text="Acompanhou a canção de roda")
    ok(await old.locator(".lp-evo-dim").count()==0,"P-16 legacy record kept without dimension (not migrated)")
    await old.locator(".lp-evo-more > summary").first.click()
    ok("Não registrado" in await old.inner_text(),"P-16 legacy record valid without Próximo convite")
    await pg.locator(".lp-evo-filters button", has_text="Movimento").click(); await pg.wait_for_timeout(150)
    ok(await pg.locator(".lp-evo-list > li").count()==1,"P-16 filter by dimension (new records only)")
    await pg.locator(".lp-evo-filters button", has_text="Acolhimento").click(); await pg.wait_for_timeout(150)
    ok(await pg.locator(".lp-evo-list > li").count()==0,"P-16 empty dimension filter")
    await pg.locator(".lp-evo-filters button", has_text="Todas").click()
    tri=await mov.locator(".lp-evo-triad").inner_text()
    ok("Resposta observada" in tri.title() or "RESPOSTA OBSERVADA" in tri.upper() and "MEDIAÇÃO" in tri.upper() and "PRÓXIMO CONVITE" in tri.upper(),"P-16 triad: resposta, mediação, próximo convite")
    # new observation
    await pg.locator("a", has_text="Nova observação").click(); await pg.wait_for_timeout(150)
    await pg.locator(".lp-evo-pick button", has_text="Consegue repetir padrões simples.").click(); await pg.wait_for_timeout(200)
    await pg.get_by_role("button", name="Conferir observação").click(); await pg.wait_for_timeout(150)
    ok(await pg.locator("dialog[open]").count()==0,"P-16 response required")
    await pg.locator(".lp-evo-new .lp-choice-option", has_text="Som").click()
    await pg.locator(".lp-evo-new .lp-choice-option", has_text="Acolhimento").click()
    await pg.get_by_label("Resposta observada · como se manifestou?").fill("Repetiu o padrão de três batidas no tambor após o modelo.")
    await pg.get_by_label("Mediação ou apoio oferecido · opcional").fill("Modelo cantado e pausa curta.")
    await pg.get_by_label("Próximo convite · opcional").fill("Convidar a criar um padrão próprio para o grupo repetir.")
    await pg.get_by_role("button", name="Conferir observação").click(); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
    st=await state(pg); r=st['professor']['approved']['evolution'][0]
    ok(r['reference']=="Consegue repetir padrões simples." and r['stage']=="IM2" and r['dimensions']==["Som","Acolhimento"] and r['next'].startswith("Convidar") and r['author']=="Prof(a) Marina Alves","P-16 observation saved: reference, stage, dimensions, next, author")
    ok(await pg.locator(".lp-evo-list > li").count()==4,"P-16 history updated")
    # save without dimensions
    await pg.locator("a", has_text="Nova observação").click(); await pg.wait_for_timeout(150)
    await pg.locator(".lp-evo-pick button", has_text="Sustenta a atenção").click(); await pg.wait_for_timeout(200)
    await pg.get_by_label("Resposta observada · como se manifestou?").fill("Ficou na roda até o fim da canção.")
    await pg.get_by_role("button", name="Conferir observação").click(); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
    st=await state(pg); r2=st['professor']['approved']['evolution'][0]
    ok(r2['dimensions']==[] and r2['next']=="","P-16 dimensions and next are optional (no artificial pending)")
    # edit own record -> version
    item=pg.locator(".lp-evo-list > li", has_text="Repetiu o padrão")
    await item.locator(".lp-evo-more > summary").first.click(); await item.locator("a", has_text="Editar observação").click(); await pg.wait_for_timeout(200)
    await pg.get_by_label("Resposta observada · como se manifestou?").fill("Repetiu o padrão de três batidas e acrescentou uma pausa.")
    await pg.get_by_role("button", name="Conferir nova versão").click(); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
    st=await state(pg); e=[x for x in st['professor']['approved']['evolution'] if x['id']==r['id']][0]
    ok(len(e['versions'])==1 and e['versions'][0]['text'].startswith("Repetiu o padrão de três batidas no") and e['versions'][0]['dimensions']==["Som","Acolhimento"],"P-16 edit keeps previous version (not silent overwrite)")
    ok(not st['maps'].get('lia-t'),"P-16 does not create an instrument map (not P-08)")
    await pg.click(".lp-rec-back"); await pg.wait_for_timeout(500); ok("/jornada/" in pg.url and "j=lia-t" in pg.url,"P-16 back returns to P-03")
    await ctx.close()

    # ================= P-18
    seed=json.load(open('./qa-state-mural.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/professor/agenda/")
    days=await pg.locator(".lp-ag-days button .lp-ag-wd.d-only").all_inner_texts()
    ok(len(days)==6 and days[0].startswith("SEGUNDA") and days[-1].startswith("SÁBADO") and not any("DOMINGO" in d for d in days),"P-18 Monday to Saturday, no Sunday")
    cards=pg.locator(".lp-ag-item"); n=await cards.count()
    t=await main_text(pg)
    ok(n==5 and "Dupla" in t and "Turma" in t and "Individual" in t,"P-18 real occurrences of the day (individual, dupla, turma)")
    canc=pg.locator(".lp-ag-item.is-cancelled")
    ok(await canc.count()==1 and "Aula cancelada" in await canc.inner_text() and await canc.locator(".lp-ag-primary").count()==0 and await canc.locator("s").count()>=1,"P-18 cancelled: text + strike (not only color), no incompatible action")
    sub=pg.locator(".lp-ag-item.is-sub")
    href=await sub.locator(".lp-ag-primary").get_attribute("href")
    ok("/substituicao/" in href and "o=p-a5" in href,"P-18 substitution goes to P-10 of the occurrence")
    ok(all(x not in t for x in ["%","produtividade","meta","ranking"]),"P-18 no productivity metrics")
    # pending consistency: sum of card tags = 'Neste dia'
    tags=await pg.locator(".lp-ag-item .lp-ag-tag", has_text=re.compile("pend")).all_inner_texts()
    s=0
    for x in tags:
        m=re.search(r"(\d+) pend",x); s+=int(m.group(1)) if m else 1
    nd=await pg.locator(".lp-ag-ctx.is-day").inner_text(); m=re.search(r"(\d+) pend",nd)
    ok(m and int(m.group(1))==s,"P-18 day pending count = sum of card pendings (same source) (%s)"%s)
    reg=await pg.locator(".lp-ag-item", has_text="Helena Duarte").locator(".lp-ag-primary").get_attribute("href")
    ok("/registro/" in reg and "o=p-a1" in reg,"P-18 pending lesson → Registrar aula (P-04 same occurrence)")
    # filter
    await pg.locator(".lp-ag-seg button", has_text="Individual").click(); await pg.wait_for_timeout(200)
    ok(await pg.locator(".lp-ag-item").count()==3,"P-18 filter Individual")
    await pg.reload(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    ok(await pg.locator(".lp-ag-item").count()==3,"P-18 filter preserved")
    await pg.locator(".lp-ag-seg button", has_text="Todas").click()
    # week nav
    await pg.get_by_role("button", name="Próxima semana").click(); await pg.wait_for_timeout(200)
    ok("21 a 26" in await pg.locator(".lp-ag-week-head h2").inner_text(),"P-18 next week (21–26)")
    await pg.get_by_role("button", name="Semana anterior").click(); await pg.wait_for_timeout(200)
    ok("14 a 19" in await pg.locator(".lp-ag-week-head h2").inner_text(),"P-18 previous week")
    # plan from agenda & back with context
    await pg.locator(".lp-ag-days button").nth(0).click(); await pg.wait_for_timeout(200)
    dupla=pg.locator(".lp-ag-item", has_text="Dupla de Teclado")
    await dupla.scroll_into_view_if_needed(); y0=await pg.evaluate("scrollY")
    await dupla.locator(".lp-ag-primary", has_text="Planejar aula").click(); await pg.wait_for_url("**/planejamento/**"); await pg.wait_for_timeout(400)
    ok("o=p-a2" in pg.url,"P-18 → P-19 of the future occurrence")
    await pg.click(".lp-rec-back"); await pg.wait_for_timeout(900)
    y1=await pg.evaluate("scrollY")
    ok("/agenda/" in pg.url and abs(y1-y0)<80,"P-19 back to Agenda preserving position (%d→%d)"%(y0,y1))
    # other day preserved
    await pg.locator(".lp-ag-days button").nth(2).click(); await pg.wait_for_timeout(200)
    await pg.locator(".lp-ag-item .lp-link", has_text="Abrir jornada").first.click(); await pg.wait_for_url("**/jornada/**"); await pg.wait_for_timeout(300)
    await pg.go_back(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(500)
    ok(await pg.locator(".lp-ag-days button[aria-pressed=true] strong").inner_text()=="16","P-18 → P-03 → back keeps the chosen day")
    await ctx.close()

    # ================= P-19
    seed=json.load(open('./qa-state-mural.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/professor/planejamento/?j=lia-t&o=p-a2&g=p-a2")
    t=await main_text(pg); st0=await state(pg) if await pg.evaluate("!!sessionStorage.getItem('larmonia-integrated-v1')") else seed
    ok("Aula futura" in t and "Dupla de Teclado" in t and "privado" in t,"P-19 context: future occurrence, collective, privacy")
    labels=["1. Objetivo da aula","2. Atividades e sequência","3. Repertório e materiais · opcional","4. Observações do plano · opcional"]
    cs=[await pg.get_by_label(l).count() for l in labels]; ok(all(c==1 for c in cs),"P-19 four official fields")
    vals=[await pg.get_by_label(l).input_value() for l in labels]
    ok(all(v=="" for v in vals),"P-19 nothing pre-filled (teacher is the author)")
    ok(all(x not in t for x in ["Notas Pedagógicas","Compartilhar planejamento","%"]),"P-19 no share/Notas/percent")
    await pg.get_by_role("button", name="Salvar planejamento").click(); await pg.wait_for_timeout(150)
    ok(await pg.locator("dialog[open]").count()==0,"P-19 objective/activities required only when saving")
    await pg.get_by_label(labels[0]).fill("Alternar pergunta e resposta ao teclado.")
    # consult reference and return keeps draft
    await pg.locator("a", has_text="Consultar Momento Atual").first.click(); await pg.wait_for_url("**/momento/**"); await pg.wait_for_timeout(300)
    await pg.go_back(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(500)
    ok(await pg.get_by_label(labels[0]).input_value()=="Alternar pergunta e resposta ao teclado.","P-19 consult reference → back to same plan with draft")
    await pg.get_by_label(labels[1]).fill("Canção de roda; pergunta e resposta em dupla.")
    st=await state(pg); lessons0=json.dumps(st['lessons']); moments0=json.dumps(st['moments']); maps0=json.dumps(st['maps'])
    await pg.get_by_role("button", name="Salvar planejamento").click(); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
    st=await state(pg); plan=st['professor']['plans']['p-a2']
    ok(plan['version']==1 and plan['author']=="Prof(a) Marina Alves" and plan['members']==["lia-t","leo-t"],"P-19 one plan for the collective occurrence, with author")
    ok(json.dumps(st['lessons'])==lessons0 and json.dumps(st['moments'])==moments0 and json.dumps(st['maps'])==maps0,"P-19 plan does not create lesson record nor change Momento/Mapa")
    await pg.get_by_label(labels[0]).fill("Alternar pergunta e resposta e criar um final juntos.")
    await pg.get_by_role("button", name="Salvar planejamento").click(); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
    st=await state(pg); plan=st['professor']['plans']['p-a2']
    ok(plan['version']==2 and plan['previous']['objective']=="Alternar pergunta e resposta ao teclado.","P-19 new version keeps previous")
    ok(await pg.locator(".lp-plan-versions").count()==1,"P-19 version history available")
    # plan not a pending item
    await go(pg,"/professor/pendencias/")
    ok("planej" not in (await main_text(pg)).lower(),"P-19 no pending created for unplanned lessons")
    # substitute does not see titular private plan
    st=await state(pg); st['professor']['plans']['p-a5']={'objective':'PLANO SECRETO DO TITULAR','activities':'x','author':'Prof(a) Titular (teste)','version':1}
    await setstate(pg,st); await go(pg,"/professor/substituicao/?j=davi-v&o=p-a5")
    ok("PLANO SECRETO DO TITULAR" not in await main_text(pg),"P-10 substitute does not receive private plan")
    await go(pg,"/professor/agenda/")
    ok("PLANO SECRETO" not in await main_text(pg) and await pg.locator(".lp-ag-item.is-sub .lp-ag-tag", has_text="Planejamento").count()==0,"P-18 does not expose another author's plan")
    # cancelled / past
    await go(pg,"/professor/planejamento/?j=caio-g&o=p-a4")
    ok("não pode mais ser planejada" in await main_text(pg) and await pg.locator("main textarea").count()==0,"P-19 cancelled occurrence cannot be planned")
    st=await state(pg); st['professor']['plans']['p-a1']={'objective':'Plano de aula já realizada','activities':'y','author':'Prof(a) Marina Alves','version':1,'occurrence':'p-a1'}
    await setstate(pg,st); await go(pg,"/professor/planejamento/?j=helena-v&o=p-a1")
    t=await main_text(pg)
    ok("somente para consulta" in t and "Plano de aula já realizada" in t and await pg.locator("main textarea").count()==0,"P-19 past occurrence: read-only")
    await ctx.close()
    # mobile smoke
    for path,seedf in [("/professor/evolucao/?j=lia-t",'qa-state-p16.json'),("/professor/agenda/",'qa-state-mural.json'),("/professor/planejamento/?j=lia-t&o=p-a2",'qa-state-mural.json')]:
        ctx=await ctxwith(b,json.load(open('./'+seedf)),390); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await go(pg,path)
        ok(await pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"),"mobile no overflow "+path)
        await ctx.close()
    ok(not errs,"no page errors "+str(errs[:2]))
    await b.close()
    print(sum(R),"/",len(R))
asyncio.run(main())
