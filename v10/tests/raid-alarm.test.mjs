import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(new URL('../js/game/'+f+'.js',import.meta.url),'utf8');
const slice=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const clone=v=>JSON.parse(JSON.stringify(v));
const t=(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??'');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

test('high-speed raid movement freezes the campaign clock before vitals, dusk or work, and Escape cannot clear the alarm',()=>{
  const state={mode:'playing',day:4,hour:23.9,speed:20,player:{x:50,y:50,moving:true},keys:{d:true},raidSpawned:true,nightDone:true,trial:false};
  const raiders=[{x:59.5,y:50,hp:90,maxHp:95,state:'raid'}];const calls=[];
  const panel={hidden:false,classList:{add(){calls.push('open')},remove(){calls.push('close')}}};
  const ctx=vm.createContext({state,raiders,structures:[],CAMP:{x:50,y:50},tentFires:[],t,clamp,performance,DAYS_PER_MONTH:7,DAY_LENGTH:60,
    campDefenseStaffing:()=>new Map(),defenseProfile:()=>null,defenseCondition:()=>1,
    campaignCourtAvailable:()=>false,maybeOpenStory:()=>false,
    moveCitizen(r){r.x=57.8;return 7.8},blocked:()=>false,
    $:()=>panel,playSfx(){},haptic(){},saveGame(){calls.push('saved')},updateStageMenu(){},
    addGameTime(){calls.push('clock');state.hour=0},updatePeople(){calls.push('people')},updateVitals(){calls.push('vitals')}});
  vm.runInContext(read('09-gameplay')+"\nrenderRaidDefense=()=>{};updateRaidIndicator=()=>{};moveCitizen=(r)=>{r.x=57.8;return 7.8};updatePlayer=()=>{throw Error('player advanced')};updatePeople=()=>{throw Error('people advanced')};updateVitals=()=>{throw Error('vitals advanced')};",ctx);
  vm.runInContext('update(.5)',ctx);
  assert.equal(state.mode,'raid');assert.equal(state.hour,23.9);assert.equal(state.day,4);
  assert.equal(state.raidAlarm.source,'perimeter');assert.equal(state.player.moving,false);
  assert.deepEqual(calls,['open','saved']);assert.equal(vm.runInContext('closeRaidDefense()',ctx),false);
  vm.runInContext('update(5)',ctx);assert.deepEqual(calls,['open','saved']);
});

test('staffed outer upgraded tower spots raiders earlier and protects the actual approach; empty and damaged posts do not',()=>{
  const outer={kind:'tower',x:60,y:50,level:1},inner={kind:'tower',x:40,y:50,level:4};
  const state={mode:'playing',player:{x:50,y:50},manna:30,silver:20};
  const raider={x:68,y:50,hp:95,state:'raid'};
  const staff=new Map([[outer,100],[inner,100]]);
  const profiles={1:{range:4.5,capacity:100,strength:20},4:{range:8.5,capacity:400,strength:42}};
  const ctx=vm.createContext({state,raiders:[raider],structures:[outer,inner],CAMP:{x:50,y:50},clamp,t,
    campDefenseStaffing:()=>staff,defenseProfile:st=>({...profiles[st.level],kind:st.kind,level:st.level}),
    defenseCondition:st=>st.integrity??1,effectiveDefenseStrength:(st,men)=>men?profiles[st.level].strength*(.65+.35*Math.min(1,men/profiles[st.level].capacity))*(st.integrity??1):0});
  vm.runInContext(read('09-gameplay'),ctx);
  const run=s=>vm.runInContext(s,ctx);
  assert.equal(run('raidAlarmFor(raiders[0])'),null);
  const before=run('raidEncounterProtection()');assert.equal(before.posts,1);
  outer.level=4;
  const alarm=run('raidAlarmFor(raiders[0])');assert.equal(alarm.source,'tower');assert.equal(alarm.level,4);assert.equal(alarm.distance,18);
  const upgraded=run('raidEncounterProtection()');assert.ok(upgraded.strength>before.strength);assert.ok(upgraded.pillageFactor<before.pillageFactor);
  const loss=run('expectedRaidLoss()');
  staff.set(outer,0);
  assert.equal(run('raidAlarmFor(raiders[0])'),null);
  assert.equal(run('raidEncounterProtection().strength'),0);
  assert.ok(run('expectedRaidLoss().manna')>=loss.manna);
  staff.set(outer,100);outer.integrity=0;
  assert.equal(run('raidAlarmFor(raiders[0])'),null);
  assert.equal(run('raidEncounterProtection().strength'),0);
  staff.set(inner,0);
  assert.equal(run('coverageSummary().covered.length'),0);
});

test('pending raid snapshot preserves alarm and raiders, discards malformed data, and blocks overwrites during a defensive battle',()=>{
  const state={day:15,mode:'raid',raidSpawned:true,nightDone:true,raidAlarm:{source:'tower',level:3,distance:15,staffed:200},monthTracking:{battles:5}};
  const raiders=[{x:20,y:25,hp:80,maxHp:100,state:'raid',phase:1,loot:3,lootSilver:2}];
  const writes=[];
  const ctx=vm.createContext({state,raiders,clamp,FOES:{},navigator:{},writeSaveData:d=>{writes.push(d);return true},savePayload:()=>({monthTracking:state.monthTracking})});
  const src=read('12-save');
  vm.runInContext(slice(src,'function raidSaveSnapshot()','function savePayload()')+slice(src,'function saveGame()','function hasSave()'),ctx);
  const snap=clone(vm.runInContext('raidSaveSnapshot()',ctx));ctx.snap=snap;
  const restored=clone(vm.runInContext('normalizeRaidSnapshot(snap,15,48)',ctx));assert.equal(restored.alarm.distance,15);assert.equal(restored.units[0].loot,3);assert.equal(restored.units[0].lootSilver,2);
  assert.deepEqual(clone(vm.runInContext('normalizeRaidSnapshot(snap,16,48)',ctx)).units,[]);
  snap.units.push({x:100,y:100,hp:80,maxHp:100});assert.equal(vm.runInContext('normalizeRaidSnapshot(snap,15,48).units.length',ctx),1);
  assert.equal(vm.runInContext('saveGame()',ctx),true);assert.equal(writes.length,1);
  state.monthTracking.battles++;assert.equal(writes[0].monthTracking.battles,5);
  state.mode='siege';state.activeDefenseBattle='perimeter';assert.equal(vm.runInContext('saveGame()',ctx),false);assert.equal(writes.length,1);
});

test('direct clock changes respect an attack briefing, military selection and unresolved defense',()=>{
  const state={mode:'battle-briefing',day:2,hour:12};
  const ctx=vm.createContext({state,raiders:[],musterState:null,crossPhases(){},endDay(){state.day++},maybeOpenStory:()=>false});
  vm.runInContext(slice(read('07-time'),'function addGameTime(hours)','function crossPhases('),ctx);
  const step=()=>vm.runInContext('addGameTime(6)',ctx);
  for(const mode of ['battle-briefing','battle','raid','siege']){state.mode=mode;step();assert.equal(state.hour,12);}
  state.mode='playing';ctx.musterState={kind:'attack'};step();assert.equal(state.hour,12);
  ctx.musterState=null;state.raidAlarm={source:'tower'};ctx.raiders.push({});step();assert.equal(state.hour,12);
  delete state.raidAlarm;ctx.raiders.length=0;step();assert.equal(state.hour,18);
});

test('quick raid outcome preserves final real amounts and pauses until Return to camp',()=>{
  const state={mode:'raid',day:2,hour:21,raidAlarm:null},elements=new Map(),raiders=[];
  const $=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',hidden:false,dataset:{},previousElementSibling:{hidden:false},classList:{add(){},remove(){}}});return elements.get(id)};
  let saved=0;
  const ctx=vm.createContext({state,raiders,t,$,needIcon:()=>'<svg></svg>',dsIcon:()=>'<svg></svg>',SVG:()=>'<svg></svg>',updateStageMenu(){},updateHud(){},updateCampUI(){},saveGame(){saved++}});
  vm.runInContext(read('09-gameplay')+"\nrenderRaidLog=()=>{};",ctx);
  vm.runInContext("renderQuickRaidOutcome({label:'Stationed companies',success:false,stolen:2,silverLost:1,flocksLost:3,recoveredManna:0,recoveredSilver:0,woodSpent:2,healthLost:7,tentsLit:1,soulsLost:100})",ctx);
  assert.equal(state.mode,'raid-result');assert.equal(saved,1);assert.equal($('raidRetreat').hidden,false);assert.equal($('raidRetreat').textContent,'Return to camp');
  assert.match($('raidScout').innerHTML,/Manna lost<\/span><\/dt><dd>2/);assert.match($('raidScout').innerHTML,/Flocks lost<\/span><\/dt><dd>3/);
  assert.match($('raidScout').innerHTML,/Moses’s health lost<\/span><\/dt><dd>7/);assert.match($('raidScout').innerHTML,/Tents set alight<\/span><\/dt><dd>1/);
  assert.match($('raidScout').innerHTML,/Men lost<\/span><\/dt><dd>100/);
  assert.equal(state.lastRaidReceipt.soulsLost,100);

  assert.match($('raidScout').innerHTML,/<details class="raid-zero-details">/);
  assert.equal(($('raidScout').innerHTML.split('<details class="raid-zero-details">')[0].match(/class="raid-outcome-group/g)||[]).length,3);
  assert.equal(($('raidScout').innerHTML.match(/class="raid-outcome-metric/g)||[]).length,12);
  // A saved receipt reopened from Defend must display actual campaign damage
  // and losses, and must not settle them again.
  state.lastRaidReceipt.damage={tents:2,pens:1,stores:0,postsDestroyed:1,postsDamaged:3};
  vm.runInContext('renderQuickRaidOutcome(state.lastRaidReceipt,true)',ctx);
  const damage=$('raidScout').innerHTML;
  assert.match(damage,/Men lost<\/span><\/dt><dd>100/);
  assert.match(damage,/Tents destroyed<\/span><\/dt><dd>2/);
  assert.match(damage,/Flock pens destroyed<\/span><\/dt><dd>1/);
  assert.match(damage,/Defense posts destroyed<\/span><\/dt><dd>1/);
  assert.match(damage,/Defense posts damaged<\/span><\/dt><dd>3/);
  assert.doesNotMatch(damage,/Grain stores destroyed/);
  assert.equal((damage.match(/class="raid-outcome-metric/g)||[]).length,16);
  assert.equal(saved,1);
  vm.runInContext('update(100)',ctx);assert.equal(state.hour,21);
  vm.runInContext('closeRaidDefense()',ctx);assert.equal(state.mode,'playing');
});

test('late exposed alarm takes real flocks once, early warning prevents losses, and saved ledger restores without another debit',()=>{
  const make=()=>{
    const state={day:15,manna:10,silver:8,tribeStats:{A:{livestock:10},B:{livestock:20}},monthTracking:{}};
    const raiders=[{x:58,y:50,hp:80,maxHp:100,state:'raid'},{x:57,y:50,hp:80,maxHp:100,state:'raid'}];
    const camps=[];
    const ctx=vm.createContext({state,raiders,CAMP:{x:50,y:50},FOES:{},clamp,
      tieRaiderCamp:(...x)=>camps.push(x), apportionRaidUnits:(amount,weights)=>[Math.floor(amount/3),amount-Math.floor(amount/3)]});
    vm.runInContext(read('09-gameplay')+"\nraidEncounterProtection=()=>({companies:0});",ctx);
    vm.runInContext(slice(read('12-save'),'function raidSaveSnapshot()','function savePayload()'),ctx);
    return {state,ctx,camps,run:s=>vm.runInContext(s,ctx)};
  };
  const early=make();early.run("settleLateRaidAlarm({source:'tower',distance:14})");assert.equal(early.state.tribeStats.A.livestock+early.state.tribeStats.B.livestock,30);
  const late=make();late.run("state.raidAlarm={source:'perimeter',distance:8};settleLateRaidAlarm(state.raidAlarm)");
  assert.deepEqual(clone(late.state.raidAlarm.priorLoss),{manna:1,silver:0,flocks:4});
  assert.equal(late.state.tribeStats.A.livestock+late.state.tribeStats.B.livestock,26);assert.equal(late.state.manna,9);
  assert.equal(late.state.monthTracking.flocksLost,4);assert.equal(late.camps.length,1);
  late.ctx.snap=clone(late.run('raidSaveSnapshot()'));
  late.run("state.raidAlarm=normalizeRaidSnapshot(snap,15,96).alarm;settleLateRaidAlarm(state.raidAlarm)");
  assert.equal(late.state.tribeStats.A.livestock+late.state.tribeStats.B.livestock,26);assert.equal(late.camps.length,1);
});

test('remote staffed towers see the actual approach at their own level radius instead of a camp-radius cap',()=>{
 const tower={kind:'tower',x:110,y:72,level:1},raider={x:118,y:72,state:'raid'};
 const CAMP={x:72,y:72},state={mode:'playing',player:{x:72,y:72}};
 const staff=new Map([[tower,100]]);
 const ctx=vm.createContext({state,raiders:[raider],structures:[tower],CAMP,N:144,clamp,t,campDefenseStaffing:()=>staff,
 defenseProfile:st=>({kind:st.kind,level:st.level,range:st.level===4?8.5:4.5,capacity:100,strength:20}),defenseCondition:()=>1,effectiveDefenseStrength:()=>20});
 vm.runInContext(read('09-gameplay'),ctx);
 const run=s=>vm.runInContext(s,ctx);
 assert.equal(run('raidAlarmFor(raiders[0])'),null);
 assert.ok(run('raidStartDistance(1,0,17)')>42);
 tower.level=4;
 const alarm=run('raidAlarmFor(raiders[0])');assert.equal(alarm.source,'tower');assert.equal(alarm.distance,46);assert.equal(alarm.level,4);
 assert.ok(run('raidStartDistance(1,0,17)')>47);
 staff.set(tower,0);assert.equal(run('raidAlarmFor(raiders[0])'),null);assert.equal(run('raidStartDistance(1,0,17)'),17);
});
