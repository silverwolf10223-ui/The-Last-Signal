from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'expansion.js'
edit(p,"case'fish':if((w.zone===7","case'fish':if(root.Foraging){t=root.Foraging.collect(s,'fish')?'Caught a fresh fish.':'Find a fishing spot, bring a fishing rod and clear nearby danger.';break;}if((w.zone===7")
edit(p,"if(root.SaveAudit&&!root.SaveAudit.valid(x))throw Error('Invalid nested save data.');","if(root.SaveAudit&&!root.SaveAudit.valid(x))throw Error('Invalid nested save data.');if(root.Foraging&&!root.Foraging.valid(x))throw Error('Invalid renewable resource data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="foraging.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="foraging-ui.js"></script></body>')
for n in ['foraging.js','foraging-ui.js']:(r/n).write_text((Path('worlds-foraging')/n).read_text())
