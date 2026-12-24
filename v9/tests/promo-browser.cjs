const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const assert=require('assert/strict'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../dist');
(async()=>{const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),f=path.join(root,u.pathname==='/'?'index.html':u.pathname);
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 const st=fs.statSync(f),ext=path.extname(f),type={'.mp4':'video/mp4','.jpg':'image/jpeg','.html':'text/html','.css':'text/css','.js':'application/javascript','.ttf':'font/ttf','.woff':'font/woff','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}[ext]||'application/octet-stream';
 if(req.headers.range&&ext==='.mp4'){const m=req.headers.range.match(/bytes=(\d+)-(\d*)/),start=Number(m[1]),end=m[2]?Math.min(Number(m[2]),st.size-1):st.size-1;res.writeHead(206,{'Content-Type':type,'Content-Range':`bytes ${start}-${end}/${st.size}`,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});return fs.createReadStream(f,{start,end}).pipe(res);}
 res.writeHead(200,{'Content-Type':type,'Content-Length':st.size,'Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(res);
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-gpu','--mute-audio']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 for(const route of ['/landing.html','/en.html','/es.html','/he.html','/ar.html']){
  await page.goto('http://127.0.0.1:'+server.address().port+route);
  assert.equal(await page.locator('.trailer-transcript li').count(),8);assert.equal(await page.locator('.gallery-slide a[tabindex="0"]').count(),1);assert.equal(await page.locator('.skip-link').count(),1);
  const video=page.locator('video');await video.scrollIntoViewIfNeeded();
  await video.evaluate(async e=>{e.muted=true;await e.play();});
  await page.waitForFunction(()=>document.querySelector('video').readyState>=2);
  const result=await video.evaluate(e=>({duration:e.duration,width:e.videoWidth,height:e.videoHeight,src:e.currentSrc,paused:e.paused}));
  const lang=route==='/landing.html'?'en':route.slice(1,3),suffix=lang==='en'?'':'-'+lang;assert.ok(result.src.endsWith('manna-promo'+suffix+'.mp4'),result.src);assert.ok((await video.getAttribute('poster')).endsWith('manna-promo'+suffix+'-poster.jpg'));assert.equal(result.duration,28);assert.equal(result.width,1280);assert.equal(result.height,720);assert.equal(result.paused,false);
  await video.evaluate(e=>{e.currentTime=26;e.pause()});
  await page.waitForFunction(()=>!document.querySelector('video').seeking&&document.querySelector('video').currentTime===26);
  await video.screenshot({path:'/tmp/manna-v9-promo-browser-'+(route==='/landing.html'?'home':lang)+'.png'});await page.locator('.gallery-viewport').scrollIntoViewIfNeeded();assert.ok((await page.locator('.gallery-slide img').first().getAttribute('src')).includes('/'+lang+'-wilderness.jpg'));assert.ok(await page.locator('.gallery-slide img').first().evaluate(e=>e.complete&&e.naturalWidth>0));console.log('PASS',route,result);
 }assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1})
