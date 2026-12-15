from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:160]);p.write_text(s.replace(a,b,1))
p=r/'catalog.js'
edit(p,"function defense(s){return Object.values(state(s).equipped).reduce((n,id)=>n+(items[id]?.defense||0),0);}","""function condition(s,id){const a=items[id],c=state(s);if(!a||!has(s,id)||!(a.type==='Weapon'||a.defense>0))return null;let d=c.durability[id];if(!Number.isFinite(d))d=c.durability[id]=100;return clamp(d,0,100);}
function defense(s){return Object.values(state(s).equipped).reduce((n,id)=>n+(items[id]?.defense||0)*(condition(s,id)??100)/100,0);}
function wearArmor(s,raw){if(!(raw>0))return;const c=state(s);for(const id of Object.values(c.equipped)){if(items[id]?.defense>0)c.durability[id]=Math.max(0,(condition(s,id)??100)-Math.max(1,Math.ceil(raw*.15)));}}
function repairCost(s,id){const a=items[id],d=condition(s,id);if(!allowed(s,a)||d===null||d>=100)return null;return a.type==='Weapon'?{[id==='spear'||id==='club'||id==='bat'||id==='longbow'?'wood':'iron']:1,cloth:1}:{[id==='chainmail'||id==='helmet'||id==='crownArmor'||id==='sentinelArmor'?'iron':'cloth']:1};}
function repair(s,id){if(s.dead)return false;const cost=repairCost(s,id);if(!cost||Object.entries(cost).some(([k,n])=>!Number.isSafeInteger(s.inventory[k])||s.inventory[k]<n))return false;for(const [k,n] of Object.entries(cost))drop(s,k,n);state(s).durability[id]=Math.min(100,condition(s,id)+35);return true;}""")
edit(p,"const api={items,spells,recipes,state,grant,equip,unequip,drop,use,craft,attack,defense,learn,cast,explore,weight,allowed};","const api={items,spells,recipes,state,grant,equip,unequip,drop,use,craft,attack,defense,learn,cast,explore,weight,allowed,condition,wearArmor,repairCost,repair};")
# Check output capacity before consuming ingredients, even on damaged/imported saves.
edit(p,"for(const [k,n] of Object.entries(r))drop(s,k,n);return grant(s,id);","if(!Number.isSafeInteger((s.inventory[id]||0)+1))return false;for(const [k,n] of Object.entries(r))drop(s,k,n);return grant(s,id);")
p=r/'combat-v2.js'
edit(p,"function tick(s,dt,evading=false","function damagePlayer(s,raw){if(s.dead||!Number.isFinite(raw)||raw<=0)return 0;const c=C.state(s),loss=raw*Math.max(.25,1-C.defense(s)/100),ward=Math.min(Math.max(0,c.ward),loss);c.ward-=ward;const actual=Math.min(s.hp,loss-ward);C.wearArmor(s,raw);s.hp=Math.max(0,s.hp-actual);if(s.hp<=0)s.dead=true;return actual;}\nfunction tick(s,dt,evading=false")
edit(p,"s.hp-=damage*.3;notice='Blocked attack';}else{s.hp-=damage;notice='Enemy hit';}","damagePlayer(s,damage*.3);notice='Blocked attack';}else{damagePlayer(s,damage);notice='Enemy hit';}if(s.dead)break;")
edit(p,"const api={data,status,guard,reload,attack,tick,los,visual,target};","const api={data,status,guard,reload,attack,tick,los,visual,target,damagePlayer};")
p=r/'render.js'
# Apply difficulty once, in CombatV2. Armor and wards are applied before the lethal check.
edit(p,"if(s.hp<before&&s.hp>0){const c=Catalog.state(s);let loss=(before-s.hp)*Math.max(.25,1-Catalog.defense(s)/100);const absorbed=Math.min(c.ward,loss);c.ward-=absorbed;s.hp=before-loss+absorbed;}","")
edit(p,"if(s.hp<hp&&!s.dead){const d=s.world.settings.difficulty;s.hp=Math.min(100,s.hp+(hp-s.hp)*(d==='relaxed'?.7:d==='normal'?.45:d==='hardcore'?-.25:0))};","")
# Old pointer captures must not survive a menu or app suspension.
edit(p,"function panel(title){paused=true;touch=[0,0];","function panel(title){paused=true;window.WorldMovement?.setSprint(s,false);window.NFReleaseInputs?.();touch=[0,0];")
p=r/'expansion.js'
edit(p,"return x;}\nfunction migrate(w)","""const finite=(v)=>Number.isFinite(v),coord=v=>v&&finite(v.x)&&finite(v.z),counts=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.values(o).every(v=>Number.isSafeInteger(v)&&v>=0);
if(!counts(x.inventory)||![x.hp,x.hunger,x.thirst,x.clock,x.xp,x.level].every(finite)||x.hp<0||x.hp>100||x.hunger<0||x.hunger>100||x.thirst<0||x.thirst>100||x.xp<0||x.level<1||!x.enemies.every(e=>coord(e)&&finite(e.hp)&&e.hp>=0)||!x.objects.every(coord)||!x.walls.every(coord))throw Error('Invalid numeric save data.');
for(const v of Object.values(x.regions)){if(!v||!coord(v)||!Array.isArray(v.objects)||!Array.isArray(v.enemies)||!Array.isArray(v.walls)||!v.objects.every(coord)||!v.enemies.every(e=>coord(e)&&finite(e.hp)&&e.hp>=0)||!v.walls.every(coord))throw Error('Invalid saved region.');}
return x;}
function migrate(w)""")
p=r/'index.html'
edit(p,'</body>','<script src="functional.js"></script></body>')
(r/'functional.js').write_text(Path('worlds-functional/functional.js').read_text())
