from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:120]);p.write_text(s.replace(a,b,1))
p=r/'world-overhaul.js'
nf(p,"function rank(s,key){return Math.min(10,Math.floor(Math.sqrt((state(s).skills[key]||0)/8)));}","""function rank(s,key){return Math.min(10,Math.floor(Math.sqrt((state(s).skills[key]||0)/8)));}
function practicalRank(s,key){return isApoc(s)&&skillNames.includes(key)?rank(s,key):0;}
function workHours(s,amount,effort=0){
 if(!isApoc(s)||!Number.isInteger(amount)||amount<1||amount>8||s.dead)return false;
 const sim=root.Simulation;if(!sim)return false;
 for(let i=0;i<amount&&!s.dead;i++){
  sim.hour(s.world,s);s.clock=(s.clock+1)%24;s.hunger=clamp(s.hunger-2);s.thirst=clamp(s.thirst-3);
  if(!s.hunger||!s.thirst){s.hp=clamp(s.hp-2);if(s.hp<=0)s.dead=true;}
  root.Expansion?.hour?.(s.world,s,sim.init(s.world),root.Game?.initial?.());
  if(effort>0)body(s).fatigue=clamp(body(s).fatigue+effort);
 }
 return true;
}
function treatmentBonus(s){const n=practicalRank(s,'medical');return {severity:n*.6,infection:n*.35};}""")
nf(p,"w.infection=Math.max(0,w.infection-(id==='bandage'?3:18));w.severity=Math.max(0,w.severity-(id==='bandage'?3:12));","const bonus=treatmentBonus(s);w.infection=Math.max(0,w.infection-(id==='bandage'?3:18)-bonus.infection);w.severity=Math.max(0,w.severity-(id==='bandage'?3:12)-bonus.severity);")
nf(p,"w.infection=Math.max(0,w.infection-(item==='medkit'?18:3));w.severity=Math.max(0,w.severity-(item==='medkit'?12:3));","const bonus=treatmentBonus(s);w.infection=Math.max(0,w.infection-(item==='medkit'?18:3)-bonus.infection);w.severity=Math.max(0,w.severity-(item==='medkit'?12:3)-bonus.severity);")
nf(p,'*(profile(s).trait==="Athletic"?.72:1));a.boredom','*(profile(s).trait==="Athletic"?.72:1)*(1-.025*practicalRank(s,"fitness")));a.boredom')
nf(p,"function study(s,key){if(!isApoc(s)||!skillNames.includes(key)||s.dead||!location(s)||s.enemies.some(e=>e.hp>0&&canSee(s,e)&&Math.hypot(s.x-e.x,s.z-e.z)<5))return false;const id='manual'+key[0].toUpperCase()+key.slice(1);if(!consume(s,{[id]:1}))return false;skill(s,key,12);return true;}","""function study(s,key){if(!isApoc(s)||!skillNames.includes(key)||rank(s,key)>=10||s.dead||!root.Simulation||!location(s)||s.enemies.some(e=>e.hp>0&&canSee(s,e)&&Math.hypot(s.x-e.x,s.z-e.z)<5))return false;const id='manual'+key[0].toUpperCase()+key.slice(1);if(!consume(s,{[id]:1}))return false;workHours(s,1);if(!s.dead)skill(s,key,12);return true;}""")
nf(p,"foodPoison,place,secured,","foodPoison,practicalRank,workHours,place,secured,")
p=r/'vehicles.js'
nf(p,"return {cost,tool,gain,hours,ready:","gain+=root.WorldOverhaul?.practicalRank?.(s,'mechanics')??0;return {cost,tool,gain,hours,ready:")
nf(p,"if(s.world.genre==='apocalypse'){root.WorldOverhaul?.skill(s,'mechanics',plan.hours?6:3);for(let i=0;i<plan.hours&&!s.dead;i++){S.hour(s.world,s);s.clock=(s.clock+1)%24;s.hunger=clamp(s.hunger-2,0,100);s.thirst=clamp(s.thirst-3,0,100);}}","""if(s.world.genre==='apocalypse'){root.WorldOverhaul?.skill(s,'mechanics',plan.hours?6:3);if(plan.hours){if(!root.WorldOverhaul?.workHours?.(s,plan.hours,4))for(let i=0;i<plan.hours&&!s.dead;i++){S.hour(s.world,s);s.clock=(s.clock+1)%24;s.hunger=clamp(s.hunger-2,0,100);s.thirst=clamp(s.thirst-3,0,100);if(!s.hunger||!s.thirst){s.hp=Math.max(0,s.hp-2);if(!s.hp)s.dead=true;}}}}""")
nf(r/'catalog.js',"condition(s,id)+35+(root.Progression?.repairBonus(s)??0)","condition(s,id)+35+(root.Progression?.repairBonus(s)??0)+2*(root.WorldOverhaul?.practicalRank?.(s,aSkill(id))??0)")
nf(r/'settlement.js',"root.WorldPantry.harvest(s,p):'food',3)","root.WorldPantry.harvest(s,p):'food',3+Math.floor((root.WorldOverhaul?.practicalRank?.(s,'farming')??0)/3))")
nf(r/'settlement.js',"integrity(p)+30);if(s.world.genre","integrity(p)+30+2*(root.WorldOverhaul?.practicalRank?.(s,'carpentry')??0));if(s.world.genre")
nf(r/'movement.js',"i.stamina-26*clamp(dt,0,.15)","i.stamina-26*clamp(dt,0,.15)*(1-.025*(root.WorldOverhaul?.practicalRank?.(s,'fitness')??0))")
nf(r/'combat-v2.js',"*(root.WorldOverhaul?.mentalFactors?.(s)?.[isRanged?'ranged':'melee']??1));","*(root.WorldOverhaul?.mentalFactors?.(s)?.[isRanged?'ranged':'melee']??1)*(1+.015*(root.WorldOverhaul?.practicalRank?.(s,'combat')??0)));")
nf(r/'combat-v2.js',"return {performed:true,hit:true,target:e,killed,","if(s.world.genre==='apocalypse')root.WorldOverhaul?.skill?.(s,'combat',2);return {performed:true,hit:true,target:e,killed,")
nf(r/'render.js',"window.WorldOverhaul.skill(s,'combat',2);window.WorldOverhaul.blood","window.WorldOverhaul.blood")
nf(r/'world-wildlife.js',"const info=kinds[q.kind];if(!C.grant(s,'rawMeat',info.meat))","const info=kinds[q.kind],meat=info.meat+(info.meat>1?Math.floor((root.WorldOverhaul?.practicalRank?.(s,'foraging')??0)/5):0);if(!C.grant(s,'rawMeat',meat))")
nf(r/'world-wildlife.js',"+info.meat+' raw meat'","+meat+' raw meat'")
nf(r/'world-pantry.js',"function cook(s,id){","""function servings(s,id){return ['vegetableSoup','meatStew','tunaPasta','riceBeans'].includes(id)?1+Math.floor((root.WorldOverhaul?.practicalRank?.(s,'cooking')??0)/5):1;}
function cook(s,id){""")
nf(r/'world-pantry.js',"if(!C.grant(s,q.result))return false;","if(!C.grant(s,q.result,servings(s,id)))return false;")
nf(r/'world-pantry.js',"const api={","const api={servings,")
nf(r/'pantry-ui.js',"const line=q.name+' · '+Object.entries","const line=q.name+' · '+P.servings(s,id)+' serving'+(P.servings(s,id)===1?'':'s')+' · '+Object.entries")
nf(r/'world-overhaul-ui.js',"para(p,'Skills improve through practice. Training manuals can be found in appropriate furniture. Read a manual while safely indoors.');for(const k of O.skillNames){para(p,label(k)+' · Level '+O.rank(s,k)+' / 10');const id='manual'+k[0].toUpperCase()+k.slice(1);if(s.inventory[id]>0)action(p,'Study '+Catalog.items[id].name,()=>O.study(s,k),skills);}","""para(p,'Practice improves each skill. Study manuals indoors when safe.');const benefits={carpentry:'More effective structural repairs',mechanics:'More effective vehicle and equipment repairs',medical:'Improved wound treatment',cooking:'Extra portions from batch meals at levels 5 and 10',farming:'Larger harvests at levels 3, 6 and 9',foraging:'More meat from large prey at levels 5 and 10',combat:'Higher attack effectiveness',fitness:'Less fatigue and sprint stamina use',tailoring:'More effective clothing repairs'};for(const k of O.skillNames){const n=O.rank(s,k);para(p,label(k)+' · Level '+n+' / 10');para(p,benefits[k]).className='muted';const id='manual'+k[0].toUpperCase()+k.slice(1);if(n<10&&s.inventory[id]>0)action(p,'Study '+Catalog.items[id].name+' · 1 game hour',()=>O.study(s,k),skills);}""")
shutil.copyfile(src/'practical-skills.test.cjs',Path('project/tests/practical-skills.test.cjs'))
