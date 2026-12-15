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
await page.getByLabel('Graphics quality',{exact:true}).selectOption('ultra');assert.equal(await page.getByLabel('View distance',{exact:true}).inputValue(),'auto');
await page.screenshot({path:'../output/Unified-Settings.png'});
await page.getByRole('button',{name:'Return to game',exact:true}).click();
await page.evaluate(()=>{zoom=.30;});await page.waitForTimeout(900);const near=await page.evaluate(()=>({ratio:NFVisualStatus.pixelRatio,d:NFVisualStatus.cameraDistance}));
await page.evaluate(()=>{zoom=2.6;});await page.waitForTimeout(1000);const far=await page.evaluate(()=>({ratio:NFVisualStatus.pixelRatio,d:NFVisualStatus.cameraDistance}));
assert(near.ratio>far.ratio,JSON.stringify({near,far}));assert(far.d>near.d,JSON.stringify({near,far}));console.log('PASS actual close/far rendering resolution and camera',near,far);
await page.evaluate(()=>{zoom=1;});await page.waitForTimeout(600);await page.keyboard.down('w');await page.waitForTimeout(650);await page.keyboard.up('w');assert.equal(errors.length,0,errors.join(';'));await page.screenshot({path:'../output/Gameplay-Ultra.png'});
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
