/* Narrative time and effects are independent of station travel and localized UI.
   This module is intentionally DOM-free so the entire calendar can be tested. */
const MannaStory = (() => {
  const bounded = n => Math.max(0, Math.min(100, Number(n) || 0));
  const events = STORY_SEQUENCE;
  const byId = new Map(events.map(e => [e.id, e]));
  const legacyFlags = {'rephidim-rock':'rock', commandments:'law', 'golden-calf':'calf', 'jordan-epilogue':'jordan'};
  const newProgress = () => ({version:1, pendingId:null, phase:'idle', completed:{}});
  function hydrate(saved, day, flags = {}){
    const result = newProgress();
    for (const event of events){
      const record = saved?.completed?.[event.id];
      if (record && ['choice','recap','legacy'].includes(record.source)){
        if (record.source !== 'choice' || (event.choices.some(c => c.id === record.choiceId) || event.legacyChoices?.includes(record.choiceId))){
          result.completed[event.id] = {...record, acknowledged: record.acknowledged !== false};
          continue;
        }
      }
      if (!saved && legacyFlags[event.id] && flags[legacyFlags[event.id]]){
        result.completed[event.id] = {source:'legacy', day:event.day, acknowledged:true};
      } else if (!saved && event.day < day){
        result.completed[event.id] = {source:'recap', day:event.day, acknowledged:true};
      }
    }
    if (saved && byId.has(saved.pendingId)){
      const record = result.completed[saved.pendingId];
      const earlierUnresolved = events.some(e => e.day < byId.get(saved.pendingId).day && !result.completed[e.id]?.acknowledged);
      if (!earlierUnresolved && byId.get(saved.pendingId).day <= day){
        if (record?.source === 'choice' && !record.acknowledged){
          result.pendingId = saved.pendingId; result.phase = 'outcome';
        } else if (!record){
          result.pendingId = saved.pendingId; result.phase = 'choosing';
        }
      }
    }
    // An interrupted or older outcome can be reconstructed without reapplying it.
    const unacknowledged = events.find(e => result.completed[e.id] && !result.completed[e.id].acknowledged);
    if (unacknowledged && !result.pendingId && !events.some(e => e.day < unacknowledged.day && !result.completed[e.id]?.acknowledged)){
      result.pendingId = unacknowledged.id; result.phase = 'outcome';
    }
    return result;
  }
  function next(progress, day){
    const first = events.find(e => !progress.completed[e.id]?.acknowledged);
    return first && first.day <= day ? first : null;
  }
  function begin(progress, day){
    const event = next(progress, day);
    if (!event) return null;
    if (progress.completed[event.id]){
      progress.pendingId = event.id; progress.phase = 'outcome';
    } else {
      progress.pendingId = event.id; progress.phase = 'choosing';
    }
    return event;
  }
  function initialiseHealth(rows, fallback = 100){
    for (const row of Object.values(rows || {})){
      row.health = bounded(row.health == null || !Number.isFinite(Number(row.health)) ? fallback : row.health);
    }
  }
  function weighted(rows, get){
    let total = 0, population = 0;
    for (const row of Object.values(rows || {})){
      const weight = Math.max(0, Number(row.population) || 0);
      total += get(row) * weight; population += weight;
    }
    return population ? total / population : 0;
  }
  const morale = rows => weighted(rows, row => 100 - bounded(row.unrest));
  const health = rows => weighted(rows, row => bounded(row.health ?? 100));
  const rounded = n => Math.round(n * 10) / 10;
  function choose(state, id, choiceId){
    const progress = state.story;
    const event = byId.get(id);
    if (!event || progress.pendingId !== id || progress.phase !== 'choosing' ||
        progress.completed[id] || next(progress, state.day)?.id !== id) return null;
    const choice = event.choices.find(c => c.id === choiceId);
    if (!choice) return null;
    initialiseHealth(state.tribeStats, state.health);
    const before = {morale:morale(state.tribeStats), health:health(state.tribeStats), faith:bounded(state.faith)};
    for (const row of Object.values(state.tribeStats)){
      row.unrest = bounded(bounded(row.unrest) - choice.morale);
      row.health = bounded(row.health + choice.health);
    }
    state.faith = bounded(before.faith + choice.faith);
    const effects = {morale:rounded(morale(state.tribeStats) - before.morale), health:rounded(health(state.tribeStats) - before.health), faith:rounded(state.faith - before.faith)};
    state.events ||= {};
    if (event.waterRelief && !state.events.rock){
      effects.water = rounded(100 - bounded(state.campWater));
      effects.hydration = rounded(100 - bounded(state.hydration));
      state.campWater = 100; state.hydration = 100;
    }
    if (legacyFlags[id]) state.events[legacyFlags[id]] = true;
    if (id === 'golden-calf') state.calf = 0;
    const record = {source:'choice', choiceId, day:state.day, effects, acknowledged:false};
    progress.completed[id] = record; progress.phase = 'outcome';
    return record;
  }
  function acknowledge(progress, id){
    if (progress.phase !== 'outcome' || progress.pendingId !== id || !progress.completed[id] || progress.completed[id].acknowledged) return false;
    progress.completed[id].acknowledged = true; progress.pendingId = null; progress.phase = 'idle';
    return true;
  }
  const finished = progress => events.every(e => progress.completed[e.id]?.acknowledged);
  return {events, byId, newProgress, hydrate, begin, next, choose, acknowledge, finished, initialiseHealth, morale, health, bounded};
})();


/* Appointed times are recurring, independent of the one-off Exodus story.
   The 7-day simulated month is not a literal lunar month. Day slots use
   ceil(biblicalDay * 7 / 30); adjacent dates may share a slot. */
const MannaObservances = (() => {
  const definitions = [
    {id:'new-moon', month:0, slots:[1], reference:['Numbers 28:11-15','Numbers 10:10'], kind:'assembly'},
    {id:'passover', month:1, slots:[4], reference:['Exodus 12:14-28','Numbers 9:1-5'], kind:'meal'},
    {id:'unleavened', month:1, slots:[4,5], reference:['Leviticus 23:6-8'], kind:'meal', rest:true},
    {id:'firstfruits', month:1, slots:[5], reference:['Leviticus 23:9-14'], kind:'learn'},
    {id:'second-passover', month:2, slots:[4], reference:['Numbers 9:6-14'], kind:'conditional'},
    {id:'weeks', month:3, slots:[4], reference:['Leviticus 23:15-22','Exodus 34:22'], kind:'learn'},
    {id:'trumpets', month:7, slots:[1], reference:['Leviticus 23:23-25','Numbers 29:1-6'], kind:'assembly', rest:true},
    {id:'atonement', month:7, slots:[3], reference:['Leviticus 16:29-34','Leviticus 23:26-32'], kind:'assembly', rest:true},
    {id:'tabernacles', month:7, slots:[4,5], reference:['Leviticus 23:33-43'], kind:'meal', restAt:[4]},
    {id:'eighth-day', month:7, slots:[6], reference:['Leviticus 23:36','Numbers 29:35-38'], kind:'assembly', rest:true}
  ];
  const sacredReady = snapshot => !snapshot.trial && snapshot.day>=86 && !!snapshot.story?.completed?.priesthood?.acknowledged;
  function entries(day){
    if(!Number.isInteger(day)||day<1||day>3360)return [];
    const month=Math.floor((day-1)/7)%12+1, slot=(day-1)%7+1;
    return definitions.filter(d=>(!d.month||d.month===month)&&d.slots.includes(slot))
      .map(d=>({...d,rest:!!d.rest||!!d.restAt?.includes(slot)}));
  }
  function today(snapshot){
    return sacredReady(snapshot)?entries(snapshot.day):[];
  }
  function plan(items,counts,travel,fed=true){
    const active=items.filter(i=>i.kind==='meal'||i.kind==='assembly');
    if(!active.length)return 'learning';
    if(travel)return 'travel';
    if(!counts||!Object.hasOwn(counts,'camp'))return 'unknown';
    if(!(counts.camp>=1))return 'crew';
    if(active.some(i=>i.rest)&&((counts.wood||0)+(counts.stone||0)>0))return 'rest';
    if(active.some(i=>i.kind==='meal')&&!fed)return 'supplies';
    return 'observed';
  }
  function normalise(raw,day){
    const out={};
    for(const [key,r] of Object.entries(raw||{})){
      const d=Number(key);
      if(!Number.isInteger(d)||d<86||d>Math.min(day,3360)||!r||!['learning','travel','unknown','crew','rest','supplies','observed'].includes(r.status))continue;
      const due=entries(d).map(x=>x.id);
      const ids=Array.isArray(r.ids)?due.filter(id=>r.ids.includes(id)):[];
      if(!ids.length)continue;
      out[d]={ids,status:r.status,faith:r.status==='observed'?Math.max(0,Math.min(2,Number(r.faith)||0)):0,
        morale:r.status==='observed'?Math.max(0,Math.min(1,Number(r.morale)||0)):0};
    }
    return out;
  }
  function settle(snapshot,counts,travel,fed){
    const items=today(snapshot);
    if(!items.length)return null;
    const log=snapshot.observances ||= {};
    if(log[snapshot.day])return null;
    const status=plan(items,counts,travel,fed);
    let faith=0,morale=0;
    if(status==='observed'){
      // Game-only wellbeing benefit. One per date, never per overlapping rite.
      const before=MannaStory.bounded(snapshot.faith);
      const gain=items.some(i=>i.id!=='new-moon'&&(i.kind==='assembly'||i.kind==='meal'))?2:1;
      snapshot.faith=MannaStory.bounded(before+gain); faith=snapshot.faith-before;
      const m=MannaStory.morale(snapshot.tribeStats);
      for(const row of Object.values(snapshot.tribeStats||{}))row.unrest=MannaStory.bounded((row.unrest||0)-1);
      morale=Math.round((MannaStory.morale(snapshot.tribeStats)-m)*10)/10;
    }
    return log[snapshot.day]={ids:items.map(i=>i.id),status,faith,morale};
  }
  return {definitions,entries,today,sacredReady,plan,normalise,settle};
})();
