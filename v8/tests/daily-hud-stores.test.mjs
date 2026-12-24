import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Gathered Today displays gross collection separately from live, unspent camp stores',()=>{
  const hud=read('js/game/15-hud.js');
  const render=hud.slice(hud.indexOf('function renderDailyHud(){'),hud.indexOf('function updateHud(force)'));
  assert.ok(render);
  const label={dataset:{},textContent:''};
  const els=new Map();
  const $=id=>{if(!els.has(id))els.set(id,{textContent:'',hidden:false,previousElementSibling:label,classList:{toggle(){}}});return els.get(id)};
  const state={manna:31,campWater:22,wood:18,stone:7,trial:false,dayTracking:{manna:7,water:8,wood:9,stone:10}};
  const ctx=vm.createContext({$,state,mannaEnabled:()=>false,foodLabel:()=> 'Provisions',t:(k,v={})=>k.replace('{n}',v.n),dailyCrewReadings:()=>Object.fromEntries(['manna','water','wood','stone'].map((k,i)=>[k,{gathered:i+1,count:1,confirmed:true,status:'Collected',next:false}]))});
  vm.runInContext(render+'\nrenderDailyHud()',ctx);
  const snapshot=()=>['Manna','Water','Wood','Stone'].map(k=>[$('dh'+k).textContent,$('dh'+k+'Store').textContent]);
  assert.deepEqual(snapshot(),[[1,31],[2,22],[3,18],[4,7]]);
  assert.equal(label.textContent,'Provisions');
  // A dusk deduction and a building expenditure reduce live stores, not
  // the day's collection counters. Drawing the HUD never spends resources.
  state.manna-=3;state.campWater-=4;state.wood-=6;
  vm.runInContext('renderDailyHud()',ctx);
  assert.deepEqual(snapshot(),[[1,28],[2,18],[3,12],[4,7]]);
  assert.deepEqual([state.manna,state.campWater,state.wood,state.stone],[28,18,12,7]);
  state.trial=true;ctx.mannaEnabled=()=>true;ctx.foodLabel=()=> 'Manna';
  vm.runInContext('renderDailyHud()',ctx);
  assert.deepEqual(snapshot(),[[7,28],[8,18],[9,12],[10,7]]);
  assert.equal(label.dataset.i18n,'Manna');
});
test('daily stock and gathered counts have separate column descriptions and translated headings',()=>{
  const html=read('index.html');
  for(const k of ['Manna','Water','Wood','Stone']){
    assert.match(html,new RegExp('id="dh'+k+'" aria-describedby="dhTodayHead"'));
    assert.match(html,new RegExp('id="dh'+k+'Store" class="dh-stock" aria-describedby="dhStoreHead"'));
  }
  for(const lang of ['en','es','he','ar']){
    const hud=JSON.parse(read('locales/'+lang+'/hud.json'));
    for(const key of ['Gathered today and camp stores','In store'])assert.ok(hud[key],lang+key);
  }
  assert.match(read('css/base.css'),/#hudPanel\.is-min\s*~\s*#dailyHud\{display:none\}/);
});
