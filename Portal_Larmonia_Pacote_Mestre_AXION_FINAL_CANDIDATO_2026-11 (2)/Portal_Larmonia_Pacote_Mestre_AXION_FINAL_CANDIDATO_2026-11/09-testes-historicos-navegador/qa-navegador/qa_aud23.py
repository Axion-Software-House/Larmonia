"""QA específico do AUD-23 (exportação integral da sessão).
Uso (nesta pasta): python3 qa_aud23.py [base_url] [rotulo]   (padrão: http://localhost:4180/nova qa)
Semente fictícia qa-state-c14.json com marcadores restritos (Singular, D-03) e uma
justificativa interna de apoio adicionada nesta sessão isolada.
Verifica em cada rota (1280 e 390 px): a faixa "Versão de teste" abre, não existe
ação "Exportar registros", nenhum download é disparado ao acionar os controles da
faixa, a troca de área e o catálogo continuam presentes; e que o texto do Portal
não orienta mais a usar a exportação. Capturas da faixa aberta em P-01, C-11, D-03."""
import asyncio, json, sys, os
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"; TAG = sys.argv[2] if len(sys.argv) > 2 else "qa"
OUT = "aud23-saida"; [os.makedirs(f"{OUT}/{d}", exist_ok=True) for d in ("capturas", "resultados")]
SEED = json.loads(open(sys.argv[3] if len(sys.argv) > 3 else "qa-state-c14.json").read())
# justificativa interna fictícia (apoio) para o teste E
sup = SEED.get("supports") or []
if sup and isinstance(sup[0], dict):
    sup[0].setdefault("log", []).append({"kind": "decision-record", "internal": True, "text": "JUSTIFICATIVA INTERNA QA AUD23",
        "author": "Coordenação", "at": "2026-09-14T10:00:00Z", "decision": "Orientar o professor"})
SJ = json.dumps(SEED, ensure_ascii=False)
MARK = ["BARREIRA RESTRITA", "COMUNICACAO FAMILIA RESTRITA", "DECISAO CONJUNTA RESTRITA", "JUSTIFICATIVA RESTRITA DIRECAO", "JUSTIFICATIVA INTERNA QA AUD23"]
ROUTES = {
 "P-01": "/professor/inicio/", "P-03": "/professor/jornada/?j=helena-v", "P-07": "/professor/experiencias/?j=helena-v",
 "P-11": "/professor/pendencias/", "P-13": "/professor/historico/?j=helena-v", "P-19": "/professor/planejamento/?j=helena-v",
 "C-01": "/coordenacao/inicio/", "C-03": "/coordenacao/pedido/", "C-11": "/coordenacao/singular/?j=helena-v", "C-14": "/coordenacao/transicoes/",
 "D-01": "/direcao/d-01/", "D-03": "/direcao/d-03/", "D-04": "/direcao/d-04/",
 "A-01": "/atendimento/a-01/", "T-01": "/tecnico/t-01/", "T-04": "/tecnico/t-04/", "F-01": "/formacao/", "F-11": "/formacao/f-11/",
 "S-01": "/compartilhado/s-01/", "S-04": "/compartilhado/s-04/", "S-11": "/compartilhado/s-11/",
 "C-01-acting": "/coordenacao/inicio/?acting=direcao",
}
SHOTS = {"P-01", "C-11", "D-03"}
R = []
def ok(c, m): R.append(bool(c)); print(("PASS " if c else "FAIL ") + m)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            x = await b.new_context(accept_downloads=True, viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
            await x.add_init_script("try{if(!sessionStorage.getItem('q23')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('q23','1')}}catch(e){}" % json.dumps(SJ))
            pg = await x.new_page(); downloads = []
            pg.on("download", lambda d: downloads.append(d))
            errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            for k, path in ROUTES.items():
                await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
                strip = pg.locator("details.preview-note")
                if await strip.count() == 0:
                    body = await pg.locator("body").inner_text()
                    ok("Exportar registros" not in body, f"{TAG} {w} {k}: tela sem faixa de teste e sem 'Exportar registros'")
                    continue
                await strip.locator("> summary").click(); await pg.wait_for_timeout(150)
                inner = await strip.inner_text()
                exp = await pg.get_by_role("button", name="Exportar registros").count() + await pg.get_by_text("Exportar registros", exact=True).count()
                ok(exp == 0, f"{TAG} {w} {k}: sem ação 'Exportar registros' ({exp})")
                ok("Ver " in inner and "Catálogo de telas" in inner, f"{TAG} {w} {k}: troca de área e catálogo presentes")
                n0 = len(downloads)
                for bt in await strip.locator("button").all():
                    if await bt.is_visible():
                        await bt.click(); await pg.wait_for_timeout(250)
                ok(len(downloads) == n0, f"{TAG} {w} {k}: nenhum controle da faixa dispara download")
                if k in SHOTS:
                    await strip.scroll_into_view_if_needed()
                    await strip.screenshot(path=f"{OUT}/capturas/{TAG}-faixa-{k}-{w}.png")
            # navegação pela faixa: troca de área a partir de P-01
            await pg.goto(B + "/professor/inicio/"); await pg.wait_for_load_state("networkidle")
            await pg.locator("details.preview-note > summary").click()
            await pg.locator("details.preview-note a", has_text="Ver ").first.click(); await pg.wait_for_load_state("networkidle")
            ok("/nova/" in pg.url, f"{TAG} {w}: link de troca de área navega ({pg.url.split('/nova')[-1]})")
            # T-04 não orienta mais a exportar
            await pg.goto(B + "/tecnico/t-04/"); await pg.wait_for_load_state("networkidle")
            t4 = await pg.locator("main").inner_text()
            ok("Exportar registros" not in t4, f"{TAG} {w}: T-04 não orienta a usar 'Exportar registros'")
            # sessão continua contendo os restritos (sem segurança declarada) e nenhum download ocorreu
            raw = await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or ""
            ok(all(m in raw for m in MARK), f"{TAG} {w}: semente com os 5 marcadores restritos carregada (sessão não é protegida)")
            ok(len(downloads) == 0, f"{TAG} {w}: nenhum download em toda a navegação ({len(downloads)})")
            ok(not errs, f"{TAG} {w}: sem erros de página {errs[:1]}")
            await x.close()
        await b.close()
    json.dump(R, open(f"{OUT}/resultados/qa_aud23-{TAG}.json", "w"))
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
