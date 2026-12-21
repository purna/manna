import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const context=vm.createContext({window:{}});
vm.runInContext(read('locations-terrain-wfc.js'),context);
const w=context.window.MannaLocationWFC;
const weights={S:2,M:2,H:2,G:2,O:1,C:1,K:1,D:2};
test('seed controls all layers reproducibly and re-seeding changes terrain',()=>{
 const a=w.generate(weights,1234),b=w.generate(weights,1234),d=w.generate(weights,1235);
 assert.equal(JSON.stringify(a),JSON.stringify(b));
 assert.notEqual(JSON.stringify(a.grid),JSON.stringify(d.grid));
});
test('all 784 terrain and decoration cells and 841 cover vertices resolve over 30 seeds',()=>{
 for(let n=1;n<=30;n++){
  const x=w.generate(n%5===0?{S:3}:n%5===1?{M:3}:n%5===2?{O:3}:n%5===3?weights:{D:3,K:3,H:3},n);
  assert.equal(x.grid.length,28);assert.equal(x.covers.length,841);assert.equal(x.decorations.length,784);
  assert.ok(x.covers.every(v=>v>=0&&v<4));
  assert.ok(x.decorations.every(v=>v>=0&&v<5));
  for(let y=0;y<28;y++)for(let i=0;i<28;i++){
   const k=w.TYPES.indexOf(x.grid[y][i]);assert.ok(k>=0);
   for(const [dx,dy] of [[1,0],[0,1]])if(i+dx<28&&y+dy<28){
    const j=w.TYPES.indexOf(x.grid[y+dy][i+dx]);
    assert.ok(w.terrainOK[k]&(1<<j));
   }
  }
  for(let y=-2;y<=1;y++)for(let x2=-2;x2<=1;x2++)assert.equal(w.codeAt(x,x2,y),'D');
  // Covers the 96-world-unit camp mesh plus interpolation samples at its edges.
  for(let y=-14;y<14;y++)for(let x2=-14;x2<14;x2++)assert.ok(w.TYPES.includes(w.codeAt(x,x2,y)));
 }
});
test('both versioned 3D adapters sample the same WFC grid without geographic clipping',()=>{
 for(const script of ['locations-3d-v3.js','cities-3d-v3.js']){
   const src=read(script);
   assert.match(src,/CURSITE\.wfc\?window\.MannaLocationWFC\.codeAt/);
   assert.match(src,/wfc:site\.wfcTerrain/);
   assert.match(src,/seed=CURSITE\.wfc\?CURSITE\.wfc\.seed/);
   assert.doesNotThrow(()=>new vm.Script(src));
 }
 assert.match(read('cities-3d-v3.js'),/function H\(x,z\).*\n?.*CURSITE\.wfc/s);
 const html=read('locations-viewer-v3.html');
 assert.match(html,/locations-terrain-wfc\.js/);
 assert.match(html,/MannaLocationWFC\.draw\(cv,generated/);
 assert.match(html,/wfcTerrain:data,wfcOrigin:data\?snapCell\(site\)/);
 assert.match(html,/cities-3d-v3\.js/);
 assert.match(html,/locations-3d-v3\.js/);
});
test('locked coasts preserve wet/dry area exactly, regardless of seed or sea weight',()=>{
 const wet=k=>k==='S'||k==='s';
 for(const direction of ['N','E','S','W','none']){
  const coast=Array.from({length:28},(_,z)=>Array.from({length:28},(_,x)=>(
   direction==='N'?z<7:direction==='E'?x>=22:direction==='S'?z>=21:direction==='W'?x<6:false)?'S':'D'));
  for(const seed of [0,1234,987654]){
   const data=w.generate({...weights,S:3},seed,{coast});
   assert.ok(data.seaLocked);
   assert.deepEqual(JSON.parse(JSON.stringify(data.grid.map(row=>row.map(wet)))),coast.map(row=>row.map(wet)));
  }
  const info=w.seaInfo(coast);
  if(direction==='none')assert.equal(info,null);else assert.equal(info.direction,direction);
 }
});
test('actual map coastal and inland examples retain all original sea cells',()=>{
 const html=read('locations-viewer-v3.html');
 const grid=JSON.parse(html.match(/^const GRID = (.*);$/m)[1]);
 const sites=JSON.parse(html.match(/^const SITES = (.*);$/m)[1]);
 const snap=html.slice(html.indexOf('function snapCell(site){'),html.indexOf('function renderScene('));
 const ctx=vm.createContext({GRID:grid});vm.runInContext(snap,ctx);
 for(const site of sites.filter(s=>['rameses','elim','yam-suf','rephidim','moab','sinai','jahaz'].includes(s.id))){
  const [x,z]=ctx.snapCell(site),coast=Array.from({length:28},(_,r)=>Array.from({length:28},(_,c)=>grid[Math.max(0,Math.min(107,z+r-14))][Math.max(0,Math.min(107,x+c-14))]));
  const data=w.generate(weights,456,{coast});
  for(let r=0;r<28;r++)for(let c=0;c<28;c++)assert.equal('Ss'.includes(data.grid[r][c]),'Ss'.includes(coast[r][c]),site.id);
 }
});

test('authored thumbnails preserve the entire real grid and sculpt dry levels, water and centre stay protected',()=>{
 const grid=Array.from({length:28},(_,z)=>Array.from({length:28},(_,x)=>x<4?'S':z>20?'H':'D'));
 const data=w.fromGeography(grid,17);
 assert.equal(JSON.stringify(data.grid),JSON.stringify(grid));
 const initial=w.heightAt(data,8,8);
 assert.equal(w.sculpt(data,8,8,1,0),1);
 assert.equal(w.levelAt(data,8-14,8-14),1);
 assert.ok(w.heightAt(data,8,8)>initial);
 const visited=new Set();
 assert.equal(w.sculpt(data,8,8,1,1,visited),9);
 assert.equal(w.sculpt(data,8,8,1,1,visited),0);
 assert.equal(w.sculpt(data,2,8,1,0),0);
 assert.equal(w.sculpt(data,14,14,1,0),0);
 assert.equal(w.levelAt(data,2-14,8-14),null);
 assert.equal(w.levelAt(data,0,0),null);
 assert.equal(w.sculpt(data,8,8,-1,0),1);
 assert.equal(w.levelAt(data,8-14,8-14),1);
 assert.equal(JSON.stringify(data.grid),JSON.stringify(grid));
});
