/* ------------------------------ input -------------------------------- */

/* ---- The stage menu -------------------------------------------------------
   The leadership of Moses runs in five stages, and the footer menu keeps
   all five within reach, after the war panel's two faces:
     1. Journey — walk as Moses, follow the pillar to the next station
     2. Camp — manage the camp: tents, watch towers, sentry posts
     3. Judge — hear the people's hard cases at the gate
     4. Attack — march on a foe of Israel camped near the way
     5. Defend — set the watch and repel the raiders */
/* The stage buttons stay in view over every panel, so they must answer from
   any of them: put down the open screen the way Esc would (daily roles are
   confirmed, panels close), then take the requested stage. Mid-battle,
   siege, event, raid and end screens keep the field's attention — from
   those the stage menu stays silent, as before. */
function stageLeaveMode(){
  if (state.layoutEdit){ closeLayoutEditor(); return true; }
  switch (state.mode){
    case 'roles':    return confirmDailyRoles()!==false;
    case 'camp':     closeCamp(); return true;
    case 'map':      closeMap(); return true;
    case 'gate':     closeGateCourt(); return true;
    case 'report':   closeReport(); return false;
    case 'market':   closeMarket(); return true;
    case 'settings': closeSettings(); return true;
    case 'controls': closeControls(); return true;
    case 'about':    closeAbout(); return true;
    case 'credits':  closeCredits(); return true;
    case 'trials':   closeTrials(); return true;
    case 'station':  closeStation(); return true;
    default: return false;
  }
}

function setStage(stage){
  if (state.mode !== 'playing' && !stageLeaveMode()) return;
  // Closing a court can synchronously open a scheduled battle. Never stack
  // another stage over a modal that took ownership.
  if (state.mode !== 'playing') return;
  if (defenseDockOpen()){
    closeDefendMenu();
    if (stage === 'raid' && !raiders.length) return;
  }
  playSfx('click', 0.15);
  if (stage === 'walk'){
    cancelBuild();
    focusPlayer();
  } else if (stage === 'camp'){
    openCamp();
  } else if (stage === 'judge'){
    if (campaignCourtAvailable()) openGateCourt();
    else say(t('The court awaits the appointment of judges.'));
  } else if (stage === 'battle'){
    openMap('attack');
  } else if (stage === 'raid'){
    if (raiders.length){
      openRaidDefense(raiders[0]);
    } else {
      openDefendMenu();
    }
  }
  updateStageMenu();
}

/* Which stage the moment calls for: the walk stage is lit while Moses simply
   walks; the camp stage glows while the camp panel is open; attack and
   defend stand ready always and burn urgent when their moment comes. */
function currentStage(){
  if (defenseDockOpen() || state.mode === 'raid'||state.mode==='raid-result') return 'raid';
  if (state.mode === 'map') return mapPurpose === 'attack' ? 'battle' : 'walk';
  if (state.mode === 'camp') return 'camp';
  if (state.mode === 'gate') return 'judge';
  if (raiders.length) return 'raid';
  if (state.foeCamp && dist(state.player, state.foeCamp) < 10) return 'battle';
  return 'walk';
}

function updateStageMenu(){
  if (state.mode !== 'playing' && defenseDockOpen()) closeDefendMenu();
  if (state.mode !== 'playing' && state.defenseDraft) cancelBuild();
  const panning = state.clickMode === 'pan';
  $('btnPan').setAttribute('aria-pressed', String(panning));
  cv.classList.toggle('pan-mode', panning);
  const menu = $('stageMenu');
  if (!menu) return;
  const battleBtn = $('stageBattle'), raidBtn = $('stageRaid');
  const judgeBtn = $('stageJudge');
  if(judgeBtn){
    judgeBtn.disabled = !campaignCourtAvailable();
    const key = judgeBtn.disabled ? 'The court awaits the appointment of judges.' : 'Judge the people at the gate (J)';
    judgeBtn.dataset.i18nTitle = key; judgeBtn.title = t(key);
  }
  // Attack and Defend keep their places in the row; they burn urgent when a
  // foe is at hand or raiders are among the tents.
  const stage = currentStage();
  menu.querySelectorAll('.stage-btn').forEach(b => {
    b.classList.toggle('on', b.dataset.stage === stage);
    b.classList.toggle('urgent', (b.dataset.stage === 'battle' && stage !== 'raid' && !!state.foeCamp) || (b.dataset.stage === 'raid' && raiders.length > 0));
  });
}

function act(name){
  if (name === 'rotL') rotateView(-1);
  else if (name === 'rotR') rotateView(1);
  else if (name === 'zoomIn') zoomView(1.2);
  else if (name === 'zoomOut') zoomView(1/1.2);
  else if (name === 'pan' && state.mode === 'playing'){
    if (state.clickMode === 'pan'){
      state.clickMode = state.buildMode ? 'build' : 'walk';
    } else {
      state.clickMode = 'pan';
      state.player.tx = null; state.player.ty = null; state.player.moving = false;
      say(t('Pan mode: drag the map to look around. Select Pan again or press Esc to leave.'));
    }
    updateStageMenu();
  }
}

$('stageMenu').addEventListener('click', e => {
  const btn = e.target.closest('.stage-btn[data-stage]');
  if (!btn || btn.hidden) return;
  if(btn.dataset.stage==='walk'){
    if(state.mode==='about'&&activeAboutTab==='journey'){closeAbout();focusPlayer();return;}
    setStage('walk');
    if(state.mode==='playing')openAbout();
  }else setStage(btn.dataset.stage);
});

/* The camera panel shares the same action router. */
$('viewPanel').addEventListener('click', e => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  playSfx('click', 0.18);
  act(btn.dataset.act);
});

/* ---- Remappable keys ----
   Bindings live in app settings, not the journey save, and survive reloads.
   Walk keys stay WASD/arrows; these actions can be remapped in Settings. */
const DEFAULT_KEYS = { eat:'f', drink:'r', interact:'e', camp:'c', judge:'j', map:'m', rotL:'q', rotR:'x' };
const KEY_LABELS = { eat:'Eat', drink:'Drink', interact:'Draw / warm / gather / counsel', camp:'Camp & build', judge:'Judge at the gate', map:'Wilderness map', rotL:'Turn view left', rotR:'Turn view right' };
let keymapListening = null;
function loadKeymap(){
  try { return { ...DEFAULT_KEYS, ...(JSON.parse(localStorage.getItem('manna-iso-keys-v1')) || {}) }; }
  catch (_) { return { ...DEFAULT_KEYS }; }
}
let KEYS = loadKeymap();
function saveKeymap(){
  try { localStorage.setItem('manna-iso-keys-v1', JSON.stringify(KEYS)); } catch (_) {}
}
function keyLabel(k){ return k.length === 1 ? k.toUpperCase() : t(k); }
function updateKeycaps(){
  // The stage buttons carry their key hints inline; only the view panel and
  // the remaining HUD buttons show remappable keycaps.
  const caps = { btnRotL:'rotL', btnRotR:'rotR' };
  for (const [id, action] of Object.entries(caps)){
    const kbd = $(id)?.querySelector('kbd');
    if (kbd) kbd.textContent = keyLabel(KEYS[action]);
  }
}
function assignKey(action, key){
  if (key === 'Escape') return;
  // Steal the binding from any other action that held it.
  for (const a of Object.keys(KEYS)){ if (KEYS[a] === key) KEYS[a] = ''; }
  KEYS[action] = key;
  saveKeymap();
  updateKeycaps();
  renderKeymapUI();
  playSfx('click', 0.15);
}
function renderKeymapUI(){
  const list = $('keymapList');
  if (!list) return;
  list.innerHTML = Object.keys(KEY_LABELS).map(action =>
    `<div class="settings-row"><span>${t(KEY_LABELS[action])}</span>` +
    `<button class="keycap-btn${keymapListening === action ? ' listening' : ''}" data-keymap-action="${action}" ` +
    `title="${keymapListening === action ? t('Press a key…') : t('Click, then press a key')}">${keymapListening === action ? t('Press a key…') : keyLabel(KEYS[action])}</button></div>`
  ).join('') + `<div class="keymap-reset"><button id="keymapReset">${t("Restore default keys")}</button></div>`;
}

$('keymapList').addEventListener('click', e => {
  const reset = e.target.closest('#keymapReset');
  if (reset){
    KEYS = { ...DEFAULT_KEYS };
    saveKeymap();
    keymapListening = null;
    updateKeycaps();
    renderKeymapUI();
    playSfx('click', 0.15);
    return;
  }
  const cap = e.target.closest('[data-keymap-action]');
  if (cap){
    keymapListening = keymapListening === cap.dataset.keymapAction ? null : cap.dataset.keymapAction;
    renderKeymapUI();
    playSfx('click', 0.12);
  }
});

document.addEventListener('keydown', e => {
  if (storyModalKey(e)) return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (state.mode === 'roles' && key !== 'Escape'){
    if (e.target.closest?.('#rolesOverlay button, #rolesOverlay select, #rolesOverlay input')) return;
    const tribe = e.target.closest?.('#rolesOverlay .ov-row[data-muster-nav]');
    if (tribe && (key === 'Enter' || key === ' ')){
      e.preventDefault();
      tribe.click();
      return;
    }
    const chip = e.target.closest?.('#rolesOverlay [data-role-head], #rolesOverlay [data-verdict]');
    if (chip && (key === 'Enter' || key === ' ')){
      e.preventDefault();
      chip.click();
      return;
    }
  }
  if (state.mode === 'camp' && key !== 'Escape' && e.target.closest?.('#campOverlay')) return;
  if (state.mode === 'map' && key !== 'Escape' && e.target.closest?.('#mapOverlay button, #mapOverlay select, #mapLegend')) return;
  if (key !== 'Escape' && e.target.closest?.('#defendOverlay button, #btnPan, #buildBanner button')) return;
  if (state.mode === 'siege' && e.target.closest?.('#siegeOverlay button')) return;
  if (state.mode === 'playing' && key === ' ' && e.target.closest?.('#hudCollapse')) return;
  // Waiting for a new binding: capture the next key and stop there.
  if (keymapListening){
    if (key !== 'Escape') assignKey(keymapListening, key);
    keymapListening = null;
    renderKeymapUI();
    e.preventDefault();
    return;
  }
  // Native keyboard activation and input editing must not become game shortcuts.
  if (key !== 'Escape'){
    const editable=e.target.closest?.('input,select,textarea,[contenteditable="true"]');
    const control=e.target.closest?.('button,a[href],summary,[role="tab"],[role="button"]');
    if(e.defaultPrevented||e.isComposing||editable||(control&&(state.mode!=='playing'||key==='Enter'||key===' ')))return;
  }
  if (state.mode === 'playing' && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  if (key === 'Escape'){
    if ($('restartOverlay')?.classList.contains('open')){cancelRestartConfirmation();return;}
    if (state.mode === 'event') return;
    if (state.mode === 'story-chronicle'){ void handleEventAction('story:close-chronicle'); return; }
    // The tribal muster panel floats above whatever opened it: Esc closes
    // just the popup, and the underlying panel keeps its state.
    if ($('musterOverlay')?.classList.contains('open')){ closeMusterModal(); return; }
    if (state.mode === 'raid'||state.mode==='raid-result'){ closeRaidDefense(); return; }
    if (defenseDockOpen()){
      if (state.buildMode) cancelBuild();
      else closeDefendMenu();
      return;
    }
    if (state.mode === 'playing' && state.clickMode === 'pan'){ act('pan'); return; }
    if (state.mode === 'battle'){ closeBattle(); return; }
    if (state.mode === 'report'){ closeReport(); return; }
    if (state.mode === 'gate'){ closeGateCourt(); return; }
    if (state.layoutEdit){ closeLayoutEditor(); return; }
    if (state.mode === 'settings'){ closeSettings(); return; }
    if (state.mode === 'controls'){ closeControls(); return; }
    if (state.mode === 'roles'){ confirmDailyRoles(); return; }
    if (state.buildMode) cancelBuild();
    else if (state.mode === 'camp') closeCamp();
    else if (state.mode === 'about') closeAbout();
    else if (state.mode === 'credits') closeCredits();
    else if (state.mode === 'map') closeMap();
    else if (state.mode === 'market') closeMarket();
    else if (state.mode === 'playing' || state.mode === 'paused') openPause();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && key === 'z' && state.layoutEdit){ e.preventDefault(); undoLayoutMove(); return; }
  if (state.mode === 'roles' && (key === 'Enter' || key === ' ')) { confirmDailyRoles(); return; }
  if (state.mode === 'station' && (key === 'Enter' || key === ' ')) { closeStation(); return; }
  if (state.mode === 'about' && (key === 'Escape' || key === 'i')) { closeAbout(); return; }
  if (state.mode === 'controls' && (key === 'Escape' || key === 'Enter' || key === ' ')) { closeControls(); return; }
  if (state.mode === 'credits' && (key === 'Escape' || key === 'c')) { closeCredits(); return; }
  if (state.mode === 'map' && (key === 'm' || key === 'Escape')) { closeMap(); return; }
  if (state.mode !== 'playing') return;

  if(key==='Enter'&&activeDefenseDraft()){e.preventDefault();confirmDefensePlacement();return;}
  if (!campPlanningPaused() && ['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift'].includes(key)){
    state.keys[key] = true;
  }
  if (key === KEYS.eat) eat();
  else if (key === KEYS.drink) drink();
  else if (key === KEYS.interact) interact();
  else if (key === KEYS.map) openMap();
  else if (key === KEYS.camp || key === 'b') setStage('camp');
  else if (key === KEYS.judge || key === 'j') setStage('judge');
  else if (key === KEYS.rotL) rotateView(-1);
  else if (key === KEYS.rotR) rotateView(1);
  else if (state.mode === 'playing' && (state.trial ? '45678' : '56').includes(key)) toggleBuildTool({ 4:'tent', 5:'sentry', 6:'tower', 7:'fell', 8:'rock' }[key]);
  else if (key === '1') setSpeed(1);
  else if (key === '2') setSpeed(2);
  else if (key === '3') setSpeed(4);
});

document.addEventListener('keyup', e => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  state.keys[key] = false;
});
window.addEventListener('blur', () => { state.keys = {}; });

let dragStart = null, dragMoved = false, dragLast = null;

/* Drag pans the camera (the Desert Outpost style): any drag over 6px moves
   the view and suppresses the click, so building and walking still work. */
function panView(dx,dy){
  // Walk mode locks the camera on Moses, so panning is a build-mode extra.
  if (walkCentred()) return;
  const s = 2*(9.5/zoom3)/Math.max(1,H);
  const rx = Math.sin(yaw), rz = -Math.cos(yaw);
  const fx = -Math.cos(yaw), fz = -Math.sin(yaw);
  camX += -rx*dx*s + fx*dy*s/.577;
  camY += -rz*dx*s + fz*dy*s/.577;
  const bounds = sceneViewBounds();
  camX = clamp(camX, bounds.minX-WT(state.player.x), bounds.maxX-WT(state.player.x));
  camY = clamp(camY, bounds.minZ-WT(state.player.y), bounds.maxZ-WT(state.player.y));
}

cv.addEventListener('pointerdown', e => {
  if (state.mode !== 'playing' || dragStart || e.button !== 0) return;
  const r=cv.getBoundingClientRect(), w=screenToWorld(e.clientX-r.left,e.clientY-r.top), draft=activeDefenseDraft();
  const movingDraft=!!(state.clickMode==='build'&&draft&&Math.hypot(w.x-draft.x,w.y-draft.y)<1.25);
  dragStart = { x:e.clientX, y:e.clientY, pointerId:e.pointerId, movingDraft }; dragMoved = false; dragLast = { x:e.clientX, y:e.clientY };
  cv.setPointerCapture?.(e.pointerId);
});

cv.addEventListener('pointermove', e => {
  const r = cv.getBoundingClientRect();
  state.mouseWorld = screenToWorld(e.clientX - r.left, e.clientY - r.top);
  if (state.mode !== 'playing' || dragStart?.pointerId !== e.pointerId) return;
  if (!dragMoved && Math.hypot(e.clientX-dragStart.x, e.clientY-dragStart.y) > 6) dragMoved = true;
  if (dragMoved){
    if(dragStart.movingDraft){stageDefensePlacement(state.mouseWorld.x,state.mouseWorld.y);}
    else panView(e.clientX - dragLast.x, e.clientY - dragLast.y);
    dragLast = { x:e.clientX, y:e.clientY };
  }
});

function screenDefenseAt(sx,sy,w){
  const ground=defenseAt(w.x,w.y);if(ground)return ground;
  let selected=null,best=Infinity;
  for(const st of structures){
    const p=defenseProfile(st);if(!p||st.x<1||st.x>N-2||st.y<1||st.y>N-2)continue;
    const base=W2S(st.x,st.y),height=st.kind==='tower'?p.level*.7+.9:.75+p.level*.14;
    const top=new THREE.Vector3(WT(st.x),gyAt(st.x,st.y)+height,WT(st.y)).project(CAM);
    const ty=(-top.y*.5+.5)*H,tx=(top.x*.5+.5)*W;
    const width=Math.max(12,Math.abs(base.y-ty)*.27);
    if(sy>=Math.min(ty,base.y)-6&&sy<=Math.max(ty,base.y)+7&&Math.abs(sx-tx)<=width){
      const d=Math.abs(sx-tx)+Math.abs(sy-(base.y+ty)/2)*.2;if(d<best){selected=st;best=d;}
    }
  }
  return selected;
}
function endPointer(e){
  if (dragStart?.pointerId !== e.pointerId) return;
  const wasDrag = dragMoved, movingDraft=dragStart.movingDraft;
  dragStart = null; dragMoved = false; dragLast = null;
  if (state.mode !== 'playing' || (wasDrag&&!movingDraft)) return;
  const r = cv.getBoundingClientRect();
  const w = screenToWorld(e.clientX - r.left, e.clientY - r.top);
  const x = clamp(w.x, 1, N-2);
  const y = clamp(w.y, 1, N-2);
  if(!state.layoutEdit&&!activeDefenseDraft()&&!['repair','upgrade','granary'].includes(state.buildMode)){
    const selected=screenDefenseAt(e.clientX-r.left,e.clientY-r.top,w);
    if(selected){selectPlacedDefense(selected);return;}
  }
  if(state.clickMode==='pan')return;
  if (state.layoutEdit){
    const hit = structureAt(w.x, w.y);
    if (hit >= 0){
      state.layoutEdit.selected = hit;
      showLayoutBanner();
      playSfx('click', 0.12);
      return;
    }
    if (state.layoutEdit.selected != null){
      const spot = snapStructureSpot(w.x, w.y);
      if (moveStructure(state.layoutEdit.selected, spot.x, spot.y)){
        state.layoutEdit.selected = null;
        state.layoutEdit.reason = '';
        showLayoutBanner();
      }
      return;
    }
    say(t('Click one of your structures to pick it up.'));
    return;
  }
  if (state.clickMode === 'build'){
    if (['tower','sentry'].includes(state.buildMode)) stageDefensePlacement(w.x,w.y);
    else if (state.buildMode) placeStructure(w.x,w.y);
    return;
  }
  if(campPlanningPaused())return;
  // A raider is an interactive marker: clicking one opens the defense
  // council (which pauses the camp) instead of walking into the dark.
  const raiderHit = raiders.find(r => Math.hypot(r.x - w.x, r.y - w.y) < 1.6);
  if (raiderHit){
    openRaidDefense(raiderHit);
    playSfx('click', 0.15);
    return;
  }
  if(typeof journeyRouteTo==='function'){journeyRouteTo(x,y,journeyPickInteraction(w.x,w.y));return;}
  if (!blocked(x,y)){
    state.player.tx = x; state.player.ty = y;
    state.keys = {};
    playSfx('click', 0.12);
  }
}

cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', e => {
  if (dragStart?.pointerId !== e.pointerId) return;
  dragStart = null; dragMoved = false; dragLast = null;
});
cv.addEventListener('wheel', e => {
  if (state.mode !== 'playing') return;
  e.preventDefault();
  zoomView(e.deltaY > 0 ? 1 - 0.12 : 1 + 0.12);
}, { passive:false });

