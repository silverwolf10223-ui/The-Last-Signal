import express from "express";
import { lifeArtworkProfileStatus, warmLifeArtworkProfile } from "./nightfall-life-openai.mjs";
import OpenAI from "openai";
import path from "node:path";
import fs from "node:fs";
import { questionKind as classifyStoryQuestion, questionNotAnswered, questionCorrection, recoverGroundedSituationReply } from "./nightfall-answer-quality.mjs";
import { installWebPublisher } from "./web-publisher.mjs";
import {installLargeWebPublisher,hydrateLargeWebAssets} from "./large-web-publisher.mjs";
import { fileURLToPath } from "node:url";
import { buildSceneImagePrompt, buildSafeSceneRetryPrompt } from "./nightfall-image-plan.mjs";
import { fastLifeMode, lifeImageProviderReady, imageReady, imageEngine, fastImageBenchmarkStatus, alternativeImageBenchmarkStatus, benchmarkFastImageOnce, benchmarkFastAlternativesOnce, requireImageAccess, getImageBudget, generatePremiumImage, streamPremiumImage } from "./nightfall-image-budget.mjs";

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
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-TLS-Image-Code');
 }
 if(req.method==='OPTIONS')return res.sendStatus(204);
 next();
});
app.use(express.json({ limit: "17mb" }));
// Serve static files from the directory containing server.mjs, not from
// whichever working directory Render happens to use.
// Mount validated artwork updates ahead of bundled game assets.
const largePublishedAssets = await hydrateLargeWebAssets(__dirname);
// Current NightFall files committed to main take precedence over archived web packs.
// Keep the older published pack only as a fallback for assets not in the release.
app.use(express.static(__dirname));
if (largePublishedAssets) app.use(express.static(largePublishedAssets));
app.get("/", (_req, res) => res.sendFile(indexPath));
// The installed Android WebView updater requires a checked, flat web-asset manifest.
// Previously this URL returned 404, so tapping "Update from NightFall server" (and
// automatic checks) silently kept the older artwork controls on the phone.
// Native update limits: at most 70 files, each <=1.8 MB, total <=8 MB.
// Large artwork cover and ZIP-backed image packs stay in the bundled APK.
app.get('/api/web-manifest', (_req,res) => {
 try {
  const ignored=/^(?:tls35-pack-\d+|tls39-cover-\d+|tls46-cover-\d+|tls47-cover-\d+|tls48-cover-\d+)\.js$/;
  const candidates=['index.html',...fs.readdirSync(__dirname).filter(name =>
   /^[A-Za-z0-9_-]+\.(?:js|css)$/.test(name)&&!ignored.test(name)).sort()];
  const assets={};let total=0;
  for(const name of candidates){
   const filepath=path.join(__dirname,name);
   if(!fs.statSync(filepath).isFile())continue;
   const bytes=fs.readFileSync(filepath);
   if(bytes.length>1_800_000)throw Error('Web asset exceeds Android update limit: '+name);
   total+=bytes.length;
   if(total>8_000_000||Object.keys(assets).length>=70)throw Error('Web update exceeds Android limits');
   assets[name]=tlsHash('sha256').update(bytes).digest('hex');
  }
  if(!assets['tls-v35-visuals.js']||!assets['update-center.js'])throw Error('Web update is missing artwork controls');
  // Web content has its own version. The installed APK version can be older
  // even when all save-preserving story and art fixes are current.
  let version='NightFall web content';
  try{
   const web=JSON.parse(fs.readFileSync(path.join(__dirname,'releases','web-content-version.json'),'utf8'));
   if(!/^\d+\.\d+\.\d+$/.test(String(web.version||'')))throw Error('Invalid web content version');
   version='NightFall '+web.version;
  }catch(_){try{version='NightFall '+String(JSON.parse(fs.readFileSync(path.join(__dirname,'releases','latest.json'),'utf8')).versionName||'live')}catch(_){}}
  res.setHeader('Cache-Control','no-store');
  // Android's native web updater and tls-v32 require a 16-character hex content ID.
  // Human-readable release names stay separate, and a change to any asset changes the ID.
  const updateId=tlsHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0,16);
  res.json({version:updateId,versionName:version,assets});
 }catch(error){
  console.warn('NightFall web manifest unavailable',String(error?.message||error));
  res.status(503).json({error:'Web update temporarily unavailable'});
 }
});

app.get('/downloads/NightFall-latest-update.zip', (_req,res)=>{
  // This permanent link follows new cumulative releases without breaking on
  // version-number changes. The ZIP importer keeps the user's local saves.
  try{
    const folder=path.join(__dirname,'updates');
    const candidates=fs.readdirSync(folder).map(name=>{
      const m=/^NightFall-v(\d+)\.(\d+)\.(\d+)-Cumulative-Web-Update\.zip$/.exec(name);
      return m?{name,version:m.slice(1).map(Number)}:null;
    }).filter(Boolean).sort((a,b)=>{
      for(let i=0;i<3;i++)if(a.version[i]!==b.version[i])return b.version[i]-a.version[i];
      return 0;
    });
    if(!candidates.length)return res.status(404).json({error:'No published NightFall update ZIP is available yet.'});
    res.setHeader('Cache-Control','no-store');
    res.download(path.join(folder,candidates[0].name),'NightFall-latest-update.zip');
  }catch(error){console.warn('NightFall update ZIP unavailable',String(error?.code||'read error').slice(0,40));res.status(503).json({error:'Update ZIP temporarily unavailable.'});}
});

// Keep the site online even if API billing/key setup is incomplete.
const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
// Public, no-cost readiness check for the Android WebView and Render deployment.
app.get('/api/image-status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    service: 'NightFall',
    online: true,
    version: (()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'releases','latest.json'),'utf8')).versionName}catch(_){return 'unpublished'}})(),
    storyGenerationRoute: true,
    streamingStoryRoute: true,
    sceneImageRoute: true,
    studioImageRoute: true,
    imageApiConfigured: imageReady(),
    imageProvider: imageEngine(),
    fastImageProviderReady: Boolean(process.env.RUNWARE_API_KEY),
    providerBenchmark: fastImageBenchmarkStatus(),
    alternateBenchmarks: alternativeImageBenchmarkStatus(),
    imageBillingMode: 'by-story-mode',
    lifeImageProvider: fastLifeMode()?'runware:100@1':lifeArtworkProfileStatus().model,
    lifeArtProfile:lifeArtworkProfileStatus(),
    lifeImageConfigured: lifeImageProviderReady(),
    dungeonImageProvider: 'runware:100@1',
    lifeImageBudgetRequiresSharedStorage: true,
    // Older Android APKs require the former capped-art readiness sentinel.
    // The $10 request-reservation allowance applies to Life images only.
    imageBudgetLimitUSD: 10,
    legacyCappedArtCompatibility: true,
    walletUrl: 'https://my.runware.ai/wallet'
  });
});
app.get(['/api/image-budget','/api/nightfall-image-budget'],async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!requireImageAccess(req,res))return;
 try{res.json(await getImageBudget(req))}
 catch(err){const failure=publicImageFailure(err);res.status(failure.status).json(failure)}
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

// Shared sanitizer for conversation and story continuity fields.
const clean = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
// Scene continuity: body location belongs to the player, not the camera.
function inferPlayerSpace(text, label='') {
 const t=String(text||'').toLowerCase(), mentions=[...t.matchAll(/\b(?:on (?:the |a )?(ground|floor|pavement|bed|couch|sofa)|in (?:the |a )?(bed|chair)|onto (?:the |a )?(bed|couch|sofa))\b/g)];
 const p=mentions.at(-1), surface=p&&(p[1]||p[2]||p[3]);
 const unconscious=/\b(?:passed out|unconscious|knocked out|out cold|still unconscious)\b/.test(t);
 const sleeping=/\b(?:asleep|sleeping|snoring|sound asleep)\b/.test(t);
  const shared=/\b(?:under|beneath|tucked (?:in|under))\b[^.!?]{0,65}\b(?:blanket|covers|duvet|quilt)\b|\b(?:blanket|duvet|quilt)\b[^.!?]{0,40}\b(?:over|around|covering) (?:both|them|us)\b/.test(t);
  const close=/\b(?:cuddl\w*|snuggl\w*|spoon\w*|curled up (?:together|against))\b/.test(t);
  return {location:clean(label,100),surface:surface?({floor:'ground',pavement:'ground',sofa:'couch'}[surface]||surface):'unknown',
   posture:unconscious||sleeping?'lying':'unknown',consciousness:unconscious?'unconscious':sleeping?'asleep':'unknown',
   orientation:close?'lying beside companion':'unknown',contact:close?'cuddling closely':'unknown',
   covering:shared?'one shared blanket over both people':'unknown',companion:'unknown',wardrobe:'unknown'};
}
function physicalLocation(...candidates){
 for(const value of candidates){
  const s=clean(value,110);
  if(s&&!/^(?:unknown|current scene|new scene|a new location|new location|adulthood|childhood|teen(?:age)? years|toddler|newborn|later life|age\s*\d+)(?:\s|[·:—-]|$)/i.test(s))return s;
 }
 return '';
}
function wardrobeChanged(text){
 return /\b(?:chang(?:e|es|ed|ing) (?:into|clothes|outfit)|put(?:s|ting)? on|took off|take(?:s)? off|remov(?:e|es|ed|ing)|pull(?:s|ed)? on|dress(?:es|ed)? in|slip(?:s|ped)? into)\b[^.!?]{0,85}\b(?:shirt|jacket|coat|hoodie|dress|skirt|jeans|trousers|pants|uniform|sweater|shoes|clothes|outfit|pajamas|pyjamas)\b/i.test(String(text||''));
}
function cleanPlayerSpace(raw, fallback={}) {
 const p=raw&&typeof raw==='object'?raw:{},pick=(k,n)=>{const a=clean(p[k],n),b=clean(fallback[k],n);return (a.toLowerCase()==='unknown'?'':a)||(b.toLowerCase()==='unknown'?'':b)||'unknown'};
 const r={location:pick('location',100),surface:pick('surface',30).toLowerCase(),posture:pick('posture',75).toLowerCase(),consciousness:pick('consciousness',30).toLowerCase(),
  orientation:pick('orientation',150),companion:pick('companion',80),contact:pick('contact',180),
  covering:pick('covering',180),wardrobe:pick('wardrobe',220)};
 if(!/^(?:ground|bed|couch|chair|vehicle|standing|other|unknown)$/.test(r.surface))r.surface='unknown';
 if(!/^(?:awake|asleep|unconscious|dazed|unknown)$/.test(r.consciousness))r.consciousness='unknown';
 return r;
}

function sceneLocationChanged(from,to){
 const norm=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const a=norm(from),b=norm(to);
 return !!a&&!!b&&a!==b&&!a.includes(b)&&!b.includes(a);
}
function blanketTransported(text){
 return /\b(?:carry|carrying|carries|bring|brings|bringing|pack|packs|packed|wrapped in|walking with)\b[^.!?]{0,65}\b(?:blanket|quilt|duvet)\b|\b(?:blanket|quilt|duvet)\b[^.!?]{0,35}\b(?:with me|with us|around us|around them)\b/i.test(String(text||''));
}
function unauthorizedBlanket(result,source){
 const nextLabel=clean(result?.label||result?.playerSpace?.location||source.current?.label,120);
 const previousLabel=clean(source.current?.label||source.playerSpace?.location,120);
 const moved=sceneLocationChanged(previousLabel,nextLabel);
 const currentText=[result?.narrative,result?.visualPrompt,result?.playerSpace?.covering].join(' ');
 if(!/\b(?:blanket|quilt|duvet)\b/i.test(currentText))return false;
 if(moved&&!blanketTransported(source.latestAction+' '+result.narrative))return true;
 const outdoors=/\b(?:alley|street|rooftop|garden|sidewalk|corridor|stairwell|schoolyard)\b/i.test(nextLabel);
 return outdoors&&source.blanketAuthorized===false&&!blanketTransported(source.latestAction);
}
function unearnedRelocation(result,source){
 const prior=physicalLocation(source.current?.label,source.playerSpace?.location);
 const next=physicalLocation(result?.label,result?.playerSpace?.location)||prior;
 // The explicit room label and body location must never disagree.
 if(physicalLocation(result?.playerSpace?.location)&&sceneLocationChanged(next,result.playerSpace.location))return true;
 if(!prior||!sceneLocationChanged(prior,next))return false;
 if(source.isDirectorTurn)return false;
 const action=String(source.latestAction||'');
 if(!source.isSpokenTurn&&/\b(?:walk|run|head to|go to|travel|climb|leave|exit|drive|follow|enter|stairs|move to|relocate|skip ahead|time skip|one year later|age up)\b/i.test(action))return false;
 const narration=String(result.narrative||'');
 const hero=String(source.protagonist||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
 const actor='(?:you|your group|the protagonist|the group|both of you|together you'+(hero?'|'+hero:'')+')';
 const trip='(?:walk(?:s|ed|ing)?|ran|run(?:s|ning)?|climb(?:s|ed|ing)?|ascend(?:s|ed|ing)?|descend(?:s|ed|ing)?|enter(?:s|ed|ing)?|exit(?:s|ed|ing)?|depart(?:s|ed|ing)?|arriv(?:e|es|ed|ing)|head(?:s|ed|ing)? (?:out|to|toward)|take(?:s|n)? the stairs|cross(?:es|ed|ing)?|follow(?:s|ed|ing)?)';
 return !namedPlayerMoved(narration,source.protagonist)&&!new RegExp('\\b'+actor+'\\b[^.!?;]{0,45}\\b'+trip+'\\b','i').test(narration);
}
function recoverPhysicalDetails(playerSpace,previousScene,recentMemory){
 const p={...playerSpace};
  // Historical turns are not a description of the present room. Only the
  // contiguous tail explicitly tagged with this room can recover live poses.
  const label=clean(previousScene?.label,110),norm=s=>String(s||'').trim().toLowerCase();
  const local=[];
  for(const m of (Array.isArray(recentMemory)?recentMemory:[]).slice(-9).reverse()){
    if(!label||!m?.location||norm(m.location)!==norm(label))break;
    local.unshift(String(m.result||''));
  }
  const turns=[...local,String(previousScene?.text||'')];
 let covering='unknown',contact='unknown',orientation='unknown',companion='unknown';
 const partner=clean(previousScene?.speaker,70);
 for(const t of turns){
  if(/\b(?:under|beneath|tucked (?:in|under))\b[^.!?]{0,65}\b(?:blanket|covers|duvet|quilt)\b|\b(?:blanket|duvet|quilt)\b[^.!?]{0,40}\b(?:over|around|covering) (?:both|them|us)\b/i.test(t))covering='one shared blanket over both people';
  if(/\b(?:throws?|kicks?|pulls?|pushes?|tosses?)\b[^.!?]{0,25}\b(?:blanket|covers|duvet|quilt)\b[^.!?]{0,15}\b(?:off|aside|away)\b/i.test(t))covering='none';
  if(/\b(?:cuddl\w*|snuggl\w*|spoon\w*|embrac\w*|lying (?:together|beside)|curled up (?:together|against))\b/i.test(t)){
   contact='cuddling closely';orientation='lying together beside each other';
   if(partner&&!/^(?:narrator|you|player)$/i.test(partner))companion=partner;
  }
  if(/\b(?:pulls? away|breaks? (?:the )?embrace|stops? cuddling|lets? go|moves? apart)\b/i.test(t))contact='none';
 }
 for(const [k,v] of Object.entries({covering,contact,orientation,companion}))if((!p[k]||p[k]==='unknown')&&v!=='unknown')p[k]=v;
 // Saved contact can lag a freshly narrated companion movement. The latest
 // scene wins when it already shows the companion standing up or moving away.
 const latestScene=String(previousScene?.text||'');
 const partnerName=String(p.companion!=='unknown'?p.companion:partner).replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
 const alreadyAway=partnerName&&new RegExp('\\b'+partnerName+'\\b[^.!?;]{0,150}\\b(?:stands?|standing|stood|rises?|rose|gets? up|moves? (?:away|to|toward)|positions? (?:herself|himself|themselves))\\b','i').test(latestScene);
 if(alreadyAway&&/cuddl|snuggl|lying together|shared blanket/i.test(p.contact+' '+p.orientation+' '+p.covering)){
  p.contact='none';
  if(/lying together|beside each other/i.test(p.orientation))p.orientation='lying on original surface';
  if(/shared blanket|over both people/i.test(p.covering))p.covering='blanket over protagonist';
 }
 return cleanPlayerSpace(p,playerSpace);
}

function namedPlayerMoved(text,hero) {
 const name=String(hero||'').replace(/[^a-zA-Z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
 const subject='(?:you|your (?:body|limp form)|the (?:unconscious|limp) (?:body|protagonist)'+(name?'|'+name:'')+')';
 const verb='(?:carr(?:y|ied|ies)|lift(?:s|ed)?|drag(?:s|ged)?|haul(?:s|ed)?|transfer(?:s|red)?|lay(?:s)?|laid|plac(?:e|es|ed)|pull(?:s|ed)?|hoist(?:s|ed)?)';
 return new RegExp('\\b'+verb+'\\b[^.!?]{0,100}\\b'+subject+'\\b|\\b'+subject+'\\b[^.!?]{0,75}\\b(?:was|were|is|being|got)?\\s*'+verb+'\\b','i').test(String(text||''));
}
function spatialDrift(result,source) {
 const old=source.playerSpace||{},next=cleanPlayerSpace(result.playerSpace,old);
 if(old.consciousness!=='unconscious'||namedPlayerMoved(result.narrative,source.protagonist))return false;
 const identity=String(source.protagonist||'').replace(/[^a-zA-Z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
 const player='(?:you|your (?:body|limp form)'+(identity?'|'+identity:'')+')';
 const action='(?:on|onto|in)\\s+(?:the\\s+|a\\s+)?(ground|floor|pavement|bed|couch|sofa|chair)';
 const match=new RegExp('\\b'+player+'\\b[^.!?;]{0,55}?\\b'+action,'i').exec([result.narrative,result.visualPrompt].join('. '));
 const mention=match?.[1];
 const mentioned={surface:mention?({floor:'ground',pavement:'ground',sofa:'couch'}[mention.toLowerCase()]||mention.toLowerCase()):'unknown'};
 return (old.surface!=='unknown'&&((next.surface!=='unknown'&&next.surface!==old.surface)||
  (mentioned.surface!=='unknown'&&mentioned.surface!==old.surface)))||
  (next.consciousness==='awake'&&!/\b(?:wakes? up|regains? consciousness|comes? to|opens? (?:their|your|his|her) eyes)\b/i.test(result.narrative||''));
}

function tableauDrift(result,source){
 const old=source.playerSpace||{},next=cleanPlayerSpace(result.playerSpace,old);
 const story=String(result.narrative||''),plan=String(result.visualPrompt||'');
 const action=String(source.latestAction||'')+' '+story;
 const moved=/\b(?:sits? up|sat up|stands? up|stood up|rises? from|gets? out|climbs? out|walks?|runs?|rolls? (?:off|out)|lifts?|carries?|drags?|lays? (?:him|her|them|you) down)\b/i.test(action);
 const npcMoved=namedPlayerMoved(story,source.protagonist);
 if(old.surface!=='unknown'&&next.surface!=='unknown'&&old.surface!==next.surface&&!(old.consciousness==='unconscious'?npcMoved:moved||npcMoved))return true;
 const lying=/\b(?:lying|laying|reclining)\b/i.test(old.posture+' '+old.orientation);
 const upright=/\b(?:sitting|seated|standing|upright)\b/i.test(next.posture+' '+next.orientation);
 if(lying&&upright&&!moved&&!npcMoved)return true;
 if(old.covering!=='unknown'&&old.covering!=='none'&&next.covering==='none'&&!/\b(?:blanket|covers|duvet|quilt|sheet)\b/i.test(action))return true;
 if(old.contact!=='unknown'&&old.contact!=='none'&&next.contact==='none'&&!/\b(?:apart|away|releases?|lets? go|breaks? (?:the )?embrace|stops? cuddling)\b/i.test(action))return true;
 if(lying&&!moved&&!npcMoved){
  const hero=String(source.protagonist||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  if(hero&&new RegExp('\\b'+hero+'\\b[^.!?]{0,55}\\b(?:sitting|seated|standing|stands|sits|upright)\\b','i').test(plan))return true;
 }
 // A companion cuddling under the same blanket cannot inexplicably crouch
 // beside the door or stand across the room in the very next frame.
 if(/shared blanket|over both people|under (?:the |a )?blanket/i.test(old.covering)&&
    /cuddl|snuggl|embrac|lying together/i.test(old.contact+' '+old.orientation)&&
    old.companion&&old.companion!=='unknown'){
  const partner=old.companion.replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  if(partner){
   const relocated=new RegExp('\\b'+partner+'\\b[^.!?;]{0,95}\\b(?:crouches?|kneels?|stands?|stood|walks?|paces?|heads? (?:to|toward)|moves? (?:to|toward)|gets? (?:up|out)|climbs? out)\\b','i');
   const physicalTransition=/\b(?:slips? (?:out|away)|pulls? (?:the )?blanket (?:back|off|aside)|throws? (?:the )?covers? (?:back|off)|gets? (?:out of|up from) (?:the )?bed|breaks? (?:the )?embrace|uncurls? (?:from|out of))\b/i;
   if(relocated.test(story+' '+plan)&&!physicalTransition.test(story))return true;
  }
 }
 return false;
}

function encounterOverstayed(current,memory,ongoing={}) {
 const turns=[current?.text||'',...(memory||[]).slice(-12).map(m=>m?.result||'')].map(s=>String(s).toLowerCase());
 for(const [name,re] of [['intruders',/\b(?:intruders?|attackers?|raiders?)\b/],['monsters',/\b(?:monsters?|creatures?)\b/],['soldiers',/\b(?:soldiers?|gunmen|troops)\b/]]) {
  const prior=ongoing&&typeof ongoing==='object'?ongoing[name]:null;
  // The Android save knows about earlier beats that no longer fit in the
  // server's short context window. End a drawn-out active confrontation.
  if(prior&&Number(prior.mentions)>=8&&Number(prior.lastMentionAgo)<=4)return name;
  if(re.test(turns[0])&&turns.slice(1).filter(s=>re.test(s)).length>=3)return name;
 }
 return '';
}
function encounterEnded(text) {
 return /\b(?:retreat(?:s|ed)?|fle(?:e|d)|escape(?:s|d)?|surrender(?:s|ed)?|defeat(?:s|ed)?|driven off|forced back|last (?:intruder|attacker|monster)|fight(?:ing)? (?:is|was) over|battle (?:is|was) over|no (?:more|remaining) (?:intruders|attackers|raiders|monsters)|secured?|barricad(?:e|ed)|ceasefire|gunfire (?:ends|stops)|withdraw(?:s|n)|cleared? (?:the )?(?:room|building|area))\b/i.test(String(text||''));
}

// Built-in Conversation Generator: dialogue is generated on the same trusted server
// used by story mode. Secrets stay in the server environment, never in the APK.
app.post('/api/conversation-generator', async(req,res)=>{
 if(!requireAI(res))return;
 try{
  const body=req.body||{};
  const message=typeof body.message==='string'?body.message.trim():'';
  if(!message||message.length>900)return res.status(400).json({error:'Message must contain 1–900 characters.'});
  const original=body.character&&typeof body.character==='object'&&!Array.isArray(body.character)?body.character:{};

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
   instructions:'You create emotionally believable ORIGINAL anime character conversations. Speak AS the named character, never as the player. Give the character a specific immediate reaction rooted in their established personality and this scene. Respond to the latest player words in 1–2 short spoken sentences. Do not carry out extra actions, advance several plot steps, invent completed events, reveal unearned secrets or force romance. No generic teasing, praise, reassurance, monologues or repeated dialogue. Disagreement and character boundaries are welcome. Do not impersonate copyrighted characters. '+guide+' Return only JSON with reply (string) and suggestedReplies (0–2 short distinct player responses, array of strings).',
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
   instructions:'You are an ORIGINAL fictional character with established goals and personality. Answer the player’s exact message in 1–2 natural spoken sentences grounded in the current story. React without taking extra actions for the player, finishing multiple story beats or inventing completed past events. No repeated reassurance, generic teasing, plot summary or forced romance. Keep the character’s personality consistent. Return JSON with speaker (string), reply (string), and memory (string, optional consequential fact). Follow audience guidance: '+audienceGuide,
   input:'Respond with valid JSON only. Conversation context JSON: '+JSON.stringify(prompt),
   text:{format:{type:'json_object'}}
  });
  const output=JSON.parse(response.output_text);
  if(!output.reply||typeof output.reply!=="string")throw Error('Dialogue model returned no reply');
  res.json({speaker:String(output.speaker||speaker||"Character").slice(0,55),reply:output.reply.slice(0,900),memory:typeof output.memory==='string'?output.memory.slice(0,130):''});
 }catch(e){console.error('Dialogue generation error:',e.message);res.status(502).json({error:'Character conversation unavailable. Check server configuration and API usage.'});}
});

function isWeaponWarning(value){
  const s=String(value||'').replace(/\bfire alarm\b/gi,'alarm').toLowerCase();
  return /\b(?:fire|fires|firing|shoot|shoots|shooting|shot|trigger|gun|weapon)\b/.test(s)&&
    /\b(?:don't|do not|can't|cannot|shouldn't|wait|hold|holding|stop|risk|plan|if you|not yet|hesitat)\b/.test(s);
}
function removeRepeatedWeaponWarning(text){
  const sentences=clean(text,300).split(/[.!?;—]+/).map(s=>s.replace(/^\s*\*[^*]+\*\s*,?\s*/,'').trim()).filter(Boolean);
  const fresh=sentences.filter(s=>!isWeaponWarning(s)).join('. ').trim();
  return fresh?fresh.charAt(0).toUpperCase()+fresh.slice(1).replace(/\.?$/,'.'):'';
}
function directedNpcOrder(action, clientIntent={}) {
  const value=String(action||'').trim().slice(0,500);
  const verb='(?:tell|told|ask|asked|order|ordered|instruct|instructed|signal|signaled|signalled|shout|shouted|yell|yelled|call|called)';
  const direct=new RegExp('\\b'+verb+'\\s+(?:the\\s+|my\\s+)?(her|him|them|[a-z][a-z\\x27-]{1,28}(?:\\s+[A-Z][a-z\\x27-]{1,28})?)\\s+(?:to\\s+|:\\s*)([^.!?;]+)','i').exec(value);
  const named=/^\s*(?:hey\s+)?([A-Z][A-Za-z'-]{1,40})\s*[,!:]\s*(shoot|fire|unload|reload|aim|cover|drive|run|move|follow|attack|open|close|grab|hold|take|hide|duck|look|help|stop)\b/i.exec(value);
  const explicit=clientIntent?.explicit===true && clientIntent?.target &&
    /^\s*(?:shoot|fire|unload|reload|aim|cover|drive|run|move|follow|attack|open|close|grab|hold|take|hide|duck|look|help|stop)\b/i.test(value);
  if(!direct&&!named&&!explicit)return null;
  const preceding=value.slice(0,direct?.index||0);
  // A mixed request such as "I was driving and told her to shoot" has
  // TWO actors. Driving belongs to the player; firing belongs to her.
  const playerPhysicalBefore=!!direct&&/\b(?:driv(?:e|es|en|ing)|steer(?:s|ed|ing)?|run(?:s|ning)?|aim(?:s|ed|ing)?|fir(?:e|es|ed|ing)|shoot(?:s|ing)?|grab(?:s|bed|bing)?|hold(?:s|ing)?|fight(?:s|ing)?|dodg(?:e|es|ed|ing)|turn(?:s|ed|ing)?)\b/i.test(preceding);
  return {recipient:String(direct?.[1]||named?.[1]||clientIntent.target||'').trim(),
    requestedAction:String(direct?.[2]||named?.[2]||value).trim().slice(0,220),
    playerPhysicalBefore,playerPhysicalDescription:playerPhysicalBefore?preceding.trim().slice(0,180):''};
}
function storyGenerationRequest(body={}) {
  const {story,genre,hero,scene,current,history,inventory,power,focus,availableScenes,audience,recentDecisions,recentLocations,continuity,storyAge,opening,castBible,storyPremise,action,actionMode,playerTurn,direction,recentMemory,choiceMeta,roll,priorScene}=body;
  const bindingVisualPlan=clean(body.visualPlan,430);
  const rememberedEvents=clean(body.remembered,3400);
  const latestAction=clean(action,500);
  const isDirectorTurn=String(actionMode||'').toLowerCase()==='direct';
  const protagonist=clean(continuity?.playerName||hero||'The protagonist',80);
  const declaredSpeech=!isDirectorTurn&&String(actionMode||'').toLowerCase()==='say';
  const npcOrder=!isDirectorTurn?directedNpcOrder(latestAction,body.conversationIntent):null;
  const performedStages=[...latestAction.matchAll(/\*([^*\n]{2,300})\*/g)].map(m=>m[1].trim());
  const spokenBetweenStages=latestAction.replace(/\*[^*\n]{2,300}\*/g,' ').trim();
  const mixedRoleplay=performedStages.length>0&&spokenBetweenStages.length>0;
  const playerPhysicalText=performedStages.length?performedStages.join(' '):latestAction;
  const stageDirection=performedStages.length>0||
    /^(?:(?:I|Ana|she|he|my character)\s+)?(?:aims?|aiming|takes?\s+aim|reloads?|reloading|raising|raises|draws|drawing|fires|firing|shoots|shooting|runs|running|grabs|grabbing|picks\s+up|starts\s+crying)\b/i.test(latestAction.replace(/^\*+|\*+$/g,'').trim());
  // Older Android builds can submit a normal question in Do mode. Interpret
  // the player's actual words so a why-question never evades answer checks.
  const standaloneQuestion=!isDirectorTurn&&!performedStages.length&&
    (/\?/.test(latestAction)||/^[\s'"“]*(?:who|what|where|when|why|how|which|can|could|would|will|should|do|did|does|are|is|was|were|have|has)\b/i.test(latestAction))&&
    !/^\s*(?:I\s+)?(?:look(?:s|ed|ing)?|walk(?:s|ed|ing)?|stand(?:s|ing)?|sit(?:s|ting)?|reach(?:es|ed|ing)?|grab(?:s|bed|bing)?|drive|driving|run|running|fight(?:s|ing)?|open(?:s|ed|ing)?|move(?:s|d|ing)?)\b/i.test(latestAction);
  // An explicit Say command ("Shoot!") stays speech even if the word
  // is also a physical verb. Only starred stage directions override it.
  const isSpokenTurn=!isDirectorTurn&&
    ((declaredSpeech&&!npcOrder?.playerPhysicalBefore&&!performedStages.length)||(!!npcOrder&&!npcOrder.playerPhysicalBefore&&!performedStages.length)||standaloneQuestion);
  const isDirectQuestion=isSpokenTurn&&(/\?/.test(latestAction)||/^(?:who|what|where|why|when|how|which)\b/i.test(latestAction));
  const currentQuestionKind=isDirectQuestion?classifyStoryQuestion(latestAction,true):'';
  const whoQuestion=isDirectQuestion&&/^(?:who\b|who's\b|who is\b)/i.test(latestAction);
  const whyQuestion=isDirectQuestion&&/\bwhy\b/i.test(latestAction);
  const explicitAddressee=latestAction.match(/^\s*(?:hey\s+|listen\s+)?([A-Z][a-z]{2,30})\s*,/);
  const latestNpcLine=Array.isArray(recentMemory)?recentMemory.slice(-3).reverse().map(x=>clean(x?.dialogue,340)).find(Boolean)||'':'';
  const lastNpcName=clean(latestNpcLine.match(/(?:^|\|)\s*([^:|]{2,65}):/)?.[1],65);
  const precedingSpeaker=clean(priorScene?.speaker||current?.speaker,75);
  const clientTarget=clean(body.conversationIntent?.target,70);
  const orderRecipient=clean(npcOrder?.recipient,70);
  const byScene=precedingSpeaker&&precedingSpeaker.toLowerCase()!==protagonist.toLowerCase()&&!/^(?:narrator|player|you)$/i.test(precedingSpeaker)?precedingSpeaker:
    (lastNpcName&&lastNpcName.toLowerCase()!==protagonist.toLowerCase()?lastNpcName:'');
  const pronoun=/^(?:her|him|them)$/i.test(orderRecipient);
  const spokenRecipient=isSpokenTurn||npcOrder?
    ((orderRecipient&&!pronoun&&orderRecipient.toLowerCase()!==protagonist.toLowerCase()?orderRecipient:'')||
    (clientTarget&&clientTarget.toLowerCase()!==protagonist.toLowerCase()?clientTarget:'')||
    (explicitAddressee?.[1]&&explicitAddressee[1].toLowerCase()!==protagonist.toLowerCase()?explicitAddressee[1]:'')||
    byScene||(pronoun?{her:'the woman addressed',him:'the man addressed',them:'the people addressed'}[orderRecipient.toLowerCase()]:'the person being addressed')):'';

  // Physical state rules apply to already-installed Android clients too.
  const previousChoices=Array.isArray(recentDecisions)?recentDecisions.slice(-6).map(d=>clean(typeof d==='string'?d:d?.choice,220)):[];
  const lastSpeech=previousChoices.filter(d=>/^(?:say|said|you said)\s*:/i.test(d)).slice(-1)[0]||'';
  const lastDirections=previousChoices.slice(-3).join(' ');
  const quietRequested=/\b(?:stay quiet|keep quiet|be quiet|remain silent|not even (?:one|1) word|don't (?:say|speak|talk)|do not (?:say|speak|talk)|no talking)\b/i.test(lastSpeech+' '+lastDirections);
  const aimingOnly=!isSpokenTurn&&/\b(?:aims?|aimed|aiming|takes?\s+aim|point(?:s|ing)? (?:my |the )?(?:gun|weapon)|line up (?:a |the )?shot|ready (?:my |the )?(?:gun|weapon)|prepar(?:e|ing) to (?:shoot|fire|kill))\b/i.test(playerPhysicalText)&&
    !/\b(?:shoots|shooting|shot|fired|firing|fires|squeez(?:e|es|ing) (?:the )?trigger|pull(?:s|ing)? (?:the )?trigger)\b/i.test(playerPhysicalText);
  const reloadingOnly=!isSpokenTurn&&/\breload(?:s|ed|ing)?\b/i.test(playerPhysicalText);
  const recentTurns=Array.isArray(recentMemory)?recentMemory.slice(-12):[];
  const recentUtterances=[clean(current?.line,300),...recentTurns.flatMap(m=>String(m?.dialogue||'').split(/\s*\|\s*/).map(x=>x.replace(/^[^:]{1,70}:\s*/,'')))].filter(Boolean);
  const previousPhysicalScene=priorScene&&typeof priorScene==='object'?priorScene:current;
  const savedSpace=body.playerSpace||continuity?.playerSpace||{};
  const sceneLabel=physicalLocation(previousPhysicalScene?.location,previousPhysicalScene?.label,current?.label,savedSpace.location)||'';
  const staleSpace=savedSpace.location&&savedSpace.location!=='unknown'&&sceneLocationChanged(savedSpace.location,sceneLabel);
  const inferredSpace=inferPlayerSpace(previousPhysicalScene?.text,sceneLabel);
  const playerSpace=recoverPhysicalDetails(cleanPlayerSpace(staleSpace?{wardrobe:savedSpace.wardrobe}:savedSpace,inferredSpace),previousPhysicalScene,recentMemory);
  if(sceneLabel)playerSpace.location=sceneLabel;
  else if(!physicalLocation(playerSpace.location))playerSpace.location='unknown';
  // A current run's outdoor scene cannot resurrect old hotel bedding from the
  // narrative memory archive. Old clients may omit blanketAuthorized.
  if(body.blanketAuthorized===false&&/\b(?:alley|street|rooftop|garden|sidewalk|corridor|stairwell|schoolyard)\b/i.test(String(current?.label||'')))
    playerSpace.covering='none';
   // A deliberate physical action outranks a stale unconscious flag from an
   // older save. Keep the location and pose; narrate recovery in this beat.
   const activePlayerTurn=!isDirectorTurn&&/\b(?:aim|aiming|point|grab|grabs|grabbing|raise|raises|raising|reload|reloading|shoot|shooting|fire|firing|stand|standing|walk|walking|run|running|reach|reaching|wake|waking|regain|regaining)\b/i.test(playerPhysicalText);
   const intentionallyInactive=/\b(?:snor|snoring|sleep|sleeping|passed? out|unconscious|knocked out)\b/i.test(latestAction)&&!/\b(?:wake|waking|regain|regaining)\b/i.test(latestAction);
   const playerRecoveredNow=!intentionallyInactive&&activePlayerTurn&&/^(?:asleep|unconscious)$/.test(playerSpace.consciousness);
   if(playerRecoveredNow){
     playerSpace.consciousness='awake';
     if(playerSpace.posture==='lying')playerSpace.posture='half-reclining';
   }
  const resolvedConflicts=Array.isArray(body.resolvedConflicts)?body.resolvedConflicts.slice(-15).map(x=>clean(x,60).toLowerCase()):[];
  const exhaustedEncounter=encounterOverstayed(previousPhysicalScene,recentMemory,body.ongoingEncounters);
  const forceEncounterEnd=!!exhaustedEncounter&&!resolvedConflicts.includes(exhaustedEncounter)&&!isDirectQuestion;
  const previousWeaponWarning=!isDirectQuestion&&(recentTurns.some(m=>isWeaponWarning(m?.dialogue))||isWeaponWarning(current?.line));
  const stalledBeats=recentTurns.slice(-5).filter(m=>{
    const t=clean(m?.result,330).toLowerCase();
    return /\b(?:closer|approach|loom|tense|tension|hesitat|breath|wait|watch|shadow|footsteps|shift|warning|wavering|dread)\b/.test(t)&&
      !/\b(?:struck|attacked|lunged|escaped|opened|closed|fell|collapsed|broke|grabbed|knocked|fired|ran|discovered)\b/.test(t);
  }).length;
  const actionTerms=(latestAction.toLowerCase().match(/[a-z]{4,}/g)||[]).filter(x=>!['with','the','then','into','from','this','that','takes','starts','preparing'].includes(x));
  const repeatingAction=actionTerms.length>=2&&recentTurns.some(m=>{
    const old=clean(m?.action,230).toLowerCase();
    return actionTerms.filter(term=>old.includes(term)).length>=Math.min(2,actionTerms.length);
  });
  const places=Array.isArray(recentLocations)?recentLocations.slice(-12).map(x=>clean(x,85).toLowerCase()):[];
  const place=clean(current?.label,85).toLowerCase();
  const stalledLocation=place&&places.filter(x=>x===place).length>=4&&/monster|attack|gun|shot|alarm|chase|danger|collapse|panic/i.test(String(current?.text||''));
  const activeDanger=!!exhaustedEncounter||stalledLocation||/\b(?:attack(?:ing|ed)?|combat|chase|ambush|enemy|monster|gunfire|fire alarm)\b/i.test(String(previousPhysicalScene?.text||''));
  const needsBreakthrough=isDirectorTurn||activeDanger&&(stalledBeats>=2||repeatingAction||stalledLocation);
  const verifiedDungeonRoll=roll&&typeof roll==='object'&&typeof roll.pass==='boolean'?{
    skill:clean(roll.skill,22),die:Number(roll.die)||0,bonus:Number(roll.bonus)||0,
    total:Number(roll.total)||0,dc:Number(roll.dc)||12,pass:roll.pass,
    blocked:roll.blocked===true,reason:clean(roll.reason,120),enemy:clean(roll.enemy,80),
    damage:Number.isFinite(Number(roll.damage))?Math.max(0,Math.min(9999,Number(roll.damage))):null,
    enemyHp:Number.isFinite(Number(roll.enemyHp))?Math.max(0,Number(roll.enemyHp)):null,
    enemyMaxHp:Number.isFinite(Number(roll.enemyMaxHp))?Math.max(0,Number(roll.enemyMaxHp)):null,
    victory:roll.victory===true
  }:null;
  const actionContract=[
    verifiedDungeonRoll?('AUTHORITATIVE DUNGEON CHECK: '+verifiedDungeonRoll.skill+' d20 '+verifiedDungeonRoll.die+' with modifier '+verifiedDungeonRoll.bonus+' gives '+verifiedDungeonRoll.total+' against DC '+verifiedDungeonRoll.dc+'. RESULT IS '+(verifiedDungeonRoll.pass?'SUCCESS':'FAILURE')+'. '+(verifiedDungeonRoll.blocked?'BLOCKED because '+verifiedDungeonRoll.reason+'. No unowned item appears or gets used.':verifiedDungeonRoll.pass?'Narrate a real, immediate success of the attempted action.':'Narrate an actual failure; a sword swing misses, a shot does not hit, and a failed trap disarm does not open the device.')+' '+(verifiedDungeonRoll.enemy?'Enemy '+verifiedDungeonRoll.enemy+' took '+verifiedDungeonRoll.damage+' damage and has '+verifiedDungeonRoll.enemyHp+'/'+verifiedDungeonRoll.enemyMaxHp+' HP left. '+(verifiedDungeonRoll.victory?'The enemy is defeated; do not keep it fighting.':'The enemy remains active unless HP is zero.'):'')+' This checked outcome overrides creative improvisation. Never contradict it in narration, dialogue, image prompt, or itemEvents.'):'',
    isDirectorTurn?'HIGHEST PRIORITY DIRECTOR CONTROL: The latest input is an OUT-OF-STORY permanent world edit, not player speech or a physical action. Establish the specified change immediately in the very next scene. If enemy forces run out, there are no hidden reserve troops or renewed waves. Characters must respond to the changed facts and the plot must move past the old repetitive conflict. Never assign the director instruction to the protagonist.':'',
    mixedRoleplay?'MIXED ROLEPLAY: the player entered starred PHYSICAL ACTIONS and unstarred SPOKEN WORDS in one turn. Physical actions, in order: '+performedStages.join(' THEN ')+'. Exact player speech: '+spokenBetweenStages+'. Treat both types separately without changing actors; speech does not cancel actions. Never rewrite player words as NPC dialogue. Include the spoken words in the narration and have another character react to their meaning.':'',
    playerRecoveredNow?'PLAYER RECOVERY: the old saved body state says unconscious, but the player now takes a deliberate conscious action. Briefly show '+protagonist+' regaining awareness before performing that action. Keep the same location and furniture. Do not call them unconscious in dialogue.':'',
    'PER-SAVE PHYSICAL CONTINUITY: This scene belongs ONLY to its own saved story. A blanket, bedding and intimate pose from an earlier room must NOT migrate to a rooftop, alley or other location unless someone demonstrably carries the object. Do not invent an unowned blanket. Clothing, people and items remain specific to this run.',
    body.blanketAuthorized===false?'CURRENT SAVE OBJECT CHECK: No blanket has been established as available in this outdoor scene. Do not draw, mention, wear or place anyone under a blanket unless the player explicitly introduces one through this turn.':'',
     reloadingOnly?'The player physically attempts to RELOAD their own weapon now. Show whether the available ammunition permits it, and account for expended ammunition without inventing extra bullets. Reloading never means the weapon fired.':'',
    npcOrder&&npcOrder.playerPhysicalBefore?'MIXED ACTOR ROLE LOCK: '+protagonist+' is physically '+npcOrder.playerPhysicalDescription+'. The player ALSO orders '+spokenRecipient+' to '+npcOrder.requestedAction+'. ONLY '+spokenRecipient+' may perform the ordered action. Never redirect the NPC weapon, order or target toward '+protagonist+' without an already-established hostile betrayal. React to both parts of the turn in sequence.':'',
    isSpokenTurn?'SPEECH TURN ROLE LOCK: '+protagonist+' is ONLY SAYING these words aloud, not performing any action contained in them. The requested actor is '+spokenRecipient+'. An imperative is an ORDER to that other person, never a description of '+protagonist+' doing it. The addressee may comply if able, resist, hesitate for a concrete reason, or be interrupted. Never give the addressee action to the player; never assign the commanded physical action to '+protagonist+' merely because they told someone else to. The recipient decides whether they can comply, resist, or ask for clarification.':'',
    isDirectQuestion?'QUESTION ANSWER PRIORITY: Another character must respond to the meaning of the LATEST spoken question before discussing older conflicts; if they do not know the answer, they must clearly say so and give what they actually know. Never answer an unrelated previous command.':'',
    whyQuestion?'THE PLAYER ASKS WHY. The NPC must give a concrete reason for the specific situation asked about, or admit they cannot explain it and give the actual obstacle. A vague reassurance, romantic slogan, teasing deflection, or “I am not going anywhere” does NOT answer why. Put the explanation in the first NPC reply, before any affectionate aside, in one short natural sentence.':'',
    forceEncounterEnd?'ENCOUNTER END REQUIRED: the same '+exhaustedEncounter+' have occupied too many consecutive scenes. In THIS beat resolve their current attack through a credible retreat, defeat, surrender, escape, secured barricade or exhaustion of forces. No surprise replacement wave. Show decisive initiative from the NPCs actually present in this save, while respecting the established consciousness of the protagonist. Then shift to aftermath or a genuinely new problem.':'',
    needsBreakthrough?'THIS STORY IS LOOPING: the player has already attempted a similar action or recent beats stalled in the same danger. Resolve the attempted action NOW. An enemy must be attacked or retaliate, a barrier must be crossed or break, or the group must escape or lose ground for a tangible reason. Do not reset to a warning, another person raising a gun, hesitation, a trembling hand, or dust shaking the corridor. The first narrative sentence MUST change the tactical situation.':'',
    previousWeaponWarning?'An NPC has ALREADY issued a warning about firing. That topic is closed: no more warnings, no more discussions of plans or risk. Advance with a silent choice, new physical action or novel discovery instead.':'',
    aimingOnly?'The player is ONLY AIMING OR PREPARING. No gunshot, muzzle flash, recoil, discharged bullet, triggered alarm, or killed target occurs yet. Other actors and the target still react physically to the threat.':'',
    quietRequested?'The player recently demanded silence. Other characters communicate silently with eye contact, small gestures or a brief whisper if absolutely necessary; they do not loudly lecture or shout.':'',
    isDirectorTurn?'The protagonist performs NO unrequested action; the instructed world change is the observable event.':isSpokenTurn?'The only player action on this turn is speaking. The next observable consequence must come from the addressee or another independent actor.':npcOrder?'The player performs only the physical action they explicitly described. The ordered NPC decides and performs the separate requested act.':'Treat the latest physical action as an attempt with exact timing. Never substitute advice, a delay, or a different player action for its immediate physical effect.',
    'If a character has already warned the player about something, do not repeat the warning in different words; make that character act, choose, hesitate visibly, help, obstruct or change position.',
    'Advance through a context-appropriate consequence. During ordinary conversations, a specific answer, changed understanding, credible reaction or new detail about the current topic is enough. Do not invent danger, interruptions or a new room to force progress. During active danger, use concrete consequences rather than repeated warnings.',
    resolvedConflicts.length?'ALREADY RESOLVED ENCOUNTERS: '+resolvedConflicts.join(', ')+'. Do not resume those same fights or spawn more of the identical enemies; choose aftermath or unrelated new developments.':'',
    playerSpace.consciousness==='unconscious'?'BODY LOCATION LOCK: the protagonist is unconscious on '+playerSpace.surface+' at '+playerSpace.location+'. They cannot talk, stand, fight or move themselves. Never shift the body onto a couch or bed unless a NAMED character visibly carries or moves them there and narration explains it. Camera movement does not relocate bodies. NPCs may resolve conflicts while the player stays unconscious.':'',
     'VISUAL TABLEAU LOCK: '+JSON.stringify(playerSpace)+'. Physical contact, orientation, companion, shared blanket, and wardrobe persist until a described action changes them. If two people are lying together under one blanket, depict both lying under the SAME blanket, not sitting upright uncovered.',
    'Respect real causality and the senses of the cast. A weapon being aimed is not a shot; a fire alarm only sounds if activated, and a monster learns information only if it can perceive it.'
  ].filter(Boolean).join(' ');
  const naturalContinuation=/^(?:let the next story beat happen naturally|continue(?: the story)?|next scene)/i.test(latestAction);
  const recentEvents=Array.isArray(recentMemory)?recentMemory.slice(isDirectQuestion?-4:-8).map(m=>({
    action:clean(m?.action,200),result:clean(m?.result,330),
    dialogue:isWeaponWarning(m?.dialogue)?'[A warning about shooting was already said; do not repeat it.]':clean(m?.dialogue,310)})):[];
  const currentText=typeof current?.text==='string'?current.text:'';
  const sceneMarker='SCENE JUST BEFORE ACTION: ';
  const originalSceneText=currentText.includes(sceneMarker)?currentText.slice(currentText.lastIndexOf(sceneMarker)+sceneMarker.length):currentText;
  const actualPreviousScene=priorScene&&typeof priorScene==='object'?{
    label:clean(priorScene.label,110),text:clean(priorScene.text,850),
    line:clean(priorScene.line,310),speaker:clean(priorScene.speaker,75)}:{
    label:clean(current?.label,110),text:clean(originalSceneText,850),
    line:currentText.includes(sceneMarker)?'':clean(current?.line,310),speaker:clean(current?.speaker,75)
  };
  actualPreviousScene.label=sceneLabel||'Unknown physical location';
  const sceneState={label:actualPreviousScene.label,speaker:actualPreviousScene.speaker,line:actualPreviousScene.line,text:actualPreviousScene.text};
  const recentConversations=(Array.isArray(body.recentConversations)?body.recentConversations:[]).slice(-7).map(turn=>({mode:clean(turn?.mode,20),target:clean(turn?.target||turn?.to,70),player:clean(turn?.player,300),responses:(Array.isArray(turn?.responses)?turn.responses:Array.isArray(turn?.replies)?turn.replies:[]).slice(0,3).map(r=>typeof r==='string'?{utterance:clean(r,330)}:{speaker:clean(r?.speaker,70),text:clean(r?.text,260)})}));


  const notes=Array.isArray(continuity?.memories)?continuity.memories.slice(-9).map(m=>({title:clean(m?.title,90),action:clean(m?.action,180),event:clean(m?.narrative,300)})):[];
  const relations=Array.isArray(continuity?.relationships)?continuity.relationships.slice(0,15).map(p=>({name:clean(p?.name,65),status:clean(p?.status,50),trust:Number(p?.trust)||0,friendship:Number(p?.friendship)||0,romance:Number(p?.romance)||0})):[];
  const carried=Array.isArray(continuity?.carried)?continuity.carried.slice(0,35).map(i=>({name:clean(i?.name,100),quantity:Math.max(1,Math.min(999,Number(i?.quantity)||1)),location:clean(i?.location,30)})):[];
  const npcHeld=Array.isArray(continuity?.npcHeld)?continuity.npcHeld.slice(0,25).map(h=>({person:clean(h?.person,65),items:Array.isArray(h?.items)?h.items.slice(0,25).map(i=>({name:clean(i?.name,100),quantity:Math.max(1,Math.min(999,Number(i?.quantity)||1)),location:clean(i?.location,30)})).filter(i=>i.name):[]})).filter(h=>h.person&&h.items.length):[];
  const onGround=Array.isArray(continuity?.onGround)?continuity.onGround.slice(0,25).map(i=>({name:clean(i?.name,100),quantity:Math.max(1,Math.min(999,Number(i?.quantity)||1))})).filter(i=>i.name):[];
  const itemContract='ITEM OWNERSHIP IS CANON: the player has ONE inventory: carried. NPCs own the objects in npcHeld; ground objects appear in onGround. Holding or using an object does not remove it from inventory. PEOPLE, body parts and gestures such as holding hands are NEVER inventory items. Do not duplicate an item merely because it is mentioned twice. An object transfers only when a completed pickup, gift, theft or drop actually occurs; then return itemEvents with type, exact item name, from and to owner, quantity. Never assign the player an NPC-held item without a depicted handoff. Spoken orders alone do not transfer objects. Return itemEvents:[] when nothing changes.';
  const allowed=(Array.isArray(availableScenes)?availableScenes:[]).filter(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(id)).slice(0,50);
  const openingMode=['classic','slow','action','connection','custom'].includes(opening?.mode)?opening.mode:null;
  const openingDirection=clean(opening?.direction,350);
  const openingGuide=openingMode?'This is the FIRST scene of a NEW playthrough, not a continuation. Requested start: '+({classic:'faithful original introduction',slow:'slow-burn daily life',action:'immediate danger',connection:'meaningful first encounter',custom:'player-directed situation'}[openingMode])+'. '+openingDirection:'';
  const declaredAge=storyAge!==null&&storyAge!==undefined&&storyAge!==''?Number(storyAge):null;
  const age=Number.isInteger(declaredAge)&&declaredAge>=0&&declaredAge<=100?declaredAge:/my life[^.]*seventeen/i.test(String(story||''))?17:Number(audience?.age);
  const teen=!(Number.isInteger(age)&&age>=18&&age<=100);
  const mature=!teen&&audience?.mature===true;
  const audienceGuide=teen?'No sexual content or graphic violence.':mature?'Serious horror, romance and violence are okay, but no explicit sex or extreme gore.':'No explicit content.';
  const adultRomanceStory=!teen&&(/\b(?:ecchi|ecci|velvet roommates)\b/i.test(String(story||'')+' '+String(genre||''))||/silk\s*(?:&|and)\s*starlight/i.test(String(story||'')));
  const adultRomanceCanon=adultRomanceStory?'ADULT SIDE STORY CANON: All characters involved in romance are adults aged 18 or older, including university classmates; an academy is an adult university-level academy, not a secondary school. Maintain their established ages if over 18. This is an adult romance with playful teasing and consent, never explicit sexual acts.':'';
  const premise=clean(storyPremise||openingDirection||'',800);
  const themeText=(premise+' '+String(genre||'')+' '+String(story||'')).toLowerCase();
  const romantic=/\b(?:ecchi|ecci|romance|romantic|romcom|love story|dating)\b/i.test(themeText);
  const requestedDanger=/\b(?:apocalypse|zombie|outbreak|horror|monster|survival|war|battle)\b/i.test(themeText);
  const genreContract=romantic?
    'GENRE LOCK — ROMANCE IS THE MAIN PLOT. '+(teen?
      'The characters are minors, so make this an age-appropriate coming-of-age school romance: crushes, awkward conversations, mutual respect, heartfelt choices, humor and growing trust. No sexualization, fanservice nudity or sexual situations.':
      'Make this a playful romantic comedy with distinct chemistry, teasing, emotional intimacy, mutual agency and non-explicit romantic tension.')+
    (requestedDanger?' Other requested genres may coexist, but romantic character relationships must remain central.':
      ' Do not introduce monsters, guns, apocalypses, chases or survival-horror danger unless the player explicitly asks for them or such a crisis is already an established, ongoing part of THIS story.')+
    ' The actual player premise is: '+premise:
    'GENRE LOCK — preserve the requested premise and genre, not a generic thriller. Player premise: '+premise;
  const questionContract=currentQuestionKind==='situation'?questionCorrection({questionKind:currentQuestionKind}):whoQuestion?
    'The latest question is WHO? The immediate reply must directly address the identity of the person or thing referred to in the last scene. If no character knows, have them explicitly say they do not know and describe observable evidence. Never substitute a reply about a weapon, an old command or a different question.':
    whyQuestion?'The latest question is WHY? Give an actual explanation for the questioned circumstance in the first NPC line. If the player asks why someone is sharing their bed, answer what caused that situation; generic reassurance alone is not an answer.':
    isDirectQuestion?questionCorrection({questionKind:currentQuestionKind}):'';
  const request={
    allowed,current:sceneState,priorScene:actualPreviousScene,questionKind:currentQuestionKind,playerSpace,forceEncounterEnd,exhaustedEncounter,recentUtterances,previousWeaponWarning,verifiedDungeonRoll,isSpokenTurn,isDirectorTurn,isNpcOrder:!!npcOrder,requestedNpcAction:npcOrder?.requestedAction||'',aimingOnly,whoQuestion,whyQuestion,protagonist,spokenRecipient,latestAction,mixedRoleplay,spokenBetweenStages,playerRecoveredNow,
    blanketAuthorized:body.blanketAuthorized===true?true:body.blanketAuthorized===false?false:null,
    payload:{
      model:process.env.OPENAI_STORY_MODEL||'gpt-4.1-mini',
      instructions:`Write the very next beat of an ORIGINAL emotionally thrilling anime story, ${String(story||'').slice(0,130)} (${String(genre||'').slice(0,90)}), starring ${protagonist}. The latest PLAYER TURN in the context is highest priority. Actor ownership is mandatory: ${isSpokenTurn?'the player '+protagonist+' SPEAKS ONLY; '+spokenRecipient+' is the intended recipient and potential physical actor.':npcOrder?'the player continues only their explicitly stated physical action while '+spokenRecipient+' separately handles the order to '+npcOrder.requestedAction+'.':'the player can attempt their described physical action.'} GENRE AND TOPIC: ${genreContract} ${adultRomanceCanon} ${questionContract} SCENE CAUSALITY: ${actionContract} PHYSICAL CONTINUITY: Ground, bed, couch, location, posture, companion, touch, relative pose, shared blanket, wardrobe and consciousness persist across scenes. Moving an unconscious protagonist requires a named mover and narrated physical transfer. Preserve faces, body build, clothing and proportions between images. Each scene must have a fresh consequence. No recycled warning or drawn-out repeated conflict. ${naturalContinuation?'No new player action: let NPC decisions naturally advance the scene.':isSpokenTurn?'Show the player uttering the words NOW. Commands address other characters; the protagonist does NOT physically execute them. Show the addressee reacting independently.':npcOrder?'Show the player continuing ONLY the explicitly stated physical activity while the addressee handles the separate ordered action. No friendly-fire redirection toward the driver.':'Show the exact attempted player physical action taking effect NOW; an attempted action can fail or be interrupted for a concrete physical reason but must NEVER be quietly ignored, endlessly delayed, or replaced by a different action.'} Characters react with independent goals, distinctive voices, resistance or subtext, rather than bland reassurance. Continue the actual scene, not the introduction, and let consequences matter. On each turn make a meaningful consequence appropriate to the scene. A natural conversation can progress through a direct answer or changed understanding; do not force a tactical event into everyday life. CURRENT ROOM AND CAST: use current.label and current.text as present reality. Room is a physical location, never an age or chapter label. Ordinary dialogue or gestures do not change the room, furnishings, lighting, weather or any character's outfit. Keep the cast bible's CURRENT OUTFIT unchanged; clothing can change only through an explicitly narrated completed action, not merely an intention or a spoken reference. Old memories and previous conversations are past events, not current room occupants or props. Keep the dialogue about what the present characters can see, hear, know or were just asked. The story is allowed to surprise the player; simple approaching footsteps, renewed warnings and static dread are NOT enough. React proportionally to danger; don't replace urgent decisions with poetic suspense. Do not recycle any previous warning, protest, plea, conversational question, or dialogue from recentEvents, lastSpeech, or the previous scene. In danger, characters prioritize survival actions over explaining obvious risks. When a player says they won't shoot or will wait, acknowledge that once, and move the plot physically forward. Never decide the protagonist's next action, thoughts, feelings, or words. ${openingGuide} Preserve character age, appearance, location, possessions and relationships; the cast bible is authoritative. Relevant long-term archived events are factual for this save but may not be known to every NPC; never disclose a secret to characters who did not witness or learn it. Locked director facts outrank generic creative improvisation. ${itemContract} If an NPC has already established a feasible course of action, do not invent a contradictory excuse to delay acting; make the scene progress. ${audienceGuide} ${bindingVisualPlan?'THE APP HAS ALREADY STARTED GENERATING THE REAL SCENE ART FROM THIS EXACT VISUAL MOMENT: '+bindingVisualPlan+'. Your narrative MUST show this physical moment, location and cast faithfully and immediately, with no contradiction; reveal surprising consequences through reactions and later sentences. The first visualPrompt must preserve this same action image without inventing a different moment.':'Create a concise visual plan for the immediate attempted player action.'} Return one JSON object whose FIRST key is "visualPrompt" (25–45 words: current location, present characters, interacting objects, action and immediate NPC reaction; include shot framing, no generic face portrait). The first visualPrompt must specify every actually visible person by stable name and gender, which one holds each weapon, and which character physically acts. Do not invent an unrelated face or switch the NPC\'s gender or outfit. Weapon identity is locked to established ownership and the actual narrated action: a handgun cannot turn into pepper spray, and an extra gun cannot appear without a narrated pickup or transfer. Dialogue text must contain spoken words only; put gestures or emotions in the emotion field, never in asterisks within spoken text. After this first field, return "speaker", "line", "narrative" (1–2 short action-forward sentences with a concrete consequence, primarily about OTHER characters), "dialogue" (0–2 objects with speaker, text and emotion; each distinct and never repeating earlier warnings), "playerSpace" (object with location, surface, posture, consciousness, orientation, companion, contact, covering, wardrobe; preserve every field until an explicit physical action changes it), "wardrobeChanges" (array, normally empty; only completed clothing changes, each with name, outfit (complete resulting clothing), evidence (exact short quote from narrative naming the wearer and change); never infer a change from dialogue), "title", "label" (real location), "mood", "decisionPoint" (boolean), "itemEvents" (array of completed item ownership or carry-location changes), and "choices" (0–3 specific objects with label and next ONLY when a decision is necessary). Keep the same visible people and environment. Do not invent player dialogue or alter the chosen action. Allowed next IDs: ${allowed.join(', ')||String(scene||'start')}; do not invent IDs. No preannounced outcomes in choice labels. Output valid JSON only.`,
      input:'Return a valid JSON object only. ACTOR ROLES: '+JSON.stringify({player:protagonist,playerMode:isSpokenTurn?'SPEECH ONLY':npcOrder?'MIXED PHYSICAL + NPC ORDER':'PHYSICAL ATTEMPT',spokenRecipient:spokenRecipient||null,requestedNpcAction:npcOrder?.requestedAction||null})+'\nCAUSAL ACTION CONTRACT: '+actionContract+'\nPLAYER TURN — perform or react to THIS first: '+JSON.stringify({latestAction,actionMode:isSpokenTurn?'Say':isDirectorTurn?'Direct':'Do',playerTurn:Array.isArray(playerTurn)?playerTurn.slice(0,6):[],naturalContinuation})+'\nStory state and continuity: '+JSON.stringify({
        scene:String(scene||'').slice(0,90),current:sceneState,actualPreviousScene,genre:clean(genre,110),storyPremise:premise,latestAction,lastSpeech,latestMode:isSpokenTurn?'Say':isDirectorTurn?'Direct':'Do',directorNote:clean(direction,450),recentEvents,recentHistory:(history||[]).slice(-8),
        recentDecisions:(recentDecisions||[]).slice(-8),recentConversations,
        continuity:{memories:notes,relationships:relations,carried,npcHeld,onGround,playerName:protagonist,playerSpace,resolvedConflicts},
        castBible:clean(castBible,1500),rememberedEvents,playerSpace,exhaustedEncounter,resolvedConflicts,bindingVisualPlan,choiceMeta:choiceMeta||null,roll:roll||null,opening:openingMode?{mode:openingMode,direction:openingDirection}:null,
        storyAge:Number.isFinite(Number(storyAge))?Number(storyAge):null,inventory,power,focus}),
      text:{format:{type:'json_object'}}
    }
  };
  // An older client still provides Director notes in direction; newer clients
  // additionally send actionMode=Direct and permanent facts per save.
  const canon=Array.isArray(body.directorFacts)?body.directorFacts.slice(-20).map(x=>clean(x,210)):[];
  if(canon.length)request.payload.input+='\nCANONICAL DIRECTOR WORLD FACTS, NEVER REVERSE: '+JSON.stringify(canon);
  if(isDirectorTurn){
    request.payload.instructions='DIRECTOR MODE IS NOT A PLAYER ACTION. Apply the exact world change in the very next beat and make the scenario move forward. No additional steps, substitute enemies or artificial conflict extension. Use 1–2 short action-forward narrative sentences and no more than two concise NPC reactions. '+request.payload.instructions;
    request.payload.input='\nDIRECTOR COMMAND, IMMEDIATE AND PERMANENT: '+latestAction+
      '\nAny prior wording about a physical player attempt is inapplicable to this director turn.\n'+request.payload.input
        .replace(/"playerMode":"PHYSICAL ATTEMPT"/g,'"playerMode":"DIRECTOR CHANGE"')
        .replace(/"actionMode":"Do"/g,'"actionMode":"Direct"')
        .replace(/"latestMode":"Do"/g,'"latestMode":"Direct"');
  }else request.payload.instructions='Keep the beat tight: at most two short sensory/action sentences plus one concrete NPC reaction. Do not carry out extra unrequested player actions or stretch one confrontation into many scenes. '+request.payload.instructions;
  return request;
}
function normalizeStory(raw,source){
  const result=JSON.parse(raw);
  if(!result||typeof result!=='object')throw Error('No story object in response');
  const choices=Array.isArray(result.choices)?result.choices.filter(x=>x&&typeof x.label==='string'&&source.allowed.includes(x.next)).slice(0,6):[];
  let narrative=String(result.narrative||'').slice(0,650);
  // A short physical attempt must not vanish just because the NPC takes action.
  // Restore only the specified aim and target, never assume a gunshot or new gear.
  const aimedAt=String(source.latestAction||'').match(/\b(?:at|towards?|on)\s+((?:the\s+)?[^.,!?*]{2,55})/i);
  const playerName=String(source.protagonist||'You').replace(/[^A-Za-z0-9 '-]/g,'').trim()||'You';
  const playerEscaped=playerName.replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  const playerAimed=new RegExp('\\b(?:'+playerEscaped+'|you|your)\\b[^.!?]{0,95}\\b(?:aim\\w*|point\\w*|level\\w*|sight\\w*|stead\\w*|line\\w* up)\\b','i');
  const missingAim=source.aimingOnly&&aimedAt&&!playerAimed.test(narrative);
  if(missingAim)narrative=(playerName+' steadies their aim on '+aimedAt[1].trim()+'. '+narrative).slice(0,650);
   // Preserve the speech portion of mixed speech+physical turns. It belongs
   // to the player, never to the NPC's dialogue slot.
   if(source.mixedRoleplay&&source.spokenBetweenStages){
     const speech=source.spokenBetweenStages.replace(/[“”"]/g,'').trim().slice(0,250);
     const normalized=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
     if(speech&&!normalized(narrative).includes(normalized(speech)))
       narrative=(playerName+' says, “'+speech+'” '+narrative).slice(0,650);
   }
  if(narrative.trim().length<35)throw Error('AI did not create a full next scene');
  const spokenOnly=value=>clean(value,300).replace(/^(?:\s*\*[^*\n]{2,65}\*\s*)+/g,'').trim();
  let dialogue=Array.isArray(result.dialogue)?result.dialogue
    .filter(d=>d&&typeof d.speaker==='string'&&typeof d.text==='string')
    .slice(0,2).map(d=>({speaker:clean(d.speaker,65),text:spokenOnly(d.text).slice(0,200),
      emotion:clean(d.emotion,40)})).filter(d=>d.speaker&&d.text):[];
  if(source.previousWeaponWarning){
    dialogue=dialogue.map(d=>({...d,text:isWeaponWarning(d.text)?removeRepeatedWeaponWarning(d.text):d.text})).filter(d=>d.text);
  }
  const generatedSpeaker=clean(result.speaker,80);
  const speaker=(source.isSpokenTurn&&generatedSpeaker.toLowerCase()===String(source.protagonist||'').toLowerCase()?
    dialogue[0]?.speaker||source.spokenRecipient||'Narrator':generatedSpeaker||dialogue[0]?.speaker||source.current?.speaker||'Narrator').slice(0,80);
  const lineRaw=spokenOnly(source.previousWeaponWarning&&isWeaponWarning(result.line)?removeRepeatedWeaponWarning(result.line):result.line);
  const words=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const said=words(source.latestAction),lineWords=words(lineRaw);
  const playerEcho=source.isSpokenTurn&&said.length>3&&(lineWords===said||lineWords.endsWith(' '+said));
  const itemEvents=Array.isArray(result.itemEvents)?result.itemEvents.slice(0,12)
    .filter(e=>e&&typeof e==='object'&&clean(e.item,100)&&/^(?:transfer|pickup|take|give|drop|discard|move|equip|store)$/i.test(clean(e.type||'transfer',20)))
    .map(e=>({type:clean(e.type||'transfer',20),item:clean(e.item,100),
      from:clean(e.from,65)||'world',to:clean(e.to,65)||'world',
      quantity:Math.max(1,Math.min(99,Math.floor(Number(e.quantity)||1))),location:clean(e.location,25)})):[];
  const tokens=value=>String(value||'').toLowerCase().replace(/[’‘]/g,"'").replace(/\b(you|we|they|i)'re\b/g,'$1 are').match(/[a-z]{2,}/g)||[];
  const seenWords=(source.recentUtterances||[]).map(tokens);
  const repeats=value=>{
   const current=tokens(value),now=new Set(current.filter(word=>word.length>=3));
   return now.size>=3&&seenWords.some(words=>{
    const before=new Set(words.filter(word=>word.length>=3));
    const highOverlap=before.size>=3&&[...now].filter(word=>before.has(word)).length/Math.min(now.size,before.size)>=0.7;
    // Catch recycled refrains embedded in otherwise rephrased replies:
    // "you're stuck with me" must not be reused across scene after scene.
    const longPhrases=new Set();
    for(let i=0;i+3<words.length;i++)longPhrases.add(words.slice(i,i+4).join(' '));
    const sameRefrain=current.some((_,i)=>i+3<current.length&&longPhrases.has(current.slice(i,i+4).join(' '))&&
      current.slice(i,i+4).some(word=>word.length>=4));
    return highOverlap||sameRefrain;
   });
  };
  const originalDialogueCount=dialogue.length;
  dialogue=dialogue.filter(d=>!repeats(d.text)).map(d=>({...d,text:d.text.slice(0,170)}));
  const filteredLine=repeats(lineRaw)||dialogue.some(d=>d.text.trim().toLowerCase()===lineRaw.trim().toLowerCase())?'':lineRaw;
  const playerSpace=cleanPlayerSpace(result.playerSpace,source.playerSpace);
  const priorRoom=physicalLocation(source.current?.label,source.playerSpace?.location);
  const nextRoom=physicalLocation(result.label,result.playerSpace?.location,priorRoom)||'Unknown physical location';
  const relocated=sceneLocationChanged(priorRoom,nextRoom);
  playerSpace.location=nextRoom;
  if(source.playerSpace?.wardrobe&&source.playerSpace.wardrobe!=='unknown'&&!wardrobeChanged(narrative))playerSpace.wardrobe=source.playerSpace.wardrobe;
  if(relocated){
    playerSpace.location=nextRoom;
    if(!blanketTransported(source.latestAction+' '+narrative))playerSpace.covering='none';
    if(!result.playerSpace?.surface||result.playerSpace.surface==='unknown')playerSpace.surface='unknown';
    if(!result.playerSpace?.posture||result.playerSpace.posture==='unknown')playerSpace.posture='unknown';
    if(!result.playerSpace?.orientation||result.playerSpace.orientation==='unknown')playerSpace.orientation='unknown';
    if(!result.playerSpace?.contact||result.playerSpace.contact==='unknown')playerSpace.contact='none';
  }
  if(source.blanketAuthorized===false&&
      /\b(?:alley|street|rooftop|garden|sidewalk|corridor|stairwell|schoolyard)\b/i.test(String(result.label||source.current?.label||''))&&
      !blanketTransported(source.latestAction))playerSpace.covering='none';
  const wardrobeChanges=(Array.isArray(result.wardrobeChanges)?result.wardrobeChanges:[]).slice(0,8).map(e=>({name:clean(e?.name,70),outfit:clean(e?.outfit,150),evidence:clean(e?.evidence,220)})).filter(e=>e.name&&e.outfit&&e.evidence&&narrative.includes(e.evidence)&&wardrobeChanged(e.evidence));
  return {speaker,line:playerEcho?'':filteredLine,narrative,dialogue,choices,itemEvents,playerSpace,wardrobeChanges,
    repeatedNpcReply:source.isSpokenTurn&&originalDialogueCount>0&&dialogue.length===0,
    resolvedConflict:source.forceEncounterEnd&&encounterEnded(narrative)?source.exhaustedEncounter:'',
    title:clean(result.title,110),label:nextRoom,
    mood:clean(result.mood,60),decisionPoint:result.decisionPoint===true,
    visualPrompt:(missingAim?(playerName+' aims at '+aimedAt[1].trim()+'. '):'')+clean(result.visualPrompt,430).slice(0,missingAim?350:430)};
}
function dungeonOutcomeDrift(result,source){
  const check=source.verifiedDungeonRoll;
  if(!check)return false;
  const narrative=[result.narrative,result.visualPrompt,result.line,...(result.dialogue||[]).map(d=>d.text)].join(' ');
  const player=String(source.protagonist||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  const actor=player?'(?:you|'+player+')':'you';
  const namedEnemy=String(check.enemy||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  const attack=/\b(?:swing|slash|stab|strike|attack|punch|kick|shoot|fire)\b/i.test(source.latestAction||'');
  if(check.blocked){
    const used=new RegExp('\\b'+actor+'\\b[^.!?]{0,35}\\b(?:swings?|slashes?|stabs?|fires?|shoots?|draws?|wields?)\\b','i');
    const denied=/\b(?:cannot|can.t|couldn.t|unable|no (?:sword|gun|rifle|pistol|bow|weapon)|empty hands|unarmed|tries? to|attempts? to|fails? to|without a)\b/i;
    if(used.test(narrative)&&!denied.test(narrative))return true;
    if((result.itemEvents||[]).some(e=>/^(?:pickup|take|equip)$/i.test(String(e.type||''))&&
       /\b(?:sword|dagger|bow|gun|rifle|pistol|axe|spear|hammer)\b/i.test(String(e.item||''))))return true;
  }
  if(!namedEnemy)return false;
  if(check.victory){
    const stillFighting=new RegExp('\\b'+namedEnemy+'\\b[^.!?]{0,90}\\b(?:still\\s+(?:stands?|fights?)|(?:continues?|keeps?)\\s+(?:fighting|attacking)|gets?\\s+back\\s+up|lunges?\\s+again|attacks?\\s+again)\\b','i');
    if(stillFighting.test(narrative))return true;
  }else if(Number(check.enemyHp)>0){
    const dead=new RegExp('\\b'+namedEnemy+'\\b[^.!?]{0,80}\\b(?:dies?|dead|lifeless|slain|is defeated|collapses? dead)\\b','i');
    if(dead.test(narrative))return true;
  }
  if(attack&&!check.pass){
    const hit=new RegExp('\\b'+actor+'\\b[^.!?]{0,90}\\b(?:hits?|wounds?|injures?|pierces?|impales?|kills?|slays?)\\s+(?:the\\s+)?'+namedEnemy+'\\b','i');
    const claimedDamage=new RegExp('\\b'+namedEnemy+'\\b[^.!?]{0,60}\\b(?:takes?|suffers?)\\s+\\d+\\s+(?:damage|hp)\\b','i');
    if(hit.test(narrative)||claimedDamage.test(narrative))return true;
  }
  return false;
}
function commandMisassignedToPlayer(result,source){
  if(!(source.isSpokenTurn||source.isNpcOrder)||!source.protagonist)return false;
  const command=String(source.latestAction||'').toLowerCase();
  const weaponCommand=/\b(?:unload|empty|shoot|fire|blast|spray|pull the trigger)\b/.test(command);
  const physicalCommand=/\b(?:open|close|grab|throw|attack|hit|pull|push|stab|cut|run|move)\b/.test(command);
  if(!weaponCommand&&!physicalCommand)return false;
  const escaped=source.protagonist.replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  const wrongVerbs=weaponCommand?
    '(?:unloads?|empties|fires?|shoots?|blasts?|sprays?|pulls?\\s+(?:the\\s+)?trigger)':
    '(?:opens?|closes?|grabs?|throws?|attacks?|hits?|pulls?|pushes?|stabs?|cuts?|runs?|moves?)';
  const recipient=String(source.spokenRecipient||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  const otherActors='(?:classmate|monster|teacher|companion|friend|she|he|her|him|they|them'+(recipient?'|'+recipient:'')+')';
  const re=new RegExp('\\b(?:'+escaped+'|you)\\b(?:(?![.!?;]|\\b'+otherActors+'\\b).){0,75}\\b'+wrongVerbs+'\\b','i');
  return re.test(String(result.narrative||''))||re.test(String(result.visualPrompt||''));
}
function aimingFiredByPlayer(result,source){
 if(!source.aimingOnly||!source.protagonist)return false;
 const escaped=source.protagonist.replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
 const pattern=new RegExp('\\b'+escaped+'\\b(?:(?![.!?]|\\b(?:classmate|monster|teacher|friend)\\b).){0,85}\\b(?:fires?|shoots?|blasts?|discharges?|pulls?\\s+(?:the\\s+)?trigger|squeezes?\\s+(?:the\\s+)?trigger)\\b','i');
 return pattern.test(String(result.narrative||''))||pattern.test(String(result.visualPrompt||''));
}
function orderedNpcTurnsWeaponOnPlayer(result,source) {
  if(!source.isNpcOrder||!/\b(?:shoot|fire|aim|point|unload)\b/i.test(source.requestedNpcAction))return false;
  // Explicit self-targeting instructions are a different player choice.
  if(/\b(?:shoot|fire|aim|point)\b[^.!?]{0,40}\b(?:at|toward|on)\s+(?:me|myself)\b/i.test(source.latestAction))return false;
  const player=source.protagonist.replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  const name=String(source.spokenRecipient||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  const actor='(?:'+(name?name+'|':'')+'she|her|he|him|the\\s+(?:woman|girl|man|boy|classmate|companion))';
  const weapon='(?:gun|rifle|pistol|weapon|barrel|muzzle|sights|it)';
  const verb='(?:aims?|aimed|aiming|points?|pointed|pointing|trains?|trained|training|turns?|turned|turning|directs?|directed|redirects?|redirected|levels?|leveled)';
  const pattern=new RegExp('\\b'+actor+'\\b[^.!?;]{0,55}\\b'+verb+'\\b[^.!?;]{0,55}\\b'+weapon+'\\b[^.!?;]{0,45}\\b(?:at|on|towards?)\\s+(?:the\\s+)?(?:'+player+'|you|me|the\\s+driver)\\b','i');
  return [result.narrative,result.visualPrompt].some(value=>pattern.test(String(value||'')));
}
function whyResponseMissing(result,source){
 if(!source.whyQuestion)return false;
 // The first NPC reply is what the player hears first. A correct answer hidden
 // after an unrelated warning does not make the turn responsive.
 const reply=[...(result.dialogue||[]).map(d=>d.text),result.line].filter(Boolean)[0]||'';
 if(!reply.trim())return true;
 const honestUncertainty=/\b(?:don.t know|do not know|not sure|can.t explain|cannot explain|rather not say|won.t tell you)\b/i;
 if(honestUncertainty.test(reply))return false;
 const bedQuestion=/\b(?:in|on)\s+(?:a\s+|the\s+|my\s+|our\s+)?bed\b|\bbed with me\b/i.test(source.latestAction||'');
 if(bedQuestion){
  // A warning about someone at the door explains why the NPC stays alert.
  // It does NOT explain why the NPC got into or shares the player's bed.
  const sharedBedCause=/\b(?:bed|blanket|covers|duvet|quilt|cuddl\w*|snuggl\w*|spoon\w*|sleep|slept|asleep|lying (?:beside|with)|lay (?:beside|with)|next to you|beside you|with you|passed out|fainted|unconscious|collapsed|wounded|injured|hurt|shiver\w*|cold|warmth|you asked me|you invited me|couldn.t leave you|could not leave you|didn.t want to leave you|did not want to leave you|only one (?:bed|place to sleep)|no other (?:bed|place to sleep)|didn.t want (?:you|to be) alone|did not want (?:you|to be) alone|wanted to (?:hold|comfort) you|stayed (?:close|beside|next to) you)\b/i;
  if(!sharedBedCause.test(reply))return true;
  // "Stay still, we might have a visitor, so I'm not moving until it's safe"
  // contains a causal conjunction but never addresses the bed itself.
  const emptySafetyWarning=/\b(?:stay still|keep still|don.t move|do not move|might have (?:a )?visitor|someone(?:.s| is) (?:outside|at the door)|until (?:we|I) know it.s safe)\b/i;
  const bedSpecific=/\b(?:bed|blanket|covers|duvet|quilt|cuddl\w*|snuggl\w*|sleep|slept|lying|lay|beside you|next to you|with you|passed out|fainted|unconscious|injured|hurt|shiver\w*|cold|warmth|invited me|asked me)\b/i;
  return emptySafetyWarning.test(reply)&&!bedSpecific.test(reply);
 }
 const reason=/\b(?:because|since|so (?:you|I|we|that)|to (?:make|keep|watch|protect|help|check|comfort)|in order to|wanted to|needed to|had to|thought|worried|afraid|after (?:you|we)|when (?:you|we)|you (?:were|had|passed|fell)|I (?:wanted|needed|thought|chose)|I (?:couldn.t|could not|didn.t) (?:leave|sleep|want)|keeping watch|watching (?:the door|you)|I (?:like|love|care))\b/i;
 return !reason.test(reply);
}
function answeringNpc(source,result) {
 return [source.spokenRecipient,result.dialogue?.[0]?.speaker,result.speaker,source.current?.speaker]
  .map(value=>clean(value,65))
  .find(value=>value&&!/^(?:narrator|player|you|the person being addressed)$/i.test(value))||'';
}
function replaceFirstNpcAnswer(result,source,reply) {
 const speaker=answeringNpc(source,result);
 const answer=clean(reply,225);
 if(!speaker||answer.length<15)return result;
 const others=Array.isArray(result.dialogue)?result.dialogue.filter(d=>d?.speaker&&d.speaker.toLowerCase()!==speaker.toLowerCase()).slice(0,1):[];
 // The composer renders dialogue and line separately: never duplicate speech.
 return {...result,speaker,line:'',dialogue:[{speaker,text:answer,emotion:'earnest'},...others],repeatedNpcReply:false};
}
async function recoverWhyAnswer(result,source,options) {
 if(!source.whyQuestion||!whyResponseMissing(result,source))return result;
 const speaker=answeringNpc(source,result);
 // Sometimes the model already answered in the line or second dialogue, but
 // displayed a generic warning first. Promote a valid answer before paying for
 // another generation. Do not reassign another character's words.
 const utterances=[{speaker:result.speaker,text:result.line},...(result.dialogue||[])];
 for(const utterance of utterances) {
  if(String(utterance.speaker||'').toLowerCase()!==speaker.toLowerCase())continue;
  const candidate=replaceFirstNpcAnswer(result,source,utterance.text);
  if(candidate!==result&&!whyResponseMissing(candidate,source))return candidate;
 }
 try {
  // Repair only the missing response. Regenerating the entire scene repeatedly
  // made otherwise usable scenes fail after the second generic NPC warning.
  const answer=await client.responses.create({
   model:source.payload.model,
   max_output_tokens:180,
   instructions:'You write ONLY the first spoken reply from the named NPC to the exact latest WHY question. Respond directly in one natural sentence with a specific reason supported by the VERIFIED earlier scene or events. Do not comment on weapons or danger unless the question asks about them. If the facts do not establish why, explicitly admit which reason is unknown; never invent a motive or backstory. Return JSON only: {"reply":"..."}',
   input:JSON.stringify({npc:speaker,playerQuestion:source.latestAction,verifiedPreviousScene:source.actualPreviousScene,verifiedRecentEvents:(source.recentEvents||[]).slice(-4),currentDraftReply:(result.dialogue?.[0]?.text||result.line||'').slice(0,200)}),
   text:{format:{type:'json_object'}}
  },options);
  const parsed=JSON.parse(answer.output_text||'{}');
  const candidate=replaceFirstNpcAnswer(result,source,parsed.reply);
  if(candidate!==result&&!whyResponseMissing(candidate,source))return candidate;
 }catch(error) {
  // No private dialogue, story text, or credentials in server logs.
  console.warn('NightFall focused answer recovery unavailable',String(error?.name||'error').slice(0,40));
 }
 return result;
}
function contradictoryPlayerState(result,source){
  if(!source.playerRecoveredNow&&source.playerSpace?.consciousness!=='awake')return false;
  const name=String(source.protagonist||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
  if(!name)return false;
  const speech=[result.line,...(result.dialogue||[]).map(d=>d.text)].join('. ');
  const currentClaim=new RegExp("\\b"+name+"(?:['’]s| is| remains| still)?\\b[^.!?]{0,35}\\b(?:out cold|unconscious|passed out|knocked out|still asleep)\\b",'i');
  const newKnockout=/\b(?:knocked? (?:out|unconscious)|collapses? unconscious|passes? out|falls? unconscious)\b/i.test(result.narrative||'');
  return currentClaim.test(speech)||(!newKnockout&&result.playerSpace?.consciousness==='unconscious');
}
async function enforceCommandOwnership(result,source,options){
 const spatialError=spatialDrift(result,source)||tableauDrift(result,source);
 const coveringError=unauthorizedBlanket(result,source);
 const relocationError=unearnedRelocation(result,source);
 const encounterError=source.forceEncounterEnd&&!encounterEnded(result.narrative);
 const speechError=commandMisassignedToPlayer(result,source);
 const aimError=aimingFiredByPlayer(result,source);
 const friendlyFireError=orderedNpcTurnsWeaponOnPlayer(result,source);
 const npcReply=[result.line,...(result.dialogue||[]).map(d=>d.text)].join(' ');
 const topicError=source.whoQuestion&&/\b(?:gun|weapon|shoot|unload|ammunition)\b/i.test(npcReply)&&!/(?:who|whose|person|someone|identity|name|know who|not sure who|can't tell who)/i.test(npcReply);
 const whyError=whyResponseMissing(result,source);
 const unansweredError=questionNotAnswered(result,source);
 const repetitionError=!!result.repeatedNpcReply;
 const dungeonError=dungeonOutcomeDrift(result,source);
  const stateError=contradictoryPlayerState(result,source);
 if(!stateError&&!dungeonError&&!coveringError&&!relocationError&&!speechError&&!aimError&&!topicError&&!whyError&&!unansweredError&&!friendlyFireError&&!spatialError&&!encounterError&&!repetitionError)return result;
 if(whyError&&!stateError&&!dungeonError&&!coveringError&&!relocationError&&!spatialError&&!encounterError&&!speechError&&!aimError&&!friendlyFireError&&!topicError){
  const repaired=await recoverWhyAnswer(result,source,options);
  if(!whyResponseMissing(repaired,source))return repaired;
 }
 console.warn('NightFall action guard: regenerating incorrect actor or premature shot');
 const correction=stateError?'CRITICAL CHARACTER STATE CORRECTION: '+source.protagonist+' has deliberately taken a conscious physical action, so the previous unconscious flag is stale. Show recovery and the exact action. No NPC may claim the player is still out cold. Respond to their spoken words and physical action.':dungeonError?
   'CRITICAL DUNGEON CORRECTION: The authoritative game-engine roll and enemy HP are immutable: '+JSON.stringify(source.verifiedDungeonRoll)+'. A failed attack must miss without damage, a blocked item must not appear or be used, a defeated enemy stays down, and a surviving enemy stays alive. Rewrite the immediate narrative, dialogue, visual prompt and item events to match the actual check.':
   relocationError?
   'CRITICAL LOCATION CORRECTION: The player has not traveled to a new location, and the draft did not narrate a journey. Keep the scene in '+String(source.current?.label||source.playerSpace?.location||'the current location')+'. A room cannot suddenly become a rooftop or an alley. Preserve the exact last action and current actors.':
   coveringError?
   'CRITICAL PROP CONTINUITY CORRECTION: The last draft invented or carried a blanket into a new location without a player-approved transport. The current save must not borrow props from another story or from an earlier room. Remove the blanket from narrative, visual prompt and playerSpace. Preserve the current actors, location, and every other verified action.':
   spatialError?
   'CRITICAL SPATIAL CORRECTION: The established physical tableau is '+JSON.stringify(source.playerSpace)+'. The protagonist stays on the same furniture, in the same pose and orientation, touching the same companion and beneath the same blanket unless a named action physically changes those details. Only a named NPC can move an unconscious body. Correct prose, playerSpace AND visualPrompt together.':
   encounterError?
   'CRITICAL PACING CORRECTION: End the exhausted '+source.exhaustedEncounter+' confrontation NOW with a final physical consequence: retreat, defeat, barricade, escape or surrender. No more repeating the same exchange or reinforcements. The unconscious protagonist remains in place unless visibly moved by an NPC.':
   friendlyFireError?
   'CRITICAL CORRECTION: The ordered NPC '+source.spokenRecipient+' wrongly aimed a weapon at the player '+source.protagonist+'. The player ordered an NPC action, not betrayal or friendly fire. Keep any established driver driving and make the NPC aim toward the actual external threat instead.':
   topicError?
   'CRITICAL CORRECTION: The player just asked WHO? The NPC must answer that question directly, or plainly admit uncertainty and cite sensory evidence. A reply about having or not having a gun does NOT answer that question. Do not recycle weapon dialogue.':whyError?
   'CRITICAL CORRECTION: The player just asked a WHY question. The first NPC reply MUST explain the actual reason and specific circumstances, especially why the NPC is sharing a bed with the player when asked. If the player passed out or needed warmth, care, safety or company, say that precisely (only if supported by established events). Generic affection, reassurance, "you are stuck with me", or teasing DOES NOT answer. Otherwise admit honest uncertainty.':
   repetitionError?'CRITICAL DIALOGUE CORRECTION: Every proposed NPC reply was a recycled version of prior dialogue. Give a new, direct response to the player in distinctive natural speech, with a fresh fact or decision; do not repeat any four-word phrase from recent conversation.':
   unansweredError?'CRITICAL DIRECT-QUESTION CORRECTION: '+questionCorrection(source)+' The generated scene is invalid until the first NPC answer addresses the latest player question, not a previous concern.':
   speechError?'CRITICAL CORRECTION: A prior draft wrongly made the player '+source.protagonist+' do the NPC command. The addressee '+source.spokenRecipient+' owns that action independently; the player continues only physical actions explicitly named in their turn.':
   'CRITICAL CORRECTION: The player '+source.protagonist+' AIMED OR PREPARED ONLY. The player DID NOT pull the trigger. No player gunshot, fired bullet, muzzle flash or recoil is permitted. Another actor or the monster may make a consequential move. Show the exact aiming posture, do not substitute firing.';
 const combinedCorrection=correction+(unansweredError&&!correction.includes('CRITICAL DIRECT-QUESTION CORRECTION')?
   ' ALSO REQUIRED: '+questionCorrection(source):'');
 const retry=await client.responses.create({
   ...source.payload,
   instructions:source.payload.instructions+' '+combinedCorrection,
   input:source.payload.input+'\nINVALID PREVIOUS DRAFT: '+(relocationError?'The location changed with no physical travel.':coveringError?'A blanket appeared without possession or was transferred to the new location without anyone carrying it.':dungeonError?'The draft contradicted the authoritative dice outcome or enemy HP.':spatialError?'Saved body position, contact or blanket changed without a physical cause.':encounterError?'The same encounter continued without a conclusion.':topicError?'The WHO question was not answered.':whyError?'The WHY question received no explanation.':repetitionError?'The NPC repeated prior dialogue instead of saying something new.':unansweredError?'The direct player question received only a generic, evasive or off-topic NPC reply.':speechError?'Speech was mistaken for the players action.':'Aiming was mistaken for firing.')+' Write a corrected, action-accurate JSON scene.'
 },options);
 let corrected=normalizeStory(retry.output_text||'',source);
 if(questionNotAnswered(corrected,source))corrected=recoverGroundedSituationReply(corrected,source);
 const remaining={state:contradictoryPlayerState(corrected,source),dungeonOutcome:dungeonOutcomeDrift(corrected,source),covering:unauthorizedBlanket(corrected,source),relocation:unearnedRelocation(corrected,source),spatial:spatialDrift(corrected,source),tableau:tableauDrift(corrected,source),encounter:!!source.forceEncounterEnd&&!encounterEnded(corrected.narrative),actor:commandMisassignedToPlayer(corrected,source),aim:aimingFiredByPlayer(corrected,source),friendlyFire:orderedNpcTurnsWeaponOnPlayer(corrected,source),why:whyResponseMissing(corrected,source),unanswered:questionNotAnswered(corrected,source),repetition:!!corrected.repeatedNpcReply,whoTopic:!!source.whoQuestion&&/\b(?:gun|weapon|shoot|unload|ammunition)\b/i.test([corrected.line,...(corrected.dialogue||[]).map(d=>d.text)].join(' '))&&!/(?:who|whose|person|someone|identity|name|know who|not sure who|can't tell who)/i.test([corrected.line,...(corrected.dialogue||[]).map(d=>d.text)].join(' '))};

 if(remaining.why&&!remaining.covering&&!remaining.relocation&&!remaining.spatial&&!remaining.tableau&&!remaining.encounter&&!remaining.actor&&!remaining.aim&&!remaining.friendlyFire&&!remaining.whoTopic){
  corrected=await recoverWhyAnswer(corrected,source,options);
  remaining.why=whyResponseMissing(corrected,source);
  remaining.repetition=!!corrected.repeatedNpcReply;
  // Never strand a completed scene if the last answer attempt still fails.
  // Honest uncertainty is preferable to fabricated character motivation.
  if(remaining.why&&!remaining.unanswered){
   corrected=replaceFirstNpcAnswer(corrected,source,"I don't know the reason yet, and I won't pretend otherwise.");
   remaining.why=whyResponseMissing(corrected,source);
   remaining.repetition=!!corrected.repeatedNpcReply;
  }
 }
 if(Object.values(remaining).some(Boolean)){
   // Category-only diagnostic; never log private story, save or dialogue text.
   console.warn('NightFall story guard unresolved',Object.keys(remaining).filter(key=>remaining[key]).join(','));
   throw Error('AI could not respect the requested player action');
 }
 return corrected;
}

app.post('/api/story',async(req,res)=>{
  if(!requireAI(res))return;
  try{
    const source=storyGenerationRequest(req.body||{});
    const response=await client.responses.create(source.payload);
    res.json(await enforceCommandOwnership(normalizeStory(response.output_text||'',source),source));
  }catch(error){
    console.error('Story generation error:',error.message);
    res.status(500).json({error:'Unable to generate the next scene. Please try again.'});
  }
});
// Stream only the final validated visual: a provisional draft can contradict the corrected story.
app.post('/api/story-stream',async(req,res)=>{
  if(!requireAI(res))return;
  const source=storyGenerationRequest(req.body||{});
  res.setHeader('Content-Type','application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control','no-store, no-transform');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.flushHeaders();
  const started=Date.now(),abort=new AbortController();
  res.on('close',()=>abort.abort());
  let raw='',visualAt=null;
  try{
    const stream=await client.responses.create({...source.payload,stream:true},{signal:abort.signal});
    for await(const event of stream){
      if(event.type!=='response.output_text.delta')continue;
      raw+=event.delta||'';
      if(raw.length>24000)throw Error('Story response exceeded maximum size');
    }
    const result=await enforceCommandOwnership(normalizeStory(raw,source),source,{signal:abort.signal});
    if(result.visualPrompt){
      visualAt=Date.now()-started;
      res.write(JSON.stringify({kind:'visual',visualPrompt:result.visualPrompt,elapsedMs:visualAt})+'\n');
    }
    res.write(JSON.stringify({kind:'story',...result,elapsedMs:Date.now()-started})+'\n');
    console.info('NightFall story stream timing',{visualMs:visualAt,totalMs:Date.now()-started});
  }catch(error){
    if(!abort.signal.aborted){
      console.error('Story stream failed',String(error?.message||error).slice(0,120));
      res.write(JSON.stringify({kind:'error',error:'Story scene generation failed. Your scene is unchanged; tap Send to retry.'})+'\n');
    }
  }finally{if(!res.writableEnded)res.end()}
});

// One birthday is one year. Time skips use a separate continuation prompt so
// existing characters, consequences and world events evolve instead of resetting.
app.post('/api/story-time-skip', async (req,res) => {
  if (!requireAI(res)) return;
  try {
    const input=req.body||{};
    const before=Number(input.previousAge), after=Number(input.nextAge);
    if (!Number.isInteger(before)||before<0||before>119||after!==before+1) {
      return res.status(400).json({error:'A time skip must advance exactly one year.'});
    }
    const trim=(value,n=400)=>clean(value,n);
    const current=input.current&&typeof input.current==='object'?{
      title:trim(input.current.title,120),location:trim(input.current.location,160),
      label:trim(input.current.label,100),speaker:trim(input.current.speaker,70),
      line:trim(input.current.line,240),narrative:trim(input.current.narrative,1200)
    }:{};
    const recentScenes=Array.isArray(input.recentScenes)?input.recentScenes.slice(-7).map(x=>({
      title:trim(x?.title,100),location:trim(x?.location,120),narrative:trim(x?.narrative,500)
    })):[];
    const recentDecisions=Array.isArray(input.recentDecisions)?input.recentDecisions.slice(-10).map(x=>trim(x?.choice||x,180)):[];
    const c=input.continuity||{};
    const relationships=Array.isArray(c.relationships)?c.relationships.slice(0,15).map(p=>({
      name:trim(p?.name,70),status:trim(p?.status,45),trust:Number(p?.trust)||0,
      friendship:Number(p?.friendship)||0,romance:Number(p?.romance)||0
    })):[];
    const memories=Array.isArray(c.memories)?c.memories.slice(-12).map(m=>({
      event:trim(typeof m==='string'?m:m?.narrative||m?.event||m?.action,360),
      title:trim(m?.title,90)
    })):[];
    const inventory=Array.isArray(c.inventory)?c.inventory.slice(0,25).map(i=>({
      name:trim(i?.name||i,70),location:trim(i?.location,40)
    })):[];
    const npcHeld=Array.isArray(c.npcHeld)?c.npcHeld.slice(0,25).map(p=>({person:trim(p?.person,65),items:Array.isArray(p?.items)?p.items.slice(0,25).map(i=>({name:trim(i?.name,100),quantity:Math.max(1,Number(i?.quantity)||1)})).filter(i=>i.name):[]})).filter(x=>x.person&&x.items.length):[];
    const onGround=Array.isArray(c.onGround)?c.onGround.slice(0,25).map(i=>({name:trim(i?.name,100),quantity:Math.max(1,Number(i?.quantity)||1)})).filter(i=>i.name):[];
    const visualCast=Array.isArray(c.visualCast)?c.visualCast.slice(0,15).map(p=>({
      name:trim(p?.name,70),appearance:trim(p?.appearance,350)
    })):[];
    const visualCreatures=Array.isArray(c.visualCreatures)?c.visualCreatures.slice(0,10).map(p=>({name:trim(p?.name,65),appearance:trim(p?.appearance,350)})).filter(p=>p.name&&p.appearance):[];
    const pastYears=Array.isArray(input.pastYears)?input.pastYears.slice(-6).map(y=>({
      age:Number(y?.age)||0,recap:trim(y?.recap,400),
      changes:Array.isArray(y?.changes)?y.changes.slice(0,4).map(x=>trim(x,150)):[],
      location:trim(y?.location,100)
    })):[];
    const hero=trim(input.hero||c.playerName||'the protagonist',80);
    const story=trim(input.story,150), genre=trim(input.genre,100);
    const age=Number(input.audienceAge);
    const teen=!(Number.isInteger(age)&&age>=18&&age<=100);
    const response=await client.responses.create({
      model:process.env.OPENAI_STORY_MODEL||'gpt-4.1-mini',
      instructions: [
        'You are writing a ONE-YEAR TIME SKIP for an ongoing player-led anime story, not a new story.',
        'Generate fresh, unpredictable but plausible events from this particular save. No preassigned companion, name, love interest, or story genre. Only use established recurring characters where warranted by recent events, or introduce new supporting characters organically.',
        'Never reset the scene, reintroduce the premise, repeat the last conversation, or keep the character standing in the same spot a year later. Give the world a consequential update and open in a visually DIFFERENT location or situation, while respecting the same story universe.',
        'Use specific callbacks from the supplied recent scenes, choices, relationships, memories, and supplies. Important characters should remain present in the character’s life or have a clear explained reason for any separation; do not force any one character into every chapter. Preserve the physical identities in visualCast and visualCreatures; no recurring monster may change body shape, skin, eyes, limbs, claws or signature markings. Hairstyle, eye colour, facial features and distinct marks of humans cannot randomly change.',
        'Progress ongoing crises naturally across an entire year: an apocalypse advances in survivor settlements, threats, shortages and factions; a romance changes through shared experiences and choices; school or work changes with age; mysteries and conflicts develop rather than freeze. Never invent a catastrophe that was not already foreshadowed.',
        'The hero becomes exactly one year older: '+before+' -> '+after+'. Do not advance by multiple years. Prior outcomes persist, do not retcon deaths or revive anyone without a previously established reason.',
        'Create a RECAP of 2-4 specific sentences covering developments across the intervening year, then a NEW SCENE of 3-5 vivid sentences occurring now. Include meaningful dialogue and a present-tense hook the player can act on. The scene must contain actual change, not a generic aging platitude.',
        'Include a title, location, setting (one sentence about current world conditions), speaker, line, changes (2-4 concise lasting world/relationship developments), and visualPrompt describing the new time/location, the relevant continuing characters with established appearances, and visible environmental evidence of change. Avoid text, menus, or typography in art.',
        'The protagonist controls their own actions. Do not choose a major irreversible action for them during the skipped year; describe believable developments and consequences of existing choices.',
        'Item ownership survives the year: inventory belongs to the hero, npcHeld belongs to named other characters, and onGround was put down. A gun in someones hand remains in their inventory. Never silently move an NPC item to the hero or forget their possessions. If a completed item handoff or pickup genuinely occurs during the year, output itemEvents as {type:"transfer",item,from:"player|world|character",to:"player|world|character",quantity:1,location:"hand|bag|pocket|stored"}. Otherwise itemEvents: [].',
        teen?'No sexual content or graphic violence; maintain age-appropriate narration.':'Non-explicit romance and serious danger may occur; avoid explicit sexual content and extreme gore.',
        'Return only a valid JSON object with keys recap,narrative,title,location,setting,speaker,line,changes,visualPrompt,itemEvents. No markdown.'
      ].join(' '),
      input:'Return a valid JSON object only. Ongoing story context JSON: '+JSON.stringify({
        story,genre,hero,previousAge:before,nextAge:after,current,recentScenes,
        recentDecisions,continuity:{relationships,memories,inventory,npcHeld,onGround,visualCast,visualCreatures},pastYears
      }),
      text:{format:{type:'json_object'}}
    });
    const result=JSON.parse(response.output_text||'{}');
    const recap=trim(result.recap,900), narrative=trim(result.narrative,1500);
    if (recap.length<45||narrative.length<60)throw Error('Time skip response missing meaningful recap or scene');
    res.setHeader('Cache-Control','no-store');
    res.json({
      recap,narrative,title:trim(result.title,110)||'One Year Later',
      location:trim(result.location,120),setting:trim(result.setting,350),
      speaker:trim(result.speaker,75)||'Narrator',line:trim(result.line,240),
      changes:Array.isArray(result.changes)?result.changes.slice(0,4).map(x=>trim(x,190)).filter(Boolean):[],
      visualPrompt:trim(result.visualPrompt,850),
      itemEvents:Array.isArray(result.itemEvents)?result.itemEvents.slice(0,12).filter(e=>e&&trim(e.item,100)).map(e=>({
        type:trim(e.type,20)||'transfer',item:trim(e.item,100),from:trim(e.from,65)||'world',to:trim(e.to,65)||'world',
        quantity:Math.max(1,Math.min(99,Number(e.quantity)||1)),location:trim(e.location,25)})):[]
    });
  }catch(error){
    console.error('Time skip generation error:',error.message);
    res.status(502).json({error:'The year could not be generated. Please retry.'});
  }
});

// One scene-specific visual plan for every story genre. A filtered retry must
// preserve the same current action and identity, not invent a generic pose.
function sceneImagePrompt(body){return buildSceneImagePrompt(body)}
function nonExplicitSceneImageFallback(body){return buildSafeSceneRetryPrompt(body)}

function publicImageFailure(error){
 const status=Number(error?.status)||502,code=String(error?.code||'');
 if(status===402||code==='wallet_empty')return {kind:'error',code:'wallet_empty',retryable:false,status:402,
   error:'Runware prepaid balance is insufficient. Add funds to your Runware wallet and retry.'};
 if(status===429)return {kind:'error',code:code==='monthly_limit'?'monthly_limit':'rate_limited',retryable:false,status:429,
   error:String(error?.message||'Artwork allowance or request rate reached.').slice(0,160)};
 if(status===422||code==='provider_rejected'||code==='content_filtered')
   return {kind:'error',code:code==='content_filtered'?'content_filtered':'provider_rejected',
     retryable:false,status:422,error:'The image provider rejected this specific scene. Check the scene description.'};
 if(status===400)return {kind:'error',code:'invalid_scene',retryable:false,status:400,
   error:'The scene image request needs correction before retrying.'};
 if(status===401)return {kind:'error',code:'access_denied',retryable:false,status:401,
   error:'Enter your NightFall art access code.'};
 if(status===503&&code.startsWith('budget_store_'))return {kind:'error',code,retryable:true,status:503,error:'Life artwork allowance storage is offline. No paid image was requested; your saved scene is safe.'};
 if(status===503)return {kind:'error',code:code||'provider_not_configured',retryable:false,status:503,
   error:String(error?.message||'The selected story art provider is not configured.').slice(0,160)};
 return {kind:'error',code:'provider_unavailable',retryable:true,status:502,
   error:'The selected image provider could not finish this picture. The scene is saved; try again later.'};
}

// Stream the selected story provider: OpenAI for Life, prepaid Runware for Dungeon.
app.post('/api/scene-image-stream', async (req,res)=>{
  if(!requireImageAccess(req,res))return;
  res.setHeader('Content-Type','application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control','no-store, no-transform');
  res.setHeader('X-Content-Type-Options','nosniff');
  try{
    await streamPremiumImage(sceneImagePrompt(req.body),req,part=>{
      if(!res.destroyed&&!res.writableEnded)res.write(JSON.stringify(part)+'\n');
    },{safeFallbackPrompt:nonExplicitSceneImageFallback(req.body)});
  }catch(error){
    console.error('Scene image stream error:',error.message);
    const failure=publicImageFailure(error);
    if(!res.destroyed&&!res.writableEnded){
      if(!res.headersSent){
        res.status(failure.status).setHeader('Content-Type','application/json; charset=utf-8');
        res.json(failure);
      }else res.write(JSON.stringify(failure)+'\n');
    }
  }finally{if(!res.destroyed&&!res.writableEnded)res.end()}
});

app.post(['/api/scene-image','/api/nightfall-scene-image'], async (req, res) => {
  if (!requireImageAccess(req,res)) return;
  try {
    const prompt=sceneImagePrompt(req.body);
    res.json(await generatePremiumImage(prompt,req,client,{safeFallbackPrompt:nonExplicitSceneImageFallback(req.body)}));
  } catch (e) {
    const failure=publicImageFailure(e);
    console.error('Scene image generation error:',failure.code);
    res.status(failure.status).json(failure);
  }
});

// v2.6 Image Studio: requested art styles and explicit scene context.
// This is an ONLINE image provider route; it does not pretend to be on-device diffusion.
app.post('/api/studio-image', async (req,res)=>{
 if(!requireImageAccess(req,res))return;
 const {prompt,style,shot,age,characterLock,hero,purpose}=req.body||{};
 const description=typeof prompt==='string'?prompt.trim():'';
 if(description.length<5||description.length>1500)return res.status(400).json({error:'Describe your picture in 5–1500 characters.'});
 const availableStyles=new Set(['anime','semi-realistic','realistic','fantasy','cinematic','comic','watercolor']);
 const availableShots=new Set(['portrait','full-body','close-up','scene','duo']);
 const kind=availableStyles.has(style)?style:'anime',angle=availableShots.has(shot)?shot:'scene';
 try{
  const instructions=`Illustrate an original character and scene for a visual novel game in ${kind} art style. Camera framing: ${angle}. Depict concrete details from this prompt faithfully, with expressive lighting and atmosphere, clean composition and no visible text or watermark. All characters in adult-themed requests must be unmistakably adult (18+). Use clothed, age-appropriate character depictions and avoid sexualized content. ${characterLock?'Keep the appearance and costume details of the named character consistent between scenes. Main character: '+String(hero||'').slice(0,100)+'.':''} Player prompt: ${description}`;
  res.json({...await generatePremiumImage(instructions,req,client,
    {quality:purpose==='character-portrait'&&angle==='full-body'?'medium':'low'}),style:kind});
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
import { createHash as tlsHash, timingSafeEqual as tlsTimingEqual } from 'node:crypto';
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
app.listen(port, () => {
  console.log(`The Last Signal at http://localhost:${port}; serving ${indexPath}`);
  // Do not spend prepaid Runware credits on automatic startup benchmarks.
  void warmLifeArtworkProfile().catch(()=>{});
});



