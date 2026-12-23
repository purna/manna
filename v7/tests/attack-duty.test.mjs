import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read = file => fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const state = ()=>({mode:'playing',day:14,visited:new Set(),stationIndex:0,tribeStats:{Judah:{population:100000,unrest:5},Gad:{population:50000,unrest:90},Levi:{population:30000,unrest:15}},
  watchDuty:{Judah:1,Gad:1,Levi:9},tribeRoles:{Judah:{watch:2},Gad:{watch:2}},armyCasualties:300,foesDefeated:[],story:{completed:{amalek:{acknowledged:true}}},manna:5,raidSeed:1,monthTracking:{}});
function fixture(){
 const s=state(), launched=[], messages=[], prompts=[],saved=[],plagues=[], nodes={};let approve=false;
 const tribes=[{name:'Judah'},{name:'Gad'},{name:'Levi'}];
 const ctx=vm.createContext({state:s,TRIBES:tribes,TRIBE_MARTIAL:{Judah:1.1,Gad:1,Levi:0},
  FOES:{amalek:{id:'amalek'},practice:{id:'practice',practice:true}},MannaStory:{byId:new Map([['amalek',{day:12}]])},
  tribeCrewCap:n=>n==='Judah'?4:2,clamp:(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),musterDayInfo:()=>({sabbath:s.day%7===0&&s.sabbathReady!==false}),
  document:{getElementById:()=>null,querySelector:()=>null},t:(x,vars={})=>Object.entries(vars).reduce((v,[k,d])=>v.replaceAll('{'+k+'}',d),x),say:m=>messages.push(m),
  window:{confirm:m=>{prompts.push(m);return approve}},applySabbathPlague:()=>plagues.push(1),saveGame:()=>saved.push(s.tribeStats.Judah.unrest),CAMP:{x:0,y:0},totalLivestock:()=>0,
  battleTerrainAt:()=>({}),Siege:{open:(cfg,cb)=>launched.push({cfg,cb})},CORE:{nextRaidSeed:n=>n+1},updateHud(){},updateCampUI(){},
  $:id=>nodes[id]??=( {classList:{add(){},remove(){}},focus(){}}),tribeBadge:()=>'',priesthoodReady:()=>true,playSfx(){}});
 vm.runInContext(read('js/game/06-encounters.js'),ctx);
 vm.runInContext(read('js/game/19-muster.js'),ctx);
 return {s,launched,messages,prompts,saved,plagues,nodes,run:src=>vm.runInContext(src,ctx),approve:()=>approve=true};
}
test('offensive levy uses confirmed Watch duty, live population, casualties and Levy exclusion',()=>{
 const f=fixture();
 // Total raw levy 3000, remaining 2700. Judah has 1/4 of 1800, Gad 1/2 of 900.
 assert.equal(f.run('tribeFightingMen("Judah","attack")'),450);
 assert.equal(f.run('tribeFightingMen("Gad","attack")'),450);
 assert.equal(f.run('tribeFightingMen("Levi","attack")'),0);
 assert.equal(f.run('armySize()'),800);
 assert.equal(f.run('musterPoolTotal()'),2700); // incoming defence unaffected
 f.s.tribeRoles.Judah.watch=4; // unconfirmed draft
 assert.equal(f.run('armySize()'),800);
 f.s.watchDuty.Judah=0;
 assert.equal(f.run('armySize()'),400);
 f.s.armyCasualties=1500;
 assert.equal(f.run('armySize()'),200);
 f.s.watchDuty.Gad=0;
 assert.equal(f.run('armySize()'),0);
 f.s.trial={};
 assert.equal(f.run('armySize()'),1500);
});
test('draft limits and stale or forged attack counts are constrained by confirmed duty',()=>{
 const f=fixture();
 const draft=f.run('musterDraftFor("attack",{required:5000})');
 assert.equal(draft.Judah,400);assert.equal(draft.Gad,400);assert.equal(draft.Levi,0);
 f.run('musterState={kind:"attack"};musterDraft={Judah:99999,Gad:99999,Levi:99999};musterQuickFill("all")');
 assert.equal(f.run('musterDraftTotal(musterDraft)'),800);
 f.run('setMusterRow("Judah",9999)');
 assert.equal(f.run('musterDraft.Judah'),400);
 const checked=f.run('normalizeAttackMuster({total:99999,byTribe:{Judah:99999,Gad:190.8,Levi:999}})');
 assert.equal(checked.total,500);assert.equal(checked.byTribe.Levi,0);
});
test('Sabbath cancel costs nothing, confirmed attack costs at most 20 once, and no-men attempts never penalize',()=>{
 const f=fixture();
 const attack="beginSiege({mode:'attack',site:CAMP,terrain:{},resultContext:{kind:'recovery'},muster:{byTribe:{Judah:550,Gad:550,Levi:400}},reserve:99999,menPerSquad:900},()=>{})";
 assert.equal(f.run(attack),false);
 assert.equal(f.prompts.length,1);assert.equal(f.launched.length,0);assert.equal(f.plagues.length,0);assert.match(f.prompts[0],/12 health points/);assert.equal(f.s.tribeStats.Judah.unrest,5);
 f.approve();
 assert.equal(f.run(attack),true);
 assert.equal(f.launched.length,1);assert.equal(f.launched[0].cfg.muster.total,800);
 assert.ok(f.launched[0].cfg.reserve<99999);assert.ok(f.launched[0].cfg.menPerSquad<=800);
 assert.equal(f.s.tribeStats.Judah.unrest,25);assert.equal(f.s.tribeStats.Gad.unrest,100);
 assert.equal(f.s.tribeStats.Levi.unrest,35);assert.equal(f.saved.length,1);assert.equal(f.plagues.length,1);
 assert.equal(f.run(attack),false);assert.equal(f.prompts.length,2);assert.equal(f.s.tribeStats.Judah.unrest,25);assert.equal(f.plagues.length,1);
 const empty=fixture();empty.s.watchDuty={};
 assert.equal(empty.run(attack),false);assert.equal(empty.prompts.length,0);assert.equal(empty.plagues.length,0);assert.equal(empty.s.tribeStats.Judah.unrest,5);
});
test('pre-introduction, named reactive encounters and incoming defense are not penalized on Sabbath',()=>{
 const attack=foe=>"beginSiege({mode:'attack',site:CAMP,terrain:{},resultContext:{kind:'named',foe:FOES."+foe+"},muster:{byTribe:{Judah:450}},menPerSquad:450},()=>{})";
 const pre=fixture();pre.s.sabbathReady=false;
 assert.equal(pre.run(attack('practice')),true);assert.equal(pre.prompts.length,0);assert.equal(pre.plagues.length,0);assert.equal(pre.s.tribeStats.Judah.unrest,5);
 const defensive=fixture();
 assert.equal(defensive.run(attack('amalek')),true);assert.equal(defensive.prompts.length,0);assert.equal(defensive.plagues.length,0);assert.equal(defensive.s.tribeStats.Judah.unrest,5);
 const incoming=fixture();incoming.s.watchDuty={};
 assert.equal(incoming.run("beginSiege({mode:'defend',site:CAMP,terrain:{},muster:{byTribe:{Judah:180},total:180}},()=>{})"),true);
 assert.equal(incoming.prompts.length,0);assert.equal(incoming.plagues.length,0);assert.equal(incoming.s.tribeStats.Judah.unrest,5);
});
test('siege tactical deployments cannot exceed committed fighting men even with extra reserve',()=>{
 const s=read('js/siege.js');
 assert.match(s,/\(s\.hostSent\|\|0\)\+G\.mps>mobile/);
 assert.match(s,/opts\.muster\.total-\(s\.mode==="defend"\?opts\.garrisonMen\|\|0:0\)/);
 assert.match(s,/s\.hostSent=\(s\.hostSent\|\|0\)\+G\.mps/);
});

test('companies are whole 100 men, saved partial men round down, and trial detachments never inflate headcounts',()=>{
 const f=fixture();
 f.s.watchOrder={byTribe:{Judah:278,Gad:99,Levi:999}};
 const legacy=f.run('musterDraftFor("defend")');
 assert.equal(legacy.Judah,200);assert.equal(legacy.Gad,0);assert.equal(legacy.Levi,0);
 assert.equal(f.s.watchOrder.byTribe.Judah,278); // no rewrite of historical data
 f.run('openMusterModal({kind:"defend",title:"Set the watch"})');
 assert.match(f.nodes.musterRows.innerHTML,/max="18" step="1" value="2"/);
 assert.match(f.nodes.musterRows.innerHTML,/Available: 18 companies · 1,800 men/);
 f.run('setMusterRow("Judah",2.9)');assert.equal(f.run('musterDraft.Judah'),200);
 f.run('musterQuickFill("all")');assert.equal(f.run('musterDraftTotal(musterDraft)'),2700);
 f.run('musterQuickFill("even")');assert.equal(f.run('musterDraftTotal(musterDraft)'),1300);
 f.run('musterQuickFill("none");confirmMuster()');assert.equal(f.s.watchOrder.byTribe.Judah,0);
 f.s.tribeStats.Judah.population=2000;f.s.tribeStats.Gad.population=1000;f.s.armyCasualties=0;f.s.watchOrder=null;
 assert.equal(f.run('musterPoolTotal()'),0);
 f.s.trial={};assert.equal(f.run('musterPoolTotal()'),60);
 assert.equal(f.run('musterDraftFor("defend").Judah'),40);
});
