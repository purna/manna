import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=n=>readFileSync(new URL('../js/game/'+n+'.js',import.meta.url),'utf8');
function fixture(){
  const state={day:1,manna:0,departureProvisions:0,story:{completed:{}},trial:null,harvestMod:1};
  const ctx=createContext({window:{},state,t:x=>x,journeyEventReady:(id,s)=>s.day>=(id==='manna'?8:9)&&!!s.story.completed[id]?.acknowledged});
  const run=src=>runInContext(src,ctx);
  const source=read('04-state');run(source.slice(source.indexOf('const DEPARTURE_PROVISIONS'),source.indexOf('let camX')));
  run(read('01-boot-core'));
  run('state.manna=DEPARTURE_PROVISIONS; state.departureProvisions=DEPARTURE_PROVISIONS');
  return {state,run};
}
test('first seven days ration finite provisions without manna or Sabbath yields or spoilage',()=>{
  const {state,run}=fixture();assert.equal(state.manna,12);
  for(let day=1;day<=7;day++){state.day=day;assert.equal(run('mannaEnabled()'),false);assert.equal(run('musterDayInfo().sixth || musterDayInfo().sabbath'),false);assert.equal(run('mannaCrewHarvest(10)'),0);assert.equal(run('foodCrewHarvest(10)'),day<=3?3:2);state.manna+=run('foodCrewHarvest(state.day<=3?6:5)');state.manna-=run('dailyQuota()');assert.equal(run('spoilBasketFood()'),0);assert.equal(state.departureProvisions,state.manna);}
  assert.equal(state.manna,1);assert.equal(run('foodLabel()'),'Provisions');
});
test('manna and Sabbath gates require actual acknowledgement; leftover provisions survive',()=>{
  const {state,run}=fixture();state.day=8;state.manna=12;state.story.completed.manna={acknowledged:false};assert.equal(run('mannaCrewHarvest(3)'),0);state.story.completed.manna.acknowledged=true;assert.equal(run('mannaCrewHarvest(3)'),3);state.manna+=7;state.manna-=3;assert.equal(state.departureProvisions,9);assert.equal(run('spoilBasketFood()'),7);assert.equal(state.manna,9);assert.equal(state.departureProvisions,9);assert.equal(run('foodLabel()'),'Manna');
  state.day=13;assert.equal(run('mannaCrewHarvest(3)'),3);state.story.completed['sabbath-manna']={acknowledged:true};assert.equal(run('mannaCrewHarvest(3)'),6); state.day=14;assert.equal(run('mannaCrewHarvest(3)'),0);
});
test('snapshot, save field, standalone trial and reload maintain protected stock rather than granting it again',()=>{
  const {state,run}=fixture();state.manna-=6;const snap=JSON.parse(JSON.stringify(state));state.trial={};state.manna=4;state.departureProvisions=0;assert.equal(run('mannaEnabled()'),true);Object.assign(state,snap);assert.equal(state.manna,6);assert.equal(state.departureProvisions,6);assert.equal(run('mannaEnabled()'),false);
  const save=read('12-save');assert.match(save,/departureProvisions:state\.departureProvisions/);const block=save.slice(save.indexOf('const legacyProvisionFloor'),save.indexOf('state.waterskin = data.waterskin'));run('const data='+JSON.stringify({manna:0,departureProvisions:0})+';'+block);assert.equal(state.manna,0);assert.equal(state.departureProvisions,0);
});

test('more provision crews increase food at a rising labour cost until the scarce daily ceiling',()=>{
 const {state,run}=fixture();
 assert.deepEqual([0,3,6,9,12,15,18].map(n=>run('foodCrewHarvest('+n+')')),[0,1,2,3,4,5,5]);
 state.day=4;
 assert.deepEqual([0,5,10,15,20,25].map(n=>run('foodCrewHarvest('+n+')')),[0,1,2,3,4,4]);
 assert.equal(run('mannaCrewHarvest(25)'),0);
 state.day=8;state.story.completed.manna={acknowledged:true};
 assert.equal(run('foodCrewHarvest(5)'),5,'manna requires one crew per ration rather than five');
});

test('sixth-day manna gathers double but feeds just one meal, with the balance available on Sabbath',()=>{
 const {state,run}=fixture();
 state.day=13;state.story.completed.manna={acknowledged:true};state.story.completed['sabbath-manna']={acknowledged:true};
 state.manna=0;state.departureProvisions=0;
 const quota=run('dailyQuota()');
 assert.equal(run('dailyGatherFoodTarget()'),quota*2);
 assert.equal(run('dailyMealQuota()'),quota);
 state.manna=run('mannaCrewHarvest(dailyQuota())');
 assert.equal(run('consumeCampFood(dailyMealQuota())'),quota);
 assert.equal(state.manna,quota);
 state.day=14;assert.equal(run('mannaCrewHarvest(20)'),0);
 assert.equal(run('consumeCampFood(dailyMealQuota())'),run('dailyMealQuota()'));
 assert.ok(state.manna>=0);
 assert.equal(run('spoilBasketFood()'),state.departureProvisions===0?quota-run('dailyMealQuota()'):0);
 assert.equal(state.manna,0);
});

test('use daily manna before durable provisions; ordinary food accumulates and non-Sabbath manna spoils',()=>{
 const {state,run}=fixture();
 state.manna=15;assert.equal(state.departureProvisions,15);
 assert.equal(run('spoilBasketFood()'),0);assert.equal(state.manna,15);
 state.day=8;state.story.completed.manna={acknowledged:true};
 state.manna+=5;
 assert.equal(run('consumeCampFood(3)'),3);assert.equal(state.departureProvisions,15);
 assert.equal(run('spoilBasketFood()'),2);assert.equal(state.manna,15);
});
