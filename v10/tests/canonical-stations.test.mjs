import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadCanonicalCatalog,compileCanonicalStations,compiledStationScripts} from '../../scripts/build-canonical-stations.mjs';
import {parseRegistry,validateAuthoredSite} from '../../scripts/import-terrain-scene.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const base=JSON.parse(fs.readFileSync(path.join(root,'v10/js/location-map.json'),'utf8'));
const {manifest,scenes}=loadCanonicalCatalog();
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(root,'examples/location/locations-terrain-wfc.js'),'utf8'),ctx);
const w=ctx.window.MannaLocationWFC;
const wet=code=>'Ss'.includes(code);
test('42 independent canonical Numbers 33 terrain files; correct identity, unique dry centers and safe assembly tiles',()=>{
 assert.equal(manifest.count,42);
 assert.equal(new Set(scenes.map(s=>s.grid.join(''))).size,42,'all terrain footprints are distinct');
 for(let i=0;i<42;i++){
  const e=manifest.stations[i],s=scenes[i];
  assert.equal(e.atlasOrder,i+1);assert.equal(e.id,s.siteId);assert.equal(s.size,40);
  assert.equal(s.center.x*4+2,e.anchor.ax);assert.equal(s.center.z*4+2,e.anchor.ay);
  assert.doesNotThrow(()=>validateAuthoredSite(s,base,root));
  const data={...s,grid:s.grid.map(r=>[...r])};
  // Sample every cell centre with the same geometry function both 3D engines use.
  for(let z=0;z<40;z++)for(let x=0;x<40;x++){
   const sample=w.worldSample(data,(x-20)*4+2,(z-20)*4+2);
   assert.ok(sample&&Number.isFinite(sample.relief)&&Number.isFinite(sample.level),e.id+' invalid relief '+x+','+z);
   assert.equal(sample.code,s.grid[z][x]);assert.equal(sample.wet,wet(sample.code));
   if(w.protectedCell(x,z)){assert.equal(sample.level,0);assert.equal(sample.wet,false);assert.equal(s.decorations[z*40+x],0);}
  }
 }
});
test('all station designs compile together without flooding any authored map cell; hand-edited Sinai retained',()=>{
 const {terrain,scenes:effectiveScenes}=compileCanonicalStations();
 const imported=parseRegistry(fs.readFileSync(path.join(root,'v10/js/location-terrain-scenes.js'),'utf8'));
 const sinai=imported.scenes.find(s=>s.siteId==='sinai');
 const compiled=globalThis.MannaTerrainScene.merge(base,imported);
 for(let z=0;z<108;z++)for(let x=0;x<108;x++)assert.equal(wet(terrain.grid[z][x]),wet(compiled.grid[z][x]),'default scene changed wet classification');
 assert.deepEqual(globalThis.MannaTerrainScene.validateScene(effectiveScenes[11]),sinai);
 for(let z=0;z<sinai.size;z++)for(let x=0;x<sinai.size;x++){
  const i=z*sinai.size+x,ax=sinai.origin.x+x,az=sinai.origin.z+z;
  if(ax<0||az<0||ax>=108||az>=108)continue;
  if(Number.isInteger(sinai.heightLevels?.[i]))assert.equal(terrain.heightLevels[az*108+ax],compiled.heightLevels[az*108+ax]);
  if(Object.hasOwn(sinai.paints||{},i))assert.equal(terrain.grid[az][ax],compiled.grid[az][ax]);
 }
 const scripts=compiledStationScripts();
 assert.ok(scripts['canonical-stations.js'].includes('MANNA_STATION_CATALOG'));
 assert.ok(scripts['canonical-station-terrain.js'].includes('MANNA_STATION_TERRAIN'));
});
