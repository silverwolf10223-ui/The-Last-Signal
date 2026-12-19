const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:987,height:443},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync('../output/preview',{recursive:true});
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
async function poll(fn,timeout=45000,arg){const end=Date.now()+timeout;while(Date.now()<end){if(await page.evaluate(fn,arg))return;await page.waitForTimeout(150);}throw Error('Screenshot state not ready: '+fn);}
async function shot(name){await page.waitForTimeout(400);await page.screenshot({path:'../output/preview/'+name+'.png'});}
await poll(()=>NFVisualStatus?.state==='Asset renderer active'&&NFVisualStatus.nearbyReady&&NFVisualStatus.organicTrees>0&&NFVisualStatus.regionalScenery?.landmarkDetails>0);
await shot('01-world');
const oldHeight=await page.evaluate(()=>NFVisualStatus.isometricWorldHeight),oldZoom=await page.evaluate(()=>zoom);
await page.locator('#zoomIn').click();
for(let k=0;k<100;k++){if(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)<oldHeight)break;await page.waitForTimeout(100);}assert(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)<oldHeight,'Zoom in must make the world view closer');
const closerHeight=await page.evaluate(()=>NFVisualStatus.isometricWorldHeight),closerZoom=await page.evaluate(()=>zoom);assert(closerZoom<oldZoom,'Zoom control must reduce the legacy camera distance');await shot('01b-closer-world');
await page.locator('#zoomOut').click();
for(let k=0;k<100;k++){if(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)>closerHeight)break;await page.waitForTimeout(100);}assert(await page.evaluate(()=>zoom)>closerZoom,'Zoom-out control must increase the camera distance');assert(await page.evaluate(()=>NFVisualStatus.isometricWorldHeight)>closerHeight,'Zoom out must widen the world view');

// Check the real Android-style pointer controls before combat and travel stress the world.
await page.evaluate(()=>{s.enemies=[];Immersion.data(s).stamina=100;CombatV2.guard(s,false);Catalog.grant(s,'club',1);Catalog.equip(s,'club');});
await poll(()=>!paused&&!window.NFAssetGate&&attackCooldown<=.01);
const lightBefore=await page.evaluate(()=>CombatV2.data(s).stats.light);
await page.locator('#attack').click({timeout:3000});
await poll(n=>CombatV2.data(s).stats.light===n+1,5000,lightBefore);
await poll(()=>attackCooldown<=.01,10000);
const heavyBefore=await page.evaluate(()=>CombatV2.data(s).stats.heavy);
const attackRect=await page.locator('#attack').boundingBox();assert(attackRect,'Attack control is visible');
await page.mouse.move(attackRect.x+attackRect.width/2,attackRect.y+attackRect.height/2);
await page.mouse.down();await page.waitForTimeout(1600);await page.mouse.up();
await poll(n=>CombatV2.data(s).stats.heavy===n+1,6000,heavyBefore);
assert.equal(await page.evaluate(()=>CombatV2.data(s).stats.light),lightBefore+1,'Heavy hold must not double fire light attack');
console.log('PASS real pointer tap and hold with single dispatch');
await poll(()=>attackCooldown<=.01,10000);
// Distinct original firearm geometry follows the rig, and the FE pointer fires real ammunition.
await page.evaluate(()=>{Catalog.grant(s,'servicePistol');Catalog.equip(s,'servicePistol');Catalog.grant(s,'pistolAmmo',16);Immersion.data(s).stamina=100;CombatV2.reload(s);});
await poll(()=>NFVisualStatus.heldWeapon?.id==='servicePistol'&&NFVisualStatus.heldWeapon.parts>=3&&CombatV2.status(s).rounds===8);
await page.locator('#attack').click({timeout:5000});
await poll(()=>CombatV2.status(s).rounds===7,5000);
await poll(()=>NFVisualStatus.weaponAnimation?.mode==='strike'&&NFVisualStatus.weaponAnimation?.family==='pistol'&&NFVisualStatus.weaponAnimation?.bones>=4&&NFVisualStatus.weaponAnimation?.legs>=2,10000);
await page.screenshot({path:'../output/preview/01c-firearm-animation.png'});
assert.equal(await page.evaluate(()=>WorldMovement.heard(s,{x:s.x+20,z:s.z})?.kind),'gunshot');
await poll(()=>attackCooldown<=.01,10000);
await page.evaluate(()=>{Catalog.equip(s,'club');Immersion.data(s).stamina=100;});
console.log('PASS real 3D skeletal firearm action, held geometry, ammunition and gunshot noise');

const car=await page.evaluate(()=>{const v=WorldVehicles.local(s)[0];if(!v)return false;s.enemies=[];Object.assign(s,{x:v.x,z:v.z-2});return true;});assert(car);
await poll(()=>NFVisualStatus.survivalVehicles>0);await shot('02-vehicle');
await page.evaluate(()=>NFVehicleInspection());await shot('03-vehicle-controls');await page.evaluate(()=>closePanel());
const room=await page.evaluate(()=>{const b=Immersion.layout(s).buildings.find(b=>b.kind==='home');if(!b)return false;Object.assign(s,b.door);return Immersion.enter(s,b);});assert(room);await poll(()=>NFVisualStatus.cabinetRendered===true);await shot('04-interior');await page.evaluate(()=>{closePanel();Immersion.leave(s);const z=Atlas.regions(s.world.genre).findIndex(r=>['forest','grove'].includes(r.type));if(z<0)throw Error('No forest');s.world.zone=z;s.enemies=[];s.objects=[];s.walls=[];Object.assign(s,{x:0,z:0});});await poll(()=>NFVisualStatus.regionalScenery?.theme==='forest'&&NFVisualStatus.organicTrees>=8);await shot('05-forest');
await page.evaluate(()=>NFCreator());await shot('06-character-creator');
await page.evaluate(()=>NFExpedition());
await page.getByRole('button',{name:'Explore countryside',exact:true}).click();
await poll(()=>WorldExpedition.active(s)&&NFVisualStatus?.chunkKeys?.some(k=>k.startsWith('0:')));
// Walk through actual facilities using their authoritative collision and interaction code.
async function locateFacility(map,kind){
 const result=await page.evaluate(({map,kind})=>{
   const b=WorldMapScenery.landmarks(map).find(q=>q.kind===kind);if(!b)return null;
   const p=WorldMapJourney.arrival(map,s.world.mapJourney.seed,b.door);if(!p)return null;
   s=JSON.parse(JSON.stringify(s));Object.assign(s,p);s.world.mapJourney.positions[map]={...p};Immersion.prepare(s);
   const near=WorldExpeditionContent.near(s);return near?.id==='b:'+b.id?{id:near.id,weight:Catalog.weight(s),kind}:null;
 },{map,kind});
 assert(result,'Real facility entrance must be reachable: '+kind);return result;
}
async function enterFacility(map,kind,name){
 const site=await locateFacility(map,kind);
 await poll(()=>!paused&&!document.hidden&&!!WorldExpeditionContent.near(s)&&!document.getElementById('gather').disabled);
 await page.locator('#gather').click();await poll(()=>NFVisualStatus.roomTransition?.kind==='enter'&&NFVisualStatus.roomTransition.angle>0,10000);await poll(()=>WorldExpeditionInterior.active(s)&&NFVisualStatus?.expeditionInterior?.kind===WorldExpeditionInterior.current(s)?.building.kind);
 assert(await page.evaluate(()=>WorldExpeditionInterior.valid(s)&&NFVisualStatus.expeditionInterior.furniture>=2&&NFVisualStatus.chunkKeys.length>0));
 await poll(()=>WorldPlayability.readyForCombat(s)&&!document.getElementById('attack').disabled&&WorldPlayability.radar(s,WorldMapScenery,WorldChunks,WorldExpeditionInterior)?.mode==='interior');await shot(name);console.log('Captured',name);return site;
}
async function walkInside(target){
 assert(await page.evaluate(target=>{
  const plan=WorldExpeditionInterior.current(s),container=plan.containers.find(c=>c.id===target),p=plan[target]||container?.access;if(!p)return false;
  const walk=at=>{for(let j=0;j<300;j++){const dx=at.x-s.x,dz=at.z-s.z;if(Math.hypot(dx,dz)<.10)return true;Immersion.move(s,dx,dz,.1);}return false;};
  return walk({x:plan.building.x,z:s.z})&&walk({x:plan.building.x,z:p.z})&&walk(p);
 },target),'Walk through unobstructed interior aisle to '+target);
}
async function exitFacility(){
 await walkInside('entry');await page.locator('#gather').click();await poll(()=>!WorldExpeditionInterior.active(s)&&NFVisualStatus?.expeditionInterior===null);
}
async function travelFacility(map){
 console.log('Travel attempt',map,await page.evaluate(()=>({x:s.x,z:s.z,map:s.world.mapJourney?.map,active:WorldExpedition.active(s),interior:WorldExpeditionInterior.active(s),dead:s.dead,room:Immersion.room(s)?.id,driver:!!window.WorldVehicles?.driver(s),paused,visual:NFVisualStatus?.state,chunks:NFVisualStatus?.chunkKeys?.slice(0,4)})));
 // Stage the player near the real highway crossing; movement, not a travel button,
 // connects each adjacent region. The test skips the long drive to the border.
 await page.evaluate(map=>{for(let i=0;i<3&&s.world.mapJourney.map!==map;i++){const current=s.world.mapJourney.map,order=[1,0,2],dir=Math.sign(order.indexOf(map)-order.indexOf(current));if(!WorldExpedition.relocate(s,{x:dir*4992.8,z:0})||!WorldExpedition.move(s,dir,0,.15))throw Error('Could not walk across regional highway');}if(s.world.mapJourney.map!==map)throw Error('Highway did not reach destination');persist();},map);
 await page.waitForTimeout(1000);
 console.log('Travel result',map,await page.evaluate(()=>({x:s.x,z:s.z,map:s.world.mapJourney?.map,active:WorldExpedition.active(s),interior:WorldExpeditionInterior.active(s),dead:s.dead,paused,driver:!!window.WorldVehicles?.driver(s),room:Immersion.room(s)?.id,visual:NFVisualStatus?.state,chunks:NFVisualStatus?.chunkKeys?.slice(0,4),error:NFVisualStatus?.error,body:document.body.innerText.slice(-350)})));
 await poll(expected=>WorldExpedition.active(s)&&s.world.mapJourney.map===expected&&NFVisualStatus?.chunkKeys?.some(k=>k.startsWith(expected+':')),30000,map);
 assert(await page.evaluate(()=>{const r=WorldPlayability.radar(s,WorldMapScenery,WorldChunks,WorldExpeditionInterior);return r?.mode==='expedition'&&r.x===s.x&&r.z===s.z&&r.map===s.world.mapJourney.map;}),'Radar follows real expedition coordinates');
}
const gas=await enterFacility(0,'gas','12-rural-gas-interior');await walkInside('access');await page.locator('#gather').click();assert(await page.evaluate(()=>WorldVehicles.state(s).canFound&&WorldVehicles.state(s).fuelCan>=0&&WorldVehicles.state(s).fuelCan<=5),'Actual fuel can receives the available random gas stock');await exitFacility();
await travelFacility(1);const base=await enterFacility(1,'military','12b-government-base-interior');await walkInside('access');await page.locator('#gather').click();assert(await page.evaluate(()=>s.inventory.crossbow>0&&s.inventory.boltAmmo>=8&&s.inventory.hazmat>0),'Military loot includes working weapon, ammo, armor');await exitFacility();
await travelFacility(2);const mall=await enterFacility(2,'mall','12c-mall-interior');await exitFacility();
const site=await enterFacility(2,'hospital','12d-hospital-interior');
await poll(()=>NFVisualStatus?.expeditionInterior?.partitions>=3);
assert(await page.evaluate(()=>{
 const p=WorldExpeditionInterior.current(s),w=p.partitions.find(q=>q.side===1),old={x:s.x,z:s.z};
 if(!w||!WorldExpeditionInterior.solid(p,w.x,w.z)||WorldExpeditionInterior.solid(p,p.building.x,w.z))return false;
 const from={x:w.x,z:w.z-.55},to={x:w.x,z:w.z+.55};if(WorldExpeditionInterior.solid(p,from.x,from.z)||WorldExpeditionInterior.solid(p,to.x,to.z))return false;
 try{Object.assign(s,from);s.world.expeditionInterior.position={...from};const e={...to,hp:30,expedition:true,nfInside:WorldOverhaul.location(s).key,nfInsideFloor:0};return WorldExpeditionInterior.valid(s)&&!CombatV2.los(s,e)&&!WorldOverhaul.visibleToPlayer(s,e,{x:0,z:1});}
 finally{Object.assign(s,old);s.world.expeditionInterior.position={...old};}
}),'Rendered hospital partitions block movement and wall-separated views');
console.log('PASS actual hospital room dividers, clear aisle and concealed wall-separated infected');
// Stage the power outage in a disposable state. Advancing a fixture clock also advances
// merchant schedules and other lazily evaluated world state; never rewind only the clock.
const lightFixture=await page.evaluate(()=>{const snapshot=JSON.stringify(s),disk=Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]));const m=Simulation.init(s.world),b=WorldOverhaul.body(s),p=WorldOverhaul.place(s).p;m.hour=900;p.generator=false;p.fuel=0;b.light=false;return {snapshot,disk};});
await poll(()=>NFVisualStatus.lighting?.dark===true&&NFVisualStatus.lighting.fog===0&&NFVisualStatus.lighting.fill<.5&&!NFVisualStatus.lighting.flashlight);
await page.screenshot({path:'../output/preview/12d2-dark-hospital.png'});
await page.evaluate(()=>{Catalog.grant(s,'flashlight');WorldOverhaul.placeAction(s,'flashlight');});
await poll(()=>NFVisualStatus.lighting?.dark===true&&NFVisualStatus.lighting.flashlight===true&&NFVisualStatus.lighting.flashlightCone>0&&NFVisualStatus.lighting.fog===0);
await page.screenshot({path:'../output/preview/12d3-directional-flashlight.png'});
await page.evaluate(old=>{for(const k of Object.keys(s))delete s[k];Object.assign(s,JSON.parse(old.snapshot));for(const k of Object.keys(localStorage))if(!Object.hasOwn(old.disk,k))localStorage.removeItem(k);for(const [k,v] of Object.entries(old.disk))localStorage.setItem(k,v);Expansion.validate(JSON.stringify(s),s.world.genre);},lightFixture);
await poll(()=>NFVisualStatus.lighting?.dark===false);
console.log('PASS actual unpowered hospital fill remains dark with no indoor fog and a working directional flashlight');
await walkInside('access');await poll(()=>!!WorldExpeditionInterior.nearLoot(s));await shot('12e-hospital-storage');
assert(await page.evaluate(()=>{const p=WorldExpeditionInterior.current(s);return p.containers.some(c=>WorldExpeditionContent.surfaceLoot(s,p,c).length>0);}), 'Hospital has actual surface item rewards');

await page.locator('#gather').click();assert(await page.evaluate(id=>Object.hasOwn(s.world.expeditionLoot?.claimed||{},id),site.id),'Storage interaction must permanently record the searched site');
const weight=await page.evaluate(()=>Catalog.weight(s));assert(weight>site.weight,'Actual pack must contain recovered supplies');
const verifiedSave=await page.evaluate(id=>{try{Expansion.validate(JSON.stringify(s),s.world.genre);const raw=localStorage.getItem(storage+slot),saved=Expansion.validate(raw,s.world.genre);return {ok:!!saved.world.expeditionLoot?.claimed?.[id]&&saved.world.expeditionInterior?.id===id.slice(2)&&saved.world.mapExpedition?.active===true,saveBlocked};}catch(e){return {ok:false,saveBlocked,error:e.message};}},site.id);assert(verifiedSave.ok,'The real slot must persist the searched site and indoor checkpoint: '+JSON.stringify(verifiedSave));
await page.locator('#gather').click();assert.equal(await page.evaluate(()=>Catalog.weight(s)),weight,'Searching twice must not duplicate loot');
await shot('13-scavenged-hospital');
await page.reload();await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
await poll(()=>WorldExpedition.active(s)&&WorldExpeditionInterior.active(s)&&NFVisualStatus?.expeditionInterior?.kind==='hospital'&&NFVisualStatus?.preloadComplete===true);
assert(await page.evaluate(id=>Object.hasOwn(s.world.expeditionLoot?.claimed||{},id)&&WorldExpeditionInterior.current(s)?.building.id===id.slice(2)&&WorldExpeditionInterior.valid(s),site.id),'Reloaded slot must retain interior and searched status');
assert.equal(await page.evaluate(()=>Catalog.weight(s)),weight,'Recovered inventory must survive reopening the slot');await shot('14-restored-hospital-interior');
const secondary=await page.evaluate(()=>WorldExpeditionInterior.current(s).containers.find(c=>!c.primary&&['medicalcart','medcabinet','reception','bench'].includes(c.type)));
assert(secondary,'Hospital must have an independently searchable physical object');
await walkInside(secondary.id);await poll(id=>WorldExpeditionInterior.nearContainer(s)?.id===id&&NFVisualStatus?.expeditionInterior?.searchTarget===id,10000,secondary.id);
await page.locator('#gather').click();await poll(id=>WorldExpeditionContent.searched(s,id),10000,secondary.id);
const secondWeight=await page.evaluate(()=>Catalog.weight(s));assert(secondWeight>weight,'Secondary container should add real supplies');
assert(await page.evaluate(id=>{const p=WorldExpeditionInterior.current(s),r=WorldPlayability.radar(s,WorldMapScenery,WorldChunks,WorldExpeditionInterior);return r.props.find(v=>v.searchId===id)?.searched&&WorldExpeditionContent.progress(s,p).done===2;},secondary.id),'Radar marks only the searched storage and updates room progress');
await page.locator('#gather').click();assert.equal(await page.evaluate(()=>Catalog.weight(s)),secondWeight,'Repeated secondary search cannot duplicate supplies');
await poll(()=>!!document.getElementById('message').textContent&&getComputedStyle(document.getElementById('nf-expedition-hint')).visibility==='hidden',6000);
await shot('14b-hospital-secondary-container');
await poll(()=>!document.getElementById('message').textContent&&getComputedStyle(document.getElementById('nf-expedition-hint')).visibility==='visible'&&document.getElementById('nf-expedition-hint').textContent.includes('Searched'),10000);
await shot('14c-hospital-clear-search-hint');
// The physical primary cabinet has been searched. Move and dismantle through touch UI.
await walkInside('access');
const cabinet=await page.evaluate(()=>{const p=WorldExpeditionInterior.current(s),q=p.stash;return {id:q.id,x:q.x,z:q.z,total:p.props.length};});
await poll(()=>WorldExpeditionInterior.nearFurniture(s).some(q=>q.loot));
await page.evaluate(()=>{if(!s.inventory.cloth)Catalog.grant(s,'cloth',1);});
await page.locator('#nf-furniture').click();
const storageId=await page.evaluate(()=>WorldExpeditionInterior.storageTarget(s)?.id);
assert(storageId,'Searched primary cabinet accepts real stored supplies');
await page.getByLabel('Item to store',{exact:true}).selectOption('cloth');
await page.getByRole('button',{name:'Store one item',exact:true}).click();
assert(await page.evaluate(id=>WorldExpeditionInterior.stored(s,id).cloth===1,storageId),'Store must move an item into the actual cabinet');
await page.getByRole('button',{name:/^Take .*cloth/i}).click();
assert(await page.evaluate(id=>!WorldExpeditionInterior.stored(s,id).cloth,storageId),'Taking an item removes it from cabinet storage');
await page.getByRole('button',{name:'Move north',exact:true}).first().click();
assert(await page.evaluate(c=>{const q=WorldExpeditionInterior.current(s).props.find(v=>v.id===c.id);return !!q&&Math.hypot(q.x-c.x,q.z-c.z)>.3&&WorldExpeditionInterior.validFurniture(s);},cabinet),'Existing cabinet must physically move');
await page.getByRole('button',{name:'Dismantle · toolkit',exact:true}).first().click();
assert(await page.evaluate(c=>WorldExpeditionInterior.current(s).props.length===c.total-1&&!WorldExpeditionInterior.current(s).props.some(q=>q.id===c.id)&&WorldExpeditionInterior.validFurniture(s)&&persist(),cabinet),'Dismantled cabinet must disappear and save');
await page.getByRole('button',{name:'Resume',exact:true}).click();
await poll(c=>NFVisualStatus?.expeditionInterior?.furniture===c.total-1,15000,cabinet);
await shot('14c2-dismantled-cabinet');
console.log('PASS persistent physical furniture movement and dismantling in real 3D hospital');

const salvagedWeight=await page.evaluate(()=>Catalog.weight(s));assert(salvagedWeight>secondWeight,'Dismantling grants a real salvage item');
await page.reload();await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
await poll(id=>WorldExpeditionInterior.active(s)&&NFVisualStatus?.preloadComplete&&WorldExpeditionContent.searched(s,id),30000,secondary.id);
assert.equal(await page.evaluate(()=>Catalog.weight(s)),salvagedWeight,'Search and reclaimed materials persist through slot reload');
assert(await page.evaluate(c=>!WorldExpeditionInterior.current(s).props.some(q=>q.id===c.id),cabinet),'Removed furniture must stay removed after reload');
await walkInside('stairs');await page.locator('#gather').click();await page.getByRole('button',{name:'Go up to floor 1',exact:true}).click();
await poll(()=>NFVisualStatus.roomTransition?.kind==='stairs'&&NFVisualStatus.roomTransition.elevation>0,10000);await poll(()=>WorldExpeditionInterior.current(s)?.floor===1&&NFVisualStatus?.expeditionInterior?.floor===1&&NFVisualStatus?.lighting?.fog===0);
await shot('14d-hospital-upper-floor');
assert(await page.evaluate(()=>{try{return !!Expansion.validate(JSON.stringify(s),s.world.genre)&&!WorldExpeditionInterior.leave(s);}catch{return false;}}));
await walkInside('stairs');await page.locator('#gather').click();await page.getByRole('button',{name:'Return to ground floor',exact:true}).click();await poll(()=>WorldExpeditionInterior.current(s)?.floor===0&&NFVisualStatus?.expeditionInterior?.floor===0);
await walkInside('stairs');await page.locator('#gather').click();await page.getByRole('button',{name:'Go down to basement',exact:true}).click();await poll(()=>WorldExpeditionInterior.current(s)?.floor===-1&&NFVisualStatus?.expeditionInterior?.floor===-1);await shot('14e-hospital-basement');
await walkInside('stairs');await page.locator('#gather').click();await page.getByRole('button',{name:'Return to ground floor',exact:true}).click();await poll(()=>WorldExpeditionInterior.current(s)?.floor===0&&NFVisualStatus?.expeditionInterior?.floor===0);
await exitFacility();await shot('15-exited-hospital');
const foe=await page.evaluate(()=>{
 const map=s.world.mapJourney.map,seed=s.world.mapJourney.seed;
 // Arrange a real generated encounter, without fabricating an enemy or directly granting a kill.
 for(let i=6;i<13;i++)for(let j=6;j<13;j++)for(const def of WorldExpeditionThreats.defs(map,i,j,seed)){
  const setup=WorldMapJourney.arrival(map,seed,{x:def.x+13,z:def.z});if(!setup)continue;
  s=JSON.parse(JSON.stringify(s));Object.assign(s,setup);s.world.mapJourney.positions[map]={...setup};Immersion.prepare(s);
  if(!WorldExpedition.active(s))throw Error('Town repair invalidated wilderness checkpoint');
  const enemy=s.enemies.find(e=>e.id===def.id&&e.hp>0);if(!enemy)continue;
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6,p=WorldMapJourney.arrival(map,seed,{x:enemy.x+Math.cos(a)*1.7,z:enemy.z+Math.sin(a)*1.7});
   if(!p||Math.hypot(p.x-enemy.x,p.z-enemy.z)>2.2)continue;
   s=JSON.parse(JSON.stringify(s));Object.assign(s,p);s.world.mapJourney.positions[map]={...p};Immersion.prepare(s);
   if(!WorldExpedition.active(s)||Math.max(Math.abs(s.x),Math.abs(s.z))<96)throw Error('Wilderness encounter moved into town bounds');
   const t=s.enemies.find(e=>e.id===enemy.id);if(!t||!CombatV2.los(s,t))continue;
   const nearest=s.enemies.filter(e=>e.hp>0&&Game.dist(s,e)<2.4&&CombatV2.los(s,e)).sort((a,b)=>Game.dist(s,a)-Game.dist(s,b))[0];if(nearest?.id!==t.id)continue;
   Catalog.grant(s,'axe',1);Catalog.equip(s,'axe');s.hp=100;Immersion.data(s).stamina=100;CombatV2.guard(s,false);return t.id;
  }
 }return null;
});
assert(foe,'Expected a real, reachable infected from the streamed map');
// Freeze simulation only while taking the review screenshot. The real UI taps below run live.
// Wait for a live rendered frame before pausing simulation for a review screenshot.
const threatRender=()=>page.evaluate(id=>({enemy:s.enemies.find(e=>e.id===id),player:{x:s.x,z:s.z},room:Immersion.room(s)?.id,interior:WorldExpeditionInterior.active(s),expedition:WorldExpedition.active(s),paused,dead:s.dead,gate:!!window.NFAssetGate,renderer:NFVisualStatus?.state,rendererError:NFVisualStatus?.error,models:NFVisualStatus?.actorModels?.filter(m=>m.id==='enemy:'+id),frames:NFVisualStatus?.completedFrames,projection:NFVisualStatus?.projection}),foe);
console.log('Encounter staged',JSON.stringify(await threatRender()));
try{await poll(id=>NFVisualStatus?.actorModels?.some(m=>m.id==='enemy:'+id&&(m.visible||m.proxyVisible)),15000,foe);}
catch(e){console.log('Encounter visual failure',JSON.stringify(await threatRender()),'page errors',JSON.stringify(errors));await shot('16b-combat-visual-failure');throw e;}
await page.evaluate(()=>{paused=true;});
await shot('16-live-infected');
await page.evaluate(()=>{paused=false;});
const combatState=()=>page.evaluate(id=>({paused,dead:s.dead,hp:s.hp,stamina:Immersion.data(s).stamina,gate:!!window.NFAssetGate,attackCooldown,stats:{...CombatV2.data(s).stats},equipped:Catalog.state(s).equipped.weapon,weaponDurability:Catalog.state(s).durability.axe,target:s.enemies.find(e=>e.id===id),hudVisible:getComputedStyle(document.getElementById('attack')).visibility,modal:window.NFCleanHUD?.modal()}),foe);
for(let k=0;k<6;k++){
 if(await page.evaluate(id=>s.enemies.some(e=>e.id===id&&e.hp===0),foe))break;
 try {
  await poll(()=>attackCooldown<=.01&&!paused&&!s.dead&&!window.NFAssetGate&&WorldPlayability.readyForCombat(s),12000);
  const before=await combatState();
  await page.locator('#attack').click({timeout:3000});
  await poll(n=>CombatV2.data(s).stats.light>n||s.dead,5000,before.stats.light);
  const after=await combatState();
  console.log('Real attack tap',k,JSON.stringify({before,after}));
  assert.equal(after.stats.light,before.stats.light+1,'Attack tap must perform exactly one real action');
 } catch(e){console.log('Attack state after failure',JSON.stringify(await combatState()));await shot('16b-combat-failure');throw e;}
}
assert(await page.evaluate(id=>s.enemies.some(e=>e.id===id&&e.hp===0),foe),'Real combat must kill the targeted wilderness enemy');
const nearby=await page.evaluate(id=>{
 const e=s.enemies.find(q=>q.id===id);if(!e)return {ok:false,reason:'missing'};
 // Walk to interaction range if a long-reach attack defeated the enemy a little too far away.
 if(WorldExpeditionThreats.nearCorpse(s)?.id!==id){
  const dx=e.x-s.x,dz=e.z-s.z,d=Math.hypot(dx,dz);
  for(let k=0;k<8&&WorldExpeditionThreats.nearCorpse(s)?.id!==id&&d>.4;k++)Immersion.move(s,dx/d,dz/d,.08);
 }
 return {ok:WorldExpeditionThreats.nearCorpse(s)?.id===id,id,distance:Game.dist(s,e),near:WorldExpeditionThreats.nearCorpse(s)?.id,record:s.world.expeditionThreats.records[id],food:s.inventory.food||0,cloth:s.inventory.cloth||0};
},foe);assert(nearby.ok,'Corpse must be physically reachable: '+JSON.stringify(nearby));
await page.locator('#gather').click();
const corpseSearch=await page.evaluate(id=>({ok:s.world.expeditionThreats.records[id]?.hp===0&&s.world.expeditionThreats.records[id]?.looted===true,food:s.inventory.food||0,cloth:s.inventory.cloth||0,message:document.querySelector('#message')?.textContent,saveBlocked,record:s.world.expeditionThreats.records[id]}),foe);
assert(corpseSearch.ok&&corpseSearch.food===nearby.food+1&&corpseSearch.cloth===nearby.cloth+1,'Defeated enemy loot must persist: '+JSON.stringify(corpseSearch));
const persisted=await page.evaluate(id=>{try{return Expansion.validate(localStorage.getItem(storage+slot),s.world.genre).world.expeditionThreats.records[id]?.looted===true}catch(e){return e.message}},foe);
assert.equal(persisted,true,'Searched body must survive saved slot');
console.log('PASS killed and searched '+foe+'; single reward saved');

await shot('17-defeated-infected');
await travelFacility(1);await travelFacility(2);
assert(await page.evaluate(id=>s.world.expeditionThreats.records[id]?.looted===true&&!s.enemies.some(e=>e.id===id&&e.hp>0),foe),'Traveling must not respawn a defeated enemy');

console.log('PASS real facility interiors, walkable floor collision, storage grant, no duplicate loot, indoor save reload, exit');
// Real 3D wilderness vehicle with actual local UI search, ignition and park.
// Stage a quiet parking area in the disposable test world (no user save changes).
const parked=await page.evaluate(()=>{
 // A highway crossing leaves us at the rural city boundary. Stage at the
 // hospital parking area before looking for a generated, unsearched car.
 const hospital=WorldMapScenery.landmarks(2).find(b=>b.kind==='hospital');
 if(!hospital||!WorldExpedition.relocate(s,WorldMapJourney.arrival(2,s.world.mapJourney.seed,hospital.door)))return null;
 WorldExpeditionThreats.sync(s,true);
 const candidates=WorldVehicles.local(s).filter(v=>v.type!=='tank'&&!v.searched&&(!v.keySite||s.world.expeditionLoot?.claimed?.['b:'+v.keySite]));
 for(const v of candidates){for(const n of [1,-1]){
  const p={x:v.x+Math.cos(v.yaw)*n*1.8,z:v.z-Math.sin(v.yaw)*n*1.8};
  if(WorldExpedition.blocked(s,p.x,p.z)||WorldVehicles.blocked(s,p.x,p.z))continue;
  if(!WorldExpedition.relocate(s,p))continue;WorldExpeditionThreats.sync(s,true);
  s.enemies=s.enemies.filter(e=>Game.dist(s,e)>8);
  if(!WorldVehicles.near(s,v)||WorldExpeditionContent.near(s)?.kind==='building')continue;
  return {id:v.id,type:v.type};
 }}
 return null;
});
assert(parked,'A reachable wilderness vehicle must be present');
await poll(()=>NFVisualStatus?.survivalVehicles>0&&NFVisualStatus?.vehicleGeometry>0);
await page.locator('#gather').click();
await page.getByRole('button',{name:'Search vehicle',exact:true}).click();
// Major repair goes through the actual inspection panel, not just a state helper.
const repairFixture=await page.evaluate(id=>{const v=WorldVehicles.state(s).cars[id];v.battery=0;s.inventory.vehicleBattery=0;Catalog.grant(s,'toolkit');Catalog.grant(s,'wire');NFVehicleInspection();return {hour:Simulation.init(s.world).hour,wire:s.inventory.wire,gain:WorldVehicles.repairPlan(s,v,'battery').gain};},parked.id);
await page.getByRole('button',{name:'Repair battery · +'+repairFixture.gain+'%',exact:true}).isDisabled().then(x=>assert(x));
await page.evaluate(()=>{Catalog.grant(s,'vehicleBattery');NFVehicleInspection();});
await page.getByRole('button',{name:'Repair battery · +'+repairFixture.gain+'%',exact:true}).click();
assert(await page.evaluate(({id,wire,hour,gain})=>WorldVehicles.state(s).cars[id].battery===gain&&s.inventory.vehicleBattery===0&&s.inventory.wire===wire-1&&Simulation.init(s.world).hour===hour+1,{id:parked.id,...repairFixture}));
console.log('PASS live vehicle repair panel requires a battery spare and spends the repair bill and game time');
await page.getByRole('button',{name:'Enter driver seat',exact:true}).click();
await page.getByRole('button',{name:'Start engine',exact:true}).click();
await page.getByRole('button',{name:'Drive',exact:true}).click();
await poll(()=>WorldVehicles.driver(s)?.a.running===true&&NFVisualStatus?.driving===true);
await shot('17b-wilderness-vehicle');
await page.locator('#gather').click();
await page.getByRole('button',{name:'Park and exit',exact:true}).click();
assert(await page.evaluate(()=>!WorldVehicles.driver(s)&&WorldVehicles.valid(s)&&WorldExpedition.valid(s)&&persist()),'Vehicle inspection must park and save the wilderness checkpoint');
await page.getByRole('button',{name:'Return to world',exact:true}).click();
console.log('PASS wilderness vehicle search, rendered mesh, ignition, park and save');
// Stage construction near the parked vehicle, then place and operate a real gate.
const construction=await page.evaluate(()=>{
 const origin={x:s.x,z:s.z};Catalog.grant(s,'wood',6);Catalog.grant(s,'iron',2);
 for(let i=0;i<18;i++){const p={x:origin.x+(i%6-3)*2.2,z:origin.z+(Math.floor(i/6)-1)*3.0};
  if(WorldExpedition.blocked(s,p.x,p.z)||WorldVehicles.blocked(s,p.x,p.z))continue;
  if(!WorldExpedition.relocate(s,p))continue;WorldExpeditionThreats.sync(s,true);s.enemies=s.enemies.filter(e=>Game.dist(s,e)>9);
  for(const d of ['north','east','south','west']){const q=Settlement.preview(s,'gate',d);if(Settlement.canPlace(s,q))return {direction:d,x:q.x,z:q.z};}
 }
 return null;
});
assert(construction,'Clear wilderness construction ground must be available');
await page.evaluate(()=>NFConstruction());
await page.getByRole('button',{name:construction.direction[0].toUpperCase()+construction.direction.slice(1),exact:true}).click();
const toolFixture=await page.evaluate(()=>{const ids=Catalog.requiredTools(s,'gate','build'),old={};for(const id of ids){old[id]=s.inventory[id]||0;if(old[id])Catalog.drop(s,id,old[id]);}NFConstruction();return old;});
assert(await page.getByRole('button',{name:/^Build Gate ·/}).isDisabled(),'Build control must be blocked without real tools');
await page.evaluate(old=>{for(const [id,n] of Object.entries(old))if(n)Catalog.grant(s,id,n);if(!s.inventory.hammer)Catalog.grant(s,'hammer');NFConstruction();},toolFixture);
await page.getByRole('button',{name:/^Build Gate ·/}).click();
assert(await page.evaluate(p=>Settlement.parts(s).some(q=>q.kind==='gate'&&q.x===p.x&&q.z===p.z)&&WorldExpedition.blocked(s,p.x,p.z)&&Settlement.valid(s),construction),'Built gate must have authoritative collision');
await page.getByRole('button',{name:'Open gate',exact:true}).click();
assert(!(await page.evaluate(p=>WorldExpedition.blocked(s,p.x,p.z),construction)),'Open gate must allow passage');
await page.getByRole('button',{name:'Close gate',exact:true}).click();
await page.getByRole('button',{name:'Return to world',exact:true}).click();
await poll(()=>NFVisualStatus?.remoteStructures>0);
await shot('17c-defensive-gate');
console.log('PASS wilderness construction, physical gate collision and saved controls');
// Plant and harvest a selected crop through the actual settlement panel.
const cropFixture=await page.evaluate(()=>{
 const origin={x:s.x,z:s.z},m=Simulation.init(s.world),prior=m.season;m.season='Spring';
 for(const [id,n] of Object.entries(Settlement.defs.garden.cost))Catalog.grant(s,id,n);
 for(const id of Catalog.requiredTools(s,'garden','build'))Catalog.grant(s,id);
 Catalog.grant(s,'cornSeed');
 for(let n=0;n<60;n++){const p={x:origin.x+(n%10-5)*1.8,z:origin.z+(Math.floor(n/10)-3)*2.1};if(WorldExpedition.blocked(s,p.x,p.z)||WorldVehicles.blocked(s,p.x,p.z)||!WorldExpedition.relocate(s,p))continue;s.enemies=s.enemies.filter(e=>Game.dist(s,e)>9);
  for(const d of ['north','east','south','west']){const q=Settlement.preview(s,'garden',d);if(!Settlement.canPlace(s,q))continue;const built=Settlement.build(s,'garden',d);if(built)return {id:built.id,seed:s.inventory.cornSeed,produce:s.inventory.corn||0,prior};}
 }
 return null;
});
assert(cropFixture,'A legal crop plot must be available');await page.evaluate(()=>NFConstruction());
await page.getByRole('button',{name:'Plant Corn · 48 growth hours',exact:true}).click();
assert(await page.evaluate(f=>Settlement.parts(s).find(p=>p.id===f.id)?.crop?.kind==='corn'&&s.inventory.cornSeed===f.seed-1,cropFixture));
await page.evaluate(f=>{Settlement.parts(s).find(p=>p.id===f.id).crop.growth=48;NFConstruction();},cropFixture);
await page.getByRole('button',{name:'Harvest Corn',exact:true}).click();
assert(await page.evaluate(f=>{Simulation.init(s.world).season=f.prior;return s.inventory.corn>=f.produce+3&&!Settlement.parts(s).find(p=>p.id===f.id).crop&&Survival.fresh(s,'corn')>0&&Settlement.valid(s);},cropFixture));
await page.getByRole('button',{name:'Return to world',exact:true}).click();console.log('PASS selected crop planting and produce harvest through the actual settlement panel');
// Travel to a natural chunk and render a physical animal; capture with the normal Interact button.
const hen=await page.evaluate(()=>{
 Simulation.init(s.world).stealth.active=true;Catalog.grant(s,'seed',2);
 const {map,seed}=s.world.mapJourney;
 for(let i=16;i<72;i++)for(let j=16;j<72;j++){
  if(!['farm','village','oasis'].includes(WorldMapScenery.theme(map,i,j,seed)))continue;
  for(const q of WorldWildlife.defs(s,i,j).filter(q=>q.kind==='hen'))
  for(const angle of [0,1,-1,2,-2,3,.5,-.5]){const p={x:q.x+1.8*Math.cos(angle),z:q.z+1.8*Math.sin(angle)};
   if(WorldExpedition.blocked(s,p.x,p.z)||!WorldExpedition.relocate(s,p))continue;
   WorldExpeditionThreats.sync(s,true);s.enemies=s.enemies.filter(e=>Game.dist(s,e)>9);WorldWildlife.sync(s);
   const near=WorldWildlife.nearHen(s);
   if(near&&!WorldExpeditionContent.near(s)&&!WorldVehicles.local(s).some(v=>WorldVehicles.near(s,v)))return {id:near.id,previous:s.inventory.liveHen||0};
  }
 }
 return null;
});
assert(hen,'An accessible rural hen must be present');
await poll(()=>NFVisualStatus?.wildlife?.visible>0&&NFVisualStatus.wildlife.kinds.includes('hen'));
await page.screenshot({path:'../output/preview/17d-wilderness-wildlife.png'});
assert(await page.evaluate(id=>{
 const q=WorldWildlife.visible(s).find(q=>q.id===id);if(!q)return false;
 for(const angle of [0,1,-1,2,-2,3]){const p={x:q.x+1.8*Math.cos(angle),z:q.z+1.8*Math.sin(angle)};
 if(WorldExpedition.blocked(s,p.x,p.z)||!WorldExpedition.relocate(s,p))continue;
 if(WorldWildlife.nearHen(s)?.id===id&&!WorldExpeditionContent.near(s))return true;}return false;
},hen.id),'Hen remains physically approachable');
await page.locator('#gather').click({timeout:5000});
await poll(h=>s.inventory.liveHen===h.previous+1&&WorldWildlife.state(s).records[h.id]?.action==='captured'&&WorldWildlife.valid(s),10000,hen);
assert(!(await page.evaluate(id=>WorldWildlife.visible(s).some(q=>q.id===id),hen.id)));
console.log('PASS live 3D rural fauna and actual seed-based capture through Interact');
// Physical companion stays behind when the player changes position, then walks to catch up.
const escort=await page.evaluate(()=>{
 const n=s.world.hidden[0];n.found=true;n.age=25;n.trust=10;n.affection=0;n.zone=s.world.zone;const p=Simulation.person(s.world,n.id);p.age=25;p.alive=true;Simulation.init(s.world).companion=n.id;
 s.enemies=s.enemies.filter(e=>Game.dist(s,e)>12);Simulation.init(s.world).stealth.active=false;
 const q=WorldEscort.followers(s)[0];if(!q)return null;const before={x:q.x,z:q.z};let target;
 for(let i=0;i<16;i++){const t={x:s.x+Math.sin(i*Math.PI/8)*7,z:s.z+Math.cos(i*Math.PI/8)*7};if(!WorldExpedition.blocked(s,t.x,t.z)&&WorldEscort.line(s,s,t)){target=t;break;}}
 if(!target||!WorldExpedition.relocate(s,target))return null;
 const lag=WorldEscort.followers(s)[0];return {id:n.id,lag:Game.dist(s,lag),unchanged:Game.dist(before,lag)<.001};
});
assert(escort&&escort.unchanged&&escort.lag>3,'Companion coordinates must not teleport with player');
await poll(id=>NFVisualStatus.escort?.id===id&&NFVisualStatus.escort.modelReady&&WorldEscort.near(s,id),45000,escort.id);
await page.screenshot({path:'../output/preview/17e-companion-walking.png'});
assert(await page.evaluate(id=>WorldEscort.valid(s)&&Dialogue.options(s,id).some(o=>o.id==='flirt')&&!Dialogue.options(s,id).some(o=>o.id==='date'),escort.id));
await page.evaluate(id=>conversation(id),escort.id);
await page.getByRole('button',{name:'Flirt gently',exact:true}).click();
assert.equal(await page.evaluate(id=>WorldOverhaul.state(s).bond[id]?.flirts,escort.id),1);
assert.equal(await page.evaluate(id=>WorldOverhaul.eligible(s,id),escort.id),false);
await page.evaluate(()=>closePanel());
console.log('PASS actual 3D companion catch-up, nearby dialogue and hidden relationship gate');
// Build an actual player cabin with the normal controls, then walk through its door.
const cabinSite=await page.evaluate(()=>{
 for(const id of ['wood','stone','cloth'])Catalog.grant(s,id,20);
 const old={x:s.x,z:s.z};for(let i=0;i<35;i++){const p={x:old.x+i*1.4,z:old.z};if(WorldExpedition.blocked(s,p.x,p.z)||!WorldExpedition.relocate(s,p))continue;
 WorldExpeditionThreats.sync(s,true);s.enemies=s.enemies.filter(e=>Game.dist(s,e)>10);
 for(const dir of ['north','east','south','west']){const q=Settlement.preview(s,'shelter',dir);if(Settlement.canPlace(s,q))return {dir,x:q.x,z:q.z};}}
 return null;
});
assert(cabinSite,'A legal physical cabin plot is available');await page.evaluate(()=>NFConstruction());
await page.getByRole('button',{name:cabinSite.dir[0].toUpperCase()+cabinSite.dir.slice(1),exact:true}).click();
await page.getByRole('button',{name:/^Build Player shelter ·/}).click();await page.getByRole('button',{name:'Return to world',exact:true}).click();
await poll(()=>NFVisualStatus?.builtCabins>0);
const cabin=await page.evaluate(q=>{const b=Settlement.remoteBuildings(s).find(b=>b.x===q.x&&b.z===q.z);if(!b||!WorldExpedition.blocked(s,b.x,b.z)||!WorldExpedition.relocate(s,b.door))return null;return b.id;},cabinSite);
assert(cabin);await page.screenshot({path:'../output/preview/17f-built-cabin.png'});
await page.locator('#gather').click({timeout:5000});
await poll(id=>WorldExpeditionInterior.current(s)?.building.id===id&&NFVisualStatus.expeditionInterior?.id===id,15000,cabin);
assert(await page.evaluate(()=>WorldExpeditionInterior.current(s).props.some(q=>q.type==='bed')&&WorldExpeditionInterior.valid(s)&&WorldEscort.valid(s)&&WorldExpeditionContent.searched(s,'b:'+WorldExpeditionInterior.current(s).building.id)));
await page.screenshot({path:'../output/preview/17g-built-cabin-interior.png'});
console.log('PASS live player-built rural cabin, authoritative collision, actual enterable bedroom and empty storage');
// Use a real kitchen appliance and the normal food preparation panel.
const pantry=await page.evaluate(()=>{
 const prev=WorldExpeditionInterior.current(s);Object.assign(s,prev.entry);s.world.expeditionInterior.position={...prev.entry};if(!WorldExpeditionInterior.leave(s))return null;
 const map=s.world.mapJourney.map,seed=s.world.mapJourney.seed;
 for(let i=16;i<64;i++)for(let j=16;j<64;j++)for(const b of WorldMapScenery.generate(map,i,j,seed).buildings){
  if(b.kind!=='home')continue;const p=WorldExpeditionInterior.lookup(map,seed,b.id);
  if(!p?.props.some(q=>q.type==='stove')||!p.props.some(q=>q.type==='fridge'&&[.55,.7,.85,1.0].some(off=>!WorldExpeditionInterior.solid(p,q.x-q.side*(q.w/2+off),q.z)))||!WorldExpedition.relocate(s,b.door)||!WorldExpeditionInterior.enter(s,b.id))continue;
  s.enemies=[];const q=WorldExpeditionInterior.current(s).props.find(q=>q.type==='stove');
  for(const off of [.55,.7,.85]){const at={x:q.x-q.side*(q.w/2+off),z:q.z};if(WorldExpeditionInterior.blocked(s,at.x,at.z))continue;
   Object.assign(s,at);s.world.expeditionInterior.position={...at};if(!Survival.cooking(s))continue;
   for(const id of ['canBeans','canOpener','cookingPot','dryRice','water'])Catalog.grant(s,id,1);
   return {beans:s.inventory.canBeans,opened:s.inventory.openedBeans||0,meal:s.inventory.riceBeans||0,rice:s.inventory.dryRice,servings:WorldPantry.servings(s,'riceBeans')};
  }
  Object.assign(s,p.entry);s.world.expeditionInterior.position={...p.entry};WorldExpeditionInterior.leave(s);
 }
 return null;
});
assert(pantry,'Actual powered kitchen stove must be reachable');await page.evaluate(()=>NFPantry());
await page.getByRole('button',{name:/^Open Sealed canned beans/}).click();
assert(await page.evaluate(p=>s.inventory.canBeans===p.beans-1&&s.inventory.openedBeans===p.opened+1,pantry));
await page.getByRole('button',{name:/^Cook Rice and beans ·/}).click();
assert(await page.evaluate(p=>s.inventory.riceBeans===p.meal+p.servings&&s.inventory.dryRice===p.rice-1&&s.inventory.openedBeans===p.opened&&Survival.fresh(s,'riceBeans')>0,pantry));
await page.screenshot({path:'../output/preview/17i-ingredient-cooking.png'});
await page.getByRole('button',{name:'Return to world',exact:true}).click();
console.log('PASS actual tool-dependent pantry preparation, individual recipe inputs and fresh meal inventory');
const preserveFixture=await page.evaluate(()=>{Catalog.grant(s,'cookedMeat');Catalog.grant(s,'salt');Survival.sync(s);NFSurvivalOverhaul.shelter();return {salt:s.inventory.salt,meat:s.inventory.cookedMeat,preserved:s.inventory.preservedMeat||0};});
await page.getByRole('button',{name:'Preserve cooked meat or fish · 1 salt',exact:true}).click();
assert(await page.evaluate(f=>s.inventory.salt===f.salt-1&&s.inventory.cookedMeat===f.meat-1&&s.inventory.preservedMeat===f.preserved+1&&Survival.fresh(s,'preservedMeat')>100,preserveFixture));
await page.evaluate(()=>closePanel());console.log('PASS real stove uses preserving salt and records the preserved food expiry');
const fridge=await page.evaluate(()=>{
 const p=WorldExpeditionInterior.current(s),f=p.props.find(q=>q.type==='fridge');if(!f)return null;
 for(const off of [.55,.7,.85,1.0]){const at={x:f.x-f.side*(f.w/2+off),z:f.z};if(WorldExpeditionInterior.blocked(s,at.x,at.z))continue;Object.assign(s,at);s.world.expeditionInterior.position={...at};if(!WorldOverhaul.utilityNearby(s,'storeFood'))continue;
 Catalog.grant(s,'milk');Survival.sync(s);return {milk:s.inventory.milk};}return null;
});
assert(fridge,'A physical kitchen refrigerator must be reachable');await page.evaluate(()=>NFSurvivalOverhaul.refrigerator());
await page.getByRole('button',{name:'Store Milk',exact:true}).click();
assert(await page.evaluate(p=>s.inventory.milk===p.milk-1&&WorldOverhaul.place(s).p.fridge.some(f=>f.id==='milk'),fridge));
await page.getByRole('button',{name:'Take Milk',exact:true}).click();
assert(await page.evaluate(p=>s.inventory.milk===p.milk&&Survival.fresh(s,'milk')>0,fridge));
await page.screenshot({path:'../output/preview/17m-functional-refrigerator.png'});await page.evaluate(()=>closePanel());
const mood=await page.evaluate(()=>{const b=WorldOverhaul.body(s);Object.assign(b,{panic:85,stress:85,boredom:85,depression:65});Catalog.grant(s,'magazine');return {magazine:s.inventory.magazine,hour:Simulation.init(s.world).hour};});
await page.evaluate(()=>NFSurvivalOverhaul.survival());
await page.getByRole('button',{name:'Read Magazine · 1 game hour',exact:true}).click();
assert(await page.evaluate(q=>s.inventory.magazine===q.magazine-1&&Simulation.init(s.world).hour===q.hour+1&&WorldOverhaul.body(s).boredom<75&&WorldOverhaul.mentalFactors(s).ranged<1,mood));
await page.screenshot({path:'../output/preview/17n-mood-and-recovery.png'});await page.evaluate(()=>closePanel());
console.log('PASS live selectable refrigerator storage with actual ingredient freshness and time-dependent mood relief');
// Real room materials select a surface sample, and a concealed outdoor source
// enters the audio mixer as muffled directional sound without becoming visible.
assert(await page.evaluate(()=>{
 const p=WorldExpeditionInterior.current(s),map=s.world.mapJourney.map,old=s.world.expeditionThreats.records,enemies=s.enemies;try{
  s.enemies=[];const x=s.x+2,z=s.z,id='wt:'+map+':'+Math.floor(x/WorldChunks.SIZE)+':'+Math.floor(z/WorldChunks.SIZE)+':0';
  s.world.expeditionThreats.records={[id]:{x,z,hp:25,nfKind:'shambler',looted:false}};
  const cue=WorldOverhaul.audioCue(s,{x:0,z:-1}),surface=WorldPresentation.stepSurface(WorldPresentation.surfaceAt(s));
  return p.style.floor==='wood'&&surface==='woodFloor'&&cue?.occluded&&cue.pan>.9&&cue.volume<.39&&cue.filter<200&&!WorldOverhaul.visibleToPlayer(s,{x,z,hp:25},{x:1,z:0});
 }finally{s.world.expeditionThreats.records=old;s.enemies=enemies;}
}),'A hidden infected is audible through the real building wall without being visible');
console.log('PASS real interior material acoustics and directional muffled sound through walls');

// Rain and shelter affect real equipped garment records; show the conditions in the actual survival UI.
const clothing=await page.evaluate(()=>{
 const p=WorldExpeditionInterior.current(s),id=p.building.id,m=Simulation.init(s.world),old=m.weather;
 Object.assign(s,p.entry);s.world.expeditionInterior.position={...p.entry};if(!WorldExpeditionInterior.leave(s))return null;
 for(const id of ['coat','trousers','boots']){if(!s.inventory[id])Catalog.grant(s,id,1);Catalog.equip(s,id);}
 Survival.state(s).garmentWetness={};Survival.state(s).skinWetness=0;Survival.state(s).wetness=0;m.weather='Rain';
 Survival.onHour(s);const before=Survival.garments(s),coat=before.find(g=>g.id==='coat').wet,pants=before.find(g=>g.id==='trousers').wet;
 if(!(pants>coat&&coat>0)||!WorldExpeditionInterior.enter(s,id))return null;
 Survival.onHour(s);const after=Survival.garments(s).find(g=>g.id==='trousers').wet;m.weather=old;
 return {pants,after,valid:Survival.valid(s)};
});
assert(clothing&&clothing.after<clothing.pants&&clothing.valid,'Real shelter dries saved garment records');
await page.evaluate(()=>NFSurvivalOverhaul.survival());
await page.getByText('Clothing condition and wetness',{exact:true}).click();
assert(await page.getByText(/Travel trousers · Condition .* Wetness/).isVisible());await page.screenshot({path:'../output/preview/17j-clothing-condition.png'});await page.evaluate(()=>closePanel());
console.log('PASS garment wetness, actual shelter drying and per-clothing condition display');
await poll(()=>NFVisualStatus.clothingFinish?.materials>0&&NFVisualStatus.clothingFinish?.state?.legs?.wet>0&&NFVisualStatus.clothingFinish.wet>0);
await page.screenshot({path:'../output/preview/17k-wet-clothing-render.png'});
console.log('PASS real character clothing materials react to saved garment conditions');
// Selected clothing copy and spare are distinct in the real inventory UI.
await page.evaluate(()=>{Catalog.grant(s,'trousers');Catalog.state(s).durability.trousers=34;NFPackBrowser();});
await page.getByLabel('Choose spare Travel trousers',{exact:true}).selectOption('-1');
await page.getByRole('button',{name:'Switch Travel trousers copy',exact:true}).click();
assert(await page.evaluate(()=>Catalog.condition(s,'trousers')===100&&Catalog.spareOptions(s,'trousers').some(q=>q.condition===34)&&Catalog.validWear(s,Catalog.state(s).spareWear,s.inventory,1)));
await page.screenshot({path:'../output/preview/17p-clothing-copies.png'});await page.evaluate(()=>closePanel());
console.log('PASS live inventory selects an independent clothing copy and preserves the worn spare');
// Within a real occupied interior, a quiet player is not automatically detected by nearby outdoor infected.
const hide=await page.evaluate(()=>{
 const b=WorldExpeditionInterior.current(s).building,p=WorldOverhaul.place(s).p,map=s.world.mapJourney.map,seed=s.world.seed,old=s.world.expeditionThreats.records,oldDoor=p.door,oldBoarded=p.boarded,oldAlarm=p.alarm;
 const i=Math.floor(b.x/WorldChunks.SIZE),j=Math.floor(b.z/WorldChunks.SIZE),col=WorldMapScenery.collision(map,seed,64);
 const candidates=[];for(let x=i-4;x<=i+4;x++)for(let z=j-4;z<=j+4;z++)candidates.push(...WorldExpeditionThreats.defs(map,x,z,seed));
 const e=candidates.sort((a,q)=>Game.dist(a,b.door)-Game.dist(q,b.door))[0];if(!e)return {missing:'no seeded nearby infected'};
 p.door='open';p.boarded=false;p.alarm=false;
 const rt=WorldMovement.runtime(s);let result;
 // Choose a real collision-clear approach from one of several sides, keeping the fixture outside direct entry range.
 for(const distance of [8,6,10,12,14])for(const a of [0,.45,-.45,.9,-.9,1.3,-1.3,Math.PI]){
   if(result?.moved)break;
   const pos={x:b.door.x+Math.sin(a)*distance,z:b.door.z+Math.cos(a)*distance};if(col.blocked(pos,.45))continue;
   const angle=Math.atan2(b.door.x-pos.x,b.door.z-pos.z);
   if(![0,.7,-.7,1.4,-1.4].some(off=>!col.blocked({x:pos.x+Math.sin(angle+off)*.6,z:pos.z+Math.cos(angle+off)*.6},.35)))continue;
   const record={x:pos.x,z:pos.z,hp:e.maxHp,maxHp:e.maxHp,nfKind:e.nfKind,homeX:pos.x,homeZ:pos.z,looted:false,migrationDay:Math.floor(Simulation.init(s.world).hour/24)};
   s.world.expeditionThreats.records={[e.id]:record};rt.noises=[];rt.trails?.clear();
   const silent=WorldMovement.breachInterest(s,record,b.door)===false,heldBefore={x:record.x,z:record.z};WorldExpeditionThreats.breach(s,p,b);
   const still=Game.dist(heldBefore,record)<.001;WorldMovement.emitNoise(s,'alarm',b.door);const alerted=WorldMovement.breachInterest(s,record,b.door);
   WorldExpeditionThreats.breach(s,p,b);const moved=Game.dist(heldBefore,record)>.001;result={silent,still,alerted,moved};
 }
 s.world.expeditionThreats.records=old;p.door=oldDoor;p.boarded=oldBoarded;p.alarm=oldAlarm;rt.noises=[];rt.trails?.clear();return result||{missing:'no walkable approach'};
});
assert(hide&&hide.silent&&hide.still&&hide.alerted&&hide.moved,'An actual indoor hiding site must not draw an infected until it hears a real alarm: '+JSON.stringify(hide));
console.log('PASS live shelter stealth, no omniscient pursuit, and a real noise-triggered approach');
// A previously visited unsecured building can be reoccupied by the same existing infected.
const reoccupy=await page.evaluate(()=>{
 const plan=WorldExpeditionInterior.current(s),b=plan.building,p=WorldOverhaul.place(s).p,map=s.world.mapJourney.map,seed=s.world.seed,old=s.world.expeditionThreats.records;
 const i=Math.floor(b.x/WorldChunks.SIZE),j=Math.floor(b.z/WorldChunks.SIZE),candidates=[];for(let x=i-4;x<=i+4;x++)for(let z=j-4;z<=j+4;z++)candidates.push(...WorldExpeditionThreats.defs(map,x,z,seed));
 const e=candidates.sort((a,q)=>Game.dist(a,b.door)-Game.dist(q,b.door))[0];if(!e)return null;
 const oldPlace={door:p.door,window:p.window,wall:p.wall,boarded:p.boarded},spawnDay=Math.floor(Simulation.init(s.world).hour/24)+1;
 Object.assign(s,plan.entry);s.world.expeditionInterior.position={...plan.entry};if(!WorldExpeditionInterior.leave(s))return null;
 const far=WorldMapJourney.arrival(map,seed,{x:b.x+160,z:b.z+160});if(!far||!WorldExpedition.relocate(s,far))return null;s.enemies=[];
 const rec=()=>({x:b.door.x,z:b.door.z,homeX:b.door.x,homeZ:b.door.z,hp:e.maxHp,maxHp:e.maxHp,nfKind:e.nfKind,looted:false,migrationDay:spawnDay-1});
 s.world.expeditionThreats.records={[e.id]:rec()};Object.assign(p,{door:'metal',window:100,wall:100,boarded:true});
 WorldExpeditionThreats.migrate(s,spawnDay);if(s.world.expeditionThreats.records[e.id].nfInside)return null;
 Object.assign(p,{door:'open',boarded:false});s.world.expeditionThreats.records={[e.id]:rec()};WorldExpeditionThreats.migrate(s,spawnDay+1);
 if(s.world.expeditionThreats.records[e.id].nfInside!=='exp:'+map+':'+b.id||Object.keys(s.world.expeditionThreats.records).length!==1)return null;
 if(!WorldExpedition.relocate(s,b.door)||!WorldExpeditionInterior.enter(s,b.id))return null;
 window.__migrationFixture={old,oldPlace,p};return {id:e.id};
});
assert(reoccupy,'The same infected must reoccupy an unsecured building but never a secured one');
await poll(id=>s.enemies.some(q=>q.id===id&&q.hp>0)&&NFVisualStatus.actorModels?.some(m=>m.id==='enemy:'+id&&(m.visible||m.proxyVisible)),10000,reoccupy.id);
await page.screenshot({path:'../output/preview/17l-reoccupied-building.png'});
await page.evaluate(()=>{const q=window.__migrationFixture;s.world.expeditionThreats.records=q.old;Object.assign(q.p,q.oldPlace);s.enemies=[];delete window.__migrationFixture;});
console.log('PASS existing infected migrate into unsecured rooms, secured rooms remain protected, and re-entry loads the real saved actor');




// The same playable world develops actual road-edge vegetation with its own elapsed clock.
const aging=await page.evaluate(()=>{
 const p=WorldExpeditionInterior.current(s);Object.assign(s,p.entry);s.world.expeditionInterior.position={...p.entry};if(!WorldExpeditionInterior.leave(s))return false;
 const m=s.world.mapJourney.map;Simulation.init(s.world).hour+=180*24;
 const period=WorldMapScenery.roadPeriod(m),target=WorldMapJourney.arrival(m,s.world.mapJourney.seed,{x:period,z:period});
 if(!target||!WorldExpedition.relocate(s,target))return false;WorldExpeditionThreats.sync(s,true);s.enemies=s.enemies.filter(e=>Game.dist(s,e)>10);return true;
});
assert(aging,'A real road is available after the passage of time');
await poll(()=>NFVisualStatus.roadOvergrowth?.stage===4&&NFVisualStatus.roadOvergrowth.count>0,15000);
await page.screenshot({path:'../output/preview/17h-aged-roads.png'});
console.log('PASS actual rendered vegetation over aging regional roads');






// Verify the consolidated report from the actual administrator UI.
await page.evaluate(()=>admin());
await page.getByRole('button',{name:/Copy all diagnostics/}).first().click();
const adminReport=await page.locator('#panel textarea[aria-label="Complete diagnostic report"]').inputValue();
assert.equal(JSON.parse(adminReport).report,'NightFall: Worlds — combined admin diagnostics');
await page.evaluate(()=>{closePanel();window.__nfBeforeRecovery=s;window.__nfSaveWasBlocked=saveBlocked;saveBlocked=true;NFForceRecovery('Verification: simulated graphics context loss');});
await poll(()=>NFVisualStatus?.state==='3D renderer unavailable'&&NFAssetGate===true&&paused&&document.getElementById('view').style.opacity==='0');
await shot('18-graphics-recovery');
await page.getByRole('button',{name:'Copy all diagnostics',exact:true}).click();
const recoveryReport=JSON.parse(await page.locator('#nf-graphics-report').inputValue());
assert.equal(recoveryReport.save.blocked,true);
assert.match(recoveryReport.graphics.status.error,/simulated graphics context loss/);
await page.getByRole('button',{name:'Retry 3D graphics',exact:true}).click();
// Interrupt a replacement renderer while it still has live queued/decoding assets, then immediately retry.
await poll(()=>NFAssetGate===true&&NFVisualStatus?.assetQueue?.loading>0,15000);
await page.evaluate(()=>NFForceRecovery('Verification: interrupted model decoding'));
await poll(()=>NFVisualStatus?.state==='3D renderer unavailable'&&NFAssetGate===true);
await page.getByRole('button',{name:'Retry 3D graphics',exact:true}).click();
await poll(()=>NFVisualStatus?.state==='Asset renderer active'&&NFVisualStatus.preloadComplete===true&&NFVisualStatus.projection==='orthographic'&&!NFAssetGate&&!paused&&s===window.__nfBeforeRecovery,150000);
assert.equal(await page.evaluate(()=>document.getElementById('view').style.opacity),'0');
const reduced=await page.evaluate(()=>({...NFVisualStatus.modelTextureBudget}));
assert(reduced.mode==='256'&&reduced.checked>0&&reduced.maxOutputDimension<=256&&reduced.resized>0,'Actual texture channels honor the recovery cap: '+JSON.stringify(reduced));
console.log('PASS interrupted asset-generation recovery and actual 256px texture limit across material channels');

await page.evaluate(()=>{saveBlocked=window.__nfSaveWasBlocked;delete window.__nfBeforeRecovery;delete window.__nfSaveWasBlocked;});
await shot('19-recovered-3d');
console.log('PASS consolidated admin and recovery diagnostics; 3D retry preserves live state without a save or legacy fallback');
assert.equal(errors.length,0,errors.join(';'));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
