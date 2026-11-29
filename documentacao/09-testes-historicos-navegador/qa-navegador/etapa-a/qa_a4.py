"""Etapa A · A4: acessibilidade localizada, sem mudança de desenho.
9.1 D-03 sem salto de títulos (h1 → h2 → h3), inclusive o título oculto do panorama;
9.2 busca da D-02, D-03 e D-04: foco por teclado com indicador ≥ 2 px no contêiner, e nada fora do foco;
9.3 P-08: todo aria-controls aponta para elemento existente;
9.4 C-06: lista de definição válida (filhos de dl só dt/dd dentro de div) e números do quadro preservados;
9.5 contraste ≥ 4,5:1 nos textos identificados (cor e fundo calculados no navegador)."""
import asyncio, re
from playwright.async_api import async_playwright
from ea_lib import *
LUM = """(el)=>{const p=c=>{const m=c.match(/[\\d.]+/g).map(Number);return m};
 const L=c=>{const [r,g,b]=p(c);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)};
 const mix=(top,bot)=>{const t=p(top),b=p(bot);const a=t.length>3?t[3]:1;return `rgb(${t[0]*a+b[0]*(1-a)},${t[1]*a+b[1]*(1-a)},${t[2]*a+b[2]*(1-a)})`};
 let bg='rgb(255,255,255)';const chain=[];let n=el;while(n&&n.nodeType===1){chain.push(getComputedStyle(n).backgroundColor);n=n.parentElement}
 for(const c of chain.reverse()){const v=p(c);if(v.length>3&&v[3]===0)continue;bg=mix(c,bg)}
 const fg=getComputedStyle(el).color;const a=L(fg),b=L(bg);return {fg,bg,ratio:Math.round(((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05))*100)/100}}"""
TEXTS={"/coordenacao/inicio/":[".ds-nav-group > p",".lc-mark-day:not(.is-today) small",".lc-period small",".lc-cycle-kind",".lc-principle-count",".lc-foot > span:last-child"],
       "/professor/alunos/":[".lp-roster-issue"],"/coordenacao/inconsistencias/":[".lr-tag.tone-neutral"],"/coordenacao/experiencias/":[".lr-tag.tone-neutral"],
       "/coordenacao/relatorios/?j=helena-v":[".lk-tabs button[aria-pressed='true'] .tab-count"]}
async def main():
    errs=[]; S=c14()
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w in (1280,390):
            ctx=await ctx_for(b,w,S); pg=await ctx.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
            await go(pg,"/direcao/d-03/")
            heads=await pg.evaluate("[...document.querySelectorAll('main h1,main h2,main h3,main h4')].map(h=>Number(h.tagName[1]))")
            jumps=[f"h{a}→h{c}" for a,c in zip(heads,heads[1:]) if c>a+1]
            ok(not jumps and heads[:1]==[1], f"{w} 9.1 D-03 sem salto de títulos {jumps}")
            hid=await pg.evaluate("(()=>{const h=document.querySelector('.da-cards > h2');if(!h)return null;const r=h.getBoundingClientRect();return {txt:h.textContent,w:r.width,h:r.height,cls:h.className}})()")
            ok(hid and hid["txt"]=="Panorama de concessões" and hid["w"]<=1 and hid["h"]<=1, f"{w} 9.1 D-03 título do panorama presente e visualmente oculto {hid}")
            for path in ("/direcao/d-02/","/direcao/d-03/","/direcao/d-04/"):
                await go(pg,path)
                idle=await pg.evaluate("getComputedStyle(document.querySelector('.dg-search')).outlineStyle")
                await pg.evaluate("document.activeElement&&document.activeElement.blur()")
                reached=False
                for _ in range(60):
                    await pg.keyboard.press("Tab")
                    if await pg.evaluate("!!document.activeElement.closest('.dg-search')"): reached=True; break
                st_=await pg.evaluate("(()=>{const s=getComputedStyle(document.querySelector('.dg-search'));return {o:s.outlineStyle,w:parseFloat(s.outlineWidth),c:s.outlineColor,sh:s.boxShadow}})()")
                ok(reached and st_["o"]=="solid" and st_["w"]>=2, f"{w} 9.2 {path} busca alcançada por Tab com indicador de foco ≥ 2 px {st_}")
                ok(idle=="none", f"{w} 9.2 {path} sem contorno fora do foco ({idle})")
            await go(pg,"/professor/nivelamento/?j=helena-v")
            bad=await pg.evaluate("[...document.querySelectorAll('[aria-controls]')].filter(e=>e.getAttribute('aria-controls').split(/\\s+/).some(id=>!document.getElementById(id))&&e.getAttribute('aria-expanded')!=='false').map(e=>e.className)")
            ok(not bad, f"{w} 9.3 P-08 aria-controls sem referência inexistente {bad}")
            await go(pg,"/coordenacao/ciclos/")
            dl=await pg.evaluate("[...document.querySelectorAll('.lk-board')].map(d=>[...d.children].every(c=>c.tagName==='DIV'&&[...c.children].every(x=>['DT','DD'].includes(x.tagName))))")
            ok(dl and all(dl), f"{w} 9.4 C-06 lista de definição válida {dl}")
            nums=await pg.locator(".lk-board > div").evaluate_all("e=>e.map(x=>[x.dataset.bucket, x.querySelector('dd').textContent])")
            ok(nums and all(re.fullmatch(r"\d+",n) for _,n in nums), f"{w} 9.4 C-06 números do quadro preservados no primeiro dd {nums}")
            for path,sels in TEXTS.items():
                await go(pg,path)
                for sel in sels:
                    els=pg.locator(sel); n=await els.count(); vis=[]
                    for i in range(n):
                        e=els.nth(i)
                        if await e.is_visible(): vis.append(await e.evaluate(LUM))
                    if not vis: continue
                    worst=min(v["ratio"] for v in vis)
                    ok(worst>=4.5, f"{w} 9.5 contraste {path} {sel}: mínimo {worst}:1 ({len(vis)} elementos; {vis[0]['fg']} sobre {vis[0]['bg']})")
            await ctx.close()
        await b.close()
    fim(errs)
asyncio.run(main())
