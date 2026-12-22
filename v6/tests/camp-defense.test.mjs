import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

test('raid damage carries back to defenses and repairs charge only for a damaged target', () => {
  const tower = { kind:'tower', x:4, y:4 };
  const post = { kind:'sentry', x:8, y:4 };
  const tent = { kind:'tent', x:10, y:4 };
  const context = createContext({
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    $:() => null,
    SVG:inner=>inner, IK:'#2b1a0c', IC:'#f7e8bf', IG:'#f2cc6b', IW:'#7fc4e8', IO:'#c99a5a', IR:'#e0584a',
    structures:[tower, post, tent],
    state:{ wood:1, stone:1 },
    BUILD_LABELS:{ tower:'Watchtower', sentry:'Sentry post' },
    dist:(a,b) => Math.hypot(a.x-b.x,a.y-b.y),
    clamp:(v,min,max) => Math.max(min,Math.min(max,v)),
    markRebuild(){}, playSfx(){}, say(){}, saveGame(){}
  });
  for (const file of ['06-encounters.js','10-muster.js']){
    runInContext(readFileSync(new URL('../js/game/' + file, import.meta.url), 'utf8'), context);
  }
  runInContext('cancelBuild = () => {}; applyRaidDefenseDamage([{index:0,integrity:.5},{index:1,integrity:0}]);', context);
  assert.equal(tower.integrity, .5);
  assert.deepEqual([...context.structures], [tower,tent]);
  runInContext('repairCampDefense(4,4); repairCampDefense(4,4);', context);
  assert.equal(runInContext('defenseCondition(structures[0])', context), 1);
  assert.deepEqual(context.state, { wood:0, stone:0 });
});

test('a monthly raid deploys the standing watch and carries placed defenses straight into the battlefield', () => {
  const battles = [];
  const context = createContext({
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    state:{ mode:'playing', stationIndex:0, visited:new Set(), raidSeed:42, manna:30, pendingSiegeRaid:true },
    CAMP:{ x:14,y:14 },
    structures:[{ kind:'sentry', x:16,y:14 },{ kind:'tower', x:12,y:14, integrity:.5 }],
    CAMP_DEFENSE_RANGE:{ tower:5.5,sentry:5 },
    defenseCondition:st => st.integrity ?? 1,
    totalLivestock:() => 100, totalPopulation:() => 600,
    siegeSquadCount:() => 4, musterPoolTotal:()=>12, yearOfMonth:() => 1, monthName:() => 'Nisan', monthOfYear:() => 1,
    musterDraftFor:kind => { assert.equal(kind,'defend'); return { Judah:75 }; },
    musterDraftTotal:row => row.Judah,
    siegeReserveForMen:men => men * 2,
    startBattle:cfg => battles.push(cfg)
  });
  runInContext(readFileSync(new URL('../js/game/06-encounters.js', import.meta.url), 'utf8'), context);
  runInContext('beginSiege = startBattle; launchSiegeRaid();', context);
  assert.equal(battles.length,1);
  assert.equal(context.state.pendingSiegeRaid,false);
  assert.equal(battles[0].mode,'defend');
  assert.equal(battles[0].reserve,150);
  assert.equal(battles[0].layout.find(b => b.t === 'tower').integrity,.5);
  assert.equal(battles[0].layout.find(b => b.t === 'sentry').defenseIndex,0);
});

test('a new scene defense costs actual wood and stone only on valid placement; stored defenses redeploy without paying again',()=>{
  const source=readFileSync(new URL('../js/game/09-gameplay.js',import.meta.url),'utf8');
  const coverage=source.slice(source.indexOf('function coverageSummary()'),source.indexOf('/* Quadrants the current raiders'));
  const structures=[],messages=[];
  const ctx=createContext({window:{},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state:{mode:'playing',player:{x:72,y:72},wood:10,stone:8,wool:0,defenseStore:{}},
    structures,campTents:[],pops:[],sinaiG:[],blocked:()=>false,sanctuaryReady:()=>true,
    closeCamp(){},updateStageMenu(){},updateHud(){},saveGame(){},recordJourneyBuildGoal(){},markRebuild(){},burst(){},playSfx(){},haptic(){},say:m=>messages.push(m),camX:0,camY:0});
  for(const file of ['01-boot-core.js','10-muster.js'])runInContext(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'),ctx);
  runInContext(coverage+"\nshowBuildBanner=()=>{};updateBuildBar=()=>{};updateCampUI=()=>{};renderDefenseTools=()=>{};defenseDockOpen=()=>true;",ctx);
  const run=s=>runInContext(s,ctx);
  run("selectDefenseTool('tower');");assert.equal(ctx.state.wood,10);assert.equal(ctx.state.stone,8);
  assert.equal(structures.length,0);
  run('placeStructure(72,72);');assert.equal(structures.length,0);
  assert.equal(ctx.state.wood,10);assert.equal(ctx.state.stone,8);
  run('placeStructure(77,67);');assert.equal(structures.length,1);
  assert.equal(ctx.state.wood,4);assert.equal(ctx.state.stone,2);
  assert.deepEqual(Array.from(run('coverageSummary().covered')),['NE']);
  run("selectDefenseTool('sentry');placeStructure(67,77);");
  assert.equal(structures.length,2);assert.equal(ctx.state.wood,0);assert.equal(ctx.state.stone,0);
  assert.equal(run('coverageSummary().covered.length'),2);
  run("selectDefenseTool('tower');placeStructure(77,77);");assert.equal(structures.length,2);
  ctx.state.defenseStore.tower=1;
  run("selectDefenseTool('tower');placeStructure(77,77);");
  assert.equal(structures.length,3);assert.equal(ctx.state.defenseStore.tower,0);
  assert.equal(ctx.state.wood,0);assert.equal(ctx.state.stone,0);
  assert.equal(run('coverageSummary().covered.length'),3);
});
