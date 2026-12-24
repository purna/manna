import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../js/siege.js', import.meta.url), 'utf8');
const simulation = source.slice(source.indexOf('/* ---------- simulation ---------- */'), source.indexOf('/* end() supplied by the campaign adapter */'));

test('an advancing archer routes around a cliff toward an off-centre objective', () => {
  const squad = { side:'A', t:'archer', x:0.5, y:2.5, hp:30, max:30, adv:true, ac:0 };
  const objective = { t:'palace', x:2, y:2, hp:1000, max:1000, loot:0 };
  const G = { city:0 };
  runInNewContext(simulation + `
    CUR = {
      gtype: Array.from({length:N}, () => Array(N).fill(0)),
      ter: Array.from({length:N}, () => Array(N).fill(0))
    };
    CUR.ter[1][2] = 3;
    newSim([objective], [squad], 'attack', 0);
    G.sim.go = true;
    for(let i=0;i<120;i++) step(.025);
  `, {
    G, squad, objective, C:3, N:5, PI:Math.PI, BATTLE_LIMIT:240,replay:null,battleFrames:[],battleIds:new WeakMap(),nextBattleId:1,
    hgAt:() => 0, S:{ palace:{ blk:1 } },
    T:{ archer:{ sp:1.6, r:1, d:1 } }, BM:{ archer:1 }, nn:() => 1
  });
  assert.equal(G.sim.pf[objective.x + objective.y*5], 0);
  assert.ok(squad.x > 1.5, 'squad travels around the cliff');
  assert.ok(objective.hp < 1000, 'archer reaches firing range and attacks');
});

test('battle render loop can translate the wind and render its first frame', () => {
  const loop = source.slice(source.indexOf('function loop(){'),source.indexOf('function rng(s)'));
  const elements = new Map();
  const $ = id => { if (!elements.has(id)) elements.set(id,{style:{},textContent:'',setAttribute(){}}); return elements.get(id); };
  let rendered=0, queued=0;
  runInNewContext(loop+';loop();', {
    $, running:true,raf:0,replay:null, WIND:[0,0],WINDV:[1,0],WS:1,yaw:0,PI:Math.PI,G:{sim:null,spd:1,hov:null,sel:null},
    t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??''),clk:{getDelta:()=>.01,elapsedTime:3},
    slowT:0,slow:1,gt:0,userMoved:0,toastT:1,acc:0,step(){},cam(){},syncB(){},syncQ(n){assert.equal(n,3)},animFx(){},
    rngF:[],rngL:[],hovM:{},zone:{},deployHover:{},selM:{},arrM:[],dsp:[],updateBattleHud(){},updateDeploymentGuide(){},positionDeploymentNotices(){},R:{domElement:{style:{}},render(){rendered++}},SC:{},CAM:{},requestAnimationFrame(){queued++;return 1}
  });
  assert.equal(rendered,1);assert.equal(queued,1);
  assert.equal($('wdt').textContent,'Wind: moderate');
});

test('deployment guide uses exactly the underlying entry, occupancy and reserve validation',()=>{
  const code=source.slice(source.indexOf('const okTile='),source.indexOf('function conformDeploymentMesh'));
  const N=28, C=14, G={mps:100,sim:{mode:'attack',over:false,pf:Array(N*N).fill(0),bl:[],sq:[],res:100,hostSent:0}};
  const ctx={N,C,G,opts:{muster:{total:200}},inG:(x,y)=>x>=0&&y>=0&&x<N&&y<N,
    cellOK:(x,y)=>!(x===0&&y===1),reachOK:(x,y)=>!(x===0&&y===2),
    CUR:{occ:Array.from({length:N},()=>Array(N).fill(false))},attackEntry:(x,y)=>Math.min(x,y,N-1-x,N-1-y)<3,
    t:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]??'')};
  ctx.CUR.occ[0][3]=true;G.sim.bl.push({x:0,y:4});G.sim.sq.push({x:.5,y:5.5,hp:100});
  const result=runInNewContext(code+`
   const first=[0,1,2,3,4,5,6].map(y=>okTile(0,y));
   const centre=okTile(14,14),enough=deploymentBudgetIssue(G.sim,{c:80});
   G.sim.res=71;const budget=deploymentBudgetIssue(G.sim,{c:80});
   G.sim.res=100;G.sim.hostSent=200;const committed=deploymentBudgetIssue(G.sim,{c:80});
   ({first,centre,enough,budget,committed})
  `,ctx);
  assert.deepEqual(Array.from(result.first),[true,false,false,false,false,false,true]);
  assert.equal(result.centre,false);assert.equal(result.enough,'');
  assert.match(result.budget,/Not enough army budget/);assert.match(result.committed,/All committed fighting men/);
});
