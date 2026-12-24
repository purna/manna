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
  const sizes=[[320,568],[360,640],[390,844],[430,932],[768,1024],[568,320],[844,390],[915,412]];
  const panels=['camp','roles','map','settings','defend','defendCamera'];let count=0;const bad=[],groups={};
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      for(const scale of ['100','140'])for(const panel of panels){
        const r=await page.evaluate(({panel,scale})=>{
          document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(Number(scale)/100));
          if(defenseDockOpen())closeDefendMenu();
          document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));
          $('tutorialPanel').hidden=true;state.mode='playing';state.clickMode='walk';state.buildMode=null;state.layoutEdit=null;state.raidAlarm=null;state.trial=null;
          state.watchDuty={Judah:4};state.wood=20;state.stone=20;state.story=MannaStory.hydrate(null,16);
          setMobileCamera(false);
          if(panel==='camp')openCamp();
          else if(panel==='roles')openDailyRoles(true);
          else if(panel==='map')openMap('journey');
          else if(panel==='settings'){openSettings();selectSettingsTab('controls')}
          else {openDefendMenu();if(panel==='defendCamera')setMobileCamera(true);}
          syncJourneyTouchControls();draw(0);layoutMobileField(true);
          const name=panel.startsWith('defend')?'defendOverlay':panel+'Overlay';
          const root=$(name),sheet=root.querySelector('.sheet'),body=sheet?.querySelector('.panel-body')||sheet?.querySelector('#defendBody'),footer=sheet?.querySelector('.panel-footer');
          const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight}};
          const m={sheet:box(sheet),body:box(body),footer:box(footer),dock:box(root),hud:box($('mobileHudStack')),bottom:box($('mobileFieldBottom')),top:box($('mobileFieldTop')),camera:box($('viewPanel')),open:root.classList.contains('open')};
          const closeId=panel.startsWith('defend')?'defendClose':panel==='roles'?'rolesConfirm':panel+'Close';m.close=box($(closeId));
          const reasons=[];
          if(!m.open)reasons.push('not open');
          if(m.sheet&&(m.sheet.x < -2||m.sheet.r>innerWidth+2||m.sheet.y<-2||m.sheet.b>innerHeight+2))reasons.push('sheet offscreen');
          if(m.sheet?.sw>m.sheet?.cw+3)reasons.push('sheet horizontal overflow');
          if(m.body?.sw>m.body?.cw+3)reasons.push('body horizontal overflow');
          // Long short-landscape content may require scrolling vertically to
          // reach its footer; horizontal or unreachable footer is not okay.
          if(m.close&&(m.close.x<-2||m.close.r>innerWidth+2))reasons.push('close button lateral overflow');
          if(panel.startsWith('defend')){
            const overlaps=(a,b)=>a&&b&&Math.min(a.r,b.r)-Math.max(a.x,b.x)>3&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>3;
            if(overlaps(m.dock,m.bottom))reasons.push('defense dock × bottom controls');
            if(overlaps(m.dock,m.top))reasons.push('defense dock × top controls');
            if(overlaps(m.dock,m.hud))reasons.push('defense dock × HUD');
            if(m.close&&(m.close.y<-2||m.close.b>innerHeight+2))reasons.push('defend close offscreen');
          }
          return {reasons,...m};
        },{panel,scale});count++;
        if(r.reasons.length){bad.push({lang,width,height,scale,panel,...r});for(const reason of r.reasons)groups[reason]=(groups[reason]||0)+1;}
        if(lang==='en'&&scale==='140'&&((width===320&&height===568)||(width===568&&height===320)))await page.screenshot({path:'/tmp/manna-panel-'+panel+'-'+width+'x'+height+'.png'});
      }
    }
  }
  console.log('Panel cases',count,'bad',bad.length,'errors',errors,groups);
  fs.writeFileSync('/tmp/manna-v9-panel-audit.json',JSON.stringify({count,bad,groups,errors},null,2));assert.equal(errors.length,0);assert.equal(bad.length,0,'Mobile panels clash or overflow horizontally');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
