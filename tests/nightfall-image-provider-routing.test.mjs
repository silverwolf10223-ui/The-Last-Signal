import assert from 'node:assert/strict';
import { streamPremiumImage, getImageBudget } from '../nightfall-image-budget.mjs';

const before={};
for(const key of ['OPENAI_API_KEY','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','TLS_IMAGE_ACCESS_CODE','RUNWARE_API_KEY'])before[key]=process.env[key];
const oldFetch=globalThis.fetch;
const calls=[];
const image='x'.repeat(180);
const event=(type)=>'data: '+JSON.stringify({type,b64_json:image,output_format:'jpeg'})+'\n\n';
const openaiResult=()=>new Response(event('image_generation.partial_image')+event('image_generation.completed')+'data: [DONE]\n\n',{status:200,headers:{'Content-Type':'text/event-stream'}});
const runwareResult=()=>new Response(JSON.stringify({data:[{taskType:'imageInference',imageBase64Data:image,NSFWContent:false}]}),{status:200,headers:{'Content-Type':'application/json'}});
const req=(storyId,id)=>({ip:'route-test-'+id,body:{storyId,imageIdentitySeed:42}});
try{
 process.env.OPENAI_API_KEY='test-only-openai-secret';
 process.env.UPSTASH_REDIS_REST_URL='https://budget.example.com';
 process.env.UPSTASH_REDIS_REST_TOKEN='test-only-redis-token';
 process.env.TLS_IMAGE_ACCESS_CODE='test-only-nightfall-art-code';
 process.env.RUNWARE_API_KEY='test-only-runware-key';
 globalThis.fetch=async(url,options={})=>{
   url=String(url).replace(/\/$/,'');
   calls.push({url,body:options.body});
   if(url==='https://budget.example.com'){
     const parts=JSON.parse(options.body);
     return new Response(JSON.stringify({result:parts[0]==='GET'?0:10}),{status:200});
   }
   if(url==='https://api.openai.com/v1/images/generations')return openaiResult();
   if(url==='https://api.runware.ai/v1')return runwareResult();
   throw Error('Unexpected host: '+url);
 };
 {
   const out=[];
   await streamPremiumImage('Detailed real life story frame',req('nightfall-my-life','life'),part=>out.push(part));
   assert.equal(calls.filter(c=>c.url==='https://budget.example.com').length,1);
   const reservation=JSON.parse(calls.find(c=>c.url==='https://budget.example.com').body);
   assert.equal(reservation[0],'EVAL');
   assert.match(reservation[3],/^nightfall:life-openai:reserved:v2:\d{4}-\d{2}$/,'Life must not reuse legacy mixed Runware reservations');
   assert.equal(calls.filter(c=>c.url==='https://api.openai.com/v1/images/generations').length,1);
   assert.equal(calls.filter(c=>c.url==='https://api.runware.ai/v1').length,0);
   const payload=JSON.parse(calls.find(c=>c.url==='https://api.openai.com/v1/images/generations').body);
   assert.equal(payload.model,'gpt-image-2.5-flare');
   assert.equal(payload.stream,true);
   assert.equal(payload.size,'768x1152');
   assert.equal(out.length,2);
   assert.equal(out[0].kind,'partial');
   assert.equal(out[1].kind,'final');
   assert.equal(out[1].billingMode,'openai-capped');
 }
 {
   const count=calls.length;
   const out=[];
   await streamPremiumImage('A dungeon adventurer raises a sword',req('nightfall-hollow-vault','dungeon'),part=>out.push(part));
   assert.equal(calls.length,count+1,'Dungeon must only make a Runware request');
   assert.equal(calls.at(-1).url,'https://api.runware.ai/v1');
   assert.equal(JSON.parse(calls.at(-1).body)[0].model,'runware:100@1');
   assert.equal(out[0].kind,'final');
 }
 {
   const count=calls.length;
   const info=await getImageBudget({query:{storyId:'nightfall-my-life'}});
   assert.equal(info.billingMode,'openai-capped');
   assert.equal(info.availableRequests,100);
   assert.equal(calls.length,count+1);
   assert.equal(calls.at(-1).url,'https://budget.example.com');
 }
 {
   delete process.env.UPSTASH_REDIS_REST_TOKEN;
   const count=calls.length;
   await assert.rejects(streamPremiumImage('New Life image prompt',req('nightfall-my-life','missing'),()=>{}),e=>e.status===503);
   assert.equal(calls.length,count,'No billable call without shared durable budget');
   process.env.UPSTASH_REDIS_REST_TOKEN='test-only-redis-token';
 }
 {
   globalThis.fetch=async(url,options={})=>{
     url=String(url).replace(/\/$/,'');
     calls.push({url,body:options.body});
     if(url==='https://budget.example.com')return new Response(JSON.stringify({result:-1}),{status:200});
     throw Error('Unexpected billable request after monthly allowance reached');
   };
   await assert.rejects(streamPremiumImage('New Life image prompt',req('nightfall-my-life','spent'),()=>{}),e=>e.status===429&&e.code==='monthly_limit');
 }
 {
   globalThis.fetch=async(url,options={})=>{
     url=String(url).replace(/\/$/,'');
     if(url==='https://budget.example.com')return new Response(JSON.stringify({result:-2}),{status:200});
     throw Error('Unexpected billable request during rate limit');
   };
   await assert.rejects(streamPremiumImage('New Life image prompt',req('nightfall-my-life','minute'),()=>{}),e=>e.status===429&&e.code==='rate_limited');
 }
 {
   const countRunware=calls.filter(c=>c.url==='https://api.runware.ai/v1').length;
   globalThis.fetch=async(url,options={})=>{
     url=String(url).replace(/\/$/,'');
     if(url==='https://budget.example.com')return new Response(JSON.stringify({result:10}),{status:200});
     if(url==='https://api.openai.com/v1/images/generations')
       return new Response(JSON.stringify({error:{type:'image_generation_user_error',code:'moderation_blocked'}}),{status:400});
     throw Error('Unexpected provider host');
   };
   await assert.rejects(streamPremiumImage('Two clothed adults at dinner',req('nightfall-my-life','filtered'),()=>{}),
     e=>e.status===422&&e.code==='content_filtered','moderation is not a generic retryable 502');
   assert.equal(calls.filter(c=>c.url==='https://api.runware.ai/v1').length,countRunware,'Life may never fall back to Runware');
 }
 {
   globalThis.fetch=async(url,options={})=>{
     url=String(url).replace(/\/$/,'');
     if(url==='https://budget.example.com')return new Response(JSON.stringify({result:10}),{status:200});
     if(url==='https://api.openai.com/v1/images/generations')
       return new Response(JSON.stringify({error:{type:'insufficient_quota',code:'insufficient_quota'}}),{status:429});
     throw Error('Unexpected provider host');
   };
   await assert.rejects(streamPremiumImage('Life portrait',req('nightfall-my-life','quota'),()=>{}),
     e=>e.status===503&&e.code==='provider_quota','provider quota cannot masquerade as a one-minute rate limit');
 }
 {
   globalThis.fetch=async(url,options={})=>{
     url=String(url).replace(/\/$/,'');
     if(url==='https://budget.example.com')return new Response(JSON.stringify({result:10}),{status:200});
     if(url==='https://api.openai.com/v1/images/generations')
       return new Response(JSON.stringify({error:{type:'invalid_request_error',code:'invalid_value'}}),{status:400});
     throw Error('Unexpected provider host');
   };
   await assert.rejects(streamPremiumImage('Life portrait',req('nightfall-my-life','bad-request'),()=>{}),
     e=>e.status===400&&e.code==='invalid_scene','bad provider parameters must not be called a temporary 502');
 }
 {
   // A filtered Life request gets one distinctly non-explicit retry, with a
   // second budget reservation before another paid API call.
   let reservations=0,images=0;
   const safer='Finished realistic anime illustration of the established clothed adult characters in the same rainy street, with expressive faces and no intimacy or nudity.';
   const prompts=[];
   globalThis.fetch=async(url,options={})=>{
     url=String(url).replace(/\/$/,'');
     if(url==='https://budget.example.com'){
       reservations++;
       return new Response(JSON.stringify({result:reservations*10}),{status:200});
     }
     if(url==='https://api.openai.com/v1/images/generations'){
       prompts.push(JSON.parse(options.body).prompt);
       images++;
       return images===1?
         new Response(JSON.stringify({error:{code:'moderation_blocked',type:'image_generation_user_error'}}),{status:502}):
         openaiResult();
     }
     throw Error('Unexpected host '+url);
   };
   const frames=[];
   await streamPremiumImage('Romantic school scene with clothed adults',req('nightfall-my-life','safe-retry'),part=>frames.push(part),
     {safeFallbackPrompt:safer});
   assert.equal(reservations,2,'each Life paid attempt needs its own monthly budget reservation');
   assert.equal(images,2,'only one provider-filtered image retry');
   assert.equal(prompts[1],safer);
   assert.equal(frames.at(-1).kind,'final');
   assert.equal(frames.at(-1).budget.reservedCents,20);
 }
 {
   let reservations=0,images=0;
   globalThis.fetch=async(url)=>{
     url=String(url).replace(/\/$/,'');
     if(url==='https://budget.example.com'){
       reservations++;
       return new Response(JSON.stringify({result:reservations===1?10:-1}),{status:200});
     }
     if(url==='https://api.openai.com/v1/images/generations'){
       images++;
       return new Response(JSON.stringify({error:{code:'moderation_blocked'}}),{status:502});
     }
     throw Error('Unexpected host '+url);
   };
   await assert.rejects(streamPremiumImage('Romantic adult scene',req('nightfall-my-life','retry-cap'),()=>{},
     {safeFallbackPrompt:'Fully clothed non-explicit adults at the established location, with natural anatomy and expressive faces. '}),
     e=>e.status===429&&e.code==='monthly_limit');
   assert.equal(images,1,'never retry a filtered image when its second allowance cannot be reserved');
 }
 console.log('NightFall Life/OpenAI and Dungeon/Runware image routing: PASS');
}finally{
 globalThis.fetch=oldFetch;
 for(const [key,value] of Object.entries(before)){
   if(value===undefined)delete process.env[key];else process.env[key]=value;
 }
}
