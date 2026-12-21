/* Shared validator and deterministic merger for authored viewer-v3 terrain.
   Classic script for Manna and Node CLI; no network, no storage mutation. */
(function(root){
  'use strict';
  const SCHEMA='manna-terrain-scene/1', REGISTRY='manna-terrain-registry/1';
  const FRAME='manna-location-map/absolute-cells', SIZE=28, WORLD=108;
  const CODES='SsBDKCGOHM', KINDS=['camp','battle','practice'];
  const fail=message=>{throw new Error('Terrain scene: '+message)};
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const wet=c=>c==='S'||c==='s';
  function validateScene(scene){
    if (!object(scene)||scene.schema!==SCHEMA) fail('expected schema '+SCHEMA);
    if (typeof scene.siteId!=='string'||! /^[a-z0-9][a-z0-9-]{0,79}$/.test(scene.siteId)) fail('invalid siteId');
    if (!KINDS.includes(scene.siteKind)) fail('invalid siteKind for '+scene.siteId);
    if (typeof scene.name!=='string'||!scene.name.trim()||scene.name.length>200) fail('invalid name');
    if (scene.coordinateFrame!==FRAME||scene.cellTiles!==4||scene.metersPerTile!==25||scene.size!==SIZE) fail('incompatible coordinate frame, scale or scene size');
    if (!object(scene.center)||!integer(scene.center.x,0,WORLD-1)||!integer(scene.center.z,0,WORLD-1)) fail('center must be an in-bounds absolute cell');
    if (!object(scene.origin)||scene.origin.x!==scene.center.x-SIZE/2||scene.origin.z!==scene.center.z-SIZE/2) fail('origin must be center minus 14 cells');
    if (!integer(scene.seed,0,0xffffffff)) fail('seed must be uint32');
    if (typeof scene.seaLocked!=='boolean') fail('seaLocked must be boolean');
    if (!object(scene.weights)||!Object.keys(scene.weights).length||Object.entries(scene.weights).some(([k,v])=>!CODES.includes(k)||k.length!==1||typeof v!=='number'||!Number.isFinite(v)||v<0||v>3)) fail('weights must be numeric biome weights from 0 to 3');
    if (!Array.isArray(scene.grid)||scene.grid.length!==SIZE||Array.from(scene.grid).some(row=>typeof row!=='string'||row.length!==SIZE||[...row].some(c=>!CODES.includes(c)))) fail('grid must be 28 strings of 28 supported biome codes');
    for (const [field,length,max] of [['covers',(SIZE+1)**2,3],['decorations',SIZE**2,4]]){
      if (!Array.isArray(scene[field])||scene[field].length!==length||Array.from(scene[field]).some(v=>!integer(v,0,max))) fail(field+' must be '+length+' integers from 0 to '+max);
    }
    // Optional absolute terrain levels (one per biome cell). Null means no
    // elevation edit; absent arrays remain valid legacy scene exports.
    if (Object.hasOwn(scene,'heightLevels')){
      if (!Array.isArray(scene.heightLevels)||scene.heightLevels.length!==SIZE**2||
          Array.from(scene.heightLevels).some((v,i)=>v!==null&&(!integer(v,0,8)||wet(scene.grid[Math.floor(i/SIZE)][i%SIZE]))))
        fail('heightLevels must be 784 values (null or integers 0 to 8), with null on every water cell');
    }
    if (Object.hasOwn(scene,'paints')){
      if(!object(scene.paints)||Object.entries(scene.paints).some(([key,value])=>{
        const i=Number(key);
        return !/^(0|[1-9][0-9]*)$/.test(key)||!integer(i,0,SIZE**2-1)||
          typeof value!=='string'||value.length!==1||!CODES.includes(value)||
          wet(value)||scene.grid[Math.floor(i/SIZE)][i%SIZE]!==value;
      })) fail('paints must reference dry cells matching the final grid');
    }
    // Canonical data only: additional or nested arbitrary properties are not
    // copied into the registry, nor executed. Retain authoring preview layers.
    return {schema:SCHEMA,siteId:scene.siteId,siteKind:scene.siteKind,name:scene.name,
      coordinateFrame:FRAME,origin:{x:scene.origin.x,z:scene.origin.z},center:{x:scene.center.x,z:scene.center.z},
      cellTiles:4,metersPerTile:25,size:SIZE,seed:scene.seed,weights:Object.fromEntries(Object.entries(scene.weights).sort(([a],[b])=>a<b?-1:a>b?1:0)),
      seaLocked:scene.seaLocked,grid:[...scene.grid],covers:[...scene.covers],decorations:[...scene.decorations],
      ...(Object.hasOwn(scene,'heightLevels')?{heightLevels:[...scene.heightLevels]}:{}),
      ...(Object.hasOwn(scene,'paints')?{paints:{...scene.paints}}:{})};
  }
  function validateMap(map){
    if (!object(map)||map.world?.cells!==WORLD||map.world?.cellTiles!==4||map.world?.metersPerTile!==25||
        !Array.isArray(map.grid)||map.grid.length!==WORLD||Array.from(map.grid).some(row=>typeof row!=='string'||row.length!==WORLD||[...row].some(c=>!CODES.includes(c)))) fail('the base map is not compatible with the 108×108 cell frame');
  }
  function validateRegistry(registry){
    if(!object(registry)||registry.schema!==REGISTRY||!Array.isArray(registry.scenes)||registry.scenes.length>500) fail('invalid terrain registry');
    const scenes=registry.scenes.map(validateScene).sort((a,b)=>a.siteId<b.siteId?-1:a.siteId>b.siteId?1:0);
    if(new Set(scenes.map(s=>s.siteId)).size!==scenes.length) fail('duplicate scene siteId');
    return {schema:REGISTRY,scenes};
  }
  function merge(map, registry){
    validateMap(map);
    const validated=validateRegistry(registry), result=map.grid.map(row=>[...row]), heights=Array(WORLD**2).fill(null), touched=new Map();
    const summaries=[];
    for (const scene of validated.scenes){
      let clipped=0,changed=0,overlap=0,editedHeights=0;
      for(let z=0;z<SIZE;z++) for(let x=0;x<SIZE;x++){
        const ax=scene.origin.x+x,az=scene.origin.z+z,code=scene.grid[z][x],height=scene.heightLevels?.[z*SIZE+x]??null;
        if(ax<0||ax>=WORLD||az<0||az>=WORLD){clipped++;continue;}
        if(scene.seaLocked&&wet(map.grid[az][ax])!==wet(code)) fail('sea-locked scene '+scene.siteId+' changed the authored wet/dry classification at absolute cell ('+ax+', '+az+')');
        const key=az*WORLD+ax, previous=touched.get(key);
        if(previous){
          if(previous.code!==code) fail('conflicting overlap between '+previous.siteId+' and '+scene.siteId+' at absolute cell ('+ax+', '+az+'). Remove the other scene or make its shared cells identical.');
          if(previous.height!==null&&height!==null&&previous.height!==height) fail('conflicting height overlap between '+previous.heightSiteId+' and '+scene.siteId+' at absolute cell ('+ax+', '+az+'). Remove the other scene or make its shared elevations identical.');
          overlap++;
        }else touched.set(key,{siteId:scene.siteId,code,height:null,heightSiteId:null});
        if(height!==null){
          heights[key]=height;
          const shared=touched.get(key);shared.height=height;shared.heightSiteId=scene.siteId;
          editedHeights++;
        }
        if(map.grid[az][ax]!==code) changed++;
        result[az][ax]=code;
      }
      summaries.push({siteId:scene.siteId,inside:SIZE*SIZE-clipped,changed,clipped,overlap,editedHeights});
    }
    // The procedural engine flattens fixed camp/landmark approaches; it
    // deliberately preserves water, so newly flooding their actual map
    // anchor cells risks making the campaign unplayable.
    const anchors=[map.places?.camp,...(map.places?.stations||[])].filter(Boolean);
    for(const location of anchors){
      const x=Math.floor(location.ax/4),z=Math.floor(location.ay/4);
      if(integer(x,0,WORLD-1)&&integer(z,0,WORLD-1)&&!wet(map.grid[z][x])&&wet(result[z][x])) fail('override would flood fixed game anchor '+location.name+' at cell ('+x+', '+z+')');
    }
    const grid=result.map(row=>row.join(''));
    const affected=anchors.filter(location=>{
      const x=Math.floor(location.ax/4),z=Math.floor(location.ay/4);
      return integer(x,0,WORLD-1)&&integer(z,0,WORLD-1)&&touched.has(z*WORLD+x);
    }).map(location=>location.name);
    return {registry:validated,grid,heightLevels:heights,summaries,affected};
  }
  function resolveMap(base, registry){
    if(!base||!registry) return base;
    try{
      const merged=merge(base,registry);
      return {...base,grid:merged.grid,heightLevels:merged.heightLevels};
    }catch(error){
      // Fail closed to the authored map, never apply a partial corrupt registry.
      console.warn('Terrain override registry rejected; using the authored map:',error.message);
      return base;
    }
  }
  root.MannaTerrainScene=Object.freeze({SCHEMA,REGISTRY,FRAME,SIZE,WORLD,CODES,validateScene,validateMap,validateRegistry,merge,resolveMap});
})(typeof window!=='undefined'?window:globalThis);
