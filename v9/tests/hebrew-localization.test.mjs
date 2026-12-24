import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const json=path=>JSON.parse(read(path));
const manifest=json('locales/locales.json');
const hebrew=/[\u0590-\u05ff]/;
function tokens(s){ return (s.match(/\{[^{}]+\}/g)||[]).sort(); }
test('Hebrew is a registered RTL locale with bundled font and an explicit game entry',()=>{
  assert.equal(manifest.he.direction,'rtl');
  assert.equal(manifest.he.name,'עברית');
  assert.deepEqual(manifest.he.files,manifest.en.files);
  assert.match(read('index.html'),/option value="he"[^>]*>עברית/);
  assert.ok(fs.existsSync(new URL('../fonts/NotoSansHebrew-variable.ttf',import.meta.url)));
});
test('Hebrew uses canonical English translation keys and preserves interpolation tokens',()=>{
  for(const file of manifest.he.files){
    const en=json('locales/en/'+file+'.json'),he=json('locales/he/'+file+'.json');
    for(const key of Object.keys(en)) assert.ok(Object.hasOwn(he,key),'Missing Hebrew locale: '+file+' '+key);
    for(const [key,value] of Object.entries(he)){
      if(typeof value!=='string')continue;
      assert.ok(value.trim(),file+' '+key);
      const source=en[key]??key;
      assert.deepEqual(tokens(value),tokens(source),file+' '+key);
    }
  }
});
test('Hebrew startup and switching to Spanish and English preserve language state and reading direction',async()=>{
  const doc={documentElement:{lang:'en'},querySelectorAll:()=>[]};
  const ctx=vm.createContext({URLSearchParams,location:{search:'?lang=he'},document:doc,localStorage:{getItem(){return null},setItem(){}},fetch:async p=>{
    try{return {ok:true,json:async()=>json(p)}}catch{return {ok:false}}
  }});
  vm.runInContext(read('js/i18n.js'),ctx);
  await vm.runInContext('I18N.ready',ctx);
  assert.equal(doc.documentElement.lang,'he');assert.equal(doc.documentElement.dir,'rtl');
  assert.match(vm.runInContext("t('Language')",ctx),hebrew);
  await vm.runInContext("I18N.ensureEventsYear(1)",ctx);
  assert.ok(Object.keys(vm.runInContext("I18N.events.he",ctx)).length>0);
  await vm.runInContext("I18N.setLocale('es')",ctx);
  assert.equal(doc.documentElement.lang,'es');assert.equal(doc.documentElement.dir,'ltr');
  assert.equal(vm.runInContext("t('Language')",ctx),'Idioma');
  await vm.runInContext("I18N.setLocale('en')",ctx);
  assert.equal(doc.documentElement.lang,'en');assert.equal(doc.documentElement.dir,'ltr');
  assert.equal(vm.runInContext("t('Language')",ctx),'Language');
  await vm.runInContext("I18N.setLocale('he')",ctx);
  assert.equal(doc.documentElement.dir,'rtl');
});
test('all 40 annual Hebrew story catalogues are valid JSON and retain source keys',()=>{
  for(let y=1;y<=40;y++){
    const file='year-'+String(y).padStart(2,'0')+'.json';
    const e=json('locales/events/en/'+file),h=json('locales/events/he/'+file);
    assert.deepEqual(Object.keys(h).sort(),Object.keys(e).sort(),file);
    for(const [key,value] of Object.entries(h)){
      assert.ok(key in e,key);
      assert.equal(typeof value,'string',key);
      assert.deepEqual(tokens(value),tokens(e[key]),key);
    }
  }
});
test('Hebrew courtroom uses Hebrew display text, biblical book names and reversible language switching',async()=>{
  const context=vm.createContext({I18N:{locale:'en'},fetch:async path=>{
    try{return {ok:true,json:async()=>json(path)}}catch{return {ok:false}}
  }});
  context.window=context;
  for(const file of ['data/bundle.js','js/rng.js','js/generator.js','js/engine.js','js/localization.js'])vm.runInContext(read('city-gate/'+file),context);
  const CG=context.CityGate,data=await CG.Generator.withTorahRegister(context.CityGateData);
  await CG.Locale.load(data);
  context.I18N.locale='he';
  assert.match(CG.Locale.text('Correct'),hebrew);
  assert.equal(CG.Locale.reference('Exodus 23:8'),'שמות 23:8');
  context.I18N.locale='es';assert.equal(CG.Locale.text('Correct'),'Correcto');
  context.I18N.locale='en';assert.equal(CG.Locale.text('Correct'),'Correct');
});
test('each of the 613 register laws has Hebrew wording with a local Hebrew citation',()=>{
  const he=json('locales/he/judgement/scripture.json');
  const refs=json('locales/he/judgement/scripture-references.json');
  assert.equal(Object.keys(he).length,613);
  assert.equal(Object.keys(refs).length,613);
  for(const [id,verse] of Object.entries(he)){
    assert.match(verse,hebrew,id);
    assert.match(refs[id],/^(בראשית|שמות|ויקרא|במדבר|דברים) \d+:\d+/,id);
  }
  // Genesis 32:32 in KJV = 32:33 in the Masoretic chapter system.
  assert.equal(refs['mitzvah-002'],'בראשית 32:33');
});
