import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=n=>fs.readFileSync(new URL('../js/game/'+n+'.js',import.meta.url),'utf8');
function part(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);}
test('camp footprint, crew capacity and defensive allowance grow with the population',()=>{
 const ctx=vm.createContext({state:{tribeStats:{Judah:{population:60000}},trial:null},TRIBES:[{name:'Judah',population:60000}],CAMP_RADIUS:11,CAMP_DEFENSE_LIMIT:12});
 vm.runInContext(part(read('01-boot-core'),'function campPopulationRatio()','/* Tribal quarters')+part(read('01-boot-core'),'function tribeCrewCap(','// Levi is set apart')+part(read('03-world'),'function campAutoPlacementRadius()','function planStartingTents')+part(read('03-world'),'function tribeCampBuildingTargets','function syncTribalCampBuildings')+part(read('10-muster'),'function campDefenseLimit()','function defenseProfile'),ctx);
 const run=s=>vm.runInContext(s,ctx);
 assert.equal(run('campAutoPlacementRadius()'),20);assert.equal(run('campRaidPerimeter()'),8);assert.equal(run('campDefenseLimit()'),12);
 assert.equal(run('tribeCrewCap("Judah")'),3);assert.equal(run('tribeCampBuildingTargets(TRIBES[0],state.tribeStats.Judah).tent'),10);
 ctx.state.tribeStats.Judah.population=180000;
 assert.ok(run('campAutoPlacementRadius()')>20);assert.ok(run('campRaidPerimeter()')>8);assert.ok(run('campDefenseLimit()')>12);
 assert.equal(run('tribeCrewCap("Judah")'),8);assert.equal(run('tribeCampBuildingTargets(TRIBES[0],state.tribeStats.Judah).tent'),30);
});
test('seeded schedule has mostly one or two raids per week, occasional quiet and busy weeks, and no duplicate nights',()=>{
 const ctx=vm.createContext({state:{day:1,worldSeed:20261115}}),run=s=>vm.runInContext(s,ctx);
 run(part(read('07-time'),'function scheduledRaidNights(','function nightFalls()'));
 const weeks=Array.from({length:480},(_,i)=>Array.from(run('scheduledRaidNights('+i+',20261115)')));
 const counts=[0,0,0,0];for(const nights of weeks){assert.equal(nights.length,new Set(nights).size);assert.ok(nights.every(d=>d>=1&&d<=6));counts[nights.length]++;}
 assert.ok(!weeks[0].includes(1));assert.ok(counts[0]>0&&counts[3]>0);assert.ok(counts[1]+counts[2]>480*.7);assert.ok(counts[0]<480*.2);
 assert.deepEqual(Array.from(run('scheduledRaidNights(17,20261115)')),weeks[17]);
});
test('nightfall triggers a scheduled night raid once, not all nights',()=>{
 const state={day:2,worldSeed:20261115,faith:80,nightDone:false},calls=[];
 const ctx=vm.createContext({state,t:s=>s,say(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),spawnRaid:(...args)=>calls.push(args)});
 vm.runInContext(part(read('07-time'),'function scheduledRaidNights(','function renderTutorial()'),ctx);
 for(let day=1;day<=7;day++){state.day=day;state.nightDone=false;vm.runInContext('nightFalls();nightFalls()',ctx);}
 const planned=vm.runInContext('scheduledRaidNights(0,20261115).length',ctx);
 assert.equal(calls.length,planned);assert.ok(calls.every(a=>a[0]===false&&a[1]===true));
});

test('new campaign starts with one announced raid on day five and then uses seeded nights',()=>{
 const ctx=vm.createContext({state:{guidedCampaign:true,day:1,worldSeed:20261115}}),run=s=>vm.runInContext(s,ctx);
 run(part(read('07-time'),'function scheduledRaidNights(','function nightFalls()'));
 assert.deepEqual(Array.from({length:7},(_,i)=>run('isScheduledNightRaid('+String(i+1)+')')),[false,false,false,false,true,false,false]);
 for(let i=8;i<=21;i++)assert.equal(run('isScheduledNightRaid('+i+')'),run('scheduledRaidNights('+Math.floor((i-1)/7)+',state.worldSeed).includes('+((i-1)%7+1)+')'));
});
