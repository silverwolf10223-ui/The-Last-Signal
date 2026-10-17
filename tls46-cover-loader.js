/* TLS 4.6 Cover Loader: loads large cover groups on demand; failures retain previous art. */
(()=>{'use strict';
const groups=window.TLS46CoverGroups={"tls-hero-038":0,"tls-hero-007":0,"tls-adult-047":0,"idol-exe":0,"bonus-world-82":0,"bonus-world-60":0,"bonus-world-40":0,"tls-adult-061":0,"tls-adult-016":0,"tls-hero-063":0,"bonus-world-17":0,"bonus-world-34":0,"tls-adult-049":0,"tls-adult-066":0,"bonus-world-54":0,"bonus-world-14":0,"bonus-world-19":0,"tls-hero-005":0,"bonus-world-79":0,"tls-adult-004":0,"tls-adult-039":0,"tls-hero-019":0,"tls-hero-055":0,"tls-hero-056":0,"tls-adult-019":0,"tls-hero-062":0,"tls-hero-047":0,"tls-hero-002":0,"tls-hero-043":0,"bonus-world-52":0,"tls-hero-067":0,"tls-hero-030":0,"bonus-world-47":0,"bonus-world-69":0,"tls-adult-050":0,"tls-hero-015":0,"bonus-world-29":0,"tls-adult-064":0,"tls-hero-031":0,"bonus-world-51":0,"tls-adult-025":0,"tls-hero-027":0,"bonus-world-9":0,"bonus-world-27":0,"tls-hero-024":0,"tls-adult-032":0,"bonus-world-4":0,"bonus-world-67":0,"bonus-world-7":0,"tls-adult-018":0,"tls-adult-034":0,"tls-hero-006":0,"bonus-world-76":0,"bonus-world-36":0,"tls-hero-021":0,"bonus-world-35":0,"bonus-world-56":0,"tls-hero-046":1,"bonus-world-48":1,"tls-hero-013":1,"bonus-world-0":1,"bonus-world-83":1,"bonus-world-43":1,"tls-adult-060":1,"tls-adult-015":1,"bonus-world-22":1,"tls-hero-059":1,"tls-adult-048":1,"tls-adult-054":1,"bonus-world-58":1,"tls-hero-051":1,"tls-hero-003":1,"bonus-world-63":1,"tls-hero-037":1,"tls-hero-001":1,"bonus-world-39":1,"tls-hero-039":1,"tls-hero-016":1,"tls-hero-049":1,"tls-hero-064":1,"tls-adult-057":1,"tls-adult-030":1,"tls-hero-014":1,"bonus-world-81":1,"wildwood-pact":1,"bonus-world-41":1,"tls-adult-013":1,"tls-adult-006":1,"tls-hero-054":1,"tls-adult-024":1,"bonus-world-13":1,"tls-hero-011":1,"bonus-world-53":1,"tls-hero-058":1,"tls-hero-023":1,"bonus-world-33":1,"tls-adult-012":1,"tls-hero-010":1,"tls-adult-045":1,"tls-hero-008":1,"bonus-world-84":1,"bonus-world-24":1,"noir":1,"tls-adult-042":1,"bonus-world-85":1,"orbit":1,"bonus-world-11":1,"tls-adult-023":1,"bonus-world-15":1,"tls-adult-035":1,"bonus-world-55":1,"tls-hero-028":1,"tls-adult-041":1,"tls-adult-007":1,"tls-hero-036":2,"tls-hero-044":2,"bonus-world-68":2,"tls-adult-062":2,"bonus-world-20":2,"bonus-world-77":2,"bonus-world-57":2,"bonus-world-86":2,"bonus-world-38":2,"tls-hero-020":2,"tls-adult-031":2,"tls-hero-035":2,"bonus-world-78":2,"tls-hero-029":2,"bonus-world-23":2,"bonus-world-42":2,"tls-adult-043":2,"tls-hero-048":2,"signal":2,"tls-adult-001":2,"tls-hero-045":2,"tls-adult-068":2,"tls-hero-065":2,"tls-adult-059":2,"tls-adult-003":2,"heart":2,"tls-hero-026":2,"tls-hero-052":2,"tls-hero-040":2,"tls-adult-065":2,"tls-hero-034":2,"tls-adult-067":2,"tls-hero-032":2,"bonus-world-73":2,"tls-hero-009":2,"bonus-world-21":2,"tls-adult-026":2,"tls-adult-046":2,"tls-adult-011":2,"tls-adult-009":2,"tls-hero-041":2,"bonus-world-49":2,"bonus-world-65":2,"bonus-world-44":2,"tls-hero-033":2,"bonus-world-5":2,"bonus-world-70":2,"bonus-world-10":2,"bonus-world-50":2,"tls-hero-053":2,"tls-adult-033":2,"tls-adult-037":2,"tls-adult-040":2,"bonus-world-16":2,"abyssal-echo":2,"tls-adult-008":2,"tls-adult-022":3,"tls-hero-066":3,"bonus-world-8":3,"bonus-world-28":3,"tls-adult-044":3,"bonus-world-66":3,"tls-adult-055":3,"bonus-world-62":3,"bonus-world-80":3,"bonus-world-37":3,"bonus-world-2":3,"bonus-world-6":3,"bonus-world-46":3,"tls-adult-005":3,"bonus-world-18":3,"tls-hero-050":3,"bonus-world-26":3,"tls-hero-017":3,"bonus-world-59":3,"bonus-world-74":3,"tls-hero-025":3,"tls-hero-057":3,"tls-adult-063":3,"tls-adult-028":3,"tls-hero-012":3,"bonus-world-61":3,"tls-hero-004":3,"bonus-world-72":3,"tls-hero-018":3,"tls-adult-036":3,"tls-adult-052":3,"tls-hero-061":3,"tls-hero-060":3,"tls-hero-042":3,"tls-hero-022":3,"tls-adult-056":3,"bonus-world-1":3,"tls-adult-010":3,"tls-adult-014":3,"tls-adult-029":3,"tls-adult-051":3,"glass-kingdom":3,"tls-adult-053":3,"tls-adult-021":3,"bonus-world-64":3,"tls-adult-038":3,"bonus-world-25":3,"tls-adult-027":3,"bonus-world-30":3,"bonus-world-87":3,"bonus-world-31":3,"tls-adult-058":3,"bonus-world-71":3,"bonus-world-45":3,"bonus-world-75":3,"tls-adult-020":3};
const inflight=new Map();const cache=new Map();
window.TLS46CoverShards=window.TLS46CoverShards||Object.create(null);
const isApp=location.hostname==='appassets.androidplatform.net';
const configured=typeof TLS_BACKEND==='string'&&/^https:\/\/[a-z0-9.-]+$/i.test(TLS_BACKEND)?TLS_BACKEND:'';
const bases=isApp?[configured,'https://the-last-signal-1.onrender.com','https://the-last-signal-2.onrender.com'].filter(Boolean):[''];
const sources=[...new Set(bases)];
function load(group){
 if(window.TLS46CoverShards[group])return Promise.resolve(window.TLS46CoverShards[group]);
 if(inflight.has(group))return inflight.get(group);
 let pos=0;
 const job=new Promise((resolve,reject)=>{
  function attempt(){
   if(window.TLS46CoverShards[group])return resolve(window.TLS46CoverShards[group]);
   if(pos>=sources.length)return reject(new Error('Artwork shard was not found on the published website'));
   const script=document.createElement('script');script.async=true;
   script.src=sources[pos++]+'/tls46-cover-'+String(group).padStart(2,'0')+'.js?v=4602';
   script.onload=()=>{if(window.TLS46CoverShards[group])resolve(window.TLS46CoverShards[group]);else{script.remove();attempt();}};
   script.onerror=()=>{script.remove();attempt();};
   document.head.appendChild(script);
  }attempt();
 });
 inflight.set(group,job);job.finally(()=>inflight.delete(group)).catch(()=>{});return job;
}
window.TLS46CoverLoader={get:async(id)=>{
 if(cache.has(id))return cache.get(id);
 if(!Object.prototype.hasOwnProperty.call(groups,id))return null;
 const data=await load(groups[id]);const found=data[id];
 if(typeof found!=='string'||!found.startsWith('data:image/webp;base64,UklG'))return null;
 cache.set(id,found);while(cache.size>24)cache.delete(cache.keys().next().value);
 return found;
 },count:Object.keys(groups).length,groupCount:4};
})();