/* Maintained v3 editor adapter: shared terrain data and sculpt/paint controls. */
/* Fullscreen 3D location scenes - Desert Outpost engine (extracted from Desert Outpost_v11.html)
   Terrain, vegetation, dunes, water and neighbourhood labels are driven by the
   real world GRID around each site (window.GRID, 108x108 biome characters). */
window.Manna3D=(function(){
"use strict";
const WGRID=()=>(window.GRID||window.MANNA_LOCATION_GRID||[]);
let HOST=null,CURSITE={};
const M3ID={};
const $=id=>M3ID[id]||(M3ID[id]={style:{},textContent:"",innerHTML:"",className:"",
  classList:{toggle(){},add(){},remove(){}}});
const LNAME={S:"The Great Sea",s:"Shallows",B:"Shore sand",D:"Open desert",K:"Dune field",
  C:"Scrubland",H:"Hills",M:"Mountains",O:"Oasis",G:"Grassy plain"};
const AMPEX={S:.05,s:.05,B:.3,D:.35,K:.22,C:.55,H:.95,G:.3,O:.3,M:1.25};
const GRASEX={G:1,O:1,C:.4,s:.15,S:0,B:0,D:0,K:0,H:.1,M:0};
const ROCEX={H:.5,M:.5,D:.05,C:.15,K:.1,G:0,O:0,S:0,s:0,B:.1};
const WATEX={S:1,s:.7,B:0,D:0,K:0,C:0,H:0,M:0,G:0,O:0};
const bioParam=k=>k==="amp"?AMPEX:k==="grass"?GRASEX:k==="rock"?ROCEX:WATEX;
const gridChar=(cx,cz)=>{const E=(CURSITE&&window.SCENE_BIOME_EDITS)?window.SCENE_BIOME_EDITS[CURSITE.id]:null;if(E){const v=E[(cx-CURSITE.gx)+","+(cz-CURSITE.gy)];if(v)return v}const row=WGRID()[cz];return row?(row[cx]||"D"):"D"};
const clampCell=v=>Math.max(0,Math.min(107,v));
const LGRID=(cx,cz)=>CURSITE.wfc?window.MannaLocationWFC.codeAt(CURSITE.wfc,cx-CURSITE.gx,cz-CURSITE.gy):gridChar(clampCell(cx),clampCell(cz));
const sharedSample=(x,z)=>CURSITE.wfc?window.MannaLocationWFC.worldSample(CURSITE.wfc,x===CURSITE.wfc.size*2?x-1e-7:x,z===CURSITE.wfc.size*2?z-1e-7:z):null;
const manualWorldLevel=(x,z)=>sharedSample(x,z)?.level??null;
const manualTileLevel=(x,z)=>manualWorldLevel(x-N/2,z-N/2);
function hashStr(s){let h=9;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),387420489);return(h>>>0)%99991}

function locate(site){
  const cands=[];
  if(site.ax!=null&&site.ay!=null)cands.push([Math.floor(site.ax/4),Math.floor(site.ay/4)]);
  if(site.x!=null&&site.y!=null)cands.push([site.x|0,site.y|0]);
  const want=site.biome||"D";
  const alts=(want==="S"&&site.kind&&site.kind!=="camp")?["B","s","S"]:[want];
  for(const c of cands)if(alts.includes(LGRID(c[0],c[1])))return c;
  const from=cands[0]||[54,54];let best=null;
  for(let r=1;r<=14&&!best;r++)for(let dz=-r;dz<=r&&!best;dz++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
    const x=from[0]+dx,z=from[1]+dz;
    if(x<5||x>102||z<5||z>102)continue;
    if(alts.includes(LGRID(x,z))){best=[x,z];break} }
  const g=best||from;
  return [Math.max(5,Math.min(102,g[0])),Math.max(5,Math.min(102,g[1]))]}
const NAV=typeof navigator!=='undefined'?navigator:{},MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(NAV.userAgent||''),CORES=NAV.hardwareConcurrency||4,MEM=NAV.deviceMemory||4;
const LOWDEV=(MOBILE&&(CORES<=4||MEM<=3))||CORES<=2||MEM<=2; // an older or weaker device: lighter terrain, no antialiasing, starts on Low quality
const N=32,G=.3,TL=.7,MAXL=8,PI=Math.PI,D4=[[0,1],[1,0],[0,-1],[-1,0]];
let PD=false,pr=0,ox=-99,oz=-99,OSET=new Set(),SHOW_TAB=true,SHOW_TABER=true,SINAI_SITE=false,raf=0;
function bioAt(x,z){const cx=CURSITE.gx+Math.floor((x-N/2)/4),cz=CURSITE.gy+Math.floor((z-N/2)/4);
  return LGRID(cx,cz)}

let seed=11,tool='t',M3NT={want:0,placed:0};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const W=i=>i-N/2+.5,cellOf=v=>Math.floor(v+N/2);
const R=new THREE.WebGLRenderer({antialias:!LOWDEV,powerPreference:'high-performance'});const dprCap=Math.min(devicePixelRatio||1,2);let dpr=dprCap;R.setPixelRatio(dpr);R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
const S=new THREE.Scene();S.background=new THREE.Color(0xf0d7a4);
const C=new THREE.OrthographicCamera();
let yaw=PI/4,yawT=PI/4,zoom=.85;const tgt={x:0,z:.5};
function proj(){const w2=HOST?HOST.clientWidth:innerWidth,h2=HOST?HOST.clientHeight:innerHeight;if(w2&&h2)R.setSize(w2,h2);const a=(w2||16)/(h2||9),v=9.5/zoom;Object.assign(C,{left:-v*a,right:v*a,top:v,bottom:-v,near:.1,far:240});C.updateProjectionMatrix()}
function cam(){yaw+=(yawT-yaw)*.14;const d=100,el=.6155;C.position.set(tgt.x+Math.cos(yaw)*Math.cos(el)*d,Math.sin(el)*d,tgt.z+Math.sin(yaw)*Math.cos(el)*d);C.lookAt(tgt.x,0,tgt.z)}
const hemi=new THREE.HemisphereLight(0xfff0d6,0xb08a5a,.8);S.add(hemi);
const moon=new THREE.DirectionalLight(0x8fa8ff,0);moon.position.set(-12,16,-8);S.add(moon);
const sun=new THREE.DirectionalLight(0xffe2b0,.95);sun.position.set(18,16,8);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:90});S.add(sun);
const mats={},M=c=>mats[c]||(mats[c]=new THREE.MeshStandardMaterial({color:c,roughness:.9,flatShading:true}));
const glow={},MG=c=>glow[c]||(glow[c]=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.9}));
const gB=new THREE.BoxGeometry(1,1,1),gP=new THREE.ConeGeometry(.8,.75,4),gC=new THREE.CylinderGeometry(1,1,1,8),gS=new THREE.SphereGeometry(1,12,6),gCone=new THREE.ConeGeometry(1,1,14);
const outer=new THREE.Mesh(new THREE.PlaneGeometry(200,200),M(0xd9b27a));outer.rotation.x=-PI/2;outer.position.y=-.02;outer.receiveShadow=true;S.add(outer);
const GR=new THREE.Group(),T=new THREE.Group();S.add(GR,T);
let yoOv=null;
const yo=(x,z)=>{const a=Math.floor(x+N/2),b=Math.floor(z+N/2);return a<0||b<0||a>=N||b>=N||!TH[a]||TH[a][b]===undefined?0:TH[a][b]-G};
// ---- static geometry batching: every plain box, cylinder, sphere or cone is merged into one vertex-coloured mesh per rebuild (a handful of draw calls instead of thousands)
const FLATMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}),BT={pos:[],nor:[],col:[],idx:[],n:0},TPL=new Map(),newB=()=>({pos:[],nor:[],col:[],idx:[],n:0});
function tpl(g){let t=TPL.get(g);if(!t){t={p:g.attributes.position.array,n:g.attributes.normal.array,i:g.index?g.index.array:null,c:g.attributes.position.count};TPL.set(g,t)}return t}
function addPart(B,g,sx,sy,sz,px,py,pz,rx,ry,rz,hex){const t=tpl(g),cy=Math.cos(ry),sY=Math.sin(ry),cx=Math.cos(rx),sX=Math.sin(rx),cz=Math.cos(rz),sZ=Math.sin(rz),
    r00=cy*cz+sY*sX*sZ,r01=-cy*sZ+sY*sX*cz,r02=sY*cx,r10=cx*sZ,r11=cx*cz,r12=-sX,r20=-sY*cz+cy*sX*sZ,r21=sY*sZ+cy*sX*cz,r22=cy*cx,
    cr=(hex>>16&255)/255,cg=(hex>>8&255)/255,cb=(hex&255)/255,ix=1/(Math.abs(sx)>1e-4?sx:1e-4),iy=1/(Math.abs(sy)>1e-4?sy:1e-4),iz=1/(Math.abs(sz)>1e-4?sz:1e-4),b=B.n;
  for(let k=0;k<t.c;k++){const x=t.p[k*3]*sx,y=t.p[k*3+1]*sy,z=t.p[k*3+2]*sz;B.pos.push(r00*x+r01*y+r02*z+px,r10*x+r11*y+r12*z+py,r20*x+r21*y+r22*z+pz);
    const nx=t.n[k*3]*ix,ny=t.n[k*3+1]*iy,nz=t.n[k*3+2]*iz,X=r00*nx+r01*ny+r02*nz,Y=r10*nx+r11*ny+r12*nz,Z=r20*nx+r21*ny+r22*nz,l=1/(Math.hypot(X,Y,Z)||1);B.nor.push(X*l,Y*l,Z*l);B.col.push(cr,cg,cb)}
  if(t.i)for(let k=0;k<t.i.length;k++)B.idx.push(t.i[k]+b);else for(let k=0;k<t.c;k++)B.idx.push(k+b);B.n+=t.c}
function batchMesh(B){if(!B.n)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(B.col,3));
  g.setIndex(B.n>65535?new THREE.Uint32BufferAttribute(B.idx,1):new THREE.Uint16BufferAttribute(B.idx,1));const m=new THREE.Mesh(g,FLATMAT);m.castShadow=m.receiveShadow=true;return m}
function clearT(){for(const o of T.children.slice()){if(o.userData&&o.userData.merged&&o.geometry)o.geometry.dispose();o.traverse(c=>{if(c.userData&&c.userData.own&&c.geometry)c.geometry.dispose()});T.remove(o)}}
function flushBatch(){const m=batchMesh(BT);if(m){m.userData.merged=true;T.add(m)}BT.pos=[];BT.nor=[];BT.col=[];BT.idx=[];BT.n=0;R.shadowMap.needsUpdate=true}
function box(g,w,h,d,c,x,y,z,ry=0,rx=0,rz=0,m){const yy=y+(yoOv!==null?yoOv:yo(x,z));
  if(m){const o=new THREE.Mesh(g,m);o.scale.set(w,h,d);o.position.set(x,yy,z);o.rotation.order='YXZ';o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;T.add(o);return o}
  addPart(BT,g,w,h,d,x,yy,z,rx,ry,rz,c);return null}
const WOOD=0x6a4628,WOOD2=0x8a6a40;
const kind=[],lvl=[],dmg=[];
const K=(x,z)=>x<0||z<0||x>=N||z>=N?0:kind[x][z];
const count=()=>{let c=0;for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(kind[x]&&kind[x][z])c+=kind[x][z]==='w'?lvl[x][z]+1:1;return c};
function hash(x,z){return(((x*73856093)^(z*19349663)^(seed*83492791))>>>0)%1000/1000}
const gtype=[],palm=[],ter=[],TH=[],FD=[],dunes=[],dune=[];let shore=[],pens=[],groundMesh=null,gmatG=null;const groundShaders={full:null,lite:null};
const LV=1.2,ROCKC=new THREE.Color(0xc4a470);
// dune stamps: @ = sand mound tile. Rotated and flipped at placement. Up to 3x3 and odd shapes.
const DSTAMPS=[["@"],["@@"],["@@@"],["@@","@@"],["@@@","@@@"],["@@@","@@@","@@@"],["@@@","-@@","--@"],["@@-","-@@","--@"],["@--","@@@"],["-@-","@@@","-@-"],["@@-","-@@"],["@-@","@@@"],["@@@","@--","@--"],["@@","@-","@@"],["@@@","@-@"]];
const hl=[],mesa=[],dcl=[],tribeAt=new Map();let HG=null;const S6=LOWDEV?4:6,NS6=N*S6,NV=N*S6+1;
function hgAt(x,z){const u=Math.max(0,Math.min(NS6,(x+N/2)*S6)),v=Math.max(0,Math.min(NS6,(z+N/2)*S6)),i=Math.min(NS6-1,Math.floor(u)),j=Math.min(NS6-1,Math.floor(v)),fu=u-i,fv=v-j;
  return(HG[j*NV+i]*(1-fu)+HG[j*NV+i+1]*fu)*(1-fv)+(HG[(j+1)*NV+i]*(1-fu)+HG[(j+1)*NV+i+1]*fu)*fv}
// click picking: march the view ray down onto the heightfield (the ground mesh has too many triangles to raycast on every mouse move)
function terrainHit(r){const p=window.MannaLocationWFC.pickWorld(r.origin,r.direction,whAt,(CURSITE.wfc?.size||40)*2);return p?new THREE.Vector3(p.x,p.y,p.z):null}
// pick: unproject a mouse position onto the heightfield (near-plane origin so tall peaks cannot trap the march)
function pickAt(cx,cy){if(!HOST)return null;const r=R.domElement.getBoundingClientRect();if(!r.width||!r.height)return null;
 C.updateMatrixWorld(true);
 const ndx=(cx-r.left)/r.width*2-1,ndy=-((cy-r.top)/r.height*2-1);
 const o=new THREE.Vector3(ndx,ndy,-1).unproject(C),d=new THREE.Vector3();C.getWorldDirection(d);
 const h=terrainHit({origin:o,direction:d});return h?{x:h.x,z:h.z}:null}
const camGet=()=>({yaw:yawT,zoom,tgt:{x:tgt.x,z:tgt.z}});
const camSet=s=>{if(!s)return;yaw=yawT=s.yaw||PI/4;zoom=s.zoom||.85;tgt.x=s.tgt?.x||0;tgt.z=s.tgt?.z??.5;proj()};
function stampCells(pat,rot,flip){let cs=[];pat.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='@')cs.push([c,r])});
  for(let i=0;i<rot;i++)cs=cs.map(([c,r])=>[-r,c]);if(flip)cs=cs.map(([c,r])=>[-c,r]);
  const mx=Math.min(...cs.map(a=>a[0])),mz=Math.min(...cs.map(a=>a[1]));return cs.map(([c,r])=>[c-mx,r-mz])}
// smooth ground height under a creature: bilinear between tile centres
function gyAt(x,z){return hgAt(x,z)}
// creatures cannot climb a cliff (2 or more levels between neighbouring tiles)
const cl=(x0,z0,x1,z1)=>{const a=cellOf(x0),b=cellOf(z0),c=cellOf(x1),d=cellOf(z1);if(a<0||b<0||c<0||d<0||a>=N||b>=N||c>=N||d>=N)return true;return Math.abs(ter[a][b]-ter[c][d])<2};
const isPalm=(x,z)=>!!palm[x]&&!!palm[x][z];
const isRock=(x,z)=>{const h=hash(x,z);return h>=.12&&h<.2&&gtype[x]&&gtype[x][z]===0&&dune[x][z]<0};
const TB={x0:12,z0:15,w:8,l:3}; // tabernacle: 8x3 reserved tiles (fence ring round a 6x1 interior), long side along x
function gen(){
  while(GR.children.length)GR.remove(GR.children[0]);tcache=new Map();scache=new Map();felled=new Set();mined=new Set();inv={wood:8,stone:10};
  const r=rng(seed*7+3),mid=N/2,ring=new Set();
  for(let x=0;x<N;x++){kind[x]=[];lvl[x]=[];dmg[x]=[];gtype[x]=[];palm[x]=[];for(let z=0;z<N;z++){kind[x][z]=0;lvl[x][z]=0;dmg[x][z]=0;gtype[x][z]=0;palm[x][z]=false}}
  // Exodus 40:17: the tabernacle is not raised until Year 2 · Nisan · day 1 at Sinai
  if(SHOW_TABER)for(let x=TB.x0;x<TB.x0+TB.w;x++)for(let z=TB.z0;z<TB.z0+TB.l;z++)kind[x][z]='T';
  // ---- water / grass / palms from the real world grid --------------------
  PD=false;pr=0;ox=-99;oz=-99;OSET=new Set();
  for(let x=0;x<N;x++)for(let z=0;z<N;z++){const b=bioAt(x,z);
    if(b==="S"||b==="s"){gtype[x][z]=2;kind[x][z]="W"}
    else if(b==="O"){gtype[x][z]=1;OSET.add(x+","+z);
      const d0=Math.hypot(x-mid,z-mid);
      if(d0>=8&&d0<15&&(!PD||Math.abs(d0-11)<Math.abs(Math.hypot(ox-mid,oz-mid)-11))){PD=true;ox=x;oz=z}}
    else if(b==="G"&&!kind[x][z])gtype[x][z]=1;
    else if(b==="C"&&!kind[x][z]&&hash(x+3,z+7)<.5)gtype[x][z]=1}
  if(!PD&&OSET.size){ // oasis under the camp: push the spring pool out to the ring road
    const an=hash(3,7)*2*PI;ox=Math.max(2,Math.min(N-3,Math.round(15.5+Math.cos(an)*10.5)));
    oz=Math.max(2,Math.min(N-3,Math.round(16+Math.sin(an)*10.5)));PD=true}
  if(PD){pr=1.8;
    for(let x=0;x<N;x++)for(let z=0;z<N;z++){const d=Math.hypot(x-ox,z-oz);
      if(d<pr){gtype[x][z]=2;kind[x][z]="W"}else if(d<pr+1.8&&!kind[x][z])gtype[x][z]=1}}

  // ---- hills & mesas from the real world grid ----------------------------
  const tp=[r()*9,r()*9,r()*9,r()*9];
  for(let x=0;x<N;x++){ter[x]=[];hl[x]=[];mesa[x]=[];for(let z=0;z<N;z++){
    const f=.5+.25*Math.sin(x*.21+tp[0])*Math.cos(z*.17+tp[1])+.2*Math.sin((x+z)*.13+tp[2])+.1*Math.sin(x*.4+tp[3])*Math.sin(z*.35+tp[0]);
    const b=bioAt(x,z);let L=f>.8?2:f>.62?1:0,ms=false;
    if(b==="H")L=hash(x+1,z+2)<.3?2:1;
    else if(b==="M"){ms=true;L=0}
    else if(b==="G"||b==="C")L=f>.8?1:0;
    else if(b==="O"||b==="B"||b==="K"||b==="s"||b==="S")L=0;
    const manual=manualTileLevel(x,z);if(manual!==null){L=manual;ms=false}
    if(Math.hypot(x-mid,z-mid)<9||(PD&&Math.hypot(x-ox,z-oz)<pr+3.5)||kind[x][z]){L=0;ms=false}
    hl[x][z]=L;mesa[x][z]=ms;ter[x][z]=ms?Math.min(3,L+2):L}}
  // pens: fenced 3x2 bedding areas for the flocks (reserved tiles; gate faces the map centre)
  pens=[];
  for(let n=0;SHOW_TAB&&n<500&&pens.length<4;n++){const x0=2+Math.floor(r()*(N-7)),z0=2+Math.floor(r()*(N-6)),cx=W(x0+1),cz=W(z0)+.5,sgn=cz>0?-1:1;
    if(Math.hypot(cx,cz)<8||Math.hypot(x0+1-10,z0+.5-16)<6||pens.some(p=>Math.hypot(p.cx-cx,p.cz-cz)<6))continue;
    let ok=true;for(let i=0;i<3&&ok;i++)for(let j=0;j<2;j++){if(kind[x0+i][z0+j]||gtype[x0+i][z0+j]===2||ter[x0+i][z0+j]!==0){ok=false;break}}
    const gz0=sgn<0?z0-1:z0+2;for(const dz of[0,1])for(const dx of[-1,0,1]){const x=x0+1+dx,z=gz0+(sgn<0?-dz:dz);if(z<0||z>=N||kind[x][z]||gtype[x][z]===2||ter[x][z]!==0)ok=false}
    for(let i=-1;i<=3&&ok;i++)for(let j=-1;j<=2;j++){const x=x0+i,z=z0+j;if(x<0||z<0||x>=N||z>=N||ter[x][z]!==0||hl[x][z]!==0){ok=false;break}}
    if(!ok)continue;
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)kind[x0+i][z0+j]='P';
    pens.push({x0,z0,cx,cz,sgn})}
  shore=[];for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(!kind[x][z]&&gtype[x][z]!==2&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>gtype[x+a]&&gtype[x+a][z+b]===2))shore.push([x,z]);
  for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(!kind[x][z])palm[x][z]=(hash(x,z)<.04&&gtype[x][z]===0)||(ring.has(x+","+z)&&hash(x+71,z+13)<.4)||(OSET.has(x+","+z)&&hash(x+71,z+13)<.55);
  // dune groups: stamps placed on free flat sand
  dunes.length=0;for(let x=0;x<N;x++){dune[x]=[];for(let z=0;z<N;z++)dune[x][z]=-1}
  for(let n=0;n<300&&dunes.length<34;n++){const pat=DSTAMPS[Math.floor(Math.pow(r(),1.1)*DSTAMPS.length)],cs=stampCells(pat,Math.floor(r()*4),r()<.5),x0=1+Math.floor(r()*(N-5)),z0=1+Math.floor(r()*(N-5));
    if(cs.some(([c,rr])=>{const x=x0+c,z=z0+rr;return x>=N||z>=N||kind[x][z]||gtype[x][z]!==0||(bioAt(x,z)!=='K'&&r()>.3)||palm[x][z]||dune[x][z]>=0||ter[x][z]!==ter[x0+cs[0][0]][z0+cs[0][1]]||Math.hypot(x-mid,z-mid)<10}))continue;
    const id=dunes.length;cs.forEach(([c,rr])=>dune[x0+c][z0+rr]=id);dunes.push({id,cells:cs.map(([c,rr])=>[x0+c,z0+rr])})}
  // dunes that butt up against cliff bases (sand drifted against the rock), any stamp shape
  const cb=[];for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(!kind[x][z]&&gtype[x][z]===0&&!palm[x][z]&&dune[x][z]<0&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>x+a>=0&&z+b>=0&&x+a<N&&z+b<N&&ter[x+a][z+b]-ter[x][z]>=2))cb.push([x,z]);
  for(const[bx,bz]of cb){if(r()>.5||dune[bx][bz]>=0)continue;
    const pat=DSTAMPS[Math.floor(r()*8)],cs=stampCells(pat,Math.floor(r()*4),r()<.5),k=cs[Math.floor(r()*cs.length)],x0=bx-k[0],z0=bz-k[1];
    if(cs.some(([c,rr])=>{const x=x0+c,z=z0+rr;return x<0||z<0||x>=N||z>=N||kind[x][z]||gtype[x][z]!==0||palm[x][z]||dune[x][z]>=0||ter[x][z]!==ter[bx][bz]||Math.hypot(x-mid,z-mid)<10}))continue;
    const id=dunes.length;cs.forEach(([c,rr])=>dune[x0+c][z0+rr]=id);dunes.push({id,cells:cs.map(([c,rr])=>[x0+c,z0+rr])})}
  for(let x=0;x<N;x++){dcl[x]=[];for(let z=0;z<N;z++){dcl[x][z]=null;if(dune[x][z]>=0)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+a,nz=z+b;if(nx>=0&&nz>=0&&nx<N&&nz<N&&ter[nx][nz]-ter[x][z]>=2){dcl[x][z]=[a,b];break}}}}
  // smooth the hill field (no cliffs in it) so hills and valleys flow; flat zones stay flat
  const tf=[],fixd=(x,z)=>kind[x][z]||Math.hypot(x-mid,z-mid)<9||(PD&&Math.hypot(x-ox,z-oz)<pr+3.5);
  for(let x=0;x<N;x++){tf[x]=[];for(let z=0;z<N;z++)tf[x][z]=hl[x][z]}
  for(let it=0;it<4;it++){const nf=tf.map(a=>a.slice());
    for(let x=0;x<N;x++)for(let z=0;z<N;z++){if(fixd(x,z))continue;let s=tf[x][z]*2,w=2;
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){if(!i&&!j)continue;const a=x+i,b=z+j;if(a>=0&&b>=0&&a<N&&b<N){s+=tf[a][b];w++}}nf[x][z]=s/w}
    for(let x=0;x<N;x++)for(let z=0;z<N;z++)tf[x][z]=nf[x][z]}
  const tones=[0xe6c590,0xdfbb84,0xe9ca98],greens=[0x8fbf5f,0x84b455],blues=[0x4a9ab8,0x5aa6c2],TCo=[],TH0=[];
  for(let x=0;x<N;x++){TCo[x]=[];TH0[x]=[];TH[x]=[];for(let z=0;z<N;z++){const g=gtype[x][z],hh=hash(x+3,z+9);
    TCo[x][z]=new THREE.Color(kind[x][z]==='T'?0xf0dcae:kind[x][z]==='P'?0xd8c08a:g===2?blues[hh<.5?0:1]:g===1?greens[hh<.5?0:1]:tones[Math.floor(hh*3)]);
    TH0[x][z]=g===2?G-.06:G+tf[x][z]*LV;if((tf[x][z]>.01||mesa[x][z])&&g!==2)TCo[x][z].lerp(ROCKC,.14*tf[x][z]+(mesa[x][z]?.2:0))}}
  // ---- ground = fine heightfield (6 samples a tile). Hills: smooth interpolation of tile heights. Mesas: a blurred mask of the mesa tiles passed through a steep smoothstep,
  //      which gives a cliff with ROUNDED corners (convex corners cut in, concave corners filled in) instead of square ones.
  HG=new Float32Array(NV*NV);
  const Phi=t=>1/(1+Math.exp(-1.702*t)),SIG=.42,JUMP=2*LV,cosi=u=>u*u*(3-2*u),sm=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)},ci=a=>Math.max(0,Math.min(N-1,a));
  const tileV=(arr,x,z)=>{const u=x+N/2-.5,v=z+N/2-.5,i=Math.floor(u),j=Math.floor(v),fu=cosi(u-i),fv=cosi(v-j);return(arr[ci(i)][ci(j)]*(1-fu)+arr[ci(i+1)][ci(j)]*fu)*(1-fv)+(arr[ci(i)][ci(j+1)]*(1-fu)+arr[ci(i+1)][ci(j+1)]*fu)*fv};
  const mesaMask=(x,z)=>{const a=Math.floor(x+N/2),b=Math.floor(z+N/2);let m=0;
    for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){if(!mesa[ci(i)][ci(j)])continue;const x0=i-N/2,z0=j-N/2;m+=(Phi((x0+1-x)/SIG)-Phi((x0-x)/SIG))*(Phi((z0+1-z)/SIG)-Phi((z0-z)/SIG))}return m};
  for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const x=ix/S6-N/2,z=iz/S6-N/2;HG[iz*NV+ix]=tileV(TH0,x,z)+JUMP*sm(.36,.64,mesaMask(x,z))}
  // ---- dunes as part of the ground: each stamp group is a rounded mound (blurred mask of its tiles) with a gentle windward slope and a steeper lee (slip) face
  const DWX=Math.cos(.7),DWZ=Math.sin(.7),DHV=new Float32Array(NV*NV);
  for(const dn of dunes){let cxm=0,czm=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const[a,b]of dn.cells){cxm+=a+.5-N/2;czm+=b+.5-N/2;x0=Math.min(x0,a);x1=Math.max(x1,a);z0=Math.min(z0,b);z1=Math.max(z1,b)}
    cxm/=dn.cells.length;czm/=dn.cells.length;const Hd=Math.min(.6,.22+.045*dn.cells.length),Rd=1+Math.sqrt(dn.cells.length)*.8,
      ix0=Math.max(0,Math.floor((x0-1)*S6)),ix1=Math.min(NS6,Math.ceil((x1+2)*S6)),iz0=Math.max(0,Math.floor((z0-1)*S6)),iz1=Math.min(NS6,Math.ceil((z1+2)*S6));
    for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++){const x=ix/S6-N/2,z=iz/S6-N/2;let m=0;
      for(const[a,b]of dn.cells){const xa=a-N/2,za=b-N/2;m+=(dcl[a][b]?1.35:1)*(Phi((xa+1-x)/.3)-Phi((xa-x)/.3))*(Phi((za+1-z)/.3)-Phi((za-z)/.3))}
      if(m<.02)continue;const tt=sm(-.45,.45,((x-cxm)*DWX+(z-czm)*DWZ)/Rd),hh=Hd*(sm(.15,.95,m)*(1-tt)+sm(.32,.85,m)*tt);DHV[iz*NV+ix]=Math.max(DHV[iz*NV+ix],hh)}}
  for(let k=0;k<DHV.length;k++)HG[k]+=DHV[k];
  if(CURSITE.wfc)for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){
    const x=ix/S6-N/2,z=iz/S6-N/2,q=sharedSample(x,z);
    if(q)HG[iz*NV+ix]=q.wet?G-.06:G+LV*q.relief;
  }
  for(let x=0;x<N;x++){FD[x]=[];for(let z=0;z<N;z++){TH[x][z]=HG[(z*S6+S6/2)*NV+x*S6+S6/2];let mn=1e9;
    for(const[a,b]of[[1,1],[5,1],[1,5],[5,5],[3,1],[1,3],[5,3],[3,5]].map(([p,q])=>[Math.round(p*S6/6),Math.round(q*S6/6)]))mn=Math.min(mn,HG[(z*S6+b)*NV+x*S6+a]);FD[x][z]=Math.max(0,TH[x][z]-mn)}}
  // vertex colours: smooth blend of tile colours (sand, grass, pond...), steep slopes turn sandstone, concave cliff feet darken (scree / ambient shade), convex lips lighten
  const hx=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],RKS=[0xd2b27a,0xc2975e,0xb88e58,0xa87a4c,0xc9a76e].map(hx),hS=1/S6,
    hAt=(ix,iz)=>HG[Math.max(0,Math.min(NV-1,iz))*NV+Math.max(0,Math.min(NV-1,ix))];
  const pos=new Float32Array(NV*NV*3),cols=new Float32Array(NV*NV*3);
  for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const k=iz*NV+ix,x=ix*hS-N/2,z=iz*hS-N/2,h=HG[k];pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;
    const u=x+N/2-.5,v=z+N/2-.5,i=Math.floor(u),j=Math.floor(v),fu=cosi(u-i),fv=cosi(v-j);let r2=0,g2=0,b2=0;
    for(const[a,c,w]of[[i,j,(1-fu)*(1-fv)],[i+1,j,fu*(1-fv)],[i,j+1,(1-fu)*fv],[i+1,j+1,fu*fv]]){const q=TCo[ci(a)][ci(c)];r2+=q.r*w;g2+=q.g*w;b2+=q.b*w}
    const gx=(hAt(ix+1,iz)-hAt(ix-1,iz))/(2*hS),gz=(hAt(ix,iz+1)-hAt(ix,iz-1))/(2*hS),slope=1-1/Math.sqrt(1+gx*gx+gz*gz),rm=sm(.1,.4,slope),rc=RKS[Math.floor(hash(ix>>1,iz>>1)*4.99)],
      ao=(hAt(ix+1,iz)+hAt(ix-1,iz)+hAt(ix,iz+1)+hAt(ix,iz-1))/4-h,sh=1-Math.max(0,Math.min(.3,ao*16))+Math.max(0,Math.min(.07,-ao*10)),mr=Math.max(rm,.2*Math.max(0,Math.min(1,ao*12))),dv=DHV[k],dW=sm(.02,.12,dv),dhs=gx*DWX+gz*DWZ,dsh=1-dW*Math.max(0,Math.min(.3,-dhs*.6))+dW*Math.max(0,Math.min(.08,dhs*.25))+dW*.08*Math.min(1,dv/.5);
    cols[k*3]=Math.min(1,(r2+(rc[0]-r2)*mr)*sh*dsh);cols[k*3+1]=Math.min(1,(g2+(rc[1]-g2)*mr)*sh*dsh);cols[k*3+2]=Math.min(1,(b2+(rc[2]-b2)*mr)*sh*dsh)}
  const idx=new Uint32Array(NS6*NS6*6);let ii=0;
  for(let iz=0;iz<NS6;iz++)for(let ix=0;ix<NS6;ix++){const a=iz*NV+ix,b=a+1,c=a+NV,d=c+1;idx[ii++]=a;idx[ii++]=c;idx[ii++]=b;idx[ii++]=b;idx[ii++]=c;idx[ii++]=d}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));gg.setIndex(new THREE.Uint32BufferAttribute(idx,1));gg.computeVertexNormals();
  const gmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:false});gmatG=gmat;
  // fragment detail: sand ripples and grain on flat ground, sandstone strata and eroded streaks on steep faces (all procedural, world space)
  const gFull=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}\nfloat cellD(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.0,d2=8.0;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(h21(i+g),h21(i+g+vec2(37.0,17.0)));vec2 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}}return sqrt(d2)-sqrt(d1);}')
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat slp=1.0-clamp(normalize(vWN).y,0.0,1.0);float flatW=1.0-smoothstep(0.10,0.38,slp);\nfloat rp=sin((vWP.x*0.85+vWP.z*0.53)*15.0+vWP.y*14.0+vn(vWP.xz*1.6)*5.5)*0.5+0.5;\nfloat rmask=1.0-smoothstep(0.58,0.70,vn(vWP.xz*0.13+vec2(7.3,2.1)));\nfloat gW=smoothstep(0.03,0.12,diffuseColor.g-diffuseColor.r);\nfloat rm2=max(rmask,gW);\nfloat rip=mix(1.0,mix(mix(0.925,0.80,gW),mix(1.035,1.10,gW),rp*rp),rm2)*mix(0.97,1.03,vn(vWP.xz*0.3));\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,1.06,0.82),rp*rp*gW*0.55*flatW);\nfloat grain=mix(0.985,0.955+0.09*h21(floor(vWP.xz*70.0)),0.35+0.65*rm2);\nfloat st=sin(vWP.y*30.0+vn(vec2((vWP.x+vWP.z)*2.5,vWP.y*5.0))*3.0)*0.5+0.5;\nfloat streak=vn(vec2((vWP.x+vWP.z)*6.0,vWP.y*1.5));\nfloat rock=mix(0.80,1.07,st)*mix(0.86,1.04,streak);\nfloat cm=smoothstep(0.60,0.70,vn(vWP.xz*0.07+vec2(31.0,17.0)))*(1.0-gW);\nfloat cr=1.0;if(cm>0.01){cr=smoothstep(0.0,0.07,cellD(vWP.xz*3.2));}\nfloat crk=mix(1.0,mix(0.58,1.0,cr)*0.97,cm);\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,0.95,0.86),cm*flatW);\ndiffuseColor.rgb*=mix(rock,rip*grain*crk,flatW);')};
  const gLite=sh=>{gFull(sh);sh.fragmentShader=sh.fragmentShader.replace(/float cm=[^\n]*/,'float cm=0.0;').replace(/float cr=[^\n]*/,'float cr=1.0;').replace(/float grain=[^\n]*/,'float grain=1.0;')};groundShaders.full=gFull;groundShaders.lite=gLite;gmat.onBeforeCompile=TIERS[tier].lite?gLite:gFull;
  const gm=new THREE.Mesh(gg,gmat);
  // Standalone terrain only. The shared five-by-five mesh owns the entire
  // parcel in edit mode, so a centre-grid apron would overlap it and z-fight.
  if(!CURSITE.wfc){const sp=[],sc2=[],c0=hx(0xb89a62),WT=G-.06,OUT=52,put=(v,c)=>{sp.push(v[0],v[1],v[2]);sc2.push(c[0],c[1],c[2])},
    quad=(A,B,Cc,D,col)=>{put(A,col);put(B,col);put(Cc,col);put(Cc,col);put(B,col);put(D,col)},
    seg=(h1,px,pz,h2,qx,qz)=>{for(const[a,b,c]of[[px,h1,pz],[px,-.05,pz],[qx,h2,qz],[qx,h2,qz],[px,-.05,pz],[qx,-.05,qz]])put([a,b,c],c0)},
    apron=(px,pz,qx,qz,wx,wz,ux,uz)=>{const c1=hx(hash(Math.round(px*7+pz*3),4)<.5?0x4a9ab8:0x5aa6c2);
      quad([px,WT,pz],[qx,WT,qz],[ux,WT,uz],[wx,WT,wz],c1);          // horizontal apron outwards
      quad([px,WT,pz],[px,-.05,pz],[qx,WT,qz],[qx,-.05,qz],c1);      // blue drop at the map edge
      quad([wx,WT,wz],[wx,-.05,wz],[ux,WT,uz],[ux,-.05,uz],c1)},     // blue drop at the outer edge
    wetT=(tx,tz)=>gtype[Math.max(0,Math.min(N-1,tx))][Math.max(0,Math.min(N-1,tz))]===2;
   for(let t2=0;t2<NS6;t2++){const a=t2*hS-N/2,b=a+hS,ti=Math.floor(t2/S6);
    if(wetT(ti,0))apron(a,-N/2,b,-N/2,a,-N/2-OUT,b,-N/2-OUT);else seg(hAt(t2,0),a,-N/2,hAt(t2+1,0),b,-N/2);
    if(wetT(ti,N-1))apron(a,N/2,b,N/2,a,N/2+OUT,b,N/2+OUT);else seg(hAt(t2,NS6),a,N/2,hAt(t2+1,NS6),b,N/2);
    if(wetT(0,ti))apron(-N/2,a,-N/2,b,-N/2-OUT,a,-N/2-OUT,b);else seg(hAt(0,t2),-N/2,a,hAt(0,t2+1),-N/2,b);
    if(wetT(N-1,ti))apron(N/2,a,N/2,b,N/2+OUT,a,N/2+OUT,b);else seg(hAt(NS6,t2),N/2,a,hAt(NS6,t2+1),N/2,b)}
   const sgg=new THREE.BufferGeometry();sgg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sgg.setAttribute('color',new THREE.Float32BufferAttribute(sc2,3));sgg.computeVertexNormals();
   GR.add(new THREE.Mesh(sgg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide})))}
  groundMesh=gm;gm.receiveShadow=true;gm.castShadow=true;if(!CURSITE.wfc)GR.add(gm);
  // tent count follows the size of the population (site capacity): up to 1000 tents filling the central pane
  const nT=SHOW_TAB?Math.max(8,Math.min(1000,Math.round((CURSITE.capacity||60000)/2600))):0;
  M3NT={want:nT,placed:0};
  const tentAt=(x,z)=>{if(x>=1&&z>=1&&x<N-1&&z<N-1&&!kind[x][z]&&!palm[x][z]&&gtype[x][z]===0&&dune[x][z]<0){kind[x][z]='t';lvl[x][z]=1;M3NT.placed++;return 1}return 0};
  if(SHOW_TAB){
    // tents fan out along tribe spokes: dense near the court, thinning with radius; vast camps widen the wedges and fill the pane
    const SPOKES=12,RM=14.6,big=nT>140,vast=nT>420;
    const half=(PI/SPOKES)*(big?1.12:.9),step=vast?.78:big?.95:1.05;
    for(let s=0;s<SPOKES&&M3NT.placed<nT;s++){const base=s/SPOKES*2*PI+hash(s,3)*.22;
      for(let rr=6.6;rr<RM&&M3NT.placed<nT;rr+=step){
        const pOut=1-Math.min(1,(rr-6.6)/(RM-6.6))*(vast?.12:big?.4:.78); // further out: fewer tents (unless the camp is vast)
        const m=big?Math.max(1,Math.round(2*rr*half*(vast?.95:.8))):1;
        for(let j=0;j<m&&M3NT.placed<nT;j++){
          const an=base+(m===1?(hash(s,Math.round(rr*7))-.5)*.26:((m===1?0:j/(m-1))*2*half)-half)+(hash(s*7+j,Math.round(rr*9))-.5)*.22;
          const rj=rr+(hash(Math.round(rr*9),s*3+j)-.5)*(vast?.5:.8);
          const x=Math.round(15.5+Math.cos(an)*rj),z=Math.round(16+Math.sin(an)*rj);
          if(hash(s*31+Math.round(rr*10)+j,7)>pOut)continue;
          tentAt(x,z)}}}
    // vast camps: fill every remaining tile of the central pane, nearest first
    if(M3NT.placed<nT){const order=[];
      for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++)order.push([x,z,Math.hypot(x-15.5,z-16)+hash(x*3+z,5)*3]);
      order.sort((a,b)=>a[2]-b[2]);
      for(const o of order){if(M3NT.placed>=nT)break;tentAt(o[0],o[1])}}
    [[20,12,2],[11,20,1]].forEach(([x,z,l])=>{if(!kind[x][z]&&!palm[x][z]&&gtype[x][z]===0&&dune[x][z]<0){kind[x][z]='g';lvl[x][z]=l}});
  }else{
    // battle / practice sites: two hosts facing each other across the plain
    const host=(cx,cz,n,lv)=>{let placed=0;
      for(let ring2=0;ring2<5&&placed<n;ring2++){const rr=1.2+ring2*1.15,cn=Math.max(4,Math.round(2*PI*rr/2));
        for(let i=0;i<cn&&placed<n;i++){const an=i/cn*2*PI+ring2,x=Math.round(cx+Math.cos(an)*rr),z=Math.round(cz+Math.sin(an)*rr);
          if(tentAt(x,z)){lvl[x][z]=lv;placed++}}}};
    host(10,20,Math.max(6,Math.min(16,Math.round((CURSITE.capacity||60000)/6000))),1);
    host(22,12,Math.max(5,Math.min(13,Math.round((CURSITE.capacity||60000)/8000))),2);
  }
  say("Neighbouring grids are drawn around the camp. Pan north to find Mount Sinai (G hides the grid marks).");
  tgt.x=0;tgt.z=.5;resetRaids();spawnFlocks();buildWorld();makePillars();build();
}
let outRes=[],tcache=new Map(),scache=new Map(),felled=new Set(),mined=new Set(),inv={wood:8,stone:10},smoke=[],tabLabel=null,flags=[],fireList=[];
const lw=(cx,cz,d,lx,lz)=>[cx+lx*D4[d][1]+lz*D4[d][0],cz-lx*D4[d][0]+lz*D4[d][1]];
function lb(w,h,dd,c,cx,cz,d,lx,y,lz,rx=0,rz=0,m){const[p,q]=lw(cx,cz,d,lx,lz);return box(gB,w,h,dd,c,p,y,q,d*PI/2,rx,rz,m)}
// ---- graph grammar: nodes are pieces, rules rewrite the camp graph until nothing matches
function grammar(nodes){
  const log={},dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z));
  const occ=(x,z)=>x<0||z<0||x>=N||z>=N||!!K(x,z)||nodes.some(n=>n.x===x&&n.z===z);
  const near=(a,t,d)=>nodes.filter(n=>n!==a&&n.t===t&&dist(a,n)<=d);
  const rules=[
   ['clan-chief',()=>{let hit=0;const seen=new Set();
     for(const a of nodes.filter(n=>n.t==='tent')){if(seen.has(a))continue;const comp=[a],st=[a];seen.add(a);
       while(st.length){const c=st.pop();for(const n of near(c,'tent',1))if(!seen.has(n)){seen.add(n);comp.push(n);st.push(n)}}
       if(comp.length>=3&&!comp.some(n=>n.role)){comp.sort((u,v)=>near(v,'tent',1).length-near(u,'tent',1).length)[0].role='chief';hit++}}
     return hit}],
   ['hearth',()=>{let hit=0;
     for(const a of nodes.filter(n=>n.t==='tent')){const g=near(a,'tent',2).concat(a);
       if(g.length<2||nodes.some(n=>n.t==='fire'&&dist(n,a)<=2))continue;
       const mx=Math.round(g.reduce((s,n)=>s+n.x,0)/g.length),mz=Math.round(g.reduce((s,n)=>s+n.z,0)/g.length);
       let best=null,bd=99;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const x=mx+i,z=mz+j,k=Math.abs(i)+Math.abs(j);if(!occ(x,z)&&k<bd){bd=k;best={x,z}}}
       if(best){nodes.push({t:'fire',x:best.x,z:best.z});hit++}}
     return hit}],
   ['council-ring',()=>nodes.filter(n=>n.t==='fire'&&!n.role&&near(n,'tent',2).length>=3&&(n.role='ring')).length],
   ['sheepfold',()=>{let hit=0;
     for(const a of nodes.filter(n=>n.t==='tent'&&!n.fold&&near(n,'wall',1).length)){
       const w=near(a,'wall',1)[0];let spot=null;
       for(let i=-1;i<=1&&!spot;i++)for(let j=-1;j<=1;j++){const x=a.x+i,z=a.z+j;if(!occ(x,z)&&dist({x,z},w)<=1){spot={x,z};break}}
       a.fold=1;if(spot){nodes.push({t:'fold',x:spot.x,z:spot.z});hit++}}
     return hit}],
   ['gatehouse',()=>nodes.filter(n=>n.t==='tower'&&!n.role&&near(n,'wall',1).length>=2&&(n.role='gate')).length],
   ['signal-beacon',()=>nodes.filter(n=>n.t==='tower'&&!n.role&&n.n>=2&&!near(n,'wall',2).length&&!near(n,'tower',2).length&&(n.role='beacon')).length]
  ];
  for(let i=0;i<8;i++){let any=0;for(const[nm,fn]of rules){const h=fn();if(h){log[nm]=(log[nm]||0)+h;any=1}}if(!any)break}
  return log}
function build(){
  clearT();
  const r=rng(seed*17+count());
  // ---- WFC for tents: door direction + goat-hair shade
  const ts=[];
  // tents keep their resolved door/colour unless something changed in the 3x3 around them
  const sg=(x,z)=>{let s="";for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)s+=K(x+i,z+j)||"-";return s};
  for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(K(x,z)==='t'){const d=[0,1,2,3].filter(d=>!K(x+D4[d][0],z+D4[d][1])),s=sg(x,z),c=tcache.get(x+","+z),t={x,z,sig:s,dirs:d.length?d:[0,1,2,3],cols:[0,1,2,3]};
    if(c&&c.sig===s){t.d=c.d;t.c=c.c}ts.push(t)}
  for(const p of ts)if(p.d!==undefined)for(const n of ts)if(n.d===undefined&&Math.abs(n.x-p.x)<=1&&Math.abs(n.z-p.z)<=1&&n.cols.length>1)n.cols=n.cols.filter(c=>c!==p.c);
  const open=ts.filter(t=>t.d===undefined);
  while(open.length){
    let b=null,be=1e9;for(const t of open){const e=t.dirs.length*t.cols.length+r()*.1;if(e<be){be=e;b=t}}
    b.d=b.dirs[Math.floor(r()*b.dirs.length)];b.c=b.cols[Math.floor(r()*b.cols.length)];
    open.splice(open.indexOf(b),1);
    for(const n of open)if(Math.abs(n.x-b.x)<=1&&Math.abs(n.z-b.z)<=1&&n.cols.length>1)n.cols=n.cols.filter(c=>c!==b.c);
    const [dx,dz]=D4[b.d],o=open.find(t=>t.x===b.x+dx*2&&t.z===b.z+dz*2);
    if(o&&o.dirs.includes((b.d+2)%4))o.dirs=[(b.d+2)%4];
    for(const n of open){const ex=n.x-b.x,ez=n.z-b.z;if(Math.abs(ex)+Math.abs(ez)===1&&ex*dx+ez*dz===0&&n.dirs.includes(b.d))n.dirs=[b.d]} // side-by-side tents face the same way so they can join
  }
  tcache=new Map(ts.map(t=>[t.x+","+t.z,{d:t.d,c:t.c,sig:t.sig}]));
  // ---- merge touching tents into one large tent (max 2x3 tiles)
  const tk=new Map(ts.map(t=>[t.x+","+t.z,t])),used=new Set();
  for(const a of ts){if(used.has(a))continue;
    for(const[w,l]of[[2,3],[3,2],[2,2],[1,3],[3,1],[2,1],[1,2],[1,1]]){const cells=[];let ok=true;
      for(let i=0;i<w&&ok;i++)for(let j=0;j<l;j++){const c=tk.get((a.x+i)+","+(a.z+j));if(!c||used.has(c)||ter[c.x][c.z]!==ter[a.x][a.z]||Math.abs(TH[c.x][c.z]-TH[a.x][a.z])>.3){ok=false;break}cells.push(c)}
      if(ok){const g={cells,w,l};cells.forEach(c=>{used.add(c);c.g=g});
        const okd=d=>cells.every(c=>{const nx=c.x+D4[d][0],nz=c.z+D4[d][1];return cells.some(q=>q.x===nx&&q.z===nz)||!K(nx,nz)});
        const gd=[a.d,0,1,2,3].find(okd);g.d=gd===undefined?a.d:gd;cells.forEach(c=>{c.d=g.d;c.c=a.c});break}}}
  // ---- build the camp graph, then let the grammar rewrite it
  const nodes=[],face=new Map();
  for(const t of ts){nodes.push({t:'tent',x:t.x,z:t.z,d:t.d,c:t.c,sz:lvl[t.x][t.z]||1,g:t.g});
    const [dx,dz]=D4[t.d],x=t.x+dx,z=t.z+dz;if(x>=0&&z>=0&&x<N&&z<N&&!K(x,z))face.set(x+","+z,(face.get(x+","+z)||0)+1)}
  face.forEach((n,k)=>{if(n>=2){const[x,z]=k.split(',').map(Number);nodes.push({t:'fire',x,z})}});
  for(let x=0;x<N;x++)for(let z=0;z<N;z++){const k=K(x,z);if(k==='w')nodes.push({t:'tower',x,z,n:lvl[x][z]});if(k==='s')nodes.push({t:'wall',x,z,s:lvl[x][z]||1});if(k==='g')nodes.push({t:'grain',x,z,n:lvl[x][z]||1})}
  const log=grammar(nodes);
  // ---- tents: black goat-hair, open front, poles, rug (Bedouin / Iron Age style)
  const TCOL=[0x2e2621,0x3d3027,0x5a4a3a,0xb5a284];
  tribeCount=TRIBES.map(()=>0);flags.length=0;tribeAt.clear();fireList.length=0;
  const gs=[];nodes.filter(q=>q.t==='tent').forEach(q=>{if(!gs.includes(q.g))gs.push(q.g)});
  for(const g of gs){
    const mem=nodes.filter(q=>q.t==='tent'&&q.g===g),t=mem[0],d=t.d,k=TCOL[t.c],ch=mem.some(q=>q.role==='chief'),sz=Math.max(...mem.map(q=>q.sz||1)),
      A=g.cells.length,LW=d%2?g.l:g.w,DD=d%2?g.w:g.l,B=ch?1.1:1,
      fp=1-.3*hash(t.x+23,t.z+41)*(A>1?.5:1), // tents need not fill the whole tile
      cx=W(t.x)+(g.w-1)/2+(hash(t.x+5,t.z+37)-.5)*(1-fp),cz=W(t.z)+(g.l-1)/2+(hash(t.x+37,t.z+5)-.5)*(1-fp),
      Wd=LW*B*fp,Dp=(DD-.2+.07*(sz-1))*fp,Hs=Math.min(1.7,1+.2*(sz-1)+.08*(A-1)+(ch?.1:0)),ry=Dp/2-.04,
      v=Math.floor(hash(t.x+7,t.z+3)*7),st=[0xc9b48a,0xb5a284,0xa8322a,0xc9b48a][Math.floor(hash(t.x+2,t.z+19)*4)],p=hash(t.x+11,t.z+5),y0=G+.45*Hs,r=Math.min(LW,DD)*.5*fp*.9,dk=0x2a1d14;
    yoOv=g.cells.reduce((s,c)=>s+TH[c.x][c.z],0)/g.cells.length-G;
    // variants: 0 flat striped, 1 fringed, 2 peaked open front, 3 awning, 4 round yurt, 5 beehive dome hut, 6 closed pitched A-frame
    if(v===4){const hh=.3*Hs;box(gC,r,hh,r,k,cx,G+hh/2,cz);box(gC,r*1.02,.05,r*1.02,st,cx,G+hh*.6,cz);box(gCone,r*1.2,.5*Hs,r*1.2,k,cx,G+hh+.25*Hs,cz);lb(.26,.32,.04,dk,cx,cz,d,0,G+.16,r)}
    else if(v===5){box(gS,r,.55*Hs,r,0xa98a52,cx,G,cz);lb(.26,.3,.04,dk,cx,cz,d,0,G+.15,r*.88);box(gC,.03,.25,.03,WOOD,cx,G+.6*Hs,cz)}
    else if(v===6){const q=Wd*.9;lb(q,q,Dp,k,cx,cz,d,0,G-.02,0,0,PI/4);lb(.05,.05,Dp+.02,st,cx,cz,d,0,G-.02+q*.707,0);lb(.26,.3,.04,dk,cx,cz,d,0,G+.15,Dp/2+.005)}
    else{
      if(v===2){for(const s of[-1,1])lb(Wd/2+.06,.05,Dp,k,cx,cz,d,s*Wd/4,y0+.12,0,0,-s*.32);lb(.05,.62*Hs,.05,WOOD,cx,cz,d,0,G+.31*Hs,ry)}
      else{lb(Wd,.05,Dp,k,cx,cz,d,0,y0,0,-.1);for(let i=0;i<LW;i++)lb(.14,.056,Dp,st,cx,cz,d,(i-(LW-1)/2)*fp,y0+.001,0,-.1)}
      if(v===1)for(let i=0;i<LW*4;i++)lb(.12,.12,.03,st,cx,cz,d,-Wd/2+.12+i*(Wd-.24)/(LW*4-1),y0+Dp*.05-.07,Dp/2+.03);
      for(let i=0;i<=LW;i++)lb(.04,.48*Hs,.04,WOOD,cx,cz,d,-Wd/2+.06+i*(Wd-.12)/LW,G+.24*Hs,ry);
      lb(Wd,.32*Hs,.04,k,cx,cz,d,0,G+.16*Hs,-ry-.02);
      for(const sg of[-1,1])lb(.04,.3*Hs,Dp*.9,k,cx,cz,d,sg*(Wd/2-.02),G+.15*Hs,-.02);
      if(LW>=2)lb(.03,.3*Hs,Dp*.45,k,cx,cz,d,0,G+.15*Hs,-Dp*.2);
      lb(Wd*.7,.02,Dp*.55,0x8a3d2e,cx,cz,d,0,G+.01,.1);
      if(v===3){lb(Wd,.04,.32,k,cx,cz,d,0,G+.42*Hs,Dp/2+.14,.28);for(const sg of[-1,1])lb(.04,.4*Hs,.04,WOOD,cx,cz,d,sg*(Wd/2-.05),G+.2*Hs,Dp/2+.26)}}
    const rnd=v===4||v===5,hw=rnd?r:Wd/2,fo=(rnd?r:Dp/2)+(v===3?.4:.14);
    if(p<.3){const[jx,jz]=lw(cx,cz,d,hw-.14,fo);box(gC,.07,.16,.07,0x9a5b3a,jx,G+.08,jz)}
    else if(p<.6){lb(.16,.1,.12,0xb5a284,cx,cz,d,hw-.16,G+.05,fo);lb(.12,.09,.1,0xa8977f,cx,cz,d,hw-.3,G+.045,fo+.03)}
    else if(p<.8)lb(.24,.03,.18,0x6f5a44,cx,cz,d,-hw+.2,G+.02,fo-.02);
    {const ti=tribeOf(cx,cz),tr=TRIBES[ti],col=tr[1];mem.forEach(q=>{q.tribe=tr[0];tribeAt.set(q.x+","+q.z,tr[0])});tribeCount[ti]++;
     if(gs.length<340||ch){const topY=v===4?G+.8*Hs:v===5?G+.58*Hs:v===6?G-.02+Wd*.9*.707+.03:v===2?y0+.32:y0+.08,ph=.5+(ch?.28:0)+(sz>=3?.1:0),k2=ch?1.35:1;
     box(gB,.025,ph,.025,WOOD,cx,topY+ph/2,cz);
     const fg=new THREE.Group();fg.position.set(cx,topY+ph+(yoOv!==null?yoOv:yo(cx,cz)),cz);T.add(fg);
     const fc=new THREE.Group(),ft=new THREE.Group();fg.add(fc);ft.position.set(.3*k2,0,0);fc.add(ft);
     const fm=(par,w,h,c,lx,y)=>{const m=new THREE.Mesh(gB,M(c));m.scale.set(w,h,.02);m.position.set(lx,y,0);m.castShadow=true;par.add(m)};
     {const fb=newB();addPart(fb,gB,.3*k2,.18*k2,.02,.15*k2,-.1*k2,0,0,0,0,col);addPart(fb,gB,.12*k2,.1*k2,.02,.1*k2,-.1*k2,0,0,0,0,0xf5e9c8);const fmm=batchMesh(fb);fmm.userData.own=true;fc.add(fmm)}fm(ft,.12*k2,.1*k2,col,.06*k2,-.1*k2);
     flags.push({g:fg,c:fc,t:ft,ph:hash(t.x,t.z)*6})}}}
  yoOv=null;
  // ---- annex tents: populations above the pane's tile capacity pack a smaller second tent beside the full ones
  {let need=M3NT.want-M3NT.placed;
   if(need>0)for(let x=1;x<N-1&&need>0;x++)for(let z=1;z<N-1&&need>0;z++){if(K(x,z)!=='t')continue;
    const ax=hash(x*5,z*3)>.5?1:0,sg2=hash(x*13,z*7)>.5?1:-1,
      acx=W(x)+(ax?sg2*.3:0)+(hash(x*2,z*8)-.5)*.1,acz=W(z)+(ax?0:sg2*.3)+(hash(z*2,x*8)-.5)*.1,
      ar=.3+hash(x+9,z+4)*.08,ah=.6+hash(x+4,z+11)*.18,ak=TCOL[Math.floor(hash(x+1,z+2)*3)];
    box(gS,ar,ah,ar,ak,acx,G,acz);box(gC,.025,.3,.025,WOOD,acx,G+ah*.55,acz);need--}}
  // ---- fires, hearth stones, sheep folds
  for(const f of nodes.filter(q=>q.t==='fire')){const cx=W(f.x),cz=W(f.z);
    box(gB,.34,.06,.07,0x3a2616,cx,G+.04,cz,.5);box(gB,.34,.06,.07,0x3a2616,cx,G+.04,cz,-.5);
    box(gB,.34,.06,.07,0x3a2616,cx,G+.04,cz,2.1);box(gS,.15,.04,.15,0,cx,G+.07,cz,0,0,0,MG(0xff5a10));fireList.push({x:cx,y:G+.1+yo(cx,cz),z:cz,s:f.role==='ring'?1.25:1});
    if(f.role==='ring')for(let i=0;i<9;i++){const a=i*PI*2/9;box(gB,.14,.1,.12,0x9a8a78,cx+Math.cos(a)*.34,G+.05,cz+Math.sin(a)*.34,-a)}}
  for(const f of nodes.filter(q=>q.t==='fold')){const cx=W(f.x),cz=W(f.z);
    for(const[a,b]of D4)box(gB,a?.05:.86,.14,b?.05:.86,0x66763f,cx+a*.42,G+.07,cz+b*.42);
    for(let i=0;i<3;i++)box(gS,.13,.09,.17,0xe8e2d0,cx+(i-1)*.22,G+.1,cz+((i*7)%3-1)*.2,i)}
  // ---- sentry walls: dry-stone with thorn brush; neighbour mask picks segments
  const ex=nodes.filter(q=>q.t!=='wall'),CC=ex.length?[ex.reduce((s,q)=>s+q.x,0)/ex.length,ex.reduce((s,q)=>s+q.z,0)/ex.length]:[N/2-.5,N/2-.5];
  let cur=1;
  // wall strength: 1 dry-stone with thorn, 2 taller courses with stakes, 3 tall ashlar with merlons
  const pal=(cx,cz,a,b)=>{const hh=.5+.15*cur;for(let i=0;i<4;i++)box(gC,.05,hh,.05,WOOD,cx+a*(.14+i*.1),G+hh/2,cz+b*(.14+i*.1));box(gB,a?.5:.04,.05,b?.5:.04,WOOD2,cx+a*.25,G+hh*.5,cz+b*.25)};
  const stone=(x,z,w,d)=>{const L=cur,hs=[[.16,.13],[.2,.18,.16],[.22,.2,.18,.16]][L-1],tk=1+.1*(L-1);let y=G;
    hs.forEach((h,i)=>{const sc=i?1-.04*i:1;box(gB,w*sc*(w<.4?tk:1),h,d*sc*(d<.4?tk:1),i%2?0xb9a98f:0xa8977f,x,y+h/2,z);y+=h});
    if(L===1)box(gS,w*.5,.09,d*.5,0x66763f,x,G+.32,z);
    else for(const s of[-1,1]){const ax=w>.4?1:0,az=d>.4?1:0;
      if(L===2)box(gB,.06,.2,.06,WOOD,x+ax*s*w*.25,y+.1,z+az*s*d*.25);
      else box(gB,ax?.14:w,.14,az?.14:d,0xc9a46c,x+ax*s*w*.28,y+.07,z+az*s*d*.28)}};
  for(const nd of nodes.filter(q=>q.t==='wall')){cur=nd.s||1;const x=nd.x,z=nd.z,cx=W(x),cz=W(z),
    m=D4.map(([a,b])=>{const k=K(x+a,z+b);return k==='s'||k==='w'?1:0}),n=m[0]+m[1]+m[2]+m[3];nd.links=m;const sv=Math.floor(hash(x+3,z+47)*3),pw=.38+.12*hash(x+9,z+21);let topH=[.29,.54,.76][cur-1];
    if(sv===0)stone(cx,cz,pw,pw);
    else if(sv===1){box(gC,pw*.6,topH,pw*.6,0xa8977f,cx,G+topH/2,cz);box(gC,pw*.68,.08,pw*.68,0xb9a98f,cx,G+topH,cz)}
    else{const ph=.6+.15*cur;for(const sa of[-1,1])for(const sb of[-1,1])box(gB,.06,ph,.06,WOOD,cx+sa*.14,G+ph/2,cz+sb*.14);box(gP,.5,.28,.5,0x8a6a40,cx,G+ph+.14,cz,PI/4);topH=ph+.3}
    D4.forEach(([a,b],d)=>{if(m[d]){(sv===2?pal(cx,cz,a,b):stone(cx+a*.25,cz+b*.25,a?.5:.3,b?.5:.3));const pa=b?1:0,pb=a?1:0,sg=((x-CC[0])*pa+(z-CC[1])*pb)>=0?1:-1;
      box(gS,a?.42:.1,cur>1?.12:.1,b?.42:.1,0x66763f,cx+a*.25+pa*sg*(cur>1?.22:.14),G+(cur>1?.06:.3),cz+b*.25+pb*sg*(cur>1?.22:.14));box(gB,a?.5:.14,.07,b?.5:.14,0x9a8a74,cx+a*.25-pa*sg*.2,G+.035,cz+b*.25-pb*sg*.2)}});
    {let o=0,bs=-9;D4.forEach(([a,b],d)=>{const s=a*(x-CC[0])+b*(z-CC[1]);if(s>bs){bs=s;o=d}});const[oa,ob]=D4[o];if(!m[o])stone(cx+oa*.36,cz+ob*.36,oa?.2:.86,ob?.2:.86)}
    if(n<=1){const hp=topH;box(gB,.07,.7,.07,WOOD,cx,G+hp+.35,cz);box(gB,.3,.18,.03,0xa8322a,cx+.17,G+hp+.6,cz)}
    else if(n>=3){const hp=topH;box(gB,.14,.14,.14,0,cx,G+hp+.1,cz,0,0,0,MG(0xffc34a))}
    dmgFx(cx,cz,topH,pw,dstage(x,z),x*7+z)}
  // ---- watch towers: mudbrick on a stone footing; WFC picks arrow slits / log beam ends per face
  const sl=new Map();
  for(const nd of nodes.filter(q=>q.t==='tower'))for(let l=0;l<nd.n;l++)for(let f=0;f<4;f++)sl.set([nd.x,nd.z,l,f]+"",{x:nd.x,z:nd.z,l,f,v:null,dom:{S:2,B:1,O:1}});
  for(const s of sl.values()){const c=scache.get([s.x,s.z,s.l,s.f]+"");if(c)s.v=c}
  for(const s of sl.values())if(s.v)for(const dl of[1,-1]){const n=sl.get([s.x,s.z,s.l+dl,s.f]+"");if(n&&!n.v)delete n.dom[s.v]}
  const op=[...sl.values()].filter(s=>!s.v);
  while(op.length){
    let b=null,be=1e9;for(const s of op){const e=Object.keys(s.dom).length+r()*.1;if(e<be){be=e;b=s}}
    const ks=Object.keys(b.dom);let tot=0;ks.forEach(k=>tot+=b.dom[k]);let u=r()*tot;b.v=ks.length?ks[0]:'O';
    for(const k of ks){u-=b.dom[k];if(u<=0){b.v=k;break}}
    op.splice(op.indexOf(b),1);
    for(const dl of[1,-1]){const n=sl.get([b.x,b.z,b.l+dl,b.f]+"");if(n&&!n.v)delete n.dom[b.v]}
  }
  scache=new Map([...sl].map(([k,s])=>[k,s.v]));
  for(const nd of nodes.filter(q=>q.t==='tower')){
    const x=nd.x,z=nd.z,n=nd.n,cx=W(x),cz=W(z),tv=Math.floor(hash(x+13,z+29)*3),t2=Math.floor(hash(x+31,z+17)*4),tp=[.05,.02,.07][tv],wc=[0xc9a46c,0xb8b0a0,0xe3d7bb][tv],wb=[0x9d8c75,0x8f8878,0xa89a80][tv],rd=hash(x+53,z+11)<.4,fpT=.8+.2*hash(x+61,z+7),gd=nd.role==='gate'?D4.findIndex(([a,b])=>K(x+a,z+b)==='s'):-1;
    dmgFx(cx,cz,n*TL,.92*fpT,dstage(x,z),x*7+z);
    for(let l=0;l<n;l++){const y0=G+l*TL,w=(.92-tp*l)*fpT;
      rd?box(gC,w/2,TL,w/2,l?wc:wb,cx,y0+TL/2,cz):box(gB,w,TL,w,l?wc:wb,cx,y0+TL/2,cz);if(rd&&l&&tv)box(gC,w/2+.015,.05,w/2+.015,tv===2?WOOD:0xcfc8b6,cx,y0+.03,cz);if(tv===2&&l&&!rd)box(gB,w+.03,.05,w+.03,WOOD,cx,y0+.03,cz);if(tv===1&&l&&!rd)box(gB,w+.02,.04,w+.02,0xcfc8b6,cx,y0+TL*.5,cz);if(tv===2&&!l&&!rd)for(const sx of[-1,1])for(const sz of[-1,1])box(gB,.14,TL*.8,.14,wb,cx+sx*(w/2),G+TL*.4,cz+sz*(w/2));
      if(!l)rd?box(gC,w/2+.04,.12,w/2+.04,0x8a7a65,cx,G+.06,cz):box(gB,w+.08,.12,w+.08,0x8a7a65,cx,G+.06,cz);
      D4.forEach(([a,b],f)=>{const v=sl.get([x,z,l,f]+"").v,o=w/2+.01;
        if(v==='S')box(gB,a?.04:.07,.3,b?.04:.07,0x2a2018,cx+a*o,y0+TL*.58,cz+b*o);
        else if(v==='B')for(const sg of[-1,1])box(gB,a?.16:.07,.07,b?.16:.07,WOOD,cx+a*(o+.03)+(a?0:sg*.2),y0+TL*.82,cz+b*(o+.03)+(b?0:sg*.2))})}
    if(gd>=0){const[a,b]=D4[gd];box(gB,a?.05:.3,.42,b?.05:.3,0x241a12,cx+a*(.46*fpT),G+.21,cz+b*(.46*fpT));box(gB,a?.1:.46,.07,b?.1:.46,WOOD,cx+a*(.46*fpT),G+.45,cz+b*(.46*fpT))}
    const y=G+n*TL,tw=(.92-tp*(n-1))*fpT+.1;let ld=D4.findIndex(([a,b],d)=>!K(x+a,z+b)&&d!==gd);if(ld<0)ld=gd===0?1:0;
    rd?box(gC,tw*.58,.08,tw*.58,0xb8996a,cx,y,cz):box(gB,tw+.08,.08,tw+.08,0xb8996a,cx,y,cz);
    if(rd){box(gC,tw*.55,.18,tw*.55,wc,cx,y+.13,cz);box(gC,tw*.45,.02,tw*.45,0x6b5a3a,cx,y+.225,cz);for(let i=0;i<8;i++){const an=i*PI/4;box(gB,.14,t2===1?.45:.2,.14,wc,cx+Math.cos(an)*tw*.5,y+(t2===1?.3:.2),cz+Math.sin(an)*tw*.5,-an)}}
    else D4.forEach(([a,b])=>box(gB,a?.08:tw,.16,b?.08:tw,wc,cx+a*tw/2,y+.12,cz+b*tw/2));
    if(!rd)for(const sx of[-1,1])for(const sz of[-1,1])box(gB,.18,t2===1?.5:.26,.18,wc,cx+sx*tw/2,y+(t2===1?.29:.17),cz+sz*tw/2);
    const [la,lb2]=D4[ld];
    for(const sg of[-1,1])box(gB,.05,n*TL+.2,.05,WOOD,cx+la*(.46*fpT+.04)+(la?0:sg*.12),G+(n*TL+.2)/2,cz+lb2*(.46*fpT+.04)+(lb2?0:sg*.12));
    for(let k=0;k<n*3;k++)box(gB,la?.04:.28,.04,lb2?.04:.28,WOOD,cx+la*(.46*fpT+.04),G+.2+k*.23,cz+lb2*(.46*fpT+.04));
    if(nd.role==='beacon'){box(gC,.2,.14,.2,0x333333,cx,y+.12,cz);box(gP,.3,.5,.3,0,cx,y+.42,cz,PI/4,0,0,MG(0xff7a1a))}
    else{for(const sx of[-1,1])for(const sz of[-1,1])box(gB,.05,.5,.05,WOOD,cx+sx*tw*.42,y+.33,cz+sz*tw*.42);if(rd)box(gCone,tw*.62,.7,tw*.62,0xa9894f,cx,y+.95,cz);else if(t2===1)box(gP,tw+.3,.8,tw+.3,0xa9894f,cx,y+.9,cz,PI/4);else if(t2===3)box(gB,tw*.8,tw*.8,tw+.1,0xb8472f,cx,y+.55,cz,(x+z)%2?PI/2:0,0,PI/4);else if(t2===2){box(gB,tw+.3,.16,tw+.3,WOOD,cx,y+.08,cz);box(gB,tw+.14,.07,tw+.14,0x8a6a40,cx,y+.6,cz)}else box(gB,tw+.14,.07,tw+.14,0xa9894f,cx,y+.6,cz)}
    if(nd.role==='gate'){box(gB,.04,.7,.04,WOOD,cx+tw/2,y+.5,cz+tw/2);box(gB,.28,.16,.03,0xa8322a,cx+tw/2+.15,y+.72,cz+tw/2)}
    for(const[dx2,dz2]of[[2,0],[0,2]])if(K(x+dx2,z+dz2)==='w'&&lvl[x+dx2][z+dz2]===n&&ter[x+dx2][z+dz2]===ter[x][z]&&!K(x+dx2/2,z+dz2/2)){
      box(gB,dx2?1:.24,.06,dz2?1:.24,WOOD2,cx+dx2/2,y+.03,cz+dz2/2);
      for(const sg of[-1,1])box(gB,dx2?1:.03,.03,dz2?1:.03,0xd8c8a0,cx+dx2/2+(dx2?0:sg*.12),y+.2,cz+dz2/2+(dx2?sg*.12:0))}}
  // ---- grain stores: mudbrick silos that grow with their size. 1 one silo, 2 a pair joined by a low wall, 3 a storehouse with three silos, ramp and sacks
  for(const q of nodes.filter(o=>o.t==='grain')){const cx=W(q.x),cz=W(q.z),n=q.n,h=hash(q.x+61,q.z+13),fd=[0,1,2,3].find(i=>!K(q.x+D4[i][0],q.z+D4[i][1])),dd=fd===undefined?Math.floor(h*4):fd,
      mud=[0xc9a46c,0xd8c4a0,0xb98f5c][Math.floor(h*2.99)],rc=[0xa9894f,0x8a6a40,0xb89a5a][Math.floor(hash(q.x+3,q.z+71)*2.99)],cone=h>.4;
    const silo=(lx,lz,r,hh)=>{const[sx,sz]=lw(cx,cz,dd,lx,lz);box(gC,r,hh,r,mud,sx,G+hh/2,sz);box(gC,r*1.06,.05,r*1.06,0x8a7a65,sx,G+.03,sz);box(gC,r*1.05,.035,r*1.05,0x9a8a74,sx,G+hh*.55,sz);
      if(cone)box(gCone,r*1.3,hh*.7,r*1.3,rc,sx,G+hh+hh*.33,sz);else box(gS,r*1.04,hh*.42,r*1.04,mud,sx,G+hh,sz);
      lb(r*.5,hh*.4,.05,0x2a1d14,cx,cz,dd,lx,G+hh*.22,lz+r*.97)};
    if(n===1)silo(0,0,.3,.55);
    else if(n===2){silo(-.22,-.08,.26,.5);silo(.24,.04,.31,.64);lb(.82,.14,.08,mud,cx,cz,dd,0,G+.07,.38)}
    else{lb(.94,.42,.5,mud,cx,cz,dd,0,G+.21,-.24);lb(1.0,.06,.56,0x9a7a52,cx,cz,dd,0,G+.45,-.24);
      for(const s of[-1,1])lb(.06,.12,.5,mud,cx,cz,dd,s*.5,G+.5,-.24);lb(.94,.12,.06,mud,cx,cz,dd,0,G+.5,-.5);
      silo(-.31,.28,.2,.5);silo(0,.3,.25,.62);silo(.31,.28,.2,.5);lb(.18,.04,.28,0x8a7a65,cx,cz,dd,.5,G+.04,.08,.3)}
    for(let i=0;i<n+1;i++)lb(.12,.1,.09,0xb5a284,cx,cz,dd,(i-n/2)*.19,G+.05,.5+.06*(i%2))}
  let gsum=0;for(const q of nodes)if(q.t==='grain')gsum+=q.n;grainCap=gsum*20;grainRate=gsum*.1;
  // ---- THE TABERNACLE, laid out from the sketch:  @@@@@@ / @+++-%-@ / @@@@@@
  //      @ fence, + tent (3 tiles), - open court, % fire (altar). Entrance gap in the east fence, opposite the tent.
  smoke.length=0;
  if(SHOW_TABER){const x0=TB.x0,z0=TB.z0,xa=W(x0),xb=W(x0+TB.w-1),za=W(z0),zb=W(z0+TB.l-1),zc=(za+zb)/2,len=TB.w-1,wd=TB.l-1,LIN=0xe9e0c8,BRZ=0xb5832f,GOLD=0xc9a24a,CC3=[0x3f5f9a,0x6a3f7a,0xb02e2e];
   tabLabel={x:(xa+xb)/2,y:G+1.7,z:zc};
   const post=(x,z)=>{box(gB,.07,.6,.07,WOOD2,x,G+.3,z);box(gB,.1,.05,.1,BRZ,x,G+.62,z)};
   const hang=(x,z,ln,ax)=>box(gB,ax?ln:.03,.4,ax?.03:ln,LIN,x,G+.3,z);
   for(let i=0;i<=len*2;i++){const x=xa+i*.5;post(x,za);post(x,zb);if(i<len*2){hang(x+.25,za,.46,1);hang(x+.25,zb,.46,1)}}
   for(let j=0;j<=wd*2;j++){const z=za+j*.5;if(j>0&&j<wd*2){post(xa,z);if(Math.abs(z-zc)>.01)post(xb,z)}
     if(j<wd*2){hang(xa,z+.25,.46,0);if(!(z>=zc-.51&&z+.5<=zc+.51))hang(xb,z+.25,.46,0)}}
   for(const s of[-1,1])box(gB,.09,.85,.09,GOLD,xb,G+.42,zc+s*.5);
   CC3.forEach((c,i)=>box(gB,.04,.24,.33,c,xb,G+.7,zc+(i-1)*.33));
   // + + + : the tent, three tiles long, door at its east end facing the court
   const tx=W(x0+2),te=tx+1.5;
   box(gB,2.9,.5,.86,0x8a3d2e,tx,G+.25,zc);box(gB,2.96,.66,.66,0x4b3d34,tx,G+.5,zc,0,PI/4,0);box(gB,2.98,.05,.05,0x6b5a48,tx,G+.97,zc);
   for(let i=0;i<3;i++)box(gB,.07,.66,.07,GOLD,te+.01,G+.33,zc+(i-1)*.32);
   for(let i=0;i<2;i++)box(gB,.03,.5,.3,CC3[i],te+.02,G+.27,zc+(i-.5)*.32);
   box(gB,.04,.12,.86,CC3[2],te+.02,G+.6,zc);
   // % : the fire on a bronze altar, with rising smoke
   const ax=W(x0+5);box(gB,.5,.3,.5,BRZ,ax,G+.15,zc);
   for(const sa of[-1,1])for(const sb of[-1,1])box(gB,.06,.12,.06,BRZ,ax+sa*.22,G+.36,zc+sb*.22);
   box(gS,.2,.05,.2,0,ax,G+.31,zc,0,0,0,MG(0xff5a10));fireList.push({x:ax,y:G+.34+yo(ax,zc),z:zc,s:1.5})}
  // ---- pens: low fence, one tile gate, trough with water, hay
  for(const pn of SHOW_TAB?pens:[]){const xa=W(pn.x0)-.5,xb=W(pn.x0+2)+.5,za=W(pn.z0)-.5,zb=W(pn.z0+1)+.5,gz=pn.sgn<0?za:zb,g0=pn.cx-.5,g1=pn.cx+.5,zm=(za+zb)/2,fp=(x,z,h)=>box(gB,.06,h,.06,WOOD,x,G+h/2,z);
    for(let i=0;i<=6;i++){fp(xa+i*.5,za,.34);fp(xa+i*.5,zb,.34)}
    for(let j=1;j<4;j++){fp(xa,za+j*.5,.34);fp(xb,za+j*.5,.34)}
    for(const hy of[.14,.27]){
      for(const zz of[za,zb]){if(zz===gz){box(gB,g0-xa,.04,.03,WOOD2,(xa+g0)/2,G+hy,zz);box(gB,xb-g1,.04,.03,WOOD2,(g1+xb)/2,G+hy,zz)}else box(gB,xb-xa,.04,.03,WOOD2,(xa+xb)/2,G+hy,zz)}
      box(gB,.03,.04,zb-za,WOOD2,xa,G+hy,zm);box(gB,.03,.04,zb-za,WOOD2,xb,G+hy,zm)}
    fp(g0,gz,.55);fp(g1,gz,.55);
    box(gB,.5,.1,.16,0x7a5a3a,pn.cx-1,G+.05,pn.cz-pn.sgn*.7);box(gB,.42,.02,.1,0x4a9ab8,pn.cx-1,G+.105,pn.cz-pn.sgn*.7);box(gB,.34,.14,.22,0xd8c07a,pn.cx+1.05,G+.07,pn.cz-pn.sgn*.7)}
  // ---- dressing: palms (oasis ring has many), grass tufts, scrub, rocks, dunes
  const occS=new Set(nodes.map(q=>q.x+","+q.z));
  for(let x=0;x<N;x++)for(let z=0;z<N;z++){if(occS.has(x+","+z)||kind[x][z])continue;
    const key=x+","+z,h=hash(x,z),cx=W(x),cz=W(z),ox=(hash(z,x)-.5)*.4,oz=(hash(x+5,z+1)-.5)*.4,gt=gtype[x][z];
    if(palm[x][z])drawTree(x,z,cx+ox,cz+oz,felled.has(key));
    else if(gt===1){if(h>.86)drawBush(x,z,cx+ox,cz+oz);if(h<.6)for(let i=0;i<3;i++)box(gB,.03,.12+.06*((i+Math.floor(h*7))%2),.03,0x5f9a3a,cx+(i-1)*.18+ox*.3,G+.07,cz+((i*.37+h)%.5-.25),h*9+i)}
    else if(gt===0&&dune[x][z]<0){
      if(h<.12)drawBush(x,z,cx+ox,cz+oz);
      else if(h<.2&&mined.has(key)){box(gB,.1,.04,.08,0xb7a68c,cx+ox,G+.02,cz+oz,h*20);box(gB,.07,.03,.06,0xa8977f,cx+ox+.1,G+.015,cz+oz+.06,h*9)}
      else if(h<.2)drawRock(x,z,cx+ox,cz+oz,h);
      }}
  // stone footings under pieces on sloping ground
  for(const q of nodes)if((q.t==='tent'||q.t==='wall'||q.t==='tower'||q.t==='grain')&&FD[q.x][q.z]>.03){const f=FD[q.x][q.z]+.05;box(gB,1,f,1,0x8a7a65,W(q.x),G+.02-f/2,W(q.z))}
  flushBatch();
  outRes=nodes.map(n=>({kind:n.t,x:n.x,z:n.z,role:n.role,dir:n.d,colour:n.c,levels:n.n,links:n.links,tribe:n.tribe,span:n.g&&n.g.cells[0].x===n.x&&n.g.cells[0].z===n.z?[n.g.w,n.g.l]:undefined}));
  const cnt=t=>nodes.filter(q=>q.t===t).length,lg=Object.entries(log).map(([k,v])=>k+" ×"+v).join(", ")||"none yet";
}
const cv=R.domElement;let pd=null,wasDrag=false;
function panBy(dx,dy){const s=2*(9.5/zoom)/(HOST?HOST.clientHeight:innerHeight),rx=Math.sin(yaw),rz=-Math.cos(yaw),fx=-Math.cos(yaw),fz=-Math.sin(yaw);
  tgt.x+=-rx*dx*s+fx*dy*s/.577;tgt.z+=-rz*dx*s+fz*dy*s/.577;const m=WHALF;tgt.x=Math.max(-m,Math.min(m,tgt.x));tgt.z=Math.max(-m,Math.min(m,tgt.z))}

let mt=0;function say(t){const m=$('msg');m.textContent=t;m.style.opacity=1;clearTimeout(mt);mt=setTimeout(()=>m.style.opacity=0,3000)}
// ---- flocks of sheep and goats
const FL=new THREE.Group();S.add(FL);let animals=[];
const walkable=(x,z)=>x>=0&&z>=0&&x<N&&z<N&&!kind[x][z]&&gtype[x][z]!==2;
function makeAnimal(goat,r){const g=new THREE.Group(),c=goat?[0x6b4a32,0x2a2018,0xb8a58a][Math.floor(r()*3)]:0xf1ecdc,B=newB();
  addPart(B,gS,goat?.14:.17,goat?.09:.11,goat?.08:.1,0,.17,0,0,0,0,c);
  for(const s of[-1,1]){addPart(B,gB,.05,.1,.05,s*.08,.05,.03,0,0,0,0x4a3a2c);addPart(B,gB,.05,.1,.05,s*.08,.05,-.03,0,0,0,0x4a3a2c)}
  if(goat)for(const s of[-1,1])addPart(B,gB,.02,.07,.02,.15,.3,s*.03,0,0,.4,0xd8c8a0);
  const body=batchMesh(B),head=new THREE.Mesh(gB,M(0x3a2a1c));head.scale.set(.09,.08,.08);head.position.set(goat?.17:.18,.24,0);head.castShadow=true;
  g.add(body,head);g.userData.head=head;g.userData.hx=goat?.17:.18;return g}
function findWalk(cx,cz){for(let rr=0;rr<8;rr++)for(let i=-rr;i<=rr;i++)for(let j=-rr;j<=rr;j++)if(Math.max(Math.abs(i),Math.abs(j))===rr&&walkable(cx+i,cz+j))return[cx+i,cz+j];return[cx,cz]}
function spawnFlocks(){animals.forEach(a=>FL.remove(a.m));animals=[];const r=rng(seed*13+5);
  for(let f=0;f<4;f++){const pen=pens.length?pens[f%pens.length]:null;let cx,cz;
    if(pen){[cx,cz]=findWalk(cellOf(pen.cx),cellOf(pen.cz+pen.sgn*2.6))}
    else{let n=0;do{cx=2+Math.floor(r()*(N-4));cz=2+Math.floor(r()*(N-4));n++}while((!walkable(cx,cz)||Math.hypot(cx-N/2,cz-N/2)<5)&&n<60)}
    const goatFlock=r()<.45,cnt=5+Math.floor(r()*4),fl={x:W(cx),z:W(cz),tx:W(cx),tz:W(cz),st:'rest',tmr:Math.random()*3,next:6+Math.random()*10,last:0,drinkAt:.25+Math.random()*.5,pen};
    for(let i=0;i<cnt;i++){const gt=goatFlock?r()<.8:r()<.15,m=makeAnimal(gt,r);m.position.set(fl.x+(r()-.5)*1.4,G,fl.z+(r()-.5)*1.4);FL.add(m);
      animals.push({m,fl,head:m.userData.head,hx:m.userData.hx,hd:0,lie:0,slot:i,gz:r(),ox:(r()-.5)*1.6,oz:(r()-.5)*1.6,sp:.25+r()*.15,ph:r()*6})}}}
// ---- day cycle, sky and flock routine
const DAY=100,HOME=new Set(['tohome','enter','sleep','leave']);let dayT=12,lastDayTxt="";
const SK=[[0,0xf4c49a,0xffd9b8,0x8a6a50,0xffb070,.4,.42],[.12,0xe9d3a6,0xf2e2c6,0xa88a5c,0xffd9a8,.62,.5],[.4,0xe2d2a8,0xe8dcc0,0xa48a60,0xffe0b0,.55,.42],[.7,0xe8cd9c,0xf0dcba,0xa88a5c,0xffd098,.58,.46],[.82,0xe8a070,0xffb890,0x6a5060,0xff9a55,.5,.42],[.92,0x1a2342,0x3a4a7a,0x1a1a2a,0x8fa8ff,0,.3],[.97,0x5a4a70,0x7a6a98,0x2a2030,0xffb070,0,.38],[1,0xf4c49a,0xffd9b8,0x8a6a50,0xffb070,.4,.42]];
const _c1=new THREE.Color(),_c2=new THREE.Color();
function skyAt(fr){let i=0;while(i<SK.length-2&&fr>=SK[i+1][0])i++;const a=SK[i],b=SK[i+1],u=Math.max(0,Math.min(1,(fr-a[0])/(b[0]-a[0]))),mix=k=>_c1.set(a[k]).lerp(_c2.set(b[k]),u);
  if(CURSITE.wfc)S.background.setHex(0x160f09);else S.background.copy(mix(1));hemi.color.copy(mix(2));hemi.groundColor.copy(mix(3));sun.color.copy(mix(4));
  const vis=Math.min(1,Math.max(0,(fr-.02)/.08),Math.max(0,(.88-fr)/.1)),ang=Math.min(PI,Math.max(0,(fr-.02)/.86*PI));
  sun.intensity=(a[5]+(b[5]-a[5])*u)*vis;hemi.intensity=a[6]+(b[6]-a[6])*u;sun.position.set(Math.cos(ang)*22,4+Math.sin(ang)*15,9);
  moon.intensity=.34*(fr>=.8?Math.min(1,(fr-.8)/.1):Math.max(0,(.08-fr)/.08))}
const wk=(x,z,fl)=>walkable(x,z)||(HOME.has(fl.st)&&x>=0&&z>=0&&x<N&&z<N&&kind[x][z]==='P');
const slotPos=(pen,i)=>[pen.cx+((i%4)-1.5)*.55,pen.cz-pen.sgn*(((i>>2)&1)*.6-.3)];
function moveFlocks(dt,t){const seen=new Set(),fr=(dayT%DAY)/DAY,day=Math.floor(dayT/DAY)+1,night=fr>=.8||fr<.06||alarmed;
  for(const a of animals){const fl=a.fl,pen=fl.pen;
    if(!seen.has(fl)){seen.add(fl);fl.tmr-=dt;
      // night: walk to the pen gate, go in and bed down; at dawn leave again
      if(pen&&night&&!HOME.has(fl.st)){fl.st='tohome';fl.tx=pen.cx;fl.tz=pen.cz+pen.sgn*1.8}
      else if(pen&&!night&&fl.st==='sleep'){fl.st='leave';fl.tx=pen.cx;fl.tz=pen.cz+pen.sgn*1.8}
      // once a day (daytime) walk to the nearest pond shore to drink
      if(!night&&!HOME.has(fl.st)&&fl.st!=='water'&&fl.st!=='drink'&&fl.last<day&&fr>=fl.drinkAt){let best=null,bd=1e9;
        for(const[sx,sz]of shore){if(!walkable(sx,sz))continue;const d=(W(sx)-fl.x)**2+(W(sz)-fl.z)**2;if(d<bd){bd=d;best=[W(sx),W(sz)]}}
        if(best){fl.st='water';fl.tx=best[0];fl.tz=best[1]}else fl.last=day}
      const dx=fl.tx-fl.x,dz=fl.tz-fl.z,d=Math.hypot(dx,dz),
        go=sp=>{const nx=fl.x+dx/d*sp*dt,nz=fl.z+dz/d*sp*dt;if(wk(cellOf(nx),cellOf(nz),fl)&&cl(fl.x,fl.z,nx,nz)){fl.x=nx;fl.z=nz}
          else if(HOME.has(fl.st)&&pen){fl.st=night?'sleep':'rest';fl.x=pen.cx;fl.z=pen.cz+pen.sgn*.4;fl.tx=fl.x;fl.tz=fl.z}
          else{fl.tx=fl.x;fl.tz=fl.z;if(fl.st==='water'){fl.st='rest';fl.last=day}}};
      if(fl.st==='tohome'){if(d<.35){fl.st='enter';fl.tx=pen.cx;fl.tz=pen.cz+pen.sgn*.4}else go(.5)}
      else if(fl.st==='enter'){if(d<.3)fl.st='sleep';else go(.4)}
      else if(fl.st==='sleep'){}
      else if(fl.st==='leave'){if(d<.35){fl.st='rest';fl.tmr=1;fl.next=8+Math.random()*10}else go(.5)}
      else if(fl.st==='water'){if(d<.4){fl.st='drink';fl.tmr=6+Math.random()*3}else go(.5)}
      else if(fl.st==='drink'){if(fl.tmr<=0){fl.st='rest';fl.last=day;fl.tmr=1}}
      else if(fl.st==='stop'){if(fl.tmr<=0){fl.st='rest';fl.tmr=.5;fl.next=8+Math.random()*10}}
      else if(fl.st==='rest'){if(fl.tmr<=0){for(let k=0;k<12;k++){const an=Math.random()*PI*2,dd=2+Math.random()*3,nx=fl.x+Math.cos(an)*dd,nz=fl.z+Math.sin(an)*dd;if(walkable(cellOf(nx),cellOf(nz))){fl.tx=nx;fl.tz=nz;fl.st='move';break}}if(fl.st==='rest')fl.tmr=2}}
      else{fl.next-=dt;if(d<.3){fl.st='rest';fl.tmr=2+Math.random()*4}else if(fl.next<=0){fl.st='stop';fl.tmr=3+Math.random()*4}else go(.3)}}
    const sleeping=fl.st==='sleep',still=fl.st==='stop'||fl.st==='drink'||sleeping,p=a.m.position,sl=sleeping&&pen?slotPos(pen,a.slot):null,tight=HOME.has(fl.st)?.3:1,
      gx=sl?sl[0]:fl.x+a.ox*tight+Math.sin(t*.4+a.ph)*.25*tight,gz=sl?sl[1]:fl.z+a.oz*tight+Math.cos(t*.35+a.ph)*.25*tight,dx=gx-p.x,dz=gz-p.z,d=Math.hypot(dx,dz),sp=still&&!sleeping?.04:a.sp;
    if(d>.05){const k=Math.min(sp*dt,d)/d,nx=p.x+dx*k,nz=p.z+dz*k;if(wk(cellOf(nx),cellOf(nz),fl)&&cl(p.x,p.z,nx,nz)){p.x=nx;p.z=nz;if(!still||sleeping)a.m.rotation.y=Math.atan2(-dz,dx)}}
    a.lie+=((sleeping&&d<.12?1:0)-a.lie)*Math.min(1,dt*2);a.m.scale.y=(a.sc||1)*(1-.4*a.lie+(a.lie>.5?Math.sin(t*1.5+a.ph)*.015:0));
    // head pose: grazing/drinking = head down, resting = head low, some gaze around when the flock stops
    const graze=fl.st==='drink'||(fl.st==='stop'&&a.gz<.6),gaze=fl.st==='stop'&&!graze,ht=a.lie>.5?.7:graze?1:0;a.hd+=(ht-a.hd)*Math.min(1,dt*4);
    a.head.position.set(a.hx+.03*a.hd,.24-.13*a.hd+(gaze?.03:0),0);a.head.rotation.z=-.55*a.hd;a.head.rotation.y=gaze?Math.sin(t*1.6+a.ph)*.6:0;
    p.y=gyAt(p.x,p.z)+(!still&&d>.08?Math.abs(Math.sin(t*8+a.ph))*.02:0)}}
// ---- RAIDS: raiding parties steal the flocks; towers and sentry walls shoot them, take damage, and need repair
const RG=new THREE.Group();S.add(RG);
let raiders=[],arrows=[],defs=[],raidActive=false,alarmed=false,covTxt="none yet",showProt=false,raidN=0,raidT=33,stolen=0,needBuild=0,lastDay=1,raidTxt="",herdTxt="";
const hpMax=(x,z)=>kind[x][z]==='w'?5+3*(lvl[x][z]||1):4+2*(lvl[x][z]||1);
const dstage=(x,z)=>{const r=dmg[x][z]/hpMax(x,z);return r<.25?0:r<.5?1:r<.75?2:3};
function resetRaids(){raiders.forEach(r=>RG.remove(r.m));raiders=[];arrows.forEach(a=>RG.remove(a.m));arrows=[];raidActive=false;grainN=0;alarmed=false;garr.forEach(g=>g.units.forEach(u=>RG.remove(u.m)));garr.clear();raidN=0;raidT=33;stolen=0}
// ---- tree and rock variations (hash driven so they stay put between rebuilds)
const TRCOL=[0x7a5a3a,0x6a4a2e,0x8a6a40],FRCOL=[0x5f8a3a,0x4f7a32,0x6f9a45],RKCOL=[0x9a8a78,0xb09a7a,0x8a7a6a,0xb8a88c,0xa0665a,0xc4b9a0];
const OASIS_T=[0,1,2,3,3,0,6,7],treeType=(x,z)=>{const h=hash(x+17,z+29);return gtype[x][z]===1?OASIS_T[Math.floor(h*OASIS_T.length)]:Math.floor(h*10)}; // oasis: palms, olive, fig
function drawTree(x,z,cx,cz,stump){const tt=treeType(x,z),h3=hash(x+19,z+5),s=.8+hash(x+37,z+3)*.45,tc=TRCOL[Math.floor(h3*3)],fc=FRCOL[Math.floor(hash(x+23,z+11)*3)];
  if(stump){const r=[.09,.07,.09,.08,.06,.07,.09,.1,.07,.06][tt]*s;box(gC,r,.14,r,tc,cx,G+.07,cz);box(gC,r*.85,.01,r*.85,0xc9a46c,cx,G+.145,cz);box(gB,.1,.03,.04,0x8a6a40,cx+.12,G+.015,cz+.05,.6);return}
  const fr=(n,y,rad,drop,ox0,oz0)=>{for(let i=0;i<n;i++){const a=i*PI*2/n+h3*3;box(gB,.55*s,.03,.12,fc,cx+ox0+Math.cos(a)*rad*s,G+y,cz+oz0-Math.sin(a)*rad*s,a,0,-drop)}};
  if(tt===0){const H=(.95+h3*.25)*s;box(gC,.07,H,.07,tc,cx,G+H/2,cz);fr(7,H+.01,.24,.45,0,0);for(let i=0;i<3;i++)box(gB,.07,.1,.07,0x7a4a22,cx+(i-1)*.07,G+H-.08,cz+.05)}
  else if(tt===1){const H=(.55+h3*.15)*s;box(gC,.09,H,.09,tc,cx,G+H/2,cz);fr(8,H+.01,.2,.6,0,0)}
  else if(tt===2){box(gC,.07,.55*s,.07,tc,cx,G+.27*s,cz,0,0,.18);box(gC,.06,.5*s,.06,tc,cx+.12*s,G+.78*s,cz,0,0,-.12);fr(6,1.05*s,.24,.45,.17*s,0)}
  else if(tt===3){box(gC,.07,1*s,.07,tc,cx-.08,G+.5*s,cz);box(gC,.06,.7*s,.06,tc,cx+.1,G+.35*s,cz+.05);fr(6,1.01*s,.22,.45,-.08,0);fr(5,.71*s,.2,.5,.1,.05)}
  else if(tt===4){box(gC,.05,.55*s,.05,tc,cx,G+.27*s,cz,0,0,.08);box(gS,.4*s,.09,.36*s,0x7d9a45,cx+.03,G+.6*s,cz,h3*6);box(gS,.26*s,.07,.24*s,0x6f8a3c,cx-.06,G+.68*s,cz+.03,h3*4)}
  else if(tt===5){box(gC,.06,.35*s,.06,tc,cx,G+.17*s,cz,0,.15,.12);for(let i=0;i<3;i++)box(gS,(.2-i*.03)*s,.16*s,(.2-i*.03)*s,[0x7d8a4a,0x8a9a5a,0x6f7f42][i],cx+(i-1)*.13*s,G+(.42+(i%2)*.08)*s,cz+(i-1)*.04)}
  else if(tt===6){box(gC,.08*s,.3*s,.08*s,0x6a5a48,cx,G+.15*s,cz,0,0,.1);box(gC,.06*s,.22*s,.06*s,0x6a5a48,cx+.05*s,G+.38*s,cz,0,0,-.35); // olive: gnarled trunk, wide grey-green crown
    for(let i=0;i<4;i++)box(gS,.24*s,.14*s,.22*s,[0x8a9a6a,0x7a8c5c,0x93a374,0x84966a][i],cx+Math.cos(i*1.6+h3*4)*.15*s,G+(.5+(i%2)*.07)*s,cz+Math.sin(i*1.6+h3*4)*.13*s)}
  else if(tt===7){box(gC,.1*s,.3*s,.1*s,0x7a6a58,cx,G+.15*s,cz); // fig: thick trunk, broad dense dome
    box(gS,.38*s,.22*s,.36*s,0x4f8a3a,cx,G+.5*s,cz,h3*6);box(gS,.26*s,.16*s,.26*s,0x5f9a45,cx+.1*s,G+.62*s,cz-.05,h3*3);box(gS,.2*s,.12*s,.2*s,0x437a32,cx-.12*s,G+.56*s,cz+.06)}
  else if(tt===8){box(gC,.06*s,.7*s,.06*s,0x6a5a4c,cx,G+.35*s,cz,0,0,.06); // dead tree: bare trunk and branches
    for(let i=0;i<3;i++){const a=h3*6+i*2.1;box(gC,.025,.3*s,.025,0x6a5a4c,cx+Math.cos(a)*.1*s,G+(.5+i*.08)*s,cz+Math.sin(a)*.1*s,0,Math.sin(a)*.9,-Math.cos(a)*.9)}}
  else{box(gC,.05*s,.2*s,.05*s,tc,cx,G+.1*s,cz);box(gCone,.2*s,.8*s,.2*s,0x3f6a3a,cx,G+.55*s,cz);box(gCone,.15*s,.5*s,.15*s,0x4a7a42,cx,G+.82*s,cz)}} // juniper: tall narrow cone
// bushes (6 types, hash driven): round shrub, thorn bush, dry twig ball, flowering bush, reed tuft, low mat
function drawBush(x,z,cx,cz){const bt=Math.floor(hash(x+53,z+19)*6),s=.8+hash(x+7,z+61)*.5,g1=[0x7d8a4a,0x6f7f42,0x8a9a52][Math.floor(hash(x+29,z+3)*3)],r2=hash(x+11,z+47);
  if(bt===0){box(gS,.22*s,.14*s,.22*s,g1,cx,G+.05*s,cz);box(gS,.15*s,.1*s,.15*s,g1,cx+.12*s,G+.03,cz+.05)}
  else if(bt===1){box(gS,.2*s,.12*s,.2*s,0x5a6a44,cx,G+.05*s,cz);for(let i=0;i<4;i++){const a=i*1.6+r2*3;box(gC,.012,.18*s,.012,0x4a3a2a,cx+Math.cos(a)*.07*s,G+.12*s,cz+Math.sin(a)*.07*s,0,Math.sin(a)*.7,-Math.cos(a)*.7)}}
  else if(bt===2){box(gS,.2*s,.17*s,.2*s,0xa8957a,cx,G+.07*s,cz);box(gS,.15*s,.12*s,.15*s,0x8a7a62,cx+.04,G+.08*s,cz-.03)}
  else if(bt===3){box(gS,.2*s,.13*s,.2*s,g1,cx,G+.05*s,cz);const f2=[0xd8607a,0xe8c040,0xf4f0e0][Math.floor(r2*3)];for(let i=0;i<4;i++){const a=i*1.57+r2*2;box(gB,.035,.035,.035,f2,cx+Math.cos(a)*.1*s,G+.1*s,cz+Math.sin(a)*.1*s)}}
  else if(bt===4){for(let i=0;i<6;i++){const a=i*1.05+r2*3;box(gB,.02,.2*s,.02,[0x8a9a52,0xa0a85a,0x7a8a46][i%3],cx+Math.cos(a)*.05,G+.1*s,cz+Math.sin(a)*.05,0,Math.sin(a)*.45,-Math.cos(a)*.45)}}
  else box(gS,.3*s,.06*s,.28*s,0x8a8a4a,cx,G+.02,cz,r2*6)}
function drawRock(x,z,cx,cz,h){const rt=Math.floor(hash(x+41,z+7)*6),c=RKCOL[Math.floor(hash(x+3,z+43)*6)],c2=RKCOL[Math.floor(hash(x+5,z+47)*6)],s=.8+hash(x+9,z+13)*.5,ry=h*20;
  if(rt===0)box(gB,.32*s,.2*s,.26*s,c,cx,G+.08*s,cz,ry);
  else if(rt===1)box(gS,.2*s,.15*s,.18*s,c,cx,G+.02,cz,ry);
  else if(rt===2)box(gB,.12*s,.42*s,.2*s,c,cx,G+.2*s,cz,ry,0,.1);
  else if(rt===3){box(gB,.2*s,.12,.16*s,c,cx-.1,G+.06,cz,ry);box(gB,.14*s,.1,.12*s,c2,cx+.08,G+.05,cz+.06,ry+1);box(gB,.1,.07,.1,c,cx+.02,G+.035,cz-.1,ry+2)}
  else if(rt===4)box(gB,.5*s,.07,.4*s,c,cx,G+.035,cz,ry);
  else{box(gB,.3*s,.16,.26*s,c,cx,G+.08,cz,ry);box(gB,.16*s,.12,.14*s,c2,cx+.03,G+.22,cz-.02,ry+.7)}}
// ---- tribes: flag colours from the Twelve Tribes list
const TRIBES=[['Reuben',0xc0392b],['Simeon',0x8a4fb0],['Levi',0x3668a8],['Judah',0xe3c33a],['Dan',0x3c9a8c],['Naphtali',0x4ea05a],['Gad',0xd4592c],['Asher',0xb8913d],['Issachar',0x8f949a],['Zebulun',0x4a90c8],['Joseph',0xa8552e],['Benjamin',0x6b3a8c]];
let tribeCount=TRIBES.map(()=>0);
// camp layout round the Tabernacle: Levi nearest; east Judah, Issachar, Zebulun; south Reuben, Simeon, Gad; west Joseph, Benjamin; north Dan, Asher, Naphtali
const WEDGES=[[345,375,3],[15,45,8],[315,345,9],[75,105,0],[45,75,1],[105,135,6],[135,180,10],[180,225,11],[255,285,4],[225,255,7],[285,315,5]];
function tribeOf(cx,cz){const dx=cx,dz=cz-.5;if(Math.hypot(dx,dz)<5.5)return 2;const a=(Math.atan2(dz,dx)*180/PI+360)%360;for(const[lo,hi,i]of WEDGES){if((a>=lo&&a<hi)||(a+360>=lo&&a+360<hi))return i}return 3}
const defStats=(k,l,f=1)=>{const n=k==='w'?1+(l>>1):1+l;return{warn:(k==='w'?4+2.2*l:1.8+.5*l)*f,n,resp:(2+.9*n)*f}};
const defLine=(k,l,f)=>{const s=defStats(k,l,f);return"Early warning "+s.warn.toFixed(1)+" tiles · "+s.n+" soldier"+(s.n>1?"s":"")+" respond within "+s.resp.toFixed(1)};
const garr=new Map();
const RINGS=new THREE.Group(),COV=new THREE.Group(),HR=new THREE.Group();S.add(RINGS,COV,HR);
const WARNC=0xf0b040,RESPC=0x40c060,clN=v=>Math.max(-N/2,Math.min(N/2,v));
function ribbon(cx,cz,R,col,dash){const n=72,pos=[],idx=[];
  for(let k=0;k<=n;k++){const a=k/n*PI*2,c=Math.cos(a),s=Math.sin(a);for(const w of[-.045,.045]){const x=cx+c*(R+w),z=cz+s*(R+w);pos.push(x,hgAt(clN(x),clN(z))+.07,z)}}
  for(let k=0;k<n;k++){if(dash&&Math.floor(k/3)%2)continue;const a=k*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}))}
function addRings(g,cx,cz,s){g.add(ribbon(cx,cz,s.warn,WARNC,true));g.add(ribbon(cx,cz,s.resp,RESPC,false))}
// hover a tower or wall (or a free tile with the tower / sentry tool) to see its two rings: dashed amber = early warning, solid green = quick response
function dmgFx(cx,cz,H,w,st,sd){if(!st)return;
  for(let i=0;i<st+1;i++){const f=Math.floor(hash(sd+i,7)*4),[a,b]=D4[f],y=G+.1+hash(sd+i,11)*Math.max(.05,H-.3),o=w/2+.012,j=(hash(sd+i,13)-.5)*w*.6;
    box(gB,a?.02:.05,Math.min(.3,H*.8),b?.02:.05,0x2a2018,cx+a*o+(a?0:j),y,cz+b*o+(b?0:j),0,a?.5:0,a?0:.5)}
  if(st>=2){for(let i=0;i<4;i++){const an=hash(sd+i,17)*PI*2,rr=w/2+.1+hash(sd+i,19)*.12;box(gB,.12,.07,.1,0x9a8a78,cx+Math.cos(an)*rr,G+.035,cz+Math.sin(an)*rr,an)}
    for(let i=0;i<2;i++){const f=Math.floor(hash(sd+i,23)*4),[a,b]=D4[f];box(gB,a?.02:.3,Math.min(.3,H*.7),b?.02:.3,0x1f1a16,cx+a*(w/2+.015),G+.15+hash(sd+i,29)*Math.max(.05,H-.4),cz+b*(w/2+.015))}}
  if(st>=3){box(gP,.2,.34,.2,0,cx+(hash(sd,5)-.5)*w*.5,G+H+.12,cz,PI/4,0,0,MG(0xff6a10));box(gB,.22,.2,.22,0x241a12,cx-.15,G+H-.05,cz+.1)}}
function births(){const seen=new Set();for(const a of animals){const fl=a.fl;if(seen.has(fl))continue;seen.add(fl);const mem=animals.filter(q=>q.fl===fl);
  if(mem.length>=2&&mem.length<8){const m=makeAnimal(Math.random()<.6,Math.random);m.scale.setScalar(.8);m.position.set(fl.x,G,fl.z);FL.add(m);
    animals.push({m,fl,sc:.8,head:m.userData.head,hx:m.userData.hx,hd:0,lie:0,slot:mem.length,gz:Math.random(),ox:(Math.random()-.5)*1.6,oz:(Math.random()-.5)*1.6,sp:.3,ph:Math.random()*6})}}
  say("Lambs and kids were born.")}
const wind={a:.8,s:.5};
function updWind(){const k=dayT/DAY*PI*2;wind.a=.8+.9*Math.sin(k+.6)+.35*Math.sin(k*3.1+1.3);wind.s=Math.max(.15,Math.min(1,.55+.3*Math.sin(k*1.7+.4)+.15*Math.sin(k*5.3)))}
function windName(){const from=(wind.a+PI)*180/PI,i=((Math.round(from/45)%8)+8)%8;return["E","SE","S","SW","W","NW","N","NE"][i]}
// ---- pillars of fire and cloud on the map edge: 3D models plus particle sprites, leaning with the wind
// ---- NEIGHBOURING GRIDS: the WCELLS x WCELLS block of 32x32 grids around the camp (low resolution, 3 samples a tile), with Mount Sinai in the northern grid
// the neighbouring world ring: WCELLS x WCELLS grids of 32x32 tiles around the camp
const WCELLS=5,WHALF=N*WCELLS/2,WS=LOWDEV?2:3,WN=N*WCELLS,WNV=WN*WS+1,SINX=6,SINZ=-N-1,SINR=13.5,SINH=12,JUMP2=1.9;
const WRG=new THREE.Group(),GRIDS=new THREE.Group();S.add(WRG,GRIDS);let NH=null,SINP=[],SIN=null,PB=[0,0,0,0];
// ring cache: the low-res neighbour world is expensive to rebuild and does not depend on
// interior sculpting, so keep the last two rings (ring ground geometry + instanced decor)
let RINGC=[];
const sst=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
function vn2(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz),h=(a,b)=>hash(a+500,b+500);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
// per grid character, blended between grid centres: hill amplitude, grass, bare rock (rows north to south, columns west to east)
function bio(k,x,z){const T=bioParam(k),fx=(x-2.5)/4+CURSITE.gx,fz=(z-2.5)/4+CURSITE.gy,ix=Math.floor(fx),iz=Math.floor(fz),fu=sst(0,1,fx-ix),fv=sst(0,1,fz-iz);
  // ring cells inside the wfc window keep the wfc code (continuity with the playable cell); beyond it the
  // real world GRID decides (the wfc grid is finite and codeAt clamps to its edge, which smeared
  // edge cells outward and turned open sea into flat land)
  const gv=(ci,cj)=>{const dx=ci-CURSITE.gx,dz=cj-CURSITE.gy,w=(CURSITE.wfc&&window.MannaLocationWFC&&dx>=-CURSITE.wfc.size/2&&dx<CURSITE.wfc.size/2&&dz>=-CURSITE.wfc.size/2&&dz<CURSITE.wfc.size/2)?window.MannaLocationWFC.codeAt(CURSITE.wfc,dx,dz):gridChar(clampCell(ci),clampCell(cj));return T[w]||0};
  return (gv(ix,iz)*(1-fu)+gv(ix+1,iz)*fu)*(1-fv)+(gv(ix,iz+1)*(1-fu)+gv(ix+1,iz+1)*fu)*fv}
const sinProf=r=>SINH*Math.pow(Math.max(0,1-r/SINR),1.5);
function sinH(x,z){if(!SINAI_SITE)return 0;const d=Math.hypot(x-SINX,z-SINZ);if(d>=SINR)return 0;const rn=.7+.3*vn2(x*.33,z*.33)+.2*(1-Math.abs(2*vn2(x*.6+3,z*.6+7)-1));return sinProf(d)*rn+Math.max(0,1-d/3.2)*1.6}
function rawH(x,z){const shared=sharedSample(x,z);if(shared)return shared.wet?G-.06:G+LV*shared.relief;const amp=bio('amp',x,z),f=.5*vn2(x*.07,z*.07)+.3*vn2(x*.16,z*.16)+.2*vn2(x*.35,z*.35);
  return Math.max(G+LV*Math.max(0,f-.4)*7*amp+JUMP2*sst(.62,.7,vn2(x*.05+9,z*.05+3))*Math.min(1,amp),G+sinH(x,z))}
function nhAt(x,z){const M=WN*WS,u=Math.max(0,Math.min(M,(x+WHALF)*WS)),v=Math.max(0,Math.min(M,(z+WHALF)*WS)),i=Math.min(M-1,Math.floor(u)),j=Math.min(M-1,Math.floor(v)),fu=u-i,fv=v-j;
  const a=NH[j*WNV+i],b=NH[j*WNV+i+1],c=NH[(j+1)*WNV+i],d=NH[(j+1)*WNV+i+1];return fu+fv<=1?a+(b-a)*fu+(c-a)*fv:d+(c-d)*(1-fu)+(b-d)*(1-fv)}
const whAt=(x,z)=>!NH||(!CURSITE.wfc&&Math.abs(x)<=N/2&&Math.abs(z)<=N/2)?hgAt(x,z):nhAt(x,z);
// the route: from the north edge of the camp grid, across to the foot of the mountain, then a gentle spiral up to the summit
function buildSinaiPath(){const P=[],ex=4,ez=-N/2-.4,fx=SINX+1.5,fz=SINZ+SINR*.88,r0=Math.hypot(fx-SINX,fz-SINZ),a0=Math.atan2(fz-SINZ,fx-SINX),n=170,hE=hgAt(ex,-N/2);
  for(let i=0;i<=24;i++){const u=i/24;P.push([ex+(fx-ex)*u,ez+(fz-ez)*u,hE+(G+sinProf(r0)-hE)*u])}
  for(let i=1;i<=n;i++){const t=i/n,r=r0*(1-t)+1.1*t,a=a0-t*PI*2.4;P.push([SINX+Math.cos(a)*r,SINZ+Math.sin(a)*r,G+sinProf(r)+.05])}
  for(let it=0;it<5;it++){const c=P.map(p=>p[2]);for(let i=0;i<P.length;i++){let s=0;for(let k=-4;k<=4;k++)s+=c[Math.max(0,Math.min(P.length-1,i+k))];P[i][2]=s/9}}
  SINP=P;PB=[Math.min(...P.map(p=>p[0]))-5,Math.max(...P.map(p=>p[0]))+5,Math.min(...P.map(p=>p[1]))-5,Math.max(...P.map(p=>p[1]))+5]}
function labelSprite(txt,w){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(30,22,14,.72)';g.fillRect(0,0,512,96);g.fillStyle='#f6e9d0';g.font='bold 34px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,48);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(w,w*96/512,1);return s}
function buildWorld(){while(WRG.children.length)WRG.remove(WRG.children[0]);while(GRIDS.children.length)GRIDS.remove(GRIDS.children[0]);
  if(SINAI_SITE)buildSinaiPath();else{SINP=[];PB=[1e9,1e9,1e9,1e9]}
  // cache key: site, seed, wfc codes (hash every code so painting invalidates), and the camp rim heights (sculpting near the rim shifts the blend seam)
  let rkey='';{let bh=0;for(let i=-N/2;i<=N/2;i+=2)bh=(bh*33+Math.round((hgAt(i,-N/2)+hgAt(i,N/2)+hgAt(-N/2,i)+hgAt(N/2,i))*40))|0;
   let gh=0;if(CURSITE.wfc&&CURSITE.wfc.grid)for(const row of CURSITE.wfc.grid){const rn=row.length;for(let c=0;c<rn;c++)gh=(gh*31+(typeof row==='string'?row.charCodeAt(c):row[c].charCodeAt(0)))|0};
   if(CURSITE.wfc)for(const h of window.MannaLocationWFC.exportRelief(CURSITE.wfc).heightLevels)gh=(gh*31+(h==null?9:h))|0;
   rkey=CURSITE.id+'|'+seed+'|'+(CURSITE.wfc?'w'+CURSITE.wfc.seed+'h'+(gh>>>0):'-')+'|'+bh}
  const hit=RINGC.find(c=>c.key===rkey);
  if(hit){NH=hit.nh;for(const m of hit.meshes)WRG.add(m)}
  else{
   if(RINGC.length>=2){const ev=RINGC.shift();if(ev.ground)ev.ground.dispose()}
   NH=new Float32Array(WNV*WNV);const PK=new Float32Array(WNV*WNV),cl2=v=>Math.max(-N/2,Math.min(N/2,v)),inMain=(x,z)=>Math.abs(x)<=N/2&&Math.abs(z)<=N/2;
  for(let iz=0;iz<WNV;iz++)for(let ix=0;ix<WNV;ix++){const x=ix/WS-WHALF,z=iz/WS-WHALF,k=iz*WNV+ix;
    if(!CURSITE.wfc&&inMain(x,z)){NH[k]=hgAt(x,z);continue}
    const bx=cl2(x),bz=cl2(z),d=Math.hypot(x-bx,z-bz),e=hgAt(bx,bz);let h=e+(rawH(x,z)-e)*sst(0,7,d);const shared=sharedSample(x,z),wt=bio('water',x,z);if(shared)h=shared.wet?G-.06:rawH(x,z);else if(wt>.05)h=G-.06*wt;
    if(x>PB[0]&&x<PB[1]&&z>PB[2]&&z<PB[3]){let bd=1e9,bi=0;for(let i=0;i<SINP.length;i++){const dx=SINP[i][0]-x,dz=SINP[i][1]-z,q=dx*dx+dz*dz;if(q<bd){bd=q;bi=i}}
      const dd=Math.sqrt(bd);h+=(SINP[bi][2]-h)*(1-sst(.7,1.9,dd));PK[k]=1-sst(.55,.95,dd)}
    NH[k]=h}
  const pos=new Float32Array(WNV*WNV*3),col=new Float32Array(WNV*WNV*3),sands=[[.9,.77,.55],[.87,.73,.52],[.91,.79,.58]],gr=[.56,.75,.37],rk=[.76,.62,.42],sc=[.62,.4,.3],pc=[.9,.8,.58],hAtN=(ix,iz)=>NH[Math.max(0,Math.min(WNV-1,iz))*WNV+Math.max(0,Math.min(WNV-1,ix))];
  for(let iz=0;iz<WNV;iz++)for(let ix=0;ix<WNV;ix++){const k=iz*WNV+ix,x=ix/WS-WHALF,z=iz/WS-WHALF,h=NH[k];pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;
    const s=sands[Math.floor(hash(ix>>2,iz>>2)*2.99)],gW=bio('grass',x,z)*(.4+.6*sst(.4,.7,vn2(x*.1+4,z*.1+2))),gx=(hAtN(ix+1,iz)-hAtN(ix-1,iz))*WS/2,gz=(hAtN(ix,iz+1)-hAtN(ix,iz-1))*WS/2,
      slope=1-1/Math.sqrt(1+gx*gx+gz*gz),rm=Math.max(sst(.12,.45,slope),bio('rock',x,z)*.4*sst(.3,.7,vn2(x*.2,z*.2)),sst(4,7,h-G)*.5),
      sm2=sst(.2,2.5,sinH(x,z)),ao=(hAtN(ix+1,iz)+hAtN(ix-1,iz)+hAtN(ix,iz+1)+hAtN(ix,iz-1))/4-h,sh=Math.min(1.05,1-Math.max(0,Math.min(.3,ao*10))+Math.max(0,Math.min(.07,-ao*8))),pk=PK[k];
    // sea tint only where the ground is actually at/below the waterline: bio() blends water between
    // grid centres, so a binary threshold painted the shore blend band (and the beach foot of coastal
    // slopes) solid teal. Gate on both the blended water value and the vertex height vs sea level.
    const wt2=bio('water',x,z),wq=sst(.3,.8,wt2)*sst(G+.005,G-.05,h);
    for(let c=0;c<3;c++){let v=s[c]+(gr[c]-s[c])*gW;v+=(rk[c]-v)*rm;v+=(sc[c]-v)*sm2*.8;v=v+(pc[c]-v)*pk;
      if(wq>0){const dk=sst(.7,1,wt2),tc=[.2,.48,.57][c]+([.16,.42,.53][c]-[.2,.48,.57][c])*dk;v=v+(tc-v)*wq}
      col[k*3+c]=Math.min(1,v*sh)}}
  const idx=[];for(let iz=0;iz<WN*WS;iz++)for(let ix=0;ix<WN*WS;ix++){const xc=(ix+.5)/WS-WHALF,zc=(iz+.5)/WS-WHALF;if(!CURSITE.wfc&&Math.abs(xc)<N/2&&Math.abs(zc)<N/2)continue;const a=iz*WNV+ix,b=a+1,c=a+WNV,d=c+1;idx.push(a,c,b,b,c,d)}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));gg.setIndex(idx);gg.computeVertexNormals();
  const gm=new THREE.Mesh(gg,gmatG);gm.receiveShadow=true;gm.castShadow=!!CURSITE.wfc;gm.name="Shared editable terrain surface";WRG.add(gm);
  // A finite cutaway around the editable parcel. No horizon-sized sea strips
  // or outer ground planes: these previously extended past the tile boundary.
  const AP=[],edge=(x,z,u,v)=>{const a=[x,nhAt(x,z),z],b=[u,nhAt(u,v),v],c=[x,-.4,z],d=[u,-.4,v];AP.push(...a,...b,...c,...c,...b,...d)};
  for(let k=0;k<WN*WS;k++){const i=k/WS-WHALF,j=(k+1)/WS-WHALF;edge(-WHALF,i,-WHALF,j);edge(WHALF,i,WHALF,j);edge(i,-WHALF,j,-WHALF);edge(i,WHALF,j,WHALF);}
  const ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.Float32BufferAttribute(AP,3));ag.computeVertexNormals();
  const ringApron=new THREE.Mesh(ag,new THREE.MeshStandardMaterial({color:0x69513b,roughness:1,side:THREE.DoubleSide}));WRG.add(ringApron);
  // sparse trees and rocks on the neighbouring grids (instanced: one draw call each)
  const rocks=[],trunks=[],crowns=[];
  for(let i=0;i<WN;i++)for(let j=0;j<WN;j++){const x=i-WHALF+.5,z=j-WHALF+.5;if(inMain(x,z))continue;const h1=hash(i+900,j+30),h2=hash(i+50,j+700),y=nhAt(x,z),jx=(h2-.5)*.8,jz=(h1-.5)*.8;
    let near=1e9;if(x>PB[0]&&x<PB[1]&&z>PB[2]&&z<PB[3])for(let q=0;q<SINP.length;q+=3)near=Math.min(near,Math.hypot(SINP[q][0]-x,SINP[q][1]-z));if(near<1.6)continue;
    if(bio('water',x,z)>.05)continue;const g=bio('grass',x,z),r=bio('rock',x,z),s=.7+h2*.7;
    if(h1<.045+.06*r)rocks.push({x:x+jx,y:y+.08,z:z+jz,sx:.35*s,sy:.22*s,sz:.3*s,ry:h2*6,c:[0x9a8a78,0xb09a7a,0xa0665a,0xc4b9a0][Math.floor(h2*3.99)]});
    else if(h1>.97-.07*g-.015){const hh=(.6+h2*.6)*s*(g>.3?1.2:1);trunks.push({x:x+jx,y:y+hh/2,z:z+jz,sx:.08,sy:hh,sz:.08,c:0x7a5a3a});crowns.push({x:x+jx,y:y+hh,z:z+jz,sx:.5*s,sy:.14,sz:.5*s,ry:h1*6,c:g>.3?0x5f8a3a:0x7d8a4a})}}
  const ringM=[];const inst=(geo,list)=>{if(!list.length)return;const m=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),list.length),d=new THREE.Object3D(),c=new THREE.Color();
    list.forEach((q,i)=>{d.position.set(q.x,q.y,q.z);d.rotation.set(0,q.ry||0,0);d.scale.set(q.sx,q.sy,q.sz);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,c.setHex(q.c))});WRG.add(m);ringM.push(m)};
  inst(gB,rocks);inst(gC,trunks);inst(gS,crowns);
  RINGC.push({key:rkey,nh:NH,ground:gg,meshes:ringM.concat([gm,ringApron])})
  }
  // route markers: stone cairns beside the path, a stone altar and flame at the summit
  const wb=(w,h,d,c,x,y,z,ry)=>{const m=new THREE.Mesh(gB,M(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=ry||0;m.castShadow=true;WRG.add(m)};
  for(let i=6;i<SINP.length;i+=14){const p=SINP[i],q=SINP[Math.min(SINP.length-1,i+1)],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1,px=p[0]-dz/l*.75,pz=p[1]+dx/l*.75,y=nhAt(px,pz);
    wb(.34,.16,.3,0xa8977f,px,y+.08,pz,i);wb(.24,.14,.22,0xb9a98f,px,y+.23,pz,i+1);wb(.14,.12,.14,0xa8977f,px,y+.36,pz,i+2)}
  let sy=0;if(SINAI_SITE){sy=nhAt(SINX,SINZ);SIN={x:SINX,y:sy+.3,z:SINZ}}else SIN=null;
  if(SINAI_SITE){wb(1.4,.3,1.4,0x8a7a65,SINX,sy+.15,SINZ);wb(.9,.2,.9,0xa8977f,SINX,sy+.4,SINZ);for(const a of[-1,1])for(const b of[-1,1])wb(.18,.7,.18,0x7a6a55,SINX+a*.62,sy+.5,SINZ+b*.62)}
  // grid marks: lines along the borders of the neighbouring grids and a label at the centre of each
  const line=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)*2),pp=[],ii=[],nx=-(z1-z0),nz=x1-x0,l=Math.hypot(nx,nz);
    for(let k=0;k<=n;k++){const u=k/n,x=x0+(x1-x0)*u,z=z0+(z1-z0)*u,y=whAt(x,z)+.12;for(const w of[-.07,.07])pp.push(x+nx/l*w,y,z+nz/l*w)}
    for(let k=0;k<n;k++){const a=k*2;ii.push(a,a+1,a+2,a+2,a+1,a+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setIndex(ii);
    GRIDS.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xfff2c8,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide})))};
  for(const v of[-N/2,N/2]){line(v,-WHALF,v,WHALF);line(-WHALF,v,WHALF,v)}
  for(let cj=-2;cj<=2;cj++)for(let ci=-2;ci<=2;ci++){const ch=LGRID(CURSITE.gx+ci*8,CURSITE.gy+cj*8);const nm=(ci===0&&cj===0)?((CURSITE.kind==='camp'?'Camp · ':'')+CURSITE.name):LNAME[ch];const sp=labelSprite("Grid ("+ci+","+cj+") · "+nm,8);sp.position.set(ci*N,whAt(ci*N,cj*N)+3.2,cj*N);GRIDS.add(sp)}
  if(SINAI_SITE){const so=labelSprite("Mount Sinai · the route climbs to the summit",9);so.position.set(SINX+6,sy*.45+4,SINZ+8);GRIDS.add(so)}}
// ---- PARTICLES: two Points objects (additive for fire and sparks, normal for smoke). Particles are stateless: position and colour come from the time and an index, so there is no per-particle bookkeeping.
const uPx={value:350};let nightK=0;
const PVS='attribute vec3 aColor;attribute float aSize;attribute float aAlpha;uniform float uPx;varying vec3 vC;varying float vA;void main(){vC=aColor;vA=aAlpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=aSize*uPx*projectionMatrix[1][1];}';
const PFS='varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-vec2(0.5))*2.0;float a=1.0-smoothstep(0.0,1.0,d);a*=a;gl_FragColor=vec4(vC,a*vA);}';
function mkPS(add,max){const g=new THREE.BufferGeometry(),ps={max,n:0,pos:new Float32Array(max*3),col:new Float32Array(max*3),siz:new Float32Array(max),alp:new Float32Array(max)};
  g.setAttribute('position',new THREE.BufferAttribute(ps.pos,3));g.setAttribute('aColor',new THREE.BufferAttribute(ps.col,3));g.setAttribute('aSize',new THREE.BufferAttribute(ps.siz,1));g.setAttribute('aAlpha',new THREE.BufferAttribute(ps.alp,1));
  const pts=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{uPx},vertexShader:PVS,fragmentShader:PFS,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));pts.frustumCulled=false;S.add(pts);ps.g=g;return ps}
const ADD=mkPS(true,4500),NOR=mkPS(false,3500);
const pe=(ps,x,y,z,r,g,b,s,a)=>{if(ps.n>=ps.max)return;const i=ps.n++,j=i*3;ps.pos[j]=x;ps.pos[j+1]=y;ps.pos[j+2]=z;ps.col[j]=r;ps.col[j+1]=g;ps.col[j+2]=b;ps.siz[i]=s;ps.alp[i]=a};
function flushPS(ps){ps.g.setDrawRange(0,ps.n);for(const k of['position','aColor','aSize','aAlpha']){const a=ps.g.getAttribute(k);if(a)a.needsUpdate=true}}
// camp fire: glowing base, 14 flame tongues that curl and cool from white-yellow to orange to red, 5 flying sparks, 7 smoke puffs drifting downwind
function fireFX(x,y,z,t,sd,s){const nF=Math.max(5,Math.round(14*PQ)),nS=Math.max(2,Math.round(5*PQ)),nM=Math.max(3,Math.round(7*PQ)),bf=Math.sqrt(14/nF);
  pe(ADD,x,y+.08*s,z,1,.42,.08,.75*s,.2+.07*Math.sin(t*9+sd));
  for(let i=0;i<nF;i++){const u=(t*1.7+i/nF+sd*.37)%1,a=sd+i*2.4+t*2.5,rr=(1-u)*.09*s*(1+.35*Math.sin(t*7+i)),c=u<.2?[1,.95,.6]:u<.55?[1,.55,.12]:[.8,.2,.05];
    pe(ADD,x+Math.cos(a)*rr+Math.sin(t*3+i)*.012*s,y+.04+u*.6*s,z+Math.sin(a)*rr,c[0],c[1],c[2],.17*s*bf*(1-u*.65),.85*Math.pow(1-u,.8))}
  for(let i=0;i<nS;i++){const u=(t*.8+i/nS+sd*.23)%1,a=sd*3+i*1.9;pe(ADD,x+Math.cos(a)*.22*u*s,y+.12+u*s,z+Math.sin(a)*.22*u*s,1,.85,.4,.045*s,1-u)}
  const dk=1-.55*nightK,dr=.5+.5*wind.s;
  for(let i=0;i<nM;i++){const u=(t*.3+i/nM+sd*.19)%1;pe(NOR,x+Math.cos(wind.a)*u*dr*.9+Math.sin(sd+i)*.05,y+.4*s+u*1.5*s,z+Math.sin(wind.a)*u*dr*.9,.3*dk,.29*dk,.28*dk,(.12+u*.4)*s,.34*(1-u)*Math.min(1,u*6))}}
// ---- pillars of fire and cloud on the map edge: translucent 3D models plus many particles, leaning with the wind
const PL=new THREE.Group();S.add(PL);let pillars=[];
// ---- PILLAR OF CLOUD BY DAY, PILLAR OF FIRE BY NIGHT (Exodus 13:21), after the supplied reference: a stylised low-poly column of swirling faceted puffs round a glowing core with spiral ribbons, plus a thin particle layer.
//      PSTY is how stylised it is (0.7 = 70 percent stylised, 30 percent particle realism). The west pillar leans toward fire (embers even by day), the east pillar toward cloud (a lit cloud even at night).
let PSTY=.7;
const PTIER=[{r:0,ring:1.1,n:5,s:.8},{r:.13,ring:1.05,n:5,s:.85},{r:.28,ring:.85,n:4,s:.8},{r:.45,ring:.7,n:4,s:.76},{r:.62,ring:.62,n:4,s:.8},{r:.78,ring:.72,n:4,s:.98},{r:.92,ring:1.05,n:5,s:1.08},{r:1,ring:.5,n:3,s:.95}],PH=10;
const PC={cloud:new THREE.Color(0xe4e0d8),lit:new THREE.Color(0xfffaf0),fire:new THREE.Color(0xff5a14),tip:new THREE.Color(0xffc14a),emC:new THREE.Color(0x2a2822),emF:new THREE.Color(0xff6a1a),core0:new THREE.Color(0xfff8e6),core1:new THREE.Color(0xffaa33),rb0:new THREE.Color(0xfff1d0),rb1:new THREE.Color(0xff8c1a)},_pc=new THREE.Color(),_pd=new THREE.Object3D();
function ribbonGeo(off,turns,w){const pos=[],idx=[],n=90;for(let k=0;k<=n;k++){const u=k/n,a=off+u*PI*2*turns,r=1.15-.35*u,y=u*PH,ww=w*(1-.55*u);for(const s of[-1,1]){const rr=r+s*ww;pos.push(Math.cos(a)*rr,y,Math.sin(a)*rr)}}
  for(let k=0;k<n;k++){const a=k*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);return g}
function makePillars(){while(PL.children.length)PL.remove(PL.children[0]);pillars=[];if(!SHOW_TABER)return;
  for(const[k,x,z]of[['both',1.2,-N/2+4]]){const P={k,x,z,y0:hgAt(x,z),tiers:[],ribbons:[]},g=new THREE.Group();g.position.set(x,P.y0,z);PL.add(g);P.g=g;
    P.coreMat=new THREE.MeshBasicMaterial({color:0xfff8e6,transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide});P.core=new THREE.Mesh(new THREE.CylinderGeometry(.55,.95,PH,14,1,true),P.coreMat);P.core.position.y=PH/2;g.add(P.core);
    PTIER.forEach((T,ti)=>{const mat=new THREE.MeshStandardMaterial({color:0xe4e0d8,flatShading:true,transparent:true,roughness:1,emissive:0x2a2822,emissiveIntensity:.2}),inst=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),mat,T.n),pf=[];
      inst.frustumCulled=false;g.add(inst);for(let i=0;i<T.n;i++)pf.push({a:i/T.n*PI*2+ti*.7,sp:(.3+hash(ti*7+i,3)*.4)*(ti%2?-1:1),ph:hash(ti,i+9)*6,bob:.08+hash(i,ti+21)*.1});P.tiers.push({T,mat,inst,pf})});
    for(let i=0;i<3;i++){const m=new THREE.MeshBasicMaterial({color:0xfff1d0,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),r=new THREE.Mesh(ribbonGeo(i*2.1,2.2,.2),m);r.userData.sp=.35+i*.12;g.add(r);P.ribbons.push({mesh:r,mat:m})}
    P.light=new THREE.PointLight(0xffc880,0,22);P.light.position.y=PH*.35;g.add(P.light);pillars.push(P)}}
function updPillars(t,fr){const dt=Math.min(.1,t-(updPillars.lt||t));updPillars.lt=t;
  const real=1-PSTY,keep=Math.max(.28,1-Math.pow(real,1.2)*.62),flick=.85+.15*Math.sin(t*11)+.07*Math.sin(t*23),wx=Math.cos(wind.a)*wind.s*2,wz=Math.sin(wind.a)*wind.s*2,
    nCl=Math.round(110*PQ*real),nFi=Math.round(140*PQ*real),nSp=Math.round(60*PQ*real),nEm=Math.round(40*PQ*real),nRg=Math.max(6,Math.round(24*PQ*real)),nLk=Math.round(30*PQ*real);
  for(const P of pillars){const fire=nightK>.45,nm=fire?Math.min(1,nightK*1.2+.28):nightK*.85,lean=h=>{const s=Math.pow(Math.min(1.2,h/PH),1.55);return[wx*s,wz*s]};
    // stylised core
    P.core.visible=PSTY>.001;P.coreMat.color.copy(PC.core0).lerp(PC.core1,nm);P.coreMat.opacity=(.36+.44*nm)*keep;const cp=1+Math.sin(t*5)*.06;P.core.scale.set(cp,1,cp);P.core.position.set(wx*.45,PH/2,wz*.45);
    // faceted puffs, one instanced mesh per tier: they swirl, bob, pulse and shift downwind, and change from cloud to fire with the night
    for(const tr of P.tiers){const T=tr.T,m=tr.mat;
      m.color.copy(PC.cloud).lerp(PC.lit,.35+T.r*.65);_pc.copy(PC.fire).lerp(PC.tip,Math.min(1,T.r*1.25));m.color.lerp(_pc,nm);m.emissive.copy(PC.emC).lerp(PC.emF,nm);
      m.emissiveIntensity=((.12+.25*(1-T.r))*(1-nm)+.85*flick*nm)*keep;m.opacity=(.96-.12*nm)*keep;tr.inst.visible=m.opacity>.05&&PSTY>.001;
      const sh=Math.pow(T.r,1.55);
      tr.pf.forEach((p,i)=>{p.a+=dt*p.sp;const rad=T.ring+Math.sin(t*2.2+p.ph)*.07,y=T.r*PH+Math.sin(t*1.8+p.ph)*p.bob,sc=T.s*(1+Math.sin(t*2.5+p.ph)*.08)*(1-real*.22);
        _pd.position.set(Math.cos(p.a)*rad+wx*sh,y,Math.sin(p.a)*rad+wz*sh);_pd.rotation.set(0,p.a*.7,Math.sin(t*1.4+p.ph)*.14);_pd.scale.setScalar(Math.max(.4,sc));_pd.updateMatrix();tr.inst.setMatrixAt(i,_pd.matrix)});
      tr.inst.instanceMatrix.needsUpdate=true}
    for(const rb of P.ribbons){rb.mesh.rotation.y+=dt*rb.mesh.userData.sp;rb.mesh.position.x=wx*.4;rb.mesh.position.z=wz*.4;rb.mat.color.copy(PC.rb0).lerp(PC.rb1,nm);rb.mat.opacity=(.16+.56*nm)*keep;rb.mesh.visible=rb.mat.opacity>.02&&PSTY>.001}
    P.light.intensity=fire?(.3+1.7*nm+.18*Math.sin(t*13))*keep:.6*nm*keep;
    // thin particle layer (the realistic 30 percent): flames and sparks weighted by the night, smoke weighted by the day
    const nF2=Math.round(nFi*nm),nC2=Math.round(nCl*(1-nm)),k2=.62+.38*(1-nightK);
    for(let i=0;i<nF2;i++){const u=(t*.42+i/nF2)%1,a=u*10+t*1.8+i*.7,rr=(.55+.35*Math.sin(u*PI))*(1-.3*u),[lx,lz]=lean(u*PH),c=u<.12?[1,.97,.7]:u<.45?[1,.62,.16]:[.85,.24,.07];
      pe(ADD,P.x+lx+Math.cos(a)*rr,P.y0+.15+u*PH,P.z+lz+Math.sin(a)*rr,c[0],c[1],c[2],.5*(1-u*.55),.8*Math.pow(1-u,.7))}
    for(let i=0;i<Math.round(nSp*nm);i++){const u=(t*.55+i*.137)%1,a=i*2.4,[lx,lz]=lean(u*PH);pe(ADD,P.x+lx+Math.cos(a)*(.3+u*1.6),P.y0+.5+u*(PH-.5)-u*u*1.2,P.z+lz+Math.sin(a)*(.3+u*1.6),1,.85,.45,.06,(1-u)*.9)}
    for(let i=0;i<Math.round(nEm*nm);i++){const u=(t*.18+i/Math.max(1,Math.round(nEm*nm)))%1,[lx,lz]=lean(PH),dr=u*6;pe(ADD,P.x+lx+Math.cos(wind.a)*dr+Math.sin(i*5.1)*1.2*u,Math.max(P.y0+.1,P.y0+PH-u*(PH+.2)+Math.sin(t*3+i)*.1),P.z+lz+Math.sin(wind.a)*dr+Math.cos(i*3.7)*1.2*u,1,.55,.2,.05,.9*(1-u)*Math.min(1,u*8))}
    if(nm>.05)for(let r=0;r<2;r++){const u=(t*.4+r/2)%1,rad=.8+u*3,al=.5*(1-u)*(1-u)*nm;for(let j=0;j<nRg;j++){const a=j/nRg*PI*2+r;pe(ADD,P.x+Math.cos(a)*rad,P.y0+.15,P.z+Math.sin(a)*rad,1,.5,.15,.3,al)}}
    for(let i=0;i<nC2;i++){const u=(t*.09+i/nC2)%1,a=u*7+i*1.3+t*.25,rr=(.5+.5*Math.sin(u*PI)+.3*u)*(.6+.4*Math.sin(i)),[lx,lz]=lean(u*PH);pe(NOR,P.x+lx+Math.cos(a)*rr,P.y0+.4+u*PH,P.z+lz+Math.sin(a)*rr,.9*k2,.88*k2,.85*k2,.7+u*1.6,.5*(1-u)*Math.min(1,u*10)*(1-nm))}
    if(!fire){ // lightning inside the cloud: a flash, a zig-zag bolt and a brief blue light on the ground
      const ev=Math.floor(t*.32),ph=(t*.32)%1;let fl=0;
      if(ph<.09&&nLk>0){fl=1-ph/.09;const[lx,lz]=lean(PH*.7),bx=P.x+lx+(hash(ev,3)-.5)*2,bz=P.z+lz+(hash(ev,5)-.5)*2;pe(ADD,P.x+lx,P.y0+PH*.7,P.z+lz,.8,.85,1,6,.5*fl);
        for(let j=0;j<14;j++){const s=j/13;pe(ADD,bx+Math.sin(ev*9+j*1.7)*.5*(1-s*.3),P.y0+PH*.8-s*PH*.8,bz+Math.cos(ev*7+j*1.3)*.5*(1-s*.3),.75,.85,1,.28,.9*fl)}}
      P.light.intensity+=4*fl}}}
// Mount Sinai summit: a big flame and a smoke column that rolls off downwind, with occasional flashes in the cloud
function sinaiFX(t){if(!SIN)return;fireFX(SIN.x,SIN.y,SIN.z,t,3.3,2.2);const k=.55+.45*(1-nightK);
  const nE=Math.max(20,Math.round(90*PQ));for(let i=0;i<nE;i++){const u=(t*.1+i/nE)%1,a=u*8+i*1.9+t*.3,rr=.5+u*2.2,w=u*3*(.3+wind.s);pe(NOR,SIN.x+Math.cos(wind.a)*w+Math.cos(a)*rr,SIN.y+.6+u*7,SIN.z+Math.sin(wind.a)*w+Math.sin(a)*rr,.5*k,.48*k,.46*k,1+u*2.2,.55*(1-u)*Math.min(1,u*8))}
  pe(ADD,SIN.x,SIN.y+3.5,SIN.z,1,.9,.6,4,Math.max(0,Math.sin(t*1.3)*Math.sin(t*3.7+1))*.3)}
function updFX(t,fr){nightK=(fr>=.8||fr<.06)?1:fr>=.7?(fr-.7)/.1:fr<.12?(.12-fr)/.06:0;ADD.n=0;NOR.n=0;
  for(const f of fireList)fireFX(f.x,f.y,f.z,t,f.x*7.3+f.z*3.1,f.s);updPillars(t,fr);sinaiFX(t);flushPS(ADD);flushPS(NOR);uPx.value=innerHeight*.5*dpr}
let grainN=0,grainCap=0,grainRate=0,grainTxt="";
// ---- quality tiers and adaptive performance (for older devices): resolution, shadows, particles and the ground shader step down automatically when the frame rate is low
const TIERS=[{n:'Low',dpr:.9,sh:0,pq:.35,lite:true,every:4},{n:'Medium',dpr:1.25,sh:2048,pq:.6,lite:false,every:4},{n:'High',dpr:2,sh:3072,pq:1,lite:false,every:3}];
let tier=LOWDEV?0:(MOBILE||CORES<=4)?1:2,qMode='auto',shF=0,shEvery=3,PQ=1,perf={t:0,n:0,slow:0,fast:0,cool:0},fpsTxt="";
function setGroundLite(l){if(!gmatG||!groundShaders.full)return;gmatG.onBeforeCompile=l?groundShaders.lite:groundShaders.full;gmatG.needsUpdate=true}
function applyQuality(q){tier=Math.max(0,Math.min(2,q));const c=TIERS[tier];dpr=Math.min(c.dpr,dprCap);R.setPixelRatio(dpr);R.setSize(innerWidth,innerHeight);PQ=c.pq;shEvery=c.every;
  if(c.sh){sun.castShadow=true;if(sun.shadow.mapSize.x!==c.sh){sun.shadow.mapSize.set(c.sh,c.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}}else sun.castShadow=false;
  setGroundLite(c.lite);R.shadowMap.needsUpdate=true}
function setQMode(m){qMode=m;if(m!=='auto')applyQuality(m);$('ql').textContent='Quality: '+(m==='auto'?'Auto':TIERS[m].n);perf.slow=perf.fast=0}
function perfTick(raw){perf.t+=raw;perf.n++;if(perf.t<1.5)return;const avg=perf.t/perf.n,fps=Math.round(1/avg);perf.t=0;perf.n=0;
  if(qMode==='auto'){if(avg>1/30){perf.slow++;perf.fast=0}else if(avg<1/57){perf.fast++;perf.slow=0}else{perf.slow=0;perf.fast=0}
    if(perf.slow>=2&&tier>0){applyQuality(tier-1);perf.slow=0;perf.cool=8}
    else if(perf.slow>=3&&tier===0&&dpr>.7){dpr=Math.max(.7,dpr-.1);R.setPixelRatio(dpr);R.setSize(innerWidth,innerHeight);perf.slow=0}
    else if(perf.fast>=8&&tier<2&&perf.cool<=0){applyQuality(tier+1);perf.fast=0}
    if(perf.cool>0)perf.cool--}
  fpsTxt=fps+" fps · "+TIERS[tier].n+(qMode==='auto'?" (auto)":"")+" · "+dpr.toFixed(2)+"x";$('fps').textContent=fpsTxt}
const clk=new THREE.Clock(),v3=new THREE.Vector3();
function loop(){const raw=clk.getDelta(),dt=Math.min(raw,.05),t=clk.elapsedTime;perfTick(raw);dayT+=dt;grainN=Math.min(grainCap,grainN+grainRate*dt);{const gt=Math.floor(grainN)+"/"+grainCap;if(gt!==grainTxt){grainTxt=gt;$('grainn').textContent="Grain "+gt}}moveFlocks(dt,t);
  {const dn=Math.floor(dayT/DAY)+1,fr=(dayT%DAY)/DAY,lbl="Day "+dn+" · "+(fr<.08?"dawn":fr<.3?"morning":fr<.55?"midday":fr<.75?"afternoon":fr<.88?"dusk":"night")+" · wind from "+windName();updWind();skyAt(fr);updFX(t,fr);if(dn!==lastDay){lastDay=dn;births()}if(lbl!==lastDayTxt){lastDayTxt=lbl;$('dayn').textContent=lbl}}
  for(const s of smoke){const u=(t*.25+s.ph)%1;s.m.position.y=s.y+u*.9;s.m.scale.setScalar(.08+u*.2);s.m.material.opacity=.55*(1-u)}
  for(const f of flags){f.g.rotation.y=-wind.a+Math.sin(t*1.7+f.ph)*(.1+.22*wind.s);f.c.rotation.z=-(1-wind.s)*1.0+Math.sin(t*5+f.ph)*.07*wind.s;f.t.rotation.y=Math.sin(t*7+f.ph)*(.2+.6*wind.s);f.t.rotation.z=Math.sin(t*6+f.ph)*.15*wind.s}
  if(++shF>=shEvery){shF=0;R.shadowMap.needsUpdate=true}
  cam();R.render(S,C);
  raf=requestAnimationFrame(loop)}
// ======================= adapter: modal mounting + API =======================
function openScene(host,site){
  if(!host||!site||!window.THREE)return false;
  CURSITE={};const cl=site.wfcOrigin||locate(site);
  LASTHOST=host;LASTSITE=site;
  CURSITE={id:site.id||"site",name:site.name||"",
    gx:cl[0],gy:cl[1],wfc:site.wfcTerrain||null,tabernacle:site.tabernacle,
    capacity:site.capacity||60000,kind:site.kind===undefined?"camp":site.kind,foe:site.foe||""};
  outer.visible=!CURSITE.wfc;
  const half=(CURSITE.wfc?.size||40)*2;
  R.clippingPlanes=CURSITE.wfc?[new THREE.Plane(new THREE.Vector3(1,0,0),half),new THREE.Plane(new THREE.Vector3(-1,0,0),half),new THREE.Plane(new THREE.Vector3(0,0,1),half),new THREE.Plane(new THREE.Vector3(0,0,-1),half)]:[];
  if(CURSITE.wfc)S.background.setHex(0x160f09);
  SHOW_TAB=CURSITE.kind==="camp";
  // the tabernacle and its pillar stand only from Sinai onwards (Exodus 40:17)
  SHOW_TABER=SHOW_TAB&&CURSITE.tabernacle!==false;
  SINAI_SITE=CURSITE.id==="sinai"&&!CURSITE.wfc;
  seed=CURSITE.wfc?CURSITE.wfc.seed:(SEEDOV!=null?SEEDOV:(1+hashStr(CURSITE.id)%99989));
  if(!setHost(host))return false;
  proj();
  while(T.children.length)T.remove(T.children[0]);
  flags.length=0;fireList.length=0;smoke.length=0;tabLabel=null;OSET=new Set();
  dayT=12;lastDayTxt="";lastDay=1;
  if(raf){cancelAnimationFrame(raf);raf=0}
  applyQuality(tier);
  try{gen()}catch(e){console.error("Manna3D gen failed",e);return false}
  zoom=CURSITE.wfc?.115:.85;proj()
  loop();
  return true}
function closeScene(){if(raf){cancelAnimationFrame(raf);raf=0}
  if(R&&R.domElement&&R.domElement.parentNode)R.domElement.parentNode.removeChild(R.domElement)}
function zoomBy(f){zoom=Math.max(.10,Math.min(2.4,zoom*f));proj()}
function resetView(){yaw=yawT=PI/4;zoom=CURSITE.wfc?.115:.85;tgt.x=0;tgt.z=.5;proj()}
function orbitBy(d){yawT+=d*PI/12}
function resize(){proj()}

// ======================= adapter: modal mounting + API =======================
let SEEDOV=null,LASTSITE=null,LASTHOST=null;
function setHost(host){HOST=(typeof host==="string")?document.getElementById(host):host;
  if(!HOST)return false;
  if(R.domElement.parentNode!==HOST)HOST.appendChild(R.domElement);
  const el=R.domElement;
  el.style.width="100%";el.style.height="100%";el.style.display="block";
  el.style.touchAction="none";el.style.outline="none";
  return true}
let SCULPT_MODE=false,sculptCb=null;
let PAN_MODE=false;
function wirePointer(){const el=R.domElement;let pd=null,stroke=false;
  el.addEventListener('pointerdown',e=>{if(e.button!==0&&e.button!==2)return;
    try{el.setPointerCapture(e.pointerId)}catch(_){}
    if(SCULPT_MODE&&sculptCb&&e.button===0&&!e.shiftKey){stroke=!!sculptCb('down',pickAt(e.clientX,e.clientY));pd=null;return}
    pd={x:e.clientX,y:e.clientY};});
  el.addEventListener('pointermove',e=>{if(stroke){sculptCb?.('move',pickAt(e.clientX,e.clientY));return}if(!pd)return;
    const dx=e.clientX-pd.x,dy=e.clientY-pd.y;pd={x:e.clientX,y:e.clientY};
    if(PAN_MODE||e.shiftKey||e.buttons===2)panBy(dx,dy);else yawT+=dx*.0075;});
  const finish=()=>{const active=stroke;stroke=false;pd=null;if(active)sculptCb?.('up',null)};
  el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);el.addEventListener('lostpointercapture',finish);
  el.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY<0?1.12:1/1.12)},{passive:false});
  el.addEventListener('contextmenu',e=>e.preventDefault())}

function regen(ns){if(ns!=null)SEEDOV=ns;if(LASTHOST&&LASTSITE)openScene(LASTHOST,LASTSITE)}
function panByWorld(dx,dz){tgt.x+=dx;tgt.z+=dz;const m=N*(WCELLS/2+.2);tgt.x=Math.max(-m,Math.min(m,tgt.x));tgt.z=Math.max(-m,Math.min(m,tgt.z))}
wirePointer();
function projectCell(x,z){const px=(x-(CURSITE.wfc?.size||40)/2+.5)*4,pz=(z-(CURSITE.wfc?.size||40)/2+.5)*4;cam();C.updateMatrixWorld(true);const q=new THREE.Vector3(px,whAt(px,pz),pz).project(C);const r=R.domElement.getBoundingClientRect();return {x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2};}
return{projectCell,open:openScene,close:closeScene,zoom:zoomBy,reset:resetView,orbit:orbitBy,pick:pickAt,camState:camGet,setCam:camSet,setSculptMode:(on,cb)=>{SCULPT_MODE=!!on;for(const guide of GRIDS.children)if(guide.isMesh)guide.visible=!on;R.domElement.style.cursor=on?"crosshair":"grab";sculptCb=on?cb||sculptCb:null},resize:resize,pan:panByWorld,regen:regen,setPanMode:value=>{PAN_MODE=!!value}};
})();