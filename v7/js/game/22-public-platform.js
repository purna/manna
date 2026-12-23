/* Public game sharing is separate from Share / load journey codes.
   No social-network SDK or trackers; links open only on user selection. */
(function(){
  const root='https://purna.github.io/manna/';
  const title='MANNA — Forty Years in the Wilderness';
  const portrait=()=>window.matchMedia?.('(max-width:700px) and (orientation:portrait)').matches===true;
  const shareUrl=()=>root+(portrait()?'share-portrait.html':'');
  const all=sel=>[...document.querySelectorAll(sel)];
  let deferredInstall=null;
  const mobileStandalone=()=>navigator.standalone===true||window.matchMedia?.('(display-mode:standalone)').matches||window.matchMedia?.('(display-mode:fullscreen)').matches;
  const installSupported=()=>['https:','http:'].includes(location.protocol)&&window.isSecureContext&&!mobileStandalone();
  const translate=key=>typeof t==='function'?t(key):key;
  function syncLinks(){
    const u=encodeURIComponent(shareUrl());
    all('[data-manna-facebook]').forEach(a=>a.href='https://www.facebook.com/sharer/sharer.php?u='+u);
    all('[data-manna-twitter]').forEach(a=>a.href='https://twitter.com/intent/tweet?url='+u+'&text='+encodeURIComponent(title));
    all('[data-manna-install]').forEach(b=>b.hidden=!installSupported());
  }
  function status(button,key,link){
    const out=button.closest('[data-manna-public-controls]')?.querySelector('[data-manna-platform-status]');
    if(!out)return;
    out.textContent=translate(key);
    if(link){const a=document.createElement('a');a.href=link;a.textContent=link;out.append(' ',a);}
    out.hidden=false;
  }
  all('[data-manna-share]').forEach(button=>button.addEventListener('click',async()=>{
    const url=shareUrl();
    if(navigator.share){
      try{await navigator.share({title,url});return;}catch(err){if(err?.name==='AbortError')return;}
    }
    try{await navigator.clipboard.writeText(url);status(button,'Game link copied.');}
    catch(_){status(button,'Copy the link below.',url);}
  }));
  all('[data-manna-install]').forEach(button=>button.addEventListener('click',async()=>{
    if(deferredInstall){
      const prompt=deferredInstall;deferredInstall=null;
      try{await prompt.prompt();await prompt.userChoice;}
      catch(_){status(button,'Use the browser’s Install app or Add to Home Screen command.');}
      syncLinks();
    }else status(button,'Use the browser’s Install app or Add to Home Screen command.');
  }));
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;syncLinks();});
  window.addEventListener('appinstalled',()=>{deferredInstall=null;all('[data-manna-install]').forEach(b=>{status(b,'MANNA is installed.');b.hidden=true;});});
  window.addEventListener('resize',syncLinks);
  window.addEventListener('orientationchange',syncLinks);
  syncLinks();
  window.MannaPublicShare=Object.freeze({urlFor:n=>root+(n?'share-portrait.html':'')});
})();
