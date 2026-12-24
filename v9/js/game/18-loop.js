/* -------------------------------- loop ------------------------------- */

let lastGridCheck = 0, lastSceneDraw = -Infinity, lastDrawMode = null, wasPerfSampling = false;
function shouldDrawWorld(now,mode,hidden,lastDraw,previousMode,dirty){
  return !hidden&&(mode==='playing'||mode!==previousMode||dirty||now-lastDraw>=200);
}
function advanceFieldFrame(dt){
  if (state.mode === 'playing'){
    // At fast pace use the existing normal simulation steps, never skip days
    // or advance a second step after a decision/raid has stopped the clock.
    let remaining=dt;
    while(remaining>0.00001 && state.mode==='playing' && !campPlanningPaused() && !musterState){
      const step=Math.min(remaining,.2/Math.max(1,state.speed));
      update(step);remaining-=step;
      if(state.mode!=='playing'||state.raidAlarm||raiders.length)break;
      if(state.speed>4&&(state.health<=35||state.hunger<=25||state.hydration<=25||(state.duskDone&&!state.campFed))){
        setSpeed(1);say(t('Fast pace returned to normal because the camp needs attention.'));break;
      }
    }
  }
}

function frame(ts){
  syncScreenWake();
  const wallDt = Math.max(0,(ts-last)/1000||0);
  const dt = Math.min(0.05,wallDt);
  last = ts;
  const sampling=state.mode==='playing'&&!document.hidden;
  if(sampling&&wasPerfSampling)perfFrame(wallDt);
  else if(!sampling||!wasPerfSampling){perfFpsAcc=0;perfFpsFrames=0;perfFpsTimer=0;perfLowStreak=0;perfHighStreak=0;}
  wasPerfSampling=sampling;
  if (state.mode === 'playing' && !campPlanningPaused() && !musterState && ts - lastGridCheck > 700){
    lastGridCheck = ts;
    const pg = playerGridAbs();
    if (pg.gx !== windowGX+1 || pg.gz !== windowGZ+1) recenterWindow(pg);
  }
  // Camp life only advances while the field is played: every UI panel
  // (camp, muster, report, pause, map …) freezes the world behind it.
  advanceFieldFrame(dt);
  if(typeof MannaAudio!=='undefined'&&MannaAudio)MannaAudio.step(dt);
  // Map panels freeze the world; selection, hover, opening and resizing
  // already redraw the static chart. Avoid repainting a full atlas every frame.
  // Dialogs already pause the simulation. Repaint the frozen backdrop at
  // most 5 Hz; immediately redraw on transition, rebuild, or return.
  // A hidden tab needs no GPU work; resume at the next animation frame.
  if(shouldDrawWorld(ts,state.mode,document.hidden,lastSceneDraw,lastDrawMode,gridDirty)){
    draw(dt);lastSceneDraw=ts;lastDrawMode=state.mode;
  }
  requestAnimationFrame(frame);
}

function dismissBootLoader(){
  const bar = document.getElementById('bootLoader');
  if (!bar) return;
  bar.style.opacity = '0';
  bar.style.pointerEvents = 'none';
  setTimeout(() => bar.remove(), 500);
  barsDismissed = true;
}
var barsDismissed = false;
window.addEventListener('load', dismissBootLoader);
window.addEventListener('error', () => { if (!barsDismissed) dismissBootLoader(); });
setTimeout(dismissBootLoader, 12000); /* never strand the player on the loader */

function boot(){
  I18N.applyDOM();
  const vEl = $('appVersion');
  if (vEl) vEl.textContent = `${t("MANNA v")}${APP_VERSION}`;
  console.info(`MANNA isometric v${APP_VERSION}`);
  resize();
  loadAppSettings();
  buildTerrain();
  buildDecor();
  syncTribalCampBuildings();
  syncGrid();
  build();
  state.explored = new Set();
  state.gridSeen = state.gridSeen || new Set();
  state.player = { x:CAMP.x, y:CAMP.y, tx:null, ty:null, moving:false };
  placePlayerAtCamp();
  camX = 0;
  camY = 0;
  revealAround(CAMP.x, CAMP.y, 6);
  renderLog();
  renderTribeStats();
  setSpeed(1);
  updateHud(true);

  const cont = $('menuContinue'), begin = $('menuBegin');
  const found = readSave();
  /* With a saved journey, Continue is the only way onward; fresh starts live
     in the pause panel under 'Start a new journey'. */
  begin.hidden = !!found;
  begin.title = '';
  if (found){
    cont.hidden = false;
    cont.classList.add('primary'); cont.classList.remove('ghost');
    begin.classList.remove('primary'); begin.classList.add('ghost');
    begin.title = t('Start a new journey from Year 1, Day 1.');
    const saved = found.data;
    cont.textContent = t('Continue Year {n}', { n: yearOfMonth(clamp(saved.day || 1, 1, TOTAL_DAYS)) });
    setSaveStatus(found.source === 'backup' ? 'Recovered the previous save slot.' : 'A previous journey is saved in this browser.', found.source === 'backup' ? 'good' : '');
  } else {
    cont.hidden = true;
    cont.classList.remove('primary'); cont.classList.add('ghost');
    begin.classList.add('primary'); begin.classList.remove('ghost');
    begin.title = '';
    if (hasSave()) setSaveStatus('A save exists but could not be read. Try Import save or a backup file.', 'bad');
  }
  const shared = consumeShareLink();
  if (shared){
    state.sharedJourney = shared;
    begin.hidden = false;
    begin.classList.add('primary'); begin.classList.remove('ghost');
    cont.classList.remove('primary'); cont.classList.add('ghost');
    begin.textContent = t('Begin shared wilderness');
    setSaveStatus('A shared wilderness is ready. Begin to load its seed and camp layout.', 'good');
  }
  document.body.classList.add('menu-open');
  paintTopIcons();
  updateKeycaps();
  requestAnimationFrame(frame);
  if('serviceWorker' in navigator&&['http:','https:'].includes(location.protocol)){
    // Do not unregister or clear the storage of sibling projects sharing
    // this origin. Dev hot reload may only remove this exact registration.
    const scope=new URL('./',location.href).href;
    const dev=!!document.querySelector('script[src="/@vite/client"]');
    if(dev){
      navigator.serviceWorker.getRegistration(scope).then(async reg=>{
        if(!reg||reg.scope!==scope||!reg.active?.scriptURL.endsWith('/sw.js'))return;
        await reg.unregister();
        location.reload();
      }).catch(()=>{});
    }else{
      let hadController=!!navigator.serviceWorker.controller,accepted=false,reloading=false;
      // Preserve the real campaign before accepting an updated worker. Menu,
      // trial and unresolved tactical battle must not replace the valid save.
      const checkpoint=async()=>{
        if(['menu','end'].includes(state.mode)||state.trial||(state.mode==='siege'&&state.activeDefenseBattle))return true;
        if(typeof navigator.locks?.request==='function'){
          try{return await navigator.locks.request('manna-iso-save',()=>writeSaveData(savePayload()));}catch{return false;}
        }
        return writeSaveData(savePayload());
      };
      const reload=async()=>{if(reloading)return;reloading=true;if(!accepted&&!(await checkpoint())){reloading=false;return;}location.reload()};
      navigator.serviceWorker.addEventListener('controllerchange',()=>{
        if(hadController||accepted)reload();
        hadController=true; // first offline install does not interrupt play
      });
      navigator.serviceWorker.register('sw.js',{scope:'./'}).then(reg=>{
        const announce=()=>{if(!accepted&&reg.waiting&&navigator.serviceWorker.controller){const box=$('swUpdate');if(box)box.hidden=false;}};
        const observe=()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'){announce();setTimeout(announce,250);}})};
        announce();observe();
        reg.addEventListener('updatefound',observe);
        // Some browsers notify the installed state before exposing reg.waiting.
        // Recheck after focus/reconnect and periodically while this page is open.
        window.addEventListener('focus',announce);document.addEventListener('visibilitychange',announce);
        setInterval(announce,2000);
        window.__acceptSwUpdate=async()=>{
          if(accepted||!reg.waiting)return;accepted=true;
          if(!(await checkpoint())){accepted=false;announce();return;}
          if(!reg.waiting){accepted=false;return;}
          const box=$('swUpdate');if(box){box.hidden=true;box.dataset.reloading='true';}
          reg.waiting.postMessage('SKIP_WAITING');
          setTimeout(()=>{if(reg.waiting){reg.waiting.postMessage('SKIP_WAITING');accepted=false;announce();}},1800);
        };
      }).catch(err=>console.warn('Manna offline installation unavailable',err));
      $('swUpdate')?.addEventListener('click',e=>{if(e.target?.id==='swReload')window.__acceptSwUpdate?.()});
    }
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden){ saveGame(); releaseScreenWake(); }
  else syncScreenWake();
});
window.addEventListener('pagehide', () => saveGame());
window.addEventListener('beforeunload', () => saveGame());

// Wait for all classic game modules and the selected language before boot.
function bootLocalized(){ Promise.resolve(I18N.ready).then(boot, boot); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootLocalized, {once:true});
else bootLocalized();
