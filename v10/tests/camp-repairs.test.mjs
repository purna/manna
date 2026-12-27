import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {parse} from 'acorn';
const source=name=>fs.readFileSync(new URL('../js/game/'+name,import.meta.url),'utf8');
const repair=source('30-camp-repairs.js');
const combat=source('06-encounters.js'),node=parse(combat,{ecmaVersion:'latest'}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='applyRaidDefenseDamage');
const settle=combat.slice(node.start,node.end);
const json=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const state={day:2,roleDay:2,crewHarvest:{day:2,counts:{camp:0}},wood:20,wool:20,stone:20,campRepairJobs:[],campRepairDay:0,ruinedCampTents:[],defenseStore:{tower:0,sentry:0},defenseStoreLevels:{tower:[],sentry:[]}};
 const c=vm.createContext({state,TRIBES:[{name:'Judah'},{name:'Reuben'}],CAMP:{x:20,y:20},N:64,STATIONS:[],CAMP_DEFENSE_RANGE:{tower:4,sentry:3},structures:[{kind:'tower',x:24,y:24,level:2},{kind:'tent',x:25,y:25,tribe:'Judah',tribalAuto:true},{kind:'pen',x:26,y:26,tribe:'Reuben',tribalAuto:true},{kind:'granary',x:27,y:27}],campTents:[{x:21,y:27,tribe:'Judah'},{x:22,y:27,tribe:'Judah'}],decor:[],woodNodes:[],rockNodes:[],ter:Array.from({length:64},()=>Array(64).fill(0)),tabernaclePad:()=>()=>false,placementGroundSafe:()=>true,campAutoPlacementRadius:()=>20,defensePlacementIssue:()=>'',defenseCondition:s=>s.integrity??1,clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),musterDayInfo:()=>({sabbath:state.day===7}),campTravelDay:()=>state.travelDay===state.day,markRebuild(){},say(){},updateHud(){},saveGame(){},t:s=>s,missingMaterials:(cost,s)=>Object.keys(cost).filter(k=>(s[k]||0)<cost[k]),spendMaterials:(cost,s)=>Object.keys(cost).forEach(k=>s[k]-=cost[k]),materialCostLabel:()=>''});
 vm.runInContext(repair+'\n'+settle,c);return {c,state,run:src=>vm.runInContext(src,c)};
}
test('exact tactical identity creates persistent damage jobs and prevents incorrect index loss',()=>{
 const {c,state,run}=fixture();
 const report=run(`applyRaidDefenseDamage([{index:0,worldX:24,worldY:24,kind:'tower',integrity:.5}],[
   {index:0,worldX:25,worldY:25,kind:'tent',destroyed:true,integrity:0},
   {index:2,worldX:26,worldY:26,kind:'pen',destroyed:true,integrity:0},
   {index:3,worldX:60,worldY:60,kind:'granary',destroyed:true,integrity:0},
   {index:3,worldX:27,worldY:27,kind:'granary',destroyed:false,integrity:.7}
 ],['21,27'],[{campTentKey:'21,27',worldX:21,worldY:27,kind:'tent',destroyed:true,integrity:0},{campTentKey:'22,27',worldX:22,worldY:27,kind:'tent',destroyed:false,integrity:.8}])`);
 assert.equal(report.tents,2);assert.equal(report.pens,1);assert.equal(report.postsDamaged,1);assert.equal(report.buildingsDamaged,2);assert.equal(report.stores,0);
 assert.equal(state.campRepairJobs.length,6);assert.equal(run("campRepairDeficit('tent','Judah')"),2);
 assert.deepEqual(json(c.structures.map(s=>s.kind)),['tower','granary']);
 assert.deepEqual(json(state.ruinedCampTents),['21,27']);
 assert.equal(run('processCampRepairs()'),0);assert.equal(state.campRepairJobs.length,6);
 // same-game-day repeat cannot repair twice even after reassignment
 state.crewHarvest.counts.camp=6;assert.equal(run('processCampRepairs()'),0);
});
test('confirmed Camp clans repair at dusk with materials, never on travel or Sabbath, and restore exact pitches',()=>{
 const {c,state,run}=fixture();
 run("applyRaidDefenseDamage([{index:0,integrity:.5}],[{index:1,destroyed:true}],['21,27'])");
 state.day=3;state.roleDay=3;state.crewHarvest={day:3,counts:{camp:2}};
 assert.equal(run('processCampRepairs()'),2);assert.equal(state.campRepairJobs.length,1);assert.equal(c.structures.find(s=>s.kind==='tower').integrity,undefined);
 assert.equal(c.structures.find(s=>s.kind==='tent').x,25);
 assert.equal(state.wood,18);assert.equal(state.wool,19);
 assert.equal(run('processCampRepairs()'),0);
 state.day=4;state.roleDay=4;state.travelDay=4;state.crewHarvest={day:4,counts:{camp:5}};assert.equal(run('processCampRepairs()'),0);
 state.day=7;state.roleDay=7;state.travelDay=null;state.crewHarvest={day:7,counts:{camp:5}};assert.equal(run('processCampRepairs()'),0);
 state.day=8;state.roleDay=8;state.crewHarvest={day:8,counts:{camp:1}};state.wool=0;assert.equal(run('processCampRepairs()'),0);
 state.day=9;state.roleDay=9;state.crewHarvest={day:9,counts:{camp:1}};state.wool=1;assert.equal(run('processCampRepairs()'),1);
 assert.equal(state.campRepairJobs.length,0);assert.equal(c.campTents.some(s=>s.x===21&&s.y===27),true);assert.equal(state.wool,0);assert.deepEqual(json(state.ruinedCampTents),[]);
});
test('repair queue survives serialization, streaming shifts and relocation; base ruins re-sited without duplication',()=>{
 const {c,state,run}=fixture();run("applyRaidDefenseDamage([],[{index:1,destroyed:true}],['21,27'])");
 const saved=json(state.campRepairJobs);
 c.raw=saved;state.campRepairJobs=run('normalizeCampRepairJobs(raw)');
 assert.equal(state.campRepairJobs.length,2);
 run('translateCampRepairSites(2,3)');assert.deepEqual(json(state.ruinedCampTents),['23,30']);
 run('relocateCampRepairSites(20,20,30,30)');
 assert.equal(run("campRepairDeficit('tent','Judah')"),2);
 c.campTents=[{x:31,y:37,tribe:'Judah'},{x:32,y:37,tribe:'Judah'}];
 run('applyCampRepairPitchDeficits()');assert.equal(c.campTents.length,1);
 assert.deepEqual(json(state.ruinedCampTents),['31,37']);
});
test('old damaged deployed and packed defenses are adopted and repair without creating duplicate posts',()=>{
 const {c,state,run}=fixture();
 c.structures[0].integrity=.5;state.defenseStore.tower=1;state.defenseStoreLevels.tower=[{level:2,integrity:.6}];
 run('migrateLegacyCampRepairDamage([])');
 assert.equal(state.campRepairJobs.length,2);
 assert.equal(state.campRepairJobs.filter(j=>j.packed).length,1);
 state.day=3;state.roleDay=3;state.crewHarvest={day:3,counts:{camp:2}};
 assert.equal(run('processCampRepairs()'),2);
 assert.equal(state.defenseStore.tower,1);assert.equal(state.defenseStoreLevels.tower.length,1);assert.equal(state.defenseStoreLevels.tower[0].integrity,1);
 assert.equal(c.structures.filter(s=>s.kind==='tower').length,1);assert.equal(state.campRepairJobs.length,0);
});
