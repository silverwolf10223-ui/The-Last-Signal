(function(root){'use strict';
const node=typeof module!=='undefined',G=node?require('./game.js'):root.Game,I=node?require('./immersion.js'):root.Immersion,C=node?require('./catalog.js'):root.Catalog,S=node?require('./simulation.js'):root.Simulation;
const categories={hospital:'clinic',industrial:'workshop',station:'workshop',tower:'workshop',dam:'workshop',wrecks:'workshop',bunker:'workshop',harbor:'workshop',fort:'workshop',farm:'garden',forest:'garden',grove:'garden',wetland:'garden',river:'garden',village:'garden',abbey:'archive',spire:'archive',ruins:'archive',castle:'archive',oldtown:'archive',campus:'archive',observatory:'archive',town:'archive',downtown:'archive',market:'archive',suburb:'rest',camp:'rest',safehouse:'rest',ridge:'rest',hill:'rest',snow:'rest',road:'rest',flood:'rest'};
const labels={clinic:'Medical examination table',workshop:'Maintenance workbench',garden:'Seed and food sorting table',archive:'Record desk',rest:'Travel supply station'};
function facility(s,b=I.room(s)){if(!b?.landmark||root.WorldDepths?.active(s))return null;const kind=categories[b.theme]||'rest';return {kind,label:labels[kind],x:b.x+b.w*.25,z:b.z-b.d*.22,w:.60,d:.60};}
function blocked(s,x,z){const f=facility(s);return !!f&&Math.abs(x-f.x)<f.w/2+.24&&Math.abs(z-f.z)<f.d/2+.24;}
function key(s,b=I.room(s)){return s.world.zone+':'+b?.id;}
function state(s){return s.world.facilities??={schema:1,used:{}};}
function available(s){const f=facility(s),b=I.room(s);return !!f&&!s.dead&&!S.init(s.world).jail&&G.dist(s,f)<=1.65&&state(s).used[key(s,b)]===undefined;}
function service(s){const f=facility(s);if(!f||!available(s))return false;const m=S.init(s.world),kind=f.kind,a=state(s);let item=null;
if(kind==='clinic'){if(s.hp>=100&&m.injuries.bleed===0&&m.injuries.infection===0)return false;if(!C.drop(s,'cloth'))return false;s.hp=Math.min(100,s.hp+18);m.injuries.bleed=Math.max(0,m.injuries.bleed-5);m.injuries.infection=Math.max(0,m.injuries.infection-2);}
else if(kind==='workshop'){const c=C.state(s),id=c.equipped.weapon;if(!id||!Number.isFinite(c.durability[id])||c.durability[id]>=100||!C.drop(s,'iron'))return false;c.durability[id]=Math.min(100,c.durability[id]+25);}
else if(kind==='garden'){item='food';if(!C.allowed(s,C.items[item])||!C.grant(s,item))return false;}
else if(kind==='archive'){s.xp+=25;m.rep+=1;}
else {if(m.needs.energy>=100&&I.data(s).stamina>=100)return false;if(!C.drop(s,'water'))return false;m.needs.energy=Math.min(100,m.needs.energy+20);I.data(s).stamina=Math.min(100,I.data(s).stamina+30);}
a.used[key(s)]={hour:m.hour,kind};s.level=1+Math.floor(s.xp/50);s.world.journal.push('Used '+f.label+' at '+I.room(s).name+'.');return true;}
function valid(s){const a=s.world.facilities,h=s.world.sim?.hour||0;if(a===undefined)return true;return !!a&&a.schema===1&&a.used&&typeof a.used==='object'&&!Array.isArray(a.used)&&Object.entries(a.used).every(([k,v])=>/^(?:[0-9]|1[0-9]|20):b8[01]$/.test(k)&&v&&Object.hasOwn(labels,v.kind)&&Number.isSafeInteger(v.hour)&&v.hour>=0&&v.hour<=h);}
const api={categories,labels,facility,blocked,state,available,service,valid,key};if(node)module.exports=api;else root.WorldFacilities=api;
})(globalThis);
