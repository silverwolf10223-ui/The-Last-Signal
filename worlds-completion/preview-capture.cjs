const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:987,height:443},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync('../output/preview',{recursive:true});
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
async function poll(fn,timeout=45000){const end=Date.now()+timeout;while(Date.now()<end){if(await page.evaluate(fn))return;await page.waitForTimeout(150);}throw Error('Screenshot state not ready: '+fn);}
async function shot(name){await page.waitForTimeout(400);await page.screenshot({path:'../output/preview/'+name+'.png'});}
await poll(()=>NFVisualStatus?.state==='Asset renderer active'&&NFVisualStatus.nearbyReady&&NFVisualStatus.organicTrees>0&&NFVisualStatus.regionalScenery?.landmarkDetails>0);
await shot('01-world');
const car=await page.evaluate(()=>{const v=WorldVehicles.local(s)[0];if(!v)return false;s.enemies=[];Object.assign(s,{x:v.x,z:v.z-2});return true;});assert(car);
await poll(()=>NFVisualStatus.survivalVehicles>0);await shot('02-vehicle');
await page.evaluate(()=>NFVehicleInspection());await shot('03-vehicle-controls');await page.evaluate(()=>closePanel());
const room=await page.evaluate(()=>{const b=Immersion.layout(s).buildings.find(b=>b.kind==='home');if(!b)return false;Object.assign(s,b.door);return Immersion.enter(s,b);});assert(room);await poll(()=>NFVisualStatus.cabinetRendered===true);await shot('04-interior');await page.evaluate(()=>{closePanel();Immersion.leave(s);const z=Atlas.regions(s.world.genre).findIndex(r=>['forest','grove'].includes(r.type));if(z<0)throw Error('No forest');s.world.zone=z;s.enemies=[];s.objects=[];s.walls=[];Object.assign(s,{x:0,z:0});});await poll(()=>NFVisualStatus.regionalScenery?.theme==='forest'&&NFVisualStatus.organicTrees>=8);await shot('05-forest');
await page.evaluate(()=>NFCreator());await shot('06-character-creator');assert.equal(errors.length,0,errors.join(';'));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
