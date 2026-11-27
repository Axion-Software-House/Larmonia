const { chromium } = require('playwright');
const results=[]; const ok=(n,c,d='')=>{results.push({n,ok:!!c,d});};
(async () => {
  const b = await chromium.launch({args:['--disable-web-security']});
  const ctx = await b.newContext({viewport:{width:1280,height:900}, offline:true});
  const pg = await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  const ext=[]; pg.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))ext.push(r.url())});
  const url='file:///home/claude/mapa/out/MAPA_MESTRE_PORTAL_LARMONIA/01-MAPA-INTERATIVO/index.html';
  await pg.goto(url);
  const D = await pg.evaluate(()=>JSON.parse(document.getElementById('data').textContent));
  // 1 menu lateral: cada item navega
  const navs = await pg.$$eval('#nav a', as=>as.map(a=>a.getAttribute('href')));
  for (const h of navs){ await pg.click(`#nav a[href="${h}"]`); await pg.waitForTimeout(30); const cur=await pg.getAttribute('#nav a[aria-current=page]','href'); ok('menu '+h, cur===h, cur); }
  // 2 busca
  await pg.fill('#q','conselho'); await pg.waitForTimeout(50); let n=await pg.$$eval('#results a',a=>a.length); ok('busca "conselho" retorna resultados', n>0, n);
  await pg.fill('#q','ESC-36'); await pg.waitForTimeout(50); await pg.press('#q','Enter'); await pg.waitForTimeout(50); ok('busca Enter abre ESC-36', (await pg.textContent('h1')).includes('ESC-36'));
  await pg.fill('#q','nivel 3'); await pg.waitForTimeout(50); n=await pg.$$eval('#results a',a=>a.length); ok('busca sem acento "nivel 3"', n>0, n);
  await pg.fill('#q','zzzxq'); await pg.waitForTimeout(50); ok('busca sem resultado mostra aviso', (await pg.textContent('#results')).includes('Nada encontrado'));
  await pg.press('#q','Escape'); ok('Escape limpa busca', (await pg.inputValue('#q'))==='');
  // 3 filtros perfis
  await pg.goto(url+'#/perfis'); await pg.selectOption('#pf select[data-p=g]','Direção'); await pg.waitForTimeout(50);
  let cards=await pg.$$eval('.grid a.card',a=>a.length); ok('filtro perfil Direção = 4 telas', cards===4, cards);
  await pg.selectOption('#pf select[data-p=c]','AMARELO'); await pg.waitForTimeout(50); cards=await pg.$$eval('.grid a.card',a=>a.length); ok('Direção + amarelo = 2 (D-02, D-03)', cards===2, cards);
  await pg.click('#pf [data-clear]'); await pg.waitForTimeout(50); cards=await pg.$$eval('.grid a.card',a=>a.length); ok('limpar = 46 telas V1.0', cards===46, cards);
  await pg.check('#pf input[data-p=fora]'); await pg.waitForTimeout(50); cards=await pg.$$eval('.grid a.card',a=>a.length); ok('incluir fora = 66', cards===66, cards);
  await pg.goto(url+'#/perfis'); await pg.fill('#pf input[data-p=t]','recital'); await pg.waitForTimeout(400); cards=await pg.$$eval('.grid a.card',a=>a.length); ok('texto "recital" filtra', cards>0 && cards<10, cards);
  ok('foco mantido no campo de texto', await pg.evaluate(()=>document.activeElement.dataset.p==='t'));
  // 4 fichas: todas as 46 telas abrem com 7 seções e 5 indicadores
  let bad=[];
  for (const s of D.telas){ await pg.goto(url+'#/tela/'+s.id); const sec=await pg.$$eval('#view details',d=>d.length); const ind=await pg.$$eval('.status5>div',d=>d.length); if(sec!==7||ind!==5) bad.push(s.id); }
  ok('66 fichas com 7 seções e 5 indicadores', bad.length===0, bad.join(','));
  // 5 detalhes expansíveis
  await pg.goto(url+'#/tela/C-13'); const sum=await pg.$$('#view details>summary'); await sum[2].click(); ok('details abre ao clicar', await pg.evaluate(()=>document.querySelectorAll('#view details')[2].open));
  // 6 links internos de todas as fichas resolvem
  const hrefs=new Set(); for (const s of D.telas.filter(x=>x.v1)){ await pg.goto(url+'#/tela/'+s.id); (await pg.$$eval('#view a[href^="#/"]',a=>a.map(x=>x.getAttribute('href')))).forEach(h=>hrefs.add(h)); }
  let broken=[]; for (const h of hrefs){ await pg.goto(url+h); const t=await pg.textContent('h1'); if(/não encontrad/i.test(t)) broken.push(h); }
  ok(`links internos das fichas (${hrefs.size}) resolvem`, broken.length===0, broken.join(','));
  // 7 fluxos: 12 com SVG, clique numa caixa abre tela
  for (const f of D.fluxos){ await pg.goto(url+'#/fluxos/'+f.id); const g=await pg.$$eval('.flowwrap g.step',x=>x.length); if(g!==f.passos.length) bad.push(f.id); }
  ok('12 fluxos desenham todos os passos', !D.fluxos.some(f=>bad.includes(f.id)));
  await pg.goto(url+'#/fluxos/FX-06'); await pg.click('.flowwrap a[href="#/tela/C-14"]'); await pg.waitForTimeout(50); ok('clique no passo abre C-14', (await pg.textContent('h1')).startsWith('C-14'));
  await pg.goto(url+'#/fluxos'); await pg.click('.tabs button:nth-child(9)'); await pg.waitForTimeout(50); ok('aba de fluxo navega', (await pg.textContent('h1')).startsWith('FX-09'));
  // 8 permissões: todos os filtros
  await pg.goto(url+'#/permissoes'); const tot=await pg.$$eval('#view tbody tr',r=>r.length);
  await pg.selectOption('#permf select[data-p=perfil]','Professor titular'); await pg.waitForTimeout(50); let r1=await pg.$eval('#view .tbl-wrap',w=>w.querySelectorAll('thead th').length); ok('filtro perfil reduz colunas a 1 perfil', r1===3, r1);
  await pg.selectOption('#permf select[data-p=acao]','criar'); await pg.waitForTimeout(50); let rows=await pg.$eval('.count',c=>parseInt(c.textContent)); ok('perfil + ação criar filtra', rows>0 && rows<17, rows);
  await pg.click('#permf [data-clear]'); await pg.waitForTimeout(50);
  await pg.selectOption('#permf select[data-p=tela]','C-11'); await pg.waitForTimeout(50); rows=await pg.$$eval('.count',c=>c[0].textContent); ok('filtro tela C-11', /^[1-9]/.test(rows), rows);
  await pg.click('#permf [data-clear]'); await pg.selectOption('#permf select[data-p=cat]','C2'); await pg.waitForTimeout(50); rows=await pg.$eval('.count',c=>c.textContent); ok('filtro categoria C2', rows.startsWith('1 '), rows);
  await pg.click('#permf [data-clear]'); await pg.selectOption('#permf select[data-p=nuc]','Núcleo Singular'); await pg.waitForTimeout(50); rows=await pg.$eval('.count',c=>c.textContent); ok('filtro núcleo Singular', /^[1-9]/.test(rows), rows);
  await pg.selectOption('#permf select[data-p=nuc]','KIDS'); await pg.waitForTimeout(50); ok('filtro núcleo KIDS mostra nota', (await pg.textContent('#view')).includes('não diferencia núcleos'));
  await pg.click('#permf [data-clear]'); await pg.fill('#permf input[data-p=op]','CT-10'); await pg.waitForTimeout(400); rows=await pg.$eval('.count',c=>c.textContent); ok('filtro operação CT-10', /^[1-9]/.test(rows), rows);
  await pg.click('#permf [data-clear]'); await pg.fill('#permf input[data-p=t]','impedimento'); await pg.waitForTimeout(400); rows=await pg.$eval('.count',c=>c.textContent); ok('filtro competência texto', /^[1-9]/.test(rows), rows);
  await pg.click('#permf [data-clear]'); await pg.waitForTimeout(50); let c0=await pg.$eval('.count',c=>c.textContent); await pg.check('#permf input[data-p=sub]'); await pg.waitForTimeout(50); let c1=await pg.$eval('.count',c=>c.textContent); ok('mostrar substituídos acrescenta linha', parseInt(c1)===parseInt(c0)+1, c0+' -> '+c1);
  // 9 operações
  await pg.goto(url+'#/operacoes'); let oc=await pg.$eval('.count',c=>c.textContent); ok('operações 84', oc.startsWith('84'), oc);
  await pg.selectOption('#of select[data-p=tela]','C-13'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('operações da C-13', /^[1-9]/.test(oc), oc);
  await pg.click('#of [data-clear]'); await pg.selectOption('#of select[data-p=vin]','Titularidade'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('filtro vínculo titularidade', /^[1-9]/.test(oc), oc);
  await pg.click('#of [data-clear]'); await pg.selectOption('#of select[data-p=orig]','p'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('origem propostas = 22', oc.startsWith('22'), oc);
  await pg.click('#of [data-clear]'); await pg.selectOption('#of select[data-p=acao]','encerrar'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('ação encerrar', /^[1-9]/.test(oc), oc);
  // 10 navegação E4
  await pg.goto(url+'#/navegacao'); await pg.selectOption('#nf select[data-p=o]','D-01'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('relações com origem D-01', oc.startsWith('6'), oc);
  await pg.selectOption('#nf select[data-p=tipo]','documentada'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('D-01 documentada = 0 (só código)', oc.startsWith('0'), oc);
  // 11 contratos, estado, plano, dados
  await pg.goto(url+'#/contratos'); await pg.selectOption('#cf select[data-p=tela]','C-13'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('contratos da C-13', /^[1-9]/.test(oc), oc);
  await pg.goto(url+'#/estado'); await pg.selectOption('#ef select[data-p=g]','Direção'); await pg.waitForTimeout(50); oc=await pg.$eval('.count',c=>c.textContent); ok('estado Direção 4 telas', oc.startsWith('4'), oc);
  await pg.selectOption('#ef select[data-p=ind]','homologado'); await pg.waitForTimeout(50); let th=await pg.$$eval('#view thead th',t=>t.length); ok('destacar indicador mostra 1 coluna', th===2, th);
  const hom = await pg.evaluate(()=>[...document.querySelectorAll('#view tbody .chip')].every(c=>c.textContent==='Não')); ok('nenhuma tela homologada', hom);
  await pg.goto(url+'#/dados?e=EN-21'); ok('dados destaca EN-21', await pg.evaluate(()=>!!document.getElementById('ent-EN-21')));
  await pg.goto(url+'#/plano'); const ds=await pg.$$('#view details'); ok('plano 6 fases', ds.length===6, ds.length); await (await pg.$$('#view details>summary'))[3].click(); ok('fase expande', await pg.evaluate(()=>document.querySelectorAll('#view details')[3].open));
  // 12 mobile: menu lateral
  const m = await ctx.newPage(); await m.setViewportSize({width:390,height:844}); await m.goto(url);
  await m.click('#menuBtn'); await m.waitForTimeout(250); ok('menu móvel abre', await m.evaluate(()=>document.getElementById('side').classList.contains('open')));
  await m.click('#nav a[href="#/plano"]'); await m.waitForTimeout(250); ok('menu móvel navega e fecha', (await m.textContent('h1')).startsWith('Plano') && !(await m.evaluate(()=>document.getElementById('side').classList.contains('open'))));
  const sw = await m.evaluate(()=>document.documentElement.scrollWidth); ok('sem rolagem horizontal em 390 px', sw<=390, sw);
  // 13 teclado
  await pg.goto(url+'#/visao'); await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab'); ok('navegação por teclado alcança elementos', await pg.evaluate(()=>document.activeElement.tagName!=='BODY'));
  ok('sem erros de JavaScript', errs.length===0, errs.join(' | '));
  ok('sem requisições externas (contexto offline)', ext.length===0, ext.join(','));
  console.log(JSON.stringify(results,null,0));
  console.log('PASS', results.filter(r=>r.ok).length, 'FAIL', results.filter(r=>!r.ok).length);
  require('fs').writeFileSync('/home/claude/mapa/gen/itest_result.json', JSON.stringify(results,null,1));
  await b.close();
})();
