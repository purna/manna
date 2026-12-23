import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {parse} from 'acorn';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function declaration(file,name){
 const source=read('js/game/'+file);const n=parse(source,{ecmaVersion:'latest'}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);
 assert.ok(n,name);return source.slice(n.start,n.end);
}
test('defense planning stops both the update loop and direct clock advancement, then resumes',()=>{
 const state={mode:'playing',hour:10,buildMode:null,layoutEdit:null,keys:{w:true},player:{tx:5,ty:6,moving:true}};
 let dock=true,checks=0;
 const ctx=createContext({state,$:()=>({classList:{contains:()=>dock}}),checkRaidAlarm:()=>{checks++;return true},raiders:[],crossPhases:()=>{},musterState:null});
 for(const [file,n] of [['10-muster.js','defenseDockOpen'],['10-muster.js','campPlanningPaused'],['10-muster.js','haltForCampPlanning'],['09-gameplay.js','update'],['07-time.js','addGameTime']])runInContext(declaration(file,n),ctx);
 ctx.haltForCampPlanning();assert.equal(state.player.tx,null);assert.equal(state.player.moving,false);
 ctx.update(.05);ctx.addGameTime(1);assert.equal(state.hour,10);assert.equal(checks,0);
 dock=false;for(const tool of ['tower','sentry','upgrade','repair']){state.buildMode=tool;ctx.update(.05);ctx.addGameTime(1);assert.equal(state.hour,10)}
 state.buildMode=null;ctx.update(.05);ctx.addGameTime(1);assert.equal(state.hour,11);assert.equal(checks,1);
});
test('automatic civic layout follows tribe population and flocks, preserves paid buildings and spends no communal resources',()=>{
 const N=40,grid=v=>Array.from({length:N},()=>Array(N).fill(v));
 const tribe={name:'Reuben',population:50000,camp:'South'},row={population:50000,livestock:25,familyProjects:{tent:1}};
 const campTents=Array.from({length:10},(_,i)=>({x:15+i,y:24,tribe:'Reuben'}));
 const paid={kind:'pen',x:20,y:27,tribe:'Reuben'};
 const state={trial:null,tribeStats:{Reuben:row},wood:6,stone:2,wool:3};
 const ctx=createContext({state,N,CAMP:{x:20,y:20},CAMP_RADIUS:11,TRIBES:[tribe],QUARTER_DIRS:{South:[0,1]},campTents,structures:[paid],decor:[],woodNodes:[],rockNodes:[],tabernaclePad:()=>()=>false,ter:grid(0),gtype:grid(0),sinaiG:grid(0),dune:grid(-1),kind:grid(0),K_PEN:5,STATIONS:[],markRebuild(){}});
 ctx.inMap=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
 for(const n of ['placementGroundSafe','campAutoPlacementRadius','tribeCampBuildingTargets','syncTribalCampBuildings'])runInContext(declaration('03-world.js',n),ctx);
 ctx.syncTribalCampBuildings();assert.equal(ctx.structures.filter(x=>x.kind==='tent').length,1);
 assert.equal(ctx.structures.filter(x=>x.kind==='pen').length,1);
 row.livestock=75;row.population=60000;ctx.syncTribalCampBuildings();
 assert.equal(ctx.structures.filter(x=>x.kind==='pen').length,3);
 assert.equal(ctx.structures.filter(x=>x.kind==='tent').length,3);
 const positions=ctx.structures.map(s=>s.x+','+s.y);assert.equal(new Set(positions).size,positions.length);
 assert.equal(ctx.syncTribalCampBuildings(),false);
 row.livestock=0;ctx.syncTribalCampBuildings();assert.equal(ctx.structures.filter(x=>x.kind==='pen').length,1);
 assert.ok(ctx.structures.includes(paid));assert.deepEqual([state.wood,state.stone,state.wool],[6,2,3]);
 state.trial={};row.livestock=100;assert.equal(ctx.syncTribalCampBuildings(),false);
});
test('manual tents and pens cannot be placed in the campaign, even with a stale tool',()=>{
 const state={mode:'playing',trial:null,buildMode:null,wood:20,wool:10};let cancels=0;
 const ctx=createContext({state,t:s=>s,say(){},cancelBuild(){state.buildMode=null;cancels++}});
 for(const n of ['startBuild','placeStructure'])runInContext(declaration('10-muster.js',n),ctx);
 for(const type of ['tent','pen']){ctx.startBuild(type);assert.equal(state.buildMode,null);state.buildMode=type;assert.equal(ctx.placeStructure(1,1),true);assert.equal(state.buildMode,null)}
 assert.equal(cancels,2);assert.equal(state.wood,20);assert.equal(state.wool,10);
});
