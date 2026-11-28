"""B2.8 · auditoria das 19 diferenças do qa_b2_1 (sem alterar o roteiro): executa os mesmos fluxos do qa_b2_1.py na
referência 95e2d34 e no estado auditado e lista, campo a campo, o que difere em cada fluxo e em cada tela.
Uso: python3 auditoria_qa_b2_1.py <qa_b2_1.py> <url-ref> <url-novo> <saida.json>"""
import asyncio, json, sys, difflib
SRC, REF, NEW, OUT = sys.argv[1:5]
sys.argv = [SRC, REF, NEW]
code = open(SRC).read().replace("asyncio.run(main())", "")
ns = {"__file__": SRC, "__name__": "qa_b2_1_audit"}
exec(compile(code, SRC, "exec"), ns)
def diff(a, b, path=""):
    out = []
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a: out.append((path + "/" + k, "<ausente>", json.dumps(b[k], ensure_ascii=False)[:160]))
            elif k not in b: out.append((path + "/" + k, json.dumps(a[k], ensure_ascii=False)[:160], "<ausente>"))
            else: out += diff(a[k], b[k], path + "/" + k)
    elif isinstance(a, list) and isinstance(b, list):
        for i in range(max(len(a), len(b))):
            if i >= len(a): out.append((f"{path}[{i}]", "<ausente>", json.dumps(b[i], ensure_ascii=False)[:160]))
            elif i >= len(b): out.append((f"{path}[{i}]", json.dumps(a[i], ensure_ascii=False)[:160], "<ausente>"))
            else: out += diff(a[i], b[i], f"{path}[{i}]")
    elif a != b:
        out.append((path, json.dumps(a, ensure_ascii=False)[:160], json.dumps(b, ensure_ascii=False)[:160]))
    return out
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        rs, rt, re_ = await ns["run_flows"](b, REF)
        nsx, nt, ne = await ns["run_flows"](b, NEW)
        await b.close()
    seed = ns["SEED"]; res = {"fluxos": {}, "telas": {}, "erros": [re_, ne]}
    for k in rs:
        sf = seed if k != "p12-retorno" else {"supports": []}
        a, _ = ns["normalize"](rs[k], sf); n, _ = ns["normalize"](nsx[k], sf)
        res["fluxos"][k] = [{"campo": c, "referencia": x, "atual": y} for c, x, y in diff(a, n)]
    for k in rt:
        res["telas"][k] = [l for l in difflib.unified_diff(ns["norm_text"](rt[k]).splitlines(), ns["norm_text"](nt[k]).splitlines(), lineterm="", n=0) if l[:1] in "+-" and l[:3] not in ("+++", "---")]
    json.dump(res, open(OUT, "w"), ensure_ascii=False, indent=1)
    for k, v in res["fluxos"].items(): print("FLUXO", k, len(v), "diferenças")
    for k, v in res["telas"].items(): print("TELA", k, len(v), "linhas")
asyncio.run(main())
