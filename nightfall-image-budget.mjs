/* NightFall image routes: OpenAI with a monthly reservation allowance for Life;
 * prepaid Runware for Dungeon and other story modes. No cross-provider fallback.
 */
import { timingSafeEqual, randomUUID } from 'node:crypto';
import { isLifeStory, isLifeImageReady, getLifeImageBudget, streamLifeImage, lifeBudgetReady, reserveLifeImage } from './nightfall-life-openai.mjs';

const FAST_MODEL='runware:100@1';
const IMAGE_WIDTH=640,IMAGE_HEIGHT=960;
const REQUEST_LIMIT=12,WINDOW_MS=60_000;
const recentRequests=new Map();
let lastProviderStatus={state:'wallet-mode',model:FAST_MODEL};

export function fastLifeMode(){return process.env.NIGHTFALL_LIFE_IMAGE_PROVIDER==='runware';}
export function lifeImageProviderReady(){return fastLifeMode()?Boolean(process.env.RUNWARE_API_KEY&&lifeBudgetReady()):isLifeImageReady();}
export function imageReady(){
  return Boolean((process.env.RUNWARE_API_KEY||isLifeImageReady())&&(process.env.TLS_IMAGE_ACCESS_CODE||'').length>=16);
}
export function imageEngine(){return fastLifeMode()?'runware-life/runware-dungeon':'openai-life/runware-dungeon'}
export function fastImageBenchmarkStatus(){return {...lastProviderStatus}}
export function alternativeImageBenchmarkStatus(){return {message:'Benchmarks disabled to conserve prepaid credits'}}
export async function benchmarkFastImageOnce(){return lastProviderStatus}
export async function benchmarkFastAlternativesOnce(){return {}}

export function requireImageAccess(req,res){
  if(!imageReady()){
    res.status(503).json({error:'Runware artwork is not configured. Check the server Runware key and private image access code.'});
    return false;
  }
  const expected=Buffer.from(process.env.TLS_IMAGE_ACCESS_CODE,'utf8');
  const offered=Buffer.from(String(req.headers['x-tls-image-code']||''),'utf8');
  if(expected.length!==offered.length||!timingSafeEqual(expected,offered)){
    res.status(401).json({error:'Enter your private image access code in NightFall’s Art menu.'});
    return false;
  }
  return true;
}
function rateCheck(req){
  const now=Date.now(),client=String(req.ip||req.socket?.remoteAddress||'unknown').slice(0,150);
  const recent=(recentRequests.get(client)||[]).filter(at=>now-at<WINDOW_MS);
  if(recent.length>=REQUEST_LIMIT){
    throw Object.assign(Error('Too many artwork requests. Wait one minute before retrying.'),{status:429,code:'rate_limited'});
  }
  recent.push(now);recentRequests.set(client,recent);
  if(recentRequests.size>1000){
    for(const [key,times] of recentRequests){
      if(!times.length||now-times[times.length-1]>=WINDOW_MS)recentRequests.delete(key);
    }
  }
}
async function runwareTask(task,timeoutMs=15_000){
  let response;
  try{
    response=await fetch('https://api.runware.ai/v1',{
      method:'POST',
      headers:{Authorization:'Bearer '+process.env.RUNWARE_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify([task]),
      signal:AbortSignal.timeout(timeoutMs)
    });
  }catch(error){
    console.error('NightFall Runware transport failure',String(error?.name||'network').slice(0,55));
    throw Object.assign(Error('Runware artwork service could not be reached.'),{status:502,code:'provider_unavailable'});
  }
  let data={};
  try{data=await response.json()}catch(_){}
  const errors=Array.isArray(data?.errors)?data.errors:[data?.error].filter(Boolean);
  if(!response.ok||errors.length){
    const reason=errors[0]||{},code=String(reason.code||reason.errorCode||'unknown').slice(0,65);
    // Never log user prompts, API keys, or account-management response bodies.
    console.warn('NightFall Runware rejection',{http:response.status,code,model:String(task.model||'account').slice(0,60)});
    if(code==='insufficientCredits'||response.status===402)
      throw Object.assign(Error('Runware wallet has insufficient credits. Top up your prepaid balance.'),{status:402,code:'wallet_empty'});
    if(['sensitiveContentDetected','nsfwContentDetected','contentFiltered'].includes(code))
      throw Object.assign(Error('Runware filtered this scene image.'),{status:422,code:'content_filtered'});
    if(response.status===429)
      throw Object.assign(Error('Runware is busy. Wait before trying again.'),{status:429,code:'rate_limited'});
    if(response.status>=400&&response.status<500)
      throw Object.assign(Error('Runware rejected the artwork request. Please check this scene.'),{status:422,code:'provider_rejected'});
    throw Object.assign(Error('Runware artwork provider is temporarily unavailable.'),{status:502,code:'provider_unavailable'});
  }
  return data;
}
export async function getImageBudget(req){
  if(isLifeStory(req)){const budget=await getLifeImageBudget();return fastLifeMode()?{...budget,provider:'runware',note:'Life images reserve against the existing monthly allowance and use prepaid Runware credits.'}:budget;}
  if(!process.env.RUNWARE_API_KEY)throw Object.assign(Error('Runware Dungeon artwork is not configured.'),{status:503});
  if(!imageReady())throw Object.assign(Error('Runware artwork is not configured.'),{status:503});
  let amount=null;
  try{
    const task={taskType:'accountManagement',taskUUID:randomUUID(),operation:'getDetails'};
    const response=await runwareTask(task,8_000);
    const details=response?.data?.find?.(x=>x?.taskType==='accountManagement');
    const raw=details?.balance?.amount,reported=Number(raw),currency=details?.balance?.currency;
    if(raw===undefined||raw===null||!Number.isFinite(reported)||currency!=='USD')
      throw Object.assign(Error('Runware did not provide wallet balance details.'),{status:503,code:'balance_unavailable'});
    amount=reported;
  }catch(error){
    // Balance introspection is informational. An unavailable account-management
    // endpoint must never disable paid generation or invalidate the device code.
    // Runware enforces prepaid credits on the actual imageInference request.
    console.warn('NightFall prepaid balance lookup unavailable',{
      code:String(error?.code||'unknown').slice(0,55),status:Number(error?.status)||null
    });
  }
  const balanceAvailable=amount!==null;
  return {billingMode:'prepaid-runware',provider:'runware',
    balanceUSD:amount,balanceUnavailable:!balanceAvailable,
    remainingCents:balanceAvailable?Math.max(0,Math.round(amount*100)):null,
    limitCents:null,reservedCents:null,
    // Older Android APKs display this message in the legacy budget dialog.
    availableRequests:balanceAvailable?'Prepaid wallet $'+amount.toFixed(2):'Prepaid wallet (balance check unavailable)',
    month:'No monthly cap',autoTopUpManagedBy:'Runware Dashboard',
    note:'One-time prepaid wallet. Generation requests check remaining credits at Runware. No NightFall monthly artwork limit.'};
}
function validateReference(raw){
  if(raw==null||raw==='')return null;
  if(typeof raw!=='string'||raw.length>900000||
     !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw))
    throw Object.assign(Error('Saved artwork reference is invalid.'),{status:400,code:'invalid_scene'});
  return raw.length>100?raw:null;
}
export async function streamPremiumImage(prompt,req,onImage,options={}){
  if(typeof prompt!=='string'||prompt.trim().length<10)
    throw Object.assign(Error('A meaningful scene description is required.'),{status:400,code:'invalid_scene'});
  if(!imageReady())throw Object.assign(Error('NightFall online artwork is not configured.'),{status:503,code:'provider_unavailable'});
  if(typeof onImage!=='function')throw Error('Image stream receiver required');
  const life=isLifeStory(req), fastLife=life&&fastLifeMode();
  if(life&&!fastLife)return streamLifeImage(prompt,req,onImage,{safeFallbackPrompt:options.safeFallbackPrompt});
  if(!process.env.RUNWARE_API_KEY)throw Object.assign(Error('Runware Dungeon artwork is not configured.'),{status:503,code:'provider_unavailable'});
  const reference=validateReference(req?.body?.imageReference);
  rateCheck(req);
  let allowance=fastLife?await reserveLifeImage(req):null;
  const seed=Number(req?.body?.imageIdentitySeed);
  const started=Date.now();
  const task={
    taskType:'imageInference',taskUUID:randomUUID(),model:FAST_MODEL,
    positivePrompt:((reference?'Match the exact previously established monster identity; change only pose, location and action. ':'')+
      prompt).replace(/\s+/g,' ').trim().slice(0,2900),
    width:IMAGE_WIDTH,height:IMAGE_HEIGHT,steps:4,
    ...(reference?{inputs:{seedImage:reference},strength:0.72}:{}),
    ...(Number.isInteger(seed)&&seed>0&&seed<=4294967295?{seed}:{}),
    numberResults:1,outputType:'base64Data',outputFormat:'JPG',outputQuality:95,includeCost:true
  };
  let packet;
  try{packet=await runwareTask(task,30_000)}
  catch(error){
    // If Runware rejects a scene as sensitive, make ONE new request with an
    // explicitly non-sexual composition based on the same place and cast.
    // Never repeat the rejected prompt or switch providers to evade filtering.
    const safe=String(options?.safeFallbackPrompt||'').trim();
    if(error?.code!=='content_filtered'||safe.length<80||safe.length>2900)throw error;
    if(fastLife)allowance=await reserveLifeImage(req);
    const retry={...task,taskUUID:randomUUID(),positivePrompt:safe};
    packet=await runwareTask(retry,30_000);
    console.info('NightFall non-explicit scene fallback completed');
  }
  const picture=packet.data?.find?.(x=>x?.taskType==='imageInference');
  const encoded=picture?.imageBase64Data;
  if(picture?.NSFWContent===true)
    throw Object.assign(Error('The provider filtered this scene artwork.'),{status:422,code:'content_filtered'});
  if(typeof encoded!=='string'||encoded.length<100||encoded.length>5_500_000||!/^[A-Za-z0-9+/=]+$/.test(encoded))
    throw Object.assign(Error('Runware returned no usable image.'),{status:502,code:'provider_unavailable'});
  const elapsed=Date.now()-started;
  const out={kind:'final',image:'data:image/jpeg;base64,'+encoded,
    engine:FAST_MODEL,generationMs:elapsed,firstPreviewMs:elapsed,
    billingMode:fastLife?'openai-capped':'prepaid-runware',...(allowance?{budget:{...allowance,provider:'runware'}}:{}),providerCostUSD:Number.isFinite(Number(picture.cost))?Number(picture.cost):null};
  await onImage(out);
  lastProviderStatus={state:'completed',model:FAST_MODEL,generationMs:elapsed};
  console.info('NightFall prepaid artwork timing',{model:FAST_MODEL,totalMs:elapsed,
    providerCostUSD:out.providerCostUSD});
  return {generationMs:elapsed,firstPreviewMs:elapsed};
}
export async function generatePremiumImage(prompt,req,_client,options={}){
  let final=null;
  await streamPremiumImage(prompt,req,part=>{if(part.kind==='final')final=part;},options);
  if(!final)throw Object.assign(Error('Runware did not return a final image.'),{status:502});
  return {image:final.image,engine:final.engine,generateMs:final.generationMs,
    imageSize:isLifeStory(req)&&!fastLifeMode()?'768x1152':IMAGE_WIDTH+'x'+IMAGE_HEIGHT,
    billingMode:isLifeStory(req)?'openai-capped':'prepaid-runware',budget:final.budget||null,
    providerCostUSD:final.providerCostUSD??null};
}
