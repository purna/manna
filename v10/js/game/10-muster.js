
let musterCopyFrom = null;
let musterView = 'overview'; // 'overview' or a tribe name
let musterTribeTab = 'work';
let musterOverviewTab = 'tribes';
let autoMusterUndo = null, autoMusterNotice = '';
let musterPlanFocus='balanced', starterPlanExpanded=false, planningRiskAck='';
let musterStoresView = 'forecast';
let musterHistoryRange = 'days';
let musterPriority = '';
let musterPriorityNotice = '';
let mobileMusterNotice = '';
let musterMovePrompt=null,musterMoveSite=null,musterMoveNotice='',musterMoveFailed=false;
let granaryMusterFocus=false,granaryWoodNotice='';

/* ---- Duotone icons for the camp-needs panel: a translucent base shape
   (the resource at a glance) under a full-strength gold accent. Same hue as
   the panel's parchment-on-brown theme; readable in met / warn / short states. ---- */
const NEED_ICONS = {
  manna: SVG(
    `<g fill="${IG}" opacity=".4"><path d="M3.5 13.5h17c-.4 4.1-3.1 7.3-6.7 8.1l-.3 1.4h-3l-.3-1.4c-3.6-.8-6.3-4-6.7-8.1z"/></g>` +
    `<g fill="${IG}"><rect x="2.8" y="11.4" width="18.4" height="2" rx="1"/>` +
    `<circle cx="8.5" cy="8.6" r="1.1"/><circle cx="12.8" cy="6.2" r="1.1"/><circle cx="15.6" cy="9" r="1.1"/><circle cx="11" cy="3.2" r="1.1"/></g>`),
  water: SVG(
    `<g fill="${IW}" opacity=".38"><path d="M12 2.8C8.3 8 5.8 11.4 5.8 15a6.2 6.2 0 0 0 12.4 0c0-3.6-2.5-7-6.2-12.2z"/></g>` +
    `<g fill="${IW}"><path d="M12 10.4c-1.6 2.3-2.7 4-2.7 5.6a2.7 2.7 0 0 0 2.7 2.7z"/></g>`),
  wood: SVG(
    `<g fill="${IO}" opacity=".42"><rect x="2.2" y="6.2" width="16.4" height="4.6" rx="2.3"/><rect x="5.4" y="13.2" width="16.4" height="4.6" rx="2.3"/></g>` +
    `<g fill="${IO}"><circle cx="18.6" cy="8.5" r="2.3"/><circle cx="21.8" cy="15.5" r="2.3"/><circle cx="18.6" cy="8.5" r=".8" fill="${IK}"/><circle cx="21.8" cy="15.5" r=".8" fill="${IK}"/></g>`),
  stone: SVG(
    `<g fill="${IC}" opacity=".38"><rect x="3" y="13.2" width="8.2" height="6.6" rx="1"/><rect x="12.8" y="13.2" width="8.2" height="6.6" rx="1"/></g>` +
    `<g fill="${IC}"><rect x="7.9" y="4.6" width="8.2" height="6.6" rx="1"/></g>`),
  watch: SVG(
    `<g fill="${IO}" opacity=".42"><rect x="8.6" y="9" width="6.8" height="12" rx=".8"/><path d="M5.4 21h13.2l-1.5 1.6H6.9z"/></g>` +
    `<g fill="${IO}"><rect x="6.8" y="6.4" width="10.4" height="2.1" rx=".6"/>` +
    `<path d="M6.8 3.6h1.9v2.8H6.8zM11 3.6h2v2.8h-2zM15.3 3.6h1.9v2.8h-1.9z"/></g>`),
  defend: SVG(
    `<g fill="${IG}" opacity=".4"><path d="M12 2.4l7.6 2.9v6.2c0 4.8-3.2 8.3-7.6 9.7-4.4-1.4-7.6-4.9-7.6-9.7V5.3z"/></g>` +
    `<g fill="${IG}"><path d="M10.6 15.4l-3.1-3.1 1.5-1.5 1.6 1.6 4.4-4.4 1.5 1.5z"/></g>`),
  camp: SVG(
    `<g fill="none" stroke="${IC}" stroke-width="1.7" stroke-linecap="round" opacity=".45"><path d="M12 3.8v13.4"/><path d="M8.2 20.6h7.6"/><path d="M4.6 6.6h14.8"/></g>` +
    `<g fill="${IC}"><circle cx="12" cy="3.6" r="1.2"/>` +
    `<path d="M4.6 6.6l-2.7 6a2.7 2.7 0 0 0 5.4 0z"/><path d="M19.4 6.6l-2.7 6a2.7 2.7 0 0 0 5.4 0z"/></g>`)
};
const needIcon = id => NEED_ICONS[id] || ''; // falls back to no icon for unknown needs
// Reuse the resource motifs across the needs, forecast, history and priority screens.
const FORECAST_ICONS={
  wool:SVG('<g fill="#e7dbbf" opacity=".38"><path d="M5 9a4 4 0 0 1 4-5 4.5 4.5 0 0 1 7 1 4 4 0 0 1 4 5 4.5 4.5 0 0 1-2 8H7a5 5 0 0 1-2-9z"/></g><g fill="none" stroke="#e7dbbf" stroke-width="1.7" stroke-linecap="round"><path d="M8 11c-2-2 1-5 3-3 1 1 0 3-1 4-2 3 2 5 4 3s-2-5-1-7 4-1 4 1"/><path d="M7 18h11"/></g>'),
  history:SVG('<g fill="#e8b84a" opacity=".38"><rect x="3" y="13" width="4" height="7" rx=".8"/><rect x="10" y="9" width="4" height="11" rx=".8"/></g><g fill="#e8b84a"><rect x="17" y="4" width="4" height="16" rx=".8"/><path d="M2 21h20v1H2z"/></g>'),
  tent:SVG('<path d="M12 3 2 20h20z" fill="#d3a55e" opacity=".5"/><path d="m12 8-6 12h12z" fill="#e8b84a"/><path d="M12 4v16" stroke="#2b1d12" stroke-width="1.4"/>'),
  pen:SVG('<g fill="#d3a55e" opacity=".38"><path d="M3 8 12 4l9 4v12H3z"/></g><g fill="none" stroke="#e8b84a" stroke-width="1.8"><path d="M3 8v12m6-14v14m6-14v14m6-12v12M3 12h18M3 17h18"/></g>'),
  granary:SVG('<path d="M3 9 12 3l9 6v12H3z" fill="#d3a55e" opacity=".45"/><path d="M2 9 12 2l10 7H2zM9 12h6v9H9z" fill="#e8b84a"/>'),
  now:SVG('<path d="M3 8h18v12H3z" fill="#d3a55e" opacity=".42"/><path d="M2 5h20v4H2zM9 12h6v3H9z" fill="#e8b84a"/>'),
  incoming:SVG('<path d="M3 15h18v6H3z" fill="#b9ce94" opacity=".4"/><path d="M12 2v12m-5-5 5 5 5-5M3 15v5h18v-5" stroke="#b9ce94" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  dusk:SVG('<path d="M5 14a7 7 0 0 1 14 0z" fill="#e8b84a" opacity=".44"/><g stroke="#e8b84a" stroke-width="1.7" stroke-linecap="round"><path d="M2 15h20M5 19h14M12 2v3M3 6l3 3m15-3-3 3"/></g>'),
  forecast:SVG('<path d="M4 4h16v17H4z" fill="#d3a55e" opacity=".38"/><path d="M7 16l4-5 4 2 4-6m-4 0h4v4M3 21h18" stroke="#e8b84a" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  build:SVG('<path d="m3 19 12-12 3 3L6 22z" fill="#d3a55e" opacity=".5"/><path d="m12 5 3-3 7 7-3 3z" fill="#e8b84a"/><path d="M3 19 6 22" stroke="#e8b84a" stroke-width="1.5"/>'),
  priority:SVG('<path d="M5 3h14v18H5z" fill="#d3a55e" opacity=".38"/><path d="m8 8 2 2 4-4M8 15h8M8 18h5" stroke="#e8b84a" stroke-width="1.8" fill="none" stroke-linecap="round"/>'),
  undo:SVG('<path d="M3 10h10a5.5 5.5 0 0 1 0 11" fill="none" stroke="#d3a55e" stroke-width="3.5" opacity=".38" stroke-linecap="round"/><path d="M9 4 3 10l6 6M3 10h10a5.5 5.5 0 0 1 0 11h-3" fill="none" stroke="#e8b84a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'),
  sentry:NEED_ICONS.defend,tower:NEED_ICONS.watch
};
const forecastIcon=id=>'<span class="forecast-icon" aria-hidden="true">'+(FORECAST_ICONS[id]||needIcon(id))+'</span>';


function selectMusterOverviewTab(tab, focus){
  if(tab!=='tribes')starterPlanExpanded=true;
  musterOverviewTab = tab;
  renderRoleMuster();
  $('rolesOverlay').querySelector('.roles-body').scrollTop = 0;
  if (focus) $('musterOverviewTab-' + tab)?.focus({preventScroll:true});
}

function musterOpenForecastNeed(kind){
  if(state.mode!=='roles'||state.trial||!['manna','water','wood','stone','camp','watch','defend'].includes(kind))return;
  musterView='overview';selectMusterOverviewTab('needs');
  const id=kind==='defend'?'watch':kind;
  const card=$('roleNeeds')?.querySelector('[data-need-card="'+id+'"]');
  if(kind==='defend'){const details=card?.querySelector('.need-construction');if(details)details.open=true;}
  card?.scrollIntoView({block:'center'});card?.focus({preventScroll:true});
}

function selectMusterTribeTab(tab, focus){
  musterTribeTab = tab;
  renderRoleMuster();
  if (focus) $('muster-tab-' + tab)?.focus({preventScroll:true});
}

const BUILD_MATERIALS = ['wood','stone'];
const CONSTRUCTION_MATERIALS = [...BUILD_MATERIALS,'wool'];
const CAMP_BUILDINGS = ['tent','pen','granary','sentry','tower'];

const TRIBE_RESOURCES = ['manna','water','wood','stone','wool'];
function musterAssignmentSnapshot(){return !state.trial&&(state.crewHarvest?.day===state.day||campTravelDay())?{...state,day:state.day+1}:state;}
function mannaCrewLocked(){const snapshot=musterAssignmentSnapshot();return musterDayInfo(snapshot).sabbath;}
function musterRoleLabel(role){return role.id==='manna'?foodLabel():t(role.label);}
function musterFiniteRoleInfo(key,totals=laborTotals()){
  if(!['water','wood','stone'].includes(key))return null;
  const available=availableCampResource(key);
  if(!Number.isFinite(available))return null;
  const supply=Math.max(0,Math.floor(available)),assigned=totals[key]||0;
  return {supply,assigned,excess:Math.max(0,assigned-supply)};
}
function musterResourceReason(key,info){
  if(!info)return '';
  if(info.supply===0)return t(key==='stone'?'No stone remains at this site.':key==='wood'?'No wood remains at this site.':'Water source exhausted');
  return t('{n} available at this site',{n:info.supply});
}
function releaseExcessMusterCrews(key){
  if(state.mode!=='roles')return 0;
  const info=musterFiniteRoleInfo(key);
  if(!info||!info.excess)return 0;
  // Release only the crews that cannot collect. Do not change any other
  // duty, the confirmed receipt, stocks, or today's confirmed Watch.
  let remaining=info.excess;
  for(;remaining>0;remaining--){
    const name=TRIBES.map(tr=>tr.name).filter(n=>(state.tribeRoles[n]?.[key]||0)>0)
      .sort((a,b)=>state.tribeRoles[b][key]-state.tribeRoles[a][key])[0];
    if(!name)break;
    state.tribeRoles[name][key]--;
  }
  const released=info.excess-remaining,role=LABOR_ROLES.find(r=>r.id===key);
  mobileMusterNotice=t('Released {n} crews from {role}. Assign them to other duties.',{n:released,role:musterRoleLabel(role)});
  renderRoleMuster();playSfx('click',.15);
  return released;
}
function musterResourceWarningHTML(key,info=musterFiniteRoleInfo(key)){
  if(!info?.excess)return '';
  return '<div class="muster-resource-warning" role="status"><span>'+escapeHtml(musterResourceReason(key,info))+' '+escapeHtml(t('{n} crews cannot collect here.',{n:info.excess}))+'</span><button type="button" data-release-gather-crews="'+key+'">'+escapeHtml(t('Release {n} crews',{n:info.excess}))+'</button></div>';
}
function musterRoleHint(role){
  const snapshot=musterAssignmentSnapshot();
  if(role.id==='camp'){
    const target=campCareRequirement(snapshot),count=laborTotals().camp||0;
    return target?t('{assigned}/{target} Camp crews for order and faith.',{assigned:count,target})+(count<target?' '+t('Neglect risks unrest and plague.'):''):t(role.hint);
  }
  if(role.id!=='manna'){
    const info=musterFiniteRoleInfo(role.id);
    return info?musterResourceReason(role.id,info):t(role.hint);
  }
  if(!mannaEnabled(snapshot)){
    const n=provisionsForageLimit(snapshot),c=provisionsForageCrewCost(snapshot),assigned=laborTotals().manna;
    const rate=t('{c} crews per ration · up to {n} rations per day',{c,n});
    const earned=foodCrewHarvest(assigned,snapshot);
    const next=earned>=n?t('Daily forage limit reached.'):t('{n} more crews for the next ration.',{n:c-assigned%c});
    return rate+' · '+next;
  }
  return musterDayInfo(snapshot).sabbath?t('No manna falls on the Sabbath'):t(role.hint);
}
function musterRoleShort(role){return role.id==='manna'?foodLabel():t(role.short);}

function tribeHarvests(roles = state.tribeRoles,snapshot=state){
  const totals = laborYields(laborTotals(roles),snapshot);
  const manna = totals.manna;
  const harvests = Object.fromEntries(TRIBES.map(t => [t.name, {}]));
  for (const [kind,amount] of [['manna',manna],['water',totals.water],['wood',totals.wood || 0],['stone',totals.stone || 0],['wool',flockWoolYield(snapshot)]]){
    const weights = TRIBES.map(t => kind === 'wool' ? state.tribeStats?.[t.name]?.livestock || 0 : roles?.[t.name]?.[kind] || 0);
    const weight = weights.reduce((sum,n) => sum+n,0);
    let seen = 0, issued = 0;
    TRIBES.forEach((t,i) => {
      seen += weights[i];
      const share = weight ? Math.round(amount*seen/weight) : 0;
      harvests[t.name][kind] = share-issued;
      issued = share;
    });
  }
  return harvests;
}

function tribeMaterialPlan(name, harvests = tribeHarvests()){
  const row = state.tribeStats?.[name] || {};
  const gathered = { ...harvests[name] };
  const camp = {}, kept = {};
  for (const kind of TRIBE_RESOURCES){
    const levy = row.materialLevy?.[kind] ?? gathered[kind];
    camp[kind] = Math.min(gathered[kind], Math.max(0, Math.floor(Number(levy) || 0)));
    kept[kind] = gathered[kind]-camp[kind];
  }
  // Count only explicitly chosen levies toward unrest. Existing automatic
  // pooling of food, water and wool remains the default for older saves.
  const chosen = TRIBE_RESOURCES.filter(kind => row.materialLevy?.[kind] != null);
  const chosenTotal = chosen.reduce((sum,kind) => sum+gathered[kind],0);
  const chosenLevy = chosen.reduce((sum,kind) => sum+camp[kind],0);
  return {gathered,camp,kept,heavy:chosenTotal > 0 && chosenLevy > chosenTotal*2/3};
}

function campMaterialPlan(roles = state.tribeRoles,snapshot=state){
  const totals = { ...Object.fromEntries(TRIBE_RESOURCES.map(kind => [kind,0])), householdManna:0, householdWater:0 };
  if (snapshot.day === state.day && state.crewHarvest?.day === state.day && !state.trial){
    totals.householdManna=state.crewHarvest.materials.householdManna;
    totals.householdWater=state.crewHarvest.materials.householdWater;
    return totals; // Camp stores already include today's delivery.
  }
  const harvests = tribeHarvests(roles,snapshot);
  for (const tribe of TRIBES){
    const {camp,kept} = tribeMaterialPlan(tribe.name,harvests);
    totals.householdManna += kept.manna;
    totals.householdWater += kept.water;
    for (const kind of TRIBE_RESOURCES) totals[kind] += camp[kind];
  }
  return totals;
}

function collectTribalMaterials(recordHistory = false){
  const harvests = tribeHarvests();
  const transfers = { ...Object.fromEntries(TRIBE_RESOURCES.map(kind => [kind,0])), householdManna:0, householdWater:0 };
  for (const tribe of TRIBES){
    const {kept,camp,heavy} = tribeMaterialPlan(tribe.name,harvests);
    for (const kind of TRIBE_RESOURCES) transfers[kind] += camp[kind];
    const row = state.tribeStats?.[tribe.name];
    if (!row) continue;
    row.familyMaterials ||= {};
    for (const kind of CONSTRUCTION_MATERIALS) row.familyMaterials[kind] = (row.familyMaterials[kind] || 0) + kept[kind];
    transfers.householdManna += kept.manna;
    transfers.householdWater += kept.water;
    if (heavy){
      const wasStrained = tribeGrowthStrained(row);
      row.levyHeavyDays = (row.levyHeavyDays || 0) + 1;
      row.unrest = clamp((row.unrest || 0) + 4, 0, 100);
      if (!wasStrained && tribeGrowthStrained(row)) say(t('Tribe warning: heavy levies threaten growth for {name}. Reduce its contribution at muster.', { name: tribe.name }));
    }
  }
  const supply = typeof localCampSupply === 'function' ? localCampSupply() : null;
  const gathered = Object.fromEntries(TRIBE_RESOURCES.map(k=>[k,Object.values(harvests).reduce((sum,h)=>sum+h[k],0)]));
  if (supply){
    for (const kind of ['water','wood','stone']) supply[kind] = Math.max(0,supply[kind]-gathered[kind]);
    if(!mannaEnabled()&&Number.isFinite(supply.food))supply.food=Math.max(0,supply.food-gathered.manna);
    state.areaHarvest = (state.areaHarvest || 0) + gathered.wood + gathered.stone;
  }
  for (const [kind,month] of Object.entries({manna:'mannaGathered',water:'waterDrawn',wood:'woodGathered',stone:'stoneGathered'})){
    if (state.monthTracking) state.monthTracking[month]=(state.monthTracking[month]||0)+gathered[kind];
    if (state.dayTracking) state.dayTracking[kind]=(state.dayTracking[kind]||0)+gathered[kind];
  }
  for (const kind of [...CONSTRUCTION_MATERIALS,'manna']) state[kind] = (state[kind] || 0) + transfers[kind];
  state.campWater = Math.min(100,(state.campWater || 0) + transfers.water);
  if (recordHistory && !state.trial) recordCollectionHistory(gathered);
  return transfers;
}

function deliverDailyCrewHarvest(){
  if (state.trial) return collectTribalMaterials();
  if (state.crewHarvest?.day === state.day) return state.crewHarvest.materials;
  const counts=laborTotals();
  const materials=collectTribalMaterials(true);
  state.crewHarvest={day:state.day,materials,counts,startHour:Number.isFinite(state.hour)?state.hour:6};
  const delivered=TRIBE_RESOURCES.filter(k=>materials[k]).map(k=>`+${materials[k]} ${k==='manna'?foodLabel():t(k[0].toUpperCase()+k.slice(1))}`);
  if (delivered.length) say(t('Crew deliveries: {list}',{list:delivered.join(' · ')}));
  return materials;
}
/* Confirmed crew assignments and the actual gross daily ledger stay
   separate from the current draft plan and net communal stock. */
const GATHER_ROLES=['manna','water','wood','stone'];
function dailyCrewReadings(){
  const today=state.crewHarvest?.day===state.day&&!state.trial?state.crewHarvest:null;
  const planned=laborTotals();
  const known=today?.counts||null;
  const recorded=(state.collectionHistory||[]).find(row=>row[0]===state.day);
  return Object.fromEntries(GATHER_ROLES.map((kind,i)=>{
    const count=known?Math.max(0,known[kind]||0):today?null:Math.max(0,planned[kind]||0);
    // Older saves may have the receipt but a missing/zero UI tally.
    // The confirmed communal transfer (plus known household food/water)
    // is a safe lower bound, not permission to credit the stock again.
    const receipt=(Number(today?.materials?.[kind])||0)+(kind==='manna'?Number(today?.materials?.householdManna)||0:kind==='water'?Number(today?.materials?.householdWater)||0:0);
    const gathered=Math.max(0,Number(state.dayTracking?.[kind])||0,Number(recorded?.[i+1])||0,receipt);
    const next=!!known&&planned[kind]!==count;
    let status='';
    if(campTravelDay())status='Travelling — no collection';
    else if(kind==='manna'&&musterDayInfo().sabbath)status='Sabbath rest';
    else if(!today)status=count?'Awaiting confirmation':'No crews assigned';
    else if(count===null)status=gathered?'Delivered':'No recorded delivery';
    else if(!count)status='No crews assigned';
    else status=gathered?'Delivered':'No resource available';
    return [kind,{count,gathered,status,next,planned:planned[kind],confirmed:!!today}];
  }));
}

/* One compact, gross crew harvest per game day. Never infer historical
   collections from current inventory or duplicate an already-delivered day. */
function normalizeCollectionHistory(raw, throughDay){
  const byDay = new Map();
  if (Array.isArray(raw)) for (const row of raw){
    if (!Array.isArray(row) || row.length !== TRIBE_RESOURCES.length+1) continue;
    const [day,...amounts] = row;
    if (!Number.isSafeInteger(day) || day < 1 || day > throughDay || day > TOTAL_DAYS ||
        amounts.some(n => !Number.isSafeInteger(n) || n < 0)) continue;
    byDay.set(day,[day,...amounts]);
  }
  return Array.from(byDay.values()).sort((a,b)=>a[0]-b[0]);
}
function recordCollectionHistory(gathered){
  if (!Number.isSafeInteger(state.day) || state.day < 1 || state.day > TOTAL_DAYS) return;
  const history = state.collectionHistory ||= [];
  if (history.some(row=>row[0]===state.day)) return;
  history.push([state.day,...TRIBE_RESOURCES.map(k=>Math.max(0,Math.floor(gathered[k]||0)))]);
}
/* Dusk accounting is separate from gross deliveries. The closing store is a
   snapshot after the meal, before overnight manna spoilage; never sum stocks. */
function normalizeSupplyHistory(raw,throughDay){
  const rows=new Map();
  for(const row of Array.isArray(raw)?raw:[]){
    if(!Array.isArray(row)||row.length!==9||row.some(n=>!Number.isSafeInteger(n)||n<0))continue;
    if(row[0]<1||row[0]>throughDay||row[0]>TOTAL_DAYS||row[2]>row[1]||row[4]>row[3])continue;
    rows.set(row[0],row.slice());
  }
  return [...rows.values()].sort((a,b)=>a[0]-b[0]);
}
function recordSupplyHistory(foodDemand,foodShort,waterDemand,waterShort){
  const rows=state.supplyHistory||=[];
  if(rows.some(r=>r[0]===state.day))return;
  const row=[state.day,foodDemand,foodShort,waterDemand,waterShort,state.manna,state.campWater,state.wood,state.stone].map(n=>Math.max(0,Math.floor(Number(n)||0)));
  const valid=normalizeSupplyHistory([row],state.day);
  if(valid.length)rows.push(valid[0]);
}
function supplyHistoryBuckets(buckets,history,day){
  const out=buckets.map(b=>({day:b.day,recorded:0,foodDemand:0,foodShort:0,waterDemand:0,waterShort:0,closing:null}));
  for(const row of normalizeSupplyHistory(history,day)){
    let i=out.findLastIndex(b=>b.day<=row[0]);
    if(i<0)continue;
    const b=out[i];b.recorded++;b.foodDemand+=row[1];b.foodShort+=row[2];b.waterDemand+=row[3];b.waterShort+=row[4];b.closing={day:row[0],food:row[5],water:row[6],wood:row[7],stone:row[8]};
  }
  return out;
}
function supplyHistoryHTML(buckets,label,format){
  const rows=supplyHistoryBuckets(buckets,state.supplyHistory,state.day);
  const count=rows.reduce((s,r)=>s+r.recorded,0);
  const heading='<h3 class="forecast-heading">'+forecastIcon('history')+t('Dusk supply balance')+'</h3>';
  if(!count)return '<section class="supply-history">'+heading+'<p>'+t('No dusk balances recorded yet. Older saves begin recording after the next meal.')+'</p></section>';
  const total=k=>rows.reduce((s,r)=>s+r[k],0),closing=rows.findLast(r=>r.closing).closing;
  const labelPair=(k,name)=>'<div class="collection-card"><div class="collection-card-head"><b>'+forecastIcon(k==='food'?'manna':'water')+name+'</b><strong>'+format(total(k+'Demand')-total(k+'Short'))+' / '+format(total(k+'Demand'))+'</strong></div><small>'+t('Consumed / needed')+' · '+t('Shortfall: {n}',{n:format(total(k+'Short'))})+'</small><p>'+t('Closing reserve: {n}',{n:format(closing[k])})+'</p></div>';
  const cols=[t('Period'),t('Days recorded'),t('Food'),t('Water'),t('Closing reserve')];
  const detail=rows.map(r=>'<tr><th scope="row">'+label(r.day)+'</th><td data-label="'+cols[1]+'">'+r.recorded+'</td><td data-label="'+cols[2]+'">'+(r.recorded?format(r.foodDemand-r.foodShort)+' / '+format(r.foodDemand)+' · '+t('Shortfall: {n}',{n:format(r.foodShort)}):'—')+'</td><td data-label="'+cols[3]+'">'+(r.recorded?format(r.waterDemand-r.waterShort)+' / '+format(r.waterDemand)+' · '+t('Shortfall: {n}',{n:format(r.waterShort)}):'—')+'</td><td data-label="'+cols[4]+'">'+(r.closing?[['food','Food'],['water','Water'],['wood','Wood'],['stone','Stone']].map(([k,n])=>t(n)+' '+format(r.closing[k])).join(' · '):'—')+'</td></tr>').join('');
  return '<section class="supply-history">'+heading+'<p>'+t('Recorded after the evening meal, before overnight spoilage. Reserves show the last recorded balance, not a sum.')+' '+t('{n} game days recorded.',{n:count})+'</p><div class="collection-grid">'+labelPair('food',t('Food'))+labelPair('water',t('Water'))+'</div><details class="collection-details"><summary>'+t('View exact balances')+'</summary><div class="forecast-table-wrap"><table class="forecast-table"><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+detail+'</tbody></table></div></details></section>';
}
/* Battle receipts: one day entry, actual awarded goods only.
   {day,campSilver,recoveredManna,recoveredSilver,tribes:[[name,newSilver,newFlocks,recoveredFlocks]]}.
   The ledger is informational: it never grants inventory or replays a battle. */
function normalizeBattleCollectionHistory(raw,throughDay,names=TRIBES.map(t=>t.name)){
  const dayMap=new Map(),allowed=new Set(names);
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  if(!Array.isArray(raw))return [];
  for(const rec of raw){
    if(!rec||!Number.isSafeInteger(rec.day)||rec.day<1||rec.day>throughDay||rec.day>TOTAL_DAYS)continue;
    if(![rec.campSilver,rec.recoveredManna,rec.recoveredSilver].every(valid)||!Array.isArray(rec.tribes))continue;
    const byTribe=new Map();
    for(const row of rec.tribes){
      if(!Array.isArray(row)||row.length!==4||!allowed.has(row[0])||!row.slice(1).every(valid))continue;
      if(row.slice(1).some(Boolean))byTribe.set(row[0],row.slice());
    }
    if(rec.campSilver||rec.recoveredManna||rec.recoveredSilver||byTribe.size)
      dayMap.set(rec.day,{day:rec.day,campSilver:rec.campSilver,recoveredManna:rec.recoveredManna,recoveredSilver:rec.recoveredSilver,tribes:[...byTribe.values()]});
  }
  return [...dayMap.values()].sort((a,b)=>a.day-b.day);
}
function recordBattleCollection({campSilver=0,recoveredManna=0,recoveredSilver=0,tribes=[]}={}){
  if(state.trial||!Number.isSafeInteger(state.day)||state.day<1||state.day>TOTAL_DAYS)return;
  const event=normalizeBattleCollectionHistory([{day:state.day,campSilver,recoveredManna,recoveredSilver,tribes}],state.day,Object.keys(state.tribeStats||{}))[0];
  if(!event)return;
  const history=state.battleCollectionHistory||=[];
  const prior=history.find(row=>row.day===state.day);
  if(!prior){history.push(event);return;}
  for(const key of ['campSilver','recoveredManna','recoveredSilver'])prior[key]+=event[key];
  for(const row of event.tribes){
    const current=prior.tribes.find(r=>r[0]===row[0]);
    if(current)for(let i=1;i<4;i++)current[i]+=row[i];
    else prior.tribes.push(row);
  }
}
function battleCollectionTotals(start=1,end=state.day,history=state.battleCollectionHistory){
  const result={days:0,campSilver:0,recoveredManna:0,recoveredSilver:0,silver:0,flocks:0,recoveredFlocks:0,tribes:{}};
  for(const rec of history||[]){
    if(rec.day<start||rec.day>end)continue;
    result.days++;
    for(const key of ['campSilver','recoveredManna','recoveredSilver'])result[key]+=rec[key];
    for(const [name,silver,flocks,recoveredFlocks] of rec.tribes){
      const row=result.tribes[name]||={silver:0,flocks:0,recoveredFlocks:0};
      row.silver+=silver;row.flocks+=flocks;row.recoveredFlocks+=recoveredFlocks;
      result.silver+=silver;result.flocks+=flocks;result.recoveredFlocks+=recoveredFlocks;
    }
  }
  return result;
}
function tribeBattleCollectionsHTML(name){
  const today=battleCollectionTotals(state.day,state.day).tribes[name]||{};
  const journey=battleCollectionTotals(1,state.day).tribes[name]||{};
  const format=n=>(n||0).toLocaleString(typeof I18N!=='undefined'?I18N.locale:'en');
  const stock=state.tribeStats?.[name]||{};
  const items=[['Silver gained','silver','silverGained'],['Flocks gained','flocks','flocksGained'],['Flocks recovered','recoveredFlocks','flocksRecovered']];
  return '<div class="tribe-battle-collections"><h4>'+t('Battle collections')+'</h4>'+
    '<p>'+t('Collected spoils are included in the tribe treasury and herd. Historical totals are receipts, not current balances.')+'</p>'+
    '<p class="tribe-battle-stock"><b>'+t('Current tribal silver')+': '+format(stock.silver)+'</b> · <b>'+t('Current tribal flocks')+': '+format(stock.livestock)+'</b></p>'+
    '<div class="tribe-battle-receipts">'+items.map(([label,key,icon])=>'<div><b><i class="dsr-icon" aria-hidden="true">'+dsIcon(icon)+'</i>'+t(label)+'</b><span>'+t('Today')+' <strong>'+format(today[key])+'</strong></span><span>'+t('Recorded journey')+' <strong>'+format(journey[key])+'</strong></span></div>').join('')+'</div>'+
    (!journey.silver&&!journey.flocks&&!journey.recoveredFlocks?'<small>'+t('No battle collections recorded for this tribe yet.')+'</small>':'')+'</div>';
}
function battleCollectionsHistoryHTML(buckets,label,format){
  const start=buckets[0]?.day||state.day,end=state.day, totals=battleCollectionTotals(start,end);
  const cell=(label,value)=>'<td data-label="'+t(label)+'">'+format(value||0)+'</td>';
  if(!totals.days)return '<section class="battle-collections-history"><h3>'+t('Battle collections')+'</h3><p>'+t('No battle collections recorded in this period. Older battles are not estimated.')+'</p></section>';
  // Put tribes that actually received goods first; keep canonical order for ties.
  const tribeRows=TRIBES.slice().sort((a,b)=>Number(!!totals.tribes[b.name])-Number(!!totals.tribes[a.name])).map(tribe=>{
    const v=totals.tribes[tribe.name]||{};
    return '<tr><th scope="row">'+t(tribe.name)+'</th>'+cell('Silver gained',v.silver)+cell('Flocks gained',v.flocks)+cell('Flocks recovered',v.recoveredFlocks)+'</tr>';
  }).join('');
  const timeRows=buckets.map((bucket,i)=>{
    const last=i+1<buckets.length?buckets[i+1].day-1:end;
    const v=battleCollectionTotals(bucket.day,last);
    return '<tr><th scope="row">'+label(bucket.day)+'</th>'+cell('Silver gained',v.campSilver+v.silver)+cell('Flocks gained',v.flocks)+cell('Manna recovered',v.recoveredManna)+cell('Silver recovered',v.recoveredSilver)+cell('Flocks recovered',v.recoveredFlocks)+'</tr>';
  }).join('');
  const table=(title,first,labels,rows)=>'<details class="collection-details"><summary>'+t(title)+'</summary><div class="forecast-table-wrap"><table class="forecast-table"><thead><tr><th>'+t(first)+'</th>'+labels.map(v=>'<th>'+t(v)+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div></details>';
  const metrics=[['Silver gained by tribes',totals.silver],['Silver gained by camp',totals.campSilver],['Flocks gained',totals.flocks],['Manna recovered',totals.recoveredManna],['Silver recovered',totals.recoveredSilver],['Flocks recovered',totals.recoveredFlocks]];
  return '<section class="battle-collections-history"><h3>'+t('Battle collections')+'</h3><p>'+t('Actual new spoils and recovered supplies in the selected period. Recovered goods are counted separately from new spoils and crew harvests.')+'</p>'+
    '<div class="battle-collection-metrics">'+metrics.map(([name,n])=>'<div><span>'+t(name)+'</span><strong>+'+format(n)+'</strong></div>').join('')+'</div>'+
    table('View battle collections by tribe','Tribe',['Silver gained','Flocks gained','Flocks recovered'],tribeRows)+
    table('View battle collections by period','Period',['Silver gained','Flocks gained','Manna recovered','Silver recovered','Flocks recovered'],timeRows)+'</section>';
}
function collectionHistoryBuckets(range, day, history){
  const month = DAYS_PER_MONTH, year = month * MONTHS_PER_YEAR;
  const size = range === 'journey' ? year : range === 'year' ? month : 1;
  const start = range === 'journey' ? 1 : range === 'year' ? Math.floor((day-1)/year)*year+1 : Math.max(1,day-6);
  const count = Math.floor((day-start)/size)+1;
  const buckets = Array.from({length:count},(_,i)=>({
    day:start+i*size, recorded:0, totals:TRIBE_RESOURCES.map(()=>0)
  }));
  for (const row of history || []){
    if (row[0]<start || row[0]>day) continue;
    const bucket=buckets[Math.floor((row[0]-start)/size)];
    if (!bucket) continue;
    bucket.recorded++;
    bucket.totals.forEach((_,i)=>{bucket.totals[i]+=row[i+1];});
  }
  return buckets;
}

function tribeGrowthStrained(row){
  return (row.levyHeavyDays || 0) >= 3 || row.unrest >= 55 || (row.health ?? 100) < 50;
}

function advanceTribeProjects(row){
  const stock = row.familyMaterials ||= {};

  const projects = row.familyProjects ||= {tent:0,pen:0};
  const first = projects.tent <= projects.pen ? 'tent' : 'pen';
  for (const kind of [first,first === 'tent' ? 'pen' : 'tent']){
    const cost = costOf(kind);
    if (missingMaterials(cost,stock).length) continue;
    spendMaterials(cost,stock);
    projects[kind]++;
    break;
  }
  const strained = tribeGrowthStrained(row);
  row.levyHeavyDays = 0;
  return strained;
}

function flockWoolYield(snapshot=state){
  const flocks = totalLivestock();
  return campTravelDay(snapshot)||musterDayInfo(snapshot).sabbath || flocks <= 0 ? 0 : Math.ceil(flocks / 100);
}

function defenseBuildAvailability(stock=state,duty=state.watchDuty){
  return ['tower','sentry'].filter(kind=>
    storedDefenseRedeployCount(kind,duty)>0 || (remainingNewDefenseSlots(kind,duty)>0&&!missingMaterials(costOf(kind),stock).length));
}
// Stored sentries can be redeployed only with their required Watch crews.
function musterStoredDefensePlan(duty=projectedWatchDuty()){
  const tower=state.defenseStore?.tower||0,sentry=state.defenseStore?.sentry||0;
  const levels=normalizeDefenseStoreLevels(state.defenseStore,state.defenseStoreLevels).sentry;
  const required=deployedDefenseCrewCost()+levels.reduce((n,row)=>n+defenseCrewRequirement({kind:'sentry',level:row.level}),0);
  return {stored:tower+sentry,ready:storedDefenseRedeployCount('tower',duty)+storedDefenseRedeployCount('sentry',duty),
    watchShort:sentry&&!state.trial?Math.max(0,required-sentryPostLimit(duty)):0};
}
function buildingCapacity(kind,wood,stone,wool = 0){
  const stock = {wood,stone,wool};
  const cost = costOf(kind);
  const maxByMaterials=Math.min(...CONSTRUCTION_MATERIALS.filter(material => cost[material])
    .map(material => Math.floor(stock[material]/cost[material])));
  return (defenseProfile(kind)?Math.min(remainingNewDefenseSlots(kind,projectedWatchDuty()),maxByMaterials):maxByMaterials) + storedDefenseRedeployCount(kind,projectedWatchDuty());
}

function stepperButton(type,tribe,key,delta,enabled,label){
  const data = type === 'role'
    ? `data-role-tribe="${tribe}" data-role-key="${key}" data-role-delta="${delta}"`
    : `data-levy-tribe="${tribe}" data-levy-kind="${key}" data-levy-delta="${delta}"`;
  return `<button type="button" class="muster-stepper" ${data} ${enabled ? '' : 'disabled'} aria-label="${label}" title="${label}">` +
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12${delta > 0 ? 'M12 6v12' : ''}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
}

/* The forecast separates communal stores from household contributions and
   distinguishes possible new construction from already stored defenses.
   Charts are drawn with Chart.js (vendored at plugins/chart.umd.js): one simple
   animated bar chart per resource. When the library is unavailable the old
   hand-rolled CSS bars are used instead. */
let collectionCharts=[];
let collectionChartDefs=[];
function destroyCollectionCharts(){for(const c of collectionCharts)c.destroy();collectionCharts=[]}
function initCollectionCharts(root){
  destroyCollectionCharts();
  if(!root||typeof window==='undefined'||!window.Chart||!collectionChartDefs.length)return;
  const font=getComputedStyle(document.body).fontFamily||'inherit';
  Chart.defaults.font.family=font;
  Chart.defaults.color='#d8c99a';
  for(const def of collectionChartDefs){
    const cv=root.querySelector('canvas[data-collection-chart="'+def.index+'"]');
    if(!cv)continue;
    collectionCharts.push(new Chart(cv,{
      type:'bar',
      data:{labels:def.buckets.map(b=>def.label(b.day)),
        datasets:[{data:def.data,backgroundColor:def.color,borderRadius:3,maxBarThickness:26}]},
      options:{
        responsive:true,maintainAspectRatio:false,
        animation:{duration:650,easing:'easeOutQuart'},
        plugins:{
          legend:{display:false},
          tooltip:{displayColors:false,backgroundColor:'rgba(26,17,8,.95)',borderColor:'rgba(232,184,74,.55)',borderWidth:1,
            titleColor:'#f7e8bf',bodyColor:'#e7d5a8',padding:8,cornerRadius:6,callbacks:{
            title:items=>def.label(def.buckets[items[0].dataIndex].day),
            label:ctx=>def.buckets[ctx.dataIndex].recorded?def.format(def.values[ctx.dataIndex]):t('Not recorded')
          }}
        },
        scales:{
          x:{grid:{display:false},border:{color:'rgba(232,184,74,.25)'},ticks:{maxRotation:0,autoSkip:true,maxTicksLimit:8,font:{size:10}}},
          y:{beginAtZero:true,grid:{color:'rgba(247,232,191,.08)'},border:{display:false},ticks:{precision:0,font:{size:10},callback:v=>def.format(v)}}
        }
      }
    }));
  }
}
function collectionHistoryHTML(){
  const range = musterHistoryRange;
  const buckets = collectionHistoryBuckets(range,state.day,state.collectionHistory);
  const label = day => range === 'journey' ? t('Year {y}',{y:yearOfMonth(day)}) :
    range === 'year' ? t('Month {m}',{m:monthOfYear(day)}) :
    t('Y{y} M{m} D{d}',{y:yearOfMonth(day),m:monthOfYear(day),d:dayOfMonth(day)});
  const format = n => n.toLocaleString(typeof I18N !== 'undefined' ? I18N.locale : 'en');
  // bar colours — keep in sync with the --bar values in css/muster.css
  const BAR_COLORS={manna:'#e7bd65',water:'#7fc4e8',wood:'#c99a5a',stone:'#b7b7aa',wool:'#e7dbbf'};
  collectionChartDefs=[];
  const labels = TRIBE_RESOURCES.map(k=>k==='manna'?foodLabel():t(k[0].toUpperCase()+k.slice(1)));
  const recorded = buckets.reduce((sum,b)=>sum+b.recorded,0);
  const controls = [['days','Last 7 game days'],['year','This year · monthly'],['journey','Whole journey · yearly']]
    .map(([id,name])=>'<button type="button" data-history-range="'+id+'" aria-pressed="'+(id===range)+'">'+t(name)+'</button>').join('');
  const cards=labels.map((name,i)=>{
    const values=buckets.map(b=>b.totals[i]);
    const total=values.reduce((s,n)=>s+n,0);
    const color=BAR_COLORS[TRIBE_RESOURCES[i]]||'#e7bd65';
    if(typeof window!=='undefined'&&window.Chart){
      collectionChartDefs.push({index:i,buckets,values,label,format,color,
        data:values.map((v,j)=>buckets[j].recorded?v:null)});
      return '<div class="collection-card collection-'+TRIBE_RESOURCES[i]+'"><div class="collection-card-head"><b>'+forecastIcon(TRIBE_RESOURCES[i])+name+'</b><strong>'+format(total)+'</strong></div>'+
        '<small>'+t('Collected total')+' · '+t('Peak {n}',{n:format(Math.max(...values))})+'</small>'+
        '<div class="collection-chart"><canvas data-collection-chart="'+i+'"></canvas></div></div>';
    }
    const max=Math.max(1,...values);
    const bars=buckets.map((b,j)=>{
      const amount=values[j];
      const tip=label(b.day)+': '+(b.recorded?format(amount):t('Not recorded'));
      return '<div class="collection-column" title="'+tip+'"><span class="collection-bar '+(!b.recorded?'missing':amount===0?'zero':'')+'" style="--height:'+Math.max(0,amount/max*100).toFixed(2)+'%"></span></div>';
    }).join('');
    return '<div class="collection-card collection-'+TRIBE_RESOURCES[i]+'"><div class="collection-card-head"><b>'+forecastIcon(TRIBE_RESOURCES[i])+name+'</b><strong>'+format(total)+'</strong></div>'+
      '<small>'+t('Collected total')+' · '+t('Peak {n}',{n:format(Math.max(...values))})+'</small>'+
      '<div class="collection-bars" aria-hidden="true">'+bars+'</div><div class="collection-axis"><span>'+label(buckets[0].day)+'</span><span>'+label(buckets[buckets.length-1].day)+'</span></div></div>';
  }).join('');
  const table='<details class="collection-details"><summary>'+t('View exact values')+'</summary><div class="forecast-table-wrap"><table class="forecast-table"><thead><tr><th>'+t('Period')+'</th><th>'+t('Days recorded')+'</th>'+
    labels.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+
    buckets.map(b=>'<tr><th scope="row">'+label(b.day)+'</th><td data-label="'+t('Days recorded')+'">'+b.recorded+'</td>'+b.totals.map((n,i)=>'<td data-label="'+labels[i]+'">'+(b.recorded?format(n):'—')+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div></details>';
  return '<div class="collection-header"><h3 class="forecast-heading">'+forecastIcon('history')+t('Collection history')+'</h3><button type="button" data-stores-view="forecast">'+t('Back to forecast')+'</button></div>'+
    '<p>'+t('Actual tribal crew collections, including supplies kept by households. Each resource has its own scale; these are not remaining stores.')+'</p>'+
    '<div class="collection-controls" role="group" aria-label="'+t('Chart time frame')+'">'+controls+'</div>'+
    supplyHistoryHTML(buckets,label,format)+battleCollectionsHistoryHTML(buckets,label,format)+'<h3>'+t('Crew collections')+'</h3>'+
    (recorded?'<p>'+t('{n} game days recorded. Gaps indicate no recorded deliveries; older saves may have incomplete history.',{n:recorded})+'</p><div class="collection-grid">'+cards+'</div>'+table:
      '<p class="collection-empty">'+t('No collections recorded yet. Begin the day to record your first crew delivery. Older saves begin recording from the next delivery.')+'</p>');
}
function selectMusterStoresView(view, range){
  if (!['forecast','history'].includes(view)) return;
  musterStoresView=view;
  if (['days','year','journey'].includes(range)) musterHistoryRange=range;
  destroyCollectionCharts();
  $('musterSupplies').innerHTML=musterForecastHTML(musterNeeds());
  if(musterStoresView==='history')initCollectionCharts($('musterSupplies'));
  const selector=range?'[data-history-range="'+range+'"]':'[data-stores-view="'+(view==='history'?'forecast':'history')+'"]';
  $('musterSupplies').querySelector(selector)?.focus({preventScroll:true});
  if (!range) $('rolesOverlay').querySelector('.roles-body').scrollTop=0;
}

function musterStoreProjection(roles = state.tribeRoles){
  const incoming = campMaterialPlan(roles);
  const now = {manna:state.manna || 0,water:state.campWater || 0,wood:state.wood || 0,stone:state.stone || 0,wool:state.wool || 0};
  const projected = Object.fromEntries(TRIBE_RESOURCES.map(k=>[k,now[k]+incoming[k]]));
  projected.water = Math.min(100, projected.water);
  const {sabbath,sixth} = musterDayInfo();
  const quota = dailyQuota();
  const sabbathMeal = Math.max(2,Math.round(quota*.6));
  const meal=dailyMealQuota(),foodTarget=dailyGatherFoodTarget();
  const waterTarget = dailyWaterNeed();
  const food = projected.manna + Math.min(meal,incoming.householdManna);
  const water = projected.water + incoming.householdWater;
  const foodShort = Math.max(0,Math.ceil(foodTarget-food));
  const waterShort = Math.max(0,Math.ceil(waterTarget-water));
  // Household food feeds this evening but does not go back into the basket
  // for tomorrow. Protect the actual stored Sabbath reserve on day six.
  const sabbathShort = sixth ? Math.max(0,sabbathMeal-Math.max(0,projected.manna-Math.max(0,meal-incoming.householdManna))) : 0;
  return {incoming,now,projected,foodTarget,waterTarget,foodShort,waterShort,sabbathShort,food,water};
}

const MUSTER_PRIORITIES = ['manna','water','wood','stone'];
function collectionPriorityOrder(raw=state.collectionPriority){
  return [...new Set([...(Array.isArray(raw)?raw.filter(k=>MUSTER_PRIORITIES.includes(k)):[]),...MUSTER_PRIORITIES])];
}

/* Automatic assignment is a draft, not a delivery. It uses the same crew
   caps, site limits and material levies as manual work. When a receipt
   already exists, forecast the next day rather than collecting twice. */
function autoMusterPlanningContext(){
  const delivered=(state.crewHarvest?.day===state.day||campTravelDay())&&!state.trial;
  const snapshot=musterAssignmentSnapshot();
  let food=state.manna||0,water=state.campWater||0;
  if(delivered){
    const today=musterDayInfo();
    const quota=dailyMealQuota();
    const receipt=state.crewHarvest?.materials||{};
    let protectedFood=Math.min(food,state.departureProvisions||0);
    if(!state.duskDone){
      const used=Math.min(food,Math.max(0,quota-(receipt.householdManna||0)));
      protectedFood=Math.max(0,protectedFood-Math.max(0,used-(food-protectedFood)));
      food-=used;
      water=Math.max(0,water-Math.max(0,dailyWaterNeed()-(receipt.householdWater||0)));
    }
    if(mannaEnabled(state)&&!today.sixth) food=Math.min(food,protectedFood);
  }
  const {sabbath,sixth}=musterDayInfo(snapshot), quota=dailyQuota(snapshot.day);
  return {snapshot,delivered,food,water,meal:dailyMealQuota(snapshot),foodTarget:dailyGatherFoodTarget(snapshot),
    waterTarget:dailyWaterNeed(snapshot.day),reserve:sixth?Math.max(2,Math.round(quota*.6)):0,
    mannaAllowed:!sabbath&&!campTravelDay(snapshot)};
}
function autoMusterProjection(roles,context){
  const incoming=campMaterialPlan(roles,context.snapshot);
  // The same-day forecast ignores any receipt; a future-day projection
  // uses fresh planned contributions with the remaining finite supply.
  const food=context.food+incoming.manna+Math.min(context.meal,incoming.householdManna);
  const water=Math.min(100,context.water+incoming.water)+incoming.householdWater;
  const reserve=Math.max(0,context.food+incoming.manna-Math.max(0,context.meal-incoming.householdManna));
  return {food,water,wood:(state.wood||0)+incoming.wood,stone:(state.stone||0)+incoming.stone,reserve};
}
function buildAutoMusterPlan(focus='balanced',preserveRoles=state.tribeRoles){
  const context=autoMusterPlanningContext(),roles=emptyTribeRoles();
  // Collection-only assignment leaves the separately chosen Camp and Watch
  // allocations exactly intact. Only the four gathering duties are rebuilt.
  if(focus==='collection')for(const tr of TRIBES)for(const kind of ['camp','watch']){
    roles[tr.name][kind]=Math.max(0,Math.min(tribeCrewCap(tr.name)-roleAllocationTotal(roles[tr.name]),Math.floor(preserveRoles?.[tr.name]?.[kind]||0)));
  }
  const capacity=TRIBES.reduce((n,tr)=>n+tribeCrewCap(tr.name),0);
  let totals=laborTotals(roles),projection=autoMusterProjection(roles,context);
  function add(role,metric=null,target=0){
    if(role==='manna'&&!context.mannaAllowed)return false;
    if(['water','wood','stone'].includes(role)&&totals[role]>=availableCampResource(role))return false;
    let best=null;
    for(const tr of TRIBES){
      const name=tr.name,alloc=roles[name],cap=tribeCrewCap(name),used=roleAllocationTotal(alloc);
      if(used>=cap||!canAssignRole(name,role))continue;
      // Keep an opportunity for Levi's camp service and distribute work
      // across tribes. For finite materials prefer useful camp contributions.
      const next={...roles,[name]:{...alloc,[role]:alloc[role]+1}};
      const after=metric?autoMusterProjection(next,context):projection;
      const gain=metric?Math.min(target,after[metric])-Math.min(target,projection[metric]):0;
      if(metric&&gain<=0&&!(role==='manna'&&metric==='food'&&foodCrewHarvest(capacity,context.snapshot)>foodCrewHarvest(totals.manna,context.snapshot)))continue;
      const rank=(1-used/cap)+(role==='camp'&&name==='Levi'?2:0)-(role!=='camp'&&name==='Levi'?2:0);
      if(!best||gain>best.gain||(gain===best.gain&&rank>best.rank))best={name,gain,rank,next:next[name],after};
    }
    if(!best)return false;
    roles[best.name]=best.next;totals=laborTotals(roles);projection=best.after;return true;
  }
  // Cover today's (or tomorrow's) immediate food and water shortfalls first.
  // One unavailable source must not prevent assignment to the other.
  for(let i=0;i<capacity;i++){
    const foodGap=Math.max(0,context.foodTarget-projection.food),waterGap=Math.max(0,context.waterTarget-projection.water);
    if(!foodGap&&!waterGap)break;
    const choices=foodGap/context.foodTarget>=waterGap/context.waterTarget?['manna','water']:['water','manna'];
    if(!choices.some(r=>r==='manna'?foodGap>0&&add(r,'food',context.foodTarget):waterGap>0&&add(r,'water',context.waterTarget)))break;
  }
  while(projection.reserve<context.reserve&&add('manna','reserve',context.reserve)){}
  // Before manna, gather a modest reserve even if tonight's table is covered.
  // A player can manually commit more crews for the much more expensive
  // maximum forage, at the cost of other assignments.
  if(!mannaEnabled(context.snapshot)){const target=context.food+(context.snapshot.day<=3?2:1);while(projection.food<target&&add('manna','food',target)){}}
  // Rank discretionary gathering after tonight's meal and water, which
  // remain protected regardless of the chosen order.
  const rankedCollection=(explicit=false)=>{
    const repairs=typeof campRepairStatus==='function'?campRepairStatus():{cost:{}};
    const rest=typeof MannaObservances!=='undefined'&&MannaObservances.today(context.snapshot).some(i=>i.rest);
    for(const kind of collectionPriorityOrder()){
      if(kind==='manna'){
        if(explicit){const target=Math.max(context.foodTarget,context.food+foodCrewHarvest(capacity,context.snapshot));while(projection.food<target&&add('manna','food',target)){}}
      }else if(kind==='water'){
        const target=explicit?100:context.waterTarget*3;
        while(projection.water<target&&add('water','water',target)){}
      }else if(!rest&&!campTravelDay(context.snapshot)){
        const base=Math.max(0,...CAMP_BUILDINGS.map(k=>costOf(k)[kind]||0),nextDefenseMaterialNeed(kind));
        const local=availableCampResource(kind),target=explicit&&Number.isFinite(local)?(state[kind]||0)+local:Math.max(base*2,repairs.cost[kind]||0);
        while(projection[kind]<target&&add(kind,kind,target)){}
      }
    }
  };
  if(focus==='collection'){
    rankedCollection(true);projection=autoMusterProjection(roles,context);
    return {roles,context,projection,totals:laborTotals(roles),capacity};
  }
  // After the first month the player chooses what to do with remaining crews.
  // Essentials is intentionally only a starting draft, not a complete plan.
  if(focus!=='balanced'){
    const repairs=typeof campRepairStatus==='function'?campRepairStatus():{work:0,cost:{}};
    const rest=typeof MannaObservances!=='undefined'&&MannaObservances.today(context.snapshot).some(i=>i.rest);
    const fill=(role,limit)=>{while(totals[role]<limit&&add(role)){}};
    const materials=(factor=1)=>{
      if(rest||campTravelDay(context.snapshot))return;
      for(const kind of BUILD_MATERIALS){
        const base=Math.max(0,...CAMP_BUILDINGS.map(k=>costOf(k)[kind]||0),nextDefenseMaterialNeed(kind));
        const target=Math.max(base*factor,repairs.cost[kind]||0);
        while(projection[kind]<target&&add(kind,kind,target)){}
      }
    };
    if(focus!=='essentials')fill('camp',campCareRequirement(context.snapshot));
    if(focus==='stores'){
      while(projection.water<context.waterTarget*3&&add('water','water',context.waterTarget*3)){}
      materials(3);fill('watch',2);fill('camp',Math.ceil(capacity/4));
    }else if(focus==='repair'){
      materials();fill('camp',Math.max(Math.ceil(capacity*.55),repairs.work));fill('watch',2);
    }else if(focus==='watch'){
      fill('watch',Math.ceil(capacity*.4));materials();fill('camp',Math.ceil(capacity/4));
    }
    if(focus!=='essentials')fill('camp',capacity);
    projection=autoMusterProjection(roles,context);
    return {roles,context,projection,totals:laborTotals(roles),capacity};
  }
  // A modest standing watch, followed by one camp crew per tribe whenever
  // capacity permits. No military crew can come from Levi.
  while(totals.watch<2&&add('watch')){}
  for(const tr of TRIBES){
    const a=roles[tr.name];if(!a.camp&&roleAllocationTotal(a)<tribeCrewCap(tr.name)&&canAssignRole(tr.name,'camp'))a.camp++;
  }
  totals=laborTotals(roles);
  rankedCollection();
  while(add('camp')){}
  projection=autoMusterProjection(roles,context);
  return {roles,context,projection,totals:laborTotals(roles),capacity};
}
function changeAutoMuster(action){
  if(state.mode!=='roles'||state.trial||musterView!=='overview')return;
  if(action==='undo'){
    if(!autoMusterUndo)return;
    state.tribeRoles=autoMusterUndo;autoMusterUndo=null;
    autoMusterNotice=t('Previous crew plan restored.');
  }else{
    const plan=buildAutoMusterPlan(action==='focus'?musterPlanFocus:'balanced');
    if(JSON.stringify(state.tribeRoles)!==JSON.stringify(plan.roles)){
      autoMusterUndo=Object.fromEntries(TRIBES.map(tr=>[tr.name,{...state.tribeRoles[tr.name]}]));
      state.tribeRoles=plan.roles;
    }
    musterCopyFrom=null;mobileMusterNotice='';
    const short=plan.projection.food<plan.context.foodTarget||plan.projection.water<plan.context.waterTarget||plan.projection.reserve<plan.context.reserve;
    autoMusterNotice=t(plan.context.delivered?'Crew plan prepared for tomorrow.':'Crew plan prepared for today.')+' '+
      t(short?'Some essential supplies are still short. Review camp needs.':'Review or adjust the plan before confirming.');
  }
  renderRoleMuster();playSfx('click',.15);
  if(action==='focus')$('musterFocusAssign')?.focus({preventScroll:true});
  else $('roleSummary').querySelector('[data-auto-muster="assign"]')?.focus({preventScroll:true});
}


// One real crew assignment at a time. Do not touch rest or guard crews.
// Simulate each candidate with the same finite-source and household rules
// as the forecast and actual delivery. No saved plan changes until Apply.
function previewMusterPriority(kind){
  if (!MUSTER_PRIORITIES.includes(kind) || state.trial) return {status:'locked'};
  if (state.crewHarvest?.day === state.day) return {status:'delivered'};
  if (kind === 'manna' && mannaCrewLocked()) return {status:'locked'};
  const before = musterStoreProjection();
  const essential = kind === 'manna' || kind === 'water';
  if (!essential && (before.foodShort || before.waterShort || before.sabbathShort)) return {status:'short'};
  const value = (p,k) => k==='manna' ? p.food : k==='water' ? p.water : p.projected[k];
  let best = null;
  for (const tribe of TRIBES){
    const alloc = state.tribeRoles?.[tribe.name];
    if (!alloc || !canAssignRole(tribe.name,kind)) continue;
    const used = roleAllocationTotal(alloc), cap = tribeCrewCap(tribe.name);
    if (used > cap) continue;
    const donors = used < cap ? ['idle'] : MUSTER_PRIORITIES.filter(k => k!==kind && alloc[k]>0);
    for (const from of donors){
      const next = {...alloc,[kind]:(alloc[kind]||0)+1};
      if (from!=='idle') next[from]--;
      const after = musterStoreProjection({...state.tribeRoles,[tribe.name]:next});
      if (after.foodShort>before.foodShort || after.waterShort>before.waterShort || after.sabbathShort>before.sabbathShort) continue;
      const gain = value(after,kind)-value(before,kind);
      if (gain<=0) continue;
      const cost = from==='idle' ? 0 : Math.max(0,value(before,from)-value(after,from));
      if (!best || (from==='idle')>(best.from==='idle') ||
          ((from==='idle')===(best.from==='idle') && (gain>best.gain || (gain===best.gain && cost<best.cost)))){
        best={status:'ready',tribe:tribe.name,from,kind,next,before,after,gain,cost};
      }
    }
  }
  return best || {status:'noGain'};
}

function musterPriorityHTML(labels){
  const order=collectionPriorityOrder();
  return '<section class="muster-priority" aria-labelledby="musterPriorityTitle"><h3 class="forecast-heading" id="musterPriorityTitle">'+forecastIcon('priority')+t('Collection priority')+'</h3>'+
    '<p>'+t('Reorder resources. Food and water for the evening come first; extra collection follows this order. Camp and Watch crews stay in place.')+'</p>'+
    '<ol class="collection-priority-list">'+order.map((kind,i)=>'<li draggable="true" data-priority-resource="'+kind+'"><span class="collection-priority-rank">'+(i+1)+'</span>'+forecastIcon(kind)+'<b>'+labels[kind]+'</b>'+
      '<div class="collection-priority-controls"><button type="button" data-priority-move="up" aria-label="'+escapeHtml(t('Move {resource} up',{resource:labels[kind]}))+'" '+(i===0?'disabled':'')+'>↑</button>'+
      '<button type="button" data-priority-move="down" aria-label="'+escapeHtml(t('Move {resource} down',{resource:labels[kind]}))+'" '+(i===order.length-1?'disabled':'')+'>↓</button></div></li>').join('')+'</ol>'+
    '<button type="button" class="primary collection-priority-assign" data-assign-collection>'+forecastIcon('priority')+t('Assign collection')+'</button>'+
    (musterPriorityNotice?'<p class="priority-applied" role="status">'+escapeHtml(musterPriorityNotice)+'</p>':'')+'</section>';
}
function changeCollectionPriority(kind,target){
  if(state.mode!=='roles'||musterView!=='overview'||state.trial)return;
  const order=collectionPriorityOrder(),from=order.indexOf(kind);
  if(from<0)return;
  const to=target==='up'?from-1:target==='down'?from+1:order.indexOf(target);
  if(to===from||to<0||to>=order.length)return;
  order.splice(from,1);order.splice(to,0,kind);state.collectionPriority=order;
  musterPriorityNotice=t('Collection priority updated.');renderRoleMuster();
  $('musterSupplies').querySelector('[data-priority-resource="'+kind+'"] button:not(:disabled)')?.focus({preventScroll:true});
}
function assignCollectionPriority(){
  if(state.mode!=='roles'||musterView!=='overview'||state.trial)return;
  const plan=buildAutoMusterPlan('collection',state.tribeRoles);
  if(JSON.stringify(plan.roles)!==JSON.stringify(state.tribeRoles)){
    autoMusterUndo=Object.fromEntries(TRIBES.map(tr=>[tr.name,{...state.tribeRoles[tr.name]}]));state.tribeRoles=plan.roles;
  }
  musterPriorityNotice=t('Collection crews assigned in priority order. Camp and Watch unchanged.');
  renderRoleMuster();playSfx('click',.15);
  $('musterSupplies').querySelector('[data-assign-collection]')?.focus({preventScroll:true});
}

function changeMusterPriority(action, kind){
  if (state.mode!=='roles' || state.trial || musterView!=='overview' || musterOverviewTab!=='stores' || musterStoresView!=='forecast') return;
  musterPriorityNotice = '';
  if (action==='apply'){
    const p=previewMusterPriority(musterPriority);
    if (p.status!=='ready') return;
    state.tribeRoles[p.tribe]=p.next;
    musterPriorityNotice=t('Crew change applied. Begin the day to use this plan.');
  } else if (action==='select' && MUSTER_PRIORITIES.includes(kind)) musterPriority=kind;
  else if (action==='cancel') musterPriority='';
  else return;
  renderRoleMuster();
  $('musterSupplies').querySelector(musterPriority ? '[data-crew-priority="'+musterPriority+'"]' : '[data-crew-priority]:not(:disabled)')?.focus({preventScroll:true});
  playSfx('click',.15);
}

function musterForecastHTML(needs){
  if (musterStoresView === 'history') return collectionHistoryHTML();
  const {incoming,now,projected,foodTarget,waterTarget,foodShort,waterShort}=musterStoreProjection();
  const labels = {manna:foodLabel(),water:t('Water'),wood:t('Wood'),stone:t('Stone'),wool:t('Wool')};
  const delivered=state.crewHarvest?.day===state.day;
  const waterNeed=needs.find(n=>n.id==='water'),woodNeed=needs.find(n=>n.id==='wood');
  const attention=needs.filter(n=>!n.met);
  const suggestions=[];
  const needLink=(kind,label=labels[kind]||needs.find(n=>n.id===kind)?.label||t('Camp'))=>state.trial?'':'<button type="button" class="forecast-fix" data-forecast-need="'+kind+'">'+escapeHtml(t('Review {resource}',{resource:label}))+' <span aria-hidden="true">›</span></button>';
  if(!foodShort&&!waterShort)suggestions.push({text:t('Tonight’s food and water needs are covered.')});
  for(const need of attention){
    const text=need.id==='wood'?t(need.depleted?'No wood remains at this site.':delivered?'Plan wood gathering for tomorrow.':'Gather more wood for construction.'):need.id==='water'&&need.dry?t('Water source exhausted.'):need.text;
    suggestions.push({text,id:need.id,label:labels[need.id]||need.label});
  }
  // Projection-only shortages also need a route to the relevant card.
  if(foodShort&&!attention.some(n=>n.id==='manna'))suggestions.push({text:t('{n} short of {target}',{n:foodShort,target:foodTarget}),id:'manna'});
  if(waterShort&&!attention.some(n=>n.id==='water'))suggestions.push({text:t('{n} short of {target}',{n:waterShort,target:waterTarget}),id:'water'});
  const nextSteps='<section class="forecast-next-steps '+(foodShort||waterShort?'short':attention.length?'warn':'met')+'"><h3>'+forecastIcon('priority')+t('What to do next')+'</h3><ul>'+suggestions.map(item=>'<li><span>'+escapeHtml(item.text)+'</span>'+(item.id?needLink(item.id,item.label):'')+'</li>').join('')+'</ul><div class="forecast-actions"><button type="button" data-forecast-tab="needs">'+t('Review camp needs')+'</button><button type="button" data-forecast-tab="tribes">'+t('Adjust crew assignments')+'</button></div></section>';
  const rows = TRIBE_RESOURCES.map(kind=>{
    const need=needs.find(n=>n.id===kind);
    const target=kind==='manna'?foodTarget:kind==='water'?waterTarget:null;
    const household=kind==='manna'?incoming.householdManna:kind==='water'?incoming.householdWater:0;
    const short=kind==='manna'?foodShort:kind==='water'?waterShort:null;
    const status=target!==null
      ? (short ? t('{n} short of {target}',{n:short,target}) : t('Target {target} met',{target})) + (household ? ' · '+t('{n} kept by households',{n:household}) : '')
      : (need && !need.met ? (Number.isFinite(need.short)&&Number.isFinite(need.target)?t('{n} short of {target}',{n:need.short,target:need.target}):t('More material needed for construction.')) : projected[kind]>0?t('Available for building'):t('No stock expected'));
    const level=short>0?'short':need?.met===false?'warn':'met';
    const format=n=>Number(n).toLocaleString(typeof I18N!=='undefined'?I18N.locale:'en');
    const metric=(label,value,icon,cls='')=>'<div class="'+cls+'"><dt>'+forecastIcon(icon)+t(label)+'</dt><dd>'+value+'</dd></div>';
    const note=(kind==='water'&&need?.dry?'<small class="forecast-card-note">'+t('Water source exhausted')+'</small>':need?.depleted&&!need.met?'<small class="forecast-card-note">'+t('No stock can be gathered at this site.')+'</small>':'');
    const statusLabel=target!==null?t('Daily needs'):null;
    return '<article class="forecast-resource forecast-resource-'+kind+' '+level+'" data-forecast-resource="'+kind+'">'+
      '<h4>'+forecastIcon(kind)+'<span>'+labels[kind]+'</span></h4>'+
      '<dl class="forecast-metrics">'+metric('Now',format(now[kind]),'now')+metric('Incoming to camp','+'+format(incoming[kind]),'incoming','forecast-incoming')+metric('At dusk',format(projected[kind]),'dusk','forecast-dusk')+'</dl>'+
      '<div class="forecast-card-status"><span class="need-flag" aria-hidden="true"></span><div>'+(statusLabel?'<small>'+statusLabel+'</small>':'')+'<strong>'+status+'</strong>'+note+(level!=='met'?needLink(kind):'')+'</div></div></article>';

  }).join('');
  const cards=CAMP_BUILDINGS.filter(kind=>state.trial||!["tent","pen"].includes(kind)).map(kind=>{
    const stored=state.defenseStore?.[kind]||0;
    const count=Math.max(0,buildingCapacity(kind,projected.wood,projected.stone,projected.wool)-stored);
    const cost=costOf(kind);
    const costText=CONSTRUCTION_MATERIALS.filter(k=>cost[k]).map(k=>'<span class="forecast-cost-chip">'+forecastIcon(k)+cost[k]+' '+labels[k]+'</span>').join('')||t('free');
    const upgrades=defenseProfile(kind)?DEFENSE_LEVELS[kind].slice(1).map((row,i)=>t('Level {n}: {cost}',{n:i+2,cost:materialCostLabel(row.cost)})).join(' · '):'';
    return '<div class="forecast-build" data-forecast-build="'+kind+'"><b>'+forecastIcon(kind)+t(BUILD_LABELS[kind])+'</b><div class="forecast-build-count"><strong>'+count+'</strong><span>'+t('Could build')+'</span></div><div class="forecast-build-info"><small class="forecast-costs">'+costText+'</small>'+(stored?'<small>'+t('{n} already in storage',{n:stored})+'</small>':'')+(upgrades?'<details class="forecast-resource-details"><summary>'+t('Upgrade options')+'</summary><small>'+t('Upgrade costs: {list}',{list:upgrades})+'</small></details>':'')+'</div></div>';
  }).join('');
  const detailRows=TRIBE_RESOURCES.flatMap(kind=>{const need=needs.find(n=>n.id===kind);return need?.note?['<div><b>'+labels[kind]+'</b><p>'+need.note+'</p></div>']:[];}).join('');
  const resourceDetails=detailRows?'<details class="forecast-advanced forecast-all-resource-details"><summary>'+t('Resource details')+'</summary>'+detailRows+'</details>':'';
  const header='<div class="forecast-ledger-header" aria-hidden="true"><span>'+t('Resource')+'</span><div>'+['Now','Incoming to camp','At dusk'].map(key=>'<span>'+t(key)+'</span>').join('')+'</div><span>'+t('Status and next step')+'</span></div>';
  return '<div class="forecast-ledger"><div class="collection-header"><h3 class="forecast-heading">'+forecastIcon('forecast')+'<span>'+t('Camp supplies forecast')+'</span></h3><button type="button" data-stores-view="history">'+forecastIcon('history')+'<span>'+t('Collection history')+'</span></button></div><p class="forecast-intro">'+t('Based on the current crew plan, before tonight’s consumption.')+'</p>'+
     nextSteps+'<div class="forecast-resource-grid">'+header+rows+'</div>'+resourceDetails+
    '<details class="forecast-advanced report-detail"'+(musterPriority||musterPriorityNotice?' open':'')+'><summary>'+forecastIcon('priority')+t('Collection priority')+'</summary>'+musterPriorityHTML(labels)+'</details>'+
    '<section class="forecast-construction"><h3 class="forecast-heading">'+forecastIcon('build')+t('Construction options at dusk')+'</h3><div class="forecast-build-grid">'+cards+'</div>'+
    (!state.trial?'<div class="forecast-auto-note">'+forecastIcon('tent')+forecastIcon('pen')+'<span>'+t('Tribes organise tents and flock pens automatically.')+'</span></div>':'')+
    '<details class="forecast-advanced forecast-construction-notes"><summary>'+t('Construction details')+'</summary><p>'+t('Each construction count assumes all available materials are spent on that type alone. Counts cannot be added together.')+'</p><p>'+t('Stone is for defense upgrades and repairs. Holding spare stone is optional.')+'</p></details>'+
    (defenseBuildAvailability(projected,projectedWatchDuty()).length ? '<div class="forecast-actions">'+musterDefendShortcut()+'</div>' : '')+'</section></div>';
}

/* Each tap moves one crew in total. Keep duties balanced among eligible tribes.
   Never take a crew from another job. */
function canAdjustMusterRole(name,key,delta){
  const alloc=state.tribeRoles?.[name];
  if(!alloc || !LABOR_ROLES.some(r=>r.id===key) || ![-1,1].includes(delta))return false;
  if(delta<0)return (alloc[key]||0)>0;
  const finite=musterFiniteRoleInfo(key);
  if(finite&&finite.assigned>=finite.supply)return false;
  return canAssignRole(name,key) && !(key==='manna' && mannaCrewLocked()) &&
    roleAllocationTotal(alloc)<tribeCrewCap(name);
}
function bulkMusterTargets(key,delta){
  return TRIBES.filter(tribe=>canAdjustMusterRole(tribe.name,key,delta)).map(tribe=>tribe.name);
}
function changeBulkMusterRole(key,delta){
  const targets=bulkMusterTargets(key,delta);
  if(!targets.length)return 0;
  const count=name=>state.tribeRoles[name][key]||0;
  const free=name=>tribeCrewCap(name)-roleAllocationTotal(state.tribeRoles[name]);
  targets.sort((a,b)=>delta>0?count(a)-count(b)||free(b)-free(a):count(b)-count(a)||free(a)-free(b));
  const name=targets[0];
  state.tribeRoles[name][key]=count(name)+delta;
  mobileMusterNotice=t(delta>0?'Added one crew to {role} · {tribe}':'Released one crew from {role} · {tribe}',{role:musterRoleLabel(LABOR_ROLES.find(r=>r.id===key)),tribe:t(name)});
  renderRoleMuster();playSfx('click',.15);
  return 1;
}
function musterRoleReadings(yields){
  return {
    manna:{label:foodLabel(),value:mannaCrewLocked()?'—':'+'+(yields.manna||0)},
    water:{label:t('Expected water'),value:'+'+(yields.water||0)},
    wood:{label:t('Expected wood'),value:'+'+(yields.wood||0)},
    stone:{label:t('Expected stone'),value:'+'+(yields.stone||0)},
    camp:{label:t('Faith'),value:'+'+(yields.faith||0).toFixed(1)},
    watch:{label:t('Watch / military'),value:String(yields.watch||0)}
  };
}
function musterRoleFocusHTML(roleId,totals=laborTotals(),readings=musterRoleReadings(laborYields(totals,musterAssignmentSnapshot()))){
  const role=LABOR_ROLES.find(r=>r.id===roleId);
  if(!role)return '<span>'+t('Select a role heading to see its purpose and planned yield.')+'</span>';
  const data=readings[role.id];
  const hint=musterRoleHint(role);
  return '<i class="muster-focus-icon" aria-hidden="true">'+role.icon+'</i><span><b>'+musterRoleLabel(role)+'</b> · '+t('Crews')+' <strong>'+totals[role.id]+'</strong> · '+data.label+' <strong>'+data.value+'</strong><small>'+hint+'</small></span>';
}
function selectMusterRoleColumn(roleId){
  const list=$('musterDetail').querySelector('.ov-list');
  if(!list||!LABOR_ROLES.some(r=>r.id===roleId))return;
  const selected=list.dataset.role===roleId?'':roleId;
  if(selected)list.dataset.role=selected;else delete list.dataset.role;
  list.querySelectorAll('button[data-role-head]').forEach(button=>{
    const on=selected===button.dataset.roleHead;
    button.setAttribute('aria-pressed',String(on));
  });
  const info=$('musterRoleFocus');
  if(info)info.innerHTML=musterRoleFocusHTML(selected);
}
function mobileMusterBulkHTML(totals,readings=musterRoleReadings(laborYields(totals,musterAssignmentSnapshot()))){
  const available=TRIBES.reduce((sum,tr)=>sum+tribeCrewCap(tr.name),0);
  const used=LABOR_ROLES.reduce((sum,role)=>sum+(totals[role.id]||0),0);
  const free=Math.max(0,available-used),pct=available?Math.min(100,Math.round(100*used/available)):0;
  const helpOpen=$('musterDetail')?.querySelector('.bulk-assignment-help')?.open;
  return '<section class="mobile-muster-bulk" aria-label="'+t('All tribes')+'">'+
    '<div class="bulk-assignment-header"><div><h3>'+t('All tribes · crew assignments')+'</h3><p>'+t(musterAssignmentSnapshot().day===state.day?'Expected collection today.':'Expected collection tomorrow.')+'</p></div><div class="bulk-crew-capacity"><span>'+t('Free crews')+'</span><b>'+free+'</b><progress max="100" value="'+pct+'" aria-label="'+t('Crews')+' '+used+'/'+available+'"></progress><small>'+used+'/'+available+' '+t('Crews')+'</small></div></div>'+
    '<p class="mobile-muster-status" role="status" aria-live="polite">'+escapeHtml(mobileMusterNotice)+'</p>'+
    '<div class="bulk-role-grid">'+LABOR_ROLES.map(role=>{
      const minus=bulkMusterTargets(role.id,-1).length,plus=bulkMusterTargets(role.id,1).length,finite=musterFiniteRoleInfo(role.id,totals);
      const button=(delta,n)=>'<button type="button" class="muster-stepper bulk-stepper" data-bulk-role="'+role.id+'" data-bulk-delta="'+delta+'" '+(n?'':'disabled')+
        ' aria-label="'+t(delta>0?'Add one crew: {role}':'Remove one crew: {role}',{role:musterRoleLabel(role)})+'"><span dir="ltr">'+(delta>0?'+':'−')+'1'+'</span></button>';
      return '<div class="mobile-role-row" data-mobile-role="'+role.id+'" style="--role-accent:'+(role.color||'#e8b84a')+'"><div class="mobile-role-heading"><span class="bulk-role-icon" aria-hidden="true">'+role.icon+'</span><div><b>'+musterRoleLabel(role)+'</b><small>'+musterRoleHint(role)+'</small></div></div>'+
        '<div class="mobile-role-availability"><b>'+readings[role.id].label+' '+readings[role.id].value+'</b><span class="sr-only">'+t('{add} tribes can add · {remove} can remove',{add:plus,remove:minus})+'</span></div>'+
        '<div class="mobile-role-controls">'+button(-1,minus)+'<div class="bulk-role-count"><output aria-label="'+t('Total crews')+'">'+totals[role.id]+'</output><small>'+t('Crews')+'</small></div>'+button(1,plus)+'</div>'+musterResourceWarningHTML(role.id,finite)+'</div>';
    }).join('')+'</div>'+
    '<details class="bulk-assignment-help" '+(helpOpen?'open':'')+'><summary>'+t('How assignments work')+'</summary><p>'+t('Add or remove one crew at a time. Crews are balanced across eligible tribes. Other duties stay unchanged.')+'</p></details>'+
    '</section>';
}
function selectMobileMusterTribe(value){
  if(value!=='overview' && !TRIBES.some(tribe=>tribe.name===value))return;
  musterView=value;musterOverviewTab='tribes';musterTribeTab='work';mobileMusterNotice='';
  renderRoleMuster();
  $('rolesOverlay').querySelector('.roles-body').scrollTop=0;
  $('mobileMusterTribe').focus({preventScroll:true});
}
function campaignPlanningRisk(){
  if(state.trial||state.roleDay===state.day||campTravelDay())return null;
  const move=campMoveStatus();
  if(!move.critical&&(!state.guidedCampaign||state.day<=7))return null;
  const context=autoMusterPlanningContext(),p=autoMusterProjection(state.tribeRoles,context);
  const free=TRIBES.reduce((n,tr)=>n+tribeCrewCap(tr.name)-roleAllocationTotal(state.tribeRoles[tr.name]||{}),0);
  const cap=TRIBES.reduce((n,tr)=>n+tribeCrewCap(tr.name),0);
  const food=Math.ceil(Math.max(0,context.foodTarget-p.food,context.reserve-p.reserve)),water=Math.ceil(Math.max(0,context.waterTarget-p.water));
  const camp=Math.max(0,campCareRequirement(context.snapshot)-laborTotals().camp);
  if(!move.critical&&!food&&!water&&!camp&&free<=Math.max(3,Math.floor(cap*.3)))return null;
  return {food,water,camp,free,critical:move.critical,key:JSON.stringify([state.day,state.tribeRoles,food,water,free,move.critical])};
}
function syncPlanningRisk(){
  const warning=$('rolePlanWarning');if(!warning)return;
  const risk=campaignPlanningRisk(),ack=!!risk&&risk.key===planningRiskAck;
  warning.hidden=!ack;
  if(ack)warning.textContent=risk.critical?t('The camp may starve or die of thirst. Move camp or restore supplies before beginning. Choose Begin anyway to stay at your own risk.'):t('Review before continuing: {food} food short, {water} water short, {camp} Camp crews short, {free} free crews. Improve the plan or begin anyway.',risk);
  else planningRiskAck='';
  const button=$('rolesConfirm');const label=ack?'Begin anyway':'Begin the day';button.setAttribute('data-i18n',label);button.textContent=t(label);
}
function firstMusterCompact(){
  return state.guidedCampaign&&state.day===1&&state.roleDay!==state.day&&musterView==='overview'&&!starterPlanExpanded&&musterOverviewTab==='tribes';
}
/* The grain-store shortcut uses the real wood yield and communal transfer
   model. Only unused crew slots are offered; existing jobs and contributions
   are not changed, and stock is credited solely by normal daily delivery. */
function granaryWoodPlan(offer=false){
  const target=costOf('granary').wood||0,stock=state.wood||0,snapshot=musterAssignmentSnapshot();
  const draft=Object.fromEntries(TRIBES.map(tr=>[tr.name,{...(state.tribeRoles?.[tr.name]||emptyTribeRoles()[tr.name])}]));
  const incoming=campMaterialPlan(draft,snapshot).wood||0;
  const local=localCampSupply()?.wood??0;
  let expected=incoming,count=0;
  if(offer&&local>0&&!campTravelDay(snapshot)){
    for(let step=0;step<Math.max(0,target-stock);step++){
      if(stock+expected>=target)break;
      let best=null;
      for(const tr of TRIBES){
        const alloc=draft[tr.name];
        if(!canAssignRole(tr.name,'wood')||roleAllocationTotal(alloc)>=tribeCrewCap(tr.name))continue;
        const next={...draft,[tr.name]:{...alloc,wood:(alloc.wood||0)+1}};
        const projected=campMaterialPlan(next,snapshot).wood||0;
        if(projected>expected&&(!best||projected>best.projected))best={name:tr.name,projected};
      }
      if(!best)break;
      draft[best.name].wood=(draft[best.name].wood||0)+1;expected=best.projected;count++;
    }
  }
  return {target,stock,local,incoming,expected,count,draft,covered:stock+incoming>=target,nextDay:snapshot.day!==state.day,travelling:campTravelDay(snapshot)};
}
function granaryWoodTiming(p){return t(p.nextDay?'next collection day':'today');}
function renderGranaryWoodGuide(){
  const el=$('granaryWoodGuide');if(!el)return;
  el.hidden=!granaryMusterFocus||state.trial||musterView!=='overview'||musterOverviewTab!=='tribes';
  if(el.hidden)return;
  const p=granaryWoodPlan(true),n=escapeHtml;
  const summary=t('{stock} wood in store · {target} required · {incoming} expected {when}.',{stock:p.stock,target:p.target,incoming:p.incoming,when:granaryWoodTiming(p)});
  const notice=p.covered?t('The wood plan covers the grain store. Place it after delivery.'):
    p.travelling?t('Travelling — no collection'):p.local===0?t('No wood remains at this site. Review camp needs.'):
    p.count?t('Assigning these crews would bring the camp to {n}/{target} wood.',{n:p.stock+p.expected,target:p.target}):
    t('Free a crew from another duty, or review the tribes’ wood contributions.');
  el.innerHTML='<h3>'+forecastIcon('wood')+n(t('Wood for the grain store'))+'</h3><p>'+n(summary)+'</p><p class="granary-wood-guidance">'+n(notice)+'</p>'+
    '<div class="granary-wood-controls">'+(p.count&&!p.covered?'<button type="button" data-granary-assign>'+n(t('Assign {n} crews',{n:p.count}))+'</button>':'')+
    (p.local===0?'<button type="button" data-forecast-tab="needs">'+n(t('Review camp needs'))+'</button>':'<button type="button" data-granary-adjust>'+n(t('Adjust wood crews'))+'</button>')+'</div>'+
    (granaryWoodNotice?'<p class="granary-wood-notice">'+n(granaryWoodNotice)+'</p>':'');
}
function assignGranaryWoodCrews(){
  if(state.mode!=='roles'||!granaryMusterFocus||state.trial||musterView!=='overview'||musterOverviewTab!=='tribes')return;
  const p=granaryWoodPlan(true);if(!p.count)return;
  state.tribeRoles=p.draft;
  granaryWoodNotice=t(p.count===1?'{n} crew assigned.':'{n} crews assigned.',{n:p.count})+' '+t('Confirm the crew plan to put them to work.');
  renderRoleMuster();$('granaryWoodGuide')?.querySelector('[data-granary-adjust]')?.focus({preventScroll:true});playSfx('click',.15);
}
function openGranaryWoodAssignments(){
  if(state.mode!=='camp'||state.trial||(state.wood||0)>=costOf('granary').wood)return;
  openDailyRoles(true);
  if(state.mode!=='roles')return;
  if((localCampSupply()?.wood??0)<=0){
    selectMusterOverviewTab('needs',true);
    const row=$('roleNeeds')?.querySelector('[data-need-card="wood"]');
    row?.scrollIntoView({block:'nearest'});row?.focus({preventScroll:true});return;
  }
  granaryMusterFocus=true;granaryWoodNotice='';starterPlanExpanded=true;
  selectMusterOverviewTab('tribes');
  const list=$('musterDetail').querySelector('.ov-list');
  if(list?.dataset.role!=='wood')selectMusterRoleColumn('wood');
  const guide=$('granaryWoodGuide');
  guide?.scrollIntoView({block:'nearest'});
  (guide?.querySelector('[data-granary-assign]')||guide?.querySelector('[data-granary-adjust]'))?.focus({preventScroll:true});
}
function focusGranaryWoodControls(){
  if(state.mode!=='roles'||!granaryMusterFocus)return;
  const detail=$('musterDetail'),row=detail.querySelector('[data-mobile-role="wood"]');
  if(row?.getClientRects().length){row.scrollIntoView({block:'center'});row.tabIndex=-1;row.focus({preventScroll:true});}
  else{
    const list=detail.querySelector('.ov-list');
    if(list?.dataset.role!=='wood')selectMusterRoleColumn('wood');
    detail.querySelector('[data-role-head="wood"]')?.focus({preventScroll:true});
  }
}
function renderPlanningGuide(totalCap,assigned,totals){
  const el=$('musterLearningGuide');if(!el)return;
  const compact=firstMusterCompact();
  $('rolesOverlay').querySelector('.roles-body')?.setAttribute('data-first-plan',compact?'compact':'full');
  el.hidden=state.trial||granaryMusterFocus||musterView!=='overview'||musterOverviewTab!=='tribes';
  if(el.hidden)return;
  const ctx=autoMusterPlanningContext(),p=autoMusterProjection(state.tribeRoles,ctx);
  const cell=(label,available,target)=>'<span class="'+(available>=target?'met':'short')+'"><small>'+escapeHtml(t(label))+'</small><b>'+Math.floor(available)+' / '+target+'</b></span>';
  const metrics='<div class="learning-metrics">'+cell('Food for the evening',p.food,ctx.foodTarget)+cell('Water for the evening',p.water,ctx.waterTarget)+
    '<span><small>'+escapeHtml(t('Free crews'))+'</small><b>'+Math.max(0,totalCap-assigned)+'</b></span></div>';
  if(compact){
    const roles=LABOR_ROLES.map(r=>'<span>'+r.icon+'<small>'+escapeHtml(musterRoleShort(r))+'</small><b>'+totals[r.id]+'</b></span>').join('');
    el.innerHTML='<h3>'+escapeHtml(t('First-day starter plan'))+'</h3><p>'+escapeHtml(t('Your crews have a suggested plan. Food and water come first; the remaining crews support the camp. Choose Begin the day to put them to work, or edit the plan.'))+'</p>'+metrics+
      '<div class="learning-role-grid">'+roles+'</div><button type="button" data-starter-edit>'+escapeHtml(t('Edit assignments'))+'</button>';
  }else if(state.day<=7){
    const tip=state.day===1?'Check the food and water totals, then begin the day.':state.guidedCampaign&&state.day<5?'Use Camp needs to spot shortages. Keep some Watch crews ready for the first raid on night five.':state.guidedCampaign&&state.day===5?'The first night raid is due today. Review Watch crews before dusk.':state.day<5?'Review the camp needs and Watch crews before dusk.':'Use the monthly report to decide what to improve next.';
    const expanded=el.querySelector?.('.planning-guide-help')?.open;
    el.innerHTML='<div class="planning-guide-metrics">'+metrics+'</div><details class="planning-guide-help" '+(expanded?'open':'')+'><summary>'+escapeHtml(t('Learning the camp'))+'</summary><p>'+escapeHtml(t(tip))+'</p></details>';
  }else{
    const focusOptions=[['balanced','Balanced plan'],['essentials','Survival essentials only'],['stores','Build reserves'],['repair','Camp work and repairs'],['watch','Watch readiness']];
    const expanded=el.querySelector?.('.planning-guide-help')?.open;
    el.innerHTML='<div class="planning-guide-metrics">'+metrics+'</div><details class="planning-guide-help" '+(expanded?'open':'')+'><summary>'+escapeHtml(t('Choose your own priorities'))+'</summary><p>'+escapeHtml(t('Assign prepares a full balanced plan by default. Choose another focus or adjust the crews before confirming.'))+'</p></details>'+
      '<div class="planning-focus-row"><label for="musterPlanFocus">'+escapeHtml(t('Planning focus'))+'</label><select id="musterPlanFocus">'+focusOptions.map(([id,label])=>'<option value="'+id+'"'+(id===musterPlanFocus?' selected':'')+'>'+escapeHtml(t(label))+'</option>').join('')+'</select><button type="button" class="planning-focus-assign" id="musterFocusAssign" data-auto-muster="focus">'+forecastIcon('priority')+escapeHtml(t('Assign'))+'</button></div>';
  }
}
function arrangeMusterReading(){
  const body=$('rolesOverlay')?.querySelector('.roles-body'),background=$('musterBackground'),toolbar=$('roleSummary')?.closest?.('.muster-toolbar');
  if(!body?.insertBefore||!background?.append||!toolbar?.prepend)return;
  const guide=$('musterLearningGuide'),banner=$('musterBanner'),care=$('campCareNotice'),repair=$('campRepairNotice');
  const starter=firstMusterCompact();
  if(starter){if(guide.parentElement===background)body.insertBefore(guide,toolbar);}
  else if(guide.parentElement!==background)background.append(guide);
  const laterBackground=!!banner.querySelector('.muster-context-disclosure');
  if(laterBackground){if(banner.parentElement!==background)background.prepend(banner);}
  else if(banner.parentElement!==toolbar)toolbar.prepend(banner);
  toolbar.classList.toggle('is-quick-only',laterBackground||banner.hidden);
  // A consequence from yesterday matters above the controls. Routine
  // threshold guidance is already on the Camp card and may follow the jobs.
  if(care&&!state.campCare?.streak){if(care.parentElement!==background)background.append(care);}
  else if(care&&care.parentElement===background)body.insertBefore(care,$('musterObservances'));
}
function renderRoleMuster(){
  const totals = laborTotals();
  const yields = laborYields(totals,musterAssignmentSnapshot());
  const readings=musterRoleReadings(yields);
  const { sabbath, sixth } = musterDayInfo();
  const totalCap = TRIBES.reduce((sum, t) => sum + tribeCrewCap(t.name), 0);
  const assigned = LABOR_ROLES.reduce((sum, role) => sum + totals[role.id], 0);
  const needs = musterNeeds();
  renderPlanningGuide(totalCap,assigned,totals);
  renderGranaryWoodGuide();
  syncPlanningRisk();
  $('rolesKicker').textContent = t('Year {y} · Month {m} · Day {d} · morning muster', { y: yearOfMonth(), m: monthName(), d: dayOfMonth() });
  const delivered = state.crewHarvest?.day === state.day;
  $('musterBanner').hidden = !sabbath && !sixth && !musterCopyFrom && !delivered && !campTravelPending() && mannaEnabled();
  $('musterBanner').innerHTML = musterCopyFrom
    ? `<span>${escapeHtml(t("Copying the plan for {tribe}. Select Paste on another tribe.",{tribe:t(musterCopyFrom)}))}</span>` +
      `<button data-paste-idle>${t("Paste idle")}</button><button data-copy-cancel>${t('Done')}</button>`
    : campTravelDay()
      ? `<span>${t('Travel day: no food, water, wood or stone is gathered. The camp must use its remaining supplies. Assign gathering crews for tomorrow.')}</span>`
    : campTravelPending()
      ? `<span>${t('Travel tomorrow: no supplies will be gathered. Prepare enough food and water in the camp store.')}</span>`
    : delivered
      ? `<span>${t('Today’s crew deliveries are complete. Gathering changes apply tomorrow.')}</span>`
    : sabbath
      ? `<span>${t("The Sabbath — no manna falls today. Set crews to keep order and guard the camp.")}</span>`
      : sixth
        ? `<span>${t("The sixth day — double manna falls tonight. Set twice the gatherers for the Sabbath table.")}</span>`
        : !mannaEnabled() ? (state.day===1?`<span>${t('The camp survives on supplies brought from Egypt and scarce foraged food. Manna has not yet appeared.')}</span>`:`<details class="muster-context-disclosure"><summary>${t('Before manna · forage for food')}</summary><p>${t('The camp survives on supplies brought from Egypt and scarce foraged food. Manna has not yet appeared.')}</p></details>`) : '';
  if(typeof renderMusterObservances==='function')renderMusterObservances(totals);
  arrangeMusterReading();
  renderCampMoveMuster();
  const careNotice=$('campCareNotice');if(careNotice){
    const care=state.campCare,short=Math.max(0,campCareRequirement(musterAssignmentSnapshot())-totals.camp);
    const text=care?.streak&&state.day-care.lastDay<=2?
      (care.judgement?t('Divine judgement (game simulation): prolonged disobedience brings a plague. Tribal health falls by up to {n} points.',{n:care.healthLost}):t('Camp care neglected for {n} workdays. Restore Camp duties to prevent further harm.',{n:care.streak})):
      short&&state.day>1?t('{n} more Camp crews needed to maintain order and faith.',{n:short}):'';
    careNotice.hidden=!text;careNotice.textContent=text;
  }
  const repairNotice=$('campRepairNotice');if(repairNotice){const text=typeof campRepairStatusText==='function'?campRepairStatusText():'';repairNotice.hidden=!text;repairNotice.textContent=text;}
  // The whole camp's reading — tonight's yields and every need — belongs to
  // the All tribes overview only; a single tribe's page stays clean.
  const overview = (musterView || 'overview') === 'overview';
  // Active column spotlight (summary chip or header icon click), preserved
  // across re-renders.
  const spotRole = $('musterDetail')?.querySelector('.ov-list')?.dataset.role || '';
  $('musterOverviewTabs').hidden = !overview;
  $('musterOverviewTribes').hidden = overview && musterOverviewTab !== 'tribes';
  $('musterOverviewNeeds').hidden = !overview || musterOverviewTab !== 'needs';
  $('musterOverviewStores').hidden = !overview || musterOverviewTab !== 'stores';
  // Six readiness cards mirror the six assignment duties. Construction
  // belongs with Watch/military, not a seventh job.
  const defenseNeed=needs.find(n=>n.id==='defend');
  const displayNeeds=LABOR_ROLES.flatMap(role=>{
    const need=needs.find(n=>n.id===role.id)||(role.id==='watch'&&defenseNeed?{id:'watch',label:t('Watch'),text:t('no recent raids'),met:true,crews:0}:null);
    return need?[{role,need,met:need.met&&(role.id!=='watch'||!defenseNeed||defenseNeed.met),urgent:need.urgent||(role.id==='watch'&&defenseNeed?.urgent)}]:[];
  });
  const needsCount=displayNeeds.filter(n=>!n.met).length;
  $('musterOverviewTab-needs').innerHTML = forecastIcon('priority')+'<span>'+(needsCount ? t('Camp needs ({n})', { n: needsCount }) : t('Camp needs'))+'</span>';
  $('musterOverviewTab-tribes').innerHTML=forecastIcon('tent')+'<span>'+t('Tribes')+'</span>';
  $('musterOverviewTab-stores').innerHTML=forecastIcon('forecast')+'<span>'+t('Projected stores')+'</span>';
  document.querySelector('.roles-body')?.setAttribute('data-muster-view', overview ? 'overview' : 'tribe');
  for (const id of ['tribes','needs','stores']){
    const button = $('musterOverviewTab-' + id);
    button.setAttribute('aria-selected',String(id === musterOverviewTab));
    button.tabIndex = id === musterOverviewTab ? 0 : -1;
  }
  $('roleAssignmentStatus').textContent = '';
  $('roleSummary').hidden = !overview || musterOverviewTab !== 'tribes';
  if (overview){
    destroyCollectionCharts();
    $('musterSupplies').innerHTML = musterForecastHTML(needs);
    if(musterStoresView==='history')initCollectionCharts($('musterSupplies'));
    // Only the attack host is a cross-role summary. The six role outputs
    // belong in their column headers (and in the mobile assignment cards).
    $('roleSummary').innerHTML =
      (!state.trial?'<div class="auto-muster-actions"><button type="button" data-auto-muster="assign" title="'+escapeHtml(t('Auto assign'))+'" aria-label="'+escapeHtml(t('Auto assign'))+'"><i class="sum-icon" aria-hidden="true">'+FORECAST_ICONS.priority+'</i>'+t('Auto assign')+'</button>'+
      (autoMusterUndo?'<button type="button" data-auto-muster="undo" title="'+escapeHtml(t('Undo auto assign'))+'" aria-label="'+escapeHtml(t('Undo auto assign'))+'"><i class="sum-icon" aria-hidden="true">'+FORECAST_ICONS.undo+'</i></button>':'')+'</div>':'')+
      '<span class="muster-attack-host"><i class="sum-icon" aria-hidden="true">'+(LABOR_ROLES.find(r=>r.id==='watch')?.icon||'')+'</i>'+t('Projected attack host')+' <b>'+
      companyHostLabel(musterPoolTotal('attack',Object.fromEntries(TRIBES.map(tribe=>[tribe.name,state.tribeRoles?.[tribe.name]?.watch||0]))))+'</b></span>';
    if(autoMusterNotice) $('roleSummary').innerHTML+='<p class="auto-muster-notice" role="status">'+escapeHtml(autoMusterNotice)+'</p>';
    $('roleNeeds').innerHTML = (() => {
      const needActions = (need) => {
        const available = need.crews > 0 ? musterIdleCrews(need.id) : 0;
        const count = Math.min(need.crews, available);
        const action = count
          ? `<button type="button" data-muster-need="${need.id}" aria-label="${(count===1?t('Assign 1 idle crew to {role}', {role:need.label}):t('Assign {n} idle crews to {role}', {n:count,role:need.label}))}">${(count===1?t('Assign 1 crew'):t('Assign {n} crews',{n:count}))}</button>`
          : '';
        const shortfall = need.crews > available
          ? `<small>${t('{n} more crews needed — reassign from another job',{n:need.crews-available})}</small><button type="button" data-muster-role="${need.id}">${t('Adjust {role} crews',{role:need.label})}</button>`
          : '';
        const supply = typeof localCampSupply === 'function' ? localCampSupply() : null;
        const resourceActions = (need.relocate||need.optionalRelocate) && supply
          ? `<div class="muster-resource-actions">${!campTravelPending()&&state.lastCampMoveDay!==state.day?((musterMovePrompt===need.id||need.id==='manna'&&musterMovePrompt==='food')?moveCampConfirmationHTML():musterMoveButtonHTML(need.id)):''}` +
              (need.dry ? `<button type="button" data-water-choice="pray" ${supply.prayed?'disabled':''}>${t('Ask God for water')}</button>` : '') +
              `</div>` + (need.dry && supply.prayed ? `<small>${t('Water has already been provided at this halt. Seek fresh ground.')}</small>` : '')
          : '';
        const releaseAction=musterResourceWarningHTML(need.id,musterFiniteRoleInfo(need.id,totals));
        const reserves=!need.met&&['wood','stone'].includes(need.id)?musterMaterialChoice(need.id):null;
        const reserveAction=reserves?'<button type="button" data-review-material="'+need.id+'">'+t('Review tribal reserves')+'</button>':'';

        const defenseAction = (need.place ? musterDefendShortcut(!!need.stored) : '') + (need.watchShort ? '<button type="button" data-muster-watch>'+t('Assign Watch crews')+'</button>' : '');
        const canUseResourceAction=!!((need.relocate||need.optionalRelocate)&&supply&&((!campTravelPending()&&state.lastCampMoveDay!==state.day&&!campMoveFailure(need.id))||(need.dry&&!supply.prayed)));
        const hasFix=!!(action||shortfall||reserveAction||defenseAction||canUseResourceAction);
        const fallback=!need.met&&!hasFix?
          (['manna','water','wood','stone','camp','watch'].includes(need.id)&&!(need.depleted||need.dry||state.crewHarvest?.day===state.day||campTravelDay())?
            '<button type="button" data-muster-role="'+need.id+'">'+t('Adjust {role} crews',{role:need.label})+'</button>':
            '<button type="button" data-forecast-tab="stores">'+t('Review supply options')+'</button>'):'';

        return action||shortfall||resourceActions||defenseAction||releaseAction||reserveAction||fallback?
          `<div class="need-actions">${action}${shortfall}${resourceActions}${defenseAction}${reserveAction}${fallback}${releaseAction}</div>`:'';
      };
      const needCard=entry=>{
        const {role,need,met,urgent}=entry;
        const construction=role.id==='watch'&&defenseNeed?
          `<details class="need-construction" ${defenseNeed.met?'':'open'}><summary>${t('Camp defenses')}</summary><p class="need-construction-status">${defenseNeed.text}</p>`+
          (defenseNeed.note?`<small class="need-note">${defenseNeed.note}</small>`:'')+needActions(defenseNeed)+'</details>':'';
        const note=need.note?(need.met?
          `<details class="need-more-details"><summary>${t('Details')}</summary><small class="need-note">${need.note}</small></details>`:
          `<small class="need-note">${need.note}</small>`):'';
        return `<article class="need-chip duty-need-card ${met?'met':urgent?'short':'warn'}" data-need-card="${need.id}" tabindex="-1" style="--role-accent:${role.color||'#e8b84a'}">`+
          `<div class="need-card-heading"><div class="need-head"><span class="need-icon" aria-hidden="true">${role.icon||needIcon(need.id)}</span><b>${musterRoleLabel(role)}</b></div><span class="need-card-badge"><span class="need-flag" aria-hidden="true"></span>${t(met?'Needs met':'Needs attention')}</span></div>`+
          `<div class="need-description"><span class="need-state ${need.met?'own-met':'own-short'}"><span class="need-copy">${need.text}</span></span>${note}</div>`+
          needActions(need)+construction+'</article>';
      };
      const summary='<div class="need-group-title duty-needs-summary"><span>'+forecastIcon('priority')+' '+t('Needs attention')+' <bdi>'+needsCount+'</bdi></span><span>'+forecastIcon('defend')+' '+t('Needs met')+' <bdi>'+(displayNeeds.length-needsCount)+'</bdi></span></div>';
      return (musterMoveNotice?musterMoveFeedbackHTML():'')+
        summary+'<div class="need-chips duty-needs-grid">'+displayNeeds.map(needCard).join('')+'</div>';
    })();
  }

  const view = musterView || 'overview';
  const picker=$('mobileMusterTribe');
  picker.innerHTML='<option value="overview">'+t('All tribes')+' ('+assigned+'/'+totalCap+')</option>'+
    TRIBES.map(tribe=>'<option value="'+tribe.name+'">'+t(tribe.name)+' ('+roleAllocationTotal(state.tribeRoles[tribe.name])+'/'+tribeCrewCap(tribe.name)+')</option>').join('');
  picker.value=view;
  const idle = totalCap - assigned;
  /* Tribes with cases before the judges are flagged in the summary. */
  const caseOffenders = buildOffenders(9999);
  const caseCounts = {};
  for (const o of caseOffenders) caseCounts[o.tribe] = (caseCounts[o.tribe] || 0) + 1;
  const caseChip = (name) => caseCounts[name]
    ? `<span class="ov-cases" title="${escapeHtml(t(caseCounts[name]===1?'{n} case before the judges — select {tribe} to review.':'{n} cases before the judges — select {tribe} to review.',{n:caseCounts[name],tribe:t(name)}))}">${caseCounts[name]}</span>`
    : '';

  /* ---- Left-hand rail: shown inside a tribe's page, not on the overview ---- */
  $('musterRail').hidden = view === 'overview';
  $('musterRail').innerHTML =
    `<button class="rail-item${view === 'overview' ? ' sel' : ''}" data-muster-nav="overview">` +
      `<span class="rail-glyph" aria-hidden="true">${SVG(`<path d="M4 5.5h16M4 12h16M4 18.5h16" stroke="${IO}" stroke-width="2" stroke-linecap="round"/>`)}</span>` +
      `<span class="rail-name"><b>${t("All tribes")}</b><i>${t("Overview")}</i></span>` +
      `<span class="rail-tag">${assigned}/${totalCap}</span>` +
    `</button>` +
    TRIBES.map(tribe => {
      const cap = tribeCrewCap(tribe.name);
      const alloc = state.tribeRoles[tribe.name] || emptyTribeRoles()[tribe.name];
      const used = roleAllocationTotal(alloc);
      const row = state.tribeStats[tribe.name] || { population:tribe.population, unrest:0 };
      const unrest = Math.round(row.unrest || 0);
      return `<button class="rail-item${view === tribe.name ? ' sel' : ''}" data-muster-nav="${tribe.name}">` +
        `${tribeBadge(tribe.name)}` +
        `<span class="rail-name"><b>${t(tribe.name)}</b><i>${used}/${cap} ${t("crews")}</i>` +
          `<i class="unrest-bar" style="--uc:${unrestColor(unrest)}"><u style="width:${unrest}%"></u></i>` +
        `</span>` +
        `${caseChip(tribe.name)}` +
        `<span class="rail-tag${used < cap ? ' idle' : ''}">${Math.round(used/cap*100)}%</span>` +
      `</button>`;
    }).join('');

  /* ---- Detail panel ---- */
  if (view === 'overview'){
    const head = `<div class="ov-row ov-head">` +
      `<div class="ov-who"><span class="head-tribe">${t('Tribe')}</span></div>` +
      `<div class="ov-crews ov-total-crews"><span class="head-tribe">${t('Crews')}</span><b>${assigned}/${totalCap}</b></div>` +
      `<div class="ov-roles">${LABOR_ROLES.map(role =>
        `<button type="button" class="mini-head role-column-button" data-role-head="${role.id}" aria-pressed="${spotRole===role.id}" aria-controls="musterRoleFocus" aria-label="${musterRoleLabel(role)} · ${readings[role.id].label} ${readings[role.id].value}"><i aria-hidden="true">${role.icon}</i><small>${musterRoleShort(role)}</small><b>${role.id==='camp'?t('Faith')+' ':''}${readings[role.id].value}</b></button>`).join('')}</div>` +
      `<div class="ov-act"><span class="head-tribe">${t('Plan')}</span></div>` +
    `</div>`;
    const rows = TRIBES.map(tribe => {
      const materials = tribeMaterialPlan(tribe.name);
      const cap = tribeCrewCap(tribe.name);
      const alloc = state.tribeRoles[tribe.name] || emptyTribeRoles()[tribe.name];
      const used = roleAllocationTotal(alloc);
      const isSource = musterCopyFrom === tribe.name;
      const actions = isSource
        ? `<span class="copy-chip">${t('source')}</span>`
        : musterCopyFrom
          ? `<button class="paste-btn" data-paste-tribe="${tribe.name}" title="${t("Copy {from}'s plan onto {to}",{from:t(musterCopyFrom),to:t(tribe.name)})}">${t('Paste')}</button>`
          : `<button class="copy-btn" data-copy-tribe="${tribe.name}" title="${t("Copy {tribe}'s plan to another tribe",{tribe:t(tribe.name)})}" aria-label="${t("Copy {tribe}'s plan",{tribe:t(tribe.name)})}">⧉</button>`;
      return `<div class="ov-row${caseCounts[tribe.name] ? ' has-cases' : ''}" >` +
        `<button type="button" class="ov-who ov-tribe-button" data-muster-nav="${tribe.name}">${tribeBadge(tribe.name)}<b>${t(tribe.name)}</b>${caseChip(tribe.name)}</button>` +
        `<div class="ov-crews" title="${t('Crew cap follows the tribe’s numbers — one crew per ~18,000 souls, so a larger tribe fields more crews')}"><b>${used}</b><i>/${cap}</i></div>` +
        `<div class="ov-roles">${LABOR_ROLES.map(role =>
          {
            const n=alloc[role.id]||0, allowed=canAssignRole(tribe.name,role.id);
            const canAdd=canAdjustMusterRole(tribe.name,role.id,1);
            return `<span class="ov-cell${allowed?'':' muted'}" data-role-cell="${role.id}" title="${musterRoleLabel(role)}">`+
              stepperButton('role',tribe.name,role.id,-1,n>0,t('Remove {role} crew from {tribe}',{role:musterRoleLabel(role),tribe:t(tribe.name)}))+
              `<output>${n}</output>`+
              stepperButton('role',tribe.name,role.id,1,canAdd,t('Add {role} crew to {tribe}',{role:musterRoleLabel(role),tribe:t(tribe.name)}))+
              '</span>';
          }).join('')}</div>` +
        `<div class="ov-act">${actions}</div>` +
      `</div>`;
    });
    $('musterDetail').innerHTML =
      `<div class="ov-list"${spotRole ? ` data-role="${spotRole}"` : ''}>` +
        `<div class="ov-col">${['water','wood','stone'].map(k=>musterResourceWarningHTML(k,musterFiniteRoleInfo(k,totals))).join('')}${head}<div id="musterRoleFocus" class="muster-role-focus" role="status" aria-live="polite">${musterRoleFocusHTML(spotRole,totals,readings)}</div>${rows.join('')}</div>` +
      `</div>` + mobileMusterBulkHTML(totals,readings);
    $('roleHint').textContent = musterCopyFrom
      ? t('Select Paste to copy the plan for {tribe}, or apply it to all tribes with idle crews.',{tribe:t(musterCopyFrom)})
      : `${t("Use + and − to assign crews directly. Select a tribe for detailed assignments, contributions and cases.")}`;
  } else {
    const tribe = TRIBES.find(tr => tr.name === view);
    if (!tribe){ musterView = 'overview'; return renderRoleMuster(); }
    const cap = tribeCrewCap(tribe.name);
    const alloc = state.tribeRoles[tribe.name] || emptyTribeRoles()[tribe.name];
    const used = roleAllocationTotal(alloc);
    const row = state.tribeStats[tribe.name] || { population:tribe.population, unrest:0 };
    const unrest = Math.round(row.unrest || 0);
    const isSource = musterCopyFrom === tribe.name;
    const actions = isSource
      ? `<span class="copy-chip">${t('source')}</span>`
      : musterCopyFrom
        ? `<button class="paste-btn" data-paste-tribe="${tribe.name}" title="${t("Copy {from}'s plan onto {to}",{from:t(musterCopyFrom),to:t(tribe.name)})}">${t('Paste')}</button>`
        : `<button class="copy-btn" data-copy-tribe="${tribe.name}" title="${t("Copy {tribe}'s plan to another tribe",{tribe:t(tribe.name)})}" aria-label="${t("Copy {tribe}'s plan",{tribe:t(tribe.name)})}">⧉</button>`;
    const cells = LABOR_ROLES.map(role => {
      const n = alloc[role.id] || 0;
      if (!canAssignRole(tribe.name, role.id)){
        return `<div class="unit-cell locked" title="${t(priesthoodReady() ? 'Levi is set apart for service at the tabernacle and was excluded from the military census (Numbers 1:47-49). Its crews do not stand guard.' : 'Levi’s crews do not stand guard in this campaign.')}">` +
          `<span class="u-ico">${role.icon}</span>` +
          `<span class="mobile-locked-role">${musterRoleShort(role)}</span>` +
          `<span class="u-lock" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#a8916a" stroke-width="2.4" stroke-linecap="round"/></svg></span>` +
          `<small>${t(priesthoodReady() ? 'set apart' : 'not assigned')}</small></div>`;
      }
      const mannaRest = role.id === 'manna' && mannaCrewLocked();
      const canAdd = canAdjustMusterRole(tribe.name,role.id,1);
      const finite=musterFiniteRoleInfo(role.id,totals);
      const addTitle = mannaRest||finite&&finite.assigned>=finite.supply ? musterRoleHint(role) : t('Add {role} crew',{role:musterRoleLabel(role)});
      return `<div class="unit-cell" title="${musterRoleLabel(role)} — ${musterRoleHint(role)}">` +
        `<span class="u-ico">${role.icon}</span>` +
        `<span class="u-name">${musterRoleShort(role)}</span>` +
        `<b class="u-count">${n}</b>` +
        `<div class="u-btns">` +
          stepperButton('role',tribe.name,role.id,-1,n>0,t('Remove {role} crew from {tribe}',{role:musterRoleLabel(role),tribe:t(tribe.name)})) +
          stepperButton('role',tribe.name,role.id,1,canAdd,addTitle + ' ' + t('for {tribe}',{tribe:t(tribe.name)})) +
        `</div>${finite&&finite.supply===0?`<small class="unit-resource-warning">${musterResourceReason(role.id,finite)}</small>`:''}</div>`;
    }).join('');
    const materials = tribeMaterialPlan(tribe.name);
    const owned = row.familyMaterials || {};
    const cases = caseOffenders.filter(o => o.tribe === tribe.name);
    const projects = row.familyProjects || {};
    const contributionControls = TRIBE_RESOURCES.map(kind => {
      const total = materials.gathered[kind], sent = materials.camp[kind];
      const label = kind[0].toUpperCase() + kind.slice(1);
      return `<div class="levy-row"><b>${t(label)}</b><div class="levy-stepper">` +
        stepperButton('levy',tribe.name,kind,-1,sent>0,t('Keep more {kind} with {tribe}',{kind:(kind==='manna'?foodLabel():t(kind)),tribe:t(tribe.name)})) +
        `<output aria-label="${t('{kind} sent to camp',{kind:t(label)})}">${sent}/${total}</output>` +
        stepperButton('levy',tribe.name,kind,1,sent<total,t('Send more {kind} from {tribe} to camp',{kind:(kind==='manna'?foodLabel():t(kind)),tribe:t(tribe.name)})) +
        `</div><span>${t('{sent} to camp · {kept} stays', { sent, kept:materials.kept[kind] })}</span></div>`;
    }).join('');
    const household = `<div class="muster-materials"><h3>${t('Share the harvest')}</h3><p>${t('Choose what goes to the camp. Households use their food and water today and save building materials.')}</p>${contributionControls}` +
      `<p>${t('Tribal reserve: {wood} wood, {stone} stone, {wool} wool · household projects: {tents} tents, {pens} pens · heavy levies this month: {n}.', { wood:owned.wood||0, stone:owned.stone||0, wool:owned.wool||0, tents:projects.tent||0, pens:projects.pen||0, n:row.levyHeavyDays||0 })}</p>` +
      `<p>${t('Household projects use wood and wool. Send retained stone to the shared store for defenses.')}</p>` +
      ((owned.wood||0)>0 ? `<button type="button" data-reserve-wood="${tribe.name}">${t('Send {n} reserved wood to camp',{n:owned.wood})}</button>` : '') +
      ((owned.stone||0)>0 ? `<button type="button" data-reserve-stone="${tribe.name}">${t('Send {n} reserved stone to camp',{n:owned.stone})}</button>` : '') +
      (materials.heavy ? `<p class="levy-warning">${t('Heavy levy: this raises unrest. Three heavy levies in a month pause population and flock growth.')}</p>`
        : `<p>${t('Materials kept by the tribe fund a tent or pen at month’s end.')}</p>`) + '</div>';
    const showCases = musterTribeTab === 'cases';
    const tabs = [['work',t('Crew assignments')],['cases',t('Before the elders ({n})',{n:cases.length})]];
    $('musterDetail').innerHTML =
      `<div class="tribe-head">` +
        `${tribeBadge(tribe.name)}` +
        `<div class="tribe-head-body">` +
          `<div class="tribe-head-name"><b>${t(tribe.name)}</b><i>${t(tribeCampDisplay(tribe))}</i></div>` +
          `<div class="tribe-head-foot"><span class="tribe-unrest" style="--uc:${unrestColor(unrest)}">${t('Unrest')} ${unrest}%</span>${actions}</div>` +
        `</div>` +
      `</div>` +
      `<div class="muster-tribe-tabs" role="tablist" aria-label="${t('{tribe} muster',{tribe:t(tribe.name)})}">` +
        tabs.map(([id,label]) => `<button type="button" id="muster-tab-${id}" role="tab" aria-selected="${id === musterTribeTab}" aria-controls="muster-panel-${id}" tabindex="${id === musterTribeTab ? 0 : -1}" data-muster-tab="${id}">${label}</button>`).join('') +
      `</div><section id="muster-panel-work" role="tabpanel" aria-labelledby="muster-tab-work" ${showCases ? 'hidden' : ''}>` +
      `<div class="tribe-deploy">` +
        `<span class="deploy-label">${t("Crews deployed")} <b>${used}/${cap}</b></span>` +
        `<progress class="deploy-progress" max="${cap}" value="${used}" aria-label="${t('Crews deployed by {tribe}',{tribe:t(tribe.name)})}"></progress>` +
        `<span class="deploy-pct">${Math.round(used/cap*100)}%</span>` +
      `</div>` +
      `<div class="tribe-cells">${cells}</div>` +
      tribeBattleCollectionsHTML(tribe.name) + household + `</section>` +
      `<section class="tribe-cases" id="muster-panel-cases" role="tabpanel" tabindex="0" aria-labelledby="muster-tab-cases" ${showCases ? '' : 'hidden'}>` +
      (() => {
        // Answered cases stay visible with their verdict until tapped away;
        // the still-open cases keep their response buttons below them.
        const verdicts = musterCaseVerdicts.filter(v => v.tribe === tribe.name).reverse();
        if (!cases.length && !verdicts.length) return `<p>${t('This tribe has no cases before the elders.')}</p>`;
        return (cases.length ? `<p>${t('Choose a response for each person.')}</p>` : '') +
          verdicts.map(v => trialVerdictHTML(v)).join('') +
          cases.map(o => trialEventHTML(o)).join('');
      })() + `</section>`;
    $('roleHint').textContent = showCases ? '' : idle > 0
      ? t('{n} crews stand idle. Idle tribes grow resentful; camp crews calm unrest and watch crews improve raid defense.', { n: idle })
      : t('All crews are assigned. Hard labour without camp or watch crews slowly breeds resentment.');
  }
}


function openDailyRoles(force = false, tribe = null){
  if (state.trial) return;
  if (state.mode === 'playing' && maybeOpenStory()) return;
  if (!force && state.roleDay === state.day) return;
  if (!state.tribeRoles || !Object.keys(state.tribeRoles).length) state.tribeRoles = emptyTribeRoles();
  musterCopyFrom = null;
  autoMusterUndo=null;autoMusterNotice='';
  musterPlanFocus='balanced';starterPlanExpanded=false;planningRiskAck='';
  if(state.guidedCampaign&&state.day===1&&state.roleDay!==state.day&&!state.starterPlanPrepared){
    state.tribeRoles=buildAutoMusterPlan('balanced').roles;state.starterPlanPrepared=true;
  }
  mobileMusterNotice = '';musterMovePrompt=null;musterMoveSite=null;musterMoveNotice='';musterMoveFailed=false;granaryMusterFocus=false;granaryWoodNotice='';
  state.rolesReturn = state.mode === 'camp' ? 'camp' : 'playing';
  state.raidDefense = null;
  musterView = TRIBES.some(t => t.name === tribe) ? tribe : 'overview';
  musterTribeTab = 'work';
  musterOverviewTab = 'tribes';
  musterStoresView = 'forecast';
  destroyCollectionCharts();
  musterPriority = '';
  musterPriorityNotice = '';
  $('raidOverlay').classList.remove('open');
  $('pauseOverlay').classList.remove('open');
  renderRoleMuster();
  state.mode = 'roles';
  $('rolesOverlay').classList.add('open');
  $('rolesOverlay').querySelector('.roles-body').scrollTop = 0;
}

function confirmDailyRoles(){
  if(state.guidedCampaign||campMoveStatus().critical){
    const risk=campaignPlanningRisk();
    if(risk&&planningRiskAck!==risk.key){planningRiskAck=risk.key;syncPlanningRisk();$('rolesConfirm').focus({preventScroll:true});return false;}
    planningRiskAck='';syncPlanningRisk();
  }
  state.roleDay = state.day;
  state.watchDuty=Object.fromEntries(TRIBES.map(tribe=>[tribe.name,tribe.name==='Levi'?0:Math.max(0,Math.min(tribeCrewCap(tribe.name),Math.floor(state.tribeRoles?.[tribe.name]?.watch||0)))]));
  deliverDailyCrewHarvest();
  autoMusterUndo=null;autoMusterNotice='';
  musterCopyFrom = null;
  clearMusterCaseVerdicts();
  $('rolesOverlay').classList.remove('open');
  state.mode = state.rolesReturn === 'camp' ? 'camp' : 'playing';
  if(state.tutorialStep===0&&typeof updateTutorial==='function')updateTutorial();
  if (state.mode === 'camp'){ updateCampUI(); updateHud(true); }
  else {
    say(t('Day {d} begins. The tribes take up their assigned work.', { d: dayOfMonth() }));
    updateHud(true);
  }
  saveGame();
  return true;
}

function musterDefendShortcut(stored=false){
  const delivered=state.crewHarvest?.day===state.day;
  const label=stored?(delivered?'Redeploy stored defenses':'Begin day and redeploy defenses'):(delivered?'Open Defend':'Begin day and open Defend');
  return '<button type="button" data-muster-defend="'+(stored?'stored':'all')+'">'+t(label)+'</button>';
}
function musterOpenDefend(stored=false){
  if(state.mode!=='roles'||state.trial)return;
  const forecast=musterStoreProjection(),duty=projectedWatchDuty();
  if(stored?!musterStoredDefensePlan(duty).ready:!defenseBuildAvailability(forecast.projected,duty).length)return;
  // Explicitly confirm the day's plan, exactly as Begin Day; no placement or payment.
  confirmDailyRoles();
  if(state.mode==='camp')closeCamp();
  if(state.mode==='playing'){
    // Stage navigation normally toggles an existing dock closed. Reopen the
    // Add tab directly if the player came here from that dock.
    if(defenseDockOpen()&&!(typeof raiders!=='undefined'&&raiders.length))openDefendMenu();
    else setStage('raid');
  }
}
function musterOpenRoleAssignments(role){
  if(state.mode!=='roles'||state.trial||!LABOR_ROLES.some(r=>r.id===role))return;
  starterPlanExpanded=true;granaryMusterFocus=false;
  musterView='overview';musterOverviewTab='tribes';musterTribeTab='work';
  renderRoleMuster();
  const detail=$('musterDetail'),row=detail.querySelector('[data-mobile-role="'+role+'"]');
  if(row?.getClientRects().length){
    row.scrollIntoView({block:'center'});row.tabIndex=-1;row.focus({preventScroll:true});
  }else{
    const list=detail.querySelector('.ov-list');
    if(list?.dataset.role!==role)selectMusterRoleColumn(role);
    const head=detail.querySelector('[data-role-head="'+role+'"]');
    head?.scrollIntoView({block:'center'});head?.focus({preventScroll:true});
  }
}
function musterOpenWatchAssignments(){musterOpenRoleAssignments('watch');}
function musterMaterialChoice(kind){
  if(!BUILD_MATERIALS.includes(kind))return null;
  const harvests=tribeHarvests();
  return TRIBES.map(tr=>({name:tr.name,amount:(state.tribeStats?.[tr.name]?.familyMaterials?.[kind]||0)+(tribeMaterialPlan(tr.name,harvests).kept[kind]||0)}))
    .filter(tr=>tr.amount>0).sort((a,b)=>b.amount-a.amount)[0]||null;
}
function openMusterMaterial(kind){
  if(state.mode!=='roles'||state.trial)return;
  const choice=musterMaterialChoice(kind);
  if(!choice){selectMusterOverviewTab('stores',true);return;}
  starterPlanExpanded=true;granaryMusterFocus=false;
  musterView=choice.name;musterOverviewTab='tribes';musterTribeTab='work';
  renderRoleMuster();
  const materials=$('musterDetail').querySelector('.muster-materials');
  if(materials){materials.scrollIntoView({block:'start'});materials.tabIndex=-1;materials.focus({preventScroll:true});}
}
function sendReservedMaterialToCamp(name,kind){
  if(state.mode!=='roles'||state.trial||!BUILD_MATERIALS.includes(kind)||!TRIBES.some(tribe=>tribe.name===name))return;
  const reserve=state.tribeStats?.[name]?.familyMaterials;
  const amount=Math.max(0,Math.floor(Number(reserve?.[kind])||0));
  if(!amount)return;
  reserve[kind]-=amount;
  state[kind]=(state[kind]||0)+amount;
  say(t(kind==='stone'?'{n} reserved stone from {tribe} is now in the camp store.':'{n} reserved wood from {tribe} is now in the camp store.',{n:amount,tribe:t(name)}));
  renderRoleMuster();updateHud(true);saveGame();
}
function sendReservedStoneToCamp(name){sendReservedMaterialToCamp(name,'stone');}
function musterIdleCrews(roleId){
  return TRIBES.reduce((total, tribe) => {
    const alloc = state.tribeRoles[tribe.name];
    if (!alloc || !canAssignRole(tribe.name, roleId) || (roleId==='manna' && mannaCrewLocked())) return total;
    return total + Math.max(0, tribeCrewCap(tribe.name) - roleAllocationTotal(alloc));
  }, 0);
}

// A failed search is scoped to this camp and day. A failed wood-only
// search does not block a life-saving move to a site with water alone.
function campMoveSearchKey(){
  const camp=typeof CAMP!=='undefined'?CAMP:{x:0,y:0};
  return state.day+':'+camp.x+':'+camp.y;
}
function campMoveFailure(reason='voluntary'){
  const f=state.campMoveSearchFailure;
  return f&&f.key===campMoveSearchKey()&&(!f.woodOnly||reason==='wood')?f:null;
}
function campMoveFailureText(f){
  return t(f.woodOnly?'No safe camp with both water and wood is within reach. Try again tomorrow or review tribal wood reserves.':'No safe camp with water is within reach. Try again tomorrow or find supplies here.');
}
function musterMoveButtonHTML(reason,cls=''){
  const failure=campMoveFailure(reason);
  return '<button type="button" class="'+cls+'" data-water-choice="move" data-water-resource="'+reason+'"'+(failure?' disabled aria-disabled="true"':'')+'>'+escapeHtml(t('Move camp'))+'</button>'+
    (failure?'<small class="camp-move-unavailable">'+escapeHtml(campMoveFailureText(failure))+'</small>':'');
}
function musterMoveFeedbackHTML(){
  return '<div id="musterMoveNotice" class="auto-muster-notice camp-move-feedback'+(musterMoveFailed?' failed':'')+'" role="'+(musterMoveFailed?'alert':'status')+'" tabindex="-1"><b>'+escapeHtml(t(musterMoveFailed?'Camp could not move':'Camp relocation'))+'</b><p>'+escapeHtml(musterMoveNotice)+'</p></div>';
}
function recordCampMoveFailure(reason){
  const old=campMoveFailure('voluntary');
  state.campMoveSearchFailure=old||{key:campMoveSearchKey(),woodOnly:reason==='wood'};
  const failure=campMoveFailure(reason);
  showMusterMoveNotice(campMoveFailureText(failure)+' '+t('Your camp has not moved. No supplies were lost.'),true);
  if(typeof saveGame==='function')saveGame();
}

// Survival is about actual available stores and the finite site, not a
// momentarily empty basket on a morning when crews can still gather manna.
function campMoveStatus(){
  const supply=typeof localCampSupply==='function'?localCampSupply():null;
  if(!supply)return {available:false,critical:false,warning:false,reason:null};
  const foodNeed=dailyMealQuota(),waterNeed=dailyWaterNeed();
  const dry=supply.water===0,forageEmpty=!mannaEnabled()&&supply.food===0;
  const plan=state.tribeRoles?campMaterialPlan():{};
  const critical=(dry&&state.campWater+(plan.water||0)+(plan.householdWater||0)<waterNeed)||(forageEmpty&&state.manna+(plan.manna||0)+(plan.householdManna||0)<foodNeed);
  const warning=critical||supply.water<=waterNeed||(!mannaEnabled()&&supply.food<=foodNeed);
  return {available:!campTravelPending()&&state.lastCampMoveDay!==state.day&&!campMoveFailure(),critical,warning,reason:dry?'water':forageEmpty?'food':null,
    food:state.manna||0,water:state.campWater||0};
}
function campMoveNoticeHTML(status=campMoveStatus()){
  if(!status.available&&!status.warning&&!musterMoveNotice&&!campMoveFailure())return '';
  const heading=status.critical?t('Move camp now'):status.warning?t('Move camp soon'):t('Move camp');
  const detail=status.critical?t('Supplies are exhausted here. Staying risks starvation and thirst. Move to fresh ground or restore supplies.'):
    status.warning?t('Local supplies are running low. Move before the camp goes hungry or thirsty.'):'';
  return '<div class="camp-move-summary '+(status.critical?'critical':status.warning?'warning':'')+'">'+
    (detail?'<div><b>'+escapeHtml(heading)+'</b><p>'+escapeHtml(detail)+'</p></div>':'')+
    (status.available||campMoveFailure()?musterMoveButtonHTML('voluntary',status.critical||status.warning?'primary':'ghost'):
    '<small>'+escapeHtml(t('The camp has already moved; gather supplies at the new site.'))+'</small>')+'</div>';
}
function renderCampMoveMuster(){
  const box=$('musterRelocation');if(!box)return;
  const status=campMoveStatus(),prompt=musterMovePrompt==='voluntary';
  box.hidden=!(status.warning||prompt||musterMoveNotice||musterOverviewTab==='needs');
  box.innerHTML=(prompt?moveCampConfirmationHTML():campMoveNoticeHTML(status))+
    (musterMoveNotice&&musterOverviewTab!=='needs'?musterMoveFeedbackHTML():'');
}
function voluntaryMoveTravelDay(){
  return state.duskDone||state.crewHarvest?.day===state.day?state.day+1:state.day;
}
function voluntaryMoveMaterials(){
  return Object.fromEntries(['wood','stone'].map(k=>[k,(Number(state[k])||0)+Object.values(state.tribeStats||{}).reduce((n,row)=>n+(Number(row.familyMaterials?.[k])||0),0)]));
}
function applyVoluntaryMoveCosts(day=voluntaryMoveTravelDay(),emergency=false){
  const lost=voluntaryMoveMaterials();
  state.travelDay=emergency?null:day;state.lastCampMoveDay=state.day;state.wood=0;state.stone=0;
  for(const row of Object.values(state.tribeStats||{}))if(row.familyMaterials){row.familyMaterials.wood=0;row.familyMaterials.stone=0;}
  if(!emergency&&day===state.day){if(typeof manna!=='undefined')manna=[];state.mannaSpawned=true;}
  say(t(emergency?'Emergency move: {wood} wood and {stone} stone left behind. Gather at the next available collection.':'Moving camp leaves {wood} wood and {stone} stone behind. No supplies are gathered on the travel day.',lost));
  return lost;
}
function moveCampConfirmationHTML(){
  const travel=voluntaryMoveTravelDay(),lost=voluntaryMoveMaterials(),emergency=campMoveStatus().critical;
  const warning=t('Leave {wood} wood and {stone} stone behind. Stored food and water travel with you.',lost)+' '+
    (emergency?t('Emergency move: gather at the new site if today’s collection is still available.'):
      t(travel===state.day?'Travel takes today. No gathering until tomorrow.':'Travel takes tomorrow. No gathering on that day.'));
  return '<div class="muster-move-confirm" role="group"><b>'+escapeHtml(t('Move to fresh ground?'))+'</b><p>'+escapeHtml(warning)+'</p><div class="muster-move-buttons"><button type="button" data-water-choice="confirm-move">'+t('Confirm move')+'</button><button type="button" data-water-choice="cancel-move">'+t('Cancel')+'</button></div></div>';
}
function showMusterMoveNotice(message,failed=false){
  musterMovePrompt=null;musterMoveSite=null;musterMoveNotice=message;musterMoveFailed=failed;renderRoleMuster();
  const notice=typeof document!=='undefined'?$('musterMoveNotice'):null;if(notice){notice.focus?.({preventScroll:true});notice.scrollIntoView?.({block:'nearest'});}
}
function musterRequestedMoveReason(supply,requested){
  if(!supply||campTravelPending()||state.lastCampMoveDay===state.day)return null;
  if(requested==='voluntary')return 'voluntary';
  if((requested==='manna'||requested==='food')&&!mannaEnabled()&&supply.food===0)return 'food';
  if(requested==='wood'&&supply.wood===0){
    const wood=musterNeeds().find(need=>need.id==='wood');
    if(wood?.short>0)return 'wood';
  }
  if(requested==='water'&&supply.water===0)return 'water';
  return campRelocationReason(supply);
}
function resolveCampWaterChoice(choice,requested){
  if (state.mode !== 'roles' || state.trial) return;
  const supply = localCampSupply();
  if (!supply) return;
  if (choice === 'pray'){
    if (supply.water > 0 || supply.prayed) return;
    supply.prayed = true;
    supply.water = Math.max(12,dailyWaterNeed()*3);
    say(t('Water is provided: {n} units. Assign water crews to carry it to the camp.',{n:supply.water}));
  }else if(choice==='cancel-move'){
    musterMovePrompt=null;musterMoveSite=null;renderRoleMuster();return;
  }else if(choice==='move'){
    const reason=musterRequestedMoveReason(supply,requested);
    if(!reason){showMusterMoveNotice(t('Moving camp is not available today.'),true);return;}
    if(campMoveFailure(reason))return;
    const site=findCampSite(true,reason==='wood')||findCampSite(true,reason==='wood',true);
    if(!site){recordCampMoveFailure(reason);return;}
    musterMovePrompt=reason;musterMoveSite=site;musterMoveNotice='';musterMoveFailed=false;renderRoleMuster();
    const confirm=typeof document!=='undefined'?$(reason==='voluntary'?'musterRelocation':'roleNeeds')?.querySelector?.('[data-water-choice="confirm-move"]'):null;
    confirm?.focus({preventScroll:true});confirm?.scrollIntoView?.({block:'nearest'});return;
  }else if(choice==='confirm-move'){
    const reason=musterRequestedMoveReason(supply,musterMovePrompt);
    if(!reason||musterMovePrompt!==reason||!musterMoveSite)return;
    if(campMoveFailure(reason))return;
    const emergency=campMoveStatus().critical;
    if(!migrateCamp(musterMoveSite)){recordCampMoveFailure(reason);return;}
    state.campMoveSearchFailure=null;
    const travel=voluntaryMoveTravelDay();applyVoluntaryMoveCosts(travel,emergency);
    if(state.haltScene)state.haltScene=null;
    const fresh=localCampSupply();
    if(fresh)say(t('New site: {local} uncollected stone; {stored} gathered stone in the camp store. Moving itself grants no materials.',{local:fresh.stone,stored:state.stone||0}));
    showMusterMoveNotice(t('Camp moved to fresh ground. {water} water, {wood} wood and {stone} stone are available at the new site.',{water:fresh?.water||0,wood:fresh?.wood||0,stone:fresh?.stone||0})+' '+t(emergency?'Gather at the new site at the next available collection.':travel===state.day?'The camp travels today; no supplies are gathered.':'The camp will miss tomorrow’s collection.'));
    updateHud(true);saveGame();return;
  }else return;
  renderRoleMuster();
  updateHud(true);
  saveGame();
}
function assignMusterNeed(roleId){
  if (state.mode !== 'roles' || musterView !== 'overview') return;
  const need = musterNeeds().find(item => item.id === roleId);
  if (!need || need.met || !need.crews || (roleId==='manna' && mannaCrewLocked())) return;
  let remaining = need.crews;
  for (const tribe of TRIBES){
    if (!remaining) break;
    if (!canAssignRole(tribe.name, roleId)) continue;
    const alloc = state.tribeRoles[tribe.name];
    if (!alloc) continue;
    const available = Math.max(0, tribeCrewCap(tribe.name) - roleAllocationTotal(alloc));
    const add = Math.min(available, remaining);
    alloc[roleId] += add;
    remaining -= add;
  }
  const count = need.crews - remaining;
  if (!count) return;
  renderRoleMuster();
  // Feedback recomputed from the post-assignment state: what was placed,
  // whether the shortfall is now covered, and what to do next.
  const after = musterNeeds().find(item => item.id === roleId);
  const resolved = after && after.met;
  const cls = resolved ? 'ok' : after && after.urgent ? 'bad' : 'warn';
  const verdict = resolved
    ? t('shortfall covered — the stores now reach the target at dusk')
    : t(after.crews===1?'still {n} crew short — {note}':'still {n} crews short — {note}',{n:after.crews,note:after.note||after.text});
  const unplaced = remaining ? t(' Only {n} of {total} could be placed — free more crews in a tribe’s plan.',{n:count,total:need.crews}) : '';
  const tip = BUILD_MATERIALS.includes(roleId) && !resolved
    ? t(' Tribal contributions add to the stores at dusk — set them on each tribe’s plan.')
    : '';
  $('roleAssignmentStatus').innerHTML =
    `<span class="assign-result ${cls}"><b>${need.label}</b> · ${t(count===1?'{n} crew assigned.':'{n} crews assigned.',{n:count})} ${verdict}.${unplaced}${tip}</span>`;
  $('roleNeeds').querySelector(`[data-need-card="${roleId}"]`)?.focus();
  playSfx('click', .15);
}

function adjustRole(tribeName, roleKey, delta){
  if(!canAdjustMusterRole(tribeName,roleKey,delta))return;
  const alloc=state.tribeRoles[tribeName];
  alloc[roleKey]=(alloc[roleKey]||0)+delta;
  mobileMusterNotice='';
  renderRoleMuster();
  playSfx('click', 0.15);
}

function pasteMusterPlan(targetName, sourceName = musterCopyFrom){
  const src = state.tribeRoles[sourceName];
  const alloc = state.tribeRoles[targetName];
  if (!src || !alloc) return;
  const cap = tribeCrewCap(targetName);
  let used = 0;
  for (const role of LABOR_ROLES){
    let n = Number(src[role.id]) || 0;
    if (!canAssignRole(targetName, role.id) || (role.id==='manna' && mannaCrewLocked())) n = 0;
    const finite=musterFiniteRoleInfo(role.id);
    if(finite)n=Math.min(n,Math.max(0,finite.supply-finite.assigned+(alloc[role.id]||0)));
    n = Math.min(n, cap - used);
    alloc[role.id] = n;
    used += n;
  }
  renderRoleMuster();
  playSfx('click', 0.2);
}

function updateCampUI(){
  updateStageMenu();
  const hoard = totalHoard();
  const order = orderInfo();
  const totalSouls = totalPopulation();
  const stat=(label,value,icon,color='')=>'<span class="camp-stat"><i class="camp-stat-icon" aria-hidden="true">'+dsIcon(icon)+'</i><small>'+t(label)+'</small><b'+(color?' style="color:'+color+'"':'')+'>'+value+'</b></span>';
  $('campSummary').innerHTML =
    stat('Souls of Israel',totalSouls.toLocaleString(),'souls')+
    stat('Represented',people.length,'share')+
    stat('Flocks',totalLivestock().toLocaleString(),'flocks')+
    stat('Order',order.label,'unrest',order.color)+
    stat('Faith',Math.round(state.faith)+'%','faith')+
    stat('story.pressure',Math.round(state.calf)+'%','unrest')+
    stat('story.morale',Math.round(MannaStory.morale(state.tribeStats))+'%','goodwill')+
    stat('story.health',Math.round(MannaStory.health(state.tribeStats))+'%','wellbeing');
  /* Camp-wide stores, shown as a strip at the head of the All Tribes list. */
  const move=$('campMoveOverview');if(move){move.hidden=!!state.trial;move.innerHTML=campMoveNoticeHTML(campMoveStatus());}
  $('campStoresStrip').innerHTML =
    `<span>${foodSentence('Basket manna','Basket provisions')} <b>${state.manna}</b></span>` +
    `<span>${foodSentence('Hoarded manna','Hoarded provisions')} <b>${hoard}</b></span>` +
    `<span>${t('Rot')} <b>${state.rot}</b></span>` +
    `<span>${t('Wood')} <b>${state.wood}</b></span>` +
    `<span>${t('Stone')} <b>${state.stone}</b></span>` +
    `<span>${t('Silver')} <b>${(state.silver || 0).toLocaleString()}</b></span>` +
    `<span>${t('Wool')} <b>${state.wool || 0}</b></span>` +
    `<span>${t('Structures')} <b>${structures.length}</b></span>` +
    `<span>${t('Watch store')} <b>${(state.defenseStore.tower||0)}T · ${(state.defenseStore.sentry||0)}S</b></span>`;
  const byTribe = {};
  TRIBES.forEach(t => { byTribe[t.name] = { tribe:t, rep:0, sick:0, hoard:0, traits:{ greedy:0, lazy:0, murmurer:0, faithful:0, ordinary:0 } }; });
  for (const p of people){
    const row = byTribe[p.tribe];
    if (!row) continue;
    row.rep++;
    row.traits[p.trait] = (row.traits[p.trait] || 0) + 1;
    if (p.sick) row.sick++;
    row.hoard += p.hoard || 0;
  }
  /* The Twelve Tribes: the muster's left rail of tribes plus a detail card.
     An 'All tribes' button above the list clears the selection, as in the
     daily muster rail. */
  let campSel = state.campTribeSel;
  if (!campSel || (!byTribe[campSel] && campSel !== '__all')) campSel = state.campTribeSel = TRIBES[0].name;
  const showAll = campSel === '__all';
  const mobileTribe=$('campMobileTribe');
  if(mobileTribe){
    mobileTribe.replaceChildren(new Option(t('All tribes'),'__all'),...TRIBES.map(tr=>new Option(t(tr.name),tr.name)));
    mobileTribe.value=campSel;
  }

  $('campTribeRail').innerHTML =
    `<button class="rail-item${showAll ? ' sel' : ''}" type="button" aria-pressed="${showAll}" data-camp-tribe="__all">` +
      `<span class="rail-glyph" aria-hidden="true">${SVG(`<path d="M4 5.5h16M4 12h16M4 18.5h16" stroke="${IO}" stroke-width="2" stroke-linecap="round"/>`)}</span>` +
      `<span class="rail-name"><b>${t('All tribes')}</b><i>${t('Overview')}</i></span>` +
    `</button>` +
    TRIBES.map(tribe => {
      const st = state.tribeStats[tribe.name] || { population:tribe.population };
      const r = byTribe[tribe.name];
      const unrest = Math.round(st.unrest || 0);
      return `<button class="rail-item${tribe.name === campSel ? ' sel' : ''}" type="button" aria-pressed="${tribe.name === campSel}" data-camp-tribe="${tribe.name}">` +
        `${tribeBadge(tribe.name)}` +
        `<span class="rail-name"><b>${t(tribe.name)}</b><i>${t('{n} represented', { n: r.rep })}</i>` +
          `<i class="unrest-bar" style="--uc:${unrestColor(unrest)}"><u style="width:${unrest}%"></u></i>` +
        `</span>` +
        `<span class="rail-tag">${st.population.toLocaleString()}</span>` +
      `</button>`;
    }).join('') +
    `<div class="camp-rail-totals">${t('Souls of Israel')} <b>${totalSouls.toLocaleString()}</b><br>${t('Flocks')} <b>${totalLivestock().toLocaleString()}</b></div>`;
  /* A selected tribe has one detail card; the All tribes view exposes all
     cards in the same outer scroll area. No second list scrollbar. */
  const tentsPerTribe = {};
  for (const s of structures) if (s.kind === 'tent') tentsPerTribe[s.tribe || '—'] = (tentsPerTribe[s.tribe || '—']||0) + 1;
  for (const d of campTents) tentsPerTribe[d.tribe || '—'] = (tentsPerTribe[d.tribe || '—']||0) + 1;
  for (const d of decor) if (d.kind === 'tent') tentsPerTribe[d.tribe || '—'] = (tentsPerTribe[d.tribe || '—']||0) + 1;
  $('campAllTribes').innerHTML =
    TRIBES.filter(tribe => showAll || tribe.name === campSel).map(tribe => {
      const name = tribe.name;
      const r = byTribe[name];
      const st = state.tribeStats[name] || { population:tribe.population, livestock:0 };
      const tents = tentsPerTribe[name] || 0;
      const pens = structures.filter(s=>s.kind==='pen'&&s.tribe===name).length;
      const unrest = Math.round(st.unrest || 0);
      const traitsHtml = Object.entries(TRAITS).map(([id, tr]) =>
        `<div class="camp-trait"><i style="background:${tr.color}"></i>${t(tr.label)}<b>${r.traits[id] || 0}</b></div>`).join('');
      const storesHtml =
        `<div class="camp-store"><i style="background:#c9a45e"></i>${t('Flocks')}<b>${st.livestock.toLocaleString()}</b></div>` +
        `<div class="camp-store"><i style="background:#f2cc6b"></i>${t('Silver')}<b>${(st.silver || 0).toLocaleString()}</b></div>` +
        `<div class="camp-store"><i style="background:#e0a24a"></i>${foodSentence('Hoarded manna','Hoarded provisions')}<b>${r.hoard}</b></div>` +
        `<div class="camp-store"><i style="background:#e0584a"></i>${t('Sick')}<b>${r.sick}</b></div>` +
        `<div class="camp-store"><i style="background:#c99a5a"></i>${t('Tents')}<b>${tents}</b></div>` +
        `<div class="camp-store"><i style="background:#b9a073"></i>${t('Flock pens')}<b>${pens}</b></div>` +
        `<div class="camp-store"><i style="background:${unrestColor(unrest)}"></i>${t('story.morale')}<b style="color:${unrestColor(unrest)}">${100-unrest}%</b></div>` +
        `<div class="camp-store"><i style="background:#b9ce94"></i>${t('story.health')}<b>${Math.round(st.health ?? 100)}%</b></div>`;
      return `<div class="camp-tribe-card${name === campSel ? ' sel' : ''}" id="campCard-${name}" data-camp-card="${name}">` +
        `<div class="camp-tribe-head">${tribeBadge(name, 30)}<b>${t(name)}</b><span>${t('{n} souls', { n: st.population.toLocaleString() })}</span></div>` +
        `<div class="camp-tribe-line">${t('Represented')} <b>${r.rep}</b> · ${t('Work')} <b>${roleSummaryForTribe(name)}</b></div>` +
        `<div class="camp-tribe-actions" role="group" aria-label="${t('Manage {tribe}',{tribe:t(name)})}">` +
          `<button type="button" data-camp-action="work" ${state.trial ? 'disabled' : ''}>${t('Assign crews')}</button>` +
          (state.trial?`<button type="button" data-camp-action="build">${t("Build shelter or pen")}</button>`:"") +
        `</div>` +
        `<div class="camp-columns camp-card-cols">` +
          `<div class="camp-block"><h4>${t('People')}</h4><div class="camp-trait-list">${traitsHtml}</div></div>` +
          `<div class="camp-block"><h4>${t('Stores & Health')}</h4><div class="camp-store-list">${storesHtml}</div></div>` +
        `</div>` +
      `</div>`;
    }).join('');
  $('campMaterials').innerHTML = `<span>${t('Wood')} <b>${state.wood}</b></span><span>${t('Stone')} <b>${state.stone}</b></span><span>${t('Wool')} <b>${state.wool || 0}</b></span>`;
  $('campBuildNote').textContent = t('Pick a structure, then click clear ground near the camp. Tribes cut wood and gather stone by plan; the flocks give wool at dusk on workdays.');
  if(!state.trial)$('campBuildNote').textContent=t('Tribes pitch their own tents and flock pens. Assign crews and let the households keep materials for their projects; place defenses yourself.');
  $('campAutoBuildings').hidden=!!state.trial;
  $('campAutoBuildings').textContent=t('Camp layout: {tents} tents and {pens} flock pens. These represent the population and flocks of each tribe and are organised automatically on workdays.',{tents:Object.values(tentsPerTribe).reduce((a,b)=>a+b,0),pens:structures.filter(s=>s.kind==='pen').length});
  $('campTrialBuildTribe').hidden=!state.trial;
  $('buildButtons').querySelectorAll('[data-trial-build]').forEach(card=>card.hidden=!state.trial);
  $('campRoles').disabled = !!state.trial;
  const tribePicker = $('campBuildTribe');
  if (!tribePicker.options.length) tribePicker.replaceChildren(new Option(t('Nearest quarter'),''), ...TRIBES.map(tr => new Option(t(tr.name),tr.name)));
  $('buildButtons').querySelectorAll('button[data-build]').forEach(button => {
    const kind = button.dataset.build;
    const cost = costOf(kind);
    const missing = missingMaterials(cost,state);
    $(button.getAttribute('aria-describedby')).innerHTML = CONSTRUCTION_MATERIALS
      .filter(material => cost[material])
      .map(material => `<i class="${(state[material] || 0) >= cost[material] ? '' : 'lack'}">${cost[material]} ${t(material)}</i>`)
      .join('') +
      (missing.length ? `<i class="lack">${t('need')} ${missing.join(' '+t('and')+' ')}</i>` : '');
    button.disabled = !canAfford(kind);
    button.classList.toggle('selected', state.buildMode === kind);
  });
  const gather=$('campGranaryAssign'),status=$('campGranaryWoodStatus');
  if(gather&&status){
    const needed=!state.trial&&(state.wood||0)<costOf('granary').wood;
    gather.hidden=status.hidden=!needed;
    if(needed){
      const p=granaryWoodPlan();
      const label=p.local===0?'Review camp needs':p.covered?'Review wood crews':'Assign wood crews';gather.dataset.i18n=label;gather.textContent=t(label);
      status.textContent=p.local===0?t('No wood remains at this site. Review camp needs.'):
        t('{stock} wood in store · {target} required · {incoming} expected {when}.',{stock:p.stock,target:p.target,incoming:p.incoming,when:granaryWoodTiming(p)});
    }else status.textContent='';
  }
}

function showBuildBanner(placementIssue = ''){
  updateBuildBar();
  const banner = $('buildBanner');
  const draft=activeDefenseDraft();
  banner.classList.toggle('placement-review',!!draft);
  banner.classList.toggle('defense-armed',!!state.buildMode&&defenseDockOpen()&&['tower','sentry','repair','upgrade'].includes(state.buildMode));
  banner.classList.toggle('civic-armed',state.buildMode==='granary');
  document.body.classList.toggle('defense-draft-open',!!draft);
  if (!state.buildMode){ banner.hidden = true; return; }
  banner.hidden = false;
  const kind = state.buildMode;
  if (kind === 'granary'){
    banner.innerHTML='<div><b>'+escapeHtml(t('Placing'))+' '+escapeHtml(t(BUILD_LABELS[kind]))+'</b> · '+escapeHtml(costLabel(kind))+'</div>'+
      '<div class="granary-placement-status'+(placementIssue?' invalid':'')+'" role="status">'+escapeHtml(t(placementIssue||'Tap the highlighted clear tile or choose another clear site.'))+'</div>'+
      '<button type="button" class="defense-tool-cancel" data-defense-preview="cancel">'+escapeHtml(t('Cancel'))+'</button>';
    return;
  }
  if (kind === 'repair'){
    banner.textContent = t('Repair · select a damaged defense · Esc to cancel');
    appendDefenseToolCancel(banner);
    return;
  }
  if (kind === 'fell'){
    banner.innerHTML = t('Felling · click a standing palm · <b>+3 wood</b>, a stump remains · <b>Esc</b> to stop');
    return;
  }
  if (kind === 'rock'){
    banner.innerHTML = `${t("Collecting · click a boulder ·")} <b>${t("+3 stone")}</b> · <b>Esc</b> ${t('to stop')}`;
    return;
  }
  if(kind==='upgrade'){
    banner.textContent=t('Upgrade · click an existing defense to inspect and confirm the next level. Esc to cancel.');
    appendDefenseToolCancel(banner);
    return;
  }
  const store = state.defenseStore[kind] || 0;
  if(draft){
    const issue=defenseDraftIssue(draft);
    const moving=draft.moving||null;
    const stored=storedDefenseInfo(kind);
    const profile=defenseProfile(kind,moving?defenseProfile(moving).level:stored?.level||1);
    const range=profile.range*(moving?defenseCondition(moving):stored?.integrity??1);
    const cost=moving?t('free'):store?t('in store (free)'):costLabel(kind);
    banner.innerHTML='<div class="placement-review-copy"><div class="placement-review-head"><b>'+escapeHtml(t(BUILD_LABELS[kind]))+'</b><span>'+escapeHtml(t(moving?'Move defense':'Location preview'))+'</span></div>'+
      '<div class="placement-review-info">'+escapeHtml(t('Click or tap another tile, or drag the preview to adjust it.'))+'</div>'+
      '<div class="placement-review-meta">'+escapeHtml(t('Level {n}, {companies}, detection radius {range} m',{n:profile.level,companies:defenseCompanyLabel(profile.capacity),range:Math.round(range*10)}))+' · '+escapeHtml(cost)+'</div>'+
      (!moving&&sabbathDefenseBuildRestricted(kind,store>0)?'<small>'+escapeHtml(t('Sabbath warning: new construction brings a plague (up to 12 health points lost per tribe and 4 additional sick citizens).'))+'</small>':'')+
      '</div>'+
      '<div class="placement-review-status'+(issue?' invalid':'')+'" role="status">'+escapeHtml(issue?t(issue):t(moving?'Valid location. Moving this defense is free.':'Valid location. Nothing is spent until you confirm.'))+'</div>'+
      '<div class="placement-review-actions"><button type="button" class="primary" data-defense-preview="confirm" '+(issue?'disabled':'')+'>'+escapeHtml(t('Confirm location'))+'</button><button type="button" data-defense-preview="cancel">'+escapeHtml(t('Cancel preview'))+'</button></div>';
    return;
  }
  const beneficiary = buildForTribe && (kind === 'tent' || kind === 'pen') ? ' '+t('for {tribe}',{tribe:t(buildForTribe)}) : '';
  banner.innerHTML = `${t("Placing")} <b>${t(BUILD_LABELS[kind])}${beneficiary}</b> · ${store ? `${store} ${t("in store (free)")}` : costLabel(kind)} ${t(defenseProfile(kind)?"· choose clear ground ·":"· click near camp ·")} <b>Esc</b> ${t("to cancel")}`;
  if(campPlanningPaused())banner.innerHTML+=' · '+t('Clock paused while planning defenses');
  if(defenseProfile(kind))banner.innerHTML+=' · '+t('Select a location to preview it before confirming.');
  if(sabbathDefenseBuildRestricted(kind,store>0))banner.innerHTML += ' · '+t('Sabbath warning: new construction brings a plague (up to 12 health points lost per tribe and 4 additional sick citizens).');
  appendDefenseToolCancel(banner);
}
function appendDefenseToolCancel(banner){
  if(!banner.classList.contains('defense-armed'))return;
  const button=document.createElement('button');
  button.type='button';button.dataset.defensePreview='cancel';button.className='defense-tool-cancel';button.textContent=t('Cancel');
  banner.append(button);
}

/* The floating build & gather bar (Desert Outpost tool row). */
function toggleBuildTool(kind){
  if (state.buildMode === kind) cancelBuild();
  else startBuild(kind);
}
/* The build & gather tools are reached from the stage menu (Camp) and the
   4-8 keys; while placing, the floating banner tells Moses what to click. */
function updateBuildBar(){
  renderDefenseTools();
  updateStageMenu();
}

function costOf(kind){
  const c = BUILD_COSTS[kind] || {};
  return { wood:c.wood || 0, stone:c.stone || 0, wool:c.wool || 0 };
}

/* Standing-palm and boulder lookups for the gather tools. */
function palmAt(x,y){
  const i = Math.floor(x), j = Math.floor(y);
  return inMap(i,j) && !!palm[i][j] && !felled.has(i+","+j);
}
function rockAt(x,y){
  return rockNodes.find(n => n.stone > 0 && Math.hypot(n.x - x, n.y - y) < 0.9) || null;
}

/* Fell a standing palm: +3 wood, the tree leaves a stump until it regrows. */
function fellTree(i,j){
  if (!state.trial){say(t("Assign wood crews at muster."));return false;}
  felled.add(i+","+j);
  state.wood += 3;
  state.areaHarvest = (state.areaHarvest || 0) + 3;
  if (state.monthTracking) state.monthTracking.woodGathered += 3;
  if (state.dayTracking) state.dayTracking.wood += 3;
  spawnFlight(i+0.5, j+0.5, 'wood', 3, true);
  burst(i+0.5, j+0.5, '#c99a5a', 6);
  pops.push({ x:i+0.5, y:j+0.5, text:t('+{n} wood',{n:3}), color:'#c99a5a', t:1.1, max:1.1 });
  playSfx('click', 0.2);
  haptic(10);
  markRebuild();
  say(t('The palm comes down. +3 acacia wood; a stump remains.'));
  updateHud(true);
}

function materialCostLabel(cost){
  return CONSTRUCTION_MATERIALS.filter(material => cost[material])
    .map(material => `${cost[material]} ${t(material)}`).join(' · ') || t('free');
}
function costLabel(kind){return materialCostLabel(costOf(kind));}

function missingMaterials(cost,stock){
  return CONSTRUCTION_MATERIALS.filter(material => (stock[material] || 0) < cost[material])
    .map(material => t('{n} more {material}',{n:cost[material]-(stock[material]||0),material:t(material)}));
}

function spendMaterials(cost,stock){
  for (const material of CONSTRUCTION_MATERIALS){
    if (cost[material]) stock[material] -= cost[material];
  }
}

function canAfford(kind){
  return storedDefenseRedeployCount(kind)>0 || (!defenseProfile(kind)||remainingNewDefenseSlots(kind)>0) && !missingMaterials(costOf(kind),state).length;
}

function payFor(kind){
  if (!canAfford(kind)) return false;
  if ((state.defenseStore?.[kind] || 0) > 0){
    state.defenseStore[kind]--;
    state.defenseStoreLevels?.[kind]?.shift();
  }
  else spendMaterials(costOf(kind),state);
  return true;
}

/* Which tribal quarter does a spot belong to? Determines whose tent it is. */
function quarterTribeAt(x,y){
  const dx = x - CAMP.x, dy = y - CAMP.y;
  if (Math.hypot(dx,dy) < 2.4) return 'Levi';
  return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'Judah' : 'Joseph') : (dy >= 0 ? 'Reuben' : 'Dan');
}

// Incremental camp upgrade costs, capacity in whole 100-man companies.
const DEFENSE_LEVELS={
  sentry:[
    {range:3.5,capacity:100,strength:8,height:1,cost:{}},
    {range:4.2,capacity:200,strength:10,height:1.12,cost:{wood:4}},
    {range:5,capacity:300,strength:12,height:1.25,cost:{stone:2}},
    {range:5.8,capacity:400,strength:16,height:1.45,cost:{wood:4,stone:2}}
  ],
  tower:[
    {range:4.5,capacity:100,strength:20,height:1,cost:{wood:6}},
    {range:5.5,capacity:200,strength:30,height:1.3,cost:{wood:4}},
    {range:7,capacity:300,strength:35,height:1.65,cost:{stone:4}},
    {range:8.5,capacity:400,strength:42,height:2,cost:{wood:4,stone:4}}
  ]
};
const LEGACY_DEFENSE_LEVEL={sentry:3,tower:2};
const CAMP_DEFENSE_RANGE = {tower:5.5, sentry:5}; // compatibility only
const CAMP_DEFENSE_LIMIT=12, CAMP_DEFENSE_SPACING=2.5;
function campDefenseLimit(){return Math.min(36,Math.ceil(CAMP_DEFENSE_LIMIT*Math.sqrt(typeof campPopulationRatio==="function"?campPopulationRatio():1)));}
function defenseProfile(structureOrKind,level){
  const kind=typeof structureOrKind==='string'?structureOrKind:structureOrKind?.kind;
  const rows=DEFENSE_LEVELS[kind];
  if(!rows)return null;
  const supplied=level??(typeof structureOrKind==='object'?(structureOrKind.level??LEGACY_DEFENSE_LEVEL[kind]):1);
  const current=Math.max(1,Math.min(rows.length,Number.isInteger(supplied)?supplied:1));
  return {...rows[current-1],cost:{wood:0,stone:0,wool:0,...rows[current-1].cost},kind,level:current,maxLevel:rows.length};
}
function normalizeDefenseStructure(s){
  const kind=s?.kind==='wall'?'sentry':s?.kind;
  const def=defenseProfile({...s,kind});
  return def?{...s,kind,level:def.level}:s;
}
function normalizeDefenseStoreLevels(counts,raw){
  const out={sentry:[],tower:[]};
  for(const kind of Object.keys(out)){
    const count=Math.max(0,Math.floor(Number(counts?.[kind])||0));
    const list=Array.isArray(raw?.[kind])?raw[kind].slice(0,count):[];
    out[kind]=Array.from({length:count},(_,i)=>{
      const item=list[i];
      return {level:defenseProfile({kind,level:item?.level}).level,integrity:Number.isFinite(item?.integrity)?clamp(item.integrity,0,1):1,...(Number.isInteger(item?.repairId)?{repairId:item.repairId}:{})};
    });
  }
  return out;
}
function storedDefenseInfo(kind){
  if(!(state.defenseStore?.[kind]>0))return null;
  const item=state.defenseStoreLevels?.[kind]?.[0];
  return {level:defenseProfile({kind,level:item?.level}).level,integrity:Number.isFinite(item?.integrity)?clamp(item.integrity,0,1):1,...(Number.isInteger(item?.repairId)?{repairId:item.repairId}:{})};
}
function packCampDefense(st){
  const profile=defenseProfile(st);if(!profile)return false;
  state.defenseStore||={sentry:0,tower:0};
  state.defenseStoreLevels=normalizeDefenseStoreLevels(state.defenseStore,state.defenseStoreLevels);
  state.defenseStore[st.kind]=(state.defenseStore[st.kind]||0)+1;
  state.defenseStoreLevels[st.kind].push({level:profile.level,integrity:defenseCondition(st),...(Number.isInteger(st.repairId)?{repairId:st.repairId}:{})});
  if(st.repairId&&typeof campRepairJobs==='function'){const job=campRepairJobs().find(j=>j.id===st.repairId);if(job){job.packed=true;job.x=null;job.y=null;}}
  return true;
}
function remainingDefenseSlots(){
  const inField=typeof structures==='undefined'?0:structures.filter(st=>defenseProfile(st)).length;
  return Math.max(0,campDefenseLimit()-inField-(state.defenseStore?.tower||0)-(state.defenseStore?.sentry||0));
}
/* Every free sentry requires a confirmed Watch crew capable of forming
   a clan. Paid towers retain their resource cost and overall camp cap.
   Count deployed AND stored posts, so packing cannot generate free posts. */
function projectedWatchDuty(){
  if(!state.tribeRoles)return state.watchDuty;
  return Object.fromEntries(TRIBES.map(tr=>[tr.name,tr.name==='Levi'?0:Math.max(0,Math.min(tribeCrewCap(tr.name),Math.floor(state.tribeRoles[tr.name]?.watch||0)))]));
}
function deployedSentryCount(){return typeof structures==='undefined'?0:structures.filter(st=>st.kind==='sentry').length;}
function sentryPostCount(){return deployedSentryCount()+(state.defenseStore?.sentry||0);}
function guardCrewClanCount(name,duty=state.watchDuty){
  if(name==='Levi')return 0;
  const assigned=Math.max(0,Math.floor(duty?.[name]||0));
  const crewCap=typeof tribeCrewCap==='function'?tribeCrewCap(name):assigned;
  const clans=typeof tribeFightingMen==='function'?Math.floor(tribeFightingMen(name,'attack',duty)/100):assigned;
  return Math.min(assigned,crewCap,Math.max(0,clans));
}
function sentryPostLimit(duty=state.watchDuty){
  if(state.trial)return CAMP_DEFENSE_LIMIT;
  return (typeof TRIBES==='undefined'?[]:TRIBES).reduce((sum,tr)=>sum+guardCrewClanCount(tr.name,duty),0);
}
function defenseCrewRequirement(st){return Math.ceil((defenseProfile(st)?.capacity||0)/100);}
function deployedDefenseCrewCost(){
  return (typeof structures==='undefined'?[]:structures).reduce((n,st)=>n+defenseCrewRequirement(st),0);
}
function storedDefenseCrewCost(){
  return ['sentry','tower'].reduce((sum,kind)=>{
    const count=state.defenseStore?.[kind]||0;
    const levels=normalizeDefenseStoreLevels(state.defenseStore,state.defenseStoreLevels)[kind];
    return sum+levels.slice(0,count).reduce((n,row)=>n+defenseCrewRequirement({kind,level:row.level}),0);
  },0);
}
function remainingNewDefenseSlots(kind,duty=state.watchDuty){
  const total=remainingDefenseSlots();
  return kind==='sentry'&&!state.trial?Math.min(total,Math.max(0,sentryPostLimit(duty)-deployedDefenseCrewCost()-storedDefenseCrewCost())):total;
}
function storedDefenseRedeployCount(kind,duty=state.watchDuty){
  const stored=state.defenseStore?.[kind]||0;
  if(kind!=='sentry'||state.trial)return stored;
  let room=Math.max(0,sentryPostLimit(duty)-deployedDefenseCrewCost()),n=0;
  for(const row of normalizeDefenseStoreLevels(state.defenseStore,state.defenseStoreLevels).sentry){const need=row.level;if(need>room)break;room-=need;n++;}
  return n;
}
function newDefenseLimitIssue(kind){
  if(!defenseProfile(kind))return '';
  if((state.defenseStore?.[kind]||0)>0)return storedDefenseRedeployCount(kind)>0?'':'Sentry post limit reached. Confirm more Watch crews to add another post.';
  if(!remainingDefenseSlots())return 'Camp defense limit reached';
  if(kind==='sentry'&&!remainingNewDefenseSlots(kind))return 'Sentry post limit reached. Confirm more Watch crews to add another post.';
  return '';
}
function sentryLimitLabel(){
  return t('Defense crews needed: {used}/{limit} confirmed. Each defense level needs one Watch crew; free sentry posts require spare crews.',{used:deployedDefenseCrewCost()+storedDefenseCrewCost(),limit:sentryPostLimit()});
}
function campDefenseStaffing(duty=state.watchDuty){
  const posts=(typeof structures==='undefined'?[]:structures).filter(st=>defenseProfile(st)&&defenseCondition(st)>0);
  const map=new Map(posts.map(st=>[st,0]));
  if(typeof tribeFightingMen!=='function')return map;
  let available=state.trial?TRIBES.reduce((sum,tribe)=>sum+Math.floor(tribeFightingMen(tribe.name,'attack',duty)/100)*100,0):sentryPostLimit(duty)*100;
  // Explicitly staffed posts keep their assigned crews first. Uncommitted
  // Watch crews retain the existing fair round-robin distribution.
  const priority=posts.filter(st=>st.watchAssigned>0).sort((a,b)=>(b.watchPriority||0)-(a.watchPriority||0));
  for(const st of priority){
    const men=Math.min(available,defenseProfile(st).capacity,Math.floor(st.watchAssigned)*100);
    map.set(st,men);available-=men;
  }
  const eligible=posts;
  while(available>=100){
    let used=false;
    for(const st of eligible){
      if(available<100)break;
      if(map.get(st)+100<=defenseProfile(st).capacity){map.set(st,map.get(st)+100);available-=100;used=true;}
    }
    if(!used)break;
  }
  return map;
}
function campDefenseGarrison(duty=state.watchDuty,include=()=>true){
  const staff=campDefenseStaffing(duty);
  const available=TRIBES.map(tribe=>state.trial?(typeof tribeFightingMen==='function'?Math.floor(tribeFightingMen(tribe.name,'attack',duty)/100)*100:0):guardCrewClanCount(tribe.name,duty)*100);
  const byTribe=Object.fromEntries(TRIBES.map(tribe=>[tribe.name,0]));
  let total=0;
  for(const [post,men] of staff){
    let left=men;
    for(let i=0;i<TRIBES.length&&left>0;i++){
      const take=Math.min(left,available[i]);left-=take;available[i]-=take;
      if(include(post)){byTribe[TRIBES[i].name]+=take;total+=take;}
    }
  }
  return {byTribe,total};
}
function nextDefenseMaterialNeed(material){
  const next=(typeof structures==='undefined'?[]:structures).map(st=>defenseProfile(st)).filter(p=>p&&p.level<p.maxLevel)
    .map(p=>defenseProfile(p.kind,p.level+1).cost[material]||0);
  const repairs=(typeof structures==='undefined'?[]:structures).filter(st=>defenseProfile(st)&&defenseCondition(st)<1)
    .map(st=>defenseRepairCost(st)[material]||0);
  return Math.max(0,...next,...repairs);
}
function defenseCompanyLabel(men){
  return typeof companyHostLabel==='function'?companyHostLabel(men):t(men===100?'{n} clan':'{n} clans',{n:Math.floor(men/100)});
}
function staffedDefenseProfile(st,men){const p=defenseProfile(st);return p&&men>0?defenseProfile(st.kind,Math.min(p.level,Math.floor(men/100)||1)):null;}
function effectiveDefenseStrength(st,men){
  const profile=staffedDefenseProfile(st,men);
  if(!profile||!(men>0))return 0;
  return profile.strength*(.65+.35*clamp(men/profile.capacity,0,1))*defenseCondition(st);
}
function defensePlacementIssue(x,y,kind,ignoreIndex=-1){
  if(!defenseProfile(kind))return '';
  if(structures.some((st,i)=>i!==ignoreIndex&&defenseProfile(st)&&Math.hypot(st.x-x,st.y-y)<CAMP_DEFENSE_SPACING))return 'Leave at least 2.5 tiles between defenses.';
  return '';
}
let showCampProtection = false;

function defenseCondition(structure){
  return Number.isFinite(structure.integrity) ? clamp(structure.integrity, 0, 1) : 1;
}

function damagedDefenseAt(x,y){
  return structures.find(st => CAMP_DEFENSE_RANGE[st.kind] && defenseCondition(st) < 1 && dist(st,{x,y}) < 1.15);
}

function defenseRepairCost(st){
  const p=defenseProfile(st);if(!p)return {wood:0,stone:0,wool:0};
  return {wood:p.kind==='tower'||p.level===2?1:0,stone:p.level>=3?1:0,wool:0};
}
function repairCampDefense(x,y){
  const st = damagedDefenseAt(x,y);
  if (!st){ say(t('Select a damaged sentry post or watchtower.')); return; }
  if(!state.trial&&typeof prioritizeCampRepair==='function'){prioritizeCampRepair(st);cancelBuild();renderDefenseTools();return;}
  const cost=defenseRepairCost(st);
  if(missingMaterials(cost,state).length){say(t('Repair needs {cost}.',{cost:materialCostLabel(cost)}));return;}
  spendMaterials(cost,state);
  delete st.integrity;
  say(`${t(BUILD_LABELS[st.kind])} ${t("repaired.")}`);
  playSfx('click', .18);
  if (!structures.some(piece => CAMP_DEFENSE_RANGE[piece.kind] && defenseCondition(piece) < 1)) cancelBuild();
  else updateHud(true);
  renderDefenseTools();
  saveGame();
}

function defenseAt(x,y){
  return structures.find(st=>defenseProfile(st)&&Math.hypot(st.x-x,st.y-y)<1.15);
}
function extraUpgradeWatchCrews(){return state.trial?0:Math.max(0,deployedDefenseCrewCost()+storedDefenseCrewCost()+1-sentryPostLimit());}
function defenseUpgradeOptions(stock=state){
  return structures.flatMap(st=>{
    const p=defenseProfile(st);
    if(!p||p.level>=p.maxLevel)return [];
    const next=defenseProfile(st.kind,p.level+1);
    const missing=missingMaterials(next.cost,stock);
    if(extraUpgradeWatchCrews())missing.push(t('{n} more Watch crews',{n:extraUpgradeWatchCrews()}));
    const shortage=CONSTRUCTION_MATERIALS.reduce((sum,k)=>sum+Math.max(0,(next.cost[k]||0)-(stock[k]||0)),0);
    return [{st,next,missing,shortage}];
  });
}
function defenseUpgradeStatus(stock=state){
  const options=defenseUpgradeOptions(stock),affordable=options.filter(o=>!o.missing.length);
  if(!options.length)return {enabled:false,message:t('No defenses can upgrade')};
  if(affordable.length)return {enabled:true,message:t('{n} of {total} upgrades affordable. Select a defense to review its cost.',{n:affordable.length,total:options.length})};
  const nearest=[...options].sort((a,b)=>a.shortage-b.shortage)[0];
  return {enabled:false,message:t('No upgrades affordable. {name} needs {list}.',{name:t(BUILD_LABELS[nearest.st.kind]),list:nearest.missing.join(' '+t('and')+' ')})};
}
function upgradeCampDefense(x,y){
  const st=defenseAt(x,y);
  if(!st){say(t('Select an existing watchtower or sentry post to upgrade.'));return false;}
  const from=defenseProfile(st);
  if(from.level>=from.maxLevel){say(t('This defense is already at its highest level.'));return false;}
  const to=defenseProfile(st.kind,from.level+1);
  const missing=missingMaterials(to.cost,state);
  if(extraUpgradeWatchCrews())missing.push(t('{n} more Watch crews',{n:extraUpgradeWatchCrews()}));
  if(missing.length){
    say(t('Upgrade needs {list}.',{list:missing.join(' '+t('and')+' ')}));
    if(typeof document!=='undefined'&&defenseDockOpen())selectPlacedDefense(st);
    return false;
  }
  const sabbathViolation=sabbathDefenseBuildRestricted(st.kind,false);
  const message=t('Upgrade {name} from level {from} to {to}? Cost: {cost}. Capacity: {companies}; detection range {range} tiles. Confirm upgrade?',{name:t(BUILD_LABELS[st.kind]),from:from.level,to:to.level,cost:materialCostLabel(to.cost),companies:defenseCompanyLabel(to.capacity),range:to.range})+
    ' '+t('Currently staffed: {staffed} / capacity {capacity}.',{staffed:defenseCompanyLabel(campDefenseStaffing().get(st)||0),capacity:defenseCompanyLabel(from.capacity)})+
    (sabbathViolation?' '+t('Sabbath warning: new construction brings a plague (up to 12 health points lost per tribe and 4 additional sick citizens).'):'');
  if(!window.confirm(message)){say(t('Upgrade cancelled; no materials spent.'));return false;}
  spendMaterials(to.cost,state);
  st.level=to.level; // do not heal damaged structures for free
  markRebuild();
  say(t('{name} upgraded to level {n}. Capacity: {companies}; range: {range} tiles.',{name:t(BUILD_LABELS[st.kind]),n:to.level,companies:defenseCompanyLabel(to.capacity),range:to.range}));
  if(sabbathViolation)applySabbathPlague();
  playSfx('click',.25);
  updateHud(true);renderDefenseTools();saveGame();
  return true;
}
function campPlanningPaused(){
  return !!(state.layoutEdit || ['tower','sentry','repair','upgrade'].includes(state.buildMode) || defenseDockOpen());
}
function haltForCampPlanning(){
  state.keys={};
  state.player.tx=null;state.player.ty=null;state.player.moving=false;
}
function defenseDockOpen(){
  return $('defendOverlay')?.classList.contains('open');
}

function sabbathDefenseBuildRestricted(kind,fromStore=(state.defenseStore?.[kind]||0)>0){
  return !state.trial && state.day%7===0 && musterDayInfo().sabbath && !fromStore && (kind==='tower'||kind==='sentry');
}
function confirmSabbathDefenseBuild(kind,fromStore){
  return !sabbathDefenseBuildRestricted(kind,fromStore) || window.confirm(t('This is the Sabbath. Building a new defense now brings a simulated plague: up to 12 health points lost per tribe and up to 4 additional camp citizens sick. Wait until tomorrow, or build now?'));
}
function selectedPlacedDefense(){
  const st=state.defenseSelection;
  return st&&structures.includes(st)&&defenseProfile(st)?st:null;
}
function selectPlacedDefense(st){
  if(state.mode!=='playing'||!structures.includes(st)||!defenseProfile(st))return false;
  if(!defenseDockOpen())openDefendMenu(false);
  cancelBuild();
  state.defenseSelection=st;defenseFolded=false;
  state.clickMode='pan';
  renderDefenseTools();
  $('defendOverlay').querySelector('.panel-body').scrollTop=0;
  return true;
}
function clearPlacedDefense(){
  state.defenseSelection=null;
  renderDefenseTools();
}
function moveRecentDefense(st){
  if(!st||st!==state.recentDefense||!structures.includes(st))return false;
  state.buildMode=st.kind;state.clickMode='build';
  state.defenseDraft={kind:st.kind,x:st.x,y:st.y,moving:st};
  haltForCampPlanning();showBuildBanner();updateHud(true);
  return true;
}
function defenseCrewPool(){
  const used=[...campDefenseStaffing().values()].reduce((n,v)=>n+v/100,0);
  const reserve=Math.max(0,sentryPostLimit()-used);
  const unassigned=state.trial?0:TRIBES.reduce((n,tr)=>n+Math.max(0,tribeCrewCap(tr.name)-roleAllocationTotal(state.tribeRoles?.[tr.name]||{})),0);
  return {reserve,unassigned};
}
function selectedDefenseCrewPlan(st){
  const pool=defenseCrewPool(),need=Math.max(0,defenseCrewRequirement(st)-Math.floor((campDefenseStaffing().get(st)||0)/100));
  const duty={...(state.watchDuty||{})},roles=Object.fromEntries(TRIBES.map(tr=>[tr.name,{...state.tribeRoles?.[tr.name]}]));
  let available=Math.min(need,pool.reserve),added=0;
  if(!state.trial&&state.roleDay===state.day&&state.tribeRoles&&defenseCondition(st)>0){
    // Only previously idle crews are eligible; never silently cancel gathering,
    // Camp care, or assignments at another post.
    for(const tr of TRIBES){
      const name=tr.name,role=roles[name];
      if(name==='Levi'||!canAssignRole(name,'watch'))continue;
      while(available<need&&roleAllocationTotal(role)<tribeCrewCap(name)){
        const old=guardCrewClanCount(name,duty),next={...duty,[name]:(duty[name]||0)+1};
        if(guardCrewClanCount(name,next)<=old)break;
        duty[name]=next[name];role.watch=(role.watch||0)+1;available++;added++;
      }
      if(available>=need)break;
    }
  }
  return {...pool,need,available,added,duty,roles};
}
function assignSelectedDefenseCrews(st){
  if(state.mode!=='playing'||state.trial||!selectedPlacedDefense()||st!==selectedPlacedDefense()||defenseCondition(st)<=0)return false;
  const plan=selectedDefenseCrewPlan(st);
  if(!plan.available)return false;
  const staffed=Math.floor((campDefenseStaffing().get(st)||0)/100);
  // The reserved count represents exactly the crews committed to this post,
  // not extra imaginary troops. The battle and coverage use the same pool.
  st.watchAssigned=staffed+plan.available;
  st.watchPriority=Math.max(0,...structures.map(s=>s.watchPriority||0))+1;
  if(plan.added){state.tribeRoles=plan.roles;state.watchDuty=plan.duty;}
  say(t('{n} Watch crews assigned to this defense.',{n:plan.available}));
  renderDefenseTools();updateHud(true);saveGame();return true;
}
function reviewDefenseCrews(){
  closeDefendMenu();openDailyRoles(true);
  if(state.mode==='roles')musterOpenRoleAssignments('watch');
}
function selectedDefenseAction(action){
  const st=selectedPlacedDefense();if(!st)return;
  if(action==='back'){clearPlacedDefense();return;}
  if(action==='assign-watch'){assignSelectedDefenseCrews(st);return;}
  if(action==='review-watch'){reviewDefenseCrews();return;}
  if(action==='upgrade'){upgradeCampDefense(st.x,st.y);return;}
  if(action==='repair'){repairCampDefense(st.x,st.y);return;}
  if(action==='move')moveRecentDefense(st);
}
let defenseTab='add',defenseFolded=false;
function syncDefenseDock(){
  const selected=!!selectedPlacedDefense();
  $('defendTabs').hidden=selected||defenseFolded;
  $('defendBody').hidden=defenseFolded;
  $('defendTools').hidden=selected||defenseTab==='overview';
  $('defendOverview').hidden=selected||defenseTab!=='overview';
  $('defendAdd').hidden=defenseTab!=='add';
  $('defendControls').hidden=defenseTab!=='controls';
  for(const tab of $('defendTabs').querySelectorAll('[data-defense-tab]')){
    const active=tab.dataset.defenseTab===defenseTab;
    tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
  }
  const fold=$('defendFold'),key=defenseFolded?'Show tools':'Hide tools';
  fold.setAttribute('aria-expanded',String(!defenseFolded));
  fold.dataset.i18nTitle=key;fold.dataset.i18nAria=key;fold.title=t(key);fold.setAttribute('aria-label',t(key));
}
function selectDefenseTab(tab,focus=false){
  if(!['add','controls','overview'].includes(tab))return;
  defenseTab=tab;defenseFolded=false;state.defenseSelection=null;
  syncDefenseDock();$('defendBody').scrollTop=0;
  if(focus)$('defendTabs').querySelector('[data-defense-tab="'+tab+'"]').focus();
}
function toggleDefenseFold(){defenseFolded=!defenseFolded;syncDefenseDock();}
function renderSelectedDefense(){
  const box=$('defenseSelected'),st=selectedPlacedDefense();
  if(!box)return;
  box.hidden=!st;
  syncDefenseDock();
  if(!st)return;
  const p=defenseProfile(st),integrity=defenseCondition(st),men=campDefenseStaffing().get(st)||0;
  const crewPlan=state.trial?null:selectedDefenseCrewPlan(st);
  const next=p.level<p.maxLevel?defenseProfile(st.kind,p.level+1):null;
  const upgradeCost=next?materialCostLabel(next.cost):'';
  const upgradeMissing=next?missingMaterials(next.cost,state):[];
  if(next&&extraUpgradeWatchCrews())upgradeMissing.push(t('{n} more Watch crews',{n:extraUpgradeWatchCrews()}));
  const repairs=integrity<1,repairCost=repairs?materialCostLabel(defenseRepairCost(st)):'';
  const range=Math.round((staffedDefenseProfile(st,men)?.range||p.range)*integrity*10),capacity=defenseCompanyLabel(p.capacity);
  box.innerHTML='<h3>'+escapeHtml(t(BUILD_LABELS[st.kind]))+'</h3>'+
    '<div class="defense-selected-metrics"><div><small>'+escapeHtml(t('Level'))+'</small><b>'+p.level+' / '+p.maxLevel+'</b></div>'+
    '<div><small>'+escapeHtml(t('Detection radius'))+'</small><b>'+range+' m</b></div>'+
    '<div><small>'+escapeHtml(t('Condition'))+'</small><b>'+Math.round(integrity*100)+'%</b></div>'+
    '<div><small>'+escapeHtml(t('Staffed'))+'</small><b>'+escapeHtml(defenseCompanyLabel(men))+'</b></div></div>'+
    '<p>'+escapeHtml(t('Capacity: {companies}',{companies:capacity}))+'</p>'+
    (!state.trial?'<p>'+escapeHtml(t('Watch crews required at this level: {n}',{n:defenseCrewRequirement(st)}))+'</p>':'')+
    (st.kind==='sentry'&&!state.trial?'<p>'+escapeHtml(t('Sentry posts: {n} · defense crews needed: {used}/{limit}',{n:sentryPostCount(),used:deployedDefenseCrewCost()+storedDefenseCrewCost(),limit:sentryPostLimit()}))+'</p>':'')+
    (!men?'<p class="defense-selected-warning">'+escapeHtml(t('Unstaffed defenses provide no active protection.'))+'</p>':'')+
    '<div class="defense-selected-actions">'+
    (crewPlan?'<div class="defense-crew-pool"><b>'+escapeHtml(t('Available crews'))+'</b><div><span>'+escapeHtml(t('Unassigned crews'))+'</span><strong>'+crewPlan.unassigned+'</strong></div><div><span>'+escapeHtml(t('Watch reserves'))+'</span><strong>'+crewPlan.reserve+'</strong></div></div>':'')+
    (crewPlan?.need>0?'<button type="button" class="defense-staff-action" data-defense-piece="assign-watch" '+(!crewPlan.available?'disabled':'')+'>'+escapeHtml(t(crewPlan.available===1?'Assign 1 Watch crew':'Assign {n} Watch crews',{n:crewPlan.available||crewPlan.need}))+'<small>'+escapeHtml(t('{n} more Watch crews needed',{n:crewPlan.need}))+'</small></button><button type="button" data-defense-piece="review-watch">'+escapeHtml(t('Review crew assignments'))+'</button>':'')+
    (next?'<button type="button" data-defense-piece="upgrade" '+(upgradeMissing.length?'disabled':'')+'>'+escapeHtml(t('Upgrade to level {n}',{n:next.level}))+'<small>'+escapeHtml(upgradeCost+' · '+t('Watch crews required at this level: {n}',{n:next.level})+' · '+t('Detection radius')+' '+Math.round(next.range*integrity*10)+' m')+'</small></button>':'<p>'+escapeHtml(t('This defense is already at its highest level.'))+'</p>')+
    (upgradeMissing.length?'<p class="defense-selected-warning" role="status">'+escapeHtml(t('Upgrade needs {list}.',{list:upgradeMissing.join(' '+t('and')+' ')}))+'</p>':'')+
    (repairs?'<button type="button" data-defense-piece="repair" '+(state.trial&&missingMaterials(defenseRepairCost(st),state).length?'disabled':'')+'>'+escapeHtml(t(state.trial?'Repair':'Prioritise repair'))+'<small>'+escapeHtml(repairCost)+'</small></button>':'')+
    (state.recentDefense===st?'<button type="button" data-defense-piece="move">'+escapeHtml(t('Move defense'))+'<small>'+escapeHtml(t('Free during this planning session'))+'</small></button>':'')+
    '<button type="button" data-defense-piece="back">'+escapeHtml(t('All defense tools'))+'</button></div>';
}

function renderDefenseTools(){
  if (!defenseDockOpen()) return;
  renderSelectedDefense();
  const cover = coverageSummary();
  const damaged = structures.filter(st => CAMP_DEFENSE_RANGE[st.kind] && defenseCondition(st) < 1).length;
  if($('defendRaidReport'))$('defendRaidReport').hidden=!state.lastRaidReceipt;
  const watchStatus=$('defendWatchStatus'),quick=$('defendQuickStats');
  if(watchStatus){const pool=defenseCrewPool();watchStatus.textContent=' · '+t('Watch: {n}',{n:sentryPostLimit()})+(!state.trial?' · '+t('Free crews: {n}',{n:pool.unassigned}):'');}
  if(quick){
    const stat=(label,value)=>'<div><small>'+escapeHtml(t(label))+'</small><b>'+escapeHtml(String(value))+'</b></div>';
    quick.innerHTML=stat('Covered approaches',cover.covered.length+'/'+(cover.totalApproaches||4))+
      stat('Staffed',defenseCompanyLabel(cover.staffed||0))+
      stat('Watchtower',cover.towers)+stat('Sentry post',cover.sentries)+stat('Damaged defenses',damaged)+stat('Wood',state.wood);
  }
  const damageSummary=$('defendDamageSummary');
  if(damageSummary&&typeof campDamageMarkers==='function'){
    const markers=campDamageMarkers(),counts={destroyed:0,damaged:0,burning:0};
    for(const marker of markers)counts[marker.kind in counts?marker.kind:'damaged']++;
    damageSummary.hidden=!markers.length&&!state.inspectRaidDamage;
    const damageRow=(kind,symbol,label)=>'<div class="defend-damage-row '+kind+'"><i aria-hidden="true">'+symbol+'</i><span>'+escapeHtml(t(label))+'</span><b>'+counts[kind]+'</b></div>';
    damageSummary.innerHTML='<h3>'+escapeHtml(t('Camp damage'))+'</h3>'+
      (markers.length?damageRow('destroyed','×','Destroyed')+damageRow('damaged','◆','Damaged')+
        (counts.burning?damageRow('burning','!','Burning'):''):
        '<p>'+escapeHtml(t('No outstanding damage'))+'</p>')+
      (markers.length?'<small>'+escapeHtml(t('Nearby sites are grouped on the map.'))+'</small>':'');
  }
  $('defendSummary').textContent = `${t("Protection covers")} ${cover.covered.length} ${t("of {n} approaches.",{n:cover.totalApproaches||4})} ` +
    (cover.weak[0] === 'none' ? t('All approaches covered.') : `${t("Open approaches:")} ${cover.weak.join(', ')}.`) +
    ` ${t("Deployed:")} ${cover.towers} ${t("watchtowers and")} ${cover.sentries} ${t("sentry posts.")} ` +
    `${t("In store:")} ${state.wood} ${t('wood')}, ${state.stone} ${t('stone')}, ${state.wool || 0} ${t('wool')}. ${t('Emergency defense:')} ${companyHostLabel(musterPoolTotal())}.`;
  $('defendSummary').textContent+=' '+t('Staffed: {staffed} / capacity {capacity} from Watch duty. Unstaffed defenses provide no active protection.',{staffed:defenseCompanyLabel(cover.staffed||0),capacity:defenseCompanyLabel(cover.capacity||0)})+' '+t('{n} new defenses fit within the camp limit.',{n:remainingDefenseSlots()})+' '+t('Watch clans staff each post in placement order, one clan each before adding another. Gray rings indicate unstaffed defenses.')+(state.trial?'':' '+sentryLimitLabel());
  if(typeof campRepairStatusText==='function'&&campRepairStatus().count)$('defendSummary').textContent+=' '+campRepairStatusText();
  const tools = $('defendTools');
  // Tents and flock pens are managed by the tribes. The player plans defenses here.
  for (const [kind,id] of [['tower','defendTowerNote'],['sentry','defendSentryNote']]){
    const stored = state.defenseStore[kind] || 0;
    const button = tools.querySelector(`[data-defense-tool="${kind}"]`);
    button.querySelector('.defend-tool-head > span').textContent = stored ? t('Set out {name}',{name:t(BUILD_LABELS[kind])}) : t(BUILD_LABELS[kind]);
    button.disabled = !canAfford(kind);
    const cost = costOf(kind),missing=missingMaterials(cost,state),limit=newDefenseLimitIssue(kind);
    const p=defenseProfile(kind,storedDefenseInfo(kind)?.level||1);
    const range=Math.round(p.range*(storedDefenseInfo(kind)?.integrity??1)*10);
    const price=stored?t('In store · free'):costLabel(kind);
    const reason=limit?(limit.startsWith('Sentry post limit reached')?t('Assign more Watch crews'):t(limit)):missing.length&&!stored?t('Need {list}',{list:missing.join(' '+t('and')+' ')}):'';
    const sabbath=sabbathDefenseBuildRestricted(kind,stored>0);
    $(id).textContent=price+' · '+(reason||range+' m')+(sabbath?' · '+t('Sabbath warning'):'');
    button.title=[price,limit?t(limit):reason,t('Level {n}, {companies}, detection radius {range} m',{n:p.level,companies:defenseCompanyLabel(p.capacity),range}),sabbath?t('Sabbath warning: new construction brings a plague (up to 12 health points lost per tribe and 4 additional sick citizens).'):t('Ready; paid only when confirmed')].filter(Boolean).join(' · ');
  }
  const upgrade=defenseUpgradeStatus();
  tools.querySelector('[data-defense-tool="upgrade"]').disabled=!upgrade.enabled;
  $('defendUpgradeNote').textContent=upgrade.enabled?t('Select a defense to upgrade.'):upgrade.message;
  tools.querySelector('[data-defense-tool="upgrade"]').title=upgrade.message;
  const repairable=structures.some(st=>defenseProfile(st)&&defenseCondition(st)<1&&(!state.trial||!missingMaterials(defenseRepairCost(st),state).length));
  tools.querySelector('[data-defense-tool="repair"]').disabled = !repairable;
  $('defendRepairNote').textContent = damaged
    ? t('{n} damaged',{n:damaged})+(repairable?'':' · '+t('Need collected repair materials'))
    : t('No damaged defenses');
  const protection = tools.querySelector('[data-defense-tool="protection"]');
  protection.setAttribute('aria-pressed', String(showCampProtection));
  $('defenseCoverageLegend').hidden=!showCampProtection;
  protection.querySelector('.defend-tool-head > span').textContent = showCampProtection ? t('Dim protection') : t('Highlight protection');
  protection.querySelector(':scope > span').textContent = t('Show effective protection ranges.');
  for (const button of tools.querySelectorAll('button[data-defense-tool]:not([data-defense-tool="watch"]):not([data-defense-tool="protection"])')){
    button.setAttribute('aria-pressed', String(button.dataset.defenseTool === state.buildMode));
  }
}

function openDefendMenu(focusCamp=true){
  if (state.mode !== 'playing') return;
  state.tutorialWatchSeen=true;
  if (state.layoutEdit) closeLayoutEditor();
  cancelBuild();
  defenseTab='add';defenseFolded=false;
  $('defendOverlay').classList.add('open');
  haltForCampPlanning();
  state.clickMode='pan';
  updateHud(true);
  if(focusCamp){camX = CAMP.x-state.player.x;camY = CAMP.y-state.player.y;}
  renderDefenseTools();
  updateStageMenu();
}

function closeDefendMenu(){
  if (!defenseDockOpen()) return;
  $('defendOverlay').classList.remove('open');
  state.inspectRaidDamage=false;
  state.defenseSelection=null;state.recentDefense=null;
  if (state.buildMode || state.clickMode === 'pan') cancelBuild();
  else updateStageMenu();
  updateHud(true);
}

function selectDefenseTool(tool){
  if (state.mode !== 'playing' || !defenseDockOpen()) return;
  state.defenseSelection=null;
  if (tool === 'watch'){ cancelBuild();openSetWatch(); return; }
  if (tool === 'protection'){
    if(state.buildMode)cancelBuild();
    showCampProtection = !showCampProtection;
    if (showCampProtection) say(t('Protection ranges: blue for staffed watchtowers, gold for staffed sentry posts, orange for damaged defenses and gray for unstaffed defenses.'));
    else if (!state.buildMode) state.clickMode = 'pan';
  }
  if(tool==='upgrade'){const status=defenseUpgradeStatus();if(!status.enabled){say(status.message);cancelBuild();renderDefenseTools();return;}}
  if (tool === 'repair'||tool==='upgrade'){
    state.defenseDraft=null;
    state.buildMode = tool;
    state.clickMode = 'build';
    showBuildBanner();
  }
  if (['tower','sentry'].includes(tool)) startBuild(tool);
  if (tool !== 'protection' || showCampProtection){
    camX = CAMP.x-state.player.x; camY = CAMP.y-state.player.y;
    if (state.clickMode === 'walk') state.clickMode = 'pan';
  }
  renderDefenseTools();
  updateStageMenu();
}

let buildForTribe = null;

function startBuild(kind, tribe = null){
  if(!state.trial && ['tent','pen'].includes(kind)){
    say(t('Tribes organise tents and flock pens automatically.'));return;
  }
  if (!state.trial && (kind === "fell" || kind === "rock")) {
    say(t(kind === "fell" ? "Assign wood crews at muster." : "Assign stone crews at muster."));
    return;
  }
  if (state.layoutEdit) closeLayoutEditor();
  if (!BUILD_COSTS[kind]) return;
  if (!canAfford(kind)){
    if(state.buildMode)cancelBuild(); // never leave the previous tool armed after an unavailable selection
    const issue=newDefenseLimitIssue(kind);if(issue){say(t(issue));return;}
    say(`${t(BUILD_LABELS[kind])} ${t("needs")} ${missingMaterials(costOf(kind),state).join(' '+t('and')+' ')}.`);
    return;
  }
  buildForTribe = TRIBES.some(t => t.name === tribe) ? tribe : null;
  state.defenseSelection=null;state.defenseDraft=null;
  state.buildMode = kind;
  state.clickMode = 'build';
  if(campPlanningPaused())haltForCampPlanning();
  closeCamp();
  if(kind==='granary'&&typeof nearestPlacementGround==='function'){
    // Show the player a known, affordable, dry pitch rather than an
    // arbitrary tile at Moses' current (possibly distant) position.
    const spot=nearestPlacementGround(CAMP.x,CAMP.y,.65,(x,y)=>!structurePlacementIssue(x,y,kind),campCivicPlacementRadius());
    if(!spot){
      cancelBuild();say(t('No clear site for a grain store near this camp.'));return;
    }
    state.mouseWorld=spot;
    camX=spot.x-state.player.x;camY=spot.y-state.player.y;
    if(typeof zoomT3!=='undefined')zoomT3=.85;
  }
  showBuildBanner();
  updateBuildBar();
  updateHud(true);
}

function cancelBuild(){
  state.defenseDraft=null;
  state.buildMode = null;
  state.clickMode = defenseDockOpen()?'pan':'walk';
  state.mouseWorld = null;
  showBuildBanner();
  updateBuildBar();
  updateHud(true);
}

/* A draft is deliberately not a structure. It does not use resources,
   claim a tile, attract raiders, staff a company, alter a goal or enter a save. */
function activeDefenseDraft(){
  const d=state.defenseDraft;
  return state.mode==='playing' && d && d.kind===state.buildMode && ['sentry','tower'].includes(d.kind)?d:null;
}
// Civic placements follow the same expanding camp footprint as the
// tribal pitches. Keep a small margin for a clear store beside the tents.
function campCivicPlacementRadius(){
  return !state.trial&&typeof campAutoPlacementRadius==='function'?Math.max(CAMP_RADIUS,campAutoPlacementRadius()+2):CAMP_RADIUS;
}
function granaryGridIssue(x,y,ignoreIndex=-1){
  const cx=Math.round(x),cy=Math.round(y);
  // The packed grid uses level-zero ground for civic structures and
  // reserves the assembly/sanctuary even while it is walkable.
  if(typeof ter!=='undefined'&&ter[cx]?.[cy]!==0)return 'You cannot build on rock or water.';
  const original=structures[ignoreIndex],same=original&&Math.round(original.x)===cx&&Math.round(original.y)===cy;
  if(typeof kind!=='undefined'&&kind[cx]?.[cy]&&!same)return 'Something already stands there.';
  return '';
}
function structurePlacementIssue(x,y,kind,ignoreIndex=-1){
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<1||y<1||x>N-2||y>N-2)return 'Choose a tile in the playable wilderness.';
  if(!defenseProfile(kind)&&Math.hypot(x-CAMP.x,y-CAMP.y)>campCivicPlacementRadius())return 'Build closer to the camp.';
  if(Math.hypot(x-CAMP.x,y-CAMP.y)<TABERNACLE_RADIUS+.8)return sanctuaryReady()?'The Tabernacle court is sacred ground — build no shelter there.':'Keep the central assembly site clear — build no shelter there.';
  const issue=defensePlacementIssue(x,y,kind,ignoreIndex);if(issue)return issue;
  const original=structures[ignoreIndex],sameTile=original&&Math.round(original.x)===Math.round(x)&&Math.round(original.y)===Math.round(y);
  if(!placementGroundSafe(Math.round(x),Math.round(y),.65)||(!sameTile&&blocked(x,y)))return 'You cannot build on rock or water.';
  if(sinaiG[Math.floor(x)]?.[Math.floor(y)])return 'The mountain of God is sacred ground — build no shelter there.';
  if(kind==='granary'){const gridIssue=granaryGridIssue(x,y,ignoreIndex);if(gridIssue)return gridIssue;}
  if(structures.some((s,i)=>i!==ignoreIndex&&Math.hypot(s.x-x,s.y-y)<1))return 'Something already stands there.';
  if(typeof campRepairReservedSites==='function'&&campRepairReservedSites().some(s=>Math.hypot(s.x-x,s.y-y)<1))return 'Reserve this ruined site for Camp repairs.';
  if(campTents.some(s=>Math.hypot(s.x-x,s.y-y)<.9))return 'A tent already stands there.';
  if([...decor,...woodNodes,...rockNodes].some(s=>Math.hypot(s.x-x,s.y-y)<1))return 'Something already stands there.';
  return '';
}
function defenseDraftIssue(d){
  if(d.moving){
    const idx=structures.indexOf(d.moving);
    if(idx<0||state.recentDefense!==d.moving)return 'Only a newly placed defense can be moved during this planning session.';
    return structurePlacementIssue(d.x,d.y,d.kind,idx);
  }
  if(!canAfford(d.kind))return newDefenseLimitIssue(d.kind)||'Not enough materials or defense slots.';
  return structurePlacementIssue(d.x,d.y,d.kind);
}
function stageDefensePlacement(x,y){
  if(state.mode!=='playing'||!['sentry','tower'].includes(state.buildMode)||!Number.isFinite(x)||!Number.isFinite(y))return false;
  // Use the tile centre that the existing grid renderer will claim.
  const old=activeDefenseDraft();
  const spot={kind:state.buildMode,x:Math.round(x),y:Math.round(y),...(old?.moving?{moving:old.moving}:{})};
  if(old&&old.x===spot.x&&old.y===spot.y)return true;
  state.defenseDraft=spot;
  showBuildBanner();
  return true;
}
function confirmDefensePlacement(){
  const d=activeDefenseDraft();
  if(!d)return false;
  const issue=defenseDraftIssue(d);
  if(issue){say(t(issue));showBuildBanner();return false;}
  // placeStructure repeats the validation and performs existing material,
  // stored-level, Sabbath and save handling. Clear before it renders again.
  state.defenseDraft=null;
  if(d.moving){
    d.moving.x=d.x;d.moving.y=d.y;
    state.defenseSelection=d.moving;
    cancelBuild();markRebuild();saveGame();
    say(t('Defense moved. No materials spent.'));
    return true;
  }
  const before=structures.length;
  placeStructure(d.x,d.y);
  if(structures.length<=before)return false;
  state.recentDefense=structures.at(-1);
  if(!defenseDockOpen()&&typeof document!=='undefined')openDefendMenu(false);
  state.defenseSelection=state.recentDefense;
  cancelBuild();renderDefenseTools();
  return true;
}

function placeStructure(x,y){
  const kind = state.buildMode;
  if (!kind) return false;
  if(!state.trial&&['tent','pen'].includes(kind)){say(t('Tribes organise tents and flock pens automatically.'));cancelBuild();return true;}
  if (!state.trial && (kind === "fell" || kind === "rock")){
    say(t(kind === "fell" ? "Assign wood crews at muster." : "Assign stone crews at muster."));
    cancelBuild();return true;
  }
  if (kind === 'repair'){ repairCampDefense(x,y); return true; }
  if (kind === 'upgrade'){ upgradeCampDefense(x,y); return true; }
  if (kind === 'fell'){
    const i = Math.floor(x), j = Math.floor(y);
    if (!inMap(i,j) || !palm[i][j] || felled.has(i+","+j)){ say(t('Click a standing palm to fell it.')); return true; }
    fellTree(i, j);
    return true;
  }
  if (kind === 'rock'){
    const node = rockNodes.find(n => Math.hypot(n.x - x, n.y - y) < 0.9);
    if (!node){ say(t('Click a boulder to collect stone.')); return true; }
    if (node.stone <= 0){ say(t('That boulder is spent.')); return true; }
    gatherStone(node);
    return true;
  }
  if (!canAfford(kind)){
    say(newDefenseLimitIssue(kind)?t(newDefenseLimitIssue(kind)):`${t(BUILD_LABELS[kind])} ${t("needs")} ${missingMaterials(costOf(kind),state).join(' '+t('and')+' ')}.`);
    cancelBuild();
    return true;
  }
  // Grain store previews and placement must validate exactly the same
  // snapped tile; a tap on the edge must not disagree with its highlight.
  if(kind==='granary'&&Number.isFinite(x)&&Number.isFinite(y)){x=Math.round(x);y=Math.round(y);state.mouseWorld={x,y};}
  const placementIssue=structurePlacementIssue(x,y,kind);
  if(placementIssue){say(t(placementIssue));if(kind==='granary')showBuildBanner(placementIssue);return true;}

  const storedInfo=storedDefenseInfo(kind);
  const fromStore=!!storedInfo;
  const sabbathViolation=sabbathDefenseBuildRestricted(kind,fromStore);
  // Check only a valid and affordable NEW placement; cancelling must leave
  // the existing resources, buildings and health untouched.
  if(!confirmSabbathDefenseBuild(kind,fromStore)){
    say(t('Building cancelled. No materials spent and no plague caused.'));
    cancelBuild();
    return true;
  }
  if (!payFor(kind)) return true;
  const tribe = kind === 'tent' || kind === 'pen' ? buildForTribe || quarterTribeAt(x,y) : undefined;
  const profile=defenseProfile(kind,storedInfo?.level||1);
  structures.push({ kind, x, y, s: kind === 'tent' ? 1.05 : 1, tribe,
    ...(profile?{level:profile.level,integrity:storedInfo?.integrity??1,...(storedInfo?.repairId?{repairId:storedInfo.repairId}:{})}:{}) });
  if(storedInfo?.repairId&&typeof campRepairJobs==='function'){const job=campRepairJobs().find(j=>j.id===storedInfo.repairId);if(job){job.packed=false;job.x=x;job.y=y;}}
  recordJourneyBuildGoal(kind,fromStore);
  markRebuild();
  if (kind === 'tent') state.faith = clamp(state.faith + 1, 0, 100);
  pops.push({ x, y, text:t('{name} built',{name:t(BUILD_LABELS[kind])}), color:'#e8b84a', t:1.2, max:1.2 });
  burst(x, y, '#c99a5a', 10);
  playSfx('click', 0.3);
  haptic(12);
  const builtLabel=t(BUILD_LABELS[kind])+(tribe?' '+t('for {tribe}',{tribe:t(tribe)}):'');
  say(fromStore?t('Placed from storage: {structure}.',{structure:builtLabel}):t('Construction completed: {structure} ({cost}).',{structure:builtLabel,cost:costLabel(kind)}));
  if(sabbathViolation)applySabbathPlague();
  if (kind==='granary'||!canAfford(kind)) cancelBuild();
  else { showBuildBanner(); updateHud(true); }
  updateCampUI();
  saveGame();
  return true;
}

/* ---------------------- camp layout editor ---------------------- */

function structureAt(x,y){
  for (let i=structures.length-1;i>=0;i--){
    const s = structures[i];
    if ((!s.tribalAuto || state.trial) && Math.hypot(s.x-x, s.y-y) < 1.15) return i;
  }
  return -1;
}

function layoutSpotOk(x,y,ignore,kind=structures[ignore]?.kind){
  if (!defenseProfile(kind)&&Math.hypot(x-CAMP.x,y-CAMP.y) > campCivicPlacementRadius()) return 'Build closer to the camp.';
  if (Math.hypot(x-CAMP.x,y-CAMP.y) < TABERNACLE_RADIUS + 0.8) return sanctuaryReady() ? 'The Tabernacle court is sacred ground.' : 'The central assembly site is reserved.';
  if (!placementGroundSafe(Math.round(x),Math.round(y),.65)) return 'You cannot build on rock or water.';
  if(kind==='granary'){const gridIssue=granaryGridIssue(x,y,ignore);if(gridIssue)return gridIssue;}
  const defenseIssue=defensePlacementIssue(x,y,kind,ignore);
  if(defenseIssue)return defenseIssue;
  for (let i=0;i<structures.length;i++){
    if (i === ignore) continue;
    if (Math.hypot(structures[i].x-x, structures[i].y-y) < 1.0) return 'Too close to another structure.';
  }
  if([...campTents,...decor,...woodNodes,...rockNodes].some(s=>Math.hypot(s.x-x,s.y-y)<1))return 'Too close to another structure.';
  return '';
}

/* Structures snap to a half-tile grid so camps stay tidy and
   share codes/save data round-trip through Math.floor cleanly. */
function snapStructureSpot(x,y){
  return { x: clamp(Math.round(x*2)/2, 1, N-2), y: clamp(Math.round(y*2)/2, 1, N-2) };
}

function showLayoutBanner(reason){
  const banner = $('buildBanner');
  if (!state.layoutEdit){ banner.hidden = true; return; }
  banner.hidden = false;
  const selected = state.layoutEdit.selected;
  if (selected == null){
    banner.innerHTML = t('Camp layout · click a structure to pick it up · <b>Esc</b> to finish');
    return;
  }
  const name = t(BUILD_LABELS[structures[selected]?.kind] || 'structure');
  banner.innerHTML = t('Moving <b>{name}</b> · click clear ground · {reason} · <b>Esc</b> to finish', { name, reason: reason ? `<span style="color:#ff8a6a">${t(reason)}</span>` : t('snaps to the half-tile grid') });
}

function openLayoutEditor(){
  if (state.mode !== 'camp' && state.mode !== 'playing') return;
  state.mode = 'playing';
  $('campOverlay').classList.remove('open');
  state.layoutEdit = { selected:null, reason:'' };
  state.layoutUndo = [];
  state.layoutRedo = [];
  state.defenseDraft=null;
  state.buildMode = null; state.clickMode = 'walk';
  showLayoutBanner();
  updateHud(true);
  say(t('Camp layout: click a structure to move it, or press Esc to finish. Moves snap to the half-tile grid.'));
}

function closeLayoutEditor(){
  state.layoutEdit = null;
  state.mouseWorld = null;
  $('buildBanner').hidden = true;
  state.mode = 'playing';
  updateCampUI();
  updateHud(true);
}

function moveStructure(index,x,y){
  const s = structures[index];
  if (!s || (s.tribalAuto&&!state.trial)) return false;
  const spot = snapStructureSpot(x,y);
  const reason = layoutSpotOk(spot.x,spot.y,index);
  if (reason){ say(reason); return false; }
  state.layoutUndo.push({ index, x:s.x, y:s.y });
  state.layoutRedo = [];
  s.x = spot.x; s.y = spot.y;
  markRebuild();
  burst(x, y, '#e8b84a', 7);
  playSfx('click', 0.2);
  say(t('Moved the {name}.', { name: t(BUILD_LABELS[s.kind] || 'structure').toLowerCase() }));
  updateCampUI();
  updateHud(true);
  return true;
}

function undoLayoutMove(){
  const last = state.layoutUndo.pop();
  if (!last){ say(t('No camp move to undo.')); return; }
  if (last.blueprint){
    state.layoutRedo.push({ blueprint:snapshotStructures() });
    structures = last.blueprint.map(s => ({ ...s }));
    markRebuild();
    playSfx('click', 0.2);
    say(t('Camp blueprint restored to its previous layout.'));
    updateCampUI(); updateHud(true); saveGame();
    return;
  }
  const s = structures[last.index];
  if (!s){ say(t('That structure is no longer there.')); return; }
  state.layoutRedo.push({ index:last.index, x:s.x, y:s.y });
  s.x = last.x; s.y = last.y;
  markRebuild();
  playSfx('click', 0.2);
  say(t('Camp move undone.'));
  updateCampUI(); updateHud(true);
}

function redoLayoutMove(){
  const next = state.layoutRedo.pop();
  if (!next){ say(t('Nothing to redo.')); return; }
  if (next.blueprint){
    state.layoutUndo.push({ blueprint:snapshotStructures() });
    structures = next.blueprint.map(s => ({ ...s }));
    markRebuild();
    playSfx('click', 0.2);
    say(t('Blueprint layout reapplied.'));
    updateCampUI(); updateHud(true); saveGame();
    return;
  }
  const s = structures[next.index];
  if (!s){ say(t('That structure is no longer there.')); return; }
  state.layoutUndo.push({ index:next.index, x:s.x, y:s.y });
  s.x = next.x; s.y = next.y;
  markRebuild();
  playSfx('click', 0.2);
  say(t('Camp move reapplied.'));
  updateCampUI(); updateHud(true);
}

function snapshotStructures(){
  return structures.map(s => ({ kind:s.kind, x:s.x, y:s.y, s:s.s, tribe:s.tribe, integrity:s.integrity, level:s.level, tribalAuto:s.tribalAuto, ...(Number.isInteger(s.repairId)?{repairId:s.repairId}:{}) }));
}

function saveBlueprint(slot){
  if (slot < 0 || slot > 2) return;
  state.blueprints[slot] = snapshotStructures().filter(s=>!s.tribalAuto);
  playSfx('coins', 0.2);
  say(`${t("Blueprint")} ${slot+1} ${t("saved (")}${state.blueprints[slot].length} ${t("structures).")}`);
  updateCampUI(); saveGame();
}

function restoreBlueprint(slot){
  const blueprint = state.blueprints[slot];
  if (!Array.isArray(blueprint) || !blueprint.length){ say(`${t("Blueprint")} ${slot+1} ${t("is empty.")}`); return; }
  // Blueprints move existing structures. A saved layout cannot recreate a lost building.
  const unused = [...structures];
  const restored = [];
  for (const spot of blueprint){
    const kind = spot.kind === 'wall' ? 'sentry' : spot.kind;
    const index = unused.findIndex(piece => piece.kind === kind && !piece.tribalAuto);
    if (index < 0){ say(t('Build the missing {name} before restoring blueprint {slot}.', { name: t(BUILD_LABELS[kind]).toLowerCase(), slot: slot+1 })); return; }
    const [piece] = unused.splice(index,1);
    restored.push({ ...piece, x:spot.x,y:spot.y });
  }
  restored.push(...unused);
  const previous = structures;
  structures = restored.filter(s=>s.tribalAuto);
  let reason = '';
  for (const s of restored){
    if(s.tribalAuto)continue;
    reason = layoutSpotOk(s.x, s.y, -1,s.kind);
    if (reason) break;
    structures.push(s);
  }
  structures = previous;
  if (reason){ say(`${t("Blueprint")} ${slot+1} ${t("cannot be restored:")} ${t(reason)}`); return; }
  state.layoutUndo.push({ blueprint:snapshotStructures() });
  structures = restored;
  markRebuild();
  playSfx('coins', 0.25);
  say(`${t("Blueprint")} ${slot+1} ${t("restored.")}`);
  updateCampUI(); updateHud(true); saveGame();
}

