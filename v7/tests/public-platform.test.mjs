import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url));
test('public game has canonical screenshot cards and a distinct crawler-visible portrait share page',()=>{
 const html=read('index.html').toString(),portrait=read('share-portrait.html').toString();
 assert.match(html,/<link rel="canonical" href="https:\/\/purna.github.io\/manna\/">/);
 assert.match(html,/og:image" content="https:\/\/purna.github.io\/manna\/assets\/social\/manna-landscape.jpg"/);
 assert.match(portrait,/og:image" content="https:\/\/purna.github.io\/manna\/assets\/social\/manna-portrait.jpg"/);
 assert.match(portrait,/twitter:image" content="[^"]*manna-landscape.jpg"/);
 assert.match(html,/<script type="application\/ld\+json">/);
 assert.match(read('sitemap.xml').toString(),/https:\/\/purna.github.io\/manna\//);
 for(const name of ['manna-landscape.jpg','manna-portrait.jpg','gameplay-screenshot.jpg'])assert.ok(read('assets/social/'+name).length>10000);
});
test('install manifest provides properly sized source icons and a root scope',()=>{
 const m=JSON.parse(read('manifest.webmanifest'));
 assert.equal(m.scope,'./');assert.equal(m.start_url,'./');assert.equal(m.display,'standalone');
 for(const i of m.icons){const png=read(i.src);assert.equal(png.readUInt32BE(16),Number(i.sizes.split('x')[0]));assert.equal(png.readUInt32BE(20),Number(i.sizes.split('x')[1]));}
 assert.ok(m.icons.some(i=>i.sizes==='192x192')&&m.icons.some(i=>i.sizes==='512x512'&&i.purpose==='maskable'));
 assert.ok(read('css/local-fonts.css').toString().includes('../fonts/EB-Garamond'));
});
test('share link selects a distinct portrait URL and suppresses PWA install on extension origins',()=>{
 const ctx=vm.createContext({window:{addEventListener(){},matchMedia:()=>({matches:false}),isSecureContext:true},document:{querySelectorAll:()=>[]},navigator:{},location:{protocol:'chrome-extension:'}});
 vm.runInContext(read('js/game/22-public-platform.js').toString(),ctx);
 assert.equal(ctx.window.MannaPublicShare.urlFor(false),'https://purna.github.io/manna/');
 assert.equal(ctx.window.MannaPublicShare.urlFor(true),'https://purna.github.io/manna/share-portrait.html');
});
