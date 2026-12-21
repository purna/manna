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
  const ctx=createContext({state,TRIBES,LABOR_ROLES:roles.map(id=>({id,label:id,short:id,icon:'',hint:''})),BUILD_COSTS:{tent:{wood:3,wool:2},pen:{wood:3},granary:{wood:3,stone:2},sentry:{wood:3,stone:3},tower:{wood:6,stone:6}},
    BUILD_LABELS:{tent:'Tent',pen:'Flock pen',granary:'Grain store',sentry:'Sentry post',tower:'Watchtower'},
    $,document:{querySelector:()=>$('roles-body')},SVG:inner=>inner, IK:'#2b1a0c', IC:'#f7e8bf', IG:'#f2cc6b', IW:'#7fc4e8', IO:'#c99a5a', IR:'#e0584a',tribeBadge:()=>'',unrestColor:()=>'',t:(s,vars={})=>s.replace(/\{(\w+)\}/g,(_,k)=>vars[k]??''),emptyTribeRoles,
    tribeCrewCap:name=>name==='Dan'?2:1,roleAllocationTotal:a=>Object.values(a).reduce((s,n)=>s+n,0),canAssignRole:(name,role)=>name!=='Levi'||role!=='watch',
    laborTotals:()=>Object.fromEntries(roles.map(r=>[r,TRIBES.reduce((s,t)=>s+state.tribeRoles[t.name][r],0)])),
    laborYields:(totals={})=>({manna:totals.manna||0,water:totals.water||0,faith:0,watch:totals.watch||0}),
    dailyQuota:()=>3,dailyWaterNeed:()=>8,musterNeeds:()=>[{id:'manna',met:false,urgent:true,crews:2,label:'Food',text:'3 short'}],
    musterDayInfo:()=>({sabbath:state.day%7===0,sixth:false}),yearOfMonth:()=>1,monthName:()=> 'Nisan',dayOfMonth:()=>state.day,totalLivestock:()=>46,
    buildOffenders:()=>[],musterCaseVerdicts:[],clearMusterCaseVerdicts(){},saveGame(){},say(){},playSfx(){},updateHud(){}});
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
