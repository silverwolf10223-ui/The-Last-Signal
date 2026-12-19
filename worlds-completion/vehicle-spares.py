from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
nf(r/'catalog.js','const recipes={','''for(const [id,name,weight] of [['vehicleBattery','Vehicle battery',5],['engineSpare','Engine repair components',4],['spareTire','Spare tire',5],['brakePads','Brake assembly',2],['trackSpare','Heavy track links',6]])item(id,name,'Material','Uncommon',weight,A);
const recipes={''')
p=r/'vehicles.js'
nf(p,"    if(type==='tank')Object.assign(v",'''    // Some parked civilian vehicles have a household or workplace key, not a spare in the car itself.
    if(s.world.genre==='apocalypse'&&!b.landmark&&!military&&nonce>.80)v.keySite=b.id;
    if(type==='tank')Object.assign(v''')
nf(p,"function search(s,v){if(!near(s,v)||v.searched||driver(s))return false;v.searched=true;v.key=true;const a=state(s);a.canFound=true;for(const id of ['cloth','wire','water'])if(C.allowed(s,C.items[id]))v.cargo[id]=1;return true;}","""function claimedKey(s,v){return !v.keySite||s.world.expeditionLoot?.claimed?.['b:'+v.keySite]===1;}
function keyHint(s,v){if(v.key||!v.keySite)return '';const m=/^map([0-2])_(-?\\d+)_(-?\\d+)/.exec(v.keySite);if(!m)return 'Check nearby storage for the key.';const b=M.generate(Number(m[1]),Number(m[2]),Number(m[3]),s.world.mapJourney.seed).buildings.find(b=>b.id===v.keySite);return 'Check storage in '+(b?.name||'the nearby building')+' for its key.';}
function recoverKeys(s,id){if(!s.world.survivalVehicles||typeof id!=='string'||!id.startsWith('b:'))return 0;let n=0;for(const v of Object.values(state(s).cars))if(!v.key&&v.keySite&&id==='b:'+v.keySite){v.key=true;n++;}return n;}
function search(s,v){if(!near(s,v)||v.searched||driver(s))return false;v.searched=true;v.key=v.key||claimedKey(s,v);const a=state(s);a.canFound=true;
 const cargo=s.world.genre==='apocalypse'?{car:['cloth','water','wire'],van:['water','ration','cloth','wire'],truck:['iron','wire','cloth','spareTire'],boxTruck:['iron','wood','wire','brakePads'],tractor:['seed','wire','wrench'],militaryTruck:['ration','wire','vehicleBattery'],tank:['iron','trackSpare','wire']}[v.type]:['cloth','wire','water'];
 for(const id of cargo)if(C.allowed(s,C.items[id]))v.cargo[id]=1;return true;}""")
nf(p,"if(expedition(s))state(s).seat=v.id;root.WorldMovement","if(v.key)v.locked=false;if(expedition(s))state(s).seat=v.id;root.WorldMovement")
a="function repair(s,v,part){"
s=p.read_text();i=s.index(a);j=s.index('function cargo(',i)
s=s[:i]+"""function repairPlan(s,v,part){
 if(!v||!parts.includes(part)||v[part]>=100)return null;
 const basic={battery:'wire',engine:'iron',body:'iron',brakes:'iron',tires:'cloth'}[part];
 let cost={[basic]:1},gain=15,hours=0,tool=['toolkit'];
 if(s.world.genre==='apocalypse'){
  tool=['toolkit','wrench'];
  if(v.type==='tank'){
   const heavy={engine:{engineSpare:1,iron:2},battery:{vehicleBattery:1,wire:2},tires:{trackSpare:1,iron:1},brakes:{brakePads:1,iron:1},body:{iron:3}};
   cost=heavy[part];gain={engine:24,battery:50,tires:25,brakes:25,body:18}[part];hours=2;tool=['toolkit'];
  }else if(part!=='body'&&v[part]<25){
   cost={engine:{engineSpare:1,iron:1},battery:{vehicleBattery:1,wire:1},tires:{spareTire:1,cloth:1},brakes:{brakePads:1,iron:1}}[part];gain=part==='battery'?50:35;hours=1;
  }
 }
 return {cost,tool,gain,hours,ready:tool.some(id=>s.inventory[id]>0)&&Object.entries(cost).every(([id,n])=>C.allowed(s,C.items[id])&&(s.inventory[id]||0)>=n)};
}
function repair(s,v,part){const plan=repairPlan(s,v,part);if(!near(s,v)||driver(s)||!plan?.ready)return false;
 // Check the complete repair bill before changing any inventory.
 for(const [item,n] of Object.entries(plan.cost))if(!C.drop(s,item,n))throw Error('Validated repair bill changed');
 v[part]=Math.min(100,v[part]+plan.gain);
 if(s.world.genre==='apocalypse'){root.WorldOverhaul?.skill(s,'mechanics',plan.hours?6:3);for(let i=0;i<plan.hours&&!s.dead;i++){S.hour(s.world,s);s.clock=(s.clock+1)%24;s.hunger=clamp(s.hunger-2,0,100);s.thirst=clamp(s.thirst-3,0,100);}}
 return true;
}
"""+s[j:];p.write_text(s)
nf(p,"function cargo(s,v,item,put){if(!near(s,v)||driver(s)||","function cargo(s,v,item,put){if(!near(s,v)||driver(s)||v.locked&&!v.key||")
nf(p,"&&typeof v.key==='boolean'&&typeof v.searched","&&(v.keySite===undefined||v.map!==undefined&&typeof v.keySite==='string'&&/^map[0-2]_-?\\d+_-?\\d+(?:_s[0-3]|_l0)?$/.test(v.keySite)&&Number(v.keySite[3])===v.map)&&typeof v.key==='boolean'&&typeof v.searched")
nf(p,"driver,search,enter,ignition","driver,search,keyHint,recoverKeys,repairPlan,enter,ignition")
p=r/'vehicles-ui.js'
nf(p,"sectionTitle(p,v.type[0].toUpperCase()+v.type.slice(1));","sectionTitle(p,({boxTruck:'Box truck',militaryTruck:'Military truck'})[v.type]||v.type[0].toUpperCase()+v.type.slice(1));")
nf(p,"V.parts.map(k=>k+' '+Math.round(v[k])+'%')","V.parts.map(k=>(v.type==='tank'?({tires:'tracks',body:'hull'})[k]||k:k)+' '+Math.round(v[k])+'%')")
nf(p,"p.append(action('Enter driver seat',()=>V.enter(s,v)));","""if(v.locked&&!v.key){para(p,v.searched?(V.keyHint(s,v)||'Find the vehicle key before driving.'):'Search the vehicle for a spare key.');}else p.append(action('Enter driver seat',()=>V.enter(s,v)));""")
nf(p,"for(const k of V.parts)if(v[k]<100)p.append(action('Repair '+k,()=>V.repair(s,v,k)));sectionTitle(p,'Trunk');","""for(const k of V.parts)if(v[k]<100){const plan=V.repairPlan(s,v,k);if(!plan)continue;const label=v.type==='tank'?({tires:'tracks',body:'hull'})[k]||k:k;const bill=Object.entries(plan.cost).map(([id,n])=>n+' × '+Catalog.items[id].name).join(', '),b=action('Repair '+label+' · +'+Math.min(plan.gain,100-v[k])+'%',()=>V.repair(s,v,k));para(p,bill+' · '+(plan.tool.length===1?'Toolkit':'Toolkit or wrench')+(plan.hours?' · '+plan.hours+' game hour'+(plan.hours>1?'s':''):''));b.disabled=!plan.ready;p.append(b);}sectionTitle(p,'Trunk');if(v.locked&&!v.key){para(p,'Locked — recover the key to access cargo.');p.append(btn('Return to world',closePanel));return;}""")
p=r/'expedition-content.js'
nf(p,"return [...facility.core,extra,...(v.landmark?[extra2]:[]),","return [...facility.core,extra,...(v.landmark?[extra2]:[]),...(v.facility==='military'?[['trackSpare',2]]:[]),...(['gas','industrial','military'].includes(v.facility)?[[['vehicleBattery','engineSpare','spareTire','brakePads',v.facility==='military'?'trackSpare':'engineSpare'][r],1]]:[]),")
nf(p,"const loot=[table[a],table[b]];", "const loot=[table[a],table[b]];if(type===1)loot.push([['vehicleBattery','engineSpare','spareTire','brakePads'][a],1]);")
nf(p,"return [list[n],...(p.building.landmark&&(h>>>8)%5===0?[list[(n+1)%list.length]]:[])];","""const spareKinds=['industrial','military','workshop','gas'].includes(p.building.kind)&&['toolrack','workbench','crate','pallet','locker'].includes(c.type);const spare=['vehicleBattery','engineSpare','spareTire','brakePads',p.building.kind==='military'?'trackSpare':'engineSpare'][(h>>>5)%5];
  return [list[n],...(p.building.landmark&&(h>>>8)%5===0?[list[(n+1)%list.length]]:[]),...(spareKinds&&(h>>>13)%3===0?[[spare,1]]:[])];""")
nf(p,"Object.assign(s.inventory,next);a.claimed[v.id]=1;","Object.assign(s.inventory,next);a.claimed[v.id]=1;const keys=root.WorldVehicles?.recoverKeys?.(s,v.id)||0;")
nf(p,"(fuel>0?', '+fuel.toFixed(1)+' fuel':'')+'.'","(fuel>0?', '+fuel.toFixed(1)+' fuel':'')+(keys?', recovered '+keys+' vehicle key'+(keys===1?'':'s'):'')+'.'")
nf(r/'item-art.js',"if(/toolkit|handsaw|sewingKit|wrench|hammer|cookingPot|fryingPan|canOpener/i.test(id))","if(/toolkit|handsaw|sewingKit|wrench|hammer|cookingPot|fryingPan|canOpener|vehicleBattery|engineSpare|spareTire|brakePads|trackSpare/i.test(id))")
shutil.copyfile(src/'vehicle-spares.test.cjs',Path('project/tests/vehicle-spares.test.cjs'))
# Existing contextual-loot and food-expiry tests retain their assertions while accounting for
# newly available context-specific mechanical spares and cargo access restrictions.
t=Path('project/tests/worlds-multi-container.test.cjs')
nf(t,"military:['boltAmmo','pistolAmmo','carbineAmmo','gloves','iron','wire','ration','bandage','helmet','cloth']","military:['boltAmmo','pistolAmmo','carbineAmmo','gloves','iron','wire','ration','bandage','helmet','cloth','vehicleBattery','engineSpare','spareTire','brakePads','trackSpare']")
nf(t,"gas:['food','water','cloth','ration','iron','wire','gloves','journal']","gas:['food','water','cloth','ration','iron','wire','gloves','journal','vehicleBattery','engineSpare','spareTire','brakePads']")
nf(Path('project/tests/remote-shelters.test.cjs'),"s.enemies=[];C.grant(s,'fish');Survival.sync(s);","s.enemies=[];assert(V.search(s,v));assert(v.key);C.grant(s,'fish');Survival.sync(s);")
