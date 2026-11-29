"""Etapa B2 · B2.2 · acessibilidade das telas com encaminhamento (axe-core WCAG 2.0/2.1 A e AA, títulos, teclado, foco).
Semente: ../qa-state-c14.json com encaminhamentos fictícios nas cinco situações, montados só em memória.
Uso: python3 a11y_b2_2.py <url> <axe.min.js> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B, AXEF = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "..", "qa-state-c14.json"))); AXE = open(AXEF).read()
def ev(i, t, origin, text=None, **k):
    e = {"id": f"e{i}", "type": t, "at": f"2026-09-1{i}T12:00:00Z", "author": "Coordenação" if origin == "coordenacao" else "Priscilla · Direção (demonstração)", "origin": origin}
    if text: e["text"] = text
    e.update(k); return e
def fw(n, sid, person, events):
    d = {"decisionVersion": 1, "request": "Providência fictícia de teste " + n, "responsible": "Coordenação Pedagógica", "due": "2026-10-15"}
    return {"id": "fw-" + n, "supportId": sid, "person": person, "decisionKey": "decision:" + sid, **d, "origin": "direcao", "events": [ev(1, "envio", "direcao", **d)] + events}
S["forwardings"] = [
    fw("enviado", "stitch-s1", "helena-v", []),
    fw("recebido", "stitch-s4", "ana-v", [ev(2, "recebimento", "coordenacao")]),
    fw("andamento", "stitch-s2", "bruno-v", [ev(2, "recebimento", "coordenacao"), ev(3, "providencia", "coordenacao", "Reunião marcada.")]),
    fw("devolvido", "stitch-s5", "davi-v", [ev(2, "recebimento", "coordenacao"), ev(3, "devolucao", "coordenacao", "Depende de horário.")]),
    fw("concluido", "stitch-s6", "caio-g", [ev(2, "recebimento", "coordenacao"), ev(3, "conclusao", "coordenacao", "Feito.")]),
]
ROUTES = {"C-01": "/coordenacao/inicio/", "C-02": "/coordenacao/pedidos/",
          "C-03 enviado": "/coordenacao/pedido/?j=helena-v&s=stitch-s1", "C-03 recebido": "/coordenacao/pedido/?j=ana-v&s=stitch-s4",
          "C-03 andamento": "/coordenacao/pedido/?j=bruno-v&s=stitch-s2", "C-03 devolvido": "/coordenacao/pedido/?j=davi-v&s=stitch-s5",
          "C-03 concluido": "/coordenacao/pedido/?j=caio-g&s=stitch-s6", "C-03 Direção atuando": "/coordenacao/pedido/?j=helena-v&s=stitch-s1&acting=direcao",
          "D-01": "/direcao/d-01/", "D-02 devolvido": "/direcao/d-02/?s=stitch-s5", "D-02 andamento": "/direcao/d-02/?s=stitch-s2", "D-04": "/direcao/d-04/"}
FOCUS = """() => { const e = document.activeElement; if (!e) return null; const s = getComputedStyle(e);
  return {txt: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40), ring: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'} }"""
R = []; RES = []
def ok(c, m): R.append(bool(c)); print(("PASS " if c else "FAIL ") + m, flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            for k, r in ROUTES.items():
                x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844})
                await x.add_init_script("try{if(!sessionStorage.getItem('s')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('s','1')}}catch(e){}" % json.dumps(json.dumps(S)))
                pg = await x.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(B + r, wait_until="networkidle"); await pg.wait_for_timeout(400)
                await pg.add_script_tag(content=AXE)
                v = await pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>({id:v.id,n:v.nodes.length,alvos:v.nodes.map(n=>n.target.join(' ')).slice(0,5)})))")
                heads = await pg.evaluate("[...document.querySelectorAll('h1,h2,h3,h4')].filter(h=>h.offsetParent).map(h=>Number(h.tagName[1]))")
                jumps = [f"h{a}→h{c}" for a, c in zip(heads, heads[1:]) if c > a + 1]
                hscroll = await pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                rec = {"tela": k, "w": w, "axe": v, "saltos": jumps, "rolagem_horizontal": hscroll, "erros": errs}
                ok(not v, f"{w} {k}: axe sem violações {[(a['id'], a['n']) for a in v]}")
                ok(not jumps and not hscroll and not errs, f"{w} {k}: títulos sem salto, sem rolagem horizontal, sem erros")
                if k == "C-03 enviado":
                    btn = pg.locator("section.lf-card:visible").get_by_role("button", name="Confirmar recebimento")
                    found = None
                    for _ in range(80):
                        await pg.keyboard.press("Tab"); f = await pg.evaluate(FOCUS)
                        if f and f["txt"].endswith("Confirmar recebimento"): found = f; break
                    ok(found and found["ring"], f"{w} C-03: 'Confirmar recebimento' alcançado por Tab, com indicador de foco")
                    await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
                    inside = await pg.evaluate("!!document.activeElement.closest('dialog[open]')")
                    ok(inside, f"{w} C-03: conferência abre com o foco dentro do diálogo")
                    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
                    back = await pg.evaluate(FOCUS)
                    ok(back and "Confirmar recebimento" in back["txt"], f"{w} C-03: Esc fecha e devolve o foco ao botão")
                    st = json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
                    ok(len(st["forwardings"][0]["events"]) == 1, f"{w} C-03: fechar a conferência não confirma")
                if k == "C-03 recebido":
                    lab = await pg.evaluate("""()=>[...document.querySelectorAll('section.lf-card select, section.lf-card textarea')].filter(e=>e.offsetParent).map(e=>!!(e.labels&&e.labels.length&&e.labels[0].innerText.trim()))""")
                    ok(lab and all(lab), f"{w} C-03: campos do registro com rótulo associado")
                RES.append(rec); await x.close()
        await b.close()
    if OUT: json.dump(RES, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
