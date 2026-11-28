"""B2.8 · análise da falha histórica do qa_p04_06 (sem alterar o teste): repete os passos até a verificação "P-04 shows
correction mode" e registra o texto do elemento (DOM), o texto exibido (innerText) e o text-transform aplicado.
Uso: python3 analise_qa_p04_06.py <url> [saida.png]"""
import asyncio, json, sys
from playwright.async_api import async_playwright
B = sys.argv[1]; SHOT = sys.argv[2] if len(sys.argv) > 2 else None
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width':1280,'height':900}); pg = await ctx.new_page()
    await pg.goto(B+"/professor/registro/?j=helena-v&o=p-a1"); await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(300)
    before = await pg.locator(".lp-rec-kicker").evaluate("e=>({dom:e.textContent.trim(), exibido:e.innerText, transform:getComputedStyle(e).textTransform})")
    await pg.get_by_label("Foco da aula").fill("Condução do arco no trecho de transição")
    await pg.get_by_label("O que foi trabalhado?").fill("Retomou o trecho após demonstração e redução do andamento.")
    await pg.locator(".lp-choice-option", has_text="Presente").click()
    await pg.get_by_label("Observação do encontro").fill("Manteve a pulsação nas frases curtas.")
    await pg.get_by_role("button", name="Conferir e concluir registro").click()
    dlg = pg.locator("dialog[open]"); await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(400)
    after = await pg.locator(".lp-rec-kicker").evaluate("e=>({dom:e.textContent.trim(), exibido:e.innerText, transform:getComputedStyle(e).textTransform, classe:e.className})")
    st = json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
    les = [l for l in st['lessons'] if l['occurrence']=='p-a1']
    print(json.dumps({"antes_de_salvar": before, "depois_de_salvar": after, "versao_gravada": les[0]['version'] if les else None,
        "verificacao_original": '"versão 2" in innerText', "resultado_original": "versão 2" in after["exibido"],
        "texto_do_dom_contem": "versão 2" in after["dom"], "painel_versoes": await pg.locator("text=Versões deste registro").count()}, ensure_ascii=False, indent=1))
    if SHOT: await pg.locator(".lp-rec-kicker").screenshot(path=SHOT)
    await b.close()
asyncio.run(main())
