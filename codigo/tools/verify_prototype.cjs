const fs=require('fs'),vm=require('vm'),assert=require('assert');
const elements={};const get=s=>elements[s]||(elements[s]={innerHTML:'',value:'',style:{},focus(){},textContent:''});
const ctx={addEventListener(){},scrollTo(){},location:{hash:'#C-01'},document:{querySelector:get,querySelectorAll(){return []},getElementById:get,addEventListener(){},title:''},sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},setTimeout(){},clearTimeout(){},requestAnimationFrame(){}};
ctx.window=ctx;vm.createContext(ctx);for(const f of ['catalog.js','app.js','integrated.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
const outputs=run('SCREENS.map(s=>({...s,html:screenBody(s)}))');
assert.equal(outputs.length,63);const ids=new Set(outputs.map(s=>s.id));assert.equal(ids.size,63);
for(const o of outputs){assert(o.html.length>200,o.id);for(const m of o.html.matchAll(/(?:href="#|data-go=")([A-Z]-\d\d)/g))assert(ids.has(m[1]),m[1]);}
run("wizard['P-04']={step:0,answers:{0:['Conquista / evolução']}}");run("wizardBody(getScreen('P-04'))");assert.equal(run("wizard['P-04'].defs.length"),2);
run("wizard['P-04']={step:0,answers:{0:['Dificuldade recorrente']}}");run("wizardBody(getScreen('P-04'))");assert.equal(run("wizard['P-04'].defs.length"),3);
run("wizard['P-04']={step:0,answers:{0:['Outro']}}");assert(run("wizardBody(getScreen('P-04'))").includes('Descreva brevemente'));
run("wizard['P-06']={step:2,answers:{2:['É urgente']}}");assert(run("wizardBody(getScreen('P-06'))").includes('comunique diretamente'));
run("wizard['P-07']={step:3,answers:{0:['Encontro Musical'],1:['Segurança'],2:['Não']}}");assert(run("wizardBody(getScreen('P-07'))").includes('Vamos conferir?'));
const misa=run("screenBody(getScreen('P-16'))");assert(!misa.includes('Nível 1'));for(const d of ['Movimento','Interação','Som','Acolhimento'])assert(misa.includes(d));
run("tabState.dimension='Conteúdo Técnico'");const tech=run('levelCriteria()');assert(tech.includes('Empunhadura inicial do arco'));assert(tech.includes('Nível 5'));run("tabState.dimension='Conteúdo Musical'");const musical=run('levelCriteria()');assert(musical.includes('Escuta ativa e imitação melódica'));assert(musical.includes('Nível 5'));const levelScreen=run("screenBody(getScreen('P-08'))");assert(levelScreen.includes('Mapa de nivelamento'));assert(levelScreen.includes('Sem nível geral'));assert(levelScreen.includes('Sugestão: Nível 2'));assert(levelScreen.includes('Conteúdo Técnico'));
run("location.hash='#guia';render()");assert(get('#app').innerHTML.includes('Guia das telas e funcionalidades'));
for(const file of ['index.html','styles.css','app.js','catalog.js','Guia_Funcional_Portal_Larmonia.md','Guia_Funcional_Portal_Larmonia.docx'])assert(fs.statSync('dist/'+file).size>0,file);
fs.writeFileSync('tools/screens.json',JSON.stringify(outputs,null,2));
console.log(JSON.stringify({screenRenders:63,screenIds:63,internalTargets:'pass',wizardBranching:'pass',urgencyContext:'pass',misaDimensions:'pass',separateLevelDimensions:'pass',guideAndAssets:'pass',browserTesting:'not performed'},null,2));
