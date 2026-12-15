/* NightFall exact-scene online art: one image for one saved scene occurrence.
 * It never substitutes a cover or another chapter's image for a new scene.
 * Pack ZIPs contain STORE entries of WebP/JPEG/PNG (already compressed) and are read
 * directly as Blobs — no persistent extraction, no duplicate copies on disk.
 */
(()=>{'use strict';
if(window.TLSVisuals)return;
const INDEX=window.TLSV34ArtIndex||{};
const PREF='tls_live_scene_art_opt_in_v1';
const CODE='nf_picture_access_code_v1';
const STUDIO_CODE='tls63_image_access_code';
const DBNAME='tls_visual_art_343',STORE='images';
let pack=null,packId='',packPending=null,visualToken=0,attached=false;
let currentObjectUrl='',currentArtKey='',lastRequestedKey='',didWarn=false,expectedBackground='none';
let button=null,observer=null,bodyObserver=null;
let gatewayCheckedAt=0,gatewayReady=false,gatewayMessage='',gatewayPending=null;
const hotArt=new Map();let writesSinceSweep=0;
// A story may render several times while the image service is working. Keep
// one paid request per exact scene, even if a newer UI render supersedes it.
const pendingPictures=new Map();
const previewListeners=new Map();
const savingPictures=new Set();
// A manual replacement must bypass both the exact bundled pack and the image cache.
const forcedRegenerations=new Set();
let rememberedArtCode='',artAuthRejected=false,lifeBlockedMonth='';
 const currentUtcMonth=()=>new Date().toISOString().slice(0,7);
 const lifeLimitBlocked=w=>w?.id==='nightfall-my-life'&&lifeBlockedMonth===currentUtcMonth();
// A streamed story beat supplies its binding visual plan before the rest of
// the dialogue. Start exactly ONE image request and attach it to the eventual
// scene ID. Never substitute an unrelated cached picture.
const prefetchedActions=new Map();
const safeId=s=>/^[a-zA-Z0-9_-]{1,90}$/.test(String(s||''));
const activeWorld=()=>{try{return typeof selected==='undefined'?null:selected}catch(_){return null}};
const activeState=()=>{try{return typeof state==='undefined'?null:state}catch(_){return null}};
const stage=()=>document.querySelector('#stage');
const sourceArt=()=>document.querySelector('#stage .scene-art');
const artElement=()=>document.querySelector('#nfExactSceneArt')||sourceArt();
const getScene=()=>{const w=activeWorld(),s=activeState();return w&&s?(s.aiScenes?.[s.scene]||w.scenes?.[s.scene]||w.scenes?.start):null};
function previousSavedScene(s,id){
 const scenes=s?.aiScenes||{},ids=Object.keys(scenes),index=ids.indexOf(id);
 const previous=index>0?scenes[ids[index-1]]:null;
 return previous?{label:String(previous.label||'').slice(0,90),narrative:String(previous.nfNow||previous.text||'').slice(-1000)}:null;
}
function log(...s){console.info('VISUAL:',...s)}
function reportArtError(error){
 const code=String(error?.code||'');
 if(code==='wallet_empty')return 'RUNWARE WALLET EMPTY · TAP HERE TO RETRY AFTER TOP-UP';
 if(code==='rate_limited')return 'ART RATE LIMITED · WAIT ONE MINUTE';
 if(code==='monthly_limit'){lifeBlockedMonth=currentUtcMonth();return 'LIFE ART MONTHLY ALLOWANCE REACHED · SAVES SAFE';}
 if(code==='content_filtered')return 'PROVIDER FILTERED THIS SCENE ART · SAVED';
 if(code==='provider_rejected'||code==='invalid_scene')return 'SCENE ART REQUEST REJECTED · SAVED';
 if(code.startsWith('budget_store_'))return 'LIFE ART ALLOWANCE STORAGE OFFLINE · TAP HERE TO RETRY';
 if(code==='life_not_configured')return 'LIFE ART SERVER CONFIGURATION REQUIRED';
 if(code==='provider_not_configured'||code==='provider_quota')return 'ART SERVER ACCOUNT NEEDS ATTENTION';
 if(code==='access_denied')return 'CONNECT YOUR ART ACCESS CODE';
 return 'ART NOT READY · TAP HERE TO RETRY';
}
function status(msg){const badge=document.getElementById('artStatus');if(!badge)return;if(!msg){badge.style.display='none';badge.removeAttribute('role');badge.removeAttribute('tabindex');return;}badge.style.display='block';badge.textContent=msg;const retry=/TAP HERE TO RETRY/.test(msg);badge.style.pointerEvents=retry?'auto':'none';badge.style.cursor=retry?'pointer':'default';if(retry){badge.setAttribute('role','button');badge.setAttribute('tabindex','0');}else{badge.removeAttribute('role');badge.removeAttribute('tabindex');}}
function clearObject(){if(currentObjectUrl){URL.revokeObjectURL(currentObjectUrl);currentObjectUrl='';}}
function display(path,isBlob=false){const a=artElement();if(!a||!path)return;clearObject();if(isBlob)currentObjectUrl=path;a.style.backgroundImage=`linear-gradient(180deg,#08132926,#0b112222 45%,#0a0a1b73 100%),url("${path}")`;expectedBackground=a.style.backgroundImage;a.style.backgroundPosition='center 28%';a.style.backgroundSize='cover';a.style.filter='none';}
function packImages(bytes){
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>data.getUint16(i,true),u32=i=>data.getUint32(i,true),len=bytes.length;
 let eocd=-1;for(let p=len-22;p>=Math.max(0,len-65557);p--){if(u32(p)===0x06054b50){eocd=p;break}}
 if(eocd<0)throw Error('No ZIP directory');
 const count=u16(eocd+10),dirAt=u32(eocd+16),files=new Map();
 if(count>120||dirAt>=len||len>14_000_000)throw Error('ZIP too large');
 let pos=dirAt,total=0;
 for(let i=0;i<count;i++){
  if(pos+46>len||u32(pos)!==0x02014b50)throw Error('Invalid ZIP entry');
  const method=u16(pos+10),size=u32(pos+20),uncompressed=u32(pos+24),nameLen=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),offset=u32(pos+42);
  if(pos+46+nameLen+extra+comment>len)throw Error('Invalid ZIP directory length');
  const name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+nameLen));pos+=46+nameLen+extra+comment;
  if(!/^(?:scenes\/[A-Za-z0-9_-]{1,90}|cover)\.(?:webp|png|jpe?g)$/.test(name))continue;
  if(method!==0||size!==uncompressed||size>4_500_000||total+size>12_000_000||offset+30>len||u32(offset)!==0x04034b50)throw Error('Unsupported pack entry');
  const begin=offset+30+u16(offset+26)+u16(offset+28);if(begin+size>len)throw Error('Truncated image');
  if(files.has(name))throw Error('Duplicate scene image');
  files.set(name,bytes.subarray(begin,begin+size));total+=size;
 }
 return files;
}
async function getPack(id){
 if(!safeId(id))return null;
 if(packId===id)return pack;
 if(packPending?.id===id)return packPending.promise;
 pack=null;packId=id;
 const promise=(async()=>{try{
  let bytes=await window.TLS35PackStore?.getZip?.(id);
  if(!bytes){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
     let response;try{response=await fetch('/story-packs/'+encodeURIComponent(id)+'.zip',{cache:'default',signal:controller.signal})}
     finally{clearTimeout(timer)}
    if(!response.ok)return null;
    const len=Number(response.headers.get('content-length'))||0;if(len>14_000_000)throw Error('Pack exceeds limit');
    bytes=new Uint8Array(await response.arrayBuffer());
  }
  const images=packImages(bytes);
  // Changing stories in the middle of an asynchronous fetch cannot install stale art.
  if(packId===id){pack=images;log('Loaded story pack',id,images.size,'images')}
  return images;
 }catch(e){log('Story pack not installed for',id,e.message);return null}})();
 packPending={id,promise};try{return await promise}finally{if(packPending?.promise===promise)packPending=null}
}
function imageFor(files,scene){if(!files||!safeId(scene))return null;
 for(const ext of ['webp','jpg','jpeg','png']){const name='scenes/'+scene+'.'+ext;if(files.has(name))return {name,bytes:files.get(name)}}return null;
}
function objectFor(entry){const type=entry.name.endsWith('.webp')?'image/webp':entry.name.endsWith('.png')?'image/png':'image/jpeg';return URL.createObjectURL(new Blob([entry.bytes],{type}));}
function openDB(){return new Promise(resolve=>{if(!('indexedDB'in window))return resolve(null);
 let req;try{req=indexedDB.open(DBNAME,1)}catch(_){return resolve(null)}
 req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'key'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null);
})}
async function cacheGet(key){if(hotArt.has(key))return hotArt.get(key);const db=await openDB();if(!db)return null;return new Promise(resolve=>{try{const tr=db.transaction(STORE,'readonly'),q=tr.objectStore(STORE).get(key);q.onsuccess=()=>{const blob=q.result?.blob||null;if(blob){hotArt.set(key,blob);if(hotArt.size>8)hotArt.delete(hotArt.keys().next().value)}resolve(blob)};q.onerror=()=>resolve(null);tr.oncomplete=()=>db.close()}catch(_){db.close();resolve(null)}})}
async function cacheDelete(key){
 hotArt.delete(key);const db=await openDB();if(!db)return;
 await new Promise(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(key);tx.oncomplete=()=>resolve();tx.onerror=()=>resolve()}catch(_){resolve()}});db.close();
}
async function cachePut(key,storyId,blob){if(blob.size>3_200_000)return;hotArt.set(key,blob);if(hotArt.size>8)hotArt.delete(hotArt.keys().next().value);const db=await openDB();if(!db)return;
 await new Promise(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put({key,storyId,blob,at:Date.now(),size:blob.size});tx.oncomplete=()=>resolve();tx.onerror=()=>resolve()}catch(_){resolve()}});db.close();
 // Bound disk usage; images stay in compressed WebP inside IndexedDB.
 if(++writesSinceSweep%8!==0)return;const evict=await openDB();if(!evict)return;try{const tx=evict.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),req=store.getAll();req.onsuccess=()=>{const rows=req.result.sort((a,b)=>b.at-a.at);let sum=0;for(let i=0;i<rows.length;i++){sum+=(rows[i].size||0);if(i>=140||sum>70_000_000)store.delete(rows[i].key)}};tx.oncomplete=()=>evict.close();tx.onerror=()=>evict.close()}catch(_){evict.close()}
}
async function toWebP(data){
 // Render already sends compressed phone-sized JPEG. Re-encoding every picture
 // in a canvas wastes seconds of CPU and battery on lower-end Android devices.
 const response=await fetch(data);if(!response.ok)throw Error('Image data missing');
 const blob=await response.blob();if(blob.size<=3_200_000)return blob;
 if(!('createImageBitmap' in window))return blob;
 let bitmap=null;try{bitmap=await createImageBitmap(blob);
  const canvas=document.createElement('canvas'),scale=Math.min(1,1250/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  return await new Promise(resolve=>canvas.toBlob(value=>resolve(value||blob),'image/webp',.78));
 }finally{bitmap?.close?.()}
}

// A monster's *first actual painting*, not only a text seed, becomes the
// visual anchor for later images in this one saved story. No server-side
// storage of users' story images is required.
const creatureReferencePending=new Map();
function creatureReferenceKey(w,run){
 const identity=run?.nfVisualIdentity?.seed||'legacy';
 return 'nf-monster-reference|'+w.id+'|'+identity;
}
function creatureInScene(value){return /\b(?:monster|creature|beast)\b/i.test(String(value||''));}
async function dataUriForReference(blob){
 if(!(blob instanceof Blob)||blob.size<100||!/^image\/(?:jpeg|png|webp)$/.test(blob.type))return null;
 let input=blob;
 if(blob.size>480000&&'createImageBitmap' in window){
  try{
   const bitmap=await createImageBitmap(blob);
   try{
    const canvas=document.createElement('canvas'),scale=Math.min(1,384/bitmap.width,576/bitmap.height);
    canvas.width=Math.max(16,Math.round(bitmap.width*scale));
    canvas.height=Math.max(16,Math.round(bitmap.height*scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    input=await new Promise(resolve=>canvas.toBlob(b=>resolve(b||blob),'image/jpeg',.74));
   }finally{bitmap.close?.()}
  }catch(_){input=blob}
 }
 if(input.size>670000)return null;
 return await new Promise(resolve=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(typeof reader.result==='string'?reader.result:null);
  reader.onerror=()=>resolve(null);
  reader.readAsDataURL(input);
 });
}
async function findPreviouslyDrawnMonster(w,run){
 const db=await openDB();if(!db)return null;
 const candidates=Object.entries(run?.aiScenes||{}).filter(([id,scene])=>
  safeId(id)&&creatureInScene([scene?.text,scene?.visualPrompt,scene?.title].join(' ')));
 // The first "monster" mention might only show a distant shadow.
 // Prefer the earliest detailed on-screen encounter, then fall back to any
 // older picture if no unmistakable encounter was cached.
 const visible=candidates.filter(([,scene])=>!/\b(?:silhouette|shadow|out of sight|unseen|distant shape)\b/i.test(
   String(scene?.visualPrompt||'')+' '+String(scene?.text||'')));
 const scenes=(visible.length?visible:candidates).map(([id])=>id);
 if(!scenes.length){db.close();return null;}
 return new Promise(resolve=>{
  try{
   const tx=db.transaction(STORE,'readonly'),q=tx.objectStore(STORE).getAll();
   q.onsuccess=()=>{
    const rows=q.result||[],prefix=w.id+'|';
    const found=scenes.map(id=>rows.find(row=>row.storyId===w.id&&
      typeof row.key==='string'&&row.key.startsWith(prefix+id+'|')&&row.blob instanceof Blob))
      .find(Boolean);
    resolve(found?.blob||null);
   };
   q.onerror=()=>resolve(null);
   tx.oncomplete=()=>db.close();
   tx.onerror=()=>{db.close();resolve(null)};
  }catch(_){db.close();resolve(null)}
 });
}
async function imageReferenceForMonster(w,run,sceneText){
 if(!creatureInScene(sceneText)||!w||!run)return null;
 const key=creatureReferenceKey(w,run);
 if(creatureReferencePending.has(key))return creatureReferencePending.get(key);
 const task=(async()=>{
  let blob=await cacheGet(key);
  if(!blob){
   blob=await findPreviouslyDrawnMonster(w,run);
   if(blob)cachePut(key,w.id,blob).catch(()=>{});
  }
  return blob?await dataUriForReference(blob):null;
 })();
 creatureReferencePending.set(key,task);
 try{return await task}finally{if(creatureReferencePending.get(key)===task)creatureReferencePending.delete(key)}
}
async function pinCreatureReference(w,run,sceneText,image){
 if(!creatureInScene(sceneText)||!w||!run)return;
 const key=creatureReferenceKey(w,run);
 if(await cacheGet(key))return;
 const blob=image instanceof Blob?image:(typeof image==='string'&&safePicture(image)?
  await fetch(image).then(r=>r.blob()):null);
 if(blob&&blob.size<=3200000)await cachePut(key,w.id,blob);
}
function currentRunKey(){
 try{return typeof activeSlotId!=='undefined'&&activeSlotId?String(activeSlotId).slice(0,100):''}
 catch(_){return ''}
}
function currentRunTitle(w){
 try{
  const id=currentRunKey(),slot=id&&typeof getSlot==='function'?getSlot(id):null;
  if(slot?.name)return String(slot.name).slice(0,120);
 }catch(_){}
 return String(w?.title||'Current story').slice(0,120);
}
function sceneKey(w,scene,sceneData,progress={}){const content=(sceneData?.nfArtRevision===1?[sceneData.title,sceneData.label,sceneData.line,sceneData.text,sceneData.visualPrompt]:[sceneData?.title,sceneData?.label,sceneData?.line,sceneData?.text,progress?.lastDecision?.at||'start',progress?.count||0,progress?.sceneDirection||'']).join('|');let hash=2166136261;
 for(let i=0;i<content.length;i++)hash=Math.imul(hash^content.charCodeAt(i),16777619);return (currentRunKey()||'legacy')+'|'+w.id+'|'+scene+'|'+(hash>>>0).toString(36);
}
function accessCode(){
 try{return localStorage.getItem(CODE)||localStorage.getItem(STUDIO_CODE)||rememberedArtCode||''}
 catch(_){return rememberedArtCode||''}
}
function rememberArtCode(raw){
 const code=String(raw||'').trim();if(code.length<16)return false;
 rememberedArtCode=code;artAuthRejected=false;
 try{
  localStorage.setItem(CODE,code);localStorage.setItem(STUDIO_CODE,code);
  return localStorage.getItem(CODE)===code;
 }catch(_){return false}
}
function changeArtAccessCode(){
 const entered=prompt('Enter your NightFall picture access code. NightFall will remember it on this phone. Do not enter your Runware API key.');
 if(entered===null)return false;
 if(entered.trim().length<16){alert('The picture access code needs at least 16 characters.');return false}
 const persisted=rememberArtCode(entered);
 if(!persisted)alert('Phone storage could not save the picture code; it will work only until this page closes. Check Android app storage settings.');
 lastRequestedKey='';currentArtKey='';updateButton();
 return true;
}
function canGenerate(){try{return accessCode().length>=16&&navigator.onLine!==false}catch(_){return false}}
function requestPicture(key,payload,onPreview){
 if(pendingPictures.has(key)){
  if(onPreview)previewListeners.get(key)?.add(onPreview);
  return pendingPictures.get(key);
 }
 const listeners=new Set(onPreview?[onPreview]:[]);previewListeners.set(key,listeners);
 const job=(async()=>{
  const headers={'Content-Type':'application/json','X-TLS-Image-Code':accessCode()};
  let response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/scene-image-stream'):'/api/scene-image-stream',{
   method:'POST',headers,body:JSON.stringify(payload)
  });
  // Older Render deployments use the original JSON endpoint. Fall back only
  // on a missing route, never after a paid request may have been reserved.
  if(response.status===404||response.status===405){
   response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/scene-image'):'/api/scene-image',{
    method:'POST',headers,body:JSON.stringify(payload)
   });
   const data=await response.json();
   if(!response.ok||!data.image){
    if(response.status===401)artAuthRejected=true;
    const failure=Error(data.error||'Picture generation failed');failure.code=response.status===401?'invalid_access_code':(data.code||'');throw failure;
   }
   if(!safePicture(data.image))throw Error('Invalid picture response');
   return data;
  }
  if(!response.ok){
   const data=await response.json().catch(()=>({}));
   if(response.status===401)artAuthRejected=true;
   const failure=Error(data.error||'Picture generation failed');failure.code=response.status===401?'invalid_access_code':(data.code||'');throw failure;
  }
  if(!response.body?.getReader)throw Error('This Android WebView cannot read live scene images');
  const reader=response.body.getReader(),decoder=new TextDecoder();
   let buffer='',finalPicture=null,lastPreview=null;
  const accept=line=>{
   if(!line.trim())return;
   const frame=JSON.parse(line);
   if(frame.kind==='error'){const failure=Error(frame.error||'Picture generation failed');failure.code=frame.code||'';throw failure;}
   if(frame.kind!=='partial'&&frame.kind!=='final')return;
   if(!safePicture(frame.image))throw Error('Invalid picture in image stream');
    if(frame.kind==='partial'){lastPreview=frame;for(const notify of listeners){try{notify(frame)}catch(_){}}}
   if(frame.kind==='final')finalPicture=frame;
  };
   try{
   while(true){
    const chunk=await reader.read();if(chunk.done)break;
    buffer+=decoder.decode(chunk.value,{stream:true});
    if(buffer.length>8_000_000)throw Error('Image stream too large');
    let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);accept(line);if(finalPicture)break}
    if(finalPicture){reader.cancel().catch(()=>{});break;}
   }
    if(!finalPicture){buffer+=decoder.decode();if(buffer.trim())accept(buffer);}
   }catch(error){
    // A complete-looking streamed preview can be on-screen even when the
    // final acknowledgement fails. Do not call that picture unavailable.
    if(!lastPreview)throw error;
   }finally{reader.releaseLock?.()}
   if(!finalPicture&&lastPreview)return {...lastPreview,kind:'preview-only'};
   if(!finalPicture)throw Error('Image stream ended before the final scene');
  return finalPicture;
 })();
 pendingPictures.set(key,job);
 job.finally(()=>{if(pendingPictures.get(key)===job)pendingPictures.delete(key);previewListeners.delete(key)}).catch(()=>{});
 return job;
}
// Decode before switching the visible scene; a CSS assignment alone is not a decoded image.
async function decodePicture(image){
 const started=performance.now();
 const img=new Image();img.decoding='async';img.src=image;
 let timer;
 try{
  if(typeof img.decode!=='function')return {ms:null,ok:true};
  await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('decode timeout')),4000)})]);
  return {ms:Math.round(performance.now()-started),ok:true};
 }catch(_){return {ms:null,ok:false}}finally{clearTimeout(timer)}
}
function safePicture(image){
 return typeof image==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)&&image.length<=6_000_000;
}
function sceneEquipment(run){
 const player=(run?.items||[]).filter(i=>Number(i?.qty)>0).slice(0,12).map(i=>String(i.name||'').slice(0,65)).filter(Boolean);
 const npcs=Object.entries(run?.npcInventory||{}).slice(0,12).map(([person,items])=>({
  person:String(person).slice(0,45),
  owns:(Array.isArray(items)?items:[]).filter(i=>Number(i?.qty)>0).slice(0,8).map(i=>String(i.name||'').slice(0,65)).filter(Boolean)
 })).filter(x=>x.owns.length);
 return JSON.stringify({playerCarries:player,npcOwns:npcs}).slice(0,750);
}
function monsterIdentitySeed(sceneText,run){
 if(!/\b(?:monster|creature|beast)\b/i.test(String(sceneText||'')))return null;
 const raw=Number(run?.nfVisualIdentity?.seed);
 return Number.isFinite(raw)?((Math.floor(raw)^0x4d4f4e53)>>>0)||1:null;
}
function prefetchForAction({sceneId,visualPrompt,finalScene,playerSpace,action,actionStartedAt}={}){
 const w=activeWorld(),s=activeState(),scene=getScene();
 if(!w||!s||!scene||!safeId(sceneId)||!canGenerate()||lifeLimitBlocked(w)||typeof visualPrompt!=='string'||visualPrompt.trim().length<25)return null;
 // A prefetch must be built from the committed next scene, not the previous speaker or setting.
 if(!finalScene||typeof finalScene.text!=='string'||!finalScene.text.trim())return null;
 if(prefetchedActions.has(sceneId))return prefetchedActions.get(sceneId).promise;
 const previousScene=s.scene;
 const record={sceneId,storyId:w.id,state:s,previousScene,cancelled:false,image:null,preview:null,promise:null,
  actionStartedAt:Number.isFinite(actionStartedAt)?actionStartedAt:performance.now(),firstArtLogged:false};
 prefetchedActions.set(sceneId,record);
 const payload={
   storyId:w.id,storyAge:w.id==='nightfall-my-life'?(Number(s.nfLife?.age)||18):null,
   story:currentRunTitle(w),genre:w.genre,hero:s.character?.name||w.hero,
   heroGender:String(window.NightFallCharacter?.forRun?.(s,w)?.gender||s.character?.gender||window.NightFallCharacter?.get?.()?.gender||'').slice(0,12),
   previousNarrative:String(scene.nfNow||scene.text||'').slice(-1000),previousLabel:String(scene.label||'').slice(0,90),
    mood:scene.mood||w.tone,scene:sceneId,playerSpace:playerSpace||s.nfPlayerSpace||scene.playerSpace||null,
   label:finalScene.location||finalScene.label,location:finalScene.location,title:finalScene.title,
   speaker:finalScene.speaker,line:finalScene.line,narrative:finalScene.text.slice(0,1400),
   choice:String(action||'').slice(0,220),beat:(s.count||0)+1,
   audience:typeof tlsAudience==='function'?tlsAudience():{},
   castBible:window.NightFallCharacter?.bible?.({world:w,scene:{...finalScene,text:finalScene.text+' '+visualPrompt,nfNow:finalScene.text},state:s})||'',
   equipment:sceneEquipment(s),
   imageIdentitySeed:monsterIdentitySeed(visualPrompt,s),
   visualDirection:'Depict THIS visual scene plan exactly: '+visualPrompt.slice(0,430)+
     '. Same ongoing story and exact recurring character appearances. One expressive cinematic anime frame; no text or reused cover.'
 };
 const canShow=()=>!record.cancelled&&activeWorld()?.id===w.id&&activeState()===s&&
   (s.scene===previousScene||s.scene===sceneId);
 let previewSequence=0;
 const show=async(image,kind)=>{
  if(!canShow()||!safePicture(image))return;
  record.preview=image;
  if(s.scene!==sceneId)return; // Never show a future scene over old dialogue.
  const seq=++previewSequence;
  const decoded=await decodePicture(image);
  if(!canShow()||s.scene!==sceneId||seq!==previewSequence||record.image||!decoded.ok)return;
  // While the new beat is still being written, this is its REAL generated
  // illustration, created from the text model's committed visual plan.
  if(s.scene===previousScene&&!document.body.classList.contains('nf-generating'))return;
  const a=artElement();if(!a)return;
  a.dataset.tlsSceneImage=kind+':'+sceneId;
  display(image);record.hasVisiblePreview=true;
  // Once real art is already visible, an old "finishing" label looks like
  // a contradictory error. Only report a problem if finalization fails.
  status(s.scene===previousScene?'WRITING THE NEXT SCENE…':'');
  if(!record.firstArtLogged){
   record.firstArtLogged=true;
   const actionToPictureMs=Math.round(performance.now()-record.actionStartedAt);
   const metrics={scene:sceneId,story:w.id,actionToPictureMs,kind};
   log('First new action image visible',metrics);
   window.NightFallArtTimings=Array.isArray(window.NightFallArtTimings)?window.NightFallArtTimings:[];
   window.NightFallArtTimings.push(metrics);
   if(window.NightFallArtTimings.length>20)window.NightFallArtTimings.shift();
   window.dispatchEvent(new CustomEvent('nightfall:art-performance',{detail:metrics}));
  }
 };
 const key='prewarm|'+(currentRunKey()||'legacy')+'|'+w.id+'|'+sceneId;
 record.promise=(async()=>{
   const reference=await imageReferenceForMonster(w,s,finalScene.text+' '+visualPrompt);
   if(reference){payload.imageReference=reference;delete payload.imageIdentitySeed;}
   const data=await requestPicture(key,payload,frame=>show(frame.image,'action-preview'));
   if(!reference)pinCreatureReference(w,s,visualPrompt,data.image).catch(()=>{});
    if(!record.cancelled&&safePicture(data.image)){
     record.image=data.image;
      record.imageKind=data.kind;
     // Install the final image once through installPrefetch.
   }
   return data;
 })();
 // The request promise owns the budgeted generation even if the scene leaves
 // the screen. Drain rejections so an abandoned story has no unhandled error.
 record.promise.catch(()=>{});
 while(prefetchedActions.size>4){
  const oldest=prefetchedActions.keys().next().value;
  if(oldest===sceneId)break;
  prefetchedActions.delete(oldest);
 }
 return record.promise;
}
function cancelPrefetch(sceneId){
 const record=prefetchedActions.get(sceneId);if(record){record.cancelled=true;prefetchedActions.delete(sceneId)}
 if(record&&activeState()===record.state&&record.state.scene===record.previousScene){
  currentArtKey='';paint();
 }
}
async function installPrefetch(record,key,token,id,w,started){
 try{
   const data=await record.promise;
  if(record.cancelled||token!==visualToken||activeState()!==record.state||!safePicture(data.image))return true;
  const a=artElement();if(!a)return true;
   const isPreview=data.kind==='preview-only';
   const decoded=await decodePicture(data.image);
   if(record.cancelled||token!==visualToken||activeState()!==record.state)return true;
   if(!decoded.ok)throw Error('Image could not be decoded');
   a.dataset.tlsSceneImage=(isPreview?'preview:':'online:')+id;display(data.image);
   status(isPreview?'ART PREVIEW SHOWN · TAP HERE TO RETRY':'');
   if(!isPreview&&!savingPictures.has(key)){
   savingPictures.add(key);
   toWebP(data.image).then(blob=>cachePut(key,w.id,blob))
    .catch(error=>console.warn('VISUAL: prewarmed art cache failed',error))
    .finally(()=>savingPictures.delete(key));
  }
  const metrics={scene:id,story:w.id,kind:isPreview?'preview-only':'final',actionToPictureMs:Math.round(performance.now()-record.actionStartedAt),phoneDecodeMs:decoded.ms,serverGenerationMs:data.generationMs||null};
  window.NightFallArtTimings=Array.isArray(window.NightFallArtTimings)?window.NightFallArtTimings:[];
  window.NightFallArtTimings.push(metrics);if(window.NightFallArtTimings.length>20)window.NightFallArtTimings.shift();
  window.dispatchEvent(new CustomEvent('nightfall:art-performance',{detail:metrics}));
  log('Action illustration installed',metrics);
  }catch(error){
   if(token===visualToken){currentArtKey='';status(reportArtError(error));console.warn('VISUAL: action artwork unavailable',error.message)}
 }finally{prefetchedActions.delete(record.sceneId)}
 return true;
}
async function cappedGatewayReady(){
 if(Date.now()-gatewayCheckedAt<(gatewayReady?300000:30000))return gatewayReady;
 if(gatewayPending)return gatewayPending;
 gatewayPending=(async()=>{
  try{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
   let response;try{response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/image-status'):'/api/image-status',{cache:'no-store',signal:controller.signal})}finally{clearTimeout(timer)}
   if(!response.ok)throw Error('Image server is unavailable');
   const info=await response.json();
   gatewayReady=info.imageApiConfigured===true&&info.imageBillingMode==='prepaid-runware';
   gatewayMessage=gatewayReady?'':'CONNECT RUNWARE PREPAID ART IN RENDER';
  }catch(_){gatewayReady=false;gatewayMessage='IMAGE SERVER UNAVAILABLE · TRY AGAIN LATER'}
  gatewayCheckedAt=Date.now();return gatewayReady;
 })();
 try{return await gatewayPending}finally{gatewayPending=null}
}

function clearScene(){
 visualToken++;clearObject();pack=null;packId='';packPending=null;currentArtKey='';lastRequestedKey='';status('');
 for(const record of prefetchedActions.values())record.cancelled=true;
 prefetchedActions.clear();
}
async function paint(){if(!document.body.classList.contains('playing'))return;
 const w=activeWorld(),s=activeState(),a=artElement(),scene=getScene();if(!w||!s||!a||!scene)return;
 const id=s.scene||w.start||'start',key=sceneKey(w,id,scene,s);if(!safeId(w.id)||!safeId(id))return;
 if(currentArtKey===key)return;currentArtKey=key;const token=++visualToken;
 const started=performance.now();
 const warm=prefetchedActions.get(id);
 if(warm&&warm.storyId===w.id&&warm.state===s&&!warm.cancelled){
  if(warm.image){await installPrefetch(warm,key,token,id,w,started);return}
  if(warm.preview&&safePicture(warm.preview)){a.dataset.tlsSceneImage='action-preview:'+id;display(warm.preview);warm.hasVisiblePreview=true;}
  // The preview is the generated scene art, not a missing placeholder. A
  // prewarm race can leave an image on screen before its record is updated.
  const showingThisImage=/^(?:action-preview|action-ready|cached):/.test(a.dataset.tlsSceneImage||'')&&
    (a.dataset.tlsSceneImage||'').endsWith(':'+id);
  if(!showingThisImage){clearObject();a.style.backgroundImage='radial-gradient(ellipse at 30% 20%,#68486888,transparent 65%),linear-gradient(150deg,#121c31,#261b34 60%,#101522)';expectedBackground=a.style.backgroundImage;a.style.filter='none';a.dataset.tlsSceneImage='pending:'+id;}
  status(showingThisImage?'':'PAINTING A FRESH SCENE…');
  await installPrefetch(warm,key,token,id,w,started);return;
 }
 // Never pass off the old scene's image as the new one. A softly lit transition
 // appears immediately while exact-scene storage or the online painter responds.
 clearObject();
 a.style.backgroundImage='radial-gradient(ellipse at 30% 20%,#68486888,transparent 65%),linear-gradient(150deg,#121c31,#261b34 60%,#101522)';
 expectedBackground=a.style.backgroundImage;
 a.style.filter='none';a.dataset.tlsSceneImage='pending:'+id;
 status('PREPARING THIS NEW SCENE…');
 // Restore previously generated art without waiting for a remote pack on mobile.
 const forced=forcedRegenerations.has(key),cached=await cacheGet(key);if(token!==visualToken)return;
 if(cached){a.dataset.tlsSceneImage=(forced?'previous-during-repaint:':'cached:')+id;display(URL.createObjectURL(cached),true);
  status(forced?'REPAINTING · PREVIOUS PICTURE KEPT':'');
  if(!forced){log('Cached scene ready in',Math.round(performance.now()-started)+'ms');return;}}
 if(lifeLimitBlocked(w)){forcedRegenerations.delete(key);status('LIFE ART MONTHLY ALLOWANCE REACHED · SAVES SAFE');return}
 // Bundled art may be used only if this exact story and scene have their OWN painting.
 if(!forcedRegenerations.has(key)&&!s.aiScenes?.[id]&&!id.startsWith('generated-')&&w.id!=='nightfall-my-life'&&Object.hasOwn(window.TLS35PackIndex||{},w.id)){
  const files=await getPack(w.id);if(token!==visualToken)return;
  const entry=imageFor(files,id);
  if(entry){a.dataset.tlsSceneImage='exact-pack:'+id;display(objectFor(entry),true);status('');return}
 }
 if(!canGenerate()){a.dataset.tlsSceneImage='unavailable:'+id;status(accessCode().length<16?'CONNECT ONLINE ART TO SEE NEW PICTURES':'ONLINE ART UNAVAILABLE');return}
 // The image POST already validates code, budget and availability. Requiring
 // a separate readiness GET first added up to 6.5 seconds on a cold network.
 lastRequestedKey=key;
 status('PAINTING A FRESH SCENE…');
 try{
  if(token!==visualToken){lastRequestedKey='';return;}
  const requestStart=performance.now();
  let firstPreviewVisibleMs=null;
  const monsterSceneText=[scene.text,scene.visualPrompt,scene.title].join(' ');
  const reference=await imageReferenceForMonster(w,s,monsterSceneText);
  if(token!==visualToken)return;
  const before=previousSavedScene(s,id);
  const data=await requestPicture(key,{
    ...(reference?{imageReference:reference}:{}),
    key,storyId:w.id,storyAge:w.id==='nightfall-my-life'?(Number(s.nfLife?.age)||18):null,
    story:currentRunTitle(w),genre:w.genre,hero:s.character?.name||w.hero,
    heroGender:String(window.NightFallCharacter?.forRun?.(s,w)?.gender||s.character?.gender||window.NightFallCharacter?.get?.()?.gender||'').slice(0,12),
    previousNarrative:before?.narrative||'',previousLabel:before?.label||'',mood:scene.mood||w.tone,scene:id,label:scene.location||scene.label,location:scene.location,title:scene.title,
    playerSpace:scene.playerSpace||s.nfPlayerSpace||null,
    speaker:scene.speaker,line:scene.line,narrative:String(scene.nfNow||scene.text||'').slice(0,1900),beat:s.count||0,
    choice:String(s.lastDecision?.label||s.lastDecision?.choice||'').slice(0,220),
    audience:typeof tlsAudience==='function'?tlsAudience():{},
    castBible:window.NightFallCharacter?.bible?.({world:w,scene,state:s})||'',
    equipment:sceneEquipment(s),
    imageIdentitySeed:reference?undefined:monsterIdentitySeed(String(scene.visualPrompt||'')+' '+String(scene.text||''),s),
    visualDirection:`${String(scene.visualPrompt||'').slice(0,430)} This artwork belongs ONLY to ${w.title}. Unique story premise: ${w.desc}. Show the actual depicted scene, object, location and named characters. Preserve the exact locked cast appearance, same facial features, hairstyle and signature clothing; never swap characters. Change composition for each story beat. Never recycle artwork or use genre-only backdrops.`
  },preview=>{
    if(token!==visualToken)return;
    if(firstPreviewVisibleMs===null)firstPreviewVisibleMs=Math.round(performance.now()-requestStart);
    a.dataset.tlsSceneImage='preview:'+id;
    display(preview.image);
    status('REFINING THIS SCENE…');
  });
  const receivedAt=performance.now();
  const decoded=await decodePicture(data.image);
  if(!decoded.ok)throw Error('Image could not be decoded');
  if(!reference)pinCreatureReference(w,s,monsterSceneText,data.image).catch(()=>{});
  // The response already contains a compressed JPEG. Install it directly;
  // base64-to-Blob conversion, decoding and disk writes are background work.
  if(token===visualToken){
    a.dataset.tlsSceneImage=(data.kind==='preview-only'?'preview:':'online:')+id;
    display(data.image);status(data.kind==='preview-only'?'ART PREVIEW SHOWN · TAP HERE TO RETRY':'');
    if(data.kind!=='preview-only')forcedRegenerations.delete(key);
  }
   if(data.kind!=='preview-only'&&!savingPictures.has(key)){
   savingPictures.add(key);
   toWebP(data.image).then(blob=>cachePut(key,w.id,blob))
    .catch(e=>console.warn('VISUAL: image cache write failed',e))
    .finally(()=>savingPictures.delete(key));
  }
  const metrics={scene:id,story:w.id,networkMs:Math.round(receivedAt-requestStart),
   firstPreviewVisibleMs,
   phoneDecodeMs:decoded.ms,
   totalMs:Math.round(performance.now()-started),serverGenerationMs:data.generationMs||data.generateMs||null};
  if(token===visualToken){
   log('New unique scene image',metrics);
   window.NightFallArtTimings=Array.isArray(window.NightFallArtTimings)?window.NightFallArtTimings:[];
   window.NightFallArtTimings.push(metrics);
   if(window.NightFallArtTimings.length>20)window.NightFallArtTimings.shift();
   window.dispatchEvent(new CustomEvent('nightfall:art-performance',{detail:metrics}));
  }
  }catch(err){if(token===visualToken){lastRequestedKey='';currentArtKey=key;forcedRegenerations.delete(key);status(reportArtError(err));console.warn('VISUAL: unique illustration unavailable:',err.message)}}
}
function updateButton(){if(!button)return;button.textContent=accessCode().length<16?'✦ Art: Connect':'✦ Art: Online';button.setAttribute('aria-pressed',canGenerate()?'true':'false')}
async function setToggle(){
 if(accessCode().length<16||artAuthRejected){
  if(changeArtAccessCode()){lastRequestedKey='';currentArtKey='';paint();}
  return;
 }
 const w=activeWorld(),s=activeState(),scene=getScene();
 if(w&&s&&scene&&document.body.classList.contains('playing')){
  const id=s.scene||w.start||'start',key=sceneKey(w,id,scene,s);
  if(pendingPictures.has(key)||savingPictures.has(key)||(prefetchedActions.get(id)?.promise&&!prefetchedActions.get(id)?.image)){
   alert('This scene picture is still generating or being saved. Please try again after it finishes.');return;
  }
  if(lifeLimitBlocked(w)){alert('The monthly Life picture allowance is exhausted. Previous pictures and saves stay available.');return;}
  if(w.id==='nightfall-my-life'){
   try{
    const url=(typeof tlsApiPath==='function'?tlsApiPath('/api/image-budget'):'/api/image-budget')+'?storyId=nightfall-my-life';
    const response=await fetch(url,{headers:{'X-TLS-Image-Code':accessCode()},signal:AbortSignal.timeout(8000)});
    const budget=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(String(budget.error||'Life art allowance unavailable'));
    if(Number(budget.availableRequests)<=0){lifeBlockedMonth=currentUtcMonth();alert('The Life monthly image allowance is reached. Your saved picture will stay in place.');return;}
   }catch(err){alert('Cannot verify your Life image allowance. Your saved picture was not removed.');return;}
  }
  const costHint=w.id==='nightfall-my-life'?'this uses one reserved Life artwork request.':'this uses your prepaid Runware credits.';
  if(!confirm('Regenerate this scene picture? The story and save stay unchanged; '+costHint)){
   if(confirm('Change the saved NightFall picture access code instead?'))changeArtAccessCode();
   return;
  }
  prefetchedActions.delete(id);forcedRegenerations.add(key); // Keep the cached picture until its replacement succeeds.
  lastRequestedKey='';currentArtKey='';paint();return;
 }
 // Budget is separated by story mode: OpenAI Life allowance vs prepaid Dungeon.
 try{
  const w=activeWorld(),modeQuery='?storyId='+encodeURIComponent(String(w?.id||''));
  const response=await fetch((typeof tlsApiPath==='function'?tlsApiPath('/api/image-budget'):'/api/image-budget')+modeQuery,
   {headers:{'X-TLS-Image-Code':accessCode()},signal:AbortSignal.timeout(5000)});
  const info=await response.json().catch(()=>({}));
  if(response.status===401){artAuthRejected=true;alert('Your saved picture access code was rejected. Enter an updated code.');changeArtAccessCode();return;}
  if(!response.ok){alert(String(info.error||'The selected artwork budget is unavailable right now. Your access code remains saved.'));return;}
  if(info.billingMode==='openai-capped'){
   alert('NightFall Life · '+(info.provider==='runware'?'Runware':'OpenAI')+' scene artwork'+String.fromCharCode(10)+
    'Monthly request allowance: $'+(Number(info.limitCents||1000)/100).toFixed(2)+String.fromCharCode(10)+
    'Reserved this month: $'+(Number(info.reservedCents||0)/100).toFixed(2)+String.fromCharCode(10)+
    'Remaining reserved requests: '+String(info.availableRequests||0)+String.fromCharCode(10)+
    'This is a request allowance, not a guarantee of actual API charges. Check your image provider billing.');return;
  }
  if(info.balanceUnavailable||info.balanceUSD===null||info.balanceUSD===undefined){
   alert('Dungeon and side-story art uses prepaid Runware. Wallet balance is temporarily unavailable, but artwork can still be attempted. Your access code remains saved.');return;
  }
  alert('NightFall prepaid Runware artwork'+String.fromCharCode(10)+'Wallet balance: $'+Number(info.balanceUSD).toFixed(2)+
   String.fromCharCode(10)+'Prepaid balance; no monthly NightFall limit.');
 }catch(_){
  alert('The selected art provider balance could not be checked. Your picture access code remains saved.');
 }
}
function attach(){if(attached)return;const a=artElement();if(!a)return;attached=true;
 // A separate opaque painting layer guarantees that an older installed module
 // cannot show a recycled scene behind the current artwork or loading state.
 if(!document.getElementById('nfExactSceneArt')){
  const layer=document.createElement('div');layer.id='nfExactSceneArt';
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:absolute;inset:0;z-index:2;pointer-events:none;background-color:#21172d;background-size:cover;background-position:center 28%';
  sourceArt()?.after(layer);
 }
 // The lower artwork badge describes the old cover layer, which is hidden
 // behind this exact-scene renderer and must not contradict the visible art.
 const coverBadge=document.getElementById('tls61ArtworkSource');if(coverBadge)coverBadge.hidden=true;
 const retryBadge=document.getElementById('artStatus');if(retryBadge){
  const retry=()=>{if(!/TAP HERE TO RETRY/.test(retryBadge.textContent||''))return;
   lastRequestedKey='';currentArtKey='';status('RETRYING THIS SCENE…');paint();};
  retryBadge.addEventListener('click',retry);
  retryBadge.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();retry();}});
 }
 observer=new MutationObserver(()=>{currentArtKey='';paint()});observer.observe(sourceArt(),{attributes:true,attributeFilter:['data-scene-key']});
 window.addEventListener('online',()=>{lastRequestedKey='';currentArtKey='';paint()});
 bodyObserver=new MutationObserver(()=>{if(!document.body.classList.contains('playing')){if(packId||currentObjectUrl||currentArtKey)clearScene();return}paint()});
 bodyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 const toolbar=document.querySelector('#stage');
 if(toolbar&&!document.getElementById('tlsLiveSceneArtButton')){button=document.createElement('button');button.id='tlsLiveSceneArtButton';button.className='btn';button.type='button';button.style.cssText='position:absolute;right:13px;top:calc(140px + env(safe-area-inset-top));z-index:36;font-size:11px;padding:7px 9px;min-height:34px;background:#14243b88;backdrop-filter:blur(9px)';button.title='Regenerate this scene picture or manage the remembered art access code';button.addEventListener('click',setToggle);toolbar.append(button);updateButton()}
 paint();log('Per-story image pack engine ready');
}
window.TLSVisuals={paintScene:paint,packImages,sceneKey,clear:clearScene,attach,
 prefetchForAction,cancelPrefetch,
 getVisualStatus:()=>({storyId:activeWorld()?.id||null,sceneId:activeState()?.scene||null,
 actualAsset:artElement()?.dataset?.tlsSceneImage||null,packStory:packId||null})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();

