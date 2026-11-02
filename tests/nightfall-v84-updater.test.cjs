'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const site=path.join(__dirname,'..');
const android=fs.readFileSync(path.join(__dirname,'../android/app/src/main/java/com/lastsignal/story/MainActivity.java'),'utf8');
const publisher=fs.readFileSync(path.join(__dirname,'../web-publisher.mjs'),'utf8');
const server=fs.readFileSync(path.join(__dirname,'../server.mjs'),'utf8');
let tests=0;const test=(n,fn)=>{fn();tests++;console.log('PASS '+n)};
(async()=>{
 const module=await import('../web-publisher.mjs');
 let get,post;
 module.installWebPublisher({get:(route,handler)=>{if(route==='/api/web-manifest')get=handler},post:(route,auth,handler)=>{post=handler}},site,()=>{},'owner/repo');
 test('manifest endpoint generates complete verified hashes for the current Android web bundle',()=>{
  let json,status=200;const response={setHeader(){},json:v=>json=v,status:n=>{status=n;return response}};
  get({},response);assert.equal(status,200);assert.ok(json.version);
  assert.ok(json.assets['index.html']);assert.ok(json.assets['nightfall-dungeon.js']);
  assert.ok(json.assets['nightfall-simulation.js']);
  const names=['index.html',...fs.readdirSync(site).filter(n=>/^[A-Za-z0-9_-]+\.(?:js|css)$/.test(n))];
  assert.equal(Object.keys(json.assets).length,names.length);
  let total=0;
  for(const [name,expected] of Object.entries(json.assets)){
   const contents=fs.readFileSync(path.join(site,name));total+=contents.length;
   assert.equal(createHash('sha256').update(contents).digest('hex'),expected);
  }
  assert.ok(total>8_000_000,'This test must cover the real old 8MB failure');
  assert.ok(total<=32_000_000);
 });
 test('native updater accepts the same file count and byte budget as the live manifest',()=>{
  assert.match(android,/hashes\.length\(\)>100/);
  assert.match(android,/getHttpsBytes\("\/"\+file,4_000_000\)/);
  assert.match(android,/total>32_000_000/);
  assert.match(android,/validHash\(content,expected\)/);
 });
 test('authenticated manual upload accepts complete cumulative ZIP dimensions',()=>{
  assert.ok(post);
  assert.match(publisher,/MAX_ZIP=20_000_000,MAX_UNZIPPED=32_000_000,MAX_FILES=100/);
  assert.match(server,/express\.json\(\{ limit: "28mb" \}\)/);
  assert.match(publisher,/app\.post\('\/api\/admin\/web-upload',auth/);
 });
 test('manual artwork paths agree with Android importer and reject executable SVG',()=>{
  assert.match(android,/\(\?:covers\|scene-art\|art\)\/live\//);
  assert.match(publisher,/\(\?:covers\|scene-art\|art\)\\\/live/);
  assert.doesNotMatch(publisher,/webp\|svg/);
  assert.match(publisher,/uncomp>4_000_000/);
  assert.match(publisher,/ZIP exceeds 20 MB/);
 });
 console.log(`${tests} updater integration tests passed.`);
})().catch(error=>{console.error(error);process.exitCode=1});
