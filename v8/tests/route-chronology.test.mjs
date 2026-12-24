import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
function setup(){
 const boot=read('js/game/01-boot-core.js'),core=read('js/game/04-state.js');
 const state={day:1,stationIndex:5,visited:new Set(),routeLog:[],stationVisits:{},trial:null,story:{completed:{}},manna:99,campWater:99,faith:99};
 const ctx=vm.createContext({state,CAMP:{x:0,y:0},yearOfMonth:()=>1,dailyQuota:()=>3,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd:()=>0});
 vm.runInContext(read('js/game/00-story-data.js')+'\n'+read('js/game/00-story-core.js')+'\n'+part(boot,'const STATIONS =','const TRIBES =')+'\n'+part(core,'function mannaEnabled','function foodLabel')+'\n'+part(core,'const JOURNEY_STATION_EVENTS =',"/* A day's march")+'\n'+part(core,'function stationRequirements','function resetState'),ctx);
 const run=s=>vm.runInContext(s,ctx);
 const ack=id=>{state.story.completed[id]={acknowledged:true,day:state.day};run('syncJourneyStation()')};
 const claim=()=>{assert.equal(run('canEnterStation()'),true);const st=run('currentStation()');state.visited.add(state.stationIndex);state.routeLog.push(st.id);state.stationVisits[st.id]={d:state.day};run('syncJourneyStation()');};
 return {ctx,state,run,ack,claim};
}
test('new game prepares to depart; crossing and each first-month landmark require the matching story acknowledgement',()=>{
 const {state,run,ack,claim}=setup();
 assert.equal(run('currentStation()'),null);
 assert.equal(run('journeyCampTask().title'),'Prepare the wilderness camp');
 assert.equal(run('canEnterStation()'),false);
 for(const [id,event,day] of [['shore','red-sea',2],['marah','marah',3],['elim','elim',4],['sin','manna',8],['rephidim','rephidim-rock',11],['sinai','sinai-arrival',15],['kadesh','twelve-spies',113],['moab','balaam-donkey',3326]]){
  state.day=day-1;assert.equal(run('currentStation()'),null,id);
  state.day=day;assert.equal(run('currentStation()'),null,id);
  ack(event);assert.equal(run('currentStation().id'),id);
  claim();
 }
 assert.equal(state.visited.size,8);assert.equal(run('currentStation()'),null);
});
test('Sinai cannot be claimed before day 15 even if a legacy save targets it or has its outcome prematurely',()=>{
 const {state,run,ack}=setup();state.stationIndex=0;state.day=2;state.story.completed['sinai-arrival']={acknowledged:true};
 assert.equal(run('currentStation()'),null);assert.equal(run('canEnterStation()'),false);
 state.day=15;assert.equal(run('currentStation()'),null,'earlier visits missing');
 state.visited=new Set([5,2,3,4,1]);run('syncJourneyStation()');
 assert.equal(run('currentStation().id'),'sinai');
 state.trial={};state.day=1;state.stationIndex=0;assert.equal(run('currentStation().id'),'sinai','standalone trial preserved');
});
test('waiting tasks accurately change phases, are bilingual, and future geographic labels remain gated',()=>{
 const {state,run}=setup();
 const en={...JSON.parse(read('locales/en/route-chronology.json')),...JSON.parse(read('locales/en/food-chronology.json'))},es={...JSON.parse(read('locales/es/route-chronology.json')),...JSON.parse(read('locales/es/food-chronology.json'))};
 for(const [day,key] of [[1,'Prepare the wilderness camp'],[2,'Care for the people'],[7,'Care for the people'],[8,'Provide for each day'],[11,'Protect and strengthen the camp'],[14,'Protect and strengthen the camp'],[15,'Keep the camp faithful'],[94,'Sustain the wilderness camp']]){
  state.day=day;const task=run('journeyCampTask()');
  assert.equal(task.title,key);assert.ok(en[task.title]&&en[task.text]&&es[task.title]&&es[task.text]);
  assert.notEqual(es[task.text],en[task.text]);
 }
 state.day=2;assert.equal(run("haltChronologyAllows({id:'etham'})"),true);assert.equal(run("haltChronologyAllows({id:'sinai'})"),false);
 state.day=15;assert.equal(run("haltChronologyAllows({id:'sinai'})"),true);assert.equal(run("haltChronologyAllows({id:'sinai'},state,2)"),false);
 assert.equal(run("haltChronologyAllows({id:'nebo'})"),false);
});
test('new saves use explicit visited IDs in shared journeys and cannot mark a station reached merely on reload',()=>{
 const ctx=vm.createContext({Buffer});vm.runInContext(read('js/iso-core.js'),ctx);
 const payload={seed:1,day:8,station:4,visited:['shore','marah','elim'],layout:[]};
 const decoded=ctx.MannaCore.decodeShare(ctx.MannaCore.encodeShare(payload));
 assert.deepEqual(Array.from(decoded.visited),payload.visited);
 const save=read('js/game/12-save.js');
 assert.doesNotMatch(part(save,'function loadGame(){','async function exportSave'),/visited\.add/);
 assert.match(save,/!data\.chronologicalStations && !state\.routeLog\.includes/);
 assert.match(save,/!data\.chronologicalStations[^\n]*state\.stationVisits[^\n]*state\.visited\.delete/);
});

test('later Edom and Moab passage markers require actual visits and their own later story events',()=>{
 const {ctx,state,run,ack}=setup();const hud=read('js/game/15-hud.js');
 vm.runInContext(part(hud,'const MAP_PASSAGES =','/* Cartographic Bronze-Age')+part(hud,'function mapStationReached(i){','function mapRecordedPoints()'),ctx);
 state.visited.add(6);state.visited.add(7);state.day=113;
 assert.equal(run('mapPassagePoint(MAP_PASSAGES[0])'),null);
 state.day=3291;ack('edom-refusal');assert.ok(run('mapPassagePoint(MAP_PASSAGES[0])'));
 assert.equal(run('mapPassagePoint(MAP_PASSAGES[1])'),null);state.day=3326;ack('balaam-donkey');assert.ok(run('mapPassagePoint(MAP_PASSAGES[1])'));
});

test('all 42 canonical atlas stops have authored camp records while legacy order stays stable',()=>{
 const ctx=vm.createContext({window:{}});vm.runInContext(read('js/journey-geography.js')+'\n'+read('js/locations-route.js'),ctx);
 const geo=ctx.window.MannaJourneyGeography,halts=ctx.window.MANNA_ROUTE.halts;
 assert.equal(halts.length,44);assert.equal(new Set(halts.map(h=>h.id)).size,44);
 assert.equal(halts.find(h=>h.id==='kadesh').order,34);
 const atlas=geo.itinerary('midian');assert.equal(atlas.length,42);
 for(const row of atlas){
  assert.ok(halts.some(h=>geo.station(h.id)?.atlasOrder===row.atlasOrder),row.name);
  assert.match(row.scripture,/^Numbers 33:\d+-\d+$/);
 }
 assert.equal(atlas[6].scripture,'Numbers 33:10-11');
 assert.equal(atlas[33].scripture,'Numbers 33:37-40');
 assert.equal(atlas[41].scripture,'Numbers 33:48-49');
 assert.deepEqual(Array.from(halts.filter(h=>h.order>35),h=>geo.station(h.id).atlasOrder),[7,18,19,20,21,29,30,31,32]);
});
test('supplemental camps are gated without fabricated individual dates or early Kadesh credit',()=>{
 const {state,run}=setup();
 assert.equal(run("haltChronologyAllows({id:'by-red-sea'})"),false);
 state.day=8;assert.equal(run("haltChronologyAllows({id:'by-red-sea'})"),true);
 state.day=113;assert.equal(run("haltChronologyAllows({id:'kadesh',station:'kadesh'})"),false);
 assert.equal(run("haltChronologyAllows({id:'rissah'})"),false);
 state.day=3277;assert.equal(run("haltChronologyAllows({id:'kadesh',station:'kadesh'})"),true);
 assert.equal(run("haltChronologyAllows({id:'rissah'})"),true);
 assert.match(read('js/game/08-trials.js'),/supplementary=halt.order>35/);
 assert.match(read('js/game/12-save.js'),/haltVisits:state.haltVisits/);
});
