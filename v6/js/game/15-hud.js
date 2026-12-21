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
    const d = Math.hypot(st.ax-ax, st.ay-ay) - .5;   // stations win ties
    if (d < bd){ bd = d; best = st.name; }
  }
  return bd <= 10 ? best : '';
}
function updateHud(force){
  const now = performance.now();
  if (!force && now - state.lastHud < 110) return;
  state.lastHud = now;

  const quota = state.day % 7 === 6 ? dailyQuota()*2 : dailyQuota();
  const remaining = Math.max(0, Math.ceil((24 - state.hour) / 24 * DAY_LENGTH / Math.max(1, state.speed)));
  $('hudManna').textContent = state.manna;
  $('hudQuota').textContent = state.day % 7 === 0 ? 'Sabbath' : quota;
  $('hudYear').textContent = yearOfMonth();
  $('hudMonth').textContent = monthOfYear();
  $('hudDay').textContent = dayOfMonth();
  $('hudClock').textContent = remaining + 's ' + t('to dusk');   // screen-reader only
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
    clockWrap.title = t(state.day % 7 === 6 ? 'Time to dusk — double manna falls tonight' : 'Time to dusk — the day of gathering is ending');
    if (remaining <= 15) clockWrap.setAttribute('data-urgent','');
    else clockWrap.removeAttribute('data-urgent');
  }
  $('hudSilver').textContent = state.silver;
  const cw = $('hudCampWater');
  cw.textContent = Math.round(state.campWater);
  cw.style.color = state.campWater < 18 ? '#e0584a' : '';
  cw.style.fontWeight = state.campWater < 18 ? '700' : '';

  const s = currentStation();
  if (s){
    $('stationName').textContent = s.name;
    const d = dist(state.player, s);
    const dx = s.x - state.player.x;
    const dy = s.y - state.player.y;
    const bearing = Math.atan2(dx, -dy) - settledYaw();
    const degrees = (bearing * 180 / Math.PI + 360) % 360;
    const dirs = ['N','NE','E','SE','S','SW','W','NW'];
    const cardinal = dirs[Math.round(degrees/45) % 8];
    const req = stationRequirements();
    // Show only what the player must act on: distance near, requirements in range.
    if (d < 4) $('stationMeta').textContent = t('Needs {m} manna · {w} water · {f}% faith', { m: req.manna, w: req.water, f: req.faith });
    else if (d < 10) $('stationMeta').textContent = t('{dist} {dir} · needs {m} manna / {w} water / {f}% faith', { dist: fmtDist(d), dir: t(cardinal), m: req.manna, w: req.water, f: req.faith });
    else $('stationMeta').textContent = `${fmtDist(d)} ${t(cardinal)}`;
    $('compassCardinal').textContent = t(cardinal);
    $('compassArrow').style.transform = `rotate(${degrees}deg)`;
  } else {
    $('stationName').textContent = t('The Promised Land');
    $('stationMeta').textContent = t('All eight stations are behind you.');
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
  const dt2 = state.dayTracking || { manna:0, water:0, wood:0, stone:0 };
  $('dhManna').textContent = dt2.manna;
  $('dhWater').textContent = dt2.water;
  const dhWood = $('dhWood'); if (dhWood) dhWood.textContent = dt2.wood;
  const dhStone = $('dhStone'); if (dhStone) dhStone.textContent = dt2.stone;
  /* Stack the left rail under the survival card. */
  stackDailyHud();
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
  $('rQuota').textContent = state.day % 7 === 0 ? 'Sabbath' : quota;
  const order = orderInfo();
  state.order = order.label;
  $('rSouls').textContent = totalPopulation().toLocaleString();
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
  const geography = mapRegion === 'wilderness' || mapRegion === 'route';
  const key = geography ? `${mapRegion}:${!!GEO}` : mapRegion;
  if (key === mapLegendKey) return;
  const entries = geography
    ? Object.entries(GEO?.legend || {}).map(([code,e]) => ({ ...e, color: CARTO_WASH[code] || e.color }))
    : ATLAS_LEGENDS[mapRegion].map(([kind,name]) => ({name,color:ATLAS_COLORS[kind]}));
  terrain.innerHTML = entries.map(entry =>
    `<li title="${entry.note || ''}"><i style="background:${entry.color}"></i>${entry.name}</li>`).join('');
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
const ISO_WATER = .8;                 // codes at or below this depth sit at sea level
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
let mapRegion = 'route';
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
  if (i < 0 || (!state.visited.has(i) && i !== state.stationIndex)) return null;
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
const ATLAS_SIZE = 28;
const crossingPath = u => 13.5 + Math.sin(u/5)*1.35;
const nileChannel = u => 8 + Math.sin(u/5)*1.8 + u*.09;

function atlasCell(region,u,v){
  const variation = isoHash(u,v);
  if (region === 'egypt'){
    const river = Math.abs(v-nileChannel(u));
    if (river < 2.15) return ['water',.1];
    if (river < 2.85 || (u > 4 && u < 22 && u%8 === 5 && river < 8)) return ['shallows',.2];
    if (river < 3.7) return ['reeds',.65];
    if (river < 8 && !(u >= 7 && u <= 15 && v >= 13 && v <= 18)) return ['fields',.78];
    return river > 12 && variation > .35 ? ['dunes',1+variation*.8] : ['desert',.85+variation*.35];
  }
  if (region === 'crossing'){
    const distance = Math.abs(v-crossingPath(u));
    const coast = 3 + Math.sin(v*.4)*1.3;
    if (u > coast && u < ATLAS_SIZE-coast-1){
      if (distance < 1.55) return ['shore',.36];
      if (distance < 2.7) return ['shallows',1.7+variation*.85];
      return ['water',.07];
    }
    if (distance > 5 && variation > .33) return ['rock',1.35+variation*1.8];
    return [distance < 2 ? 'shore' : 'desert',.56+variation*.37];
  }
  const mountain = Math.max(0,4-Math.hypot(u-12,v-10)*.5);
  if (v > 23+Math.sin(u/4)*2) return ['water',.1];
  if (mountain > 1.2) return ['rock',mountain];
  return u > 18 && v < 15 ? ['fields',.9] : ['desert',.75+variation*.5];
}

function drawAtlasLandmark(ctx, region, x, y, scale, detailed=false){
  /* Flat cartographic chart after the map_04 atlas: parchment washes, ink
     glyphs and a bronze coast — no raised relief. */
  const pt = (u,v) => [x+u*scale, y+v*scale];
  const cell = u => u;
  const kindAt = (u,v) => u < 0 || v < 0 || u >= ATLAS_SIZE || v >= ATLAS_SIZE
    ? 'desert' : atlasCell(region,u,v)[0];
  const buildings = region === 'egypt' ? [[8,14,2.4,1.7],[10,16,2.2,1.5],[8,17,1.2,1.25],
    [12,14,1.3,1.3],[13.5,15,1.1,1],[14,17,1.35,1.3],[20,17,1.2,1.05],[21.5,18,1.4,1.2]] : [];
  const isWater = k => k === 'water' || k === 'shallows';
  // The washes.
  for (let v=0; v<ATLAS_SIZE; v++){
    for (let u=0; u<ATLAS_SIZE; u++){
      const kind = kindAt(u,v);
      const [px,py] = pt(u,v);
      ctx.fillStyle = shadeMix(ATLAS_COLORS[kind],(isoHash(u,v)-.5)*.08);
      ctx.fillRect(px,py,scale+.6,scale+.6);
    }
  }
  // The coast: ink on every land/water edge.
  ctx.strokeStyle = '#8c755d'; ctx.lineWidth = Math.max(.9, scale*.09); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let v=0; v<ATLAS_SIZE; v++){
    for (let u=0; u<ATLAS_SIZE; u++){
      const wet = isWater(kindAt(u,v));
      const [px,py] = pt(u,v);
      const edge = (x1,y1,x2,y2,nu,nv) => {
        if (wet === isWater(kindAt(nu,nv))) return;
        ctx.moveTo(px+x1,py+y1); ctx.lineTo(px+x2,py+y2);
      };
      edge(0,0,scale,0, u,v-1); edge(scale,0,scale,scale, u+1,v);
      edge(scale,scale,0,scale, u,v+1); edge(0,scale,0,0, u-1,v);
    }
  }
  ctx.stroke();
  // The glyphs.
  for (let v=0; v<ATLAS_SIZE; v++){
    for (let u=0; u<ATLAS_SIZE; u++){
      const kind = kindAt(u,v);
      const texture = isoHash(u*3+1,v*5+2);
      if (texture > .62) continue;
      const [px,py] = pt(u+.5,v+.5);
      if (kind === 'fields' && region === 'egypt'){
        ctx.strokeStyle = 'rgba(122,144,86,.55)'; ctx.lineWidth = .65;
        ctx.beginPath();
        for (const row of [.22,.52,.82]){ ctx.moveTo(px-scale*.4,py+(row-.5)*scale); ctx.lineTo(px+scale*.4,py+(row-.5)*scale); }
        ctx.stroke();
      } else if (kind === 'water' || kind === 'shallows'){
        ctx.strokeStyle = kind === 'shallows' ? 'rgba(90,120,116,.5)' : 'rgba(150,172,168,.7)'; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(px-scale*.2,py); ctx.quadraticCurveTo(px-scale*.1,py-scale*.08,px,py);
        ctx.quadraticCurveTo(px+scale*.1,py+scale*.08,px+scale*.2,py); ctx.stroke();
      } else if (kind === 'reeds'){
        ctx.fillStyle = 'rgba(101,124,83,.55)';
        ctx.beginPath(); ctx.arc(px,py,scale*.09,0,6.28); ctx.arc(px+scale*.14,py+scale*.08,scale*.06,0,6.28); ctx.fill();
      } else if (kind === 'rock'){
        const mw2 = scale*.42, mh2 = scale*.36;
        ctx.fillStyle = 'rgba(155,127,100,.85)';
        ctx.beginPath(); ctx.moveTo(px,py-mh2); ctx.lineTo(px-mw2,py+mh2*.45); ctx.lineTo(px,py+mh2*.45); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(110,86,65,.78)';
        ctx.beginPath(); ctx.moveTo(px,py-mh2); ctx.lineTo(px+mw2,py+mh2*.45); ctx.lineTo(px,py+mh2*.45); ctx.closePath(); ctx.fill();
      } else if (kind === 'dunes'){
        ctx.strokeStyle = 'rgba(176,139,99,.66)'; ctx.lineWidth = 1.05; ctx.lineCap = 'round';
        const w = scale*.36;
        ctx.beginPath(); ctx.moveTo(px-w,py-w*.3); ctx.quadraticCurveTo(px-w*.45,py-w*.72,px,py-w*.3);
        ctx.quadraticCurveTo(px+w*.45,py-w*.72,px+w,py-w*.3); ctx.stroke();
      }
    }
  }
  // Settlements: flat inked squares, not blocks.
  for (const [a,b,w,d] of buildings){
    const [px,py] = pt(a,b);
    ctx.fillStyle = ATLAS_COLORS.buildings; ctx.strokeStyle = 'rgba(42,26,16,.7)'; ctx.lineWidth = .8;
    ctx.fillRect(px,py,w*scale,d*scale); ctx.strokeRect(px,py,w*scale,d*scale);
  }

  const labels = region === 'egypt' ? [[9,15,'Rameses'],[21,18,'Succoth'],[16,7,'Nile Delta']]
    : [[2,14,'Egyptian shore'],[13,14,'Dry crossing'],[26,12,'Far shore']];
  if (region === 'crossing'){
    ctx.setLineDash([3,3]);
    const route = Array.from({length:49},(_,i) => {
      const u = 2+i*.5,v = crossingPath(u)+.5;
      return [u,v];
    });
    ctx.strokeStyle = ATLAS_COLORS.path; ctx.lineWidth = 1.6; ctx.beginPath();
    route.forEach(([u,v],i) => { const [px,py] = pt(u,v); i ? ctx.lineTo(px,py) : ctx.moveTo(px,py); });
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (region === 'egypt'){
    ctx.setLineDash([3,3]);
    ctx.strokeStyle = ATLAS_COLORS.path; ctx.lineWidth = 1.5; ctx.beginPath();
    [[9,18],[13,20],[17,20],[21,19]].forEach(([u,v],i) => { const [px,py] = pt(u,v); i ? ctx.lineTo(px,py) : ctx.moveTo(px,py); });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (!detailed) return;
  ctx.font = '700 11px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  labels.forEach(([u,v,label]) => {
    const [px,py] = pt(u,v);
    ctx.fillStyle = '#8c5d32'; ctx.strokeStyle = '#f5ddaa'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(px,py,3,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeText(label,px,py-8);
    ctx.fillStyle = '#352417'; ctx.fillText(label,px,py-8);
  });
}

function drawAtlas(ctx,w,h){
  const left = w*.26, available = w-left;
  ctx.textAlign = 'center';
  if (mapRegion !== 'overview'){
    const center = left+available/2;
    drawAtlasLandmark(ctx,mapRegion,center,h*.16,(available-40)/(2*ATLAS_SIZE),true);
    ctx.fillStyle = '#382416'; ctx.font = '600 22px Cinzel, Georgia, serif';
    ctx.fillText(MAP_REGIONS[mapRegion].name,center,h*.83);
    ctx.font = '12px Cinzel, Georgia, serif';
    ctx.fillText('Illustrated region · schematic',center,h*.89);
    return;
  }

  const regions = Object.keys(MAP_REGIONS);
  const positions = [[left+available*.16,h*.26],[left+available*.50,h*.44],[left+available*.84,h*.26]];
  ctx.setLineDash([4,4]);
  ctx.beginPath();
  positions.forEach(([x,y],i) => {
    if (i) ctx.lineTo(x,y+42);
    else ctx.moveTo(x,y+42);
  });
  ctx.strokeStyle = ATLAS_COLORS.path; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  regions.forEach((region,i) => {
    const [x,y] = positions[i];
    drawAtlasLandmark(ctx,region,x,y,available/(7*ATLAS_SIZE));
    ctx.fillStyle = '#382416'; ctx.font = '700 13px Cinzel, Georgia, serif';
    ctx.fillText(MAP_REGIONS[region].name,x,y+available/7+22);
    mapHotspots.push({x,y:y+46,r:72,region});
  });
  ctx.fillStyle = '#594027'; ctx.font = '13px Cinzel, Georgia, serif';
  ctx.fillText('Route overview · schematic',left+available/2,h*.91);
}

function renderMapNavigation(){
  $('mapRegions').querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.region === mapRegion));
  });
  const local = mapRegion === 'wilderness';
  const route = mapRegion === 'route';
  $('mapRouteLegend').hidden = !route;
  $('mapRouteStations').hidden = !route;
  if (route) renderJourneyStations($('mapStationList'),true,mapSelection?.i);
  $('mapLegend').hidden = false;
  $('mapLegendMarkers').hidden = !local;
  $('mapLegendWarMarkers').hidden = !local;
  $('mapCanvas').setAttribute('aria-label', local ? t('Wilderness relief map')
    : route ? t('Wilderness route and station progress')
    : mapRegion === 'overview' ? t('Isometric route from Egypt to the Red Sea Crossing and the Wilderness')
    : t('Isometric view of {name}', { name: MAP_REGIONS[mapRegion].name }));
  const list = $('mapStopList');
  if (!local){ $('mapStopsLabel').hidden = true; return; }
  $('mapStopsLabel').hidden = false;
  const attack = mapPurpose === 'attack';
  $('mapStopsTitle').textContent = t(attack ? 'Foes and passage' : 'Places you have reached');
  const items = [];
  if (!attack){
    items.push({key:'camp:-1', name:'The camp of Israel', tag:'camp'});
    STATIONS.forEach((station,i) => {
      if (state.visited.has(i) || i === state.stationIndex){
        items.push({key:`station:${i}`, name:station.name, tag: i === state.stationIndex ? 'pillar' : 'reached'});
      }
    });
    (state.campSites || []).forEach((camp,i) => {
      items.push({key:`camp:${i}`, name:`Earlier camp`, tag:isoVisitText(camp.d)});
    });
  }
  foeCamps.forEach((camp,i) => {
    const foe = FOES[camp.id];
    if (foe) items.push({key:`foe:${i}`, name:foeTargetName(foe), tag:FOE_CITY_NAME[foe.id] ? 'city' : 'foe camp'});
  });
  if (attack) MAP_PASSAGES.forEach((passage,i) => {
    if (mapPassagePoint(passage)) items.push({key:`passage:${i}`, name:passage.name, tag:'passage'});
  });
  const selKey = mapSelection ? `${mapSelection.kind}:${mapSelection.i}` : '';
  list.innerHTML = items.map(it =>
    `<button type="button" class="map-stop${it.key === selKey ? ' sel' : ''}" data-stop="${it.key}" aria-selected="${it.key === selKey}">` +
      `<b>${it.name}</b><small>${it.tag}</small>` +
      (loreKeyFor(stopSelection(it.key)) ? '<i class="map-stop-more">read more</i>' : '') +
    `</button>`).join('') || '<p class="mi-hint">Nothing marked here yet.</p>';
  const sel = list.querySelector('.map-stop.sel');
  if (sel) sel.scrollIntoView({block:'nearest'});
}

function selectMapRegion(region, sound=true, selection=null){
  mapRegion = region;
  mapSelection = selection;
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
  selectMapRegion('route', true, {kind:'station',i});
  $('mapStationList').querySelector(`[data-route-station="${i}"]`)?.focus();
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
$('mapCanvas').addEventListener('pointermove', event => {
  if (mapPurpose !== 'attack' && mapRegion !== 'wilderness') return;
  const c = $('mapCanvas'), r = c.getBoundingClientRect();
  const x = (event.clientX - r.left) * (c.width/Math.max(1, r.width));
  const y = (event.clientY - r.top) * (c.height/Math.max(1, r.height));
  let best = null, bd = 1e9;
  for (const h of mapHotspots){
    if (!h.kind) continue;
    const d = Math.hypot(h.x-x, h.y-y);
    if (d < h.r+6 && d < bd){ bd = d; best = h; }
  }
  const key = best ? `${best.kind}:${best.i}` : '';
  const list = $('mapStopList');
  list.querySelectorAll('.map-stop').forEach(b => b.classList.toggle('hov', b.dataset.stop === key));
  c.style.cursor = best ? 'pointer' : '';
});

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
  if (!d) return 'an earlier halt';
  return `Year ${yearOfMonth(d)} · ${monthName(d)} · day ${dayOfMonth(d)}`;
}
/* Names are laid around their pins so nothing overlaps: each candidate spot
   is measured against the labels and markers already placed, and the first
   clear one wins. block() reserves space for a pin or dot itself. */
function isoLabelPlacer(mg){
  const placed = [];
  const hits = (rx, ry, w, h) => placed.some(r => rx < r.x2 && r.x1 < rx+w && ry < r.y2 && r.y1 < ry+h);
  return {
    block(x, y, w, h){ placed.push({ x1:x, y1:y, x2:x+w, y2:y+h }); },
    place(x, y, text, bold){
      mg.font = (bold ? '600 9.5px' : '600 9px') + ' Cinzel, Georgia, serif';
      const w = mg.measureText(text).width + 4, h = 11;
      const tries = [
        { dx:  7, dy: -15, al: 'left'  }, { dx:  7, dy:  1, al: 'left'  },
        { dx: -7, dy: -15, al: 'right' }, { dx: -7, dy:  1, al: 'right' },
        { dx:  0, dy: -23, al: 'center'}, { dx:  0, dy:  7, al: 'center'},
        { dx:  0, dy: -34, al: 'center'}
      ];
      for (const t of tries){
        const rx = t.al === 'left' ? x+t.dx : t.al === 'right' ? x+t.dx-w : x-w/2;
        const ry = y+t.dy-h+3;
        if (hits(rx, ry, w, h)) continue;
        placed.push({ x1:rx, y1:ry, x2:rx+w, y2:ry+h });
        mg.textAlign = t.al;
        mg.fillText(text, x+t.dx, y+t.dy);
        return true;
      }
      return false;
    }
  };
}
function isoCellElev(ax, ay){
  const cx = Math.floor(ax/GEO_CELL), cz = Math.floor(ay/GEO_CELL);
  if (cx<0 || cz<0 || cx>=GEO_CELLS || cz>=GEO_CELLS) return 0;
  return ISO_ELEV[GEO_GRID[cz]?.[cx]] ?? ISO_ELEV.D;
}
/* Window-local tiles -> absolute world tiles. */
const absOf = (v, w) => v + w*GSIZE;
/* March-progress helpers shared by the chart and its info cards: a halt is
   reached when its station has been visited, it is the pillar's current
   goal, or the camp has pitched within a Sabbath day's walk of it. */
function haltStationIdx(h){ return h.station ? STATIONS.findIndex(s => s.id === h.station) : -1; }
function haltReached(h){
  const si = haltStationIdx(h);
  if (si >= 0 && (state.visited.has(si) || state.stationIndex === si)) return true;
  if (Math.hypot(h.ax-(CAMP.x+windowGX*GSIZE), h.ay-(CAMP.y+windowGZ*GSIZE)) < 12) return true;
  return (state.campSites||[]).some(cs => Math.hypot(h.ax-(cs.x+windowGX*GSIZE), h.ay-(cs.y+windowGZ*GSIZE)) < 12);
}
function routeReachedOrder(){
  return ((window.MANNA_ROUTE && MANNA_ROUTE.halts) || []).reduce((max,h) => Math.max(max, haltReached(h) ? h.order : 0), 0);
}

function drawMap(){
  const c = $('mapCanvas');
  const mg = c.getContext('2d');
  const mw = c.width, mh = c.height;
  buildMapLegend();
  if (mapRegion === 'route'){
    mapHotspots = renderJourneyMap(c,mw*.26,mapSelection?.i);
    return;
  }
  mg.clearRect(0,0,mw,mh);
  mapHotspots = [];

  // Parchment ground.
  const bg = mg.createLinearGradient(0,0,0,mh);
  bg.addColorStop(0,'#d8bd8a'); bg.addColorStop(1,'#b9955e');
  mg.fillStyle = bg; mg.fillRect(0,0,mw,mh);
  mg.fillStyle = 'rgba(120,80,40,.07)';
  for (let i=0;i<520;i++) mg.fillRect((i*97)%mw, (i*53)%mh, 1.3, 1.3);

  if (mapRegion !== 'wilderness'){
    drawAtlas(mg, mw, mh);
    return;
  }

  const legendSpace = mw * .26;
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
  STATIONS.forEach(st => {
    ax0 = Math.min(ax0, st.ax); ax1 = Math.max(ax1, st.ax);
    ay0 = Math.min(ay0, st.ay); ay1 = Math.max(ay1, st.ay);
  });
  for (const camp of foeCamps){
    if (!FOES[camp.id]) continue;
    const ax = absOf(camp.x, windowGX), ay = absOf(camp.y, windowGZ);
    ax0 = Math.min(ax0, ax); ax1 = Math.max(ax1, ax);
    ay0 = Math.min(ay0, ay); ay1 = Math.max(ay1, ay);
  }
  const selection = mapSelection;
  const selectedSite = selection?.kind === 'camp' ? state.campSites?.[selection.i]
    : selection?.kind === 'foe' ? foeCamps[selection.i] : null;
  const focus = selection?.kind === 'station' ? STATIONS[selection.i]
    : selection?.kind === 'passage' ? mapPassagePoint(MAP_PASSAGES[selection.i])
    : selectedSite ? {ax:absOf(selectedSite.x,windowGX), ay:absOf(selectedSite.y,windowGZ)}
    : selection?.kind === 'camp' ? {ax:campAX,ay:campAY} : null;
  if (focus){
    ax0 = Math.min(ax0, focus.ax); ax1 = Math.max(ax1, focus.ax);
    ay0 = Math.min(ay0, focus.ay); ay1 = Math.max(ay1, focus.ay);
  }
  ax0 -= 26; ax1 += 26; ay0 -= 26; ay1 += 26;

  const zoom = focus ? 1.9 : 1;
  const A = zoom * Math.min((mw-legendSpace-42)/Math.max(1,(ax1-ax0)), (mh-96)/Math.max(1,(ay1-ay0)));
  const chartCenterX = (legendSpace + mw)/2;
  let ox = chartCenterX - (ax1-ax0)*A/2;
  let oy = (mh - (ay1-ay0)*A)/2;
  /* Flat cartographic projection, as in the map_04 atlas example: north up,
     one chart unit per 100 m cell. Markers may still pass an elevation —
     it is ignored, the chart is ink on parchment, not relief. */
  const pt = (ax, ay) => ({ x: ox + (ax-ax0)*A, y: oy + (ay-ay0)*A });
  if (focus){
    const target = pt(focus.ax, focus.ay);
    ox += chartCenterX-target.x;
    oy += mh/2-target.y;
  }
  const labelNb = isoLabelPlacer(mg);
  // Moses' dot is known before the labels are laid: reserve its place.
  {
    const mq = pt(mAX, mAY, isoCellElev(mAX, mAY));
    labelNb.block(mq.x-4, mq.y-8, 8, 12);
  }

  const elevAt = (cx, cz) => {
    if (cx<0 || cz<0 || cx>=GEO_CELLS || cz>=GEO_CELLS) return 0;
    return ISO_ELEV[GEO_GRID[cz][cx]] ?? ISO_ELEV.D;
  };
  const cx0 = Math.max(0, Math.floor(ax0/GEO_CELL)), cx1 = Math.min(GEO_CELLS-1, Math.ceil(ax1/GEO_CELL));
  const cz0 = Math.max(0, Math.floor(ay0/GEO_CELL)), cz1 = Math.min(GEO_CELLS-1, Math.ceil(ay1/GEO_CELL));

  // The geography, flat on the parchment: a pale wash per 100 m cell, a
  // bronze coast where land meets water, and sparse hand-cut glyphs — dune
  // ripples, hachured hills, two-face mountain peaks, oasis rings — after
  // the Bronze-Age atlas example.
  const isWaterCode = c => c === 'S' || c === 's';
  for (let cz = cz0; cz <= cz1; cz++){
    for (let cx = cx0; cx <= cx1; cx++){
      const code = GEO_GRID[cz][cx];
      const a0 = cx*GEO_CELL, b0 = cz*GEO_CELL, s = GEO_CELL*A;
      const p0 = pt(a0,b0);
      mg.fillStyle = shadeMix(CARTO_WASH[code] || GEO.legend[code]?.color || CARTO_WASH.D, (isoHash(cx,cz)-.5)*.07);
      mg.fillRect(p0.x, p0.y, s+.6, s+.6);
    }
  }
  // The coastline: ink along every land/water edge.
  mg.strokeStyle = '#8c755d'; mg.lineWidth = 1.25; mg.lineCap = 'round'; mg.beginPath();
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
        mg.strokeStyle = 'rgba(160,132,100,.6)'; mg.lineWidth = 1;
        mg.beginPath(); mg.arc(mid.x, mid.y+s*.1, s*.15, Math.PI*1.08, Math.PI*1.92); mg.stroke();
      } else if (code === 'K' && h < .7){
        // Dune ripples: two stacked S-curves of the same hand.
        mg.strokeStyle = 'rgba(176,139,99,.66)'; mg.lineWidth = 1.1; mg.lineCap = 'round';
        const w = s*.34;
        mg.beginPath(); mg.moveTo(mid.x-w, mid.y-w*.3); mg.quadraticCurveTo(mid.x-w*.45, mid.y-w*.72, mid.x, mid.y-w*.3); mg.quadraticCurveTo(mid.x+w*.45, mid.y-w*.72+ .0, mid.x+w, mid.y-w*.3);
        mg.moveTo(mid.x-w*.66, mid.y+w*.28); mg.quadraticCurveTo(mid.x-w*.2, mid.y, mid.x+w*.1, mid.y+w*.28); mg.quadraticCurveTo(mid.x+w*.5, mid.y+w*.5, mid.x+w*.85, mid.y+w*.28);
        mg.stroke();
      } else if (code === 'C' && h < .5){
        mg.fillStyle = 'rgba(101,124,83,.5)';
        mg.beginPath(); mg.arc(mid.x-s*.13, mid.y+s*.06, s*.06, 0, 6.28); mg.arc(mid.x+s*.12, mid.y-s*.02, s*.05, 0, 6.28); mg.fill();
      } else if (code === 'O' && h < .8){
        mg.strokeStyle = 'rgba(58,122,98,.75)'; mg.lineWidth = 1.1;
        mg.fillStyle = 'rgba(58,122,98,.22)';
        mg.beginPath(); mg.arc(mid.x, mid.y, s*.16, 0, 6.28); mg.fill(); mg.stroke();
        mg.fillStyle = 'rgba(101,124,83,.8)';
        mg.beginPath(); mg.arc(mid.x-s*.05, mid.y+s*.02, s*.05, 0, 6.28); mg.arc(mid.x+s*.07, mid.y+s*.06, s*.04, 0, 6.28); mg.fill();
      } else if (code === 'G' && h < .3){
        mg.strokeStyle = 'rgba(122,144,86,.5)'; mg.lineWidth = .9;
        mg.beginPath(); mg.moveTo(mid.x-s*.14, mid.y+s*.1); mg.lineTo(mid.x-s*.08, mid.y-s*.06);
        mg.moveTo(mid.x+s*.1, mid.y+s*.12); mg.lineTo(mid.x+s*.04, mid.y-s*.02); mg.stroke();
      } else if ((code === 'S' || code === 's') && h > .8){
        mg.strokeStyle = code === 'S' ? 'rgba(150,172,168,.7)' : 'rgba(90,120,116,.55)'; mg.lineWidth = 1;
        mg.beginPath(); mg.moveTo(mid.x-s*.2, mid.y); mg.quadraticCurveTo(mid.x-s*.1, mid.y-s*.08, mid.x, mid.y);
        mg.quadraticCurveTo(mid.x+s*.1, mid.y+s*.08, mid.x+s*.2, mid.y); mg.stroke();
      }
    }
  }

  // The lands the journey has touched keep a faint candle of gold; the rest
  // of the chart fades into shadow — what Israel has not walked, it does not
  // know. The known circle grows with every halt and pitched camp.
  const anchors = [];
  STATIONS.forEach((st,i) => { if (state.visited.has(i)) anchors.push([st.ax, st.ay]); });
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

  // The route of Israel (Numbers 33): every halt of the march in order,
  // numbered after the atlas example. Legs already walked are inked solid;
  // the road ahead stays a dashed promise. The open leg to the pillar glows.
  const halts = (window.MANNA_ROUTE && MANNA_ROUTE.halts) || [];
  const reachedOrder = routeReachedOrder();
  if (halts.length && mapPurpose !== 'attack'){
    const pts = halts.map(h => ({ h, q: pt(h.ax, h.ay) }));
    mg.lineCap = 'round';
    for (let i=0;i<pts.length-1;i++){
      const ahead = pts[i].h.order >= reachedOrder;   // the frontier leg and beyond
      mg.strokeStyle = ahead ? 'rgba(176,139,99,.8)' : 'rgba(140,93,50,.85)';
      mg.lineWidth = ahead ? 1.7 : 2.3;
      mg.setLineDash(ahead ? [5,4] : []);
      mg.beginPath(); mg.moveTo(pts[i].q.x, pts[i].q.y); mg.lineTo(pts[i+1].q.x, pts[i+1].q.y); mg.stroke();
    }
    mg.setLineDash([]);
    for (const { h, q } of pts){
      // The numbered badge: gold where Israel has encamped, parchment ahead.
      const reached = h.order <= reachedOrder;
      mg.beginPath(); mg.arc(q.x, q.y, 6.4, 0, 6.28);
      mg.fillStyle = reached ? '#c9a45e' : '#efe3cf'; mg.fill();
      mg.strokeStyle = 'rgba(42,26,16,.9)'; mg.lineWidth = 1.4; mg.stroke();
      mg.fillStyle = '#2a1a10'; mg.font = '700 8px Cinzel, Georgia, serif';
      mg.textAlign = 'center';
      mg.fillText(String(h.order), q.x, q.y+2.8);
      labelNb.block(q.x-7, q.y-7, 14, 14);
      mapHotspots.push({ x:q.x, y:q.y, r:10, kind:'halt', i:halts.indexOf(h) });
    }
    for (const { h, q } of pts){
      if (h.order > reachedOrder) continue;
      mg.fillStyle = '#332112';
      labelNb.place(q.x, q.y-9, h.name, false);
    }
    const dest = currentStation();
    if (dest){
      const fromHalt = pts.filter(p2 => p2.h.order <= reachedOrder).pop();
      const from = fromHalt ? fromHalt.q : pt(campAX, campAY);
      const qd = pt(dest.ax, dest.ay);
      mg.save(); mg.strokeStyle = 'rgba(232,184,74,.6)'; mg.lineWidth = 2;
      mg.shadowColor = 'rgba(232,184,74,.8)'; mg.shadowBlur = 8;
      mg.beginPath(); mg.moveTo(from.x,from.y); mg.lineTo(qd.x,qd.y); mg.stroke(); mg.restore();
    }
  }

  // Camps pitched along the journey: a tent on every site; the live camp carries its name.
  const tentAt = (axq, ayq) => {
    const q = pt(axq, ayq, isoCellElev(axq, ayq));
    mg.fillStyle = 'rgba(20,10,4,.22)';
    mg.beginPath(); mg.ellipse(q.x,q.y+1,4.5,2.1,0,0,6.28); mg.fill();
    mg.fillStyle = '#cfb98d'; mg.strokeStyle = 'rgba(42,26,16,.85)'; mg.lineWidth = 1.2;
    mg.beginPath(); mg.moveTo(q.x-4.5,q.y+2.5); mg.lineTo(q.x,q.y-4.2); mg.lineTo(q.x+4.5,q.y+2.5); mg.closePath();
    mg.fill(); mg.stroke();
    return q;
  };
  (state.campSites||[]).forEach((cs,k) => {
    const axq = absOf(cs.x, windowGX), ayq = absOf(cs.y, windowGZ);
    const q = tentAt(axq, ayq);
    mapHotspots.push({ x:q.x, y:q.y-4, r:16, kind:'camp', i:k, d:cs.d });
  });
  {
    const q = tentAt(campAX, campAY);
    mapHotspots.push({ x:q.x, y:q.y-4, r:18, kind:'camp', i:-1, d:0 });
    mg.fillStyle = '#332112';
    labelNb.place(q.x, q.y-9, 'Camp', false);
  }

  // Stations: pins over every visited halt and the living pillar; the rest keep quiet.
  STATIONS.forEach((st,i) => {
    const visited = state.visited.has(i);
    const active = state.stationIndex === i;
    if (!visited && !active) return;
    const q = pt(st.ax, st.ay, isoCellElev(st.ax, st.ay));
    if (active){
      mg.strokeStyle = 'rgba(232,184,74,.6)'; mg.lineWidth = 1.8;
      mg.beginPath(); mg.ellipse(q.x,q.y,12,5.6,0,0,6.28); mg.stroke();
    }
    mg.fillStyle = 'rgba(20,10,4,.25)';
    mg.beginPath(); mg.ellipse(q.x,q.y,4.5,2,0,0,6.28); mg.fill();
    mg.strokeStyle = 'rgba(24,14,8,.85)'; mg.lineWidth = 1.2;
    mg.beginPath(); mg.moveTo(q.x,q.y); mg.lineTo(q.x,q.y-9); mg.stroke();
    mg.beginPath(); mg.arc(q.x,q.y-11.5, visited ? 3.6 : 4.6, 0, 6.28);
    mg.fillStyle = active ? '#e8b84a' : '#9dbb74'; mg.fill(); mg.stroke();
    mg.fillStyle = '#332112';
    labelNb.block(q.x-2.5, q.y-15, 5, 17);
    labelNb.place(q.x, q.y-13, st.name, true);
    mapHotspots.push({ x:q.x, y:q.y-9, r:20, kind:'station', i });
    if (mapSelection && mapSelection.kind === 'station' && mapSelection.i === i){
      mg.strokeStyle = '#f2cc6b'; mg.lineWidth = 2.2;
      mg.beginPath(); mg.ellipse(q.x,q.y,16,7.4,0,0,6.28); mg.stroke();
    }
  });
  if (mapSelection && mapSelection.kind === 'camp'){
    const cs = mapSelection.i >= 0 ? (state.campSites||[])[mapSelection.i] : null;
    const qx = cs ? absOf(cs.x, windowGX) : campAX, qy = cs ? absOf(cs.y, windowGZ) : campAY;
    const q = pt(qx, qy, isoCellElev(qx, qy));
    mg.strokeStyle = '#f2cc6b'; mg.lineWidth = 2.2;
    mg.beginPath(); mg.ellipse(q.x,q.y,14,6.6,0,0,6.28); mg.stroke();
  }
  // Hover from the sidebar list: a lighter ring echoes the same marker.
  if (mapHotStop && !(mapSelection && mapSelection.kind === mapHotStop.kind && mapSelection.i === mapHotStop.i)){
    let ha = null, hb = null;
    if (mapHotStop.kind === 'station'){ const st = STATIONS[mapHotStop.i]; if (st){ ha = st.ax; hb = st.ay; } }
    else if (mapHotStop.kind === 'foe'){ const c = foeCamps[mapHotStop.i]; if (c){ ha = absOf(c.x, windowGX); hb = absOf(c.y, windowGZ); } }
    else if (mapHotStop.kind === 'camp'){
      const cs = mapHotStop.i >= 0 ? (state.campSites||[])[mapHotStop.i] : null;
      ha = cs ? absOf(cs.x, windowGX) : campAX; hb = cs ? absOf(cs.y, windowGZ) : campAY;
    }
    else if (mapHotStop.kind === 'passage'){ const p = mapPassagePoint(MAP_PASSAGES[mapHotStop.i]); if (p){ ha = p.ax; hb = p.ay; } }
    if (ha !== null){
      const q = pt(ha, hb, isoCellElev(ha, hb));
      mg.strokeStyle = 'rgba(246,233,208,.8)'; mg.lineWidth = 1.6; mg.setLineDash([4,3]);
      mg.beginPath(); mg.ellipse(q.x,q.y,15,7,0,0,6.28); mg.stroke(); mg.setLineDash([]);
    }
  }

  // Foe camps: a red tents pin warning of the foe — tap one to read its
  // story and muster the army against it.
  foeCamps.forEach((c, k) => {
    const foe = FOES[c.id];
    if (!foe) return;
    const fax = absOf(c.x, windowGX), fay = absOf(c.y, windowGZ);
    const q = pt(fax, fay, isoCellElev(fax, fay));
    mg.fillStyle = 'rgba(40,12,6,.35)';
    mg.beginPath(); mg.ellipse(q.x, q.y+1, 9, 4, 0, 0, 6.28); mg.fill();
    mg.strokeStyle = 'rgba(224,88,74,.75)'; mg.lineWidth = 1.6;
    mg.beginPath(); mg.ellipse(q.x, q.y+1, 9.5, 4.4, 0, 0, 6.28); mg.stroke();
    const city = FOE_CITY_NAME[foe.id];
    for (const dx of city ? [-6,-2,2] : [-3.6,3.6]){
      mg.fillStyle = '#b8472f'; mg.strokeStyle = 'rgba(42,16,10,.9)'; mg.lineWidth = 1;
      if (city){
        mg.fillRect(q.x+dx,q.y-8,4,10); mg.strokeRect(q.x+dx,q.y-8,4,10);
        continue;
      }
      mg.beginPath(); mg.moveTo(q.x+dx, q.y-4); mg.lineTo(q.x+dx+3, q.y+2.4); mg.lineTo(q.x+dx-3, q.y+2.4);
      mg.closePath(); mg.fill(); mg.stroke();
    }
    const chosen = mapSelection && mapSelection.kind === 'foe' && mapSelection.i === k;
    if (chosen){
      mg.strokeStyle = '#e0584a'; mg.lineWidth = 2.2;
      mg.beginPath(); mg.ellipse(q.x, q.y, 13, 6, 0, 0, 6.28); mg.stroke();
    }
    mg.fillStyle = '#5a1c12';
    labelNb.block(q.x-3, q.y-14, 6, 15);
    labelNb.place(q.x, q.y-12, foeTargetName(foe), true);
    mapHotspots.push({ x:q.x, y:q.y-6, r:18, kind:'foe', i:k });
  });

  if (mapPurpose === 'attack') MAP_PASSAGES.forEach((passage,i) => {
    const site = mapPassagePoint(passage);
    if (!site) return;
    const q = pt(site.ax, site.ay, isoCellElev(site.ax, site.ay));
    mg.fillStyle = '#457d89'; mg.strokeStyle = '#203c41'; mg.lineWidth = 1;
    mg.fillRect(q.x-4,q.y-8,8,8); mg.strokeRect(q.x-4,q.y-8,8,8);
    mg.fillStyle = '#203c41';
    labelNb.block(q.x-4,q.y-8,8,8);
    labelNb.place(q.x,q.y-9,passage.name,true);
    mapHotspots.push({x:q.x,y:q.y-4,r:14,kind:'passage',i});
  });

  // Moses.
  {
    const q = pt(mAX, mAY, isoCellElev(mAX, mAY));
    mg.fillStyle = '#f6e9d0';
    mg.beginPath(); mg.arc(q.x,q.y,3.8,0,6.28); mg.fill();
    mg.strokeStyle = '#2a1a10'; mg.lineWidth = 1.5; mg.stroke();
    mg.fillStyle = '#2a1a10';
    labelNb.place(q.x, q.y-8, 'Moses', false);
  }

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
  mg.font = '700 10px Cinzel, Georgia, serif'; mg.textAlign = 'center'; mg.fillStyle = 'rgba(122,100,80,.95)';
  mg.fillText(t('N'), crx, cry-crr-5);

  // True scale, bottom-left: one chart cell is a hundred metres.
  const barPx = 40*A;   // 1000 m / 25 m per tile
  mg.fillStyle = 'rgba(42,26,16,.8)';
  mg.fillRect(16, mh-24, barPx, 4);
  mg.fillStyle = 'rgba(42,26,16,.85)';
  mg.font = '10px Cinzel, Georgia, serif'; mg.textAlign = 'left';
  mg.fillText('1 km · one cell = 100 m', 16, mh-30);
  mg.textAlign = 'right';
  if (!focus) mg.fillText(`the charted lands run ${fmtDist(ax1-ax0)} by ${fmtDist(ay1-ay0)}`, mw-52, mh-16);
}

/* Tap a pin: the card beneath the chart retells that place's story. */
function loreArticleHTML(key){
  const art = key === 'halts'
    ? { name:'The halts of Israel', scripture:'Numbers 33:1-49',
        summary:LORE.intro, history:'The roll of the journeys is the plainest record in the Bible: station after station, forty years measured in place names. The places you have reached gather their own accounts here as the pillar leads the camp through them.' }
    : LORE.byId[key] || null;
  if (!art) return '';
  return `<div class="lore-article">` +
    `<div class="mi-kicker">${art.scripture || 'The wilderness'}</div>` +
    `<h4>${art.name}</h4>` +
    (art.also ? `<div class="mi-title">${art.also}</div>` : '') +
    (art.summary ? `<p><b>${art.summary}</b></p>` : '') +
    `<p>${art.history || ''}</p>` +
    `<button class="mi-back" data-lore-back="1">Back</button>` +
  `</div>`;
}
function renderMapInfo(){
  const box = $('mapInfo');
  if (!box) return;
  if (mapLoreOpen){ box.innerHTML = loreArticleHTML(mapLoreOpen); return; }
  if (mapRegion === 'overview'){
    box.innerHTML = `<h4>${t('From Egypt to the Wilderness')}</h4><p>${t('Follow the route from the Nile Delta through the Red Sea. Select a region to see it up close, or open the wilderness chart to revisit the stations and camps you have reached.')}</p>`;
    return;
  }
  if (mapRegion === 'route'){
    if (!mapSelection){
      box.innerHTML = `<h4>${t('{a} of {b} stations reached', { a: state.visited.size, b: STATIONS.length })}</h4><p>${t('Select a marker or a station to see its progress.')}</p>`;
      return;
    }
    const st = STATIONS[mapSelection.i];
    if (!state.visited.has(mapSelection.i) && mapSelection.i !== state.stationIndex){
      box.innerHTML = `<div class="mi-kicker">${st.scripture}</div><h4>${st.name}</h4><p>${t('Still ahead. Follow the pillar to reach this station.')}</p>`;
      return;
    }
  }
  if (mapRegion !== 'wilderness' && mapRegion !== 'route'){
    const region = MAP_REGIONS[mapRegion];
    box.innerHTML = `<div class="mi-kicker">${region.scripture}</div><h4>${region.name}</h4><div class="mi-title">${region.subtitle}</div><p>${region.text}</p><div class="mi-visit">${t('Earlier in the journey')}</div>`;
    return;
  }
  if (!mapSelection && mapPurpose === 'attack'){
    box.innerHTML = foeCamps.some(camp => FOES[camp.id])
      ? '<h4>Choose a location</h4><p>Red tents mark foe camps, red battlements mark fortified cities, and blue markers show places where Israel seeks passage. Ask Moses to inquire before sending troops.</p>'
      : '<h4>No attack targets available</h4><p>Continue the journey to discover foe camps and fortified cities. You can seek counsel at blue passage markers when they appear.</p>';
    return;
  }
  if (!mapSelection){
    box.innerHTML = `<span class="mi-hint">${state.visited.size ? t('Tap a visited station or the camp — {a} of {b} stations reached.', { a: state.visited.size, b: STATIONS.length }) : t('Follow the pillar to the first station; its story will gather here.')}</span>`;
    return;
  }
  if (mapSelection.kind === 'passage'){
    const passage = MAP_PASSAGES[mapSelection.i];
    const answered = mapPassageInquiry === mapSelection.i;
    box.innerHTML = `<div class="mi-kicker">${t('Passage · {ref}', { ref: passage.scripture })}</div><h4>${passage.name}</h4><p>${passage.text}</p>` +
      (answered ? `<p id="mapPassageCounsel" tabindex="-1"><b>${t('Moses’ counsel')}</b> · ${passage.counsel}</p>`
        : `<button class="mi-action" id="mapInquirePassage">${t('Inquire')}</button>`);
    return;
  }
  if (mapSelection.kind === 'foe'){
    const c = foeCamps[mapSelection.i];
    if (!c){ mapSelection = null; return renderMapInfo(); }
    const foe = FOES[c.id];
    if (!foe || !namedFoeAvailable(c.id)){ mapSelection = null; return renderMapInfo(); }
    const army = armySize();
    const ready = army >= foe.required;
    box.innerHTML =
      `<div class="mi-kicker">${t('War counsel · {ref}', { ref: foe.scripture })}</div>` +
      `<h4>${foeTargetName(foe)}</h4>` +
      `<p>${t(foe.text)}</p>` +
      `<div class="mi-chips"><span class="mi-chip"><b>${t('Needed')}</b> ${t('{n} men', { n: foe.required.toLocaleString() })}</span>` +
      `<span class="mi-chip"><b>${t('Army of Israel')}</b> ${army.toLocaleString()}</span>` +
      `<span class="mi-chip"><b>${t('If won')}</b> ${t('{f} flocks · {s} silver', { f: foe.spoils.livestock, s: foe.spoils.silver })}</span></div>` +
      (mapFoeInquiry === c.id
        ? `<p id="mapFoeCounsel" tabindex="-1"><b>${t('Moses’ counsel')}</b> · ${foe.practice ? t('This is a hostile raider outpost. You may send a small host.') : t(ATTACK_COUNSEL[foe.id])}</p>` +
          `<button class="mi-action" id="mapDeploy" ${army > 0 ? '' : 'disabled'}>${t('Deploy recommended host')}</button> <button class="mi-more" id="mapWarCounsel">${t('Custom muster')}</button>`
        : `<button class="mi-action" id="mapInquireFoe">${t('Ask Moses to inquire')}</button>`) +
      (loreKeyFor(mapSelection) ? `<button class="mi-more" data-lore="${loreKeyFor(mapSelection)}">${t('Read more')}</button>` : '') +
      `<div class="mi-visit">${ready ? (mapFoeInquiry === c.id ? t('The host is ready to deploy.') : t('Seek counsel before mustering.')) : t('{n} fighting men short of the need.', { n: (foe.required-army).toLocaleString() })}</div>`;
    return;
  }
  if (mapSelection.kind === 'halt'){
    const h = ((window.MANNA_ROUTE && MANNA_ROUTE.halts) || [])[mapSelection.i];
    if (!h){ mapSelection = null; return renderMapInfo(); }
    const reached = h.order <= routeReachedOrder();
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
      ? Object.entries(st.blessing).map(([k,v]) => `<span class="mi-chip"><b>${BLESSING_NAMES[k]||k}</b> +${v}</span>`).join('')
      : '';
    box.innerHTML =
      `<div class="mi-kicker">${st.scripture}${halt >= 0 ? t(' · halt {n} of the journey', { n: halt+1 }) : ''}</div>` +
      `<h4>${st.name}</h4>` +
      `<div class="mi-title">${st.title}</div>` +
      `<p>${st.text}</p>` +
      (st.trial ? `<p class="mi-trial">${t('The trial: {x}', { x: st.trial })}</p>` : '') +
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
      `<div class="mi-chips"><span class="mi-chip"><b>${t('Souls')}</b> ${souls.toLocaleString()}</span>` +
      `<span class="mi-chip"><b>${t('Flocks')}</b> ${Math.round(flocks).toLocaleString()}</span>` +
      `<span class="mi-chip"><b>${t('Manna')}</b> ${Math.floor(state.manna)}</span>` +
      `<span class="mi-chip"><b>${t('Water')}</b> ${Math.round(state.campWater)}</span></div>` +
      `<button class="mi-more" data-lore="halts">${t('Read more')}</button>` +
      `<div class="mi-visit">${t('The camp rests here now')}</div>`;
  }
}

$('mapCanvas').addEventListener('click', e => {
  const c = $('mapCanvas'), r = c.getBoundingClientRect();
  const x = (e.clientX - r.left) * (c.width/Math.max(1, r.width));
  const y = (e.clientY - r.top) * (c.height/Math.max(1, r.height));
  let best = null, bd = 1e9;
  for (const h of mapHotspots){
    const d = Math.hypot(h.x-x, h.y-y);
    if (d < h.r+6 && d < bd){ bd = d; best = h; }
  }
  if (!best) return;
  if (best.region) selectMapRegion(best.region);
  else selectMapRegion(mapRegion, true, {kind:best.kind,i:best.i,d:best.d});
});

/* Keep the daily tally directly under the survival card, whatever size the
   card currently is (minimised or scrolled). */
function stackDailyHud(){
  const hp = $('hudPanel'), daily = $('dailyHud');
  if (hp && daily) daily.style.top = (hp.offsetTop + hp.offsetHeight + 6) + 'px';
}

/* Minimise/maximise the survival card: the chevron folds the details away
   and, when open, they scroll inside a bounded column. The choice survives
   reloads (localStorage, like the key bindings). */
(function wireHudCollapse(){
  const panel = document.getElementById('hudPanel');
  const btn = document.getElementById('hudCollapse');
  if (!panel || !btn) return;
  const KEY = 'manna-hud-collapsed-v1';
  let min = false;
  try { min = localStorage.getItem(KEY) === '1'; } catch (_) {}
  const apply = () => {
    panel.classList.toggle('is-min', min);
    btn.setAttribute('aria-expanded', String(!min));
    btn.title = t(min ? 'Show survival details' : 'Minimise survival details');
    btn.setAttribute('aria-label', btn.title);
    if (typeof stackDailyHud === 'function') stackDailyHud();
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
  if (more){ mapLoreOpen = more.dataset.lore; renderMapInfo(); return; }
  if (e.target.closest('[data-lore-back]')){ mapLoreOpen = null; renderMapInfo(); return; }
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
    $('mapFoeCounsel').focus();
    return;
  }
  if (mapFoeInquiry !== camp.id) return;
  mapLoreOpen = null;
  marchHostTo(camp);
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

