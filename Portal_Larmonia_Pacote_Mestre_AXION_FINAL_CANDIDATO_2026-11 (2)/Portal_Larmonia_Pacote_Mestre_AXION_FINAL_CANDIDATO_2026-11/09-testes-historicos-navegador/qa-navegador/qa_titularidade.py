"""QA de navegador · Correção 2 (AUD-01, AUD-02, AUD-03): titularidade única.
Uso (na pasta qa-navegador): python3 qa_titularidade.py [base_url] [rotulo]
Padrão: http://localhost:4180/nova qa. Saída: titularidade-saida/<rotulo>/.
Cenários montados sobre a base de demonstração (legacy-v18.json, fictícia), na
sessão isolada do navegador de teste. A professora da área P é a Prof(a) Marina Alves.
Confere P-01, P-02, P-03, P-11, P-12, P-18, P-19 e C-04, C-05, C-14 em 1280 e 390 px:
quem recebe pendências, aulas, orientações e planejamento; identificação na P-03;
ausência de rolagem horizontal; sem erros de página."""
import asyncio, json, os, re, sys, copy
from playwright.async_api import async_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
TAG = sys.argv[2] if len(sys.argv) > 2 else "qa"
HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.environ.get("LEGACY_FIXTURE") or os.path.join(HERE, "..", "codigo", "src", "data", "legacy-v18.json")
OUT = os.path.join(HERE, "titularidade-saida", TAG); os.makedirs(OUT, exist_ok=True)
M, N, X = "Prof(a) Marina Alves", "Prof. Novo Titular QA", "Prof. Substituto QA"
ANDRE = "Prof. André Siqueira"
R = []; LOG = []
def ok(c, m): R.append(bool(c)); LOG.append(("PASS " if c else "FAIL ") + m); print(LOG[-1])

def base():
    return copy.deepcopy(json.load(open(FIX))["integrated"])
def coord(s, transitions=(), teachers=None):
    c = s.setdefault("coordination", {}) or {}
    s["coordination"] = c
    c["transitions"] = list(c.get("transitions") or []) + list(transitions)
    if teachers: c["teachers"] = {**(c.get("teachers") or {}), **teachers}
    return s
def de(id, pid, t, start, prev=None): return {"id": id, "pid": pid, "type": "Troca definitiva", "teacher": t, "previous": prev or "", "start": start, "end": "", "at": start + "T10:00:00Z", "author": "Coordenação", "note": "Continuidade QA"}
def su(id, pid, t, start, end, occ): return {"id": id, "pid": pid, "type": "Substituição pontual", "teacher": t, "previous": "", "start": start, "end": end, "occurrences": occ, "at": start + "T09:00:00Z", "author": "Coordenação", "note": "Substituição QA"}
def moment(author): return {"version": 1, "date": "2026-09-10", "author": author, "values": ["Objetivo QA", "", "", "", "", "2026-12-01"], "confirmed": False}

SCEN = {}
SCEN["1-sem-troca"] = base()
SCEN["2-troca-efetiva"] = coord(base(), [de("qa-t-ef", "helena-v", N, "2026-09-12", M)], {"helena-v": N})
s = coord(base(), [de("qa-t-lz", "luiza-b", M, "2026-09-12", ANDRE)], {"luiza-b": M}); s["moments"]["luiza-b"] = moment(ANDRE)
SCEN["2b-novo-titular-recebe"] = s
SCEN["3-troca-programada"] = coord(base(), [de("qa-t-pr", "helena-v", N, "2026-09-16", M)])
SCEN["4-so-transicoes"] = coord(base(), [de("qa-t-tr", "helena-v", N, "2026-09-12", M)])
SCEN["5-substituicao"] = coord(base(), [su("qa-s-hv", "helena-v", X, "2026-09-10", "2026-09-15", ["a4", "a5", "p-a1"])])
s = coord(base(), [su("qa-s-lz", "luiza-b", M, "2026-09-15", "2026-09-20", ["p-a6"])], {"luiza-b": ANDRE}); s["moments"]["luiza-b"] = moment(ANDRE)
SCEN["5b-professora-substitui"] = s
SCEN["6-trocas-sucessivas"] = coord(base(), [de("qa-t-a", "helena-v", "Prof. B QA", "2026-09-01", M), de("qa-t-b", "helena-v", "Prof. C QA", "2026-09-10", "Prof. B QA")])
s = coord(base(), [], {"luiza-b": ANDRE}); s["moments"]["luiza-b"] = moment(ANDRE)
SCEN["0-outro-titular"] = s

async def run(b, name, st, w):
    x = await b.new_context(viewport={"width": w, "height": 900 if w > 850 else 844}, is_mobile=w < 850)
    await x.add_init_script("try{if(!sessionStorage.getItem('qa-tit')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-tit','1')}}catch(e){}" % json.dumps(json.dumps(st)))
    pg = await x.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    T = {}
    async def go(path, key, shot=True):
        await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
        t = re.sub(r"\s+", " ", await pg.locator("main").inner_text())
        sw = await pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
        ok(sw[0] <= sw[1] + 1, f"{TAG} {name} {w} {key}: sem rolagem horizontal {sw}")
        if shot: await pg.screenshot(path=f"{OUT}/{name}-{key}-{w}.png", full_page=True)
        T[key] = t; return t
    async def agenda(date):
        cur = json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
        cur["professor"]["date"] = date
        await pg.evaluate("s=>sessionStorage.setItem('larmonia-integrated-v1', s)", json.dumps(cur))
        t = await go("/professor/agenda/", "P-18-" + date[5:], shot=date == "2026-09-14")
        cards = await pg.locator(".lp-ag-list > article").all_inner_texts()
        return t, [re.sub(r"\s+", " ", c) for c in cards]
    for path, key in [("/professor/inicio/", "P-01"), ("/professor/alunos/", "P-02"), ("/professor/pendencias/", "P-11"),
                      ("/professor/orientacoes/", "P-12"), ("/professor/jornada/?j=helena-v", "P-03"), ("/professor/jornada/?j=luiza-b", "P-03-luiza"),
                      ("/professor/planejamento/?j=helena-v", "P-19"), ("/professor/planejamento/?j=luiza-b", "P-19-luiza"),
                      ("/coordenacao/professores/", "C-04"), ("/coordenacao/jornada/?j=helena-v", "C-05"), ("/coordenacao/jornada/?a=pessoa-demo-helena-duarte", "C-05-pessoa"),
                      ("/coordenacao/transicoes/", "C-14"), ("/coordenacao/transicoes/?j=helena-v", "C-14-helena")]:
        await go(path, key)
    for d in ["2026-09-09", "2026-09-14", "2026-09-15", "2026-09-19"]:
        T["ag" + d[5:]] = await agenda(d)
    # P-01 x P-11: mesma contagem
    m = re.search(r"(\d+) pendências?", T["P-01"])
    await pg.goto(B + "/professor/pendencias/"); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
    chip = await pg.locator(".lp-pend-controls .lp-rec-chip").inner_text()
    n11 = int(re.search(r"\d+", chip).group()) if re.search(r"\d+", chip) else 0
    ok(m is not None and int(m.group(1)) == n11, f"{TAG} {name} {w}: P-01 e P-11 com a mesma contagem ({m and m.group(1)} / {n11})")
    ok(not errs, f"{TAG} {name} {w}: sem erros de página {errs[:1]}")
    # Histórico: navegar pelas telas não apaga, copia nem reescreve registros.
    cur = json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
    pick = lambda z: {k: z.get(k) for k in ("lessons", "supports", "moments", "momentHistory", "maps", "indications", "presentations", "inconsistencies")} | \
        {"transitions": (z.get("coordination") or {}).get("transitions"), "teachers": (z.get("coordination") or {}).get("teachers"),
         "reports": z["professor"].get("reports"), "plans": z["professor"].get("plans"), "singular": z["professor"].get("singular")}
    ok(pick(cur) == pick(st), f"{TAG} {name} {w}: registros, autoria, versões e transições preservados")
    await x.close()
    return T

def has(t, s): return s.lower() in t.lower()
def card(cards, who): return [c for c in cards if who in c]
DUPLA = "Dupla de Violino"
def dupla(cards, n): return [c for c in cards if DUPLA in c and f"Participantes ({n})" in c]
# Itens da Jornada de Helena (não de aula): não podem ficar com quem não é titular.
JOURNEY_ITEMS = ["Avaliação ou revisão do mapa pendente Helena", "Responder à orientação Helena", "Revisar Momento Atual Helena",
                 "Ajustar relatório Helena", "Nova orientação Helena", "Helena Duarte · Violino"]
def journey_items(t):
    t = re.sub(r"\s+", " ", t)
    return [k for k in JOURNEY_ITEMS if k in t]

async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (1280, 390):
            for name, st in SCEN.items():
                T = await run(b, name, st, w); res[(name, w)] = T
                a09, a14, a15, a19 = (T["ag09-09"][1], T["ag09-14"][1], T["ag09-15"][1], T["ag09-19"][1])
                hv = "Helena Duarte"
                if name == "1-sem-troca":
                    ok(hv in T["P-01"] and hv in T["P-11"] and hv in T["P-12"], f"{TAG} {name} {w}: titular recebe pendências e orientações (P-01, P-11, P-12)")
                    ok(card(a14, hv) and dupla(a19, 2), f"{TAG} {name} {w}: P-18 com as aulas de Helena (14/09 e dupla de 19/09)")
                    ok("Planejar aula" in T["P-19"] and "Não há aulas futuras" not in T["P-19"], f"{TAG} {name} {w}: P-19 titular planeja")
                    ok(M in T["P-03"], f"{TAG} {name} {w}: P-03 identifica a titular")
                    ok("para você" in T["P-03"] or "Aguarda seu retorno" in T["P-03"], f"{TAG} {name} {w}: P-03 indica o retorno pedido à titular")
                if name in ("2-troca-efetiva", "4-so-transicoes"):
                    ok(has(T["P-02"], "Vínculos encerrados por troca definitiva") and has(T["P-02"], "Transferida para " + N), f"{TAG} {name} {w}: P-02 vínculo encerrado")
                    ok(not journey_items(T["P-01"]) and not journey_items(T["P-11"]) and hv not in T["P-12"], f"{TAG} {name} {w}: ex-titular sem pendências da Jornada e sem orientações de Helena (P-01, P-11, P-12) {journey_items(T['P-11'])}")
                    ok("Registro de aula pendente Helena Duarte Violino · 09/09/2026" in T["P-11"] and "14/09/2026 · 09h00" not in T["P-11"], f"{TAG} {name} {w}: P-11 mantém o registro da aula dada antes da troca (09/09) e não o da aula transferida (14/09)")
                    ok(not card(a14, hv), f"{TAG} {name} {w}: P-18 14/09 sem a aula transferida")
                    ok(card(a09, hv), f"{TAG} {name} {w}: P-18 09/09 mantém a aula anterior à troca")
                    ok(dupla(a19, 1), f"{TAG} {name} {w}: P-18 19/09 dupla só com o aluno da professora (1 participante)")
                    ok("Não há aulas futuras" in T["P-19"], f"{TAG} {name} {w}: P-19 ex-titular não planeja (AUD-02)")
                    ok(N in T["P-03"] and M not in re.split("jornada aberta", T["P-03"], flags=re.I)[0], f"{TAG} {name} {w}: P-03 identifica o novo titular (AUD-03)")
                    ok(N in T["C-05"], f"{TAG} {name} {w}: C-05 Jornada completa com o novo titular")
                    ok("para você" not in T["P-03"] and "Aguarda seu retorno" not in T["P-03"] and ("Aguardando o professor titular" in T["P-03"] or "Aguarda o professor titular" in T["P-03"]), f"{TAG} {name} {w}: P-03 não pede ao ex-titular o retorno da Jornada")
                    ok("Efetivada" in T["C-14"], f"{TAG} {name} {w}: C-14 Efetivada")
                if name == "2b-novo-titular-recebe":
                    ok("Luiza Costa" in T["P-02"], f"{TAG} {name} {w}: P-02 recebe a Jornada")
                    ok("Luiza Costa" in T["P-11"] and "Revisar Momento Atual" in T["P-11"], f"{TAG} {name} {w}: P-11 recebe a pendência da Jornada recebida")
                    ok(card(a15, "Luiza"), f"{TAG} {name} {w}: P-18 recebe a aula de 15/09")
                    ok("Planejar aula" in T["P-19-luiza"] and "Não há aulas futuras" not in T["P-19-luiza"], f"{TAG} {name} {w}: P-19 novo titular planeja")
                    ok(M in T["P-03-luiza"], f"{TAG} {name} {w}: P-03 identifica a nova titular")
                if name == "0-outro-titular":
                    ok("Luiza" not in T["P-11"] and not card(a15, "Luiza"), f"{TAG} {name} {w}: Jornada de outro titular fora da P-11 e da P-18")
                    ok("Não há aulas futuras" in T["P-19-luiza"], f"{TAG} {name} {w}: P-19 sem planejamento de Jornada de outro titular")
                    ok(ANDRE in T["P-03-luiza"], f"{TAG} {name} {w}: P-03 identifica o titular (Luiza)")
                if name == "3-troca-programada":
                    ok(not has(T["P-02"], "Vínculos encerrados") and journey_items(T["P-11"]), f"{TAG} {name} {w}: antes da data, titular anterior mantém carteira e pendências")
                    ok(card(a14, hv), f"{TAG} {name} {w}: P-18 14/09 com a titular anterior")
                    ok(dupla(a19, 1), f"{TAG} {name} {w}: P-18 19/09 (depois da data) dupla sem Helena (1 participante)")
                    ok(M in T["P-03"], f"{TAG} {name} {w}: P-03 ainda com a titular anterior")
                    ok("Programada" in T["C-14"], f"{TAG} {name} {w}: C-14 Programada")
                if name == "5-substituicao":
                    ok(not has(T["P-02"], "Vínculos encerrados") and journey_items(T["P-11"]), f"{TAG} {name} {w}: substituição não transfere carteira nem pendências da Jornada")
                    ok(not card(a14, hv), f"{TAG} {name} {w}: P-18 14/09 sem a aula dada pelo substituto")
                    ok(dupla(a19, 2), f"{TAG} {name} {w}: P-18 19/09 (depois da vigência) de volta à titular")
                    ok("Registro de aula pendente Helena Duarte · 14/09/2026" not in T["P-11"], f"{TAG} {name} {w}: registro da aula substituída não fica com a titular")
                    ok(M in T["P-03"], f"{TAG} {name} {w}: P-03 com a titular")
                    ok("Em vigor" in T["C-14"], f"{TAG} {name} {w}: C-14 Em vigor")
                if name == "5b-professora-substitui":
                    ok(card(a15, "Luiza"), f"{TAG} {name} {w}: P-18 com a aula autorizada da substituição")
                    ok("Revisar Momento Atual Luiza" not in T["P-11"] and "Luiza" not in T["P-11"], f"{TAG} {name} {w}: substituta sem pendências da Jornada de Luiza")
                    ok("Luiza Costa" not in T["P-02"], f"{TAG} {name} {w}: P-02 sem Luiza (carteira não muda)")
                    ok("Não há aulas futuras" in T["P-19-luiza"], f"{TAG} {name} {w}: P-19 substituta não planeja")
                if name == "6-trocas-sucessivas":
                    ok("Prof. C QA" in T["P-03"] and "Prof. C QA" in T["C-05"], f"{TAG} {name} {w}: titular da última troca vigente (P-03, C-05)")
                    ok("Prof. B QA" in T["C-14-helena"] and "Prof. C QA" in T["C-14-helena"], f"{TAG} {name} {w}: C-14 preserva as duas trocas e o titular intermediário")
                    ok(not journey_items(T["P-11"]) and not card(a09, hv), f"{TAG} {name} {w}: sem pendências da Jornada e sem a aula de 09/09 (do Prof. B)")
                    ok(has(T["P-02"], "Vínculos encerrados"), f"{TAG} {name} {w}: P-02 vínculo encerrado")
                if name in ("2-troca-efetiva", "4-so-transicoes", "6-trocas-sucessivas"):
                    ok("Canto" in T["C-05-pessoa"], f"{TAG} {name} {w}: C-05 mostra a Jornada de Canto da mesma pessoa (independente)")
        await b.close()
    open(os.path.join(OUT, "resultado.txt"), "w").write("\n".join(LOG) + f"\n{sum(R)} / {len(R)}\n")
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
