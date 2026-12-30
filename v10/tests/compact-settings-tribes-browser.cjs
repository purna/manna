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






  const sizes=[[320,568],[360,640],[390,844],[430,932],[568,320],[844,390],[768,1024],[1440,900]];
  const tabs=['access','controls','audio','data','credits'];
  let settingsChecks=0,tribeChecks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{
      await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
      state.started=true;state.mode='playing';state.day=15;state.story=MannaStory.hydrate(null,16);state.trial=null;state.raidAlarm=null;
      // Long values and multi-duty strings exercise wrapping in the dense cards.
      state.tribeRoles.Reuben={manna:1,water:1,wood:1,stone:1,camp:1,watch:1};state.tribeStats.Reuben.population=1234567;
    },lang);
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});
      await page.evaluate(s=>{document.documentElement.dataset.textSize=s;document.documentElement.style.setProperty('--manna-text-scale',String(+s/100));openSettings();},scale);
      let baseline;
      for(const id of tabs){
        await page.locator('[data-settings-tab="'+id+'"]').evaluate(e=>e.click());
        const r=await page.evaluate(id=>{
          const group=$('settingsTabs'),buttons=[...group.querySelectorAll('button')],sheet=$('settingsOverlay').querySelector('.sheet'),body=sheet.querySelector('.panel-body'),caption=$('settingsTabTitle');
          const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}};
          const g=box(group),b=buttons.map(box),active=buttons.find(e=>e.getAttribute('aria-selected')==='true');
          const compact=matchMedia('(max-width:720px),(pointer:coarse)').matches;
          return {sheet:box(sheet),foot:box($('settingsClose')),body:box(body),g,b,compact,labels:buttons.every(e=>e.getAttribute('aria-label')===t(e.dataset.i18nAria)&&e.title===t(e.dataset.i18nTitle)&&!!e.querySelector('svg[aria-hidden="true"]')),caption:caption.textContent===active.getAttribute('aria-label')&&(!compact||getComputedStyle(caption).display!=='none'),active:active.dataset.settingsTab===id&& !$('settingsPanel-'+id).hidden,oneRow:b.every(e=>e.x>=g.x-1&&e.r<=g.r+1&&Math.abs(e.y-b[0].y)<1&&e.h>=44&&e.w>=43.5),noOverflow:group.scrollWidth<=group.clientWidth+2&&sheet.scrollWidth<=sheet.clientWidth+2&&body.scrollWidth<=body.clientWidth+3};
        },id);
        assert.ok(r.labels&&r.caption&&r.active&&r.oneRow&&r.noOverflow,JSON.stringify({lang,width,height,scale,id,r}));
        if(!baseline)baseline=r;
        for(const region of ['sheet','foot','body'])for(const part of ['y','b','h'])assert.ok(Math.abs(r[region][part]-baseline[region][part])<=1.5,JSON.stringify({lang,width,height,scale,id,region,part,baseline:baseline[region],current:r[region]}));
        assert.ok(r.foot.b<=height+1&&r.body.h>=35,JSON.stringify({lang,width,height,scale,id,r}));
        settingsChecks++;
      }
      if(lang==='en'&&scale==='100'&&width===390)await page.screenshot({path:'/tmp/manna-settings-icon-390.png'});
      await page.evaluate(()=>{closeSettings();openAbout('all')});
      if(width<=900){
        const r=await page.evaluate(()=>{
          const rows=[...$('aboutAllRows').querySelectorAll('.about-all-row')],sheet=$('aboutOverlay').querySelector('.sheet'),body=sheet.querySelector('.panel-body');
          const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,r:r.right,y:r.y,b:r.bottom,w:r.width}};
          const checks=rows.map(row=>{
            const cells=[...row.children].slice(2),b=cells.map(box),g=box(row);
            return {sameRow:b.slice(0,3).every(e=>Math.abs(e.y-b[0].y)<1)&&b.slice(3,6).every(e=>Math.abs(e.y-b[3].y)<1)&&b[3].y>b[0].y,distinct:[...new Set(b.slice(0,3).map(e=>Math.round(e.x)))].length===3,inside:b.every(e=>e.x>=g.x-1&&e.r<=g.r+1),labels:cells.every(e=>e.querySelector('small').getClientRects().length>0),overflow:row.scrollWidth>row.clientWidth+2||cells.some(e=>e.scrollWidth>e.clientWidth+2)};
          });
          return {rows:rows.length,bad:checks.filter(e=>!e.sameRow||!e.distinct||!e.inside||!e.labels||e.overflow),body:body.scrollWidth-body.clientWidth,sheet:sheet.scrollWidth-sheet.clientWidth};
        });
        assert.ok(r.rows===12&&!r.bad.length&&r.body<=3&&r.sheet<=3,JSON.stringify({lang,width,height,scale,r}));
        tribeChecks++;
        if(lang==='en'&&width===390&&scale==='100')await page.screenshot({path:'/tmp/manna-tribe-three-cols-390.png',animations:'disabled'});
      }
      await page.evaluate(()=>closeAbout());
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Settings: '+settingsChecks+' icon-tab layouts; All Tribes: '+tribeChecks+' three-column cards across languages and text sizes.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
