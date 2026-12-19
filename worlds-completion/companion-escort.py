from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
shutil.copyfile(src/'world-escort.js',r/'world-escort.js')
nf('index.html','<script src="world-wildlife.js"></script>','<script src="world-wildlife.js"></script><script src="world-escort.js"></script>')
nf('expansion.js',"if(root.WorldWildlife&&!root.WorldWildlife.valid(x))","if(root.WorldEscort&&!root.WorldEscort.valid(x))throw Error('Invalid companion travel history.');if(root.WorldWildlife&&!root.WorldWildlife.valid(x))")
# Physical escort positions now drive romance proximity, not a position generated next to the player every frame.
p=r/'world-overhaul.js';s=p.read_text();a=s.index('function followers(s)');b=s.index('function flirt(s,id)',a);s=s[:a]+'''function followers(s){return root.WorldEscort?.followers(s)||[];}
function nearCompanion(s,id){return companion(s,id)&&(root.WorldExpedition?.active(s)?!!root.WorldEscort?.near(s,id):!!root.NPCLife?.near(s,id));}
'''+s[b:];p.write_text(s)
nf('render.js','window.WorldOverhaul.tick(s,dt,Math.hypot(s.x-nfOldX,s.z-nfOldZ));','window.WorldEscort?.tick(s,dt);window.WorldOverhaul.tick(s,dt,Math.hypot(s.x-nfOldX,s.z-nfOldZ));')
# NPC combat and pack access use the authoritative remote position and ordinary NPC health/gear data.
nf('npc-life.js','function position(s,id){const e=active(s,id);','function position(s,id){if(root.WorldExpedition?.active(s))return root.WorldEscort?.followers(s).find(p=>p.id===id)||null;const e=active(s,id);')
nf('npc-life.js','function near(s,id){if(s.dead||I.room(s))','function near(s,id){if(root.WorldExpedition?.active(s))return !!root.WorldEscort?.near(s,id);if(s.dead||I.room(s))')
nf('npc-life.js',"function command(s,id,mode){if(root.Settlement?.assigned(s,id))","function command(s,id,mode){if(root.WorldExpedition?.active(s)&&mode!=='follow')return false;if(root.Settlement?.assigned(s,id))")
nf('npc-life.js',"function support(s,enemy){for(const n of s.world.hidden){const e=active(s,n.id);if(!e||!['follow','guard'].includes(e.a.mode)||e.a.hp<20||dist(e.a,enemy)>2.6||!lineClear(s,e.a,enemy))continue;","function support(s,enemy){const remote=root.WorldExpedition?.active(s);for(const n of s.world.hidden){const q=remote?root.WorldEscort?.followers(s).find(p=>p.id===n.id):null,e=remote?q?entry(s,n.id):null:active(s,n.id);if(!e||!remote&&!['follow','guard'].includes(e.a.mode)||e.a.hp<20||dist(q||e.a,enemy)>2.6||!(remote?root.WorldEscort.line(s,q,enemy):lineClear(s,e.a,enemy)))continue;")
# The ordinary free-text conversation now actually records a companion flirt instead of silently mapping it to generic talk.
nf('systems-ui.js',"Dialogue.options=function(s,id){return oldOptions(s,id).filter(o=>id==='contact'||!['flirt','date','breakup'].includes(o.id));};","Dialogue.options=function(s,id){const list=oldOptions(s,id).filter(o=>id==='contact'||!['flirt','date','breakup'].includes(o.id));if(s.world.genre==='apocalypse'&&window.WorldOverhaul?.companion(s,id)&&N.near(s,id)){list.push({id:'talk',label:'Spend time talking'},{id:'flirt',label:'Flirt gently'});const status=W.bond(s,id)?.b.status;if(window.WorldOverhaul.eligible(s,id)&&!['dating','partner','married'].includes(status))list.push({id:'date',label:'Ask about a relationship'});if(['dating','partner','married'].includes(status))list.push({id:'breakup',label:'Discuss ending the relationship'});}return list;};")
nf('systems-ui.js',"map={flirt:'talk',date:'court',breakup:'separate',apologize:'apologize'}","map={talk:'talk',flirt:s.world.genre==='apocalypse'?'flirt':'talk',date:'court',breakup:'separate',apologize:'apologize'}")
# Give genuine physical interaction priority after exits, stairs, containers and nearby vehicles.
nf('expedition-content-ui.js',"toast('Approach highlighted furniture or the doorway.');return;","const companion=window.WorldEscort?.followers(s).find(q=>WorldEscort.near(s,q.id));if(companion){conversation(companion.id);return;}toast('Approach highlighted furniture or the doorway.');return;")
nf('expedition-content-ui.js',"if(!site){const hen=","if(!site){const companion=window.WorldEscort?.followers(s).find(q=>WorldEscort.near(s,q.id));if(companion){conversation(companion.id);return;}const hen=")
nf('expedition-content-ui.js',"const hen=!site&&window.WorldWildlife?.nearHen(s),visible=!!hen||","const companion=!site&&window.WorldEscort?.followers(s).find(q=>WorldEscort.near(s,q.id)),hen=!site&&window.WorldWildlife?.nearHen(s),visible=!!companion||!!hen||")
nf('expedition-content-ui.js',"else if(hen)hint.textContent='Interact · Capture feral hen';","else if(companion)hint.textContent='Interact · Talk to '+companion.name;else if(hen)hint.textContent='Interact · Capture feral hen';")
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();a="a.root.position.set(npc.x,window.WorldTerrain.surface(st,L,open,npc.x,npc.z),npc.z);";b="a.root.position.set(npc.x,window.WorldExpeditionInterior?.active(st)?(window.WorldExpeditionInterior.current(st)?.ground||0):window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,npc.x,npc.z):window.WorldTerrain.surface(st,L,open,npc.x,npc.z),npc.z);";assert a in s;s=s.replace(a,b,1);p.write_text(s)
shutil.copyfile(src/'companion-escort.test.cjs',Path('project/tests/companion-escort.test.cjs'))
# Diagnostic status is sourced from the rendered companion rig, not a synthetic preview.
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();a="for(const npc of people){let model=";assert a in s;s=s.replace(a,"status.escort=null;for(const npc of people){let model=",1);a="want.add('npc:'+npc.id);a.root.position.set";assert a in s;s=s.replace(a,"want.add('npc:'+npc.id);if(window.WorldEscort?.selected(st)?.id===npc.id)status.escort={id:npc.id,x:npc.x,z:npc.z,moving:!!npc.moving,modelReady:!!a.body};a.root.position.set",1);p.write_text(s)
