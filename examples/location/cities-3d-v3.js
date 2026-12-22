/* Maintained v3 editor adapter: shared terrain data and sculpt/paint controls. */
/* Fullscreen 3D city scenes - Desert Siege engine (extracted from Desert Siege-17.html)
   Terrain, vegetation, dunes, water and neighbourhood labels are driven by the
   real world GRID around each site (window.GRID, 108x108 biome characters). */
window.MannaSiege=(function(){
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
const N=28,C=14,SQ=40,PI=Math.PI,TL=.7,D4=[[0,1],[1,0],[0,-1],[-1,0]];let seed=11;
let PD=false,ox=-99,oz=-99,pr=0,raf=0;
function bioAt(x,z){const cx=CURSITE.gx+Math.floor((x-N/2)/4),cz=CURSITE.gy+Math.floor((z-N/2)/4);
  return LGRID(cx,cz)}

const TCOST=[0,60,110,170,240],WR=l=>5+3.5*l,FR=l=>2.5+l,LOOT={granary:150,pen:100},CAP=640,RATE=22,TENTC=[0,15,25,45],TENTR=[0,1,2,4],TENTK=[0,20,40,80],TENTN=["","Small","Medium","Large"];
const S={wall:{n:"Wall",hp:700,cost:6,blk:1,i:"A line of sentry posts. Raiders path to gaps or hack through if the detour is long."},tower:{n:"Watchtower",blk:1,i:"Early warning: a taller tower spots raiders further out, so troops start mustering sooner. Click a tower with a taller height selected to upgrade it."},spikes:{n:"Spike trench",hp:1,cost:12,i:"Slows raiders 60% and wounds them. Best placed in gaps."},granary:{n:"Grain store",hp:500,cost:40,i:"Your grain. Raiders try to steal it."},pen:{n:"Flock pen",hp:300,cost:30,i:"Your sheep and goats. Raiders try to steal them."},gate:{n:"Gate",hp:1200,cost:0,blk:1},house:{n:"House",hp:350,cost:0,blk:1},firebreak:{n:"Firebreak",hp:1,cost:10,i:"Cleared, wet sand. Fire cannot jump across it: leave one empty tile between two structures and fill the gap with a firebreak."},tent:{n:"Tent",hp:260,cost:25,blk:1,i:"Three sizes. Bigger tents house more troops: they raise muster speed and reserve cap more. Click a tent with a bigger size selected to upgrade it. Tents burn fast and fire jumps to neighbours, so space them apart. Raiders may hack through or torch them."},palace:{n:"Palace",hp:3000,cost:0,blk:1}};
const T={spear:{n:"Spearmen",c:70,hp:30,d:2.6,r:1.6,sp:1.5,i:"Hold lines. Beat swordsmen. Weak to arrows."},sword:{n:"Swordsmen",c:80,hp:30,d:3,r:1.4,sp:1.9,i:"Beat archers, break walls. Weak to spears."},archer:{n:"Archers",c:90,hp:24,d:2.2,r:6,sp:1.6,i:"Volleys at range 6. Beat spears. Weak to swords."},water:{n:"Water carriers",c:50,hp:20,d:.5,r:1.2,sp:1.6,i:"Douse fires within about 14 tiles, saving tents and grain. Weak in a fight, and they never chase raiders."},ram:{n:"Battering ram",c:100,hp:45,d:6,ds:.8,r:1.3,sp:1,i:"Roofed ram crew: shrugs off tower arrows, smashes gates, walls and towers fast. Slow, and weak against soldiers."},ladder:{n:"Ladder team",c:70,hp:30,d:2,ds:2.4,r:1.4,sp:1.7,i:"Plant ladders on a wall: for a few seconds every squad can climb over at that spot. Defenders at the wall knock ladders down fast."},siege:{n:"Siege tower",c:150,hp:60,d:1,ds:.5,r:1.6,sp:.8,i:"Rolls up to a wall, drops its bridge and holds it open for 30 seconds. Troops pour out onto the wall. Takes half arrow damage, but boiling oil sets it alight."}};
const DN={wall:"Sentry post",tower:"Watch tower",granary:"Grain store",pen:"Flock pen",firebreak:"Firebreak",tent:"Tent",palace:"Chief’s tent"},NM=b=>G.mode=="defend"&&DN[b.t]?DN[b.t]:S[b.t].n;
const BEAT={spear:"sword",sword:"archer",archer:"spear"},BM={sword:1,spear:.5,archer:.5,water:.1,ram:1,ladder:.4,siege:.2},NAMES=["Greenvale (easy)","Ironwall (medium)","Dread Citadel (hard)","Stonehold (walled city)"],EDGE=["top-right","top-left","bottom-right","bottom-left"];
const mhp=(t,l)=>t=="tower"?450+250*l:t=="tent"?[0,150,260,420][l]:S[t].hp,fullc=b=>b.t=="tower"?TCOST[b.lv]:b.t=="tent"?TENTC[b.lv]:S[b.t].cost,bcost=b=>b.dead?0:fullc(b);
const mkb=(t,x,y,lv=1)=>({t,x,y,lv,hp:mhp(t,lv),max:mhp(t,lv),cd:0,loot:LOOT[t]||0,lootMax:LOOT[t]||0});
const mkq=(side,t,x,y)=>({side,t,x,y,hx:x,hy:y,hp:SQ*T[t].hp,max:SQ*T[t].hp,adv:side=="A",seen:0,ac:0,fa:0,mvg:0,cap:60,carry:0,st:"guard"});
const nn=q=>Math.ceil(q.hp/T[q.t].hp),dps=(a,b)=>nn(a)*(T[a.t].ds||T[a.t].d)*(BEAT[a.t]==b.t?1.6:1),dstage=b=>{const r=1-b.hp/b.max;return r<.25?0:r<.5?1:r<.75?2:3};
function gen(L){let o=[mkb("palace",C,C)];const put=(t,x,y,lv)=>{o=o.filter(b=>b.x!=x||b.y!=y);o.push(mkb(t,x,y,lv))};
 const R=[5,6,7][L],gw=[1,1,0][L],gp=[[3,-3,3,-3],[2,-4,99,99],[-2,99,99,99]][L];
 for(let i=-R;i<=R;i++)[[C+i,C-R],[C-R,C+i],[C+R,C+i],[C+i,C+R]].forEach(([x,y],s)=>{const g=gp[s];if(g!=99&&Math.abs(i-g)<=gw){if(L&&i==g)put("spikes",x,y)}else put("wall",x,y)});
 [[-R,-R],[R,-R],[-R,R],[R,R]].forEach(([a,b])=>put("tower",C+a,C+b,[1,2,3][L]));if(L>0)put("tower",C,C-R,2);if(L>1)put("tower",C-R,C,2);
 [[-2,-2],[2,2],[2,-2],[-2,2]].slice(0,L+2).forEach(([a,b])=>put("granary",C+a,C+b));put("pen",C,C-3);put("pen",C,C+3);{const cnt=[5,8,11][L],pat=[2,1,3,1,2,1,3,2,1,2,3];for(let i=0;i<cnt;i++){const a=i/cnt*PI*2+.35,x=C+Math.round(Math.cos(a)*(R+2)),y=C+Math.round(Math.sin(a)*(R+2));if(!o.some(b=>b.x==x&&b.y==y)&&okBuild(x,y))put("tent",x,y,pat[i%11])}}return o}
function genCamp(){let o=[mkb("palace",C,C)];const put=(t,x,y,lv)=>{o=o.filter(b=>b.x!=x||b.y!=y);o.push(mkb(t,x,y,lv))},R=5,gp=[3,-3,3,-3];
 for(let i=-R;i<=R;i++)[[C+i,C-R],[C-R,C+i],[C+R,C+i],[C+i,C+R]].forEach(([x,y],s)=>{if(Math.abs(i-gp[s])>1)put("wall",x,y)});
 [[-R,-R],[R,-R],[-R,R],[R,R]].forEach(([a,b])=>put("tower",C+a,C+b,1));[[-2,-2],[2,2]].forEach(([a,b])=>put("granary",C+a,C+b));put("pen",C,C-3);put("pen",C,C+3);
 [[-3,2,3],[3,-2,3],[-4,-1,2],[4,1,2],[-1,-4,2],[-2,0,1],[2,0,1],[1,-3,1],[-1,3,1]].forEach(([a,b,l])=>put("tent",C+a,C+b,l));[[-3,-1],[3,1]].forEach(([a,b])=>put("firebreak",C+a,C+b));return o}
function genStone(){let o=[];const put=(t,x,y,lv,hp)=>{o=o.filter(b=>b.x!=x||b.y!=y);const b=mkb(t,x,y,lv);if(hp){b.stone=1;b.hp=b.max=hp}o.push(b)},R=6;
 put("palace",C,C,1,4000);
 for(let i=-R;i<=R;i++)[[C+i,C-R],[C-R,C+i],[C+R,C+i],[C+i,C+R]].forEach(([x,y])=>put("wall",x,y,1,2600));
 put("gate",C,C+R,1);[[-R,-R],[R,-R],[-R,R],[R,R],[-1,R],[1,R]].forEach(([a,b])=>put("tower",C+a,C+b,3,2200));
 [[-4,-3],[-4,-1],[-4,1],[-4,3],[4,-3],[4,-1],[4,1],[4,3],[-2,-4],[2,-4],[-2,4],[2,4]].forEach(([a,b])=>put("house",C+a,C+b));
 for(let i=-3;i<=3;i++)[[C+i,C-3],[C-3,C+i],[C+3,C+i],[C+i,C+3]].forEach(([x,y])=>put("wall",x,y,1,1800));put("gate",C,C-3,1);{const g0=o.find(b=>b.t=="gate"&&b.x==C&&b.y==C+R);g0.oil=1;g0.oilCd=4;g0.pour=0;g0.fo=[0,1]}
 put("granary",C-2,C-1);put("granary",C+2,C+1);[[-1,1],[1,1]].forEach(([a,b])=>put("spikes",C+a,C+R+b));return o}
const GAR=[[["spear",0,-3],["sword",0,3]],[["spear",-3,0],["sword",3,0],["archer",0,-3]],[["spear",0,-4],["spear",0,4],["sword",-4,0],["archer",4,0],["archer",-1,-1]],[["spear",0,4],["spear",-1,4],["archer",-2,-2],["sword",0,2]]];
const G={mode:"defend",tool:"wall",tl:1,sel:null,sim:null,lv:1,spd:1,city:0,hov:null,mine:genCamp(),BUD:800,RES:400,ABUD:600,pause:true,showW:false,cine:true,day:1,ts:2};
const $siegeOld=id=>document.getElementById(id),live=()=>G.mine.filter(b=>!b.dead),spent=()=>G.mine.reduce((s,b)=>s+bcost(b),0),edgeI=([x,y])=>y==0?0:x==0?1:x==N-1?2:3;
/* ---------- simulation ---------- */
let CUR=null,SOFT=new Uint8Array(N*N);const soft=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&SOFT[(x|0)+(y|0)*N];
const inG=(x,y)=>x>=0&&y>=0&&x<N&&y<N,cellOK=(x,y)=>!CUR||!inG(x,y)||CUR.gtype[x][y]!=2,stepOK=(x0,y0,x1,y1)=>!CUR||!inG(x0,y0)||!inG(x1,y1)||(CUR.gtype[x1][y1]!=2&&Math.abs(CUR.ter[x0][y0]-CUR.ter[x1][y1])<2),
 reachOK=(x,y)=>!CUR||!CUR.reach||CUR.reach[x+y*N]==1,okBuild=(x,y)=>!CUR||(CUR.gtype[x][y]!=2&&!CUR.occ[x][y]&&CUR.FD[x][y]<.55),hgs=(x,y)=>CUR?hgAt(x-N/2,y-N/2):0,WRat=(l,x,y)=>WR(l)+(CUR&&inG(x,y)?Math.max(0,CUR.TH[x][y]-.05)*1.1:0);
const WINDV=[.92,.39],FLAM=(n,mode)=>n.t=="tent"?.35:n.t=="house"&&mode=="attack"?.22:mode=="defend"?({granary:.25,tower:.15,wall:.03,pen:.15,palace:.1}[n.t]||0):0;
let WA=.4,WS=1;function newWind(){WA=Math.random()*PI*2;WS=.6+Math.random()*1.1;WINDV[0]=Math.cos(WA);WINDV[1]=Math.sin(WA)}newWind();
let snd=()=>{},ev=()=>{};
const tentSum=(s,A)=>s.bl.reduce((a,b)=>a+(b.t=="tent"&&b.hp>0?A[b.lv]:0),0);
function rg(s){s.g=[];s.fb=[];s.lad=[];s.bl.forEach(b=>{if(b.hp>0&&S[b.t].blk&&!(b.ladder>0))s.g[b.x+b.y*N]=b;if(b.ladder>0&&b.hp>0)s.lad[b.x+b.y*N]=b.bridge?2:1;if(b.t=="firebreak"&&!b.dead)s.fb[b.x+b.y*N]=1})}
function newSim(bl,sq,mode,res){G.sim={bl,sq,arr:[],dust:[],t:0,go:mode=="defend",paused:false,over:false,mode,res,log:[],waves:[],dirty:1,np:0,alert:0,txt:"",warn:null,stolen:0,contact:0,ai:0,k:0,total:bl.reduce((a,b)=>a+(b.loot||0),0)};rg(G.sim);G.sel=null}
const say=m=>{const s=G.sim;s.log.unshift(s.t.toFixed(0)+"s "+m);s.log.length=Math.min(s.log.length,40)};
function fld(s,tx,ty){const D=new Float32Array(N*N).fill(1e9),T0=tx+ty*N,q=[T0];D[T0]=0;
 while(q.length){const i=q.shift(),x=i%N,y=i/N|0,pen=s.g[i]&&i!=T0?(s.g[i].t=="gate"?8:s.g[i].stone?28:18):0;for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){const a=x+dx,b=y+dy;if((!dx&&!dy)||a<0||b<0||a>=N||b>=N||!stepOK(x,y,a,b))continue;const j=a+b*N,nd=D[i]+(dx&&dy?1.41:1)+pen+(SOFT[j]?.8:0);if(nd<D[j]){D[j]=nd;q.push(j)}}}return D}
const arrow=(s,x,y,z,x2,y2,f)=>{snd("arrow");s.arr.push({a:[x,y,z],b:[x2,y2,.25],l:.55,m:.55,f})};
const puff=(s,x,y,c,l,z=.1)=>s.dust.push({x,y,z,l,m:l,c});
function mv(s,q,tx,ty,dt,sd=.1){const d=Math.hypot(tx-q.x,ty-q.y);if(d<=sd)return 0;q.fa=Math.atan2(tx-q.x,ty-q.y);const ux=(tx-q.x)/d,uy=(ty-q.y)/d,gr=CUR?(hgs(q.x+ux*.3,q.y+uy*.3)-hgs(q.x,q.y))/.3:0,
 sp=T[q.t].sp*dt*(q.slow?.4:1)*(soft(q.x,q.y)?.65:1)*(s&&s.lad&&s.lad[Math.floor(q.x)+Math.floor(q.y)*N]==1?.5:1)*Math.max(.5,Math.min(1.15,1-.45*gr)),k=Math.min(sp,d-sd)/d;let nx=q.x+(tx-q.x)*k,ny=q.y+(ty-q.y)*k;
 const c0x=Math.floor(q.x),c0y=Math.floor(q.y),c1x=Math.floor(nx),c1y=Math.floor(ny);
 if((c1x!=c0x||c1y!=c0y)&&!stepOK(c0x,c0y,c1x,c1y)){const yx=q.y+Math.sign(ty-q.y)*Math.min(Math.abs(ty-q.y),sp),xx=q.x+Math.sign(tx-q.x)*Math.min(Math.abs(tx-q.x),sp);
  if(Math.abs(ty-q.y)>.01&&stepOK(c0x,c0y,c0x,Math.floor(yx))){nx=q.x;ny=yx}else if(Math.abs(tx-q.x)>.01&&stepOK(c0x,c0y,Math.floor(xx),c0y)){nx=xx;ny=q.y}else return 0}
 q.x=nx;q.y=ny;return 1}
function march(s,q,dt){if(q.docked)return 2;const D=q.ot?q.of:(q.adv?s.pf:null);if(!D)return 0;if(q.x<.5||q.y<.5||q.x>N-.5||q.y>N-.5)return mv(s,q,Math.min(N-.6,Math.max(.6,q.x)),Math.min(N-.6,Math.max(.6,q.y)),dt,.05);const x=q.x|0,y=q.y|0;let bi=x+y*N,bv=D[bi];
 for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){const a=x+dx,b=y+dy;if(a<0||b<0||a>=N||b>=N)continue;const j=a+b*N;if(D[j]<bv-1e-6){bv=D[j];bi=j}}
 const bd=s.g[bi];if(bd&&bi!=x+y*N){q.fa=Math.atan2(bd.x+.5-q.x,bd.y+.5-q.y);if(q.t=="siege"&&bd.t=="wall"){q.fa=Math.atan2(bd.x+.5-q.x,bd.y+.5-q.y);q.pl=(q.pl||0)+dt;if(q.pl>=3){q.docked=1;bd.ladder=30;bd.bridge=1;bd.bq=q;bd.ld=[q.x-bd.x-.5,q.y-bd.y-.5];s.dirty=1;
  const dx=bd.x+.5-q.x,dy=bd.y+.5-q.y,sx=Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)],tr=mkq("A","sword",bd.x+sx[0]+.5,bd.y+sx[1]+.5);tr.hp=tr.max=SQ*30*.85;tr.adv=true;s.sq.push(tr);s.dockN=(s.dockN||0)+1;say("🏰 A siege tower docks, troops pour over the wall!")}return 2}
 if(q.t=="ladder"&&bd.t=="wall"){q.pl=(q.pl||0)+dt;if(q.pl>=2){q.pl=0;bd.ladder=14;bd.ld=[q.x-bd.x-.5,q.y-bd.y-.5];s.dirty=1;say("🪜 Ladders are up against the wall!")}return 2}bd.hp-=nn(q)*T[q.t].d*BM[q.t]*dt;if(bd.t=="tent"&&!(bd.fire>0)&&q.side=="A"&&Math.random()<.8*dt){bd.fire=12;say("🔥 Raiders torch a tent!")}return 2}return mv(s,q,bi%N+.5,(bi/N|0)+.5,dt,.05)}
function step(dt){const s=G.sim;if(!s||s.over||!s.go||s.paused)return;s.t+=dt;s.alert=Math.max(0,s.alert-dt);rg(s);WA+=(Math.random()-.5)*.5*dt;WS=Math.max(.4,Math.min(1.8,WS+(Math.random()-.5)*.3*dt));WINDV[0]=Math.cos(WA);WINDV[1]=Math.sin(WA);
 if(s.dirty){s.pf=fld(s,C,C);s.dirty=0;s.sq.forEach(q=>{if(q.ot)q.of=fld(s,q.ot[0],q.ot[1])})}
 while(s.waves.length&&s.waves[0].t<=s.t){const w=s.waves.shift();w.u.forEach((t,k)=>{const[ee,u]=pickSpawn(w.e,Math.max(3,Math.min(N-3,w.p+(k-1)*1.5))),p=[[u,-6],[-6,u],[N+6,u],[u,N+6]][ee];const q=mkq("A",t,p[0],p[1]);if(G.lv>=1&&k==0&&w.t>0)q.role="decoy";else if(Math.random()<[.15,.3,.45][G.lv])q.role="arson";s.sq.push(q)})}
 const A=s.sq.filter(q=>q.side=="A"&&q.hp>0),D=s.sq.filter(q=>q.side=="D"&&q.hp>0),pal=s.bl.find(b=>b.t=="palace");
 s.bl.forEach(b=>{if(b.hp<=0||b.t!="tower")return;const r=FR(b.stone?2:b.lv);b.cd-=dt;let t=null,m=1e9;A.forEach(q=>{const k=Math.hypot(q.x-b.x-.5,q.y-b.y-.5);if(k<=r&&k<m){m=k;t=q}});
  if(t){t.hp-=(45+10*(b.stone?2:b.lv))*(t.t=="ram"?.3:t.t=="siege"?.5:1)*dt;if(b.cd<=0){b.cd=.4;for(let i=0;i<3;i++)arrow(s,b.x+.5,b.y+.5,b.lv*TL+.5,t.x+Math.random()-.5,t.y+Math.random()-.5)}}});
 A.forEach(q=>{if(q.seen)return;const tw=s.bl.find(b=>b.hp>0&&b.t=="tower"&&Math.hypot(b.x+.5-q.x,b.y+.5-q.y)<=WRat(b.lv,b.x,b.y)*(s.storm?.6:1));
  if(tw||(s.mode=="defend"&&Math.hypot(q.x-C,q.y-C)<=6)){q.seen=1;const first=s.warn==null;if(first){s.warn=s.t;ev("warn",q)}
   if(s.mode=="defend"){s.alert=3;say(tw?(first?"⚠ WARNING! ":"⚠ More raiders: ")+T[q.t].n+" spotted "+Math.round(Math.hypot(tw.x+.5-q.x,tw.y+.5-q.y))+" tiles from a tower":"🔔 No warning — raiders are already at the camp!")}else if(first)say("🔔 The enemy sounds the alarm! Reinforcements will muster.")}});
 if(s.warn!=null){if(s.mode=="defend"){s.rate=8+tentSum(s,TENTR);s.cap=320+tentSum(s,TENTK);s.res=Math.min(s.cap,s.res+s.rate*dt)}else if(s.k<8){s.ai+=([4,6,9,2][G.city]+.7*tentSum(s,TENTR)+.1*s.bl.filter(b=>b.t=="house"&&b.hp>0).length)*dt;if(s.ai>=70){s.ai-=70;s.sq.push(mkq("D",["spear","sword","archer"][s.k++%3],C+.5,C+1.5));say("🥁 Enemy reinforcements muster at the palace")}}}
 if(s.mode=="defend"&&s.warn!=null&&!s.contact&&A.some(q=>Math.hypot(q.x-C,q.y-C)<=9||q.carry>0)){s.contact=s.t;say("Raiders reach the camp — you had "+(s.t-s.warn).toFixed(0)+"s of warning ("+Math.floor(s.res)+" troop points mustered)");if(G.pause)s.paused=true}
 s.sq.forEach(q=>{if(q.hp<=0)return;const d=T[q.t],foes=q.side=="A"?D:A;let foe=null,m=1e9;
  foes.forEach(f=>{const k=Math.hypot(f.x-q.x,f.y-q.y);if(k<m){m=k;foe=f}});
  q.slow=q.side=="A"&&s.bl.some(b=>b.t=="spikes"&&b.hp>0&&b.x==(q.x|0)&&b.y==(q.y|0));if(q.slow)q.hp-=30*dt;
  q.busy=0;q.mvg=0;q.wat=0;q.stl=0;q.ac-=dt;if(q.burn>0){q.burn-=dt;q.hp-=q.max*.025*dt}
  if(foe&&m<=d.r){q.fa=Math.atan2(foe.x-q.x,foe.y-q.y);foe.hp-=dps(q,foe)*dt;q.busy=1;if(m<3){if(Math.random()<.05)snd("clash");if(Math.random()<.14)puff(s,(q.x+foe.x)/2,(q.y+foe.y)/2,0xffe9a0,.25,.35)}if(q.t=="archer"&&q.ac<=0){q.ac=.5;for(let i=0;i<4;i++)arrow(s,q.x,q.y,.3,foe.x+Math.random()-.5,foe.y+Math.random()-.5)}}
  else if(q.side=="D"&&q.t=="water"&&waterAI(s,q,dt)){}
  else if(q.side=="D"){const ag=q.st=="hold"||q.st=="back"||q.t=="water"?0:q.st=="charge"?16:(q.t=="archer"?7:6),ch=foe&&m<=ag&&Math.hypot(q.x-q.hx,q.y-q.hy)<(q.st=="charge"?99:9);q.mvg=mv(s,q,ch?foe.x:q.hx,ch?foe.y:q.hy,dt,ch?d.r*.8:.1)}
  else if(s.mode=="defend")lootAI(s,q,dt);
  else{let tb=null;if(q.t=="archer"&&q.fire)tb=s.bl.find(b=>b.hp>0&&(b.t=="tent"||b.t=="house")&&!(b.fire>0)&&Math.hypot(b.x+.5-q.x,b.y+.5-q.y)<=d.r);if(!tb&&q.t=="archer")tb=s.bl.find(b=>b.hp>0&&b.t=="tower"&&Math.hypot(b.x+.5-q.x,b.y+.5-q.y)<=d.r)||(Math.hypot(pal.x+.5-q.x,pal.y+.5-q.y)<=d.r?pal:null);
   if(tb){q.fa=Math.atan2(tb.x+.5-q.x,tb.y+.5-q.y);tb.hp-=nn(q)*d.d*BM.archer*dt;q.busy=1;if(q.ac<=0){q.ac=.5;const fa=q.fire&&(tb.t=="tent"||tb.t=="house");for(let i=0;i<4;i++)arrow(s,q.x,q.y,.3,tb.x+.5,tb.y+.5,fa);if(fa&&Math.random()<.55&&!(tb.fire>0)){tb.fire=12;say("🔥 Fire arrows ignite an enemy tent!")}}}
   else{if(q.fire&&q.t=="archer"&&q.adv&&!(q.hunt>s.t)){let nt=null,mm=1e9;s.bl.forEach(b=>{if(b.hp>0&&(b.t=="tent"||b.t=="house")&&!(b.fire>0)){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<mm){mm=k;nt=b}}});if(nt){if(!q.ot||q.ot[0]!=nt.x||q.ot[1]!=nt.y){const f=fld(s,nt.x,nt.y);if(f[Math.floor(q.x)+Math.floor(q.y)*N]<26){q.ot=[nt.x,nt.y];q.of=f;q.autoT=1}else{q.ot=null;q.autoT=0;q.hunt=s.t+3}}}else if(q.autoT){q.ot=null;q.autoT=0}}
    const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1}}
  if(q.side=="A"&&s.mode=="defend"){q.st5=(q.st5||0)+dt;if(q.st5>=5){q.st5=0;if(q.px!==undefined&&Math.hypot(q.x-q.px,q.y-q.py)<.4&&!q.busy&&!q.stl)q.stall=(q.stall||0)+1;else q.stall=0;q.px=q.x;q.py=q.y;
   if(q.stall>=3){if(q.carry>0&&q.site)q.site.loot=Math.min(q.site.lootMax,q.site.loot+q.carry);q.gone=1;q.hp=0;say("🏃 A raider squad is cut off by the terrain and gives up")}}}
  if((q.busy||q.mvg)&&Math.random()<.5&&s.dust.length<210)puff(s,q.x+Math.random()-.5,q.y+Math.random()-.5,0xd6b076,.9)});
 s.bl.forEach(b=>{if(b.ladder>0){if(b.bridge&&!(b.bq&&b.bq.hp>0))b.ladder=0;else b.ladder-=dt*(b.bridge?1:D.some(q=>Math.hypot(q.x-b.x-.5,q.y-b.y-.5)<1.6)?3:1);if(b.ladder<=0){b.ladder=0;s.dirty=1;say(b.bridge?"🏰 The siege bridge is gone":"🪜 A ladder is thrown down");b.bridge=0;b.bq=null}}});
 s.bl.forEach(b=>{if(b.oil&&b.hp>0){b.oilCd-=dt;const inZ=q=>{const dx=q.x-b.x-.5,dy=q.y-b.y-.5,out=dx*b.fo[0]+dy*b.fo[1],lat=Math.abs(dx*b.fo[1]-dy*b.fo[0]);return out>-1&&out<2.8&&lat<1.2};
  if(b.pour>0){b.pour-=dt;A.forEach(q=>{if(q.hp>0&&inZ(q)){q.hp-=q.max*.03*(q.t=="ram"||q.t=="siege"?1.3:1)*dt;if(q.t=="ram"||q.t=="siege")q.burn=Math.max(q.burn||0,3.5)}})}
  else if(b.oilCd<=0&&A.some(q=>q.hp>0&&inZ(q))){b.pour=5;b.oilCd=24;s.oilN=(s.oilN||0)+1;say("🛢 Boiling oil pours onto the gate approach!")}}});
 s.bl.forEach(b=>{if(b.fire>0&&b.hp>0){b.fire-=dt;b.hp-=b.max*(b.t=="tent"?.18:b.t=="granary"?.09:b.t=="house"?.1:.07)*dt;
   s.bl.forEach(n=>{if(n===b||n.hp<=0||n.fire>0)return;const f=FLAM(n,s.mode);if(!f)return;const dx=n.x-b.x,dy=n.y-b.y,dd=Math.max(Math.abs(dx),Math.abs(dy));if(dd>2||(dd==2&&!(b.t=="tent"&&n.t=="tent")))return;if(dd==2){const mx=b.x+dx/2,my=b.y+dy/2;if([Math.floor(mx),Math.ceil(mx)].some(X=>[Math.floor(my),Math.ceil(my)].some(Y=>s.fb[X+Y*N])))return}
    const w=dd?(dx*WINDV[0]+dy*WINDV[1])/Math.hypot(dx,dy):0;if(Math.random()<f*(w>0?1.8:.5)*(dd==2?.3:1)*WS*dt){n.fire=n.t=="tent"?12:8;if(n.t!="wall")say("🔥 Fire jumps to a "+NM(n).toLowerCase()+"!")}});
   s.sq.forEach(q=>{if(Math.hypot(q.x-b.x-.5,q.y-b.y-.5)<1.3)q.hp-=q.max*.02*dt})}});
 s.bl.forEach(b=>{if(b.hp<=0&&!b.dead&&b.t!="spikes"&&b.t!="firebreak"){b.dead=1;s.dirty=1;if(b.loot>0){say(b.t=="pen"?"🐑 The flock scatters in the flames!":"🌾 The grain is lost!");b.loot=0}b.rs=(Math.random()*1e9)|0;{let m=1e9;s.sq.forEach(q=>{if(q.side=="A"&&q.hp>0){const k=Math.hypot(q.x-b.x-.5,q.y-b.y-.5);if(k<m&&k>.01){m=k;b.ix=(q.x-b.x-.5)/k;b.iz=(q.y-b.y-.5)/k}}})}
 s.bl.forEach(n=>{if(n===b||n.hp<=0||!S[n.t].blk)return;const dd=Math.max(Math.abs(n.x-b.x),Math.abs(n.y-b.y));if(s.mode=="attack"){if(dd<=1){n.hp-=n.max*(b.t=="tower"||b.t=="palace"?.5:.35);if(b.t=="tent"&&n.t=="tent")n.fire=10}else if(dd==2)n.hp-=n.max*.12}else if(dd<=1)n.fire=n.t=="tent"?12:8});
 if(s.mode=="attack")s.sq.forEach(q=>{if(Math.hypot(q.x-b.x-.5,q.y-b.y-.5)<1.6)q.hp-=q.max*(b.t=="tower"?.12:.06)});say("✖ "+NM(b)+" destroyed"+(s.mode=="attack"?" — masonry rains down on its neighbours":" — fire spreads to adjacent structures"));for(let i=0;i<14;i++)puff(s,b.x+.5+Math.random()-.5,b.y+.5+Math.random()-.5,i%3?0xb59a6a:0x3a3128,1.8,.2+Math.random()*.6)}});
 s.sq.forEach(q=>{if(q.hp<=0&&!q.dead){q.dead=1;if(q.gone)return;if(q.carry>0&&q.site){q.site.loot=Math.min(q.site.lootMax,q.site.loot+q.carry);say("🐑 Loot recovered!")}say("☠ "+(q.side=="A"?"Raider ":"Friendly ")+T[q.t].n+" routed");for(let i=0;i<8;i++)puff(s,q.x+Math.random()-.5,q.y+Math.random()-.5,0xd6b076,1.2,.2)}});
 s.sq=s.sq.filter(q=>q.hp>0);s.arr.forEach(a=>a.l-=dt);s.arr=s.arr.filter(a=>a.l>0);s.dust.forEach(p=>{p.l-=dt;p.z+=dt*.35});s.dust=s.dust.filter(p=>p.l>0);
 const al=s.sq.filter(q=>q.side=="A").length;
 if(s.mode=="attack"&&pal.dead)end("VICTORY! The palace lies in ruins.");
 else if(s.mode=="defend"&&!al&&!s.waves.length)end("");
 else if(s.mode=="attack"&&!al&&s.res<70)end("Assault failed — no troops left.");
 else if(s.t>240)end("Out of time.")}
function end(m){const s=G.sim,L=s.bl.filter(b=>b.t!="spikes"&&b.t!="firebreak"),d=L.filter(b=>b.dead).length,rem=s.bl.reduce((a,b)=>a+(b.loot||0),0),p=Math.round(100*rem/Math.max(1,s.total));s.over=true;if(s.mode=="defend"){G.BUD=p>=60?Math.min(1200,G.BUD+100):Math.max(600,G.BUD-100);G.day++;newWind()}
 s.txt=s.mode=="defend"?(p>=60?"RAID REPELLED! ":"RAID SUCCEEDED. ")+"Flocks & grain saved: "+p+"%"+(s.contact?" · warned "+(s.contact-s.warn).toFixed(0)+"s before contact":"")+". "+d+" structures in ruins. Day "+G.day+" budget: $"+G.BUD+".":m+" "+d+"/"+L.length+" structures in ruins."}
const onB=q=>q.x<1||q.y<1||q.x>N-1||q.y>N-1;
function edgeT(q){let best=null,bd=1e9;for(let i=0;i<N;i++)for(const[a,b]of[[i,0],[i,N-1],[0,i],[N-1,i]]){if(!reachOK(a,b))continue;const d=Math.hypot(a+.5-q.x,b+.5-q.y);if(d<bd){bd=d;best=[a,b]}}return best||[0,q.y|0]}
function waterAI(s,q,dt){if(q.st=="hold")return false;let bt=null,mm=1e9;s.bl.forEach(b=>{if(b.fire>0&&b.hp>0){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<mm){mm=k;bt=b}}});if(!bt||mm>14)return false;
 if(mm<=2.2){q.fa=Math.atan2(bt.x+.5-q.x,bt.y+.5-q.y);q.wat=1;q.wtx=bt.x+.5;q.wty=bt.y+.5;bt.fire=Math.max(0,bt.fire-dt*nn(q)*.15);bt.hp=Math.min(bt.max,bt.hp+bt.max*.01*dt);if(bt.fire<=0){bt.fire=0;say("💧 Water carriers put out the fire at a "+NM(bt).toLowerCase());puff(s,bt.x+.5,bt.y+.5,0xdde6ea,1.2,.4)}}
 else q.mvg=mv(s,q,bt.x+.5,bt.y+.5,dt,1.8);return true}
function pickEdge(e,u){if(!CUR||!CUR.reach)return u;const tile=v=>e==0?[v,0]:e==1?[0,v]:e==2?[N-1,v]:[v,N-1];for(let d=0;d<N;d++)for(const v of[Math.round(u)+d,Math.round(u)-d]){if(v<1||v>N-2)continue;const[a,b]=tile(v);if(CUR.reach[a+b*N])return v}return u}
function pickSpawn(e,u){for(let k=0;k<4;k++){const ee=(e+k)%4,v=pickEdge(ee,u),[a,b]=ee==0?[v,0]:ee==1?[0,v]:ee==2?[N-1,v]:[v,N-1];if(!CUR||!CUR.reach||CUR.reach[a+b*N])return[ee,v]}return[e,u]}
function lootAI(s,q,dt){
 const flee=()=>{q.fl=1;q.ot=edgeT(q);q.of=fld(s,q.ot[0],q.ot[1])};
 if(q.carry>=q.cap&&!q.fl){flee();say("🐑 "+T[q.t].n+" flee with loot!")}
 if(q.fl){if(onB(q)){if(q.carry>0){s.stolen+=q.carry;say("💰 "+Math.round(q.carry)+" loot carried off the map")}q.gone=1;q.hp=0;return}const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1;return}
 if(q.role=="arson"){let tg=q.at;if(!tg||tg.hp<=0||tg.fire>0){tg=q.at=null;let m=1e9;s.bl.forEach(b=>{if(b.hp>0&&!(b.fire>0)&&(b.t=="tent"||b.t=="granary")){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<m){m=k;tg=q.at=b}}});if(tg){q.ot=[tg.x,tg.y];q.of=fld(s,tg.x,tg.y);if(!q.ann){q.ann=1;say("🔥 Arsonists are heading for a "+NM(tg).toLowerCase()+"!")}}else q.role=null}
  if(tg){if(Math.hypot(tg.x+.5-q.x,tg.y+.5-q.y)<1.5){q.tm=(q.tm||0)+dt;q.busy=1;q.fa=Math.atan2(tg.x+.5-q.x,tg.y+.5-q.y);if(q.tm>1.2){tg.fire=tg.t=="tent"?12:9;q.tm=0;q.at=null;say("🔥 A "+NM(tg).toLowerCase()+" is set alight!");q.torched=(q.torched||0)+1;if(q.torched>=3)q.role=null}}else{const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1}return}}
 if(q.role=="decoy"){let tg=q.dt;if(!tg||tg.hp<=0){tg=q.dt=null;let m=1e9;s.bl.forEach(b=>{if(b.hp>0&&b.t=="tower"){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<m){m=k;tg=q.dt=b}}});if(tg){q.ot=[tg.x,tg.y];q.of=fld(s,tg.x,tg.y);say("⚠ A decoy squad is assaulting a watchtower!")}else q.role=null}if(tg){const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1;return}}
 let st=q.site;if(!st||st.loot<=.5){let m=1e9;st=q.site=null;s.bl.forEach(b=>{if(b.loot>.5&&!b.dead){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<m){m=k;st=q.site=b}}});if(st){q.ot=[st.x,st.y];q.of=fld(s,st.x,st.y)}}
 if(!st){flee();return}
 if(Math.hypot(st.x+.5-q.x,st.y+.5-q.y)<1.1){const t=Math.min(st.loot,nn(q)*.35*dt,q.cap-q.carry);st.loot-=t;q.carry+=t;q.stl=1}
 else{const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1}}
function runRaid(){const bl=G.mine.map(b=>({...b,hp:b.dead?0:b.max,cd:0,loot:b.lootMax})),tw=bl.filter(b=>b.t=="tower"&&!b.dead),ring=[];
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)if((i==0||j==0||i==N-1||j==N-1)&&reachOK(i,j))ring.push([i,j]);
 const th=([x,y])=>tw.reduce((s,b)=>{const k=Math.hypot(b.x-x,b.y-y),r=WRat(b.lv,b.x,b.y);return s+(k<=r?20:k<=r+3?8:0)},0);ring.sort((a,b)=>th(a)-th(b)||Math.random()-.5);
 const best=ring[0],e0=edgeI(best),seqs=[["sword","spear","sword","archer","spear","archer"],["sword","archer","spear","sword","sword","archer","spear","sword","archer","sword","spear"],["sword","spear","archer","sword","sword","archer","spear","sword","archer","sword","spear","archer","sword","sword","spear","archer"]],sq=seqs[G.lv].slice(),w=[];for(let i=0;i<Math.min(4,Math.floor((G.day-1)/2));i++)sq.push(["sword","archer","spear","sword"][i]);
 for(let k=0;k*3<sq.length;k++)w.push({t:k*16,e:k?[e0,(e0+2)%4,(e0+1)%4,(e0+3)%4][k%4]:e0,p:k?6+(k*7)%16:(e0==0||e0==3?best[0]:best[1]),u:sq.slice(k*3,k*3+3)});
 newSim(bl,[],"defend",120);const s=G.sim;s.waves=w;s.wt=w.length;s.weak=EDGE[e0];s.storm=G.lv>=1&&Math.random()<.4;if(s.storm)say("🌪 A sandstorm is blowing — tower warning range cut by 40%!");G.tool="spear";say("Raiders are coming for your flocks and grain. Towers will warn you.")}
function setCity(i){newWind();useTerrain("city"+i);G.city=i;newSim(i==3?genStone():gen(i),GAR[i].map(([t,a,b])=>mkq("D",t,C+a+.5,C+b+.5)),"attack",(G.ABUD=[600,600,600,1300][i]));G.sim.go=false;G.tool="sword";say("Scouted "+NAMES[i]+". Deploy from the glowing border.")}
/* ---------- three.js scene (Desert Outpost style) ---------- */
const hash=(x,z)=>(((x*73856093)^(z*19349663)^(seed*83492791))>>>0)%1000/1000,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},W=i=>i-N/2+.5,Wc=v=>v-N/2;
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;document.body.appendChild(R.domElement);
const SC=new THREE.Scene();SC.background=new THREE.Color(0xf0d7a4);const CAM=new THREE.OrthographicCamera();let yaw=PI/4,yawT=PI/4,zoom=.8;const tgt={x:0,z:0};
function proj(){const w2=HOST?HOST.clientWidth:innerWidth,h2=HOST?HOST.clientHeight:innerHeight;if(w2&&h2)R.setSize(w2,h2);const a=(w2||16)/(h2||9),v=9.5/zoom;Object.assign(CAM,{left:-v*a,right:v*a,top:v,bottom:-v,near:.1,far:240});CAM.updateProjectionMatrix()}
let shake=0,slow=1,slowT=0,gt=0,focus=null,userMoved=0;
function focusOn(x,z,d=2.6){if(G.cine&&!userMoved)focus={x,z,until:clk.elapsedTime+d}}
function cam(){yaw+=(yawT-yaw)*.14;if(focus&&clk.elapsedTime<focus.until&&!userMoved){tgt.x+=(focus.x-tgt.x)*.05;tgt.z+=(focus.z-tgt.z)*.05}
 const d=100,el=.6155,sx=(Math.random()-.5)*shake,sz=(Math.random()-.5)*shake;shake*=.88;CAM.position.set(tgt.x+sx+Math.cos(yaw)*Math.cos(el)*d,Math.sin(el)*d,tgt.z+sz+Math.sin(yaw)*Math.cos(el)*d);CAM.lookAt(tgt.x+sx,0,tgt.z+sz)}
SC.add(new THREE.HemisphereLight(0xfff0d6,0xb08a5a,.8));const sun=new THREE.DirectionalLight(0xffe2b0,.95);sun.position.set(18,16,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:90});SC.add(sun);
const mats={},M=c=>mats[c]||(mats[c]=new THREE.MeshStandardMaterial({color:c,roughness:.9,flatShading:true}));
const gB=new THREE.BoxGeometry(1,1,1),gP=new THREE.ConeGeometry(.8,.75,4),gC=new THREE.CylinderGeometry(1,1,1,8),gS=new THREE.SphereGeometry(1,10,6),gCone=new THREE.ConeGeometry(1,1,12),WOOD=0x6a4628;
const TG=new THREE.Group();SC.add(TG);
const hx=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],SAND=[0xe6c98f,0xe0c086,0xdcb97c,0xe9cf98,0xd8b678].map(hx),PACK=hx(0xc9a572);
const bm=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
const hovM=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),bm(0xffffff,.4));hovM.position.y=.05;SC.add(hovM);
const rngF=[],rngL=[];for(let i=0;i<18;i++){const f=new THREE.Mesh(new THREE.CircleGeometry(1,48).rotateX(-PI/2),bm(0xffc23a,.16)),l=new THREE.Mesh(new THREE.RingGeometry(.975,1,64).rotateX(-PI/2),bm(0xffc23a,.9));f.position.y=l.position.y=.06;f.visible=l.visible=false;SC.add(f,l);rngF.push(f);rngL.push(l)}
const zone=new THREE.Group(),zm=bm(0xffd23a,.5);for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(i==0||j==0||i==N-1||j==N-1){const q=new THREE.Mesh(new THREE.PlaneGeometry(.92,.92).rotateX(-PI/2),zm);q.position.set(W(i),.05,W(j));zone.add(q)}SC.add(zone);
const selM=new THREE.Mesh(new THREE.RingGeometry(.58,.68,28).rotateX(-PI/2),bm(0xffe14a,.95));selM.position.y=.07;SC.add(selM);
/* model helpers (bottom-aligned boxes) */
function B(g,w,h,d,c,x,y0,z,ry=0,rx=0,rz=0,m){const o=new THREE.Mesh(gB,m||M(c));o.scale.set(w,h,d);o.position.set(x,y0+h/2,z);o.rotation.order='YXZ';o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;g.add(o);return o}
function Q(g,geo,w,h,d,c,x,y,z,ry=0,m){const o=new THREE.Mesh(geo,m||M(c));o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;g.add(o);return o}
const glowM=c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.9}),FIRE=glowM(0xff7a1a),LAMP=glowM(0xffc060);
const sprTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const scTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,'rgba(12,8,5,.85)');gr.addColorStop(.55,'rgba(25,16,10,.5)');gr.addColorStop(1,'rgba(30,20,12,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);for(let i=0;i<26;i++){const a=Math.random()*6.28,d=20+Math.random()*34,r=3+Math.random()*9;g.fillStyle='rgba(10,6,4,'+(.15+Math.random()*.25)+')';g.beginPath();g.arc(64+Math.cos(a)*d,64+Math.sin(a)*d,r,0,7);g.fill()}return new THREE.CanvasTexture(c)})();
const scM=new THREE.MeshBasicMaterial({map:scTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
function scorch(g,b){const k=b.t=="tent"?[0,1.4,1.9,2.6][b.lv]:({palace:3.4,tower:2.6,granary:2.2,wall:1.9,gate:2,house:1.8}[b.t]||2),m=new THREE.Mesh(new THREE.PlaneGeometry(k,k).rotateX(-PI/2),scM);m.position.y=.03;m.rotation.y=hash(b.x,b.y)*6;g.add(m)}
function dmgFx(g,H0,w,st,sd){for(let i=0;i<st+1&&st;i++){const f=Math.floor(hash(sd+i,7)*4),[a,b]=D4[f],y=.1+hash(sd+i,11)*Math.max(.05,H0-.3),o=w/2+.012,j=(hash(sd+i,13)-.5)*w*.6;B(g,a?.02:.05,Math.min(.3,H0*.8),b?.02:.05,0x2a2018,a*o+(a?0:j),y,b*o+(b?0:j),0,a?.5:0,a?0:.5)}
 if(st>=2)for(let i=0;i<4;i++){const an=hash(sd+i,17)*PI*2,r=w/2+.1+hash(sd+i,19)*.12;B(g,.12,.07,.1,0x9a8a78,Math.cos(an)*r,0,Math.sin(an)*r,an)}
 if(st>=3){Q(g,gP,.2,.34,.2,0,0,H0+.12,0,PI/4,FIRE);B(g,.22,.2,.22,0x241a12,-.15,H0-.15,.1)}}
/* ---- Wave Function Collapse ruins: tiles + adjacency, collapse wave starts at the impact side ---- */
const LV=[0,0,1,2,2,2,1,1,3,3,2,3,2,0],NT=14,DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const wOK=(a,b,dx,dz)=>{if(Math.abs(LV[a]-LV[b])>1)return false;const sx=t=>t==4||t==5,hv=t=>t==8||t==9||t==11,cont=(t,x)=>t==x||t==3||t==2;
 for(const[p,q,ddx,ddz]of[[a,b,dx,dz],[b,a,-dx,-dz]]){if(p==4&&ddx&&!cont(q,4))return false;if(p==5&&ddz&&!cont(q,5))return false;if(p==6&&ddx&&(sx(q)||hv(q)))return false;if(p==7&&ddz&&(sx(q)||hv(q)))return false}return true};
const COMP=Array.from({length:NT},(_,a)=>DIRS.map(([dx,dz])=>{let m=0;for(let b=0;b<NT;b++)if(wOK(a,b,dx,dz))m|=1<<b;return m}));
/* tiles: 0 ash, 1 pebbles, 2 low rubble, 3 rubble pile, 4/5 wall stub x/z, 6/7 beam x/z, 8 broken column, 9 arch fragment, 10 dome shell, 11 tall wall slab, 12 broken pole, 13 cloth scraps */
const WT={palaceE:[.4,.4,.8,1.2,1,1,.3,.3,.9,2.6,1.8,1.6,0,0],towerE:[.5,.5,.9,1.2,.5,.5,.4,.4,.8,1.6,.2,2.4,0,0],wallE:[.4,.6,1.2,1,1.2,1.2,.1,.1,0,.9,0,3.5,0,0],granaryE:[.7,.7,1.1,1.1,.6,.6,.7,.7,.1,.6,1.6,.6,0,0],penE:[1,1,1.2,.6,.2,.2,1.6,1.6,0,0,0,0,.4,0],
 palaceD:[1.2,.8,.6,.2,0,0,.8,.8,0,0,0,0,1.2,1.6],tentD:[1.2,.6,.4,0,0,0,.6,.6,0,0,0,0,1.4,1.8],towerD:[1.2,.6,.5,.2,0,0,1.6,1.6,0,0,0,0,1.2,.3],wallD:[.8,.8,.5,0,0,0,1.4,1.4,0,0,0,0,1.8,.2],granaryD:[.8,1,1,.2,0,0,1,1,0,0,0,0,.6,1.2]};WT.penD=WT.penE;WT.wallS=WT.wallE;WT.towerS=WT.towerE;WT.palaceS=WT.palaceE;WT.gateE=[.4,.4,.8,.8,.5,.5,1.2,1.2,.4,1.6,0,.8,0,0];WT.houseE=[.6,.7,1.2,1.2,1,1,.9,.9,.1,.2,.2,.3,0,0];WT.tentE=WT.tentD;
const PAL={wallE:{m:[0xc9a46c,0xbfa066,0xa89060,0x9d8c75]},towerE:{m:[0xc9a46c,0xb8996a,0x9d8c75,0x8a7a65]},palaceE:{m:[0xe3c16f,0xd9b25a,0xc9a46c,0xe3d7bb],dm:[0x2f7f78,0x3b9189]},granaryE:{m:[0xd9b97a,0xa9894f,0xb89a62,0xc9b48a],dm:[0xa9894f,0xb89a62]},penE:{m:[0x6a4628],w:[0x6a4628,0x8a6a40,0x7a5a38]},
 tentD:{m:[0x9a8460],w:[0x6a4628,0x7a5a38],c:[0xe8dcc0,0xc79a52,0xa4502f,0xd9c9a0]},palaceD:{m:[0x9a8460],w:[0x6a4628,0x4a3220],c:[0xb8472f,0xe8dcc0,0xc79a52]},towerD:{m:[0x8a6a40],w:[0x6a4628,0x7a5a38,0x4a3220],c:[0x2a8f86,0xe8dcc0]},wallD:{m:[0x8a6a40],w:[0x6a4628,0x7a5a38,0x8a6a40],c:[0xb8472f]},granaryD:{m:[0xb08a4a],w:[0x6a4628,0x8a6a40],c:[0xc9b48a,0xe8dcc0,0xe8c04a]},penD:{m:[0x6a4628],w:[0x6a4628,0x8a6a40,0x7a5a38]}};PAL.wallS={m:[0xd8cdb4,0xc9bd9f,0xb9ad94,0x9d9482]};PAL.towerS=PAL.wallS;PAL.palaceS={m:[0xd4c6a6,0xe0d3b2,0xc9bd9f,0xe3c16f],dm:[0xb8472f,0xa4502f]};PAL.gateE={m:[0xd8cdb4,0xb9ad94],w:[0x6a4628,0x4a3220,0x2a2018]};PAL.houseE={m:[0xd9b97a,0xc9a46c,0xb89a62],w:[0x6a4628,0x4a3220]};PAL.tentE={m:[0x6a5a48],w:[0x4a3220,0x241a12],c:[0x8a2a22,0x4a3a30,0xb8472f,0x2f2a26]};
function wfc(G,key,rnd,ix,iz){const Wt=WT[key]||WT.wallE,n=G*G,ic=(ix*.5+.5)*(G-1),jc=(iz*.5+.5)*(G-1),nSeed=key=="palaceE"||key=="palaceS"?3:key=="towerE"||key=="towerS"?2:key=="granaryE"?1:0;
 for(let at=0;at<12;at++){const dom=new Array(n),col=new Array(n).fill(-1),ord=[];let fail=false;
  const prop=bi=>{const stk=[bi];while(stk.length){const c=stk.pop(),cx=c%G,cz=c/G|0;for(let d=0;d<4;d++){const nx=cx+DIRS[d][0],nz=cz+DIRS[d][1];if(nx<0||nz<0||nx>=G||nz>=G)continue;const j=nx+nz*G;let al=0;for(let t=0;t<NT;t++)if(dom[c]>>t&1)al|=COMP[t][d];const nm=dom[j]&al;if(nm!=dom[j]){if(!nm)return false;dom[j]=nm;stk.push(j)}}}return true};
  for(let i=0;i<n;i++){const r=Math.hypot(i%G-(G-1)/2,(i/G|0)-(G-1)/2)/((G-1)/2*1.2);let m=0;for(let t=0;t<NT;t++){if(Wt[t]<=0)continue;const ex=t==11&&key.startsWith("wall");if(!ex&&r>.85&&LV[t]>1)continue;if(!ex&&r>.8&&LV[t]>2)continue;m|=1<<t}dom[i]=m||4}
  /* keystones: seed the standing remains (columns, arches, domes) near the core, then let WFC fill in around them */
  for(let k=0;k<nSeed&&!fail;k++){const cand=[];for(let i=0;i<n;i++)if(col[i]<0&&Math.hypot(i%G-(G-1)/2,(i/G|0)-(G-1)/2)<=(G-1)*.3)cand.push(i);if(!cand.length)break;
   const ci=cand[Math.floor(rnd()*cand.length)],opts=key=="granaryE"?[10,10,9]:[8,9,11,9],tt=opts[Math.floor(rnd()*opts.length)];if(!(dom[ci]>>tt&1))continue;col[ci]=tt;dom[ci]=1<<tt;ord.push(ci);if(!prop(ci))fail=true}
  for(let st=ord.length;st<n&&!fail;st++){let bi=-1,bk=1e9;
   for(let i=0;i<n;i++){if(col[i]>=0)continue;let c=0,m=dom[i];while(m){c+=m&1;m>>=1}const k=(c-1)*.5+Math.hypot(i%G-ic,(i/G|0)-jc)*.6+rnd()*.4;if(k<bk){bk=k;bi=i}}
   if(bi<0)break;let tot=0,last=0;for(let t=0;t<NT;t++)if(dom[bi]>>t&1){tot+=Wt[t]||.01;last=t}let r=rnd()*tot,pick=last;for(let t=0;t<NT;t++)if(dom[bi]>>t&1){r-=Wt[t]||.01;if(r<=0){pick=t;break}}
   col[bi]=pick;dom[bi]=1<<pick;ord.push(bi);if(!prop(bi))fail=true}
  if(!fail&&col.every(c=>c>=0))return{tiles:col,order:ord}}
 return{tiles:Array(n).fill(2),order:[...Array(n).keys()].sort((a,b)=>Math.hypot(a%G-ic,(a/G|0)-jc)-Math.hypot(b%G-ic,(b/G|0)-jc))}}
const RCH=new Map();
function ruinData(b,st){st=st||"D";const key=b.t+st+(b.stone?"S":"")+b.lv+":"+(b.rs||0)+":"+b.x+","+b.y;let r=RCH.get(key);if(r)return r;
 const G=b.t=="palace"?8:6,fp=b.t=="tent"?[.9,.65,.9,1.25][b.lv]:({palace:1.1,tower:.95,wall:.9,granary:.85,pen:.9}[b.t]||.9),cs=fp/G,k0=b.t+(b.stone?"S":st),P=PAL[k0]||PAL[b.t+"E"]||PAL.wallE,rnd=rng((b.rs||(b.x*977+b.y*131))+b.t.length*7+1),
  ix=b.ix!==undefined?b.ix:Math.cos(hash(b.x,b.y)*6.28),iz=b.iz!==undefined?b.iz:Math.sin(hash(b.x,b.y)*6.28),w=wfc(G,k0,rnd,ix,iz),rank=[];w.order.forEach((c,i)=>rank[c]=i/(G*G));
 let bl=[];
 for(let i=0;i<G*G;i++){const t=w.tiles[i],cx=((i%G+.5)/G-.5)*fp,cz=(((i/G|0)+.5)/G-.5)*fp,burn=.55-.35*Math.hypot(i%G-(G-1)/2,(i/G|0)-(G-1)/2)/(G/2),o=[];
  const pk=a=>a[Math.floor(rnd()*a.length)],pc=()=>{const c=pk(P.m);return rnd()<burn?shade(c,.5):c},wc=()=>{const c=pk(P.w||[0x241a12]);return rnd()<burn+.25?shade(c,.5):c},cc=()=>{const c=pk(P.c||P.m);return rnd()<burn?shade(c,.45):c},dc=()=>pk(P.dm||P.m),
   rb=(x,y,z,sx,sy,sz,c,ry)=>o.push({x,y:y+sy/2,z,sx,sy,sz,rx:(rnd()-.5)*.5,ry:ry===undefined?rnd()*3.14:ry,rz:(rnd()-.5)*.5,c}),
   pile=(k,hm)=>{for(let j=0;j<k;j++){const s=.04+rnd()*.07,up=j>k/2?.05+rnd()*hm*.5:0;rb(cx+(rnd()-.5)*cs*.9,up,cz+(rnd()-.5)*cs*.9,s*1.3,s,s*1.1,pc())}};
  if(t==1){for(let j=0;j<1+(rnd()*2|0);j++){const s=.025+rnd()*.02;rb(cx+(rnd()-.5)*cs,0,cz+(rnd()-.5)*cs,s,s,s,pc())}}
  else if(t==2)pile(3,.08);else if(t==3)pile(6,.2);
  else if(t==4){rb(cx,0,cz,cs*1.9,.14+rnd()*.16,.09,pc(),(rnd()-.5)*.2);pile(2,.05)}
  else if(t==5){rb(cx,0,cz,.09,.14+rnd()*.16,cs*1.9,pc(),(rnd()-.5)*.2);pile(2,.05)}
  else if(t==6||t==7){o.push({x:cx,y:.05,z:cz,sx:t==6?cs*1.8:.04,sy:.035,sz:t==6?.04:cs*1.8,rx:0,ry:(rnd()-.5)*.3,rz:(rnd()-.5)*.2,c:wc()});pile(1,.04)}
  else if(t==8){rb(cx,0,cz,.14,.1,.14,pc());const sy=.24+rnd()*.25;o.push({x:cx,y:.1+sy/2,z:cz,sx:.085,sy,sz:.085,rx:(rnd()-.5)*.25,ry:rnd()*3,rz:(rnd()-.5)*.25,c:pc()})}
  else if(t==9){const hp=.26+rnd()*.14;rb(cx-.1,0,cz,.09,hp,.1,pc(),0);rb(cx+.1,0,cz,.09,hp*.8,.1,pc(),0);o.push({x:cx+.03,y:hp+.035,z:cz,sx:.26,sy:.07,sz:.1,rx:0,ry:(rnd()-.5)*.2,rz:(rnd()-.5)*.5,c:pc()})}
  else if(t==10){for(let j=0;j<3;j++)o.push({x:cx+(j-1)*.07,y:.05+(1-Math.abs(j-1))*.06,z:cz,sx:.1,sy:.025,sz:.12,rx:0,ry:rnd()*.4,rz:(j-1)*.6,c:dc()});pile(1,.04)}
  else if(t==11){const al=rnd()<.5,hh=.42+rnd()*.24;rb(cx,0,cz,al?.24:.07,hh,al?.07:.24,pc(),0);rb(cx+(rnd()-.5)*.05,hh,cz,al?.13:.06,.1+rnd()*.06,al?.06:.13,pc(),0);pile(2,.06)}
  else if(t==12){const hh=.2+rnd()*.25;o.push({x:cx,y:hh/2,z:cz,sx:.03,sy:hh,sz:.03,rx:(rnd()-.5)*.5,ry:rnd()*3,rz:(rnd()-.5)*.5,c:wc()});o.push({x:cx+.05,y:.02,z:cz+.04,sx:.03,sy:.03,sz:.2,rx:0,ry:rnd()*3,rz:0,c:wc()})}
  else if(t==13){for(let j=0;j<2;j++)o.push({x:cx+(rnd()-.5)*.04,y:.01+j*.014,z:cz+(rnd()-.5)*.04,sx:cs*.9,sy:.012,sz:cs*.7,rx:0,ry:rnd()*3.14,rz:0,c:cc()})}
  o.forEach(k=>{k.d=rank[i];bl.push(k)})}
 if(bl.length>118){bl.sort((a,b)=>b.sx*b.sy*b.sz-a.sx*a.sy*a.sz);bl=bl.slice(0,118)}
 r={blocks:bl,tiles:w.tiles,G};RCH.set(key,r);return r}
const ruinMat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}),mv3=new THREE.Vector3(),mnm=new THREE.Matrix3(),mcc=new THREE.Color();
function mergeBlocks(bl){const pos=[],nor=[],col=[],idx=[],bp=gB.attributes.position,bn=gB.attributes.normal,bi=gB.index;let off=0;
 bl.forEach(k=>{dum.position.set(k.x,k.y,k.z);dum.rotation.set(k.rx,k.ry,k.rz);dum.scale.set(k.sx,k.sy,k.sz);dum.updateMatrix();mnm.getNormalMatrix(dum.matrix);mcc.setHex(k.c);
  for(let i=0;i<bp.count;i++){mv3.fromBufferAttribute(bp,i).applyMatrix4(dum.matrix);pos.push(mv3.x,mv3.y,mv3.z);mv3.fromBufferAttribute(bn,i).applyMatrix3(mnm).normalize();nor.push(mv3.x,mv3.y,mv3.z);col.push(mcc.r,mcc.g,mcc.b)}
  for(let i=0;i<bi.count;i++)idx.push(bi.getX(i)+off);off+=bp.count});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);return g}
function ruin(g,b,own){const m=new THREE.Mesh(mergeBlocks(ruinData(b,own=="E"?"E":"D").blocks),ruinMat);m.castShadow=m.receiveShadow=true;g.add(m);scorch(g,b)}
const CBP=[];for(let i=0;i<380;i++){const m=new THREE.Mesh(gB,M(0xc9a46c));m.visible=false;m.castShadow=true;SC.add(m);CBP.push(m)}
function startBlocks(b,g,dur){const rd=ruinData(b,G.mode=="attack"?"E":"D"),hb=b.t=="tower"?b.lv*TL+.3:b.t=="palace"?.9:.55,out=[];
 for(const k of rd.blocks){const m=CBP.find(x=>!x.userData.u);if(!m)break;m.userData.u=1;m.material=M(k.c);m.scale.set(k.sx,k.sy,k.sz);m.visible=false;
  const y0=k.y+.12+Math.random()*hb;out.push({m,b:k,dl:k.d*dur*.62+Math.random()*.08,ft:Math.sqrt(2*Math.max(.05,y0-k.y)/9)+.08,y0,lx:rr()*.35,lz:rr()*.35,r0:rr()*3,r1:rr()*3,r2:rr()*3,ld:0})}
 return out}
function campMdl(g,b,K,st,hs,own){const WD=0x6a4628,WL=0x8a6a40,t=b.t,fc=0x2a8f86,bc=own=="E"?0xb8472f:fc;g.userData.fp=Math.random()*6;g.userData.lans=[];
 const lamp=(x,z)=>{B(g,.02,.5,.02,WD,x,0,z);B(g,.16,.02,.02,WD,x+.07,.5,z);const lm=new THREE.Mesh(gB,LAMP);lm.scale.set(.07,.1,.07);lm.position.set(x+.14,.4,z);g.add(lm);
  const ls=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,color:0xffc060,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.75}));ls.position.set(x+.14,.42,z);ls.scale.setScalar(.35);ls.userData.p=Math.random()*6;g.add(ls);g.userData.lans.push(ls)},
  banner=(x,z)=>{B(g,.025,1.05,.025,WD,x,0,z);const bf=new THREE.Group();bf.position.set(x,1.0,z);g.add(bf);B(bf,.36,.22,.02,bc,.18,-.22,0);B(bf,.36,.05,.025,0xe8c04a,.18,-.12,0);B(bf,.1,.1,.02,0xf5e9c8,.08,-.18,0);g.userData.fl=bf};
 if(t=="tent"||t=="palace"){const big=t=="palace",lv=big?0:b.lv,k=big?1.25:[0,.72,1,1.3][lv],pal=own=="E"?[0x8a2a22,0x4a3a30,0xb8472f,0x2f2a26]:[0xe8dcc0,0xc79a52,0xa4502f,0xd9c9a0],cc=big?0xb8472f:pal[Math.floor(hs*4)%4],gg=new THREE.Group();g.add(gg);gg.rotation.z=st>1?.12:0;
  if(lv==3){gg.rotation.y=hs<.5?0:PI/2;for(const sg of[-1,1])B(gg,1.08,.025,.66,cc,0,.25-.0125,sg*.2,0,sg*.896,0);B(gg,1.12,.04,.04,WD,0,.49,0);
   for(const e of[-1,1]){B(gg,.03,.34,.5,shade(cc,.85),e*.54,0,0);B(gg,.03,.5,.03,WD,e*.56,0,0)}B(gg,.03,.3,.26,0x241a12,.545,0,0);for(const sx of[-1,1])for(const sz of[-1,1])B(gg,.03,.1,.03,WD,sx*.46,0,sz*.38);
   B(gg,.025,.4,.025,WD,.56,.49,0);B(gg,.02,.14,.26,own=="E"?0xb8472f:0xe8c04a,.56,.75,.13);B(gg,.4,.015,.3,0xa4502f,.8,0,0);banner(.86,-.36);lamp(.66,.3)}
  else if(lv==1){Q(gg,gS,.36,.3,.36,cc,0,.04,0);B(gg,.1,.14,.03,0x241a12,0,0,.33);B(gg,.02,.12,.02,WD,0,.3,0);for(let i=0;i<3;i++){const a=i*2.1+.5;B(g,.025,.025,.1,WD,Math.cos(a)*.42,0,Math.sin(a)*.42,-a)}}
  else{const rd=hs<.5;Q(gg,rd?gCone:gP,.5*k*(rd?1:1.15),.58*k,.5*k*(rd?1:1.15),cc,0,rd?.51*k:.44*k,0,rd?0:PI/4);Q(gg,gC,.5*k,.2*k,.5*k,shade(cc,.9),0,.11*k,0);Q(gg,gC,.52*k,.035,.52*k,big?0xe8c04a:0xa4502f,0,.04,0);
   B(gg,.2*k,.26*k,.03,0x241a12,0,0,.5*k*.95);for(let i=0;i<4;i++){const a=i*PI/2+.4;B(g,.03,.03,.14,WD,Math.cos(a)*.56*k,0,Math.sin(a)*.56*k,-a)}
   if(big){B(g,.025,.5,.025,WD,0,.8,0);{const bf=new THREE.Group();bf.position.set(0,1.3,0);g.add(bf);B(bf,.28,.16,.02,0xe8c04a,.15,-.16,0);g.userData.fl=bf}B(g,.5,.015,.3,0xa4502f,0,0,.8);lamp(-.55,.82);lamp(.45,.82)}}
  dmgFx(g,.5,.8,st,b.x*3+b.y);return}
 if(t=="tower"){const n=b.lv;for(let l=0;l<n;l++){const y0=l*TL,w=.78-.05*l;for(const sx of[-1,1])for(const sz of[-1,1])B(g,.07,TL+.03,.07,WD,sx*w/2,y0,sz*w/2);
   for(const y of[.18,.5])D4.forEach(([a,c])=>B(g,a?.04:w,.04,c?.04:w,WL,a*w/2,y0+TL*y,c*w/2));for(const x of[-1,1])for(const sg of[-1,1])B(g,.03,TL*1.15,.03,WL,x*w/2,y0,0,0,sg*.75,0)}
  const w=.78-.05*(n-1),y=n*TL;B(g,w+.14,.06,w+.14,WL,0,y,0);D4.forEach(([a,c])=>{for(const hh of[.1,.2])B(g,a?.03:w+.14,.035,c?.03:w+.14,WL,a*(w+.14)/2,y+.06+hh,c*(w+.14)/2)});
  for(const sx of[-1,1])for(const sz of[-1,1]){B(g,.04,.26,.04,WD,sx*(w+.1)/2,y+.06,sz*(w+.1)/2);B(g,.03,.4,.03,WD,sx*w*.4,y+.06,sz*w*.4)}
  Q(g,gP,w*.95,.5,w*.95,fc,0,y+.06+.4+.19,0,PI/4);B(g,.04,n*TL+.1,.04,WD,w/2+.04,0,-.1);B(g,.04,n*TL+.1,.04,WD,w/2+.04,0,.1);for(let k=0;k<n*3;k++)B(g,.04,.03,.2,WD,w/2+.04,.2+k*.23,0);
  B(g,.025,.4,.025,WD,0,y+.9,0);{const bf=new THREE.Group();bf.position.set(0,y+1.25,0);g.add(bf);B(bf,.26,.15,.02,0xb8472f,.14,-.15,0);g.userData.fl=bf}dmgFx(g,n*TL,.8,st,b.x*7+b.y);return}
 if(t=="wall"){const hh=st>1?.4:.55;B(g,.3,.06,.3,0xb8a070,0,0,0);Q(g,gC,.07,hh,.07,WD,0,hh/2,0);Q(g,gCone,.08,.14,.08,0x5a3a20,0,hh+.07,0);B(g,.12,.07,.02,0xb8472f,.09,hh-.15,0);
  D4.forEach(([a,c])=>{if(K(b.x+a,b.y+c)){for(const y of[.14,.3])B(g,a?.78:.03,.035,c?.78:.03,WL,a*.39,y,c*.39);for(const k of[.2,.4,.6]){B(g,.04,hh*.8,.04,WD,a*k,0,c*k);Q(g,gCone,.05,.1,.05,0x5a3a20,a*k,hh*.8+.05,c*k)}}});dmgFx(g,hh,.3,st,b.x*7+b.y);return}
 if(t=="granary"){for(const sx of[-1,1])for(const sz of[-1,1])B(g,.06,.2,.06,WD,sx*.24,0,sz*.24);B(g,.66,.04,.66,WL,0,.2,0);Q(g,gC,.3,.36,.3,0xb08a4a,0,.44,0);Q(g,gCone,.42,.3,.42,0xa9894f,0,.77,0);B(g,.1,.2,.02,0x241a12,0,.24,.3);
  const f=b.lootMax?b.loot/b.lootMax:0;B(g,.34,.02+.13*f,.2,0xe8c04a,0,0,.52);B(g,.14,.12,.12,0xc9b48a,.3,0,.5,.4);if(f<.5)B(g,.12,.1,.1,0xe8dcc0,-.3,0,.5,.2);dmgFx(g,.6,.7,st,b.x*5+b.y)}}
function stoneMdl(g,b,K,st,hs){const t=b.t,LS=0xd8cdb4,LD=0xb9ad94,LL=0xe8dec6,WD=0x6a4628,DK=0x2a2018,bl=[];
 const bb=(x,y0,z,sx,sy,sz,c,ry=0,rx=0,rz=0)=>bl.push({x,y:y0+sy/2,z,sx,sy,sz,rx,ry,rz,c}),mk=()=>{const m=new THREE.Mesh(mergeBlocks(bl),ruinMat);m.castShadow=m.receiveShadow=true;g.add(m)},
  flag=y=>{B(g,.025,.5,.025,WD,0,y,0);const bf=new THREE.Group();bf.position.set(0,y+.5,0);g.add(bf);B(bf,.3,.17,.02,0xb8472f,.15,-.17,0);g.userData.fl=bf;g.userData.fp=hs*6};
 if(t=="wall"){const hh=st>1?.8:1.05,th=.62;bb(0,0,0,.84,.12,.84,LD);bb(0,.12,0,th,hh,th,LS);bb(0,.12+hh,0,th+.06,.07,th+.06,LL);
  for(const y of[.35,.62,.89])if(y<hh)bb(0,.12+y,0,th+.014,.02,th+.014,0x9d9482);
  for(const sx of[-1,1])for(const sz of[-1,1])bb(sx*.22,.19+hh,sz*.22,.15,.17,.15,LS);
  D4.forEach(([a,c])=>{if(K(b.x+a,b.y+c)){bb(a*.39,.12,c*.39,a?.78:th,hh,c?.78:th,LS);bb(a*.39,.12+hh,c*.39,a?.78:th+.06,.07,c?.78:th+.06,LL);
   for(const k of[.12,.38,.64])for(const sd of[-1,1])if(!(st>1&&k==.38))bb(a?a*k:sd*.22,.19+hh,c?c*k:sd*.22,.15,.17,.15,LS)}});
  if(b.ladder>0){const ld=b.ld||[1,0],fx=Math.abs(ld[0])>=Math.abs(ld[1])?Math.sign(ld[0]):0,fz=fx?0:Math.sign(ld[1]),L=hh+.5;
   if(b.bridge)bb(fx*.78,.12+hh,fz*.78,fx?1.1:.56,.07,fz?1.1:.56,WD);
   else{for(const sd of[-1,1])bb(fx?fx*.56:sd*.14,.02,fz?fz*.56:sd*.14,.04,L,.04,WD,0,fz?-fz*.3:0,fx?fx*.3:0);
    for(let i=0;i<5;i++)bb(fx?fx*(.56-.05*i*.3):0,.18+i*.22,fz?fz*(.56-.05*i*.3):0,fx?.05:.3,.04,fz?.05:.3,WD)}}
  mk();dmgFx(g,hh,.62,st,b.x*7+b.y);return}
 if(t=="tower"){const n=b.lv||3,w0=.92;bb(0,0,0,1.04,.16,1.04,LD);
  for(let l=0;l<n;l++){const y0=.16+l*TL,w=w0-.03*l;bb(0,y0,0,w,TL,w,LS);bb(0,y0+TL-.04,0,w+.06,.06,w+.06,LL);D4.forEach(([a,c])=>bb(a*(w/2+.005),y0+TL*.35,c*(w/2+.005),a?.03:.06,.26,c?.03:.06,DK))}
  const y=.16+n*TL,w=w0-.03*(n-1),pw=(w+.22)/2-.08;bb(0,y,0,w+.22,.1,w+.22,LL);
  D4.forEach(([a,c])=>{for(const sd of[-.32,0,.32])if(!(st>1&&sd==0))bb(a?a*pw:sd,y+.1,c?c*pw:sd,.14,.2,.14,LS)});
  for(const sx of[-1,1])for(const sz of[-1,1])bb(sx*pw,y+.1,sz*pw,.18,.3,.18,LL);
  mk();flag(y+.1);dmgFx(g,n*TL,.9,st,b.x*7+b.y);return}
 if(t=="gate"){const hh=1.05;bb(0,0,0,.9,.12,.9,LD);bb(-.35,.12,0,.3,hh,.62,LS);bb(.35,.12,0,.3,hh,.62,LS);bb(0,.12+.74,0,.6,.31,.62,LS);bb(0,.12+hh,0,1,.07,.7,LL);
  bb(-.2,.12+.55,0,.1,.2,.62,LS,0,0,.7);bb(.2,.12+.55,0,.1,.2,.62,LS,0,0,-.7);
  for(const x of[-.4,-.13,.13,.4])for(const sz of[-1,1])bb(x,.19+hh,sz*.22,.14,.17,.15,LS);
  if(b.oil){bb(0,.19+hh,.2,.3,.12,.24,0x2a2a30);bb(0,.31+hh,.2,.24,.02,.18,0xff8a2a)}
  if(st<3){const open=st>=2;for(const sg of[-1,1]){bb(sg*.15,.12,.06,.28,.7,.07,WD,open?sg*.5:0);bb(sg*.15,.12+.2,.1,.28,.04,.03,0x3a3a42);bb(sg*.15,.12+.45,.1,.28,.04,.03,0x3a3a42)}}
  mk();dmgFx(g,hh,.7,st,b.x*5+b.y);return}
 if(t=="palace"){bb(0,0,0,1.14,.5,1.14,LS);bb(0,.5,0,.94,.5,.94,LL);bb(0,1,0,.72,.3,.72,0xe3c16f);bb(0,1.3,0,.82,.06,.82,LL);
  for(const sx of[-1,1])for(const sz of[-1,1]){bb(sx*.5,.5,sz*.5,.2,.95,.2,LD);bb(sx*.5,1.45,sz*.5,.26,.06,.26,LL);bb(sx*.5,1.51,sz*.5,.14,.16,.14,0xb8472f)}
  D4.forEach(([a,c])=>{for(const sd of[-.3,0,.3])bb(a?a*.36:sd,1.36,c?c*.36:sd,.12,.16,.12,LS)});
  bb(0,0,.57,.26,.34,.03,DK);mk();flag(1.36);dmgFx(g,1.2,1.1,st,b.x*3+b.y);return}
 if(t=="house"){const two=hs<.3,hh=.34,cs=[0xd9b97a,0xcfae6e,0xe0c68a][Math.floor(hs*3)%3];bb(0,0,0,.72,hh,.72,cs);if(two)bb(0,hh,0,.5,.26,.5,cs);const y=hh+(two?.26:0);bb(0,y,0,.78,.05,.78,0xc9a46c);
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])bb(sx*.32,y+.05,sz*.32,.1,.08,.1,0xc9a46c);bb(0,0,.37,.14,.22,.03,DK);bb(.2,.2,.37,.1,.08,.03,DK);if(hs>.6)bb(-.15,.22,.5,.4,.03,.2,0xb8472f,0,.25,0);
  mk();dmgFx(g,.4,.7,st,b.x*5+b.y);return}}
function mdl(b,K,own){const g=new THREE.Group(),h=H(W(b.x),W(b.y));g.position.set(W(b.x),h,W(b.y));const hs=hash(b.x,b.y);{const fd=CUR&&inG(b.x,b.y)?CUR.FD[b.x][b.y]:0;if(fd>.03&&b.t!="spikes"&&b.t!="firebreak")B(g,.95,fd+.03,.95,0x9d8c75,0,-fd-.03,0)}
 if(b.dead){ruin(g,b,own);return g}if((own=="D"&&b.t!="pen"&&b.t!="spikes"&&b.t!="firebreak")||b.t=="tent"){campMdl(g,b,K,dstage(b),hs,own);return g}if(b.stone||b.t=="gate"||b.t=="house"){stoneMdl(g,b,K,dstage(b),hs);return g}const st=dstage(b),fc=own=="D"?0x2a8f86:0xb8472f;
 const flag=(y)=>{B(g,.025,.5,.025,WOOD,0,y,0);B(g,.28,.16,.02,fc,.15,y+.32,0);B(g,.1,.1,.025,0xf5e9c8,.1,y+.35,0)};
 if(b.t=="wall"){const hh=st>1?.58:.78;B(g,.64,.1,.64,0x8a7a65,0,0,0);B(g,.44,hh,.44,0xc9a46c,0,.1,0);B(g,.52,.06,.52,0xb8996a,0,.1+hh,0);
  D4.forEach(([a,c],d)=>{if(K(b.x+a,b.y+c)){B(g,a?.78:.28,hh*.8,c?.78:.28,0xbfa066,a*.39,.1,c*.39);for(const k of[.3,.6])B(g,.12,.1,.12,0xc9a46c,a*k,.1+hh*.8,c*k)}});
  dmgFx(g,hh,.44,st,b.x*7+b.y)}
 else if(b.t=="tower"){const n=b.lv,rd=hs<.4,fp=.8+.2*hash(b.x+61,b.y+7),tv=Math.floor(hash(b.x+13,b.y+29)*3),wc=[0xc9a46c,0xb8b0a0,0xe3d7bb][tv],wb=[0x9d8c75,0x8f8878,0xa89a80][tv];
  for(let l=0;l<n;l++){const y0=l*TL,w=(.92-.05*l)*fp;rd?Q(g,gC,w/2,TL,w/2,l?wc:wb,0,y0+TL/2,0):B(g,w,TL,w,l?wc:wb,0,y0,0);
   if(!l)rd?Q(g,gC,w/2+.04,.12,w/2+.04,0x8a7a65,0,.06,0):B(g,w+.08,.12,w+.08,0x8a7a65,0,0,0);
   D4.forEach(([a,c])=>B(g,a?.04:.07,.3,c?.04:.07,0x2a2018,a*(w/2+.01),y0+TL*.4,c*(w/2+.01)))}
  const y=n*TL,tw=(.92-.05*(n-1))*fp+.1;rd?Q(g,gC,tw*.58,.08,tw*.58,0xb8996a,0,y+.04,0):B(g,tw+.08,.08,tw+.08,0xb8996a,0,y,0);
  if(rd)for(let i=0;i<8;i++){const an=i*PI/4;B(g,.14,.2,.14,wc,Math.cos(an)*tw*.5,y+.08,Math.sin(an)*tw*.5,-an)}else{D4.forEach(([a,c])=>B(g,a?.08:tw,.16,c?.08:tw,wc,a*tw/2,y+.08,c*tw/2));for(const sx of[-1,1])for(const sz of[-1,1])B(g,.18,.26,.18,wc,sx*tw/2,y+.08,sz*tw/2)}
  for(const sg of[-1,1])B(g,.05,n*TL+.2,.05,WOOD,.46*fp+.04,0,sg*.12);for(let k=0;k<n*3;k++)B(g,.04,.04,.28,WOOD,.46*fp+.04,.2+k*.23,0);
  for(const sx of[-1,1])for(const sz of[-1,1])B(g,.05,.5,.05,WOOD,sx*tw*.42,y+.1,sz*tw*.42);
  if(rd)Q(g,gCone,tw*.62,.7,tw*.62,0xa9894f,0,y+.95,0);else if(tv==1)Q(g,gP,tw+.3,.8,tw+.3,0xa9894f,0,y+.9,0,PI/4);else B(g,tw+.14,.07,tw+.14,0xa9894f,0,y+.55,0);
  const fy=y+(rd?1.15:.62);B(g,.025,.45,.025,WOOD,0,fy,0);B(g,.28,.16,.02,fc,.15,fy+.28,0);dmgFx(g,n*TL,.92*fp,st,b.x*7+b.y)}
 else if(b.t=="granary"){Q(g,gC,.36,.42,.36,0xd9b97a,0,.21,0);Q(g,gC,.38,.05,.38,0xb89a62,0,.12,0);Q(g,gCone,.46,.34,.46,0xa9894f,0,.6,0);B(g,.14,.2,.04,0x241a12,0,0,.35);{const f=b.lootMax?b.loot/b.lootMax:0;B(g,.34,.02+.13*f,.2,0xe8c04a,0,0,.5);if(f<.4)B(g,.12,.1,.1,0xc9b48a,.3,0,.45,.5)}dmgFx(g,.5,.7,st,b.x*5+b.y)}
 else if(b.t=="pen"){B(g,.92,.02,.92,0xb9a070,0,0,0);for(const[a,c]of D4){B(g,a?.04:.9,.05,c?.04:.9,WOOD,a*.44,.12,c*.44);B(g,a?.04:.9,.05,c?.04:.9,WOOD,a*.44,.24,c*.44);for(const o of[-.44,0,.44])B(g,.07,.32,.07,0x8a6a40,a?a*.44:o,0,c?c*.44:o)}
  [[-.18,-.15,.4],[.15,-.2,2.6],[-.12,.18,1.2],[.2,.15,4.1]].slice(0,Math.ceil(b.loot/25)).forEach(([x,z,ry],i)=>{B(g,.2,.12,.12,i%3?0xf1ecdc:0x7a6a58,x,.08,z,ry);B(g,.14,.08,.08,0x3a2e26,x,0,z,ry);B(g,.07,.08,.07,0x3a2e26,x+Math.cos(ry)*.12,.12,z-Math.sin(ry)*.12,ry)})}
 else if(b.t=="firebreak"){B(g,.92,.025,.92,0x8f7a55,0,0,0);for(let i=0;i<5;i++)B(g,.84,.012,.03,0x7a6644,0,.025,-.36+i*.18);for(const[x,z]of[[-.35,-.3],[.3,.32],[-.1,.35]])B(g,.1,.07,.08,0x9d8c75,x,0,z,hash(x*9,z*9)*3)}
 else if(b.t=="spikes"){for(let i=0;i<8;i++){const a=hash(b.x+i,b.y)*PI*2,d=.12+hash(b.x,b.y+i)*.3,o=Q(g,gCone,.035,.34,.035,WOOD,Math.cos(a)*d,.17,Math.sin(a)*d);o.rotation.z=(hash(i,b.x)-.5)*.5;o.rotation.x=(hash(b.y,i)-.5)*.5}B(g,.9,.03,.9,0x8a6a40,0,0,0)}
 else if(b.t=="palace"){B(g,1.04,.32,1.04,0xc9a46c,0,0,0);B(g,.86,.34,.86,0xe3c16f,0,.32,0);B(g,.6,.3,.6,0xd9b25a,0,.66,0);Q(g,gS,.32,.3,.32,0x2f7f78,0,.96,0);
  for(const sx of[-1,1])for(const sz of[-1,1]){Q(g,gC,.07,.55,.07,0xe3d7bb,sx*.5,.55,sz*.5);Q(g,gCone,.09,.16,.09,0xb8472f,sx*.5,.9,sz*.5)}B(g,.3,.2,.04,0x241a12,0,0,.52);flag(1.2);dmgFx(g,.9,1,st,b.x*3+b.y)}
 return g}
const ents=new Map(),qents=new Map(),gm=new THREE.Group();SC.add(gm);
let KK=()=>0;const EM=[];
const addEm=(b,born,g)=>EM.push({b,x:g.position.x,z:g.position.z,born,a1:0,a2:0,a3:0}),rmEm=b=>{for(let i=EM.length-1;i>=0;i--)if(EM[i].b===b)EM.splice(i,1)};
function syncB(now){const L=G.sim?G.sim.bl:G.mine,gr=[],own=G.mode=="attack"?"A":"D";L.forEach(b=>{if(!b.dead&&(b.t=="wall"||b.t=="tower"||b.t=="palace"||b.t=="gate"))gr[b.x+b.y*N]=1});
 const K=(x,y)=>x<0||y<0||x>=N||y>=N?0:gr[x+y*N]||0,lv=new Set(L);KK=K;ents.forEach((e,b)=>{if(!lv.has(b)){TG.remove(e.g);ents.delete(b);rmEm(b)}});
 L.forEach(b=>{const st=b.dead?9:dstage(b),key=[b.t,b.lv,st,b.t=="wall"?D4.map(([a,c])=>K(b.x+a,b.y+c)).join(""):"",own,Math.ceil((b.loot||0)/25),b.ladder>0?1:0,b.bridge?1:0,b.stone?1:0].join();let e=ents.get(b);if(e&&e.col)return;
  if(!e||e.k!=key){if(e&&b.dead&&!e.dead&&G.sim){startCollapse(b,e,now,key);return}
   if(e){TG.remove(e.g);rmEm(b)}const g=mdl(b,K,own=="A"?"E":"D");TG.add(g);ents.set(b,{g,k:key,dead:b.dead});if(b.dead)addEm(b,-999,g)}})}
function startCollapse(b,e,now,key){const big=b.t=="tower"||b.t=="palace",g=e.g;e.k=key;e.dead=1;e.col={t0:now,dur:big?2.2:1.5,blk:startBlocks(b,g,big?2.2:1.5),px:g.position.x,py:g.position.y,pz:g.position.z,ax:Math.random()*2-1,az:Math.random()*2-1,x:g.position.x,big};
 debris(b,big?10:5);smokeBurst(g.position.x,g.position.z,big?36:18);shake=Math.max(shake,big?.55:.2);snd("crumble",big?1:.6);
 if(big){slowT=1.3;focusOn(g.position.x,g.position.z,3)}else if(b.t=="wall"&&!G.sim.br){G.sim.br=1;focusOn(g.position.x,g.position.z,2.4);say("🧱 Wall breached!")}}
/* instanced soldiers */
const MAXS=2800,dum=new THREE.Object3D(),cl=new THREE.Color();dum.rotation.order='YXZ';
const mkI=(geo,sh)=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true}),MAXS);m.castShadow=!!sh;m.count=0;m.frustumCulled=false;m.setColorAt(0,cl.setHex(0xffffff));SC.add(m);return m};
const iBody=mkI(gB,1),iHead=mkI(gS,0),iSh=mkI(gB,1),iTip=mkI(gCone,0),iShd=mkI(gC,0),IM=[iBody,iHead,iSh,iTip,iShd];let ni=0;
const shade=(c,f)=>(Math.min(255,(c>>16&255)*f)<<16)|(Math.min(255,(c>>8&255)*f)<<8)|Math.min(255,(c&255)*f)|0;
function put(m,x,y,z,sx,sy,sz,rx,ry,rz,c){dum.position.set(x,y,z);dum.rotation.set(rx,ry,rz);dum.scale.set(sx,sy,sz);dum.updateMatrix();m.setMatrixAt(ni,dum.matrix);m.setColorAt(ni,cl.setHex(c))}
function sold(x,y,z,fa,type,side,sw,th,lie){if(ni>=MAXS)return;const own=side=="D",tc=shade(own?0x2a8f86:0x8a2a22,.88+.2*((ni*37)%11)/11),hc=own?0xf3ead0:0x1d1a17,c=Math.cos(fa),sn=Math.sin(fa),Z=.0001;
 if(lie){put(iBody,x,y+.04,z,.1,.17,.07,0,fa,PI/2,tc);put(iHead,x-c*.12,y+.05,z+sn*.12,.055,.055,.055,0,fa,0,hc);put(iSh,x+c*.1+sn*.06,y+.02,z-sn*.1+c*.06,.016,type=="archer"?.3:.5,.016,0,fa,PI/2,type=="sword"?0xe5e7eb:0x6a4628);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);put(iShd,x,y,z,Z,Z,Z,0,0,0,0);ni++;return}
 put(iBody,x,y+.1,z,.1,.17,.07,0,fa,0,tc);put(iHead,x,y+.23,z,.055,.055,.055,0,fa,0,hc);
 const O=[.08,.1,.03+th],part=(m,px,py,pz,sx,sy,sz,tilt,col,swing)=>{swing=swing===undefined?sw:swing;const cs=Math.cos(swing),sS=Math.sin(swing),lx=O[0]+px,ly=O[1]+py*cs-pz*sS,lz=O[2]+py*sS+pz*cs;put(m,x+lx*c+lz*sn,y+ly,z-lx*sn+lz*c,sx,sy,sz,swing+tilt,fa,0,col)};
 if(type=="spear"){part(iSh,0,.22,0,.016,.6,.016,0,0x6a4628);part(iTip,0,.56,0,.035,.09,.035,0,0xd8d8dc);part(iShd,-.17,.04,.04,.07,.014,.07,PI/2,tc,0)}
 else if(type=="sword"){part(iSh,0,.14,.03,.016,.24,.03,0,0xe5e7eb);part(iTip,0,.02,.03,.04,.05,.04,0,0xc9a227);part(iShd,-.17,.04,.04,.07,.014,.07,PI/2,0xc9a227,0)}
 else if(type=="archer"){part(iSh,0,.12,.05,.014,.3,.014,.15,0x6a4628);part(iTip,-.1,.14,-.1,.04,.14,.04,0,0x6b4a2b);put(iShd,x,y,z,Z,Z,Z,0,0,0,0)}
 else if(type=="water"){put(iSh,x,y,z,Z,Z,Z,0,0,0,0);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);part(iShd,.02,.1,.06,.07,.1,.07,0,0x4a90b8,0)}
 else if(type=="ladder"){part(iSh,.0,.34,0,.05,.95,.025,.25,0x8a6a40);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);put(iShd,x,y,z,Z,Z,Z,0,0,0,0)}
 else{put(iSh,x,y,z,Z,Z,Z,0,0,0,0);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);put(iShd,x,y,z,Z,Z,Z,0,0,0,0)}
 ni++}
function mkSquad(q){const g=new THREE.Group(),tc=q.side=="D"?0x2a8f86:0x8a2a22,ph=Math.random()*6,perm=[...Array(36).keys()];for(let i=35;i>0;i--){const j=Math.random()*(i+1)|0;[perm[i],perm[j]]=[perm[j],perm[i]]}
 B(g,.025,.75,.025,WOOD,0,0,-.5);const fl=new THREE.Group();fl.position.set(0,.75,-.5);g.add(fl);B(fl,.28,.16,.02,tc,.14,-.16,0);B(fl,.28,.04,.025,{spear:0xffffff,sword:0xe8c33a,archer:0x6bbf59,water:0x4a90b8,ram:0x8a8a92,ladder:0xc79a52,siege:0x6a4628}[q.t],.14,-.06,0);
 const sk=new THREE.Group();sk.position.y=.32;[[-.2,0],[.1,.1],[0,-.15],[.22,-.1]].forEach(([x,z],i)=>B(sk,.17,.13,.13,i%2?0xc9b48a:0xe8dcc0,x,0,z,i));g.add(sk);
 const bar=new THREE.Group();bar.position.y=q.t=="siege"?2.9:1.05;B(bar,.5,.06,.02,0x000000,0,0,0);const fg=B(bar,.48,.04,.03,q.side=="D"?0x4ade80:0xef4444,0,.01,0);g.add(bar);
 const tch=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,color:0xff8a2a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9}));tch.position.set(.32,.55,.3);tch.visible=false;g.add(tch);
 let ram=null,lg=null;if(q.t=="ram"){ram=new THREE.Group();g.add(ram);lg=new THREE.Group();ram.add(lg);B(lg,.15,.15,1.2,0x5a3a20,0,.22,0);B(lg,.22,.22,.14,0x4a4a52,0,.19,.66);
  for(const sx of[-1,1]){B(ram,.05,.4,.05,WOOD,sx*.3,0,.4);B(ram,.05,.4,.05,WOOD,sx*.3,0,-.4);B(ram,.04,.2,.2,0x4a3220,sx*.34,0,.5);B(ram,.04,.2,.2,0x4a3220,sx*.34,0,-.5)}B(ram,.72,.04,1.1,0xa4502f,0,.46,0);B(ram,.04,.1,1.1,0x6a4628,0,.5,0)}
 let stw=null,br=null;if(q.t=="siege"){stw=new THREE.Group();g.add(stw);const HD=[0xc79a52,0xa4502f];B(stw,1.04,.12,1.3,0x5a3a20,0,.2,0);
  for(const sx of[-1,1])for(const sz of[-.42,.42])B(stw,.07,.3,.3,0x2a2018,sx*.54,0,sz);
  for(const sx of[-1,1])for(const sz of[-1,1])B(stw,.07,2.4,.07,WOOD,sx*.44,.32,sz*.5);
  for(let l=0;l<3;l++){const y0=.34+l*.72;for(const sx of[-1,1])B(stw,.04,.66,1.04,HD[l%2],sx*.47,y0,0);B(stw,.9,.66,.04,HD[(l+1)%2],0,y0,-.52);if(l<2)B(stw,.9,.05,1.04,0x6a4628,0,y0+.67,0)}
  B(stw,1.12,.07,1.34,0x6a4628,0,2.5,0);for(let i=-2;i<=2;i++){B(stw,.14,.16,.14,0x8a6a40,i*.24,2.57,-.62);B(stw,.14,.16,.14,0x8a6a40,i*.24,2.57,.62)}B(stw,.025,.5,.025,WOOD,0,2.57,-.3);B(stw,.26,.15,.02,0xb8472f,.13,2.9,-.3);
  br=new THREE.Group();br.position.set(0,2.5,.66);stw.add(br);B(br,.66,.05,1.3,0x8a6a40,0,0,0);br.rotation.x=-1.5}
 return{g,fl,bar,fg,sk,tch,ram,lg,stw,br,ph,perm,fa:q.fa,lastM:Math.min(36,Math.ceil(nn(q)*.9)),pos:[]}}
const fallen=(s,p,q)=>{if(!p)return;s.fl.push({x:p[0],z:p[1],y:p[2],fa:Math.random()*6.3,t:q.t,side:q.side});if(s.fl.length>650)s.fl.shift()};
function syncQ(t){const s=G.sim,L=s?s.sq:[],lv=new Set(L);if(s&&!s.fl)s.fl=[];ni=0;
 if(WSIM!==s){WRK.forEach(w=>{WG.remove(w.g);rmEm(w.wk)});WRK.length=0;DYING.forEach(d=>{gm.remove(d.g);rmEm(d.wk)});DYING.length=0;WSIM=s}
 qents.forEach((e,q)=>{if(!lv.has(q)){qents.delete(q);
  if(s&&q.hp<=0&&!q.gone&&(q.t=="siege"||q.t=="ram")){const wx=Wc(q.x),wz=Wc(q.y),big=q.t=="siege",wk={wreck:1};e.bar.visible=false;DYING.push({g:e.g,t0:gt,q,fa:e.fa,tilt:Math.random()<.5?-1:1,wk,dur:big?1.4:.9});
   EM.push({b:wk,x:wx,z:wz,born:gt,a1:0,a2:0,a3:0});debrisAt(wx,wz,big?2.2:.6,big,big?16:8);smokeBurst(wx,wz,big?30:14);snd("crumble",big?.9:.6);shake=Math.max(shake,big?.4:.2);say("🔥 "+T[q.t].n+" is destroyed and burns!")}
  else gm.remove(e.g);
  if(s&&q.hp<=0&&!q.gone)for(let i=0;i<e.lastM;i++)fallen(s,e.pos[i],q)}});
 L.forEach(q=>{let e=qents.get(q);if(!e){e=mkSquad(q);gm.add(e.g);qents.set(q,e)}const wx=Wc(q.x),wz=Wc(q.y);e.g.position.set(wx,H(wx,wz),wz);
  let d=q.fa-e.fa;d=Math.atan2(Math.sin(d),Math.cos(d));e.fa+=d*.12;const c=Math.cos(e.fa),sn=Math.sin(e.fa),m=q.t=="siege"?0:q.t=="ram"?Math.min(14,Math.ceil(nn(q)*.35)):Math.min(36,Math.ceil(nn(q)*.9)),sp=1+(1-q.hp/q.max)*.9,mg=q.mvg;
  for(let i=m;i<e.lastM;i++)fallen(s,e.pos[i],q);e.lastM=m;
  for(let i=0;i<m;i++){const sl=e.perm[i],ph=e.ph+i*1.7,col=sl%6,row=sl/6|0;let lx=(col-2.5)*.13*(mg?.7:1.1)*sp+Math.sin(t*.7+ph)*.02*sp,lz=(row-2.5)*.12*(mg?1.5:1)*sp+Math.cos(t*.6+ph)*.02*sp;if(q.t=="ram"){lx=(i%2?1:-1)*.4;lz=((i>>1)-3)*.17}else if(q.busy&&row<2)lz+=.07*Math.sin(t*5+ph);
   const px=wx+lx*c+lz*sn,pz=wz-lx*sn+lz*c,py=H(px,pz)+(mg?Math.abs(Math.sin(t*9+ph))*.04:0);e.pos[i]=[px,pz,py];
   sold(px,py,pz,e.fa,q.t,q.side,q.busy?(q.t=="archer"?-.4+Math.sin(t*3+ph)*.2:Math.sin(t*10+ph)*.9):0,q.busy&&q.t=="spear"?Math.max(0,Math.sin(t*10+ph))*.12:0,0)}
  if(e.br){e.stw.rotation.y=e.fa;e.br.rotation.x+=((q.docked?.75:-1.5)-e.br.rotation.x)*.08}if(e.ram){e.ram.rotation.y=e.fa;e.lg.position.z=q.busy?Math.sin(t*6)*.2:0}e.sk.visible=q.carry>0;e.tch.visible=q.role=="arson"||q.burn>0;if(e.tch.visible)e.tch.scale.setScalar(.5+.12*Math.sin(t*14+e.ph));e.fl.rotation.y=Math.sin(t*3+e.ph)*.35;const f=Math.max(.02,q.hp/q.max);e.fg.scale.x=.48*f;e.fg.position.x=-.24+.24*f;e.bar.rotation.y=PI/2-yaw});
 if(s)s.fl.forEach(f=>sold(f.x,f.y,f.z,f.fa,f.t,f.side,0,0,1));IM.forEach(m=>{m.count=ni;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true})}
/* particles, debris, emitters */
const fogS=new THREE.FogExp2(0xe6c88e,.011);let stA=0;
const WIND=[.7,.3],cS=new THREE.Color(0x2b2420),cOld=new THREE.Color(0x5a5048),cE=new THREE.Color(0x9a9082),cF=new THREE.Color(0xff8a2a),cF2=new THREE.Color(0xffd070),cD=new THREE.Color(0xc9b087),cD2=new THREE.Color(0x8a7a65),cW=new THREE.Color(0x6fb6e8),cW2=new THREE.Color(0xd8f0ff),cSt=new THREE.Color(0xeeeeee);
function mkPool(n,add,nf){const a=[];for(let i=0;i<n;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,fog:!nf,opacity:0}));s.visible=false;SC.add(s);a.push({s,l:0,m:1})}return{a,i:0}}
const SMK=mkPool(320),EMB=mkPool(220,1),TRL=mkPool(170,0,true);
function sp(P,x,y,z,vx,vy,vz,l,s0,s1,op,c0,c1){const p=P.a[P.i=(P.i+1)%P.a.length];Object.assign(p,{x,y,z,vx,vy,vz,l,m:l,s0,s1,op,c0,c1});p.s.visible=true}
function updP(P,dt){P.a.forEach(p=>{if(p.l<=0)return;p.l-=dt;if(p.l<=0){p.s.visible=false;return}const u=1-p.l/p.m;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx+=(WIND[0]*.5-p.vx)*dt*.6;p.vz+=(WIND[1]*.5-p.vz)*dt*.6;p.s.position.set(p.x,p.y,p.z);p.s.scale.setScalar(p.s0+(p.s1-p.s0)*u);const m=p.s.material;m.color.copy(p.c0).lerp(p.c1,u);m.opacity=p.op*Math.min(1,u*8)*(1-u)})}
const rr=()=>Math.random()-.5;
function smokeBurst(x,z,n){const y=H(x,z);for(let i=0;i<n;i++){const dark=i%3==0;sp(SMK,x+rr()*.8,y+.3,z+rr()*.8,rr()*2.4,.5+Math.random()*1.8,rr()*2.4,2.2+Math.random()*2.4,.5,1.8+Math.random()*1.2,dark?.6:.55,dark?cS:cD,dark?cE:cD2)}}
const DB=[];for(let i=0;i<120;i++){const m=new THREE.Mesh(gB,M(0xc9a46c));m.visible=false;m.castShadow=true;SC.add(m);DB.push({m,l:0})}let dbi=0;
const WG=new THREE.Group();SC.add(WG);const WRK=[],DYING=[];let WSIM=null;
function debrisAt(wx,wz,ht,big,n){const h=H(wx,wz),cs=[0x6a4628,0x3a2a1c,0x8a6a40,0x4a3220,0xa4502f];
 for(let i=0;i<n;i++){const d=DB[dbi=(dbi+1)%DB.length],a=Math.random()*PI*2,v=1.2+Math.random()*(big?3:2),k=.05+Math.random()*.12;d.m.material=M(cs[i%5]);d.m.scale.set(k*1.6,k*.8,k*1.2);Object.assign(d,{x:wx,y:h+.2+Math.random()*ht,z:wz,vx:Math.cos(a)*v,vy:2+Math.random()*3,vz:Math.sin(a)*v,rx:rr()*10,ry:rr()*10,l:4,g:h});d.m.visible=true}}
function wreckBlocks(t,r){const bl=[],bk=(x,y,z,sx,sy,sz,rx,ry,rz,c)=>bl.push({x,y:y+sy/2,z,sx,sy,sz,rx,ry,rz,c}),ch=[0x241a12,0x2f2218,0x3a2a1c,0x4a3220],hide=[0x6a2f22,0x4a2a20,0x8a5a2f],pk=a=>a[Math.floor(r()*a.length)];
 if(t=="siege"){bk(0,0,0,1,.1,1.25,0,.1,0,ch[0]);
  for(const sx of[-1,1])for(const sz of[-1,1])bk(sx*.44,.08,sz*.5,.07,.35+r()*.9,.07,(r()-.5)*.5,r()*3,(r()-.5)*.5,pk(ch));
  for(let i=0;i<5;i++)bk((r()-.5)*1.2,.05,(r()-.5)*1.4,.6,.04+r()*.04,.5+r()*.4,(r()-.5)*.6,r()*3,(r()-.5)*.6,pk(hide));
  for(const sx of[-1,1])for(const sz of[-1,1])bk(sx*.7+(r()-.5)*.3,0,sz*.45+(r()-.5)*.3,.3,.07,.3,(r()-.5)*.8,r()*3,(r()-.5),0x241a12);
  bk(.2,.08,.6,.66,.05,1.3,.1,.4,.25,0x5a3a20);
  for(let i=0;i<9;i++)bk((r()-.5)*1.6,.03,(r()-.5)*1.8,.06,.06,.4+r()*.5,0,r()*3,0,pk(ch));
  for(let i=0;i<8;i++){const q=.05+r()*.1;bk((r()-.5)*1.4,0,(r()-.5)*1.6,q*1.3,q,q,r()*.5,r()*3,r()*.5,0x5a4326)}}
 else{bk(0,.05,0,.15,.15,1.2,0,.2,0,0x3a2a1c);bk(0,.05,.5,.22,.22,.14,0,.1,0,0x4a4a52);
  for(let i=0;i<4;i++)bk((r()-.5)*.8,.05,(r()-.5)*1.1,.04,.4+r()*.3,.04,(r()-.5)*.7,r()*3,(r()-.5)*.7,pk(ch));
  for(let i=0;i<3;i++)bk((r()-.5)*.8,.04,(r()-.5)*1.1,.6,.04,.5,(r()-.5)*.5,r()*3,(r()-.5)*.5,pk(hide));
  for(const sx of[-1,1])bk(sx*.4,0,r()-.5,.2,.05,.2,0,r()*3,r()-.5,0x241a12)}
 return bl}
function makeWreck(d){const q=d.q,wx=Wc(q.x),wz=Wc(q.y),g=new THREE.Group();g.position.set(wx,H(wx,wz),wz);g.rotation.y=d.fa;
 const m=new THREE.Mesh(mergeBlocks(wreckBlocks(q.t,rng(Math.floor(q.x*97+q.y*31)+q.t.length))),ruinMat);m.castShadow=m.receiveShadow=true;g.add(m);scorch(g,{t:"tent",lv:q.t=="siege"?3:2,x:Math.floor(q.x),y:Math.floor(q.y)});WG.add(g);WRK.push({wk:d.wk,g})}
function debris(b,n){const wx=W(b.x),wz=W(b.y),h=H(wx,wz),big=b.t=="tower"||b.t=="palace",ht=b.t=="tower"?b.lv*TL:b.t=="palace"?.9:.5,cs=[0xc9a46c,0x9d8c75,0x8a7a65,0xb8996a,0x6a4628];
 for(let i=0;i<n;i++){const d=DB[dbi=(dbi+1)%DB.length],a=Math.random()*PI*2,v=1.2+Math.random()*(big?3.2:2.2),k=.05+Math.random()*.12;d.m.material=M(cs[i%5]);d.m.scale.set(k*1.4,k,k*1.1);Object.assign(d,{x:wx,y:h+.1+Math.random()*ht,z:wz,vx:Math.cos(a)*v,vy:2+Math.random()*3.2,vz:Math.sin(a)*v,rx:rr()*10,ry:rr()*10,l:4,g:h});d.m.visible=true}}
function animFx(dt,now){for(let i=DYING.length-1;i>=0;i--){const d=DYING[i],u=(now-d.t0)/d.dur;if(u>=1){gm.remove(d.g);DYING.splice(i,1);makeWreck(d);continue}d.g.scale.y=Math.max(.08,1-.92*u*u);d.g.rotation.z=d.tilt*.45*u*u}
 ents.forEach((e,b)=>{if(!e.col)return;const c=e.col,u=(now-c.t0)/c.dur;
  if(u>=1){c.blk.forEach(k=>{k.m.visible=false;k.m.userData.u=0});TG.remove(e.g);const g=mdl(b,KK,G.mode=="attack"?"E":"D");TG.add(g);ents.set(b,{g,k:e.k,dead:1});addEm(b,now,g);smokeBurst(g.position.x,g.position.z,c.big?14:7);return}
  const sm=u<.1?0:u>.85?1:(u-.1)/.75,v=sm*sm*(3-2*sm),gg=e.g;gg.scale.y=Math.max(.05,1-.95*v);if(c.big)gg.rotation.set(c.az*.5*v,0,c.ax*.5*v);gg.position.x=c.x+Math.sin(now*70)*.012*(1-u);
  c.blk.forEach(k=>{const tt=now-c.t0-k.dl;if(tt<0){k.m.visible=false;return}const p=Math.min(1,tt/k.ft),q=1-p*p,b0=k.b;k.m.visible=true;
   k.m.position.set(c.px+b0.x+k.lx*q,c.py+b0.y+(k.y0-b0.y)*q,c.pz+b0.z+k.lz*q);k.m.rotation.set(b0.rx+k.r0*q,b0.ry+k.r1*q,b0.rz+k.r2*q);
   if(p>=1&&!k.ld){k.ld=1;if(Math.random()<.3)sp(SMK,c.px+b0.x,c.py+.15,c.pz+b0.z,rr()*.5,.3+Math.random()*.4,rr()*.5,1.4,.25,.9,.4,cD,cD2);if(Math.random()<.2)snd("rubble")}})});
 EM.forEach(e=>{const age=now-e.born,fr=age<30,y=H(e.x,e.z);e.a1+=(fr?24*Math.max(.25,1-age/40):3.2)*dt;
  while(e.a1>=1){e.a1--;sp(SMK,e.x+rr()*.4,y+.25,e.z+rr()*.4,rr()*.2+WIND[0]*.3,.8+Math.random()*.6,rr()*.2+WIND[1]*.3,3.6+Math.random()*2,.22,fr?1.7:1.1,fr?.6:.3,fr?cS:cOld,cE)}
  if(fr){e.a2+=9*dt;e.a3+=11*dt;while(e.a2>=1){e.a2--;sp(EMB,e.x+rr()*.6,y+.2,e.z+rr()*.6,rr()*.8,.8+Math.random()*1.4,rr()*.8,.5+Math.random()*.9,.12,.03,1,cF2,cF)}
   while(e.a3>=1){e.a3--;sp(EMB,e.x+rr()*.5,y+.15,e.z+rr()*.5,rr()*.2,.5+Math.random()*.4,rr()*.2,.45,.5,.12,.75,cF,cF2)}}});
 const sm0=G.sim;if(sm0&&sm0.mode=="defend"&&sm0.warn!=null)sm0.bl.forEach(b=>{if(b.t!="tower"||b.hp<=0)return;b.bf=(b.bf||0)+12*dt;const x=W(b.x),z=W(b.y),y=H(x,z)+b.lv*TL+.95;while(b.bf>=1){b.bf--;sp(EMB,x+rr()*.1,y,z+rr()*.1,rr()*.2,.5+Math.random()*.5,rr()*.2,.4,.32,.06,.85,cF,cF2);if(Math.random()<.4)sp(SMK,x,y+.2,z,WIND[0]*.4,.9,WIND[1]*.4,2.4,.15,.9,.35,cOld,cE)}});
 if(sm0)sm0.bl.forEach(b=>{if(b.fire>0&&b.hp>0){b.ff=(b.ff||0)+(b.t=="tent"?26:16)*dt;const x=W(b.x),z=W(b.y),y=H(x,z)+.25;while(b.ff>=1){b.ff--;sp(EMB,x+rr()*.5,y+Math.random()*.4,z+rr()*.5,rr()*.2,.6+Math.random()*.6,rr()*.2,.5,.4,.1,.8,cF,cF2);if(Math.random()<.4)sp(SMK,x,y+.4,z,WIND[0]*.4,.9,WIND[1]*.4,2.2,.2,.9,.4,cS,cE)}}});
 ents.forEach(e=>{const u=e.g.userData;if(u.fl)u.fl.rotation.y=Math.atan2(-WINDV[1],WINDV[0])+Math.sin(now*3+(u.fp||0))*.3*WS;if(u.lans)u.lans.forEach(l=>l.scale.setScalar(.32+.06*Math.sin(now*9+l.userData.p)+.03*Math.sin(now*23+l.userData.p)))});
 if(sm0)sm0.sq.forEach(q=>{if((q.role=="arson"||q.burn>0)&&q.hp>0&&Math.random()<.6){const x=Wc(q.x),z=Wc(q.y);sp(EMB,x+rr()*.5,H(x,z)+.55,z+rr()*.5,rr()*.3,.5+Math.random()*.5,rr()*.3,.5,.18,.04,.9,cF,cF2)}});
 if(sm0)sm0.sq.forEach(q=>{if(q.wat&&q.hp>0){const x=Wc(q.x),z=Wc(q.y),tx=Wc(q.wtx),tz=Wc(q.wty),y=H(x,z)+.4;for(let i=0;i<2;i++)sp(SMK,x,y,z,(tx-x)*1.8+rr()*.3,1.4+Math.random()*.6,(tz-z)*1.8+rr()*.3,.6,.1,.2,.75,cW,cW2);if(Math.random()<.5)sp(SMK,tx,H(tx,tz)+.3,tz,rr()*.2,.7,rr()*.2,1.3,.2,.9,.5,cSt,cD)}});
 if(sm0)sm0.bl.forEach(b=>{if(b.oil&&b.hp>0&&b.pour>0){const x=W(b.x),z=W(b.y),fx=b.fo[0],fz=b.fo[1];b.of2=(b.of2||0)+34*dt;while(b.of2>=1){b.of2--;const out=Math.random()*2.8,lat=rr()*2.2,px=x+fx*out+fz*lat,pz=z+fz*out-fx*lat;
   sp(SMK,x+fx*.25+fz*rr()*.4,H(x,z)+1.3,z+fz*.25-fx*rr()*.4,(px-x)*.5,-1.2,(pz-z)*.5,.7,.07,.11,.9,cS,cS);if(Math.random()<.35)sp(EMB,px,H(px,pz)+.12,pz,rr()*.2,.6,rr()*.2,.6,.4,.1,.85,cF,cF2)}}});
 const stm=sm0&&sm0.storm&&!sm0.over&&!G.noHaze;SC.fog=stm?fogS:null;sun.intensity+=((stm?.8:.95)-sun.intensity)*.05;if(stm){stA+=32*dt;while(stA>=1){stA--;sp(SMK,tgt.x+rr()*44-10,.6+Math.random()*5,tgt.z+rr()*34,10+Math.random()*4,0,3+Math.random()*2,2.2,.5,1.1,.16,cD,cD2)}}
 if(sm0)sm0.sq.forEach(q=>{if(q.hp>0&&q.mvg&&(q.t=="siege"||q.t=="ram")){const sg=q.t=="siege";q.tr=(q.tr||0)+(sg?30:18)*dt;const x=Wc(q.x),z=Wc(q.y),fx=Math.sin(q.fa),fz=Math.cos(q.fa),y=H(x,z),hz=sm0.storm&&!sm0.over&&!G.noHaze;
  while(q.tr>=1){q.tr--;const b=.7+Math.random()*.9;sp(TRL,x-fx*b+rr()*.6,y+.12,z-fz*b+rr()*.6,rr()*.3+WIND[0]*.3,.3+Math.random()*.3,rr()*.3+WIND[1]*.3,2.8,.3,sg?1.5:1.1,hz?.75:.5,cD,cD2);
   if(sg&&Math.random()<.5)sp(TRL,x-fx*.2+rr()*.5,y+1.4+Math.random()*1.4,z-fz*.2+rr()*.5,WIND[0]*.5,.5,WIND[1]*.5,2.2,.4,1.6,hz?.6:.35,cD,cE)}}});
 updP(SMK,dt);updP(EMB,dt);updP(TRL,dt);DB.forEach(d=>{if(d.l<=0)return;d.l-=dt;if(d.l<=0){d.m.visible=false;return}if(d.y>d.g+.03){d.vy-=9*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.m.rotation.x+=d.rx*dt;d.m.rotation.y+=d.ry*dt}else d.y=d.g+.03;d.m.position.set(d.x,d.y,d.z);if(d.l<1)d.m.scale.multiplyScalar(.96)})}
/* audio (synthesised) */
let AC=null,mute=false,NB=null;const lastS={};
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}return AC}
snd=(k,v=1)=>{if(mute||!AC)return;const c=AC,now=c.currentTime;if(now-(lastS[k]||0)<({arrow:.12,clash:.16,crumble:.25,horn:1,rubble:.06}[k]||.1))return;lastS[k]=now;
 const g=c.createGain();g.connect(c.destination);
 if(k=="horn"){[0,.5].forEach((o,i)=>{const os=c.createOscillator(),f=c.createBiquadFilter();os.type="sawtooth";os.frequency.value=i?233:175;f.type="lowpass";f.frequency.value=700;os.connect(f);f.connect(g);g.gain.setValueAtTime(0,now+o);g.gain.linearRampToValueAtTime(.16,now+o+.08);g.gain.exponentialRampToValueAtTime(.001,now+o+.8);os.start(now+o);os.stop(now+o+.85)});return}
 if(!NB){NB=c.createBuffer(1,c.sampleRate*1.5,c.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const o={arrow:["highpass",3500,.09,.05],clash:["bandpass",1400,.14,.08],crumble:["lowpass",420,1.2,.4],rubble:["lowpass",900,.12,.1]}[k];if(!o)return;
 const s=c.createBufferSource(),f=c.createBiquadFilter();s.buffer=NB;f.type=o[0];f.frequency.value=o[1];s.connect(f);f.connect(g);g.gain.setValueAtTime(o[3]*v,now);g.gain.exponentialRampToValueAtTime(.001,now+o[2]);s.start(now);s.stop(now+o[2])};
ev=(k,o)=>{if(k=="warn"){snd("horn");focusOn(Wc(o.x),Wc(o.y),2.8)}};
const arrM=[];for(let i=0;i<90;i++){const m=new THREE.Mesh(gB,M(0xf5e6b8));m.scale.set(.02,.02,.24);m.visible=false;SC.add(m);arrM.push(m)}
const dsp=[];for(let i=0;i<220;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,transparent:true,depthWrite:false}));s.visible=false;SC.add(s);dsp.push(s)}
/* ---------- UI ---------- */
function ui(){};function uiOff(){const p=$("pn"),s=G.sim,tb=(k,l)=>`<button data-t="${k}" class="${G.tool==k?"on":""}">${l}</button>`,cmp=s&&s.go&&!s.over?`<button data-a="pause">${s.paused?"▶ Resume":"⏸ Pause"}</button>`:"";
 let h=`<div class="tabs"><button data-m="defend" class="${G.mode=="defend"?"on":""}">🛡 Defend</button><button data-m="attack" class="${G.mode=="attack"?"on":""}">⚔ Attack</button></div>`;
 const stb=G.sim&&G.sel&&G.sel.hp>0?`<div class="row"><button data-s2="hold">✋ Hold</button><button data-s2="charge">⚔ Charge</button>${G.sel.side=="D"?`<button data-s2="back">↩ Fall back</button>`:(G.sel.t=="archer"?`<button data-s2="fire">🔥 Fire arrows: ${G.sel.fire?"on":"off"}</button>`:"")}</div>`:"";const rps="<small><b>Counters:</b> Swords ▸ Archers ▸ Spears ▸ Swords. Click a squad to select it, then click ground to order it. Terrain: cliffs and water block squads, dunes and uphill slopes slow them, and towers on high ground see further.</small>";
 if(G.mode=="defend"&&!s){const sp=spent();h+=`<h3>Day ${G.day} — build your camp</h3><div>Budget $${sp} / $${G.BUD}</div><div class="bar"><i style="width:${Math.min(100,100*sp/G.BUD)}%"></i></div><div class="row">`+["wall","tower","granary","pen","tent","firebreak"].map(k=>tb(k,DN[k]+(k=="tower"||k=="tent"?"":" $"+S[k].cost))).join("")+tb("erase","Erase")+`</div>`+
  (G.tool=="tower"?`<div class="row">${[1,2,3,4].map(l=>`<button data-l="${l}" class="${G.tl==l?"on":""}">Height ${l} · $${TCOST[l]} · warns ${WR(l)} tiles</button>`).join("")}</div>`:"")+(G.tool=="tent"?`<div class="row">${[1,2,3].map(l=>`<button data-ts="${l}" class="${G.ts==l?"on":""}">${TENTN[l]} $${TENTC[l]} · +${TENTR[l]}/s</button>`).join("")}</div>`:"")+`<small>${S[G.tool]?S[G.tool].i:"Click a building or ruin to clear it."}</small>
  <div class="row"><select id="lv">${["Scouts","Warband","Horde"].map((n,i)=>`<option value="${i}" ${G.lv==i?"selected":""}>Raid: ${n}</option>`).join("")}</select><button class="go" data-a="raid">⚔ Begin raid</button></div><div class="row"><button data-a="starter">Reset layout</button><button data-a="clear">Clear all</button><button data-a="newc">New campaign</button>${G.mine.some(b=>b.dead)?`<button data-a="rebuild">Rebuild ruins</button><button data-a="ruins">Clear ruins</button>`:""}</div>
  <small><b>Goal:</b> your camp is just tents, sentry posts, watch towers, grain stores and flock pens. Stop raiders stealing flocks and grain. The wind arrow (top right) shows today’s wind: fire spreads downwind, so leave a gap between tents and fill it with a firebreak, and bring water carriers. tents come in three sizes and house your troops (bigger tents = faster muster and a bigger reserve). With the tower tool: gold ring = early-warning radius, red ring = arrow range. Troops only muster once a tower spots raiders, so earlier warning means more troops at contact, and more keep arriving the longer the fight lasts.</small>`}
 else if(G.mode=="defend"){h+=`<h3>Protect the flocks &amp; grain</h3><div id="rv"></div><div class="bar"><i id="rvb"></i></div><div class="row">`+Object.keys(T).filter(k=>k!="ram"&&k!="ladder"&&k!="siege").map(k=>tb(k,T[k].n+" $"+T[k].c)).join("")+`</div><small>${T[G.tool]?T[G.tool].i:"Squad selected: click ground to move it."}</small>${stb}
  <div class="row">${cmp}<button data-a="speed">Speed ${G.spd}x</button><button data-a="auto">Pause at contact: ${G.pause?"on":"off"}</button><button data-a="edit">${s.over?"Rebuild from ruins":"Back to build"}</button></div><small>Raiders grab loot and run for the map edge. Kill a carrier to recover it. Water carriers douse fires. Arsonists (flaming torches) go for tents and grain stores, and fire jumps between neighbours, so keep tents spaced apart. Click open ground near the palace to deploy a squad of 40.</small><br>${rps}`}
 else{h+=`<h3>Assault — ${NAMES[G.city]}</h3><div class="row"><select id="city">${NAMES.map((n,i)=>`<option value="${i}" ${G.city==i?"selected":""}>${n}</option>`).join("")}</select></div><div>Army $${s.res} / ${G.ABUD}</div><div class="bar"><i style="width:${100*s.res/G.ABUD}%"></i></div><div class="row">`+Object.keys(T).filter(k=>k!="water").map(k=>tb(k,T[k].n+" $"+T[k].c)).join("")+`</div><small>${T[G.tool]?T[G.tool].i:"Squad selected: click ground to move it."}</small>${stb}
  <div class="row">${s.go?"":`<button class="go" data-a="launch">▶ Launch</button>`}<button data-a="adv">Advance all</button><button data-a="fireall">🔥 Fire arrows: ${s.fireAll?"on":"off"}</button>${cmp}<button data-a="speed">Speed ${G.spd}x</button><button data-a="showw">Enemy warning ranges: ${G.showW?"on":"off"}</button><button data-a="reset">Reset</button></div><small>Deploy on the yellow border. Squads hold until ordered or until you press Advance. Goal: destroy the palace (the keep, in a walled city). Rams smash gates, walls and towers and shrug off arrows; ladder teams plant ladders so every squad can climb a wall for a few seconds; siege towers dock to a wall and pour troops over it. Beware the boiling oil over the main gate, and the inner wall round the keep. Switch on fire arrows and archers will torch enemy tents (the wind carries the flames between them, so check the wind arrow). Enemy towers sound the alarm when they spot you, and each alarm starts enemy reinforcements, so strike fast or take towers out first.</small><br>${rps}`}
 const keep=$("stat")?[$("stat").textContent,$("log").textContent]:["",""];p.innerHTML=h+`<div id="stat">${keep[0]}</div><div id="log">${keep[1]}</div>`}
let toastT=0;function toast(m){const t=$("toast");t.textContent=m;t.style.display="block";toastT=2.8}
function whyBuild(x,y){if(!CUR)return"";if(CUR.gtype[x][y]==2)return"You can’t build on water.";if(CUR.occ[x][y])return"A tree or rock is in the way.";if(CUR.FD[x][y]>=.55)return"The ground is too steep here.";return"Can’t build there."}
const okTile=(x,y)=>{const s=G.sim;if(!s||s.over||s.g[x+y*N]||!cellOK(x,y))return false;return G.mode=="attack"?(x==0||y==0||x==N-1||y==N-1)&&reachOK(x,y):Math.hypot(x-C,y-C)<=13};
/* ---------- loop ---------- */
const clk=new THREE.Clock();let acc=0,last="";
function loop(){WIND[0]=WINDV[0]*.76*WS;WIND[1]=WINDV[1]*.76*WS;{const wx=WINDV[0],wz=WINDV[1],rx=Math.sin(yaw),rz=-Math.cos(yaw),fx=-Math.cos(yaw),fz=-Math.sin(yaw);$("wda").style.transform="rotate("+(Math.atan2(wx*rx+wz*rz,wx*fx+wz*fz)*180/PI).toFixed(0)+"deg)";const tx="Wind: "+(WS<.8?"light":WS<1.3?"moderate":"strong")+(G.sim&&G.sim.storm&&!G.sim.over?" · 🌪 sandstorm (tower warning −40%)":"");if($("wdt").textContent!=tx)$("wdt").textContent=tx}
const rdt=Math.min(clk.getDelta(),.05),t=clk.elapsedTime,s=G.sim;if(slowT>0){slowT-=rdt;slow+=(.3-slow)*.2}else slow+=(1-slow)*.15;const dt=rdt*slow;gt+=dt;userMoved=Math.max(0,userMoved-rdt);toastT-=rdt;if(toastT<=0&&$("toast").style.display!="none")$("toast").style.display="none";acc+=dt*G.spd;while(acc>=.025){step(.025);acc-=.025}
 cam();syncB(gt);syncQ(t);animFx(dt,gt);
 // range preview: only while placing towers
 rngF.concat(rngL).forEach(m=>m.visible=false);const h=G.hov;hovM.visible=false;
 if(h&&!(s&&s.over)){const x=Math.floor(h[0]),y=Math.floor(h[1]);if(x>=0&&y>=0&&x<N&&y<N){hovM.visible=true;hovM.position.set(W(x),THc(x,y)+.06,W(y));const good=s?(T[G.tool]&&okTile(x,y)):(!S[G.tool]||okBuild(x,y));hovM.material.color.setHex(good?0xffffff:0xdc2626);
  if(!s&&G.tool=="tower")[[0,WRat(G.tl,x,y),0xffc23a],[1,FR(G.tl),0xe0583a]].forEach(([i,r,c])=>{rngF[i].visible=rngL[i].visible=true;rngF[i].position.set(W(x),THc(x,y)+.08,W(y));rngL[i].position.set(W(x),THc(x,y)+.08,W(y));rngF[i].scale.set(r,1,r);rngL[i].scale.set(r,1,r);rngF[i].material.color.setHex(c);rngL[i].material.color.setHex(c)});}}
 {const tl=(!s&&G.tool=="tower")?G.mine:(s&&G.mode=="attack"&&G.showW?s.bl:[]);tl.filter(b=>b.t=="tower"&&!b.dead&&b.hp>0).slice(0,16).forEach((b,i)=>{const r=WRat(b.lv,b.x,b.y),f=rngF[i+2],l=rngL[i+2];f.visible=l.visible=true;f.position.set(W(b.x),THc(b.x,b.y)+.08,W(b.y));l.position.set(W(b.x),THc(b.x,b.y)+.08,W(b.y));f.scale.set(r,1,r);l.scale.set(r,1,r);f.material.opacity=.07;l.material.opacity=.35;f.material.color.setHex(0xffc23a);l.material.color.setHex(0xffc23a)})}

 zone.visible=false;zm.opacity=.35+.25*Math.sin(t*4);
 selM.visible=!!(G.sel&&G.sel.hp>0&&qents.has(G.sel));if(selM.visible)selM.position.set(Wc(G.sel.x),H(Wc(G.sel.x),Wc(G.sel.y))+.07,Wc(G.sel.y));
 arrM.forEach((m,i)=>{const a=s&&s.arr[i];if(!a){m.visible=false;return}m.material=M(a.f?0xff8a2a:0xf5e6b8);const f=k=>{const u=Math.min(1,Math.max(0,k));return[Wc(a.a[0]+(a.b[0]-a.a[0])*u),a.a[2]+(a.b[2]-a.a[2])*u+Math.sin(PI*u)*1.1,Wc(a.a[1]+(a.b[1]-a.a[1])*u)]},k=1-a.l/a.m,p=f(k),q=f(k+.06);m.visible=true;m.position.set(p[0],p[1],p[2]);m.lookAt(q[0],q[1],q[2]);if(a.f&&Math.random()<.5)sp(EMB,p[0],p[1],p[2],0,.1,0,.3,.12,.03,.9,cF,cF2)});
 dsp.forEach((sp,i)=>{const d=s&&s.dust[i];if(!d){sp.visible=false;return}const u=1-d.l/d.m;sp.visible=true;sp.position.set(Wc(d.x),H(Wc(d.x),Wc(d.y))+d.z,Wc(d.y));sp.scale.setScalar(.35+u*.7);sp.material.color.setHex(d.c);sp.material.opacity=.6*(1-u)});
 const rv=$("rv");if(rv&&s){rv.textContent=s.warn==null?"Troop points $"+Math.floor(s.res)+" (one squad on watch). More muster once a tower spots raiders":"Troop points $"+Math.floor(s.res)+" / "+(s.cap||CAP)+" (+"+(s.rate||RATE)+"/s)";$("rvb").style.width=(100*s.res/(s.cap||CAP))+"%"}
 const bn=$("bn");if(s&&s.paused){bn.style.display="block";bn.textContent="⏸ Paused — deploy or order troops, then Resume";bn.style.background="#3a2a1c"}else if(s&&s.alert>0){bn.style.display="block";bn.textContent="⚠ WARNING — RAIDERS SPOTTED! Troops are mustering";bn.style.background="#b8472f"}else bn.style.display="none";
 const st=s?(s.over?s.txt:(s.paused?"Paused":s.go?"Battle "+s.t.toFixed(0)+"s · raiders "+s.sq.filter(q=>q.side=="A").length+" · defenders "+s.sq.filter(q=>q.side=="D").length+(s.mode=="defend"?" · wave "+(s.wt-s.waves.length)+"/"+s.wt+(s.storm?" · 🌪 storm":"")+" · flocks & grain "+Math.round(100*s.bl.reduce((a,b)=>a+(b.loot||0),0)/Math.max(1,s.total))+"%":""):"Deploy your army, then Launch")):"Build towers for early warning, then protect your flocks and grain. Click ruins to clear them.";
 if($("stat")&&$("stat").textContent!=st)$("stat").textContent=st;const l=s?s.log.join("\n"):"";if(l!=last&&$("log")){$("log").textContent=l;last=l}
 R.render(SC,CAM);requestAnimationFrame(loop)}
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---------- tilemap terrain (ported from the Desert Outpost v8 tile system): tile levels, smoothed hills, mesas with rounded cliffs, dunes, oasis, fine heightfield ---------- */
const LVH=.8,S6=6,NS6=N*6,NV=N*6+1,TERRS={},ROCKC=new THREE.Color(0xc4a470),ci=a=>Math.max(0,Math.min(N-1,a)),cosi=u=>u*u*(3-2*u),Phi=t=>1/(1+Math.exp(-1.702*t));
let HG=null;
const DSTAMPS=[["@"],["@@"],["@@@"],["@@","@@"],["@@@","@@@"],["@@@","@@@","@@@"],["@@@","-@@","--@"],["@@-","-@@","--@"],["@--","@@@"],["-@-","@@@","-@-"],["@@-","-@@"],["@-@","@@@"],["@@@","@--","@--"],["@@","@-","@@"],["@@@","@-@"]];
function stampCells(pat,rot,flip){let cs=[];pat.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='@')cs.push([c,r])});for(let i=0;i<rot;i++)cs=cs.map(([c,r])=>[-r,c]);if(flip)cs=cs.map(([c,r])=>[-c,r]);const mx=Math.min(...cs.map(a=>a[0])),mz=Math.min(...cs.map(a=>a[1]));return cs.map(([c,r])=>[c-mx,r-mz])}
function hgAt(x,z){const u=Math.max(0,Math.min(NS6,(x+N/2)*S6)),v=Math.max(0,Math.min(NS6,(z+N/2)*S6)),i=Math.min(NS6-1,Math.floor(u)),j=Math.min(NS6-1,Math.floor(v)),fu=u-i,fv=v-j;
 return(HG[j*NV+i]*(1-fu)+HG[j*NV+i+1]*fu)*(1-fv)+(HG[(j+1)*NV+i]*(1-fu)+HG[(j+1)*NV+i+1]*fu)*fv}
const outerCode=(x,z)=>LGRID(CURSITE.gx+Math.floor(x/4),CURSITE.gy+Math.floor(z/4));
function H(x,z){if(!HG)return 0;const shared=sharedSample(x,z);if(shared)return shared.wet?-.06:LVH*shared.relief;const e=Math.max(Math.abs(x),Math.abs(z))-N/2;if(e<=0)return hgAt(x,z);const k=sm(.3,9,e),o=1.5*(.5+.5*Math.sin(x*.27+1)*Math.cos(z*.31))+.35*Math.sin(x*.6+z*.55);if(CURSITE.wfc){const b=outerCode(x,z),amp=AMPEX[b]||.3,water=WATEX[b]||0;
          const manual=manualWorldLevel(x,z);const relief=water?-.08:manual!==null?LVH*manual:(.25+amp*1.85*(.5+.5*Math.sin(x*.16+1)*Math.cos(z*.17)))+(b==="M"?1.7:b==="H"?.6:0);
          return hgAt(x,z)*(1-k)+relief*k}
          return hgAt(x,z)*(1-k)+o*k}
function terrainHit(r){const p=window.MannaLocationWFC.pickWorld(r.origin,r.direction,H,(CURSITE.wfc?.size||40)*2);return p?new THREE.Vector3(p.x,p.y,p.z):null}
const THc=(x,y)=>CUR?CUR.TH[x][y]+CUR.FD[x][y]:0;
function treeBlocks(ty,v){const r=rng(ty*13+v*7+1),bl=[],bk=(x,y,z,sx,sy,sz,rx,ry,rz,c)=>bl.push({x,y,z,sx,sy,sz,rx,ry,rz,c}),gr=[0x4f7d3a,0x5c8a41,0x6a9a4a,0x7a9f4a],tr=[0x8a6a40,0x7a5a38,0x6a4a2c];
 if(ty<=1){const n=ty==0?6:3,lean=(r()-.5)*.3;let cx=0;for(let i=0;i<n;i++){cx+=lean*.3;bk(cx,.16+i*.3,0,.15-.012*i,.32,.15-.012*i,0,0,lean*.35,tr[i%3])}
  const top=.16+n*.3,fr=ty==0?9:7;for(let i=0;i<fr;i++){const a=i*PI*2/fr+r()*.3;bk(cx+Math.cos(a)*.3,top+.02,Math.sin(a)*.3,.75,.025,.13,0,-a,-.5-r()*.2,gr[i%4])}bk(cx,top-.05,0,.12,.12,.12,0,0,0,0x5a4326)}
 else if(ty==2){let cx=0;for(let i=0;i<3;i++){cx+=.05*(r()-.5);bk(cx,.2+i*.34,0,.16-.02*i,.36,.16-.02*i,0,0,.15,tr[i%3])}for(let i=0;i<3;i++)bk(cx+(r()-.5)*.3,1.05+i*.1,(r()-.5)*.3,1.15-.2*i,.12,.95-.15*i,0,r()*3,0,gr[(i+1)%4])}
 else if(ty==3){for(let i=0;i<4;i++)bk(0,.18+i*.3,0,.13,.32,.13,0,0,(r()-.5)*.08,0x6e5a44);for(let i=0;i<6;i++){const a=r()*PI*2,y=.5+r()*.8;bk(Math.cos(a)*.25,y,Math.sin(a)*.25,.5,.04,.05,0,-a,.5+r()*.5,0x6e5a44)}}
 else{for(let i=0;i<7;i++){bk((r()-.5)*.5,.3+r()*.5,(r()-.5)*.5,.35+r()*.2,.3+r()*.15,.35+r()*.2,r()*.5,r()*3,r()*.5,gr[Math.floor(r()*4)])}bk(0,.2,0,.08,.4,.08,0,0,0,0x6a4a2c)}
 return bl}
function rockBlocks(v){const r=rng(v*5+3),cs=[0xb5a58a,0x9d8c75,0x8a7a65],bl=[];for(let i=0;i<2+(v%2);i++){const s=.14+r()*.22;bl.push({x:(r()-.5)*.35,y:s*.4,z:(r()-.5)*.35,sx:s*1.4,sy:s*.9,sz:s*1.1,rx:r()*.5,ry:r()*3,rz:r()*.5,c:cs[Math.floor(r()*3)]})}return bl}
function bushBlocks(v){const r=rng(v*11+7),cs=[[0x7a8f4a,0x8f9a52],[0x9a8a58,0xa8955f],[0x6e8a44,0x5f7a3c]][v%3],bl=[];for(let i=0;i<5;i++)bl.push({x:(r()-.5)*.3,y:.07+r()*.08,z:(r()-.5)*.3,sx:.14+r()*.1,sy:.12+r()*.08,sz:.14+r()*.1,rx:r()*.4,ry:r()*3,rz:r()*.4,c:cs[i%2]});return bl}
function genTerrain(seed,key){
 const r=rng(seed*7+3),mid=N/2,hh=(x,z)=>(((x*73856093)^(z*19349663)^(seed*83492791))>>>0)%1000/1000,dc=(x,z)=>Math.hypot(x-mid,z-mid),tell=key=="city3",tc=(x,z)=>Math.max(Math.abs(x-mid),Math.abs(z-mid));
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
  const manual=manualTileLevel(x,z);if(manual!==null){L=manual;ms=false}
  if(flat(x,z)||gtype[x][z]===2){L=0;ms=false}
  hl[x][z]=L;mesa[x][z]=ms;ter[x][z]=ms?Math.min(3,L+2):L}
 // decor: trees (palms ring the oasis), rocks, bushes. Only outside the flat camp zone, so they never collide with a camp or city layout.
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){if(dc(x,z)<10.5||ter[x][z]>=2)continue;const g=gtype[x][z],h=hh(x,z);
  if(g!==2&&((h<.05&&g===0)||(ring.has(x+","+z)&&hh(x+71,z+13)<.4)))palm[x][z]=true;
  else if(g===0&&h>=.12&&h<.2)rock[x][z]=true;else if(g!==2&&h>=.3&&h<.4)bush[x][z]=true}
 // dune groups from stamps on free flat sand, then a second pass that piles sand against cliff bases
 const dunes=[];
 for(let n=0;n<260&&dunes.length<24;n++){const pat=DSTAMPS[Math.floor(Math.pow(r(),1.1)*DSTAMPS.length)],cs=stampCells(pat,Math.floor(r()*4),r()<.5),x0=1+Math.floor(r()*(N-5)),z0=1+Math.floor(r()*(N-5));
  if(cs.some(([c,rr])=>{const x=x0+c,z=z0+rr;return x>=N-1||z>=N-1||gtype[x][z]!==0||(bioAt(x,z)!=='K'&&r()>.3)||palm[x][z]||rock[x][z]||bush[x][z]||dune[x][z]>=0||dc(x,z)<10.5||flat(x,z)||ter[x][z]!==ter[x0+cs[0][0]][z0+cs[0][1]]}))continue;
  const id=dunes.length;cs.forEach(([c,rr])=>dune[x0+c][z0+rr]=id);dunes.push(cs.map(([c,rr])=>[x0+c,z0+rr]))}
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){if(gtype[x][z]!==0||palm[x][z]||rock[x][z]||bush[x][z]||dune[x][z]>=0||flat(x,z)||dc(x,z)<10.5||r()>.45)continue;
  if(![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>ter[x+a][z+b]-ter[x][z]>=2))continue;const id=dunes.length;dune[x][z]=id;dunes.push([[x,z]])}
 for(let x=0;x<N;x++)for(let z=0;z<N;z++)occ[x][z]=palm[x][z]||rock[x][z];
 const SOFTa=new Uint8Array(N*N);for(let x=0;x<N;x++)for(let z=0;z<N;z++)SOFTa[x+z*N]=dune[x][z]>=0?1:0;
 // smooth the hill field (no cliffs in it) so hills and valleys flow; flat zones stay flat
 for(let x=0;x<N;x++)for(let z=0;z<N;z++)tf[x][z]=hl[x][z];
 for(let it=0;it<4;it++){const nf=tf.map(a=>a.slice());for(let x=0;x<N;x++)for(let z=0;z<N;z++){if(flat(x,z))continue;let s=tf[x][z]*2,w=2;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){if(!i&&!j)continue;const a=x+i,b=z+j;if(a>=0&&b>=0&&a<N&&b<N){s+=tf[a][b];w++}}nf[x][z]=s/w}for(let x=0;x<N;x++)for(let z=0;z<N;z++)tf[x][z]=nf[x][z]}
 const tones=[0xe6c590,0xdfbb84,0xe9ca98],greens=[0x8fbf5f,0x84b455],blues=[0x4a9ab8,0x5aa6c2],PACKc=0xc9a572;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const g=gtype[x][z],h2=hh(x+3,z+9);TCo[x][z]=new THREE.Color(g===2?blues[h2<.5?0:1]:g===1?greens[h2<.5?0:1]:(tell?tc(x,z)<=7:dc(x,z)<3.8)?PACKc:tones[Math.floor(h2*3)]);
  let bump=0;if(dune[x][z]>=0){let n=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){if((i||j)&&x+i>=0&&z+j>=0&&x+i<N&&z+j<N&&dune[x+i][z+j]===dune[x][z])n++}bump=.14+.05*n;TCo[x][z].lerp(new THREE.Color(0xf0d9a8),.3)}
  TH0[x][z]=g===2?-.06:tf[x][z]*LVH+bump;if((tf[x][z]>.01||mesa[x][z])&&g!==2)TCo[x][z].lerp(ROCKC,.14*tf[x][z]+(mesa[x][z]?.2:0))}
 // heightfield, 6 samples a tile: hills interpolate smoothly between tile heights; mesas use a blurred mask passed through a steep smoothstep (rounded cliffs)
 const HGn=new Float32Array(NV*NV),SIG=.42,JUMP=2*LVH;
 const tileV=(arr,x,z)=>{const u=x+N/2-.5,v=z+N/2-.5,i=Math.floor(u),j=Math.floor(v),fu=cosi(u-i),fv=cosi(v-j);return(arr[ci(i)][ci(j)]*(1-fu)+arr[ci(i+1)][ci(j)]*fu)*(1-fv)+(arr[ci(i)][ci(j+1)]*(1-fu)+arr[ci(i+1)][ci(j+1)]*fu)*fv};
 const mesaMask=(x,z)=>{const a=Math.floor(x+N/2),b=Math.floor(z+N/2);let m=0;for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){if(!mesa[ci(i)][ci(j)])continue;const x0=i-N/2,z0=j-N/2;m+=(Phi((x0+1-x)/SIG)-Phi((x0-x)/SIG))*(Phi((z0+1-z)/SIG)-Phi((z0-z)/SIG))}return m};
 for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const x=ix/S6-N/2,z=iz/S6-N/2;HGn[iz*NV+ix]=tileV(TH0,x,z)+JUMP*sm(.36,.64,mesaMask(x,z))}
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){TH[x][z]=HGn[(z*S6+S6/2)*NV+x*S6+S6/2];let mn=1e9;for(const[a,b]of[[1,1],[5,1],[1,5],[5,5],[3,1],[1,3],[5,3],[3,5]])mn=Math.min(mn,HGn[(z*S6+b)*NV+x*S6+a]);FD[x][z]=Math.max(0,TH[x][z]-mn)}
 if(CURSITE.wfc)for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const q=sharedSample(ix/S6-N/2,iz/S6-N/2);if(q)HGn[iz*NV+ix]=q.wet?-.06:LVH*q.relief;}
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){TH[x][z]=HGn[(z*S6+S6/2)*NV+x*S6+S6/2];FD[x][z]=0;}
 HG=HGn;
 // ground mesh: fine 1/6 tile spacing over the playable grid, 1/2 tile spacing for the dunes beyond it, one seamless mesh
 const RKS=[0xd2b27a,0xc2975e,0xb88e58,0xa87a4c,0xc9a76e].map(hx),hS=1/S6,outC=hx(0xe2c48c),xs=[];
 for(let v=-80;v<-N/2-1e-6;v+=.5)xs.push(v);for(let i=0;i<=NS6;i++)xs.push(-N/2+i/S6);for(let v=N/2+.5;v<=80+1e-6;v+=.5)xs.push(v);
 const NX=xs.length,pos=new Float32Array(NX*NX*3),cols=new Float32Array(NX*NX*3);
 for(let iz=0;iz<NX;iz++)for(let ix=0;ix<NX;ix++){const k=iz*NX+ix,x=xs[ix],z=xs[iz],h=H(x,z);pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;let r2,g2,b2;
  if(Math.abs(x)<=N/2&&Math.abs(z)<=N/2){const u=x+N/2-.5,v=z+N/2-.5,i=Math.floor(u),j=Math.floor(v),fu=cosi(u-i),fv=cosi(v-j);r2=g2=b2=0;
   for(const[a,c,w]of[[i,j,(1-fu)*(1-fv)],[i+1,j,fu*(1-fv)],[i,j+1,(1-fu)*fv],[i+1,j+1,fu*fv]]){const q=TCo[ci(a)][ci(c)];r2+=q.r*w;g2+=q.g*w;b2+=q.b*w}}
  else{const f=.9+.14*Math.min(1,Math.max(0,h)/1.6);
          const b=outerCode(x,z),w=CURSITE.wfc?(WATEX[b]||0):0,green=CURSITE.wfc?(GRASEX[b]||0):0,rock=CURSITE.wfc?(ROCEX[b]||0):0;
          r2=(outC[0]*(1-green)+.56*green)*(1-rock)+.68*rock;g2=(outC[1]*(1-green)+.74*green)*(1-rock)+.58*rock;b2=(outC[2]*(1-green)+.37*green)*(1-rock)+.43*rock;
          if(w){r2=.18;g2=.47;b2=.60}r2*=f;g2*=f;b2*=f}
  const gx=(H(x+hS,z)-H(x-hS,z))/(2*hS),gz=(H(x,z+hS)-H(x,z-hS))/(2*hS),slope=1-1/Math.sqrt(1+gx*gx+gz*gz),rm=sm(.1,.4,slope),rc=RKS[Math.floor(hash(ix>>1,iz>>1)*4.99)],
   ao=(H(x+hS,z)+H(x-hS,z)+H(x,z+hS)+H(x,z-hS))/4-h,sh=1-Math.max(0,Math.min(.3,ao*16))+Math.max(0,Math.min(.07,-ao*10)),mr=Math.max(rm,.2*Math.max(0,Math.min(1,ao*12)));
  cols[k*3]=Math.min(1,(r2+(rc[0]-r2)*mr)*sh);cols[k*3+1]=Math.min(1,(g2+(rc[1]-g2)*mr)*sh);cols[k*3+2]=Math.min(1,(b2+(rc[2]-b2)*mr)*sh)}
 const idx=new Uint32Array((NX-1)*(NX-1)*6);let ii=0;for(let iz=0;iz<NX-1;iz++)for(let ix=0;ix<NX-1;ix++){const a=iz*NX+ix,b=a+1,c=a+NX,d=c+1;idx[ii++]=a;idx[ii++]=c;idx[ii++]=b;idx[ii++]=b;idx[ii++]=c;idx[ii++]=d}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));gg.setIndex(new THREE.Uint32BufferAttribute(idx,1));gg.computeVertexNormals();
 const gmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:false});
 gmat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}\nfloat cellD(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.0,d2=8.0;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(h21(i+g),h21(i+g+vec2(37.0,17.0)));vec2 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}}return sqrt(d2)-sqrt(d1);}')
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat slp=1.0-clamp(normalize(vWN).y,0.0,1.0);float flatW=1.0-smoothstep(0.10,0.38,slp);\nfloat rp=sin((vWP.x*0.85+vWP.z*0.53)*15.0+vn(vWP.xz*1.6)*5.5)*0.5+0.5;\nfloat rmask=1.0-smoothstep(0.58,0.70,vn(vWP.xz*0.13+vec2(7.3,2.1)));\nfloat gW=smoothstep(0.03,0.12,diffuseColor.g-diffuseColor.r);\nfloat rm2=max(rmask,gW);\nfloat rip=mix(1.0,mix(mix(0.925,0.80,gW),mix(1.035,1.10,gW),rp*rp),rm2)*mix(0.97,1.03,vn(vWP.xz*0.3));\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,1.06,0.82),rp*rp*gW*0.55*flatW);\nfloat grain=mix(0.985,0.955+0.09*h21(floor(vWP.xz*70.0)),0.35+0.65*rm2);\nfloat st=sin(vWP.y*30.0+vn(vec2((vWP.x+vWP.z)*2.5,vWP.y*5.0))*3.0)*0.5+0.5;\nfloat streak=vn(vec2((vWP.x+vWP.z)*6.0,vWP.y*1.5));\nfloat rock=mix(0.80,1.07,st)*mix(0.86,1.04,streak);\nfloat cm=smoothstep(0.60,0.70,vn(vWP.xz*0.07+vec2(31.0,17.0)))*(1.0-gW);\nfloat cr=smoothstep(0.0,0.07,cellD(vWP.xz*3.2));\nfloat crk=mix(1.0,mix(0.58,1.0,cr)*0.97,cm);\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,0.95,0.86),cm*flatW);\ndiffuseColor.rgb*=mix(rock,rip*grain*crk,flatW);')};
 const gm=new THREE.Mesh(gg,gmat);gm.receiveShadow=true;gm.castShadow=true;
 // faint tile grid that follows the ground
 const lp=[];for(let i=0;i<=N;i++){const a=i-N/2;for(let s=0;s<NS6;s++){const b0=-N/2+s/S6,b1=b0+hS;lp.push(a,H(a,b0)+.04,b0,a,H(a,b1)+.04,b1,b0,H(b0,a)+.04,a,b1,H(b1,a)+.04,a)}}
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));const grid=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x8a6a40,transparent:true,opacity:.14}));
 const grp=new THREE.Group();grp.add(gm,grid);
 if(CURSITE.wfc){
  const half=CURSITE.wfc.size*2,AP=[],edge=(x,z,u,v)=>{const a=[x,H(x,z),z],b=[u,H(u,v),v],c=[x,-.4,z],d=[u,-.4,v];AP.push(...a,...b,...c,...c,...b,...d)};
  for(let k=0;k<half*4;k++){const i=k/2-half,j=(k+1)/2-half;edge(-half,i,-half,j);edge(half,i,half,j);edge(i,-half,j,-half);edge(i,half,j,half);}
  const cut=new THREE.BufferGeometry();cut.setAttribute('position',new THREE.Float32BufferAttribute(AP,3));cut.computeVertexNormals();
  grp.add(new THREE.Mesh(cut,new THREE.MeshStandardMaterial({color:0x69513b,roughness:1,side:THREE.DoubleSide})));
 }
 if(PD){const pond=new THREE.Mesh(new THREE.CircleGeometry(pr*.98,36).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0x4aa0c0,roughness:.12,metalness:.05,transparent:true,opacity:.88,depthWrite:false}));pond.position.set(W(ox),-.03,W(oz));grp.add(pond);}
 // decor meshes (geometry shared per variant)
 const gc={},geo=(k,fn)=>gc[k]||(gc[k]=mergeBlocks(fn()));
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){let m=null;const h1=hh(x+1,z+2);
  if(palm[x][z]){const ty=Math.floor(hh(x+5,z+9)*5),v=Math.floor(h1*3);m=new THREE.Mesh(geo("t"+ty+"_"+v,()=>treeBlocks(ty,v)),ruinMat)}
  else if(rock[x][z]){const v=Math.floor(h1*4);m=new THREE.Mesh(geo("r"+v,()=>rockBlocks(v)),ruinMat)}
  else if(bush[x][z]){const v=Math.floor(h1*3);m=new THREE.Mesh(geo("b"+v,()=>bushBlocks(v)),ruinMat)}
  if(m){const px=W(x)+(hh(x,z+3)-.5)*.5,pz=W(z)+(hh(x+8,z)-.5)*.5;m.position.set(px,H(px,pz),pz);m.scale.setScalar(.8+.45*hh(x+4,z+4));m.rotation.y=hh(x,z+6)*6.28;m.castShadow=m.receiveShadow=true;grp.add(m)}}
 const reach=new Uint8Array(N*N),rq=[C+C*N];reach[C+C*N]=1;
 while(rq.length){const i=rq.pop(),x=i%N,y=i/N|0;for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){const a=x+dx,b=y+dy;if(a<0||b<0||a>=N||b>=N||reach[a+b*N]||gtype[a][b]===2||Math.abs(ter[x][y]-ter[a][b])>=2)continue;reach[a+b*N]=1;rq.push(a+b*N)}}
 return{key,seed,ter,gtype,dune,occ,TH,FD,HG:HGn,SOFT:SOFTa,reach,group:grp,grid,ox,oz,pr}}
function useTerrain(key){let t=TERRS[key];if(!t){const sd=CURSITE.wfc?CURSITE.wfc.seed:1+hashStr(CURSITE.id||"city")%99989;t=TERRS[key]=genTerrain(sd,key);SC.add(t.group)}
 Object.values(TERRS).forEach(o=>o.group.visible=o===t);CUR=t;HG=t.HG;SOFT=t.SOFT;
 zone.children.forEach(q=>{const x=Math.round(q.position.x+N/2-.5),z=Math.round(q.position.z+N/2-.5);q.position.y=THc(x,z)+.07;q.visible=reachOK(x,z)})}

// Terrain is allocated lazily when a location is opened.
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
  CURSITE={};const cl=site.wfcOrigin||locate(site);
  LASTHOST=host;LASTSITE=site;
  CURSITE={id:site.id||"site",name:site.name||"",
    gx:cl[0],gy:cl[1],wfc:site.wfcTerrain||null,tabernacle:site.tabernacle,
    capacity:site.capacity||60000,kind:site.kind===undefined?"camp":site.kind,foe:site.foe||"practice"};
  const half=(CURSITE.wfc?.size||40)*2;
  R.clippingPlanes=CURSITE.wfc?[new THREE.Plane(new THREE.Vector3(1,0,0),half),new THREE.Plane(new THREE.Vector3(-1,0,0),half),new THREE.Plane(new THREE.Vector3(0,0,1),half),new THREE.Plane(new THREE.Vector3(0,0,-1),half)]:[];
  SC.background.setHex(CURSITE.wfc?0x160f09:0xf0d7a4);
  seed=CURSITE.wfc?CURSITE.wfc.seed:(SEEDOV!=null?SEEDOV:(1+hashStr(CURSITE.id)%99989));
  if(!setHost(host))return false;
  const plan=PLANS[CURSITE.foe]||PLANS.practice;
  PD=false;ox=-99;oz=-99;pr=0;
  // rebuild terrain for this site (cached TERRS are site-specific now)
  for(const k in TERRS){SC.remove(TERRS[k].group);delete TERRS[k]}
  useTerrain(plan.key);
  G.mode="attack";G.city=0;G.tool=null;G.sel=null;G.hov=null;
  const bl=plan.bl();
  newSim(bl,GAR[plan.defs].map(([t,a,b])=>mkq("D",t,C+a+.5,C+b+.5)),"attack",600);
  G.sim.go=false;G.sim.paused=true;
  yaw=yawT=PI/4;zoom=CURSITE.wfc?.115:.8;tgt.x=0;tgt.z=0;userMoved=0;focus=null;shake=0;
  if(raf){cancelAnimationFrame(raf);raf=0}
  proj();
  loop();
  return true}
function closeScene(){if(raf){cancelAnimationFrame(raf);raf=0}
  if(R&&R.domElement&&R.domElement.parentNode)R.domElement.parentNode.removeChild(R.domElement)}
function zoomBy(f){zoom=Math.max(.10,Math.min(2.2,zoom*f));proj()}
function resetView(){yaw=yawT=PI/4;zoom=CURSITE.wfc?.115:.8;tgt.x=0;tgt.z=0;proj()}
function orbitBy(d){yawT+=d*PI/4}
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
const camGet=()=>({yaw:yawT,zoom,tgt:{x:tgt.x,z:tgt.z}});
const camSet=s=>{if(!s)return;yaw=yawT=s.yaw;zoom=s.zoom;tgt.x=s.tgt.x;tgt.z=s.tgt.z;proj()};
function pickAt(cx,cy){const r=R.domElement.getBoundingClientRect();if(!r.width||!r.height)return null;
 CAM.updateMatrixWorld(true);
 const o=new THREE.Vector3((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height*2-1),-1).unproject(CAM),d=new THREE.Vector3();CAM.getWorldDirection(d);
 const h=terrainHit({origin:o,direction:d});return h?{x:h.x,z:h.z}:null;}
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
function panBy(dx,dy){const scale=2*(9.5/zoom)/(HOST?.clientHeight||innerHeight),rx=Math.sin(yaw),rz=-Math.cos(yaw),fx=-Math.cos(yaw),fz=-Math.sin(yaw);panByWorld(-rx*dx*scale+fx*dy*scale/.577,-rz*dx*scale+fz*dy*scale/.577);}
function panByWorld(dx,dz){tgt.x+=dx;tgt.z+=dz;tgt.x=Math.max(-80,Math.min(80,tgt.x));tgt.z=Math.max(-80,Math.min(80,tgt.z))}
wirePointer();
function projectCell(x,z){const px=(x-(CURSITE.wfc?.size||40)/2+.5)*4,pz=(z-(CURSITE.wfc?.size||40)/2+.5)*4;cam();CAM.updateMatrixWorld(true);const q=new THREE.Vector3(px,H(px,pz),pz).project(CAM);const r=R.domElement.getBoundingClientRect();return {x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2};}
return{projectCell,open:openScene,close:closeScene,zoom:zoomBy,reset:resetView,orbit:orbitBy,resize:resize,pan:panByWorld,regen:regen,pick:pickAt,camState:camGet,setCam:camSet,setSculptMode:(on,cb)=>{SCULPT_MODE=!!on;if(CUR?.grid)CUR.grid.visible=!on;R.domElement.style.cursor=on?"crosshair":"grab";sculptCb=on?cb:null},setPanMode:value=>{PAN_MODE=!!value}};
})();