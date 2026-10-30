/* The Last Signal v6.3 image gateway.
 * All paid routes share this durable, atomic monthly image allowance.
 * No unmetered fallback provider. Render disks are not used for accounting.
 */
import { timingSafeEqual } from 'node:crypto';

export const IMAGE_MODEL = 'gemini-nano-banana-2.1';
export const IMAGE_LIMIT_CENTS = 1000;
// Conservative per-attempt reservation: 1K image $0.0336 at 2026-10-23
// plus prompt / thinking / price fluctuation headroom. No refunds on failures.
export const IMAGE_RESERVATION_CENTS = 8;
const STALE_KEY_SECONDS = 120 * 24 * 60 * 60;
const SCRIPT = `
local spent = tonumber(redis.call('GET', KEYS[1]) or '0')
local reserve = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
if spent + reserve > limit then return -1 end
local rate = tonumber(redis.call('GET', KEYS[2]) or '0')
if rate >= 5 then return -2 end
local newRate = redis.call('INCR', KEYS[2])
if newRate == 1 then redis.call('EXPIRE', KEYS[2], 60) end
local total = redis.call('INCRBY', KEYS[1], reserve)
if spent == 0 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3])) end
return total
`;

export class ImageGatewayError extends Error {
 constructor(message, status = 503) { super(message); this.name = 'ImageGatewayError'; this.status = status; }
}
export const imageReady = () => Boolean(
 process.env.GEMINI_API_KEY &&
 process.env.UPSTASH_REDIS_REST_URL &&
 process.env.UPSTASH_REDIS_REST_TOKEN &&
 (process.env.TLS_IMAGE_ACCESS_CODE || '').length >= 16
);
const month = () => new Date().toISOString().slice(0, 7);
const monthKey = () => `tls63:image:reserved:${month()}`;
const numeric = x => Number.isFinite(Number(x)) ? Number(x) : 0;

function redisUrl() {
 const url = new URL(process.env.UPSTASH_REDIS_REST_URL || 'https://missing.invalid');
 if(url.protocol !== 'https:' || url.username || url.password) throw new ImageGatewayError('Image budget database URL is invalid.');
 return url;
}
async function redis(command) {
 const response = await fetch(redisUrl(), {
  method: 'POST',
  headers: {'Authorization': `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, 'Content-Type': 'application/json'},
  body: JSON.stringify(command),
  signal: AbortSignal.timeout(12000)
 });
 if(!response.ok) throw new Error(`Image budget database returned ${response.status}`);
 const data = await response.json();
 if(data.error) throw new Error('Image budget database rejected its command');
 return data.result;
}
function details(spent) {
 const used = Math.max(0, numeric(spent));
 return {
  month: month(), currency: 'USD', limitCents: IMAGE_LIMIT_CENTS,
  reservedCents: used, remainingCents: Math.max(0, IMAGE_LIMIT_CENTS - used),
  reservationPerImageCents: IMAGE_RESERVATION_CENTS,
  availableRequests: Math.max(0, Math.floor((IMAGE_LIMIT_CENTS - used) / IMAGE_RESERVATION_CENTS)),
  note: 'A conservative reservation allowance, not a live provider-billing balance.'
 };
}
export function requireImageAccess(req, res) {
 if(!imageReady()) { res.status(503).json({error:'Premium images not configured. The game can still use bundled offline paintings.'}); return false; }
 const expected = Buffer.from(process.env.TLS_IMAGE_ACCESS_CODE, 'utf8');
 const provided = Buffer.from(String(req.headers['x-tls-image-code'] || ''), 'utf8');
 if(expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
  res.status(401).json({error:'Image access code needed. Enter your code in Scene Artwork Studio.'}); return false;
 }
 return true;
}
export async function getImageBudget() {
 if(!imageReady()) throw new ImageGatewayError('Premium images are not configured.');
 try { return details(await redis(['GET', monthKey()])); }
 catch(_) { throw new ImageGatewayError('Image budget database unavailable. No paid request was made.'); }
}
async function reserveImage(remoteAddress='unknown') {
 // The rate key is only used to prevent accidental bursts. The monthly key
 // is shared across ALL routes and server instances, and EVAL is atomic.
 const rateKey = `tls63:image:rate:${month()}:${String(remoteAddress).slice(0,150)}`;
 let result;
 try { result = await redis(['EVAL', SCRIPT, 2, monthKey(), rateKey,
  IMAGE_RESERVATION_CENTS, IMAGE_LIMIT_CENTS, STALE_KEY_SECONDS]); }
 catch(_) { throw new ImageGatewayError('Image budget check failed. No paid request was made.'); }
 if(numeric(result) === -1) throw new ImageGatewayError('The $10 monthly image allowance is reached. Offline paintings remain available.',429);
 if(numeric(result) === -2) throw new ImageGatewayError('Too many images at once. Try again in one minute.',429);
 if(!Number.isInteger(Number(result)) || numeric(result) < IMAGE_RESERVATION_CENTS)
  throw new ImageGatewayError('Image budget verification failed. No paid request was made.');
 return details(result);
}
function imageFromInteraction(payload) {
 const interaction = payload?.interaction || payload;
 const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
 for(const step of steps) {
  if(step.type !== 'model_output' || !Array.isArray(step.content)) continue;
  for(const block of step.content) {
   if(block.type === 'image' && typeof block.data === 'string' && block.data.length > 100) {
    const mime = ['image/png','image/jpeg','image/webp'].includes(block.mime_type) ? block.mime_type : 'image/png';
    if(!/^[A-Za-z0-9+/=]+$/.test(block.data)) throw new Error('Provider returned invalid image data');
    return `data:${mime};base64,${block.data}`;
   }
  }
 }
 throw new Error('Image provider returned no image.');
}
export async function generatePremiumImage(prompt, req) {
 if(typeof prompt !== 'string' || !prompt.trim() || prompt.length > 5500) throw new ImageGatewayError('Scene description is invalid.',400);
 const budget = await reserveImage(req.ip || req.socket?.remoteAddress);
 let response, body;
 try {
  response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
   method: 'POST',
   headers: {'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type':'application/json'},
   body: JSON.stringify({
    model: IMAGE_MODEL,
    input: [{type:'text',text:prompt}],
    response_format: {type:'image', mime_type:'image/jpeg', aspect_ratio:'2:3', image_size:'1K'}
   }),
   signal: AbortSignal.timeout(90000)
  });
  body = await response.json();
 } catch(_) { throw new ImageGatewayError('Image service timed out or is unavailable. Your offline art still works.',502); }
 if(!response.ok) {
  console.error('Premium image provider HTTP',response.status, String(body?.error?.status||''));
  throw new ImageGatewayError('Premium image provider declined the request. Check the Gemini key, billing and Render logs.',502);
 }
 try { return { image:imageFromInteraction(body), engine:'gemini-nano-banana-2.1',budget }; }
 catch(_) { throw new ImageGatewayError('Provider returned no usable image. Your offline art still works.',502); }
}
