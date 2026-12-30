/* Isolated subdirectory + sandboxed iframe smoke test of the actual upload. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const repo=path.resolve(__dirname,'../..'),version=require('../../package.json').version;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'manna-itch-test-')),prefix='/html/123456/';
const zip=path.join(repo,'manna (itch.io)','MANNA-'+version+'-itch-html5.zip');
execFileSync('unzip',['-q',zip,'-d',dir]);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.ttf':'font/ttf','.mp3':'audio/mpeg','.wav':'audio/wav','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end('<style>body{margin:0}iframe{width:100vw;height:100vh;border:0}</style><iframe src="'+prefix+'index.html" sandbox="allow-scripts allow-same-origin allow-popups allow-downloads" allow="autoplay;fullscreen"></iframe>');}
 if(!url.pathname.startsWith(prefix)){res.writeHead(404);return res.end();}
 const file=path.resolve(dir,decodeURIComponent(url.pathname.slice(prefix.length)));
 if(!file.startsWith(dir+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--mute-audio','--no-sandbox','--disable-dev-shm-usage']});
  const ctx=await browser.newContext({viewport:{width:1280,height:720}}),page=await ctx.newPage(),errors=[],bad=[];
  // Stop the animation loop to isolate iframe navigation; use real WebGL initialization.
  await ctx.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)bad.push(r.status()+' '+r.url())});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.frameLocator('iframe').locator('.language-grid').waitFor({state:'visible',timeout:90000});
  const frame=page.frames().find(f=>f.url().includes(prefix));assert.ok(frame);
  for(const [width,height] of [[1280,720],[390,844],[320,568],[568,320]]){
   await page.setViewportSize({width,height});
   await page.waitForTimeout(250);
   const layout=await frame.evaluate(()=>{const links=[...document.querySelectorAll('.language-grid a')];return {count:links.length,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,targets:links.map(a=>{const r=a.getBoundingClientRect();return [r.width,r.height]})}});
   assert.equal(layout.count,4);assert.ok(layout.overflow<=2&&layout.targets.every(([w,h])=>w>=44&&h>=44),JSON.stringify({width,height,layout}));
   if(width===1280||width===390)await page.screenshot({path:'/tmp/manna-itch-language-'+width+'.png'});
  }
  for(const lang of ['es','he','ar','en']){
   await page.setViewportSize(lang==='ar'||lang==='he'?{width:390,height:844}:{width:1280,height:720});
   await frame.locator('.language-grid a[hreflang="'+lang+'"]').click();
   await frame.waitForFunction(l=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9&&typeof state!=='undefined'&&state.mode==='menu'&&I18N.locale===l&&document.documentElement.lang===l,lang,{timeout:90000,polling:100});
   assert.equal(new URL(frame.url()).pathname,prefix+'game.html');
   assert.equal(new URL(frame.url()).searchParams.get('lang'),lang);
   assert.equal(await frame.locator('html').getAttribute('dir'),['he','ar'].includes(lang)?'rtl':'ltr');
   assert.ok(await frame.locator('#menuBegin').isVisible());
   if(lang!=='en'){await frame.goto(base+prefix+'index.html',{waitUntil:'domcontentloaded'});await frame.locator('.language-grid').waitFor({state:'visible'});}
  }
  await frame.evaluate(()=>document.querySelector('#menuSettings').click());
  await frame.locator('#setLang').waitFor();
  for(const lang of ['es','he','ar','en']){
   await frame.locator('#setLang').selectOption(lang);
   await frame.waitForFunction(l=>I18N.locale===l&&document.documentElement.lang===l,lang,{polling:100,timeout:30000});
   assert.equal(await frame.locator('html').getAttribute('dir'),['he','ar'].includes(lang)?'rtl':'ltr');
   assert.equal(new URL(frame.url()).searchParams.get('lang'),lang);
  }
  await frame.evaluate(()=>document.querySelector('[data-settings-tab="credits"]').click());assert.equal(await frame.locator('[data-press-kit-link],.settings-press-kit').count(),0);
  await frame.evaluate(()=>document.querySelector('#settingsClose').click());
  assert.ok(await frame.locator('#menuBegin').isVisible());
  assert.equal(await frame.locator('link[rel="manifest"]').count(),0);
  assert.equal(await frame.evaluate(async()=>navigator.serviceWorker?(await navigator.serviceWorker.getRegistrations()).length:0),0);
  assert.equal(await frame.locator('[data-manna-install]:visible').count(),0);
  await page.setViewportSize({width:390,height:844});
  assert.ok(await frame.locator('#menuBegin').isVisible());
  await frame.evaluate(()=>document.querySelector('#menuBegin').click());
  await frame.waitForFunction(()=>state.mode!=='menu',{},{timeout:20000,polling:100});
  assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
  console.log('PASS: itch ZIP UI booted in sandboxed iframe (WebGL initialized, animation loop held) at nested path; four launcher sizes, direct launches in all four languages, Credits, mobile menu and journey start; no missing local resources or JS errors.');
 }finally{await browser?.close();server.close();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
