/* Journey navigation: the route is transient player input, never an authority
   for terrain or a saved progression flag. Existing collision and interaction
   functions remain the source of truth. */
const JourneyPath = (() => {
  const point=(x,y)=>({x,y});
  function segment(a,b,canMove){
    const count=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.2));
    let from=a;
    for(let i=1;i<=count;i++){
      const to=point(a.x+(b.x-a.x)*i/count,a.y+(b.y-a.y)*i/count);
      if(!canMove(from,to.x,to.y))return false;
      // Check both orthogonal crossings at a corner, not just the diagonal
      // landing cell; a route cannot squeeze through a water/cliff corner.
      if(Math.floor(from.x)!==Math.floor(to.x)&&Math.floor(from.y)!==Math.floor(to.y)){
        const h=point(to.x,from.y),v=point(from.x,to.y);
        if(!canMove(from,h.x,h.y)||!canMove(from,v.x,v.y)||!canMove(h,to.x,to.y)||!canMove(v,to.x,to.y))return false;
      }
      from=to;
    }
    return true;
  }
  function find(start,target,{size,walk,canMove,radius=0}){
    if(![start.x,start.y,target.x,target.y].every(Number.isFinite)||!Number.isInteger(size)||size<3)return null;
    const ix=Math.floor(start.x),iy=Math.floor(start.y);
    const inside=(x,y)=>x>=1&&y>=1&&x<size-1&&y<size-1;
    if(!inside(ix,iy)||!walk(start.x,start.y))return null;
    const direct=radius>0&&Math.hypot(start.x-target.x,start.y-target.y)<=radius?start:target;
    if(walk(direct.x,direct.y)&&segment(start,direct,canMove))return [point(direct.x,direct.y)];
    const tx=Math.floor(target.x),ty=Math.floor(target.y);
    const goal=(x,y)=>radius>0?Math.hypot(x+.5-target.x,y+.5-target.y)<=radius:x===tx&&y===ty;
    if(!radius&&(!inside(tx,ty)||!walk(target.x,target.y)))return null;
    const id=(x,y)=>x*size+y, parent=new Int32Array(size*size).fill(-1),q=new Int32Array(size*size);
    const first=id(ix,iy);parent[first]=first;q[0]=first;
    let head=0,tail=1,found=-1;
    while(head<tail){
      const key=q[head++],x=Math.floor(key/size),y=key%size,from=key===first?start:point(x+.5,y+.5);
      if(goal(x,y)&&walk(from.x,from.y)){found=key;break}
      // Cardinal edges respect the runtime height transition and occupancy.
      for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
        const a=x+dx,b=y+dy;if(!inside(a,b))continue;
        const next=id(a,b);if(parent[next]!==-1||!walk(a+.5,b+.5)||!segment(from,point(a+.5,b+.5),canMove))continue;
        parent[next]=key;q[tail++]=next;
      }
    }
    if(found<0)return null;
    const raw=[];
    for(let cur=found;cur!==first;cur=parent[cur])raw.push(point(Math.floor(cur/size)+.5,cur%size+.5));
    raw.reverse();
    if(!radius)raw.push(point(target.x,target.y));
    if(!raw.length)return [point(start.x,start.y)];
    // Greedy line-of-sight simplification makes open-ground walking natural
    // while validating every shortcut with the same conservative sampler.
    const path=[];let at=start,i=0;
    while(i<raw.length){
      let best=i;
      if(!segment(at,raw[i],canMove))return null;
      for(let j=i+1;j<Math.min(raw.length,i+32);j++){
        if(!segment(at,raw[j],canMove))break;best=j;
      }
      at=raw[best];path.push(at);i=best+1;
    }
    return path;
  }
  return {find,segment};
})();

let journeyTouchMode='tap',journeyFreeCamera=false;
const journeyStick={x:0,y:0,id:null};
const journeyCoarseMedia=matchMedia('(pointer: coarse)');
function journeyTouchDevice(){return journeyCoarseMedia.matches||navigator.maxTouchPoints>0;}
function journeyFieldAvailable(){
  return state.mode==='playing'&&state.clickMode==='walk'&&!state.buildMode&&!state.layoutEdit&&!campPlanningPaused()&&!musterState&&!state.raidAlarm;
}
function cancelJourneyRoute(){
  const p=state.player;
  if(!p)return;
  p.journeyRoute=null;p.journeyTarget=null;p.tx=null;p.ty=null;p.moving=false;
}
function clearJourneyStick(){
  journeyStick.x=journeyStick.y=0;journeyStick.id=null;
  const knob=$('journeyStickKnob');if(knob)knob.style.transform='';
}
function journeyTargetAt(target){
  if(!target)return null;
  switch(target.type){
    case 'station':return currentStation()===target.ref?target.ref:null;
    case 'citizen':return people.includes(target.ref)?target.ref:null;
    case 'wood':return state.trial&&woodNodes.includes(target.ref)&&target.ref.wood>0?target.ref:null;
    case 'rock':return state.trial&&rockNodes.includes(target.ref)&&target.ref.stone>0?target.ref:null;
    case 'foe':return foeCamps.includes(target.ref)?target.ref:null;
    case 'market':return {x:CAMP.x+2.9,y:CAMP.y-2.3};
    case 'fire':return {x:CAMP.x,y:CAMP.y};
    case 'water':return waterTiles.includes(target.ref)?target.ref:null;
    default:return null;
  }
}
function journeyPickInteraction(x,y){
  let best=null,distance=Infinity;
  const consider=(type,ref,threshold,range)=>{
    const target={type,ref,range},pos=journeyTargetAt(target);if(!pos)return;
    const d=Math.hypot(pos.x-x,pos.y-y);
    if(d<threshold&&d<distance){distance=d;best=target;}
  };
  const station=currentStation();if(station)consider('station',station,2,TUNE.stationRadius-.15);
  consider('market',null,1.2,2.1);consider('fire',null,1.25,TUNE.fireRadius-.2);
  if(Math.hypot(FIREP.x-x,FIREP.y-y)<1.1&&distance>1.1){best={type:'fire',ref:null,range:TUNE.fireRadius-.2};distance=1.1;}
  for(const fc of foeCamps)consider('foe',fc,1.5,3);
  for(const c of people)consider('citizen',c,.6,1.4);
  // Source access is still crew-driven in a campaign. The water interaction
  // gives the existing assignment explanation, not a free resource pickup.
  if(blocked(x,y))for(const w of waterTiles)consider('water',w,1.05,1.95);
  if(state.trial){for(const n of woodNodes)consider('wood',n,.9,1.8);for(const n of rockNodes)consider('rock',n,.9,1.8);}
  return best;
}
function journeyRouteTo(x,y,target=null){
  const p=state.player,pos=target?journeyTargetAt(target):{x,y};
  if(!pos)return false;
  const path=JourneyPath.find(p,pos,{size:N,walk:(a,b)=>!blocked(a,b),canMove:canStep,radius:target?.range||0});
  cancelJourneyRoute();
  if(!path){say(t('No safe walking route. Tap another destination.'));return false;}
  p.journeyRoute={points:path,goal:path[path.length-1]};p.journeyTarget=target;
  p.tx=path[0].x;p.ty=path[0].y;
  state.keys={};journeyFreeCamera=false;camX=camY=0;
  playSfx('click',.12);
  return true;
}
function journeyCompleteInteraction(target){
  if(!target||!journeyFieldAvailable())return;
  const pos=journeyTargetAt(target),p=state.player;
  if(!pos||Math.hypot(pos.x-p.x,pos.y-p.y)>target.range+.05){
    say(t('The target is no longer within reach. Tap it again.'));return;
  }
  if(target.type==='station'){checkStation();return;}
  state.interaction=target.type==='citizen'?{type:'citizen',citizen:target.ref}
    :target.type==='foe'?{type:'foe',foe:target.ref}
    :['wood','rock'].includes(target.type)?{type:target.type,node:target.ref}
    :{type:target.type};
  interact();
}
function advanceJourneyRoute(distance){
  const p=state.player,route=p.journeyRoute;
  if(!route)return false;
  if(p.tx==null||!journeyFieldAvailable()){cancelJourneyRoute();return false;}
  let moved=false;
  while(distance>1e-6&&route.points.length){
    const next=route.points[0],dx=next.x-p.x,dy=next.y-p.y,d=Math.hypot(dx,dy);
    if(d<.025){route.points.shift();continue;}
    const step=Math.min(d,distance),to={x:p.x+dx/d*step,y:p.y+dy/d*step};
    if(!JourneyPath.segment(p,to,canStep)){
      cancelJourneyRoute();say(t('The walking route is blocked. Tap another destination.'));return moved;
    }
    p.x=to.x;p.y=to.y;moved=true;distance-=step;
    if(step>=d-1e-7)route.points.shift();
  }
  if(route.points.length){p.tx=route.points[0].x;p.ty=route.points[0].y;}
  else{const target=p.journeyTarget;cancelJourneyRoute();journeyCompleteInteraction(target);}
  return moved;
}
function translateJourneyRoute(dx,dy){
  const p=state.player,r=p.journeyRoute;
  if(!r)return;
  // Goal aliases the final waypoint; translate each object just once.
  for(const item of new Set([...r.points,r.goal])){item.x+=dx;item.y+=dy;}
  if(p.tx!=null){p.tx+=dx;p.ty+=dy;}
}
function drawJourneyDestination(){
  const route=state.player.journeyRoute;
  if(!route||!journeyFieldAvailable())return;
  g.save();
  const screen=W2S(route.goal.x,route.goal.y);
  if(screen.z>=-1&&screen.z<=1&&screen.x>-30&&screen.x<W+30&&screen.y>-30&&screen.y<H+30){
    g.lineWidth=2.5;g.strokeStyle='#f8d67b';g.fillStyle='#302418bb';
    g.beginPath();g.ellipse(screen.x,screen.y,15,9,0,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='#ffe9a6';g.beginPath();g.moveTo(screen.x,screen.y-11);g.lineTo(screen.x-6,screen.y-24);g.lineTo(screen.x+6,screen.y-24);g.closePath();g.fill();
  }
  // Small breadcrumbs distinguish a routed walk from a straight-line promise.
  g.fillStyle='#f8d67baa';
  for(const p of route.points.slice(0,-1).slice(0,12)){const s=W2S(p.x,p.y);if(s.z>=-1&&s.z<=1){g.beginPath();g.arc(s.x,s.y,2.4,0,Math.PI*2);g.fill();}}
  g.restore();
}
let journeyFeedbackTimer=null;
function clearJourneyActionFeedback(){
  if(journeyFeedbackTimer!==null){clearTimeout(journeyFeedbackTimer);journeyFeedbackTimer=null;}
  const el=$('journeyActionFeedback');if(el&&!el.hidden){el.hidden=true;el.textContent='';}
}
function showJourneyActionFeedback(result){
  if(!result?.message)return;
  const el=$('journeyActionFeedback');if(!el)return;
  if(journeyFeedbackTimer!==null)clearTimeout(journeyFeedbackTimer);
  el.classList.toggle('unavailable',!result.ok);el.classList.add('dismissible-notice');el.hidden=false;el.textContent='';
  const message=document.createElement('span');message.className='notice-message';message.textContent=result.message;el.append(message);
  const close=document.createElement('button');close.type='button';close.className='notice-close';close.setAttribute('aria-label',t('Close'));close.textContent='×';el.append(close);
  el.onclick=()=>{clearJourneyActionFeedback();if(typeof layoutMobileField==='function')layoutMobileField(true);};
  journeyFeedbackTimer=setTimeout(clearJourneyActionFeedback,4200);
  if(typeof layoutMobileField==='function')layoutMobileField(true);
}
function journeyFocusIssue(){
  return !journeyFreeCamera&&Math.hypot(camX,camY)<.05&&Math.abs(zoomT3-1.7)<.01?t('Already centred on Moses.'):''; 
}
function syncJourneyActionButton(id,action,issue){
  const button=$(id);if(!button)return;
  const blocked=String(!!issue);
  if(button.getAttribute('aria-disabled')!==blocked)button.setAttribute('aria-disabled',blocked);
  const title=t(action)+(issue?' · '+issue:'');
  if(button.title!==title)button.title=title;
}
function journeyInteractionLabel(it){
  switch(it?.type){
    case 'citizen':return 'Offer counsel';
    case 'raider':return 'Defend';
    case 'foe':return 'War council';
    case 'wood':return 'Gather wood';
    case 'rock':return 'Gather stone';
    case 'market':return 'Open market';
    case 'fire':return 'Warm up';
    case 'water':return state.trial?'Fill waterskin':'Water source';
    default:return '';
  }
}
function sameJourneyInteraction(a,b){
  return !!a&&!!b&&a.type===b.type&&a.citizen===b.citizen&&a.raider===b.raider&&a.foe===b.foe&&a.node===b.node;
}
function syncJourneyTouchControls(){
  const panel=$('journeyTouchControls'),stick=$('journeyStick');if(!panel||!stick)return;
  const available=journeyFieldAvailable(),visible=available&&journeyTouchDevice();
  panel.hidden=!visible;stick.hidden=!visible||journeyTouchMode!=='stick';
  if(!available){cancelJourneyRoute();clearJourneyStick();journeyFreeCamera=false;clearJourneyActionFeedback();}
  if(visible){
    syncJourneyActionButton('journeyTouchFocus','Recenter on Moses',journeyFocusIssue());
    syncJourneyActionButton('journeyTouchEat','Eat',eatIssue());
    syncJourneyActionButton('journeyTouchDrink','Drink',drinkIssue());
  }
  const action=$('journeyTouchInteract'),label=journeyInteractionLabel(state.interaction);
  if(action){
    action.hidden=!visible||!label;
    if(visible&&label){
      const translated=t(label),caption=$('journeyTouchInteractLabel');
      if(caption&&caption.textContent!==translated)caption.textContent=translated;
      const badge=action.querySelector('kbd'),key=typeof KEYS!=='undefined'?keyLabel(KEYS.interact):'E';
      if(badge&&badge.textContent!==key)badge.textContent=key;
      action.dataset.interaction=state.interaction.type;
      if(action.title!==translated)action.title=translated;
      if(action.getAttribute('aria-label')!==translated)action.setAttribute('aria-label',translated);
    }
  }
}
function setJourneyTouchMode(mode){
  journeyTouchMode=mode==='stick'?'stick':'tap';clearJourneyStick();
  const select=$('setJourneyTouchMode');if(select)select.value=journeyTouchMode;
  syncJourneyTouchControls();
}
function journeyTapAt(sx,sy){
  const w=screenToWorld(sx,sy);
  const defense=screenDefenseAt(sx,sy,w);if(defense){cancelJourneyRoute();selectPlacedDefense(defense);return true;}
  const raider=raiders.find(r=>Math.hypot(r.x-w.x,r.y-w.y)<1.6);if(raider){cancelJourneyRoute();openRaidDefense(raider);return true;}
  const target=journeyPickInteraction(w.x,w.y);
  return journeyRouteTo(w.x,w.y,target);
}
/* Pointer ownership is restricted to free Journey movement. Build placement,
   tactical scenes, map panels and the existing mouse handler remain separate. */
const journeyTouches=new Map();let journeyGesture=null;
function touchPair(){
  const [a,b]=[...journeyTouches.values()];
  return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)}:null;
}
function journeyTouchDown(e){
  if(e.pointerType!=='touch'||(!journeyFieldAvailable()&&!journeyTouches.size))return;
  e.preventDefault();e.stopImmediatePropagation();
  try{cv.setPointerCapture(e.pointerId)}catch{}
  const p={x:e.clientX,y:e.clientY};journeyTouches.set(e.pointerId,p);
  if(journeyTouches.size===1)journeyGesture={start:p,last:p,drag:false,multi:false,pair:null};
  if(journeyTouches.size>1){journeyGesture.multi=true;journeyGesture.drag=true;journeyGesture.pair=touchPair();cancelJourneyRoute();journeyFreeCamera=true;}
}
function journeyTouchMove(e){
  if(!journeyTouches.has(e.pointerId))return;
  e.preventDefault();e.stopImmediatePropagation();
  const p={x:e.clientX,y:e.clientY};journeyTouches.set(e.pointerId,p);
  if(!journeyGesture||!journeyFieldAvailable())return;
  if(journeyTouches.size>=2){
    const pair=touchPair(),prior=journeyGesture.pair;
    if(prior&&pair.span>10&&prior.span>10){zoomView(mathClamp(pair.span/prior.span,.8,1.25));panView(pair.x-prior.x,pair.y-prior.y);}
    journeyGesture.pair=pair;return;
  }
  if(!journeyGesture.drag&&Math.hypot(p.x-journeyGesture.start.x,p.y-journeyGesture.start.y)>9){
    journeyGesture.drag=true;cancelJourneyRoute();journeyFreeCamera=true;
  }
  if(journeyGesture.drag)panView(p.x-journeyGesture.last.x,p.y-journeyGesture.last.y);
  journeyGesture.last=p;
}
function mathClamp(n,min,max){return Math.max(min,Math.min(max,n));}
function journeyTouchEnd(e){
  if(!journeyTouches.has(e.pointerId))return;
  e.preventDefault();e.stopImmediatePropagation();
  const gesture=journeyGesture,wasSingle=journeyTouches.size===1;journeyTouches.delete(e.pointerId);
  if(wasSingle){
    if(e.type==='pointerup'&&gesture&&!gesture.drag&&!gesture.multi&&journeyFieldAvailable()){
      const r=cv.getBoundingClientRect();journeyTapAt(e.clientX-r.left,e.clientY-r.top);
    }
    journeyGesture=null;
  }else if(gesture){gesture.multi=true;gesture.drag=true;gesture.pair=touchPair();gesture.last=[...journeyTouches.values()][0];}
}
for(const [name,fn] of [['pointerdown',journeyTouchDown],['pointermove',journeyTouchMove],['pointerup',journeyTouchEnd],['pointercancel',journeyTouchEnd],['lostpointercapture',journeyTouchEnd]])cv.addEventListener(name,fn,{capture:true,passive:false});
function updateJourneyStick(e){
  if(!journeyFieldAvailable()||journeyStick.id!==e.pointerId)return;
  const rect=$('journeyStick').getBoundingClientRect(),dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2),limit=rect.width*.32;
  const length=Math.hypot(dx,dy),scale=length>limit?limit/length:1;
  journeyStick.x=length<5?0:dx*scale/limit;journeyStick.y=length<5?0:dy*scale/limit;
  $('journeyStickKnob').style.transform='translate('+Math.round(dx*scale)+'px,'+Math.round(dy*scale)+'px)';
}
$('journeyStick').addEventListener('pointerdown',e=>{
  if(!journeyFieldAvailable()||journeyStick.id!=null)return;
  e.preventDefault();cancelJourneyRoute();journeyFreeCamera=false;camX=camY=0;
  journeyStick.id=e.pointerId;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}updateJourneyStick(e);
});
$('journeyStick').addEventListener('pointermove',updateJourneyStick);
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('journeyStick').addEventListener(name,e=>{if(journeyStick.id===e.pointerId)clearJourneyStick()});
window.addEventListener('blur',()=>{clearJourneyStick();journeyTouches.clear();journeyGesture=null;});
$('journeyTouchEat').addEventListener('click',()=>{if(journeyFieldAvailable()){showJourneyActionFeedback(eat());syncJourneyTouchControls();}});
$('journeyTouchDrink').addEventListener('click',()=>{if(journeyFieldAvailable()){showJourneyActionFeedback(drink());syncJourneyTouchControls();}});
$('journeyTouchInteract').addEventListener('click',()=>{if(journeyFieldAvailable()){
    const requested=state.interaction;
    cancelJourneyRoute();updateInteraction();
    if(sameJourneyInteraction(requested,state.interaction))interact();
    else showJourneyActionFeedback({ok:false,message:t('The target is no longer within reach. Tap it again.')});
    updateInteraction();syncJourneyTouchControls();
  }});
$('journeyTouchFocus').addEventListener('click',()=>{if(journeyFieldAvailable()){
  const issue=journeyFocusIssue();
  if(!issue)focusPlayer();
  showJourneyActionFeedback({ok:!issue,message:issue||t('View centred on Moses.')});
  syncJourneyTouchControls();
}});
$('setJourneyTouchMode').addEventListener('change',e=>{setJourneyTouchMode(e.target.value);saveAppSettings()});
