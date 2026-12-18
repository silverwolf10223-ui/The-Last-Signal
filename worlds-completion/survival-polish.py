# Additional functional exploration, vertical interiors and long-term survival.
from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets')
src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:120]);p.write_text(s.replace(a,b,1))
nf('expedition-interior.js','function lookup(map,seed,id){','''function floors(b){if(!b||b.w<4.6||b.d<5.5)return [0];if(b.kind==='hospital'||b.kind==='mall')return [-1,0,1,2];if(b.kind==='military')return [-1,0,1];if(b.kind==='home')return b.d>=7?[-1,0,1]:[0,1];if(['mail','industrial','fire'].includes(b.kind))return [0,1];return [0];}
function lookup(map,seed,id,floor=0){''')
nf('expedition-interior.js','const key=[map,seed,id].join(\':\');','const key=[map,seed,id,floor].join(\':\');')
nf('expedition-interior.js','if(!b)return null;\n const c=styles[b.kind]||styles.home,','if(!b||!Number.isSafeInteger(floor)||!floors(b).includes(floor))return null;\n const c=floor<0?styles.industrial:floor>0&&b.kind==="home"?{...styles.home,left:["closet","bed","cupboard"],right:["table","bench","shelf"]}:styles[b.kind]||styles.home,')
nf('expedition-interior.js','variant=(hash>>>0)%4;','variant=((hash+floor*37)>>>0)%4;')
nf('expedition-interior.js','const plan={building:b,style:c,variant,props,entry,stash,access,ground:high+.052,foundation:Math.max(.18,high-low+.18)};','const plan={building:b,style:c,variant,props,entry,stash,access,floor,floors:floors(b),stairs:{x:b.x,z:b.z-b.d/2+.72},ground:high+.052+floor*2.7,foundation:Math.max(.18,high-low+.18)};')
nf('expedition-interior.js',"const containers=[{id:'b:'+b.id,propId:stash.id,type:stash.type,label:stash.label,access,primary:true,reach:REACH}];","const containers=[{id:floor===0?'b:'+b.id:'c:'+b.id+':f'+floor+':'+stash.id,propId:stash.id,type:stash.type,label:stash.label,access,primary:floor===0,reach:REACH}];")
nf('expedition-interior.js',"const id='c:'+b.id+':'+prop.id;","const id='c:'+b.id+(floor===0?'':':f'+floor)+':'+prop.id;")
nf('expedition-interior.js','return lookup(q.map,q.seed,a.id);','return lookup(q.map,q.seed,a.id,a.floor??0);')
nf('expedition-interior.js','a.map!==w.mapJourney.map||!close(a.position,s)','a.map!==w.mapJourney.map||a.floor!==undefined&&!Number.isSafeInteger(a.floor)||!close(a.position,s)')
nf('expedition-interior.js','return !!p&&Math.hypot(s.x-p.entry.x,s.z-p.entry.z)<.85;','return !!p&&p.floor===0&&Math.hypot(s.x-p.entry.x,s.z-p.entry.z)<.85;')
nf('expedition-interior.js','function nearLoot(s){','''function nearStairs(s){const p=current(s);return !!p&&p.floors.length>1&&Math.hypot(s.x-p.stairs.x,s.z-p.stairs.z)<.90;}
function switchFloor(s,floor){const a=s.world.expeditionInterior,p=current(s);if(!a||!p||s.dead||!valid(s)||!nearStairs(s)||Math.abs(floor-p.floor)!==1||!p.floors.includes(floor))return false;const q=s.world.mapJourney,next=lookup(q.map,q.seed,a.id,floor);if(!next||solid(next,next.stairs.x,next.stairs.z))return false;a.floor=floor;a.position={...next.stairs};Object.assign(s,a.position);globalThis.WorldOverhaul?.discovery(s);return true;}
function nearLoot(s){''')
nf('expedition-interior.js','const api={lookup,','const api={floors,nearStairs,switchFloor,lookup,')
nf('expedition-content.js',r'(?:_s[0-3]|_l0)?:-?1:[0-2]$/',r'(?:_s[0-3]|_l0)?(?::f(?:-1|[12]))?:-?1:[0-2]$/')
nf('expedition-content.js','return !!p&&progress(s,p).complete;','return !!p&&progress(s,p).complete&&(!s.world.overhaul||p.floors.every(f=>f===0||progress(s,interior().lookup(q.map,q.seed,id,f)).complete));')
nf('expedition-content-ui.js',"const c=I.nearContainer(s);if(c){collect(c.id);return;}","const c=I.nearContainer(s);if(c&&!A.searched(s,c.id)){collect(c.id);return;}if(I.nearStairs(s)){const menu=panel('Staircase');for(const f of p.floors.filter(f=>Math.abs(f-p.floor)===1)){menu.append(btn(f===-1?'Go down to basement':f===0?'Return to ground floor':(f>p.floor?'Go up to floor ':'Go down to floor ')+f,()=>{if(I.switchFloor(s,f)){saveMessage('Entered '+(f===-1?'basement':f===0?'ground floor':'floor '+f)+'.');closePanel();}}));}menu.append(btn('Resume',closePanel));return;}if(c){collect(c.id);return;}")
nf('expedition-content-ui.js',"const map=p?'room:'+p.building.id:","const map=p?'room:'+p.building.id+':'+p.floor:")
nf('expedition-content-ui.js',"if(I.atExit(s))hint.textContent='Interact · Exit '+p.building.name;","if(I.atExit(s))hint.textContent='Interact · Exit '+p.building.name;else if(I.nearStairs(s)&&(!I.nearContainer(s)||A.searched(s,I.nearContainer(s).id)))hint.textContent='Interact · Staircase';")
nf('world-overhaul.js',"return {b,key:root.WorldExpeditionInterior?.active(s)?'exp:'+s.world.mapJourney.map+':'+b.id:'town:'+s.world.zone+':'+b.id};","const key=root.WorldExpeditionInterior?.active(s)?'exp:'+s.world.mapJourney.map+':'+b.id:'town:'+s.world.zone+':'+b.id;return {b,key,roomKey:key+':'+(s.world.expeditionInterior?.floor??0)};")
nf('world-overhaul.js','const v=a.rooms[q.key]??={};','const v=a.rooms[q.roomKey]??={};')
nf('world-overhaul.js','state(s).map.rooms[q.key]?.[','state(s).map.rooms[q.roomKey]?.[')
nf('world-playability.js','(room.props||[]).map(p=>','(room.props||[]).filter(p=>!root.WorldOverhaul||root.WorldOverhaul.explored(s,p.x,p.z)||p.searchId&&root.WorldExpeditionContent?.searched(s,p.searchId)).map(p=>')
nf('world-playability.js','if(Math.abs(p.x-x)<=range+p.w/2&&Math.abs(p.z-z)<=range+p.d/2){','if((!root.WorldOverhaul||root.WorldOverhaul.known(s,map,p.id))&&Math.abs(p.x-x)<=range+p.w/2&&Math.abs(p.z-z)<=range+p.d/2){')
nf('atlas.js','function discovered(w,i){return w.visited.includes(i)||','function discovered(w,i){if(w.sandbox===true&&w.overhaul)return w.visited.includes(i)||w.zone===i;return w.visited.includes(i)||')
# Long-term food preparation, skill rewards, and seasons.
nf('catalog.js','const recipes={','item("preservedMeat","Preserved meat","Consumable","Common",.5,A,{effect:"hunger",amount:25});item("preservedFish","Preserved fish","Consumable","Common",.5,A,{effect:"hunger",amount:22});item("stew","Fresh stew","Consumable","Common",.7,A,{effect:"hunger",amount:36});\nconst recipes={')
nf('survival.js','cookedMeat:24},clamp','cookedMeat:24,preservedMeat:720,preservedFish:480,stew:18},clamp')
nf('world-overhaul.js',"case 'stove':","case 'preserve':{const ingredient=s.inventory.cookedMeat>0?'cookedMeat':'cookedFish';if(!power(s,p)||!consume(s,{[ingredient]:1,cloth:1}))return false;grant(s,ingredient==='cookedMeat'?'preservedMeat':'preservedFish');skill(s,'cooking',4);break;}\n case 'stew':{const ingredient=s.inventory.rawMeat>0?'rawMeat':'fish';if(!power(s,p)||!consume(s,{[ingredient]:1,food:1,water:1}))return false;grant(s,'stew');skill(s,'cooking',5);break;}\n case 'stove':")
nf('world-overhaul-ui.js',"['stove','Cook meat or fish',O.power(s,a)],","['stove','Cook meat or fish',O.power(s,a)],['stew','Prepare stew · meat or fish, food, water',O.power(s,a)],['preserve','Preserve cooked meat or fish · 1 cloth',O.power(s,a)],")
nf('world-overhaul-ui.js','window.NFMapExpedition||map','window.NFExpedition||map')
nf('settlement.js','const n=Math.min(delta,p.crop.water,12-p.crop.growth);','const season=S.init(s.world).season,growth=s.world.genre!=="apocalypse"||!root.WorldOverhaul?1:season==="Winter"?0:season==="Autumn"?.5:1;const n=Math.min(delta*growth,p.crop.water,12-p.crop.growth);')
# Crop validation expects integer growth: autumn progresses every other game hour instead.
nf('settlement.js','delta*growth,p.crop.water','Math.floor(delta*growth+(growth===.5&&h%2===0?.5:0)),p.crop.water')
nf('foraging.js',"root.Progression?.event(s,'gathered');","root.Progression?.event(s,'gathered');if(s.world.genre==='apocalypse')root.WorldOverhaul?.skill(s,'foraging',2);")
nf('foraging.js','h.successes++;c.durability','h.successes++;if(s.world.genre==="apocalypse")root.WorldOverhaul?.skill(s,"foraging",4);c.durability')
nf('world-overhaul-ui.js',"p.append(btn('Back',()=>hub(true)));}","p.append(btn('Start a new game',()=>{if(confirm('Reset the current save and start a new character? This permanently replaces that slot.'))resetCurrent();}),btn('Back',()=>hub(true)));}")
# Show stairs as contextual geometry; each level is a separate persistent cutaway plan.
p=Path('project/tools/visual-runtime.mjs')
def nfr(a,b):
 s=p.read_text();assert a in s,a[:100];p.write_text(s.replace(a,b,1))
nfr("window.WorldExpeditionInterior?.current(st)?.building.id||'outdoors'","(window.WorldExpeditionInterior?.current(st)?.building.id||'outdoors')+':'+(st.world.expeditionInterior?.floor??0)")
nfr('nfPropGroup=null;\n // Stripes, signage colors, and rugs','nfPropGroup=null;\n if(p.floors?.length>1){const sz=p.stairs.z-b.z;for(let i=0;i<4;i++)B(darkwood,0,.07+i*.105,sz-.34+i*.14,.95,.14+i*.16,.20);for(const side of [-1,1]){B(metal,side*.48,.44,sz,.055,.86,.06);B(metal,side*.48,.75,sz-.18,.055,.055,.68);}}\n // Stripes, signage colors, and rugs')
nfr('status.expeditionInterior={id:b.id,name:b.name,kind:b.kind,','status.expeditionInterior={id:b.id,name:b.name,kind:b.kind,floor:p.floor,')
# Update player-facing keyboard quick slots without adding large control clusters.
p=r/'world-overhaul-ui.js'
s=p.read_text();s=s.replace('window.NFSurvivalOverhaul={','window.addEventListener("keydown",e=>{if(paused||s.dead||e.repeat||!enabled()||!["1","2"].includes(e.key)||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||""))return;const id=O.state(s).quick[Number(e.key)-1];if(id&&Catalog.equip(s,id)){persist();toast("Equipped "+Catalog.items[id].name);}});window.NFSurvivalOverhaul={')
p.write_text(s)
shutil.copyfile(src/'survival-polish.test.cjs',Path('project/tests/survival-polish.test.cjs'))
# Limited rear field of view, spatial infected sounds and persistent world blood.
nf('world-overhaul.js','function canSee(s,e){','''function visibleToPlayer(s,e,f){if(!canSee(s,e))return false;const dx=e.x-s.x,dz=e.z-s.z,d=Math.hypot(dx,dz),l=Math.hypot(f?.x||0,f?.z||0);if(d<=3.2)return true;if(d>fog(s).range)return false;if(l>.01&&(dx*f.x+dz*f.z)/(d*l)<-.12)return false;return root.CombatV2?.los(s,e)!==false;}
function audioCue(s,f={x:0,z:-1}){const e=(s.enemies||[]).filter(e=>e.hp>0&&canSee(s,e)&&Math.hypot(s.x-e.x,s.z-e.z)<14).sort((a,b)=>Math.hypot(s.x-a.x,s.z-a.z)-Math.hypot(s.x-b.x,s.z-b.z))[0];if(!e)return null;const dx=e.x-s.x,dz=e.z-s.z,d=Math.max(.01,Math.hypot(dx,dz)),l=Math.hypot(f?.x||0,f?.z||0)||1;return {pan:clamp((dx*-f.z+dz*f.x)/(d*l),-1,1),volume:clamp(1-d/14,0,1)};}
function bloodKey(s){const loc=location(s);return loc?loc.roomKey:root.WorldExpedition?.active(s)?'exp-out:'+s.world.mapJourney.map:'town-out:'+s.world.zone;}
function blood(s,at,amount=1){if(!isApoc(s)||!at||!num(at.x,-6000,6000)||!num(at.z,-6000,6000))return;const a=state(s),all=a.blood??={};const key=bloodKey(s);if(!all[key]&&Object.keys(all).length>=200)return;const list=all[key]??=[];if(list.length>=160)list.shift();list.push({x:at.x,z:at.z,size:clamp(.16+amount*.01,.16,.58),angle:hash(s.world.seed,at.x,at.z,list.length)*Math.PI*2});}
function stains(s){return state(s).blood?.[bloodKey(s)]||[];}
function canSee(s,e){''')
nf('world-overhaul.js','a.panic=clamp(a.panic+18);','if(type!=="bruise")blood(s,s,amount);a.panic=clamp(a.panic+18);')
nf('world-overhaul.js','const api={extraLoot,','const api={visibleToPlayer,audioCue,blood,stains,extraLoot,')
nf('world-overhaul.js','if(!obj(a.map.cells)||','if(a.blood!==undefined&&(!obj(a.blood)||Object.keys(a.blood).length>200||!Object.values(a.blood).every(l=>Array.isArray(l)&&l.length<=160&&l.every(q=>obj(q)&&num(q.x,-6000,6000)&&num(q.z,-6000,6000)&&num(q.size,.16,.58)&&num(q.angle,0,Math.PI*2)))))return false;\n if(!obj(a.map.cells)||')
nf('render.js',"if(result.hit){if(s.world.genre==='apocalypse')window.WorldOverhaul.skill(s,'combat',2);","if(result.hit){if(s.world.genre==='apocalypse'){window.WorldOverhaul.skill(s,'combat',2);window.WorldOverhaul.blood(s,result.target,heavy?25:12);}")
nf('presentation-ui.js',"kind='ambient',variant=0){if(paused","kind='ambient',variant=0,pan=0){if(paused")
nf('presentation-ui.js','source.connect(f).connect(g).connect(ac.destination);active.add(source);source.onended=()=>{active.delete(source);source.disconnect();f.disconnect();g.disconnect()};','source.connect(f).connect(g);const spatial=ac.createStereoPanner?.();if(spatial){spatial.pan.value=Math.max(-1,Math.min(1,pan));g.connect(spatial).connect(ac.destination);}else g.connect(ac.destination);active.add(source);source.onended=()=>{active.delete(source);source.disconnect();f.disconnect();g.disconnect();spatial?.disconnect()};')
nf('presentation-ui.js','let strideState=null,stepVariation=0;','let strideState=null,stepVariation=0,lastInfected=0;')
nf('presentation-ui.js','const sim=Simulation.init(s.world),room=Immersion.room(s),inactive=','const sim=Simulation.init(s.world),room=Immersion.room(s)||window.WorldExpeditionInterior?.current(s)?.building,inactive=')
nf('presentation-ui.js','if(inactive)return;if(walk.step','if(inactive)return;if(now-lastInfected>1750&&s.world.genre==="apocalypse"){lastInfected=now;const cue=window.WorldOverhaul?.audioCue(s,facing);if(cue)noise(.38,"effects",.13*cue.volume,315,"infected",0,cue.pan);}if(walk.step')
nf('presentation-ui.js','weatherSound(Simulation.init(s.world).weather,!!Immersion.room(s))','weatherSound(Simulation.init(s.world).weather,!!room)')
# Visual dark-red stains are applied to actual terrain and room cutaways. Recreate only when the stored sequence changes.
p=Path('project/tools/visual-runtime.mjs')
nfr('function updateRoomSearch(st){','''function syncBlood(st,L,open){
 if(!world||!window.WorldOverhaul||st.world.genre!=='apocalypse')return;
 const list=window.WorldOverhaul.stains(st),signature=list.length+':'+(list.at(-1)?.x||0)+':'+(list.at(-1)?.z||0)+':'+(list.at(-1)?.angle||0);
 if(world.userData.nfBloodSignature===signature)return;world.userData.nfBloodSignature=signature;
 let group=world.children.find(o=>o.userData.nfBlood);if(!group){group=new T.Group();group.userData.nfBlood=true;world.add(group);}group.clear();
 const m=materials.nfBlood??=new T.MeshBasicMaterial({color:0x541c1b,transparent:true,opacity:.67,depthWrite:false});
 const geo=materials.nfBloodGeometry??=new T.CircleGeometry(1,9);
 for(const q of list){const h=window.WorldExpeditionInterior?.active(st)?window.WorldExpeditionInterior.current(st).ground:window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,q.x,q.z):window.WorldTerrain.surface(st,L,open,q.x,q.z);const mesh=new T.Mesh(geo,m);mesh.userData.shared=true;mesh.position.set(q.x,h+.049,q.z);mesh.rotation.set(-Math.PI/2,0,q.angle);mesh.scale.set(q.size,q.size*.68,1);group.add(mesh);}
}
function updateRoomSearch(st){''')
nfr('updateRoomSearch(st);syncResources(st);','updateRoomSearch(st);syncBlood(st,L,open);syncResources(st);')
nfr('window.WorldOverhaul?.canSee(st,e)===false)return;','window.WorldOverhaul?.visibleToPlayer(st,e,view.facing)===false)return;')
# Add actual torso rotation to the existing arm animation, while keeping the original bone poses reversible.
nfr("p.bone.rotateX(angle);}status.weaponAnimation=", "p.bone.rotateX(angle);}if(q.twist){let spine=null;a.body.traverse(b=>{if(!spine&&b.isBone&&/spine.?[23]|chest/i.test(b.name))spine=b;});if(spine){a.actionPose.push({bone:spine,base:spine.quaternion.clone()});spine.rotateY(q.twist);}}status.weaponAnimation=")
