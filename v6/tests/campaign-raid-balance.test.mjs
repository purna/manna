import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import { parse } from 'acorn';

function functions(file,names){
  const src=readFileSync(new URL('../js/game/'+file+'.js',import.meta.url),'utf8');
  return names.map(name=>{
    const f=parse(src,{ecmaVersion:2022}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);
    assert.ok(f,name);
    return src.slice(f.start,f.end);
  }).join('\n');
}

const ctx=vm.createContext({state:null,siegeCtx:null,CAMP:{x:48,y:48},N:96,DAYS_PER_MONTH:7,TOTAL_DAYS:3360,say(){},t:s=>s,structures:[],tribeGrowthStrained:r=>r.unrest>=55});
vm.runInContext(functions('06-encounters',['apportionRaidUnits','raidPlunderPlan','takeRaidPlunder','creditRecoveredRaidLoot','recoveryLootPlan','recoverRaiderCampLoot','battleSoulsLost','tacticalBattleFallen','victorySpoils','applyBattleVictory','siegeCampaignReport','applyCasualties','tieRaiderCamp'])+'\n'+functions('10-muster',['normalizeBattleCollectionHistory','recordBattleCollection','battleCollectionTotals'])+'\n'+functions('01-boot-core',['weeklyRaidLossShare','tribeGrowthRates']),ctx);
const go=s=>vm.runInContext(s,ctx);
function setup(){
  ctx.state={day:15,manna:49,silver:32,score:0,monthTracking:{stolen:7,silverLost:3,flocksLost:5},tribeStats:{
    A:{population:100,livestock:5},B:{population:54,livestock:3},C:{population:85,livestock:8}
  }};
  return ctx.state;
}
const plain=value=>JSON.parse(JSON.stringify(value));
const sum=(state,key)=>Object.values(state.tribeStats).reduce((a,r)=>a+r[key],0);
test('actual raid subtraction matches the recorded loss in every resource',()=>{
  const state=setup(), result=plain(go('takeRaidPlunder(89)'));
  assert.deepEqual(result,{manna:5,silver:4,flocks:2});
  assert.equal(state.manna,44);assert.equal(state.silver,28);assert.equal(sum(state,'livestock'),14);
  assert.deepEqual(plain(go('takeRaidPlunder(null)')),{manna:0,silver:0,flocks:0});
  assert.equal(state.monthTracking.raidFlockBase,16);
});
test('partial recovery conserves loot across repeated attempts and tracks current losses only',()=>{
  const state=setup();
  go('state.raiderCamp={manna:5,silver:3,flocks:1,lootMonth:1,monthLoot:{manna:5,silver:3,flocks:1}};tieRaiderCamp(0,7,5,3)');
  const camp=state.raiderCamp;
  assert.deepEqual(plain(go('recoverRaiderCampLoot(state.raiderCamp,{win:false,recoveredPct:30})')),{manna:4,silver:2,flocks:2,share:.3});
  assert.equal(camp.manna,8); assert.equal(state.monthTracking.stolen,5);
  assert.equal(state.monthTracking.flocksLost,3);
  go('recoverRaiderCampLoot(state.raiderCamp,{win:true})');
  assert.equal(state.manna,61);assert.equal(state.silver,38);assert.equal(sum(state,'livestock'),22);
  assert.equal(state.monthTracking.stolen,0);assert.equal(state.monthTracking.flocksLost,0);
  const score=state.score;
  go('recoverRaiderCampLoot(state.raiderCamp,{win:true})');
  assert.equal(state.manna,61);assert.equal(state.score,score);
  const receipts=plain(go('battleCollectionTotals()'));assert.equal(receipts.recoveredManna,12);assert.equal(receipts.recoveredSilver,6);assert.equal(receipts.recoveredFlocks,6);assert.equal(receipts.flocks,0);
});
test('legacy camps still return loot without subtracting unrelated current losses',()=>{
  const state=setup();
  go('recoverRaiderCampLoot({manna:9,silver:6,flocks:3},{win:true})');
  assert.equal(state.manna,58);assert.equal(sum(state,'livestock'),19);
  assert.equal(state.monthTracking.stolen,7);assert.equal(state.monthTracking.flocksLost,5);
});
test('small and large exact casualty totals follow committed tribes',()=>{
  const state=setup();
  go('applyCasualties(1,{A:0,B:3,C:2})');
  assert.equal(state.tribeStats.B.population,53);
  assert.equal(sum(state,'population'),238);assert.equal(state.armyCasualties,1);
  go('applyCasualties(215,{A:5,B:1,C:0})');
  assert.equal(sum(state,'population'),23);assert.equal(state.armyCasualties,216);
});
test('opening stocks, actual raided stocks and recovery bound the weekly penalty',()=>{
  assert.equal(go('weeklyRaidLossShare({manna:0,mannaGathered:20,stolen:5,flocksLost:0})'),.25);
  assert.equal(go('weeklyRaidLossShare({livestock:500,raidFlockBase:1000,flocksLost:250})'),.25);
  assert.equal(go('weeklyRaidLossShare({stolen:999})'),.1);
  assert.equal(go('weeklyRaidLossShare({manna:0,stolen:0,flocksLost:0})'),0);
});
test('pens support larger herds; growth slows at capacity and neglect cannot grow flocks',()=>{
  go('globalThis.tribe={name:"A"};globalThis.row={population:10000,livestock:150,goodwill:10}');
  assert.equal(go('tribeGrowthRates(tribe,row,true,false).livestock'),0);
  assert.ok(go('row.familyProjects={pen:2};tribeGrowthRates(tribe,row,true,false).livestock')>0);
  assert.equal(go('tribeGrowthRates(tribe,row,false,true).livestock'),-.03);
  assert.equal(go('row.unrest=55;tribeGrowthRates(tribe,row,true,false).population'),0);
});

test('named victory report is read-only and every reported flock and silver unit is granted on return',()=>{
 const state=setup();
 Object.assign(ctx,{TRIBES:[{name:'A'},{name:'B'},{name:'C'}],foeCamps:[],namedFoeAvailable:()=>true,updateStageMenu(){},burst(){},playSfx(){},haptic(){},saveGame(){},foeDisplayName:f=>f.name,clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});
 state.faith=50;
 const before=plain(state), report=plain(go('siegeCampaignReport({kind:"named",foe:{spoils:{livestock:1,silver:2}},men:100},{win:true,playerSquadsLost:1,menPerSquad:3})'));
 assert.deepEqual(plain(state),before);
 assert.deepEqual(report.gained,{manna:0,silver:2,flocks:1});
 assert.deepEqual(report.silverSplit,{camp:1,tribes:1});
 assert.equal(report.soulsLost,3);
 go('applyBattleVictory({id:"test",name:"test",spoils:{livestock:1,silver:2,faith:1,score:5}},3)');
 assert.equal(sum(state,'population'),sum(before,'population')-report.soulsLost);
 assert.equal(sum(state,'livestock')-sum(before,'livestock'),report.gained.flocks);
 assert.equal(state.silver-before.silver,report.silverSplit.camp);
 assert.equal(sum(state,'silver'),report.silverSplit.tribes);
  const receipts=plain(go('battleCollectionTotals()'));
  assert.equal(receipts.silver,report.silverSplit.tribes);assert.equal(receipts.campSilver,report.silverSplit.camp);assert.equal(receipts.flocks,report.gained.flocks);
  for(const [name,row] of Object.entries(state.tribeStats)){assert.equal(receipts.tribes[name]?.silver||0,row.silver);assert.equal(receipts.tribes[name]?.flocks||0,row.livestock-before.tribeStats[name].livestock);}
});
test('defeat counts the actual campaign levy and partial recovery reports real goods without duplicating them',()=>{
 const state=setup(),before=plain(state);
 const fail=plain(go('siegeCampaignReport({kind:"named",foe:{spoils:{livestock:4,silver:8}},men:100},{win:false,playerSquadsLost:1,menPerSquad:2})'));
 assert.deepEqual(fail.gained,{manna:0,silver:0,flocks:0});
 assert.equal(fail.soulsLost,8);
 state.raiderCamp={manna:10,silver:5,flocks:3};
 const snapshot=plain(state), recovered=plain(go('siegeCampaignReport({kind:"recovery",camp:state.raiderCamp},{win:false,recoveredPct:40,playerSquadsLost:1,menPerSquad:2})'));
 assert.deepEqual(plain(state),snapshot);
 assert.deepEqual(recovered.recovered,{manna:4,silver:2,flocks:1});
 go('recoverRaiderCampLoot(state.raiderCamp,{win:false,recoveredPct:40})');
 assert.equal(state.silver-before.silver,recovered.recovered.silver);
 assert.equal(state.manna-before.manna,recovered.recovered.manna);
 assert.equal(sum(state,'livestock')-sum(before,'livestock'),recovered.recovered.flocks);
});
test('defense reports theft and previously carried loot separately without mutating camp',()=>{
 const state=setup(),before=plain(state);
 ctx.raiders=[{loot:3,lootSilver:2}];
 const defense=plain(go('siegeCampaignReport({kind:"monthly"},{win:false,savedPct:89,playerSquadsLost:1,menPerSquad:2})'));
 assert.deepEqual(defense.lost,{manna:5,silver:4,flocks:2});
 const night=plain(go('siegeCampaignReport({kind:"perimeter"},{win:true,savedPct:89,playerSquadsLost:0,menPerSquad:2})'));
 assert.deepEqual(night.lost,defense.lost);assert.deepEqual(night.recovered,{manna:3,silver:2,flocks:0});
 assert.deepEqual(plain(state),before);
});

test('tactical squad size cannot cause more campaign deaths than committed men',()=>{
 setup();
 assert.equal(go('tacticalBattleFallen({playerSquadsLost:2,menPerSquad:500},{total:120})'),120);
 assert.equal(go('siegeCampaignReport({kind:"named",foe:{spoils:{livestock:1,silver:2}},men:120},{win:true,playerSquadsLost:2,menPerSquad:500},{total:120}).soulsLost'),120);
});

test('small raid can lose its entire exposed stock without erasing unexposed stores',()=>{
 setup();
 const loss=plain(go('raidPlunderPlan(0,{grain:1,flocks:1},.3)'));
 assert.deepEqual(loss,{manna:15,silver:10,flocks:5});
 const actual=plain(go('takeRaidPlunder(0,{grain:1,flocks:1},.3)'));
 assert.deepEqual(actual,loss);
 assert.equal(ctx.state.manna,34);
 assert.equal(sum(ctx.state,'livestock'),11);
});

test('only escaped loot is recoverable; grain burned in its store is not in the raider camp',()=>{
 vm.runInContext(functions('06-encounters',['recoverableRaidPlunder']),ctx);
 const plan=plain(go('recoverableRaidPlunder({manna:10,silver:2,flocks:20},{storeLoss:{grain:.5,flocks:1},escapedStoreShare:{grain:.2,flocks:.25}})'));
 assert.deepEqual(plan,{manna:4,flocks:5,silver:2});
});
