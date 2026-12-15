from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'catalog.js'
edit(p,"for(const [id,name,rarity,weight,damage,range,genres]","item('cookedFish','Cooked fish','Consumable','Common',.45,all,{effect:'hunger',amount:48});\nfor(const [id,name,rarity,weight,damage,range,genres]")
edit(p,"if(target[a.effect]>=100)return false;target[a.effect]=clamp(target[a.effect]+a.amount,0,100);drop(s,id);return true;","if(target[a.effect]>=100&&!root.Survival?.medicalNeeded(s,id))return false;target[a.effect]=clamp(target[a.effect]+a.amount,0,100);drop(s,id);root.Survival?.medicalEffect(s,id);return true;")
p=r/'simulation.js'
edit(p,"if(m.injuries.fracture>0)m.injuries.fracture=Math.max(0,m.injuries.fracture-1);","if(!root.Survival&&m.injuries.fracture>0)m.injuries.fracture=Math.max(0,m.injuries.fracture-1);")
edit(p,"function hour(w,s){const m=init(w);m.hour++;","function hour(w,s){const m=init(w);root.Survival?.sync(s);m.hour++;")
edit(p,"m.needs.temperature=37+(m.weather==='Snow'?-1:0);","if(!root.Survival)m.needs.temperature=37+(m.weather==='Snow'?-1:0);")
edit(p,"if(m.jail>0)m.jail--;if(s.hp<=0)s.dead=true;}","if(m.jail>0)m.jail--;if(s.hp<=0)s.dead=true;root.Survival?.onHour(s);}")
edit(p,"case'sleep':for(let i=0;i<8;i++)hour(w,s);","case'sleep':if(root.Survival){t=root.Survival.rest(s,8)?'Rest completed.':'Find a safe home or camp before resting.';break;}for(let i=0;i<8;i++)hour(w,s);")
edit(p,"case'cook':if(s.inventory.food>0)","case'cook':if(root.Survival){t=root.Survival.cook(s)?'Cooked fresh fish.':'Bring fish to a home or lit campfire.';break;}if(s.inventory.food>0)")
edit(p,"case'treat':if(s.inventory.bandage>0)","case'treat':if(root.Survival){const k=['medkit','potion','bandage'].find(k=>root.Catalog.use(s,k));t=k?'Used '+root.Catalog.items[k].name+'.':'No usable treatment needed or available.';break;}if(s.inventory.bandage>0)")
p=r/'expansion.js'
edit(p,"if(e.foodAge>=48){","if(root.Survival)e.foodAge=0;else if(e.foodAge>=48){")
edit(p,"function speed(w,s){return weight(s)>40?.55:weight(s)>25?.8:1;}","function speed(w,s){return root.Survival?root.Survival.speedFactor(s):weight(s)>40?.55:weight(s)>25?.8:1;}")
edit(p,"case'camp':if(!r.camp","case'camp':if(root.Survival){t=root.Survival.setCamp(s)?'Camp constructed at your position.':'Find safe clear ground and bring two wood.';break;}if(!r.camp")
edit(p,"case'rest':if(r.camp)","case'rest':if(root.Survival){t=root.Survival.rest(s,4)?'Rest completed.':'Return to your camp or a safe home.';break;}if(r.camp)")
edit(p,"case'purify':if(take('rawWater',1))","case'purify':if(root.Survival){t=root.Survival.purify(s)?'Prepared drinking water.':'Bring untreated water to a home or lit campfire.';break;}if(take('rawWater',1))")
edit(p,"return x;}\nfunction migrate(w)","if(root.Survival&&!root.Survival.valid(x))throw Error('Invalid survival storage data.');return x;}\nfunction migrate(w)")
p=r/'immersion.js'
edit(p,"if(b.kind==='home'){s.hp=clamp(s.hp+18,0,100);","if(b.kind==='home'){if(root.Survival)return root.Survival.rest(s,1)?'Rested for one hour.':'Cannot rest here.';s.hp=clamp(s.hp+18,0,100);")
p=r/'render.js'
edit(p,"if(saveBlocked)return false;return Expansion.save","if(saveBlocked)return false;window.Survival?.sync(s);return Expansion.save")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="survival.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="survival-ui.js"></script></body>')
edit(p,'</style>','.nf-storage-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid #ffffff22}.nf-storage-row span{flex:1;min-width:120px}.nf-storage-row button{padding:6px 10px}.nf-survival-status{padding:8px;border:1px solid #64736b;border-radius:6px}</style>')
for n in ['survival.js','survival-ui.js']:(r/n).write_text((Path('worlds-survival')/n).read_text())

# Use the same bandage recipe in the catalog and the original quick craft path.
p=r/'catalog.js'
edit(p,'const recipes={arrowAmmo:', 'const recipes={bandage:{cloth:2},arrowAmmo:')
