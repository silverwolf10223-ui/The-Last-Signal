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
assert.equal(errors.length,0,errors.join(';'));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
