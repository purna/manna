const fs=require('node:fs'); const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..'), brand=path.join(root,'assets/graphics/brand');
function data(file){return 'data:image/svg+xml;base64,'+fs.readFileSync(path.join(brand,file)).toString('base64')}
async function main(){
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({deviceScaleFactor:1});
 async function png(src,width,height,out){
  await page.setViewportSize({width,height}); await page.setContent('<style>html,body{margin:0;width:100%;height:100%;}img{display:block;width:100%;height:100%;}</style><img src="'+data(src)+'">');await page.locator('img').evaluate(e=>e.decode());
  await page.screenshot({path:out,omitBackground:true});
 }
 await page.setViewportSize({width:1100,height:820});
 await page.setContent('<style>*{box-sizing:border-box}body{margin:0;background:#18100b;color:#f5e8ca;font:16px Georgia;padding:38px}h1{font-size:34px;margin:0 0 4px;color:#e8b84a}p{color:#c6b99c;margin:8px 0 20px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.card{background:#23180f;border:1px solid #6f522a;border-radius:12px;padding:20px;text-align:center}.card img{display:block;margin:0 auto 12px}.sample{display:flex;align-items:center;justify-content:center;gap:18px}.sample img{margin:0}small{color:#c6b99c}.lock{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:22px}.lock div{border:1px solid #6f522a;border-radius:12px;padding:18px;display:flex;align-items:center;justify-content:center}.lock .light{background:#f5e8ca}</style><h1>MANNA / identity exploration</h1><p>Exodus 13:21 · Cloud by day, fire by night</p><div class="grid">'+['a-pillar','b-flame','c-seal'].map((s,i)=>'<div class="card"><img width="140" height="140" src="'+data('concepts/'+s+'.svg')+'"><b>'+['A / The Pillar','B / The Flame','C / The Seal'][i]+'</b><p>'+['Cloud and fire in one mark','Single flame silhouette','Cloud and fire in a circular seal'][i]+'</p><div class="sample">'+[16,24,32,48].map(n=>'<img width="'+n+'" height="'+n+'" src="'+data('concepts/'+s+'.svg')+'">').join('')+'</div></div>').join('')+'</div><div class="lock"><div><img width="410" src="'+data('lockup.svg')+'"></div><div class="light"><img width="410" src="'+data('lockup-light.svg')+'"></div></div><p>Three design studies retained. Production lockup uses Nigel’s updated favicon mark.</p>');
 await page.locator('img').evaluateAll(es=>Promise.all(es.map(e=>e.decode())));
 await page.screenshot({path:path.join(brand,'identity-review.png')});
 for(const size of [16,32,48,96,128,192,512]) await png('icon.svg',size,size,path.join(brand,'icon-'+size+'.png'));
 await png('icon-maskable.svg',512,512,path.join(root,'assets/icons/icon-maskable-512.png'));
 await png('icon-maskable.svg',180,180,path.join(root,'apple-touch-icon.png'));
 await png('symbol.svg',512,512,path.join(brand,'symbol-transparent.png'));
 await png('lockup.svg',840,460,path.join(brand,'lockup-transparent.png'));
 await png('lockup-horizontal.svg',1120,232,path.join(brand,'lockup-horizontal-transparent.png'));
 for(const size of [192,512])fs.copyFileSync(path.join(brand,'icon-'+size+'.png'),path.join(root,'assets/icons/icon-'+size+'.png'));
 // Multi-size ICO stored as PNG entries, supported by modern browsers.
 const sizes=[16,32,48], chunks=sizes.map(n=>fs.readFileSync(path.join(brand,'icon-'+n+'.png')));
 const header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);let offset=header.length;
 chunks.forEach((p,i)=>{const pos=6+16*i;header[pos]=sizes[i]; header[pos+1]=sizes[i];header.writeUInt16LE(1,pos+4);header.writeUInt16LE(32,pos+6);header.writeUInt32LE(p.length,pos+8);header.writeUInt32LE(offset,pos+12);offset+=p.length});
 fs.writeFileSync(path.join(root,'favicon.ico'),Buffer.concat([header,...chunks]));
 // Maintain v9's secondary favicon package consistently.
 const f=path.join(root,'favicon');for(const [a,b] of [['favicon.svg','favicon.svg'],['favicon.ico','favicon.ico'],['apple-touch-icon.png','apple-touch-icon.png'],['assets/icons/icon-192.png','web-app-manifest-192x192.png'],['assets/icons/icon-512.png','web-app-manifest-512x512.png'],['assets/graphics/brand/icon-96.png','favicon-96x96.png']])fs.copyFileSync(path.join(root,a),path.join(f,b));
 await browser.close();
}
main().catch(e=>{console.error(e);process.exitCode=1});
