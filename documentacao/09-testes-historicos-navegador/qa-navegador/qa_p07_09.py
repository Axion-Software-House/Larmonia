import asyncio, json
from playwright.async_api import async_playwright
B="http://localhost:4180/nova"
R=[]
def ok(c,msg): R.append(c); print(("PASS " if c else "FAIL ")+msg)
async def state(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def setstate(pg,st): await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(st))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':1280,'height':900}); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    # ---------- P-07
    await pg.goto(B+"/professor/jornada/?j=helena-v"); await pg.wait_for_load_state('networkidle')
    await pg.locator("a[href*='/professor/experiencias/']").first.click(); await pg.wait_for_url("**/experiencias/**"); await pg.wait_for_timeout(500)
    ok(await pg.locator(".lp-rec-back .d-only").inner_text()=="Voltar para a Jornada do Aluno","P-07 back label from P-03")
    await pg.get_by_role("button", name="Indicar Helena para o Recital").click(); await pg.wait_for_timeout(300)
    f=pg.locator("#exp-form")
    ok(await f.get_by_label("Oferta / edição").input_value()=="Recital Larmonia 2026","P-07 experience context prefilled")
    ok(await f.get_by_label("Leitura para esta edição do Recital").count()==1 and await f.get_by_label("Função / instrumento e disponibilidade").count()==0,"P-07 conditional fields (Recital)")
    await f.get_by_label("Qual experiência faz sentido agora?").select_option("Prática de Banda"); await pg.wait_for_timeout(150)
    ok(await f.get_by_label("Função / instrumento e disponibilidade").count()==1 and await f.get_by_label("Leitura para esta edição do Recital").count()==0,"P-07 conditional fields (Banda)")
    await f.get_by_label("Qual experiência faz sentido agora?").select_option("Recital / apresentação")
    await f.get_by_label("Por que esta experiência faz sentido agora?").fill("Sustenta frases curtas com segurança.")
    await f.get_by_label("Quais evidências sustentam a indicação?").fill("Registros de 03/09 e 09/09.")
    await f.get_by_role("button", name="Conferir e enviar à Coordenação").click()
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    st=await state(pg); ind=[i for i in st['indications'] if i['person']=='helena-v']
    ok(len(ind)==1 and ind[0]['state']=='Em análise' and ind[0]['participation']=='Não confirmada',"P-07 indication created: Em análise / Não confirmada")
    txt=await pg.locator("main").inner_text()
    ok("Indicação já registrada" in txt and "Participação: Não confirmada" in txt,"P-07 card shows existing indication, not confirmation")
    ok(not any(w in txt for w in ["Aluno inscrito","Vaga confirmada","Participação aprovada","inscrita"]),"P-07 no enrolment language")
    await pg.click(".lp-rec-back"); await pg.wait_for_timeout(600); ok("/jornada/" in pg.url,"P-07 back returns to Journey")
    # ---------- P-08
    await pg.goto(B+"/professor/nivelamento/?j=helena-v"); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    ok("Nível geral" not in await pg.locator("main").inner_text(),"P-08 no general level")
    sel=pg.locator(".lp-map-criterion select").first; await sel.select_option("Alcançado")
    await pg.locator(".lp-map-criterion select").nth(1).select_option("Não aplicável"); await pg.wait_for_timeout(150)
    ok(await pg.get_by_label("Justificativa").count()==1,"P-08 Não aplicável asks justification/vigência")
    await pg.get_by_role("button", name="Revisar mapa completo").first.click()
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(300)
    ok("cinco níveis" in await pg.locator("dialog[open]").inner_text(),"P-08 save requires review of 5 levels x 2 dimensions")
    await pg.locator("dialog[open]").get_by_role("button", name="Voltar à edição").click()
    await pg.get_by_label("Justificativa").fill("Contexto temporário conferido em aula.")
    await pg.get_by_label("Revisão prevista").fill("2026-11-30")
    for axis in (1,2):
      if axis==2: await pg.locator(".lp-map-dim-head").nth(1).click(); await pg.wait_for_timeout(150)
      for n in range(5):
        await pg.locator(".lp-map-ruler button").nth(n).click(); await pg.wait_for_timeout(80)
        await pg.locator(".lp-map-check input").check()
    await pg.get_by_role("button", name="Revisar mapa completo").first.click()
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    st=await state(pg); m=st['maps'].get('helena-v')
    ok(m and m['version']==1 and m['contents']['0-1-0']['state']=='Alcançado' and m['contents']['0-1-1']['state']=='Não aplicável',"P-08 saved v1 with independent content readings")
    ok(not any(k in json.dumps(m) for k in ['"level"','"nivelGeral"','"score"','percent']),"P-08 no aggregate level stored")
    txt=await pg.locator(".lp-map-summary").inner_text()
    ok("Alcançado" in txt and "Versão 1" in txt,"P-08 summary per dimension + version")
    await pg.locator(".lp-map-criterion select").first.select_option("Consolidado")
    for axis in (1,2):
      pass
    await pg.get_by_role("button", name="Revisar mapa completo").first.click()
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    st=await state(pg); m=st['maps']['helena-v']
    ok(m['version']==2 and m['previous']['version']==1 and m['previous']['contents']['0-1-0']['state']=='Alcançado',"P-08 v2 preserves previous version")
    ok(await pg.evaluate("!document.querySelector('#map-history').open"),"P-08 history collapsed")
    ok(await pg.locator(".lp-map-timeline li").count()==2,"P-08 history lists both versions")
    ok(await pg.evaluate("!document.querySelector('.lp-map-focus').open"),"P-08 focus summarized (collapsed)")
    ok(await pg.evaluate("[...document.querySelectorAll('.lp-map-exception')].every(d=>!d.open)"),"P-08 complete NA details summarized after save")
    await pg.screenshot(path="./shots5/p08-salvo-1280.png", full_page=True)
    # IM person
    im=[x for x in json.load(open('../codigo/src/data/legacy-v18.json'))['people'] if 'IM' in x['nucleus']][0]
    await pg.goto(B+"/professor/nivelamento/?j="+im['id']); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    t=await pg.locator("main").inner_text()
    ok("não usa os cinco níveis" in t and ".lp-map-ruler" and await pg.locator(".lp-map-ruler").count()==0,"P-08 MISA: no instrumental levels ("+im['nucleus']+")")
    # ---------- P-09
    await pg.goto(B+"/professor/relatorio/?j=helena-v"); await pg.wait_for_load_state('networkidle')
    st=await state(pg); r=st['professor']['reports']['helena-v']
    r.update({'reviewBlock':'Aspectos em desenvolvimento','request':'Aspectos em desenvolvimento: Detalhar a evidência observada e a mediação adotada.','decisions':[{'action':'Devolvido para ajuste','block':'Aspectos em desenvolvimento','comment':'Detalhar a evidência observada e a mediação adotada.','author':'Coordenação Pedagógica','at':'2026-09-13T10:00:00Z','version':1}]})
    await setstate(pg,st); await pg.reload(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(400)
    opens=await pg.evaluate("[...document.querySelectorAll('.lp-form-collapse')].map(d=>d.open)")
    ok(opens==[False,False,True,False,True],"P-09 only returned block (and empty optional) open: "+str(opens))
    ok("Detalhar a evidência observada" in await pg.locator("[data-section='Aspectos em desenvolvimento']").inner_text(),"P-09 coordination note attached to block 3")
    await pg.screenshot(path="./shots5/p09-devolvido-bloco-1280.png", full_page=True)
    ta=pg.locator("[data-section='Aspectos em desenvolvimento'] textarea")
    await ta.fill("A continuidade é favorecida pela alternância entre demonstração e tentativa. Retoma a frase após modelo cantado.")
    # draft survives navigation to support data
    ok(await pg.evaluate("!document.querySelector('.lp-report-support').open"),"P-09 support data collapsed initially")
    await pg.locator(".lp-report-support > summary").click(); await pg.wait_for_timeout(200)
    await pg.locator(".lp-report-support a[href*='/professor/momento/']").first.click(); await pg.wait_for_url("**/momento/**"); await pg.wait_for_timeout(300)
    await pg.go_back(); await pg.wait_for_timeout(800)
    ok("modelo cantado" in await pg.locator("[data-section='Aspectos em desenvolvimento'] textarea").input_value(),"P-09 draft preserved after consulting support data")
    ok(await pg.locator("text=Rascunho salvo").count()>=1 and await pg.locator("text=salvo localmente").count()==0,"P-09 microcopy 'Rascunho salvo'")
    t=await pg.locator("main").inner_text()
    ok(not any(w in t for w in ["Gerar relatório","Escrever com IA","Autosave","Salvar rascunho"]),"P-09 no generation/autosave/fake draft button")
    ok("Observações Complementares" not in t and "Observações Adicionais" not in t,"P-09 block 5 named Observações")
    await pg.get_by_role("button", name="Conferir e reenviar à Coordenação").click()
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    st=await state(pg); r=st['professor']['reports']['helena-v']
    ok(r['version']==2 and r['state']=='Em análise' and r['previous']['version']==1,"P-09 resend creates v2 and keeps v1")
    ok(r['values'][0]==r['previous']['values'][0] and r['values'][1]==r['previous']['values'][1] and r['values'][3]==r['previous']['values'][3],"P-09 other blocks preserved on resend")
    ok(r['author']=='Prof(a) Marina Alves',"P-09 authorship")
    # new report empty
    other=[x for x in json.load(open('../codigo/src/data/legacy-v18.json'))['people'] if x['id']!='helena-v' and 'IM' not in x['nucleus']][0]
    await pg.goto(B+"/professor/relatorio/?j="+other['id']); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    vals=await pg.evaluate("[...document.querySelectorAll('.lp-rec-report textarea')].map(t=>t.value)")
    ok(len(vals)==5 and all(v=="" for v in vals),"P-09 new report starts with 5 empty authorial blocks")
    # P-11 -> P-09 -> back
    await pg.goto(B+"/professor/pendencias/"); await pg.wait_for_load_state('networkidle')
    l=pg.locator("#main a[href*='/professor/relatorio/?']:visible")
    if await l.count():
      await l.first.click(); await pg.wait_for_url("**/relatorio/**"); await pg.wait_for_timeout(500)
      lab=await pg.locator(".lp-rec-back .d-only").inner_text(); await pg.click(".lp-rec-back"); await pg.wait_for_timeout(600)
      ok(lab=="Voltar para Pendências" and "/pendencias/" in pg.url,"P-11 -> P-09 -> back ("+lab+")")
    else: print("INFO no P-09 link in P-11")
    l=pg.locator("#main a[href*='/professor/nivelamento/?']:visible")
    await pg.goto(B+"/professor/pendencias/"); await pg.wait_for_load_state('networkidle')
    if await l.count():
      await l.first.click(); await pg.wait_for_url("**/nivelamento/**"); await pg.wait_for_timeout(500)
      lab=await pg.locator(".lp-rec-back .d-only").inner_text(); await pg.click(".lp-rec-back"); await pg.wait_for_timeout(600)
      ok(lab=="Voltar para Pendências" and "/pendencias/" in pg.url,"P-11 -> P-08 -> back ("+lab+")")
    await pg.goto(B+"/professor/jornada/?j=helena-v"); await pg.wait_for_load_state('networkidle')
    await pg.locator("a[href*='/professor/nivelamento/']").first.click(); await pg.wait_for_url("**/nivelamento/**"); await pg.wait_for_timeout(500)
    lab=await pg.locator(".lp-rec-back .d-only").inner_text(); await pg.click(".lp-rec-back"); await pg.wait_for_timeout(600)
    ok(lab=="Voltar para a Jornada do Aluno" and "/jornada/" in pg.url,"P-03 -> P-08 -> back")
    print("page errors:", errs[:3]); print(sum(R),"/",len(R))
    await b.close()
asyncio.run(main())
