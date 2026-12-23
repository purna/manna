/* Builds two self-contained tuning tools from js/location-map.json:
     camp-locations.html — drag the eight stations, tune the camp's plain /
       tent-ring size, export the changed values back into the game.
     foe-camps.html      — every foe camp / city to be attacked, with all
       battle numbers editable, draggable anchors, and export back into FOES.
   Run: node scripts/make-map-tools.mjs */
import { readFileSync, writeFileSync } from 'node:fs';

const map = JSON.parse(readFileSync(new URL('../js/location-map.json', import.meta.url), 'utf8'));
const grid = JSON.stringify(map.grid);
const legend = {};
for (const [ch, v] of Object.entries(map.legend)) legend[ch] = v.color;

const sharedCss = `
:root{--bg:#241709;--panel:#2b1d12;--ink:#f6e9d0;--gold:#e8b84a;--muted:#cbb894}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.4 Georgia,serif}
header{padding:14px 20px;border-bottom:1px solid #e8b84a55;background:linear-gradient(#2b1d12,#1d130c)}
header h1{margin:0;font:700 20px Cinzel,Georgia,serif;color:#f2cc6b;letter-spacing:.04em}
header p{margin:3px 0 0;color:var(--muted);font-size:12px}
.wrap{display:flex;gap:16px;padding:16px 20px;align-items:flex-start;flex-wrap:wrap}
.mapwrap{flex:1 1 640px;min-width:340px;overflow:auto;max-height:92dvh;border:1px solid #e8b84a33;border-radius:10px;background:#160e07}
canvas{display:block;cursor:crosshair}
.side{flex:0 0 330px;max-width:100%;display:flex;flex-direction:column;gap:10px}
.card{border:1px solid #e8b84a44;border-radius:10px;padding:10px 12px;background:var(--panel)}
.card h2{margin:0 0 6px;font:700 13px Cinzel,Georgia,serif;color:#f2cc6b;letter-spacing:.05em}
.card label{display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12.5px;color:var(--muted)}
.card label b{color:var(--ink);min-width:118px;font-weight:400}
.card input[type=range]{flex:1}
.card input[type=number]{width:64px;padding:2px 5px;background:#1a110b;border:1px solid #e8b84a55;border-radius:5px;color:var(--ink);font-family:inherit}
.card input[type=text],.card select{padding:3px 6px;background:#1a110b;border:1px solid #e8b84a55;border-radius:5px;color:var(--ink);font-family:inherit}
.val{min-width:38px;text-align:right;color:#f2cc6b;font-variant-numeric:tabular-nums}
button{padding:6px 12px;border:1px solid #e8b84a77;border-radius:7px;background:#553c1c;color:#fff1ce;font-family:Georgia,serif;cursor:pointer}
button:hover{background:#715023}
button.primary{background:linear-gradient(#e8c76a,#d9a83c);color:#3a2508;font-weight:700;border-color:#ffe097}
textarea{width:100%;min-height:130px;background:#160e07;color:#d7e7af;border:1px solid #e8b84a44;border-radius:7px;font:11px/1.4 ui-monospace,Menlo,monospace;padding:7px;resize:vertical}
.hint{font-size:11px;color:#a8916a;line-height:1.35}
.rows{display:flex;flex-direction:column;gap:3px;max-height:300px;overflow:auto}
.row{display:flex;align-items:center;gap:7px;font-size:12px;padding:3px 5px;border-radius:6px;cursor:pointer}
.row.sel{background:#e8b84a22;outline:1px solid #e8b84a66}
.dot{width:11px;height:11px;border-radius:50%;flex:none;border:1px solid #0006}
.row b{min-width:118px;font-weight:400}
.legend{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:10px;color:var(--muted)}
.legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:3px;vertical-align:-1px}
`;

const sharedJs = `
const CELL = 4, PX = 8, NCELL = GRID.length;
const cv = document.getElementById('map'), ctx = cv.getContext('2d');
cv.width = cv.height = NCELL * PX;
function drawBase(){
  for (let cy = 0; cy < NCELL; cy++) for (let cx = 0; cx < NCELL; cx++){
    ctx.fillStyle = LEGEND[GRID[cy][cx]] || '#d9c08a';
    ctx.fillRect(cx * PX, cy * PX, PX, PX);
  }
}
function marker(ax, ay, color, label, selected){
  const x = (ax / CELL) * PX, y = (ay / CELL) * PX;
  ctx.beginPath(); ctx.arc(x, y, selected ? 9 : 7, 0, 7);
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = selected ? '#fff' : '#000000aa'; ctx.stroke();
  if (label){
    ctx.font = 'bold 11px Georgia'; const w = ctx.measureText(label).width;
    ctx.fillStyle = '#000000b0'; ctx.fillRect(x + 10, y - 8, w + 8, 15);
    ctx.fillStyle = '#f6e9d0'; ctx.fillText(label, x + 14, y + 4);
  }
}
function redraw(){ drawBase(); if (typeof extraDraw === 'function') extraDraw(); for (const m of markers()) marker(m.ax, m.ay, m.color, m.name, !!m.sel); }
let selMark = null;
function pick(ax, ay){
  let best = null, bd = 1e9;
  for (const m of markers()){ const d = Math.hypot(m.ax - ax, m.ay - ay); if (d < bd){ bd = d; best = m; } }
  return bd < 3 ? best : null;
}
let drag = null;
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
  const ax = sx / PX * CELL, ay = sy / PX * CELL;
  const m = pick(ax, ay); selMark = m; drag = m; sync(); redraw();
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const r = cv.getBoundingClientRect();
  drag.ax = Math.max(2, Math.min(429, Math.round((e.clientX - r.left) / PX * CELL)));
  drag.ay = Math.max(2, Math.min(429, Math.round((e.clientY - r.top) / PX * CELL)));
  sync(); redraw();
});
addEventListener('pointerup', () => drag = null);
function download(name, text){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type:'application/json' }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
`;

const campStations = [
  ['sinai','Mount Sinai','#8a72b0',215,229],['rephidim','Rephidim','#b08a68',202,242],
  ['marah','Waters of Marah','#4f9a86',174,220],['elim','Elim','#6fae4f',178,202],
  ['sin','Wilderness of Sin','#c9b46c',184,238],['shore','Red Sea Shore','#3f8fb0',242,236],
  ['kadesh','Kadesh-Barnea','#c98a4a',210,178],['moab','Plains of Moab','#e0b24a',252,172],
];

const campHtml = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>MANNA — camp locations &amp; camp size</title>
<style>${sharedCss}</style></head><body>
<header><h1>Camp locations &amp; camp size</h1>
<p>Drag a marker to move a station, or click a row and click the map. Tune the camp's plain and tent ring, then save and paste the values back into the game.</p></header>
<div class="wrap">
  <div class="mapwrap"><canvas id="map"></canvas></div>
  <div class="side">
    <div class="card"><h2>Camp size (tiles)</h2>
      <label><b>Camp plain</b><input type="range" id="plain" min="4" max="14" step="0.1" value="8.5"><span class="val" id="plainV"></span></label>
      <label><b>Tent ring</b><input type="range" id="ring" min="6" max="16" step="0.5" value="11"><span class="val" id="ringV"></span></label>
      <p class="hint">Plain = the flatten radius around the camp (oasis pools inside it survive). Tent ring = CAMP_RADIUS, how far tents, pens and the tribal quarters spread.</p>
    </div>
    <div class="card"><h2>Stations</h2><div class="rows" id="rows"></div>
      <p class="hint">Click a row to select, then click the map to place. ax/ay are absolute tiles (0–431).</p></div>
    <div class="card"><h2>Save for the game</h2>
      <button class="primary" id="dl">Download manna-locations.json</button>
      <button id="copy">Copy JS snippet</button>
      <textarea id="out" readonly></textarea>
      <p class="hint">Paste the snippet over the matching values: station ax/ay (+ x/y = ax−144, ay−144) in <b>js/game/01-boot-core.js</b> · plain radius in <b>flattenAt(CAMP…, 8.5)</b> in <b>js/game/03-world.js</b> (twice) and <b>js/game/12-save.js</b> · tent ring <b>CAMP_RADIUS</b> in <b>js/game/01-boot-core.js</b>.</p>
    </div>
    <div class="card legend"><h2>Ground</h2><span id="legend"></span></div>
  </div>
</div>
<script>
const GRID = ${grid};
const LEGEND = ${JSON.stringify(legend)};
const CAMP_ABS = { ax: 264, ay: 264 };  /* camp grid 4 · local 72,72 */
const stations = ${JSON.stringify(campStations.map(([id,name,color,ax,ay]) => ({id,name,color,ax,ay})))};
let plain = 8.5, ring = 11, selRow = -1;
const rowsEl = document.getElementById('rows');
function markers(){
  const list = stations.map(s => ({ ...s }));
  if (selRow >= 0) list[selRow].sel = true;
  return list;
}
function extraDraw(){
  const x = (CAMP_ABS.ax / CELL) * PX, y = (CAMP_ABS.ay / CELL) * PX;
  ctx.beginPath(); ctx.arc(x, y, ring / CELL * PX, 0, 7);
  ctx.strokeStyle = '#ffffffcc'; ctx.setLineDash([4,3]); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, plain / CELL * PX, 0, 7);
  ctx.strokeStyle = '#e8b84a'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#f6e9d0'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  ctx.font = 'bold 11px Georgia'; ctx.fillStyle = '#000000b0'; ctx.fillRect(x - 62, y - 22, 58, 15);
  ctx.fillStyle = '#f2cc6b'; ctx.fillText('CAMP', x - 58, y - 10);
}
function sync(){
  plain = +document.getElementById('plain').value;
  ring = +document.getElementById('ring').value;
  document.getElementById('plainV').textContent = plain.toFixed(1);
  document.getElementById('ringV').textContent = ring.toFixed(1);
  rowsEl.innerHTML = stations.map((s,i) =>
    '<div class="row' + (i === selRow ? ' sel' : '') + '" data-i="' + i + '">' +
    '<span class="dot" style="background:' + s.color + '"></span><b>' + s.name + '</b>' +
    'ax <input type="number" data-k="ax" data-i="' + i + '" value="' + s.ax + '">' +
    'ay <input type="number" data-k="ay" data-i="' + i + '" value="' + s.ay + '"></div>').join('');
  export_();
}
rowsEl.addEventListener('click', e => {
  const row = e.target.closest('.row'); if (!row) return;
  selRow = +row.dataset.i; sync(); redraw();
});
rowsEl.addEventListener('change', e => {
  const inp = e.target.closest('input'); if (!inp) return;
  stations[+inp.dataset.i][inp.dataset.k] = Math.max(2, Math.min(429, +inp.value || 0));
  redraw();
});
document.getElementById('plain').addEventListener('input', sync);
document.getElementById('ring').addEventListener('input', sync);
function payload(){
  return { id:'manna-camp-locations', version:1,
    camp:{ ax:CAMP_ABS.ax, ay:CAMP_ABS.ay, plainRadius:plain, tentRadius:ring },
    stations: stations.map(s => ({ id:s.id, name:s.name, ax:s.ax, ay:s.ay, x:s.ax-144, y:s.ay-144 })) };
}
function snippet(){
  return '// js/game/01-boot-core.js — STATIONS ax/ay (x/y are ax/ay - 144)\\n' +
    stations.map(s => s.id + ": ax:" + s.ax + ", ay:" + s.ay + ", x:" + (s.ax-144) + ", y:" + (s.ay-144) + ",").join('\\n') +
    '\\n\\n// js/game/01-boot-core.js\\nconst CAMP_RADIUS = ' + ring + ';' +
    '\\n\\n// js/game/03-world.js (x2) and js/game/12-save.js\\nflattenAt(CAMP.x, CAMP.y, ' + plain + ');';
}
function export_(){ document.getElementById('out').value = snippet(); }
document.getElementById('dl').addEventListener('click', () => download('manna-locations.json', JSON.stringify(payload(), null, 2)));
document.getElementById('copy').addEventListener('click', async e => {
  await navigator.clipboard.writeText(snippet()); e.target.textContent = 'Copied!';
  setTimeout(() => e.target.textContent = 'Copy JS snippet', 1200);
});
const lg = document.getElementById('legend');
lg.innerHTML = Object.entries(LEGEND).map(([ch,c]) => '<i style="background:' + c + '"></i>' + ch).join(' ');
${sharedJs}
sync(); redraw();
</script></body></html>`;

const foes = [
  { id:'amalek',  name:'the Amalekites',            city:'',  level:0, strength:0.9,  required:5000,  spoils:{ faith:6,  score:220, livestock:6,  silver:10  }, raiders:{ count:3, hp:130 }, anchor:'rephidim', ax:202, ay:242, color:'#c86a4a' },
  { id:'hormah-first', name:'the Amalekites and Canaanites at Hormah', city:'', level:2, strength:0.9, required:5000, spoils:{ faith:6, score:220, livestock:6, silver:10 }, raiders:{ count:3, hp:130 }, anchor:'kadesh', ax:210, ay:178, color:'#a65f4a' },
  { id:'arad',    name:'the Canaanite king of Arad', city:'Arad', level:1, strength:1.05, required:7000, spoils:{ faith:7,  score:360, livestock:14, silver:45  }, raiders:{ count:4, hp:150 }, anchor:'kadesh',   ax:210, ay:178, color:'#b04a6a' },
  { id:'sihon',   name:'Sihon king of the Amorites', city:'Heshbon', level:2, strength:1.25, required:9000, spoils:{ faith:8, score:420, livestock:18, silver:60  }, raiders:{ count:4, hp:160 }, anchor:'kadesh',   ax:214, ay:184, color:'#8a5ab0' },
  { id:'og',      name:'Og king of Bashan',          city:'Edrei', level:2, strength:1.5,  required:9000,  spoils:{ faith:9,  score:520, livestock:22, silver:85  }, raiders:{ count:5, hp:190 }, anchor:'sihon',    ax:222, ay:190, color:'#4a7ab0' },
  { id:'midian',  name:'the Midianites',             city:'',  level:3, strength:1.15, required:12000, spoils:{ faith:10, score:850, livestock:60, silver:130 }, raiders:{ count:5, hp:170 }, anchor:'moab',     ax:252, ay:172, color:'#4aa07a' },
];
const stationNames = Object.fromEntries(campStations.map(s => [s.id, s.name]));
// Render the authoring tool's dates from exactly the same registry and
// narrative link keys used by the campaign; do not maintain another calendar.
const storyData = readFileSync(new URL('../js/game/00-story-data.js',import.meta.url),'utf8');
const storyDays = new Map([...storyData.matchAll(/\{"id":\s*"([^"]+)",\s*"day":\s*(\d+)/g)].map(([,id,d])=>[id,Number(d)]));
const scheduleCode = readFileSync(new URL('../js/game/06-encounters.js',import.meta.url),'utf8').split('const SIEGE_BATTLES = {')[1].split('};')[0];
const scheduleShort = {amalek:'Rephidim','failed-invasion':'Hormah I',arad:'Arad',sihon:'Jahaz',og:'Edrei',midian:'Midian'};
const calendarSource=readFileSync(new URL('../js/game/01-boot-core.js',import.meta.url),'utf8');
const daysPerMonth=Number(calendarSource.match(/const DAYS_PER_MONTH = (\d+);/)[1]), monthsPerYear=Number(calendarSource.match(/const MONTHS_PER_YEAR = (\d+);/)[1]);
const scheduleChips = [...scheduleCode.matchAll(/'([a-z-]+)':\s*\{[^}]*?name:'([^']+)'/g)].map(([,id])=>{
  const d = storyDays.get(id)-1;
  return '<span class="chip">'+scheduleShort[id]+' Y'+(Math.floor(d/(daysPerMonth*monthsPerYear))+1)+'M'+(Math.floor(d/daysPerMonth)%monthsPerYear+1)+'D'+(d%daysPerMonth+1)+'</span>';
}).join('');

const foeHtml = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>MANNA — foe camps &amp; cities</title>
<style>${sharedCss}
.foe-grid{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px}
.foe-grid label{margin:2px 0}
.chip{display:inline-block;border:1px solid #e8b84a44;border-radius:999px;padding:2px 8px;font-size:11px;color:var(--muted);margin:2px 3px 0 0}
</style></head><body>
<header><h1>Foe camps &amp; cities</h1>
<p>Every hostile camp Israel can attack. Drag an anchor to move where the foe pitches camp; tune the battle numbers; save and paste back into the game.</p></header>
<div class="wrap">
  <div class="mapwrap"><canvas id="map"></canvas></div>
  <div class="side">
    <div class="card"><h2>Foes</h2><div class="rows" id="foeRows"></div>
      <p class="hint">Anchor = where the foe's camp waits. Design anchors are approximate; named tactical camps unlock only after their own story outcome is acknowledged, not from arrival at a map station.</p></div>
    <div class="card" id="editor"><h2>Tune</h2></div>
    <div class="card"><h2>Save for the game</h2>
      <button class="primary" id="dl">Download manna-foes.json</button>
      <button id="copy">Copy JS snippet</button>
      <textarea id="out" readonly></textarea>
      <p class="hint">Merge the tuning numbers into <b>FOES</b> in <b>js/game/01-boot-core.js</b> without replacing story details. City levels/names and the narrative-linked schedule live in <b>js/game/06-encounters.js</b>.</p></div>
    <div class="card"><h2>When they come</h2>
      ${scheduleChips}</div>
    <div class="card legend"><h2>Ground</h2><span id="legend"></span></div>
  </div>
</div>
<script>
const GRID = ${grid};
const LEGEND = ${JSON.stringify(legend)};
const foes = ${JSON.stringify(foes)};
let selFoe = 0;
const rowsEl = document.getElementById('foeRows'), ed = document.getElementById('editor');
function markers(){ return foes.map(f => ({ ...f, name:f.city || f.name, sel:f === sel() })); }
function sel(){ return foes[selFoe]; }
function extraDraw(){
  const f = sel();
  ctx.beginPath(); ctx.arc((f.ax/CELL)*PX, (f.ay/CELL)*PX, 22, 0, 7);
  ctx.strokeStyle = f.color + '88'; ctx.setLineDash([5,4]); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = 'bold 10px Georgia'; ctx.fillStyle = '#e8dcc4';
  ctx.fillText(f.city || f.name, (f.ax/CELL)*PX + 12, (f.ay/CELL)*PX + 26);
}
function syncRows(){
  const f = sel();
  rowsEl.innerHTML = foes.map((foe,i) =>
    '<div class="row' + (i === selFoe ? ' sel' : '') + '" data-i="' + i + '">' +
    '<span class="dot" style="background:' + foe.color + '"></span><b>' + (foe.city || foe.name) + '</b>' +
    '<span style="margin-left:auto;color:#a8916a">' + foe.required.toLocaleString() + ' men · ×' + foe.strength + '</span></div>').join('');
  ed.innerHTML = '<label><b>City name</b><input type="text" data-k="city" value="' + f().city + '"></label>' +
    '<label><b>City level</b><select data-k="level">' + [0,1,2,3].map(l => '<option ' + (f().level === l ? 'selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
    '<div class="foe-grid">' +
    '<label><b>Strength ×</b><input type="number" data-k="strength" step="0.05" min="0.3" max="2.5" value="' + f().strength + '"><span class="val"></span></label>' +
    '<label><b>Men needed</b><input type="number" data-k="required" step="250" min="500" max="30000" value="' + f().required + '"></label>' +
    '<label><b>Spoils faith</b><input type="number" data-k="faith" data-g="spoils" value="' + f().spoils.faith + '"></label>' +
    '<label><b>Spoils score</b><input type="number" data-k="score" data-g="spoils" step="10" value="' + f().spoils.score + '"></label>' +
    '<label><b>Spoils flocks</b><input type="number" data-k="livestock" data-g="spoils" value="' + f().spoils.livestock + '"></label>' +
    '<label><b>Spoils silver</b><input type="number" data-k="silver" data-g="spoils" value="' + f().spoils.silver + '"></label>' +
    '<label><b>Raider count</b><input type="number" data-k="count" data-g="raiders" min="1" max="8" value="' + f().raiders.count + '"></label>' +
    '<label><b>Raider hp</b><input type="number" data-k="hp" data-g="raiders" step="10" value="' + f().raiders.hp + '"></label>' +
    '<label><b>Anchor ax</b><input type="number" data-k="ax" value="' + f().ax + '"></label>' +
    '<label><b>Anchor ay</b><input type="number" data-k="ay" value="' + f().ay + '"></label>' +
    '</div><p class="hint">Anchor station: ' + (stationNames[f().anchor] || f().anchor) + '</p>';
  export_();
}
ed.addEventListener('input', e => {
  const inp = e.target.closest('input,select'); if (!inp) return;
  const g = inp.dataset.g, k = inp.dataset.k;
  const v = inp.tagName === 'SELECT' ? +inp.value : (inp.step ? +inp.value : inp.value);
  if (g) sel()[g][k] = +inp.value || 0; else sel()[k] = v;
  syncRows(); redraw();
});
rowsEl.addEventListener('click', e => {
  const row = e.target.closest('.row'); if (!row) return;
  selFoe = +row.dataset.i; syncRows(); redraw();
});
function payload(){
  return { id:'manna-foes', version:1,
    foes: foes.map(f => ({ id:f.id, name:f.name, city:f.city || undefined, level:f.level,
      strength:+f.strength, required:+f.required,
      spoils:{ faith:+f.spoils.faith, score:+f.spoils.score, livestock:+f.spoils.livestock, silver:+f.spoils.silver },
      raiders:{ count:+f.raiders.count, hp:+f.raiders.hp },
      anchor:{ station:f.anchor, ax:f.ax, ay:f.ay } })) };
}
function snippet(){
  const q = s => JSON.stringify(s);
  return '// js/game/01-boot-core.js — FOES (numbers only; keep the scripture text)\\n' +
    foes.map(f => '  ' + q(f.id) + ': { strength:' + f.strength + ', required:' + f.required +
      ', spoils:{ faith:' + f.spoils.faith + ', score:' + f.spoils.score + ', livestock:' + f.spoils.livestock + ', silver:' + f.spoils.silver + ' }' +
      (f.raiders ? ', raiders:{ count:' + f.raiders.count + ', hp:' + f.raiders.hp + ' }' : '') + ' },').join('\\n') +
    '\\nconst FOE_CITY_LEVEL = { ' + foes.map(f => q(f.id) + ':' + f.level).join(', ') + ' };' +
    '\\nconst FOE_CITY_NAME = { ' + foes.filter(f => f.city).map(f => q(f.id) + ':' + q(f.city)).join(', ') + ' };' +
    '\\n\\n// camp anchors (ax/ay absolute tiles)\\n' +
    foes.map(f => q(f.id) + ': { ax:' + f.ax + ', ay:' + f.ay + ' },').join('\\n');
}
function export_(){ document.getElementById('out').value = snippet(); }
document.getElementById('dl').addEventListener('click', () => download('manna-foes.json', JSON.stringify(payload(), null, 2)));
document.getElementById('copy').addEventListener('click', async e => {
  await navigator.clipboard.writeText(snippet()); e.target.textContent = 'Copied!';
  setTimeout(() => e.target.textContent = 'Copy JS snippet', 1200);
});
const lg = document.getElementById('legend');
lg.innerHTML = Object.entries(LEGEND).map(([ch,c]) => '<i style="background:' + c + '"></i>' + ch).join(' ');
${sharedJs}
syncRows(); redraw();
</script></body></html>`;

writeFileSync(new URL('../camp-locations.html', import.meta.url), campHtml);
writeFileSync(new URL('../foe-camps.html', import.meta.url), foeHtml);
console.log('wrote camp-locations.html and foe-camps.html');
