import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=file=>fs.readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8');
const combat=read('06-encounters.js'), boot=read('01-boot-core.js');
const story=vm.runInNewContext(read('00-story-data.js')+'\n'+read('00-story-core.js')+'\nMannaStory');
const ids=[['amalek','amalek',12],['failed-invasion','hormah-first',116],['arad','arad',3312],['sihon','sihon',3319],['og','og',3321],['midian','midian',3340]];
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(){
  const alerts=[], saves=[], raids=[], blockedCells={all:false,near:false};
  const random=Object.create(Math);let seed=3456;random.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const state={mode:'playing',day:1,story:story.newProgress(),player:{x:50,y:50},foesDefeated:[],tutorialStep:-1};
  const ctx=vm.createContext({placementGroundSafe:()=>true,state,Math:random,MannaStory:story,CAMP:{x:50,y:50},foeCamps:[],
    blocked:(x,y)=>blockedCells.all||(blockedCells.near&&Math.hypot(x-50,y-50)<11.5)||x<0||y<0||x>100||y>100,totalPopulation:()=>10000,musterPoolTotal:()=>0,
    t:s=>s,say:s=>alerts.push(s),playSfx(){},updateStageMenu(){},saveGame:()=>saves.push(1),
    launchFixture:()=>raids.push(state.day)});
  const foes=boot.slice(boot.indexOf('const FOES = {'),boot.indexOf('const PRACTICE_RAIDER_SITES'));
  vm.runInContext(foes+"\nFOES.practice={id:'practice',practice:true};\n"+combat+"\nlaunchSiegeRaid=launchFixture;",ctx);
  return {ctx,state,alerts,saves,raids,blockedCells,run:code=>vm.runInContext(code,ctx)};
}
test('six distinct battle opportunities derive exact days from canonical story IDs and cannot spawn until acknowledged',()=>{
  const {ctx,state,run,alerts}=fixture();
  for(const [storyId,foeId,day] of ids){
    assert.equal(run('namedEncounterDay('+JSON.stringify(storyId)+')'),day);
    state.day=day-1; state.story.completed[storyId]={acknowledged:true};
    assert.equal(run('namedFoeAvailable('+JSON.stringify(foeId)+')'),false);
    state.day=day; state.story.completed[storyId]={acknowledged:false};
    assert.equal(run('spawnFoeCamp('+JSON.stringify(foeId)+',state.player)'),false);
    state.story.completed[storyId].acknowledged=true;
    assert.deepEqual(clone(run('syncNamedEncounterCamps()')),[foeId]);
    assert.deepEqual(clone(run('syncNamedEncounterCamps()')),[]);
  }
  assert.equal(ctx.foeCamps.length,6);
  assert.equal(alerts.length,6);
  assert.ok(ctx.foeCamps.every((c,i)=>ctx.foeCamps.every((d,j)=>i===j||Math.hypot(c.x-d.x,c.y-d.y)>=6)));
});
test('first Hormah is independent from the prior Amalek victory and same-month Jahaz/Edrei both remain available',()=>{
  const {ctx,state,run}=fixture();
  state.day=116;state.story=story.hydrate(null,117,{});
  state.foesDefeated=['amalek'];
  assert.deepEqual(clone(run('syncNamedEncounterCamps()')),['hormah-first']);
  state.foesDefeated.push('hormah-first','arad');state.day=3321;state.story=story.hydrate(null,3322,{});
  ctx.foeCamps=[];
  assert.deepEqual(clone(run('syncNamedEncounterCamps()')),['sihon','og']);
  assert.deepEqual(ctx.foeCamps.map(c=>c.id),['sihon','og']);
});
test('legacy saved camp eligibility rejects early foes, preserves past victories, practice stays available and no raid is skipped',()=>{
  const {state,run,raids,blockedCells}=fixture();
  state.day=1;state.foesDefeated=['arad'];state.story=story.hydrate(null,1,{});
  assert.equal(run("namedFoeAvailable('sihon')"),false);
  assert.equal(run("namedFoeAvailable('practice')"),true);
  assert.equal(run("namedFoeAvailable('arad')"),false);
  state.day=3312;state.story=story.hydrate(null,3313,{});
  assert.equal(run("namedFoeAvailable('arad')"),false,'old early victory remains respected');
  state.pendingSiegeRaid=true;state.hour=12;
  run('maybeSiegeMonth()');assert.deepEqual(raids,[]);
  state.hour=20;run('maybeSiegeMonth()');
  assert.deepEqual(raids,[3312]);
  state.day=3319;state.story=story.hydrate(null,3320,{});
  blockedCells.all=true;assert.deepEqual(clone(run('syncNamedEncounterCamps()')),[]);
  blockedCells.all=false;assert.deepEqual(clone(run('syncNamedEncounterCamps()')),['sihon'],'failed placement retries after new accessible terrain');
  const save=read('12-save.js');
  assert.match(save,/if \(!camp \|\| !Object.hasOwn\(FOES, camp.id\) \|\| !namedFoeAvailable\(camp.id\)\) continue/);
  assert.match(save,/if \(!maybeOpenStory\(\)\)\{\s*syncNamedEncounterCamps\(\)/);
  assert.doesNotMatch(combat,/foe.id === 'sihon'\) spawnFoeCamp/);
  assert.doesNotMatch(read('11-survival.js'),/spawnFoeCamp\('/);
});

test('crowded near ring still offers a named encounter on safe farther ground',()=>{const {ctx,state,run,blockedCells}=fixture();state.day=3340;state.story=story.hydrate(null,3341,{});state.foesDefeated=['amalek','hormah-first','arad','sihon','og'];blockedCells.near=true;assert.deepEqual(clone(run('syncNamedEncounterCamps()')),['midian']);const c=ctx.foeCamps[0];assert.ok(Math.hypot(c.x-50,c.y-50)>=11.5);assert.equal(run("spawnFoeCamp('midian',state.player)"),false);});
