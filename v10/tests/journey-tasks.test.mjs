import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const piece=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
function fixture(lang='en'){
 const manifest=JSON.parse(read('locales/locales.json'));
 const dict=Object.assign({},...manifest[lang].files.map(f=>JSON.parse(read('locales/'+lang+'/'+f+'.json'))));
 const t=(s,args={})=>Object.entries(args).reduce((v,[k,x])=>v.split('{'+k+'}').join(String(x)),dict[s]??s);
 const els=new Map(),toasts=[],feedback=[],saves=[];
 const make=()=>({hidden:false,innerHTML:'',textContent:'',children:[],parentElement:{hidden:false},classList:{add(){}},append(...nodes){this.children.push(...nodes)},setAttribute(){},addEventListener(){},remove(){},querySelectorAll(){return[]}});
 const $=id=>{if(!els.has(id))els.set(id,make());return els.get(id)};
 const state={day:1,hour:8,stationIndex:5,visited:new Set(),routeLog:[],stationVisits:{},journeyDayOutcomes:[],story:{completed:{}},trial:null,player:{x:0,y:0},manna:48,campWater:34,faith:68,roleDay:0,crewHarvest:null,duskDone:false,lastFoodShort:0,lastWaterShort:0,score:77};
 const ctx=vm.createContext({state,t,$,TOTAL_DAYS:3360,TUNE:{stationRadius:3.1},
   CAMP:{x:0,y:0},dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),fmtDist:x=>Math.round(x)+' m',
   yearOfMonth:(d=state.day)=>Math.floor((d-1)/84)+1,monthOfYear:d=>Math.floor((d-1)/7)%12+1,dayOfMonth:d=>(d-1)%7+1,
   dailyQuota:()=>3,dailyWaterNeed:()=>4,musterDayInfo:()=>({sixth:false,sabbath:false}),mapStationReached:i=>state.visited.has(i),
   escapeHtml:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
   storyText:(id,key)=>'story.'+id+'.'+key,
   say:msg=>feedback.push(msg),playSfx(){},haptic(){},saveGame:()=>saves.push(JSON.parse(JSON.stringify(state.journeyDayOutcomes))),
   document:{getElementById:()=>null,createElement:make,body:{append:node=>toasts.push(node)}},setTimeout(){}
 });
 const src=read('js/game/04-state.js'),boot=read('js/game/01-boot-core.js');
 vm.runInContext(read('js/game/00-story-data.js')+'\n'+read('js/game/00-story-core.js')+'\n'+piece(boot,'const STATIONS =','const TRIBES =')+'\n'+piece(src,'const JOURNEY_STATION_EVENTS =',"/* A day's march")+'\n'+piece(src,'function stationRequirements','function resetState')+'\n'+piece(src,'function mannaEnabled','function spoilBasketFood')+'\n'+piece(boot,'function campTravelDay','// Only finite survival resources')+'\n'+read('js/game/21-journey-tasks.js'),ctx);
 vm.runInContext('for(const st of STATIONS.filter(s=>s.prologue))state.visited.add(STATIONS.indexOf(st))',ctx);
 return {ctx,run:s=>vm.runInContext(s,ctx),state,$,toasts,saves,feedback};
}
test('actual Journey entry point renders truthful Day 1 tasks, in English and Spanish, and does not reveal future Sinai',()=>{
 for(const lang of ['en','es']){
  const {run,state,$}=fixture(lang);
  run('renderJourneyTasks()');
  const body=$('journeyTaskCards').innerHTML;
  assert.match(body,lang==='en'?/Prepare the wilderness camp/:/Preparar el campamento del desierto/);
  assert.match(body,lang==='en'?/Confirm the tribe assignments/:/Confirmar las tareas de las tribus/);
  assert.match(body,lang==='en'?/2 of 4 checks ready/:/2 de 4 requisitos listos/);
  assert.doesNotMatch(body,/Mount Sinai|Sinaí|Task complete|Tarea completada/);
  assert.match($('journeyTaskHistory').innerHTML,lang==='en'?/Your completed tasks will appear here/:/Aquí aparecerán las tareas que completes/);
  assert.equal(state.journeyDayOutcomes.length,0);
 }
});
test('the first landmark appears only after its story acknowledgement and readiness reflects actual supply and arrival',()=>{
 const {run,state,$}=fixture(); state.day=2;
 assert.equal(run('journeyObjectiveData().station'),null);
 state.story.completed['red-sea']={source:'choice',acknowledged:true,day:2};
 state.manna=0;state.campWater=0;state.faith=20;
 run('renderJourneyTasks()');
 assert.match($('journeyTaskCards').innerHTML,/Go up to The Red Sea Shore/);
 assert.match($('journeyTaskCards').innerHTML,/0 of 4 checks ready/);
 state.manna=50;state.campWater=99;state.faith=99;state.player=run('({...currentStation()})');
 run('renderJourneyTasks()');
 assert.match($('journeyTaskCards').innerHTML,/4 of 4 checks ready/);
 assert.doesNotMatch($('journeyTaskCards').innerHTML,/Task complete/);
 assert.equal(state.visited.size,4);assert.equal(state.score,77);
});
test('only actual dusk results complete a camp task, once; reload does not replay feedback or award points',()=>{
 const {run,state,$,toasts,saves,feedback}=fixture();
 state.roleDay=1;assert.equal(run('recordJourneyDayOutcome()'),false,'not dusk yet');
 state.duskDone=true;assert.equal(run('recordJourneyDayOutcome()'),true);
 assert.equal(run('journeyDayComplete(journeyDayOutcome())'),true);
 assert.equal(toasts.length,1);assert.equal(saves.length,1);assert.equal(feedback.length,1);
 assert.equal(run('recordJourneyDayOutcome()'),false);
 state.journeyDayOutcomes=run('validJourneyDayOutcomes(JSON.parse(JSON.stringify(state.journeyDayOutcomes)),state.day)');
 assert.equal(run('recordJourneyDayOutcome()'),false);assert.equal(toasts.length,1);assert.equal(state.score,77);
 run('renderJourneyTasks()');assert.match($('journeyTaskCards').innerHTML,/Task complete/);assert.match($('journeyTaskHistory').innerHTML,/Camp provisions secured/);
 state.day=2;state.roleDay=2;state.lastWaterShort=1;
 assert.equal(run('recordJourneyDayOutcome()'),true);assert.equal(run('journeyDayComplete(journeyDayOutcome())'),false);
 assert.equal(toasts.length,2);assert.match(toasts[1].className,/journey-warning-toast/);assert.equal(saves.length,2);assert.equal(state.score,77);
 state.day=3;state.trial={};assert.equal(run('recordJourneyDayOutcome()'),false);
});
test('legacy saves remain empty, invalid/duplicate records are removed, and save/load integration restores actual dusk state',()=>{
 const {run}=fixture();assert.equal(run('validJourneyDayOutcomes(undefined,10).length'),0);
 assert.equal(run("validJourneyDayOutcomes([{day:1,plan:true,foodShort:0,waterShort:0},{day:1,plan:true,foodShort:0,waterShort:0},{day:4,plan:true,foodShort:0,waterShort:0},{day:2,plan:true,foodShort:-1,waterShort:0}],3).length"),1);
 const save=read('js/game/12-save.js');
 assert.match(save,/journeyDayOutcomes:state\.journeyDayOutcomes/);
 assert.match(save,/validJourneyDayOutcomes\(data\.journeyDayOutcomes,state\.day\)/);
 assert.match(save,/if\(meal\)\{\s*state\.duskDone=true;state\.campFed=/);
 assert.match(read('js/game/07-time.js'),/state\.score \+= Math.round\(state.faith\);\s*recordJourneyDayOutcome\(\)/);
});
test('actual station arrival is persisted and acknowledged without additional rewards; hidden unknown milestones never complete',()=>{
 const {run,state,$,saves,feedback}=fixture();state.day=2;
 state.story.completed['red-sea']={acknowledged:true,day:2};
 const s=run('currentStation()');state.focusStation=s;
 run('journeyStationCompleted(state.focusStation)');assert.equal(feedback.length,0);
 state.visited.add(5);state.stationVisits.shore={d:2};
 run('journeyStationCompleted(state.focusStation)');assert.match($('stationTaskComplete').textContent,/Task complete: The Red Sea Shore reached/);
 assert.equal(state.score,77);assert.equal(saves.length,1);
 run('renderJourneyTasks()');assert.match($('journeyTaskHistory').innerHTML,/The Red Sea Shore/);
 assert.equal(run('currentStation()'),null);
});
test('the browser entry point loads the task module before boot, and Journey footer opens it without changing keyboard walk stage',()=>{
 const html=read('index.html'),input=read('js/game/16-input.js'),survival=read('js/game/11-survival.js');
 assert.ok(html.indexOf('js/game/21-journey-tasks.js')<html.indexOf('js/game/18-loop.js'));
 for(const id of ['journeyTaskSummary','journeyTaskCards','journeyTaskActions','journeyTaskHistory','stationTaskComplete'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(survival,/function openAbout\(view='journey'\)\{[\s\S]*?renderJourneyTasks\(\)/);
 assert.match(input,/if\(btn.dataset.stage==='walk'\)\{[\s\S]*?if\(state.mode==='playing'\)openAbout\(\)/);
 assert.match(input,/if \(stage === 'walk'\)\{\s*cancelBuild\(\);\s*focusPlayer\(\);/);
});

test('mid-station saved acknowledgement restores the same modal, never replays score or blessing, and Continue migrates once',()=>{
 const {ctx,run,state,$,saves,feedback}=fixture();state.day=3;
 state.story.completed['red-sea']={acknowledged:true,day:2};state.story.completed.marah={acknowledged:true,day:3};
 const st=run('currentStation()');state.focusStation=st;state.visited.add(5);state.stationVisits.shore={d:3};state.score=177;
 run('journeyStationCompleted(state.focusStation)');assert.equal(state.pendingStationDeparture,'shore');
 const before=state.score;state.focusStation=null;state.stationIndex=2;state.mode='playing';// simulate normalized save load
 assert.equal(run('restorePendingStationDeparture()'),true);assert.equal(state.mode,'station');
 assert.equal(state.stationIndex,5);assert.equal($('stationTaskComplete').textContent,'Arrival recorded. Continue the journey.');
 assert.equal(state.score,before);assert.equal(saves.length,1);assert.equal(feedback.length,1);
 assert.equal(run('currentStation()'),null,'already reached; no duplicate blessing');
 let moves=0;ctx.syncWorldExtent=()=>{};ctx.updateHud=()=>{};ctx.showQuest=()=>{};ctx.leadToStation=target=>{moves++;assert.equal(target.id,'marah')};
 const survival=read('js/game/11-survival.js');
 ctx.openCampaignPrologue=()=>false;ctx.leadCampaignTargetIfReady=()=>ctx.leadToStation(run('currentStation()'));
 vm.runInContext(piece(survival,'function advanceStation(){','function leadToStation(')+'\nadvanceStation()',ctx);
 assert.equal(moves,1);assert.equal(state.pendingStationDeparture,null);assert.equal(state.score,before);
 assert.equal(run('restorePendingStationDeparture()'),false);
 assert.match(read('js/game/12-save.js'),/pendingStationDeparture:state\.pendingStationDeparture/);
 assert.match(read('js/game/12-save.js'),/if \(restorePendingStationDeparture\(\)\)\{ updateHud\(true\); return; \}/);
});

test('standalone trials hide campaign calendar counters and completion journal, without changing walking controls',()=>{
 const {run,state,$}=fixture();state.trial={};state.visited=new Set([0,1,2]);
 run('renderJourneyTasks()');assert.equal($('journeyTaskSummary').hidden,true);
 assert.equal($('journeyTaskHistory').parentElement.hidden,true);
 state.trial=null;run('renderJourneyTasks()');assert.equal($('journeyTaskSummary').hidden,false);
});

test('weekly challenge counts only genuine confirmed, supplied days, including legacy gaps',()=>{
 const {run,state,toasts,$}=fixture();state.day=7;state.roleDay=7;state.duskDone=true;
 state.journeyDayOutcomes=Array.from({length:6},(_,i)=>({day:i+1,plan:true,foodShort:0,waterShort:0}));
 assert.equal(run('journeyWeekProgress().count'),6);
 run('recordJourneyDayOutcome()');assert.equal(run('journeyWeekProgress().complete'),true);
 assert.match(toasts[0].children[1].children[1].textContent,/Seven days provided for/);
 run('renderJourneyTasks()');
 assert.match($('journeyExtra').innerHTML,/7 of 7 days fully provided for/);
 state.day=8;assert.equal(run('journeyWeekProgress().count'),0);
 state.journeyDayOutcomes.splice(1,1);assert.equal(run('journeyWeekProgress(state,7).complete'),false);
});
test('only actual new player construction completes optional goals; old and repeat placements are ignored',()=>{
 const {run,state,toasts,$}=fixture('es');
 assert.equal(run('recordJourneyBuildGoal("tent",true)'),false);
 assert.equal(run('recordJourneyBuildGoal("tent",false)'),true);
 assert.equal(run('recordJourneyBuildGoal("tent",false)'),false);
 assert.equal(run('recordJourneyBuildGoal("sentry",false)'),true);
 assert.equal(run('recordJourneyBuildGoal("tower",false)'),false);
 assert.equal(toasts.length,2);
 assert.equal(state.score,77);
 assert.equal(run('Object.keys(validJourneyBuildGoals({tent:1,watch:3,pen:-2,bogus:1},1)).join(",")'),'tent');
 run('renderJourneyTasks()');
 assert.match($('journeyExtra').innerHTML,/Levantar un refugio familiar/);
 assert.match($('journeyExtra').innerHTML,/Completado el Año 1/);
 assert.match($('journeyTaskHistory').innerHTML,/Levantar un refugio familiar/);
 assert.match(read('js/game/10-muster.js'),/structures\.push\(\{ kind, x, y, s:[\s\S]*?\}\);[\s\S]{0,600}?recordJourneyBuildGoal\(kind,fromStore\)/);
 assert.match(read('js/game/12-save.js'),/validJourneyBuildGoals\(data\.journeyBuildGoals,state\.day\)/);
});
test('next steps distinguish a planned delivery from an actual shortage and show recovery history',()=>{
 const {run,state,$,ctx}=fixture();
 ctx.musterStoreProjection=()=>({food:30,water:30});
 run('renderJourneyTasks()');
 assert.match($('journeyExtra').innerHTML,/Check expected supplies, make sure there is enough food and water/);
 assert.match($('journeyTaskCards').innerHTML,/current projected crew deliveries/);
 state.roleDay=1;state.duskDone=true;state.lastFoodShort=2;
 run('recordJourneyDayOutcome();renderJourneyTasks()');
 assert.match($('journeyExtra').innerHTML,/address the shortages when you assign crews tomorrow/);
 assert.match($('journeyShortageReview').innerHTML,/Food shortage: 2/);
 assert.equal($('journeyShortageReview').hidden,false);
 state.trial={};run('renderJourneyTasks()');
 assert.equal($('journeyExtra').hidden,true);assert.equal($('journeyShortageReview').hidden,true);
});
