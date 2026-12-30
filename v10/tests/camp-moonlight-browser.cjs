/* Real wilderness renderer: compare the new night palette and original moonlight; day remains unchanged. */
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
    
    const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
    return route.fulfill({status:200,body,contentType:mime});
  });
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=2;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,2);state.roleDay=2;updateHud(true);});


  await page.setViewportSize({width:1100,height:760});
  await page.evaluate(()=>{state.mode='playing';state.trial=null;state.hour=22;placePlayerAtCamp();for(let i=0;i<8;i++)draw(.05);});
  const capture=async(hour,legacy,filename)=>{const r=await page.evaluate(({hour,legacy})=>{
    state.hour=hour;moonL.color.set(0xadc6ff);draw(.02);
    if(legacy){hemi.color.set(0x3a4a7a);hemi.groundColor.set(0x1a1a2a);hemi.intensity=.3;moonL.color.set(0x8fa8ff);moonL.intensity=.34;moonFill.intensity=0;}
    R3.render(S3,CAM);
    const gl=R3.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    // Sample non-central field regions, outside the bright pillar itself.
    let luma=0,n=0;for(let y=Math.floor(h*.2);y<h*.8;y+=4)for(let x=Math.floor(w*.12);x<w*.88;x+=4){if(x>w*.4&&x<w*.6)continue;const i=(y*w+x)*4;luma+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];n++}
    return {moon:moonL.intensity,fill:moonFill.intensity,hemi:hemi.intensity,sun:sunL.intensity,luma:luma/n,gl:gl.getError(),image:R3.domElement.toDataURL(),tents:campTents.length};
  },{hour,legacy});fs.writeFileSync(filename,Buffer.from(r.image.split(',')[1],'base64'));delete r.image;return r;};
  const day=await capture(12.5,false,'/tmp/manna-camp-day.png');
  const old=await capture(22,true,'/tmp/manna-camp-night-old.png');
  const night=await capture(22,false,'/tmp/manna-camp-night-new.png');
  const midnight=await capture(0,false,'/tmp/manna-camp-midnight-new.png');
  const dusk=await capture(20,false,'/tmp/manna-camp-dusk-new.png');
  console.log({day,old,night,midnight,dusk});
  assert.ok(day.moon===0&&day.fill===0&&day.sun>0&&day.hemi===.55);
  assert.ok(night.moon>old.moon&&night.fill>0&&night.luma>old.luma*1.2&&night.luma<day.luma);
  assert.ok(midnight.moon===night.moon&&midnight.sun===0&&dusk.moon>0);
  assert.ok([day,old,night,midnight,dusk].every(r=>r.gl===0&&r.tents>0));
  assert.deepEqual(errors,[]);
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{state.hour=22;draw(.05)});await page.screenshot({path:'/tmp/manna-camp-night-mobile.png'});
  console.log('PASS: real camp rendering, increased night visibility, distinct daytime color and mobile capture, no WebGL errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
