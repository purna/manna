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
  const sizes=[[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[600,960],[768,1024],[568,320],[667,375],[844,390],[915,412],[1024,600]];
  const groups={},bad=[],examples={};let count=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      for(const scale of ['100','140'])for(const [expanded,mode,tutorial,guide,camera] of [[false,'tap',false,false,false],[true,'tap',false,false,false],[true,'stick',false,false,false],[false,'stick',true,false,false],[true,'stick',true,true,false],[true,'stick',false,false,true]]){
        const r=await page.evaluate(({expanded,mode,tutorial,guide,camera,scale})=>{
          document.documentElement.dataset.textSize=scale;
          document.documentElement.style.setProperty('--manna-text-scale',String(Number(scale)/100));
          $('hudPanel').classList.toggle('is-min',!expanded);
          setJourneyTouchMode(mode);state.interaction={type:'fire'};syncJourneyTouchControls();
          $('contextNote').textContent=t('The campfire — warm yourself and recover.');
          $('tutorialPanel').hidden=!tutorial;if(tutorial){state.tutorialStep=0;renderTutorial();}setMobileGuide(guide);setMobileCamera(camera);layoutMobileField(true);
          const inner=$('dailyHud'),outer=$('hudPanel'),details=$('hudDetails');
          const i=inner.getBoundingClientRect(),d=details.getBoundingClientRect();
          if(!outer.contains(inner)||!details.contains(inner)||expanded&&(Math.abs(i.width-d.width)>2||i.left<d.left-1||i.right>d.right+1||inner.scrollWidth>inner.clientWidth+2)||!expanded&&i.width>0)throw Error('Gathered Today panel is not contained or folded correctly');
          const names=['journeyHud','mobileHudStack','resources','contextNote','tutorialPanel','log','appVersion'];
          const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&s.opacity!=='0';};
          const elems=names.map(n=>[n,document.getElementById(n)]).concat([...document.querySelectorAll('#topBtns button,#viewPanel button,#stageMenu button,#journeyTouchControls button,#journeyStick')].map((e,i)=>[e.id||'stage:'+e.dataset.stage,e]));
          const rects=elems.filter(([n,e])=>e&&visible(e)&&(n!=='log'||e.textContent.trim())).map(([n,e])=>{let r=e.getBoundingClientRect();return {n,x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom,scroll:e.scrollWidth,client:e.clientWidth}});
          const stage=$('stageMenu').getBoundingClientRect(),dock=$('mobileFieldBottom').getBoundingClientRect();
          if(dock.left<9||innerWidth-dock.right<9||innerHeight-stage.bottom<9||parseFloat(getComputedStyle($('stageMenu')).columnGap)<6)throw Error('Bottom toolbar has insufficient edge/button spacing');
          if(camera){const view=$('viewPanel').getBoundingClientRect();if(stage.top-view.bottom<3||parseFloat(getComputedStyle($('viewPanel')).columnGap)<6)throw Error('Camera and stage controls are crowded');}
          const clashes=[];
          for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j],w=Math.min(a.r,b.r)-Math.max(a.x,b.x),h=Math.min(a.b,b.b)-Math.max(a.y,b.y);if(w>3&&h>3)clashes.push([a.n,b.n,Math.round(w*h)])}
          return {clashes,off:rects.filter(x=>x.x<-2||x.y<-2||x.r>innerWidth+2||x.b>innerHeight+2).map(x=>x.n),rects};
        },{expanded,mode,tutorial,guide,camera,scale});
        count++;for(const [x,y,area] of r.clashes){const k=[x,y].sort().join(' × ');groups[k]=(groups[k]||0)+1;examples[k]??={lang,width,height,scale,expanded,mode,tutorial,area};}
        for(const x of r.off){const k='offscreen '+x;groups[k]=(groups[k]||0)+1;examples[k]??={lang,width,height,scale,expanded,mode,tutorial};}
        if(r.clashes.length||r.off.length)bad.push({lang,width,height,scale,expanded,mode,tutorial,guide,camera,...r,guide,camera});
        if(lang==='en'&&scale==='140'&&expanded&&mode==='stick'&&tutorial&&((width===320&&height===568)||(width===844&&height===390)||(width===390&&height===844)))await page.screenshot({path:'/tmp/manna-audit-after-'+width+'x'+height+'.png'});
        if(lang==='en'&&scale==='100'&&camera&&width===390)await page.screenshot({path:'/tmp/manna-spaced-camera-390.png'});
      }
    }
  }
  console.log('Checked',count,'layouts; bad',bad.length,'errors',errors);
  console.log(Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,60));
  fs.writeFileSync('/tmp/manna-v9-overlap-after.json',JSON.stringify({count,bad,groups,examples},null,2));assert.equal(errors.length,0);assert.equal(bad.length,0,'Mobile UI rectangles clash or leave the viewport');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
