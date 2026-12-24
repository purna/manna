import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = name => fs.readFileSync(new URL('../js/game/'+name+'.js', import.meta.url),'utf8');
function section(name, a, b){
  const s=src(name), start=s.indexOf(a), end=s.indexOf(b,start+1);
  assert.ok(start>=0 && end>start);
  return s.slice(start,end);
}
function context(){
  const ctx=vm.createContext({state:{},Math});
  vm.runInContext(src('00-story-data')+src('00-story-core')+
    section('04-state','function journeyEventReady','function stationAvailable'),ctx);
  return ctx;
}
test('sanctuary and priesthood unlock on acknowledgement, including legacy saves and trials',()=>{
 const c=context(), run=s=>vm.runInContext(s,c);
 const day=d=>run('state = {day:'+d+',story:MannaStory.hydrate(null,'+d+')}');
 day(1); assert.equal(run('sanctuaryVisualStage()'),'assembly');
 day(36); assert.equal(run('sanctuaryVisualStage()'),'assembly');
 run("state.story.completed['tabernacle-instructions']={acknowledged:true}");
 assert.equal(run('sanctuaryVisualStage()'),'preparation');
 day(85); assert.equal(run('sanctuaryVisualStage()'),'preparation');
 run("state.story.completed['tabernacle-raised']={acknowledged:false}");
 assert.equal(run('sanctuaryReady()'),false);
 run("state.story.completed['tabernacle-raised'].acknowledged=true");
 assert.equal(run('sanctuaryVisualStage()'),'raised');
 assert.equal(run('priesthoodReady()'),false);
 day(86); assert.equal(run('sanctuaryReady()'),true);assert.equal(run('priesthoodReady()'),false);
 run("state.story.completed.priesthood={acknowledged:true}");
 assert.equal(run('priesthoodReady()'),true);
 day(87);assert.equal(run('priesthoodReady()'),true);
 day(1);run("state.story.completed['tabernacle-raised']={acknowledged:true}");
 assert.equal(run('sanctuaryReady()'),false);
 run('state.trial={id:"standalone"}');assert.equal(run('priesthoodReady()'),true);
});
test('real camp rendering pass mounts only plain shelter before completion, then constructs sanctuary',()=>{
 const c=context(), mounts=[],boxes=[];
 Object.assign(c,{
  smoke:[],tabLabel:null,builtSanctuaryStage:null,
  T3:{children:[],add(x){this.children.push(x);}},
  box(...args){boxes.push(args);}, 
  window:{MannaModels:{mount(t,key){mounts.push(key);}}},
  tbRect:()=>({x0:0,z0:0}),WT:x=>x,TBSIZE:{w:8,l:5},WOOD:1,WOOD2:2,
  GROUND_Y:0,PI:Math.PI,yo:()=>0,gB:1,gP:2,gC:3,gS:4,MG:x=>x,
  THREE:{Mesh:class{position={set(){}}},MeshBasicMaterial:class{}}
 });
 vm.runInContext(section('13-draw','function buildCampCentre','function build(){'), c);
 function stage(s){mounts.length=0;boxes.length=0;c.buildCampCentre(s);}
 stage('assembly');assert.deepEqual(mounts,['shelter']);assert.equal(c.smoke.length,0);assert.equal(c.tabLabel.text,'CAMP ASSEMBLY');
 const assemblyBoxes=boxes.length;
 stage('preparation');assert.deepEqual(mounts,['shelter']);assert.ok(boxes.length>assemblyBoxes);assert.equal(c.smoke.length,0);
 stage('raised');assert.deepEqual(mounts,['clothFence','tabernacle']);assert.equal(c.smoke.length,5);assert.equal(c.tabLabel.text,'THE TABERNACLE');
 stage('assembly');assert.equal(c.smoke.length,0);assert.deepEqual(mounts,['shelter']);
 assert.match(src('14-entities'),/gridDirty \|\| builtSanctuaryStage !== sanctuaryVisualStage\(\)/);
});
test('blessing action cannot apply before priesthood; secular provisions still work',()=>{
 const c=context(); Object.assign(c,{clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),say(){},t:s=>s,playSfx(){},updateHud(){},renderTribeStats(){}});
 vm.runInContext(section('05-havens','function aidTribe','/* Representatives'),c);
 c.state={day:1,story:{completed:{}},tribeStats:{Levi:{unrest:50,goodwill:0}},manna:10,faith:50};
 c.aidTribe('Levi','blessing');assert.equal(c.state.faith,50);assert.equal(c.state.tribeStats.Levi.unrest,50);
 c.aidTribe('Levi','provisions');assert.equal(c.state.manna,5);assert.equal(c.state.tribeStats.Levi.unrest,40);
 c.state.day=86;c.state.story.completed={'tabernacle-raised':{acknowledged:true},priesthood:{acknowledged:false}};
 c.aidTribe('Levi','blessing');assert.equal(c.state.faith,50);
 c.state.story.completed.priesthood.acknowledged=true;
 c.aidTribe('Levi','blessing');assert.equal(c.state.faith,51);assert.equal(c.state.tribeStats.Levi.unrest,28);assert.equal(c.state.tribeStats.Levi.goodwill,3);
 c.aidTribe('Levi','blessing');assert.equal(c.state.faith,51);
 assert.match(src('05-havens'),/priesthoodReady\(\) \? `<button[^\n]+data-aid="blessing"/);
});
