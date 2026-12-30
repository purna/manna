/* Mobile field layout: real measured regions instead of separately guessed
   viewport offsets. Both desktop and mobile reserve actual HUD regions. */
const mobileFieldQuery=matchMedia('(max-width:820px), (max-width:1100px) and (pointer:coarse), (max-height:500px)');
let mobileCameraOpen=false,mobileGuideExpanded=false,lastMobileLayout=0,cameraFoldedDefense=false;
const mobileTop=document.createElement('div'),mobileBottom=document.createElement('div'),mobileHudStack=document.createElement('div');
mobileTop.id='mobileFieldTop';mobileBottom.id='mobileFieldBottom';mobileHudStack.id='mobileHudStack';
const fieldHud=$('hud');
for(const [wrapper,ids] of [[mobileTop,['journeyHud','topBtns']],[mobileHudStack,['hudPanel']],[mobileBottom,['resources','log','contextNote','tutorialPanel','trialPanel','journeyTouchControls','viewPanel','stageMenu']]]){
  fieldHud.append(wrapper);
  for(const id of ids){const el=$(id);if(el)wrapper.append(el);}
}
const stageIcons={
 walk:'<path d="M4 19L10 5l5 11 3-6 3 9z" fill="currentColor"/><path d="M10 5l-2 5h4z" fill="#f6e9d0"/>',
 camp:'<path d="M2 20L12 3l10 17zM12 11L7 20h10z" fill="currentColor" fill-rule="evenodd"/>',
 judge:'<path d="M12 3v18M4 7h16M7 7l-4 8h8zM17 7l-4 8h8zM7 21h10" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>',
 battle:'<path d="M5 4l14 14-2 2L3 6zM19 4L5 18l2 2L21 6z" fill="currentColor"/>',
 raid:'<path d="M12 2l8 4v6q0 6-8 10-8-4-8-10V6z" fill="currentColor"/><path d="M8 12l3 3 5-6" fill="none" stroke="#f6e9d0" stroke-width="2"/>'
};
for(const button of $('stageMenu').querySelectorAll('[data-stage]')){
 button.insertAdjacentHTML('afterbegin','<svg class="mobile-stage-icon" viewBox="0 0 24 24" aria-hidden="true">'+stageIcons[button.dataset.stage]+'</svg>');
}
const cameraToggle=document.createElement('button');
cameraToggle.id='mobileViewToggle';cameraToggle.type='button';cameraToggle.className='icon-btn';
cameraToggle.dataset.i18nAria='Camera controls';cameraToggle.dataset.i18nTitle='Camera controls';
cameraToggle.setAttribute('aria-label','Camera controls');cameraToggle.title='Camera controls';
cameraToggle.setAttribute('aria-controls','viewPanel');cameraToggle.setAttribute('aria-expanded','false');
cameraToggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
$('topBtns').insertBefore(cameraToggle,$('btnPause'));
const guideToggle=document.createElement('button');guideToggle.type='button';guideToggle.id='mobileGuideToggle';
guideToggle.setAttribute('aria-controls','tutorialText');guideToggle.setAttribute('aria-expanded','false');
guideToggle.innerHTML='<span data-i18n="Show guidance">Show guidance</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
$('tutorialPanel').querySelector('.tutorial-kicker').append(guideToggle);
function setMobileCamera(open){
  mobileCameraOpen=!!open;
  document.body.classList.toggle('mobile-camera-open',mobileCameraOpen);
  cameraToggle.setAttribute('aria-expanded',String(mobileCameraOpen));
  if(mobileCameraOpen){
    clearJourneyStick();cancelJourneyRoute();
    // On very short screens, the camera tray temporarily folds the defense
    // details, leaving its header and Done control reachable. Closing the
    // tray restores the prior expanded state.
    if(innerHeight<=420&&defenseDockOpen()&&!defenseFolded){defenseFolded=true;cameraFoldedDefense=true;syncDefenseDock();}
  }else if(cameraFoldedDefense){
    if(defenseDockOpen()&&defenseFolded){defenseFolded=false;syncDefenseDock();}
    cameraFoldedDefense=false;
  }
  layoutMobileField(true);
}
function setMobileGuide(expanded){
  mobileGuideExpanded=!!expanded;
  $('tutorialPanel').classList.toggle('mobile-guide-expanded',mobileGuideExpanded);
  guideToggle.setAttribute('aria-expanded',String(mobileGuideExpanded));
  const label=mobileGuideExpanded?'Hide guidance':'Show guidance';
  const span=guideToggle.querySelector('span');span.dataset.i18n=label;span.textContent=t(label);
  layoutMobileField(true);
}
cameraToggle.addEventListener('click',()=>setMobileCamera(!mobileCameraOpen));
guideToggle.addEventListener('click',()=>setMobileGuide(!mobileGuideExpanded));
function layoutMobileField(force=false){
  const now=performance.now();
  if(!force&&now-lastMobileLayout<120)return;
  lastMobileLayout=now;
  const mobile=mobileFieldQuery.matches;
  document.body.classList.toggle('mobile-field-layout',mobile);

  if(state.mode!=='playing'&&mobileCameraOpen){
    mobileCameraOpen=false;cameraFoldedDefense=false;document.body.classList.remove('mobile-camera-open');cameraToggle.setAttribute('aria-expanded','false');
  }
  const top=mobileTop.getBoundingClientRect(),bottom=mobileBottom.getBoundingClientRect();
  const root=document.documentElement;
  const set=(k,n)=>{const value=Math.round(n)+'px';if(root.style.getPropertyValue(k)!==value)root.style.setProperty(k,value);};
  const bottomClearance=Math.max(0,innerHeight-bottom.top+6);
  set('--mobile-field-bottom-clearance',bottomClearance);
  set('--mobile-field-top-clearance',top.bottom+6);
  set('--field-top-clearance',top.bottom+8);
  set('--field-bottom-clearance',bottomClearance);
  // In portrait the right-side toolbar can share vertical space with the
  // narrow, left-aligned guidance/log. Reserve the full-width controls only.
  const blocking=['journeyTouchControls','viewPanel','stageMenu','trialPanel'].map(id=>$(id)).filter(el=>el&&!el.hidden&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden'&&el.getBoundingClientRect().height>0);
  const toolbarBottom=blocking.length?Math.min(...blocking.map(el=>el.getBoundingClientRect().top)):innerHeight;
  set('--mobile-toolbar-bottom-clearance',Math.max(0,innerHeight-toolbarBottom+6));

  // Reserve the actual dock/banner footprint while a defense is being
  // planned. No HUD subpanel may cover a control beneath it.
  let lower=bottom.top;
  const dock=$('defendOverlay'),banner=$('buildBanner');
  const hudRect=mobileHudStack.getBoundingClientRect();
  const horizontalClash=rect=>Math.min(hudRect.right,rect.right)-Math.max(hudRect.left,rect.left)>3;
  if(dock?.classList.contains('open')&&getComputedStyle(dock).visibility!=='hidden'){
    const rect=dock.getBoundingClientRect();if(horizontalClash(rect))lower=Math.min(lower,rect.top);
  }
  if(banner&&!banner.hidden&&banner.classList.contains('defense-armed')){
    const rect=banner.getBoundingClientRect();if(horizontalClash(rect))lower=Math.min(lower,rect.top);
  }
  set('--mobile-hud-height',Math.max(36,lower-(mobile?top.bottom+6:hudRect.top)-6));
  set('--mobile-dock-max-height',Math.max(50,bottom.top-top.bottom-12));
}
const mobileFieldObserver=new ResizeObserver(()=>layoutMobileField(true));
mobileFieldObserver.observe(mobileTop);mobileFieldObserver.observe(mobileBottom);
window.addEventListener('resize',()=>layoutMobileField(true));
I18N.onChange(()=>{layoutMobileField(true);});
layoutMobileField(true);
