const fs=require('fs'),vm=require('vm'),assert=require('assert');
const listeners={},elements={},saved={};
const el=s=>elements[s]||(elements[s]={innerHTML:'',value:'',style:{},textContent:'',focus(){},remove(){},classList:{add(){},remove(){}}});
const ctx={console,Date,Math,Blob,URL,setTimeout(){},clearTimeout(){},requestAnimationFrame(f){f()},scrollTo(x,y){ctx.scrollY=y},addEventListener(t,f){(listeners[t]??=[]).push({f})},location:{hash:'#P-01'},document:{querySelector:el,querySelectorAll(){return []},getElementById:el,addEventListener(t,f,c){(listeners[t]??=[]).push({f,c})}},sessionStorage:{getItem(k){return saved[k]||null},setItem(k,v){saved[k]=v},removeItem(k){delete saved[k]}}};ctx.window=ctx;
const entries=[{url:'#P-01',state:null}];let cursor=0;
ctx.history={get state(){return entries[cursor].state},replaceState(state,t,url){entries[cursor]={state:structuredClone(state),url:url||ctx.location.hash};ctx.location.hash=entries[cursor].url},pushState(state,t,url){entries.splice(cursor+1);entries.push({state:structuredClone(state),url});cursor++;ctx.location.hash=url},back(){if(cursor) this.travel(-1)},forward(){if(cursor<entries.length-1)this.travel(1)},travel(n){cursor+=n;ctx.location.hash=entries[cursor].url;for(const x of listeners.popstate||[])x.f({state:entries[cursor].state});for(const x of listeners.hashchange||[])x.f({});}};
vm.createContext(ctx);
for(const f of ['catalog.js','app.js','integrated.js','matrices.js','professor.js','approved.js','coordination.js','ux.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx),visit=id=>run(`location.hash='#${id}';render()`);


function click(data){listeners.click.find(x=>String(x.f).includes('const a=b.dataset.iAction')).f({target:{closest(){return {dataset:data}}},preventDefault(){},stopImmediatePropagation(){}});}
function field(n,v){ctx.n=n;ctx.v=v;run('integrated.draft[key(n)]=v');}
function open(id){click({iAction:'support-coordinate-open',iValue:id});}
run("go('C-02')");field('queue-search','Helena');
open('apoio-demo-1');const pid=run('integrated.person');
assert(ctx.location.hash.includes('s=apoio-demo-1'));
field('support-message','rascunho específico');run("go('C-05')");ctx.history.back();
assert.equal(run('activeSupport'),'apoio-demo-1');assert.equal(run("val('support-message')"),'rascunho específico');
run("go('C-02')");assert.equal(run("val('queue-search')"),'Helena');
run("integrated.supports.push({id:'audit-new',person:'helena-v',members:['helena-v'],kind:'Pedido novo',context:'Contexto',strategies:[],priority:'Preciso de orientação',state:'Aguardando orientação',log:[]})");
open('audit-new');assert.equal(run("val('support-message')"),'');
run("aHandle('orientation-thread','audit-new')");assert(!el('#app').innerHTML.includes('Como a orientação ajudou?'));
run("ap().forms[aKey()+':return-audit-new']='Complemento inicial';aHandle('reply','audit-new')");
assert.equal(run("integrated.supports.find(r=>r.id==='audit-new').log.length"),1);
open('audit-new');field('support-message','PUBLICA_TESTE');field('support-owner','Coordenação de teste');field('support-state','Orientação disponível');field('support-deadline','2026-09-20');
click({iAction:'support-coordinate'});assert.equal(run("integrated.supports.find(r=>r.id==='audit-new').log.length"),1);click({iAction:'commit'});
assert.equal(run("integrated.supports.find(r=>r.id==='audit-new').state"),'Orientação disponível');
field('support-message','INTERNA_TESTE');field('internal-note',true);click({iAction:'support-coordinate'});click({iAction:'commit'});
assert.equal(run("integrated.supports.find(r=>r.id==='audit-new').state"),'Orientação disponível');
run("aHandle('orientation-thread','audit-new')");assert(el('#app').innerHTML.includes('PUBLICA_TESTE'));assert(!el('#app').innerHTML.includes('INTERNA_TESTE'));
run("ap().forms[aKey()+':outcome-audit-new']='Ajudou';ap().forms[aKey()+':return-audit-new']='Aplicada em aula';aHandle('reply','audit-new')");assert.equal(run("integrated.supports.find(r=>r.id==='audit-new').state"),'Em acompanhamento');
open('audit-new');const singular=run('JSON.stringify(ps().singular)');field('support-message','Conclusão fundamentada');field('support-state','Concluído');click({iAction:'support-coordinate'});click({iAction:'commit'});
assert.equal(run("integrated.supports.find(r=>r.id==='audit-new').state"),'Concluído');assert.equal(run('JSON.stringify(ps().singular)'),singular);
run("aHandle('orientation-thread','audit-new')");assert(!el('#app').innerHTML.includes('data-a-action="reply"'));
run("go('C-03');activeSupport=null;render()");assert(el('#app').innerHTML.includes('Selecione um pedido'));assert(!el('#app').innerHTML.includes('Conduzir esta situação'));
run("location.hash='#C-03?j=helena-v&s=audit-new';uxReadUrl();render()");assert.equal(run('activeSupport'),'audit-new');
console.log('PASS: C02/C03/P06 request context, back, filters, isolated drafts, complement, reviewed orientation, internal note, teacher return, closure and Singular independence.');
