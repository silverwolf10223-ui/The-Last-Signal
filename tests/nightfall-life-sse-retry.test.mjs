import assert from 'node:assert/strict';
import {streamLifeImage} from '../nightfall-life-openai.mjs';
import {buildSafeSceneRetryPrompt} from '../nightfall-image-plan.mjs';

const oldFetch=globalThis.fetch;
const envNames=['OPENAI_API_KEY','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','TLS_IMAGE_ACCESS_CODE'];
const oldEnv=Object.fromEntries(envNames.map(k=>[k,process.env[k]]));
process.env.OPENAI_API_KEY='test-only-openai-key';
process.env.UPSTASH_REDIS_REST_URL='https://budget.invalid';
process.env.UPSTASH_REDIS_REST_TOKEN='test-only-redis-token';
process.env.TLS_IMAGE_ACCESS_CODE='test-only-16-character-access-code';

const rejected=()=>new Response('data: '+JSON.stringify({
 type:'error',error:{code:'moderation_blocked',type:'image_generation_user_error'}
})+'\n\n',{status:200});
const finished=()=>new Response('data: '+JSON.stringify({
 type:'image_generation.completed',output_format:'jpeg',
 b64_json:Buffer.alloc(180,7).toString('base64')
})+'\n\n',{status:200});
const safe=buildSafeSceneRetryPrompt({
 label:'Hotel Room',hero:'Kolt',speaker:'Claire',
 narrative:'Kolt aims their pistol while Claire braces the door.',
 visualDirection:'A tense threat at the locked hotel doorway.',
 castBible:'Kolt with short black hair; Claire with wavy brown hair.'
});
assert.match(safe,/same doorway confrontation/);
assert.doesNotMatch(safe,/Kolt aims their pistol/);
assert.match(safe,/Hotel Room/);

const request={ip:'regression-test',body:{storyId:'nightfall-my-life'}};
const original='Anime illustration: Kolt aims their pistol; Claire braces the hotel door.';
const setMock=(answer)=>{
 let images=0,reservations=0,prompts=[];
 globalThis.fetch=async(url,options)=>{
   if(String(url)==='https://budget.invalid/'){
     reservations++;
     const command=JSON.parse(options.body);
     assert.equal(command[0],'EVAL');
     return new Response(JSON.stringify({result:reservations*10}),{status:200});
   }
   assert.equal(String(url),'https://api.openai.com/v1/images/generations');
   images++;
   const data=JSON.parse(options.body);
   prompts.push(data.prompt);
   assert.equal(data.stream,true);
   return answer(images);
 };
 return ()=>({images,reservations,prompts});
};
try{
 {
   const stats=setMock(n=>n===1?rejected():finished()),out=[];
   await streamLifeImage(original,request,p=>out.push(p),{safeFallbackPrompt:safe});
   const tally=stats();
   assert.equal(tally.images,2,'SSE moderation should cause exactly one safe retry');
   assert.equal(tally.reservations,2,'each request must have its own budget reservation');
   assert.equal(tally.prompts[1],safe);
   assert.equal(out.length,1);
   assert.equal(out[0].kind,'final');
 }
 {
   const stats=setMock(()=>rejected());
   await assert.rejects(streamLifeImage(original,request,()=>{},{safeFallbackPrompt:safe}),
     e=>e.code==='content_filtered');
   assert.equal(stats().images,2,'two filtered streams must stop without further attempts');
 }
 {
   const stats=setMock(()=>new Response('data: '+JSON.stringify({type:'error',
     error:{code:'provider_unavailable',type:'server_error'}})+'\n\n',{status:200}));
   await assert.rejects(streamLifeImage(original,request,()=>{},{safeFallbackPrompt:safe}),
     e=>e.code==='provider_unavailable');
   assert.equal(stats().images,1,'non-moderation failures must not trigger a safe retry');
 }
 console.log('NightFall Life SSE image safety fallback and per-attempt allowance: PASS');
}finally{
 globalThis.fetch=oldFetch;
 for(const key of envNames)if(oldEnv[key]===undefined)delete process.env[key];
 else process.env[key]=oldEnv[key];
}
