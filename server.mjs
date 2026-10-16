import express from "express";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const indexPath = path.join(__dirname, "index.html");

// Android app hosts its own offline UI on a secure virtual origin. Permit only that origin
// for API calls. The API key stays on this Node server, never inside the APK.
app.use('/api', (req,res,next) => {
 const origin=req.headers.origin;
 if(origin==='https://appassets.androidplatform.net'){
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
 }
 if(req.method==='OPTIONS')return res.sendStatus(204);
 next();
});
app.use(express.json({ limit: "48kb" }));
// Serve static files from the directory containing server.mjs, not from
// whichever working directory Render happens to use.
app.use(express.static(__dirname));
app.get("/", (_req, res) => res.sendFile(indexPath));

// Keep the site online even if API billing/key setup is incomplete.
const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
// Public, no-cost readiness check for the Android WebView and Render deployment.
app.get('/api/image-status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    service: 'The Last Signal',
    online: true,
    version: '2.6.1-webview-connection',
    storyGenerationRoute: true,
    sceneImageRoute: true,
    studioImageRoute: true,
    imageApiConfigured: Boolean(client)
  });
});

function requireAI(res) {
  if (!client) {
    res.status(503).json({ error: "AI features are not configured yet. Add OPENAI_API_KEY in Render Environment settings." });
    return false;
  }
  return true;
}

// The public update feed is informational. APK downloads remain on an HTTPS release host.
// Configure TLS_UPDATE_APK_URL, TLS_UPDATE_APK_SHA256, TLS_UPDATE_VERSION_CODE,
// and TLS_UPDATE_VERSION_NAME in Render after publishing a signed APK.
app.get('/api/app-update', (_req,res) => {
 const apkUrl=process.env.TLS_UPDATE_APK_URL||'';
 const sha256=process.env.TLS_UPDATE_APK_SHA256||'';
 const code=Number(process.env.TLS_UPDATE_VERSION_CODE||0);
 const name=process.env.TLS_UPDATE_VERSION_NAME||'';
 if (!/^https:\/\/[^\s]+$/i.test(apkUrl) || !/^[a-f0-9]{64}$/i.test(sha256) ||
     !Number.isSafeInteger(code) || code<1 || !/^\d+\.\d+(?:\.\d+)?$/.test(name)) {
  return res.status(503).json({error:'No signed Android update has been published yet.'});
 }
 res.setHeader('Cache-Control','no-store');
 res.json({packageName:'com.lastsignal.story',versionCode:code,versionName:name,
  apkUrl,sha256:sha256.toLowerCase(),notes:String(process.env.TLS_UPDATE_NOTES||'App improvements and bug fixes').slice(0,800)});
});

app.post("/api/dialogue", async (req,res) => {
 if(!requireAI(res))return;
 try{
  const {story,genre,hero,scene,speaker,dialogue,narrative,message,history,inventory,relationships,audience}=req.body||{};
  if(typeof message!=="string"||!message.trim()||message.length>900)return res.status(400).json({error:"Message must be 1–900 characters."});
  const age=Number(audience?.age),teen=!(Number.isInteger(age)&&age>=18&&age<=100);
  const mature=!teen&&audience?.mature===true;
  const audienceGuide=teen?'Keep language and subject matter suitable for users under 18, with no sexual content or graphic violence.':mature?'Adult themes and serious romance are permitted, but no explicit sexual content or extreme gore.':'Keep content non-explicit and broadly suitable.';
  const prompt={story:String(story||"").slice(0,130),genre:String(genre||"").slice(0,100),hero:String(hero||"").slice(0,120),scene:String(scene||"").slice(0,85),currentSpeaker:String(speaker||"").slice(0,110),previousDialogue:String(dialogue||"").slice(0,800),narrative:String(narrative||"").slice(0,1400),playerMessage:message.trim(),recentEvents:Array.isArray(history)?history.slice(0,12).map(x=>String(x).slice(0,180)):[],inventory:Array.isArray(inventory)?inventory.slice(0,35):[],relationships:Array.isArray(relationships)?relationships.slice(0,12):[]};
  const response=await client.responses.create({
   model:process.env.OPENAI_STORY_MODEL||"gpt-4.1-mini",
   instructions:'You are roleplaying an ORIGINAL fictional character in an anime interactive story. Stay consistent with their personality and the current setting. Respond directly to the player message as that character in 1–4 natural sentences. Remember preceding important story events, owned items and promises. Do not invent events as already true when they are not in the history. Return a JSON object with exactly speaker (string), reply (string), and memory (string, optional concise consequential fact). Follow this audience guidance: '+audienceGuide,
   input:'Respond with valid JSON only. Conversation context JSON: '+JSON.stringify(prompt),
   text:{format:{type:'json_object'}}
  });
  const output=JSON.parse(response.output_text);
  if(!output.reply||typeof output.reply!=="string")throw Error('Dialogue model returned no reply');
  res.json({speaker:String(output.speaker||speaker||"Character").slice(0,55),reply:output.reply.slice(0,900),memory:typeof output.memory==='string'?output.memory.slice(0,130):''});
 }catch(e){console.error('Dialogue generation error:',e.message);res.status(502).json({error:'Character conversation unavailable. Check server configuration and API usage.'});}
});

app.post("/api/story", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { story, genre, hero, scene, current, history, inventory, power, focus, availableScenes, audience, recentDecisions } = req.body || {};
    const allowed=(Array.isArray(availableScenes)?availableScenes:[]).filter(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(id)).slice(0,50);
    const age=Number(audience?.age),teen=!(Number.isInteger(age)&&age>=18&&age<=100);
    const mature=!teen&&audience?.mature===true;
    const audienceGuide=teen?'Write age-appropriate scenes without sexual content or graphic violence.':mature?'Serious horror, adult romantic tension and some violence are acceptable; avoid explicit sex or extreme gore.':'Keep scenes non-explicit and broadly suitable.';
    const response = await client.responses.create({
      model: process.env.OPENAI_STORY_MODEL || "gpt-4.1-mini",
      instructions: `Write a coherent ORIGINAL anime interactive story beat for ${String(story||'').slice(0,130)} (${String(genre||'').slice(0,90)}), starring ${String(hero||'').slice(0,90)}. Always respect the supplied current scene, inventory, latest choices, their consequences, and established facts. ${audienceGuide} Return valid JSON with keys speaker (string), line (short dialogue), narrative (3–5 sentences that follow from the player's actual choice), choices (array of 2–4 objects with label and next). Allowed next IDs: ${allowed.join(', ')||String(scene||'start')}. Every choice must be visibly grounded in a SPECIFIC object, character, immediate danger, spoken question or location in the supplied current scene. Each choice should offer a distinct practical approach and a believable consequence. Do NOT invent unrecognized next IDs; the app will discard them.`,
      input: "Return a valid JSON object only. Context JSON: " + JSON.stringify({scene:String(scene||'').slice(0,90),current,recentHistory:(history||[]).slice(0,12),recentDecisions:(recentDecisions||[]).slice(-6),inventory,power,focus}),
      text: { format: { type: "json_object" } }
    });
    const result=JSON.parse(response.output_text);
    if(!result||typeof result!=='object')throw Error('No story object in response');
    const choices=Array.isArray(result.choices)?result.choices.filter(x=>x&&typeof x.label==='string'&&allowed.includes(x.next)).slice(0,4):[];
    res.json({speaker:String(result.speaker||current?.speaker||'Narrator').slice(0,80),line:String(result.line||'').slice(0,400),narrative:String(result.narrative||'').slice(0,1800),choices});
  } catch (e) {
    console.error("Story generation error:", e.message);
    res.status(500).json({ error: "Story generation failed. Check the server API key." });
  }
});

app.post("/api/scene-image", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { story, genre, hero, mood, label, title, speaker, line, narrative, scene, beat, visualDirection } = req.body;
    const prompt = `Create one polished cinematic anime illustration for an interactive story game. It must depict this exact moment, not a generic poster. Story world: ${story} (${genre}). Main character: ${hero}. Scene heading: ${title}. Location/time label: ${label}. Character speaking: ${speaker}. Dialogue: ${line}. Scene description: ${narrative}. Scene ID: ${scene}. Story beat number: ${beat}. Mood and visual direction: ${mood}. Additional direction: ${visualDirection || "Create a fresh visual composition that precisely matches this moment."} This image must visibly differ from generic mood art: show the specific location and action described, with a distinct camera angle, character pose, facial expression, weather and lighting appropriate to this beat. Keep the main character design coherent across the story, but change the setting and composition whenever the location or action changes. Compose as a cinematic portrait 2:3 story background optimized for a phone screen, detailed expressive anime characters, strong environmental storytelling, coherent perspective, no text, no captions, no logos, no panels or collage.`;
    const result = await client.images.generate({ model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1", prompt, size: "1024x1536", quality: "medium" });
    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) throw new Error("Image service returned no image data");
    res.json({ image: `data:image/png;base64,${encoded}` });
  } catch (e) {
    console.error("Scene image generation error:", e.message);
    const code = e?.status || 502;
    res.status(code >= 400 && code < 600 ? code : 502).json({ error: "AI scene image generation failed: " + String(e.message || "unknown error").replace(/sk-(?:proj-)?[A-Za-z0-9_-]+/g,"[REDACTED]").slice(0,350) });
  }
});

// v2.6 Image Studio: requested art styles and explicit scene context.
// This is an ONLINE image provider route; it does not pretend to be on-device diffusion.
app.post('/api/studio-image', async (req,res)=>{
 if(!requireAI(res))return;
 const {prompt,style,shot,mature,age,characterLock,hero}=req.body||{};
 const description=typeof prompt==='string'?prompt.trim():'';
 if(description.length<5||description.length>1500)return res.status(400).json({error:'Describe your picture in 5–1500 characters.'});
 const availableStyles=new Set(['anime','semi-realistic','realistic','fantasy','cinematic','comic','watercolor']);
 const availableShots=new Set(['portrait','full-body','close-up','scene','duo']);
 const kind=availableStyles.has(style)?style:'anime',angle=availableShots.has(shot)?shot:'scene';
 const ageNum=Number(age);
 const adult=Number.isInteger(ageNum)&&ageNum>=18&&ageNum<=100;
 const matureOn=mature===true&&adult;
 if(mature===true&&!adult)return res.status(403).json({error:'Adult image preferences require a clearly adult profile.'});
 // These checks are deliberately contextual reminders, not a claim that word blocking
 // alone guarantees age safety. The model also receives a clear adult-only instruction.
 if(matureOn&&/\b(child|children|kid|kids|minor|underage|teen|teenager|schoolgirl|schoolboy|preteen|little girl|little boy|young-looking)\b/i.test(description))
   return res.status(400).json({error:'Mature imagery cannot include minors or age-ambiguous characters.'});
 try{
  const instructions=`Illustrate an original character and scene for a visual novel game in ${kind} art style. Camera framing: ${angle}. Depict concrete details from this prompt faithfully, with expressive lighting and atmosphere, clean composition and no visible text or watermark. All characters in adult-themed requests must be unmistakably adult (18+). ${matureOn?'Nonsexual artistic nudity of clearly adult characters may be included where permitted by the image provider; do not depict sexual acts, sexualized minors or uncertain ages.':'Use nonsexual, clothed, generally safe visual presentation.'} ${characterLock?'Keep the appearance and costume details of the named character consistent between scenes. Main character: '+String(hero||'').slice(0,100)+'.':''} Player prompt: ${description}`;
  const generated=await client.images.generate({model:process.env.OPENAI_IMAGE_MODEL||'gpt-image-1',prompt:instructions,size:'1024x1536',quality:'medium'});
  const bytes=generated.data?.[0]?.b64_json;
  if(!bytes)throw Error('Provider returned no image data');
  res.json({image:'data:image/png;base64,'+bytes,engine:'online',style:kind});
 }catch(e){console.error('Image Studio:',e.message);res.status(e?.status>=400&&e?.status<600?e.status:502).json({error:'Image service unavailable: '+String(e.message||'Unknown error').slice(0,170)});}
});

app.post("/api/voice", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { text, voice = "marin", mood = "natural", speed = 1 } = req.body || {};
    if (typeof text !== "string" || !text.trim() || text.length > 4096) return res.status(400).json({ error: "Text must be between 1 and 4096 characters." });
    const allowedVoices = new Set(["alloy", "ash", "ballad", "coral", "echo", "fable", "onyx", "nova", "sage", "shimmer", "verse", "marin", "cedar"]);
    const chosenVoice = allowedVoices.has(voice) ? voice : "marin";
    const chosenSpeed = Math.max(0.75, Math.min(1.2, Number(speed) || 1));
    const instructions = `Speak as an expressive voice actor for an anime visual novel. Emotional direction: ${String(mood).slice(0, 80)}. Use natural conversational rhythm, varied intonation, clear diction, subtle emotion, and pauses where punctuation suggests them. Avoid robotic or exaggerated delivery. This is AI-generated speech.`;
    const audio = await client.audio.speech.create({ model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts", voice: chosenVoice, input: text.trim(), instructions, speed: chosenSpeed, response_format: "mp3" });
    const bytes = Buffer.from(await audio.arrayBuffer());
    res.json({ audio: bytes.toString("base64"), mimeType: "audio/mpeg", voice: chosenVoice });
  } catch (e) {
    console.error("Voice generation error:", e.message);
    res.status(502).json({ error: "AI voice generation failed. Check the server API key and audio API access." });
  }
});

app.post("/api/create-story", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { idea, genre = "Anime adventure", hero = "A new protagonist", mood = "cinematic", playerPreferences = {} } = req.body || {};
    if (typeof idea !== "string" || idea.trim().length < 12 || idea.length > 1800) return res.status(400).json({ error: "Describe your story in 12 to 1800 characters." });
    // Age supplied by client is self-reported, not verified. Enforce the stricter
    // content preference when a profile says under 18 or has no exact age.
    const rawAge=Number(playerPreferences?.age);
    const age=Number.isInteger(rawAge)&&rawAge>=1&&rawAge<=100?rawAge:null;
    const mature=age!==null&&age>=18&&playerPreferences?.mature===true;
    const safePreferences={...((playerPreferences&&typeof playerPreferences==='object'&&!Array.isArray(playerPreferences))?playerPreferences:{}),age,mature};
    const audience=mature?'An adult profile requests mature, non-explicit story themes; follow all model safety rules.':'Keep the story age-appropriate for teens, without explicit sexual content or graphic gore.';
    const response = await client.responses.create({
      model: process.env.OPENAI_STORY_MODEL || "gpt-4.1-mini",
      instructions: `Create an original playable anime visual-novel story based on the player's idea. Return a valid JSON object only with keys: title, genre, tone (one of survival, cyber, fantasy, romance, detective, space), desc, hero, stats (two short strings), start (must be start), scenes (object). Include exactly 6 concise scenes with IDs start, clue, ally, danger, truth, ending where possible. Each scene must have label, speaker, title, line (one spoken line), text (2 vivid sentences), mood, and choices (3 choices, each an array [short tag, player-facing choice, nextSceneId]). Every choice target must exist in scenes. Include meaningful consequences and varied moods/locations. No graphic violence, no existing copyrighted characters or franchises. The tone should match the idea. ${audience}`,
      input: "Return a valid JSON object only. Input JSON: " + JSON.stringify({ idea: idea.trim(), genre, hero, mood, playerPreferences:safePreferences }),
      text: { format: { type: "json_object" } }
    });
    const story = JSON.parse(response.output_text);
    if (!story.title || !story.scenes || !story.scenes.start) throw new Error("Generated story missing required fields");
    story.id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    story.tags = ["Your story", "AI generated"];
    res.json(story);
  } catch (e) {
    console.error("Custom story generation error:", e.message);
    res.status(502).json({ error: "AI generation failed: "+String(e.message||"Unknown error").slice(0,220) });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`The Last Signal at http://localhost:${port}; serving ${indexPath}`));
