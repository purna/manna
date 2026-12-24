import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const draw=fs.readFileSync(new URL('../js/game/13-draw.js',import.meta.url),'utf8');
const loop=fs.readFileSync(new URL('../js/game/18-loop.js',import.meta.url),'utf8');
const lod=vm.runInNewContext(draw.slice(draw.indexOf('function terrainLowDetailIndices('),draw.indexOf('const terrainLowUniform'))+'\nterrainLowDetailIndices');
const should=vm.runInNewContext(loop.slice(loop.indexOf('function shouldDrawWorld('),loop.indexOf('function advanceFieldFrame('))+'\nshouldDrawWorld');
test('low visual detail reduces triangles and retains every outer seam vertex',()=>{
 for(const n of [2,6,288]){
  const idx=lod(n),side=n+1;
  assert.equal(idx.length%3,0);
  assert.ok(idx.every(v=>v>=0&&v<side*side));
  if(n>2)assert.ok(idx.length<n*n*6);
  const set=new Set(idx);for(let k=0;k<=n;k++)for(const p of [k,k*side,n*side+k,k*side+n])assert.ok(set.has(p),'missing seam vertex '+p);
  let area=0;
  for(let k=0;k<idx.length;k+=3){const [a,b,c]=[idx[k],idx[k+1],idx[k+2]].map(v=>[v%side,Math.floor(v/side)]);const d=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);assert.ok(d>0,'winding/degenerate');area+=d/2}
  assert.equal(area,n*n);
 }
});
test('dialog/backdrop frame policy preserves field responsiveness and pauses hidden rendering',()=>{
 assert.ok(should(20,'playing',false,19,'playing',false));assert.ok(!should(20,'playing',true,19,'playing',true));
 assert.ok(should(20,'map',false,19,'playing',false));assert.ok(!should(20,'map',false,19,'map',false));
 assert.ok(should(220,'map',false,19,'map',false));assert.ok(should(20,'map',false,19,'map',true));
});

const havens=fs.readFileSync(new URL('../js/game/05-havens.js',import.meta.url),'utf8');
const decision=vm.runInNewContext(havens.slice(havens.indexOf('function performanceQualityStep('),havens.indexOf('function perfFrame('))+'\nperformanceQualityStep');
test('auto performance has hysteresis, not alternating quality modes',()=>{
 let x=decision(false,22);assert.equal(x.active,false);x=decision(x.active,22,x.low,x.high);assert.equal(x.active,true);
 for(let i=0;i<9;i++){x=decision(x.active,46,x.low,x.high);assert.equal(x.active,true)}
 x=decision(x.active,40,x.low,x.high);assert.equal(x.high,0);
 for(let i=0;i<10;i++)x=decision(x.active,50,x.low,x.high);assert.equal(x.active,false);
});
