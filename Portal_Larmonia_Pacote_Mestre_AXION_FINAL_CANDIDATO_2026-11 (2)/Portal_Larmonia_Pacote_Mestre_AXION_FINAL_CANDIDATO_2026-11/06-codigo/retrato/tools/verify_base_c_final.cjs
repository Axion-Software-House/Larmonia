// Base C final (pré-Stitch): C-03 decisão × orientação, C-05/C-08 MISA da P-16, C-12 seis camadas.
// Renderização React no servidor com callbacks reais; não substitui QA de navegador.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const fixture=require('../src/data/legacy-v18.json');
let state=structuredClone(fixture.integrated),forms=[],params=new URLSearchParams(),pathname='/professor/inicio/';
let forceReview=false,forceEvolution=false,mapDraftOverride=null,dialogs=[],draftOverrides={};
const cache=new Map();
function load(file){file=path.resolve(file);if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const req=n=>{if(n==='react')return {...React,useState:initial=>React.useState(forceReview&&initial===false?true:forceEvolution&&initial===null?'0':initial)};if(n==='next/navigation')return {useSearchParams:()=>params,usePathname:()=>pathname,useRouter:()=>({push(){},back(){}})};if(n==='next/link')return {__esModule:true,default:({children,...p})=>React.createElement('a',p,children)};
 if(n.includes('infrastructure/portal-provider'))return {usePortal:()=>({state,update:fn=>{state=fn(state)},notice(){}})};
 if(n.includes('organisms/confirm-dialog'))return {ConfirmDialog:p=>{dialogs.push(p);return React.createElement('section',null,p.title,p.children)}};
 if(n.includes('organisms/record-form'))return {RecordForm:p=>{forms.push(p);return React.createElement('form',null,p.fields.map(f=>React.createElement('label',{key:f.name},f.label)));}};
 if(n.includes('infrastructure/use-draft'))return {useDraft:(k,initial)=>({value:draftOverrides[k] || (k.startsWith('map:')&&mapDraftOverride?mapDraftOverride:initial),save(){},clear(){},ready:true,error:''})};
 if(n.startsWith('@/')||n.startsWith('.')){let f=n.startsWith('@/')?path.resolve('src',n.slice(2)):path.resolve(path.dirname(file),n);if(!path.extname(f))f=['.ts','.tsx','.json'].map(x=>f+x).find(f=>fs.existsSync(f));return load(f);}return require(n);};
 Function('require','module','exports',js)(req,m,m.exports);return m.exports;}
const {ScreenPage}=load('src/components/templates/screen-page.tsx');
const {screenRoutes}=load('src/domain/navigation.ts');
function render(screen,j='helena-v',o,extra={}){forms=[];params=new URLSearchParams({...j?{j}:{},...(o?{o}:{}),...extra});pathname=screenRoutes[screen];return renderToStaticMarkup(React.createElement(ScreenPage,{screen}));}
const main=html=>html.split('<main')[1]?.split('</main>')[0]||html;
const text=html=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
let n=0;const ok=(c,m)=>{assert(c,m);n++;};

// ===== C-03 · pedido de apoio: decisão institucional × orientação ao professor
const support=load('src/domain/support.ts');
const P='helena-v';
state=support.createSupport(state,{person:P,kind:'Transições entre propostas',context:'CONTEXTO DO PEDIDO',strategies:['Antecipar a troca'],priority:'Preciso de orientação'},'c03-test','2026-09-20T12:00:00Z');
ok(main(render('C-02','')).includes('Transições entre propostas'),'B. C-02 abre o pedido');
let c03=render('C-03',P,undefined,{s:'c03-test'});
ok(text(c03).includes('CONTEXTO DO PEDIDO')&&text(c03).includes('Transições entre propostas'),'C. C-03 identifica o pedido correto');
ok(!/Nota interna|Tipo de registro|Nota restrita/.test(c03),'C-03 sem nota interna genérica');
ok(c03.includes('Justificativa institucional da decisão')&&c03.includes('Orientação ao professor'),'C-03 separa orientação e justificativa');
const decideUI=(values)=>{draftOverrides['decision-c03-test']=values;forceReview=true;dialogs=[];render('C-03',P,undefined,{s:'c03-test'});forceReview=false;const d=dialogs.find(d=>d.title==='Conferir decisão');assert(d,'dialog');d.onConfirm();delete draftOverrides['decision-c03-test'];};
decideUI({action:'Manter em acompanhamento',text:'INFORMACAO AO PROFESSOR',justification:'JUSTIFICATIVA RESTRITA 1',owner:'Ana Lima',priority:'Regular',deadline:'2026-10-01'});
let r=state.supports.find(s=>s.id==='c03-test');
const rec=r.log.at(-1);
ok(rec.kind==='decision-record'&&rec.internal===true&&rec.text==='JUSTIFICATIVA RESTRITA 1'&&rec.author&&rec.at&&rec.decision==='Manter em acompanhamento'&&rec.changes.length===4,'D. decisão institucional registrada com autoria, data, decisão e alterações');
const pViews=()=>[render('P-06',P,undefined,{s:'c03-test'}),render('P-12',P,undefined,{s:'c03-test'}),render('P-13',P),render('P-03',P),render('P-11','')].join('');
ok(!pViews().includes('JUSTIFICATIVA RESTRITA'),'E. decisão interna não aparece na P-06/P-12/P-13/P-03/P-11');
decideUI({action:'Orientar o professor',text:'ORIENTACAO PUBLICADA',justification:'JUSTIFICATIVA RESTRITA 2',owner:'Ana Lima',priority:'Regular',deadline:'2026-10-02'});
r=state.supports.find(s=>s.id==='c03-test');
ok(r.log.at(-2).kind==='orientation'&&!r.log.at(-2).internal,'F. orientação publicada ao professor');
const p12=render('P-12',P,undefined,{s:'c03-test'});
ok(p12.includes('ORIENTACAO PUBLICADA')&&!p12.includes('JUSTIFICATIVA RESTRITA'),'G. orientação aparece na P-12 sem a justificativa');
decideUI({action:'Solicitar complemento',text:'COMPLEMENTO PEDIDO',justification:'',owner:'Ana Lima',priority:'Alta',deadline:'2026-10-03'});
r=state.supports.find(s=>s.id==='c03-test');
ok(r.state==='Precisa de complemento'&&support.actor(r)==='Aguardando professor'&&r.log.at(-1).kind==='decision'&&!r.log.at(-1).internal,'H. pedido de complemento registrado sem entrada restrita vazia');
const pv=pViews();
ok(pv.includes('COMPLEMENTO PEDIDO')&&pv.includes('ORIENTACAO PUBLICADA')&&!pv.includes('JUSTIFICATIVA RESTRITA'),'I. professor recebe só o conteúdo compartilhável');
ok(JSON.stringify(support.publicLog(r)).indexOf('JUSTIFICATIVA')<0,'I. publicLog sem justificativa');
c03=render('C-03',P,undefined,{s:'c03-test'});
ok(text(c03).includes('CONTEXTO DO PEDIDO')&&c03.includes('JUSTIFICATIVA RESTRITA 2')&&c03.includes('Justificativa institucional · restrita à Coordenação'),'J. C-03 preserva pedido/contexto e mostra a justificativa só à Coordenação');
// compatibilidade: entrada antiga internal:true (formato "Nota interna") continua preservada e restrita
state.supports=state.supports.map(s=>s.id==='c03-test'?{...s,log:[...s.log,{text:'NOTA ANTIGA',at:'2026-09-21T10:00:00Z',author:'Coordenação',kind:'decision',internal:true,changes:[]}]}:s);
ok(render('C-03',P,undefined,{s:'c03-test'}).includes('Registro institucional anterior · restrito à Coordenação')&&!pViews().includes('NOTA ANTIGA'),'compatibilidade: registro antigo preservado, restrito e não criável pela interface');
console.log(`C-03: ${n} verificações (A–J + compatibilidade).`);let n3=n;

// ===== C-05 / C-08 · mesma observação MISA da P-16
const child=fixture.people.find(p=>/IM2/.test(p.nucleus));
forceEvolution=true;forms=[];render('P-16',child.id);forceEvolution=false;
let f=forms.find(f=>f.id.startsWith('evolution:'+child.id));ok(f,'A. formulário da P-16 final');
state=f.onSave(state,{date:'2026-09-14',dimensions:'Movimento, Acolhimento',text:'RESPOSTA MISA',support:'MEDIACAO MISA',next:'CONVITE MISA'});
const ev=state.professor.approved.evolution[0];
ok(ev.dimensions.join()==='Movimento,Acolhimento'&&ev.next==='CONVITE MISA'&&ev.reference,'A. P-16 salva referência, Movimento, Acolhimento, resposta, mediação e próximo convite');
state.professor.approved.evolution.push({id:'legacy-ev',person:child.id,stage:ev.stage,reference:ev.reference,date:'2026-08-01',text:'REGISTRO ANTIGO',support:'',author:'Prof(a) Marina Alves',at:'2026-08-01T10:00:00Z'});
const block=(html,id)=>{const i=html.indexOf('data-observation="'+id+'"');assert(i>0,'obs '+id);return text(html.slice(i,html.indexOf('</div>',html.indexOf('Próximo convite',i))));};
const c05=render('C-05',child.id),c08=render('C-08',child.id);
ok(c05.includes('/coordenacao/')&&!main(c05).includes('/professor/'),'B. C-05 abre a Jornada no perfil Coordenação');
const b05=block(c05,ev.id),b08=block(c08,ev.id);
for(const s of ['Referência observada: '+ev.reference,'Dimensões MISA: Movimento, Acolhimento','Resposta observada: RESPOSTA MISA','Mediação: MEDIACAO MISA','Próximo convite: CONVITE MISA',ev.author,ev.stage])ok(b05.includes(s),'C. C-05 mostra '+s);
ok(b05===b08,'D. C-08 mostra exatamente a mesma observação da C-05');
ok(block(c05,'legacy-ev').includes('Dimensão não registrada')&&block(c08,'legacy-ev').includes('Dimensão não registrada')&&c05.includes('REGISTRO ANTIGO'),'E. registro antigo visível sem dimensão inferida');
for(const h of [c05,c08,render('P-16',child.id)])ok(!/Nível [1-5]|score|percentual de|ranking|média geral/i.test(text(main(h)).replace(/sem níveis[^.]*\./gi,'')),'F. nenhuma tela cria nível MISA');
ok(!state.professor.approved.evolution.some(e=>e.level||e.score),'F. registro sem nível/score');
const inst=render('C-05','helena-v');ok(!inst.includes('Evolução da criança · MISA'),'C-05 instrumental sem bloco MISA');
console.log(`C-05/C-08: ${n-n3} verificações (A–F).`);let n5=n;

// ===== C-12 / P-07 · seis camadas independentes
const {saveIndication,PresentationForm}=load('src/features/professor/experiences.tsx');
const S='helena-v';
state=saveIndication(S)(state,{type:'Recital / apresentação',edition:'Recital Larmonia 2026',reading:'Apto com acompanhamento',contribution:'CONTRIBUICAO',evidence:'EVIDENCIA'});
let ind=state.indications.at(-1);
ok(ind.state==='Em análise'&&ind.participation==='Não confirmada'&&!ind.family,'1. P-07 indica: sem aprovação, vaga ou participação');
const decision=(values)=>{render('C-12','',undefined,{'item-experiences':ind.id});const f=forms.find(f=>f.id==='experience-decision:'+ind.id);assert(f,'form C-12');state=f.onSave(state,values);ind=state.indications.find(i=>i.id===ind.id);};
render('C-12','',undefined,{'item-experiences':ind.id});
ok(forms.some(f=>f.id==='experience-decision:'+ind.id),'2. C-12 recebe a indicação');
const base={decision:'Em análise',family:'Aguardando',conditions:'Não',participation:'Não confirmada',text:'Em análise inicial'};
ok(ind.reading==='Apto com acompanhamento','3. leitura pedagógica registrada pelo professor e preservada');
assert.throws(()=>decision({...base,participation:'Confirmada'}),/Confirmação requer/);n++;
decision({...base,decision:'Favorável',conditions:'Sim',text:'DECISAO FAVORAVEL'});
ok(ind.state==='Favorável'&&ind.participation==='Não confirmada'&&ind.family==='Aguardando'&&ind.reading==='Apto com acompanhamento','4. decisão favorável não confirma participação nem altera família/leitura');
let t=ind.history[0].transition;ok(t.author&&t.at&&t.changes.join('|')==='Decisão: Em análise → Favorável|Condições: Não → Sim'&&t.justification==='DECISAO FAVORAVEL','4. histórico com autoria, data, anterior → posterior e justificativa');
decision({...base,decision:'Favorável',conditions:'Sim',family:'Confirmou interesse',text:'DECISAO FAVORAVEL'});
ok(ind.family==='Confirmou interesse'&&ind.participation==='Não confirmada'&&ind.history[0].transition.changes.join()==='Família: Aguardando → Confirmou interesse','5. resposta da família é camada própria');
const presBefore=(state.presentations||[]).length;
decision({...base,decision:'Favorável',conditions:'Sim',family:'Confirmou interesse',participation:'Confirmada',text:'DECISAO FAVORAVEL'});
ok(ind.participation==='Confirmada'&&ind.history[0].transition.changes.join()==='Participação: Não confirmada → Confirmada'&&(state.presentations||[]).length===presBefore,'6. confirmação não cria apresentação automaticamente');
ok(ind.history.length===3&&ind.history[2].state==='Em análise','decisões anteriores preservadas (sem sobrescrita)');
forms=[];renderToStaticMarkup(React.createElement(PresentationForm,{personId:S,old:{},onDone(){}}));
f=forms.find(f=>f.id==='presentation:'+S+':new');
const pv0={song:'CANCAO TESTE',composer:'Autor',arrangement:'',duration:'200',eventDate:'10/10/2026',formation:'Solo',preparation:'Em ensaio',accompaniment:'',care:'',['member-'+S]:'Participa',['role-'+S]:'Piano'};
assert.throws(()=>f.onSave(state,pv0),/180 segundos/);n++;
state=f.onSave(state,{...pv0,duration:'170'});
const pres=state.presentations[0];ind=state.indications.find(i=>i.id===ind.id);
ok(pres.preparation==='Em ensaio'&&ind.participation==='Confirmada'&&ind.state==='Favorável','7. preparação registrada sem alterar confirmação/decisão (regra de 3 minutos mantida)');
render('C-12','',undefined,{'item-experiences':ind.id,'item-presentations':pres.id});
f=forms.find(f=>f.id==='performance:'+pres.id);ok(f,'8. formulário de realização');
state=f.onSave(state,{text:'REALIZACAO',['presence-'+S]:'Presente',['note-'+S]:''});
ind=state.indications.find(i=>i.id===ind.id);
ok(state.presentations[0].preparation==='Realizada'&&ind.participation==='Confirmada'&&ind.history.length===3,'8. realização registrada sem reescrever as outras camadas');
const html=render('C-12','',undefined,{'item-experiences':ind.id});
const layers=[...html.matchAll(/data-layer="([a-z]+)"/g)].map(m=>m[1]);
ok(layers.join()==='leitura,decisao,familia,confirmacao,preparacao,realizacao','seis camadas renderizadas em ordem');
ok(text(html).includes('Apto com acompanhamento')&&text(html).includes('participação: Presente')&&text(html).includes('Participação: Não confirmada → Confirmada'),'camadas e histórico visíveis na C-12');
const c09=render('C-09','',undefined,{'item-experiences':ind.id});ok(!c09.includes('data-layer='),'C-09 não usa camadas do Recital');
// ===== C-12 · edição e leitura inicial (verificação final da Etapa 9)
{
const R='Recital / apresentação',E25='Recital Larmonia 2025',E26='Recital Larmonia 2026';
state=saveIndication('lia-t')(state,{type:R,edition:E26,contribution:'C',evidence:'E'});
ok(state.indications.at(-1).reading===''&&state.indications.at(-1).state==='Em análise','5. nova indicação sem leitura começa Não avaliado (sem presumir Apto)');
state=saveIndication('leo-t')(state,{type:R,edition:E26,reading:'Não avaliado',contribution:'C',evidence:'E'});
ok(state.indications.at(-1).reading==='','5. "Não avaliado" grava leitura vazia');
state=saveIndication('bruno-v')(state,{type:R,edition:E26,reading:'Apto para esta edição',contribution:'C',evidence:'E'});
ok(state.indications.at(-1).reading==='Apto para esta edição'&&state.indications.at(-1).author,'6. Apto só com leitura registrada, com autoria');
assert.throws(()=>saveIndication('ana-v')(state,{type:R,edition:'',contribution:'C',evidence:'E'}),/edição/);n++;
// confirmação de 2025 para caio-g (demonstrativa)
state={...state,indications:[...state.indications,{id:'v-caio-25',type:R,edition:E25,person:'caio-g',reading:'Apto para esta edição',state:'Favorável',conditions:'Sim',family:'Confirmou interesse',participation:'Confirmada',history:[]}]};
forms=[];renderToStaticMarkup(React.createElement(PresentationForm,{personId:S,old:{edition:E26},onDone(){}}));
let pf=forms.find(f=>f.id==='presentation:'+S+':new:'+E26);
const vis=pf.fields.filter(x=>!x.when||x.when({edition:E26})).map(x=>x.name);
ok(!vis.includes('member-caio-g')&&vis.includes('member-'+S),'1. confirmação de 2025 não habilita participante em 2026');
let before=state.presentations.length;
state=pf.onSave(state,{song:'DUO',composer:'A',duration:'100',eventDate:'A definir',formation:'Grupo',preparation:'Em ensaio',['member-'+S]:'Participa',['role-'+S]:'Violino','member-caio-g':'Participa','role-caio-g':'Guitarra'});
let np=state.presentations[0];
ok(np.edition===E26&&np.members.join()===S&&state.presentations.length===before+1,'2. apresentação grava a edição da confirmação e só participantes confirmados nela');
forms=[];renderToStaticMarkup(React.createElement(PresentationForm,{personId:'caio-g',old:{edition:E25},onDone(){}}));
pf=forms.find(f=>f.id==='presentation:caio-g:new:'+E25);
assert.throws(()=>pf.onSave(state,{song:'X',composer:'A',duration:'100',eventDate:'A definir',formation:'Dupla',preparation:'Em ensaio','member-caio-g':'Participa',['member-'+S]:'Participa'}),/formação/);n++;
state=pf.onSave(state,{song:'CANCAO 2025',composer:'A',duration:'100',eventDate:'A definir',formation:'Solo',preparation:'Em ensaio','member-caio-g':'Participa','role-caio-g':'Guitarra'});
ok(state.presentations[0].edition===E25,'3. apresentação de 2025 preserva sua edição');
const {presentationsOf}=load('src/domain/recital.ts');
const i25=state.indications.find(i=>i.id==='v-caio-25');
ok(presentationsOf(state,i25).map(p=>p.song).join()==='CANCAO 2025'&&!presentationsOf(state,{person:'caio-g',edition:E26}).length,'4. repertório por edição, sem misturar 2025 e 2026');
// apresentação antiga sem edição não é atribuída
state={...state,presentations:[...state.presentations,{id:'legacy-p',song:'ANTIGA',members:[S],duration:90}]};
ok(!presentationsOf(state,ind).some(p=>p.id==='legacy-p'),'apresentação sem edição não migra para a edição atual');
}
console.log(`C-12/P-07: ${n-n5} verificações (1–8, edição, leitura inicial, independência e histórico).`);
console.log(`BASE C FINAL: ${n} verificações OK.`);
