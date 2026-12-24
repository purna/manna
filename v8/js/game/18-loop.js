/* -------------------------------- loop ------------------------------- */

let lastGridCheck = 0;
function frame(ts){
  syncScreenWake();
  const dt = Math.min(0.05, (ts - last) / 1000 || 0);
  last = ts;
  perfFrame(dt);
  if (state.mode === 'playing' && !campPlanningPaused() && !musterState && ts - lastGridCheck > 700){
    lastGridCheck = ts;
    const pg = playerGridAbs();
    if (pg.gx !== windowGX+1 || pg.gz !== windowGZ+1) recenterWindow(pg);
  }
  // Camp life only advances while the field is played: every UI panel
  // (camp, muster, report, pause, map …) freezes the world behind it.
  if (state.mode === 'playing') update(dt);
  // Map panels freeze the world; selection, hover, opening and resizing
  // already redraw the static chart. Avoid repainting a full atlas every frame.
  draw(dt);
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
      const reload=()=>{if(reloading)return;reloading=true;saveGame();location.reload()};
      navigator.serviceWorker.addEventListener('controllerchange',()=>{
        if(hadController||accepted)reload();
        hadController=true; // first offline install does not interrupt play
      });
      navigator.serviceWorker.register('sw.js',{scope:'./'}).then(reg=>{
        const announce=()=>{if(reg.waiting&&navigator.serviceWorker.controller){const box=$('swUpdate');if(box)box.hidden=false;}};
        announce();
        reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed')announce()})});
        window.__acceptSwUpdate=()=>{
          if(accepted||!reg.waiting)return;accepted=true;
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
