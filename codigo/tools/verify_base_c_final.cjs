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
 /* F2 (10/12/2026, autorizado pelo responsável): a C-02/C-03 lê e grava no servidor; aqui, API simulada sobre o mesmo estado, com a regra única decide() que o servidor aplica (src/server/servicos/coordenacao/pedidos.ts). */if(n.includes('infrastructure/api-portal'))return apiStub;
 if(n.includes('infrastructure/use-draft'))return {useDraft:(k,initial)=>({value:draftOverrides[k] || (k.startsWith('map:')&&mapDraftOverride?mapDraftOverride:initial),save(){},clear(){},ready:true,error:''})};
 if(n.startsWith('@/')||n.startsWith('.')){let f=n.startsWith('@/')?path.resolve('src',n.slice(2)):path.resolve(path.dirname(file),n);if(!path.extname(f))f=['.ts','.tsx','.json'].map(x=>f+x).find(f=>fs.existsSync(f));return load(f);}return require(n);};
 Function('require','module','exports',js)(req,m,m.exports);return m.exports;}
const apiStub={
 useLeitura:p=>({dados:p?apiLer(p):undefined,erro:'',carregando:false,recarregar(){}}),
 lerApi:async p=>apiLer(p),
 enviarApi:async(p,corpo)=>apiCoord.trata(p)?apiCoord.enviar(p,corpo):apiEnviar(p,corpo),
 novaChave:()=>'chave-verificador',ErroApi:Error};
const apiCoord=require('./api-simulada-coordenacao.cjs').criarApiCoordenacao({load,getState:()=>state,setState:x=>{state=x},autor:'Coordenação',getParams:()=>params});
function apiItem(s){const SP=load('src/domain/support.ts'),Q=load('src/domain/support-queue.ts'),{personById}=load('src/data/catalog.ts');const pe=personById(s.person);
 return {id:s.id,jornadaId:s.person,pessoaNome:pe?.name||'',descricao:pe?.instrument||'',nucleoId:'',nucleoNome:pe?.nucleus||'',assunto:s.kind,prioridadeProfessor:s.priority,prioridadeCoordenacao:s.coordPriority||null,situacao:s.state,responsavel:s.responsible||null,docente:s.log.find(l=>l.kind==='request')?.author||null,ator:SP.actor(s),fila:Q.queueStatus(s),responsavelPrincipal:s.holder?{id:s.holder.id,nome:s.holder.name}:null,novidade:'',prazo:s.deadline||null,criadoEm:s.log[0]?.at||'',encaminhamento:null,podeAssumir:false,historicoEsperado:s.log.length};}
function apiLer(p){let m;
 if(p==='/api/sessao/')return {autenticado:true,competencias:['coordenacao']};
 if(p==='/api/coordenacao/apoio/')return state.supports.map(apiItem);
 if((m=p.match(/^\/api\/coordenacao\/apoio\/([^/]+)\/$/))){const s=state.supports.find(x=>x.id===m[1]);return s&&{...apiItem(s),contexto:s.context,estrategias:s.strategies,destinosTransferencia:[],avaliarNaReabertura:[],historico:[],registro:s.log,encaminhamentos:[],souResponsavel:false,podeReatribuir:false};}
 const c=apiCoord.ler(p);if(c!==undefined)return c;
 return undefined;}
function apiEnviar(p,c){let m;
 if((m=p.match(/^\/api\/coordenacao\/apoio\/([^/]+)\/conducao\/$/)))state=load('src/domain/support.ts').decide(state,m[1],{action:c.acao,internal:false,text:c.texto,justification:c.justificativa,owner:c.responsavel,priority:c.prioridade,deadline:c.prazo||'',expectedLogLength:c.historicoEsperado,purpose:c.finalidade,reason:c.motivo,requestReply:c.solicitarResposta,pertinence:c.pertinencia},'2026-09-20T12:30:00Z','Coordenação','coordenacao');
 return {repetida:false};}
const {ScreenPage}=load('src/components/templates/screen-page.tsx');
const {screenRoutes}=load('src/domain/navigation.ts');
function render(screen,j='helena-v',o,extra={}){forms=[];params=new URLSearchParams({...j?{j}:{},...(o?{o}:{}),...extra});pathname=screenRoutes[screen];return renderToStaticMarkup(React.createElement(ScreenPage,{screen}));}
(async () => {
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
/* F2 (09/12/2026, autorizado pelo responsável): a P-12 lê do servidor, que entrega só as entradas públicas (tests/fase1/professor-apoio.test.ts, GOV-06/C1). */ok(r.log.filter(l=>!l.internal).some(l=>l.text==='ORIENTACAO PUBLICADA')&&!r.log.filter(l=>!l.internal).some(l=>/JUSTIFICATIVA RESTRITA/.test(l.text||''))&&!p12.includes('JUSTIFICATIVA RESTRITA'),'G. orientação pública sem a justificativa (o que a P-12 recebe do servidor)');
decideUI({action:'Solicitar complemento',text:'COMPLEMENTO PEDIDO',justification:'',owner:'Ana Lima',priority:'Alta',deadline:'2026-10-03'});
r=state.supports.find(s=>s.id==='c03-test');
ok(r.state==='Precisa de complemento'&&support.actor(r)==='Aguardando professor'&&r.log.at(-1).kind==='decision'&&!r.log.at(-1).internal,'H. pedido de complemento registrado sem entrada restrita vazia');
const pv=pViews();
/* F2: telas P leem do servidor; o conteúdo compartilhável é o publicLog (abaixo), o mesmo que o servidor entrega */ok(JSON.stringify(support.publicLog(r)).includes('COMPLEMENTO PEDIDO')&&JSON.stringify(support.publicLog(r)).includes('ORIENTACAO PUBLICADA')&&!pv.includes('JUSTIFICATIVA RESTRITA'),'I. professor recebe só o conteúdo compartilhável');
ok(JSON.stringify(support.publicLog(r)).indexOf('JUSTIFICATIVA')<0,'I. publicLog sem justificativa');
c03=render('C-03',P,undefined,{s:'c03-test'});
ok(text(c03).includes('CONTEXTO DO PEDIDO')&&c03.includes('JUSTIFICATIVA RESTRITA 2')&&c03.includes('Justificativa institucional · restrita à Coordenação'),'J. C-03 preserva pedido/contexto e mostra a justificativa só à Coordenação');
// compatibilidade: entrada antiga internal:true (formato "Nota interna") continua preservada e restrita
state.supports=state.supports.map(s=>s.id==='c03-test'?{...s,log:[...s.log,{text:'NOTA ANTIGA',at:'2026-09-21T10:00:00Z',author:'Coordenação',kind:'decision',internal:true,changes:[]}]}:s);
ok(render('C-03',P,undefined,{s:'c03-test'}).includes('Registro institucional anterior · restrito à Coordenação')&&!pViews().includes('NOTA ANTIGA'),'compatibilidade: registro antigo preservado, restrito e não criável pela interface');
console.log(`C-03: ${n} verificações (A–J + compatibilidade).`);let n3=n;

// ===== C-05 / C-08 · mesma observação MISA da P-16
const child=fixture.people.find(p=>/IM2/.test(p.nucleus));
// F2 (09/12/2026, autorizado pelo responsável): a P-16 grava no servidor (tests/fase1/misa-marco.test.ts e tests/fase0 ESC-08); a C-05 e a C-08 seguem no estado, então a observação entra pela regra única saveMisaObservation, com as mesmas dimensões.
let f;ok(render('P-16',child.id).includes('Evolução da criança'),'A. P-16 final renderiza');
{const SR=load('src/domain/shared-rules.ts'),stg=child.nucleus.match(/IM[123]/)[0],ref=require('../src/data/pedagogy.json').im[stg].refs[0];state=SR.saveMisaObservation(state,{date:'2026-09-14',text:'RESPOSTA MISA',support:'MEDIACAO MISA',next:'CONVITE MISA'},{personId:child.id,stage:stg,reference:ref,old:undefined,author:'Prof(a) Marina Alves',today:'2026-09-14',dimensions:['Movimento','Acolhimento']});}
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
const {saveIndication}=load('src/features/professor/experiences.tsx');
const S='helena-v';
state=saveIndication(S)(state,{type:'Recital / apresentação',edition:'Recital Larmonia 2026',reading:'Apto com acompanhamento',contribution:'CONTRIBUICAO',evidence:'EVIDENCIA'});
let ind=state.indications.at(-1);
ok(ind.state==='Em análise'&&ind.participation==='Não confirmada'&&!ind.family,'1. P-07 indica: sem aprovação, vaga ou participação');
const decision=async (values)=>{render('C-12','',undefined,{'item-experiences':ind.id});const f=forms.find(f=>f.id==='experience-decision:'+ind.id);assert(f,'form C-12');await f.onSubmit(values);ind=state.indications.find(i=>i.id===ind.id);};
render('C-12','',undefined,{'item-experiences':ind.id});
ok(forms.some(f=>f.id==='experience-decision:'+ind.id),'2. C-12 recebe a indicação');
const base={decision:'Em análise',family:'Aguardando',conditions:'Não',participation:'Não confirmada',text:'Em análise inicial'};
ok(ind.reading==='Apto com acompanhamento','3. leitura pedagógica registrada pelo professor e preservada');
await assert.rejects(()=>decision({...base,participation:'Confirmada'}),/Confirmação requer/);n++;
await decision({...base,decision:'Favorável',conditions:'Sim',text:'DECISAO FAVORAVEL'});
ok(ind.state==='Favorável'&&ind.participation==='Não confirmada'&&ind.family==='Aguardando'&&ind.reading==='Apto com acompanhamento','4. decisão favorável não confirma participação nem altera família/leitura');
let t=ind.history[0].transition;ok(t.author&&t.at&&t.changes.join('|')==='Decisão: Em análise → Favorável|Condições: Não → Sim'&&t.justification==='DECISAO FAVORAVEL','4. histórico com autoria, data, anterior → posterior e justificativa');
await decision({...base,decision:'Favorável',conditions:'Sim',family:'Confirmou interesse',text:'DECISAO FAVORAVEL'});
ok(ind.family==='Confirmou interesse'&&ind.participation==='Não confirmada'&&ind.history[0].transition.changes.join()==='Família: Aguardando → Confirmou interesse','5. resposta da família é camada própria');
const presBefore=(state.presentations||[]).length;
await decision({...base,decision:'Favorável',conditions:'Sim',family:'Confirmou interesse',participation:'Confirmada',text:'DECISAO FAVORAVEL'});
ok(ind.participation==='Confirmada'&&ind.history[0].transition.changes.join()==='Participação: Não confirmada → Confirmada'&&(state.presentations||[]).length===presBefore,'6. confirmação não cria apresentação automaticamente');
ok(ind.history.length===3&&ind.history[2].state==='Em análise','decisões anteriores preservadas (sem sobrescrita)');
/* F2 (09/12/2026, autorizado pelo responsável): a P-07 prepara a apresentação no servidor (ESC-16: duração, formação e confirmados na edição em tests/fase1/coordenacao-recital.test.ts e tests/fase0 ESC-16/17); a C-12 segue no estado, então a apresentação preparada entra direto nele. */
state={...state,presentations:[{id:'pres-teste',edition:ind.edition,song:'CANCAO TESTE',composer:'Autor',arrangement:'',duration:170,eventDate:'10/10/2026',formation:'Solo',preparation:'Em ensaio',accompaniment:'',care:'',members:[S],roles:{[S]:'Piano'},version:1},...(state.presentations||[])]};
const pres=state.presentations[0];ind=state.indications.find(i=>i.id===ind.id);
ok(pres.preparation==='Em ensaio'&&ind.participation==='Confirmada'&&ind.state==='Favorável','7. preparação registrada sem alterar confirmação/decisão (regra de 3 minutos mantida)');
render('C-12','',undefined,{'item-experiences':ind.id,'item-presentations':pres.id});
f=forms.find(f=>f.id==='performance:'+pres.id);ok(f,'8. formulário de realização');
await f.onSubmit({text:'REALIZACAO',['presence-'+S]:'Presente',['note-'+S]:''});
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
/* F2 (09/12/2026, autorizado pelo responsável): a P-07 prepara a apresentação no servidor (ESC-16: duração, formação e confirmados na edição em tests/fase1/coordenacao-recital.test.ts e tests/fase0 ESC-16/17); a C-12 segue no estado, então a apresentação preparada entra direto nele. */
state={...state,presentations:[{id:'pres-25',edition:E25,song:'CANCAO 2025',composer:'A',duration:100,eventDate:'A definir',formation:'Solo',preparation:'Em ensaio',members:['caio-g'],roles:{'caio-g':'Guitarra'},version:1},{id:'pres-26',edition:E26,song:'DUO',composer:'A',duration:100,eventDate:'A definir',formation:'Grupo',preparation:'Em ensaio',members:[S],roles:{[S]:'Violino'},version:1},...state.presentations]};
const {presentationsOf}=load('src/domain/recital.ts');
const i25=state.indications.find(i=>i.id==='v-caio-25');
ok(presentationsOf(state,i25).map(p=>p.song).join()==='CANCAO 2025'&&!presentationsOf(state,{person:'caio-g',edition:E26}).length,'4. repertório por edição, sem misturar 2025 e 2026');
// apresentação antiga sem edição não é atribuída
state={...state,presentations:[...state.presentations,{id:'legacy-p',song:'ANTIGA',members:[S],duration:90}]};
ok(!presentationsOf(state,ind).some(p=>p.id==='legacy-p'),'apresentação sem edição não migra para a edição atual');
}
console.log(`C-12/P-07: ${n-n5} verificações (1–8, edição, leitura inicial, independência e histórico).`);
console.log(`BASE C FINAL: ${n} verificações OK.`);
})().catch((e)=>{console.error(e);process.exit(1);});
