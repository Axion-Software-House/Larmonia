const { chromium } = require('playwright'); const fs=require('fs');
const OUT='/home/claude/mapa/out/MAPA_MESTRE_PORTAL_LARMONIA';
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({viewport:{width:1400,height:900}});
  const url='file://'+OUT+'/01-MAPA-INTERATIVO/index.html'; await pg.goto(url);
  const css = await pg.evaluate(()=>{const t=document.querySelector('style').textContent; const root=t.match(/:root\{[\s\S]*?\n\}/)[0]; const svgcss=t.split('\n').filter(l=>/^(svg text|\.lane-l|\.step)/.test(l)).join('\n'); return root+'\nsvg{font-family:"Nunito Sans",system-ui,Arial,sans-serif;background:#ffffff}\n'+svgcss;});
  const D = await pg.evaluate(()=>JSON.parse(document.getElementById('data').textContent));
  const save=async (route, sel, file)=>{ await pg.goto(url+route); await pg.waitForTimeout(80);
    let svg = await pg.$eval(sel, s=>{const c=s.cloneNode(true); c.setAttribute('xmlns','http://www.w3.org/2000/svg'); c.setAttribute('xmlns:xlink','http://www.w3.org/1999/xlink'); c.querySelectorAll('a').forEach(a=>{const g=document.createElementNS('http://www.w3.org/2000/svg','g'); while(a.firstChild) g.appendChild(a.firstChild); a.replaceWith(g);}); return c.outerHTML;});
    svg = svg.replace(/^<svg([^>]*)>/, (m,a)=>`<svg${a}><style>${css.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</style>`);
    fs.writeFileSync(file, '<?xml version="1.0" encoding="UTF-8"?>\n'+svg); };
  for (const f of D.fluxos) await save('#/fluxos/'+f.id, '.flowwrap svg', `${OUT}/03-FLUXOS/${f.id}.svg`);
  await save('#/visao', '.flowwrap svg', `${OUT}/05-ARQUITETURA/DIAGRAMA_GERAL.svg`);
  await save('#/arquitetura', '.flowwrap svg', `${OUT}/05-ARQUITETURA/ARQUITETURA_A+C.svg`);
  // PNG de conferência
  const p2 = await b.newPage({viewport:{width:1400,height:900}});
  await p2.goto('file://'+OUT+'/03-FLUXOS/FX-03.svg'); await p2.screenshot({path:'/home/claude/mapa/gen/shots/svgcheck.png'});
  await b.close();
})();
