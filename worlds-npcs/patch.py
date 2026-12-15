from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'polish.js'
edit(p,"a.push({id:n.id,name:n.name,x:follows?s.x+1.4:2+i*1.8,z:follows?s.z+1:-3+i*1.4});","const actor=root.NPCLife?.position(s,n.id);if(root.NPCLife){if(actor)a.push(actor);}else a.push({id:n.id,name:n.name,x:follows?s.x+1.4:2+i*1.8,z:follows?s.z+1:-3+i*1.4});")
# Assigned residents may remain at a guard post even if the older schedule changes the hidden record.
edit(p,"if(n.zone!==s.world.zone&&!follows)continue;","if(!root.NPCLife&&n.zone!==s.world.zone&&!follows)continue;")
p=r/'render.js'
edit(p,"window.Living?.tick(s,dt);","window.Living?.tick(s,dt);window.NPCLife?.tick(s,dt);")
p=r/'simulation.js'
edit(p,"root.Survival?.onHour(s);","root.Survival?.onHour(s);if(s.world===w)root.NPCLife?.hour(s);")
edit(p,"if(kind==='mission'&&m.companion===key){p.task='Gather supplies';","if(kind==='mission'&&m.companion===key){if(root.NPCLife&&s.world===w){t=root.NPCLife.command(s,key,'gather')?'Companion gathering nearby supplies.':'No safe resource nearby or companion unavailable.';break;}p.task='Gather supplies';")
edit(p,"if(kind==='companion'&&n.trust>=3){m.companion=key;","if(kind==='companion'&&n.trust>=3){if(root.NPCLife&&s.world===w){t=root.NPCLife.command(s,key,'follow')?'Companion recruited.':'Speak with the companion nearby first.';break;}m.companion=key;")
p=r/'combat-v2.js'
edit(p,"if(companion&&t.clock>=t.assist){const e=s.enemies.find(e=>e.hp>0&&G.dist(s,e)<2.6&&los(s,e));if(e){t.assist=t.clock+3;if(hit(s,e,7))onKill(e);notice=notice||'Companion assisted in combat';}}","if((companion||root.NPCLife)&&t.clock>=t.assist){const e=s.enemies.find(e=>e.hp>0&&G.dist(s,e)<2.6&&los(s,e));if(e){const damage=root.NPCLife?(s.npc.following?7:root.NPCLife.support(s,e)):7;if(damage>0){t.assist=t.clock+3;if(hit(s,e,damage))onKill(e);notice=notice||'Companion assisted in combat';}}}")
p=r/'dialogue.js'
edit(p,"if(contact)n.following=true;else Simulation.init(w).companion=n.id;reply='All right. I will travel with you.';","if(contact)n.following=true;else if(root.NPCLife){if(!root.NPCLife.command(s,id,'follow')){reply='Speak with me nearby when I am able to travel.';break;}}else Simulation.init(w).companion=n.id;reply='All right. I will travel with you.';")
edit(p,"if(contact)n.following=false;else if(Simulation.init(w).companion===n.id)Simulation.init(w).companion=null;","if(contact)n.following=false;else if(root.NPCLife){if(!root.NPCLife.command(s,id,'guard')){reply='I cannot take that assignment right now.';break;}}else if(Simulation.init(w).companion===n.id)Simulation.init(w).companion=null;")
p=r/'expansion.js'
edit(p,"if(root.Survival&&!root.Survival.valid(x))throw Error('Invalid survival storage data.');","if(root.Survival&&!root.Survival.valid(x))throw Error('Invalid survival storage data.');if(root.NPCLife&&!root.NPCLife.valid(x))throw Error('Invalid NPC save data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="npc-life.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="npc-life-ui.js"></script></body>')
for n in ['npc-life.js','npc-life-ui.js']:(r/n).write_text((Path('worlds-npcs')/n).read_text())
