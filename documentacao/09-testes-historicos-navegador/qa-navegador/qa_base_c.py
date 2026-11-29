import asyncio, json, re
from playwright.async_api import async_playwright
B="http://localhost:4180/nova"
R=[]
def ok(c,msg): R.append(bool(c)); print(("PASS " if c else "FAIL ")+msg)
async def state(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
async def ctxwith(b, seed, w=1280):
    ctx=await b.new_context(viewport={'width':w,'height':900})
    await ctx.add_init_script("if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}" % json.dumps(json.dumps(seed)))
    return ctx
async def go(pg,path):
    await pg.goto(B+path); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(400)
async def register(pg, ref, dims, text, support="", nxt=""):
    await go(pg,"/professor/evolucao/?j=lia-t")
    await pg.locator("a", has_text="Nova observação").click(); await pg.wait_for_timeout(150)
    await pg.locator(".lp-evo-pick button", has_text=ref).click(); await pg.wait_for_timeout(200)
    for d in dims: await pg.locator(".lp-evo-new .lp-choice-option", has_text=d).click()
    await pg.get_by_label("Resposta observada · como se manifestou?").fill(text)
    if support: await pg.get_by_label("Mediação ou apoio oferecido · opcional").fill(support)
    if nxt: await pg.get_by_label("Próximo convite · opcional").fill(nxt)
    await pg.get_by_role("button", name="Conferir observação").click(); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
    return (await state(pg))['professor']['approved']['evolution'][0]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    seed=json.load(open('./qa-state-p16.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    # A
    r=await register(pg,"Diferencia sons graves e agudos.",["Movimento","Som"],"Subiu na ponta dos pés para os sons agudos e agachou nos graves.","Canção com gestos de altura.","Convidar a criança a conduzir o gesto para o grupo.")
    ok(r['dimensions']==["Movimento","Som"] and r['next'].startswith("Convidar"),"A. P-16 saves observation with reference, Movimento, Som, response, mediation, next invitation")
    # B/C
    await go(pg,"/coordenacao/nivelamento/?j=lia-t")
    obs=pg.locator(f".misa-observation[data-observation='{r['id']}']:visible").first
    ok(await obs.count()==1,"B. C-08 opens the same child and finds the same record (id %s)"%r['id'][:8])
    t=await obs.inner_text()
    ok(all(x in t for x in ["Referência observada: Diferencia sons graves e agudos.","Dimensões MISA: Movimento, Som","Resposta observada: Subiu na ponta dos pés","Mediação: Canção com gestos de altura.","Próximo convite: Convidar a criança","Prof(a) Marina Alves","14/09/2026","IM2"]),"C. C-08 shows same reference, dimensions, response, mediation, next, author, date, stage")
    page=await pg.locator("main").inner_text()
    ok("Evolução da criança · MISA" in page and "Mapa de Nivelamento" not in page,"C-08 IM journey uses MISA reading (not instrumental map)")
    ok(await pg.locator("main textarea").count()==1 and "Editar observação" not in page,"C-08 does not edit the teacher record (only existing 'Orientar continuidade' action)")
    # D/E
    r2=await register(pg,"Sustenta a atenção por mais tempo.",[],"Ficou na roda até o fim da canção.")
    ok(r2['dimensions']==[] and r2['next']=="","D. P-16 observation without dimension")
    await go(pg,"/coordenacao/nivelamento/?j=lia-t")
    t2=await pg.locator(f".misa-observation[data-observation='{r2['id']}']:visible").first.inner_text()
    ok("Dimensão não registrada" in t2 and "Próximo convite: Não registrado" in t2,"E. C-08 shows it without inferring a dimension")
    # F
    t3=await pg.locator(".misa-observation[data-observation='qa-ev-1']:visible").first.inner_text()
    ok("Acompanhou a canção de roda" in t3 and "Dimensão não registrada" in t3,"F. legacy record still visible, no retroactive classification")
    ev3=await pg.locator(".misa-observation[data-observation='qa-ev-3']:visible").first.inner_text()
    ok("Versões anteriores (1)" in ev3,"C-08 shows versions of the P-16 record")
    # filter
    await pg.get_by_label("Filtrar por dimensão MISA").select_option("Som"); await pg.wait_for_timeout(200)
    n=await pg.locator("section:has(h2:text('Observações registradas')) .misa-observation").count() if False else None
    lst=await pg.evaluate("[...document.querySelectorAll('.misa-observation')].filter(e=>!e.closest('details')).map(e=>e.dataset.observation)")
    ok(set(lst)=={r['id'],'qa-ev-2'},"C-08 filter by dimension uses only records marked with it")
    # H
    page=await pg.locator("main").inner_text()
    ok(not re.search(r"Nível [1-5]|%|média|score|promo", page),"H. MISA gets no five levels, score, percent or promotion")
    # G
    await go(pg,"/coordenacao/nivelamento/?j=helena-v")
    page=await pg.locator("main").inner_text()
    ok("Cada conteúdo tem sua própria leitura" in page and "Nível 1" in page and "Evolução da criança · MISA" not in page,"G. C-08 instrumental still uses the instrument map (levels only there)")
    await go(pg,"/professor/nivelamento/?j=helena-v")
    ok("Mapa de Nivelamento" in await pg.locator("main").inner_text(),"G. P-08 still works")
    # I
    await go(pg,"/coordenacao/singular/?j=helena-v")
    page=await pg.locator("main").inner_text()
    ok(("Registrar acompanhamento" in page or "Revisão do plano e decisão" in page) and not re.search(r"nota interna|notas restritas|diário", page, re.I),"I. C-11 works without generic internal note")
    await ctx.close()
    # K
    seed=json.load(open('./qa-state-p07.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/coordenacao/recital/")
    row=await pg.locator("main").inner_text()
    ok("Decisão: Em análise · Família: Aguardando · Participação: Não confirmada" in row,"K. C-12 list shows decision, family and participation separately")
    await pg.locator(".lt-queue-row a.lr-open").first.click(); await pg.wait_for_timeout(600)
    layers=await pg.evaluate("[...document.querySelectorAll('.recital-layers [data-layer]')].map(e=>e.dataset.layer)")
    ok(layers==["leitura","decisao","familia","confirmacao","preparacao","realizacao"],"K. C-12 detail keeps six layers separated")
    legends=await pg.evaluate("[...document.querySelectorAll('legend')].map(e=>e.textContent)")
    ok(any("Decisão da Coordenação" in l for l in legends) and any("Resposta da família" in l for l in legends) and any("Confirmação de participação" in l for l in legends),"K. C-12 decision form grouped by layer (same fields)")
    await ctx.close()
    # C-09 / C-13 unchanged flows
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/coordenacao/experiencias/")
    ok("Decisão:" not in await pg.locator("main").inner_text(),"C-09 keeps its current list (no C-12 layering)")
    await ctx.close()
    ok(not errs,"no page errors "+str(errs[:2]))
    await b.close()
    print(sum(R),"/",len(R))
asyncio.run(main())
