/* ------------------------------- draw -------------------------------- */


/* ── Detailed isometric tile textures (inspired by structures.js) ── */

function tileHash2(x, y, seed){
  let n = (x * 374761393 + y * 668265263 + seed * 69069) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
function valueNoise(x, y, size, grid, seed){
  // Seamlessly wrapping value noise, so a texture meets its own edge.
  const fx = x/size*grid, fy = y/size*grid;
  const xi = Math.floor(fx), yi = Math.floor(fy);
  const tx = fx-xi, ty = fy-yi;
  const u = tx*tx*(3-2*tx), v = ty*ty*(3-2*ty);
  const h = (a,b) => tileHash2(((a%grid)+grid)%grid, ((b%grid)+grid)%grid, seed);
  const a = h(xi,yi), b = h(xi+1,yi), c = h(xi,yi+1), d = h(xi+1,yi+1);
  return (a*(1-u)+b*u)*(1-v) + (c*(1-u)+d*u)*v;
}

/* ------------------------------------------------------------------ *
 * The Desert Outpost build() pipeline (Migration Guide §4).
 * After every edit the whole scene of pieces is rebuilt from the grids:
 * tent WFC -> merge large tents -> camp graph -> grammar -> tents/fires/
 * folds -> sentry walls -> tower WFC -> towers/bridges -> Tabernacle ->
 * pens -> dressing -> dunes -> footings. Nothing is stored in the meshes.
 * ------------------------------------------------------------------ */
const PI = Math.PI;
const WOOD = 0x6a4628, WOOD2 = 0x8a6a40;
/* Lifetimes: procedural groups reuse the same primitives and palette.
   Only resources allocated by a newly created visual group are owned by
   that group. Asynchronously mounted model clones remain cache-owned. */
const sharedSceneResources = new WeakSet(), transientSceneResources = new WeakMap();
function sharedSceneResource(resource){sharedSceneResources.add(resource);return resource;}
function trackTransientScene(group){
  const owned=new Set();
  const add=resource=>{if(resource&&typeof resource.dispose==='function'&&!sharedSceneResources.has(resource))owned.add(resource);};
  group.traverse(object=>{
    if(!object.isSprite)add(object.geometry); // Sprite geometry is shared by Three.js.
    if(Array.isArray(object.material))object.material.forEach(add);else add(object.material);
  });
  transientSceneResources.set(group,owned);
  return group;
}
function releaseTransientScene(group){
  const owned=transientSceneResources.get(group);
  if(!owned)return;
  transientSceneResources.delete(group);
  for(const resource of owned)resource.dispose();
}
function inLiveScene(object){
  for(let node=object;node;node=node.parent)if(node===S3)return true;
  return false;
}
const mats = {}, M = c => mats[c] || (mats[c] = sharedSceneResource(new THREE.MeshStandardMaterial({ color:c, roughness:.9, flatShading:true })));
const glow = {}, MG = c => glow[c] || (glow[c] = sharedSceneResource(new THREE.MeshStandardMaterial({ color:c, emissive:c, emissiveIntensity:.9 })));
const gB = sharedSceneResource(new THREE.BoxGeometry(1,1,1)), gP = sharedSceneResource(new THREE.ConeGeometry(.8,.75,4)), gC = sharedSceneResource(new THREE.CylinderGeometry(1,1,1,8)), gS = sharedSceneResource(new THREE.SphereGeometry(1,12,6)), gCone = sharedSceneResource(new THREE.ConeGeometry(1,1,14));
const GR3 = new THREE.Group(), T3 = new THREE.Group(), FL3 = new THREE.Group(), RG3 = new THREE.Group();
S3.add(GR3, T3, FL3, RG3);
const hemi = new THREE.HemisphereLight(0xfff0d6, 0xb08a5a, .8); S3.add(hemi);
const moonL = new THREE.DirectionalLight(0xadc6ff, 0); moonL.position.set(-12,16,-8); S3.add(moonL);
// Match the tactical night palette: cool overhead moonlight and a softer
// opposite-side bounce, without adding costly shadow maps.
const moonFill = new THREE.DirectionalLight(0x9eb7e7, 0); moonFill.position.set(19,10,14); S3.add(moonFill);
const sunL = new THREE.DirectionalLight(0xffe2b0, .95); sunL.castShadow = true; sunL.shadow.mapSize.set(2048,2048);
Object.assign(sunL.shadow.camera, { left:-26, right:26, top:26, bottom:-26, near:1, far:120 });
S3.add(sunL); S3.add(sunL.target);
let FD = [];

/* Every part sits on the height of the tile under it (Desert Outpost §10i). */
const yo = (x,z) => { const a = cellOf(x), b = cellOf(z); return inMap(a,b) && TH[a][b] !== undefined ? TH[a][b] - GROUND_Y : 0; };
function box(geo, w, h, dd, c, x, y, z, ry=0, rx=0, rz=0, m){
  const o = new THREE.Mesh(geo, m || M(c));
  o.scale.set(w, h, dd);
  o.position.set(x, y + yo(x,z), z);
  o.rotation.order = 'YXZ';
  o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true;
  T3.add(o);
  return o;
}

/* ---- one blended ground mesh with cliffs and a sand skirt (Guide §5.9) -- */
/* ---- the fine ground field (Desert Outpost §4) ------------------------
   One blended vertex-coloured heightfield at 6 samples a tile. Cliff and
   massif tiles (ter >= 2, incl. the Sinai massif) pass through a blurred
   mask and a steep smoothstep, so cliffs have rounded corners and the
   mountains rise as real multi-tile landforms. Vertex colour blends the
   tile palette with sandstone on steep slopes, ambient shade in concave
   feet and lighter convex lips; a fragment pass adds sand ripples on flat
   ground and eroded strata on the rock faces. */
const MS_S6 = 6, M_PHI = t => 1/(1 + Math.exp(-1.702*t)), MS_SIG = .42;
const smstep = (a,b,x) => { const u = Math.max(0, Math.min(1, (x-a)/(b-a))); return u*u*(3-2*u); };
const _hx = h => [(h>>16&255)/255, (h>>8&255)/255, (h&255)/255];
const RK_SAND = [0xd2b27a,0xc2975e,0xb88e58,0xa87a4c,0xc9a76e].map(_hx);
const RK_GRAN = [0xa293a6,0x94849a,0x837389,0x77697d,0x8d7f93].map(_hx);
const TERRAIN_TONES = [0xe6c590,0xdfbb84,0xe9ca98], TERRAIN_GREENS = [0x8fbf5f,0x84b455], TERRAIN_BLUES = [0x4a9ab8,0x5aa6c2];
function groundTileColour(gt,level,isSinai,hash,k=0,ramp=false){
  const colour=new THREE.Color(k===K_TAB?0xf0dcae:k===K_PEN?0xd8c08a:
    gt===2?TERRAIN_BLUES[hash<.5?0:1]:gt===1?TERRAIN_GREENS[hash<.5?0:1]:TERRAIN_TONES[Math.min(2,Math.floor(hash*3))]);
  if(gt!==2){
    if(isSinai){
      if(level>=3)colour.setHex(0x8d7f93);
      else colour.lerp(new THREE.Color(0xc9a76e),.6);
      if(ramp)colour.lerp(new THREE.Color(0xe8d5a8),.3);
    }else if(level)colour.lerp(new THREE.Color(0xc4a470),Math.min(1,.14*level));
  }
  return colour;
}
/* Material texture is real mipmapped UV data on every terrain mesh, not
   just fragment noise. Sparse horizon vertices therefore cannot wash out the
   ripples, and shader variants/performance mode still have ground detail.
   One small repeat texture is shared over every streamed window. */
const TERRAIN_TEXTURE_PERIOD = 8;
let sharedGroundTexture = null;
function terrainTexturePixels(size=256){
  const pixels=new Uint8Array(size*size*4);
  const tau=Math.PI*2;
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const u=x/size,v=z/size;
    // Integer wave counts and wrapping value-noise make all four edges tile.
    const warp=(valueNoise(x,z,size,5,19)-.5)*3.8 + (valueNoise(x,z,size,11,23)-.5)*.9;
    const wave=.5+.5*Math.sin(tau*(16*u+10*v)+warp);
    const fine=.5+.5*Math.sin(tau*(29*u+17*v)+warp*.65);
    const shade=valueNoise(x,z,size,6,31);
    const grain=tileHash2(x,z,43);
    const lum=Math.max(0,Math.min(255,Math.round(255*(.69+.19*Math.pow(wave,1.7)+.045*fine+.06*shade+.025*grain))));
    const i=(z*size+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=lum;pixels[i+3]=255;
  }
  return pixels;
}
function groundDetailTexture(){
  if(sharedGroundTexture)return sharedGroundTexture;
  const size=256;
  const texture=new THREE.DataTexture(terrainTexturePixels(size),size,size,THREE.RGBAFormat);
  texture.name='Manna seamless terrain detail';
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=Math.min(8,typeof R3!=='undefined' ? R3.capabilities?.getMaxAnisotropy?.()||1 : 1);
  texture.needsUpdate=true;
  return sharedGroundTexture=texture;
}
function terrainGroundUVs(positions){
  const uvs=new Float32Array(positions.length/3*2);
  const originX=absTileX(N/2),originZ=absTileY(N/2);
  for(let i=0,j=0;i<positions.length;i+=3,j+=2){
    uvs[j]=(positions[i]+originX)/TERRAIN_TEXTURE_PERIOD;
    uvs[j+1]=(positions[i+2]+originZ)/TERRAIN_TEXTURE_PERIOD;
  }
  return uvs;
}
/* The sixteen outer chunks give the viewer's five-by-five vista without
   creating extra simulation entities, pathfinding cells or saved positions.
   They share the world's absolute biome and height lookup, use 2 samples
   per tile (1 on low-performance devices), and never cast expensive shadows. */
function buildSceneHorizon(innerSample,mat,innerRim){
  const stepSamples = perfActive || (typeof W !== "undefined" && W <= 900) ? 1 : 2, span=GSIZE*stepSamples, side=span+1;
  const cached=new Map();
  const maxLocal=GRID_N*GSIZE-1;
  function centre(x,z){
    x=clamp(x,-windowGX*GSIZE,maxLocal-windowGX*GSIZE);
    z=clamp(z,-windowGZ*GSIZE,maxLocal-windowGZ*GSIZE);
    const key=x+','+z;
    if(cached.has(key))return cached.get(key);
    const ch=geoCharAt(absTileX(x),absTileY(z));
    const wet=inMap(x,z)?gtype[x][z]===2:geoIsWater(ch);
    const lv=inMap(x,z)?ter[x][z]:tileTerrainLevel(x,z);
    const isS=sinaiLevel(x,z)>0;
    const h=wet?GROUND_Y-.06:GROUND_Y+lv*(isS?SINAI.lvh:LV);
    const gt=wet?2:inMap(x,z)?gtype[x][z]:(ch==="G"||ch==="O"?1:0);
    const col=groundTileColour(gt,lv,isS,whash(x+3,z+9));
    const value={h,r:col.r,g:col.g,b:col.b};
    cached.set(key,value);return value;
  }
  function sample(x,z){
    const u=x-.5,v=z-.5,a=Math.floor(u),b=Math.floor(v);
    const fu=smstep(0,1,u-a),fv=smstep(0,1,v-b);
    const out={h:0,r:0,g:0,b:0};
    for(const [i,j,w] of [[a,b,(1-fu)*(1-fv)],[a+1,b,fu*(1-fv)],[a,b+1,(1-fu)*fv],[a+1,b+1,fu*fv]]){
      const q=centre(i,j);
      out.h+=q.h*w;out.r+=q.r*w;out.g+=q.g*w;out.b+=q.b*w;
    }
    // Match the active high-detail terrain exactly along the shared rim;
    // blend over two tiles to avoid a sudden ridge at the transition.
    const d=Math.max(0,-x,-z,x-N,z-N);
    if(d<2){
      const bx=clamp(x,0,N),bz=clamp(z,0,N),h=innerSample(bx-N/2,bz-N/2),t=smstep(0,2,d);
      out.h=h+(out.h-h)*t;
      const rim=innerRim?.(bx,bz);
      if(rim)for(const [key,i] of [["r",0],["g",1],["b",2]])out[key]=rim.colour[i]+(out[key]-rim.colour[i])*t;
    }
    return out;
  }
  const regions=sceneOuterRegions();
  if(!regions.length)return;
  for(const {gx,gz} of regions){
    const x0=(gx-windowGX)*GSIZE,z0=(gz-windowGZ)*GSIZE;
    const pos=new Float32Array(side*side*3),col=new Float32Array(side*side*3);
    for(let iz=0;iz<side;iz++)for(let ix=0;ix<side;ix++){
      const x=x0+ix/stepSamples,z=z0+iz/stepSamples,q=sample(x,z),i=(iz*side+ix)*3;
      pos[i]=x-N/2;pos[i+1]=q.h;pos[i+2]=z-N/2;
      col[i]=q.r;col[i+1]=q.g;col[i+2]=q.b;
    }
    const idx=new Uint16Array(span*span*6);let i=0;
    for(let z=0;z<span;z++)for(let x=0;x<span;x++){
      const a=z*side+x,b=a+1,c=a+side,d=c+1;
      idx[i++]=a;idx[i++]=c;idx[i++]=b;idx[i++]=b;idx[i++]=c;idx[i++]=d;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(terrainGroundUVs(pos),2));
    geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeVertexNormals();
    // Match normals along the ring boundary too; a different tessellation
    // must not introduce a stripe under the same sunlight or rock shader.
    if(innerRim){
      const normals=geo.attributes.normal;
      for(let iz=0;iz<side;iz++)for(let ix=0;ix<side;ix++){
        const x=x0+ix/stepSamples,z=z0+iz/stepSamples,d=Math.max(0,-x,-z,x-N,z-N);
        if(d>=2)continue;
        const rim=innerRim(clamp(x,0,N),clamp(z,0,N));if(!rim)continue;
        const i=iz*side+ix,t=smstep(0,2,d),a=normals.array,k=i*3;
        const nx=rim.normal[0]+(a[k]-rim.normal[0])*t,ny=rim.normal[1]+(a[k+1]-rim.normal[1])*t,nz=rim.normal[2]+(a[k+2]-rim.normal[2])*t,l=Math.hypot(nx,ny,nz)||1;
        normals.setXYZ(i,nx/l,ny/l,nz/l);
      }
    }
    const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;mesh.userData.sceneHorizon=true;
    mesh.userData.region={gx,gz};GR3.add(mesh);
    // Intentionally not part of groundMeshes raycasts. Walking reaches the
    // edge of the active window and streams these regions in when allowed.
  }
}
/* Coarser render indices reuse exact full-resolution positions, normals,
   UVs and vertex colours. Full boundary vertices remain connected so
   adjacent chunks and horizon seams do not crack. Picking uses full indices. */
function terrainLowDetailIndices(segments){
  if(!Number.isInteger(segments)||segments<2||segments%2)throw new RangeError('Even terrain segment count required');
  const side=segments+1,idx=[],v=(x,z)=>z*side+x;
  for(let z=0;z<segments;z+=2)for(let x=0;x<segments;x+=2){
    const a=v(x,z),b=v(x+2,z),c=v(x,z+2),d=v(x+2,z+2);
    if(x!==0&&z!==0&&x+2!==segments&&z+2!==segments){idx.push(a,c,b,b,c,d);continue}
    const rim=[a];if(x===0)rim.push(v(x,z+1));rim.push(c);
    if(z+2===segments)rim.push(v(x+1,z+2));rim.push(d);
    if(x+2===segments)rim.push(v(x+2,z+1));rim.push(b);
    if(z===0)rim.push(v(x+1,z));
    const centre=v(x+1,z+1);
    for(let i=0;i<rim.length;i++)idx.push(centre,rim[i],rim[(i+1)%rim.length]);
  }
  return new Uint32Array(idx);
}
const terrainLowUniform={value:0};
function applyTerrainDetail(low){
  terrainLowUniform.value=low?1:0;
  for(const mesh of groundMeshes){
    const alternate=mesh.userData.mannaLowMesh;
    if(alternate){mesh.visible=!low;alternate.visible=!!low;}
  }
}
function rebuildGround(){
  // Ground meshes use owned geometries; dispose them on repeated stream loads.
  const materials = new Set();
  while (GR3.children.length){
    const mesh = GR3.children[0];
    GR3.remove(mesh); mesh.geometry?.dispose();
    if (mesh.material) materials.add(mesh.material);
  }
  for (const material of materials) material.dispose();
  groundMeshes.length = 0;
  const TCo = [],rimVertices=new Map();
  const courtGround = tabernaclePad(tbRect(), TABERNACLE_FLAT_MARGIN - 1);
  mesaG = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  sinaiG = Array.from({length:N_MAX}, () => new Uint8Array(N_MAX));
  for (let x=0;x<N;x++){
    TCo[x] = []; TH0V[x] = [];
    for (let z=0;z<N;z++){
      const gt = gtype[x][z], hh = whash(x+3,z+9), k = kind[x][z];
      const isS = !courtGround(x,z) && sinaiLevel(x, z) > 0;
      TH[x][z] = gt === 2 ? GROUND_Y - .06 : GROUND_Y + ter[x][z]*(isS ? SINAI.lvh : LV);
      TH0V[x][z] = TH[x][z];
      if (ter[x][z] >= 2 && !isS) mesaG[x][z] = 1;
      if (isS) sinaiG[x][z] = 1;
      TCo[x][z]=groundTileColour(gt,ter[x][z],isS,hh,k,rampG[x][z]);
    }
  }
  // blurred masks: a tile's indicator smeared by a sigmoid box, giving
  // rounded convex/concave corners instead of squares (Desert Outpost §4).
  const ci = a => Math.max(0, Math.min(N-1, a));
  const field = grid => (x, z) => {
    const a = Math.floor(x+N/2), b = Math.floor(z+N/2);
    let m = 0;
    for (let i=a-2;i<=a+2;i++) for (let j=b-2;j<=b+2;j++){
      if (!inMap(i,j) || !grid[i][j]) continue;
      const x0 = i-N/2, z0 = j-N/2;
      m += (M_PHI((x0+1-x)/MS_SIG) - M_PHI((x0-x)/MS_SIG)) * (M_PHI((z0+1-z)/MS_SIG) - M_PHI((z0-z)/MS_SIG));
    }
    return m;
  };
  const mesaField = field(mesaG), sinaiField = field(sinaiG);
  // heights: smooth tile interpolation plus the massif jumps, built as one
  // mesh per grid so the 3x3 window loads without a monolithic field.
  const S6 = MS_S6, NS6 = GSIZE*S6, NV = GSIZE*S6+1, hS = 1/S6;
  const cosi = u => u*u*(3-2*u);
  const tileV = (x, z) => {
    const u = x+N/2-.5, v = z+N/2-.5, i = Math.floor(u), j = Math.floor(v), fu = cosi(u-i), fv = cosi(v-j);
    const h = (a,b) => TH0V[ci(a)][ci(b)];
    return (h(i,j)*(1-fu) + h(i+1,j)*fu)*(1-fv) + (h(i,j+1)*(1-fu) + h(i+1,j+1)*fu)*fv;
  };
  THV = Array.from({length:N_MAX}, () => new Float32Array(N_MAX));
  if (!FD.length || FD.length < N_MAX) FD = Array.from({length:N_MAX}, () => new Float32Array(N_MAX));
  const gmat = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.95, flatShading:false, map:groundDetailTexture() });
  // fragment detail: sand ripples and grain on flat ground, eroded strata
  // and streaks on the rock faces (all procedural, world space).
  const textureOffset=new THREE.Vector2(absTileX(N/2),absTileY(N/2));
  gmat.userData.terrainTextureOffset=textureOffset;
  gmat.onBeforeCompile = sh => {
    sh.uniforms.mannaTerrainOffset={value:textureOffset};
    sh.uniforms.mannaLowDetail=terrainLowUniform;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform vec2 mannaTerrainOffset;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.0)).xyz;vWP.xz+=mannaTerrainOffset;vWN=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform float mannaLowDetail;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif(mannaLowDetail<0.5){float slp=1.0-clamp(normalize(vWN).y,0.0,1.0);float flatW=1.0-smoothstep(0.10,0.38,slp);\nfloat rp=sin((vWP.x*0.85+vWP.z*0.53)*15.0+vn(vWP.xz*1.6)*5.5)*0.5+0.5;\nfloat rip=mix(0.975,1.025,rp*rp)*mix(0.97,1.03,vn(vWP.xz*0.3));\nfloat grain=0.985+0.03*h21(floor(vWP.xz*70.0));\nfloat st=sin(vWP.y*30.0+vn(vec2((vWP.x+vWP.z)*2.5,vWP.y*5.0))*3.0)*0.5+0.5;\nfloat streak=vn(vec2((vWP.x+vWP.z)*6.0,vWP.y*1.5));\nfloat rock=mix(0.80,1.07,st)*mix(0.86,1.04,streak);\ndiffuseColor.rgb*=mix(rock,rip*grain,flatW);}');
  };
  for (let gzi=0; gzi<WINDOW_GRIDS; gzi++) for (let gxi=0; gxi<WINDOW_GRIDS; gxi++){
    const tx0 = gxi*GSIZE, tz0 = gzi*GSIZE;            // window-local tile range
    const HG = new Float32Array(NV*NV);
    for (let iz=0;iz<NV;iz++) for (let ix=0;ix<NV;ix++){
      const x = tx0 + ix*hS - N/2, z = tz0 + iz*hS - N/2;
      HG[iz*NV+ix] = courtGround(x+N/2,z+N/2) ? GROUND_Y : tileV(x, z) + 2*LV*smstep(.36,.64, mesaField(x, z));
    }
    for (let x=tx0;x<tx0+GSIZE;x++) for (let z=tz0;z<tz0+GSIZE;z++)
      THV[x][z] = HG[((z-tz0)*S6+S6/2)*NV + (x-tx0)*S6 + S6/2];
    for (let x=tx0;x<tx0+GSIZE;x++) for (let z=tz0;z<tz0+GSIZE;z++){
      let mn = 1e9;
      for (const [a,b] of [[1,1],[5,1],[1,5],[5,5],[3,1],[1,3],[5,3],[3,5]]) mn = Math.min(mn, HG[((z-tz0)*S6+b)*NV + (x-tx0)*S6 + a]);
      FD[x][z] = Math.max(0, THV[x][z] - mn);
    }
    const hAt = (ix,iz) => HG[Math.max(0,Math.min(NV-1,iz))*NV + Math.max(0,Math.min(NV-1,ix))];
    const pos = new Float32Array(NV*NV*3), cols = new Float32Array(NV*NV*3);
    for (let iz=0;iz<NV;iz++) for (let ix=0;ix<NV;ix++){
      const kk = iz*NV+ix, x = tx0 + ix*hS - N/2, z = tz0 + iz*hS - N/2, h = HG[kk];
      pos[kk*3] = x; pos[kk*3+1] = h; pos[kk*3+2] = z;
      const u = x+N/2-.5, v = z+N/2-.5, i = Math.floor(u), j = Math.floor(v), fu = cosi(u-i), fv = cosi(v-j);
      let r2 = 0, g2 = 0, b2 = 0;
      for (const [a,c,w] of [[i,j,(1-fu)*(1-fv)],[i+1,j,fu*(1-fv)],[i,j+1,(1-fu)*fv],[i+1,j+1,fu*fv]]){
        const q = TCo[ci(a)][ci(c)]; r2 += q.r*w; g2 += q.g*w; b2 += q.b*w;
      }
      // granite tint follows the top-third levels, blended smoothly across
      // the four surrounding tiles.
      let pf = 0;
      for (const [a,c,w] of [[i,j,(1-fu)*(1-fv)],[i+1,j,fu*(1-fv)],[i,j+1,(1-fu)*fv],[i+1,j+1,fu*fv]])
        if (sinaiG[ci(a)][ci(c)] && ter[ci(a)][ci(c)] >= 3) pf += w;
      const pal = pf > .45 ? RK_GRAN : RK_SAND;
      const gx2 = (hAt(ix+1,iz)-hAt(ix-1,iz))/(2*hS), gz2 = (hAt(ix,iz+1)-hAt(ix,iz-1))/(2*hS);
      const slope = 1-1/Math.sqrt(1+gx2*gx2+gz2*gz2);
      const rm = smstep(.1,.4,slope), rc = pal[Math.floor(whash(ix>>1,iz>>1)*4.99)];
      const ao = (hAt(ix+1,iz)+hAt(ix-1,iz)+hAt(ix,iz+1)+hAt(ix,iz-1))/4 - h;
      const sh = 1 - Math.max(0, Math.min(.3, ao*16)) + Math.max(0, Math.min(.07, -ao*10));
      const mr = Math.max(rm, .2*Math.max(0, Math.min(1, ao*12)), pf > .2 ? .4 : 0);
      cols[kk*3]   = Math.min(1, (r2 + (rc[0]-r2)*mr) * sh);
      cols[kk*3+1] = Math.min(1, (g2 + (rc[1]-g2)*mr) * sh);
      cols[kk*3+2] = Math.min(1, (b2 + (rc[2]-b2)*mr) * sh);
    }
    const idx = new Uint32Array(NS6*NS6*6); let ii = 0;
    for (let iz=0;iz<NS6;iz++) for (let ix=0;ix<NS6;ix++){
      const a = iz*NV+ix, b = a+1, c = a+NV, d = c+1;
      idx[ii++] = a; idx[ii++] = c; idx[ii++] = b; idx[ii++] = b; idx[ii++] = c; idx[ii++] = d;
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    gg.setAttribute('uv', new THREE.BufferAttribute(terrainGroundUVs(pos), 2));
    gg.setIndex(new THREE.BufferAttribute(idx, 1));
    // Compute normals from the exact existing mesh before selecting visual LOD.
    gg.computeVertexNormals();
    const normals=gg.attributes.normal.array;
    for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){
      if(!(gxi===0&&ix===0||gxi===WINDOW_GRIDS-1&&ix===NS6||gzi===0&&iz===0||gzi===WINDOW_GRIDS-1&&iz===NS6))continue;
      const k=(iz*NV+ix)*3,key=(tx0*S6+ix)+','+(tz0*S6+iz);
      rimVertices.set(key,{colour:[cols[k],cols[k+1],cols[k+2]],normal:[normals[k],normals[k+1],normals[k+2]]});
    }
    const gm = new THREE.Mesh(gg, gmat);
    gm.receiveShadow = true; gm.castShadow = true;
    GR3.add(gm);
    // A separate visual mesh shares immutable attributes and owns only its
    // coarse index. The dense mesh always remains in groundMeshes for picking,
    // even when invisible to the renderer. Both geometries are disposed on
    // streaming rebuild, including whichever index was actually uploaded.
    const lowGeo=new THREE.BufferGeometry();
    for(const key of Object.keys(gg.attributes))lowGeo.setAttribute(key,gg.attributes[key]);
    lowGeo.setIndex(new THREE.BufferAttribute(terrainLowDetailIndices(NS6),1));
    const lowMesh=new THREE.Mesh(lowGeo,gmat);
    lowMesh.castShadow=lowMesh.receiveShadow=true;
    lowMesh.visible=false;gm.userData.mannaLowMesh=lowMesh;GR3.add(lowMesh);
    groundMeshes.push(gm);
    // sand skirt only along the loaded window's outer edge
    const west = gxi === 0, east = gxi === WINDOW_GRIDS-1, north = gzi === 0, south = gzi === WINDOW_GRIDS-1;
    if (!(west || east || north || south)) continue;
    const sp = [], sc2 = [], c0 = _hx(0xb89a62);
    const seg = (h1,px,pz,h2,qx,qz) => {
      for (const [a,b,c] of [[px,h1,pz],[px,-.05,pz],[qx,h2,qz],[qx,h2,qz],[px,-.05,pz],[qx,-.05,qz]]){ sp.push(a,b,c); sc2.push(c0[0],c0[1],c0[2]); }
    };
    for (let t=0;t<NS6;t++){
      const a = tx0 + t*hS - N/2, b = a+hS;
      if (north) seg(hAt(t,0), a, tz0 - N/2, hAt(t+1,0), b, tz0 - N/2);
      if (south) seg(hAt(t,NS6), a, tz0+GSIZE - N/2, hAt(t+1,NS6), b, tz0+GSIZE - N/2);
      if (west)  seg(hAt(0,t), tx0 - N/2, a, hAt(0,t+1), tx0 - N/2, b);
      if (east)  seg(hAt(NS6,t), tx0+GSIZE - N/2, a, hAt(NS6,t+1), tx0+GSIZE - N/2, b);
    }
    const sgg = new THREE.BufferGeometry();
    sgg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3));
    sgg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sc2), 3));
    sgg.computeVertexNormals();
    GR3.add(new THREE.Mesh(sgg, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1, side:THREE.DoubleSide })));
  }
  applyTerrainDetail(perfActive);
  buildSceneHorizon((x,z)=>courtGround(x+N/2,z+N/2)?GROUND_Y:tileV(x,z)+2*LV*smstep(.36,.64,mesaField(x,z)),gmat,(x,z)=>rimVertices.get(Math.round(x*S6)+','+Math.round(z*S6)));
}


/* ---- grid sync: gameplay piece lists -> tent grid ---- */
let tentTribe = new Map();
function syncGrid(){
  for (let x=0;x<N;x++) for (let z=0;z<N;z++){
    const k = kind[x][z];
    if (k === K_TENT || k === K_SENTRY || k === K_TOWER || k === K_BUILD_PEN || k === K_GRANARY){ kind[x][z] = 0; lvl[x][z] = 0; }
  }
  const tb = tbRect();
  for (let x=tb.x0;x<tb.x0+TBSIZE.w;x++) for (let z=tb.z0;z<tb.z0+TBSIZE.l;z++)
    if (inMap(x,z) && !kind[x][z]) kind[x][z] = K_TAB;
  const taken = new Set([...decor,...woodNodes,...rockNodes,...(typeof campRepairReservedSites==="function"?campRepairReservedSites():[])].map(p=>Math.round(p.x)+','+Math.round(p.y)));
  const claim = (x, y, k, l) => {
    const sx = Math.round(x), sy = Math.round(y);
    if(sx<1||sy<1||sx>N-2||sy>N-2)return null;
    const defense=k===K_TOWER||k===K_SENTRY;
    for (let rr=0; rr<7; rr++)
      for (let i=-rr;i<=rr;i++) for (let j=-rr;j<=rr;j++){
        if (Math.max(Math.abs(i), Math.abs(j)) !== rr) continue;
        const tx = clamp(sx+i, 1, N-2), ty = clamp(sy+j, 1, N-2);
        if (!kind[tx][ty] && !taken.has(tx+','+ty) && placementGroundSafe(tx,ty,.65) && (defense||ter[tx][ty]===0)
          && (defense||Math.hypot(tx-CAMP.x,ty-CAMP.y)<=(k===K_GRANARY?campCivicPlacementRadius():campAutoPlacementRadius()+.999))){
          kind[tx][ty] = k; lvl[tx][ty] = l; taken.add(tx+','+ty);
          return [tx, ty];
        }
      }
    return null;
  };
  tentTribe = new Map();
  const campKinds = {tent:K_TENT, pen:K_BUILD_PEN, granary:K_GRANARY, sentry:K_SENTRY, tower:K_TOWER};
  for (const st of structures){
    if(st.integrity<=0)continue;
    const k = campKinds[st.kind];
    if (!k) continue;
    const cell = claim(st.x, st.y, k, defenseProfile(st)?.level||1);
    if(cell){st.x=cell[0];st.y=cell[1];if(st.tribe)tentTribe.set(cell[0]+','+cell[1],st.tribe);}
  }
  for (const t of campTents){
    if(t.integrity<=0)continue;
    const cell = claim(t.x, t.y, K_TENT, 1);
    if(cell){t.x=cell[0];t.y=cell[1];tentTribe.set(cell[0]+','+cell[1],t.tribe);}
  }
}

let gridDirty = true;
function markRebuild(){ gridDirty = true; }
window.MannaRefreshModels = markRebuild;
function refreshNodeCells(){
  nodeCells = new Set();
  for (const n of woodNodes) nodeCells.add(Math.floor(n.x)+','+Math.floor(n.y));
  for (const n of rockNodes) nodeCells.add(Math.floor(n.x)+','+Math.floor(n.y));
}
const count = () => {
  let c = 0;
  for (let x=0;x<N;x++) for (let z=0;z<N;z++) if (kind[x][z]) c += kind[x][z] === K_TOWER ? lvl[x][z]+1 : 1;
  return c;
};

/* ---- graph grammar: nodes are pieces, rules rewrite the camp graph ---- */
function grammar(nodes){
  const log = {}, dist = (a,b) => Math.max(Math.abs(a.x-b.x), Math.abs(a.z-b.z));
  const occ = (x,z) => !placementGroundSafe(x,z,.7) || !!K(x,z) || nodes.some(n => n.x === x && n.z === z) || [...decor,...woodNodes,...rockNodes].some(p=>Math.hypot(p.x-x,p.y-z)<1);
  const near = (a,t,d) => nodes.filter(n => n !== a && n.t === t && dist(a,n) <= d);
  const rules = [
    ['clan-chief', () => {
      let hit = 0; const seen = new Set();
      for (const a of nodes.filter(n => n.t === 'tent')){
        if (seen.has(a)) continue;
        const comp = [a], st = [a]; seen.add(a);
        while (st.length){
          const c = st.pop();
          for (const n of near(c,'tent',1)) if (!seen.has(n)){ seen.add(n); comp.push(n); st.push(n); }
        }
        if (comp.length >= 3 && !comp.some(n => n.role)){
          comp.sort((u,v) => near(v,'tent',1).length - near(u,'tent',1).length)[0].role = 'chief';
          hit++;
        }
      }
      return hit;
    }],
    ['hearth', () => {
      let hit = 0;
      for (const a of nodes.filter(n => n.t === 'tent')){
        const g = near(a,'tent',2).concat(a);
        if (g.length < 2 || nodes.some(n => n.t === 'fire' && dist(n,a) <= 2)) continue;
        const mx = Math.round(g.reduce((s,n) => s+n.x,0)/g.length), mz = Math.round(g.reduce((s,n) => s+n.z,0)/g.length);
        let best = null, bd = 99;
        for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++){
          const x = mx+i, z = mz+j, k = Math.abs(i)+Math.abs(j);
          if (!occ(x,z) && k < bd){ bd = k; best = {x,z}; }
        }
        if (best){ nodes.push({ t:'fire', x:best.x, z:best.z }); hit++; }
      }
      return hit;
    }],
    ['council-ring', () => nodes.filter(n => n.t === 'fire' && !n.role && near(n,'tent',2).length >= 3 && (n.role = 'ring')).length],
    ['sheepfold', () => {
      let hit = 0;
      for (const a of nodes.filter(n => n.t === 'tent' && !n.fold && near(n,'wall',1).length)){
        const w = near(a,'wall',1)[0]; let spot = null;
        for (let i=-1;i<=1 && !spot;i++) for (let j=-1;j<=1;j++){
          const x = a.x+i, z = a.z+j;
          if (!occ(x,z) && dist({x,z}, w) <= 1){ spot = {x,z}; break; }
        }
        a.fold = 1;
        if (spot){ nodes.push({ t:'fold', x:spot.x, z:spot.z }); hit++; }
      }
      return hit;
    }],
    ['gatehouse', () => nodes.filter(n => n.t === 'tower' && !n.role && near(n,'wall',1).length >= 2 && (n.role = 'gate')).length],
    ['signal-beacon', () => nodes.filter(n => n.t === 'tower' && !n.role && n.n >= 2 && !near(n,'wall',2).length && !near(n,'tower',2).length && (n.role = 'beacon')).length]
  ];
  for (let i=0;i<8;i++){
    let any = 0;
    for (const [nm,fn] of rules){ const h = fn(); if (h){ log[nm] = (log[nm]||0) + h; any = 1; } }
    if (!any) break;
  }
  return log;
}

/* Tribe of a spot: the camp wedges of Numbers 2, with Levi nearest the
   sanctuary (fallback for tents without an explicit quarter assignment). */
const WEDGES = [[345,375,3],[15,45,8],[315,345,9],[75,105,0],[45,75,1],[105,135,6],[135,180,10],[180,225,11],[255,285,4],[225,255,7],[285,315,5]];
function tribeNameOf(cx, cz){
  const dx = cx - CAMP.x, dz = cz - CAMP.y;
  if (Math.hypot(dx,dz) < 5.5) return 'Levi';
  const a = (Math.atan2(dz,dx)*180/PI + 360) % 360;
  for (const [lo,hi,i] of WEDGES) if ((a >= lo && a < hi) || (a+360 >= lo && a+360 < hi)) return TRIBES[i].name;
  return 'Judah';
}
function tribeColour(name){
  const t = TRIBES.find(q => q.name === name);
  return t ? parseInt(t.color.slice(1),16) : 0xb5a284;
}

/* ---- the build pass ---- */
let tcache = new Map(), scache = new Map(), smoke = [], tabLabel = null, flags = [];
let builtSanctuaryStage = null;
const lw = (cx,cz,d,lx,lz) => [cx+lx*D4[d][1]+lz*D4[d][0], cz-lx*D4[d][0]+lz*D4[d][1]];
function lb(w,h,dd,c,cx,cz,d,lx,y,lz,rx=0,rz=0,m){
  const [p,q] = lw(cx,cz,d,lx,lz);
  return box(gB, w, h, dd, c, p, y, q, d*PI/2, rx, rz, m);
}

/* The early camp has an ordinary shade tent and room for council, not a
   completed sanctuary. K_TAB reserves construction space but early assembly aisles are walkable. */
function buildCampCentre(stage = sanctuaryVisualStage()){
  builtSanctuaryStage = stage;
  // Rebuild sanctuary smoke only; keep live pooled decor smoke.
  smoke=smoke.filter(s=>s.gp);
  const tb = tbRect(), x0 = tb.x0, z0 = tb.z0;
  const xa = WT(x0), xb = WT(x0+TBSIZE.w-1), za = WT(z0), zb = WT(z0+TBSIZE.l-1);
  const zc = (za+zb)/2, len = TBSIZE.w-1, wd = TBSIZE.l-1;
  tabLabel = {
    tx:x0+(TBSIZE.w-1)/2, ty:z0+(TBSIZE.l-1)/2,
    text:stage === 'raised' ? 'THE TABERNACLE' :
      stage === 'preparation' ? 'SANCTUARY PREPARATION' : 'CAMP ASSEMBLY'
  };
  if (stage !== 'raised'){
    // A plain goat-hair shelter on one edge of the unobstructed council site.
    // No holy furnishings, altar, Ark, fence, gates or lit ritual fire.
    const sx = xa+1.15, sy = GROUND_Y, width = 1.8, depth = 1.28;
    const tentStart = T3.children.length;
    box(gB,width,.045,depth,0x47382b,sx,sy+.52,zc,0,0,.12);
    for (const dx of [-.76,.76]) for (const dz of [-.52,.52])
      box(gB,.04,.48,.04,WOOD,sx+dx,sy+.24,zc+dz);
    box(gB,width,.3,.035,0x554434,sx,sy+.15,zc-.60);
    box(gB,.025,.29,depth*.9,0x554434,sx-.87,sy+.15,zc);
    window.MannaModels?.mount(T3,'shelter',{
      x:sx,y:sy+yo(sx,zc),z:zc,width,depth,height:.62
    },T3.children.slice(tentStart));
    // Low woven sitting mats and everyday containers signal a council space.
    for (const dz of [-.91,.91]) for (let i=0;i<3;i++)
      box(gB,.58,.025,.38,0x926e46,xa+2.85+i*.78,sy+.014,zc+dz);
    box(gB,.25,.09,.18,0x876747,sx+.6,sy+.045,zc+.83);
    if (stage === 'preparation'){
      // Ordinary rolled linen and timber awaiting assembly. These stay
      // separate from the completed sacred court until its dedication.
      for (let i=0;i<4;i++) box(gB,1.0,.07,.07,WOOD2,xb-.9,sy+.07+(i%2)*.07,zb-.65+Math.floor(i/2)*.13);
      for (let i=0;i<3;i++) box(gC,.11,.52,.11,0xc7b690,xb-.48-i*.28,sy+.10,za+.55,0,PI/2,0);
    }
    return;
  }
  // The fully raised Tabernacle: linen fence, tent, eastern entrance and altar.
  const LIN = 0xe9e0c8, BRZ = 0xb5832f, GOLD = 0xc9a24a, CC3 = [0x3f5f9a,0x6a3f7a,0xb02e2e];
    const fenceStart = T3.children.length;
    const post = (x,z) => { box(gB,.07,.6,.07,WOOD2,x,GROUND_Y+.3,z); box(gB,.1,.05,.1,BRZ,x,GROUND_Y+.62,z); };
    const hang = (x,z,ln,ax) => box(gB, ax?ln:.03, .4, ax?.03:ln, LIN, x, GROUND_Y+.3, z);
    for (let i=0;i<=len*2;i++){
      const x = xa+i*.5;
      post(x,za); post(x,zb);
      if (i < len*2){ hang(x+.25,za,.46,1); hang(x+.25,zb,.46,1); }
    }
    for (let j=0;j<=wd*2;j++){
      const z = za+j*.5;
      if (j > 0 && j < wd*2){ post(xa,z); if (Math.abs(z-zc) > .01) post(xb,z); }
      if (j < wd*2){
        hang(xa,z+.25,.46,0);
        if (!(z >= zc-.51 && z+.5 <= zc+.51)) hang(xb,z+.25,.46,0);
      }
    }
    for (const s of [-1,1]) box(gB,.09,.85,.09,GOLD,xb,GROUND_Y+.42,zc+s*.5);
    CC3.forEach((c,i) => box(gB,.04,.24,.33,c,xb,GROUND_Y+.7,zc+(i-1)*.33));
    const courtX = (xa+xb)/2;
    window.MannaModels?.mount(T3, 'clothFence', {
      x:courtX, y:GROUND_Y+yo(courtX,zc), z:zc, yaw:PI/2, width:wd, height:.65, depth:len,
    }, T3.children.slice(fenceStart));
    const tabernacleStart = T3.children.length;
    // + + + : the tent, three tiles long, door at its east end facing the court
    const tentWidth = .9, tentDepth = 2.96;
    const sideClearance = (wd - tentWidth) / 2;
    const tx = xa + sideClearance + tentDepth / 2, te = tx + tentDepth / 2;
    box(gB,2.9,.5,.86,0x8a3d2e,tx,GROUND_Y+.25,zc);
    box(gB,2.96,.66,.66,0x4b3d34,tx,GROUND_Y+.5,zc,0,PI/4,0);
    box(gB,2.98,.05,.05,0x6b5a48,tx,GROUND_Y+.97,zc);
    for (let i=0;i<3;i++) box(gB,.07,.66,.07,GOLD,te+.01,GROUND_Y+.33,zc+(i-1)*.32);
    for (let i=0;i<2;i++) box(gB,.03,.5,.3,CC3[i],te+.02,GROUND_Y+.27,zc+(i-.5)*.32);
    box(gB,.04,.12,.86,CC3[2],te+.02,GROUND_Y+.6,zc);
    window.MannaModels?.mount(T3, 'tabernacle', {
      x:tx, y:GROUND_Y+yo(tx,zc), z:zc, yaw:PI/2, width:tentWidth, height:1, depth:tentDepth,
    }, T3.children.slice(tabernacleStart));
    // % : the fire on a bronze altar, with rising smoke
    const ax = (te + xb) / 2;
    box(gB,.5,.3,.5,BRZ,ax,GROUND_Y+.15,zc);
    for (const sa of [-1,1]) for (const sb of [-1,1]) box(gB,.06,.12,.06,BRZ,ax+sa*.22,GROUND_Y+.36,zc+sb*.22);
    box(gP,.28,.42,.28,0,ax,GROUND_Y+.5,zc,PI/4,0,0,MG(0xff7a1a));
    for (let i=0;i<5;i++){
      const m = new THREE.Mesh(gS, new THREE.MeshBasicMaterial({ color:0xd0c8c0, transparent:true, opacity:.5 }));
      m.position.set(ax, GROUND_Y+.7, zc);
      T3.add(m);
      smoke.push({ m, x:ax, z:zc, y:GROUND_Y+.7, ph:i/5 });
    }
}

// Repair jobs are real world pieces. A ruined structure leaves a low pile
// of its own material; damaged structures retain recognizable silhouettes.
function campDamageVisualSites(){
  if(typeof campRepairJobs!=='function')return [];
  if(typeof campRepairMarkers==='function')campRepairMarkers(); // refresh moved live-piece positions
  return campRepairJobs().filter(j=>!j.packed&&Number.isFinite(j.x)&&Number.isFinite(j.y));
}
function buildCampDamagePiece(site){
  const cx=WT(Math.round(site.x)),cz=WT(Math.round(site.y)),y=GROUND_Y;
  const charred=0x45342a,wood=0x765239,cloth=0x544035,stone=0x9a8269,ruin=site.ruined;
  const part=(w,h,d,c,x,z,height,ry=0,rx=0,rz=0)=>{
    const mesh=box(gB,w,h,d,c,cx+x,y+height,cz+z,ry,rx,rz);
    mesh.userData.campDamageId=site.id;mesh.userData.campDamageKind=site.kind;mesh.userData.campDamageState=ruin?'destroyed':'damaged';
  };
  if(site.kind==='tent'){
    // Fallen canvas and torn poles; surviving tent has a sagging half roof.
    part(.78,.035,.65,0x735845,0,0,.025,.24);
    part(.65,.042,.47,cloth,-.10,.04,ruin?.055:.27,-.2,ruin?.05:.43,ruin?.06:-.3);
    part(.37,.04,.42,charred,.19,-.12,.07,.37);
    for(const k of [-1,1])part(.055,ruin?.58:.52,.055,wood,k*.27,.16,ruin?.07:.24,k*.28,ruin?1.37:.12,k*.35);
    part(.46,.05,.06,charred,.12,-.22,.075,.65);
  }else if(site.kind==='pen'){
    for(const k of [-1,1]){
      part(.07,ruin?.15:.36,.07,wood,k*.35,-.34,ruin?.075:.18,0,0,k*.28);
      part(.66,.055,.055,ruin?charred:wood,0,k*.34,ruin?.075:.18,k*.18,0,k*.13);
    }
    part(.055,.055,.62,wood,.25,.06,.07,-.32);
    part(.24,.09,.13,stone,-.18,.13,.06,.3);
  }else if(site.kind==='granary'){
    part(.72,.05,.64,stone,0,0,.025);
    part(.12,ruin?.16:.43,.60,stone,-.29,0,ruin?.08:.215,0,0,-.14);
    part(.58,ruin?.12:.28,.12,stone,0,-.25,ruin?.06:.14,.05);
    part(.53,.05,.43,wood,.13,.13,ruin?.09:.24,.25,.2,.3);
    for(const k of [-1,1])part(.16,.11,.14,0xb1a083,k*.18,.2,.07,k*.4);
  }else{
    const h=site.kind==='tower'?Math.max(.55,Math.min(1.7,site.level*.65)):.66;
    for(const k of [-1,1])for(const j of [-1,1])part(.085,ruin?.56:h*.8,.085,wood,k*.27,j*.27,ruin?.08:h*.4,k*.24,ruin?1.3:.16,j*.18);
    part(.76,.075,.65,charred,0,0,ruin?.10:h*.75,.22,ruin?.08:.22,ruin?.1:.18);
    part(.055,ruin?.48:h*.7,.055,wood,.21,.36,ruin?.06:h*.32,0,ruin?1.4:.35,.15);
  }
}

function build(){
  refreshNodeCells();
  releaseTransientScene(T3);
  while (T3.children.length) T3.remove(T3.children[0]);
  smoke=smoke.filter(s=>inLiveScene(s.m));
  for(let i=campFires.length-1;i>=0;i--)if(!inLiveScene(campFires[i].gp))campFires.splice(i,1);
  const r = srand(seed*17 + count());
  const damageSites=campDamageVisualSites(),damageCells=new Set(damageSites.map(j=>Math.round(j.x)+","+Math.round(j.y)));
  const damagedCell=(x,z)=>damageCells.has(x+","+z);
  for (let x=0;x<N;x++) for (let z=0;z<N;z++){
    const k = kind[x][z];
    if ((k !== K_BUILD_PEN && k !== K_GRANARY)||damagedCell(x,z)) continue;
    const cx = WT(x), cz = WT(z), base = GROUND_Y;
    if (k === K_BUILD_PEN){
      const name = tentTribe.get(x+','+z);
      const fence = name ? tribeColour(name) : 0x99734d;
      for (const offset of [-.4,.4]){
        box(gB,.85,.055,.035,fence,cx,base+.19,cz+offset);
        box(gB,.035,.055,.85,fence,cx+offset,base+.19,cz);
        for (const dz of [-.4,.4]) box(gB,.06,.32,.06,0x57402d,cx+offset,base+.16,cz+dz);
      }
      box(gB,.22,.09,.13,0xcbb18a,cx,base+.06,cz+.18);
      // A handful of animals represents the tribe's much larger herd.
      if(name && (state.tribeStats[name]?.livestock||0)>0){
        for(let i=0;i<3;i++){
          const animal=makeAnimal(i===2,r);
          animal.scale.setScalar(.68);
          animal.position.set(cx+(i-1)*.23,base,cz+(i===1?.12:-.14));
          animal.rotation.y=r()*Math.PI*2;
          T3.add(animal);
        }
      }
    } else {
      box(gB,.72,.49,.64,0x9a7852,cx,base+.245,cz);
      box(gB,.84,.08,.75,0xc3a477,cx,base+.54,cz);
      box(gB,.23,.32,.035,0x534034,cx,base+.16,cz+.33);
    }
  }
  // ---- WFC for tents: door direction + goat-hair shade (Guide §5.3)
  const ts = [];
  const sg = (x,z) => { let s = ""; for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) s += K(x+i,z+j) || "-"; return s; };
  for (let x=0;x<N;x++) for (let z=0;z<N;z++) if (kind[x][z] === K_TENT&&!damagedCell(x,z)){
    const d = [0,1,2,3].filter(dd => !K(x+D4[dd][0], z+D4[dd][1]) && placementGroundSafe(x+D4[dd][0],z+D4[dd][1],.25));
    const s = sg(x,z), c = tcache.get(x+","+z);
    const t = { x, z, sig:s, dirs:d.length ? d : [0,1,2,3], cols:[0,1,2,3] };
    if (c && c.sig === s){ t.d = c.d; t.c = c.c; }
    ts.push(t);
  }
  for (const p of ts) if (p.d !== undefined)
    for (const n of ts)
      if (n.d === undefined && Math.abs(n.x-p.x) <= 1 && Math.abs(n.z-p.z) <= 1 && n.cols.length > 1)
        n.cols = n.cols.filter(c => c !== p.c);
  const open = ts.filter(t => t.d === undefined);
  while (open.length){
    let b = null, be = 1e9;
    for (const t of open){ const e = t.dirs.length*t.cols.length + r()*.1; if (e < be){ be = e; b = t; } }
    b.d = b.dirs[Math.floor(r()*b.dirs.length)];
    b.c = b.cols[Math.floor(r()*b.cols.length)];
    open.splice(open.indexOf(b), 1);
    for (const n of open)
      if (Math.abs(n.x-b.x) <= 1 && Math.abs(n.z-b.z) <= 1 && n.cols.length > 1)
        n.cols = n.cols.filter(c => c !== b.c);
    const [dx,dz] = D4[b.d], o = open.find(t => t.x === b.x+dx*2 && t.z === b.z+dz*2);
    if (o && o.dirs.includes((b.d+2)%4)) o.dirs = [(b.d+2)%4];
    for (const n of open){
      const ex = n.x-b.x, ez = n.z-b.z;
      if (Math.abs(ex)+Math.abs(ez) === 1 && ex*dx+ez*dz === 0 && n.dirs.includes(b.d)) n.dirs = [b.d];
    }
  }
  tcache = new Map(ts.map(t => [t.x+","+t.z, { d:t.d, c:t.c, sig:t.sig }]));
  // ---- merge touching tents into one large tent (max 2x3 tiles) (§5.4)
  const tk = new Map(ts.map(t => [t.x+","+t.z, t])), used = new Set();
  for (const a of ts){
    if (used.has(a)) continue;
    for (const [w,l] of [[2,3],[3,2],[2,2],[1,3],[3,1],[2,1],[1,2],[1,1]]){
      const cells = []; let ok = true;
      for (let i=0;i<w && ok;i++) for (let j=0;j<l;j++){
        const c = tk.get((a.x+i)+","+(a.z+j));
        if (!c || used.has(c) || ter[c.x][c.z] !== ter[a.x][a.z]
          || tentTribe.get(c.x+','+c.z) !== tentTribe.get(a.x+','+a.z)){ ok = false; break; }
        cells.push(c);
      }
      if (ok){
        const grp = { cells, w, l };
        cells.forEach(c => { used.add(c); c.g = grp; });
        const okd = d => cells.every(c => {
          const nx = c.x+D4[d][0], nz = c.z+D4[d][1];
          return cells.some(q => q.x === nx && q.z === nz) || !K(nx,nz);
        });
        const gd = [a.d,0,1,2,3].find(okd);
        grp.d = gd === undefined ? a.d : gd;
        cells.forEach(c => { c.d = grp.d; c.c = a.c; });
        break;
      }
    }
  }
  // ---- camp graph, then the grammar rewrites it (§5.5)
  const nodes = [], face = new Map();
  for (const t of ts){
    nodes.push({ t:'tent', x:t.x, z:t.z, d:t.d, c:t.c, sz:lvl[t.x][t.z]||1, g:t.g });
    const [dx,dz] = D4[t.d], x = t.x+dx, z = t.z+dz;
    if (placementGroundSafe(x,z,.7) && !kind[x][z] && ![...decor,...woodNodes,...rockNodes].some(p=>Math.hypot(p.x-x,p.y-z)<1)) face.set(x+","+z, (face.get(x+","+z)||0)+1);
  }
  face.forEach((n,k) => { if (n >= 2){ const [x,z] = k.split(',').map(Number); nodes.push({ t:'fire', x, z }); } });
  for (let x=0;x<N;x++) for (let z=0;z<N;z++){
    const k = kind[x][z];
    if (k === K_TOWER&&!damagedCell(x,z)) nodes.push({ t:'tower', x, z, n:lvl[x][z] });
    if (k === K_SENTRY&&!damagedCell(x,z)) nodes.push({ t:'wall', x, z, s:lvl[x][z]||1 });
  }
  grammar(nodes);
  // ---- tents: black goat-hair, open front, poles, rug (§5.4)
  const TCOL = [0x2e2621,0x3d3027,0x5a4a3a,0xb5a284];
  flags.length = 0;
  const gs = [];
  nodes.filter(q => q.t === 'tent').forEach(q => { if (!gs.includes(q.g)) gs.push(q.g); });
  for (const grp of gs){
    const mem = nodes.filter(q => q.t === 'tent' && q.g === grp), t = mem[0], d = t.d, k = TCOL[t.c],
      ch = mem.some(q => q.role === 'chief'), sz = Math.max(...mem.map(q => q.sz||1)),
      A = grp.cells.length, LW = d%2 ? grp.l : grp.w, DD = d%2 ? grp.w : grp.l, B = ch ? 1.1 : 1,
      fp = 1 - .3*whash(t.x+23,t.z+41)*(A>1?.5:1),
      cx = WT(t.x) + (grp.w-1)/2 + (whash(t.x+5,t.z+37)-.5)*(1-fp),
      cz = WT(t.z) + (grp.l-1)/2 + (whash(t.x+37,t.z+5)-.5)*(1-fp),
      Wd = LW*B*fp, Dp = (DD-.2+.07*(sz-1))*fp,
      Hs = Math.min(1.7, 1+.2*(sz-1)+.08*(A-1)+(ch?.1:0)), ry = Dp/2-.04,
      v = Math.floor(whash(t.x+7,t.z+3)*7),
      st = [0xc9b48a,0xb5a284,0xa8322a,0xc9b48a][Math.floor(whash(t.x+2,t.z+19)*4)],
      p = whash(t.x+11,t.z+5), y0 = GROUND_Y+.45*Hs, rd = Math.min(LW,DD)*.5*fp*.9, dk = 0x2a1d14;
    const tentFallbackStart = T3.children.length;
    // variants: 0 flat striped, 1 fringed, 2 peaked open front, 3 awning, 4 round yurt, 5 beehive dome hut, 6 closed pitched A-frame
    if (v === 4){
      const hh = .3*Hs;
      box(gC, rd, hh, rd, k, cx, GROUND_Y+hh/2, cz);
      box(gC, rd*1.02, .05, rd*1.02, st, cx, GROUND_Y+hh*.6, cz);
      box(gCone, rd*1.2, .5*Hs, rd*1.2, k, cx, GROUND_Y+hh+.25*Hs, cz);
      lb(.26,.32,.04,dk,cx,cz,d,0,GROUND_Y+.16,rd);
    } else if (v === 5){
      box(gS, rd, .55*Hs, rd, 0xa98a52, cx, GROUND_Y, cz);
      lb(.26,.3,.04,dk,cx,cz,d,0,GROUND_Y+.15,rd*.88);
      box(gC,.03,.25,.03,WOOD,cx,GROUND_Y+.6*Hs,cz);
    } else if (v === 6){
      const q = Wd*.9;
      lb(q,q,Dp,k,cx,cz,d,0,GROUND_Y-.02,0,0,PI/4);
      lb(.05,.05,Dp+.02,st,cx,cz,d,0,GROUND_Y-.02+q*.707,0);
      lb(.26,.3,.04,dk,cx,cz,d,0,GROUND_Y+.15,Dp/2+.005);
    } else {
      if (v === 2){
        for (const s of [-1,1]) lb(Wd/2+.06,.05,Dp,k,cx,cz,d,s*Wd/4,y0+.12,0,0,-s*.32);
        lb(.05,.62*Hs,.05,WOOD,cx,cz,d,0,GROUND_Y+.31*Hs,ry);
      } else {
        lb(Wd,.05,Dp,k,cx,cz,d,0,y0,0,-.1);
        for (let i=0;i<LW;i++) lb(.14,.056,Dp,st,cx,cz,d,(i-(LW-1)/2)*fp,y0+.001,0,-.1);
      }
      if (v === 1) for (let i=0;i<LW*4;i++) lb(.12,.12,.03,st,cx,cz,d,-Wd/2+.12+i*(Wd-.24)/(LW*4-1),y0+Dp*.05-.07,Dp/2+.03);
      for (let i=0;i<=LW;i++) lb(.04,.48*Hs,.04,WOOD,cx,cz,d,-Wd/2+.06+i*(Wd-.12)/LW,GROUND_Y+.24*Hs,ry);
      lb(Wd,.32*Hs,.04,k,cx,cz,d,0,GROUND_Y+.16*Hs,-ry-.02);
      for (const sg of [-1,1]) lb(.04,.3*Hs,Dp*.9,k,cx,cz,d,sg*(Wd/2-.02),GROUND_Y+.15*Hs,-.02);
      if (LW >= 2) lb(.03,.3*Hs,Dp*.45,k,cx,cz,d,0,GROUND_Y+.15*Hs,-Dp*.2);
      lb(Wd*.7,.02,Dp*.55,0x8a3d2e,cx,cz,d,0,GROUND_Y+.01,.1);
      if (v === 3){
        lb(Wd,.04,.32,k,cx,cz,d,0,GROUND_Y+.42*Hs,Dp/2+.14,.28);
        for (const sg of [-1,1]) lb(.04,.4*Hs,.04,WOOD,cx,cz,d,sg*(Wd/2-.05),GROUND_Y+.2*Hs,Dp/2+.26);
      }
    }
    const rndv = v === 4 || v === 5, hw = rndv ? rd : Wd/2, fo = (rndv ? rd : Dp/2) + (v === 3 ? .4 : .14);
    if (p < .3){ const [jx,jz] = lw(cx,cz,d,hw-.14,fo); box(gC,.07,.16,.07,0x9a5b3a,jx,GROUND_Y+.08,jz); }
    else if (p < .6){ lb(.16,.1,.12,0xb5a284,cx,cz,d,hw-.16,GROUND_Y+.05,fo); lb(.12,.09,.1,0xa8977f,cx,cz,d,hw-.3,GROUND_Y+.045,fo+.03); }
    else if (p < .8) lb(.24,.03,.18,0x6f5a44,cx,cz,d,-hw+.2,GROUND_Y+.02,fo-.02);
    const tentKey = A >= 4 ? 'tribal' : A >= 2 ? 'family' : 'shelter';
    window.MannaModels?.mount(T3, tentKey, {
      x:cx, y:GROUND_Y + yo(cx,cz), z:cz, yaw:d*PI/2, width:Wd, depth:Dp,
      height:(v === 4 ? .8*Hs : v === 5 ? .58*Hs : v === 6 ? Wd*.9*.707 : v === 2 ? .45*Hs+.32 : .45*Hs+.08),
    }, T3.children.slice(tentFallbackStart));
    // tribe flag: pole, cloth, cream emblem square and a tail (§10h)
    const tname = tentTribe.get(t.x+","+t.z) || tribeNameOf(cx,cz);
    mem.forEach(q => q.tribe = tname);
    const col = tribeColour(tname);
    const topY = v === 4 ? GROUND_Y+.8*Hs : v === 5 ? GROUND_Y+.58*Hs : v === 6 ? GROUND_Y-.02+Wd*.9*.707+.03 : v === 2 ? y0+.32 : y0+.08,
      ph = .5 + (ch ? .28 : 0) + (sz >= 3 ? .1 : 0), k2 = ch ? 1.35 : 1;
    box(gB,.025,ph,.025,WOOD,cx,topY+ph/2,cz);
    // the flag group sits at the pole TOP (pole spans topY..topY+ph, and
    // box() adds the terrain offset yo internally), so the cloth is fixed
    // to the top of the pole instead of floating halfway down it.
    const fg = new THREE.Group();
    fg.position.set(cx, topY + yo(cx,cz) + ph, cz);
    fg.rotation.y = d*PI/2;
    T3.add(fg);
    const fm = (w,h,c,lx,yy) => {
      const mm = new THREE.Mesh(gB, M(c));
      mm.scale.set(w,h,.02); mm.position.set(lx,yy,0); mm.castShadow = true;
      fg.add(mm);
    };
    fm(.3*k2,.18*k2,col,.16*k2,-.09*k2);
    fm(.12*k2,.1*k2,0xf5e9c8,.1*k2,-.09*k2);
    fm(.1*k2,.09*k2,col,.34*k2,-.1*k2);
    flags.push({ g:fg, r0:d*PI/2, ph:whash(absTileX(t.x),absTileY(t.z))*6 });
  }
  // ---- fires, hearth stones, sheep folds — example campfire at each hearth
  for (const f of nodes.filter(q => q.t === 'fire' && placementGroundSafe(q.x,q.z,.7))){
    const parts = buildExampleFire(.26, f.role === 'ring');
    parts.gp.position.set(WT(f.x), gyAt(f.x,f.z), WT(f.z));
    T3.add(parts.gp);
    campFires.push(parts);
  }
  for (const f of nodes.filter(q => q.t === 'fold' && placementGroundSafe(q.x,q.z,.7))){
    const cx = WT(f.x), cz = WT(f.z);
    for (const [a,b] of D4) box(gB,a?.05:.86,.14,b?.05:.86,0x66763f,cx+a*.42,GROUND_Y+.07,cz+b*.42);
    for (let i=0;i<3;i++) box(gS,.13,.09,.17,0xe8e2d0,cx+(i-1)*.22,GROUND_Y+.1,cz+((i*7)%3-1)*.2,i);
  }
  // ---- sentry walls: dry-stone with thorn brush; neighbour mask picks segments (§5.6)
  const ex = nodes.filter(q => q.t !== 'wall');
  const CC = ex.length ? [ex.reduce((s,q) => s+q.x,0)/ex.length, ex.reduce((s,q) => s+q.z,0)/ex.length] : [CAMP.x-.5, CAMP.y-.5];
  let cur = 1;
  const pal = (cx,cz,a,b) => {
    const hh = .5+.15*cur;
    for (let i=0;i<4;i++) box(gC,.05,hh,.05,WOOD,cx+a*(.14+i*.1),GROUND_Y+hh/2,cz+b*(.14+i*.1));
    box(gB,a?.5:.04,.05,b?.5:.04,WOOD2,cx+a*.25,GROUND_Y+hh*.5,cz+b*.25);
  };
  const stone = (x,z,w,d) => {
    const L = cur, hs = [[.16,.13],[.2,.18,.16],[.22,.2,.18,.16]][L-1], tk2 = 1+.1*(L-1);
    let y = GROUND_Y;
    hs.forEach((h,i) => {
      const sc2 = i ? 1-.04*i : 1;
      box(gB, w*sc2*(w<.4?tk2:1), h, d*sc2*(d<.4?tk2:1), i%2 ? 0xb9a98f : 0xa8977f, x, y+h/2, z);
      y += h;
    });
    if (L === 1) box(gS,w*.5,.09,d*.5,0x66763f,x,GROUND_Y+.32,z);
    else for (const s of [-1,1]){
      const ax = w>.4?1:0, az = d>.4?1:0;
      if (L === 2) box(gB,.06,.2,.06,WOOD,x+ax*s*w*.25,y+.1,z+az*s*d*.25);
      else box(gB,ax?.14:w,.14,az?.14:d,0xc9a46c,x+ax*s*w*.28,y+.07,z+az*s*d*.28);
    }
  };
  for (const nd of nodes.filter(q => q.t === 'wall')){
    cur = nd.s||1;
    // Level 1 is a simple marked watch position; level 2 gains timber
    // shelter and a palisade. Stonework only appears with the paid third level.
    if(cur<3){
      const cx=WT(nd.x),cz=WT(nd.z);
      if(cur===1){
        box(gB,.75,.025,.75,0xaa946a,cx,GROUND_Y+.0125,cz);
        box(gB,.045,.95,.045,WOOD,cx,GROUND_Y+.475,cz);
        box(gB,.32,.2,.03,0xa8322a,cx+.16,GROUND_Y+.79,cz);
        box(gB,.2,.13,.16,0xb8996a,cx+.22,GROUND_Y+.065,cz+.23);
      }else{
        for(const a of [-.27,.27])for(const b of [-.27,.27])box(gB,.075,.88,.075,WOOD,cx+a,GROUND_Y+.44,cz+b);
        box(gB,.77,.09,.77,0x8a6a40,cx,GROUND_Y+.88,cz);
        box(gB,.64,.045,.64,0xb8996a,cx,GROUND_Y+.025,cz);
        for(const a of [-.3,.3])box(gB,.07,.42,.72,WOOD,cx+a,GROUND_Y+.21,cz);
        box(gB,.055,.4,.055,WOOD,cx,GROUND_Y+1.08,cz);
        box(gB,.28,.18,.03,0xa8322a,cx+.14,GROUND_Y+1.22,cz);
      }
      continue;
    }
    const x = nd.x, z = nd.z, cx = WT(x), cz = WT(z),
      m = D4.map(([a,b]) => { const k = K(x+a,z+b); return (k === K_SENTRY || k === K_TOWER) ? 1 : 0; }),
      n = m[0]+m[1]+m[2]+m[3];
    nd.links = m;
    const sv = Math.floor(whash(x+3,z+47)*3), pw = .38+.12*whash(x+9,z+21);
    let topH = [.29,.54,.76][cur-1];
    if (sv === 0) stone(cx,cz,pw,pw);
    else if (sv === 1){
      box(gC,pw*.6,topH,pw*.6,0xa8977f,cx,GROUND_Y+topH/2,cz);
      box(gC,pw*.68,.08,pw*.68,0xb9a98f,cx,GROUND_Y+topH,cz);
    } else {
      const ph2 = .6+.15*cur;
      for (const sa of [-1,1]) for (const sb of [-1,1]) box(gB,.06,ph2,.06,WOOD,cx+sa*.14,GROUND_Y+ph2/2,cz+sb*.14);
      box(gP,.5,.28,.5,0x8a6a40,cx,GROUND_Y+ph2+.14,cz,PI/4);
      topH = ph2+.3;
    }
    D4.forEach(([a,b],d) => {
      if (m[d]){
        (sv === 2 ? pal(cx,cz,a,b) : stone(cx+a*.25,cz+b*.25,a?.5:.3,b?.5:.3));
        const pa = b?1:0, pb = a?1:0, sgn = ((x-CC[0])*pa + (z-CC[1])*pb) >= 0 ? 1 : -1;
        box(gS,a?.42:.1,cur>1?.12:.1,b?.42:.1,0x66763f,cx+a*.25+pa*sgn*(cur>1?.22:.14),GROUND_Y+(cur>1?.06:.3),cz+b*.25+pb*sgn*(cur>1?.22:.14));
        box(gB,a?.5:.14,.07,b?.5:.14,0x9a8a74,cx+a*.25-pa*sgn*.2,GROUND_Y+.035,cz+b*.25-pb*sgn*.2);
      }
    });
    {
      let o = 0, bs = -9;
      D4.forEach(([a,b],d) => {
        const s = a*(x-CC[0]) + b*(z-CC[1]);
        if (s > bs){ bs = s; o = d; }
      });
      const [oa,ob] = D4[o];
      if (!m[o]) stone(cx+oa*.36,cz+ob*.36,oa?.2:.86,ob?.2:.86);
    }
    if (n <= 1){
      const hp = topH;
      box(gB,.07,.7,.07,WOOD,cx,GROUND_Y+hp+.35,cz);
      box(gB,.3,.18,.03,0xa8322a,cx+.17,GROUND_Y+hp+.6,cz);
    } else if (n >= 3){
      const hp = topH;
      box(gB,.14,.14,.14,0,cx,GROUND_Y+hp+.1,cz,0,0,0,MG(0xffc34a));
    }
  }
  // ---- watch towers: WFC arrow slits / log beam ends per face (§5.7)
  const sl = new Map();
  for (const nd of nodes.filter(q => q.t === 'tower'))
    for (let l=0;l<nd.n;l++) for (let f=0;f<4;f++)
      sl.set([nd.x,nd.z,l,f]+"", { x:nd.x, z:nd.z, l, f, v:null, dom:{ S:2, B:1, O:1 } });
  for (const s of sl.values()){
    const c = scache.get([s.x,s.z,s.l,s.f]+"");
    if (c) s.v = c;
  }
  for (const s of sl.values()) if (s.v)
    for (const dl of [1,-1]){
      const n = sl.get([s.x,s.z,s.l+dl,s.f]+"");
      if (n && !n.v) delete n.dom[s.v];
    }
  const op = [...sl.values()].filter(s => !s.v);
  while (op.length){
    let b = null, be = 1e9;
    for (const s of op){ const e = Object.keys(s.dom).length + r()*.1; if (e < be){ be = e; b = s; } }
    const ks = Object.keys(b.dom);
    let tot = 0; ks.forEach(k => tot += b.dom[k]);
    let u = r()*tot;
    b.v = ks.length ? ks[0] : 'O';
    for (const k of ks){ u -= b.dom[k]; if (u <= 0){ b.v = k; break; } }
    op.splice(op.indexOf(b), 1);
    for (const dl of [1,-1]){
      const n = sl.get([b.x,b.z,b.l+dl,b.f]+"");
      if (n && !n.v) delete n.dom[b.v];
    }
  }
  scache = new Map([...sl].map(([k,s]) => [k, s.v]));
  for (const nd of nodes.filter(q => q.t === 'tower')){
    // The first two tiers are visibly timber platforms, not unpurchased
    // stone fortifications. Each paid level adds a distinct floor.
    if(nd.n<=2){
      const n=nd.n,cx=WT(nd.x),cz=WT(nd.z),h=n*TL;
      for(const a of [-.34,.34])for(const b of [-.34,.34])box(gB,.10,h+.26,.10,WOOD,cx+a,GROUND_Y+(h+.26)/2,cz+b);
      for(let level=1;level<=n;level++){
        const y=GROUND_Y+level*TL;
        box(gB,.90,.10,.90,0xb8996a,cx,y,cz);
        for(const d of [-1,1]){
          box(gB,.08,.08,.85,WOOD2,cx+d*.43,y+.25,cz);
          box(gB,.85,.08,.08,WOOD2,cx,y+.25,cz+d*.43);
        }
      }
      for(const a of [-.14,.14])box(gB,.055,h+.14,.055,WOOD,cx+a,GROUND_Y+(h+.14)/2,cz+.49);
      for(let k=0;k<n*3;k++)box(gB,.32,.045,.045,WOOD2,cx,GROUND_Y+.18+k*TL/3,cz+.49);
      if(n===2){
        for(const a of [-.34,.34])for(const b of [-.34,.34])box(gB,.065,.55,.065,WOOD,cx+a,GROUND_Y+h+.28,cz+b);
        box(gP,1.08,.44,1.08,0xa9894f,cx,GROUND_Y+h+.65,cz,PI/4);
      }
      box(gB,.05,.5,.05,WOOD,cx+.35,GROUND_Y+h+.28,cz+.35);
      box(gB,.26,.17,.03,0xa8322a,cx+.48,GROUND_Y+h+.44,cz+.35);
      continue;
    }
    const towerStart = T3.children.length;
    const x = nd.x, z = nd.z, n = nd.n, cx = WT(x), cz = WT(z),
      tv = Math.floor(whash(x+13,z+29)*3), t2 = Math.floor(whash(x+31,z+17)*4),
      tp = [.05,.02,.07][tv], wc = [0xc9a46c,0xb8b0a0,0xe3d7bb][tv], wb = [0x9d8c75,0x8f8878,0xa89a80][tv],
      rd2 = whash(x+53,z+11) < .4, fpT = .8+.2*whash(x+61,z+7),
      gd = nd.role === 'gate' ? D4.findIndex(([a,b]) => K(x+a,z+b) === K_SENTRY) : -1;
    for (let l=0;l<n;l++){
      const y0 = GROUND_Y+l*TL, w = (.92-tp*l)*fpT;
      rd2 ? box(gC,w/2,TL,w/2,l?wc:wb,cx,y0+TL/2,cz) : box(gB,w,TL,w,l?wc:wb,cx,y0+TL/2,cz);
      if (rd2 && l && tv) box(gC,w/2+.015,.05,w/2+.015,tv===2?WOOD:0xcfc8b6,cx,y0+.03,cz);
      if (tv === 2 && l && !rd2) box(gB,w+.03,.05,w+.03,WOOD,cx,y0+.03,cz);
      if (tv === 1 && l && !rd2) box(gB,w+.02,.04,w+.02,0xcfc8b6,cx,y0+TL*.5,cz);
      if (tv === 2 && !l && !rd2) for (const sx of [-1,1]) for (const sz of [-1,1]) box(gB,.14,TL*.8,.14,wb,cx+sx*(w/2),GROUND_Y+TL*.4,cz+sz*(w/2));
      if (!l){
        rd2 ? box(gC,w/2+.04,.12,w/2+.04,0x8a7a65,cx,GROUND_Y+.06,cz) : box(gB,w+.08,.12,w+.08,0x8a7a65,cx,GROUND_Y+.06,cz);
      }
      D4.forEach(([a,b],f) => {
        const v = sl.get([x,z,l,f]+"").v, o = w/2+.01;
        if (v === 'S') box(gB,a?.04:.07,.3,b?.04:.07,0x2a2018,cx+a*o,y0+TL*.58,cz+b*o);
        else if (v === 'B') for (const sg of [-1,1]) box(gB,a?.16:.07,.07,b?.16:.07,WOOD,cx+a*(o+.03)+(a?0:sg*.2),y0+TL*.82,cz+b*(o+.03)+(b?0:sg*.2));
      });
    }
    if (gd >= 0){
      const [a,b] = D4[gd];
      box(gB,a?.05:.3,.42,b?.05:.3,0x241a12,cx+a*(.46*fpT),GROUND_Y+.21,cz+b*(.46*fpT));
      box(gB,a?.1:.46,.07,b?.1:.46,WOOD,cx+a*(.46*fpT),GROUND_Y+.45,cz+b*(.46*fpT));
    }
    const y = GROUND_Y+n*TL, tw = (.92-tp*(n-1))*fpT+.1;
    let ld = D4.findIndex(([a,b],d) => !K(x+a,z+b) && d !== gd);
    if (ld < 0) ld = gd === 0 ? 1 : 0;
    rd2 ? box(gC,tw*.58,.08,tw*.58,0xb8996a,cx,y,cz) : box(gB,tw+.08,.08,tw+.08,0xb8996a,cx,y,cz);
    if (rd2){
      box(gC,tw*.55,.18,tw*.55,wc,cx,y+.13,cz);
      box(gC,tw*.45,.02,tw*.45,0x6b5a3a,cx,y+.225,cz);
      for (let i=0;i<8;i++){
        const an = i*PI/4;
        box(gB,.14,t2===1?.45:.2,.14,wc,cx+Math.cos(an)*tw*.5,y+(t2===1?.3:.2),cz+Math.sin(an)*tw*.5,-an);
      }
    } else D4.forEach(([a,b]) => box(gB,a?.08:tw,.16,b?.08:tw,wc,cx+a*tw/2,y+.12,cz+b*tw/2));
    if (!rd2) for (const sx of [-1,1]) for (const sz of [-1,1]) box(gB,.18,t2===1?.5:.26,.18,wc,cx+sx*tw/2,y+(t2===1?.29:.17),cz+sz*tw/2);
    const [la,lb2] = D4[ld];
    for (const sg of [-1,1]) box(gB,.05,n*TL+.2,.05,WOOD,cx+la*(.46*fpT+.04)+(la?0:sg*.12),GROUND_Y+(n*TL+.2)/2,cz+lb2*(.46*fpT+.04)+(lb2?0:sg*.12));
    for (let k=0;k<n*3;k++) box(gB,la?.04:.28,.04,lb2?.04:.28,WOOD,cx+la*(.46*fpT+.04),GROUND_Y+.2+k*.23,cz+lb2*(.46*fpT+.04));
    if (nd.role === 'beacon'){
      box(gC,.2,.14,.2,0x333333,cx,y+.12,cz);
      const bfire = buildExampleFire(.16);
      bfire.gp.position.set(cx, GROUND_Y + n*TL + .19 + yo(cx,cz), cz);
      T3.add(bfire.gp);
      campFires.push(bfire);
    } else {
      for (const sx of [-1,1]) for (const sz of [-1,1]) box(gB,.05,.5,.05,WOOD,cx+sx*tw*.42,y+.33,cz+sz*tw*.42);
      if (rd2) box(gCone,tw*.62,.7,tw*.62,0xa9894f,cx,y+.95,cz);
      else if (t2 === 1) box(gP,tw+.3,.8,tw+.3,0xa9894f,cx,y+.9,cz,PI/4);
      else if (t2 === 3) box(gB,tw*.8,tw*.8,tw+.1,0xb8472f,cx,y+.55,cz,(x+z)%2?PI/2:0,0,PI/4);
      else if (t2 === 2){ box(gB,tw+.3,.16,tw+.3,WOOD,cx,y+.08,cz); box(gB,tw+.14,.07,tw+.14,0x8a6a40,cx,y+.6,cz); }
      else box(gB,tw+.14,.07,tw+.14,0xa9894f,cx,y+.6,cz);
    }
    if (nd.role !== 'beacon') window.MannaModels?.mount(T3, 'tower', {
      x:cx, y:GROUND_Y+yo(cx,cz), z:cz, width:.95, depth:.95, height:n*TL+.58,
    }, T3.children.slice(towerStart));
    if (nd.role === 'gate'){
      box(gB,.04,.7,.04,WOOD,cx+tw/2,y+.5,cz+tw/2);
      box(gB,.28,.16,.03,0xa8322a,cx+tw/2+.15,y+.72,cz+tw/2);
    }
    for (const [dx2,dz2] of [[2,0],[0,2]])
      if (K(x+dx2,z+dz2) === K_TOWER && lvl[x+dx2][z+dz2] === n && ter[x+dx2][z+dz2] === ter[x][z] && !K(x+dx2/2,z+dz2/2)){
        box(gB,dx2?1:.24,.06,dz2?1:.24,WOOD2,cx+dx2/2,y+.03,cz+dz2/2);
        for (const sg of [-1,1]) box(gB,dx2?1:.03,.03,dz2?1:.03,0xd8c8a0,cx+dx2/2+(dx2?0:sg*.12),y+.2,cz+dz2/2+(dx2?sg*.12:0));
      }
  }
  // The central site footprint remains reserved in every narrative phase.
  buildCampCentre();
  // ---- pens: low fence, one tile gate, trough with water, hay (§5.10)
  for (const pn of pens){
    const xa = WT(pn.x0)-.5, xb = WT(pn.x0+2)+.5, za = WT(pn.z0)-.5, zb = WT(pn.z0+1)+.5;
    const gz = pn.sgn < 0 ? za : zb, g0 = WT(pn.x0+1)-.5, g1 = WT(pn.x0+1)+.5, zm = (za+zb)/2;
    const fp = (x,z,h) => box(gB,.06,h,.06,WOOD,x,GROUND_Y+h/2,z);
    for (let i=0;i<=6;i++){ fp(xa+i*.5,za,.34); fp(xa+i*.5,zb,.34); }
    for (let j=1;j<4;j++){ fp(xa,za+j*.5,.34); fp(xb,za+j*.5,.34); }
    for (const hy of [.14,.27]){
      for (const zz of [za,zb]){
        if (zz === gz){
          box(gB,g0-xa,.04,.03,WOOD2,(xa+g0)/2,GROUND_Y+hy,zz);
          box(gB,xb-g1,.04,.03,WOOD2,(g1+xb)/2,GROUND_Y+hy,zz);
        } else box(gB,xb-xa,.04,.03,WOOD2,(xa+xb)/2,GROUND_Y+hy,zz);
      }
      box(gB,.03,.04,zb-za,WOOD2,xa,GROUND_Y+hy,zm);
      box(gB,.03,.04,zb-za,WOOD2,xb,GROUND_Y+hy,zm);
    }
    fp(g0,gz,.55); fp(g1,gz,.55);
    const pcx = WT(pn.x0+1), pcz = WT(pn.z0)+.5;
    box(gB,.5,.1,.16,0x7a5a3a,pcx-1,GROUND_Y+.05,pcz-pn.sgn*.7);
    box(gB,.42,.02,.1,0x4a9ab8,pcx-1,GROUND_Y+.105,pcz-pn.sgn*.7);
    box(gB,.34,.14,.22,0xd8c07a,pcx+1.05,GROUND_Y+.07,pcz-pn.sgn*.7);
  }
  // Render persistent physical ruins on both the ordinary journey and inspection.
  for(const site of damageSites)if(inMap(Math.round(site.x),Math.round(site.y))&&placementGroundSafe(Math.round(site.x),Math.round(site.y),.25))buildCampDamagePiece(site);
  // ---- dressing: palms, grass tufts, scrub, rocks (hash driven, §5.9/§10g)
  const occS = new Set([...nodes.map(q => q.x+","+q.z),...damageCells]);
  const courtApron = tabernaclePad();
  for (let x=0;x<N;x++) for (let z=0;z<N;z++){
    if (courtApron(x,z) || occS.has(x+","+z) || kind[x][z] || nodeCells.has(x+","+z)) continue;
    const h = whash(x,z), cx = WT(x), cz = WT(z);
    const ox = (whash(z,x)-.5)*.4, oz = (whash(x+5,z+1)-.5)*.4, gt = gtype[x][z];
    if (palm[x][z]){
      if (felled.has(x+","+z)) drawStump(x, z, cx+ox, cz+oz);
      else drawTree(x, z, cx+ox, cz+oz);
    }
    else if (gt === 1){
      if (h < .6) for (let i=0;i<3;i++)
        box(gB,.03,.12+.06*((i+Math.floor(h*7))%2),.03,0x5f9a3a,cx+(i-1)*.18+ox*.3,GROUND_Y+.07,cz+((i*.37+h)%.5-.25),h*9+i);
    } else if (gt === 0 && dune[x][z] < 0){
      const bio = geoCharAt(absTileX(x), absTileY(z));
      // Scrubland cells carry dense dry brush; open desert stays sparse.
      const scrubLim = bio === 'C' ? .5 : .12;
      if (h < scrubLim) box(gS,.22,.14,.22, bio === 'C' && h > scrubLim*.55 ? 0x8a7a3a : 0x7d8a4a, cx+ox, GROUND_Y+.05, cz+oz);
    }
  }
  // ---- dunes: multi-tile groups, each tile a mound joined to its neighbours;
  // tiles leaning on a cliff pile higher and drift toward the rock face
  // (Desert Outpost v8 §terrain), with a pale sun-bleached crest cap.
  refreshDuneDrifts();
  const dcol = [0xdcb67c,0xe3c088,0xd6ad72], dcrest = 0xead2a0;
  for (const dn of dunes){
    const col = dcol[dn.id%3];
    const free = (x,z) => inMap(x,z) && !courtApron(x,z) && !kind[x][z] && !occS.has(x+","+z) && dune[x][z] === dn.id;
    for (const [x,z] of dn.cells){
      if (!free(x,z)) continue;
      let nb = 0;
      for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])
        if (inMap(x+a,z+b) && dune[x+a][z+b] === dn.id) nb++;
      const cd = dcl[x][z];
      const hh = (.16+.045*nb)*(cd ? 1.35 : 1)*(0.92+whash(x+3,z+7)*.16), cx = WT(x), cz = WT(z);
      box(gS,.62,hh,.62,col,cx+(cd ? cd[0]*.14 : 0),GROUND_Y,cz+(cd ? cd[1]*.14 : 0),whash(x,z)*6);
      if (cd) box(gS,.46,hh*.9,.46,col,cx+cd[0]*.42,GROUND_Y,cz+cd[1]*.42,whash(z,x)*6);
      else box(gS,.34,.05,.34,dcrest,cx,GROUND_Y+hh-.01,cz,whash(x,z)*6);
      for (const [a,b] of [[1,0],[0,1],[1,1],[1,-1]])
        if (free(x+a,z+b)) box(gS,.5,hh*.92,.5,col,cx+a/2,GROUND_Y,cz+b/2,whash(x+a,z+b)*6);
    }
  }
  // stone footings under pieces on sloping ground
  for (const q of nodes)
    if ((q.t === 'tent' || q.t === 'wall' || q.t === 'tower') && inMap(q.x,q.z) && FD[q.x][q.z] > .03){
      const f = FD[q.x][q.z]+.05;
      box(gB,1,f,1,0x8a7a65,WT(q.x),GROUND_Y+.02-f/2,WT(q.z));
    }
  // Capture ownership synchronously before any cached GLTF promise attaches.
  trackTransientScene(T3);
  spawnFlocks();
}

/* ---- tree and rock variation (hash driven so they never move, §10g) ---- */
const TRCOL = [0x7a5a3a,0x6a4a2e,0x8a6a40], FRCOL = [0x5f8a3a,0x4f7a32,0x6f9a45];
const treeType = (x,z) => Math.floor(whash(x+17,z+29)*(gtype[x][z] === 1 ? 4 : 6));
function drawTree(x, z, cx, cz){
  const tt = treeType(x,z), h3 = whash(x+19,z+5), tc = TRCOL[Math.floor(h3*3)], fc = FRCOL[Math.floor(whash(x+23,z+11)*3)];
  const fr = (n,y,rad,drop,ox0,oz0) => {
    for (let i=0;i<n;i++){
      const a = i*PI*2/n + h3*3;
      box(gB,.55,.03,.12,fc,cx+ox0+Math.cos(a)*rad,GROUND_Y+y,cz+oz0-Math.sin(a)*rad,a,0,-drop);
    }
  };
  if (tt === 0){
    const H = .95+h3*.25;
    box(gC,.07,H,.07,tc,cx,GROUND_Y+H/2,cz); fr(7,H+.01,.24,.45,0,0);
    for (let i=0;i<3;i++) box(gB,.07,.1,.07,0x7a4a22,cx+(i-1)*.07,GROUND_Y+H-.08,cz+.05);
  } else if (tt === 1){
    const H = .55+h3*.15;
    box(gC,.09,H,.09,tc,cx,GROUND_Y+H/2,cz); fr(8,H+.01,.2,.6,0,0);
  } else if (tt === 2){
    box(gC,.07,.55,.07,tc,cx,GROUND_Y+.27,cz,0,0,.18);
    box(gC,.06,.5,.06,tc,cx+.12,GROUND_Y+.78,cz,0,0,-.12);
    fr(6,1.05,.24,.45,.17,0);
  } else if (tt === 3){
    box(gC,.07,1,.07,tc,cx-.08,GROUND_Y+.5,cz);
    box(gC,.06,.7,.06,tc,cx+.1,GROUND_Y+.35,cz+.05);
    fr(6,1.01,.22,.45,-.08,0); fr(5,.71,.2,.5,.1,.05);
  } else if (tt === 4){
    box(gC,.05,.55,.05,tc,cx,GROUND_Y+.27,cz,0,0,.08);
    box(gS,.4,.09,.36,0x7d9a45,cx+.03,GROUND_Y+.6,cz,h3*6);
    box(gS,.26,.07,.24,0x6f8a3c,cx-.06,GROUND_Y+.68,cz+.03,h3*4);
  } else {
    box(gC,.06,.35,.06,tc,cx,GROUND_Y+.17,cz,0,.15,.12);
    for (let i=0;i<3;i++) box(gS,.2-i*.03,.16,.2-i*.03,[0x7d8a4a,0x8a9a5a,0x6f7f42][i],cx+(i-1)*.13,GROUND_Y+.42+(i%2)*.08,cz+(i-1)*.04);
  }
}
/* A felled palm leaves a low stump with a pale sawn face (§10g). */
function drawStump(x, z, cx, cz){
  const h3 = whash(x+19, z+5);
  box(gC,.12,.1,.12,0x8a6a45,cx,GROUND_Y+.05,cz,h3*6);
  box(gS,.09,.02,.09,0xb89a6a,cx,GROUND_Y+.101,cz,h3*6);
}
function igniteTents(count = 1, reason = 'A tent is burning after the raid. It will smoulder for a while.',targets=null){
  const now = performance.now()/1000;
  const candidates = [];
  for (const st of structures) if (st.kind === 'tent') candidates.push({ ref:st, x:st.x, y:st.y });
  for (const d of campTents) candidates.push({ ref:d, x:d.x, y:d.y });
  const free = candidates.filter(c => (!targets||targets.includes(c.ref))&&!tentFires.some(f => f.ref === c.ref));
  let lit = 0;
  for (let i=0;i<count && free.length;i++){
    const pick = free.splice(Math.floor(Math.random()*free.length), 1)[0];
    tentFires.push({ ref:pick.ref, x:pick.x, y:pick.y, start:now, until:now + 26 + Math.random()*22, phase:Math.random()*6.28 });
    // Tactical target fires were already settled against their actual snapshot.
    // Perimeter and unrest fires also leave real repair work, without a second hit.
    if(!targets&&typeof recordCampRepair==='function')recordCampRepair(pick.ref,Math.min(.75,(pick.ref.integrity??1)*.75),{base:campTents.includes(pick.ref)});
    lit++;
  }
  if (lit){
    playSfx('hurt', 0.18);
    haptic(18);
    say(t(reason));
  }
  return lit;
}

