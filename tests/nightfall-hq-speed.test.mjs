import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('artwork model access probe is free and a successful trial still reserves against the same allowance',async t=>{
 const keys={OPENAI_API_KEY:'test-only',UPSTASH_REDIS_REST_URL:'https://example.invalid',UPSTASH_REDIS_REST_TOKEN:'test-only',TLS_IMAGE_ACCESS_CODE:'test-code-123456789',NIGHTFALL_LIFE_ART_PROFILE:'flare26-balanced'};
 const saved=Object.fromEntries(Object.keys(keys).map(k=>[k,process.env[k]]));
 const original=globalThis.fetch;Object.assign(process.env,keys);
 t.after(()=>{globalThis.fetch=original;for(const [k,v] of Object.entries(saved)){if(v===undefined)delete process.env[k];else process.env[k]=v;}});
 const unavailable=await import('../nightfall-life-openai.mjs?unavailable');
 let probes=0;globalThis.fetch=async url=>{assert.match(url,/\/v1\/models\//);probes++;return new Response('{}',{status:404})};
 assert.equal(await unavailable.warmLifeArtworkProfile(),false);assert.equal(unavailable.lifeArtworkProfile().model,'gpt-image-2.5-flare');assert.equal(probes,1);
 const available=await import('../nightfall-life-openai.mjs?available');
 let reserves=0,paid=0;
 globalThis.fetch=async (url,options)=>{
  url=String(url);
  if(url.includes('/v1/models/')){probes++;return new Response('{}');}
  if(url.includes('example.invalid')){const body=JSON.parse(options.body);assert.equal(body[5],20);assert.equal(body[6],1000);reserves++;return new Response(JSON.stringify({result:20}));}
  paid++;const body=JSON.parse(options.body);assert.equal(body.model,'gpt-image-2.6-flare');assert.equal(body.quality,'medium');
  return new Response('data: '+JSON.stringify({type:'image_generation.completed',b64_json:'A'.repeat(128)})+'\n\n');
 };
 assert.equal(await available.warmLifeArtworkProfile(),true);assert.equal(reserves,0);assert.equal(paid,0);
 let final;await available.streamLifeImage('A clothed adventurer runs through a garden',{},frame=>{final=frame});
 assert.equal(final.kind,'final');assert.equal(final.budget.reservationPerImageCents,20);assert.equal(reserves,1);assert.equal(paid,1);
});

test('new scene cache keys are independent of later decisions but scoped to save and exact scene',()=>{
 const s=fs.readFileSync(new URL('../tls-v35-visuals.js',import.meta.url),'utf8');
 const start=s.indexOf('function sceneKey('),end=s.indexOf('function accessCode(',start);
 const ctx=vm.createContext({currentRunKey:()=>ctx.run,run:'save-a'});
 vm.runInContext(s.slice(start,end),ctx);
 const w={id:'life'},scene={nfArtRevision:1,title:'Garden',text:'Run together',visualPrompt:'Two people running'};
 const first=ctx.sceneKey(w,'s1',scene,{count:1});
 assert.equal(first,ctx.sceneKey(w,'s1',scene,{count:15,lastDecision:{at:999}}));
 assert.notEqual(first,ctx.sceneKey(w,'s2',scene,{}));
 assert.notEqual(first,ctx.sceneKey(w,'s1',{...scene,text:'Walk together'},{}));
 ctx.run='save-b';assert.notEqual(first,ctx.sceneKey(w,'s1',scene,{}));
});

test('player avatar stays locked to its saved story',()=>{
 const s=fs.readFileSync(new URL('../nightfall-character-creator.js',import.meta.url),'utf8');
 const start=s.indexOf('function characterForRun('),end=s.indexOf('function bible(',start);
 const avatars={a:{id:'a',gender:'male',look:'black hair'},b:{id:'b',gender:'female',look:'brown hair'}};
 const ctx=vm.createContext({avatarFor:id=>avatars[id],saved:()=>({avatarId:ctx.selection,name:'Player'}),selection:'a',trim:(v,n)=>String(v||'').slice(0,n),hash:()=>1});
 vm.runInContext(s.slice(start,end),ctx);
 const a={},b={};assert.equal(ctx.characterForRun(a,{}).avatarId,'a');ctx.selection='b';
 assert.equal(ctx.characterForRun(a,{}).avatarId,'a');assert.equal(ctx.characterForRun(b,{}).avatarId,'b');
});
