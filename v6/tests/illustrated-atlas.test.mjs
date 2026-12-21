import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const hud=fs.readFileSync(new URL('../js/game/15-hud.js',import.meta.url),'utf8');
const survival=fs.readFileSync(new URL('../js/game/11-survival.js',import.meta.url),'utf8');
const geography=fs.readFileSync(new URL('../js/journey-geography.js',import.meta.url),'utf8');
function part(src,a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert.ok(i>=0&&j>i,a);
  return src.slice(i,j);
}
function fixture(){
  const labels=[],arcs=[];
  const gradient={addColorStop(){}};
  const g=new Proxy({
    fillText(text){labels.push(text)},strokeText(text){labels.push(text)},measureText(text){return {width:String(text).length*5}},
    arc(x,y,r){arcs.push({x,y,r})},createLinearGradient(){return gradient},createRadialGradient(){return gradient}
  },{get:(o,k)=>k in o?o[k]:()=>{}});
  const c={id:'mapCanvas',width:720,height:520,getContext:()=>g,getBoundingClientRect:()=>({left:10,top:20,width:600,height:480})};
  const stations=[{id:'first',name:'KNOWN-FIRST',ax:20,ay:20},{id:'later',name:'HIDDEN-LATER',ax:45,ay:55},{id:'third',name:'KNOWN-THIRD',ax:60,ay:60},{id:'next',name:'SECRET-NEXT',ax:80,ay:80}];
  const halts=[{order:1,station:'first',ax:20,ay:20,name:'HALT-FIRST'},{order:2,ax:30,ay:30,name:'CAMP-NEAREST'},{order:3,ax:31,ay:32,name:'DO-NOT-INFER'},{order:4,station:'later',ax:45,ay:55,name:'HIDDEN-HALT'},{order:5,station:'third',ax:60,ay:60,name:'HALT-THIRD'}];
  const state={visited:new Set([0]),stationVisits:{third:{d:11}},campSites:[{x:30,y:30,d:5}],routeLog:['first','third'],stationIndex:3,day:15,player:{x:59,y:67}};
  const ctx=vm.createContext({
    window:{devicePixelRatio:2,MANNA_ROUTE:{halts},matchMedia:()=>({matches:false})},state,STATIONS:stations,CAMP:{x:57,y:65},windowGX:0,windowGZ:0,GSIZE:200,
    GEO_GRID:Array.from({length:12},()=>Array(12).fill('D')),GEO_CELLS:12,GEO_CELL:10,GEO:{legend:{D:{color:'#ddd'}}},
    ISO_ELEV:{D:2.6},CARTO_WASH:{D:'#e6d3af'},FOES:{foe:{id:'foe'}},foeCamps:[{id:'foe',x:70,y:40}],FOE_CITY_NAME:{},
    haltChronologyAllows:()=>true,MAP_PASSAGES:[],mapPassagePoint:()=>null,namedFoeAvailable:()=>true,foeTargetName:()=> 'VISIBLE-ENCOUNTER',
    fmtDist:x=>x+'km',t:(s,v)=>v?Object.keys(v).reduce((r,k)=>r.replace('{'+k+'}',v[k]),s):s,
    $:()=>c,buildMapLegend(){},N:100,gtype:[],ter:[],mapRegion:'wilderness',mapPurpose:'journey',mapHotspots:[],mapSelection:null,mapHotStop:null,
    MAP_REGIONS:{egypt:{name:'Egypt'},crossing:{name:'Red Sea Crossing'},wilderness:{name:'Wilderness'}},mapRouteMode:'midian'
  });
  vm.runInContext(geography,ctx);
  vm.runInContext(part(hud,'function isoHash(a,b){','function isoVisitText(d){')+
    part(hud,'function isoLabelPlacer(mg){','/* A site is known only')+
    part(hud,'function mapStationReached(i){','/* Tap a pin:')+
    part(hud,'function drawAtlas(ctx,w,h){','\nfunction renderMapNavigation')+
    part(survival,'function renderJourneyMap(','\nfunction closeAbout()'),ctx);
  return {ctx,state,halts,labels,arcs,c,run:s=>vm.runInContext(s,ctx)};
}
test('continuous overview has exactly three circular region hotspots and route choices move crossing and wilderness',()=>{
  const f=fixture();
  f.run("mapRegion='overview';drawMap()");
  assert.equal(f.c.width,1200);assert.equal(f.c.height,960);
  const midian=JSON.parse(JSON.stringify(f.ctx.mapHotspots));
  assert.deepEqual(midian.map(h=>h.region),['egypt','crossing','wilderness']);
  assert.ok(midian.every(h=>f.arcs.some(a=>a.x===h.x&&a.y===h.y&&a.r>6)));
  const point=f.run(`mapCanvasPoint({clientX:10+${midian[1].x},clientY:20+${midian[1].y}})`);
  assert.ok(Math.abs(point.x-midian[1].x)<.01);assert.ok(Math.abs(point.y-midian[1].y)<.01);
  f.run("mapRouteMode='traditional';drawMap()");
  assert.equal(f.ctx.mapHotspots.length,3);
  assert.notEqual(f.ctx.mapHotspots[1].x,midian[1].x);
  assert.notEqual(f.ctx.mapHotspots[2].x,midian[2].x);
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
test('route map and station list expose only actual visits including dated records',()=>{
  const f=fixture();
  const pins=f.run('renderJourneyMap()');
  assert.deepEqual(Array.from(pins,p=>p.i),[0,2]);
  assert.ok(!f.labels.includes('SECRET-NEXT'));
  const box={innerHTML:''};f.ctx.box=box;f.run('renderJourneyStations(box,true)');
  assert.match(box.innerHTML,/KNOWN-FIRST/);assert.match(box.innerHTML,/KNOWN-THIRD/);
  assert.doesNotMatch(box.innerHTML,/HIDDEN-LATER|SECRET-NEXT/);
});
