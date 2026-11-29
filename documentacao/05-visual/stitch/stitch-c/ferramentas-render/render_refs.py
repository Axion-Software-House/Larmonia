import asyncio, os, sys
from playwright.async_api import async_playwright
names=sys.argv[1].split(',')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for n in names:
      w=1280 if n.endswith('_desktop') else 390
      ctx=await b.new_context(viewport={'width':w,'height':900 if w>850 else 844}); pg=await ctx.new_page()
      await pg.goto(f'http://localhost:4191/{n}/page.html', wait_until='networkidle'); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(300)
      await pg.screenshot(path=f'/home/claude/work/refC/{n}-{w}.png', full_page=True)
      t=await pg.evaluate('document.body.innerText'); open(f'/home/claude/work/refC/{n}.txt','w').write(t)
      print(n,w,await pg.evaluate('document.documentElement.scrollHeight'))
      await ctx.close()
    await b.close()
asyncio.run(main())
