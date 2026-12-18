const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:987,height:443},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync('../output/preview',{recursive:true});
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
async function poll(fn,timeout=45000){const end=Date.now()+timeout;while(Date.now()<end){if(await page.evaluate(fn))return;await page.waitForTimeout(150);}throw Error('Screenshot state not ready: '+fn);}
async function shot(name){await page.waitForTimeout(400);await page.screenshot({path:'../output/preview/'+name+'.png'});}
await poll(()=>NFVisualStatus?.state==='Asset renderer active'&&NFVisualStatus.nearbyReady&&NFVisualStatus.organicTrees>0&&NFVisualStatus.regionalScenery?.landmarkDetails>0);
await shot('01-world');
const oldHeight=await page.evaluate(()=>NFVisualStatus.isometricWorldHeight),oldZoom=await page.evaluate(()=>zoom);
await page.locator('#zoomIn').click();
for(let k=0;k<100;k++){if(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)<oldHeight)break;await page.waitForTimeout(100);}assert(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)<oldHeight,'Zoom in must make the world view closer');
const closerHeight=await page.evaluate(()=>NFVisualStatus.isometricWorldHeight),closerZoom=await page.evaluate(()=>zoom);assert(closerZoom<oldZoom,'Zoom control must reduce the legacy camera distance');await shot('01b-closer-world');
await page.locator('#zoomOut').click();
for(let k=0;k<100;k++){if(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)>closerHeight)break;await page.waitForTimeout(100);}assert(await page.evaluate(()=>zoom)>closerZoom,'Zoom-out control must increase the camera distance');assert(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)>closerHeight,'Zoom out must widen the world view');

const car=await page.evaluate(()=>{const v=WorldVehicles.local(s)[0];if(!v)return false;s.enemies=[];Object.assign(s,{x:v.x,z:v.z-2});return true;});assert(car);
await poll(()=>NFVisualStatus.survivalVehicles>0);await shot('02-vehicle');
await page.evaluate(()=>NFVehicleInspection());await shot('03-vehicle-controls');await page.evaluate(()=>closePanel());
const room=await page.evaluate(()=>{const b=Immersion.layout(s).buildings.find(b=>b.kind==='home');if(!b)return false;Object.assign(s,b.door);return Immersion.enter(s,b);});assert(room);await poll(()=>NFVisualStatus.cabinetRendered===true);await shot('04-interior');await page.evaluate(()=>{closePanel();Immersion.leave(s);const z=Atlas.regions(s.world.genre).findIndex(r=>['forest','grove'].includes(r.type));if(z<0)throw Error('No forest');s.world.zone=z;s.enemies=[];s.objects=[];s.walls=[];Object.assign(s,{x:0,z:0});});await poll(()=>NFVisualStatus.regionalScenery?.theme==='forest'&&NFVisualStatus.organicTrees>=8);await shot('05-forest');
await page.evaluate(()=>NFCreator());await shot('06-character-creator');
await page.evaluate(()=>NFExpedition());
await page.getByRole('button',{name:'Explore countryside',exact:true}).click();
await poll(()=>WorldExpedition.active(s)&&NFVisualStatus?.chunkKeys?.some(k=>k.startsWith('0:')));
const site=await page.evaluate(()=>{
 const map=s.world.mapJourney.map,seed=s.world.mapJourney.seed;
 let chosen=null;
 for(let i=6;i<=11&&!chosen;i++)for(let j=6;j<=11&&!chosen;j++)for(const b of WorldMapScenery.generate(map,i,j,seed).buildings){
  const p=WorldMapJourney.arrival(map,seed,b.door);if(p&&Math.hypot(p.x-b.door.x,p.z-b.door.z)<1.5){chosen={p,b};break;}
 }
 if(!chosen)return null;
 // Recreate a valid saved checkpoint at a real generated site. Interact through the actual UI.
 s=JSON.parse(JSON.stringify(s));Object.assign(s,chosen.p);s.world.mapJourney.positions[map]={...chosen.p};Immersion.prepare(s);
 const site=WorldExpeditionContent.near(s);return site?{id:site.id,weight:Catalog.weight(s)}:null;
});
assert(site,'Expected a real searchable wilderness site');
await poll(()=>!paused&&!document.hidden&&!!WorldExpeditionContent.near(s)&&!document.getElementById('gather').disabled);
await shot('12-searchable-site');
await page.locator('#gather').click();
assert(await page.evaluate(id=>Object.hasOwn(s.world.expeditionLoot?.claimed||{},id),site.id),'Interact must permanently record the searched site');
const weight=await page.evaluate(()=>Catalog.weight(s));assert(weight>site.weight,'Actual pack must contain recovered supplies');
const verifiedSave=await page.evaluate(id=>{try{Expansion.validate(JSON.stringify(s),s.world.genre);const raw=localStorage.getItem(storage+slot),saved=Expansion.validate(raw,s.world.genre);return {ok:!!saved.world.expeditionLoot?.claimed?.[id]&&saved.world.mapExpedition?.active===true,saveBlocked,claimed:!!saved.world.expeditionLoot?.claimed?.[id],active:saved.world.mapExpedition?.active===true};}catch(e){return {ok:false,saveBlocked,error:e.message};}},site.id);assert(verifiedSave.ok,'The real save slot must persist the searched site and expedition checkpoint: '+JSON.stringify(verifiedSave));

await page.locator('#gather').click();assert.equal(await page.evaluate(()=>Catalog.weight(s)),weight,'Searching twice must not duplicate loot');
await shot('13-scavenged-site');
await page.reload();
await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
await poll(()=>WorldExpedition.active(s)&&NFVisualStatus?.preloadComplete===true&&!!WorldExpeditionContent.near(s));
assert(await page.evaluate(id=>Object.hasOwn(s.world.expeditionLoot?.claimed||{},id)&&WorldExpeditionContent.near(s)?.searched===true,site.id),'Reloaded slot must still contain the searched site');
assert.equal(await page.evaluate(()=>Catalog.weight(s)),weight,'Recovered inventory must survive reopening the slot');
await shot('14-restored-expedition');

console.log('PASS live wilderness interaction, inventory grant, and no duplicate loot');
assert.equal(errors.length,0,errors.join(';'));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
