/* Author the 42 Numbers 33 landscapes with the Location Tool's own WFC,
 * shared relief planner, terrain schema and importer. Map positions are
 * illustrative compressed game coordinates, never surveyed ancient sites.
 *
 * node scripts/build-canonical-stations.mjs --author   (generate baseline)
 * node scripts/build-canonical-stations.mjs --check    (validate source files)
 * node scripts/build-canonical-stations.mjs --compile  (validate & compile)
 * Existing authored scene JSONs are retained unless --author is explicit.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {snapSite,parseRegistry} from './import-terrain-scene.mjs';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const catalogDir=path.join(repo,'examples/location/stations');
const readJSON=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const map=()=>readJSON(path.join(repo,'v10/js/location-map.json'));
const manual=()=>parseRegistry(fs.readFileSync(path.join(repo,'v10/js/location-terrain-scenes.js'),'utf8'));
const Terrain=globalThis.MannaTerrainScene;
const wfcContext={window:{}};vm.createContext(wfcContext);
vm.runInContext(fs.readFileSync(path.join(repo,'examples/location/locations-terrain-wfc.js'),'utf8'),wfcContext);
const W=wfcContext.window.MannaLocationWFC;
const N=Terrain.WORLD, SIZE=W.SIZE, HALF=W.HALF, wet=c=>c==='S'||c==='s', clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=str=>{let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const key=(x,z)=>z*N+x;
const indexOf=(x,z)=>x+z*SIZE;
const inWorld=(x,z)=>x>=0&&z>=0&&x<N&&z<N;
const filename=(n,id)=>String(n).padStart(2,'0')+'-'+id+'.json';
const sceneDefaults=s=>{const w={S:0,M:1,H:2,G:1,O:.5,C:1,K:1,D:2};if(['S','s','B'].includes(s.biome))w.S=3;else if(w[s.biome]!=null)w[s.biome]=3;return w};
function currentSites(){
 const html=fs.readFileSync(path.join(repo,'examples/location/index.html'),'utf8');
 const match=html.match(/^const SITES = (.*);$/m);
 if(!match)throw Error('Location Tool SITES source not found');
 const sites=JSON.parse(match[1]).filter(s=>Number.isInteger(s.atlasOrder)).sort((a,b)=>a.atlasOrder-b.atlasOrder);
 if(sites.length!==42||sites.some((s,i)=>s.atlasOrder!==i+1)||new Set(sites.map(s=>s.id)).size!==42)throw Error('Location Tool must contain 42 canonical camps.');
 return sites;
}
function manualClaims(registry){
 const claims={biome:new Set(),height:new Set()};
 for(const s of registry.scenes)for(let z=0;z<s.size;z++)for(let x=0;x<s.size;x++){
  const ax=s.origin.x+x,az=s.origin.z+z,i=z*s.size+x;if(!inWorld(ax,az))continue;
  const margin=(s.size-(s.baseSize||s.size))/2,inBase=x>=margin&&x<s.size-margin&&z>=margin&&z<s.size-margin;
  if(!s.patchOnly&&inBase||Object.hasOwn(s.paints||{},i))claims.biome.add(key(ax,az));
  if(Number.isInteger(s.heightLevels?.[i]))claims.height.add(key(ax,az));
 }
 return claims;
}
function chooseCenters(sites,base,reg){
 const known=new Map(reg.scenes.filter(s=>sites.some(t=>t.id===s.siteId)).map(s=>[s.siteId,s.center]));
 const original=new Map(sites.map(s=>{
  const d=readJSON(path.join(repo,'examples/locations','camp-'+s.id+'.json'));
  return [s.id,snapSite(base,d)];
 }));
 const chosen=new Map(), occupied=new Set([...known.values()].map(c=>key(c.x,c.z)));
 const padDry=(x,z)=>x>=5&&x<N-5&&z>=5&&z<N-5&&Array.from({length:16},(_,i)=>base.grid[z+(i/4|0)-2][x+i%4-2]).every(c=>!wet(c));
 for(const s of sites){
  const src=original.get(s.id);
  if(known.has(s.id)){const c=known.get(s.id);if(!padDry(c.x,c.z))throw Error('Existing scene center is not dry: '+s.id);chosen.set(s.id,{...c});continue}
  // Keep the original snapped cell where it is safe; on crowded or wet
  // terrain choose a nearby dry pitch without moving the illustrative map pin.
  if(padDry(src.x,src.z)&&!occupied.has(key(src.x,src.z))){chosen.set(s.id,src);occupied.add(key(src.x,src.z));continue}
  const candidates=[];
  for(let z=Math.max(5,src.z-14);z<=Math.min(N-6,src.z+14);z++)for(let x=Math.max(5,src.x-14);x<=Math.min(N-6,src.x+14);x++){
   if(!padDry(x,z)||occupied.has(key(x,z)))continue;
   const reserved=sites.some(t=>t.atlasOrder>s.atlasOrder&&original.get(t.id).x===x&&original.get(t.id).z===z);
   const code=base.grid[z][x],prefer=wet(s.biome)?'B':s.biome;
   const score=Math.hypot(x-src.x,z-src.z)+(code===prefer?0:1.8)+(reserved?6:0);
   candidates.push({x,z,score});
  }
  candidates.sort((a,b)=>a.score-b.score||a.z-b.z||a.x-b.x);
  if(!candidates.length)throw Error('No dry separate pitch near '+s.id);
  const c={x:candidates[0].x,z:candidates[0].z};chosen.set(s.id,c);occupied.add(key(c.x,c.z));
 }
 return {chosen,original};
}
const profiles={
 rameses:'Nile Delta departure plain; cultivated margins and dry sandy assembly ground.',
 succoth:'Open delta edge; low reedland palette and a broad travel pitch.',
 etham:'Edge of the wilderness; field margins give way to scrub and sand.',
 pihahirot:'Dry shore pitch by the crossing; preserve existing mapped wet cells.',
 marah:'Bare gravel and sparse scrub; biblical bitter water, not a reconstructed spring.',
 elim:'Oasis shade and palms; Exodus 15:27 describes twelve springs and seventy palm trees.',
 'by-red-sea':'Dry shoreline terrace and windblown beach sand.',
 sin:'Wide, spare desert camp; low dunes around the assembly ground.',
 dophkah:'Dry stony hollow and low gravel foothills.',
 alush:'Open sandy basin with small scrub pockets.',
 rephidim:'Arid gravel and foothills; the rock/water story supplies narrative context.',
 sinai:'Preserved owner-authored Sinai massif, terraced approaches and camp pitch.',
 kibroth:'Stony hill apron and low scrub around camp.',
 hazeroth:'Hill and scrub fringe with sheltered dry clearing.',
 rithmah:'Scrubland and gravel patches; illustrative identification.',
 rimmon:'Dry scrub terraces and weathered ridges.',
 libnah:'Pale gravel and sparse scrub; white-landscape palette is illustrative.',
 rissah:'Rugged low hill basin, no asserted archaeological location.',
 kehelathah:'Scrubland and open sandy clearing in the wilderness.',
 'mount-shapher':'Mountain foothill apron and distinct summit relief.',
 haradah:'Rocky hill shoulders around a dry basin.',
 makheloth:'Scrub terraces with broad dry encampment ground.',
 tahath:'Low gravel plain with scattered scrub.',
 terah:'A distinct dry pitch adjoining the same broad illustrative region as Libnah.',
 mithcah:'Scrubland and sandy grass margins.',
 hoshel:'Dry open sand and intermittent low dunes.',
 moseroth:'Rock and scrub margins in a dry basin.',
 benejaakan:'Dry well-country interpretation; no reconstructed well coordinates.',
 'hor-haggidgad':'Rugged banks and ravine-like hill relief, illustrative.',
 jotbathah:'A greener oasis margin; Deuteronomy 10:7 describes a watered land.',
 abronah:'Exposed grassy plain and sandy margins.',
 'ezion-geber':'Dry coastal terrace; the traditional regional reference is debated.',
 kadesh:'Dry scrub and oasis margins; separate late Numbers 33 station.',
 hor:'Mountain foothill camp and preserved summit relief, not a literal burial site.',
 zalmona:'Open grass-and-gravel frontier plain.',
 punon:'Open scrub and grass mosaic in the Edom/Moab region.',
 oboth:'A dry pitch beside (not inside) the old map’s shallow-water reference.',
 ieabarim:'Dry eastern Moab frontier plain with sparse scrub.',
 dibongad:'Moabite plateau-inspired grass and gravel clearing.',
 almon:'Mountain-border foothills and a dry central pitch.',
 nebo:'Highland ridge backdrop and open dry Abarim viewpoint.',
 moab:'Broad low grassy plains and a spacious final camp.'
};
function design(sites,base,reg){
 const {chosen,original}=chooseCenters(sites,base,reg);
 const claims=manualClaims(reg),resolved=Terrain.merge(base,reg);
 const peaks=sites.filter(s=>Object.hasOwn(W.SUMMITS,s.id)).map(s=>({id:s.id,...chosen.get(s.id)}));
 // Same authored global-relief planner as the editor; each scene samples
 // the same absolute field, so neighbouring windows meet seamlessly.
 const relief=W.reliefPlan({size:N,grid:base.grid},null,{sites:peaks,protect:()=>false});
 const codes=base.grid.map(r=>[...r]),heights=relief.heights.slice();
 for(const [i,c] of Object.entries(relief.paints))codes[Number(i)/N|0][Number(i)%N]=c;
 // Design locally around every site using its dossier biome. Assign each
 // cell to the closest station, not to overlapping independently generated
 // random worlds. Keep natural rocky relief and all existing shoreline cells.
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const k=key(x,z),originalCode=base.grid[z][x];
  if(wet(originalCode)||claims.biome.has(k))continue;
  let site=null,dist=Infinity;
  for(const s of sites){const c=chosen.get(s.id),d=Math.hypot(x-c.x,z-c.z);if(d<dist){dist=d;site=s}}
  if(!site||dist>5||'MH'.includes(codes[z][x]))continue;
  const random=(hash(site.id+':'+x+':'+z)%100)/100;
  const kind=site.biome;
  if(['rameses','succoth','etham'].includes(site.id)&&dist>=2&&random<.28)codes[z][x]=random<.10?'G':'C';
  else if(kind==='O'&&dist>=2&&random<.48)codes[z][x]=random<.16?'O':'G';
  else if(kind==='G'&&dist>=2&&random<.35)codes[z][x]=random<.13?'G':'C';
  else if(kind==='C'&&dist>=2&&random<.22)codes[z][x]='C';
  else if(kind==='D'&&dist>=3&&random<.17&&codes[z][x]==='D')codes[z][x]='K';
  else if(['pihahirot','by-red-sea','ezion-geber','oboth'].includes(site.id)&&dist>=2&&random<.25&&'BD'.includes(codes[z][x]))codes[z][x]='B';
 }
 // Level the dry central assembly sites, but never override an owner edit.
 // Approximate camp pitches are creative terrain, not surveyed ancient ground.
 for(const [,c] of chosen){
  for(let dz=-2;dz<=1;dz++)for(let dx=-2;dx<=1;dx++){
   const x=c.x+dx,z=c.z+dz,k=key(x,z);
   if(wet(base.grid[z][x]))throw Error('Wet canonical camp pad');
   if(!claims.biome.has(k)&&'HMK'.includes(codes[z][x]))codes[z][x]='D';
   if(!claims.height.has(k))heights[k]=0;
  }
 }
 // Preserve every explicit owner import byte-for-byte. Defaults use its
 // resulting map so adjacent previews match; unclaimed cells retain design.
 for(const k of claims.biome)codes[k/N|0][k%N]=resolved.grid[k/N|0][k%N];
 for(const k of claims.height)heights[k]=resolved.heightLevels[k];
 const scenes=[],entries=[],known=new Map(reg.scenes.map(s=>[s.siteId,s]));
 for(const s of sites){
  const c=chosen.get(s.id),src=original.get(s.id),seed=hash(s.id);
  let scene=known.get(s.id);
  if(!scene){
   const rows=Array.from({length:SIZE},(_,z)=>Array.from({length:SIZE},(_,x)=>codes[clamp(c.z+z-HALF,0,N-1)][clamp(c.x+x-HALF,0,N-1)]));
   const data=W.fromGeography(rows,seed),paints={},heightLevels=W.EMPTY_HEIGHTS();
   for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){
    const ax=c.x+x-HALF,az=c.z+z-HALF;if(!inWorld(ax,az))continue;
    const k=key(ax,az),i=indexOf(x,z);
    if(!claims.biome.has(k)&&rows[z][x]!==base.grid[az][ax])paints[i]=rows[z][x];
    if(!wet(rows[z][x])&&!claims.height.has(k)&&Number.isInteger(heights[k]))heightLevels[i]=heights[k];
   }
   scene={schema:Terrain.SCHEMA,siteId:s.id,siteKind:'camp',name:s.name,coordinateFrame:Terrain.FRAME,origin:{x:c.x-HALF,z:c.z-HALF},center:c,cellTiles:4,metersPerTile:25,size:SIZE,seed,weights:sceneDefaults(s),seaLocked:true,patchOnly:true,grid:data.grid.map(r=>r.join('')),covers:data.covers,decorations:data.decorations,heightLevels,paints};
  }
  Terrain.validateScene(scene);scenes.push(scene);
  entries.push({id:s.id,atlasOrder:s.atlasOrder,name:s.name,scripture:s.scripture,region:s.region,design:profiles[s.id],locationConfidence:'illustrative game geography; historical identification uncertain',file:filename(s.atlasOrder,s.id),center:{...scene.center},anchor:{ax:scene.center.x*4+2,ay:scene.center.z*4+2},originalEditorCenter:src,source:{ax:s.ax,ay:s.ay,biome:s.biome},size:scene.size,cellTiles:4,metersPerTile:25,ownerAuthored:known.has(s.id)});
 }
 const manifest={schema:'manna-station-catalog/1',count:42,frame:Terrain.FRAME,worldCells:N,cellTiles:4,metersPerTile:25,note:'Canonical Numbers 33 order. Locations, relief, vegetation and placement are authored illustrative game terrain, not archaeology or surveyed historical coordinates. Dry pitch centers may differ from old map pins.',stations:entries};
 const combined=combine(base,manifest,scenes,reg);
 validateCatalog(manifest,scenes,base);
 return {manifest,scenes,combined};
}
export function validateCatalog(manifest,scenes,base=map()){
 if(manifest?.schema!=='manna-station-catalog/1'||manifest.count!==42||manifest.stations?.length!==42||scenes.length!==42)throw Error('Incomplete canonical station catalog');
 const ids=new Set(),centers=new Set();
 for(let i=0;i<42;i++){
  const e=manifest.stations[i],s=Terrain.validateScene(scenes[i]);
  if(e.atlasOrder!==i+1||e.id!==s.siteId||e.file!==filename(i+1,e.id)||ids.has(e.id)||centers.has(key(e.center.x,e.center.z))||s.center.x!==e.center.x||s.center.z!==e.center.z||e.anchor.ax!==e.center.x*4+2||e.anchor.ay!==e.center.z*4+2)throw Error('Catalog identity/coordinates mismatch '+e.id);
  if(s.grid.slice(s.size/2-2,s.size/2+2).some(r=>[...r.slice(s.size/2-2,s.size/2+2)].some(wet)))throw Error('Wet central camp pad '+e.id);
  ids.add(e.id);centers.add(key(e.center.x,e.center.z));
 }
 Terrain.validateRegistry({schema:Terrain.REGISTRY,scenes});
 return manifest;
}
function combine(base,manifest,scenes,reg){
 // Fresh installed user scenes take precedence. Do not overwrite their
 // geometry or truncate them; remove only coincident default claims.
 const existing=new Set(reg.scenes.map(s=>s.siteId)),claims=manualClaims(reg),resolved=Terrain.merge(base,reg);
 const defaults=scenes.filter(s=>!existing.has(s.siteId)).map(s=>{
  const out={...s,patchOnly:true,paints:{...s.paints},heightLevels:[...(s.heightLevels||W.EMPTY_HEIGHTS(s.size))]};
  for(let z=0;z<s.size;z++)for(let x=0;x<s.size;x++){
   const i=z*s.size+x,ax=s.origin.x+x,az=s.origin.z+z;if(!inWorld(ax,az))continue;
   const k=key(ax,az);if(claims.biome.has(k))delete out.paints[i];if(claims.height.has(k)||claims.biome.has(k)&&wet(resolved.grid[az][ax]))out.heightLevels[i]=null;
  }
  return out;
 });
 return Terrain.merge(base,{schema:Terrain.REGISTRY,scenes:[...defaults,...reg.scenes]});
}
function writeJSON(file,value){fs.writeFileSync(file,JSON.stringify(value)+'\n')}
export function loadCanonicalCatalog(){
 const manifest=readJSON(path.join(catalogDir,'manifest.json')),scenes=manifest.stations.map(s=>readJSON(path.join(catalogDir,s.file)));
 validateCatalog(manifest,scenes);
 return {manifest,scenes};
}
export function compileCanonicalStations(){
 const {manifest,scenes}=loadCanonicalCatalog(),reg=manual(),combined=combine(map(),manifest,scenes,reg);
 // Deployed individual JSONs include installed editor edits as well as the
 // compiled world. Keep the source baseline files unchanged for rollback.
 const overrides=new Map(reg.scenes.map(s=>[s.siteId,s]));
 const effective=scenes.map(s=>overrides.get(s.siteId)||s);
 return {manifest,terrain:{grid:combined.grid,heightLevels:combined.heightLevels},scenes:effective};
}
const classic=(key,value)=>'/* Generated from individual Numbers 33 Location Tool JSON files. */\nwindow.'+key+' = '+JSON.stringify(value)+';\n';
export function compiledStationScripts(compiled=compileCanonicalStations()){
 const {manifest,terrain}=compiled;
 return {'canonical-stations.js':classic('MANNA_STATION_CATALOG',manifest),'canonical-station-terrain.js':classic('MANNA_STATION_TERRAIN',terrain)};
}
function main(){
 if(process.argv.includes('--author')){
  const {manifest,scenes}=design(currentSites(),map(),manual());
  fs.mkdirSync(catalogDir,{recursive:true});
  writeJSON(path.join(catalogDir,'manifest.json'),manifest);
  scenes.forEach((s,i)=>writeJSON(path.join(catalogDir,manifest.stations[i].file),s));
  fs.writeFileSync(path.join(catalogDir,'catalog.js'),classic('MANNA_STATION_CATALOG',manifest));
  console.log('Authored '+scenes.length+' independent station JSONs in '+path.relative(repo,catalogDir));
 }
 const {manifest,terrain}=compileCanonicalStations();
 console.log('Validated '+manifest.count+' canonical dry, distinct camp sites; merged '+terrain.heightLevels.filter(Number.isInteger).length+' terrain height cells.');
 if(process.argv.includes('--compile')){
  const out=path.resolve(process.argv[process.argv.indexOf('--compile')+1]||path.join(repo,'v10/dist/js'));
  fs.mkdirSync(out,{recursive:true});
  for(const [file,content] of Object.entries(compiledStationScripts()))fs.writeFileSync(path.join(out,file),content);
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
