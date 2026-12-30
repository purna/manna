import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read = p => fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json = p => JSON.parse(read(p));
const part = (file,start,end) => {
  const s=read('js/game/'+file+'.js'), a=s.indexOf(start), b=s.indexOf(end,a);
  assert.ok(a>=0 && b>a, file+' '+start);
  return s.slice(a,b);
};
async function setup(){
  const elements=new Map();
  const make=()=>({innerHTML:'',textContent:'',classList:{add(){},remove(){}},setAttribute(){},addEventListener(){},remove(){}});
  const $=id=>{if(!elements.has(id)) elements.set(id,make());return elements.get(id)};
  let banner;
  const state={mode:'playing',player:{x:72,y:72},day:1,stationIndex:0,routeLog:[],visited:new Set(),health:50,hydration:50,campWater:0,warmth:10,faith:30,manna:0,score:0};
  const ctx=vm.createContext({
    $, state, URLSearchParams, location:{search:'?lang=es'},
    localStorage:{getItem:()=>null,setItem(){}},
    document:{documentElement:{lang:'en'},querySelectorAll:()=>[],getElementById:()=>null,createElement:make,body:{appendChild(el){banner=el},classList:{remove(){}}}},
    fetch:async p=>{try{return {ok:true,json:async()=>json(p)}}catch{return {ok:false}}},
    mannaEnabled:()=>true,clamp:(v,min,max)=>Math.min(max,Math.max(min,v)), settledYaw:()=>0,dist:()=>5,canEnterStation:()=>true,journeyStationCompleted(){},fmtDist:()=>'125 m',
    setTimeout(){},playSfx(){},revealAround(){},updateHud(){},
  });
  vm.runInContext(read('js/i18n.js'),ctx);
  await vm.runInContext('I18N.ready',ctx);
  vm.runInContext(part('01-boot-core','const STATIONS =','const TRIBES =')+
    part('01-boot-core','const TRIALS =','function seedTribeStats')+
    part('04-state','function foodLabel','function foodSentence')+
    part('05-havens','function escapeHtml','function loadAppSettings')+
    part('05-havens','function showQuest','let activeAboutTab')+
    part('11-survival','function openStation','function advanceStation')+
    part('08-trials','function openTrials','function closeTrials')+
    '\nfunction currentStation(){return STATIONS[state.stationIndex]}',ctx);
  vm.runInContext(part('01-boot-core','const SCRIPTURE_TEXT_CACHE','function scriptureToggle'),ctx);
  return {ctx,state,$,getBanner:()=>banner};
}
test('all eight quests use localized station names and description in the actual banner',async()=>{
  const {ctx,state,getBanner}=await setup();
  for(let i=0;i<8;i++){
    state.stationIndex=i;
    vm.runInContext('showQuest(currentStation())',ctx);
    const actual=getBanner().innerHTML;
    const station=vm.runInContext('currentStation()',ctx);
    const title=vm.runInContext("t('Go up to {name}',{name:t(currentStation().name)})",ctx);
    const desc=vm.runInContext('t(currentStation().trial)',ctx);
    assert.ok(actual.includes(title),station.id);
    assert.ok(actual.includes(desc),station.id);
    assert.notEqual(desc,station.trial,station.id);
    assert.ok(!actual.includes('Go up to '),station.id);
  }
  state.stationIndex=0;
  vm.runInContext('showQuest(currentStation())',ctx);
  assert.match(getBanner().innerHTML,/Sube a Monte Sinaí/);
  assert.match(getBanner().innerHTML,/Toma decisiones que fortalezcan la fe/);
  await vm.runInContext("I18N.setLocale('en')",ctx);
  vm.runInContext('showQuest(currentStation())',ctx);
  assert.match(getBanner().innerHTML,/Go up to Mount Sinai/);
  assert.match(getBanner().innerHTML,/Make choices that support faith/);
});
test('station panels and reward labels translate without changing blessings',async()=>{
  const {ctx,state,$}=await setup();
  for(let i=0;i<8;i++){
    state.stationIndex=i;
    vm.runInContext('openStation()',ctx);
    const station=vm.runInContext('currentStation()',ctx);
    for(const [field,el] of [['scripture','stationKicker'],['title','stationTitle'],['text','stationText'],['trial','stationTrial']]){
      assert.equal($(el).textContent,await vm.runInContext('t(currentStation().'+field+')',ctx),station.id+field);
      assert.notEqual($(el).textContent,station[field],station.id+field);
    }
    assert.match($('stationBlessing').textContent,/Bendición:/);
    assert.doesNotMatch($('stationBlessing').textContent,/Wellbeing|Faith|Manna|Camp water|Water restored|Warmth/);
  }
  assert.equal(state.score,800);
  assert.equal(state.visited.size,8);
});
test('wilderness trial cards use the translated title, description and tag',async()=>{
  const {ctx,$}=await setup();
  vm.runInContext('openTrials()',ctx);
  for(const def of vm.runInContext('TRIALS',ctx)){
    for(const field of ['title','text','tag']){
      const es=vm.runInContext('t('+JSON.stringify(def[field])+')',ctx);
      assert.notEqual(es,def[field]);
      assert.ok($('trialList').innerHTML.includes(es));
    }
  }
});

test('all historical map articles and route summaries are available in Spanish',async()=>{
  const {ctx}=await setup();
  for(const file of ['js/lore/locations.json','js/lore/foes.json']){
    const raw=json(file);
    for(const article of [raw,...(raw.locations||raw.foes||[])]){
      for(const field of ['name','also','summary','history','scripture','intro']){
        const key=article[field];if(!key)continue;
        assert.ok(vm.runInContext('Object.hasOwn(I18N.catalogs.es,'+JSON.stringify(key)+')',ctx),article.id+' '+field);
        if(['summary','history','intro'].includes(field))assert.notEqual(vm.runInContext('t('+JSON.stringify(key)+')',ctx),key,article.id+' '+field);
      }
    }
  }
  const route=vm.runInNewContext(read('js/locations-route.js')+'\nwindow.MANNA_ROUTE',{window:{}});
  for(const halt of route.halts){
    for(const field of ['name','summary','region']) if(halt[field]) assert.ok(vm.runInContext('Object.hasOwn(I18N.catalogs.es,'+JSON.stringify(halt[field])+')',ctx),halt.id+' '+field);
  }
});

test('monthly and annual report copy is localized while statistics remain unchanged',async()=>{
  const {ctx,state}=await setup();
  Object.assign(ctx,{DAYS_PER_MONTH:7,TRIBES:[{name:'Judah'}],totalPopulation:()=>123,totalLivestock:()=>10,totalHoard:()=>4,buildOffenders:()=>[],buildFixList:()=>[],yearOfMonth:()=>1,monthOfYear:()=>12,window:{}});
  Object.assign(state,{monthTracking:{population:100,livestock:8,faith:45,health:80,daysFed:5,daysShort:2,mannaGathered:9,attacks:1,stolen:2,tribeRebellions:1},yearTracking:{mannaGathered:90,waterDrawn:40,monthsFed:10,raidersDefeated:2,raids:3,stolen:2},faith:60,health:80,tribeStats:{Judah:{unrest:60}}});
  vm.runInContext(part('04-state','function journeyStationTotal','function migrateCanonicalVisitProgress')+part('08-trials','function buildMonthReport','function renderReportOffenders'),ctx);
  const es=vm.runInContext('buildMonthReport()',ctx);
  assert.ok(es.successes.some(x=>x==='Maná recogido: 9.'));
  assert.ok(es.failures.some(x=>x.includes('Faltaron provisiones durante 2/7 días.')));
  assert.match(es.annual,/Año 1 completado: 90 de maná/);
  assert.equal(es.summary.population,123);
  await vm.runInContext("I18N.setLocale('en')",ctx);
  const en=vm.runInContext('buildMonthReport()',ctx);
  assert.ok(en.successes.some(x=>x==='Manna gathered: 9.'));
  assert.deepEqual(es.summary,en.summary);
});

test('first-day waiting objective is rendered bilingually without pointing to Sinai',async()=>{
  const {ctx,state,getBanner}=await setup();
  state.day=1;
  vm.runInContext("function journeyCampTask(){return {title:'Prepare the wilderness camp',text:'Israel has crossed the sea. Assign the tribes, secure water and supplies, and help the households recover.'}};showQuest(null)",ctx);
  assert.match(getBanner().innerHTML,/Preparar el campamento del desierto/);
  assert.doesNotMatch(getBanner().innerHTML,/Sinaí/);
  await vm.runInContext("I18N.setLocale('en')",ctx);
  vm.runInContext('showQuest(null)',ctx);
  assert.match(getBanner().innerHTML,/Prepare the wilderness camp/);
  assert.doesNotMatch(getBanner().innerHTML,/Mount Sinai/);
});

test('map article renderer shows clear bilingual biblical summaries and route entries match the reviewed lore',async()=>{
  const {ctx}=await setup();
  const loc=json('js/lore/locations.json'),foes=json('js/lore/foes.json');
  ctx.LORE={intro:loc.intro,byId:Object.fromEntries([
    ...loc.locations.map(row=>['loc:'+row.id,row]),
    ...foes.foes.map(row=>['foe:'+row.id,row])
  ])};
  vm.runInContext(part('15-hud','function loreArticleHTML','function renderMapInfo'),ctx);
  let html=vm.runInContext("loreArticleHTML('halts')",ctx);
  assert.match(html,/Paradas del viaje de Israel/);
  assert.match(html,/Resumen bíblico \(no es una cita textual\)/);
  assert.doesNotMatch(html,/no una ruta histórica confirmada/);
  assert.match(html,/data-scripture="Numbers 33:1-49"/);
  html=vm.runInContext("loreArticleHTML('loc:rithmah')",ctx);
  assert.match(html,/Diez exploradores/);
  await vm.runInContext("I18N.setLocale('en')",ctx);
  html=vm.runInContext("loreArticleHTML('halts')",ctx);
  assert.match(html,/Stops along Israel’s journey/);
  assert.match(html,/Bible summary \(not a direct quotation\)/);
  assert.doesNotMatch(html,/Read them as the journey reads you|forty years measured in place names|confirmed historical route|Select a camp or a visited location/);
  assert.match(html,/data-scripture="Numbers 33:1-49"/);
  const route=vm.runInNewContext(read('js/locations-route.js')+'\nwindow.MANNA_ROUTE',{window:{}});
  for(const halt of route.halts){
    const article=loc.locations.find(row=>row.id===halt.id);
    assert.ok(article,halt.id);
    assert.equal(halt.summary,article.summary,halt.id);
  }
});


test('the completed pre-game stations provide detailed accounts and locale-appropriate Bible links',async()=>{
  const {ctx}=await setup(),loc=json('js/lore/locations.json');
  ctx.LORE={intro:loc.intro,byId:Object.fromEntries(loc.locations.map(row=>['loc:'+row.id,row]))};
  vm.runInContext(part('15-hud','function loreArticleHTML','function renderMapInfo'),ctx);
  const refs=[['Exodus 1:11','Exodus 12:31-39','Numbers 33:3-5'],['Exodus 12:37-39','Exodus 13:20','Numbers 33:5-6'],['Exodus 13:17-22','Numbers 33:6-7'],['Exodus 14:1-31','Numbers 33:7-8']];
  const versions={en:'KJV',es:'RVA',ar:'AVD'};
  for(const lang of ['en','es','he','ar']){
    await vm.runInContext("I18N.setLocale('"+lang+"')",ctx);
    for(const [index,row] of loc.locations.slice(0,4).entries()){
      const html=vm.runInContext("loreArticleHTML('loc:"+row.id+"',false)",ctx);
      const links=[...html.matchAll(/href="([^"]+)" target="_blank" rel="noopener noreferrer"/g)].map(m=>new URL(m[1].replace(/&amp;/g,'&')));
      assert.equal(links.length,refs[index].length,row.id+' / '+lang);
      links.forEach((link,i)=>{
        if(lang==='he'){
          assert.equal(link.hostname,'www.sefaria.org');
          assert.equal(link.pathname,'/'+refs[index][i].replace(' ','.').replace(':','.'));
          assert.equal(link.searchParams.get('lang'),'he');
        }else{
          assert.equal(link.hostname,'www.biblegateway.com');
          assert.equal(link.searchParams.get('search'),refs[index][i]);
          assert.equal(link.searchParams.get('version'),versions[lang]);
        }
      });
      const history=vm.runInContext('t('+JSON.stringify(row.history)+')',ctx);
      assert.ok(html.includes(history)&&history.length>100,row.id+' / '+lang);
      if(lang!=='en')assert.notEqual(history,row.history);
      assert.doesNotMatch(html,/data-lore-back/);
      assert.match(html,/mi-scripture-links/);
    }
  }
});
