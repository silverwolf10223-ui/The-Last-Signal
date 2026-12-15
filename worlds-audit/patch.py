from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'game.js'
edit(p,"s.objects=s.objects.filter(o=>o.id!==a.id);s.inventory[a.kind]=(s.inventory[a.kind]||0)+1;","if(root.Catalog&&s.world){if(!root.Catalog.grant(s,a.kind))return 'Cannot collect this item.';}else{if(!Number.isSafeInteger((s.inventory[a.kind]||0)+1))return 'Cannot collect this item.';s.inventory[a.kind]=(s.inventory[a.kind]||0)+1;}s.objects=s.objects.filter(o=>o.id!==a.id);")
edit(p,"for(const [i,n] of Object.entries(r))s.inventory[i]-=n;if(k==='wall')","if(k!=='wall'&&!Number.isSafeInteger((s.inventory[k]||0)+1))return 'Inventory limit reached.';if(k==='wall'&&root.Immersion&&s.world&&root.Immersion.blocked(s,s.x+2,s.z))return 'Move to clear ground.';for(const [i,n] of Object.entries(r))s.inventory[i]-=n;if(k==='wall')")
p=r/'expansion.js'
edit(p,"if(root.CampaignResolution&&!root.CampaignResolution.valid(x))throw Error('Invalid campaign resolution data.');","if(root.CampaignResolution&&!root.CampaignResolution.valid(x))throw Error('Invalid campaign resolution data.');if(root.SaveAudit&&!root.SaveAudit.valid(x))throw Error('Invalid nested save data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="save-audit.js"></script><script src="render.js"></script>')
(r/'save-audit.js').write_text(Path('worlds-audit/save-audit.js').read_text())
