/* NightFall Life / New Life artwork: earlier OpenAI image stream,
 * with durable, atomic request allowance. No keys in Android code.
 * Reservation ceiling is NOT an OpenAI billing guarantee.
 */
const LIMIT_CENTS=1000;
const RESERVE_CENTS=10; // At most 100 reserved Life images per UTC month.
const STREAM_MODEL='gpt-image-2.5-flare';
const IMAGE_SIZE='768x1152';
const IMAGE_FORMAT='jpeg';
const IMAGE_COMPRESSION=86; // Preserve phone-size detail while reducing transfer bytes.
// Opt-in trial: no untested model silently replaces the known-good renderer.
const trialModel='gpt-image-2.6-flare';
let trialReady=false,trialCheckedAt=0,trialCheck=null;
const trialRequested=()=>process.env.NIGHTFALL_LIFE_ART_PROFILE==='flare26-balanced';
export function lifeArtworkProfile(){
 const trial=trialRequested()&&trialReady;
 return trial?{model:trialModel,size:'1024x1536',quality:'medium',complexity:'medium',output_format:'jpeg',output_compression:IMAGE_COMPRESSION,stream:true,partial_images:1}:{model:STREAM_MODEL,size:IMAGE_SIZE,quality:'low',output_format:IMAGE_FORMAT,output_compression:IMAGE_COMPRESSION,stream:true,partial_images:1};
}
export function lifeArtworkProfileStatus(){const p=lifeArtworkProfile();return {model:p.model,quality:p.quality,size:p.size,trialRequested:trialRequested(),trialReady};}
// Model access probe is non-generative and never reserves or spends an image.
export async function warmLifeArtworkProfile(){
 if(!trialRequested()||!process.env.OPENAI_API_KEY)return false;
 if(trialCheckedAt&&Date.now()-trialCheckedAt<3600000)return trialReady;
 if(trialCheck)return trialCheck;
 trialCheck=(async()=>{
  try{
   const r=await fetch('https://api.openai.com/v1/models/'+trialModel,{headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY},signal:AbortSignal.timeout(3500)});
   trialReady=r.ok;
   await r.body?.cancel?.().catch(()=>{});
  }catch(_){trialReady=false}
  trialCheckedAt=Date.now();
  console.info('NightFall Life art profile',lifeArtworkProfileStatus());
  return trialReady;
 })();
 try{return await trialCheck}finally{trialCheck=null}
}
const EXPIRE_SECONDS=120*24*60*60;
const RESERVE_SCRIPT=`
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
export const isLifeStory=req=>String(req?.body?.storyId??req?.query?.storyId??'')==='nightfall-my-life';
export function lifeBudgetReady(){
 return Boolean(process.env.UPSTASH_REDIS_REST_URL&&process.env.UPSTASH_REDIS_REST_TOKEN&&(process.env.TLS_IMAGE_ACCESS_CODE||'').length>=16);
}
export function isLifeImageReady(){return Boolean(process.env.OPENAI_API_KEY&&lifeBudgetReady());}

const month=()=>new Date().toISOString().slice(0,7);
// This is a Life-only image ledger. The legacy shared key counted Runware requests too.
const monthKey=()=>`nightfall:life-openai:reserved:v2:${month()}`;
function budget(spent,reserveCents=RESERVE_CENTS) {
  const cents=Math.max(0,Number(spent)||0);
  return {billingMode:'openai-capped',provider:'openai',month:month(),limitCents:LIMIT_CENTS,reservedCents:cents,
    remainingCents:Math.max(0,LIMIT_CENTS-cents),
    reservationPerImageCents:reserveCents,
    availableRequests:Math.max(0,Math.floor((LIMIT_CENTS-cents)/reserveCents)),
    note:'Conservative monthly request reservations, not an actual billing ceiling. Check OpenAI account usage and set provider-side limits.'};
}

async function command(parts){
  const endpoint=new URL(process.env.UPSTASH_REDIS_REST_URL||'https://missing.invalid');
  if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password)throw Error('Invalid Upstash URL');
  const response=await fetch(endpoint,{method:'POST',headers:{
    Authorization:'Bearer '+process.env.UPSTASH_REDIS_REST_TOKEN,
    'Content-Type':'application/json'
  },body:JSON.stringify(parts),signal:AbortSignal.timeout(12000)});
  if(!response.ok){
    const status=response.status;
    const code=status===401||status===403?'budget_store_auth':status===404||status===410?'budget_store_missing':status===429?'budget_store_rate_limited':'budget_store_unavailable';
    throw Object.assign(Error('Budget database request failed'),{code,httpStatus:status});
  }
  const result=await response.json();
  if(result.error||!Object.hasOwn(result,'result'))throw Object.assign(Error('Budget database rejected the operation'),{code:'budget_store_command'});
  return result.result;
}

function budgetFailure(error){
  const code=String(error?.code||'budget_store_unavailable');
  const allowed=['budget_store_auth','budget_store_missing','budget_store_rate_limited','budget_store_command','budget_store_unavailable'];
  const safeCode=allowed.includes(code)?code:'budget_store_unavailable';
  // Never log the database URL, credentials, request payload or raw response.
  console.warn('NightFall Life budget store failure',{code:safeCode,httpStatus:Number(error?.httpStatus)||null});
  return Object.assign(Error('Life artwork allowance storage is unavailable. No paid image was requested. Your story is saved.'),{status:503,code:safeCode});
}
export async function getLifeImageBudget(){
  if(!lifeBudgetReady())throw Object.assign(Error('Capped artwork is not configured'),{status:503});
  try{return budget(await command(['GET',monthKey()]),lifeArtworkProfile().model===STREAM_MODEL?RESERVE_CENTS:20)}
  catch(error){throw budgetFailure(error)}
}

export async function reserveLifeImage(req){
  if(!lifeBudgetReady())throw Object.assign(Error('Life artwork allowance storage is not configured.'),{status:503,code:'life_not_configured'});
  return reserveImage(req);
}
async function reserveImage(req,reserveCents=RESERVE_CENTS){
  const monthId=monthKey();
  // Rate limit is global per month + caller IP, not per JavaScript instance.
  const clientId=String(req.ip||req.socket?.remoteAddress||'unknown').slice(0,150);
  let total;
  try{total=Number(await command(['EVAL',RESERVE_SCRIPT,2,monthId,
    `nightfall:life-image:rate:${month()}:${clientId}`,reserveCents,LIMIT_CENTS,EXPIRE_SECONDS]))}
  catch(error){throw budgetFailure(error)}
  if(total===-1)throw Object.assign(Error('Life artwork monthly allowance reached. Existing saved images remain available.'),{status:429,code:'monthly_limit'});
  if(total===-2)throw Object.assign(Error('Too many artwork requests. Try again in one minute.'),{status:429,code:'rate_limited'});
  if(!Number.isSafeInteger(total)||total<reserveCents)
    throw budgetFailure({code:'budget_store_command'});
  return budget(total,reserveCents);
}


function classifyProviderFailure(status,payload={},requestId=''){
 const detail=payload?.error&&typeof payload.error==='object'?payload.error:{};
 const upstreamCode=String(detail.code||'unknown').slice(0,70);
 const upstreamType=String(detail.type||'unknown').slice(0,70);
 const filtered=/^(?:moderation_blocked|content_policy_violation|safety_violation)$/.test(upstreamCode);
 const quota=/^(?:insufficient_quota|billing_hard_limit_reached|quota_exceeded)$/.test(upstreamCode);
 const code=filtered?'content_filtered':quota?'provider_quota':status===429?'rate_limited':
   status===400?'invalid_scene':status===401||status===403?'provider_not_configured':'provider_unavailable';
 const publicStatus=filtered?422:quota?503:status===429?429:status===400?400:
   status===401||status===403?503:502;
 console.warn('NightFall OpenAI image request rejected',{
   httpStatus:status,providerCode:upstreamCode,providerType:upstreamType,
   requestId:String(requestId||'').slice(0,70)
 });
 const message=filtered?'OpenAI filtered this scene illustration. The saved scene is unchanged.':
   quota?'OpenAI image account quota needs attention. The saved scene is unchanged.':
   status===429?'OpenAI is rate-limiting image requests; try again later.':
   status===400?'OpenAI rejected the scene image request. Check the saved scene.':
   status===401||status===403?'OpenAI image access needs attention on the server.':
   'OpenAI could not finish this image.';
 return Object.assign(Error(message),{status:publicStatus,code,upstreamCode});
}

export async function streamLifeImage(prompt,req,onImage,options={}){
 if(typeof prompt!=='string'||prompt.trim().length<10)throw Object.assign(Error('A meaningful Life scene is required.'),{status:400,code:'invalid_scene'});
 if(typeof onImage!=='function')throw Error('Image stream receiver required');
 if(!isLifeImageReady())throw Object.assign(Error('OpenAI Life artwork needs the server API key and durable monthly budget storage configured.'),{status:503,code:'life_not_configured'});
 const started=Date.now();
 if(trialRequested()&&!trialCheckedAt)await warmLifeArtworkProfile();
 const profile=lifeArtworkProfile();
 // Reserve before any paid call, including the optional higher-detail profile.
 // Conservative reservations are not actual provider-side billing ceilings.
 const reservation=profile.model===STREAM_MODEL?RESERVE_CENTS:20;
 let allowance=await reserveImage(req,reservation);
 const reservedAt=Date.now();
 let response;
 let usedSafeFallback=false,emittedImage=false;
 try{
   let picturePrompt=prompt;
   for(let attempt=0;attempt<2;attempt++){
     response=await fetch('https://api.openai.com/v1/images/generations',{
       method:'POST',
       headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},
       body:JSON.stringify({...profile,prompt:picturePrompt.slice(0,4400)}),
       signal:AbortSignal.timeout(90000)
     });
     if(response.ok)break;
     let payload={};try{payload=await response.json()}catch(_){}
     const failure=classifyProviderFailure(response.status,payload,response.headers?.get?.('x-request-id'));
     const safer=String(options.safeFallbackPrompt||'').trim();
     if(attempt===0&&failure.code==='content_filtered'&&safer.length>=80&&safer.length<=2900&&safer!==picturePrompt){
       // Reserve this second paid attempt independently; never bypass the Life monthly cap.
       allowance=await reserveImage(req,reservation);
       usedSafeFallback=true;
       picturePrompt=safer;
       console.info('NightFall Life: one non-explicit scene-art retry reserved');
       continue;
     }
     throw failure;
   }
    if(!response.body)throw Object.assign(Error('OpenAI did not open an image stream.'),{status:502,code:'provider_unavailable'});
    let buffer='',finalImage=false,firstPreviewMs=null;
    const decoder=new TextDecoder();
    const processEvent=async block=>{
      const dataLines=block.split(/\r?\n/).filter(line=>line.startsWith('data:'));
      if(!dataLines.length)return;
      const data=dataLines.map(line=>line.slice(5).trimStart()).join('');
      if(data==='[DONE]')return;
      let event;try{event=JSON.parse(data)}catch(_){return}
      if(event.type==='error'||event.error)
        throw classifyProviderFailure(Number(event.status)||502,event,'');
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
        generationMs:elapsedMs,budgetMs:reservedAt-started,firstPreviewMs,engine:profile.model,billingMode:'openai-capped',
        ...(kind==='final'?{budget:allowance}: {})});
      emittedImage=true;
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
    console.info('NightFall image stream timing',{model:profile.model,quality:profile.quality,budgetMs:reservedAt-started,firstPreviewMs,totalMs:Date.now()-started,provider:'openai'});
    return {generationMs:Date.now()-started,firstPreviewMs};
  }catch(error){
    const safer=String(options.safeFallbackPrompt||'').trim();
    // Moderation can arrive as a streamed SSE error after HTTP 200, not just an
    // HTTP rejection. Retry only when no image was sent, only once, and reserve
    // a separate capped request. This fallback depicts a nonviolent moment.
    if(error?.code==='content_filtered'&&!usedSafeFallback&&!emittedImage&&
       safer.length>=80&&safer.length<=2900&&safer!==prompt){
      console.info('NightFall Life: toned-down scene-art retry after streamed moderation');
      return streamLifeImage(safer,req,onImage,{safeFallbackPrompt:''});
    }
    console.error('NightFall streamed image provider error',{
      status:Number(error?.status)||502,code:String(error?.code||'stream_failed').slice(0,70),
      cause:String(error?.message||'unknown').slice(0,110)
    });
    if(error?.status&&error?.code)throw error;
    throw Object.assign(Error('OpenAI Life image stream failed. The scene is saved.'),{status:502,code:'provider_unavailable'});
  }
}
