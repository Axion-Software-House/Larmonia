"""QA de navegador · Correção 3 (AUD-04, AUD-05): referência temporal única.
Uso (na pasta qa-navegador): python3 qa_temporal.py [base_url] [rotulo]
Padrão: http://localhost:4180/nova qa. Saída: temporal-saida/<rotulo>/.
Data de referência do Portal: 14/09/2026. O relógio do navegador de teste é
deslocado para 31/12/2026 (Playwright clock), para provar que nenhum estado
operacional depende dele. Cenários fictícios sobre a base (legacy-v18.json) e
sobre a semente qa-state-c13.json, em sessões isoladas, a 1280 e 390 px."""
import asyncio, json, os, re, sys, copy, datetime
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
TAG = sys.argv[2] if len(sys.argv) > 2 else "qa"
HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.environ.get("LEGACY_FIXTURE") or os.path.join(HERE, "..", "codigo", "src", "data", "legacy-v18.json")
OUT = os.path.join(HERE, "temporal-saida", TAG); os.makedirs(OUT, exist_ok=True)
CLOCK = datetime.datetime(2026, 12, 31, 12, 0, tzinfo=datetime.timezone.utc)
M = "Prof(a) Marina Alves"
R = []; LOG = []
def ok(c, m): R.append(bool(c)); LOG.append(("PASS " if c else "FAIL ") + m); print(LOG[-1])

def base(): return copy.deepcopy(json.load(open(FIX))["integrated"])
def exc(review):
    # Assinatura igual à de domain/closure.ts (exceptionSignature): JSON de [state, reason, duration, review].
    c = {"state": "Não aplicável", "reason": "MOTIVO QA TEMPORAL", "duration": "Temporária", "review": review}
    c["validation"] = {"state": "Validado", "signature": json.dumps([c["state"], c["reason"], c["duration"], c["review"]], ensure_ascii=False, separators=(",", ":")),
                       "author": "Coordenação", "at": "2026-09-05T10:00:00Z", "note": "VALIDACAO QA"}
    return c
def scen_base(review_exc, review_moment, deadlines):
    s = base()
    s["maps"]["bruno-v"] = {"contents": {"0-2-5": exc(review_exc)}, "notes": {}, "reviewed": {}}
    s["moments"]["helena-v"] = {"version": 1, "date": "2026-09-10", "author": M, "values": ["OBJ QA", "", "", "", "", review_moment], "confirmed": True}
    sup = s["supports"][0]
    for i, d in enumerate(deadlines):
        x = copy.deepcopy(sup); x["id"] = f"qa-temporal-{i}"; x["deadline"] = d; x["kind"] = f"Pedido QA prazo {d}"; x["state"] = "Aguardando orientação"; x["nextActor"] = "Ação da coordenação"
        s["supports"].append(x)
    return s

async def ctx(b, st, w):
    x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
    await x.clock.install(time=CLOCK)
    await x.add_init_script("try{if(!sessionStorage.getItem('qa-tmp')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-tmp','1')}}catch(e){}" % json.dumps(json.dumps(st)))
    pg = await x.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    return x, pg, errs
async def go(pg, path, name, w, shot=True):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
    t = re.sub(r"\s+", " ", await pg.locator("main").inner_text())
    sw = await pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
    ok(sw[0] <= sw[1] + 1, f"{TAG} {w} {name}: sem rolagem horizontal {sw}")
    if shot: await pg.screenshot(path=f"{OUT}/{name}-{w}.png", full_page=True)
    return t
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def count(t):
    m = re.search(r"(\d+) pendências?", t); return int(m.group(1)) if m else 0

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            # ---- Cenários 1 a 4 (base): exceção futura x vencida, Momento Atual, prazos
            for label, rex in [("futura", "2026-10-01"), ("vencida", "2026-09-10")]:
                s0 = scen_base(rex, "2026-10-15", ["2026-09-20", "2026-09-10"])
                x, pg, errs = await ctx(b, s0, w)
                ok(await pg.evaluate("new Date().toISOString().slice(0,10)") == "2026-12-31", f"{TAG} {w} {label}: relógio do navegador em 31/12/2026 (controle)")
                p01 = await go(pg, "/professor/inicio/", f"{label}-P-01", w)
                p11 = await go(pg, "/professor/pendencias/", f"{label}-P-11", w)
                ok(count(p01) == count(p11), f"{TAG} {w} {label}: P-01 e P-11 com a mesma contagem ({count(p01)}/{count(p11)})")
                c01 = await go(pg, "/coordenacao/inicio/", f"{label}-C-01", w)
                ok("14 de setembro" in c01, f"{TAG} {w} {label}: C-01 apresenta a data de referência")
                c08 = await go(pg, "/coordenacao/nivelamento/?j=bruno-v", f"{label}-C-08", w)
                st08 = await pg.locator(".ln-exception[data-exception='0-2-5']").get_attribute("data-status")
                await pg.goto(B + "/professor/nivelamento/?j=bruno-v"); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
                await pg.get_by_role("button", name=re.compile("Conteúdo Técnico")).first.click(); await pg.wait_for_timeout(200)
                await pg.get_by_role("button", name=re.compile(r"N[íÍ]vel 1", re.I)).first.click(); await pg.wait_for_timeout(250)
                await pg.screenshot(path=f"{OUT}/{label}-P-08-{w}.png", full_page=True)
                st_p08 = [x.strip() for x in await pg.locator(".lp-map-exception-status").all_inner_texts()]
                exp = "Revisão vencida" if label == "vencida" else "Validado"
                ok(st08 == exp, f"{TAG} {w} {label}: C-08 exceção de Bruno = {st08} (esperado {exp})")
                ok(any(x.startswith(exp) for x in st_p08), f"{TAG} {w} {label}: P-08 exceção de Bruno = {st_p08}")
                has = "Revisar exceção do mapa" in p11 and "Bruno" in p11
                ok(has == (label == "vencida"), f"{TAG} {w} {label}: P-11 pendência de exceção só quando vencida ({has})")
                ok(("Revisar exceção do mapa" in p01) == (label == "vencida") or count(p01) > 3, f"{TAG} {w} {label}: P-01 coerente com a P-11")
                # C-02: prazos pela referência
                c02 = await go(pg, "/coordenacao/pedidos/", f"{label}-C-02", w)
                rows = [re.sub(r"\s+", " ", r) for r in await pg.locator(".lq-deadline").all_inner_texts()]
                ok(not any("Vencido" in r and "20 set" in r for r in rows), f"{TAG} {w} {label}: C-02 prazo 20/09 não vencido em 14/09")
                ok(any("Vencido" in r and "10 set" in r for r in rows), f"{TAG} {w} {label}: C-02 prazo 10/09 vencido em 14/09")
                # AUD-04: navegar na Agenda não cria pendência
                ok("Revisar Momento Atual" not in p11, f"{TAG} {w} {label}: Momento com revisão em 15/10 sem pendência em 14/09")
                await pg.goto(B + "/professor/agenda/"); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
                di = pg.locator("input[type=date]")
                if await di.count() and await di.first.is_visible():
                    await di.first.fill("2026-11-23")
                else:
                    cur = await st(pg); cur["professor"]["date"] = "2026-11-23"
                    await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(cur))
                await pg.wait_for_timeout(300)
                ok((await st(pg))["professor"]["date"] == "2026-11-23", f"{TAG} {w} {label}: Agenda consultando 23/11/2026")
                p11b = await go(pg, "/professor/pendencias/", f"{label}-P-11-apos-agenda", w)
                p01b = await go(pg, "/professor/inicio/", f"{label}-P-01-apos-agenda", w, shot=False)
                ok("Revisar Momento Atual" not in p11b and count(p11b) == count(p11), f"{TAG} {w} {label}: AUD-04 P-11 igual depois de consultar 23/11 ({count(p11)}→{count(p11b)})")
                ok(count(p01b) == count(p01) and "Revisar Momento Atual" not in p01b, f"{TAG} {w} {label}: AUD-04 P-01 igual depois de consultar 23/11")
                p05 = await go(pg, "/professor/momento/?j=helena-v", f"{label}-P-05", w, shot=False)
                c01b = await go(pg, "/coordenacao/inicio/", f"{label}-C-01-apos-agenda", w, shot=False)
                ok("14 de setembro" in c01b, f"{TAG} {w} {label}: C-01 continua em 14/09 depois da Agenda")
                # preservação: navegação não reescreve registros
                cur = await st(pg)
                keys = ("lessons", "supports", "moments", "momentHistory", "maps", "indications", "inconsistencies")
                ok(all(cur.get(k) == s0.get(k) for k in keys), f"{TAG} {w} {label}: registros e datas originais preservados")
                ok(not errs, f"{TAG} {w} {label}: sem erros de página {errs[:1]}")
                await x.close()
            # ---- Cenários 5, 6 e 10 (semente c13): oferta futura x passada, carimbo real
            s13 = json.load(open(os.path.join(HERE, "qa-state-c13.json")))
            x, pg, errs = await ctx(b, s13, w)
            t = await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas", "C-13-oferta-0310", w)
            ok("Registro de presença disponível após a data" in t and await pg.locator(".le-attendance").count() == 0, f"{TAG} {w}: C-13 oferta de 03/10 sem registro de presença em 14/09")
            mg = pg.locator("#le-manage"); await mg.locator("summary").click(); await pg.wait_for_timeout(200)
            f = mg.locator("form")
            await f.locator('label.field:has(> span:text-is("Situação da oferta")) select').select_option("Realizada")
            await f.locator('label.field:has(> span:text-is("Síntese / motivo")) :is(textarea, input)').fill("TENTATIVA QA ANTECIPADA")
            await f.get_by_role("button", name=re.compile("Conferir")).last.click(); await pg.wait_for_timeout(300)
            dlg = pg.locator("dialog[open]")
            if await dlg.count(): await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(400)
            alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
            off = [o for o in (await st(pg))["coordination"]["offers"] if o["id"] == "qa-off-cordas"][0]
            ok(off["state"] == "Aberta" and "Confira a data" in alert, f"{TAG} {w}: C-13 realização antecipada recusada pela data ({off['state']}; {alert[:80]})")
            # oferta passada: mesma oferta movida para 10/09 nesta sessão de teste
            cur = await st(pg)
            for o in cur["coordination"]["offers"]:
                if o["id"] == "qa-off-cordas": o["date"] = "2026-09-10"
            await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(cur))
            t = await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas", "C-13-oferta-1009", w)
            ok(await pg.locator(".le-attendance").count() >= 1 and "Registro de presença disponível após a data" not in t, f"{TAG} {w}: C-13 oferta de 10/09 permite registrar presença")
            pb = pg.locator('.le-person[data-journey="bruno-v"]')
            await pb.locator(".le-attendance summary").click(); await pg.wait_for_timeout(200)
            fb = pb.locator("form")
            await fb.locator('label.field:has(> span:text-is("Presença")) select').select_option("Presente")
            await fb.locator('label.field:has(> span:text-is("Observação da participação")) :is(textarea, input)').fill("PRESENCA QA TEMPORAL")
            await fb.get_by_role("button", name=re.compile("Conferir")).last.click(); await pg.wait_for_timeout(300)
            dlg = pg.locator("dialog[open]")
            if await dlg.count(): await dlg.locator(".button.primary").click(); await pg.wait_for_timeout(400)
            s2 = await st(pg)
            i = [i for i in s2["indications"] if i["id"] == "qa-c09-bruno"][0]
            ok(i.get("attendance") == "Presente", f"{TAG} {w}: C-13 presença registrada na oferta passada")
            async def submit(form, **v):
                for k, val in v.items():
                    fld = form.locator(f'label.field:has(> span:text-is("{k}")) :is(textarea, input, select)')
                    if await fld.evaluate("e=>e.tagName") == "SELECT": await fld.select_option(val)
                    else: await fld.fill(val)
                await form.get_by_role("button", name=re.compile("Conferir")).last.click(); await pg.wait_for_timeout(300)
                d = pg.locator("dialog[open]")
                if await d.count(): await d.locator(".button.primary").click(); await pg.wait_for_timeout(400)
            await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas", "C-13-presenca", w, shot=False)
            pd = pg.locator('.le-person[data-journey="davi-v"]'); await pd.locator(".le-attendance summary").click(); await pg.wait_for_timeout(200)
            await submit(pd.locator("form"), **{"Presença": "Ausente", "Observação da participação": "AUSENCIA QA TEMPORAL"})
            await go(pg, "/coordenacao/encontros/?item-offers-coord=qa-off-cordas", "C-13-realizacao", w, shot=False)
            mg = pg.locator("#le-manage"); await mg.locator("summary").click(); await pg.wait_for_timeout(200)
            # A data vem do rascunho da tentativa anterior (03/10): informada de novo, como faria a Coordenação.
            await submit(mg.locator("form"), **{"Situação da oferta": "Realizada", "Data": "2026-09-10", "Síntese / motivo": "REALIZACAO QA TEMPORAL"})
            alert = " ".join(await pg.locator("[role=alert]").all_inner_texts())
            s3 = await st(pg)
            oc = [o for o in s3["coordination"]["offers"] if o["id"] == "qa-off-cordas"][0]
            att = {i["person"]: i.get("attendance") for i in s3["indications"] if i.get("offerId") == "qa-off-cordas"}
            ok(oc["state"] == "Realizada", f"{TAG} {w}: C-13 oferta passada com presença de todos pode ser realizada ({oc['state']}; presença {att}; {alert[:80]})")
            at = str((oc.get("history") or [{}])[-1].get("at", ""))
            ok(at.startswith("2026-12-31T"), f"{TAG} {w}: carimbo de registro com o relógio real ({at[:19]}), não substituído por 14/09/2026")
            await pg.screenshot(path=f"{OUT}/C-13-realizada-{w}.png", full_page=True)
            ok(not errs, f"{TAG} {w}: C-13 sem erros de página {errs[:1]}")
            await x.close()
        await b.close()
    open(os.path.join(OUT, "resultado.txt"), "w").write("\n".join(LOG) + f"\n{sum(R)} / {len(R)}\n")
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
