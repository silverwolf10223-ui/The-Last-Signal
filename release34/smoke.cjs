const {chromium}=require('playwright-core'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
const p=await browser.newPage({viewport:{width:895,height:402},hasTouch:true,isMobile:true});
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.stack.slice(0,400))});p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,210))});
p.setDefaultTimeout(90000);
await p.goto('http://127.0.0.1:8282');
console.log('first launch',await p.evaluate(()=>[document.querySelector('#panel')?.innerText.slice(0,80),!!window.NFRooms,typeof window.NFCharacterStudio]));
await p.evaluate(()=>{s.world.characterSetupComplete=true;if(!persist())throw Error('new save failed')});
await p.reload();
for(let i=0;i<140;i++){if(await p.evaluate(()=>window.NFVisualStatus?.error||(!window.NFAssetGate&&!paused&&window.NFVisualStatus?.preloadComplete)))break;await p.waitForTimeout(500)}
console.log('render',await p.evaluate(()=>[NFVisualStatus.state,NFVisualStatus.error,NFVisualStatus.loaded,paused]));
assert(await p.evaluate(()=>!NFVisualStatus.error&&!paused&&$('panel').hidden));
await p.evaluate(()=>{const b=Immersion.layout(s).buildings[0];Object.assign(s,b.door);if(!Immersion.enter(s,b))throw Error('entry failed')});
await p.waitForTimeout(1800);
await p.evaluate(()=>{if(NFVisualStatus.error)throw Error(NFVisualStatus.error);const r=NFRooms.current(s).primary;s.x=r.x;s.z=r.z;interiorPanel()});
console.log('room',await p.locator('#panel').innerText());
await p.getByRole('button',{name:/^Search /i}).first().click();
assert.equal(await p.getByText('Last Traces',{exact:true}).count(),0);
await p.evaluate(()=>{closePanel();Object.assign(s,NFRooms.current(s).entry);if(!Immersion.leave(s))throw Error('exit failed')});
await p.waitForTimeout(1800);
assert(await p.evaluate(()=>!NFVisualStatus.error&&!paused&&!Immersion.room(s)));
await p.tap('#minimap');
await p.waitForSelector('#world-chart',{timeout:6000});
await p.getByRole('button',{name:'Full region',exact:true}).click();
await p.getByRole('button',{name:'Locate',exact:true}).click();
await p.getByRole('button',{name:'Enter open world',exact:true}).click();
assert(await p.evaluate(()=>WorldExpedition.active(s)));
await p.waitForTimeout(1000);
await p.tap('#minimap');
await p.waitForSelector('#world-chart',{timeout:6000});
assert(!/Travel to/.test(await p.locator('#panel').innerText()));
await p.evaluate(()=>{closePanel();if(!WorldExpedition.active(s))throw Error('map closed world')});
console.log('PASS minimap and world entry');
await p.evaluate(()=>{
 const I=WorldExpeditionInterior;
 if(!WorldExpedition.begin(s,0))throw Error('expedition');
 const b=WorldMapScenery.landmarks(0).find(b=>b.kind==='hospital');
 s.world.mapJourney.positions[0]={...b.door};Object.assign(s,b.door);
 if(!I.enter(s,b.id)||I.current(s).rooms.length!==4||I.current(s).building.w!==b.w||I.current(s).building.d!==b.d)throw Error('clinic');
});
await p.waitForTimeout(2800);
console.log('clinic',await p.evaluate(()=>[NFVisualStatus.error,NFVisualStatus.expeditionInterior,WorldExpeditionInterior.current(s)?.partitions.length]));
assert(await p.evaluate(()=>!NFVisualStatus.error&&WorldExpeditionInterior.current(s)?.partitions.length===10&&WorldExpeditionInterior.leave(s)));
await p.waitForTimeout(1200);
await p.evaluate(()=>{Catalog.grant(s,'stone',1);questJournal();});
const journal=await p.locator('#panel').innerText();console.log('journal',journal);
assert(!/campaign|story|mission|quest|chapter/i.test(journal));
await p.evaluate(()=>closePanel());await p.waitForTimeout(800);
for(const selector of ['#nf-shove','#nf-toss']){
const b=await p.locator(selector).boundingBox();assert(b);
console.log('button',selector,b);
assert(await p.evaluate(([b,sel])=>document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')?.matches(sel),[b,selector]));
await p.tap(selector)
}
await p.evaluate(()=>{
 if(!WorldExpedition.back(s))throw Error('return');
 const V=WorldVehicles;s.enemies=[];const v=V.local(s)[0];Object.assign(v,{key:true,engine:90,tires:95,brakes:100});s.x=v.x+1.6;s.z=v.z;
 if(!V.enter(s,v)||!V.ignition(s))throw Error('driver');
 const a=V.driver(s).a;a.speed=12;
 const e={x:v.x,z:v.z+1.75,hp:65,maxHp:65,kind:'infected',name:'Walker'};
 s.enemies=[e];V.drive(s,0,1,.03);
 if(e.hp>0||!V.fall(e)||a.speed>=12)throw Error('impact');
});
await p.waitForTimeout(2000);
assert(await p.evaluate(()=>!NFVisualStatus.error&&WorldVehicles.driver(s)));
console.log('PASS driver and impact');
assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})