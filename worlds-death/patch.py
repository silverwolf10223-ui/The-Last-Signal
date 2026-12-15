from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'render.js'
edit(p,"function closePanel(){$('panel').hidden=true;","function closePanel(){if(window.NFDeathPanel&&DeathRecovery.fallen(s)){window.NFDeathPanel();return;}$('panel').hidden=true;")
edit(p,"if(!paused){let x=","if(!paused&&!s.dead&&s.hp>0){let x=")
edit(p,"draw();updateHUD(now);","if(!paused&&DeathRecovery.fallen(s))window.NFDeathPanel?.();draw();updateHUD(now);")
# Do not allow repeated autosaves of a defeated state to destroy the previous living backup.
edit(p,"if(!saveBlocked&&s.world.settings.autosave!==false&&now-lastSave>15000)","if(!saveBlocked&&!s.dead&&s.world.settings.autosave!==false&&now-lastSave>15000)")
# Prevent dead characters from using travel panels or shortcuts.
edit(p,"function travel(i){const old=s.world.zone;","function travel(i){if(s.dead||s.hp<=0)return false;const old=s.world.zone;")
p=r/'expansion.js'
edit(p,"const x=JSON.parse(raw);if(!x||","const x=JSON.parse(raw);if(x&&x.hp===0&&typeof x.dead==='boolean')x.dead=true;if(!x||")
edit(p,"try{validate(old,genre);storage.setItem(key+'.backup',old);}","try{const prev=validate(old,genre);if(!prev.dead||storage.getItem(key+'.backup')===null)storage.setItem(key+'.backup',old);}")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="death-recovery.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="death-ui.js"></script></body>')
for n in ['death-recovery.js','death-ui.js']:(r/n).write_text((Path('worlds-death')/n).read_text())
