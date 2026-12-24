/* Isolated built-game named encounter test. Dates are synthetic checkpoints;
 * normal council, muster, valid deployment, launch, engine simulation,
 * result/replay and campaign settlement paths are exercised. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
const cases=[['amalek','amalek',12],['failed-invasion','hormah-first',116],['arad','arad',3312],['sihon','sihon',3319],['og','og',3321],['midian','midian',3340]];
(async()=>{const browser=await chromium.launch(process.env.NAMED_SOFTWARE?{headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--mute-audio']}:{channel:'chrome',headless:true,args:['--use-angle=metal','--no-sandbox','--mute-audio']});try{
 const results=[];
 for(const [storyId,foeId,day] of cases.filter(c=>!process.env.NAMED_ONLY||c[0]===process.env.NAMED_ONLY)){
  const page=await browser.newPage({viewport:{width:1000,height:760},serviceWorkers:'block'}),errors=[],warnings=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Campaign report unavailable'))warnings.push(m.text())});
  page.on('dialog',d=>d.accept()); // isolated checkpoint only
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
   let body=fs.readFileSync(f);
   // Keep actual Metal tactical renderer but substitute the unrelated world
   // renderer so repeated named encounters do not create two GPU contexts.
   if(f.endsWith('three.min.js'))body=body.toString()+';{const Real=THREE.WebGLRenderer;THREE.WebGLRenderer=class{constructor(o){if(o?.canvas?.id!=="gl")return new Real(o);this.domElement=o.canvas;this.shadowMap={};this.info={render:{},memory:{}};}setSize(){}setPixelRatio(){}render(){}};}';
   if(f.endsWith('siege.js'))body=body.toString().replace(/\}\)\(\);\s*$/,"window.qaNamed={G,okTile,act,frames:()=>battleFrames.length,stepReplay:()=>replay};})();");
   return route.fulfill({status:200,body,contentType:type})
  });
  try{
   await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:120000});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{}, {polling:100,timeout:90000});
   const click=sel=>page.locator(sel).first().evaluate(e=>{if(e.disabled)throw Error('Disabled '+e.outerHTML);e.click()});
   const encounter=await page.evaluate(({storyId,foeId,day})=>{
    document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.mode='playing';state.started=true;state.day=day;state.roleDay=day;state.hour=13;state.story=MannaStory.hydrate(null,day+1);state.health=100;state.faith=100;state.watchDuty=Object.fromEntries(TRIBES.map(t=>[t.name,t.name==='Levi'?0:tribeCrewCap(t.name)]));state.wood=20;state.stone=20;state.foesDefeated=[];beginMonthTracking();beginYearTracking();
    if(!namedFoeAvailable(foeId))throw Error('Not available '+storyId);
    syncNamedEncounterCamps();const camp=foeCamps.find(c=>c.id===foeId);if(!camp)throw Error('Camp missing '+foeId);
    openBattle(camp);return {name:$('battleIntro').innerText,available:armySize(),day:state.day}
   },{storyId,foeId,day});
   await click('[data-battle-action="inquire"]');await click('[data-battle-action="attack"]');
   assert.ok(await page.locator('#musterOverlay').isVisible());
   // Use the existing recommended whole-company roster and normal confirmation.
   await click('#musterQuickAll');await click('#musterGo');
   await page.waitForFunction(()=>state.mode==='siege'&&document.querySelector('#siegeOverlay.open'),{},{polling:70,timeout:30000});
   const before=await page.evaluate(()=>({faith:state.faith,health:state.health,armyCasualties:state.armyCasualties,flocks:totalLivestock(),silver:state.silver,battles:state.monthTracking.battles,won:state.monthTracking.battlesWon||0,lost:state.monthTracking.battlesLost||0,men:siegeCtx.muster.total,reserve:Siege._sim().res,day:state.day}));
   assert.ok(before.men>0&&before.reserve>0);
   // Deterministic test deployment on the first available legal cells;
   // use the game's validating action, not the bypassing _deploy helper.
   await click('[data-t="spear"]');
   const deployed=await page.evaluate(()=>{let n=0;for(let y=0;y<28&&n<3;y++)for(let x=0;x<28&&n<3;x++){if(!qaNamed.okTile(x,y))continue;const a=Siege._sim().sq.length;qaNamed.act([x+.5,y+.5],false);n+=Siege._sim().sq.length-a;}return n});assert.ok(deployed>=1);
   await click('[data-a="launch"]');
   await page.evaluate(()=>{for(let i=0;i<2800&&!Siege._done();i++)Siege._advance(.025)});
   if(!await page.evaluate(()=>Siege._done()))await click('[data-a="retreat"]');
   await page.waitForFunction(()=>Siege._done()&&document.querySelector('#siegeOverlay.outcome-open'),{},{polling:70,timeout:20000});
   const result=await page.evaluate(()=>({result:Siege._sim().result,frames:qaNamed.frames(),preSettlement:{faith:state.faith,armyCasualties:state.armyCasualties,won:state.monthTracking.battlesWon||0,lost:state.monthTracking.battlesLost||0}}));
   assert.ok(result.frames>1&&result.result.campaignReport&&!result.result.campaignReport.unavailable);
   assert.equal(result.preSettlement.armyCasualties,before.armyCasualties);assert.equal(result.preSettlement.won,before.won);assert.equal(result.preSettlement.lost,before.lost);
   await click('[data-a="replay"]');await page.locator('#sgReplayReturn').evaluate(e=>e.click());
   assert.deepEqual(await page.evaluate(()=>Siege._sim().result),result.result);
   await click('[data-a="done"]');
   await page.waitForFunction(()=>state.mode==='playing'&&!document.querySelector('#siegeOverlay.open'),{},{polling:70,timeout:10000});
   const after=await page.evaluate(id=>({day:state.day,faith:state.faith,health:state.health,armyCasualties:state.armyCasualties,flocks:totalLivestock(),silver:state.silver,won:state.monthTracking.battlesWon||0,lost:state.monthTracking.battlesLost||0,defeated:state.foesDefeated.includes(id),saved:readSave()?.data.day}),foeId);
   assert.equal(after.day,day);assert.equal(after.saved,day);assert.equal(after.defeated,result.result.win);
   assert.equal(after.won-before.won,result.result.win?1:0);assert.equal(after.lost-before.lost,result.result.win?0:1);
   assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
   results.push({storyId,foeId,day,encounter,deployed,win:result.result.win,seconds:result.result.seconds,frames:result.frames,settledOnce:true,after});
   console.log('PASS',storyId,day,'engine result',result.result.win?'victory':'defeat',result.result.seconds+'s',result.frames+' frames','single settlement'); 
  }finally{await page.close()}
 }
 fs.writeFileSync('/tmp/manna-v9-named-'+(process.env.NAMED_ONLY||'all')+'.json',JSON.stringify(results,null,2));console.log(results.length+' named encounters completed through actual campaign entry/muster/tactical/result/replay/settlement paths.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
