const {chromium,webkit}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const useWebKit=process.env.SCROLL_ENGINE==='webkit';
 const browser=useWebKit?await webkit.launch({headless:true}):await chromium.launch({headless:true,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:!useWebKit,hasTouch:!useWebKit,serviceWorkers:'block'});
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






  const session=useWebKit?null:await page.context().newCDPSession(page);
  const panes=['camp','roles','map','settings','all','chronicle','watch','gate','pause'];
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).touchAction),'auto');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('canvas#c')).touchAction),'none');
  const sizes=[[390,844,'100'],[320,568,'140'],[568,320,'140']];
  const findings=[];let checked=0;
  async function swipe(x,y,delta){
    // WebKit does not expose CDP touch sequences; use its native wheel
    // path to check the same scroll containers, not a direct scrollTop change.
    if(useWebKit){await page.mouse.move(x,y);await page.mouse.wheel(0,-delta);await page.waitForTimeout(300);return;}
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1,radiusX:4,radiusY:4}]});
    for(let i=1;i<=10;i++){
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+delta*i/10,id:1,radiusX:4,radiusY:4}]});
      await new Promise(r=>setTimeout(r,17));
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await new Promise(r=>setTimeout(r,250));
  }
  for(const [width,height,scale] of sizes){
    await page.setViewportSize({width,height});
    for(const pane of panes){
      await page.evaluate(async ({pane,scale})=>{
        document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));
        document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.started=true;state.mode='playing';state.day=42;state.story=MannaStory.hydrate(null,43);state.trial=null;state.raidAlarm=null;state.keys={};
        closeMusterModal();state.dayLog=Array.from({length:42},(_,i)=>({day:i+1,attacks:[]}));state.wood=20;
        if(pane==='camp')openCamp();
        if(pane==='roles')openDailyRoles(true);
        if(pane==='map'){openMap('journey');selectMapRegion('egypt');mapLoreOpen='region:egypt';renderMapInfo();}
        if(pane==='settings'){openSettings();selectSettingsTab('access');}
        if(pane==='all')openAbout('all');
        if(pane==='chronicle')openAbout('journey');
        if(pane==='watch')openSetWatch();
        if(pane==='gate')await openGateCourt();
        if(pane==='pause')openPause();
      },{pane,scale});
      if(pane==='chronicle'){await page.locator('#journeyStoryChronicle').evaluate(e=>e.click());await page.waitForFunction(()=>document.querySelector('#eventList .chron-day-line'),{},{timeout:15000,polling:100});}
      await page.waitForTimeout(240);
      // Pick the largest actual vertical scroller, and swipe on its content,
      // not a synthetic scrollTop setter or invisible scrollbar.
      const info=await page.evaluate(()=>{
        const root=[...document.querySelectorAll('.overlay.open')].filter(e=>!e.inert).at(-1);if(!root)return null;
        const candidates=[...root.querySelectorAll('*')].filter(e=>e instanceof HTMLElement&&e.clientHeight>25&&e.scrollHeight-e.clientHeight>12&&['auto','scroll'].includes(getComputedStyle(e).overflowY)&&e.getBoundingClientRect().width>0);
        candidates.sort((a,b)=>b.clientHeight*b.clientWidth-a.clientHeight*a.clientWidth);
        const target=candidates[0];if(!target)return {noOverflow:true,root:root.id,geometry:[...root.querySelectorAll('.sheet,.panel-body,.cgw-stage')].map(e=>({class:e.className,client:e.clientHeight,scroll:e.scrollHeight,overflow:getComputedStyle(e).overflowY}))};
        target.scrollTop=0;window._scrollTestTarget=target;
        const r=target.getBoundingClientRect(),top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);let x=r.x+r.width*.5,y=top+(bottom-top)*.79,delta=-(bottom-top)*.50;
        // avoid controls that claim a gesture (slider, textareas, maps).
        for(const fraction of [.5,.24,.7,.16,.83]){
          const xx=r.x+r.width*fraction,hit=document.elementFromPoint(xx,y);
          if(target.contains(hit)&&!hit.closest('input[type=range],textarea,select,canvas')){x=xx;break;}
        }
        const hit=document.elementFromPoint(x,y);
        return {name:root.id,cls:target.className,x,y,delta,client:target.clientHeight,scroll:target.scrollHeight,hit:hit?.tagName,hitClass:hit?.className,inside:target.contains(hit),action:getComputedStyle(target).touchAction};
      });
      if(!info||info.noOverflow){console.log('No scrollable content',pane,width,height,info);if(['gate','all','chronicle','settings','watch','camp','roles','map'].includes(pane))findings.push({pane,width,height,scale,info,reason:'expected a reachable scroll area'});continue;}
      if(!info.inside||Math.abs(info.delta)<15){findings.push({pane,width,height,scale,info,reason:'no reachable swipe area'});continue;}
      await swipe(info.x,info.y,info.delta);
      const actual=await page.evaluate(()=>({scroll:window._scrollTestTarget.scrollTop,rootScroll:document.scrollingElement.scrollTop}));
      checked++;
      if(actual.scroll<=5||actual.rootScroll!==0)findings.push({pane,width,height,scale,info,actual});
      // Check reverse movement too on the two previously clipped screens.
      if(['roles','gate'].includes(pane)&&height===320&&actual.scroll>5){
        await swipe(info.x,info.y+info.delta,-info.delta);
        const reverse=await page.evaluate(()=>window._scrollTestTarget.scrollTop);
        if(reverse>=actual.scroll-5)findings.push({pane,width,height,scale,reason:'reverse swipe did not scroll back',actual,reverse});
      }
    }
  }
  if(!useWebKit){
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));closeMusterModal();state.mode='playing';state.clickMode='walk';state.buildMode=null;state.raidAlarm=null;cancelJourneyRoute();focusPlayer();for(let i=0;i<8;i++)draw(.1);layoutMobileField(true);});
    const before=await page.evaluate(()=>({x:camX,y:camY}));
    await swipe(190,470,-100);
    const after=await page.evaluate(()=>({x:camX,y:camY,rootScroll:document.scrollingElement.scrollTop,free:journeyFreeCamera}));
    assert.ok(after.free&&Math.hypot(after.x-before.x,after.y-before.y)>.01&&after.rootScroll===0,JSON.stringify({before,after}));
  }
  console.log(useWebKit?'WebKit native wheel results':'Chromium native swipe results',checked,JSON.stringify(findings,null,2),'errors',errors);
  if(!process.env.SCROLL_BASELINE){assert.deepEqual(findings,[]);assert.deepEqual(errors,[]);}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
