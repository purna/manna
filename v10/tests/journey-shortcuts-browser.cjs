const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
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






  const sizes=[[320,568],[390,844],[568,320],[844,390],[768,1024]];
  let checked=0;
  const tap=async id=>{
    const el=page.locator('#'+id);const b=await el.boundingBox();assert.ok(b,'Missing '+id);
    const hit=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('button')?.id,{x:b.x+b.width/2,y:b.y+b.height/2});assert.equal(hit,id);
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
  };
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{
      await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.buildMode=null;state.layoutEdit=null;state.raidAlarm=null;state.keys={};state.tutorialStep=-1;$('tutorialPanel').hidden=true;
      focusPlayer();syncJourneyTouchControls();draw(.05);layoutMobileField(true);
    },lang);
    // Confirm a real touch consumes exactly two portions and one waterskin
    // charge, updates personal survival, and provides immediate feedback.
    await page.evaluate(()=>{state.manna=10;state.hunger=40;state.health=70;state.waterskin=2;state.hydration=25;updateHud(true);syncJourneyTouchControls();layoutMobileField(true)});
    await tap('journeyTouchEat');
    assert.deepEqual(await page.evaluate(()=>({manna:state.manna,hunger:state.hunger,health:state.health})),{manna:8,hunger:78,health:76});
    assert.ok(await page.locator('#journeyActionFeedback').isVisible());assert.match(await page.locator('#journeyActionFeedback .notice-message').innerText(),/40.*78/);
    await tap('journeyTouchDrink');
    assert.deepEqual(await page.evaluate(()=>({skin:state.waterskin,hydration:state.hydration,health:state.health})),{skin:1,hydration:65,health:78});
    assert.match(await page.locator('#journeyActionFeedback .notice-message').innerText(),/25.*65/);
    await page.evaluate(()=>{state.hunger=100;state.hydration=100;state.health=100;updateHud(true);syncJourneyTouchControls()});
    for(const id of ['journeyTouchEat','journeyTouchDrink']){
      assert.equal(await page.locator('#'+id).getAttribute('aria-disabled'),'true');
      await tap(id);assert.ok(await page.locator('#journeyActionFeedback.unavailable').isVisible());
    }
    assert.deepEqual(await page.evaluate(()=>({manna:state.manna,skin:state.waterskin})),{manna:8,skin:1});
    await page.evaluate(()=>{state.hunger=50;state.hydration=50;state.manna=0;state.waterskin=0;updateHud(true);syncJourneyTouchControls()});
    await tap('journeyTouchEat');assert.ok(await page.locator('#journeyActionFeedback.unavailable').isVisible());assert.equal(await page.evaluate(()=>state.hunger),50);
    await tap('journeyTouchDrink');assert.equal(await page.locator('#journeyActionFeedback .notice-message').innerText(),await page.evaluate(()=>drinkIssue()));
    // Active feedback must fit when all lower HUD items are present,
    // including long localized text and 140% reading scale.
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});
      const r=await page.evaluate(scale=>{
        document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));draw(.05);layoutMobileField(true);showJourneyActionFeedback({ok:false,message:drinkIssue()});
        const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth}};
        const f=box($('journeyActionFeedback')),p=box($('journeyTouchControls')),stage=box($('stageMenu')),hud=box($('mobileHudStack')),top=box($('mobileFieldTop'));
        const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>3&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>3;
        return {f,p,stage,hud,top,valid:f.x>=0&&f.r<=innerWidth+1&&p.y>=0&&p.b<=stage.y+2&&f.sw<=f.cw+2&&!overlap(p,hud)&&!overlap(p,top)};
      },scale);
      assert.ok(r.valid,JSON.stringify({lang,width,height,scale,r}));checked++;
      if(lang==='en'&&width===390&&scale==='100')await page.screenshot({path:'/tmp/manna-journey-action-feedback-390.png',animations:'disabled'});
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{document.documentElement.dataset.textSize='100';document.documentElement.style.setProperty('--manna-text-scale','1');journeyFreeCamera=true;camX=5;camY=-4;zoomT3=.8;draw(.05);layoutMobileField(true)});
    await tap('journeyTouchFocus');assert.deepEqual(await page.evaluate(()=>({x:camX,y:camY,z:zoomT3,free:journeyFreeCamera})),{x:0,y:0,z:1.7,free:false});
    assert.equal(await page.locator('#journeyActionFeedback .notice-message').innerText(),await page.evaluate(()=>t('View centred on Moses.')));
    await tap('journeyTouchFocus');assert.equal(await page.locator('#journeyActionFeedback .notice-message').innerText(),await page.evaluate(()=>t('Already centred on Moses.')));
    const notice=page.locator('#journeyActionFeedback');const x=notice.locator('.notice-close');const b=await x.boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);assert.equal(await notice.isVisible(),false);
    await tap('journeyTouchFocus');await notice.locator('.notice-message').tap();assert.equal(await notice.isVisible(),false);
  }
  assert.deepEqual(errors,[]);
  console.log('Journey shortcuts: 4 localized real touch action sequences; '+checked+' feedback layouts; resource costs, full meters, empty supplies and recenter validated.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
