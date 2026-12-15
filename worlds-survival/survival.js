(function(root){'use strict';
const node=typeof module!=='undefined',G=node?require('./game.js'):root.Game,C=node?require('./catalog.js'):root.Catalog,I=node?require('./immersion.js'):root.Immersion,E=node?require('./expansion.js'):root.Expansion,S=node?require('./simulation.js'):root.Simulation;
const lifetime={food:48,fish:12,cookedFish:24,rawMeat:12,cookedMeat:24},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),count=(inv,id)=>inv[id]||0;
function state(s){return s.world.survival??={schema:1,pack:{},lockers:{},camps:{},packLevel:0};}
function now(s){return S.init(s.world).hour;}
function reconcile(inv,batches,hour){for(const [id,life] of Object.entries(lifetime)){let a=batches[id]??=[];let n=count(inv,id),total=a.reduce((sum,b)=>sum+b.n,0);if(total<n)a.push({n:n-total,expires:hour+life});else if(total>n)takeBatches(a,total-n);}}
function takeBatches(a,n){a.sort((a,b)=>a.expires-b.expires);let out=[];while(n>0&&a.length){const b=a[0],k=Math.min(n,b.n);out.push({n:k,expires:b.expires});b.n-=k;n-=k;if(!b.n)a.shift();}return out;}
function sync(s){const a=state(s);reconcile(s.inventory,a.pack,now(s));for(const box of Object.values(a.lockers))reconcile(box.items,box.batches,now(s));return a;}
function expire(inv,batches,h){let n=0;for(const id of Object.keys(lifetime)){const a=batches[id]||[];let lost=0;for(let i=a.length-1;i>=0;i--)if(a[i].expires<=h){lost+=a[i].n;a.splice(i,1);}if(lost){inv[id]=Math.max(0,count(inv,id)-lost);n+=lost;}}return n;}
const weatherGear={shirt:[.15,.05],trousers:[.25,.08],boots:[.35,.35],coat:[1.8,.90],hoodie:[.8,.30],leatherArmor:[.75,.40],chainmail:[.25,.10],crownArmor:[.75,.35],hazmat:[1.65,.95],sentinelArmor:[.65,.45],gloves:[.25,.15],helmet:[.10,.05],underwear:[.10,0]};
function protection(s){let insulation=0,rain=0;const c=C.state(s);for(const id of Object.values(c.equipped)){const g=weatherGear[id];if(!g)continue;const condition=Number.isFinite(c.durability[id])?clamp(c.durability[id]/100,0,1):1;insulation+=g[0]*condition;rain+=g[1]*condition;}return {insulation:Math.min(3,insulation),rain:Math.min(.98,rain),wetness:state(s).wetness??0};}
function mode(s){return state(s).hardcore===true?'hardcore':'standard';}
function setMode(s,value){if(!['standard','hardcore'].includes(value)||!safe(s)||!location(s))return false;const a=state(s);if(mode(s)===value)return false;a.hardcore=value==='hardcore';s.world.journal.push('Survival rules changed to '+value+'.');return true;}
// Injury severity is measured in game units; recovery takes in-game hours and depends on shelter, nutrition and treatment.
function recovery(s){const a=state(s),m=S.init(s.world),fracture=m.injuries.fracture,stabilized=fracture>0&&(a.stabilizedUntil||0)>m.hour,resting=I.room(s)?.kind==='home',nourished=s.hunger>20&&s.thirst>20&&m.needs.energy>10,rate=nourished&&!m.injuries.bleed&&m.injuries.infection<20?(resting?(stabilized?.75:.35):(stabilized?.25:.10))*(mode(s)==='hardcore'?.7:1):0;return {fracture,stabilized,remaining:stabilized?a.stabilizedUntil-m.hour:0,rate,estimate:rate?Math.ceil(fracture/rate):null,movement:Math.max(.55,1-fracture*(stabilized?.005:.009))};}
function recoverHour(s){const a=state(s),m=S.init(s.world),q=recovery(s);if(q.fracture>0&&q.rate>0)m.injuries.fracture=Math.max(0,q.fracture-q.rate);if(m.injuries.fracture<=0){delete a.stabilizedUntil;if(q.fracture>0)E.log(s.world,'Your fracture has recovered.');}else if(a.stabilizedUntil!==undefined&&a.stabilizedUntil<=m.hour)delete a.stabilizedUntil;}
function onHour(s){const a=sync(s),h=now(s),m=S.init(s.world);let lost=expire(s.inventory,a.pack,h);for(const box of Object.values(a.lockers))lost+=expire(box.items,box.batches,h);if(lost)E.log(s.world,lost+' perishable food item(s) spoiled.');
 if(s.dead)return;recoverHour(s);if(a.rehab>0)a.rehab=Math.max(0,a.rehab-(I.room(s)?.kind==='home'?2:1));const hardcore=mode(s)==='hardcore';if(hardcore){s.hunger=clamp(s.hunger-2,0,100);s.thirst=clamp(s.thirst-3,0,100);m.needs.energy=clamp(m.needs.energy-2,0,100);if(s.hunger===0||s.thirst===0)s.hp=clamp(s.hp-3,0,100);if(s.hp===0){s.dead=true;return;}}const indoors=!!I.room(s),camp=nearCamp(s),warm=camp&&camp.fireUntil>h,gear=protection(s),rain=m.weather==='Storm'?35:m.weather==='Rain'?25:m.weather==='Snow'?12:0;
 a.wetness=clamp(gear.wetness+(indoors||warm? -35:rain?rain*(1-gear.rain):-12),0,100);
 const cold=(m.weather==='Snow'?3:m.weather==='Rain'?1.8:m.weather==='Storm'?2.2:0)+(m.season==='Winter'?1:0)+(s.clock<6||s.clock>=21?.5:0);
 const target=indoors?37:warm?37.2:37-Math.max(0,cold-gear.insulation*(1-a.wetness/200)+a.wetness/70);
 const prev=Number.isFinite(m.needs.temperature)?m.needs.temperature:37;m.needs.temperature=clamp(prev+(target-prev)*.35,32,39);
 if(m.needs.temperature<35.5&&!indoors&&!warm){m.needs.energy=clamp(m.needs.energy-3,0,100);s.hp=clamp(s.hp-(m.needs.temperature<34?2:1)*(hardcore?2:1),0,100);if(!s.hp)s.dead=true;}
}
function fresh(s,id){const a=sync(s).pack[id];return a?.length?Math.max(0,Math.min(...a.map(b=>b.expires))-now(s)):null;}
function safe(s){return !s.dead&&!S.init(s.world).jail&&!s.enemies.some(e=>e.hp>0&&G.dist(s,e)<4.5&&!I.room(s));}
function nearCamp(s){const a=state(s),r=E.init(s.world).regions[s.world.zone];if(!r.camp||I.room(s))return null;const c=a.camps[s.world.zone]??={x:0,z:3,fireUntil:0};return G.dist(s,c)<=3?c:null;}
function location(s){const b=I.room(s);if(b?.kind==='home')return {key:s.world.zone+':'+b.id,label:b.name};const c=nearCamp(s);return c?{key:s.world.zone+':camp',label:'Local camp'}:null;}
function locker(s){const loc=location(s);return loc?state(s).lockers[loc.key]||null:null;}
function weight(inv){return Object.entries(inv).reduce((n,[id,v])=>n+(C.items[id]?.weight||0)*v,0);}
function materials(s,cost){return Object.entries(cost).every(([id,n])=>Number.isSafeInteger(count(s.inventory,id))&&count(s.inventory,id)>=n);}
function spend(s,cost){if(!materials(s,cost))return false;for(const [id,n] of Object.entries(cost))C.drop(s,id,n);return true;}
function provisionStorageRoom(s,id){const key=s.world.zone+':'+id,a=state(s);if(!/^b[0-9]+$/.test(id)||a.lockers[key])return false;a.lockers[key]={capacity:50,items:{},batches:{}};return true;}
function buildLocker(s){const loc=location(s),a=state(s);if(!loc||!safe(s)||a.lockers[loc.key]||!spend(s,{wood:4,cloth:2}))return false;a.lockers[loc.key]={capacity:30,items:{},batches:{}};return true;}
function upgradeLocker(s){const box=locker(s);if(!box||!safe(s)||box.capacity>=90||!spend(s,{wood:4,iron:2}))return false;box.capacity+=20;return true;}
function transfer(s,id,n=1,deposit=true){const a=sync(s),box=locker(s),item=C.items[id];if(!box||!safe(s)||!C.allowed(s,item)||!Number.isSafeInteger(n)||n<1||n>100)return false;const from=deposit?s.inventory:box.items,to=deposit?box.items:s.inventory,fromBatch=deposit?a.pack:box.batches,toBatch=deposit?box.batches:a.pack;
 if(count(from,id)<n||!Number.isSafeInteger(count(to,id)+n))return false;
 if(deposit&&(Object.values(C.state(s).equipped).includes(id)&&count(from,id)===n||weight(box.items)+item.weight*n>box.capacity+.00001))return false;
 if(deposit){if(!C.drop(s,id,n))return false;to[id]=count(to,id)+n;}else{if(!C.grant(s,id,n))return false;from[id]-=n;}
 if(lifetime[id]){const moved=takeBatches(fromBatch[id]??=[],n);(toBatch[id]??=[]).push(...moved);}
 return true;}
function packLimit(s){const a=state(s),equipped=C.state(s).equipped.back==='backpack';return equipped?40+a.packLevel*10:25;}
function upgradePack(s){const a=state(s);if(!safe(s)||!location(s)||C.state(s).equipped.back!=='backpack'||a.packLevel>=3||!spend(s,{cloth:3,leather:2}))return false;a.packLevel++;return true;}
function speedFactor(s){const m=S.init(s.world),w=C.weight(s),cap=packLimit(s),weightFactor=w>cap*1.6?.55:w>cap?.8:1;return weightFactor*(m.needs.energy<15?.72:1)*(m.needs.temperature<35.5?.85:1);}
function setCamp(s){if(!safe(s)||I.room(s)||I.blocked(s,s.x,s.z)||E.init(s.world).regions[s.world.zone].camp||!spend(s,{wood:2}))return false;E.init(s.world).regions[s.world.zone].camp=true;state(s).camps[s.world.zone]={x:s.x,z:s.z,fireUntil:0};return true;}
function lightFire(s){const camp=nearCamp(s),h=now(s);if(!safe(s)||!camp||camp.fireUntil>h||!spend(s,{wood:1}))return false;camp.fireUntil=h+8;return true;}
function cooking(s){const b=I.room(s),camp=nearCamp(s);return b?.kind==='home'||camp&&camp.fireUntil>now(s);}
function transform(s,ingredients,id){if(!safe(s)||!cooking(s)||!materials(s,ingredients)||!C.allowed(s,C.items[id])||!Number.isSafeInteger(count(s.inventory,id)+1))return false;sync(s);if(!C.grant(s,id))return false;spend(s,ingredients);sync(s);return true;}
function cook(s){return transform(s,{fish:1},'cookedFish');}
function cookMeat(s){return transform(s,{rawMeat:1},'cookedMeat');}
function purify(s){return transform(s,{rawWater:1},'water');}
function rest(s,hours=1){const b=I.room(s),camp=nearCamp(s),m=S.init(s.world);if(!safe(s)||!(b?.kind==='home'||camp)||!Number.isInteger(hours)||hours<1||hours>8)return false;for(let i=0;i<hours&&!s.dead;i++){S.hour(s.world,s);s.clock=(s.clock+1)%24;s.hunger=clamp(s.hunger-2,0,100);s.thirst=clamp(s.thirst-3,0,100);if(!s.hunger||!s.thirst){s.hp=clamp(s.hp-2,0,100);if(!s.hp)s.dead=true;}if(!s.dead){m.needs.energy=clamp(m.needs.energy+(mode(s)==='hardcore'?8:12),0,100);I.data(s).stamina=clamp(I.data(s).stamina+30,0,100);if(!m.injuries.bleed&&m.injuries.infection<10&&s.hunger>10&&s.thirst>10)s.hp=clamp(s.hp+(mode(s)==='hardcore'?(b?3:1):(b?5:3)),0,100);}E.hour(s.world,s,m,G.initial());}return true;}
function medicalNeeded(s,id){const a=S.init(s.world).injuries;return ['bandage','medkit','potion'].includes(id)&&(a.bleed>0||a.infection>0||id!=='bandage'&&a.fracture>0&&!recovery(s).stabilized);}
function medicalEffect(s,id){if(!['bandage','medkit','potion'].includes(id))return;const a=S.init(s.world).injuries;a.bleed=0;a.infection=clamp(a.infection-(id==='bandage'?5:25),0,100);if(id!=='bandage'&&a.fracture>0)state(s).stabilizedUntil=now(s)+24;}
function valid(s){const a=s.world.survival;if(!a)return true;const counts=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>!!C.items[k]&&Number.isSafeInteger(v)&&v>=0),batches=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>k in lifetime&&Array.isArray(v)&&v.every(b=>b&&Number.isSafeInteger(b.n)&&b.n>0&&Number.isFinite(b.expires)&&b.expires>=0));
 return a.schema===1&&(a.stabilizedUntil===undefined||Number.isSafeInteger(a.stabilizedUntil)&&a.stabilizedUntil>=0&&a.stabilizedUntil<=now(s)+24)&&(a.rehab===undefined||Number.isInteger(a.rehab)&&a.rehab>=0&&a.rehab<=24)&&(a.hardcore===undefined||typeof a.hardcore==='boolean')&&(a.wetness===undefined||Number.isFinite(a.wetness)&&a.wetness>=0&&a.wetness<=100)&&Number.isInteger(a.packLevel)&&a.packLevel>=0&&a.packLevel<=3&&batches(a.pack)&&a.lockers&&a.camps&&Object.entries(a.lockers).every(([k,b])=>/^(?:[0-9]|1[0-9]|20):(?:camp|b[0-9]+)$/.test(k)&&b&&[30,50,70,90].includes(b.capacity)&&counts(b.items)&&batches(b.batches))&&Object.entries(a.camps).every(([k,c])=>/^(?:[0-9]|1[0-9]|20)$/.test(k)&&c&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&Math.abs(c.x)<=19&&Math.abs(c.z)<=19&&Number.isFinite(c.fireUntil)&&c.fireUntil>=0);}
const api={state,sync,onHour,recovery,recoverHour,fresh,safe,nearCamp,location,locker,weight,provisionStorageRoom,buildLocker,upgradeLocker,transfer,packLimit,upgradePack,speedFactor,setCamp,lightFire,cooking,cook,cookMeat,purify,rest,medicalNeeded,medicalEffect,protection,mode,setMode,valid};if(node)module.exports=api;else root.Survival=api;
})(globalThis);
