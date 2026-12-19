from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
shutil.copyfile(src/'world-wildlife.js',r/'world-wildlife.js')
nf('index.html','<script src="expedition-content.js"></script>','<script src="expedition-content.js"></script><script src="world-wildlife.js"></script>')
nf('expansion.js',"if(root.CombatV2&&!root.CombatV2.validSave(x))","if(root.WorldWildlife&&!root.WorldWildlife.valid(x))throw Error('Invalid wildlife history.');if(root.CombatV2&&!root.CombatV2.validSave(x))")
nf('render.js','window.WorldOverhaul.tick(s,dt,Math.hypot(s.x-nfOldX,s.z-nfOldZ));','window.WorldOverhaul.tick(s,dt,Math.hypot(s.x-nfOldX,s.z-nfOldZ));window.WorldWildlife?.tick(s,dt);')
nf('combat-v2.js',"if(!e){const barrier=","if(!e){const prey=root.WorldWildlife?.attack(s,f,a,damage);if(prey)return {performed:true,hit:false,...prey};const barrier=")
nf('expedition-content-ui.js',"if(!site){toast('Approach a building entrance or vehicle.');return;}","if(!site){const hen=window.WorldWildlife?.nearHen(s);if(hen){if(WorldWildlife.capture(s,hen.id))saveMessage('Captured hen. Bring it to a built poultry pen.');else toast('Crouch and approach quietly with seeds to capture the hen.');return;}toast('Approach a building entrance or vehicle.');return;}")
nf('expedition-content-ui.js',"const visible=!!corpse||site?.kind!=='wreck'&&(!!site||!!next);","const hen=!site&&window.WorldWildlife?.nearHen(s),visible=!!hen||!!corpse||site?.kind!=='wreck'&&(!!site||!!next);")
nf('expedition-content-ui.js',"else if(site)hint.textContent='Interact · Enter '","else if(hen)hint.textContent='Interact · Capture feral hen';else if(site)hint.textContent='Interact · Enter '")
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();anchor=' function frame(){if(dead)return false;';assert anchor in s;s=s.replace(anchor,(src/'wildlife-render.inc.js').read_text()+'\n'+anchor,1);s=s.replace('survivalVehicleModels(st,open,L);if(player.body)','survivalVehicleModels(st,open,L);wildlifeModels(st,open,n*.001);if(player.body)',1);p.write_text(s)
shutil.copyfile(src/'wilderness-wildlife.test.cjs',Path('project/tests/wilderness-wildlife.test.cjs'))
