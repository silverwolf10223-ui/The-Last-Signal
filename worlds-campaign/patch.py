from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'polish.js'
edit(p,"if(A.mission(s))return null;const x=state(s),i=x.decisions.allegiance;","if(A.mission(s))return null;if(root.CampaignResolution?.ending(s))return root.CampaignResolution.ending(s);const x=state(s),i=x.decisions.allegiance;")
p=r/'adventure.js'
edit(p,"let a=state(s).missions[n]|| (state(s).missions[n]={ready:false});","let a=state(s).missions[n]|| (state(s).missions[n]={ready:false});if(a.done)return null;")
p=r/'expansion.js'
edit(p,"if(root.Progression&&!root.Progression.valid(x))throw Error('Invalid skill or achievement data.');","if(root.Progression&&!root.Progression.valid(x))throw Error('Invalid skill or achievement data.');if(root.CampaignResolution&&!root.CampaignResolution.valid(x))throw Error('Invalid campaign resolution data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="campaign-resolution.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="campaign-resolution-ui.js"></script></body>')
for n in ['campaign-resolution.js','campaign-resolution-ui.js']:(r/n).write_text((Path('worlds-campaign')/n).read_text())
