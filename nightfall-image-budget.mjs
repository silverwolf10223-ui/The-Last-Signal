/* NightFall server-only image gateway. Never embed keys in the Android APK.
 * A Redis atomic reservation is required before every OpenAI image attempt.
 * The allowance is a conservative request reservation cap, not a substitute
 * for the provider's billing dashboard or account-level spending limits.
 */
import { timingSafeEqual } from 'node:crypto';

const LIMIT_CENTS = 1000;
const RESERVE_CENTS = 2;
const MODEL = 'gpt-image-2';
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
  return Boolean(process.env.OPENAI_API_KEY && process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN &&
    (process.env.TLS_IMAGE_ACCESS_CODE || '').length >= 16);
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
