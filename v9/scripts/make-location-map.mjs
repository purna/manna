/**
 * make-location-map.mjs
 * ---------------------
 * Authors the geography of the MANNA wilderness and emits:
 *   js/location-map.json  — the canonical location map (biome grid + places)
 *   js/location-map.js    — the same data as `window.MANNA_LOCATION_MAP`,
 *                           loaded with a plain <script> so the game also
 *                           works when opened from file:// (no fetch).
 *
 * Run:  node scripts/make-location-map.mjs
 *
 * The world is the 9x9 supergrid of 48-tile regions (432x432 absolute tiles).
 * Biome cells are 4x4 tiles (108x108 cells). One tile is 25 m, so the whole
 * known wilderness is about 10.8 km across.
 *
 * Codes: S sea · s shallows · B shore sand · D open desert · K dune field ·
 *        C scrubland · H hills · M mountains · O oasis · G grassy plain
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const CELLS = 108;          // biome cells per side
const CELL = 4;             // tiles per cell
const WORLD = CELLS * CELL; // 432 absolute tiles per side

/* ------------------------- deterministic noise ------------------------- */
function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

/* ------------------------------ the grid ------------------------------- */
const g = Array.from({ length: CELLS }, () => Array(CELLS).fill('D'));
const put = (cx, cz, ch, onlyIf = null) => {
  if (cx < 0 || cz < 0 || cx >= CELLS || cz >= CELLS) return;
  if (onlyIf && !onlyIf.includes(g[cz][cx])) return;
  g[cz][cx] = ch;
};
const LAND = ['D', 'C', 'H', 'K', 'G', 'B', 'O'];

/** Ellipse blob in TILE coordinates with a noisy, organic edge. */
function blob(x0, z0, rx, rz, ch, seed = 1, onlyIf = null) {
  const span = 1.7;
  for (let cz = Math.floor((z0 - rz * span) / CELL); cz <= Math.ceil((z0 + rz * span) / CELL); cz++) {
    for (let cx = Math.floor((x0 - rx * span) / CELL); cx <= Math.ceil((x0 + rx * span) / CELL); cx++) {
      if (cx < 0 || cz < 0 || cx >= CELLS || cz >= CELLS) continue;
      const x = cx * CELL + 2, z = cz * CELL + 2;
      const n = 1 + 0.32 * Math.sin(x * 0.05 + seed * 3.1) * Math.sin(z * 0.045 + seed * 1.7)
        + 0.18 * (hash2(cx, cz, seed) * 2 - 1);
      if (Math.hypot((x - x0) / (rx * n), (z - z0) / (rz * n)) < 1) put(cx, cz, ch, onlyIf);
    }
  }
}
/** Axis-aligned tile rectangle (inclusive) -> cells. */
function region(x0, z0, x1, z1, ch, onlyIf = null) {
  for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++)
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) put(cx, cz, ch, onlyIf);
}

/* --------------------- 1. open land: scrub and dunes -------------------- */
blob(208, 168, 20, 16, 'C', 11);   // wilderness of Zin around Kadesh
blob(156, 214, 16, 14, 'C', 12);   // scrub west, toward Marah
blob(224, 120, 20, 14, 'C', 13);   // northern range scrub
blob(168, 276, 24, 18, 'K', 14);   // western dune sea
blob(224, 304, 20, 16, 'K', 15);   // southern dune sea

/* ------------------------------ 2. uplands ------------------------------ */
blob(140, 140, 18, 14, 'H', 8);    // wilderness of Paran foothills
blob(248, 138, 16, 12, 'H', 9);    // hills of Canaan, west of the Jordan
blob(200, 244, 12, 10, 'H', 10);   // Rephidim's rocky country

/* ---------------------------- 3. mountains ----------------------------- */
blob(204, 222, 12, 11, 'M', 2);    // Horeb — the massif of Mount Sinai
blob(258, 146, 14, 9, 'M', 3);     // Mount Nebo ridge, above the plains
blob(176, 276, 16, 10, 'M', 6);    // southern granite range
blob(196, 296, 12, 10, 'M', 7);

/* ------------------------- 4. plains of Moab --------------------------- */
blob(260, 180, 22, 16, 'G', 16);   // the good land, north-east of the camp
blob(288, 150, 12, 10, 'G', 17);

/* ------------------- 5. the sea: coast and shallows -------------------- */
/* The Great Sea (the Red Sea of the story) lies along the whole east. */
const COAST = [
  [0, 300], [60, 296], [110, 290], [140, 282], [170, 276], [190, 270],
  [210, 260], [226, 252], [240, 247], [252, 244], [266, 246], [286, 254],
  [310, 266], [340, 280], [380, 300], [432, 326],
];
function coastX(z) {
  const zz = Math.max(0, Math.min(WORLD, z));
  for (let i = 1; i < COAST.length; i++) {
    if (zz <= COAST[i][0]) {
      const [z0, x0] = COAST[i - 1], [z1, x1] = COAST[i];
      return x0 + (x1 - x0) * ((zz - z0) / Math.max(1, z1 - z0));
    }
  }
  return COAST[COAST.length - 1][1];
}
for (let cz = 0; cz < CELLS; cz++) {
  for (let cx = 0; cx < CELLS; cx++) {
    const x = cx * CELL + 2, z = cz * CELL + 2;
    const wob = coastX(z) + 2.2 * Math.sin(z * 0.05) + 1.6 * (hash2(cx, cz, 9) * 2 - 1);
    if (x > wob + CELL) put(cx, cz, 'S', LAND);
    else if (x > wob) put(cx, cz, 's', LAND);
  }
}

/* ------------------------- 6. the Jordan river -------------------------- */
/* Running south out of the hills of Canaan into the Great Sea. The camp
   never crosses it — that crossing is for Joshua. */
const JORDAN = [[270, 120], [274, 142], [277, 156], [279, 172]];
function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    best = Math.min(best, Math.hypot(x - (ax + vx * t), z - (az + vz * t)));
  }
  return best;
}
for (let cz = 0; cz < CELLS; cz++) for (let cx = 0; cx < CELLS; cx++) {
  const x = cx * CELL + 2, z = cz * CELL + 2;
  if (distToPolyline(x, z, JORDAN) < CELL * 0.6) put(cx, cz, 's', LAND);
}

/* --------------- 6b. the climbing road up Horeb ------------------------ */
/* The massif is sheer rock, so the cells from the Sinai halt to the foot of
   the ramp stay walkable foothill — Moses can always reach the climb. */
for (let cz = 0; cz < CELLS; cz++) for (let cx = 0; cx < CELLS; cx++) {
  const x = cx * CELL + 2, z = cz * CELL + 2;
  if (distToPolyline(x, z, [[215, 229], [209.5, 219.5], [205, 221]]) < 8) put(cx, cz, 'H', LAND);
}

/* ------------------------------ 7. oases ------------------------------- */
blob(182, 204, 6, 6, 'O', 18);     // Elim — twelve springs, seventy palms
blob(241, 213, 5, 5, 'O', 19);     // the well on the road to the sea
blob(195, 261, 5, 5, 'O', 20);     // a spring deep in the southern desert

/* ---------------- 8. guarantee ground under every halts ---------------- */
const PLACES = [
  { id: 'camp', name: 'The Camp', x: 216, z: 216, force: 'D' },
  { id: 'sinai', name: 'Mount Sinai', x: 215, z: 229, force: 'H' },
  { id: 'rephidim', name: 'Rephidim', x: 202, z: 242, force: 'H' },
  { id: 'marah', name: 'Waters of Marah', x: 174, z: 220, force: 'D' },
  { id: 'elim', name: 'Elim', x: 178, z: 202, force: 'O' },
  { id: 'sin', name: 'Wilderness of Sin', x: 184, z: 238, force: 'D' },
  { id: 'shore', name: 'The Red Sea Shore', x: 242, z: 236, force: 'B' },
  { id: 'kadesh', name: 'Kadesh-Barnea', x: 210, z: 178, force: 'C' },
  { id: 'moab', name: 'Plains of Moab', x: 252, z: 172, force: 'G' },
];
for (const p of PLACES) {
  const ccx = Math.floor(p.x / CELL), ccz = Math.floor(p.z / CELL);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const cx = ccx + dx, cz = ccz + dz;
    const cur = g[cz]?.[cx];
    if (!cur) continue;
    if (cur === 'S' || cur === 's') put(cx, cz, p.force === 'B' ? 'B' : 'D');
    else if (dx === 0 && dz === 0) put(cx, cz, p.force);
  }
}

/* ------------------------------- legend -------------------------------- */
const legend = {
  S: { name: 'Sea', color: '#2e7d96', water: true, walkable: false, note: 'Deep water — the Great Sea the camp crossed. Impassable in play.' },
  s: { name: 'Shallows', color: '#5fb0c4', water: true, walkable: false, note: 'Reed flats and shallows along coasts and rivers.' },
  B: { name: 'Shore sand', color: '#e8d8a8', water: false, walkable: true, note: 'The beach where the chariots sank.' },
  D: { name: 'Open desert', color: '#d9c08a', water: false, walkable: true, note: 'Gravel plain and hammada — most of the journey.' },
  K: { name: 'Dune field', color: '#eed6a0', water: false, walkable: true, note: 'Rolling sand hills; slow, heavy walking.' },
  C: { name: 'Scrubland', color: '#b5a26a', water: false, walkable: true, note: 'Dry acacia scrub; wood for the camp fires.' },
  H: { name: 'Hills', color: '#b08a5e', water: false, walkable: true, note: 'Low rocky hills with stone for building.' },
  M: { name: 'Mountains', color: '#8a6f85', water: false, walkable: false, note: 'Sheer massifs — impassable except where a ramp is carved (Sinai).' },
  O: { name: 'Oasis', color: '#7fae62', water: false, walkable: true, note: 'Palms and a spring; water and rest.' },
  G: { name: 'Grassy plain', color: '#93b462', water: false, walkable: true, note: 'The green plains of Moab, beside the Jordan.' },
};

/* ------------------------------ places --------------------------------- */
const places = PLACES.map(p => ({ id: p.id, name: p.name, ax: p.x, ay: p.z, biome: p.force }));
const springs = [
  { name: 'Marah spring', ax: 179.5, ay: 224.5, note: 'bitter until the tree is cast in' },
  { name: 'Elim spring', ax: 183.5, ay: 206.5, note: 'twelve springs and seventy palms' },
  { name: 'Camp oasis', ax: 215.0, ay: 212.0, note: 'the pool beside the camp' },
  { name: 'Rephidim rock', ax: 207.5, ay: 246.5, note: 'water from the rock at Horeb' },
];

/* ------------------------------- emit ---------------------------------- */
const doc = {
  id: 'manna-location-map',
  name: 'The Wilderness — from the Red Sea to the Plains of Moab',
  version: 1,
  world: {
    tiles: WORLD,
    supergrids: 9,
    gridSize: 48,
    cellTiles: CELL,
    cells: CELLS,
    metersPerTile: 25,
    kmAcross: Math.round(WORLD * 25 / 100) / 10,
    note: 'Absolute tile coordinates: ax/ay in 0..431 (9 supergrids x 48 tiles). grid rows run north (0) to south (107), columns west (0) to east (107); one character is a 4x4-tile cell (100 m).',
  },
  legend,
  grid: g.map(row => row.join('')),
  places: { camp: places[0], stations: places.slice(1), springs },
};

mkdirSync(join(ROOT, 'js'), { recursive: true });
writeFileSync(join(ROOT, 'js', 'location-map.json'), JSON.stringify(doc, null, 2) + '\n');
writeFileSync(join(ROOT, 'js', 'location-map.js'),
  '/* Generated from js/location-map.json by scripts/make-location-map.mjs — keep in sync. */\n' +
  'window.MANNA_LOCATION_MAP = ' + JSON.stringify(doc, null, 2) + ';\n');

console.log('Wrote js/location-map.json and js/location-map.js');
for (const p of PLACES) {
  const b = g[Math.floor(p.z / CELL)][Math.floor(p.x / CELL)];
  console.log(`  ${p.id.padEnd(9)} cell(${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}) = ${b} (wanted ${p.force})`);
}
const tally = {};
g.flat().forEach(c => tally[c] = (tally[c] || 0) + 1);
console.log('  biome cells:', Object.entries(tally).map(([k, v]) => k + ':' + v).join(' '));
