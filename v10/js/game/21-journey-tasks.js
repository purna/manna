/* Journey objectives are observations of the actual simulation, not rewards.
   Readiness can change; only the completed station or actual dusk meal is a
   recorded milestone. Historic/legacy records never manufacture achievements. */
const JOURNEY_DAY_HISTORY = 28;
function validJourneyDayOutcomes(records, day){
  if (!Array.isArray(records)) return [];
  const seen=new Set();
  return records.filter(r=>r && Number.isInteger(r.day) && r.day>=1 && r.day<=day &&
    typeof r.plan==='boolean' && Number.isFinite(r.foodShort) && r.foodShort>=0 &&
    Number.isFinite(r.waterShort) && r.waterShort>=0 && !seen.has(r.day) && seen.add(r.day))
    .map(r=>({day:r.day,plan:r.plan,foodShort:r.foodShort,waterShort:r.waterShort}))
    .sort((a,b)=>a.day-b.day).slice(-JOURNEY_DAY_HISTORY);
}
function journeyDayOutcome(snapshot=state){
  return (snapshot.journeyDayOutcomes||[]).find(r=>r.day===snapshot.day)||null;
}
function journeyDayComplete(record){
  return !!record && record.plan && record.foodShort===0 && record.waterShort===0;
}
// Optional objectives are measured in completed game actions, not
// inventory guesses. A pre-existing or re-pitched tent is not a new build.
const JOURNEY_BUILD_GOALS = {
  tent:{title:'Raise a family shelter',detail:'Build and place one new tent for a tribe.'},
  pen:{title:'Care for the flocks',detail:'Build and place one new flock pen.'},
  watch:{title:'Protect the households',detail:'Build and place a new sentry post or watchtower.'}
};
function validJourneyBuildGoals(raw,day){
  return Object.fromEntries(Object.keys(JOURNEY_BUILD_GOALS).filter(k=>Number.isInteger(raw?.[k])&&raw[k]>=1&&raw[k]<=day).map(k=>[k,raw[k]]));
}
function recordJourneyBuildGoal(kind,fromStore){
  if(state.trial||fromStore)return false;
  const key=kind==='sentry'||kind==='tower'?'watch':kind;
  if(!Object.hasOwn(JOURNEY_BUILD_GOALS,key)||state.journeyBuildGoals?.[key])return false;
  state.journeyBuildGoals=validJourneyBuildGoals({...state.journeyBuildGoals,[key]:state.day},state.day);
  showJourneyComplete(t(JOURNEY_BUILD_GOALS[key].title),t('New structure placed in camp.'));
  say(t('Task complete: {name}',{name:t(JOURNEY_BUILD_GOALS[key].title)}));
  return true;
}
function journeyWeekProgress(snapshot=state,day=snapshot.day){
  const start=day-((day-1)%7);
  const records=(snapshot.journeyDayOutcomes||[]).filter(r=>r.day>=start&&r.day<=day);
  const count=records.filter(journeyDayComplete).length;
  return {start,count,recorded:records.length,elapsed:day-start+1,complete:count===7};
}
function journeyNextAction(station,camp){
  if(!camp)return {action:'resume',text:t('Continue the wilderness trial.')};
  if(camp.result){
    const result=camp.result;
    if(result.foodShort||result.waterShort)return {action:'resume',text:t('Tonight’s meal is recorded. Rest, then correct the shortages at the next muster.')};
    if(station&&!station.ready)return {action:'resume',text:t('The meal is complete. Prepare for the active landmark or continue the march.')};
    return {action:'resume',text:t('Rest and continue to the next morning.')};
  }
  if(!camp.plan)return {action:'forecast',text:t('Review projected stores, cover food and water, then begin the day.')};
  if(camp.foodShort||camp.waterShort)return {action:'resume',text:t('Today’s crews have delivered. Review camp needs; plan more provisions or water at the next muster.')};
  if(station?.ready)return {action:'resume',text:t('All landmark requirements are met. Continue to the pillar.')};
  if(station&&!station.rows[0].done)return {action:'forecast',text:t('Build up food reserves for the landmark. Check the gathering forecast before assigning crews.')};
  if(station&&!station.rows[1].done)return {action:'forecast',text:t('Build up water reserves for the landmark. Check the available water source.')};
  if(station&&!station.rows[2].done)return {action:'resume',text:t('Strengthen faith through care for the people and wise decisions.')};
  if(station)return {action:'map',text:t('Follow the pillar to the active landmark.')};
  return {action:'resume',text:t('Supplies are ready. Complete the day and share the meal at dusk.')};
}
function journeyDate(day){
  return t('Year {y} · Month {m} · Day {d}',{y:yearOfMonth(day),m:monthOfYear(day),d:dayOfMonth(day)});
}
function journeyObjectiveData(){
  const s=currentStation(), result=journeyDayOutcome(), food=foodLabel();
  const requirements=s?stationRequirements():null;
  const metric=(label,value,target,suffix='')=>({
    label, detail:t('{now} / {target}',{now:Math.floor(value)+suffix,target:target+suffix}),
    done:value>=target, ratio:Math.max(0,Math.min(1,value/Math.max(1,target)))
  });
  let station=null;
  if(s){
    const distance=dist(state.player,s);
    const rows=[
      metric(food,state.manna,requirements.manna),
      metric('Camp water',state.campWater,requirements.water),
      metric('Faith',state.faith,requirements.faith,'%'),
      {label:'Reach the landmark',detail:distance<=TUNE.stationRadius?t('Within reach'):fmtDist(distance),done:distance<=TUNE.stationRadius,ratio:distance<=TUNE.stationRadius?1:0}
    ];
    station={title:t('Go up to {name}',{name:t(s.name)}),text:t(s.trial||s.text||''),rows,ready:rows.every(r=>r.done)};
  }
  let camp=null;
  if(!state.trial){
    const task=journeyCampTask();
    const {sabbath,sixth}=musterDayInfo();
    const quota=dailyMealQuota();
    const water=dailyWaterNeed();
    const materials=state.crewHarvest?.day===state.day?state.crewHarvest.materials:{};
    const plan=result?result.plan:state.roleDay===state.day;
    const projection=!plan&&!result&&typeof musterStoreProjection==='function'?musterStoreProjection():null;
    const deliveredFood=projection?projection.food:state.manna+(Number(materials.householdManna)||0);
    const deliveredWater=projection?projection.water:state.campWater+(Number(materials.householdWater)||0);
    const mealRow=(label,value,target,short)=>result?
      {label,detail:short===0?t('Provided'):t('{n} short',{n:short}),done:short===0,ratio:Math.max(0,1-short/Math.max(1,target))}:
      metric(label,value,target);
    const rows=[
      {label:'Confirm the tribe assignments',detail:t(plan?'Confirmed':'Not confirmed'),done:plan,ratio:plan?1:0},
      mealRow('Food for dusk',deliveredFood,quota,result?.foodShort),
      mealRow('Water for dusk',deliveredWater,water,result?.waterShort),
      {label:'Share the evening meal',detail:t(result?(result.foodShort===0&&result.waterShort===0?'Provided':'Shortage recorded'):'At dusk'),done:!!result&&result.foodShort===0&&result.waterShort===0,ratio:!!result&&result.foodShort===0&&result.waterShort===0?1:0}
    ];
    camp={title:t(task.title),text:t(task.text),rows,result,plan,projected:!!projection,
      foodShort:Math.max(0,quota-deliveredFood),waterShort:Math.max(0,water-deliveredWater),
      complete:journeyDayComplete(result)};
  }
  return {station,camp};
}
function showJourneyComplete(title, detail, warning=false){
  // No new gameplay effects: visual/sound acknowledgement only.
  document.getElementById('journeyCompleteToast')?.remove();
  const toast=document.createElement('div');
  toast.id='journeyCompleteToast';toast.className='journey-complete-toast dismissible-notice'+(warning?' journey-warning-toast':'');
  toast.setAttribute('role','status');
  const icon=document.createElement('span');icon.className='journey-complete-check';icon.textContent=warning?'!':'✓';
  const copy=document.createElement('div');
  const kicker=document.createElement('small');kicker.textContent=t(warning?'Camp needs attention':'Task complete');
  const heading=document.createElement('strong');heading.textContent=title;
  const body=document.createElement('p');body.textContent=detail;
  copy.append(kicker,heading,body);toast.append(icon,copy);
  const close=document.createElement('button');close.type='button';close.className='notice-close';close.setAttribute('aria-label',t('Close'));close.textContent='×';toast.append(close);
  const dock=document.getElementById('mobileFieldBottom');
  // Feedback occupies a real row, rather than covering the camera buttons.
  if(dock)dock.insertBefore(toast,document.getElementById('log'));else document.body.append(toast);
  if(typeof layoutMobileField==='function')layoutMobileField(true);
  const dismiss=()=>{if(!toast.isConnected)return;toast.remove();if(typeof layoutMobileField==='function')layoutMobileField(true);};
  toast.addEventListener('click',dismiss);
  setTimeout(()=>toast.classList.add('fade'),4500);
  setTimeout(dismiss,5200);
}
function recordJourneyDayOutcome(){
  if(state.trial || !state.duskDone || journeyDayOutcome())return false;
  const result={day:state.day,plan:state.roleDay===state.day,foodShort:state.lastFoodShort,waterShort:state.lastWaterShort};
  state.journeyDayOutcomes=validJourneyDayOutcomes([...(state.journeyDayOutcomes||[]),result],state.day);
  if(journeyDayComplete(result)){
    const week=journeyWeekProgress();
    showJourneyComplete(t(week.complete?'Seven days provided for':'Camp provisions secured'),t(week.complete?'All seven days of this month were confirmed, fed and watered.':'The tribes have completed muster and shared a full meal.'));
    say(t('Task complete: the camp is fed and watered.'));
    playSfx('coins',.22);haptic([20,30,25]);
  }else if(result.foodShort||result.waterShort){
    showJourneyComplete(t('Evening shortfall'),t('Food short: {f} · Water short: {w}. Review Projected Stores at the next muster.',{f:result.foodShort,w:result.waterShort}),true);
  }
  // Save after the actual dusk result and existing score/food adjustments,
  // so reloading this day cannot replay the meal or its completion feedback.
  saveGame();
  return true;
}
function journeyStationCompleted(st){
  if(state.trial || state.focusStation!==st || state.stationVisits?.[st.id]?.d!==state.day)return;
  const badge=$('stationTaskComplete');
  if(badge){badge.hidden=false;badge.textContent=t('Task complete: {name} reached.',{name:t(st.name)});}
  say(t('Task complete: {name} reached.',{name:t(st.name)}));
  state.pendingStationDeparture=st.id;
  // The station's original blessing and score are already applied. Persist
  // the genuine arrival before asking the player to continue.
  saveGame();
}
/* A save made while the arrival modal is open resumes that read-only
   acknowledgement. Continue still performs the original camp migration, but
   no second station blessing, score or completion feedback can be granted. */
function restorePendingStationDeparture(){
  if(state.trial || !state.pendingStationDeparture)return false;
  const index=STATIONS.findIndex(st=>st.id===state.pendingStationDeparture);
  const st=STATIONS[index], record=st&&state.stationVisits?.[st.id];
  if(!st||!state.visited.has(index)||record?.d!==state.day){
    state.pendingStationDeparture=null;return false;
  }
  state.stationIndex=index;
  state.focusStation=st;state.mode='station';
  $('stationKicker').textContent=t(st.scripture);
  $('stationTitle').textContent=t(st.title);
  $('stationText').textContent=t(st.text);
  $('stationTrial').textContent=t(st.trial);
  const instruction=$('stationInstruction');if(instruction)instruction.hidden=false;
  $('stationBlessing').textContent=t('Blessing already received.');
  const badge=$('stationTaskComplete');
  if(badge){badge.hidden=false;badge.textContent=t('Arrival recorded. Continue the journey.');}
  $('stationOverlay').classList.add('open');
  if(typeof drawStationRoute==='function')drawStationRoute(st);
  return true;
}
function renderJourneyTaskCard(card,type){
  if(!card)return '';
  const done=card.rows.filter(r=>r.done).length;
  const status=type==='station'?(card.ready?'Ready to reach the station':'In progress'):
    card.complete?'Task complete':card.result?'Day recorded':'In progress';
  const rows=card.rows.map(r=>`<li class="journey-task-row ${r.done?'ready':''}">
    <span class="journey-task-check" aria-hidden="true">${r.done?'✓':'○'}</span><div class="journey-task-item"><b>${escapeHtml(t(r.label))}</b><span class="journey-task-meter"><i style="width:${Math.round(r.ratio*100)}%"></i></span></div><span class="journey-task-detail">${escapeHtml(r.detail)}</span></li>`).join('');
  return `<article class="journey-task-card ${card.complete?'complete':''}"><div class="journey-task-top"><small>${escapeHtml(t(type==='station'?'Active landmark':'Today’s camp task'))}</small><span class="journey-task-status">${escapeHtml(t(status))}</span></div><h3>${escapeHtml(card.title)}</h3><p>${escapeHtml(card.text)}</p>${card.projected?'<p class="journey-projected">'+escapeHtml(t('Food and water checks use the current projected crew deliveries.'))+'</p>':''}<div class="journey-task-progress"><span>${escapeHtml(t('{n} of {total} checks ready',{n:done,total:card.rows.length}))}</span><progress max="${card.rows.length}" value="${done}" aria-label="${escapeHtml(t('Objective readiness'))}"></progress></div><ul class="journey-task-list">${rows}</ul></article>`;
}
function renderJourneyExtra(objectives){
  const container=$('journeyExtra');
  if(!container)return;
  container.hidden=!!state.trial;
  if(state.trial){container.innerHTML='';return;}
  const next=journeyNextAction(objectives.station,objectives.camp);
  const week=journeyWeekProgress();
  const label={forecast:'Review Projected Stores',resume:'Continue journey',map:'Open journey map'};
  const goals=Object.entries(JOURNEY_BUILD_GOALS).filter(([key])=>key==='watch'||state.journeyBuildGoals?.[key]).map(([key,goal])=>{
    const day=state.journeyBuildGoals?.[key];
    return '<li class="journey-goal-row'+(day?' done':'')+'"><span aria-hidden="true">'+(day?'✓':'○')+'</span><div><b>'+escapeHtml(t(goal.title))+'</b><small>'+escapeHtml(day?t('Completed on {date}',{date:journeyDate(day)}):t(goal.detail))+'</small></div></li>';
  }).join('');
  container.innerHTML='<div class="journey-next"><small>'+escapeHtml(t('Recommended next step'))+'</small><p>'+escapeHtml(next.text)+'</p><button type="button" class="primary" data-journey-action="'+next.action+'">'+escapeHtml(t(label[next.action]))+'</button></div>'+
    '<section class="journey-week"><h3>'+escapeHtml(t('Seven-day camp challenge'))+'</h3><p>'+escapeHtml(t('{n} of 7 days fully provided for · {recorded} recorded',{n:week.count,recorded:week.recorded}))+'</p><progress value="'+week.count+'" max="7" aria-label="'+escapeHtml(t('Days fully provided for'))+'"></progress>'+
    '<p>'+escapeHtml(t(week.complete?'All seven days of this month were confirmed, fed and watered.':'Confirm the crews and feed and water the camp each day. Unrecorded days do not count.'))+'</p></section>'+
    '<section class="journey-week"><h3>'+escapeHtml(t('Optional camp improvements'))+'</h3><p>'+escapeHtml(t('Practical goals, not required story events. Build at your own pace.'))+'</p><ul class="journey-goal-list">'+goals+'</ul><button type="button" data-journey-action="build">'+escapeHtml(t('Open construction'))+'</button></section>';
}
function renderJourneyTasks(){
  const box=$('journeyTaskCards'), log=$('journeyTaskHistory'), summary=$('journeyTaskSummary'), actions=$('journeyTaskActions');
  if(!box||!log||!summary||!actions)return;
  const objectives=journeyObjectiveData();
  summary.hidden=!!state.trial;
  const reached=journeyReachedCount();
  summary.innerHTML=`<span><small>${escapeHtml(t('Journey date'))}</small><b>${escapeHtml(journeyDate(state.day))}</b></span><span><small>${escapeHtml(t('Landmarks reached'))}</small><b>${reached} / ${journeyStationTotal()}</b></span><span><small>${escapeHtml(t('Journey progress'))}</small><b>${(MannaStory.finished(state.story)?100:Math.floor(100*(state.day-1)/TOTAL_DAYS))}%</b></span>`;
  box.innerHTML=renderJourneyTaskCard(objectives.station,'station')+renderJourneyTaskCard(objectives.camp,'camp')||
    `<p class="mi-hint">${escapeHtml(t('Continue the wilderness trial.'))}</p>`;
  renderJourneyExtra(objectives);
  for(const el of actions.querySelectorAll('[data-journey-campaign]'))el.hidden=!!state.trial;
  const entries=[];
  if(!state.trial){
    for(const r of state.journeyDayOutcomes||[]) if(journeyDayComplete(r))entries.push({day:r.day,heading:'Camp provisions secured',detail:'The tribes have completed muster and shared a full meal.'});
    const days=new Set((state.journeyDayOutcomes||[]).filter(r=>r.day%7===0).map(r=>r.day));
    for(const day of days)if(journeyWeekProgress(state,day).complete)entries.push({day,heading:'Seven days provided for',detail:'All seven days of this month were confirmed, fed and watered.'});
    for(const [key,day] of Object.entries(state.journeyBuildGoals||{})){
      if(JOURNEY_BUILD_GOALS[key]&&day<=state.day)entries.push({day,heading:JOURNEY_BUILD_GOALS[key].title,detail:'New structure placed in camp.'});
    }
    for(const st of STATIONS){
      const record=state.stationVisits?.[st.id];
      if(Number.isInteger(record?.d)&&record.d>0&&record.d<=state.day)entries.push({day:record.d,heading:st.name,detail:'Landmark reached'});
    }
    for(const event of MannaStory.events){
      const record=state.story?.completed?.[event.id];
      if(record?.source==='choice'&&record.acknowledged&&Number.isInteger(record.day)&&record.day<=state.day)
        { const title=storyText(event.id,'title');entries.push({day:record.day,heading:title.startsWith('story.')?t('Story decision recorded'):title,detail:'Recorded in Chronicle',localized:true}); }
    }
  }
  // Current-language story titles are lazy loaded; the generic recorded
  // acknowledgement above avoids raw IDs and Chronicle supplies the details.
  log.innerHTML=entries.sort((a,b)=>b.day-a.day).slice(0,8).map(e=>
    `<li><span class="journey-task-check" aria-hidden="true">✓</span><div><b>${escapeHtml(e.localized?e.heading:t(e.heading))}</b><small>${escapeHtml(t(e.detail))}</small></div><time>${escapeHtml(journeyDate(e.day))}</time></li>`).join('') ||
    `<li class="mi-hint">${escapeHtml(t('Your confirmed tasks will be recorded here.'))}</li>`;
  if(state.trial)log.parentElement.hidden=true;else log.parentElement.hidden=false;
  const review=$('journeyShortageReview');
  if(review){
    const misses=state.trial?[]:(state.journeyDayOutcomes||[]).filter(r=>r.foodShort||r.waterShort).slice(-5).reverse();
    review.hidden=!misses.length;
    review.innerHTML=misses.length?'<h3>'+escapeHtml(t('Recent shortages'))+'</h3><ul>'+misses.map(r=>'<li><b>'+escapeHtml(journeyDate(r.day))+'</b> · '+escapeHtml(t('Food short: {f} · Water short: {w}',{f:r.foodShort,w:r.waterShort}))+'</li>').join('')+'</ul>':'';
  }
}
