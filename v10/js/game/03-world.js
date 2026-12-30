/* ------------------------------- world ------------------------------- */

/* Desert Outpost data model (Migration Guide §2/§3): ground, ponds, palms,
   pens and dunes live in tile grids; the ground mesh and every piece are
   rebuilt from that data after each edit. Variant looks come from whash(),
   so they stay put between rebuilds. */
const GROUND_Y = .3, LV = .4, TL = .7, MAXL = 4;
const D4 = [[0,1],[1,0],[0,-1],[-1,0]];
const K_TENT = 1, K_SENTRY = 2, K_TOWER = 3, K_TAB = 4, K_PEN = 5, K_BUILD_PEN = 6, K_GRANARY = 7;
let ter = [], TH = [], gtype = [], kind = [], lvl = [], palm = [], dune = [], dunes = [];
/* Drift direction for dune tiles that lean against a cliff (v8 style): a
   [dx,dz] per tile pointing at the massif, so mounds pile up on the face. */
let dcl = [];
/* Visual ground field: THV holds the mesh height of each tile centre (base
   height plus massif jump) so gyAt matches the rendered surface. mesaG marks
   cliff tiles; sinaiG marks the Mount Sinai massif; TH0V is the base field
   the mesh is built from. */
let TH0V = [], THV = [], mesaG = [], sinaiG = [], rampG = [];
let waterTiles = [];        // pond tiles: the springs the journey drinks from
let shore = [], pens = [], groundMesh = null, groundMeshes = [];
let terrainHills = [], hillPhase = [0,0,0,0];

let decor = [], people = [], manna = [], particles = [], pops = [], flights = [], tentFires = [];
let woodNodes = [], rockNodes = [], structures = [], raiders = [], foeCamps = [], buildGhost = null;
/* Palms the player has felled ("x,z" keys): they leave a stump until they
   slowly sprout again at dawn, and the set rides the save and trials. */
let felled = new Set();
let fx = [];
const fxTimers = { ambient:0, pillar:0, fire:0 };
const glowCache = new Map();

let seed = 20261115;
const rnd = () => { seed = (seed*1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const shadeCache = new Map();
function shade(hex, amt){
  const key = hex + amt;
  if (shadeCache.has(key)) return shadeCache.get(key);
  const n = parseInt(hex.slice(1),16);
  const r = clamp(Math.round(((n>>16)&255) * (1+amt)),0,255);
  const gg = clamp(Math.round(((n>>8)&255) * (1+amt)),0,255);
  const b = clamp(Math.round((n&255) * (1+amt)),0,255);
  const out = '#' + ((1<<24)+(r<<16)+(gg<<8)+b).toString(16).slice(1);
  shadeCache.set(key,out);
  return out;
}

/* Deterministic helpers (Migration Guide §2): fresh solver choices come from
   srand(); every variant look comes from whash() so it is stable. */
function srand(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function whash(x, z){ const ax = x + windowGX*GSIZE, az = z + windowGZ*GSIZE; return (((ax*73856093) ^ (az*19349663) ^ (seed*83492791)) >>> 0) % 1000 / 1000; }
const cellOf = v => Math.floor(v + N/2);
const inMap = (x,z) => x >= 0 && z >= 0 && x < N && z < N;
const K = (x,z) => inMap(x,z) ? kind[x][z] : 0;

/* ---- the location map (js/location-map.json) ----------------------------
   One geography drives both the scene and the journey map. Each 4x4-tile
   cell is sea, shallows, shore, desert, dunes, scrub, hills, mountains,
   oasis or plain; the scene generates its water, cliffs and greenery from
   it, and the wilderness map paints the same cells. One tile is 25 m. */
// Imported viewer scenes are merged before any map lookup or terrain build.
const GEO = window.MANNA_STATION_TERRAIN
  ? {...window.MANNA_LOCATION_MAP,grid:window.MANNA_STATION_TERRAIN.grid,heightLevels:window.MANNA_STATION_TERRAIN.heightLevels}
  : window.MannaTerrainScene
    ? window.MannaTerrainScene.resolveMap(window.MANNA_LOCATION_MAP,window.MANNA_TERRAIN_SCENES)
    : (window.MANNA_LOCATION_MAP || null);
const GEO_CELLS = GEO?.world?.cells || 0;
const GEO_CELL = GEO?.world?.cellTiles || 4;
const GEO_TILES = GEO?.world?.tiles || 0;
const GEO_M_PER_TILE = GEO?.world?.metersPerTile || 25;
const GEO_GRID = (GEO && Array.isArray(GEO.grid)) ? GEO.grid : [];
function geoCharAt(ax, az){
  if (!GEO_GRID.length) return 'D';
  const cx = Math.min(GEO_CELLS-1, Math.max(0, Math.floor(ax/GEO_CELL)));
  const cz = Math.min(GEO_CELLS-1, Math.max(0, Math.floor(az/GEO_CELL)));
  return GEO_GRID[cz]?.[cx] || 'D';
}
const geoIsWater = ch => ch === 'S' || ch === 's';
// Explicit authored elevation is absolute, independent of the streamed window.
function geoHeightAt(ax, az){
  if (!GEO?.heightLevels || ax < 0 || az < 0 || ax >= GEO_TILES || az >= GEO_TILES) return null;
  const cx=Math.floor(ax/GEO_CELL), cz=Math.floor(az/GEO_CELL);
  return GEO.heightLevels[cz*GEO_CELLS+cx] ?? null;
}
function fmtDist(tiles){
  const m = tiles * GEO_M_PER_TILE;
  return m >= 1000 ? (m/1000).toFixed(1) + ' km' : Math.round(m/5)*5 + ' m';
}

/* A wider courtyard keeps a clear aisle around the sanctuary and an open approach. */
const TBSIZE = { w: 8, l: 5 };
const TABERNACLE_FLAT_MARGIN = 4;
function tbRect(){
  const m = TABERNACLE_FLAT_MARGIN;
  return {
    x0: Math.max(m, Math.min(N - TBSIZE.w - m, Math.round(CAMP.x) - 4)),
    z0: Math.max(m, Math.min(N - TBSIZE.l - m, Math.round(CAMP.y) - Math.floor(TBSIZE.l / 2))),
  };
}
function tabernaclePad({ x0, z0 } = tbRect(), margin = TABERNACLE_FLAT_MARGIN){
  return (x,z) => x >= x0 - margin && x < x0 + TBSIZE.w + margin
    && z >= z0 - margin && z < z0 + TBSIZE.l + margin;
}
function prepareTabernacleGround(){
  const { x0, z0 } = tbRect();
  const inCourt = (x, z) => x >= x0 && x < x0 + TBSIZE.w && z >= z0 && z < z0 + TBSIZE.l;
  const onPad = tabernaclePad({ x0, z0 });
  // A previously pitched court must release its old reserved cells.
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++){
    if (kind[x][z] === K_TAB && !inCourt(x,z)) kind[x][z] = 0;
  }
  for (let x = x0 - TABERNACLE_FLAT_MARGIN; x < x0 + TBSIZE.w + TABERNACLE_FLAT_MARGIN; x++){
    for (let z = z0 - TABERNACLE_FLAT_MARGIN; z < z0 + TBSIZE.l + TABERNACLE_FLAT_MARGIN; z++){
      if (!inMap(x,z)) continue;
      ter[x][z] = gtype[x][z] = palm[x][z] = 0;
      TH[x][z] = GROUND_Y;
      if (inCourt(x,z)) kind[x][z] = K_TAB;
    }
  }
  if (dunes.some(stamp => stamp.cells.some(([x,z]) => onPad(x,z)))){
    for (const stamp of dunes) for (const [x,z] of stamp.cells) dune[x][z] = -1;
    dunes = dunes.filter(stamp => !stamp.cells.some(([x,z]) => onPad(x,z)));
    dunes.forEach((stamp, id) => {
      stamp.id = id;
      for (const [x,z] of stamp.cells) dune[x][z] = id;
    });
  }
}

/* Dune stamps: @ = sand mound tile. Rotated and flipped at placement. */
const DSTAMPS = [["@"],["@@"],["@@@"],["@@","@@"],["@@@","@@@"],["@@@","@@@","@@@"],["@@@","-@@","--@"],["@@-","-@@","--@"],["@--","@@@"],["-@-","@@@","-@-"],["@@-","-@@"],["@-@","@@@"],["@@@","@--","@--"],["@@","@-","@@"],["@@@","@-@"]];
function stampCells(pat, rot, flip){
  let cs = [];
  pat.forEach((row, r) => { for (let c=0;c<row.length;c++) if (row[c]==='@') cs.push([c,r]); });
  for (let i=0;i<rot;i++) cs = cs.map(([c,r]) => [-r,c]);
  if (flip) cs = cs.map(([c,r]) => [-c,r]);
  const mx = Math.min(...cs.map(a=>a[0])), mz = Math.min(...cs.map(a=>a[1]));
  return cs.map(([c,r]) => [c-mx, r-mz]);
}

/* Smooth ground height under a creature: bilinear between tile centres. */
/* gyAt takes GAMEPLAY coordinates (a tile's height TH[i][j] sits at gameplay
   (i,j)); convert to mesh space with +N/2-.5 when reading world positions.
   The old +N/2 offset shifted every gameplay lookup by ~23 tiles, which no
   one noticed on flat ground but broke picking, ghosts and part heights on
   every hill. */
function gyAt(x, z){
  const i = Math.floor(x), j = Math.floor(z), fu = x-i, fv = z-j;
  const src = THV.length ? THV : TH;
  const h = (a,b) => (inMap(a,b) ? src[a][b] : GROUND_Y);
  return (h(i,j)*(1-fu) + h(i+1,j)*fu)*(1-fv) + (h(i,j+1)*(1-fu) + h(i+1,j+1)*fu)*fv;
}
/* A placement must fit its whole footprint on dry, even ground, not
   merely have a walkable centre. Tile centres are integer coordinates
   (WT), with boundaries half a tile away. Reject cliff transitions,
   Sinai's rock and dunes before the renderer can pitch anything there. */
function placementGroundSafe(x,y,radius=.65){
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  const cx=Math.round(x),cy=Math.round(y);
  if(!inMap(cx,cy))return false;
  const level=ter[cx][cy];
  if(level>=2)return false;
  for(let i=Math.floor(x-radius+.5);i<=Math.floor(x+radius+.5);i++)
    for(let j=Math.floor(y-radius+.5);j<=Math.floor(y+radius+.5);j++){
      if(i<1||j<1||i>N-2||j>N-2||gtype[i][j]===2||ter[i][j]!==level||
         sinaiG[i]?.[j]||dune[i]?.[j]>=0)return false;
    }
  return true;
}
function nearestPlacementGround(x,y,radius=.65,available=()=>true,limit=12){
  const cx=Math.round(x),cy=Math.round(y);
  let best=null,score=Infinity;
  for(let i=cx-limit;i<=cx+limit;i++)for(let j=cy-limit;j<=cy+limit;j++){
    const d=Math.hypot(i-x,j-y);
    if(d>=score||d>limit||!placementGroundSafe(i,j,radius)||!available(i,j))continue;
    best={x:i,y:j};score=d;
  }
  return best;
}
/* World-space variant for callers holding mesh coordinates (animals). */
function gyAtW(wx, wz){
  return gyAt(wx + N/2 - .5, wz + N/2 - .5);
}
/* Creatures cannot cross a cliff (2 or more levels between tiles). */
function cliffBetween(x0,z0,x1,z1){
  const a = cellOf(x0), b = cellOf(z0), c = cellOf(x1), d = cellOf(z1);
  if (!inMap(a,b) || !inMap(c,d)) return true;
  return Math.abs(ter[a][b] - ter[c][d]) >= 2;
}

/* Named pools the journey depends on: the sea behind the Red Sea Shore, the
   springs of Marah and Elim, Rephidim's rock, the oasis near the camp and a
   small wilderness pool. Each is a pond (gtype 2) ringed by grass. */
/* Centre-grid springs, in the stable absolute frame so they sit over the
   same world tiles whichever window is loaded. */
const POOL_SITES = [
  { x:198.5, y:228.5, r:3.2 },
  { x:229.5, y:199.5, r:2.1 },
  { x:200.5, y:206.5, r:1.9 },
  { x:222.5, y:235.0, r:2.2 },
  { x:215.0, y:212.0, r:1.5 },
  { x:236.0, y:225.0, r:1.3 }
];
const absToLocal = (ax2, ay2) => ({ x: ax2 - windowGX*GSIZE, y: ay2 - windowGZ*GSIZE });

function newGrids(){
  ter = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  gtype = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  kind = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  lvl = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  palm = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  dune = Array.from({length:N_MAX}, () => new Int16Array(N_MAX).fill(-1));
  TH = Array.from({length:N_MAX}, () => new Float32Array(N_MAX));
  dunes = [];
  dcl = [];
}

function stampPond(cx, cy, r, ring = 1.8){
  const x0 = Math.max(0, Math.floor(cx-r-ring)), x1 = Math.min(N-1, Math.ceil(cx+r+ring));
  const y0 = Math.max(0, Math.floor(cy-r-ring)), y1 = Math.min(N-1, Math.ceil(cy+r+ring));
  for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++){
    const d = Math.hypot(x+.5-cx, y+.5-cy) + (hash(x,y)-.5)*.5;
    if (d < r){
      gtype[x][y] = 2;
      // A procedural spring over a height-edited cell must stay at water level.
      if (geoHeightAt(absTileX(x),absTileY(y)) !== null && sinaiLevel(x,y) === 0) ter[x][y] = 0;
    }
    else if (d < r + ring && gtype[x][y] === 0) gtype[x][y] = 1;
  }
}

/* Flatten a campsite for pitching: hills are levelled and grass cleared,
   while pond water (a drinking source — the oasis the camp settles around)
   and the Tabernacle court survive. */
function flattenAt(cx,cy,r){
  for (let x=Math.max(0,Math.floor(cx-r));x<=Math.min(N-1,Math.ceil(cx+r));x++)
    for (let y=Math.max(0,Math.floor(cy-r));y<=Math.min(N-1,Math.ceil(cy+r));y++)
      if (Math.hypot(x-cx,y-cy) <= r && kind[x][y] !== K_TAB && gtype[x][y] !== 2){
        ter[x][y] = 0; gtype[x][y] = 0; palm[x][y] = 0; TH[x][y] = GROUND_Y;
      }
}

/* The Mount Sinai massif: a terraced mountain west of the camp, four levels
   tall, with a winding ramp carved into its flank so Moses can climb to the
   summit. Sandstone up the slopes; granite purple only on the top third
   (levels 3-4). Off the ramp its tiles are solid rock (blocked). */
const SINAI = { x: CAMP_GRID*0 + 205.5, z: 222, mr: 4.7, ph: 1.3, levels: 4, lvh: .5, path0: -.5, turns: 1.9 };
function sinaiGeomLocal(x, y){
  // callers pass window-local tile coordinates; the massif is absolute
  const ax = absTileX(x), az = absTileY(y);
  const d = Math.hypot(ax-SINAI.x, az-SINAI.z), an = Math.atan2(az-SINAI.z, ax-SINAI.x);
  const edge = SINAI.mr*(.92 + .16*Math.sin(an*3 + SINAI.ph));
  return { d, an, edge, t: 1 - d/edge };
}
function sinaiGeom(x, y){ return sinaiGeomLocal(x, y); }
function sinaiLevel(x, y){
  const g = sinaiGeom(x, y);
  if (g.t <= 0) return 0;
  if (g.t > .72) return SINAI.levels;                       // summit plateau
  const crag = .5 + .5*Math.sin(g.an*4 + SINAI.ph*2)*Math.sin(g.d*1.3 + SINAI.ph);
  return Math.max(0, Math.min(SINAI.levels-1, Math.floor(g.t*SINAI.levels + crag*.9)));
}
/* The climbing ramp: a spiral path wound from the south-east rim to the
   summit (carved by carveSinaiRamp, which grades every path tile so the
   climb never rises more than one level per step). */
function sinaiRampTiles(){
  const pts = [], NPTS = 260;
  for (let i=0;i<=NPTS;i++){
    const s = i/NPTS, an = SINAI.path0 + s*SINAI.turns*Math.PI*2;
    const edge = SINAI.mr*(.92 + .16*Math.sin(an*3 + SINAI.ph));
    const r = edge*(1 - s*.94);
    pts.push({ x: SINAI.x + Math.cos(an)*r, z: SINAI.z + Math.sin(an)*r, s });
  }
  return pts;
}
function carveSinaiRamp(){
  rampG = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  const pts = sinaiRampTiles();
  let prev = 0;
  for (const pt of pts){
    // ramp points live in absolute tile space; tiles are window-local
    const i = Math.floor(pt.x - windowGX*GSIZE), j = Math.floor(pt.z - windowGZ*GSIZE);
    if (!inMap(i,j) || sinaiLevel(i, j) <= 0) continue;
    const natural = sinaiLevel(i, j);
    const lvl = Math.max(prev-1, Math.min(natural, prev+1));
    if (lvl <= 0){ prev = 0; continue; }
    // grade a two-tile-wide tread so continuous movement can follow it
    for (const [a,b] of [[i,j],[i+1,j],[i,j+1],[i-1,j],[i,j-1]]){
      if (!inMap(a,b) || sinaiLevel(a,b) <= 0) continue;
      const nl = Math.max(prev-1, Math.min(sinaiLevel(a,b), prev+1));
      if (nl <= 0) continue;
      ter[a][b] = nl; rampG[a][b] = 1;
    }
    prev = lvl;
  }
}
/* Per-grid hill sets: pure functions of (worldSeed, grid), cached, so every
   grid generates identically no matter which window it is loaded into. */
const gridHillsCache = new Map();
function hillsForGrid(gx, gz){
  const key = gx+','+gz;
  let h = gridHillsCache.get(key);
  if (h) return h;
  if (gx === CAMP_GRID && gz === CAMP_GRID){
    h = { phase: hillPhase, hills: terrainHills, center: true };
  } else {
    const r = srand((tileHash2(gx*3+1, gz*5+7, seed ^ 0x51ab)*1e9)|0);
    const phase = [r()*9, r()*9, r()*9, r()*9];
    const hills = [];
    for (let i=0;i<10;i++){
      const cx = 3 + r()*(GSIZE-6), cz = 3 + r()*(GSIZE-6), hr = 2.1 + r()*4.4;
      if (r() < .62) continue;
      if (Math.hypot(cx - (SINAI.x - gx*GSIZE), cz - (SINAI.z - gz*GSIZE)) < 8) continue;
      hills.push({ x:cx, y:cz, mr: Math.min(hr, 3.8), ph: r()*6 });
    }
    h = { phase, hills };
  }
  gridHillsCache.set(key, h);
  return h;
}
// null = normal procedural relief, 0–8 = explicit edit or protected flat
// ground. Protection is evaluated only for edited cells, leaving all old
// maps (including their procedural relief) unchanged.
function authoredTerrainLevel(x,y,ch=geoCharAt(absTileX(x),absTileY(y))){
  const ax=absTileX(x), az=absTileY(y), edit=geoHeightAt(ax,az);
  if (edit === null) return null;
  if (geoIsWater(ch) || gtype[x]?.[y] === 2) return 0;
  const sinai=sinaiGeomLocal(x,y);
  if (sinai.t > 0) return sinaiLevel(x,y);
  if (Math.hypot(x+.5-CAMP.x,y+.5-CAMP.y)<9 ||
      STATIONS.some(st => Math.hypot(x+.5-st.x,y+.5-st.y)<4.5) ||
      POOL_SITES.some(p=>Math.hypot(ax+.5-p.x,az+.5-p.y)<p.r+2.5)) return 0;
  return edit;
}
function tileTerrainLevel(x, y){
  const sl = sinaiLevel(x, y);
  if (sl > 0) return sl;
  const gx = Math.floor(absTileX(x)/GSIZE), gz = Math.floor(absTileY(y)/GSIZE);
  const lx = x + windowGX*GSIZE - gx*GSIZE, ly = y + windowGZ*GSIZE - gz*GSIZE;
  const gh = hillsForGrid(gx, gz);
  // Every station keeps a flat approach, in whatever grid it stands.
  if (STATIONS.some(st => Math.hypot(x+.5-st.x, y+.5-st.y) < 4.5)) return 0;
  // The location map shapes the land: water flats, green plains, dunes,
  // rolling hills and sheer mountain country.
  const ch = geoCharAt(absTileX(x), absTileY(y));
  const authored = authoredTerrainLevel(x,y,ch);
  if (authored !== null) return authored;
  if (geoIsWater(ch) || ch === 'B' || ch === 'G' || ch === 'O' || ch === 'K') return 0;
  if (ch === 'M') return 2 + (whash(absTileX(x)+13, absTileY(y)+7) < .45 ? 0 : 1);
  if (ch === 'H') return whash(absTileX(x)+7, absTileY(y)+3) < .22 ? 2 : 1;
  const f = .5 + .25*Math.sin(lx*.21 + gh.phase[0])*Math.cos(ly*.17 + gh.phase[1])
    + .2*Math.sin((lx+ly)*.13 + gh.phase[2]) + .1*Math.sin(lx*.4 + gh.phase[3])*Math.sin(ly*.35 + gh.phase[0]);
  let L = f > .8 ? 2 : f > .62 ? 1 : 0;
  for (const m of gh.hills){
    const d = Math.hypot(lx-m.x, ly-m.y), an = Math.atan2(ly-m.y, lx-m.x);
    if (d < m.mr*(.85 + .2*Math.sin(an*3 + m.ph))) L = Math.min(3, L+2);
  }
  if (!gh.center) return L;
  // centre grid: the ponds and the camp keep their ground open
  for (const p of POOL_SITES) if (Math.hypot(absTileX(x)+.5-p.x, absTileY(y)+.5-p.y) < p.r + 2.5) return 0;
  if (Math.hypot(x+.5-CAMP.x, y+.5-CAMP.y) < 9) return 0;
  return L;
}
function refreshHeights(x0, y0, x1, y1){
  for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++)
    TH[x][y] = gtype[x][y] === 2 ? GROUND_Y - .06 : GROUND_Y + ter[x][y]*LV;
}

/* Fenced 3x2 bedding pens for the flocks, away from the camp and stations,
   each with a one tile gate facing the camp (Desert Outpost §10e). */
function placePens(r){
  pens = [];
  const onPad = tabernaclePad();
  for (let n=0;n<600 && pens.length<4;n++){
    const x0 = 2 + Math.floor(r()*(N-7)), z0 = 2 + Math.floor(r()*(N-6));
    const cx = x0+1.5, czp = z0+1;
    const sgn = czp > CAMP.y ? -1 : 1;
    if (Math.hypot(cx-CAMP.x, czp-CAMP.y) < 9) continue;
    if (STATIONS.some(s => Math.hypot(cx-s.x, czp-s.y) < 6)) continue;
    if (pens.some(p => Math.hypot(p.x0+1.5-cx, p.z0+1-czp) < 6)) continue;
    let ok = true;
    for (let i=0;i<3 && ok;i++) for (let j=0;j<2;j++){
      if (!inMap(x0+i,z0+j) || onPad(x0+i,z0+j) || kind[x0+i][z0+j] || gtype[x0+i][z0+j] === 2 || ter[x0+i][z0+j] !== 0){ ok = false; break; }
    }
    const gz0 = sgn < 0 ? z0-1 : z0+2;
    for (const dz of [0,1]) for (const dx of [-1,0,1]){
      const x = x0+1+dx, z = gz0 + (sgn<0 ? -dz : dz);
      if (!inMap(x,z) || kind[x][z] || gtype[x][z] === 2 || ter[x][z] !== 0) ok = false;
    }
    if(ok)for(let x=x0-1;x<=x0+3;x++)for(let y=z0-1;y<=z0+2;y++){
      if(!inMap(x,y)||gtype[x][y]===2||ter[x][y]!==0)ok=false;
    }
    if (!ok) continue;
    for (let i=0;i<3;i++) for (let j=0;j<2;j++) kind[x0+i][z0+j] = K_PEN;
    pens.push({ x0, z0, sgn });
  }
}

function refreshShoreAndPalms(){
  shore = [];
  waterTiles = [];
  const onPad = tabernaclePad();
  for (let x=0;x<N;x++) for (let y=0;y<N;y++){
    if (gtype[x][y] === 2){ waterTiles.push({x,y}); continue; }
    if (!kind[x][y] && gtype[x][y] !== 2 && D4.some(([a,b]) => inMap(x+a,y+b) && gtype[x+a][y+b] === 2)) shore.push([x,y]);
  }
  for (let x=0;x<N;x++) for (let y=0;y<N;y++){
    if (kind[x][y] || gtype[x][y] === 2 || onPad(x,y)){ palm[x][y] = 0; continue; }
    const pondRing = gtype[x][y] === 1 && D4.some(([a,b]) => inMap(x+a,y+b) && gtype[x+a][y+b] === 2);
    const ax = absTileX(x), ay = absTileY(y);
    const ch = geoCharAt(ax, ay);
    // Greenery follows the location map: palms crowd the oases and the sea
    // shore, scrubland carries scattered acacia, the deep desert stays bare.
    const palmChance = ch === 'O' ? .2 : ch === 'B' ? .18 : ch === 'C' ? .09 : .04;
    palm[x][y] = (whash(ax,ay) < palmChance && gtype[x][y] === 0 && ter[x][y] === 0) || (pondRing && whash(ax+71,ay+13) < .4 && ter[x][y] === 0) ? 1 : 0;
  }
}

/* Dune groups: stamps placed on free flat sand away from the camp. With a
   location map loaded, the stamps land inside its dune-field cells. */
function placeDunes(r, bandStart = 0){
  const onPad = tabernaclePad();
  const kCells = [];
  if (GEO_GRID.length){
    for (let x=0;x<N;x+=GEO_CELL) for (let y=0;y<N;y+=GEO_CELL)
      if (geoCharAt(absTileX(x)+2, absTileY(y)+2) === 'K') kCells.push([x, y]);
  }
  for (let n=0;n<300 && dunes.length<34;n++){
    const pat = DSTAMPS[Math.floor(Math.pow(r(),1.1)*DSTAMPS.length)];
    const cs = stampCells(pat, Math.floor(r()*4), r() < .5);
    let x0, z0;
    if (kCells.length){
      const kc = kCells[Math.floor(r()*kCells.length)];
      x0 = kc[0] + Math.floor(r()*GEO_CELL);
      z0 = kc[1] + Math.floor(r()*GEO_CELL);
    } else {
      x0 = Math.max(bandStart-2, 1) + Math.floor(r()*(N-Math.max(bandStart-2,1)-4));
      z0 = 1 + Math.floor(r()*(N-4));
    }
    if (cs.some(([c,rr]) => {
      const x = x0+c, z = z0+rr;
      if (!inMap(x,z) || x < bandStart || onPad(x,z)) return true;
      return kind[x][z] || gtype[x][z] !== 0 || palm[x][z] || dune[x][z] >= 0 || ter[x][z] !== 0
        || Math.hypot(x-CAMP.x, z-CAMP.y) < 8
        || STATIONS.some(s => Math.hypot(x-s.x, z-s.y) < 4);
    })) continue;
    const id = dunes.length;
    cs.forEach(([c,rr]) => dune[x0+c][z0+rr] = id);
    dunes.push({ id, cells: cs.map(([c,rr]) => [x0+c, z0+rr]) });
  }
}
/* Drifted dunes that butt against cliff bases (Desert Outpost v8 §terrain):
   stamps on the low sand beside a massif, taller and shovelled toward the
   rock face. */
function placeDuneDrifts(r, bandStart = 0){
  const onPad = tabernaclePad();
  const cb = [];
  for (let x=0;x<N;x++) for (let z=0;z<N;z++)
    if (!kind[x][z] && gtype[x][z] === 0 && !palm[x][z] && dune[x][z] < 0
      && D4.some(([a,b]) => inMap(x+a,z+b) && ter[x+a][z+b] - ter[x][z] >= 2)) cb.push([x,z]);
  for (const [bx,bz] of cb){
    if (r() > .5 || dune[bx][bz] >= 0) continue;
    const pat = DSTAMPS[Math.floor(Math.pow(r(),1.1)*DSTAMPS.length)];
    const cs = stampCells(pat, Math.floor(r()*4), r() < .5);
    const x0 = bx-Math.floor(cs[0][0]), z0 = bz-Math.floor(cs[0][1]);
    if (cs.some(([c,rr]) => {
      const x = x0+c, z = z0+rr;
      if (!inMap(x,z) || x < bandStart || onPad(x,z)) return true;
      return kind[x][z] || gtype[x][z] !== 0 || palm[x][z] || dune[x][z] >= 0 || ter[x][z] !== ter[bx][bz]
        || Math.hypot(x-CAMP.x, z-CAMP.y) < 8
        || STATIONS.some(s => Math.hypot(x-s.x, z-s.y) < 4);
    })) continue;
    const id = dunes.length;
    cs.forEach(([c,rr]) => dune[x0+c][z0+rr] = id);
    dunes.push({ id, cells: cs.map(([c,rr]) => [x0+c, z0+rr]) });
  }
}
/* Drift direction for each dune tile leaning on a cliff, computed at draw
   time so it survives flattenAt() edits between rebuilds. */
function refreshDuneDrifts(){
  dcl = Array.from({length:N_MAX}, () => []);
  for (let x=0;x<N;x++) for (let z=0;z<N;z++){
    dcl[x][z] = null;
    if (dune[x][z] < 0) continue;
    for (const [a,b] of D4){
      if (inMap(x+a,z+b) && ter[x+a][z+b] - ter[x][z] >= 2){ dcl[x][z] = [a,b]; break; }
    }
  }
}

/* Build the world: tile grids, ponds, terrain levels, pens, palms and dunes.
   The ground mesh and every piece are drawn from this data afterwards. */
/* Springs the story guarantees: an oasis awaits at these stations. */
const WATER_STATIONS = { sinai:1, marah:1, elim:1, rephidim:1 };

/* Paint the location map into the tile grids: sea and shallows become water
   tiles, the plains of Moab turn grass green, every oasis cell gains a
   spring pool. Called at the start of buildTerrain, before the camp and the
   stations are flattened, so a halt can never sit in the water. */
let oasisCells = [];
function applyGeography(){
  oasisCells = [];
  if (!GEO_GRID.length) return;
  for (let x=0;x<N;x++) for (let y=0;y<N;y++){
    const ch = geoCharAt(absTileX(x), absTileY(y));
    if (geoIsWater(ch)) gtype[x][y] = 2;
    else if (ch === 'G'){ if (gtype[x][y] === 0) gtype[x][y] = 1; }
    else if (ch === 'O'){
      const cx = Math.floor(absTileX(x)/GEO_CELL), cz = Math.floor(absTileY(y)/GEO_CELL);
      if (!oasisCells.some(c => c.x === cx && c.z === cz)) oasisCells.push({ x: cx, z: cz });
    }
  }
  for (const oc of oasisCells){
    const lp = absToLocal(oc.x*GEO_CELL + GEO_CELL/2, oc.z*GEO_CELL + GEO_CELL/2);
    if (lp.x > -9 && lp.y > -9 && lp.x < N+9 && lp.y < N+9) stampPond(lp.x, lp.y, 2.6);
  }
}

/* Authoring preview uses five by five regions. The outer ring is a
   low-resolution landscape only: keep the existing three by three live
   simulation and its window-local save coordinates unchanged. */
const SCENE_GRIDS = 5;
function sceneRegionBounds(gx=windowGX, gz=windowGZ){
  const extra = (SCENE_GRIDS-WINDOW_GRIDS)/2;
  return {minGX:Math.max(0,gx-extra),maxGX:Math.min(GRID_N,gx+WINDOW_GRIDS+extra),
    minGZ:Math.max(0,gz-extra),maxGZ:Math.min(GRID_N,gz+WINDOW_GRIDS+extra)};
}
function sceneOuterRegions(gx=windowGX,gz=windowGZ){
  const b=sceneRegionBounds(gx,gz), regions=[];
  for(let z=b.minGZ;z<b.maxGZ;z++) for(let x=b.minGX;x<b.maxGX;x++){
    if(x>=gx&&x<gx+WINDOW_GRIDS&&z>=gz&&z<gz+WINDOW_GRIDS) continue;
    regions.push({gx:x,gz:z});
  }
  return regions;
}
function sceneViewBounds(){
  const b=sceneRegionBounds();
  return {minX:(b.minGX-windowGX)*GSIZE-N/2,maxX:(b.maxGX-windowGX)*GSIZE-N/2,
    minZ:(b.minGZ-windowGZ)*GSIZE-N/2,maxZ:(b.maxGZ-windowGZ)*GSIZE-N/2};
}
function buildTerrain(translateStations = true){
  seed = state.worldSeed || DEFAULT_WORLD_SEED;
  builtWorldSeed = seed;
  N = WIN;
  // centre the window on the camp grid (kept when only re-materialising)
  if (translateStations){
    windowGX = Math.max(0, Math.min(GRID_N-WINDOW_GRIDS, CAMP_GRID-1));
    windowGZ = Math.max(0, Math.min(GRID_N-WINDOW_GRIDS, CAMP_GRID-1));
  }
  newGrids();
  gridHillsCache.clear();
  // stations: absolute grid coordinates -> window-local
  if (translateStations) for (const st of STATIONS){ st.x = st.ax - windowGX*GSIZE; st.y = st.ay - windowGZ*GSIZE; }
  state.gridSeen = state.gridSeen || new Set();
  applyGeography();
  for (const p of POOL_SITES){ const lp = absToLocal(p.x, p.y); stampPond(lp.x, lp.y, p.r); }
  // The camp settles on a broad open plain (kept clear of hills, grass and
  // palms) with any spring or pond inside it untouched — the oasis the tents
  // and pens ring around.
  flattenAt(CAMP.x, CAMP.y, 8.5);
  STATIONS.forEach(s => flattenAt(s.x, s.y, 3.4));
  // Hills and mesas of the camp grid: smooth noise gives level steps; a few
  // mesas rise two levels with cliff edges. Outer grids generate their own
  // hill sets purely from the seed (see hillsForGrid).
  const r = srand(seed*7+3);
  hillPhase = [r()*9, r()*9, r()*9, r()*9];
  terrainHills = [];
  for (let i=0;i<15;i++){
    const cx = 3 + r()*(GSIZE-6), cy = 3 + r()*(GSIZE-6), hr = 2.1 + r()*4.4;
    if (Math.hypot(cx-CAMP.x, cy-CAMP.y) < 11) continue;
    if (STATIONS.some(s => Math.hypot(cx-s.x, cy-s.y) < 9)) continue;
    if (r() < .6) continue;   // a handful of mesas, the rest open desert
    terrainHills.push({ x:cx, y:cy, mr: Math.min(hr, 3.8), ph: r()*6 });
  }
  for (let x=0;x<N;x++) for (let y=0;y<N;y++) ter[x][y] = tileTerrainLevel(x, y);
  // springs in the eight outer grids of the window
  for (let gx=windowGX; gx<windowGX+WINDOW_GRIDS; gx++)
    for (let gz=windowGZ; gz<windowGZ+WINDOW_GRIDS; gz++){
      if (gx === CAMP_GRID && gz === CAMP_GRID) continue;
      const rr = srand((tileHash2(gx*5+3, gz*7+1, seed ^ 0x77aa)*1e9)|0);
      const n = 1 + Math.floor(rr()*2);
      for (let i=0;i<n;i++){
        const px = 6 + rr()*(GSIZE-12), pz = 6 + rr()*(GSIZE-12);
        if (Math.hypot(px + windowGX*GSIZE - SINAI.x, pz + windowGZ*GSIZE - SINAI.z) < 7) continue;
        if (geoIsWater(geoCharAt(gx*GSIZE + px, gz*GSIZE + pz))) continue;   // no springs in the sea
        stampPond((gx-windowGX)*GSIZE + px, (gz-windowGZ)*GSIZE + pz, 1.4 + rr()*1.4);
      }
    }
  // Springs where Scripture names water: Sinai, Marah, Elim, Rephidim.
  for (const st of STATIONS){
    if (!WATER_STATIONS[st.id]) continue;
    if (geoIsWater(geoCharAt(st.ax, st.ay + 5))) continue;
    stampPond(st.x + 5.5, st.y + 4.5, 2.3);
  }
  carveSinaiRamp();
  refreshHeights(0, 0, N-1, N-1);
  prepareTabernacleGround();
  placePens(r);
  refreshShoreAndPalms();
  placeDunes(r);
  placeDuneDrifts(r);
  if(!state.trial){for(const p of pens)for(let i=0;i<3;i++)for(let j=0;j<2;j++)kind[p.x0+i][p.z0+j]=0;pens=[];}
  markGridsSeen();
  rebuildGround();
}
/* ---- the shifting window -------------------------------------------------
   The loaded 3x3 grids follow Moses: when he crosses into a neighbouring
   grid, the window slides one grid over. Everything in window-local
   coordinates is translated by the same delta, then the new ground is
   generated purely from the world seed. */
function playerGridAbs(){
  return {
    gx: Math.floor(absTileX(state.player.x)/GSIZE),
    gz: Math.floor(absTileY(state.player.y)/GSIZE)
  };
}
function translateWindowEntities(dx, dz){
  const t = o => { o.x += dx; o.y += dz; };
  t(state.player);
  if(typeof translateJourneyRoute==='function')translateJourneyRoute(dx,dz);
  for (const p of people) t(p);
  for (const st of structures) t(st);
  for (const tent of campTents) t(tent);
  for (const d of decor) t(d);
  t(FIREP);
  for (const n of woodNodes) t(n);
  for (const n of rockNodes) t(n);
  for (const fc of foeCamps) t(fc);
  for (const p of pens) t(p);
  for (const st of STATIONS){ st.x += dx; st.y += dz; }
  CAMP.x += dx; CAMP.y += dz;
  if(typeof translateCampRepairSites==="function")translateCampRepairSites(dx,dz);
  for (const cs of state.campSites || []) { cs.x += dx; cs.y += dz; }
  for (const f of tentFires) t(f);
  const shiftKey = k => {
    const c = k.split(',').map(Number);
    return (c[0]+dx) + ',' + (c[1]+dz);
  };
  if (felled.size) felled = new Set([...felled].map(shiftKey));
  decorUsed = new Set([...decorUsed].map(shiftKey));
  state.explored = new Set([...state.explored].map(k => {
    const x = Math.floor(k/1000), y = k - x*1000;
    return (x+dx)*1000 + (y+dz);
  }));
  refreshNodeCells();
}
function recenterWindow(pg){
  const cgx = Math.floor(absTileX(CAMP.x)/GSIZE), cgz = Math.floor(absTileY(CAMP.y)/GSIZE);
  // the camp's grid must stay inside the 3x3 window
  let nx = Math.max(cgx-(WINDOW_GRIDS-1), Math.min(cgx, pg.gx-1));
  let nz = Math.max(cgz-(WINDOW_GRIDS-1), Math.min(cgz, pg.gz-1));
  nx = Math.max(0, Math.min(GRID_N-WINDOW_GRIDS, nx));
  nz = Math.max(0, Math.min(GRID_N-WINDOW_GRIDS, nz));
  // Moving the window's first grid by dx grids changes every window-local
  // coordinate by the OPPOSITE tile delta.
  const dx = nx - windowGX, dz = nz - windowGZ;
  if (!dx && !dz) return false;
  translateWindowEntities(-dx*GSIZE, -dz*GSIZE);
  windowGX = nx; windowGZ = nz;
  rebuildWindowGround();
  say(t('The camp looks upon new ground.'));
  return true;
}
/* Re-materialise the shifted window from the seed (entities untouched). */
function rebuildWindowGround(){
  buildTerrain(false);
  for(const d of decor){
    const radius=d.kind==='crate'?.25:.7;
    if(!placementGroundSafe(d.x,d.y,radius)){
      const spot=nearestPlacementGround(d.x,d.y,radius,(x,y)=>!kind[x][y]&&
        ![...campTents,...structures,...decor.filter(p=>p!==d),...woodNodes,...rockNodes].some(p=>Math.hypot(p.x-x,p.y-y)<1));
      if(spot)Object.assign(d,spot);
    }
    if(d.kind==='fire'){FIREP.x=d.x;FIREP.y=d.y;}
  }
  markRebuild();
}

/* Remember which grids the journey has laid eyes on (minimap). */
function markGridsSeen(){
  for (let gx=windowGX; gx<windowGX+WINDOW_GRIDS; gx++)
    for (let gz=windowGZ; gz<windowGZ+WINDOW_GRIDS; gz++)
      state.gridSeen.add(gx+','+gz);
}

/* ------------------------ the widening wilderness ----------------------
   The known world starts at N0 tiles and grows in rings of EXT_STEP as the
   journey advances and the camp migrates. New ground is a pure function of
   the world seed — same seed, same land — and tiles already revealed are
   never regenerated, so the ground is remembered across the whole journey
   and survives save/load. */
const EXT_STEP = 8;



function syncWorldExtent(){
  // The 3x3 window is always fully materialised; the world grows by shifting
  // the window (see recenterWindow), not by extending a square.
  return false;
}

/* Massifs for new land: jittered over an 8-tile grid, pure per grid cell. */
/* Massifs for new land: jittered over an 8-tile grid, pure per grid cell. */
function extensionHills(x0,y0,x1,y1,out){
  const cs = 8;
  for (let cx=Math.floor((x0-1)/cs);cx<=Math.floor(x1/cs);cx++){
    for (let cy=Math.floor((y0-1)/cs);cy<=Math.floor(y1/cs);cy++){
      if (tileHash2(cx*2+1, cy*2+3, seed ^ 0x51ab) < 0.42) continue;
      const hx = cx*cs + 1.5 + tileHash2(cx+7, cy+11, seed) * (cs-3);
      const hy = cy*cs + 1.5 + tileHash2(cx+13, cy+5, seed) * (cs-3);
      if (hx < x0-1 && hy < y0-1) continue;
      if (Math.hypot(hx-CAMP.x, hy-CAMP.y) < 11) continue;
      if (STATIONS.some(s => Math.hypot(hx-s.x, hy-s.y) < 9)) continue;
      out.push({ x:hx, y:hy, mr: 1.8 + tileHash2(cx+3, cy+17, seed)*2.2,
        ph: tileHash2(cx+21, cy+29, seed)*6 });
    }
  }
}

/* Grow the world from N to newN. The old square is never touched. */
/* Grow the world from N to newN. The old square is never touched; new ground
   is a pure function of the world seed, so the land survives save/load. */
function extendWorld(newN){
  newN = Math.min(N_MAX, Math.max(N, Math.floor(newN)));
  if (newN <= N || !kind.length) return false;
  const oldN = N;
  const hills = (terrainHills || []).slice();
  extensionHills(oldN-6, oldN-6, newN, newN, hills);
  for (let x=0;x<newN;x++) for (let y=0;y<newN;y++){
    if (x < oldN && y < oldN) continue;
    let L = 0;
    if (!(Math.hypot(x+.5-CAMP.x, y+.5-CAMP.y) < 9) && !STATIONS.some(s => Math.hypot(x+.5-s.x, y+.5-s.y) < 4.5)){
      const f = .5 + .25*Math.sin(x*.21 + hillPhase[0])*Math.cos(y*.17 + hillPhase[1])
        + .2*Math.sin((x+y)*.13 + hillPhase[2]) + .1*Math.sin(x*.4 + hillPhase[3])*Math.sin(y*.35 + hillPhase[0]);
      L = f > .8 ? 2 : f > .62 ? 1 : 0;
      for (const m of hills){
        const d = Math.hypot(x-m.x, y-m.y), an = Math.atan2(y-m.y, x-m.x);
        if (d < m.mr*(.85 + .2*Math.sin(an*3 + m.ph))) L = Math.min(3, L+2);
      }
    }
    const authored=authoredTerrainLevel(x,y);
    ter[x][y] = authored===null?L:authored;
  }
  // Water sources in the new land, so fresh ground can be lived on.
  for (let k=oldN;k<newN;k+=EXT_STEP){
    const px = oldN - 4 + tileHash2(k, 51, seed) * (EXT_STEP + 8);
    const py = oldN - 4 + tileHash2(k, 77, seed) * (EXT_STEP + 8);
    if (px < oldN - 2 || py < oldN - 2 || px > newN - 3 || py > newN - 3) continue;
    if (Math.hypot(px-CAMP.x, py-CAMP.y) < 9) continue;
    if (STATIONS.some(s => Math.hypot(px-s.x, py-s.y) < 7)) continue;
    stampPond(px, py, 1.6 + tileHash2(k, 91, seed)*0.9);
  }
  terrainHills = hills;
  N = newN;
  for (let x=0;x<newN;x++) for (let y=0;y<newN;y++){
    if (x < oldN && y < oldN) continue;
    TH[x][y] = gtype[x][y] === 2 ? GROUND_Y - .06 : GROUND_Y + ter[x][y]*LV;
  }
  refreshShoreAndPalms();
  placeDunes(srand(seed ^ oldN), oldN-4);
  placeDuneDrifts(srand(seed ^ (2*oldN)), oldN-4);
  decorateBand(oldN, newN);
  rebuildGround();
  markRebuild();
  return true;
}


/* Gathering trees and boulders for freshly revealed ground (the gameplay
   nodes; scenery comes from the dressing pass of build()). */
function decorateBand(oldN, newN){
  const key = (x,y) => Math.floor(x) + ',' + Math.floor(y);
  const inBand = (x,y) => x >= oldN || y >= oldN;
  const onPad=tabernaclePad();
  const freeB = (x,y,r=0.4) => {
    if (x<1||x>N-2||y<1||y>N-2) return false;
    if (!inBand(x,y)) return false;
    const tx = Math.floor(x), ty = Math.floor(y);
    if (onPad(tx,ty) || kind[tx][ty] || ter[tx][ty] > 0 || !placementGroundSafe(x,y,r||.25)) return false;
    if (decorUsed.has(key(x,y))) return false;
    if (Math.hypot(x-CAMP.x,y-CAMP.y) < TABERNACLE_RADIUS + 0.7) return false;
    return true;
  };
  // Gathering trees and boulders scattered through the band.
  const n = Math.ceil(((newN-oldN) * newN) / 190);
  for (let i=0;i<n;i++){
    const x = oldN - 3 + tileHash2(i*7+1, oldN, seed ^ 0x3f21) * (newN-oldN+3);
    const y = oldN - 3 + tileHash2(i*7+5, oldN, seed ^ 0x3f21) * (newN-oldN+3);
    const pick = tileHash2(i*7+9, oldN, seed ^ 0x3f21);
    if (pick < 0.3){
      if (freeB(x,y,0.2)){
        woodNodes.push({ x, y, wood:18, max:18, claimedBy:null, h:tileHash2(x,y,seed)*6.28 });
        decorUsed.add(key(x,y));
      }
    } else if (pick < 0.5){
      if (freeB(x,y,0.4)){
        rockNodes.push({ x, y, stone:12, max:12, h:tileHash2(x,y,seed)*6.28, rv:Math.floor(tileHash2(x*3,y*5,seed)*4) });
        decorUsed.add(key(x,y));
      }
    }
  }
}

/* ---------------------------- migration ------------------------------ */

/* Exhaustion means an actual survival shortage, not a harvest total.
   In the campaign, the player chooses whether to relocate for water or wood.
   Trials retain automatic migration only when drinking water is unavailable. */
function areaExhausted(){
  if (state.trial) return state.campWater <= 0 && !waterNearCamp(CAMP);
  return campRelocationReason() !== null;
}

/* A camp site beside a particular station: the pillar leads Israel there,
   and the camp pitches within sight of the landmark. */
function findCampSiteNear(st){
  let best = null, bestScore = -1;
  for (let i=0;i<520;i++){
    const a = rnd()*Math.PI*2, r = 7.5 + rnd()*4.5;
    const x = st.x + Math.cos(a)*r, y = st.y + Math.sin(a)*r;
    if (x < 6 || y < 6 || x > N-7 || y > N-7) continue;
    if (blocked(x, y)||!placementGroundSafe(x,y,.8)) continue;
    if (Math.hypot(x-st.x, y-st.y) < 5.5) continue;
    // Dense canonical halts are separately authored. Unreached/future markers
    // must not veto every possible pitch near the currently requested stop.
    if (STATIONS.some((o,j)=>o!==st&&!o.prologue&&
      (state.trial?j<8:state.visited.has(j))&&Math.hypot(x-o.x,y-o.y)<(state.trial?13:3.2))) continue;
    if ((state.campSites||[]).some(c => Math.hypot(x-c.x, y-c.y) < (state.trial?10:2.5))) continue;
    let open = 0, waterNear = 0;
    for (let dx=-6;dx<=6;dx+=2) for (let dy=-6;dy<=6;dy+=2){
      const tx = Math.floor(x)+dx, ty = Math.floor(y)+dy;
      if (tx<1||ty<1||tx>N-2||ty>N-2) continue;
      if (!blocked(tx,ty) && ter[tx][ty] === 0) open++;
      if (gtype[tx][ty] === 2) waterNear = 1;
    }
    const score = open + (waterNear ? 14 : 0) - r*1.5;
    if (score > bestScore){ bestScore = score; best = {x,y}; }
  }
  return best;
}

function findCampSite(requireWater = false, requireWood = false, relaxed = false){
  let best = null, bestScore = -1;
  const consider=(x,y)=>{
    if (blocked(x,y)||!placementGroundSafe(x,y,.8)) return;
    if (Math.hypot(x-CAMP.x, y-CAMP.y) < (relaxed?9:13)) return;
    if (STATIONS.some((s,i) => (!relaxed||state.visited.has(i)||s===currentStation())&&Math.hypot(x-s.x,y-s.y)<(relaxed?5:9))) return;
    if ((state.campSites||[]).some(c => Math.hypot(x-c.x, y-c.y) < (relaxed?5:10))) return;
    if (requireWater && !waterNearCamp({x,y})) return;
    if (requireWood && !woodNodes.some(n => n.wood>0 && Math.hypot(n.x-x,n.y-y)<=18)) return;
    // Open sand scores best; a nearby water source is a small bonus.
    let open = 0, waterNear = 0;
    for (let dx=-6;dx<=6;dx+=2) for (let dy=-6;dy<=6;dy+=2){
      const tx = Math.floor(x)+dx, ty = Math.floor(y)+dy;
      if (tx<1||ty<1||tx>N-2||ty>N-2) continue;
      if (!blocked(tx,ty) && ter[tx][ty] === 0) open++;
      if (gtype[tx][ty] === 2) waterNear = 1;
    }
    const score = open + (waterNear ? 8 : 0) - Math.abs(Math.hypot(x-CAMP.x,y-CAMP.y)-15)*0.2;
    if (score > bestScore){ bestScore = score; best = {x,y}; }
  };
  for(let i=0;i<420;i++)consider(5+rnd()*(N-10),5+rnd()*(N-10));
  // Random sampling can miss a narrow wooded shore. Search actual grid
  // locations as a fallback, respecting every original safety constraint.
  if(!best&&(requireWater||requireWood)){
    for(let x=5;x<N-5;x+=(relaxed?1:2))for(let y=5;y<N-5;y+=(relaxed?1:2))consider(x,y);
  }
  return best;
}

/* Pack the camp and pitch it again at a new site: defences go into the store
   for the player to set up again, tents re-pitch in the tribal quarters, and
   the ground itself is flattened and re-painted. */
function migrateCamp(site){
  const target = site || findCampSite();
  if (!target) return false;
  // Pack defences for the player to re-set at the new camp.
  for (const st of structures){
    if (st.kind === 'sentry' || st.kind === 'tower') packCampDefense(st);
  }
  const playerBuildings = structures.filter(s => !s.tribalAuto && ['tent','pen','granary'].includes(s.kind));
  structures = playerBuildings.map(s => ({ ...s }));

  state.campSites.push({ x:CAMP.x, y:CAMP.y, d:state.day });
  if (state.campSites.length > 8) state.campSites.shift();
  const oldX = CAMP.x, oldY = CAMP.y;
  CAMP.x = target.x; CAMP.y = target.y;
  if(typeof relocateCampRepairSites==="function")relocateCampRepairSites(oldX,oldY,CAMP.x,CAMP.y);
  else state.ruinedCampTents=[];
  syncWorldExtent();

  flattenAt(CAMP.x, CAMP.y, 8.5);
  prepareTabernacleGround();
  refreshShoreAndPalms();
  rebuildGround();
  markRebuild();

  const savedTribes = state.tribeStats, savedPeople = people;
  buildDecor();
  state.tribeStats = savedTribes;
  people = savedPeople;
  // Moses and the camera come with the camp; any walk in progress ends.
  if (state.player) placePlayerAtCamp();
  camX = 0; camY = 0;
  // Old paddocks stand empty on the abandoned ground; new ones are laid out.
  for (let x=0;x<N;x++) for (let y=0;y<N;y++) if (kind[x][y] === K_PEN) kind[x][y] = 0;
  pens = [];
  // Restore civic structures after rebuilding the surrounding scenery.
  structures = playerBuildings;
  if(state.trial)placePens(srand((seed ^ Math.floor(CAMP.x*7 + CAMP.y*13))|0));
  // Re-home the same Israelites around the new camp; their traits and hoards
  // travel with them.
  for (const p of people){
    const a = rnd()*Math.PI*2, r = 2.6 + rnd()*5.4;
    let x = CAMP.x + Math.cos(a)*r, y = CAMP.y + Math.sin(a)*r;
    if (blocked(x,y)){ x = CAMP.x + (rnd()-0.5)*4; y = CAMP.y + (rnd()-0.5)*4; }
    p.hx = x; p.hy = y; p.x = x; p.y = y; p.wx = x; p.wy = y;
    p.target = null; p.task = 'idle'; p.t = rnd()*2; p.stuck = 0;
  }
  // Re-pitch paid civic buildings on safe ground; the grid pass will
  // also repair old saved positions. Preserve their identity and condition.
  for(const st of structures){
    const t=TRIBES.find(tr=>tr.name===st.tribe);
    const [dx,dy]=t?(QUARTER_DIRS[t.camp]||[0,1]):[0,1];
    const qx=st.kind==='granary'?CAMP.x-4.4:CAMP.x+dx*6.6;
    const qy=st.kind==='granary'?CAMP.y+3:CAMP.y+dy*6.6;
    const spot=nearestPlacementGround(qx,qy,.65,(x,y)=>!kind[x][y]&&
      !campTents.some(p=>Math.hypot(p.x-x,p.y-y)<1)&&
      !decor.some(p=>Math.hypot(p.x-x,p.y-y)<1)&&
      !structures.some(p=>p!==st&&Math.hypot(p.x-x,p.y-y)<1));
    if(spot)Object.assign(st,spot);
  }

  if(typeof applyCampRepairPitchDeficits==="function")applyCampRepairPitchDeficits();
  syncTribalCampBuildings();
  placePlayerAtCamp();
  camX = 0; camY = 0;
  revealAround(CAMP.x, CAMP.y, 6);
  manna = []; state.mannaSpawned = false;
  tentFires = [];
  raiders = []; state.raidSpawned = false;state.raidAlarm=null;state.raidDefense=null; updateRaidIndicator();
  state.areaHarvest = 0;
  state.campSupply = null; // Initialise against the new site on the next forecast.
  if (state.monthTracking) state.monthTracking.migrations = (state.monthTracking.migrations||0) + 1;
  state.faith = clamp(state.faith + 4, 0, 100);
  state.score += 40;
  return true;
}

/* Trial water emergencies may relocate at week's end; campaign decisions
   remain with the player in the muster panel. */
function checkMigration(){
  if (!state.trial || !areaExhausted()) return false;
  const site = findCampSite(true) || marchSite();
  const moved = !!site && migrateCamp(site);
  if (moved){
    say(t('Drinking water is unavailable here. Israel moves to fresh ground. Set the watchtowers and sentry posts again.'));
    playSfx('day', 0.3);
  }
  return moved;
}

let decorUsed = new Set();
let campTents = [];   // tribal-quarter tents: { x, y, tribe } — snapped into the tent grid at build time
let nodeCells = new Set();
// Prefer nearby pitches, but allow narrow coastal camps to fan out onto safe ground.
function campAutoPlacementRadius(){return Math.min(36,Math.ceil((CAMP_RADIUS+9)*Math.sqrt(typeof campPopulationRatio==="function"?campPopulationRatio():1)));}
function planStartingTents(isOpen){
  const candidates = [];
  const radius = campAutoPlacementRadius();
  for (let x = Math.max(1, Math.floor(CAMP.x - radius)); x <= Math.min(N-2, Math.ceil(CAMP.x + radius)); x++){
    for (let y = Math.max(1, Math.floor(CAMP.y - radius)); y <= Math.min(N-2, Math.ceil(CAMP.y + radius)); y++){
      const distance = Math.hypot(x-CAMP.x, y-CAMP.y);
      if (distance < 4 || distance > radius || !isOpen(x,y)) continue;
      if (Math.hypot(x-CAMP.x-2.9, y-CAMP.y+7.4) < 1.2 || Math.hypot(x-FIREP.x, y-FIREP.y) < 1) continue;
      candidates.push({ x, y, distance });
    }
  }
  const pitches = [];
  const taken = new Set();
  const quarters = new Map();
  // Pitch Levi nearest the sanctuary, then spread the other tribes across their quarters.
  const tribes = [...TRIBES].sort((a,b) => Number(b.name === 'Levi') - Number(a.name === 'Levi'));
  const preferred=tribes.map(tribe=>{
    const [dx,dy]=QUARTER_DIRS[tribe.camp]||[0,1];
    const index=quarters.get(tribe.camp)||0;
    quarters.set(tribe.camp,index+1);
    const offset=(index-1)*4;
    const tx=CAMP.x+dx*8-dy*offset,ty=CAMP.y+dy*8+dx*offset;
    const score=p=>tribe.name==='Levi'?p.distance:Math.hypot(p.x-tx,p.y-ty);
    return {tribe,ordered:[...candidates].sort((a,b)=>score(a)-score(b)),next:0};
  });
  // On narrow or rocky sites, share the available pitches fairly before
  // adding another row. Never leave the later tribes without any shelter.
  for(let round=0;round<10;round++)for(const entry of preferred){
    while(entry.next<entry.ordered.length&&taken.has(entry.ordered[entry.next]))entry.next++;
    if(entry.next>=entry.ordered.length)continue;
    const cell=entry.ordered[entry.next++];taken.add(cell);
    pitches.push({x:cell.x,y:cell.y,tribe:entry.tribe.name});
  }
  return pitches;
}

/* The base tent rows are a symbolic representation of the nation. Extra
   pitches and pens are tribal civic buildings, not player purchases. The
   bounded counts keep a late-game camp within the streamed scene. */
function tribeCampBuildingTargets(tribe,row){
  const population=Math.max(0,Number(row?.population)||0);
  const livestock=Math.max(0,Number(row?.livestock)||0);
  // Stagger symbolic household thresholds across the tribes so a healthy
  // growing nation adds a few pitches each year instead of all twelve
  // tribes crossing the same integer boundary together. A declining tribe
  // never gains pitches merely because of the calendar.
  const index=Math.max(0,TRIBES.findIndex(t=>t.name===tribe.name));
  const threshold=(index+.5)/Math.max(1,TRIBES.length);
  return {
    tent:population>0?Math.min(32,Math.max(1,Math.floor(10*population/Math.max(1,tribe.population)+threshold)+(row.familyProjects?.tent||0))):0,
    pen:livestock>0?Math.min(8,Math.ceil(livestock/25)):0
  };
}
function syncTribalCampBuildings({pensOnly=false,rows=state.tribeStats,ignoreRepairs=false}={}){
  if(state.trial)return false;
  const onPad=tabernaclePad(), occupied=()=>[...campTents,...structures,...decor,...woodNodes,...rockNodes,
    ...(!ignoreRepairs&&typeof campRepairReservedSites==="function"?campRepairReservedSites():[])];
  let changed=false;
  for(const tribe of TRIBES){
    const row=rows?.[tribe.name];
    if(!row)continue;
    const targets=tribeCampBuildingTargets(tribe,row);
    for(const type of pensOnly?['pen']:['tent','pen']){
      const matches=structures.filter(s=>s.kind===type&&s.tribe===tribe.name);
      const base=type==='tent'?campTents.filter(t=>t.tribe===tribe.name).length:0;
      const automatic=matches.filter(s=>s.tribalAuto);
      // Damaged pitches remain part of the requested layout, but missing
      // buildings require their assigned recovery crews; do not automatically
      // replace them at dawn or grow a replacement elsewhere.
      const deficit=!ignoreRepairs&&typeof campRepairDeficit==="function"?campRepairDeficit(type,tribe.name):0;
      const needed=Math.max(0,targets[type]-base-(matches.length-automatic.length)-deficit);
      if(automatic.length>needed){
        const remove=new Set(automatic.slice(needed));
        structures=structures.filter(s=>!remove.has(s));changed=true;
      }
      let left=needed-Math.min(needed,automatic.length);
      if(left<=0)continue;
      const [dx,dy]=QUARTER_DIRS[tribe.camp]||[0,1];
      const angle=(TRIBES.indexOf(tribe)/TRIBES.length)*Math.PI*2;
      const ux=dx||dy?dx:Math.cos(angle),uy=dx||dy?dy:Math.sin(angle);
      const tx=CAMP.x+ux*(type==='pen'?9:7),ty=CAMP.y+uy*(type==='pen'?9:7);
      // Candidate centers are integer tiles. Index only centers within the
      // original <1 distance from each occupied position, avoiding a full
      // scan of every existing tent for every candidate in a growing camp.
      const taken=new Set(), candidates=[];
      for(const st of occupied()){
        if(!Number.isFinite(st.x)||!Number.isFinite(st.y))continue;
        for(let x=Math.ceil(st.x-1);x<=Math.floor(st.x+1);x++)
          for(let y=Math.ceil(st.y-1);y<=Math.floor(st.y+1);y++)
            if(Math.hypot(st.x-x,st.y-y)<1)taken.add(x+','+y);
      }
      const radius=campAutoPlacementRadius();
      for(let x=Math.max(1,Math.floor(CAMP.x-radius));x<=Math.min(N-2,Math.ceil(CAMP.x+radius));x++)
        for(let y=Math.max(1,Math.floor(CAMP.y-radius));y<=Math.min(N-2,Math.ceil(CAMP.y+radius));y++){
          const d=Math.hypot(x-CAMP.x,y-CAMP.y);
          if(d<5||d>radius||onPad(x,y)||ter[x][y]!==0||!placementGroundSafe(x,y,.65))continue;
          if(STATIONS.some(s=>Math.hypot(s.x-x,s.y-y)<2.4))continue;
          if(taken.has(x+','+y)||kind[x][y]===K_PEN)continue;
          candidates.push({x,y,score:Math.hypot(x-tx,y-ty)});
        }
      candidates.sort((a,b)=>a.score-b.score||a.x-b.x||a.y-b.y);
      for(const spot of candidates.slice(0,left)){
        structures.push({kind:type,x:spot.x,y:spot.y,s:1,tribe:tribe.name,tribalAuto:true});changed=true;
      }
    }
  }
  if(changed)markRebuild();
  return changed;
}

function buildDecor(){
  people = []; woodNodes = []; rockNodes = []; structures = []; raiders = [];
  campTents = [];
  // Discard dynamic occupancy left over from the prior journey/site.
  for(let x=0;x<N;x++)for(let y=0;y<N;y++){
    if([K_TENT,K_SENTRY,K_TOWER,K_BUILD_PEN,K_GRANARY].includes(kind[x][y])){kind[x][y]=0;lvl[x][y]=0;}
  }
  const used = decorUsed = new Set();
  const onPad = tabernaclePad();
  const key = (x,y) => Math.floor(x) + ',' + Math.floor(y);
  const free = (x,y,r=0.8) => {
    if (x<1||x>N-2||y<1||y>N-2) return false;
    const tx = Math.floor(x), ty = Math.floor(y);
    if (onPad(tx,ty) || kind[tx][ty] || ter[tx][ty] > 0 || !placementGroundSafe(x,y,r||.25)) return false;
    if (used.has(key(x,y))) return false;
    if (Math.hypot(x-CAMP.x,y-CAMP.y) < TABERNACLE_RADIUS + 0.7) return false;
    if (STATIONS.some(s => Math.hypot(x-s.x,y-s.y) < 2.4)) return false;
    if (r > 0 && MATH_NEAR_WATER(x,y,r)) return false;
    return true;
  };
  function MATH_NEAR_WATER(x,y,r){
    const x0=Math.floor(x-r), x1=Math.ceil(x+r), y0=Math.floor(y-r), y1=Math.ceil(y+r);
    for (let i=Math.max(0,x0);i<=Math.min(N-1,x1);i++)
      for (let j=Math.max(0,y0);j<=Math.min(N-1,y1);j++)
        if (gtype[i][j] === 2 && Math.hypot(i-x,j-y) < r+0.7) return true;
    return false;
  }

  // Place the fixed camp props first, including the functional hearth.
  // On a coast, choose the nearest dry pitch instead of using a blind offset.
  decor=[];
  const clearProp=(x,y)=>!kind[x][y]&&!used.has(key(x,y))&&
    !STATIONS.some(st=>Math.hypot(st.x-x,st.y-y)<2.4);
  const addProp=(kind,x,y,r,s=1,h=0)=>{
    const spot=nearestPlacementGround(x,y,r,clearProp);
    if(!spot)return null;
    const prop={kind,...spot,s,h};decor.push(prop);used.add(key(spot.x,spot.y));return prop;
  };
  const hearth=addProp('fire',CAMP.x+3.2,CAMP.y+3.6,.7);
  if(hearth){FIREP.x=hearth.x;FIREP.y=hearth.y;}
  else{FIREP.x=CAMP.x;FIREP.y=CAMP.y;}
  const market=addProp('market',CAMP.x+2.9,CAMP.y-7.4,.7);
  if(market)for(let i=0;i<5;i++){
    const a=i/5*Math.PI*2+.6;
    addProp('crate',market.x+Math.cos(a)*1.15,market.y+Math.sin(a)*1.15,.25,.7,a);
  }
  // Reserve pens before the dense tent rows use every flat pitch.
  // Base pitches are generated deterministically before saved damage is restored.
  syncTribalCampBuildings({pensOnly:true,rows:seedTribeStats(),ignoreRepairs:true});
  for(const st of structures)used.add(key(st.x,st.y));
  campTents=planStartingTents((x,y)=>free(x,y,.65));
  for(const tent of campTents)used.add(key(tent.x,tent.y));

  // Acacia wood nodes around the camp.
  for (let i=0;i<9;i++){
    const a = i/9*Math.PI*2 + 0.35;
    const r = 6.4 + (i%3)*1.4;
    const x = CAMP.x + Math.cos(a)*r, y = CAMP.y + Math.sin(a)*r;
    if (free(x,y,0.2)){
      woodNodes.push({ x, y, wood:18, max:18, claimedBy:null, h:hash(x,y)*6.28 });
      used.add(key(x,y));
    }
  }

  // Collectible boulders — sources of stone for watchtowers and tools.
  rockNodes = [];
  for (let i=0;i<6;i++){
    const a = (i/6)*Math.PI*2 + 0.9;
    const r = 7.5 + (i%3)*1.6;
    const x = CAMP.x + Math.cos(a)*r, y = CAMP.y + Math.sin(a)*r;
    if (free(x,y,0.4)){
      rockNodes.push({ x, y, stone:12, max:12, h:hash(x,y)*6.28, rv:Math.floor(hash(x*3,y*5)*4) });
      used.add(key(x,y));
    }
  }

  // Israelites with colony-sim traits.
  const robes = ['#d8c9a8','#b9805a','#a9a07a','#c7b08a','#8f7a5c','#7f8fae','#b07a72'];
  const traitPool = [
    'greedy','greedy','greedy','greedy','greedy','greedy',
    'lazy','lazy','lazy','lazy','lazy',
    'murmurer','murmurer','murmurer','murmurer','murmurer',
    'faithful','faithful','faithful','faithful','faithful','faithful',
    'ordinary','ordinary','ordinary','ordinary','ordinary','ordinary'
  ];
  for (let i=0;i<traitPool.length;i++){
    const a = rnd()*Math.PI*2, r = 1.9 + rnd()*3.8;
    let x = CAMP.x + Math.cos(a)*r, y = CAMP.y + Math.sin(a)*r;
    if (!free(x,y,0)) { x = CAMP.x + (rnd()-0.5)*3; y = CAMP.y + (rnd()-0.5)*3; }
    people.push({
      name: HEBREW_NAMES[i % HEBREW_NAMES.length],
      x, y, hx:x, hy:y, wx:x, wy:y, t:rnd()*3, col:robes[i%robes.length], phase:rnd()*6.28,
      trait:traitPool[i], baseTrait:traitPool[i], tribe:pickTribe(),
      carry:0, hoard:0, woodCarry:0, task:'idle', target:null, work:0, stuck:0,
      counselCd:0, sick:false, murmurCd:2+rnd()*6, deposited:false, gatheredMonth:0
    });
  }
}
