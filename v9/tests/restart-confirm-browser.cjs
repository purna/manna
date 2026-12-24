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






  const sizes=[[1440,900],[768,1024],[390,844],[320,568],[568,320],[844,390]];
  let count=0;
  const click=sel=>page.locator(sel).click();
  const saved=()=>page.evaluate(()=>({day:state.day,wood:state.wood,save:localStorage.getItem(SAVE_KEY),backup:localStorage.getItem(SAVE_BACKUP_KEY)}));
  for(const lang of ['en','es','he','ar']){
   await page.evaluate(async l=>{
     await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
     state.started=true;state.mode='playing';state.day=43;state.wood=29;state.story=MannaStory.hydrate(null,44);state.trial=null;state.raidAlarm=null;
     saveGame();openPause();
   },lang);
   assert.equal(await page.locator('#pauseTrials').count(),0);
   const before=await saved();
   await click('#pauseRestart');
   assert.equal(await page.locator('#restartOverlay').isVisible(),true);
   assert.equal(await page.locator('#pauseOverlay').isVisible(),false);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'restartCancel');
   assert.deepEqual(await saved(),before);
   for(const [width,height] of sizes)for(const scale of ['100','140']){
     await page.setViewportSize({width,height});
     const result=await page.evaluate(scale=>{
       document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));
       const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth}};
       const a=box($('restartCancel')),b=box($('restartConfirm')),sheet=box(document.querySelector('#restartOverlay .sheet'));
       return {a,b,sheet,labels:$('restartCancel').textContent===t('Cancel')&&$('restartConfirm').textContent===t('Confirm')};
     },scale);
     const {a,b,sheet}=result;
     assert.ok(result.labels&&a.w>=44&&b.w>=44&&a.h>=44&&b.h>=44&&Math.abs(a.y-b.y)<1&&(a.right<=b.x||b.right<=a.x)&&a.x>=0&&b.x>=0&&a.right<=width&&b.right<=width&&sheet.sw<=sheet.cw+2,JSON.stringify({lang,width,height,scale,result}));
     if(lang==='en'&&width===390&&scale==='100')await page.screenshot({path:'/tmp/manna-restart-confirm-390.png'});
     count++;
   }
   await click('#restartCancel');
   assert.equal(await page.locator('#pauseOverlay').isVisible(),true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'pauseRestart');
   assert.deepEqual(await saved(),before);
   await click('#pauseRestart');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#pauseOverlay').isVisible(),true);
   assert.deepEqual(await saved(),before);
   await click('#pauseRestart');
   await click('#restartConfirm');
   const after=await saved();
   assert.equal(after.day,1);assert.notEqual(after.save,before.save);assert.notEqual(after.wood,before.wood);
   assert.equal(await page.locator('#restartOverlay').isVisible(),false);
  }
  assert.deepEqual(errors,[]);
  console.log('New Journey: '+count+' responsive confirmations, default Cancel focus, Escape and Cancel preserve save and backup exactly; explicit Confirm resets isolated journey.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
