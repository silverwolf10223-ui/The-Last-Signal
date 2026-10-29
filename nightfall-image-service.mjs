// NightFall's opt-in, separately budgeted scene-art endpoint.
// No image is generated unless durable quota accounting and a dedicated API key work.
import { timingSafeEqual } from 'node:crypto';

const MONTHLY_CENTS = 1000;
// Conservative reservation for GPT Image 2 medium portrait (~4.1 cents before
// text input). 6 cents per attempt allows 166 attempts within the $10 ceiling.
const RESERVED_CENTS_PER_IMAGE = 6;
const MODEL = 'gpt-image-2';
const SIZE = '1024x1536';
const QUALITY = 'medium';

// One atomic Redis operation prevents two concurrent requests from both passing
// the remaining-budget check. A failed provider call is conservatively not refunded.
const RESERVE_SCRIPT = [
  "local used = tonumber(redis.call('GET', KEYS[1]) or '0')",
  "local cost = tonumber(ARGV[1])",
  "local ceiling = tonumber(ARGV[2])",
  'if used + cost > ceiling then return {0, used} end',
  "local next = redis.call('INCRBY', KEYS[1], cost)",
  "redis.call('EXPIREAT', KEYS[1], tonumber(ARGV[3]))",
  'return {1, next}',
].join('\n');

function nowMonth() {
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const expires = Math.floor(Date.UTC(y, m, 1) / 1000) + 31 * 24 * 3600;
  return { month, key: `nightfall:scene-image-budget:${month}`, expires };
}

function settings() {
  const code = process.env.NIGHTFALL_IMAGE_ACCESS_CODE || '';
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL || '';
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  // Reuse the already-configured story API key when no separate image key exists.
  // Budget accounting and a private access code are still mandatory.
  const apiKey = process.env.NIGHTFALL_OPENAI_API_KEY || process.env.OPENAI_API_KEY || '';
  if (code.length < 16 || !redisToken || !apiKey) return null;
  try {
    const u = new URL(redisUrl);
    if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash) return null;
    return { code, redisUrl: u.toString().replace(/\/$/, ''), redisToken, apiKey };
  } catch { return null; }
}

function accessAllowed(req, code) {
  const given = req.get('x-tls-image-code') || '';
  if (given.length !== code.length) return false;
  const a = Buffer.from(given, 'utf8');
  const b = Buffer.from(code, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

async function redisCommand(c, args) {
  const response = await fetch(c.redisUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.redisToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Budget store HTTP ${response.status}`);
  const data = await response.json();
  if (data.error) throw new Error('Budget store rejected command');
  if (!Object.hasOwn(data, 'result')) throw new Error('Budget store response missing');
  return data.result;
}

async function readUsage(c, key) {
  const value = await redisCommand(c, ['GET', key]);
  const cents = Number(value || 0);
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > MONTHLY_CENTS) throw new Error('Invalid budget balance');
  return cents;
}

async function reserve(c, key, expires) {
  const result = await redisCommand(c, ['EVAL', RESERVE_SCRIPT, '1', key,
    String(RESERVED_CENTS_PER_IMAGE), String(MONTHLY_CENTS), String(expires)]);
  if (!Array.isArray(result) || result.length < 2) throw new Error('Invalid reservation response');
  const allowed = Number(result[0]) === 1;
  const used = Number(result[1]);
  if (![0, 1].includes(Number(result[0])) || !Number.isSafeInteger(used) || used < 0 || used > MONTHLY_CENTS)
    throw new Error('Invalid reservation totals');
  return { allowed, used };
}

const clean = (value, length) => String(value ?? '').trim().slice(0, length);

export function installNightfallImageService(app, makeImageClient) {
  function authorize(req, res) {
    const config = settings();
    if (!config) {
      res.status(503).json({ error: 'NightFall image budget is not configured. Bundled art remains available.' });
      return null;
    }
    if (!accessAllowed(req, config.code)) {
      res.status(403).json({ error: 'The NightFall picture access code is missing or incorrect.' });
      return null;
    }
    return config;
  }

  app.get('/api/nightfall-image-budget', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const config = authorize(req, res); if (!config) return;
    const { month, key } = nowMonth();
    try {
      const used = await readUsage(config, key);
      res.json({ month, limitCents: MONTHLY_CENTS, reservedCents: used,
        remainingImages: Math.floor((MONTHLY_CENTS - used) / RESERVED_CENTS_PER_IMAGE),
        model: MODEL, quality: QUALITY });
    } catch (error) {
      console.error('NightFall budget lookup:', error.message);
      res.status(503).json({ error: 'Image allowance unavailable. Generation is safely disabled.' });
    }
  });

  app.post('/api/nightfall-scene-image', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const config = authorize(req, res); if (!config) return;
    const body = req.body || {};
    const scene = clean(body.scene, 90);
    const story = clean(body.story, 120);
    const title = clean(body.title, 150);
    const narrative = clean(body.narrative, 1800);
    if (!/^[A-Za-z0-9_-]{1,90}$/.test(scene) || !story || !title || narrative.length < 15)
      return res.status(400).json({ error: 'A valid, detailed story scene is required.' });
    const { month, key, expires } = nowMonth();
    let usage;
    try { usage = await reserve(config, key, expires); }
    catch (error) {
      console.error('NightFall quota reservation:', error.message);
      return res.status(503).json({ error: 'Image allowance unavailable. Generation is safely disabled.' });
    }
    if (!usage.allowed) return res.status(429).json({
      error: 'The $10 monthly NightFall picture allowance has been reached. Saved and bundled pictures still work.',
      month, remainingImages: 0,
    });
    const age = Number(body.audience?.age);
    const audience = Number.isInteger(age) && age > 0 && age < 18
      ? 'Keep imagery suitable for a minor: no sexual content, nudity, or graphic violence.'
      : 'Keep imagery non-explicit, with no sexual content or graphic gore.';
    const prompt = [
      'Make one coherent, polished cinematic anime painting for a MOBILE visual novel.',
      'Depict THIS exact story moment rather than a genre backdrop or a cover.',
      `World: ${story}; Genre: ${clean(body.genre, 70)}; Protagonist: ${clean(body.hero, 160)}.`,
      `Scene: ${scene}; Title: ${title}; Place/time: ${clean(body.label, 170)}.`,
      `Speaking: ${clean(body.speaker, 90)}; Dialogue: ${clean(body.line, 260)}.`,
      `What happens: ${narrative}`,
      `Visual direction: ${clean(body.visualDirection, 600)}; Mood: ${clean(body.mood, 70)}.`,
      'Show actual characters, action, props, weather and setting from the described scene.',
      'Preserve recurring protagonist appearance, facial features, hair and costume from the story, but change the environment, pose and framing as the scene changes.',
      'Make the mood legible at phone size. Strong anime silhouettes and expressions are more important than photorealism or excessive microdetail.',
      'Portrait 2:3 composition. Expressive detailed anime characters, clean perspective, realistic lighting.',
      'No typography, subtitles, logos, panels, collage or watermarks.', audience,
    ].join(' ');
    try {
      const openai = makeImageClient(config.apiKey);
      const result = await openai.images.generate({ model: MODEL, size: SIZE, quality: QUALITY, prompt });
      const encoded = result.data?.[0]?.b64_json;
      if (!encoded) throw new Error('Provider returned no image bytes');
      res.json({ image: `data:image/png;base64,${encoded}`, month,
        remainingImages: Math.floor((MONTHLY_CENTS - usage.used) / RESERVED_CENTS_PER_IMAGE),
        reservationCents: RESERVED_CENTS_PER_IMAGE });
    } catch (error) {
      console.error('NightFall scene illustration:', error.message);
      // Keep reservations after an ambiguous provider failure: the provider may have billed it.
      res.status(502).json({ error: 'New illustration unavailable. Using the existing scene artwork.' });
    }
  });
}
