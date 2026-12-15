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

# Show each supply point as a local physical landmark, in addition to the minimap.
p=Path('project/tools/visual-runtime.mjs')
edit(p,'batchStatic(world);','''if(!open&&window.Foraging){for(const n of window.Foraging.nodes(state)){
 const x=n.x,z=n.z;
 if(n.id==='water'){box(world,materials.stone,x,.18,z,.95,.36,.95);box(world,materials.blue,x,.38,z,.70,.07,.70);}
 else if(n.id==='fish'){box(world,materials.timber,x,.09,z,1.15,.16,.90);box(world,materials.timber,x-.43,.56,z,.10,1.1,.10);box(world,materials.blue,x-.43,.97,z,.12,.22,.50);}
 else {for(let i=0;i<5;i++){const a=i*2.4;shape(world,leafGeo,n.id==='herbs'?materials.leafDark:materials.leafLight,x+Math.cos(a)*.35,.21,z+Math.sin(a)*.35,.20,.42,.20);}}
}}batchStatic(world);''')

# Hunting materials and cooked food are available in every genre.
p=r/'catalog.js'
edit(p,"item('cookedFish','Cooked fish'", "item('rawMeat','Raw meat','Material','Common',.7,all);item('cookedMeat','Cooked meat','Consumable','Common',.5,all,{effect:'hunger',amount:55});item('cookedFish','Cooked fish'")
