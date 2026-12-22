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

const ctx=vm.createContext({state:null,siegeCtx:null,CAMP:{x:48,y:48},N:96,DAYS_PER_MONTH:7,say(){},t:s=>s,structures:[],tribeGrowthStrained:r=>r.unrest>=55});
vm.runInContext(functions('06-encounters',['apportionRaidUnits','takeRaidPlunder','creditRecoveredRaidLoot','recoverRaiderCampLoot','applyCasualties','tieRaiderCamp'])+'\n'+functions('01-boot-core',['weeklyRaidLossShare','tribeGrowthRates']),ctx);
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
