/* Render-free integration test. Run from any cwd with Node; uses real game modules.
 * World geometry, rendering, perimeter movement, and tactical battle outcomes are fixtures.
 * Never reads browser storage. Controlled victories are a baseline, not a tactical win claim.
 */
const fs=require('fs'),path=require('path'),vm=require('vm'),acorn=require('acorn'),assert=require('assert/strict');
const mixed=process.argv.includes('--mixed'),severe=process.argv.includes('--severe'),neglect=process.argv.includes('--neglect');
const dialogueAudit=process.argv.includes('--dialogue-audit');
const scenario=severe?'severe raids':neglect?'neglected stores':mixed?'mixed':'favourable';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),clone=x=>JSON.parse(JSON.stringify(x));
const files={boot:'js/game/01-boot-core.js',state:'js/game/04-state.js',time:'js/game/07-time.js',trials:'js/game/08-trials.js',muster:'js/game/10-muster.js',story:'js/game/20-story-events.js',combat:'js/game/06-encounters.js',gameplay:'js/game/09-gameplay.js',tasks:'js/game/21-journey-tasks.js'};
function extract(file,names){const src=read(files[file]),ast=acorn.parse(src,{ecmaVersion:2022});let map=new Map;for(const n of ast.body){if(n.type==='FunctionDeclaration')map.set(n.id.name,src.slice(n.start,n.end));else if(n.type==='VariableDeclaration'){for(const d of n.declarations){if(d.id.type==='Identifier')map.set(d.id.name,n.kind+' '+src.slice(d.start,d.end)+';')}}}return names.split(' ').map(n=>{if(!map.has(n))throw Error('No '+n+' in '+file);return map.get(n)}).join('\n')}
async function main(){
let seed=Number(process.argv.find(a=>a.startsWith('--seed='))?.slice(7) ?? 123456) >>> 0;let math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const noop=()=>{},elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{classList:{add:noop,remove:noop},querySelector:()=>({scrollTop:0}),textContent:''});return elements.get(id)};
const c=vm.createContext({console,Math:math,$,ROLE_ICONS:{},CAMP:{x:72,y:72},N0:48,DEFAULT_WORLD_SEED:20261115,foeCamps:[],woodNodes:[{x:72,y:72,wood:80,max:80}],rockNodes:[{x:72,y:72,stone:80,max:80}],waterNearCamp:()=>true,felled:new Set,people:[],raiders:[],structures:[],manna:[],musterCopyFrom:null,autoMusterUndo:null,autoMusterNotice:'',musterView:'overview',musterTribeTab:'work',musterOverviewTab:'tribes',musterStoresView:'forecast',musterPriority:'',musterPriorityNotice:'',mobileMusterNotice:'',musterMovePrompt:null,musterMoveNotice:'',storyBusy:false,siegeCtx:null,localStorage:{removeItem:noop},window:null,fetch:async f=>({ok:true,json:async()=>JSON.parse(read(f))}),clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),say:noop,t:(s,v={})=>s.replace(/\{(\w+)\}/g,(m,k)=>v[k]??m),playSfx:noop,haptic:noop,markRebuild:noop,renderRoleMuster:noop,destroyCollectionCharts:noop,updateCampUI:noop,updateHud:noop,updateStageMenu:noop,clearMusterCaseVerdicts:noop,saveGame:noop,spawnManna:noop,clearRaiders:noop,spawnRaid:noop,inMap:()=>false,traitCounts:()=>({murmurer:0}),totalHoard:()=>0,sickenCitizens:n=>{vm.runInContext('state.sick+='+n,c)},healSickCitizens:n=>{vm.runInContext('state.sick=Math.max(0,state.sick-'+n+')',c)},buildOffenders:()=>[],buildMonthReport:()=>({}),currentStation:()=>({name:'oasis'}),igniteTents:()=>0,checkMigration:()=>false,marchCampDaily:()=>null,haltNearCamp:()=>null,tieRaiderCamp:noop,recordRaid:noop,applyRaidDefenseDamage:noop,CAMP_DEFENSE_RANGE:{tower:5.5,sentry:5},musterCaseVerdicts:[],settingsTab:'',SAVE_KEY:'qa',SAVE_BACKUP_KEY:'qa-backup'});
c.window=c;
vm.runInContext(read('js/weekly.js')+'\n'+read('js/game/00-story-data.js')+'\n'+read('js/game/00-story-core.js'),c);
for(const f of ['data/bundle.js','js/rng.js','js/generator.js','js/engine.js'])vm.runInContext(read('city-gate/'+f),c,{filename:f});
vm.runInContext(extract('boot','QUOTA DAYS_PER_MONTH MONTHS_PER_YEAR TOTAL_YEARS TOTAL_MONTHS TOTAL_DAYS MONTH_NAMES STATIONS TRIBES LABOR_ROLES BUILD_COSTS FOES yearOfMonth monthOfYear dayOfMonth monthName currentQuota dailyQuota dailyWaterNeed seedTribeStats tribeCrewCap canAssignRole musterDayInfo campCareRequirement normalizeCampCare campTravelDay campTravelPending dailyMealQuota dailyGatherFoodTarget consumeCampFood emptyTribeRoles seedTribeRoles roleAllocationTotal laborTotals localCampSupply campRelocationReason availableCampResource provisionsForageLimit provisionsForageCrewCost foodCrewHarvest mannaCrewHarvest laborYields totalPopulation beginMonthTracking beginYearTracking totalLivestock weeklyRaidLossShare tribeGrowthRates'),c);
vm.runInContext(extract('state','state WELLBEING_CAUSES normalizeWellbeingHistory loseWellbeing JOURNEY_STATION_EVENTS stationStoryEvent stationUnlockDay journeyStationTotal journeyReachedCount campaignRouteComplete campaignPrologueNext journeyEventReady stationAvailable currentStation pickNextStation syncJourneyStation journeyCampTask mannaEnabled sabbathMannaEnabled foodLabel foodSentence spoilBasketFood'),c);
// Actual protected basket setter; do not fake spoilage or provision consumption.
const foodStateSource=read(files.state), foodStateStart=foodStateSource.indexOf('const DEPARTURE_PROVISIONS'),foodStateEnd=foodStateSource.indexOf('function mannaEnabled',foodStateStart);
assert.ok(foodStateStart>=0&&foodStateEnd>foodStateStart);
vm.runInContext(foodStateSource.slice(foodStateStart,foodStateEnd),c);
vm.runInContext("state.manna=DEPARTURE_PROVISIONS;state.departureProvisions=DEPARTURE_PROVISIONS",c);
vm.runInContext(extract('muster','TRIBE_RESOURCES BUILD_MATERIALS CONSTRUCTION_MATERIALS tribeHarvests tribeMaterialPlan collectTribalMaterials recordCollectionHistory normalizeSupplyHistory recordSupplyHistory deliverDailyCrewHarvest tribeGrowthStrained advanceTribeProjects flockWoolYield costOf missingMaterials spendMaterials openDailyRoles confirmDailyRoles voluntaryMoveTravelDay voluntaryMoveMaterials applyVoluntaryMoveCosts showMusterMoveNotice musterRequestedMoveReason resolveCampWaterChoice'),c);
vm.runInContext(extract('tasks','JOURNEY_DAY_HISTORY validJourneyDayOutcomes journeyDayOutcome journeyDayComplete journeyWeekProgress recordJourneyDayOutcome'),c);
c.showJourneyComplete=noop;
vm.runInContext(extract('time','addGameTime crossPhases dawn meltManna duskMeal scheduledRaidNights isScheduledNightRaid nightFalls'),c);
vm.runInContext(extract('trials','recordCampHaltVisit endDay resolveTribeDay resolveCampCare tribeRebellion closeReport closeGateCourt applyCourtPracticalEffects applyGateResult recordUnheardPetitions courtDifficulty campaignCourtAvailable formalCensusReady censusPopulationLabel censusPopulationText courtCitationMilestone campaignCourtTemplateAvailable campaignCourtTemplateIds'),c);
vm.runInContext(extract('gameplay','checkEnd'),c);
vm.runInContext(extract('story','storyRelease'),c);
vm.runInContext(extract('combat','applyRaidResult raidPlunderPlan takeRaidPlunder apportionRaidUnits battleSoulsLost tacticalBattleFallen applyCasualties SIEGE_BATTLES namedEncounterDay namedFoeAvailable syncNamedEncounterCamps maybeSiegeMonth'),c);
const CG=c.CityGate,data=await CG.Generator.withTorahRegister(c.CityGateData),engine=CG.Engine.create(data,{storage:{get:async()=>null,set:async()=>{}}});
c.qaCourtTemplates=data.templates;
c.gateApi={engine,suspend:noop};c.openGateCourt=()=>vm.runInContext("state.mode='gate'",c);
c.showReport=()=>vm.runInContext("state.mode='report'",c);
c.launchSiegeRaid=()=>vm.runInContext("state.mode='siege'",c);
c.spawnRaid=(monthly,scheduled)=>{if(scheduled||monthly)vm.runInContext("state.mode='siege'",c);};
const namedOpportunities=[];
c.spawnFoeCamp=(id,near)=>{
  if(!vm.runInContext('namedFoeAvailable('+JSON.stringify(id)+')',c)) throw Error('Named opportunity before own event: '+id);
  if(c.foeCamps.some(camp=>camp.id===id))return false;
  c.foeCamps.push({id,x:near.x,y:near.y});namedOpportunities.push([id,vm.runInContext('state.day',c)]);return true;
};
c.showQuest=noop;c.leadToStation=noop;c.leadCampaignTargetIfReady=noop;
c.findCampSite=()=>({x:72,y:72});c.marchSite=c.findCampSite;
c.migrateCamp=()=>{vm.runInContext("state.campSupply=null;state.areaHarvest=0;state.faith=clamp(state.faith+4,0,100);state.score+=40;state.monthTracking.migrations++;woodNodes[0].wood=80;rockNodes[0].stone=80",c);return true};
c.endGame=(won,reason)=>{c.qaResult={won,reason};vm.runInContext("state.mode='end'",c)};
c.maybeOpenStory=()=>vm.runInContext("if(state.mode==='playing' && !state.trial && MannaStory.next(state.story,state.day)){MannaStory.begin(state.story,state.day);state.mode='event';true}else false",c);
vm.runInContext("state.mode='playing';state.weekly=MannaWeekly.createWeeklyState();state.wood=6;state.stone=6;state.dayTracking={manna:0,water:0,wood:0,stone:0};beginMonthTracking();beginYearTracking();",c);
vm.runInContext(read('js/game/31-journey-review.js'),c);
const state=vm.runInContext('state',c);
const dialogueTrace=[];const trace=(id,details={})=>{if(dialogueAudit)dialogueTrace.push({id,day:state.day,hour:state.hour,...details});};
let finalWeekly=null;const realResolveWeek=c.MannaWeekly.resolveWeek;
c.MannaWeekly.resolveWeek=(weekly,events,overrides)=>{const result=realResolveWeek(weekly,events,overrides);finalWeekly={week:weekly.week,events:clone(events),before:clone(weekly.tracks),after:clone(result.state.tracks),notes:clone(result.report.notes)};return result;};
const get=s=>vm.runInContext(s,c);
let featuredExemptions=[],musters=0,stories=[],routeVisits=[],courts=0,petitions=0,battles=0,battleLosses=0,wrongRulings=0,prayers=0,moves=0,short=0,travelShort=0,travelShortDays=new Set(),shortDetails=[],clock=0,days=0,years=[],min={health:100,food:100,water:100,faith:100,order:100},lastYear=0,guard=0,lastLostRaidDay=null;
// The four prologue steps are explicit simulated acknowledgements before
// the clock starts; the fixture never credits unseen rows by date alone.
get('syncJourneyStation()');
for(let i=0;i<4;i++){
 const st=get('currentStation()');assert.ok(st?.prologue);
 routeVisits.push([st.id,state.day]);state.visited.add(state.stationIndex);state.stationVisits[st.id]={d:state.day};get('syncJourneyStation()');
}
const actualDusk=c.duskMeal;c.duskMeal=()=>{const before=state.duskDone;actualDusk();if(!before){days++;if(!state.campFed){short++;shortDetails.push({day:state.day,food:state.lastFoodShort,water:state.lastWaterShort,travel:state.travelDay,lastLostRaidDay,source:state.campSupply?.water});if(vm.runInContext("campTravelDay()",c)){travelShort++;travelShortDays.add(state.day)}}}};
const roles=get('TRIBES').map(t=>t.name);
function plan(){
const names=roles.slice(),offset=state.day%names.length;names.push(...names.splice(0,offset));
const alloc=get('emptyTribeRoles()'),cap=Object.fromEntries(names.map(n=>[n,get('tribeCrewCap('+JSON.stringify(n)+')')]));
const total=n=>Object.values(alloc[n]).reduce((a,b)=>a+b,0);
function set(k,count){while(count>0){let free=names.filter(n=>total(n)<cap[n]&&(n!=='Levi'||k!=='watch')).sort((a,b)=>total(a)-total(b));if(!free.length)break;alloc[free[0]][k]++;count--;}}
const q=get('dailyQuota()'),w=get('dailyWaterNeed()'),six=get('sabbathMannaEnabled()')&&state.day%7===6,sab=get('sabbathMannaEnabled()')&&state.day%7===0;
const need=sab?Math.max(2,Math.round(q*.6)):six?q*2:q;
const target=need+(six?Math.max(2,Math.round(q*.6)):1);
const food=!get('mannaEnabled()')?get('provisionsForageCrewCost()')*(state.day<=3?2:1):sab?0:Math.max(0,Math.ceil((target-state.manna)/((state.harvestMod||1)*(six?2:1))));
const supply=get('localCampSupply()');
const water=Math.min(supply.water,Math.max(0,Math.min(w+8,w*7-state.campWater)));
set('manna',food);set('water',water);
if(state.wood<16&&supply.wood>0)set('wood',Math.min(3,16-state.wood));
if(state.stone<16&&supply.stone>0)set('stone',Math.min(3,16-state.stone));
for(const n of names)while(total(n)<cap[n])alloc[n].camp++;
state.tribeRoles=alloc;
}
while(state.mode!=='end'&&guard++<50000){
switch(state.mode){
case 'event':{const id=state.story.pendingId,choice=get('MannaStory.byId.get('+JSON.stringify(id)+').choices['+(mixed&&stories.length%10===9?1:0)+'].id');assert.ok(get('MannaStory.choose(state,'+JSON.stringify(id)+','+JSON.stringify(choice)+')'));trace('story:'+id,{choice});stories.push(id);assert.equal(get('MannaStory.acknowledge(state.story,'+JSON.stringify(id)+')'),true);get('storyRelease()');break;}
case 'roles':{trace('camp:muster');const supply=get('localCampSupply()');if(!neglect&&supply.water===0){if(!supply.prayed){get("resolveCampWaterChoice('pray')");trace('camp:water',{choice:'pray'});prayers++;}else if(!get('campTravelPending()')&&(!get('mannaEnabled()')||get('musterDayInfo().sabbath')||state.campWater<get('dailyWaterNeed()')*2)){get("resolveCampWaterChoice('move');resolveCampWaterChoice('confirm-move')");trace('camp:water',{choice:'move'});moves++;}}if(neglect)state.tribeRoles=get('emptyTribeRoles()');else plan();if(!get('mannaEnabled()'))assert.equal(get('mannaCrewHarvest(laborTotals().manna)'),0,'No manna before introduction');get('confirmDailyRoles()');musters++;break;}
case 'report': trace('report:monthly');get('closeReport()');break;
case 'gate':{const round=get('(yearOfMonth()-1)*12+monthOfYear()');const allowedTemplateIds=get('campaignCourtTemplateIds(qaCourtTemplates)');assert.ok(allowedTemplateIds.length>0,'Eligible court cases at round '+round);const session=engine.startSession({round,seed:'full-integrated',difficulty:get('courtDifficulty('+round+')'),cases:2,allowedTemplateIds,preferredTemplateIds:allowedTemplateIds.filter(id=>id.startsWith('torah-battle-exemption-'))});assert.ok(session);let result;for(let j=0;j<session.cases.length;j++){const c=engine.currentCase();assert.ok(c);if(c.templateId.startsWith('torah-battle-exemption-'))featuredExemptions.push([state.day,c.templateId]);assert.ok(allowedTemplateIds.includes(c.templateId),'Court case not available in the narrative: '+c.templateId);const wrong=mixed&&petitions%7===6;const answer=wrong?c.options.find(o=>o.id!==c.correctId).id:c.correctId;trace('court:'+c.sig,{round,case:clone(c),choice:answer});const verdict=engine.submit(answer);if(verdict.status==='appealOffer')engine.declineAppeal();if(wrong)wrongRulings++;petitions++;result=engine.next();}assert.equal(result.status,'complete');c.qaCourtResult=result.result;get('applyGateResult(qaCourtResult)');courts++;get('closeGateCourt()');break;}
case 'siege':{state.pendingSiegeRaid=false;state.monthTracking.battles++;const win=!severe&&!(mixed&&battles%10===9);if(win)state.monthTracking.battlesWon++;else {battleLosses++;lastLostRaidDay=state.day;}c.qaBattle={win,savedPct:win?100:severe?20:99,playerSquadsLost:win?0:1,menPerSquad:14,defenses:[],blurb:'Controlled battle result fixture'};trace('defend:monthly',{result:win?'held':'breached'});get('applyRaidResult(qaBattle,{})');battles++;state.mode='playing';break;}
case 'playing':{if(c.maybeOpenStory())break;
  // Controlled landmark arrival: chronology is real, travel/resource gate is a fixture.
  const st=get('currentStation()');if(st){trace('journey:'+st.id);routeVisits.push([st.id,state.day]);state.visited.add(state.stationIndex);state.stationVisits[st.id]={d:state.day};get('syncJourneyStation()');break;}
if(state.hour>=6&&state.roleDay!==state.day){get('openDailyRoles()');break;}const hours=state.hour<18?18-state.hour:24-state.hour;get('addGameTime('+hours+')');clock+=hours;get('checkEnd()');break;}
default:throw Error('Unknown mode '+state.mode);}
for(const [k,n] of Object.entries(state.weekly.tracks))min[k]=Math.min(min[k],n);
const y=get('yearOfMonth()');if(y!==lastYear){lastYear=y;let record={year:y,day:state.day,stories:stories.length,petitions,battles,faith:Math.round(state.faith),water:state.campWater,weekly:clone(state.weekly.tracks),population:get('totalPopulation()')};years.push(record);if(y===1||y%5===0)console.log('CHECKPOINT',JSON.stringify(record))}
}
assert.equal(state.supplyHistory.length,days,'one dusk ledger row per actual meal');assert.equal(new Set(state.supplyHistory.map(r=>r[0])).size,days);
if(c.qaResult?.won){assert.ok(featuredExemptions.length>0,'Exemption hearing absent from late campaign');assert.ok(featuredExemptions.every(([day])=>day>=3348));}console.log('FEATURED',JSON.stringify(featuredExemptions));
if(dialogueAudit)console.log('DIALOGUE_TRACE',JSON.stringify(dialogueTrace));
if(c.qaResult?.won){
 const review=get("MannaJourneyReview.capture(state,STATIONS,MannaStory.events,true,'complete',{})");
 const tally=get("MannaJourneyReview.totals(MannaJourneyReview.capture(state,STATIONS,MannaStory.events,true,'complete',{}).ledger)");
 assert.equal(review.visits.length,42);
 assert.equal(review.ledger.months.length,480);
 assert.equal(review.choices.length,66);
 assert.equal(tally.daysFed+tally.daysShort,days,'lifetime review matches actual settled days');
 console.log('JOURNEY REVIEW',JSON.stringify({months:review.ledger.months.length,visited:review.visits.length,decisions:review.choices.length,fed:tally.daysFed,short:tally.daysShort}));
}
console.log('RESULT',JSON.stringify({scenario,outcome:c.qaResult,day:state.day,daysFed:days-short,shortDays:short,travelShortDays:travelShort,sabbathAfterTravelShortDays:shortDetails.filter(r=>r.day===r.travel+1&&r.day%7===0).length,ordinaryShortDays:shortDetails.filter(r=>r.day!==r.travel&&!(r.day===r.travel+1&&r.day%7===0)).length,musters,stories:stories.length,lastStory:stories.at(-1),distinctStories:new Set(stories).size,courts,petitions,controlledBattleOutcomes:battles,controlledRouteVisits:routeVisits,namedOpportunities,battleLosses,wrongRulings,prayers,moves,weeklyMin:min,weekly:state.weekly.tracks,finalWeekly,tribalMorale:get('MannaStory.morale(state.tribeStats)'),livestock:get('totalLivestock()'),population:get('totalPopulation()'),faith:state.faith,health:state.health,guard,years:years.filter(x=>x.year%5===0)}));assert.equal(guard<50000,true);if(severe){assert.equal(c.qaResult.won,false);assert.equal(state.weekly.gameOver?.track,'order');assert.ok(battleLosses>1);assert.ok(shortDetails.every(r=>r.day===r.travel||(r.day===r.travel+1&&r.day%7===0)||(r.food>0&&r.lastLostRaidDay!==null&&r.lastLostRaidDay<=r.day)),"severe shortages must follow a raid loss or travel");}else if(neglect){assert.equal(c.qaResult.won,false);assert.ok(short>0);}else if(!mixed){assert.equal(c.qaResult.won,true);assert.equal(state.day,3360);assert.equal(stories.length,66);assert.deepEqual(routeVisits.map(r=>r[0]),Array.from(get('JOURNEY_STATION_EVENTS'),r=>r[0]));assert.equal(get('journeyReachedCount()'),42);assert.ok(routeVisits.every(([id,day],i)=>day>=get('stationUnlockDay(STATIONS.find(st=>st.id==='+JSON.stringify(id)+'))')&&(i===0||day>=routeVisits[i-1][1])));assert.equal(new Set(stories).size,66);assert.equal(musters,3359);assert.equal(courts,478);assert.equal(petitions,956);assert.ok(shortDetails.every(r=>r.day===r.travel||(r.day===r.travel+1&&r.day%7===0)),"shortages must be a travel day or the Sabbath immediately after travel");assert.equal(state.journeyDayOutcomes.length,28);assert.ok(state.journeyDayOutcomes.every(r=>r.plan&&((r.foodShort===0&&r.waterShort===0)||travelShortDays.has(r.day)||((r.day%7===0)&&travelShortDays.has(r.day-1)))));assert.deepEqual(namedOpportunities,[['amalek',12],['hormah-first',116],['arad',3312],['sihon',3319],['og',3321],['midian',3340]]);}else {assert.equal(c.qaResult.won,true);assert.equal(state.day,3360);assert.equal(get('journeyReachedCount()'),42);assert.equal(routeVisits.length,43);assert.ok(battleLosses>0&&wrongRulings>0);assert.ok(shortDetails.every(r=>r.day===r.travel||(r.day===r.travel+1&&r.day%7===0)),"shortages must be a travel day or the Sabbath immediately after travel");assert.ok(min.order<100&&state.weekly.tracks.order>min.order);}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1})
