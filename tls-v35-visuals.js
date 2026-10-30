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
const safeId=s=>/^[a-zA-Z0-9_-]{1,90}$/.test(String(s||''));
const activeWorld=()=>{try{return typeof selected==='undefined'?null:selected}catch(_){return null}};
const activeState=()=>{try{return typeof state==='undefined'?null:state}catch(_){return null}};
const stage=()=>document.querySelector('#stage');
const sourceArt=()=>document.querySelector('#stage .scene-art');
const artElement=()=>document.querySelector('#nfExactSceneArt')||sourceArt();
const getScene=()=>{const w=activeWorld(),s=activeState();return w&&s?(s.aiScenes?.[s.scene]||w.scenes?.[s.scene]||w.scenes?.start):null};
function log(...s){console.info('VISUAL:',...s)}
function status(msg){const badge=document.getElementById('artStatus');if(!badge)return;if(!msg){badge.style.display='none';return;}badge.style.display='block';badge.textContent=msg;}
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

function sceneKey(w,scene,sceneData,progress={}){const content=[sceneData?.title,sceneData?.label,sceneData?.line,sceneData?.text,progress?.lastDecision?.at||'start',progress?.count||0].join('|');let hash=2166136261;
 for(let i=0;i<content.length;i++)hash=Math.imul(hash^content.charCodeAt(i),16777619);return w.id+'|'+scene+'|'+(hash>>>0).toString(36);
}
function accessCode(){try{return localStorage.getItem(CODE)||localStorage.getItem(STUDIO_CODE)||''}catch(_){return ''}}
function canGenerate(){try{return accessCode().length>=16&&navigator.onLine!==false}catch(_){return false}}
async function cappedGatewayReady(){
 if(Date.now()-gatewayCheckedAt<(gatewayReady?300000:30000))return gatewayReady;
 if(gatewayPending)return gatewayPending;
 gatewayPending=(async()=>{
  try{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
   let response;try{response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/image-status'):'/api/image-status',{cache:'no-store',signal:controller.signal})}finally{clearTimeout(timer)}
   if(!response.ok)throw Error('Image server is unavailable');
   const info=await response.json();
   gatewayReady=info.imageApiConfigured===true&&info.imageBudgetLimitUSD===10;
   gatewayMessage=gatewayReady?'':info.imageBudgetLimitUSD===10?'ENABLE IMAGE BUDGET SETTINGS ON RENDER':'UPDATE THE RENDER IMAGE SERVER TO ENABLE CAPPED ART';
  }catch(_){gatewayReady=false;gatewayMessage='IMAGE SERVER UNAVAILABLE · TRY AGAIN LATER'}
  gatewayCheckedAt=Date.now();return gatewayReady;
 })();
 try{return await gatewayPending}finally{gatewayPending=null}
}

function clearScene(){visualToken++;clearObject();pack=null;packId='';packPending=null;currentArtKey='';lastRequestedKey='';status('');}
async function paint(){if(!document.body.classList.contains('playing'))return;
 const w=activeWorld(),s=activeState(),a=artElement(),scene=getScene();if(!w||!s||!a||!scene)return;
 const id=s.scene||w.start||'start',key=sceneKey(w,id,scene,s);if(!safeId(w.id)||!safeId(id))return;
 // Warm the free server readiness check while reading local scene caches and packs.
 const gatewayTask=canGenerate()?cappedGatewayReady():null;
 if(currentArtKey===key)return;currentArtKey=key;const token=++visualToken;
 clearObject();a.style.backgroundImage='none';expectedBackground='none';a.dataset.tlsSceneImage='pending:'+id;
 status('LOADING THIS SCENE’S PICTURE…');
 // Restore previously generated art without waiting for a remote pack on mobile.
 const cached=await cacheGet(key);if(token!==visualToken)return;
 if(cached){a.dataset.tlsSceneImage='cached:'+id;display(URL.createObjectURL(cached),true);status('');return}
 // Bundled art may be used only if this exact story and scene have their OWN painting.
 if(!s.aiScenes?.[id]&&!id.startsWith('generated-')&&w.id!=='nightfall-my-life'){
  const files=await getPack(w.id);if(token!==visualToken)return;
  const entry=imageFor(files,id);
  if(entry){a.dataset.tlsSceneImage='exact-pack:'+id;display(objectFor(entry),true);status('');return}
 }
 if(!canGenerate()){a.dataset.tlsSceneImage='unavailable:'+id;status(accessCode().length<16?'CONNECT ONLINE ART TO SEE NEW PICTURES':'ONLINE ART UNAVAILABLE');return}
 if(!await (gatewayTask||cappedGatewayReady())){if(token!==visualToken)return;a.dataset.tlsSceneImage='server-unavailable:'+id;status(gatewayMessage);return}
 if(lastRequestedKey===key)return;lastRequestedKey=key;
 status('ILLUSTRATING THIS SCENE…');
 try{
  // Rapidly skipped scenes should not consume the picture allowance.
  await new Promise(resolve=>setTimeout(resolve,350));if(token!==visualToken)return;
  const response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/scene-image'):'/api/scene-image',{
   method:'POST',headers:{'Content-Type':'application/json','X-TLS-Image-Code':accessCode()},body:JSON.stringify({
    key,story:w.title,genre:w.genre,hero:w.hero,mood:w.tone,scene:id,label:scene.label,title:scene.title,
    speaker:scene.speaker,line:scene.line,narrative:[s.lastTransition||'',scene.text||''].join(' ').slice(0,1900),beat:s.count||0,
    choice:String(s.lastDecision?.label||s.lastDecision?.choice||'').slice(0,220),
    audience:typeof tlsAudience==='function'?tlsAudience():{},
    castBible:window.NightFallCharacter?.bible({world:w,scene,state:s})||'',
    visualDirection:`${String(scene.visualPrompt||'').slice(0,950)} This artwork belongs ONLY to ${w.title}. Unique story premise: ${w.desc}. Show the actual depicted scene, object, location and named characters. Preserve the exact locked cast appearance, same facial features, hairstyle and signature clothing; never swap characters. Change composition for each story beat. Never recycle artwork or use genre-only backdrops.`
   })
  });const data=await response.json();if(!response.ok||!data.image)throw Error(data.error||'Picture generation failed');
  const blob=await toWebP(data.image);await cachePut(key,w.id,blob);
  if(token!==visualToken)return;a.dataset.tlsSceneImage='online:'+id;display(URL.createObjectURL(blob),true);status('');log('New unique scene image',w.id,id);
 }catch(err){if(token===visualToken){lastRequestedKey='';status('ONLINE ART UNAVAILABLE · TAP ART TO RETRY');console.warn('VISUAL: unique illustration unavailable:',err.message)}}
}
function updateButton(){if(!button)return;button.textContent=accessCode().length<16?'✦ Art: Connect':'✦ Art: Online';button.setAttribute('aria-pressed',canGenerate()?'true':'false')}
async function setToggle(){
 if(accessCode().length<16){
  const entered=prompt('Enter the NightFall picture access code from your online art server. This is NOT your OpenAI API key.');
  if(entered===null)return;
  if(entered.trim().length<16){alert('The picture access code must be at least 16 characters. Configure TLS_IMAGE_ACCESS_CODE on the server first.');return}
  localStorage.setItem(CODE,entered.trim());localStorage.setItem(STUDIO_CODE,entered.trim());lastRequestedKey='';currentArtKey='';updateButton();paint();return;
 }
 try{
  if(!await cappedGatewayReady())throw Error(gatewayMessage||'The capped image server needs an update.');
  const response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/image-budget'):'/api/image-budget',{headers:{'X-TLS-Image-Code':accessCode()}});
  const info=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(info.error||'Picture server is not ready');
  alert('NightFall online art · '+info.month+'\nRemaining scene pictures: '+(info.availableRequests??'unavailable')+'\nThis image allowance is separate from story and voice API usage.');
  lastRequestedKey='';currentArtKey='';paint();
 }catch(error){
  const message=String(error.message).slice(0,180);
  alert('Online art setup: '+message+'\nCheck the image service settings on Render.');
  if(!/UPDATE THE RENDER|ENABLE IMAGE BUDGET|IMAGE SERVER UNAVAILABLE/i.test(message)&&confirm('Replace the saved picture access code?')){
   localStorage.removeItem(CODE);localStorage.removeItem(STUDIO_CODE);updateButton();
  }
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
 observer=new MutationObserver(()=>{currentArtKey='';paint()});observer.observe(sourceArt(),{attributes:true,attributeFilter:['data-scene-key']});
 window.addEventListener('online',()=>{lastRequestedKey='';currentArtKey='';paint()});
 bodyObserver=new MutationObserver(()=>{if(!document.body.classList.contains('playing')){if(packId||currentObjectUrl||currentArtKey)clearScene();return}paint()});
 bodyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 const toolbar=document.querySelector('#stage');
 if(toolbar&&!document.getElementById('tlsLiveSceneArtButton')){button=document.createElement('button');button.id='tlsLiveSceneArtButton';button.className='btn';button.type='button';button.style.cssText='position:absolute;right:13px;top:calc(140px + env(safe-area-inset-top));z-index:36;font-size:11px;padding:7px 9px;min-height:34px;background:#14243b88;backdrop-filter:blur(9px)';button.title='Connect or check the capped online art service';button.addEventListener('click',setToggle);toolbar.append(button);updateButton()}
 paint();log('Per-story image pack engine ready');
}
window.TLSVisuals={paintScene:paint,packImages,sceneKey,clear:clearScene,attach,
 getVisualStatus:()=>({storyId:activeWorld()?.id||null,sceneId:activeState()?.scene||null,
 actualAsset:artElement()?.dataset?.tlsSceneImage||null,packStory:packId||null})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();

