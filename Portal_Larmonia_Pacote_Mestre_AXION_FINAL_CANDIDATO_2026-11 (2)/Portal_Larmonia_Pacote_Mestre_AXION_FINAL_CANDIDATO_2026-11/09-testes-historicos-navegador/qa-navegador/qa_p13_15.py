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
# Etapa A · A6.2: a orientação é localizada pela natureza do evento (tipo "Apoios" com etiqueta de orientação),
# não pela origem: registros sem origem têm rótulo neutro "Orientação"; com origem, "Orientação da Coordenação" ou "da Direção".
ORI_TAG=re.compile(r"^Orientação( da (Coordenação|Direção))?$")
BANNED=["Notas Pedagógicas","anotação interna","Salvar anotação","nota privada","Nível geral:","nível total","média geral","score","ranking"]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    # ================= P-13
    seed=json.load(open('./qa-state-p13.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/professor/historico/?j=helena-v")
    t=await pg.locator("main").inner_text()
    ok("Helena Duarte" in await pg.locator("h1").inner_text(),"P-13 h1 is the selected journey's student")
    ok("Violino · Formação Musical" in t and "Canto" not in t,"P-13 one journey only (Violino), no other modality mixed")
    ok(await pg.locator(".lp-tl-switch").count()==0,"P-13 no journey switch when no other accessible journey (helena-c belongs to another teacher)")
    n=await pg.locator(".lp-tl-event").count(); ok(n==9,"P-13 all real events of the journey (%d)"%n)
    ok("Titular: Prof(a) Titular (teste)" in t and "Substituição eventual: Prof(a) Marina Alves" in t,"P-13 titular and substitute authorship in header")
    sub=pg.locator(".lp-tl-event", has_text="Aula de substituição").first
    st_=await sub.inner_text()
    ok("Prof(a) Marina Alves" in st_ and "Docente substituto" in st_,"P-13 substitution event keeps substitute authorship")
    await sub.locator(".lp-tl-details > summary").click(); await pg.wait_for_timeout(150)
    ok("Professor titular: Prof(a) Titular (teste)" in await sub.inner_text(),"P-13 substitution keeps titular link (same Jornada)")
    ok(await pg.locator(".lp-tl-details[open]").count()==1,"P-13 details on demand (only the opened event is expanded)")
    ok(all(x not in t for x in BANNED),"P-13 no Notas/nota privada/nível geral/score")
    mp=pg.locator(".lp-tl-event[data-type='Nivelamento']")
    await mp.locator(".lp-tl-details > summary").click(); mt=await mp.inner_text()
    ok("Conteúdo Musical" in mt and "Conteúdo Técnico" in mt and "%" not in mt and "sem nível geral" in mt,"P-13 map shows official dimensions only, no general level")
    rp=await pg.locator(".lp-tl-event[data-type='Relatórios']").inner_text()
    ok("Devolvido para ajuste" in rp and await pg.locator(".lp-tl-event[data-type='Relatórios'] textarea, .lp-tl-event[data-type='Relatórios'] input").count()==0,"P-13 report state shown, not editable (P-09 link)")
    mo=pg.locator(".lp-tl-event[data-type='Momento Atual']").first
    await mo.locator(".lp-tl-details > summary").click(); await pg.wait_for_timeout(100)
    ok(await mo.locator(".lp-tl-sub > summary", has_text="versão anterior").count()==1,"P-13 real previous version available (Momento Atual v1)")
    ok(await pg.locator("main form").count()==0 and await pg.locator("main textarea").count()==0,"P-13 is consultive (no form/textarea)")
    # filter + draft
    await pg.locator(".lp-tl-filters button", has_text="Aulas e registros").click(); await pg.wait_for_timeout(200)
    types=set(await pg.locator(".lp-tl-event").evaluate_all("e=>e.map(x=>x.dataset.type)"))
    ok(types=={"Aulas"},"P-13 filter by real type")
    await pg.reload(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    ok(await pg.locator(".lp-tl-filters button[aria-pressed='true']").inner_text()!="" and "Aulas" in await pg.locator(".lp-tl-filters button[aria-pressed='true']").inner_text(),"P-13 filter preserved (draft)")
    await pg.locator(".lp-tl-filters button", has_text="Todos").click(); await pg.wait_for_timeout(200)
    # AUD-01 (Correção 2): como substituta (titular: Prof(a) Titular (teste)), o evento fica como histórico,
    # sem levar à P-12, que só lista as orientações das Jornadas da professora.
    ori=pg.locator(".lp-tl-event[data-type='Apoios']").filter(has=pg.locator(".lp-tl-tag", has_text=ORI_TAG)).first
    ok(await ori.count()==1 and await ori.locator("a", has_text="P-12").count()==0 and await ori.locator("a", has_text="P-06").count()==1,"AUD-01 P-13 substituta: orientação consultável, sem atalho para a P-12")
    # Cenário original do atalho: a professora titular de Helena.
    st=await state(pg); st['coordination']['teachers'].pop('helena-v',None); await setstate(pg,st)
    await go(pg,"/professor/historico/?j=helena-v")
    # orientation -> P-12 and back, position preserved
    ori=pg.locator(".lp-tl-event[data-type='Apoios']").filter(has=pg.locator(".lp-tl-tag", has_text=ORI_TAG)).first
    await ori.scroll_into_view_if_needed(); y0=await pg.evaluate("scrollY")
    await ori.locator("a", has_text="P-12").first.click(); await pg.wait_for_url("**/orientacoes/**"); await pg.wait_for_timeout(400)
    ok("s=apoio-demo-1" in pg.url and "Helena Duarte" in await pg.locator(".lp-ori-detail").first.inner_text(),"P-13 orientation opens same case in P-12 (reply stays there)")
    await pg.go_back(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(700)
    y1=await pg.evaluate("scrollY")
    ok("/historico/" in pg.url and abs(y1-y0)<80,"P-13 back restores list position (%d→%d)"%(y0,y1))
    st=await state(pg); st['coordination']['teachers']['helena-v']="Prof(a) Titular (teste)"; await setstate(pg,st)
    # P-03 link and back label
    await pg.locator("a.lp-tl-head-back").click(); await pg.wait_for_url("**/jornada/**"); ok("j=helena-v" in pg.url,"P-13 → P-03 same journey")
    # volume: many lessons
    st=await state(pg)
    for i in range(30):
        d="2026-%02d-%02d"%(3+i//6, 1+(i%6)*4)
        st['lessons'].append({"id":"bulk-%d"%i,"occurrence":"bulk-o-%d"%i,"version":1,"date":d,"author":"Prof(a) Titular (teste)","focus":"Aula %d"%i,"work":"Trabalho %d"%i,"evidence":"","next":"","members":[{"id":"helena-v","presence":"Presente","note":""}]})
    await setstate(pg,st)
    await go(pg,"/professor/historico/?j=helena-v")
    c1=await pg.locator(".lp-tl-event").count(); more=pg.locator(".lp-tl-more")
    ok(c1==12 and await more.count()==1,"P-13 progressive loading: 12 of 39 rendered")
    await more.click(); await pg.wait_for_timeout(200)
    ok(await pg.locator(".lp-tl-event").count()==24,"P-13 load more adds next 12")
    ok(await pg.locator(".lp-tl-month").count()>=3,"P-13 grouped by month")
    ok(await pg.locator(".lp-tl-period select").count()==1,"P-13 period filter (semesters from real dates)")
    await pg.locator(".lp-tl-period select").select_option("2026.1"); await pg.wait_for_timeout(200)
    dates=await pg.locator(".lp-tl-event time").evaluate_all("e=>e.map(x=>x.getAttribute('datetime'))")
    ok(dates and all(d<"2026-07-01" for d in dates),"P-13 period filter applies")
    await ctx.close()

    # ================= P-14
    seed=json.load(open('./qa-state-p14.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/professor/jornada/?j=helena-v")
    await pg.locator("#main a[href*='/professor/inconsistencia/?j=helena-v']").first.evaluate("a=>a.click()"); await pg.wait_for_url("**/inconsistencia/**"); await pg.wait_for_timeout(400)
    t=await pg.locator("main").inner_text()
    ok("Helena Duarte" in await pg.locator(".lp-inc-context").inner_text(),"P-14 context from Jornada (student known)")
    ok(await pg.get_by_label("Nome do aluno").count()==0,"P-14 no repeated student name when context is known")
    opts=await pg.get_by_label("Tipo de inconsistência").evaluate("s=>[...s.options].map(o=>o.value)")
    ok(opts==["Horário","Modalidade","Professor vinculado","Situação da matrícula","Aluno não aparece"],"P-14 only real inconsistency types")
    ok("Pedido de Apoio" in t and "não altera cadastros" in t,"P-14 distinct from P-06; teacher does not edit origin")
    ok(await pg.locator("main input[type=time], main [name*=matric]").count()==0,"P-14 no direct edit of administrative data")
    await pg.get_by_label("Tipo de inconsistência").select_option("Aluno não aparece"); await pg.wait_for_timeout(150)
    ok(await pg.get_by_label("Nome do aluno").count()==1,"P-14 'Aluno não aparece' asks for the name")
    await pg.get_by_label("Tipo de inconsistência").select_option("Horário"); await pg.wait_for_timeout(150)
    await pg.get_by_role("button", name="Enviar inconsistência").click(); await pg.wait_for_timeout(200)
    ok(await pg.locator("dialog[open]").count()==0,"P-14 description required")
    await pg.get_by_label("Descreva brevemente a inconsistência").fill("A aula de quarta aparece às 14h; a combinada é terça às 15h.")
    rv=await pg.locator(".lp-inc-review").inner_text()
    ok("Helena Duarte" in rv and "Horário" in rv and "Equipe administrativa" in rv,"P-14 routing review (aluno, assunto, destino)")
    await pg.get_by_role("button", name="Enviar inconsistência").click(); await pg.wait_for_timeout(200)
    ok(await pg.locator("dialog[open]").count()==1,"P-14 review before sending")
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
    st=await state(pg); i0=st['inconsistencies'][0]
    ok(i0['person']=='helena-v' and i0['name']=='Helena Duarte' and i0['state']=='Aguardando conferência' and i0['destination']=='Equipe administrativa' and i0['author']=='Prof(a) Marina Alves',"P-14 record saved with context, state, destination, author")
    last=await pg.locator(".lp-inc-panel").first.inner_text()
    ok("Aguardando conferência" in last and i0['id'][:8].upper() in last,"P-14 shows registration number and state after sending")
    # coordination response flows back
    st['inconsistencies'][0]['response']='Horário conferido com a secretaria.'; st['inconsistencies'][0]['state']='Devolutiva disponível'
    st['inconsistencies'][0]['history']=[{'text':'Horário conferido com a secretaria.','action':'Registrar devolutiva','at':'2026-09-15T12:00:00Z','author':'Coordenação'}]
    await setstate(pg,st); await pg.reload(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    last=await pg.locator(".lp-inc-panel").first.inner_text()
    ok("Horário conferido com a secretaria." in last and "Devolutiva disponível" in last,"P-14 return to teacher (devolutiva + state)")
    older=await pg.locator(".lp-inc-older").inner_text()
    ok("Encerrada" in older or await pg.locator(".lp-inc-older").count()==1,"P-14 previous signals kept under disclosure")
    mt=await pg.locator("main").inner_text(); ok(all(x not in mt for x in BANNED),"P-14 no Notas")
    await ctx.close()

    # ================= P-15
    seed=json.load(open('./qa-state-p15.json'))
    ctx=await ctxwith(b,seed); pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await go(pg,"/professor/perfil/")
    t=await pg.locator("main").inner_text()
    ok("Prof(a) Marina Alves" in t and "Definido pela instituição" in t,"P-15 account (name defined by institution)")
    ok(await pg.locator(".lp-prof-sum > div").count()==4,"P-15 links: compact synthesis (modalidades, núcleos, jornadas, substituições)")
    ok(not await pg.locator(".lp-prof-more").evaluate("d=>d.open"),"P-15 links details collapsed initially")
    await pg.locator(".lp-prof-more > summary").click(); await pg.wait_for_timeout(150)
    mb=await pg.locator(".lp-prof-more-body").inner_text()
    ok("Violino" in mb and "Formação Musical" in mb and "Substituição pontual · Helena Duarte" in mb,"P-15 links details show full real lists")
    await pg.locator(".lp-prof-more > summary").click()
    ok("Substituições autorizadas" in t,"P-15 authorized substitution (from C-14 transition)")
    ok(await pg.locator(".lp-switch").count()==2,"P-15 only the two real notification preferences")
    low=t.lower()
    ok(all(x not in low for x in ["senha","tema escuro","idioma","sms","e-mail","push","dispositivo"]),"P-15 no invented settings")
    ok(all(x not in t for x in BANNED),"P-15 no Notas")
    await pg.locator(".lp-prof-pref", has_text="Novidades do mural").locator("input").click()
    await pg.get_by_role("button", name="Salvar preferências").click(); await pg.wait_for_timeout(300)
    st=await state(pg); ok(st['professor']['profile'].get('mural') is False and st['professor']['profile'].get('events') is True,"P-15 preference saved in profile")
    await pg.reload(); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    ok(not await pg.locator(".lp-prof-pref", has_text="Novidades do mural").locator("input").is_checked(),"P-15 preference persists")
    ok(not await pg.locator(".lp-prof-ticket").evaluate("d=>d.open"),"P-15 support form collapsed until requested")
    await pg.locator(".lp-prof-ticket > summary").click(); await pg.wait_for_timeout(200)
    await pg.get_by_label("Tela ou percurso afetado").fill("P-13 Linha do tempo")
    await pg.get_by_label("Quando ocorreu?").fill("Hoje, 10h")
    await pg.get_by_label("O que aconteceu e o que você esperava?").fill("O filtro não respondeu.")
    await pg.locator(".lp-prof-ticket form button[type=submit]").click(); await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
    st=await state(pg); ok(len(st['professor']['supportTickets'])==2 and st['professor']['supportTickets'][0]['screen']=="P-13 Linha do tempo","P-15 technical ticket created (same flow)")
    # logout without drafts
    await pg.evaluate("Object.keys(sessionStorage).filter(k=>k.startsWith('larmonia-next-draft:')).forEach(k=>sessionStorage.removeItem(k))")
    await pg.get_by_role("button", name="Encerrar sessão").click(); await pg.wait_for_timeout(500)
    ok("/compartilhado/s-01/" in pg.url,"P-15 logout goes to access screen")
    await go(pg,"/professor/perfil/")
    await pg.evaluate("sessionStorage.setItem('larmonia-next-draft:lesson:a1', JSON.stringify({work:'rascunho'}))")
    await pg.get_by_role("button", name="Encerrar sessão").click(); await pg.wait_for_timeout(300)
    al=await pg.locator(".lp-prof-drafts").inner_text() if await pg.locator(".lp-prof-drafts").count() else ""
    ok("/perfil/" in pg.url and "Registro de aula · Helena Duarte" in al,"P-15 unsaved lesson draft warned before leaving")
    await pg.locator(".lp-prof-drafts a", has_text="Continuar no Portal").click(); await pg.wait_for_url("**/pendencias/**")
    ok("Retomar rascunho" in await pg.locator("main").inner_text(),"P-15 continue → drafts in P-11")
    await ctx.close()
    ok(not errs,"no page errors "+str(errs[:2]))
    await b.close()
    print(sum(R),"/",len(R))
asyncio.run(main())
