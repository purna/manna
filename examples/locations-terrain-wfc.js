/* Locations viewer v3: deterministic, constraint-based terrain, ground and
   decoration layers. Coordinates are relative to the scene centre. */
window.MannaLocationWFC=(()=>{
"use strict";
const SIZE=28, HALF=SIZE/2, TYPES=['S','s','B','D','K','C','G','O','H','M'];
const ADJ=['Ss','SsB','sBDKC','BDKCGH','BDKCH','BDKCGOH','DCGOH','CGO','DKCGHM','HM'];
const HEIGHT={S:.18,s:.42,B:.75,D:1,K:1.25,C:1.25,G:1.35,O:1.15,H:2.45,M:3.8};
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
function generate(weights,seed){
 seed=Number(seed)>>>0;
 const w=TYPES.map(t=>Math.max(0,Number(weights[t])||0));
 // Transition materials are included only where needed. Sand is the safe
 // neutral bridge and reserved site foundation, never an untouched outside.
 w[1]=w[0]>0?Math.max(.25,w[0]*.55):0;w[2]=w[0]>0?Math.max(.2,w[0]*.35):0;
 if(w[9]>0)w[8]=Math.max(w[8],.4);
 if(w[7]>0){w[6]=Math.max(w[6],.3);w[5]=Math.max(w[5],.3)}
 w[3]=Math.max(.12,w[3]);const active=w.reduce((m,k,i)=>k>0?m|1<<i:m,0);
 const dry=(1<<3); // central 4x4 foundation keeps the site out of deep water.
 const tiles=solve(SIZE,terrainOK,w,i=>{const x=i%SIZE-HALF,y=(i/SIZE|0)-HALF;return x>=-2&&x<=1&&y>=-2&&y<=1?dry:active},seed,true);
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
 return {seed,size:SIZE,grid,covers,decorations};
}
function codeAt(data,x,z){return data.grid[Math.max(0,Math.min(SIZE-1,z+HALF))][Math.max(0,Math.min(SIZE-1,x+HALF))]}
function color(hex,f){const c=parseInt(hex.slice(1),16);return 'rgb('+[c>>16&255,c>>8&255,c&255].map(n=>Math.max(0,Math.min(255,Math.round(n*f)))).join(',')+')'}
function draw(cv,data,cam={},layers=true){
 const g=cv.getContext('2d'),W=cv.width,H=cv.height,n=SIZE,zoom=cam.z||1,rot=((cam.rot||0)%4+4)%4;
 const tw=Math.min(W*.94/n,H*.9/(n*.5+1.8))*zoom,hw=tw/2,hh=tw/4,unit=tw*.34;
 const ox=W/2+(cam.px||0),oy=H/2-n*hh+(cam.py||0)+unit;
 const coords=(x,y,s=n-1)=>rot===0?[x,y]:rot===1?[y,s-x]:rot===2?[s-x,s-y]:[s-y,x];
 const poly=(pts,fill)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='rgba(40,28,16,.14)';g.lineWidth=.6;g.stroke()};
 const ellipse=(x,y,rx,ry,fill)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,6.283);g.fillStyle=fill;g.fill()};
 const h=(x,y)=>{if(x>=n||y>=n)return 0;const [a,b]=coords(x,y);return HEIGHT[data.grid[b][a]]*unit};
 g.fillStyle='#160f09';g.fillRect(0,0,W,H);
 for(let sum=0;sum<2*n-1;sum++)for(let rx=Math.max(0,sum-n+1);rx<=Math.min(n-1,sum);rx++){
  const ry=sum-rx,[x,y]=coords(rx,ry),i=y*n+x,k=data.grid[y][x],px=ox+(rx-ry)*hw,base=oy+(rx+ry)*hh,top=base-h(rx,ry),c=COLOR[k],v=.93+.14*hash(data.seed,i);
  const west=Math.min(base+hh,base+hh-h(rx,ry+1)),east=Math.min(base+hh,base+hh-h(rx+1,ry));
  const left=[[px-hw,top],[px,top+hh],[px,west],[px-hw,west-hh]],right=[[px,top+hh],[px+hw,top],[px+hw,east-hh],[px,east]];
  if(h(rx,ry)>h(rx,ry+1))poly(left,color(c,.64*v));if(h(rx,ry)>h(rx+1,ry))poly(right,color(c,.48*v));
  poly([[px,top-hh],[px+hw,top],[px,top+hh],[px-hw,top]],color(c,v));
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
 // Mark the reserved site plot, not a fictional historical landmark.
 const [cx,cy]=coords(HALF-1,HALF-1),pX=ox+(cx-cy)*hw,pY=oy+(cx+cy)*hh-HEIGHT.D*unit;
 g.strokeStyle='#f9dfa2';g.lineWidth=Math.max(1.4,zoom);g.beginPath();g.arc(pX,pY,Math.max(3,tw*.23),0,6.283);g.stroke();
}
return {SIZE,HALF,TYPES,terrainOK,generate,codeAt,draw};
})();
