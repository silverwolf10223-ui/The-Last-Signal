const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const p=await browser.newPage({viewport:{width:987,height:443}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);
await p.evaluate(()=>{s.xp=250;s.level=6;persist()});await p.getByRole('button',{name:/Skills & achievements/}).click();
await p.getByRole('button',{name:'Medic · +1 Survival',exact:true}).click();
for(let i=0;i<3;i++)await p.getByRole('button',{name:'Train Strength',exact:true}).click();
await p.getByRole('button',{name:'Unlock Power strike · 2 points',exact:true}).click();
assert.equal(await p.evaluate(()=>Progression.points(s)),0);assert.equal(await p.evaluate(()=>Progression.state(s).background),'Medic');assert.equal(await p.evaluate(()=>Progression.has(s,'brawler')),true);assert(await p.getByRole('button',{name:'Train Strength',exact:true}).isDisabled());
await p.reload();assert.equal(await p.evaluate(()=>Progression.has(s,'brawler')),true);assert.equal(await p.evaluate(()=>Progression.rank(s,'strength')),3);assert.equal(await p.evaluate(()=>Progression.points(s)),0);assert.equal(errors.length,0,errors.join(';'));console.log('PASS actual skills UI: permanent background, point spending, prerequisites, perk unlock and reload');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
