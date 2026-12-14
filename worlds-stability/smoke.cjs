const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve('android/app/src/main/assets');
(async()=>{
 const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));if(!f.startsWith(root+'/')||!fs.existsSync(f)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.wav':'audio/wav','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
 await new Promise(r=>server.listen(8775,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:987,height:443}});const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/visual/models/'))requests.push(r.url())});
  await page.goto('http://127.0.0.1:8775/',{waitUntil:'domcontentloaded'});await page.waitForTimeout(600);
  assert.equal(requests.length,0,'models loaded behind menu');assert.equal(await page.locator('#realistic-view').count(),0,'GPU created before start');
  await page.getByRole('button',{name:'Continue adventure'}).click();await page.locator('#nf-startup').waitFor({state:'visible'});
  await page.screenshot({path:'../output/Startup-Preview.png'});
  let st;
  for(let i=0;i<65;i++){st=await page.evaluate(()=>window.NFVisualStatus);if(st?.state==='Asset renderer active'&&st.loaded>=2&&!(await page.locator('#nf-startup').isVisible()))break;await page.waitForTimeout(1000);}
  assert(st?.state==='Asset renderer active'&&st.loaded>=2,JSON.stringify(st));assert(!(await page.locator('#nf-startup').isVisible()));assert.equal(errors.length,0,errors.join(';'));console.log('PASS startup deferred, loading progress and optimized 3D:',st);
  await page.keyboard.down('w');await page.waitForTimeout(900);await page.keyboard.up('w');await page.screenshot({path:'../output/Optimized-Graphics-Preview.png'});
  // Simulate an interrupted graphics session; ensure recovery doesn't request any large model.
  await page.evaluate(()=>localStorage.setItem('nightfall.worlds.graphics.active.v14','interrupted'));
  await page.reload({waitUntil:'domcontentloaded'});
  // pagehide normally clears marker, emulate a process kill by injecting before the next load.
  await page.addInitScript(()=>localStorage.setItem('nightfall.worlds.graphics.active.v14','interrupted'));
  await page.reload({waitUntil:'domcontentloaded'});requests.length=0;
  await page.getByRole('button',{name:'Continue adventure'}).click();await page.waitForTimeout(900);
  st=await page.evaluate(()=>window.NFVisualStatus);assert.equal(st.state,'Recovery graphics active');assert.equal(requests.length,0);assert.equal(await page.locator('#realistic-view').count(),0);
  assert.equal(errors.length,0,errors.join(';'));console.log('PASS interrupted-session recovery:',st);
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
