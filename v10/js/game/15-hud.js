/* ------------------------------- HUD --------------------------------- */

/* A pie wedge from the dial's top, clockwise — the wipe fill of the mini clock. */
function clockWipe(r, frac){
  if (frac <= .002) return '';
  if (frac >= .998) return `M12 12 m-${r},0 a${r},${r} 0 1,1 ${2*r},0 a${r},${r} 0 1,1 ${-2*r},0Z`;
  const a = frac*Math.PI*2, x = 12+r*Math.sin(a), y = 12-r*Math.cos(a);
  return `M12 12 L12 ${(12-r).toFixed(2)} A${r},${r} 0 ${frac>.5?1:0},1 ${x.toFixed(2)},${y.toFixed(2)}Z`;
}
/* The camp's current place: the halt of the Numbers 33 route nearest the
   camp's tents, else the nearest playable station. */
function campPlaceName(){
  const h = haltNearCamp(10);
  if (h) return h.name;
  const ax = CAMP.x + windowGX*GSIZE, ay = CAMP.y + windowGZ*GSIZE;
  let best = null, bd = 1e9;
  for (const st of STATIONS){
    if (!haltChronologyAllows(st)) continue;
    const d = Math.hypot(st.ax-ax, st.ay-ay) - .5;   // stations win ties
    if (d < bd){ bd = d; best = st.name; }
  }
  return bd <= 10 ? best : (!state.trial&&state.day<3?'The wilderness camp':'');
}
function renderDailyHud(){
  const dt2 = state.dayTracking || { manna:0, water:0, wood:0, stone:0 };
  const dailyFoodLabel=$('dhManna').previousElementSibling; if(dailyFoodLabel){dailyFoodLabel.dataset.i18n=mannaEnabled()?'Manna':'Provisions';dailyFoodLabel.textContent=foodLabel();}
  const readings=state.trial?null:dailyCrewReadings();
  // Current camp supplies are separate from gross daily collection. The
  // live balance falls when food/water are consumed, or materials spent.
  const stores={manna:state.manna,water:state.campWater,wood:state.wood,stone:state.stone};
  for(const [kind,id] of [['manna','Manna'],['water','Water'],['wood','Wood'],['stone','Stone']]){
    const value=$('dh'+id),stock=$('dh'+id+'Store'),status=$('dh'+id+'Crews'),r=readings?.[kind];
    if(value)value.textContent=r?r.gathered:(dt2[kind]||0);
    if(stock)stock.textContent=Math.max(0,Math.floor(Number(stores[kind])||0));
    if(status){
      status.hidden=!r;
      if(r){
        const count=r.count!==null&&r.count>0?t('{n} crews',{n:r.count})+' · ':'';
        status.textContent=count+t(r.status)+(r.next?' · '+t('{n} crews tomorrow',{n:r.planned}):'');
        status.classList.toggle('no-yield',r.count>0&&r.confirmed&&!r.gathered);
        status.classList.toggle('delivered',r.gathered>0);
      }
    }
  }
}
function updateHud(force){
  const now = performance.now();
  if (!force && now - state.lastHud < 110) return;
  state.lastHud = now;

  const {sabbath,sixth}=musterDayInfo();
  const quota = sixth ? dailyQuota()*2 : dailyQuota();
  const foodHudLabel = $('hudManna').closest('.hud-mana-count')?.querySelector('span[data-i18n]');
  if(foodHudLabel){foodHudLabel.dataset.i18n=mannaEnabled()?'MANNA:':'PROVISIONS:';foodHudLabel.textContent=t(foodHudLabel.dataset.i18n); }
  const remaining = Math.max(0, Math.ceil((24 - state.hour) / 24 * DAY_LENGTH / Math.max(1, state.speed)));
  $('hudManna').textContent = state.manna;
  $('hudQuota').textContent = sabbath ? t('Sabbath') : quota;
  $('hudYear').textContent = yearOfMonth();
  $('hudMonth').textContent = monthOfYear();
  $('hudDay').textContent = dayOfMonth();
  const planningPaused=campPlanningPaused();
  $('hudClock').textContent = planningPaused?t('Clock paused while planning defenses'):remaining + 's ' + t('to dusk');   // screen-reader only
  // Two half-day wipes on the dial: through the daylight hours a dark fill
  // grows toward nightfall; through the night a light fill grows toward dawn.
  // Each fill empties at the turn and completes twelve hours later.
  const fill = $('hudClockFill');
  if (fill){
    const toNight = state.hour >= 6 && state.hour < 18;
    const frac = ((toNight ? state.hour - 6 : state.hour < 6 ? state.hour + 6 : state.hour - 18) % 12) / 12;
    fill.setAttribute('fill', toNight ? '#6e5641' : '#e8c76a');
    fill.setAttribute('fill-opacity', toNight ? '.5' : '.7');
    fill.setAttribute('d', clockWipe(9.4, frac));
  }
  const placeEl = $('hudPlace');
  if (placeEl){ const place = campPlaceName(); placeEl.textContent = place ? '· ' + t(place) : ''; }
  // The hand keeps sweeping one full turn per day.
  const hand = $('hudClockHand');
  if (hand) hand.setAttribute('transform', `rotate(${(state.hour / 24 * 360).toFixed(1)} 12 12)`);
  const clockWrap = $('hudClockWrap');
  if (clockWrap){
    clockWrap.title = planningPaused?t('Clock paused while planning defenses'):t(sixth ? 'Time to dusk — double manna falls tonight' : 'Time to dusk — the day of gathering is ending');
    if (remaining <= 15) clockWrap.setAttribute('data-urgent','');
    else clockWrap.removeAttribute('data-urgent');
  }
  $('hudSilver').textContent = state.silver;
  const cw = $('hudCampWater');
  cw.textContent = Math.round(state.campWater);
  cw.style.color = state.campWater < 18 ? '#e0584a' : '';
  cw.style.fontWeight = state.campWater < 18 ? '700' : '';

  const s = currentStation();
  const stationKicker = $('hudStationKicker');
  if (stationKicker){
    const key = s ? 'The Pillar leads to' : 'Moses’ task for the camp';
    stationKicker.dataset.i18n = key; stationKicker.textContent = t(key);
  }
  if (s){
    $('stationName').textContent = t(s.name);
    const d = dist(state.player, s);
    const dx = s.x - state.player.x;
    const dy = s.y - state.player.y;
    const bearing = Math.atan2(dx, -dy) - settledYaw();
    const degrees = (bearing * 180 / Math.PI + 360) % 360;
    const dirs = ['N','NE','E','SE','S','SW','W','NW'];
    const cardinal = dirs[Math.round(degrees/45) % 8];
    const req = stationRequirements();
    // Show only what the player must act on: distance near, requirements in range.
    if (d < 4) $('stationMeta').textContent = foodSentence('Needs {m} manna · {w} water · {f}% faith','Needs {m} provisions · {w} water · {f}% faith', { m: req.manna, w: req.water, f: req.faith });
    else if (d < 10) $('stationMeta').textContent = foodSentence('{dist} {dir} · needs {m} manna / {w} water / {f}% faith','{dist} {dir} · needs {m} provisions / {w} water / {f}% faith', { dist: fmtDist(d), dir: t(cardinal), m: req.manna, w: req.water, f: req.faith });
    else $('stationMeta').textContent = `${fmtDist(d)} ${t(cardinal)}`;
    $('compassCardinal').textContent = t(cardinal);
    $('compassArrow').style.transform = `rotate(${degrees}deg)`;
  } else {
    const task = journeyCampTask();
    $('stationName').textContent = t(campaignRouteComplete() ? 'The Promised Land' : task.title);
    $('stationMeta').textContent = t(task.text);
    $('compassCardinal').textContent = '—';
    $('compassArrow').style.transform = 'rotate(0deg)';
  }

  /* Moses' survival bars are always visible on the parchment card; the
     classes only colour them amber when strained and red when critical. */
  const vitalAlerts = [
    { row:'vitalHealth',  bar:'bHealth',  val:'vHealthVal',  value:state.health,    low:55, critical:25 },
    { row:'vitalHunger',  bar:'bHunger',  val:'vHungerVal',  value:state.hunger,    low:40, critical:15 },
    { row:'vitalWater',   bar:'bWater',   val:'vWaterVal',   value:state.hydration, low:40, critical:15 },
    { row:'vitalWarmth',  bar:'bWarmth',  val:'vWarmthVal',  value:state.warmth,    low:45, critical:15 },
    { row:'vitalStamina', bar:'bStamina', val:'vStaminaVal', value:state.stamina,   low:25, critical:10 }
  ];
  for (const v of vitalAlerts){
    const row = $(v.row), bar = $(v.bar), val = $(v.val);
    if (row){
      row.classList.toggle('low', v.value < v.low && v.value > v.critical);
      row.classList.toggle('critical', v.value <= v.critical);
    }
    if (bar) bar.style.width = clamp(v.value,0,100) + '%';
    if (val) val.textContent = Math.round(v.value);
  }
  renderDailyHud();
  /* Faith belongs to the community, so it sits with the camp chips. */
  /* The five camp condition tracks from the weekly campaign core. */
  const rTracks = $('rTracks');
  if (rTracks){
    const tk = state.weekly && window.MannaWeekly ? MannaWeekly.serialize(state.weekly).tracks : null;
    if (tk){
      const lab = { health:'Hl', food:'Fd', water:'Wt', faith:'Fa', order:'Or' };
      rTracks.innerHTML = Object.entries(tk).map(([k, v]) =>
        `<span style="color:${v <= 20 ? '#ff6a52' : v < 40 ? '#ff9a5a' : v < 70 ? '#e8c15a' : '#a8c46e'}">${lab[k]}${Math.round(v)}</span>`
      ).join(' ');
    } else rTracks.textContent = '—';
  }

  const rFaith = $('rFaith');
  if (rFaith){
    rFaith.textContent = Math.round(state.faith) + '%';
    rFaith.style.color = state.faith < 40 ? '#ff8a6a' : '#a8c46e';
  }

  $('rSkin').textContent = state.waterskin;
  $('rQuota').textContent = sabbath ? t('Sabbath') : quota;
  const order = orderInfo();
  state.order = order.label;
  $('rSouls').textContent = censusPopulationText(totalPopulation());
  const populationLabel = $('rSouls')?.previousElementSibling;
  if(populationLabel){ populationLabel.dataset.i18n = censusPopulationLabel(); populationLabel.textContent = t(censusPopulationLabel()); }
  $('rOrder').textContent = order.label;
  $('rOrder').style.color = order.color;
  const rWood = $('rWood'); if (rWood) rWood.textContent = state.wood;
  const rStone = $('rStone'); if (rStone) rStone.textContent = state.stone;
  const rArmy = $('rArmy');
  if (rArmy){
    rArmy.textContent = armySize().toLocaleString();
    const foe = state.foeCamp ? FOES[state.foeCamp.id] : null;
    rArmy.style.color = foe ? '#ff9a86' : foeReady(foe || FOES.amalek) ? '#9dbb74' : '';
  }
  const rHoard = $('rHoard'); if (rHoard) rHoard.textContent = totalHoard();
  const rLivestock = $('rLivestock'); if (rLivestock) rLivestock.textContent = totalLivestock().toLocaleString();
  const coverChip = $('rCover');
  if (coverChip){
    const cs = coverageStatus();
    coverChip.textContent = cs.text;
    coverChip.style.color = cs.color;
  }
  const raidChip = $('rRaidCamp');
  if (raidChip) raidChip.hidden = !state.raiderCamp;

  updateBuildBar();
  updateStageMenu();
}

/* ------------------------------- map --------------------------------- */

/* The journey map is painted from the same location map the scene is built
   from (js/location-map.json): sea, shallows, shore, desert, dunes, scrub,
   hills, mountains, oasis and plains, at a true scale — one tile is 25 m.
   No satellite plate: the map can no longer promise land the scene lacks. */
let mapLegendKey = '';
function buildMapLegend(){
  const terrain = $('mapTerrainLegend');
  const geography = mapRegion === 'wilderness';
  const key = (geography ? `${mapRegion}:${!!GEO}` : mapRegion) + ':' + (typeof I18N !== 'undefined' ? I18N.locale : 'en');
  if (key === mapLegendKey) return;
  const entries = geography ? Object.entries(GEO?.legend || {}).map(([code,e]) => ({ ...e, color: CARTO_WASH[code] || e.color })) : [];
  terrain.innerHTML = entries.map(entry =>
    `<li title="${t(entry.note || '')}"><i style="background:${entry.color}"></i>${t(entry.name)}</li>`).join('');
  terrain.hidden = !entries.length;
  mapLegendKey = key;
}

/* The journey map is drawn as a raised relief chart. The location map's
   terrain codes become isometric cells at a regional scale — one cell is
   100 metres — with the sea lying low and hills and mountains standing
   proud of the plain. Every visited halt and pitched camp is pinned to the
   chart; tap one and the card beneath tells its story: the scripture, what
   happened there, the blessing received and when the camp reached it. */
const ISO_ELEV = { S:0, s:.55, B:1.9, D:2.6, K:3.1, C:2.4, G:2.8, O:2.2, H:5.6, M:8.6 };
const BLESSING_NAMES = { faith:'Faith', health:'Strength', stamina:'Vigour', hydration:'Water', warmth:'Warmth', manna:'Manna', campWater:'Camp water' };
let mapHotspots = [];                 // {x,y,r,kind,i,d} tap targets, rebuilt each draw
let mapSelection = null;              // wilderness station, camp or foe
let mapHotStop = null;                // hovered list item — echoed on the chart
let mapLoreOpen = null;               // lore article currently being read

/* The reader's gazetteer: js/lore/locations.json and foes.json. Loaded once
   in the background; every map item offers Read more from these docs. */
const LORE = { intro:'', locations:[], foes:[], byStation:{}, byFoe:{}, byId:{} };
(async function loadLore(){
  try {
    const [l, f] = await Promise.all([
      fetch('js/lore/locations.json').then(r => r.json()),
      fetch('js/lore/foes.json').then(r => r.json())
    ]);
    LORE.intro = l.intro || '';
    LORE.locations = l.locations || [];
    LORE.foes = f.foes || [];
    for (const loc of LORE.locations){
      LORE.byId['loc:'+loc.id] = loc;
      if (loc.game) LORE.byStation[loc.game] = loc;
    }
    for (const foe of LORE.foes){ LORE.byFoe[foe.id] = foe; LORE.byId['foe:'+foe.id] = foe; }
    if (document.getElementById('mapOverlay')?.classList.contains('open')){
      renderMapNavigation(); renderMapInfo();
    }
  } catch (e){ console.warn('lore documents failed to load', e); }
})();
function loreKeyFor(sel){
  if (!sel) return null;
  if (sel.kind === 'station'){ const st = STATIONS[sel.i]; return st && LORE.byStation[st.id] ? 'loc:'+st.id : null; }
  if (sel.kind === 'foe'){ const c = foeCamps[sel.i]; const foe = c && FOES[c.id]; if (!foe) return null;
    // Raider outposts are of Amalek — 'he came out against Israel in Rephidim'.
    const key = foe.practice ? 'amalek' : foe.id;
    return LORE.byFoe[key] ? 'foe:'+key : null; }
  if (sel.kind === 'camp'){
    const cs = sel.i >= 0 ? (state.campSites||[])[sel.i] : null;
    const near = cs && STATIONS.find(st => state.visited.has(STATIONS.indexOf(st)) && Math.hypot(st.x-cs.x, st.y-cs.y) < 14);
    return near && LORE.byStation[near.id] ? 'loc:'+near.id : 'halts';
  }
  return null;
}

const MAP_REGIONS = {
  egypt: {
    name:'Egypt', subtitle:'Leaving the Nile Delta', scripture:'Exodus 12:31–42',
    text:'After the Passover, the Israelites leave Rameses and set out for Succoth. The Nile and its fields mark the beginning of their journey.'
  },
  crossing: {
    name:'Red Sea Crossing', subtitle:'A path through the sea', scripture:'Exodus 14:21–31',
    text:'With Pharaoh’s chariots behind them, the Israelites cross on dry ground between the waters. They reach the far shore before the sea closes.'
  },
  wilderness: { name:'Wilderness', subtitle:'Following the pillar' }
};
/* Region dossiers are available from the start, just like the historical
   prologue stations. They do not unlock future playable stops. */
const REGION_LORE = {
  "overview": {
    "name": "From Egypt to the Wilderness",
    "scripture": "Exodus 13:17-22; Numbers 33:1-2",
    "summary": "Israel leaves Egypt under the leadership of Moses and Aaron. God leads the people with a pillar of cloud by day and fire by night.",
    "history": "Rather than taking the shorter road through the land of the Philistines, Israel travels toward the wilderness. Moses carries Joseph’s bones as promised and records the stages of the journey. In MANNA, the departure and sea crossing form the prologue; the wilderness stations are revealed as the camp progresses. The illustrated maps show one possible route, not a confirmed historical reconstruction."
  },
  "egypt": {
    "name": "Egypt",
    "scripture": "Exodus 1:8-14; Exodus 12:1-14; Exodus 12:31-42",
    "summary": "A new Pharaoh enslaves the Israelites, forcing them to build store cities and work in the fields. God gives Moses and Aaron instructions for the Passover before the people leave Egypt.",
    "history": "At the Passover, households mark their doorposts with the lamb’s blood and eat the meal ready to depart. Pharaoh then calls for Moses and Aaron and tells Israel to leave. The people travel from Rameses to Succoth, carrying their unleavened dough. The map illustrates the Nile Delta and the beginning of the Exodus; it does not claim an exact ancient route."
  },
  "crossing": {
    "name": "Red Sea Crossing",
    "scripture": "Exodus 14:5-31; Exodus 15:1-21",
    "summary": "Pharaoh pursues Israel after the departure. When the people are afraid, Moses assures them that God will deliver them. God opens a way through the sea, and Israel crosses on dry ground.",
    "history": "Moses stretches out his hand over the sea, and a strong east wind drives the water back. The Egyptians follow, but the waters return after Israel crosses. Moses and the Israelites sing in thanksgiving, and Miriam leads the women with tambourines and dancing. The precise location of the crossing is debated; the map is an artistic illustration of the biblical account."
  }
};
let mapRegion = 'route';
let localMapView={zoom:1,x:null,y:null},lastLocalViewport=null;
const LOCAL_MAP_MAX_ZOOM=6;
let mapPurpose = 'journey';
let mapPassageInquiry = null;
let mapFoeInquiry = null;
const MAP_PASSAGES = [
  {name:'Edom', station:'kadesh', dx:-14, dy:-6, scripture:'Numbers 20:14–21 · Deuteronomy 2:4–6',
    text:'Edom refuses Israel passage through its land.', counsel:'Do not fight Edom. Turn aside and take another route.'},
  {name:'Moab', station:'moab', dx:12, dy:10, scripture:'Deuteronomy 2:9',
    text:'Israel approaches the land of Moab.', counsel:'Do not provoke Moab to battle. Continue the journey in peace.'}
];

function mapPassagePoint(passage){
  const i = STATIONS.findIndex(station => station.id === passage.station);
  const event = passage.station === 'kadesh' ? 'edom-refusal' : 'balaam-donkey';
  if (i < 0 || !mapStationReached(i) || (!state.trial && !journeyEventReady(event))) return null;
  return {ax:STATIONS[i].ax + passage.dx, ay:STATIONS[i].ay + passage.dy};
}

/* Cartographic Bronze-Age terrain tokens, after examples/map_04.html:
   flat parchment washes with ink glyphs, not raised relief. */
const ATLAS_COLORS = {
  desert:'#e6d3af', dunes:'#dfc9a2', rock:'#c4af8e', shore:'#eee2c9',
  water:'#c3d4cf', shallows:'#b4c9c6', fields:'#c5cfa0', reeds:'#a9b489',
  buildings:'#b98553', path:'#8c5d32'
};
/* Wilderness chart washes, keyed by the location-map biome codes. */
const CARTO_WASH = {
  S:'#c3d4cf', s:'#b4c9c6', B:'#eee2c9', D:'#e6d3af', K:'#dfc9a2',
  C:'#d4caa3', G:'#c7d1a1', H:'#d8c3a3', M:'#c4af8e', O:'#cbd4a6'
};
const ATLAS_LEGENDS = {
  egypt:[['water','Nile'],['shallows','Canals'],['fields','Fields'],['reeds','Reeds and palms'],['buildings','Settlement'],['desert','Desert'],['dunes','Dunes'],['path','Departure route']],
  crossing:[['water','Sea'],['shallows','Parted waters'],['shore','Dry crossing'],['desert','Desert'],['rock','Rocky ridges'],['path','Crossing route']],
  overview:[['fields','Egyptian fields'],['water','Water'],['shore','Dry crossing'],['desert','Desert'],['rock','High ground'],['path','Journey route']]
};



/* A single borderless geographic-style atlas. The coastline and route are
   schematic interpretations of the map_04 chart, not a surveyed Exodus route.
   Illustrations are painted as inked symbols over continuous land/sea washes. */
/* Editable SVG base artwork. Keep translation, route progress, combat
   markers, compass and hit tests on the canvas above it. If an asset is
   unavailable, the original cartographic generator remains a fallback. */
const MAP_ART_FILES={overview:'journey-overview.svg',egypt:'egypt.svg',crossing:'red-sea-crossing.svg',wilderness:'wilderness.svg'};
const MAP_ART_IMAGES=new Map();
function mapArtwork(region){
  if(typeof Image==='undefined'||!MAP_ART_FILES[region])return null;
  if(!MAP_ART_IMAGES.has(region)){
    const img=new Image();
    MAP_ART_IMAGES.set(region,img);
    img.onload=()=>{
      if(typeof state==='undefined')return;
      if(state.mode==='map')drawMap();
      else if(state.mode==='about')renderJourneyMap();
    };
    img.src='assets/maps/'+MAP_ART_FILES[region];
  }
  const img=MAP_ART_IMAGES.get(region);
  return img.complete&&img.naturalWidth>0?img:null;
}
function drawTerrainArtwork(ctx,view,w,h){
  const img=mapArtwork('wilderness');if(!img)return false;
  const world=GEO_CELLS*GEO_CELL;
  ctx.drawImage(img,view.x0/world*img.naturalWidth,view.y0/world*img.naturalHeight,
    (view.x1-view.x0)/world*img.naturalWidth,(view.y1-view.y0)/world*img.naturalHeight,0,0,w,h);
  return true;
}
function terrainArtworkChanged(cx,cz){
  const base=window.MANNA_LOCATION_MAP?.grid;
  return !base||base[cz]?.[cx]!==GEO_GRID[cz]?.[cx];
}
function drawAtlas(ctx,w,h,baseOnly=false){
  const artwork=!baseOnly&&mapArtwork(mapRegion),paintBase=!artwork;
  const px = x => w*x/100, py = y => h*y/100;
  const unit = Math.max(.74, Math.min(1.6, Math.min(w/650,h/460)));
  function outline(points, fill, stroke='#90795d', width=1){
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(px(x),py(y)) : ctx.moveTo(px(x),py(y)));
    if (fill){ ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); }
    if (stroke){ ctx.strokeStyle=stroke; ctx.lineWidth=width*unit; ctx.lineJoin='round'; ctx.lineCap='round'; ctx.stroke(); }
  }
  function wash(x,y,rx,ry,color){
    ctx.save(); ctx.translate(px(x),py(y)); ctx.scale(px(rx),py(ry));
    const g=ctx.createRadialGradient(0,0,.12,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function label(x,y,text,size=12,color='#765c44',italic=false){
    if(baseOnly)return;
    ctx.font=`${italic?'italic ':''}600 ${size*unit}px Georgia, "Manna Hebrew", "Manna Arabic", serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.fillText(t(text),px(x),py(y));
  }
  function glyph(x,y,size,kind,seed=0){
    const z=size*unit; ctx.save();ctx.translate(px(x),py(y));ctx.scale(z,z);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=.075;
    const ink='#765943';
    function shape(points,fill,stroke=ink){
      ctx.beginPath();points.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
    }
    if(kind==='mountain'){
      // Three irregular ink peaks: pale side, terracotta shadow and hachures.
      const peaks=[[-.65,.12,.38,.63],[.10,.05,.60,1.02],[.72,.17,.43,.7]];
      peaks.forEach(([u,v,r,raise],i)=>{
        const shift=(isoHash(seed+i,18)-.5)*.14;
        shape([[u-r,v+.30],[u+shift,v-raise],[u+r,v+.30]],'#dbc3a1');
        shape([[u+shift,v-raise],[u+r,v+.30],[u+.05,v+.30]],'rgba(128,91,62,.28)',null);
        shape([[u-r,v+.30],[u+shift,v-raise],[u+r,v+.30]],null);
        shape([[u+shift,v-raise],[u-.03,v-.27],[u+.15,v+.12]],null);
        ctx.strokeStyle='rgba(110,78,56,.64)';ctx.lineWidth=.045;
        for(let j=0;j<4;j++){const a=u+.08+j*.08;shape([[a,v-.16+j*.06],[a+.12,v+.23]],null,ctx.strokeStyle)}
      });
    } else if(kind==='hill'){
      ctx.fillStyle='rgba(174,142,100,.13)';ctx.strokeStyle=ink;
      ctx.beginPath();ctx.moveTo(-1,.28);ctx.quadraticCurveTo(-.65,-.44,-.25,-.2);ctx.quadraticCurveTo(.18,-.86,.65,-.13);ctx.quadraticCurveTo(.9,-.08,1,.28);ctx.fill();ctx.stroke();
      ctx.strokeStyle='rgba(118,91,58,.58)';ctx.lineWidth=.05;
      for(let i=0;i<7;i++){const u=-.66+i*.2;shape([[u,.1],[u+.07,.32]],null,ctx.strokeStyle)}
    } else if(kind==='city'){
      ctx.fillStyle='rgba(171,123,72,.24)';ctx.strokeStyle=ink;
      // Layered buildings with flat roof, crenellations and arched doorways.
      ctx.fillRect(-.84,-.45,.66,.79);ctx.strokeRect(-.84,-.45,.66,.79);
      ctx.fillRect(.11,-.62,.70,.96);ctx.strokeRect(.11,-.62,.70,.96);
      shape([[-.94,.35],[-.94,-.12],[-.70,-.12],[-.70,-.31],[-.47,-.31],[-.47,-.12],[-.18,-.12],[-.18,-.31],[.09,-.31],[.09,-.12],[.39,-.12],[.39,-.31],[.67,-.31],[.67,-.12],[.94,-.12],[.94,.35]],'#d5b181');
      ctx.beginPath();ctx.moveTo(-.16,.33);ctx.lineTo(-.16,.10);ctx.quadraticCurveTo(0,-.10,.16,.10);ctx.lineTo(.16,.33);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-1.08,.38);ctx.lineTo(1.08,.38);ctx.stroke();
    } else if(kind==='palm'){
      ctx.strokeStyle='#637957';ctx.lineWidth=.09;
      ctx.beginPath();ctx.moveTo(.05,.45);ctx.quadraticCurveTo(-.04,-.2,.16,-.56);ctx.stroke();
      for(const a of [-2.6,-1.9,-1.2,-.5,.1]){ctx.beginPath();ctx.moveTo(.16,-.56);ctx.quadraticCurveTo(.16+Math.cos(a)*.48,-.72,.16+Math.cos(a)*.76,-.50+Math.sin(a)*.40);ctx.stroke()}
      ctx.strokeStyle='rgba(136,107,72,.6)';ctx.lineWidth=.06;
      ctx.beginPath();ctx.ellipse(.02,.46,.45,.12,0,0,6.28);ctx.stroke();
    } else if(kind==='wave'){
      ctx.strokeStyle='#8daaa6';ctx.lineWidth=.07;
      for(let j=0;j<2;j++){ctx.beginPath();ctx.moveTo(-.65+j*.2,-.12+j*.28);ctx.quadraticCurveTo(-.25,-.34+j*.28,.05,-.12+j*.28);ctx.quadraticCurveTo(.35,-.02+j*.28,.6,-.12+j*.28);ctx.stroke()}
    } else if(kind==='dune'){
      ctx.strokeStyle='#b38c60';ctx.lineWidth=.075;
      for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(-.8+j*.18,-.30+j*.25);ctx.quadraticCurveTo(-.4,-.70+j*.25,.05,-.30+j*.25);ctx.quadraticCurveTo(.4,-.07+j*.25,.75,-.30+j*.25);ctx.stroke()}
    } else if(kind==='oasis'){
      ctx.fillStyle='rgba(58,122,98,.25)';ctx.strokeStyle='#638875';
      ctx.beginPath();ctx.ellipse(.25,.22,.65,.28,0,0,6.28);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#546e4c';ctx.beginPath();ctx.moveTo(-.25,.3);ctx.lineTo(-.3,-.48);ctx.stroke();
      for(let k=0;k<5;k++){ctx.beginPath();ctx.moveTo(-.3,-.48);ctx.quadraticCurveTo(-.3+Math.cos(k*1.25)*.4,-.8,-.3+Math.cos(k*1.25)*.65,-.42+Math.sin(k*1.25)*.3);ctx.stroke()}
    }
    ctx.restore();
  }
  const groups=(points,kind)=>points.forEach(([x,y,z],i)=>glyph(x,y,z,kind,i+1));
  const route=(points)=>{
    if(baseOnly)return;
    ctx.save();ctx.strokeStyle='rgba(246,232,202,.9)';ctx.lineWidth=5*unit;outline(points,null,ctx.strokeStyle,5);
    ctx.setLineDash([5*unit,4*unit]);outline(points,null,'#a55132',2.4);ctx.restore();
  };
  function dot(x,y,name,region){
    if(baseOnly)return;
    const r=(region?12:4.5)*unit;
    if(region&&mapHotStop?.region===region){ctx.beginPath();ctx.arc(px(x),py(y),r+8*unit,0,6.28);ctx.fillStyle='rgba(232,184,74,.65)';ctx.fill();}
    ctx.beginPath();ctx.arc(px(x),py(y),r+3*unit,0,6.28);ctx.fillStyle='rgba(241,225,183,.68)';ctx.fill();
    ctx.beginPath();ctx.arc(px(x),py(y),r,0,6.28);ctx.fillStyle=region?'#b45230':'#9a6738';ctx.fill();ctx.lineWidth=1.8*unit;ctx.strokeStyle='#fae8c9';ctx.stroke();
    if(region){ctx.beginPath();ctx.arc(px(x),py(y),r-4*unit,0,6.28);ctx.strokeStyle='rgba(255,235,190,.85)';ctx.lineWidth=1*unit;ctx.stroke();}
    if(name){
      ctx.font=`700 ${(region?14:11)*unit}px Georgia, "Manna Hebrew", "Manna Arabic", serif`;ctx.textAlign='center';ctx.textBaseline='bottom';
      const yy=py(y)-r-5*unit;
      ctx.strokeStyle='#f2e3c6';ctx.lineWidth=4*unit;ctx.strokeText(t(name),px(x),yy);
      ctx.fillStyle='#442c1b';ctx.fillText(t(name),px(x),yy);
    }
    if(region) mapHotspots.push({x:px(x),y:py(y),r:Math.max(20*unit,r+9*unit),region});
  }

  ctx.save();
  if(artwork)ctx.drawImage(artwork,0,0,w,h);
  else{ctx.fillStyle='#e9d8b8';ctx.fillRect(0,0,w,h);}
  if(mapRegion==='overview'){
    if(paintBase){
    // East Mediterranean, Egyptian delta, the Sinai triangle and both gulfs.
    // Coastline is deliberately generalised to avoid implying a known route.
    outline([[0,0],[100,0],[100,18],[90,19],[84,27],[79,41],[70,48],[63,52],[52,63],[47,78],[40,96],[32,100],[0,100]],'#e9d8b7',null);
    outline([[0,0],[100,0],[100,8],[91,12],[85,20],[79,26],[75,24],[69,29],[61,33],[53,34],[48,31],[43,35],[38,30],[32,24],[23,21],[17,19],[0,20]],'#c0d1cc');
    outline([[40,37],[42,39],[44,44],[45,54],[49,63],[54,76],[62,86],[66,89],[68,79],[70,69],[71,59],[73,49],[74,43],[77,48],[76,57],[75,69],[73,79],[71,90],[76,100],[46,100],[43,91],[47,84],[42,74],[39,65],[39,54],[40,46]],'#bed0cd');
    outline([[84,31],[86,38],[86,48],[84,54],[82,47],[82,38]],'#c0d1cc');
    outline([[20,100],[24,82],[23,68],[27,55],[27,45],[32,34],[34,25],[30,20]],null,'#6b9996',2);
    outline([[27,46],[20,36],[17,24],[15,19]],null,'#81a7a0',1.6);
    outline([[27,45],[33,38],[38,30]],null,'#81a7a0',1.6);
    wash(27,35,18,15,'rgba(114,153,94,.45)');
    wash(55,47,20,18,'rgba(183,132,80,.26)');
    wash(85,73,15,26,'rgba(159,127,87,.28)');
    wash(83,18,11,13,'rgba(118,151,89,.3)');
    groups([[27,29,12],[31,35,9],[22,34,9],[32,42,11]],'palm');
    groups([[31,41,13],[37,38,11],[88,24,13],[90,46,11]],'city');
    groups([[52,50,11],[58,59,15],[59,70,18],[62,79,11],[78,59,12],[85,61,13],[84,74,15],[90,87,11],[79,32,11]],'mountain');
    groups([[45,38,12],[56,36,13],[63,42,12],[79,25,10],[92,35,11],[91,69,11],[68,46,12]],'hill');
    groups([[39,51,8],[51,41,10],[61,57,9],[77,77,10],[93,55,11],[94,88,8]],'dune');
    groups([[53,54,9],[66,43,8],[77,45,9]],'oasis');
    groups([[32,10,11],[47,16,12],[63,17,12],[72,9,11],[47,83,8],[55,90,9],[69,72,6],[70,93,8]],'wave');
    }
    label(56,13,'Mediterranean Sea',13,'#638582',true);
    label(30,56,'Nile Delta',11);
    label(49,71,'Gulf of Suez',10,'#64847e',true);
    label(75,63,'Gulf of Aqaba',10,'#64847e',true);
    label(57,34,'Sinai Peninsula',12,'#725c45',true);
    label(90,15,'Canaan',12);
    label(92,68,'Midian',12); label(93,43,'Moab',11);
    // These three circles navigate broad regions. The route hypotheses come
    // from the authored map_04 reference, not from the synthetic world grid.
    const mode=typeof mapRouteMode==='undefined'?'midian':mapRouteMode;
    const geo=window.MannaJourneyGeography;
    const coordinate=(id,fallback)=>{
      const ll=geo?.coordinate(id,mode) || fallback;
      return [26+(ll[1]-30.8)*11.5,(33.4-ll[0])*17.7];
    };
    const egypt=coordinate('rameses',[30.79,31.82]);
    const crossing=coordinate('pihahirot',mode==='midian'?[29.03,34.67]:[30.22,32.48]);
    const wilderness=coordinate('sinai',mode==='midian'?[28.654,35.385]:[28.539,33.975]);
    const via=mode==='midian'?[[50,57],[59,65]]:[[42,49]];
    route([egypt,...via,crossing,wilderness]);
    dot(...egypt,MAP_REGIONS.egypt.name,'egypt');
    dot(...crossing,MAP_REGIONS.crossing.name,'crossing');
    dot(...wilderness,MAP_REGIONS.wilderness.name,'wilderness');
  } else if(mapRegion==='egypt'){
    if(paintBase){
    // A larger continuous Nile delta chart with canals, fields and cities.
    outline([[0,0],[100,0],[100,15],[87,22],[72,18],[60,26],[49,19],[34,24],[14,17],[0,23]],'#c0d1cc');
    wash(42,27,31,23,'rgba(119,154,93,.48)');wash(51,57,23,20,'rgba(124,161,93,.32)');
    outline([[24,100],[26,83],[31,71],[33,57],[40,43],[49,26],[52,18]],null,'rgba(167,202,192,.72)',9);
    outline([[24,100],[26,83],[31,71],[33,57],[40,43],[49,26],[52,18]],null,'#719e98',3);
    outline([[34,47],[24,37],[18,26],[16,20]],null,'#78a39b',2.4);
    outline([[41,42],[56,37],[65,25],[68,19]],null,'#78a39b',2.4);
    outline([[48,28],[36,25],[29,19]],null,'#78a39b',1.9);
    // Small fields sketched in organic patches around the river.
    for(let i=0;i<35;i++){
      const x=15+isoHash(i,31)*52,y=27+isoHash(i,51)*59;
      if(Math.abs(x-(24+(100-y)*.42))>23) continue;
      const a=2.2+isoHash(i,77)*2,b=1.2+isoHash(i,91);
      ctx.fillStyle=i%3===0?'rgba(155,177,99,.33)':'rgba(125,151,93,.17)';
      ctx.fillRect(px(x-a),py(y-b),px(a*2),py(b*2));
      ctx.strokeStyle='rgba(113,137,81,.48)';ctx.lineWidth=.7*unit;
      for(let j=1;j<4;j++){ctx.beginPath();ctx.moveTo(px(x-a),py(y-b+j*b*.5));ctx.lineTo(px(x+a),py(y-b+j*b*.5));ctx.stroke()}
    }
    groups([[43,35,20],[52,48,16],[70,62,17],[44,72,15],[20,38,14]],'city');
    groups([[36,35,12],[39,49,12],[45,55,12],[22,64,12],[55,29,12],[61,39,12],[56,59,11],[40,79,12],[31,90,11]],'palm');
    groups([[83,33,14],[89,49,16],[79,76,14],[93,82,17],[64,91,12]],'dune');
    groups([[91,29,13],[88,59,12],[76,88,12]],'hill');
    groups([[35,10,12],[56,11,12],[74,7,12],[89,12,12]],'wave');
    }
    label(67,9,'Mediterranean Sea',13,'#638582',true);label(34,30,'Nile Delta',13);
    route([[43,36],[49,45],[57,50],[64,57],[72,63],[82,59],[95,52]]);
    dot(43,36,'Rameses');dot(72,63,'Succoth');
  } else {
    if(paintBase){
    // A broad coastal chart. Opposite shores, rippled water and an illustrated
    // dry route through it; no exact location is implied by the geometry.
    ctx.fillStyle='#c0d1cc';ctx.fillRect(0,0,w,h);
    outline([[0,0],[38,0],[42,9],[39,18],[43,29],[41,38],[46,45],[43,56],[38,67],[40,76],[35,87],[39,100],[0,100]],'#e9d8b7');
    outline([[75,0],[100,0],[100,100],[70,100],[74,89],[72,79],[76,68],[71,58],[74,48],[69,38],[74,29],[72,19],[76,10]],'#e9d8b7');
    wash(21,40,25,36,'rgba(182,139,90,.28)');wash(91,67,19,32,'rgba(162,129,88,.35)');
    groups([[34,13,16],[31,31,20],[31,76,22],[29,89,14],[86,15,19],[89,37,15],[86,70,19],[91,83,17]],'mountain');
    groups([[22,21,12],[35,50,13],[25,61,12],[82,53,13],[94,57,12]],'hill');
    groups([[28,42,11],[20,69,11],[30,96,9],[86,28,11],[81,91,10]],'dune');
    groups([[26,53,11],[84,45,10]],'palm');
    groups([[26,46,15],[88,45,12]],'city');
    // The path is dry and its banks are line-art; surrounding waters remain teal.
    outline([[39,47],[48,46],[57,44],[63,45],[72,47],[74,55],[65,53],[56,52],[48,54],[42,55]],'#e7cba2','#a68563',1.1);
    for(let j=0;j<5;j++)for(let i=0;i<3;i++){
      const x=48+i*9+(j%2)*1.5,y=9+j*6;glyph(x,y,10,'wave',j*3+i);
      glyph(x,y+61,10,'wave',31+j*3+i);
    }
    }
    label(55,15,'Red Sea Crossing',13,'#577b79',true);
    route([[28,52],[40,51],[48,50],[57,48],[65,50],[73,51],[89,51]]);
    dot(28,52,'Egyptian shore');dot(57,48,'Dry crossing');dot(89,51,'Far shore');
  }
  if(baseOnly){ctx.restore();return;}
  // Fine parchment flecks, ink frame and compass keep the chart tactile.
  ctx.fillStyle='rgba(107,77,45,.065)';
  for(let i=0;i<900;i++)ctx.fillRect((isoHash(i,133)*w)|0,(isoHash(i,171)*h)|0,1*unit,1*unit);
  ctx.strokeStyle='rgba(119,84,49,.56)';ctx.lineWidth=1.3*unit;
  ctx.strokeRect(5*unit,5*unit,w-10*unit,h-10*unit);
  ctx.strokeStyle='rgba(119,84,49,.25)';ctx.lineWidth=.8*unit;
  ctx.strokeRect(9*unit,9*unit,w-18*unit,h-18*unit);
  ctx.save();ctx.translate(w-34*unit,36*unit);ctx.scale(unit,unit);
  ctx.strokeStyle='#896b4e';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(0,0,17,0,6.28);ctx.stroke();ctx.setLineDash([2,2]);ctx.beginPath();ctx.arc(0,0,12,0,6.28);ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<4;i++){ctx.save();ctx.rotate(i*Math.PI/2);ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(-3,2);ctx.lineTo(3,2);ctx.closePath();ctx.fillStyle=i===0?'#a44c2c':'#9a7c5a';ctx.fill();ctx.restore()}
  ctx.font='700 9px Georgia, "Manna Hebrew", "Manna Arabic", serif';ctx.textAlign='center';ctx.fillStyle='#765a42';ctx.fillText(t('N'),0,-20);ctx.restore();
  ctx.font=`italic 600 ${11*unit}px Georgia, "Manna Hebrew", "Manna Arabic", serif`;ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillStyle='#73563d';
  ctx.fillText(t(mapRegion==='overview'?'Route overview · schematic':'Illustrated region · schematic'),w-15*unit,h-14*unit);
  ctx.restore();
}

function mapFoeShortName(foe){
  return foe?.practice && foe.siteName ? t(foe.siteName==='Supply Camp'?'Raider supply camp':'Raider outpost') : foeTargetName(foe);
}
function resetMapDisclosures(){
  for(const id of ['mapLegendDisclosure','mapStopsLabel','mapRouteStations']) $(id).open=false;
}
function renderMapNavigation(){
  const attackMap=mapPurpose==='attack';
  $('mapOverlay').dataset.purpose=attackMap?'attack':'journey';
  const nav=$('mapRegions').closest('.map-navigation');
  nav.hidden=attackMap;
  const title=$('mapTitle'),kicker=$('mapKicker');
  title.dataset.i18n=attackMap?'War council':'Stations of the Journey';
  kicker.dataset.i18n=attackMap?'The wilderness':'The Exodus';
  title.textContent=t(title.dataset.i18n);kicker.textContent=t(kicker.dataset.i18n);
  $('mapRegions').querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.region === mapRegion));
  });
  $('mapRegionCaption').textContent=$('mapRegions').querySelector('[aria-pressed="true"] span')?.textContent||'';
  const local = mapRegion === 'wilderness';
  const route = !local;
  $('mapRouteLegend').hidden = !route;
  $('mapRouteStations').hidden = !route;
  $('mapWrap').dataset.region=mapRegion;
  $('mapZoomTools').hidden = false;
  updateMapZoomTools();
  if (route){
    renderJourneyStations($('mapStationList'),true,mapSelection?.i);
    $('mapRouteCount').textContent=journeyAtlasRows().length;
  }
  const showLegend=!local||attackMap;
  $('mapLegendDisclosure').hidden=!showLegend;
  if(!showLegend)$('mapLegendDisclosure').open=false;
  $('mapLegend').hidden=!showLegend;
  $('mapLegendMarkers').hidden = !local;
  $('mapLegendWarMarkers').hidden = !local || mapPurpose !== 'attack';
  $('mapLegendMarkers').querySelectorAll('li').forEach(li => { if (li.querySelector('[data-i18n="Foe camp"]')) li.hidden = mapPurpose !== 'attack'; else if (li.querySelector('[data-i18n="Pillar"], [data-i18n="Pillar leads"]')) li.hidden = true; });
  $('mapCanvas').setAttribute('aria-label',local?t('Wilderness relief map'):t('Journey route so far'));
  if(local)$('mapCanvas').setAttribute('aria-describedby','mapScaleInfo');
  else $('mapCanvas').removeAttribute('aria-describedby');
  const list = $('mapStopList');
  if (!local){ $('mapStopsLabel').hidden = true; return; }
  $('mapStopsLabel').hidden = false;
  const attack = mapPurpose === 'attack';
  $('mapStopsTitle').dataset.i18n=attack ? 'Choose a location' : 'Places you have reached';
  $('mapStopsTitle').textContent=t($('mapStopsTitle').dataset.i18n);
  const items = [];
  if (!attack){
    items.push({key:'camp:-1', name:'The camp of Israel', tag:'camp'});
    STATIONS.forEach((station,i) => {
      if (mapStationReached(i)){
        items.push({key:`station:${i}`, name:station.name, tag: 'reached'});
      }
    });
    (state.campSites || []).forEach((camp,i) => {
      items.push({key:`camp:${i}`, name:`Earlier camp`, tag:isoVisitText(camp.d)});
    });
  }
  if (attack) foeCamps.forEach((camp,i) => {
    const foe = FOES[camp.id];
    if (foe && namedFoeAvailable(camp.id)) items.push({key:`foe:${i}`, name:mapFoeShortName(foe), fullName:foeTargetName(foe), tag:foe.practice ? t(foe.stationName) : (FOE_CITY_NAME[foe.id] ? t('Foe city') : t('Foe camp'))});
  });
  if (attack) MAP_PASSAGES.forEach((passage,i) => {
    if (mapPassagePoint(passage)) items.push({key:`passage:${i}`, name:passage.name, tag:'passage'});
  });
  const selKey = mapSelection ? `${mapSelection.kind}:${mapSelection.i}` : '';
  $('mapStopCount').textContent=items.length;
  list.innerHTML = items.map(it =>
    `<button type="button" class="map-stop${it.key === selKey ? ' sel' : ''}" data-stop="${it.key}" aria-pressed="${it.key === selKey}" title="${escapeHtml(it.fullName||t(it.name))}">` +
      `<b>${escapeHtml(t(it.name))}</b><small>${escapeHtml(t(it.tag))}</small></button>`
  ).join('') || `<p class="mi-hint">${t('Nothing marked here yet.')}</p>`;
  // The list is part of the map body, not a separate scroll container.
}

function selectMapRegion(region, sound=true, selection=null){
  if(mapPurpose==='attack'&&region!=='wilderness')return;
  const changed=mapRegion!==region;
  if(changed){resetMapDisclosures();}
  mapRegion=region;
  if(region==='wilderness'){
    if(changed||!selection)localMapView={zoom:1,x:null,y:null};
    else if(selection){localMapView.x=null;localMapView.y=null;}
  }else if(changed||!selection){
    const c=$('mapCanvas');mapCanvasSize(c);
    const geo=window.MannaJourneyGeography,rows=geo.itinerary(mapRouteMode);
    if(region==='route')journeyAtlasView={zoom:1,x:.5,y:.5};
    else if(region==='overview'){
      const reached=journeyAtlasRows(),first=reached[0]||rows[0],last=reached.at(-1)||first;
      journeyAtlasView=journeyCameraAt((first.lat+last.lat)/2,(first.lon+last.lon)/2,1.5,c.width,c.height);
    }else if(region==='egypt'){
      const egypt=rows.slice(0,3),lat=egypt.reduce((n,r)=>n+r.lat,0)/egypt.length,lon=egypt.reduce((n,r)=>n+r.lon,0)/egypt.length;
      journeyAtlasView=journeyCameraAt(lat,lon,3.6,c.width,c.height);
    }else if(region==='crossing'){
      journeyAtlasView=journeyCameraAt(rows[3].lat,rows[3].lon,4,c.width,c.height);
    }
  }
  mapSelection = selection;
  mapHotStop=null;hideMapTooltip();
  mapLoreOpen = null;
  renderMapNavigation();
  renderMapInfo();
  drawMap();
  if (sound) playSfx('click', .12);
}

$('mapRegions').addEventListener('click', event => {
  const region = event.target.closest('button[data-region]')?.dataset.region;
  if (region) selectMapRegion(region);
});
$('mapStationList').addEventListener('click', event => {
  const button = event.target.closest('button[data-route-station]');
  if (!button) return;
  const i = Number(button.dataset.routeStation);
  selectMapRegion(mapRegion==='wilderness'?'route':mapRegion, true, {kind:'atlas',i});
  if(journeyAtlasView.zoom>1){
    const row=journeyAtlasRows().find(r=>r.atlasOrder-1===i),c=$('mapCanvas');
    if(row){journeyAtlasView=journeyCameraAt(row.lat,row.lon,journeyAtlasView.zoom,c.width,c.height);drawMap();}
  }
  $('mapStationList').querySelector(`[data-route-station="${i}"]`)?.focus({preventScroll:true});
  $('mapInfo').scrollIntoView({block:'nearest'});
});
function stopSelection(key){
  const [kind,index] = key.split(':');
  const i = Number(index);
  return {kind,i,d:state.campSites?.[i]?.d};
}
$('mapStopList').addEventListener('click', event => {
  const btn = event.target.closest('.map-stop');
  if (!btn) return;
  selectMapRegion('wilderness', true, stopSelection(btn.dataset.stop));
  $('mapInfo').scrollIntoView({block:'nearest'});
});
/* Hovering a list item rings its marker on the chart; hovering a marker
   lights the list item. */
$('mapStopList').addEventListener('pointerover', event => {
  const btn = event.target.closest('.map-stop');
  const key = btn ? btn.dataset.stop : null;
  const next = key ? stopSelection(key) : null;
  const same = (!next && !mapHotStop) || (next && mapHotStop && next.kind === mapHotStop.kind && next.i === mapHotStop.i);
  if (same) return;
  mapHotStop = next;
  drawMap();
});
$('mapStopList').addEventListener('pointerleave', () => {
  if (mapHotStop){ mapHotStop = null; drawMap(); }
});
/* Geographic chart hover and pan controls. Mouse hover never reveals
   future story content; touch selects exactly the same marker or row. */
function mapHotspotAt(event){
  const {x,y}=mapCanvasPoint(event);
  const label=mapHotspots.find(h=>h.labelBounds&&x>=h.labelBounds.x&&x<=h.labelBounds.x+h.labelBounds.w&&y>=h.labelBounds.y&&y<=h.labelBounds.y+h.labelBounds.h);
  if(label)return label;
  let best=null,bd=Infinity;
  for(const h of mapHotspots){
    const d=Math.hypot(h.x-x,h.y-y);
    if(d<h.r+6&&d<bd){best=h;bd=d;}
  }
  return best;
}
function hideMapTooltip(){
  const el=$('mapTooltip');if(el)el.hidden=true;
}
function showMapTooltip(h){
  if(!h){hideMapTooltip();return;}
  const name=h.region?MAP_REGIONS[h.region]?.name:h.kind==='atlas'?h.row?.name:h.kind==='station'?STATIONS[h.i]?.name:h.kind==='halt'?window.MANNA_ROUTE?.halts?.[h.i]?.name:h.kind==='passage'?MAP_PASSAGES[h.i]?.name:h.kind==='foe'?foeTargetName(FOES[foeCamps[h.i]?.id]):h.kind==='moses'?'Moses':h.i<0?'The camp of Israel':'Earlier camp';
  if(!name)return hideMapTooltip();
  const el=$('mapTooltip'),c=$('mapCanvas');
  const title=h.kind==='atlas'?h.row.atlasOrder+' · '+t(name):t(name);
  el.querySelector('b').textContent=title;
  el.querySelector('small').textContent=h.kind==='moses'?'':t(h.kind==='atlas'?journeyAtlasStatus(h.row):h.region?'Select a region':'Select a marker');
  el.hidden=false;
  const x=h.x/mapDrawWidth*c.clientWidth,y=h.y/mapDrawHeight*c.clientHeight;
  const left=Math.max(7,Math.min(c.clientWidth-el.offsetWidth-7,x-el.offsetWidth/2));
  el.style.left=left+'px';
  el.style.top=Math.max(7,y-el.offsetHeight-15)+'px';
  if(y<el.offsetHeight+20)el.style.top=(y+16)+'px';
}
function sameMapHot(a,b){return (!a&&!b)||!!(a&&b&&a.kind===b.kind&&a.i===b.i&&a.region===b.region);}
function setMapHover(h,tooltip=false){
  const next=h?{kind:h.kind,i:h.i,region:h.region}:null;
  if(!sameMapHot(mapHotStop,next)){mapHotStop=next;drawMap();}
  $('mapStationList').querySelectorAll('[data-route-station]').forEach(n=>n.classList.toggle('hov',h?.kind==='atlas'&&Number(n.dataset.routeStation)===h.i));
  $('mapStopList').querySelectorAll('[data-stop]').forEach(n=>n.classList.toggle('hov',!!h&&n.dataset.stop===h.kind+':'+h.i));
  if(tooltip&&h)showMapTooltip(h);else hideMapTooltip();
}
const routeRows=$('mapStationList');
routeRows.addEventListener('pointerover',e=>{const b=e.target.closest('[data-route-station]');if(b&&e.pointerType!=='touch')setMapHover({kind:'atlas',i:Number(b.dataset.routeStation)});});
routeRows.addEventListener('pointerleave',()=>setMapHover(null));
routeRows.addEventListener('focusin',e=>{const b=e.target.closest('[data-route-station]');if(b)setMapHover({kind:'atlas',i:Number(b.dataset.routeStation)});});
routeRows.addEventListener('focusout',e=>{if(!routeRows.contains(e.relatedTarget))setMapHover(null);});
function mapCurrentAtlasRow(){
  const rows=journeyAtlasRows(),reached=rows.filter(r=>r.reached&&r.stationIndex>=0);
  // The local map is illustrative rather than GPS registered: anchor the
  // transition on the nearest genuinely reached station to the current camp.
  if(reached.length&&typeof CAMP!=='undefined'){
    const x=absOf(CAMP.x,windowGX),y=absOf(CAMP.y,windowGZ);
    reached.sort((a,b)=>Math.hypot(STATIONS[a.stationIndex].ax-x,STATIONS[a.stationIndex].ay-y)-Math.hypot(STATIONS[b.stationIndex].ax-x,STATIONS[b.stationIndex].ay-y));
    return reached[0];
  }
  return rows.filter(r=>r.reached).at(-1)||rows[0]||null;
}
function resetJourneyAtlasCamera(){journeyAtlasView={zoom:1,x:.5,y:.5};}
function atlasCampInView(){
  const row=mapCurrentAtlasRow(),c=$('mapCanvas');if(!row)return false;
  const u=Math.min(c.width/600,c.height/480),p=journeyAtlasProjection(c.width,c.height,u,JOURNEY_ATLAS_BOUNDS,journeyAtlasView)(row.lat,row.lon);
  return p.x>0&&p.x<c.width&&p.y>0&&p.y<c.height;
}
function updateMapZoomTools(){
  const c=$('mapCanvas'),local=mapRegion==='wilderness',z=local?localMapView.zoom:journeyAtlasView.zoom;
  $('mapZoomIn').disabled=local?z>=LOCAL_MAP_MAX_ZOOM:z>=JOURNEY_ATLAS_MAX_ZOOM&&!atlasCampInView();
  $('mapZoomOut').disabled=z<=1&&(!local||mapPurpose==='attack');
  $('mapZoomReset').disabled=z<=1&&(local?mapPurpose==='attack':mapRegion==='route');
  const zoomLabel=(id,key)=>{const el=$(id);el.dataset.i18nAria=key;el.dataset.i18nTitle=key;el.setAttribute('aria-label',t(key));el.title=t(key);};
  zoomLabel('mapZoomOut',local&&z<=1&&mapPurpose==='journey'?'Return to journey map':'Zoom out');
  zoomLabel('mapZoomIn',!local&&z>=JOURNEY_ATLAS_MAX_ZOOM&&atlasCampInView()?'Open local camp map':'Zoom in');
  zoomLabel('mapZoomReset',mapPurpose==='attack'?'Fit local map':'Fit whole route');
  c.classList.toggle('map-zoomed',z>1);
}
function revealCampAtlas(){
  const row=mapCurrentAtlasRow();
  selectMapRegion('route',false);
  const c=$('mapCanvas');mapCanvasSize(c);
  if(row)journeyAtlasView=journeyCameraAt(row.lat,row.lon,JOURNEY_ATLAS_MAX_ZOOM,c.width,c.height);
  updateMapZoomTools();drawMap();
}
function setJourneyZoom(z){
  if(mapRegion==='wilderness'){
    if(z<1&&mapPurpose==='journey'){revealCampAtlas();return;}
    z=Math.max(1,Math.min(LOCAL_MAP_MAX_ZOOM,z));
    if(z===1)localMapView={zoom:1,x:null,y:null};
    else{
      const v=lastLocalViewport;
      localMapView={zoom:z,x:v?(v.x0+v.x1)/2:null,y:v?(v.y0+v.y1)/2:null};
    }
  }else{
    const old=journeyAtlasView;
    if(z>JOURNEY_ATLAS_MAX_ZOOM&&old.zoom>=JOURNEY_ATLAS_MAX_ZOOM&&atlasCampInView()){selectMapRegion('wilderness',false);return;}
    z=Math.max(1,Math.min(JOURNEY_ATLAS_MAX_ZOOM,z));
    if(z===1)journeyAtlasView={zoom:1,x:.5,y:.5};
    else{
      const pin=mapSelection?.kind==='atlas'&&mapHotspots.find(p=>p.kind==='atlas'&&p.i===mapSelection.i);
      const x=pin?(pin.origin.x/mapDrawWidth-.5)/old.zoom+old.x:old.x;
      const y=pin?(pin.origin.y/mapDrawHeight-.5)/old.zoom+old.y:old.y;
      const edge=.5/z;
      journeyAtlasView={zoom:z,x:Math.max(edge,Math.min(1-edge,x)),y:Math.max(edge,Math.min(1-edge,y))};
    }
  }
  setMapHover(null);updateMapZoomTools();drawMap();
}
function mapZoomStep(factor){setJourneyZoom((mapRegion==='wilderness'?localMapView.zoom:journeyAtlasView.zoom)*factor);}
$('mapZoomIn').addEventListener('click',()=>mapZoomStep(1.5));
$('mapZoomOut').addEventListener('click',()=>mapZoomStep(1/1.5));
$('mapZoomReset').addEventListener('click',()=>{
  if(mapPurpose==='attack')setJourneyZoom(1);
  else {journeyAtlasView={zoom:1,x:.5,y:.5};selectMapRegion('route',false);}
});
let mapDrag=null,mapSuppressClick=false;
$('mapCanvas').addEventListener('pointerdown',e=>{
  mapSuppressClick=false;
  const local=mapRegion==='wilderness',z=local?localMapView.zoom:journeyAtlasView.zoom;
  if(z<=1||e.button!==0)return;
  mapDrag={id:e.pointerId,x:e.clientX,y:e.clientY,local,view:local?{...localMapView}: {...journeyAtlasView},localViewport:lastLocalViewport,moved:false};
  if(local&&lastLocalViewport){mapDrag.view.x=(lastLocalViewport.x0+lastLocalViewport.x1)/2;mapDrag.view.y=(lastLocalViewport.y0+lastLocalViewport.y1)/2;}
  e.currentTarget.setPointerCapture(e.pointerId);
});
$('mapCanvas').addEventListener('pointermove',e=>{
  if(mapDrag&&mapDrag.id===e.pointerId){
    const dx=e.clientX-mapDrag.x,dy=e.clientY-mapDrag.y;
    if(Math.hypot(dx,dy)>4)mapDrag.moved=true;
    if(mapDrag.moved){
      const r=e.currentTarget.getBoundingClientRect();
      if(mapDrag.local&&mapDrag.localViewport){
        const v=mapDrag.localViewport;
        localMapView.x=mapDrag.view.x-dx/r.width*(v.x1-v.x0);
        localMapView.y=mapDrag.view.y-dy/r.height*(v.y1-v.y0);
      }else{
        const z=journeyAtlasView.zoom,edge=.5/z;
        journeyAtlasView.x=Math.max(edge,Math.min(1-edge,mapDrag.view.x-dx/r.width/z));
        journeyAtlasView.y=Math.max(edge,Math.min(1-edge,mapDrag.view.y-dy/r.height/z));
      }
      hideMapTooltip();drawMap();
      e.currentTarget.style.cursor='grabbing';return;
    }
  }
  if(e.pointerType==='touch')return;
  const best=mapHotspotAt(e);setMapHover(best,true);
  const z=mapRegion==='wilderness'?localMapView.zoom:journeyAtlasView.zoom;
  e.currentTarget.style.cursor=best&&best.kind!=='moses'?'pointer':z>1?'grab':'default';
});
function finishJourneyDrag(e){
  if(mapDrag?.id!==e.pointerId)return;
  mapSuppressClick=mapDrag.moved;mapDrag=null;
  e.currentTarget.style.cursor='grab';
}
$('mapCanvas').addEventListener('pointerup',finishJourneyDrag);
$('mapCanvas').addEventListener('pointercancel',finishJourneyDrag);
$('mapCanvas').addEventListener('pointerleave',()=>{if(!mapDrag)setMapHover(null);});
$('mapCanvas').addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.metaKey)return;
  e.preventDefault();mapZoomStep(e.deltaY<0?1.25:1/1.25);
},{passive:false});
function isoHash(a,b){
  let h = (a*73856093) ^ (b*19349663);
  h = Math.imul(h ^ (h>>>13), 0x45d9f3b); h ^= h>>>16;
  return (h>>>0)/4294967296;
}
function shadeMix(hex, t){            // t<0 darkens, t>0 lightens a #rrggbb colour
  const n = parseInt(hex.slice(1),16);
  let r=(n>>16)&255, g=(n>>8)&255, b=n&255;
  if (t > 0){ r += (255-r)*t; g += (255-g)*t; b += (255-b)*t; }
  else { r *= 1+t; g *= 1+t; b *= 1+t; }
  return `rgb(${r|0},${g|0},${b|0})`;
}
function isoVisitText(d){
  if (!d) return t('an earlier halt');
  return `Year ${yearOfMonth(d)} · ${monthName(d)} · day ${dayOfMonth(d)}`;
}
/* Names are laid around their pins so nothing overlaps: each candidate spot
   is measured against the labels and markers already placed, and the first
   clear one wins. block() reserves space for a pin or dot itself. */
function isoLabelPlacer(mg,bounds=null){
  const placed = [];
  const hits = (rx, ry, w, h) => placed.some(r => rx < r.x2 && r.x1 < rx+w && ry < r.y2 && r.y1 < ry+h);
  return {
    block(x, y, w, h){ placed.push({ x1:x, y1:y, x2:x+w, y2:y+h }); },
    place(x, y, text, bold){
      mg.font = (bold ? '600 9.5px' : '600 9px') + ' Cinzel, Georgia, "Manna Hebrew", "Manna Arabic", serif';
      if(bounds&&(x<bounds.left-8||x>bounds.right+8||y<bounds.top-8||y>bounds.bottom+8))return false;
      const maxWidth=bounds?Math.min(180,Math.max(65,(bounds.right-bounds.left)*.50)):Infinity;
      let lines=[text];
      if(mg.measureText(text).width>maxWidth){
        lines=[];let line='';
        for(const word of String(text).split(/\s+/)){
          const next=line?line+' '+word:word;
          if(line&&mg.measureText(next).width>maxWidth){lines.push(line);line=word;}else line=next;
        }
        if(line)lines.push(line);
      }
      const w=Math.min(maxWidth,Math.max(...lines.map(line=>mg.measureText(line).width)))+4,h=11*lines.length;
      const tries = [
        { dx:  7, dy: -15, al: 'left'  }, { dx:  7, dy:  1, al: 'left'  },
        { dx: -7, dy: -15, al: 'right' }, { dx: -7, dy:  1, al: 'right' },
        { dx:  0, dy: -23, al: 'center'}, { dx:  0, dy:  7, al: 'center'},
        { dx:  0, dy: -34, al: 'center'}, { dx:0,dy:h+10,al:'center'}, {dx:7,dy:h+8,al:'left'}, {dx:-7,dy:h+8,al:'right'}
      ];
      for (const t of tries){
        const rx = t.al === 'left' ? x+t.dx : t.al === 'right' ? x+t.dx-w : x-w/2;
        const ry = y+t.dy-h+3;
        if (bounds&&(rx<bounds.left||ry<bounds.top||rx+w>bounds.right||ry+h>bounds.bottom))continue;
        if (hits(rx, ry, w, h)) continue;
        placed.push({ x1:rx, y1:ry, x2:rx+w, y2:ry+h });
        mg.textAlign = t.al;
        lines.forEach((line,i)=>mg.fillText(line,x+t.dx,y+t.dy-(lines.length-1-i)*11,maxWidth));
        return true;
      }
      return false;
    }
  };
}
/* Important points are laid out in screen space, with a leader back to the
   exact world coordinate when labels or pins would otherwise collide. */
function layoutWildernessPins(raw,w,h,unit=1,reserved=null){
  const laid=[], margin=9*unit, top=39, compass={x:w-78,y:6,w:72,h:72};
  const free=(x,y,r)=>x-r>=margin&&x+r<=w-margin&&y-r>=top&&y+r<=h-margin&&
    !(x+r>compass.x&&x-r<compass.x+compass.w&&y+r>compass.y&&y-r<compass.y+compass.h)&&
    !(reserved&&x+r>reserved.x&&x-r<reserved.x+reserved.w&&y+r>reserved.y&&y-r<reserved.y+reserved.h)&&
    laid.every(p=>Math.hypot(x-p.x,y-p.y)>=r+p.radius+5*unit);
  const ranks=[...raw].sort((a,b)=>a.priority-b.priority);
  for(const item of ranks){
    const origin={x:item.x,y:item.y},r=item.radius*unit;
    if(origin.x< -r||origin.x>w+r||origin.y< -r||origin.y>h+r)continue;
    let x=Math.max(margin+r,Math.min(w-margin-r,origin.x)),y=Math.max(top+r,Math.min(h-margin-r,origin.y));
    let found=free(x,y,r);
    if(!found){
      search:for(let ring=1;ring<=20;ring++)for(let k=0;k<24;k++){
        const theta=k*Math.PI/12,rr=ring*7*unit,nx=x+Math.cos(theta)*rr,ny=y+Math.sin(theta)*rr;
        if(free(nx,ny,r)){x=nx;y=ny;found=true;break search;}
      }
    }
    laid.push({...item,x,y,radius:r,origin,clear:found});
  }
  return laid;
}
function paintWildernessPins(mg,raw,w,h,unit=1,labelScale=1,reserved=null){
  const pins=layoutWildernessPins(raw,w,h,unit,reserved);
  const taken=[{x:0,y:0,w,h:37},{x:w-78,y:0,w:78,h:78},{x:0,y:h-35,w,h:35}];
  if(reserved)taken.push(reserved);
  const hits=(x,y,ww,hh)=>taken.some(b=>x<b.x+b.w&&b.x<x+ww&&y<b.y+b.h&&b.y<y+hh);
  for(const p of pins){
    const r=p.radius+4*unit;taken.push({x:p.x-r,y:p.y-r,w:r*2,h:r*2});
  }
  function leader(x1,y1,x2,y2,color){
    mg.beginPath();mg.moveTo(x1,y1);mg.lineTo(x2,y2);mg.strokeStyle='#f5e7cbcc';mg.lineWidth=3*unit;mg.stroke();
    mg.strokeStyle=color;mg.lineWidth=1.4*unit;mg.stroke();
  }
  // Leaders sit under the badges; both endpoints remain tied to the real tile.
  for(const p of pins){
    if(Math.hypot(p.x-p.origin.x,p.y-p.origin.y)>2*unit){
      leader(p.origin.x,p.origin.y,p.x,p.y,p.color);
      mg.beginPath();mg.arc(p.origin.x,p.origin.y,2.1*unit,0,Math.PI*2);mg.fillStyle=p.color;mg.fill();
    }
  }
  for(const p of [...pins].reverse()){
    const {x,y,radius:r}=p;
    mg.save();mg.shadowColor='#2c1a1260';mg.shadowBlur=3*unit;mg.shadowOffsetY=1.3*unit;
    mg.beginPath();mg.arc(x,y,r,0,Math.PI*2);mg.fillStyle=p.color;mg.fill();mg.strokeStyle='#fff4d9';mg.lineWidth=2*unit;mg.stroke();mg.restore();
    if(p.selected||p.hovered){mg.beginPath();mg.arc(x,y,r+3*unit,0,Math.PI*2);mg.strokeStyle=p.selected?'#d99827':'#5b3522';mg.lineWidth=2*unit;mg.stroke();}
    mg.save();mg.translate(x,y);mg.scale(r/10,r/10);mg.fillStyle='#fff0cf';mg.strokeStyle='#fff0cf';mg.lineWidth=1.6;mg.lineCap='round';mg.lineJoin='round';
    const path=(pts,fill=true)=>{mg.beginPath();pts.forEach(([a,b],i)=>i?mg.lineTo(a,b):mg.moveTo(a,b));if(fill){mg.closePath();mg.fill();}else mg.stroke();};
    if(p.symbol==='moses'){
      mg.beginPath();mg.arc(0,-3.8,2.3,0,6.28);mg.fill();path([[-4,5],[0,-1],[4,5]]);path([[5,-4],[5,6]],false);
    }else if(p.symbol==='camp'||p.symbol==='foe'){
      path([[-6,4],[0,-5],[6,4]]);mg.fillStyle=p.color;path([[-2,4],[0,0],[2,4]]);
      if(p.symbol==='foe'){mg.strokeStyle='#fff0cf';path([[2,-6],[6,-6],[6,-2]],false);}
    }else if(p.symbol==='city'){
      path([[-6,5],[-6,-5],[-2,-5],[-2,-2],[1,-2],[1,-5],[5,-5],[5,5]]);mg.fillStyle=p.color;mg.fillRect(-2,1,3,4);
    }else if(p.symbol==='passage'){
      path([[-5,5],[-5,-4],[5,-4],[5,5]],false);path([[-3,0],[3,0]],false);path([[0,-2],[3,0],[0,2]],false);
    }else if(p.symbol==='halt'){
      mg.font='700 10px Georgia,serif';mg.textAlign='center';mg.textBaseline='middle';mg.fillText(String(p.number),0,0);
    }else{
      mg.beginPath();mg.arc(0,-1,3.5,0,6.28);mg.fill();path([[-3,1],[0,6],[3,1]]);
    }
    mg.restore();
  }
  const font=13*unit*labelScale, line=15.5*unit*labelScale, pad=5*unit;
  mg.font='700 '+font+'px "EB Garamond", Georgia, "Manna Hebrew", "Manna Arabic", serif';
  for(const p of pins){
    if(!p.label)continue;
    const maxWidth=Math.max(75*unit,Math.min(175*unit,w*.44));
    const words=String(p.label).split(/\s+/),lines=[];let current='';
    for(const word of words){const next=current?current+' '+word:word;if(current&&mg.measureText(next).width>maxWidth){lines.push(current);current=word;}else current=next;}
    if(current)lines.push(current);if(!lines.length)continue;
    const ww=Math.min(maxWidth,Math.max(...lines.map(x=>mg.measureText(x).width)))+2*pad,hh=lines.length*line+2*pad;
    let found=null;
    // Try neighbouring positions, then expand around the anchor without
    // painting over other markers or previously placed labels.
    search:for(let ring=0;ring<9;ring++){
      const d=p.radius+8*unit+ring*8*unit;
      const tries=[[p.x+d,p.y-hh/2],[p.x-d-ww,p.y-hh/2],[p.x-ww/2,p.y-d-hh],[p.x-ww/2,p.y+d],[p.x+d*.72,p.y-d-hh],[p.x-d*.72-ww,p.y-d-hh],[p.x+d*.72,p.y+d],[p.x-d*.72-ww,p.y+d]];
      for(const [x,y] of tries){
        if(x<9*unit||x+ww>w-9*unit||y<39||y+hh>h-9*unit||hits(x,y,ww,hh))continue;
        found={x,y,w:ww,h:hh};break search;
      }
    }
    if(!found&&p.priority<3){
      // Dense small screens: use the nearest free callout elsewhere in the
      // visible map, rather than silently losing a current target label.
      let best=Infinity;
      for(let y=39;y+hh<=h-9*unit;y+=6*unit)for(let x=9*unit;x+ww<=w-9*unit;x+=6*unit){
        if(hits(x,y,ww,hh))continue;
        const d=Math.hypot(x+ww/2-p.x,y+hh/2-p.y);
        if(d<best){best=d;found={x,y,w:ww,h:hh};}
      }
    }
    if(!found)continue; // On a dense late-game map the pin and sidebar still identify the location.
    taken.push({...found,x:found.x-2*unit,y:found.y-2*unit,w:found.w+4*unit,h:found.h+4*unit});
    const {x,y}=found;
    const endX=Math.max(x,Math.min(x+ww,p.x)),endY=Math.max(y,Math.min(y+hh,p.y));
    const dx=endX-p.x,dy=endY-p.y,dist=Math.hypot(dx,dy)||1;
    leader(p.x+dx/dist*(p.radius+1*unit),p.y+dy/dist*(p.radius+1*unit),endX,endY,p.color);
    mg.save();mg.beginPath();if(typeof mg.roundRect==='function')mg.roundRect(x,y,ww,hh,4*unit);else mg.rect(x,y,ww,hh);mg.fillStyle='#332314f2';mg.fill();mg.strokeStyle=p.color;mg.lineWidth=1.4*unit;mg.stroke();
    mg.fillStyle='#fff2d1';mg.textAlign='center';mg.textBaseline='middle';
    lines.forEach((text,i)=>mg.fillText(text,x+ww/2,y+pad+(i+.5)*line,maxWidth));mg.restore();
    p.labelBounds=found;
  }
  return pins.map(p=>({...p,r:Math.max(p.radius+5*unit,16*unit)}));
}
function isoCellElev(ax, ay){
  const cx = Math.floor(ax/GEO_CELL), cz = Math.floor(ay/GEO_CELL);
  if (cx<0 || cz<0 || cx>=GEO_CELLS || cz>=GEO_CELLS) return 0;
  return ISO_ELEV[GEO_GRID[cz]?.[cx]] ?? ISO_ELEV.D;
}
/* Window-local tiles -> absolute world tiles. */
const absOf = (v, w) => v + w*GSIZE;
/* A site is known only if gameplay recorded a visit or a camp. The next
   pillar target and a biblical itinerary index are not proof of arrival. */
function mapStationReached(i){
  const st=STATIONS[i];
  return !!st && !st.prologue && (!state.trial||i<8) && (state.visited.has(i) || Number(state.stationVisits?.[st.id]?.d)>0);
}
function mapRecordedPoints(){
  const points=(state.campSites||[]).map((cs,i)=>({ax:absOf(cs.x,windowGX),ay:absOf(cs.y,windowGZ),d:Number(cs.d)||0,seq:i}));
  STATIONS.forEach((st,i)=>{
    const d=Number(state.stationVisits?.[st.id]?.d)||0;
    if(mapStationReached(i) && d>0) points.push({ax:st.ax,ay:st.ay,d,seq:points.length});
  });
  points.sort((a,b)=>a.d-b.d||a.seq-b.seq);
  points.push({ax:absOf(CAMP.x,windowGX),ay:absOf(CAMP.y,windowGZ),d:state.day});
  return points.filter((p,i)=>!i || Math.hypot(p.ax-points[i-1].ax,p.ay-points[i-1].ay)>.5);
}
function haltStationIdx(h){ return h.station ? STATIONS.findIndex(s=>s.id===h.station) : -1; }
function haltReached(h){
  if(!h)return false;
  if(Number(state.haltVisits?.[h.id]?.d)>0)return true;
  const i=haltStationIdx(h);
  if(i>=0 && mapStationReached(i) && h.id!=='kadesh')return true;
  if(h.id==='kadesh')return Number(state.stationVisits?.kadesh?.d)>0 && haltChronologyAllows(h,state,state.stationVisits.kadesh.d);
  // Each recorded campsite can match at most one nearby named halt, not
  // every unvisited biblical station which happens to share the same area.
  const halts=window.MANNA_ROUTE?.halts||[];
  const camps=[...(state.campSites||[]),CAMP];
  return camps.some(cs=>{
    const ax=absOf(cs.x,windowGX),ay=absOf(cs.y,windowGZ);
    let best=null,d=12;
    for(const site of halts){
      if(!haltChronologyAllows(site,state,Number(cs.d)||state.day))continue;
      const dist=Math.hypot(site.ax-ax,site.ay-ay);
      if(dist<d){best=site;d=dist;}
    }
    return best===h;
  });
}

let mapDrawWidth = 720, mapDrawHeight = 520;
function mapCanvasPoint(event){
  const c = $('mapCanvas'), r = c.getBoundingClientRect();
  return {x:(event.clientX-r.left)*mapDrawWidth/Math.max(1,r.width),
    y:(event.clientY-r.top)*mapDrawHeight/Math.max(1,r.height)};
}
function mapCanvasSize(c){
  const r = c.getBoundingClientRect();
  // Render at least twice the displayed resolution for fine cartographic ink.
  const cw = r.width > 1 ? r.width : 720, ch = r.height > 1 ? r.height : 520;
  const dpi = Math.min(3,Math.max(2,window.devicePixelRatio||1));
  const bw = Math.round(cw*dpi), bh = Math.round(ch*dpi);
  if(c.width!==bw || c.height!==bh){c.width=bw;c.height=bh;}
  const logicalW=Math.max(430,cw), logicalH=logicalW*ch/cw;
  return {logicalW,logicalH, legendSpace: 0};
}
/* Fit the important pins within an inset safe area, but draw every
   geographic cell visible through the full canvas. The legend is an overlay,
   not a blank column of map. Keep one uniform scale and clamp to the world. */
function fitMapViewport(bounds,w,h,legendSpace,worldSize,focus=null,padX=20,padY=35){
  const safeLeft=Math.min(w*.48,legendSpace+padX),safeRight=Math.max(safeLeft+1,w-padX);
  const safeTop=Math.min(h*.36,padY),safeBottom=Math.max(safeTop+1,h-padY);
  const contentScale=Math.min((safeRight-safeLeft)/Math.max(1,bounds.ax1-bounds.ax0),(safeBottom-safeTop)/Math.max(1,bounds.ay1-bounds.ay0));
  const coverScale=Math.max(w/worldSize,h/worldSize);
  const A=Math.max(coverScale,contentScale*(focus?1.65:1));
  const desiredX=focus?.ax??(bounds.ax0+bounds.ax1)/2,desiredY=focus?.ay??(bounds.ay0+bounds.ay1)/2;
  const clampOrigin=(n,max)=>Math.max(0,Math.min(Math.max(0,max),n));
  const x0=clampOrigin(desiredX-(safeLeft+safeRight)/2/A,worldSize-w/A);
  const y0=clampOrigin(desiredY-(safeTop+safeBottom)/2/A,worldSize-h/A);
  const pt=(ax,ay)=>({x:(ax-x0)*A,y:(ay-y0)*A});
  return {A,pt,x0,y0,x1:Math.min(worldSize,x0+w/A),y1:Math.min(worldSize,y0+h/A)};
}
function chartVisibleCells(view,cell,n){
  return {cx0:Math.max(0,Math.floor(view.x0/cell)),cx1:Math.min(n-1,Math.ceil(view.x1/cell)-1),
    cz0:Math.max(0,Math.floor(view.y0/cell)),cz1:Math.min(n-1,Math.ceil(view.y1/cell)-1)};
}
// Geographic ink is a live overlay on every map that uses wilderness.svg.
// This keeps coastlines and symbols in sync with authored terrain imports.
function drawGeographyDetail(mg,view,inkScale=1){
  const {A,pt}=view,{cx0,cx1,cz0,cz1}=chartVisibleCells(view,GEO_CELL,GEO_CELLS);
  const isWaterCode=c=>c==='S'||c==='s';
  // The coastline: ink along every land/water edge.
  mg.strokeStyle = '#8c755d'; mg.lineWidth = 1.25*inkScale; mg.lineCap = 'round'; mg.beginPath();
  for (let cz = cz0; cz <= cz1; cz++){
    for (let cx = cx0; cx <= cx1; cx++){
      const code = GEO_GRID[cz][cx], wet = isWaterCode(code);
      const a0 = cx*GEO_CELL, b0 = cz*GEO_CELL, s = GEO_CELL*A;
      const p0 = pt(a0,b0);
      const nb = (dx,dz) => {
        const nx = cx+dx, nz = cz+dz;
        if (nx<0||nz<0||nx>=GEO_CELLS||nz>=GEO_CELLS) return true;
        return isWaterCode(GEO_GRID[nz][nx]);
      };
      const seg = (x1,y1,x2,y2,dx,dz) => {
        if (wet === nb(dx,dz)) return;
        mg.moveTo(p0.x+x1, p0.y+y1); mg.lineTo(p0.x+x2, p0.y+y2);
      };
      seg(0,0,s,0, 0,-1); seg(s,0,s,s, 1,0); seg(s,s,0,s, 0,1); seg(0,s,0,0, -1,0);
    }
  }
  mg.stroke();

  // Terrain glyphs, kept sparse so the washes carry the geography.
  for (let cz = cz0; cz <= cz1; cz++){
    for (let cx = cx0; cx <= cx1; cx++){
      const code = GEO_GRID[cz][cx], L = GEO.legend[code] || GEO.legend.D;
      const h = isoHash(cx*3+1, cz*5+2), h2 = isoHash(cx*5+3, cz*2+1);
      const a0 = cx*GEO_CELL, b0 = cz*GEO_CELL, s = GEO_CELL*A;
      const mid = pt(a0+GEO_CELL/2, b0+GEO_CELL/2);
      if (code === 'M' && h < .62){
        // Mountain: light west face, shadowed east face, snow cap on the heroes.
        const mw2 = s*(.3+h2*.14), mh2 = s*(.26+h*.2);
        mg.fillStyle = 'rgba(155,127,100,.85)';
        mg.beginPath(); mg.moveTo(mid.x, mid.y-mh2); mg.lineTo(mid.x-mw2, mid.y+mh2*.45); mg.lineTo(mid.x, mid.y+mh2*.45); mg.closePath(); mg.fill();
        mg.fillStyle = 'rgba(110,86,65,.78)';
        mg.beginPath(); mg.moveTo(mid.x, mid.y-mh2); mg.lineTo(mid.x+mw2, mid.y+mh2*.45); mg.lineTo(mid.x, mid.y+mh2*.45); mg.closePath(); mg.fill();
        if (h < .3){
          mg.fillStyle = 'rgba(244,234,217,.9)';
          mg.beginPath(); mg.moveTo(mid.x, mid.y-mh2); mg.lineTo(mid.x-mw2*.28, mid.y-mh2*.42); mg.lineTo(mid.x+mw2*.28, mid.y-mh2*.42); mg.closePath(); mg.fill();
        }
      } else if (code === 'H' && h < .55){
        mg.strokeStyle = 'rgba(160,132,100,.6)'; mg.lineWidth = 1*inkScale;
        mg.beginPath(); mg.arc(mid.x, mid.y+s*.1, s*.15, Math.PI*1.08, Math.PI*1.92); mg.stroke();
      } else if (code === 'K' && h < .7){
        // Dune ripples: two stacked S-curves of the same hand.
        mg.strokeStyle = 'rgba(176,139,99,.66)'; mg.lineWidth = 1.1*inkScale; mg.lineCap = 'round';
        const w = s*.34;
        mg.beginPath(); mg.moveTo(mid.x-w, mid.y-w*.3); mg.quadraticCurveTo(mid.x-w*.45, mid.y-w*.72, mid.x, mid.y-w*.3); mg.quadraticCurveTo(mid.x+w*.45, mid.y-w*.72+ .0, mid.x+w, mid.y-w*.3);
        mg.moveTo(mid.x-w*.66, mid.y+w*.28); mg.quadraticCurveTo(mid.x-w*.2, mid.y, mid.x+w*.1, mid.y+w*.28); mg.quadraticCurveTo(mid.x+w*.5, mid.y+w*.5, mid.x+w*.85, mid.y+w*.28);
        mg.stroke();
      } else if (code === 'C' && h < .5){
        mg.fillStyle = 'rgba(101,124,83,.5)';
        mg.beginPath(); mg.arc(mid.x-s*.13, mid.y+s*.06, s*.06, 0, 6.28); mg.arc(mid.x+s*.12, mid.y-s*.02, s*.05, 0, 6.28); mg.fill();
      } else if (code === 'O' && h < .8){
        mg.strokeStyle = 'rgba(58,122,98,.75)'; mg.lineWidth = 1.1*inkScale;
        mg.fillStyle = 'rgba(58,122,98,.22)';
        mg.beginPath(); mg.arc(mid.x, mid.y, s*.16, 0, 6.28); mg.fill(); mg.stroke();
        mg.fillStyle = 'rgba(101,124,83,.8)';
        mg.beginPath(); mg.arc(mid.x-s*.05, mid.y+s*.02, s*.05, 0, 6.28); mg.arc(mid.x+s*.07, mid.y+s*.06, s*.04, 0, 6.28); mg.fill();
      } else if (code === 'G' && h < .3){
        mg.strokeStyle = 'rgba(122,144,86,.5)'; mg.lineWidth = .9*inkScale;
        mg.beginPath(); mg.moveTo(mid.x-s*.14, mid.y+s*.1); mg.lineTo(mid.x-s*.08, mid.y-s*.06);
        mg.moveTo(mid.x+s*.1, mid.y+s*.12); mg.lineTo(mid.x+s*.04, mid.y-s*.02); mg.stroke();
      } else if ((code === 'S' || code === 's') && h > .8){
        mg.strokeStyle = code === 'S' ? 'rgba(150,172,168,.7)' : 'rgba(90,120,116,.55)'; mg.lineWidth = 1*inkScale;
        mg.beginPath(); mg.moveTo(mid.x-s*.2, mid.y); mg.quadraticCurveTo(mid.x-s*.1, mid.y-s*.08, mid.x, mid.y);
        mg.quadraticCurveTo(mid.x+s*.1, mid.y+s*.08, mid.x+s*.2, mid.y); mg.stroke();
      }
    }
  }

}
function drawMap(){
  const c = $('mapCanvas');
  const mg = c.getContext('2d');
  const fit = mapCanvasSize(c);
  buildMapLegend();
  const scaleInfo=$('mapScaleInfo');if(scaleInfo)scaleInfo.hidden=true;
  mg.setTransform(1,0,0,1,0,0);
  if (mapRegion !== 'wilderness'){
    mapDrawWidth=c.width; mapDrawHeight=c.height;
    mapHotspots = renderJourneyMap(c,fit.legendSpace*c.width/fit.logicalW,mapSelection?.kind==='atlas'?mapSelection.i:null);
    updateMapZoomTools();return;
  }
  const mw = fit.logicalW, mh = fit.logicalH;
  mapDrawWidth=mw; mapDrawHeight=mh;
  mg.setTransform(c.width/mw,0,0,c.height/mh,0,0);
  mg.clearRect(0,0,mw,mh);
  mapHotspots = [];

  // Parchment ground.
  const bg = mg.createLinearGradient(0,0,0,mh);
  bg.addColorStop(0,'#d8bd8a'); bg.addColorStop(1,'#b9955e');
  mg.fillStyle = bg; mg.fillRect(0,0,mw,mh);
  mg.fillStyle = 'rgba(120,80,40,.07)';
  for (let i=0;i<520;i++) mg.fillRect((i*97)%mw, (i*53)%mh, 1.3, 1.3);

  const legendSpace = fit.legendSpace;
  if (!GEO_GRID.length){
    // No location map: fall back to the explored window mosaic.
    const margin = 34;
    const scale = Math.min((mw-legendSpace-margin*2)/N, (mh-margin*2)/N);
    const mx = x => legendSpace + margin + x*scale, my = y => margin + y*scale;
    for (let x=0;x<N;x++) for (let y=0;y<N;y++){
      if (!state.explored.has(x*1000+y)) continue;
      let col = '#cdb07a';
      if (gtype[x][y] === 2) col = '#679ab0';
      else if (ter[x][y] >= 2) col = '#a98b6a';
      else if (ter[x][y] === 1) col = '#c2a478';
      mg.fillStyle = col; mg.fillRect(mx(x),my(y),scale+0.5,scale+0.5);
    }
    return;
  }

  // The charted window: every named halt, the camp and Moses, padded.
  const campAX = absOf(CAMP.x, windowGX), campAY = absOf(CAMP.y, windowGZ);
  const mAX = absOf(state.player.x, windowGX), mAY = absOf(state.player.y, windowGZ);
  let ax0 = Math.min(campAX, mAX), ax1 = Math.max(campAX, mAX);
  let ay0 = Math.min(campAY, mAY), ay1 = Math.max(campAY, mAY);
  const include = st => {
    ax0 = Math.min(ax0, st.ax); ax1 = Math.max(ax1, st.ax);
    ay0 = Math.min(ay0, st.ay); ay1 = Math.max(ay1, st.ay);
  };
  STATIONS.forEach((st,i)=>{if(mapStationReached(i)) include(st);});
  mapRecordedPoints().forEach(include);
  if(mapPurpose==='attack') for (const camp of foeCamps){
    if (!FOES[camp.id] || !namedFoeAvailable(camp.id)) continue;
    const ax = absOf(camp.x, windowGX), ay = absOf(camp.y, windowGZ);
    ax0 = Math.min(ax0, ax); ax1 = Math.max(ax1, ax);
    ay0 = Math.min(ay0, ay); ay1 = Math.max(ay1, ay);
  }
  if(mapPurpose==='attack') for(const passage of MAP_PASSAGES){const p=mapPassagePoint(passage);if(p)include(p);}
  const selection = mapSelection;
  const selectedSite = selection?.kind === 'camp' ? state.campSites?.[selection.i]
    : selection?.kind === 'foe' ? foeCamps[selection.i] : null;
  const focus = selection?.kind === 'station' ? STATIONS[selection.i]
    : selection?.kind === 'halt' ? (window.MANNA_ROUTE?.halts||[])[selection.i]
    : selection?.kind === 'passage' ? mapPassagePoint(MAP_PASSAGES[selection.i])
    : selectedSite ? {ax:absOf(selectedSite.x,windowGX), ay:absOf(selectedSite.y,windowGZ)}
    : selection?.kind === 'camp' ? {ax:campAX,ay:campAY} : null;
  if (focus){
    ax0 = Math.min(ax0, focus.ax); ax1 = Math.max(ax1, focus.ax);
    ay0 = Math.min(ay0, focus.ay); ay1 = Math.max(ay1, focus.ay);
  }
  ax0 -= 26; ax1 += 26; ay0 -= 26; ay1 += 26;

  const worldSize=GEO_CELLS*GEO_CELL;
  let view=fitMapViewport({ax0,ax1,ay0,ay1},mw,mh,legendSpace,worldSize,focus,20,36);
  if(localMapView.zoom>1){
    const A=view.A*localMapView.zoom,spanX=mw/A,spanY=mh/A;
    const x0=Math.max(0,Math.min(worldSize-spanX,(localMapView.x??(view.x0+view.x1)/2)-spanX/2));
    const y0=Math.max(0,Math.min(worldSize-spanY,(localMapView.y??(view.y0+view.y1)/2)-spanY/2));
    view={A,x0,y0,x1:x0+spanX,y1:y0+spanY,pt:(ax,ay)=>({x:(ax-x0)*A,y:(ay-y0)*A})};
  }
  lastLocalViewport=view;updateMapZoomTools();
  const {A,pt}=view;
  const elevAt = (cx, cz) => {
    if (cx<0 || cz<0 || cx>=GEO_CELLS || cz>=GEO_CELLS) return 0;
    return ISO_ELEV[GEO_GRID[cz][cx]] ?? ISO_ELEV.D;
  };
  const {cx0,cx1,cz0,cz1}=chartVisibleCells(view,GEO_CELL,GEO_CELLS);

  // The geography, flat on the parchment: a pale wash per 100 m cell, a
  // bronze coast where land meets water, and sparse hand-cut glyphs — dune
  // ripples, hachured hills, two-face mountain peaks, oasis rings — after
  // the Bronze-Age atlas example.
  const terrainArt=drawTerrainArtwork(mg,view,mw,mh);
  for (let cz = cz0; cz <= cz1; cz++){
    for (let cx = cx0; cx <= cx1; cx++){
      if(terrainArt&&!terrainArtworkChanged(cx,cz))continue;
      const code = GEO_GRID[cz][cx];
      const a0 = cx*GEO_CELL, b0 = cz*GEO_CELL, s = GEO_CELL*A;
      const p0 = pt(a0,b0);
      mg.fillStyle = shadeMix(CARTO_WASH[code] || GEO.legend[code]?.color || CARTO_WASH.D, (isoHash(cx,cz)-.5)*.07);
      mg.fillRect(p0.x, p0.y, s+.6, s+.6);
    }
  }
  drawGeographyDetail(mg,view);

  // The lands the journey has touched keep a faint candle of gold; the rest
  // of the chart fades into shadow — what Israel has not walked, it does not
  // know. The known circle grows with every halt and pitched camp.
  const anchors = [];
  STATIONS.forEach((st,i) => { if (mapStationReached(i)) anchors.push([st.ax, st.ay]); });
  (state.campSites||[]).forEach(cs => anchors.push([absOf(cs.x, windowGX), absOf(cs.y, windowGZ)]));
  anchors.push([campAX, campAY], [mAX, mAY]);
  const cellAnchorDist = (a0, b0) => {
    let best = 1e9;
    for (const [axp, ayp] of anchors){
      const d = Math.hypot(axp-a0, ayp-b0);
      if (d < best) best = d;
    }
    return best;
  };
  const smoothstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v-a)/(b-a))); return t*t*(3-2*t); };
  for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++){
    const a0 = cx*GEO_CELL, b0 = cz*GEO_CELL;
    const d = cellAnchorDist(a0+GEO_CELL/2, b0+GEO_CELL/2);
    if (d > 40) continue;
    const e = elevAt(cx,cz);
    const pN = pt(a0,b0,e), pE = pt(a0+GEO_CELL,b0,e), pS = pt(a0+GEO_CELL,b0+GEO_CELL,e), pW = pt(a0,b0+GEO_CELL,e);
    mg.beginPath(); mg.moveTo(pN.x,pN.y); mg.lineTo(pE.x,pE.y); mg.lineTo(pS.x,pS.y); mg.lineTo(pW.x,pW.y); mg.closePath();
    if (d < 7){
      mg.fillStyle = 'rgba(232,184,74,.09)'; mg.fill();
    } else if (d > 40){
      mg.fillStyle = 'rgba(223,210,190,.62)'; mg.fill();   // unwalked land fades into the parchment
    } else {
      const veil = smoothstep(20, 38, d)*.5;
      if (veil > .02){ mg.fillStyle = `rgba(223,210,190,${veil.toFixed(3)})`; mg.fill(); }
    }
  }

  // Solid ink through recorded visits/camps only. Unreached itinerary points
  // and the future leg are not plotted, numbered, or named.
  const halts = window.MANNA_ROUTE?.halts || [];
  if(mapPurpose!=='attack'){
    const pts=mapRecordedPoints().map(p=>pt(p.ax,p.ay));
    if(pts.length>1){
      mg.lineCap='round';mg.setLineDash([]);mg.strokeStyle='rgba(140,93,50,.85)';mg.lineWidth=2.3;
      mg.beginPath();pts.forEach((q,i)=>i?mg.lineTo(q.x,q.y):mg.moveTo(q.x,q.y));mg.stroke();
    }
  }

  // Collect exactly the same disclosed locations as before, then lay every
  // marker before drawing its label. Moses and the live camp have priority.
  const markers=[];
  const add=(ax,ay,kind,i,style)=>{
    const q=pt(ax,ay,isoCellElev(ax,ay));
    const selected=mapSelection?.kind===kind&&mapSelection.i===i;
    const hovered=mapHotStop?.kind===kind&&mapHotStop.i===i;
    markers.push({...q,kind,i,selected,hovered,...style,priority:style.priority-(selected?0.4:0)});
  };
  add(mAX,mAY,'moses',-1,{symbol:'moses',color:'#53416f',label:t('Moses'),radius:10,priority:0});
  add(campAX,campAY,'camp',-1,{symbol:'camp',color:'#86591f',label:t('Camp'),radius:11,priority:0.5,d:0});
  (state.campSites||[]).forEach((cs,i)=>{
    add(absOf(cs.x,windowGX),absOf(cs.y,windowGZ),'camp',i,{symbol:'camp',color:'#79664c',label:mapSelection?.kind==='camp'&&mapSelection.i===i?t('Earlier camp'):'',radius:6.5,priority:5,d:cs.d});
  });
  if(mapPurpose!=='attack') halts.forEach((h,i)=>{
    if(!haltReached(h)||haltStationIdx(h)>=0)return;
    add(h.ax,h.ay,'halt',i,{symbol:'halt',number:h.order,color:'#28694e',label:t(h.name),radius:7.5,priority:4});
  });
  STATIONS.forEach((st,i)=>{
    if(!mapStationReached(i))return;
    add(st.ax,st.ay,'station',i,{symbol:'station',color:'#28694e',label:t(st.name),radius:8.5,priority:3});
  });
  if(mapPurpose==='attack'){
    foeCamps.forEach((c,i)=>{
      const foe=FOES[c.id];if(!foe||!namedFoeAvailable(c.id))return;
      add(absOf(c.x,windowGX),absOf(c.y,windowGZ),'foe',i,{symbol:FOE_CITY_NAME[foe.id]?'city':'foe',color:'#a13a2d',label:mapFoeShortName(foe),radius:10,priority:1});
    });
    MAP_PASSAGES.forEach((passage,i)=>{
      const site=mapPassagePoint(passage);if(!site)return;
      add(site.ax,site.ay,'passage',i,{symbol:'passage',color:'#356d8a',label:t(passage.name),radius:9.5,priority:2});
    });
  }
  const canvasWidth=c.getBoundingClientRect().width||mw;
  const textScale=typeof document==='undefined'?1:Math.min(1.25,Math.max(1,parseFloat(document.documentElement.style.getPropertyValue('--manna-text-scale'))||1));
  const markerUnit=Math.max(1,mw/canvasWidth);
  const labelScale=Math.min(canvasWidth<370?1.12:1.25,textScale);
  const cr=c.getBoundingClientRect(),tr=$('mapZoomTools').getBoundingClientRect();
  const reserved=cr.width&&tr.width?{x:(tr.left-cr.left)*mw/cr.width,y:(tr.top-cr.top)*mh/cr.height,w:tr.width*mw/cr.width,h:tr.height*mh/cr.height}:null;
  mapHotspots=paintWildernessPins(mg,markers,mw,mh,markerUnit,labelScale,reserved);

  // Compass rose after the atlas example: twin rings — the inner dashed —
  // and a four-point star whose north needle carries the accent.
  const crx = mw-46, cry = 54, crr = 21;
  mg.save(); mg.globalAlpha = .78;
  mg.strokeStyle = '#8c755d'; mg.lineWidth = 1.1;
  mg.beginPath(); mg.arc(crx,cry,crr,0,6.28); mg.stroke();
  mg.setLineDash([2,2]); mg.lineWidth = .8;
  mg.beginPath(); mg.arc(crx,cry,crr-4.5,0,6.28); mg.stroke(); mg.setLineDash([]);
  const petal = (a, fill, len, w) => {
    mg.beginPath(); mg.moveTo(crx,cry);
    mg.lineTo(crx+Math.sin(a-w)*crr*.32, cry-Math.cos(a-w)*crr*.32);
    mg.lineTo(crx+Math.sin(a)*crr*len, cry-Math.cos(a)*crr*len);
    mg.lineTo(crx+Math.sin(a+w)*crr*.32, cry-Math.cos(a+w)*crr*.32);
    mg.closePath(); mg.fillStyle = fill; mg.fill();
  };
  [Math.PI/2, Math.PI, -Math.PI/2].forEach(a => petal(a, '#8c755d', .85, .3));
  petal(0, '#b84a24', .92, .3);            // the north needle, terracotta
  mg.restore();
  mg.font = '700 10px Cinzel, Georgia, "Manna Hebrew", "Manna Arabic", serif'; mg.textAlign = 'center'; mg.fillStyle = 'rgba(122,100,80,.95)';
  mg.fillText(t('N'), crx, cry-crr-5);

  // Match the continuous Egypt chart: subtle ink frame over the geography.
  mg.strokeStyle='rgba(119,84,49,.56)';mg.lineWidth=1.3;mg.strokeRect(5,5,mw-10,mh-10);
  mg.strokeStyle='rgba(119,84,49,.25)';mg.lineWidth=.8;mg.strokeRect(9,9,mw-18,mh-18);
  // Choose a true scale bar that fits even on close camp selections.
  const metres=[1000,500,250,100,50,25].find(m=>m/25*A<=mw*.34)||25;
  const barPx=metres/25*A;
  const scaleDistance=fmtDist(metres/25);
  const scaleLabel=t('{scale} · one cell = 100 m',{scale:scaleDistance});
  const area=t('the charted lands run {x} by {y}',{x:fmtDist(view.x1-view.x0),y:fmtDist(view.y1-view.y0)});
  if(scaleInfo){scaleInfo.hidden=false;scaleInfo.textContent=t('Illustrative local game terrain')+' · '+scaleLabel+' · '+area;}
  mg.fillStyle = 'rgba(42,26,16,.8)';
  mg.fillRect(16, mh-20, barPx, 4);
  mg.fillStyle = 'rgba(42,26,16,.85)';
  mg.font = '10px Cinzel, Georgia, "Manna Hebrew", "Manna Arabic", serif'; mg.textAlign = 'left';
  const room=mw-98;
  // On narrow maps use a short scale and dimensions rather than letting the
  // two captions collide; the full descriptive values remain in the legend.
  let leftLabel=scaleLabel,rightLabel=focus?'':area;
  if(mg.measureText(leftLabel).width+mg.measureText(rightLabel).width+12>room){
    leftLabel=scaleDistance;rightLabel=focus?'':fmtDist(view.x1-view.x0)+' × '+fmtDist(view.y1-view.y0);
  }
  mg.fillText(leftLabel,16,mh-25,Math.max(30,room));
  mg.textAlign='right';
  if(rightLabel&&mg.measureText(leftLabel).width+mg.measureText(rightLabel).width+12<=room)mg.fillText(rightLabel,mw-16,mh-25);

}

/* Tap a pin: the card beneath the chart retells that place's story. */
function loreArticleHTML(key, showBack=true){
  const art = key === 'halts'
    ? { name:'The halts of Israel', scripture:'Numbers 33:1-49',
        summary:LORE.intro }
    : key.startsWith('region:') ? REGION_LORE[key.slice(7)] || null : LORE.byId[key] || null;
  if (!art) return '';
  // These four stops happened before playable wilderness travel. Their
  // references are separate links, not a new mission or a claim of a visit.
  const historical=key==='halts'||key.startsWith('region:')||['loc:rameses','loc:succoth','loc:etham','loc:pihahirot'].includes(key);
  const locale=typeof I18N==='undefined'?'en':I18N.locale;
  let book='';
  const passages=historical?art.scripture.split(';').map(part=>{
    const match=part.trim().match(/^(?:(Exodus|Numbers) )?(\d+:\d+(?:-\d+)?)$/);
    if(!match)return '';
    if(match[1])book=match[1];
    if(!book)return '';
    const ref=book+' '+match[2],label=t(book)+' '+match[2];
    const href=escapeHtml(scriptureSourceUrl(ref,locale));
    return `<a href="${href}" target="_blank" rel="noopener noreferrer" data-scripture="${ref}" data-scripture-locale="${locale}"><bdi>${label}</bdi></a>`;
  }).filter(Boolean).join(''):'';
  return `<div class="lore-article">` +
    `<div class="mi-kicker">${key.startsWith('region:')?art.scripture.replace(/\b(Exodus|Numbers)\b/g,book=>t(book)):t(art.scripture || 'The wilderness')}</div>` +
    `<h4>${t(art.name)}</h4>` +
    (art.also ? `<div class="mi-title">${t(art.also)}</div>` : '') +
    `<div class="mi-title">${t('Bible summary (not a direct quotation)')}</div>` +
    (art.summary ? `<p><b>${t(art.summary)}</b></p>` : '') +
    (art.history ? `<p>${t(art.history)}</p>` : '') +
    (passages?`<div class="mi-scripture-links"><div class="mi-title">${t('Read the Bible passages')}</div><div>${passages}</div></div>`:'') +
    (showBack?`<button class="mi-back" data-lore-back="1">${t('Back')}</button>`:'') +
  `</div>`;
}
function renderMapInfo(){
  const box = $('mapInfo');
  if (!box) return;
  if(mapSelection?.kind==='station'&&!mapStationReached(mapSelection.i)) {mapSelection=null;mapLoreOpen=null;}
  if(mapSelection?.kind==='atlas'&&!journeyAtlasRows().some(r=>r.atlasOrder-1===mapSelection.i)){mapSelection=null;mapLoreOpen=null;}
  if(mapSelection?.kind==='halt'&&!haltReached((window.MANNA_ROUTE?.halts||[])[mapSelection.i])) {mapSelection=null;mapLoreOpen=null;}
  if(mapSelection?.kind==='foe'&&mapPurpose!=='attack') {mapSelection=null;mapLoreOpen=null;}
  if (mapLoreOpen){ box.innerHTML = loreArticleHTML(mapLoreOpen); return; }
  if (mapRegion === 'overview'&&mapSelection?.kind!=='atlas'){
    box.innerHTML = `<h4>${t('From Egypt to the Wilderness')}</h4><p>${t('Follow the route from the Nile Delta through the Red Sea. Select a region to see it up close, or open the wilderness chart to revisit the stations and camps you have reached.')}</p><button type="button" class="mi-more region-more" data-lore="region:overview">${t('Read more')}</button>`;
    return;
  }
  if (mapRegion === 'route'||mapSelection?.kind==='atlas'){
    const rows=journeyAtlasRows();
    const count=journeyReachedCount();
    const row=mapSelection?.kind==='atlas'?rows.find(r=>r.atlasOrder-1===mapSelection.i):null;
    if(mapSelection?.kind==='atlas'&&!row){mapSelection=null;mapLoreOpen=null;}
    if(!row){
      box.innerHTML=`<h4>${t('{a} of {b} campaign landmarks reached',{a:count,b:journeyStationTotal()})}</h4><p>${t('Acknowledge the four prologue stops, then visit the wilderness stations in biblical order. The Red Sea Shore tutorial is not counted twice.')}</p><p>${t('Select a marker or a station to see its progress.')}</p>`;
      return;
    }
    if(row.historical){
      const key='loc:'+row.historyId, article=LORE.byId[key];
      box.innerHTML=(article?loreArticleHTML(key,false):`<h4>${t(row.name)}</h4><p>${t(row.halt?.summary||'')}</p>`)+
        `<div class="mi-visit">${t(row.reached?'Historical journey completed':'Acknowledge this historical stop and continue the journey.')}</div>`;
      return;
    }
    const st=row.stationIndex>=0?STATIONS[row.stationIndex]:null;
    const lore=row.halt&&LORE.byId['loc:'+row.halt.id]?'loc:'+row.halt.id:null;
    const status=t(journeyAtlasStatus(row));
    const locale=typeof I18N==='undefined'?'en':I18N.locale;
    const ref=row.scripture||'Numbers 33:1-49';
    const refUrl=escapeHtml(scriptureSourceUrl(ref,locale));
    const reading=`<div class="mi-scripture-links"><div class="mi-title">${t('Read the Bible passages')}</div><div><a href="${refUrl}" target="_blank" rel="noopener noreferrer" data-scripture="${ref}" data-scripture-locale="${locale}"><bdi>${t('Numbers')} ${ref.split(' ')[1]}</bdi></a></div></div>`;
    box.innerHTML=`<div class="mi-kicker">${t(ref)} · ${row.atlasOrder}/42</div><h4>${t(row.name)}</h4><div class="mi-title">${status}</div>`+
      (row.reached?(st&&mapStationReached(row.stationIndex)?`<p>${t(st.text)}</p><div class="mi-visit">${t('Reached · {when}',{when:isoVisitText(state.stationVisits?.[st.id]?.d)})}</div>`:row.halt?.summary?`<p>${t(row.halt.summary)}</p>`:'')+
        (lore?`<button class="mi-more" data-lore="${lore}">${t('Read more')}</button>`:''):
        `<p>${t(row.tracked?'This location appears in the story but has not been visited in your journey.':'Itinerary only — not a separately tracked game location.')}</p>`+(row.halt?.summary?`<p>${t(row.halt.summary)}</p>`:'')+(lore?`<button class="mi-more" data-lore="${lore}">${t('Read more')}</button>`:''))+reading;
    return;
  }
  if (mapRegion !== 'wilderness' && mapRegion !== 'route'){
    const region = MAP_REGIONS[mapRegion];
    box.innerHTML = `<div class="mi-kicker">${t(region.scripture)}</div><h4>${t(region.name)}</h4><div class="mi-title">${t(region.subtitle)}</div><p>${t(region.text)}</p><div class="mi-visit">${t('Earlier in the journey')}</div><button type="button" class="mi-more region-more" data-lore="region:${mapRegion}">${t('Read more')}</button>`;
    return;
  }
  if (!mapSelection && mapPurpose === 'attack'){
    box.innerHTML = foeCamps.some(camp => FOES[camp.id])
      ? `<h4>${t('Choose a location')}</h4><p>${t('Red tents mark foe camps, red battlements mark fortified cities, and blue markers show places where Israel seeks passage. Ask Moses to inquire before sending troops.')}</p>`
      : `<h4>${t('No attack targets available')}</h4><p>${t('Continue the journey to discover foe camps and fortified cities. You can seek counsel at blue passage markers when they appear.')}</p>`;
    return;
  }
  if (!mapSelection){
    box.innerHTML = `<span class="mi-hint">${state.visited.size ? t('Tap a visited station or the camp — {a} of {b} stations reached.', { a: journeyReachedCount(), b: journeyStationTotal() }) : t('Follow the pillar to the first station; its story will gather here.')}</span>`;
    return;
  }
  if (mapSelection.kind === 'passage'){
    const passage = MAP_PASSAGES[mapSelection.i];
    const answered = mapPassageInquiry === mapSelection.i;
    box.innerHTML = `<div class="mi-kicker">${t('Passage · {ref}', { ref: t(passage.scripture) })}</div><h4>${t(passage.name)}</h4><p>${t(passage.text)}</p>` +
      (answered ? `<p id="mapPassageCounsel" tabindex="-1"><b>${t('Moses’ counsel')}</b> · ${t(passage.counsel)}</p>`
        : `<button class="mi-action" id="mapInquirePassage">${t('Inquire')}</button>`);
    return;
  }
  if (mapSelection.kind === 'foe'){
    const c = foeCamps[mapSelection.i];
    if (!c){ mapSelection = null; return renderMapInfo(); }
    const foe = FOES[c.id];
    if (!foe || !namedFoeAvailable(c.id)){ mapSelection = null; return renderMapInfo(); }
    const army = armySize();
    const inquired=mapFoeInquiry===c.id;
    const lore=loreKeyFor(mapSelection);
    box.innerHTML =
      `<div class="mi-kicker">${foe.practice ? escapeHtml(t(foe.stationName))+' · '+escapeHtml(t(foe.scripture)) : escapeHtml(t(foe.scripture))}</div>` +
      `<h4>${escapeHtml(mapFoeShortName(foe))}</h4>` +
      `<div class="mi-force"><div class="mi-force-row"><span>${t('Assigned')} <b>${companyHostLabel(army)}</b></span><span>${t('Needed')} <b>${companyHostLabel(Math.ceil(foe.required/100)*100)}</b></span></div><progress max="${foe.required}" value="${Math.min(army,foe.required)}" aria-label="${escapeHtml(t('Assigned attack host'))}"></progress></div>` +
      (inquired
        ? `<p id="mapFoeCounsel" tabindex="-1"><b>${t('Moses’ counsel')}</b> · ${foe.practice ? t('This is a hostile raider outpost. You may send a small host.') : t(ATTACK_COUNSEL[foe.id])}</p>` +
          `<div class="mi-actions"><button class="mi-action" id="mapDeploy" title="${escapeHtml(t('Deploy recommended host'))}" aria-label="${escapeHtml(t('Deploy recommended host'))}" aria-describedby="mapFoeCounsel" ${army > 0 ? '' : 'disabled'}>${t('Deploy army')}</button><button class="mi-more" id="mapWarCounsel" aria-describedby="mapFoeCounsel">${t('Choose troops')}</button></div>`
        : `<button class="mi-action" id="mapInquireFoe">${t('Ask Moses to inquire')}</button>`) +
      (army<=0?`<p>${t('Assign enough Watch crews in the morning to form at least one clan.')}</p>`:'') +
      (sabbathAttackRestricted(foe)?`<p class="mi-warning"><b>${t('Sabbath warning')}</b> · ${t('A voluntary attack on the Sabbath costs up to 20 morale and 12 health points per tribe and causes illness in up to 4 additional camp members. Defending the camp remains permitted.')}</p>`:'') +
      `<details class="map-disclosure mi-encounter-details"><summary>${t('Encounter details')}</summary><p>${t(foe.text)}</p><p><b>${t('If won')}</b> · ${t('{f} flocks · {s} silver',{f:foe.spoils.livestock,s:foe.spoils.silver})}</p>` +
      (lore ? `<button type="button" class="mi-more mi-lore" data-lore="${lore}">${t('Read more')}</button>` : '') + '</details>';
    return;
  }
  if (mapSelection.kind === 'halt'){
    const h = (window.MANNA_ROUTE?.halts || [])[mapSelection.i];
    if (!h){ mapSelection = null; return renderMapInfo(); }
    const reached = haltReached(h);
    box.innerHTML =
      `<div class="mi-kicker">${t('Halt {n} of the march', { n: h.order })}${h.region ? ' · '+t(h.region) : ''}</div>` +
      `<h4>${t(h.name)}</h4>` +
      (h.summary ? `<p>${t(h.summary)}</p>` : '') +
      `<div class="mi-visit">${reached ? t('Reached · Israel has encamped here') : t('Still ahead on the march')}</div>` +
      (LORE.byId['loc:'+h.id] ? `<button class="mi-more" data-lore="loc:${h.id}">${t('Read more')}</button>` : '');
    return;
  }
  if (mapSelection.kind === 'station'){
    const i = mapSelection.i, st = STATIONS[i];
    if (!st){ mapSelection = null; return renderMapInfo(); }
    const active = state.stationIndex === i;
    const halt = (state.routeLog||[]).indexOf(st.id);
    const when = isoVisitText((state.stationVisits||{})[st.id]?.d);
    const chips = st.blessing
      ? Object.entries(st.blessing).map(([k,v]) => `<span class="mi-chip"><b>${t(BLESSING_NAMES[k]||k)}</b> +${v}</span>`).join('')
      : '';
    box.innerHTML =
      `<div class="mi-kicker">${t(st.scripture)}${halt >= 0 ? t(' · halt {n} of the journey', { n: halt+1 }) : ''}</div>` +
      `<h4>${t(st.name)}</h4>` +
      `<div class="mi-title">${t(st.title)}</div>` +
      `<p>${t(st.text)}</p>` +
      (st.trial ? `<p class="mi-trial">${t('The trial: {x}', { x: t(st.trial) })}</p>` : '') +
      (chips ? `<div class="mi-chips">${chips}</div>` : '') +
      (loreKeyFor(mapSelection) ? `<button class="mi-more" data-lore="${loreKeyFor(mapSelection)}">${t('Read more')}</button>` : '') +
      `<div class="mi-visit">${active ? t('The pillar of cloud stands here now') : t('Reached · {when}', { when })}</div>`;
  } else if (mapSelection.i >= 0){
    box.innerHTML =
      `<div class="mi-kicker">${t('A halt of Israel')}</div><h4>${t('An earlier camp')}</h4>` +
      `<div class="mi-visit">${t('Pitched · {when}', { when: isoVisitText(mapSelection.d) })}</div>` +
      (loreKeyFor(mapSelection) ? `<button class="mi-more" data-lore="${loreKeyFor(mapSelection)}">${t('Read more')}</button>` : '');
  } else {
    const souls = TRIBES.reduce((s,t) => s + ((state.tribeStats[t.name]||{}).population || t.population), 0);
    const flocks = totalLivestock();
    box.innerHTML =
      `<div class="mi-kicker">${t('A halt of Israel')}</div>` +
      `<h4>${t('The camp of the Twelve Tribes')}</h4>` +
      `<p>${t('The tents stand pitched, the flocks penned, the watch set from the towers. From here the pillar leads the people on.')}</p>` +
      `<div class="mi-chips"><span class="mi-chip"><b>${t(censusPopulationLabel())}</b> ${censusPopulationText(souls)}</span>` +
      `<span class="mi-chip"><b>${t('Flocks')}</b> ${Math.round(flocks).toLocaleString()}</span>` +
      `<span class="mi-chip"><b>${foodLabel()}</b> ${Math.floor(state.manna)}</span>` +
      `<span class="mi-chip"><b>${t('Water')}</b> ${Math.round(state.campWater)}</span></div>` +
      `<button class="mi-more" data-lore="halts">${t('Read more')}</button>` +
      `<div class="mi-visit">${t('The camp rests here now')}</div>`;
  }
}

$('mapCanvas').addEventListener('click', e => {
  if(mapSuppressClick){mapSuppressClick=false;return;}
  const best=mapHotspotAt(e);
  if (!best) return;
  if(best.kind==='moses'){showMapTooltip(best);return;}
  if (best.region) selectMapRegion(best.region);
  else selectMapRegion(mapRegion, true, {kind:best.kind,i:best.i,d:best.d});
});

window.addEventListener('resize', () => { if (state.mode==='map') requestAnimationFrame(drawMap); });

/* Minimise/maximise the survival and gathered-today cards together: the chevron folds the details away
   and, when open, they scroll inside a bounded column. The choice survives
   reloads (localStorage, like the key bindings). */
(function wireHudCollapse(){
  const panel = document.getElementById('hudPanel');
  const btn = document.getElementById('hudCollapse');
  if (!panel || !btn) return;
  const KEY = 'manna-hud-collapsed-v1';
  let min = matchMedia('(max-width:820px)').matches;
  try { const saved=localStorage.getItem(KEY); if(saved!==null)min=saved==='1'; } catch (_) {}
  const apply = () => {
    panel.classList.toggle('is-min', min);
    btn.setAttribute('aria-expanded', String(!min));
    const key=min?'Show survival and collection details':'Minimise survival and collection details';
    btn.dataset.i18nTitle=key;btn.dataset.i18nAria=key;
    btn.title=t(key);
    btn.setAttribute('aria-label', btn.title);
  };
  btn.addEventListener('click', () => {
    min = !min;
    try { localStorage.setItem(KEY, min ? '1' : '0'); } catch (_) {}
    apply();
    playSfx('click', 0.12);
  });
  apply();
})();

/* Resolve inquiries on the map before sending the host. */
$('mapInfo').addEventListener('click', e => {
  const more = e.target.closest('[data-lore]');
  if (more){
    mapLoreOpen = more.dataset.lore;renderMapInfo();
    if(mapLoreOpen){
      const heading=$('mapInfo').querySelector('.lore-article h4');
      if(heading){heading.tabIndex=-1;heading.focus();}
    }
    return;
  }
  if (e.target.closest('[data-lore-back]')){
    const previous=mapLoreOpen;mapLoreOpen=null;renderMapInfo();
    if(previous){const link=$('mapInfo').querySelector('[data-lore]');const details=link?.closest('details');if(details)details.open=true;link?.focus({preventScroll:true});}
    return;
  }
  if (e.target.closest('#mapInquirePassage') && mapSelection?.kind === 'passage'){
    mapPassageInquiry = mapSelection.i;
    renderMapInfo();
    $('mapPassageCounsel').focus();
    return;
  }
  const action = e.target.closest('#mapWarCounsel, #mapInquireFoe, #mapDeploy');
  if (!action) return;
  const camp = mapSelection?.kind === 'foe' ? foeCamps[mapSelection.i] : null;
  if (!camp) return;
  if (action.id === 'mapInquireFoe'){
    mapFoeInquiry = camp.id;
    renderMapInfo();
    const deploy=$('mapDeploy');(deploy&&!deploy.disabled?deploy:$('mapWarCounsel'))?.focus({preventScroll:true});
    return;
  }
  if (mapFoeInquiry !== camp.id) return;
  mapLoreOpen = null;
  closeMap();
  if (action.id === 'mapDeploy') deployRecommendedHost(camp);
  else openBattle(camp, true);
});
function marchHostTo(camp){
  try {
    for (let a = 0; a < 12; a++){
      const ang = a/12*Math.PI*2;
      const x = camp.x + Math.cos(ang)*7, y = camp.y + Math.sin(ang)*7;
      if (x > 3 && y > 3 && x < N-4 && y < N-4 && !blocked(Math.floor(x), Math.floor(y))){
        state.player.x = x; state.player.y = y;
        state.player.tx = null; state.player.ty = null; state.player.moving = false;
        state.keys = {};
        camX = x - CAMP.x; camY = y - CAMP.y;
        say(t('The host moves out and stands before the foe\u2019s tents.'));
        return;
      }
    }
  } catch (_) {}
}

