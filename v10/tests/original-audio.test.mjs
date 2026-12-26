import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';import test from 'node:test';import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifest=requireJson('assets/audio/sfx/original/manifest.json');
function requireJson(f){return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))}
test('all eleven original effects match manifest and PCM frames',()=>{
 assert.equal(manifest.files.length,11);
 for(const row of manifest.files){
  const src=fs.readFileSync(path.join(root,'assets/audio/sfx/original',row.file));
  assert.equal(crypto.createHash('sha256').update(src).digest('hex'),row.sha256);
  assert.equal(src.toString('ascii',0,4),'RIFF');assert.equal(src.toString('ascii',8,12),'WAVE');
  assert.equal(src.readUInt16LE(20),1);assert.equal(src.readUInt16LE(22),1);assert.equal(src.readUInt32LE(24),row.sampleRate);
  assert.equal(src.readUInt32LE(40)/2,Math.round(row.durationSeconds*row.sampleRate));
 }
});
test('active sample paths are exclusively the version-local original effects',()=>{
 const code=fs.readFileSync(path.join(root,'js/game/01-boot-core.js'),'utf8')+fs.readFileSync(path.join(root,'js/game/27-audio-mixer.js'),'utf8');
 const paths=[...code.matchAll(/assets\/audio\/sfx\/[^'"]+/g)].map(m=>m[0]);
 assert.ok(paths.length>=8);for(const p of paths){assert.ok(p.startsWith('assets/audio/sfx/original/'),p);assert.ok(fs.existsSync(path.join(root,p)),p)}
 assert.ok(manifest.files.find(x=>x.file==='water.wav').durationSeconds>=3.24);
 assert.ok(manifest.files.find(x=>x.file==='coins.wav').durationSeconds>=2.16);
});
