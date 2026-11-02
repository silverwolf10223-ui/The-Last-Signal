/* NightFall server-only image gateway. Never embed keys in the Android APK.
 * A Redis atomic reservation is required before every OpenAI image attempt.
 * The allowance is a conservative request reservation cap, not a substitute
 * for the provider's billing dashboard or account-level spending limits.
 */
import { timingSafeEqual, randomUUID } from 'node:crypto';

const LIMIT_CENTS = 1000;
const RESERVE_CENTS = 2;
// Keep the tested legacy route intact for older app builds.
const MODEL = 'gpt-image-2';
const STREAM_MODEL = 'gpt-image-2.5-flare';
// A four-step image model is used only when the user has explicitly supplied
// their own Runware key on Render. OpenAI remains the unchanged fallback.
const FAST_MODEL = 'runware:100@1';
// A provider 400/insufficientCredits is not fixed by retrying on every scene.
// Cool down for 30 minutes, then probe again automatically after a top-up.
let runwareCreditCooldownUntil=0;
const QUICK_MODELS={
  klein9:{id:'runware:400@2',steps:4}
};
// Phone-sized portrait JPEG reduces render/transfer work while preserving 2:3 framing.
const IMAGE_SIZE = '768x1152';
const IMAGE_FORMAT = 'jpeg';
const IMAGE_COMPRESSION = 78;
const EXPIRE_SECONDS = 120 * 24 * 60 * 60;
const RESERVE_SCRIPT = `
local spent = tonumber(redis.call('GET', KEYS[1]) or '0')
local reserve = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
if spent + reserve > limit then return -1 end
local rate = tonumber(redis.call('GET', KEYS[2]) or '0')
if rate >= 4 then return -2 end
local newRate = redis.call('INCR', KEYS[2])
if newRate == 1 then redis.call('EXPIRE', KEYS[2], 60) end
local total = redis.call('INCRBY', KEYS[1], reserve)
if spent == 0 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3])) end
return total`;

export function imageReady() {
  return Boolean((process.env.RUNWARE_API_KEY || process.env.OPENAI_API_KEY) && process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN &&
    (process.env.TLS_IMAGE_ACCESS_CODE || '').length >= 16);
}

export function imageEngine() {
  return process.env.RUNWARE_API_KEY && Date.now()>=runwareCreditCooldownUntil ? 'runware-flux-schnell' : 'gpt-image-2.5-flare-low';
}

let lastFastBenchmark={state:'not-run',generationMs:null};
export function fastImageBenchmarkStatus(){return {...lastFastBenchmark}}
const alternateBenchmarks={};
export function alternativeImageBenchmarkStatus(){return {...alternateBenchmarks}}
const FAST_PROBE_LOCK='nightfall:image:provider-probe:v78-384';
const FAST_PROBE_RESULT='nightfall:image:provider-result:v78-384';
// One authenticated, budgeted provider probe for this release, not one per
// request or cold start. The Redis NX lock survives Render free-tier restarts.
export async function benchmarkFastImageOnce(){
  if(!process.env.RUNWARE_API_KEY||!imageReady())return;
  let locked;
  try{locked=await command(['SET',FAST_PROBE_LOCK,'1','NX','EX',60*60*24*365])}
  catch(error){console.warn('NightFall fast image probe skipped: budget lock unavailable');return}
  if(locked!=='OK'){
    try{const past=JSON.parse(await command(['GET',FAST_PROBE_RESULT]));
      if(past&&['completed','failed'].includes(past.state))lastFastBenchmark=past;
    }catch(_){}
    return;
  }
  lastFastBenchmark={state:'running',generationMs:null};
  try{
    const result=await streamPremiumImage(
      'Cinematic polished 2D anime illustration, portrait 2:3: a girl in a rain-soaked school corridor opens a metal locker. A brilliant blue glow illuminates her worried friend, expressive consistent anatomy, detailed atmospheric backgrounds, no text.',
      {ip:'nightfall-internal-image-probe'},()=>{});
    lastFastBenchmark={state:'completed',generationMs:result.generationMs};
    console.info('NightFall real provider benchmark',lastFastBenchmark);
  }catch(error){
    lastFastBenchmark={state:'failed',generationMs:null};
    console.error('NightFall fast image provider benchmark failed',String(error?.message||error).slice(0,130));
  }
  try{await command(['SET',FAST_PROBE_RESULT,JSON.stringify(lastFastBenchmark),'EX',60*60*24*365])}catch(_){}
}
export async function benchmarkFastAlternativesOnce(){
  if(!process.env.RUNWARE_API_KEY||!imageReady())return;
  for(const name of Object.keys(QUICK_MODELS)){
    let locked;
    const resultKey='nightfall:image:model-probe-result:v78:'+name;
    try{locked=await command(['SET','nightfall:image:model-probe:v79:'+name,'1','NX','EX',60*60*24*365])}
    catch(_){console.warn('NightFall model probe lock unavailable',name);continue}
    if(locked!=='OK'){
      try{const past=JSON.parse(await command(['GET',resultKey]));
        if(past&&['completed','failed'].includes(past.state))alternateBenchmarks[name]=past;
      }catch(_){}
      continue;
    }
    alternateBenchmarks[name]={state:'running',generationMs:null};
    try{
      const result=await streamPremiumImage(
        'Cinematic polished 2D anime illustration, portrait 2:3: a girl in a rain-soaked school corridor opens a metal locker. A brilliant blue glow illuminates her worried friend, expressive consistent anatomy, detailed atmospheric backgrounds, no text.',
        {ip:'nightfall-benchmark-'+name},()=>{},{probeModel:name});
      alternateBenchmarks[name]={state:'completed',generationMs:result.generationMs};
    }catch(error){
      alternateBenchmarks[name]={state:'failed',generationMs:null};
      console.error('NightFall alternative image benchmark',name,String(error?.message||error).slice(0,120));
    }
    console.info('NightFall alternative provider benchmark',name,alternateBenchmarks[name]);
    try{await command(['SET',resultKey,JSON.stringify(alternateBenchmarks[name]),'EX',60*60*24*365])}catch(_){}
  }
}

export function requireImageAccess(req,res) {
  if(!imageReady()){
    res.status(503).json({error:'Capped artwork is not configured. Set the image access code and Upstash Redis credentials in Render.'});
    return false;
  }
  const expected=Buffer.from(process.env.TLS_IMAGE_ACCESS_CODE,'utf8');
  const submitted=Buffer.from(String(req.headers['x-tls-image-code']||''),'utf8');
  if(expected.length!==submitted.length||!timingSafeEqual(expected,submitted)){
    res.status(401).json({error:'Enter your private image access code in NightFall’s Art menu.'});
    return false;
  }
  return true;
}

const month=()=>new Date().toISOString().slice(0,7);
const monthKey=()=>`nightfall:image:reserved:${month()}`;
function budget(spent,reserveCents=RESERVE_CENTS) {
  const cents=Math.max(0,Number(spent)||0);
  return {month:month(),limitCents:LIMIT_CENTS,reservedCents:cents,
    remainingCents:Math.max(0,LIMIT_CENTS-cents),
    reservationPerImageCents:reserveCents,
    availableRequests:Math.max(0,Math.floor((LIMIT_CENTS-cents)/reserveCents)),
    note:'Conservative request reservations. Check OpenAI billing for actual spend.'};
}

async function command(parts){
  const endpoint=new URL(process.env.UPSTASH_REDIS_REST_URL||'https://missing.invalid');
  if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password)throw Error('Invalid Upstash URL');
  const response=await fetch(endpoint,{method:'POST',headers:{
    Authorization:'Bearer '+process.env.UPSTASH_REDIS_REST_TOKEN,
    'Content-Type':'application/json'
  },body:JSON.stringify(parts),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Budget database is unavailable');
  const result=await response.json();
  if(result.error)throw Error('Budget database rejected the operation');
  return result.result;
}

export async function getImageBudget(){
  if(!imageReady())throw Object.assign(Error('Capped artwork is not configured'),{status:503});
  try{return budget(await command(['GET',monthKey()]))}
  catch(_){throw Object.assign(Error('Cannot check artwork allowance. No image was requested.'),{status:503})}
}

async function reserveImage(req,reserveCents=RESERVE_CENTS){
  const monthId=monthKey();
  // Rate limit is global per month + caller IP, not per JavaScript instance.
  const clientId=String(req.ip||req.socket?.remoteAddress||'unknown').slice(0,150);
  let total;
  try{total=Number(await command(['EVAL',RESERVE_SCRIPT,2,monthId,
    `nightfall:image:rate:${month()}:${clientId}`,reserveCents,LIMIT_CENTS,EXPIRE_SECONDS]))}
  catch(_){throw Object.assign(Error('Cannot verify the $10 allowance. No paid request was made.'),{status:503})}
  if(total===-1)throw Object.assign(Error('Monthly artwork allowance reached. Existing saved images remain available.'),{status:429});
  if(total===-2)throw Object.assign(Error('Too many artwork requests. Try again in one minute.'),{status:429});
  if(!Number.isSafeInteger(total)||total<reserveCents)
    throw Object.assign(Error('Artwork allowance check failed. No image was requested.'),{status:503});
  return budget(total,reserveCents);
}

export async function generatePremiumImage(prompt,req,client,options={}){
  if(typeof prompt!=='string'||prompt.trim().length<10)
    throw Object.assign(Error('A meaningful scene description is required.'),{status:400});
  if(!imageReady())throw Object.assign(Error('Capped image server is not configured.'),{status:503});
  const quality=options?.quality==='medium'?'medium':'low';
  // Character reference images use a larger conservative reservation than scene art.
  const allowance=await reserveImage(req,quality==='medium'?10:RESERVE_CENTS);
  try{
    const started=Date.now();
    const result=await client.images.generate({model:MODEL,prompt:prompt.slice(0,4400),
      size:IMAGE_SIZE,quality,output_format:IMAGE_FORMAT,
      output_compression:IMAGE_COMPRESSION});
    const encoded=result.data?.[0]?.b64_json;
    if(!encoded)throw Error('Provider returned no picture');
    const returnedFormat=['jpeg','webp','png'].includes(result.output_format)?result.output_format:IMAGE_FORMAT;
    return {image:'data:image/'+returnedFormat+';base64,'+encoded,engine:MODEL,budget:allowance,
      imageSize:IMAGE_SIZE,generateMs:Date.now()-started};
  }catch(error){
    console.error('NightFall image provider error',error?.status||'',String(error?.code||''));
    throw Object.assign(Error('Online art is temporarily unavailable. A request allowance was reserved; please try later.'),{status:502});
  }
}

// NDJSON consumers receive a real illustration as soon as the provider emits
// its first partial image, followed by the final scene painting. The preview
// and final image belong to the SAME charged generation request.
export async function streamPremiumImage(prompt,req,onImage,options={}){
  if(typeof prompt!=='string'||prompt.trim().length<10)
    throw Object.assign(Error('A meaningful scene description is required.'),{status:400});
  if(!imageReady())throw Object.assign(Error('Capped image server is not configured.'),{status:503});
  if(typeof onImage!=='function')throw Error('Image stream receiver required');
  // Image references are provided only by the signed-in app from its own
  // per-save scene cache. Validate before reserving paid inference.
  const incomingReference=req?.body?.imageReference;
  if(incomingReference!=null&&incomingReference!==''&&
    (typeof incomingReference!=='string'||incomingReference.length>900000||
    !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(incomingReference)))
    throw Object.assign(Error('Invalid saved monster reference.'),{status:400});
  const reference=typeof incomingReference==='string'&&incomingReference.length>100?incomingReference:null;
  if(reference&&!process.env.RUNWARE_API_KEY)
    throw Object.assign(Error('This monster reference needs the configured image provider.'),{status:503});
  // One partial image costs extra output tokens; reserve slightly more than
  // for the legacy, final-only low-resolution route.
  const allowance=await reserveImage(req,3);
  const started=Date.now();
  let usedOpenAIFallback=false;
  if (process.env.RUNWARE_API_KEY && (reference || Date.now()>=runwareCreditCooldownUntil)) {
    // The 9B reference model failed the server's initial capability probe.
    // Use it only after a successful probe; the proven fast model supports
    // seedImage editing and preserves the prior creature without a broken route.
    const kleinReferenceReady=!!reference&&alternateBenchmarks.klein9?.state==='completed';
    const fastModel=kleinReferenceReady?{id:'runware:400@2',steps:4}:
      (QUICK_MODELS[options?.probeModel]||{id:FAST_MODEL,steps:4});
    // Request one JPEG directly, avoiding an additional image-host round trip.
    // No duplicate OpenAI generation or uncapped automatic retries.
    try {
      const response=await fetch('https://api.runware.ai/v1',{
        method:'POST',headers:{
          Authorization:'Bearer '+process.env.RUNWARE_API_KEY,
          'Content-Type':'application/json'
        },
        body:JSON.stringify([{
          taskType:'imageInference',taskUUID:randomUUID(),model:fastModel.id,
          // 384x576 is a phone-portrait first-frame: half the latent work of
          // 512x768, with no additional upscale job or second paid image.
          positivePrompt:((reference?
            'REFERENCE IMAGE = SAME MONSTER FROM THIS EXACT PLAYTHROUGH. Preserve the identical species, head shape, eye color, teeth, skin, body proportions, scars and unique markings; do NOT redesign the creature. New location, actor positions, expressions and action must follow this text. Reference image is visual identity only, not a frame to copy. ':'')+
            prompt).replace(/\s+/g,' ').trim().slice(0,2900),
          width:384,height:576,steps:fastModel.steps,
          ...(reference?(kleinReferenceReady?
            {inputs:{referenceImages:[reference]}}:
            {inputs:{seedImage:reference},strength:0.72}):{}),
          numberResults:1,outputType:'base64Data',outputFormat:'JPG',outputQuality:83,
          ...(Number.isInteger(Number(req?.body?.imageIdentitySeed))&&Number(req.body.imageIdentitySeed)>0&&Number(req.body.imageIdentitySeed)<=4294967295?{seed:Number(req.body.imageIdentitySeed)}:{}),
          includeCost:true
        }]),signal:AbortSignal.timeout(30000)
      });
      if(!response.ok){
        // Keep model diagnostics restricted to server logs. Never log keys or
        // user prompts, even when a provider rejects a request.
        const rejected=await response.json().catch(()=>({}));
        const items=Array.isArray(rejected?.errors)?rejected.errors:[rejected?.error||rejected];
        const reasons=items.slice(0,2).map(x=>({code:String(x?.code||x?.errorCode||'unknown').slice(0,45),
          message:String(x?.message||x?.detail||x?.error||'').slice(0,220)}));
        console.warn('NightFall provider rejected model',fastModel.id,response.status,reasons);
        const rejection=Error('Runware HTTP '+response.status);
        rejection.code=reasons.some(x=>x.code==='insufficientCredits')?'insufficientCredits':null;
        throw rejection;
      }
      const packet=await response.json();
      if(packet.error)throw Error('Runware image task failed');
      const image=packet.data?.find?.(x=>x?.taskType==='imageInference');
      const encoded=image?.imageBase64Data;
      if(typeof encoded!=='string'||encoded.length<100||encoded.length>5_500_000||
        !/^[A-Za-z0-9+/=]+$/.test(encoded))throw Error('Provider returned no valid image');
      if(image.NSFWContent===true)throw Error('Provider filtered the artwork');
      const generationMs=Date.now()-started;
      await onImage({kind:'final',image:'data:image/jpeg;base64,'+encoded,
        generationMs,firstPreviewMs:generationMs,engine:fastModel.id,budget:allowance});
      console.info('NightFall image stream timing',{
        model:fastModel.id,firstPreviewMs:generationMs,totalMs:generationMs,
        providerCostUSD:Number.isFinite(image.cost)?image.cost:null});
      return {generationMs,firstPreviewMs:generationMs};
    } catch(error) {
      console.error('NightFall fast image provider error',String(error?.message||error).slice(0,130));
      // Insufficient Runware credits is a definite no-image/no-charge error.
      // Keep users' saved story art working with their already-configured
      // OpenAI provider until they fund Runware; reuse the SAME capped budget
      // reservation and do not try any other Runware model automatically.
      if(error?.code==='insufficientCredits'&&!reference&&process.env.OPENAI_API_KEY){
        runwareCreditCooldownUntil=Date.now()+30*60*1000;
        usedOpenAIFallback=true;
        console.warn('NightFall fast provider has no credits; using capped legacy streaming artwork');
      }else throw Object.assign(Error('Fast artwork unavailable. A capped request was reserved.'),{status:502});
    }
  }
  if(process.env.RUNWARE_API_KEY&&Date.now()<runwareCreditCooldownUntil)usedOpenAIFallback=true;
  let response;
  try{
    response=await fetch('https://api.openai.com/v1/images/generations',{
      method:'POST',
      headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({model:STREAM_MODEL,prompt:prompt.slice(0,4400),size:IMAGE_SIZE,
        quality:'low',output_format:IMAGE_FORMAT,output_compression:IMAGE_COMPRESSION,
        stream:true,partial_images:1}),
      signal:AbortSignal.timeout(90000)
    });
    if(!response.ok||!response.body)throw Error('Provider did not open a stream');
    let buffer='',finalImage=false,firstPreviewMs=null;
    const decoder=new TextDecoder();
    const processEvent=async block=>{
      const dataLines=block.split(/\r?\n/).filter(line=>line.startsWith('data:'));
      if(!dataLines.length)return;
      const data=dataLines.map(line=>line.slice(5).trimStart()).join('');
      if(data==='[DONE]')return;
      let event;try{event=JSON.parse(data)}catch(_){return}
      if(event.type!=='image_generation.partial_image'&&event.type!=='image_generation.completed')return;
      if(typeof event.b64_json!=='string'||event.b64_json.length>8_000_000||
        event.b64_json.length<100||!/^[A-Za-z0-9+/=]+$/.test(event.b64_json))
        throw Error('Provider returned an invalid image');
      const kind=event.type==='image_generation.completed'?'final':'partial';
      const format=['jpeg','png','webp'].includes(event.output_format)?event.output_format:IMAGE_FORMAT;
      const elapsedMs=Date.now()-started;
      if(kind==='partial'&&firstPreviewMs===null)firstPreviewMs=elapsedMs;
      if(kind==='final')finalImage=true;
      await onImage({kind,image:'data:image/'+format+';base64,'+event.b64_json,
        generationMs:elapsedMs,firstPreviewMs,engine:STREAM_MODEL,
        ...(kind==='final'?{budget:allowance}: {})});
    };
    for await(const chunk of response.body){
      buffer+=decoder.decode(chunk,{stream:true});
      if(buffer.length>12_000_000)throw Error('Provider image stream exceeded size limit');
      let split;
      while((split=/\r?\n\r?\n/.exec(buffer))){const block=buffer.slice(0,split.index);buffer=buffer.slice(split.index+split[0].length);await processEvent(block)}
    }
    buffer+=decoder.decode();
    if(buffer.trim())await processEvent(buffer);
    if(!finalImage)throw Error('Provider finished without a final image');
    console.info('NightFall image stream timing',{model:STREAM_MODEL,firstPreviewMs,totalMs:Date.now()-started,runwareInsufficientCredits:usedOpenAIFallback});
    return {generationMs:Date.now()-started,firstPreviewMs};
  }catch(error){
    console.error('NightFall streamed image provider error',error?.status||'',String(error?.code||''));
    throw Object.assign(Error('Online art stream failed. A request allowance was reserved.'),{status:502});
  }
}
