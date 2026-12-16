const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:987,height:443}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|FRAGMENT shader error|VERTEX shader error/i.test(m.text()))errors.push(m.text());});
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);await page.getByRole('button',{name:'Continue adventure',exact:true}).click();
async function poll(fn,arg,timeout=65000){const end=Date.now()+timeout;while(Date.now()<end){const result=await page.evaluate(fn,arg);if(result)return result;await page.waitForTimeout(150);}throw Error('Model audit timed out: '+fn.toString());}
await poll(()=>window.NFVisualStatus?.state==='Asset renderer active'&&NFVisualStatus.nearbyReady);
await poll(()=>NFVisualStatus.organicTrees>0&&NFVisualStatus.regionalScenery?.architecture>0&&NFVisualStatus.regionalScenery.landmarkDetails>0&&NFVisualStatus.buildingFinishes?.length>0&&NFVisualStatus.actorLooks?.some(a=>a.kind==='survivor'&&a.materials>0),null,20000);
await poll(()=>NFVisualStatus.residentExpressions?.some(q=>q.targets>0),null,20000);
await poll(()=>NFVisualStatus.actorModels?.some(q=>q.id.startsWith('npc:')&&q.ready&&q.visible)&&NFVisualStatus.roofStyles?.length>0&&NFVisualStatus.contactShadows>0,null,25000);assert(await page.evaluate(()=>NFVisualStatus.actorModels.every(q=>!q.ready||typeof q.model==='string')));console.log('PASS real resident models loaded and visible');console.log('PASS organic trees and actual survivor material profile',JSON.stringify(await page.evaluate(()=>({trees:NFVisualStatus.organicTrees,actors:NFVisualStatus.actorLooks}))));
await page.screenshot({path:'../output/Device-Polish-World.png'});
const report=await page.evaluate(async()=>{const out={};for(const id of ['ethan','emma','hannah','andre','carlos','mei','priya','leo','mia','noah']){try{out[id]=await NFRealistic.inspectCapabilities(id);}catch(e){out[id]={error:String(e)};}}return out;});
console.log('PACKAGED AVATAR CAPABILITIES',JSON.stringify(report));assert(report.ethan?.triangles>0&&report.emma?.triangles>0,'Default adult avatar assets must contain real geometry');
for(const [id,q] of Object.entries(report)){if(q.error)continue;assert(q.triangles>0&&q.meshCount>0,id+' missing geometry');assert(q.outfits.includes('original'));assert(q.eyes.every(x=>q.morphs.includes(x)));}
// Test existing native hair geometry deformation, only if the selected asset has an adjustable hair mesh.
if(report.ethan.hairShape){assert(await page.evaluate(()=>WorldAppearance.setHairShape(s,NFOptions.character().avatar,'volume')));await poll(()=>NFVisualStatus.hairShape?.style==='volume'&&NFVisualStatus.hairShape.changed>0,null,15000);assert(await page.evaluate(()=>WorldAppearance.setHairShape(s,NFOptions.character().avatar,'original')));await poll(()=>NFVisualStatus.hairShape?.style==='original'&&NFVisualStatus.hairShape.changed===0);console.log('PASS actual existing hair geometry reshape and restore');}
assert(report.ethan.facialHair,'Default adult avatar must support actual facial skin customization');if(report.ethan.facialHair){assert(await page.evaluate(()=>WorldAppearance.setFacialHair(s,NFOptions.character().avatar,'stubble')));await poll(()=>NFVisualStatus.facialHair==='stubble');assert(await page.evaluate(()=>WorldAppearance.setFacialHair(s,NFOptions.character().avatar,'original')));await poll(()=>NFVisualStatus.facialHair==='original');console.log('PASS facial-hair material selection and restore');}
assert(report.ethan.irisColor,'Audited head atlas must support iris tint');assert(await page.evaluate(()=>WorldAppearance.set(s,'eyes','#57849a')));await poll(()=>NFVisualStatus.irisColor?.color==='#57849a'&&NFVisualStatus.irisColor.pixels>0);assert(await page.evaluate(()=>WorldAppearance.set(s,'eyes','#ffffff')));await poll(()=>NFVisualStatus.irisColor?.color==='#ffffff'&&NFVisualStatus.irisColor.changed===0);console.log('PASS actual audited iris texture color and restore');await poll(()=>NFVisualStatus.appearanceSurfaceMaterials?.face>0);const portraits=await page.evaluate(async()=>{const id=NFOptions.character().avatar,options={appearance:WorldAppearance.preset(s)};const a=await NFRealistic.preview(id,document.createElement('canvas'),options),b=await NFRealistic.preview(id,document.createElement('canvas'),{...options,framing:'face'});return {different:a!==b,valid:b.startsWith('data:image/')};});assert(portraits.valid&&portraits.different);console.log('PASS actual face material and close-up preview');
await page.evaluate(()=>NFCharacterStudio());await page.getByRole('button',{name:'Outfit',exact:true}).click();await page.getByLabel('Outer garment',{exact:true}).selectOption('weathered-skirt');await page.getByLabel('Outer garment color',{exact:true}).selectOption('#75484c');assert.equal(await page.evaluate(()=>WorldAppearance.wardrobeColor(s)),'#75484c');await page.getByRole('button',{name:'Dirty',exact:true}).click();assert.equal(await page.evaluate(()=>WorldAppearance.condition(s)),'dirty');await page.getByRole('button',{name:'Back',exact:true}).click();await poll(()=>document.querySelector('.nf-studio-stage img')?.src.startsWith('data:image/')&&document.querySelector('.nf-studio-stage p')?.textContent.includes('Back'),null,65000);await page.screenshot({path:'../output/Character-Studio.png'});await page.getByRole('button',{name:'Clean',exact:true}).click();await page.getByRole('button',{name:'Apply and enter world',exact:true}).click();assert.equal(await page.evaluate(()=>WorldAppearance.condition(s)),'clean');await poll(()=>NFVisualStatus.wardrobeLayer==='weathered-skirt'&&NFVisualStatus.wardrobeRendered===true,null,15000);for(const style of ['field-skirt','long-skirt','asymmetric-skirt','pleated-skirt','utility-wrap']){await page.evaluate(style=>WorldAppearance.setWardrobe(s,style),style);await poll(style=>NFVisualStatus.wardrobeLayer===style&&NFVisualStatus.wardrobeRendered===true,style,10000);}await page.evaluate(()=>{WorldAppearance.setWardrobe(s,'none');WorldAppearance.setWardrobeColor(s,'original');});await poll(()=>NFVisualStatus.wardrobeLayer==='none'&&NFVisualStatus.wardrobeRendered===false);console.log('PASS character studio controls, actual model rotation and clothing condition');

// Test actual native eye-shape and finger-bone changes in the rendered model.
await poll(()=>NFVisualStatus.grip?.bones>=20,null,20000);
const eye=await page.evaluate(()=>{const id=NFOptions.character().avatar,keys=NFVisualStatus.facialMorphWeights?.map(q=>q.name)||[];if(!WorldAppearance.applyEyeShape(s,id,keys,'open'))return null;return keys.find(k=>/eyewide/i.test(k));});assert(eye,'Expected native eye shape targets');
await poll(k=>NFVisualStatus.facialMorphWeights?.some(q=>q.name===k&&Math.abs(q.weight-.55)<.01),eye,10000);
await page.evaluate(()=>WorldAppearance.resetMorphs(s,NFOptions.character().avatar));
console.log('PASS native eye-shape morph and actual articulated finger joints');
// Exercise the real vehicle controls after the original model/scene assertions.
await poll(()=>NFVisualStatus.survivalVehicles>0&&NFVisualStatus.vehicleGeometry>0&&NFVisualStatus.elevatedGameplay===true);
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
const cabinet=await page.evaluate(()=>{s.enemies=[];const b=Immersion.layout(s).buildings.find(q=>q.kind==='home');if(!b)return null;Object.assign(s,b.door);if(!Immersion.enter(s,b))return null;const q=WorldContainers.location(s);Object.assign(s,{x:q.x+.8,z:q.z});return q;});assert(cabinet,'Expected actual home cabinet');
await poll(()=>NFVisualStatus.cabinetRendered===true&&NFVisualStatus.interiorTrim>=12);
await page.evaluate(()=>interiorPanel());
await page.getByRole('button',{name:'Search cabinet',exact:true}).click();
assert(await page.evaluate(()=>!!WorldContainers.record(s)));
const item=await page.evaluate(()=>Object.entries(WorldContainers.record(s).items).map(([id,n])=>({id,n,label:'Take '+Catalog.items[id].name+' ('+n+')'}))[0]);
assert(item);await page.getByRole('button',{name:item.label,exact:true}).click();assert(await page.evaluate(id=>!WorldContainers.record(s).items[id],item.id));
assert(await page.evaluate(()=>WorldContainers.valid(s)));
await page.evaluate(()=>{closePanel();if(!Immersion.leave(s))throw Error('Failed leaving cabinet room');});
console.log('PASS actual room cabinet geometry, search and one-time loot transfer');
const forest=await page.evaluate(()=>{const z=Atlas.regions(s.world.genre).findIndex(r=>['forest','grove'].includes(r.type));if(z<0)return false;s.world.zone=z;s.enemies=[];s.objects=[];s.walls=[];Object.assign(s,{x:0,z:0});return true;});assert(forest,'Expected forest region');
await poll(()=>NFVisualStatus.regionalScenery?.theme==='forest'&&NFVisualStatus.vegetationInstances>=60&&NFVisualStatus.detailedPlants===true&&NFVisualStatus.extraForestTrees>=8&&NFVisualStatus.organicTrees>=8,null,25000);
console.log('PASS dense forest actual renderer',JSON.stringify(await page.evaluate(()=>({plants:NFVisualStatus.vegetationInstances,trees:NFVisualStatus.organicTrees,extra:NFVisualStatus.extraForestTrees}))));
// Repeated real region rebuilds must keep geometry and texture counts bounded.
const samples=[];for(const zone of [0,1,0,1,0,1,0]){await page.evaluate(z=>{s.world.zone=z;s.enemies=[];s.objects=[];s.walls=[];Object.assign(s,{x:0,z:0});},zone);await poll(z=>NFVisualStatus.renderedZone===z,zone,15000);await page.waitForTimeout(800);samples.push(await page.evaluate(()=>({g:NFVisualStatus.geometryCount,t:NFVisualStatus.textureCount})));}assert(samples.every(q=>Number.isFinite(q.g)&&Number.isFinite(q.t)));assert(samples.at(-1).g<=samples[2].g+30,JSON.stringify(samples));assert(samples.at(-1).t<=samples[2].t+15,JSON.stringify(samples));console.log('PASS repeated region resource counts bounded',JSON.stringify(samples));assert.equal(errors.length,0,errors.join(';'));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
