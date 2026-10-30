/* The Last Signal 3.5 — load only needed archives; no APK, no mass art preload.
 * WebP compressed inside ZIP_STORED and archived as base64 inside 47 publisher-safe shards.
 */
(()=>{'use strict';
if(window.TLS35PackStore)return;
const INDEX=window.TLS35PackIndex||{};
const REV=String(window.TLS35PackRevision||"4602-story-covers-20261016");
const artErrors=new Map(),coverFingerprints=new Map();
const waiting=new Map(),coverUrl=new Map(),active=new Map();
const COVER_INDEX=window.TLS39CoverIndex||{};
const coverPending=new Map();
function loadCoverGroup(group){
 if(window.TLS39CoverShards?.[group])return Promise.resolve();
 if(coverPending.has(group))return coverPending.get(group);
 const app=location.hostname==='appassets.androidplatform.net';
 const configured=typeof TLS_BACKEND==='string'&&/^https:\/\/[a-z0-9.-]+$/i.test(TLS_BACKEND)?TLS_BACKEND:'';
 const sources=app?[configured,'https://the-last-signal-1.onrender.com','https://the-last-signal-2.onrender.com'].filter(Boolean):[''];
 const unique=[...new Set(sources)];let at=0;
 const v=encodeURIComponent(window.TLS39CoverVersion||'390-pilot');
 const job=new Promise((resolve,reject)=>{
  function next(){
   if(window.TLS39CoverShards?.[group])return resolve();
   if(at>=unique.length)return reject(Error('New anime cover group is not published'));
   const el=document.createElement('script');
   el.src=unique[at++]+'/tls39-cover-'+String(group).padStart(2,'0')+'.js?v='+v;
   el.onload=()=>window.TLS39CoverShards?.[group]?resolve():next();
   el.onerror=()=>next();document.head.appendChild(el);
  }next();
 });
 coverPending.set(group,job);job.finally(()=>coverPending.delete(group)).catch(()=>{});
 return job;
}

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
 // Android bundled WebViews may be using a local appassets origin; story archives
 // must come from the published website. Try the configured site first, then
 // the other previously used Render deployment if the first cannot serve them.
 const app=location.hostname==='appassets.androidplatform.net';
 const configured=typeof TLS_BACKEND==='string'&&/^https:\/\/[a-z0-9.-]+$/i.test(TLS_BACKEND)?TLS_BACKEND:'';
 const sources=app?[configured,'https://the-last-signal-1.onrender.com','https://the-last-signal-2.onrender.com'].filter(Boolean):[''];
 const unique=[...new Set(sources)];
 const filename='/tls35-pack-'+String(group).padStart(2,'0')+'.js?v='+encodeURIComponent(REV);
 const job=new Promise((resolve,reject)=>{
  let attempt=0;
  const next=()=>{
   if(window.TLS35Shards?.[group])return resolve();
   if(attempt>=unique.length)return reject(Error('Cover archive unavailable. Check connection and confirm that the v3.8 update ZIP has been published.'));
   const script=document.createElement('script');
   script.src=unique[attempt++]+filename;
   script.async=true;
   script.onload=()=>{if(window.TLS35Shards?.[group])resolve();else{script.remove();next()}};
   script.onerror=()=>{script.remove();next()};
   document.head.append(script);
  };
  next();
 });
 waiting.set(group,job);job.finally(()=>waiting.delete(group)).catch(()=>{});return job;
}
async function getZip(id){
 if(!safe(id)||!Object.hasOwn(INDEX,id))return null;
 if(active.has(id)){const v=active.get(id);active.delete(id);active.set(id,v);return v;}
 if(window.TLS_OFFLINE_BUNDLE){
  try{const local=await fetch('/story-packs/'+encodeURIComponent(id)+'.zip');
   if(local.ok){const bytes=new Uint8Array(await local.arrayBuffer());
    if(bytes.length>30){active.set(id,bytes);while(active.size>8)active.delete(active.keys().next().value);return bytes;}}
  }catch(err){console.warn('[TLS47] Packaged story missing',id,err.message)}
 }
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
 element.style.setProperty('background-image','linear-gradient(145deg,#0d2238,#1e1237)','important');
 let target=element.querySelector(':scope > .tls35-art-warning');
 if(!target){target=document.createElement('span');target.className='tls35-art-warning';element.appendChild(target)}
 target.textContent=message;
 target.title='Tap to retry downloading this story art';
 target.setAttribute('role','button');target.setAttribute('tabindex','0');
 const retry=event=>{event.stopPropagation();event.preventDefault();active.delete(element.dataset.tls35Story);applyPoster(element.dataset.tls35Story,element)};
 target.onclick=retry;target.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){retry(e)}};
}
const TLS239DefaultCoverIds=new Set(["signal","neon","ember","heart","noir","orbit","moonlit-academy","spirit-train","abyssal-echo","idol-exe","wildwood-pact","bonus-world-0","bonus-world-1","bonus-world-2","bonus-world-3","bonus-world-4","tls-hero-001","tls-adult-001","tls-adult-002","tls-adult-003","grave-choir","redwater-lab","violet-harbor","midnight-orchard"]);
async function getCover(id){if(TLS239DefaultCoverIds.has(id))return "/artwork/offline-covers/"+id+".webp";
 if(window.TLS_OFFLINE_BUNDLE && window.TLS47OfflineCovers && Object.prototype.hasOwnProperty.call(window.TLS47OfflineCovers,id)) return window.TLS47OfflineCovers[id];

 if(Object.hasOwn(window.TLS46CoverGroups||{},id)){
  try{const improved=await window.TLS46CoverLoader?.get?.(id);
   if(typeof improved==='string'&&improved.startsWith('data:image/webp;base64,UklG')&&improved.length>2000){artErrors.delete(id);return improved;}
  }catch(e){console.warn('[TLS46] New artwork unavailable; retained last working cover',id,e.message);}
 }
 const local=window.TLS44Covers?.[id];
 if(typeof local==='string'&&local.startsWith('data:image/webp;base64,UklG')&&local.length>1600){artErrors.delete(id);return local;}
if(Object.hasOwn(COVER_INDEX,id)){
  try{
   const group=COVER_INDEX[id];await loadCoverGroup(group);
   const override=window.TLS39CoverShards?.[group]?.[id];
   if(typeof override==='string'&&override.startsWith('data:image/webp;base64,')&&override.length>2000)return override;
  }catch(err){console.warn('TLS 3.9 preview cover could not load; retained existing story cover',id,err.message)}
 }
 if(coverUrl.has(id)){const val=coverUrl.get(id);coverUrl.delete(id);coverUrl.set(id,val);return val}
 const zip=await getZip(id);
 if(!zip){artErrors.set(id,'No published archive found for this story');return null;}
 if(!window.TLSVisuals?.packImages){artErrors.set(id,'Artwork decoder did not load');return null;}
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
 // Built-in archives are indexed; custom stories may have a user-owned cover.
 if(!Object.hasOwn(INDEX,id)&&!Object.hasOwn(COVER_INDEX,id)&&!Object.hasOwn(window.TLS44Covers||{},id))return;
 const generation=++version;element.dataset.tls35Image=String(generation);
 element.dataset.tls35Story=id;
 element.removeAttribute('data-tls35-missing');element.querySelector(':scope > .tls35-art-warning')?.remove();
 // Never show a reused v3.4 generic portrait while a real cover downloads.
 element.style.setProperty('background-image','linear-gradient(140deg,#142f44,#25163e)','important');
 getCover(id).then(url=>{
  if(!element.isConnected||element.dataset.tls35Image!==String(generation))return;
  if(url){element.style.setProperty('background-image',`url("${url}")`,'important');
   element.style.backgroundPosition='center 31%';element.style.backgroundSize='cover';
   element.removeAttribute('data-tls35-missing');element.querySelector(':scope > .tls35-art-warning')?.remove();
  }else{const reason=artErrors.get(id)||'Artwork unavailable';artErrors.set(id,reason);badge(element,'Artwork not loaded · Retry');console.error('COVER AUDIT:',id,reason)}
 }).catch(err=>{artErrors.set(id,err.message);if(element.isConnected&&element.dataset.tls35Image===String(generation))badge(element,'Artwork not loaded · Retry');console.error('COVER AUDIT:',id,err.message)});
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
 css.textContent='.poster[data-tls35-missing]{position:relative!important;background-image:linear-gradient(135deg,#142e44,#351739)!important}.poster>.tls35-art-warning{position:absolute;left:8px;right:8px;bottom:8px;padding:7px 5px;color:#fcefe8;font:600 11px system-ui,sans-serif;line-height:1.3;text-align:center;z-index:3;border:1px solid #ad8bca;border-radius:7px;background:#3d254ddd;cursor:pointer}';
 document.head.appendChild(css);
}
window.TLS35PackStore={getZip,getCover,applyPoster,refreshCards,count:Object.keys(INDEX).length,
 revision:REV,getErrors:()=>Object.fromEntries(artErrors),knownCoverCount:()=>coverFingerprints.size};
installWarningStyle();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

// Load the Main Story / Side Stories navigation from the small, locally
// importable patch. This file is also included in the signed Android APK.
(function(){
 if(window.__nightfallLifeScriptQueued)return;
 window.__nightfallLifeScriptQueued=true;
 const script=document.createElement('script');
 script.src='/nightfall-life-mode.js?v=nf-start17-1';
 script.onerror=()=>console.error('NIGHTFALL LIFE: Could not load Main Story / Side Stories');
 document.head.appendChild(script);
})();
