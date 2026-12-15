from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:160]);p.write_text(s.replace(a,b,1))
p=r/'simulation.js'
edit(p,"root.Living?.urgentHour(s);","root.Living?.urgentHour(s);root.WorldSystems?.onHour(s);")
# Hidden-character romance uses persistent slow-burn rules instead of an instant menu toggle.
edit(p,"if(kind==='romance'){if(n.trust>=4", "if(kind==='romance'){if(root.WorldSystems){t=root.WorldSystems.social(s,key,'court')||'Speak with them nearby when safe.';break;}if(n.trust>=4")
p=r/'render.js'
edit(p,"window.NPCLife?.tick(s,dt);","window.NPCLife?.tick(s,dt);window.WorldSystems?.rescueTick(s,dt);")
p=r/'npc-life.js'
edit(p,"note(s,e,'Received '+it.name+'.');","note(s,e,'Received '+it.name+'.');root.WorldSystems?.react(s,id,'gift');")
edit(p,"note(s,e,'Thank you for treating my injury.');","note(s,e,'Thank you for treating my injury.');root.WorldSystems?.react(s,id,'aid');")
edit(p,"d.d.facts.push({kind:'fulfilledPromise',text:p.text,hour:p.fulfilledHour});return true;","d.d.facts.push({kind:'fulfilledPromise',text:p.text,hour:p.fulfilledHour});root.WorldSystems?.react(s,id,'promise');return true;")
p=r/'expansion.js'
edit(p,"if(root.Market&&!root.Market.valid(x))throw Error('Invalid merchant data.');","if(root.Market&&!root.Market.valid(x))throw Error('Invalid merchant data.');if(root.WorldSystems&&!root.WorldSystems.valid(x))throw Error('Invalid integrated world data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="systems.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="systems-ui.js"></script></body>')
for n in ['systems.js','systems-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

p=r/'simulation.js'
edit(p,"root.WorldSystems?.onHour(s);","root.WorldSystems?.onHour(s);root.WorldAdventures?.hourly(s);")
p=r/'expansion.js'
edit(p,"if(root.WorldSystems&&!root.WorldSystems.valid(x))throw Error('Invalid integrated world data.');","if(root.WorldSystems&&!root.WorldSystems.valid(x))throw Error('Invalid integrated world data.');if(root.WorldAdventures&&!root.WorldAdventures.valid(x))throw Error('Invalid adventure data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="adventures.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="adventures-ui.js"></script></body>')
for n in ['adventures.js','adventures-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

p=r/'expansion.js'
edit(p,"if(root.WorldAdventures&&!root.WorldAdventures.valid(x))throw Error('Invalid adventure data.');","if(root.WorldAdventures&&!root.WorldAdventures.valid(x))throw Error('Invalid adventure data.');if(root.WorldPresentation&&!root.WorldPresentation.valid(x))throw Error('Invalid presentation settings.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="presentation.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="presentation-ui.js"></script></body>')
for n in ['presentation.js','presentation-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
