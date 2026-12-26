import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const previewVersion = process.argv.includes('--preview-v10') ? 'v10' : process.argv.includes('--preview-v9') ? 'v9' : null;
const preview = Boolean(previewVersion);
const dir = fileURLToPath(new URL(preview?'../'+previewVersion+'/release-preview/chrome/dist/':'../extensions/chrome/dist/',import.meta.url));
const read = name => fs.readFileSync(path.join(dir,name),'utf8');
const manifest=JSON.parse(read('manifest.json'));
assert.equal(manifest.manifest_version,3);
if(preview){const release=JSON.parse(read('extension-build.json')).gameVersion;
const expected=JSON.parse(fs.readFileSync(fileURLToPath(new URL('../'+previewVersion+'/package.json',import.meta.url)),'utf8')).version;
assert.equal(release,expected);if(expected.includes('-beta.')){assert.equal(manifest.version,'0.9.99.'+expected.split('beta.')[1]);assert.equal(manifest.version_name,expected);}else assert.equal(manifest.version,expected);for(const size of [16,32,48,128])assert.deepEqual(fs.readFileSync(path.join(dir,'icons/icon-'+size+'.png')),fs.readFileSync(path.join(dir,'assets/graphics/brand/icon-'+size+'.png')));}
assert.ok(/^\d+(\.\d+){1,3}$/.test(manifest.version));
assert.equal(manifest.permissions,undefined);
assert.equal(manifest.host_permissions,undefined);
assert.equal(manifest.content_scripts,undefined);
assert.match(manifest.content_security_policy.extension_pages,/script-src 'self'/);
assert.doesNotMatch(manifest.content_security_policy.extension_pages,/unsafe-eval|unsafe-inline|https?:/);
for (const icon of Object.values(manifest.icons)) assert.ok(fs.statSync(path.join(dir,icon)).size>0);
let callback,opened;
vm.runInNewContext(read(manifest.background.service_worker), {
  chrome:{
    action:{onClicked:{addListener:fn=>{callback=fn;}}},
    tabs:{create:options=>{opened=options.url;}},
    runtime:{getURL:resource=>'chrome-extension://test-extension/'+resource}
  }
});
callback();
assert.equal(opened,'chrome-extension://test-extension/index.html');

const html=read('index.html');
assert.doesNotMatch(html,/<script\b(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script>/i);
assert.doesNotMatch(html,/<link\b[^>]*\brel=["']manifest["']/i);
for(const m of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)){
  assert.doesNotMatch(m[1],/^(https?:|\/\/|data:)/i);
  assert.ok(fs.existsSync(path.join(dir,m[1].split(/[?#]/)[0])),m[1]);
}
for(const asset of ['fonts/Cinzel-Regular.woff','assets/maps/wilderness.svg','locales/es/ui.json','locales/en/ui.json','city-gate/data/laws/exodus.json'])
  assert.ok(fs.statSync(path.join(dir,asset)).size>0);
assert.match(read('js/game/12-save.js'),/https:\/\/purna\.github\.io\/manna\/#journey=/);
const boot=read('js/game/18-loop.js');
assert.ok(!boot.includes('navigator.serviceWorker.register') || boot.includes("chrome-extension:") || /https?:/.test(boot),'Website SW registration needs protocol guard');
console.log('PASS: MV3 manifest, permission-free launch, local executable scripts/assets and public Journey links.');
