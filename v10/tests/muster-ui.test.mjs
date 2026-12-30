import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function setup(){
  const roles=['manna','water','wood','stone','camp','watch'];
  const TRIBES=[{name:'Dan',population:62700,camp:'North'},{name:'Levi',population:22000,camp:'Centre'}];
  const emptyTribeRoles=()=>Object.fromEntries(TRIBES.map(t=>[t.name,Object.fromEntries(roles.map(r=>[r,0]))]));
  const state={mode:'camp',day:1,roleDay:1,tribeRoles:emptyTribeRoles(),tribeStats:{Dan:{population:62700,livestock:31,unrest:0},Levi:{population:22000,livestock:15,unrest:0}},manna:0,campWater:34,wood:6,stone:6,wool:0,defenseStore:{tower:1}};
  const els=new Map();
  const $=id=>{if(!els.has(id)){
    const classes=new Set();
    els.set(id,{innerHTML:'',textContent:'',hidden:false,scrollTop:0,classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},querySelector:selector=>selector==='.roles-body'?$('roles-body'):null,setAttribute(){},focus(){}});
  }return els.get(id);};
  const ctx=createContext({tribeCampDisplay:tribe=>tribe.camp,sanctuaryReady:()=>true,priesthoodReady:()=>true,mannaEnabled:()=>true,foodLabel:()=>"Manna",foodSentence:(text,other,vars)=>Object.entries(vars||{}).reduce((out,[k,v])=>out.replaceAll("{"+k+"}",v),text),state,TRIBES,TOTAL_DAYS:3360,DAYS_PER_MONTH:7,MONTHS_PER_YEAR:12,LABOR_ROLES:roles.map(id=>({id,label:id,short:id,icon:'',hint:''})),BUILD_COSTS:{tent:{wood:3,wool:2},pen:{wood:3},granary:{wood:3},sentry:{wood:3,stone:3},tower:{wood:6,stone:6}},
    BUILD_LABELS:{tent:'Tent',pen:'Flock pen',granary:'Grain store',sentry:'Sentry post',tower:'Watchtower'},
    $,document:{querySelector:()=>$('roles-body')},SVG:inner=>inner, dsIcon:()=>'', IK:'#2b1a0c', IC:'#f7e8bf', IG:'#f2cc6b', IW:'#7fc4e8', IO:'#c99a5a', IR:'#e0584a',tribeBadge:()=>'',unrestColor:()=>'',t:(s,vars={})=>s.replace(/\{(\w+)\}/g,(_,k)=>vars[k]??''),emptyTribeRoles,
    availableCampResource:key=>state.campSupply?.[key]??Infinity,
    tribeCrewCap:name=>name==='Dan'?2:1,roleAllocationTotal:a=>Object.values(a).reduce((s,n)=>s+n,0),canAssignRole:(name,role)=>name!=='Levi'||role!=='watch',
    laborTotals:()=>Object.fromEntries(roles.map(r=>[r,TRIBES.reduce((s,t)=>s+state.tribeRoles[t.name][r],0)])),
    laborYields:(totals={})=>({manna:totals.manna||0,water:totals.water||0,faith:0,watch:totals.watch||0}),
    dailyQuota:()=>3,dailyWaterNeed:()=>8,musterNeeds:()=>[{id:'manna',met:false,urgent:true,crews:2,label:'Food',text:'3 short'}],
    musterDayInfo:()=>({sabbath:state.day%7===0,sixth:false}),yearOfMonth:d=>Math.floor(((d??state.day)-1)/84)+1,monthOfYear:d=>Math.floor(((d??state.day)-1)/7)%12+1,monthName:()=> 'Nisan',dayOfMonth:d=>((d??state.day)-1)%7+1,totalLivestock:()=>46,
    buildOffenders:()=>[],musterCaseVerdicts:[],clearMusterCaseVerdicts(){},saveGame(){},say(){},playSfx(){},updateHud(){}});
  const war=read('js/game/19-muster.js');
  runInContext(war.slice(war.indexOf('function tribeRawLevy'),war.indexOf('/* How much harder')),ctx);
  const boot=read('js/game/01-boot-core.js');
  runInContext(boot.slice(boot.indexOf('function campTravelDay'),boot.indexOf('// Only finite survival resources')),ctx);
  runInContext(boot.slice(boot.indexOf('function campCareRequirement'),boot.indexOf('function musterNeeds')),ctx);
  const havens=read('js/game/05-havens.js');
  runInContext(havens.slice(havens.indexOf('function escapeHtml('),havens.indexOf('function loadAppSettings(')),ctx);
  runInContext(read('js/game/10-muster.js'),ctx);
  ctx.updateCampUI=()=>{};
  return {ctx,state,$};
}
test('Dan work view renders with the translation function and returns to camp',()=>{
  const {ctx,state,$}=setup();
  ctx.openDailyRoles(true,'Dan');
  assert.equal(state.mode,'roles');
  assert.ok($('rolesOverlay').classList.contains('open'));
  assert.match($('musterDetail').innerHTML,/Dan muster/);
  assert.match($('musterDetail').innerHTML,/Crews deployed/);
  ctx.adjustRole('Dan','wood',1);
  assert.equal(state.tribeRoles.Dan.wood,1);
  ctx.confirmDailyRoles();
  assert.equal(state.mode,'camp');
});
test('overview exposes all role steppers and updates the selected tribe only',()=>{
  const {ctx,state,$}=setup();
  ctx.openDailyRoles(true);
  assert.match($('musterDetail').innerHTML,/data-role-tribe="Dan" data-role-key="manna" data-role-delta="1"/);
  ctx.adjustRole('Dan','wood',1);
  ctx.adjustRole('Dan','stone',1);
  ctx.adjustRole('Dan','manna',1);
  assert.equal(state.tribeRoles.Dan.manna,0);
  assert.equal(state.tribeRoles.Levi.wood,0);
  ctx.adjustRole('Dan','wood',-1);
  assert.equal(state.tribeRoles.Dan.wood,0);
  ctx.adjustRole('Levi','watch',1);
  assert.equal(state.tribeRoles.Levi.watch,0);
  state.day=7;
  ctx.adjustRole('Dan','manna',1);
  assert.equal(state.tribeRoles.Dan.manna,0);
});
test('desktop column headings display one set of role controls and current outputs',()=>{
  const {ctx,state,$}=setup();
  ctx.openDailyRoles(true);
  const detail=$('musterDetail').innerHTML,summary=$('roleSummary').innerHTML;
  assert.match(summary,/data-auto-muster="assign"[^>]*>[\s\S]*?Auto assign<\/button>/);
  assert.equal((detail.match(/button[^>]+data-role-head=/g)||[]).length,6);
  assert.match(detail,/aria-controls="musterRoleFocus"/);
  assert.match(detail,/Select a role heading to see its purpose and planned yield/);
  assert.match(summary,/Projected attack host/);
  assert.doesNotMatch(summary,/data-role-head=/);
  assert.match(detail,/ov-total-crews[^>]*><span class="head-tribe">Crews<\/span><b>0\/3/);
  ctx.adjustRole('Dan','water',1);
  const updated=$('musterDetail').innerHTML;
  assert.match(updated,/data-role-head="water"[^>]*>[\s\S]*?<b>\+1<\/b>/);
  assert.match(ctx.musterRoleFocusHTML('water'),/Crews <strong>1<\/strong>/);
  assert.match(updated,/data-mobile-role="water"[\s\S]*?Expected water \+1/);
});
test('forecast includes current and projected stores, shortfalls and stored defense separately',()=>{
  const {ctx,$}=setup();
  ctx.openDailyRoles(true);
  const html=$('musterSupplies').innerHTML;
  assert.match(html,/Incoming to camp/);
  assert.match(html,/3 short of 3/);
  assert.match(html,/1 already in storage/);
  assert.match(html,/Counts cannot be added together/);
  assert.match(html,/data-forecast-tab="tribes"/);
});
test('needs group wrapper is not itself a grid of need cards',()=>{
  assert.match(read('index.html'),/id="roleNeeds" class="need-groups"/);
  assert.match(read('css/muster.css'),/#roleNeeds\.need-groups\{display:flex/);
});

test('collection history uses real recorded totals, differentiates missing days, and offers three time frames',()=>{
  const {ctx,state,$}=setup();
  state.day=9;
  state.collectionHistory=[[2,7,4,1,0,2],[8,0,3,4,1,2],[9,3,0,0,2,3]];
  ctx.openDailyRoles(true);
  assert.match($('musterSupplies').innerHTML,/data-stores-view="history"/);
  ctx.selectMusterStoresView('history');
  let html=$('musterSupplies').innerHTML;
  assert.match(html,/Last 7 game days/);
  assert.match(html,/2 game days recorded/);
  assert.match(html,/collection-bar missing/);
  assert.match(html,/collection-bar zero/);
  assert.match(html,/View exact values/);
  ctx.selectMusterStoresView('history','year');
  html=$('musterSupplies').innerHTML;
  assert.match(html,/3 game days recorded/);
  assert.match(html,/Collected total · Peak 7/);
  ctx.selectMusterStoresView('history','journey');
  assert.match($('musterSupplies').innerHTML,/Year 1/);
  ctx.selectMusterStoresView('forecast');
  assert.match($('musterSupplies').innerHTML,/Camp supplies forecast/);
});
test('history survives JSON round trips, skips invalid/future entries and preserves zero days',()=>{
  const {ctx,state}=setup();
  const normalize=ctx.normalizeCollectionHistory;
  const valid=[[1,0,0,0,0,0],[3,4,2,1,0,3]];
  assert.deepEqual(JSON.parse(JSON.stringify(normalize(JSON.parse(JSON.stringify([...valid,[4,1,2,3,4,5],[2,-1,0,0,0,0],[2,1],valid[0]])),3))),valid);
  assert.equal(normalize(undefined,9).length,0);
  const rows=Array.from({length:3360},(_,i)=>[i+1,1,2,3,4,5]);
  const groups=ctx.collectionHistoryBuckets('journey',3360,rows);
  assert.equal(groups.length,40);
  assert.equal(groups[39].recorded,84);
  assert.equal(groups[39].totals[4],420);
  assert.ok(JSON.stringify(rows).length<150000);
  assert.match(read('js/game/12-save.js'),/collectionHistory:state.collectionHistory/);
  assert.match(read('js/game/12-save.js'),/normalizeCollectionHistory\(data.collectionHistory,state.day\)/);
  assert.match(read('js/game/04-state.js'),/state.collectionHistory = \[\]/);
});

test('all-tribe mobile adjustments move exactly one crew per tap, respect capacity and Levi watch restriction',()=>{
  const {ctx,state,$}=setup();
  ctx.openDailyRoles(true);
  assert.match($('mobileMusterTribe').innerHTML,/value="overview"/);
  assert.match($('mobileMusterTribe').innerHTML,/value="Dan"/);
  assert.match($('musterDetail').innerHTML,/data-bulk-role="wood"/);
  assert.equal(ctx.changeBulkMusterRole('wood',1),1);
  assert.equal(state.tribeRoles.Dan.wood+state.tribeRoles.Levi.wood,1);
  assert.equal(ctx.changeBulkMusterRole('wood',1),1);
  assert.equal(state.tribeRoles.Dan.wood,1);
  assert.equal(state.tribeRoles.Levi.wood,1);
  assert.equal(ctx.changeBulkMusterRole('watch',1),1);
  assert.equal(state.tribeRoles.Dan.watch,1);
  assert.equal(state.tribeRoles.Levi.watch,0);
  assert.equal(ctx.changeBulkMusterRole('water',1),0);
  assert.equal(ctx.changeBulkMusterRole('wood',-1),1);
  assert.equal(state.tribeRoles.Dan.wood+state.tribeRoles.Levi.wood,1);
  assert.equal(ctx.changeBulkMusterRole('wood',-1),1);
  assert.equal(ctx.changeBulkMusterRole('wood',-1),0);
  state.day=7;
  assert.equal(ctx.changeBulkMusterRole('manna',1),0);
  assert.equal(ctx.changeBulkMusterRole('unknown',1),0);
  assert.equal(ctx.changeBulkMusterRole('water',4),0);
  ctx.selectMobileMusterTribe('Dan');
  assert.match($('musterDetail').innerHTML,/Crews deployed/);
  assert.equal($('mobileMusterTribe').value,'Dan');
  ctx.selectMobileMusterTribe('overview');
  assert.match($('musterDetail').innerHTML,/data-bulk-role="water"/);
});

test('forecast cards and exact history cells include localized visible labels for mobile',()=>{
  const {ctx,state,$}=setup();
  ctx.openDailyRoles(true);
  assert.match($('musterSupplies').innerHTML,/<dt><span class="forecast-icon" aria-hidden="true">[\s\S]*?<\/span>Incoming to camp<\/dt>/);
  assert.doesNotMatch($('musterSupplies').innerHTML,/data-forecast-build="(?:tent|pen)"/);
  assert.match($('musterSupplies').innerHTML,/forecast-auto-note/);
  assert.match($('roleNeeds').innerHTML,/class="need-icon" aria-hidden="true"/);
  assert.match($('roleNeeds').innerHTML,/need-group-title/);
  assert.match($('musterSupplies').innerHTML,/<small>Daily needs<\/small>/);
  assert.equal(($('musterSupplies').innerHTML.match(/data-forecast-resource=/g)||[]).length,5);
  assert.match($('musterSupplies').innerHTML,/forecast-resource-manna short/);
  assert.match($('musterSupplies').innerHTML,/forecast-resource-water met/);
  state.collectionHistory=[[1,2,3,4,5,6]];
  ctx.selectMusterStoresView('history');
  assert.match($('musterSupplies').innerHTML,/data-label="Days recorded"/);
  assert.match($('musterSupplies').innerHTML,/data-label="Water"/);
});

test('battle collections accumulate same-day receipts independently of harvests and survive normalization',()=>{
  const {ctx,state,$}=setup();state.day=9;state.collectionHistory=[[9,3,4,5,6,7]];
  ctx.recordBattleCollection({campSilver:2,tribes:[['Dan',1,3,0]]});
  ctx.recordBattleCollection({recoveredManna:4,recoveredSilver:1,tribes:[['Dan',0,0,2],['Levi',0,0,1]]});
  assert.equal(state.battleCollectionHistory.length,1);
  assert.deepEqual(JSON.parse(JSON.stringify(state.collectionHistory)),[[9,3,4,5,6,7]]);
  const totals=ctx.battleCollectionTotals(9,9);
  assert.equal(totals.campSilver,2);assert.equal(totals.silver,1);assert.equal(totals.flocks,3);assert.equal(totals.recoveredFlocks,3);
  assert.equal(totals.tribes.Dan.recoveredFlocks,2);
  const original=JSON.stringify(state.battleCollectionHistory);
  state.trial={};ctx.recordBattleCollection({campSilver:900,tribes:[['Dan',1,0,0]]});state.trial=null;
  assert.equal(JSON.stringify(state.battleCollectionHistory),original);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.normalizeBattleCollectionHistory(JSON.parse(original),9))),JSON.parse(original));
  assert.equal(ctx.normalizeBattleCollectionHistory(undefined,9).length,0);
  assert.equal(ctx.normalizeBattleCollectionHistory(JSON.parse(original),8).length,0);
  ctx.openDailyRoles(true,'Dan');
  assert.match($('musterDetail').innerHTML,/Battle collections/);
  assert.match($('musterDetail').innerHTML,/Current tribal silver/);
  ctx.selectMobileMusterTribe('overview');
  ctx.selectMusterStoresView('history');
  const html=$('musterSupplies').innerHTML;
  assert.match(html,/Silver gained by tribes/);assert.match(html,/View battle collections by tribe/);
  assert.match(html,/Manna recovered/);
  assert.equal((html.match(/<section class="battle-collections-history">/g)||[]).length,1);
  assert.match(read('js/game/12-save.js'),/battleCollectionHistory:state.battleCollectionHistory/);
});

test('needs show relocation only for explicit survival-resource offers, with prayer only for water',()=>{
  const {ctx,$}=setup();
  ctx.localCampSupply=()=>({water:0,wood:0,stone:0,prayed:false});
  ctx.musterNeeds=()=>[
    {id:'stone',label:'Stone',text:'0 in store',met:false,urgent:false,crews:0,depleted:true,relocate:false},
    {id:'wood',label:'Wood',text:'0 in store',met:false,urgent:false,crews:0,depleted:true,relocate:true},
    {id:'water',label:'Water',text:'Source exhausted',met:false,urgent:true,crews:0,dry:true,relocate:true}
  ];
  ctx.openDailyRoles(true);
  const html=$('roleNeeds').innerHTML;
  const cards=html.split(/(?=<article class="need-chip )/);
  const stone=cards.find(c=>c.includes('data-need-card="stone"'));
  const wood=cards.find(c=>c.includes('data-need-card="wood"'));
  const water=cards.find(c=>c.includes('data-need-card="water"'));
  assert.doesNotMatch(stone,/data-water-choice/);
  assert.match(wood,/data-water-choice="move"/);
  assert.doesNotMatch(wood,/data-water-choice="pray"/);
  assert.match(water,/data-water-choice="move"/);
  assert.match(water,/data-water-choice="pray"/);
});


test('watch duty forecast changes with draft but only confirmed allocations form the attack host',()=>{
  const {ctx,state,$}=setup();
  state.watchDuty={};
  ctx.openDailyRoles(true);
  ctx.adjustRole('Dan','watch',1);
  assert.match($('roleSummary').innerHTML,/Projected attack host[^<]*<b>6 clans<\/b>/);
  assert.equal(ctx.musterPoolTotal('attack'),0);
  ctx.confirmDailyRoles();
  assert.equal(state.watchDuty.Dan,1);
  assert.equal(ctx.musterPoolTotal('attack'),600);
  assert.equal(state.watchDuty.Levi,0);
});

test('construction forecast offers a deliberate shortcut to Defend without placing or purchasing anything',()=>{
  const {ctx,state,$}=setup(), stages=[];
  state.defenseStore={};state.wood=6;state.stone=6;
  ctx.setStage=stage=>stages.push(stage);
  ctx.closeCamp=()=>{state.mode='playing'};
  ctx.openDailyRoles(true);
  assert.match($('musterSupplies').innerHTML,/data-muster-defend/);
  assert.match($('musterSupplies').innerHTML,/Begin day and open Defend/);
  ctx.musterOpenDefend();
  assert.deepEqual(stages,['raid']);
  assert.equal(state.wood,6);
  assert.equal(state.stone,6);
  assert.equal(state.roleDay,state.day);
});

test('stored defenses link only to deployable pieces and expose the missing Watch requirement',()=>{
  const {ctx,state,$}=setup(),stages=[];
  state.defenseStore={tower:0,sentry:2};
  state.defenseStoreLevels={tower:[],sentry:[{level:1},{level:2}]};
  state.wood=20;state.stone=20;
  ctx.setStage=stage=>stages.push(stage);
  ctx.closeCamp=()=>{state.mode='playing'};
  ctx.musterNeeds=()=>{const plan=ctx.musterStoredDefensePlan();return [{id:'defend',label:'Camp defenses',text:'Stored defenses',met:false,urgent:true,crews:0,place:plan.ready>0,stored:plan.stored,watchShort:plan.watchShort}]};
  ctx.openDailyRoles(true);
  assert.equal(ctx.musterStoredDefensePlan().ready,0);
  assert.equal(ctx.musterStoredDefensePlan().watchShort,3);
  assert.match($('roleNeeds').innerHTML,/data-muster-watch/);
  assert.doesNotMatch($('roleNeeds').innerHTML,/data-muster-defend/);
  ctx.musterOpenDefend(true);
  assert.equal(state.mode,'roles');
  assert.deepEqual(stages,[]);
  ctx.adjustRole('Dan','watch',1);
  assert.equal(ctx.musterStoredDefensePlan().ready,1);
  assert.equal(ctx.musterStoredDefensePlan().watchShort,2);
  assert.match($('roleNeeds').innerHTML,/data-muster-defend="stored"/);
  assert.match($('roleNeeds').innerHTML,/Begin day and redeploy defenses/);
  assert.match($('roleNeeds').innerHTML,/data-muster-watch/);
  ctx.musterOpenDefend(true);
  assert.deepEqual(stages,['raid']);
  assert.equal(state.defenseStore.sentry,2);
  assert.equal(state.wood,20);
});

test('dusk ledger uses actual consumption, preserves gaps and never sums closing reserves',()=>{
 const {ctx,state}=setup();state.day=10;state.manna=5;state.campWater=9;state.wood=4;state.stone=3;
 ctx.recordSupplyHistory(6,2,8,1);state.manna=99;
 ctx.recordSupplyHistory(6,0,8,0);
 assert.deepEqual(JSON.parse(JSON.stringify(state.supplyHistory)),[[10,6,2,8,1,5,9,4,3]]);
 const invalid=[[1,3,4,4,0,0,0,0,0],[12,3,0,4,0,0,0,0,0],[1,3,0,4,0,0,0,0,-1]];
 assert.equal(ctx.normalizeSupplyHistory(invalid,10).length,0);
 assert.equal(ctx.normalizeSupplyHistory(undefined,10).length,0);
 const rows=[[8,3,0,4,0,10,16,2,4],[10,6,2,8,1,5,9,4,3]];
 const buckets=ctx.collectionHistoryBuckets('year',10,[]);
 const totals=ctx.supplyHistoryBuckets(buckets,rows,10);
 assert.equal(totals[0].recorded,0);
 assert.equal(totals[1].recorded,2);assert.equal(totals[1].foodDemand,9);assert.equal(totals[1].foodShort,2);
 assert.equal(totals[1].closing.food,5);assert.equal(totals[1].closing.water,9);
 state.supplyHistory=rows;
 const html=ctx.supplyHistoryHTML(buckets,d=>'Day '+d,String);
 assert.match(html,/7 \/ 9/);assert.match(html,/11 \/ 12/);
 assert.match(html,/Closing reserve: 5/);assert.match(html,/before overnight spoilage/);
 assert.match(read('js/game/12-save.js'),/normalizeSupplyHistory\(data.supplyHistory,state.day\)/);
 assert.match(read('js/game/07-time.js'),/recordSupplyHistory\(quota,foodShort,waterNeed,waterShort\)/);
});
