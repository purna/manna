const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,process.env.MANNA_PREVIEW_V10==='1'?'../release-preview/dist':'../../dist');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.mp4':'video/mp4','.zip':'application/zip','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}
 const size=fs.statSync(p).size,range=req.headers.range,headers={'content-type':mime[path.extname(p)]||'application/octet-stream','accept-ranges':'bytes'};
 if(range&&/^bytes=\d+-\d*$/.test(range)){const [a,b]=range.slice(6).split('-'),start=+a,end=b?Math.min(+b,size-1):size-1;if(start>=size){res.writeHead(416);return res.end()}res.writeHead(206,{...headers,'content-range':`bytes ${start}-${end}/${size}`,'content-length':end-start+1});return fs.createReadStream(p,{start,end}).pipe(res)}
 res.writeHead(200,{...headers,'content-length':size});fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,args:['--mute-audio','--no-sandbox','--disable-dev-shm-usage']});
 try {
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}});
  const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  for(const lang of ['en','es','he','ar']){
   await p.goto(base+'/'+lang+'.html',{waitUntil:'domcontentloaded'});
   const press=p.locator('a[href="press/'+lang+'.html"]');assert.equal(await press.count(),1);
   assert.equal(await p.locator('#press-kit a[download]').getAttribute('href'),'press/manna-press-'+lang+'.zip');
   assert.ok(await p.locator('#press-kit').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.trailer'))&Node.DOCUMENT_POSITION_FOLLOWING)));
   assert.ok(await p.locator('a[href="#press-kit"]').evaluate(el=>el.classList.contains('secondary')));
   assert.ok(fs.existsSync(path.join(root,'press/manna-press-'+lang+'.zip')));
   for(const width of [320,390,1440]){
    await p.setViewportSize({width,height:850});
    await p.locator('a[href="#press-kit"]').click();
    assert.ok(await p.locator('#press-kit').isVisible());
    assert.ok(await p.locator('#press-kit').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&[...e.querySelectorAll('a')].every(a=>a.getBoundingClientRect().height>=44&&a.scrollWidth<=a.clientWidth+1)}),lang+' press section '+width);
   }

   const meta=await p.locator('video').evaluate(async v=>{v.preload='metadata';v.load();await Promise.race([new Promise((r,j)=>{v.addEventListener('loadedmetadata',r,{once:true});v.addEventListener('error',()=>j(new Error('media error')),{once:true})}),new Promise((_,j)=>setTimeout(()=>j(new Error('metadata timeout')),8000))]);return [v.duration,v.videoWidth,v.videoHeight]});
   assert.ok(Math.abs(meta[0]-30)<.05&&meta[1]===1280&&meta[2]===720);
   const portrait=await p.locator('a[href$="-portrait.mp4"]').first().getAttribute('href');assert.ok(portrait);
   await press.click();assert.ok(p.url().endsWith('/press/'+lang+'.html'));
   assert.equal(await p.locator('html').getAttribute('dir'),['he','ar'].includes(lang)?'rtl':'ltr');
   for(const width of [1440,390,320]){
    await p.setViewportSize({width,height:850});await p.locator('.hero').waitFor();
    const r=await p.evaluate(async()=>{await document.fonts.ready;return {overflow:document.documentElement.scrollWidth>innerWidth+1,images:await Promise.all([...document.images].map(async i=>{i.loading='eager';try{await i.decode();return i.naturalWidth>0}catch{return false}}))}});
    assert.ok(!r.overflow&&r.images.every(Boolean),lang+' '+width);
   }
   const download=p.locator('a[download][href="manna-press-'+lang+'.zip"]').first();assert.ok(await download.count());const zip=await context.request.head(base+'/press/manna-press-'+lang+'.zip');assert.ok(zip.ok()&&Number(zip.headers()['content-length'])>10_000_000);
   assert.equal(await p.locator('a[download][href$=".mp4"]').count(),2);
   console.log(lang,'press/landing, landscape metadata, 3 layouts, two video downloads');
  }
  await p.goto(base+'/index.html',{waitUntil:'domcontentloaded'});assert.equal(await p.locator('a[href="press/en.html"]').count(),1);
  assert.deepEqual(errors,[]);
  // Actual media decode and progression for the 11 local gameplay tracks.
  // The temporary page is isolated from the user's save, and uses native Audio.
  await p.goto(base+'/en.html',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{document.body.insertAdjacentHTML('beforeend','<button id="music-test-gesture" style="position:fixed;z-index:99999;top:0;left:0">Test music</button>');window.testResults=[];const files=['manna-theme','dawn-journey','desert-day','desert-night','camp-rest','sacred-moment','danger-raid','judgement','victory','defeat','journey-complete'];document.querySelector('#music-test-gesture').onclick=async()=>{for(const name of files){const a=new Audio('assets/audio/music/'+name+'.mp3');a.volume=0;try{await a.play();await new Promise(r=>setTimeout(r,250));window.testResults.push({name,seconds:a.duration,time:a.currentTime});a.pause()}catch(e){window.testResults.push({name,error:String(e)})}}}});
  await p.locator('#music-test-gesture').click();
  await p.waitForFunction(()=>window.testResults.length===11,{},{timeout:30000});
  const tracks=await p.evaluate(()=>window.testResults);assert.ok(tracks.every(t=>t.seconds>4&&t.time>0&&!t.error),JSON.stringify(tracks));
  console.log('Actual HTMLAudioElement playback advances for all 11 individual files');
  const originals=await p.evaluate(async()=>{
    const base='assets/audio/sfx/original/',m=await (await fetch(base+'manifest.json')).json();
    const ac=new AudioContext();try {
      return await Promise.all(m.files.map(async x=>{
        const a=await ac.decodeAudioData(await (await fetch(base+x.file)).arrayBuffer());
        return {name:x.file,duration:a.duration,channels:a.numberOfChannels,expected:x.durationSeconds};
      }));
    } finally {await ac.close();}
  });
  assert.equal(originals.length,11);assert.ok(originals.every(x=>x.channels===1&&Math.abs(x.duration-x.expected)<.005));
  console.log('All eleven original effects decode with correct durations');

  const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),cache=JSON.parse(sw.match(/const PRECACHE = (\[[^\n]*\]);/)[1]);assert.ok(!cache.some(x=>x.includes('/press/')||x.endsWith('.mp4')));assert.ok(tracks.every(t=>cache.includes('./assets/audio/music/'+t.name+'.mp3')));assert.ok(originals.every(x=>cache.includes('./assets/audio/sfx/original/'+x.name)));assert.ok(!cache.some(x=>/assets\/audio\/(?:sfx\/[^/]+\.(?:wav|mp3)|music\/(?:menu|desert)\.mp3)$/.test(x)));
  console.log('Offline cache includes all 11 tracks; excludes media/press downloads; no page errors.');
  // Game-shell integration: actual native audio, with rendering/animation
  // suppressed for a short deterministic isolated browser exercise.
  const game=await context.newPage();const gameErrors=[];game.on('pageerror',e=>gameErrors.push(String(e)));
  await game.addInitScript(()=>{const Native=window.Audio;window.__mannaMedia=[];window.Audio=function(src){const a=new Native(src);window.__mannaMedia.push(a);return a;};window.Audio.prototype=Native.prototype;window.requestAnimationFrame=()=>1;});
  await game.route('**/plugins/three.min.js*',async route=>{const response=await route.fetch();const body=await response.text();return route.fulfill({response,body:body+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};'});});
  await game.goto(base+'/game.html?lang=en',{waitUntil:'domcontentloaded',timeout:60000});
  await game.waitForFunction(()=>!!window.MannaAudio,{},{timeout:90000,polling:100});
  await game.mouse.click(5,5);
  await game.evaluate(()=>MannaAudio.step(1,true));
  console.log("Game audio after gesture",await game.evaluate(()=>({unlocked:MannaAudio.unlocked(),mode:state.mode,music:state.musicOn,media:window.__mannaMedia.map(a=>[a.src,a.paused,a.currentTime])})));
  await game.waitForFunction(()=>window.__mannaMedia.some(a=>a.src.endsWith('manna-theme.mp3')&&a.currentTime>0),{},{timeout:12000,polling:100});
  for(const [mode,hour,name] of [['playing',6,'dawn-journey'],['playing',13,'desert-day'],['playing',21,'desert-night'],['camp',13,'camp-rest'],['event',13,'sacred-moment'],['battle',13,'danger-raid']]){
   await game.evaluate(([m,h])=>{state.started=true;state.mode=m;state.hour=h;state.raidAlarm=null;MannaAudio.step(1,true)},[mode,hour]);
   await game.waitForFunction(n=>window.__mannaMedia.some(a=>a.src.endsWith(n+'.mp3')&&!a.paused&&a.currentTime>0),name,{timeout:12000,polling:100});
  }
  await game.evaluate(()=>{state.mode='playing';MannaAudio.cue('victory');MannaAudio.step(0,true)});
  await game.waitForFunction(()=>window.__mannaMedia.some(a=>a.src.endsWith('victory.mp3')&&!a.paused&&a.currentTime>0),{},{timeout:12000,polling:100});
  await game.evaluate(()=>{state.muted=true;MannaAudio.step(0,true)});
  assert.ok(await game.evaluate(()=>window.__mannaMedia.every(a=>a.paused)));
  assert.deepEqual(gameErrors,[]);console.log('Actual game-shell mixer selected seven loop files and victory one-shot; master mute paused all. Rendering suppressed; no campaign/physical-device claim.');

 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
