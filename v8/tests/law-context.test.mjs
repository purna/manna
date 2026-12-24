import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const json=f=>JSON.parse(read(f));
const books=['genesis','exodus','leviticus','numbers','deuteronomy'];
test('law context remains additive and procedural for all 613 unique register records',()=>{
  const entries=books.flatMap(book=>json('city-gate/data/laws/'+book+'.json').laws);
  assert.equal(entries.length,613);
  assert.equal(new Set(entries.map(e=>e.id)).size,613);
  for(const law of entries){
    assert.equal(law.readingContext.type,'procedural-study');
    assert.ok(Array.isArray(law.readingContext.relatedPassages));
    for(const note of law.readingContext.relatedPassages){
      assert.ok(note.sourceId&&note.reference&&note.scope.length);
      assert.ok(note.reference.startsWith((law.reading||law.reference).split(' ')[0]));
    }
    assert.equal(law.examples.length,2);
  }
  assert.equal(entries.filter(e=>e.readingContext.relatedPassages.length).length,58);
  assert.ok(entries.some(e=>e.readingContext.relatedPassages.some(p=>p.scope.includes('land'))));
  assert.ok(entries.some(e=>e.readingContext.relatedPassages.some(p=>p.scope.includes('sanctuary'))));
});
test('the actual walkthrough and standalone court share contextual reading, not rules',()=>{
  const locale=read('city-gate/js/localization.js');
  assert.match(locale,/function renderLawContext\(context,c\)/);
  for(const file of ['city-gate/js/walkthrough.js','city-gate/js/ui.js'])assert.match(read(file),/CG\.Locale\?\.renderLawContext/);
  const src='Scripture study, not a camp ruling';
  for(const lang of ['es','he','ar']){
    const copy=json('locales/'+lang+'/judgement/ui.json');assert.ok(copy[src]&&copy[src]!==src);
    assert.ok(copy['Read the controlling verses']);
  }
});
