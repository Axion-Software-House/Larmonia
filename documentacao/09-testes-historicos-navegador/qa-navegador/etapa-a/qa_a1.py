"""Etapa A · A1: autoria não é titularidade (DI-09) na C-01, C-07 e C-08 Evolução.
Cenários: 1 autor ausente; 2 autor diferente do titular; 3 mudança de professor (troca definitiva);
4 observação MISA feita por professora substituta e observação sem autor; 5 relatório com versões anteriores;
6 titularidade atual exibida como responsável; 7 preservação integral dos registros (estado inalterado)."""
import asyncio, copy
from playwright.async_api import async_playwright
from ea_lib import *
def seed():
    S=c14(); r=S["professor"]["reports"]
    r["helena-v"]["author"]=""                      # 1 autor ausente (Em análise, versão 2 com anterior)
    r["bruno-v"]["state"]="Em análise"              # 2/3 autora Clara ≠ titular André (troca definitiva)
    ev=S["professor"]["approved"]["evolution"]; base=ev[0]
    ev.append({**copy.deepcopy(base),"id":"qa-ea-sub","author":"Profª Clara Antunes","date":"2026-09-13"})   # 4 substituta
    ev.append({**copy.deepcopy(base),"id":"qa-ea-noauth","author":"","date":"2026-09-12"})                    # 4 sem autor
    return S
async def att_items(pg):
    return await pg.evaluate("""[...document.querySelectorAll('.lc-att-teacher')].map(e=>{const c=e.closest('li,article,div.lc-att-item')||e.parentElement;return {label:e.innerText.trim(), all:(c?c.innerText:'')}})""")
async def main():
    errs=[]; S=seed()
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w in (1280,390):
            ctx=await ctx_for(b,w,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
            # C-07
            await go(pg,"/coordenacao/relatorios/?j=helena-v"); t=await pg.locator(".lk-doc-head").first.inner_text()
            ok("Professor autor: Autoria não informada" in t, f"{w} 1/5 C-07: relatório sem autor (com versão anterior) mostra 'Autoria não informada'")
            ok("Professor autor: Prof." not in t, f"{w} 1 C-07: titular atual não aparece como autor")
            await go(pg,"/coordenacao/relatorios/?j=bruno-v"); t=await pg.locator(".lk-doc-head").first.inner_text()
            ok("Professor autor: Profª Clara Antunes" in t, f"{w} 2/3 C-07: autora registrada (Clara) mantida após a troca para André")
            # C-08 Evolução
            await go(pg,"/coordenacao/nivelamento/?j=lia-t"); head=await pg.locator(".lk-doc-head").first.inner_text(); main_t=await pg.locator("main").inner_text()
            ok("Docente autor" not in head and "Professor titular atual: Profª Juliana Meireles" in head, f"{w} 4/6 C-08: cabeçalho mostra o titular atual, sem 'Docente autor' para o conjunto")
            obs=await pg.locator(".misa-observation").all_inner_texts()
            ok(any("Profª Clara Antunes" in o for o in obs), f"{w} 4 C-08: observação da substituta com a autora registrada")
            ok(any("Autoria não informada" in o for o in obs), f"{w} 4 C-08: observação sem autor mostra 'Autoria não informada'")
            ok("Professor responsável" in main_t and "Profª Juliana Meireles" in main_t, f"{w} 6 C-08: titular atual exibido como responsável pela Jornada")
            # C-01
            await go(pg,"/coordenacao/inicio/"); main_t=await pg.locator("main").inner_text()
            if w==1280:
                labels=[x["label"] for x in await att_items(pg)]
                ok(not [l for l in labels if l.startswith("Docente:")], f"{w} C-01: sem rótulo único 'Docente' ({len(labels)} itens)")
                ok(any(l.startswith("Pedido de: ") for l in labels), f"{w} C-01: pedido com 'Pedido de'")
                ok("Autor: Autoria não informada" in labels and "Autor: Profª Clara Antunes" in labels, f"{w} 1/2 C-01: relatórios com 'Autor' e sem titular presumido")
                ok(any(l.startswith("Professor titular: ") for l in labels), f"{w} 6 C-01: Singular com 'Professor titular'")
                ok(any(l.startswith("Registrado por: ") for l in labels), f"{w} C-01: inconsistência com 'Registrado por'")
            else:
                ok("Autoria não informada" in main_t, f"{w} C-01 móvel: relatório sem autor mostra 'Autoria não informada'")
            s=await st(pg)
            ok(s["professor"]["reports"]==S["professor"]["reports"] and s["professor"]["approved"]["evolution"]==S["professor"]["approved"]["evolution"], f"{w} 7: relatórios e observações inalterados no estado")
            ok(s["coordination"]["teachers"]==S["coordination"]["teachers"], f"{w} 6/7: titularidades inalteradas")
            await ctx.close()
        await b.close()
    fim(errs)
asyncio.run(main())
