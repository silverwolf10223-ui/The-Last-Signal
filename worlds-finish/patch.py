from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'adventure.js'
edit(p,'function location(s){const n=s.world.zone;','function location(s){if(root.WorldAccess)return root.WorldAccess.mission(s);const n=s.world.zone;')
edit(p,'G.dist(s,{x:-2,z:-2})>2.8','G.dist(s,root.WorldAccess?.contact(s)||{x:-2,z:-2})>2.8')
p=r/'polish.js'
edit(p,"const a=[{id:'contact',name:s.npc.name,x:s.npc.following?s.x-1.5:-2,z:s.npc.following?s.z+1.2:-2}];","const loc=root.WorldAccess?.contact(s)||{x:-2,z:-2};const a=[{id:'contact',name:s.npc.name,x:s.npc.following?s.x-1.5:loc.x,z:s.npc.following?s.z+1.2:loc.z}];")
p=r/'campaign-resolution.js'
edit(p,'G.dist(s,{x:-2,z:-2})<=2.8','G.dist(s,root.WorldAccess?.contact(s)||{x:-2,z:-2})<=2.8')
p=r/'immersion.js'
edit(p,'const api={data,layout,room,blocked,prepare,','const basePrepare=prepare;prepare=function(s){basePrepare(s);root.WorldAccess?.repair(s);};\nconst api={data,layout,room,blocked,prepare,')
p=r/'settlement.js'
edit(p,"if(!p||!safe(s)||!defs[p.kind]||parts(s).length>=28)return false;","if(!p||!safe(s)||!defs[p.kind]||parts(s).length>=28||root.WorldAccess?.protectedPlacement(s,p))return false;")
p=r/'render.js';s=p.read_text();s=s.replace('{x:-2,z:-2}','(window.WorldAccess?.contact(s)||{x:-2,z:-2})');p.write_text(s)
p=r/'game.js'
edit(p,"log(s,'You fell. Start a new save to try again.')","log(s,'You were defeated. Open recovery options.')")
p=r/'interface.js'
edit(p,"case'resource':toast(Game.gather(s));playLocal('collect');Adventure.record(s,'collect');break;","case'resource':{const before=s.xp;toast(Game.gather(s));if(s.xp>before){playLocal('collect');Adventure.record(s,'collect');}break;}")
p=r/'dialogue.js'
edit(p,"if(id==='contact'&&(chosen==='turnin'||!chosen&&isReport(s,input)))return report(s,input);","if(id==='contact'&&(chosen==='turnin'||!chosen&&isReport(s,input)))return report(s,input);\nif(!chosen){const grounded=root.LocalAdvice?.answer(s,id,input);if(grounded)return saveTurn(s,id,input,'localAdvice',grounded,'They check the surroundings and your supplies.');}")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="world-access.js"></script><script src="local-advice.js"></script><script src="render.js"></script>')
for n in ['world-access.js','local-advice.js']:(r/n).write_text((Path('worlds-finish')/n).read_text())
