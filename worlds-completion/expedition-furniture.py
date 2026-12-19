from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
# State-specific overlays preserve the deterministic source layouts and IDs.
p=r/'expedition-interior.js';s=p.read_text()
a='function current(s){';assert a in s
s=s.replace(a,(src/'expedition-furniture.inc.js').read_text()+'\n'+a,1)
a='return lookup(q.map,q.seed,a.id,a.floor??0);';assert a in s;s=s.replace(a,'const base=lookup(q.map,q.seed,a.id,a.floor??0);return furniturePlan(s,base);',1)
a='const api={floors,nearStairs,';assert a in s;s=s.replace(a,'const api={furnitureKey,nearFurniture,moveFurniture,dismantleFurniture,validFurniture,floors,nearStairs,',1)
p.write_text(s)
nf('expansion.js',"if(root.WorldExpeditionContent&&!root.WorldExpeditionContent.valid(x))throw Error('Invalid wilderness search history.');","if(root.WorldExpeditionContent&&!root.WorldExpeditionContent.valid(x))throw Error('Invalid wilderness search history.');if(root.WorldExpeditionInterior&&!root.WorldExpeditionInterior.validFurniture(x))throw Error('Invalid wilderness furniture arrangement.');")
nf('world-overhaul-ui.js',"p.append(btn('Back',survival),btn('Resume',closePanel));}","if(WorldExpeditionInterior.active(s))p.append(btn('Furniture',furniture));p.append(btn('Back',survival),btn('Resume',closePanel));}")
p=r/'world-overhaul-ui.js';s=p.read_text();a='function skills(){';assert a in s;s=s.replace(a,(src/'expedition-furniture-ui.inc.js').read_text()+'\n'+a,1)
a="const hud=updateHUD;updateHUD=function(now){hud(now);";assert a in s;s=s.replace(a,"const hud=updateHUD;updateHUD=function(now){hud(now);furnitureButton.hidden=paused||s.dead||!WorldExpeditionInterior.nearFurniture(s).length;",1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs');s=p.read_text()
a="+':age'+Math.floor((st.world.sim?.hour||0)/720);if(key!==worldKey)";assert a in s;s=s.replace(a,"+':furniture'+(window.WorldExpeditionInterior?.furnitureKey(st)||'')+':age'+Math.floor((st.world.sim?.hour||0)/720);if(key!==worldKey)",1);p.write_text(s)
shutil.copyfile(src/'expedition-furniture.test.cjs',Path('project/tests/expedition-furniture.test.cjs'))

# New worlds require searching the physical cabinet rather than the middle of the room.
nf('expedition-interior.js','const access={x:b.x-Math.min(.15,b.w*.025),z:stash.z};','const legacyAccess={x:b.x-Math.min(.15,b.w*.025),z:stash.z},physical={x:stash.x-stash.side*(stash.w/2+.52),z:stash.z};const access=M.version(seed)===2&&!solid({building:b,props},physical.x,physical.z)&&Math.hypot(physical.x-entry.x,physical.z-entry.z)>.9?physical:legacyAccess;')
