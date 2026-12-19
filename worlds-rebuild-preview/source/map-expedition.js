(function(root){'use strict';
const node=typeof module!=='undefined',J=node?require('./map-journey.js'):root.WorldMapJourney,M=node?require('./map-scenery.js'):root.WorldMapScenery;
const runtime=new WeakMap();
const interior=()=>node?require('./expedition-interior.js'):root.WorldExpeditionInterior;
const threats=()=>node?require('./expedition-threats.js'):root.WorldExpeditionThreats;
const local=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=48&&Math.abs(p.z)<=48;
const outside=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))>=96;
function active(s){return s?.world?.mapExpedition?.active===true&&valid(s);}
function valid(s){
 const e=s?.world?.mapExpedition;
 if(e==null)return !s?.world?.expeditionInterior;
 return e.active===true&&s.world.genre==='apocalypse'&&s.world.sandbox===true&&local(e.home)&&Number.isInteger(e.home.zone)&&e.home.zone===s.world.zone&&J.valid(s.world.mapJourney)&&outside(J.current(s.world.mapJourney))&&(!interior()||interior().valid(s));
}
function control(s){
 let c=runtime.get(s);
 if(!c){c=J.controller(s.world.mapJourney);runtime.set(s,c);}
 return c;
}
function begin(s,map){
 if(s?.world)M.configure?.(s.world.seed,s.world.mapRoadVersion??1);if(!s?.world||s.dead||s.world.genre!=='apocalypse'||s.world.sandbox!==true||!Number.isInteger(map)||map<0||map>2)return false;
 if(active(s)){
  if(root.WorldVehicles?.driver(s)||interior()?.active(s))return false;
  const c=control(s);if(c.map()===map)return true;
  const old=c.snapshot(),target=old.positions[map]&&outside(old.positions[map])?old.positions[map]:{x:map===1?288:192,z:map===1?288:192};
  threats()?.capture(s);if(!c.transfer(map,target))return false;
  threats()?.pause(s);s.world.mapJourney=c.snapshot();Object.assign(s,c.position());threats()?.sync(s,true);return true;
 }
 if(!local(s))return false;
 let q=J.decode(s.world.mapJourney,s.world.seed);
 if(!q)q=J.fresh(s.world.seed);
 const target=J.arrival(map,q.seed,outside(q.positions[map])?q.positions[map]:{x:map===1?288:192,z:map===1?288:192});
 if(!target||!outside(target))return false;
 q.map=map;q.positions[map]=target;
 s.world.mapExpedition={active:true,home:{x:s.x,z:s.z,zone:s.world.zone}};
 s.world.mapJourney=q;runtime.delete(s);Object.assign(s,target);threats()?.sync(s,true);return true;
}
function back(s){
 if(!active(s)||interior()?.active(s)||root.WorldVehicles?.driver(s))return false;
 s.world.mapJourney=control(s).snapshot();
 const home=s.world.mapExpedition.home;threats()?.restore(s);delete s.world.mapExpedition;runtime.delete(s);
 s.x=home.x;s.z=home.z;return true;
}
// The three streamed regions are adjoining world squares: desert -- country -- city.
 // Every crossing is a physical highway edge at z=0. No travel panel or fast-travel
 // action is needed; vehicle identities and explored records stay in their original files.
 const seam=4993;
 function highwayLinks(s){if(!active(s))return [];const map=s.world.mapJourney.map,order=[1,0,2],i=order.indexOf(map);return [-1,1].filter(dir=>order[i+dir]!==undefined).map(dir=>({map:order[i+dir],dir,x:dir*seam,z:0,distance:Math.hypot(dir*seam-s.x,s.z)}));}
 function roadDestination(s,x,z,dx){
 if(!active(s)||interior()?.active(s)||Math.abs(z)>2||!Number.isFinite(dx)||Math.abs(dx)<.01||Math.abs(s.z)>2.5)return null;
 const dir=Math.sign(dx),gate=highwayLinks(s).find(q=>q.dir===dir);
 if(!gate||x*dir<seam||s.x*dir<seam-2)return null;
 const point={x:-dir*(seam-4),z};return {map:gate.map,point,dir};
 }
 function crossRoad(s,d,carry){
 if(!d||interior()?.active(s)||!active(s)||root.WorldVehicles?.driver(s)&&!carry)return false;
 const gate=highwayLinks(s).find(q=>q.map===d.map&&q.dir===d.dir);if(!gate||Math.abs(s.x-gate.x)>2.1||Math.abs(s.z)>2.5)return false;
 const q=s.world.mapJourney,hit=M.collision(d.map,q.seed,16);if(hit.blocked(d.point,.40))return false;
 const c=control(s);threats()?.capture(s,true);if(!c.transfer(d.map,d.point))return false;
 threats()?.pause(s);s.world.mapJourney=c.snapshot();Object.assign(s,c.position());if(carry)carry(c.position(),d.map);threats()?.sync(s,true);root.WorldOverhaul?.discovery(s);return true;
 }
 function move(s,x,z,dt){
 if(!active(s))return false;
 if(interior()?.transition?.(s))return true;
 if(interior()?.active(s))return interior().move(s,x,z,dt);
 const d=roadDestination(s,s.x+x*Math.min(.15,dt)*4,s.z+z*Math.min(.15,dt)*4,x);if(d&&crossRoad(s,d))return true;
 const c=control(s),before=c.snapshot(),prior=c.position(),q=c.advance(x,z,dt,4,p=>root.WorldVehicles?.blocked(s,p.x,p.z)||root.Settlement?.blocked(s,p.x,p.z));
 if(!outside(q)){runtime.set(s,J.controller(before));Object.assign(s,prior);return true;}
 s.world.mapJourney=c.snapshot();Object.assign(s,q);return true;
}
function prepare(s){
 if(s?.world)M.configure?.(s.world.seed,s.world.mapRoadVersion??1);if(!active(s))return false;
 if(interior()?.active(s)){threats()?.pause(s);return interior().prepare(s);}
 const c=control(s);s.world.mapJourney=c.snapshot();Object.assign(s,c.position());threats()?.sync(s,true);return true;
}
function blocked(s,x,z){if(interior()?.active(s))return interior().blocked(s,x,z);if(!outside({x,z}))return true;const c=control(s);return c.blocked({x,z},.35)||root.Settlement?.blocked(s,x,z)===true;}
function relocate(s,p){if(!active(s)||interior()?.active(s)||!outside(p))return false;const c=control(s);if(!c.relocate(p))return false;s.world.mapJourney=c.snapshot();s.x=p.x;s.z=p.z;return true;}
function abandon(s){if(!s.world.mapExpedition?.active||!s.dead)return false;const e=s.world.mapExpedition;threats()?.restore(s);delete s.world.expeditionInterior;delete s.world.mapExpedition;if(s.world.survivalVehicles)delete s.world.survivalVehicles.seat;runtime.delete(s);s.x=e.home.x;s.z=e.home.z;return true;}
const api={highwayLinks,roadDestination,crossRoad,active,valid,begin,back,move,prepare,blocked,relocate,abandon};if(node)module.exports=api;else root.WorldExpedition=api;
})(globalThis);
