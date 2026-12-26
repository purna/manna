#!/usr/bin/env node
/* Read-only authoring catalogue. Emits one offline HTML for review; never edits game data or saves. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {parse} from 'acorn';
function ancestor(node,visitors,parents=[]){if(!node||typeof node.type!=='string')return;const chain=[...parents,node];for(const value of Object.values(node)){if(Array.isArray(value))value.forEach(v=>ancestor(v,visitors,chain));else if(value&&typeof value==='object'&&value.type)ancestor(value,visitors,chain);}visitors[node.type]?.(node,chain);}

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const betaReview=process.argv.includes('--preview-v10');
const version=betaReview?'v10':JSON.parse(fs.readFileSync(path.join(root,'scripts/game-version.json'),'utf8')).version;
const reviewDir=betaReview?path.join(root,'v10/playtest/review'):path.join(root,'examples');
fs.mkdirSync(reviewDir,{recursive:true});
const game=path.join(root,version),read=p=>fs.readFileSync(path.join(game,p),'utf8'),json=p=>JSON.parse(read(p));
const APP_VERSION=read('js/game/04-state.js').match(/const APP_VERSION = '([^']+)'/)[1];
const c=vm.createContext({console,window:null,fetch:async p=>({ok:true,json:async()=>json(p.split('?')[0])})});c.window=c;
const run=s=>vm.runInContext(s,c),copy=x=>JSON.parse(JSON.stringify(x));
function extract(file,name){
 const src=read(file),ast=parse(src,{ecmaVersion:2023,sourceType:'script'});
 for(const n of ast.body){
  if(n.type==='VariableDeclaration')for(const d of n.declarations)if(d.id.name===name)return n.kind+' '+src.slice(d.start,d.end)+';';
  if(n.type==='FunctionDeclaration'&&n.id.name===name)return src.slice(n.start,n.end);
 }
 throw Error('Missing '+file+' '+name);
}
const get=(file,name)=>{run(extract(file,name));return run(name);};
const calendar={daysPerMonth:get('js/game/01-boot-core.js','DAYS_PER_MONTH'),monthsPerYear:get('js/game/01-boot-core.js','MONTHS_PER_YEAR'),years:get('js/game/01-boot-core.js','TOTAL_YEARS')};
const dayPerYear=calendar.daysPerMonth*calendar.monthsPerYear;
const story=get('js/game/00-story-data.js','STORY_SEQUENCE');
const stories=new Map(story.map(s=>[s.id,s]));
const stations=get('js/game/01-boot-core.js','STATIONS');
const stationEvents=get('js/game/04-state.js','JOURNEY_STATION_EVENTS');
const battles=get('js/game/06-encounters.js','SIEGE_BATTLES');
const foes=get('js/game/01-boot-core.js','FOES');
const counsel=get('js/game/06-encounters.js','ATTACK_COUNSEL');
const trialLines=get('js/game/08-trials.js','TRIAL_LINES');
const tutorials=get('js/game/01-boot-core.js','TUTORIAL_STEPS');
const trials=get('js/game/01-boot-core.js','TRIALS');
const milestone=get('js/game/08-trials.js','courtCitationMilestone');
const languages=['en','es'],locales={},events={};
const config=json('locales/locales.json');
for(const lang of languages){
 locales[lang]={};for(const f of config[lang].files)Object.assign(locales[lang],json('locales/'+lang+'/'+f+'.json'));
 events[lang]={};for(const f of fs.readdirSync(path.join(game,'locales/events',lang)).filter(f=>f.endsWith('.json')))Object.assign(events[lang],json('locales/events/'+lang+'/'+f));
}
const tr=(s,lang='en')=>locales[lang][s]??events[lang][s]??s;
const bi=s=>({en:tr(s),es:tr(s,'es')});
const evt=(id,field)=>Object.fromEntries(languages.map(lang=>[lang,events[lang]['story.'+id+'.'+field]??'']));
const pairs=(en,es)=>({en,es});
const effects=(o,lang='en')=>Object.entries(o||{}).filter(([k,v])=>k!=='id'&&typeof v==='number').map(([k,v])=>tr(({morale:'Tribal morale',health:'Tribal health',faith:'Faith',stamina:'Energy'})[k]||k,lang)+' '+(v>0?'+':'')+v).join(' · ');
const cards=[],byId=new Map();
function add(o){if(byId.has(o.id))throw Error('Duplicate '+o.id);cards.push(o);byId.set(o.id,o);return o;}
const groupStory=id=>{
 if(['amalek','arad','failed-invasion','sihon','og','midian'].includes(id))return id==='amalek'||id==='sihon'||id==='og'?'Defends':'Attacks';
 if(['exodus-passover','red-sea','marah','elim','rephidim-rock','sinai-arrival','cloud-departs','twelve-spies','balaam-donkey','jordan-epilogue','aaron-death','moses-review'].includes(id))return 'Journeys';
 if(/manna|quail|water|offerings|craftsmen|tabernacle|census|camp|plague|ground-opens/.test(id))return 'Campings';
 return 'Story events';
};
for(const ev of story)add({id:'story:'+ev.id,group:groupStory(ev.id),type:'Story decision',earliest:ev.day,fixed:true,title:evt(ev.id,'title'),intro:evt(ev.id,'intro'),prompt:evt(ev.id,'prompt'),reference:evt(ev.id,'reference'),source:'locales/events/{en,es}/year-'+String(Math.ceil(ev.day/dayPerYear)).padStart(2,'0')+'.json',
 options:ev.choices.map(o=>({id:o.id,label:evt(ev.id,o.id),feedback:evt(ev.id,o.id+'.consequence'),effects:pairs(effects(o),effects(o,'es'))})),reveal:evt(ev.id,'reveal'),schedule:'Once on its authored day; acknowledged events do not repeat.'});
const stationDay=id=>stories.get(stationEvents.find(p=>p[0]===id)?.[1])?.day||null;
for(const st of stations)add({id:'journey:'+st.id,group:'Journeys',type:'Landmark arrival',earliest:stationDay(st.id),title:bi(st.title),intro:bi(st.text),prompt:bi(st.trial),reference:bi(st.scripture),source:'js/game/01-boot-core.js · STATIONS',schedule:'Once per landmark, after story acknowledgement and arrival requirements; actual arrival depends on play.',options:[{id:'arrive',label:bi('Continue journey'),feedback:bi('Arrival recorded. Continue the journey.'),effects:pairs(effects(st.blessing),effects(st.blessing,'es'))}]});
const opt=(id,label,feedback,extra={})=>({id,label:bi(label),feedback:bi(feedback),...extra});
for(const [id,b] of Object.entries(battles)){
 const f=foes[b.foe],earliest=stories.get(id)?.day;
 add({id:'battle:'+b.foe,group:b.mode==='defend'?'Defends':'Attacks',type:'Named encounter',earliest,title:bi(b.name),intro:bi(f.text),prompt:bi('Ask Moses to inquire before committing troops.'),reference:bi(f.scripture),source:'js/game/06-encounters.js · renderBattle / ATTACK_COUNSEL / SIEGE_BATTLES',schedule:'Named story-gated opportunity; optional battle timing and outcome depend on the player.',reveal:bi(b.body),options:[
 opt('inquire','Inquire',counsel[b.foe]||f.text),opt('muster','Muster','The host marches with what the tribes commit — no more, no less.'),
 opt('staff','Staff','Moses holds up the staff of God while the army fights (Exodus 17) — Moses is wounded if it fails.'),
 opt('withdraw','Withdraw','The army withdraws. The foe waits in their camp.'),
 opt('win','Victory','The attack succeeded.',{effects:pairs(effects(f.spoils),effects(f.spoils,'es')),outcome:true}),
 opt('lose','Defeat','The attack failed.',{outcome:true})
 ]});
}
for(const st of stations)for(let i=1;i<=2;i++){
 const id='practice-'+st.id+'-'+i;
 add({id:'battle:'+id,group:'Attacks',type:'Practice encounter',earliest:stationDay(st.id),title:pairs(st.name+' · Raider '+(i===1?'Outpost':'Supply Camp'),tr(st.name,'es')+' · '+tr(i===1?'Raider Outpost':'Raider Supply Camp','es')),intro:bi('A small hostile raider camp lies off the trail. Use this encounter to try inquiry, muster and the assault.'),prompt:bi('Ask Moses to inquire before committing troops.'),source:'js/game/01-boot-core.js · practiceRaiderId; js/game/06-encounters.js · renderBattle',schedule:'Optional practice encounter; appears near its area. No fixed fight count.',options:[opt('inquire','Inquire','Moses finds a hostile raiding party. You may send a small force against this camp.'),opt('muster','Muster','The host marches with what the tribes commit — no more, no less.'),opt('withdraw','Withdraw','The army withdraws. The foe waits in their camp.'),opt('win','Victory','The attack succeeded.',{outcome:true}),opt('lose','Defeat','The attack failed.',{outcome:true})]});
}
const defenseOpts=[opt('watch','Defend with the standing watch','Play the defense with no additional companies'),opt('muster','Companies from each tribe','Open the tribal muster — commit available Watch companies, then play the defense on the field'),opt('tribute','Tribute','You pay the raiders tribute. They withdraw without taking the camp.',{effects:bi('6 silver')}),opt('held','Victory','The defense held.',{outcome:true}),opt('breached','Defeat','The defense failed.',{outcome:true})];
for(const [id,title,schedule] of [['monthly','Monthly raid','Legacy monthly raid briefing; ordinary campaign raids are no longer triggered by month-end.'],['night','Night raid','Seeded weekly schedule: 0–3 night raids (10% quiet, 43% one, 36% two, 11% three); no first-day or Sabbath raids. Actual detection, resources and losses depend on play.']]){
 add({id:'defend:'+id,group:'Defends',type:'Raid council',earliest:2,title:bi(title),intro:bi('Camp clock paused — choose a defense before the raiders advance.'),prompt:bi('Choose stationed defenders, call available Watch companies, or negotiate tribute.'),reveal:bi('Already carried away before the alarm: {f} flocks, {m} manna, {s} silver.'),schedule,source:'js/game/09-gameplay.js · renderRaidDefense / resolveRaidDefense; js/siege.js · battleOutcomeHTML',options:defenseOpts});
}
add({id:'camp:muster',group:'Campings',type:'Daily assignment',earliest:1,title:bi('Assign the Tribes'),prompt:bi('Use Assign to fill a shortfall with idle crews.'),intro:bi('Based on the current crew plan, before tonight’s consumption.'),source:'js/game/10-muster.js · renderRoleMuster / confirmDailyRoles',schedule:'Daily morning muster; resource plan, shortfalls and crew delivery are state-dependent.',options:[opt('begin','Begin the day','Day {d} begins. The tribes take up their assigned work.'),opt('priority','Projected stores','Based on the current crew plan, before tonight’s consumption.'),opt('needs','Camp needs','Use Assign to fill a shortfall with idle crews.')]});
add({id:'camp:water',group:'Campings',type:'Conditional decision',earliest:1,title:bi('Water'),prompt:bi('Water'),intro:bi('Water crews draw from the local source. When it runs dry, move camp or ask God for water.'),source:'js/game/10-muster.js · resolveCampWaterChoice',schedule:'When local source is exhausted; prayer once per site, move when needed. Frequency depends on supplies.',options:[opt('pray','Pray','Water is provided: {n} units. Assign water crews to carry it to the camp.'),opt('move','Move camp','The camp moves to fresh ground. Review the new source before assigning crews.'),opt('blocked','Move camp','No fresh camp site is within reach.',{outcome:true})]});
for(const [kind,lines] of Object.entries(trialLines))lines.forEach((line,i)=>add({id:'elder:'+kind+':'+i,group:'Campings',type:'Elder discipline',earliest:1,title:bi('A matter before the elders'),intro:bi(line),prompt:bi('How will you respond?'),schedule:'Conditional on citizen trait, hoarding or lack of work; deterministic line by citizen index. Citizen behaviour was not simulated.',source:'js/game/08-trials.js · TRIAL_LINES / disciplineOffender',options:[
 opt('punish','Punish','Punished — order restored.',{effects:pairs('Faith +1.5 · Health −0.5','Fe +1.5 · Salud −0.5')}),
 opt('counsel','Counsel','Counseled — they repented.',{effects:pairs('65%: Faith +1.2 · Energy −2','65%: Fe +1.2 · Energía −2'),branches:[bi('Counsel refused — they remain defiant.')] }),
 opt('assign','Assign','Assigned to work.',{effects:pairs('Faith +0.3 · Energy −1','Fe +0.3 · Energía −1')}),
 opt('forgive','Forgive','Forgiven — mercy shown.',{effects:pairs('Health +0.5 · Faith −0.4','Salud +0.5 · Fe −0.4')})]}));
tutorials.forEach((v,i)=>add({id:'tutorial:'+i,group:'Tutorials & trials',type:'Tutorial step',title:bi(v.title),prompt:bi(v.text),source:'js/game/01-boot-core.js · TUTORIAL_STEPS',schedule:'Tutorial only; step '+(i+1)+' of '+tutorials.length+'.',options:[opt('next',i===tutorials.length-1?'Finish':'Next',tutorials[i+1]?.text||'Tutorial complete.')]}));
for(const v of trials)add({id:'trial:'+v.id,group:'Tutorials & trials',type:'Standalone trial',title:bi(v.title),intro:bi(v.text),prompt:bi(v.tag),source:'js/game/01-boot-core.js · TRIALS',schedule:'Standalone practice; not a scheduled campaign event.',options:v.steps.map((s,i)=>opt('step'+i,s.text,i<v.steps.length-1?v.steps[i+1].text:'Trial complete'))});
add({id:'report:monthly',group:'Reports',type:'Month report',earliest:8,title:bi('Monthly report'),intro:bi('Every seven days the month ends. Review successes, failures, who to punish, and what to fix next.'),prompt:bi('Continue journey'),source:'js/game/08-trials.js · buildMonthReport / closeReport',schedule:'Once at each completed month; followed by the available court and raid.',options:[opt('continue','Continue to Year {y}, {m}','The camp is stable. Keep following the pillar and gathering surplus.',{effects:pairs('Example stable-camp feedback; the report changes with actual conditions.','Ejemplo de campamento estable; el informe cambia según las condiciones reales.')})]});

// Exact legal variants through the same generator and localization as the game.
for(const f of ['data/bundle.js','js/rng.js','js/generator.js','js/engine.js','js/localization.js'])run(read('city-gate/'+f));
const CG=c.CityGate, data=await CG.Generator.withTorahRegister(c.CityGateData),gen=CG.Generator.create(data);
await CG.Locale.load(data);CG.Locale.setLanguage('es');
function courtCard(v,earliest,id='court:'+v.sig){
 CG.Locale.registerCases([v]); const l=s=>CG.Locale.text(s||''),b=s=>pairs(s||'',l(s));
 return {id,group:'Judgements',type:'City Gate case',title:b(v.title),intro:b(v.petition),prompt:b(v.question),reference:pairs(v.citations.join('; '),v.citations.map(r=>CG.Locale.reference(r)).join('; ')),evidence:b(v.evidence),hint:b(v.hint),source:'city-gate generator · '+v.templateId+' · '+v.sig,template:v.templateId,sig:v.sig,earliest,legalCategory:v.category,schedule:'Eligible after the cited laws are introduced. Selected by the seeded court engine; missed cases can return for review.',options:v.options.map(o=>({id:o.id,label:b(o.label),correct:o.id===v.correctId,
 feedback:b(o.id===v.correctId?v.rationale:(v.wrongRationale||v.rationale)),detail:b(o.id===v.correctId?[v.blessing?.title,v.blessing?.effect].filter(Boolean).join(' · '):[v.penalties[o.id]?.title,v.penalties[o.id]?.effect].filter(Boolean).join(' · ')),effects:pairs(effects(o.campEffects),effects(o.campEffects,'es'))}))};
}
const eligible=new Map();
for(const tpl of gen.templates){
 const refs=tpl.rules.flatMap(r=>r.citations||[]), gates=refs.map(milestone);
 const earliest=refs.length&&gates.every(x=>x!==null)?Math.max(stories.get('jethro').day,...gates.map(x=>stories.get(x)?.day||0)):null;
 eligible.set(tpl.id,earliest);
 const n=gen.combosOf(tpl).length*tpl.frames.length, state={seen:{},recentTemplates:[],stats:{byDomain:{}}},rng=CG.RNG.make('dialogue-catalogue:'+tpl.id);
 for(let i=0;i<n;i++){
  const v=gen.buildCase({rng,state,round:480,forceTemplateId:tpl.id});
  if(state.seen[v.sig])throw Error('Repeated variant in catalogue '+v.sig);state.seen[v.sig]=[1,0];
  add(courtCard(v,earliest));
 }
}
console.log('Catalogue legal signatures:',cards.filter(x=>x.group==='Judgements').length,'templates:',gen.templates.length);

// A complete controlled run, not an invented uniform frequency.
const output=execFileSync(process.execPath,[path.join(game,'tests/campaign-fast-forward.cjs'),'--mixed','--dialogue-audit','--seed=123456'],{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024});
const trace=JSON.parse(output.split('\n').find(l=>l.startsWith('DIALOGUE_TRACE ')).slice(15));
const result=JSON.parse(output.split('\n').find(l=>l.startsWith('RESULT ')).slice(7));
const counts={},sample=[];
for(const [n,row] of trace.entries()){
 const {case:v,...entry}=row;
 (counts[row.id]||=[]).push(row.day);
 if(v){entry.caseCard=courtCard(v,eligible.get(v.templateId),'sample:'+n);}
 sample.push(entry);
}
for(const [id,day] of result.namedOpportunities)sample.push({id:'battle:'+id,day,opportunity:true});
for(const card of cards){card.sampleDays=counts[card.id]||[];}

// Full source copy inventory, including all loaded locale strings and literal call sites.
// This is the fallback for dynamic templates and non-question UI, not a false schedule.
const inventory=new Map();
function classify(file,fn=''){
 const f=fn.toLowerCase();
 if(/raid|watch|defens|defend|sentry|tower/.test(f))return 'Defends';
 if(/battle|assault|foe|attack|siege/.test(f))return 'Attacks';
 if(/court|judge|judgement|gate/.test(f))return 'Judgements';
 if(/station|journey|route|pillar|halt|map|march/.test(f))return 'Journeys';
 if(/camp|muster|crew|tribe|build|disciplin|offender|resource|supply|collection/.test(f))return 'Campings';
 if(/report|weekly|chronicle|endgame|wellbeing/.test(f))return 'Reports';
 if(/story/.test(f))return 'Story events';
 if(/tutorial|trial/.test(f))return 'Tutorials & trials';
 if(/vitals|food|manna|water|hunger|health|surviv|night|dusk/.test(f))return 'Survival';
 if(/encounters|siege/.test(file))return 'Attacks';
 if(/muster/.test(file))return 'Campings';
 if(/journey|route|havens|world/.test(file))return 'Journeys';
 if(/judgement|city-gate/.test(file))return 'Judgements';
 if(/weekly|report/.test(file))return 'Reports';
 if(/survival|food-chronology/.test(file))return 'Survival';
 if(/story/.test(file))return 'Story events';
 if(/trials/.test(file))return 'Tutorials & trials';
 return 'Game UI';
}
function record(key,source,group){
 if(typeof key!=='string'||!key.trim())return;
 const sourceText=locales.en[key]??events.en[key]??key;
 const item=inventory.get(key)||{key,text:pairs(sourceText,locales.es[key]??events.es[key]??sourceText),groups:[],sources:[],uses:0};
 if(!item.groups.includes(group))item.groups.push(group);
 if(!item.sources.includes(source))item.sources.push(source);
 if(source.includes(':'))item.uses++;
 inventory.set(key,item);
}
function literals(node){if(!node)return[];if(node.type==='Literal'&&typeof node.value==='string')return[node.value];if(node.type==='TemplateLiteral'&&node.expressions.length===0)return[node.quasis[0].value.cooked];if(node.type==='ConditionalExpression')return [...literals(node.consequent),...literals(node.alternate)];return[];}
const jsFiles=[...fs.readdirSync(path.join(game,'js/game')).filter(f=>f.endsWith('.js')).map(f=>'js/game/'+f),'js/siege.js','js/weekly.js'];
for(const file of jsFiles){
 const src=read(file),ast=parse(src,{ecmaVersion:2023,locations:true});
 ancestor(ast,{CallExpression(node,ancestors){
  const name=node.callee.name;
  if(!['t','say','foodSentence','confirm','alert'].includes(name))return;
  const fn=[...ancestors].reverse().find(n=>n.type==='FunctionDeclaration')?.id.name||'';
  for(const arg of node.arguments.slice(0,name==='foodSentence'?2:1))for(const key of literals(arg))record(key,file+':'+node.loc.start.line+(fn?' · '+fn:''),classify(file,fn));
 }});
}
for(const match of read('index.html').matchAll(/data-i18n="([^"]+)"/g))record(match[1],'index.html:'+read('index.html').slice(0,match.index).split('\n').length,'Game UI');
for(const f of config.en.files){const terms=json('locales/en/'+f+'.json');for(const [key,value] of Object.entries(terms))if(typeof value==='string')record(key,'locales/en/'+f+'.json',classify(f));}
for(const [key,value] of Object.entries(events.en))if(typeof value==='string')record(key,'locales/events/en', 'Story events');
// Include all possible authored rulings and frames, including distractors not
// randomly selected for a concrete variant. Keep these distinct from shown cases.
for(const tpl of gen.templates){
 const raw=[...tpl.titles,...tpl.frames,...(tpl.questions||[]),tpl.hint,tpl.evidence,tpl.witness];
 for(const r of Object.values(tpl.rulings))raw.push(r.label,r.summary,r.penalty?.title,r.penalty?.effect);
 for(const r of tpl.rules)raw.push(r.question,r.rationale,r.wrongRationale,r.blessing?.title,r.blessing?.effect);
 for(const key of raw)if(typeof key==='string'&&key.trim()){
  record(key,'city-gate template '+tpl.id,'Judgements');
  const item=inventory.get(key);if(item.text.es===item.text.en)item.text.es=CG.Locale.text(key);
 }
}
const promptCounts={};for(const card of cards){const k=card.prompt?.en?.trim().replace(/\s+/g,' ');if(k)promptCounts[k]=(promptCounts[k]||0)+1;}
const payload={version,appVersion:APP_VERSION,calendar,cards,copy:[...inventory.values()],sample,promptCounts,meta:{source:`Actual ${version} source and locale content; controlled mixed seed 123456; controlled battle outcomes are not manual combat playtests.`,variantCount:cards.filter(x=>x.group==='Judgements').length,templateCount:gen.templates.length,storyCount:story.length,actualPetitions:result.petitions,actualDays:result.day,controlledBattles:result.controlledBattleOutcomes,playthroughSeed:123456}};
const template=fs.readFileSync(path.join(root,'scripts/dialogue-review-template.html'),'utf8');
const safe=JSON.stringify(payload).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
fs.writeFileSync(path.join(reviewDir,'dialogue-review.html'),template.replace('/*__MANNA_DIALOGUE_DATA__*/',()=>safe));
console.log('Wrote dialogue review:',cards.length,'structured cards;',inventory.size,'source-copy entries;',sample.length,'timeline records.');
