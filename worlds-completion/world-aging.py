from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
shutil.copyfile(src/'world-decay.js',r/'world-decay.js')
nf('index.html','<script src="world-escort.js"></script>','<script src="world-escort.js"></script><script src="world-decay.js"></script>')
# The starting condition of an unvisited building is based on the elapsed apocalypse, not a perpetually brand-new shell.
nf('world-overhaul.js',"const h=hour(s),p=state(s).places[q.key]??={door:'open',window:100,wall:100,","const h=hour(s),old=root.WorldDecay?.initial(s,q.key,!!q.b.owned)||{wall:100,window:100},p=state(s).places[q.key]??={door:'open',window:old.window,wall:old.wall,")
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();a=' function frame(){if(dead)return false;';assert a in s;s=s.replace(a,(src/'decay-render.inc.js').read_text()+'\n'+a,1);s=s.replace('wildlifeModels(st,open,n*.001);if(player.body)','wildlifeModels(st,open,n*.001);roadGrowth(st,L,open);if(player.body)',1);p.write_text(s)
shutil.copyfile(src/'world-aging.test.cjs',Path('project/tests/world-aging.test.cjs'))
