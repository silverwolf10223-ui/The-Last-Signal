from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:120]);p.write_text(s.replace(a,b,1))
p=r/'catalog.js'
nf(p,"const recipes={","""for(const [id,name] of [['carrotSeed','Carrot seeds'],['potatoSeed','Seed potatoes'],['cabbageSeed','Cabbage seeds'],['cornSeed','Corn seeds'],['salt','Preserving salt']])item(id,name,'Material','Common',.18,A);
item('cabbage','Cabbage','Consumable','Common',.38,A,{effect:'hunger',amount:18});item('corn','Corn','Consumable','Common',.24,A,{effect:'hunger',amount:17});
const recipes={""")
p=r/'survival.js'
nf(p,"const lifetime={potato:240,carrot:168,","const lifetime={potato:240,carrot:168,cabbage:120,corn:96,")
p=r/'world-pantry.js'
nf(p,"const chilled=['potato','carrot','apple'","const chilled=['potato','carrot','cabbage','corn','apple'")
nf(p,"fresh=['potato','carrot','apple'","fresh=['potato','carrot','cabbage','corn','apple'")
nf(p,"if(kitchen&&n%4!==0)out.push([['canOpener','cookingPot','fryingPan'][n%3],1]);","""if(kitchen&&n%4!==0)out.push([['canOpener','cookingPot','fryingPan'][n%3],1]);
 if(!cold&&['home','store','mall','gas'].includes(facility)&&['cupboard','shelf','counter','primary'].includes(kind)&&n%3===0)out.push(['salt',1+(n%2)]);
 if((kitchen||facility==='store'&&!cold)&&n%4===0)out.push([['carrotSeed','potatoSeed','cabbageSeed','cornSeed'][Math.floor(n/4)%4],1]);""")
nf(p,"function harvest(s,plot){return hash","function harvest(s,plot){return ({carrot:'carrot',potato:'potato',cabbage:'cabbage',corn:'corn'})[plot.crop?.kind]|| (hash")
nf(p,"%2?'carrot':'potato';}","%2?'carrot':'potato');}")
p=r/'settlement.js'
a="function plant(s,id){"
s=p.read_text();i=s.index(a);j=s.index('function ',s.index('function harvest(s,id)',i)+10)
s=s[:i]+"""const crops={mixed:{seed:'seed',label:'Mixed vegetables',hours:12,sow:['Spring','Summer','Autumn']},carrot:{seed:'carrotSeed',label:'Carrots',hours:30,sow:['Spring','Autumn']},potato:{seed:'potatoSeed',label:'Potatoes',hours:40,sow:['Spring','Summer']},cabbage:{seed:'cabbageSeed',label:'Cabbage',hours:36,sow:['Spring','Autumn']},corn:{seed:'cornSeed',label:'Corn',hours:48,sow:['Spring','Summer']}};
function cropInfo(crop){return crops[crop?.kind||'mixed']||crops.mixed;}
function cropTarget(crop){return cropInfo(crop).hours;}
function cropOptions(s){const season=S.init(s.world).season;return Object.entries(crops).filter(([key,q])=>s.world.genre==='apocalypse'||key==='mixed').filter(([key,q])=>s.inventory[q.seed]>0).map(([kind,q])=>({kind,...q,available:s.world.genre!=='apocalypse'||q.sow.includes(season)}));}
function plant(s,id,kind='mixed'){const p=nearby(s,id),q=crops[kind];if(!q||!p||p.kind!=='garden'||p.crop||s.world.genre!=='apocalypse'&&kind!=='mixed'||s.world.genre==='apocalypse'&&!q.sow.includes(S.init(s.world).season)||!spend(s,{[q.seed]:1}))return false;p.crop={growth:0,water:0,...(kind==='mixed'?{}:{kind})};if(s.world.genre==="apocalypse")root.WorldOverhaul?.skill(s,"farming",2);region(s).revision++;return true;}
function water(s,id){const p=nearby(s,id);if(!p||p.kind!=='garden'||!p.crop||p.crop.growth>=cropTarget(p.crop)||p.crop.water>=6||!spend(s,{water:1}))return false;p.crop.water+=6;region(s).revision++;return true;}
function harvest(s,id){const p=nearby(s,id);if(!p||p.kind!=='garden'||!p.crop||p.crop.growth<cropTarget(p.crop)||!C.grant(s,s.world.genre==='apocalypse'&&root.WorldPantry?root.WorldPantry.harvest(s,p):'food',3+Math.floor((root.WorldOverhaul?.practicalRank?.(s,'farming')??0)/3)))return false;p.crop=null;if(s.world.genre==="apocalypse")root.WorldOverhaul?.skill(s,"farming",4);region(s).revision++;return true;}
"""+s[j:];p.write_text(s)
nf(p,"if(!p.crop||p.crop.growth>=12)continue;const season=S.init(s.world).season,growth=s.world.genre!==\"apocalypse\"||!root.WorldOverhaul?1:season===\"Winter\"?0:season===\"Autumn\"?.5:1;const n=Math.min(Math.floor(delta*growth+(growth===.5&&h%2===0?.5:0)),p.crop.water,12-p.crop.growth);if(n>0){const prev=Math.floor(p.crop.growth/4);p.crop.growth+=n;p.crop.water-=n;if(Math.floor(p.crop.growth/4)!==prev)r.revision++;}","""if(!p.crop||p.crop.growth>=cropTarget(p.crop))continue;const sim=S.init(s.world),season=sim.season,target=cropTarget(p.crop),apoc=s.world.genre==='apocalypse',kind=p.crop.kind||'mixed';let growth=!apoc?1:season==='Winter'?0:season==='Autumn'&&!['carrot','cabbage'].includes(kind)?.5:kind==='corn'&&season==='Spring'?.5:1;
 if(apoc&&['Rain','Storm'].includes(sim.weather))p.crop.water=Math.min(12,p.crop.water+delta*3);
 const n=Math.min(Math.floor(delta*growth+(growth===.5&&h%2===0?.5:0)),p.crop.water,target-p.crop.growth);if(n>0){const prev=Math.floor(p.crop.growth*3/target);p.crop.growth+=n;p.crop.water-=n;if(Math.floor(p.crop.growth*3/target)!==prev)r.revision++;}""")
nf(p,"p.crop.growth<=12&&Number.isFinite(p.crop.water)","p.crop.growth<=cropTarget(p.crop)&&(p.crop.kind===undefined||Object.hasOwn(crops,p.crop.kind)&&p.crop.kind!=='mixed'&&s.world.genre==='apocalypse')&&Number.isFinite(p.crop.water)")
nf(p,"const api={remoteBuildings,","const api={cropInfo,cropTarget,cropOptions,remoteBuildings,")
p=r/'settlement-ui.js'
nf(p,"if(q.kind==='garden'){para(p,q.crop?'Growth '+q.crop.growth+'/12 hours · Water '+q.crop.water+' hours':'Unplanted');if(!q.crop)p.append(btn('Plant seeds',()=>act(T.plant,'Seeds planted.')));else if(q.crop.growth>=12)p.append(btn('Harvest crop',()=>act(T.harvest,'Harvested food.')));else p.append(btn('Water crop',()=>act(T.water,'Watered crop.')));}","""if(q.kind==='garden'){const info=T.cropInfo(q.crop),target=T.cropTarget(q.crop),season=Simulation.init(s.world).season;para(p,q.crop?info.label+' · Growth '+q.crop.growth+'/'+target+' hours · Water '+q.crop.water+' hours'+(season==='Winter'&&s.world.genre==='apocalypse'?' · Dormant in winter':''):'Unplanted · '+season);if(!q.crop){const options=T.cropOptions(s);if(!options.length)para(p,'Find seeds in food stores or household storage.');for(const crop of options){const b=btn('Plant '+crop.label+' · '+crop.hours+' growth hours',()=>act((s,id)=>T.plant(s,id,crop.kind),'Seeds planted.'));b.disabled=!crop.available;if(!crop.available)para(p,'Plant '+crop.label.toLowerCase()+' in '+crop.sow.join(' or ')+'.');p.append(b);}}else if(q.crop.growth>=target)p.append(btn('Harvest '+info.label,()=>act(T.harvest,'Harvested food.')));else p.append(btn('Water crop',()=>act(T.water,'Watered crop.')));}""")
p=Path('project/tools/visual-runtime.mjs')
nf(p,'if(p.crop)for(let i=0;i<6;i++)shape(parent,leafGeo,materials.grass,x+(i%3-1)*.52,.18+p.crop.growth*.018,z+(i<3?-.36:.36),.18,.20+p.crop.growth*.04,.18);','if(p.crop){const growth=12*Math.min(1,p.crop.growth/window.Settlement.cropTarget(p.crop));for(let i=0;i<6;i++)shape(parent,leafGeo,materials.grass,x+(i%3-1)*.52,.18+growth*.018,z+(i<3?-.36:.36),.18,.20+growth*.04,.18);}')
p=r/'world-overhaul.js'
nf(p,"case 'preserve':{const ingredient=s.inventory.cookedMeat>0?'cookedMeat':'cookedFish';if(!power(s,p)||!consume(s,{[ingredient]:1,cloth:1}))return false;grant(s,ingredient==='cookedMeat'?'preservedMeat':'preservedFish');skill(s,'cooking',4);break;}","""case 'preserve':{const ingredient=s.inventory.cookedMeat>0?'cookedMeat':'cookedFish',fresh=root.Survival?.fresh(s,ingredient);if(!power(s,p)||fresh!==undefined&&fresh!==null&&fresh<=0||!consume(s,{[ingredient]:1,salt:1}))return false;grant(s,ingredient==='cookedMeat'?'preservedMeat':'preservedFish');root.Survival?.sync(s);skill(s,'cooking',4);break;}""")
nf(r/'world-overhaul-ui.js',"Preserve cooked meat or fish · 1 cloth","Preserve cooked meat or fish · 1 salt")
nf(r/'item-art.js',"berry|meal|potato|carrot|apple","berry|meal|potato|carrot|cabbage|corn|apple")
# Update the prior preservation test for the approved ingredient-dependent system.
nf(Path('project/tests/survival-polish.test.cjs'),"cookedMeat:1,cloth:1,rawMeat:1","cookedMeat:1,salt:1,rawMeat:1")
shutil.copyfile(src/'seasonal-produce.test.cjs',Path('project/tests/seasonal-produce.test.cjs'))
