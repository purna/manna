/* Generate localized still cards using existing genuine gameplay screenshots.
   No audio, video or invented gameplay artwork involved. */
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..'),social=path.join(root,'assets/social');
const uri=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path.join(root,file)).toString('base64');
const mark=uri('assets/graphics/brand/symbol.svg','image/svg+xml'),word=uri('assets/graphics/brand/wordmark.svg','image/svg+xml');
const fonts={en:'EB-Garamond-600-normal.ttf',es:'EB-Garamond-600-normal.ttf',he:'NotoSansHebrew-variable.ttf',ar:'NotoSansArabic-variable.ttf'};
const copy={en:['Forty Years in the Wilderness','Lead the twelve tribes · Build · Survive','Play free'],es:['Cuarenta años en el desierto','Guía a las doce tribus · Construye · Sobrevive','Juega gratis'],he:['ארבעים שנה במדבר','הנהיגו את שנים־עשר השבטים · בנו · שרדו','שחקו בחינם'],ar:['أربعون سنة في البرية','قُد الأسباط الاثني عشر · ابنِ · ابقَ على قيد الحياة','العب مجانًا']};
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({deviceScaleFactor:1});
 for(const [lang,lines] of Object.entries(copy))for(const portrait of [false,true]){
 const w=portrait?1080:1200,h=portrait?1350:630,rtl=['he','ar'].includes(lang),suffix=lang==='en'?'':'-'+lang;
 await page.setViewportSize({width:w,height:h});
 // Crop the scene to the camp, omitting the old HUD version number and menus.
 const bg=uri('assets/social/gallery/'+lang+'-wilderness.jpg','image/jpeg');
 const font=uri('fonts/'+fonts[lang],'font/ttf');
 await page.setContent(`<!doctype html><html lang="${lang}" dir="${rtl?'rtl':'ltr'}"><style>@font-face{font-family:Local;src:url('${font}')}*{box-sizing:border-box}body{margin:0;background:#23180f;color:#f5e8ca}main{width:${w}px;height:${h}px;position:relative;overflow:hidden;background:#23180f}.scene{position:absolute;top:${portrait?-170:-320}px;left:50%;width:${portrait?2000:1950}px;height:auto;transform:translateX(-50%)}.fade{position:absolute;inset:0;background:linear-gradient(180deg,transparent 25%,#23180f10 42%,#23180fe8 ${portrait?'71%':'66%'},#23180f 100%)}.border{position:absolute;inset:${portrait?24:14}px;border:2px solid #e8b84a90;border-radius:18px;pointer-events:none}.content{position:absolute;left:50px;right:50px;bottom:${portrait?65:35}px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:${portrait?14:7}px;line-height:1.3;font-family:Local,Georgia,serif}.logo{display:flex;direction:ltr;gap:${portrait?14:12}px;align-items:center;justify-content:center}.logo .mark{width:${portrait?104:76}px;height:auto}.logo .word{width:${portrait?495:350}px;height:auto}.title{font-size:${portrait?51:36}px;font-weight:600}.tag{font-size:${portrait?32:25}px;color:#ddcfb3}.cta{display:flex;align-items:center;gap:16px;flex-wrap:wrap;justify-content:center;color:#e8b84a;font-size:${portrait?27:21}px;font-weight:600}.url{font: ${portrait?24:18}px Arial,sans-serif;direction:ltr;color:#e8b84a}.line{height:1px;background:#e8b84a75;width:170px;margin:6px}</style><main><img class="scene" src="${bg}"><div class="fade"></div><div class="border"></div><div class="content"><div class="logo"><img class="mark" src="${mark}" alt=""><img class="word" src="${word}" alt="MANNA"></div><div class="title">${lines[0]}</div><div class="tag">${lines[1]}</div><div class="line"></div><div class="cta"><span>${lines[2]}</span><span class="url">purna.github.io/manna/${lang==='en'?'':lang+'.html'}</span></div></div></main></html>`);
 await page.locator('img').evaluateAll(es=>Promise.all(es.map(e=>e.decode())));await page.evaluate(()=>document.fonts.ready);
 const fit=await page.locator('.content').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().top>0);if(!fit)throw new Error('card overflow '+lang);
 await page.screenshot({path:path.join(social,'manna-'+(portrait?'portrait':'landscape')+suffix+'.jpg'),type:'jpeg',quality:92});
 } 
 await page.setViewportSize({width:1200,height:630});await page.setContent('<style>body{margin:0}</style><img width="1200" height="630" src="'+uri('assets/social/manna-landscape.jpg','image/jpeg')+'">');await page.locator('img').evaluate(e=>e.decode());await page.screenshot({path:path.join(root,'og-card.png')});
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
