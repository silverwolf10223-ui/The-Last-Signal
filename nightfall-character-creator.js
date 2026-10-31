/* NightFall v7.2 — hidden character identity memory; customization UI retired.
 * Runs after one-time age entry, before the home menu. Never resets story saves.
 */
(()=>{'use strict';
if(window.NightFallCharacter)return;
const KEY='nightfall_player_character_v1',CAST='nightfall_cast_bible_v1',PROFILE='tls_player_profile_v1';
const $=id=>document.getElementById(id);
const trim=(value,max)=>String(value||'').trim().replace(/\s+/g,' ').slice(0,max);
function profile(){try{return JSON.parse(localStorage.getItem(PROFILE)||'{}')||{}}catch(_){return {}}}
function saved(){try{const p=JSON.parse(localStorage.getItem(KEY)||'null');return p&&p.name&&p.gender?p:null}catch(_){return null}}
function appearance(p,sceneAge){
 if(!p)return '';
 const minor=Number.isFinite(Number(sceneAge))&&Number(sceneAge)<18&&Number(sceneAge)>=0;
 const adultShape=!minor?[p.height||'average height',p.bust&&p.gender==='female'?p.bust+' natural bust':'',
  p.hips?p.hips+' hip silhouette':'',p.thighs?p.thighs+' legs':'']:['age-appropriate natural proportions'];
 return [p.gender+' original anime character named '+p.name,
  p.skin+' complexion',p.build+' build',...adultShape,
  p.hairColor+' '+p.hairStyle+' hair',p.eyeColor+' eyes',
  (minor?'age-appropriate daily clothing':outfitDescription(p))+' outfit',
  p.detail?'distinctive feature: '+p.detail:''].filter(Boolean).join(', ');
}
function outfitDescription(p){
 const choices={
  'swimwear':p.gender==='female'?'tasteful fitted one-piece swimsuit':'swim shorts and a short-sleeve swim shirt',
  'fitted officewear':p.gender==='female'?'tailored fitted blouse, elegant pencil skirt and modest blazer':'tailored fitted shirt, trousers and blazer',
  'office trousers':'fitted tailored office trousers and dress shirt',
  'casual leggings':p.gender==='female'?'opaque high-waisted leggings and a casual fitted top':'athletic joggers and a fitted casual top',
  'apocalypse survivor':'practical layered survivor jacket, durable cargo trousers and worn boots',
  'romance eveningwear':p.gender==='female'?'elegant romantic evening dress':'elegant evening shirt, fitted jacket and trousers',
  'fantasy adventurer':'detailed leather and cloth adventurer costume',
  'sci-fi explorer':'futuristic fitted explorer suit with functional panels',
  'modern streetwear':'stylish fitted everyday streetwear',
  'winter casual':'knit sweater, fitted coat and winter boots'
 };
 return choices[p.outfit]||p.outfit||'modern streetwear';
}
function characterPrompt(p){
 const female=p.gender==='female';
 const body=female?
  'Full bust option: '+(p.bust||'medium')+' (natural balanced volume, never balloon-like). Hips: '+(p.hips||'balanced')+
  '. Legs/thighs: '+(p.thighs||'natural')+'.':
  'Naturally proportioned masculine chest and torso. Hips: '+(p.hips||'balanced')+'. Legs: '+(p.thighs||'natural')+'.';
 return 'Create ONE original, visibly adult age 21+ '+p.gender+' anime character reference illustration. Full body, head to shoes entirely visible, front three-quarter standing pose, clear unobstructed figure on a simple pale studio backdrop. '+
 'High-quality polished hand-drawn 2D anime character illustration, refined line art and natural shaded anatomy, detailed face with expressive '+p.eyeColor+' eyes, accurate hands and clothing folds. '+
 'Style: elegant serious TV-anime key visual, realistic HUMAN anime anatomy and smooth organic proportions, not 3D, no chibi, no doll-like CGI, no blocky geometric shapes or game avatar. '+
 'Hair: '+p.hairColor+' '+p.hairStyle+'. Complexion: '+p.skin+'. Overall build: '+p.build+'. Height: '+(p.height||'average')+'. '+body+
 ' Every proportion must be anatomically coherent: neck, shoulders, chest, waist, pelvis, thighs, knees and ankles join smoothly; no local stretching or inflation; believable fabric tension and natural weight. '+
 'Outfit: '+outfitDescription(p)+'. Feature: '+(p.detail||'none')+'. '+
 'Keep face youthful-adult yet mature, tasteful non-sexual presentation and completely clothed except ordinary swimwear where chosen. '+
 'Professional detailed anime character design, original identity, single character, full figure centered, no words, no typography, no collage, no watermark.';
}
function portraitKey(p){
 return 'nf-portrait-'+hash(JSON.stringify([p.gender,p.skin,p.build,p.height,p.bust,p.hips,p.thighs,
  p.hairStyle,p.hairColor,p.eyeColor,p.outfit,p.detail||''])).toString(36);
}
function hash(text){let x=2166136261;for(const c of String(text))x=Math.imul(x^c.charCodeAt(0),16777619);return x>>>0}
const choose=(items,n,shift=0)=>items[(n+shift)%items.length];
function enrichCast(item,name,world,run){
 if(!item||!item.appearance)return item;
 const actor=String(name||'').toLowerCase(),seed=hash((world?.id||'story')+'|'+actor);
 const active=run?.aiScenes?.[run?.scene]||world?.scenes?.[run?.scene]||{};
 const mention=String(active.text||'')+' '+String(active.line||'')+' '+String(active.visualPrompt||'');
 // "Ana and the Classmate ... the girls" is explicit cast evidence. Never
 // let an earlier random gender guess contradict the story's established girl.
 const explicitlyFemaleClassmate=actor==='classmate'&&
   /\b(?:the girls|both girls|two girls)\b/i.test(mention)&&
   /\b(?:[A-Za-z]+ and (?:the )?Classmate|(?:the )?Classmate and [A-Za-z]+)\b/i.test(mention);
 if(item.visualVersion===3){
  if(explicitlyFemaleClassmate&&item.gender!=='female'){
   item.gender='female';item.outfit='dark school jacket, white shirt and charcoal skirt';
   item.appearance=String(item.appearance).replace(/^male anime character,\s*/i,'female anime character, ')
     .replace(/charcoal trousers/g,'charcoal skirt');
   try{if(run&&typeof saveProgress==='function')saveProgress()}catch(_){}
  }
  return item;
 }
 const token=actor.replace(/[^a-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
 const near=mention.match(new RegExp('\\b(?:the\\s+)?'+token+'\\b[\\s\\S]{0,150}','i'))?.[0]||'';
 const gender=explicitlyFemaleClassmate?'female':/\b(?:she|her|hers)\b/i.test(near)?'female':/\b(?:he|his|him)\b/i.test(near)?'male':seed%2?'female':'male';
 const outfit=/classmate|student|teacher/i.test(actor)?
   (gender==='female'?'dark school jacket, white shirt and charcoal skirt':'dark school jacket, white shirt and charcoal trousers'):
   /apocalyp|survival|horror/i.test(String(world?.genre||''))?
   'worn fitted jacket with practical dark trousers':
   ['black jacket and dark jeans','navy shirt with practical trousers','burgundy coat with dark trousers','gray hoodie and jeans'][seed%4];
 item.gender=gender;item.outfit=outfit;item.visualVersion=3;
 item.appearance=gender+' anime character, '+item.appearance+', wearing '+outfit;
 try{if(run&&typeof saveProgress==='function')saveProgress()}catch(_){}
 return item;
}
function stableCreature(world,run,role='Monster'){
 run.nfVisualIdentity ||= {version:3,seed:hash((world?.id||'story')+'|'+Date.now()),actors:{}};
 run.nfVisualIdentity.creatures ||= {};
 const key=String(role).toLowerCase();
 if(run.nfVisualIdentity.creatures[key])return run.nfVisualIdentity.creatures[key];
 const seed=hash((world?.id||'story')+'|'+run.nfVisualIdentity.seed+'|'+key);
 const shapes=['towering hunched reptilian biped','massive gaunt humanoid beast','hulking horned quadruped','long-limbed armored creature'];
 const skin=['charcoal scales','ash-gray leathery hide','deep maroon chitin','black cracked armor-like skin'];
 const eyes=['one pair of glowing amber eyes','one pair of blood-red eyes','cold pale-blue eyes'];
 const result=shapes[seed%shapes.length]+', '+skin[(seed>>>4)%skin.length]+', '+eyes[(seed>>>8)%eyes.length]+', jagged claws and a distinctive notched left shoulder. Same exact body shape, skin, eyes, claws and markings whenever this creature reappears.';
 run.nfVisualIdentity.creatures[key]=result;
 try{if(typeof saveProgress==='function')saveProgress()}catch(_){}
 return result;
}
function stableCast(name,world,run){
 const story=trim(world?.id||'story',90);
 const actorName=String(name||'').toLowerCase();
 let map={};try{map=JSON.parse(localStorage.getItem(CAST)||'{}')||{}}catch(_){}
 // A unique per-save identity map stops different runs from inheriting
 // unrelated faces; legacy appearances remain available to old saves.
 if(run&&(!run.nfVisualIdentity||typeof run.nfVisualIdentity!=='object')){
   run.nfVisualIdentity={version:2,seed:hash(story+'|'+Date.now()+'|'+Math.random()),actors:{}};
   try{if(typeof saveProgress==='function')saveProgress()}catch(_){}
 }
 if(run?.nfVisualIdentity&&!run.nfVisualIdentity.actors)run.nfVisualIdentity.actors={};
 const memory=run?.nfVisualIdentity;
 const local=memory?.actors?.[actorName];
 if(local?.appearance)return enrichCast(local,name,world,run);
 const legacyId=story+'|'+actorName;
 const id=memory?story+'|'+memory.seed+'|'+actorName:legacyId;
 if(map[id]){if(memory)memory.actors[actorName]=map[id];return enrichCast(map[id],name,world,run)}
 if(map[legacyId]){if(memory)memory.actors[actorName]=map[legacyId];return enrichCast(map[legacyId],name,world,run)}
 const n=hash(id);
 const item={name,appearance:[
   choose(['warm tan','olive','deep brown','fair','golden brown','light brown'],n)+' skin',
   choose(['deep brown','chestnut','black','silver','auburn','dark blond'],n,3)+' '+
     choose(['short layered','long straight','curly','wavy shoulder-length','tied-back','messy'],n,5)+' hair',
   choose(['brown','blue','green','gray','amber','hazel'],n,9)+' eyes',
   choose(['oval','angular','heart-shaped','round','long'],n,11)+' face shape',
   choose(['lean','average','athletic','slender','broad-shouldered'],n,13)+' build',
   choose(['distinctive freckles','small eyebrow scar','soft dimples','strong cheekbones','no facial markings'],n,17)
 ].join(', ')};
 map[id]=item;if(memory)memory.actors[actorName]=item;
 const entries=Object.keys(map);if(entries.length>160)for(const key of entries.slice(0,entries.length-160))delete map[key];
 try{localStorage.setItem(CAST,JSON.stringify(map))}catch(_){}
 // Store a new face immediately so reloading before the next choice cannot reroll it.
 try{if(run&&typeof saveProgress==='function')saveProgress()}catch(_){}
 return enrichCast(item,name,world,run);
}
function nameOnly(value){
 const name=trim(value,80).split(/\s[·|—]\s/)[0].replace(/\s+(?:speaks|says)$/i,'').trim();
 return /^(narrator|you|player|system|unknown|narration|story|inner voice)$/i.test(name)?'':name;
}
function bible({world,scene,state}={}){
 const character=saved(),all=[],seen=new Set(),story=world||{};
 const text=[scene?.text,scene?.nfNow,scene?.line,scene?.title].join(' ');
 const age=Number(state?.nfLife?.age);
 function add(name,description,label){
  name=nameOnly(name);const key=name.toLowerCase().replace(/^the\s+/,'');
  if(!name||seen.has(key))return;
  seen.add(key);all.push((label||name)+': '+description);
 }
 const playerRelevant=story.id==='nightfall-my-life'||story.id?.startsWith('custom-')||
  (character&&String(story.hero||'').toLowerCase().includes(character.name.toLowerCase()));
 if(playerRelevant){
  const playerName=nameOnly(state?.playerName||state?.character?.name||character?.name)||'Protagonist';
  const gender=character?.gender||profile().gender;
  const auto=stableCast(playerName,story,state);
  const sex=gender==='male'?'male':gender==='female'?'female':
    (hash(String(state?.nfVisualIdentity?.seed||0)+'player')%2?'female':'male');
  const design=character&&playerName.toLowerCase()===character.name.toLowerCase()?
    appearance(character,age):auto.appearance;
  add(playerName,sex+' anime protagonist, '+design+
    (Number.isFinite(age)?'; current story age '+age:'')+
    '; recognizable facial features, complexion, hairstyle and eye color at every age','PLAYER '+playerName);
 }
 for(const raw of [story.hero,scene?.speaker]){
  const name=nameOnly(raw);if(!name||/^(?:Protagonist|Narrator)$/i.test(name))continue;
  if(character&&name.toLowerCase()===character.name.toLowerCase()){
   add(name,appearance(character,age));continue;
  }
  add(name,stableCast(name,story,state).appearance);
 }
 // Explicit recurring roles and creatures also need locked identities: they
 // often have no personal name and never enter the relationship tracker.
 for(const role of ['Classmate','Teacher'])if(new RegExp('\\b'+role+'\\b','i').test(text))
  add(role,stableCast(role,story,state).appearance);
 if(/\b(?:monster|creature|beast)\b/i.test(text)&&state)
  add('Monster',stableCreature(story,state,'Monster'));
 // Keep recurring relationships visually consistent if they appear in this
 // scene; never force an example character into every adventure.
 for(const person of state?.relationships||[]){
  const name=nameOnly(person?.name);if(!name||!text.toLowerCase().includes(name.toLowerCase()))continue;
  add(name,stableCast(name,story,state).appearance);
  if(all.length>=7)break;
 }
 // Capture first-time characters before they enter the relationship tracker.
 for(const match of text.matchAll(/\b([A-Z][a-z'-]{2,24})\s+(?:quietly\s+|suddenly\s+)?(?:says|asks|smiles|shouts|whispers|approaches|arrives|reaches|turns|steps|holds|glances|waves|laughs|walks)\b/g)){
  const name=nameOnly(match[1]);if(!name)continue;
  add(name,stableCast(name,story,state).appearance);
  if(all.length>=7)break;
 }
 return ('PERSISTENT CHARACTER IDENTITY (same person across every painting, not a new look each scene): '+
  all.slice(0,7).join(' | ')+'. Keep face, skin, eye color, hairstyle, unique marks and natural anatomy consistent; '+
  'allow outfit, pose and age-appropriate body changes as time passes. '+
  'Show named people only if the scene actually places them there; there is NO fixed companion.').slice(0,2350);
}
const stylesheet=document.createElement('style');stylesheet.textContent=
 '#nfCreatorScreen{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;'+
 'background:linear-gradient(165deg,#061021f4,#120c2df5),url(/art/live/v34-hero.webp) center/cover;'+
 'padding:max(16px,env(safe-area-inset-top)) 15px max(16px,env(safe-area-inset-bottom));overflow:auto;box-sizing:border-box;}'+
 '#nfCreatorScreen[hidden]{display:none!important}body.nf-character-open{overflow:hidden!important}'+
 '.nf-creator-card{width:min(100%,620px);max-height:94dvh;overflow:auto;box-sizing:border-box;'+
 'background:linear-gradient(145deg,#151a38eb,#0a172beb);border:1px solid #a68bf5a0;'+
 'border-radius:22px;box-shadow:0 25px 70px #000b;color:#f3f0ff;padding:22px;font:14px/1.5 system-ui,sans-serif}'+
 '.nf-creator-card h2{margin:4px 0 8px;font-size:25px;color:#f0d5ff}.nf-creator-kicker{font-size:11px;'+
 'letter-spacing:.14em;color:#a9b9ff;font-weight:850}.nf-creator-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}'+
 '.nf-creator-card label{display:block;color:#dce5ff;font-size:12px;font-weight:700;margin-top:12px}'+
 '.nf-creator-card input,.nf-creator-card select{display:block;width:100%;min-width:0;box-sizing:border-box;'+
 'margin-top:5px;padding:12px;border:1px solid #7c7aaf;border-radius:11px;color:#fff;background:#101a34;font:inherit}'+
 '.nf-creator-preview{border-radius:14px;padding:14px;margin:13px 0;color:#d8eeff;border:1px solid #6a7bba;'+
 'background:linear-gradient(130deg,#43348180,#0b394b80);min-height:50px}'+
 '.nf-creator-btn{width:100%;margin-top:16px;padding:14px;border-radius:12px;border:1px solid #dfb3ff;'+
 'background:linear-gradient(110deg,#7441ca,#325fbc);color:white;font-weight:800;font-size:15px}'+
 '.nf-creator-note{font-size:12px;color:#bfcbe7;margin:8px 0}'+
 '.nf-art-stage{position:relative;display:grid;place-items:center;width:min(100%,300px);aspect-ratio:2/3;overflow:hidden;margin:14px auto 8px;border:1px solid #8d94c0;border-radius:16px;background:linear-gradient(155deg,#e6e4ec,#aabed0)}'+
 '.nf-art-stage img{width:100%;height:100%;object-fit:contain;display:block}.nf-art-stage img[hidden]{display:none!important}'+
 '.nf-art-empty{padding:18px;text-align:center;color:#283554;font-size:13px;font-weight:750;max-width:220px}'+
 '.nf-creator-art-btn{display:block;width:100%;margin:8px 0;padding:12px;border-radius:12px;border:1px solid #80aada;background:linear-gradient(125deg,#1e577b,#315e91);color:#fff;font-weight:800;font:inherit}'+
 '.nf-creator-art-btn:disabled{opacity:.5}.nf-creator-status{min-height:20px;font-size:12px;color:#c4deef}'+
 '@media(max-width:430px){.nf-creator-grid{grid-template-columns:1fr}.nf-creator-card{padding:17px}}';
let overlay=null,form=null,artBusy=false,visiblePortraitKey='',viewSerial=0;
let lastArt={key:'',image:''};
const pick=(id,list)=>'<label for="'+id+'">'+list[0]+'<select id="'+id+'">'+
 list.slice(1).map(item=>'<option value="'+item+'">'+item+'</option>').join('')+'</select></label>';

function formRecord(){
 return {name:trim($('nfName').value,40)||'Your hero',gender:$('nfGender').value.toLowerCase(),
  skin:$('nfSkin').value,build:$('nfBuild').value,height:$('nfHeight').value,
  bust:$('nfBust').value,hips:$('nfHips').value,thighs:$('nfThighs').value,
  hairStyle:$('nfHairStyle').value,hairColor:$('nfHairColor').value,
  eyeColor:$('nfEyeColor').value,outfit:$('nfOutfit').value,
  detail:trim($('nfDetail').value,90)};
}
function openArtDb(){
 if(!window.indexedDB)return Promise.reject(Error('No offline image database'));
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('nightfall_character_portraits',1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('portraits'))
   request.result.createObjectStore('portraits',{keyPath:'key'})};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
 });
}
async function artGet(key){
 if(lastArt.key===key)return lastArt.image;
 const db=await openArtDb();
 try{return await new Promise((resolve,reject)=>{
  const req=db.transaction('portraits','readonly').objectStore('portraits').get(key);
  req.onsuccess=()=>resolve(req.result?.image||'');req.onerror=()=>reject(req.error);
 })}finally{db.close()}
}
async function artSave(key,image){
 lastArt={key,image};
 try{
  const db=await openArtDb();
  try{await new Promise((resolve,reject)=>{
   const tx=db.transaction('portraits','readwrite');
   tx.objectStore('portraits').put({key,image,createdAt:Date.now()});
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  })}finally{db.close()}
 }catch(e){console.warn('Character portrait cache unavailable:',e.message)}
}
function showPortrait(key,image){
 if(!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image))return false;
 const img=$('nfCreatorImage');if(!img)return false;
 img.src=image;img.hidden=false;$('nfCreatorArtEmpty').hidden=true;
 visiblePortraitKey=key;return true;
}
function hidePortrait(){
 const img=$('nfCreatorImage');if(img){img.hidden=true;img.removeAttribute('src')}
 const empty=$('nfCreatorArtEmpty');if(empty)empty.hidden=false;
 visiblePortraitKey='';
}
function artStatus(value){const e=$('nfCreatorArtStatus');if(e)e.textContent=value}
function updateBustVisibility(){
 const row=$('nfBust')?.closest('label');
 if(row)row.hidden=$('nfGender')?.value!=='Female';
}
async function restorePortrait(key,serial){
 try{
  const image=await artGet(key);
  if(image&&serial===viewSerial&&portraitKey(formRecord())===key){
   showPortrait(key,image);artStatus('Saved illustration restored. Only create new artwork if you change the look.');
  }
 }catch(_){}
}
async function generatePortrait(){
 if(artBusy)return;
 const p=formRecord(),key=portraitKey(p);
 try{
  const cached=await artGet(key);
  if(cached&&showPortrait(key,cached)){
   artStatus('Using your saved illustration — no additional image charge.');
   return;
  }
 }catch(_){}
 let code='';try{code=localStorage.getItem('nf_picture_access_code_v1')||
  localStorage.getItem('tls63_image_access_code')||''}catch(_){}
 if(code.length<16){
  const entered=window.prompt('Enter your NightFall picture access code (not your OpenAI API key). It also works for scene artwork:');
  if(entered===null)return;
  if(entered.trim().length<16){artStatus('A picture access code of at least 16 characters is required.');return}
  code=entered.trim();
  try{localStorage.setItem('nf_picture_access_code_v1',code);localStorage.setItem('tls63_image_access_code',code)}catch(_){}
 }
 if(navigator.onLine===false){artStatus('Internet is unavailable. Your saved portrait will still work offline.');return}
 artBusy=true;
 const button=$('nfCreatorArtBtn');button.disabled=true;
 artStatus('Creating a detailed 2D anime character. This uses one request from the shared $10 monthly art cap…');
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),110000);
 try{
  const url=typeof tlsApiPath==='function'?tlsApiPath('/api/studio-image'):'/api/studio-image';
  const response=await fetch(url,{
   method:'POST',signal:controller.signal,
   headers:{'Content-Type':'application/json','X-TLS-Image-Code':code},
   body:JSON.stringify({prompt:characterPrompt(p).slice(0,1500),purpose:'character-portrait',style:'anime',shot:'full-body',
    age:21,characterLock:true,hero:p.name})
  });
  const data=await response.json();
  if(!response.ok||!data.image)throw Error(data.error||'No portrait was returned');
  await artSave(key,data.image);
  if(portraitKey(formRecord())===key){
   showPortrait(key,data.image);
   artStatus('Full-body anime art ready and saved on your device. Save character to use this design in stories.');
  }else artStatus('Artwork saved for the previous settings. Generate again only if you want the changed look.');
 }catch(e){
  artStatus(e.name==='AbortError'?'Portrait request timed out. Please try again.':
   String(e.message||'Image generation failed').slice(0,180));
 }finally{clearTimeout(timeout);artBusy=false;if(button)button.disabled=false}
}
function build(){
 if(overlay)return;
 document.head.appendChild(stylesheet);
 overlay=document.createElement('section');overlay.id='nfCreatorScreen';overlay.hidden=true;
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
 overlay.setAttribute('aria-labelledby','nfCreatorTitle');
 overlay.innerHTML='<form class="nf-creator-card" id="nfCreatorForm">'+
 '<div class="nf-creator-kicker">NIGHTFALL / STEP 2 OF 2</div>'+
 '<h2 id="nfCreatorTitle">Create your character</h2>'+
 '<p class="nf-creator-note">Your appearance will be remembered in new story scenes so your character does not change from picture to picture.</p>'+
 '<label for="nfName">Character name<input id="nfName" type="text" maxlength="40" required placeholder="Choose a name" autocomplete="off"></label>'+
 '<div class="nf-creator-grid">'+
 pick('nfGender',['Gender','Female','Male'])+
 pick('nfSkin',['Complexion','fair','light','medium','tan','deep','dark'])+
 pick('nfBuild',['Build','average','slender','athletic','broad','petite','curvy'])+
 pick('nfHeight',['Height','average','petite','tall'])+
 pick('nfBust',['Bust (women)','medium','small','full','large'])+
 pick('nfHips',['Hips','balanced','slender','curvy','full'])+
 pick('nfThighs',['Legs / thighs','natural','slender','athletic','full'])+
 pick('nfHairStyle',['Hair style','short layered','long straight','shoulder-length wavy','curly','braided','tied back'])+
 pick('nfHairColor',['Hair color','black','dark brown','auburn','blond','silver','red','blue'])+
 pick('nfEyeColor',['Eye color','brown','blue','green','hazel','gray','amber','violet'])+
 pick('nfOutfit',['Outfit','modern streetwear','casual leggings','fitted officewear','office trousers','swimwear','apocalypse survivor','romance eveningwear','fantasy adventurer','sci-fi explorer','winter casual','casual jacket','hoodie and jeans','school uniform','adventurer outfit','dark coat','fantasy robes','streetwear'])+
 pick('nfLookFor',['See more of','Balanced mix','Female characters','Male characters'])+
 '</div>'+
 '<label for="nfDetail">Distinctive feature (optional)<input id="nfDetail" type="text" maxlength="90" placeholder="Scar, glasses, freckles, necklace…"></label>'+
 '<div class="nf-art-stage"><img id="nfCreatorImage" alt="Your generated full-body anime character" hidden><div class="nf-art-empty" id="nfCreatorArtEmpty">Your full-body 2D anime character will appear here after you generate artwork.</div></div>'+
 '<button id="nfCreatorArtBtn" type="button" class="nf-creator-art-btn">✦ Generate full-body character artwork</button>'+
 '<p class="nf-creator-status" role="status" id="nfCreatorArtStatus">Uses NightFall online artwork and the shared $10/month cap. Preview changes are free until you generate.</p>'+
 '<div class="nf-creator-preview" id="nfCreatorPreview" aria-live="polite"></div>'+
 '<p class="nf-creator-note">Your story remembers this design. Future scene illustrations use its appearance description; AI images may still vary slightly. You can edit in Settings.</p>'+
 '<button type="submit" class="nf-creator-btn">✦ Save character & enter NightFall</button>'+
 '<p id="nfCreatorError" role="status" class="nf-creator-note"></p></form>';
 document.body.append(overlay);form=$('nfCreatorForm');
 form.addEventListener('input',preview);
 form.addEventListener('change',preview);
 $('nfCreatorArtBtn').addEventListener('click',generatePortrait);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const name=trim($('nfName').value,40);
  if(name.length<2){$('nfCreatorError').textContent='Give your character a name of at least 2 characters.';return}
  const record={...formRecord(),name,createdAt:saved()?.createdAt||Date.now()};
  const gender=record.gender;
  record.portraitKey=visiblePortraitKey===portraitKey(record)?visiblePortraitKey:'';
  try{
   localStorage.setItem(KEY,JSON.stringify(record));
   const current=profile();current.gender=gender;
   current.lookFor=$('nfLookFor').value==='Female characters'?'female':$('nfLookFor').value==='Male characters'?'male':'balanced';
   localStorage.setItem(PROFILE,JSON.stringify(current));
  }catch(_){$('nfCreatorError').textContent='Could not save character. Free storage and try again.';return}
  overlay.hidden=true;document.body.classList.remove('nf-character-open');
  document.body.classList.add('tls-home-screen');$('entryOptions')?.classList.remove('hide');
  if(typeof renderLibrary==='function')try{renderLibrary()}catch(_){}
  window.dispatchEvent(new Event('nightfall:character-ready'));
 });
}
function preview(){
 if(!form)return;
 const p=formRecord(),key=portraitKey(p),serial=++viewSerial;
 updateBustVisibility();
 $('nfCreatorPreview').textContent='✦ '+appearance(p);
 if(visiblePortraitKey!==key){
  hidePortrait();
  artStatus('Design changed. Tap Generate to create a new full-body illustration (or restore a previously generated design).');
  restorePortrait(key,serial);
 }
}
function open(required=false){
 // Character editing has been removed; preserve only the invisible cast memory.
 return false;
 if(!profile().age)return false;
 build();const p=saved();const f=profile();
 $('nfName').value=p?.name||'';
 $('nfGender').value=p?.gender==='male'?'Male':f.gender==='male'?'Male':'Female';
 for(const [id,key] of [['nfSkin','skin'],['nfBuild','build'],['nfHeight','height'],
  ['nfBust','bust'],['nfHips','hips'],['nfThighs','thighs'],['nfHairStyle','hairStyle'],
  ['nfHairColor','hairColor'],['nfEyeColor','eyeColor'],['nfOutfit','outfit']]){
  if(p?.[key])$(id).value=p[key];
 }
 $('nfDetail').value=p?.detail||'';
 $('nfLookFor').value=f.lookFor==='male'?'Male characters':f.lookFor==='female'?'Female characters':'Balanced mix';
 $('nfCreatorError').textContent='';
 hidePortrait();
 overlay.hidden=false;document.body.classList.add('nf-character-open');preview();
 $('nfName').focus();return true;
}
function ensure(){return false;}
window.NightFallCharacter={version:'7.2',get:saved,appearance:()=>appearance(saved()),bible,open,ensure};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ensure,{once:true});else ensure();
})();