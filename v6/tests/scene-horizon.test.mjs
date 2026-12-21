import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const file=n=>fs.readFileSync(new URL('../js/game/'+n+'.js',import.meta.url),'utf8');
const world=file('03-world'),draw=file('13-draw');
function ctx(){
 const c=vm.createContext({windowGX:3,windowGZ:3,GRID_N:9,WINDOW_GRIDS:3,GSIZE:48,N:144});
 vm.runInContext(world.slice(world.indexOf('const SCENE_GRIDS'),world.indexOf('function buildTerrain(')),c);
 return c;
}
test('five by five visible grid always excludes active 3×3 and respects absolute world bounds',()=>{
 const c=ctx();
 assert.equal(c.sceneOuterRegions().length,16);
 const active=new Set(Array.from({length:9},(_,i)=>(3+i%3)+','+(3+Math.floor(i/3))));
 for(const r of c.sceneOuterRegions()) assert.ok(!active.has(r.gx+','+r.gz));
 assert.equal(c.sceneOuterRegions(0,0).length,7);
 assert.equal(c.sceneOuterRegions(6,6).length,7);
 for(const r of c.sceneOuterRegions(6,6))assert.ok(r.gx<9&&r.gz<9);
 assert.equal(c.sceneViewBounds().minX,-120);
 assert.equal(c.sceneViewBounds().maxZ,120);
 c.windowGX=4; c.windowGZ=3;
 assert.ok(c.sceneOuterRegions().some(r=>r.gx===7&&r.gz===4));
});
test('outer mesh uses absolute geography and heights, inexpensive non-pickable geometry, and device quality',()=>{
 const c=ctx(),meshes=[],samples=[];
 class Color{constructor(n){this.r=1;this.g=.7;this.b=.2;}lerp(){return this;}}
 class BufferGeometry{attributes={};setAttribute(k,v){this.attributes[k]=v;}setIndex(v){this.index=v;}computeVertexNormals(){}}
 class BufferAttribute{constructor(array,itemSize){this.array=array;this.count=array.length/itemSize;}}
 const THREE={Color,BufferGeometry,BufferAttribute,MeshStandardMaterial:class{dispose(){}},Mesh:class{userData={};constructor(geometry,material){this.geometry=geometry;this.material=material;}}};
 Object.assign(c,{THREE,perfActive:true,GR3:{add:m=>meshes.push(m)},clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
  absTileX:x=>x+c.windowGX*48,absTileY:z=>z+c.windowGZ*48,inMap:()=>false,
  geoCharAt:(x,z)=>{samples.push([x,z]);return x<120?'S':'M'},geoIsWater:c=>c==='S',
  tileTerrainLevel:(x,z)=>8,sinaiLevel:()=>0,SINAI:{lvh:.5},GROUND_Y:0,LV:1,
  smstep:(_,__,d)=>d/2});
 const code=draw.slice(draw.indexOf('function buildSceneHorizon'),draw.indexOf('function rebuildGround'));
 vm.runInContext(code,c);
 c.buildSceneHorizon(()=>0);
 assert.equal(meshes.length,16);
 assert.ok(meshes.every(m=>m.geometry.attributes.position.count===49*49&&m.userData.sceneHorizon));
 assert.ok(samples.every(([x,z])=>x>=0&&x<432&&z>=0&&z<432));
 const points=meshes.flatMap(m=>Array.from(m.geometry.attributes.position.array).filter((_,i)=>i%3===1));
 assert.ok(points.includes(8));assert.ok(points.some(h=>h<0));
 // Desktop quality also remains substantially smaller than the active mesh.
 meshes.length=0;c.perfActive=false;c.buildSceneHorizon(()=>0);
 assert.ok(meshes.every(m=>m.geometry.attributes.position.count===97*97));
 assert.doesNotMatch(code,/groundMeshes\.push/);
});
