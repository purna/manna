const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:false,hasTouch:false,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
   const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const ext=path.extname(f),type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[ext]||'application/octet-stream';
   let body=fs.readFileSync(f);
   return route.fulfill({status:200,body,contentType:type});
  });
  await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});





  await page.setViewportSize({width:1280,height:900});
  const gl=await page.evaluate(()=>{draw(.016);return {calls:R3.info.render.calls,triangles:R3.info.render.triangles,context:!!R3.getContext(),lost:R3.getContext().isContextLost()}});
  console.log('Real renderer',gl);assert.ok(gl.calls>0&&gl.triangles>0&&gl.context&&!gl.lost);
  await page.locator('#menuBegin').click();await page.evaluate(()=>advanceFieldFrame(.05));
  await page.waitForFunction(()=>document.querySelector('.story-option'),{},{polling:200,timeout:20000});
  await page.locator('.story-option').first().click();
  await page.locator('[data-event-action="story:confirm"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-event-action="story:continue"]'),{},{polling:200,timeout:20000});
  await page.locator('[data-event-action="story:continue"]').click();
  await page.evaluate(()=>{if(state.mode==='playing')openDailyRoles(true)});await page.waitForFunction(()=>document.querySelector('#rolesOverlay').classList.contains('open'),{},{polling:200,timeout:20000});
  await page.locator('[data-auto-muster="assign"]').click();await page.locator('#rolesConfirm').click();
  await page.evaluate(()=>{draw(.016);openSettings();selectSettingsTab('controls')});
  await page.locator('#setGamePace').selectOption('8');
  assert.equal(await page.evaluate(()=>state.speed),8);
  await page.locator('#settingsClose').click();
  await page.evaluate(()=>{draw(.016);});
  await page.screenshot({path:'/tmp/manna-09-real-world.png'});
  const data=await page.evaluate(()=>({day:state.day,mode:state.mode,speed:state.speed,crewHarvest:state.crewHarvest?.day,triangles:R3.info.render.triangles}));
  console.log(data);assert.equal(data.day,1);assert.equal(data.crewHarvest,1);assert.equal(data.speed,8);assert.ok(data.triangles>0);
  console.log('Page errors',errors);assert.equal(errors.length,0);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});