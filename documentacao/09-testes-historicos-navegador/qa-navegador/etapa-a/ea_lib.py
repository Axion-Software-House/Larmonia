"""Apoio aos testes específicos da Etapa A (arquivos novos; os testes existentes não são alterados).
Uso dos scripts: python3 qa_aN.py [url-base]  (padrão http://localhost:4180/nova)."""
import json, sys, os, copy
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4180/nova"
HERE = os.path.dirname(os.path.abspath(__file__))
def _seed_path():
    for p in (os.path.join(HERE, "..", "qa-state-c14.json"), os.path.join(HERE, "qa-state-c14.json")):
        if os.path.exists(p): return p
    raise SystemExit("qa-state-c14.json não encontrado")
def c14(): return json.load(open(_seed_path()))
R = []
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
async def ctx_for(b, w, seed=None):
    ctx = await b.new_context(viewport={"width": w, "height": 900})
    if seed is not None:
        s = json.dumps(seed) if not isinstance(seed, str) else seed
        await ctx.add_init_script("try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(s))
    return ctx
async def go(pg, path):
    await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')") or "{}")
def fim(errs):
    ok(not errs, "sem erros de página " + str(errs[:3]))
    print(f"{sum(R)} / {len(R)}")
