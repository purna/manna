// Active-version milestone B08-01. Inventory, not a completed Scripture audit.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const version=JSON.parse(fs.readFileSync(path.join(root,'scripts/game-version.json'),'utf8')).version;
const game=path.join(root,version),read=f=>fs.readFileSync(path.join(game,f),'utf8'),json=f=>JSON.parse(read(f));
const output=path.join(root,'docs',version+'-review-ledger.json');
const old=fs.existsSync(output)?JSON.parse(fs.readFileSync(output,'utf8')):{rows:[]};
const previous=new Map(old.rows.map(r=>[r.id,r]));
const dialogue=JSON.parse(fs.readFileSync(path.join(root,'examples/dialogue-review.html'),'utf8').split('<script id="data" type="application/json">')[1].split('</script>')[0]);
if(dialogue.version!==version)throw Error('Regenerate dialogue review first: npm run review:dialogues');
const ctx=vm.createContext({});
vm.runInContext(read('js/game/00-story-data.js'),ctx);
vm.runInContext(read('js/game/00-story-core.js'),ctx);
vm.runInContext(read('js/journey-geography.js'),ctx);
const story=vm.runInContext('STORY_SEQUENCE',ctx).map(x=>JSON.parse(JSON.stringify(x)));
const storyById=new Map(story.map(e=>[e.id,e]));
const lang=['en','es','he','ar'],catalogues={};
for(const l of lang){
 catalogues[l]={};
 for(const f of fs.readdirSync(path.join(game,'locales/events',l)).filter(f=>f.endsWith('.json')))Object.assign(catalogues[l],json('locales/events/'+l+'/'+f));
}
const entries=[],ids=new Set();
function record(row){
 if(ids.has(row.id))throw Error('Duplicate '+row.id);ids.add(row.id);
 const fingerprint=createHash('sha256').update(JSON.stringify(row)).digest('hex').slice(0,24);
 const prior=previous.get(row.id),same=prior?.fingerprint===fingerprint;
 entries.push({...row,fingerprint,status:same?prior.status:'Pending review',reviewer:same?prior.reviewer:'',findings:same?prior.findings:'',evidence:same?prior.evidence:'',previousReview:prior&&!same?{status:prior.status,reviewer:prior.reviewer,findings:prior.findings,evidence:prior.evidence}:prior?.previousReview||null});
}
function calendar(day){return day>0?{year:Math.floor((day-1)/84)+1,month:Math.floor(((day-1)%84)/7)+1,day:(day-1)%7+1,absoluteDay:day}:null;}
function localized(prefix,fields){return Object.fromEntries(lang.map(l=>[l,Object.fromEntries(fields.map(f=>[f,catalogues[l][prefix+f]||'']))]));}
for(const e of story){
 const p='story.'+e.id+'.',fields=['title','intro','prompt','reveal','reference',...e.choices.flatMap(c=>[c.id,c.id+'.consequence',...(e.tradeoff?[c.id+'.tradeoff']:[])]),...(e.legacyChoices||[]).flatMap(id=>[id,id+'.consequence'])];
 record({id:'story:'+e.id,category:'Narrative decision',source:'js/game/00-story-data.js; locales/events/*/year-'+String(calendar(e.day).year).padStart(2,'0')+'.json',reference:e.passages.join('; '),biblicalTiming:e.biblicalTiming,biblicalTimingNotes:Object.fromEntries(lang.map(l=>[l,catalogues[l]['story.timing.'+e.biblicalTiming]])),gameDate:calendar(e.day),unlock:'Authored scheduled day and story acknowledgement',dateConfidence:catalogues.en['story.timing.'+e.biblicalTiming],sourceType:'Biblical narrative with simulated player choices',localized:localized(p,fields),choices:e.choices,legacyChoices:e.legacyChoices||[]});
}
for(let y=1;y<=40;y++){
 const n=String(y).padStart(2,'0'),p='story.year.'+n+'.';
 record({id:'year:'+n,category:'Annual Chronicle',source:'locales/events/*/year-'+n+'.json',reference:story.filter(e=>calendar(e.day).year===y).map(e=>catalogues.en['story.'+e.id+'.reference']).filter(Boolean).join('; '),gameDate:{year:y},unlock:'Current or earlier game year',dateConfidence:'Compressed game year, not a historical calendar',sourceType:'Narrative summary and simulated gameplay guidance',localized:localized(p,['title','summary','focus','locations','timetable'])});
}
// Read the disclosure milestones from the actual source; this is disclosure,
// not an assertion that each stop was visited on a known Biblical date.
const milestones=JSON.parse(read('js/game/11-survival.js').match(/const milestones=(\[\[5,'marah'\][\s\S]*?\]);/)[1].replaceAll("'",'"'));
const atlas=JSON.parse(JSON.stringify(vm.runInContext("MannaJourneyGeography.itinerary('midian')",ctx)));
const traditional=JSON.parse(JSON.stringify(vm.runInContext("MannaJourneyGeography.itinerary('traditional')",ctx)));
for(const row of atlas){
 const gate=milestones.find(([order])=>order>=row.atlasOrder)?.[1];
 record({id:'itinerary:'+row.atlasOrder,category:'Numbers 33 itinerary',source:'js/journey-geography.js; js/game/11-survival.js · journeyAtlasLimit',reference:row.scripture,gameDate:row.atlasOrder<=4?null:calendar(storyById.get(gate)?.day),unlock:row.atlasOrder<=4?'Historical prologue from start':gate,dateConfidence:'Route disclosure only; exact camp date not established',sourceType:'Canonical station sequence; geography hypothesis',localized:{en:{title:row.name}},midian:row.site,traditional:traditional[row.atlasOrder-1].site});
}
const scripture=Object.fromEntries(lang.slice(1).map(l=>[l,json('locales/'+l+'/judgement/scripture.json')]));
const gate=read('js/game/08-trials.js').match(/function courtCitationMilestone\(ref\)\{[\s\S]*?\n\}/)[0];vm.runInContext(gate,ctx);
for(const f of fs.readdirSync(path.join(game,'city-gate/data/laws')).filter(f=>f.endsWith('.json')).sort()){
 for(const law of json('city-gate/data/laws/'+f).laws||[]){
  const reference=law.reading||law.reference,unlock=vm.runInContext('courtCitationMilestone('+JSON.stringify(reference)+')',ctx);
  const day=Math.max(storyById.get('jethro').day,storyById.get(unlock)?.day||0);
  record({id:'law:'+law.id,category:'Law register',source:'city-gate/data/laws/'+f,reference,gameDate:unlock===null?null:calendar(day),unlock:unlock===null?'Unmapped citation — review':'Jethro + '+(unlock||'ancestral source'),dateConfidence:'Eligibility gate, not an applicability ruling',sourceType:'Traditional 613-commandment index and Scripture excerpt',localized:{en:{excerpt:law.excerpt},...Object.fromEntries(lang.slice(1).map(l=>[l,{excerpt:scripture[l][law.id]||''}]))},indexReference:law.reference,readingContext:law.readingContext||null});
 }
}
const observances=JSON.parse(JSON.stringify(vm.runInContext('MannaObservances.definitions',ctx)));
const observanceCopy=Object.fromEntries(lang.map(l=>[l,json('locales/'+l+'/observances.json')]));
for(const ev of observances){
 const prefix='observance.'+ev.id+'.';
 record({id:'observance:'+ev.id,category:'Recurring appointed time',source:'js/game/00-story-core.js; locales/*/observances.json',reference:ev.reference.join('; '),gameDate:{month:ev.month||'every month',slots:ev.slots},unlock:'Priesthood acknowledged from year 2',dateConfidence:'Compressed calendar; biblical dates are displayed separately',sourceType:'Biblical observance with simulated or study-only treatment',localized:Object.fromEntries(lang.map(l=>[l,Object.fromEntries(['title','date','body'].map(k=>[k,observanceCopy[l][prefix+k]]))])),kind:ev.kind});
}
for(const card of dialogue.cards.filter(c=>!c.id.startsWith('story:'))){
 record({id:card.id,category:card.type,source:card.source,reference:card.reference?.en||'',gameDate:calendar(card.earliest),unlock:card.schedule||'',dateConfidence:'Gameplay scheduling; verify against cited source',sourceType:card.type==='Practice encounter'||card.type==='Raid council'?'Fictional gameplay':card.type==='City Gate case'?'Simulated legal exercise':'Review classification',localized:Object.fromEntries(['en','es'].map(l=>[l,Object.fromEntries(['title','intro','prompt','reference','reveal','evidence','hint'].map(f=>[f,card[f]?.[l]||'']))])),template:card.template||null,choices:card.options||[]});
}
const coverage=Object.fromEntries([...new Set(entries.map(r=>r.category))].map(k=>[k,entries.filter(r=>r.category===k).length]));
for(const [key,count] of Object.entries({'Narrative decision':66,'Annual Chronicle':40,'Numbers 33 itinerary':42,'Law register':613,'Recurring appointed time':10,'Landmark arrival':8,'Named encounter':6,'City Gate case':dialogue.meta.variantCount}))if(coverage[key]!==count)throw Error('Unexpected coverage '+key+': '+coverage[key]);
const result={version,appVersion:dialogue.appVersion,policy:'Pending review is not verified. Game dates and choices are simulated. Review original Scripture, context, translations, eligibility and source confidence. Edit reviewer/status/findings/evidence in this JSON; changes to source reset status and retain previous review.',coverage,rows:entries};
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
const columns=['id','category','reference','gameDate','unlock','dateConfidence','sourceType','source','en','es','he','ar','status','reviewer','findings','evidence','fingerprint'];
const csv=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const cell=(r,k)=>k==='gameDate'?JSON.stringify(r.gameDate):lang.includes(k)?Object.values(r.localized[k]||{}).filter(Boolean).join(' | '):r[k];
fs.writeFileSync(output.replace('.json','.csv'),'\ufeff'+[columns.map(csv).join(','),...entries.map(r=>columns.map(k=>csv(cell(r,k))).join(','))].join('\r\n')+'\r\n');
console.log('Review ledger:',entries.length,'unreviewed or carried-forward rows;',JSON.stringify(coverage));
