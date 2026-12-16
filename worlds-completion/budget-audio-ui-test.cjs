const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});try{
const page=await b.newPage({viewport:{width:987,height:443}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await page.evaluate(()=>NFRenderOptions());await page.getByLabel('Model texture resolution',{exact:true}).selectOption('512');await page.getByRole('button',{name:'Restart with selected texture budget',exact:true}).click();
await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
await page.waitForFunction(()=>window.NFVisualStatus?.state==='Asset renderer active'&&window.NFVisualStatus?.nearbyReady&&document.getElementById('nf-startup').hidden,{},{timeout:65000});
const budget=await page.evaluate(()=>NFVisualStatus.modelTextureBudget);
assert.equal(budget.mode,'512');assert(budget.resized>0,JSON.stringify(budget));assert(budget.beforePixels>budget.afterPixels,JSON.stringify(budget));
await page.evaluate(()=>{s.enemies=[];Simulation.init(s.world).audio=true;Simulation.init(s.world).weather='Storm';for(const k of ['effects','ambient','weather','music'])WorldPresentation.set(s,k,75);});
await page.keyboard.down('w');await page.waitForFunction(()=>NFLocalAudioStatus().played.steps>0&&NFVisualStatus.playerMotion?.animation==='Walk',{},{timeout:12000});await page.keyboard.up('w');
await page.getByRole('button',{name:'Sprint',exact:true}).click();await page.keyboard.down('w');await page.waitForFunction(()=>NFVisualStatus.playerMotion?.animation==='Run',{},{timeout:12000});await page.keyboard.up('w');await page.getByRole('button',{name:'Walk',exact:true}).click();
await page.waitForFunction(()=>{const a=NFLocalAudioStatus();return a.state==='running'&&a.played.ambient>0&&a.played.weather>0&&a.played.music>0},{},{timeout:12000});
await page.evaluate(()=>{Catalog.grant(s,'crossbow');Catalog.equip(s,'crossbow');playLocal('swing')});
await page.waitForFunction(()=>NFLocalAudioStatus().played.weapons>0,{},{timeout:4000});
const before=await page.evaluate(()=>NFLocalAudioStatus().played);await page.evaluate(()=>{for(const k of ['effects','ambient','weather','music'])WorldPresentation.set(s,k,0);playLocal('swing')});await page.waitForTimeout(3000);assert.deepEqual(await page.evaluate(()=>NFLocalAudioStatus().played),before,'Muted channels should not start audio nodes');
assert.equal(errors.length,0,errors.join(';'));console.log('PASS decoded model texture budget, actual walking/running clips, real offline sound playback and channel muting',JSON.stringify({budget,audio:before}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
