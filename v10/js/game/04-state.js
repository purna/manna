/* ------------------------------ state -------------------------------- */

/* Bump APP_VERSION every time a new build ships; it shows bottom-left. */
const APP_VERSION = '1.0.0';

const state = {
  mode:'menu', day:1, hour:5.25, stationIndex:5, visited:new Set(), routeLog:[],
  player:{ x:CAMP.x, y:CAMP.y, tx:null, ty:null, moving:false },
  health:100, hunger:100, hydration:100, warmth:100, stamina:100, faith:68, wellbeingHistory:[],
  manna:0, departureProvisions:0, waterskin:0, campWater:34, silver:18,
  score:0, speed:1, muted:false, musicOn:true, sfxOn:true, reducedMotion:false,
  wood:0, stone:0, wool:0, sick:0, rot:0, calf:0, campCare:{lastDay:0,streak:0,judgement:false,healthLost:0}, raidSpawned:false, order:'Optimal',
  campFed:false, lastFoodShort:0, lastWaterShort:0, stationWarnCd:0,
  defenseStore:{ sentry:0, tower:0 }, defenseStoreLevels:{ sentry:[], tower:[] }, areaHarvest:0, campSupply:null, crewHarvest:null, travelDay:null, lastCampMoveDay:0, campMoveSearchFailure:null, collectionPriority:['manna','water','wood','stone'], collectionHistory:[], supplyHistory:[], battleCollectionHistory:[], campSites:[], armyCasualties:0, foeCamp:null, foesDefeated:[],
  stationVisits:{}, haltVisits:{}, journeyDayOutcomes:[], journeyBuildGoals:{}, pendingStationDeparture:null,
  raiderCamp:null, pendingSiegeRaid:false,
  lastMuster:null,   // the last tribal muster the player drafted { byTribe }
  watchOrder:null,   // the standing watch: defenders tribe by tribe { byTribe }
  gateBand:null, harvestMod:1, courtNeglect:0, courtNeglectDay:0,
  tribeStats: seedTribeStats(),
  monthTracking:null, yearTracking:null, dayTracking:null, lastReport:null, journeyReviewLedger:null,
  events:{ rock:false, law:false, calf:false, jordan:false }, story:MannaStory.newProgress(), observances:{},
  tutorialStep:-1, tutorialDone:false, tutorialCampSeen:false, tutorialMapSeen:false, tutorialWatchSeen:false, guidedCampaign:false, starterPlanPrepared:false,
  ruinedCampTents:[], campRepairJobs:[], campRepairSerial:0, campRepairDay:0, buildMode:null, defenseDraft:null, defenseSelection:null, recentDefense:null, clickMode:'walk', mouseWorld:null, raidDefense:null, raidAlarm:null, activeDefenseBattle:null, perimeterDeployment:null,
  keys:{}, log:[], explored:new Set(), exploreTimer:0,
  duskDone:false, nightDone:false, mannaSpawned:false,
  interaction:null, lastHud:0, started:false, endShown:false,
  focusStation:null,
  worldSeed: DEFAULT_WORLD_SEED, worldN: N0, blueprints:[null,null,null], raidLog:[], lastRaidReceipt:null, pendingRaidReceipt:false, inspectRaidDamage:false, raidSeed:1, dayLog:[], dayAttacks:[], lastHaltOrder:0, haltScene:null,
  tribeRoles: seedTribeRoles(), watchDuty:{}, roleDay: 0, weekly:null,
  layoutEdit:null, layoutUndo:[], layoutRedo:[], trial:null, haptics:true, sharedJourney:null
};

/* The historical food basket starts with finite departure provisions. Keep
   its existing resource ID for saves and gameplay, but track the nonspoiling
   portion independently; all existing expenditures consume provisions first. */
const DEPARTURE_PROVISIONS = 12;
let basketFood = 0;
Object.defineProperty(state,'manna',{
  enumerable:true, configurable:true,
  get(){ return basketFood; },
  set(value){
    const next = Math.max(0,Number(value)||0), delta = next-basketFood;
    if(delta < 0) state.departureProvisions = Math.max(0,(state.departureProvisions||0)+delta);
    else if(!mannaEnabled()) state.departureProvisions = (state.departureProvisions||0)+delta;
    basketFood=next;
  }
});
function mannaEnabled(snapshot=state){ return !!snapshot.trial || journeyEventReady('manna',snapshot); }
function sabbathMannaEnabled(snapshot=state){ return !!snapshot.trial || (mannaEnabled(snapshot) && journeyEventReady('sabbath-manna',snapshot)); }
function foodLabel(){return t(mannaEnabled()?'Manna':'Provisions');}
function foodSentence(mannaText, provisionsText, args){return t(mannaEnabled()?mannaText:provisionsText,args);}
function spoilBasketFood(){
  if(!mannaEnabled()) return 0;
  const keep=Math.min(state.manna,state.departureProvisions||0), spoiled=state.manna-keep;
  state.manna=keep; state.departureProvisions=keep;
  return spoiled;
}
let camX = 0, camY = 0;   // drag-pan offset for the camera target (world units)
let last = 0, music = null;
let builtWorldSeed = null;

/* Canonical Numbers 33 order; the first four stops are interactive prologue
   acknowledgements. Shore is the original post-crossing tutorial and is
   supplemental (not a second Pi-hahiroth and not part of the 42 count).
   Offsets are compressed gameplay windows, not biblical dates. */
const JOURNEY_STATION_EVENTS = [
  ['rameses',null], ['succoth',null], ['etham',null], ['pihahirot',null],
  ['shore','red-sea'], ['marah','marah'], ['elim','elim'], ['by-red-sea','elim',1],
  ['sin','manna'], ['dophkah','manna',1], ['alush','manna',2],
  ['rephidim','rephidim-rock'], ['sinai','sinai-arrival'],
  ['kibroth','quail-plague'], ['hazeroth','miriam-aaron'], ['rithmah','twelve-spies'],
  ['rimmon','forty-years','wandering'], ['libnah','forty-years','wandering'],
  ['rissah','forty-years','wandering'], ['kehelathah','forty-years','wandering'],
  ['mount-shapher','forty-years','wandering'], ['haradah','forty-years','wandering'],
  ['makheloth','forty-years','wandering'], ['tahath','forty-years','wandering'],
  ['terah','forty-years','wandering'], ['mithcah','forty-years','wandering'],
  ['hoshel','forty-years','wandering'], ['moseroth','forty-years','wandering'],
  ['benejaakan','forty-years','wandering'], ['hor-haggidgad','forty-years','wandering'],
  ['jotbathah','forty-years','wandering'], ['abronah','forty-years','wandering'],
  ['ezion-geber','forty-years','wandering'], ['kadesh','miriam-death'],
  ['hor','aaron-death'], ['zalmona','aaron-death',1], ['punon','aaron-death',2],
  ['oboth','bronze-serpent'], ['ieabarim','beer-well'], ['dibongad','sihon'],
  ['almon','og',1], ['nebo','og',3], ['moab','balaam-donkey']
];
function stationStoryEvent(st){
  return JOURNEY_STATION_EVENTS.find(pair => pair[0] === st?.id)?.[1];
}
function stationUnlockDay(st){
  const pair=JOURNEY_STATION_EVENTS.find(row=>row[0]===st?.id);
  if(!pair)return Infinity;
  const [,eventId,offset]=pair;
  if(!eventId)return 1;
  const start=MannaStory.byId.get(eventId)?.day ?? Infinity;
  if(offset==='wandering'){
    const end=MannaStory.byId.get('miriam-death')?.day ?? Infinity;
    const order=st.canonicalOrder || JOURNEY_STATION_EVENTS.filter(row=>row[0]!=='shore').findIndex(row=>row[0]===st.id)+1;
    return Math.floor(start + (end-start)*(order-15)/18);
  }
  return start+(Number(offset)||0);
}
function journeyStationTotal(snapshot=state){return snapshot.trial?8:42;}
function journeyReachedCount(snapshot=state){
  if(snapshot.trial)return [...snapshot.visited].filter(i=>i>=0&&i<8).length;
  return STATIONS.filter((st,i)=>st.canonicalOrder && snapshot.visited.has(i)).length;
}
function campaignRouteComplete(snapshot=state){return !!snapshot.legacyRouteComplete||journeyReachedCount(snapshot)>=journeyStationTotal(snapshot);}
/* The old index 6 represented early scouting, not the Numbers 33 return.
   Preserve real legacy achievements without granting unvisited canonical
   stops; missing prologue steps remain playable on a continued old save. */
function migrateCanonicalVisitProgress(snapshot=state,alreadyCanonical=false){
  if(alreadyCanonical||snapshot.trial)return;
  // Preserve an old already-completed campaign, but not ordinary late saves
  // or 42-stop progress. This flag is never set on a new campaign.
  snapshot.legacyRouteComplete=snapshot.day>=TOTAL_DAYS&&MannaStory.finished(snapshot.story)&&
    Array.from({length:8},(_,i)=>i).every(i=>snapshot.visited.has(i));
  const oldIndex=STATIONS.findIndex(st=>st.id==='kadesh'),earlyIndex=STATIONS.findIndex(st=>st.id==='rithmah');
  if(oldIndex<0||earlyIndex<0)return;
  if(snapshot.visited.has(oldIndex)){
    snapshot.visited.delete(oldIndex);snapshot.visited.add(earlyIndex);
  }
  if(snapshot.stationVisits?.kadesh){
    snapshot.stationVisits.rithmah ||= snapshot.stationVisits.kadesh;
    delete snapshot.stationVisits.kadesh;
  }
  if(Array.isArray(snapshot.routeLog))snapshot.routeLog=[...new Set(snapshot.routeLog.map(id=>id==='kadesh'?'rithmah':id))];
  if(snapshot.pendingStationDeparture==='kadesh')snapshot.pendingStationDeparture='rithmah';
}
function campaignPrologueNext(snapshot=state){
  return snapshot.trial||snapshot.legacyRouteComplete?null:STATIONS.find(st=>st.prologue && !snapshot.visited.has(STATIONS.indexOf(st)))||null;
}
function journeyEventReady(id, snapshot = state){
  const event = MannaStory.byId.get(id);
  return !!event && snapshot.day >= event.day && !!snapshot.story?.completed?.[id]?.acknowledged;
}
/* Keep the central ground reserved throughout the journey, but the sanctuary
   and priestly benefits belong only to their acknowledged story milestones.
   The standalone challenges retain their original camp and controls. */
function sanctuaryReady(snapshot = state){
  return !!snapshot.trial || journeyEventReady('tabernacle-raised', snapshot);
}
function priesthoodReady(snapshot = state){
  return sanctuaryReady(snapshot) && (!!snapshot.trial || journeyEventReady('priesthood', snapshot));
}
function sanctuaryVisualStage(snapshot = state){
  return sanctuaryReady(snapshot) ? 'raised' :
    journeyEventReady('tabernacle-instructions', snapshot) ? 'preparation' : 'assembly';
}
function tribeCampDisplay(tribe, snapshot = state){
  return tribe.name === 'Levi' && !sanctuaryReady(snapshot) ? 'Near the assembly' : tribe.camp;
}
function tribeEpithetDisplay(tribe, snapshot = state){
  return tribe.name === 'Levi' && !priesthoodReady(snapshot) ? 'House of Levi' : tribe.epithet;
}
function tribeNoteDisplay(tribe, snapshot = state){
  if (tribe.name === 'Levi' && !priesthoodReady(snapshot)) return 'Levi journeys with the other tribes. Its priestly service begins after consecration.';
  if (tribe.name === 'Reuben' && !sanctuaryReady(snapshot)) return 'Firstborn of Jacob, unsteady as water: quick to move, quicker to change. His tents stand in the south of the camp.';
  return tribe.note;
}

function stationAvailable(st, snapshot = state){
  return !!st && (snapshot.trial ? STATIONS.indexOf(st)<8 : snapshot.day>=stationUnlockDay(st) &&
    (st.prologue || journeyEventReady(stationStoryEvent(st), snapshot)));
}
function currentStation(){
  const st = STATIONS[state.stationIndex];
  return stationAvailable(st) && (state.trial || (pickNextStation() === state.stationIndex && !state.visited.has(state.stationIndex))) ? st : null;
}
function pickNextStation(from){
  if (!state.trial){
    for (const [id] of JOURNEY_STATION_EVENTS){
      const index = STATIONS.findIndex(st => st.id === id);
      if (index >= 0 && !state.visited.has(index)) return index;
    }
    return -1;
  }
  // Preserve the standalone challenge's original route behaviour.
  const here = from || CAMP;
  const unvisited = STATIONS.slice(0,8).map((st,i) => i).filter(i => !state.visited.has(i));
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
function syncJourneyStation(){
  if (state.trial) return;
  const index = pickNextStation();
  state.stationIndex = index < 0 ? STATIONS.length : index;
}
function haltChronologyAllows(halt, snapshot = state, day = snapshot.day){
  if (snapshot.trial || !halt) return true;
  const id=halt.id;
  const st=STATIONS.find(s=>s.id===id);
  if(st)return day>=stationUnlockDay(st);
  const evt=({zionwild:'cloud-departs',arnon:'sihon'})[id];
  return evt ? day>=(MannaStory.byId.get(evt)?.day??Infinity) : false;
}
function journeyCampTask(){
  if (state.day === 1) return {title:'Prepare the wilderness camp',text:'Israel has crossed the sea. Assign the tribes, secure water and supplies, and help the households recover.'};
  if (state.day < 8) return {title:'Care for the people',text:'Keep the camp supplied with drinking water, tend the weary and prepare for the next march.'};
  if (state.day < 11) return {title:'Provide for each day',text:sabbathMannaEnabled()?'Assign gathering crews, feed the households and prepare a double portion before the Sabbath.':'Assign gathering crews and feed the households each day.'};
  if (state.day < 15) return {title:'Protect and strengthen the camp',text:'Keep the water stores stocked, set a watch and attend to the needs of the tribes.'};
  if (state.day < MannaStory.byId.get('cloud-departs').day) return {title:'Keep the camp faithful',text:'Care for the tribes, distribute provisions and attend to the covenant and the coming story events.'};
  return {title:'Sustain the wilderness camp',text:'Manage food, water, shelter and watch duties until the pillar leads onward.'};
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

function stationRequirements(index = state.trial ? state.stationIndex : journeyReachedCount()){
  const tier = Math.floor((yearOfMonth()-1)/6);
  // Four opening acknowledgements consume no supplies; the 42-stop route
  // grows gradually but can never demand more than full water or faith.
  const progress=state.trial?index:Math.min(12,Math.max(0,index-4));
  return {
    manna: !mannaEnabled() ? dailyQuota() : 16 + progress*3 + tier*2,
    water: Math.min(100,18 + progress*3 + tier*2),
    faith: Math.min(100,40 + progress*3 + tier*2)
  };
}
function canEnterStation(){
  const st=currentStation();
  if (!st) return false;
  if(!state.trial&&st.prologue)return true;
  const req = stationRequirements();
  return state.manna >= req.manna && state.campWater >= req.water && state.faith >= req.faith;
}


/* Gross, actually applied health damage. The journal is bounded to seven
   game days; recovery is not counted as damage and older saves start empty. */
const WELLBEING_CAUSES = ['campWater','hunger','thirst','cold','exhaustion','night','illness','foodShort','waterShort','hoarding','rebellion','raid','discipline'];
function normalizeWellbeingHistory(raw, day){
  if(!Array.isArray(raw))return [];
  const grouped=new Map();
  for(const row of raw.slice(-70)){
    if(!row||!Number.isInteger(row.day)||row.day<Math.max(1,day-6)||row.day>day)continue;
    const losses=grouped.get(row.day)||{};
    for(const cause of WELLBEING_CAUSES){
      const value=row.losses?.[cause];
      if(Number.isFinite(value)&&value>0)losses[cause]=Math.min(100000,(losses[cause]||0)+value);
    }
    grouped.set(row.day,losses);
  }
  return [...grouped].sort((a,b)=>a[0]-b[0]).map(([day,losses])=>({day,losses}));
}
function loseWellbeing(cause, amount, bounded=true){
  if(!Number.isFinite(amount)||amount<=0)return;
  const damage=Math.min(Math.max(0,state.health),amount);
  if(damage>0){
    const history=state.wellbeingHistory||(state.wellbeingHistory=[]);
    let today=history[history.length-1];
    if(today?.day!==state.day){
      state.wellbeingHistory=normalizeWellbeingHistory(history,state.day);
      today={day:state.day,losses:{}};state.wellbeingHistory.push(today);
    }
    today.losses[cause]=(today.losses[cause]||0)+damage;
  }
  state.health=bounded?clamp(state.health-amount,0,100):state.health-amount;
}
function resetState(){
  state.mode = 'playing'; state.day = 1; state.hour = 5.25; state.stationIndex = 5; state.routeLog = [];
  state.visited = new Set();
  state.player = { x:CAMP.x, y:CAMP.y, tx:null, ty:null, moving:false };
  state.health = 100; state.hunger = 100; state.hydration = 100; state.warmth = 100;
  state.stamina = 100; state.faith = 68; state.wellbeingHistory = [];
  state.manna = DEPARTURE_PROVISIONS; state.departureProvisions = DEPARTURE_PROVISIONS; state.waterskin = 0; state.campWater = 34; state.silver = 18;
  state.wood = BUILD_COSTS.tower.wood; state.stone = 0; state.wool = 0; state.sick = 0; state.rot = 0; state.calf = 0; state.campCare=normalizeCampCare(null,state.day);
  state.dayTracking = { manna:0, water:0, wood:0, stone:0 };
  felled = new Set();
  state.defenseStore = { sentry:0, tower:0 }; state.defenseStoreLevels={sentry:[],tower:[]}; state.areaHarvest = 0; state.campSupply = null; state.crewHarvest = null; state.travelDay=null;state.lastCampMoveDay=0;state.campMoveSearchFailure=null;state.collectionPriority=['manna','water','wood','stone']; state.collectionHistory = []; state.supplyHistory = []; state.battleCollectionHistory = []; state.campSites = [];
  state.stationVisits = {}; state.haltVisits = {}; state.legacyRouteComplete=false; state.lastLedStation=null; state.journeyDayOutcomes = []; state.journeyBuildGoals = {}; state.pendingStationDeparture = null;
  state.armyCasualties = 0; state.foeCamp = null; state.foesDefeated = [];
  state.raiderCamp = null; state.pendingSiegeRaid = false; state.lastMuster = null; state.watchOrder = null;
  state.courtNeglect = 0; state.courtNeglectDay = 0;
  state.campFed = false; state.lastFoodShort = 0; state.lastWaterShort = 0; state.stationWarnCd = 0;
  state.tribeStats = seedTribeStats();
  state.events = { rock:false, law:false, calf:false, jordan:false };
  state.story = MannaStory.newProgress(); state.observances = {};
  state.monthTracking = null; state.yearTracking = null; state.lastReport = null;
  state.journeyReviewLedger=typeof MannaJourneyReview!=='undefined'?MannaJourneyReview.create(1):null;
  state.tutorialStep = -1; state.tutorialDone = false; state.tutorialCampSeen = false; state.tutorialMapSeen=false; state.tutorialWatchSeen=false; state.guidedCampaign=true; state.starterPlanPrepared=false;
  $('tutorialPanel').hidden = true;
  $('trialPanel').hidden = true;
  state.trial = null; state.layoutEdit = null; state.layoutUndo = []; state.layoutRedo = [];
  state.blueprints = [null, null, null]; state.raidLog = []; state.lastRaidReceipt=null;state.pendingRaidReceipt=false;state.inspectRaidDamage=false; state.raidSeed = 1; state.dayLog = []; state.dayAttacks = []; state.lastHaltOrder = 0; state.haltScene = null;
  state.tribeRoles = seedTribeRoles(); state.watchDuty={}; state.roleDay = 0; state.leviBlessDay = 0; state.judgesYear = 0; state.pendingJudges = false;
  state.weekly = window.MannaWeekly ? MannaWeekly.createWeeklyState() : null;
  state.worldSeed = state.sharedJourney?.seed || DEFAULT_WORLD_SEED;
  beginMonthTracking(); beginYearTracking();
  showCampProtection = false;
  state.raidSpawned = false; state.buildMode = null; state.defenseDraft = null; state.defenseSelection=null; state.recentDefense=null; state.clickMode = 'walk'; state.mouseWorld = null;
  state.score = 0; state.speed = 1; state.keys = {}; state.log = [];
  state.explored = new Set(); state.exploreTimer = 0;
  state.duskDone = false; state.nightDone = false; state.mannaSpawned = false;
  state.ruinedCampTents=[]; state.campRepairJobs=[];state.campRepairSerial=0;state.campRepairDay=0; state.interaction = null; state.endShown = false; state.raidDefense = null; state.raidAlarm=null;state.activeDefenseBattle=null;state.perimeterDeployment=null;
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
  syncJourneyStation();
  camX = 0; camY = 0;
  revealAround(CAMP.x, CAMP.y, 6);
  say(t('Year 1, Month {m} ({d}/12). Israel has crossed the sea. Prepare the wilderness camp.', { m: monthName(), d: monthOfYear() }));
  setSpeed(1);
  updateHud(true);
  if (!state.sharedJourney) saveGame();
}

