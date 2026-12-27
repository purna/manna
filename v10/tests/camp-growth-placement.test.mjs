import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {parse} from 'acorn';

const read=file=>readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8');
function sourceDeclaration(file,name){
  const source=read(file);
  const node=parse(source,{ecmaVersion:'latest'}).body.find(n=>
    (n.type==='FunctionDeclaration'&&n.id.name===name)||
    (n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name===name)));
  assert.ok(node,name);
  return source.slice(node.start,node.end);
}
function fixture(coastal){
  const N=96,CAMP={x:48,y:48},grid=v=>Array.from({length:N},()=>Array(N).fill(v));
  let rebuilds=0;
  const ctx=createContext({
    N,CAMP,CAMP_RADIUS:11,state:{trial:null,tribeStats:{},wood:6,stone:3,wool:2},
    FIREP:{x:51,y:52},campTents:[],structures:[],decor:[{x:51,y:52},{x:52.45,y:39.6}],
    woodNodes:[{x:57.2,y:55.8}],rockNodes:[{x:42.7,y:48.1}],
    gtype:grid(0),ter:grid(0),sinaiG:grid(0),dune:grid(-1),kind:grid(0),K_PEN:5,
    STATIONS:[{x:58,y:43}],
    tabernaclePad:()=>((x,y)=>Math.max(Math.abs(x-48),Math.abs(y-48))<=3),
    inMap:(x,y)=>x>=0&&y>=0&&x<N&&y<N,
    markRebuild(){rebuilds++;},
  });
  if(coastal){
    // A coast, rocky ridge, and dune field break up the available pitches.
    // Use the real placementGroundSafe footprint rules on each cell.
    for(let x=0;x<44;x++)for(let y=0;y<N;y++)ctx.gtype[x][y]=2;
    for(let x=62;x<70;x++)for(let y=34;y<47;y++)ctx.ter[x][y]=2;
    for(let x=53;x<58;x++)for(let y=60;y<67;y++)ctx.dune[x][y]=1;
  }
  const boot='01-boot-core.js',world='03-world.js';
  for(const name of ['TRIBES','QUARTER_DIRS','seedTribeStats','campPopulationRatio'])
    runInContext(sourceDeclaration(boot,name),ctx);
  for(const name of ['placementGroundSafe','campAutoPlacementRadius','planStartingTents','tribeCampBuildingTargets','syncTribalCampBuildings'])
    runInContext(sourceDeclaration(world,name),ctx);
  ctx.state.tribeStats=runInContext('seedTribeStats()',ctx);
  const initial=structuredClone(ctx.state.tribeStats),tribes=runInContext('TRIBES',ctx);
  const safe=(x,y)=>ctx.placementGroundSafe(x,y,.65)&&!ctx.tabernaclePad()(x,y)&&
    ctx.ter[x][y]===0&&ctx.STATIONS.every(s=>Math.hypot(s.x-x,s.y-y)>=2.4)&&
    [...ctx.structures,...ctx.decor,...ctx.woodNodes,...ctx.rockNodes].every(s=>Math.hypot(s.x-x,s.y-y)>=1);
  ctx.syncTribalCampBuildings({pensOnly:true});
  ctx.campTents=ctx.planStartingTents(safe);
  ctx.syncTribalCampBuildings();
  function grow(ratio){
    for(const tr of tribes){
      const row=ctx.state.tribeStats[tr.name];
      row.population=Math.round(initial[tr.name].population*ratio);
      row.livestock=Math.round(initial[tr.name].livestock*ratio);
    }
    ctx.syncTribalCampBuildings();
  }
  const tents=()=>[...ctx.campTents,...ctx.structures.filter(s=>s.kind==='tent')];
  const buildings=()=>[...tents(),...ctx.structures.filter(s=>s.kind==='pen')];
  function assertPlaced(){
    const all=buildings(),keys=all.map(p=>p.x+','+p.y);
    assert.equal(new Set(keys).size,keys.length,'no overlapping centers');
    for(const s of all){
      assert.ok(ctx.placementGroundSafe(s.x,s.y,.65),`unsafe pitch ${s.x},${s.y}`);
      assert.equal(ctx.ter[s.x][s.y],0);
      assert.ok(!ctx.tabernaclePad()(s.x,s.y));
      assert.ok(ctx.STATIONS.every(st=>Math.hypot(st.x-s.x,st.y-s.y)>=2.4));
      assert.ok([...ctx.decor,...ctx.woodNodes,...ctx.rockNodes].every(st=>Math.hypot(st.x-s.x,st.y-s.y)>=1));
    }
    for(const tr of tribes){
      const targets=ctx.tribeCampBuildingTargets(tr,ctx.state.tribeStats[tr.name]);
      assert.equal(tents().filter(s=>s.tribe===tr.name).length,targets.tent);
      assert.equal(ctx.structures.filter(s=>s.kind==='pen'&&s.tribe===tr.name).length,targets.pen);
    }
    assert.deepEqual([ctx.state.wood,ctx.state.stone,ctx.state.wool],[6,3,2]);
  }
  return {ctx,tribes,initial,grow,tents,assertPlaced,rebuilds:()=>rebuilds};
}
for(const coastal of [false,true]){
  test(`healthy annual tent growth reaches all target pitches on ${coastal?'constrained coastal':'open level'} terrain`,t=>{
    const f=fixture(coastal),populationAt={1:625550,10:723329,20:849235,40:1170615};
    let last=0;const milestones=[];
    for(let year=1;year<=40;year++){
      // Interpolate the completed favourable campaign's aggregate population
      // checkpoints. This is a controlled placement fixture, not a claim
      // about the exact historic census or an interactive campaign.
      let pop=populationAt[year];
      if(!pop){
        const years=Object.keys(populationAt).map(Number).sort((a,b)=>a-b);
        const upper=years.find(y=>y>year),lower=years[years.indexOf(upper)-1];
        pop=populationAt[lower]+(populationAt[upper]-populationAt[lower])*(year-lower)/(upper-lower);
      }
      f.grow(pop/populationAt[1]);f.assertPlaced();
      const live=f.tents(),count=live.length;
      assert.ok(count>last,`Year ${year} must add pitches in this healthy growth scenario`);
      last=count;
      if(populationAt[year])milestones.push({year,population:pop,tents:count,
        maxRadius:+Math.max(...live.map(p=>Math.hypot(p.x-48,p.y-48))).toFixed(2),
        old28x28Crop:live.filter(p=>p.x-48>=-13&&p.x-48<=12&&p.y-48>=-13&&p.y-48<=12).length});
      assert.equal(f.ctx.syncTribalCampBuildings(),false,'stable layout');
    }
    assert.equal(milestones[0].tents,120);
    assert.ok(milestones.at(-1).tents>=220&&milestones.at(-1).tents<=230);
    assert.ok(milestones.at(-1).maxRadius>milestones[0].maxRadius);
    t.diagnostic(JSON.stringify(milestones));
  });
}
test('a destroyed tent leaves a deficit and reserves its pitch until repaired by a recovery crew',()=>{
  const f=fixture(true),{ctx}=f;
  const victim=ctx.campTents[0],damage=[{kind:'tent',tribe:victim.tribe,x:victim.x,y:victim.y}];
  ctx.campTents=ctx.campTents.filter(s=>s!==victim);
  ctx.campRepairDeficit=(kind,tribe)=>damage.filter(j=>j.kind===kind&&j.tribe===tribe).length;
  ctx.campRepairReservedSites=()=>damage;
  assert.equal(ctx.syncTribalCampBuildings(),false);
  assert.equal(f.tents().length,119);
  f.grow(1.25);
  const wanted=f.tribes.reduce((n,tr)=>n+ctx.tribeCampBuildingTargets(tr,ctx.state.tribeStats[tr.name]).tent,0);
  assert.equal(f.tents().length,wanted-1);
  assert.ok([...f.tents(),...ctx.structures].every(s=>s.x!==victim.x||s.y!==victim.y));
  // The recovery flow removes the debt at the same time as it restores the
  // building; daily civic growth must not add a second replacement.
  damage.length=0;ctx.campTents.push(victim);
  assert.equal(ctx.syncTribalCampBuildings(),false);
  assert.equal(f.tents().length,wanted);
});
