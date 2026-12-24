import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../js/game/' + name, import.meta.url), 'utf8');
const world = read('03-world.js');
const core = read('01-boot-core.js');
const tribeStart = core.indexOf('const TRIBES =');
const tribes = core.slice(tribeStart, core.indexOf('\n];', tribeStart) + 3);
const quarters = core.match(/^const QUARTER_DIRS = .*$/m)[0];
const court = world.slice(world.indexOf('const TBSIZE'), world.indexOf('/* Dune stamps:'));
const tent = world.slice(world.indexOf('function campAutoPlacementRadius'), world.indexOf('function buildDecor'));

const sandbox = vm.createContext({});
vm.runInContext(`
  const N = 40, CAMP = {x:20,y:20}, FIREP = {x:20,y:24};
  const CAMP_RADIUS = 11, GROUND_Y = .3, K_TAB = 4;
  const inMap = (x,z) => x >= 0 && x < N && z >= 0 && z < N;
  const grid = value => Array.from({length:N}, () => Array(N).fill(value));
  const kind = grid(0), ter = grid(3), TH = grid(1.5), gtype = grid(2), palm = grid(1), dune = grid(-1);
  let dunes = [{id:0,cells:[[16,19],[15,19]]},{id:1,cells:[[3,3]]}];
  dune[16][19] = dune[15][19] = 0; dune[3][3] = 1;
  ${tribes}
  ${quarters}
  ${court}
  ${tent}
`, sandbox);

test('every tribe receives ten distinct dry tent pitches away from the court', () => {
  const result = vm.runInContext(`
    const pad = tabernaclePad();
    const result = planStartingTents((x,z) => !pad(x,z) && (x+z)%4 !== 0);
    ({ result, expected: TRIBES.map(tribe => tribe.name) });
  `, sandbox);
  assert.equal(result.result.length, result.expected.length * 10);
  assert.equal(new Set(result.result.map(({x,y}) => `${x},${y}`)).size, result.result.length);
  for (const name of result.expected) assert.equal(result.result.filter(tent => tent.tribe === name).length, 10, name);
});

test('limited flat ground is distributed across all twelve tribes rather than leaving a tribe without tents',()=>{
 const result=vm.runInContext(`planStartingTents((x,y)=>!tabernaclePad()(x,y)&&x>=20&&x<=23&&y>=25&&y<=31)`,sandbox);
 const counts=new Map();for(const st of result)counts.set(st.tribe,(counts.get(st.tribe)||0)+1);
 assert.equal(counts.size,12);
 assert.ok(Math.max(...counts.values())-Math.min(...counts.values())<=1);
});

test('the courtyard and margin are flat, and moving the court releases old cells', () => {
  const result = vm.runInContext(`
    prepareTabernacleGround();
    const first = tbRect();
    let flat = true;
    for (let x = first.x0 - TABERNACLE_FLAT_MARGIN; x < first.x0 + TBSIZE.w + TABERNACLE_FLAT_MARGIN; x++){
      for (let z = first.z0 - TABERNACLE_FLAT_MARGIN; z < first.z0 + TBSIZE.l + TABERNACLE_FLAT_MARGIN; z++){
        flat &&= ter[x][z] === 0 && TH[x][z] === GROUND_Y && gtype[x][z] === 0 && palm[x][z] === 0;
      }
    }
    const duneCleared = dunes.length === 1 && dune[16][19] === -1 && dune[3][3] === 0;
    CAMP.x = 32;
    prepareTabernacleGround();
    ({flat, duneCleared, old:kind[first.x0][first.z0], current:kind[tbRect().x0][tbRect().z0]});
  `, sandbox);
  assert(result.flat);
  assert(result.duneCleared);
  assert.equal(result.old, 0);
  assert.equal(result.current, 4);
});
