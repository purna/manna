import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read = f => readFileSync(new URL('../'+f,import.meta.url),'utf8');
const clone = v => JSON.parse(JSON.stringify(v));
async function load(seed=123, sources={}){
 let r=seed;
 const math=Object.create(Math);
 math.random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
 const context=createContext({Math:math,fetch:async f=>({ok:true,json:async()=>JSON.parse(sources[f]||read(f))})});
 context.window=context;
 for(const f of ['data/bundle.js','js/rng.js','js/generator.js','js/engine.js','js/walkthrough.js']){
  const k='city-gate/'+f;runInContext(sources[k]||read(k),context,{filename:k});
 }
 const CG=context.CityGate;
 return {CG,data:await CG.Generator.withTorahRegister(context.CityGateData),base:context.CityGateData};
}
test('question inventory and both register variants resolve to a unique answer',async()=>{
 const {CG,data,base}=await load();
 const gen=CG.Generator.create(data);
 const authored=data.templates.filter(x=>x.id.startsWith('torah-'));
 assert.equal(data.lawRegister.length,613);
 assert.equal(authored.length,20);
 const correctPositions=new Set();
 for(const law of data.lawRegister){
  const state={seen:{}};
  const rng=CG.RNG.make(law.id);
  const next=()=>gen.buildCase({rng,state,round:1,forceTemplateId:law.id});
  const one=next();state.seen[one.sig]=[1,1];const two=next();
  assert.notEqual(one.sig,two.sig);assert.notEqual(one.question,two.question);
  assert.ok(one.question.endsWith('?')&&two.question.endsWith('?'));
  for(const p of [one,two]){
   assert.equal(p.options.filter(o=>o.id===p.correctId).length,1);
   assert.equal(p.citations[0],law.reference);
   correctPositions.add(p.options.findIndex(o=>o.id===p.correctId));
  }
 }
 assert.equal(correctPositions.size,2);
 for(const x of authored){
  const state={seen:{}},rng=CG.RNG.make(x.id),facts=new Set();
  for(let i=0;i<3;i++){
   const c=gen.buildCase({rng,state,round:1,forceTemplateId:x.id});
   state.seen[c.sig]=[1,1];facts.add(c.petition);
   assert.ok(c.question.endsWith('?')&&c.wrongRationale);
   assert.equal(c.options.filter(o=>o.id===c.correctId).length,1);
  }
  assert.equal(facts.size,3);
 }
 const baseFacts=base.templates.reduce((n,x)=>n+gen.combosOf(x).length*x.frames.length,0);
 const genericWordingPatterns=new Set(data.templates.filter(t=>t.id.startsWith('mitzvah-')).flatMap(t=>t.axes[0].options.map(o=>o.text.replaceAll(t.rules[0].citations[0],'[ref]')))).size;
 assert.equal(gen.stats({seen:{}}).totalVariants,baseFacts+613*2+60);
 console.log('v0.9 inventory:',JSON.stringify({registerEntries:613,proceduralVariantsPerLaw:2,genericWordingPatterns,proceduralPrompts:1226,authoredTopics:authored.length,authoredVariantsPerTopic:3,baseTemplates:base.templates.length,baseFacts,totalVariants:gen.stats({seen:{}}).totalVariants}));
});
test('explicit feedback distinguishes first-try correct, incorrect, appeal and timeout',async()=>{
 const {CG}=await load();const f=CG.Walkthrough.verdictFeedback;const current={rationale:'reason',wrongRationale:'wrong reason'};
 assert.equal(f({rawCorrect:true},current).title,'Correct');
 assert.equal(f({rawCorrect:true,appealed:true},current).title,'Correct on appeal');
 assert.equal(f({rawCorrect:false,appealed:true},current).title,'Incorrect');
 assert.equal(f({rawCorrect:false,timedOut:true},current).title,'Time expired');
 assert.equal(f({rawCorrect:false},current).detail,'wrong reason');
 assert.equal(f({rawCorrect:true},current).detail,'');
});
test('save and reload keeps both petition and answer order stable',async()=>{
 const {CG,data}=await load();let save=null;
 const storage={get:async()=>save&&clone(save),set:async(_,value)=>{save=clone(value);}};
 const e=CG.Engine.create(data,{storage});
 const session=e.startSession({round:7,seed:'reload',cases:2});
 const initial=clone(session.cases.map(q=>[q.sig,q.question,q.options.map(o=>o.id)]));
 const reloaded=CG.Engine.create(data,{storage});await reloaded.load();
 const resumed=reloaded.startSession({round:7,seed:'different seed'});
 assert.deepEqual(clone(resumed.cases.map(q=>[q.sig,q.question,q.options.map(o=>o.id)])),initial);
 const c=reloaded.currentCase(), first=reloaded.submit(c.correctId);
 assert.equal(first.verdict.rawCorrect,true);
 assert.equal(reloaded.next().status,'case');
 const wrong=reloaded.currentCase().options.find(x=>x.id!==reloaded.currentCase().correctId);
 assert.equal(reloaded.submit(wrong.id).verdict.rawCorrect,false);
 assert.equal(reloaded.next().result.total,2);
});
test('complete the 480-month two-petition City Gate campaign on three seeded play styles',async()=>{
 const stats=[];
 for(const [name,seed] of [['all-correct',10],['mixed',83],['misses-and-timeouts',916]]){
  const {CG,data}=await load(seed),engine=CG.Engine.create(data,{storage:{get:async()=>null,set:async()=>{}}});
  const sigs=new Map();let count=0,correct=0,misses=0,timeouts=0,appeals=0,reviewCases=0;
  const positions=new Set(),distinctWording=new Set();
  for(let round=1;round<=480;round++){
   const year=Math.ceil(round/12);const difficulty=year<=2?'casual':year<=4?'scholar':year<=6?'elder':'shofet';
   const session=engine.startSession({round,seed:name,cases:2,difficulty});
   assert.notEqual(session.cases[0].templateId,session.cases[1].templateId);
   for(let slot=0;slot<2;slot++){
    const c=engine.currentCase();count++;
    assert.ok(c.question.endsWith('?'));assert.equal(c.options.filter(o=>o.id===c.correctId).length,1);
    assert.ok(c.options.length>=2);assert.ok(!/\{[@\w]/.test(c.petition+' '+c.question));
    if(c.review)reviewCases++;
    positions.add(c.options.findIndex(o=>o.id===c.correctId));distinctWording.add(c.question);
    sigs.set(c.sig,(sigs.get(c.sig)||0)+1);
    let verdict;
    if(name==='misses-and-timeouts'&&count%7===0){verdict=engine.timeout().verdict;assert.ok(verdict.timedOut);timeouts++;}
    else{
     const wantRight=name==='all-correct'||(name==='mixed'?count%7!==0:count%3===0);
     const wrong=c.options.find(x=>x.id!==c.correctId).id;
     const r=engine.submit(wantRight?c.correctId:wrong);
     if(r.status==='appealOffer'){
      appeals++;
      if(count%2===0){assert.equal(engine.useAppeal(),true);verdict=engine.submit(c.correctId).verdict;assert.ok(verdict.appealed&&verdict.rawCorrect);}
      else verdict=engine.declineAppeal();
     }else{verdict=r.verdict;assert.equal(verdict.rawCorrect,wantRight);}
    }
    assert.ok(Number.isFinite(verdict.standingDelta));
    if(verdict.accurate)correct++;else misses++;
    const next=engine.next();assert.equal(next.status,slot===1?'complete':'case');
    if(slot===1){assert.equal(next.result.total,2);assert.ok(next.result.standingAfter>=0&&next.result.standingAfter<=100);}
   }
  }
  assert.equal(count,960);assert.equal(engine.state.stats.sessions,480);assert.equal(engine.state.round,480);
  assert.equal(engine.state.stats.correct,correct);assert.equal(engine.state.session,null);assert.ok(engine.getEpilogue().title);
  assert.ok(positions.size>=3);assert.ok(distinctWording.size>=20);
  if(name==='all-correct')assert.equal(correct,960);
  if(name==='mixed')assert.ok(reviewCases>0&&appeals>0);
  if(name==='misses-and-timeouts')assert.ok(timeouts>0);
  stats.push({scenario:name,rounds:480,petitions:count,distinctSignatures:sigs.size,repeatSignatures:count-sigs.size,correct,misses,timeouts,appeals,reviewCases});
 }
 console.log('v0.9 campaign:',JSON.stringify(stats));
});

test('five personal exemptions have three valid and three nonqualifying concrete scenarios each',async()=>{
  const {CG,data}=await load(),gen=CG.Generator.create(data);
  const refs={house:'Deuteronomy 20:5',vineyard:'Deuteronomy 20:6',betrothal:'Deuteronomy 20:7',fear:'Deuteronomy 20:8',newlywed:'Deuteronomy 24:5'};
  for(const [subject,ref] of Object.entries(refs))for(const kind of ['valid','invalid']){
    const id='torah-battle-exemption-'+subject+'-'+kind;
    const state={seen:{}},rng=CG.RNG.make(id);
    const seen=new Set(),positions=new Set();
    for(let i=0;i<3;i++){
      const c=gen.buildCase({round:479,rng,state,forceTemplateId:id});
      state.seen[c.sig]=[1,479];seen.add(c.sig);
      assert.equal(c.citations[0],ref);assert.ok(c.hint.includes(ref));assert.equal(c.question,'Does the claimed exemption apply on these facts?');
      const correct=c.options.find(o=>o.id===c.correctId);
      assert.match(correct.label,kind==='valid'?/^Honour the exemption/:/^Deny this exemption on the established facts/);
      positions.add(c.options.indexOf(correct));assert.ok(c.rationale&&c.wrongRationale);
    }
    assert.equal(seen.size,3);
  }
});

test('practical civil outcomes remain separate from legal correctness and survive the hearing save',async()=>{
  const {CG,data}=await load();
  for(const correct of [true,false]){
    let saved=null;
    const storage={get:async()=>saved&&clone(saved),set:async(_,value)=>{saved=clone(value);}};
    const e=CG.Engine.create(data,{storage});
    e.startSession({round:479,seed:'practical',cases:1,allowedTemplateIds:['torah-wages']});
    const c=e.currentCase();
    assert.equal(c.correctId,'correct');
    assert.deepEqual(clone(c.options.find(o=>o.id==='correct').campEffects),{stamina:-2,health:1});
    assert.deepEqual(clone(c.options.find(o=>o.id==='wrong').campEffects),{stamina:1,health:-1});
    const reloaded=CG.Engine.create(data,{storage});
    await reloaded.load();
    assert.equal(reloaded.startSession({allowedTemplateIds:['torah-wages']}).cases[0].sig,c.sig);
    let answer=reloaded.submit(correct?'correct':'wrong');
    const verdict=answer.status==='appealOffer'?reloaded.declineAppeal():answer.verdict;
    assert.equal(verdict.rawCorrect,correct);
    assert.equal(Math.sign(verdict.standingDelta),correct?1:-1);
    assert.deepEqual(clone(verdict.campEffects),correct?{stamina:-2,health:1}:{stamina:1,health:-1});
    const result=reloaded.next().result;
    assert.deepEqual(clone(result.cases[0].campEffects),clone(verdict.campEffects));
  }
});
