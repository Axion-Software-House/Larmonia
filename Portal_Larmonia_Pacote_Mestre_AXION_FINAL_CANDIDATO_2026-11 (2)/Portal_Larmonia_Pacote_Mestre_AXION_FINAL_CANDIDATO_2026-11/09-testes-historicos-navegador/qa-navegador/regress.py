import asyncio, json, sys, os
from playwright.async_api import async_playwright
from PIL import Image, ImageChops
routes_all = {
 "P-01":"/professor/inicio/","P-02":"/professor/alunos/","P-03":"/professor/jornada/?j=helena-v",
 "P-03g":"/professor/jornada/?j=helena-v&g=a4&o=a4",
 "P-04":"/professor/registro/?j=helena-v&o=p-a1","P-04g":"/professor/registro/?j=helena-v&o=a4&g=a4",
 "P-07":"/professor/experiencias/?j=helena-v","P-08":"/professor/nivelamento/?j=helena-v","P-09":"/professor/relatorio/?j=helena-v","P-05":"/professor/momento/?j=helena-v","P-06":"/professor/apoio/?j=helena-v","P-06s":"/professor/apoio/?j=helena-v&s=apoio-demo-1","P-06n":"/professor/apoio/?j=helena-v&novo=1",
 "P-10":"/professor/substituicao/?j=helena-v","P-11":"/professor/pendencias/","P-12":"/professor/orientacoes/","P-13":"/professor/historico/?j=helena-v",
 "P-14":"/professor/inconsistencia/?j=helena-v","P-15":"/professor/perfil/","P-16":"/professor/evolucao/?j=helena-v","P-18":"/professor/agenda/","P-19":"/professor/planejamento/?j=helena-v",
 "P-08im":"/professor/nivelamento/?j=lia-t","P-16im":"/professor/evolucao/?j=lia-t","P-07h":"/professor/experiencias/?j=helena-v","P-03im":"/professor/jornada/?j=lia-t","P-10s":"/professor/substituicao/?j=helena-v&o=p-a1",
 "S-01":"/compartilhado/s-01/","D-01":"/direcao/d-01/","A-01":"/atendimento/a-01/","T-01":"/tecnico/t-01/","F-01":"/formacao/f-01/","F-11":"/formacao/f-11/",
 "C-01":"/coordenacao/inicio/","C-02":"/coordenacao/pedidos/","C-03":"/coordenacao/pedido/?j=helena-v&s=apoio-demo-1","C-04":"/coordenacao/professores/","C-05":"/coordenacao/jornada/?j=helena-v","C-05im":"/coordenacao/jornada/?j=lia-t","C-06":"/coordenacao/ciclos/",
 "C-07":"/coordenacao/relatorios/?j=helena-v","C-08":"/coordenacao/nivelamento/?j=helena-v","C-08im":"/coordenacao/nivelamento/?j=lia-t","C-09":"/coordenacao/experiencias/","C-10":"/coordenacao/inconsistencias/","C-11":"/coordenacao/singular/?j=helena-v","C-12":"/coordenacao/recital/","C-13":"/coordenacao/encontros/","C-14":"/coordenacao/transicoes/",
}
routes={k:v for k,v in routes_all.items() if k in sys.argv[1].split(",")}
seed=open('/home/claude/work/qa-state-mural.json').read()
os.makedirs('/home/claude/work/reg12',exist_ok=True)
async def shot(b, base, path, w, out):
    ctx=await b.new_context(viewport={'width':w,'height':844 if w<=850 else 900})
    if path.startswith('/professor/inicio'):
        await ctx.add_init_script("try{sessionStorage.setItem('larmonia-integrated-v1', %s)}catch(e){}" % json.dumps(seed))
    pg=await ctx.new_page(); await pg.goto(base+path, wait_until='networkidle'); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(400)
    await pg.screenshot(path=out, full_page=True); await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for k,path in routes.items():
      for w in (390,1280):
        a=f'/home/claude/work/reg12/{k}-{w}-base.png'; n=f'/home/claude/work/reg12/{k}-{w}-new.png'
        await shot(b,"http://localhost:4182/nova",path,w,a); await shot(b,"http://localhost:4180/nova",path,w,n)
        A=Image.open(a).convert('RGB'); N=Image.open(n).convert('RGB')
        same = A.size==N.size and ImageChops.difference(A,N).getbbox() is None
        print(k,w,'IDENTICAL' if same else f'DIFF {A.size} {N.size}')
    await b.close()
asyncio.run(main())
