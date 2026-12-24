/* Persistent, proportional mobile scroll cues. Native scroll/swipe remains unchanged.
   Rails are viewport overlays, so they never consume space or scroll away with content. */
(function(root){
  'use strict';
  function thumb(view, content, offset, track, minSize=18){
    if(view<=0 || content-view<=2 || track<=0)return null;
    const length=Math.min(track,Math.max(minSize,track*view/content));
    const progress=Math.max(0,Math.min(1,offset/(content-view)));
    return {length,position:(track-length)*progress};
  }
  function intersect(a,b){
    return {left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)};
  }
  if(typeof module==='object'&&module.exports){module.exports={thumb,intersect};return;}
  if(!root.document)return;
  const doc=root.document;
  const mobile=root.matchMedia('(max-width:760px), (max-width:1024px) and (pointer:coarse)');
  const layer=doc.createElement('div');
  layer.id='manna-scroll-cues';
  layer.setAttribute('aria-hidden','true');
  doc.body.appendChild(layer);
  const roots=[...doc.querySelectorAll('.overlay'),...doc.querySelectorAll('#hudPanel,#stageMenu')];
  const cueMap=new Map();
  const observed=new Set();
  let pending=false,refreshNeeded=true,candidates=[];
  const scrollable=v=>v==='auto'||v==='scroll'||v==='overlay';
  const clips=v=>v!=='visible';
  function schedule(refresh=false){
    refreshNeeded ||= refresh;
    if(!pending){pending=true;root.requestAnimationFrame(update);}
  }
  const resize=typeof root.ResizeObserver==='function'?new ResizeObserver(()=>schedule(true)):null;
  function rootsToScan(){
    const open=roots.filter(el=>el.matches('.overlay.open')&&el.getClientRects().length);
    if(open.length){
      const top=open.reduce((a,b)=>Number(getComputedStyle(a).zIndex)>Number(getComputedStyle(b).zIndex)?a:b);
      return [top];
    }
    return roots.filter(el=>!el.matches('.overlay'));
  }
  function scan(){
    const next=new Set();
    candidates=[];
    for(const panel of rootsToScan()){
      next.add(panel);
      for(const el of [panel,...panel.querySelectorAll('*')]){
        if(!el.clientHeight||!el.clientWidth||!el.getClientRects().length||!(el instanceof HTMLElement))continue;
        // Determine real scroll containers, including nested city-gate views and horizontal tabs.
        const style=getComputedStyle(el);
        if(!scrollable(style.overflowY)&&!scrollable(style.overflowX))continue;
        next.add(el);
        for(const child of el.children)next.add(child);
        candidates.push(el);
      }
    }
    if(resize){
      for(const el of observed)if(!next.has(el)){resize.unobserve(el);observed.delete(el);}
      for(const el of next)if(!observed.has(el)){resize.observe(el);observed.add(el);}
    }
  }
  function visibleBounds(el){
    const rect=el.getBoundingClientRect();
    let box={left:rect.left+el.clientLeft,top:rect.top+el.clientTop,right:rect.left+el.clientLeft+el.clientWidth,bottom:rect.top+el.clientTop+el.clientHeight};
    const viewport=root.visualViewport;
    const screen={left:viewport?.offsetLeft||0,top:viewport?.offsetTop||0,right:(viewport?.offsetLeft||0)+(viewport?.width||doc.documentElement.clientWidth),bottom:(viewport?.offsetTop||0)+(viewport?.height||doc.documentElement.clientHeight)};
    box=intersect(box,screen);
    for(let parent=el.parentElement;parent&&parent!==doc.body;parent=parent.parentElement){
      const style=getComputedStyle(parent);
      if(style.visibility==='hidden'||style.display==='none')return null;
      if(!clips(style.overflowX)&&!clips(style.overflowY))continue;
      const r=parent.getBoundingClientRect();
      box=intersect(box,{left:clips(style.overflowX)?r.left+parent.clientLeft:-Infinity,right:clips(style.overflowX)?r.left+parent.clientLeft+parent.clientWidth:Infinity,top:clips(style.overflowY)?r.top+parent.clientTop:-Infinity,bottom:clips(style.overflowY)?r.top+parent.clientTop+parent.clientHeight:Infinity});
    }
    return box.right-box.left>=12&&box.bottom-box.top>=15?box:null;
  }
  function createCue(el,axis){
    const cue=doc.createElement('div');
    cue.className='manna-scroll-cue manna-scroll-cue-'+axis;
    cue.appendChild(doc.createElement('i'));
    layer.appendChild(cue);
    if(!cueMap.has(el))cueMap.set(el,{});
    cueMap.get(el)[axis]=cue;
    return cue;
  }
  function removeUnseen(seen){
    for(const [el,cues] of cueMap){
      for(const axis of ['x','y']){
        if(cues[axis]&&!seen.has(cues[axis])){cues[axis].remove();delete cues[axis];}
      }
      if(!cues.x&&!cues.y)cueMap.delete(el);
    }
  }
  function update(){
    pending=false;
    const seen=new Set();
    if(!mobile.matches){
      removeUnseen(seen);for(const el of observed)resize?.unobserve(el);observed.clear();candidates=[];refreshNeeded=true;return;
    }
    if(refreshNeeded){refreshNeeded=false;scan();}
    for(const el of candidates){
      if(!el.isConnected||!el.getClientRects().length)continue;
      const style=getComputedStyle(el);
      if(style.visibility==='hidden'||style.display==='none')continue;
      const bounds=visibleBounds(el);
      if(!bounds)continue;
      for(const axis of ['x','y']){
        const y=axis==='y';
        if(!scrollable(y?style.overflowY:style.overflowX))continue;
        const track=(y?bounds.bottom-bounds.top:bounds.right-bounds.left)-8;
        const geometry=thumb(y?el.clientHeight:el.clientWidth,y?el.scrollHeight:el.scrollWidth,y?el.scrollTop:Math.abs(el.scrollLeft),track);
        if(!geometry)continue;
        // A modal or sticky sibling covering the rail should not reveal its underlying cue.
        const rtl=style.direction==='rtl';
        const px=y?(rtl?bounds.left+4:bounds.right-4):(bounds.left+bounds.right)/2;
        const py=y?(bounds.top+bounds.bottom)/2:bounds.bottom-4;
        const hit=doc.elementFromPoint(px,py);
        if(hit&&!el.contains(hit)&&!hit.contains(el))continue;
        const cue=cueMap.get(el)?.[axis]||createCue(el,axis);
        Object.assign(cue.style,{left:(y?(rtl?bounds.left+2:bounds.right-5):bounds.left+4)+'px',top:(y?bounds.top+4:bounds.bottom-5)+'px',width:(y?3:track)+'px',height:(y?track:3)+'px'});
        Object.assign(cue.firstChild.style,y?{top:geometry.position+'px',height:geometry.length+'px'}:{left:(rtl?track-geometry.length-geometry.position:geometry.position)+'px',width:geometry.length+'px'});
        seen.add(cue);
      }
    }
    removeUnseen(seen);
  }
  if(typeof root.MutationObserver==='function'){
    const mutation=new MutationObserver(records=>{
      if(records.some(r=>(r.target.closest?.('.overlay')||r.target.parentElement?.closest('.overlay'))||r.type==='childList'||(r.type==='attributes'&&r.attributeName!=='style')))schedule(true);
    });
    for(const panel of roots)mutation.observe(panel,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden','open']});
  }
  doc.addEventListener('scroll',()=>schedule(),true);
  root.addEventListener('resize',()=>schedule(true),{passive:true});
  root.visualViewport?.addEventListener('resize',()=>schedule(true),{passive:true});
  root.visualViewport?.addEventListener('scroll',()=>schedule(),{passive:true});
  mobile.addEventListener?.('change',()=>schedule(true));
  doc.fonts?.ready.then(()=>schedule(true));
  schedule(true);
})(typeof window!=='undefined'?window:globalThis);
