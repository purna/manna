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
    await page.evaluate(async l=>{
      await I18N.setLocale(l);
      document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
      state.started=true;state.mode='playing';state.day=3;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,3);
      state.visited=new Set(STATIONS.map((st,i)=>st.prologue?i:null).filter(i=>i!==null));
      state.stationVisits={};state.campSites=[];state.watchDuty={Judah:2};
      openMap('journey');
    },lang);
    for(const [width,height] of [[390,844],[1440,900],[320,568]]){
      await page.setViewportSize({width,height});
      for(const region of ['route','overview','egypt','crossing','wilderness']){
        await page.locator('#mapRegions button[data-region="'+region+'"]').click();
        await page.evaluate(()=>drawMap());
        const before=await page.evaluate(()=>({region:mapRegion,zoom:mapRegion==='wilderness'?localMapView.zoom:journeyAtlasView.zoom,pins:mapHotspots.map(p=>({kind:p.kind,i:p.i,x:p.x,y:p.y})),limit:journeyAtlasLimit()}));
        assert.equal(before.region,region);
        assert.equal(await page.locator('#mapLegendDisclosure').isVisible(),region!=='wilderness');
        if(region==='wilderness'){
          assert.equal(await page.locator('#mapCanvas').getAttribute('aria-describedby'),'mapScaleInfo');
          assert.ok((await page.locator('#mapScaleInfo').textContent()).length>10);
          await page.evaluate(()=>{mapLoreOpen='halts';renderMapInfo()});
          assert.ok(await page.locator('#mapInfo [data-scripture="Numbers 33:1-49"]').isVisible());
          assert.equal(await page.locator('#mapInfo .lore-article > p').count(),1);
          await page.evaluate(()=>{mapLoreOpen=null;renderMapInfo()});
        }
        assert.ok(before.pins.every(p=>region==='wilderness'?p.kind!=='atlas':p.kind==='atlas'&&p.i<before.limit),JSON.stringify({lang,width,region,before}));
        assert.ok(await page.locator('#mapZoomTools').isVisible());
        assert.ok(await page.locator('#mapZoomIn').isEnabled());
        await page.locator('#mapZoomIn').click();
        const after=await page.evaluate(()=>({region:mapRegion,zoom:mapRegion==='wilderness'?localMapView.zoom:journeyAtlasView.zoom}));
        assert.ok(after.zoom>before.zoom||after.region!==before.region,JSON.stringify({lang,width,region,before,after}));
        assert.ok(await page.locator('#mapZoomOut').isEnabled());
        await page.locator('#mapZoomOut').click();
        // Zoom controls always fit the same canvas, regardless of region.
        const r=await page.evaluate(()=>{
          const c=$('mapCanvas').getBoundingClientRect(),z=$('mapZoomTools').getBoundingClientRect(),b=$('mapOverlay').querySelector('.map-body');
          return {ok:z.left>=c.left&&z.right<=c.right&&z.top>=c.top&&z.bottom<=c.bottom,overflow:b.scrollWidth-b.clientWidth,
           targets:[...$('mapZoomTools').querySelectorAll('button')].every(e=>e.getBoundingClientRect().height>=43)};
        });
        assert.ok(r.ok&&r.overflow<=3&&r.targets,JSON.stringify({lang,width,region,r}));checks++;
        if(lang==='en'&&width===1440&&(region==='egypt'||region==='crossing'||region==='wilderness'))await page.screenshot({path:'/tmp/manna-unified-'+region+'.png'});
      }
      // Local map zoom-out returns to the same geographic atlas near the live camp.
      assert.ok(await page.locator('#mapZoomOut').isEnabled());
      await page.locator('#mapZoomOut').click();
      assert.equal(await page.evaluate(()=>mapRegion),'route');
      assert.equal(await page.evaluate(()=>journeyAtlasView.zoom),await page.evaluate(()=>JOURNEY_ATLAS_MAX_ZOOM));
      assert.ok(await page.locator('#mapZoomIn').isEnabled());
      await page.locator('#mapZoomIn').click();assert.equal(await page.evaluate(()=>mapRegion),'wilderness');
      await page.locator('#mapZoomReset').click();assert.equal(await page.evaluate(()=>mapRegion),'route');assert.equal(await page.evaluate(()=>journeyAtlasView.zoom),1);
      assert.equal(await page.locator('#mapRouteOptions,#mapRouteChoice').count(),0);
      // Actual pointer drags and clicked atlas pins continue to use the same
      // coordinate space after zooming. Use the larger viewport for panning.
      if(width===1440){
        await page.locator('#mapRegions button[data-region="egypt"]').click();
        await page.locator('#mapZoomIn').click();
        const pin=await page.evaluate(()=>{const p=mapHotspots.find(p=>p.labelBounds)||mapHotspots[0];const c=$('mapCanvas').getBoundingClientRect();return {i:p.i,x:c.left+p.x/mapDrawWidth*c.width,y:c.top+p.y/mapDrawHeight*c.height}});
        await page.mouse.click(pin.x,pin.y);assert.equal(await page.evaluate(()=>mapSelection?.i),pin.i);
        const old=await page.evaluate(()=>({...journeyAtlasView})),rect=await page.locator('#mapCanvas').boundingBox();
        await page.mouse.move(rect.x+rect.width*.68,rect.y+rect.height*.7);await page.mouse.down();await page.mouse.move(rect.x+rect.width*.45,rect.y+rect.height*.45,{steps:8});await page.mouse.up();
        assert.notDeepEqual(await page.evaluate(()=>({...journeyAtlasView})),old);
        await page.locator('#mapRegions button[data-region="wilderness"]').click();await page.locator('#mapZoomIn').click();
        const prior=await page.evaluate(()=>({x:lastLocalViewport.x0,y:lastLocalViewport.y0})),area=await page.locator('#mapCanvas').boundingBox();
        await page.mouse.move(area.x+area.width*.7,area.y+area.height*.7);await page.mouse.down();await page.mouse.move(area.x+area.width*.46,area.y+area.height*.45,{steps:8});await page.mouse.up();
        assert.notDeepEqual(await page.evaluate(()=>({x:lastLocalViewport.x0,y:lastLocalViewport.y0})),prior);
        await page.locator('#mapZoomReset').click();
      }
    }
    // The War Council has local zoom and pan without switching to a journey
    // tab or exposing unreached enemy camps.
    await page.evaluate(()=>{closeMap();openMap('attack')});
    assert.ok(await page.locator('#mapZoomTools').isVisible());
    await page.locator('#mapZoomIn').click();
    const local=await page.evaluate(()=>({z:localMapView.zoom,purpose:mapPurpose,region:mapRegion,scale:lastLocalViewport.A}));
    assert.ok(await page.locator('#mapLegendDisclosure').isVisible());
    for(const [width,height] of [[1440,900],[390,844],[320,568]]){
      await page.setViewportSize({width,height});await page.evaluate(()=>{$('mapLegendDisclosure').open=true;drawMap()});
      const legend=await page.evaluate(()=>({keys:[...$('mapLegend').querySelectorAll('li:not([hidden]) [data-i18n]')].filter(e=>e.getBoundingClientRect().height>0).map(e=>e.dataset.i18n),terrain:!!$('mapTerrainLegend'),scaleInside:$('mapLegend').contains($('mapScaleInfo')),fit:$('mapLegend').scrollWidth<=$('mapLegend').clientWidth+3}));
      assert.deepEqual(legend.keys,['Foe camp','Foe city','Passage']);
      assert.ok(!legend.terrain&&!legend.scaleInside&&legend.fit,JSON.stringify({lang,width,height,legend}));
      if(lang==='en'&&width===1440){await page.locator('#mapLegend').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-war-council-legend.png'});}
    }
    assert.equal(local.purpose,'attack');assert.equal(local.region,'wilderness');assert.ok(local.z>1&&local.scale>0);
    await page.locator('#mapZoomReset').click();assert.equal(await page.evaluate(()=>localMapView.zoom),1);assert.equal(await page.evaluate(()=>mapPurpose),'attack');
    assert.ok(await page.locator('#mapZoomOut').isDisabled());
    await page.evaluate(()=>closeMap());
  }
  assert.deepEqual(errors,[]);console.log('PASS:',checks,'regional shortcut and zoom layouts with six-level local zoom, linked whole atlas reset and War Council zoom.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
