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
    await page.evaluate(async l=>{await I18N.setLocale(l);state.mode='camp';state.day=10;state.guidedCampaign=false;state.crewHarvest=null;state.roleDay=0;state.campSupply={wood:30,stone:30,water:30};state.tribeRoles=emptyTribeRoles();state.wood=0;state.stone=0;state.manna=3;state.campWater=20;
      state.tribeRoles.Reuben.camp=2;state.tribeRoles.Judah.watch=3;state.collectionPriority=['manna','water','wood','stone'];openDailyRoles(true);selectMusterOverviewTab('stores');},lang);
    for(const [width,height] of [[320,568],[390,844],[945,730],[1440,900]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});
      await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));state.collectionPriority=['manna','water','wood','stone'];selectMusterOverviewTab('stores');document.querySelector('.report-detail:has(.collection-priority-list)').open=true;},scale);
      const baseline=await page.evaluate(()=>JSON.stringify(state.tribeRoles));
      await page.locator('[data-priority-resource="wood"] [data-priority-move="up"]').click();
      await page.locator('[data-priority-resource="wood"] [data-priority-move="up"]').click();
      const layout=await page.evaluate(()=>{const list=document.querySelector('.collection-priority-list'),body=$('rolesOverlay').querySelector('.roles-body');return {order:[...list.children].map(e=>e.dataset.priorityResource),targets:[...list.querySelectorAll('button')].map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height]),overflow:Math.max(list.scrollWidth-list.clientWidth,body.scrollWidth-body.clientWidth),roles:JSON.stringify(state.tribeRoles)}});
      assert.equal(layout.order[0],'wood');assert.equal(layout.roles,baseline);
      assert.ok(layout.overflow<=3&&layout.targets.every(([w,h])=>w>=43&&h>=43),JSON.stringify({lang,width,scale,layout}));
      await page.locator('[data-assign-collection]').click();
      assert.ok(await page.evaluate(()=>state.tribeRoles.Reuben.camp===2&&state.tribeRoles.Judah.watch===3&&state.wood===0));
      checks++;
      if(lang==='en'&&width===390&&scale===100)await page.screenshot({path:'/tmp/manna-collection-priority-390.png'});
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: '+checks+' responsive ranked-collection layouts, up/down actions and preserved Camp/Watch');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
