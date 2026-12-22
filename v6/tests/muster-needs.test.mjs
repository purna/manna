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
  assert.equal(run("buildingCapacity('granary',12,5)"), 1);
  assert.equal(run("buildingCapacity('tent',10,0,0)"), 0);
  assert.equal(run("buildingCapacity('tent',10,0,2)"), 1);
  run("state.wood = 5; state.stone = 6; state.wool = 0;");
  assert.equal(run("payFor('tent')"), false);
  assert.equal(run("state.wood"), 5);
  run("state.wool = 2;");
  assert.equal(run("payFor('tent')"), true);
  assert.equal(run("state.wood + state.wool"), 0);
  assert.equal(run("canAfford('sentry') || canAfford('tower')"), false);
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
  const context = createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text),window:{},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state:{day:1,manna:0,campWater:34,wood:6,stone:6,harvestMod:1}});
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
  const ctx=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text),window:{},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),state:{day:1,mode:'roles',manna:0,campWater:0,wood:0,stone:0,wool:0,dayTracking:{},monthTracking:{},campSupply:{water:1,wood:1,stone:0,prayed:false}},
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
  runInContext(body+";tribeRebellion({name:'Dan'},row)",context);
  assert.match(messages[0],/Dan rebels!/);
  assert.equal(context.state.monthTracking.tribeRebellions,1);
});

function priorityFixture(){
  const ctx=createContext({mannaEnabled:()=>true,sabbathMannaEnabled:()=>true,foodLabel:()=>'Manna',
    window:{},t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),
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
  assert.match(run("musterForecastHTML([])"), /Wood <b>1 → 0<\/b>/);
  assert.match(run("musterForecastHTML([])"), /Stone <b>0 → 1<\/b>/);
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
  run('state.campWater=4;state.day=13;state.manna=2;');
  assert.equal(run('musterStoreProjection().sabbathShort'),0);
  assert.equal(run('previewMusterPriority("wood").status'),'noGain','moving a manna crew would use up saved Sabbath food');
  run('state.day=14');
  assert.equal(run('previewMusterPriority("manna").status'),'locked');
  run('state.day=1;mannaEnabled=()=>false;');
  assert.equal(run('previewMusterPriority("manna").status'),'locked');
});
