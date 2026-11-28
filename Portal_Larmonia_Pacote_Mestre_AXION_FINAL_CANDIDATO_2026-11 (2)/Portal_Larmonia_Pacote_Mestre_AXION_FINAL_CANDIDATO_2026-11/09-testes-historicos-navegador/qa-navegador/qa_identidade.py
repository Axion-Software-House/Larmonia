"""QA de navegador · Correção 4 (AUD-06): identidade da pessoa por identificador explícito.
Uso (na pasta qa-navegador): python3 qa_identidade.py [base_url] [rotulo]
Padrão: http://localhost:4180/nova qa. Saída: identidade-saida/<rotulo>/.
A base de demonstração tem um só par de Jornadas da mesma pessoa (Helena · Violino e
Helena · Canto, mesmo personRef; Canto é de outra carteira) e nenhum homônimo. Os cenários
com homônimos e com duas Jornadas da carteira são cobertos por tools/verify_identity.cjs
(P-13 renderizada com Jornadas fictícias em memória), sem alterar dados.
Aqui: P-13 de todas as Jornadas da carteira, C-05 por pessoa e C-14 com a troca de Helena
(semente c14), a 1280 e 390 px."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
TAG = sys.argv[2] if len(sys.argv) > 2 else "qa"
HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.environ.get("LEGACY_FIXTURE") or os.path.join(HERE, "..", "codigo", "src", "data", "legacy-v18.json")
OUT = os.path.join(HERE, "identidade-saida", TAG); os.makedirs(OUT, exist_ok=True)
R = []; LOG = []
def ok(c, m): R.append(bool(c)); LOG.append(("PASS " if c else "FAIL ") + m); print(LOG[-1])
FIXTURE = json.load(open(FIX))
JOURNEYS = [p["id"] for p in FIXTURE["people"] if not p.get("other")]
NAME = {p["id"]: p["name"] for p in FIXTURE["people"]}

async def ctx(b, st, w):
    x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
    if st is not None:
        await x.add_init_script("try{if(!sessionStorage.getItem('qa-id')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-id','1')}}catch(e){}" % json.dumps(json.dumps(st)))
    pg = await x.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    return x, pg, errs
async def go(pg, path, name, w, shot=True):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
    t = re.sub(r"\s+", " ", await pg.locator("main").inner_text())
    sw = await pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
    ok(sw[0] <= sw[1] + 1, f"{TAG} {w} {name}: sem rolagem horizontal {sw}")
    if shot: await pg.screenshot(path=f"{OUT}/{name}-{w}.png", full_page=True)
    return t

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            # 1) Base: P-13 de cada Jornada da carteira
            x, pg, errs = await ctx(b, None, w)
            for j in JOURNEYS:
                t = await go(pg, f"/professor/historico/?j={j}", f"P-13-{j}", w, shot=j in ("helena-v", "bruno-v"))
                n = await pg.locator(".lp-tl-switch").count()
                ok(n == 0, f"{TAG} {w} P-13 {j}: sem 'Outra jornada desta pessoa' (nenhum par da mesma pessoa na carteira)")
                ok(NAME[j] in await pg.locator("h1").inner_text(), f"{TAG} {w} P-13 {j}: a Jornada aberta é a da pessoa pedida")
            # 2) C-05 por pessoa: vínculo explícito Helena · Violino e Helena · Canto
            t = await go(pg, "/coordenacao/jornada/?a=pessoa-demo-helena-duarte", "C-05-pessoa-helena", w)
            ok("Violino" in t and "Canto" in t, f"{TAG} {w} C-05: as duas Jornadas da mesma pessoa (personRef)")
            await go(pg, "/coordenacao/jornada/?a=jornada:caio-g", "C-05-pessoa-caio", w, shot=False)
            d = re.sub(r"\s+", " ", await pg.locator(".lr-detail").first.inner_text())
            ok("Caio" in d and "1 Jornada Musical" in d, f"{TAG} {w} C-05: Jornada sem personRef fica sozinha")
            d = re.sub(r"\s+", " ", await (await go(pg, "/coordenacao/jornada/?a=pessoa-demo-helena-duarte", "x", w, shot=False) and pg.locator(".lr-detail").first).inner_text())
            ok("2 Jornadas Musicais" in d, f"{TAG} {w} C-05: pessoa com personRef tem 2 Jornadas no detalhe")
            ok(not errs, f"{TAG} {w} base: sem erros de página {errs[:1]}")
            await x.close()
            # 3) Semente c14: Violino transferido ao Prof. Rafael (qa-t0); Canto de outra carteira
            s14 = json.load(open(os.path.join(HERE, "qa-state-c14.json")))
            x, pg, errs = await ctx(b, s14, w)
            t = await go(pg, "/coordenacao/jornada/?a=pessoa-demo-helena-duarte", "C-05-pessoa-helena-c14", w)
            ok("Violino" in t and "Canto" in t and "Rafael" in t, f"{TAG} {w} C-05: vínculo mantido depois da troca de Violino; titular de Violino pela regra única")
            t = await go(pg, "/coordenacao/jornada/?j=helena-c", "C-05-helena-canto-c14", w, shot=False)
            ok("Rafael" not in t.split("Registros da jornada")[0], f"{TAG} {w} C-05: troca em Violino não muda o professor de Canto")
            t = await go(pg, "/professor/historico/?j=helena-v", "P-13-helena-c14", w)
            ok(await pg.locator(".lp-tl-switch").count() == 0 and "Canto" not in t.split("Linha do tempo")[0][:400], f"{TAG} {w} P-13 (c14): Canto de outra carteira não aparece como Jornada da carteira")
            t = await go(pg, "/coordenacao/transicoes/?j=helena-v", "C-14-helena-c14", w)
            ok("Rafael" in t, f"{TAG} {w} C-14: transferência de Violino íntegra")
            t = await go(pg, "/coordenacao/professores/", "C-04-c14", w)
            ok(not errs, f"{TAG} {w} c14: sem erros de página {errs[:1]}")
            await x.close()
        await b.close()
    open(os.path.join(OUT, "resultado.txt"), "w").write("\n".join(LOG) + f"\n{sum(R)} / {len(R)}\n")
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
