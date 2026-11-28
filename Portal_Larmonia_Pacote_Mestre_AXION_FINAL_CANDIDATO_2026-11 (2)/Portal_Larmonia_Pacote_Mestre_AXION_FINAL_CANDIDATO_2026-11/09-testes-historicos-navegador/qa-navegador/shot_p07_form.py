import sys, asyncio, json
from playwright.async_api import async_playwright
out,w=sys.argv[1],int(sys.argv[2])
seed=open('qa-state-c12.json').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':w,'height':844 if w<=850 else 900},device_scale_factor=2)
    await ctx.add_init_script("try{sessionStorage.setItem('larmonia-integrated-v1',%s)}catch(e){}"%json.dumps(seed))
    pg=await ctx.new_page(); await pg.goto("http://localhost:4180/nova/professor/experiencias/?j=bento-im",wait_until='networkidle')
    await pg.get_by_role("button", name="Indicar Bento para o Recital").click(); await pg.wait_for_timeout(600)
    print(w,await pg.evaluate("document.documentElement.scrollWidth"))
    await pg.locator("#exp-form").screenshot(path=out); await b.close()
asyncio.run(main())
