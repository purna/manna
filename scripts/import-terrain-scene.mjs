#!/usr/bin/env node
/* Import a previously exported viewer-v3 terrain scene into the tracked Manna
   override registry. Never rewrite js/location-map.json or .js. */
import { readFileSync, writeFileSync, renameSync, unlinkSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DEFAULT_VERSION=JSON.parse(readFileSync(path.join(ROOT,'scripts/game-version.json'),'utf8')).version;
if(!/^v\d+$/.test(DEFAULT_VERSION))throw Error('Invalid default game version');
await import(new URL('../'+DEFAULT_VERSION+'/js/terrain-scene.js',import.meta.url));
const Terrain=globalThis.MannaTerrainScene;
const registryPath=version=>version+'/js/location-terrain-scenes.js';
const PREFIX='/* Manna terrain override registry. Managed by npm run terrain:import/list/remove. */\nwindow.MANNA_TERRAIN_SCENES = ';
const SUFFIX=';\n';
const readJSON=file=>JSON.parse(readFileSync(file,'utf8'));
export function parseRegistry(text){
  if(!text.startsWith(PREFIX)||!text.endsWith(SUFFIX)) throw Error('Terrain registry format is invalid; refusing to execute or overwrite it.');
  return Terrain.validateRegistry(JSON.parse(text.slice(PREFIX.length,-SUFFIX.length)));
}
export function formatRegistry(registry){
  return PREFIX+JSON.stringify(Terrain.validateRegistry(registry),null,2)+SUFFIX;
}
// Match the viewer's authored-site snapping exactly, including coast aliases.
export function snapSite(map, dossier){
  Terrain.validateMap(map);
  const s=dossier.coordinates, want=dossier.terrain?.biome||'D';
  if(!s||!Number.isInteger(s.ax)||!Number.isInteger(s.ay)||s.ax<0||s.ax>=432||s.ay<0||s.ay>=432) throw Error('Invalid authored site coordinates');
  const alts=want==='S'&&dossier.kind!=='camp'?['B','s','S']:[want];
  const x0=Math.floor(s.ax/4),z0=Math.floor(s.ay/4);
  if(alts.includes(map.grid[z0][x0]))return {x:x0,z:z0};
  for(let r=1;r<=14;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
    const x=x0+dx,z=z0+dz;
    if(x<5||x>102||z<5||z>102)continue;
    if(alts.includes(map.grid[z][x]))return {x,z};
  }
  return {x:x0,z:z0};
}
export function validateAuthoredSite(scene, map, root=ROOT){
  scene=Terrain.validateScene(scene);
  const dir=path.join(root,'examples/locations');
  const index=readJSON(path.join(dir,'index.json'));
  const entry=index.locations.find(x=>x.id===scene.siteId&&x.kind===scene.siteKind);
  if(!entry||path.basename(entry.file)!==entry.file) throw Error('Unknown authored viewer site '+scene.siteId+' ('+scene.siteKind+').');
  const dossier=readJSON(path.join(dir,entry.file));
  if(dossier.id!==scene.siteId||dossier.kind!==scene.siteKind) throw Error('Authored site dossier does not match index.');
  const catalogFile=path.join(root,'examples/location/stations/manifest.json');
  const canonical=existsSync(catalogFile)?readJSON(catalogFile).stations?.find(s=>s.id===scene.siteId&&s.center):null;
  const expected=canonical?.center||snapSite(map,dossier);
  if(expected.x!==scene.center.x||expected.z!==scene.center.z) throw Error('Export center does not match the authored viewer site: expected ('+expected.x+', '+expected.z+'). Regenerate the export against the current base map.');
  return scene;
}
function writeRegistry(root, registry, version){
  const destination=path.join(root,registryPath(version)),temp=destination+'.tmp-'+process.pid;
  try{
    writeFileSync(temp,formatRegistry(registry),{flag:'wx'});
    renameSync(temp,destination);
  }finally{
    try{unlinkSync(temp)}catch(error){if(error.code!=='ENOENT')throw error;}
  }
}
export function changeRegistry({command, file, scene:payload, batch, id, replace=false, dryRun=false, root=ROOT, version}){
  // Historical isolated fixtures can still exercise the v5 registry. The
  // actual repository never silently falls back from its current version.
  const target=version||(root!==ROOT&&!existsSync(path.join(root,registryPath(DEFAULT_VERSION)))&&existsSync(path.join(root,registryPath('v5')))?'v5':DEFAULT_VERSION);
  if(!/^v\d+$/.test(target))throw Error('Invalid game version');
  const base=readJSON(path.join(root,target,'js/location-map.json'));
  const registry=parseRegistry(readFileSync(path.join(root,registryPath(target)),'utf8'));
  const before=Terrain.merge(base,registry);
  if(command==='list')return {command,version:target,registry:before.registry,summaries:before.summaries,affected:before.affected};
  let scenes=registry.scenes,siteId;
  if(command==='import'){
    const inputs=batch??[payload??readJSON(path.resolve(file))];
    if(!Array.isArray(inputs)||inputs.length<1||inputs.length>100)throw Error('Choose 1–100 edited terrain scenes.');
    const incoming=inputs.map(scene=>validateAuthoredSite(scene,base,root)),ids=new Set(incoming.map(scene=>scene.siteId));
    if(ids.size!==incoming.length)throw Error('Duplicate location in batch.');
    siteId=incoming.length===1?incoming[0].siteId:incoming.length+' edited locations';
    if(scenes.some(s=>ids.has(s.siteId))&&!replace) throw Error('A scene already exists; use --replace to update it deliberately.');
    scenes=[...scenes.filter(s=>!ids.has(s.siteId)),...incoming];
  }else if(command==='remove'){
    siteId=id;
    if(!scenes.some(s=>s.siteId===siteId))throw Error('Scene '+siteId+' is not registered.');
    scenes=scenes.filter(s=>s.siteId!==siteId);
  }else throw Error('Unknown terrain command');
  const after=Terrain.merge(base,{schema:Terrain.REGISTRY,scenes});
  let changes=0,heightChanges=0;
  for(let z=0;z<Terrain.WORLD;z++)for(let x=0;x<Terrain.WORLD;x++){
    const i=z*Terrain.WORLD+x, heightChanged=before.heightLevels[i]!==after.heightLevels[i];
    if(heightChanged)heightChanges++;
    if(before.grid[z][x]!==after.grid[z][x]||heightChanged)changes++;
  }
  if(!dryRun) writeRegistry(root,after.registry,target);
  return {command,version:target,siteId,dryRun,changes,heightChanges,registry:after.registry,summaries:after.summaries,affected:after.affected};
}
const usage=()=>console.log(`Usage:
  npm run terrain:import -- "/path/to/site-terrain.json" --dry-run
  npm run terrain:import -- "/path/to/site-terrain.json" [--replace]
  npm run terrain:list
  npm run terrain:remove -- site-id [--dry-run]
The import changes only the override registry; rebuild with npm run build.`);
function main(args){
  if(!args.length||args.includes('--help')||args.includes('-h'))return usage();
  const [command,...rest]=args;
  const flags=rest.filter(x=>x.startsWith('--')),values=rest.filter(x=>!x.startsWith('--'));
  if(!['import','remove','list'].includes(command)||values.length!==(command==='list'?0:1)||
      flags.some(f=>!['--dry-run',...(command==='import'?['--replace']:[])].includes(f))||
      (command==='list'&&flags.length)) throw Error('Invalid arguments; see --help.');
  const result=changeRegistry({command,file:values[0],id:values[0],replace:flags.includes('--replace'),dryRun:flags.includes('--dry-run')});
  if(command!=='list')console.log((result.dryRun?'Dry run: would ':'')+(command==='import'?(result.dryRun?'import':'Imported'):(result.dryRun?'remove':'Removed'))+' '+result.siteId+' · '+result.changes+' effective map cells change ('+result.heightChanges+' elevation cells).');
  console.log(result.registry.scenes.length+' registered terrain scene(s) in '+result.version+'.');
  for(const scene of result.registry.scenes){
    const info=result.summaries.find(s=>s.siteId===scene.siteId);
    console.log('  '+scene.siteId+' ('+scene.siteKind+') · center '+scene.center.x+','+scene.center.z+' · seed '+scene.seed+' · '+info.inside+' in bounds / '+info.clipped+' clipped / '+info.changed+' differ from base / '+info.overlap+' identical overlap / '+info.editedHeights+' edited elevations');
  }
  if(result.affected.length)console.log('Fixed game landmarks inside registered patches: '+result.affected.join(', '));
  if(command!=='list'&&!result.dryRun)console.log('Registry saved; authored source map unchanged. Rebuild: npm run build');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{main(process.argv.slice(2));}catch(error){console.error(error.message);process.exitCode=1;}
}
