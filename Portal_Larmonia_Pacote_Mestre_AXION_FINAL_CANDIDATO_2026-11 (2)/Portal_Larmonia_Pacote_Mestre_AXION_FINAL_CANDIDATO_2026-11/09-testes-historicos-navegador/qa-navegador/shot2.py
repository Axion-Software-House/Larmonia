import sys, asyncio, json
from playwright.async_api import async_playwright
url, out, widths = sys.argv[1], sys.argv[2], [int(w) for w in sys.argv[3].split(',')]
seed = sys.argv[4] if len(sys.argv)>4 and sys.argv[4] != '-' else None
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in widths:
            ctx = await b.new_context(viewport={'width': w, 'height': 844 if w <= 850 else 900})
            if seed:
                await ctx.add_init_script("try{sessionStorage.setItem('larmonia-integrated-v1', %s)}catch(e){}" % json.dumps(open(seed).read()))
            pg = await ctx.new_page(); errs=[]
            pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
            await pg.goto(url, wait_until='networkidle'); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(500)
            m = await pg.evaluate("({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: document.documentElement.scrollHeight})")
            print(w, m, errs[:3])
            await pg.screenshot(path=f'{out}-{w}.png', full_page=True); await ctx.close()
        await b.close()
asyncio.run(main())
