(function(root){'use strict';
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x),number=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(v)&&v>=min&&v<=max,integer=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max,counts=o=>object(o)&&Object.values(o).every(v=>integer(v)),strings=a=>Array.isArray(a)&&a.every(v=>typeof v==='string'),records=a=>Array.isArray(a)&&a.every(object),point=p=>object(p)&&number(p.x,-19,19)&&number(p.z,-19,19);
// Town saves retain the original strict bounds. Only verified expedition states
// can use the larger coordinate domain, and their live position must agree
// with the authoritative, seed-bound journey checkpoint.
function playerPosition(s){
 const w=s?.world;if(!w?.mapExpedition?.active)return !w?.expeditionInterior&&number(s?.x,-48,48)&&number(s?.z,-48,48);
 const E=typeof module!=='undefined'?require('./map-expedition.js'):root.WorldExpedition;
 const J=typeof module!=='undefined'?require('./map-journey.js'):root.WorldMapJourney;
 const q=w.mapJourney;
 if(!E?.active(s)||!J?.valid(q)||q.seed!==(w.seed|0))return false;
 const I=typeof module!=='undefined'?require('./expedition-interior.js'):root.WorldExpeditionInterior;
 if(I?.active(s))return I.valid(s);
 const p=J.current(q);
 return !!p&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&Math.abs(s.x-p.x)<.001&&Math.abs(s.z-p.z)<.001;
}
function valid(s){const T=typeof module!=='undefined'?require('./expedition-threats.js'):root.WorldExpeditionThreats;if(T&&!T.valid(s))return false;const A=typeof module!=='undefined'?require('./expedition-content.js'):root.WorldExpeditionContent;if(A&&!A.valid(s))return false;const w=s.world;if(!object(w)||!integer(w.chapter,0,9)||!integer(w.seed,0,4294967295)||!Array.isArray(w.visited)||!w.visited.every(z=>integer(z,0,20))||!counts(s.npc.inventory)||!records(s.npc.memory)||!playerPosition(s)||!integer(s.xp)||!integer(s.level,1)||!number(s.clock,0,24)||typeof s.dead!=='boolean'||s.hp===0&&!s.dead)return false;
if(!w.hidden.every(n=>object(n)&&typeof n.id==='string'&&typeof n.name==='string'&&integer(n.zone,0,20)&&counts(n.inventory||{})&&number(n.trust??0,-100,Number.MAX_SAFE_INTEGER)&&number(n.affection??0,-100,Number.MAX_SAFE_INTEGER)))return false;
if(new Set(w.hidden.map(n=>n.id)).size!==w.hidden.length)return false;
if(!object(s.regions)||!Object.keys(s.regions).every(k=>/^(?:[0-9]|1[0-9]|20)$/.test(k)))return false;
if(w.sim){const m=w.sim;if(!object(m)||!integer(m.hour)||!number(m.elapsed,0,40)||!object(m.needs)||!object(m.injuries)||!['energy','hygiene','nutrition','fitness'].every(k=>number(m.needs[k],0,100))||!number(m.needs.temperature,25,45)||!['bleed','fracture','infection','scar'].every(k=>number(m.injuries[k],0,100))||!number(m.money)||!number(m.bank)||!number(m.rep,-Number.MAX_SAFE_INTEGER)||!number(m.wanted)||!integer(m.jail)||!records(m.events)||!records(m.rumors)||!records(m.people)||m.people.length!==w.hidden.length||new Set(m.people.map(p=>p.id)).size!==m.people.length||!m.people.every(p=>w.hidden.some(n=>n.id===p.id)&&typeof p.alive==='boolean')||!['buildings','animals','businesses'].every(k=>records(m[k])&&[9,21].includes(m[k].length)))return false;}
if(w.catalog){const c=w.catalog,C=typeof module!=='undefined'?require('./catalog.js'):root.Catalog;if(!object(c)||c.spareWear!==undefined&&!C?.validWear(s,c.spareWear,s.inventory,1)||!object(c.equipped)||!object(c.durability)||!Object.values(c.durability).every(v=>number(v,0,100))||!number(c.ward)||!strings(c.learned)||!strings(c.claimed))return false;}
if(w.living){const l=w.living;if(!object(l)||l.schema!==1||!object(l.regions)||!(l.focus===null||integer(l.focus,0,20)))return false;for(const [k,r] of Object.entries(l.regions)){if(!/^(?:[0-9]|1[0-9]|20)$/.test(k)||!object(r)||!['available','active','ready','complete'].includes(r.stage)||!Array.isArray(r.seen)||r.seen.length!==2||!r.seen.every(v=>typeof v==='boolean')||!Array.isArray(r.sites)||r.sites.length!==2||!r.sites.every(point)||!point(r.person)||!number(r.trust,-100)||!counts(r.inventory)||!records(r.turns||[])||!(r.outcome===null||['community','reward'].includes(r.outcome)))return false;if(r.urgent!==undefined){const q=r.urgent;if(!object(q)||!['available','active','complete','failed'].includes(q.stage))return false;if(q.stage!=='available'){if(!integer(q.started)||!integer(q.deadline)||q.deadline!==q.started+8||!point(q.point)||q.started>(w.sim?.hour||0))return false;if(q.stage==='active'&&q.finished!==undefined||q.stage==='complete'&&(!integer(q.finished,q.started,q.deadline-1)||q.finished>(w.sim?.hour||0))||q.stage==='failed'&&(!integer(q.finished,q.deadline)||q.finished>(w.sim?.hour||0)))return false;}}if(r.seen[1]&&!r.seen[0]||['ready','complete'].includes(r.stage)&&!r.seen.every(Boolean)||r.stage==='complete'&&!r.outcome||r.stage!=='complete'&&r.outcome!==null)return false;}}
return true;}
const api={valid};if(typeof module!=='undefined')module.exports=api;else root.SaveAudit=api;
})(globalThis);