/* The Last Signal 3.4.3 — per-story art packs and optional on-demand scene illustrations.
 * Built-in art packs win over network AI. Never downloads all stories together.
 * Pack ZIPs contain STORE entries of WebP/JPEG/PNG (already compressed) and are read
 * directly as Blobs — no persistent extraction, no duplicate copies on disk.
 */
(()=>{'use strict';
if(window.TLSVisuals)return;
const INDEX=window.TLSV34ArtIndex||{};
const PREF='tls_live_scene_art_opt_in_v1';
const CODE='nf_picture_access_code_v1';
const DBNAME='tls_visual_art_343',STORE='images';
let pack=null,packId='',packPending=null,visualToken=0,attached=false;
let currentObjectUrl='',currentArtKey='',lastRequestedKey='',didWarn=false;
let button=null,observer=null,bodyObserver=null;
const safeId=s=>/^[a-zA-Z0-9_-]{1,90}$/.test(String(s||''));
const activeWorld=()=>{try{return typeof selected==='undefined'?null:selected}catch(_){return null}};
const activeState=()=>{try{return typeof state==='undefined'?null:state}catch(_){return null}};
const stage=()=>document.querySelector('#stage');
const artElement=()=>document.querySelector('#stage .scene-art');
const getScene=()=>{const w=activeWorld(),s=activeState();return w&&s?(s.aiScenes?.[s.scene]||w.scenes?.[s.scene]||w.scenes?.start):null};
function log(...s){console.info('VISUAL:',...s)}
function status(msg){const badge=document.getElementById('artStatus');if(!badge)return;if(!msg){badge.style.display='none';return;}badge.style.display='block';badge.textContent=msg;}
function clearObject(){if(currentObjectUrl){URL.revokeObjectURL(currentObjectUrl);currentObjectUrl='';}}
function display(path,isBlob=false){const a=artElement();if(!a||!path)return;clearObject();if(isBlob)currentObjectUrl=path;a.style.backgroundImage=`linear-gradient(180deg,#08132926,#0b112222 45%,#0a0a1b73 100%),url("${path}")`;a.style.backgroundPosition='center 28%';a.style.backgroundSize='cover';a.style.filter='none';}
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
async function cacheGet(key){const db=await openDB();if(!db)return null;return new Promise(resolve=>{try{const tr=db.transaction(STORE,'readonly'),q=tr.objectStore(STORE).get(key);q.onsuccess=()=>resolve(q.result?.blob||null);q.onerror=()=>resolve(null);tr.oncomplete=()=>db.close()}catch(_){db.close();resolve(null)}})}
async function cachePut(key,storyId,blob){if(blob.size>3_200_000)return;const db=await openDB();if(!db)return;
 await new Promise(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put({key,storyId,blob,at:Date.now(),size:blob.size});tx.oncomplete=()=>resolve();tx.onerror=()=>resolve()}catch(_){resolve()}});db.close();
 // Bound disk usage; images stay in compressed WebP inside IndexedDB.
 const evict=await openDB();if(!evict)return;try{const tx=evict.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),req=store.getAll();req.onsuccess=()=>{const rows=req.result.sort((a,b)=>b.at-a.at);let sum=0;for(let i=0;i<rows.length;i++){sum+=(rows[i].size||0);if(i>=140||sum>70_000_000)store.delete(rows[i].key)}};tx.oncomplete=()=>evict.close();tx.onerror=()=>evict.close()}catch(_){evict.close()}
}
async function toWebP(data){const result=await fetch(data);if(!result.ok)throw Error('Image data missing');const blob=await result.blob();
 if(!('createImageBitmap'in window))return blob;
 let bitmap=null;try{bitmap=await createImageBitmap(blob);const c=document.createElement('canvas'),maxSide=1250;
 const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
 c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(v=>r(v||blob),'image/webp',.82));
 }catch(_){return blob}finally{bitmap?.close?.()}}
function sceneKey(w,scene,s){const content=[s?.title,s?.label,s?.line,s?.text].join('|');let hash=2166136261;
 for(let i=0;i<content.length;i++)hash=Math.imul(hash^content.charCodeAt(i),16777619);return w.id+'|'+scene+'|'+(hash>>>0).toString(36);
}
function accessCode(){try{return localStorage.getItem(CODE)||''}catch(_){return ''}}
function canGenerate(){try{return localStorage.getItem(PREF)==='true'&&accessCode().length>=16&&navigator.onLine!==false}catch(_){return false}}
function clearScene(){visualToken++;clearObject();pack=null;packId='';packPending=null;currentArtKey='';lastRequestedKey='';status('');}
async function paint(){if(!document.body.classList.contains('playing'))return;
 const w=activeWorld(),s=activeState(),a=artElement(),scene=getScene();if(!w||!s||!a||!scene)return;
 const id=s.scene||w.start||'start',key=sceneKey(w,id,scene);if(!safeId(w.id)||!safeId(id))return;
 if(currentArtKey===key)return;currentArtKey=key;const token=++visualToken;
 status('LOADING SCENE ART…');
 // Keep the built-in scene-specific fallback until a distinct scene illustration is ready.
 // Reusing the same book cover for all scenes is worse than the existing background.
 const fallback=INDEX[w.id]?.path;
 if(!a.style.backgroundImage && fallback)display(fallback);
 // Restore previously generated art without waiting for a remote pack on mobile.
 const cached=await cacheGet(key);if(token!==visualToken)return;
 if(cached){a.dataset.tlsSceneImage='cached:'+id;display(URL.createObjectURL(cached),true);status('');return}
 const files=await getPack(w.id);if(token!==visualToken)return;
 let existing=imageFor(files,id);
 // In the bundled 3-act visual library, each chapter segment uses a different
 // plot-matched scene. Exact authored illustrations always take precedence.
 if(!existing&&files){
  const ids=Object.keys(w.scenes||{});let idx=ids.indexOf(id);
  if(idx<0)idx=ids.indexOf(String(id).split('__')[0]);
  const act=Math.min(2,Math.floor(Math.max(0,idx)/Math.max(1,ids.length)*3));
  existing=imageFor(files,'scene-'+act);
 }
 if(existing){
   a.dataset.tlsSceneImage=existing.name;
   if(a.dataset.tlsLastSceneImage!==existing.name){
    a.classList.remove('tls35-scene-arriving');void a.offsetWidth;
    a.classList.add('tls35-scene-arriving');
   }
   a.dataset.tlsLastSceneImage=existing.name;
   display(objectFor(existing),true);status('');log('Scene art',w.id,id,'->',existing.name);return
  }
 if(!canGenerate()){a.dataset.tlsSceneImage='fallback:'+id;status('');console.warn('VISUAL: No story-specific illustration for scene',w.id,id,'— keeping base scene background, not duplicating the cover');return}
 if(lastRequestedKey===key)return;lastRequestedKey=key;
 status('ILLUSTRATING THIS SCENE…');
 try{
  const response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/nightfall-scene-image'):'/api/nightfall-scene-image',{
   method:'POST',headers:{'Content-Type':'application/json','X-TLS-Image-Code':accessCode()},body:JSON.stringify({
    key,story:w.title,genre:w.genre,hero:w.hero,mood:w.tone,scene:id,label:scene.label,title:scene.title,
    speaker:scene.speaker,line:scene.line,narrative:String(scene.text||'').slice(0,1750),beat:(s.history||[]).length,
    visualDirection:`This artwork belongs ONLY to ${w.title}. Unique story premise: ${w.desc}. Show the actual depicted scene, object, location and named characters. Maintain recurring character appearance across this particular story. Change composition for each story beat. Never recycle artwork or use genre-only backdrops.`
   })
  });const data=await response.json();if(!response.ok||!data.image)throw Error(data.error||'Picture generation failed');
  const blob=await toWebP(data.image);await cachePut(key,w.id,blob);
  if(token!==visualToken)return;display(URL.createObjectURL(blob),true);status('');log('New unique scene image',w.id,id);
 }catch(err){if(token===visualToken){lastRequestedKey='';status('Art unavailable · tap Art to check setup or retry');console.warn('VISUAL: Live illustration unavailable, showing bundled art:',err.message)}}
}
function updateButton(){if(!button)return;button.textContent=canGenerate()?'✦ Art: On':accessCode().length<16?'✦ Art: Setup':'✦ Art: Off';button.setAttribute('aria-pressed',canGenerate()?'true':'false')}
function setToggle(){let yes=false;try{yes=localStorage.getItem(PREF)==='true'}catch(_){return}
 if(!yes){
  if(accessCode().length<16){
   const entered=prompt('Enter the picture access code configured in your NightFall server settings. This is NOT your OpenAI API key.');
   if(entered===null)return;
   if(entered.trim().length<16){alert('Picture access codes must contain at least 16 characters. Configure NIGHTFALL_IMAGE_ACCESS_CODE on the server first.');return}
   localStorage.setItem(CODE,entered.trim());
  }
  if(!confirm('Generate medium-detail anime artwork for scenes missing bundled illustrations? Images use your capped online image allowance, are cached on this phone, and may take time to finish.'))return;
 }
 localStorage.setItem(PREF,yes?'false':'true');updateButton();if(!yes){lastRequestedKey='';currentArtKey='';paint()}else{visualToken++;status('')}
}
function attach(){if(attached)return;const a=artElement();if(!a)return;attached=true;
 observer=new MutationObserver(()=>{currentArtKey='';paint()});observer.observe(a,{attributes:true,attributeFilter:['data-scene-key']});
 bodyObserver=new MutationObserver(()=>{if(!document.body.classList.contains('playing')){if(packId||currentObjectUrl||currentArtKey)clearScene();return}paint()});
 bodyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 const toolbar=document.querySelector('#stage');
 if(toolbar&&!document.getElementById('tlsLiveSceneArtButton')){button=document.createElement('button');button.id='tlsLiveSceneArtButton';button.className='btn';button.type='button';button.style.cssText='position:absolute;right:13px;top:calc(70px + env(safe-area-inset-top));z-index:36;font-size:11px;padding:7px 9px;min-height:34px;background:#14243b88;backdrop-filter:blur(9px)';button.title='Manage the capped online scene illustrations. Built-in compressed artwork works offline.';button.addEventListener('click',setToggle);toolbar.append(button);updateButton()}
 paint();log('Per-story image pack engine ready');
}
window.TLSVisuals={paintScene:paint,packImages,sceneKey,clear:clearScene,attach,
 getVisualStatus:()=>({storyId:activeWorld()?.id||null,sceneId:activeState()?.scene||null,
 actualAsset:artElement()?.dataset?.tlsSceneImage||null,packStory:packId||null})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();
