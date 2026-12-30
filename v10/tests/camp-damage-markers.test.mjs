import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/game/14-entities.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function campDamageMarkers()'),source.indexOf('function drawLabels()'));
test('dense damage markers cluster without losing any site or mixing up severity; separate sites remain separate',()=>{
  const c=vm.createContext({});vm.runInContext(code,c);
  const dense=Array.from({length:64},(_,i)=>({x:100+(i%8)*12,y:100+Math.floor(i/8)*12,kind:i<32?'destroyed':'damaged'}));
  const groups=c.clusterCampDamage(dense);
  assert.ok(groups.length<dense.length/2);
  assert.equal(groups.reduce((n,g)=>n+g.count,0),64);
  assert.equal(groups.reduce((n,g)=>n+g.destroyed,0),32);
  assert.equal(groups.reduce((n,g)=>n+g.damaged,0),32);
  assert.equal(c.clusterCampDamage([{x:0,y:0,kind:'destroyed'},{x:100,y:100,kind:'burning'}]).length,2);
});
test('inspection displays only persistent outstanding sites, not already repaired historic damage',()=>{
  const calls=[],pending=[{x:20,y:20,kind:'destroyed'},{x:21,y:20,kind:'damaged'}];
  const state={inspectRaidDamage:true,player:{x:20,y:20},lastRaidReceipt:{damage:{camp:{x:20,y:20},markers:[{x:20,y:20,kind:'destroyed'},{x:25,y:25,kind:'destroyed'}]}}};
  const c=vm.createContext({state,CAMP:{x:20,y:20},campRepairMarkers:()=>pending,W:500,H:400,W2S:(x,y)=>({x:x*5,y:y*5,z:0}),g:{save(){},restore(){},measureText:s=>({width:s.length*6}),fillRect(...a){calls.push(['rect',...a])},strokeRect(){},fillText(s){calls.push(['text',s])}}});
  vm.runInContext(code,c);assert.equal(c.campDamageMarkers().length,2);
  c.drawCampDamageMarkers();
  assert.deepEqual(calls.filter(p=>p[0]==='text'),[['text','× 2']]);
  state.inspectRaidDamage=false;calls.length=0;c.drawCampDamageMarkers();assert.deepEqual(calls,[]);
});
