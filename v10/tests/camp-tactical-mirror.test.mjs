import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const enc=read('js/game/06-encounters.js'),siege=read('js/siege.js');
const span=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture(structures=[],campTents=[],manna=20,flocks=200){
  const CAMP={x:72,y:72},N=144;
  const gtype=Array.from({length:N},(_,x)=>Array.from({length:N},(_,y)=>x>=103&&y>=82?2:0));
  const ter=Array.from({length:N},(_,x)=>Array.from({length:N},(_,y)=>x>=104&&y<80?2:0));
  return {CAMP,N,gtype,ter,structures,campTents,state:{manna,watchDuty:{}},
    decor:[{x:42,y:75,kind:'palm'},{x:110,y:80,kind:'rock'}],
    gyAt:(x,y)=>x*.011+y*.005, totalLivestock:()=>flocks,
    campDefenseStaffing:()=>new Map(),defenseProfile:st=>['tower','sentry'].includes(st.kind)?{level:st.level,range:8,strength:20,height:2,capacity:200}:null,
    defenseCondition:st=>st.integrity??1,campDefenseGarrison:()=>({byTribe:{},total:0})};
}
test('grown defensive camp snapshots every actual civic piece, real terrain and exact world identity',()=>{
  const structures=[{kind:'tower',x:106,y:72,level:2,integrity:.5},{kind:'pen',x:43,y:62,integrity:.7},{kind:'granary',x:40,y:78},{kind:'tent',x:101,y:42,integrity:.3}];
  const campTents=[{x:72,y:105},{x:45,y:45,integrity:.6}];
  const f=fixture(structures,campTents);
  const result=runInNewContext(span(enc,'function campaignBattleSurvey','/* The active garrison')+
    span(enc,'function battleTerrainAt','function siegeCampaignReport')+
    '\nconst field=campaignBattleField();({field,terrain:battleTerrainAt(field.surveySite.x,field.surveySite.y,field.size,true)})',f);
  const {field,terrain}=copy(result);
  assert.ok(field.size>28);
  assert.equal(field.layout.filter(b=>!b.campCentre).length,6);
  assert.equal(field.layout.filter(b=>b.exposedStock).length,0);
  const center=field.surveySite,ctx={C:field.size/2,N:field.size,field,mkbL:(t,x,y,lv,loot)=>({t,x,y,lv,loot,max:100,hp:100})};
  const layout=copy(runInNewContext(span(siege,'function modeLayout','function endBattle')+'\nmodeLayout({...field,site:{x:72,y:72}})',ctx));
  for(const [i,st] of structures.entries()){
    const b=layout.find(b=>b.structureIndex===i);
    assert.ok(b,'missing structure '+i);
    assert.equal(b.x,Math.round(st.x)-center.x+ctx.C);assert.equal(b.y,Math.round(st.y)-center.y+ctx.C);
    assert.equal(b.worldX,st.x);assert.equal(b.worldY,st.y);assert.equal(b.worldKind,st.kind);
  }
  for(const st of campTents){
    const b=layout.find(b=>b.campTentKey===st.x+','+st.y);
    assert.equal(b.worldX,st.x);assert.equal(b.worldY,st.y);
    assert.equal(b.x,st.x-center.x+ctx.C);assert.equal(b.y,st.y-center.y+ctx.C);
  }
  assert.equal(terrain.size,field.size);assert.equal(terrain.surveyed,true);
  assert.equal(terrain.ter.length,field.size);
  assert.equal(terrain.ter[104-center.x+ctx.C][70-center.y+ctx.C],2);
  assert.equal(terrain.gtype[104-center.x+ctx.C][84-center.y+ctx.C],2);
  assert.equal(terrain.heights[104-center.x+ctx.C][70-center.y+ctx.C],104*.011+70*.005);
  assert.ok(terrain.decor.some(d=>d.kind==='palm'&&d.x===42-center.x+ctx.C));
});
test('exposed supplies are not fabricated civic buildings, empty stores remain empty',()=>{
  const src=span(enc,'function campaignBattleSurvey','/* The active garrison');
  let f=fixture([],[],20,100);
  let {layout}=copy(runInNewContext(src+'\ncampaignBattleField()',f));
  assert.equal(layout.filter(b=>['granary','pen'].includes(b.t)).length,2);
  assert.ok(layout.filter(b=>['granary','pen'].includes(b.t)).every(b=>b.exposedStock&&b.structureIndex===undefined));
  assert.notEqual(layout.find(b=>b.t==='granary').x+','+layout.find(b=>b.t==='granary').y,layout.find(b=>b.t==='pen').x+','+layout.find(b=>b.t==='pen').y);
  f=fixture([{kind:'granary',x:76,y:72}],[],0,0);
  layout=copy(runInNewContext(src+'\ncampaignBattleField()',f)).layout;
  assert.equal(layout.filter(b=>b.exposedStock).length,0);
  assert.equal(layout.find(b=>b.t==='granary').lootMax,0);
});
test('defensive settlement carries original world IDs and partial damage, never remaps exposed stocks or duplicates posts',()=>{
  const source=span(siege,'    const identity=b=>','    result.blurb =');
  const result=copy(runInNewContext(source+'\nresult',{
    result:{},s:{bl:[
      {t:'tent',campTentKey:'104,72',worldX:104,worldY:72,worldKind:'tent',hp:45,max:100,fire:1},
      {t:'pen',structureIndex:3,worldX:40,worldY:70,worldKind:'pen',hp:0,max:100,dead:true},
      {t:'tower',structureIndex:4,defenseIndex:4,worldX:108,worldY:72,worldKind:'tower',hp:55,max:100},
      {t:'granary',exposedStock:true,hp:0,max:100,dead:true}
    ]}
  }));
  assert.deepEqual(result.baseTentDamage,[{campTentKey:'104,72',worldX:104,worldY:72,kind:'tent',integrity:.45,destroyed:false}]);
  assert.deepEqual(result.buildingLosses,[{index:3,worldX:40,worldY:70,kind:'pen',integrity:0,destroyed:true}]);
  assert.deepEqual(result.defenses,[{index:4,worldX:108,worldY:72,kind:'tower',integrity:.55}]);
  assert.equal(result.burningTentSites[0].worldX,104);
});
test('far current-window posts stay on-field even with the camp near a corner; unloaded posts are identified as remote',()=>{
  const structures=[{kind:'tower',x:142,y:130,level:2},{kind:'tower',x:-15,y:70,level:2}];
  const f=fixture(structures,[{x:17,y:17}]);f.CAMP={x:12,y:12};
  const field=copy(runInNewContext(span(enc,'function campaignBattleSurvey','/* The active garrison')+'\ncampaignBattleField()',f));
  assert.equal(field.remotePosts,1);assert.ok(field.size<=144&&field.size>88);
  assert.equal(field.layout.filter(b=>b.t==='tower').length,1);
  const ctx={C:field.size/2,N:field.size,field,mkbL:(t,x,y,lv,loot)=>({t,x,y,lv,loot,max:100,hp:100})};
  const tiles=copy(runInNewContext(span(siege,'function modeLayout','function endBattle')+'\nmodeLayout({...field,site:{x:12,y:12}})',ctx));
  const post=tiles.find(b=>b.t==='tower'),camp=tiles.find(b=>b.campCentre);
  assert.equal(post.x-camp.x,130);assert.equal(post.y-camp.y,118);
  assert.equal(post.worldX,142);assert.ok(post.x<=field.size-2);
});
test('campaign settlement validates coordinates against stale indices and restores actual nonlethal damage only once',()=>{
  const correct={kind:'pen',x:104,y:72},unrelated={kind:'pen',x:13,y:10},tower={kind:'tower',x:140,y:124},tent={x:17,y:11};
  const ctx={CAMP:{x:12,y:12},structures:[unrelated,tower,correct],campTents:[tent],state:{},recorded:[],clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),defenseCondition:s=>s.integrity??1,markRebuild(){}};
  ctx.recordCampRepair=(st,integrity,options)=>ctx.recorded.push({x:st.x,y:st.y,integrity,base:options.base});
  const src=span(enc,'function applyRaidDefenseDamage','// Largest remainders');
  const report=copy(runInNewContext(src+`
    applyRaidDefenseDamage(
      [{index:0,worldX:140,worldY:124,kind:'tower',integrity:.4}],
      [{index:0,worldX:104,worldY:72,kind:'pen',integrity:.5},{index:0,worldX:30,worldY:90,kind:'pen',integrity:0,destroyed:true}],
      [],[{campTentKey:'17,11',worldX:17,worldY:11,kind:'tent',integrity:.65}],[])
  `,ctx));
  assert.equal(unrelated.integrity,undefined);
  assert.equal(correct.integrity,.5);assert.equal(tower.integrity,.4);assert.equal(tent.integrity,.65);
  assert.equal(report.buildingsDamaged,2);assert.equal(report.postsDamaged,1);
  assert.deepEqual(copy(ctx.recorded).map(r=>[r.x,r.y,r.integrity]),[[140,124,.4],[104,72,.5],[17,11,.65]]);
  runInNewContext(src+`
    applyRaidDefenseDamage(
      [{index:0,worldX:140,worldY:124,kind:'tower',integrity:.4}],
      [{index:0,worldX:104,worldY:72,kind:'pen',integrity:.5}],[],
      [{campTentKey:'17,11',worldX:17,worldY:11,kind:'tent',integrity:.65}],[])
  `,ctx);
  assert.equal(ctx.recorded.length,3,'reopening same settled damage cannot add another repair job');
});
