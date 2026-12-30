/* Responsive field geometry: desktop zoom, tablets, mobile and outcome notices. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'}),errors=[],requests=[];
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
  const sizes=[[320,568],[390,844],[844,390],[768,1024]];
  let layouts=0;
  await page.evaluate(()=>{state.clickMode='walk';state.buildMode=null;state.layoutEdit=null;state.raidAlarm=null;state.guidedCampaign=false;state.visited=new Set(STATIONS.map((s,i)=>s.canonicalOrder?i:null).filter(i=>i!==null));state.player.x=CAMP.x+6;state.player.y=CAMP.y+6;people.length=0;raiders.length=0;foeCamps.length=0;state.log=[];people.push({x:state.player.x+.12,y:state.player.y,tribe:'Judah',trait:'murmurer',counselCd:0,hoard:0});updateInteraction();syncJourneyTouchControls();layoutMobileField(true)});
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);updateInteraction();syncJourneyTouchControls()},lang);
    for(const [width,height] of sizes)for(const scale of [100,140])for(const mode of ['tap','stick']){
      await page.setViewportSize({width,height});
      const r=await page.evaluate(({scale,mode})=>{document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));setJourneyTouchMode(mode);layoutMobileField(true);
        const el=$('journeyTouchInteract'),b=el.getBoundingClientRect(),panel=$('journeyTouchControls'),other=[...panel.querySelectorAll('button:not([hidden]),#journeyStick:not([hidden])'),...$('stageMenu').querySelectorAll('button')].filter(x=>x!==el&&x.getBoundingClientRect().width);
        return {label:$('journeyTouchInteractLabel').textContent,expected:t('Offer counsel'),key:el.querySelector('kbd').textContent,w:b.width,h:b.height,off:b.left<0||b.right>innerWidth+1||b.top<0||b.bottom>innerHeight,over:other.some(x=>{const c=x.getBoundingClientRect();return Math.min(c.right,b.right)-Math.max(c.left,b.left)>2&&Math.min(c.bottom,b.bottom)-Math.max(c.top,b.top)>2}),overflow:panel.scrollWidth-panel.clientWidth,hint:$('contextNote').textContent};
      },{scale,mode});
      assert.ok(r.label===r.expected&&r.key==='E'&&r.w>=44&&r.h>=44&&!r.off&&!r.over&&r.overflow<=2&&!r.hint.includes('Counsel with E.'),JSON.stringify({lang,width,height,scale,mode,...r}));layouts++;
    }
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(async()=>{await I18N.setLocale('en');setJourneyTouchMode('tap');document.documentElement.style.setProperty('--manna-text-scale','1');updateInteraction();syncJourneyTouchControls();layoutMobileField(true);});
  await page.screenshot({path:'/tmp/manna-counsel-mobile.png'});
  const before=await page.evaluate(()=>state.faith);
  await page.locator('#journeyTouchInteract').tap();
  const counsel=await page.evaluate(()=>({cd:people[0].counselCd,faith:state.faith,log:state.log,expected:['{tribe} heeds your counsel and mends their ways.','{tribe} refuses your counsel and turns away.'].map(key=>t(key,{tribe:'Judah'}))}));
  assert.ok(counsel.cd===28&&[before-1,before+2].includes(counsel.faith)&&counsel.log.some(l=>counsel.expected.includes(l)),JSON.stringify(counsel));
  // Moving away hides the contextual action and cannot counsel from distance.
  await page.evaluate(()=>{people[0].x+=20;updateInteraction();syncJourneyTouchControls()});
  assert.equal(await page.locator('#journeyTouchInteract').isVisible(),false);
  // Context labels for the same eight keyboard interaction types.
  const labels=await page.evaluate(()=>['raider','foe','wood','rock','citizen','market','fire','water'].map(type=>journeyInteractionLabel({type})));
  assert.deepEqual(labels,['Defend','War council','Gather wood','Gather stone','Offer counsel','Open market','Warm up','Water source']);
  await page.evaluate(()=>{state.player.x=CAMP.x;state.player.y=CAMP.y;state.warmth=20;updateInteraction();syncJourneyTouchControls()});
  assert.equal(await page.locator('#journeyTouchInteractLabel').textContent(),'Warm up');
  await page.locator('#journeyTouchInteract').tap();
  assert.equal(await page.evaluate(()=>state.warmth),65);
  await page.evaluate(()=>{state.mode='roles';syncJourneyTouchControls()});
  assert.equal(await page.locator('#journeyTouchControls').isVisible(),false);
  assert.deepEqual(errors,[]);console.log('PASS:',layouts,'localized touch layouts, actual counsel and fire interactions, eight action labels and range gating.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
