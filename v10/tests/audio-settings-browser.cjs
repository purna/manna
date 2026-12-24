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





  // Stub playback before the first trusted user gesture; no sound is emitted.
  await page.evaluate(()=>{window.__audioMedia=[];window.Audio=class{
    constructor(path){this.path=path;this.paused=true;this.currentTime=0;this.volume=0;this.readyState=1;this.plays=0;window.__audioMedia.push(this)}
    play(){this.paused=false;this.plays++;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}
  };});
  assert.equal(await page.evaluate(()=>MannaAudio.unlocked()),false);
  await page.locator('#menuBegin').click(); // real gesture unlocks menu first
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.musicOn=true;state.sfxOn=true;state.muted=false;for(let i=0;i<40;i++)MannaAudio.step(.1);openSettings();selectSettingsTab('audio')});
  assert.ok(await page.locator('#audioLevel-music').isVisible());assert.equal(await page.locator('#questBanner').isVisible(),false);
  for(const [key,level] of [['music',40],['ambience',20],['effects',50],['narration',80]]){
    await page.locator('#audioLevel-'+key).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},level);
    assert.equal(await page.locator('[data-audio-value="'+key+'"]').innerText(),level+'%');
  }
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem(SETTINGS_KEY)).audioMix);
  assert.deepEqual(saved,{music:40,effects:50,ambience:20,narration:80});
  const audio=await page.evaluate(()=>{playSfx('water',.5);const fx=__audioMedia.at(-1);const before=fx.volume;setMuted(true);return {before,stopped:fx.paused,speech:MannaAudio.speechVolume(),all:__audioMedia.every(a=>a.paused)}});
  assert.equal(audio.before,.25);assert.equal(audio.speech,0);assert.ok(audio.stopped&&audio.all);
  await page.evaluate(()=>{setMuted(false);MannaAudio.load({music:35,effects:45,ambience:25,narration:85});saveAppSettings();loadAppSettings()});
  assert.equal(await page.locator('#audioLevel-music').inputValue(),'35');
  // All labels and range controls fit the Audio tab at phone sizes.
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const scale of ['100','140']) for(const size of [{width:320,height:568},{width:390,height:844},{width:568,height:320},{width:844,height:390},{width:768,height:1024}]){
      await page.setViewportSize(size);
      const r=await page.evaluate(scale=>{document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(Number(scale)/100));const body=$('settingsOverlay').querySelector('.panel-body');return {body:[body.scrollWidth,body.clientWidth],rows:[...document.querySelectorAll('.audio-level-row')].map(e=>[e.scrollWidth,e.clientWidth])}},scale);
      assert.ok(r.body[0]<=r.body[1]+3,JSON.stringify([lang,scale,size,r]));assert.ok(r.rows.every(([a,b])=>a<=b+3),JSON.stringify(r));
    }
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/manna-v9-audio-settings.png'});
  assert.equal(errors.length,0,errors.join(';'));console.log('Audio mixer, settings persistence, global mute and 40 locale/mobile layouts passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
