# Construction, secure rest and organized storage in the procedural wilderness.
from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('settlement.js','function state(s){','const expedition=s=>!!s.world.mapExpedition?.active&&!!s.world.mapJourney,regionId=s=>expedition(s)?"e:"+s.world.mapJourney.map:s.world.zone,remoteKinds=new Set(["fence","gate","garden","pen","bench"]);\nfunction state(s){')
nf('settlement.js','function region(s,zone=s.world.zone)','function region(s,zone=regionId(s))')
nf('settlement.js','regions?.[s.world.zone]','regions?.[regionId(s)]')
nf('settlement.js','function blocked(s,x,z){const room=I.room(s);','function blocked(s,x,z){if(expedition(s)&&s.world.expeditionInterior)return false;const room=I.room(s);')
nf('settlement.js','function safe(s){return !s.dead&&','function safe(s){return !s.dead&&(!expedition(s)||!s.world.expeditionInterior&&!root.WorldVehicles?.driver(s))&&')
nf('settlement.js','const room=I.room(s);if(room&&(!room.owned','if(expedition(s)&&(!remoteKinds.has(kind)||s.world.expeditionInterior))return null;const room=I.room(s);if(room&&(!room.owned')
nf('settlement.js','function canPlace(s,p){if(!p||!safe(s)||!defs[p.kind]||parts(s).length>=28','''function remotePlacement(s,p){
 if(!p||!safe(s)||!remoteKinds.has(p.kind)||p.room||parts(s).length>=180||Math.max(Math.abs(p.x),Math.abs(p.z))<99||Math.abs(p.x)+p.w/2>4997||Math.abs(p.z)+p.d/2>4997||inside(p,s.x,s.z,.45)||parts(s).some(q=>overlap(p,q,.22)))return false;
 const E=root.WorldExpedition,M=root.WorldMapScenery,W=root.WorldChunks,q=s.world.mapJourney;if(!E||!M||!W)return false;
 if((s.enemies||[]).some(e=>!e.looted&&inside(p,e.x,e.z,.75)))return false;
 for(const dx of [-p.w/2,0,p.w/2])for(const dz of [-p.d/2,0,p.d/2])if(E.blocked(s,p.x+dx,p.z+dz)||root.WorldVehicles?.blocked(s,p.x+dx,p.z+dz))return false;
 for(let i=Math.floor((p.x-p.w/2-3)/W.SIZE);i<=Math.floor((p.x+p.w/2+3)/W.SIZE);i++)for(let j=Math.floor((p.z-p.d/2-3)/W.SIZE);j<=Math.floor((p.z+p.d/2+3)/W.SIZE);j++)if(M.generate(q.map,i,j,q.seed).buildings.some(b=>overlap(p,b,.45)||inside(p,b.door.x,b.door.z,1.05)))return false;
 return true;
}
function canPlace(s,p){if(expedition(s))return remotePlacement(s,p);if(!p||!safe(s)||!defs[p.kind]||parts(s).length>=28''')
nf('settlement.js','function recruit(s,id,job){if(!safe(s)','function recruit(s,id,job){if(expedition(s)||!safe(s)')
nf('settlement.js','function supply(s,id,deposit){const r=region(s);if(!safe(s)','function supply(s,id,deposit){if(expedition(s))return false;const r=region(s);if(!safe(s)')
nf('settlement.js','function barrierTarget(s,f,reach){if(s.dead||I.room(s)','function barrierTarget(s,f,reach){if(s.dead||s.world.expeditionInterior||I.room(s)')
nf('settlement.js','/^(?:[0-9]|1[0-9]|20)$/.test(z)&&r&&Array.isArray(r.parts)&&r.parts.length<=28','(/^(?:[0-9]|1[0-9]|20)$/.test(z)||s.world.genre==="apocalypse"&&/^e:[0-2]$/.test(z))&&r&&Array.isArray(r.parts)&&r.parts.length<=(z.startsWith("e:")?180:28)')
nf('settlement.js','r.workers&&Object.entries(r.workers).every','r.workers&&(!z.startsWith("e:")||Object.keys(r.workers).length===0)&&Object.entries(r.workers).every')
nf('settlement.js','Math.abs(p.x)<=18&&Math.abs(p.z)<=18&&','(z.startsWith("e:")?remoteKinds.has(p.kind)&&!p.room&&Math.max(Math.abs(p.x),Math.abs(p.z))>=96&&Math.abs(p.x)<=4997&&Math.abs(p.z)<=4997:Math.abs(p.x)<=18&&Math.abs(p.z)<=18)&&')
nf('settlement.js','const api={animalAction,','function remoteBarrier(s,x,z){if(!expedition(s)||s.world.expeditionInterior)return null;return parts(s).find(p=>["fence","gate"].includes(p.kind)&&!(p.kind==="gate"&&p.open)&&inside(p,x,z,.35))||null;}\nconst api={remoteBarrier,animalAction,')
nf('map-expedition.js','p=>root.WorldVehicles?.blocked(s,p.x,p.z)','p=>root.WorldVehicles?.blocked(s,p.x,p.z)||root.Settlement?.blocked(s,p.x,p.z)')
nf('map-expedition.js','return c.blocked({x,z},.35);','return c.blocked({x,z},.35)||root.Settlement?.blocked(s,x,z)===true;')
nf('vehicles.js','if(a.collision.blocked(p,.18))return false;','if(a.collision.blocked(p,.18)||root.Settlement?.blocked(s,p.x,p.z))return false;')
nf('expedition-threats.js','const h=Math.atan2(dx,dz),step=Math.min(.26,len,d-stop);','const h=Math.atan2(dx,dz),step=Math.min(.26,len,d-stop);const impact=root.Settlement?.remoteBarrier(s,e.x+Math.sin(h)*step,e.z+Math.cos(h)*step);if(impact){e.nfBarrierWork=(e.nfBarrierWork||0)+len;if(e.nfBarrierWork>=1.2){e.nfBarrierWork=0;root.Settlement.damageBarrier(s,impact,e.nfKind==="armored"?10:6);}return false;}')
nf('expedition-threats.js','if(Math.hypot(q.x-e.homeX,q.z-e.homeZ)>32||c.blocked(q,.35))continue;','if(Math.hypot(q.x-e.homeX,q.z-e.homeZ)>32||c.blocked(q,.35)||root.Settlement?.blocked(s,q.x,q.z))continue;')
nf('expedition-threats.js','Object.assign(e,q);return true;\n }\n return false;\n}\nfunction los','''Object.assign(e,q);e.nfBarrierWork=0;return true;
 }
 // An infected caught against a closed obstacle can damage the actual saved wall.
 const forward={x:e.x+Math.sin(h)*step,z:e.z+Math.cos(h)*step},barrier=root.Settlement?.remoteBarrier(s,forward.x,forward.z);
 if(barrier){e.nfBarrierWork=(e.nfBarrierWork||0)+len;if(e.nfBarrierWork>=1.2){e.nfBarrierWork=0;root.Settlement.damageBarrier(s,barrier,e.nfKind==='armored'?10:6);}}
 return false;
}
function los''')
nf('expedition-threats.js','if(c.blocked({x:s.x+(e.x-s.x)*k,z:s.z+(e.z-s.z)*k},.05))return false;','const x=s.x+(e.x-s.x)*k,z=s.z+(e.z-s.z)*k;if(c.blocked({x,z},.05)||root.Settlement?.remoteBarrier(s,x,z))return false;')
# The same settlement panel is used, without inappropriate town-only jobs or permanent remote houses.
nf('settlement-ui.js',"r=T.region(s),room=Immersion.room(s);","r=T.region(s),room=Immersion.room(s),remote=WorldExpedition.active(s);")
nf('settlement-ui.js',"if(room&&!['bed'","if(remote&&!['fence','gate','garden','pen','bench'].includes(k))continue;if(room&&!['bed'")
nf('settlement-ui.js','for(const q of r.parts){para(p,','for(const q of r.parts.filter(q=>!remote||Game.dist(s,q)<36)){para(p,')
nf('settlement-ui.js',"sectionTitle(p,'Settlement jobs');","if(!remote){sectionTitle(p,'Settlement jobs');")
nf('settlement-ui.js','if(room?.owned){sectionTitle','}if(room?.owned){sectionTitle')
nf('expedition-content-ui.js','const corpse=window.WorldExpeditionThreats?.loot(s);','const structure=window.Settlement?.parts(s).find(q=>!q.room&&["gate","garden","bench","pen"].includes(q.kind)&&Game.dist(s,q)<1.85);if(structure&&!A.near(s)){if(structure.kind==="gate"){if(Settlement.toggle(s,structure.id))saveMessage(structure.open?"Gate opened.":"Gate closed.");else toast("Gate is obstructed.");}else window.NFConstruction?.();return;}\n  const corpse=window.WorldExpeditionThreats?.loot(s);')
# The existing 3D models are lifted to real terrain height rather than the local town plane.
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();a=s.index('if(window.Settlement){for(const p of window.Settlement.parts(state))');b=s.index('if(!open&&window.Foraging)',a);block=s[a:b]
block=block.replace('const x=p.x,z=p.z;','const x=p.x,z=p.z;const parent=window.WorldExpedition?.active(state)?new T.Group():world;if(parent!==world){parent.position.y=window.WorldMapScenery.surface(state.world.mapJourney.map,state.world.mapJourney.seed,x,z);world.add(parent);}')
block=block.replace('box(world,','box(parent,').replace('shape(world,','shape(parent,')
block=block.replace('if(window.Settlement){for','status.remoteStructures=0;if(window.Settlement){for',1).replace('world.add(parent);}','world.add(parent);status.remoteStructures++;}',1)
s=s[:a]+block+s[b:];p.write_text(s)
# Rest in an actual bed in any searchable wilderness room.
nf('survival.js','const b=I.room(s),camp=nearCamp(s),m=S.init(s.world);if(!safe(s)||!(b?.kind===\'home\'||camp)','const regional=root.WorldExpeditionInterior?.current(s),b=I.room(s)||regional?.building,camp=regional?null:nearCamp(s),m=S.init(s.world);if(!safe(s)||!(regional?root.WorldExpeditionInterior.nearBed(s):b?.kind===\'home\'||camp)')
nf('world-overhaul.js','a.awake=Math.max(0,a.awake-h*3);','a.awake=h>=6?0:Math.max(0,a.awake-h*3);')
# Storage belongs to a stable searched prop ID rather than player inventory or a floor.
p=r/'expedition-interior.js';s=p.read_text();a='function current(s){';assert a in s;s=s.replace(a,(src/'remote-storage.inc.js').read_text()+'\n'+a,1);s=s.replace('const api={furnitureKey,','const api={nearBed,storageTarget,stored,storageMove,validStorage,furnitureKey,',1)
a='if(q.searchId&&!content()?.searched(s,q.searchId))return false;';assert a in s;s=s.replace(a,a+'if(q.searchId&&Object.values(s.world.expeditionStorage?.[q.searchId]||{}).some(n=>n>0))return false;',1);p.write_text(s)
nf('expansion.js',"throw Error('Invalid wilderness furniture arrangement.');","throw Error('Invalid wilderness furniture arrangement.');if(root.WorldExpeditionInterior&&!root.WorldExpeditionInterior.validStorage(x))throw Error('Invalid wilderness container storage.');")
nf('world-overhaul-ui.js',"if(WorldExpeditionInterior.active(s))p.append(btn('Furniture',furniture));","if(WorldExpeditionInterior.active(s)){p.append(btn('Furniture and storage',furniture));if(WorldExpeditionInterior.nearBed(s)){action(p,'Sleep 2 hours',()=>Survival.rest(s,2),shelter);action(p,'Sleep 6 hours',()=>Survival.rest(s,6),shelter);}}")
nf('world-overhaul-ui.js',"p.append(btn('Shelter utilities',shelter),btn('Resume',closePanel));\n}","""const store=I.storageTarget(s);if(store){
 sectionTitle(p,store.label+' storage');const items=I.stored(s,store.id),used=Object.values(items).reduce((a,n)=>a+n,0);para(p,used+' / '+store.capacity+' items stored');
 for(const [id,n] of Object.entries(items))action(p,'Take '+Catalog.items[id].name+' ('+n+')',()=>I.storageMove(s,store.id,id,false),furniture);
 const select=document.createElement('select');select.setAttribute('aria-label','Item to store');for(const [id,n] of Object.entries(s.inventory))if(n>0&&Catalog.items[id]&&Catalog.allowed(s,Catalog.items[id])){const opt=document.createElement('option');opt.value=id;opt.textContent=Catalog.items[id].name+' ('+n+')';select.append(opt);}
 p.append(select);action(p,'Store one item',()=>I.storageMove(s,store.id,select.value,true),furniture);
 }
 p.append(btn('Shelter utilities',shelter),btn('Resume',closePanel));
}""")
nf('world-overhaul-ui.js','!WorldExpeditionInterior.nearFurniture(s).length;','!WorldExpeditionInterior.nearFurniture(s).length&&!WorldExpeditionInterior.storageTarget(s);')
nf('world-overhaul-ui.js',"cardButton('Discovered map','Locations you have explored',discovered));","cardButton('Discovered map','Locations you have explored',discovered));if(WorldExpedition.active(s)&&!WorldExpeditionInterior.active(s))grid.prepend(cardButton('Construction','Defenses, farm and workbench',window.NFConstruction));")
shutil.copyfile(src/'remote-shelters.test.cjs',Path('project/tests/remote-shelters.test.cjs'))
# Keep vehicle exits clear of real wilderness defenses, and reset diagnostics on room entry.
nf('vehicles.js','!c.collision.blocked(p,.35)&&!blocked(s,p.x,p.z)','!c.collision.blocked(p,.35)&&!blocked(s,p.x,p.z)&&!root.Settlement?.blocked(s,p.x,p.z)')
nf('settlement.js',"['fence','gate','bench','bed','chair','table','shelf'].includes(p.kind)","(['fence','gate','bench','bed','chair','table','shelf'].includes(p.kind)||expedition(s)&&p.kind==='pen')")
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();a='function resetWorld(state,L,open){';assert a in s;p.write_text(s.replace(a,a+'status.remoteStructures=0;',1))
# Preserve freshness when food is moved into a remote cabinet or vehicle trunk.
p=r/'survival.js';s=p.read_text();a='function expire(inv,batches,h){';assert a in s;s=s.replace(a,(src/'external-freshness.inc.js').read_text()+'\n'+a,1);s=s.replace('if(lost)E.log(s.world,lost+', 'lost+=expireExternal(s,h);if(lost)E.log(s.world,lost+',1);s=s.replace('function valid(s){const a=s.world.survival;', 'function valid(s){if(!validExternal(s))return false;const a=s.world.survival;',1);s=s.replace('const api={state,sync,','const api={transferExternal,state,sync,',1);p.write_text(s)
p=r/'expedition-interior.js';s=p.read_text().replace('fridge:12,display:10','display:10')
a="""if(deposit){if(!own(all,id)&&Object.keys(all).length>=600||Object.values(counts).reduce((n,v)=>n+v,0)>=target.capacity||!C.drop(s,item))return false;const dest=(s.world.expeditionStorage??={})[id]??={};dest[item]=(dest[item]||0)+1;}
 else{if(!(counts[item]>0)||!C.grant(s,item))return false;if(--counts[item]===0)delete counts[item];if(!Object.keys(counts).length)delete all[id];}"""
b="""if(deposit&&(!own(all,id)&&Object.keys(all).length>=600||Object.values(counts).reduce((n,v)=>n+v,0)>=target.capacity)||!deposit&&!(counts[item]>0))return false;
 const items=(s.world.expeditionStorage??={})[id]??={},batches=(s.world.expeditionStorageBatches??={})[id]??={},V=node?require('./survival.js'):root.Survival;
 const ok=V.transferExternal(s,items,batches,item,deposit);if(!Object.keys(items).length){delete s.world.expeditionStorage[id];delete s.world.expeditionStorageBatches[id];}return ok;"""
assert a in s;s=s.replace(a,b,1).replace('return ok;\n return true;\n}\nfunction validStorage','return ok;\n}\nfunction validStorage',1);p.write_text(s)
nf('vehicles.js','if(put){if(used>=types[v.type].capacity||!C.drop(s,item))return false;v.cargo[item]=(v.cargo[item]||0)+1;}else{if(!(v.cargo[item]>0)||!C.grant(s,item))return false;if(--v.cargo[item]===0)delete v.cargo[item];}return true;','if(put&&used>=types[v.type].capacity||!put&&!(v.cargo[item]>0))return false;const V=node?require("./survival.js"):root.Survival;return V.transferExternal(s,v.cargo,v.cargoBatches??={},item,put);')
# Cooking and purification use a real powered stove in wilderness interiors.
nf('survival.js','function cooking(s){const b=I.room(s),camp=nearCamp(s);','function cooking(s){if(root.WorldExpeditionInterior?.active(s)){const O=root.WorldOverhaul,p=O?.place(s);return !!p&&O.power(s,p.p)&&O.utilityNearby(s,"stove");}const b=I.room(s),camp=nearCamp(s);')
nf('world-overhaul-ui.js',"if(WorldExpeditionInterior.active(s)){p.append(btn('Furniture and storage',furniture));","if(WorldExpeditionInterior.active(s)){p.append(btn('Furniture and storage',furniture));if(s.inventory.rawWater>0&&Survival.cooking(s))action(p,'Purify rainwater on stove',()=>Survival.purify(s),shelter);")
# Initial fuel is drawn from the station's real random stock, not a duplicate fixed grant.
nf('expedition-content.js','fuel=Math.min(5,Math.max(0,12-tank.fuelCan));tank.fuelCan+=fuel;','const q=root.WorldOverhaul?.place(s),stock=q?.p;fuel=Math.min(5,Math.max(0,12-tank.fuelCan),stock&&v.facility==="gas"?stock.gas:5);tank.fuelCan+=fuel;if(stock)stock.gas-=fuel;')
