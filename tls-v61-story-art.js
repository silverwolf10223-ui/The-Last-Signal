/* The Last Signal 6.3 — premium online scene paintings + offline-safe local motion.
 * Original code for The Last Signal. Inspired by illustrated interactive-fiction UX,
 * not a copy or claim to use PlayOshi's private image service or artwork.
 * Paid images only through our budget-guarded server. Story saves and player art stay intact.
 */
(()=>{'use strict';
if(window.TLS61StoryArt)return;
const $=s=>document.querySelector(s);
const ART_DB='tls60_story_art_v1', STORE='pictures';
const ONLINE_KEY='tls63_online_scene_art',MOTION_KEY='tls63_motion_enabled',ACCESS_KEY='tls63_image_access_code';
const onlineEnabled=()=>localStorage.getItem(ONLINE_KEY)!=='false';
const motionEnabled=()=>localStorage.getItem(MOTION_KEY)!=='false';
const imageHeaders=()=>({'Content-Type':'application/json','X-TLS-Image-Code':localStorage.getItem(ACCESS_KEY)||''});
const apiPath=route=>typeof tlsApiPath==='function'?tlsApiPath(route):route;
const attempted=new Set(),pending=new Set();let networkState='standby',remaining=null;
const LOCAL=new Set('abyssal-echo bonus-world-0 bonus-world-1 bonus-world-2 bonus-world-3 bonus-world-4 ember grave-choir heart idol-exe midnight-orchard moonlit-academy neon noir orbit redwater-lab signal spirit-train tls-adult-001 tls-adult-002 tls-adult-003 tls-hero-001 violet-harbor wildwood-pact'.split(' '));
// Each entry is an actual bundled painting of a specific authored story moment.
// The keys before __evidence / __bond are chapter IDs, not random illustrations.
const PAINTED_MOMENTS=Object.freeze({
 'signal':{basement:'basement'},
 'neon':{memory:'memory'},
 'ember':{dragon:'dragon'},
 'heart':{letter:'letter'},
 'noir':{evidence:'evidence'},
 'orbit':{crew:'crew'},
 'spirit-train':{clue:'clue'},
 'wildwood-pact':{ally:'ally'}
});
function authoredPainting(w,id){
 const scene=String(id||'').replace(/__(?:evidence|bond)$/,'');
 const file=PAINTED_MOMENTS[w.id]?.[scene];
 return file?`/art/tls63/${w.id}/${file}.webp`:'';
}
function dedicatedPath(storyId,sceneId){return `/art/tls63/${encodeURIComponent(storyId)}/${encodeURIComponent(sceneId)}.webp`}
const hash=text=>{let v=2166136261;for(const c of String(text))v=Math.imul(v^c.charCodeAt(0),16777619);return(v>>>0).toString(36)};
const ok=s=>/^[A-Za-z0-9_-]{1,90}$/.test(String(s||''));
const world=()=>{try{return typeof selected!=='undefined'?selected:null}catch(_){return null}};
const stateNow=()=>{try{return typeof state!=='undefined'?state:null}catch(_){return null}};
const sceneFor=(w,st,id)=>st?.aiScenes?.[id]||w?.scenes?.[id]||(id==='start'?w?.scenes?.start:null);
const idFor=(w,id,s,choice='')=>`${w.id}|${id}|${hash([s.title,s.label,s.speaker,s.line,s.text,choice].join('|'))}`;
const pictureCache=new Map();let updateToken=0,active='',url='',current=null,dialog=null,status=null,tools=null;
const assetOk=new Map(), previewUrls=new Set();
let sceneVersion=0, bodyObserver,sceneObserver,narrativeObserver;
function choiceOptions(scene){return (Array.isArray(scene?.choices)?scene.choices:[]).map(item=>Array.isArray(item)?{label:String(item[1]||''),next:String(item[2]||'')}:item&&typeof item==='object'?{label:String(item.label||''),next:String(item.next||'')}:null).filter(x=>x&&ok(x.next)&&x.label)}
function choiceFor(st,id){return st?.lastDecision?.to===id?String(st.lastDecision.label||''):''}
function currentModel(){const w=world(),st=stateNow();if(!w||!st||!ok(w.id))return null;const id=String(st.scene||w.start||'start'),s=sceneFor(w,st,id);if(!ok(id)||!s)return null;const choice=choiceFor(st,id);return{w,st,id,s,choice,key:idFor(w,id,s,choice),baseKey:idFor(w,id,s),stableKey:[w.id,id,choice,s.title,s.line,s.text].join('|')}}
function db(){return new Promise(done=>{if(!window.indexedDB)return done(null);let req;try{req=indexedDB.open(ART_DB,1)}catch(_){return done(null)}req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'key'})};req.onsuccess=()=>done(req.result);req.onerror=()=>done(null)})}
async function read(key){if(pictureCache.has(key))return pictureCache.get(key);const database=await db();if(!database)return null;return await new Promise(done=>{try{const r=database.transaction(STORE,'readonly').objectStore(STORE).get(key);r.onsuccess=()=>{let found=r.result?.blob||null;if(found){pictureCache.set(key,found);if(pictureCache.size>20)pictureCache.delete(pictureCache.keys().next().value)}done(found)};r.onerror=()=>done(null)}catch(_){done(null)}finally{database.close()}})}
async function put(key,w,blob){if(!(blob instanceof Blob)||blob.size>5_000_000)throw Error('Image must be under 5 MB.');const database=await db();if(!database)throw Error('Local image storage is unavailable on this phone.');await new Promise((done,reject)=>{try{const tx=database.transaction(STORE,'readwrite');tx.objectStore(STORE).put({key,story:w,blob,at:Date.now()});tx.oncomplete=done;tx.onerror=()=>reject(Error('Could not save picture. Your phone may be out of space.'))}catch(err){reject(err)}});database.close();pictureCache.set(key,blob)}
async function erase(key){pictureCache.delete(key);const database=await db();if(!database)return;await new Promise(done=>{try{const tx=database.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(key);tx.oncomplete=done;tx.onerror=done}catch(_){done()}});database.close()}
function clearPictureUrl(){if(url){URL.revokeObjectURL(url);url=''}}
function usePhoto(src,blob=false,source=''){const art=$('#stage .scene-art');if(!art)return;clearPictureUrl();if(blob)url=src;
 art.style.backgroundImage=`linear-gradient(180deg,rgba(7,8,22,.18),rgba(5,7,18,.05) 48%,rgba(7,10,25,.65)),url("${src}")`;
 art.style.filter='none';art.style.backgroundRepeat='no-repeat';art.style.backgroundSize='cover';
 const h=hash(current?.stableKey||'');const i=parseInt(h,36)%4;
 art.style.backgroundPosition=['center 36%','45% 28%','55% 43%','center 48%'][i];
 art.dataset.tls61ArtSource=source;
 const b=$('#tls61ArtworkSource');if(b){b.textContent=source==='online'?'✦ Premium scene · saved offline':source==='imported'?'✓ Scene artwork saved':source==='saved'?'✓ Saved illustration':source==='authored'?'✓ Offline scene painting':source==='built-in'?'Illustrated scene · bundled art':'Story cover · add scene artwork';}
}
function atmosphere(m){
 const stage=$('#stage');if(!stage)return;
 const words=[m.s?.mood,m.s?.label,m.s?.title,m.s?.text,m.choice].join(' ').toLowerCase();
 const weather=/snow|blizzard|flurr|whiteout/.test(words)?'snow':/rain|downpour|storm|wet street|thunder/.test(words)?'rain':/mist|fog|haze|smoke/.test(words)?'mist':'clear';
 stage.dataset.tls63Weather=weather;
 document.body.dataset.tls63Motion=motionEnabled()?'on':'off';
}
async function paintOnline(m,token){
 if(!onlineEnabled()||!navigator.onLine||!localStorage.getItem(ACCESS_KEY)){networkState=localStorage.getItem(ACCESS_KEY)?'offline':'needs code';return;}
 if(attempted.has(m.key)||pending.has(m.key))return;
 attempted.add(m.key);pending.add(m.key);networkState='generating';
 const badge=$('#tls61ArtworkSource');if(token===updateToken&&badge)badge.textContent='✦ Painting this moment online…';
 try{
  const payload={story:m.w.title||m.w.id,genre:m.w.genre||m.w.tone||'',hero:m.w.hero||'',mood:m.s.mood||m.w.tone||'',label:m.s.label||'',title:m.s.title||'',speaker:m.s.speaker||'',line:m.s.line||'',narrative:[m.st.lastTransition||'',m.s.text||''].join(' ').slice(0,2200),scene:m.id,beat:m.st.history?.length||0,choice:m.choice,castBible:window.NightFallCharacter?.bible({world:m.w,scene:m.s,state:m.st})||'',visualDirection:'Paint the precise characters, location and consequences in the narration. Preserve the exact recurring character identities and facial features from the cast memory, but use a different environment and framing when the story advances. '+String(m.s.visualPrompt||'').slice(0,950)};
  const response=await fetch(apiPath('/api/scene-image'),{method:'POST',headers:imageHeaders(),body:JSON.stringify(payload)});
  let data={};try{data=await response.json()}catch(_){}
  if(!response.ok||!data.image)throw Error(data.error||`Image request failed (${response.status})`);
  const raw=await fetch(data.image).then(r=>r.blob());
  const blob=await compressFile(raw);
  await put(m.key,m.w.id,blob);
  remaining=data.budget?.remainingCents??remaining;
  networkState='saved';
  if(token===updateToken&&current?.key===m.key){usePhoto(URL.createObjectURL(blob),true,'online');}
 }catch(err){networkState=String(err.message||'Unable to generate');console.warn('Premium scene image:',networkState);
  if(token===updateToken&&badge)badge.textContent='Offline scene painting · '+networkState.slice(0,64);
 }finally{pending.delete(m.key)}
}
function packaged(w,s,id){const storyId=w.id;if(storyId==='signal'){
 const t=[id,s.label,s.title,s.text].join(' ').toLowerCase();
 let n='signal-maya';if(/basement|cellar|downstairs|stairwell|underground|bunker/.test(t))n='signal-outpost';
 else if(/camera|security|monitor|terminal|control|surveillance/.test(t))n='signal-security';
 else if(/outside|exterior|gate|whiteout|snowfield|blizzard|snowstorm/.test(t))n='signal-exterior';
 return `/art/anime-scenes/${n}.webp`;
 }
 if(LOCAL.has(storyId))return `/art/anime-scenes/${storyId}.webp`;
 return '';
}
function testImage(path){if(!path)return Promise.resolve(false);if(assetOk.has(path))return assetOk.get(path);const task=new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(true);im.onerror=()=>resolve(false);im.src=path});assetOk.set(path,task);return task}
async function fallback(w){try{const cover=await window.TLS35PackStore?.getCover?.(w.id);if(typeof cover==='string'&&cover)return cover}catch(_){};if(typeof tlsFixedCover==='function')return tlsFixedCover(w);return `/covers/${encodeURIComponent(w.id)}.svg`}
async function chosenAsset(w,id,s){const dedicated=dedicatedPath(w.id,id);
 if(await testImage(dedicated))return{src:dedicated,source:'built-in'};
 const authored=authoredPainting(w,id);if(await testImage(authored))return{src:authored,source:'authored'};
 const bundled=packaged(w,s,id);if(await testImage(bundled))return{src:bundled,source:'built-in'};
 return{src:await fallback(w),source:'cover'};
}
function dropLegacy(){document.getElementById('tls56SceneCanvas')?.remove();document.getElementById('tls56SceneHUD')?.remove();}
function releasePreviews(){for(const u of previewUrls)URL.revokeObjectURL(u);previewUrls.clear();document.querySelectorAll('#choices .tls61-choice-preview').forEach(x=>x.remove())}
async function render(){
 // The exact-scene engine owns visuals once installed. Never lay a generic
 // cover over its loading screen or completed unique picture.
 if(window.TLSVisuals?.paintScene){
   ++updateToken;active='';
   const legacyBadge=$('#tls61ArtworkSource');if(legacyBadge)legacyBadge.hidden=true;
   return;
 }
 const m=currentModel();if(!m||!document.body.classList.contains('playing'))return;
 if(m.stableKey===active)return;active=m.stableKey;current=m;const token=++updateToken;
 dropLegacy();releasePreviews();atmosphere(m);
 const saved=await read(m.key);if(token!==updateToken)return;
 const common=saved||m.choice&&await read(m.baseKey);if(token!==updateToken)return;
 if(common){usePhoto(URL.createObjectURL(common),true,saved?'imported':'saved');}else{
   // Prefer detailed painted art; explicitly exclude old abstract ZIP scene frames.
   const asset=await chosenAsset(m.w,m.id,m.s);if(token!==updateToken)return;usePhoto(asset.src,false,asset.source);
 }
 // Choice artwork would reveal the next scene before the player makes a decision.
 // Keep the current scene's full artwork, but skip future-scene previews.
 if(!window.TLSV642Choices?.noSpoilers)attachPreviews(m,token);
 // The exact-scene renderer owns ALL new paid requests. A second generator
 // here could spend twice for the same moment and bypass its budget check.
 if(!common)networkState='handled by unique scene artwork';
}
async function attachPreviews(m,token){const buttons=[...document.querySelectorAll('#choices .choice')],choices=choiceOptions(m.s);
 for(let i=0;i<choices.length&&i<buttons.length;i++){
  const c=choices[i],b=buttons[i],next=sceneFor(m.w,m.st,c.next);if(!next||!b||!b.isConnected)continue;
  const key=idFor(m.w,c.next,next,c.label),base=idFor(m.w,c.next,next);
  const blob=await read(key)||await read(base);if(token!==updateToken)return;
  // Only show a preview when it reflects that decision, not the same generic cover.
  let src='',isObject=false;
  if(blob){src=URL.createObjectURL(blob);isObject=true;previewUrls.add(src)}
  else if(dedicatedPath(m.w.id,c.next)!==authoredPainting(m.w,m.id)&&await testImage(dedicatedPath(m.w.id,c.next))){src=dedicatedPath(m.w.id,c.next)}
  else if(authoredPainting(m.w,c.next)&&authoredPainting(m.w,c.next)!==authoredPainting(m.w,m.id)&&await testImage(authoredPainting(m.w,c.next))){src=authoredPainting(m.w,c.next)}
  else if(m.w.id==='signal'){
   const preview=packaged(m.w,next,c.next),existing=packaged(m.w,m.s,m.id);
   if(preview!==existing&&await testImage(preview))src=preview;
  }
  if(token!==updateToken){if(isObject){URL.revokeObjectURL(src);previewUrls.delete(src)}return}
  if(!src||!b.isConnected)continue;
  const wrap=document.createElement('span');wrap.className='tls61-choice-preview';
  const img=document.createElement('img');img.src=src;img.alt='Artwork preview for '+c.label;img.loading='lazy';wrap.appendChild(img);b.prepend(wrap);
 }
}
function addTools(){const target=$('#game .tools');if(!target)return;
 if(!tools){tools=document.createElement('button');tools.className='btn';tools.id='tls61ArtStudioButton';tools.type='button';tools.textContent='🎨 Scene Artwork';tools.addEventListener('click',openStudio)}
 if(!tools.isConnected)target.appendChild(tools);
 const stage=$('#stage');if(stage&&!status){status=document.createElement('div');status.id='tls61ArtworkSource';status.className='tls61-art-source';status.textContent='Offline illustrated story';stage.append(status)}
}
async function compressFile(file){if(!file?.type.startsWith('image/'))throw Error('Select an image file.');if(file.size>20_000_000)throw Error('Please choose an image smaller than 20 MB.');
 let image;try{image=await createImageBitmap(file)}catch(_){throw Error('This image format cannot be opened on your phone. Try PNG, JPG, or WebP.')}
 try{const max=1500,scale=Math.min(1,max/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
 const output=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.84));if(!output)throw Error('Your phone could not compress this image.');if(output.size>5_000_000)throw Error('Image is still too large.');return output;
 }finally{image.close?.()}
}
function closeStudio(){if(!dialog)return;dialog.remove();dialog=null}
function openStudio(){const m=currentModel();if(!m){alert('Open a story first.');return}
 closeStudio();dialog=document.createElement('section');dialog.id='tls61Studio';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','tls61StudioTitle');
 const box=document.createElement('div');box.className='tls61-studio-card';dialog.appendChild(box);
 const heading=document.createElement('header'),title=document.createElement('h2');title.id='tls61StudioTitle';title.textContent='Scene Artwork Studio';
 const close=document.createElement('button');close.type='button';close.className='tls61-close';close.textContent='✕ Close';close.onclick=closeStudio;heading.append(title,close);box.append(heading);
 const sub=document.createElement('p');sub.className='tls61-sub';sub.textContent=`${m.w.title} · ${m.s.title||m.s.label||m.id}`;box.append(sub);
 const info=document.createElement('p');info.textContent='Premium paintings are generated on your server for new moments, then saved on this phone. Once saved they work offline. Your existing imported and saved pictures are never overwritten.';box.append(info);
 const settings=document.createElement('div');settings.className='tls63-settings';
 const onlineLabel=document.createElement('label'),onlineCheck=document.createElement('input');onlineCheck.type='checkbox';onlineCheck.checked=onlineEnabled();onlineLabel.append(onlineCheck,document.createTextNode(' Generate premium paintings when online'));
 onlineCheck.onchange=()=>{localStorage.setItem(ONLINE_KEY,String(onlineCheck.checked));if(onlineCheck.checked)attempted.delete(m.key);active='';render()};settings.append(onlineLabel);
 const motionLabel=document.createElement('label'),motionCheck=document.createElement('input');motionCheck.type='checkbox';motionCheck.checked=motionEnabled();motionLabel.append(motionCheck,document.createTextNode(' Free cinematic movement and atmosphere'));
 motionCheck.onchange=()=>{localStorage.setItem(MOTION_KEY,String(motionCheck.checked));document.body.dataset.tls63Motion=motionCheck.checked?'on':'off'};settings.append(motionLabel);
 const accessLabel=document.createElement('label');accessLabel.textContent='Private image access code (set the same value in Render):';accessLabel.className='tls63-access-label';
 const code=document.createElement('input');code.type='password';code.autocomplete='off';code.placeholder='Your 16+ character image code';code.value=localStorage.getItem(ACCESS_KEY)||'';
 const saveCode=document.createElement('button');saveCode.type='button';saveCode.textContent='Save access code';saveCode.onclick=()=>{const v=code.value.trim();if(v&&v.length<16){alert('Choose a code of at least 16 characters.');return}if(v)localStorage.setItem(ACCESS_KEY,v);else localStorage.removeItem(ACCESS_KEY);attempted.delete(m.key);networkState=v?'ready':'needs code';active='';render();budgetStatus.textContent=v?'Code saved only on this phone.': 'Access code cleared.'};
 const budgetStatus=document.createElement('p');budgetStatus.className='tls61-feedback';budgetStatus.textContent=remaining===null?'Monthly allowance: up to $10 in reserved image budget.':'Remaining image reservation allowance: $'+(remaining/100).toFixed(2);
 const budgetButton=document.createElement('button');budgetButton.type='button';budgetButton.textContent='Check monthly budget';budgetButton.onclick=async()=>{budgetButton.disabled=true;budgetStatus.textContent='Checking…';try{const r=await fetch(apiPath('/api/image-budget'),{headers:{'X-TLS-Image-Code':localStorage.getItem(ACCESS_KEY)||''}}),data=await r.json();if(!r.ok)throw Error(data.error||'Unavailable');remaining=data.remainingCents;budgetStatus.textContent=`${data.month}: $${(data.reservedCents/100).toFixed(2)} reserved of $10.00 · ${data.availableRequests} requests left at $0.08 each.`}catch(err){budgetStatus.textContent=err.message||'Budget unavailable'}finally{budgetButton.disabled=false}};
 const retry=document.createElement('button');retry.type='button';retry.textContent='Generate missing scene now';retry.onclick=async()=>{if(await read(m.key)||await read(m.baseKey)){budgetStatus.textContent='Scene already has saved artwork. Remove its image first if you want to generate a replacement.';return}attempted.delete(m.key);active='';await render();budgetStatus.textContent='Online request started if internet, code and budget are ready. Your offline painting stays visible until ready.'};
 settings.append(accessLabel,code,saveCode,budgetButton,retry,budgetStatus);box.append(settings);
 const scope=document.createElement('label');scope.className='tls61-scope';
 const chk=document.createElement('input');chk.type='checkbox';chk.checked=!m.choice;scope.append(chk,document.createTextNode(m.choice?' Use this picture for the whole chapter, including other choices':' Save this picture for this chapter'));box.append(scope);
 if(m.choice){let p=document.createElement('p');p.className='tls61-sub';p.textContent='Current decision: '+m.choice;box.append(p)}
 const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,image/avif';input.id='tls61FilePicker';box.append(input);
 const output=document.createElement('p');output.className='tls61-feedback';output.setAttribute('role','status');output.textContent='Tip: Use a portrait anime painting for the best appearance.';box.append(output);
 const actions=document.createElement('div');actions.className='tls61-actions';
 const saveBtn=document.createElement('button');saveBtn.type='button';saveBtn.textContent='Save picture to this scene';
 const remove=document.createElement('button');remove.type='button';remove.textContent='Remove custom picture';
 const selectKey=()=>chk.checked?m.baseKey:m.key;
 saveBtn.onclick=async()=>{const f=input.files?.[0];if(!f){output.textContent='Choose a PNG, JPG, or WebP picture first.';return}saveBtn.disabled=true;output.textContent='Preparing picture…';
  try{const blob=await compressFile(f);await put(selectKey(),m.w.id,blob);output.textContent='Saved to your phone. This moment will show your image next time.';active='';await render();}
  catch(err){output.textContent='Could not save: '+err.message}finally{saveBtn.disabled=false}
 };
 remove.onclick=async()=>{if(!confirm('Remove the custom picture for this scene? Existing story artwork will remain.'))return;await erase(selectKey());output.textContent='Custom picture removed.';active='';await render()};
 actions.append(saveBtn,remove);box.append(actions);
 const hint=document.createElement('p');hint.className='tls61-sub';hint.textContent='Offline use costs nothing. Each new online image needs a connection, the Render image gateway and available monthly allowance. The optional manual picture import below always works offline.';box.append(hint);
 dialog.addEventListener('click',e=>{if(e.target===dialog)closeStudio()});document.body.append(dialog);close.focus();
}
function boot(){addTools();const a=$('#stage .scene-art');if(!a)return;
 sceneObserver=new MutationObserver(()=>{active='';render()});sceneObserver.observe(a,{attributes:true,attributeFilter:['data-scene-key']});
 bodyObserver=new MutationObserver(()=>{addTools();if(document.body.classList.contains('playing'))render();else{updateToken++;active='';current=null;clearPictureUrl();releasePreviews();closeStudio()}});bodyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 const n=$('#narrative');if(n){narrativeObserver=new MutationObserver(()=>{active='';render()});narrativeObserver.observe(n,{childList:true,characterData:true,subtree:true})}
 document.addEventListener('click',e=>{if(e.target.closest('#choices .choice'))setTimeout(()=>{active='';render()},0)},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog)closeStudio()});
 document.body.dataset.tls63Motion=motionEnabled()?'on':'off';
 render();console.info('TLS v6.3: online premium scene painting, local animation, offline fallback and image studio ready.');
}
window.TLS61StoryArt={version:'6.3-premium',refresh:()=>{active='';return render()},openStudio,status:()=>({scene:current?.id||null,story:current?.w?.id||null,imageSource:$('#stage .scene-art')?.dataset.tls61ArtSource||'none',offlinePaintings:8,onlineEnabled:onlineEnabled(),motionEnabled:motionEnabled(),imageService:networkState,budgetRemainingCents:remaining})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
