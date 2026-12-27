import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import '../../v10/js/terrain-scene.js';
import { parseRegistry, formatRegistry, validateAuthoredSite, snapSite, changeRegistry } from '../../scripts/import-terrain-scene.mjs';
const api=globalThis.MannaTerrainScene, root=fileURLToPath(new URL('../../',import.meta.url));
const base=JSON.parse(readFileSync(path.join(root,'v10/js/location-map.json'),'utf8'));
const registry=scenes=>({schema:api.REGISTRY,scenes});
const wet=c=>c==='S'||c==='s';
const clone=o=>JSON.parse(JSON.stringify(o));
const read=p=>readFileSync(path.join(root,p),'utf8');
const baseCell=(x,z)=>base.grid[Math.max(0,Math.min(107,z))][Math.max(0,Math.min(107,x))];
function scene(siteId='sinai', center={x:50,z:50}, siteKind='camp'){
  const origin={x:center.x-14,z:center.z-14};
  const grid=Array.from({length:28},(_,z)=>Array.from({length:28},(_,x)=>baseCell(origin.x+x,origin.z+z)).join(''));
  return {schema:api.SCHEMA,siteId,siteKind,name:siteId,coordinateFrame:api.FRAME,origin,center,cellTiles:4,metersPerTile:25,size:28,seed:0xffffffff,weights:{S:0,D:1},seaLocked:true,grid,covers:Array(841).fill(0),decorations:Array(784).fill(0)};
}
function changeCell(s,x,z,code){
  s.grid[z]=s.grid[z].slice(0,x)+code+s.grid[z].slice(x+1);
}
function changeDryCell(s){
  for(let z=0;z<28;z++)for(let x=0;x<28;x++){
    const ax=s.origin.x+x,az=s.origin.z+z,c=s.grid[z][x];
    if(ax>=0&&az>=0&&ax<108&&az<108&&!wet(c)){const replacement=c==='G'?'D':'G';changeCell(s,x,z,replacement);return [ax,az,replacement]}
  }
  throw Error('No dry cell');
}
test('schema validates coordinate frame, uint32 seed, all biome rows and preview layer lengths',()=>{
  const s=scene();
  assert.deepEqual(api.validateScene(s),{...s,weights:{D:1,S:0}});
  const mutations=[
    x=>x.schema='manna-terrain-scene/2',x=>x.siteKind='other',x=>x.siteId='../bad',
    x=>x.coordinateFrame='relative',x=>x.center.x=-1,x=>x.origin.z++,x=>x.cellTiles=5,
    x=>x.metersPerTile=24,x=>x.size=29,x=>x.seed=-1,x=>x.seed=0x100000000,
    x=>x.weights.D=Infinity,x=>x.weights.D=-1,x=>x.weights.D=4,x=>x.weights.X=1,
    x=>x.seaLocked='true',x=>x.grid[0]='D'.repeat(27),x=>x.grid[0]='X'.repeat(28),
    x=>x.covers.pop(),x=>x.covers[0]=4,x=>x.decorations[0]=5,x=>x.decorations.pop()
  ];
  for(const mutate of mutations){const bad=clone(s);mutate(bad);assert.throws(()=>api.validateScene(bad),/Terrain scene:/)}
});
test('merge clips out-of-bounds cells, preserves base, and is order-independent for identical overlaps',()=>{
  const a=scene('first',{x:1,z:1}),b=scene('second',{x:3,z:1});
  const [x,z,replacement]=changeDryCell(a);
  const bx=x-b.origin.x,bz=z-b.origin.z;
  if(bx>=0&&bx<28&&bz>=0&&bz<28)changeCell(b,bx,bz,replacement);
  const snapshot=JSON.stringify(base);
  const one=api.merge(base,registry([a,b])),two=api.merge(base,registry([b,a]));
  assert.deepEqual(one,two);
  assert.equal(one.grid[z][x],replacement);
  assert.notEqual(base.grid[z][x],replacement);
  assert.equal(one.summaries[0].clipped,784-15*15);
  assert.equal(one.grid.length,108);
  assert.ok(one.grid.every(row=>row.length===108));
  assert.equal(JSON.stringify(base),snapshot);
});
test('conflicting overlaps, duplicate site IDs, coast-lock violations and flooded fixed anchors fail closed',()=>{
  const a=scene('first'),b=scene('second');
  changeDryCell(b);
  assert.throws(()=>api.merge(base,registry([a,b])),/conflicting overlap/);
  assert.throws(()=>api.merge(base,registry([a,a])),/duplicate scene siteId/);
  const locked=scene('locked'),[ax,az]=changeDryCell(locked);
  changeCell(locked,ax-locked.origin.x,az-locked.origin.z,'S');
  assert.throws(()=>api.merge(base,registry([locked])),/sea-locked/);
  const restored=api.resolveMap(base,registry([locked]));
  assert.equal(restored,base);
  const camp=base.places.camp,x=Math.floor(camp.ax/4),z=Math.floor(camp.ay/4);
  assert.ok(!wet(base.grid[z][x]));
  const flood=scene('flood',{x,z});flood.seaLocked=false;
  changeCell(flood,14,14,'S');
  assert.throws(()=>api.merge(base,registry([flood])),/flood fixed game anchor/);
});
test('all registered authored viewer sites accept exact snapped centers but reject altered coordinates or kinds',()=>{
  const index=JSON.parse(read('examples/locations/index.json'));
  const sites=JSON.parse(read('examples/location/index.html').match(/const SITES = (\[.*?\]);/s)[1]);
  assert.ok(index.locations.length>=66);
  assert.deepEqual(sites.map(s=>s.id).sort(),index.locations.map(s=>s.id).sort());
  for(const entry of index.locations){
    const dossier=JSON.parse(read('examples/locations/'+entry.file)),viewer=sites.find(s=>s.id===entry.id);
    assert.ok(viewer);
    assert.equal(dossier.coordinates.ax,viewer.ax);assert.equal(dossier.coordinates.ay,viewer.ay);
    const catalog=JSON.parse(read('examples/location/stations/manifest.json'));
  const center=catalog.stations.find(s=>s.id===entry.id)?.center||snapSite(base,dossier);
  const s=scene(entry.id,center,entry.kind);
    assert.equal(validateAuthoredSite(s,base).siteId,entry.id);
    const bad=clone(s);bad.center.x=(bad.center.x+1)%108;bad.origin.x=bad.center.x-14;
    assert.throws(()=>validateAuthoredSite(bad,base),/Export center does not match/);
  }
});
test('CLI dry-run/import/replace/list/remove work in an isolated copy and never touch authored map',()=>{
  const tmp=mkdtempSync(path.join(tmpdir(),'manna-terrain-fixture-'));
  try{
    mkdirSync(path.join(tmp,'v10/js'),{recursive:true});
    cpSync(path.join(root,'v10/js/location-map.json'),path.join(tmp,'v10/js/location-map.json'));
    mkdirSync(path.join(tmp,'examples'),{recursive:true});
    cpSync(path.join(root,'examples/locations'),path.join(tmp,'examples/locations'),{recursive:true});
    const file=path.join(tmp,'v10/js/location-terrain-scenes.js'),authored=path.join(tmp,'v10/js/location-map.json');
    writeFileSync(file,formatRegistry(registry([])));
    const original=readFileSync(authored,'utf8');
    const dossier=JSON.parse(read('examples/locations/camp-sinai.json'));
    const s=scene('sinai',snapSite(base,dossier)),[x,z,code]=changeDryCell(s);
    const input=path.join(tmp,'export.json');writeFileSync(input,JSON.stringify(s));
    const run=args=>changeRegistry({root:tmp,version:'v10',...args});
    assert.equal(run({command:'import',file:input,dryRun:true}).changes,1);
    assert.equal(parseRegistry(readFileSync(file,'utf8')).scenes.length,0);
    run({command:'import',file:input});
    assert.equal(run({command:'list'}).registry.scenes.length,1);
    assert.equal(api.merge(base,parseRegistry(readFileSync(file,'utf8'))).grid[z][x],code);
    assert.throws(()=>run({command:'import',file:input}),/already exists/);
    assert.equal(run({command:'import',file:input,replace:true}).changes,0);
    assert.equal(run({command:'remove',id:'sinai',dryRun:true}).changes,1);
    assert.equal(run({command:'list'}).registry.scenes.length,1);
    run({command:'remove',id:'sinai'});
    assert.equal(run({command:'list'}).registry.scenes.length,0);
    assert.equal(readFileSync(authored,'utf8'),original);
    assert.throws(()=>parseRegistry('console.log("arbitrary JS")'),/invalid/);
  }finally{rmSync(tmp,{recursive:true,force:true})}
});
test('game geographic lookup, normal terrain generation and load order use merged grid',()=>{
  const s=scene('fixture'),[x,z,code]=changeDryCell(s),context=vm.createContext({window:{MANNA_LOCATION_MAP:base,MANNA_TERRAIN_SCENES:registry([s])}});
  const world=read('v10/js/game/03-world.js');
  const fragment=world.slice(world.indexOf('const GEO = '),world.indexOf('function fmtDist'));
  vm.runInContext(read('v10/js/terrain-scene.js')+'\n'+fragment,context);
  assert.equal(vm.runInContext('geoCharAt('+String(x*4+3)+','+String(z*4+3)+')',context),code);
  assert.equal(vm.runInContext('geoCharAt(0,0)',context),base.grid[0][0]);
  assert.equal(vm.runInContext('GEO_GRID.length',context),108);
  assert.match(world,/const ch = geoCharAt\(absTileX\(x\), absTileY\(y\)\)/);
  const html=read('v10/index.html');
  assert.ok(html.indexOf('js/location-terrain-scenes.js')<html.indexOf('js/game/03-world.js'));
  assert.match(read('v10/location-map.html'),/MannaTerrainScene.resolveMap/);
  assert.match(read('v10/sw.js'),/js\/location-terrain-scenes.js/);
  assert.match(read('v10/vite.config.js'),/js\/location-terrain-scenes.js/);
  assert.doesNotThrow(()=>api.merge(base,parseRegistry(read('v10/js/location-terrain-scenes.js'))),'the tracked registry is valid even after the author imports scenes');
});

test('optional height levels are canonical, validated, and reject water edits',()=>{
  const s=scene();
  s.heightLevels=Array(784).fill(null);
  const i=s.grid.join('').split('').findIndex(c=>!wet(c));
  s.heightLevels[i]=0;
  assert.deepEqual(api.validateScene(s).heightLevels,s.heightLevels);
  assert.equal(Object.hasOwn(api.validateScene(scene()),'heightLevels'),false);
  s.heightLevels[i]=8;
  s.paints={[i]:s.grid[Math.floor(i/28)][i%28]};
  assert.deepEqual(api.validateScene(s).paints,s.paints);
  assert.equal(api.validateScene(s).heightLevels[i],8);
  const badPaint=clone(s);badPaint.paints[i]='S';
  assert.throws(()=>api.validateScene(badPaint),/paints/);
  for(const invalid of [-1,9,1.5,'4',undefined,NaN]){
    const bad=clone(s);bad.heightLevels[i]=invalid;
    assert.throws(()=>api.validateScene(bad),/heightLevels/);
  }
  const missing=clone(s);missing.heightLevels.pop();
  assert.throws(()=>api.validateScene(missing),/784/);
  const flooded=clone(s);changeCell(flooded,i%28,Math.floor(i/28),'s');
  assert.throws(()=>api.validateScene(flooded),/water cell/);
});

test('explicit heights merge deterministically, clip at edge, and reject conflicting height overlaps',()=>{
  const a=scene('first',{x:1,z:1}), b=scene('second',{x:1,z:1});
  a.heightLevels=Array(784).fill(null); b.heightLevels=Array(784).fill(null);
  const i=a.grid.join('').split('').findIndex((c,i)=>!wet(c)&&i%28>=13&&Math.floor(i/28)>=13);
  assert.ok(i>=0);
  const x=a.origin.x+i%28,z=a.origin.z+Math.floor(i/28), idx=z*108+x;
  a.heightLevels[i]=0;
  const baseline=JSON.stringify(base), first=api.merge(base,registry([a,b]));
  assert.deepEqual(first,api.merge(base,registry([b,a])));
  assert.equal(first.heightLevels[idx],0);
  assert.equal(first.summaries[0].editedHeights,1);
  assert.equal(api.resolveMap(base,registry([a,b])).heightLevels[idx],0);
  b.heightLevels[i]=0;assert.equal(api.merge(base,registry([a,b])).heightLevels[idx],0);
  b.heightLevels[i]=4;
  assert.throws(()=>api.merge(base,registry([b,a])),/conflicting height overlap/);
  assert.equal(api.resolveMap(base,registry([b,a])),base);
  assert.equal(JSON.stringify(base),baseline);
});

test('height-only imports and replacements round trip and report changed cells',()=>{
  const tmp=mkdtempSync(path.join(tmpdir(),'manna-height-fixture-'));
  try{
    mkdirSync(path.join(tmp,'v10/js'),{recursive:true});
    cpSync(path.join(root,'v10/js/location-map.json'),path.join(tmp,'v10/js/location-map.json'));
    mkdirSync(path.join(tmp,'examples'),{recursive:true});
    cpSync(path.join(root,'examples/locations'),path.join(tmp,'examples/locations'),{recursive:true});
    const file=path.join(tmp,'v10/js/location-terrain-scenes.js'),input=path.join(tmp,'export.json');
    writeFileSync(file,formatRegistry(registry([])));
    const s=scene('sinai',snapSite(base,JSON.parse(read('examples/locations/camp-sinai.json'))));
    s.heightLevels=Array(784).fill(null);
    const i=s.grid.join('').split('').findIndex(c=>!wet(c));
    s.heightLevels[i]=8;writeFileSync(input,JSON.stringify(s));
    const run=args=>changeRegistry({root:tmp,version:'v10',...args});
    const dry=run({command:'import',file:input,dryRun:true});
    assert.equal(dry.changes,1);assert.equal(dry.heightChanges,1);
    assert.equal(parseRegistry(readFileSync(file,'utf8')).scenes.length,0);
    run({command:'import',file:input});
    assert.deepEqual(parseRegistry(readFileSync(file,'utf8')).scenes[0].heightLevels,s.heightLevels);
    s.heightLevels[i]=0;writeFileSync(input,JSON.stringify(s));
    assert.equal(run({command:'import',file:input,replace:true}).heightChanges,1);
    assert.equal(parseRegistry(readFileSync(file,'utf8')).scenes[0].heightLevels[i],0);
    assert.equal(run({command:'remove',id:'sinai'}).changes,1);
    assert.equal(parseRegistry(readFileSync(file,'utf8')).scenes.length,0);
  }finally{rmSync(tmp,{recursive:true,force:true})}
});

test('game window terrain selection applies imported levels and respects safe ground',()=>{
  const s=scene('fixture');
  s.heightLevels=Array(784).fill(null);
  const entries=[];
  for(let z=0;z<28&&entries.length<2;z++)for(let x=0;x<28&&entries.length<2;x++)if(!wet(s.grid[z][x])){
    entries.push([s.origin.x+x,s.origin.z+z]);s.heightLevels[z*28+x]=entries.length===1?4:0;
  }
  assert.equal(entries.length,2);
  const world=read('v10/js/game/03-world.js');
  const context=vm.createContext({window:{MANNA_LOCATION_MAP:base,MANNA_TERRAIN_SCENES:registry([s])}});
  vm.runInContext(read('v10/js/terrain-scene.js')+'\n'+world.slice(world.indexOf('const GEO = '),world.indexOf('function fmtDist'))+'\n'+
    `let windowGX=2,windowGZ=2, GSIZE=48, N=144, campX=-100, campY=-100, sin=0;
     let CAMP={x:campX,y:campY}, STATIONS=[], POOL_SITES=[];
     let gtype=Array.from({length:N},()=>Array(N).fill(0)),ter=Array.from({length:N},()=>Array(N).fill(0));
     const absTileX=x=>x+windowGX*GSIZE,absTileY=y=>y+windowGZ*GSIZE;
     const sinaiLevel=()=>sin,sinaiGeomLocal=()=>({t:sin?0.5:-1});
     const hillsForGrid=()=>({phase:[0,0,0,0],hills:[],center:false}),whash=()=>0,hash=()=>.5;`
    +'\n'+world.slice(world.indexOf('function authoredTerrainLevel'),world.indexOf('function refreshHeights'))+'\n'+
    world.slice(world.indexOf('function stampPond'),world.indexOf('/* Flatten a campsite')),context);
  const run=code=>vm.runInContext(code,context);
  const [x,z]=entries[0].map(v=>4*v),[x2,z2]=entries[1].map(v=>4*v);
  assert.equal(run('geoHeightAt('+x+','+z+')'),4);
  assert.equal(run('geoHeightAt('+x2+','+z2+')'),0);
  assert.equal(run('geoHeightAt(-1,0)'),null);
  // Every one of the sixteen tiles in the edited cell gets the requested level.
  for(let dx=0;dx<4;dx++)for(let dz=0;dz<4;dz++)assert.equal(run('tileTerrainLevel('+(x+dx-96)+','+(z+dz-96)+')'),4);
  assert.equal(run('tileTerrainLevel('+(x2-96)+','+(z2-96)+')'),0);
  // Shift the stream one grid: the same absolute coordinate gets the same edit.
  run('windowGX=1;windowGZ=1;');
  const a=x-48,b=z-48;
  assert.equal(run('tileTerrainLevel('+a+','+b+')'),4);
  run('CAMP={x:'+a+',y:'+b+'}');
  assert.equal(run('tileTerrainLevel('+a+','+b+')'),0);
  run('CAMP={x:-100,y:-100};STATIONS=[{x:'+a+',y:'+b+'}]');
  assert.equal(run('tileTerrainLevel('+a+','+b+')'),0);
  run('STATIONS=[];POOL_SITES=[{x:'+x+',y:'+z+',r:1}]');
  assert.equal(run('tileTerrainLevel('+a+','+b+')'),0);
  run('POOL_SITES=[];sin=2');
  assert.equal(run('tileTerrainLevel('+a+','+b+')'),2);
  run('sin=0;ter['+a+']['+b+']=4;stampPond('+a+','+b+',1)');
  assert.equal(run('gtype['+a+']['+b+']'),2);
  assert.equal(run('ter['+a+']['+b+']'),0);
  assert.equal(run('tileTerrainLevel('+a+','+b+')'),0);
  assert.match(world,/ter\[x\]\[y\] = tileTerrainLevel\(x, y\)/);
  assert.match(world,/buildTerrain\(false\)/);
  assert.match(world,/ter\[x\]\[y\] = authored===null\?L:authored/);
});

test('stroke-only scenes can overlap without claiming unedited surrounding terrain',()=>{
 const a=scene('stroke-a'),b=scene('stroke-b');
 const indexes=[];for(let i=0;i<784&&indexes.length<2;i++)if(!wet(a.grid[Math.floor(i/28)][i%28]))indexes.push(i);
 const [i,j]=indexes;
 for(const s of [a,b]){s.patchOnly=true;s.paints={};s.heightLevels=Array(784).fill(null);}
 const painted=a.grid[Math.floor(i/28)][i%28]==='G'?'D':'G';
 const row=[...a.grid[Math.floor(i/28)]];row[i%28]=painted;a.grid[Math.floor(i/28)]=row.join('');a.paints[i]=painted;
 b.heightLevels[j]=6;
 const merged=api.merge(base,registry([a,b]));
 const ax=a.origin.x+i%28,az=a.origin.z+Math.floor(i/28),bx=b.origin.x+j%28,bz=b.origin.z+Math.floor(j/28);
 assert.equal(merged.grid[az][ax],painted);
 assert.equal(merged.heightLevels[bz*108+bx],6);
 assert.equal(api.validateScene(a).patchOnly,true);
 // Both editors explicitly painting the same absolute cell differently is a real conflict.
 b.paints[i]=b.grid[Math.floor(i/28)][i%28];assert.throws(()=>api.merge(base,registry([a,b])),/conflicting overlap/);
});

test('40-cell edge edits and migrated legacy full claims merge in absolute coordinates',()=>{
 const center={x:50,z:50},origin={x:30,z:30};
 const expanded={...scene('expanded',center),origin,size:40,grid:Array.from({length:40},(_,z)=>Array.from({length:40},(_,x)=>baseCell(origin.x+x,origin.z+z)).join('')),covers:Array(1681).fill(0),decorations:Array(1600).fill(0),heightLevels:Array(1600).fill(null),paints:{},baseSize:28};
 let i=-1,j=-1;
 for(let z=0;z<40;z++)for(let x=0;x<40;x++)if((x<6||x>=34||z<6||z>=34)&&!wet(expanded.grid[z][x])){if(i<0)i=z*40+x;else if(j<0)j=z*40+x;}
 assert.ok(i>=0&&j>=0);
 const x=i%40,z=Math.floor(i/40),code=expanded.grid[z][x]==='G'?'D':'G';
 changeCell(expanded,x,z,code);expanded.paints[i]=code;expanded.heightLevels[i]=5;
 const other=scene('other',{x:origin.x+j%40,z:origin.z+Math.floor(j/40)});
 const otherCode=other.grid[14][14]==='G'?'D':'G';changeCell(other,14,14,otherCode);
 other.patchOnly=true;other.paints={[14*28+14]:otherCode};other.heightLevels=Array(784).fill(null);
 const result=api.merge(base,registry([expanded,other]));
 assert.equal(result.grid[origin.z+z][origin.x+x],code);
 assert.equal(result.heightLevels[(origin.z+z)*108+origin.x+x],5);
 assert.equal(result.grid[other.center.z][other.center.x],otherCode);
 assert.equal(api.validateScene(expanded).size,40);
 assert.equal(api.validateScene(expanded).baseSize,28);
});
