import sys, asyncio, json
from playwright.async_api import async_playwright
url,out,w=sys.argv[1],sys.argv[2],int(sys.argv[3])
seed=open('qa-state-stitch-c.json').read(); draft=open('qa-draft-stitch-c03.json').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':w,'height':844 if w<=850 else 900},device_scale_factor=2)
    await ctx.add_init_script("try{sessionStorage.setItem('larmonia-integrated-v1',%s);sessionStorage.setItem('larmonia-next-draft:decision-stitch-s1',%s)}catch(e){}"%(json.dumps(seed),json.dumps(draft)))
    pg=await ctx.new_page(); await pg.goto(url,wait_until='networkidle'); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(600)
    print(w,await pg.evaluate("[document.documentElement.scrollWidth,document.documentElement.scrollHeight]"))
    await pg.screenshot(path=out,full_page=True); await b.close()
asyncio.run(main())
