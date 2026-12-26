import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const betaReview=process.argv.includes('--preview-v10');
const version=betaReview?'v10':JSON.parse(fs.readFileSync(path.join(root,'scripts/game-version.json'),'utf8')).version;
const reviewDir=betaReview?path.join(root,'v10/playtest/review'):path.join(root,'examples');
const html=fs.readFileSync(path.join(reviewDir,'dialogue-review.html'),'utf8');
const data=JSON.parse(html.split('<script id="data" type="application/json">')[1].split('</script>')[0]);
const c=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(root,version,'js/game/00-story-data.js'),'utf8'),c);
const story=vm.runInContext('STORY_SEQUENCE',c);
const byId=new Map(data.cards.map(x=>[x.id,x]));
assert.equal(data.version,version);assert.equal(byId.size,data.cards.length);
for(const e of story){
 const card=byId.get('story:'+e.id);assert.ok(card,e.id);assert.equal(card.earliest,e.day);
 assert.deepEqual(card.options.map(o=>o.id),Array.from(e.choices,o=>o.id));
 assert.ok(card.options.every(o=>o.feedback.en&&o.feedback.es&&o.label.en&&o.label.es),e.id+' feedback');
}
const legal=data.cards.filter(x=>x.type==='City Gate case');
assert.equal(legal.length,data.meta.variantCount);assert.equal(new Set(legal.map(c=>c.sig)).size,legal.length);
assert.equal(new Set(legal.map(c=>c.template)).size,data.meta.templateCount);
assert.ok(legal.every(c=>c.options.filter(o=>o.correct===true).length===1&&c.options.every(o=>o.feedback.en&&o.feedback.es)));
const counts=new Map();for(const r of data.sample){assert.ok(byId.has(r.id),r.id);assert.ok(r.day>=1&&r.day<=data.meta.actualDays);if(!r.opportunity)counts.set(r.id,(counts.get(r.id)||0)+1);}
assert.equal(data.sample.filter(r=>r.caseCard).length,data.meta.actualPetitions);
assert.ok(data.sample.filter(r=>r.caseCard).every(r=>r.caseCard.options.some(o=>o.id===r.choice)));
for(const card of data.cards)assert.equal(card.sampleDays.length,counts.get(card.id)||0,card.id);
for(const group of ['Attacks','Defends','Judgements','Journeys','Campings','Story events','Reports'])assert.ok(data.cards.some(c=>c.group===group),group);
assert.ok(data.copy.some(r=>r.sources.some(s=>s.includes('city-gate template'))));
assert.ok(data.copy.some(r=>r.key==='story.exodus-passover.prompt'&&r.text.en!==r.key));
assert.ok(fs.readFileSync(path.join(reviewDir,'index.html'),'utf8').includes('href="dialogue-review.html"'));
console.log('Dialogue catalogue verified:',data.cards.length,'cards,',legal.length,'unique legal variants,',data.copy.length,'source text entries,',data.sample.length,'timeline records.');
