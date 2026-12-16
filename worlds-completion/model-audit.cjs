const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:987,height:443}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
async function poll(fn,arg,timeout=65000){const end=Date.now()+timeout;while(Date.now()<end){const result=await page.evaluate(fn,arg);if(result)return result;await page.waitForTimeout(150);}throw Error('Model audit timed out: '+fn.toString());}
await poll(()=>window.NFVisualStatus?.state==='Asset renderer active'&&NFVisualStatus.nearbyReady);
await poll(()=>NFVisualStatus.organicTrees>0&&NFVisualStatus.regionalScenery?.architecture>0&&NFVisualStatus.actorLooks?.some(a=>a.kind==='survivor'&&a.materials>0),null,20000);
console.log('PASS organic trees and actual survivor material profile',JSON.stringify(await page.evaluate(()=>({trees:NFVisualStatus.organicTrees,actors:NFVisualStatus.actorLooks}))));
await page.screenshot({path:'../output/Device-Polish-World.png'});
const report=await page.evaluate(async()=>{const out={};for(const id of ['ethan','emma','hannah','andre','carlos','mei','priya','leo','mia','noah']){try{out[id]=await NFRealistic.inspectCapabilities(id);}catch(e){out[id]={error:String(e)};}}return out;});
console.log('PACKAGED AVATAR CAPABILITIES',JSON.stringify(report));assert(report.ethan?.triangles>0&&report.emma?.triangles>0,'Default adult avatar assets must contain real geometry');
for(const [id,q] of Object.entries(report)){if(q.error)continue;assert(q.triangles>0&&q.meshCount>0,id+' missing geometry');assert(q.outfits.includes('original'));assert(q.eyes.every(x=>q.morphs.includes(x)));}
// Exercise the real vehicle controls after the original model/scene assertions.
await poll(()=>NFVisualStatus.survivalVehicles>0);
const car=await page.evaluate(()=>{const v=WorldVehicles.local(s)[0];if(!v)return null;s.enemies=[];Object.assign(s,{x:v.x,z:v.z});return {id:v.id};});assert(car,'A real local survival vehicle must be available');
await page.getByRole('button',{name:'Vehicle',exact:true}).click();
await page.getByRole('button',{name:'Search vehicle',exact:true}).click();
await page.getByRole('button',{name:'Enter driver seat',exact:true}).click();
await page.getByRole('button',{name:'Start engine',exact:true}).click();
await page.getByRole('button',{name:'Drive',exact:true}).click();
await poll(()=>NFVisualStatus.driving===true);
const before=await page.evaluate(()=>{const d=WorldVehicles.driver(s);return {x:d.v.x,z:d.v.z,fuel:d.v.fuel}});
await page.evaluate(()=>{for(let i=0;i<10;i++)Immersion.move(s,0,1,.10);});
const after=await page.evaluate(()=>{const d=WorldVehicles.driver(s);return {x:d.v.x,z:d.v.z,fuel:d.v.fuel}});
assert(after.fuel<before.fuel,'Engine must consume fuel');assert(Math.hypot(after.x-before.x,after.z-before.z)>.01,'Driving must move the actual saved vehicle');
await page.getByRole('button',{name:'Vehicle controls',exact:true}).click();
await page.getByRole('button',{name:'Park and exit',exact:true}).click();
await page.getByRole('button',{name:'Return to world',exact:true}).click();
await poll(()=>NFVisualStatus.driving===false);
assert(await page.evaluate(()=>WorldVehicles.valid(s)));
console.log('PASS vehicle inspection, ignition, actual movement, parking and saved vehicle validation');
assert.equal(errors.length,0,errors.join(';'));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
