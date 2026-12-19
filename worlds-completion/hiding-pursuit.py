from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
# Keep transient sound and pursuit memory local to the actual map, not merely the starting town.
nf('movement.js',"function runtime(s){let a=live.get(s);if(!a||a.zone!==s.world.zone){a={zone:s.world.zone,jump:0,cooldown:0,vault:null,lock:null,ladder:null,sprint:false};live.set(s,a);}return a;}","""function runtime(s){const scope=s.world.mapExpedition?.active?'map:'+s.world.mapJourney?.map:'town:'+s.world.zone;let a=live.get(s);if(!a||a.scope!==scope){a={zone:s.world.zone,scope,jump:0,cooldown:0,vault:null,lock:null,ladder:null,sprint:false};live.set(s,a);}return a;}""")
nf('movement.js',"if(a.noises)a.noises=a.noises.filter(q=>q.until>a.noiseClock);","if(a.noises)a.noises=a.noises.filter(q=>q.until>a.noiseClock);if(a.trails)for(const [id,q] of a.trails)if(q.until<=a.noiseClock)a.trails.delete(id);")
nf('movement.js',"function detection(s,e){return visibleTarget(s,e)||!!heard(s,e);}","""// Infected investigate a remembered location, not the player's hidden coordinates.
const enemyKey=e=>e.nfId||e.id||e;
function remember(s,e,p,visible){const a=runtime(s),t=a.trails??=new Map(),id=enemyKey(e);if(!t.has(id)&&t.size>=96)t.delete(t.keys().next().value);t.set(id,{x:p.x,z:p.z,until:visible?(a.noiseClock||0)+10:Math.max((a.noiseClock||0)+2,(p.until||0)+4)});}
function lastKnown(s,e){const a=runtime(s),id=enemyKey(e),p=a.trails?.get(id);if(!p)return null;if(p.until<=(a.noiseClock||0)||G.dist(e,p)<.65){a.trails.delete(id);return null;}return p;}
function detection(s,e){if(visibleTarget(s,e)){if(s.world.genre==='apocalypse')remember(s,e,s,true);return true;}const sound=heard(s,e);if(sound){remember(s,e,sound,false);return true;}return s.world.genre==='apocalypse'&&!!lastKnown(s,e);}
function breachInterest(s,e,opening){const d=G.dist(e,opening);if(d<=2.2)return true;if(d>38)return false;if(heard(s,e))return true;const q=lastKnown(s,e);return !!q&&d<24&&G.dist(q,opening)<7;}
""")
nf('movement.js',"const seen=visibleTarget(s,e),target=seen?s:heard(s,e);if(!target)return false;","const seen=visibleTarget(s,e),sound=seen?null:heard(s,e);if(s.world.genre==='apocalypse'){if(seen)remember(s,e,s,true);else if(sound)remember(s,e,sound,false);}const target=seen?s:sound||(s.world.genre==='apocalypse'?lastKnown(s,e):null);if(!target)return false;")
nf('movement.js',"heard,visibleTarget,edgeGates","heard,visibleTarget,lastKnown,breachInterest,edgeGates")
# Actual entry is permitted for a nearby wandering infected or when it heard/tracked someone.
# Never drag every zombie in the neighbourhood toward a silent concealed player.
nf('world-overhaul.js',"Math.hypot(e.x-opening.x,e.z-opening.z)>18&&!root.WorldMovement?.heard(s,e)","!(root.WorldMovement?.breachInterest(s,e,opening)??Math.hypot(e.x-opening.x,e.z-opening.z)<=2.2)")
nf('expedition-threats.js',"Math.hypot(e.x-target.x,e.z-target.z)>18&&!root.WorldMovement?.heard(s,e)","!(root.WorldMovement?.breachInterest(s,e,target)??Math.hypot(e.x-target.x,e.z-target.z)<=2.2)")
shutil.copyfile(src/'hiding-pursuit.test.cjs',Path('project/tests/hiding-pursuit.test.cjs'))
