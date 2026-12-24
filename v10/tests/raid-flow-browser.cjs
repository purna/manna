/* Isolated built-game named encounter test. Dates are synthetic checkpoints;
 * normal council, muster, valid deployment, launch, engine simulation,
 * result/replay and campaign settlement paths are exercised. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
const cases=[['raid','raid',15]];
(async()=>{const browser=await chromium.launch(process.env.NAMED_SOFTWARE?{headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--mute-audio']}:{channel:'chrome',headless:true,args:['--use-angle=metal','--no-sandbox','--mute-audio']});try{
 const results=[];
 for(const [storyId,foeId,day] of cases.filter(c=>!process.env.NAMED_ONLY||c[0]===process.env.NAMED_ONLY)){
  const page=await browser.newPage({viewport:process.env.MUSTER_TEST?{width:390,height:844}:{width:1000,height:760},serviceWorkers:'block'}),errors=[],warnings=[];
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

   const briefing=await page.evaluate(()=>{
    document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.mode='playing';state.started=true;state.day=15;state.roleDay=15;state.hour=19.99;state.story=MannaStory.hydrate(null,16);state.health=100;state.faith=100;state.watchDuty=Object.fromEntries(TRIBES.map(t=>[t.name,t.name==='Levi'?0:tribeCrewCap(t.name)]));state.manna=40;state.campWater=70;state.wood=20;state.stone=20;state.tutorialStep=-1;state.tutorialDone=true;state.raidSpawned=false;state.nightDone=false;beginMonthTracking();beginYearTracking();state.hour=20;spawnRaid(false,true);
    return {mode:state.mode,raiders:raiders.length,alarm:state.raidAlarm,open:$('raidOverlay').classList.contains('open'),text:$('raidIntro').textContent,controls:$('raidSpecials').textContent,day:state.day,hour:state.hour};
   });
   console.log('briefing',JSON.stringify(briefing),errors);assert.equal(briefing.mode,'raid');assert.ok(briefing.open&&briefing.raiders>0);
   if(process.env.MUSTER_TEST){
     await click('[data-raid-muster]');await click('#musterQuickNone');
     await click('[data-muster-step="1"][data-muster-tribe="Judah"]');
     await click('#musterGo');
   }else await click('[data-raid-action="watch"]');
   await page.waitForFunction(()=>state.mode==='siege'&&document.querySelector('#siegeOverlay.open'),{},{polling:70,timeout:30000});
   console.log('defense',await page.evaluate(()=>({mode:state.mode,reserve:Siege._sim().res,layout:Siege._sim().bl.length,controls:document.querySelector('#pn').textContent.slice(0,300)})));
   if(process.env.MUSTER_TEST){
     // Use the actual validated deployment action if a reserve is available.
     await click('[data-t="spear"]');
     await page.evaluate(()=>{for(let y=0;y<28;y++)for(let x=0;x<28;x++){if(qaNamed.okTile(x,y)){qaNamed.act([x+.5,y+.5],false);if(Siege._sim().sq.some(q=>q.side!=='a'))return;}}});
   }
   await click('[data-a="launch"]');
   await page.evaluate(()=>{for(let i=0;i<3600&&!Siege._done();i++){if(Siege._sim().paused)Siege._sim().paused=false;Siege._advance(.025)}});
   assert.ok(await page.evaluate(()=>Siege._done()));
   const result=await page.evaluate(()=>({result:Siege._sim().result,frames:qaNamed.frames(),texts:document.querySelector('#pn').textContent.slice(0,1000)}));
   console.log('result',JSON.stringify(result).slice(0,2100));
   assert.ok(result.frames>1&&!result.result.campaignReport?.unavailable);
   await click('[data-a="replay"]');await page.locator('#sgReplayReturn').evaluate(e=>e.click());
   assert.deepEqual(await page.evaluate(()=>Siege._sim().result),result.result);
   await click('[data-a="done"]');
   const settled=await page.evaluate(()=>({mode:state.mode,raidLog:state.raidLog[0],ruined:state.ruinedCampTents.length,clock:state.hour,receipt:state.lastRaidReceipt,pending:state.pendingRaidReceipt,open:$('raidOverlay').classList.contains('open'),save:savePayload(),count:state.raidLog.length}));
   assert.equal(settled.mode,'raid-result');assert.ok(settled.pending&&settled.open);assert.equal(settled.receipt.stolen,result.result.campaignReport.lost.manna);assert.equal(settled.receipt.flocksLost,result.result.campaignReport.lost.flocks);assert.equal(settled.receipt.silverLost,result.result.campaignReport.lost.silver);
   assert.ok(settled.save.pendingRaidReceipt);assert.deepEqual(settled.save.lastRaidReceipt,settled.receipt);
   if(!process.env.MUSTER_TEST){
     await page.waitForFunction(()=>readSave()?.data.pendingRaidReceipt===true,{},{timeout:10000,polling:100});
     await page.reload({waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:90000,polling:100});
     await click('#menuContinue');
     await page.waitForFunction(()=>state.mode==='raid-result'&&$('raidOverlay').classList.contains('open'),{},{timeout:10000,polling:100});
     assert.deepEqual(await page.evaluate(()=>state.lastRaidReceipt),settled.receipt);assert.equal(await page.evaluate(()=>state.raidLog.length),settled.count);
   }
   await click('#raidInspect');assert.ok(await page.evaluate(()=>state.inspectRaidDamage&&defenseDockOpen()&&state.mode==='playing'));
   await click('#defendRaidReport');assert.ok(await page.evaluate(()=>state.mode==='raid-result'&&!state.pendingRaidReceipt));
   await click('#raidRetreat');assert.equal(await page.evaluate(()=>state.mode),'playing');
   assert.equal(await page.evaluate(()=>state.raidLog.length),settled.count);
   console.log('settled and re-opened',JSON.stringify({receipt:settled.receipt,clock:settled.clock}),errors);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
