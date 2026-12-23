import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const version=JSON.parse(fs.readFileSync(path.join(root,'scripts/game-version.json'),'utf8')).version;
const base=path.join(root,version),html=fs.readFileSync(path.join(root,'examples/text-qa.html'),'utf8');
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
