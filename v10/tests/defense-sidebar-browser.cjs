/* Desktop defense sidebar and compact mobile drawer. */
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
  const sizes=[[1920,1080],[1440,900],[960,655],[821,650],[820,600],[768,1024],[390,844],[320,568],[844,390],[568,320]];
  let checks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);state.watchDuty={Judah:3};state.wood=40;state.stone=40;state.visited=new Set(STATIONS.map((s,i)=>s.canonicalOrder?i:null).filter(i=>i!==null));openDefendMenu();syncJourneyTouchControls();},lang);
    for(const [width,height] of sizes)for(const scale of [100,140]){
      await page.setViewportSize({width,height});
      for(const tab of ['add','controls','overview']){
        await page.evaluate(({scale,tab})=>{document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));selectDefenseTab(tab);layoutMobileField(true)},{scale,tab});
        const r=await page.evaluate(()=>{
          const d=$('defendOverlay'),sheet=d.querySelector('.sheet'),b=sheet.getBoundingClientRect(),body=$('defendBody'),stage=$('stageMenu').getBoundingClientRect(),top=$('mobileFieldTop').getBoundingClientRect(),mobile=document.body.classList.contains('mobile-field-layout'),tabs=[...$('defendTabs').querySelectorAll('button')],head=$('defendClose').getBoundingClientRect();
          const overlap=(a,c)=>Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2;
          const active=[...body.querySelectorAll('section')].find(e=>!e.hidden&&e.getBoundingClientRect().height>0);
          return {mobile,rect:{left:b.left,top:b.top,right:b.right,bottom:b.bottom,height:b.height},fit:b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1,
            noOverlap:!overlap(b,stage)&&!overlap(b,top),tabs:tabs.every(e=>e.getBoundingClientRect().height>=43)&&tabs.filter(e=>e.getAttribute('aria-selected')==='true').length===1,
            bodyFit:body.clientHeight>20&&body.scrollWidth<=body.clientWidth+3,bodyHeight:body.clientHeight,done:head.height>=43,
            active:active?.id,stats:$('defendQuickStats').children.length,hudHidden:getComputedStyle($('mobileHudStack')).display==='none'};
        });
        assert.ok(r.fit&&r.noOverlap&&r.tabs&&r.bodyFit&&r.done&&r.stats===6&&(r.mobile?r.rect.bottom<=height-40:r.rect.left<=10&&r.rect.top<=15&&r.rect.height>=height-25&&r.hudHidden),JSON.stringify({lang,width,height,scale,tab,r}));checks++;
        if(lang==='en'&&scale===100&&[960,390,568].includes(width))await page.screenshot({path:'/tmp/manna-defense-sidebar-'+width+'-'+tab+'.png'});
      }
    }
    await page.evaluate(()=>closeDefendMenu());
    assert.equal(await page.locator('#defendOverlay').isVisible(),false);
    assert.ok(await page.locator('#hudPanel').isVisible());
  }
  assert.deepEqual(errors,[]);console.log('PASS:',checks,'defense sidebar/drawer tab layouts, six overview metrics and restored HUD.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
