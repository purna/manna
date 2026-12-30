/* ------------------------------- save -------------------------------- */

function setSaveStatus(text, kind){
  const cls = 'save-status' + (kind ? ' ' + kind : '');
  const hint = $('saveHint');
  if (hint){ hint.textContent = t(text || ''); hint.className = cls; }
  const mirror = $('settingsSaveStatus');
  if (mirror){ mirror.textContent = t(text || ''); mirror.className = cls; }
}

/* Preserve an unresolved night alarm, including encounter coordinates and
   already-carried loot. Older saves simply have no pending night encounter. */
function raidSaveSnapshot(){
  return {day:state.day,spawned:!!state.raidSpawned,nightDone:!!state.nightDone,
    alarm:state.raidAlarm?{...state.raidAlarm}:null,
    units:raiders.map(r=>({x:r.x,y:r.y,hp:r.hp,maxHp:r.maxHp,loot:r.loot||0,
      lootSilver:r.lootSilver||0,state:r.state,phase:r.phase||0,foe:r.foe}))};
}
function normalizeRaidSnapshot(raw,day,N){
  const empty={spawned:false,nightDone:false,alarm:null,units:[]};
  if(!raw||raw.day!==day||!Array.isArray(raw.units))return empty;
  const units=raw.units.slice(0,8).filter(r=>r&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&
    r.x>=0&&r.y>=0&&r.x<N&&r.y<N&&Number.isFinite(r.hp)&&r.hp>0&&Number.isFinite(r.maxHp)&&r.maxHp>0)
    .map(r=>({x:r.x,y:r.y,hp:Math.min(r.hp,r.maxHp,500),maxHp:Math.min(r.maxHp,500),
      loot:Math.max(0,Math.min(10000,Number(r.loot)||0)),lootSilver:Math.max(0,Math.min(10000,Number(r.lootSilver)||0)),
      phase:Number.isFinite(r.phase)?r.phase:0,state:r.state==='flee'?'flee':'raid',
      ...(typeof r.foe==='string'&&FOES[r.foe]?{foe:r.foe}:{})}));
  let alarm=null;
  if(raw.alarm&&units.length){
    const d=Number(raw.alarm.distance),source=['tower','sentry','moses','perimeter'].includes(raw.alarm.source)?raw.alarm.source:'perimeter';
    alarm={source,distance:Number.isFinite(d)?clamp(d,0,Math.SQRT2*N):0,level:Math.max(1,Math.min(4,Math.floor(Number(raw.alarm.level)||1))),
      staffed:Math.max(0,Math.min(400,Math.floor(Number(raw.alarm.staffed)||0))),monthly:!!raw.alarm.monthly,
      ...(raw.alarm.priorLoss?{priorLoss:Object.fromEntries(['manna','silver','flocks'].map(k=>[k,Math.max(0,Math.min(10000000,Math.floor(Number(raw.alarm.priorLoss[k])||0)))]))}:{})};
  }
  return {units,alarm,spawned:!!raw.spawned||units.length>0,nightDone:!!raw.nightDone};
}

function savePayload(){
  return {
    v:4, grid9:true, geo2:true, chronologicalStations:true, canonicalStations42:true, legacyRouteComplete:!!state.legacyRouteComplete, windowGX,windowGZ, gridSeen:[...(state.gridSeen||[])],
    worldSeed:state.worldSeed, worldN:N, day:state.day, hour:state.hour, stationIndex:state.stationIndex,
    camp:{ x:CAMP.x, y:CAMP.y },
    tribeStats:state.tribeStats, events:state.events, story:state.story, observances:state.observances,
    visited:[...state.visited], routeLog:[...(state.routeLog||[])], player:{ x:state.player.x, y:state.player.y },
    health:state.health, hunger:state.hunger, hydration:state.hydration, wellbeingHistory:normalizeWellbeingHistory(state.wellbeingHistory,state.day),
    warmth:state.warmth, stamina:state.stamina, faith:state.faith,
    manna:state.manna, departureProvisions:state.departureProvisions, waterskin:state.waterskin, campWater:state.campWater,
    silver:state.silver, wood:state.wood, stone:state.stone, wool:state.wool, sick:state.sick, rot:state.rot, calf:state.calf, campCare:normalizeCampCare(state.campCare,state.day),
    defenseStore:state.defenseStore, defenseStoreLevels:state.defenseStoreLevels, areaHarvest:state.areaHarvest, campSupply:state.campSupply, crewHarvest:state.crewHarvest, travelDay:state.travelDay, lastCampMoveDay:state.lastCampMoveDay||0, campMoveSearchFailure:state.campMoveSearchFailure||null, collectionPriority:state.collectionPriority, collectionHistory:state.collectionHistory, supplyHistory:state.supplyHistory, battleCollectionHistory:state.battleCollectionHistory, campSites:state.campSites,
    stationVisits:state.stationVisits, haltVisits:state.haltVisits, lastLedStation:state.lastLedStation||null, journeyDayOutcomes:state.journeyDayOutcomes, journeyBuildGoals:state.journeyBuildGoals, pendingStationDeparture:state.pendingStationDeparture,
    gateBand:state.gateBand, harvestMod:state.harvestMod,
    courtNeglect:state.courtNeglect, courtNeglectDay:state.courtNeglectDay,
    armyCasualties:state.armyCasualties, foeCamp:state.foeCamp, foeCamps, foesDefeated:state.foesDefeated,
    raiderCamp:state.raiderCamp, pendingSiegeRaid:!!state.pendingSiegeRaid, raidSnapshot:raidSaveSnapshot(),
    lastMuster:state.lastMuster || null,
    watchOrder:state.watchOrder || null,
    structures:structures, autoCampLayout:true, ruinedCampTents:[...(state.ruinedCampTents||[])], campRepairJobs:state.campRepairJobs||[],campRepairSerial:state.campRepairSerial||0,campRepairDay:state.campRepairDay||0, score:state.score, speed:state.speed,
    felled:[...felled],
    explored:[...state.explored],
    monthTracking:state.monthTracking, yearTracking:state.yearTracking, dayTracking:state.dayTracking,
    journeyReviewLedger:state.journeyReviewLedger||null,
    monthOffenders:state.monthOffenders,
    blueprints:state.blueprints, raidLog:state.raidLog, lastRaidReceipt:state.lastRaidReceipt, pendingRaidReceipt:!!state.pendingRaidReceipt, raidSeed:state.raidSeed,
    lastHaltOrder:state.lastHaltOrder || 0, haltSceneId:state.haltScene?.id || null,
    dayLog:state.dayLog,   // daily summaries with attack outcomes — localStorage save
    tribeRoles:state.tribeRoles, watchDuty:state.watchDuty, roleDay:state.roleDay, leviBlessDay:state.leviBlessDay,
    judgesYear:state.judgesYear,
    guidedCampaign:!!state.guidedCampaign,starterPlanPrepared:!!state.starterPlanPrepared,
    tutorialStep:state.tutorialStep,tutorialDone:!!state.tutorialDone,tutorialCampSeen:!!state.tutorialCampSeen,tutorialMapSeen:!!state.tutorialMapSeen,tutorialWatchSeen:!!state.tutorialWatchSeen,
    weekly:(state.weekly && window.MannaWeekly) ? MannaWeekly.saveWeekly(state.weekly) : null,
    haptics:state.haptics !== false, sfxOn:state.sfxOn !== false, reducedMotion:!!state.reducedMotion
  };
}

// Keep the original pre-Chronicle save separately from the rolling backup.
const STORY_MIGRATION_BACKUP_KEY = SAVE_KEY + ':pre-story';
function retainPreStorySave(raw){
  if (!raw || localStorage.getItem(STORY_MIGRATION_BACKUP_KEY)) return;
  const parsed = JSON.parse(raw);
  if (!parsed.story) localStorage.setItem(STORY_MIGRATION_BACKUP_KEY,raw);
}
function updateStoryBackupButton(){
  const btn = $('setExportStoryBackup');
  if (!btn) return;
  try { btn.hidden = !localStorage.getItem(STORY_MIGRATION_BACKUP_KEY); }
  catch (_) { btn.hidden = true; }
}
function exportOriginalStorySave(){
  try {
    const raw = localStorage.getItem(STORY_MIGRATION_BACKUP_KEY);
    if (!raw) return;
    const blob = new Blob([raw],{type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'manna-original-pre-story-save.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    setSaveStatus(t('story.originalExported'),'good');
  } catch (_) { setSaveStatus(t('story.savedError'),'bad'); }
}
function writeSaveData(data){
  try {
    const text = JSON.stringify(data);
    const previous = localStorage.getItem(SAVE_KEY);
    if (previous) localStorage.setItem(SAVE_BACKUP_KEY, previous);
    localStorage.setItem(SAVE_KEY, text);
    setSaveStatus('Journey saved in this browser.', 'good');
    return true;
  } catch (err) {
    console.warn('Save failed', err);
    setSaveStatus('Save failed. Export the journey from the pause menu to keep a backup.', 'bad');
    return false;
  }
}

function saveGame(){
  if (state.mode === 'menu' || state.mode === 'end' || state.trial) return false;
  // Tactical defense is a transaction: keep its pre-deployment save until
  // the real outcome is settled. A reload must reopen the same raid.
  if(state.mode==='siege'&&state.activeDefenseBattle)return false;
  const data = savePayload();
  if(state.raidAlarm||state.pendingSiegeRaid){
    // The storage lock may resolve asynchronously; encounter counters must
    // not leak changes from the subsequent tactical frame into the checkpoint.
    data.monthTracking=data.monthTracking?{...data.monthTracking}:null;
  }
  if (navigator.locks && typeof navigator.locks.request === 'function'){
    navigator.locks.request('manna-iso-save', { ifAvailable:true }, (lock) => {
      if (!lock){ setSaveStatus('Another tab is saving; this write was skipped.', 'bad'); return; }
      writeSaveData(data);
    }).catch(() => writeSaveData(data));
    return true;
  }
  return writeSaveData(data);
}

function hasSave(){
  try { return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_BACKUP_KEY) || localStorage.getItem(LEGACY_SAVE_KEY)); } catch (_) { return false; }
}

function readSaveSlot(key){
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const migrated = CORE.migrateSave(JSON.parse(raw));
    return migrated && CORE.validateSave(migrated) ? migrated : null;
  } catch (_) {
    return null;
  }
}

function readSave(){
  const primary = readSaveSlot(SAVE_KEY);
  const backup = readSaveSlot(SAVE_BACKUP_KEY);
  const legacy = readSaveSlot(LEGACY_SAVE_KEY);
  if (primary) return { data:primary, source:'primary' };
  if (backup) return { data:backup, source:'backup' };
  if (legacy) return { data:legacy, source:'legacy' };
  return null;
}

/* Older saves remember the old flat-topped Sinai; re-grade the massif and
   carve the climbing ramp whenever a journey is loaded. */
function refreshSinai(){
  if (!ter.length || !N) return;
  let touched = false;
  for (let x=0;x<N;x++) for (let z=0;z<N;z++){
    if (Math.hypot(x+.5-SINAI.x, z+.5-SINAI.z) > SINAI.mr*1.25) continue;
    const L = sinaiLevel(x, z);
    if (ter[x][z] !== L){ ter[x][z] = L; touched = true; }
  }
  carveSinaiRamp();
  if (touched) refreshHeights(0, 0, N-1, N-1);
}

function applySaveData(data){
  state.mode = 'playing';
  state.worldSeed = data.worldSeed || DEFAULT_WORLD_SEED;
  state.worldN = Math.min(N_MAX, Math.max(N0, Math.floor(Number(data.worldN)) || N0));
  // Pre-grid9 saves stored window-local coordinates of the old 48..88-tile
  // world, whose tiles now sit in the camp grid: shift everything +48.
  if (!data.grid9){
    const sh = o => { o.x += GSIZE; o.y += GSIZE; };
    if (data.camp){ data.camp.x += GSIZE; data.camp.y += GSIZE; }
    if (data.player){ data.player.x += GSIZE; data.player.y += GSIZE; }
    for (const st of data.structures || []) sh(st);
    for (const cs of data.campSites || []) sh(cs);
    data.felled = (data.felled || []).map(k => {
      const c = String(k).split(',').map(Number);
      return (c[0]+GSIZE) + ',' + (c[1]+GSIZE);
    });
    data.explored = (data.explored || []).map(k => {
      k = Number(k)|0;
      let x, y;
      if (k >= 0 && k < 48*48){ x = Math.floor(k/48); y = k % 48; }       // legacy stride 48
      else { x = Math.floor(k/100); y = k % 100; }                        // legacy stride 100
      return (x+GSIZE)*1000 + (y+GSIZE);
    });
  }
  // Reordered geography (Sinai first): remap legacy station indexes by id.
  const LEGACY_STATION_ORDER = ['shore','marah','elim','sin','rephidim','sinai','kadesh','moab'];
  if (!data.geo2 && Number.isFinite(Number(data.stationIndex))){
    const oid = LEGACY_STATION_ORDER[clamp(Math.floor(Number(data.stationIndex)), 0, LEGACY_STATION_ORDER.length-1)];
    const ni = STATIONS.findIndex(st => st.id === oid);
    if (ni >= 0) data.stationIndex = ni;
  }
  if (!data.geo2){
    const remapVisit = v => {
      let id = null;
      if (typeof v === 'string' && LEGACY_STATION_ORDER.includes(v)) id = v;
      else if (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) < LEGACY_STATION_ORDER.length) id = LEGACY_STATION_ORDER[Number(v)];
      if (!id) return null;
      const ni = STATIONS.findIndex(st => st.id === id);
      return ni >= 0 ? ni : null;
    };
    if (Array.isArray(data.visited)) data.visited = data.visited.map(remapVisit).filter(v => v !== null);
    if (Array.isArray(data.routeLog)) data.routeLog = data.routeLog.map(v => typeof v === 'string' && LEGACY_STATION_ORDER.includes(v) ? v : null).filter(Boolean);
  }
  state.gridSeen = new Set(data.gridSeen || []);
  const hasWindow=data.grid9&&Number.isInteger(data.windowGX)&&Number.isInteger(data.windowGZ)&&data.windowGX>=0&&data.windowGX<=GRID_N-WINDOW_GRIDS&&data.windowGZ>=0&&data.windowGZ<=GRID_N-WINDOW_GRIDS;
  if(hasWindow){
    const changed=windowGX!==data.windowGX||windowGZ!==data.windowGZ||builtWorldSeed!==state.worldSeed||N!==WIN||!groundMeshes.length||Math.abs((data.camp?.x??CAMP.x)-CAMP.x)>.01||Math.abs((data.camp?.y??CAMP.y)-CAMP.y)>.01;
    windowGX=data.windowGX;windowGZ=data.windowGZ;
    for(const st of STATIONS){st.x=st.ax-windowGX*GSIZE;st.y=st.ay-windowGZ*GSIZE;}
    if(data.camp&&Number.isFinite(Number(data.camp.x))&&Number.isFinite(Number(data.camp.y))){
      CAMP.x=clamp(Number(data.camp.x),2,WIN-3);CAMP.y=clamp(Number(data.camp.y),2,WIN-3);
      FIREP.x=CAMP.x+3.2;FIREP.y=CAMP.y+3.6;
    }
    if(changed)buildTerrain(false);
  }else if (builtWorldSeed !== state.worldSeed || N !== WIN || !groundMeshes.length){
    buildTerrain();
  }
  view.rot = 0; yawT = yaw = VIEW_QUARTER/2;
  // Restore a migrated camp site: flatten the saved camp, carve its trails,
  // then build the decor, tents and people around it.
  if (data.camp && Number.isFinite(Number(data.camp.x)) && Number.isFinite(Number(data.camp.y))
    && (Math.abs(Number(data.camp.x) - CAMP.x) > 0.01 || Math.abs(Number(data.camp.y) - CAMP.y) > 0.01)){
    CAMP.x = clamp(Number(data.camp.x), 2, N-3);
    CAMP.y = clamp(Number(data.camp.y), 2, N-3);
    flattenAt(CAMP.x, CAMP.y, 8.5);
  }
  refreshSinai();
  prepareTabernacleGround();
  refreshShoreAndPalms();
  rebuildGround();
  buildDecor();
  // Reveal ground the journey had already opened up, then repaint the canvas.
  if (state.worldN > N){
    extendWorld(state.worldN);
  }
  markRebuild();
  const savedVersion = data._sourceVersion || 4;
  if (savedVersion >= 3) state.day = data.day || 1;
  else if (savedVersion === 2) state.day = ((data.day || 1) - 1) * DAYS_PER_MONTH + 1;
  else state.day = ((data.day || 1) - 1) * MONTHS_PER_YEAR * DAYS_PER_MONTH + 1;
  state.day = clamp(state.day, 1, TOTAL_DAYS);
  state.journeyReviewLedger=typeof MannaJourneyReview!=='undefined'?MannaJourneyReview.hydrate(data.journeyReviewLedger,state.day,!!data.monthTracking):null;
  state.collectionHistory = normalizeCollectionHistory(data.collectionHistory,state.day);
  state.supplyHistory = normalizeSupplyHistory(data.supplyHistory,state.day);
  state.battleCollectionHistory = normalizeBattleCollectionHistory(data.battleCollectionHistory,state.day);
  state.dayTracking = { manna:0, water:0, wood:0, stone:0, ...(data.dayTracking || {}) };
  state.hour = data.hour ?? 6;
  state.tribeStats = data.tribeStats && typeof data.tribeStats === 'object' ? data.tribeStats : seedTribeStats();
  for (const t of TRIBES){
    const row = state.tribeStats[t.name] || (state.tribeStats[t.name] = { population:t.population, livestock:Math.max(8, Math.round(t.population/2000)) });
    if (row.silver == null) row.silver = t.silver || 0;
    row.population = Math.max(50, Number(row.population) || t.population);
    row.livestock = Math.max(0, Number(row.livestock) || 0);
    row.unrest = clamp(Number(row.unrest) || 0, 0, 100);
    row.lastRebellion = Number(row.lastRebellion) || 0;
    row.goodwill = clamp(Number(row.goodwill) || 0, 0, 10);
    row.hardStreak = Math.max(0, Math.floor(Number(row.hardStreak) || 0));
  }
  state.tribeRoles = normalizeTribeRoles(data.tribeRoles);
  state.roleDay = Number(data.roleDay) || 0;
  const savedDuty=data.watchDuty&&typeof data.watchDuty==='object'?data.watchDuty:null;
  state.watchDuty=Object.fromEntries(TRIBES.map(tribe=>[tribe.name,tribe.name==='Levi'?0:Math.max(0,Math.min(tribeCrewCap(tribe.name),Math.floor(Number(savedDuty?savedDuty[tribe.name]:state.roleDay>0?state.tribeRoles[tribe.name]?.watch:0)||0)))]));
  state.leviBlessDay = Number(data.leviBlessDay) || 0;
  state.judgesYear = Number(data.judgesYear) || 0;
  state.pendingJudges = false;
  state.events = { rock:false, law:false, calf:false, jordan:false, ...(data.events || {}) };
  state.story = MannaStory.hydrate(data.story, state.day, state.events);
  state.observances = MannaObservances.normalise(data.observances,state.day);
  if (!campaignCourtAvailable()) state.judgesYear = 0;
  MannaStory.initialiseHealth(state.tribeStats, data.health ?? 100);
  state.stationIndex = clamp(data.stationIndex ?? 0, 0, STATIONS.length);
  state.visited = new Set(data.visited || []);
  state.routeLog = Array.isArray(data.routeLog) ? data.routeLog.filter(x => typeof x === 'string') : [];
  state.stationVisits = (data.stationVisits && typeof data.stationVisits === 'object') ? data.stationVisits : {};
  state.haltVisits = Object.fromEntries((window.MANNA_ROUTE?.halts||[]).flatMap(h=>{
    const d=data.haltVisits?.[h.id]?.d;
    return Number.isInteger(d)&&d>=1&&d<=state.day&&haltChronologyAllows(h,state,d)?[[h.id,{d}]]:[];
  }));
  state.journeyDayOutcomes = validJourneyDayOutcomes(data.journeyDayOutcomes,state.day);
  state.journeyBuildGoals = validJourneyBuildGoals(data.journeyBuildGoals,state.day);
  state.pendingStationDeparture = typeof data.pendingStationDeparture === 'string' ? data.pendingStationDeparture : null;
  if (!data.chronologicalStations && !state.routeLog.includes(STATIONS[state.stationIndex]?.id) && !state.stationVisits[STATIONS[state.stationIndex]?.id]) state.visited.delete(state.stationIndex);
  state.visited=new Set([...state.visited].filter(i=>Number.isInteger(i)&&i>=0&&i<STATIONS.length));
  state.legacyRouteComplete=!!data.legacyRouteComplete&&state.day>=TOTAL_DAYS&&MannaStory.finished(state.story)&&
    ['shore','marah','elim','sin','rephidim','sinai','rithmah','moab'].every(id=>state.visited.has(STATIONS.findIndex(s=>s.id===id)));
  migrateCanonicalVisitProgress(state,data.canonicalStations42===true);
  if(!data.canonicalStations42&&state.day>=3277&&!state.legacyRouteComplete)say(t('This older journey can continue. Unvisited stations must still be reached.'));
  state.lastLedStation=typeof data.lastLedStation==='string'&&STATIONS.some(st=>st.id===data.lastLedStation)?data.lastLedStation:null;
  syncJourneyStation();
  state.player = { x:data.player?.x ?? CAMP.x, y:data.player?.y ?? CAMP.y, tx:null, ty:null, moving:false };
  // Older saves may hold Moses inside the blocked tabernacle footprint; move
  // him out to the nearest free tile so he can walk again.
  if (blocked(state.player.x, state.player.y)) placePlayerAtCamp();
  state.health = data.health ?? 100;
  state.wellbeingHistory = normalizeWellbeingHistory(data.wellbeingHistory,state.day);
  state.hunger = data.hunger ?? 100;
  state.hydration = data.hydration ?? 100;
  state.warmth = data.warmth ?? 100;
  state.stamina = data.stamina ?? 100;
  state.faith = data.faith ?? 68;
  // Older first-week saves never had departure provisions. Migrate once by
  // supplying only the remaining days' original rations, never on later reloads.
  const legacyProvisionFloor = !mannaEnabled() && data.departureProvisions == null ? Math.max(0, DEPARTURE_PROVISIONS-(state.day-1)*dailyQuota()) : 0;
  state.manna = Math.max(data.manna ?? 0, legacyProvisionFloor);
  state.departureProvisions = data.departureProvisions == null ? (!mannaEnabled()?state.manna:0) : Math.min(state.manna, Math.max(0,Number(data.departureProvisions)||0));
  state.waterskin = data.waterskin ?? 0;
  state.campWater = data.campWater ?? 34;
  state.silver = data.silver ?? 18;
  state.wood = data.wood ?? 0;
  state.stone = data.stone ?? 0;
  state.wool = Math.max(0, Math.floor(Number(data.wool) || 0));
  state.defenseStore = data.defenseStore && typeof data.defenseStore === 'object'
    ? { sentry: Math.max(0, Math.floor(Number(data.defenseStore.sentry)||0)), tower: Math.max(0, Math.floor(Number(data.defenseStore.tower)||0)) }
    : { sentry:0, tower:0 };
  state.defenseStoreLevels=normalizeDefenseStoreLevels(state.defenseStore,data.defenseStoreLevels);
  state.areaHarvest = Math.max(0, Number(data.areaHarvest) || 0);
  const supply = data.campSupply;
  state.campSupply = supply && ['water','wood','stone'].every(k=>Number.isFinite(supply[k]) && supply[k]>=0)
    ? {water:Math.floor(supply.water),wood:Math.floor(supply.wood),stone:Math.floor(supply.stone),food:Number.isFinite(supply.food)?Math.max(0,Math.floor(supply.food)):18,prayed:!!supply.prayed} : null;
  state.travelDay=Number.isInteger(data.travelDay)&&data.travelDay>=state.day&&data.travelDay<=state.day+1?data.travelDay:null;
  state.lastCampMoveDay=Number.isInteger(data.lastCampMoveDay)&&data.lastCampMoveDay>=0&&data.lastCampMoveDay<=state.day?data.lastCampMoveDay:0;
  state.campMoveSearchFailure=typeof data.campMoveSearchFailure?.key==='string'&&typeof data.campMoveSearchFailure.woodOnly==='boolean'?{key:data.campMoveSearchFailure.key,woodOnly:data.campMoveSearchFailure.woodOnly}:null;
  state.collectionPriority=Array.isArray(data.collectionPriority)?data.collectionPriority.filter(k=>['manna','water','wood','stone'].includes(k)):['manna','water','wood','stone'];
  const harvest=data.crewHarvest;
  state.crewHarvest=harvest?.day===state.day && harvest.materials &&
    ['manna','water','wood','stone','wool','householdManna','householdWater'].every(k=>Number.isFinite(harvest.materials[k]) && harvest.materials[k]>=0)
      ? {day:state.day,materials:{...harvest.materials},
        ...(harvest.counts&&typeof harvest.counts==='object'?{counts:Object.fromEntries([...GATHER_ROLES,...['camp','watch'].filter(k=>Object.hasOwn(harvest.counts,k))].map(k=>[k,Math.max(0,Math.floor(Number(harvest.counts[k])||0))]))}:{}),
        startHour:Number.isFinite(harvest.startHour)?clamp(harvest.startHour,0,23.99):6} : null;
  const recordedToday=(state.collectionHistory||[]).find(row=>row[0]===state.day);
  if(recordedToday)GATHER_ROLES.forEach((k,i)=>state.dayTracking[k]=Math.max(Number(state.dayTracking[k])||0,recordedToday[i+1]||0));
  state.gateBand = data.gateBand || null;
  state.courtNeglect = Math.max(0, Math.min(1, Number(data.courtNeglect) || 0));
  state.courtNeglectDay = Math.max(0, Number(data.courtNeglectDay) || 0);
  state.harvestMod = Number.isFinite(Number(data.harvestMod)) && Number(data.harvestMod) > 0 ? Number(data.harvestMod) : 1;
  state.campSites = Array.isArray(data.campSites) ? data.campSites.slice(-8).filter(c => c && Number.isFinite(c.x) && Number.isFinite(c.y) && c.x >= 0 && c.y >= 0 && c.x <= N && c.y <= N) : [];
  state.armyCasualties = Math.max(0, Number(data.armyCasualties) || 0);
  // The last tribal muster: restored so the next war council opens with the
  // same division of the host.
  state.lastMuster = data.lastMuster && typeof data.lastMuster === 'object' && data.lastMuster.byTribe
    ? data.lastMuster : null;
  state.watchOrder = data.watchOrder && typeof data.watchOrder === 'object' && data.watchOrder.byTribe
    ? data.watchOrder : null;
  state.foesDefeated = Array.isArray(data.foesDefeated) ? data.foesDefeated.filter(id => FOES[id]) : [];
  const savedFoes = Array.isArray(data.foeCamps) ? data.foeCamps : [data.foeCamp];
  const restoredFoes = new Map();
  for (const camp of savedFoes){
    if (!camp || !Object.hasOwn(FOES, camp.id) || !namedFoeAvailable(camp.id)) continue;
    const x = Number(camp.x), y = Number(camp.y);
    if (Number.isFinite(x) && Number.isFinite(y)){
      restoredFoes.set(camp.id, { id:camp.id, x, y, phase:Math.random()*6.28 });
    }
  }
  foeCamps = [...restoredFoes.values()];
  state.foeCamp = restoredFoes.get(data.foeCamp?.id) || null;
  state.sick = data.sick ?? 0;
  state.rot = data.rot ?? 0;
  state.calf = data.calf ?? 0;
  state.campCare=normalizeCampCare(data.campCare,state.day);
  state.raiderCamp = data.raiderCamp && Number.isFinite(Number(data.raiderCamp.level))
    ? { manna:Math.max(0, Number(data.raiderCamp.manna)||0), flocks:Math.max(0, Number(data.raiderCamp.flocks)||0),
        silver:Math.max(0, Number(data.raiderCamp.silver)||0),
        level:clamp(Number(data.raiderCamp.level)||0, 0, 2), day:state.day,
        lootMonth:Number.isInteger(data.raiderCamp.lootMonth) ? data.raiderCamp.lootMonth : null,
        monthLoot:Object.fromEntries(['manna','silver','flocks'].map(k => [k, Math.min(Math.max(0, Number(data.raiderCamp[k]) || 0), Math.max(0, Number(data.raiderCamp.monthLoot?.[k]) || 0))])) }
    : null;
  state.pendingSiegeRaid = !!data.pendingSiegeRaid;
  state.blueprints = Array.isArray(data.blueprints) ? data.blueprints.slice(0,3) : [null,null,null];
  while (state.blueprints.length < 3) state.blueprints.push(null);
  state.raidLog = Array.isArray(data.raidLog) ? data.raidLog.slice(0,20) : [];
  state.lastRaidReceipt=normalizeRaidReceipt(data.lastRaidReceipt);state.pendingRaidReceipt=!!data.pendingRaidReceipt&&!!state.lastRaidReceipt;state.inspectRaidDamage=false;
  state.lastHaltOrder = Math.min(35, Math.max(0, Number(data.lastHaltOrder) || 0));
  state.haltScene = (window.MANNA_ROUTE && MANNA_ROUTE.halts.find(h => h.id === data.haltSceneId)) || null;
  if (state.haltScene && !haltChronologyAllows(state.haltScene)){
    state.haltScene = null; state.lastHaltOrder = 0;
  }
  state.dayLog = Array.isArray(data.dayLog)
    ? data.dayLog.filter(r => r && typeof r.day === 'number').slice(0,240)
    : [];
  state.dayAttacks = [];   // only the day being played accumulates fresh attacks
  state.raidSeed = Number(data.raidSeed) || 1;
  state.haptics = data.haptics !== false;
  if (typeof data.sfxOn === 'boolean') state.sfxOn = data.sfxOn;
  if (typeof data.reducedMotion === 'boolean') state.reducedMotion = data.reducedMotion;
  applyReducedMotion(); updateSettingsUI(); saveAppSettings();
  people.forEach(p => { p.sick = false; });
  if (state.sick > 0) sickenCitizens(state.sick);
  structures = Array.isArray(data.structures)
    ? data.structures.map(normalizeDefenseStructure)
    : [];
  state.campRepairJobs=normalizeCampRepairJobs(data.campRepairJobs);state.campRepairSerial=Math.max(0,Number(data.campRepairSerial)||0,...state.campRepairJobs.map(j=>j.id));state.campRepairDay=Math.min(state.day,Math.max(0,Number(data.campRepairDay)||0));
  if(Array.isArray(data.campRepairJobs))applyCampRepairPitchDeficits();else migrateLegacyCampRepairDamage(data.ruinedCampTents);
  felled = new Set(Array.isArray(data.felled) ? data.felled.filter(k => typeof k === 'string') : []);
  if(!data.autoCampLayout&&!state.trial)syncTribalCampBuildings({pensOnly:true});
  const restoredRaid=normalizeRaidSnapshot(data.raidSnapshot,state.day,N);
  raiders=restoredRaid.units; state.raidAlarm=restoredRaid.alarm; state.raidDefense=null;
  state.activeDefenseBattle=null;state.perimeterDeployment=null;
  state.buildMode = null; state.defenseDraft = null; state.defenseSelection=null; state.recentDefense=null; state.clickMode = 'walk'; state.layoutEdit = null; state.layoutUndo = [];
  state.raidSpawned = restoredRaid.spawned;
  state.score = data.score ?? 0;
  state.speed = data.speed ?? 1;
  state.explored = new Set((data.explored || []).map(k => Number(k)|0).filter(k => k >= 0 && k < 1000*1000));
  state.log = []; state.keys = {}; state.duskDone = false; state.nightDone = restoredRaid.nightDone;
  state.campFed=false;state.lastFoodShort=0;state.lastWaterShort=0;
  const meal=journeyDayOutcome();
  if(meal){
    state.duskDone=true;state.campFed=meal.foodShort===0&&meal.waterShort===0;
    state.lastFoodShort=meal.foodShort;state.lastWaterShort=meal.waterShort;
  }
  state.mannaSpawned = false; state.interaction = null; state.endShown = false;
  manna = []; particles = []; pops = []; flights = []; tentFires = [];
  revealAround(state.player.x, state.player.y, 5);
  // The camera follows Moses; the old tile-space pan maths sent the view far
  // off the map after loading, leaving Moses somewhere off-screen.
  camX = 0; camY = 0;
  setSpeed(state.speed);
  $('reportOverlay').classList.remove('open');
  $('eventOverlay').classList.remove('open');
  $('raidOverlay').classList.remove('open');
  $('campOverlay').classList.remove('open');
  $('trialsOverlay').classList.remove('open');
  $('trialResultOverlay').classList.remove('open');
  $('shareOverlay').classList.remove('open');
  $('settingsOverlay').classList.remove('open');
  $('stationOverlay').classList.remove('open');
  $('tutorialPanel').hidden = true;
  state.guidedCampaign=data.guidedCampaign===true; state.starterPlanPrepared=data.starterPlanPrepared===true;
  state.tutorialDone=data.tutorialDone===true||(!state.guidedCampaign&&data.tutorialDone!==false);
  state.tutorialStep=!state.tutorialDone&&Number.isInteger(data.tutorialStep)&&data.tutorialStep>=0&&data.tutorialStep<TUTORIAL_STEPS.length?data.tutorialStep:-1;
  state.tutorialCampSeen=data.tutorialCampSeen===true;state.tutorialMapSeen=data.tutorialMapSeen===true;state.tutorialWatchSeen=data.tutorialWatchSeen===true;
  tutorialMoveStart=null;
  state.monthOffenders = Array.isArray(data.monthOffenders) ? data.monthOffenders : [];
  /* MannaWeekly comes from js/weekly.js; if that script failed to load or an
     old save predates the system, fall back to a fresh weekly state instead
     of crashing the load. */
  state.weekly = (window.MannaWeekly && data.weekly)
    ? MannaWeekly.hydrateWeekly(data.weekly)
    : (window.MannaWeekly ? MannaWeekly.createWeeklyState() : null);
  state.monthTracking = data.monthTracking && typeof data.monthTracking === 'object' ? data.monthTracking : null;
  state.yearTracking = data.yearTracking && typeof data.yearTracking === 'object' ? data.yearTracking : null;
  if (state.monthTracking && (!data.chronologicalStations||!data.canonicalStations42)) state.monthTracking.stations = journeyReachedCount();
  if (!state.monthTracking) beginMonthTracking();
  if (!state.yearTracking) beginYearTracking();
  say(t('Year {y}, Month {m} ({d}/12). The journey continues.', { y: yearOfMonth(), m: monthName(), d: monthOfYear() }));
  if (state.hour >= 6 && state.hour < 12) spawnManna();
  startMusic();
  $('menuOverlay').classList.remove('open');
  document.body.classList.remove('menu-open');
  if (restorePendingStationDeparture()){ updateHud(true); return; }
  if (state.raidAlarm&&raiders.length){openRaidDefense(raiders[0],state.raidAlarm);updateHud(true);return;}
  if(state.pendingRaidReceipt&&state.lastRaidReceipt){renderQuickRaidOutcome(state.lastRaidReceipt,true);return;}
  if(openCampaignPrologue())return;
  if(state.tutorialStep>=0){renderTutorial();if(typeof setMobileGuide==='function')setMobileGuide(true);}
  else if(state.guidedCampaign&&state.day===1&&!state.tutorialDone)beginTutorial();
  updateHud(true);
  if (!maybeOpenStory()){
    syncNamedEncounterCamps();
    if (state.hour >= 6 && state.roleDay !== state.day) openDailyRoles(true);
  }
}

function loadGame(){
  if (!hasSave()){ startGame(); return; }
  const found = readSave();
  if (!found){
    setSaveStatus('The save could not be read. Use Import save or recover a backup file.', 'bad');
    return;
  }
  if (!found.data.story){
    const sourceKey = found.source === 'primary' ? SAVE_KEY : found.source === 'backup' ? SAVE_BACKUP_KEY : LEGACY_SAVE_KEY;
    try { retainPreStorySave(localStorage.getItem(sourceKey)); }
    catch (_) { setSaveStatus('Could not retain the original journey. The save has not been migrated.', 'bad'); return; }
  }
  applySaveData(found.data);
  if (found.source === 'backup') setSaveStatus('Recovered the previous save slot.', 'good');
  if (state.mode === 'playing') showQuest(currentStation());
}

async function exportSave(){
  const json = JSON.stringify(savePayload(), null, 2);
  const name = `manna-journey-year-${yearOfMonth()}.json`;
  setSaveStatus('Journey exported.', 'good');
  // Prefer the mobile share sheet when it can carry files; fall back to a
  // plain download on desktop and older browsers.
  try {
    const file = new File([json], name, { type:'application/json' });
    if (navigator.canShare && navigator.canShare({ files:[file] })){
      await navigator.share({ files:[file], title:t('MANNA journey'), text:t('Your MANNA wilderness journey save.') });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError'){ setSaveStatus('Share cancelled.', ''); return; }
  }
  const blob = new Blob([json], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function parseSaveText(text){
  try {
    const migrated = CORE.migrateSave(JSON.parse(text));
    return migrated && CORE.validateSave(migrated) ? migrated : null;
  } catch (_) { return null; }
}

async function importSaveFile(file){
  if (!file) return;
  const text = await file.text().catch(() => '');
  const data = parseSaveText(text);
  if (!data){ setSaveStatus('That file is not a valid MANNA journey.', 'bad'); return; }
  if (!data.story){
    try { retainPreStorySave(text); }
    catch (_) { setSaveStatus('Could not retain the original journey. The save has not been migrated.', 'bad'); return; }
  }
  applySaveData(data);
  saveGame();
  say(t('Imported journey restored.'));
}

function sharePayload(){
  return {
    seed: state.worldSeed,
    day: state.day,
    station: state.stationIndex,
    canonicalStations42:true,
    visited: [...state.visited].map(i => STATIONS[i]?.id).filter(Boolean),
    layout: structures.filter(s=>!s.tribalAuto),
    windowGX,windowGZ,camp:{x:CAMP.x,y:CAMP.y},
    blueprints: state.blueprints
  };
}

function shareCode(){
  return CORE.encodeShare(sharePayload());
}

async function copyShareLink(){
  const code = shareCode();
  const link = `${location.origin}${location.pathname}#journey=${code}`;
  try {
    await navigator.clipboard.writeText(link);
    const hint = $('shareHint');
    if (hint){ hint.textContent = t('Journey link copied.'); hint.className = 'save-status good'; }
  } catch (_) {
    const box = $('shareCode');
    box.value = link; box.focus(); box.select();
    const hint = $('shareHint');
    if (hint){ hint.textContent = t('Clipboard unavailable; the link is selected for copying.'); hint.className = 'save-status'; }
  }
}

function loadShareCode(text){
  const payload = CORE.decodeShare(text);
  if (!payload){ setSaveStatus('That journey code is damaged or unsupported.', 'bad'); return false; }
  if (state.trial){ leaveTrial(true); }
  if (state.mode !== 'menu' && !confirm(t('Load this shared journey? The current run will be replaced.'))) return false;
  state.sharedJourney = payload;
  startGame();
  return true;
}

function openShare(){
  if (state.trial) return;
  state.mode = 'share';
  $('shareCode').value = `${location.origin}${location.pathname}#journey=${shareCode()}`;
  $('shareHint').textContent = t('Share this link or paste another journey code.');
  $('shareHint').className = 'save-status';
  $('shareOverlay').classList.add('open');
  $('pauseOverlay').classList.remove('open');
}
function closeShare(){
  $('shareOverlay').classList.remove('open');
  if (state.mode === 'share') state.mode = 'playing';
}
function consumeShareLink(){
  const match = /[#&]journey=([^&\s]+)/.exec(location.hash || '');
  if (!match) return null;
  const payload = CORE.decodeShare(decodeURIComponent(match[1]));
  if (payload){
    history.replaceState(null, '', location.pathname + location.search);
  }
  return payload;
}

function applySharedToNewGame(p){
  if (!p) return;
  state.day = clamp(p.day, 1, TOTAL_DAYS);
  state.journeyReviewLedger=typeof MannaJourneyReview!=='undefined'?MannaJourneyReview.create(state.day):null;
  state.hour = 6;
  state.stationIndex = clamp(p.station, 0, STATIONS.length - 1);
  state.visited = new Set((p.visited || []).map(id => STATIONS.findIndex(st => st.id === id)).filter(i => i >= 0));
  migrateCanonicalVisitProgress(state,p.canonicalStations42===true);
  syncJourneyStation();
  if(Number.isInteger(p.windowGX)&&Number.isInteger(p.windowGZ)&&p.camp){
    windowGX=p.windowGX;windowGZ=p.windowGZ;CAMP.x=p.camp.x;CAMP.y=p.camp.y;
    FIREP.x=CAMP.x+3.2;FIREP.y=CAMP.y+3.6;
    for(const st of STATIONS){st.x=st.ax-windowGX*GSIZE;st.y=st.ay-windowGZ*GSIZE;}
    buildTerrain(false);buildDecor();markRebuild();
  }
  state.structures = p.layout.map(s => normalizeDefenseStructure({ kind:s.kind, x:s.x, y:s.y, s:1, level:s.level, tribe:TRIBES.some(t => t.name === s.tribe) ? s.tribe : undefined }));
  structures = state.structures;
  state.blueprints = p.blueprints || [null,null,null];
  state.player = { x:CAMP.x, y:CAMP.y, tx:null, ty:null, moving:false };
  placePlayerAtCamp();
  state.health = 100; state.hunger = 100; state.hydration = 100; state.warmth = 100;
  state.stamina = 100; state.faith = 60; state.manna = 6; state.campWater = 26;
  state.waterskin = 0; state.wood = 6; state.wool = 0; state.silver = 12;
  state.raidSpawned = false; state.raidDefense = null;
  beginMonthTracking(); beginYearTracking();
  camX = 0; camY = 0;
  revealAround(CAMP.x, CAMP.y, 6);
  say(t('A shared wilderness opens. Same land, new journey.'));
  updateHud(true); updateCampUI();
  saveGame();
}

function startGame(){
  state.started = true;
  const shared = state.sharedJourney;
  if (state.trial) leaveTrial(true);
  resetState();
  if (builtWorldSeed !== state.worldSeed)buildTerrain();
  buildDecor(); markRebuild();
  if (shared){
    state.guidedCampaign=false;state.tutorialDone=true;
    applySharedToNewGame(shared);
    state.sharedJourney = null;
  }
  syncTribalCampBuildings();
  document.body.classList.remove('menu-open');
  $('menuOverlay').classList.remove('open');
  $('endOverlay').classList.remove('open');
  $('eventOverlay').classList.remove('open');
  $('pauseOverlay').classList.remove('open');
  $('stationOverlay').classList.remove('open');
  $('campOverlay').classList.remove('open');
  $('reportOverlay').classList.remove('open');
  $('raidOverlay').classList.remove('open');
  $('trialsOverlay').classList.remove('open');
  $('trialResultOverlay').classList.remove('open');
  $('shareOverlay').classList.remove('open');
  $('settingsOverlay').classList.remove('open');
  startMusic();
  playSfx('click', 0.25);
  showQuest(currentStation());
  updateHud(true);
  if (!openCampaignPrologue()&&!shared) beginTutorial();
  saveGame();
}

