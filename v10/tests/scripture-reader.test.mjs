import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('js/game/01-boot-core.js');
const section=src.slice(src.indexOf('const SCRIPTURE_TEXT_CACHE'),src.indexOf('function scriptureToggle'));
const c=vm.createContext({});vm.runInContext(section,c);
const refs=[...read('js/game/00-story-data.js').matchAll(/"passages":\s*(\[[^\]]+\])/g)].flatMap(m=>JSON.parse(m[1]));
test('API mirror serves every authored story reference plus the historical prologue in all six offline editions',()=>{
 const refSet=new Set([...refs,'Exodus 1:11','Exodus 12:31-39','Numbers 33:3-5','Exodus 13:20-22','Exodus 14:1-2','Numbers 33:1-49']);
 const want={en:'eng_kjv',es:'spa_r09',he:'hbo_wlc',ar:'arb_vdv',web:'eng_webpb',asv:'eng_asv'};
 for(const [lang,id] of Object.entries(want)){
  const corpus=JSON.parse(read('assets/scripture/'+lang+'.json'));assert.equal(corpus.edition,id);
  for(const ref of refSet){const p=c.scriptureFromCorpus(corpus,ref);assert(p.rows.length>0,lang+': '+ref);assert(p.rows.every(r=>r.label&&r.text.trim()));}
 }
});
test('scripture ranges, precise verse text, Hebrew numbering and missing references',()=>{
 const en=JSON.parse(read('assets/scripture/en.json')),he=JSON.parse(read('assets/scripture/he.json'));
 const one=c.scriptureFromCorpus(en,'Exodus 1:11');assert.equal(one.rows.length,1);assert.match(one.rows[0].text,/taskmasters/);
 const cross=c.scriptureFromCorpus(en,'Exodus 14:30-15:2');assert.deepEqual(Array.from(cross.rows,r=>r.label),['14:30','14:31','15:1','15:2']);
 const split=c.scriptureFromCorpus(he,'Numbers 26:1');assert.deepEqual(Array.from(split.rows,r=>r.label),['25:19','26:1']);
 assert.throws(()=>c.scriptureFromCorpus(en,'Exodus 1:999'));
 assert.throws(()=>c.scriptureFromCorpus(en,'Exodus 1:11-999'));
 assert.doesNotMatch(src,/window\.open\(a\.href/);
 assert.doesNotMatch(read('index.html'),/id="musterMoses"/);
});

test('explicit Bible version is independent of interface language and NIV is online-only',()=>{
  assert.equal(c.effectiveScriptureVersion('he'),'he');
  assert.equal(c.setScriptureVersion('web'),true);
  assert.equal(c.effectiveScriptureVersion('es'),'web');
  assert.match(c.scriptureSourceUrl('Exodus 1:11','es'),/engwebpb\/EXO01.htm#V11$/);
  assert.equal(c.setScriptureVersion('asv'),true);
  assert.match(c.scriptureSourceUrl('Exodus 1:11','ar'),/version=ASV$/);
  assert.equal(c.setScriptureVersion('niv'),true);
  assert.match(c.scriptureSourceUrl('Exodus 1:11','he'),/version=NIV$/);
  assert.equal(c.setScriptureVersion('nivuk'),true);
  assert.match(c.scriptureSourceUrl('Exodus 1:11','en'),/version=NIVUK$/);
  assert.equal(c.setScriptureVersion('invalid'),false);
  c.setScriptureVersion('auto');assert.equal(c.effectiveScriptureVersion('ar'),'ar');
});
