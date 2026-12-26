import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const betaReview=process.argv.includes('--preview-v10');
const version=betaReview?'v10':JSON.parse(fs.readFileSync(path.join(root,'scripts/game-version.json'),'utf8')).version;
const reviewDir=betaReview?path.join(root,'v10/playtest/review'):path.join(root,'examples');
const base=path.join(root,version),html=fs.readFileSync(path.join(reviewDir,'text-qa.html'),'utf8');
const match=html.match(/<script id="text-data" type="application\/json">([\s\S]*?)<\/script>/);
assert.ok(match,'embedded JSON');assert.ok(!match[1].includes('<'),'HTML-significant characters escaped');
const data=JSON.parse(match[1]);assert.equal(data.version,version);
const {rows,coverage}=data;assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);assert.ok(rows.length>10000);
assert.deepEqual(coverage.scanErrors,[]);
const json=f=>JSON.parse(fs.readFileSync(path.join(base,f),'utf8'));
const records=new Map(rows.map(r=>[r.source+'\0'+r.key,r]));
const manifest=json('locales/locales.json');
for(const lang of ['en','es'])for(const domain of manifest[lang].files){
 const file='locales/en/'+domain+'.json';const data=json('locales/'+lang+'/'+domain+'.json');
 for(const [key,value] of Object.entries(data))if(typeof value==='string'&&value.trim())assert.equal(records.get(file+'\0'+key)?.['source'+(lang==='en'?'En':'Es')],value,file+' · '+key+' · '+lang);
}
for(const file of fs.readdirSync(path.join(base,'locales/events/en')).filter(x=>x.endsWith('.json'))){
 const en='locales/events/en/'+file,es='locales/events/es/'+file;
 for(const lang of ['en','es'])for(const [key,value] of Object.entries(json(lang==='en'?en:es))){
  if(typeof value==='string'&&value.trim())assert.equal(records.get(en+'\0'+key)?.[lang],value,lang+' · '+key);
 }
}
const es=json('locales/es/judgement/scripture.json');
let lawCount=0;
for(const file of fs.readdirSync(path.join(base,'city-gate/data/laws')).filter(f=>f.endsWith('.json'))){
 const source='city-gate/data/laws/'+file;
 for(const law of json(source).laws||[]){
  lawCount++;const row=records.get(source+'\0'+law.id+'/excerpt');assert.ok(row,'law '+law.id);
  assert.equal(row.en,law.excerpt);assert.equal(row.es,es[law.id]);assert.ok(row.reference.includes(law.reading||law.reference));
 }
}
assert.equal(lawCount,613);assert.equal(rows.filter(r=>r.kind==='Scripture excerpt').length,lawCount);
assert.ok(rows.some(r=>r.sources.some(x=>x.startsWith('js/lore/locations.json'))));
assert.ok(rows.some(r=>r.sources.some(x=>x.startsWith('js/locations-route.js'))));
assert.ok(rows.some(r=>r.kind==='Source-only candidate'&&r.sources.some(x=>x.includes(':'))));
console.log('Text QA inventory validated:',rows.length,'stable unique entries, every active locale and annual event string matched, all 613 English/Spanish law excerpt fields, no source scan errors.');

// Independent Hebrew RTL inventory: preserve the source identity and show
// missing values honestly until the corresponding translation exists.
const heHtml=fs.readFileSync(path.join(reviewDir,'text-qa-he.html'),'utf8');
assert.match(heHtml,/<html lang="he" dir="rtl">/);
assert.match(heHtml,/manna-text-qa-he-review-v1/);
assert.match(html,/href="text-qa-he.html"/);
const heMatch=heHtml.match(/<script id="text-data" type="application\/json">([\s\S]*?)<\/script>/);
assert.ok(heMatch);assert.ok(!heMatch[1].includes('<'));
const he=JSON.parse(heMatch[1]);
assert.equal(he.version,version);
assert.deepEqual(he.rows.map(r=>r.id),rows.map(r=>r.id),'English/Spanish and Hebrew inventories share stable source keys');
assert.equal(he.coverage.heRecorded,he.rows.filter(r=>typeof r.he==='string'&&r.he.trim()).length);
assert.equal(he.coverage.heActiveRecorded,he.rows.filter(r=>r.kind==='Active locale'&&r.he).length);
assert.equal(he.coverage.heExcerpts,he.rows.filter(r=>r.kind==='Scripture excerpt'&&r.he).length);
for(const r of he.rows){
 assert.ok(r.he===null||typeof r.he==='string');
 if(!r.he)assert.ok(r.issues.includes('Hebrew missing / fallback'),'absent Hebrew value explicitly marked '+r.id);
 if(r.heSource&&r.he&&r.kind==='Annual event locale')assert.equal(json(r.heSource)[r.key],r.he);
 if(r.heSource&&r.he&&r.kind==='Scripture excerpt'){assert.equal(json(r.heSource)[r.key.split('/')[0]],r.he);if(r.heReference)assert.equal(json('locales/he/judgement/scripture-references.json')[r.key.split('/')[0]],r.heReference);}
}
const heEffective={};
for(const domain of (manifest.he?.files||manifest.en.files)){
 const f='locales/he/'+domain+'.json';
 if(fs.existsSync(path.join(base,f)))Object.assign(heEffective,json(f));
}
for(const r of he.rows.filter(r=>r.kind==='Active locale'))
 if(typeof heEffective[r.key]==='string'&&heEffective[r.key].trim())assert.equal(r.he,heEffective[r.key]);
console.log('Hebrew QA inventory validated:',he.rows.length,'stable source IDs,',he.coverage.heRecorded,'recorded values,',he.coverage.heExcerpts,'Hebrew excerpts, explicit missing states and an independent review schema.');

{
// Independent Arabic RTL inventory: preserve the source identity and show
// missing values honestly until the corresponding translation exists.
const arHtml=fs.readFileSync(path.join(reviewDir,'text-qa-ar.html'),'utf8');
assert.match(arHtml,/<html lang="ar" dir="rtl">/);
assert.match(arHtml,/manna-text-qa-ar-review-v1/);
assert.match(html,/href="text-qa-ar.html"/);
const arMatch=arHtml.match(/<script id="text-data" type="application\/json">([\s\S]*?)<\/script>/);
assert.ok(arMatch);assert.ok(!arMatch[1].includes('<'));
const ar=JSON.parse(arMatch[1]);
assert.equal(ar.version,version);
assert.deepEqual(ar.rows.map(r=>r.id),rows.map(r=>r.id),'English/Spanish and Arabic inventories share stable source keys');
assert.equal(ar.coverage.arRecorded,ar.rows.filter(r=>typeof r.ar==='string'&&r.ar.trim()).length);
assert.equal(ar.coverage.arActiveRecorded,ar.rows.filter(r=>r.kind==='Active locale'&&r.ar).length);
assert.equal(ar.coverage.arExcerpts,ar.rows.filter(r=>r.kind==='Scripture excerpt'&&r.ar).length);
for(const r of ar.rows){
 assert.ok(r.ar===null||typeof r.ar==='string');
 if(!r.ar)assert.ok(r.issues.includes('Arabic missing / fallback'),'absent Arabic value explicitly marked '+r.id);
 if(r.arSource&&r.ar&&r.kind==='Annual event locale')assert.equal(json(r.arSource)[r.key],r.ar);
 if(r.arSource&&r.ar&&r.kind==='Scripture excerpt'){assert.equal(json(r.arSource)[r.key.split('/')[0]],r.ar);if(r.arReference)assert.equal(json('locales/ar/judgement/scripture-references.json')[r.key.split('/')[0]],r.arReference);}
}
const arEffective={};
for(const domain of (manifest.ar?.files||manifest.en.files)){
 const f='locales/ar/'+domain+'.json';
 if(fs.existsSync(path.join(base,f)))Object.assign(arEffective,json(f));
}
for(const r of ar.rows.filter(r=>r.kind==='Active locale'))
 if(typeof arEffective[r.key]==='string'&&arEffective[r.key].trim())assert.equal(r.ar,arEffective[r.key]);
console.log('Arabic QA inventory validated:',ar.rows.length,'stable source IDs,',ar.coverage.arRecorded,'recorded values,',ar.coverage.arExcerpts,'Arabic excerpts, explicit missing states and an independent review schema.');

}
