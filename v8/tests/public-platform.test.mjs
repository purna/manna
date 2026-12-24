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
 assert.equal(ctx.window.MannaPublicShare.urlFor(false),'https://purna.github.io/manna/en.html');
 assert.equal(ctx.window.MannaPublicShare.urlFor(true),'https://purna.github.io/manna/share-portrait.html');
});

test('each shared language has its own crawler-visible landscape and portrait cards and explicit play locale',()=>{
 const root='https://purna.github.io/manna/';
 for(const lang of ['en','es','he','ar']){
   const suffix=lang==='en'?'':'-'+lang;
   const page=fs.readFileSync(new URL('../../'+lang+'.html',import.meta.url),'utf8');
   const portrait=read('share-portrait'+suffix+'.html').toString();
   assert.ok(page.includes('og:image" content="'+root+'assets/social/manna-landscape'+suffix+'.jpg'));
   assert.ok(portrait.includes('og:image" content="'+root+'assets/social/manna-portrait'+suffix+'.jpg'));
   assert.ok(portrait.includes('twitter:image" content="'+root+'assets/social/manna-landscape'+suffix+'.jpg'));
   assert.ok(portrait.includes('href="./?lang='+lang+'"'));
   assert.ok(page.includes('data-manna-facebook')&&page.includes('data-manna-twitter')&&page.includes('data-manna-share'));
   for(const orient of ['landscape','portrait'])assert.ok(read('assets/social/manna-'+orient+suffix+'.jpg').length>10000);
 }
});
test('live language and viewport switches update social destinations and localized native share text',async()=>{
 let language='en',portrait=false,callback,shared;
 const node=()=>({href:'',title:'',setAttribute(){},addEventListener(event,fn){this[event]=fn;}});
 const fb=node(),x=node(),native=node();
 const I18N={get locale(){return language},ready:Promise.resolve(),onChange(fn){callback=fn;}};
 const ctx=vm.createContext({I18N,window:{addEventListener(){},matchMedia:()=>({matches:portrait}),isSecureContext:true},
 document:{querySelectorAll:s=>s==='[data-manna-facebook]'?[fb]:s==='[data-manna-twitter]'?[x]:s==='[data-manna-share]'?[native]:[]},
 navigator:{share:async value=>{shared=value;}},location:{protocol:'https:'}});
 vm.runInContext(read('js/game/22-public-platform.js').toString(),ctx);
 for(const [lang,re] of [['en',/Wilderness/],['es',/desierto/],['he',/במדבר/],['ar',/البرية/]]){
   language=lang;
   for(const phone of [false,true]){
     portrait=phone;callback();
     const url=ctx.window.MannaPublicShare.urlFor(phone,lang);
     assert.equal(new URL(fb.href).searchParams.get('u'),url);
     assert.equal(new URL(x.href).searchParams.get('url'),url);
     assert.match(new URL(x.href).searchParams.get('text'),re);
     await native.click();
     assert.equal(shared.url,url);assert.match(shared.title,re);
   }
 }
});
