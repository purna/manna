import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const hud=fs.readFileSync(new URL('../js/game/15-hud.js',import.meta.url),'utf8');
const survival=fs.readFileSync(new URL('../js/game/11-survival.js',import.meta.url),'utf8');
const story=vm.runInNewContext(['00-story-data.js','00-story-core.js'].map(f=>fs.readFileSync(new URL('../js/game/'+f,import.meta.url),'utf8')).join('\n')+'\nMannaStory');
const geography=fs.readFileSync(new URL('../js/journey-geography.js',import.meta.url),'utf8');
function part(src,a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert.ok(i>=0&&j>i,a);
  return src.slice(i,j);
}
function fixture(){
  const labels=[],arcs=[],rects=[],images=[];
  const gradient={addColorStop(){}};
  const g=new Proxy({
    fillText(text){labels.push(text)},strokeText(text){labels.push(text)},measureText(text){return {width:String(text).length*5}},
    drawImage(...args){images.push(args)},fillRect(x,y,w,h){rects.push({x,y,w,h,fill:this.fillStyle})},arc(x,y,r){arcs.push({x,y,r})},createLinearGradient(){return gradient},createRadialGradient(){return gradient}
  },{get:(o,k)=>k in o?o[k]:()=>{}});
  const c={id:'mapCanvas',width:720,height:520,getContext:()=>g,getBoundingClientRect:()=>({left:10,top:20,width:600,height:480})};
  const stations=[{id:'first',name:'KNOWN-FIRST',ax:20,ay:20},{id:'later',name:'HIDDEN-LATER',ax:45,ay:55},{id:'third',name:'KNOWN-THIRD',ax:60,ay:60},{id:'next',name:'SECRET-NEXT',ax:80,ay:80}];
  const halts=[{order:1,station:'first',ax:20,ay:20,name:'HALT-FIRST'},{order:2,ax:30,ay:30,name:'CAMP-NEAREST'},{order:3,ax:31,ay:32,name:'DO-NOT-INFER'},{order:4,station:'later',ax:45,ay:55,name:'HIDDEN-HALT'},{order:5,station:'third',ax:60,ay:60,name:'HALT-THIRD'}];
  const state={visited:new Set([0]),stationVisits:{third:{d:11}},campSites:[{x:30,y:30,d:5}],routeLog:['first','third'],stationIndex:3,day:15,player:{x:59,y:67}};
  const ctx=vm.createContext({
    MannaStory:story,window:{devicePixelRatio:2,MANNA_ROUTE:{halts},matchMedia:()=>({matches:false})},state,STATIONS:stations,CAMP:{x:57,y:65},windowGX:0,windowGZ:0,GSIZE:200,
    GEO_GRID:Array.from({length:12},()=>Array(12).fill('D')),GEO_CELLS:12,GEO_CELL:10,GEO:{legend:{D:{color:'#ddd'}}},
    ISO_ELEV:{D:2.6},CARTO_WASH:{D:'#e6d3af'},FOES:{foe:{id:'foe'}},foeCamps:[{id:'foe',x:70,y:40}],FOE_CITY_NAME:{},
    haltChronologyAllows:()=>true,MAP_PASSAGES:[],mapPassagePoint:()=>null,namedFoeAvailable:()=>true,foeTargetName:()=> 'VISIBLE-ENCOUNTER',
    fmtDist:x=>x+'km',t:(s,v)=>v?Object.keys(v).reduce((r,k)=>r.replace('{'+k+'}',v[k]),s):s,
    $:id=>id==='mapZoomTools'?{getBoundingClientRect:()=>({width:0,height:0})}:c,buildMapLegend(){},updateMapZoomTools(){},localMapView:{zoom:1,x:null,y:null},lastLocalViewport:null,N:100,gtype:[],ter:[],mapRegion:'wilderness',mapPurpose:'journey',mapHotspots:[],mapSelection:null,mapHotStop:null,
    MAP_REGIONS:{egypt:{name:'Egypt'},crossing:{name:'Red Sea Crossing'},wilderness:{name:'Wilderness'}},mapRouteMode:'midian'
  });
  vm.runInContext(geography,ctx);
  vm.runInContext(part(fs.readFileSync(new URL('../js/game/04-state.js',import.meta.url),'utf8'),'const JOURNEY_STATION_EVENTS =','function journeyEventReady('),ctx);
  vm.runInContext(part(hud,'function isoHash(a,b){','function isoVisitText(d){')+
    part(hud,'function isoLabelPlacer(mg,bounds=null){','/* A site is known only')+
    part(hud,'function mapStationReached(i){','/* Tap a pin:')+
    part(hud,'const MAP_ART_FILES=','\nfunction renderMapNavigation')+
    part(survival,'function journeyAtlasLimit(','\nfunction closeAbout()'),ctx);
  return {ctx,state,halts,labels,arcs,rects,images,c,run:s=>vm.runInContext(s,ctx)};
}
test('regional tabs use exactly the same atlas projection and geographic route',()=>{
  const f=fixture();
  f.run("mapRegion='route';drawMap()");
  assert.equal(f.c.width,1200);assert.equal(f.c.height,960);
  const midian=JSON.parse(JSON.stringify(f.ctx.mapHotspots));
  assert.ok(midian.length>0&&midian.every(p=>p.kind==='atlas'));
  for(const region of ['overview','egypt','crossing']){
    f.run("mapRegion='"+region+"';drawMap()");
    assert.deepEqual(JSON.parse(JSON.stringify(f.ctx.mapHotspots)),midian,region);
  }
  const target=midian[3];
  const point=f.run(`mapCanvasPoint({clientX:10+${target.x/2},clientY:20+${target.y/2}})`);
  assert.ok(Math.abs(point.x-target.x)<.01);assert.ok(Math.abs(point.y-target.y)<.01);
  f.run("mapRouteMode='traditional';drawMap()");
  assert.notEqual(f.ctx.mapHotspots[3].row.lon,target.row.lon);
  f.run("const targetRow=journeyAtlasRows()[3];journeyAtlasView=journeyCameraAt(targetRow.lat,targetRow.lon,4,1200,960);drawMap()");
  const zoomed=f.ctx.mapHotspots.find(p=>p.i===3);
  assert.ok(zoomed&&Math.abs(zoomed.origin.x-600)<10&&Math.abs(zoomed.origin.y-480)<10);
  assert.ok(f.labels.includes(target.row.name));
});
test('wilderness map ignores inferred progress, future destinations and undiscovered battle targets',()=>{
  const f=fixture();
  f.run('drawMap()');
  const pins=f.ctx.mapHotspots;
  assert.deepEqual(Array.from(pins.filter(p=>p.kind==='station'),p=>p.i),[0,2]);
  assert.deepEqual(Array.from(pins.filter(p=>p.kind==='halt'),p=>p.i),[1]);
  assert.equal(pins.filter(p=>p.kind==='camp').length,2);
  assert.equal(pins.filter(p=>p.kind==='foe').length,0);
  assert.ok(!f.labels.some(label=>['HIDDEN-LATER','SECRET-NEXT','HIDDEN-HALT','DO-NOT-INFER'].includes(label)));
  f.run("mapPurpose='attack';drawMap()");
  assert.equal(f.ctx.mapHotspots.filter(p=>p.kind==='foe').length,1);
});
test('geographic route reveals only the current story timeline without falsely crediting a visit',()=>{
  const f=fixture();
  f.ctx.STATIONS[0].id='shore';f.ctx.STATIONS[2].id='sinai';f.ctx.STATIONS[2].canonicalOrder=12;
  f.state.stationVisits={sinai:{d:11}};
  const pins=f.run('renderJourneyMap()');
  assert.equal(pins.length,12);
  assert.deepEqual(Array.from(pins.filter(p=>p.row.reached),p=>p.i),[11]);
  assert.ok(pins.every(p=>p.kind==='atlas'&&p.x>=0&&p.x<=f.c.width&&p.y>=0&&p.y<=f.c.height));
  assert.equal(new Set(pins.map(p=>p.x+','+p.y)).size,12);
  assert.ok(pins.every((p,i)=>pins.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>p.r+q.r-2)));
  const box={innerHTML:''};f.ctx.box=box;f.run('renderJourneyStations(box,true)');
  assert.equal((box.innerHTML.match(/data-route-station=/g)||[]).length,12);
  assert.match(box.innerHTML,/Rameses/);assert.equal((box.innerHTML.match(/class="jm-historical-check"/g)||[]).length,0);assert.doesNotMatch(box.innerHTML,/Before the game/);assert.ok(pins.slice(0,4).every(p=>p.row.historical&&!p.row.reached&&!p.row.next));assert.doesNotMatch(box.innerHTML,/Plains of Moab/);
  assert.equal((box.innerHTML.match(/is-visited/g)||[]).length,1);
  f.run("mapRouteMode='traditional'");
  const alt=f.run('renderJourneyMap()');
  assert.notEqual(alt[3].row.lon,pins[3].row.lon);
  assert.equal(alt.length,12);
  assert.equal(f.state.visited.size,1);
  for(const [day,expected] of [[1,4],[2,4],[4,6],[8,8],[11,11],[14,11],[15,12],[112,14],[113,15],[3276,32],[3277,33],[3360,42]]){
    f.state.day=day;
    assert.equal(f.run('journeyAtlasRows().length'),expected,'day '+day);
    assert.equal(f.run('renderJourneyMap().length'),expected,'pins day '+day);
  }
});

test('full canvas geography covers all corners at overview and focused camp/foe zooms',()=>{
 const f=fixture();
 function corners(inner,w,h){
  for(const [x,y] of [[1,1],[w-2,1],[1,h-2],[w-2,h-2],[w/2,2],[w/2,h-2]]){
   assert.ok(inner.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h),`Uncovered geographic pixel at ${x},${y}`);
  }
 }
 for(const mode of ["mapPurpose='journey';mapSelection=null","mapPurpose='journey';mapSelection={kind:'camp',i:-1}","mapPurpose='attack';mapSelection={kind:'foe',i:0}"]){
  f.rects.length=0;f.run(mode+';drawMap()');
  corners(f.rects.filter(r=>typeof r.fill==='string'&&r.fill.startsWith('rgb(')),600,480);
 }
 // Station route and the wide Journey/camp preview must not paint an
 // opaque legend strip over the map or leave blank top/bottom bands.
 f.rects.length=0;f.run("mapRegion='route';drawMap()");
 corners(f.rects.filter(r=>r.fill==='#e6d3af'),1200,960);
 assert.ok(!f.rects.some(r=>r.fill==='#c6a571'));
 f.rects.length=0;f.c.id='aboutMapCanvas';f.c.width=640;f.c.height=330;f.run('renderJourneyMap()');
 corners(f.rects.filter(r=>r.fill==='#e6d3af'),1280,660);
 // Actual viewport coverage remains uniform after resizing and nearby world edges.
 for(const [w,h,legend] of [[600,480,156],[430,740,0],[1200,520,312],[360,260,0]]){
  const view=f.ctx.fitMapViewport({ax0:390,ax1:435,ay0:0,ay1:30},w,h,legend,432,{ax:415,ay:12});
  assert.ok(view.x0>=0&&view.y0>=0&&view.x1<=432&&view.y1<=432);
  assert.ok(Math.abs((view.x1-view.x0)*view.A-w)<1e-7);
  assert.ok(Math.abs((view.y1-view.y0)*view.A-h)<1e-7);
  const p=view.pt(415,12);assert.ok(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h);
 }
});

test('regional artwork is retained for authoring while the current atlas and local terrain use live geography',()=>{
 const f=fixture();
 f.ctx.Image=class{constructor(){this.complete=true;this.naturalWidth=this.naturalHeight=2160;}};
 f.ctx.window.MANNA_LOCATION_MAP={grid:f.ctx.GEO_GRID.map(row=>row.slice())};
 for(const [region,file] of [['overview','journey-overview.svg'],['egypt','egypt.svg'],['crossing','red-sea-crossing.svg'],['wilderness','wilderness.svg']]){
  const asset=fs.readFileSync(new URL('../assets/maps/'+file,import.meta.url),'utf8');
  assert.match(asset,/<svg [^>]*viewBox=/);assert.match(asset,/inkscape:groupmode="layer"/);
  f.images.length=0;f.run(`mapRegion='${region}';drawMap()`);
  if(region!=='wilderness'){assert.equal(f.images.length,0);assert.ok(f.ctx.mapHotspots.every(p=>p.kind==='atlas'));}
  if(region==='wilderness'){
   assert.equal(f.images.length,1);assert.equal(f.images[0][0].src,'assets/maps/'+file);
   assert.equal(f.images[0].length,9);
   assert.equal(f.ctx.mapHotspots.filter(p=>p.kind==='camp').length,2);
   assert.equal(f.ctx.mapHotspots.filter(p=>p.kind==='station').length,2);
  }
 }
 // An imported biome edit overrides only the changed cell, rather than
 // painting over every bit of user-authored SVG artwork.
 f.ctx.GEO_GRID[4][5]='H';f.rects.length=0;f.run("mapRegion='wilderness';drawMap()");
 assert.ok(f.rects.some(r=>typeof r.fill==='string'&&r.fill.startsWith('rgb(')));
 const vite=fs.readFileSync(new URL('../vite.config.js',import.meta.url),'utf8');
 assert.match(vite,/'assets\/maps'/);assert.match(vite,/revision\.update\(file\)/);
});
