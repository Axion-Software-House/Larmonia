/* Migration entry and context return. No domain data is modified here. */
(()=>{
 function add(){
  const toolbar=document.querySelector('.reviewtools');if(!toolbar||document.getElementById('next-version-link'))return;
  const link=document.createElement('a');link.id='next-version-link';link.className='revision-link';link.textContent='Versão Next.js';link.href='/nova/';
  try{const previous=sessionStorage.getItem('larmonia-next-return');if(previous&&previous.startsWith('/nova/')&&!previous.startsWith('//')){link.href=previous;link.textContent='Voltar à versão Next.js';}}catch{}
  toolbar.appendChild(link);
 }
 add();new MutationObserver(add).observe(document.getElementById('app'),{childList:true,subtree:true});
 // Returning from Next must reload the canonical shared state instead of a stale bfcache copy.
 window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
})();
