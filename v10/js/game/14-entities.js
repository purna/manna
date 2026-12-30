/* ---- 3D entities: everything alive is positioned from its data each frame.
   Groups are pooled per source object, so nothing is rebuilt per frame. ---- */
const ENT3 = new THREE.Group();
S3.add(ENT3);
function keyedPool(cat, key, make){
  const m = cat._pool || (cat._pool = new Map());
  let gp = m.get(key);
  if (!gp){ gp = trackTransientScene(make()); cat.add(gp); m.set(key, gp); }
  gp.userData._seen = true;
  return gp;
}
function sweepPool(cat){
  const m = cat._pool;
  if (!m) return;
  for (const [k, gp] of m){
    if (!gp.userData._seen){ cat.remove(gp); releaseTransientScene(gp); m.delete(k); }
    else gp.userData._seen = false;
  }
}
const PEOPLE3 = new THREE.Group(), RAID3 = new THREE.Group(), MANNA3 = new THREE.Group(),
  NODE3 = new THREE.Group(), FOE3 = new THREE.Group(), STN3 = new THREE.Group(), FIRE3 = new THREE.Group();
S3.add(PEOPLE3, RAID3, MANNA3, NODE3, FOE3, STN3, FIRE3);

/* Israelites: robe, head, trait ring, carrying marker. */
function personGroup(p){
  const gp = new THREE.Group();
  const col = new THREE.Color(p.sick ? '#9a8f7a' : p.col);
  const robe = new THREE.Mesh(gC, new THREE.MeshStandardMaterial({ color:col, roughness:.9, flatShading:true }));
  robe.scale.set(.055,.13,.045); robe.position.y = .12; robe.castShadow = true;
  const head = new THREE.Mesh(gS, M(0xd9b08a));
  head.scale.setScalar(.032); head.position.y = .21; head.castShadow = true;
  const wrap = new THREE.Mesh(gC, M(0x4b3520));
  wrap.scale.set(.034,.008,.034); wrap.position.y = .228;
  const trait = TRAITS[p.trait] || TRAITS.ordinary;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.085,.115,20), new THREE.MeshBasicMaterial({ color:trait.color, transparent:true, opacity:p.trait === 'ordinary' ? .22 : .5, side:THREE.DoubleSide }));
  ring.rotation.x = -PI/2; ring.position.y = .012;
  const carry = new THREE.Mesh(gS, MG(p.woodCarry > 0 ? 0xc99a5a : 0xffe27a));
  carry.scale.setScalar(.02); carry.position.set(.05,.2,0); carry.visible = false;
  gp.add(robe, head, wrap, ring, carry);
  gp.userData = { robe, head, ring, carry };
  return gp;
}
function updatePeopleVisuals(t){
  for (const p of people){
    const gp = keyedPool(PEOPLE3, p, () => personGroup(p));
    const u = gp.userData;
    const bob = p.sick ? Math.sin(p.phase*.4)*.004 : Math.sin(t*2.4 + p.phase)*.008;
    gp.position.set(WT(p.x), gyAt(p.x,p.y) + Math.abs(bob), WT(p.y));
    u.carry.visible = (p.carry > 0 || p.woodCarry > 0);
    u.ring.material.color.set(TRAITS[p.trait]?.color || '#d8c9a8');
    u.robe.material.color.set(p.sick ? '#9a8f7a' : p.col);
  }
  sweepPool(PEOPLE3);
}
/* Representative crew groups illustrate the day's real credited harvest.
   They are visual only: never add resources, compete with citizen tasks,
   occupy defender slots or create new interactable citizens. */
const GATHER3=new THREE.Group();S3.add(GATHER3);
const CREW_COLORS={manna:0xe8c76a,water:0x70b7df,wood:0xc99a5a,stone:0xb9b3a8};
let gatheringScene={key:'',harvest:null,groups:[]};
function crewRouteGrid(){
  // Flood reachable ground from the assembly's nearest clear pitch once.
  let start=null,dist=Infinity;
  const cx=Math.round(CAMP.x),cy=Math.round(CAMP.y);
  for(let x=cx-5;x<=cx+5;x++)for(let y=cy-5;y<=cy+5;y++){
    const d=Math.hypot(x-CAMP.x,y-CAMP.y);
    if(d<dist&&!blocked(x,y)){start={x,y};dist=d;}
  }
  const map=new Map();if(!start)return {map,start};
  const key=(x,y)=>x+','+y,queue=[start];
  map.set(key(start.x,start.y),{...start,prev:null});
  for(let i=0;i<queue.length;i++){
    const q=queue[i];
    for(const [dx,dy] of D4){
      const x=q.x+dx,y=q.y+dy,k=key(x,y);
      if(map.has(k)||Math.hypot(x-CAMP.x,y-CAMP.y)>20||!canStep(q,x,y))continue;
      map.set(k,{x,y,prev:key(q.x,q.y)});queue.push({x,y});
    }
  }
  return {map,start};
}
function crewPath(kind,grid){
  if(!grid.start)return [];
  const source=kind==='wood'?woodNodes.filter(n=>n.wood>0):kind==='stone'?rockNodes.filter(n=>n.stone>0):kind==='water'?shore.map(([x,y])=>({x,y})):manna;
  const near=source.filter(n=>Math.hypot(n.x-CAMP.x,n.y-CAMP.y)<=19);
  let best=null,score=Infinity;
  for(const cell of grid.map.values()){
    const d=Math.hypot(cell.x-CAMP.x,cell.y-CAMP.y);
    if(d<3)continue;
    // A water shore or a tile next to a stone/tree is enough. When the
    // site has abstract/prayed supply, show delivery from a reachable edge.
    const sourceDistance=near.length?Math.min(...near.map(n=>Math.hypot(n.x-cell.x,n.y-cell.y))):Math.abs(d-7);
    const rank=sourceDistance*8+d*.25;
    if(rank<score){score=rank;best=cell;}
  }
  if(!best)return [grid.start];
  const path=[];
  for(let c=best;c;c=c.prev?grid.map.get(c.prev):null)path.push({x:c.x,y:c.y});
  return path.reverse();
}
function rebuildGatheringScene(harvest,readings){
  while(GATHER3.children.length){const group=GATHER3.children[0];GATHER3.remove(group);releaseTransientScene(group);}
  gatheringScene.groups=[];
  if(!harvest)return;
  const grid=crewRouteGrid();
  for(const kind of GATHER_ROLES){
    const r=readings[kind];
    if(!(r.count>0&&r.gathered>0))continue;
    const path=crewPath(kind,grid);if(!path.length)continue;
    const group=new THREE.Group();GATHER3.add(group);
    const figures=[];
    for(let i=0;i<Math.min(4,Math.max(2,r.count));i++){
      const p={trait:'ordinary',sick:false,col:'#'+CREW_COLORS[kind].toString(16).padStart(6,'0')};
      const actor=personGroup(p);actor.scale.setScalar(1.6);
      actor.userData.carry.material=MG(CREW_COLORS[kind]);actor.userData.carry.scale.setScalar(.07);
      group.add(actor);figures.push(actor);
    }
    trackTransientScene(group);
    gatheringScene.groups.push({kind,count:r.count,group,figures,path,x:path[0].x,y:path[0].y,active:false});
  }
}
function updateGatheringVisuals(){
  const harvest=state.crewHarvest?.day===state.day&&!state.trial?state.crewHarvest:null;
  const key=harvest?state.day+':'+CAMP.x+','+CAMP.y+':'+N+':'+(harvest.startHour||0):'';
  if(key!==gatheringScene.key||harvest!==gatheringScene.harvest){
    gatheringScene.key=key;gatheringScene.harvest=harvest;rebuildGatheringScene(harvest,harvest?dailyCrewReadings():null);
  }
  if(!harvest)return;
  for(let i=0;i<gatheringScene.groups.length;i++){
    const r=gatheringScene.groups[i];
    const start=Math.max(5,Number(harvest.startHour)||6);
    const end=r.kind==='manna'?12:18;
    r.active=state.hour>=start&&state.hour<end;
    r.group.visible=r.active;
    if(!r.active)continue;
    // The day clock, not frame count, drives the trip, so pause and speed
    // controls behave exactly like other campaign animations.
    const elapsed=Math.max(0,state.hour-start);
    const phase=state.reducedMotion ? .65 :((elapsed*.28+i*.16)%1);
    const returning=phase>=.5;
    const fraction=returning?Math.max(0,1-(phase-.5)/.5):Math.min(1,phase/.4);
    const at=fraction*Math.max(0,r.path.length-1),idx=Math.min(r.path.length-1,Math.floor(at));
    const a=r.path[idx],b=r.path[Math.min(r.path.length-1,idx+1)],f=at-idx;
    r.x=a.x+(b.x-a.x)*f;r.y=a.y+(b.y-a.y)*f;
    r.group.position.set(WT(r.x),gyAt(r.x,r.y),WT(r.y));
    r.figures.forEach((actor,j)=>{
      const off=(j-(r.figures.length-1)/2)*.20;
      actor.position.set(off,state.reducedMotion?0:Math.abs(Math.sin(elapsed*6+j))*.014,(j%2)*.16);
      actor.userData.carry.visible=returning||phase>.4;
    });
  }
}
function drawGatheringLabels(){
  g.save();g.font='700 10px Georgia, serif';g.textAlign='center';
  for(const r of gatheringScene.groups){
    if(!r.active)continue;
    const p=W2S(r.x,r.y);
    if(p.x<-80||p.x>W+80||p.y<-40||p.y>H+40)continue;
    const label=(r.kind==='manna'?foodLabel():t(r.kind[0].toUpperCase()+r.kind.slice(1)))+' · '+t('{n} crews',{n:r.count});
    const w=g.measureText(label).width+14;
    g.fillStyle='#23180de8';g.fillRect(p.x-w/2,p.y-37,w,15);
    g.fillStyle='#'+CREW_COLORS[r.kind].toString(16).padStart(6,'0');g.fillText(label,p.x,p.y-26);
  }
  g.restore();
}
/* Moses: blue robe, cream headwrap, staff — with a gold ground ring so the
   player can always pick him out of the crowd (the v2 character mark). */
const mosesRing = new THREE.Mesh(new THREE.RingGeometry(.16,.21,28), new THREE.MeshBasicMaterial({ color:0xf2cc6b, transparent:true, opacity:.5, side:THREE.DoubleSide, depthWrite:false }));
mosesRing.rotation.x = -PI/2;
S3.add(mosesRing);
const mosesG = new THREE.Group();
{
  const robe = new THREE.Mesh(gC, M(0x3f5f9a));
  robe.scale.set(.07,.2,.055); robe.position.y = .16; robe.castShadow = true;
  const sash = new THREE.Mesh(gC, M(0xb8862f));
  sash.scale.set(.072,.015,.057); sash.position.y = .2;
  const head = new THREE.Mesh(gS, M(0xe0b890));
  head.scale.setScalar(.04); head.position.y = .3;
  const wrap = new THREE.Mesh(gC, M(0xf2e6cf));
  wrap.scale.set(.042,.012,.042); wrap.position.y = .325;
  const beard = new THREE.Mesh(gS, M(0x2a1a10));
  beard.scale.set(.028,.036,.028); beard.position.set(0,.265,.02);
  const staff = new THREE.Mesh(gC, M(0x6b4524));
  staff.scale.set(.009,.5,.009); staff.position.set(.09,.28,0); staff.castShadow = true;
  const hook = new THREE.Mesh(gC, M(0x6b4524));
  hook.scale.set(.009,.06,.009); hook.position.set(.105,.53,0); hook.rotation.z = .5;
  mosesG.add(robe, sash, head, wrap, beard, staff, hook);
}
/* Night torch: after dark Moses raises a lit torch in his free hand so the
   way stays visible between the campfires and the Pillar of Fire. The flame
   shares the pillar's night clock (19:00–05:30) and lights the ground with
   a warm flickering point light; by day the torch fades out entirely. */
const torchMats = {
  wood: new THREE.MeshStandardMaterial({ color:0x6b4524, roughness:.9, flatShading:true, transparent:true }),
  wrap: new THREE.MeshStandardMaterial({ color:0x8a6a40, roughness:.9, flatShading:true, transparent:true }),
  outer: new THREE.MeshBasicMaterial({ color:0xff8c28, transparent:true, opacity:.85, side:THREE.DoubleSide }),
  inner: new THREE.MeshBasicMaterial({ color:0xffe9a8, transparent:true, opacity:.95, side:THREE.DoubleSide })
};
const torchG = new THREE.Group();
const torchHandle = new THREE.Mesh(gC, torchMats.wood);
torchHandle.scale.set(.011,.3,.011); torchHandle.position.set(-.085,.3,0); torchHandle.rotation.z = .14;
const torchWrap = new THREE.Mesh(gC, torchMats.wrap);
torchWrap.scale.set(.016,.05,.016); torchWrap.position.set(-.1,.435,0); torchWrap.rotation.z = .14;
const torchFlameOuter = new THREE.Mesh(gCone, torchMats.outer);
torchFlameOuter.scale.set(.032,.09,.032); torchFlameOuter.position.set(-.106,.5,0);
const torchFlameInner = new THREE.Mesh(gCone, torchMats.inner);
torchFlameInner.scale.set(.018,.055,.018); torchFlameInner.position.set(-.104,.49,0);
const torchHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: blobTex([[0,'rgba(255,240,190,1)'],[.4,'rgba(255,170,60,.5)'],[1,'rgba(255,120,20,0)']]),
  color:0xffa04a, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, opacity:.5
}));
torchHalo.scale.set(.9,.9,1); torchHalo.position.set(-.106,.52,0);
const torchLight = new THREE.PointLight(0xffa050, 0, 10);
torchLight.position.set(-.106,.55,0);
torchG.add(torchHandle, torchWrap, torchFlameOuter, torchFlameInner, torchHalo, torchLight);
mosesG.add(torchG);
let torchI = 0;
function updateTorch(t, dt){
  const night = state.hour >= 19 || state.hour < 5.5;
  const f = .85 + Math.sin(t*11)*.1 + Math.sin(t*23.3)*.07 + Math.random()*.06;
  const target = night ? 1.25*f : 0;
  torchI += (target - torchI)*Math.min(1, dt*3);
  torchLight.intensity = torchI;
  const s = clamp(torchI/1.25, 0, 1);
  torchG.visible = s > .02;
  torchMats.wood.opacity = torchMats.wrap.opacity = s;
  const q = s*(.9 + (f-.85)*.7);
  torchFlameOuter.scale.set(.032,.09,.032).multiplyScalar(Math.max(.001, q));
  torchFlameInner.scale.set(.018,.055,.018).multiplyScalar(Math.max(.001, q*(1 + Math.sin(t*17)*.08)));
  torchHalo.material.opacity = .5*s;
  torchHalo.scale.set(.9,.9,1).multiplyScalar(1 + (f-.85)*.5);
}
S3.add(mosesG);
/* Raiders (Desert Outpost raider) with a health sprite. */
function makeRaider(){
  const gp = new THREE.Group();
  const b = new THREE.Mesh(gC, M(0x7a2b22)); b.scale.set(.09,.3,.09); b.position.y = .17; b.castShadow = true;
  const h = new THREE.Mesh(gS, M(0xd2a37a)); h.scale.setScalar(.075); h.position.y = .39;
  const tb = new THREE.Mesh(gS, M(0x1d1a17)); tb.scale.set(.085,.045,.085); tb.position.y = .45;
  const sp = new THREE.Mesh(gC, M(0x6a4628)); sp.scale.set(.012,.5,.012); sp.position.set(.11,.27,0);
  const tip = new THREE.Mesh(gB, M(0xb8b8c0)); tip.scale.set(.02,.06,.02); tip.position.set(.11,.56,0);
  const hb = new THREE.Sprite(new THREE.SpriteMaterial({ color:0xd04030 }));
  hb.scale.set(.3,.04,1); hb.position.y = .68;
  gp.add(b,h,tb,sp,tip,hb);
  gp.userData = { hb, lx:0, lz:0 };
  return gp;
}
function updateRaiderVisuals(t){
  for (const r of raiders){
    const gp = keyedPool(RAID3, r, makeRaider);
    gp.position.set(WT(r.x), gyAt(r.x,r.y), WT(r.y));
    const u = gp.userData;
    const dx = r.x - u.lx, dz = r.y - u.lz;
    if (Math.abs(dx)+Math.abs(dz) > 1e-4) gp.rotation.y = Math.atan2(dx,dz);
    u.lx = r.x; u.lz = r.y;
    u.hb.scale.x = Math.max(.02, .3*r.hp/Math.max(1,r.maxHp||100));
    u.hb.material.color.set(r.hp/(r.maxHp||100) > .5 ? 0xe0a24a : 0xe0584a);
  }
  sweepPool(RAID3);
}
/* Hostile encampments: dark tents, a red banner and sentinels. */
function foeGroup(c){
  const gp = new THREE.Group();
  for (let i=0;i<4;i++){
    const a = i/4*PI*2 + c.phase;
    const tent = new THREE.Mesh(gCone, M(0x3a2620));
    tent.scale.set(.28,.42,.28);
    tent.position.set(Math.cos(a)*.42, .21, Math.sin(a)*.42);
    tent.castShadow = true;
    gp.add(tent);
  }
  const pole = new THREE.Mesh(gC, M(0x24140c));
  pole.scale.set(.014,.85,.014); pole.position.y = .42;
  const cloth = new THREE.Mesh(gB, M(0x8a2418));
  cloth.scale.set(.3,.14,.012); cloth.position.set(.16,.78,0);
  const gem = new THREE.Mesh(gS, MG(0xe0b24a));
  gem.scale.setScalar(.025); gem.position.y = .88;
  for (const [sx,sz] of [[-.6,.12],[.6,.16]]){
    const sentry = new THREE.Mesh(gC, M(0x5a2a20));
    sentry.scale.set(.035,.14,.035); sentry.position.set(sx,.07,sz);
    const sh = new THREE.Mesh(gS, M(0xc9976a));
    sh.scale.setScalar(.028); sh.position.set(sx,.17,sz);
    gp.add(sentry, sh);
  }
  gp.add(pole, cloth, gem);
  return gp;
}
function updateFoeVisuals(t){
  for (const c of foeCamps){
    if(!settleFoeCampGround(c))continue;
    const gp = keyedPool(FOE3, c.id, () => foeGroup(c));
    gp.position.set(WT(c.x), gyAt(c.x,c.y), WT(c.y));
    gp.rotation.y = Math.sin(t*.3 + c.phase)*.2;
  }
  sweepPool(FOE3);
}
/* The eight stations: standing stones, an altar and a tribe-coloured banner
   — with Sinai's mountain and Rephidim's rock as landmarks. */
function stationGroup(s){
  const gp = new THREE.Group();
  for (const sx of [-1,1]){
    const stone = new THREE.Mesh(gB, M(0x6f6252));
    stone.scale.set(.22,.38,.2); stone.position.set(sx*.48,.19,0);
    stone.castShadow = true;
    const cap = new THREE.Mesh(gP, M(0x8a7a66));
    cap.scale.set(.22,.1,.2); cap.position.set(sx*.48,.43,0);
    gp.add(stone, cap);
    const pole = new THREE.Mesh(gC, M(0x6b4524));
    pole.scale.set(.012,.75,.012); pole.position.set(sx*.36,.37,0);
    const cloth = new THREE.Mesh(gB, new THREE.MeshStandardMaterial({ color:s.color, roughness:.9, flatShading:true }));
    cloth.scale.set(.2,.11,.012); cloth.position.set(sx*.36 + sx*.11,.66,0);
    gp.add(pole, cloth);
  }
  const altar = new THREE.Mesh(gB, M(0x8a7a66));
  altar.scale.set(.4,.14,.26); altar.position.y = .07;
  const altarTop = new THREE.Mesh(gB, M(0xa89882));
  altarTop.scale.set(.3,.04,.18); altarTop.position.y = .16;
  gp.add(altar, altarTop);
  if (s.id === 'sinai'){
    // The massif itself rises from the terrain west of here (rebuildGround);
    // the camp only sees the sanctuary stones at its foot.
  } else if (s.id === 'rephidim'){
    const rock = new THREE.Mesh(gB, M(0x8a7a68));
    rock.scale.set(.9,.5,.6); rock.position.set(-.6,.25,-.3);
    rock.rotation.y = .4; rock.castShadow = true;
    gp.add(rock);
  } else if (s.id === 'shore'){
    for (let i=0;i<3;i++){
      const wave = new THREE.Mesh(new THREE.TorusGeometry(.3+i*.14,.02,6,20,PI), new THREE.MeshBasicMaterial({ color:0x3f8fb0, transparent:true, opacity:.5 }));
      wave.rotation.x = -PI/2; wave.position.set(-.7+i*.1,.02,.3);
      gp.add(wave);
    }
  }
  return gp;
}
function updateStationVisuals(t){
  for (let i=0;i<STATIONS.length;i++){
    const s = STATIONS[i];
    if(s.prologue || (state.trial&&i>=8))continue;
    if (!state.trial && currentStation() !== s && !state.visited.has(i)) continue;
    const gp = keyedPool(STN3, i, () => stationGroup(s));
    gp.position.set(WT(s.x), gyAt(s.x,s.y), WT(s.y));
    gp.rotation.y = hash(i,3)*PI*2;
  }
  sweepPool(STN3);
}
/* The Pillar of Cloud & Fire — rebuilt from examples/Pillar of Fire.html:
   a lathe of shader flame shells (fbm noise, rim glow) over a glow sprite,
   with rising fire and swirling sparks by night, and a billowing column of
   cloud puffs by day. */
const pillarG = new THREE.Group();
pillarG.scale.setScalar(.62);   // the example's 14-unit pillar -> ~8.7 world units
S3.add(pillarG);
const PILLAR_H = 14;
const pillarTime = { value:0 };
const pillarVS = `uniform float uTime,uH;varying vec3 vPos;varying vec3 vN;varying float vH;
void main(){vec3 p=position;float h=p.y/uH;
 p.x+=(sin(p.y*.5+uTime*1.3)*.28+sin(p.y*1.3-uTime*2.1)*.1)*h;p.z+=cos(p.y*.45+uTime*1.1)*.28*h;
 vPos=p;vH=h;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const pillarFS = `uniform float uTime,uInt,uRim,uSeed;varying vec3 vPos;varying vec3 vN;varying float vH;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1.,0.,0.)),f.x),mix(hash(i+vec3(0.,1.,0.)),hash(i+vec3(1.,1.,0.)),f.x),f.y),
            mix(mix(hash(i+vec3(0.,0.,1.)),hash(i+vec3(1.,0.,1.)),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return v;}
void main(){float h=vH;float tw=h*5.+uTime*.6+uSeed;float c=cos(tw),s=sin(tw);
 vec2 q=mat2(c,-s,s,c)*vPos.xz;
 float n=fbm(vec3(q*1.3,vPos.y*.3-uTime*1.9+uSeed*3.));
 float rim=pow(abs(vN.z),uRim);
 float top=1.-smoothstep(.5,1.,h+(n-.5)*.5);float bot=smoothstep(0.,.04,h);
 float a=(n*1.5-.1)*rim*top*bot*uInt;
 vec3 col=mix(vec3(.6,.05,0.),vec3(1.,.4,.05),smoothstep(.1,.5,a));
 col=mix(col,vec3(1.,.85,.35),smoothstep(.45,.85,a));col=mix(col,vec3(1.,1.,.85),smoothstep(.85,1.3,a));
 gl_FragColor=vec4(col,clamp(smoothstep(.04,.55,a),0.,1.));}`;
const pillarFlame = new THREE.Group();
pillarFlame.position.y = .7;
pillarG.add(pillarFlame);
const pillarShells = [];
[[1.9,.55,1.6,0],[1.0,1.15,1.2,3.1],[.55,1.5,1.0,6.3]].forEach(([Rr,inty,rim,sd])=>{
  const pts = [];
  for (let i=0;i<=30;i++){
    const h = i/30;
    pts.push(new THREE.Vector2(Rr*(.5 + 1.0*Math.pow(1-h,3.5) + .12*Math.sin(h*7))*(h>.9 ? 1-(h-.9)*4 : 1), h*PILLAR_H));
  }
  const m = new THREE.ShaderMaterial({ uniforms:{ uTime:pillarTime, uH:{value:PILLAR_H}, uInt:{value:inty}, uRim:{value:rim}, uSeed:{value:sd} }, vertexShader:pillarVS, fragmentShader:pillarFS, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
  m.userData = { base:inty };
  pillarFlame.add(new THREE.Mesh(new THREE.LatheGeometry(pts,28), m));
  pillarShells.push(m);
});
/* Soft radial blob textures for the glow sprite and particles. */
function blobTex(stops, noisey){
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32,32,0,32,32,32);
  stops.forEach(s => gr.addColorStop(s[0], s[1]));
  x.fillStyle = gr; x.fillRect(0,0,64,64);
  if (noisey) for (let i=0;i<5;i++){
    const px = 14+Math.random()*36, py = 14+Math.random()*36;
    const gg = x.createRadialGradient(px,py,0,px,py,14);
    gg.addColorStop(0,'rgba(255,255,255,.35)'); gg.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle = gg; x.fillRect(0,0,64,64);
  }
  const t = new THREE.CanvasTexture(c); return t;
}
const pillarGlowTex = blobTex([[0,'rgba(255,255,255,1)'],[.35,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']]);
const pillarDotTex = blobTex([[0,'rgba(255,255,255,1)'],[.55,'rgba(255,255,255,.9)'],[.7,'rgba(255,255,255,.2)'],[1,'rgba(255,255,255,0)']]);
const pillarGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map:pillarGlowTex, color:0xff7a20, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, opacity:.55 }));
pillarGlow.scale.set(14,14,1); pillarGlow.position.y = 2.5;
pillarFlame.add(pillarGlow);
/* Rising fire and swirling sparks around the base (example §particles). */
const pillarP = [];
function pillarMk(type, n){
  for (let i=0;i<n;i++){
    const m = new THREE.SpriteMaterial({ map:type==='spark' ? pillarDotTex : pillarGlowTex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0 });
    const s = new THREE.Sprite(m); s.visible = false;
    pillarFlame.add(s);
    pillarP.push({ s, type, age:1e9, life:1, v:new THREE.Vector3(), seed:Math.random()*100, size:1, ang:0, rad:0, w:0 });
  }
}
pillarMk('base', 36); pillarMk('spark', 64);
function pillarSpawn(p){
  const a = Math.random()*6.28;
  if (p.type === 'base'){
    const r = .5 + Math.random()*1.1;
    p.s.position.set(Math.cos(a)*r, .9, Math.sin(a)*r);
    p.v.set(Math.cos(a)*(.4+Math.random()*.8), 1.6+Math.random()*1.2, Math.sin(a)*(.4+Math.random()*.8));
    p.life = .9 + Math.random()*.9; p.size = 2.2 + Math.random()*1.4;
  } else {
    p.ang = a; p.rad = .4 + Math.random()*1.1;
    p.s.position.set(Math.cos(a)*p.rad, .9, Math.sin(a)*p.rad);
    p.v.set(0, 2 + Math.random()*2.5, 0);
    p.w = (Math.random() < .5 ? 1 : -1)*(.4 + Math.random()*1.2);
    p.life = 2 + Math.random()*2.5; p.size = .22 + Math.random()*.3;
  }
  p.age = 0;
}
/* The cloud/fire envelope: a column of billowing puff sprites that climb,
   swirl and crown out at the top (pillar examples §volumetric layer). By day
   they read as soft cloud (normal blending); by night the same puffs burn
   (additive fire) with embers eddying around the column. */
const pillarCloud = new THREE.Group();
pillarG.add(pillarCloud);
/* Billowy puff: a radial blob stacked with off-centre lumps so the silhouette
   breaks up instead of reading as flat circles. */
function puffTexBase(){
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0,0,128,128);
  const lumps = [[64,64,52],[38,44,34],[92,50,36],[46,88,32],[86,84,34],[64,32,30],[30,70,24],[98,72,24]];
  for (const [px,py,pr] of lumps){
    const gr = x.createRadialGradient(px,py,0,px,py,pr);
    gr.addColorStop(0,'rgba(255,255,255,.85)'); gr.addColorStop(.65,'rgba(255,255,255,.35)'); gr.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(px,py,pr,0,6.3); x.fill();
  }
  return new THREE.CanvasTexture(c);
}
const pillarPuffTex = puffTexBase();
const pEnv = [];
function envMk(kind, n){
  for (let i=0;i<n;i++){
    const mat = new THREE.SpriteMaterial({ map:pillarPuffTex, transparent:true, opacity:0, depthWrite:false,
      blending: kind === 'ember' ? THREE.AdditiveBlending : THREE.NormalBlending });
    const s = new THREE.Sprite(mat); s.visible = false; s.renderOrder = kind === 'ember' ? 3 : 2;
    pillarCloud.add(s);
    pEnv.push({ kind, s, mat, age:1e9, life:2, y:.4, vy:1.4, ang:Math.random()*6.28, av:.5, size:1.4, seed:Math.random()*100 });
  }
}
function envSpawn(p){
  p.age = 0; p.ang = Math.random()*6.28; p.seed = Math.random()*100;
  if (p.kind === 'column'){
    p.y = .35 + Math.random()*9.8;
    p.life = 2.6 + Math.random()*2.2;
    p.vy = 1.25 + Math.random()*1.15;
    p.av = (.35 + Math.random()*.55)*(Math.random() > .35 ? 1 : -1);
    p.size = 1.55 + Math.random()*1.05;
  } else {
    p.y = .5 + Math.random()*5;
    p.life = 1.8 + Math.random()*1.8;
    p.vy = 1.8 + Math.random()*2.2;
    p.av = (Math.random()-.5)*2;
    p.size = .14 + Math.random()*.16;
  }
}
/* Balanced pools: a rich envelope that costs half of the example's; the
   high-performance mode throttles the spawn rates rather than the pool. */
envMk('column', 150); envMk('ember', 55);
const ENV_WIND = .6, ENV_SWIRL = .65;
/* Column silhouette (v2 example §column radius profile): necked base, bulged
   mid flanks and a flared crown. */
function envRadius(hr){
  if (hr < .18) return 1.5 - hr*2.2;
  if (hr < .78) return 1.05 + Math.sin((hr-.18)*Math.PI)*.18;
  const ct = Math.min(1, (hr-.78)/.25);
  return 1.12 + Math.sin(ct*Math.PI*.85)*1.42;
}
/* Ground glow + the real lights. */
const pillarGround = new THREE.Mesh(new THREE.CircleGeometry(2.6,24), new THREE.MeshBasicMaterial({ color:0xffd9a0, transparent:true, opacity:.18, blending:THREE.AdditiveBlending, depthWrite:false }));
pillarGround.rotation.x = -PI/2; pillarGround.position.y = .03;
pillarG.add(pillarGround);
const pillarLight = new THREE.PointLight(0xffd9a0, 0, 16);
pillarLight.position.y = 1.2;
pillarG.add(pillarLight);
const pillarHi = new THREE.PointLight(0xffb060, 0, 20);
pillarHi.position.y = 5.5;
pillarG.add(pillarHi);
let pillarLast = 0;
const pA = new THREE.Color(1,.92,.55), pB = new THREE.Color(1,.5,.1), pC = new THREE.Color(.55,.06,0), pT = new THREE.Color();
const pillarEnvTmpA = new THREE.Color(), pillarEnvTmpB = new THREE.Color();
const pillarEnvWhite = new THREE.Color(0xffffff), pillarEnvGold = new THREE.Color(0xffc847), pillarEnvRed = new THREE.Color(0xff5500);
function updatePillar(t){
  const s = currentStation() || (!state.trial ? CAMP : null);
  if (!s){ pillarG.visible = false; return; }
  pillarG.visible = true;
  const night = state.hour >= 19 || state.hour < 5.5;
  pillarG.position.set(WT(s.x), gyAt(s.x,s.y), WT(s.y));
  pillarTime.value = t;
  pillarFlame.visible = night;
  pillarCloud.visible = true;
  const dt = Math.min(.05, Math.max(0, t - pillarLast));
  pillarLast = t;
  /* The envelope breathes both day and night; the high-performance mode
     throttles spawn rates instead of dropping the layer entirely. */
  const mul = perfActive ? .35 : 1;
  const camDX = CAM.position.x - pillarG.position.x;
  const camDZ = CAM.position.z - pillarG.position.z;
  const camL = Math.hypot(camDX, camDZ) || 1;
  const camNX = camDX/camL, camNZ = camDZ/camL;
  const _cA = pillarEnvTmpA, _cB = pillarEnvTmpB;
  for (const p of pEnv){
    if (p.age >= p.life){
      const rate = p.kind === 'column' ? 85*Math.pow(mul,.85) : (10 + 18*(night ? 1 : .22))*mul;
      if (Math.random() < dt*rate) envSpawn(p);
      else { p.s.visible = false; continue; }
    }
    p.age += dt;
    const q = p.age/p.life;
    if (q >= 1){ p.s.visible = false; continue; }
    p.s.visible = true;
    const useFire = p.kind === 'ember' || night;
    if (p.kind === 'column'){
      p.y += p.vy*dt*(0.7 + 0.45*ENV_SWIRL);
      p.ang += p.av*dt*(0.35 + 0.85*ENV_SWIRL);
      const hr = Math.min(1.15, p.y/11);
      const shell = .88 + Math.sin(t*2.4 + p.seed)*.09;
      const windX = ENV_WIND*Math.pow(hr,1.55)*1.7;
      const turb = Math.sin(t*2.4 + p.seed)*.18;
      p.s.position.set(
        Math.cos(p.ang)*(envRadius(hr)*shell + turb) + windX + camNX*.2,
        p.y,
        Math.sin(p.ang)*(envRadius(hr)*shell + turb) + camNZ*.2);
      const tgtMap = pillarPuffTex;
      const tgtBlend = useFire ? THREE.AdditiveBlending : THREE.NormalBlending;
      if (p.mat.blending !== tgtBlend){ p.mat.blending = tgtBlend; p.mat.needsUpdate = true; }
      _cA.setHex(0xd4dde9).lerp(pillarEnvWhite, .4 + hr*.6); // day cloud
      _cB.setHex(0xff4e00).lerp(pillarEnvGold, Math.min(1, hr*1.1)); // night fire
      p.mat.color.copy(_cA).lerp(_cB, night ? 1 : useFire ? .4 : 0);
      const baseOp = useFire ? .56 : .62;
      const envCurve = Math.pow(q,.25)*Math.pow(1-q,.65);
      p.mat.opacity = Math.min(.75, envCurve*1.45*baseOp);
      const crown = hr > .78 ? 1 + (hr-.78)*1.6 : 1;
      const sc = p.size*(1.05 + q*.95)*crown;
      p.s.scale.set(sc, sc*(useFire ? 1.28 : 1.06), 1);
    } else {
      // embers eddy around the column and drift with the wind
      p.y += p.vy*dt*(0.8 + 0.3*ENV_SWIRL);
      p.ang += p.av*dt;
      const driftX = ENV_WIND*Math.pow(Math.min(1, p.y/8),1.3)*1.5;
      const rSpread = .6 + Math.sin(p.seed + t*3)*.45;
      p.s.position.set(Math.cos(p.ang)*rSpread + driftX, p.y, Math.sin(p.ang)*rSpread);
      p.mat.color.setHex(0xffb84d).lerp(pillarEnvRed, q);
      p.mat.opacity = Math.sin(q*Math.PI)*(night ? 1 : .35);
      p.s.scale.set(p.size, p.size, 1);
    }
  }
  if (night){
    const f = .85 + Math.sin(t*11)*.1 + Math.sin(t*23.3)*.07 + Math.random()*.06;
    pillarGlow.material.opacity = .3*f;
    pillarGlow.scale.setScalar(8 + f*1.6);
    pillarLight.color.set(0xff9a40); pillarLight.intensity = 1.05*f;
    pillarHi.intensity = .5*f;
    pillarGround.material.color.set(0xff8c28);
    pillarGround.material.opacity = .09*f;
    for (const p of pillarP){
      const rate = p.type === 'base' ? 3.2 : 1.4;
      if (p.age > p.life){
        if (Math.random() < dt*rate) pillarSpawn(p);
        else { p.s.visible = false; continue; }
      }
      p.age += dt;
      const q = p.age/p.life, m = p.s.material;
      p.s.visible = true;
      if (p.type === 'spark'){
        p.ang += p.w*dt; p.rad += dt*(.1 + q*.7);
        p.s.position.set(Math.cos(p.ang)*p.rad, p.s.position.y + p.v.y*dt, Math.sin(p.ang)*p.rad);
        m.color.setRGB(1, .65 - .3*q, .2);
        m.opacity = (1-q)*(.6 + .4*Math.sin(t*15 + p.seed));
        p.s.scale.set(p.size, p.size, 1);
      } else {
        p.s.position.addScaledVector(p.v, dt);
        pT.copy(q < .3 ? pA.clone().lerp(pB, q/.3) : pB.clone().lerp(pC, (q-.3)/.7));
        m.color.copy(pT);
        m.opacity = Math.min(1,(1-q)*1.5)*.55;
        const sc = p.size*(1 + q*.4);
        p.s.scale.set(sc, sc*1.3, 1);
      }
    }
  } else {
    pillarLight.color.set(0xfff4d8); pillarLight.intensity = .5;
    pillarHi.intensity = 0;
    pillarGround.material.color.set(0xfff2cc);
    pillarGround.material.opacity = .1 + Math.sin(t*1.4)*.04;
    for (const p of pillarP) p.s.visible = false;
  }
}
/* Manna flakes: small glowing diamonds that bob. */
function updateMannaVisuals(t){
  for (const m of manna){
    const gp = keyedPool(MANNA3, m, () => {
      const flake = new THREE.Mesh(gP, MG(0xffe27a));
      flake.scale.set(.05,.07,.05);
      flake.rotation.y = PI/4;
      const halo = new THREE.Mesh(new THREE.CircleGeometry(.14,12), new THREE.MeshBasicMaterial({ color:0xffe27a, transparent:true, opacity:.25, blending:THREE.AdditiveBlending, depthWrite:false }));
      halo.rotation.x = -PI/2; halo.position.y = .015;
      const grp = new THREE.Group();
      grp.add(flake, halo);
      grp.userData = { flake };
      return grp;
    });
    const bob = Math.sin(t*3 + m.seed)*.015;
    gp.position.set(WT(m.x), gyAt(m.x,m.y) + .08 + bob, WT(m.y));
    gp.userData.flake.rotation.y = t*.8 + m.seed;
  }
  sweepPool(MANNA3);
}
/* Gathering nodes: acacias for wood, boulders for stone; spent nodes show a
   stump or pebbles (v5 recipes). */
function nodeGroup(n, isWood){
  const gp = new THREE.Group();
  const cx = 0, cz = 0, s = isWood ? 1.9 : 1.6;
  if (isWood){
    // Acacia (v5 tree type 4): gnarled trunk, flat umbrella crown.
    const trunk = new THREE.Mesh(gC, M(0x6a4a2e));
    trunk.scale.set(.05,.55,.05); trunk.position.y = .27; trunk.rotation.z = .08;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(gS, M(0x7d9a45));
    crown.scale.set(.42*s/1.9,.09,.38*s/1.9); crown.position.set(.03,.62,0);
    const crown2 = new THREE.Mesh(gS, M(0x6f8a3c));
    crown2.scale.set(.27*s/1.9,.07,.24*s/1.9); crown2.position.set(-.06,.68,.03);
    gp.add(trunk, crown, crown2);
    gp.userData.depleted = () => n.wood <= 0;
    gp.userData.stump = () => {
      const st = new THREE.Mesh(gC, M(0x6a4a2e));
      st.scale.set(.09,.14,.09); st.position.y = .07;
      const chip = new THREE.Mesh(gB, M(0x8a6a40));
      chip.scale.set(.1,.03,.04); chip.position.set(.12,.015,.05); chip.rotation.y = .6;
      return [st, chip];
    };
  } else {
    // Boulder cluster (v5 rock recipe, scaled up as a gatherable node).
    const rv = n.rv || 0;
    if (rv === 1){
      const slab = new THREE.Mesh(gS, M(0x8c7a66));
      slab.scale.set(.3*s,.17,.26*s); slab.position.y = .08;
      const slab2 = new THREE.Mesh(gS, M(0xa89478));
      slab2.scale.set(.24*s,.14,.21*s); slab2.position.set(-.02,.13,0);
      gp.add(slab, slab2);
    } else if (rv === 2){
      const b1 = new THREE.Mesh(gS, M(0x857259));
      b1.scale.set(.16*s,.12,.13*s); b1.position.set(.2,.06,.1);
      const b2 = new THREE.Mesh(gS, M(0x857259));
      b2.scale.set(.14*s,.11,.12*s); b2.position.set(-.22,.055,-.08);
      const b3 = new THREE.Mesh(gS, M(0xa89478));
      b3.scale.set(.22*s,.18,.19*s); b3.position.set(0,.11,0);
      const b4 = new THREE.Mesh(gS, M(0xbfae95));
      b4.scale.set(.1,.075,.08); b4.position.set(-.06,.2,0);
      gp.add(b1,b2,b3,b4);
    } else if (rv === 3){
      const s1 = new THREE.Mesh(gB, M(0x8f7c66));
      s1.scale.set(.12,.42,.2); s1.position.set(-.12,.21,0); s1.rotation.z = .1;
      const s2 = new THREE.Mesh(gB, M(0xa89478));
      s2.scale.set(.1,.34,.17); s2.position.set(.12,.17,.04); s2.rotation.z = -.06;
      gp.add(s1,s2);
    } else {
      const b1 = new THREE.Mesh(gB, M(0x8c7a66));
      b1.scale.set(.3*s,.2,.24*s); b1.position.y = .09;
      const b2 = new THREE.Mesh(gB, M(0xa89478));
      b2.scale.set(.2*s,.13,.16*s); b2.position.set(.06,.14,.03);
      gp.add(b1,b2);
    }
    gp.userData.depleted = () => n.stone <= 0;
    gp.userData.stump = () => {
      const parts = [];
      for (let i=0;i<4;i++){
        const a = i*1.9 + n.h;
        const peb = new THREE.Mesh(gS, M(i%2 ? 0xa8977f : 0x9a8a78));
        peb.scale.set(.03,.02,.025);
        peb.position.set(Math.cos(a)*.07, .02, Math.sin(a)*.05);
        parts.push(peb);
      }
      return parts;
    };
  }
  gp.userData.base = gp.children.slice();
  gp.userData.shown = 'full';
  return gp;
}
function updateNodeVisuals(){
  for (const n of woodNodes){
    const gp = keyedPool(NODE3, n, () => nodeGroup(n, true));
    updateNodeState(gp, n, WT(n.x), WT(n.y));
  }
  for (const n of rockNodes){
    const gp = keyedPool(NODE3, n, () => nodeGroup(n, false));
    updateNodeState(gp, n, WT(n.x), WT(n.y));
  }
  sweepPool(NODE3);
}
function updateNodeState(gp, n, wx, wz){
  const u = gp.userData;
  const want = u.depleted() ? 'spent' : 'full';
  if (want !== u.shown){
    while (gp.children.length) gp.remove(gp.children[0]);
    if (want === 'spent') for (const m of u.stump()) gp.add(m);
    else for (const m of u.base) gp.add(m);
    u.shown = want;
  }
  gp.position.set(wx, gyAt(n.x,n.y), wz);
}
/* Low-poly flame tongue with a vertex-colour gradient, straight from
   examples/Isometric Campfire.html. */
const FLAME_LAY = [[[1,.42,.06],[.7,.08,.03]],[[1,.62,.1],[1,.3,.05]],[[1,.95,.62],[1,.7,.15]]];
function fireTongue(h, r, L){
  let g = new THREE.ConeGeometry(r, h, 5, 5, true);
  g.translate(0, h/2, 0);
  const p = g.attributes.position;
  for (let i=0;i<p.count;i++){
    const t = p.getY(i)/h, b = 1 + .55*Math.sin(PI*Math.min(1, t*1.15)), sk = t*t*.25;
    p.setX(i, p.getX(i)*b + sk*h*.3);
  }
  g = g.toNonIndexed();
  const pos = g.attributes.position, col = new Float32Array(pos.count*3);
  for (let f=0;f<pos.count;f+=3){
    const t = (pos.getY(f) + pos.getY(f+1) + pos.getY(f+2))/3/h, j = .85 + rnd()*.3;
    const a = FLAME_LAY[L][0], b = FLAME_LAY[L][1];
    for (let v=0;v<3;v++){
      const tt = Math.min(1, t);
      for (let c=0;c<3;c++) col[(f+v)*3+c] = Math.min(1, (a[c] + (b[c]-a[c])*tt)*j);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true, opacity:.93, side:THREE.DoubleSide }));
}
/* A whole campfire straight from examples/Isometric Campfire.html: dirt pit,
   three-log tripod, live coals, layered flame tongues and (optionally) a
   ring of hearth stones. The dynamic parts are registered in campFires. */
const campFires = [];
function buildExampleFire(SC, withRing){
  const gp = new THREE.Group();
  const pit = new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.4,.04,12), M(0x140c08));
  pit.scale.setScalar(SC); pit.position.y = .02;
  gp.add(pit);
  const side = new THREE.MeshStandardMaterial({ color:0x3d2618, roughness:.9, flatShading:true, emissive:0x3a0d00, emissiveIntensity:.7 });
  const cap = new THREE.MeshStandardMaterial({ color:0xb5743a, roughness:.9, flatShading:true, emissive:0x3a1500, emissiveIntensity:.4 });
  for (let k=0;k<3;k++){
    const lg = new THREE.Group();
    const log = new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,2.2,8), [side,cap,cap]);
    log.scale.setScalar(SC);
    log.rotation.z = PI/2 + .12;
    log.position.set(.75*SC, .32*SC, .32*SC);
    log.castShadow = true;
    lg.add(log);
    lg.rotation.y = k*PI*2/3 + .3;
    gp.add(lg);
  }
  const coals = [];
  for (let i=0;i<8;i++){
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.17 + rnd()*.08, 0), new THREE.MeshBasicMaterial({ color:0xff3a10 }));
    const a = i/8*PI*2, r = .35 + rnd()*.45;
    c.scale.setScalar(SC);
    c.position.set(Math.cos(a)*r*SC, .12*SC, Math.sin(a)*r*SC);
    c.rotation.set(rnd()*3, rnd()*3, 0);
    gp.add(c);
    coals.push(c);
  }
  const flames = [];
  [[8,.55,2.3,.55,0],[5,.45,1.7,.3,1],[3,.3,1.1,.15,2]].forEach(([n,r,h,rad,L])=>{
    for (let i=0;i<n;i++){
      const tg = fireTongue(h*SC*(.7 + rnd()*.6), r*SC*(.8 + rnd()*.4), L);
      const a = i/n*PI*2 + rnd()*.5, dd = rad*(.6 + rnd()*.7);
      tg.position.set(Math.cos(a)*dd*SC, .05, Math.sin(a)*dd*SC);
      tg.userData = { s:rnd()*100, f:2 + rnd()*3 };
      tg.rotation.y = rnd()*6;
      gp.add(tg);
      flames.push(tg);
    }
  });
  if (withRing) for (let i=0;i<9;i++){
    const a = i*PI*2/9;
    const st = new THREE.Mesh(gB, M(0x9a8a78));
    st.scale.set(.14,.1,.12);
    st.position.set(Math.cos(a)*.52, .05, Math.sin(a)*.52);
    st.rotation.y = -a;
    gp.add(st);
  }
  return { gp, flames, coals, logMat: side };
}
/* Camp props: market stall, campfire, crates (from decor). */
function propGroup(d){
  const gp = new THREE.Group();
  if (d.kind === 'market'){
    for (const dx of [-.42,.42]){
      const pole = new THREE.Mesh(gC, M(0x6b4524));
      pole.scale.set(.02,.32,.02); pole.position.set(dx,.16,0);
      gp.add(pole);
    }
    for (let i=0;i<4;i++){
      const stripe = new THREE.Mesh(gB, M(i%2 ? 0xa8482f : 0xe8b84a));
      stripe.scale.set(.16,.02,.26);
      stripe.position.set(-.24+i*.16,.3,-.05);
      stripe.rotation.x = -.28;
      gp.add(stripe);
    }
    const table = new THREE.Mesh(gB, M(0x7a4a24));
    table.scale.set(.44,.06,.16); table.position.y = .12;
    gp.add(table);
    for (let i=0;i<5;i++){
      const ware = new THREE.Mesh(gS, M(0xd8c9a8));
      ware.scale.setScalar(.02); ware.position.set(-.16+i*.08,.16,0);
      gp.add(ware);
    }
    window.MannaModels?.mount(gp, 'market', { width:.86, height:.38, depth:.45 }, [...gp.children]);
  } else if (d.kind === 'fire'){
    // Rebuilt from examples/Isometric Campfire.html at ~30% scale.
    const parts = buildExampleFire(.3);
    gp.userData = parts;
    gp.add(parts.gp);
    campFires.push(parts);
    for (let i=0;i<4;i++){
      const m = new THREE.Mesh(gS, new THREE.MeshBasicMaterial({ color:0xcfc4b8, transparent:true, opacity:.4 }));
      m.position.y = .35;
      gp.add(m);
      smoke.push({ m, y:.35, ph:i/4, gp });
    }
  } else {   // crate
    const crate = new THREE.Mesh(gB, M(0x7a4a24));
    crate.scale.set(.12,.11,.12); crate.position.y = .055;
    crate.rotation.y = d.h || 0;
    const strap = new THREE.Mesh(gB, M(0xa8783c));
    strap.scale.set(.125,.02,.03); strap.position.y = .055;
    strap.rotation.y = d.h || 0;
    gp.add(crate, strap);
  }
  return gp;
}
const fireLight = new THREE.PointLight(0xff9a40, 0, 8);
S3.add(fireLight);
function updateDecorProps(t, dt){
  fireLight.intensity=0;
  for (const d of decor){
    if (d.kind !== 'market' && d.kind !== 'fire' && d.kind !== 'crate') continue;
    if(!placementGroundSafe(d.x,d.y,d.kind==='crate'?.25:.7))continue;
    const gp = keyedPool(NODE3, d, () => propGroup(d));
    gp.position.set(WT(d.x), gyAt(d.x,d.y), WT(d.y));
    if (d.kind === 'fire'){
      const night = state.hour >= 19 || state.hour < 5.5;
      fireLight.position.set(WT(d.x), gyAt(d.x,d.y)+.5, WT(d.y));
      fireLight.color.set(0xff7a22);
      fireLight.intensity = (night ? 1.1 : .3) * (.85 + Math.sin(t*13)*.1 + Math.sin(t*27.3)*.07 + Math.random()*.08);
    }
  }
  /* Every campfire (decor, hearths, beacons) flickers from one registry. */
  for (let i = campFires.length-1; i >= 0; i--){
    const p = campFires[i];
    if (!inLiveScene(p.gp)){ campFires.splice(i,1); continue; }
    const f = .85 + Math.sin(t*13)*.1 + Math.sin(t*27.3)*.07 + Math.random()*.08;
    for (const tg of p.flames){
      const u = tg.userData, n = Math.sin(t*u.f + u.s)*.5 + Math.sin(t*u.f*2.1 + u.s)*.25;
      tg.scale.y = .85 + .3*n + .15;
      tg.scale.x = tg.scale.z = .9 + .15*Math.cos(t*u.f*1.3 + u.s);
      tg.rotation.x = Math.sin(t*u.f*.8 + u.s)*.12;
      tg.rotation.z = Math.cos(t*u.f*.7 + u.s)*.12 - .08;
      tg.rotation.y += dt*.8;
    }
    p.coals.forEach((c,i2)=>c.material.color.setRGB(1, .12 + .18*Math.sin(t*3 + i2*1.7)**2, .04));
    p.logMat.emissiveIntensity = .7 + f*.6;
  }
}
/* Burning tents after a raid: emissive flames licking from the roof. */
function updateTentFires(t){
  for (const f of tentFires){
    const gp = keyedPool(FIRE3, f, () => {
      const grp = new THREE.Group();
      const fl = new THREE.Mesh(gP, MG(0xe87424));
      fl.scale.set(.2,.34,.2); fl.position.y = .16;
      const fl2 = new THREE.Mesh(gP, MG(0xffc24a));
      fl2.scale.set(.11,.24,.11); fl2.position.y = .2;
      grp.add(fl, fl2);
      grp.userData = { fl, fl2 };
      return grp;
    });
    const u = gp.userData;
    const flick = 1 + Math.sin(t*13 + f.phase)*.16 + Math.sin(t*21 + f.phase)*.08;
    u.fl.scale.set(.2,.34*flick,.2);
    u.fl2.scale.set(.11,.26*flick,.11);
    gp.position.set(WT(f.x), gyAt(f.x,f.y), WT(f.y));
  }
  sweepPool(FIRE3);
}
/* Build ghost + layout rings + defense coverage, in-scene. */
const ghostTile = new THREE.Mesh(new THREE.BoxGeometry(1,.05,1), new THREE.MeshBasicMaterial({ color:0xf2cc6b, transparent:true, opacity:.4 }));
ghostTile.visible = false;
S3.add(ghostTile);
const pickRing = new THREE.Mesh(new THREE.RingGeometry(.36,.44,24), new THREE.MeshBasicMaterial({ color:0xf2cc6b, transparent:true, opacity:.9, side:THREE.DoubleSide }));
pickRing.rotation.x = -PI/2; pickRing.visible = false;
S3.add(pickRing);
const moveRing = pickRing.clone();
moveRing.material = pickRing.material.clone();
moveRing.material.color.set(0x7fc4e8);
S3.add(moveRing);
const COV3 = new THREE.Group();
S3.add(COV3);
const covPool = new Map();
const draftDefenseGhost=new THREE.Group();
const draftGhostMaterial=new THREE.MeshBasicMaterial({color:0xf2cc6b,transparent:true,opacity:.53,depthWrite:false});
const draftTower=new THREE.Group(),draftSentry=new THREE.Group();
function draftBox(parent,w,h,d,x,y,z){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),draftGhostMaterial);
  mesh.position.set(x,y,z);parent.add(mesh);
}
for(const x of [-.3,.3])for(const z of [-.3,.3])draftBox(draftTower,.105,1.45,.105,x,.725,z);
draftBox(draftTower,.85,.13,.85,0,1.43,0);
draftBox(draftTower,.85,.12,.85,0,1.88,0);
draftBox(draftSentry,.85,.1,.85,0,.05,0);
for(const x of [-.31,.31])for(const z of [-.31,.31])draftBox(draftSentry,.10,.7,.1,x,.35,z);
draftBox(draftSentry,.83,.13,.83,0,.75,0);
draftDefenseGhost.add(draftTower,draftSentry);
draftDefenseGhost.visible=false;S3.add(draftDefenseGhost);
const draftCoverage=new THREE.Mesh(new THREE.RingGeometry(.975,1,64),new THREE.MeshBasicMaterial({color:0xf2cc6b,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false,depthTest:false}));
draftCoverage.rotation.x=-PI/2;draftCoverage.visible=false;S3.add(draftCoverage);
function updateGhost(){
  const editing = !!state.layoutEdit, building = !!state.buildMode;
  // Coverage rings stay up while the defend dock is open (so the player
  // reads the defensive boundaries as the camp grows), while placing or
  // moving anything, and during a raid defense.
  COV3.visible = !!(showCampProtection || building || editing || state.raidDefense || defenseDockOpen());
  // coverage discs
  const want = new Set();
  if (COV3.visible){
    const staffing=campDefenseStaffing();
    for (const st of structures){
      if (st.kind !== 'tower' && st.kind !== 'sentry') continue;
      want.add(st);
      let disc = covPool.get(st);
      if (!disc){
        disc = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({ color: st.kind === 'tower' ? 0x7fc4e8 : 0xe8b84a, transparent:true, opacity:.1, side:THREE.DoubleSide, depthWrite:false }));
        disc.rotation.x = -Math.PI/2;
        COV3.add(disc);
        covPool.set(st, disc);
      }
      const p=defenseProfile(st), staffed=(staffing.get(st)||0)>0;
      const actualRange=(staffedDefenseProfile(st,staffing.get(st)||0)?.range||p.range)*defenseCondition(st);
      disc.scale.set(actualRange,actualRange,1);
      disc.material.opacity = st===selectedPlacedDefense()? .30:staffed?(showCampProtection ? .26 : .12):.055;
      disc.material.color.set(!staffed?0x9e9e9e:defenseCondition(st) < 1 ? 0xe07859 : st.kind === 'tower' ? 0x7fc4e8 : 0xe8b84a);
      disc.position.set(WT(st.x), gyAt(st.x,st.y)+.06, WT(st.y));
    }
  }
  for (const [st, disc] of covPool) if (!want.has(st)){ COV3.remove(disc); disc.geometry.dispose(); disc.material.dispose(); covPool.delete(st); }
  // layout editor rings
  if (editing && state.layoutEdit.selected != null){
    const st = structures[state.layoutEdit.selected];
    if (st){
      pickRing.visible = true;
      pickRing.position.set(WT(st.x), gyAt(st.x,st.y)+.03, WT(st.y));
    } else pickRing.visible = false;
  } else {const st=selectedPlacedDefense();pickRing.visible=!!st;if(st)pickRing.position.set(WT(st.x),gyAt(st.x,st.y)+.05,WT(st.y));}
  if (editing && state.layoutEdit.selected != null && state.mouseWorld){
    const spot = snapStructureSpot(state.mouseWorld.x, state.mouseWorld.y);
    const reason = layoutSpotOk(spot.x, spot.y, state.layoutEdit.selected);
    if (reason !== state.layoutEdit.reason){
      state.layoutEdit.reason = reason;
      showLayoutBanner(reason);
    }
    moveRing.visible = true;
    moveRing.material.color.set(reason ? 0xe0584a : 0xf2cc6b);
    moveRing.position.set(WT(spot.x), gyAt(spot.x,spot.y)+.04, WT(spot.y));
  } else moveRing.visible = false;
  // A confirmed draft keeps its marker and projected radius visible when
  // the cursor leaves the terrain (including while pressing Confirm).
  const draft=activeDefenseDraft();
  draftDefenseGhost.visible=!!draft;
  draftCoverage.visible=!!draft;
  if(draft){
    const stored=storedDefenseInfo(draft.kind),p=defenseProfile(draft.kind,draft.moving?defenseProfile(draft.moving).level:stored?.level||1);
    const bad=!!defenseDraftIssue(draft),color=bad?0xe0584a:0xf2cc6b;
    draftGhostMaterial.color.set(color);draftCoverage.material.color.set(color);
    draftTower.visible=draft.kind==='tower';draftSentry.visible=draft.kind==='sentry';
    draftTower.scale.y=p.height||1;draftSentry.scale.y=p.height||1;
    const h=gyAt(draft.x,draft.y);
    draftDefenseGhost.position.set(WT(draft.x),h,WT(draft.y));
    const range=p.range*(draft.moving?defenseCondition(draft.moving):stored?.integrity??1);draftCoverage.scale.set(range,range,1);
    draftCoverage.position.set(WT(draft.x),h+.11,WT(draft.y));
  }
  // build placement ghost (also previews gather targets)
  if (!editing && building && (draft||state.mouseWorld)){
    const { x, y } = draft||state.mouseWorld;
    let invalid, gx = x, gz = y;
    if (state.buildMode === 'fell'){
      invalid = !palmAt(x,y);
      gx = Math.floor(x); gz = Math.floor(y);   // snap to the palm's tile
    } else if (state.buildMode === 'rock'){
      invalid = !rockAt(x,y);
    } else if (state.buildMode === 'upgrade'){
      const defense=defenseAt(x,y), p=defenseProfile(defense);
      invalid=!p||p.level>=p.maxLevel||!!missingMaterials(defenseProfile(p.kind,p.level+1).cost,state).length;
      if(defense){gx=defense.x;gz=defense.y;}
    } else if (state.buildMode === 'repair'){
      const defense = damagedDefenseAt(x,y);
      invalid = !defense;
      if (defense){ gx = defense.x; gz = defense.y; }
    } else {
      invalid = draft?!!defenseDraftIssue(draft):!!structurePlacementIssue(Math.round(x),Math.round(y),state.buildMode);
      if(['tower','sentry','granary'].includes(state.buildMode)){gx=Math.round(x);gz=Math.round(y);}
    }
    ghostTile.visible = true;
    ghostTile.material.color.set(invalid ? 0xe0584a : 0xf2cc6b);
    ghostTile.position.set(WT(gx), gyAt(gx,gz)+.04, WT(gz));
  } else ghostTile.visible = false;
}
/* ---- sky: Desert Outpost keyframes anchored to the 24h game clock ---- */
const SKY = [
  [5.0,  0xf4c49a, 0xffd9b8, 0x8a6a50, 0xffb070, .5, .5],
  [6.5,  0xf3dcae, 0xfff0d6, 0xb08a5a, 0xffe2b0, .9, .75],
  [12.5, 0xecd9a8, 0xfff0d6, 0xb08a5a, 0xffe0a8, .82, .55],
  [17.0, 0xf0d7a4, 0xfff0d6, 0xb08a5a, 0xffd9a0, .9, .75],
  [18.75,0xe8a070, 0xffb890, 0x6a5060, 0xff9a55, .6, .5],
  [20.5, 0x1a2342, 0x3a4a7a, 0x1a1a2a, 0x8fa8ff, 0, .3],
  [28.5, 0x1a2342, 0x3a4a7a, 0x1a1a2a, 0x8fa8ff, 0, .3],
  [29.4, 0x5a4a70, 0x7a6a98, 0x2a2030, 0xffb070, 0, .38],
  [29.99,0xf4c49a, 0xffd9b8, 0x8a6a50, 0xffb070, .5, .5]
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function skyAt(){
  const h = state.hour < 5 ? state.hour + 24 : state.hour;
  let i = 0;
  while (i < SKY.length-2 && h >= SKY[i+1][0]) i++;
  const a = SKY[i], b = SKY[i+1], u = clamp((h-a[0])/Math.max(.001, b[0]-a[0]), 0, 1);
  const mix = k => _c1.set(a[k]).lerp(_c2.set(b[k]), u);
  S3.background.copy(mix(1));
  hemi.color.copy(mix(2));
  hemi.groundColor.copy(mix(3));
  sunL.color.copy(mix(4));
  hemi.intensity = a[6] + (b[6]-a[6])*u;
  const vis = clamp((h-5.5)/1.5, 0, 1) * clamp((19.5-h)/1.5, 0, 1);
  sunL.intensity = (a[5] + (b[5]-a[5])*u) * Math.max(0, vis);
  const ang = clamp((h-5.5)/14, 0, 1) * PI;
  sunL.position.set(tgt.x + Math.cos(ang)*22, 4 + Math.sin(ang)*15, tgt.z + 9);
  sunL.target.position.set(tgt.x, 0, tgt.z);
  sunL.target.updateMatrixWorld();
  // Gentle dusk/dawn transitions preserve the original daylight keyframes.
  // Moonlight stays readable through midnight; fires retain their warm glow.
  const night=Math.max(0,Math.min(1,(h-18.5)/2,(30-h)/1.5));
  hemi.color.lerp(_c1.set(0x8fa9df),night);hemi.groundColor.lerp(_c2.set(0x58566f),night);
  hemi.intensity+=(.54-hemi.intensity)*night;
  moonL.intensity=.65*night;moonFill.intensity=.18*night;
}
/* ---- flocks of sheep and goats (Desert Outpost §5.10) ---- */
let animals = [];
const walkable = (x,z) => inMap(x,z) && !kind[x][z] && gtype[x][z] !== 2;
function makeAnimal(goat, r){
  const gp = new THREE.Group();
  const c = goat ? [0x6b4a32,0x2a2018,0xb8a58a][Math.floor(r()*3)] : 0xf1ecdc;
  const body = new THREE.Mesh(gS, M(c));
  body.scale.set(goat?.14:.17, goat?.09:.11, goat?.08:.1); body.position.y = .17; body.castShadow = true;
  const head = new THREE.Mesh(gB, M(0x3a2a1c));
  head.scale.set(.09,.08,.08); head.position.set(goat?.17:.18,.24,0);
  gp.add(body, head);
  for (const s of [-1,1]){
    const l = new THREE.Mesh(gB, M(0x4a3a2c));
    l.scale.set(.05,.1,.05); l.position.set(s*.08,.05,.03);
    gp.add(l);
    const l2 = l.clone(); l2.position.z = -.03;
    gp.add(l2);
  }
  if (goat) for (const s of [-1,1]){
    const horn = new THREE.Mesh(gB, M(0xd8c8a0));
    horn.scale.set(.02,.07,.02); horn.position.set(.15,.3,s*.03); horn.rotation.z = .4;
    gp.add(horn);
  }
  gp.userData.head = head;
  gp.userData.hx = goat?.17:.18;
  return gp;
}
function findWalk(cx,cz){
  cx = Math.round(cx); cz = Math.round(cz);   // camps may stand on fractional sites
  for (let rr=0;rr<8;rr++)
    for (let i=-rr;i<=rr;i++) for (let j=-rr;j<=rr;j++)
      if (Math.max(Math.abs(i),Math.abs(j)) === rr && walkable(cx+i,cz+j)) return [cx+i,cz+j];
  return [cx,cz];
}
function spawnFlocks(){
  for (const a of animals) FL3.remove(a.m);
  animals = [];
  if (!pens.length) return;
  const r = srand(seed*13+5);
  for (let f=0;f<4;f++){
    const pen = pens[f % pens.length];
    const [cx,cz] = findWalk(pen.x0+1, pen.z0 + (pen.sgn < 0 ? -2 : 3));
    const goatFlock = r() < .45, cnt = 5 + Math.floor(r()*4);
    const fl = { x:WT(cx), z:WT(cz), tx:WT(cx), tz:WT(cz), st:'rest', tmr:Math.random()*3,
      next:6+Math.random()*10, last:0, drinkAt:8+Math.random()*8, pen };
    for (let i=0;i<cnt;i++){
      const gt = goatFlock ? r() < .8 : r() < .15;
      const m = makeAnimal(gt, r);
      m.position.set(fl.x + (r()-.5)*1.4, GROUND_Y, fl.z + (r()-.5)*1.4);
      FL3.add(m);
      animals.push({ m, fl, head:m.userData.head, hx:m.userData.hx, hd:0, lie:0, slot:i,
        gz:r(), ox:(r()-.5)*1.6, oz:(r()-.5)*1.6, sp:.25+r()*.15, ph:r()*6 });
    }
  }
}
const HOME = new Set(['tohome','enter','sleep','leave']);
const slotPos = (pen,i) => [WT(pen.x0+1) + ((i%4)-1.5)*.55, WT(pen.z0+.5) - pen.sgn*(((i>>2)&1)*.6-.3)];
function moveFlocks(dt, t){
  const seen = new Set();
  const night = state.hour >= 20.5 || state.hour < 5 || raiders.length > 0;
  const day = state.day;
  for (const a of animals){
    const fl = a.fl, pen = fl.pen;
    if (!seen.has(fl)){
      seen.add(fl); fl.tmr -= dt;
      if (pen && night && !HOME.has(fl.st)){ fl.st = 'tohome'; fl.tx = WT(pen.x0+1); fl.tz = WT(pen.z0 + (pen.sgn < 0 ? -.6 : 2.6)); }
      else if (pen && !night && fl.st === 'sleep'){ fl.st = 'leave'; fl.tx = WT(pen.x0+1); fl.tz = WT(pen.z0 + (pen.sgn < 0 ? -.6 : 2.6)); }
      if (!night && !HOME.has(fl.st) && fl.st !== 'water' && fl.st !== 'drink' && fl.last < day && state.hour >= fl.drinkAt && state.hour < 18){
        let best = null, bd = 1e9;
        for (const [sx,sz] of shore){
          if (!walkable(sx,sz)) continue;
          const d = (WT(sx)-fl.x)**2 + (WT(sz)-fl.z)**2;
          if (d < bd){ bd = d; best = [WT(sx), WT(sz)]; }
        }
        if (best){ fl.st = 'water'; fl.tx = best[0]; fl.tz = best[1]; }
        else fl.last = day;
      }
      const dx = fl.tx-fl.x, dz = fl.tz-fl.z, d = Math.hypot(dx,dz);
      const wk = (x,z) => walkable(x,z) || (HOME.has(fl.st) && inMap(x,z) && kind[x][z] === K_PEN);
      const go = sp => {
        const nx = fl.x + dx/d*sp*dt, nz = fl.z + dz/d*sp*dt;
        if (wk(cellOf(nx), cellOf(nz)) && !cliffBetween(fl.x,fl.z,nx,nz)){ fl.x = nx; fl.z = nz; }
        else if (HOME.has(fl.st) && pen){
          fl.st = night ? 'sleep' : 'rest';
          fl.x = WT(pen.x0+1); fl.z = WT(pen.z0+.5) - pen.sgn*.4;
          fl.tx = fl.x; fl.tz = fl.z;
        } else {
          fl.tx = fl.x; fl.tz = fl.z;
          if (fl.st === 'water'){ fl.st = 'rest'; fl.last = day; }
        }
      };
      if (fl.st === 'tohome'){ if (d < .35){ fl.st = 'enter'; fl.tx = WT(pen.x0+1); fl.tz = WT(pen.z0+.5) - pen.sgn*.4; } else go(.5); }
      else if (fl.st === 'enter'){ if (d < .3) fl.st = 'sleep'; else go(.4); }
      else if (fl.st === 'sleep'){ }
      else if (fl.st === 'leave'){ if (d < .35){ fl.st = 'rest'; fl.tmr = 1; fl.next = 8+Math.random()*10; } else go(.5); }
      else if (fl.st === 'water'){ if (d < .4){ fl.st = 'drink'; fl.tmr = 6+Math.random()*3; } else go(.5); }
      else if (fl.st === 'drink'){ if (fl.tmr <= 0){ fl.st = 'rest'; fl.last = day; fl.tmr = 1; } }
      else if (fl.st === 'stop'){ if (fl.tmr <= 0){ fl.st = 'rest'; fl.tmr = .5; fl.next = 8+Math.random()*10; } }
      else if (fl.st === 'rest'){
        if (fl.tmr <= 0){
          for (let k=0;k<12;k++){
            const an = Math.random()*PI*2, dd = 2+Math.random()*3;
            const nx = fl.x + Math.cos(an)*dd, nz = fl.z + Math.sin(an)*dd;
            if (walkable(cellOf(nx), cellOf(nz))){ fl.tx = nx; fl.tz = nz; fl.st = 'move'; break; }
          }
          if (fl.st === 'rest') fl.tmr = 2;
        }
      } else {
        fl.next -= dt;
        if (d < .3){ fl.st = 'rest'; fl.tmr = 2+Math.random()*4; }
        else if (fl.next <= 0){ fl.st = 'stop'; fl.tmr = 3+Math.random()*4; }
        else go(.3);
      }
    }
    const sleeping = fl.st === 'sleep';
    const still = fl.st === 'stop' || fl.st === 'drink' || sleeping;
    const p = a.m.position;
    const sl = sleeping && pen ? slotPos(pen, a.slot) : null;
    const tight = HOME.has(fl.st) ? .3 : 1;
    const gx = sl ? sl[0] : fl.x + a.ox*tight + Math.sin(t*.4+a.ph)*.25*tight;
    const gz = sl ? sl[1] : fl.z + a.oz*tight + Math.cos(t*.35+a.ph)*.25*tight;
    const dx = gx-p.x, dz = gz-p.z, d = Math.hypot(dx,dz);
    const sp = still && !sleeping ? .04 : a.sp;
    if (d > .05){
      const k = Math.min(sp*dt, d)/d;
      const nx = p.x + dx*k, nz = p.z + dz*k;
      if ((walkable(cellOf(nx),cellOf(nz)) || (HOME.has(fl.st) && inMap(cellOf(nx),cellOf(nz)) && kind[cellOf(nx)][cellOf(nz)] === K_PEN)) && !cliffBetween(p.x,p.z,nx,nz)){
        p.x = nx; p.z = nz;
        if (!still || sleeping) a.m.rotation.y = Math.atan2(-dz,dx);
      }
    }
    a.lie += ((sleeping && d < .12 ? 1 : 0) - a.lie) * Math.min(1, dt*2);
    a.m.scale.y = 1*(1 - .4*a.lie + (a.lie > .5 ? Math.sin(t*1.5+a.ph)*.015 : 0));
    const graze = fl.st === 'drink' || (fl.st === 'stop' && a.gz < .6);
    const gaze = fl.st === 'stop' && !graze;
    const ht = a.lie > .5 ? .7 : graze ? 1 : 0;
    a.hd += (ht - a.hd) * Math.min(1, dt*4);
    a.head.position.set(a.hx + .03*a.hd, .24 - .13*a.hd + (gaze?.03:0), 0);
    a.head.rotation.z = -.55*a.hd;
    a.head.rotation.y = gaze ? Math.sin(t*1.6+a.ph)*.6 : 0;
    p.y = gyAtW(p.x,p.z) + (!still && d > .08 ? Math.abs(Math.sin(t*8+a.ph))*.02 : 0);
  }
}
/* Ambient animation: flags sway, smoke rises. */
function animateAmbient(t){
  for (const f of flags) f.g.rotation.y = f.r0 + Math.sin(t*2.2 + f.ph)*.18;
  for(let i=smoke.length-1;i>=0;i--){
    const s=smoke[i];if(!inLiveScene(s.m)){smoke.splice(i,1);continue;}
    const u = (t*.25 + s.ph) % 1;
    const base = s.gp ? s.gp.position.y : s.y;
    s.m.position.y = (s.gp ? s.y : s.y) + u*.9;
    s.m.position.x = (s.gp ? s.gp.position.x : (s.x ?? 0));
    s.m.position.z = (s.gp ? s.gp.position.z : (s.z ?? 0));
    s.m.scale.setScalar(.08 + u*.2);
    s.m.material.opacity = .55*(1-u);
  }
}
/* Master visual update, then screen-space labels on the overlay canvas. */
/* The scene clock every visual animation runs on. It only advances while the
   open field is actually being played, so opening any UI panel (camp, muster,
   report, pause …) holds the world still instead of leaving pillar flames,
   campfires, torch flicker and idle bobbing running behind the dim overlay. */
let animT = 0;
function updateEntities(dt){
  const step = (state.mode === 'playing' && motionMode !== 'off') ? dt : 0;
  animT += step;
  const t = animT;
  skyAt();
  updatePeopleVisuals(t);
  updateGatheringVisuals();
  updateRaiderVisuals(t);
  updateFoeVisuals(t);
  updateStationVisuals(t);
  updatePillar(t);
  updateMannaVisuals(t);
  updateNodeVisuals();
  updateDecorProps(t, dt);
  updateTentFires(t);
  updateGhost();
  moveFlocks(dt, t);
  animateAmbient(t);
  // Moses walks with a v2-style bob and leans into the stride; idle he sways.
  const tm = animT, walking = !!state.player.moving;
  const bobM = walking ? Math.abs(Math.sin(tm*9))*.02 : Math.sin(tm*1.8)*.004;
  mosesG.position.set(WT(state.player.x), gyAt(state.player.x,state.player.y) + bobM, WT(state.player.y));
  mosesG.rotation.y = settledYaw() + PI;
  mosesG.rotation.x = walking ? .05 : 0;
  mosesRing.position.set(WT(state.player.x), gyAt(state.player.x,state.player.y)+.025, WT(state.player.y));
  mosesRing.material.opacity = .38 + Math.sin(tm*2.6)*.16;
  updateTorch(tm, step);
}
/* Highlighted coverage is an informational overlay, not ground geometry.
   Trace each exact detection radius over the terrain in screen coordinates.
   A dark outer stroke and bright inner stroke stay readable at every zoom. */
function defenseCoverageVisual(st,men){
  const profile=defenseProfile(st);if(!profile)return null;
  const integrity=defenseCondition(st),active=men>0&&integrity>0;
  const range=(staffedDefenseProfile(st,men)?.range||profile.range)*integrity;
  return {range,active,color:!active?(integrity<=0?'#ff9a70':'#e1e5e9'):integrity<1?'#ff9a70':st.kind==='tower'?'#82e1ff':'#ffe379',
    dashed:!active,label:!active?(integrity<=0?t('Damaged'):t('Unstaffed')):Math.round(range*10)+' m'};
}
function drawDefenseProtection(){
  const selected=selectedPlacedDefense();
  if(state.mode!=='playing'||(!showCampProtection&&!selected))return;
  const staffing=campDefenseStaffing();
  const posts=structures.filter(st=>defenseProfile(st)&&(showCampProtection||st===selected));
  const labels=[];
  g.save();
  g.lineJoin='round';g.lineCap='round';g.font='700 12px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
  for(const st of posts){
    const visual=defenseCoverageVisual(st,staffing.get(st)||0);
    const p=W2S(st.x,st.y);
    const screenRadius=visual.range*H/Math.max(1,CAM.top-CAM.bottom)+110;
    if(p.x < -screenRadius||p.x > W+screenRadius||p.y < -screenRadius||p.y > H+screenRadius)continue;
    if(visual.range>0){
      g.beginPath();
      for(let i=0;i<=48;i++){
        const a=i/48*Math.PI*2,pt=W2S(st.x+Math.cos(a)*visual.range,st.y+Math.sin(a)*visual.range);
        if(i===0)g.moveTo(pt.x,pt.y);else g.lineTo(pt.x,pt.y);
      }
      g.closePath();
      if(visual.active){g.fillStyle=visual.color;g.globalAlpha=.13;g.fill();g.globalAlpha=1;}
      g.setLineDash(visual.dashed?[6,5]:[]);
      g.strokeStyle='#20160e';g.lineWidth=st===selected?7:5.5;g.stroke();
      g.strokeStyle=visual.color;g.lineWidth=st===selected?3.8:2.8;g.stroke();
      g.setLineDash([]);
    }
    g.beginPath();g.arc(p.x,p.y,4.5,0,Math.PI*2);g.fillStyle='#20160e';g.fill();
    g.beginPath();g.arc(p.x,p.y,2.6,0,Math.PI*2);g.fillStyle=visual.color;g.fill();
    if(p.x>0&&p.x<W&&p.y>0&&p.y<H){
      const width=g.measureText(visual.label).width+10;
      labels.push({x:p.x,y:p.y-24,width,visual,selected:st===selected});
    }
  }
  // Prefer the inspected post and avoid burying a dense camp in overlapping tags.
  labels.sort((a,b)=>Number(b.selected)-Number(a.selected));
  const drawn=[];
  for(const label of labels){
    const {x,y,width,visual}=label;
    if(drawn.some(p=>Math.abs(x-p.x)<(width+p.width)/2+3&&Math.abs(y-p.y)<20))continue;
    drawn.push(label);
    g.fillStyle='rgba(27,18,12,.94)';g.fillRect(x-width/2,y-9,width,18);
    g.strokeStyle=visual.color;g.lineWidth=1;g.strokeRect(x-width/2,y-9,width,18);
    g.fillStyle=visual.color;g.fillText(visual.label,x,y);
  }
  g.restore();
}
/* Overlay labels projected from the 3D camera. */
/* Single source for outstanding site markers and the inspection legend.
   The modern repair ledger replaces a stale last-raid list after repairs. */
function campDamageMarkers(){
  const damage=state.lastRaidReceipt?.damage;
  const pending=typeof campRepairMarkers==='function'?campRepairMarkers():[];
  const historic=state.inspectRaidDamage&&damage?.camp?.x===CAMP.x&&damage.camp.y===CAMP.y&&(state.trial||typeof campRepairMarkers!=='function')?(damage.markers||[]):[];
  return [...pending,...historic.filter(m=>!pending.some(p=>Math.abs(p.x-m.x)<.01&&Math.abs(p.y-m.y)<.01))];
}
/* Merge nearby projected sites. A small badge represents a cluster rather
   than stacking many large, overlapping labels at the same screen position. */
function clusterCampDamage(points,radius=38){
  const groups=[];
  for(const p of points){
    let nearest=null,best=radius*radius;
    for(const c of groups){
      const d=(c.x-p.x)**2+(c.y-p.y)**2;
      if(d<best){nearest=c;best=d;}
    }
    if(!nearest){nearest={x:p.x,y:p.y,count:0,destroyed:0,damaged:0,burning:0};groups.push(nearest);}
    const n=nearest.count;nearest.x=(nearest.x*n+p.x)/(n+1);nearest.y=(nearest.y*n+p.y)/(n+1);nearest.count++;
    if(p.kind==='destroyed')nearest.destroyed++;else if(p.kind==='burning')nearest.burning++;else nearest.damaged++;
  }
  return groups;
}
function drawCampDamageMarkers(){
  // Do not clutter ordinary journeys with past damage; inspection is opt-in.
  if(!state.inspectRaidDamage)return;
  const markers=campDamageMarkers();
  const points=[];
  for(const m of markers){
    const p=W2S(m.x,m.y);if(p.x<15||p.x>W-15||p.y<16||p.y>H-16||p.z<-1||p.z>1)continue;
    points.push({x:p.x,y:p.y-6,kind:m.kind});
  }
  if(!points.length)return;
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='700 10px system-ui,sans-serif';
  for(const c of clusterCampDamage(points)){
    const mixed=Number(c.destroyed>0)+Number(c.damaged>0)+Number(c.burning>0)>1;
    const color=c.destroyed?'#ff9b80':c.burning?'#ffad65':'#f2cc6b';
    const symbol=c.destroyed?'×':c.burning?'!':'◆';
    const text=c.count===1?symbol:symbol+' '+c.count;
    const w=c.count===1?15:Math.ceil(g.measureText(text).width)+10,h=16,x=c.x-w/2,y=c.y-h/2;
    g.globalAlpha=.94;
    g.fillStyle='rgba(33,22,15,.86)';g.fillRect(x,y,w,h);
    g.strokeStyle=color;g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1,h-1);
    if(mixed){g.fillStyle='#f2cc6b';g.fillRect(x+w-3,y+2,2,h-4);}
    g.fillStyle=color;g.fillText(text,c.x,c.y+.5);
  }
  g.restore();
}
function drawLabels(){
  const ts = performance.now()/1000;
  // The central site's name follows its chronological visual phase.
  if (tabLabel){
    const p = W2S(tabLabel.tx, tabLabel.ty);
    if (p.x > -80 && p.x < W+80 && p.y > -40 && p.y < H+40){
      g.font = '700 10px Cinzel, Georgia, serif';
      const label = t(tabLabel.text);
      const width = Math.max(92,g.measureText(label).width+12);
      g.fillStyle = 'rgba(20,12,7,.78)';
      g.fillRect(p.x-width/2, p.y-62, width, 14);
      g.fillStyle = '#f2cc6b';
      g.textAlign = 'center';
      g.fillText(label, p.x, p.y-52);
    }
  }
  // Station name labels.
  g.font = '600 10.5px Cinzel, Georgia, serif';
  g.textAlign = 'center';
  for (let i=0;i<STATIONS.length;i++){
    const s = STATIONS[i];
    if(s.prologue || (state.trial&&i>=8))continue;
    const p = W2S(s.x, s.y);
    if (p.x < -120 || p.x > W+120 || p.y < -60 || p.y > H+40) continue;
    const active = currentStation() === s, visited = state.visited.has(i);
    if (!active && !visited) continue;
    const nm = t(s.name);
    const w = g.measureText(nm).width + 14;
    g.fillStyle = 'rgba(20,12,7,.72)';
    g.fillRect(p.x-w/2, p.y-56, w, 14);
    g.strokeStyle = active ? '#e8b84a' : 'rgba(232,184,74,.24)';
    g.lineWidth = 1;
    g.strokeRect(p.x-w/2, p.y-56, w, 14);
    g.fillStyle = visited ? '#9dbb74' : active ? '#f6e9d0' : '#cbb894';
    g.fillText(nm, p.x, p.y-46);
    if (visited){
      g.fillStyle = '#9dbb74';
      g.beginPath(); g.arc(p.x+w/2-5, p.y-49, 2.4, 0, 6.28); g.fill();
    }
  }
  // Gathering node counters.
  g.font = '700 9px Georgia, serif';
  for (const n of (state.trial?woodNodes:woodNodes.filter(n=>n.wood>0).slice(0,1))){
    if (n.wood <= 0) continue;
    const p = W2S(n.x, n.y);
    if (p.x < -40 || p.x > W+40 || p.y < -30 || p.y > H+30) continue;
    g.fillStyle = 'rgba(20,12,7,.65)';
    g.fillRect(p.x-17, p.y-52, 34, 11);
    g.fillStyle = '#c99a5a';
    g.fillText(`${state.trial?n.wood:(state.campSupply?.wood??n.wood)} ${t('wood')}`, p.x, p.y-44);
  }
  for (const n of (state.trial?rockNodes:rockNodes.filter(n=>n.stone>0).slice(0,1))){
    if (n.stone <= 0) continue;
    const p = W2S(n.x, n.y);
    if (p.x < -40 || p.x > W+40 || p.y < -30 || p.y > H+30) continue;
    g.fillStyle = 'rgba(20,12,7,.65)';
    g.fillRect(p.x-19, p.y-40, 38, 11);
    g.fillStyle = '#cbb8a0';
    g.fillText(`${state.trial?n.stone:(state.campSupply?.stone??n.stone)} ${t('stone')}`, p.x, p.y-32);
  }
  // Foe camps: warning ring and name.
  for (const c of foeCamps){
    if(!placementGroundSafe(c.x,c.y,.9))continue;
    const foe = FOES[c.id];
    if (!foe) continue;
    const p = W2S(c.x, c.y);
    if (p.x < -90 || p.x > W+90 || p.y < -70 || p.y > H+50) continue;
    const pulse = 0.5 + 0.5*Math.sin(ts*3 + c.phase);
    g.strokeStyle = `rgba(224,88,74,${0.35+0.35*pulse})`;
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(p.x, p.y+2, 26+4*pulse, 11+2*pulse, 0, 0, PI*2); g.stroke();
    g.fillStyle = 'rgba(20,10,8,.75)';
    g.fillRect(p.x-52, p.y-56, 104, 13);
    g.fillStyle = '#ff9a86';
    g.font = '700 9.5px Georgia, serif';
    g.fillText(t(foe.name).toUpperCase(), p.x, p.y-47);
  }
  // Compact, clustered marks only; no per-site circles or words.
  drawCampDamageMarkers();
  // Raider markers: alert ring, exclamation, health bar.
  for (const r of raiders){
    const p = W2S(r.x, r.y);
    if (p.x < -40 || p.x > W+40 || p.y < -60 || p.y > H+40) continue;
    const pulse = 0.55 + 0.45*Math.sin(ts*6 + (r.phase || 0));
    g.strokeStyle = `rgba(224,88,74,${0.45+0.35*pulse})`;
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(p.x, p.y+1, 11, 5, 0, 0, PI*2); g.stroke();
    g.fillStyle = '#e0584a';
    g.beginPath();
    g.moveTo(p.x, p.y-42); g.lineTo(p.x+6, p.y-35); g.lineTo(p.x, p.y-28); g.lineTo(p.x-6, p.y-35);
    g.closePath(); g.fill();
    g.fillStyle = '#fff6ef';
    g.font = '700 9px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('!', p.x, p.y-31);
    const w = 18, hpk = clamp(r.hp/(r.maxHp||100), 0, 1);
    g.fillStyle = 'rgba(20,10,8,.8)';
    g.fillRect(p.x-w/2, p.y-24, w, 3);
    g.fillStyle = hpk > 0.5 ? '#e0a24a' : '#e0584a';
    g.fillRect(p.x-w/2, p.y-24, w*hpk, 3);
  }
}
function drawPops(){
  if (!pops.length) return;
  g.textAlign = 'center';
  g.font = '700 13px Georgia, serif';
  for (const p of pops){
    const s = W2S(p.x,p.y);
    const a = Math.min(1,p.t*2.2);
    g.globalAlpha = a;
    g.fillStyle = p.color;
    g.shadowColor = '#000'; g.shadowBlur = 4;
    g.fillText(p.text, s.x, s.y - 28 - (p.max-p.t)*26);
    g.shadowBlur = 0;
  }
  g.globalAlpha = 1;
}

function drawParticles(){
  if (state.reducedMotion) return;
  if (!particles.length) return;
  g.globalCompositeOperation = 'lighter';
  for (const q of particles){
    g.globalAlpha = Math.max(0, q.t*2);
    g.fillStyle = q.color;
    g.beginPath(); g.arc(q.sx,q.sy,1.8,0,6.28); g.fill();
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

/* One full frame: the camera tracks Moses through the 3D world, a queued
   rebuild re-draws every piece from the grids after an edit, then the 2D
   overlay canvas paints screen-space feedback above the scene. */
let stageShown = null;
function draw(dt = 0){
  if(typeof syncJourneyTouchControls==='function')syncJourneyTouchControls();
  if(typeof layoutMobileField==='function')layoutMobileField();
  // The stage menu only lives on the open field; overlays carry their own UI.
  const wantBar = state.mode === 'playing';
  if (stageShown !== wantBar){ stageShown = wantBar; $('stageMenu').style.visibility = wantBar ? 'visible' : 'hidden'; }
  const px = WT(state.player.x), pz = WT(state.player.y);
  const k = dt > 0 ? Math.min(1, dt*5) : 0;
  if (walkCentred()){
    // The pan offset springs back to zero, so Moses sits dead centre.
    camX += -camX*k;
    camY += -camY*k;
  }
  tgt.x += (px + camX - tgt.x)*k;
  tgt.z += (pz + camY - tgt.z)*k;
  const bounds = sceneViewBounds();
  tgt.x = clamp(tgt.x, bounds.minX, bounds.maxX);
  tgt.z = clamp(tgt.z, bounds.minZ, bounds.maxZ);
  // Acknowledging instructions / erection, loading an older journey, or
  // entering/leaving a challenge can change the sanctuary without touching
  // terrain or structures. Rebuild camp props once for each stage change.
  if (gridDirty || builtSanctuaryStage !== sanctuaryVisualStage()){
    const stage=sanctuaryVisualStage();
    gridDirty = false; syncGrid();
    if(stage==='raised'&&builtSanctuaryStage!=='raised'){
      const x=Math.floor(state.player.x),y=Math.floor(state.player.y);
      if(inMap(x,y)&&kind[x][y]===K_TAB){
        if(typeof cancelJourneyRoute==='function')cancelJourneyRoute();
        placePlayerAtCamp();
      }
    }
    build();
  }
  updateEntities(state.mode === 'playing' && !campPlanningPaused() ? dt : 0);
  cam3(dt);
  R3.render(S3, CAM);
  g.setTransform(DPR,0,0,DPR,0,0);
  g.clearRect(0,0,W,H);
  const tNow = animT;
  drawFx(tNow);
  drawTutorialHint(tNow);
  drawFlights();
  drawLabels();
  if(typeof drawJourneyDestination==='function')drawJourneyDestination();
  drawGatheringLabels();
  drawDefenseProtection();
  if (state.buildMode === 'repair' && !showCampProtection && state.mode === 'playing'){
    g.save();
    g.font = 'bold 11px Georgia, serif'; g.textAlign = 'center';
    for (const st of structures){
      if (!CAMP_DEFENSE_RANGE[st.kind] || defenseCondition(st) >= 1) continue;
      const p = W2S(st.x,st.y);
      g.fillStyle = '#29180e'; g.fillRect(p.x-18,p.y-21,36,15);
      g.fillStyle = '#ffc5a3'; g.fillText(`${Math.round(defenseCondition(st)*100)}%`,p.x,p.y-10);
    }
    g.restore();
  }
  drawPops();
  drawParticles();
  if (state.mode === 'menu' || state.mode === 'station' || state.mode === 'market' || state.mode === 'map' || state.mode === 'paused' || state.mode === 'about' || state.mode === 'credits' || state.mode === 'camp' || state.mode === 'report' || state.mode === 'event' || state.mode === 'story-chronicle' || state.mode === 'raid' || state.mode === 'end'){
    g.fillStyle = 'rgba(14,9,5,.30)';
    g.fillRect(0,0,W,H);
  }
  updateRaidIndicator();
}

