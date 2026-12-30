import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

test('raid damage carries back to defenses and repairs charge only for a damaged target', () => {
  const tower = { kind:'tower', x:4, y:4 };
  const post = { kind:'sentry', x:8, y:4 };
  const tent = { kind:'tent', x:10, y:4 };
  const context = createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    $:() => null,
    SVG:inner=>inner, IK:'#2b1a0c', IC:'#f7e8bf', IG:'#f2cc6b', IW:'#7fc4e8', IO:'#c99a5a', IR:'#e0584a',
    structures:[tower, post, tent], CAMP:{x:4,y:4},
    state:{ wood:1, stone:1 },
    BUILD_LABELS:{ tower:'Watchtower', sentry:'Sentry post' },
    dist:(a,b) => Math.hypot(a.x-b.x,a.y-b.y),
    clamp:(v,min,max) => Math.max(min,Math.min(max,v)),
    markRebuild(){}, playSfx(){}, say(){}, saveGame(){}
  });
  for (const file of ['06-encounters.js','10-muster.js']){
    runInContext(readFileSync(new URL('../js/game/' + file, import.meta.url), 'utf8'), context);
  }
  const damage=runInContext('cancelBuild = () => {}; applyRaidDefenseDamage([{index:0,integrity:.5},{index:1,integrity:0}]);', context);
  assert.equal(damage.postsDamaged,1);assert.equal(damage.postsDestroyed,1);assert.deepEqual(JSON.parse(JSON.stringify(damage.markers)),[{x:4,y:4,kind:'damaged'},{x:8,y:4,kind:'destroyed'}]);
  assert.equal(tower.integrity, .5);
  assert.deepEqual([...context.structures], [tower,tent]);
  runInContext('repairCampDefense(4,4); repairCampDefense(4,4);', context);
  assert.equal(runInContext('defenseCondition(structures[0])', context), 1);
  assert.deepEqual(context.state, { wood:0, stone:1 });
});

test('a monthly raid deploys the standing watch and carries placed defenses straight into the battlefield', () => {
  const battles = [], tower={kind:'tower',x:12,y:14,integrity:.5}, sentry={kind:'sentry',x:16,y:14};
  const context = createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    state:{ mode:'playing', stationIndex:0, visited:new Set(), raidSeed:42, manna:30, pendingSiegeRaid:true },
    CAMP:{ x:14,y:14 },N:40,ter:Array.from({length:40},()=>Array(40).fill(0)),gtype:Array.from({length:40},()=>Array(40).fill(0)),gyAt:()=>0,
    structures:[sentry,tower],
    saveGame(){},campDefenseStaffing:()=>new Map([[tower,100]]),campDefenseGarrison:()=>({byTribe:{Judah:100},total:100}),
    defenseProfile:st=>st.kind==='tower'?{level:2,range:5.5,strength:30,height:1.3,capacity:200}:st.kind==='sentry'?{level:3,range:5,strength:12,height:1,capacity:300}:null,
    TRIBES:[{name:'Judah'}],quantizeMusterMen:(name,value)=>value||0,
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
  assert.equal(battles[0].reserve,350);
  assert.equal(battles[0].muster.total,175);
  assert.equal(battles[0].layout.find(b => b.t === 'tower').integrity,.5);
  assert.equal(battles[0].layout.find(b => b.t === 'sentry').defenseIndex,0);
});

test('a new scene defense costs actual wood and stone only on valid placement; stored defenses redeploy without paying again',()=>{
  const source=readFileSync(new URL('../js/game/09-gameplay.js',import.meta.url),'utf8');
  const coverage=source.slice(source.indexOf('function coverageSummary()'),source.indexOf('/* Quadrants the current raiders'));
  const structures=[],messages=[];
  const ctx=createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],window:{},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state:{mode:'playing',player:{x:72,y:72},wood:10,stone:8,wool:0,defenseStore:{},watchDuty:{Judah:2}},tribeFightingMen:()=>1000,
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
  assert.equal(ctx.state.wood,4);assert.equal(ctx.state.stone,8);
  assert.deepEqual(Array.from(run('coverageSummary().covered')),['NE']);
  run("selectDefenseTool('sentry');placeStructure(67,77);");
  assert.equal(structures.length,2);assert.equal(ctx.state.wood,4);assert.equal(ctx.state.stone,8);assert.equal(structures[1].level,1);
  assert.ok(run('coverageSummary().covered.length')>=2);
  run("selectDefenseTool('tower');placeStructure(77,77);");assert.equal(structures.length,2);
  ctx.state.defenseStore.tower=1;ctx.state.watchDuty.Judah=4;
  run("selectDefenseTool('tower');placeStructure(77,77);");
  assert.equal(structures.length,3);assert.equal(ctx.state.defenseStore.tower,0);
  assert.equal(ctx.state.wood,4);assert.equal(ctx.state.stone,8);assert.equal(structures[2].level,2);
  assert.ok(run('coverageSummary().covered.length')>=3);
});

test('Sabbath plague is triggered only once by a confirmed valid new defense; cancelling, repair, and redeployment are exempt',()=>{
  const source=readFileSync(new URL('../js/game/09-gameplay.js',import.meta.url),'utf8');
  const plague=source.slice(source.indexOf('function sickCount()'),source.indexOf('function healSickCitizens('));
  const people=[{sick:true},{sick:false},{sick:false},{sick:false}];
  const structures=[],messages=[],prompts=[],saves=[];
  let allow=false, revealed=true;
  const state={mode:'playing',day:14,player:{x:72,y:72},health:95,wood:24,stone:24,wool:0,sick:1,
    defenseStore:{},tribeStats:{Judah:{health:100},Dan:{health:5},Levi:{health:0},Asher:{} }};
  const ctx=createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],window:{confirm:message=>{prompts.push(message);return allow}},
    sabbathMannaEnabled:()=>revealed,t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state,people,
    structures,campTents:[],pops:[],sinaiG:[],blocked:()=>false,sanctuaryReady:()=>true,
    closeCamp(){},updateStageMenu(){},updateHud(){},saveGame(){saves.push(JSON.parse(JSON.stringify({state,structures})))},recordJourneyBuildGoal(){},markRebuild(){},burst(){},playSfx(){},haptic(){},say:m=>messages.push(m),camX:0,camY:0});
  for(const file of ['01-boot-core.js','10-muster.js'])runInContext(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'),ctx);
  runInContext(plague+"\nshowBuildBanner=()=>{};updateBuildBar=()=>{};updateCampUI=()=>{};renderDefenseTools=()=>{};defenseDockOpen=()=>true;",ctx);
  const run=s=>runInContext(s,ctx);
  run("selectDefenseTool('tower');placeStructure(72,72);");
  assert.equal(prompts.length,0); assert.equal(saves.length,0);
  assert.equal(state.wood,24);assert.equal(state.stone,24);assert.equal(state.sick,1);
  run('stageDefensePlacement(77,67);');
  assert.equal(prompts.length,0);assert.equal(state.wood,24);assert.equal(structures.length,0);
  run('confirmDefensePlacement();');
  assert.equal(prompts.length,1);assert.match(prompts[0],/Sabbath.*plague/);
  assert.equal(structures.length,0);assert.equal(state.tribeStats.Judah.health,100);assert.equal(state.stone,24);assert.equal(saves.length,0);
  assert.match(messages.at(-1),/cancelled/);
  allow=true;
  run("selectDefenseTool('tower');placeStructure(77,67);");
  assert.equal(prompts.length,2);assert.equal(structures.length,1);
  assert.equal(state.wood,18);assert.equal(state.stone,24);
  assert.deepEqual(Object.values(state.tribeStats).map(row=>row.health),[88,0,0,88]);
  assert.equal(state.health,95);assert.equal(state.sick,4);
  assert.equal(saves.length,1);assert.equal(saves[0].state.sick,4);
  assert.equal(saves[0].state.tribeStats.Judah.health,88);
  assert.match(messages.at(-1),/0–12 health points per tribe; 3 additional camp citizens/);
  run('placeStructure(77,67);'); // occupied spot: no second penalty or charge
  assert.equal(prompts.length,2);assert.equal(state.tribeStats.Judah.health,88);assert.equal(saves.length,1);
  state.defenseStore.sentry=1;
  state.watchDuty={Judah:4,Dan:1};
  run("selectDefenseTool('sentry');placeStructure(67,77);");
  assert.equal(prompts.length,2);assert.equal(structures.length,2);
  assert.equal(state.stone,24);assert.equal(state.wood,18);assert.equal(state.defenseStore.sentry,0);
  assert.equal(state.tribeStats.Judah.health,88);assert.equal(saves.length,2);
  structures[0].integrity=.5;
  run("selectDefenseTool('repair');placeStructure(77,67);");
  assert.equal(prompts.length,2);assert.equal(state.tribeStats.Judah.health,88);assert.equal(state.stone,24);assert.equal(state.wood,17);
  // Before the Sabbath ordinance is acknowledged, seventh-day placement is ordinary.
  revealed=false;
  run("selectDefenseTool('sentry');placeStructure(77,77);");
  assert.equal(prompts.length,2);assert.equal(state.tribeStats.Judah.health,88);
  revealed=true;state.trial={};
  run("selectDefenseTool('sentry');placeStructure(67,67);");
  assert.equal(prompts.length,2);assert.equal(state.tribeStats.Judah.health,88);
  state.trial=null;state.day=15;
  assert.deepEqual(JSON.parse(JSON.stringify(run('applySabbathPlague()'))),{affectedTribes:0,totalHealthLost:0,minLoss:0,maxLoss:0,sickAdded:0});
});

test('defense levels, confirmed company staffing, exact upgrades, migration storage and perimeter limits are coherent',()=>{
  const structures=[],prompts=[],messages=[],saves=[];
  let allow=false,revealed=true;
  const state={mode:'playing',day:15,wood:20,stone:10,player:{x:72,y:72},defenseStore:{sentry:0,tower:0},defenseStoreLevels:{sentry:[],tower:[]},watchDuty:{Judah:1},health:90,tribeStats:{Judah:{health:100}},sick:0};
  const ctx=createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],window:{confirm:message=>{prompts.push(message);return allow}},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state,
    tribeFightingMen:(name,kind,duty)=>name==='Judah'?(duty.Judah||0)*100:0,
    sabbathMannaEnabled:()=>revealed,people:[{sick:false},{sick:false}],structures,campTents:[],pops:[],sinaiG:[],blocked:()=>false,sanctuaryReady:()=>true,
    closeCamp(){},updateStageMenu(){},updateHud(){},saveGame(){saves.push(JSON.parse(JSON.stringify({state,structures})))},recordJourneyBuildGoal(){},markRebuild(){},burst(){},playSfx(){},haptic(){},say:m=>messages.push(m),camX:0,camY:0});
  for(const file of ['01-boot-core.js','10-muster.js'])runInContext(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'),ctx);
  const gameplay=readFileSync(new URL('../js/game/09-gameplay.js',import.meta.url),'utf8');
  runInContext(gameplay.slice(gameplay.indexOf('function sickCount()'),gameplay.indexOf('function healSickCitizens('))+"\nshowBuildBanner=()=>{};updateBuildBar=()=>{};updateCampUI=()=>{};renderDefenseTools=()=>{};defenseDockOpen=()=>true;",ctx);
  const run=s=>runInContext(s,ctx);
  assert.equal(run("defenseProfile({kind:'sentry'}).level"),3);
  assert.equal(run("defenseProfile({kind:'tower'}).level"),2);
  assert.equal(run("buildingCapacity('sentry',0,0)"),1);
  state.watchDuty.Judah=2;
  run("selectDefenseTool('sentry');placeStructure(77,67);");
  assert.equal(structures[0].level,1);assert.equal(state.wood,20);assert.equal(state.stone,10);
  run('placeStructure(78,67);');assert.equal(structures.length,1);assert.match(messages.at(-1),/2.5 tiles/);
  state.watchDuty.Judah=1;
  run("selectDefenseTool('tower');placeStructure(67,77);");
  assert.equal(structures[1].level,1);assert.equal(state.wood,14);assert.equal(state.stone,10);
  assert.deepEqual(Array.from(run('[...campDefenseStaffing().values()]')),[100,0]);
  assert.deepEqual(Array.from(run('[...campDefenseStaffing({Judah:3}).values()]')),[100,100]);
  assert.equal(run('campDefenseGarrison().total'),100);
  assert.equal(run('effectiveDefenseStrength(structures[1],0)'),0);
  const baseStrength=run('effectiveDefenseStrength(structures[0],100)');
  state.watchDuty.Judah=4;
  run("selectDefenseTool('upgrade');placeStructure(77,67);");
  assert.equal(prompts.length,1);assert.equal(structures[0].level,1);assert.equal(state.wood,14);
  allow=true;
  run('placeStructure(77,67);');
  assert.equal(structures[0].level,2);assert.equal(state.wood,10);assert.equal(state.stone,10);
  assert.ok(run('effectiveDefenseStrength(structures[0],200)')>baseStrength);
  assert.equal(run("nextDefenseMaterialNeed('stone')"),2);
  state.day=21;
  run('placeStructure(77,67);');
  assert.equal(structures[0].level,3);assert.equal(state.stone,8);assert.equal(state.tribeStats.Judah.health,88);assert.equal(state.health,90);
  assert.match(prompts.at(-1),/Sabbath warning/);assert.equal(saves.at(-1).structures[0].level,3);
  run('packCampDefense(structures[0]);structures.splice(0,1);');
  assert.equal(state.defenseStoreLevels.sentry[0].level,3);assert.equal(state.defenseStore.sentry,1);
  const stone=state.stone,wood=state.wood,health=state.tribeStats.Judah.health;
  run("selectDefenseTool('sentry');placeStructure(77,67);");
  assert.equal(structures.at(-1).level,3);assert.equal(state.stone,stone);assert.equal(state.wood,wood);
  assert.equal(state.tribeStats.Judah.health,health);assert.equal(state.defenseStore.sentry,0);
  assert.equal(state.defenseStoreLevels.sentry.length,0);
  assert.equal(run('normalizeDefenseStoreLevels({tower:1},null).tower[0].level'),2);
  assert.equal(run('normalizeDefenseStructure({kind:"tower",level:4}).level'),4);
  run("state.defenseStore.tower=10;");assert.equal(run('remainingDefenseSlots()'),0);
  assert.equal(run("canAfford('sentry')"),false);
});

test('ruined placed flock pens and tents are removed alongside ruined defenses without shifting indices',()=>{
 const ctx=createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],structures:[{kind:'tower',x:1,y:1},{kind:'pen',x:2,y:2},{kind:'tent',x:3,y:3},{kind:'granary',x:4,y:4}],CAMP:{x:0,y:0},
   CAMP_DEFENSE_RANGE:{tower:8},clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),markRebuild(){}});
 runInContext(readFileSync(new URL('../js/game/06-encounters.js',import.meta.url),'utf8'),ctx);
 const damage=runInContext('applyRaidDefenseDamage([{index:0,integrity:0}],[{index:1,destroyed:true},{index:2,destroyed:true},{index:3,destroyed:false}]);',ctx);
 assert.equal(damage.postsDestroyed,1);assert.equal(damage.pens,1);assert.equal(damage.tents,1);assert.equal(damage.stores,0);
 assert.deepEqual(Array.from(ctx.structures,s=>s.kind),['granary']);
});

test('ruined tribal tents remain removed from the active camp and have a stable saved key',()=>{
 const ctx=createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],state:{ruinedCampTents:[]},CAMP:{x:0,y:0},structures:[],campTents:[{x:4,y:5},{x:7,y:9}],CAMP_DEFENSE_RANGE:{},markRebuild(){}});
 runInContext(readFileSync(new URL('../js/game/06-encounters.js',import.meta.url),'utf8'),ctx);
 runInContext('applyRaidDefenseDamage([],[],["4,5"]);',ctx);
 assert.deepEqual(Array.from(ctx.campTents,t=>[t.x,t.y]),[[7,9]]);
 assert.deepEqual(Array.from(ctx.state.ruinedCampTents),['4,5']);
});

test('defense location drafts move without spending or saving and confirm only the final valid tile',()=>{
  const structures=[],messages=[],saves=[],prompts=[];
  const state={mode:'playing',day:15,wood:12,stone:6,wool:0,player:{x:72,y:72},defenseStore:{sentry:0,tower:1},defenseStoreLevels:{sentry:[],tower:[{level:3,integrity:.7}]},tribeStats:{},watchDuty:{}};
  const ctx=createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],window:{confirm:msg=>{prompts.push(msg);return true}},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state,
    structures,campTents:[],pops:[],sinaiG:[],blocked:()=>false,sanctuaryReady:()=>true,
    closeCamp(){},updateStageMenu(){},updateHud(){},saveGame(){saves.push(JSON.parse(JSON.stringify(structures)))},recordJourneyBuildGoal(){},markRebuild(){},burst(){},playSfx(){},haptic(){},say:m=>messages.push(m),camX:0,camY:0});
  for(const file of ['01-boot-core.js','10-muster.js'])runInContext(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'),ctx);
  runInContext('showBuildBanner=()=>{};updateBuildBar=()=>{};updateCampUI=()=>{};renderDefenseTools=()=>{};defenseDockOpen=()=>true;',ctx);
  const run=s=>runInContext(s,ctx);
  run("selectDefenseTool('tower');stageDefensePlacement(77,67);stageDefensePlacement(67,77);");
  assert.equal(structures.length,0);assert.equal(state.wood,12);assert.equal(state.defenseStore.tower,1);assert.equal(saves.length,0);assert.equal(prompts.length,0);
  assert.equal(state.defenseDraft.x,67);assert.equal(state.defenseDraft.y,77);
  run('stageDefensePlacement(72,72)');
  assert.ok(run('defenseDraftIssue(activeDefenseDraft())'));assert.equal(run('confirmDefensePlacement()'),false);assert.equal(structures.length,0);
  run('stageDefensePlacement(77,77)');
  assert.equal(run('confirmDefensePlacement()'),true);assert.equal(structures.length,1);assert.equal(structures[0].x,77);assert.equal(structures[0].y,77);assert.equal(structures[0].level,3);assert.equal(structures[0].integrity,.7);assert.equal(state.defenseStore.tower,0);assert.equal(state.wood,12);assert.equal(saves.length,1);assert.equal(state.defenseDraft,null);
  assert.equal(run('confirmDefensePlacement()'),false);
  run("selectDefenseTool('tower');stageDefensePlacement(67,67);cancelBuild()");
  assert.equal(state.defenseDraft,null);assert.equal(state.wood,12);assert.equal(saves.length,1);
  run("selectDefenseTool('tower');stageDefensePlacement(67,67)");
  assert.equal(run('confirmDefensePlacement()'),true);assert.equal(state.wood,6);assert.equal(saves.length,2);
  run("selectDefenseTool('sentry');stageDefensePlacement(67,77);selectDefenseTool('upgrade')");
  assert.equal(state.defenseDraft,null);assert.equal(run('confirmDefensePlacement()'),false);
});

test('pointer placement stages defenses and the confirm control commits the draft',()=>{
 const inputs=readFileSync(new URL('../js/game/16-input.js',import.meta.url),'utf8');
 const overlays=readFileSync(new URL('../js/game/17-overlays.js',import.meta.url),'utf8');
 assert.match(inputs,/\['tower','sentry'\]\.includes\(state\.buildMode\)\) stageDefensePlacement/);
 assert.match(inputs,/if\(dragStart\.movingDraft\)\{stageDefensePlacement/);
 assert.match(overlays,/if\(action==='confirm'\)confirmDefensePlacement\(\)/);
});

test('watchtowers may be placed far outside camp and the newly placed tower can move without paying twice',()=>{
 const state={mode:'playing',day:15,wood:20,stone:8,wool:0,player:{x:72,y:72},defenseStore:{},tribeStats:{},watchDuty:{}};
 const structures=[],saves=[];
 const ctx=createContext({placementGroundSafe:()=>true,decor:[],woodNodes:[],rockNodes:[],window:{confirm:()=>true},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state,structures,campTents:[],pops:[],sinaiG:[],blocked:(x,y)=>x===119&&y===80,sanctuaryReady:()=>true,
 closeCamp(){},updateStageMenu(){},updateHud(){},saveGame(){saves.push(structures.map(s=>({...s})))},recordJourneyBuildGoal(){},markRebuild(){},burst(){},playSfx(){},haptic(){},say(){},camX:0,camY:0});
 for(const file of ['01-boot-core.js','10-muster.js'])runInContext(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'),ctx);
 runInContext('showBuildBanner=()=>{};updateBuildBar=()=>{};updateCampUI=()=>{};renderDefenseTools=()=>{};defenseDockOpen=()=>true;',ctx);
 const run=s=>runInContext(s,ctx);
 assert.equal(run("structurePlacementIssue(110,72,'tower')"),'');
 assert.match(run("structurePlacementIssue(144,72,'tower')"),/playable wilderness/);
 assert.match(run("structurePlacementIssue(110,72,'granary')"),/closer/);
 run("selectDefenseTool('tower');stageDefensePlacement(110,72);confirmDefensePlacement()");
 assert.equal(structures.length,1);assert.equal(state.wood,14);assert.equal(state.defenseSelection,structures[0]);
 assert.equal(run('moveRecentDefense(selectedPlacedDefense())'),true);
 run('stageDefensePlacement(119,80)');
 assert.equal(run('confirmDefensePlacement()'),false);assert.equal(structures[0].x,110);
 run('stageDefensePlacement(118,80);confirmDefensePlacement()');
 assert.equal(structures[0].x,118);assert.equal(structures[0].y,80);assert.equal(state.wood,14);assert.equal(structures.length,1);
 state.watchDuty={Judah:2};
 run("selectedDefenseAction('upgrade')");
 assert.equal(structures[0].level,2);assert.equal(state.wood,10);assert.equal(run('defenseProfile(structures[0]).range'),5.5);
 state.recentDefense=null;assert.equal(run('moveRecentDefense(selectedPlacedDefense())'),false);
 assert.equal(saves.length,3);
});


test('free sentries are limited by confirmed eligible Watch crews and cannot be duplicated through packing',()=>{
 const structures=[],state={mode:'playing',wood:20,stone:8,watchDuty:{},defenseStore:{sentry:0,tower:0},tribeStats:{}};
 const ctx=createContext({window:{},state,structures,TRIBES:[{name:'Judah'},{name:'Levi'},{name:'Dan'}],tribeCrewCap:()=>4,tribeFightingMen:(name,kind,duty)=>name==='Levi'?0:(duty?.[name]||0)*300,SVG:x=>x,IG:'#fff',IC:'#fff',IW:'#fff',IO:'#fff',IR:'#fff',IK:'#fff',t:s=>s,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),BUILD_COSTS:{tower:{wood:6},sentry:{wood:0,stone:0}}});
 const run=s=>runInContext(s,ctx);
 run(readFileSync(new URL('../js/game/10-muster.js',import.meta.url),'utf8'));
 assert.equal(run('sentryPostLimit()'),0);
 assert.equal(run("canAfford('sentry')"),false);
 state.watchDuty={Judah:1};
 assert.equal(run('sentryPostLimit()'),1);assert.equal(run("canAfford('sentry')"),true);
 structures.push({kind:'sentry',level:1,integrity:1});
 assert.equal(run("canAfford('sentry')"),false);
 assert.match(run("newDefenseLimitIssue('sentry')"),/Confirm more Watch crews/);
 state.watchDuty={Judah:2,Levi:4};
 assert.equal(run('sentryPostLimit()'),2);
 assert.equal(run("remainingNewDefenseSlots('sentry')"),1);
 structures.push({kind:'sentry',level:2,integrity:1});
 assert.equal(run("canAfford('sentry')"),false);
 run('packCampDefense(structures[1]);structures.splice(1,1);');
 assert.equal(run("remainingNewDefenseSlots('sentry')"),0);
 assert.equal(run("canAfford('sentry')"),false,'level 2 post needs two crews besides the already deployed post');
 state.watchDuty={Judah:3};assert.equal(run("canAfford('sentry')"),true,'stored paid piece can be redeployed with sufficient crews');
 run("payFor('sentry');structures.push({kind:'sentry',level:2,integrity:1});");
 assert.equal(run("canAfford('sentry')"),false);
 state.watchDuty={Judah:1};
 assert.deepEqual(Array.from(run('[...campDefenseStaffing().values()]')).filter(n=>n>0).length,1);
 state.watchDuty={};
 assert.equal(structures.length,2,'prior constructions remain grandfathered');
 assert.ok(Array.from(run('[...campDefenseStaffing().values()]')).every(n=>n===0));
 run('packCampDefense(structures[1]);structures.splice(1,1);');
 assert.equal(run("canAfford('sentry')"),false,'stored post cannot enter service without Watch duty');
 state.watchDuty={Judah:3};assert.equal(run("canAfford('sentry')"),true);
 run("payFor('sentry');structures.push({kind:'sentry',level:2,integrity:1});");
 assert.equal(run("remainingNewDefenseSlots('sentry')"),0);
 assert.equal(run("canAfford('tower')"),true,'paid towers retain existing rules');
 state.watchDuty={Judah:4,Dan:4};
 assert.equal(run('sentryPostLimit()'),8);
 for(let i=0;i<10;i++)structures.push({kind:'tower',level:1});
 assert.equal(run('remainingDefenseSlots()'),0);
 assert.equal(run("canAfford('sentry')"),false);
 assert.equal(run("canAfford('tower')"),false);
});


test('upgrade availability reflects actual materials, not simply an upgradeable level',()=>{
 const structures=[{kind:'sentry',level:1},{kind:'tower',level:3}],state={wood:0,stone:0,wool:0,watchDuty:{Judah:5}};
 const ctx=createContext({state,structures,TRIBES:[{name:'Judah'}],tribeCrewCap:()=>8,SVG:x=>x,IG:'#fff',IC:'#fff',IW:'#fff',IO:'#fff',IR:'#fff',IK:'#fff',BUILD_LABELS:{sentry:'Sentry post',tower:'Watchtower'},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??'')});
 const run=s=>runInContext(s,ctx);run(readFileSync(new URL('../js/game/10-muster.js',import.meta.url),'utf8'));
 let status=run('defenseUpgradeStatus()');assert.equal(status.enabled,false);assert.match(status.message,/Sentry post needs 4 more wood/);
 state.wood=4;status=run('defenseUpgradeStatus()');assert.equal(status.enabled,true);assert.match(status.message,/1 of 2/);
 state.stone=4;status=run('defenseUpgradeStatus()');assert.equal(status.enabled,true);assert.match(status.message,/2 of 2/);
 structures[0].level=4;structures[1].level=4;status=run('defenseUpgradeStatus()');assert.equal(status.enabled,false);assert.equal(status.message,'No defenses can upgrade');
});


test('upgraded defenses consume one additional Watch crew per level, up to level four',()=>{
 const structures=[{kind:'sentry',level:1}],state={wood:20,stone:20,wool:0,watchDuty:{Judah:1},defenseStore:{}};
 const ctx=createContext({state,structures,TRIBES:[{name:'Judah'}],tribeCrewCap:()=>8,tribeFightingMen:(name,kind,duty)=>(duty.Judah||0)*300,SVG:x=>x,IG:'#fff',IC:'#fff',IW:'#fff',IO:'#fff',IR:'#fff',IK:'#fff',BUILD_LABELS:{sentry:'Sentry post'},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??'')});
 const run=s=>runInContext(s,ctx);run(readFileSync(new URL('../js/game/10-muster.js',import.meta.url),'utf8'));
 assert.equal(run('defenseProfile("sentry",4).capacity'),400);
 assert.equal(run('defenseUpgradeStatus().enabled'),false);
 state.watchDuty.Judah=2;assert.equal(run('defenseUpgradeStatus().enabled'),true);
 structures[0].level=2;assert.equal(run('deployedDefenseCrewCost()'),2);assert.equal(run("remainingNewDefenseSlots('sentry')"),0);
 state.watchDuty.Judah=4;structures[0].level=4;assert.equal(run('[...campDefenseStaffing().values()][0]'),400);
 state.watchDuty.Judah=2;assert.equal(run('[...campDefenseStaffing().values()][0]'),200);assert.equal(run('staffedDefenseProfile(structures[0],200).range'),4.2);
});


test('upgraded posts muster real additional clans into the field without duplicating the stationary guard',()=>{
 const local={kind:'sentry',level:4,x:76,y:72},remote={kind:'sentry',level:2,x:100,y:72};
 const ctx=createContext({state:{manna:12,watchDuty:{Judah:6}},structures:[local,remote],CAMP:{x:72,y:72},campDefenseStaffing:()=>new Map([[local,400],[remote,200]]),
  defenseProfile:s=>s.kind==='sentry'?{level:s.level,range:5,strength:10,height:1,capacity:s.level*100}:null,defenseCondition:()=>1,totalLivestock:()=>100,
  campDefenseGarrison:()=>({byTribe:{Judah:600},total:600}),TRIBES:[{name:'Judah'}],quantizeMusterMen:(n,v)=>v||0,musterDraftTotal:d=>Object.values(d).reduce((a,b)=>a+b,0)});
 const run=s=>runInContext(s,ctx);
 run(readFileSync(new URL('../js/game/06-encounters.js',import.meta.url),'utf8'));
 const field=run('campaignBattleField()');
 assert.equal(field.size,36);assert.equal(field.surveySite.x,86);
 assert.equal(field.layout.filter(x=>x.t==='sentry').length,2,'both sentries retain their surveyed coordinates');
 assert.deepEqual(JSON.parse(JSON.stringify(field.layout.filter(x=>x.t==='sentry').map(x=>[x.x,x.y,x.staffed]))),[[76,72,100],[100,72,100]]);
 assert.deepEqual(JSON.parse(JSON.stringify(field.postReinforcements)),[{x:76,y:72,clans:3},{x:100,y:72,clans:1}]);
 const host=run('defenseBattleMuster({byTribe:{Judah:100}},campaignBattleField().garrison,"defend-raid",campaignBattleField().postReinforcements)');
 assert.equal(host.total,700);assert.equal(host.mobileTotal,100);assert.equal(host.garrisonMen,600);assert.equal(host.postMen,400);assert.equal(host.casualtyByTribe.Judah,500);
});

test('direct staffing fills the selected tower from idle crews and preserves other work and standing posts',()=>{
 const structures=[{kind:'sentry',level:1,x:3,y:3},{kind:'tower',level:2,x:6,y:6}];
 const state={mode:'playing',day:2,roleDay:2,watchDuty:{Judah:1,Dan:0},tribeRoles:{Judah:{watch:1,manna:1},Dan:{watch:0,water:1},Levi:{camp:0}},defenseSelection:structures[1]};
 const ctx=createContext({state,structures,TRIBES:[{name:'Judah'},{name:'Dan'},{name:'Levi'}],tribeCrewCap:n=>n==='Levi'?1:3,tribeFightingMen:(n,k,d)=>(d[n]||0)*300,roleAllocationTotal:r=>Object.values(r).reduce((a,b)=>a+b,0),canAssignRole:n=>n!=='Levi',SVG:x=>x,IG:'#fff',IC:'#fff',IW:'#fff',IO:'#fff',IR:'#fff',IK:'#fff',BUILD_LABELS:{sentry:'Sentry post',tower:'Watchtower'},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),say(){},updateHud(){},saveGame(){}});
 const run=s=>runInContext(s,ctx);run(readFileSync(new URL('../js/game/10-muster.js',import.meta.url),'utf8'));
 run('renderDefenseTools=()=>{}');
 assert.equal(run('campDefenseStaffing().get(structures[1])'),0);
 assert.equal(run('selectedDefenseCrewPlan(structures[1]).available'),2);
 assert.equal(run('assignSelectedDefenseCrews(structures[1])'),true);
 assert.equal(run('campDefenseStaffing().get(structures[0])'),100);
 assert.equal(run('campDefenseStaffing().get(structures[1])'),200);
 assert.equal(state.tribeRoles.Judah.manna,1);
 assert.equal(state.tribeRoles.Dan.water,1);
 assert.equal(run('sentryPostLimit()'),3);
 assert.equal(run('defenseCrewPool().unassigned'),2); // one eligible + one Levi
 assert.equal(run('selectedDefenseCrewPlan(structures[1]).available'),0);
 assert.equal(run('assignSelectedDefenseCrews(structures[1])'),false);
});
