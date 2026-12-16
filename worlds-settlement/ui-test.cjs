const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const p=await browser.newPage({viewport:{width:987,height:443}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await p.getByRole('button',{name:'Continue adventure',exact:true}).click();if(await p.locator('#panel.nf-studio').isVisible())await p.getByRole('button',{name:'Apply and enter world',exact:true}).click();await p.evaluate(()=>hub(true));
await p.evaluate(()=>{s.enemies=[];s.objects=[];s.walls=[];s.x=0;s.z=0;s.inventory={wood:50,stone:30,cloth:15,iron:10,leather:3,food:5,water:5,seed:2,ration:2};persist()});
await p.getByRole('button',{name:/Character & activities/}).click();await p.getByRole('button',{name:'Construction & settlement',exact:true}).click();
await p.getByRole('button',{name:'South',exact:true}).click();await p.getByRole('button',{name:/^Build Player shelter/}).click();const home=await p.evaluate(()=>Settlement.buildings(s)[0]);assert(home?.owned);
await p.getByRole('button',{name:'East',exact:true}).click();await p.getByRole('button',{name:/^Build Worktable/}).click();
await p.getByRole('button',{name:'Use worktable',exact:true}).click();await p.getByRole('button',{name:'Craft Travel backpack',exact:true}).click();assert.equal(await p.evaluate(()=>s.inventory.backpack),1);
await p.getByRole('button',{name:'Return to construction'}).click();await p.getByRole('button',{name:'West',exact:true}).click();await p.getByRole('button',{name:/^Build Gate/}).click();
assert(await p.evaluate(()=>{const gate=Settlement.parts(s).find(p=>p.kind==='gate');return Immersion.blocked(s,gate.x,gate.z)}));await p.getByRole('button',{name:'Open gate',exact:true}).click();
assert(await p.evaluate(()=>{const gate=Settlement.parts(s).find(p=>p.kind==='gate');return gate.open&&!Immersion.blocked(s,gate.x,gate.z)}));await p.getByRole('button',{name:'Close gate',exact:true}).click();
await p.getByRole('button',{name:'Return to world',exact:true}).click();
for(let i=0;i<65;i++){if(await p.evaluate(()=>NFVisualStatus?.state==='Asset renderer active'&&document.getElementById('nf-startup').hidden))break;await p.waitForTimeout(1000)}
assert.equal(await p.locator('#nf-startup').isVisible(),false);await p.evaluate(b=>{s.x=b.door.x;s.z=b.door.z;},home);await p.locator('#gather').click();
assert.equal(await p.evaluate(()=>Immersion.room(s)?.id),home.id);await p.locator('#gather').click();await p.getByRole('button',{name:'Survival & local storage',exact:true}).click();await p.getByRole('button',{name:'Local storage',exact:true}).click();
await p.getByRole('button',{name:'Build storage chest · 4 wood + 2 cloth',exact:true}).click();assert(await p.evaluate(()=>!!Survival.locker(s)));
await p.reload();assert.equal(await p.evaluate(()=>Settlement.parts(s).length),3);assert.equal(await p.evaluate(()=>Immersion.room(s)?.id),home.id);assert(await p.evaluate(()=>!!Survival.locker(s)));assert.equal(errors.length,0,errors.join(';'));
console.log('PASS actual construction UI: shelter, workbench, crafted backpack, gate collision, entered shelter and persistent storage');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
