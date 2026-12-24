import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const sandbox={module:{exports:{}}};
vm.runInNewContext(readFileSync(new URL('../js/game/24-reading.js',import.meta.url),'utf8'),sandbox);
const {normalize,chunks,chooseVoice}=sandbox.module.exports;
test('reading preferences default safely and accept only known values',()=>{
  assert.equal(JSON.stringify(normalize(null)),JSON.stringify({textSize:100,readAloud:false,speed:'normal'}));
  assert.equal(JSON.stringify(normalize({textSize:140,readAloud:true,speed:'slow'})),JSON.stringify({textSize:140,readAloud:true,speed:'slow'}));
  assert.equal(normalize({textSize:300,readAloud:'yes',speed:'fast'}).textSize,100);
  assert.equal(normalize({readAloud:'yes'}).readAloud,false);
});
test('long narration retains all words in bounded chunks',()=>{
  const text='Sigue la columna y cuida al pueblo de Israel. '.repeat(30).trim();
  const queue=chunks(text); assert.ok(queue.length>1);assert.ok(queue.every(x=>x.length<=180));assert.equal(queue.join(' '),text);
});
test('use matching language and prefer a local voice',()=>{
  const voices=[{lang:'en-GB',localService:true,default:true},{lang:'es-MX',localService:false,default:true},{lang:'es-ES',localService:true}];
  assert.equal(chooseVoice(voices,'es'),voices[2]);assert.equal(chooseVoice(voices,'en'),voices[0]);assert.equal(chooseVoice(voices,'fr'),null);
});
test('reading localization is registered in both locale catalogues',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../locales/locales.json',import.meta.url)));
  const keys=Object.keys(JSON.parse(readFileSync(new URL('../locales/en/reading.json',import.meta.url))));
  for(const lang of ['en','es']){
    assert.ok(manifest[lang].files.includes('reading'));
    const translations=JSON.parse(readFileSync(new URL('../locales/'+lang+'/reading.json',import.meta.url)));
    assert.ok(keys.every(k=>typeof translations[k]==='string' && translations[k]));
  }
});

test('Hebrew narration selects a Hebrew or legacy iw voice',()=>{
  const voice={lang:'he-IL',localService:true};
  assert.equal(chooseVoice([{lang:'en-GB'},voice],'he'),voice);
  const legacy={lang:'iw-IL',localService:true};
  assert.equal(chooseVoice([legacy],'he'),legacy);
});
