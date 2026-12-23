function eat(){
  if (state.mode !== 'playing' || (typeof campPlanningPaused==='function'&&campPlanningPaused())) return;
  if (state.manna < 2){ say(foodSentence(state.trial ? 'Not enough manna in the basket. Gather more first.' : 'Not enough manna in the basket. Assign manna crews at morning muster.','Not enough provisions in the basket.')); return; }
  state.manna -= 2;
  state.hunger = clamp(state.hunger + 38, 0, 100);
  state.health = clamp(state.health + 6, 0, 100);
  state.faith = clamp(state.faith + 1, 0, 100);
  say(foodSentence('You eat manna. Hunger eases, and the people take heart.','You eat some provisions. Hunger eases, and the people take heart.'));
  playSfx('pickup', 0.3);
  updateHud(true);
}

function drink(){
  if (state.mode !== 'playing' || (typeof campPlanningPaused==='function'&&campPlanningPaused())) return;
  if (state.waterskin <= 0){ say(t('The waterskin is empty. Draw water at a spring with E.')); return; }
  state.waterskin--;
  state.hydration = clamp(state.hydration + 40, 0, 100);
  state.health = clamp(state.health + 2, 0, 100);
  say(t('You drink from the waterskin. The dust loosens its grip.'));
  playSfx('water', 0.3);
  updateHud(true);
}

function interact(){
  if (state.mode !== 'playing' || (typeof campPlanningPaused==='function'&&campPlanningPaused())) return;
  const it = state.interaction;
  if (it?.type === 'raider'){ openRaidDefense(it.raider); return; }
  if (it?.type === 'wood'){ gatherWood(it.node); return; }
  if (it?.type === 'rock'){ gatherStone(it.node); return; }
  if (it?.type === 'foe'){ openBattle(it.foe); return; }
  if (it?.type === 'citizen'){ counselCitizen(it.citizen); return; }
  if (it?.type === 'market'){ openMarket(); return; }
  if (it?.type === 'fire'){
    state.warmth = clamp(state.warmth + 45, 0, 100);
    state.stamina = clamp(state.stamina + 22, 0, 100);
    if (state.sick > 0 && Math.random() < 0.5){
      healSickCitizens(1);
      say(t('You warm yourself at the fire. One of the sick recovers a little.'));
    } else {
      say(t('You warm yourself at the fire. Strength returns.'));
    }
    burst(state.player.x, state.player.y, '#ffb257', 9);
    playSfx('day', 0.18);
    updateHud(true);
    return;
  }
  if (it?.type === 'water'){
    if (!state.trial){ say(t('Assign water crews at muster.')); return; }
    state.waterskin = 3;
    state.campWater = clamp(state.campWater + 25, 0, 100);
    if (state.monthTracking) state.monthTracking.waterDrawn += 25;
    if (state.dayTracking) state.dayTracking.water += 25;
    state.hydration = clamp(state.hydration + 12, 0, 100);
    say(t('You fill the waterskin and carry water back for the camp.'));
    burst(state.player.x, state.player.y, '#7fc4e8', 10);
    playSfx('water', 0.4);
    updateHud(true);
    return;
  }
  say(t('Nothing to draw from here. Look for the blue springs.'));
}

function waitHour(){
  if (state.mode !== 'playing' || (typeof campPlanningPaused==='function'&&campPlanningPaused())) return;
  addGameTime(1);
  state.hunger = clamp(state.hunger - 2.5, 0, 100);
  state.hydration = clamp(state.hydration - 3, 0, 100);
  say(t('You wait an hour.'));
  updateHud(true);
}

function setSpeed(speed){
  state.speed = speed;
}

/* ---------------------------- interactions --------------------------- */

function openStation(){
  const s = currentStation();
  if (!s || !canEnterStation()) return;
  state.mode = 'station';
  state.focusStation = s;
  state.visited.add(state.stationIndex);
  if (!state.routeLog.includes(s.id)) state.routeLog.push(s.id);
  // Remember when each halt was reached, so the journey chart can retell it.
  state.stationVisits = state.stationVisits || {};
  if (!state.stationVisits[s.id]) state.stationVisits[s.id] = { d: state.day };
  const completeBadge=$('stationTaskComplete');
  if(completeBadge)completeBadge.hidden=true;
  $('stationKicker').textContent = t(s.scripture);
  $('stationTitle').textContent = t(s.title);
  $('stationText').textContent = t(s.text);
  $('stationTrial').textContent = t(s.trial);
  const bits = [];
  const b = s.blessing || {};
  if (b.health){ state.health = clamp(state.health + b.health, 0, 100); bits.push(t('Wellbeing +') + b.health); }
  if (b.hydration){ state.hydration = 100; bits.push(t('Water restored')); }
  if (b.campWater){ state.campWater = clamp(state.campWater + b.campWater, 0, 100); bits.push(t('Camp water +') + b.campWater); }
  if (b.warmth){ state.warmth = clamp(state.warmth + b.warmth, 0, 100); bits.push(t('Warmth +') + b.warmth); }
  if (b.faith){ state.faith = clamp(state.faith + b.faith, 0, 100); bits.push(t('Faith +') + b.faith); }
  if (b.manna){ state.manna += b.manna; bits.push(foodLabel()+' +' + b.manna); }
  state.score += 100;
  $('stationBlessing').textContent = bits.length ? t('Blessing: {list}', { list: bits.join(' · ') }) : '';
  $('stationOverlay').classList.add('open');
  journeyStationCompleted(s);
  playSfx('coins', 0.3);
  revealAround(s.x, s.y, 6);
  updateHud(true);
}

function advanceStation(){
  state.pendingStationDeparture = null;
  state.focusStation = null;
  state.mode = 'playing';
  syncWorldExtent();
  // The next campaign landmark is chronological and may still be locked.
  const nextIdx = pickNextStation(CAMP);
  if (nextIdx < 0){
    state.stationIndex = STATIONS.length;
    say(t('story.allStations'));
    saveGame(); updateHud(true);
    return;
  }
  state.stationIndex = nextIdx;
  const next = currentStation();
  if (!next){
    showQuest(null);
    saveGame(); updateHud(true); return;
  }
  leadToStation(next);
  saveGame(); updateHud(true);
}

function leadToStation(next){
  // Decamp: the pillar leads to new ground near the next station. The
  // tabernacle and the tents travel and are re-pitched free; sentry posts
  // and watchtowers go into the store and must be built out again.
  const site = findCampSiteNear(next);
  if (site && migrateCamp(site)){
    say(t(sanctuaryReady() ? 'Israel breaks camp and follows the pillar to {name}. The tabernacle and the tents are re-pitched; set out the watchtowers and sentry posts again.' : 'Israel breaks camp and follows the pillar to {name}. The tents are re-pitched; set out the watchtowers and sentry posts again.', { name: t(next.name) }));
    playSfx('day', 0.3);
    revealAround(Math.floor(next.x), Math.floor(next.y), 7);
    markGridsSeen();
  } else {
    say(t('The pillar moves on to {name}. Follow the cloud.', { name: t(next.name) }));
  }
  showQuest(next);
}

function closeStation(){
  $('stationOverlay').classList.remove('open');
  const s = state.focusStation || currentStation();
  state.mode = 'playing';
  onStationLeft(s);
  advanceStation();
}

/* Map travel may offer a nearby placement for encounters already unlocked;
   arrival alone cannot reveal a foe before the canonical story day. */
function onStationLeft(s){
  if (!s) return;
  syncNamedEncounterCamps(s);
  updateHud(true);
}

function openMarket(){
  state.mode = 'market';
  updateMarket();
  $('marketOverlay').classList.add('open');
}
function updateMarket(){
  $('marketInfo').textContent = foodSentence('Manna in basket: {m} · Silver: {s} · Faith: {f}%','Provisions in basket: {m} · Silver: {s} · Faith: {f}%', { m: state.manna, s: state.silver, f: Math.round(state.faith) });
  $('mSell').disabled = state.manna < 5;
  const sellLabel=$('mSell').querySelector('span[data-i18n]'); if(sellLabel){sellLabel.dataset.i18n=mannaEnabled()?'Sell 5 manna':'Sell 5 provisions';sellLabel.textContent=t(sellLabel.dataset.i18n);}
  $('mWater').disabled = state.silver < 8;
  $('mTithe').disabled = state.silver < 10 || state.faith >= 100;
  $('sellPrice').textContent = t('(+{n} silver)', { n: 5*2 });
}
function closeMarket(){
  $('marketOverlay').classList.remove('open');
  state.mode = 'playing';
  updateHud(true);
}

function openPause(){
  if (state.mode === 'playing'){
    state.mode = 'paused';
    saveGame();
    $('pauseOverlay').classList.add('open');
  } else if (state.mode === 'paused'){
    closePause();
  }
}
function closePause(){
  $('pauseOverlay').classList.remove('open');
  if (state.mode === 'paused') state.mode = 'playing';
}

function openAbout(){
  if (state.mode !== 'playing') return;
  state.mode = 'about';
  renderTribeStats();
  renderJourneyMap();
  renderJourneyStations();
  renderJourneyTasks();
  selectAboutTab('journey');
  $('aboutOverlay').classList.add('open');
}

/* Journey panel: the route walked so far and the stations along it.
   Same parchment cartography as the map overlay, sized to the panel. */
function renderJourneyMap(c = $('aboutMapCanvas'), inset = 0, selected = null){
  if (!c) return [];
  const pins = [];
  /* The about panel draws the map at double resolution so the parchment
     work stays crisp when it is stretched to the column's width; the map
     overlay keeps its own size. Everything decorative scales with u. */
  if (c.id !== 'mapCanvas' && c.width < 1200){ c.width = 1280; c.height = 660; }
  const mg = c.getContext('2d');
  const mw = c.width, mh = c.height;
  const u = mw / (c.id === 'mapCanvas' ? 720 : 640);
  mg.clearRect(0,0,mw,mh);
  const absOf = (v, w) => v + w*GSIZE;   // window-local -> absolute tiles

  // Bounds: every station, the camp and Moses, padded for labels.
  const campX = absOf(CAMP.x, windowGX), campY = absOf(CAMP.y, windowGZ);
  const px = absOf(state.player.x, windowGX), py = absOf(state.player.y, windowGZ);
  let minX = Math.min(campX, px), maxX = Math.max(campX, px);
  let minY = Math.min(campY, py), maxY = Math.max(campY, py);
  const include = st => { minX = Math.min(minX, st.ax); maxX = Math.max(maxX, st.ax); minY = Math.min(minY, st.ay); maxY = Math.max(maxY, st.ay); };
  STATIONS.forEach((st,i)=>{ if(mapStationReached(i)) include(st); });
  mapRecordedPoints().forEach(include);
  minX-=26;maxX+=26;minY-=26;maxY+=26;
  // The route and camp panel share the wilderness chart camera. Inset is
  // only for marker placement: terrain continues beneath the legend.
  const worldSize=GEO_CELLS*GEO_CELL || Math.max(maxX,maxY,N,1);
  const view=fitMapViewport({ax0:minX,ax1:maxX,ay0:minY,ay1:maxY},mw,mh,inset,worldSize,null,30*u,32*u);
  const scale=view.A,mx=ax=>view.pt(ax,0).x,my=ay=>view.pt(0,ay).y;

  // Parchment ground: warm light in the middle, age darkening to the edges.
  const bg = mg.createLinearGradient(0,0,0,mh);
  bg.addColorStop(0,'#dcbf8d'); bg.addColorStop(.55,'#cfae77'); bg.addColorStop(1,'#b3905a');
  mg.fillStyle = bg; mg.fillRect(0,0,mw,mh);
  const glow = mg.createRadialGradient(mw*.42,mh*.4,10,mw*.42,mh*.4,mw*.72);
  glow.addColorStop(0,'rgba(255,236,190,.34)'); glow.addColorStop(.6,'rgba(255,236,190,0)');
  mg.fillStyle = glow; mg.fillRect(0,0,mw,mh);

  // Geography, if the location map is loaded: faint land colouring under the route.
  if (GEO_GRID.length){
    const terrainArt=drawTerrainArtwork(mg,view,mw,mh);
    mg.globalAlpha=terrainArt?1:.5;
    const cellPx = GEO_CELL*scale;
    const {cx0,cx1,cz0,cz1}=chartVisibleCells(view,GEO_CELL,GEO_CELLS);
    for(let cz=cz0;cz<=cz1;cz++)for(let cx=cx0;cx<=cx1;cx++){
      if(terrainArt&&!terrainArtworkChanged(cx,cz))continue;
      const code = GEO_GRID[cz][cx], L = GEO.legend[code] || GEO.legend.D;
      mg.fillStyle = CARTO_WASH[code] || L.color;
      mg.fillRect(mx(cx*GEO_CELL), my(cz*GEO_CELL), cellPx+.6, cellPx+.6);
    }
    mg.globalAlpha = 1;
    // wash the colours back into the parchment so they read as ink, not tiles
    mg.fillStyle = 'rgba(211,174,119,.22)'; mg.fillRect(0,0,mw,mh);
    drawGeographyDetail(mg,view,u);
  }

  // Speckle and fibre, then the aged vignette.
  for (let i=0;i<560;i++){
    const x=(i*97)%mw, y=(i*53)%mh;
    mg.fillStyle = i%3 ? 'rgba(120,80,40,.07)' : 'rgba(255,240,205,.10)';
    mg.fillRect(x, y, 1.3*u, 1.3*u);
  }
  mg.strokeStyle = 'rgba(120,80,40,.05)'; mg.lineWidth = 1;
  for (let i=0;i<16;i++){ const x0=(i*113)%mw, y0=(i*67)%(mh-20*u)+10*u;
    mg.beginPath(); mg.moveTo(x0,y0); mg.lineTo(x0+(40+(i*29)%90)*u,y0); mg.stroke(); }
  const vig = mg.createRadialGradient(mw/2,mh/2,Math.min(mw,mh)*.35,mw/2,mh/2,Math.max(mw,mh)*.72);
  vig.addColorStop(0,'rgba(70,44,20,0)'); vig.addColorStop(1,'rgba(70,44,20,.30)');
  mg.fillStyle = vig; mg.fillRect(0,0,mw,mh);



  // Decorative ink frame with corner ticks.
  mg.strokeStyle = 'rgba(90,60,30,.55)'; mg.lineWidth = 1.6*u;
  mg.strokeRect(3*u,3*u,mw-6*u,mh-6*u);
  mg.strokeStyle = 'rgba(90,60,30,.3)'; mg.lineWidth = 1*u;
  mg.strokeRect(8*u,8*u,mw-16*u,mh-16*u);
  mg.strokeStyle = 'rgba(90,60,30,.5)'; mg.lineWidth = 1.4*u;
  [[8*u,8*u,1,1],[mw-8*u,8*u,-1,1],[8*u,mh-8*u,1,-1],[mw-8*u,mh-8*u,-1,-1]].forEach(([x,y,sx,sy]) => {
    mg.beginPath(); mg.moveTo(x+9*u*sx,y); mg.lineTo(x,y); mg.lineTo(x,y+9*u*sy); mg.stroke();
  });

  // Compass rose: twin rings, ticks, and an eight-point star with a north flame.
  const crx = mw-34*u, cry = 36*u, crr = 17*u;
  mg.strokeStyle = 'rgba(60,40,20,.55)'; mg.lineWidth = 1.2*u;
  mg.beginPath(); mg.arc(crx,cry,crr,0,6.28); mg.stroke();
  mg.strokeStyle = 'rgba(60,40,20,.3)'; mg.lineWidth = 1*u;
  mg.beginPath(); mg.arc(crx,cry,crr*.68,0,6.28); mg.stroke();
  for (let k=0;k<8;k++){ const a=k*Math.PI/4;
    mg.beginPath(); mg.moveTo(crx+Math.sin(a)*crr, cry-Math.cos(a)*crr);
    mg.lineTo(crx+Math.sin(a)*(crr-3.5*u), cry-Math.cos(a)*(crr-3.5*u));
    mg.strokeStyle = 'rgba(60,40,20,.5)'; mg.lineWidth = 1*u; mg.stroke(); }
  const petal = (a, fill, len) => { mg.beginPath(); mg.moveTo(crx,cry);
    mg.lineTo(crx+Math.sin(a-.3)*crr*.55, cry-Math.cos(a-.3)*crr*.55);
    mg.lineTo(crx+Math.sin(a)*crr*len, cry-Math.cos(a)*crr*len);
    mg.lineTo(crx+Math.sin(a+.3)*crr*.55, cry-Math.cos(a+.3)*crr*.55);
    mg.closePath(); mg.fillStyle = fill; mg.fill(); };
  [Math.PI/2, Math.PI, -Math.PI/2].forEach(a => petal(a,'rgba(93,65,40,.7)',.8));
  [Math.PI*.25, Math.PI*.75, -Math.PI*.25, -Math.PI*.75].forEach(a => petal(a,'rgba(93,65,40,.4)',.55));
  petal(0,'#8a2f22',.95);
  mg.fillStyle = '#332112'; mg.font = `700 ${10*u}px Cinzel, Georgia, serif`; mg.textAlign = 'center';
  mg.fillText(t('N'), crx, cry-crr-4*u);

  // Connect only actual recorded camps and visits, never the unknown goal.
  const pts = mapRecordedPoints().map(p=>[mx(p.ax),my(p.ay)]);
  if (pts.length > 1){
    mg.strokeStyle = 'rgba(90,60,30,.20)'; mg.lineWidth = 6*u; mg.lineCap = 'round';
    mg.beginPath(); pts.forEach((pt,k) => k ? mg.lineTo(pt[0],pt[1]) : mg.moveTo(pt[0],pt[1])); mg.stroke();
    mg.strokeStyle = 'rgba(58,36,16,.74)'; mg.lineWidth=1.6*u;
    mg.beginPath(); pts.forEach((pt,k) => k ? mg.lineTo(pt[0],pt[1]) : mg.moveTo(pt[0],pt[1])); mg.stroke();
  }

  // Camps pitched along the way.
  const tent = (ax, ay) => {
    const x = mx(ax), y = my(ay), w = 5.5*u, h = 4.8*u;
    mg.save(); mg.shadowColor = 'rgba(40,24,12,.5)'; mg.shadowBlur = 3*u; mg.shadowOffsetY = 1.5*u;
    mg.fillStyle = '#cfb98d';
    mg.beginPath(); mg.moveTo(x-w,y+h); mg.lineTo(x,y-h); mg.lineTo(x+w,y+h); mg.closePath(); mg.fill();
    mg.restore();
    mg.fillStyle = 'rgba(90,60,30,.35)';
    mg.beginPath(); mg.moveTo(x,y-h); mg.lineTo(x+w,y+h); mg.lineTo(x+w*.2,y+h); mg.closePath(); mg.fill();
    mg.strokeStyle = 'rgba(42,26,16,.85)'; mg.lineWidth = 1.2*u;
    mg.beginPath(); mg.moveTo(x-w,y+h); mg.lineTo(x,y-h); mg.lineTo(x+w,y+h); mg.closePath(); mg.stroke();
  };
  (state.campSites||[]).forEach(cs => tent(absOf(cs.x, windowGX), absOf(cs.y, windowGZ)));
  tent(campX, campY);
  mg.fillStyle = '#332112'; mg.font = `600 ${9*u}px Cinzel, Georgia, serif`; mg.textAlign = 'center';
  mg.fillText(t('Camp'), mx(campX), my(campY)-8*u);

  // Stations: visited halts, the pillar's next stop, and the halts still ahead.
  STATIONS.forEach((st,i) => {
    const visited = mapStationReached(i);
    if(!visited)return;
    const active = state.stationIndex === i;
    const x = mx(st.ax), y = my(st.ay);
    pins.push({x,y,r:11*u,kind:'station',i});
    if (visited){
      mg.save(); mg.shadowColor = 'rgba(40,24,12,.45)'; mg.shadowBlur = 4*u; mg.shadowOffsetY = 1.5*u;
      mg.beginPath(); mg.arc(x,y,4.8*u,0,6.28); mg.fillStyle = '#9dbb74'; mg.fill(); mg.restore();
      mg.strokeStyle = '#2a1a10'; mg.lineWidth = 1.5*u; mg.stroke();
      mg.beginPath(); mg.arc(x-1.4*u,y-1.6*u,1.4*u,0,6.28); mg.fillStyle = 'rgba(255,250,230,.7)'; mg.fill();
    } else if (active){
      // the pillar of fire waits here
      mg.save();
      const fl = mg.createRadialGradient(x,y-6*u,1,x,y-6*u,13*u);
      fl.addColorStop(0,'rgba(255,214,120,.9)'); fl.addColorStop(.5,'rgba(232,184,74,.35)'); fl.addColorStop(1,'rgba(232,184,74,0)');
      mg.fillStyle = fl; mg.beginPath(); mg.arc(x,y-6*u,13*u,0,6.28); mg.fill();
      mg.fillStyle = '#f4d489';
      mg.beginPath(); mg.moveTo(x,y-13*u);
      mg.quadraticCurveTo(x+4.2*u,y-6*u,x+2.6*u,y-1*u);
      mg.quadraticCurveTo(x,y+1.8*u,x-2.6*u,y-1*u);
      mg.quadraticCurveTo(x-4.2*u,y-6*u,x,y-13*u); mg.fill();
      mg.strokeStyle = 'rgba(120,70,20,.6)'; mg.lineWidth = 1*u; mg.stroke();
      mg.restore();
      mg.strokeStyle = 'rgba(232,184,74,.65)'; mg.lineWidth = 1.8*u;
      mg.beginPath(); mg.arc(x,y+2*u,8.5*u,0,6.28); mg.stroke();
    } else {
      mg.beginPath(); mg.arc(x,y,3.6*u,0,6.28); mg.fillStyle = '#d8bd8a'; mg.fill();
      mg.strokeStyle = '#6d5330'; mg.lineWidth = 1.6*u; mg.stroke();
      mg.beginPath(); mg.arc(x,y,6.2*u,0,6.28); mg.strokeStyle = 'rgba(109,83,48,.35)'; mg.lineWidth = 1*u; mg.stroke();
    }
    if (selected === i){
      mg.strokeStyle = 'rgba(232,184,74,.8)'; mg.lineWidth = 1.8*u;
      mg.beginPath(); mg.arc(x,y,10.5*u,0,6.28); mg.stroke();
    }
    mg.font = visited || active || selected === i ? `700 ${11*u}px Georgia, serif` : `italic ${10*u}px Georgia, serif`;
    mg.fillStyle = '#332112';
    const left = x+(8+mg.measureText(t(st.name)).width/u)*u+8*u > mw-10*u;
    mg.textAlign = left ? 'right' : 'left';
    const tx = left ? x-8*u : x+8*u;
    mg.strokeStyle = '#e9d2a3'; mg.lineWidth = 2.4*u; mg.lineJoin = 'round';
    mg.strokeText(t(st.name),tx,y+3*u);
    mg.fillText(t(st.name),tx,y+3*u);
  });

  // Moses: a lamp walking the map.
  mg.save(); mg.shadowColor = 'rgba(255,250,230,.9)'; mg.shadowBlur = 6*u;
  mg.fillStyle = '#f6e9d0'; mg.beginPath(); mg.arc(mx(px),my(py),3.8*u,0,6.28); mg.fill(); mg.restore();
  mg.strokeStyle = '#2a1a10'; mg.lineWidth = 1.4*u; mg.stroke();

  // Progress, bottom-left, set in an ink pill.
  const plabel = t('{a} of {b} stations reached',{a:STATIONS.filter((st,i)=>mapStationReached(i)).length,b:STATIONS.length});
  mg.font = `600 ${10*u}px Cinzel, Georgia, serif`; mg.textAlign = 'left';
  const tw = mg.measureText(plabel).width, bx = inset+12*u, by = mh-28*u;
  mg.fillStyle = 'rgba(42,26,16,.78)';
  if (mg.roundRect){ mg.beginPath(); mg.roundRect(bx,by,tw+22*u,18*u,9*u); mg.fill();
    mg.strokeStyle = 'rgba(232,184,74,.4)'; mg.lineWidth = 1*u; mg.stroke(); }
  else mg.fillRect(bx,by,tw+22*u,18*u);
  mg.fillStyle = '#e8c87a'; mg.fillText(plabel, bx+11*u, by+13*u);
  return pins;
}

function renderJourneyStations(box = $('journeyStations'), interactive = false, selected = null){
  if (!box) return;
  box.innerHTML = STATIONS.map((st,i) => {
    if(!mapStationReached(i)) return '';
    const cls = 'is-visited';
    const status = t('Blessing received');
    const tag = interactive ? 'button' : 'div';
    const action = interactive ? ` type="button" data-route-station="${i}" aria-pressed="${selected === i}"` : '';
    return `<${tag} class="jm-row ${cls}"${action}><b>${t(st.name)}</b><span class="jm-scripture">${t(st.scripture)}</span>` +
      `<span class="jm-status">${status}</span></${tag}>`;
  }).join('') || `<p class="mi-hint">${t('Nothing marked here yet.')}</p>`;
}
function closeAbout(){
  clearTribeAction();
  $('aboutOverlay').classList.remove('open');
  if (state.mode === 'about') state.mode = 'playing';
}
const SETTINGS_TABS = ['access','controls','data','credits'];
let settingsTab = 'access';
function selectSettingsTab(id){
  if (!SETTINGS_TABS.includes(id)) id = 'access';
  settingsTab = id;
  for (const t of SETTINGS_TABS){
    const btn = document.querySelector(`[data-settings-tab="${t}"]`);
    const panel = $('settingsPanel-' + t);
    if (btn) btn.setAttribute('aria-selected', t === id ? 'true' : 'false');
    if (panel) panel.hidden = t !== id;
  }
}
function openSettings(){
  if (state.trial) return;
  state.settingsReturn = state.mode === 'menu' ? 'menu' : 'playing';
  state.mode = 'settings';
  $('pauseOverlay').classList.remove('open');
  updateSettingsUI();
  updateStoryBackupButton();
  keymapListening = null;
  renderKeymapUI();
  selectSettingsTab(settingsTab || 'access');
  $('settingsOverlay').classList.add('open');
}
function closeSettings(){
  keymapListening = null;
  $('settingsOverlay').classList.remove('open');
  if (state.mode === 'settings') state.mode = state.settingsReturn || 'playing';
}
function openControls(){
  if (state.trial) return;
  state.controlsReturn = ['menu','paused','settings','playing','camp'].includes(state.mode) ? state.mode : 'playing';
  state.mode = 'controls';
  $('pauseOverlay').classList.remove('open');
  $('settingsOverlay').classList.remove('open');
  $('controlsOverlay').classList.add('open');
}
function closeControls(){
  $('controlsOverlay').classList.remove('open');
  if (state.mode === 'controls'){
    const back = state.controlsReturn || 'playing';
    state.mode = back;
    if (back === 'settings') $('settingsOverlay').classList.add('open');
    else if (back === 'paused') $('pauseOverlay').classList.add('open');
  }
}
function openCredits(){
  if (state.mode !== 'playing' && state.mode !== 'menu' && state.mode !== 'paused' && state.mode !== 'settings') return;
  state.creditsReturn = state.mode;
  state.mode = 'credits';
  updateMusicToggle();
  $('settingsOverlay').classList.remove('open');
  $('creditsOverlay').classList.add('open');
}
function closeCredits(){
  $('creditsOverlay').classList.remove('open');
  if (state.mode === 'credits'){
    const back = state.creditsReturn || 'playing';
    state.mode = back;
    if (back === 'settings') $('settingsOverlay').classList.add('open');
  }
}

function openMap(purpose = 'journey'){
  if (state.mode !== 'playing') return;
  if (purpose === 'attack' && preparePracticeRaiderCamps()) saveGame();
  if (typeof playSfx === 'function') playSfx('ui');
  // Re-opening with the same purpose keeps the reader's place; changing
  // purpose (map button -> Attack) jumps to the matching folder.
  const keepSelection = mapPurpose === purpose && mapSelection &&
    (purpose === 'journey' ? mapRegion === 'route' : mapRegion === 'wilderness');
  mapPurpose = purpose;
  state.mode = 'map';
  mapPassageInquiry = null;
  mapFoeInquiry = null;
  mapLoreOpen = null;
  $('mapOverlay').classList.add('open');
  if (!keepSelection && mapPurpose !== 'attack' && mapRegion !== 'wilderness'){ selectMapRegion('wilderness'); return; }
  if (!keepSelection && mapPurpose === 'attack'){
    selectMapRegion('wilderness');
    const camp = foeCamps[0];
    mapSelection = camp ? {kind:'foe', i:0, id:camp.id} : null;
    renderMapNavigation(); renderMapInfo(); drawMap();
    return;
  }
  renderMapNavigation(); renderMapInfo(); drawMap();
}
function closeMap(){
  $('mapOverlay').classList.remove('open');
  if (state.mode === 'map') state.mode = 'playing';
  updateHud(true);
}

/* Report the actual ending condition and observed evidence, rather than
   guessing which earlier choices caused a loss from final scores alone. */
const WELLBEING_LABELS = {
  campWater:'Empty camp water stores',hunger:'Personal hunger',thirst:'Personal dehydration',
  cold:'Dangerously low warmth',exhaustion:'Moving while exhausted',night:'Time outside campfire warmth at night',
  illness:'Illness in the camp',foodShort:'Insufficient food at dusk',waterShort:'Insufficient water at dusk',
  hoarding:'Spoiled hoarded manna',rebellion:'Tribal rebellion',raid:'Injury during an encounter',discipline:'Cost of camp discipline'
};
const FAILURE_TRACK_LABELS={health:'Camp health',food:'Food security',water:'Water security',faith:'Camp faith',order:'Camp order'};
function journeyFailureReport(snapshot, detail={}){
  const value=(v)=>Number.isFinite(v)?Math.round(clamp(v,0,100)):null;
  const pct=(label,v)=>[label,value(v)===null?'—':value(v)+'%'];
  const vitalRows=[pct('Health',snapshot.health),pct('Hunger',snapshot.hunger),pct('Thirst',snapshot.hydration),pct('Warmth',snapshot.warmth),pct('Energy',snapshot.stamina),pct('Faith',snapshot.faith)];
  const kind=detail.kind||'unknown';
  let why='', evidence=[], advice=[], rows=[];
  if(kind==='wellbeing'){
    why=t('Moses’s personal health reached zero. The camp may still have supplies or faith, but he can no longer continue.');
    rows=vitalRows;
    const totals={};
    for(const row of normalizeWellbeingHistory(snapshot.wellbeingHistory,snapshot.day)){
      for(const [cause,n] of Object.entries(row.losses)) totals[cause]=(totals[cause]||0)+n;
    }
    const ranked=Object.entries(totals).sort((a,b)=>b[1]-a[1]);
    if(ranked.length){
      evidence.push(t('Recorded health losses over the last seven game days, before any recovery:'));
      for(const [cause,n] of ranked)evidence.push(t('{cause}: {n} health points lost.',{cause:t(WELLBEING_LABELS[cause]),n:n<0.1?'<0.1':Number(n.toFixed(1))}));
    }else evidence.push(t('No recent health-loss record is available for this save. The final readings below show the condition at failure, not its complete cause.'));
    const causes=new Set(ranked.map(([cause])=>cause));
    if(causes.has('campWater')||causes.has('thirst')||causes.has('waterShort')||snapshot.hydration<20||snapshot.campWater<=0)advice.push(t('Assign water crews at morning muster, refill the waterskin and drink before thirst reaches zero.'));
    if(causes.has('hunger')||causes.has('foodShort')||snapshot.hunger<20)advice.push(t('Check Projected stores, reserve enough food for dusk and eat before hunger reaches zero.'));
    if(causes.has('cold')||causes.has('night')||snapshot.warmth<20)advice.push(t('Return to the campfire before nightfall and warm up. Staying away from the fire at night steadily drains health.'));
    if(causes.has('exhaustion')||snapshot.stamina<20)advice.push(t('Rest when energy is low; avoid moving while exhausted.'));
    if(causes.has('illness')||causes.has('hoarding')||snapshot.sick>0)advice.push(t('Avoid hoarding manna outside Sabbath preparation and keep the camp supplied to reduce illness.'));
    if(causes.has('raid')||causes.has('rebellion'))advice.push(t('Build protection, assign a watch and resolve tribal grievances before they grow.'));
    if(!advice.length||causes.has('discipline'))advice.push(t('Keep an eye on Moses’s health and the survival gauges; recover at camp before undertaking another journey.'));
  }else if(kind==='weekly'){
    why=t('The camp’s {track} condition reached zero at the weekly resolution, independently of Moses’s personal health.',{track:t(FAILURE_TRACK_LABELS[detail.track]||'Health')});
    rows=Object.entries(FAILURE_TRACK_LABELS).map(([key,label])=>pct(label,snapshot.weekly?.tracks?.[key]));
    evidence=(detail.report?.notes||[]).slice();
    const before=detail.report?.before?.[detail.track],after=detail.report?.after?.[detail.track];
    if(Number.isFinite(before)&&Number.isFinite(after))evidence.unshift(t('{track} fell from {before}% to {after}% this week.',{track:t(FAILURE_TRACK_LABELS[detail.track]),before,after}));
    const e=detail.events||{};
    if(e.daysShort)advice.push(t('Use the morning muster forecast to plan enough food and water for all tribes, including the Sabbath reserve.'));
    if(e.thirsty||detail.track==='water')advice.push(t('Assign water crews, replenish the camp stores and move to a fresh water source when the local supply runs out.'));
    if(e.sick||detail.track==='health')advice.push(t('Keep food and water security above critical levels and avoid hoarded manna that spreads illness.'));
    if(e.tribeRebellions||e.judgementsPoor||detail.track==='order'||detail.track==='faith')advice.push(t('Resolve petitions fairly, address tribal unrest and maintain faith through prayer and reliable supplies.'));
    if(e.stolen||e.battles>e.battlesWon)advice.push(t('Strengthen the camp watch and defenses to reduce losses during raids.'));
    if(!advice.length)advice.push(t('Review the weekly condition reports and act before any condition reaches zero.'));
  }else if(kind==='faith'||kind==='unrest'){
    why=t(kind==='faith'?'Moses’s faith reached zero, so the journey could not continue.':'The camp’s unrest indicator reached its maximum after persistent low faith.');
    rows=[pct('Faith',snapshot.faith),pct('Unrest',snapshot.calf)];
    if(Number.isFinite(snapshot.monthTracking?.daysShort))evidence.push(t('{n} recorded days without sufficient supplies this week.',{n:snapshot.monthTracking.daysShort}));
    if(snapshot.campWater<=0)evidence.push(t('The camp had no water left.'));
    if(snapshot.sick>0)evidence.push(t('{n} sick in the camp.',{n:snapshot.sick}));
    advice.push(t('Resolve petitions fairly, address tribal unrest and maintain faith through prayer and reliable supplies.'));
    advice.push(t('Use the morning muster forecast to plan enough food and water for all tribes, including the Sabbath reserve.'));
  }else if(kind==='time'){
    why=t('The forty-year calendar ended before the final story was completed.');
    const missing=MannaStory.events.filter(event=>!snapshot.story?.completed?.[event.id]?.acknowledged);
    evidence.push(t('{n} story events remained unacknowledged.',{n:missing.length}));
    advice.push(t('Follow the current Journey objective, acknowledge story events and reach the final stage before the calendar ends.'));
  }else{
    why=t('The journey could not continue. These were the final survival readings.');
    rows=vitalRows;
    advice.push(t('Review the weekly condition reports and act before any condition reaches zero.'));
  }
  return {why,rows,evidence,advice};
}
function renderJourneyFailure(win,detail){
  const panel=$('endDetails');
  panel.hidden=!!win;
  if(win){panel.innerHTML='';return;}
  const report=journeyFailureReport(state,detail);
  const lines=items=>items.map(item=>'<li>'+escapeHtml(item)+'</li>').join('');
  panel.innerHTML='<p class="end-explanation">'+escapeHtml(report.why)+'</p>'+
    (report.rows.length?'<div class="end-vitals">'+report.rows.map(([label,v])=>'<div><span>'+escapeHtml(t(label))+'</span><b class="'+(v==='0%'?'end-critical':'')+'">'+escapeHtml(v)+'</b></div>').join('')+'</div>':'')+
    (report.evidence.length?'<section><h3>'+escapeHtml(t('What contributed'))+'</h3><ul>'+lines(report.evidence)+'</ul></section>':'')+
    '<section><h3>'+escapeHtml(t('How to improve next time'))+'</h3><ul>'+lines(report.advice)+'</ul></section>';
}
function endGame(win, reason, detail={}){
  if (state.mode === 'end') return;
  state.mode = 'end';
  state.endShown = true;
  $('endKicker').textContent = win ? t('story.finalReference') : t('The wilderness');
  $('endTitle').textContent = win ? t('story.promisedLand') : t('The journey ends');
  $('endReason').textContent = t(reason);
  renderJourneyFailure(win,detail);
  const reached = state.visited.size;
  $('endStats').innerHTML = `
    <div><b>${yearOfMonth(Math.min(state.day,TOTAL_DAYS))}</b>${t('Year')}</div>
    <div><b>${monthOfYear(Math.min(state.day,TOTAL_DAYS))}/12</b>${t('Month')}</div>
    <div><b>${reached}/8</b>${t('Stations')}</div>
    <div><b>${Math.round(state.faith)}%</b>${t('Faith')}</div>
    <div><b>${state.score}</b>${t('Renown')}</div>`;
  $('endOverlay').classList.add('open');
  $('menuOverlay').classList.remove('open');
  $('campOverlay').classList.remove('open');
  $('reportOverlay').classList.remove('open');
  $('eventOverlay').classList.remove('open');
  $('eventOverlay').classList.remove('open');
  $('raidOverlay').classList.remove('open');
  $('settingsOverlay').classList.remove('open');
  $('tutorialPanel').hidden = true;
  state.tutorialStep = -1;
  playSfx(win ? 'coins' : 'over', 0.5);
  try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_BACKUP_KEY); } catch (_) {}
}

