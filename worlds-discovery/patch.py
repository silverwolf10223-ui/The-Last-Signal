from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'expansion.js'
edit(p,"case'scout':t='Nearby resources:","case'scout':if(root.Discovery){const a=root.Discovery.scout(s);t=a?'Visible supplies and threats: '+a.length+'. Use the binocular survey for directions.':'Carry binoculars and survey outdoors when safe.';break;}t='Nearby resources:")
edit(p,"case'clue':if(!r.clue)","case'clue':if(root.Discovery){t=root.Discovery.decode(s)?'Map decoded. Find the amber landmark.':'Treasure map required or expedition already started.';break;}if(!r.clue)")
edit(p,"case'treasure':if(r.clue&&!r.treasure)","case'treasure':if(root.Discovery){t=root.Discovery.investigate(s)?'Treasure expedition advanced.':'Approach the next marked location when safe.';break;}if(r.clue&&!r.treasure)")
edit(p,"if(root.PackTools&&!root.PackTools.valid(x))throw Error('Invalid equipment upgrade data.');","if(root.PackTools&&!root.PackTools.valid(x))throw Error('Invalid equipment upgrade data.');if(root.Discovery&&!root.Discovery.valid(x))throw Error('Invalid treasure or blueprint data.');")
p=r/'immersion.js'
edit(p,"record.searched=true;return 'Recovered '+loot.map(k=>C.items[k].name).join(' and ')+'.';","record.searched=true;const map=root.Discovery?.findMap(s);return 'Recovered '+loot.map(k=>C.items[k].name).join(' and ')+'.'+(map?' Found a treasure map.':'');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="discovery.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="discovery-ui.js"></script></body>')
for n in ['discovery.js','discovery-ui.js']:(r/n).write_text((Path('worlds-discovery')/n).read_text())
