(function(root){'use strict';
const node=typeof module!=='undefined',S=node?require('./simulation.js'):root.Simulation,E=node?require('./map-expedition.js'):root.WorldExpedition;
const memory=new WeakMap(),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),finite=n=>Number.isFinite(n);
function selected(s){if(s.dead||s.world.genre!=='apocalypse'||!E.active(s))return null;const id=S.init(s.world).companion,n=s.world.hidden.find(n=>n.id===id&&n.found),p=n&&S.person(s.world,id);return n&&p?.alive&&s.world.npcLife?.people?.[id]?.hp!==0?n:null;}
function context(s){const q=s.world.expeditionInterior;return 'map:'+s.world.mapJourney.map+(q?':'+q.id+':'+(q.floor??0):':out');}
function clear(s,p){return finite(p.x)&&finite(p.z)&&!E.blocked(s,p.x,p.z)&&!root.WorldVehicles?.blocked(s,p.x,p.z);}
function line(s,a,b){const n=Math.ceil(d(a,b)/.28);for(let i=1;i<=n;i++){const t=i/n;if(!clear(s,{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}))return false;}return true;}
function point(s){for(const r of [1.65,1.1,.7])for(let i=0;i<16;i++){const a=i*Math.PI/8,p={x:s.x+Math.sin(a)*r,z:s.z+Math.cos(a)*r};if(clear(s,p)&&line(s,s,p))return p;}return clear(s,s)?{x:s.x,z:s.z}:null;}
function state(s){return s.world.escort??={schema:1,people:{}};}
function get(s){const n=selected(s);if(!n)return null;const k=context(s),all=state(s).people;let a=all[n.id];if(!a||a.context!==k||!clear(s,a)){const p=point(s);if(!p)return null;a=all[n.id]={context:k,...p,heading:0,moving:false};memory.delete(s);}return {n,a};}
function rt(s,p){let m=memory.get(s);if(!m||m.key!==p.a.context||m.id!==p.n.id){m={key:p.a.context,id:p.n.id,trail:[],last:null,route:[],routeAt:0,clock:0};memory.set(s,m);}return m;}
function route(s,origin,target){
 const spacing=.65,rad=13,n=Math.ceil(rad/spacing),start={i:0,j:0},key=(i,j)=>i+':'+j,at=(i,j)=>({x:origin.x+i*spacing,z:origin.z+j*spacing}),seen=new Set(['0:0']),queue=[{...start,path:[]}];let best=null,score=d(origin,target);
 for(let t=0;t<queue.length&&t<420;t++){const p=queue[t],world=at(p.i,p.j),cost=d(world,target);if(cost<score){score=cost;best=p;}if(cost<.85&&line(s,world,target)){best=p;break;}for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=p.i+i,b=p.j+j,k=key(a,b),pos=at(a,b);if(Math.abs(a)>n||Math.abs(b)>n||seen.has(k)||!clear(s,pos)||!line(s,world,pos))continue;seen.add(k);queue.push({i:a,j:b,path:[...p.path,pos]});}}
 return best?.path||[];
}
function tick(s,dt){const p=get(s);if(!p||!finite(dt)||dt<=0)return;const a=p.a,m=rt(s,p);m.clock+=Math.min(.15,dt);a.moving=false;if(!m.last||d(s,m.last)>.55){m.last={x:s.x,z:s.z};m.trail.push(m.last);if(m.trail.length>70)m.trail.shift();}
 // Transfer into a vehicle represents boarding; the companion moves with it and
 // is not rendered outside while the vehicle is driven.
 if(root.WorldVehicles?.driver(s)){const q=point(s);if(q)Object.assign(a,q);m.trail=[];m.route=[];return;}
 const dist=d(a,s);if(dist<=1.75&&line(s,a,s)){m.route=[];return;}
 let target=null;for(let i=m.trail.length-1;i>=0;i--){const t=m.trail[i];if(d(s,t)<1.55||d(a,t)<.35||d(a,t)>16||!line(s,a,t))continue;target=t;break;}
 if(!target&&line(s,a,s))target=s;
 if(!target){if(!m.route.length&&m.clock>=m.routeAt){m.routeAt=m.clock+1;const nearest=m.trail.filter(t=>d(t,s)>1.45).sort((x,y)=>d(a,x)-d(a,y))[0]||s;m.route=route(s,a,nearest);}while(m.route.length&&d(a,m.route[0])<.24)m.route.shift();target=m.route[0];}
 if(!target)return;
 const speed=(dist>6?3.65:dist>3?2.65:1.75)*(S.init(s.world).stealth.active?.75:1),len=Math.min(speed*Math.min(.15,dt),d(a,target),target===s?Math.max(0,dist-1.7):99),h=Math.atan2(target.x-a.x,target.z-a.z);
 if(len<.005)return;
 for(const off of [0,.38,-.38,.8,-.8,1.3,-1.3]){const q={x:a.x+Math.sin(h+off)*len,z:a.z+Math.cos(h+off)*len};if(!clear(s,q)||!line(s,a,q))continue;Object.assign(a,q,{heading:h+off,moving:true});return;}
 m.route=[];m.routeAt=0;
}
function followers(s){if(root.WorldVehicles?.driver(s))return [];const p=get(s);return p?[{id:p.n.id,name:p.n.name,x:p.a.x,z:p.a.z,heading:p.a.heading,moving:p.a.moving}]:[];}
function near(s,id){return followers(s).some(p=>p.id===id&&d(s,p)<=2.8&&line(s,p,s));}
function valid(s){const a=s.world.escort;if(!a)return true;return s.world.genre==='apocalypse'&&a.schema===1&&a.people&&typeof a.people==='object'&&!Array.isArray(a.people)&&Object.entries(a.people).every(([id,p])=>s.world.hidden.some(n=>n.id===id)&&p&&/^map:[0-2]:(?:out|map[0-2]_-?[0-9]+_-?[0-9]+(?:_(?:[sl][0-9]+|[0-9]+))?:-?[0-9]+)$/.test(p.context)&&finite(p.x)&&finite(p.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))>=96&&Math.max(Math.abs(p.x),Math.abs(p.z))<=5000&&finite(p.heading)&&Math.abs(p.heading)<=4*Math.PI&&typeof p.moving==='boolean');}
const api={selected,followers,near,line,tick,valid};if(node)module.exports=api;else root.WorldEscort=api;
})(globalThis);
