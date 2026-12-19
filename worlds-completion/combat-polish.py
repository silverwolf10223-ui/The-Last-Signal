# Original firearm gameplay, keyframed character articulation and actual held weapon geometry.
from pathlib import Path
import shutil,math,random,struct,wave
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('catalog.js',"item('arrowAmmo','Arrow'",'''// Fictional civilian and service firearm categories, distinct from the fantasy catalogue.
for(const [id,name,rarity,weight,damage,range,ammoType,capacity] of [['servicePistol','Service pistol','Rare',1.1,37,10,'pistolAmmo',8],['fieldCarbine','Field carbine','Rare',3.2,51,15,'carbineAmmo',12],['huntingShotgun','Hunting shotgun','Rare',3.6,64,7,'shotgunAmmo',4]])item(id,name,'Weapon',rarity,weight,A,{damage,range,ammoType,capacity});
for(const [id,name,weight] of [['pistolAmmo','Pistol ammunition',.035],['carbineAmmo','Carbine ammunition',.05],['shotgunAmmo','Shotgun ammunition',.08]])item(id,name,'Material','Uncommon',weight,A);
''' + "item('arrowAmmo','Arrow'")
nf('catalog.js','s.inventory[id]-=n;state(s);root.PackTools?.removed(s,id);','''s.inventory[id]-=n;const a=items[id],loaded=s.world.combatV2?.loaded;if(a?.ammoType&&!has(s,id)&&loaded?.[id]){const rounds=loaded[id];loaded[id]=0;if(Number.isSafeInteger(rounds)&&rounds>0&&rounds<=a.capacity)grant(s,a.ammoType,rounds);}state(s);root.PackTools?.removed(s,id);''')
nf('combat-v2.js',"longbow:'arrowAmmo'};","longbow:'arrowAmmo',servicePistol:'pistolAmmo',fieldCarbine:'carbineAmmo',huntingShotgun:'shotgunAmmo'};\nconst capacity=id=>C.items[id]?.capacity||1;")
nf('combat-v2.js',"if(d.loaded[a.id])return 'Weapon is already loaded.';if(!C.drop(s,ranged[a.id],1))return 'No ammunition. Craft or find '+C.items[ranged[a.id]].name+'.';d.loaded[a.id]=1;const t=live(s);t.reloadVisual={id:a.id,until:t.clock+.70};return 'Weapon loaded.'","const count=d.loaded[a.id]||0,max=capacity(a.id),n=Math.min(max-count,s.inventory[ranged[a.id]]||0);if(count>=max)return 'Weapon is already loaded.';if(n<=0||!C.drop(s,ranged[a.id],n))return 'No matching ammunition.';d.loaded[a.id]=count+n;const t=live(s);t.reloadVisual={id:a.id,until:t.clock+.70};return max===1?'Weapon loaded.':'Reloaded · '+(count+n)+' / '+max;")
nf('combat-v2.js',"loaded:data(s).loaded[a?.id]===1,ammo:","loaded:(data(s).loaded[a?.id]||0)>0,rounds:data(s).loaded[a?.id]||0,capacity:capacity(a?.id),ammo:")
nf('combat-v2.js',"if(t.guard)return {performed:false,text:'Release guard before attacking.'};","if(t.guard)return {performed:false,text:'Release guard before attacking.'};if(c.equipped.weapon&&!a)return {performed:false,text:'Weapon needs repair.'};")
nf('combat-v2.js',"if(isRanged){d.loaded[a.id]=0;d.stats.shots++}","if(isRanged){d.loaded[a.id]--;d.stats.shots++}")
nf('combat-v2.js',"emitNoise(s,isRanged?'ranged':'melee')","emitNoise(s,a?.ammoType?'gunshot':isRanged?'ranged':'melee')")
nf('combat-v2.js',"const api={data,status,","function validSave(s){const d=s.world.combatV2;if(!d)return true;return d.schema===1&&d.loaded&&Object.entries(d.loaded).every(([id,n])=>!!ranged[id]&&Number.isSafeInteger(n)&&n>=0&&n<=capacity(id))&&d.stats&&['light','heavy','parries','blocks','shots'].every(k=>Number.isSafeInteger(d.stats[k])&&d.stats[k]>=0);}\nconst api={validSave,data,status,")
nf('expansion.js',"if(root.WorldOverhaul&&!root.WorldOverhaul.valid(x))","if(root.CombatV2&&!root.CombatV2.validSave(x))throw Error('Invalid combat ammunition data.');if(root.WorldOverhaul&&!root.WorldOverhaul.valid(x))")
nf('combat-controls.js',"row.hidden=paused||s.dead||!!Immersion.room(s);","row.hidden=paused||s.dead||!!Immersion.room(s)&&!WorldPlayability.readyForCombat(s);")
nf('combat-controls.js',"reload.textContent=st.loaded?'Loaded · '+st.ammo:'Reload · '+st.ammo;reload.disabled=st.loaded;","reload.textContent=st.capacity>1?'Reload · '+st.rounds+'/'+st.capacity+' · '+st.ammo:st.loaded?'Loaded · '+st.ammo:'Reload · '+st.ammo;reload.disabled=st.rounds>=st.capacity;")
nf('movement.js',"['engine','alarm','ranged']","['engine','alarm','ranged','gunshot']")
nf('movement.js',"['alarm','ranged']","['alarm','ranged','gunshot']")
nf('movement.js',"ranged:13,engine:11,alarm:24","ranged:13,gunshot:36,engine:11,alarm:24")
nf('movement.js',"kind==='ranged'?5:kind==='sprint'?3:2","kind==='gunshot'?8:kind==='ranged'?5:kind==='sprint'?3:2")
# Old military/bolt rewards remain compatible with existing worlds, with firearms and matching ammunition in unsearched primary loot.
nf('expedition-content.js',"[['hazmat',1],['crossbow',1],['boltAmmo',8]]:[['sentinelArmor',1],['axe',1],['lastLight',1],['boltAmmo',12]]","[['hazmat',1],['crossbow',1],['boltAmmo',8],['servicePistol',1],['pistolAmmo',16]]:[['sentinelArmor',1],['axe',1],['lastLight',1],['boltAmmo',12],['fieldCarbine',1],['carbineAmmo',24]]")
# Preserve old facility extras indexing; use location-specific optional finds as a separate contextual reward.
nf('expedition-content.js',"return [...facility.core,extra,...(v.landmark?[extra2]:[])];","return [...facility.core,extra,...(v.landmark?[extra2]:[]),...(v.facility==='military'&&W.hash(i+8,j+3,seed^n)>.65?[['huntingShotgun',1],['shotgunAmmo',8]]:[])];")
# More ammunition in real armory/crate locations, independently of previously searched containers.
nf('expedition-content.js',"if(globalThis.WorldOverhaul)loot.push(","if(p.building.kind==='military'&&['armory','crate','workbench','locker'].includes(c.type))loot.push(s.world.mapJourney.map===1?['pistolAmmo',6]:['carbineAmmo',6]);if(globalThis.WorldOverhaul)loot.push(")
# Item icon keeps categories distinguishable.
nf('item-art.js',"const shapes={","const shapes={\ngun:'<path d=\"M9 21h45v11H32l-5 22H15l4-22H9z\" fill=\"#89918d\"/><path d=\"M9 19h45v8H9z\" fill=\"#aeb6b3\"/><path d=\"M18 34h10l-3 17h-10z\" fill=\"#343b38\"/>',")
nf('item-art.js',"if(a.type==='Weapon'){if(/crossbow","if(a.type==='Weapon'){if(a.ammoType)return 'gun';if(/crossbow")
nf('interface.js',"const old=swing;oldAttack(heavy===true);if(swing>old){playLocal(hitFlash>0?'hit':'swing');}","const old=swing,id=Catalog.state(s).equipped.weapon;oldAttack(heavy===true);if(swing>old){playLocal(Catalog.items[id]?.ammoType?'gunshot':hitFlash>0?'hit':'swing');}")
# A brief original synthesized game-effect, not an external recording.
rng=random.Random(405);rate=22050;data=[]
for i in range(int(rate*.35)):
 t=i/rate;v=(rng.uniform(-1,1)*.65+math.sin(2*math.pi*100*t)*.23)*math.exp(-t*25)
 data.append(struct.pack('<h',int(max(-1,min(1,v))*26000)))
with wave.open(str(r/'audio/gunshot.wav'),'wb') as w:w.setparams((1,2,rate,0,'NONE','not compressed'));w.writeframes(b''.join(data))
# Weapon classes and animation keyframes.
nf('visual-gear.js',"function family(id){","function family(id){if(id==='servicePistol')return 'pistol';if(id==='fieldCarbine'||id==='huntingShotgun')return 'firearm';")
p=r/'visual-gear.js';s=p.read_text();a=s.index('function strikePose(');b=s.index('function reloadPose(',a);s=s[:a]+(src/'combat-animation.inc.js').read_text()+s[b:];s=s.replace("if(!['bow','crossbow'].includes(f)||phase<=0)return null;","if(['pistol','firearm'].includes(f))return reloadFirearm(f,phase);if(!['bow','crossbow'].includes(f)||phase<=0)return null;").replace("const api={fingerRole,","const api={enemyPose,reloadFirearm,fingerRole,");p.write_text(s)
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();a=s.index('function applyWeaponPose(a,q)');b=s.index('  function setMotion',a);s=s[:a]+(src/'combat-render.inc.js').read_text()+s[b:];s=s.replace("if(a.gearKey===key&&a.gearBody===a.body)return;","if(a.gearKey===key&&a.gearBody===a.body)return;").replace("const V=window.WorldVisualGear;if(!V||!a.body)return;const q=V.equipment(st),key=V.signature(st);","const V=window.WorldVisualGear;if(!V||!a.body)return;const q=V.equipment(st),id=window.Catalog.state(st).equipped.weapon,key=V.signature(st)+':'+(id||'');").replace("status.visibleEquipment={...q,parts:g.children.length};","a.heldWeapon=heldWeapon(g,id);a.heldId=id||null;status.visibleEquipment={...q,parts:g.children.length};")
# Avoid cumulative zombie bone rotation; animate attack recovery as well as windup and crawling.
s=s.replace("if(e.hp<=0){if(a.proxy","restoreActionPose(a);if(e.hp<=0){if(a.proxy")
s=s.replace("if(v.wind>0)animatedStrike(a,1-v.wind/.48);","if(!far){if(v.wind>0){a.nfWind=Math.max(a.nfWind||0,v.wind);a.nfTail=.23;animatedStrike(a,Math.max(0,1-v.wind/Math.max(.01,a.nfWind))*.62);}else if(v.stagger>0){a.nfTail=0;a.nfWind=0;}else if(a.nfTail>0){a.nfTail=Math.max(0,a.nfTail-(view.paused?0:dt));animatedStrike(a,.62+.38*(1-a.nfTail/.23));a.nfWind=0;}else if(e.nfCrawl>0)applyWeaponPose(a,window.WorldVisualGear.enemyPose(.62,true));}")
s=s.replace("player.lastSwing=0;player.attackLength=0;}}","player.lastSwing=0;player.attackLength=0;}trackHeldWeapon(player,view);}")
# Attach the actual weapon after joint/grip posing so it follows a real hand during motion.
p.write_text(s)
shutil.copyfile(src/'combat-polish.test.cjs',Path('project/tests/combat-polish.test.cjs'))
# Valid, present apocalypse interiors allow swinging, reloading and sneaking, but never
# let a bogus interior record or another game's legacy room bypass combat restrictions.
nf('combat-v2.js',"return !s.dead&&s.hp>0&&(!s.world.expeditionInterior&&!I.room(s)||s.enemies.some","return !s.dead&&s.hp>0&&!s.world.vehicle?.active&&!root.WorldVehicles?.driver(s)&&(!s.world.expeditionInterior&&!I.room(s)||s.world.genre==='apocalypse'&&!!root.WorldOverhaul?.location(s)||s.enemies.some")
nf('world-playability.js',"s.hp>0&&(!indoor(s)||s.enemies?.some","s.hp>0&&!s.world.vehicle?.active&&!root.WorldVehicles?.driver(s)&&(!indoor(s)||s.world.genre==='apocalypse'&&!!root.WorldOverhaul?.location(s)||s.enemies?.some")
nf('movement.js',"function crouch(s){if(!safe(s)||runtime(s).ladder)","function crouch(s){if(!(safe(s)||interiorNoiseAllowed(s))||runtime(s).ladder)")
nf('movement.js',"function emitNoise(s,kind,point=s){if(s.world.genre!=='apocalypse'||(!['engine','alarm','ranged','gunshot'].includes(kind)&&!safe(s))||s.dead||(I.room(s)&&!['alarm','ranged','gunshot'].includes(kind))","function interiorNoiseAllowed(s){return s.world.genre==='apocalypse'&&!s.dead&&!S.init(s.world).jail&&!root.WorldVehicles?.driver(s)&&!!root.WorldOverhaul?.location(s);}\nfunction emitNoise(s,kind,point=s){if(s.world.genre!=='apocalypse'||(!['engine','alarm','ranged','gunshot'].includes(kind)&&!safe(s)&&!interiorNoiseAllowed(s))||s.dead")
nf('movement.js',"radius:radius*([\"walk\",\"sprint\",\"crouch\"].includes(kind)","radius:radius*(interiorNoiseAllowed(s)&&['walk','crouch','melee','sprint'].includes(kind)?.55:1)*([\"walk\",\"sprint\",\"crouch\"].includes(kind)")
nf('movement.js',"if(s.world.genre!=='apocalypse'||!safe(s)||!Number.isFinite(distance)","if(s.world.genre!=='apocalypse'||!safe(s)&&!interiorNoiseAllowed(s)||!Number.isFinite(distance)")
# Indoor firearm reports can pull persistent exterior infected beyond their ordinary wandering reach.
nf('expedition-threats.js',"Math.hypot(e.x-target.x,e.z-target.z)>18)continue;","Math.hypot(e.x-target.x,e.z-target.z)>18&&!root.WorldMovement?.heard(s,e))continue;")
nf('world-overhaul.js',"Math.hypot(e.x-opening.x,e.z-opening.z)>18)continue;","Math.hypot(e.x-opening.x,e.z-opening.z)>18&&!root.WorldMovement?.heard(s,e))continue;")
# The approved armory loot table now includes compatible real in-game ammunition.
p=Path('project/tests/worlds-multi-container.test.cjs');s=p.read_text().replace("military:['boltAmmo','gloves'","military:['boltAmmo','pistolAmmo','carbineAmmo','gloves'");p.write_text(s)
# Reset display telemetry when no weapon is actually worn.
p=Path('project/tools/visual-runtime.mjs');s=p.read_text().replace("function trackHeldWeapon(a,view){if(!a.heldWeapon||!a.body)return;","function trackHeldWeapon(a,view){if(!a.heldWeapon||!a.body){status.heldWeapon=null;return;}");p.write_text(s)
