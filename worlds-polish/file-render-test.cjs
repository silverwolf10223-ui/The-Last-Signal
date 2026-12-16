const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:987,height:443},deviceScaleFactor:1.5});
const errors=[],bad=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/CORS|cross.origin|SecurityError|texImage2D.*error/i.test(m.text()))bad.push(m.text())});
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await page.getByRole('button',{name:'Continue adventure'}).click();
let st;for(let i=0;i<65;i++){st=await page.evaluate(()=>window.NFVisualStatus);if(st?.state==='Asset renderer active'&&st.nearbyReady&&!(await page.locator('#nf-startup').isVisible()))break;await page.waitForTimeout(1000)}
assert.equal(st?.state,'Asset renderer active',JSON.stringify(st));assert(st.nearbyReady,JSON.stringify(st));assert(Object.keys(st.textures||{}).length>=5);assert(Object.values(st.textures).every(x=>x==='ready'),JSON.stringify(st.textures));assert(st.nearbyModelCount>=1,'Primary NPC is not a real model');assert.equal(bad.length,0,bad.join(';'));
await page.screenshot({path:'../output/Daylight-Gameplay.png'});
console.log('PASS local file URL: actual textured terrain and nearby NPC',JSON.stringify(st));
await page.getByRole('button',{name:'Pause menu',exact:true}).click();
await page.getByRole('button',{name:'Settings',exact:false}).first().click();
assert.equal(await page.getByLabel('Graphics quality',{exact:true}).count(),1);assert.equal(await page.getByLabel('View distance',{exact:true}).count(),1);
await page.getByLabel('Graphics quality',{exact:true}).selectOption('ultra');assert.equal(await page.getByLabel('View distance',{exact:true}).inputValue(),'auto');await page.getByLabel('Frame rate target',{exact:true}).selectOption('60');await page.getByLabel('View distance',{exact:true}).selectOption('short');await page.getByLabel('Shadows',{exact:true}).selectOption('off');
await page.screenshot({path:'../output/Unified-Settings.png'});
await page.getByRole('button',{name:'Return to game',exact:true}).click();
const sample=()=>page.evaluate(()=>({ratio:NFVisualStatus.pixelRatio,d:NFVisualStatus.cameraDistance,range:NFVisualStatus.appliedViewDistance,shadow:NFVisualStatus.shadowsActive,fps:NFVisualStatus.frameRateTarget,load:NFVisualStatus.adaptiveLoadFactor}));async function waitFrame(predicate){let v;for(let i=0;i<100;i++){v=await sample();if(predicate(v))return v;await page.waitForTimeout(100)}throw Error('Rendered camera did not reach requested state: '+JSON.stringify(v));}await page.evaluate(()=>{zoom=.30;});const near=await waitFrame(v=>v.d<2.5&&v.range===38&&v.shadow===false&&v.fps===60);assert(near.load>=.55&&near.load<=1);
await page.evaluate(()=>{zoom=2.6;});const far=await waitFrame(v=>v.d>8&&v.ratio<near.ratio);
assert(near.ratio>far.ratio,JSON.stringify({near,far}));assert(far.d>near.d,JSON.stringify({near,far}));console.log('PASS actual close/far rendering resolution and camera',near,far);
await page.evaluate(()=>{zoom=1;});await page.waitForTimeout(600);await page.keyboard.down('w');await page.waitForTimeout(650);await page.keyboard.up('w');assert.equal(errors.length,0,errors.join(';'));await page.screenshot({path:'../output/Gameplay-Ultra.png'});
async function visualCheck(predicate){let last;for(let i=0;i<90;i++){last=await page.evaluate(()=>({gear:NFVisualStatus.visibleEquipment,pose:NFVisualStatus.movementPose,bones:NFVisualStatus.movementPoseBones,light:NFVisualStatus.lighting,shadowResolution:NFVisualStatus.shadowResolution,cameraClearance:NFVisualStatus.cameraClearance,water:NFVisualStatus.waterSurfaceActive,wave:NFVisualStatus.waterWaveAmplitude}));if(predicate(last))return last;await page.waitForTimeout(100);}throw Error('Renderer state did not update: '+JSON.stringify(last));}
await page.evaluate(()=>{Catalog.grant(s,'backpack');if(!Catalog.equip(s,'backpack'))throw Error('Could not equip backpack');Catalog.grant(s,'hazmat');if(!Catalog.equip(s,'hazmat'))throw Error('Could not equip hazmat');});
const equipped=await visualCheck(v=>v.gear?.backpack&&v.gear.armor==='hazmat'&&v.gear.parts>=8);assert(equipped.gear.parts>0);
await page.screenshot({path:'../output/Equipped-Gear.png'});
await page.evaluate(()=>{Catalog.unequip(s,'back');const a=WorldMovement.runtime(s);a.ladder={height:2.4,y:1,direction:0};});
await visualCheck(v=>v.gear?.backpack===false&&v.pose==='climb'&&v.bones>=4);
await page.evaluate(()=>{WorldMovement.runtime(s).ladder=null;s.clock=18;Simulation.init(s.world).weather='Clear';});
const dusk=await visualCheck(v=>v.pose==='normal'&&v.light?.twilight>.8);
await page.evaluate(()=>{s.clock=12;Simulation.init(s.world).weather='Storm';});const storm=await visualCheck(v=>v.light?.day>.9&&v.light.fog>.04);
assert(storm.light.fog>dusk.light.fog);assert.equal(errors.length,0,errors.join(';'));console.log('PASS real gear mesh updates, limb pose, twilight and weather fog');
await page.evaluate(()=>NFRenderOptions());await page.getByLabel('Shadow map detail',{exact:true}).selectOption('low');assert.equal(await page.evaluate(()=>WorldRenderOptions.shadowDetail(s)),'low');await page.getByRole('button',{name:'Return to world',exact:true}).click();await visualCheck(v=>v.shadowResolution>0&&v.shadowResolution<=512&&Number.isFinite(v.cameraClearance)&&v.cameraClearance>0&&v.cameraClearance<=1);
await page.evaluate(()=>{const zone=Atlas.regions(s.world.genre).findIndex(r=>['river','flood','harbor','wetland','dam'].includes(r.type));if(zone<0)throw Error('No wet region');s.world.zone=zone;if(!s.world.visited.includes(zone))s.world.visited.push(zone);s.enemies=[];s.objects=[];s.walls=[];Object.assign(s,{x:8.5,z:0,clock:12});Simulation.init(s.world).weather='Clear';Simulation.init(s.world).swim.active=true;Simulation.init(s.world).swim.oxygen=100;});
const calm=await visualCheck(v=>v.water===true&&v.pose==='swim'&&v.bones>=4&&v.wave===.07);
await page.evaluate(()=>{Simulation.init(s.world).weather='Storm';});const wetStorm=await visualCheck(v=>v.water===true&&v.wave>calm.wave);assert(wetStorm.light.fog>.04);
await page.screenshot({path:'../output/Weather-Water.png'});assert.equal(errors.length,0,errors.join(';'));console.log('PASS actual wet-region renderer and swimming pose, shadow detail and camera diagnostics');


}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
