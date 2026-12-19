from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion');tests=Path('project/tests')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('catalog.js','// Fictional civilian and service firearm categories',"""for(const [id,name,weight] of [['hammer','Claw hammer',.65],['handsaw','Hand saw',.55],['sewingKit','Sewing kit',.12],['wrench','Adjustable wrench',.45]])item(id,name,'Tool / quest item','Common',weight,A);
// Fictional civilian and service firearm categories""")
nf('catalog.js','function craft(s,id){if(id==="towStrap"&&!has(s,"toolkit"))return false;',"""// The comprehensive repair toolkit can substitute for specific hand tools; tools are not consumed.
function requiredTools(s,id,mode='craft'){
 if(s.world.genre!=='apocalypse')return [];
 let list;
 if(mode==='build'||mode==='barrier')list=id==='garden'?[]:['hammer','handsaw'];
 else if(mode==='shelter')list=['lock','wall','board','collector','trap'].includes(id)?['hammer','handsaw']:[];
 else if(mode==='repair'){const a=items[id];list=a?.type==='Equipment'?(['helmet','sentinelArmor','hazmat'].includes(id)?['wrench','hammer']:['sewingKit']):a?.ammoType?['wrench']:id==='spear'||id==='club'||id==='bat'?['handsaw','knife']:['hammer','wrench'];}
 else if(mode==='bench')list=['backpack','gloves'].includes(id)?['sewingKit']:['wrench','hammer'];
 else list={coat:['sewingKit'],tent:['sewingKit'],knife:['hammer'],axe:['hammer'],boltAmmo:['hammer','handsaw'],fishingRod:['knife','handsaw'],lantern:['wrench'],towStrap:['wrench']}[id]||[];
 return list.length?[...list,'toolkit']:[];
}
function toolsAvailable(s,id,mode='craft'){const a=requiredTools(s,id,mode);return !a.length||a.some(k=>has(s,k));}
function toolLabel(s,id,mode='craft'){const a=requiredTools(s,id,mode);return a.length?' · '+a.map(k=>items[k].name).join(' or '):'';}
function craft(s,id){if(!toolsAvailable(s,id))return false;""")
nf('catalog.js','function repair(s,id){if(s.dead)return false;','function repair(s,id){if(s.dead||!toolsAvailable(s,id,"repair"))return false;')
nf('catalog.js','condition,wearArmor,repairCost,repair};','condition,wearArmor,repairCost,repair,requiredTools,toolsAvailable,toolLabel};')
nf('settlement.js','if(!d||!canPlace(s,p)||!spend(s,d.cost))','if(!d||!C.toolsAvailable(s,kind,"build")||!canPlace(s,p)||!spend(s,d.cost))')
nf('settlement.js',"if(!p||!['fence','gate','shelter','store'].includes(p.kind)||p.level>=3","if(!p||!C.toolsAvailable(s,p.kind,'barrier')||!['fence','gate','shelter','store'].includes(p.kind)||p.level>=3")
nf('settlement.js','if(!recipe||!bench(s)||!C.allowed(s,C.items[id])','if(!recipe||!C.toolsAvailable(s,id,"bench")||!bench(s)||!C.allowed(s,C.items[id])')
nf('settlement.js',"if(!p||!['fence','gate'].includes(p.kind)||integrity(p)>=maxIntegrity(p)","if(!p||!C.toolsAvailable(s,p.kind,'barrier')||!['fence','gate'].includes(p.kind)||integrity(p)>=maxIntegrity(p)")
# Existing standalone tests sometimes load this module without a browser-global Catalog.
nf('world-overhaul.js',"if(!utilityNearby(s,action))return false;","if(!utilityNearby(s,action)||root.Catalog&&!root.Catalog.toolsAvailable(s,action,'shelter'))return false;")
nf('world-overhaul.js',"if(q.kind==='tool cabinet'&&r>.65)items.flashlight=1;","if(q.kind==='tool cabinet')items[['hammer','handsaw','wrench'][Math.min(2,Math.floor(r*3))]]=1;if(q.kind==='cupboard'&&r>.7)items.sewingKit=1;if(q.kind==='tool cabinet'&&r>.65)items.flashlight=1;")
# Household furniture and industrial tool racks have appropriate tools. No scattered ground pickups.
nf('expedition-content.js',"loot=root.WorldPantry?.loot(s,c.id,p.building.kind,c.type,loot)||loot;","""if(['toolrack','workbench'].includes(c.type)&&['industrial','workshop','home'].includes(p.building.kind)){const tools=['hammer','handsaw','wrench'];loot.push([tools[(c.id.length+s.world.seed)%3],1]);}if(c.type==='closet'&&p.building.kind==='home'&&(c.id.length+s.world.seed)%4===0)loot.push(['sewingKit',1]);loot=root.WorldPantry?.loot(s,c.id,p.building.kind,c.type,loot)||loot;""")
nf('item-art.js',"if(/toolkit/i.test(id))return 'toolkit';","if(/toolkit|handsaw|sewingKit|wrench|hammer|cookingPot|fryingPan|canOpener/i.test(id))return 'toolkit';")
nf('render.js',"if(a&&!Catalog.allowed(s,a))continue;para(p,(a?.name||k)+' — '+Object.entries(r).map(([i,n])=>n+' '+(Catalog.items[i]?.name||i)).join(', '));","if(a&&!Catalog.allowed(s,a)||k==='wall'&&s.world.genre==='apocalypse')continue;para(p,(a?.name||k)+' — '+Object.entries(r).map(([i,n])=>n+' '+(Catalog.items[i]?.name||i)).join(', ')+Catalog.toolLabel(s,k));")
nf('render.js',"'Not enough materials or unavailable.'):Game.craft", "'Missing tools, materials or unavailable recipe.'):Game.craft")
nf('render.js',"""persist();crafting()}))}}$('craft').onclick=crafting;""","""persist();crafting()}))}if(s.world.genre==='apocalypse')p.append(btn('Build structures',()=>NFConstruction()));}$('craft').onclick=crafting;""")
nf('settlement-ui.js',"""join(' + '),b=btn('Build '+label""","""join(' + ')+Catalog.toolLabel(s,k,'build'),b=btn('Build '+label""")
nf('settlement-ui.js','b.disabled=!T.canPlace(s,q)||','b.disabled=!Catalog.toolsAvailable(s,k,"build")||!T.canPlace(s,q)||')
nf('settlement-ui.js',"Placement blocked or materials missing.","Placement blocked or materials/tools missing.")
nf('settlement-ui.js',"'Repair barrier · 1 wood'","'Repair barrier · 1 wood'+Catalog.toolLabel(s,q.kind,'barrier')")
nf('settlement-ui.js',"'Upgrade '+T.defs[q.kind].name,","'Upgrade '+T.defs[q.kind].name+Catalog.toolLabel(s,q.kind,'barrier'),")
nf('settlement-ui.js',"a.name+' · '+Object.entries(cost).map(([k,n])=>n+' '+Catalog.items[k].name).join(' + ')", "a.name+' · '+Object.entries(cost).map(([k,n])=>n+' '+Catalog.items[k].name).join(' + ')+Catalog.toolLabel(s,id,'bench')")
nf('settlement-ui.js','b.disabled=Object.entries(cost).some','b.disabled=!Catalog.toolsAvailable(s,id,"bench")||Object.entries(cost).some')
nf('world-overhaul-ui.js','action(p,t,()=>O.placeAction(s,k),shelter);if(window.NFPantry','action(p,t+Catalog.toolLabel(s,k,"shelter"),()=>O.placeAction(s,k),shelter);if(window.NFPantry')
nf('pack-ui.js',"C.items[k].name).join(' + '),()=>{if(C.repair(s,a.id))","C.items[k].name).join(' + ')+C.toolLabel(s,a.id,'repair'),()=>{if(C.repair(s,a.id))")
nf('pack-ui.js',"Missing repair materials.","Missing repair tools or materials.")
nf('functional.js',"v+' '+Catalog.items[k].name).join(' + '),b=btn('Repair +35%","v+' '+Catalog.items[k].name).join(' + ')+Catalog.toolLabel(s,id,'repair'),b=btn('Repair +35%")
nf('functional.js',"b.disabled=s.dead||Object.entries(cost)","b.disabled=s.dead||!Catalog.toolsAvailable(s,id,'repair')||Object.entries(cost)")
# Fixtures that explicitly build with supplied materials must now provide a real tool.
def nt(f,a,b):
 p=tests/f;s=p.read_text();assert a in s,(f,a);p.write_text(s.replace(a,b,1))
nt('survival-systems.test.cjs','wood:30,wire:5,liveHen:1,seed:2,water:2','wood:30,wire:5,toolkit:1,liveHen:1,seed:2,water:2')
nt('world-overhaul.test.cjs','s.inventory.wood=10;s.inventory.iron=10;','s.inventory.wood=10;s.inventory.iron=10;s.inventory.hammer=1;')
shutil.copyfile(src/'work-tools.test.cjs',tests/'work-tools.test.cjs')
