/* Native scroll-snap for touch; buttons and keys drive the same scroll area.
   No autoplay, network dependencies or tracking. */
(function(){
 for(const gallery of document.querySelectorAll('[data-gameplay-gallery]')){
  const track=gallery.querySelector('.gallery-viewport');
  const slides=[...track.querySelectorAll('.gallery-slide')];
  const dots=[...gallery.querySelectorAll('[data-slide]')];
  const count=gallery.querySelector('.gallery-count');
  let active=0, timer=0;
  const rtl=()=>getComputedStyle(track).direction==='rtl';
  function mark(index){
   active=index;
   count.textContent=(index+1)+' / '+slides.length;
   dots.forEach((dot,i)=>i===index?dot.setAttribute('aria-current','true'):dot.removeAttribute('aria-current'));
  }
  function closest(){
   const rect=track.getBoundingClientRect(),center=(rect.left+rect.right)/2;
   let best=0,dist=Infinity;
   slides.forEach((slide,i)=>{ const r=slide.getBoundingClientRect(),d=Math.abs((r.left+r.right)/2-center);if(d<dist){best=i;dist=d;} });
   mark(best);
  }
  function show(index){
   index=(index+slides.length)%slides.length;
   const r=track.getBoundingClientRect(),s=slides[index].getBoundingClientRect();
   const dx=rtl()?s.right-r.right:s.left-r.left;
   track.scrollTo({left:track.scrollLeft+dx,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   mark(index);
  }
  gallery.querySelector('.gallery-prev').addEventListener('click',()=>show(active-1));
  gallery.querySelector('.gallery-next').addEventListener('click',()=>show(active+1));
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>show(i)));
  track.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(closest,120)},{passive:true});
  track.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(active+(e.key==='ArrowRight'?1:-1)*(rtl()?-1:1));}
   else if(e.key==='Home'||e.key==='End'){e.preventDefault();show(e.key==='Home'?0:slides.length-1);}
  });
  window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(closest,120)});
  mark(0);
 }
})();
