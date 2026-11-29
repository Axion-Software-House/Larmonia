const fs=require('fs'),vm=require('vm'),assert=require('assert');
const listeners={},elements={},saved={};
const el=s=>elements[s]||(elements[s]={innerHTML:'',value:'',style:{},textContent:'',focus(){},remove(){},classList:{add(){},remove(){}}});
const ctx={console,Date,Math,Blob,URL,setTimeout(){},clearTimeout(){},requestAnimationFrame(){},scrollTo(){},addEventListener(){},location:{hash:'#P-01'},document:{querySelector:el,querySelectorAll(){return []},getElementById:el,addEventListener(t,f,c){(listeners[t]??=[]).push({f,c})}},sessionStorage:{getItem(k){return saved[k]||null},setItem(k,v){saved[k]=v},removeItem(k){delete saved[k]}}};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['catalog.js','app.js','integrated.js','matrices.js','professor.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx),visit=id=>run(`location.hash='#${id}';render()`);
function action(name,value='',old=false){const dataset=old?{action:name}:{iAction:name,iValue:value};const b={dataset};let stop=false;const event={target:{closest(){return b}},preventDefault(){},stopImmediatePropagation(){stop=true}};for(const h of [...listeners.click].sort((a,b)=>Number(!!b.c)-Number(!!a.c))){h.f(event);if(stop)break;}}
function field(name,value){ctx.fieldName=name;ctx.fieldValue=value;run('integrated.draft[key(fieldName)]=fieldValue');}
const body=()=>el('#app').innerHTML;
for(const id of run('SCREENS.map(s=>s.id)')){visit(id);assert(body().length>200,id);}

console.log('PASS: every screen rendered');
// Navigation and agenda: six days, Sunday skipped in both directions.
visit('P-18');assert.equal(run("pWeek(P_TODAY).length"),6);assert(!run('pWeek(P_TODAY)').some(d=>new Date(d+'T12:00:00').getDay()===0));assert.equal(run("pMoveDate('2026-09-19',1)"),'2026-09-21');assert.equal(run("pMoveDate('2026-09-21',-1)"),'2026-09-19');assert(body().includes('Agenda'));assert(body().includes('Nova orientação'));
const pa=(a,v='')=>{ctx.pa=a;ctx.pv=v;run('pHandle(pa,pv)')};
pa('journey','p-a2');visit('P-03');assert(body().includes('Participantes'));assert(body().includes('MISA'));pa('student','lia-t');visit('P-03');assert(body().includes('Evolução individual'));assert.equal(run('ps().group'),null);
// Cancelled occurrences do not accept records, and individual cards identify the student once.
const cancelled=run("pAgendaCard(occurrences.find(o=>o.id==='p-a4'))");assert(!cancelled.includes('Registrar aula'));const indiv=run("pAgendaCard(occurrences.find(o=>o.id==='p-a5'))");assert.equal((indiv.match(/Davi Melo/g)||[]).length,1);
run("integrated.occurrence='p-a5'");pa('lesson','p-a4');assert.equal(run('integrated.occurrence'),'p-a5');
// Opening a block is passive; reading the actual orientation clears novelty only.
assert(run('pUnread(integrated.supports[0])'));run("pAgendaCard(occurrences[0])");assert(run('pUnread(integrated.supports[0])'));pa('orientation','apoio-demo-1');visit('P-06');assert(!run('pUnread(integrated.supports[0])'));assert(run("pAttention('helena-v').some(x=>x.title==='Responder à orientação')"));field('support-message','Experimentei a sequência visual.');action('support-helped');assert(!run("pAttention('helena-v').some(x=>x.title==='Responder à orientação')"));assert.equal(run('integrated.supports[0].state'),'Em acompanhamento');assert(run("ps().singular['helena-v'].active"));
// One occurrence, individual attendance/privacy, correction history preserved.
run("integrated.occurrence='a5';integrated.person='helena-v'");visit('P-04');field('realized',true);field('focus','Escuta');field('work','Conteúdo compartilhado');field('presence-helena-v','Presente');field('presence-bruno-v','Presente');field('presence-ana-v','Ausente');field('note-bruno-v','NOTA PRIVADA BRUNO');action('lesson-review');assert(run('pendingReview!==null'));action('commit');assert.equal(run("integrated.lessons.filter(l=>l.occurrence==='a5').length"),1);
run("integrated.person='ana-v'");visit('P-13');assert(!body().includes('Conteúdo compartilhado'));assert(!run("sharedLessonDetail(integrated.lessons.find(l=>l.occurrence==='a5'))").includes('NOTA PRIVADA BRUNO'));
run("integrated.person='helena-v'");visit('P-04');field('correction','Detalhar apoio');field('support','Modelo curto');action('lesson-review');action('commit');assert.equal(run("integrated.lessons.find(l=>l.occurrence==='a5').version"),2);assert(run("!!integrated.lessons.find(l=>l.occurrence==='a5').previous"));
// Evolution is descriptive, per child and stage, and retained separately from the map.
pa('student','lia-t');visit('P-16');assert(body().includes('Mantém pulsação com o corpo.'));assert(!body().includes('Responde ao som com o corpo.'));field('evolution-IM2-0','Manteve pulsação com apoio da canção.');pa('evolution-review');action('commit');assert.equal(run('ps().evolutions.length'),1);assert.equal(run('ps().evolutions[0].person'),'lia-t');assert(!run("integrated.maps['lia-t']"));pa('student','clara-im');visit('P-16');assert(body().includes('Responde ao som com o corpo.'));assert(!body().includes('Manteve pulsação com apoio da canção.'));
// Matrix uses all source contents, not a calculated student/dimension level.
pa('student','helena-v');visit('P-08');assert(body().includes('Não observado'));assert(!body().includes('Leitura do professor'));assert.equal(run('APPROVED_MATRICES.Violino.length'),5);assert.equal(run('APPROVED_MATRICES.Guitarra.length'),5);assert.equal(run('APPROVED_MATRICES.Baixo.length'),5);
pa('map-review');assert.equal(run('pendingReview'),null);run("for(let n=0;n<5;n++)for(let a=1;a<=2;a++)pMapDraft('helena-v').reviewed[n+'-'+a]=true;pMapDraft('helena-v').contents['0-1-0']={state:'Não aplicável'}");pa('map-review');assert.equal(run('pendingReview'),null);run("pMapDraft('helena-v').contents['0-1-0']={state:'Em desenvolvimento'}");pa('map-review');assert(run('pendingReview!==null'));action('commit');assert.equal(run("integrated.maps['helena-v'].contents['0-1-0'].state"),'Em desenvolvimento');assert.equal(run("integrated.maps['helena-v'].musical"),undefined);
// Report task resolves only on confirmed sending, not when opening.
visit('P-09');assert(run("pAttention('helena-v').some(x=>x.title==='Ajustar relatório')"));pa('report-review');action('commit');assert.equal(run("ps().reports['helena-v'].state"),'Em análise');assert(!run("pAttention('helena-v').some(x=>x.title==='Ajustar relatório')"));
// Renders after mutations and session persistence.
for(const id of run('SCREENS.map(s=>s.id)'))visit(id);
assert(JSON.parse(saved['larmonia-integrated-v1']).professor.evolutions.length===1);
console.log('PASS: agenda routing, Sunday exclusion, cancellation guard, no repeated individual name, orientation lifecycle, shared record isolation, revisions, individual evolution, map validation, report lifecycle and session persistence.');
