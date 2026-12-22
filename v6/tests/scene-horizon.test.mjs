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
 class BufferGeometry{attributes={};setAttribute(k,v){this.attributes[k]=v;}setIndex(v){this.index=v;}computeVertexNormals(){const a=new Float32Array(this.attributes.position.array.length);for(let i=0;i<a.length;i+=3)a[i+1]=1;this.attributes.normal=new BufferAttribute(a,3);}}
 class BufferAttribute{constructor(array,itemSize){this.array=array;this.count=array.length/itemSize;}setXYZ(i,x,y,z){this.array.set([x,y,z],i*3);}}
 const THREE={Color,BufferGeometry,BufferAttribute,MeshStandardMaterial:class{dispose(){}},Mesh:class{userData={};constructor(geometry,material){this.geometry=geometry;this.material=material;}}};
 Object.assign(c,{THREE,perfActive:true,GR3:{add:m=>meshes.push(m)},clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
  absTileX:x=>x+c.windowGX*48,absTileY:z=>z+c.windowGZ*48,inMap:()=>false,
  geoCharAt:(x,z)=>{samples.push([x,z]);return x<120?'S':'M'},geoIsWater:c=>c==='S',
  tileTerrainLevel:(x,z)=>8,sinaiLevel:()=>0,SINAI:{lvh:.5},GROUND_Y:0,LV:1,
  smstep:(a,b,d)=>{const t=Math.max(0,Math.min(1,(d-a)/(b-a)));return t*t*(3-2*t)},K_TAB:4,K_PEN:5,whash:()=>.4});
 const code=draw.slice(draw.indexOf('const TERRAIN_TONES'),draw.indexOf('function rebuildGround'));
 vm.runInContext(code,c);
 const commonMaterial=new THREE.MeshStandardMaterial();
 const rim=()=>({colour:[.2,.3,.4],normal:[.6,.8,0]});
 c.buildSceneHorizon(()=>.25,commonMaterial,rim);
 assert.equal(meshes.length,16);
 assert.ok(meshes.every(m=>m.material===commonMaterial&&m.receiveShadow&&!m.castShadow));
 const west=meshes.find(m=>m.userData.region.gx===2&&m.userData.region.gz===3),i=(24*49+48)*3;
 const col=west.geometry.attributes.color.array,normal=west.geometry.attributes.normal.array;
 assert.equal(west.geometry.attributes.position.array[i+1],.25);
 for(let j=0;j<3;j++){assert.ok(Math.abs(col[i+j]-[.2,.3,.4][j])<1e-6);assert.ok(Math.abs(normal[i+j]-[.6,.8,0][j])<1e-6);}
 assert.ok(meshes.every(m=>m.geometry.attributes.position.count===49*49&&m.geometry.attributes.uv.count===49*49&&m.userData.sceneHorizon));
 assert.ok(samples.every(([x,z])=>x>=0&&x<432&&z>=0&&z<432));
 const points=meshes.flatMap(m=>Array.from(m.geometry.attributes.position.array).filter((_,i)=>i%3===1));
 assert.ok(points.includes(8));assert.ok(points.some(h=>h<0));
 // Desktop quality also remains substantially smaller than the active mesh.
 meshes.length=0;c.perfActive=false;c.buildSceneHorizon(()=>.25,commonMaterial,rim);
 assert.ok(meshes.every(m=>m.geometry.attributes.position.count===97*97&&m.geometry.attributes.uv.count===97*97));
 assert.doesNotMatch(code,/groundMeshes\.push/);
});

test('all terrain meshes use the same procedural material and absolute texture offset after recentering',()=>{
 assert.match(draw,/const gm = new THREE.Mesh\(gg, gmat\)/);
 assert.match(draw,/new THREE.Mesh\(geo,mat\)/);
 assert.match(draw,/buildSceneHorizon\(.*?,gmat,\(x,z\)=>rimVertices/s);
 assert.match(draw,/new THREE.Vector2\(absTileX\(N\/2\),absTileY\(N\/2\)\)/);
 assert.match(draw,/vWP.xz\+=mannaTerrainOffset/);
 assert.match(draw,/new Set\(\)/);
});

test('terrain UVs are identical at a shared seam and do not swim when the window recentres',()=>{
 const c=ctx();
 Object.assign(c,{absTileX:x=>x+c.windowGX*48,absTileY:z=>z+c.windowGZ*48});
 vm.runInContext(draw.slice(draw.indexOf('const TERRAIN_TEXTURE_PERIOD'),draw.indexOf('/* The sixteen outer chunks')),c);
 const uv=(x,z)=>Array.from(c.terrainGroundUVs([x,0,z]));
 const first=uv(-72,18);
 c.windowGX++;
 assert.deepEqual(uv(-120,18),first);
 assert.equal(first[0],144/8);assert.equal(first[1],234/8);
 assert.match(draw,/gg.setAttribute\('uv', new THREE.BufferAttribute\(terrainGroundUVs\(pos\), 2\)\)/);
 assert.match(draw,/map:groundDetailTexture\(\)/);
});
test('shared terrain texture is repeatable, non-flat and mipmapped even without custom shader',()=>{
 const c=vm.createContext({THREE:{DataTexture:class{constructor(data,w,h){this.image={data,width:w,height:h}}},RepeatWrapping:1,LinearFilter:2,LinearMipmapLinearFilter:3,RGBAFormat:4}});
 vm.runInContext(draw.slice(draw.indexOf('function tileHash2'),draw.indexOf('/* ------------------------------------------------------------------')),c);
 vm.runInContext(draw.slice(draw.indexOf('const TERRAIN_TEXTURE_PERIOD'),draw.indexOf('/* The sixteen outer chunks')),c);
 const tex=c.groundDetailTexture(),data=tex.image.data;
 assert.equal(tex,c.groundDetailTexture());
 assert.equal(data.length,256*256*4);
 assert.equal(tex.wrapS,1);assert.equal(tex.wrapT,1);
 assert.equal(tex.minFilter,3);assert.equal(tex.generateMipmaps,true);
 const luminance=Array.from(data.filter((_,i)=>i%4===0));
 assert.ok(Math.max(...luminance)-Math.min(...luminance)>45);
 assert.ok(data.every((v,i)=>i%4!==3||v===255));
});
