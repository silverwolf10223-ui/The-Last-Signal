from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'render.js'
edit(p,"function selectSlot(n){const next=restore(n);","function selectSlot(n){if(n===slot&&!saveBlocked){if(!persist()){msg('Could not save current progress.');return;}closePanel();msg('Continued current adventure.');return;}const next=restore(n);")
# Re-selecting the active region must not reset its state or consume an additional travel count.
edit(p,"function travel(i){if(s.dead||s.hp<=0)return false;const old=s.world.zone;","function travel(i){if(s.dead||s.hp<=0)return false;const old=s.world.zone;if(i===old)return true;")
p=r/'index.html'
edit(p,'</body>','<script src="campaign-guide.js"></script></body>')
edit(p,'</style>','#objective{cursor:pointer;pointer-events:auto;touch-action:manipulation}.nf-campaign-guide{border:1px solid #63766b;padding:8px;border-radius:8px;margin:8px 0}.nf-campaign-guide button{width:100%;margin:5px 0}</style>')
(r/'campaign-guide.js').write_text(Path('worlds-ready/campaign-guide.js').read_text())
