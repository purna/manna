import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const sandbox={module:{exports:{}}};vm.runInNewContext(fs.readFileSync(new URL('../js/game/28-accessibility.js',import.meta.url),'utf8'),sandbox);
const normalize=sandbox.module.exports.normalize;
test('access preferences default to system contrast and classic reading',()=>{assert.equal(normalize(null).contrast,'system');assert.equal(normalize({contrast:'bad',font:'bad'}).font,'classic')});
test('access preferences preserve only recognized selections',()=>{assert.equal(normalize({contrast:'high',font:'simple'}).contrast,'high');assert.equal(normalize({contrast:'normal',font:'simple'}).font,'simple')});
