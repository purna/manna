/* Locations viewer v3: deterministic, constraint-based terrain, ground and
   decoration layers. Coordinates are relative to the scene centre. */
window.MannaLocationWFC=(()=>{
"use strict";
const SIZE=40, HALF=SIZE/2, TYPES=['S','s','B','D','K','C','G','O','H','M'];
const ADJ=['Ss','SsB','sBDKC','BDKCGH','BDKCH','BDKCGOH','DCGOH','CGO','DKCGHM','HM'];
const HEIGHT={S:.18,s:.42,B:.75,D:1,K:1.25,C:1.25,G:1.35,O:1.15,H:2.45,M:3.8};
const LEVEL={S:0,s:0,B:0,D:0,K:0,C:0,G:0,O:0,H:2,M:3};
const EMPTY_HEIGHTS=(size=SIZE)=>Array(size*size).fill(null);
const protectedCell=(x,z,size=SIZE)=>{const half=size/2;return x>=half-2&&x<=half+1&&z>=half-2&&z<=half+1};
const COLOR={S:'#246782',s:'#429fba',B:'#e6d3a1',D:'#ddb982',K:'#e9cb91',C:'#b3ad63',G:'#87b85d',O:'#699b53',H:'#b69965',M:'#96836c'};
const D4=[[1,0],[-1,0],[0,1],[0,-1]], mask=(n,f)=>Array.from({length:n},(_,a)=>Array.from({length:n},(_,b)=>f(a,b)?1<<b:0).reduce((s,k)=>s|k,0));
const terrainOK=mask(TYPES.length,(a,b)=>ADJ[a].includes(TYPES[b])&&ADJ[b].includes(TYPES[a]));
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const bits=m=>{let n=0;while(m){n++;m&=m-1}return n};
const index=m=>31-Math.clz32(m);
const hash=(seed,i)=>rng((seed^Math.imul(i+1,2654435761))>>>0)();
function near(i,n,fn){const x=i%n,y=i/n|0;for(const [a,b] of D4){const u=x+a,v=y+b;if(u>=0&&v>=0&&u<n&&v<n)fn(v*n+u)}}
function solve(n,ok,weights,init,seed,regional=false){
 for(let attempt=0;attempt<32;attempt++){
  const r=rng(seed+attempt*104729),c=Uint16Array.from({length:n*n},(_,i)=>init(i)),K=ok.length;
  const propagate=stack=>{while(stack.length){const i=stack.pop();let allowed=0,fine=true;for(let t=0;t<K;t++)if(c[i]>>t&1)allowed|=ok[t];near(i,n,j=>{const m=c[j]&allowed;if(!m)fine=false;else if(m!==c[j]){c[j]=m;stack.push(j)}});if(!fine)return false}return true};
  if(!propagate(Array.from({length:c.length},(_,i)=>i)))continue;
  let failed=false;
  while(true){let pick=-1,best=Infinity;
   for(let i=0;i<c.length;i++){const k=bits(c[i]);if(k>1){const e=k+hash(seed+attempt*13,i)*.6;if(e<best){pick=i;best=e}}}
   if(pick<0)return Array.from(c,index);
   const x=pick%n,y=pick/n|0,opts=[];let total=0;
   for(let t=0;t<K;t++)if(c[pick]>>t&1){let w=weights[t];if(regional){
     const a=hash(seed+t*173,3)*Math.PI*2,b=hash(seed+t*313,7)*Math.PI*2;
     w*=Math.exp(1.45*Math.sin(x*.19+y*.09+a)+1.15*Math.cos(y*.23-x*.07+b));
     near(pick,n,j=>{if(c[j]===(1<<t))w*=2.2});
    }opts.push([t,w]);total+=w}
   let f=r()*total,selected=opts[opts.length-1][0];for(const [t,w] of opts){f-=w;if(f<=0){selected=t;break}}
   c[pick]=1<<selected;if(!propagate([pick])){failed=true;break}
  }
  if(!failed)break;
 }
 throw Error('Unable to resolve terrain constraints. Try another seed.');
}
const wet=k=>k==='S'||k==='s';
function seaInfo(grid,cx=grid.length/2,cz=grid.length/2){
 let nearest=null,nearestAway=null,wx=0,wz=0,n=0;
 for(let z=0;z<grid.length;z++)for(let x=0;x<grid[z].length;x++){
  if(!wet(grid[z][x]))continue;
  const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);
  if(!nearest||d<nearest.distance)nearest={x,z,dx,dz,distance:d};
  if(d>0&&(!nearestAway||d<nearestAway.distance))nearestAway={x,z,dx,dz,distance:d};
  if(d<=HALF){wx+=dx;wz+=dz;n++}
 }
 if(!nearest)return null;
 let dx=nearest.dx,dz=nearest.dz;
 if(nearest.distance===0){dx=n?wx/n:0;dz=n?wz/n:0;if(Math.hypot(dx,dz)<.01&&nearestAway){dx=nearestAway.dx;dz=nearestAway.dz}}
 const direction=Math.hypot(dx,dz)<.01?'here':['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
 return {...nearest,direction};
}
function generate(weights,seed,options={}){
 seed=Number(seed)>>>0;
 const co=options.coast;
 const SIZE=options.size||co?.length||40,HALF=SIZE/2;
 const locked=Array.isArray(co)&&co.length===SIZE&&co.every(r=>r.length===SIZE);
 const waterMask=locked?Array.from({length:SIZE*SIZE},(_,i)=>wet(co[i/SIZE|0][i%SIZE])):null;
 const hasWater=locked&&waterMask.some(Boolean);
 const w=TYPES.map(t=>Math.max(0,Number(weights[t])||0));
 // Sea geography is immutable when locked; shallows and shore sand bridge
 // any authored abrupt water-to-land edge without inventing new water.
 if(locked){w[0]=hasWater?1:0;w[1]=hasWater?1:0;w[2]=hasWater?.35:0;}
 else {w[1]=w[0]>0?Math.max(.25,w[0]*.55):0;w[2]=w[0]>0?Math.max(.2,w[0]*.35):0;}
 if(w[9]>0)w[8]=Math.max(w[8],.4);
 if(w[7]>0){w[6]=Math.max(w[6],.3);w[5]=Math.max(w[5],.3)}
 w[3]=Math.max(.12,w[3]);const active=w.reduce((m,k,i)=>k>0?m|1<<i:m,0),land=active&~3;
 const dry=(1<<3);
 const tiles=solve(SIZE,terrainOK,w,i=>{
  const x=i%SIZE-HALF,y=(i/SIZE|0)-HALF,pad=x>=-2&&x<=1&&y>=-2&&y<=1;
  if(locked){
   let edge=false;near(i,SIZE,j=>{if(waterMask[j]!==waterMask[i])edge=true});
   if(waterMask[i])return edge||co[i/SIZE|0][i%SIZE]==='s'?1<<1:1<<0;
   if(edge)return 1<<2;
   return pad?dry:land;
  }
  return pad?dry:active;
 },seed,true);
 // The dual grid supplies blended soil, green cover or scrub at tile corners.
 const coverAllowed={S:1,s:1,B:3,D:3,K:3,C:15,G:15,O:13,H:11,M:3};
 const covers=solve(SIZE+1,mask(4,(a,b)=>a===b||!a||!b||a===1||b===1),[3,1.2,1.4,1],i=>{
  const x=i%(SIZE+1),y=i/(SIZE+1)|0;let m=15;
  for(let dy=-1;dy<=0;dy++)for(let dx=-1;dx<=0;dx++){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<SIZE&&b<SIZE)m&=coverAllowed[TYPES[tiles[b*SIZE+a]]]}
  return m;
 },seed+104729);
 const decoAllowed={S:1,s:1,B:17,D:25,K:17,C:29,G:27,O:31,H:25,M:9};
 const decorations=solve(SIZE,mask(5,(a,b)=>!a||!b||a!==2||b!==2),[5,1.5,1.3,1.8,1.5],i=>{
  const x=i%SIZE,y=i/SIZE|0;if(x>=HALF-2&&x<HALF+2&&y>=HALF-2&&y<HALF+2)return 1;
  return decoAllowed[TYPES[tiles[i]]];
 },seed+209759);
 const grid=Array.from({length:SIZE},(_,y)=>tiles.slice(y*SIZE,(y+1)*SIZE).map(t=>TYPES[t]));
 return {seed,size:SIZE,grid,covers,decorations,seaLocked:locked,heightLevels:EMPTY_HEIGHTS(SIZE)};
}
/* Authored terrain as a full overview, without re-randomising its biomes.
   The ground-decoration preview is stable and inexpensive for the catalog. */
function fromGeography(rows,seed=1234){
 const SIZE=rows.length;
 const grid=rows.map(row=>Array.from(row)),covers=[],decorations=[];
 const ca={S:1,s:1,B:3,D:3,K:3,C:15,G:15,O:13,H:11,M:3},da={S:1,s:1,B:17,D:25,K:17,C:29,G:27,O:31,H:25,M:9};
 const pick=(m,i)=>{const a=[];for(let t=0;t<5;t++)if(m>>t&1)a.push(t);return a[Math.floor(hash(seed,i)*a.length)]||0};
 for(let z=0;z<=SIZE;z++)for(let x=0;x<=SIZE;x++){
  let allowed=15;for(const dz of [-1,0])for(const dx of [-1,0])if(x+dx>=0&&x+dx<SIZE&&z+dz>=0&&z+dz<SIZE)allowed&=ca[grid[z+dz][x+dx]];
  covers.push(hash(seed,z*(SIZE+1)+x)<.45?0:pick(allowed,z*(SIZE+1)+x+1700));
 }
 for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++)decorations.push(protectedCell(x,z,SIZE)||hash(seed,z*SIZE+x+3000)<.55?0:pick(da[grid[z][x]],z*SIZE+x+4000));
 return {grid,seed:Number(seed)>>>0,size:SIZE,covers,decorations,seaLocked:true,heightLevels:EMPTY_HEIGHTS(SIZE)};
}
// Keep every old cell at its original world coordinate; extend with real geography.
function extendLegacy(data,rows){
 const out=fromGeography(rows,data.seed),old=data.size,now=out.size,offset=(now-old)/2;
 if(old===now)return data;
 if(old!==28||now!==40)throw Error('Unsupported terrain window migration.');
 const paints={};
 for(let z=0;z<old;z++)for(let x=0;x<old;x++){
  const i=z*old+x,j=(z+offset)*now+x+offset;
  out.grid[z+offset][x+offset]=data.grid[z][x];
  out.heightLevels[j]=data.heightLevels?.[i]??null;
  out.decorations[j]=data.decorations[i];
  if(data.paints&&Object.hasOwn(data.paints,i))paints[j]=data.paints[i];
 }
 for(let z=0;z<=old;z++)for(let x=0;x<=old;x++)out.covers[(z+offset)*(now+1)+x+offset]=data.covers[z*(old+1)+x];
 return {...data,...out,paints,seaLocked:data.seaLocked,baseSize:old};
}
function codeAt(data,x,z){const SIZE=data.size,HALF=SIZE/2;return data.grid[Math.max(0,Math.min(SIZE-1,z+HALF))][Math.max(0,Math.min(SIZE-1,x+HALF))]}
function levelAt(data,x,z){const SIZE=data.size,HALF=SIZE/2;
 if(x< -HALF||z< -HALF||x>=HALF||z>=HALF)return null;
 const level=data.heightLevels?.[(z+HALF)*SIZE+x+HALF];
 return Number.isInteger(level)&&level>=0&&level<=8?level:null;
}
// Source-confirmed physical summits, measured only in illustrative game
// height levels (not metres or a digital elevation model).
const SUMMITS=Object.freeze({sinai:7,hor:6,nebo:5});
function reliefPlan(data,siteId,{manual=false,sites=null,protect=null}={}){
 const n=data.size,N=n*n,half=n/2,levels=Array(N).fill(0),paints={},heights=EMPTY_HEIGHTS(n),locked=new Set();
 const code=i=>data.grid[Math.floor(i/n)][i%n],near8=(i,fn)=>{const x=i%n,z=i/n|0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const a=x+dx,b=z+dz;if(a>=0&&a<n&&b>=0&&b<n)fn(b*n+a)}};
 const eligible=i=>!(protect?protect(i%n,i/n|0):protectedCell(i%n,i/n|0,n))&&'DKCHM'.includes(code(i));
 const summits={};
 for(let i=0;i<N;i++){
  if(!eligible(i))continue;
  if(manual&&(Number.isInteger(data.heightLevels?.[i])||Object.hasOwn(data.paints||{},i)))locked.add(i);
  const cur=manual?effectiveLevel(data,i%n,i/n|0):LEVEL[code(i)];
  levels[i]=cur||0;
 }
 const candidates=sites||[{id:siteId,x:half,z:half}];
 for(const site of candidates){
  if(!SUMMITS[site.id])continue;
  // Select the nearest connected mountain massif, not an unrelated
  // outcrop on the opposite side of the illustrated map. A short halo
  // permits the peak to sit beside the camp instead of on its foundation.
  let anchor=-1,closest=Infinity;
  for(let i=0;i<N;i++)if(eligible(i)&&code(i)==='M'){
   const d=Math.hypot(i%n-site.x+.5,(i/n|0)-site.z+.5);
   if(d<closest){closest=d;anchor=i;}
  }
  if(anchor<0||closest>12)continue;
  const massif=new Set([anchor]),stack=[anchor];
  while(stack.length){near8(stack.pop(),j=>{if(eligible(j)&&code(j)==='M'&&!massif.has(j)){massif.add(j);stack.push(j)}})}
  const halo=new Set(massif);for(let d=0;d<(site.id==='sinai'?4:2);d++)for(const i of [...halo])near8(i,j=>{if(eligible(j))halo.add(j)});
  let peak=null,best=-Infinity;
  for(const i of halo){
   if(locked.has(i))continue;
   const x=i%n,z=i/n|0,d=Math.hypot(x-site.x+.5,z-site.z+.5);if(d>12)continue;
   const clearance=Math.max(Math.max(site.x-2-x,x-(site.x+1)),Math.max(site.z-2-z,z-(site.z+1)));
   const cap=Math.min(SUMMITS[site.id],clearance+1);
   if(cap<4||Object.values(summits).some(p=>Math.hypot(x-p.x,z-p.z)<3))continue;
   const score=cap*10-d+(massif.has(i)?2:0)-((x%3+z%3)*.08);
   if(score>best){best=score;peak={i,x,z,level:cap}}
  }
  if(peak){levels[peak.i]=Math.max(levels[peak.i],peak.level);summits[site.id]={x:peak.x,z:peak.z,level:peak.level}}
 }
 // Relax the elevation field outwards. Diagonal travel costs more than
 // cardinal travel, so the terraced slopes follow an irregular rounded
 // ridge profile instead of producing a square pyramid.
 const queue=[];for(let i=0;i<N;i++)if(levels[i]>0)queue.push(i);
 for(let k=0;k<queue.length;k++){
  const i=queue[k],h=levels[i],x=i%n,z=i/n|0;
  if(h<1.5)continue;
  near8(i,j=>{
   if(!eligible(j)||locked.has(j))return;
   const cost=(j%n!==x&&(j/n|0)!==z)?1.4:1;
   const v=h-cost;
   if(v>=.5&&levels[j]+1e-6<v){levels[j]=v;queue.push(j)}
  });
 }
 for(let i=0;i<N;i++){
  if(!eligible(i)||locked.has(i)||!levels[i])continue;
  const old=code(i),lv=Math.round(levels[i]),next=lv>=3?'M':'H';
  if(old!==next)paints[i]=next;
  const cur=manual?effectiveLevel(data,i%n,i/n|0):LEVEL[old];
  if(lv!==cur||lv!==LEVEL[next])heights[i]=lv;
 }
 return {heights,paints,peak:summits[siteId]||null,summits};
}
// Auto profiles are separate from hand-authored strokes. Manual edits always
// win and reset/undo does not accidentally delete the natural base relief.
function profileTerrain(data,siteId,plan=reliefPlan(data,siteId)){
 const prior=data.heightLevels.slice(),priorPaints={...(data.paints||{})};
 data.heightLevels=prior.slice();data.paints={};
 for(const [i,code] of Object.entries(plan.paints))paint(data,Number(i)%data.size,Number(i)/data.size|0,code);
 data.heightLevels=prior;data.paints=priorPaints;
 data.reliefLevels=plan.heights;data.reliefPaints=plan.paints;data.summit=plan.peak;
 return data;
}
function exportRelief(data){
 const heights=(data.heightLevels||EMPTY_HEIGHTS(data.size)).map((v,i)=>v??data.reliefLevels?.[i]??null);
 const paints={...(data.reliefPaints||{}),...(data.paints||{})};
 for(const [i,code] of Object.entries(paints))if(data.grid[Math.floor(i/data.size)][Number(i)%data.size]!==code)delete paints[i];
 return {heightLevels:heights,paints};
}
function effectiveLevel(data,x,z){const SIZE=data.size,HALF=SIZE/2;
 if(x<0||z<0||x>=SIZE||z>=SIZE)return null;
 const type=data.grid[z][x];if(wet(type)||protectedCell(x,z,SIZE))return 0;
 return levelAt(data,x-HALF,z-HALF)??data.reliefLevels?.[z*SIZE+x]??LEVEL[type];
}
function heightAt(data,x,z){
 const type=data.grid[z][x];return wet(type)?HEIGHT[type]:.75+effectiveLevel(data,x,z)*.8;
}
// World tile coordinates (-56..56); exact same cell centres and levels as
// the overview. Neighbour interpolation softens edges, not cell-centre levels.
function worldSample(data,x,z){const SIZE=data.size,HALF=SIZE/2;
 const u=x/4+HALF,v=z/4+HALF;
 if(u<0||v<0||u>=SIZE||v>=SIZE)return null;
 const a=Math.floor(u),b=Math.floor(v),code=data.grid[b][a];
 const level=effectiveLevel(data,a,b);
 const sx=u-.5,sz=v-.5,i=Math.floor(sx),j=Math.floor(sz);
 const smooth=f=>f*f*(3-2*f),fx=smooth(sx-i),fz=smooth(sz-j);
 const sample=(ix,iz)=>effectiveLevel(data,Math.max(0,Math.min(SIZE-1,ix)),Math.max(0,Math.min(SIZE-1,iz)));
 const relief=wet(code)?0:(sample(i,j)*(1-fx)+sample(i+1,j)*fx)*(1-fz)+(sample(i,j+1)*(1-fx)+sample(i+1,j+1)*fx)*fz;
 return {x:a,z:b,code,level,relief,wet:wet(code)};
}
// Clip picking to the actual editable footprint *before* marching the ray;
 // a ray entering at an outside seam must not bisect back into non-editable land.
function pickWorld(origin,direction,heightAt,half=HALF*4,maxDistance=240){
 let start=0,end=maxDistance;
 for(const axis of ['x','z']){
  const o=origin[axis],d=direction[axis];
  if(Math.abs(d)<1e-12){if(o< -half||o>half)return null;continue;}
  const a=(-half-o)/d,b=(half-o)/d;
  start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
 }
 if(end<start)return null;
 const clamp=v=>Math.min(half-1e-7,Math.max(-half,v));
 const at=t=>({x:clamp(origin.x+direction.x*t),z:clamp(origin.z+direction.z*t),y:origin.y+direction.y*t});
 const below=t=>{const p=at(t);return p.y<=heightAt(p.x,p.z)};
 if(below(start))return at(start);
 for(let t=start;t<end;){
  const next=Math.min(end,t+.2);
  if(below(next)){let a=t,b=next;for(let k=0;k<14;k++){const m=(a+b)/2;if(below(m))b=m;else a=m;}return at(b);}
  t=next;
 }
 return null;
}
// Interpolate between pointer events so a quick movement across tile lines
// still applies every dab once. A missed pick resets the stroke path.
function strokePath(a,b){
 if(!b)return [];
 if(!a)return [b];
 const dx=b.x-a.x,dz=b.z-a.z,n=Math.max(Math.abs(dx),Math.abs(dz)),out=[];
 if(!n)return [b];
 for(let i=1;i<=n;i++)out.push({x:Math.round(a.x+dx*i/n),z:Math.round(a.z+dz*i/n)});
 return out;
}
function sculpt(data,x,z,delta,radius=0,visited=new Set()){const SIZE=data.size,HALF=SIZE/2;
 let changed=0;
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
  const a=x+dx,b=z+dy;if(a<0||b<0||a>=SIZE||b>=SIZE||protectedCell(a,b,SIZE)||wet(data.grid[b][a]))continue;
  const i=b*SIZE+a;if(visited.has(i))continue;visited.add(i);
  const prior=data.heightLevels[i],level=effectiveLevel(data,a,b),next=Math.max(0,Math.min(8,level+delta));
  if(next!==level||(prior===null&&delta<0&&next===0)){data.heightLevels[i]=next;changed++;}
 }
 return changed;
}
/* Blend each cell's effective level (sculpted override or biome level) toward
   its neighbourhood average. Water cells anchor the field and are never moved. */
const fieldAt=effectiveLevel;
function smooth(data,x,z,radius=0,visited=new Set()){const SIZE=data.size,HALF=SIZE/2;
 const source={...data,heightLevels:data.heightLevels.slice()};
 let changed=0;
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
  const a=x+dx,b=z+dy;if(a<0||b<0||a>=SIZE||b>=SIZE||protectedCell(a,b,SIZE)||wet(data.grid[b][a]))continue;
  const i=b*SIZE+a;if(visited.has(i))continue;visited.add(i);
  let sum=0,n=0;
  for(let v=Math.max(0,b-1);v<=Math.min(SIZE-1,b+1);v++)for(let u=Math.max(0,a-1);u<=Math.min(SIZE-1,a+1);u++){
   if(wet(data.grid[v][u]))continue;sum+=fieldAt(source,u,v);n++;
  }
  if(!n)continue;
  const next=Math.max(0,Math.min(8,Math.round(sum/n)));
  if(next!==fieldAt(source,a,b)){data.heightLevels[i]=next;changed++;}
 }
 return changed;
}
/* Push each cell away from its neighbourhood average for crisper relief. */
function sharpen(data,x,z,radius=0,visited=new Set()){const SIZE=data.size,HALF=SIZE/2;
 const source={...data,heightLevels:data.heightLevels.slice()};
 let changed=0;
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
  const a=x+dx,b=z+dy;if(a<0||b<0||a>=SIZE||b>=SIZE||protectedCell(a,b,SIZE)||wet(data.grid[b][a]))continue;
  const i=b*SIZE+a;if(visited.has(i))continue;visited.add(i);
  let sum=0,n=0;
  for(let v=Math.max(0,b-1);v<=Math.min(SIZE-1,b+1);v++)for(let u=Math.max(0,a-1);u<=Math.min(SIZE-1,a+1);u++){
   if(wet(data.grid[v][u]))continue;sum+=fieldAt(source,u,v);n++;
  }
  if(!n)continue;
  const cur=fieldAt(source,a,b),next=Math.max(0,Math.min(8,Math.round(cur+(cur-sum/n)*.8)));
  if(next!==cur){data.heightLevels[i]=next;changed++;}
 }
 return changed;
}
/* Painting overrides a dry cell's biome code. Overrides live in data.paints
   (cell index -> code) so they survive regeneration, and each painted cell
   re-rolls its ground decoration to suit the new biome. */
const PAINT_DECO={S:1,s:1,B:17,D:25,K:17,C:29,G:27,O:31,H:25,M:9};
function paint(data,x,z,code,radius=0,visited=new Set()){const SIZE=data.size,HALF=SIZE/2;
 if(!TYPES.includes(code)||wet(code))return 0;
 if(!data.paints)data.paints={};
 const opts=[];for(let t=0;t<5;t++)if(PAINT_DECO[code]>>t&1)opts.push(t);
 let changed=0;
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
  const a=x+dx,b=z+dy;if(a<0||b<0||a>=SIZE||b>=SIZE||protectedCell(a,b,SIZE)||wet(data.grid[b][a]))continue;
  const i=b*SIZE+a;if(visited.has(i))continue;visited.add(i);
  if(data.grid[b][a]===code)continue;
  const priorLevel=effectiveLevel(data,a,b);
  data.grid[b][a]=code;
  if(data.heightLevels[i]==null&&LEVEL[code]!==priorLevel)data.heightLevels[i]=priorLevel;
  data.paints[i]=code;
  for(let vz=b;vz<=b+1;vz++)for(let vx=a;vx<=a+1;vx++){const choices=[];for(let dz=-1;dz<=0;dz++)for(let dx=-1;dx<=0;dx++){const xx=vx+dx,zz=vz+dz;if(xx>=0&&zz>=0&&xx<SIZE&&zz<SIZE)choices.push(data.grid[zz][xx]);}data.covers[vz*(SIZE+1)+vx]=choices.some(wet)?0:choices.some(v=>v==="G"||v==="O")?2:choices.some(v=>v==="C")?1:0;}
  data.decorations[i]=hash(data.seed,b*SIZE+a+3000)<.55||!opts.length?0:opts[Math.floor(hash(data.seed,b*SIZE+a+4000)*opts.length)]||0;
  changed++;
 }
 return changed;
}
// Double the size of the raised ground about its centroid: each raised cell is
// resampled from half the distance to the centroid, so the whole mountain
// (hills included) spreads to twice the width at the same heights.
function expand(data){const SIZE=data.size,HALF=SIZE/2;
 let sx=0,sz=0,cnt=0;
 for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){
  if(protectedCell(x,z,SIZE)||wet(data.grid[z][x]))continue;
  const lv=effectiveLevel(data,x,z);
  if(lv>0){sx+=x;sz+=z;cnt++}}
 if(!cnt)return 0;
 const cx=sx/cnt,cz=sz/cnt,out=new Array(SIZE*SIZE).fill(null);
 for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){
  if(protectedCell(x,z,SIZE)||wet(data.grid[z][x]))continue;
  const lv=effectiveLevel(data,x,z);
  if(lv<=0)continue;
  const nx=Math.round(cx+(x-cx)/2),nz=Math.round(cz+(z-cz)/2);
  if(nx<0||nz<0||nx>=SIZE||nz>=SIZE||protectedCell(nx,nz,SIZE)||wet(data.grid[nz][nx]))continue;
  const j=nz*SIZE+nx;if(out[j]===null||lv>out[j])out[j]=lv}
 let changed=0;
 for(let i=0;i<SIZE*SIZE;i++){if(out[i]!==null&&data.heightLevels[i]!==out[i]){data.heightLevels[i]=out[i];changed++}}
 return changed;
}
function pickTile(cv,clientX,clientY){
 const r=cv.getBoundingClientRect(),x=(clientX-r.left)*cv.width/r.width,y=(clientY-r.top)*cv.height/r.height;
 const hits=cv.__wfcHits||[];
 const inside=points=>{let sign=0;for(let j=0;j<points.length;j++){const a=points[j],b=points[(j+1)%points.length],cross=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(cross)<1e-7)continue;const next=Math.sign(cross);if(sign&&sign!==next)return false;sign=next;}return !!sign;};
 for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(Math.abs(x-h.px)/h.hw+Math.abs(y-h.py)/h.hh<=1+1e-7||h.faces?.some(inside))return h;}
 return null;
}
function color(hex,f){const c=parseInt(hex.slice(1),16);return 'rgb('+[c>>16&255,c>>8&255,c&255].map(n=>Math.max(0,Math.min(255,Math.round(n*f)))).join(',')+')'}
function draw(cv,data,cam={},layers=true){
 const g=cv.getContext('2d'),W=cv.width,H=cv.height,n=data.size,HALF=n/2,zoom=cam.z||1,rot=((cam.rot||0)%4+4)%4;
 const tw=Math.min(W*.94/n,H*.9/(n*.5+1.8))*zoom,hw=tw/2,hh=tw/4,unit=tw*.34;
 const ox=W/2+(cam.px||0),oy=H/2-n*hh+(cam.py||0)+unit;
 const coords=(x,y,s=n-1)=>rot===0?[x,y]:rot===1?[y,s-x]:rot===2?[s-x,s-y]:[s-y,x];
 const poly=(pts,fill)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='rgba(40,28,16,.14)';g.lineWidth=.6;g.stroke()};
 const ellipse=(x,y,rx,ry,fill)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,6.283);g.fillStyle=fill;g.fill()};
 const h=(x,y)=>{if(x>=n||y>=n)return 0;const [a,b]=coords(x,y);return heightAt(data,a,b)*unit};
 cv.__wfcHits=[];
 g.fillStyle='#160f09';g.fillRect(0,0,W,H);
 for(let sum=0;sum<2*n-1;sum++)for(let rx=Math.max(0,sum-n+1);rx<=Math.min(n-1,sum);rx++){
  const ry=sum-rx,[x,y]=coords(rx,ry),i=y*n+x,k=data.grid[y][x],px=ox+(rx-ry)*hw,base=oy+(rx+ry)*hh,top=base-h(rx,ry),c=COLOR[k],v=.93+.14*hash(data.seed,i);
  const west=Math.min(base+hh,base+hh-h(rx,ry+1)),east=Math.min(base+hh,base+hh-h(rx+1,ry));
  const left=[[px-hw,top],[px,top+hh],[px,west],[px-hw,west-hh]],right=[[px,top+hh],[px+hw,top],[px+hw,east-hh],[px,east]];
  if(h(rx,ry)>h(rx,ry+1))poly(left,color(c,.64*v));if(h(rx,ry)>h(rx+1,ry))poly(right,color(c,.48*v));
  poly([[px,top-hh],[px+hw,top],[px,top+hh],[px-hw,top]],color(c,v));
  const faces=[];if(h(rx,ry)>h(rx,ry+1))faces.push(left);if(h(rx,ry)>h(rx+1,ry))faces.push(right);
  cv.__wfcHits.push({x,z:y,px,py:top,hw,hh,faces});
  g.save();g.translate(px,top-hh);g.transform(hw,hh,-hw,hh,0,0);g.beginPath();g.rect(0,0,1,1);g.clip();
  // tiny local texture and dual-grid corner cover, consistently seeded
  const rr=rng(data.seed^Math.imul(i+17,15731));
  for(let j=0;j<12;j++){g.fillStyle=rr()<.5?'rgba(255,255,255,.10)':'rgba(65,37,16,.10)';g.fillRect(rr(),rr(),.095,.095)}
  if(layers){for(const [u,vv] of [[0,0],[1,0],[0,1],[1,1]]){const [a,b]=coords(rx+u,ry+vv,n),k2=data.covers[b*(n+1)+a];if(k2){g.beginPath();g.arc(u,vv,.58,0,6.283);g.fillStyle=['','rgba(148,111,61,.35)','rgba(161,195,85,.42)','rgba(89,130,54,.5)'][k2];g.fill()}}}
  g.restore();
  if(k==='S'||k==='s'){if(hash(data.seed,i*3)>.4){g.strokeStyle='rgba(220,248,255,.55)';g.beginPath();g.moveTo(px-hw*.4,top);g.quadraticCurveTo(px,top-hh*.44,px+hw*.4,top);g.stroke()}}
  if(layers){const d=data.decorations[i],s=tw*.23;
   if(d===1){for(let j=0;j<3;j++)ellipse(px+(j-1)*s*.4,top-s*.1,s*.22,s*.13,'#678a39')}
   else if(d===2){g.fillStyle='#6c482b';g.fillRect(px-s*.1,top-s*1.0,s*.2,s);ellipse(px,top-s,s*.85,s*.45,'#547c36')}
   else if(d===3){poly([[px-s*.55,top],[px-s*.2,top-s*.55],[px+s*.55,top-s*.25],[px+s*.4,top+s*.15]],'#a99a82')}
   else if(d===4){g.strokeStyle='#877a40';for(let j=-1;j<=1;j++){g.beginPath();g.moveTo(px,top);g.lineTo(px+j*s*.4,top-s*.52);g.stroke()}}
  }
 }
 const toScreen=(x,y)=>{const [rx,ry]=rot===0?[x,y]:rot===1?[n-1-y,x]:rot===2?[n-1-x,n-1-y]:[y,n-1-x];return {x:ox+(rx-ry)*hw,y:oy+(rx+ry)*hh-heightAt(data,x,y)*unit};};
 const centre=toScreen(HALF,HALF);
 g.strokeStyle='#f9dfa2';g.lineWidth=Math.max(1.4,zoom);g.beginPath();g.arc(centre.x,centre.y,Math.max(3,tw*.23),0,6.283);g.stroke();
 const sea=seaInfo(data.grid);
 if(sea){
  const p=toScreen(sea.x,sea.z),r=Math.max(3,Math.min(10,tw*.24));
  ellipse(p.x,p.y,r,r*.64,'#d9f6ff');ellipse(p.x,p.y,r*.66,r*.42,'#287a9c');
  if(W>=500){
   const font=Math.max(11,Math.min(16,tw*.4));g.font='600 '+font+'px system-ui';g.textAlign='center';
   const label='SEA';g.fillStyle='rgba(12,36,46,.88)';g.fillRect(p.x-24,p.y-r-23,48,20);
   g.fillStyle='#e0f7ff';g.fillText(label,p.x,p.y-r-8);
  }
 }
 if(cv.__wfcHover){
  const hit=cv.__wfcHits.find(q=>q.x===cv.__wfcHover.x&&q.z===cv.__wfcHover.z);
  if(hit){g.strokeStyle=wet(data.grid[hit.z][hit.x])||protectedCell(hit.x,hit.z,n)?'#f99d85':'#ffe49e';g.lineWidth=2;g.beginPath();g.moveTo(hit.px,hit.py-hit.hh);g.lineTo(hit.px+hit.hw,hit.py);g.lineTo(hit.px,hit.py+hit.hh);g.lineTo(hit.px-hit.hw,hit.py);g.closePath();g.stroke()}
 }
 // Compass follows the actual rotation, so north stays a world direction.
 if(W>=400){
  const nx=W-100,ny=74,vec=rot===0?[1,-.5]:rot===1?[1,.5]:rot===2?[-1,.5]:[-1,-.5];
  const len=Math.hypot(...vec),dx=vec[0]/len*15,dy=vec[1]/len*15;
  ellipse(nx,ny,22,22,'rgba(20,14,8,.78)');g.strokeStyle='#f5daa0';g.lineWidth=2;
  g.beginPath();g.moveTo(nx-dx*.4,ny-dy*.4);g.lineTo(nx+dx,ny+dy);g.stroke();
  g.fillStyle='#f5daa0';g.font='bold 11px system-ui';g.textAlign='center';g.fillText('N',nx+dx,ny+dy-5);
 }

}
return {SIZE,HALF,TYPES,terrainOK,generate,codeAt,draw,seaInfo,fromGeography,levelAt,heightAt,effectiveLevel,worldSample,pickWorld,extendLegacy,strokePath,reliefPlan,profileTerrain,exportRelief,SUMMITS,sculpt,smooth,sharpen,paint,expand,pickTile,EMPTY_HEIGHTS,protectedCell};
})();
