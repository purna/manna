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
 const html=read('index.html');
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
 const html=read('index.html');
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
test('Apply retains sculpted authored or WFC terrain and rolls back a regeneration that would erase heights',()=>{
 const html=read('index.html');
 const code=html.slice(html.indexOf('function applyPanelSettings('),html.indexOf('function fillEditPanel('));
 const settings={'ed-layers':{checked:true},'ed-custom':{checked:false},'ed-sealock':{checked:false},'ed-seed':{value:'77'},'ed-status':{textContent:''},'sceneModal':{}};
 const original={custom:true,baseMode:'authored',seed:1234,seaLocked:true,weights:{D:2},heightLevels:[null,2]};
 const EDITS={fixture:original},site={id:'fixture'},cache=new Map();
 let wouldFlood=false,remembered=0,keepCamera=false;
 const ctx=vm.createContext({EDITS,WFC_CACHE:cache,document:{getElementById:id=>settings[id]},editOf:s=>EDITS[s.id],
   overviewFor:s=>({heightLevels:wouldFlood?[null,null]:EDITS[s.id].heightLevels}),readSliders:()=>({S:3,D:1}),
   persistEdits:()=>remembered++,reopenScene:(_s,keep)=>{keepCamera=keep},refreshCard:()=>{},fillEditPanel:()=>{}});
 vm.runInContext(code,ctx);
 ctx.applyPanelSettings(site,false);
 assert.equal(EDITS.fixture.custom,true);assert.equal(EDITS.fixture.baseMode,'authored');
 assert.equal(EDITS.fixture.seed,1234);assert.equal(EDITS.fixture.heightLevels[1],2);
 assert.equal(keepCamera,true);assert.equal(remembered,1);
 const saved=EDITS.fixture;settings['ed-custom'].checked=true;wouldFlood=true;
 ctx.applyPanelSettings(site,false);assert.equal(EDITS.fixture,saved);assert.equal(remembered,1);assert.match(settings['ed-status'].textContent,/Nothing changed/);
 wouldFlood=false;ctx.applyPanelSettings(site,false);
 assert.equal(EDITS.fixture.baseMode,'wfc');assert.equal(EDITS.fixture.heightLevels[1],2);
 settings['ed-custom'].checked=false;ctx.applyPanelSettings(site,false);
 assert.equal(EDITS.fixture.custom,true);assert.equal(EDITS.fixture.baseMode,'wfc');assert.equal(EDITS.fixture.seed,77);assert.equal(EDITS.fixture.heightLevels[1],2);
});
test('offline archive stores unique UTF-8 scene filenames and correct CRCs',async()=>{
 const context=vm.createContext({window:{},TextEncoder,Blob,Uint8Array,Uint32Array,DataView});
 vm.runInContext(read('locations-terrain-export.js'),context);
 const api=context.window.MannaTerrainExport;
 const entries=[{name:'manna-terrain-first.json',contents:'{"heightLevels":[3]}'},{name:'manifest.json',contents:'{"name":"Español"}'}];
 const bytes=new Uint8Array(await api.zip(entries).arrayBuffer()),view=new DataView(bytes.buffer);
 let offset=0;
 for(const e of entries){
  assert.equal(view.getUint32(offset,true),0x04034b50);
  const size=view.getUint32(offset+18,true),nameLen=view.getUint16(offset+26,true);
  assert.equal(new TextDecoder().decode(bytes.slice(offset+30,offset+30+nameLen)),e.name);
  const data=bytes.slice(offset+30+nameLen,offset+30+nameLen+size);
  assert.equal(new TextDecoder().decode(data),e.contents);
  assert.equal(view.getUint32(offset+14,true),api.crc32(data));
  offset+=30+nameLen+size;
 }
 assert.equal(view.getUint32(offset,true),0x02014b50);
 assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
 assert.equal(view.getUint16(bytes.length-12,true),2);
 assert.throws(()=>api.zip([entries[0],entries[0]]),/duplicate/);
});

test('regional chooser partitions all registered site IDs and links existing coast scenes',()=>{
 const html=read('index.html'),sites=JSON.parse(html.match(/^const SITES = (.*);$/m)[1]);
 const ctx=vm.createContext({window:{}});
 vm.runInContext(read('locations-regions.js'),ctx);
 const regions=ctx.window.MannaLocationRegions;
 const groups=['egypt','crossing','wilderness'].map(key=>regions.list(sites,key));
 assert.ok(sites.length>=66);
 assert.deepEqual(JSON.parse(JSON.stringify(groups[0].map(s=>s.id))),['rameses','succoth','etham']);
 assert.deepEqual(JSON.parse(JSON.stringify(groups[1].filter(s=>s.kind!=='practice').map(s=>s.id))),['pihahirot','yam-suf']);
 assert.equal(new Set(groups.flat().map(s=>s.id)).size,sites.length);
 assert.equal(groups.flat().length,sites.length);
 assert.equal(regions.find(sites,'shore').id,'pihahirot');
 assert.match(regions.label(regions.find(sites,'shore')),/Red Sea Shore/);
 assert.match(regions.label(regions.find(sites,'yam-suf')),/far shore/);
 assert.equal(regions.list(sites,'crossing','battle').length,1);
 assert.match(html,/locations-regions\.js/);
 assert.match(html,/locations-terrain-export\.js/);
 assert.match(html,/data-sz="export"/);
 assert.match(html,/for\(let i=0;i<SITES.length;i\+\+\)/);
});

test('the editor includes the complete 42-site Numbers 33 atlas while the game halt order remains independent',()=>{
 const html=read('index.html'),sites=JSON.parse(html.match(/^const SITES = (.*);$/m)[1]);
 const camps=sites.filter(s=>!s.kind);
 assert.equal(camps.length,44);
 assert.ok(sites.filter(s=>s.kind==='battle').length>=6);
 assert.equal(sites.filter(s=>s.kind==='practice').length,16);
 assert.deepEqual(camps.filter(s=>s.atlasOrder).map(s=>s.atlasOrder).sort((a,b)=>a-b),Array.from({length:42},(_,i)=>i+1));
 const added=camps.filter(s=>s.editorOnly);
 assert.deepEqual(added.map(s=>s.atlasOrder),[7,18,19,20,21,29,30,31,32]);
 assert.ok(added.every(s=>s.order===null&&s.game===null));
 const ctx=vm.createContext({window:{}});
 vm.runInContext(read('../../v6/js/journey-geography.js'),ctx);
 vm.runInContext(read('locations-viewer-sources.js'),ctx);
 const geo=ctx.window.MannaJourneyGeography;
 for(const site of camps.filter(s=>s.atlasOrder)){
  assert.ok(geo.coordinate('st-'+site.atlasOrder,'traditional'));
  assert.ok(geo.coordinate('st-'+site.atlasOrder,'midian'));
 }
 assert.ok(sites.every(s=>ctx.window.MannaLocationSources[s.id]?.sources?.length));
 assert.match(html,/journey-geography\.js/);
 assert.match(html,/itinerary\.map\(s=>LL\(\.\.\.siteGeo\(s\)\.midian\)\)/);
});
