(function(root){'use strict';
const node=typeof module!=='undefined',C=node?require('./catalog.js'):root.Catalog,I=node?require('./immersion.js'):root.Immersion,S=node?require('./simulation.js'):root.Simulation;
const rarity=['Common','Uncommon','Rare','Epic','Legendary'];
function rows(s,query='',category='all',sort='name',equippedOnly=false){const q=String(query).trim().toLowerCase(),eq=Object.values(C.state(s).equipped);const a=Object.entries(s.inventory).filter(([id,n])=>Number.isSafeInteger(n)&&n>0&&C.allowed(s,C.items[id])).map(([id,n])=>({...C.items[id],count:n,totalWeight:C.items[id].weight*n,equipped:eq.includes(id),condition:C.condition(s,id)})).filter(a=>(category==='all'||a.type===category)&&(!equippedOnly||a.equipped)&&(!q||[a.id,a.name,a.type,a.rarity].some(v=>v.toLowerCase().includes(q))));return a.sort((a,b)=>{const diff=sort==='weight'?b.totalWeight-a.totalWeight:sort==='rarity'?rarity.indexOf(b.rarity)-rarity.indexOf(a.rarity):sort==='count'?b.count-a.count:0;return diff||a.name.localeCompare(b.name)||a.id.localeCompare(b.id);});}
function state(s){return s.world.gearUpgrades??={schema:1,levels:{}};}
function rank(s,id){return s.world.gearUpgrades?.levels?.[id]||0;}
function cost(s,id){const a=C.items[id],n=rank(s,id);if(!C.allowed(s,a)||!['Weapon','Equipment'].includes(a.type)||!((a.damage||a.defense)>0)||!(s.inventory[id]>0)||n>=3)return null;return a.type==='Weapon'?{iron:2*(n+1),wood:n+1}:{cloth:2*(n+1),leather:n+1};}
function station(s){return !s.dead&&!S.init(s.world).jail&&(!!root.Settlement?.bench(s)||I.room(s)?.kind==='workshop');}
function upgrade(s,id){const c=cost(s,id);if(!c||!station(s)||C.condition(s,id)<=0||Object.entries(c).some(([k,n])=>(s.inventory[k]||0)<n))return false;for(const [k,n] of Object.entries(c))C.drop(s,k,n);state(s).levels[id]=rank(s,id)+1;return true;}
function damage(s,id){return 1+.08*rank(s,id);}
function armor(s,id){return 1+.08*rank(s,id);}
function removed(s,id){if(!s.inventory[id]&&s.world.gearUpgrades?.levels)delete s.world.gearUpgrades.levels[id];}
function valid(s){const g=s.world.gearUpgrades;if(!g)return true;return g.schema===1&&g.levels&&typeof g.levels==='object'&&!Array.isArray(g.levels)&&Object.entries(g.levels).every(([id,n])=>C.allowed(s,C.items[id])&&['Weapon','Equipment'].includes(C.items[id].type)&&((C.items[id].damage||C.items[id].defense)>0)&&s.inventory[id]>0&&Number.isInteger(n)&&n>=1&&n<=3);}
const api={rows,state,rank,cost,station,upgrade,damage,armor,removed,valid};if(node)module.exports=api;else root.PackTools=api;
})(globalThis);