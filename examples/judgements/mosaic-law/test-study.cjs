'use strict';
// Run with: node test-study.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function validate(files={}){
 const getFile=f=>files[f]??read(f);
 const html=getFile('index.html'), nodes={};
 const walk=n=>[n,...n.children.flatMap(walk)];
 class Element{
  constructor(tag=''){this.tag=tag;this.children=[];this.textContent='';this.value='';this.events={};this.dataset={};}
  append(n){this.children.push(n);} add(n){this.append(n);} get options(){return this.children;}
  replaceChildren(...a){this.children=a.length===1&&a[0].tag==='fragment'?[...a[0].children]:a;}
  addEventListener(e,fn){this.events[e]=fn;}
  focus(){focus=this;}
  querySelector(sel){return walk(this).find(n=>sel==='[data-study-active]'?n.dataset?.studyActive:n.dataset?.studyFeedback);}
 }
 let focus;
 const catalogue={passages:'passages.json',commandments:'commandments-index.json',cross:'scripture-cross-references.json',wilderness:'wilderness-instructions.json',timeline:'timeline.json',study:'judgement-study.json'};
 for(const [id,f] of Object.entries(catalogue)){
  const start='<script type="application/json" id="codex-'+id+'">';
  const raw=html.split(start)[1].split('</script>')[0];
  assert.deepEqual(JSON.parse(raw),JSON.parse(getFile(f)));
  (nodes['codex-'+id]=new Element()).textContent=raw;
 }
 for(const id of ['q','mode','book','out','count','wild-type','wild-help','wild-controls','stage','scope','stage-controls','scope-controls','timeline-intro','study-intro','study-type','study-controls','open-study'])nodes[id]=new Element();
 const get=id=>nodes[id], out=get('out');
 get('mode').value='all';get('stage').add(new Element('option'));
 vm.runInNewContext(html.split('<script>\n\n')[1].split('</script>')[0],{document:{getElementById:get,createElement:t=>new Element(t),createDocumentFragment:()=>new Element('fragment')},Option:class extends Element{constructor(label,value){super('option');this.textContent=label;this.value=value;}}});
 const choose=(id,value,event='change')=>{get(id).value=value;get(id).events[event]();};
 const count=(n,unit=n===1?'record':'records')=>assert.equal(get('count').textContent,n+' matching '+unit);
 const has=s=>walk(out).some(x=>x.textContent===s);
 const press=(s,where=out)=>{const b=walk(where).find(x=>x.tag==='button'&&x.textContent===s);assert.ok(b,s);b.events.click();};
 const search=s=>choose('q',s,'input');
 const data=JSON.parse(getFile('judgement-study.json'));
 count(797);
 for(const [mode,n] of [['P',248],['N',365],['passage',159],['note',22],['wilderness',25]]){choose('mode',mode);count(n);}
 choose('mode','timeline');count(12,'milestones');
 assert.ok(has('Moses addresses Israel in Moab'));
 get('open-study').events.click();count(10,'activities');assert.equal(get('scope-controls').hidden,true);
 choose('study-type','case');count(6,'activities');choose('study-type','challenge');count(4,'activities');
 choose('stage','sinai');count(1,'activity');
 choose('stage','');choose('study-type','');search('zzzero');count(0,'activities');search('');count(10,'activities');
 search('JDG-MANNA-RESERVE');press('Open activity');assert.equal(focus.textContent,'The jar kept overnight');
 let form=walk(out).find(x=>x.tag==='form'), submit=walk(form).find(x=>x.type==='submit');
 assert.equal(submit.disabled,true);form.events.submit({preventDefault(){}});
 assert.equal(has('Correct'),false);
 for(const [i,x] of data.entries.entries()){
  search(x.id);
  if(i>0)press('Open activity');
  assert.ok(x.prompts.some(has));
  form=walk(out).find(x=>x.tag==='form');
  const controls=walk(form).filter(x=>x.type==='radio');assert.equal(controls.length,3);
  for(const id of controls.map(x=>x.value).filter(id=>id!==x.answerId)){
   walk(form).find(n=>n.value===id).events.change();
   assert.equal(walk(form).find(n=>n.type==='submit').disabled,false);
   form.events.submit({preventDefault(){}});assert.ok(has('Incorrect'));assert.equal(focus.dataset.studyFeedback,'true');
   const before=walk(form).filter(n=>n.type==='radio').map(n=>n.value);
   const priorPrompt=walk(form).find(n=>n.tag==='legend').textContent;
   press('Try again');form=walk(out).find(n=>n.tag==='form');
   assert.notEqual(walk(form).find(n=>n.tag==='legend').textContent,priorPrompt);
   assert.notDeepEqual(walk(form).filter(n=>n.type==='radio').map(n=>n.value),before);
  }
  walk(form).find(x=>x.value===data.entries[i].answerId).events.change();
  form.events.submit({preventDefault(){}});assert.ok(has('Correct'));
  assert.ok(walk(out).some(n=>n.tag==='a'&&n.href===x.references[0].url));
 }
 assert.ok(walk(get('study-intro')).some(n=>n.textContent==='10 of 10 reviewed · 10 resolved in this visit'));
 search('JDG-MANNA-RESERVE');press('Review activity');
 press('Keep the sixth-day manna reserve');assert.equal(get('mode').value,'wilderness');count(1);
 press('The jar kept overnight');assert.equal(get('mode').value,'study');count(1,'activity');assert.ok(has('Correct'));
 search('CHL-CAMP-CHRONOLOGY');press('Review activity');press('Camp leaves Sinai');assert.equal(get('mode').value,'timeline');count(1,'milestone');
 return 'Verified 10 offline activities, all correct and incorrect answers, retries, references, navigation, existing catalogue counts and filters.';
}
if(require.main===module)console.log(validate());
module.exports=validate;
