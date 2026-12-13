function eat(){
  if (state.mode !== 'playing') return;
  if (state.manna < 2){ say(t('Not enough manna in the basket. Gather more first.')); return; }
  state.manna -= 2;
  state.hunger = clamp(state.hunger + 38, 0, 100);
  state.health = clamp(state.health + 6, 0, 100);
  state.faith = clamp(state.faith + 1, 0, 100);
  say(t('You eat manna. Hunger eases, and the people take heart.'));
  playSfx('pickup', 0.3);
  updateHud(true);
}

function drink(){
  if (state.mode !== 'playing') return;
  if (state.waterskin <= 0){ say(t('The waterskin is empty. Draw water at a spring with E.')); return; }
  state.waterskin--;
  state.hydration = clamp(state.hydration + 40, 0, 100);
  state.health = clamp(state.health + 2, 0, 100);
  say(t('You drink from the waterskin. The dust loosens its grip.'));
  playSfx('water', 0.3);
  updateHud(true);
}

function interact(){
  if (state.mode !== 'playing') return;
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
  if (state.mode !== 'playing') return;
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
  if (!s) return;
  state.mode = 'station';
  state.focusStation = s;
  state.visited.add(state.stationIndex);
  if (!state.routeLog.includes(s.id)) state.routeLog.push(s.id);
  // Remember when each halt was reached, so the journey chart can retell it.
  state.stationVisits = state.stationVisits || {};
  if (!state.stationVisits[s.id]) state.stationVisits[s.id] = { d: state.day };
  $('stationKicker').textContent = s.scripture;
  $('stationTitle').textContent = s.title;
  $('stationText').textContent = s.text;
  $('stationTrial').textContent = s.trial;
  const bits = [];
  const b = s.blessing || {};
  if (b.health){ state.health = clamp(state.health + b.health, 0, 100); bits.push(`Wellbeing +${b.health}`); }
  if (b.hydration){ state.hydration = 100; bits.push('Water restored'); }
  if (b.campWater){ state.campWater = clamp(state.campWater + b.campWater, 0, 100); bits.push(`Camp water +${b.campWater}`); }
  if (b.warmth){ state.warmth = clamp(state.warmth + b.warmth, 0, 100); bits.push(`Warmth +${b.warmth}`); }
  if (b.faith){ state.faith = clamp(state.faith + b.faith, 0, 100); bits.push(`Faith +${b.faith}`); }
  if (b.manna){ state.manna += b.manna; bits.push(`Manna +${b.manna}`); }
  state.score += 100;
  $('stationBlessing').textContent = bits.length ? t('Blessing: {list}', { list: bits.join(' · ') }) : '';
  $('stationOverlay').classList.add('open');
  playSfx('coins', 0.3);
  revealAround(s.x, s.y, 6);
  updateHud(true);
}

function advanceStation(){
  state.focusStation = null;
  state.mode = 'playing';
  syncWorldExtent();
  // The pillar chooses the next halt: one of the three nearest places not
  // yet visited (Kadesh and the Plains of Moab close the journey).
  const nextIdx = pickNextStation(CAMP);
  if (nextIdx < 0){
    endGame(true, 'Every station of the wilderness lies behind you. The pillar stands still on the Plains of Moab, and the Promised Land lies open before the people.');
    return;
  }
  state.stationIndex = nextIdx;
  const next = currentStation();
  // Decamp: the pillar leads to new ground near the next station. The
  // tabernacle and the tents travel and are re-pitched free; sentry posts
  // and watchtowers go into the store and must be built out again.
  const site = findCampSiteNear(next);
  if (site){
    migrateCamp(site);
    say(t('Israel breaks camp and follows the pillar to {name}. The tabernacle and the tents are re-pitched; set out the watchtowers and sentry posts again.', { name: next.name }));
    playSfx('day', 0.3);
    revealAround(Math.floor(next.x), Math.floor(next.y), 7);
    markGridsSeen();
  } else {
    say(t('The pillar moves on to {name}. Follow the cloud.', { name: next.name }));
  }
  showQuest(next);
  saveGame();
  updateHud(true);
}

function closeStation(){
  $('stationOverlay').classList.remove('open');
  const s = state.focusStation || currentStation();
  state.mode = 'playing';
  if (s){
    if (s.id === 'rephidim' && !state.events.rock){ openEvent('rephidim'); return; }
    if (s.id === 'sinai' && !state.events.law){ openEvent('sinai'); return; }
    if (s.id === 'sinai' && !state.events.calf){ openEvent('goldenCalf'); return; }
    if (s.id === 'moab' && !state.events.jordan){ openEvent('moab'); return; }
  }
  onStationLeft(s);
  advanceStation();
}

/* As the camp moves through the wilderness it meets the named foes of the
   Exodus story. Each encounter is tied to the station it belongs to. */
function onStationLeft(s){
  if (!s) return;
  if (s.id === 'rephidim'){
    spawnFoeCamp('amalek', s);
    say(t('Word of the battle at Rephidim spreads: the Amalekites may strike the camp at any nightfall.'));
  } else if (s.id === 'kadesh'){
    spawnFoeCamp('sihon', s);
    say(t('Sihon king of the Amorites has refused Israel passage. His host waits at Jahaz.'));
  } else if (s.id === 'moab'){
    spawnFoeCamp('midian', s);
    say(t('The Midianites seduced Israel at Peor. The Lord commands: afflict the Midianites.'));
  }
  updateHud(true);
}

const STORY_EVENTS = {
  rephidim: {
    kicker:'Exodus 17:1-7',
    title:'Strike the Rock',
    text:'The people camp at Rephidim, and there is no water. They quarrel with Moses and test the Lord. God tells Moses to take the staff and strike the rock at Horeb.',
    list:['The camp is dry and afraid.','Strike the rock, and water will come out for the people and their livestock.'],
    choices:[{ label:'Strike the rock with the staff', action:'strikeRock', cls:'primary' }]
  },
  sinai: {
    kicker:'Exodus 19-20',
    title:'The Ten Commandments',
    text:'Mount Sinai trembles. Moses ascends into the thick cloud, and the Lord gives the covenant to Israel.',
    list:[
      'You shall have no other gods before me.',
      'Do not make or worship idols.',
      'Do not take the name of the Lord in vain.',
      'Remember the Sabbath and keep it holy.',
      'Honour your father and your mother.',
      'Do not murder.',
      'Do not commit adultery.',
      'Do not steal.',
      'Do not bear false witness.',
      'Do not covet what belongs to your neighbour.'
    ],
    choices:[{ label:'Receive the commandments', action:'receiveLaw', cls:'primary' }]
  },
  goldenCalf: {
    kicker:'Exodus 32',
    title:'The Golden Calf',
    text:'While Moses is on the mountain, the people grow afraid. They gather gold and silver and build a calf to worship. The camp stands on the edge of rebellion.',
    list:['The people need a leader. Confront the idolatry, intercede for them, or let the calf stand.'],
    choices:[
      { label:'Confront the idolaters (-8 wellbeing, faith restored)', action:'confrontCalf', cls:'danger' },
      { label:'Intercede for the people (-12 silver, great mercy)', action:'intercedeCalf', cls:'calm', cost:'silver' },
      { label:'Allow the calf (faith falls, rebellion grows)', action:'allowCalf', cls:'danger' }
    ]
  },

  moab: {
    kicker:'Deuteronomy 34 · Joshua 3',
    title:'Cross the Jordan',
    text:'Moses looks across the Jordan from the plains of Moab. The forty years are ended. Joshua will lead the people through the parted waters into the land promised to their fathers.',
    list:['The pillar stands still. The Promised Land lies beyond the river.'],
    choices:[{ label:'Cross the Jordan into Israel', action:'crossJordan', cls:'primary' }]
  }
};

function openEvent(id){
  const ev = STORY_EVENTS[id];
  if (!ev) return;
  state.mode = 'event';
  $('eventKicker').textContent = ev.kicker;
  $('eventTitle').textContent = ev.title;
  $('eventText').textContent = ev.text;
  // Long lists (ten commandments and the like) lay out as two tablets.
  const list = $('eventList');
  list.innerHTML = (ev.list || []).map(item => `<li>${item}</li>`).join('');
  list.classList.toggle('split', (ev.list || []).length >= 8);
  $('eventChoices').innerHTML = ev.choices.map(choice => {
    const disabled = choice.cost === 'silver' && state.silver < 12;
    return `<button class="${choice.cls || ''}" data-event-action="${choice.action}" ${disabled ? 'disabled' : ''}>${t(choice.label)}${disabled ? t(' — not enough silver') : ''}</button>`;
  }).join('');
  $('eventOverlay').classList.add('open');
  playSfx('coins', 0.2);
}

function closeEvent(){
  $('eventOverlay').classList.remove('open');
  if (state.mode === 'event') state.mode = 'playing';
}

function handleEventAction(action){
  if (action === 'strikeRock'){
    state.events.rock = true;
    state.campWater = 100;
    state.hydration = 100;
    state.faith = clamp(state.faith + 6, 0, 100);
    state.health = clamp(state.health + 8, 0, 100);
    say(t('Moses strikes the rock, and water pours out for the people.'));
    burst(state.player.x, state.player.y, '#7fc4e8', 14);
  } else if (action === 'receiveLaw'){
    state.events.law = true;
    state.faith = clamp(state.faith + 8, 0, 100);
    state.health = clamp(state.health + 5, 0, 100);
    state.score += 50;
    say(t('Moses receives the Ten Commandments on Sinai.'));
    closeEvent();
    saveGame();
    openEvent('goldenCalf');
    return;
  } else if (action === 'confrontCalf'){
    state.events.calf = true;
    state.calf = 0;
    state.faith = clamp(state.faith + 8, 0, 100);
    state.health = clamp(state.health - 8, 0, 100);
    state.score += 40;
    say(t('Moses confronts the Golden Calf and calls the people back.'));
  } else if (action === 'intercedeCalf'){
    if (state.silver < 12) return;
    state.events.calf = true;
    state.calf = 0;
    state.silver -= 12;
    state.faith = clamp(state.faith + 10, 0, 100);
    state.health = clamp(state.health + 4, 0, 100);
    state.score += 35;
    say(t('Moses intercedes, and the Lord spares the camp.'));
  } else if (action === 'allowCalf'){
    state.events.calf = true;
    state.calf = clamp(state.calf + 30, 0, 100);
    state.faith = clamp(state.faith - 15, 0, 100);
    say(t('The calf remains, and disobedience spreads through the camp.'));
    if (state.calf >= 100){
      closeEvent();
      endGame(false, 'The Golden Calf is completed, and divine favour is withdrawn from the camp.');
      return;
    }
  } else if (action === 'crossJordan'){
    state.events.jordan = true;
    closeEvent();
    endGame(true, 'The waters of the Jordan part. Moses and the people cross into the Promised Land, and the forty years of wandering are ended.');
    return;
  }
  saveGame();
  closeEvent();
  onStationLeft(state.focusStation || currentStation());
  advanceStation();
}


function openMarket(){
  state.mode = 'market';
  updateMarket();
  $('marketOverlay').classList.add('open');
}
function updateMarket(){
  $('marketInfo').textContent = t('Manna in basket: {m} · Silver: {s} · Faith: {f}%', { m: state.manna, s: state.silver, f: Math.round(state.faith) });
  $('mSell').disabled = state.manna < 5;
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
  STATIONS.forEach(st => { minX = Math.min(minX, st.ax); maxX = Math.max(maxX, st.ax); minY = Math.min(minY, st.ay); maxY = Math.max(maxY, st.ay); });
  const padX = 78*u, padY = 46*u;
  const scale = Math.min((mw - inset - padX*2) / Math.max(1, maxX - minX), (mh - padY*2) / Math.max(1, maxY - minY));
  const startX = inset + (mw-inset-(maxX-minX)*scale)/2;
  const startY = (mh-(maxY-minY)*scale)/2;
  const mx = ax => startX + (ax-minX)*scale;
  const my = ay => startY + (ay-minY)*scale;

  // Parchment ground: warm light in the middle, age darkening to the edges.
  const bg = mg.createLinearGradient(0,0,0,mh);
  bg.addColorStop(0,'#dcbf8d'); bg.addColorStop(.55,'#cfae77'); bg.addColorStop(1,'#b3905a');
  mg.fillStyle = bg; mg.fillRect(0,0,mw,mh);
  const glow = mg.createRadialGradient(mw*.42,mh*.4,10,mw*.42,mh*.4,mw*.72);
  glow.addColorStop(0,'rgba(255,236,190,.34)'); glow.addColorStop(.6,'rgba(255,236,190,0)');
  mg.fillStyle = glow; mg.fillRect(0,0,mw,mh);

  // Geography, if the location map is loaded: faint land colouring under the route.
  if (GEO_GRID.length){
    mg.globalAlpha = .5;
    const cellPx = GEO_CELL*scale;
    for (let cz=0;cz<GEO_CELLS;cz++) for (let cx=0;cx<GEO_CELLS;cx++){
      const code = GEO_GRID[cz][cx], L = GEO.legend[code] || GEO.legend.D;
      mg.fillStyle = L.color;
      mg.fillRect(mx(cx*GEO_CELL), my(cz*GEO_CELL), cellPx+.6, cellPx+.6);
    }
    mg.globalAlpha = 1;
    // wash the colours back into the parchment so they read as ink, not tiles
    mg.fillStyle = 'rgba(211,174,119,.22)'; mg.fillRect(0,0,mw,mh);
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

  if (inset){
    mg.fillStyle = '#c6a571';
    mg.fillRect(0,0,inset,mh);
    mg.strokeStyle = 'rgba(90,60,30,.4)'; mg.lineWidth = 1;
    mg.beginPath(); mg.moveTo(inset,0); mg.lineTo(inset,mh); mg.stroke();
  }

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
  mg.fillText('N', crx, cry-crr-4*u);

  // Journey line: a worn trail through every halt, then the open leg toward the pillar.
  const route = (state.routeLog||[]).map(id => STATIONS.findIndex(st => st.id === id)).filter(i => i >= 0);
  const dest = currentStation();
  const pts = route.map(i => [mx(STATIONS[i].ax), my(STATIONS[i].ay)]);
  const from = pts.length ? pts[pts.length-1] : [mx(campX), my(campY)];
  if (pts.length > 1){
    mg.strokeStyle = 'rgba(90,60,30,.20)'; mg.lineWidth = 6*u; mg.lineCap = 'round';
    mg.beginPath(); pts.forEach((pt,k) => k ? mg.lineTo(pt[0],pt[1]) : mg.moveTo(pt[0],pt[1])); mg.stroke();
  }
  mg.setLineDash([4.5*u,4.5*u]); mg.lineWidth = 1.6*u; mg.strokeStyle = 'rgba(58,36,16,.6)';
  mg.beginPath(); pts.forEach((pt,k) => k ? mg.lineTo(pt[0],pt[1]) : mg.moveTo(pt[0],pt[1])); mg.stroke();
  if (dest){
    mg.beginPath(); mg.moveTo(from[0],from[1]); mg.lineTo(mx(dest.ax),my(dest.ay)); mg.stroke();
    // the open leg glows: the pillar waits at its end
    mg.save(); mg.setLineDash([]); mg.strokeStyle = 'rgba(232,184,74,.55)'; mg.lineWidth = 2*u;
    mg.shadowColor = 'rgba(232,184,74,.8)'; mg.shadowBlur = 9*u;
    mg.beginPath(); mg.moveTo(from[0],from[1]); mg.lineTo(mx(dest.ax),my(dest.ay)); mg.stroke(); mg.restore();
  }
  mg.setLineDash([]);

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
  mg.fillText('Camp', mx(campX), my(campY)-8*u);

  // Stations: visited halts, the pillar's next stop, and the halts still ahead.
  STATIONS.forEach((st,i) => {
    const visited = state.visited.has(i);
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
    const left = x+(8+mg.measureText(st.name).width/u)*u+8*u > mw-10*u;
    mg.textAlign = left ? 'right' : 'left';
    const tx = left ? x-8*u : x+8*u;
    mg.strokeStyle = '#e9d2a3'; mg.lineWidth = 2.4*u; mg.lineJoin = 'round';
    mg.strokeText(st.name,tx,y+3*u);
    mg.fillText(st.name,tx,y+3*u);
  });

  // Moses: a lamp walking the map.
  mg.save(); mg.shadowColor = 'rgba(255,250,230,.9)'; mg.shadowBlur = 6*u;
  mg.fillStyle = '#f6e9d0'; mg.beginPath(); mg.arc(mx(px),my(py),3.8*u,0,6.28); mg.fill(); mg.restore();
  mg.strokeStyle = '#2a1a10'; mg.lineWidth = 1.4*u; mg.stroke();

  // Progress, bottom-left, set in an ink pill.
  const plabel = state.visited.size + ' of ' + STATIONS.length + ' stations reached';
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
  const dest = currentStation();
  box.innerHTML = STATIONS.map((st,i) => {
    const visited = state.visited.has(i);
    const next = dest && dest.id === st.id;
    const cls = visited ? 'is-visited' : next ? 'is-next' : 'is-ahead';
    const status = visited ? t('Blessing received') : next ? t('The pillar waits here') : t('Still ahead');
    const tag = interactive ? 'button' : 'div';
    const action = interactive ? ` type="button" data-route-station="${i}" aria-pressed="${selected === i}"` : '';
    return `<${tag} class="jm-row ${cls}"${action}><b>${st.name}</b><span class="jm-scripture">${st.scripture}</span>` +
      `<span class="jm-status">${status}</span></${tag}>`;
  }).join('');
}
function closeAbout(){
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

function endGame(win, reason){
  if (state.mode === 'end') return;
  state.mode = 'end';
  state.endShown = true;
  $('endKicker').textContent = win ? t('Deuteronomy 34:1-4') : t('The wilderness');
  $('endTitle').textContent = win ? t('The Promised Land in sight') : t('The journey ends');
  $('endReason').textContent = reason;
  const reached = state.visited.size;
  $('endStats').innerHTML = `
    <div><b>${yearOfMonth()}</b>${t('Year')}</div>
    <div><b>${monthOfYear()}/12</b>${t('Month')}</div>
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

