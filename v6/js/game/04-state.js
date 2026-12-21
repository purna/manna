/* ------------------------------ state -------------------------------- */

/* Bump APP_VERSION every time a new build ships; it shows bottom-left. */
const APP_VERSION = '0.6.0';

const state = {
  mode:'menu', day:1, hour:5.25, stationIndex:0, visited:new Set(), routeLog:[],
  player:{ x:CAMP.x, y:CAMP.y, tx:null, ty:null, moving:false },
  health:100, hunger:100, hydration:100, warmth:100, stamina:100, faith:68,
  manna:0, waterskin:0, campWater:34, silver:18,
  score:0, speed:1, muted:false, musicOn:true, sfxOn:true, reducedMotion:false,
  wood:0, stone:0, wool:0, sick:0, rot:0, calf:0, raidSpawned:false, order:'Optimal',
  campFed:false, lastFoodShort:0, lastWaterShort:0, stationWarnCd:0,
  defenseStore:{ sentry:0, tower:0 }, areaHarvest:0, campSupply:null, crewHarvest:null, collectionHistory:[], campSites:[], armyCasualties:0, foeCamp:null, foesDefeated:[],
  stationVisits:{},
  raiderCamp:null, pendingSiegeRaid:false,
  lastMuster:null,   // the last tribal muster the player drafted { byTribe }
  watchOrder:null,   // the standing watch: defenders tribe by tribe { byTribe }
  gateBand:null, harvestMod:1, courtNeglect:0, courtNeglectDay:0,
  tribeStats: seedTribeStats(),
  monthTracking:null, yearTracking:null, dayTracking:null, lastReport:null,
  events:{ rock:false, law:false, calf:false, jordan:false }, story:MannaStory.newProgress(),
  tutorialStep:-1, tutorialDone:false, tutorialCampSeen:false,
  buildMode:null, clickMode:'walk', mouseWorld:null, raidDefense:null,
  keys:{}, log:[], explored:new Set(), exploreTimer:0,
  duskDone:false, nightDone:false, mannaSpawned:false,
  interaction:null, lastHud:0, started:false, endShown:false,
  focusStation:null,
  worldSeed: DEFAULT_WORLD_SEED, worldN: N0, blueprints:[null,null,null], raidLog:[], raidSeed:1, dayLog:[], dayAttacks:[], lastHaltOrder:0, haltScene:null,
  tribeRoles: seedTribeRoles(), roleDay: 0, weekly:null,
  layoutEdit:null, layoutUndo:[], layoutRedo:[], trial:null, haptics:true, sharedJourney:null
};

let camX = 0, camY = 0;   // drag-pan offset for the camera target (world units)
let last = 0, music = null;
let builtWorldSeed = null;

function currentStation(){ return STATIONS[state.stationIndex] || null; }

/* The route is not fixed: from each camp the pillar chooses among the three
   nearest places not yet visited, so the tribes criss-cross the wilderness
   and come to know it all. The Jordan closes the journey — Kadesh-Barnea
   penultimate, the Plains of Moab last. */
function pickNextStation(from){
  const here = from || CAMP;
  const unvisited = STATIONS.map((st,i) => i).filter(i => !state.visited.has(i));
  if (!unvisited.length) return -1;
  if (unvisited.length === 1) return unvisited[0];
  const idxOf = id => STATIONS.findIndex(st => st.id === id);
  const kadesh = idxOf('kadesh'), moab = idxOf('moab');
  if (unvisited.length === 2) return unvisited.includes(kadesh) ? kadesh : unvisited[0];
  const pool = unvisited.filter(i => i !== moab && i !== kadesh);
  pool.sort((a,b) => dist(here, STATIONS[a]) - dist(here, STATIONS[b]));
  const near = pool.slice(0, Math.min(3, pool.length));
  return near[Math.floor(rnd()*near.length)];
}

/* A day's march toward the destination: the next camp site along the dotted
   line, stopping short of the landmark so Moses must walk the last steps. */
const DAY_MARCH = 15, MARCH_STOP = 10;
function marchSite(){
  const st = currentStation();
  if (!st) return null;
  const d = dist(CAMP, st);
  if (d <= MARCH_STOP + DAY_MARCH) return null;   // arrived: wait for Moses
  const t = DAY_MARCH / d;
  const tx = CAMP.x + (st.x - CAMP.x)*t, ty = CAMP.y + (st.y - CAMP.y)*t;
  // nudge onto open ground
  for (let k=0;k<40;k++){
    const a = rnd()*Math.PI*2, r = (k<20 ? k*0.15 : (k-20)*0.3);
    const x = tx + Math.cos(a)*r, y = ty + Math.sin(a)*r;
    if (x<4 || y<4 || x>N-5 || y>N-5) continue;
    if (!blocked(x,y)) return { x, y };
  }
  return { x: clamp(tx,4,N-5), y: clamp(ty,4,N-5) };
}

/* Water within reach makes a halt an oasis: the camp settles for a month or
   more (until the ground is spent, checked weekly). Dry ground means a
   decamp every day, travelling the dotted line toward the pillar. */
function waterNearCamp(site){
  const cx = Math.floor(site.x), cy = Math.floor(site.y);
  for (let dx=-13;dx<=13;dx++) for (let dy=-13;dy<=13;dy++){
    const x = cx+dx, y = cy+dy;
    if (x<0||y<0||x>=N||y>=N) continue;
    if (gtype[x][y] === 2) return true;
  }
  return false;
}
function campLegMode(site){
  return waterNearCamp(site || CAMP) ? 'oasis' : 'dry';
}

/* Daily march on dry ground (called at dawn from endDay). */
function marchCampDaily(){
  if (state.mode !== 'playing') return { ok: false };
  const st = currentStation();
  if (!st) return { ok: false };
  if (campLegMode() === 'oasis') return { ok: false, day: state.day };   // an oasis holds the camp
  if (dist(CAMP, st) <= MARCH_STOP + DAY_MARCH) return { ok: false, day: state.day };
  const site = marchSite();
  if (!site) return { ok: false };
  const day = state.day;
  if (migrateCamp(site)){
    say(t('There is no water here for the flocks. Israel decamps and marches a day toward {name}.', { name: t(st.name) }));
    return { ok: true, day };
  }
  return { ok: false, day };
}

function stationRequirements(index = state.stationIndex){
  const tier = Math.floor((yearOfMonth()-1)/6);
  return {
    manna: 16 + index*3 + tier*2,
    water: 18 + index*3 + tier*2,
    faith: 40 + index*3 + tier*2
  };
}
function canEnterStation(){
  const req = stationRequirements();
  return state.manna >= req.manna && state.campWater >= req.water && state.faith >= req.faith;
}


function resetState(){
  state.mode = 'playing'; state.day = 1; state.hour = 5.25; state.stationIndex = 0; state.routeLog = [];
  state.visited = new Set();
  state.player = { x:CAMP.x, y:CAMP.y, tx:null, ty:null, moving:false };
  state.health = 100; state.hunger = 100; state.hydration = 100; state.warmth = 100;
  state.stamina = 100; state.faith = 68;
  state.manna = 0; state.waterskin = 0; state.campWater = 34; state.silver = 18;
  state.wood = BUILD_COSTS.tower.wood; state.stone = BUILD_COSTS.tower.stone; state.wool = 0; state.sick = 0; state.rot = 0; state.calf = 0;
  state.dayTracking = { manna:0, water:0, wood:0, stone:0 };
  felled = new Set();
  state.defenseStore = { sentry:0, tower:0 }; state.areaHarvest = 0; state.campSupply = null; state.crewHarvest = null; state.collectionHistory = []; state.campSites = [];
  state.stationVisits = {};
  state.armyCasualties = 0; state.foeCamp = null; state.foesDefeated = [];
  state.raiderCamp = null; state.pendingSiegeRaid = false; state.lastMuster = null; state.watchOrder = null;
  state.courtNeglect = 0; state.courtNeglectDay = 0;
  state.campFed = false; state.lastFoodShort = 0; state.lastWaterShort = 0; state.stationWarnCd = 0;
  state.tribeStats = seedTribeStats();
  state.events = { rock:false, law:false, calf:false, jordan:false };
  state.story = MannaStory.newProgress();
  state.monthTracking = null; state.yearTracking = null; state.lastReport = null;
  state.tutorialStep = -1; state.tutorialDone = false; state.tutorialCampSeen = false;
  $('tutorialPanel').hidden = true;
  $('trialPanel').hidden = true;
  state.trial = null; state.layoutEdit = null; state.layoutUndo = []; state.layoutRedo = [];
  state.blueprints = [null, null, null]; state.raidLog = []; state.raidSeed = 1; state.dayLog = []; state.dayAttacks = []; state.lastHaltOrder = 0; state.haltScene = null;
  state.tribeRoles = seedTribeRoles(); state.roleDay = 0; state.leviBlessDay = 0; state.judgesYear = 0; state.pendingJudges = false;
  state.weekly = window.MannaWeekly ? MannaWeekly.createWeeklyState() : null;
  state.worldSeed = state.sharedJourney?.seed || DEFAULT_WORLD_SEED;
  beginMonthTracking(); beginYearTracking();
  showCampProtection = false;
  state.raidSpawned = false; state.buildMode = null; state.clickMode = 'walk'; state.mouseWorld = null;
  state.score = 0; state.speed = 1; state.keys = {}; state.log = [];
  state.explored = new Set(); state.exploreTimer = 0;
  state.duskDone = false; state.nightDone = false; state.mannaSpawned = false;
  state.interaction = null; state.endShown = false; state.raidDefense = null;
  $('buildBanner').hidden = true;
  $('raidBanner').hidden = true;
  $('raidIndicator').hidden = true;
  $('trialsOverlay').classList.remove('open');
  $('trialResultOverlay').classList.remove('open');
  $('shareOverlay').classList.remove('open');
  $('reportOverlay').classList.remove('open');
  $('raidOverlay').classList.remove('open');
  $('settingsOverlay').classList.remove('open');
  manna = []; particles = []; pops = []; flights = []; structures = []; raiders = []; buildGhost = null; tentFires = []; foeCamps = [];
  markRebuild();
  fx = []; fxTimers.ambient = 0; fxTimers.pillar = 0; fxTimers.fire = 0;
  woodNodes.forEach(n => { n.wood = n.max; n.claimedBy = null; });
  rockNodes.forEach(n => { n.stone = n.max; });
  placePlayerAtCamp();
  people.forEach(p => {
    p.x = p.hx; p.y = p.hy; p.wx = p.hx; p.wy = p.hy; p.t = 0;
    p.carry = 0; p.hoard = 0; p.woodCarry = 0; p.task = 'idle'; p.target = null;
    p.trait = p.baseTrait || p.trait;
    p.work = 0; p.stuck = 0; p.counselCd = 0; p.sick = false; p.deposited = false; p.gatheredMonth = 0;
  });
  state.sick = 0;
  camX = 0; camY = 0;
  revealAround(CAMP.x, CAMP.y, 6);
  say(t('Year 1, Month {m} ({d}/12). The pillar of cloud stands over the Red Sea Shore.', { m: monthName(), d: monthOfYear() }));
  setSpeed(1);
  updateHud(true);
  if (!state.sharedJourney) saveGame();
}

