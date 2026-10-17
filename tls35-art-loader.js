/* The Last Signal 3.5 — load only needed archives; no APK, no mass art preload.
 * WebP compressed inside ZIP_STORED and archived as base64 inside 47 publisher-safe shards.
 */
(()=>{'use strict';
if(window.TLS35PackStore)return;
const INDEX=window.TLS35PackIndex||{};
const REV=String(window.TLS35PackRevision||"350");
const artErrors=new Map(),coverFingerprints=new Map();
const waiting=new Map(),coverUrl=new Map(),active=new Map();
const safe=s=>/^[a-z0-9_-]{1,90}$/i.test(String(s||''));

// Offline: keep previously opened stories in IndexedDB as their original ZIP bytes.
function cacheDb(){return new Promise(resolve=>{
 if(!window.indexedDB)return resolve(null);
 try{const req=indexedDB.open('tls35_story_archives',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('packs',{keyPath:'id'});
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null);
 }catch(_){resolve(null)}
})}
async function cachedZip(id){const db=await cacheDb();if(!db)return null;
 return new Promise(resolve=>{try{const tx=db.transaction('packs','readonly');
 const request=tx.objectStore('packs').get(id+'@'+REV);
 request.onsuccess=()=>resolve(request.result?.zip?new Uint8Array(request.result.zip):null);
 request.onerror=()=>resolve(null);tx.oncomplete=()=>db.close();
 }catch(_){db.close();resolve(null)}});
}
async function cacheZip(id,bytes){const db=await cacheDb();if(!db)return;
 return new Promise(resolve=>{try{const tx=db.transaction('packs','readwrite');
 tx.objectStore('packs').put({id:id+'@'+REV,zip:bytes,at:Date.now()});
 tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();resolve()};
 }catch(_){db.close();resolve()}});
}

function scriptFor(group){
 if(window.TLS35Shards?.[group])return Promise.resolve();
 if(waiting.has(group))return waiting.get(group);
 const job=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   const base=location.hostname==='appassets.androidplatform.net'?(typeof TLS_BACKEND==='string'?TLS_BACKEND:'https://the-last-signal-1.onrender.com'):'';
   script.src=base+'/tls35-pack-'+String(group).padStart(2,'0')+'.js?v='+encodeURIComponent(REV);script.async=true;
   script.onload=()=>window.TLS35Shards?.[group]?resolve():reject(Error('Missing image archive group'));
   script.onerror=()=>reject(Error('Could not download story art. Reopen when online.'));
   document.head.append(script);
 });
 waiting.set(group,job);job.catch(()=>waiting.delete(group));return job;
}
async function getZip(id){
 if(!safe(id)||!Object.hasOwn(INDEX,id))return null;
 if(active.has(id)){const v=active.get(id);active.delete(id);active.set(id,v);return v;}
 const saved=await cachedZip(id);
 if(saved){active.set(id,saved);return saved;}
 const group=INDEX[id];await scriptFor(group);
 const b64=window.TLS35Shards?.[group]?.[id];if(!b64)return null;
 if(b64.length>3_800_000)throw Error('Oversize story archive');
 const raw=atob(b64);const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 active.set(id,bytes);while(active.size>8)active.delete(active.keys().next().value);
 cacheZip(id,bytes).catch(()=>{});
 return bytes;
}
async function hashCover(bytes){
 // Bytewise image identity check. Similar-looking but nonidentical art still needs
 // a human review; this check never claims to validate artistic accuracy.
 if(window.crypto?.subtle){
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
 }
 let h=2166136261;for(const byte of bytes)h=Math.imul(h^byte,16777619);
 return 'fallback-'+bytes.length+'-'+(h>>>0).toString(16);
}
function badge(element,message){
 if(!element||!element.isConnected)return;
 element.dataset.tls35Missing='1';
 let target=element.querySelector(':scope > .tls35-art-warning');
 if(!target){target=document.createElement('span');target.className='tls35-art-warning';element.appendChild(target)}
 target.textContent=message;
}
async function getCover(id){
 if(coverUrl.has(id)){const val=coverUrl.get(id);coverUrl.delete(id);coverUrl.set(id,val);return val}
 const zip=await getZip(id);
 if(!zip||!window.TLSVisuals?.packImages)return null;
 const files=window.TLSVisuals.packImages(zip);const image=files.get('cover.webp');
 if(!image){artErrors.set(id,'Cover not present in downloaded art pack');return null}
 const fingerprint=await hashCover(image);
 const assigned=coverFingerprints.get(fingerprint);
 if(assigned&&assigned!==id){
  const err='Duplicate cover bytes already assigned to '+assigned;
  artErrors.set(id,err);console.error('COVER AUDIT:',id,err);
  return null;
 }
 coverFingerprints.set(fingerprint,id);artErrors.delete(id);
 const url=URL.createObjectURL(new Blob([image],{type:'image/webp'}));
 coverUrl.set(id,url);
 // Visible cards have already been redrawn when paging; release old URLs.
 while(coverUrl.size>30){const [old,resource]=coverUrl.entries().next().value;coverUrl.delete(old);URL.revokeObjectURL(resource)}
 return url;
}
let version=0;
function applyPoster(id,element){
 if(!safe(id)||!element)return;
 const generation=++version;element.dataset.tls35Image=String(generation);
 // Do not reuse any other story's cover while this image is loading.
 element.removeAttribute('data-tls35-missing');element.querySelector(':scope > .tls35-art-warning')?.remove();
 element.style.setProperty('background-image','linear-gradient(140deg,#121d41,#421a53)','important');
 getCover(id).then(url=>{
  if(url&&element.isConnected&&element.dataset.tls35Image===String(generation)){
   element.style.setProperty('background-image',`url("${url}")`,'important');
   element.style.backgroundPosition='center 31%';element.style.backgroundSize='cover';
  }else if(element.isConnected&&element.dataset.tls35Image===String(generation)){
   const message=artErrors.get(id)||'Cover unavailable';artErrors.set(id,message);badge(element,'Cover unavailable');
   console.error('COVER AUDIT:',id,message);
  }
 }).catch(err=>{artErrors.set(id,err.message);if(element.isConnected&&element.dataset.tls35Image===String(generation))badge(element,'Cover unavailable');console.error('COVER AUDIT:',id,err.message)});
}
function refreshCards(){
 for(const wrap of document.querySelectorAll('#storyGrid [data-story-id]')){
  const el=wrap.querySelector('.poster');if(el&&!el.dataset.tls35Image)applyPoster(wrap.dataset.storyId,el);
 }
}
function boot(){
 if(location.protocol==='https:'&&location.hostname!=='appassets.androidplatform.net'&&navigator.serviceWorker){navigator.serviceWorker.register('/tls35-worker.js').catch(()=>{});}
 refreshCards();const grid=document.getElementById('storyGrid');
 if(grid)new MutationObserver(refreshCards).observe(grid,{childList:true});
}
function installWarningStyle(){if(document.getElementById('tls35ArtWarningStyle'))return;
 const css=document.createElement('style');css.id='tls35ArtWarningStyle';
 css.textContent='.poster[data-tls35-missing] {position:relative!important;background:#161327!important}.poster>.tls35-art-warning{position:absolute;left:6px;right:6px;bottom:6px;padding:7px 4px;color:#fff;font:700 11px system-ui,sans-serif;line-height:1.3;text-align:center;z-index:3;border:1px solid #f9a8c0;border-radius:7px;background:#781e35e8}';
 document.head.appendChild(css);
}
window.TLS35PackStore={getZip,getCover,applyPoster,refreshCards,count:Object.keys(INDEX).length,
 revision:REV,getErrors:()=>Object.fromEntries(artErrors),knownCoverCount:()=>coverFingerprints.size};
installWarningStyle();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
