from pathlib import Path
import shutil
base=Path('project/android/app/src/main/assets')
def replace(path,a,b):
 s=path.read_text();assert a in s,(path,a[:90]);path.write_text(s.replace(a,b,1))
# Standard mirror of Maven Central before the public endpoint.
for gradle_file in Path('project/android').glob('*.gradle'):
 t=gradle_file.read_text()
 if 'mavenCentral()' in t:
  gradle_file.write_text(t.replace('mavenCentral()',"""maven { url = uri('https://maven-central.storage-download.googleapis.com/maven2/') }; mavenCentral()"""))
p=base/'settlement.js'
replace(p,"!furniture.includes(p.kind)||!(s.inventory.toolkit>0)","!furniture.includes(p.kind)||Object.values(p.items||{}).some(n=>n>0)||!(s.inventory.toolkit>0)")
p=Path('project/tools/visual-runtime.mjs')
replace(p,'g.userData.nfBuiltRoof={x,z,w:p.w,d:p.d};parent.add(g);','g.userData.nfBuiltRoof={x,z,w:p.w,d:p.d};(world.userData.nfRoofs??=[]).push(g);parent.add(g);')
replace(p,'world.traverse(o=>{const q=o.userData.nfBuiltRoof;if(q)o.visible=Math.abs(st.x-q.x)>q.w/2+2||Math.abs(st.z-q.z)>q.d/2+2;});','for(const o of world.userData.nfRoofs||[]){const q=o.userData.nfBuiltRoof;o.visible=Math.abs(st.x-q.x)>q.w/2+2||Math.abs(st.z-q.z)>q.d/2+2;}')
p=base/'world-overhaul.js'
s=p.read_text()
i=s.index(" const door=loc.b.door||",s.index('function threatTick('));j=s.index("function leave(s)",i)
s=s[:i]+""" for(const e of list){
 if(e.hp<=0||e.expedition||e.nfInside||e.sideQuest)continue;
 const target=opening(p,loc.b,e);if(!target||!(root.WorldMovement?.breachInterest(s,e,target)??Math.hypot(e.x-target.x,e.z-target.z)<=2.2))continue;
 if(Math.hypot(e.x-target.x,e.z-target.z)>2.2){root.WorldAccess?.stepToward(s,e,target,.6,1.3);continue;}
 if(p.trap>0){p.trap=0;e.hp=Math.max(0,e.hp-35);continue;}
 if(!damageOpening(p,loc.b,target,18))continue;
 Object.assign(e,target.at,{nfInside:loc.key,nfInsideFloor:0,nfCrawl:target.kind==='window'?1.5:0,alerted:true});
 record(s,'An infected forced its way into '+loc.b.name+'.');break;
 }}
"""+s[j:]
i=s.index('function radio(s)');j=s.index('function valid(s)',i)
s=s[:i]+"""function radio(s){
 if(!s.inventory.portableRadio)return null;
 const a=state(s),h=hour(s);if(a.radio.last===h)return null;a.radio.last=h;
 const m=root.Simulation?.init(s.world),weather=m?.weather||'Clear',urgent={Storm:'Storm warning. Seek cover and avoid exposed roads.',Fog:'Low visibility. Watch road junctions.',Rain:'Rainfall. Check your water collectors.',Snow:'Snow warning. Keep clothing dry.'};
 const area=root.WorldExpedition?.active(s)?root.WorldMapScenery?.biome(s.world.mapJourney.map):root.Atlas?.regions(s.world.genre)?.[s.world.zone]?.name;
 const notices=[urgent[weather]||weather+' conditions.'];
 if(!gridPower(s))notices.push('Electrical grid offline.');
 if(!gridWater(s))notices.push('Mains water offline.');
 if(a.spawn.lastMigration>0&&a.spawn.migrationDay===day(s))notices.push('Infected moving between neighborhoods.');
 const sounds=(s.enemies||[]).filter(e=>e.hp>0&&e.alerted&&Math.hypot(e.x-s.x,e.z-s.z)<45);
 if(sounds.length)notices.push('Activity in your sector. Keep quiet.');
 const tips=['Secure windows before nightfall.','Search medical cabinets for dressings.','Check fuel before leaving town.','Use curtains to limit visibility.'];
 if(notices.length===1)notices.push(tips[(Math.floor(h/3)+s.world.seed)%tips.length]);
 return 'Emergency radio · '+(area||'Regional service')+' · Day '+(day(s)+1)+' · '+String(h%24).padStart(2,'0')+':00 — '+notices.join(' ');
}
"""+s[j:]
p.write_text(s)
replace(p," return moved;\n}"," a.lastMigration=moved;return moved;\n}")
replace(p,"if(!int(p.day,0,day(s))","if(p.lastMigration!==undefined&&!int(p.lastMigration,0,1000000))return false;\n if(!int(p.day,0,day(s))")
replace(p,"if(hash(s.world.seed,key,h,'decay')<.01&&h>720)p.wall=Math.max(0,p.wall-1);","""if(hash(s.world.seed,key,h,'decay')<.01&&h>720){
 if(p.structure){const side=wallSides[Math.floor(hash(s.world.seed,key,h,'side')*4)];p.structure.walls[side]=Math.max(0,p.structure.walls[side]-1);summarize(p,p.structure);}
 else p.wall=Math.max(0,p.wall-1);
 }""")
shutil.copyfile('worlds-completion/final-integration.test.cjs','project/tests/final-integration.test.cjs')
