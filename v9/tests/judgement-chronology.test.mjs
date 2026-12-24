import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
async function setup(){
 const state={mode:'playing',day:1,story:{completed:{}},trial:null};
 const ctx=vm.createContext({state,fetch:async p=>({ok:true,json:async()=>JSON.parse(read(p))})});ctx.window=ctx;
 const trials=read('js/game/08-trials.js'), core=read('js/game/04-state.js');
 vm.runInContext(read('js/game/00-story-data.js')+'\n'+read('js/game/00-story-core.js')+'\n'+part(core,'function journeyEventReady','function stationAvailable')+'\n'+part(trials,'function campaignCourtAvailable','function courtRound'),ctx);
 for(const p of ['data/bundle.js','js/rng.js','js/generator.js','js/engine.js'])vm.runInContext(read('city-gate/'+p),ctx);
 const CG=ctx.CityGate; const data=await CG.Generator.withTorahRegister(ctx.CityGateData);ctx.templates=data.templates;
 const run=s=>vm.runInContext(s,ctx);
 function at(day,ack=true){state.day=day;state.story.completed={};for(const event of run('MannaStory.events'))if(event.day<day || ack && event.day===day)state.story.completed[event.id]={acknowledged:true};}
 return {state,ctx,run,at,CG,data};
}
test('judges and formal census follow the acknowledged events, but preserve trial functionality and estimated population',async()=>{
 const {state,at,run}=await setup();
 at(1);assert.equal(run('campaignCourtAvailable()'),false);assert.equal(run('censusPopulationText(625550)').startsWith('≈'),true);
 at(14,false);assert.equal(run('campaignCourtAvailable()'),false);
 at(14);assert.equal(run('campaignCourtAvailable()'),true);
 at(92,false);assert.equal(run('formalCensusReady()'),false);assert.equal(run('censusPopulationLabel()'),'Estimated souls');
 at(92);assert.equal(run('formalCensusReady()'),true);assert.equal(run('censusPopulationLabel()'),'Souls counted');
 assert.equal(run('censusPopulationText(625550)'),(625550).toLocaleString());
 at(1);state.trial={};assert.equal(run('campaignCourtAvailable()'),true);assert.equal(run('formalCensusReady()'),true);
});
test('law pool grows by actual source milestones, never selecting citations before acknowledgement, finally reaches full corpus',async()=>{
 const {at,run,data,CG}=await setup();let previous=0;const sizes=[];
 const phases=[1,13,14,16,17,36,85,86,87,88,92,113,795,3326,3348,3360];
 for(const day of phases){
  at(day);const allowed=Array.from(run('campaignCourtTemplateIds(templates)'));sizes.push([day,allowed.length]);
  assert.ok(allowed.length>=previous);previous=allowed.length;
  if(day<14){assert.equal(allowed.length,0);continue;}
  assert.ok(allowed.length>0);
  const engine=CG.Engine.create(data,{storage:{get:async()=>null,set:async()=>{}}});
  for(let i=0;i<10;i++){
   const session=engine.startSession({round:Math.ceil(day/7),seed:'phase'+day+'-'+i,allowedTemplateIds:allowed,force:true,cases:2});
   assert.ok(session.cases.every(c=>allowed.includes(c.templateId)));
  }
  if(day===14){
   assert.ok(!allowed.includes('theft-multiplier'));assert.ok(!allowed.includes('torah-gleanings'));assert.ok(!allowed.includes('torah-wages'));
  }
  if(day===17)assert.ok(allowed.includes('theft-multiplier'));
  if(day===86)assert.ok(!allowed.includes('torah-gleanings'));if(day===87)assert.ok(allowed.includes('torah-gleanings'));
  if(day<3348)assert.ok(!allowed.includes('torah-wages'));
  if(day>=3348)assert.ok(allowed.includes('torah-wages'));
 }
 assert.equal(previous,data.templates.length);
 console.log('Chronological law pool counts',JSON.stringify(sizes));
});
test('saved eligible hearing preserves ordering; unreleased saved petitions and reviews wait without loss or exposure',async()=>{
 const {at,run,CG,data}=await setup();at(14);const allowed=Array.from(run('campaignCourtTemplateIds(templates)'));
 const engine=CG.Engine.create(data,{storage:{get:async()=>null,set:async()=>{}}});
 const first=engine.startSession({seed:'existing',round:3,allowedTemplateIds:allowed});
 assert.equal(engine.startSession({round:3,allowedTemplateIds:allowed}),first);
 engine.state.session=null;engine.state.reviewQueue.push({tid:'torah-wages',due:1,comboKey:'x'});
 const early=engine.startSession({seed:'early',round:3,allowedTemplateIds:allowed});
 assert.ok(early.cases.every(c=>allowed.includes(c.templateId)));assert.ok(engine.state.reviewQueue.some(x=>x.tid==='torah-wages'));
 engine.state.session=null;
 const old=engine.startSession({seed:'stale',round:300,allowedTemplateIds:['torah-wages']});
 const newSession=engine.startSession({seed:'restart',round:3,allowedTemplateIds:allowed});
 assert.equal(engine.state.deferredCampaignSession,old);assert.ok(newSession.cases.every(c=>allowed.includes(c.templateId)));
 assert.equal(engine.startSession({allowedTemplateIds:[]}),null);
});
test('pre-Jethro monthly report skips court and continues straight to raid without neglect',()=>{
 const code=read('js/game/08-trials.js');let court=0,raid=0,neglect=0;
 const state={mode:'report',day:8,tribeStats:{Dan:{unrest:1}}};
 const ctx=vm.createContext({state,campaignCourtAvailable:()=>false,TRIBES:[{name:'Dan'}],$:()=>({classList:{remove(){}}}),updateHud(){},maybeSiegeMonth(){raid++;state.mode='siege'},openGateCourt(){court++},tribeRebellion(){neglect++},clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),say(){}});
 vm.runInContext(part(code,'function closeReport(){','/* ---- Court at the City Gate')+part(code,'function recordUnheardPetitions','function applyGateResult')+'\ncloseReport();recordUnheardPetitions(2);',ctx);
 assert.equal(court,0);assert.equal(raid,1);assert.equal(state.mode,'siege');assert.equal(state.tribeStats.Dan.unrest,1);assert.equal(neglect,0);
});

test('all battle exemption claims unlock only after law restatement and one appears in the first eligible court',async()=>{
  const {at,run,CG,data}=await setup();
  const preferred=data.templates.filter(t=>t.id.startsWith('torah-battle-exemption-')).map(t=>t.id);
  assert.equal(preferred.length,10);
  for(const day of [14,3347,3348]){
    at(day,false);
    const allowed=Array.from(run('campaignCourtTemplateIds(templates)'));
    assert.ok(!preferred.some(id=>allowed.includes(id)));
    if(allowed.length){
      const engine=CG.Engine.create(data,{storage:{get:async()=>null,set:async()=>{}}});
      const session=engine.startSession({round:Math.ceil(day/7),seed:'blocked',allowedTemplateIds:allowed,preferredTemplateIds:preferred});
      assert.ok(session.cases.every(c=>!preferred.includes(c.templateId)));
    }
  }
  at(3348,true);
  const allowed=Array.from(run('campaignCourtTemplateIds(templates)'));
  assert.ok(preferred.every(id=>allowed.includes(id)));
  const engine=CG.Engine.create(data,{storage:{get:async()=>null,set:async()=>{}}});
  const session=engine.startSession({round:479,seed:'late-law',allowedTemplateIds:allowed,preferredTemplateIds:preferred});
  const featured=session.cases.find(c=>preferred.includes(c.templateId));
  assert.ok(featured);assert.equal(featured.review,false);
  assert.equal(engine.startSession({round:479,seed:'reload',allowedTemplateIds:allowed,preferredTemplateIds:preferred}),session);
  assert.equal(session.cases.length,2);
});

test('practical court settlement adjusts real camp statistics, safely clamps them and ignores old verdicts without effects',()=>{
  const code=read('js/game/08-trials.js');
  const state={stamina:50,health:80,tribeStats:{Dan:{unrest:50,health:60},Judah:{unrest:20,health:100}}};
  const ctx=vm.createContext({state,TRIBES:[{name:'Dan'},{name:'Judah'}],clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});
  vm.runInContext(part(code,'function applyCourtPracticalEffects','function applyGateResult'),ctx);
  vm.runInContext('applyCourtPracticalEffects({stamina:-2,health:1})',ctx);
  assert.equal(state.stamina,48);assert.equal(state.tribeStats.Dan.health,61);assert.equal(state.tribeStats.Judah.health,100);
  vm.runInContext('applyCourtPracticalEffects({stamina:1,morale:-1})',ctx);
  assert.equal(state.stamina,49);assert.equal(state.tribeStats.Dan.unrest,51);
  const before=JSON.stringify(state);vm.runInContext('applyCourtPracticalEffects(undefined)',ctx);assert.equal(JSON.stringify(state),before);
});
