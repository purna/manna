import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../js/siege.js',import.meta.url),'utf8');
const span=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
const translate=(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??'');
test('staffed, upgraded defenses protect more strongly; empty posts never attack or raise warning',()=>{
 const context={t:translate,WRat:()=>8,FR:l=>2.5+l};
 const result=runInNewContext(span('function warningRange','function renderBattleOrders')+`
 const tower=(lv,strength,capacity,staffed,range)=>({t:'tower',lv,strength,capacity,staffed,range,hp:100,max:100});
 const basic=tower(1,20,100,100,4.5), upgraded=tower(4,42,400,100,8.5), empty=tower(4,42,400,0,8.5);
 ({basic:postPower(basic),upgrade:postPower(upgraded),empty:postPower(empty),range:warningRange(upgraded,{}),storm:warningRange(upgraded,{storm:true}),unwarned:warningRange(empty,{})})
 `,context);
 assert.ok(result.upgrade>result.basic);
 assert.equal(result.empty,0);assert.equal(result.unwarned,0);assert.equal(result.range,8.5);assert.equal(result.storm,5.1);
});
test('live raid dashboard and final report distinguish tactical damage from actual settlement',()=>{
 const context={t:translate,document:{documentElement:{lang:'en'}},WRat:()=>8,FR:l=>2.5+l};
 const result=runInNewContext(span('function warningRange','function renderBattleOrders')+span('function battleOutcomeHTML','function ui()')+`
 const s={mode:'defend',go:true,t:22,warn:5,contact:15,total:100,wt:3,waves:[{}],res:80,bl:[
   {t:'tower',staffed:200,capacity:300,hp:90,max:150},
   {t:'wall',sentry:true,staffed:100,hp:0,max:100,dead:true},
   {t:'pen',hp:100,max:100,loot:75}
 ]};
 ({stats:raidFieldStats(s),dashboard:raidDashboardHTML(s),report:battleOutcomeHTML({kind:'monthly',lost:{manna:2,silver:1,flocks:3},soulsLost:100},{mode:'defend',savedPct:75,seconds:22,structuresLost:1,tactical:{warningLead:10,hadWarning:true,hadContact:true,waves:2,escaped:1,stopped:4,damaged:1,postsDestroyed:1,postsDamaged:1}})})
 `,context);
 assert.equal(result.stats.secured,75);assert.equal(result.stats.staffed,1);assert.equal(result.stats.companies,2);
 assert.equal(result.stats.wave,2);assert.equal(result.stats.lead,10);
 assert.match(result.dashboard,/Grain and flocks secured: 75%/);
 assert.match(result.report,/Raider squads escaped/);assert.match(result.report,/Defense posts destroyed/);
 assert.match(result.report,/Supplies lost/);assert.match(result.report,/Souls lost/);assert.match(result.report,/−100/);
});
test('campaign field positions stay relative to the terrain sample and carry the placed defense profile',()=>{
 const ctx={C:14,N:28,mkbL:(t,x,y,lv,loot)=>({t,x,y,lv,loot,max:100,hp:100})};
 const result=runInNewContext(span('function modeLayout','function endBattle')+`
 modeLayout({site:{x:52,y:61},layout:[
   {t:'palace',x:52,y:61},
   {t:'sentry',x:43,y:65,lv:3,range:5,strength:12,height:1.25,capacity:300,staffed:200,integrity:.5,defenseIndex:1},
   {t:'tent',x:43,y:65,lv:1}
 ]})
 `,ctx);
 assert.equal(result[0].x,14);assert.equal(result[0].y,14);
 assert.equal(result[1].x,5);assert.equal(result[1].y,18);
 assert.equal(result[1].lv,3);assert.equal(result[1].staffed,200);assert.equal(result[1].hp,285);
 assert.equal(result[1].defenseIndex,1);assert.equal(result[1].sentry,true);
 assert.notEqual(result[2].x+':'+result[2].y,result[1].x+':'+result[1].y);
});
