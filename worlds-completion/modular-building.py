from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
p=r/'settlement.js'
nf(p,"const defs={pen:","const defs={wall:{name:'Solid wall section',w:2,d:.20,cost:{wood:5,stone:1}},door:{name:'Hinged door section',w:2,d:.20,cost:{wood:4,iron:2}},floor:{name:'Floor panel',w:2,d:2,cost:{wood:3}},roof:{name:'Roof panel',w:2,d:2,cost:{wood:4,cloth:1}},pen:")
nf(p,"remoteKinds=new Set([\"fence\",\"gate\",\"garden\",\"pen\",\"bench\",\"shelter\",\"store\"]);","remoteKinds=new Set([\"fence\",\"gate\",\"wall\",\"door\",\"floor\",\"roof\",\"garden\",\"pen\",\"bench\",\"shelter\",\"store\",\"bed\",\"chair\",\"table\",\"shelf\"]);\nconst modular=k=>['wall','door'].includes(k),panelKind=k=>['floor','roof'].includes(k),opening=k=>['door','gate'].includes(k),barrier=k=>['fence','gate','wall','door'].includes(k);")
nf(p,"['fence','gate','bench','bed','chair','table','shelf'].includes(p.kind)","['fence','gate','wall','door','bench','bed','chair','table','shelf'].includes(p.kind)")
nf(p,"!(p.kind==='gate'&&p.open)","!(opening(p.kind)&&p.open)")
nf(p,"function preview(s,kind,dir='north'){", "function preview(s,kind,dir='north',axis='auto'){")
nf(p,"if(!d||!v||kind===\"pen\"&&s.world.genre!==\"apocalypse\")return null;","if(!d||!v||['pen','wall','door','floor','roof'].includes(kind)&&s.world.genre!==\"apocalypse\")return null;")
nf(p,"||!room&&['bed','chair','table','shelf'].includes(kind))return null;","||!room&&!expedition(s)&&['bed','chair','table','shelf'].includes(kind))return null;")
nf(p,"vertical=['east','west'].includes(dir)&&['fence','gate'].includes(kind)","vertical=modular(kind)&&axis!=='auto'?axis==='north-south':['east','west'].includes(dir)&&barrier(kind)")
nf(p,"||parts(s).some(q=>overlap(p,q,.22)))return false;","||parts(s).some(q=>panelKind(p.kind)||panelKind(q.kind)?p.kind===q.kind&&overlap(p,q,-.01):overlap(p,q,modular(p.kind)&&modular(q.kind)?-.015:.22)))return false;")
nf(p,"const E=root.WorldExpedition,M=root.WorldMapScenery,W=root.WorldChunks,q=s.world.mapJourney;if(!E||!M||!W)return false;","const E=root.WorldExpedition,M=root.WorldMapScenery,W=root.WorldChunks,q=s.world.mapJourney;if(!E||!M||!W)return false;if(p.kind==='roof'&&!parts(s).some(v=>['wall','door','roof'].includes(v.kind)&&Math.hypot(v.x-p.x,v.z-p.z)<2.6))return false;const terrain=(modular(p.kind)||panelKind(p.kind))?M.collision(q.map,q.seed,16):null;")
nf(p,"if(E.blocked(s,p.x+dx,p.z+dz)||root.WorldVehicles?.blocked(s,p.x+dx,p.z+dz))return false;","if((terrain?terrain.blocked({x:p.x+dx,z:p.z+dz},.15):E.blocked(s,p.x+dx,p.z+dz))||root.WorldVehicles?.blocked(s,p.x+dx,p.z+dz))return false;")
nf(p,"function build(s,kind,dir){const d=defs[kind],p=preview(s,kind,dir);","function build(s,kind,dir,axis='auto'){const d=defs[kind],p=preview(s,kind,dir,axis);")
nf(p,"if(!p||p.kind!=='gate'||p.open&&inside(p,s.x,s.z,.4))","if(!p||!opening(p.kind)||p.open&&inside(p,s.x,s.z,.4))")
nf(p,"!['fence','gate','shelter','store'].includes(p.kind)","!['fence','gate','wall','door','shelter','store'].includes(p.kind)")
nf(p,"!['fence','gate'].includes(p.kind)||p.kind==='gate'&&p.open","!barrier(p.kind)||opening(p.kind)&&p.open")
nf(p,"['fence','gate'].includes(p.kind)&&!(p.kind==='gate'&&p.open)","barrier(p.kind)&&!(opening(p.kind)&&p.open)")
nf(p,"!['fence','gate'].includes(p.kind)||integrity","!barrier(p.kind)||integrity")
nf(p,"[\"fence\",\"gate\"].includes(p.kind)&&!(p.kind===\"gate\"&&p.open)","barrier(p.kind)&&!(opening(p.kind)&&p.open)")
nf(p,"function remoteBarrier(s,x,z){","""function covered(s,x=s.x,z=s.z){return expedition(s)&&!s.world.expeditionInterior&&parts(s).some(q=>q.kind==='roof'&&inside(q,x,z,0));}
function modularBed(s){return covered(s)&&parts(s).some(q=>q.kind==='bed'&&nearby(s,q.id));}
function removeModule(s,id){const p=nearby(s,id);if(!p||!(modular(p.kind)||panelKind(p.kind))||!C.toolsAvailable(s,p.kind,'build'))return false;const r=region(s);r.parts.splice(r.parts.indexOf(p),1);r.revision++;C.grant(s,'wood');return true;}
function moduleStorage(s,id,item,put){const q=nearby(s,id);if(!expedition(s)||!q||q.kind!=='shelf'||!C.allowed(s,C.items[item]))return false;const items=q.items??={},batches=q.batches??={};if(put&&Object.values(items).reduce((a,n)=>a+n,0)>=30)return false;return V.transferExternal(s,items,batches,item,put);}
function remoteBarrier(s,x,z){""")
nf(p,"if(!p||p.kind!=='bed'||!I.room(s)?.owned||!V.rest(s,2))","if(!p||p.kind!=='bed'||!(I.room(s)?.owned||expedition(s)&&covered(s))||!V.rest(s,2))")
nf(p,"const api={cropInfo","const api={covered,modularBed,moduleStorage,removeModule,cropInfo")
# Existing count and material validation; adds validation for modular shelf inventory.
nf(p,"&&(!p.crop||p.kind==='garden'","&&(p.items===undefined||p.kind==='shelf'&&p.items&&typeof p.items==='object'&&!Array.isArray(p.items)&&Object.entries(p.items).every(([k,n])=>C.allowed(s,C.items[k])&&Number.isSafeInteger(n)&&n>0)&&Object.values(p.items).reduce((a,n)=>a+n,0)<=30)&&(!p.crop||p.kind==='garden'")
p=r/'survival.js'
nf(p,"const stores=s.world.expeditionStorage||{};","for(const [key,r] of Object.entries(s.world.settlement?.regions||{}))if(key.startsWith('e:'))for(const q of r.parts)if(q.kind==='shelf'&&q.items)spoil(q.items,q.batches??={});\n const stores=s.world.expeditionStorage||{};")
nf(p,"return Object.values(s.world.survivalVehicles?.cars||{}).every","if(!Object.values(s.world.settlement?.regions||{}).every(r=>Array.isArray(r.parts)&&r.parts.every(q=>!q.items||q.kind==='shelf'&&good(q.items,q.batches))))return false;\n return Object.values(s.world.survivalVehicles?.cars||{}).every")
nf(p,"const indoors=!!I.room(s)||!!root.WorldOverhaul?.location(s),camp=","const indoors=!!I.room(s)||!!root.WorldOverhaul?.location(s)||!!root.Settlement?.covered(s),camp=")
nf(p,"b?.kind==='home'||camp)||!Number.isInteger(hours)","b?.kind==='home'||camp||root.Settlement?.modularBed(s))||!Number.isInteger(hours)")
p=r/'settlement-ui.js'
nf(p,"let direction='north';","let direction='north',axis='auto';")
nf(p,"p.append(controls);","p.append(controls);const orient=document.createElement('select');orient.setAttribute('aria-label','Wall and door orientation');for(const [k,name] of [['auto','Face placement direction'],['east-west','East–west segment'],['north-south','North–south segment']]){const o=document.createElement('option');o.value=k;o.textContent=name;orient.append(o);}orient.value=axis;orient.onchange=()=>{axis=orient.value;panelBuild();};p.append(orient);")
nf(p,"if(remote&&!['fence','gate','garden','pen','bench','shelter','store'].includes(k))continue;","if(remote&&!['fence','gate','wall','door','floor','roof','garden','pen','bench','shelter','store','bed','chair','table','shelf'].includes(k))continue;")
nf(p,"||!room&&['bed','chair','table','shelf'].includes(k))continue;","||!remote&&!room&&['bed','chair','table','shelf'].includes(k))continue;")
nf(p,"T.preview(s,k,direction)","T.preview(s,k,direction,axis)")
nf(p,"T.build(s,k,direction)","T.build(s,k,direction,axis)")
nf(p,"if(q.kind==='shelf')p.append(btn('Manage stored supplies',()=>NFSurvivalPanel()));","if(q.kind==='shelf')p.append(btn('Manage stored supplies',()=>remote?modularStorage(q.id):NFSurvivalPanel()));")
nf(p,"if(['fence','gate'].includes(q.kind))","if(['fence','gate','wall','door'].includes(q.kind))")
nf(p,"if(q.kind==='gate')p.append(btn(q.open?'Close gate':'Open gate'","if(['gate','door'].includes(q.kind))p.append(btn(q.open?'Close '+q.kind:'Open '+q.kind")
nf(p,"if(['fence','gate','shelter','store'].includes(q.kind)","if(['wall','door','floor','roof'].includes(q.kind))p.append(btn('Dismantle '+T.defs[q.kind].name,()=>act(T.removeModule,'Materials reclaimed.')));if(['fence','gate','wall','door','shelter','store'].includes(q.kind)")
nf(p,"function worktable(){","""function modularStorage(id){const p=panel('Built storage shelf'),q=T.nearby(s,id);if(!q){p.append(btn('Return',panelBuild));return;}for(const [k,n] of Object.entries(q.items||{}))p.append(btn('Take '+Catalog.items[k].name+' × '+n,()=>{if(T.moduleStorage(s,id,k,false)){persist();modularStorage(id);}}));const select=document.createElement('select');select.setAttribute('aria-label','Item to store');for(const [k,n] of Object.entries(s.inventory))if(n>0&&Catalog.items[k]){const o=document.createElement('option');o.value=k;o.textContent=Catalog.items[k].name+' × '+n;select.append(o);}p.append(select,btn('Store one item',()=>{if(T.moduleStorage(s,id,select.value,true)){persist();modularStorage(id);}else toast('Storage full or item unavailable.');}),btn('Return',panelBuild));}
function worktable(){""")
p=r/'expedition-content-ui.js'
nf(p,'["gate","garden","bench","pen"].includes(q.kind)','["gate","door","garden","bench","pen"].includes(q.kind)')
nf(p,'if(structure.kind==="gate"){','if(["gate","door"].includes(structure.kind)){')
p=Path('project/tools/visual-runtime.mjs')
nf(p,'if(p.kind==="fence"||p.kind==="gate"){','''if(p.kind==='floor'){box(parent,materials.timber,x,.034,z,p.w,.06,p.d);}
else if(p.kind==='roof'){const g=new T.Group();g.userData.nfBuiltRoof={x,z,w:p.w,d:p.d};parent.add(g);box(g,materials.roof,x,2.40,z,p.w,.15,p.d);}
else if(p.kind==='wall'||p.kind==='door'){const m=p.level===1?materials.timber:materials.stone,vertical=p.w<p.d;if(p.kind==='wall'){box(parent,m,x,1.15,z,p.w,2.30,p.d);}else{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=vertical?Math.PI/2:0;parent.add(g);for(const side of [-1,1])box(g,m,side*.90,1.15,0,.20,2.30,.20);box(g,m,0,2.22,0,2,.16,.20);const door=swingDoor(g,p.id,0,0,1.58,2.06,materials.timber);door.rotation.y=p.open?Math.PI*.48:0;delete door.userData.nfDoor;}}
else if(p.kind==="fence"||p.kind==="gate"){''')
nf(p,"updateRoomSearch(st,view.facing);syncBlood", """world.traverse(o=>{const q=o.userData.nfBuiltRoof;if(q)o.visible=Math.abs(st.x-q.x)>q.w/2+2||Math.abs(st.z-q.z)>q.d/2+2;});updateRoomSearch(st,view.facing);syncBlood""")
shutil.copyfile(src/'modular-building.test.cjs',Path('project/tests/modular-building.test.cjs'))
