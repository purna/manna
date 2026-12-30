/* Persistent damage from the tactical camp. Campaign Camp-duty clans restore
   one work unit per day, using communal materials. No repair occurs merely
   by opening a receipt, redeploying, loading, or advancing dawn. */
const CAMP_REPAIR_KINDS=['tent','pen','granary','sentry','tower'];
function normalizeCampRepairJobs(raw){
  if(!Array.isArray(raw))return [];
  const seen=new Set(),jobs=[];
  for(const row of raw.slice(0,1000)){
    if(!row||!CAMP_REPAIR_KINDS.includes(row.kind)||!Number.isInteger(row.id)||row.id<1||seen.has(row.id))continue;
    seen.add(row.id);
    const ruined=!!row.ruined,base=!!row.base&&row.kind==='tent',level=Math.max(1,Math.min(4,Math.floor(Number(row.level)||1)));
    const workTotal=ruined&&(['tower','granary'].includes(row.kind)||level>1)?2:1;
    const position=Number.isFinite(row.x)&&Number.isFinite(row.y)?{x:row.x,y:row.y}:{x:null,y:null};
    jobs.push({id:row.id,kind:row.kind,tribe:TRIBES.some(t=>t.name===row.tribe)?row.tribe:null,...position,base,tribalAuto:!!row.tribalAuto,
      ruined,packed:!!row.packed,level,integrity:ruined?0:clamp(Number(row.integrity)||.5,.001,.999),
      work:Math.min(workTotal,Math.max(0,Math.floor(Number(row.work)||0))),workTotal,priority:!!row.priority,day:Math.max(1,Math.floor(Number(row.day)||1))});
  }
  return jobs;
}
function campRepairJobs(){return state.campRepairJobs||(state.campRepairJobs=[]);}
function campRepairKey(x,y){return Math.round(x)+','+Math.round(y);}
function campRepairDeficit(kind,tribe){return campRepairJobs().filter(j=>j.ruined&&j.kind===kind&&j.tribe===tribe).length;}
function campRepairReservedSites(){return campRepairJobs().filter(j=>j.ruined&&!j.packed&&Number.isFinite(j.x)&&Number.isFinite(j.y));}
function refreshCampRepairRuins(){
  state.ruinedCampTents=campRepairJobs().filter(j=>j.base&&j.ruined&&Number.isFinite(j.x)&&Number.isFinite(j.y)).map(j=>campRepairKey(j.x,j.y));
}
function campRepairForStructure(st,base=false){
  const kind=base?'tent':st.kind;
  return campRepairJobs().find(j=>j.kind===kind&&j.base===base&&(!j.ruined)&&
    (st.repairId===j.id||(Number.isFinite(j.x)&&Math.abs(j.x-st.x)<.01&&Math.abs(j.y-st.y)<.01)));
}
function recordCampRepair(st,integrity,{base=false}={}){
  if(state.trial||!st)return null;
  const kind=base?'tent':st.kind;
  if(!CAMP_REPAIR_KINDS.includes(kind)||!Number.isFinite(integrity)||integrity>=.999)return null;
  const jobs=campRepairJobs();let job=campRepairForStructure(st,base);
  if(!job){
    const id=Math.max(state.campRepairSerial||0,...jobs.map(j=>j.id),0)+1;
    state.campRepairSerial=id;
    job={id,kind,tribe:st.tribe||null,x:st.x,y:st.y,base,tribalAuto:!!st.tribalAuto,level:Math.max(1,Math.min(4,st.level||1)),day:state.day,work:0,workTotal:1,priority:false,packed:false};
    jobs.push(job);
  }
  job.integrity=Math.max(0,Math.min(job.integrity??1,integrity));
  job.ruined=job.integrity<=0;
  job.workTotal=job.ruined&&(['tower','granary'].includes(kind)||job.level>1)?2:1;
  if(job.ruined)job.work=0;
  st.repairId=job.id;st.integrity=job.integrity;
  if(base&&job.ruined)refreshCampRepairRuins();
  if(typeof markRebuild==="function")markRebuild();
  return job;
}
function translateCampRepairSites(dx,dy){
  for(const job of campRepairJobs())if(Number.isFinite(job.x)&&Number.isFinite(job.y)){job.x+=dx;job.y+=dy;}
  refreshCampRepairRuins();
}
function relocateCampRepairSites(oldX,oldY,newX,newY){
  for(const j of campRepairJobs()){
    if(['tower','sentry'].includes(j.kind)){j.packed=true;j.x=null;j.y=null;continue;}
    if(j.tribalAuto&&!j.ruined){j.ruined=true;j.integrity=0;}
    // Base pitches and automatic structures are re-sited after migration.
    if(j.base||j.tribalAuto||j.ruined){j.x=null;j.y=null;}
    else if(Number.isFinite(j.x)){j.x+=newX-oldX;j.y+=newY-oldY;}
  }
  refreshCampRepairRuins();
}
function applyCampRepairPitchDeficits(){
  const claimed=new Set();
  for(const j of campRepairJobs().filter(j=>j.base)){
    const options=campTents.filter(st=>!claimed.has(st)&&(!j.tribe||st.tribe===j.tribe));
    const exact=options.find(st=>Math.abs(st.x-j.x)<.01&&Math.abs(st.y-j.y)<.01);
    const st=exact||options[0];if(!st)continue;
    claimed.add(st);j.x=st.x;j.y=st.y;j.tribe=st.tribe||j.tribe;st.repairId=j.id;st.integrity=j.integrity;
    if(j.ruined)campTents=campTents.filter(p=>p!==st);
  }
  for(const j of campRepairJobs().filter(j=>!j.base&&!j.ruined&&!j.packed)){
    const st=structures.find(s=>s.repairId===j.id)||(structures.find(s=>s.kind===j.kind&&Math.abs(s.x-j.x)<.01&&Math.abs(s.y-j.y)<.01));
    if(st){j.x=st.x;j.y=st.y;st.repairId=j.id;st.integrity=j.integrity;}
  }
  refreshCampRepairRuins();
}
function migrateLegacyCampRepairDamage(rawKeys){
  const keys=new Set(Array.isArray(rawKeys)?rawKeys:[]);
  for(const st of campTents.slice())if(keys.has(campRepairKey(st.x,st.y)))recordCampRepair(st,0,{base:true});
  // Older saves already retained damaged posts and sometimes civic health.
  // Adopt their condition rather than magically repairing them on upgrade.
  for(const st of structures)if(Number.isFinite(st.integrity)&&st.integrity<.999)recordCampRepair(st,st.integrity);
  for(const kind of ['tower','sentry'])for(const item of state.defenseStoreLevels?.[kind]||[]){
    if(!Number.isFinite(item.integrity)||item.integrity>=.999)continue;
    const st={kind,level:item.level,x:null,y:null};
    const j=recordCampRepair(st,item.integrity);
    if(j){j.packed=true;item.repairId=j.id;}
  }
  applyCampRepairPitchDeficits();
}
function campRepairCost(job){
  if(job.kind==='tent')return {wood:job.ruined?1:0,stone:0,wool:1};
  if(job.kind==='pen')return {wood:job.ruined?2:1,stone:0,wool:0};
  if(job.kind==='granary')return {wood:job.ruined?4:1,stone:0,wool:0};
  return {wood:job.kind==='tower'?(job.ruined?3:1):job.level===2?1:0,stone:job.level>=3?1:0,wool:0};
}
function campRepairStatus(){
  const jobs=campRepairJobs(),cost={wood:0,stone:0,wool:0};let work=0;
  for(const j of jobs){const c=campRepairCost(j);for(const k of Object.keys(cost))cost[k]+=c[k];work+=Math.max(0,j.workTotal-j.work);}
  return {count:jobs.length,work,cost};
}
function campRepairStatusText(){
  const r=campRepairStatus();if(!r.count)return '';
  return t('Camp repairs: {n} sites · {work} clan-days. Assign Camp clans to repair at dusk. Materials: {materials}.',{n:r.count,work:r.work,materials:materialCostLabel(r.cost)});
}
function campRepairSite(job){
  const taken=[...campTents,...structures,...decor,...woodNodes,...rockNodes,...campRepairReservedSites().filter(j=>j!==job)];
  const pad=tabernaclePad();
  const safe=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=1&&y>=1&&x<=N-2&&y<=N-2&&
    !pad(Math.round(x),Math.round(y))&&ter[Math.round(x)]?.[Math.round(y)]===0&&placementGroundSafe(Math.round(x),Math.round(y),.65)&&
    !taken.some(s=>Math.hypot(s.x-x,s.y-y)<.95)&&!STATIONS.some(s=>Math.hypot(s.x-x,s.y-y)<2.4)&&
    (!['tower','sentry'].includes(job.kind)||!defensePlacementIssue(x,y,job.kind));
  if(safe(job.x,job.y))return {x:job.x,y:job.y};
  const r=campAutoPlacementRadius(),spots=[];
  for(let x=Math.max(1,Math.floor(CAMP.x-r));x<=Math.min(N-2,Math.ceil(CAMP.x+r));x++)
    for(let y=Math.max(1,Math.floor(CAMP.y-r));y<=Math.min(N-2,Math.ceil(CAMP.y+r));y++){
      const d=Math.hypot(x-CAMP.x,y-CAMP.y);if(d>=5&&d<=r&&safe(x,y))spots.push({x,y,d});
    }
  spots.sort((a,b)=>a.d-b.d||a.x-b.x||a.y-b.y);
  return spots[0]||null;
}
function campRepairTarget(j){
  const list=j.base?campTents:structures;
  return list.find(s=>s.repairId===j.id)||list.find(s=>(j.base||s.kind===j.kind)&&Math.abs(s.x-j.x)<.01&&Math.abs(s.y-j.y)<.01);
}
function finishCampRepair(j,site){
  if(j.packed&&['tower','sentry'].includes(j.kind)){
    const levels=state.defenseStoreLevels[j.kind]||[];
    const item=levels.find(s=>s.repairId===j.id);
    if(item){item.integrity=1;delete item.repairId;}
    else if(j.ruined){state.defenseStore[j.kind]=(state.defenseStore[j.kind]||0)+1;levels.push({level:j.level,integrity:1});state.defenseStoreLevels[j.kind]=levels;}
    else return false; // missing saved defense: keep the unresolved job
  }else if(!j.ruined){
    const st=campRepairTarget(j);if(!st)return false;
    delete st.integrity;delete st.repairId;
  }else{
    if(!site)return false;
    if(j.base)campTents.push({...site,tribe:j.tribe});
    else structures.push({...site,kind:j.kind,s:1,tribe:j.tribe||undefined,tribalAuto:j.tribalAuto,...(['tower','sentry'].includes(j.kind)?{level:j.level,integrity:1}:{})});
  }
  return true;
}
function processCampRepairs(){
  if(state.trial||state.campRepairDay===state.day||musterDayInfo().sabbath||campTravelDay()||state.roleDay!==state.day||state.crewHarvest?.day!==state.day)return 0;
  state.campRepairDay=state.day;
  let work=Math.max(0,Math.floor(state.crewHarvest.counts?.camp||0)),completed=0;
  const jobs=campRepairJobs().slice().sort((a,b)=>Number(b.priority)-Number(a.priority)||a.id-b.id);
  for(const j of jobs){
    if(!work)break;
    const cost=campRepairCost(j);
    if(missingMaterials(cost,state).length)continue;
    const site=j.ruined&&!j.packed?campRepairSite(j):null;
    if(j.ruined&&!j.packed&&!site)continue;
    if(!j.ruined&&!j.packed&&!campRepairTarget(j))continue;
    const used=Math.min(work,Math.max(0,j.workTotal-j.work));
    j.work+=used;work-=used;
    if(j.work<j.workTotal)continue;
    if(!finishCampRepair(j,site))continue;
    spendMaterials(cost,state);
    state.campRepairJobs=campRepairJobs().filter(x=>x.id!==j.id);completed++;
  }
  if(completed){
    refreshCampRepairRuins();markRebuild();say(t('Camp clans repaired {n} sites.',{n:completed}));updateHud(true);
  }
  return completed;
}
function prioritizeCampRepair(st){
  const j=campRepairForStructure(st)||recordCampRepair(st,defenseCondition(st));
  if(!j)return false;
  j.priority=true;say(t('Repair prioritised. Assign Camp clans at muster; repairs finish at dusk.'));saveGame();return true;
}
function campRepairMarkers(){
  const jobs=campRepairJobs();if(!jobs.length)return [];
  const byId=new Map([...campTents,...structures].filter(s=>Number.isInteger(s.repairId)).map(s=>[s.repairId,s]));
  return jobs.filter(j=>!j.packed).map(j=>{
    const st=j.ruined?null:byId.get(j.id)||campRepairTarget(j);if(st){j.x=st.x;j.y=st.y;}
    return {x:j.x,y:j.y,kind:j.ruined?'destroyed':'damaged'};
  }).filter(j=>Number.isFinite(j.x)&&Number.isFinite(j.y));
}
