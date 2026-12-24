/* Public game sharing is separate from Share / load journey codes.
   No social-network SDK or trackers; links open only on user selection. */
(function(){
  const root='https://purna.github.io/manna/';
  const copy={
    en:{title:'MANNA — Forty Years in the Wilderness',text:'Lead the twelve tribes, build the camp and survive the wilderness. Play MANNA free.',share:'Share game',facebook:'Share on Facebook',twitter:'Share on X',copied:'Game link copied.',fallback:'Copy the link below.'},
    es:{title:'MANNA — Cuarenta años en el desierto',text:'Guía a las doce tribus, construye el campamento y sobrevive en el desierto. Juega gratis a MANNA.',share:'Compartir juego',facebook:'Compartir en Facebook',twitter:'Compartir en X',copied:'Enlace del juego copiado.',fallback:'Copia el enlace de abajo.'},
    he:{title:'MANNA — ארבעים שנה במדבר',text:'הנהיגו את שנים עשר השבטים, בנו את המחנה ושרדו במדבר. שחקו ב-MANNA בחינם.',share:'שיתוף המשחק',facebook:'שיתוף בפייסבוק',twitter:'שיתוף ב-X',copied:'קישור המשחק הועתק.',fallback:'העתיקו את הקישור שלהלן.'},
    ar:{title:'MANNA — أربعون سنة في البرية',text:'قد الأسباط الاثني عشر، وابنِ المحلّة، وابقَ على قيد الحياة في البرية. العب MANNA مجانًا.',share:'مشاركة اللعبة',facebook:'مشاركة على فيسبوك',twitter:'مشاركة على إكس',copied:'تم نسخ رابط اللعبة.',fallback:'انسخ الرابط أدناه.'}
  };
  const language=()=>{const l=typeof I18N!=='undefined'?I18N.locale:document.documentElement?.lang;return Object.hasOwn(copy,l)?l:'en';};
  // Use crawler-visible pages, not a query string on the English game shell.
  const urlFor=(mobile,lang=language())=>root+(mobile?(lang==='en'?'share-portrait.html':'share-portrait-'+lang+'.html'):lang+'.html');
  const portrait=()=>window.matchMedia?.('(max-width:700px) and (orientation:portrait)').matches===true;
  const shareUrl=()=>urlFor(portrait());
  const all=sel=>[...document.querySelectorAll(sel)];
  let deferredInstall=null;
  const mobileStandalone=()=>navigator.standalone===true||window.matchMedia?.('(display-mode:standalone)').matches||window.matchMedia?.('(display-mode:fullscreen)').matches;
  const installSupported=()=>['https:','http:'].includes(location.protocol)&&window.isSecureContext&&!mobileStandalone();
  const translate=key=>key==='Game link copied.'?copy[language()].copied:key==='Copy the link below.'?copy[language()].fallback:typeof t==='function'?t(key):key;
  // A language-specific manifest keeps installation independent of the promo
  // landing and its active tab. All variants retain MANNA's original app id,
  // scope and save origin (no duplicate app or migration of player records).
  function syncManifest(lang,updateUrl=false){
    const link=all('link[rel="manifest"]')[0];
    if(!link||!Object.hasOwn(copy,lang)||!['http:','https:'].includes(location.protocol))return;
    const current=link.getAttribute('href')||'manifest.webmanifest';
    const next=current.replace(/manifest(?:-[a-z]+)?\.webmanifest(?:[?#].*)?$/,'manifest-'+lang+'.webmanifest');
    if(link.getAttribute('href')!==next){
      link.setAttribute('href',next);
      deferredInstall=null; // never reuse a prompt captured for another language
    }
    if(updateUrl&&window.history?.replaceState){
      const url=new URL(location.href);
      if(url.searchParams.get('lang')!==lang){url.searchParams.set('lang',lang);window.history.replaceState(null,'',url);}
    }
  }
  function initialLanguage(){
    if(typeof I18N==='undefined')return language();
    try{
      const selected=new URLSearchParams(location.search).get('lang')||localStorage.getItem('manna-locale');
      if(Object.hasOwn(copy,selected))return selected;
    }catch(_){}
    return language();
  }
  function syncLinks(){
    const c=copy[language()],u=encodeURIComponent(shareUrl());
    const label=(el,text)=>{el.setAttribute('aria-label',text);el.title=text;};
    all('[data-manna-share]').forEach(b=>label(b,c.share));
    all('[data-manna-facebook]').forEach(a=>{a.href='https://www.facebook.com/sharer/sharer.php?u='+u;label(a,c.facebook);});
    all('[data-manna-twitter]').forEach(a=>{a.href='https://twitter.com/intent/tweet?url='+u+'&text='+encodeURIComponent(c.title+'. '+c.text);label(a,c.twitter);});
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
    const url=shareUrl(),c=copy[language()];
    if(navigator.share){
      try{await navigator.share({title:c.title,text:c.text,url});return;}catch(err){if(err?.name==='AbortError')return;}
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
  syncManifest(initialLanguage());
  syncLinks();
  if(typeof I18N!=='undefined'){I18N.ready.then(()=>{syncManifest(language(),true);syncLinks();});I18N.onChange(()=>{syncManifest(language(),true);syncLinks();all('[data-manna-platform-status]').forEach(el=>{el.hidden=true;el.textContent='';});});}
  window.MannaPublicShare=Object.freeze({urlFor});
})();
