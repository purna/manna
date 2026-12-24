const cv = $('c');   // input + HUD overlay: screen-space effects draw here
let g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;

/* ---- Desert Outpost world engine (three.js orthographic isometric) ----
   The tilemap system is gone. Following examples/Desert Outpost_v5.html and
   its Migration Guide, the world is one blended vertex-coloured ground mesh
   plus hash-stable procedural pieces rebuilt from tile data after every
   edit. The 2D canvas above it keeps only screen-space feedback (pops,
   flights, markers) projected from the 3D camera. */
const R3 = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true });
R3.setPixelRatio(Math.min(devicePixelRatio, 2));
R3.shadowMap.enabled = true;
const S3 = new THREE.Scene();
S3.background = new THREE.Color(0xf0d7a4);
const CAM = new THREE.OrthographicCamera();

/* View: a fixed 35° iso projection whose yaw turns in smooth quarter steps,
   a wheel zoom and drag-to-pan of the camera target (Desert Outpost style).
   settledYaw() keeps the old quarter-turn semantics so screen-relative
   walking and the compass behave exactly as before. */
const view = { rot: 0 };
const VIEW_QUARTER = Math.PI/2;
let yaw = VIEW_QUARTER/2, yawT = VIEW_QUARTER/2, zoom3 = .85, zoomT3 = .85;
const tgt = { x: 0, z: .5 };
function proj3(){
  const a = Math.max(1, W) / Math.max(1, H), v = 9.5/zoom3;
  CAM.left = -v*a; CAM.right = v*a; CAM.top = v; CAM.bottom = -v;
  CAM.near = .1; CAM.far = 650;
  CAM.updateProjectionMatrix();
}
function cam3(dt){
  // dt = 0 (a UI panel is open) holds the camera easing as well as the world.
  const k = dt > 0 ? Math.min(1, dt*8) : 0;
  yaw += (yawT - yaw)*k;
  // Zoom glides toward its target the same way the yaw does.
  if (k > 0 && Math.abs(zoomT3 - zoom3) > .002){
    zoom3 += (zoomT3 - zoom3)*k;
    proj3();
  }
  const el = .6155, d = 210;
  CAM.position.set(tgt.x + Math.cos(yaw)*Math.cos(el)*d, Math.sin(el)*d, tgt.z + Math.sin(yaw)*Math.cos(el)*d);
  CAM.lookAt(tgt.x, 0, tgt.z);
}
function settledYaw(){ return view.rot*VIEW_QUARTER; }
function rotateView(dir){
  view.rot = ((view.rot + dir) % 4 + 4) % 4;
  yawT = VIEW_QUARTER/2 + view.rot*VIEW_QUARTER;
  playSfx('click', 0.1);
}
function zoomView(factor){
  zoomT3 = clamp(zoomT3 * factor, .075, 2.4);
}
/* Walk mode keeps Moses centred: the camera target is exactly him, any
   drag-pan offset glides back to zero, and dragging does not pan. */
function walkCentred(){
  return state.mode === 'playing' && state.clickMode === 'walk' && !state.buildMode && !campPlanningPaused() && !(typeof journeyFreeCamera!=='undefined'&&journeyFreeCamera);
}
/* Selecting Walk refocuses the camera on Moses, like the player-following
   camera of the previous version: drop any drag-pan offset and glide in
   close so he is centred and clearly visible. */
function focusPlayer(){
  if(typeof journeyFreeCamera!=='undefined')journeyFreeCamera=false;
  camX = 0; camY = 0;
  zoomT3 = 1.7;
}
/* World position of a tile centre: W(i) = i - N/2 + .5 (Migration Guide §2). */
const WT = i => i - N/2 + .5;

const _v3 = new THREE.Vector3();
/* World -> overlay-canvas screen position, for pops, flights and markers. */
function W2S(x, y){
  _v3.set(WT(x), gyAt(x, y), WT(y)).project(CAM);
  return { x: (_v3.x*.5 + .5)*W, y: (-_v3.y*.5 + .5)*H, z: _v3.z };
}
/* Picking: raycast the ground mesh, falling back to the ground plane. */
const _ray = new THREE.Raycaster(), _nd = new THREE.Vector2();
function screenToWorld(sx, sy){
  _nd.set(sx/Math.max(1,W)*2 - 1, -(sy/Math.max(1,H))*2 + 1);
  _ray.setFromCamera(_nd, CAM);
  let p = null;
  if (groundMeshes.length){
    // Only the exact dense ground meshes are pickable; the separate low
    // visual meshes never alter cursor/terrain intersection or constraints.
    const hit = _ray.intersectObjects(groundMeshes, false);
    if (hit.length) p = hit[0].point;
  }
  if (!p && Math.abs(_ray.ray.direction.y) > 1e-5){
    const t = (_ray.ray.origin.y - GROUND_Y) / -_ray.ray.direction.y;
    if (Number.isFinite(t) && t > 0) p = _ray.ray.origin.clone().addScaledVector(_ray.ray.direction, t);
  }
  if (!p) return { x: state.player.x, y: state.player.y };
  return { x: p.x + N/2 - .5, y: p.z + N/2 - .5 };
}
function viewPivot(){ return W2S(state.player.x, state.player.y); }

function resize(){
  DPR = perfActive ? 1 : Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  cv.width = Math.floor(W * DPR);
  cv.height = Math.floor(H * DPR);
  g.setTransform(DPR,0,0,DPR,0,0);
  R3.setSize(W, H, false);
  proj3();
}
window.addEventListener('resize', resize);

