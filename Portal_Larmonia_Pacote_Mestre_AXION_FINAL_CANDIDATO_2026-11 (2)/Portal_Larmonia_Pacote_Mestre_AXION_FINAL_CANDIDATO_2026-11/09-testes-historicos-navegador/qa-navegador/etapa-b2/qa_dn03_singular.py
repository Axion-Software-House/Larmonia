"""B2.3 · DN-03 (alternativa B ampliada) · Núcleo Singular: atualização do plano e emissão de orientação, pelas telas reais.
Valida os 25 itens da autorização: emissão na ativação, na reabertura e nas mudanças de foco, estratégias, nível ou
especialista; nenhuma emissão em Manter, revisão, responsável, campos restritos e Encerrar; uma única orientação nas
alterações mistas; finalidade só na emissão e sem pré-seleção; versões, restritos, P-19, P-03, P-12 e pedido vinculado.
Semente: ../qa-state-c14.json; Luiza e Ana ficam com a professora da área P (dados fictícios).
Uso: python3 qa_dn03_singular.py <url> [saida.json]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "..", "qa-state-c14.json")))
for j in ("luiza-b", "ana-v"): S["coordination"]["teachers"].pop(j, None)
S["coordination"]["transitions"] = [t for t in S["coordination"]["transitions"] if t.get("pid") not in ("luiza-b", "ana-v")]
INIT = "try{if(!sessionStorage.getItem('qa-seeded')){sessionStorage.setItem('larmonia-integrated-v1', %s);sessionStorage.setItem('qa-seeded','1')}}catch(e){}" % json.dumps(json.dumps(S))
R = []; FACTS = []
NOTE = "Esta atualização será registrada no acompanhamento, sem enviar uma nova orientação ao professor."
RESTR = ["BARREIRA DN03", "SINTESE DN03", "CONJUNTA DN03", "FAMILIA DN03"]
def ok(c, msg): R.append(bool(c)); print(("PASS " if c else "FAIL ") + msg, flush=True)
def field(f, label): return f.locator(f'label.field:has(> span:text-is("{label}")) :is(textarea, input, select)')
async def st(pg): return json.loads(await pg.evaluate("sessionStorage.getItem('larmonia-integrated-v1')"))
def sup(s, sid): return next((x for x in s["supports"] if x["id"] == sid), None)
def oris(s, sid): return [l for l in (sup(s, sid) or {"log": []})["log"] if l.get("kind") == "orientation"]

async def step(pg, n, label, person, values, acting=False, purpose="info", expect_emit=True):
    await pg.goto(B + f"/coordenacao/singular/?j={person}" + ("&acting=direcao" if acting else "")); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(350)
    before = await st(pg); g0 = before["professor"]["singular"].get(person); sid0 = (g0 or {}).get("supportId")
    f = pg.locator(".lg-decision form")
    if "Decisão" in values: await field(f, "Decisão").select_option(values["Decisão"]); await pg.wait_for_timeout(150)
    for k, v in values.items():
        if k == "Decisão": continue
        el = field(f, k)
        if await el.evaluate("e=>e.tagName") == "SELECT": await el.select_option(v)
        else: await el.fill(v)
    await pg.wait_for_timeout(150)
    shown = await f.locator(".op-purpose").count() == 1
    note = NOTE in await f.inner_text()
    checked = await f.locator(".op-purpose input:checked").count() if shown else 0
    blocked = None
    if shown:
        await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(250)
        blocked = await pg.locator("dialog[open]").count() == 0
        await f.locator(f".op-purpose input[value='{purpose}']").check()
    await f.get_by_role("button", name="Conferir decisão").click(); await pg.wait_for_timeout(300)
    opened = await pg.locator("dialog[open]").count() > 0
    if opened: await pg.locator("dialog[open] .button.primary").click(); await pg.wait_for_timeout(450)
    after = await st(pg); g1 = after["professor"]["singular"][person]; sid1 = g1.get("supportId")
    o0 = oris(before, sid0) if sid0 == sid1 else []
    new = oris(after, sid1)[len(o0):]
    fact = {"n": n, "acao": label, "direcao": acting, "versao": [(g0 or {}).get("version"), g1.get("version")], "emitidas": len(new),
            "finalidade_exibida": shown, "pre_selecao": checked, "sem_finalidade_bloqueia": blocked, "aviso_sem_envio": note,
            "texto": new[-1]["text"] if new else None, "origem": new[-1].get("origin") if new else None, "expectsReply": new[-1].get("expectsReply") if new else None}
    FACTS.append(fact); print("FATO", json.dumps(fact, ensure_ascii=False)[:400], flush=True)
    ok(opened and g1.get("version") == ((g0 or {}).get("version") or 0) + 1, f"{n} {label}: decisão registrada com nova versão do plano")
    if g0: ok(g1.get("previous") and g1["previous"].get("version") == g0.get("version"), f"20 {label}: versão anterior preservada")
    ok(len(new) == (1 if expect_emit else 0), f"{n} {label}: {'uma orientação emitida' if expect_emit else 'nenhuma orientação emitida'} ({len(new)})")
    if expect_emit:
        ok(shown and checked == 0 and blocked, f"17/18 {label}: finalidade exibida, sem pré-seleção, obrigatória")
        ok(new and new[-1].get("origin") == ("direcao" if acting else "coordenacao"), f"{'15' if acting else '16'} {label}: origem {'Direção' if acting else 'Coordenação'}")
        ok(new and not any(x in new[-1]["text"] for x in RESTR), f"21 {label}: orientação sem conteúdo restrito")
    else:
        ok(not shown and (note or values.get("Decisão") == "Encerrar acompanhamento"), f"17 {label}: sem finalidade{'; aviso discreto de registro sem envio' if values.get('Decisão') != 'Encerrar acompanhamento' else ''}")
        if sid0 and sid0 == sid1 and values.get("Decisão") != "Encerrar acompanhamento":
            a, b2 = sup(before, sid0), sup(after, sid1)
            ok(a["log"] == b2["log"] and a.get("state") == b2.get("state") and a.get("nextActor") == b2.get("nextActor"), f"25 {label}: pedido vinculado inalterado (situação, próximo ator, histórico)")
    return fact, after

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(B + "/coordenacao/inicio/"); await pg.wait_for_load_state("networkidle")
        s0 = await st(pg); plans0 = json.dumps(s0["professor"].get("plans"), sort_keys=True)
        g = s0["professor"]["singular"]["luiza-b"]; sid = g["supportId"]; plan0 = "\n".join(g["plan"])
        p12_before = None
        await pg.goto(B + f"/professor/orientacoes/?s={sid}"); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        p12_before = await pg.locator(".lp-ori-item").count()
        L = "luiza-b"
        await step(pg, 7, "Manter sem alteração", L, {"Decisão": "Manter acompanhamento", "Síntese da decisão · restrito": "SINTESE DN03 7"}, expect_emit=False)
        await step(pg, 8, "Ajustar só a data de revisão", L, {"Decisão": "Ajustar plano", "Próxima revisão": "2026-12-11", "Síntese da decisão · restrito": "SINTESE DN03 8"}, expect_emit=False)
        await step(pg, 9, "Ajustar só o responsável", L, {"Decisão": "Ajustar plano", "Responsável": "Camila Souza · Coordenação", "Síntese da decisão · restrito": "SINTESE DN03 9"}, expect_emit=False)
        await step(pg, 10, "Ajustar só campos restritos", L, {"Decisão": "Ajustar plano", "Barreira observada · restrito à Coordenação": "BARREIRA DN03 10", "Síntese da decisão · restrito": "SINTESE DN03 10"}, expect_emit=False)
        # 23 · P-03 mostra a revisão e o responsável novos; 24 · P-12 sem item novo
        await pg.goto(B + f"/professor/jornada/?j={L}"); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        card = await pg.locator(".lp-singular").inner_text()
        ok("Camila Souza · Coordenação" in card and "11/12/2026" in card, "23 P-03 mostra responsável e revisão atualizados, sem nova orientação")
        await pg.goto(B + f"/professor/orientacoes/?s={sid}"); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(300)
        ok(await pg.locator(".lp-ori-item").count() == p12_before and len(oris(await st(pg), sid)) == len(oris(s0, sid)), "24 P-12 sem item novo quando não há emissão")
        f3, _ = await step(pg, 3, "Mudança de foco", L, {"Decisão": "Ajustar plano", "Foco do acompanhamento · compartilhado": "Participar das propostas em grupo com escuta do pulso", "Síntese da decisão · restrito": "SINTESE DN03 3"})
        ok(f3["texto"] and f3["texto"].startswith("Mudanças no acompanhamento:\nFoco do acompanhamento: Participar das propostas em grupo com escuta do pulso.") and "Estratégias para a aula:\n" in f3["texto"] and "Nível" not in f3["texto"], "3 síntese só com o foco, seguida das estratégias vigentes")
        f4, _ = await step(pg, 4, "Mudança de estratégias", L, {"Decisão": "Ajustar plano", "Estratégias para a aula · compartilhado": plan0 + "\nMarcar o pulso com o pé.", "Síntese da decisão · restrito": "SINTESE DN03 4"}, purpose="reply")
        ok(f4["texto"] and "Estratégias para a aula atualizadas." in f4["texto"] and "Marcar o pulso com o pé." in f4["texto"] and f4["expectsReply"] is True, "4 síntese das estratégias; requer resposta registrada")
        f11, _ = await step(pg, 11, "Estratégias e data de revisão juntas", L, {"Decisão": "Ajustar plano", "Estratégias para a aula · compartilhado": plan0 + "\nMarcar o pulso com o pé.\nContar a entrada.", "Próxima revisão": "2026-12-18", "Síntese da decisão · restrito": "SINTESE DN03 11"})
        ok(f11["texto"] and "revisão" not in f11["texto"].lower() and "Estratégias para a aula atualizadas." in f11["texto"], "11 uma orientação; a data não aparece como mudança pedagógica")
        joint = {"Decisão conjunta · restrito": "CONJUNTA DN03", "Comunicação à família · restrito": "FAMILIA DN03"}
        f5, _ = await step(pg, 5, "Mudança de nível", L, {"Decisão": "Ajustar plano", "Nível de suporte": "Nível 2 — Adaptação pedagógica integrada", **joint, "Síntese da decisão · restrito": "SINTESE DN03 5"}, acting=True)
        ok(f5["texto"] and "Nível de suporte: Nível 1 — Suporte consultivo → Nível 2 — Adaptação pedagógica integrada." in f5["texto"] and "Especialista" not in f5["texto"], "5 síntese do nível com valores reais")
        f6, _ = await step(pg, 6, "Mudança de especialista", L, {"Decisão": "Ajustar plano", "Professor especialista do Singular": "Prof. Caio Reis", "Síntese da decisão · restrito": "SINTESE DN03 6"})
        ok(f6["texto"] and "Especialista: Profª Marta Lins → Prof. Caio Reis." in f6["texto"], "6 síntese do especialista")
        f12, _ = await step(pg, 12, "Nível e especialista juntos", L, {"Decisão": "Ajustar plano", "Nível de suporte": "Nível 1 — Suporte consultivo", "Professor especialista do Singular": "Profª Marta Lins", **joint, "Síntese da decisão · restrito": "SINTESE DN03 12"}, acting=True)
        ok(f12["texto"] and "Nível de suporte:" in f12["texto"] and "Especialista:" in f12["texto"] and "Foco" not in f12["texto"], "12 uma orientação com as duas mudanças")
        f13, _ = await step(pg, 13, "Relevantes e restritos juntos", L, {"Decisão": "Ajustar plano", "Foco do acompanhamento · compartilhado": "Participar das propostas em grupo", "Barreira observada · restrito à Coordenação": "BARREIRA DN03 13", "Síntese da decisão · restrito": "SINTESE DN03 13"})
        ok(f13["texto"] and not any(x in f13["texto"] for x in RESTR), "13 uma orientação, sem conteúdo restrito")
        await step(pg, 14, "Encerrar", L, {"Decisão": "Encerrar acompanhamento", "Síntese da decisão · restrito": "SINTESE DN03 14"}, acting=True, expect_emit=False)
        f2, _ = await step(pg, 2, "Reabrir", L, {"Decisão": "Reabrir acompanhamento", **joint, "Próxima revisão": "2026-12-20", "Síntese da decisão · restrito": "SINTESE DN03 2"})
        ok(f2["texto"] and f2["texto"].startswith("Acompanhamento Singular reaberto.") and "→" not in f2["texto"], "2 reabertura identificada, sem comparação artificial")
        f1, _ = await step(pg, 1, "Ativar", "ana-v", {"Decisão": "Ativar acompanhamento", "Foco do acompanhamento · compartilhado": "Pulso em grupo", "Nível de suporte": "Nível 1 — Suporte consultivo",
                       "Professor especialista do Singular": "Profª Marta Lins", **joint, "Estratégias para a aula · compartilhado": "Contar a entrada em voz alta.", "Responsável": "Ana Lima · Coordenação",
                       "Próxima revisão": "2026-12-30", "Síntese da decisão · restrito": "SINTESE DN03 1"}, acting=True)
        ok(f1["texto"] and f1["texto"].startswith("Acompanhamento Singular ativado.") and "Contar a entrada em voz alta." in f1["texto"], "1 ativação identificada, com as estratégias")
        s = await st(pg)
        ok(all(x["emitidas"] <= 1 for x in FACTS), "19 nenhuma decisão emite mais de uma orientação")
        blob = json.dumps(s["supports"], ensure_ascii=False)
        ok(not any(x in blob for x in RESTR), "21 nenhum campo restrito nos pedidos")
        for path in [f"/professor/orientacoes/?s={sid}", f"/professor/apoio/?j={L}&s={sid}", f"/professor/historico/?j={L}", f"/professor/jornada/?j={L}"]:
            await pg.goto(B + path); await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(250)
            body = await pg.locator("body").inner_text()
            ok(not any(x in body for x in RESTR), f"21 sem conteúdo restrito em {path}")
        ok(json.dumps(s["professor"].get("plans"), sort_keys=True) == plans0, "22 planejamento privado (P-19) inalterado")
        ok(not errs, f"sem erros de página {errs[:2]}")
        await b.close()
    if OUT: json.dump(FACTS, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(R)} / {len(R)}")
asyncio.run(main())
