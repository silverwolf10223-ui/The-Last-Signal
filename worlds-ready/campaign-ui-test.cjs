const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
async function ready(p,kind='game'){for(let i=0;i<180;i++){try{if(await p.evaluate(kind=>typeof s==='object'&&!!s.world&&(kind==='game'||document.getElementById('nf-startup').hidden&&!paused),kind))return;}catch(e){if(!/context was destroyed|Cannot find context|navigation/i.test(String(e)))throw e;}await p.waitForTimeout(500);}throw Error('Game did not reach '+kind+' state');}

(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{const p=await browser.newPage({viewport:{width:987,height:443}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);await ready(p);
await p.evaluate(()=>{s.inventory.wood=19;persist();s.inventory.wood=23;selectSlot(slot);});assert.equal(await p.evaluate(()=>s.inventory.wood),23,'re-selecting active campaign must preserve unsaved progress');await p.reload();await ready(p);assert.equal(await p.evaluate(()=>s.inventory.wood),23);
for(let i=1;i<=3;i++){
 await p.evaluate(i=>{selectSlot(i);s.world.settings.difficulty='relaxed';s.enemies=[];s.inventory.food=15;s.inventory.water=15;Catalog.grant(s,'spear');Catalog.equip(s,'spear');persist();questJournal();},i);
 for(let chapter=0;chapter<9;chapter++){
  for(let hops=0;hops<22;hops++){const a=await p.evaluate(()=>({zone:s.world.zone,chapter:s.world.chapter}));if(a.zone===chapter)break;const b=p.getByRole('button',{name:/^Travel next region:/});await b.click();assert.equal(await p.evaluate(()=>s.world.chapter),chapter);}
  assert.equal(await p.evaluate(()=>s.world.zone),chapter);
  const type=await p.evaluate(()=>Adventure.mission(s)[1]);
  if(type==='recover'){
   await p.evaluate(()=>{Object.assign(s,Adventure.location(s));questJournal();});
   await p.getByRole('button',{name:'Recover marked objective',exact:true}).click();
   assert(await p.evaluate(()=>Adventure.state(s).missions[s.world.chapter].ready));
  }else if(type==='clear'){
   // A deterministic test fixture uses actual combat damage and stamina recovery,
   // positioning the character close to each enemy without simulating every walk.
   const result=await p.evaluate(()=>{let attacks=0,kills=0;for(const enemy of s.enemies){if(enemy.hp<=0)continue;Object.assign(s,WorldAccess.point(s,enemy));if(!Catalog.state(s).equipped.weapon||Catalog.condition(s,'spear')<10){Catalog.grant(s,'spear');Catalog.equip(s,'spear');Catalog.state(s).durability.spear=100;}while(enemy.hp>0&&attacks<400){const hit=CombatV2.attack(s,{x:0,z:1},false,true);attacks++;if(hit.killed){kills++;Adventure.record(s,'kill');}for(let k=0;k<8;k++)CombatV2.tick(s,.15,true,{x:0,z:1});if(s.dead)return {dead:true,kills,attacks};if(enemy.hp>0)Object.assign(s,WorldAccess.point(s,enemy));}}persist();return {dead:s.dead,kills,attacks,remaining:s.enemies.filter(e=>e.hp>0).length};});
   assert.equal(result.dead,false,JSON.stringify(result));assert.equal(result.remaining,0,JSON.stringify(result));
  }
  await p.evaluate(()=>{Object.assign(s,WorldAccess.contact(s));questJournal();});await p.getByRole('button',{name:'Speak to main contact',exact:true}).click();await p.getByRole('button',{name:'Report findings and finish objective',exact:true}).click();assert.equal(await p.evaluate(()=>s.world.chapter),chapter+1);await p.evaluate(()=>questJournal());
 }
 const choice=await p.evaluate(()=>Object.values(CampaignResolution.choices[s.world.genre])[1].name);await p.getByRole('button',{name:'Resolve campaign ending',exact:true}).click();await p.getByRole('button',{name:'Choose '+choice,exact:true}).click();assert.equal(await p.evaluate(()=>CampaignResolution.ending(s)),choice);await p.reload();await ready(p);assert.equal(await p.evaluate(()=>s.world.chapter),9);assert.equal(await p.evaluate(()=>CampaignResolution.ending(s)),choice);console.log('PASS nine-stage guided campaign route and permanent ending: '+await p.evaluate(()=>s.world.genre));
 }
 assert.equal(errors.length,0,errors.join(';'));console.log('PASS all 27 main objectives, travel, combat rules, ending and reload; controlled fixtures, not a manual playthrough');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
