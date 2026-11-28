"""Etapa B2 · B2.1 · Fundamentos: equivalência dos gravadores no navegador.

Executa os mesmos fluxos reais de tela no build de referência (95e2d34) e no build do B2.1 e compara o
estado gravado na sessão, campo a campo. Diferenças admitidas: só o identificador (`id`) das entradas
NOVAS do histórico. Carimbos de data e hora e identificadores gerados (uid) são normalizados, porque
mudam a cada execução. Também compara o texto das telas que exibem esses registros (P-12, P-06, P-13,
C-03, C-08, C-11, D-02, C-02), e verifica a conferência de concorrência (só no B2.1).

Uso: python3 qa_b2_1.py <url_referencia_95e2d34> <url_b2_1>
Sementes: ../qa-state-c11.json e ../qa-state-p13.json (nenhuma semente é regravada)."""
import asyncio, json, os, re, sys, copy
from playwright.async_api import async_playwright

REF = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4320/nova"
NEW = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:4180/nova"
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = json.load(open(os.path.join(HERE, "..", "qa-state-c11.json")))
SEED_P13 = json.load(open(os.path.join(HERE, "..", "qa-state-p13.json")))
STALE = "O pedido mudou. Confira o histórico antes de registrar."
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)

async def ctx_for(b, w, seed):
    ctx = await b.new_context(viewport={"width": w, "height": 900})
    if seed is not None:
        await ctx.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(seed)))
    return ctx
async def go(pg, base, path):
    await pg.goto(base + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or "{}")
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def fill(f, values):
    for label, val in values.items():
        el = field(f, label)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(val)
        else: await el.fill(val)
async def finalidade(f, valor):
    # B2.3 · DN-01: a DV-02 exige escolher a finalidade ao registrar orientação. Parâmetro deste cenário histórico; o Portal não pré-seleciona.
    # Só age quando o controle existe (a referência histórica anterior ao B2.3 não o tem).
    loc = f.locator(f".op-purpose input[value='{valor}']")
    if await loc.count(): await loc.check()
async def confirm(pg): await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(500)

# ---------- fluxos (os mesmos seletores dos roteiros da Etapa A)
async def c03(pg, base, sid, person, text, acting):
    await go(pg, base, f"/coordenacao/pedido/?j={person}&s={sid}" + ("&acting=direcao" if acting else ""))
    f = pg.locator(".ls-decision form")
    await f.locator("input[type=radio][value='Orientar o professor']").check()
    await finalidade(f, "reply")
    await f.locator("textarea").nth(0).fill(text)
    await f.get_by_label("Responsável pelo próximo passo").fill("Camila Souza")
    await f.get_by_label("Prioridade da coordenação").select_option("Regular")
    await f.locator("input[type=date]").fill("2026-10-15")
    await f.locator(".ls-submit").click(); await pg.wait_for_timeout(200); await confirm(pg)
async def d02_open(pg, base, target):
    await go(pg, base, "/direcao/d-02/"); await pg.get_by_role("button", name=re.compile("Todos os pedidos")).click(); await pg.wait_for_timeout(200)
    await pg.locator(f'.dg-row[data-support="{target}"]').click(); await pg.wait_for_timeout(300)
async def d02_fill(pg, text):
    f = pg.locator(".dg-decision form")
    # DV-04: rótulo "Compartilhamento com o professor" no B2.3; "Encaminhamento" na referência histórica.
    comp = "Compartilhamento com o professor" if await field(f, "Compartilhamento com o professor").count() else "Encaminhamento"
    await fill(f, {"Decisão e fundamentação": "FUNDAMENTACAO B21", "Responsável pela continuidade": "Coordenação",
                   "Prazo · próxima revisão": "2026-10-15", comp: "Orientação específica ao professor",
                   "Orientação compartilhável com o professor": text})
    await finalidade(f, "info")
    await f.get_by_role("button", name=re.compile("Conferir decisão")).click(); await pg.wait_for_timeout(300)
async def d02(pg, base, target, text):
    await d02_open(pg, base, target); await d02_fill(pg, text); await confirm(pg)
async def c08_open(pg, base, j, acting):
    await go(pg, base, f"/coordenacao/nivelamento/?j={j}" + ("&acting=direcao" if acting else ""))
    of = pg.locator(".ln-orient form")
    if not await of.is_visible(): await pg.locator(".ln-orient summary").click(); await pg.wait_for_timeout(150)
    return of
async def c08_fill(pg, of, text):
    await of.get_by_label("Orientação sobre esta leitura").fill(text); await of.get_by_label("Próxima revisão").fill("2026-12-01")
    await finalidade(of, "reply")
    await of.get_by_role("button").last.click(); await pg.wait_for_timeout(300)
async def c08(pg, base, j, acting, text):
    of = await c08_open(pg, base, j, acting); await c08_fill(pg, of, text); await confirm(pg)
async def c11_open(pg, base, j, acting):
    await go(pg, base, f"/coordenacao/singular/?j={j}" + ("&acting=direcao" if acting else ""))
    return pg.locator(".lg-decision form")
async def c11_fill(pg, f, tag, action=None):
    if action: await field(f, "Decisão").select_option(action)
    await fill(f, {"Barreira observada · restrito à Coordenação": f"BARREIRA {tag}", "Foco do acompanhamento · compartilhado": f"FOCO {tag}",
                   "Nível de suporte": "Nível 1 — Suporte consultivo", "Professor especialista do Singular": "Profª Marta Lins",
                   "Decisão conjunta · restrito": f"CONJUNTA {tag}", "Comunicação à família · restrito": f"FAMILIA {tag}",
                   "Estratégias para a aula · compartilhado": f"Estratégia {tag}", "Responsável": "Ana Lima · Coordenação",
                   "Próxima revisão": "2026-10-30", "Síntese da decisão · restrito": f"NOTA {tag}"})
    await finalidade(f, "info")
    await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
async def c11(pg, base, j, acting, tag, action=None):
    f = await c11_open(pg, base, j, acting); await c11_fill(pg, f, tag, action)
    if await pg.locator("dialog[open]").count(): await confirm(pg)
async def p12_reply(pg, base, sid, text):
    await go(pg, base, f"/professor/orientacoes/?s={sid}")
    d = pg.locator(".lp-ori-detail")
    await d.get_by_role("button", name=re.compile("Responder à Coordenação|Enviar complemento")).click(); await pg.wait_for_timeout(200)
    if await d.get_by_label("Como a orientação ajudou?").count(): await d.get_by_label("Como a orientação ajudou?").select_option("Ajudou parcialmente")
    await d.locator("textarea").first.fill(text)
    return d

# ---------- normalização
TS = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$")
TSIN = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z")
UU = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
def normalize(state, seed):
    s = copy.deepcopy(state); known = {}
    for r in seed["supports"]:
        for l in r["log"]: known.setdefault(r["id"], []).append(json.dumps(l, sort_keys=True))
    new_ids = []
    for r in s.get("supports", []):
        for l in r["log"]:
            if "id" in l: new_ids.append(l.pop("id"))
    names = {}
    def walk(x):
        if isinstance(x, dict): return {k: walk(v) for k, v in x.items()}
        if isinstance(x, list): return [walk(v) for v in x]
        if isinstance(x, str):
            if TS.match(x): return "<carimbo>"
            if TSIN.search(x): return TSIN.sub("<carimbo>", x)
            if UU.match(x): return names.setdefault(x, f"<uid{len(names)}>")
        return x
    return walk(s), new_ids
TIME = re.compile(r"\b\d{1,2}:\d{2}\b")
def norm_text(t): return TIME.sub("hh:mm", t)

async def run_flows(b, base):
    """Mesma sequência de ações nos dois builds. Devolve o estado final e o texto das telas."""
    errs = []; ctx = await ctx_for(b, 1280, SEED); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    steps = {}
    await c03(pg, base, "stitch-s4", "ana-v", "ORIENT B21 C03 COORD", False); steps["c03-coord"] = await st(pg)
    await c03(pg, base, "stitch-s1", "helena-v", "ORIENT B21 C03 DIR", True); steps["c03-dir"] = await st(pg)
    await d02(pg, base, "stitch-s2", "ORIENT B21 D02 ABERTO"); steps["d02-aberto"] = await st(pg)
    await d02(pg, base, "stitch-s10", "ORIENT B21 D02 ENCERRADO"); steps["d02-encerrado"] = await st(pg)
    await c08(pg, base, "helena-v", False, "ORIENT B21 C08 CRIA"); steps["c08-cria"] = await st(pg)
    await c08(pg, base, "helena-v", False, "ORIENT B21 C08 ATUALIZA"); steps["c08-atualiza"] = await st(pg)
    await c08(pg, base, "caio-g", True, "ORIENT B21 C08 DIR"); steps["c08-dir"] = await st(pg)
    await c11(pg, base, "helena-v", False, "AJUSTA", "Ajustar plano"); steps["c11-ajusta"] = await st(pg)
    await c11(pg, base, "caio-g", False, "REABRE"); steps["c11-reabre"] = await st(pg)
    await c11(pg, base, "ana-v", True, "ATIVA"); steps["c11-ativa"] = await st(pg)
    texts = {}
    for k, path in {"C-02": "/coordenacao/pedidos/", "C-03 s4": "/coordenacao/pedido/?j=ana-v&s=stitch-s4",
                    "C-03 s10": "/coordenacao/pedido/?j=bento-im&s=stitch-s10", "C-08": "/coordenacao/nivelamento/?j=helena-v",
                    "C-11": "/coordenacao/singular/?j=helena-v", "D-02": "/direcao/d-02/", "P-12": "/professor/orientacoes/",
                    "P-06": "/professor/apoio/?j=helena-v", "P-13": "/professor/historico/?j=helena-v"}.items():
        await go(pg, base, path); texts[k] = norm_text(await pg.locator("main").inner_text())
    await ctx.close()
    # Resposta do professor (sessão de demonstração padrão: pedido apoio-demo-1)
    ctx = await ctx_for(b, 1280, None); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await go(pg, base, "/professor/inicio/")
    d = await p12_reply(pg, base, "apoio-demo-1", "RETORNO B21")
    await d.get_by_role("button", name="Enviar retorno").click(); await pg.wait_for_timeout(500)
    steps["p12-retorno"] = await st(pg)
    ok(next(x for x in steps["p12-retorno"]["supports"] if x["id"] == "apoio-demo-1")["log"][-1].get("kind") == "teacher-return", f"retorno gravado no pedido exibido ({base[-10:]})")
    texts["P-12 após retorno"] = norm_text(await pg.locator("main").inner_text())
    await ctx.close()
    return steps, texts, errs

async def conflict(b, label, open_fn, prepare_fn, inject_sid, seed=SEED):
    """Abre a tela, altera o histórico do pedido por fora (como outra gravação) e tenta registrar."""
    errs = []; ctx = await ctx_for(b, 1280, seed); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    handle = await open_fn(pg)
    sid = inject_sid if isinstance(inject_sid, str) else await inject_sid(pg)
    await pg.evaluate("""(sid)=>{const k='larmonia-integrated-v1';const s=JSON.parse(sessionStorage.getItem(k));
      const r=s.supports.find(x=>x.id===sid); r.log.push({text:'ALTERACAO EXTERNA',at:'2026-09-14T08:00:00Z',author:'Coordenação',kind:'decision'});
      sessionStorage.setItem(k,JSON.stringify(s));}""", sid)
    before = await st(pg)
    await prepare_fn(pg, handle)
    if await pg.locator("dialog[open]").count(): await pg.locator("dialog[open] .button.primary").click()
    await pg.wait_for_timeout(600)
    after = await st(pg); toast = await pg.locator(".toast").inner_text()
    await ctx.close()
    return before, after, toast, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ref_steps, ref_texts, ref_errs = await run_flows(b, REF)
        new_steps, new_texts, new_errs = await run_flows(b, NEW)
        ok(not ref_errs and not new_errs, f"fluxos sem erros de página (ref {ref_errs[:2]}, novo {new_errs[:2]})")
        all_new_ids = []
        labels = {"c03-coord": "1 C-03 (Coordenação)", "c03-dir": "1 C-03 (Direção atuando)", "d02-aberto": "2 D-02 pedido aberto",
                  "d02-encerrado": "2 D-02 pedido encerrado (comportamento atual preservado)", "c08-cria": "3 C-08 cria pedido",
                  "c08-atualiza": "3 C-08 atualiza pedido existente", "c08-dir": "3 C-08 (Direção atuando)",
                  "c11-ajusta": "4 C-11 ajustar plano (pedido vinculado aberto)", "c11-reabre": "4 C-11 reabrir (vinculado encerrado: pedido novo)",
                  "c11-ativa": "4 C-11 ativar (Direção atuando)", "p12-retorno": "Resposta do professor (P-12)"}
        seed_for = lambda k: SEED if k != "p12-retorno" else {"supports": []}
        for k, lab in labels.items():
            a, ida = normalize(ref_steps[k], seed_for(k)); n, idn = normalize(new_steps[k], seed_for(k))
            ok(not ida, f"{lab}: referência sem ids (95e2d34)")
            ok(a == n, f"{lab}: estado gravado idêntico campo a campo (fora o id das entradas novas)")
            if a != n:
                for key in a:
                    if a.get(key) != n.get(key): print("   diferença em", key)
        # 5 · ids únicos nas entradas novas; 6 · históricos sem id
        final = new_steps["c11-ativa"]
        seed_entries = {r["id"]: r["log"] for r in SEED["supports"]}
        new_entries = [l for r in final["supports"] for i, l in enumerate(r["log"]) if i >= len(seed_entries.get(r["id"], []))]
        ids = [l.get("id") for l in new_entries]
        ok(new_entries and all(isinstance(i, str) and i for i in ids) and len(set(ids)) == len(ids), f"5 todas as {len(ids)} entradas novas têm id único")
        old_ok = all(next(x for x in final["supports"] if x["id"] == sid)["log"][:len(log)] == log for sid, log in seed_entries.items() if any(x["id"] == sid for x in final["supports"]))
        ok(old_ok and not any("id" in l for log in seed_entries.values() for l in log), "6 entradas históricas preservadas e sem id")
        # 8, 9, 10, 11 · estados, próximo ator, origem, ordem (B2.1 contra referência)
        r = ref_steps["c11-ativa"]; n = new_steps["c11-ativa"]
        ok([x["state"] for x in r["supports"]] == [x["state"] for x in n["supports"]], "8 situação dos pedidos preservada")
        ok([x.get("nextActor") for x in r["supports"]] == [x.get("nextActor") for x in n["supports"]], "9 próximo ator preservado")
        orig = lambda s: [[l.get("origin") for l in x["log"]] for x in s["supports"]]
        ok(orig(r) == orig(n), "10 origem (A6.2) preservada em todas as entradas")
        ok([x["person"] + "|" + x["kind"] for x in r["supports"]] == [x["person"] + "|" + x["kind"] for x in n["supports"]], "11 ordem dos pedidos preservada")
        # telas
        for k in ref_texts:
            same = ref_texts[k] == new_texts[k]
            ok(same, f"tela {k}: texto idêntico ao da referência")
            if not same:
                import difflib
                print("\n".join(list(difflib.unified_diff(ref_texts[k].splitlines(), new_texts[k].splitlines(), lineterm=""))[:20]))
        # 12 · sessão anterior (semente sem ids) aberta e regravada sem migração
        ok(new_steps["c03-coord"]["schema"] == 1 and all("id" not in l for x in SEED["supports"] for l in x["log"]), "12 sessão anterior compatível (schema 1, sem migração)")
        # 7 · conferência de concorrência (B2.1): D-02, C-08, C-11, resposta do professor
        async def d02_o(pg): await d02_open(pg, NEW, "stitch-s3"); return None
        async def d02_p(pg, h): await d02_fill(pg, "ORIENT CONFLITO D02")
        async def c08_o(pg):
            await c08(pg, NEW, "luiza-b", False, "PRIMEIRA C08"); return await c08_open(pg, NEW, "luiza-b", False)
        async def c08_sid(pg): s = await st(pg); return next(x["id"] for x in s["supports"] if x["person"] == "luiza-b" and x["kind"] == "Leitura pedagógica")
        async def c08_p(pg, h): await c08_fill(pg, h, "ORIENT CONFLITO C08")
        async def c11_o(pg): return await c11_open(pg, NEW, "davi-v", False)
        async def c11_p(pg, h): await c11_fill(pg, h, "CONFLITO", "Ajustar plano")
        async def rep_o(pg): return await p12_reply(pg, NEW, "qa-sup-2", "RETORNO CONFLITO")
        async def rep_p(pg, h): await h.get_by_role("button", name=re.compile("Enviar retorno|Enviar complemento")).click()
        for lab, o, pfn, sid, seed in (("D-02", d02_o, d02_p, "stitch-s3", SEED), ("C-08", c08_o, c08_p, c08_sid, SEED),
                                       ("C-11", c11_o, c11_p, "qa-c11-sup-davi", SEED), ("Resposta do professor", rep_o, rep_p, "qa-sup-2", SEED_P13)):
            before, after, toast, errs = await conflict(b, lab, o, pfn, sid, seed)
            sid_v = sid if isinstance(sid, str) else next(x["id"] for x in before["supports"] if x["person"] == "luiza-b" and x["kind"] == "Leitura pedagógica")
            lb = next(x for x in before["supports"] if x["id"] == sid_v)["log"]; la = next(x for x in after["supports"] if x["id"] == sid_v)["log"]
            ok(STALE in toast, f"7 {lab}: gravação com histórico desatualizado recusada com mensagem clara ('{toast.strip()[:70]}')")
            ok(la == lb and la[-1]["text"] == "ALTERACAO EXTERNA", f"7 {lab}: nada sobrescrito nem duplicado; alteração externa preservada")
            ok(all(STALE in e for e in errs), f"7 {lab}: só o erro de conferência ({errs[:1]})")
        await b.close()
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
