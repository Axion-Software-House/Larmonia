/* Shared navigation and interaction contract. Domain records stay in their existing stores. */
const uxViewState=new Map;
let uxLastRoute='',uxFocusReturn=null,uxSnapshot=null,uxReturning=false,uxNavigating=false;
const uxTrail=[];
const uxHasHistory=typeof history!=='undefined'&&typeof history.replaceState==='function';
function uxHome(){return profileNav()[0]?.[0]||'P-01';}
function uxCapture(id=current){return {id,person:integrated.person,occurrence:integrated.occurrence,group:ps().group||null,presentation:editingPresentation,support:['P-06','C-03'].includes(id)?activeSupport:null,profile,view:{...ap().view},date:ps().date,mapAxis:ps().mapAxis,mapLevel:ps().mapLevel,tabs:{...tabState},scroll:typeof window.scrollY==='number'?window.scrollY:0};}
function uxSnapshotKey(v){return JSON.stringify([v.id,v.person,v.occurrence,v.group,v.presentation,v.support,v.id==='P-06'?v.view?.newSupport:null]);}
function uxRoute(){return uxSnapshotKey(uxCapture());}
function uxUrl(v){if(v.id!=='C-03'&&!/^P-(03|04|05|06|07|08|09|10|13|14|16|17)$/.test(v.id))return '#'+v.id;const pairs=[['j',v.person],['o',v.occurrence],['g',v.group],['s',v.support]].filter(x=>x[1]);return '#'+v.id+'?'+pairs.map(([k,val])=>k+'='+encodeURIComponent(val)).join('&');}
function uxReadUrl(){const parts=location.hash.split('?');if(parts.length<2)return;const args=Object.fromEntries(parts[1].split('&').map(p=>p.split('=').map(decodeURIComponent)));if(args.j&&people.some(p=>p.id===args.j))integrated.person=args.j;if(args.o&&occurrences.some(o=>o.id===args.o&&o.members.includes(integrated.person)))integrated.occurrence=args.o;ps().group=args.g&&occurrences.some(o=>o.id===args.g&&o.members.includes(integrated.person))?args.g:null;activeSupport=args.s&&integrated.supports.some(r=>r.id===args.s&&r.person===integrated.person)?args.s:null;}
function uxRestore(v){if(!v)return;integrated.person=v.person;integrated.occurrence=v.occurrence;ps().group=v.group;editingPresentation=v.presentation;activeSupport=v.support;profile=v.profile;ap().view={...v.view};ps().date=v.date;ps().mapAxis=v.mapAxis;ps().mapLevel=v.mapLevel;tabState={...v.tabs};}
function uxRemember(){if(!uxSnapshot)return;uxSnapshot=uxCapture(uxSnapshot.id);if(uxHasHistory)history.replaceState({...(history.state||{}),larmonia:uxSnapshot,depth:history.state?.depth||0},'',uxUrl(uxSnapshot));}
function uxBack(){if(uxHasHistory&&history.state?.depth>0){uxRemember();history.back();return;}const target=uxTrail.pop();if(target){uxReturning=true;uxRestore(target);if(uxHasHistory)history.replaceState({larmonia:target,depth:0},'',uxUrl(target));else location.hash='#'+target.id;render();return;}go(/^P-(04|05|06|07|08|09|10|13|14|16|17)$/.test(current)?'P-03':current==='P-03'?'P-02':uxHome());}
function uxTrack(s){const next=uxCapture(s.id),changed=uxSnapshot&&uxSnapshotKey(next)!==uxSnapshotKey(uxSnapshot);if(changed&&!uxReturning){uxTrail.push(uxSnapshot);if(uxTrail.length>60)uxTrail.shift();if(uxHasHistory&&!uxNavigating&&uxSnapshot.id===s.id)history.pushState({depth:(history.state?.depth||0)+1},'',uxUrl(next));}uxSnapshot=next;}
function uxContext(s){if(s.id==='P-01'&&!uxTrail.length&&!(uxHasHistory&&history.state?.depth))return '';const fallback=/^P-(04|05|06|07|08|09|10|13|14|16|17)$/.test(s.id)&&!uxTrail.length&&!(uxHasHistory&&history.state?.depth);return `<nav class="ux-context" aria-label="Navegação de retorno"><button class="ux-back" data-ux-back>${icon('back')} ${fallback?'Voltar à jornada':'Voltar'}</button><span>${esc(s.title)}</span></nav>`;}
const uxBodyBase=screenBody;
screenBody=function(s){uxTrack(s);return uxContext(s)+uxBodyBase(s);};
function uxDetails(){return Array.from(document.querySelectorAll('#content details'));}
function uxDetailKey(el,index){return el.id||el.dataset?.detailKey||el.querySelector('summary strong')?.textContent?.trim()||el.querySelector('summary')?.textContent?.trim()||String(index);}
function uxSaveDetails(route){if(!route)return;const occurrences={};uxViewState.set(route,uxDetails().map((el,i)=>{const key=uxDetailKey(el,i),n=occurrences[key]||0;occurrences[key]=n+1;return [key+':'+n,el.open];}));}
const uxRenderBase=render;
render=function(){
 if(location.hash.slice(1).split('?')[0]==='guia'){uxSaveDetails(uxLastRoute);current='guia';uxTrack({id:'guia'});uxRenderBase();uxLastRoute='guia';if(uxHasHistory)history.replaceState({...(history.state||{}),larmonia:uxSnapshot},'','#guia');uxReturning=false;uxNavigating=false;return;}
 const old=uxLastRoute;uxSaveDetails(old);
 const focused=document.activeElement;const attrs=['data-i-field','data-a-field','data-p-map','data-p-exception','data-p-reviewed','data-p-map-note','data-a-strategy'];const attr=attrs.find(a=>focused?.hasAttribute?.(a));const value=attr?focused.getAttribute(attr):null;const part=focused?.getAttribute?.('data-part');const selection=typeof focused?.selectionStart==='number'?[focused.selectionStart,focused.selectionEnd]:null;
 const restoring=uxReturning,position=restoring?uxSnapshot?.scroll||0:0;
 uxRenderBase();const route=uxRoute();uxLastRoute=route;
 const saved=new Map(uxViewState.get(route)||[]),counts={};uxDetails().forEach((el,i)=>{const key=uxDetailKey(el,i),n=counts[key]||0;counts[key]=n+1;const k=key+':'+n;if(saved.has(k))el.open=saved.get(k);});
 if(route===old&&attr&&document.getElementById('overlay')?.innerHTML===''){const target=Array.from(document.querySelectorAll('['+attr+']')).find(el=>el.getAttribute(attr)===value&&(!part||el.getAttribute('data-part')===part));target?.focus({preventScroll:true});if(selection&&target?.setSelectionRange)try{target.setSelectionRange(...selection);}catch{}}
 document.querySelectorAll('.sidenav a,.bottomnav a').forEach(a=>{if(a.classList.contains('active'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const brand=document.querySelector('.sidebar .brand');if(brand?.setAttribute)brand.setAttribute('href','#'+uxHome());
 document.querySelector('.shell')?.setAttribute?.('data-profile',profile);
 if(uxHasHistory){uxSnapshot=uxCapture();history.replaceState({...(history.state||{}),larmonia:uxSnapshot,depth:history.state?.depth||0},'',uxUrl(uxSnapshot));}
 if(route!==old||restoring)requestAnimationFrame(()=>{window.scrollTo(0,restoring?position:0);document.getElementById('content')?.focus?.({preventScroll:true});});
 uxReturning=false;uxNavigating=false;uxObserveOrientations();
};
const uxBaseGo=go;
go=function(id){if(!uxHasHistory){uxBaseGo(id);return;}if(!getScreen(id)&&id!=='guia')return;uxSaveDetails(uxLastRoute);if(uxSnapshot)history.replaceState({...(history.state||{}),larmonia:{...uxSnapshot,scroll:window.scrollY||0}},'',uxUrl(uxSnapshot));const next=uxCapture(id);if(!uxSnapshot||uxSnapshotKey(next)!==uxSnapshotKey(uxSnapshot)){history.pushState({depth:(history.state?.depth||0)+1},'','#'+id);}uxNavigating=true;closeModal();render();};
window.addEventListener('popstate',e=>{const target=e.state?.larmonia;if(!target)return;uxSaveDetails(uxLastRoute);uxRestore(target);uxSnapshot=target;uxReturning=true;closeModal();render();});
const uxModalBase=modal,uxCloseBase=closeModal;
modal=function(t,b,small=true){uxFocusReturn=document.activeElement;uxModalBase(t,b,small);document.getElementById('app')?.setAttribute?.('inert','');};
closeModal=function(){uxCloseBase();document.getElementById('app')?.removeAttribute?.('inert');if(uxFocusReturn?.isConnected)uxFocusReturn.focus({preventScroll:true});uxFocusReturn=null;};
function uxMenu(){modal('Navegação',`<nav class="ux-menu-links" aria-label="Áreas do portal">${profileNav().map(([id,label,glyph],i)=>`${profile==='Professor'?({0:'<h3>Rotina</h3>',3:'<h3>Acompanhamento</h3>',5:'<h3>Formação</h3>',6:'<h3>Conta</h3>'}[i]||''):''}<a href="#${id}" data-ux-menu-link ${current===id?'aria-current="page"':''}>${icon(glyph)}${esc(label)}</a>`).join('')}</nav>`);}
document.addEventListener('click',e=>{if(e.target.closest('[data-ux-back]')){e.preventDefault();uxBack();return;}uxRemember();if(e.target.closest('[data-ux-menu]')){e.preventDefault();uxMenu();return;}const link=e.target.closest('a[href^="#"]');if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){const id=link.getAttribute('href').slice(1);if(getScreen(id)||id==='guia'){e.preventDefault();go(id);}}},true);
document.addEventListener('keydown',e=>{const dialog=document.querySelector('#overlay [role=dialog]');if(!dialog?.querySelectorAll)return;if(e.key==='Escape'){e.preventDefault();closeModal();return;}if(e.key!=='Tab')return;const items=Array.from(dialog.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')).filter(el=>el.getClientRects().length);const first=items[0],last=items.at(-1);if(!first)return;if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}},true);
let uxOrientationObserver;
function uxObserveOrientations(){uxOrientationObserver?.disconnect();if(typeof IntersectionObserver==='undefined')return;uxOrientationObserver=new IntersectionObserver(entries=>{let changed=false;for(const entry of entries){if(!entry.isIntersecting)continue;const r=integrated.supports.find(r=>r.id===entry.target.dataset.orientationRead);if(r){ps().read[r.id]=pOrientationKey(r);changed=true;}uxOrientationObserver.unobserve(entry.target);}if(changed)persistIntegrated();},{threshold:.5});document.querySelectorAll('[data-orientation-read]').forEach(el=>uxOrientationObserver.observe(el));}
if(uxHasHistory&&history.state?.larmonia&&history.state.larmonia.id===location.hash.slice(1).split('?')[0]){uxRestore(history.state.larmonia);uxSnapshot=history.state.larmonia;uxReturning=true;}else uxReadUrl();
render();
document.addEventListener('click',e=>{if(!e.target.closest('[data-attention-focus]'))return;const section=document.getElementById('home-attention');section?.scrollIntoView({block:'start',behavior:'auto'});section?.focus({preventScroll:true});});
