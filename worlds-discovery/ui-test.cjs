const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const ctx=await browser.newContext({viewport:{width:987,height:443}}),errors=[],url=pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href;let p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
await p.evaluate(()=>{s.enemies=[];s.objects=[];s.walls=[];s.inventory={wood:30,iron:20,cloth:15,leather:10};const b=Immersion.layout(s).buildings.find(b=>b.kind==='store');Object.assign(s,b.door);if(!Immersion.enter(s,b))throw Error('Store unavailable');Immersion.roomAction(s);persist();interiorPanel()});
await p.getByRole('button',{name:'Treasure maps & blueprints',exact:true}).click();
await p.getByRole('button',{name:'Decode treasure map',exact:true}).click();assert.equal(await p.evaluate(()=>s.inventory.treasureMap),0);
await p.evaluate(()=>{Immersion.leave(s);Object.assign(s,Discovery.target(s));NFDiscovery();});
await p.getByRole('button',{name:'Inspect treasure landmark',exact:true}).click();assert.equal(await p.evaluate(()=>Discovery.region(s).stage),'cache');
await p.evaluate(()=>{Object.assign(s,Discovery.target(s));NFDiscovery();});await p.getByRole('button',{name:'Recover hidden cache',exact:true}).click();
assert(await p.evaluate(()=>Discovery.learned(s,'crossbow')&&Discovery.region(s).stage==='complete'));
await p.evaluate(()=>{s.x=0;s.z=0;if(!Settlement.build(s,'bench','east'))throw Error('Workbench blocked');NFDiscovery()});
await p.getByRole('button',{name:'Craft Crossbow',exact:true}).click();assert.equal(await p.evaluate(()=>s.inventory.crossbow),1);
await p.getByRole('button',{name:'Craft Binoculars',exact:true}).click();await p.evaluate(()=>{s.objects=[{id:'test-supply',kind:'wood',x:0,z:4}]});await p.getByRole('button',{name:'Survey with binoculars',exact:true}).click();assert.match(await p.locator('#panel').textContent(),/Wood.*4 m south/);
await p.evaluate(()=>{persist();hub(true)});await p.close();p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);assert(await p.evaluate(()=>Discovery.region(s).stage==='complete'&&Discovery.learned(s,'crossbow')&&s.inventory.crossbow===1&&s.inventory.binoculars===1));assert.equal(errors.length,0,errors.join(';'));console.log('PASS discovery UI: consume map, investigate two local sites, unlock blueprint, craft equipment, survey and reload');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
