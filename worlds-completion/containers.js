(function(root){'use strict';
const node=typeof module!=='undefined',G=node?require('./game.js'):root.Game,I=node?require('./immersion.js'):root.Immersion,C=node?require('./catalog.js'):root.Catalog,S=node?require('./simulation.js'):root.Simulation;
const limit=16;
function location(s,b=I.room(s)){if(!b||!b.id||root.WorldDepths?.active(s)||!Number.isFinite(b.x)||!Number.isFinite(b.z)||b.w<2||b.d<2)return null;
const kind=b.kind==='home'?'cupboard':b.kind==='workshop'?'tool cabinet':b.theme==='hospital'?'medical cabinet':'supply cabinet';
const q={key:s.world.zone+':'+b.id,kind,x:b.x-b.w/2+.23,z:b.z-b.d*.20,y:1.14,w:.24,d:.72,h:.58};
return q;}
function near(s,q=location(s)){return !!q&&!s.dead&&!S.init(s.world).jail&&G.dist(s,q)<=1.85;}
function state(s){return s.world.roomContainers??={};}
function record(s,q=location(s)){return q? s.world.roomContainers?.[q.key]||null:null;}
function loot(s,q){const choices=q.kind==='tool cabinet'?['iron','wire','cloth']:q.kind==='medical cabinet'?['bandage','cloth','water']:q.kind==='cupboard'?['food','water','cloth']:['ration','cloth','water'];const items={};for(const id of choices)if(Object.hasOwn(C.items,id)&&C.allowed(s,C.items[id]))items[id]=1;return items;}
function search(s){const q=location(s);if(!near(s,q)||record(s,q))return false;state(s)[q.key]={items:loot(s,q)};return true;}
function transfer(s,id,store){const q=location(s),r=record(s,q);if(!near(s,q)||!r||!Object.hasOwn(C.items,id)||!C.allowed(s,C.items[id]))return false;const used=Object.values(r.items).reduce((a,b)=>a+b,0);if(store){if(used>=limit||!C.drop(s,id))return false;r.items[id]=(r.items[id]||0)+1;}else{if(!(r.items[id]>0)||!C.grant(s,id))return false;if(--r.items[id]===0)delete r.items[id];}return true;}
function valid(s){const a=s.world.roomContainers;if(a===undefined)return true;return !!a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length<=500&&Object.entries(a).every(([k,r])=>/^(?:[0-9]|1[0-9]|20):[a-zA-Z0-9_-]{1,40}$/.test(k)&&r&&r.items&&typeof r.items==='object'&&!Array.isArray(r.items)&&Object.entries(r.items).every(([id,n])=>Object.hasOwn(C.items,id)&&C.allowed(s,C.items[id])&&Number.isInteger(n)&&n>0&&n<=limit)&&Object.values(r.items).reduce((a,b)=>a+b,0)<=limit);}
const api={limit,location,near,record,search,transfer,valid};if(node)module.exports=api;else root.WorldContainers=api;
})(globalThis);
