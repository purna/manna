/* Bounded active gameplay/performance session from a clean campaign.
   Real WebGL, game clock, and UI interactions in a disposable browser.
   Automated operator, NOT a human/manual full campaign. No existing user
   saves, no external requests, no sound output, no fabricated outcomes. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,process.env.SOAK_DIST||'../../dist');
const duration=Math.max(60,Math.min(1800,Number(process.env.SOAK_SECONDS)||1200));
const report=process.env.SOAK_REPORT||path.resolve(__dirname,'../playtest/reports/beta.1/active-soak.json');
// A submitted macOS one-shot must never relaunch the benchmark on exit.
const job=process.env.XPC_SERVICE_NAME;
if(job==='com.manna.beta.active-soak.20261224'){
 const guard='/tmp/manna-beta-active-soak-20261224.started';
 try{fs.writeFileSync(guard,'started',{flag:'wx'})}
 catch(err){if(err.code!=='EEXIST')throw err;try{require('node:child_process').execFileSync('/bin/launchctl',['remove',job])}catch{}process.exit(0)}
}
const result={status:'starting',started:new Date().toISOString(),durationSeconds:duration,operator:'automated UI interactions; real WebGL and campaign clock on fresh save',samples:[],actions:[],errors:[]};
function save(){fs.writeFileSync(report+'.tmp',JSON.stringify(result,null,2));fs.renameSync(report+'.tmp',report)}
function log(action,extra){result.actions.push({at:new Date().toISOString(),action,...extra});save()}
save();
(async()=>{
 const browser=await chromium.launch({...(process.env.SOAK_BROWSER==='chromium'?{}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--mute-audio','--no-sandbox']});
 try{
  const mobile=process.env.SOAK_MOBILE==='1';
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
  const page=await ctx.newPage();
  page.on('pageerror',err=>{result.errors.push(String(err));save()});
  page.on('console',m=>{if(/GL_INVALID_OPERATION|WebGL: too many errors|Vertex buffer is not big enough|CONTEXT_LOST_WEBGL/i.test(m.text())&&result.errors.length<100){result.errors.push(m.text());save()}});
  page.on('crash',()=>{result.errors.push('Renderer crashed');save()});
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname!=='manna.test')return route.abort();
   const f=path.resolve(root,'.'+(url.pathname==='/'?'/game.html':url.pathname));
   if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'}[path.extname(f)]||'application/octet-stream';
   return route.fulfill({status:200,contentType:mime,body:fs.readFileSync(f)});
  });
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>typeof R3!=='undefined'&&typeof groundMeshes!=='undefined'&&groundMeshes.length===9&&document.querySelector('#appVersion')?.textContent.includes('1.0.0'),{},{timeout:90000,polling:250});
  result.renderer=await page.evaluate(()=>{const gl=R3.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)});
  result.build=await page.locator('meta[name=manna-build]').getAttribute('content');
  // The campaign advances between DOM actions. A night alarm or morning
  // muster can legitimately make the HUD inert while Playwright is clicking.
  // Yield only on a real state/modal transition; never force-click through it.
  const phase=()=>page.evaluate(()=>({mode:state.mode,modal:typeof MannaAccessibility==='undefined'?null:MannaAccessibility.active()}));
  const click=async(sel,description)=>{
    const before=await phase(),loc=page.locator(sel).first();
    if(!await loc.isVisible()||!await loc.isEnabled()||!await loc.evaluate(e=>!e.closest('[inert]')).catch(()=>false))return false;
    try{await loc.click({timeout:5000});log(description||sel);return true}
    catch(err){
      const after=await phase();
      if(err.name==='TimeoutError'&&(after.mode!==before.mode||after.modal!==before.modal)){
        log('UI action superseded by campaign transition',{selector:sel,before,after});return false;
      }
      throw err;
    }
  };
  await click('#menuBegin','Begin new campaign');
  const start=Date.now();result.runStarted=new Date(start).toISOString();result.status='running';save();
  let nextSample=0,nextMove=5,nextMap=30,lastMode='',lastModeChange=Date.now(),playingSeconds=0,prev=Date.now(),lastAssignmentDay=-1;
  while((Date.now()-start)/1000<duration){
    const elapsed=(Date.now()-start)/1000;
    const current=await page.evaluate(()=>({mode:state.mode,modal:typeof MannaAccessibility==='undefined'?null:MannaAccessibility.active(),day:state.day,hour:state.hour,story:state.story?.pendingId,faith:state.faith,health:state.health,hunger:state.hunger,hydration:state.hydration,food:state.manna,water:state.campWater,position:{x:state.player.x,y:state.player.y},fps:perfFpsShown,quality:perfActive?'high-performance':'full',geometries:R3.info.memory.geometries,textures:R3.info.memory.textures,triangles:R3.info.render.triangles,heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,contextLost:R3.getContext().isContextLost()}));
    const now=Date.now();if(lastMode==='playing')playingSeconds+=(now-prev)/1000;prev=now;
    if(current.mode!==lastMode){lastMode=current.mode;lastModeChange=now;log('Entered '+current.mode,{day:current.day,hour:current.hour})}
    if(current.contextLost)throw Error('WebGL context lost.');
    if(result.errors.length)throw Error('Page errors; inspect report.');
    if(elapsed>=nextSample){result.samples.push({...current,elapsedSeconds:Math.round(elapsed),playingSeconds:Math.round(playingSeconds)});save();nextSample+=30}
    if(current.mode==='end'){result.status='campaign-ended';result.ending=current;result.finished=new Date().toISOString();break}
    if(current.mode==='playing'){
      if(await click('#tutorialSkip','Dismiss onboarding after opening campaign')){}
      if(await click('#raidIndicator','Open detected night-raid council')){}
      else if(elapsed>=nextMap){nextMap=elapsed+60;await click('#btnMap','Inspect journey map');}
      else if(elapsed>=nextMove){nextMove=elapsed+20;const key=Math.floor(elapsed/20)%2?'a':'d';await page.keyboard.down(key);await page.waitForTimeout(300);await page.keyboard.up(key);log('Short keyboard movement',{key});}
    }else if(current.mode==='event'){
      if(await click('#eventChoices [data-event-action="story:continue"]','Acknowledge narrative')){}
      else if(await click('#eventList button.story-option','Choose first narrative response'))await click('#eventChoices [data-event-action="story:confirm"]','Confirm narrative choice');
    }else if(current.mode==='roles'){
      if(lastAssignmentDay!==current.day){if(await click('[data-auto-muster="assign"]','Assign work'))lastAssignmentDay=current.day}
      await click('#rolesConfirm','Begin day');
    }else if(current.mode==='map'){await click('#mapClose','Return from map')}
    else if(current.mode==='station'){await click('#stationContinue','Acknowledge reached station')}
    else if(current.mode==='raid'){await click('[data-raid-action="watch"]','Use standing watch in raid')}
    else if(current.mode==='raid-result'){await click('#raidRetreat','Return from raid receipt')}
    else if(current.mode==='siege'){
      if(await click('#siegeOverlay [data-a="done"]','Return from actual tactical result')){}
      else if(await click('#siegeOverlay [data-a="launch"]','Sound horn')){}
      else {const resume=page.locator('#siegeOverlay [data-a="pause"]').filter({hasText:'Resume'}).first();if(await resume.isVisible())await resume.click({timeout:5000})}
    }else if(current.mode==='report'){await click('#reportContinue','Continue monthly report')}
    else if(current.mode==='gate'){
      // A representative load/scroll test, not a legal-correctness assessment.
      if(await click('#gateActions button.cgw-btn-gold:not(:disabled):visible','Proceed with hearing')){}
      else await click('#cityGateRoot .cgw-opt:not(:disabled):visible','Choose a hearing response');
    }
    if((current.mode!=='playing'||current.modal)&&now-lastModeChange>120000)throw Error('Unresolved UI mode '+current.mode+' for 120 seconds; manual action needed.');
    await page.waitForTimeout(900);
  }
  result.playingSeconds=Math.round(playingSeconds);
  if(result.status==='running'){result.status='complete';result.finished=new Date().toISOString()}
  save(); console.log(result.status,result.samples.length,'samples',result.playingSeconds,'active seconds');
  assert.equal(result.errors.length,0);
 }finally{await browser.close()}
})().catch(err=>{result.status='failed';result.failure=String(err);result.finished=new Date().toISOString();save();console.error(err);process.exitCode=1});
