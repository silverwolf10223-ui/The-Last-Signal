import express from "express";
import OpenAI from "openai";
import path from "node:path";
import fs from "node:fs";
import { installWebPublisher } from "./web-publisher.mjs";
import {installLargeWebPublisher,hydrateLargeWebAssets} from "./large-web-publisher.mjs";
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
 }
 if(req.method==='OPTIONS')return res.sendStatus(204);
 next();
});
app.use(express.json({ limit: "17mb" }));
// Serve static files from the directory containing server.mjs, not from
// whichever working directory Render happens to use.
// Mount validated artwork updates ahead of bundled game assets.
const largePublishedAssets = await hydrateLargeWebAssets(__dirname);
if (largePublishedAssets) app.use(express.static(largePublishedAssets));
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
    version: '3.1.0-web-updates',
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
app.get('/api/app-update', (req,res) => {
 // GitHub Actions publishes both the signed APK and verified manifest to releases/.
 // APK is served from our own Render URL; no private GitHub artifact token is required.
 try {
   const manifestPath=path.join(__dirname,'releases','latest.json');
   const m=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
   const filename=String(m.apkFile||'');
   if(!/^the-last-signal-[0-9]+\.[0-9]+\.[0-9]+\.apk$/.test(filename))throw Error('Invalid release filename');
   if(!fs.existsSync(path.join(__dirname,'releases',filename)))throw Error('APK file is missing');
   if(!Number.isSafeInteger(m.versionCode)||m.versionCode<1||!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(m.versionName)||!/^[a-f0-9]{64}$/.test(m.sha256))throw Error('Invalid release metadata');
   const host=process.env.TLS_PUBLIC_BASE_URL || 'https://the-last-signal-1.onrender.com';
   const base=new URL(host);
   if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)throw Error('Invalid public host');
   res.setHeader('Cache-Control','no-store');
   return res.json({packageName:'com.lastsignal.story',versionCode:m.versionCode,versionName:m.versionName,apkUrl:new URL('/releases/'+filename,base).toString(),sha256:m.sha256,notes:String(m.notes||'Live scenery, integrated local conversation, and improved backgrounds').slice(0,800)});
 }catch(error){
   // Backward-compatible manual publishing when no release manifest exists.
   const apkUrl=process.env.TLS_UPDATE_APK_URL||'';
   const sha256=process.env.TLS_UPDATE_APK_SHA256||'';
   const code=Number(process.env.TLS_UPDATE_VERSION_CODE||0);
   const name=process.env.TLS_UPDATE_VERSION_NAME||'';
   if(!/^https:\/\/[^\s]+$/i.test(apkUrl)||!/^[a-f0-9]{64}$/i.test(sha256)||!Number.isSafeInteger(code)||code<1||!/^\d+\.\d+(?:\.\d+)?$/.test(name))return res.status(503).json({error:'No signed Android update has been published yet.'});
   res.setHeader('Cache-Control','no-store');
   return res.json({packageName:'com.lastsignal.story',versionCode:code,versionName:name,apkUrl,sha256:sha256.toLowerCase(),notes:String(process.env.TLS_UPDATE_NOTES||'App improvements and bug fixes').slice(0,800)});
 }
});

// Built-in Conversation Generator: dialogue is generated on the same trusted server
// used by story mode. Secrets stay in the server environment, never in the APK.
app.post('/api/conversation-generator', async(req,res)=>{
 if(!requireAI(res))return;
 try{
  const body=req.body||{};
  const message=typeof body.message==='string'?body.message.trim():'';
  if(!message||message.length>900)return res.status(400).json({error:'Message must contain 1–900 characters.'});
  const original=body.character&&typeof body.character==='object'&&!Array.isArray(body.character)?body.character:{};
  const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
  const name=clean(original.name,70)||'Original character';
  const character={name,genre:clean(original.genre,80),personality:clean(original.personality,240),relationship:clean(original.relationship,90),setting:clean(original.setting,500)};
  const history=Array.isArray(body.history)?body.history.slice(-18).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.text==='string').map(x=>({role:x.role,text:x.text.slice(0,900)})):[];
  const source=body.storyContext&&typeof body.storyContext==='object'&&!Array.isArray(body.storyContext)?body.storyContext:null;
  const storyContext=source?{title:clean(source.title,130),genre:clean(source.genre,70),hero:clean(source.hero,90),scene:clean(source.scene,100),speaker:clean(source.speaker,70),narrative:clean(source.narrative,1000),lastLine:clean(source.lastLine,300),recentEvents:Array.isArray(source.recentEvents)?source.recentEvents.slice(-8).map(x=>clean(x,180)):[],inventory:Array.isArray(source.inventory)?source.inventory.slice(-15).map(x=>clean(typeof x==='string'?x:JSON.stringify(x),120)):[]}:null;
  const age=Number(body.audience?.age),adult=Number.isInteger(age)&&age>=18&&age<=100;
  const mature=adult&&body.audience?.mature===true;
  const guide=!adult?'Keep content suitable for an under-18 audience with no sexual content or graphic violence.':mature?'Adult emotional themes are fine, but exclude explicit sexual content and extreme gore.':'Keep the conversation non-explicit.';
  const output=await client.responses.create({
   model:process.env.OPENAI_STORY_MODEL||'gpt-4.1-mini',
   instructions:'You create emotionally believable ORIGINAL anime character conversations. You speak AS the named character, never as the player. Personality, relationship, scene and supplied established story choices constrain your responses. Do not invent past events or assert new story outcomes. React specifically to the latest player message in 2–6 natural sentences, not generic affirmations. Keep the dialogue coherent and distinct, with subtle character emotion. No copyrighted character impersonation. '+guide+' Return only JSON with reply (string) and suggestedReplies (2–3 short distinct player responses, array of strings).',
   input:'Conversation state JSON: '+JSON.stringify({character,storyContext,history,latestPlayerMessage:message})+'\nOutput valid JSON only.',
   text:{format:{type:'json_object'}}
  });
  const parsed=JSON.parse(output.output_text);
  if(typeof parsed.reply!=='string'||!parsed.reply.trim())throw Error('AI produced an empty reply');
  const suggestedReplies=Array.isArray(parsed.suggestedReplies)?parsed.suggestedReplies.filter(x=>typeof x==='string'&&x.trim()).slice(0,3).map(x=>x.slice(0,130)):[];
  res.setHeader('Cache-Control','no-store');
  res.json({speaker:name,reply:parsed.reply.trim().slice(0,900),suggestedReplies});
 }catch(e){console.error('Conversation studio error:',e.message);res.status(502).json({error:'Conversation generation failed. Check AI server configuration, API access and Render logs.'});}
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
   instructions:'You are roleplaying an ORIGINAL fictional character in an anime interactive story. Stay consistent with their personality and the current setting. Respond directly to the player message as that character in 2–6 natural sentences, with natural tone and memory of actual choices. Remember preceding important story events, owned items and promises. Do not invent events as already true when they are not in the history. Return a JSON object with exactly speaker (string), reply (string), and memory (string, optional concise consequential fact). Follow this audience guidance: '+audienceGuide,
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
    // NightFall Cinema: real user actions create the next scene. Older clients
    // keep the original /api/story behavior below this conditional.
    const freeform=typeof req.body?.action==='string'?req.body.action.trim().slice(0,500):'';
    if(freeform){
      const actionMode=req.body?.actionMode==='Say'?'Say':'Do';
      const director=String(req.body?.direction||'').slice(0,500);
      const memories=Array.isArray(req.body?.recentMemory)?req.body.recentMemory.slice(-10):[];
      const r=req.body?.roll;
      const fate=r&&Number.isInteger(r.die)&&r.die>=1&&r.die<=20
        ?{die:r.die,dc:Math.max(2,Math.min(19,Number(r.dc)||11)),outcome:r.outcome==='success'?'success':'setback'}:null;
      const instructions=[
        'Continue an ORIGINAL illustrated anime RPG called '+String(story||'NightFall').slice(0,130)+' ('+String(genre||'anime').slice(0,90)+').',
        'The main character is '+String(hero||'the player').slice(0,90)+'.',
        'The player specifically chose a '+actionMode+' action.',
        actionMode==='Say'?'Show the player saying the exact submitted words; other characters react to them.':'Make the submitted action happen immediately; describe the visible results.',
        'Create a NEW story beat in the same continuity. NEVER rewrite, repeat or replace the introduction.',
        'NEVER turn the player action into a different decision or skip major events unless explicitly directed.',
        'Keep all names, locations, relationships, wounds, outfits, inventory and history consistent.',
        'Each character has a specific personality, agenda, manner of speaking and emotional state. Let characters disagree and make independent choices. No stiff exposition, generic filler or canned reassurance.',
        'If the player chose Say, include their exact words as a player line and show an in-character reply; never rewrite what the player said.',
        audienceGuide,
        'Respect Director guidance when safe and consistent with prior facts.',
        'If a Fate roll is present, honor its result with a credible success or setback.',
        'Return valid JSON only with keys title, label, speaker, line, narrative, dialogue and choices.',
        'Narrative is 3 to 5 vivid sentences describing what actually happens now, without repeating the setup.',
        'Dialogue is an array of 2 to 4 distinct conversational turns, each shaped {speaker:string,text:string,emotion:string}. Use expressive but believable language, reactions and pauses. Do not reveal results before actions are chosen.',
        'Choices is exactly 4 objects shaped {label:string} with concise distinct, grounded, spoiler-free actions.',
        'Do not include future outcomes or external copyrighted characters.'
      ].join(' ');
      const response=await client.responses.create({
        model:process.env.OPENAI_STORY_MODEL||'gpt-4.1-mini',
        instructions,
        input:'Return a JSON object. Scene context: '+JSON.stringify({
          story:String(story||'').slice(0,130),hero:String(hero||'').slice(0,90),
          current,action:freeform,actionMode,director,memory:memories,
          recentHistory:Array.isArray(history)?history.slice(-12):[],
          recentDecisions:Array.isArray(recentDecisions)?recentDecisions.slice(-8):[],
          inventory,power,focus,fate
        }),
        text:{format:{type:'json_object'}}
      });
      const beat=JSON.parse(response.output_text);
      const narrative=String(beat?.narrative||'').slice(0,1800).trim();
      if(narrative.length<35)throw Error('New story beat was too short');
      const choices=Array.isArray(beat.choices)?beat.choices
        .map(x=>({label:String((typeof x==='string'?x:x?.label)||'').slice(0,150).trim()}))
        .filter(x=>x.label).slice(0,4):[];
      const dialogue=Array.isArray(beat.dialogue)?beat.dialogue
        .filter(d=>d&&typeof d.speaker==='string'&&typeof d.text==='string')
        .slice(0,4).map(d=>({speaker:d.speaker.slice(0,60),text:d.text.slice(0,320),emotion:String(d.emotion||'').slice(0,50)})):[];
      return res.json({
        title:String(beat.title||'Next scene').slice(0,110),
        label:String(beat.label||current?.label||'NEXT SCENE').slice(0,90),
        speaker:String(beat.speaker||current?.speaker||'Narrator').slice(0,70),
        line:String(beat.line||'').slice(0,320),narrative,dialogue,choices
      });
    }

    const response = await client.responses.create({
      model: process.env.OPENAI_STORY_MODEL || "gpt-4.1-mini",
      instructions: `Write a coherent ORIGINAL anime interactive story beat for ${String(story||'').slice(0,130)} (${String(genre||'').slice(0,90)}), starring ${String(hero||'').slice(0,90)}. Always respect the supplied current scene, inventory, latest choices, their consequences, and established facts. ${audienceGuide} Return valid JSON with keys speaker (string), line (short dialogue), narrative (5–9 vivid sentences with consequences that follow from the player's actual choice), choices (array of 3–6 objects with label and next). Allowed next IDs: ${allowed.join(', ')||String(scene||'start')}. Every choice must be visibly grounded in a SPECIFIC object, character, immediate danger, spoken question or location in the supplied current scene. Each choice should offer a distinct practical approach and a believable consequence. Do NOT invent unrecognized next IDs; the app will discard them.`,
      input: "Return a valid JSON object only. Context JSON: " + JSON.stringify({scene:String(scene||'').slice(0,90),current,recentHistory:(history||[]).slice(0,12),recentDecisions:(recentDecisions||[]).slice(-6),inventory,power,focus}),
      text: { format: { type: "json_object" } }
    });
    const result=JSON.parse(response.output_text);
    if(!result||typeof result!=='object')throw Error('No story object in response');
    const choices=Array.isArray(result.choices)?result.choices.filter(x=>x&&typeof x.label==='string'&&allowed.includes(x.next)).slice(0,6):[];
    res.json({speaker:String(result.speaker||current?.speaker||'Narrator').slice(0,80),line:String(result.line||'').slice(0,400),narrative:String(result.narrative||'').slice(0,3200),choices});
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
      instructions: `Create an original playable anime visual-novel story based on the player's idea. Return a valid JSON object only with keys: title, genre, tone (one of survival, cyber, fantasy, romance, detective, space), desc, hero, stats (two short strings), start (must be start), scenes (object). Include 10–12 interconnected scenes, starting with ID start, and leading toward at least two different endings. Each scene must have label, speaker, title, line (one spoken line), text (5–8 scene-specific sentences), mood, and choices (3–6 meaningful choices, each an array [short tag, detailed player action, nextSceneId, consequence]). Every choice target must exist in scenes. Choices should reference an actual character, location, clue, object, or immediate danger from the current chapter. Include meaningful consequences and varied moods/locations. Age-appropriate for younger profiles; adult profiles may include mature romance, serious horror and descriptions of violent injuries but no explicit sexual scenes or sexual violence. No existing copyrighted characters or franchises. The tone should match the idea. ${audience}`,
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

/* v2.8 browser publishing: store vetted story overrides and covers in the GitHub
   repository attached to Render. Content changes trigger Render auto-deploy.
   Requires TLS_ADMIN_PASSWORD and TLS_GITHUB_TOKEN (fine-grained Contents write).
   Do not place either secret in client-side HTML, JavaScript, or Android. */
import { timingSafeEqual as tlsTimingEqual } from 'node:crypto';
const tlsContentRoot=path.join(__dirname,'content');
const tlsCatalogFile=path.join(tlsContentRoot,'story-catalog.json');
const tlsLivePackFile=path.join(tlsContentRoot,'live-pack.json');
const tlsGHRepo=process.env.TLS_GITHUB_REPO||'silverwolf10223-ui/The-Last-Signal';
function tlsCatalog(){return JSON.parse(fs.readFileSync(tlsCatalogFile,'utf8'))}
function tlsPack(){
 try{const raw=JSON.parse(fs.readFileSync(tlsLivePackFile,'utf8'));return raw&&raw.version===1?raw:{version:1,stories:{}}}
 catch(_){return {version:1,publishedAt:null,stories:{}}}
}
app.get('/api/content-pack',(_req,res)=>{res.setHeader('Cache-Control','no-store');res.json(tlsPack())});
app.get('/api/editor-story', (req,res)=>{
 const id=String(req.query.id||'');
 if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id))return res.status(400).json({error:'Invalid ID'});
 if(!tlsCatalog().some(w=>w.id===id))return res.status(404).json({error:'Unknown story'});
 try{
  // Cache full editor source in the server process after its first read.
  tlsEditorBaseCache ??= JSON.parse(fs.readFileSync(path.join(tlsContentRoot,'editor-base.json'),'utf8'));
  res.setHeader('Cache-Control','public, max-age=3600');res.json(tlsEditorBaseCache[id]||{});
 }catch(_){res.status(503).json({error:'Story editor data missing from deployment'})}
});
let tlsEditorBaseCache=null;

app.get('/api/content-status',(_req,res)=>{const p=tlsPack();res.setHeader('Cache-Control','no-store');res.json({online:true,version:'3.1.0',publishedAt:p.publishedAt,editedStories:Object.keys(p.stories||{}).length,editorReady:!!(process.env.TLS_ADMIN_PASSWORD&&process.env.TLS_GITHUB_TOKEN)})});
function tlsAuthenticated(req){
 const expected=process.env.TLS_ADMIN_PASSWORD||'';
 const offered=typeof req.headers['x-tls-admin-password']==='string'?req.headers['x-tls-admin-password']:'';
 if(!expected||expected.length<12||offered.length!==expected.length)return false;
 return tlsTimingEqual(Buffer.from(offered),Buffer.from(expected));
}
const tlsAdminAttempts=new Map();
function tlsAdminAuth(req,res,next){
 const key=(req.ip||'unknown');const now=Date.now();const prior=tlsAdminAttempts.get(key)||{failed:0,at:now};if(now-prior.at>15*60_000){prior.failed=0;prior.at=now;}
 if(prior.failed>=20)return res.status(429).json({error:'Too many failed admin attempts. Try later.'});
 if(!tlsAuthenticated(req)){prior.failed++;tlsAdminAttempts.set(key,prior);return res.status(401).json({error:'Admin password not accepted or not configured on Render.'});}
 tlsAdminAttempts.delete(key);next();
}
async function tlsGHCommit(file,bytes,message){
 const token=process.env.TLS_GITHUB_TOKEN||'';
 if(!token)throw Error('TLS_GITHUB_TOKEN is not configured in Render.');
 if(!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(tlsGHRepo))throw Error('Invalid GitHub repository setting');
 if(!/^(?:content\/live-pack\.json|covers\/live\/[a-zA-Z0-9_-]+\.(?:png|webp|jpg))$/.test(file))throw Error('Invalid publication path');
 const url='https://api.github.com/repos/'+tlsGHRepo+'/contents/'+file;
 const headers={'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'User-Agent':'TheLastSignalPublisher/2.8','X-GitHub-Api-Version':'2022-11-28'};
 const info=await fetch(url+'?ref=main',{headers});let sha;
 if(info.status===200){const old=await info.json();sha=old.sha;}
 else if(info.status!==404)throw Error('GitHub read failed (HTTP '+info.status+'). Verify token permissions.');
 const request={message,content:bytes.toString('base64'),branch:'main'};if(sha)request.sha=sha;
 const saved=await fetch(url,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(request)});
 if(!saved.ok){const details=await saved.text();throw Error('GitHub write failed (HTTP '+saved.status+'): '+details.slice(0,180));}
 return (await saved.json()).commit?.sha||'';
}
function tlsCheckPatch(body){
 const catalog=new Map(tlsCatalog().map(row=>[row.id,row]));const stories=body?.stories;
 if(!stories||typeof stories!=='object'||Array.isArray(stories)||Object.keys(stories).length>260)throw Error('Content must contain a stories object');
 let combined=0;const sanitized={};
 const trim=(v,n)=>typeof v==='string'?v.trim().slice(0,n):undefined;
 for(const [id,entry] of Object.entries(stories)){
  const record=catalog.get(id);if(!record||!entry||typeof entry!=='object'||Array.isArray(entry))throw Error('Unrecognized story: '+id);
  const patch={};
  for(const [k,n] of [['title',90],['desc',900],['coverPrompt',1200]])if(Object.hasOwn(entry,k)){const t=trim(entry[k],n);if(!t)throw Error(k+' may not be empty for '+id);patch[k]=t;}
  if(Object.hasOwn(entry,'coverSrc')){
   const url=trim(entry.coverSrc,350)||'';
   if(!new RegExp('^https://the-last-signal-1\\.onrender\\.com/covers/live/'+id+'\\.(?:png|webp|jpg)$').test(url))throw Error('Cover must be published to the trusted gallery');
   patch.coverSrc=url;
  }
  if(entry.scenes){
   if(typeof entry.scenes!=='object'||Array.isArray(entry.scenes)||Object.keys(entry.scenes).length>80)throw Error('Invalid scenes');
   patch.scenes={};const valid=new Set(record.sceneIds);
   for(const [sid,s] of Object.entries(entry.scenes)){
    if(!valid.has(sid)||!s||typeof s!=='object')throw Error('Unknown chapter: '+sid);
    const edit={};for(const [k,n] of [['text',12000],['line',400],['title',120]])if(Object.hasOwn(s,k)){const t=trim(s[k],n);if(!t)throw Error('Empty scene '+k);edit[k]=t;}
    if(Object.hasOwn(s,'choices')){
     if(!Array.isArray(s.choices)||s.choices.length<2||s.choices.length>6)throw Error('Provide 2–6 choices');
     edit.choices=s.choices.map(c=>{
      if(!Array.isArray(c)||c.length<3||!c.every(x=>typeof x==='string')||!valid.has(c[2]))throw Error('Choice leads to missing scene.');
      return c.slice(0,5).map(x=>x.slice(0,320));
     });
    }
    patch.scenes[sid]=edit;
   }
  }
  sanitized[id]=patch;combined+=JSON.stringify(patch).length;
 }
 if(combined>1_000_000)throw Error('Content pack exceeds size limit');
 return {version:1,publishedAt:new Date().toISOString(),stories:sanitized};
}
app.post('/api/admin/content',tlsAdminAuth,async(req,res)=>{
 try{const pack=tlsCheckPatch(req.body);const sha=await tlsGHCommit('content/live-pack.json',Buffer.from(JSON.stringify(pack,null,2)+'\n','utf8'),'Publish The Last Signal story and cover edits');res.json({ok:true,commit:sha,message:'Saved to GitHub main. Render will deploy; then select Refresh published stories.'});}
 catch(e){console.error('TLS admin content publish',e.message);res.status(400).json({error:e.message.slice(0,250)})}
});
app.post('/api/admin/cover',tlsAdminAuth,async(req,res)=>{
 try{
  const {storyId,base64,mime}=req.body||{};
  const entry=tlsCatalog().find(w=>w.id===storyId);if(!entry)throw Error('Unknown story ID');
  if(!['image/png','image/webp','image/jpeg'].includes(mime))throw Error('Only PNG, WebP, or JPEG covers are supported');
  if(typeof base64!=='string'||!base64.match(/^[A-Za-z0-9+/=]+$/)||base64.length>8_000_000)throw Error('Invalid or oversized image');
  const bytes=Buffer.from(base64,'base64');if(bytes.length<80||bytes.length>5_000_000)throw Error('Cover must be under 5 MB');
  const head=bytes.subarray(0,12);
  const ok=mime==='image/png'?head.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):mime==='image/jpeg'?head[0]===255&&head[1]===216:head.toString('ascii',0,4)==='RIFF'&&head.toString('ascii',8,12)==='WEBP';
  if(!ok)throw Error('Image signature does not match format');
  const ext=({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[mime];
  const file='covers/live/'+storyId+'.'+ext;
  const sha=await tlsGHCommit(file,bytes,'Publish cover for '+storyId);
  res.json({ok:true,commit:sha,coverSrc:'https://the-last-signal-1.onrender.com/'+file,message:'Cover saved. Publish the story record with this URL and wait for Render deployment.'});
 }catch(e){console.error('TLS cover upload',e.message);res.status(400).json({error:e.message.slice(0,250)})}
});

installWebPublisher(app, __dirname, tlsAdminAuth, tlsGHRepo);
installLargeWebPublisher(app, tlsAdminAuth, tlsGHRepo);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`The Last Signal at http://localhost:${port}; serving ${indexPath}`));
