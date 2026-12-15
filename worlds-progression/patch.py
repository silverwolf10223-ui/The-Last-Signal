from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:200]);p.write_text(s.replace(a,b,1))
p=r/'game.js'
edit(p,"gain(s,5);return log(s,'Collected '+a.kind+'.');","gain(s,5);root.Progression?.event(s,'gathered');return log(s,'Collected '+a.kind+'.');")
edit(p,"gain(s,10);return log(s,'Crafted '+k+'.');","gain(s,10);root.Progression?.event(s,'crafted');return log(s,'Crafted '+k+'.');")
edit(p,"s.hunger=clamp(s.hunger-dt*.045,0,100);s.thirst=clamp(s.thirst-dt*.075,0,100);","const use=root.Progression?.consumption(s)??1;s.hunger=clamp(s.hunger-dt*.045*use,0,100);s.thirst=clamp(s.thirst-dt*.075*use,0,100);")
p=r/'catalog.js'
edit(p,"target[a.effect]=clamp(target[a.effect]+a.amount,0,100);","target[a.effect]=clamp(target[a.effect]+a.amount*(a.effect==='hp'?(root.Progression?.medical(s)??1):1),0,100);")
edit(p,"for(const [k,n] of Object.entries(r))drop(s,k,n);return grant(s,id);","for(const [k,n] of Object.entries(r))drop(s,k,n);const made=grant(s,id);if(made&&root.Progression){root.Progression.event(s,'crafted');s.xp+=8;s.level=1+Math.floor(s.xp/50);}return made;")
edit(p,"condition(s,id)+35","condition(s,id)+35+(root.Progression?.repairBonus(s)??0)")
edit(p,"function cast(s,id){const a=spells[id],w=s.world,c=state(s);","function cast(s,id){const a=root.Progression?.spell(s,id)||spells[id],w=s.world,c=state(s);")
edit(p,"Math.hypot(s.x-e.x,s.z-e.z)<=a.range).sort((a,b)=>Math.hypot(s.x-a.x,s.z-a.z)-Math.hypot(s.x-b.x,s.z-b.z));if(['damage','area']","Math.hypot(s.x-e.x,s.z-e.z)<=a.range&&(!root.CombatV2||root.CombatV2.los(s,e))).sort((a,b)=>Math.hypot(s.x-a.x,s.z-a.z)-Math.hypot(s.x-b.x,s.z-b.z));if(['damage','area']")
edit(p,"if(!e.hp){s.xp+=25;s.level=1+Math.floor(s.xp/50);}}return true;}","if(!e.hp){s.xp+=25;s.level=1+Math.floor(s.xp/50);root.Progression?.event(s,'kills');}}return true;}")
edit(p,"c.claimed.push(key);for(const id","c.claimed.push(key);if(['Rare','Epic','Legendary'].includes(a.rarity))root.Progression?.event(s,'rare');for(const id")
p=r/'combat-v2.js'
edit(p,"cost=isRanged?7:heavy?20:9;","cost=Math.max(1,Math.round((isRanged?7:heavy?20:9)*(root.Progression?.staminaCost(s)??1)));")
edit(p,"Math.round((a?.damage||12)*(heavy&&!isRanged?1.55:1))","Math.round((a?.damage||12)*(heavy&&!isRanged?1.55:1)*(root.Progression?.damage(s,isRanged)??1))")
edit(p,"(heavy&&!isRanged?4:2));","(heavy&&!isRanged?4:2)*(root.Progression?.wear(s)??1));")
edit(p,"s.xp+=25;s.level=1+Math.floor(s.xp/50);return true","s.xp+=25;s.level=1+Math.floor(s.xp/50);root.Progression?.event(s,'kills');return true")
edit(p,"a.stamina+dt*13","a.stamina+dt*13*(root.Progression?.recovery(s)??1)")
p=r/'survival.js'
edit(p,"return equipped?40+a.packLevel*10:25;","return (equipped?40+a.packLevel*10:25)+(root.Progression?.capacity(s)??0);")
edit(p,"return weightFactor*(m.needs.energy<15?.72:1)","return (root.Progression?.speed(s)??1)*weightFactor*(m.needs.energy<15?.72:1)")
edit(p,"spend(s,ingredients);sync(s);return true;","spend(s,ingredients);sync(s);root.Progression?.event(s,'crafted');return true;")
p=r/'settlement.js'
edit(p,"r.parts.push(p);r.revision++;s.xp+=10","r.parts.push(p);r.revision++;root.Progression?.event(s,'built');s.xp+=10")
edit(p,"spend(s,recipe);s.xp+=8","spend(s,recipe);root.Progression?.event(s,'crafted');s.xp+=8")
p=r/'living.js'
edit(p,"r.stage='complete';r.outcome=choice;s.xp+=65;","r.stage='complete';r.outcome=choice;root.Progression?.event(s,'expeditions');s.xp+=65;")
# Intelligence has a non-magical use: a small bonus for completing investigations.
edit(p,"s.xp+=65;s.level=1+Math.floor(s.xp/50);","s.xp+=65+(root.Progression?.rank(s,'intelligence')??0)*3;s.level=1+Math.floor(s.xp/50);")
p=r/'expansion.js'
edit(p,"if(root.Settlement&&!root.Settlement.valid(x))throw Error('Invalid settlement data.');","if(root.Settlement&&!root.Settlement.valid(x))throw Error('Invalid settlement data.');if(root.Progression&&!root.Progression.valid(x))throw Error('Invalid skill or achievement data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="progression.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="progression-ui.js"></script></body>')
for n in ['progression.js','progression-ui.js']:(r/n).write_text((Path('worlds-progression')/n).read_text())

p=r/'visual/creator.js'
edit(p,"field(p,'Background',[['Traveler','Traveler'],['Medic','Medic'],['Scout','Scout'],['Artisan','Artisan']].map(x=>x),c.background,v=>{c.background=v;persist()});","const chosen=Progression.state(s).background;const bg=field(p,'Background',[['','Choose permanent background'],...Object.keys(Progression.backgrounds).map(x=>[x,x])],chosen||'',v=>{if(Progression.chooseBackground(s,v)){c.background=v;persist();bg.disabled=true;}else bg.value=Progression.state(s).background||'';});bg.disabled=!!chosen||s.dead;")
edit(p,"Background is a profile choice in this build. Facial morphs, voice selection and detailed anatomy sliders are not yet available.","Background has a permanent gameplay attribute bonus. Appearance presets cannot change the bonus. Facial morphs, voice selection and detailed anatomy sliders are not yet available.")
edit(p,"Object.assign(c,a);s.world.visualAvatar=c.avatar;","Object.assign(c,a);c.background=Progression.state(s).background||'Traveler';s.world.visualAvatar=c.avatar;")
