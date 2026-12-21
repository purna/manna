/* -------------------------------- loop ------------------------------- */

let lastGridCheck = 0;
function frame(ts){
  syncScreenWake();
  const dt = Math.min(0.05, (ts - last) / 1000 || 0);
  last = ts;
  perfFrame(dt);
  if (state.mode === 'playing' && ts - lastGridCheck > 700){
    lastGridCheck = ts;
    const pg = playerGridAbs();
    if (pg.gx !== windowGX+1 || pg.gz !== windowGZ+1) recenterWindow(pg);
  }
  // Camp life only advances while the field is played: every UI panel
  // (camp, muster, report, pause, map …) freezes the world behind it.
  if (state.mode === 'playing') update(dt);
  if (state.mode === 'map' && mapRegion === 'wilderness') drawMap();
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
  if ('serviceWorker' in navigator && location.protocol !== 'file:'){
    // Development (Vite serves /@vite/client) must never be controlled by the
    // production PWA worker: unregister any leftovers and clear its caches,
    // so hot reload and the dev server work untouched.
    const isViteDev = !!document.querySelector('script[src="/@vite/client"]');
    if (isViteDev){
      navigator.serviceWorker.getRegistrations().then(async (regs) => {
        if (!regs.length) return;
        await Promise.all(regs.map(reg => reg.unregister()));
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k.indexOf('manna-iso') === 0).map(k => caches.delete(k)));
        location.reload();
      }).catch(() => {});
    } else {
    let swUpdateAccepted = false;
    // Backstop: if a previous Reload click somehow left a worker waiting,
    // clear it on boot the same way the banner click does.
    let swForceAccepted = false;
    try {
      const stamped = Number(localStorage.getItem('manna-sw-accept')) || 0;
      if (stamped && Date.now() - stamped < 120000){
        localStorage.removeItem('manna-sw-accept');
        swForceAccepted = true;
        if (navigator.serviceWorker.getRegistrations){
          navigator.serviceWorker.getRegistrations()
            .then((regs) => Promise.all(regs.map(r => r.unregister())))
            .catch(() => {});
        }
      }
    } catch (_) {}
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // Prompt instead of silently restarting: when a waiting worker is
    // installed, show the banner and skipWaiting only once the player accepts.
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      const announce = () => {
        if (!reg.waiting || !navigator.serviceWorker.controller) return;
        if (swForceAccepted){
          try { reg.waiting.postMessage('SKIP_WAITING'); } catch (_) {}
          setTimeout(() => {
            navigator.serviceWorker.getRegistration().then((check) => {
              if (check && check.waiting){
                Promise.all([
                  caches.keys().then((keys) => Promise.all(keys.filter(k => k.startsWith('manna-iso')).map(k => caches.delete(k)))),
                  check.unregister(),
                ]).catch(() => {}).finally(() => location.reload());
              }
            }).catch(() => {});
          }, 1200);
          return;
        }
        const box = $('swUpdate');
        if (box) box.hidden = false;
      };
      announce();
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => { if (worker.state === 'installed') announce(); });
      });
      // The accept handler is bound once, outside of any promise timing, and
      // always answers the click: hide the banner, tell the waiting worker to
      // take over, then reload — with a fallback that re-asks the SW in case
      // the first postMessage missed.
      window.__acceptSwUpdate = () => {
        if (swUpdateAccepted) return;
        swUpdateAccepted = true;
        const box = $('swUpdate');
        if (box){ box.hidden = true; box.dataset.reloading = 'true'; }
        // Decisive escape: drop the waiting worker and the versioned caches,
        // so the reload is served fresh from the network. The new worker that
        // registers afterwards installs into an empty slot and can never sit
        // "waiting", so the banner cannot come back.
        if (navigator.serviceWorker.getRegistrations){
          navigator.serviceWorker.getRegistrations()
            .then((regs) => Promise.all(regs.map(r => r.unregister())))
            .catch(() => {});
        } else {
          navigator.serviceWorker.getRegistration()
            .then((r) => { if (r) r.unregister(); })
            .catch(() => {});
        }
        if (window.caches && caches.keys){
          caches.keys()
            .then((keys) => Promise.all(keys
              .filter(k => k.indexOf('manna-iso') === 0)
              .map(k => caches.delete(k))))
            .catch(() => {});
        }
        setTimeout(() => location.reload(), 150);
      };
    }).catch(() => {});
    // Delegated binding: works even if getRegistration() resolves late.
    $('swUpdate')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'swReload') window.__acceptSwUpdate && window.__acceptSwUpdate();
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (swUpdateAccepted) { location.reload(); return; }
      // Another tab accepted the update and took control: this banner is
      // stale, so put it away instead of leaving it on screen.
      const box = $('swUpdate');
      if (box && !box.hidden){ box.hidden = true; }
    });
    } // end production service-worker block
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
