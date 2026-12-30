import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/game/05-havens.js',import.meta.url),'utf8');
function setup(){
  const nodes=new Map(), make=()=>({hidden:true,innerHTML:'',scrollTop:100,classList:{toggle(){}},setAttribute(){},focus(){},querySelector(){return make()}});
  const c=vm.createContext({
    state:{mode:'about',day:1,manna:10,faith:99,tribeStats:{Reuben:{silver:24,livestock:5,goodwill:9,unrest:5},Benjamin:{silver:4,livestock:5,goodwill:10,unrest:0}}},
    people:[{name:'A',tribe:'Reuben',trait:'faithful'}],
    TRIBES:[{name:'Reuben'},{name:'Benjamin'}],TRAITS:{ordinary:{label:'Ordinary'},faithful:{label:'Faithful'}},
    HEBREW_NAMES:['A','B'],CAMP:{x:0,y:0},
    clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),t:(s,v)=>Object.entries(v||{}).reduce((r,[k,val])=>r.replaceAll('{'+k+'}',val),s),foodSentence:(m,p)=>p,priesthoodReady:()=>c.state.day>=86,
    say(){},playSfx(){},updateHud(){},renderTribeStats(){},escapeHtml:s=>String(s),saveGame(){c.saved=(c.saved||0)+1},
    $:id=>{if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)}
  });
  vm.runInContext(source.slice(source.indexOf('let activeAboutTab'),source.indexOf('function renderTribeStats')),c);
  return c;
}
test('selected tribe only: preview and cancellation do not spend or affect another tribe',()=>{
  const c=setup();c.selectAboutTab('tribe-0');c.showTribeAction('Benjamin','provisions');
  assert.equal(c.state.manna,10);assert.ok(c.$('tribeActionReview').hidden);
  c.showTribeAction('Reuben','provisions');assert.match(c.$('tribeActionReview').innerHTML,/10 → 5/);
  c.clearTribeAction();c.finishTribeAction();assert.equal(c.state.manna,10);assert.equal(c.saved,undefined);
  c.showTribeAction('Reuben','provisions');c.selectAboutTab('tribe-1');c.finishTribeAction();assert.equal(c.state.manna,10);
  assert.equal(c.$('aboutHeading').textContent,'Tribe of Benjamin');
});
test('confirmed aid shows exact capped outcomes and settles once',()=>{
  const c=setup();c.selectAboutTab('tribe-0');c.showTribeAction('Reuben','provisions');c.finishTribeAction();
  assert.equal(c.state.manna,5);assert.equal(c.state.tribeStats.Reuben.unrest,0);assert.equal(c.state.tribeStats.Reuben.goodwill,10);
  assert.equal(c.state.tribeStats.Benjamin.silver,4);assert.equal(c.saved,1);assert.match(c.$('tribeActionReview').innerHTML,/Action completed for Reuben/);
  c.finishTribeAction();assert.equal(c.state.manna,5);assert.equal(c.saved,1);
  c.showTribeAction('Reuben','flocks');c.finishTribeAction();assert.equal(c.state.tribeStats.Reuben.silver,12);assert.equal(c.state.tribeStats.Reuben.livestock,7);
  c.selectAboutTab('tribe-1');assert.equal(c.tribeActionPlan('Benjamin','flocks'),null);
});
test('blessing gate, representative effects and insufficient treasury',()=>{
  const c=setup();c.selectAboutTab('tribe-0');
  assert.equal(c.tribeActionPlan('Reuben','blessing'),null);c.state.day=86;
  c.showTribeAction('Reuben','blessing');c.finishTribeAction();assert.equal(c.state.faith,100);assert.equal(c.tribeActionPlan('Benjamin','blessing'),null);
  c.showTribeAction('Reuben','recall','A');assert.match(c.$('tribeActionReview').innerHTML,/0% → 2%/);c.finishTribeAction();
  assert.equal(c.people.length,0);assert.equal(c.state.tribeStats.Reuben.unrest,2);
  c.showTribeAction('Reuben','summon');c.finishTribeAction();assert.equal(c.people.length,1);assert.equal(c.state.tribeStats.Reuben.silver,18);
  assert.match(c.$('tribeActionReview').innerHTML,/joined the camp/);
  assert.match(c.$('tribeActionReview').innerHTML,/class="notice-close"/);
  assert.doesNotMatch(c.$('tribeActionReview').innerHTML,/tribe-action-buttons|>Dismiss</);
  assert.doesNotMatch(c.$('tribeActionReview').innerHTML,/Disposition:|Attitude:/);
  assert.equal(c.tribeActionPlan('Benjamin','summon'),null);
});
test('both locales include complete treasury, confirmation, and receipt strings',()=>{
  const en=JSON.parse(fs.readFileSync(new URL('../locales/en/havens.json',import.meta.url)));
  const es=JSON.parse(fs.readFileSync(new URL('../locales/es/havens.json',import.meta.url)));
  for(const key of ['Tribe of {tribe}','Treasury of {tribe}: {n} silver (Egypt’s spoils and raid shares)','Confirm action','Action completed for {tribe}']){
    assert.equal(en[key],key);assert.notEqual(es[key],key);assert.ok(es[key]);
  }
  assert.match(es['Treasury of {tribe}: {n} silver (Egypt’s spoils and raid shares)'],/Tesoro de \{tribe\}/);
});
