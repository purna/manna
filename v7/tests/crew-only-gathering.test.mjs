import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {parse} from 'acorn';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function declaration(file,name){
  const source=read(file);
  const n=parse(source,{ecmaVersion:'latest'}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);
  assert.ok(n,'function '+name);
  return source.slice(n.start,n.end);
}
test('campaign personal collection is blocked even when an old gathering tool is armed',()=>{
  const state={trial:null,mode:'playing',wood:6,stone:8,manna:10,buildMode:null,player:{x:2,y:2}};
  const wood={wood:7,x:2,y:2},stone={stone:9,x:2,y:2},manna=[{x:2,y:2}],felled=new Set(),notices=[];
  const ctx=createContext({state,wood,stone,manna,felled,mannaEnabled:()=>true,t:x=>x,say:x=>notices.push(x),cancelBuild:()=>{state.buildMode=null}});
  const gameplay='js/game/09-gameplay.js',muster='js/game/10-muster.js';
  for(const name of ['updateManna','gatherWood','gatherStone'])runInContext(declaration(gameplay,name),ctx);
  for(const name of ['fellTree','startBuild','placeStructure'])runInContext(declaration(muster,name),ctx);
  ctx.updateManna(1);ctx.gatherWood(wood);ctx.gatherStone(stone);ctx.fellTree(2,2);
  for(const tool of ['fell','rock']){
    ctx.startBuild(tool);assert.equal(state.buildMode,null);
    state.buildMode=tool;assert.equal(ctx.placeStructure(2,2),true);assert.equal(state.buildMode,null);
  }
  assert.deepEqual([state.wood,state.stone,state.manna],[6,8,10]);
  assert.equal(wood.wood,7);assert.equal(stone.stone,9);assert.equal(manna.length,1);assert.equal(felled.size,0);
  assert.ok(notices.some(n=>n.includes('Assign wood crews')));assert.ok(notices.some(n=>n.includes('Assign stone crews')));
});
test('build workshop provides Assign work, not direct gathering buttons',()=>{
  const html=read('index.html');
  assert.match(html,/id="campRoles"[^>]*data-i18n="Assign work"/);
  assert.doesNotMatch(html,/data-camp-gather/);
});
