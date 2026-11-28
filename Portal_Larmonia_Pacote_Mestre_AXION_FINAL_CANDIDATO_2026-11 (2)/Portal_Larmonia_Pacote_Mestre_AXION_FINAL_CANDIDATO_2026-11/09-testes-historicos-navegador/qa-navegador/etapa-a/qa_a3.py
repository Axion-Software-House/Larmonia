"""Etapa A · A3: na D-01, ciclo de relatório semestral mostra "X de Y aprovadas"; demais ciclos mantêm "concluídas".
Cenários: relatório aprovado e não entregue (conta); relatório entregue e não aprovado (não conta); ciclo de mapa; contagens."""
import asyncio, re, copy
from playwright.async_api import async_playwright
from ea_lib import *
async def cycle_line(pg, name):
    return await pg.evaluate("n=>{const li=[...document.querySelectorAll('.di-timeline li')].find(l=>l.querySelector('strong')?.innerText.trim()===n);return li?li.innerText:''}", name)
async def main():
    errs=[]; S=c14()
    rel=next(c for c in S["coordination"]["cycles"] if c["kind"]=="Relatório semestral")
    niv=next(c for c in S["coordination"]["cycles"] if c["kind"]=="Revisão do mapa")
    pids=[t["pid"] for t in rel["tasks"]]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w in (1280,390):
            ctx=await ctx_for(b,w,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
            await go(pg,"/direcao/d-01/")
            t0=await cycle_line(pg, rel["name"]); m0=re.search(r"(\d+) de (\d+) (\w+)", t0)
            ok(m0 and m0.group(3)=="aprovadas" and int(m0.group(2))==len(pids), f"{w}: relatório semestral em 'aprovadas' com total {len(pids)} ({t0.strip()[-40:]})")
            tn=await cycle_line(pg, niv["name"]); mn=re.search(r"(\d+) de (\d+) (\w+)", tn)
            ok(mn and mn.group(3)=="concluídas", f"{w}: ciclo de mapa mantém 'concluídas' ({tn.strip()[-40:]})")
            base_n=int(m0.group(1)) if m0 else -1
            # aprovado e não entregue: passa a contar
            target=next(pid for pid in pids if S["professor"]["reports"].get(pid,{}).get("state")!="Aprovado")
            S2=copy.deepcopy(S); r=S2["professor"]["reports"].setdefault(target,{}); r["state"]="Aprovado"; r["deliveries"]=[]
            # entregue e não aprovado: não conta
            other=next(pid for pid in pids if pid!=target and S2["professor"]["reports"].get(pid,{}).get("state") not in ("Aprovado",None))
            r2=S2["professor"]["reports"][other]; r2["state"]="Em análise"; r2["deliveries"]=[{"result":"Entregue","version":r2.get("version"),"at":"2026-09-13T10:00:00Z"}]
            await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1',s)", json.dumps(S2)); await go(pg,"/direcao/d-01/")
            t1=await cycle_line(pg, rel["name"]); m1=re.search(r"(\d+) de (\d+) (\w+)", t1)
            ok(m1 and int(m1.group(1))==base_n+1 and m1.group(3)=="aprovadas", f"{w}: aprovado sem entrega conta como aprovado ({base_n} → {m1.group(1) if m1 else '?'})")
            ok(m1 and int(m1.group(2))==len(pids), f"{w}: total do ciclo inalterado")
            main_t=await pg.locator("main").inner_text()
            ok("relatórios semestrais" in main_t.lower(), f"{w}: bloco 'Situação dos relatórios semestrais' preservado")
            await ctx.close()
        await b.close()
    fim(errs)
asyncio.run(main())
