"""B2.8 · capturas dos pontos específicos (P-13, P-03, C-11, D-04) sobre o estado final do qa_b2_8, sem alterar nada.
Uso: python3 capturas_pontos_b2_8.py <url> <estado_final.json> <saida>"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, EST, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; os.makedirs(OUT, exist_ok=True)
S = json.load(open(EST))["estado"]
SID = [x["id"] for x in S["supports"] if x["person"] == "ana-v" and x["kind"] == "Dificuldade recorrente"][-1]
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(S))
PAGES = [("p13_ana", "/professor/historico/?j=ana-v"), ("p03_luiza", "/professor/jornada/?j=luiza-b"),
         ("c11_ana", "/coordenacao/singular/?j=ana-v"), ("d04", "/direcao/d-04/"),
         ("p12_ana", "/professor/orientacoes/"), ("p06_ana", "/professor/apoio/?j=ana-v&s=" + SID),
         ("c03_ana", "/coordenacao/pedido/?j=ana-v&s=" + SID), ("d02_ana", "/direcao/d-02/?s=" + SID),
         ("c11_luiza", "/coordenacao/singular/?j=luiza-b"), ("p13_helena", "/professor/historico/?j=helena-v")]
async def main():
  res = {}
  async with async_playwright() as p:
    b = await p.chromium.launch()
    for w in (1280, 390):
      ctx = await b.new_context(viewport={"width": w, "height": 900 if w > 800 else 844}); await ctx.add_init_script(INIT); pg = await ctx.new_page()
      for name, path in PAGES:
        await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(400)
        await pg.screenshot(path=os.path.join(OUT, f"{name}_{w}.png"), full_page=True)
        h = await pg.evaluate("document.documentElement.scrollHeight")
        res[f"{name}_{w}"] = {"altura": h}
        if name == "p13_ana" and w == 1280:
          card = pg.locator("article, li, section").filter(has_text="Dificuldade recorrente").last
          try:
            await card.screenshot(path=os.path.join(OUT, "p13_cartao_dificuldade_1280.png")); res["p13_cartao"] = await card.inner_text()
          except Exception as e: res["p13_cartao_erro"] = str(e)
        if name == "c11_ana":
          try: res[f"c11_historico_{w}"] = (await pg.locator("#lg-history-body").inner_text())[:4000]
          except Exception as e: res[f"c11_erro_{w}"] = str(e)
        if name == "p03_luiza" and w == 1280:
          res["p03_texto"] = (await pg.locator("main").inner_text())[:5000]
        if name == "d04" and w == 1280:
          t = await pg.locator("main").inner_text(); res["d04_menciona_singular"] = ("Singular" in t); res["d04_trecho"] = t[:3000]
      await ctx.close()
    await b.close()
  json.dump(res, open(os.path.join(OUT, "capturas_pontos.json"), "w"), ensure_ascii=False, indent=1)
asyncio.run(main())
