import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const json=path=>JSON.parse(read(path));
const manifest=json('locales/locales.json');
const arabic=/[\u0600-\u06ff]/;
function tokens(s){ return (s.match(/\{[^{}]+\}/g)||[]).sort(); }
test('Arabic is a registered RTL locale with bundled font and an explicit game entry',()=>{
  assert.equal(manifest.ar.direction,'rtl');
  assert.equal(manifest.ar.name,'العربية');
  assert.deepEqual(manifest.ar.files,manifest.en.files);
  assert.match(read('index.html'),/option value="ar"[^>]*>العربية/);
  assert.ok(fs.existsSync(new URL('../fonts/NotoSansArabic-variable.ttf',import.meta.url)));
});
test('Arabic uses canonical English translation keys and preserves interpolation tokens',()=>{
  for(const file of manifest.ar.files){
    const en=json('locales/en/'+file+'.json'),he=json('locales/ar/'+file+'.json');
    for(const key of Object.keys(en)) assert.ok(Object.hasOwn(he,key),'Missing Arabic locale: '+file+' '+key);
    for(const [key,value] of Object.entries(he)){
      if(typeof value!=='string')continue;
      assert.ok(value.trim(),file+' '+key);
      const source=en[key]??key;
      assert.deepEqual(tokens(value),tokens(source),file+' '+key);
    }
  }
});
test('Arabic startup and switching to Spanish and English preserve language state and reading direction',async()=>{
  const doc={documentElement:{lang:'en'},querySelectorAll:()=>[]};
  const ctx=vm.createContext({URLSearchParams,location:{search:'?lang=ar'},document:doc,localStorage:{getItem(){return null},setItem(){}},fetch:async p=>{
    try{return {ok:true,json:async()=>json(p)}}catch{return {ok:false}}
  }});
  vm.runInContext(read('js/i18n.js'),ctx);
  await vm.runInContext('I18N.ready',ctx);
  assert.equal(doc.documentElement.lang,'ar');assert.equal(doc.documentElement.dir,'rtl');
  assert.match(vm.runInContext("t('Language')",ctx),arabic);
  await vm.runInContext("I18N.ensureEventsYear(1)",ctx);
  assert.ok(Object.keys(vm.runInContext("I18N.events.ar",ctx)).length>0);
  await vm.runInContext("I18N.setLocale('es')",ctx);
  assert.equal(doc.documentElement.lang,'es');assert.equal(doc.documentElement.dir,'ltr');
  assert.equal(vm.runInContext("t('Language')",ctx),'Idioma');
  await vm.runInContext("I18N.setLocale('en')",ctx);
  assert.equal(doc.documentElement.lang,'en');assert.equal(doc.documentElement.dir,'ltr');
  assert.equal(vm.runInContext("t('Language')",ctx),'Language');
  await vm.runInContext("I18N.setLocale('ar')",ctx);
  assert.equal(doc.documentElement.dir,'rtl');
});
test('all 40 annual Arabic story catalogues are valid JSON and retain source keys',()=>{
  for(let y=1;y<=40;y++){
    const file='year-'+String(y).padStart(2,'0')+'.json';
    const e=json('locales/events/en/'+file),h=json('locales/events/ar/'+file);
    assert.deepEqual(Object.keys(h).sort(),Object.keys(e).sort(),file);
    for(const [key,value] of Object.entries(h)){
      assert.ok(key in e,key);
      assert.equal(typeof value,'string',key);
      assert.deepEqual(tokens(value),tokens(e[key]),key);
    }
  }
});
test('Arabic courtroom uses Arabic display text, biblical book names and reversible language switching',async()=>{
  const context=vm.createContext({I18N:{locale:'en'},fetch:async path=>{
    try{return {ok:true,json:async()=>json(path)}}catch{return {ok:false}}
  }});
  context.window=context;
  for(const file of ['data/bundle.js','js/rng.js','js/generator.js','js/engine.js','js/localization.js'])vm.runInContext(read('city-gate/'+file),context);
  const CG=context.CityGate,data=await CG.Generator.withTorahRegister(context.CityGateData);
  await CG.Locale.load(data);
  context.I18N.locale='ar';
  assert.match(CG.Locale.text('Correct'),arabic);
  assert.equal(CG.Locale.reference('Exodus 23:8'),'الخروج 23:8');
  context.I18N.locale='es';assert.equal(CG.Locale.text('Correct'),'Correcto');
  context.I18N.locale='en';assert.equal(CG.Locale.text('Correct'),'Correct');
});
test('each of the 613 register laws has Arabic wording with a local Arabic citation',()=>{
  const he=json('locales/ar/judgement/scripture.json');
  const refs=json('locales/ar/judgement/scripture-references.json');
  assert.equal(Object.keys(he).length,613);
  assert.equal(Object.keys(refs).length,613);
  for(const [id,verse] of Object.entries(he)){
    assert.match(verse,arabic,id);
    assert.match(refs[id],/^(التكوين|الخروج|اللاويين|العدد|التثنية) \d+:\d+/,id);
  }
  // Van Dyck chapter and verse numbering matches KJV in the Pentateuch.
  assert.equal(refs['mitzvah-002'],'التكوين 32:32');
});
