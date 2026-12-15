const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await b.newPage({viewport:{width:987,height:443},hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.resolve('android/app/src/main/assets/index.html')).href);await page.getByRole('button',{name:'Continue adventure'}).click();
for(let i=0;i<65;i++){if(await page.evaluate(()=>NFVisualStatus?.state==='Asset renderer active'&&!document.getElementById('nf-startup').hidden===false))break;await page.waitForTimeout(1000)}
assert.equal(await page.locator('#nf-startup').isVisible(),false);assert.equal(await page.evaluate(()=>NFVisualStatus.state),'Asset renderer active');
const state=()=>page.evaluate(()=>({x:s.x,z:s.z,m:NFVisualStatus.playerMotion,t:touch.slice(),yaw}));
const pad=await page.locator('#pad').boundingBox();const cdp=await page.context().newCDPSession(page);
const x=pad.x+pad.width*.5,y=pad.y+pad.height*.69;
const touch=async(type,px=x,py=y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:px,y:py,id:1}]});
const a=await state();await touch('touchStart');await page.waitForTimeout(350);const neutral=await state();assert(Math.hypot(neutral.x-a.x,neutral.z-a.z)<.00001,'off-center initial touch moved player');assert.deepEqual(neutral.t,[0,0]);
await touch('touchMove',x,y-pad.height*.30);await page.waitForTimeout(300);const forward=await state();assert((forward.x-neutral.x)*-Math.sin(Math.PI/4+forward.yaw)+(forward.z-neutral.z)*-Math.cos(Math.PI/4+forward.yaw)>0,'first drag not forward');assert(Math.cos(forward.m.heading-Math.atan2(forward.m.facingX,forward.m.facingZ))>.9,'model not aligned with movement');
await touch('touchMove',x,y+pad.height*.12);await page.waitForTimeout(300);const reverse=await state();assert((reverse.x-forward.x)*Math.sin(Math.PI/4+reverse.yaw)+(reverse.z-forward.z)*Math.cos(Math.PI/4+reverse.yaw)>0,'reversal direction wrong');assert(Math.cos(reverse.m.heading-Math.atan2(reverse.m.facingX,reverse.m.facingZ))>.9,'model still faces old direction');
await touch('touchEnd');await page.waitForTimeout(250);const stop=await state();await page.waitForTimeout(250);const idle=await state();assert(Math.hypot(idle.x-stop.x,idle.z-stop.z)<.00001,'drift after release');assert.equal(idle.m.motion,0);assert(Math.abs(idle.m.x-idle.m.visualX)<.00001&&Math.abs(idle.m.z-idle.m.visualZ)<.00001);assert.equal(errors.length,0,errors.join(';'));console.log('PASS real touch start, forward drag, immediate reverse, model heading and stop',JSON.stringify({a,neutral,forward,reverse,idle}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
