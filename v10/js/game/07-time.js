/* ------------------------------ time --------------------------------- */


function addGameTime(hours){
  if((typeof campPlanningPaused==='function'&&campPlanningPaused())||state.mode==='raid'||state.mode==='raid-result'||state.mode==='battle'||state.mode==='battle-briefing'||state.mode==='siege'||(typeof musterState!=='undefined'&&musterState)||(state.raidAlarm&&typeof raiders!=='undefined'&&raiders.length))return;
  let remaining = hours;
  while (remaining > 0.0001){
    const step = Math.min(remaining, 0.5);
    const prev = state.hour;
    const hadRaid=typeof raiders!=='undefined'&&raiders.length>0;
    let next = prev + step;
    if (next >= 24){
      state.hour = next - 24;
      crossPhases(prev, 24);
      if(state.mode!=='playing')return;
      endDay();
      if (state.mode !== 'playing' || maybeOpenStory()) return;
      crossPhases(0, state.hour);
    } else {
      state.hour = next;
      crossPhases(prev, state.hour);
    }
    if (state.mode !== 'playing') return;
    if(!hadRaid&&typeof raiders!=='undefined'&&raiders.length)return;
    remaining -= step;
  }
}

function crossPhases(a,b){
  if (a < 6 && b >= 6) dawn();
  if (a < 12 && b >= 12) meltManna();
  if (a < 18 && b >= 18) duskMeal();
  if (a < 20 && b >= 20) nightFalls();
}

function dawn(){
  if(typeof leadCampaignTargetIfReady==='function')leadCampaignTargetIfReady();
  syncNamedEncounterCamps();
  state.mannaSpawned = false;
  clearRaiders('The raiders withdraw at dawn.');
  // Wood regrows slowly; stone does not regrow at all. When the area is
  // gathered out, the camp must pack up and move on (see checkMigration).
  woodNodes.forEach(n => { n.wood = Math.min(n.max, n.wood + 2); n.claimedBy = null; });
  rockNodes.forEach(n => { n.claimedBy = null; });
  // Felled palms sprout again, slowly, so the grove around camp recovers.
  if (felled.size && Math.random() < .3){
    const keys = [...felled], k = keys[Math.floor(Math.random()*keys.length)];
    if (inMap(...k.split(',').map(Number))){ felled.delete(k); markRebuild(); }
    else felled.delete(k);
  }
  people.forEach(p => { p.target = null; p.task = 'idle'; p.t = 0.4 + Math.random()*1.5; p.gatheredMonth = 0; });
  const {sabbath,sixth} = musterDayInfo();
  if (sabbath){
    state.faith = clamp(state.faith + 7, 0, 100);
    state.health = clamp(state.health + 9, 0, 100);
    say(t('The Sabbath. No manna falls; the people rest and remember.'));
    openDailyRoles();
    return;
  }
  if(typeof syncTribalCampBuildings==='function')syncTribalCampBuildings();
  spawnManna();
  openDailyRoles();
  if (campaignCourtAvailable() && !state.trial && state.judgesYear !== yearOfMonth()) state.pendingJudges = true;
}

function spawnManna(){
  if (!mannaEnabled() || state.mannaSpawned || campTravelDay()) return;
  state.mannaSpawned = true;
  const {sabbath,sixth} = musterDayInfo();
  if (sabbath) return;
  let count = Math.max(12, Math.round(dailyQuota()*4)) + Math.floor(yearOfMonth()/6);
  if (sixth) count *= 2;
  const centers = [
    { x:CAMP.x, y:CAMP.y, r:9 },
    { x:state.player.x, y:state.player.y, r:7 }
  ];
  const cur = currentStation();
  if (cur) centers.push({ x:cur.x, y:cur.y, r:7 });
  let made = 0, guard = 0;
  while (made < count && guard < count*25){
    guard++;
    const c = centers[Math.floor(rnd()*centers.length)];
    const p = findFreeNear(c.x, c.y, c.r);
    if (!p) continue;
    if (manna.some(m => Math.hypot(m.x-p.x,m.y-p.y) < 0.8)) continue;
    manna.push({ x:p.x, y:p.y, seed:rnd()*6.28 });
    made++;
  }
  if (sixth) say(t('Double manna falls — prepare for the Sabbath.'));
  else say(t('Manna covers the ground around the camp and the pillar.'));
}

function meltManna(){
  if (!manna.length) return;
  say(t('{n} flakes melted in the sun.', { n: manna.length }));
  manna = [];
}

function duskMeal(){
  if (state.duskDone) return;
  state.duskDone = true;
  const totals = laborTotals();
  const yields = laborYields(totals);
  const yielded = [];
  const materials = deliverDailyCrewHarvest();
  if(typeof processCampRepairs==='function')processCampRepairs();
  const source = localCampSupply();
  if (source && source.water === 0){
    state.faith = clamp(state.faith - 4,0,100);
    for (const tribe of Object.values(state.tribeStats || {})) tribe.unrest = clamp((tribe.unrest||0)+2,0,100);
    say(t('The water source is exhausted. Morale is falling; move camp or ask God for water at muster.'));
  }
  // Resource deliveries are recorded and displayed when the crew plan is confirmed.
  if (yields.faith > 0.05){ state.faith = clamp(state.faith + yields.faith, 0, 100); yielded.push(`+${yields.faith.toFixed(1)} faith`); }
  if (yielded.length) say(t('The tribes finish their assigned work: {list}.', { list: yielded.join(', ') }));
  const {sabbath,sixth} = musterDayInfo();
  const quota=dailyMealQuota();

  const campFoodNeed = Math.max(0,quota-materials.householdManna);
  const food=consumeCampFood(campFoodNeed);
  const foodShort = campFoodNeed - food;
  const waterNeed = dailyWaterNeed();
  const campWaterNeed = Math.max(0,waterNeed-materials.householdWater);
  const water = Math.min(campWaterNeed,state.campWater);
  state.campWater -= water;
  const waterShort = campWaterNeed - water;
  state.campFed = foodShort === 0 && waterShort === 0;
  state.lastFoodShort = foodShort;
  state.lastWaterShort = waterShort;
  if (!state.trial){
    state.hunger = foodShort === 0 ? 100 : clamp(state.hunger-foodShort*3,0,100);
    state.hydration = waterShort === 0 ? 100 : clamp(state.hydration-waterShort*3,0,100);
    state.waterskin = waterShort === 0 ? 3 : 0;
  }

  if (waterShort > 0){
    state.hydration = clamp(state.hydration - waterShort*0.5, 0, 100);
    loseWellbeing('waterShort',waterShort*0.35);
  }

  if (foodShort === 0 && waterShort === 0){
    state.faith = clamp(state.faith + (sabbath ? 6 : 3), 0, 100);
    state.health = clamp(state.health + (sabbath ? 8 : 2), 0, 100);
    say(t(sabbath ? 'The Sabbath meal is shared. The camp is at peace.' : 'Dusk: the camp eats and drinks its fill.'));
  } else {
    const fLoss = (foodShort/quota)*14;
    const wLoss = (waterShort/waterNeed)*10;
    state.faith = clamp(state.faith - fLoss - wLoss, 0, 100);
    loseWellbeing('foodShort',foodShort*0.7);
    loseWellbeing('waterShort',waterShort*0.22);
    if(!state.trial&&foodShort>0&&waterShort>0&&state.manna<=0&&state.campWater<=0){
      loseWellbeing('waterShort',6);
      say(t('The camp has no food or water. Staying without supplies will cost lives. Move camp or restore supplies.'));
    }
    const bits = [];
    if (foodShort) bits.push(t('{n} households hungry',{n:foodShort}));
    if (waterShort) bits.push(t('the water is short'));
    say(foodSentence('Dusk warning: {list}. Repeated shortages put all tribes at risk. Assign manna and water crews at muster.','Dusk warning: {list}. Repeated shortages put all tribes at risk. Ration supplies and assign provision and water crews.', { list: bits.join(', ') }));
    playSfx('hurt', 0.25);
  }
  if (sabbath){
    state.faith = clamp(state.faith + 5, 0, 100);
    say(t('Sabbath rest restores the people.'));
  }
  if (!state.trial && typeof MannaObservances !== 'undefined'){
    const result=MannaObservances.settle(state,state.crewHarvest?.day===state.day?state.crewHarvest.counts:null,campTravelDay(),state.campFed);
    if(result) say(t('observance.result.'+result.status)+(result.faith?' · +'+result.faith+' '+t('story.faith'):''));
  }
  if (!state.trial) recordSupplyHistory(quota,foodShort,waterNeed,waterShort);
  state.score += Math.round(state.faith);
  recordJourneyDayOutcome();
}

function scheduledRaidNights(week,seed=20261115){
  const hash=n=>{let x=(n^seed)>>>0;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;};
  const roll=hash(week*71+17),count=roll<.10?0:roll<.53?1:roll<.89?2:3;
  const nights=(week===0?[2,3,4,5,6]:[1,2,3,4,5,6]).map(d=>({d,r:hash(week*71+d+29)}));
  return nights.sort((a,b)=>a.r-b.r||a.d-b.d).slice(0,count).map(o=>o.d);
}
function isScheduledNightRaid(day=state.day,seed=state.worldSeed){
  // A single announced practice night gives new players four days to learn.
  if(state.guidedCampaign && day<=7)return day===5;
  return scheduledRaidNights(Math.floor((day-1)/7),seed).includes((day-1)%7+1);
}
function nightFalls(){
  if (state.nightDone) return;
  state.nightDone = true;
  if (state.faith < 25){
    state.faith = clamp(state.faith - 2, 0, 100);
    say(t('Discontent spreads after dark. Some fear they will die in the wilderness.'));
    state.calf = clamp(state.calf + 6, 0, 100);
  } else {
    say(t('Night. The pillar becomes fire. Keep close to the campfire.'));
  }
  if(state.trial){if(Math.random()<.78)spawnRaid();}
  else if(state.pendingSiegeRaid){if(typeof maybeSiegeMonth==='function')maybeSiegeMonth();}
  else if(isScheduledNightRaid())spawnRaid(false,true);
}

let tutorialMoveStart=null;
function renderTutorial(){
  const step = TUTORIAL_STEPS[state.tutorialStep];
  if (!step){ $('tutorialPanel').hidden = true; return; }
  $('tutorialPanel').hidden = false;
  $('tutorialStepNum').textContent = state.tutorialStep + 1;
  $('tutorialText').innerHTML = '<b>'+escapeHtml(t(step.title))+'.</b> '+escapeHtml(t(step.text));
  $('tutorialNext').dataset.i18n=step.action;
  $('tutorialNext').textContent = t(step.action);
  if(state.tutorialStep===1&&!tutorialMoveStart)tutorialMoveStart={x:state.player.x,y:state.player.y};
}
function beginTutorial(){
  if (state.mode !== 'playing') return;
  state.tutorialStep = 0;
  state.tutorialDone = false;
  state.tutorialCampSeen = false;
  state.tutorialMapSeen = false;
  state.tutorialWatchSeen = false;
  tutorialMoveStart=null;
  renderTutorial();
  if(typeof setMobileGuide==='function')setMobileGuide(true);
}
function hideTutorial(){
  state.tutorialStep = -1;
  state.tutorialDone = true;
  $('tutorialPanel').hidden = true;
  if(typeof saveGame==='function')saveGame();
}
function advanceTutorial(){
  if (state.tutorialStep < 0) return;
  state.tutorialStep++;
  tutorialMoveStart=null;
  if (state.tutorialStep >= TUTORIAL_STEPS.length){
    hideTutorial();
    say(t('Guidance complete. Lead the people well.'));
    return;
  }
  renderTutorial();
  say(t('Guidance:')+' '+t(TUTORIAL_STEPS[state.tutorialStep].title)+'.');
  if(typeof saveGame==='function')saveGame();
}
function tutorialAction(){
  if(state.mode!=='playing'||state.tutorialStep<0)return;
  switch(state.tutorialStep){
    case 0: openDailyRoles(true); break;
    case 2: openCamp(); break;
    case 3: openMap('journey'); break;
    case 4: openDefendMenu(); break;
    default: advanceTutorial();
  }
}
function updateTutorial(){
  if (state.tutorialStep < 0) return;
  const step = state.tutorialStep;
  let done = false;
  if (step === 0) done = state.roleDay===state.day || state.day>1;
  else if (step === 1) done = !!tutorialMoveStart && Math.hypot(state.player.x-tutorialMoveStart.x,state.player.y-tutorialMoveStart.y)>1.5;
  else if (step === 2) done = state.tutorialCampSeen;
  else if (step === 3) done = state.tutorialMapSeen;
  else if (step === 4) done = state.tutorialWatchSeen;
  else if (step === 5) done = state.mode === 'report';
  if (done) advanceTutorial();
}
