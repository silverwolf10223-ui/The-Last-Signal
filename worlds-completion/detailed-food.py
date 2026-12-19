from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
shutil.copyfile(src/'world-pantry.js',r/'world-pantry.js')
shutil.copyfile(src/'pantry-ui.js',r/'pantry-ui.js')
nf('index.html','<script src="world-decay.js"></script>','<script src="world-decay.js"></script><script src="world-pantry.js"></script>')
nf('index.html','<script src="world-overhaul-ui.js"></script>','<script src="world-overhaul-ui.js"></script><script src="pantry-ui.js"></script>')
# Each food has its own real inventory identity, actual weight and spoilage lifetime.
nf('catalog.js','item("spoiledFood",','''for(const [id,name,weight] of [['canBeans','Sealed canned beans',.45],['canTuna','Sealed canned tuna',.26],['canPeaches','Sealed canned peaches',.42],['dryRice','Dry rice',.4],['dryPasta','Dry pasta',.3]])item(id,name,'Material','Common',weight,A);
for(const [id,name,weight,amount] of [['crackers','Crackers',.18,18],['potato','Potato',.22,11],['carrot','Carrot',.13,8],['apple','Apple',.18,14],['bread','Bread',.28,22],['milk','Milk',.5,22],['openedBeans','Opened beans',.4,32],['openedTuna','Opened tuna',.2,30],['openedPeaches','Opened peaches',.38,24],['vegetableSoup','Vegetable soup',.72,45],['meatStew','Hearty meat stew',.85,65],['tunaPasta','Tuna pasta',.6,64],['riceBeans','Rice and beans',.66,55],['scrambledEggs','Scrambled eggs',.28,31],['friedFish','Pan-fried fish and potato',.6,58]])item(id,name,'Consumable','Common',weight,A,{effect:'hunger',amount});
for(const [id,name,weight] of [['canOpener','Can opener',.12],['cookingPot','Cooking pot',.9],['fryingPan','Frying pan',.8]])item(id,name,'Tool / quest item','Common',weight,A);
item("spoiledFood",''')
nf('survival.js',"const lifetime={egg:72,","const lifetime={potato:240,carrot:168,apple:168,bread:72,milk:24,openedBeans:24,openedTuna:12,openedPeaches:24,vegetableSoup:18,meatStew:18,tunaPasta:18,riceBeans:18,scrambledEggs:12,friedFish:18,egg:72,")
# Only fresh and cooked ingredients need cold storage; sealed and dry pantry items need no artificial refrigerator.
nf('world-overhaul.js',"const id=['food','rawMeat','fish','cookedMeat','cookedFish'].find","const id=['food','rawMeat','fish','cookedMeat','cookedFish',...(root.WorldPantry?.chilled||[])].find")
nf('world-overhaul.js',"v.fridge.every(f=>['food','rawMeat','fish','cookedMeat','cookedFish'].includes(f.id)","v.fridge.every(f=>['food','rawMeat','fish','cookedMeat','cookedFish',...(root.WorldPantry?.chilled||[])].includes(f.id)")
nf('expedition-content.js',"const loot=secondarySupplies(s.world.mapJourney,p,c);","let loot=secondarySupplies(s.world.mapJourney,p,c);")
nf('expedition-content.js',"const next={...s.inventory},tmp={...s,inventory:next};","loot=root.WorldPantry?.loot(s,c.id,p.building.kind,c.type,loot)||loot;const next={...s.inventory},tmp={...s,inventory:next};")
nf('expedition-content.js',"const loot=supplies(s.world.mapJourney,v),next={...s.inventory};","const base=supplies(s.world.mapJourney,v),loot=root.WorldPantry?.loot(s,v.id,v.facility,'primary',base)||base,next={...s.inventory};")
# Add appropriate ingredients to real town kitchen cupboards (never as floor pickups).
nf('world-overhaul.js',"function stockContainer(s,q,items){if(!isApoc(s))return;","function stockContainer(s,q,items){if(!isApoc(s))return;if(q.kind==='cupboard'&&!/^[bc]:/.test(q.key)){const a=root.WorldPantry?.loot(s,q.key,'home','cupboard',Object.entries(items));if(a){for(const k of Object.keys(items))delete items[k];for(const [k,n] of a)items[k]=(items[k]||0)+n;}}")
nf('settlement.js',"p.crop.growth<12||!C.grant(s,'food',3)","p.crop.growth<12||!C.grant(s,s.world.genre==='apocalypse'&&root.WorldPantry?root.WorldPantry.harvest(s,p):'food',3)")
nf('item-art.js',"if(/food|meat|bread|berry|meal/i.test(id))return 'food';","if(/food|meat|bread|berry|meal|potato|carrot|apple|milk|beans|tuna|peaches|crackers|pasta|rice|soup|scrambledEggs|friedFish/i.test(id))return 'food';")
# Keep the kitchen panel and the general survival panel concise, with one entry to actual recipes.
nf('world-overhaul-ui.js',"p.append(btn('Shelter utilities',shelter),","if(window.NFPantry)p.append(btn('Cooking & food preparation',NFPantry));p.append(btn('Shelter utilities',shelter),")
nf('world-overhaul-ui.js',"for(const [k,t,show] of list)if(show&&O.utilityNearby(s,k))action(p,t,()=>O.placeAction(s,k),shelter);","for(const [k,t,show] of list)if(show&&O.utilityNearby(s,k))action(p,t,()=>O.placeAction(s,k),shelter);if(window.NFPantry&&Survival.cooking(s))p.append(btn('Cook ingredient-based meals',NFPantry));")
shutil.copyfile(src/'detailed-food.test.cjs',Path('project/tests/detailed-food.test.cjs'))
