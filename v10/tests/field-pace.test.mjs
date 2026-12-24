import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/game/18-loop.js',import.meta.url),'utf8');
const fn=source.slice(source.indexOf('function advanceFieldFrame('),source.indexOf('function frame(ts)'));
function harness({mode='playing',speed=8,health=100,raid=false,stop=false,planning=false}={}){
  const context={state:{mode,speed,health,hunger:100,hydration:100,campFed:true,duskDone:false},raiders:[],musterState:null,campPlanningPaused:()=>planning,calls:[],messages:[],t:x=>x};
  context.update=step=>{context.calls.push(step*context.state.speed);if(raid)context.raiders.push({});if(stop)context.state.mode='event'};
  context.setSpeed=s=>context.state.speed=s;context.say=m=>context.messages.push(m);
  vm.runInNewContext(fn+'\nadvanceFieldFrame(.05)',context);
  return context;
}
test('eight times pace advances genuine simulation through safe-sized steps',()=>{
 const h=harness();assert.equal(h.calls.length,2);assert.ok(h.calls.every(x=>x<=.2+1e-9));assert.ok(Math.abs(h.calls.reduce((a,b)=>a+b,0)-.4)<1e-9);
});
test('pace stops immediately for a modal, raid or paused camp plan',()=>{
 assert.equal(harness({stop:true}).calls.length,1);assert.equal(harness({raid:true}).calls.length,1);
 assert.equal(harness({mode:'roles'}).calls.length,0);assert.equal(harness({planning:true}).calls.length,0);
});
test('critical wellbeing drops fast pace back to normal',()=>{
 const h=harness({health:30});assert.equal(h.state.speed,1);assert.equal(h.calls.length,1);assert.equal(h.messages.length,1);
});
test('food HUD finds the outer label after RTL numeric isolation',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const hud=fs.readFileSync(new URL('../js/game/15-hud.js',import.meta.url),'utf8');
 assert.match(html,/hud-mana-count[^>]*>.*<bdi dir="ltr"><b id="hudManna"/);
 assert.match(hud,/hudManna'\)\.closest\('\.hud-mana-count'\)/);
});
