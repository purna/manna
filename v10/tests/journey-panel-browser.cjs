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





  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.buildMode=null;state.layoutEdit=null;state.raidAlarm=null;state.keys={};focusPlayer();updateHud(true);draw(.05)});
  const sizes=[[320,568],[390,844],[844,390],[1440,900]];
  let checks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      for(const scale of ['100','140']){
        await page.evaluate(s=>{document.documentElement.dataset.textSize=s;document.documentElement.style.setProperty('--manna-text-scale',String(Number(s)/100));},scale);
        const r=await page.evaluate(()=>{
          const visible=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0;
          const overlay=$('aboutOverlay'),rail=overlay.querySelector('.about-rail'),picker=overlay.querySelector('.about-mobile-picker'),sheet=overlay.querySelector('.sheet'),body=overlay.querySelector('.panel-body');
          const overflow=()=>sheet.scrollWidth>sheet.clientWidth+2||body.scrollWidth>body.clientWidth+2;
          const order=[...$('topBtns').querySelectorAll('button')].map(e=>e.id);
          $('stageWalk').click();
          const journey=activeAboutTab==='journey'&&visible($('aboutPanel-journey'))&&!visible(rail)&&!visible(picker)&&!$('aboutPanel-all').classList.contains('active')&&!overflow()&&$('aboutHeading').textContent===t('Follow the Pillar');
          $('aboutClose').click();
          $('btnAbout').click();
          const all=activeAboutTab==='all'&&visible($('aboutPanel-all'))&&!visible($('aboutPanel-journey'))&&(visible(rail)||visible(picker))&&!overflow()&&$('aboutHeading').textContent===t('All tribes')&&!document.querySelector('#aboutTab-journey')&&![...$('aboutMobileTab').options].some(o=>o.value==='journey');
          if(visible(picker)){$('aboutMobileTab').value='tribe-0';$('aboutMobileTab').dispatchEvent(new Event('change'));}else $('aboutTab-tribe-0').click();
          const tribe=activeAboutTab==='tribe-0'&&visible($('aboutPanel-tribe-0'))&&!overflow();
          $('aboutClose').click();
          return {journey,all,tribe,order,closed:state.mode==='playing'};
        });
        assert.deepEqual(r.order,['btnMap','btnAbout','mobileViewToggle','btnPause','btnSettings','btnMute']);assert(r.journey&&r.all&&r.tribe&&r.closed,JSON.stringify({lang,width,height,scale,r}));checks++;
      }
    }
  }
  assert.deepEqual(errors,[]);console.log('Journey/Tribes separation and top control order:',checks,'responsive locale/scale combinations passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
