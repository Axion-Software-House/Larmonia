"""Etapa A · A6.2: origem explícita das orientações.
Gravação: D-02 (Direção), C-03 com atuação da Direção (acting=direcao), C-03 da Coordenação.
Exibição (P-12, P-13, P-06): origem Direção, origem Coordenação, registro antigo sem origem (rótulo neutro),
registro sem origem com autor demonstrativo contendo "Direção" (nenhuma inferência).
Também: fundamentação restrita fora das telas P; situação e próximo passo iguais aos do comportamento anterior."""
import asyncio, copy, re, json
from playwright.async_api import async_playwright
from ea_lib import *
FUND="FUNDAMENTACAO RESTRITA A6 QA"; ORI="ORIENTACAO A6 QA"
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
def sup(s, i): return next(x for x in s["supports"] if x["id"]==i)
async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    await f.locator(f".op-purpose input[value='{valor}']").check()
async def d02(pg, target, orient):
    await go(pg,"/direcao/d-02/"); await pg.get_by_role("button", name=re.compile("Todos os pedidos")).click(); await pg.wait_for_timeout(200)
    await pg.locator(f'.dg-row[data-support="{target}"]').click(); await pg.wait_for_timeout(300)
    f=pg.locator(".dg-decision form")
    for label,val in {"Decisão e fundamentação":FUND,"Responsável pela continuidade":"Coordenação","Prazo · próxima revisão":"2026-10-15","Compartilhamento com o professor":"Orientação específica ao professor","Orientação compartilhável com o professor":orient}.items():
        el=field(f,label)
        if await el.evaluate("e=>e.tagName")=="SELECT": await el.select_option(val)
        else: await el.fill(val)
        await pg.wait_for_timeout(80)
    await finalidade(f,"info")
    await f.get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300)
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)
async def c03(pg, sid, person, text, acting):
    await go(pg, f"/coordenacao/pedido/?j={person}&s={sid}" + ("&acting=direcao" if acting else ""))
    f=pg.locator(".ls-decision form")
    await f.locator("input[type=radio][value='Orientar o professor']").check()
    await finalidade(f,"reply")
    await f.locator("textarea").nth(0).fill(text)
    await f.get_by_label("Responsável pelo próximo passo").fill("Camila Souza")
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    await f.locator("input[type=date]").fill("2026-10-15")
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(200)
    await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(400)
def p13_seed(origin, author=None):
    S=json.load(open(os.path.join(HERE,"..","qa-state-p13.json") if os.path.exists(os.path.join(HERE,"..","qa-state-p13.json")) else "qa-state-p13.json")); S["coordination"].setdefault("teachers",{}).pop("helena-v",None)
    s=sup(S,"apoio-demo-1"); l=[x for x in s["log"] if x.get("kind")=="orientation"][-1]
    if origin: l["origin"]=origin
    else: l.pop("origin",None)
    if author: l["author"]=author
    return S
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # ---- gravação
        S=c14(); ctx=await ctx_for(b,1280,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
        await d02(pg,"stitch-s2",ORI+" D02"); s=await st(pg); last=[l for l in sup(s,"stitch-s2")["log"] if l.get("kind")=="orientation"][-1]
        ok(last.get("origin")=="direcao" and last["text"]==ORI+" D02", "1 D-02: orientação gravada com origin 'direcao'")
        await c03(pg,"stitch-s1","helena-v",ORI+" C03D",True); s=await st(pg); x=sup(s,"stitch-s1"); last=x["log"][-1]
        ok(last.get("kind")=="orientation" and last.get("origin")=="direcao" and last["author"].endswith("Direção (demonstração)"), "2 C-03 com atuação da Direção: origin 'direcao'")
        ok(x["state"]=="Orientação disponível" and x["nextActor"]=="Aguardando professor", "7 C-03 Direção: situação e próximo passo como antes")
        await c03(pg,"stitch-s4","ana-v",ORI+" C03C",False); s=await st(pg); x=sup(s,"stitch-s4"); last=x["log"][-1]
        ok(last.get("kind")=="orientation" and last.get("origin")=="coordenacao" and last["author"]=="Coordenação", "3 C-03 da Coordenação: origin 'coordenacao'")
        ok(x["state"]=="Orientação disponível" and x["nextActor"]=="Aguardando professor", "7 C-03 Coordenação: situação e próximo passo como antes")
        old=[l for l in S["supports"] if l["id"]=="stitch-s9"][0]["log"]; now=sup(s,"stitch-s9")["log"]
        ok(old==now, "4 registros antigos não migrados (sem origin acrescentado)")
        await ctx.close()
        # ---- exibição
        cases=[("direcao",None,"Orientação vigente da Direção","Orientação da Direção"),
               ("coordenacao",None,"Orientação vigente da Coordenação","Orientação da Coordenação"),
               (None,None,"Orientação vigente","Orientação"),
               (None,"Priscilla · Direção (demonstração)","Orientação vigente","Orientação")]
        for w in (1280,390):
            for origin,author,p12,p13 in cases:
                lab=f"{w} origem={origin or 'sem'}{' autor com Direção' if author else ''}"
                S=p13_seed(origin,author); ctx=await ctx_for(b,w,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
                await go(pg,"/professor/orientacoes/?s=apoio-demo-1"); t=(await pg.locator(".lp-ori-current-label").first.inner_text()).replace("psychology","").strip()
                ok(t.strip().upper()==p12.upper(), f"{lab}: P-12 '{t.strip()}'")
                await go(pg,"/professor/historico/?j=helena-v")
                tags=await pg.locator(".lp-tl-event").evaluate_all("e=>e.map(x=>x.innerText)")
                hit=[x for x in tags if "Orientação" in x.split("\n")[0] or x.startswith("ORIENTAÇÃO")]
                ok(any(p13.lower() in x.lower() and (origin or "da direção" not in x.lower().split("\n")[0]) for x in tags), f"{lab}: P-13 etiqueta '{p13}'")
                await go(pg,"/professor/apoio/?j=helena-v"); body=await pg.locator("main").inner_text()
                ok((p13.lower()+" ·") in body.lower(), f"{lab}: P-06 origem junto ao autor ('{p13}')")
                if author: ok("orientação da direção" not in body.lower(), f"{lab}: nenhuma inferência pelo nome do autor (P-06)")
                ok(FUND not in body, f"{lab}: fundamentação restrita fora da P-06")
                await ctx.close()
        await b.close()
    fim(errs)
asyncio.run(main())
