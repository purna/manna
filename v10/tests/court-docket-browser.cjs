const {chromium,webkit}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const css=fs.readFileSync(path.resolve(__dirname,'../dist/city-gate/css/city-gate.base.css'),'utf8');
(async()=>{for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){const browser=await engine.launch({headless:true});try{
const page=await browser.newPage({viewport:{width:900,height:700}});
await page.setContent('<style>'+css+'</style><div class="cg-root"><section class="panel-card" id="card"><div class="docket-grid">'+Array.from({length:8},(_,i)=>'<button class="docket-dot">'+(i+1)+'</button>').join('')+'</div></section></div>');
const grid=page.locator('.docket-grid');for(const w of [300,600]){await page.locator('#card').evaluate((e,w)=>{e.style.width=w+'px';e.style.boxSizing='content-box'},w);const columns=await grid.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);assert.equal(columns,w===300?4:8);console.log(name,w,columns,'columns');}
}finally{await browser.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
