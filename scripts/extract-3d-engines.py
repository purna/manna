#!/usr/bin/env python3
"""Extract the Desert Outpost v11 engine (location scenes) and the Desert
Siege-17 engine (attackable city scenes) into standalone classic scripts for
examples/location/index.html.  Terrain, vegetation, dunes, water and
neighbourhood labels are driven by the real world GRID around each site.

Generated files (do not edit by hand):
  examples/location/locations-3d.js   -> window.Manna3D    (camps / journey stations)
  examples/location/cities-3d.js      -> window.MannaSiege (cities the player attacks)
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EX = os.path.join(ROOT, "examples")

def read_lines(path):
    with open(path, encoding="utf-8") as f:
        return f.read().split("\n")

def cut_ranges(lines, ranges):
    drop = set()
    for a, b in ranges:
        drop.update(range(a, b + 1))
    return [l for i, l in enumerate(lines, 1) if i not in drop]

def apply_reps(text, reps):
    for old, new in reps:
        n = text.count(old)
        if n != 1:
            raise SystemExit("ANCHOR COUNT %d (expected 1): %r" % (n, old[:100]))
        text = text.replace(old, new)
    return text

# ----------------------------------------------------------------------------
HEADER = """/* GENERATED FILE - do not edit by hand; run scripts/extract-3d-engines.py */
/* @@TITLE@@
   Terrain, vegetation, dunes, water and neighbourhood labels are driven by the
   real world GRID around each site (window.GRID, 108x108 biome characters). */
@@API@@=(function(){
"use strict";
const WGRID=()=>(window.GRID||window.MANNA_LOCATION_GRID||[]);
let HOST=null,CURSITE={{}};
const M3ID={{}};
const $=id=>M3ID[id]||(M3ID[id]={{style:{{}},textContent:"",innerHTML:"",className:"",
  classList:{{toggle(){{}},add(){{}},remove(){{}}}}}});
const LNAME={S:"The Great Sea",s:"Shallows",B:"Shore sand",D:"Open desert",K:"Dune field",
  C:"Scrubland",H:"Hills",M:"Mountains",O:"Oasis",G:"Grassy plain"};
const AMPEX={{S:.05,s:.05,B:.3,D:.35,K:.22,C:.55,H:.95,G:.3,O:.3,M:1.25}};
const GRASEX={{G:1,O:1,C:.4,s:.15,S:0,B:0,D:0,K:0,H:.1,M:0}};
const ROCEX={{H:.5,M:.5,D:.05,C:.15,K:.1,G:0,O:0,S:0,s:0,B:.1}};
const WATEX={{S:1,s:.7,B:0,D:0,K:0,C:0,H:0,M:0,G:0,O:0}};
const bioParam=k=>k==="amp"?AMPEX:k==="grass"?GRASEX:k==="rock"?ROCEX:WATEX;
const gridChar=(cx,cz)=>{{const E=(CURSITE&&window.SCENE_BIOME_EDITS)?window.SCENE_BIOME_EDITS[CURSITE.id]:null;if(E){{const v=E[(cx-CURSITE.gx)+","+(cz-CURSITE.gy)];if(v)return v}}const row=WGRID()[cz];return row?(row[cx]||"D"):"D"}};
const clampCell=v=>Math.max(0,Math.min(107,v));
const LGRID=(cx,cz)=>gridChar(clampCell(cx),clampCell(cz));
function hashStr(s){{let h=9;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),387420489);return(h>>>0)%99991}}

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
"""
HEADER=HEADER.replace("{{","{").replace("}}","}")

ADAPTER_COMMON = """
// ======================= adapter: modal mounting + API =======================
let SEEDOV=null,LASTSITE=null,LASTHOST=null;
function setHost(host){HOST=(typeof host==="string")?document.getElementById(host):host;
  if(!HOST)return false;
  if(R.domElement.parentNode!==HOST)HOST.appendChild(R.domElement);
  const el=R.domElement;
  el.style.width="100%";el.style.height="100%";el.style.display="block";
  el.style.touchAction="none";el.style.outline="none";
  return true}
function wirePointer(){const el=R.domElement;let pd=null;
  el.addEventListener("pointerdown",e=>{pd={x:e.clientX,y:e.clientY};try{el.setPointerCapture(e.pointerId)}catch(_){}} );
  el.addEventListener("pointermove",e=>{if(!pd)return;const dx=e.clientX-pd.x,dy=e.clientY-pd.y;pd={x:e.clientX,y:e.clientY};
    if(e.shiftKey||e.buttons===2)panBy(dx,dy);else yawT+=dx*.0075});
  el.addEventListener("pointerup",()=>{pd=null});
  el.addEventListener("pointercancel",()=>{pd=null});
  el.addEventListener("wheel",e=>{e.preventDefault();zoomBy(e.deltaY<0?1.12:1/1.12)},{passive:false});
  el.addEventListener("contextmenu",e=>e.preventDefault())}
"""

# ============================================================================
# 1) Desert Outpost v11 -> locations-3d.js
# ============================================================================
src = read_lines(os.path.join(EX, "desert-outpost", "Desert Outpost_v11.html"))
src = src[532:1379]  # script body only (lines 533..1379)
body = cut_ranges(src, [
    (57, 64),      # tipText
    (421, 440),    # updHud, $, ray/pick/hov, updInv, COST, pay, act
    (444, 453),    # pointer listeners + handleMove (panBy kept)
    (455, 457),    # tool buttons, raid buttons, new-map button
    (459, 461),    # export button, keydown, resize listeners
    (567, 568),    # updTribes
    (572, 580),    # makeSoldier, syncGarrison
    (590, 611),    # hoverRings, buildCov, refreshProt, toggleProt, buildDefs
    (618, 631),    # makeRaider..hitStruct
    (636, 684),    # updateRaids
])
text = "\n".join(body)
text = "\n".join(l if not l.startswith("  buildDefs();updTribes();updInv();hudCore=") else "}" for l in text.split("\n"))

PRELUDE = r"""let PD=false,pr=0,ox=-99,oz=-99,OSET=new Set(),SHOW_TAB=true,SINAI_SITE=false,raf=0;
function bioAt(x,z){const cx=CURSITE.gx+Math.floor((x-N/2)/4),cz=CURSITE.gy+Math.floor((z-N/2)/4);
  return LGRID(cx,cz)}
"""

NEW_BIOME = r"""  // ---- water / grass / palms from the real world grid --------------------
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
"""

NEW_TERRAIN = r"""  // ---- hills & mesas from the real world grid ----------------------------
  const tp=[r()*9,r()*9,r()*9,r()*9];
  for(let x=0;x<N;x++){ter[x]=[];hl[x]=[];mesa[x]=[];for(let z=0;z<N;z++){
    const f=.5+.25*Math.sin(x*.21+tp[0])*Math.cos(z*.17+tp[1])+.2*Math.sin((x+z)*.13+tp[2])+.1*Math.sin(x*.4+tp[3])*Math.sin(z*.35+tp[0]);
    const b=bioAt(x,z);let L=f>.8?2:f>.62?1:0,ms=false;
    if(b==="H")L=hash(x+1,z+2)<.3?2:1;
    else if(b==="M"){ms=true;L=0}
    else if(b==="G"||b==="C")L=f>.8?1:0;
    else if(b==="O"||b==="B"||b==="K"||b==="s"||b==="S")L=0;
    if(Math.hypot(x-mid,z-mid)<9||(PD&&Math.hypot(x-ox,z-oz)<pr+3.5)||kind[x][z]){L=0;ms=false}
    hl[x][z]=L;mesa[x][z]=ms;ter[x][z]=ms?Math.min(3,L+2):L}}"""

OLD_BIOME = r"""  // oasis: a pond (kind W) ringed by grass
  const ang=r()*PI*2,od=11+r()*2,ox=Math.max(5,Math.min(N-6,Math.round(mid+Math.cos(ang)*od))),oz=Math.max(5,Math.min(N-6,Math.round(mid+Math.sin(ang)*od))),pr=1.7+r()*.6;
  for(let x=0;x<N;x++)for(let z=0;z<N;z++){const d=Math.hypot(x-ox,z-oz);if(d<pr){gtype[x][z]=2;kind[x][z]='W'}else if(d<pr+1.8){gtype[x][z]=1;ring.add(x+","+z)}}
  // a few small grass patches
  for(let i=0;i<3;i++){const px=3+Math.floor(r()*(N-6)),pz=3+Math.floor(r()*(N-6)),rr=1.1+r()*.9;
    if(Math.hypot(px-mid,pz-mid)<7||Math.hypot(px-ox,pz-oz)<6)continue;
    for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(Math.hypot(x-px,z-pz)<rr&&!gtype[x][z]&&!kind[x][z])gtype[x][z]=1}
  // terrain: gentle hills plus a few mesas. Mesa edges become rounded cliffs (blurred mask, then steepened) so corners are round, both convex and concave. Flat round the Tabernacle, camp and oasis.
  const tp=[r()*9,r()*9,r()*9,r()*9],mes=[];for(let i=0;i<3;i++){const a=r()*PI*2,d=10+r()*4;mes.push([mid+Math.cos(a)*d,mid+Math.sin(a)*d,2.2+r()*1.6,r()*6])}
  for(let x=0;x<N;x++){ter[x]=[];hl[x]=[];mesa[x]=[];for(let z=0;z<N;z++){
    const f=.5+.25*Math.sin(x*.21+tp[0])*Math.cos(z*.17+tp[1])+.2*Math.sin((x+z)*.13+tp[2])+.1*Math.sin(x*.4+tp[3])*Math.sin(z*.35+tp[0]);let L=f>.8?2:f>.62?1:0,ms=false;
    for(const[mx,mz,mr,ph]of mes){const d=Math.hypot(x-mx,z-mz),an=Math.atan2(z-mz,x-mx);if(d<mr*(.85+.2*Math.sin(an*3+ph)))ms=true}
    if(Math.hypot(x-mid,z-mid)<9||Math.hypot(x-ox,z-oz)<pr+3.5||kind[x][z]){L=0;ms=false}
    hl[x][z]=L;mesa[x][z]=ms;ter[x][z]=ms?Math.min(3,L+2):L}}"""

NEW_TENTS = r"""  // tent count follows the size of the population (site capacity): up to 1000 tents filling the central pane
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
  }"""

OLD_TENTS = r"""  [[10,12,'w',2],[13,12,'w',2],[11,13,'s'],[12,13,'s'],[11,14,'s']].forEach(([x,z,k,l])=>{if(!kind[x][z]){kind[x][z]=k;lvl[x][z]=l||0}});
  // a bigger starter camp: two tents per tribe wedge round the Tabernacle, plus Levite tents beside it
  const tentAt=(x,z)=>{if(x>=1&&z>=1&&x<N-1&&z<N-1&&!kind[x][z]&&!palm[x][z]&&gtype[x][z]===0&&dune[x][z]<0){kind[x][z]='t';lvl[x][z]=1}};
  for(const a of[0,30,60,90,120,157,202,240,270,300,330])for(const[rr,da]of(LOWDEV?[[7,0]]:[[6.3,0],[7.9,5]])){const an=(a+da)*PI/180;tentAt(Math.round(15.5+Math.cos(an)*rr),Math.round(16+Math.sin(an)*rr))}
  [[15,13],[17,13],[19,13],[13,19],[15,19],[17,19]].forEach(([x,z])=>tentAt(x,z));
  [[20,12,2],[11,20,1]].forEach(([x,z,l])=>{if(!kind[x][z]&&!palm[x][z]&&gtype[x][z]===0&&dune[x][z]<0){kind[x][z]='g';lvl[x][z]=l}}); // two starter grain stores"""

NEW_BIO = r"""function bio(k,x,z){const T=bioParam(k),fx=(x-2.5)/4+CURSITE.gx,fz=(z-2.5)/4+CURSITE.gy,ix=Math.floor(fx),iz=Math.floor(fz),fu=sst(0,1,fx-ix),fv=sst(0,1,fz-iz);
  const gv=(ci,cj)=>T[LGRID(ci,cj)]||0;
  return (gv(ix,iz)*(1-fu)+gv(ix+1,iz)*fu)*(1-fv)+(gv(ix,iz+1)*(1-fu)+gv(ix+1,iz+1)*fu)*fv}"""

OLD_BIO2 = r"""const BIOME={amp:[[1,1,1.2],[.35,1,1.1],[1.3,.8,.3]],grass:[[0,0,0],[0,0,.6],[0,.2,0]],rock:[[.5,.4,.4],[0,0,0],[.5,0,0]]};
const GNAMES=[["Rocky badlands","Mount Sinai","Mesas"],["Dunes","Your camp","Green valley"],["Mesas","Hills","Dunes"]];
function bio(k,x,z){const i=Math.max(0,Math.min(1.999,(x+N/2)/N-.5+1)),j=Math.max(0,Math.min(1.999,(z+N/2)/N-.5+1)),a=Math.floor(i),b=Math.floor(j),fu=sst(0,1,i-a),fv=sst(0,1,j-b),T=BIOME[k];
  return(T[b][a]*(1-fu)+T[b][a+1]*fu)*(1-fv)+(T[b+1][a]*(1-fu)+T[b+1][a+1]*fu)*fv}"""

reps = [
    ("R.shadowMap.needsUpdate=true;document.body.appendChild(R.domElement);",
     "R.shadowMap.needsUpdate=true;"),
    ("function proj(){const a=innerWidth/innerHeight,v=9.5/zoom;Object.assign(C,{left:-v*a,right:v*a,top:v,bottom:-v,near:.1,far:120});C.updateProjectionMatrix()}",
     "function proj(){const w2=HOST?HOST.clientWidth:innerWidth,h2=HOST?HOST.clientHeight:innerHeight;if(w2&&h2)R.setSize(w2,h2);const a=(w2||16)/(h2||9),v=9.5/zoom;Object.assign(C,{left:-v*a,right:v*a,top:v,bottom:-v,near:.1,far:120});C.updateProjectionMatrix()}"),
    ("function panBy(dx,dy){const s=2*(9.5/zoom)/innerHeight,",
     "function panBy(dx,dy){const s=2*(9.5/zoom)/(HOST?HOST.clientHeight:innerHeight),"),
    (OLD_BIOME, NEW_BIOME + "\n" + NEW_TERRAIN),
    ("pens=[];\n  for(let n=0;n<500&&pens.length<4;n++){",
     "pens=[];\n  for(let n=0;SHOW_TAB&&n<500&&pens.length<4;n++){"),
    ("gtype[x][z]!==0||palm[x][z]||dune[x][z]>=0||ter[x][z]!==ter[x0+cs[0][0]][z0+cs[0][1]]||Math.hypot(x-mid,z-mid)<10}))continue;",
     "gtype[x][z]!==0||(bioAt(x,z)!=='K'&&r()>.3)||palm[x][z]||dune[x][z]>=0||ter[x][z]!==ter[x0+cs[0][0]][z0+cs[0][1]]||Math.hypot(x-mid,z-mid)<10}))continue;"),
    ("const tf=[],fixd=(x,z)=>kind[x][z]||Math.hypot(x-mid,z-mid)<9||Math.hypot(x-ox,z-oz)<pr+3.5;",
     "const tf=[],fixd=(x,z)=>kind[x][z]||Math.hypot(x-mid,z-mid)<9||(PD&&Math.hypot(x-ox,z-oz)<pr+3.5);"),
    ("palm[x][z]=(hash(x,z)<.04&&gtype[x][z]===0)||(ring.has(x+\",\"+z)&&hash(x+71,z+13)<.4);",
     "palm[x][z]=(hash(x,z)<.04&&gtype[x][z]===0)||(ring.has(x+\",\"+z)&&hash(x+71,z+13)<.4)||(OSET.has(x+\",\"+z)&&hash(x+71,z+13)<.55);"),
    ("for(let x=TB.x0;x<TB.x0+TB.w;x++)for(let z=TB.z0;z<TB.z0+TB.l;z++)kind[x][z]='T';",
     "if(SHOW_TAB)for(let x=TB.x0;x<TB.x0+TB.w;x++)for(let z=TB.z0;z<TB.z0+TB.l;z++)kind[x][z]='T';"),
    (OLD_TENTS, NEW_TENTS),
    ("smoke.length=0;\n  {const x0=TB.x0,", "smoke.length=0;\n  if(SHOW_TAB){const x0=TB.x0,"),
    ("for(const pn of pens){const xa=W(pn.x0)-.5,", "for(const pn of SHOW_TAB?pens:[]){const xa=W(pn.x0)-.5,"),
    ("for(const[k,x,z]of[['fire',-N/2+1.6,-N/2+4.5],['cloud',N/2-1.6,-N/2+4.5]])",
     "for(const[k,x,z]of[['both',1.2,-N/2+4]])"),
    ("const fire=P.k==='fire',nm=", "const fire=nightK>.45,nm="),
    ("P.light=new THREE.PointLight(k==='fire'?0xff8a30:0x9fb8ff,0,22);",
     "P.light=new THREE.PointLight(0xffc880,0,22);"),
    ("function makePillars(){while(PL.children.length)PL.remove(PL.children[0]);pillars=[];",
     "function makePillars(){while(PL.children.length)PL.remove(PL.children[0]);pillars=[];if(!SHOW_TAB)return;"),
    (OLD_BIO2, NEW_BIO),
    ("buildSinaiPath();NH=new Float32Array(",
     "if(SINAI_SITE)buildSinaiPath();else{SINP=[];PB=[1e9,1e9,1e9,1e9]}NH=new Float32Array("),
    ("const bx=cl2(x),bz=cl2(z),d=Math.hypot(x-bx,z-bz),e=hgAt(bx,bz);let h=e+(rawH(x,z)-e)*sst(0,7,d);",
     "const bx=cl2(x),bz=cl2(z),d=Math.hypot(x-bx,z-bz),e=hgAt(bx,bz);let h=e+(rawH(x,z)-e)*sst(0,7,d);const wt=bio('water',x,z);if(wt>.05)h=G-.38*wt;"),
    ("for(let c=0;c<3;c++){let v=s[c]+(gr[c]-s[c])*gW;v+=(rk[c]-v)*rm;v+=(sc[c]-v)*sm2*.8;v=(v+(pc[c]-v)*pk)*sh;col[k*3+c]=Math.min(1,v)}",
     "const wt2=bio('water',x,z);for(let c=0;c<3;c++){let v=wt2>.05?[.16,.42,.53][c]:(s[c]+(gr[c]-s[c])*gW);if(wt2<=.05){v+=(rk[c]-v)*rm;v+=(sc[c]-v)*sm2*.8;v=(v+(pc[c]-v)*pk)}col[k*3+c]=Math.min(1,v*sh)}"),
    ("const g=bio('grass',x,z),r=bio('rock',x,z),s=.7+h2*.7;",
     "if(bio('water',x,z)>.05)continue;const g=bio('grass',x,z),r=bio('rock',x,z),s=.7+h2*.7;"),
    ("for(let cj=-1;cj<=1;cj++)for(let ci=-1;ci<=1;ci++){const sp=labelSprite(\"Grid (\"+ci+\",\"+cj+\") · \"+GNAMES[cj+1][ci+1],8);sp.position.set(ci*N,whAt(ci*N,cj*N)+3.2,cj*N);GRIDS.add(sp)}",
     "for(let cj=-1;cj<=1;cj++)for(let ci=-1;ci<=1;ci++){const ch=LGRID(CURSITE.gx+ci,CURSITE.gy+cj);const nm=(ci===0&&cj===0)?((CURSITE.kind==='camp'?'Camp · ':'')+CURSITE.name):LNAME[ch];const sp=labelSprite(\"Grid (\"+ci+\",\"+cj+\") · \"+nm,8);sp.position.set(ci*N,whAt(ci*N,cj*N)+3.2,cj*N);GRIDS.add(sp)}"),
    ("const sy=nhAt(SINX,SINZ);SIN={x:SINX,y:sy+.3,z:SINZ};",
     "let sy=0;if(SINAI_SITE){sy=nhAt(SINX,SINZ);SIN={x:SINX,y:sy+.3,z:SINZ}}else SIN=null;"),
    ("wb(1.4,.3,1.4,0x8a7a65,SINX,sy+.15,SINZ);wb(.9,.2,.9,0xa8977f,SINX,sy+.4,SINZ);for(const a of[-1,1])for(const b of[-1,1])wb(.18,.7,.18,0x7a6a55,SINX+a*.62,sy+.5,SINZ+b*.62);",
     "if(SINAI_SITE){wb(1.4,.3,1.4,0x8a7a65,SINX,sy+.15,SINZ);wb(.9,.2,.9,0xa8977f,SINX,sy+.4,SINZ);for(const a of[-1,1])for(const b of[-1,1])wb(.18,.7,.18,0x7a6a55,SINX+a*.62,sy+.5,SINZ+b*.62)}"),
    ("const so=labelSprite(\"Mount Sinai · the route climbs to the summit\",9);so.position.set(SINX+6,sy*.45+4,SINZ+8);GRIDS.add(so)}",
     "if(SINAI_SITE){const so=labelSprite(\"Mount Sinai · the route climbs to the summit\",9);so.position.set(SINX+6,sy*.45+4,SINZ+8);GRIDS.add(so)}}"),
    ("function sinH(x,z){const d=Math.hypot(x-SINX,z-SINZ);",
     "function sinH(x,z){if(!SINAI_SITE)return 0;const d=Math.hypot(x-SINX,z-SINZ);"),
    ("let seed=11,tool='t';","let seed=11,tool='t',M3NT={want:0,placed:0};"),
    # vast camps: cap the little tribe flags so a 1000-tent camp stays cheap to draw
    ("const ti=tribeOf(cx,cz),tr=TRIBES[ti],col=tr[1];mem.forEach(q=>{q.tribe=tr[0];tribeAt.set(q.x+\",\"+q.z,tr[0])});tribeCount[ti]++;\n     const topY=",
     "const ti=tribeOf(cx,cz),tr=TRIBES[ti],col=tr[1];mem.forEach(q=>{q.tribe=tr[0];tribeAt.set(q.x+\",\"+q.z,tr[0])});tribeCount[ti]++;\n     if(gs.length<340||ch){const topY="),
    ("flags.push({g:fg,c:fc,t:ft,ph:hash(t.x,t.z)*6})}}\n  yoOv=null;",
     "flags.push({g:fg,c:fc,t:ft,ph:hash(t.x,t.z)*6})}}}\n  yoOv=null;\n  // ---- annex tents: populations above the pane's tile capacity pack a smaller second tent beside the full ones\n  {let need=M3NT.want-M3NT.placed;\n   if(need>0)for(let x=1;x<N-1&&need>0;x++)for(let z=1;z<N-1&&need>0;z++){if(K(x,z)!=='t')continue;\n    const ax=hash(x*5,z*3)>.5?1:0,sg2=hash(x*13,z*7)>.5?1:-1,\n      acx=W(x)+(ax?sg2*.3:0)+(hash(x*2,z*8)-.5)*.1,acz=W(z)+(ax?0:sg2*.3)+(hash(z*2,x*8)-.5)*.1,\n      ar=.3+hash(x+9,z+4)*.08,ah=.6+hash(x+4,z+11)*.18,ak=TCOL[Math.floor(hash(x+1,z+2)*3)];\n    box(gS,ar,ah,ar,ak,acx,G,acz);box(gC,.025,.3,.025,WOOD,acx,G+ah*.55,acz);need--}}"),
    ("function setTool(t){tool=t;['t','s','w','x','f','r','p','m','g'].forEach(i=>$(i).classList.toggle('on',i===t));updHud()}",
     ""),
    ("perfTick(raw);if(mv){handleMove(mv);mv=null}dayT+=dt;", "perfTick(raw);dayT+=dt;"),
    ("moveFlocks(dt,t);updateRaids(dt,t);", "moveFlocks(dt,t);"),
    ("  requestAnimationFrame(loop)}", "  raf=requestAnimationFrame(loop)}"),
]
text = apply_reps(text, reps)

ADAPTER = r"""
// ======================= adapter: modal mounting + API =======================
function openScene(host,site){
  if(!host||!site||!window.THREE)return false;
  const cl=locate(site);
  LASTHOST=host;LASTSITE=site;
  CURSITE={id:site.id||"site",name:site.name||"",
    gx:cl[0],gy:cl[1],
    capacity:site.capacity||60000,kind:site.kind===undefined?"camp":site.kind,foe:site.foe||""};
  SHOW_TAB=CURSITE.kind==="camp";
  SINAI_SITE=CURSITE.id==="sinai";
  seed=(SEEDOV!=null?SEEDOV:(1+hashStr(CURSITE.id)%99989));
  if(!setHost(host))return false;
  proj();
  while(T.children.length)T.remove(T.children[0]);
  flags.length=0;fireList.length=0;smoke.length=0;tabLabel=null;OSET=new Set();
  dayT=12;lastDayTxt="";lastDay=1;
  if(raf){cancelAnimationFrame(raf);raf=0}
  applyQuality(tier);
  try{gen()}catch(e){console.error("Manna3D gen failed",e);return false}
  loop();
  return true}
function closeScene(){if(raf){cancelAnimationFrame(raf);raf=0}
  if(R&&R.domElement&&R.domElement.parentNode)R.domElement.parentNode.removeChild(R.domElement)}
function zoomBy(f){zoom=Math.max(.18,Math.min(2.4,zoom*f));proj()}
function resetView(){yaw=yawT=PI/4;zoom=.85;tgt.x=0;tgt.z=.5;proj()}
function orbitBy(d){yawT+=d*PI/12}
function resize(){proj()}
""" + ADAPTER_COMMON + """
function regen(ns){if(ns!=null)SEEDOV=ns;if(LASTHOST&&LASTSITE)openScene(LASTHOST,LASTSITE)}
function panByWorld(dx,dz){tgt.x+=dx;tgt.z+=dz;const m=N*1.6;tgt.x=Math.max(-m,Math.min(m,tgt.x));tgt.z=Math.max(-m,Math.min(m,tgt.z))}
return{open:openScene,close:closeScene,zoom:zoomBy,reset:resetView,orbit:orbitBy,resize:resize,pan:panByWorld,regen:regen};
})();"""

text = text.replace(
    "const N=32,G=.3,TL=.7,MAXL=4,PI=Math.PI,D4=[[0,1],[1,0],[0,-1],[-1,0]];",
    "const N=32,G=.3,TL=.7,MAXL=4,PI=Math.PI,D4=[[0,1],[1,0],[0,-1],[-1,0]];\n" + PRELUDE, 1)

out = HEADER.replace("@@TITLE@@", "Fullscreen 3D location scenes - Desert Outpost engine (extracted from Desert Outpost_v11.html)").replace("@@API@@", "window.Manna3D") + text + ADAPTER
with open(os.path.join(EX, "location", "locations-3d.js"), "w", encoding="utf-8") as f:
    f.write(out)
print("wrote examples/location/locations-3d.js", len(out), "bytes")

# ============================================================================
# 2) Desert Siege-17 -> cities-3d.js
# ============================================================================
src = read_lines(os.path.join(EX, "seige", "Desert Siege-17.html"))
src = src[22:623]  # script body only (lines 23..623)
body = cut_ranges(src, [
    (430, 441),   # panel event wiring, keydown, wheel
    (442, 458),   # ground picking + pointer handlers + button wiring
    (461, 477),   # act()
    (602, 602),   # boot line
])
text = "\n".join(body)

SIEGE_PRELUDE = r"""let PD=false,ox=-99,oz=-99,pr=0,raf=0;
function bioAt(x,z){const cx=CURSITE.gx+Math.floor((x-N/2)/4),cz=CURSITE.gy+Math.floor((z-N/2)/4);
  return LGRID(cx,cz)}
"""

NEW_GT = r""" const r=rng(seed*7+3),mid=N/2,hh=(x,z)=>(((x*73856093)^(z*19349663)^(seed*83492791))>>>0)%1000/1000,dc=(x,z)=>Math.hypot(x-mid,z-mid),tell=key=="city3",tc=(x,z)=>Math.max(Math.abs(x-mid),Math.abs(z-mid));
 let flat=(x,z)=>(tell?tc(x,z)>8:dc(x,z)<10.5);
 const gtype=[],ter=[],hl=[],mesa=[],dune=[],palm=[],rock=[],bush=[],occ=[],TH=[],FD=[],TCo=[],TH0=[],tf=[];
 for(let x=0;x<N;x++){for(const a of[gtype,ter,hl,mesa,dune,palm,rock,bush,occ,TH,FD,TCo,TH0,tf])a[x]=[];for(let z=0;z<N;z++){gtype[x][z]=0;dune[x][z]=-1;palm[x][z]=false;rock[x][z]=false;bush[x][z]=false;occ[x][z]=false}}
 // ---- water / oasis / grass from the real world grid ------------------------
 let ring=new Set();
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const b=bioAt(x,z);
  if(b==="S"||b==="s")gtype[x][z]=2;
  else if(b==="O"){gtype[x][z]=1;palm[x][z]=hh(x+71,z+13)<.3;
   const d0=Math.hypot(x-mid,z-mid);if(d0>=6&&d0<13&&!PD){PD=true;ox=x;oz=z}}
  else if(b==="G")gtype[x][z]=1;
  else if(b==="C"&&hh(x+3,z+7)<.5)gtype[x][z]=1}
 if(PD){pr=1.8;
  for(let x=0;x<N;x++)for(let z=0;z<N;z++){const d=Math.hypot(x-ox,z-oz);
   if(d<pr)gtype[x][z]=2;else if(d<pr+1.8&&!gtype[x][z]){gtype[x][z]=1;ring.add(x+","+z)}}
  flat=(x,z)=>(tell?tc(x,z)>8:dc(x,z)<10.5)||Math.hypot(x-ox,z-oz)<pr+3.5}
 // ---- tile levels from the real world grid ----------------------------------
 const tp=[r()*9,r()*9,r()*9,r()*9];
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const f=.5+.25*Math.sin(x*.21+tp[0])*Math.cos(z*.17+tp[1])+.2*Math.sin((x+z)*.13+tp[2])+.1*Math.sin(x*.4+tp[3])*Math.sin(z*.35+tp[0]);
  const b=bioAt(x,z);let L=f>.8?2:f>.62?1:0,ms=false;
  if(b==="H")L=hh(x+1,z+2)<.3?2:1;
  else if(b==="M"){ms=true;L=0}
  else if(b==="G"||b==="C")L=f>.8?1:0;
  else if(b==="O"||b==="B"||b==="K"||b==="s"||b==="S")L=0;
  if(flat(x,z)||gtype[x][z]===2){L=0;ms=false}
  hl[x][z]=L;mesa[x][z]=ms;ter[x][z]=ms?Math.min(3,L+2):L}"""

OLD_GT = r""" const r=rng(seed*7+3),mid=N/2,hh=(x,z)=>(((x*73856093)^(z*19349663)^(seed*83492791))>>>0)%1000/1000,dc=(x,z)=>Math.hypot(x-mid,z-mid),tell=key=="city3",tc=(x,z)=>Math.max(Math.abs(x-mid),Math.abs(z-mid));
 const gtype=[],ter=[],hl=[],mesa=[],dune=[],palm=[],rock=[],bush=[],occ=[],TH=[],FD=[],TCo=[],TH0=[],tf=[];
 for(let x=0;x<N;x++){for(const a of[gtype,ter,hl,mesa,dune,palm,rock,bush,occ,TH,FD,TCo,TH0,tf])a[x]=[];for(let z=0;z<N;z++){gtype[x][z]=0;dune[x][z]=-1;palm[x][z]=false;rock[x][z]=false;bush[x][z]=false;occ[x][z]=false}}
 // oasis: a pond ringed by grass, plus a couple of grass patches
 const ang=r()*PI*2,od=12+r()*1.2,ox=Math.max(4,Math.min(N-5,Math.round(mid+Math.cos(ang)*od))),oz=Math.max(4,Math.min(N-5,Math.round(mid+Math.sin(ang)*od))),pr=1.5+r()*.5,ring=new Set();
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const d=Math.hypot(x-ox,z-oz);if(d<pr)gtype[x][z]=2;else if(d<pr+1.8){gtype[x][z]=1;ring.add(x+","+z)}}
 for(let i=0;i<2;i++){const px=3+Math.floor(r()*(N-6)),pz=3+Math.floor(r()*(N-6)),rr=1.1+r()*.9;if(dc(px,pz)<11.5||Math.hypot(px-ox,pz-oz)<6)continue;for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(Math.hypot(x-px,z-pz)<rr&&!gtype[x][z])gtype[x][z]=1}
 // tile levels: gentle hills plus three mesas. The camp zone (radius 10.5) and the oasis are forced flat.
 const tp=[r()*9,r()*9,r()*9,r()*9],mes=[];for(let i=0;i<3;i++){const a=r()*PI*2,d=10.8+r()*.8;mes.push([mid+Math.cos(a)*d,mid+Math.sin(a)*d,1.6+r()*.8,r()*6])}
 const flat=(x,z)=>(tell?tc(x,z)>8:dc(x,z)<10.5)||Math.hypot(x-ox,z-oz)<pr+3.5;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const f=.5+.25*Math.sin(x*.21+tp[0])*Math.cos(z*.17+tp[1])+.2*Math.sin((x+z)*.13+tp[2])+.1*Math.sin(x*.4+tp[3])*Math.sin(z*.35+tp[0]);let L=f>.8?2:f>.62?1:0,ms=false;
  for(const[mx,mz,mr,ph]of mes){const d=Math.hypot(x-mx,z-mz),an=Math.atan2(z-mz,x-mx);if(d<mr*(.85+.2*Math.sin(an*3+ph)))ms=true}
  if(tell&&tc(x,z)<=8){L=tc(x,z)<=7?1:0;ms=false}else if(flat(x,z)||gtype[x][z]===2){L=0;ms=false}hl[x][z]=L;mesa[x][z]=ms;ter[x][z]=ms?Math.min(3,L+2):L}"""

siege_reps = [
    ("const N=28,C=14,SQ=40,PI=Math.PI,TL=.7,D4=[[0,1],[1,0],[0,-1],[-1,0]],seed=11;",
     "const N=28,C=14,SQ=40,PI=Math.PI,TL=.7,D4=[[0,1],[1,0],[0,-1],[-1,0]];let seed=11;\n" + SIEGE_PRELUDE),
    ("const $=id=>document.getElementById(id),",
     "const $siegeOld=id=>document.getElementById(id),"),
    ("function ui(){const p=$(\"pn\")", "function ui(){};function uiOff(){const p=$(\"pn\")"),
    ("zone.visible=G.mode==\"attack\"&&s&&!s.over;", "zone.visible=false;"),
    (OLD_GT, NEW_GT),
    ("gtype[x][z]!==0||palm[x][z]||rock[x][z]||bush[x][z]||dune[x][z]>=0||dc(x,z)<10.5||flat(x,z)||ter[x][z]!==ter[x0+cs[0][0]][z0+cs[0][1]]}))continue;",
     "gtype[x][z]!==0||(bioAt(x,z)!=='K'&&r()>.3)||palm[x][z]||rock[x][z]||bush[x][z]||dune[x][z]>=0||dc(x,z)<10.5||flat(x,z)||ter[x][z]!==ter[x0+cs[0][0]][z0+cs[0][1]]}))continue;"),
    ("const pond=new THREE.Mesh(new THREE.CircleGeometry(pr*.98,36)",
     "if(PD){const pond=new THREE.Mesh(new THREE.CircleGeometry(pr*.98,36)"),
    ("pond.position.set(W(ox),-.03,W(oz));grp.add(pond);",
     "pond.position.set(W(ox),-.03,W(oz));grp.add(pond);}"),
    ("function proj(){R.setSize(innerWidth,innerHeight);const a=innerWidth/innerHeight,v=9.5/zoom;",
     "function proj(){const w2=HOST?HOST.clientWidth:innerWidth,h2=HOST?HOST.clientHeight:innerHeight;if(w2&&h2)R.setSize(w2,h2);const a=(w2||16)/(h2||9),v=9.5/zoom;"),
    ("const sd={camp:11,city0:31,city1:47,city2:63,city3:79}[key]||5;",
     "const sd=1+hashStr(CURSITE.id||\"city\")%99989;"),
]
text = apply_reps(text, siege_reps)

SIEGE_ADAPTER = r"""
// ======================= adapter: modal mounting + API =======================
// foe -> city plan: terrain key, layout and defender garrison
const PLANS={
  sihon:{key:"city3",bl:()=>genStone(),defs:3,host:[["sword",0],["sword",1],["sword",2],["archer",3],["ram",4],["ladder",5],["archer",6],["sword",7]]},
  og:{key:"city2",bl:()=>gen(2),defs:2,host:[["sword",0],["sword",1],["sword",2],["archer",3],["archer",4],["ram",5],["ladder",6]]},
  arad:{key:"city1",bl:()=>gen(1),defs:1,host:[["sword",0],["sword",1],["archer",2],["archer",3],["ram",4]]},
  amalek:{key:"city0",bl:()=>raiderCamp(1),defs:0,host:[["sword",0],["sword",1],["sword",2],["archer",3],["archer",4]]},
  midian:{key:"city0",bl:()=>raiderCamp(2),defs:0,host:[["sword",0],["sword",1],["sword",2],["sword",3],["archer",4],["archer",5],["ram",6]]},
  egypt:{key:"city0",bl:()=>raiderCamp(0),defs:0,host:[["sword",0],["sword",1]]},
  practice:{key:"city0",bl:()=>raiderCamp(0),defs:0,host:[["sword",0],["archer",1]]}
};
function raiderCamp(L){const o=[mkb("palace",C,C)];const R=[3,4,5][L],n=[7,10,13][L];
  for(let i=0;i<n;i++){const a=i/n*PI*2+.4,x=C+Math.round(Math.cos(a)*(R+((i%2)?1:0))),y=C+Math.round(Math.sin(a)*(R+((i%3)-1)));
    if(okBuild(x,y))o.push(mkb("tent",x,y,[1,2,2][i%3]))}
  if(okBuild(C+R,C))o.push(mkb("pen",C+R,C));
  if(okBuild(C-R,C))o.push(mkb("pen",C-R,C));
  return o}
function openScene(host,site){
  if(!host||!site||!window.THREE)return false;
  const cl=locate(site);
  LASTHOST=host;LASTSITE=site;
  CURSITE={id:site.id||"site",name:site.name||"",
    gx:cl[0],gy:cl[1],
    capacity:site.capacity||60000,kind:site.kind===undefined?"camp":site.kind,foe:site.foe||"practice"};
  seed=(SEEDOV!=null?SEEDOV:(1+hashStr(CURSITE.id)%99989));
  if(!setHost(host))return false;
  const plan=PLANS[CURSITE.foe]||PLANS.practice;
  // rebuild terrain for this site (cached TERRS are site-specific now)
  for(const k in TERRS){SC.remove(TERRS[k].group);delete TERRS[k]}
  useTerrain(plan.key);
  G.mode="attack";G.city=0;G.tool=null;G.sel=null;G.hov=null;
  const bl=plan.bl();
  newSim(bl,GAR[plan.defs].map(([t,a,b])=>mkq("D",t,C+a+.5,C+b+.5)),"attack",600);
  G.sim.go=false;G.sim.paused=true;
  yaw=yawT=PI/4;zoom=.8;tgt.x=0;tgt.z=0;userMoved=0;focus=null;shake=0;
  if(raf){cancelAnimationFrame(raf);raf=0}
  proj();
  loop();
  return true}
function closeScene(){if(raf){cancelAnimationFrame(raf);raf=0}
  if(R&&R.domElement&&R.domElement.parentNode)R.domElement.parentNode.removeChild(R.domElement)}
function zoomBy(f){zoom=Math.max(.45,Math.min(2.2,zoom*f));proj()}
function resetView(){yaw=yawT=PI/4;zoom=.8;tgt.x=0;tgt.z=0;proj()}
function orbitBy(d){yawT+=d*PI/4}
function resize(){proj()}
""" + ADAPTER_COMMON + """
function regen(ns){if(ns!=null)SEEDOV=ns;if(LASTHOST&&LASTSITE)openScene(LASTHOST,LASTSITE)}
function panByWorld(dx,dz){tgt.x+=dx;tgt.z+=dz;tgt.x=Math.max(-N,Math.min(N,tgt.x));tgt.z=Math.max(-N,Math.min(N,tgt.z))}
return{open:openScene,close:closeScene,zoom:zoomBy,reset:resetView,orbit:orbitBy,resize:resize,pan:panByWorld,regen:regen};
})();"""

out = HEADER.replace("@@TITLE@@", "Fullscreen 3D city scenes - Desert Siege engine (extracted from Desert Siege-17.html)").replace("@@API@@", "window.MannaSiege") + text + SIEGE_ADAPTER

with open(os.path.join(EX, "location", "cities-3d.js"), "w", encoding="utf-8") as f:
    f.write(out)
print("wrote examples/location/cities-3d.js", len(out), "bytes")
