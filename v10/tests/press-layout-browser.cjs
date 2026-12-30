/* Verify the real localized, built press pages without visiting the public site. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
   const f=path.resolve(root,'.'+decodeURIComponent(u.pathname));
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.zip':'application/zip'}[path.extname(f)]||'application/octet-stream';
   return route.fulfill({status:200,body:fs.readFileSync(f),contentType:mime});
  });
  assert.ok(fs.existsSync(path.join(root,'press/hero-scene.jpg')));
  assert.ok(!fs.readFileSync(path.join(root,'sw.js'),'utf8').includes('press/hero-scene.jpg'),'press illustration must not enlarge gameplay precache');
  let cases=0;
  for(const lang of ['en','es','he','ar']){
   for(const width of [320,390,768,1440,1920]){
    await page.setViewportSize({width,height:width<768?844:1080});
    await page.goto('http://manna.test/press/'+lang+'.html',{waitUntil:'load'});
    await page.evaluate(()=>document.fonts.ready);
    const r=await page.evaluate(()=>{
      const hero=document.querySelector('.hero'),image=document.querySelector('.hero-scene'),heading=document.querySelector('h1'),content=document.querySelector('.hero-content');
      const rect=e=>e.getBoundingClientRect(),h=rect(hero),i=rect(image),t=rect(heading);
      return {overflow:document.documentElement.scrollWidth>innerWidth+1,
       image: image.complete&&image.naturalWidth===1600&&new URL(image.src).pathname.endsWith('/press/hero-scene.jpg'),
       fitted:i.left>=h.left-1&&i.right<=h.right+1&&i.top>=h.top-1,
       title:t.left>=h.left&&t.right<=h.right&&t.top>=i.bottom-1&&heading.scrollWidth<=heading.clientWidth+1,
       nav:[...document.querySelectorAll('header nav a')].every(e=>e.scrollWidth<=e.clientWidth+1&&rect(e).left>=0&&rect(e).right<=innerWidth+1),
       buttons:[...content.querySelectorAll('.button')].every(e=>rect(e).left>=h.left&&rect(e).right<=h.right&&rect(e).bottom<=h.bottom),
       firstGallery:getComputedStyle(document.querySelector('#screens .media img')).objectFit,
       gallery:document.querySelectorAll('#screens .media').length,
       direction:document.documentElement.dir};
    });
    assert.deepEqual(r,{overflow:false,image:true,fitted:true,title:true,nav:true,buttons:true,firstGallery:'contain',gallery:11,direction:['he','ar'].includes(lang)?'rtl':'ltr'},JSON.stringify({lang,width,r}));
    if(process.env.PRESS_SCREEN_DIR&&(width===390||width===1440))await page.screenshot({path:path.join(process.env.PRESS_SCREEN_DIR,'manna-press-'+lang+'-'+width+'.png')});
    cases++;
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: '+cases+' localized press layouts, intact gallery, clean hero, language links, title and action bounds, press-only asset.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
