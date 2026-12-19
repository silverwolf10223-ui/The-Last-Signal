from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('catalog.js','// Fictional civilian and service firearm categories',"""item('leisureBook','Paperback novel','Tool / quest item','Common',.35,A);item('magazine','Magazine','Tool / quest item','Common',.16,A);
// Fictional civilian and service firearm categories""")
nf('item-art.js',"if(/journal/i.test(id))return 'journal';","if(/journal|leisureBook|magazine/i.test(id))return 'journal';")
# Panic and fatigue affect combat; sustained stress and low mood affect recovery.
nf('world-overhaul.js','function speedFactor(s){','''function mentalFactors(s){if(!isApoc(s))return {ranged:1,melee:1,recovery:1,sleep:1};const a=body(s),excess=(v,threshold)=>Math.max(0,(v-threshold)/(100-threshold));return {ranged:1-.27*excess(a.panic,25),melee:1-.12*excess(a.panic,40),recovery:Math.max(.65,1-.18*excess(a.stress,35)-.14*excess(a.depression,40)),sleep:Math.max(.72,1-.20*excess(a.stress,45)-.08*excess(a.panic,40))};}
function relax(s,id){if(!isApoc(s)||s.dead||!['quiet','leisureBook','magazine'].includes(id)||!root.Survival?.safe(s)||!location(s)&&!root.Survival?.nearCamp(s))return false;
 if(id!=='quiet'&&!consume(s,{[id]:1}))return false;const m=root.Simulation.init(s.world);root.Simulation.hour(s.world,s);s.clock=(s.clock+1)%24;s.hunger=clamp(s.hunger-2);s.thirst=clamp(s.thirst-3);if(s.dead)return false;
 const b=body(s),read=id!=='quiet';b.stress=clamp(b.stress-(read?14:10));b.panic=clamp(b.panic-12);b.boredom=clamp(b.boredom-(id==='leisureBook'?38:id==='magazine'?24:0));b.depression=clamp(b.depression-(read?6:2));root.Expansion?.hour(s.world,s,m,root.Game?.initial());return true;
}
function speedFactor(s){''')
nf('world-overhaul.js',"a.distance=Math.min(1e7,a.distance+distance);const key=","a.distance=Math.min(1e7,a.distance+distance);if(!s.enemies.some(e=>e.hp>0&&canSee(s,e)&&Math.hypot(e.x-s.x,e.z-s.z)<8)){const q=body(s);q.stress=clamp(q.stress-dt*.012);q.boredom=clamp(q.boredom-dt*.020);q.depression=clamp(q.depression-dt*.003);}const key=")
nf('world-overhaul.js',"if(q.kind==='cupboard'&&r>.7)items.sewingKit=1;","if(q.kind==='cupboard'&&r>.7)items.sewingKit=1;if(q.kind==='cupboard'&&r>.36&&r<.62)items.leisureBook=1;if(q.kind==='supply cabinet'&&r>.50&&r<.72)items.magazine=1;")
nf('combat-v2.js',"(root.PackTools?.damage(s,a?.id)??1));","(root.PackTools?.damage(s,a?.id)??1)*(root.WorldOverhaul?.mentalFactors?.(s)?.[isRanged?'ranged':'melee']??1));")
# Both valid and invalid combat-state stamina recovery share the same saved mood effect.
p=r/'combat-v2.js';s=p.read_text();a="dt*13*(root.Progression?.recovery(s)??1)";assert s.count(a)==2;p.write_text(s.replace(a,a+"*(root.WorldOverhaul?.mentalFactors?.(s)?.recovery??1)"))
nf('survival.js',"(mode(s)==='hardcore'?8:12),0,100);","(mode(s)==='hardcore'?8:12)*(root.WorldOverhaul?.mentalFactors?.(s)?.sleep??1),0,100);")
# Refrigerators expose specific food records and remain usable as unpowered storage.
nf('world-overhaul.js','function placeAction(s,action){','''function refrigeratorFoods(){return ['food','rawMeat','fish','cookedMeat','cookedFish',...(root.WorldPantry?.chilled||[])];}
function placeAction(s,action,selection){''')
nf('world-overhaul.js',"""case 'storeFood':{const id=['food','rawMeat','fish','cookedMeat','cookedFish',...(root.WorldPantry?.chilled||[])].find(k=>s.inventory[k]>0);if(!id||!power(s,p)||(p.fridge?.length||0)>=30)return false;const fresh=root.Survival?.fresh(s,id);if(!consume(s,{[id]:1}))return false;(p.fridge??=[]).push({id,hours:Math.max(0,fresh??24)});return true;}
 case 'takeFood':{const f=p.fridge?.shift();if(!f)return false;if(f.hours<=0){grant(s,'spoiledFood');return true;}if(!grant(s,f.id)){p.fridge.unshift(f);return false;}const ss=root.Survival?.sync(s),batch=ss?.pack?.[f.id]?.at(-1);if(batch)batch.expires=Math.min(batch.expires,h+f.hours);return true;}""","""case 'storeFood':{const foods=refrigeratorFoods(),id=selection===undefined?foods.find(k=>s.inventory[k]>0):selection;if(!foods.includes(id)||!s.inventory[id]||(p.fridge?.length||0)>=30)return false;const fresh=root.Survival?.fresh(s,id);if(!consume(s,{[id]:1}))return false;root.Survival?.sync(s);(p.fridge??=[]).push({id,hours:Math.max(0,fresh??24)});return true;}
 case 'takeFood':{const list=p.fridge;if(!list?.length)return false;const index=selection===undefined?0:list.map((f,i)=>({f,i})).filter(q=>q.f.id===selection).sort((a,b)=>a.f.hours-b.f.hours)[0]?.i;if(index===undefined)return false;const f=list[index],id=f.hours<=0?'spoiledFood':f.id;root.Survival?.sync(s);if(!grant(s,id))return false;list.splice(index,1);if(f.hours>0){const ss=root.Survival?.sync(s),batch=ss?.pack?.[f.id]?.at(-1);if(batch)batch.expires=Math.min(batch.expires,h+f.hours);}return true;}""")
nf('world-overhaul.js','limbs,skillNames,kinds,state,valid,body,skill','limbs,skillNames,kinds,state,valid,body,mentalFactors,relax,refrigeratorFoods,skill')
nf('world-overhaul-ui.js',"para(p,'Panic '+pct(b.panic)+' · Stress '+pct(b.stress)+' · Boredom '+pct(b.boredom)+' · Depression '+pct(b.depression));","""para(p,'Panic '+pct(b.panic)+' · Stress '+pct(b.stress)+' · Boredom '+pct(b.boredom)+' · Depression '+pct(b.depression));
const mf=O.mentalFactors(s);if(mf.ranged<.98||mf.recovery<.98||mf.sleep<.98)para(p,'Focus '+pct(mf.ranged*100)+' · Stamina recovery '+pct(mf.recovery*100)+' · Sleep quality '+pct(mf.sleep*100));
if((O.location(s)||Survival.nearCamp(s))&&Survival.safe(s)){if(b.stress>5||b.panic>5)action(p,'Quiet rest · 1 game hour',()=>O.relax(s,'quiet'),survival);for(const id of ['leisureBook','magazine'])if(s.inventory[id]>0)action(p,'Read '+Catalog.items[id].name+' · 1 game hour',()=>O.relax(s,id),survival);}""")
nf('world-overhaul-ui.js',"""['storeFood','Refrigerate one food item',O.power(s,a)],['takeFood','Take refrigerated food ('+(a.fridge?.length||0)+')',a.fridge?.length>0],""","")
nf('world-overhaul-ui.js',"action(p,t+Catalog.toolLabel(s,k,\"shelter\"),()=>O.placeAction(s,k),shelter);if(window.NFPantry","""action(p,t+Catalog.toolLabel(s,k,"shelter"),()=>O.placeAction(s,k),shelter);if(O.utilityNearby(s,'storeFood'))p.append(btn('Refrigerator · '+(a.fridge?.length||0)+'/30 portions',refrigerator));if(window.NFPantry""")
nf('world-overhaul-ui.js','function furniture(){','''function refrigerator(){const p=panel('Refrigerator'),q=O.place(s);if(!q||!O.utilityNearby(s,'storeFood')){para(p,'Approach a refrigerator.');p.append(btn('Back',shelter));return;}
 const a=q.p,list=a.fridge||[],now=O.power(s,a);para(p,(now?'Power on · slower spoilage':'Power off · normal spoilage')+' · '+list.length+'/30 portions');
 sectionTitle(p,'Stored food');const ids=[...new Set(list.map(f=>f.id))];if(!ids.length)para(p,'Empty');for(const id of ids){const parts=list.filter(f=>f.id===id),hours=Math.min(...parts.map(f=>f.hours));para(p,Catalog.items[id].name+' × '+parts.length+' · '+(hours<=0?'Oldest portion spoiled':'Oldest portion: '+Math.ceil(hours/(now?.18:1))+' game hours at current temperature'));action(p,'Take '+Catalog.items[id].name,()=>O.placeAction(s,'takeFood',id),refrigerator);}
 sectionTitle(p,'Perishable food in pack');for(const id of O.refrigeratorFoods())if(s.inventory[id]>0){const h=Survival.fresh(s,id);para(p,Catalog.items[id].name+' × '+s.inventory[id]+' · '+Math.ceil(h??0)+' game hours');const b=btn('Store '+Catalog.items[id].name,()=>{if(O.placeAction(s,'storeFood',id)){persist();refrigerator();}else toast('Storage is full or unsafe.');});b.disabled=list.length>=30;p.append(b);}p.append(btn('Back',shelter),btn('Return to world',closePanel));
}
function furniture(){''')
nf('world-overhaul-ui.js','survival,shelter,skills,quick,discovered};','survival,shelter,refrigerator,skills,quick,discovered};')
shutil.copyfile(src/'mood-refrigeration.test.cjs',Path('project/tests/mood-refrigeration.test.cjs'))
