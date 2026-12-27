/* ------------------------ army & foe encounters ----------------------- */

/* Offensive host is the current duty allocation, not the full levy. */
function armySize(){ return musterPoolTotal('attack'); }
function sabbathAttackRestricted(foe){
  if(state.trial||!musterDayInfo().sabbath)return false;
  // The story registry already distinguishes hostile encounters where
  // Israel was attacked. Incoming defense is not a voluntary assault.
  return !foe||!Object.values(SIEGE_BATTLES).some(b=>b.foe===foe.id&&b.mode==='defend');
}
function confirmSabbathAttack(foe){
  return !sabbathAttackRestricted(foe)||window.confirm(t('This is the Sabbath. A voluntary attack costs up to 20 morale and 12 health points per tribe and causes illness in up to 4 additional camp members. Defending against an attack is not penalized. Do you still wish to attack?'));
}
function applySabbathAttackPenalty(){
  for(const row of Object.values(state.tribeStats||{}))row.unrest=clamp((row.unrest||0)+20,0,100);
  say(t('The host marches on the Sabbath. Up to 20 morale points lost in every tribe.'));
  applySabbathPlague();
  saveGame();
}

function foeReady(foe){
  return armySize() >= foe.required;
}

function settleFoeCampGround(c){
  if(!inMap(Math.round(c.x),Math.round(c.y)))return false;
  if(placementGroundSafe(c.x,c.y,.9))return true;
  const spot=nearestPlacementGround(c.x,c.y,.9,(x,y)=>!kind[x][y]&&
    Math.hypot(x-CAMP.x,y-CAMP.y)>5&&
    !foeCamps.some(other=>other!==c&&Math.hypot(other.x-x,other.y-y)<6)&&
    ![...campTents,...structures,...decor].some(p=>Math.hypot(p.x-x,p.y-y)<1.5),24);
  if(!spot)return false;
  Object.assign(c,spot);
  return true;
}

/* Spawn a hostile encampment only after its own narrative opportunity unlocks. */
function spawnFoeCamp(id, near){
  const foe = FOES[id];
  if (!foe || !namedFoeAvailable(id) || foeCamps.some(c => c.id === id) || !near || !Number.isFinite(near.x) || !Number.isFinite(near.y)) return false;
  const place=(x,y)=>{
    if(blocked(x,y)||!placementGroundSafe(x,y,.9)||Math.hypot(x-CAMP.x,y-CAMP.y)<=5||foeCamps.some(c=>Math.hypot(c.x-x,c.y-y)<6))return false;
    const camp={id,x,y,phase:Math.random()*6.28};
    foeCamps.push(camp);
    state.foeCamp=camp;
    say(t('{name} have pitched their camp nearby. Open the map (M) and select their position to seek counsel — {n} fighting men are needed ({a} mustered).', { name: foeDisplayName(foe), n: foe.required.toLocaleString(), a: armySize().toLocaleString() }));
    updateStageMenu();playSfx('hurt',0.3);return true;
  };
  for(let a=0;a<40;a++){
    const ang=Math.random()*Math.PI*2,r=7+Math.random()*4;
    if(place(near.x+Math.cos(ang)*r,near.y+Math.sin(ang)*r))return true;
  }
  // Crowded late-game maps can exhaust the near ring when previous optional
  // encounters remain unresolved. Search more of the loaded ground, using
  // the same water/cliff, spacing and occupancy rules; never force placement.
  for(const radius of [12,16,20,24])for(let i=0;i<24;i++){
    const ang=i*Math.PI/12;
    if(place(near.x+Math.cos(ang)*radius,near.y+Math.sin(ang)*radius))return true;
  }
  return false;
}

function preparePracticeRaiderCamps(){
  if (state.trial) return false;
  let added = false;
  STATIONS.forEach((station,stationIndex) => {
    const current = currentStation() === station;
    if (!current && (!state.visited.has(stationIndex) || !inMap(station.x,station.y))) return;
    PRACTICE_RAIDER_SITES.forEach((site,index) => {
      const id = practiceRaiderId(station,index);
      if (state.foesDefeated.includes(id) || foeCamps.some(camp => camp.id === id)) return;
      const anchors = current ? [station, CAMP] : [station];
      for (const anchor of anchors){
        for (let step=0; step<64; step++){
          const angle = (index*12 + step%24)*Math.PI/12;
          const radius = 8 + Math.floor(step/24)*4 + index*2;
          const x = Math.floor(anchor.x + Math.cos(angle)*radius) + .5;
          const y = Math.floor(anchor.y + Math.sin(angle)*radius) + .5;
          if (blocked(x,y) || !placementGroundSafe(x,y,.9) || dist({x,y},CAMP) < 6 || foeCamps.some(camp => dist({x,y},camp) < 6)) continue;
          foeCamps.push({id,x,y,phase:angle});
          added = true;
          return;
        }
      }
    });
  });
  return added;
}

/* Odds of prevailing: pass the mustered men so the war council sees how the
   odds stand for exactly the force the tribes commit. */
function battleChance(foe, withStaff, men){
  const army = men == null ? armySize() : Math.max(1, men);
  const ratio = Math.min(1.35, army / Math.max(1, foe.required));
  const martialAvg = TRIBES.reduce((s,t) => s + (TRIBE_MARTIAL[t.name]||0.85), 0) / TRIBES.length;
  let chance = 0.26 + ratio*0.30 + martialAvg*0.18 + (state.faith-50)/450 + (state.health-60)/700 - foe.strength*0.12;
  if (withStaff) chance += 0.14;   // Moses holds up the staff of God (Exodus 17)
  return clamp(chance, 0.10, 0.92);
}

let battleInquiryComplete = false;

function openBattle(camp = state.foeCamp, inquired = false){
  if (state.mode !== 'playing' || !camp || !namedFoeAvailable(camp.id)) return;
  state.foeCamp = camp;
  battleInquiryComplete = inquired;
  state.mode = 'battle';
  renderBattle();
  $('battleOverlay').classList.add('open');
  playSfx('hurt', 0.25);
}

function closeBattle(){
  $('battleOverlay').classList.remove('open');
  if (state.mode === 'battle') state.mode = 'playing';
  updateStageMenu();
}

function councilIcon(kind){
  const art=kind==='army'
    ? SVG('<g fill="#e8b84a" opacity=".38"><path d="M3 3l4 .8 12 12-2 2L5 5z"/><path d="M21 3l-.8 4-12 12-2-2L19 4z"/></g><g fill="#e8b84a"><path d="m3 13 8 8 1.5-1.5-8-8zM13 3l-1 2L19 12l2-1z"/><path d="M5.4 18.6l-2 2 1.5 1.5 2-2zM18.6 18.6l2 2-1.5 1.5-2-2z"/></g>')
    : kind==='foe'
    ? SVG('<path d="M12 2.5l8 3v6.4c0 5-3.3 8.5-8 10-4.7-1.5-8-5-8-10V5.5z" fill="#e0584a" opacity=".38"/><path d="M12 2.5l8 3v6.4c0 5-3.3 8.5-8 10-4.7-1.5-8-5-8-10V5.5zM7 9l10 6M17 9 7 15" fill="none" stroke="#e99b85" stroke-width="1.7" stroke-linecap="round"/>')
    : kind==='staff'
    ? SVG('<path d="M7 21 16 4c1.1-2 4.4-.7 3.2 1.5l-2 3.1" stroke="#e8b84a" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".4"/><path d="M7 21 16 4c1.1-2 4.4-.7 3.2 1.5l-2 3.1" stroke="#f2cc6b" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M10 15l2 1M12 11l2 1" stroke="#f7e8bf" stroke-width="1.3"/>')
    : kind==='inquire'
    ? SVG('<path d="M3.5 5.5h7c1.1 0 1.5.9 1.5 2v13c-1.4-1.8-5.9-2-8.5-2zm17 0h-7c-1.1 0-1.5.9-1.5 2v13c1.4-1.8 5.9-2 8.5-2z" fill="#e8b84a" opacity=".4"/><path d="M12 7.5v13M5.5 8.5h4M5.5 11.5h4M14.5 8.5h4M14.5 11.5h4" stroke="#f2cc6b" stroke-width="1.6" fill="none" stroke-linecap="round"/>')
    : dsIcon(kind);
  return '<i class="council-icon" aria-hidden="true">'+art+'</i>';
}
function renderBattle(){
  updateStageMenu();
  const camp = state.foeCamp;
  if (!camp) return;
  const foe = FOES[camp.id];
  if (!foe || !namedFoeAvailable(camp.id)) return;
  const army = armySize();
  const ready = foeReady(foe);
  const chanceA = Math.round(battleChance(foe, false)*100);
  const chanceS = Math.round(battleChance(foe, true)*100);
  // Only what decides the charge: whose ground, how many men, what is won.
  $('battleIntro').innerHTML =
    `<b>${foeTargetName(foe)}</b> · ${t(foe.scripture)}`;
  const number=n=>Number(n).toLocaleString(typeof I18N!=='undefined'?I18N.locale:'en');
  const metric=(icon,label,value)=>'<span class="council-reward">'+councilIcon(icon)+'<span><small>'+t(label)+'</small><strong>'+value+'</strong></span></span>';
  $('battleStats').innerHTML =
    '<section class="council-stat '+(army?'ready':'short')+'"><h3>'+councilIcon('army')+t('Assigned attack host')+'</h3><strong>'+companyHostLabel(army)+'</strong>'+
    ((state.armyCasualties||0)?'<small>'+number(state.armyCasualties)+' '+t('fallen')+'</small>':'')+'</section>'+
    '<section class="council-stat '+(ready?'ready':'short')+'"><h3>'+councilIcon('foe')+t('Foe strength')+'</h3><strong>'+number(foe.required)+' '+t('men needed')+'</strong><small class="council-status">'+(ready?t('matched'):number(Math.max(0,foe.required-army))+' '+t('short'))+'</small></section>'+
    '<section class="council-stat council-spoils"><h3>'+councilIcon('silverGained')+t('If won')+'</h3><div class="council-rewards">'+
    metric('flocks','Flocks','+'+number(foe.spoils.livestock))+metric('silver','Silver','+'+number(foe.spoils.silver))+metric('faith','Faith','+'+number(foe.spoils.faith))+
    '</div><small>'+t('Flocks go to the tribes. Silver is split between the camp treasury and the tribes.')+'</small></section>';
  // The muster modal decides the size of the host: any fighting men at all
  // can march, and the muster shows the odds for exactly what is committed.
  $('battleInquiry').textContent = battleInquiryComplete
    ? (foe.practice ? t('Moses finds a hostile raiding party. You may send a small force against this camp.') : t(ATTACK_COUNSEL[foe.id]))
    : t('Ask Moses to inquire before committing troops.');
  const advice = army<=0?t('Assign enough Watch crews in the morning to form at least one clan.'):'';
  const warning = sabbathAttackRestricted(foe)?t('A voluntary attack on the Sabbath costs up to 20 morale and 12 health points per tribe and causes illness in up to 4 additional camp members. Defending the camp remains permitted.'):'';
  $('battleHint').hidden = !battleInquiryComplete && !advice && !warning;
  $('battleHint').innerHTML='<span class="council-guidance">'+councilIcon('army')+'<span>'+t('The attack host comes from confirmed Watch crews. A tribe assigns a share of its remaining fighting men in proportion to its Watch crews. Moses with the staff aids the fight, but he is wounded if it fails.')+'</span></span>'+
    (advice?'<span class="council-guidance attention">'+councilIcon('army')+'<span>'+advice+'</span></span>':'')+
    (warning?'<span class="council-guidance danger">'+councilIcon('unrest')+'<span>'+warning+'</span></span>':'');
  $('battleActions').innerHTML = !battleInquiryComplete
    ? `<button class="primary" data-battle-action="inquire"><b>${councilIcon('inquire')}${t('Inquire')}</b></button>`
    : (
    `<button class="primary" data-battle-action="attack" ${army > 0 ? '' : 'disabled'}><b>${councilIcon('army')}${t('Muster')}</b><span>${t('Joshua')} · ${chanceA}%</span></button>` +
    `<button data-battle-action="staff" ${army > 0 ? '' : 'disabled'}><b>${councilIcon('staff')}${t('Staff')}</b><span>${t('Prayer')} · ${chanceS}${t("% · wounds Moses")}</span></button>`);
}

function resolveBattle(action){
  if (state.mode !== 'battle') return;
  if (action === 'withdraw'){ closeBattle(); say(t('The army withdraws. The foe waits in their camp.')); return; }
  const camp = state.foeCamp;
  if (!camp) return;
  const foe = FOES[camp.id];
  if (!foe || !namedFoeAvailable(camp.id)) return;
  if (action === 'inquire'){
    battleInquiryComplete = true;
    renderBattle();
    $('battleInquiry').focus();
    return;
  }
  if (!battleInquiryComplete || armySize() <= 0 || !['attack','staff'].includes(action)) return;
  const withStaff = action === 'staff';
  // The captain names what each tribe musters before the trumpet sounds.
  openMusterModal({
    kind:'attack', foe, withStaff,
    title: withStaff ? 'Muster the host — Moses with the staff' : 'Muster the host',
    goLabel: withStaff ? 'March with the staff' : 'Sound the trumpet',
    intro:t('How many clans does <b>each tribe</b> send against {name}?', { name: foeDisplayName(foe) }) + ' ' +
      (withStaff ? t('Moses holds up the staff of God while the army fights (Exodus 17) — Moses is wounded if it fails.') : t('Joshua leads them.')) + ' ' +
      t('The host marches with what the tribes commit — no more, no less.'),
    onConfirm: muster => { closeBattle(); startSiegeAssault(foe, withStaff, muster); }
  });
}

/** Actual campaign casualties and rewards, shared by preview and settlement. */
function battleSoulsLost(fallen){
  const available=Object.values(state.tribeStats).reduce((sum,row)=>sum+Math.max(0,Math.floor(row.population||0)),0);
  return Math.min(available,Math.max(0,Math.round(Number(fallen)||0)));
}
function tacticalBattleFallen(res,muster=siegeCtx?.muster){
  const raw=(res.playerSquadsLost||0)*(res.menPerSquad||14);
  // Squads abstract a number of troops. Never lose more souls than marched.
  const committed=muster?.mobileTotal!=null?muster.mobileTotal+(muster.postMen||0):muster?.total;
  return battleSoulsLost(Number.isFinite(committed)?Math.min(raw,Math.max(0,committed)):raw);
}
function victorySpoils(foe, fallen=0){
  const living=Object.values(state.tribeStats).reduce((sum,row)=>sum+Math.max(0,Math.floor(row.population||0)),0)>battleSoulsLost(fallen);
  const allSilver=Math.max(0,Math.round(foe.spoils.silver||0));
  const tribeShare=Math.round(allSilver*.5);
  return {manna:0,flocks:living?Math.max(0,Math.round(foe.spoils.livestock||0)):0,
    silver:allSilver-tribeShare+(living?tribeShare:0),campSilver:allSilver-tribeShare,tribalSilver:living?tribeShare:0};
}
/** Victory spoils for a defeated named foe (shared by all battle paths). */
function applyBattleVictory(foe, fallen){
  const camp = state.foeCamp;
  if (!namedFoeAvailable(foe.id)) return;
  fallen=battleSoulsLost(fallen);
  applyCasualties(fallen);
  // Spoils: flocks and half the silver spread across the tribes by
  // population share; the other half goes to the camp treasury.
  const spoil=victorySpoils(foe);
  const recipients=TRIBES.filter(t=>state.tribeStats[t.name]);
  const rows=recipients.map(t=>state.tribeStats[t.name]);
  const weights=rows.map(row=>Math.max(0,row.population||0));
  // Allocate every advertised unit exactly once; small spoils must not vanish
  // by independently rounding each tribe's fraction to zero.
  const flocks=apportionRaidUnits(spoil.flocks,weights),silver=apportionRaidUnits(spoil.tribalSilver,weights);
  rows.forEach((row,i)=>{
    row.livestock=Math.max(0,Math.round(row.livestock||0)+flocks[i]);
    row.silver=Math.max(0,Math.round(row.silver||0)+silver[i]);
  });
  state.silver += spoil.campSilver;
  recordBattleCollection({campSilver:spoil.campSilver,tribes:recipients.map((tribe,i)=>[tribe.name,silver[i],flocks[i],0])});
  state.faith = clamp(state.faith + foe.spoils.faith, 0, 100);
  state.score += foe.spoils.score;
  if (state.monthTracking){
    state.monthTracking.battlesWon = (state.monthTracking.battlesWon||0) + 1;
    state.monthTracking.spoils = (state.monthTracking.spoils||0) + spoil.silver;
  }
  state.foesDefeated = [...(state.foesDefeated||[]), foe.id];
  foeCamps = foeCamps.filter(c => c.id !== foe.id);
  state.foeCamp = null;
  updateStageMenu();
  if (camp) burst(camp.x, camp.y, '#e8b84a', 14);
  say(t('Victory! {name} are defeated: {f} flocks and {s} silver are taken as spoil. {n} men of Israel fell.', { name: foeDisplayName(foe), f: spoil.flocks, s: spoil.silver, n: fallen.toLocaleString() }));
  playSfx('coins', 0.35);
  haptic(25);
  saveGame();
}

/** A thrown-back named battle: casualties and wounds, not the field. */
function applyBattleFailure(foe, withStaff, fallen){
  fallen=battleSoulsLost(fallen);
  applyCasualties(fallen);
  loseWellbeing('raid',withStaff ? 8 : 14);
  state.faith = clamp(state.faith - 4, 0, 100);
  say(withStaff
    ? `${t("The battle wavers. Moses' arms grow heavy and the staff dips — the people fall back with heavy loss (")}${fallen.toLocaleString()} ${t("men). The foe still holds the field.")}`
    : `${t("The assault is thrown back with heavy loss (")}${fallen.toLocaleString()} ${t("men). The foe still holds the field.")}`);
  if (state.monthTracking) state.monthTracking.battlesLost = (state.monthTracking.battlesLost||0) + 1;
  playSfx('hurt', 0.4);
  haptic([20,50,20]);
}

/* ------------------------- tactical battles ---------------------------
   The siege battle system (js/siege.js) fights every raid and war. Each
   month the camp is raided for grain and flocks (a defend battle); the
   camp a can strike back at the raider camp to recover what was carried
   off (an attack battle); and the six wilderness battles unlock on their canonical narrative days. */

/* The six wilderness encounters link directly to the canonical narrative.
   No duplicated month/year constants: the event registry owns the date.
   Hormah I has its own foe ID, so defeating Amalek at Rephidim never skips it. */
const SIEGE_BATTLES = {
  'amalek':  { code:'B1', name:'Battle of Rephidim', scripture:'Exodus 17:8-16', mode:'defend', level:0,
    body:'The Amalekites attacked Israel\'s exhausted rear at Rephidim while Moses held the staff of God on the hill. Deploy the watch toward the approach the sentries mark, hold the grain and the flocks, and Joshua leads your squads against them.',
    foe:'amalek', menScale:0.9 },
  'failed-invasion':  { code:'B2', name:'First Battle of Hormah', scripture:'Numbers 14:39-45', mode:'attack', level:2,
    body:'Without Moses and without the ark, some of the people press up into the Canaanite hill country to undo the sentence of Kadesh. The Amalekites and Canaanites sweep down like bees — this assault is presumptuous and very hard; wisdom would wait.',
    foe:'hormah-first', menScale:1.15 },
  'arad': { code:'B3', name:'Second Battle of Hormah', scripture:'Numbers 21:1-3', mode:'attack', level:1,
    body:'As Israel comes by the road to Atharim in the fortieth year, the Canaanite king of Arad attacks and takes captives. Israel vows: the cities shall be devoted to destruction.',
    foe:'arad' },
  'sihon': { code:'B4', name:'Battle of Jahaz', scripture:'Numbers 21:21-24', mode:'defend', level:1,
    body:'Israel asked passage along the King\'s Highway and promised not to touch field or well. Sihon refused, mustered his whole army, and marched out to Jahaz to fall on the camp. Hold the field.',
    foe:'sihon', menScale:1.05 },
  'og': { code:'B5', name:'Battle of Edrei', scripture:'Numbers 21:33-35', mode:'defend', level:2,
    body:'Og, giant king of Bashan, last of the Rephaim, marches out with all his people to war at Edrei. The Lord said: do not fear him, I have given him into your hand.',
    foe:'og', menScale:1.25 },
  'midian': { code:'B6', name:'War with Midian', scripture:'Numbers 31:1-18', mode:'attack', level:2,
    body:'Avenging the conspiracy at Peor: a thousand of every tribe, Phinehas with the holy vessels and the trumpets, goes against the encampments of Midian and her five kings.',
    foe:'midian' }
};

function namedEncounterDay(storyId){ return MannaStory.byId.get(storyId)?.day ?? Infinity; }

function namedFoeAvailable(id, snapshot = state){
  const foe = FOES[id];
  if (!foe || (snapshot.foesDefeated||[]).includes(id)) return false;
  if (foe.practice) return true;
  if (snapshot.trial) return false;
  const storyId = Object.keys(SIEGE_BATTLES).find(key=>SIEGE_BATTLES[key].foe===id);
  return !!storyId && snapshot.day>=namedEncounterDay(storyId) && !!snapshot.story?.completed?.[storyId]?.acknowledged;
}

/* Sync unlocked named foes at story release, reload, dawn and station/report
   transitions. They are optional camps on the map, not another modal.
   Legacy unresolved opportunities are recovered and every due foe is tried;
   two foes in one month cannot overwrite one another. */
function syncNamedEncounterCamps(near = state.player){
  if (state.mode !== 'playing' || state.trial) return [];
  const added = [];
  for (const sched of Object.values(SIEGE_BATTLES)){
    if (!namedFoeAvailable(sched.foe) || foeCamps.some(c=>c.id===sched.foe)) continue;
    if (spawnFoeCamp(sched.foe,near) || spawnFoeCamp(sched.foe,CAMP)) added.push(sched.foe);
  }
  if (added.length) saveGame();
  return added;
}

// The siege levels are shared by camp engagements and fortified encounters.
const FOE_CITY_LEVEL = { amalek:0, 'hormah-first':2, arad:1, sihon:2, og:2, midian:3 };
const FOE_CITY_NAME = { arad:'Arad', sihon:'Heshbon', og:'Edrei' };
const ATTACK_COUNSEL = {
  amalek:'You may send Joshua against the Amalekite camp. Amalek attacked Israel at Rephidim.',
  'hormah-first':'The first assault at Hormah was presumptuous and ended in defeat. This optional tactical challenge cannot change the recorded story.',
  arad:'You may march against Arad. Its king attacked Israel and took captives.',
  sihon:'Israel asked for peaceful passage. Sihon refused and marched against the people. You may face his host.',
  og:'Og has marched out against Israel at Edrei. Do not fear his host. You may send the army.',
  midian:'You may send the appointed host against the Midianite encampment. Keep the muster to this encounter.'
};

function foeDisplayName(foe){
  const name=foe.practice && foe.stationName ? t('{station} · Raider {site}', {station:t(foe.stationName),site:t(foe.siteName)}) : t(foe.name);
  return name.charAt(0).toUpperCase()+name.slice(1);
}
function foeTargetName(foe){ return FOE_CITY_NAME[foe.id] ? t(FOE_CITY_NAME[foe.id]) : foeDisplayName(foe); }

/* Campaign-scale battle maths: the field is squad-grids; the journey army
   is thousands. Each deployed squad stands for menPerSquad fighting men. */
function siegeSquadCount(scale){
  return Math.max(5, Math.min(26, Math.round((typeof siegeLevyTotal==='function'?siegeLevyTotal():musterPoolTotal())/500 * (scale || 1))));
}
function siegeMenPerSquad(scale){
  const squads = siegeSquadCount(scale);
  return Math.max(8, Math.min(900, Math.round((typeof siegeLevyTotal==='function'?siegeLevyTotal():musterPoolTotal()) / Math.max(1, squads))));
}

/* Convert the living camp into a tactical battle field: tents, sentries
   and watchtowers take their real positions; the tabernacle stands as the
   hall tent; the stores carry the camp's manna and livestock. */
// Defense fields follow the actual camp footprint. Offensive terrain keeps
// its own 28-tile battlefield; a legitimate camp has a bounded civic radius.
function campaignBattleSurvey(pieces){
  const world=typeof N==='number'&&N>=28?N:144;
  const camp={x:Math.round(CAMP.x),y:Math.round(CAMP.y)};
  // A tower may be anywhere on the currently surveyed 3x3 window. Bounding
  // the actual pieces (rather than doubling the distance from camp) keeps
  // a far post visible without manufacturing a larger unsurveyed desert.
  const sites=[camp,...pieces.map(st=>({x:Math.round(st.x),y:Math.round(st.y)})).filter(st=>st.x>=1&&st.y>=1&&st.x<=world-2&&st.y<=world-2)];
  const minX=Math.min(...sites.map(p=>p.x)),maxX=Math.max(...sites.map(p=>p.x)),minY=Math.min(...sites.map(p=>p.y)),maxY=Math.max(...sites.map(p=>p.y));
  const need=Math.max(maxX-minX+1,maxY-minY+1)+6;
  const size=Math.min(world-(world%2),Math.max(28,2*Math.ceil(need/2)));
  const centre=(a,b)=>Math.max(size/2,Math.min(world-size/2,Math.round((a+b)/2)));
  return {size,surveySite:{x:centre(minX,maxX),y:centre(minY,maxY)}};
}
function defenseInCampBattle(st,size=28,site=CAMP){
  const c=size/2,x=Math.round(st.x)-Math.round(site.x)+c,y=Math.round(st.y)-Math.round(site.y)+c;
  return x>=1&&y>=1&&x<=size-2&&y<=size-2;
}
function campaignBattleField(){
  const lay = [], cs = CAMP, mirrorCamp=!state.trial;
  const actualTents=typeof campTents!=='undefined'?campTents:[];
  const civic=structures.filter(st=>['tent','pen','granary','sentry','tower'].includes(st.kind));
  const {size,surveySite}=mirrorCamp?campaignBattleSurvey([...actualTents,...civic]):{size:28,surveySite:{x:cs.x,y:cs.y}};
  const inside=st=>defenseInCampBattle(st,size,surveySite);
  const remotePosts=structures.filter(st=>defenseProfile(st)&&!inside(st)).length;
  const identity=(st,index,kind=st.kind)=>({worldX:st.x,worldY:st.y,worldKind:kind,...(index>=0?{structureIndex:index}:{})});
  // The central scene is the assembly shade before the sanctuary is raised.
  // It is scenery, not an independently destructible player-built structure.
  lay.push({ t:'palace', x:Math.round(cs.x), y:Math.round(cs.y), ...(mirrorCamp?{campCentre:true,assemblyStage:typeof sanctuaryVisualStage==='function'?sanctuaryVisualStage():'assembly'}:{}) });
  const staff=campDefenseStaffing(),tents=new Set(),postReinforcements=[];
  const addTent=st=>{
    const x=Math.round(st.x),y=Math.round(st.y),key=x+','+y,index=structures.indexOf(st);
    if(tents.has(key)||!inside(st)||(!mirrorCamp&&x===Math.round(cs.x)&&y===Math.round(cs.y)))return;
    tents.add(key);
    lay.push({t:'tent',x,y,lv:1,integrity:st.integrity??1,...identity(st,index,'tent'),campTentKey:index<0?key:null});
  };
  actualTents.forEach(addTent);
  structures.forEach((st,defenseIndex)=>{
    if(st.kind==='tent'){addTent(st);return;}
    const p=defenseProfile(st);
    if(!p)return;
    const local=inside(st),men=staff.get(st)||0;
    const stationary=state.trial?men:local?Math.min(100,men):0;
    const staffedProfile=typeof staffedDefenseProfile==='function'?staffedDefenseProfile(st,stationary):p;
    if(local)lay.push({t:st.kind,x:Math.round(st.x),y:Math.round(st.y),defenseIndex,...identity(st,defenseIndex),
      integrity:defenseCondition(st),lv:p.level,range:staffedProfile?.range||p.range,strength:staffedProfile?.strength||p.strength,height:p.height,
      capacity:p.capacity,staffed:stationary});
    if(!state.trial&&men>stationary)postReinforcements.push({x:st.x,y:st.y,clans:Math.floor((men-stationary)/100)});
  });
  // Real stores stay at their surveyed positions, even when empty. If grain
  // or flocks have no built storage, represent them by exposed sacks/animals
  // instead of conjuring new granaries or pens.
  const mannaStore=state.manna>0?Math.max(30,Math.round(state.manna)):0;
  const flocks=totalLivestock(),flockStore=flocks>0?Math.max(20,Math.round(flocks/50)):0;
  const exposedSite=(kind,flank)=>{
    const x0=Math.round(cs.x),y0=Math.round(cs.y),spots=[];
    for(let r=2;r<=Math.min(10,size/2-2);r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
      const x=x0+dx,y=y0+dy;
      if(!inside({x,y}))continue;
      if(typeof gtype!=='undefined'&&(!gtype[x]||gtype[x][y]===2))continue;
      if(lay.some(b=>b.x===x&&b.y===y)||civic.some(b=>Math.round(b.x)===x&&Math.round(b.y)===y))continue;
      if(typeof ter!=='undefined'&&(!ter[x]||ter[x][y]>=2))continue;
      spots.push({x,y,score:Math.abs(dx-2)+Math.abs(dy-flank)});
    }
    spots.sort((a,b)=>a.score-b.score||a.x-b.x||a.y-b.y);
    return spots[0]||{x:x0,y:y0};
  };
  for(const [kind,amount,flank] of [['granary',mannaStore/4,-2],['pen',flockStore,2]]){
    const placed=structures.filter(st=>st.kind===kind&&inside(st));
    if(placed.length){
      const share=amount/placed.length;
      for(const st of placed)lay.push({t:kind,x:st.x,y:st.y,loot:share,lootMax:share,integrity:st.integrity??1,...identity(st,structures.indexOf(st))});
    }else if(mirrorCamp){
      if(amount>0){const st=exposedSite(kind,flank);lay.push({t:kind,x:st.x,y:st.y,loot:amount,lootMax:amount,exposedStock:true});}
    }else{
      for(const dx of [-2,2])lay.push({t:kind,x:cs.x+dx,y:cs.y+flank,loot:amount/2,lootMax:amount/2});
    }
  }
  return {layout:lay,size,surveySite,mirrorCamp,remotePosts,mannaStore,flockStore,postReinforcements,garrison:campDefenseGarrison(state.watchDuty,state.trial?inside:()=>true)};
}

/* The active garrison occupies the existing posts. Only the distinct mobile
   companies may be deployed from reserve, and mobile losses stay with those
   tribes. The total host includes both without duplicating manpower. */
function defenseBattleMuster(mobile,garrison,kind='defend',postReinforcements=[]){
  const mobileByTribe=Object.fromEntries(TRIBES.map(t=>[t.name,quantizeMusterMen(t.name,mobile?.byTribe?.[t.name],kind)]));
  const mobileTotal=musterDraftTotal(mobileByTribe);
  const byTribe=Object.fromEntries(TRIBES.map(t=>[t.name,mobileByTribe[t.name]+(garrison.byTribe[t.name]||0)]));
  const postMen=Math.min(garrison.total,postReinforcements.reduce((n,p)=>n+p.clans*100,0));
  let left=postMen;
  const casualtyByTribe=Object.fromEntries(TRIBES.map(t=>{const take=Math.min(left,garrison.byTribe[t.name]||0);left-=take;return [t.name,mobileByTribe[t.name]+take];}));
  return {byTribe,total:mobileTotal+garrison.total,mobileByTribe,mobileTotal,garrisonMen:garrison.total,postMen,casualtyByTribe};
}

/* Battle totals carried to the end handler of the running battle. */
let siegeCtx = null;

/* The battlefield ground is the real land: sample the world's terrain and
   water grids around the battle site (the camp, or the foe's place on the
   master map) so the fight is fought on the same country the host marched
   through. Centered on the site; defense can include a larger civic camp. */
function battleTerrainAt(cx, cy, size=28, surveyed=false){
  if (!Number.isFinite(cx)) cx = CAMP.x;
  if (!Number.isFinite(cy)) cy = CAMP.y;
  const t = [], g = [], heights = [];
  for (let x=0;x<size;x++){ t.push(new Array(size)); g.push(new Array(size)); heights.push(new Array(size)); }
  for (let x=0;x<size;x++) for (let z=0;z<size;z++){
    const wx = Math.round(cx) + x - size/2, wz = Math.round(cy) + z - size/2;
    const ok = wx>=0 && wz>=0 && wx<N && wz<N;
    t[x][z] = ok ? ter[wx][wz] : 0;
    g[x][z] = ok ? gtype[wx][wz] : 0;
    heights[x][z] = ok ? gyAt(wx,wz) : 0;
  }
  const result={ter:t,gtype:g,heights,size,surveyed};
  if(surveyed){
    const nearby=[
      ...(typeof decor==='undefined'?[]:decor),
      ...(typeof woodNodes==='undefined'?[]:woodNodes.filter(d=>d.wood>0).map(d=>({...d,kind:'tree'}))),
      ...(typeof rockNodes==='undefined'?[]:rockNodes.filter(d=>d.stone>0).map(d=>({...d,kind:'rock'})))
    ];
    result.decor=nearby.filter(d=>['palm','rock','bush','tree','shrub','fire','market','crate'].includes(d.kind)).map(d=>({
      x:Math.round(d.x)-Math.round(cx)+size/2,y:Math.round(d.y)-Math.round(cy)+size/2,kind:d.kind
    })).filter(d=>d.x>=0&&d.y>=0&&d.x<size&&d.y<size);
    if(typeof palm!=='undefined')for(let x=0;x<size;x++)for(let y=0;y<size;y++){
      const wx=Math.round(cx)+x-size/2,wy=Math.round(cy)+y-size/2;
      if(palm[wx]?.[wy]&&!result.decor.some(d=>d.x===x&&d.y===y))result.decor.push({x,y,kind:'palm'});
    }
  }
  return result;
}

function siegeCampaignReport(context,res,muster=siegeCtx?.muster){
  const zero={manna:0,silver:0,flocks:0};
  const tacticalFallen=tacticalBattleFallen(res,muster);
  let fallen=tacticalFallen, gained={...zero},lost={...zero},recovered={...zero},silverSplit=null,priorLoss=null,recoverable=null;
  if(context.kind==='named'){
    if(res.win){
      const spoil=victorySpoils(context.foe,fallen);
      gained={manna:spoil.manna,silver:spoil.silver,flocks:spoil.flocks};
      silverSplit={camp:spoil.campSilver,tribes:spoil.tribalSilver};
    }else fallen=Math.round(context.men*.08);
  }else if(context.kind==='recovery'){
    const plan=recoveryLootPlan(context.camp,res);
    recovered={manna:plan.manna,silver:plan.silver,flocks:plan.flocks};
  }else if(context.kind==='monthly'||context.kind==='perimeter'){
    lost=raidPlunderPlan(res.savedPct,res.storeLoss,res.exposure);
    if(typeof recoverableRaidPlunder==='function')recoverable=recoverableRaidPlunder(lost,res);
    if(context.kind==='perimeter'){
      const prior=state.raidAlarm?.priorLoss||zero;priorLoss={...prior};
      lost.manna+=prior.manna;lost.silver+=prior.silver;lost.flocks+=prior.flocks;
      if(recoverable){recoverable.manna+=prior.manna;recoverable.silver+=prior.silver;recoverable.flocks+=prior.flocks;}
      const carried=raiders.reduce((sum,r)=>sum+(r.loot||0),0);
      const carriedSilver=raiders.reduce((sum,r)=>sum+(r.lootSilver||0),0);
      if(res.win)recovered={manna:carried,silver:carriedSilver,flocks:0};
      else {lost.manna+=carried;lost.silver+=carriedSilver;if(recoverable){recoverable.manna+=carried;recoverable.silver+=carriedSilver;}}
    }
  }
  return {kind:context.kind,gained,lost,recovered,silverSplit,...(priorLoss?{priorLoss}:{}),...(recoverable?{recoverable}:{}),soulsLost:battleSoulsLost(fallen)};
}
function beginSiege(cfg, onEnd){
  let sabbathPenalty=false;
  if(cfg.mode==='attack'&&!state.trial){
    if(state.mode!=='playing')return false;
    const muster=normalizeAttackMuster(cfg.muster);
    if(!muster.total){say(t('Assign enough Watch crews in the morning to form at least one clan.'));return false;}
    const foe=cfg.resultContext?.foe;
    if(foe&&!namedFoeAvailable(foe.id))return false;
    sabbathPenalty=sabbathAttackRestricted(foe);
    if(sabbathPenalty&&!confirmSabbathAttack(foe))return false;
    cfg.muster=muster;
    cfg.menPerSquad=Math.min(muster.total,cfg.menPerSquad||siegeMenPerSquad(1));
    const maxReserve=Math.round(siegeReserveForMen(muster.total,1)*(cfg.bless?1.35:1));
    cfg.reserve=Math.min(maxReserve,cfg.reserve||maxReserve);
    if(cfg.resultContext?.kind==='named'){
      cfg.resultContext={...cfg.resultContext,men:muster.total};
      if(state.foeCamp&&typeof marchHostTo==='function')marchHostTo(state.foeCamp);
    }
  }
  if(cfg.resultContext)cfg.previewResult=res=>siegeCampaignReport(cfg.resultContext,res,cfg.muster);
  if (!cfg.terrain){
    const site = cfg.site || CAMP;
    cfg.terrain = battleTerrainAt(site.x, site.y);
    if (cfg.cityZone) cfg.terrain.flat = 8;
  }
  siegeCtx = { mannaStart:state.manna, flocksStart:totalLivestock(), label:cfg.title || 'battle',
    muster: cfg.muster || null };
  /* Every battle opens under the same light the camp scene is showing. */
  cfg.hour = state.hour;
  if (state.monthTracking) state.monthTracking.battles = (state.monthTracking.battles||0) + 1;
  state.mode = 'siege';
  Siege.open(cfg, res => {
    if (state.mode === 'siege') state.mode = 'playing';
    if(res||!state.activeDefenseBattle)state.raidSeed=CORE.nextRaidSeed(state.raidSeed);
    else if(state.monthTracking)state.monthTracking.battles=Math.max(0,(state.monthTracking.battles||0)-1);
    onEnd(res);
    updateHud(true);
    updateCampUI();
    saveGame();
  });
  if(sabbathPenalty)applySabbathAttackPenalty();
  return true;
}

/* The monthly raid: raiders fall on the camp for grain and flocks and the
   player must defend the camp. Losses carve real manna and livestock out
   of the stores; what they carry off waits in their camp for a raid back. */
function launchSiegeRaid(){
  if (state.mode !== 'playing') { state.pendingSiegeRaid = true; return; }
  if(!state.trial&&typeof spawnRaid==='function'){
    if(raiders.length)return;
    spawnRaid(true);
    return;
  }
  // Keep the mandatory raid as a checkpoint until the outcome is settled.
  // Reloading a live tactical defense restarts the same encounter rather
  // than skipping it or counting its costs twice.
  state.pendingSiegeRaid=true; saveGame();
  state.pendingSiegeRaid=false;
  const field = campaignBattleField();
  const scale = 1 + (state.trial ? state.stationIndex : state.visited.size)*0.12 + (state.raiderCamp ? 0.1 : 0);
  const squads = siegeSquadCount(scale);
  const level = Math.min(2, Math.floor((state.trial ? state.stationIndex : state.visited.size)/3));
  const menPerSquad = Math.max(8, Math.min(900, Math.round(totalPopulation()/Math.max(1,squads))));
  const title = t('Year {y} · {m} — raid on the camp', { y: yearOfMonth(), m: monthName() });
  const byTribe = musterDraftFor('defend');
  const muster=defenseBattleMuster({byTribe},field.garrison);
  state.activeDefenseBattle='monthly';
  beginSiege({
    mode:'defend', title:'Raid on the camp', subtitle:title, level, resultContext:{kind:'monthly'},
    layout:field.layout, fieldSize:field.size,mirrorCamp:field.mirrorCamp,surveySite:field.surveySite,remotePosts:field.remotePosts,terrain:battleTerrainAt(field.surveySite.x,field.surveySite.y,field.size,field.mirrorCamp),garrisonMen:field.garrison.total,reserve:siegeReserveForMen(muster.total, scale),
    menPerSquad:Math.min(menPerSquad,muster.total||100),
    day:(yearOfMonth()-1)*12+monthOfYear(), site:CAMP, seed:state.raidSeed, muster
  }, res => {state.activeDefenseBattle=null;applyRaidResult(res, field);});
}

function applyRaidDefenseDamage(results,buildingLosses=[],baseTentLosses=[],baseTentDamage=[],burningSites=[]){
  buildingLosses=Array.isArray(buildingLosses)?buildingLosses:[];baseTentLosses=Array.isArray(baseTentLosses)?baseTentLosses:[];baseTentDamage=Array.isArray(baseTentDamage)?baseTentDamage:[];burningSites=Array.isArray(burningSites)?burningSites:[];
  const ruined=new Set(),damage={camp:{x:CAMP.x,y:CAMP.y},tents:0,pens:0,stores:0,postsDestroyed:0,postsDamaged:0,buildingsDamaged:0,markers:[]};
  const mark=(st,kind)=>damage.markers.push({x:st.x,y:st.y,kind});
  const persist=(st,integrity,base=false)=>{if(typeof recordCampRepair==='function')recordCampRepair(st,integrity,{base});};
  // Current tactical snapshots carry the actual world position and kind.
  // Validate identity before using an index, since removed/moved pieces can
  // otherwise point at the wrong building. Older fixture results use indices.
  const resolve=(r,allowed)=>{
    const match=st=>st&&allowed.includes(st.kind)&&(!r.kind||st.kind===r.kind)&&
      (!Number.isFinite(r.worldX)||Math.abs(st.x-r.worldX)<.01)&&(!Number.isFinite(r.worldY)||Math.abs(st.y-r.worldY)<.01);
    if(match(structures[r.index]))return structures[r.index];
    return Number.isFinite(r.worldX)&&Number.isFinite(r.worldY)?structures.find(match):null;
  };
  for(const r of results||[]){
    const st=resolve(r,['sentry','tower']);if(!st||!Number.isFinite(r.integrity))continue;
    if(r.integrity<=0){if(!ruined.has(st)){damage.postsDestroyed++;mark(st,'destroyed');persist(st,0);ruined.add(st);}}
    else if(r.integrity<defenseCondition(st)-.001){damage.postsDamaged++;mark(st,'damaged');persist(st,r.integrity);st.integrity=clamp(r.integrity,0,1);}
  }
  const burnAt=st=>burningSites.some(b=>!b.campTentKey&&
    (Number.isFinite(b.worldX)&&Number.isFinite(b.worldY)?Math.abs(st.x-b.worldX)<.01&&Math.abs(st.y-b.worldY)<.01:structures[b.structureIndex]===st));
  for(const r of buildingLosses){
    const st=resolve(r,['tent','pen','granary']);if(!st||ruined.has(st))continue;
    if(r.destroyed){ruined.add(st);damage[{tent:'tents',pen:'pens',granary:'stores'}[st.kind]]++;mark(st,'destroyed');persist(st,0);}
    else {const integrity=Math.min(Number.isFinite(r.integrity)?r.integrity:1,burnAt(st)?.75:1);
      if(integrity<(Number.isFinite(st.integrity)?st.integrity:1)-.001){damage.buildingsDamaged++;mark(st,'damaged');persist(st,integrity);st.integrity=integrity;}
    }
  }
  if(typeof campTents!=='undefined'){
    const lost=new Set(baseTentLosses.filter(k=>typeof k==='string')),reported=new Map(baseTentDamage.filter(r=>typeof r.campTentKey==='string').map(r=>[r.campTentKey,r]));
    campTents=campTents.filter(st=>{
      const key=Math.round(st.x)+','+Math.round(st.y),r=reported.get(key);
      // When the full result has coordinates, reject a mismatched identity.
      if(r&&((Number.isFinite(r.worldX)&&Math.abs(st.x-r.worldX)>=.01)||(Number.isFinite(r.worldY)&&Math.abs(st.y-r.worldY)>=.01)))return true;
      if(lost.has(key)||r?.destroyed){
        damage.tents++;mark(st,'destroyed');persist(st,0,true);
        state.ruinedCampTents=[...new Set([...(state.ruinedCampTents||[]),key])];return false;
      }
      const burning=burningSites.some(b=>b.campTentKey===key),integrity=Math.min(Number.isFinite(r?.integrity)?r.integrity:1,burning?.75:1);
      if(integrity<(Number.isFinite(st.integrity)?st.integrity:1)-.001){damage.buildingsDamaged++;mark(st,'damaged');persist(st,integrity,true);st.integrity=integrity;}
      return true;
    });
  }
  if(ruined.size)structures=structures.filter(st=>!ruined.has(st));
  if(damage.markers.length)markRebuild();
  return damage;
}

// Largest remainders assign whole units with no loss or duplication from
// rounding each tribe independently. Stable tribe order breaks ties.
function apportionRaidUnits(amount, weights){
  amount = Math.max(0, Math.round(Number(amount) || 0));
  const total = weights.reduce((sum, n) => sum + n, 0);
  if (!amount || !total) return weights.map(() => 0);
  const shares = weights.map((n, i) => {
    const scaled = amount * n / total, whole = Math.floor(scaled);
    return {i, whole, remainder:scaled - whole};
  });
  const rest = amount - shares.reduce((sum, item) => sum + item.whole, 0);
  shares.slice().sort((a,b) => b.remainder - a.remainder || a.i - b.i)
    .slice(0, rest).forEach(item => item.whole++);
  return shares.map(item => item.whole);
}

function raidPlunderPlan(savedPct,storeLoss,exposure=1){
  const rate = Number.isFinite(savedPct) ? Math.max(0, Math.min(1, (100-savedPct)/100)) : 0;
  const herd=Object.values(state.tribeStats).reduce((sum,row)=>sum+Math.max(0,Math.floor(row.livestock||0)),0);
  const risk=Number.isFinite(exposure)?Math.max(0,Math.min(1,exposure)):1;
  const portion=k=>risk*(Number.isFinite(storeLoss?.[k])?Math.max(0,Math.min(1,storeLoss[k])):rate);
  return {manna:Math.min(state.manna,Math.round(state.manna*portion('grain'))),
    silver:Math.min(state.silver,Math.round(state.silver*rate*risk)),flocks:Math.round(herd*portion('flocks'))};
}
function recoverableRaidPlunder(loss,res){
  if(!res.escapedStoreShare)return {...loss};
  const share=(amount,k)=>Math.min(amount,Math.round(amount*Math.max(0,Math.min(1,(res.escapedStoreShare[k]||0)/Math.max(.000001,res.storeLoss?.[k]||0)))));
  return {manna:share(loss.manna,'grain'),flocks:share(loss.flocks,'flocks'),silver:loss.silver};
}
function takeRaidPlunder(savedPct,storeLoss,exposure){
  const rows = Object.values(state.tribeStats);
  const herds = rows.map(row => Math.max(0, Math.floor(row.livestock || 0)));
  const herd = herds.reduce((sum,n) => sum+n,0);
  const {manna,silver,flocks}=raidPlunderPlan(savedPct,storeLoss,exposure);
  const losses = apportionRaidUnits(flocks, herds);
  if (state.monthTracking){
    if (manna > 0) state.monthTracking.raidFoodBase = Math.max(state.monthTracking.raidFoodBase || 0, state.manna);
    if (flocks > 0) state.monthTracking.raidFlockBase = Math.max(state.monthTracking.raidFlockBase || 0, herd);
  }
  state.manna -= manna;
  state.silver -= silver;
  rows.forEach((row,i) => { if (losses[i]) row.livestock -= losses[i]; });
  return {manna, silver, flocks};
}

function creditRecoveredRaidLoot(manna, silver, flocks = 0){
  const wt = state.monthTracking;
  if (!wt) return;
  wt.stolen = Math.max(0, (wt.stolen || 0) - manna);
  wt.silverLost = Math.max(0, (wt.silverLost || 0) - silver);
  wt.flocksLost = Math.max(0, (wt.flocksLost || 0) - flocks);
}

/* Resolve what the raiders actually stole from the campaign stores. */
function applyRaidResult(res, field){
  if (!res){ say(t('The raid is unresolved. The camp waits for your defense.')); state.pendingSiegeRaid = true; return; }
  applyRaidDefenseDamage(res.defenses,res.buildingLosses,res.baseTentLosses,res.baseTentDamage,res.burningTentSites);
  const won = !!res.win;
  const {manna:mannaStolen, silver:silverStolen, flocks:flocksStolen} = takeRaidPlunder(res.savedPct,res.storeLoss,res.exposure);
  const fallen = tacticalBattleFallen(res);
  applyCasualties(fallen);
  const level = Math.min(2, Math.floor((state.trial ? state.stationIndex : state.visited.size)/3));
  recordRaid({ label:'monthly raid', success: won, stolen:mannaStolen, silver:silverStolen, flocks:flocksStolen });
  if (state.monthTracking){
    state.monthTracking.raids = (state.monthTracking.raids||0) + 1;
    if (won) state.monthTracking.raidersDefeated = (state.monthTracking.raidersDefeated||0)+1;
    state.monthTracking.stolen = (state.monthTracking.stolen||0) + mannaStolen;
    state.monthTracking.silverLost = (state.monthTracking.silverLost||0) + silverStolen;
    state.monthTracking.flocksLost = (state.monthTracking.flocksLost||0) + flocksStolen;
  }
  if (won && !mannaStolen && !flocksStolen && !silverStolen){
    state.faith = clamp(state.faith + 2, 0, 100);
    state.score += 40;
    say(t('Raid repelled! {blurb} {lost}.', { blurb: t(res.blurb), lost: fallen ? t('{n} of your men fell', { n: fallen.toLocaleString() }) : t('No men were lost') }));
    state.raiderCamp = null;
    playSfx('day', 0.3);
  } else {
    const stolen=typeof recoverableRaidPlunder==='function'?recoverableRaidPlunder({manna:mannaStolen,silver:silverStolen,flocks:flocksStolen},res):{manna:mannaStolen,silver:silverStolen,flocks:flocksStolen};
    tieRaiderCamp(level, stolen.manna, stolen.flocks, stolen.silver);
    say(t('The raid is over. {blurb} {taken}{fallen}.{more}', { blurb: t(res.blurb), taken: (mannaStolen ? t('{n} manna and', { n: mannaStolen })+' ' : '') + (silverStolen ? t('{n} silver and', { n: silverStolen })+' ' : '') + (flocksStolen ? t('{n} flocks carried off', { n: flocksStolen.toLocaleString() })+' ' : ''), fallen: fallen ? t(' · {n} of your men fell', { n: fallen.toLocaleString() }) : '', more: (mannaStolen||flocksStolen||silverStolen) ? ' '+t('Their camp waits near the camp with the plunder — advance on the Raider camp chip to bring it home.') : '' }));
    playSfx('hurt', 0.3);
  }
}

/* A perimeter night raid answered by the mustered tribes: the same tactical
   defend battle as the monthly raid — the real camp layout, its stores, and
   the tribes' committed men deployed on the field — so the player watches
   the camp's defenders hold the line instead of a dice roll. */
function launchPerimeterDefense(muster){
  const field = campaignBattleField();
  const host=defenseBattleMuster(muster,field.garrison,'defend-raid',field.postReinforcements);
  /* Deployable defenders are everything the camp can field: the mobile
     companies plus the garrison on sentry posts and watch towers. */
  const availableCompanies=Math.floor(host.total/100);
  state.activeDefenseBattle='perimeter';
  beginSiege({
    mode:'defend', title:'Raid on the camp', subtitle:state.raidAlarm?.monthly?'Monthly raid — hold the line':'Night raid — hold the line', level:Math.min(2,Math.floor((raiders.length-1)/3)), resultContext:{kind:'perimeter'},
    layout:field.layout,fieldSize:field.size,mirrorCamp:field.mirrorCamp,surveySite:field.surveySite,remotePosts:field.remotePosts,terrain:battleTerrainAt(field.surveySite.x,field.surveySite.y,field.size,field.mirrorCamp),garrisonMen:field.garrison.total,postReinforcements:field.postReinforcements,alarm:state.raidAlarm,
    raidApproach:raiders.map(r=>({x:r.x-CAMP.x,y:r.y-CAMP.y})),
    reserve:Math.min(26,availableCompanies)*90, menPerSquad:100,raidMenPerSquad:Math.min(150,60+Math.floor(yearOfMonth()/5)*10),
    day:(yearOfMonth()-1)*12+monthOfYear(), site:CAMP, seed:state.raidSeed, muster:host
  }, res=>{state.activeDefenseBattle=null;applyPerimeterRaidResult(res);});
}

/* Resolve a perimeter defense fought on the field: the battle's saved stores
   carve losses out of the campaign, and the raiders standing at the perimeter
   flee or are driven off with whatever they had already grabbed tonight. */
function applyPerimeterRaidResult(res){
  const carried = raiders.reduce((s,r) => s + (r.loot||0), 0);
  const carriedSilver = raiders.reduce((s,r) => s + (r.lootSilver||0), 0);
  const count = raiders.length;
  const prior=state.raidAlarm?.priorLoss||{manna:0,silver:0,flocks:0};
  const monthly=!!state.raidAlarm?.monthly;
  if (!res){
    // A cancelled field does not settle the still-approaching raiders.
    if(state.perimeterDeployment){
      state.manna+=state.perimeterDeployment.manna;
      state.campWater=clamp(state.campWater+state.perimeterDeployment.water,0,100);
    }
    state.perimeterDeployment=null;
    if(raiders.length)openRaidDefense(raiders[0],state.raidAlarm);
    return;
  }
  const deployment=state.perimeterDeployment||{};
  state.perimeterDeployment=null;
  const burningTargets=(res.burningTentSites||[]).map(b=>b.campTentKey?campTents.find(st=>Math.round(st.x)+","+Math.round(st.y)===b.campTentKey):structures[b.structureIndex]).filter(Boolean);
  const damage=applyRaidDefenseDamage(res.defenses,res.buildingLosses,res.baseTentLosses,res.baseTentDamage,res.burningTentSites);
  const won = !!res.win;
  const {manna:mannaStolen, silver:silverStolen, flocks:flocksStolen} = takeRaidPlunder(res.savedPct,res.storeLoss,res.exposure);
  const fallen = tacticalBattleFallen(res);
  applyCasualties(fallen);
  // Earlier perimeter loot was recorded when it was taken. Record only
  // the additional battle losses, and debit the original theft if recovered.
  const mannaGone = mannaStolen + (won ? 0 : carried);
  const silverGone = silverStolen + (won ? 0 : carriedSilver);
  // Already-escaped losses were transferred at the alarm. Only new losses
  // are added here; a successful defense can still leave prior plunder missing.
  const stolen=recoverableRaidPlunder({manna:mannaStolen,silver:silverStolen,flocks:flocksStolen},res);
  if(stolen.manna||stolen.silver||stolen.flocks||(!won&&(carried||carriedSilver)))tieRaiderCamp(0,stolen.manna+(won?0:carried),stolen.flocks,stolen.silver+(won?0:carriedSilver));
  if (state.monthTracking){
    const wt = state.monthTracking;
    wt.stolen = (wt.stolen || 0) + mannaStolen;
    wt.silverLost = (wt.silverLost || 0) + silverStolen;
    wt.flocksLost = (wt.flocksLost || 0) + flocksStolen;
    if (won){
      wt.raidersDefeated = (wt.raidersDefeated || 0) + count;
      wt.defenseWins = (wt.defenseWins || 0) + 1;
    } else wt.defenseLosses = (wt.defenseLosses || 0) + 1;
  }
  if (won){
    state.manna += carried;
    state.silver += carriedSilver;
    recordBattleCollection({recoveredManna:carried,recoveredSilver:carriedSilver});
    creditRecoveredRaidLoot(carried, carriedSilver);
    state.faith = clamp(state.faith + 1.5, 0, 100);
    state.score += 15*count;
    clearRaiders('The raiders are driven off into the dark.');
    const took = [mannaStolen ? mannaStolen+' manna' : '', silverStolen ? silverStolen+' silver' : '', flocksStolen ? flocksStolen.toLocaleString()+' flocks' : ''].filter(Boolean).join(', ');
    say(t('The mustered tribes hold the line!{took}{fallen}', { took: took ? ' '+t('The raiders still took {x}.', { x: took }) : ' '+t('Nothing was lost.'), fallen: fallen ? ' '+t('{n} men fell.', { n: fallen.toLocaleString() }) : ' '+t('No men fell.') }));
    playSfx('coins', 0.3);
  } else {
    state.faith = clamp(state.faith - 2, 0, 100);
    clearRaiders('The raiders slip away with their plunder.');
    say(t('The line breaks — raiders take {m} manna, {s} silver and {f} flocks.{fallen}', { m: mannaGone, s: silverGone, f: flocksStolen.toLocaleString(), fallen: fallen ? ' '+t('{n} men fell.', { n: fallen.toLocaleString() }) : '' }));
    playSfx('hurt', 0.35);
  }
  state.raidSpawned=true;
  const oldFires=new Set(tentFires);
  const tentsLit=igniteTents(burningTargets.length,undefined,burningTargets);
  for(const f of tentFires)if(!oldFires.has(f))damage.markers.push({x:f.x,y:f.y,kind:'burning'});
  const label=monthly?'monthly raid':'night raid';
  recordRaid({ label, success:won, stolen:mannaGone+prior.manna, silver:silverGone+prior.silver, flocks:flocksStolen+prior.flocks });
  renderQuickRaidOutcome({label,success:won,stolen:mannaGone+prior.manna,silverLost:silverGone+prior.silver,flocksLost:flocksStolen+prior.flocks,recoveredManna:won?carried:0,recoveredSilver:won?carriedSilver:0,mannaSpent:deployment.manna,waterSpent:deployment.water,soulsLost:fallen,tentsLit,damage,recoverable:{manna:stolen.manna+prior.manna+(won?0:carried),silver:stolen.silver+prior.silver+(won?0:carriedSilver),flocks:stolen.flocks+prior.flocks}});
}

/* Raiders pitch their camp nearby with the loot from a raid. */
function tieRaiderCamp(level, mannaLost, flocksLost, silverLost){
  const prior = state.raiderCamp || { manna:0, flocks:0, silver:0, level:0 };
  const next = {
    manna: Math.max(0, (prior.manna||0) + mannaLost),
    flocks: Math.max(0, (prior.flocks||0) + flocksLost),
    silver: Math.max(0, (prior.silver||0) + (silverLost||0)),
    level: Math.min(2, Math.max(prior.level||0, level)),
    day: state.day,
    lootMonth: Math.floor((state.day - 1) / DAYS_PER_MONTH),
    monthLoot: {},
    x: Number.isFinite(prior.x) ? prior.x : Math.min(N-1, Math.max(0, Math.round(CAMP.x + (Math.random()<.5?-1:1)*(16+Math.random()*8)))),
    y: Number.isFinite(prior.y) ? prior.y : Math.min(N-1, Math.max(0, Math.round(CAMP.y + (Math.random()<.5?-1:1)*(16+Math.random()*8))))
  };
  for (const [key, lost] of Object.entries({manna:mannaLost, flocks:flocksLost, silver:silverLost || 0})){
    next.monthLoot[key] = (prior.lootMonth === next.lootMonth ? prior.monthLoot?.[key] || 0 : 0) + lost;
  }
  if (next.manna===0 && next.flocks===0 && next.silver===0){ state.raiderCamp = null; return; }
  state.raiderCamp = next;
  say(t('The raiders fall back to their camp carrying {m} manna, {s} silver and {f} flocks. Strike their camp to bring home what they stole.', { m: next.manna, s: next.silver, f: next.flocks.toLocaleString() }));
}

// Remove recovered units from a surviving raider camp before the next
// attempt, pay exactly once, and only credit losses from the current month.
function recoveryLootPlan(camp,res){
  const share=Number.isFinite(res.recoveredPct)?Math.max(0,Math.min(1,res.recoveredPct/100)):(res.win?1:0);
  const recovered=Object.fromEntries(['manna','silver','flocks'].map(key=>[key,Math.round(Math.max(0,Math.round(camp[key]||0))*share)]));
  return {...recovered,share};
}
function recoverRaiderCampLoot(camp, res){
  const plan=recoveryLootPlan(camp,res),share=plan.share;
  const current = camp.lootMonth === Math.floor((state.day - 1) / DAYS_PER_MONTH);
  const recovered = {};
  const credits = {};
  for (const key of ['manna','silver','flocks']){
    const total = Math.max(0, Math.round(camp[key] || 0));
    const units = recovered[key] = plan[key];
    const tagged = Math.min(total, Math.max(0, Math.round(camp.monthLoot?.[key] || 0)));
    const credit = total ? Math.round(units * tagged / total) : 0;
    credits[key] = current ? credit : 0;
    camp[key] = total - units;
    if (camp.monthLoot) camp.monthLoot[key] = tagged - credit;
  }
  const names=Object.keys(state.tribeStats);
  const rows=names.map(name=>state.tribeStats[name]);
  const populated = rows.some(row => row.population > 0);
  const allocations = apportionRaidUnits(recovered.flocks, rows.map(row => populated ? row.population || 0 : 1));
  rows.forEach((row,i) => { if (allocations[i]) row.livestock = (row.livestock || 0) + allocations[i]; });
  state.manna += recovered.manna;
  state.silver += recovered.silver;
  recordBattleCollection({recoveredManna:recovered.manna,recoveredSilver:recovered.silver,
    tribes:names.map((name,i)=>[name,0,0,allocations[i]])});
  if (recovered.manna || recovered.silver || recovered.flocks) state.score += Math.round(60 * share);
  creditRecoveredRaidLoot(credits.manna, credits.silver, credits.flocks);
  return {...recovered, share};
}

/* The player's raid on the raider camp: an attack battle; win returns
   the stolen grain and the flocks. */
function openRaiderCampRaid(){
  const camp = state.raiderCamp;
  if (state.mode !== 'playing' || !camp) return;
  if(!armySize()){say(t('Assign enough Watch crews in the morning to form at least one clan.'));return;}
  const menPerSquad = siegeMenPerSquad(1);
  state.mode='battle-briefing';
  Siege.briefing({
    title:'Raid the raider camp',
    subtitle:'Recover the plunder',
    body:t('Their camp holds {m} manna, {s} silver and {f} flocks carried off from the camp of Israel. Choose the tribes that march, storm their encampment, scatter their watch, and burn their hall tent before the sun sets on the field.', {m:camp.manna,s:camp.silver||0,f:camp.flocks.toLocaleString()}),
    goLabel:'Muster the tribes'
  }, go => {
    if(state.mode==='battle-briefing')state.mode='playing';
    if (!go){ say(t('You hold the war council short. The raider camp waits.')); return; }
    openMusterModal({
      kind:'attack',
      title:'Muster the recovery raid',
      goLabel:'March on their camp',
      intro:t('Choose how many clans <b>each tribe</b> sends to the raider camp to recover the {m} manna, {s} silver and {f} flocks.', { m:camp.manna, s:camp.silver||0, f:camp.flocks.toLocaleString() }),
      onConfirm: muster => {
        beginSiege({
          mode:'attack', title:'Raid on the raider camp', subtitle:'Recover what was stolen', rec:true, resultContext:{kind:'recovery',camp},
          loot: camp.manna + camp.flocks + (camp.silver||0), level: camp.level || 0,
          reserve: siegeReserveForMen(muster.total, 1), menPerSquad, site: camp,
          seed: (state.raidSeed*7 + 13) >>> 0, muster
        }, res => {
          if (!res){ say(t('The raid broke off.')); return; }
          const fallen = tacticalBattleFallen(res);
          const {manna:mannaHome, silver:silverHome, flocks:flocksHome, share:recShare} = recoverRaiderCampLoot(camp, res);
          applyCasualties(fallen, muster.byTribe);
          if (res.win || recShare >= 0.6){
            state.raiderCamp = null;
            if (state.monthTracking) state.monthTracking.raidersDefeated = (state.monthTracking.raidersDefeated||0) + 1;
            recordRaid({ label:'raider camp crushed', success:true, stolen:0, silver:0, flocks:0 });
            say(t('Plunder recovered: {m} manna, {s} silver and {f} flocks are borne home. {lost}.', { m: mannaHome, s: silverHome, f: flocksHome.toLocaleString(), lost: fallen ? t('{n} men fell', { n: fallen.toLocaleString() }) : t('No men fell') }));
            playSfx('coins', 0.3);
          } else {
            if (!camp.manna && !camp.silver && !camp.flocks) state.raiderCamp = null;
            recordRaid({ label:'raider camp raid', success:false, stolen:0, flocks:0 });
            say(t('The raid on the raider camp fails. {blurb} {fallen} The rest of the plunder is still theirs.', { blurb: t(res.blurb), fallen: fallen ? t('{n} men fell.', { n: fallen.toLocaleString() })+' ' : '' }));
            playSfx('hurt', 0.35);
          }
        });
      }
    });
  });
}

/* A scheduled wilderness battle (by journey year and month) or a war
   council opened at a foe camp on the map: the tactical assault itself.
   muster carries the per-tribe troops the player chose in the muster modal. */
function deployRecommendedHost(camp){
  const foe = FOES[camp?.id];
  if (!foe || !namedFoeAvailable(camp.id) || state.mode !== 'playing' || armySize() <= 0) return;
  const byTribe = musterDraftFor('attack', foe, true);
  const total = musterDraftTotal(byTribe);
  if (total > 0){
    state.foeCamp = camp;
    startSiegeAssault(foe, false, {byTribe,total});
  }
}

function startSiegeAssault(foe, withStaff, muster){
  if (state.mode!=='playing'||!namedFoeAvailable(foe.id)) return;
  muster=normalizeAttackMuster(muster);
  if(!muster.total){say(t('Assign enough Watch crews in the morning to form at least one clan.'));return;}
  const level = foe.practice ? 0 : FOE_CITY_LEVEL[foe.id] ?? 1;
  const cityName = FOE_CITY_NAME[foe.id];
  const campRaid = !cityName;
  const menPerSquad = siegeMenPerSquad(1);
  const men = muster.total;
  beginSiege({
    mode:'attack', title: cityName ? t('Assault on {name}',{name:t(cityName)}) : t('Battle against {name}',{name:t(foe.name)}), subtitle: t(foe.name) + ' · ' + foe.scripture,
    level, outpost:campRaid, practice:!!foe.practice, resultContext:{kind:'named',foe,men}, reserve: Math.round(siegeReserveForMen(men, 1)*(withStaff?1.35:1)), menPerSquad,
    site: state.foeCamp || CAMP, cityZone: !campRaid,
    seed: state.raidSeed * 3 + 101, bless: withStaff, muster
  }, res => {
    if (!res){ say(t('The battle was called off.')); return; }
    const fallen = tacticalBattleFallen(res);
    if (res.win){
      applyBattleVictory(foe, fallen);
    } else {
      applyBattleFailure(foe, withStaff, Math.round(men * 0.08));
    }
  });
}

/* Monthly wild-card raid follows the court as usual. Named encounters
   unlock independently, immediately after each story outcome is acknowledged. */
function maybeSiegeMonth(){
  if (state.mode !== 'playing') return;
  if (!state.pendingSiegeRaid){syncNamedEncounterCamps();return;}
  if(!state.trial&&state.hour>=5.5&&state.hour<20)return;
  if (state.tutorialStep >= 0 && !state.tutorialDone)return;
  syncNamedEncounterCamps();
  if (state.pendingSiegeRaid) launchSiegeRaid();
}

/* Distribute fallen soldiers across the tribes. A battle whose host was
   mustered tribe by tribe (siegeCtx.muster) lays its dead where its men
   stood: by committed troops. Otherwise losses fall by population share. */
function applyCasualties(fallen, byTribe){
  if (!(fallen > 0)) return;
  const names = Object.keys(state.tribeStats);
  const rows = names.map(name => state.tribeStats[name]);
  const available = rows.map(row => Math.max(0, Math.floor(row.population || 0)));
  const target = battleSoulsLost(fallen);
  const dist = byTribe || siegeCtx?.muster?.casualtyByTribe || siegeCtx?.muster?.mobileByTribe || siegeCtx?.muster?.byTribe;
  const committed = dist ? names.map((name,i) => Math.min(available[i], Math.max(0, Math.floor(dist[name] || 0)))) : available;
  const first = apportionRaidUnits(Math.min(target, committed.reduce((sum,n) => sum+n,0)), committed);
  const spare = available.map((n,i) => n-first[i]);
  const overflow = apportionRaidUnits(target-first.reduce((sum,n) => sum+n,0), spare);
  rows.forEach((row,i) => { row.population = available[i] - first[i] - overflow[i]; });
  state.armyCasualties = (state.armyCasualties || 0) + target;
}

