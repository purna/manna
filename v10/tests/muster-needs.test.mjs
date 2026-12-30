import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

test('muster shortcuts fill projected shortfalls using eligible idle crews', () => {
  const status = { textContent:'', set innerHTML(v){ this.textContent = String(v).replace(/<[^>]*>/g,''); } };
  const context = createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text),
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    window:{},
    document:{ getElementById:id => id === 'roleAssignmentStatus' ? status : { querySelector:() => null } },
    state:{ mode:'roles', day:1, manna:0, campWater:34, wood:0 },
    playSfx(){}
  });
  const run = source => runInContext(source, context);
  for (const file of ['01-boot-core.js','10-muster.js']){
    run(readFileSync(new URL('../js/game/' + file, import.meta.url), 'utf8'));
  }
  run("state.tribeRoles = emptyTribeRoles(); renderRoleMuster = () => {}; state.tribeRoles.Reuben.wood = 1;");
  run("assignMusterNeed('manna');");
  assert.equal(run('laborYields().manna'), 3);
  assert.equal(run('state.tribeRoles.Reuben.wood'), 1);
  assert.equal(run("musterNeeds().find(need => need.id === 'manna').met"), true);
  run("assignMusterNeed('wood');");
  assert.equal(run('laborYields().wood'), 6);
  assert.equal(run("musterNeeds().find(need => need.id === 'wood').met"), true);
  assert.match(run("musterNeeds().find(need => need.id === 'wood').text"), /0 in store · 6 by dusk/);
  assert.equal(run("musterNeeds().find(need => need.id === 'wood').crews"), 0);

  run("state.raidLog = [{day:1}]; state.tribeRoles = emptyTribeRoles(); for (const t of TRIBES) if (t.name !== 'Levi') state.tribeRoles[t.name].camp = tribeCrewCap(t.name);");
  run("assignMusterNeed('watch');");
  assert.equal(run('laborTotals().watch'), 0);
  run("state.tribeRoles.Judah.camp--; assignMusterNeed('watch');");
  assert.equal(run('state.tribeRoles.Levi.watch'), 0);
  assert.equal(run('state.tribeRoles.Judah.watch'), 1);
  assert.match(status.textContent, /1 crew short|Only 0 of 1 could be placed/);

  run("state.day = 7; state.tribeRoles = emptyTribeRoles(); assignMusterNeed('manna');");
  assert.equal(run('laborTotals().manna'), 0);
});

test('tribal materials are conserved and repeated heavy levies stall growth', () => {
  const warnings = [];
  const context = createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text), t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s, window:{}, state:{wood:0,stone:0,tribeStats:{}}, say:message => warnings.push(message) });
  const run = source => runInContext(source, context);
  for (const file of ['01-boot-core.js','10-muster.js']){
    run(readFileSync(new URL('../js/game/' + file, import.meta.url), 'utf8'));
  }
  run(`state.tribeStats = seedTribeStats(); state.tribeRoles = emptyTribeRoles();
    state.tribeRoles.Reuben.wood = 2; state.tribeRoles.Reuben.stone = 1;
    state.tribeStats.Reuben.materialLevy = {wood:1,stone:0};
    collectTribalMaterials();
  `);
  assert.equal(run('state.wood'), 1);
  assert.equal(run('state.stone'), 0);
  assert.equal(run('state.tribeStats.Reuben.familyMaterials.wood'), 1);
  assert.equal(run('state.tribeStats.Reuben.familyMaterials.stone'), 1);
  assert.equal(run('state.tribeStats.Reuben.unrest'), 0);
  run(`state.tribeStats.Reuben.materialLevy = {wood:3,stone:1};
    collectTribalMaterials(); collectTribalMaterials(); collectTribalMaterials();`);
  assert.equal(run('state.wood'), 7);
  assert.equal(run('state.tribeStats.Reuben.unrest'), 12);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /heavy levies threaten growth for Reuben/);
  assert.equal(run('advanceTribeProjects(state.tribeStats.Reuben)'), true);
  assert.equal(run('state.tribeStats.Reuben.levyHeavyDays'), 0);
  run('state.tribeStats.Reuben.familyMaterials.wood = 5; state.tribeStats.Reuben.familyMaterials.wool = 2;');
  assert.equal(run('advanceTribeProjects(state.tribeStats.Reuben)'), false);
  assert.equal(run('state.tribeStats.Reuben.familyProjects.tent'), 1);
  assert.equal(run('state.tribeStats.Reuben.familyMaterials.wood'), 0);
  assert.equal(run("buildingCapacity('granary',12,0)"), 2);
  assert.equal(run("buildingCapacity('tent',10,0,0)"), 0);
  assert.equal(run("buildingCapacity('tent',10,0,2)"), 1);
  run("state.wood = 5; state.stone = 6; state.wool = 0;");
  assert.equal(run("payFor('tent')"), false);
  assert.equal(run("state.wood"), 5);
  run("state.wool = 2;");
  assert.equal(run("payFor('tent')"), true);
  assert.equal(run("state.wood + state.wool"), 0);
  assert.equal(run("canAfford('sentry')"), false, "free sentry still needs Watch duty");
  run("state.watchDuty={Reuben:1}");
  assert.equal(run("canAfford('sentry')"), true);
  assert.equal(run("canAfford('tower')"), false);
  run("state.day = 1;");
  assert.ok(run("flockWoolYield()") > 0);
  run("state.day = 7;");
  assert.equal(run("flockWoolYield()"), 0);
});

test('the tribal harvest splits pooled food, water and wool without creating or losing yield', () => {
  const context = createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text), window:{}, state:{day:1,wood:0,stone:0,wool:0,manna:0,campWater:0} });
  const run = source => runInContext(source,context);
  for (const file of ['01-boot-core.js','10-muster.js']){
    run(readFileSync(new URL('../js/game/' + file,import.meta.url),'utf8'));
  }
  run(`state.tribeStats = seedTribeStats();
    state.tribeRoles = emptyTribeRoles();
    for (const name of ['Reuben','Judah','Dan']){
      state.tribeRoles[name].manna = 2;
      state.tribeRoles[name].water = 2;
      state.tribeStats[name].materialLevy = {manna:0,water:0,wool:0};
    }`);
  const forecast = run('campMaterialPlan()');
  assert.equal(forecast.manna + forecast.householdManna,6);
  assert.equal(forecast.water + forecast.householdWater,6);
  const actual = run('collectTribalMaterials()');
  assert.equal(actual.manna,forecast.manna);
  assert.equal(actual.water,forecast.water);
  assert.equal(actual.wool,forecast.wool);
  assert.equal(run('state.manna'),forecast.manna);
  assert.equal(run('state.campWater'),forecast.water);
  assert.equal(run('state.wool + Object.values(state.tribeStats).reduce((sum,row) => sum + row.familyMaterials.wool,0)'),run('flockWoolYield()'));
});

test('manna forecast shows the real day-one target and exact remaining crew count', () => {
  const context = createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text),window:{},escapeHtml:s=>String(s),t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state:{day:1,manna:0,campWater:34,wood:6,stone:6,harvestMod:1}});
  const run = src => runInContext(src,context);
  for (const file of ['01-boot-core.js','10-muster.js']) run(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'));
  run("state.tribeStats=seedTribeStats(); state.tribeRoles=emptyTribeRoles(); let remaining=2; for(const tribe of TRIBES){const n=Math.min(remaining,tribeCrewCap(tribe.name));state.tribeRoles[tribe.name].manna=n;remaining-=n;}");
  const food=()=>run("musterNeeds().find(n=>n.id==='manna')");
  assert.equal(food().met,false);
  assert.equal(food().crews,1);
  assert.match(food().note,/2 manna crews · 2 expected \+ 0 stored = 2\/3/);
  run("state.tribeRoles.Dan.manna++;");
  assert.equal(run('laborYields().manna'),3);
  assert.equal(food().met,true);
  run("state.harvestMod=.5;");
  assert.equal(run('laborYields().manna'),2);
  assert.equal(food().crews,2);
  assert.equal(run('Object.values(tribeHarvests()).reduce((s,v)=>s+v.manna,0)'),2);
  run("state.day=7; state.harvestMod=1;");
  assert.equal(food().met,false);
  assert.equal(food().crews,0);
  assert.match(food().note,/no manna falls today/);
});


test('finite crew deliveries count today, are capped, and cannot be claimed twice', () => {
  const ctx=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text),window:{},escapeHtml:s=>String(s),t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state:{day:1,mode:'roles',manna:0,campWater:0,wood:0,stone:0,wool:0,dayTracking:{},monthTracking:{},campSupply:{water:1,wood:1,stone:0,prayed:false}},
    waterNearCamp:()=>true,woodNodes:[],rockNodes:[],say(){},updateHud(){},saveGame(){}});
  const run = code=>runInContext(code,ctx);
  for(const file of ['01-boot-core.js','10-muster.js'])run(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'));
  run("state.tribeStats=seedTribeStats();state.tribeRoles=emptyTribeRoles();state.tribeRoles.Judah.water=3;state.tribeRoles.Dan.wood=2;state.tribeRoles.Gad.stone=2;state.tribeRoles.Reuben.manna=2;renderRoleMuster=()=>{};");
  assert.equal(run('campMaterialPlan().water'),1);
  run('deliverDailyCrewHarvest();deliverDailyCrewHarvest();');
  assert.equal(run('state.campWater'),1);
  assert.equal(run('state.wood'),1);
  assert.equal(run('state.stone'),0);
  assert.equal(run('state.dayTracking.manna'),2);
  assert.equal(run('state.dayTracking.water'),1);
  assert.equal(run('state.dayTracking.wood'),1);
  assert.equal(run('state.collectionHistory.length'),1);
  assert.equal(run('state.collectionHistory[0].slice(0,5).join(",")'), '1,2,1,1,0');
  assert.equal(run('state.collectionHistory[0][5]'),run('flockWoolYield()'));
  assert.equal(run('state.campSupply.water'),0);
  assert.equal(run('campMaterialPlan().water'),0);
  assert.equal(run("musterNeeds().find(n=>n.id==='water').dry"),true);
  run("resolveCampWaterChoice('pray');");
  assert.equal(run('state.campSupply.water'),12);
  assert.equal(run('state.campSupply.prayed'),true);
  run("state.campSupply.water=0;resolveCampWaterChoice('pray');");
  assert.equal(run('state.campSupply.water'),0);
});
test('rebellion handles translated notices rather than shadowing the translation helper',()=>{
  const source=readFileSync(new URL('../js/game/08-trials.js',import.meta.url),'utf8');
  const body=source.slice(source.indexOf('function tribeRebellion('),source.indexOf('function resolveTribeDay('));
  const messages=[];
  const context=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text),state:{day:4,manna:8,campWater:10,faith:60,health:90,monthTracking:{}},row:{unrest:80},t:s=>s,clamp:(n,min,max)=>Math.min(max,Math.max(min,n)),igniteTents:()=>false,say:s=>messages.push(s),playSfx(){},haptic(){}});
  const healthSource=readFileSync(new URL('../js/game/04-state.js',import.meta.url),'utf8');
  const health=healthSource.slice(healthSource.indexOf('const WELLBEING_CAUSES'),healthSource.indexOf('function resetState()'));
  runInContext(health+body+";tribeRebellion({name:'Dan'},row)",context);
  assert.match(messages[0],/Dan rebels!/);
  assert.equal(context.state.monthTracking.tribeRebellions,1);
});

function priorityFixture(){
  const ctx=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>'Manna',
    window:{},escapeHtml:s=>String(s),t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),
    document:{getElementById:()=>({querySelector:()=>null})},playSfx(){},say(){},updateHud(){},
    waterNearCamp:()=>true,state:{mode:'roles',day:10,manna:3,campWater:4,wood:0,stone:0,wool:0,
      dayTracking:{},monthTracking:{},campSupply:{water:10,wood:10,stone:10}}
  });
  const run=src=>runInContext(src,ctx);
  for(const file of ['01-boot-core.js','10-muster.js'])
    run(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'));
  run(`state.tribeStats=seedTribeStats();state.tribeRoles=emptyTribeRoles();
    renderRoleMuster=()=>{}; musterOverviewTab='stores';
    for(const t of TRIBES) state.tribeRoles[t.name].camp=tribeCrewCap(t.name);`);
  return run;
}

test('collection priority moves one crew, previews the real result, and leaves stock alone until delivery',()=>{
  const run=priorityFixture();
  run('state.tribeRoles.Reuben.camp--;state.tribeRoles.Reuben.wood++;changeMusterPriority("select","stone")');
  const p=run('previewMusterPriority("stone")');
  assert.equal(p.tribe,'Reuben');assert.equal(p.from,'wood');assert.equal(p.gain,1);assert.equal(p.cost,1);
  assert.match(run("musterForecastHTML([])"), /collection-priority-list/);
  assert.doesNotMatch(run("musterForecastHTML([])"), /Apply crew change/);
  assert.equal(run('state.tribeRoles.Reuben.stone'),0);
  run('changeMusterPriority("cancel");changeMusterPriority("apply")');
  assert.equal(run('state.tribeRoles.Reuben.wood'),1);
  run('changeMusterPriority("select","stone");changeMusterPriority("apply")');
  assert.equal(run('state.tribeRoles.Reuben.wood'),0);
  assert.equal(run('state.stone'),0);
  run('deliverDailyCrewHarvest()');
  assert.equal(run('state.stone'),1);
  assert.equal(run('state.campSupply.stone'),9);
  assert.equal(run('previewMusterPriority("wood").status'),'delivered');
  run('changeMusterPriority("select","wood");changeMusterPriority("apply")');
  assert.equal(run('state.tribeRoles.Reuben.wood'),0);
});

test('a priority prefers idle crews, respects capacity, and cannot cook up yield at a depleted source',()=>{
  const run=priorityFixture();
  run('state.tribeRoles.Reuben.camp--; state.tribeRoles.Reuben.wood++; state.tribeRoles.Dan.camp--');
  const p=run('previewMusterPriority("stone")');
  assert.equal(p.tribe,'Dan');assert.equal(p.from,'idle');assert.equal(p.cost,0);
  run('state.tribeStats.Dan.materialLevy={stone:0}');
  assert.equal(run('previewMusterPriority("stone").tribe'),'Reuben');
  run('state.campSupply.stone=0');
  assert.equal(run('previewMusterPriority("stone").status'),'noGain');
  run('state.tribeRoles.Reuben.wood--;state.tribeRoles.Reuben.watch++;');
  assert.equal(run('previewMusterPriority("wood").from'),'idle');
  assert.equal(run('state.tribeRoles.Reuben.watch'),1);
});

test('rations, water and the sixth-day Sabbath reserve are protected',()=>{
  const run=priorityFixture();
  run('state.manna=0;state.campWater=3;state.tribeRoles.Reuben.camp-=3;state.tribeRoles.Reuben.manna=3;');
  assert.equal(run('previewMusterPriority("stone").status'),'short');
  run('state.tribeRoles.Dan.camp--;');
  assert.equal(run('previewMusterPriority("water").from'),'idle');
  run('state.tribeRoles.Dan.camp++;');
  assert.equal(run('previewMusterPriority("water").status'),'noGain','must not worsen food to cover water');
  run('state.campWater=4;state.day=13;state.manna=0;');
  assert.equal(run('musterStoreProjection().sabbathShort'),0);
  assert.equal(run('previewMusterPriority("wood").status'),'noGain','moving a manna crew would use up saved Sabbath food');
  run('state.day=14');
  assert.equal(run('previewMusterPriority("manna").status'),'locked');
  run('state.day=1;mannaEnabled=()=>false;');
  assert.notEqual(run('previewMusterPriority("manna").status'),'locked');
});

test('stone is only an optional construction limitation and never permits a resource relocation',()=>{
  const sites=[];
  const ctx=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=> 'Manna',
    foodSentence:(key,alternate,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll('{'+k+'}',v),key),
    t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),window:{},waterNearCamp:()=>true,woodNodes:[],rockNodes:[],
    state:{day:8,mode:'roles',manna:3,campWater:34,wood:6,stone:6,campSupply:{water:10,wood:10,stone:0,prayed:false}},
    findCampSite:(...args)=>{sites.push(args);return {x:10,y:10}},marchSite:()=>null,migrateCamp:()=>true,say(){},updateHud(){},saveGame(){}});
  const run=code=>runInContext(code,ctx);
  for(const file of ['01-boot-core.js','10-muster.js'])run(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'));
  run('state.tribeStats=seedTribeStats();state.tribeRoles=emptyTribeRoles();renderRoleMuster=()=>{};');
  const need=id=>run("musterNeeds().find(n=>n.id==='"+id+"')");
  assert.equal(need('stone').met,true);
  assert.equal(need('stone').relocate,false);
  run('state.stone=0;resolveCampWaterChoice("move");resolveCampWaterChoice("confirm-move");');
  assert.equal(need('stone').met,true); // no current paid stone upgrade
  assert.equal(need('stone').urgent,false);
  assert.equal(need('stone').relocate,false);
  assert.match(need('stone').note,/limits construction/);
  assert.deepEqual(sites,[]);
  run('state.campSupply.wood=0;resolveCampWaterChoice("move");resolveCampWaterChoice("confirm-move");');
  assert.equal(need('wood').met,true);
  assert.equal(need('wood').relocate,false);
  assert.deepEqual(sites,[]);
  run('state.wood=0;resolveCampWaterChoice("move");resolveCampWaterChoice("confirm-move");');
  assert.equal(need('wood').relocate,false); // already travelling today
  assert.equal(need('wood').urgent,false);
  assert.deepEqual(sites,[[true,true]]);
  run('state.day++;state.campSupply.water=0;resolveCampWaterChoice("move");resolveCampWaterChoice("confirm-move");');
  assert.equal(need('water').relocate,true);
  assert.equal(need('wood').relocate,false); // one primary relocation reason
  assert.deepEqual(sites,[[true,true],[true,false]]);
});
test('manna collection is renewable six days each week regardless of exhausted construction sources',()=>{
  const ctx=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,window:{},
    waterNearCamp:()=>true,state:{day:8,campSupply:{water:0,wood:0,stone:0}}});
  const run=code=>runInContext(code,ctx);
  run(readFileSync(new URL('../js/game/01-boot-core.js',import.meta.url),'utf8'));
  const yielded=[];
  for(let day=8;day<=21;day++){ctx.state.day=day;yielded.push(run('mannaCrewHarvest(3)'));}
  assert.deepEqual(yielded,[3,3,3,3,3,6,0,3,3,3,3,3,6,0]);
  assert.equal(run('mannaCrewHarvest(0)'),0);
});
test('the legacy automatic migration threshold ignores harvested stone and wood stocks',()=>{
  const source=readFileSync(new URL('../js/game/03-world.js',import.meta.url),'utf8');
  const area=source.slice(source.indexOf('function areaExhausted()'),source.indexOf('/* A camp site beside'));
  const check=source.slice(source.indexOf('function checkMigration()'),source.indexOf('let decorUsed'));
  const calls=[];
  const ctx=createContext({state:{trial:true,campWater:20,areaHarvest:9999,wood:0,stone:0},CAMP:{x:1,y:1},
    waterNearCamp:()=>false,campRelocationReason:()=>null,findCampSite:()=>({x:10,y:10}),
    marchSite:()=>null,migrateCamp:site=>{calls.push(site);return true},t:s=>s,say(){},playSfx(){}});
  runInContext(area+check,ctx);
  assert.equal(runInContext('areaExhausted()',ctx),false);
  assert.equal(runInContext('checkMigration()',ctx),false);
  ctx.state.campWater=0;
  assert.equal(runInContext('checkMigration()',ctx),true);
  assert.equal(calls.length,1);
  ctx.state.trial=false;
  assert.equal(runInContext('checkMigration()',ctx),false);
});

test('stone is required only for camp defenses; a fresh source never grants inventory',()=>{
  const notices=[];
  const ctx=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=> 'Manna',
    foodSentence:(key,alternate,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll('{'+k+'}',v),key),
    t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),window:{},waterNearCamp:()=>true,woodNodes:[],rockNodes:[],
    state:{day:8,mode:'roles',manna:3,campWater:0,wood:6,stone:2,campSupply:{water:0,wood:0,stone:0,prayed:false}},
    findCampSite:()=>({x:10,y:10}),marchSite:()=>null,migrateCamp:()=>{ctx.state.campSupply={water:30,wood:20,stone:24,prayed:false};return true},
    say:m=>notices.push(m),updateHud(){},saveGame(){}});
  const run=code=>runInContext(code,ctx);
  for(const file of ['01-boot-core.js','10-muster.js'])run(readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8'));
  run('state.tribeStats=seedTribeStats();state.tribeRoles=emptyTribeRoles();renderRoleMuster=()=>{};');
  for(const kind of ['tent','pen','granary'])assert.equal(run("costOf('"+kind+"').stone"),0);
  assert.equal(run("costOf('sentry').stone"),0);
  assert.equal(run("defenseProfile('sentry',3).cost.stone"),2);
  assert.equal(run("costOf('tower').stone"),0);
  assert.equal(run("defenseProfile('tower',3).cost.stone"),4);
  run('resolveCampWaterChoice("move");resolveCampWaterChoice("confirm-move");');
  assert.equal(ctx.state.stone,0);
  assert.equal(ctx.state.wood,0);
  assert.equal(run("availableCampResource('stone')"),24);
  assert.ok(notices.some(text=>text.includes('24 uncollected stone; 0 gathered stone')));
  const need=run("musterNeeds().find(n=>n.id==='stone')");
  assert.match(need.note,/24 uncollected stone/);
  assert.match(need.text,/0 gathered in camp/);
  assert.deepEqual(Array.from(run('defenseBuildAvailability()')),[]);
  run('state.watchDuty={Reuben:1}');
  assert.deepEqual(Array.from(run('defenseBuildAvailability()')),['sentry']);
  run('state.day++;state.tribeStats.Dan.familyMaterials={stone:4};sendReservedStoneToCamp("Dan");sendReservedStoneToCamp("Dan");');
  assert.equal(ctx.state.stone,4);
  assert.equal(run('state.tribeStats.Dan.familyMaterials.stone'),0);
  assert.deepEqual(Array.from(run('defenseBuildAvailability()')),['sentry']);
});

test('confirmed gathering crews credit every available resource once and explain actual zero yields',()=>{
 const run=priorityFixture();
 run(`state.day=10;state.hour=6;state.manna=0;state.campWater=10;state.wood=0;state.stone=0;state.wool=0;
  state.dayTracking={manna:0,water:0,wood:0,stone:0};state.crewHarvest=null;state.collectionHistory=[];
  state.campSupply={water:8,wood:7,stone:6};state.tribeRoles=emptyTribeRoles();
  state.tribeRoles.Reuben.manna=2; state.tribeRoles.Simeon.water=2;
  state.tribeRoles.Judah.wood=2;state.tribeRoles.Dan.stone=2;
  deliverDailyCrewHarvest();`);
 assert.deepEqual(JSON.parse(JSON.stringify(run('state.dayTracking'))),{manna:2,water:2,wood:2,stone:2});
 assert.deepEqual(Array.from(run('[state.manna,state.campWater,state.wood,state.stone]')),[2,12,2,2]);
 assert.equal(run('dailyCrewReadings().wood.count'),2);
 assert.equal(run('dailyCrewReadings().wood.status'),'Delivered');
 // A legacy UI tally can be missing even though the actual receipt exists.
 run('state.dayTracking.wood=0;state.collectionHistory=[]');
 assert.equal(run('dailyCrewReadings().wood.gathered'),2);
 assert.equal(run('state.wood'),2);
 run('state.collectionHistory=[[10,2,2,2,2,0]];state.dayTracking.wood=2');
 run('state.tribeRoles.Judah.wood=0;state.tribeRoles.Judah.water=2;deliverDailyCrewHarvest()');
 assert.equal(run('dailyCrewReadings().wood.count'),2);
 assert.equal(run('dailyCrewReadings().wood.next'),true);
 assert.equal(run('dailyCrewReadings().water.planned'),4);
 assert.equal(run('state.water'),undefined);
 assert.equal(run('state.campWater'),12);
 assert.equal(run('state.collectionHistory.length'),1);
 run('state.day=11;state.dayTracking={manna:0,water:0,wood:0,stone:0};state.campSupply.stone=0;deliverDailyCrewHarvest()');
 assert.equal(run('dailyCrewReadings().stone.count'),2);
 assert.equal(run('dailyCrewReadings().stone.gathered'),0);
 assert.equal(run('dailyCrewReadings().stone.status'),'No resource available');
 assert.equal(run('dailyCrewReadings().wood.status'),'No crews assigned');
 assert.equal(run('state.collectionHistory.length'),2);
});


test('automatic assignment drafts eligible full-capacity work with survival and Sabbath needs first',()=>{
 const run=priorityFixture();
 run('state.manna=0;state.campWater=0;state.day=13;state.campSupply={water:40,wood:20,stone:20};');
 const before=run('JSON.stringify(state.tribeRoles)');
 const plan=run('buildAutoMusterPlan()');
 assert.equal(run('JSON.stringify(state.tribeRoles)'),before,'preview never mutates plan');
 assert.equal(Object.values(plan.totals).reduce((a,b)=>a+b,0),plan.capacity);
 assert.equal(plan.roles.Levi.watch,0);
 assert.ok(plan.totals.watch>=2);
 assert.ok(plan.projection.food>=plan.context.foodTarget);
 assert.ok(plan.projection.reserve>=plan.context.reserve);
 assert.ok(plan.projection.water>=plan.context.waterTarget);
 assert.equal(run('state.manna'),0);assert.equal(run('state.campWater'),0);
 for(const [name,alloc] of Object.entries(plan.roles)) assert.ok(Object.values(alloc).reduce((a,b)=>a+b,0)<=run('tribeCrewCap('+JSON.stringify(name)+')'));
 run('changeAutoMuster("assign")');
 assert.notEqual(run('JSON.stringify(state.tribeRoles)'),before);
 assert.equal(run('state.crewHarvest'),undefined);
 run('changeAutoMuster("undo")');
 assert.equal(run('JSON.stringify(state.tribeRoles)'),before);
});

test('automatic assignments respect unavailable food and exhausted resources, and plan tomorrow without duplicate delivery',()=>{
 const run=priorityFixture();
 run('state.day=1;state.manna=48;state.campWater=0;state.campSupply={water:0,wood:0,stone:0};mannaEnabled=()=>false;');
 let plan=run('buildAutoMusterPlan()');
 assert.equal(plan.totals.manna,6);assert.equal(plan.totals.water,0);assert.equal(plan.totals.wood,0);assert.equal(plan.totals.stone,0);
 assert.ok(plan.projection.water<plan.context.waterTarget);
 run('mannaEnabled=()=>true;state.day=13;state.manna=3;state.campWater=12;state.crewHarvest={day:13,materials:{householdManna:0,householdWater:0}};state.campSupply={water:20,wood:10,stone:0};');
 plan=run('buildAutoMusterPlan()');
 assert.equal(plan.context.snapshot.day,14);assert.equal(plan.context.delivered,true);assert.equal(plan.totals.manna,0);
 assert.equal(run('state.crewHarvest.day'),13);assert.equal(run('state.manna'),3);assert.equal(run('state.campWater'),12);
 run('state.day=14;state.crewHarvest.day=14;state.manna=0;state.departureProvisions=0;');
 plan=run('buildAutoMusterPlan()');
 assert.equal(plan.context.snapshot.day,15);
 assert.ok(plan.totals.manna>0,'planning after Sabbath prepares tomorrow');
 assert.equal(run('state.campSupply.water'),20);
});


test('provision crews deliver limited ordinary food once per day and transition into manna only after the event',()=>{
 const run=priorityFixture();
 run('mannaEnabled=s=>((s||state).day>=8);sabbathMannaEnabled=()=>false;state.day=1;state.manna=12;state.tribeRoles=emptyTribeRoles();state.tribeRoles.Reuben.manna=3;state.tribeRoles.Dan.manna=3;foodLabel=()=>mannaEnabled()?"Manna":"Provisions";');
 assert.equal(run('laborYields().manna'),2);
 assert.equal(run('mannaCrewHarvest(5)'),0);
 assert.equal(run('mannaCrewLocked()'),false);
 run('deliverDailyCrewHarvest()');
 assert.equal(run('state.manna'),14);
 assert.equal(run('dailyCrewReadings().manna.gathered'),2);
 assert.equal(run('dailyCrewReadings().manna.status'),'Delivered');
 run('deliverDailyCrewHarvest()');assert.equal(run('state.manna'),14);
 run('state.day=4');assert.equal(run('laborYields().manna'),1);
 run('deliverDailyCrewHarvest()');assert.equal(run('state.manna'),15);
 run('state.day=8');assert.equal(run('laborYields().manna'),6);
 run('deliverDailyCrewHarvest()');assert.equal(run('state.manna'),21);
 assert.equal(run('state.collectionHistory.length'),3);
});

test('pre-manna automatic plans are modest, and shifting crews from other jobs yields more food within the same cap',()=>{
 const run=priorityFixture();
 run('state.day=1;state.manna=12;state.campWater=4;state.campSupply={water:40,wood:40,stone:40};mannaEnabled=()=>false;');
 const plan=run('buildAutoMusterPlan()');
 assert.equal(plan.totals.manna,6);
 assert.ok(plan.totals.watch>=2);
 assert.equal(plan.projection.food,14);
 run('state.tribeRoles=buildAutoMusterPlan().roles;');
 const before=run('laborTotals()');
 // Move three real crews into provisions; no new capacity is generated.
 run('for(let left=3;left>0;){for(const tr of TRIBES){const a=state.tribeRoles[tr.name];const donor=["wood","water","stone","watch","camp"].find(k=>a[k]>0);if(donor&&left){a[donor]--;a.manna++;left--;}}}');
 const after=run('laborTotals()');
 assert.equal(after.manna,before.manna+3);
 assert.equal(Object.values(after).reduce((a,b)=>a+b,0),Object.values(before).reduce((a,b)=>a+b,0));
 assert.equal(run('laborYields().manna'),3);
 assert.equal(before.wood+before.water+before.stone+before.watch+before.camp-(after.wood+after.water+after.stone+after.watch+after.camp),3);
});

test('voluntary travel discards communal and reserved materials, blocks one daily receipt and preserves stored food/water',()=>{
 const run=priorityFixture();
 run(`state.day=10;state.hour=6;state.travelDay=null;state.crewHarvest=null;state.duskDone=false;
 state.manna=8;state.campWater=10;state.wood=7;state.stone=5;state.tribeStats.Dan.familyMaterials={wood:2,stone:3,wool:4};
 state.dayTracking={manna:0,water:0,wood:0,stone:0};state.collectionHistory=[];
 state.campSupply={water:20,wood:20,stone:20};state.tribeRoles=emptyTribeRoles();
 state.tribeRoles.Judah.manna=2;state.tribeRoles.Reuben.water=2;state.tribeRoles.Dan.wood=2;state.tribeRoles.Gad.stone=2;`);
 assert.equal(run('voluntaryMoveTravelDay()'),10);
 assert.equal(run('applyVoluntaryMoveCosts().wood'),9);
 assert.equal(run('state.wood+state.stone'),0);
 assert.equal(run('state.tribeStats.Dan.familyMaterials.wood+state.tribeStats.Dan.familyMaterials.stone'),0);
 assert.equal(run('state.tribeStats.Dan.familyMaterials.wool'),4);
 assert.equal(run('state.manna'),8);assert.equal(run('state.campWater'),10);
 assert.equal(run('laborYields().manna+laborYields().water+laborYields().wood+laborYields().stone'),0);
 assert.equal(run('deliverDailyCrewHarvest().manna+deliverDailyCrewHarvest().water'),0);
 assert.equal(run('state.collectionHistory[0][1]+state.collectionHistory[0][2]+state.collectionHistory[0][3]+state.collectionHistory[0][4]'),0);
 assert.equal(run('state.campWater'),10);assert.equal(run('state.manna'),8);
 assert.equal(run('campTravelPending()'),true);
 run('state.day++;state.crewHarvest=null;');
 assert.equal(run('campTravelPending()'),false);
 assert.ok(run('deliverDailyCrewHarvest().water')>0);
 assert.ok(run('deliverDailyCrewHarvest().wood')>0);
 assert.equal(run('voluntaryMoveTravelDay()'),12,'after delivery, travel must occupy the following day');
});

test('progressive planning covers survival first and leaves discretionary jobs to the player',()=>{
 const run=priorityFixture();
 run('state.day=10;state.manna=0;state.campWater=0;state.campSupply={water:100,wood:100,stone:100};');
 const basic=run('buildAutoMusterPlan("essentials")');
 const reserves=run('buildAutoMusterPlan("stores")');
 const repair=run('buildAutoMusterPlan("repair")');
 const watch=run('buildAutoMusterPlan("watch")');
 const count=p=>Object.values(p.totals).reduce((n,v)=>n+v,0);
 for(const plan of [basic,reserves,repair,watch]){
   assert.ok(plan.projection.food>=plan.context.foodTarget);
   assert.ok(plan.projection.water>=plan.context.waterTarget);
   assert.ok(count(plan)<=plan.capacity);
   assert.equal(plan.roles.Levi.watch,0);
 }
 assert.ok(count(basic)<basic.capacity);
 assert.equal(basic.totals.watch,0);
 assert.equal(basic.totals.camp,0);
 assert.ok(reserves.totals.wood+reserves.totals.stone>basic.totals.wood+basic.totals.stone);
 assert.ok(repair.totals.camp>reserves.totals.camp);
 assert.ok(watch.totals.watch>repair.totals.watch);
 assert.equal(run('state.manna'),0,'drafts never deliver supplies');
});

test('risk review starts after the first month and reflects actual shortages and unassigned crews',()=>{
 const run=priorityFixture();
 run('state.guidedCampaign=true;state.day=1;state.tribeRoles=emptyTribeRoles();state.manna=0;state.campWater=0;state.campSupply={water:100,wood:100,stone:100};');
 assert.equal(run('campaignPlanningRisk()'),null);
 run('state.day=8;state.roleDay=7');
 const risk=run('campaignPlanningRisk()');
 assert.ok(risk.food>0&&risk.water>0&&risk.free>0);
 run('state.tribeRoles=buildAutoMusterPlan("balanced").roles;');
 assert.equal(run('campaignPlanningRisk()'),null);
 run('state.guidedCampaign=false;state.tribeRoles=emptyTribeRoles()');
 assert.equal(run('campaignPlanningRisk()'),null,'existing saves keep their prior confirmation behavior');
});

test('exhausted stone releases exactly surplus crews without changing receipts or other jobs',()=>{
 const run=priorityFixture();
 run(`state.day=10;state.campSupply={water:20,wood:20,stone:0};state.tribeRoles=emptyTribeRoles();
 let left=13;for(const tr of TRIBES){const n=Math.min(left,tribeCrewCap(tr.name));state.tribeRoles[tr.name].stone=n;left-=n;}
 state.tribeRoles.Judah.watch=1;state.wood=4;state.stone=2;state.watchDuty={Judah:1};deliverDailyCrewHarvest();`);
 assert.equal(run('laborTotals().stone'),13);
 assert.equal(run('laborYields().stone'),0);
 assert.equal(run('dailyCrewReadings().stone.count'),13);
 assert.equal(run("musterFiniteRoleInfo('stone').excess"),13);
 assert.equal(run("canAdjustMusterRole('Dan','stone',1)"),false);
 const before=run('JSON.stringify({receipt:state.crewHarvest,history:state.collectionHistory,wood:state.wood,stone:state.stone,watch:state.watchDuty})');
 assert.equal(run("releaseExcessMusterCrews('stone')"),13);
 assert.equal(run('laborTotals().stone'),0);
 assert.equal(run('laborTotals().watch'),1);
 assert.equal(run('JSON.stringify({receipt:state.crewHarvest,history:state.collectionHistory,wood:state.wood,stone:state.stone,watch:state.watchDuty})'),before);
 assert.equal(run("releaseExcessMusterCrews('stone')"),0);
 run('state.day++;state.campSupply.stone=3;state.tribeRoles.Reuben.stone=2;state.tribeRoles.Simeon.stone=3;');
 assert.equal(run("releaseExcessMusterCrews('stone')"),2);
 assert.equal(run('laborTotals().stone'),3);
 assert.equal(run('laborYields().stone'),3);
 assert.equal(run("canAdjustMusterRole('Dan','stone',1)"),false);
 run('deliverDailyCrewHarvest()');
 assert.equal(run('state.stone'),5);
 assert.equal(run('state.campSupply.stone'),0);
 assert.equal(run('dailyCrewReadings().stone.gathered'),3);
});

test('confirmed Camp care shortages escalate on the third workday and recover when properly staffed',()=>{
 const run=priorityFixture();
 const trials=readFileSync(new URL('../js/game/08-trials.js',import.meta.url),'utf8');
 run(trials.slice(trials.indexOf('function resolveCampCare'),trials.indexOf('function endDay')));
 run(`state.day=10;state.health=100;state.faith=90;state.sick=0;state.campCare=null;state.monthTracking={};state.tribeRoles=emptyTribeRoles();
   globalThis.sickenCitizens=n=>{state.sick+=n};globalThis.loseWellbeing=(cause,n)=>{state.health-=n};`);
 const needed=run('campCareRequirement()');
 assert.ok(needed>=1);
 assert.equal(run("musterNeeds().find(n=>n.id==='camp').crews"),needed);
 run('state.crewHarvest={day:10,counts:{camp:0}};');
 assert.ok(run('resolveCampCare()')>0);
 assert.equal(run('state.campCare.streak'),1);
 assert.equal(run('state.campCare.judgement'),false);
 assert.equal(run('state.tribeStats.Judah.health'),100);
 const once=run('state.faith');
 assert.equal(run('resolveCampCare()'),0);assert.equal(run('state.faith'),once);
 run('state.day=11;state.crewHarvest={day:11,counts:{camp:0}};resolveCampCare()');
 assert.equal(run('state.campCare.streak'),2);
 run('state.day=12;state.crewHarvest={day:12,counts:{camp:0}};resolveCampCare()');
 assert.equal(run('state.campCare.streak'),3);
 assert.equal(run('state.campCare.judgement'),true);
 assert.equal(run('state.tribeStats.Judah.health'),92);
 assert.equal(run('state.health'),98);
 assert.equal(run('state.monthTracking.campCareJudgements'),1);
 assert.equal(run('state.sick'),3);
 assert.equal(run('normalizeCampCare(JSON.parse(JSON.stringify(state.campCare)),state.day).streak'),3);
 assert.equal(run('normalizeCampCare(null,state.day).streak'),0);
 // Adequate draft alone cannot alter a confirmed day. Recovery starts with
 // an actual sufficient receipt, and no additional plague is charged.
 run('state.day=13;state.crewHarvest={day:13,counts:{camp:campCareRequirement()}};resolveCampCare()');
 assert.equal(run('state.campCare.streak'),0);
 assert.equal(run('state.monthTracking.campCareJudgements'),1);
 run('state.day=14;state.crewHarvest={day:14,counts:{camp:0}};resolveCampCare()');
 assert.equal(run('state.campCare.streak'),0);
 run('state.day=15;state.travelDay=15;state.crewHarvest={day:15,counts:{camp:0}};resolveCampCare()');
 assert.equal(run('state.campCare.streak'),0);
});

test('a small remaining wood stock never forces relocation but permits an explicit move for a construction shortfall',()=>{
 const run=priorityFixture();
 run('state.day=4;state.wood=1;state.stone=0;state.campSupply={water:22,wood:0,stone:0};state.tribeRoles=emptyTribeRoles()');
 assert.equal(run('campRelocationReason()'),null);
 assert.equal(run("musterNeeds().find(n=>n.id==='wood').optionalRelocate"),true);
 assert.equal(run("musterRequestedMoveReason(localCampSupply(),'wood')"),'wood');
 assert.equal(run("musterRequestedMoveReason(localCampSupply(),'stone')"),null);
 run("globalThis.findCampSite=()=>({x:10,y:10});resolveCampWaterChoice('move','wood')");
 assert.equal(run('musterMovePrompt'),'wood');
 assert.equal(run('state.wood'),1);
 run("resolveCampWaterChoice('cancel-move')");
 assert.equal(run('musterMovePrompt'),null);
 run('globalThis.saveGame=()=>{};state.tribeStats.Reuben.familyMaterials={wood:5,stone:2};');
 assert.equal(run("musterMaterialChoice('wood').name"),'Reuben');
 run("sendReservedMaterialToCamp('Reuben','wood')");
 assert.equal(run('state.wood'),6);
 assert.equal(run('state.tribeStats.Reuben.familyMaterials.wood'),0);
 assert.equal(run('state.tribeStats.Reuben.familyMaterials.stone'),2);
 assert.equal(run("musterNeeds().find(n=>n.id==='wood').met"),true);
 assert.equal(run("musterNeeds().find(n=>n.id==='wood').optionalRelocate"),false);
});

test('finite ordinary forage runs out, and an emergency relocation permits one fresh collection without inventing stock',()=>{
 const run=priorityFixture();
 run(`mannaEnabled=()=>false;state.day=4;state.manna=0;state.campWater=0;state.wood=5;state.stone=4;state.campSupply={food:2,water:0,wood:10,stone:10};state.tribeRoles=emptyTribeRoles();for(const tr of TRIBES)state.tribeRoles[tr.name].manna=tribeCrewCap(tr.name);`);
 assert.equal(run('laborYields().manna'),2);
 run('deliverDailyCrewHarvest()');assert.equal(run('state.campSupply.food'),0);
 run('state.day++;state.manna=0;state.campWater=0;state.duskDone=false;state.crewHarvest=null;state.tribeRoles=emptyTribeRoles();');
 assert.equal(run('campMoveStatus().critical'),true);
 assert.equal(run('campaignPlanningRisk().critical'),true);
 run(`globalThis.findCampSite=()=>({x:20,y:20});globalThis.migrateCamp=()=>{state.campSupply={food:18,water:24,wood:20,stone:10};return true};globalThis.saveGame=()=>{};resolveCampWaterChoice('move','voluntary')`);
 assert.equal(run('state.wood'),5);
 run("resolveCampWaterChoice('confirm-move')");
 assert.equal(run('state.lastCampMoveDay'),5);assert.equal(run('state.travelDay'),null);assert.equal(run('state.wood'),0);
 assert.equal(run('state.campWater'),0);assert.equal(run('state.manna'),0);
 assert.equal(run('campMoveStatus().available'),false);
 run('state.tribeRoles=buildAutoMusterPlan("balanced").roles;deliverDailyCrewHarvest()');
 const first=run('state.campWater+state.manna');
 assert.ok(first>0);
 run('deliverDailyCrewHarvest()');assert.equal(run('state.campWater+state.manna'),first);
});

test('ordinary Assign defaults to a complete balanced crew plan after the first month',()=>{
 const run=priorityFixture();
 run('state.day=8;state.manna=0;state.campWater=21;state.campSupply={water:0,wood:0,stone:10,food:18};state.tribeRoles=emptyTribeRoles();musterView="overview";musterPlanFocus="balanced";changeAutoMuster("assign")');
 const total=run('laborTotals()');
 assert.equal(Object.values(total).reduce((n,v)=>n+v,0),run('TRIBES.reduce((n,tr)=>n+tribeCrewCap(tr.name),0)'));
 assert.ok(total.camp>0&&total.watch>=2&&total.manna>=3);assert.equal(total.water,0);
 assert.equal(run('state.manna'),0);assert.equal(run('state.crewHarvest'),undefined);
 run('changeAutoMuster("undo")');assert.equal(run('Object.values(laborTotals()).reduce((n,v)=>n+v,0)'),0);
});

test('ranked collection reorders without assigning, then respects priorities and preserves Camp and Watch',()=>{
  const run=priorityFixture();
  run("state.tribeRoles=emptyTribeRoles();state.tribeRoles.Reuben.camp=2;state.tribeRoles.Judah.watch=3;state.campWater=20;state.campSupply={water:30,wood:30,stone:30};state.collectionPriority=['manna','water','wood','stone']");
  const roles=run('JSON.stringify(state.tribeRoles)');
  run("changeCollectionPriority('wood','up');changeCollectionPriority('wood','up')");
  assert.equal(run('collectionPriorityOrder().join(",")'),'wood,manna,water,stone');
  assert.equal(run('JSON.stringify(state.tribeRoles)'),roles);
  run('assignCollectionPriority()');
  assert.equal(run('state.tribeRoles.Reuben.camp'),2);
  assert.equal(run('state.tribeRoles.Judah.watch'),3);
  assert.ok(run('laborTotals(state.tribeRoles).wood>laborTotals(state.tribeRoles).stone'));
  assert.equal(run('state.wood'),0);
  run("changeCollectionPriority('stone','wood');assignCollectionPriority()");
  assert.ok(run('laborTotals(state.tribeRoles).stone>laborTotals(state.tribeRoles).wood'));
  assert.equal(run('state.stone'),0);
  assert.equal(run("collectionPriorityOrder(['wood','wood','bogus']).join(',')"),'wood,manna,water,stone');
  run("state.campSupply.stone=0;assignCollectionPriority()");
  assert.equal(run('laborTotals(state.tribeRoles).stone'),0);
  assert.ok(run('laborTotals(state.tribeRoles).wood>0'));
});

test('a failed relocation is not repeated today, preserves supplies, and does not block a different valid move',()=>{
 const run=priorityFixture();
 run("state.day=10;state.wood=0;state.campSupply={water:20,wood:0,stone:10};state.tribeRoles=emptyTribeRoles();globalThis.searches=0;globalThis.saveGame=()=>{};globalThis.findCampSite=()=>{searches++;return null};globalThis.migrateCamp=()=>{throw Error('unexpected migration')};");
 const before=run('JSON.stringify([state.manna,state.campWater,state.wood,state.stone,state.travelDay])');
 run("resolveCampWaterChoice('move','wood')");
 assert.equal(run('searches'),2);
 assert.equal(run('musterMovePrompt'),null);
 assert.equal(run('musterMoveFailed'),true);
 assert.match(run("musterMoveButtonHTML('wood')"),/disabled/);
 assert.doesNotMatch(run("musterMoveButtonHTML('voluntary')"),/disabled/);
 assert.match(run('musterMoveFeedbackHTML()'),/Your camp has not moved. No supplies were lost./);
 run("resolveCampWaterChoice('move','wood')");
 assert.equal(run('searches'),2);
 run("resolveCampWaterChoice('move','voluntary')");
 assert.equal(run('searches'),4);
 assert.match(run("musterMoveButtonHTML('voluntary')"),/disabled/);
 assert.equal(run('campMoveStatus().available'),false);
 assert.equal(run('JSON.stringify([state.manna,state.campWater,state.wood,state.stone,state.travelDay])'),before);
 run("state.day++;globalThis.findCampSite=()=>({x:10,y:10});resolveCampWaterChoice('move','voluntary')");
 assert.equal(run('musterMovePrompt'),'voluntary');
 assert.equal(run('campMoveStatus().available'),true);
});
test('forecast shortages include specific routes to their Camp needs cards',()=>{
 const run=priorityFixture();
 run('globalThis.foodSentence=(a,b,v)=>t(a,v);state.wood=0;state.campSupply.wood=0;state.campWater=0;state.campSupply.water=0;state.manna=0;state.tribeRoles=emptyTribeRoles()');
 const html=run('musterForecastHTML(musterNeeds())');
 assert.match(html,/data-forecast-need="wood"/);
 assert.match(html,/data-forecast-need="water"/);
 assert.match(html,/data-forecast-need="manna"/);
 assert.match(html,/data-forecast-need="camp"/);
});
