from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(file,a,b):
 p=r/file;s=p.read_text();assert a in s,(file,a[:150]);p.write_text(s.replace(a,b,1))
edit('catalog.js','const recipes={club:',"""item('arrowAmmo','Arrow','Material','Common',.04,F);item('boltAmmo','Crossbow bolt','Material','Common',.05,A);
const recipes={arrowAmmo:{wood:1,stone:1},boltAmmo:{wood:1,iron:1},club:""")
# The older armor / ward / difficulty modifiers remain after the combat tick; do not apply twice.
edit('render.js','const strike=Immersion.tick(s,dt,dodgeTime>0);','const strike=CombatV2.tick(s,dt,dodgeTime>0,facing,()=>Adventure.record(s,"kill"));')
edit('render.js','function attackNow(){if(paused||s.dead||attackCooldown>0||Immersion.room(s))return;if(!Immersion.attack(s)){toast("Catch your breath");return;}const result=Adventure.strike(s,facing);if(!result.performed)return;swing=.34;attackCooldown=.42;if(result.hit){hitFlash=.18;toast(result.text);if(!result.target.hp)Adventure.record(s,\'kill\');Expansion.log(s.world,result.text);persist();}}',"""function attackNow(heavy=false){heavy=heavy===true;if(paused||s.dead||attackCooldown>0||Immersion.room(s))return;const result=CombatV2.attack(s,facing,heavy);if(!result.performed){toast(result.text);return;}swing=heavy?.54:.34;attackCooldown=heavy?.85:.42;toast(result.text);if(result.hit){hitFlash=.18;if(result.killed)Adventure.record(s,'kill');Expansion.log(s.world,result.text);}persist();}""")
# Existing attack handler may send an event, so only true selects heavy.
p=r/'index.html';s=p.read_text();assert '<script src="render.js"></script>' in s
s=s.replace('<script src="render.js"></script>','<script src="combat-v2.js"></script><script src="render.js"></script>',1)
s=s.replace('</body>','<script src="combat-controls.js"></script></body>',1)
p.write_text(s)
for src,dst in [('combat-v2.js','combat-v2.js'),('combat-controls.js','combat-controls.js')]:
 (r/dst).write_text((Path('worlds-gameplay')/src).read_text())
