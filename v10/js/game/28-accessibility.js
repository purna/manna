/* Accessibility preferences and focus management. No gameplay state changes,
   apart from releasing held movement keys while a modal is opened. */
const MannaAccessibility=(()=>{
 const KEY='manna-accessibility-v9';
 const normalize=raw=>({contrast:['system','normal','high'].includes(raw?.contrast)?raw.contrast:'system',font:raw?.font==='simple'?'simple':'classic'});
 if(typeof document==='undefined')return{normalize};
 let prefs=normalize(null);
 try{prefs=normalize(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
 const contrastMedia=window.matchMedia('(prefers-contrast: more)'),motionMedia=window.matchMedia('(prefers-reduced-motion: reduce)');
 function render(){const high=prefs.contrast==='high'||(prefs.contrast==='system'&&contrastMedia.matches);
  document.documentElement.classList.toggle('high-contrast',high);document.documentElement.classList.toggle('simple-reading',prefs.font==='simple');
  $('setContrast').value=prefs.contrast;$('setReadableFont').value=prefs.font;
 }
 function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}render()}
 $('setContrast').addEventListener('change',e=>{prefs=normalize({...prefs,contrast:e.target.value});save()});
 $('setReadableFont').addEventListener('change',e=>{prefs=normalize({...prefs,font:e.target.value});save()});
 contrastMedia.addEventListener?.('change',render);
 motionMedia.addEventListener?.('change',()=>{if(motionPreference==='system'){applyReducedMotion();updateSettingsUI()}});
 render();
 // Modal dialogs are identified by their actual open class / stacking order.
 // Defend is deliberately a modeless dock: leave the field and camera usable.
 const modalSelector='.overlay,#siegeOverlay';
 const focusSelector='button:not(:disabled),a[href],input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),summary,[tabindex],[contenteditable="true"]';
 const visible=el=>!!el&&el.isConnected&&!el.closest('[hidden],[inert]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
 const focusables=panel=>[...panel.querySelectorAll(focusSelector)].filter(el=>el.tabIndex>=0&&visible(el)&&!el.matches(':disabled'));
 let active=null,restore=new WeakMap(),observer=null,lastFieldFocus=null;
 function headings(panel){
  let label=panel.querySelector('.sheet > h1,.sheet > h2,#pn h3');
  if(label){if(!label.id)label.id=panel.id+'-accessible-title';panel.setAttribute('aria-labelledby',label.id);label.tabIndex=-1;}
  else if(!panel.hasAttribute('aria-label')){panel.setAttribute('aria-label',t('Battle'));panel.dataset.i18nAria='Battle'}
  return label;
 }
 function list(){return [...document.querySelectorAll(modalSelector)]}
 function top(panels){return panels.filter(p=>p.classList.contains('open')&&getComputedStyle(p).display!=='none').sort((a,b)=>(Number(getComputedStyle(a).zIndex)||0)-(Number(getComputedStyle(b).zIndex)||0)).at(-1)||null}
 function focus(el){if(el&&visible(el))el.focus({preventScroll:true})}
 function sync(){
  const panels=list(),next=top(panels),prev=active,oldFocus=document.activeElement,changed=next!==prev;
  if(changed&&next){restore.set(next,oldFocus);if(!prev&&oldFocus!==document.body)lastFieldFocus=oldFocus; if(typeof state!=='undefined')state.keys={};}
  for(const p of panels){
   const isTop=p===next;
   if(!p.hasAttribute('role'))p.setAttribute('role','dialog');
   p.inert=!isTop;
   p.setAttribute('aria-hidden',String(!isTop));
   if(isTop){p.setAttribute('aria-modal','true');headings(p);}
   else p.removeAttribute('aria-modal');
  }
  for(const id of ['hud','c','gl','defendOverlay']){const el=$(id);if(el)el.inert=!!next}
  active=next;
  if(changed){
   if(next){
    // Returning to an uncovered modal: restore its previous focused control.
    const returnFocus=prev&&restore.get(prev);
    if(returnFocus&&next.contains(returnFocus)&&visible(returnFocus))focus(returnFocus);
    else if(!next.contains(document.activeElement)||!visible(document.activeElement))focus(headings(next)||focusables(next)[0]||next);
   }else{
    const prior=prev&&restore.get(prev);
    focus(visible(prior)?prior:visible(lastFieldFocus)?lastFieldFocus:$('c'));
   }
  }
 }
 observer=new MutationObserver(sync);
 function observe(){observer.disconnect();for(const p of list())observer.observe(p,{attributes:true,attributeFilter:['class','style']});sync()}
 const bodyObserver=new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n.matches?.(modalSelector))))observe()});
 bodyObserver.observe(document.body,{childList:true});observe();
 document.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||!active)return;
  const f=focusables(active),n=f.indexOf(document.activeElement);
  if(!f.length){e.preventDefault();e.stopImmediatePropagation();focus(headings(active)||active);return}
  if(n<0||(!e.shiftKey&&n===f.length-1)||(e.shiftKey&&n===0)){e.preventDefault();e.stopImmediatePropagation();focus(f[e.shiftKey?f.length-1:0]);f[e.shiftKey?f.length-1:0].scrollIntoView({block:'nearest'});}
 },true);
 // Roving settings tabs: arrows, Home, End and natural Tab into the panel.
 $('settingsTabs').addEventListener('keydown',e=>{
  const tab=e.target.closest('[data-settings-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=[...$('settingsTabs').querySelectorAll('[data-settings-tab]')],n=tabs.indexOf(tab),rtl=getComputedStyle(tab).direction==='rtl';
  const delta=(e.key==='ArrowRight'?1:-1)*(rtl?-1:1),i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(n+delta+tabs.length)%tabs.length;
  e.preventDefault();selectSettingsTab(tabs[i].dataset.settingsTab);tabs[i].focus();
 });
 selectSettingsTab('access');
 return{normalize,sync,preferences:()=>({...prefs}),active:()=>active?.id||null};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MannaAccessibility;
