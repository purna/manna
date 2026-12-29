import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../js/game/31-journey-review.js',import.meta.url),'utf8');
const ctx=vm.createContext({});vm.runInContext(src,ctx);
const api=vm.runInContext('MannaJourneyReview',ctx),clone=v=>JSON.parse(JSON.stringify(v));
test('480 monthly campaign records aggregate once, survive a save, and include the final partial month',()=>{
 let ledger=api.create(1);
 for(let m=1;m<480;m++){
   const day=m*7,record={daysFed:6,daysShort:1,defenseWins:1,gateGood:2};
   ledger=api.record(ledger,day,record);
   ledger=api.record(ledger,day,record); // reload or repeated callback
 }
 ledger=api.hydrate(clone(ledger),3360);
 ledger=api.record(ledger,3360,{daysFed:4,daysShort:1,defenseLosses:2});
 const totals=api.totals(ledger);
 assert.equal(ledger.months.length,480);
 assert.equal(totals.daysFed,479*6+4);
 assert.equal(totals.daysShort,480);
 assert.equal(totals.defenseWins,479);
 assert.equal(totals.defenseLosses,2);
 assert.equal(totals.gateGood,958);
 assert.equal(ledger.startDay,1);
});
test('older saves label actual tracking coverage and do not reconstruct missing counts',()=>{
 const state={day:100,visited:new Set([1]),stationVisits:{b:{d:50}},story:{completed:{x:{source:'recap',acknowledged:true,day:10}}},monthTracking:{daysFed:2,daysShort:1},tribeStats:{Dan:{population:100,livestock:8}}};
 const st=[{id:'a',canonicalOrder:1},{id:'b',canonicalOrder:2},{id:'shore'}],ev=[{id:'x',day:10},{id:'y',day:100}];
 const result=api.capture(state,st,ev,false,'failure',{kind:'time'});
 assert.equal(result.ledger.startDay,99);
 assert.equal(result.ledger.months.length,1);
 assert.equal(api.totals(result.ledger).daysFed,2);
 assert.deepEqual(clone(result.visits),[{id:'b',day:50}]);
 assert.equal(result.choices.length,1);assert.equal(result.choices[0].choiceId,null);
 assert.equal(result.win,false);assert.equal(result.population,100);
});
test('route includes only recorded canonical visits, sorted; real choice effects are retained',()=>{
 const s={day:3360,visited:new Set([2,1,0,3]),stationVisits:{a:{d:1},b:{d:5}},story:{completed:{x:{source:'choice',choiceId:'support',day:1,effects:{morale:4,faith:-2,forged:20},acknowledged:true}}}};
 const result=api.capture(s,[{id:'b',canonicalOrder:2},{id:'shore'},{id:'a',canonicalOrder:1},{id:'c',canonicalOrder:3}],[{id:'x',day:1},{id:'y',day:2}],true,'complete',{});
 assert.deepEqual(clone(result.visits),[{id:'a',day:1},{id:'b',day:5},{id:'c',day:null}]);
 assert.deepEqual(clone(result.choices[0].effects),{morale:4,faith:-2});
 assert.equal(result.choices.length,1);assert.equal(result.win,true);
});
test('invalid future and duplicate monthly records are rejected',()=>{
 const l=api.hydrate({startDay:1,months:[{month:1,daysFed:5},{month:1,daysFed:7},{month:70,daysFed:9},{month:2,daysFed:-3},{month:3.1,daysFed:2}]},14);
 assert.deepEqual(clone(l.months.map(r=>[r.month,r.daysFed])),[[1,5],[2,0]]);
});
