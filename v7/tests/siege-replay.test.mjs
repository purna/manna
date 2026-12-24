import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../js/siege.js',import.meta.url),'utf8');
const span=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
test('recording captures independent scalar and vector snapshots, never live path/cargo references',()=>{
 const result=runInNewContext(span('function replayId','function newSim')+`
 const b={t:'tower',id:'legacy-id',hp:10,fo:[1,0]},q={t:'spear',x:2,y:4,hp:10,of:new Float32Array(784),cargo:[{site:b}]};
 const s={t:0,go:true,bl:[b],sq:[q],arr:[{a:[1,2,3],b:[2,3,4],l:.5,m:.5}],dust:[],log:['initial'],res:50};
 captureBattleFrame(s);q.x=4;b.hp=7;b.fo[0]=0;s.t=.1;captureBattleFrame(s);
 s.t=.2;captureBattleFrame(s);s.t=.23;captureBattleFrame(s,true);
 ({frames:battleFrames})
 `,{battleFrames:[],battleIds:new WeakMap(),nextBattleId:1,replay:null,WA:.4,WS:1});
 const f=result.frames;
 assert.equal(f.length,3);
 assert.equal(f[0].sq[0].x,2);assert.equal(f[1].sq[0].x,4);assert.equal(f[0].bl[0].hp,10);
 assert.equal(f[0].bl[0].fo[0],1);assert.equal(f[0].bl[0].id,f[2].bl[0].id);
 assert.equal(typeof f[0].bl[0].id,'number');assert.equal(f[0].sq[0].of,undefined);
 assert.equal(f[0].sq[0].cargo,undefined);assert.equal(f[0].arr[0].a[2],3);
});
test('replay interpolation operates on separate rendering objects and leaves captured history untouched',()=>{
 const frames=[{t:0,bl:[{id:1,t:'tower',hp:100}],sq:[{id:2,x:0,y:1,hp:100}],arr:[],dust:[],log:['start'],wind:[0,1],res:50},{t:1,bl:[{id:1,t:'tower',hp:50}],sq:[{id:2,x:4,y:3,hp:80}],arr:[],dust:[],log:['last'],wind:[.8,.9],res:40}];
 const state={scene:{bl:[],sq:[],fl:[]},record:{playing:true,index:0,buildings:new Map(),squads:new Map()}};
 const out=runInNewContext(span('function replayFields','function captureBattleFrame')+span('function applyReplayFrame','function startBattleReplay')+`
 applyReplayFrame(.5);const midpoint={...G.sim.sq[0]};applyReplayFrame(1);const end={...G.sim.sq[0]};G.sim.bl[0].hp=0;
 ({midpoint,end,log:G.sim.log})
 `,{replay:state.record,G:{sim:state.scene},battleFrames:frames,WA:0,WS:1,WINDV:[0,0]});
 assert.equal(out.midpoint.x,2);assert.equal(out.midpoint.y,2);assert.equal(out.midpoint.hp,90);
 assert.equal(out.end.x,4);assert.equal(out.end.hp,80);assert.equal(frames[1].bl[0].hp,50);
 assert.equal(frames[0].sq[0].x,0);assert.equal(out.log[0],'last');
});
test('completed replay retains the original outcome and has navigation, not deployment actions',()=>{
 assert.match(src,/G\.sim=\{mode:original\.mode,over:true,go:false,paused:false,result:original\.result/);
 assert.match(src,/if\(replay\)\{res=replay\.original\.result;returnToBattleResults\(\);\}/);
 assert.match(src,/if\(!s\|\|replay\|\|s\.over\|\|!s\.go\|\|s\.paused\)return/);
 assert.match(src,/function act\(\[fx,fy\],erase\)\{if\(replay\)return/);
 assert.match(src,/min-width:var\(--sg-circle\);min-height:var\(--sg-circle\)/);
 for(const lang of ['en','es','he','ar']){
  const locale=JSON.parse(readFileSync(new URL('../locales/'+lang+'/siege.json',import.meta.url),'utf8'));
  for(const key of ['Battle replay','Replay battle','Restart replay','Focus action','Return to results','Replay timeline'])assert.ok(locale[key]);
 }
});
