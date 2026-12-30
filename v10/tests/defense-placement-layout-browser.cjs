/* Defense placement review: one visible dock, fixed action buttons, real cancel and confirm. */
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
  const sizes=[[1920,1080],[1440,900],[960,655],[820,600],[390,844],[320,568],[844,390],[568,320]];
  const spot=await page.evaluate(()=>{state.watchDuty={Judah:5};state.wood=40;state.stone=40;state.visited=new Set(STATIONS.map((s,i)=>s.canonicalOrder?i:null).filter(i=>i!==null));openDefendMenu();for(let r=5;r<35;r++)for(let a=0;a<360;a+=10){const x=Math.round(CAMP.x+r*Math.cos(a*Math.PI/180)),y=Math.round(CAMP.y+r*Math.sin(a*Math.PI/180));if(!structurePlacementIssue(x,y,'sentry'))return{x,y}}return null});
  assert.ok(spot);
  let count=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);cancelBuild();},lang);
    for(const [width,height] of sizes)for(const scale of [100,140]){
      await page.setViewportSize({width,height});
      await page.evaluate(({scale,spot})=>{document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));selectDefenseTool('sentry');stageDefensePlacement(spot.x,spot.y);syncJourneyTouchControls();layoutMobileField(true)}, {scale,spot});
      const r=await page.evaluate(()=>{
        const review=$('buildBanner'),dock=$('defendOverlay'),b=review.getBoundingClientRect(),stage=$('stageMenu').getBoundingClientRect(),actions=[...review.querySelectorAll('.placement-review-actions button')];
        const status=review.querySelector('.placement-review-status').getBoundingClientRect();
        const visibleStatus=status.top>=b.top&&status.bottom<=b.bottom&&actions.every(e=>e.getBoundingClientRect().top>=status.bottom);
        const reachable=actions.every(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return r.height>=43&&r.width>=43&&x>0&&x<innerWidth&&y>0&&y<innerHeight&&e.contains(document.elementFromPoint(x,y));});
        return {visibleStatus,review:!review.hidden,hiddenDock:getComputedStyle(dock).visibility==='hidden',paused:campPlanningPaused(),reachable,off:b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>stage.top+1,buttons:actions.length,overflow:review.scrollWidth-review.clientWidth};
      });
      assert.ok(r.visibleStatus&&r.review&&r.hiddenDock&&r.paused&&r.reachable&&!r.off&&r.buttons===2&&r.overflow<=2,JSON.stringify({lang,width,height,scale,r}));count++;
      if(lang==='en'&&scale===100&&[960,390,568].includes(width))await page.screenshot({path:'/tmp/manna-defense-review-'+width+'.png'});
      await page.locator('#buildBanner [data-defense-preview="cancel"]').click();
      assert.ok(await page.locator('#defendOverlay').isVisible());
      assert.equal(await page.evaluate(()=>!!state.defenseDraft),false);
    }
  }
  await page.setViewportSize({width:960,height:655});
  await page.evaluate(async()=>{await I18N.setLocale('en');selectDefenseTool('sentry');stageDefensePlacement(0,0);layoutMobileField(true)});
  assert.ok(await page.locator('#buildBanner [data-defense-preview="confirm"]').isDisabled());
  const before=await page.evaluate(()=>({count:structures.length,wood:state.wood}));
  await page.evaluate(({x,y})=>stageDefensePlacement(x,y),spot);
  await page.locator('#buildBanner [data-defense-preview="confirm"]').click();
  assert.deepEqual(await page.evaluate(()=>({count:structures.length,wood:state.wood})),{count:before.count+1,wood:before.wood});
  assert.ok(await page.locator('#defendOverlay').isVisible());
  assert.equal(await page.locator('#buildBanner').isVisible(),false);
  assert.deepEqual(errors,[]);console.log('PASS:',count,'placement layout checks, invalid tile, actual cancel and confirm, dock restored.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
