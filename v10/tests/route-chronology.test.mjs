import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
function setup(){
 const boot=read('js/game/01-boot-core.js'),core=read('js/game/04-state.js');
 const state={day:1,stationIndex:5,visited:new Set(),routeLog:[],stationVisits:{},trial:null,story:{completed:{}},manna:99,campWater:99,faith:99};
 const ctx=vm.createContext({state,TOTAL_DAYS:3360,CAMP:{x:0,y:0},yearOfMonth:()=>1,dailyQuota:()=>3,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd:()=>0});
 vm.runInContext(read('js/game/00-story-data.js')+'\n'+read('js/game/00-story-core.js')+'\n'+part(boot,'const STATIONS =','const TRIBES =')+'\n'+part(core,'function mannaEnabled','function foodLabel')+'\n'+part(core,'const JOURNEY_STATION_EVENTS =',"/* A day's march")+'\n'+part(core,'function stationRequirements','function resetState'),ctx);
 const run=s=>vm.runInContext(s,ctx);
 const ack=id=>{state.story.completed[id]={acknowledged:true,day:state.day};run('syncJourneyStation()')};
 const claim=()=>{assert.equal(run('canEnterStation()'),true);const st=run('currentStation()');state.visited.add(state.stationIndex);state.routeLog.push(st.id);state.stationVisits[st.id]={d:state.day};run('syncJourneyStation()');};
 return {ctx,state,run,ack,claim};
}
test('new game requires four explicit prologue acknowledgements and all 42 canonical stops in chronological order',()=>{
 const {state,run,ack,claim}=setup();run('syncJourneyStation()');
 assert.equal(run('currentStation().id'),'rameses');assert.equal(run('journeyReachedCount()'),0);
 const route=('rameses succoth etham pihahirot shore marah elim by-red-sea sin dophkah alush rephidim sinai kibroth hazeroth rithmah rimmon libnah rissah kehelathah mount-shapher haradah makheloth tahath terah mithcah hoshel moseroth benejaakan hor-haggidgad jotbathah abronah ezion-geber kadesh hor zalmona punon oboth ieabarim dibongad almon nebo moab').split(' ');
 for(const id of route){
   const info=run("STATIONS.find(s=>s.id==='"+id+"')"),day=run("stationUnlockDay(STATIONS.find(s=>s.id==='"+id+"'))");
   assert.equal(run('pickNextStation()'),run("STATIONS.findIndex(s=>s.id==='"+id+"')"));
   if(day>1){state.day=day-1;assert.equal(run('currentStation()'),null,id);}
   state.day=day;
   const event=run("stationStoryEvent(STATIONS.find(s=>s.id==='"+id+"'))");
   if(event&&!state.story.completed[event]){assert.equal(run('currentStation()'),null,id);ack(event);}
   assert.equal(run('currentStation().id'),id);
   claim();
 }
 assert.equal(state.visited.size,43);assert.equal(run('journeyReachedCount()'),42);
 assert.equal(run('campaignRouteComplete()'),true);assert.equal(run('currentStation()'),null);
 assert.ok(run('stationRequirements(42).faith')<=100);
});
test('Sinai cannot be claimed before day 15 even if a legacy save targets it or has its outcome prematurely',()=>{
 const {state,run,ack}=setup();state.stationIndex=0;state.day=2;state.story.completed['sinai-arrival']={acknowledged:true};
 assert.equal(run('currentStation()'),null);assert.equal(run('canEnterStation()'),false);
 state.day=15;assert.equal(run('currentStation()'),null,'earlier visits missing');
 state.visited=new Set(run("STATIONS.map((st,i)=>st.canonicalOrder<12&&st.canonicalOrder||st.id==='shore'?i:-1).filter(i=>i>=0)"));run('syncJourneyStation()');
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

test('complete canonical share codes preserve all 43 visited IDs while older codes retain the legacy format',()=>{
 const {run}=setup();const c=vm.createContext({Buffer});vm.runInContext(read('js/iso-core.js'),c);
 const ids=Array.from(run('JOURNEY_STATION_EVENTS'),r=>r[0]);
 const payload={seed:1,day:3326,station:43,canonicalStations42:true,visited:ids,layout:[]};
 let out=c.MannaCore.decodeShare(c.MannaCore.encodeShare(payload));
 assert.ok(out.canonicalStations42);assert.equal(out.station,43);assert.deepEqual(Array.from(out.visited),ids);
 out=c.MannaCore.decodeShare(c.MannaCore.encodeShare({seed:2,day:15,station:4,visited:['shore','marah'],layout:[]}));
 assert.equal(out.canonicalStations42,undefined);assert.deepEqual(Array.from(out.visited),['shore','marah']);
});
test('older 40th-year saves never auto-credit missing stations; only completed old campaigns retain victory',()=>{
 const {state,run}=setup();
 state.day=3360;state.visited=new Set([0,1,2]);state.stationVisits={sinai:{d:15}};
 run('migrateCanonicalVisitProgress(state,false)');
 assert.equal(run('journeyReachedCount()'),3);assert.equal(run('campaignRouteComplete()'),false);
 assert.ok(run('campaignPrologueNext()'));
 let result=run("MannaStory.hydrate(null,3360,{})");state.story=result;
 // Explicit completion records, rather than the calendar, are essential.
 for(const event of run('MannaStory.events'))state.story.completed[event.id]={acknowledged:true,day:event.day};
 state.visited=new Set(Array.from({length:8},(_,i)=>i));
 state.stationVisits={kadesh:{d:113}};
 run('migrateCanonicalVisitProgress(state,false)');
 assert.equal(run('journeyReachedCount()'),7);assert.equal(run('campaignRouteComplete()'),true);
 assert.equal(run('campaignPrologueNext()'),null);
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
test('both route hypotheses preserve the canonical Numbers 33 sequence and the eight playable landmarks',()=>{
 // Stable IDs below follow Numbers 33:3–49, not the historical numerical
 // IDs in MANNA_ROUTE.halts. Names allow conventional spelling variants.
 const canonical=('rameses succoth etham pihahirot marah elim by-red-sea sin dophkah alush rephidim sinai kibroth hazeroth rithmah rimmon libnah rissah kehelathah mount-shapher haradah makheloth tahath terah mithcah hoshel moseroth benejaakan hor-haggidgad jotbathah abronah ezion-geber kadesh hor zalmona punon oboth ieabarim dibongad almon nebo moab').split(' ');
 const {ctx,run}=setup();ctx.window={};
 vm.runInContext(read('js/journey-geography.js')+'\n'+read('js/locations-route.js'),ctx);
 const geo=ctx.window.MannaJourneyGeography,halts=ctx.window.MANNA_ROUTE.halts;
 assert.equal(canonical.length,42);
 for(const mode of ['traditional','midian']){
  const rows=geo.itinerary(mode);
  assert.deepEqual(Array.from(rows,r=>r.atlasOrder),canonical.map((_,i)=>i+1));
  assert.deepEqual(Array.from(rows,r=>halts.find(h=>geo.station(h.id,mode)?.atlasOrder===r.atlasOrder)?.id),canonical,mode);
  assert.ok(rows.every((row,i)=>row.scripture===geo.station(canonical[i],mode).scripture));
 }
 const playable=Array.from(run('JOURNEY_STATION_EVENTS'),pair=>pair[0]);
 assert.deepEqual(playable.filter(id=>id!=='shore'),canonical);
 assert.equal(playable.length,43);assert.equal(playable[4],'shore');
 assert.deepEqual(playable.filter(id=>id!=='shore').map(id=>geo.station(id).atlasOrder),canonical.map((_,i)=>i+1));
});

test('the geographic itinerary does not credit the late Kadesh halt from the early playable scouting visit',()=>{
 const {ctx,state,run,ack}=setup();ctx.window={};ctx.windowGX=0;ctx.windowGZ=0;ctx.GSIZE=144;
 state.haltVisits={};state.campSites=[];
 vm.runInContext(read('js/journey-geography.js')+'\n'+read('js/locations-route.js'),ctx);
 const hud=read('js/game/15-hud.js'),survival=read('js/game/11-survival.js');
 vm.runInContext(part(hud,'const absOf =','function mapRecordedPoints()')+
  part(hud,'function haltStationIdx(h){','let mapDrawWidth')+
  part(survival,'function journeyAtlasLimit(snapshot=state){','let journeyAtlasView'),ctx);
 state.day=113;ack('twelve-spies');
 state.visited.add(run("STATIONS.findIndex(st=>st.id==='kadesh')"));
 state.stationVisits.kadesh={d:113};
 run('migrateCanonicalVisitProgress(state,false)');
 assert.equal(run("state.stationVisits.rithmah.d"),113);
 assert.equal(run('journeyReachedCount()'),1,'legacy scouting is one actual visit');
 assert.equal(run('journeyAtlasRows().length'),15,'early scouting disclosure');
 assert.equal(run('journeyAtlasRows()[14].name'),'Rithmah (Kadesh-Barnea)');
 state.day=3277;ack('miriam-death');
 assert.equal(run('journeyAtlasRows().length'),33,'late return disclosure');
 assert.equal(run('journeyAtlasRows()[32].name'),'Kadesh (Wilderness of Zin)');
 assert.equal(run('journeyAtlasRows()[32].reached'),false,'earlier scouting is not a late camp visit');
 state.haltVisits.kadesh={d:3277};
 assert.equal(run('journeyAtlasRows()[32].reached'),false,'incidental camp proximity is not formal landmark arrival');
 state.stationVisits.kadesh={d:3277};state.visited.add(run("STATIONS.findIndex(st=>st.id==='kadesh')"));
 assert.equal(run('journeyAtlasRows()[32].reached'),true,'recorded late return receives its own credit');
});

test('late Kadesh then Mount Hor adopt each actual new camp scene despite legacy order values',()=>{
 const {ctx,state,run}=setup();ctx.window={};
 vm.runInContext(read('js/locations-route.js'),ctx);
 const announcements=[];ctx.t=(s,v)=>v?s.replace('{name}',v.name):s;ctx.say=m=>announcements.push(m);
 vm.runInContext(part(read('js/game/08-trials.js'),'function recordCampHaltVisit(halt){','function endDay(){'),ctx);
 state.day=113;state.haltVisits={};state.lastHaltOrder=0;state.campSupply={water:7};
 const visit=id=>run("recordCampHaltVisit(window.MANNA_ROUTE.halts.find(h=>h.id==='"+id+"'))");
 assert.equal(visit('kadesh'),false,'early scouting is not a visit to late Kadesh camp');
 assert.equal(state.campSupply.water,7);
 state.day=3277;assert.equal(visit('kadesh'),true);
 assert.equal(state.haltVisits.kadesh.d,3277);assert.equal(state.haltScene.id,'kadesh');assert.equal(state.lastHaltOrder,34);assert.equal(state.campSupply,null);
 state.campSupply={water:4};assert.equal(visit('kadesh'),false,'same halt cannot replenish the local store');
 assert.equal(state.campSupply.water,4);
 assert.equal(visit('hor'),false,'future camp remains locked');
 state.day=3305;assert.equal(visit('hor'),true);
 assert.equal(state.haltVisits.hor.d,3305);assert.equal(state.haltScene.id,'hor');assert.equal(state.lastHaltOrder,34,'legacy numeric high-water field remains compatible');
 assert.equal(state.campSupply,null);
 state.campSupply={water:3};assert.equal(visit('hor'),false);assert.equal(state.campSupply.water,3);
 assert.equal(announcements.length,2);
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
