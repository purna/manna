import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const s=fs.readFileSync(new URL('../js/game/25-journey-touch.js',import.meta.url),'utf8');
const P=vm.runInNewContext(s.slice(0,s.indexOf('let journeyTouchMode'))+'\nJourneyPath');
const grid=(obstacles=[],heights={})=>{
  const bad=new Set(obstacles.map(x=>x.join(',')));
  const walk=(x,y)=>x>=1&&x<11&&y>=1&&y<11&&!bad.has(Math.floor(x)+','+Math.floor(y));
  const h=p=>heights[Math.floor(p.x)+','+Math.floor(p.y)]||0;
  return {size:12,walk,canMove:(a,x,y)=>walk(x,y)&&Math.abs(h(a)-h({x,y}))<2};
};
const from={x:2.5,y:5.5},to={x:8.5,y:5.5};
test('open ground routes directly',()=>{const p=P.find(from,to,grid());assert.deepEqual(JSON.parse(JSON.stringify(p)),[to])});
test('route goes around water wall and never crosses inaccessible ground',()=>{
 const g=grid([[5,3],[5,4],[5,5],[5,6],[5,7]]);
 const path=P.find(from,to,g);assert.ok(path.length>1);assert.ok(path.every((p,i)=>P.segment(path[i-1]||from,p,g.canMove)));
});
test('unreachable destination and blocked terrain fail without movement',()=>{
 const g=grid(Array.from({length:10},(_,i)=>[5,i+1]));assert.equal(P.find(from,to,g),null);
 assert.equal(P.find(from,{x:5.5,y:5.5},g),null);
});
test('route approaches a blocked interactable only within its allowed radius',()=>{
 const g=grid([[8,5]]),path=P.find(from,to,{...g,radius:1.5});assert.ok(path);
 const p=path.at(-1);assert.ok(g.walk(p.x,p.y)&&Math.hypot(p.x-to.x,p.y-to.y)<=1.5);
});
test('corner cutting and cliffs are rejected by direct segment checks',()=>{
 const g=grid([[3,2],[2,3]]);assert.equal(P.segment({x:2.5,y:2.5},{x:3.5,y:3.5},g.canMove),false);
 const cliff=grid([],{'3,2':2});assert.equal(P.segment({x:2.5,y:2.5},{x:3.5,y:2.5},cliff.canMove),false);
});
