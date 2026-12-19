# Wilderness vehicles reuse the town driving, maintenance, cargo and towing simulation.
from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('map-journey.js','function advance(dx,dz,dt,speed=2){','function advance(dx,dz,dt,speed=2,extraBlocked=null){')
nf('map-journey.js','const next=collision.step(from,to,.35);','const next=collision.step(from,to,.35);if(extraBlocked?.(next))return from;')
nf('map-journey.js','return {advance,transfer,snapshot:','function relocate(p){if(!point(p))return false;const from=current(state);state.positions[state.map]=copy(p);state.distance+=Math.hypot(p.x-from.x,p.z-from.z);return true;}\n return {advance,relocate,transfer,snapshot:')
nf('map-expedition.js','if(active(s)){\n  if(interior()?.active(s))','if(active(s)){\n  if(root.WorldVehicles?.driver(s)||interior()?.active(s))')
nf('map-expedition.js','if(!active(s)||interior()?.active(s))return false;','if(!active(s)||interior()?.active(s)||root.WorldVehicles?.driver(s))return false;')
nf('map-expedition.js','q=c.advance(x,z,dt,4);','q=c.advance(x,z,dt,4,p=>root.WorldVehicles?.blocked(s,p.x,p.z));')
nf('map-expedition.js','const api={active,valid,begin,back,move,prepare,blocked};','function relocate(s,p){if(!active(s)||interior()?.active(s)||!outside(p))return false;const c=control(s);if(!c.relocate(p))return false;s.world.mapJourney=c.snapshot();s.x=p.x;s.z=p.z;return true;}\nconst api={active,valid,begin,back,move,prepare,blocked,relocate};')
nf('immersion.js','if(root.WorldExpedition?.move(s,x,z,dt))return;if(root.WorldVehicles?.drive(s,x,z,dt))return;','if(root.WorldVehicles?.drive(s,x,z,dt))return;if(root.WorldExpedition?.move(s,x,z,dt))return;')
nf('expedition-interior.js','if(!w?.mapExpedition?.active||active(s)||s.dead||!J.valid(q)','if(!w?.mapExpedition?.active||active(s)||s.dead||root.WorldVehicles?.driver(s)||!J.valid(q)')
nf('vehicles.js','const runtime=new WeakMap(),','const M=node?require("./map-scenery.js"):root.WorldMapScenery,W=node?require("./world-chunks.js"):root.WorldChunks,spatial=new WeakMap(),runtime=new WeakMap(),')
nf('vehicles.js','function safe(s){return enabled(s)&&!root.WorldExpedition?.active(s)&&','''const expedition=s=>!!s.world.mapExpedition?.active&&!!s.world.mapJourney;
const sameArea=(a,b)=>a.map===undefined?b.map===undefined&&a.zone===b.zone:a.map===b.map;
const here=(s,v)=>expedition(s)?v.map===s.world.mapJourney.map:v.map===undefined&&v.zone===s.world.zone;
function expSpatial(s){const q=s.world.mapJourney,k=q.map+':'+q.seed+':'+M.version(q.seed);let a=spatial.get(s);if(!a||a.key!==k){a={key:k,collision:M.collision(q.map,q.seed,64),cell:''};spatial.set(s,a);}return a;}
function position(s,p){if(expedition(s))return root.WorldExpedition?.relocate(s,p)===true;s.x=p.x;s.z=p.z;return true;}
function safe(s){return enabled(s)&&!s.world.expeditionInterior&&''')
nf('vehicles.js','const L=I.layout(s);if(!Number.isFinite(x)||!Number.isFinite(z))return false;','''if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(expedition(s)){if(Math.max(Math.abs(x),Math.abs(z))<98||Math.max(Math.abs(x),Math.abs(z))>4997)return false;const a=expSpatial(s),w=ignore?.type==='tank'?1:.77,d=ignore?.type==='tank'?1.8:1.55;for(const dx of [-w,0,w])for(const dz of [-d,0,d]){const p={x:x+Math.cos(yaw)*dx+Math.sin(yaw)*dz,z:z-Math.sin(yaw)*dx+Math.cos(yaw)*dz};if(a.collision.blocked(p,.18))return false;}return !Object.values(state(s).cars).some(v=>v!==ignore&&v!==other&&here(s,v)&&Math.hypot(v.x-x,v.z-z)<3.3);}
 const L=I.layout(s);''')
nf('vehicles.js','v.zone===s.world.zone&&Math.hypot(v.x-x,v.z-z)<3.2','here(s,v)&&Math.hypot(v.x-x,v.z-z)<3.2')
nf('vehicles.js','function local(s){if(!enabled(s)||root.WorldExpedition?.active(s))return [];','''function expeditionCars(s){
 if(s.world.expeditionInterior||s.dead)return [];const q=s.world.mapJourney,map=q.map,seed=q.seed,sz=W.SIZE,a=state(s),c=expSpatial(s),i=Math.floor(s.x/sz),j=Math.floor(s.z/sz),token=i+':'+j;
 if(c.cell!==token){c.cell=token;for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
   const cell=M.generate(map,x,z,seed),sites=cell.buildings,kinds=sites.map(b=>b.kind),military=sites.find(b=>b.kind==='military'),farm=sites.find(b=>b.kind==='home'&&['farm','village'].includes(cell.theme)),nonce=W.hash(x,z,seed+6719);
   if(!military&&!sites.some(b=>b.landmark)&&(!sites.length||nonce<.70||map===0&&!farm&&nonce<.93))continue;
   const count=military?2:1;for(let n=0;n<count;n++){const id='e:'+map+':'+x+':'+z+':'+n;if(a.cars[id]||Object.keys(a.cars).length>=1450)continue;
    const b=military||farm||sites[0],type=military?n?'tank':'militaryTruck':farm?nonce<.83?'tractor':'truck':kinds.includes('industrial')||kinds.includes('mail')?'boxTruck':map===2?nonce<.5?'car':'van':nonce<.68?'truck':'car';
    const v={id,map,zone:s.world.zone,type,x:0,z:0,yaw:0,key:false,locked:true,searched:false,fuel:4+Math.floor(nonce*9),engine:40+Math.floor(nonce*36),battery:20+Math.floor(nonce*40),tires:52,brakes:65,body:60,cargo:{}};
    if(type==='tank')Object.assign(v,{engine:5,battery:0,tires:10,brakes:12,body:20,fuel:0});
    const offsets=[{x:b.x+b.w/2+2.9,z:b.z},{x:b.x-b.w/2-2.9,z:b.z},{x:b.x+b.w/2+3.2,z:b.z-b.d/2-2.5},{x:b.x-b.w/2-3.2,z:b.z-b.d/2-2.5},{x:b.x+2.7,z:b.z-b.d/2-3.8},{x:b.x-2.7,z:b.z-b.d/2-3.8},{x:b.x+b.w/2+5.5,z:b.z},{x:b.x-b.w/2-5.5,z:b.z}];
    // Large restricted compounds have a yard; park vehicles by their sides, never at the door.
    const p=offsets.find(p=>clear(s,p.x,p.z,0,v)&&Math.hypot(p.x-s.x,p.z-s.z)>2.3);if(p){Object.assign(v,p);a.cars[id]=v;}
   }
  }}
 return Object.values(a.cars).filter(v=>here(s,v)&&Math.hypot(v.x-s.x,v.z-s.z)<72);
}
function blocked(s,x,z){if(!expedition(s)||s.world.expeditionInterior)return false;return expeditionCars(s).some(v=>{const dx=x-v.x,dz=z-v.z,a=Math.cos(v.yaw)*dx-Math.sin(v.yaw)*dz,b=Math.sin(v.yaw)*dx+Math.cos(v.yaw)*dz;return Math.abs(a)<(v.type==='tank'?1.35:1.08)&&Math.abs(b)<(v.type==='tank'?2.15:1.86);});}
function local(s){if(!enabled(s))return [];if(expedition(s))return expeditionCars(s);''')
nf('vehicles.js','return Object.values(a.cars).filter(v=>v.zone===zone);','return Object.values(a.cars).filter(v=>v.map===undefined&&v.zone===zone);')
nf('vehicles.js','v.zone===s.world.zone&&G.dist(s,v)<=3','here(s,v)&&G.dist(s,v)<=3')
nf('vehicles.js','function driver(s){const a=runtime.get(s);if(!a)return null;','''function driver(s){let a=runtime.get(s);const store=s.world.survivalVehicles;if(!a&&expedition(s)&&store?.seat){const v=store.cars[store.seat];if(v&&here(s,v)&&Math.hypot(v.x-s.x,v.z-s.z)<.001&&!s.dead){a={id:v.id,speed:0,running:false,noise:0};runtime.set(s,a);}}if(!a)return null;''')
nf('vehicles.js','!v||v.zone!==s.world.zone','!v||!here(s,v)')
nf('vehicles.js','if(!a.crossing)runtime.delete(s);return null;','if(!a.crossing){runtime.delete(s);if(store?.seat&&s.dead)delete store.seat;}return null;')
nf('vehicles.js','s.x=v.x;s.z=v.z;root.WorldMovement?.setSprint(s,false,\'vehicle\');','if(!position(s,v)){runtime.delete(s);return false;}if(expedition(s))state(s).seat=v.id;root.WorldMovement?.setSprint(s,false,\'vehicle\');')
nf('vehicles.js','q&&q.zone===v.zone&&q!==v','q&&sameArea(q,v)&&q!==v')
nf('vehicles.js','q===d.v||q.zone!==d.v.zone','q===d.v||!sameArea(q,d.v)')
nf('vehicles.js','const p={x:v.x+Math.cos(v.yaw)*1.6,z:v.z-Math.sin(v.yaw)*1.6},q=root.WorldAccess?.point(s,p)||p;','''if(expedition(s)){const c=expSpatial(s),p=[1,-1].map(n=>({x:v.x+Math.cos(v.yaw)*n*1.8,z:v.z-Math.sin(v.yaw)*n*1.8})).find(p=>!c.collision.blocked(p,.35)&&!blocked(s,p.x,p.z));if(!p||!position(s,p))return false;runtime.delete(s);delete state(s).seat;return true;}
 const p={x:v.x+Math.cos(v.yaw)*1.6,z:v.z-Math.sin(v.yaw)*1.6},q=root.WorldAccess?.point(s,p)||p;''')
nf('vehicles.js','s.x=v.x;s.z=v.z;v.fuel=','position(s,v);v.fuel=')
nf('vehicles.js','Object.keys(a.cars).length>42','Object.keys(a.cars).length>1500')
nf('vehicles.js','q===v||q.zone!==v.zone','q===v||!sameArea(q,v)')
nf('vehicles.js','const targets=new Set();','''if(a.seat!==undefined){const v=a.cars[a.seat];if(!expedition(s)||s.world.expeditionInterior||!v||v.map!==s.world.mapJourney.map||Math.hypot(v.x-s.x,v.z-s.z)>.001)return false;}
const targets=new Set();''')
nf('vehicles.js','/^(?:[0-9]|1[0-9]|20):[01]$/.test(id)&&v.id===id','(v.map===undefined?/^(?:[0-9]|1[0-9]|20):[01]$/.test(id):s.world.genre==="apocalypse"&&Number.isInteger(v.map)&&v.map>=0&&v.map<=2&&/^e:[0-2]:-?\\d{1,3}:-?\\d{1,3}:[01]$/.test(id)&&Number(id.split(":")[1])===v.map)&&v.id===id')
nf('vehicles.js','Math.abs(v.x)<=48&&Math.abs(v.z)<=48','Math.abs(v.x)<=(v.map===undefined?48:4997)&&Math.abs(v.z)<=(v.map===undefined?48:4997)&&(v.map===undefined||Math.max(Math.abs(v.x),Math.abs(v.z))>=96)')
nf('vehicles.js','function routeOptions(s,neighbors,canTravel){const d=driver(s);','function routeOptions(s,neighbors,canTravel){if(expedition(s))return [];const d=driver(s);')
nf('vehicles.js','const api={towed,','const api={blocked,towed,')
nf('map-expedition-ui.js',"else toast('Exit the building before returning to town.');","else toast('Exit the building or park the vehicle before returning to town.');")
nf('expedition-content-ui.js','if(paused||s.dead)return;\n  if(I.active(s)){','if(paused||s.dead)return;\n  if(window.WorldVehicles?.driver(s)){window.NFVehicleInspection?.();return;}\n  if(I.active(s)){')
# Building doors retain precedence when in interaction range, so a car cannot obstruct entry.
nf('expedition-content-ui.js','if(!site){toast(\'Approach a building entrance or a wreck.\');return;}','if((!site||site.kind!=="building")&&window.WorldVehicles?.local(s).some(v=>window.WorldVehicles.near(s,v))){window.NFVehicleInspection?.();return;}\n  if(!site){toast(\'Approach a building entrance or vehicle.\');return;}')
nf('vehicles-ui.js',"para(p,'Stop near a marked regional exit with the engine running to travel by vehicle.');","if(!WorldExpedition.active(s))para(p,'Stop near a marked regional exit with the engine running to travel by vehicle.');")
# Attach real 3D car and cable models to the wilderness terrain elevation field.
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();a='function survivalVehicleModels(st,open,L){const V=window.WorldVehicles;if(!V)return;';b=a+'const surface=(x,z)=>window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z):window.WorldTerrain.sample(L,x,z);';assert a in s;s=s.replace(a,b,1)
start=s.index('function survivalVehicleModels(');end=s.index('function fabricDetail(',start)
v=s[start:end]
for name in ['v','link','q']:v=v.replace('window.WorldTerrain.sample(L,'+name+'.x,'+name+'.z)','surface('+name+'.x,'+name+'.z)')
s=s[:start]+v+s[end:];p.write_text(s)
shutil.copyfile(src/'expedition-vehicles.test.cjs',Path('project/tests/expedition-vehicles.test.cjs'))
# Defeat must return to the town refuge without losing the park location.
nf('map-expedition.js','const api={active,valid,begin,back,move,prepare,blocked,relocate};','function abandon(s){if(!s.world.mapExpedition?.active||!s.dead)return false;const e=s.world.mapExpedition;threats()?.restore(s);delete s.world.expeditionInterior;delete s.world.mapExpedition;if(s.world.survivalVehicles)delete s.world.survivalVehicles.seat;runtime.delete(s);s.x=e.home.x;s.z=e.home.z;return true;}\nconst api={active,valid,begin,back,move,prepare,blocked,relocate,abandon};')
nf('death-recovery.js','root.WorldDepths?.abandon(s);','root.WorldDepths?.abandon(s);if(s.world.mapExpedition?.active&&!root.WorldExpedition?.abandon(s))return false;')
nf('vehicles.js','e.hp=Math.max(1,e.hp-force);','e.hp=Math.max(0,e.hp-force);')
