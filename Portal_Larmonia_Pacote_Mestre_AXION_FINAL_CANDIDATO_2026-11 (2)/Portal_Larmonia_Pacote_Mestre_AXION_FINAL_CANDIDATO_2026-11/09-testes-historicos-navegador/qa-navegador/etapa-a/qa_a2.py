"""Etapa A · A2: a C-14 mostra a situação temporal da concessão pela mesma regra da D-03 (concessionPhase),
mantendo visível a situação registrada. Cenários: programada, em vigor, encerrada pelo prazo com registro "Ativo",
revogada, concessões simultâneas de dois professores; coerência C-14 × D-03; justificativa restrita fora da C-14;
registros, titularidade e períodos inalterados."""
import asyncio, copy
from playwright.async_api import async_playwright
from ea_lib import *
J="access:Profª Juliana Meireles"; RF="access:Prof. Rafael Mendonça"
CASES=[("programada",{"Início":"2026-09-20","Expiração":"2026-09-25","Situação":"Ativo"},"Programada"),
       ("em vigor",{"Início":"2026-09-12","Expiração":"2026-09-16","Situação":"Ativo"},"Em vigor"),
       ("encerrada pelo prazo, registrada Ativo",{"Início":"2026-09-01","Expiração":"2026-09-10","Situação":"Ativo"},"Encerrada"),
       ("revogada",{"Início":"2026-09-12","Expiração":"2026-09-16","Situação":"Revogado"},"Encerrada")]
async def acc_text(pg):
    await go(pg,"/coordenacao/transicoes/?t=qa-c14-sub-davi")
    return await pg.locator('[data-section="acesso"]').text_content()
async def d03_row(pg,name):
    await go(pg,"/direcao/d-03/")
    return await pg.evaluate("n=>{const r=document.querySelector(`.dg-row[data-concession=\"${n}\"]`);return r?r.innerText:''}",name)
async def main():
    errs=[]; S0=c14()
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w in (1280,390):
            for label,vals,phase in CASES:
                S=copy.deepcopy(S0); S["institutional"][J].update(vals)
                ctx=await ctx_for(b,w,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
                acc=await acc_text(pg)
                ok(f"{phase} na data de referência" in acc and f"Registrada: {vals['Situação']}" in acc, f"{w} {label}: C-14 mostra '{phase}' e a situação registrada '{vals['Situação']}'")
                ok("JUSTIFICATIVA RESTRITA" not in acc, f"{w} {label}: justificativa restrita fora da C-14")
                row=await d03_row(pg,"Profª Juliana Meireles")
                ok(phase in row, f"{w} {label}: D-03 apresenta a mesma situação '{phase}'")
                s=await st(pg)
                ok(s["institutional"][J]==S["institutional"][J], f"{w} {label}: registro original da concessão inalterado")
                ok(s["coordination"]["teachers"].get("davi-v")==S0["coordination"]["teachers"].get("davi-v"), f"{w} {label}: titularidade inalterada")
                await ctx.close()
            # simultâneas: dois professores da mesma transição, situações diferentes
            S=copy.deepcopy(S0); S["institutional"][RF]={**S0["institutional"][J],"Escopo":"Davi Melo · Violino","Início":"2026-09-01","Expiração":"2026-09-10","Situação":"Ativo","version":1}
            ctx=await ctx_for(b,w,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
            acc=await acc_text(pg)
            items=await pg.locator('[data-section="acesso"] .lw-concessions li').all_inner_texts()
            jj=[i for i in items if "Juliana" in i]; rr=[i for i in items if "Rafael" in i]
            ok(len(items)==2 and jj and rr, f"{w} simultâneas: duas concessões identificadas por professor ({len(items)})")
            ok(jj and "Em vigor na data de referência" in jj[0] and rr and "Encerrada na data de referência" in rr[0], f"{w} simultâneas: cada concessão com a própria situação")
            await ctx.close()
        await b.close()
    fim(errs)
asyncio.run(main())
