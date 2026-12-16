const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});try{
const page=await b.newPage({viewport:{width:987,height:443}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// Poll real browser state without Playwright's CSP-incompatible string evaluation.
async function waitState(predicate,arg,{timeout=12000}={}){
 const started=Date.now();let lastError;
 while(Date.now()-started<timeout){
  try{if(await page.evaluate(predicate,arg))return;}catch(e){if(!/Execution context was destroyed|Cannot find context with specified id|Cannot find context with id/i.test(e.message))throw e;lastError=e.message;}
  await page.waitForTimeout(100);
 }
 const diagnostic=await page.evaluate(()=>({visual:window.NFVisualStatus,audio:window.NFLocalAudioStatus?.(),hidden:document.hidden,panel:document.getElementById('panel')?.className})).catch(e=>({error:e.message}));
 throw Error('Timeout: '+predicate.toString()+'; last context error: '+(lastError||'none')+'; state: '+JSON.stringify(diagnostic));
}
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await page.evaluate(()=>NFRenderOptions());await page.getByLabel('Model texture resolution',{exact:true}).selectOption('512');await page.getByRole('button',{name:'Restart with selected texture budget',exact:true}).click();
await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
await waitState(()=>window.NFVisualStatus?.state==='Asset renderer active'&&window.NFVisualStatus?.nearbyReady&&document.getElementById('nf-startup').hidden,{},{timeout:65000});
const budget=await page.evaluate(()=>NFVisualStatus.modelTextureBudget);
assert.equal(budget.mode,'512');assert(budget.resized>0,JSON.stringify(budget));assert(budget.beforePixels>budget.afterPixels,JSON.stringify(budget));
await page.evaluate(()=>{s.enemies=[];Simulation.init(s.world).audio=true;Simulation.init(s.world).weather='Storm';for(const k of ['effects','ambient','weather','music'])WorldPresentation.set(s,k,75);});
await page.keyboard.down('w');await waitState(()=>NFLocalAudioStatus().played.steps>0&&NFVisualStatus.playerMotion?.animation==='Walk',{},{timeout:12000});await page.keyboard.up('w');
await page.getByRole('button',{name:'Sprint',exact:true}).click();await page.keyboard.down('w');await waitState(()=>NFVisualStatus.playerMotion?.animation==='Run',{},{timeout:12000});await page.keyboard.up('w');await page.getByRole('button',{name:'Walk',exact:true}).click();
await waitState(()=>{const a=NFLocalAudioStatus();return a.state==='running'&&a.played.ambient>0&&a.played.weather>0&&a.played.music>0},{},{timeout:12000});
await page.evaluate(()=>{Catalog.grant(s,'crossbow');Catalog.equip(s,'crossbow');playLocal('swing')});
await waitState(()=>NFLocalAudioStatus().played.weapons>0,{},{timeout:4000});
const before=await page.evaluate(()=>NFLocalAudioStatus().played);await page.evaluate(()=>{for(const k of ['effects','ambient','weather','music'])WorldPresentation.set(s,k,0);playLocal('swing')});await page.waitForTimeout(3000);assert.deepEqual(await page.evaluate(()=>NFLocalAudioStatus().played),before,'Muted channels should not start audio nodes');
await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await waitState(()=>NFLocalAudioStatus().state==='suspended'&&NFLocalAudioStatus().active===0,{},{timeout:5000});await page.waitForTimeout(500);const hiddenFrames=await page.evaluate(()=>NFVisualStatus.completedFrames);await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>NFVisualStatus.completedFrames),hiddenFrames,'Background renderer must not draw');await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await waitState(n=>NFVisualStatus.completedFrames>n,hiddenFrames,{timeout:12000});await waitState(()=>NFLocalAudioStatus().state==='running',{},{timeout:5000});
const drag=async(sensitivity)=>{await page.evaluate(v=>{NFOptions.graphics().sensitivity=v;yaw=0;},sensitivity);const box=await page.locator('#view').boundingBox();await page.mouse.move(box.x+box.width*.50,box.y+box.height*.45);await page.mouse.down();await page.mouse.move(box.x+box.width*.50+50,box.y+box.height*.45,{steps:5});await page.mouse.up();return await page.evaluate(()=>Math.abs(yaw));};
const low=await drag(.4),high=await drag(1.8);assert(low>.05&&high>low*3.8,JSON.stringify({low,high}));
await page.evaluate(()=>NFCreator());await page.getByRole('button',{name:'Emma',exact:false}).first().click();await page.getByRole('button',{name:'Apply and enter world',exact:true}).click();await waitState(()=>NFVisualStatus.actualAvatar==='emma',{},{timeout:65000});assert.equal(await page.evaluate(()=>NFOptions.character().avatar),'emma');await page.screenshot({path:'../output/Female-Character-Gameplay.png'});
await page.evaluate(()=>hub(true));const menu=page.locator('.nf-menu-grid'),tabs=page.locator('.nf-menu-tabs');assert(await menu.locator(':scope > *').count()>4);await tabs.getByRole('button',{name:'System',exact:true}).click();assert(await menu.locator(':scope > *[hidden]').count()>0);const visible=await menu.locator(':scope > *:visible').allTextContents();assert(visible.length>0);assert(await page.evaluate(v=>v.every(t=>WorldMenu.category(t)==='System'),visible));await tabs.getByRole('button',{name:'All',exact:true}).click();assert.equal(await menu.locator(':scope > *[hidden]').count(),0);await page.evaluate(()=>settings());assert(await page.locator('#panel.nf-settings-polished').count());console.log('PASS main menu category filtering, consolidated settings and foreground audio recovery');
assert.equal(errors.length,0,errors.join(';'));console.log('PASS background draw suspension and resume, sensitivity-driven camera rotation and real female adult avatar');console.log('PASS decoded model texture budget, actual walking/running clips, real offline sound playback and channel muting',JSON.stringify({budget,audio:before}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
