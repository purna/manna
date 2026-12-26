const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{const browser=await chromium.launch({headless:true,args:['--disable-gpu','--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',contrast:'more'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);
  if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
  const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'}[path.extname(f)]||'application/octet-stream';
  let body=fs.readFileSync(f);if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';
  return route.fulfill({status:200,body,contentType:type});
 });
 await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});
 const modal=()=>page.evaluate(()=>MannaAccessibility.active());
 assert.equal(await modal(),'menuOverlay');assert.ok(await page.evaluate(()=>document.querySelector('#hud').inert&&document.querySelector('#menuOverlay').getAttribute('aria-modal')==='true'&&document.documentElement.classList.contains('high-contrast')&&motionMode==='quiet'));
 await page.locator('#menuSettings').focus();await page.keyboard.press('Space');assert.equal(await modal(),'settingsOverlay');
 assert.ok(await page.evaluate(()=>document.querySelector('#menuOverlay').inert&&!document.querySelector('#settingsOverlay').inert));
 // Tab wraps from last control to first, cannot reach field under dialog.
 await page.locator('#settingsClose').focus();await page.keyboard.press('Tab');
 assert.ok(await page.evaluate(()=>document.querySelector('#settingsOverlay').contains(document.activeElement)));
 // Settings tab arrow navigation; native range keyboard must not be swallowed.
 await page.locator('[data-settings-tab="access"]').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>document.activeElement.dataset.settingsTab),'controls');
 await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>document.activeElement.dataset.settingsTab),'audio');
 await page.locator('#audioLevel-music').focus();let old=Number(await page.locator('#audioLevel-music').inputValue());await page.keyboard.press('ArrowRight');assert.equal(Number(await page.locator('#audioLevel-music').inputValue()),Math.min(100,old+5));
 await page.evaluate(()=>selectSettingsTab('access'));
 await page.selectOption('#setContrast','high');await page.selectOption('#setReadableFont','simple');await page.selectOption('#setMotion','off');
 assert.ok(await page.evaluate(()=>document.documentElement.classList.contains('simple-reading')&&document.body.classList.contains('animations-off')&&motionPreference==='off'&&JSON.parse(localStorage.getItem('manna-accessibility-v9')).font==='simple'));
 await page.selectOption('#setMotion','system');assert.equal(await page.evaluate(()=>motionMode),'quiet');
 await page.evaluate(()=>closeSettings());assert.equal(await modal(),'menuOverlay');assert.equal(await page.evaluate(()=>document.activeElement.id),'menuSettings');
 // Start an isolated field state then open map and close using the real buttons; restore focus.
 await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.keys={w:true};});
 await page.locator('#btnMap').focus();await page.keyboard.press('Space');assert.equal(await modal(),'mapOverlay');assert.ok(await page.evaluate(()=>!state.keys.w&&document.querySelector('#hud').inert));
 await page.keyboard.press('Escape');assert.equal(await modal(),null);assert.equal(await page.evaluate(()=>document.activeElement.id),'btnMap');
 await page.keyboard.down('w');assert.equal(await page.evaluate(()=>state.keys.w),true);await page.keyboard.up('w');
 // Input arrow keys and Space cannot advance gameplay, even when clicked in overlays.
 await page.evaluate(()=>openSettings());await page.evaluate(()=>selectSettingsTab('access'));
 const sizes=[[320,568],[390,844],[430,932],[768,1024],[568,320],[844,390],[1440,900]];
 let checks=0;
 for(const lang of ['en','es','he','ar']){
  await page.evaluate(async l=>await I18N.setLocale(l),lang);
  await page.evaluate(()=>selectSettingsTab('credits'));
  const kit=page.locator('[data-press-kit-link]');
  assert.ok(await kit.isVisible());
  assert.equal(await kit.getAttribute('href'),'https://purna.github.io/manna/press/'+lang+'.html');
  assert.equal(await kit.getAttribute('target'),'_blank');
  assert.equal(await kit.textContent(),await page.evaluate(()=>t('View Press Kit')));
  await page.evaluate(()=>selectSettingsTab('access'));
  for(const [width,height] of sizes)for(const scale of [100,140]){
   await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));},scale);
   const r=await page.evaluate(()=>{const sh=$('settingsOverlay').querySelector('.sheet'),body=sh.querySelector('.panel-body'),panel=$('settingsPanel-access');return {sheet:sh.scrollWidth-sh.clientWidth,body:body.scrollWidth-body.clientWidth,rows:[...panel.querySelectorAll('.settings-row')].map(e=>e.scrollWidth-e.clientWidth),html:document.documentElement.scrollWidth-innerWidth}});
   assert.ok(r.sheet<=2&&r.body<=2&&r.html<=2&&r.rows.every(n=>n<=2),JSON.stringify({lang,width,height,scale,r}));checks++;
   await page.evaluate(()=>selectSettingsTab('credits'));
   const pressLayout=await page.locator('.settings-press-kit').evaluate(el=>({overflow:el.scrollWidth-el.clientWidth,linkHeight:el.querySelector('a').getBoundingClientRect().height}));
   assert.ok(pressLayout.overflow<=2&&pressLayout.linkHeight>=44,JSON.stringify({lang,width,height,scale,pressLayout}));
   await page.evaluate(()=>selectSettingsTab('access'));

   if(lang==='en'&&width===390&&scale===140)await page.screenshot({path:'/tmp/manna-v9-access-settings.png'});
  }
 }
 // Reload restores preferences, not campaign state.
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});
 assert.ok(await page.evaluate(()=>MannaAccessibility.preferences().contrast==='high'&&MannaAccessibility.preferences().font==='simple'&&motionPreference==='system'));
 assert.deepEqual(errors,[]);
 console.log('Passed focus, native keys, restoration, system media, persistence and '+checks+' accessibility settings layouts.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
