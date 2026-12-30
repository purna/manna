/* Ranked collection controls: desktop and mobile, four languages. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:655},serviceWorkers:'block'}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.url().includes('/assets/locations/stations/')&&r.status()===200)requests.push(new URL(r.url()).pathname)});
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});

  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
    const f=path.resolve(root,'.'+(u.pathname==='/'?'/game.html':u.pathname));
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
    let body=fs.readFileSync(f);
    if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};this.info={render:{},memory:{}};}setSize(){}setPixelRatio(){}render(){}};';
    const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
    return route.fulfill({status:200,body,contentType:mime});
  });
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=2;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,2);state.roleDay=2;updateHud(true);});


  let checks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);state.mode='camp';state.day=10;state.guidedCampaign=false;state.crewHarvest=null;state.roleDay=0;state.campSupply={wood:30,stone:30,water:30};state.tribeRoles=emptyTribeRoles();state.wood=0;state.stone=0;state.manna=3;state.campWater=20;openDailyRoles(true);selectMusterOverviewTab('tribes');},lang);
    for(const [width,height] of [[320,568],[390,844],[945,730],[1440,900]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});
      await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));selectMusterOverviewTab('tribes');},scale);
      const before=await page.evaluate(()=>JSON.stringify(state.tribeRoles));
      await page.locator('[data-auto-muster="assign"]').click();
      const r=await page.evaluate(()=>{const a=document.querySelector('[data-auto-muster="assign"]'),u=document.querySelector('[data-auto-muster="undo"]'),h=document.querySelector('.muster-attack-host'),b=document.querySelector('.roles-body');const ar=a.getBoundingClientRect(),ur=u.getBoundingClientRect(),hr=h.getBoundingClientRect();const overlaps=(x,y)=>Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1;return {label:a.textContent.trim(),correct:a.textContent.trim()===t('Auto assign'),bg:getComputedStyle(a).backgroundImage,h:ar.height,fit:a.scrollWidth-a.clientWidth,bodyFit:b.scrollWidth-b.clientWidth,undo:ur.width>=43&&ur.height>=43,overlap:overlaps(ar,ur)||overlaps(ar,hr)||overlaps(ur,hr)}});
      assert.ok(r.correct&&(r.bg.includes('255, 229, 156')||r.bg.includes('255, 240, 179'))&&r.h>=43&&r.fit<=2&&r.bodyFit<=3&&r.undo&&!r.overlap,JSON.stringify({lang,width,scale,r}));
      if(lang==='en')assert.equal(r.label,'Auto Assign');
      await page.locator('[data-auto-muster="undo"]').click();
      assert.equal(await page.evaluate(()=>JSON.stringify(state.tribeRoles)),before);checks++;
    }
  }
  assert.deepEqual(errors,[]);console.log('PASS: '+checks+' gold Auto Assign layouts with functional Undo');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
