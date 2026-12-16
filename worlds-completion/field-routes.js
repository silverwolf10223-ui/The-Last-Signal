(function(root){'use strict';
const node=typeof module!=='undefined',G=node?require('./game.js'):root.Game,C=node?require('./catalog.js'):root.Catalog,I=node?require('./immersion.js'):root.Immersion,S=node?require('./simulation.js'):root.Simulation;
const plans={
hospital:['Emergency triage route','Discarded medical supplies','Triage assembly point','cloth','bandage','medical'],
town:['Abandoned city evacuation route','Abandoned delivery point','Evacuation sign','cloth','ration','urban'],
downtown:['City service route','Municipal utility marker','Service access point','wire','iron','urban'],
fort:['Abandoned guard patrol','Guard watchpoint','Supply perimeter','iron','ration','military'],
bunker:['Emergency perimeter','Emergency vent access','Fallback observation post','cloth','bandage','military'],
ridge:['Mountain lookout trail','Trail cairn','Highland signal point','stone','ration','mountain'],
hill:['Hilltop trail','Trail cairn','Hilltop observation point','stone','water','mountain'],
snow:['Highland shelter trail','Snow trail marker','Cold-weather cache','cloth','ration','mountain'],
forest:['Forest ranger route','Ranger trail marker','Forest supply point','wood','food','forest'],
grove:['Grove conservation route','Ancient tree marker','Herbalist clearing','herb','water','forest'],
river:['River survey','Flood level gauge','Riverside observation post','wood','water','water'],
wetland:['Marsh field survey','Wetland depth marker','Raised observation post','wood','water','water'],
flood:['Flood response route','Flood warning sign','Dry relief point','cloth','water','water'],
dam:['Waterworks inspection','Pressure gauge marker','Maintenance point','iron','water','industrial'],
industrial:['Factory service route','Maintenance inspection point','Service yard','iron','toolkit','industrial'],
station:['Railway inspection','Signal marker','Maintenance point','wire','iron','industrial'],
farm:['Abandoned farm survey','Field boundary','Farm supply point','wood','food','farm'],
harbor:['Harbor supply route','Dockside marker','Raised cargo point','iron','ration','water']};
const safe=s=>!s.dead&&!I.room(s)&&!S.init(s.world).jail&&!s.enemies.some(e=>e.hp>0&&G.dist(s,e)<4);
function plan(s){return plans[I.layout(s).theme]||null;}
function record(s){return s.world.fieldRoutes?.[s.world.zone]||null;}
function point(s,p){return root.WorldAccess?.point(s,p)||p;}
function start(s){const q=plan(s);if(!q||!safe(s)||record(s))return false;const a=point(s,{x:-11,z:8}),b=point(s,{x:-13,z:-12});if(G.dist(a,b)<5)return false;(s.world.fieldRoutes??={})[s.world.zone]={stage:0,points:[a,b],hour:S.init(s.world).hour};return true;}
function target(s){const a=record(s);return a&&a.stage<2?a.points[a.stage]:null;}
function material(s){const q=plan(s);return q&&C.allowed(s,C.items[q[3]])?q[3]:'cloth';}
function reward(s){const q=plan(s);return q&&C.allowed(s,C.items[q[4]])?q[4]:'ration';}
function inspect(s,choice){const a=record(s),p=target(s),q=plan(s);if(!a||!q||!p||!safe(s)||G.dist(s,p)>2.5)return false;if(a.stage===0){if(choice!=='survey')return false;a.stage=1;s.world.journal.push('Surveyed '+q[1]+'.');return true;}if(choice!=='repair'&&choice!=='document')return false;const item=reward(s);if(choice==='repair'){if(!C.allowed(s,C.items[material(s)])||!(s.inventory[material(s)]>0))return false;if(!C.drop(s,material(s)))return false;}if(!C.grant(s,item)){if(choice==='repair')C.grant(s,material(s));return false;}a.stage=2;a.choice=choice;a.finished=S.init(s.world).hour;S.init(s.world).rep+=choice==='repair'?4:1;s.xp+=choice==='repair'?45:25;s.level=1+Math.floor(s.xp/50);s.world.journal.push('Finished '+q[0]+': '+choice+'.');return true;}
function valid(s){const a=s.world.fieldRoutes;if(a===undefined)return true;const h=s.world.sim?.hour||0,pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=18&&Math.abs(p.z)<=18;return !!a&&typeof a==='object'&&!Array.isArray(a)&&Object.entries(a).every(([z,v])=>/^(?:[0-9]|1[0-9]|20)$/.test(z)&&v&&[0,1,2].includes(v.stage)&&Array.isArray(v.points)&&v.points.length===2&&v.points.every(pt)&&G.dist(...v.points)>=5&&Number.isSafeInteger(v.hour)&&v.hour>=0&&v.hour<=h&&(v.stage===2?['repair','document'].includes(v.choice)&&Number.isSafeInteger(v.finished)&&v.finished>=v.hour&&v.finished<=h:v.choice===undefined&&v.finished===undefined));}
const api={plans,plan,record,start,target,material,reward,inspect,valid};if(node)module.exports=api;else root.WorldFieldRoutes=api;
})(globalThis);