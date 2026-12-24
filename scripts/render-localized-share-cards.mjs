// Render actual gameplay capture plus typeset promotional text, with local fonts.
// Run using Playwright and Chromium (CHROME_BIN can select an installed Chrome).
import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const version=JSON.parse(readFileSync(resolve(root,'scripts/game-version.json'),'utf8')).version;
const assets=resolve(root,version,'assets/social');
const data=(name,mime)=>'data:'+mime+';base64,'+readFileSync(resolve(root,name)).toString('base64');
const screenshot=data('promo/source/shot2.png','image/png');
const face=(name,file)=>`@font-face{font-family:${name};src:url(${data(version+'/fonts/'+file,'font/ttf')}) format('truetype');font-weight:100 900}`;
const fonts=face('Brand','Cinzel-900-normal.ttf')+face('Latin','EB-Garamond-600-normal.ttf')+face('Hebrew','NotoSansHebrew-variable.ttf')+face('Arabic','NotoSansArabic-variable.ttf');
const copy={
 es:{dir:'ltr',font:'Latin',title:'Cuarenta años en el desierto',line:'Guía a las doce tribus · Construye · Sobrevive',play:'JUEGA GRATIS'},
 he:{dir:'rtl',font:'Hebrew',title:'ארבעים שנה במדבר',line:'הנהיגו את שנים עשר השבטים · בנו · שרדו',play:'שחקו בחינם'},
 ar:{dir:'rtl',font:'Arabic',title:'أربعون سنة في البرية',line:'قد الأسباط الاثني عشر · ابنِ · ابقَ على قيد الحياة',play:'العب مجانًا'}
};
const defaultChrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath=process.env.CHROME_BIN||(existsSync(defaultChrome)?defaultChrome:undefined);
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-gpu']});
try{
 for(const [lang,c] of Object.entries(copy)) for(const [orientation,w,h] of [['landscape',1200,630],['portrait',1080,1350]]){
  const p=orientation==='portrait';
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
  await page.setContent(`<!doctype html><html lang="${lang}" dir="${c.dir}"><head><style>${fonts}
  *{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#241910;color:#f8e7b9;font-family:${c.font},serif}
  .art{position:absolute;inset:0;background-image:url(${screenshot});background-repeat:no-repeat;background-size:${p?'290% auto':'137% auto'};background-position:${p?'65% 47%':'73% 42%'}}
  .shade{position:absolute;inset:0;background:linear-gradient(to bottom,transparent 30%,rgba(26,15,7,.13) 48%,rgba(26,15,7,.88) 87%,#1a100a 100%)}
  .edge{position:absolute;inset:${p?27:15}px;border:2px solid #e9bd58;border-radius:18px}
  .copy{position:absolute;inset-inline:${p?62:55}px;bottom:${p?51:33}px;text-align:${p?'center':c.dir==='rtl'?'right':'left'};text-shadow:0 2px 3px #110b08}
  .mark{font-family:Brand,serif;direction:ltr;font-size:${p?112:80}px;color:#f3ce70;line-height:1.07;letter-spacing:-1px}
  .title{font-size:${p?43:35}px;line-height:1.4;font-weight:700;margin:9px 0 0}
  .line{font-size:${p?29:26}px;line-height:1.5;margin-top:6px;color:#f1deb9}
  .play{font-size:${p?29:23}px;font-weight:700;color:#f3ce70;margin-top:${p?22:13}px}
  .url{display:block;direction:ltr;unicode-bidi:isolate;font-family:Arial,sans-serif;font-size:${p?22:18}px;color:#f2dcac;margin-top:4px}
  </style></head><body><div class="art"></div><div class="shade"></div><div class="edge"></div><div class="copy"><div class="mark">MANNA</div><div class="title">${c.title}</div><div class="line">${c.line}</div><div class="play">${c.play}<span class="url">purna.github.io/manna/${lang}.html</span></div></div></body></html>`);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:resolve(assets,`manna-${orientation}-${lang}.jpg`),type:'jpeg',quality:92});
  await page.close();
 }
}finally{await browser.close()}
