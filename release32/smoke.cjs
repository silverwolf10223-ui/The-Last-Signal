const {chromium}=require('playwright-core'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
const p=await browser.newPage({viewport:{width:895,height:402},hasTouch:true,isMobile:true});
p.on('pageerror',e=>console.error('PAGE',e.stack.slice(0,400)));p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,210))});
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
assert(await p.getByText('Last Traces',{exact:true}).count());
await p.evaluate(()=>{closePanel();Object.assign(s,NFRooms.current(s).entry);if(!Immersion.leave(s))throw Error('exit failed')});
await p.waitForTimeout(1800);
assert(await p.evaluate(()=>!NFVisualStatus.error&&!paused&&!Immersion.room(s)));
await p.evaluate(()=>{
 const I=WorldExpeditionInterior;
 if(!WorldExpedition.begin(s,0))throw Error('expedition');
 const b=WorldMapScenery.landmarks(0).find(b=>b.kind==='hospital');
 s.world.mapJourney.positions[0]={...b.door};Object.assign(s,b.door);
 if(!I.enter(s,b.id)||I.current(s).rooms.length!==4)throw Error('clinic');
});
await p.waitForTimeout(2800);
console.log('clinic',await p.evaluate(()=>[NFVisualStatus.error,NFVisualStatus.expeditionInterior,WorldExpeditionInterior.current(s)?.partitions.length]));
assert(await p.evaluate(()=>!NFVisualStatus.error&&WorldExpeditionInterior.current(s)?.partitions.length===10&&WorldExpeditionInterior.leave(s)));
console.log('PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})