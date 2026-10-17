/* The Last Signal v4.7: hand-picked cinematic cover upgrade, loaded only when needed. */
(()=>{'use strict';
const groups=window.TLS47CoverGroups={"tls-adult-008":0,"bonus-world-28":0,"tls-hero-060":0,"tls-adult-037":0,"bonus-world-23":0,"tls-adult-015":1,"tls-adult-051":1,"bonus-world-20":1,"wildwood-pact":1,"heart":1};
const shards=window.TLS47CoverShards=window.TLS47CoverShards||Object.create(null);
const inFlight=new Map(),cache=new Map(),app=location.hostname==='appassets.androidplatform.net';
const configured=typeof TLS_BACKEND==='string'&&/^https:\/\/[a-z0-9.-]+$/i.test(TLS_BACKEND)?TLS_BACKEND:'';
const bases=app?[configured,'https://the-last-signal-1.onrender.com','https://the-last-signal-2.onrender.com'].filter(Boolean):[''];
const sources=[...new Set(bases)];
function load(group){
 if(shards[group])return Promise.resolve(shards[group]);
 if(inFlight.has(group))return inFlight.get(group);
 let at=0;
 const task=new Promise((resolve,reject)=>{function next(){
  if(shards[group])return resolve(shards[group]);
  if(at>=sources.length)return reject(new Error('Cinematic cover group not yet published'));
  const tag=document.createElement('script');tag.async=true;
  tag.src=sources[at++]+'/tls47-cover-'+String(group).padStart(2,'0')+'.js?v=4701';
  tag.onload=()=>{if(shards[group])resolve(shards[group]);else{tag.remove();next()}};
  tag.onerror=()=>{tag.remove();next()};
  document.head.appendChild(tag);
 }next()});
 inFlight.set(group,task);
 task.finally(()=>inFlight.delete(group)).catch(()=>{});
 return task;
}
window.TLS47CoverLoader={count:Object.keys(groups).length,groupCount:2,revision:'4701',get:async(id)=>{
 if(cache.has(id))return cache.get(id);
 if(!Object.prototype.hasOwnProperty.call(groups,id))return null;
 const data=await load(groups[id]);const image=data[id];
 if(typeof image!=='string'||!image.startsWith('data:image/webp;base64,UklG'))return null;
 cache.set(id,image);while(cache.size>10)cache.delete(cache.keys().next().value);
 return image;
}};
})();
