const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const p=await browser.newPage({viewport:{width:987,height:443}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
const id=await p.evaluate(()=>{s.enemies=[];s.objects=[];const n=s.world.hidden[0];n.found=true;n.zone=s.world.zone;n.trust=5;n.inventory={};const e=NPCLife.entry(s,n.id);e.a.x=5;e.a.z=4;const pos=NPCLife.position(s,n.id);s.x=pos.x;s.z=pos.z;Catalog.grant(s,'spear');Catalog.grant(s,'wood',2);persist();return n.id});
await p.getByRole('button',{name:'Continue adventure'}).click();
for(let i=0;i<65;i++){if(await p.evaluate(()=>NFVisualStatus?.state==='Asset renderer active'&&document.getElementById('nf-startup').hidden))break;await p.waitForTimeout(1000)}
assert.equal(await p.locator('#nf-startup').isVisible(),false);
await p.locator('#gather').click();await p.getByRole('button',{name:'Companion, equipment & promises'}).click();
await p.getByRole('button',{name:'Follow me',exact:true}).click();assert.equal(await p.evaluate(id=>Simulation.init(s.world).companion,id),id);
await p.getByRole('button',{name:'Give Wooden spear × 1',exact:true}).click();await p.getByRole('button',{name:'Equip Wooden spear',exact:true}).click();
assert.equal(await p.evaluate(id=>NPCLife.entry(s,id).a.gear.weapon,id),'spear');
await p.getByRole('button',{name:'Return to conversation'}).click();await p.getByLabel('Your dialogue').fill('I promise I will bring you wood');await p.getByRole('button',{name:'Send',exact:true}).click();
await p.getByRole('button',{name:'Companion, equipment & promises'}).click();await p.getByRole('button',{name:'Fulfill with Wood',exact:true}).click();
assert.equal(await p.evaluate(id=>Dialogue.data(s,id).d.promises.at(-1).resolved,id),true);
assert.equal(await p.evaluate(()=>s.inventory.wood),1);
await p.reload();assert.equal(await p.evaluate(id=>NPCLife.entry(s,id).a.gear.weapon,id),'spear');assert.equal(await p.evaluate(id=>Dialogue.data(s,id).d.promises.at(-1).resolved,id),true);assert.equal(errors.length,0,errors.join(';'));console.log('PASS actual companion UI: recruit, transfer, equip, typed promise, fulfillment and save reload');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
