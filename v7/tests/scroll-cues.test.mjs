import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const sandbox={module:{exports:{}}};
vm.runInNewContext(readFileSync(new URL('../js/game/23-scroll-cues.js',import.meta.url),'utf8'),sandbox);
const {thumb,intersect}=sandbox.module.exports;

test('no cue for fitted or 1px rounding overflow',()=>{
  assert.equal(thumb(100,100,0,92),null);
  assert.equal(thumb(100,102,0,92),null);
  assert.equal(thumb(0,100,0,92),null);
});
test('proportional thumb moves from beginning to end and clamps iOS overscroll',()=>{
  assert.equal(thumb(100,400,-20,100).position,0);
  assert.equal(thumb(100,400,150,100).position,37.5);
  assert.equal(thumb(100,400,400,100).position,75);
  assert.equal(thumb(100,400,0,100).length,25);
});
test('tiny proportion retains visible 18px cue, constrained by clipped track',()=>{
  assert.equal(thumb(100,10000,0,100).length,18);
  assert.equal(thumb(100,10000,0,10).length,10);
});
test('nested scroll cue clipping intersects parent/viewport bounds',()=>{
  const clipped=intersect({left:10,top:10,right:150,bottom:200},{left:30,top:20,right:140,bottom:160});
  assert.equal(JSON.stringify(clipped),JSON.stringify({left:30,top:20,right:140,bottom:160}));
});
