import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = file => fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const json = file => JSON.parse(src(file));
const story = vm.runInNewContext(src('js/game/00-story-data.js')+'\n'+src('js/game/00-story-core.js')+'\nMannaStory');
const clone = x => JSON.parse(JSON.stringify(x));
function campaign(day=1){
  return {day, story:story.newProgress(), events:{}, tribeStats:{Judah:{population:1000,unrest:50,health:70}, Levi:{population:100,unrest:10,health:95}}, faith:60,health:80,campWater:20,hydration:40,calf:0};
}
test('all 66 story dates, IDs, choices and translations are valid', () => {
  const en=json('locales/events/en.json'),es=json('locales/events/es.json'), manifest=json('locales/locales.json');
  assert.deepEqual(Object.keys(en).sort(),Object.keys(es).sort());
  for (const lang of ['en','es']){
    assert.equal(manifest[lang].events,'events/'+lang+'/common.json');
    assert.equal(manifest[lang].eventsDir,'events/'+lang);
  }
  assert.equal(story.events.length,66); assert.equal(new Set(story.events.map(e=>e.id)).size,66);
  let prior=0;
  for(const e of story.events){
    assert.ok(Number.isInteger(e.day) && e.day>prior && e.day<=3360); prior=e.day;
    assert.ok(e.choices.length>=2);
    assert.equal(new Set(e.choices.map(c=>c.id)).size,e.choices.length);
    for(const suffix of ['title','intro','prompt','reveal','reference',...e.choices.map(c=>c.id)]){
      const key='story.'+e.id+'.'+suffix;
      assert.ok(en[key]?.trim() && es[key]?.trim(),key);
      if (suffix!=='reference') assert.notEqual(en[key],es[key],key);
    }
    for(const c of e.choices) for(const k of ['morale','health','faith']) assert.ok(Number.isInteger(c[k]) && Math.abs(c[k])<=10);
  }
  assert.equal(prior,3360);
});
test('all 40 annual catalogues match the precise game calendar and preserve source strings',()=>{
  const expected = new Map(story.events.map(e=>[e.id,Math.floor((e.day-1)/84)+1]));
  for (const lang of ['en','es']){
    const source=json('locales/events/'+lang+'.json'), dir='locales/events/'+lang;
    const names=fs.readdirSync(new URL('../'+dir,import.meta.url)).filter(f=>/^year-\d{2}\.json$/.test(f)).sort();
    assert.deepEqual(names,Array.from({length:40},(_,i)=>'year-'+String(i+1).padStart(2,'0')+'.json'));
    const merged=json(dir+'/common.json');
    for (const key of Object.keys(merged)) assert.ok(!expected.has(key.split('.')[1]) && !/^story\.year\.\d{2}\./.test(key),key+' must belong to its year');
    const summaries=new Set(), focus=new Set();
    for (const y of Array.from({length:40},(_,i)=>i+1)){
      const file=json(dir+'/'+names[y-1]);
      const prefix='story.year.'+String(y).padStart(2,'0')+'.';
      for (const field of ['title','summary','locations','focus','timetable']) assert.ok(file[prefix+field]?.trim(),prefix+field);
      summaries.add(file[prefix+'summary']); focus.add(file[prefix+'focus']);
      for (const key of Object.keys(file)){
        const annual=key.match(/^story\.year\.(\d{2})\./);
        assert.equal(annual ? Number(annual[1]) : expected.get(key.split('.')[1]),y,key+' belongs to the wrong year');
        assert.ok(!Object.hasOwn(merged,key),key+' duplicated');
      }
      Object.assign(merged,file);
    }
    assert.equal(summaries.size,40,'every year should have an individual summary');
    assert.equal(focus.size,40,'every year should have an individual gameplay focus');
    const encounterNames=json('locales/'+lang+'/encounters.json');
    const code=src('js/game/06-encounters.js');
    const scheduled=[...code.slice(code.indexOf('const SIEGE_BATTLES = {'),code.indexOf('// The siege levels')).matchAll(/'([a-z-]+)':\s*\{[^}]*?name:'([^']+)'/g)];
    assert.equal(scheduled.length,6);
    for (const [,id,name] of scheduled){
      const day=story.byId.get(id).day;
      const year=Math.floor((day-1)/84)+1,month=Math.floor((day-1)/7)%12+1,d=(day-1)%7+1;
      const key='story.year.'+String(year).padStart(2,'0')+'.timetable';
      const line=source['story.annualEncounterLine'].replace('{m}',month).replace('{d}',d).replace('{name}',encounterNames[name]);
      assert.ok(source[key].includes(line),key+' missing scheduled encounter '+name);
    }
    assert.deepEqual(merged,source,'the yearly split must reproduce the complete '+lang+' source');
  }
});
test('Chronicle groups elapsed years, dated and undated visits, current schedule and actual daily records separately',()=>{
  const ui=src('js/game/20-story-events.js');
  const fn=ui.slice(ui.indexOf('function storyChronicleData('),ui.indexOf('function storyYearSection('));
  const boot=src('js/game/01-boot-core.js');
  const stations=boot.slice(boot.indexOf('const STATIONS = ['),boot.indexOf('const TRIBES = ['));
  const encCode=src('js/game/06-encounters.js');
  const schedule=encCode.slice(encCode.indexOf('const SIEGE_BATTLES = {'),encCode.indexOf('// The siege levels'));
  const currentDay=3;
  const input={
    day:84*39+12, // Year 40, month 2: no named encounter yet
    story:story.hydrate(null,84*39+12,{}),
    stationVisits:{sinai:{d:2},kadesh:{d:84*8+3},moab:{d:3360},elim:{d:0}},
    routeLog:['sinai','kadesh','marah','elim'],
    visited:[0,6,2,3],
    dayLog:[{day:84*39+11,attacks:[]},{day:84*4+1,attacks:[{label:'raid',success:true}]},{day:0}]
  };
  const ctx=vm.createContext({TOTAL_YEARS:40,TOTAL_DAYS:3360,DAYS_PER_MONTH:7,MONTHS_PER_YEAR:12,
    storyYearOf:d=>Math.floor((d-1)/84)+1, monthOfYear:d=>Math.floor((d-1)/7)%12+1,MannaStory:story,input});
  vm.runInContext(stations+'\n'+schedule+'\n'+fn,ctx);
  const result=vm.runInContext('storyChronicleData(input)',ctx);
  assert.equal(result.years.length,40);
  assert.equal(result.current,40);
  assert.equal(result.years[0].visits[0].station.id,'sinai');
  assert.equal(result.years[8].visits[0].station.id,'kadesh');
  assert.equal(result.years[39].visits.length,0,'future visit is not shown');
  assert.deepEqual(clone(result.undated.map(s=>s.id)),['marah','elim']);
  assert.equal(result.years[4].diary.length,1);
  assert.equal(result.years[39].diary.length,1);
  assert.equal(result.years[0].encounters[0].month,2);
  assert.deepEqual(clone(result.years[39].encounters.map(e=>e.day)),[],'future encounters are hidden');
  input.day=3322; input.story=story.hydrate(null,3322,{});
  const later=vm.runInContext('storyChronicleData(input)',ctx);
  assert.deepEqual(clone(later.years[39].encounters.map(e=>e.day)),[3312,3319,3321],'both named encounters in year 40 month 7 are retained');
  assert.equal(later.years[39].showSummary,false);
  assert.equal(result.years[39].showSummary,false,'current year full story summary must not reveal later events');
  assert.equal(result.years[9].showSummary,true);
  input.day=currentDay;
  const early=vm.runInContext('storyChronicleData(input)',ctx);
  assert.equal(early.years.length,1,'future annual sections are hidden');
  assert.equal(early.years[0].encounters.length,0);
  assert.equal(early.years[0].showSummary,false);
  assert.match(ui,/details.addEventListener\('toggle',load\)/,'past years load only when expanded');
});
test('entire 3360-day campaign resolves each milestone in strict order once',()=>{
  const s=campaign(), seen=[];
  for(let d=1;d<=3360;d++){
    s.day=d;
    const e=story.begin(s.story,d);
    if(!e) continue;
    seen.push(e.id);
    assert.equal(e.day,d);
    const c=story.choose(s,e.id,e.choices[0].id);assert.ok(c);
    assert.equal(story.choose(s,e.id,e.choices[0].id),null);
    assert.equal(story.acknowledge(s.story,e.id),true);
    assert.equal(story.acknowledge(s.story,e.id),false);
    assert.equal(story.begin(s.story,d),null);
    if(d<3360)assert.equal(story.finished(s.story),false);
  }
  assert.equal(seen.join(','),story.events.map(e=>e.id).join(','));
  assert.ok(story.finished(s.story));
});
test('a time jump cannot open a later event ahead of pending earlier milestones',()=>{
  const s=campaign(3360);
  assert.equal(story.begin(s.story,s.day).id,'exodus-passover');
  assert.equal(story.choose(s,'jordan-epilogue','support'),null);
});
test('decisions clamp health, faith and morale; population is unchanged',()=>{
  const s=campaign();
  s.tribeStats.Judah.unrest=1;s.tribeStats.Judah.health=99;s.faith=99;
  story.begin(s.story,1);
  const result=story.choose(s,'exodus-passover','support');
  assert.equal(s.tribeStats.Judah.unrest,0);assert.equal(s.faith,100);
  assert.equal(s.tribeStats.Judah.population,1000);
  assert.equal(s.tribeStats.Judah.health,99);
  assert.equal(result.effects.faith,1); assert.ok(result.effects.morale>0 && result.effects.morale<5);
});
test('legacy migration recaps past dates, preserves flags, and does not grant effects',()=>{
  const s=campaign(300); s.events={rock:true,law:true,calf:true};
  const before=clone(s.tribeStats);
  s.story=story.hydrate(null,s.day,s.events);
  assert.equal(s.story.completed['rephidim-rock'].source,'legacy');
  assert.equal(s.story.completed['first-tablets'].source,'recap');
  assert.equal(s.story.completed['second-tablets'].source,'recap');
  assert.equal(s.story.completed['bronze-serpent'],undefined);
  assert.deepEqual(s.tribeStats,before);
  assert.deepEqual(clone(story.hydrate(clone(s.story),s.day,s.events)),clone(s.story));
});
test('reload choosing and outcome phases, no reward replay',()=>{
  const s=campaign();
  story.begin(s.story,1);
  s.story=story.hydrate(clone(s.story),1);
  assert.equal(s.story.phase,'choosing');
  assert.ok(story.choose(s,'exodus-passover','support'));
  const after=clone(s.tribeStats);
  s.story=story.hydrate(clone(s.story),1);
  assert.equal(s.story.phase,'outcome');
  assert.equal(story.choose(s,'exodus-passover','support'),null);
  assert.deepEqual(s.tribeStats,after);
  assert.equal(story.acknowledge(s.story,'exodus-passover'),true);
  s.story=story.hydrate(clone(s.story),1);
  assert.equal(story.begin(s.story,1),null);
});
test('water miracle is a one-time relief, and both rock stories remain distinct',()=>{
  const event=story.byId.get('rephidim-rock');
  const s=campaign(event.day);
  s.story=story.hydrate(null,s.day,{});
  assert.equal(story.begin(s.story,s.day).id,event.id);
  assert.ok(story.choose(s,event.id,event.choices[0].id));
  assert.equal(s.campWater,100);assert.equal(s.hydration,100);
  s.campWater=20;
  assert.equal(story.choose(s,event.id,'support'),null);
  assert.equal(s.campWater,20);
  assert.ok(story.byId.get('meribah-rock').day>event.day);
});
test('old tribe scores migrate once, including preserved zero health',()=>{
  const rows={a:{health:0},b:{},c:{health:110}};
  story.initialiseHealth(rows,42);
  assert.deepEqual(rows,{a:{health:0},b:{health:42},c:{health:100}});
  story.initialiseHealth(rows,90);assert.equal(rows.b.health,42);
});
test('classic script order and production integration are present',()=>{
  const html=src('index.html');
  assert.ok(html.indexOf('00-story-data.js')<html.indexOf('00-story-core.js'));
  assert.ok(html.indexOf('00-story-core.js')<html.indexOf('04-state.js'));
  assert.ok(html.indexOf('20-story-events.js')<html.indexOf('18-loop.js'));
  assert.match(src('js/game/09-gameplay.js'),/if \(maybeOpenStory\(\)\) return;/);
  assert.match(src('js/game/12-save.js'),/story:state\.story/);
  assert.match(src('js/game/12-save.js'),/MannaStory\.hydrate/);
  assert.doesNotMatch(src('js/game/11-survival.js'),/endGame\(true|const STORY_EVENTS|function handleEventAction/);
  assert.match(src('js/game/20-story-events.js'),/await storySaveNow\(\)/);
});
test('real locale loader lazily selects Spanish event text, supports switching, and falls back to English',async()=>{
  const requests=[]; let omitSpanish=false;
  const ctx=vm.createContext({
    URLSearchParams, location:{search:'?lang=es'},
    localStorage:{getItem:()=>null,setItem:()=>{}},
    document:{documentElement:{lang:'en'},querySelectorAll:()=>[]},
    fetch:async path=>{
      requests.push(path);
      if (omitSpanish && path==='locales/events/es/year-02.json') return {ok:false};
      try { const data=json(path); return {ok:true,json:async()=>data}; }
      catch {return {ok:false};}
    }
  });
  vm.runInContext(src('js/game/00-story-data.js')+'\n'+src('js/i18n.js'),ctx);
  await vm.runInContext('I18N.ready',ctx);
  assert.equal(vm.runInContext('I18N.eventsReady',ctx),true);
  assert.equal(requests.filter(p=>p.includes('/year-')).length,0);
  assert.equal(await vm.runInContext('I18N.ensureEventsYear(40)',ctx),true);
  assert.equal(vm.runInContext("t('story.bronze-serpent.title')",ctx),'La serpiente de bronce');
  assert.deepEqual(requests.filter(p=>p.includes('/year-')),['locales/events/en/year-40.json','locales/events/es/year-40.json']);
  await vm.runInContext("I18N.setLocale('en')",ctx);
  assert.equal(vm.runInContext("t('story.bronze-serpent.title')",ctx),'The bronze serpent');
  assert.equal(requests.filter(p=>p.includes('/year-')).length,2,'already loaded years must not refetch');
  // Loading a new year in English must also hydrate Spanish on language change.
  assert.equal(await vm.runInContext('I18N.ensureEventsYear(10)',ctx),true);
  await vm.runInContext("I18N.setLocale('es')",ctx);
  const y10=story.events.find(e=>Math.floor((e.day-1)/84)+1===10);
  assert.equal(vm.runInContext("t('story."+y10.id+".title')",ctx),json('locales/events/es.json')['story.'+y10.id+'.title']);
  omitSpanish=true;
  assert.equal(await vm.runInContext('I18N.ensureEventsYear(2)',ctx),true);
  const y2=story.events.find(e=>Math.floor((e.day-1)/84)+1===2);
  assert.equal(vm.runInContext("t('story."+y2.id+".title')",ctx),json('locales/events/en.json')['story.'+y2.id+'.title']);
  assert.equal(await vm.runInContext('I18N.ensureEventsYear(3)',ctx),true,'a quiet year has an annual summary');
  assert.equal(vm.runInContext("t('story.year.03.title')",ctx),'Aprender a perseverar');
  assert.equal(await vm.runInContext('I18N.ensureEventsYear(41)',ctx),false);
});
test('all changed classic runtime scripts parse without Vite transformation',()=>{
  for(const file of ['js/i18n.js','js/game/00-story-data.js','js/game/00-story-core.js',
    'js/game/01-boot-core.js','js/game/04-state.js','js/game/07-time.js','js/game/08-trials.js','js/game/09-gameplay.js',
    'js/game/10-muster.js','js/game/11-survival.js','js/game/12-save.js','js/game/14-entities.js',
    'js/game/16-input.js','js/game/17-overlays.js','js/game/20-story-events.js']) {
    assert.doesNotThrow(()=>new vm.Script(src(file),{filename:file}));
  }
});

test('all narrative introductions fit the concise reading range and retain individual prompts, chapters and artwork',()=>{
  const en=json('locales/events/en.json'), es=json('locales/events/es.json');
  const ui=src('js/game/20-story-events.js');
  const ids=new Set();
  for(const event of story.events){
    const key='story.'+event.id+'.';
    assert.ok(Number.isInteger(event.chapter) && event.chapter>=1 && event.chapter<=6);
    assert.ok(en['story.chapter.'+event.chapter] && es['story.chapter.'+event.chapter]);
    assert.match(ui,new RegExp('\\b'+event.icon+':'),event.id+' artwork');
    for(const lang of [en,es]){
      const words=lang[key+'intro'].trim().split(/\s+/).length;
      // The editorial pass uses short paragraphs (typically 40–80 words) rather than padded exposition.
      assert.ok(words>=35 && words<=95,event.id+' '+words+' words');
      assert.ok(lang[key+'prompt'].endsWith('?'),event.id+' prompt');
    }
    assert.ok(!ids.has(en[key+'prompt']),event.id); ids.add(en[key+'prompt']);
    assert.ok(event.choices.length>=2 && event.choices.length<=3);
  }
  assert.ok(new Set(story.events.map(e=>e.icon)).size>=15);
  assert.equal(story.events.filter(e=>e.choices.length===3).length,15);
});
test('every decision can be saved, restored and acknowledged without a second reward',()=>{
  let checked=0;
  for(const event of story.events){
    for(const choice of event.choices){
      const s=campaign(event.day); s.story=story.hydrate(null,s.day,{});
      assert.equal(story.begin(s.story,s.day).id,event.id);
      const before=Object.values(s.tribeStats).map(row=>row.population);
      const result=story.choose(s,event.id,choice.id);
      assert.ok(result,event.id+'/'+choice.id);
      assert.ok(Object.values(result.effects).every(Number.isFinite));
      assert.deepEqual(Object.values(s.tribeStats).map(row=>row.population),before);
      s.story=story.hydrate(clone(s.story),s.day,s.events);
      assert.equal(s.story.phase,'outcome');
      assert.equal(s.story.completed[event.id].choiceId,choice.id);
      assert.equal(story.choose(s,event.id,choice.id),null);
      assert.equal(story.acknowledge(s.story,event.id),true);
      assert.equal(story.acknowledge(s.story,event.id),false);
      checked++;
    }
  }
  assert.equal(checked,147);
});
test('all story IDs and dates match the original implementation plan',()=>{
  const plan=fs.readFileSync(new URL('../../docs/patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md',import.meta.url),'utf8');
  const rows=[...plan.matchAll(/^\| (\d+)\.(\d+)\.(\d+) \| ([\w-]+) \|/gm)];
  assert.equal(rows.length,66);
  assert.deepEqual(clone(story.events.map(e=>[e.id,e.day])),rows.map(([,y,m,d,id])=>[id,(Number(y)-1)*84+(Number(m)-1)*7+Number(d)]));
});
test('legacy recaps preserve early, late and final completed progress',()=>{
  for(const day of [1,85,792,3314,3360]){
    const s=campaign(day); s.story=story.hydrate(null,day,{});
    assert.equal(Object.keys(s.story.completed).length,story.events.filter(e=>e.day<day).length);
    assert.equal(story.begin(s.story,day)?.day,story.events.find(e=>e.day===day)?.day);
    const finished=story.hydrate(null,day,{jordan:true});
    assert.equal(finished.completed['jordan-epilogue'].source,'legacy');
  }
  const complete=story.hydrate(null,3360,{rock:true,law:true,calf:true,jordan:true});
  assert.equal(story.finished(complete),true);
});
test('week transition receives the real tracking record before clearing it',()=>{
  const code=src('js/game/08-trials.js');
  const segment=code.slice(code.indexOf('    if (window.MannaWeekly && state.weekly)'),code.indexOf('    // Campaign raids are scheduled at night'));
  assert.ok(segment.length>0);
  let received;
  const ctx=vm.createContext({t:s=>s,
    window:{MannaWeekly:true}, state:{weekly:{},campWater:90,sick:1,monthTracking:{raids:2,gateGood:3,gatePoor:1,tribeRebellions:1,stolen:4,flocksLost:2}},
    daysShort:1, say(){}, weeklyRaidLossShare:()=>0.1, MannaWeekly:{normalizeWeekEvents:e=>e,resolveWeek:(state,e)=>{received=e; return {state,report:{notes:[]}}}}
  });
  vm.runInContext('(function(){'+segment+'})()',ctx);
  assert.equal(received.raids,2);
  assert.equal(received.judgementsGood,3);
  assert.equal(received.stolen,6);
});

test('closing a monthly report opens only the court, then the raid on court close',()=>{
  const code=src('js/game/08-trials.js');
  const close=code.slice(code.indexOf('function closeReport(){'),code.indexOf('/* ---- Court at the City Gate'));
  const gate=code.slice(code.indexOf('function closeGateCourt('),code.indexOf('function tribeRebellion('));
  let court=0,raid=0,cleared=[];
  const state={mode:'report',monthTracking:{daysFed:0}};
  const original=state.monthTracking;
  const ctx=vm.createContext({state,$:id=>({classList:{remove:()=>cleared.push(id)}}),gateApi:null,
    campaignCourtAvailable:()=>true,updateHud(){},saveGame(){},updateStageMenu(){},openGateCourt(){court++;state.mode='gate'},maybeSiegeMonth(){raid++;state.mode='siege'}});
  vm.runInContext(close+'\n'+gate+'\ncloseReport()',ctx);
  assert.equal(court,1);assert.equal(raid,0);assert.equal(state.mode,'gate');assert.equal(state.monthTracking,original);
  vm.runInContext('closeGateCourt()',ctx);
  assert.equal(raid,1);assert.equal(state.mode,'siege');
  assert.deepEqual(cleared,['reportOverlay','gateOverlay']);
  assert.match(src('js/game/16-input.js'),/if \(state.mode !== 'playing'\) return;\s+if \(defenseDockOpen/);
});
test('original legacy save is retained verbatim, and never overwritten by subsequent saves',()=>{
  const code=src('js/game/12-save.js');
  const fragment=code.slice(code.indexOf('const STORY_MIGRATION_BACKUP_KEY'),code.indexOf('function updateStoryBackupButton'));
  const values=new Map(),localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const ctx=vm.createContext({SAVE_KEY:'save',localStorage});
  vm.runInContext(fragment,ctx);
  const initial='{"v":4,"day":792,"health":77}';
  ctx.initial=initial;
  vm.runInContext('retainPreStorySave(initial)',ctx);
  assert.equal(values.get('save:pre-story'),initial);
  vm.runInContext('retainPreStorySave(JSON.stringify({v:4,day:793}))',ctx);
  assert.equal(values.get('save:pre-story'),initial);
  assert.match(code,/retainPreStorySave\(localStorage.getItem\(sourceKey\)\)/);
  assert.match(code,/retainPreStorySave\(text\)/);
});

test('practical leadership dilemmas have competing benefits and costs in both languages',()=>{
  const selected=story.events.filter(e=>e.tradeoff);
  assert.equal(selected.length,23);
  assert.equal(selected.reduce((sum,e)=>sum+e.choices.length,0),54);
  const en=json('locales/events/en.json'),es=json('locales/events/es.json');
  for(const event of selected){
    assert.ok(event.legacyChoices.length>=2);
    assert.ok(event.choices.every(c=>!event.legacyChoices.includes(c.id)));
    for(const oldId of event.legacyChoices)assert.ok(en['story.'+event.id+'.'+oldId]&&es['story.'+event.id+'.'+oldId]);
    for(const choice of event.choices){
      const vector=[choice.morale,choice.health,choice.faith];
      assert.ok(vector.some(n=>n>0)&&vector.some(n=>n<0),event.id+'/'+choice.id);
      for(const other of event.choices.filter(x=>x!==choice)){
        assert.ok(['morale','health','faith'].some(k=>choice[k]>other[k]),'Dominated choice: '+event.id+'/'+choice.id);
      }
      const key='story.'+event.id+'.'+choice.id+'.tradeoff';
      assert.ok(en[key]&&es[key]&&en[key]!==es[key],key);
      const state=campaign(event.day);state.story=story.hydrate(null,state.day);
      state.tribeStats={a:{population:1000,unrest:50,health:50},b:{population:200,unrest:50,health:50}};
      state.faith=50;story.begin(state.story,state.day);
      const result=story.choose(state,event.id,choice.id);
      const expected={morale:choice.morale,health:choice.health,faith:choice.faith};
      if(event.waterRelief){Object.assign(expected,{water:80,hydration:60});assert.equal(state.campWater,100);assert.equal(state.hydration,100);}
      assert.deepEqual(clone(result.effects),expected);
      assert.ok(story.acknowledge(state.story,event.id));
    }
  }
  assert.equal(story.byId.get('golden-calf').tradeoff,undefined);
  assert.equal(story.byId.get('commandments').tradeoff,undefined);
  assert.equal(story.byId.get('sabbath-manna').tradeoff,undefined);
});
test('retired Elim answers preserve completed and pending outcomes without replaying or relabelling',()=>{
  const saved=campaign(30);saved.story=story.hydrate(null,30);
  const old={source:'choice',choiceId:'neglect',day:4,effects:{morale:-5,health:-4,faith:-2},acknowledged:true};
  saved.story.completed.elim=old;
  const resumed=story.hydrate(clone(saved.story),30);
  assert.deepEqual(clone(resumed.completed.elim),old);
  assert.equal(story.next(resumed,30),null);
  const interrupted=campaign(4);interrupted.story=story.hydrate(null,4);
  interrupted.story.completed.elim={...old,acknowledged:false};
  interrupted.story.pendingId='elim';interrupted.story.phase='outcome';
  interrupted.story=story.hydrate(clone(interrupted.story),4);
  assert.equal(interrupted.story.phase,'outcome');
  assert.equal(interrupted.story.completed.elim.choiceId,'neglect');
  const before=clone(interrupted.tribeStats);
  assert.equal(story.choose(interrupted,'elim','neglect'),null);
  assert.ok(story.acknowledge(interrupted.story,'elim'));
  assert.deepEqual(clone(interrupted.tribeStats),before);
  const fresh=campaign(4);fresh.story=story.hydrate(null,4);story.begin(fresh.story,4);
  assert.equal(story.choose(fresh,'elim','neglect'),null,'retired ID must not be a selectable option');
  assert.equal(json('locales/events/en.json')['story.elim.neglect'],'Let each household fend for itself');
});
test('tradeoff effects report actual clipped values near the health and morale caps',()=>{
  const s=campaign(4);s.story=story.hydrate(null,4);
  s.tribeStats={a:{population:100,unrest:0,health:100}};s.faith=100;
  story.begin(s.story,4);const result=story.choose(s,'elim','equal-share');
  assert.deepEqual(clone(result.effects),{morale:0,health:-2,faith:0});
  assert.equal(s.tribeStats.a.health,98);
});

test('every selectable and retired story choice explains its simulated consequences in English and Spanish',()=>{
  const allChoices=story.events.flatMap(event=>[...event.choices.map(c=>c.id),...(event.legacyChoices||[])].map(id=>({event,id})));
  assert.equal(story.events.reduce((n,event)=>n+event.choices.length,0),147);
  assert.equal(allChoices.length,201);
  for (const lang of ['en','es']){
    const source=json('locales/events/'+lang+'.json');
    const explanations=[];
    for(const {event,id} of allChoices){
      const key='story.'+event.id+'.'+id+'.consequence';
      const year=String(Math.floor((event.day-1)/84)+1).padStart(2,'0');
      const text=source[key];
      assert.ok(text && text.split(/\s+/).length>=18,key);
      assert.equal(json('locales/events/'+lang+'/year-'+year+'.json')[key],text,key);
      assert.notEqual(text,source['story.'+event.id+'.'+id],key);
      explanations.push(text);
    }
    assert.equal(new Set(explanations).size,allChoices.length);
    for(const key of ['story.explanation','story.simulatedEffects','story.waterReliefExplanation'])
      assert.equal(source[key],json('locales/events/'+lang+'/common.json')[key]);
  }
  const en=json('locales/events/en.json'),es=json('locales/events/es.json');
  for(const {event,id} of allChoices)assert.notEqual(en['story.'+event.id+'.'+id+'.consequence'],es['story.'+event.id+'.'+id+'.consequence']);
});

test('outcome and Chronicle render the saved choice explanation, keep history separate, and identify independent water relief',()=>{
  const ui=src('js/game/20-story-events.js'), code=ui.slice(ui.indexOf('function storyChoiceExplanation('),ui.indexOf('function storyEffects('));
  assert.match(ui,/storyChoiceExplanation\(item,ev,record\)/);
  assert.match(ui,/storyChoiceExplanation\(details,ev,record\)/);
  for(const lang of ['en','es']){
    const copy=json('locales/events/'+lang+'.json'), parent=[];
    const ctx=vm.createContext({
      parent, ev:story.byId.get('exodus-passover'),
      record:{choiceId:'neglect',effects:{morale:-5,health:0,faith:-3}},
      t:key=>copy[key]||key,
      storyNode:(tag,text,container,cls)=>{const node={tag,text,cls,children:[]};(Array.isArray(container)?container:container.children).push(node);return node;}
    });
    vm.runInContext(code+'\nstoryChoiceExplanation(parent,ev,record)',ctx);
    assert.equal(parent[0].children[0].text,copy['story.explanation']);
    assert.equal(parent[0].children[1].text,copy['story.exodus-passover.neglect.consequence']);
    assert.equal(parent[0].children.length,2,'only the actual decision explanation belongs in the story result');
    const settings=json('locales/'+lang+'/ui.json'),english=json('locales/events/en/common.json');
    for(const key of ['story.simulationBrief','story.gameDetails','story.simulatedEffects','story.average','story.sourceNote']){
      assert.equal(settings[english[key]],copy[key]);
      assert.ok(src('index.html').includes(english[key]),key);
    }
    ctx.ev=story.byId.get('elim');ctx.record={choiceId:'neglect',effects:{morale:-5,health:-4,faith:-2}};
    vm.runInContext('storyChoiceExplanation(parent,ev,record)',ctx);
    assert.equal(parent[1].children[1].text,copy['story.elim.neglect.consequence']);
    ctx.ev=story.byId.get('rephidim-rock');ctx.record={choiceId:'support',effects:{water:77,hydration:35,morale:0,health:0,faith:0}};
    vm.runInContext('storyChoiceExplanation(parent,ev,record)',ctx);
    assert.equal(parent[2].children[2].text,copy['story.waterReliefExplanation']);
    ctx.record={source:'legacy'};
    vm.runInContext('storyChoiceExplanation(parent,ev,record)',ctx);
    assert.equal(parent.length,3,'a recap without a chosen outcome must not fabricate one');
  }
});

test('every story has a source link and distinct biblical timing in four languages',()=>{
 const source=src('js/game/20-story-events.js');
 const a=source.indexOf('function storySourceUrl('),b=source.indexOf('function storySourceDetails(',a);
 const ctx=vm.createContext({}),boot=src('js/game/01-boot-core.js');
 vm.runInContext(boot.slice(boot.indexOf('const SCRIPTURE_TEXT_CACHE'),boot.indexOf('function scriptureToggle')),ctx);
 vm.runInContext(source.slice(a,b),ctx);
 for(const ev of story.events){
  assert.ok(ev.passages?.length,ev.id);
  for(const reference of ev.passages){
   assert.match(reference,/^(Exodus|Leviticus|Numbers|Deuteronomy|Joshua) \d+(?::\d+)?(?:-\d+(?::\d+)?)?$/);
   for(const lang of ['en','es','he','ar']){
    const url=new URL(ctx.storySourceUrl(reference,lang));
    assert.equal(url.protocol,'https:');
    if(lang==='he')assert.equal(url.hostname,'www.sefaria.org');
    else{assert.equal(url.hostname,'www.biblegateway.com');assert.equal(url.searchParams.get('search'),reference);assert.equal(url.searchParams.get('version'),{en:'KJV',es:'RVA',ar:'AVD'}[lang]);}
   }
  }
  for(const lang of ['en','es','he','ar']){
   const common=json('locales/events/'+lang+'/common.json');
   assert.ok(common['story.timing.'+ev.biblicalTiming]?.trim(),ev.id+' '+lang);
   assert.ok(common['story.sourceNote']&&common['story.gameDateLabel']&&common['story.sourceHeading']);
  }
 }
 assert.equal(story.byId.get('korah-challenge').biblicalTiming,'undated');
 assert.equal(story.byId.get('miriam-death').biblicalTiming,'miriam-month');
 assert.equal(story.byId.get('aaron-death').biblicalTiming,'aaron-date');
 assert.equal(story.byId.get('jordan-epilogue').biblicalTiming,'jordan-date');
 assert.deepEqual(Array.from(story.byId.get('law-restated').passages),['Deuteronomy 5-26']);
 assert.match(source,/storySourceDetails\(item,ev\)/);
 assert.match(source,/storySourceDetails\(details,ev\)/);
});

test('new practical dilemmas preserve retired saves and have localized forecasts and explanations',()=>{
 const ids=['rephidim-rock','sinai-arrival','first-tablets','radiant-face','tabernacle-instructions','tabernacle-raised','seventy-elders','miriam-death','second-census','joshua-appointed'];
 for(const id of ids){
   const ev=story.byId.get(id);assert.ok(ev.tradeoff);
   const year=String(Math.floor((ev.day-1)/84)+1).padStart(2,'0');
   for(const lang of ['en','es','he','ar']){
     const copy=json('locales/events/'+lang+'/year-'+year+'.json');
     for(const choice of ev.choices)for(const suffix of ['', '.tradeoff','.consequence'])assert.ok(copy['story.'+id+'.'+choice.id+suffix]?.trim(),lang+' '+id+' '+choice.id+suffix);
     for(const retired of ev.legacyChoices)assert.ok(copy['story.'+id+'.'+retired+'.consequence']?.trim(),lang+' '+retired);
   }
   const s=campaign(ev.day);s.story=story.hydrate(null,ev.day);
   for(const old of ev.legacyChoices){
     const saved=clone(s.story);const record={source:'choice',choiceId:old,day:ev.day,effects:{morale:3,health:-1,faith:2},acknowledged:false};
     saved.completed[id]=record;saved.pendingId=id;saved.phase='outcome';
     const hydrated=story.hydrate(saved,ev.day);
     assert.deepEqual(clone(hydrated.completed[id]),record);
     assert.equal(hydrated.phase,'outcome');assert.ok(story.acknowledge(hydrated,id));
   }
 }
});
