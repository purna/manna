/* Unified map: geographic regional shortcuts, local terrain level, and tactical map controls. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[],requests=[];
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
  let checks=0;

  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.started=true;state.mode='playing';state.day=3;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,3);openMap('attack');},lang);
    for(const [width,height] of [[1440,900],[390,844],[320,568]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));$('mapLegendDisclosure').open=true;drawMap()},scale);
      const info=await page.evaluate(()=>({keys:[...$('mapLegendMarkers').querySelectorAll('li [data-i18n]')].map(e=>e.dataset.i18n),visible:[$('mapLegendMarkers'),$('mapLegendDisclosure')].every(e=>!e.hidden),terrain:!!$('mapTerrainLegend'),scaleInside:$('mapLegend').contains($('mapScaleInfo')),scaleText:$('mapScaleInfo').textContent,fit:$('mapLegend').scrollWidth<=$('mapLegend').clientWidth+3}));
      assert.deepEqual(info.keys,['Foe camp','Foe city','Passage']);assert.ok(info.visible&&!info.terrain&&!info.scaleInside&&info.fit&&info.scaleText.length>10,JSON.stringify({lang,width,height,scale,info}));checks++;
    }
    await page.evaluate(()=>{closeMap();openMap('journey')});assert.ok(await page.locator('#mapLegendDisclosure').isVisible());assert.equal(await page.locator('#mapRouteLegend li').count(),5);
    await page.locator('#mapRegions button[data-region="wilderness"]').click();assert.equal(await page.locator('#mapLegendDisclosure').isVisible(),false);
    await page.evaluate(()=>closeMap());
  }
  assert.deepEqual(errors,[]);console.log('PASS:',checks,'localized compact legend views; route legend and accessible scale retained.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
