"""Etapa A · A6.2 · complemento: as outras duas gravações de orientação em pedidos (logs lidos pela P-12, P-13 e P-06)
também registram a origem explícita pelo contexto de atuação:
C-08 "Orientar continuidade" (pedido "Leitura pedagógica") e C-11 abertura do acompanhamento Singular (plano compartilhado).
Coordenação → origin "coordenacao"; Direção (acting=direcao) → origin "direcao". Usa a semente qa-state-c11.json."""
import asyncio, json, os
from playwright.async_api import async_playwright
from ea_lib import *
def seed11():
    for p in (os.path.join(HERE,"..","qa-state-c11.json"),"qa-state-c11.json"):
        if os.path.exists(p): return json.load(open(p))
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def confirm(pg): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    await f.locator(f".op-purpose input[value='{valor}']").check()
async def orient_c08(pg, j, acting, text):
    await go(pg, f"/coordenacao/nivelamento/?j={j}" + ("&acting=direcao" if acting else ""))
    await pg.locator(".ln-orient summary").click(); await pg.wait_for_timeout(150)
    of=pg.locator(".ln-orient form")
    if not await of.is_visible(): await pg.locator(".ln-orient summary").click(); await pg.wait_for_timeout(150)
    await of.get_by_label("Orientação sobre esta leitura").fill(text); await of.get_by_label("Próxima revisão").fill("2026-12-01")
    await finalidade(of,"reply")
    await of.get_by_role("button").last.click(); await pg.wait_for_timeout(300); await confirm(pg)
async def open_c11(pg, j, acting, tag):
    await go(pg, f"/coordenacao/singular/?j={j}" + ("&acting=direcao" if acting else ""))
    f=pg.locator(".lg-decision form")
    v={"Barreira observada · restrito à Coordenação":f"BARREIRA {tag}","Foco do acompanhamento · compartilhado":f"FOCO {tag}",
       "Nível de suporte":"Nível 1 — Suporte consultivo","Professor especialista do Singular":"Profª Marta Lins",
       "Decisão conjunta · restrito":f"CONJUNTA {tag}","Comunicação à família · restrito":f"FAMILIA {tag}",
       "Estratégias para a aula · compartilhado":f"Estratégia {tag}","Responsável":"Ana Lima · Coordenação","Próxima revisão":"2026-10-30",
       "Síntese da decisão · restrito":f"NOTA {tag}"}
    for label,val in v.items():
        el=field(f,label)
        if await el.evaluate("e=>e.tagName")=="SELECT": await el.select_option(val)
        else: await el.fill(val)
    if await f.locator(".op-purpose").count(): await finalidade(f,"info")  # só quando a decisão emite orientação
    await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
    if await pg.locator("dialog[open]").count(): await confirm(pg)
async def main():
    errs=[]; S=seed11()
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await ctx_for(b,1280,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
        for j,acting,exp in (("helena-v",False,"coordenacao"),("caio-g",True,"direcao")):
            await orient_c08(pg,j,acting,f"ORIENT C08 {exp}")
            s=await st(pg); sup=[r for r in s["supports"] if r["person"]==j and r["kind"]=="Leitura pedagógica"]
            last=sup[0]["log"][-1] if sup else {}
            ok(last.get("kind")=="orientation" and last.get("text")==f"ORIENT C08 {exp}" and last.get("origin")==exp, f"C-08 Orientar continuidade ({'Direção' if acting else 'Coordenação'}): origin '{exp}'")
        for j,acting,exp in (("ana-v",False,"coordenacao"),("leo-t",True,"direcao")):
            await open_c11(pg,j,acting,exp.upper())
            s=await st(pg); a=s["professor"]["singular"].get(j,{})
            sup=[r for r in s["supports"] if r["id"]==a.get("supportId")]
            last=sup[0]["log"][-1] if sup else {}
            ok(a.get("active") and last.get("kind")=="orientation" and last.get("origin")==exp, f"C-11 abertura do Singular ({'Direção' if acting else 'Coordenação'}): orientação com origin '{exp}'")
            ok(f"BARREIRA {exp.upper()}" not in json.dumps(last,ensure_ascii=False), f"C-11 ({exp}): barreira restrita fora da orientação compartilhada")
        await ctx.close(); await b.close()
    fim(errs)
asyncio.run(main())
