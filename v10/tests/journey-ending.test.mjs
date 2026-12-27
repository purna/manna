import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const part=(path,start,end)=>{const src=read(path),a=src.indexOf(start),b=end?src.indexOf(end,a):src.length;assert.ok(a>=0&&b>a);return src.slice(a,b)};
const source=part('js/game/04-state.js','const JOURNEY_STATION_EVENTS','function journeyEventReady')+
  part('js/game/04-state.js','const WELLBEING_CAUSES','function resetState()')+
  part('js/game/09-gameplay.js','function updateVitals(','function updateManna(')+
  part('js/game/09-gameplay.js','function checkEnd(','function updateInteraction(')+
  part('js/game/11-survival.js','const WELLBEING_LABELS');
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(locale='en'){
  const manifest=JSON.parse(read('locales/locales.json'));
  const catalog=Object.assign({},...manifest[locale].files.map(p=>JSON.parse(read('locales/'+locale+'/'+p+'.json'))));
  const state={day:10,hour:22,mode:'playing',health:5,hunger:50,hydration:50,warmth:0,stamina:50,faith:39,campWater:2,sick:0,
    player:{x:40,y:40,moving:false},wellbeingHistory:[],visited:new Set(),score:1145,story:{completed:{}}};
  const elements=new Map(),classes=new Set(),$=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',hidden:false,classList:{add(){classes.add(id)},remove(){classes.delete(id)}}});return elements.get(id)};
  const c=vm.createContext({state,$,t:(key,args={})=>Object.entries(args).reduce((s,[k,v])=>s.replaceAll('{'+k+'}',v),catalog[key]||key),escapeHtml:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
    CAMP:{x:0,y:0},TUNE:{fireRadius:3,hunger:0,hungerMove:0,hydration:0,hydrationDay:0,warmthGain:0,warmthNight:0,warmthDay:0,healthStarve:1,healthThirst:2,healthCold:1,faithCritical:0},
    clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),traitCounts:()=>({faithful:0,murmurer:0,lazy:0}),totalHoard:()=>0,yearOfMonth:()=>1,monthOfYear:()=>2,TOTAL_DAYS:3360,
    STATIONS:Array.from({length:42},(_,i)=>({canonicalOrder:i+1})),MannaStory:{events:[{id:'a'},{id:'b'}]},playSfx(){},localStorage:{removeItem(){}},SAVE_KEY:'test',SAVE_BACKUP_KEY:'backup'});
  vm.runInContext(source,c);
  return {state,c,$,classes,run:s=>vm.runInContext(s,c)};
}
test('real night and cold damage is recorded and the end screen explains why and how to avoid it',()=>{
  const f=fixture();
  f.run('updateVitals(3); updateVitals(3); checkEnd()');
  assert.equal(f.state.health,0);
  assert.ok(f.classes.has('endOverlay'));
  const panel=f.$('endDetails').innerHTML;
  assert.match(panel,/Dangerously low warmth/);assert.match(panel,/Time outside campfire warmth at night/);
  assert.match(panel,/Return to the campfire before nightfall/);
  assert.doesNotMatch(panel,/Personal dehydration: .*health points lost/);
  assert.match(f.$('endReason').textContent,/wellbeing has reached a critical point/);
  assert.equal(f.$('endDetails').hidden,false);
});
test('health record contains only actual bounded losses; save hydration rejects invalid and expired entries',()=>{
  const f=fixture();
  f.run("loseWellbeing('raid',20)");
  assert.equal(f.state.wellbeingHistory[0].losses.raid,5);
  f.state.day=17;f.state.health=100;
  f.run("loseWellbeing('hunger',1)");
  assert.deepEqual(clone(f.state.wellbeingHistory),[{day:17,losses:{hunger:1}}]);
  const clean=f.run("normalizeWellbeingHistory([{day:12,losses:{raid:2,invalid:99,cold:-1}},{day:18,losses:{raid:20}},{day:5,losses:{raid:20}}],17)");
  assert.deepEqual(clone(clean),[{day:12,losses:{raid:2}}]);
  assert.deepEqual(clone(f.run('normalizeWellbeingHistory(undefined,17)')),[]);
});
test('Spanish weekly and legacy endings show honest evidence, while success hides the failure detail',()=>{
  const f=fixture('es');
  f.state.weekly={tracks:{health:90,food:80,water:68,faith:70,order:0}};
  f.run("endGame(false,'The wilderness',{kind:'weekly',track:'order',events:{battles:2,battlesWon:0,judgementsPoor:1},report:{notes:['0/2 batallas ganadas.'],before:{order:18},after:{order:0}}})");
  const panel=f.$('endDetails').innerHTML;assert.match(panel,/Orden del campamento/);assert.match(panel,/0\/2 batallas ganadas/);assert.match(panel,/18% al 0%/);assert.match(panel,/Refuerza la guardia/);assert.match(panel,/Cómo mejorar en el próximo intento/);
  const legacy=fixture('es');legacy.state.health=0;legacy.run('checkEnd()');
  assert.match(legacy.$('endDetails').innerHTML,/No hay un registro reciente/);
  const won=fixture('es');won.run("endGame(true,'The wilderness')");assert.equal(won.$('endDetails').hidden,true);assert.equal(won.$('endDetails').innerHTML,'');
});

test('weekly report captures the real before and after condition rather than two copies of the final score',()=>{
  const ctx=vm.createContext({});vm.runInContext(read('js/weekly.js'),ctx);
  const weekly=ctx.MannaWeekly.createWeeklyState();weekly.tracks.order=15;
  const result=ctx.MannaWeekly.resolveWeek(weekly,{battles:1,battlesWon:0,judgementsPoor:1});
  assert.equal(result.gameOver.track,'order');assert.equal(result.report.before.order,15);assert.equal(result.report.after.order,0);
});
