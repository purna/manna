const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
   const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const ext=path.extname(f),type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[ext]||'application/octet-stream';
   let body=fs.readFileSync(f);
   if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';
   return route.fulfill({status:200,body,contentType:type});
  });
  await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});





  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.buildMode=null;state.tutorialStep=-1;state.raidAlarm=null;state.layoutEdit=null;state.keys={};focusPlayer();for(let i=0;i<12;i++)draw(.05);CAM.updateMatrixWorld(true);S3.updateMatrixWorld(true);syncJourneyTouchControls()});
  assert.ok(await page.locator('#journeyTouchControls').isVisible());assert.equal(await page.locator('#journeyStick').isVisible(),false);
  const target=await page.evaluate(()=>{
    const p=state.player;
    for(let r=3;r<=7;r++)for(let a=0;a<360;a+=15){
      const x=p.x+Math.cos(a*Math.PI/180)*r,y=p.y+Math.sin(a*Math.PI/180)*r;
      const w=W2S(x,y);if(w.x<30||w.x>W-55||w.y<250||w.y>H-200||blocked(x,y)||journeyPickInteraction(x,y))continue;
      const path=JourneyPath.find(p,{x,y},{size:N,walk:(a,b)=>!blocked(a,b),canMove:canStep});
      if(path)return [w.x,w.y];
    }
    return null
  });assert.ok(target,'visible safe destination');
  const before=await page.evaluate(()=>({x:state.player.x,y:state.player.y}));
  await page.touchscreen.tap(...target);
  const route=await page.evaluate(()=>state.player.journeyRoute);assert.ok(route?.points?.length);console.log('Tap route',route.points.length,route.goal);
  await page.evaluate(()=>{for(let i=0;i<100&&state.player.journeyRoute;i++)updatePlayer(.05);draw(.05)});
  const end=await page.evaluate(()=>({x:state.player.x,y:state.player.y,blocked:blocked(state.player.x,state.player.y),route:state.player.journeyRoute}));assert.ok(Math.hypot(end.x-before.x,end.y-before.y)>1&&!end.blocked);
  // Capture-pointer touch simulation: drag pans, pinch zooms, remaining
  // finger cannot accidentally issue a tap after the pinch.
  const gestures=await page.evaluate(()=>{
    cancelJourneyRoute();const emit=(type,id,x,y)=>cv.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0}));
    const oldX=camX,oldY=camY;
    emit('pointerdown',101,160,380);emit('pointermove',101,190,410);emit('pointerup',101,190,410);
    const pan=journeyFreeCamera&&Math.hypot(camX-oldX,camY-oldY)>.01&&!state.player.journeyRoute;
    const zoom=zoomT3;
    emit('pointerdown',102,130,400);emit('pointerdown',103,200,400);emit('pointermove',103,260,400);emit('pointerup',103,260,400);emit('pointerup',102,130,400);
    return {pan,pinch:zoomT3>zoom,noTap:!state.player.journeyRoute};
  });console.log('Gestures',gestures);assert.deepEqual(gestures,{pan:true,pinch:true,noTap:true});
  await page.evaluate(()=>{openSettings();selectSettingsTab('controls')});
  await page.locator('#setJourneyTouchMode').selectOption('stick');
  await page.locator('#settingsClose').click();
  await page.evaluate(()=>draw(.05));
  assert.ok(await page.locator('#journeyStick').isVisible());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SETTINGS_KEY)).journeyTouchMode),'stick');
  const stickResult=await page.evaluate(()=>{
    const el=$('journeyStick'),r=el.getBoundingClientRect(),p=state.player;
    const emit=(type,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:109,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0}));
    emit('pointerdown',r.x+r.width*.82,r.y+r.height/2);
    const active=journeyStick.x>.5;
    for(let i=0;i<8;i++)updatePlayer(.05);
    emit('pointerup',r.x+r.width*.82,r.y+r.height/2);
    return {active,released:journeyStick.id===null&&!journeyStick.x&&!journeyStick.y,blocked:blocked(p.x,p.y)};
  });assert.deepEqual(stickResult,{active:true,released:true,blocked:false});
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);draw(.05)},lang);
    for(const size of [{width:320,height:640},{width:390,height:844},{width:844,height:390}]){
      await page.setViewportSize(size);await page.evaluate(()=>{state.interaction={type:'fire'};draw(.05)});
      const box=await page.locator('#journeyTouchControls').evaluate(e=>({scroll:e.scrollWidth,width:e.clientWidth,rect:e.getBoundingClientRect().toJSON()}));
      assert.ok(box.scroll<=box.width+2&&box.rect.left>=0&&box.rect.right<=size.width+1,JSON.stringify([lang,size,box]));
    }
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/manna-v9-touch-controls.png'});
  await page.evaluate(()=>{state.mode='roles';draw(.05)});assert.equal(await page.locator('#journeyTouchControls').isVisible(),false);
  console.log('Four languages, three viewport sizes, gesture and controller checks passed. Page errors',errors);assert.equal(errors.length,0);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
