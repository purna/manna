/* Actual built game story and checkpoint UI, with an isolated browser save and
   substituted renderer. Dates are advanced to each authored event, not played
   day by day; named encounter councils are exercised, not tactical victories. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),out=process.env.CHECKPOINT_REPORT||'/tmp/manna-v9-checkpoints.json';
(async()=>{const browser=await chromium.launch({headless:true,args:['--disable-gpu','--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:900},serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';let body=fs.readFileSync(f);if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';return route.fulfill({status:200,body,contentType:type})});
 await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});
 const click=sel=>page.locator(sel).first().evaluate(e=>{if(e.disabled)throw Error('Disabled '+e.outerHTML);e.click()});
 const ready=sel=>page.waitForFunction(s=>{const e=document.querySelector(s);return !!e&&!e.disabled&&!storyBusy&&e.getClientRects().length>0},sel,{polling:60,timeout:20000});
 await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.story=MannaStory.newProgress();state.hour=13;state.health=100;state.faith=100;state.keys={};});
 const events=await page.evaluate(()=>MannaStory.events.map(e=>({id:e.id,day:e.day}))),seen=[],councils=[],checkpoints=[];
 // Preserve exact real save snapshots in an isolated file at key years.
 const checkpoint=async label=>{const payload=await page.evaluate(()=>JSON.parse(JSON.stringify(savePayload())));checkpoints.push({label,day:payload.day,completed:Object.keys(payload.story.completed).length});if(process.env.CHECKPOINT_DIR){fs.mkdirSync(process.env.CHECKPOINT_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.CHECKPOINT_DIR,label+'.json'),JSON.stringify(payload,null,2))}};
 for(const ev of events){
  await page.evaluate(({day,id})=>{state.mode='playing';state.day=day;state.roleDay=day;state.hour=13;if(day===TOTAL_DAYS)state.visited=new Set(STATIONS.map(s=>s.name));if(MannaStory.next(state.story,day)?.id!==id)throw Error('Unexpected next event '+id);if(!maybeOpenStory())throw Error('No event '+id)},ev);
  await ready('.story-option');
  await click('.story-option');await ready('[data-event-action="story:confirm"]');await click('[data-event-action="story:confirm"]');
  await ready('[data-event-action="story:continue"]');
  assert.equal(await page.evaluate(()=>state.story.phase),'outcome');await click('[data-event-action="story:continue"]');
  await page.waitForFunction(id=>state.story.completed[id]?.acknowledged&&!storyBusy,ev.id,{polling:60,timeout:20000});
  seen.push(ev.id);
  if(['amalek','failed-invasion','arad','sihon','og','midian'].includes(ev.id)){
   const battle=await page.evaluate(id=>{const cfg=SIEGE_BATTLES[id];if(!namedFoeAvailable(cfg.foe))throw Error('Named encounter unavailable');const camp=foeCamps.find(c=>c.id===cfg.foe);if(!camp)throw Error('Named camp did not spawn '+cfg.foe);openBattle(camp);return {id:cfg.foe,day:state.day,title:$('battleIntro').innerText,mode:state.mode}},ev.id);
   assert.equal(battle.mode,'battle');await ready('[data-battle-action="inquire"]');await click('[data-battle-action="inquire"]');assert.ok((await page.locator('#battleInquiry').innerText()).trim());await click('#battleClose');councils.push(battle);
  }
  if(['sinai-arrival','failed-invasion','second-census','midian'].includes(ev.id))await checkpoint(ev.id);
  if(seen.length%10===0)console.log('Story UI',seen.length,'/',events.length,ev.id);
 }
 assert.equal(seen.length,66);assert.equal(new Set(seen).size,66);assert.equal(councils.length,6);assert.equal(await page.evaluate(()=>state.mode),'end');assert.ok(await page.locator('#endOverlay').isVisible());
 console.log('All 66 story choices and epilogue through real event UI; six named councils opened.');
 // Separate checkpoints for court, observances and migration warning using
 // the actual built UI. Reset date/progress from seeded prior-story recap.
 async function setDay(day){await page.evaluate(d=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='playing';state.day=d;state.hour=7;state.roleDay=d-1;state.story=MannaStory.hydrate(null,d+1);state.endShown=false;state.health=100;state.faith=100;state.campWater=30;state.wood=10;state.stone=8;state.travelDay=null;state.raidAlarm=null;state.foesDefeated=[];raiders.length=0;},day)}
 await setDay(3349);await page.evaluate(()=>openGateCourt());await page.waitForFunction(()=>!!gateApi?.engine.currentCase(),{},{polling:60,timeout:20000});
 const court=[];for(let i=0;i<2;i++){
  let c=await page.evaluate(()=>gateApi.engine.currentCase());assert.ok(c);
  await click('[data-opt="'+c.correctId+'"]');await click('[data-w="p-submit"]');
  await page.waitForFunction(()=>document.querySelector('[data-step-block="2"]:not(.is-hidden)'),{},{polling:60,timeout:10000});
  await click('[data-w="v-continue"]');court.push(c.templateId);
 }
 await page.waitForFunction(()=>document.querySelector('[data-step-block="3"]:not(.is-hidden)'),{},{polling:60,timeout:10000});await click('#gateClose');assert.equal(await page.evaluate(()=>state.mode),'playing');
 const observances=[];
 for(const [day,id] of [[88,'passover'],[129,'atonement'],[130,'tabernacles']]){
  const date=await page.evaluate(id=>{for(let d=86;d<168;d++)if(MannaObservances.entries(d).some(e=>e.id===id))return d;return null},id);assert.ok(date);
  await setDay(date);await page.evaluate(()=>openDailyRoles(true));assert.ok(await page.locator('.observance-card').count()>0);assert.ok(await page.evaluate(id=>MannaObservances.today(state).some(e=>e.id===id),id));observances.push({id,day:date});await page.evaluate(()=>{state.mode='playing';$('rolesOverlay').classList.remove('open')});
 }
 await setDay(101);await page.evaluate(()=>{state.campSupply=localCampSupply();state.campSupply.wood=0;state.wood=0;openDailyRoles(true);selectMusterOverviewTab('needs',true)});await page.evaluate(()=>resolveCampWaterChoice('move'));
 assert.ok(await page.locator('[data-water-choice="confirm-move"]').isVisible());await click('[data-water-choice="cancel-move"]');assert.equal(await page.evaluate(()=>state.travelDay),null);
 // Isolated saved checkpoint: rolling backup recovery, resume and exact stores.
 await setDay(101);
 const saved=await page.evaluate(()=>{state.wood=17;state.stone=9;state.campWater=42;const good=savePayload();writeSaveData(good);writeSaveData({...good,wood:21});localStorage.setItem(SAVE_KEY,'{bad json');const r=readSave();return{source:r?.source,day:r?.data.day,wood:r?.data.wood,stone:r?.data.stone,water:r?.data.campWater}});
 assert.deepEqual(saved,{source:'backup',day:101,wood:17,stone:9,water:42});await page.evaluate(()=>loadGame());assert.equal(await page.evaluate(()=>state.day),101);
 assert.deepEqual(errors,[]);fs.writeFileSync(out,JSON.stringify({seen,councils,checkpoints,court,observances,migrationCancel:true,saveRecovery:saved,errors},null,2));console.log('Checkpoint court, appointed times, move-camp confirmation/cancel and corrupted-save recovery passed.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
