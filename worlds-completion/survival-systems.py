# Additional approved survival systems with functional, saved state.
from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
# Distinct backpacks and starting occupations / traits.
nf('catalog.js','const recipes={','item("dayPack","Small daypack","Equipment","Common",.5,A,{slot:"back",defense:0});item("hikingPack","Expedition backpack","Equipment","Rare",1.3,A,{slot:"back",defense:0});item("towStrap","Vehicle tow strap","Tool / quest item","Uncommon",.9,A);item("liveHen","Live farm hen","Tool / quest item","Uncommon",2,A);item("egg","Fresh egg","Consumable","Common",.15,A,{effect:"hunger",amount:9});\nconst recipes={towStrap:{cloth:3,wire:2},')
nf('catalog.js','function craft(s,id){const r=recipes[id];','function craft(s,id){if(id==="towStrap"&&!has(s,"toolkit"))return false;const r=recipes[id];')
nf('survival.js','const lifetime={food:48,','const lifetime={egg:72,food:48,')
nf('survival.js','const a=state(s),equipped=C.state(s).equipped.back===\'backpack\';return (equipped?40+a.packLevel*10:25)+(root.Progression?.capacity(s)??0);','const a=state(s),id=C.state(s).equipped.back,condition=C.condition(s,id)??100;const cap=id==="dayPack"?32:id==="hikingPack"?58:id==="backpack"?40+a.packLevel*10:25;return 25+(cap-25)*condition/100+(root.Progression?.capacity(s)??0)+(root.WorldOverhaul?.profile(s).trait==="Strong"?6:0);')
nf('visual-gear.js',"backpack:ids.includes('backpack')&&condition('backpack')","backpack:['backpack','dayPack','hikingPack'].some(id=>ids.includes(id)&&condition(id))")
nf('world-overhaul.js','const api={visibleToPlayer,','''const occupations={Survivor:null,Mechanic:'mechanics',Medic:'medical',Carpenter:'carpentry',Farmer:'farming',Cook:'cooking',Scout:'foraging'};
const traits=['Balanced','Strong','Quiet','Resilient','Athletic'];
function profile(s){const a=s.world.overhaul;return a?.profile||{occupation:'Survivor',trait:'Balanced',applied:false};}
function chooseProfile(s,occupation,trait){if(!isApoc(s)||s.world.characterSetupComplete!==false||!Object.hasOwn(occupations,occupation)||!traits.includes(trait)||profile(s).applied)return false;state(s).profile={occupation,trait,applied:false};return true;}
function applyProfile(s){if(!isApoc(s)||profile(s).applied)return false;const a=state(s),p=a.profile??={occupation:'Survivor',trait:'Balanced',applied:false};if(occupations[p.occupation])skill(s,occupations[p.occupation],32);p.applied=true;return true;}
const api={occupations,traits,profile,chooseProfile,applyProfile,visibleToPlayer,''')
nf('world-overhaul.js','a.fatigue+distance*(root.WorldMovement?.sprinting(s)?.035:.009)','a.fatigue+distance*(root.WorldMovement?.sprinting(s)?.035:.009)*(profile(s).trait==="Athletic"?.72:1)')
nf('world-overhaul.js','a.panic+18','a.panic+(profile(s).trait==="Resilient"?12:18)')
nf('world-overhaul.js','a.stress+7','a.stress+(profile(s).trait==="Resilient"?4:7)')
nf('world-overhaul.js','if(a.blood!==undefined&&','if(a.profile!==undefined&&(!obj(a.profile)||!Object.hasOwn(occupations,a.profile.occupation)||!traits.includes(a.profile.trait)||typeof a.profile.applied!=="boolean"))return false;\n if(a.blood!==undefined&&')
nf('movement.js','const event={x:point.x,z:point.z,radius,kind,','const event={x:point.x,z:point.z,radius:radius*(["walk","sprint","crouch"].includes(kind)&&root.WorldOverhaul?.profile(s).trait==="Quiet"?.75:1),kind,')
nf('character-studio.js',"footer.append(diff);const start=action","footer.append(diff);if(s.world.genre==='apocalypse'){const profile=WorldOverhaul.profile(s);select(footer,'Occupation',Object.keys(WorldOverhaul.occupations).map(k=>[k,k]),profile.occupation,k=>{WorldOverhaul.chooseProfile(s,k,WorldOverhaul.profile(s).trait);save();});select(footer,'Starting trait',WorldOverhaul.traits.map(k=>[k,k]),profile.trait,k=>{WorldOverhaul.chooseProfile(s,WorldOverhaul.profile(s).occupation,k);save();});}const start=action")
nf('character-studio.js','()=>{s.world.characterSetupComplete=true;if(save())','()=>{if(s.world.genre==="apocalypse")WorldOverhaul.applyProfile(s);s.world.characterSetupComplete=true;if(save())')
nf('world-overhaul-ui.js',"para(p,'Day '+","para(p,O.profile(s).occupation+' · '+O.profile(s).trait);para(p,'Day '+")
nf('world-overhaul.js','if(q.kind===\'tool cabinet\'&&r>.65)items.flashlight=1;','if(q.kind===\'tool cabinet\'&&r>.65)items.flashlight=1;if(q.kind===\'tool cabinet\'&&r>.8)items.towStrap=1;if(q.kind==="cupboard"&&r>.78)items.dayPack=1;if(q.kind==="supply cabinet"&&r>.94)items.hikingPack=1;')
# Move, rotate and recycle actual player-built furniture. Keep resource and room state consistent.
nf('settlement.js','function toggle(s,id){','''const furniture=['bed','chair','table','shelf','bench'];
function moveFurniture(s,id,dir){const p=nearby(s,id),candidate=p&&preview(s,p.kind,dir);if(!p||!candidate||!furniture.includes(p.kind))return false;const r=region(s),i=r.parts.indexOf(p);r.parts.splice(i,1);const ok=canPlace(s,candidate);r.parts.splice(i,0,p);if(!ok)return false;Object.assign(p,candidate);r.revision++;return true;}
function dismantle(s,id){const p=nearby(s,id);if(!p||!furniture.includes(p.kind)||!(s.inventory.toolkit>0))return false;const reward=Object.fromEntries(Object.entries(defs[p.kind].cost).filter(([k,n])=>n>=2).map(([k,n])=>[k,Math.floor(n/2)]));if(Object.entries(reward).some(([k,n])=>!Number.isSafeInteger((s.inventory[k]||0)+n)))return false;for(const [k,n] of Object.entries(reward))if(!C.grant(s,k,n))return false;const r=region(s);r.parts.splice(r.parts.indexOf(p),1);r.revision++;if(s.world.genre==='apocalypse')root.WorldOverhaul?.skill(s,'carpentry',2);return true;}
function toggle(s,id){''')
nf('settlement.js','const api={','const api={furniture,moveFurniture,dismantle,')
nf('settlement-ui.js',"if(q.kind==='bench')p.append","if(T.furniture.includes(q.kind)){p.append(btn('Move furniture '+direction,()=>{if(T.moveFurniture(s,q.id,direction)){persist();toast('Furniture moved.');}else toast('Placement blocked.');panelBuild();}),btn('Dismantle furniture · toolkit',()=>act(T.dismantle,'Materials reclaimed.')));}if(q.kind==='bench')p.append")
# Towing moves actual saved vehicle positions and preserves both vehicles during regional travel.
nf('vehicles.js','function safe(s){return enabled(s)&&!s.dead','function safe(s){return enabled(s)&&!root.WorldExpedition?.active(s)&&!s.dead')
nf('vehicles.js','function local(s){if(!enabled(s))return [];','function local(s){if(!enabled(s)||root.WorldExpedition?.active(s))return [];')
nf('vehicles.js','function clear(s,x,z,yaw,ignore){','function clear(s,x,z,yaw,ignore,other){')
nf('vehicles.js','v!==ignore&&v.zone===s.world.zone','v!==ignore&&v!==other&&v.zone===s.world.zone')
nf('vehicles.js','if(!near(s,v)||driver(s)||v.locked&&!v.key)return false;','if(!near(s,v)||driver(s)||v.locked&&!v.key||Object.values(state(s).cars).some(q=>q.towId===v.id))return false;')
nf('vehicles.js','function ignition(s){','''function towed(s,v){const q=state(s).cars[v?.towId];return q&&q.zone===v.zone&&q!==v?q:null;}
function attachTow(s,q){const d=driver(s);if(!d||d.a.speed>.25||d.v.towId||!q||q===d.v||q.zone!==d.v.zone||!s.inventory.towStrap||q.towId||q.locked&&!q.key||d.v.type==='car'||q.type==='tank'&&d.v.type!=='tank'||Object.values(state(s).cars).some(v=>v.towId===q.id))return false;const v=d.v,dx=q.x-v.x,dz=q.z-v.z,len=Math.hypot(dx,dz);if(len<3.25||len>6||(-Math.sin(v.yaw)*dx-Math.cos(v.yaw)*dz)/len<.75)return false;v.towId=q.id;return true;}
function detachTow(s){const d=driver(s);if(!d||d.a.speed>.25||!d.v.towId)return false;delete d.v.towId;return true;}
function towPosition(s,v,q,x,z,yaw){const hx=x-Math.sin(yaw)*3.85,hz=z-Math.cos(yaw)*3.85,heading=Math.atan2(x-hx,z-hz);return clear(s,hx,hz,heading,q,v)?{x:hx,z:hz,yaw:heading}:null;}
function ignition(s){''')
nf('vehicles.js','want=types[v.type].speed*amount*Math.min(1,v.engine/65,v.tires/60);','tow=towed(s,v),want=types[v.type].speed*amount*Math.min(1,v.engine/65,v.tires/60)*(tow?.58:1);')
nf('vehicles.js','if(a.speed>.02&&clear(s,x,z,v.yaw,v)){v.x=x;v.z=z;','const trailer=tow?towPosition(s,v,tow,x,z,v.yaw):null;if(a.speed>.02&&clear(s,x,z,v.yaw,v,tow)&&(!tow||trailer)){v.x=x;v.z=z;if(tow)Object.assign(tow,trailer);')
nf('vehicles.js','dt*(.012+a.speed*.008)','dt*(.012+a.speed*.008)*(tow?1.5:1)')
nf('vehicles.js','cost:2})).filter','cost:d.v.towId?3:2})).filter')
nf('vehicles.js','const {a,v}=d,from=s.world.zone;','const {a,v}=d,from=s.world.zone,tow=towed(s,v);')
nf('vehicles.js','const p=points.find(q=>clear(s,q.x,q.z,heading,v));','const p=points.find(q=>clear(s,q.x,q.z,heading,v,tow)&&(!tow||towPosition(s,v,tow,q.x,q.z,heading)));')
nf('vehicles.js','Object.assign(v,p,{zone,yaw:heading,fuel:v.fuel-route.cost});','if(tow)Object.assign(tow,towPosition(s,v,tow,p.x,p.z,heading),{zone});Object.assign(v,p,{zone,yaw:heading,fuel:v.fuel-route.cost});')
nf('vehicles.js','return Object.entries(a.cars).every(([id,v])=>','const targets=new Set();for(const v of Object.values(a.cars)){if(v?.towId!==undefined){const q=a.cars[v.towId];if(!q||q===v||q.zone!==v.zone||q.towId||targets.has(q.id))return false;targets.add(q.id);}}return Object.entries(a.cars).every(([id,v])=>')
nf('vehicles.js',"typeof v.key==='boolean'&&typeof v.searched", "(v.locked===undefined||typeof v.locked==='boolean')&&typeof v.key==='boolean'&&typeof v.searched")
nf('vehicles.js','const api={types,','const api={towed,attachTow,detachTow,types,')
nf('vehicles-ui.js',"if(d){p.append(action","if(d){if(V.towed(s,v)){para(p,'Towing '+V.towed(s,v).type);p.append(action('Detach tow strap',()=>V.detachTow(s)));}else if(s.inventory.towStrap>0)for(const q of cars.filter(q=>q!==v&&Game.dist(v,q)<6))p.append(action('Attach tow strap to '+q.type,()=>V.attachTow(s,q)));p.append(action")
# Farm animal care uses an actual placed pen, a captured hen and day-by-day feed, water and health.
nf('settlement.js',"const defs={shelter:","const defs={pen:{name:'Poultry pen',w:2.5,d:2.5,cost:{wood:5,wire:2}},shelter:")
nf('settlement.js','function assigned(s,id){','''function animalAction(s,id,action){const p=nearby(s,id);if(!p||p.kind!=='pen'||s.world.genre!=='apocalypse')return false;const d=Math.floor(S.init(s.world).hour/24);if(action==='house'){if(p.animal||!C.drop(s,'liveHen'))return false;p.animal={health:100,feed:0,water:0,eggs:0,lastDay:d};}
 else{const a=p.animal;if(!a||a.health<=0)return false;if(action==='feed'){if(a.feed>=3||!C.drop(s,'seed'))return false;a.feed++;}else if(action==='water'){if(a.water>=3||!C.drop(s,'water'))return false;a.water++;}else if(action==='egg'){if(a.eggs<1||!C.grant(s,'egg'))return false;a.eggs--;}else return false;}region(s).revision++;return true;}
function animalsHour(s,r,h){const day=Math.floor(h/24);for(const p of r.parts){const a=p.animal;if(p.kind!=='pen'||!a||a.lastDay>=day)continue;for(let d=a.lastDay;d<day&&a.health>0;d++){if(a.feed>0&&a.water>0){a.feed--;a.water--;a.health=Math.min(100,a.health+4);if(a.health>=60)a.eggs=Math.min(6,a.eggs+1);}else{a.feed=Math.max(0,a.feed-1);a.water=Math.max(0,a.water-1);a.health=Math.max(0,a.health-18);}}a.lastDay=day;r.revision++;}}
function assigned(s,id){''')
nf('settlement.js','r.lastHour=h;for(const p of r.parts){','r.lastHour=h;if(s.world.genre==="apocalypse")animalsHour(s,r,h);for(const p of r.parts){')
nf('settlement.js','&&(!p.crop||p.kind===\'garden\'','&&(p.animal===undefined||p.kind==="pen"&&p.animal&&Number.isInteger(p.animal.health)&&p.animal.health>=0&&p.animal.health<=100&&["feed","water"].every(k=>Number.isInteger(p.animal[k])&&p.animal[k]>=0&&p.animal[k]<=3)&&Number.isInteger(p.animal.eggs)&&p.animal.eggs>=0&&p.animal.eggs<=6&&Number.isInteger(p.animal.lastDay)&&p.animal.lastDay>=0&&p.animal.lastDay<=Math.floor(S.init(s.world).hour/24))&&(!p.crop||p.kind===\'garden\'')
nf('settlement.js','const api={furniture,','const api={animalAction,furniture,')
nf('settlement-ui.js',"if(q.kind==='garden'){","if(q.kind==='pen'){const a=q.animal;para(p,a?'Hen health '+a.health+'% · Feed '+a.feed+'/3 · Water '+a.water+'/3 · Eggs '+a.eggs:'Empty pen');for(const [k,l] of (a?[['feed','Feed hen · 1 seed'],['water','Give water · 1 water'],['egg','Collect egg']]:[['house','House captured hen']]))p.append(btn(l,()=>{if(T.animalAction(s,q.id,k)){persist();panelBuild();}else toast('Animal care requirements not met.');}));}if(q.kind==='garden'){")
nf('foraging.js','function valid(s){','''function captureHen(s){const h=hunting(s),m=S.init(s.world),regionType=root.Atlas?.regions(s.world.genre)?.[s.world.zone]?.type;if(s.world.genre!=='apocalypse'||!['farm','forest','camp'].includes(regionType)||!h||h.prey<1||h.lastHour>=m.hour||s.dead||I.room(s)||G.dist(s,h)>2.5||m.needs.energy<8||s.enemies.some(e=>e.hp>0&&G.dist(s,e)<4)||!s.inventory.seed)return false;if(!C.grant(s,'liveHen'))return false;C.drop(s,'seed');m.animals[s.world.zone].prey--;region(s).hunt.lastHour=m.hour;m.needs.energy-=8;return true;}
function valid(s){''')
nf('foraging.js','const api={','const api={captureHen,')
nf('foraging-ui.js',"b.disabled=!F.canHunt(s);p.append(b);","b.disabled=!F.canHunt(s);p.append(b);if(s.world.genre==='apocalypse'&&['farm','forest','camp'].includes(Atlas.regions(s.world.genre)[s.world.zone]?.type))p.append(btn('Capture farm hen · 1 seed',()=>{if(F.captureHen(s)){persist();toast('Captured hen. Build a poultry pen.');}else toast('Approach tracks with seed and energy.');resources();}));")
# Renderer uses actual placed pen and animal condition. Towing remains visible during movement.
p=Path('project/tools/visual-runtime.mjs')
def nfr(a,b):
 s=p.read_text();assert a in s,a[:100];p.write_text(s.replace(a,b,1))
nfr('else if(p.kind==="garden"){','''else if(p.kind==="pen"){box(world,materials.dark,x,.035,z,p.w,.06,p.d);for(const side of [-1,1]){box(world,materials.timber,x+side*p.w*.48,.42,z,.08,.82,p.d);box(world,materials.timber,x,.42,z+side*p.d*.48,p.w,.82,.08);}if(p.animal?.health>0){shape(world,sphereGeo,materials.cloth,x,.30,z,.31,.25,.20);shape(world,sphereGeo,materials.cloth,x+.20,.48,z,.14,.15,.13);shape(world,coneGeo,materials.gold,x+.34,.46,z,.09,.14,.08);for(const side of [-1,1])box(world,materials.trim,x,.11,z+side*.08,.04,.18,.04);}}
else if(p.kind==="garden"){''')
nfr('status.survivalVehicles=list.length;','''let cable=group.userData.nfTowCable;const link=list.find(v=>V.towed(st,v));if(link){const q=V.towed(st,link);if(!cable){cable=new T.Mesh(new T.CylinderGeometry(.022,.022,1,8),new T.MeshStandardMaterial({color:0x7c6445,roughness:1}));group.add(cable);group.userData.nfTowCable=cable;}const a=new T.Vector3(link.x-Math.sin(link.yaw)*1.45,window.WorldTerrain.sample(L,link.x,link.z)+.43,link.z-Math.cos(link.yaw)*1.45),b=new T.Vector3(q.x+Math.sin(q.yaw)*1.45,window.WorldTerrain.sample(L,q.x,q.z)+.43,q.z+Math.cos(q.yaw)*1.45);cable.position.copy(a).add(b).multiplyScalar(.5);const delta=b.clone().sub(a);cable.scale.y=delta.length();cable.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());cable.visible=true;}else if(cable)cable.visible=false;status.survivalVehicles=list.length;''')
shutil.copyfile(src/'survival-systems.test.cjs',Path('project/tests/survival-systems.test.cjs'))
# Touch quick slots, optional functional wristwatch and portable radio.
nf('catalog.js','item("dayPack",','item("watch","Wristwatch","Equipment","Uncommon",.12,A,{slot:"wrist",defense:0});item("portableRadio","Portable emergency radio","Tool / quest item","Uncommon",.5,A);item("dayPack",')
nf('world-overhaul.js','function radio(s){const a=','function radio(s){if(!s.inventory.portableRadio)return null;const a=')
nf('world-overhaul.js','if(q.kind==="supply cabinet"&&r>.94)items.hikingPack=1;','if(q.kind==="supply cabinet"&&r>.94)items.hikingPack=1;if(q.kind==="cupboard"&&r>.6)items.watch=1;if((q.kind==="supply cabinet"||q.kind==="tool cabinet")&&r>.62)items.portableRadio=1;')
nf('world-overhaul-ui.js',"action(p,'Read emergency radio bulletin',()=>O.radio(s),survival);","if(s.inventory.portableRadio>0)action(p,'Listen to emergency radio',()=>O.radio(s),survival);else para(p,'Find a portable radio to listen to emergency broadcasts.');")
nf('world-overhaul-ui.js','window.addEventListener("keydown",','''const touchSlots=[0,1].map(i=>{const b=btn(String(i+1),()=>{const id=O.state(s).quick[i];if(!paused&&id&&Catalog.equip(s,id)){persist();toast("Equipped "+Catalog.items[id].name);}});b.id="nf-weapon-slot-"+(i+1);b.hidden=true;$('quick').append(b);return b;});
const watch=document.createElement('div');watch.style.cssText='position:fixed;top:70px;left:50%;transform:translateX(-50%);font:12px system-ui;color:#e7efe3;background:#152520cc;padding:4px 7px;border-radius:4px;pointer-events:none';watch.hidden=true;document.body.append(watch);
const hud=updateHUD;updateHUD=function(now){hud(now);const on=!paused&&!s.dead&&enabled(),slots=s.world.overhaul?.quick||[];for(const [i,b] of touchSlots.entries()){const id=slots[i];b.hidden=!on||!id||!s.inventory[id];if(id&&Catalog.items[id]){b.title=Catalog.items[id].name;b.setAttribute('aria-label','Equip '+Catalog.items[id].name+' in slot '+(i+1));}}watch.hidden=!on||Catalog.state(s).equipped.wrist!=='watch'||Catalog.condition(s,'watch')<=0;if(!watch.hidden)watch.textContent=String(Math.floor(s.clock)).padStart(2,'0')+':'+String(Math.floor(s.clock%1*60)).padStart(2,'0');};
window.addEventListener("keydown",''')
# Clear expired animal housing, and avoid pen availability outside apocalypse mode.
nf('settlement.js','if(!d||!v)return null;const room=','if(!d||!v||kind==="pen"&&s.world.genre!=="apocalypse")return null;const room=')
nf('settlement.js',"else{const a=p.animal;if(!a||a.health<=0)return false;","else{const a=p.animal;if(action==='clean'&&a?.health===0){delete p.animal;region(s).revision++;return true;}if(!a||a.health<=0)return false;")
nf('settlement-ui.js',"a?[['feed','Feed hen · 1 seed']","a?.health===0?[['clean','Clear empty pen']]:a?[['feed','Feed hen · 1 seed']")
# Functional appliances match actual furniture in expedition interiors.
nf('expedition-interior.js',"left:['cupboard','bed','closet'],right:['sofa','table','sink']","left:['cupboard','fridge','bed'],right:['stove','table','sink']")
nf('expedition-interior.js',"right:['reception','medicalcart','bench']","right:['reception','medicalcart','sink']")
nf('expedition-interior.js',"const labels={medcabinet:","const labels={stove:'Cooking stove',medcabinet:")
nf('world-overhaul.js','function placeAction(s,action){','''function utilityNearby(s,action){const p=root.WorldExpeditionInterior?.current(s);if(!p)return true;const kind={stove:'stove',preserve:'stove',stew:'stove',storeFood:'fridge',takeFood:'fridge',sink:'sink'}[action];if(!kind||action==='sink'&&p.building.kind==='gas')return true;return p.props.some(q=>q.type===kind&&Math.hypot(q.x-s.x,q.z-s.z)<2.2);}
function placeAction(s,action){if(!utilityNearby(s,action))return false;''')
nf('world-overhaul.js','const api={occupations,','const api={utilityNearby,occupations,')
nf('world-overhaul-ui.js','if(show)action(p,t,()=>O.placeAction(s,k),shelter);','if(show&&O.utilityNearby(s,k))action(p,t,()=>O.placeAction(s,k),shelter);')
nf('world-overhaul-ui.js',"para(p,'Power '+","para(p,'Walk near real appliances to use them.');para(p,'Power '+")
nfr("else if(q.type==='sink'){B(metal", "else if(q.type==='stove'){B(metal,x,.89,z,w*.92,.06,d*.95);for(const side of [-1,1])for(const end of [-1,1])B(black,x+side*w*.23,.935,z+end*d*.22,w*.32,.03,d*.28);B(black,front,.52,z,.03,.35,d*.58);B(metal,front,.72,z,.05,.04,d*.42);}else if(q.type==='sink'){B(metal")
