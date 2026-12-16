const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve('android/app/src/main/assets');
(async()=>{
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));if(!f.startsWith(root+'/')||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.webp':'image/webp','.png':'image/png','.json':'application/json','.jpg':'image/jpeg','.wav':'audio/wav'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
await new Promise(r=>server.listen(8775,'127.0.0.1',r));let browser;
try{
browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:{width:987,height:443}}),errors=[],requests=[];
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/visual/models/'))requests.push(r.url())});
await page.goto('http://127.0.0.1:8775/');await page.waitForTimeout(500);assert.equal(requests.length,0,'graphics loaded before menu');
await page.getByRole('button',{name:'Continue adventure'}).click();
let st;for(let i=0;i<65;i++){st=await page.evaluate(()=>window.NFVisualStatus);if(st?.state==='Asset renderer active'&&st.loaded>=1&&!(await page.locator('#nf-startup').isVisible()))break;await page.waitForTimeout(1000)}
assert(st?.state==='Asset renderer active'&&st.loaded>=1,JSON.stringify({status:st,errors}));
assert.equal(await page.evaluate(()=>NFOptions.graphics().preset),'low');assert.equal(await page.locator('#nf-startup').isVisible(),false);
await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');
assert(await page.locator('#combat-controls').isVisible());assert.equal(errors.length,0,errors.join(';'));
console.log('PASS actual graphics startup, movement and combat control integration',st);
await page.screenshot({path:'../output/Gameplay-v0.14.png'});
assert(st.preloadComplete===true&&st.preload.ready===st.preload.total);const initialRequests=requests.length;assert(initialRequests>=5);assert.equal(new Set(requests).size,initialRequests);await page.evaluate(()=>{window.nfOriginalMemory=nativeMemory;nativeMemory=()=>({deviceLowMemory:true,deviceAvailableBytes:300*1048576,deviceLowThresholdBytes:200*1048576});});await page.waitForTimeout(3500);assert.equal(await page.evaluate(()=>window.NFPressureMode),true);assert.equal(await page.evaluate(()=>NFVisualStatus.state),'Asset renderer active');assert.equal(await page.evaluate(()=>NFOptions.graphics().shadows),'off');assert.equal(requests.length,initialRequests,'ordinary RAM pressure must not reload models');await page.evaluate(()=>{nativeMemory=window.nfOriginalMemory;delete window.nfOriginalMemory;});console.log('PASS ordinary Android memory warning retains realistic graphics and does not initiate new asset requests');

await page.addInitScript(()=>localStorage.setItem('nightfall.worlds.graphics.active.v14','interrupted'));
await page.reload();requests.length=0;await page.getByRole('button',{name:'Continue adventure'}).click();await page.waitForTimeout(700);
assert.equal(await page.evaluate(()=>NFVisualStatus.state),'Recovery graphics active');assert.equal(requests.length,0);assert.equal(errors.length,0,errors.join(';'));
console.log('PASS recovery after interrupted session');
}finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
