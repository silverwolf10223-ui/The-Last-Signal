from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'catalog.js'
edit(p,"s.inventory[id]-=n;state(s);return true;","s.inventory[id]-=n;state(s);root.PackTools?.removed(s,id);return true;")
# Apply to actual armor calculation; use an explicit multiplication outside the existing condition-adjusted defense.
s=p.read_text()
import re
pattern=r'\(items\[id\]\?\.defense\|\|0\)'
start=s.index('function defense(s)')
end=s.index('function ',start+10)
a=s[start:end]
assert re.search(pattern,a),a
a=re.sub(pattern,r'\g<0>*(root.PackTools?.armor(s,id)??1)',a,count=1)
p.write_text(s[:start]+a+s[end:])
p=r/'combat-v2.js'
edit(p,"*(root.Progression?.damage(s,isRanged)??1))","*(root.Progression?.damage(s,isRanged)??1)*(root.PackTools?.damage(s,a?.id)??1))")
p=r/'expansion.js'
edit(p,"if(root.Foraging&&!root.Foraging.valid(x))throw Error('Invalid renewable resource data.');","if(root.Foraging&&!root.Foraging.valid(x))throw Error('Invalid renewable resource data.');if(root.PackTools&&!root.PackTools.valid(x))throw Error('Invalid equipment upgrade data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="pack-tools.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="pack-ui.js"></script></body>')
edit(p,'</style>','.nf-pack-controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.nf-pack-controls input[type=search],.nf-pack-controls select{min-width:130px;max-width:100%;flex:1}.nf-pack-item{border-bottom:1px solid #ffffff22;padding:6px 0}.nf-pack-item button{margin:3px}</style>')
for n in ['pack-tools.js','pack-ui.js']:(r/n).write_text((Path('worlds-pack')/n).read_text())
