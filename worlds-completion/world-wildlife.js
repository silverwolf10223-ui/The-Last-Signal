(function(root){'use strict';
const node=typeof module!=='undefined',G=node?require('./game.js'):root.Game,C=node?require('./catalog.js'):root.Catalog,S=node?require('./simulation.js'):root.Simulation,M=node?require('./map-scenery.js'):root.WorldMapScenery,W=node?require('./world-chunks.js'):root.WorldChunks,E=node?require('./map-expedition.js'):root.WorldExpedition;
const kinds={deer:{label:'Deer',hp:45,speed:3.6,meat:3,leather:2},rabbit:{label:'Rabbit',hp:12,speed:3.1,meat:1,leather:1},hen:{label:'Feral hen',hp:10,speed:2.2,meat:1,leather:0}};
const key=/^wild:([0-2]):(-?\d{1,3}):(-?\d{1,3}):([01])$/,live=new WeakMap(),limit=1800,distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const yearDay=s=>Math.floor(S.init(s.world).hour/24);
function state(s){return s.world.wildlife??={schema:1,records:{}};}
function active(s){return !!s&&!s.dead&&s.world.genre==='apocalypse'&&E.active(s)&&!s.world.expeditionInterior&&!root.WorldVehicles?.driver(s);}
function valid(s){const d=s.world.wildlife;if(!d)return true;return s.world.genre==='apocalypse'&&d.schema===1&&d.records&&typeof d.records==='object'&&!Array.isArray(d.records)&&Object.keys(d.records).length<=limit&&Object.entries(d.records).every(([id,a])=>{const m=key.exec(id);return m&&Math.abs(+m[2])<=209&&Math.abs(+m[3])<=209&&kinds[a?.kind]&&Number.isInteger(a.day)&&a.day>=0&&a.day<=yearDay(s)&&Number.isInteger(a.hp)&&a.hp>=0&&a.hp<kinds[a.kind].hp&&['wounded','hunted','captured'].includes(a.action)&&(a.action==='wounded'?a.hp>0:a.hp===0)&&(a.action!=='captured'||a.kind==='hen');});}
function species(map,theme,i,j,seed,slot){const roll=W.hash(i+slot*23,j-17,seed^0x115522);if(['downtown','industrial','commercial','residential'].includes(theme))return roll>.92?'rabbit':null;if(map===1)return roll>.36?'rabbit':theme==='oasis'&&roll>.1?'hen':null;if(roll<.27)return null;if(theme==='farm'||theme==='village')return roll>.65?'hen':'rabbit';return roll>.57?'deer':'rabbit';}
function defs(s,i,j){const q=s.world.mapJourney,theme=M.theme(q.map,i,j,q.seed),out=[];for(let slot=0;slot<2;slot++){
 const kind=species(q.map,theme,i,j,q.seed,slot);if(!kind)continue;const id='wild:'+q.map+':'+i+':'+j+':'+slot;
 for(let k=0;k<4;k++){const x=i*W.SIZE+3+W.hash(i+slot*57+k*41,j,q.seed+3571)*(W.SIZE-6),z=j*W.SIZE+3+W.hash(i,j+slot*23+k*33,q.seed-7919)*(W.SIZE-6);
 if(Math.max(Math.abs(x),Math.abs(z))<100||Math.max(Math.abs(x),Math.abs(z))>4996||M.road(x,z,q.map,q.seed)<5||E.blocked(s,x,z)||root.WorldVehicles?.blocked(s,x,z))continue;out.push({id,kind,x,z,homeX:x,homeZ:z,hp:kinds[kind].hp,heading:W.hash(i,j,q.seed+slot)*Math.PI*2,moving:0});break;}
 }return out;}
function runtime(s){let a=live.get(s),k=s.world.mapJourney?.map+':'+s.world.mapJourney?.seed;if(!a||a.key!==k){a={key:k,actors:new Map(),clock:0,scan:-1};live.set(s,a);}return a;}
function sync(s){if(!active(s))return [];const a=runtime(s),r=state(s).records,day=yearDay(s),i=Math.floor(s.x/W.SIZE),j=Math.floor(s.z/W.SIZE),want=new Set();
 for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++)for(const q of defs(s,x,z)){if(distance(s,q)>38)continue;const rec=r[q.id];if(rec&&rec.kind!==q.kind)continue;if(rec?.hp===0){if(day-rec.day<14||distance(s,q)<22)continue;delete r[q.id];}want.add(q.id);if(!a.actors.has(q.id)){if(rec?.action==='wounded'&&day-rec.day<1)q.hp=rec.hp;else if(rec?.action==='wounded')delete r[q.id];a.actors.set(q.id,q);}}
 for(const [id,q] of a.actors)if(!want.has(id)||r[id]?.hp===0||distance(s,q)>48)a.actors.delete(id);
 return [...a.actors.values()].sort((x,y)=>distance(s,x)-distance(s,y)).slice(0,12);}
function visible(s){if(!active(s))return [];const a=runtime(s);if(a.scan<0){a.scan=0;sync(s);}return [...a.actors.values()].filter(q=>q.hp>0&&distance(s,q)<38).sort((a,b)=>distance(s,a)-distance(s,b)).slice(0,12);}
function tick(s,dt){if(!active(s))return;if(!Number.isFinite(dt)||dt<=0)return;const a=runtime(s);a.clock+=Math.min(.15,dt);if(a.clock-a.scan>.8){a.scan=a.clock;sync(s);}for(const q of visible(s)){
 const d=distance(s,q),quiet=S.init(s.world).stealth.active,noise=root.WorldMovement?.heard(s,q),flee=d<(quiet?1.35:6.5)||!!noise,home=distance(q,{x:q.homeX,z:q.homeZ});let h=flee?Math.atan2(q.x-(noise?.x??s.x),q.z-(noise?.z??s.z)):home>9?Math.atan2(q.homeX-q.x,q.homeZ-q.z):q.heading+Math.sin(a.clock*.38+q.homeX)*.09;
 let step=(flee?kinds[q.kind].speed:Math.sin(a.clock*.5+q.homeZ)>.15?.48:0)*Math.min(.15,dt),moved=false;if(home>18&&flee)step*=.3;
 for(const off of [0,.7,-.7,1.4,-1.4]){if(step<=0)break;const p={x:q.x+Math.sin(h+off)*step,z:q.z+Math.cos(h+off)*step};if(distance(p,{x:q.homeX,z:q.homeZ})>22||E.blocked(s,p.x,p.z)||root.WorldVehicles?.blocked(s,p.x,p.z))continue;Object.assign(q,p,{heading:h+off});moved=true;break;}
 q.moving=moved?flee?1:.25:0;
 }}
function los(s,q){const d=distance(s,q),n=Math.ceil(d/.5);for(let i=1;i<n;i++){const t=i/n,x=s.x+(q.x-s.x)*t,z=s.z+(q.z-s.z)*t;if(E.blocked(s,x,z)||root.WorldVehicles?.blocked(s,x,z))return false;}return true;}
function safe(s){return active(s)&&!(s.enemies||[]).some(e=>e.hp>0&&distance(s,e)<3.5);}
function nearHen(s){if(!safe(s))return null;return visible(s).find(q=>q.kind==='hen'&&distance(s,q)<=2.4&&los(s,q))||null;}
function space(s,q){const a=state(s).records;return q.id in a||Object.keys(a).length<limit;}
function mark(s,q,action,hp){state(s).records[q.id]={kind:q.kind,day:yearDay(s),action,hp};if(hp===0)runtime(s).actors.delete(q.id);}
function capture(s,id){const q=nearHen(s),m=S.init(s.world);if(!q||q.id!==id||!space(s,q)||!m.stealth.active||m.needs.energy<8||!(s.inventory.seed>0))return false;if(!C.grant(s,'liveHen'))return false;C.drop(s,'seed');m.needs.energy-=8;mark(s,q,'captured',0);root.WorldOverhaul?.skill(s,'farming',2);return true;}
function attack(s,f,weapon,damage){if(!active(s)||!weapon||!Number.isFinite(damage)||damage<=0)return null;const l=Math.hypot(f.x,f.z);if(l<.01)return null;const q=visible(s).find(q=>{const d=distance(s,q);return d<=weapon.range&&(d<.8||((q.x-s.x)*f.x+(q.z-s.z)*f.z)/(d*l)>.35)&&los(s,q);});if(!q||!space(s,q))return null;
 const hp=Math.max(0,q.hp-Math.round(damage));if(hp>0){q.hp=hp;mark(s,q,'wounded',hp);return {target:q,text:kinds[q.kind].label+' wounded.'};}
 const info=kinds[q.kind];if(!C.grant(s,'rawMeat',info.meat))return null;if(info.leather)C.grant(s,'leather',info.leather);mark(s,q,'hunted',0);root.WorldOverhaul?.skill(s,'foraging',4);s.xp+=8;s.level=1+Math.floor(s.xp/50);
 return {target:q,text:'Hunted '+info.label.toLowerCase()+' · '+info.meat+' raw meat'+(info.leather?' · '+info.leather+' leather':'')};
}
const api={kinds,active,state,valid,defs,sync,visible,tick,nearHen,capture,attack,los};if(node)module.exports=api;else root.WorldWildlife=api;
})(globalThis);
