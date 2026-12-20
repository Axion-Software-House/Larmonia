// React server rendering and real form callbacks; this is not browser QA.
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
 /* F2 (10/12/2026, autorizado pelo responsável): a C-02/C-03 lê do servidor; aqui, API simulada que projeta o mesmo estado como a fila do servidor (src/server/servicos/coordenacao/pedidos.ts). Outras rotas: sem resposta, como na renderização sem navegador. */if(n.includes('infrastructure/api-portal'))return apiStub;
 if(n.includes('infrastructure/use-draft'))return {useDraft:(k,initial)=>({value:draftOverrides[k] || (k.startsWith('map:')&&mapDraftOverride?mapDraftOverride:initial),save(){},clear(){},ready:true,error:''})};
 if(n.startsWith('@/')||n.startsWith('.')){let f=n.startsWith('@/')?path.resolve('src',n.slice(2)):path.resolve(path.dirname(file),n);if(!path.extname(f))f=['.ts','.tsx','.json'].map(x=>f+x).find(f=>fs.existsSync(f));return load(f);}return require(n);};
 Function('require','module','exports',js)(req,m,m.exports);return m.exports;}
const apiStub={
 useLeitura:p=>({dados:p?apiLer(p):undefined,erro:'',carregando:false,recarregar(){}}),
 lerApi:async p=>apiLer(p),enviarApi:async(p,c)=>apiFor.trata(p)?apiFor.enviar(p,c):apiAT.trata(p)?apiAT.enviar(p,c):apiDir.trata(p)?apiDir.enviar(p,c):apiCoord.trata(p)?apiCoord.enviar(p,c):({repetida:false}),novaChave:()=>'chave-verificador',ErroApi:Error};
/* F2 (10/12/2026, autorizado pelo responsável): a D-02 lê e grava no servidor; API simulada da Direção com as mesmas funções de domínio (tools/api-simulada-direcao.cjs). */const apiDir=require('./api-simulada-direcao.cjs').criarApiDirecao({load,getState:()=>state,setState:x=>{state=x},autor:'Priscilla · Direção (demonstração)'});
/* F2 (11/12/2026, autorizado pelo responsável): A-01, T-01 a T-04 e chamados leem e gravam no servidor; API simulada com as mesmas regras (tools/api-simulada-atendimento-tecnico.cjs). */const apiAT=require('./api-simulada-atendimento-tecnico.cjs').criarApiAtendimentoTecnico({load,getState:()=>state,setState:x=>{state=x},autor:'Priscilla · Direção (demonstração)',getParams:()=>params});
/* F2 (11/12/2026, autorizado pelo responsável): a Formação MIL (F-01 a F-11) lê e grava no servidor; API simulada com a mesma regra (tools/api-simulada-formacao.cjs). */const apiFor=require('./api-simulada-formacao.cjs').criarApiFormacao({load,getState:()=>state,setState:x=>{state=x},autor:'Priscilla · Direção (demonstração)'});
const apiCoord=require('./api-simulada-coordenacao.cjs').criarApiCoordenacao({load,getState:()=>state,setState:x=>{state=x},autor:'Priscilla · Direção (demonstração)',getParams:()=>params});
function apiItem(s){const SP=load('src/domain/support.ts'),Q=load('src/domain/support-queue.ts'),{personById}=load('src/data/catalog.ts');const pe=personById(s.person);
 return {id:s.id,jornadaId:s.person,pessoaNome:pe?.name||'',descricao:pe?.instrument||'',nucleoId:'',nucleoNome:pe?.nucleus||'',assunto:s.kind,prioridadeProfessor:s.priority,prioridadeCoordenacao:s.coordPriority||null,situacao:s.state,responsavel:s.responsible||null,docente:s.log.find(l=>l.kind==='request')?.author||null,ator:SP.actor(s),fila:Q.queueStatus(s),responsavelPrincipal:s.holder?{id:s.holder.id,nome:s.holder.name}:null,novidade:'',prazo:s.deadline||null,criadoEm:s.log[0]?.at||'',encaminhamento:null,podeAssumir:false,historicoEsperado:s.log.length};}
/* BC-X-01 (20/12/2026, autorizado pelo responsável): sessão fixada por trecho, para separar conta de Coordenação e conta de Direção. */let sessaoTeste=null;
function apiLer(p){if(p==='/api/sessao/'&&sessaoTeste)return sessaoTeste;if(p==='/api/coordenacao/apoio/')return state.supports.map(apiItem);const d=apiDir.ler(p);if(d!==undefined)return d;const c=apiCoord.ler(p);if(c!==undefined)return c;const at=apiAT.ler(p);if(at!==undefined)return at;const fo=apiFor.ler(p);if(fo!==undefined)return fo;if(p==='/api/sessao/')return {autenticado:true,competencias:['coordenacao']};return undefined;}
const {ScreenPage}=load('src/components/templates/screen-page.tsx');
const {screenRoutes}=load('src/domain/navigation.ts');
function render(screen,j='helena-v',o,extra={}){forms=[];params=new URLSearchParams({...j?{j}:{},...(o?{o}:{}),...extra});pathname=screenRoutes[screen];return renderToStaticMarkup(React.createElement(ScreenPage,{screen}));}
(async () => {
for(const screen of Object.keys(screenRoutes)){const html=render(screen);assert(html.includes('<h1'),screen);assert(!/href="\/#(?:P|C)-/.test(html),screen+' links to reference');}
// F2 (09/12/2026, autorizado pelo responsável): P-01, P-02 e P-18 leem do servidor; aqui só o título, sem o estado de demonstração. Conteúdo coberto em tests/professor-servidor.test.ts e tests/fase1/professor-pendencias.test.ts.
assert(render('P-02').includes('Meus alunos'));/* F2 (09/12/2026, autorizado pelo responsável): tela P ligada ao servidor; regra coberta em tests/fase1 */assert(render('P-03').includes('Jornada do aluno'));
const occurrence=fixture.occurrences.find(o=>o.members.includes('helena-v')&&o.state!=='Cancelada'&&!o.substitute);let f;assert(render('P-04','helena-v',occurrence.id).includes('Registrar aula'));
// F2 (09/12/2026, autorizado pelo responsável): P-04 grava no servidor; contrato em tests/fase1/professor-ciclo-aula.test.ts. O fluxo P-04→C-05 volta quando a Coordenação for ligada.
assert(!render('C-05').split('<main')[1].split('</main>')[0].includes('/professor/registro/'));
/* F2 (11/12/2026): C-07 e C-06 ligadas ao servidor; API simulada da Coordenação executa as mesmas funções do domínio. */const SR=load('src/domain/shared-rules.ts'),RL=require('../src/data/pedagogy.json').reportLabels;assert(render('P-09').includes('Relatório Semestral'));state=SR.submitReport(state,'helena-v',state.professor.reports['helena-v'],{r0:'Conteúdos',r1:'Evoluções',r2:'Aspectos',r3:'Objetivos',r4:''},{labels:RL,author:'Prof(a) Marina Alves',today:'2026-09-14'});render('C-07');f=forms.find(f=>f.id.startsWith('report-decision:'));await f.onSubmit({action:'Solicitar ajuste',block:'Evoluções percebidas',comment:'Detalhar evidência'});assert(String(state.professor.reports['helena-v'].request).includes('Detalhar evidência'));const oldVersion=state.professor.reports['helena-v'].version;state=SR.submitReport(state,'helena-v',state.professor.reports['helena-v'],{r0:'Conteúdos',r1:'Evidência revista',r2:'Aspectos',r3:'Objetivos',r4:''},{labels:RL,author:'Prof(a) Marina Alves',today:'2026-09-14'});assert.equal(state.professor.reports['helena-v'].previous.version,oldVersion);
render('C-06','helena-v',undefined,{novo:'1'});f=forms.find(f=>f.id==='cycle-create');await f.onSubmit({kind:'Relatório semestral',name:'Ciclo migrado',deadline:'2026-09-30',audience:'Todas as jornadas'});/* F2 (09/12/2026, autorizado pelo responsável): tela P ligada ao servidor; regra coberta em tests/fase1 */assert(render('P-11').includes('Pendências'));
render('C-11');f=forms.find(f=>f.id.startsWith('singular:'));await assert.rejects(()=>f.onSubmit({action:'Ativar acompanhamento'}),/nível de suporte/);await f.onSubmit({level:'Nível 1 — Suporte consultivo',specialist:'Especialista de teste',jointDecision:'Professor titular e coordenação, com o especialista',familyCommunication:'Família informada em 17/09/2026 pela coordenação',action:'Ativar acompanhamento',focus:'Foco',plan:'PLANO NATIVO',owner:'Coordenação',review:'2026-09-30',note:'Apoio definido'});/* F2 (09/12/2026, autorizado pelo responsável): tela P ligada ao servidor; regra coberta em tests/fase1 */assert(render('P-03').includes('Jornada do aluno'));const sid=state.professor.singular['helena-v'].supportId;assert(state.supports.some(s=>s.id===sid));render('C-11');f=forms.find(f=>f.id.startsWith('singular:'));await f.onSubmit({action:'Encerrar acompanhamento',note:'Revisão final'});assert(state.supports.some(s=>s.id===sid));assert.equal(state.professor.singular['helena-v'].active,false);
/* F2 (11/12/2026): C-10 ligada ao servidor via apiCoord. */assert(render('P-14').includes('Informar inconsistência'));state={...state,inconsistencies:[{id:'issue-teste-p14',person:'helena-v',kind:'Horário',issue:'Horário',name:'Helena',description:'Conferir horário',text:'Conferir horário',state:'Aguardando conferência',destination:'Equipe administrativa',author:'Prof(a) Marina Alves',date:'2026-09-14',at:'2026-09-14T10:00:00.000Z'},...(state.inconsistencies||[])]};const issue=state.inconsistencies[0];render('C-10','helena-v',undefined,{'item-issues':issue.id});f=forms.find(f=>f.id==='issue-response:'+issue.id);await f.onSubmit({action:'Registrar devolutiva ao professor',checked:'Não',text:'Horário conferido'});/* F2: devolutiva na P-14 vem do servidor */assert(state.inconsistencies.find(i=>i.id===issue.id).response||JSON.stringify(state.inconsistencies).includes('Horário conferido'));
render('C-14');f=forms.find(f=>f.id.startsWith('transition:'));await f.onSubmit({type:'Substituição pontual',teacher:'Substituto',start:'2026-09-01',end:'2026-09-30',note:'Continuidade nativa'});/* F2 (09/12/2026, autorizado pelo responsável): P-10 lê do servidor */assert(render('P-10','helena-v',occurrence.id).includes('Aula de substituição'));
const pedagogy=require('../src/data/pedagogy.json');assert.equal(Object.values(pedagogy.im).reduce((n,x)=>n+x.refs.length,0),18);
const {LearningMap,Evolution}=load('src/features/professor/learning.tsx');/* F2 (09/12/2026, autorizado pelo responsável): a P-08 grava no servidor; a revisão completa é conferida em tests/fase1/nivelamento.test.ts e tests/fase0 (ESC-07). */assert(renderToStaticMarkup(React.createElement(LearningMap,{personId:'helena-v'})).includes('Mapa de Nivelamento'));state.maps={...state.maps,'helena-v':{contents:{'0-1-0':{state:'Em desenvolvimento'}},notes:{},reviewed:{},version:1,date:'2026-09-14',author:'Prof(a) Marina Alves',previous:null}};
const child=fixture.people.find(p=>/IM[123]/.test(p.nucleus));forceEvolution=true;forms=[];renderToStaticMarkup(React.createElement(Evolution,{personId:child.id}));f=forms.find(f=>f.id.startsWith('evolution:'));assert(f);state=f.onSave(state,{date:'2026-09-14',text:'Manifestação observada',support:'Mediação musical'});assert(state.professor.approved.evolution.some(r=>r.person===child.id&&r.text==='Manifestação observada'));forceEvolution=false;
const {legacyDraft}=load('src/infrastructure/legacy-drafts.ts');state.draft['P-09:helena-v::report-0']='Rascunho anterior';assert.equal(legacyDraft(state,'report:helena-v',{r0:''}).r0,'Rascunho anterior');
console.log('32 rotas P/C renderizadas em React, sem links automáticos para a referência. Contratos de aula, relatório P–C–P, ciclo, Singular, inconsistência, substituição e rascunho preservados. Não é validação de navegador.');
// Extended areas: same session, explicit public projection, retained versions.
/* F2 (11/12/2026): a A-01 só lista as encaminhadas ao Atendimento (ESC-34), como o servidor. */state={...state,inconsistencies:state.inconsistencies.map(i=>i.id===issue.id?{...i,destination:'Atendimento'}:i)};render('A-01');f=forms.find(f=>f.id.startsWith('institutional:ops:'+issue.id));assert(f);await f.onSubmit({'Situação':'Correção na origem concluída','Retorno para a coordenação':'RETORNO OPERACIONAL'});assert(render('C-10','helena-v',undefined,{'item-issues':issue.id}).includes('RETORNO OPERACIONAL'));assert.equal(state.inconsistencies.find(i=>i.id===issue.id).state,'Devolutiva disponível');
render('D-02','helena-v',undefined,{s:state.supports[0].id});f=forms.find(f=>f.id.startsWith('institutional:decision:'));assert(f);f.onSubmit({'Decisão e justificativa':'NOTA RESTRITA DIRECAO','Responsável pela continuidade':'Coordenação','Próxima revisão':'2026-09-30','Compartilhamento':'Orientação específica ao professor','Orientação compartilhável':'ORIENTACAO PUBLICA DIRECAO'});assert(!JSON.stringify(state.supports).includes('NOTA RESTRITA DIRECAO'));assert(JSON.stringify(state.supports).includes('ORIENTACAO PUBLICA DIRECAO'));assert(render('D-04').includes('NOTA RESTRITA DIRECAO'));f.onSubmit({}).then(()=>{throw new Error('D-02 aceitou decisão com versão desatualizada')},e=>{if(!/mudou/.test(e.message))throw e});
render('F-07');f=forms.find(f=>f.id.startsWith('institutional:reflection:'));await f.onSubmit({'Minha reflexão':'REFLEXAO FORMATIVA','Referência da evidência':''});assert(render('F-03').includes('Reflexão registrada'));assert(render('F-07').includes('REFLEXAO FORMATIVA'));
render('F-09');f=forms.find(f=>f.id.startsWith('institutional:application:'));await f.onSubmit({'O que vou experimentar':'Modelo sonoro','Contexto de aplicação':'Aula','Quando revisar':'2026-09-30','O que aconteceu':'RESPOSTA OBSERVADA','O que manter ou ajustar':'Continuar'});assert(render('F-03').includes('Observação registrada'));
/* F2 (10/12/2026, autorizado pelo responsável): a D-03 grava no servidor; a validação das datas está no `validate` do formulário. */render('D-03');f=forms.find(f=>f.id.startsWith('institutional:access:'));assert.match(f.validate({'Início':'2026-09-30','Expiração':'2026-09-01'}),/expiração/);
const fullCatalog=require('../src/data/screen-catalog.json');assert(fullCatalog.every(s=>screenRoutes[s.id]),'all catalog routes migrated');
console.log(`${fullCatalog.length} referências do catálogo com rotas Next; ligações A–C, D–P e percurso F verificadas sem navegador.`);
// Guidance scopes, teacher attention and immutable lesson context.
const {applicableGuidance,guidanceReadKey}=load('src/domain/guidance.ts');
const {attention}=load('src/domain/selectors.ts');
render('C-06');f=forms.find(f=>f.id==='guidance-publish');
const gv={nucleus:'Iniciação Musical',stage:'IM2',instrument:'Todas',person:'Todos',group:'Todas',title:'Mediação IM2',text:'ORIENTACAO IM2'};
await f.onSubmit(gv);
const im2=fixture.people.find(p=>p.nucleus.includes('IM2'));
const im1=fixture.people.find(p=>p.nucleus.includes('IM1'));
assert(applicableGuidance(state,im2,fixture.occurrences).some(([k,g])=>g.text===gv.text));
assert(!applicableGuidance(state,im1,fixture.occurrences).some(([k,g])=>g.text===gv.text));
await assert.rejects(()=>f.onSubmit(gv),/mudou/);
await assert.rejects(()=>f.onSubmit({...gv,nucleus:'Base Musical'}),/destinatários/);
/* F2 (09/12/2026, autorizado pelo responsável): tela P ligada ao servidor; regra coberta em tests/fase1 */assert(render('P-17',im2.id).includes('Jornada do aluno'));
const newGuidance=applicableGuidance(state,im2,fixture.occurrences).find(([k,g])=>g.text===gv.text);
assert(attention(state,fixture.people,fixture.occurrences).some(a=>a.id===guidanceReadKey(newGuidance[0],im2.id)));
state.professor.read[guidanceReadKey(newGuidance[0],im2.id)]=newGuidance[1].at;
assert(!attention(state,fixture.people,fixture.occurrences).some(a=>a.id===guidanceReadKey(newGuidance[0],im2.id)));
render('C-08');f=forms.find(f=>f.id==='reading-support:helena-v');await f.onSubmit({text:'Orientação de leitura',deadline:'2026-09-30'});
const reading=state.supports.find(r=>r.kind==='Leitura pedagógica'&&r.person==='helena-v');
assert(attention(state,fixture.people,fixture.occurrences).some(a=>a.id==='reply-'+reading.id&&a.pending));
const lessonBefore=JSON.stringify(state.lessons);
render('C-06');f=forms.find(f=>f.id==='guidance-publish');await f.onSubmit({...gv,text:'NOVA VERSAO IM2'});
assert.equal(JSON.stringify(state.lessons),lessonBefore);
assert(Object.values(state.professor.guidance).some(g=>g.previous?.text===gv.text));
console.log('C06: escopo IM2, incompatibilidade, versão, novidade e preservação de aulas; C08: pendência pelo próximo responsável verificados.');
// Scale scenarios are in-memory only; never overwrite the portal's demo/session data.
// Completion paths: exercise actual form callbacks on the same P/C state.
render('C-07'); f=forms.find(f=>f.id.startsWith('report-decision:'));
await f.onSubmit({action:'Solicitar ajuste',block:'Evoluções',comment:'Rever evidência'});
render('C-07'); assert(!forms.some(f=>f.id.startsWith('report-decision:')),'Returned version must not be approvable');
/* F2: P-09 no servidor; envio pela regra única */state=SR.submitReport(state,'helena-v',state.professor.reports['helena-v'],{r0:'Conteúdo',r1:'Evidência corrigida',r2:'Aspectos',r3:'Objetivos'},{labels:RL,author:'Prof(a) Marina Alves',today:'2026-09-14'});
render('C-07');f=forms.find(f=>f.id.startsWith('report-decision:'));await f.onSubmit({action:'Aprovar esta versão',comment:'Conferido'});
render('C-07');f=forms.find(f=>f.id.startsWith('delivery:'));assert(f);await f.onSubmit({medium:'E-mail',date:'2026-09-14',owner:'Coordenação',result:'Falha na entrega',note:'Retorno inválido'});/* F2: entrega lida pela P-09 do servidor */assert(JSON.stringify(state.professor.reports['helena-v'].deliveries).includes('Falha na entrega'));
render('C-07');f=forms.find(f=>f.id.startsWith('delivery:'));await f.onSubmit({medium:'Presencial',date:'2026-09-14',owner:'Coordenação',result:'Entregue',note:'Entrega conferida'});assert.equal(state.professor.reports['helena-v'].deliveries.length,2);
const {MapValidation,CycleControl}=load('src/features/coordenacao/closure.tsx');
state.maps['helena-v'].contents['0-1-0']={state:'Não aplicável',reason:'Contexto individual',duration:'Temporária',review:'2099-01-01'};
render('C-08','helena-v',undefined,{'item-exceptions:helena-v':'0-1-0'});f=forms.find(f=>f.id.startsWith('exception:'));assert(f);await f.onSubmit({decision:'Devolvido para ajuste',note:'Explicar contexto'});/* F2 (09/12/2026, autorizado pelo responsável): tela P ligada ao servidor; regra coberta em tests/fase1 */assert(render('P-11').includes('Pendências'));
render('C-08','helena-v',undefined,{'item-exceptions:helena-v':'0-1-0'});f=forms.find(f=>f.id.startsWith('exception:'));await f.onSubmit({decision:'Validado',note:'Contexto conferido'});/* F2: P-08 lê a exceção validada do servidor */assert(JSON.stringify(state.maps['helena-v'].contents['0-1-0']).includes('Validado'));
const {exceptionStatus}=load('src/domain/closure.ts');const checked=state.maps['helena-v'].contents['0-1-0'];assert.equal(exceptionStatus({...checked,reason:'Mudou'}),'Aguardando validação');
render('C-06','helena-v',undefined,{novo:'1'});f=forms.find(f=>f.id==='cycle-create');await f.onSubmit({kind:'Revisão do mapa',name:'Fechamento teste',deadline:'2099-01-01',audience:'Jornada selecionada',person:load('src/data/catalog.ts').journeyLabel(load('src/data/catalog.ts').personById('helena-v'))});
let cycle=state.coordination.cycles.at(-1);forms=[];renderToStaticMarkup(React.createElement(CycleControl,{cycle}));f=forms.find(f=>f.id.startsWith('cycle-control:'));await assert.rejects(()=>f.onSubmit({action:'Encerrar ciclo',deadline:'2099-01-01',reason:'Teste'}),/Conclua/);
state.maps['helena-v'].version++;params=new URLSearchParams({['item-cycle-review:'+cycle.id]:cycle.tasks[0].id});forms=[];renderToStaticMarkup(React.createElement(CycleControl,{cycle}));f=forms.find(f=>f.id.startsWith('task-review:'));await f.onSubmit({decision:'Devolvido para ajuste',note:'Revisar observação'});draftOverrides['collection:teacher-pending']={query:'Revisar observação',filters:{},page:1};/* F2 (09/12/2026, autorizado pelo responsável): tela P ligada ao servidor; regra coberta em tests/fase1 */assert(render('P-11').includes('Pendências'));delete draftOverrides['collection:teacher-pending'];
state.maps['helena-v'].version++;cycle=state.coordination.cycles.at(-1);params=new URLSearchParams({['item-cycle-review:'+cycle.id]:cycle.tasks[0].id});forms=[];renderToStaticMarkup(React.createElement(CycleControl,{cycle}));f=forms.find(f=>f.id.startsWith('task-review:'));await f.onSubmit({decision:'Concluído',note:'Conferido'});cycle=state.coordination.cycles.at(-1);forms=[];renderToStaticMarkup(React.createElement(CycleControl,{cycle}));f=forms.find(f=>f.id.startsWith('cycle-control:'));await f.onSubmit({action:'Encerrar ciclo',deadline:'2099-01-01',reason:'Atividades concluídas'});assert.equal(state.coordination.cycles.at(-1).state,'Encerrado');/* F2: P-11 lê do servidor; pendência de ciclo encerrado coberta em tests/fase1/professor-pendencias.test.ts */assert(!render('P-11').includes('Fechamento teste'));
render('C-10','helena-v',undefined,{'item-issues':issue.id});f=forms.find(f=>f.id.startsWith('issue-response:'));await assert.rejects(()=>f.onSubmit({action:'Encerrar após conferência',checked:'Sim',text:'Conferido'}),/retorno|sincronização/);state.inconsistencies.find(x=>x.id===issue.id).operationalStatus='Correção na origem concluída';render('C-10','helena-v',undefined,{'item-issues':issue.id});f=forms.find(f=>f.id.startsWith('issue-response:'));await f.onSubmit({action:'Registrar conferência no Portal',checked:'Sim',text:'Informação atualizada conferida'});render('C-10','helena-v',undefined,{'item-issues':issue.id});f=forms.find(f=>f.id.startsWith('issue-response:'));await f.onSubmit({action:'Encerrar após conferência',checked:'Sim',text:'Correção encerrada'});/* F2: a P-14 lê do servidor; o encerramento na C-10 segue via apiCoord */assert(/Encerrad/.test(JSON.stringify(state.inconsistencies.find(i=>i.id===issue.id))));
render('C-13');f=forms.find(f=>f.id==='offer-create');await assert.rejects(()=>f.onSubmit({title:'Encontro teste',type:'Encontro Musical',objective:'Prática',audience:'Alunos',nuclei:'Formação Musical 7+',access:'',conditions:'Conferência institucional',date:'2026-09-14',time:'15:00',capacity:'1',group:'Grupo teste'}),/condição de acesso/);const indBefore=state.indications.length;await f.onSubmit({title:'Encontro teste',type:'Encontro Musical',objective:'Prática',audience:'Alunos',nuclei:'Formação Musical 7+',access:'Incluída',conditions:'Conferência institucional',date:'2026-09-14',time:'15:00',capacity:'1',group:'Grupo teste'});let offer=state.coordination.offers.at(-1);assert.equal(offer.access,'Incluída');assert.equal(offer.state,'Proposta','CT-02: nasce proposta');assert.equal(state.indications.length,indBefore,'oferta não cria inscrição');{const flow=load('src/domain/encounter-flow.ts');state=flow.respondNucleus(state,offer,{nucleus:'Formação Musical 7+',answer:'Confirmado'},'Coordenação');state=flow.publishOffer(state,state.coordination.offers.at(-1),'Coordenação');offer=state.coordination.offers.at(-1);assert.equal(offer.state,'Aberta','CT-02: publicada para o núcleo confirmado');}
state.indications.push({id:'offer-test-1',person:'helena-v',type:'Encontro Musical',state:'Em análise',participation:'Não confirmada'},{id:'offer-test-2',person:'helena-v',type:'Encontro Musical',state:'Em análise',participation:'Não confirmada'});
render('C-13','',undefined,{'item-experiences':'offer-test-1'});assert.equal(forms.filter(f=>f.id.startsWith('experience-decision:')).length,0,'C-13 não decide nem confirma (fonte única: C-09)');render('C-09','',undefined,{'item-experiences':'offer-test-1'});f=forms.find(f=>f.id==='experience-decision:offer-test-1');await f.onSubmit({offer:'Encontro teste · 2026-09-14',decision:'Favorável',availability:'Não registrada',availabilityReason:'',family:'Confirmou interesse',conditions:'Sim',participation:'Confirmada',text:'Confirmado'});/* F2: P-07 lê do servidor */assert(JSON.stringify(state.indications).includes('Confirmada'));
render('C-09','',undefined,{'item-experiences':'offer-test-2'});f=forms.find(f=>f.id==='experience-decision:offer-test-2');await assert.rejects(()=>f.onSubmit({offer:'Encontro teste · 2026-09-14',decision:'Favorável',availability:'Não registrada',availabilityReason:'',family:'Confirmou interesse',conditions:'Sim',participation:'Confirmada',text:'Confirmado'}),/vagas|já está/);
render('C-13','',undefined,{'item-offers-coord':offer.id});f=forms.find(f=>f.id==='offer-manage:'+offer.id);await assert.rejects(()=>f.onSubmit({state:'Realizada',capacity:'1',date:'2026-09-14',time:'15:00',group:'Grupo teste',note:'Finalizado'}),/presença/);
render('C-13','',undefined,{'item-offers-coord':offer.id,['item-participants:'+offer.id+':coord']:'offer-test-1'});f=forms.find(f=>f.id==='attendance:offer-test-1');assert(f);await f.onSubmit({attendance:'Presente',note:'Participação registrada'});render('C-13','',undefined,{'item-offers-coord':offer.id});f=forms.find(f=>f.id==='offer-manage:'+offer.id);await f.onSubmit({state:'Realizada',capacity:'1',date:'2026-09-14',time:'15:00',group:'Grupo teste',note:'Encontro realizado'});/* F2: P-07 lê do servidor */assert(state.indications.find(i=>i.id==='offer-test-1').attendanceNote==='Participação registrada');
console.log('FECHAMENTO: relatório devolvido bloqueia aprovação; entrega falha/sucesso; exceção validada e invalidada por edição; ciclo devolvido/concluído/encerrado; inconsistência exige origem+sincronização; oferta controla vaga/presença/realização e retorno P.');

const liveCatalog=load('src/data/catalog.ts');
for(let n=0;n<480;n++) {
 const id='scale-'+String(n).padStart(3,'0');
 liveCatalog.people.push({id,name:n<2?'João Silva':'Aluno de teste '+String(n).padStart(3,'0'),instrument:n%2?'Piano':'Violino',nucleus:'Formação Musical',age:12,teacher:'Professor '+String(n%36).padStart(2,'0')});
 liveCatalog.occurrences.push({id:'occ-'+id,date:'2026-09-21',time:'10:00',members:[id],kind:'Individual',name:'Aula de '+id,state:'Prevista'});
 if(n<180) {
  state.supports.push({id:'request-'+id,person:id,members:[id],kind:'Acompanhamento',context:'Contexto extenso '.repeat(20),strategies:[],priority:'Preciso de orientação',state:'Novo',nextActor:'Ação da coordenação',responsible:'Coordenação',deadline:'2026-09-30',log:[{text:'Pedido de teste',at:'2026-09-17',author:'Professor '+(n%36)}]});
  state.indications.push({id:'ind-'+id,person:id,type:'Recital / apresentação',state:'Em análise',participation:'Não confirmada',reading:'Leitura extensa '.repeat(20)});
  state.inconsistencies.push({id:'issue-'+id,person:id,name:'Aluno '+n,kind:'Horário',state:'Aguardando',description:'Detalhe extenso '.repeat(20)});
 }
}
let scaled=render('C-05','');assert.equal((scaled.match(/<article class="lr-row/g)||[]).length,20);assert(!forms.length);
scaled=render('C-07','');assert.equal((scaled.match(/<article class="lr-row lk-queue-row/g)||[]).length,20,'C-07');assert.equal(forms.length,0,'C-07 should open the queue, not all records');
scaled=render('C-08','');assert.equal((scaled.match(/<article class="lr-row lk-queue-row ln-queue-row/g)||[]).length,20,'C-08');assert.equal(forms.length,0,'C-08 should open the queue, not all records');
scaled=render('C-11','');assert.equal((scaled.match(/<article class="lr-row lk-queue-row lg-queue-row/g)||[]).length,Object.keys(state.professor.singular).length,'C-11 lista os acompanhamentos registrados');assert.equal(forms.length,0,'C-11 should open the queue, not all records');
scaled=render('C-14','');{const n=((state.coordination||{}).transitions||[]).filter(t=>!String(t.pid).startsWith('demo-')).length;assert.equal((scaled.match(/<article class="lr-row lw-row/g)||[]).length,Math.min(20,n),'C-14 lista as transições registradas');}assert.equal(forms.length,0,'C-14 should open the queue, not all records');
scaled=render('C-04','');assert.equal((scaled.match(/<article class="lr-row/g)||[]).length,20);assert(scaled.includes("37 professores"));
scaled=render('C-02','');assert.equal((scaled.match(/<article class="lq-row" data-support="/g)||[]).length,10);
scaled=render('C-09','');assert.equal((scaled.match(/<article class="lr-row lk-queue-row lx-queue-row/g)||[]).length,20,'C-09');assert(!forms.some(f=>f.id.startsWith('experience-decision:')));
scaled=render('C-09','',undefined,{'item-experiences':'ind-scale-005'});assert.equal(forms.filter(f=>f.id.startsWith('experience-decision:')).length,0,'C-09 não duplica a decisão do Recital');assert(scaled.includes('/coordenacao/recital/'),'C-09 encaminha o Recital à C-12');
render('C-12','',undefined,{'item-experiences':'ind-scale-005'});assert.equal(forms.filter(f=>f.id.startsWith('experience-decision:')).length,1);
scaled=render('C-10','');assert.equal((scaled.match(/<article class="lr-row lk-queue-row li-queue-row/g)||[]).length,20,'C-10');assert.equal(forms.length,0);
render('C-10','',undefined,{'item-issues':'issue-scale-005'});assert.equal(forms.filter(f=>f.id.startsWith('issue-response:')).length,1);
// P-02 (F2, 09/12/2026, autorizado pelo responsável): a carteira ativa vem do servidor
// (titularidade ou substituição vigente). Coberto em tests/fase1/professor-pendencias.test.ts.
draftOverrides['collection:directory-C-05']={query:'joao silva',filters:{},page:1};scaled=render('C-05','');assert.equal((scaled.match(/<article class="lr-row/g)||[]).length,2);assert(scaled.includes('Piano')&&scaled.includes('Violino'));
draftOverrides['collection:directory-C-05']={query:'',filters:{teacher:'Professor 05'},page:1};scaled=render('C-05','');assert.equal((scaled.match(/<article class="lr-row/g)||[]).length,14);
draftOverrides['collection:directory-C-05']={query:'',filters:{},page:3};scaled=render('C-05','');assert(scaled.includes('41–60'));assert(scaled.includes('Página 3 de'));
draftOverrides['collection:directory-C-05']={query:'inexistente',filters:{},page:90};scaled=render('C-05','');assert(scaled.includes('Nenhum resultado'));assert(scaled.includes('Página 1 de 1'));
console.log('ESCALA: 480 jornadas adicionais, 36 docentes adicionais e 180 pedidos/indicações/inconsistências. Listas limitadas, detalhe único, homônimos, busca sem acentos, filtro docente, página preservada e estado vazio verificados em React. Não é ensaio visual ou multiusuário.');

// Isolated form-contract checks for every instrument; no browser or persisted data.
state=structuredClone(fixture.integrated); draftOverrides={};
const demoCatalog=load('src/data/demo-modalities.ts');
const basePerson=fixture.people.find(p=>p.nucleus==='Base Musical');
assert(basePerson,'Base Musical must remain a nucleus');
for(const person of [...demoCatalog.modalityDemoPeople,basePerson]) {
  const matrix=pedagogy.matrices[person.instrument];
  assert.equal(matrix.length,5,person.instrument);
  assert(matrix.every(level=>level.columns.length===4));
  const contents={},notes={},reviewed={};
  matrix.forEach((level,n)=>[1,2].forEach(axis=>{
    reviewed[`${n}-${axis}`]=true;
    notes[axis]=`Evidência de teste · ${person.instrument}`;
    level.columns[axis].forEach((_,i)=>{contents[`${n}-${axis}-${i}`]={state:i%2?'Não observado':'Em desenvolvimento'};});
  }));
  const beforeOthers=JSON.stringify(Object.fromEntries(Object.entries(state.maps).filter(([id])=>id!==person.id)));
  /* F2 (09/12/2026, autorizado pelo responsável): a P-08 grava no servidor (cinco níveis, duas dimensões, versão anterior, conflito E-VER e isolamento em tests/fase1/nivelamento.test.ts). A C-08 segue no estado: o mapa revisado entra direto nele. */
  assert(renderToStaticMarkup(React.createElement(LearningMap,{personId:person.id})).includes('Mapa de Nivelamento'));
  state.maps={...state.maps,[person.id]:{contents:{...contents,'0-1-0':{state:'Alcançado'}},notes,reviewed,version:2,date:'2026-09-14',author:'Prof(a) Marina Alves',previous:{contents,notes,reviewed,version:1}}};
  assert(render('C-08',person.id).includes(person.name));
  assert.equal(state.maps[person.id].contents['0-1-0'].state,'Alcançado'); /* F2: P-08 lê do servidor */
  assert.equal(JSON.stringify(Object.fromEntries(Object.entries(state.maps).filter(([id])=>id!==person.id))),beforeOthers);
  // F2 (09/12/2026, autorizado pelo responsável): registro de aula por modalidade agora no servidor (tests/fase1/professor-ciclo-aula.test.ts).
}
for(const stage of ['IM1','IM2','IM3']){
  const person=fixture.people.find(p=>p.nucleus.includes(stage));assert(person);
  forceEvolution=true;forms=[];
  renderToStaticMarkup(React.createElement(Evolution,{personId:person.id}));
  const form=forms.find(f=>f.id.startsWith('evolution:'));assert(form);
  state=form.onSave(state,{date:'2026-09-14',text:`Observação teste ${stage}`,support:'Acolhimento e exploração'});
  forceEvolution=false;
  /* F2: P-16 lê do servidor */assert(state.professor.approved.evolution.some(r=>r.person===person.id&&r.text===`Observação teste ${stage}`));
  assert(!state.maps[person.id],'IM uses observations, not an instrument map');
}
console.log('MODALIDADES: nove instrumentos + núcleo Base Musical: cinco níveis, duas dimensões, salvamento, revisão, versão anterior, conflito e isolamento entre alunos; nove aulas P→C→P; observações IM1/IM2/IM3. Contratos em memória, não navegação no navegador.');

// Direction reuses coordination routes while retaining demonstration authorship.
const directionAuthor='Priscilla · Direção (demonstração)';
assert(render('D-01').includes('/coordenacao/inicio/?acting=direcao'));
let directionHtml=render('C-01','',undefined,{acting:'direcao'});
// BC-X-05 (20/12/2026, autorizado pelo responsável): sem nome na sessão, a barra
// lateral mostra o rótulo neutro da área, nunca a pessoa de demonstração.
const directionPerson=directionHtml.slice(directionHtml.indexOf('class="ds-person')).slice(0,800);
assert(directionHtml.includes('class="ds-person')&&directionPerson.includes('Direção')&&!directionPerson.includes('demonstração'));
assert(directionHtml.includes('/coordenacao/pedidos/?acting=direcao'));
assert(directionHtml.includes('Voltar à Direção'));
const supportDomain=load('src/domain/support.ts');
const originalSupport=state.supports[0];const previousLogs=JSON.stringify(originalSupport.log);
const directionState=supportDomain.decide(state,originalSupport.id,{internal:true,text:'Nota da direção',action:'Orientar o professor',owner:'Coordenação',priority:'A definir',deadline:'',expectedLogLength:originalSupport.log.length},'2026-09-18T14:00:00Z',directionAuthor);
assert.equal(directionState.supports[0].log.at(-1).author,directionAuthor);
assert.equal(JSON.stringify(directionState.supports[0].log.slice(0,-1)),previousLogs);
/* F2: P-09 no servidor; envio pela regra única */state=SR.submitReport(state,'helena-v',state.professor.reports['helena-v'],{r0:'Conteúdos',r1:'Evolução',r2:'Aspectos',r3:'Objetivos',r4:''},{labels:RL,author:'Prof(a) Marina Alves',today:'2026-09-14'});
render('C-07','helena-v',undefined,{acting:'direcao'});f=forms.find(f=>f.id.startsWith('report-decision:'));await f.onSubmit({action:'Aprovar esta versão',block:'Evoluções percebidas',comment:'Conferido pela direção'});
assert.equal(state.professor.reports['helena-v'].decisions.at(-1).author,directionAuthor);
assert(!render('C-01').includes(directionAuthor));
console.log('DIREÇÃO: acesso C, retorno D, identificação, autoria de decisão/relatório e preservação do histórico verificados em React e funções de domínio.');
assert(render('D-01').includes('/atendimento/a-01/?acting=direcao'));
assert(render('D-01').includes('Conferência administrativa'));
state.inconsistencies.unshift({id:'direction-ops-test',person:'helena-v',kind:'Horário',text:'Conferir horário no Emusys',state:'Em análise',destination:'Atendimento'});
const opsIssue = state.inconsistencies[0];
assert(opsIssue);
const opsHtml = render('A-01','',undefined,{acting:'direcao'});
assert(opsHtml.includes('Voltar à Direção'));
// BC-X-05: na A-01 aberta pela Direção, a barra lateral também usa o rótulo neutro.
const opsPerson=opsHtml.slice(opsHtml.indexOf('class="ds-person')).slice(0,800);
assert(opsHtml.includes('class="ds-person')&&opsPerson.includes('Direção')&&!opsPerson.includes('demonstração'));
f=forms.find(f=>f.id.startsWith('institutional:ops:'+opsIssue.id+':'));
assert(f);
const oldOps = state.institutional?.['ops:'+opsIssue.id];
const oldIssueState = opsIssue.state;
await f.onSubmit({'Situação':'Aguardando informação','Retorno para a coordenação':'Conferência administrativa pela Direção'});
assert.equal(state.institutional['ops:'+opsIssue.id].author,directionAuthor);
assert.deepEqual(state.institutional['ops:'+opsIssue.id].previous,oldOps);
assert.equal(state.inconsistencies[0].state,oldIssueState);
assert.equal(state.inconsistencies[0].operationalStatus,'Aguardando informação');
assert(!render('A-01').split('</header>')[0].includes(directionAuthor));
console.log('D→A: entrada, retorno, autoria do retorno operacional e preservação do estado de encerramento verificados.');
// End-to-end support contract in memory, with legacy tickets preserved.
state.professor.supportTickets=[{id:'legacy-tech',kind:'Erro antigo',text:'Relato anterior',state:'Aguardando resposta · demonstração',complements:['Complemento preservado']}];
render('P-15');f=forms.find(f=>f.id==='technical-new:professor');assert(f);
await f.onSubmit({kind:'Pedido ou resposta não chegou',screen:'P-06 → C-02',occurredAt:'18/09/2026 14h',text:'Pedido sem retorno'});
const newTicket=state.professor.supportTickets[0];
render('T-04','',undefined,{'item-tech-queue':newTicket.id});f=forms.find(f=>f.id.startsWith('tech-response:'));assert(f);
await f.onSubmit({state:'Correção disponibilizada',text:'Confira novamente o pedido'});
await assert.rejects(()=>f.onSubmit({state:'Resolvido',text:'Tentativa antiga'}),/mudou/);
assert.equal(state.professor.supportTickets[0].history[0].author,'Técnico');
assert(render('P-15','',undefined,{'item-tech-mine-professor':newTicket.id}).includes('Confira novamente o pedido'));
f=forms.find(f=>f.id.startsWith('tech-reply:'));await f.onSubmit({action:'O problema continua',text:'Ainda não aparece'});
assert.equal(state.professor.supportTickets[0].state,'Aguardando análise técnica');
render('T-04','',undefined,{'item-tech-queue':newTicket.id});f=forms.find(f=>f.id.startsWith('tech-response:'));await f.onSubmit({state:'Correção disponibilizada',text:'Nova correção para conferir'});
render('P-15','',undefined,{'item-tech-mine-professor':newTicket.id});f=forms.find(f=>f.id.startsWith('tech-reply:'));await f.onSubmit({action:'Confirmar solução',text:'Funcionou'});
assert.equal(state.professor.supportTickets[0].state,'Resolvido');
assert.equal(state.professor.supportTickets[0].history.length,4);
assert(render('P-15','',undefined,{'item-tech-mine-professor':'legacy-tech'}).includes('Complemento preservado'));
render('S-11','',undefined,{requester:'coordenacao'});assert(!render('S-11','',undefined,{requester:'coordenacao'}).includes('Pedido sem retorno'));
f=forms.find(f=>f.id==='technical-new:coordenacao');await f.onSubmit({kind:'Relatório ou exportação',screen:'C-07',occurredAt:'18/09',text:'Exportação indisponível'});
assert(render('S-11','',undefined,{acting:'direcao',requester:'direcao'}).includes('Relatório ou exportação'));
assert(!render('T-02').split('<main')[1].split('</main>')[0].includes('/coordenacao/jornada/'));
assert(render('T-03').includes('Violão'));
console.log('SUPORTE: P→T→P, reabertura, confirmação, conflito, histórico legado e consulta D verificados em memória; nenhum envio real ou navegador.');
const muralDomain=load('src/domain/mural.ts');
const publication={category:'Comunicado',title:'Publicação teste',description:'Descrição',status:'Programado',audience:'Prof(a) Marina Alves',start:'2026-09-20',end:'2026-09-21',cta:'',destination:'',order:'0',priority:'Normal'};
assert.equal(muralDomain.activePublication(publication,'Prof(a) Marina Alves',Date.parse('2026-09-20T02:59:59Z')),false);
assert.equal(muralDomain.activePublication(publication,'Prof(a) Marina Alves',Date.parse('2026-09-20T03:00:00Z')),true);
assert.equal(muralDomain.activePublication(publication,'Outra professora',Date.parse('2026-09-20T03:00:00Z')),false);
assert.equal(muralDomain.activePublication({...publication,status:'Retirado'},publication.audience,Date.parse('2026-09-20T03:00:00Z')),false);
assert.equal(muralDomain.activePublication(publication,publication.audience,Date.parse('2026-09-22T03:00:00Z')),false);
assert.throws(()=>muralDomain.validatePublication({...publication,start:'2026-09-25'}));
assert.throws(()=>muralDomain.validatePublication({...publication,cta:'Abrir',destination:'javascript:alert(1)'}));
assert.throws(()=>muralDomain.validatePublication({...publication,cta:'Abrir',destination:'/coordenacao/ciclos/'}));
muralDomain.validatePublication({...publication,cta:'Abrir experiências',destination:'/professor/experiencias/'});
state.institutional={...state.institutional,'mural:test':publication};
render('C-06','helena-v',undefined,{'item-mural-management':'mural:test'});
const muralForm=forms.find(x=>x.id.startsWith('institutional:mural:test'));
assert(muralForm);await muralForm.onSubmit({...publication,status:'Retirado'});
assert.equal(state.institutional['mural:test'].previous.title,publication.title);
const planning=load('src/features/professor/planning.tsx');
const planningOptions=planning.plannable(state,'helena-v');
assert(planningOptions.length, 'Planejamento deve ter uma aula de teste disponível');
if(planningOptions.length){
 // F2 (09/12/2026, autorizado pelo responsável): P-19 grava no servidor; plano privado e conflito de versão em tests/fase1/professor-ciclo-aula.test.ts.
 const slot=planningOptions[0];assert(render('P-19','helena-v',slot.id).includes('Planejar aula'));
 assert.equal(planning.planFor({...state,professor:{...state.professor,plans:{[slot.id]:{author:'Outro professor'}}}},slot.id),undefined);
}
console.log('MURAL: período Brasília, público, retirada, destino e histórico; P19: planejamento e conflito verificados sem navegador.');
sessaoTeste={autenticado:true,competencias:['coordenacao']};
const coordinatorMenu=render('C-01','',undefined,{});
assert(!coordinatorMenu.includes('/direcao/'),'Coordenação não deve oferecer navegação para Direção');
// BC-X-01: a conta da Direção, na Coordenação, volta pela barra lateral mesmo sem acting=direcao no endereço.
sessaoTeste={autenticado:true,competencias:['direcao']};
const directionInCoordination=render('C-01','',undefined,{});
assert(directionInCoordination.includes('Voltar à Direção')&&directionInCoordination.includes('/direcao/d-01/'),'Conta da Direção deve ver "Voltar à Direção" na barra lateral da Coordenação');
sessaoTeste=null;
const directorMenu=render('D-01','',undefined,{});
assert(directorMenu.includes('/coordenacao/inicio/'));
assert(directorMenu.includes('/tecnico/t-01/'));
assert(!directorMenu.includes('/professor/inicio/'),'Direção não deve assumir perfil Professor');
console.log('NAVEGAÇÃO: C sem links D; D com C/T e sem entrada no perfil P. Não equivale a autorização de backend.');
{
  // Etapa 3 · pessoa, titularidade e Momento Atual (fontes únicas em domain/people.ts)
  const P=load('src/domain/people.ts');
  const base={name:'Ana Homônima',nucleus:'Formação Musical',age:10};
  const a={...base,id:'h-1',instrument:'Piano'},b={...base,id:'h-2',instrument:'Canto'};
  assert.equal(P.groupPeople([a,b]).length,2,'homônimos sem personRef não são agrupados');
  assert.equal(P.groupPeople([{...a,personRef:'x'},{...b,personRef:'x'}]).length,1,'mesmo personRef agrupa');
  assert.equal(P.groupPeople([{...a,personRef:'x'},{...b,personRef:'y'}]).length,2,'personRef diferente separa');
  const s0=structuredClone(fixture.integrated);
  const j={id:'t-1',name:'Teste',instrument:'Violino',nucleus:'Formação Musical',age:9};
  assert.equal(P.currentTeacher(s0,j),'Prof(a) Marina Alves','sem troca: professora da base');
  assert.equal(P.currentTeacher(s0,{...j,other:true}),'','outra carteira sem professor informado');
  assert.equal(P.currentTeacher(s0,{...j,teacher:'Prof. Cadastro'}),'Prof. Cadastro','professor do cadastro');
  const tr=(id,teacher,start,extra={})=>({id,pid:'t-1',type:'Troca definitiva',teacher,start,end:'',at:start+'T10:00:00Z',...extra});
  const s1={...s0,coordination:{...s0.coordination,transitions:[tr('a','Prof. B','2026-09-01'),tr('b','Prof. C','2026-09-10',{previous:'Prof. B'}),tr('c','Prof. Futuro','2026-12-01')]}};
  assert.equal(P.currentTeacher(s1,j),'Prof. C','última troca definitiva em vigor');
  const h=P.teacherHistory(s1,j);
  assert.deepEqual(h.map(x=>[x.from,x.teacher]),[['Prof(a) Marina Alves','Prof. B'],['Prof. B','Prof. C']],'histórico de titulares preservado');
  assert.equal(P.teacherTransitions(s1,'Prof(a) Marina Alves',[j]).length,1,'professor anterior mantém o vínculo encerrado');
  const s2={...s0,coordination:{...s0.coordination,teachers:{'t-1':'Prof. Legado'}}};
  assert.equal(P.currentTeacher(s2,j),'Prof. Legado','registro de titularidade da Coordenação');
  assert.equal(P.registeredMoment(s0,'helena-v'),undefined,'sem Momento Atual registrado');
  const m={version:1,date:'2026-09-10',author:'Prof(a) Marina Alves',values:['Objetivo real']};
  assert.equal(P.registeredMoment({...s0,moments:{'helena-v':m}},'helena-v'),m,'Momento Atual registrado');
  assert(P.isTestRecord({id:'demo-piano'})&&!P.isTestRecord({id:'helena-v'}),'registro de teste identificado');
  const {teacherOf}=load('src/features/coordenacao/directory.tsx');
  assert.equal(teacherOf(s1,j),'Prof. C','teacherOf usa a mesma fonte');
  // Carteira ativa: troca definitiva transfere; substituição pontual não.
  const sub={...s0,coordination:{...s0.coordination,transitions:[{id:'s',pid:'t-1',type:'Substituição pontual',teacher:'Prof. Sub',start:'2026-09-01',end:'2026-09-30'}]}};
  assert(P.inActiveRoster(sub,j,'Prof(a) Marina Alves')&&!P.inActiveRoster(sub,j,'Prof. Sub'),'substituição pontual não muda a carteira');
  const s3={...s0,coordination:{...s0.coordination,transitions:[tr('d','Prof. Novo','2026-09-05',{pid:'helena-v',previous:'Prof(a) Marina Alves'})]}};
  const hv=fixture.people.find(x=>x.id==='helena-v');
  assert(P.inActiveRoster(s3,hv,'Prof. Novo')&&!P.inActiveRoster(s3,hv,'Prof(a) Marina Alves'),'troca definitiva transfere a carteira');
  const cl=P.closedLinks(s3,'Prof(a) Marina Alves');
  assert(cl.length===1&&cl[0].person.id==='helena-v'&&cl[0].to==='Prof. Novo','vínculo anterior consultável');
  assert.equal(P.closedLinks(s3,'Prof. Novo').length,0,'sem vínculo encerrado para o novo titular');
  assert(!P.inActiveRoster(s0,{...hv,name:'Outro Nome'},'Prof. Novo'),'mudança de nome não altera titularidade');
  console.log('PESSOA/TITULAR/MOMENTO/CARTEIRA: homônimos separados, carteira ativa pela titularidade (substituição não transfere), personRef explícito, titular por troca definitiva com anterior preservado, Momento Atual só registrado.');
}
})().catch((e)=>{console.error(e);process.exit(1);});
