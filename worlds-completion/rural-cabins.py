from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
# Built cabins are actual saved settlement structures and collision-authoritative buildings.
nf('settlement.js','remoteKinds=new Set(["fence","gate","garden","pen","bench"])','remoteKinds=new Set(["fence","gate","garden","pen","bench","shelter","store"])')
nf('settlement.js','function buildings(s){return parts(s)','function buildings(s){if(expedition(s))return [];return parts(s)')
nf('settlement.js','function key(s){','''function remoteBuildings(s,map=s.world.mapJourney?.map){if(!Number.isInteger(map)||map<0||map>2)return [];return (s.world.settlement?.regions?.['e:'+map]?.parts||[]).filter(p=>['shelter','store'].includes(p.kind)).map(p=>({id:'map'+map+'_'+Math.floor(p.x/24)+'_'+Math.floor(p.z/24)+'_p'+p.id.slice(1),x:p.x,z:p.z,w:p.w,d:p.d,h:2.5+.2*(p.level-1),name:defs[p.kind].name,kind:'home',owned:true,custom:true,customKind:p.kind,level:p.level,remote:true,artMap:map,artVariant:0,door:{x:p.x,z:p.z+p.d/2+.75}}));}
function remoteBuilding(s,id,map=s.world.mapJourney?.map){return remoteBuildings(s,map).find(b=>b.id===id)||null;}
function key(s){''')
nf('settlement.js',"expedition(s)&&p.kind==='pen'","expedition(s)&&['pen','shelter','store'].includes(p.kind)")
nf('settlement.js',"if(kind==='store')V.provisionStorageRoom","if(kind==='store'&&!expedition(s))V.provisionStorageRoom")
nf('settlement.js',"const E=root.WorldExpedition,M=root.WorldMapScenery,W=root.WorldChunks,q=s.world.mapJourney;if(!E||!M||!W)return false;","const E=root.WorldExpedition,M=root.WorldMapScenery,W=root.WorldChunks,q=s.world.mapJourney;if(!E||!M||!W)return false;if(defs[p.kind]?.building){const door={x:p.x,z:p.z+p.d/2+.75};if(E.blocked(s,door.x,door.z)||root.WorldVehicles?.blocked(s,door.x,door.z)||parts(s).some(q=>inside(q,door.x,door.z,.65)))return false;}")
nf('settlement.js',"const api={remoteBarrier,","const api={remoteBuildings,remoteBuilding,remoteBarrier,")
nf('settlement-ui.js',"remote&&!['fence','gate','garden','pen','bench'].includes(k)","remote&&!['fence','gate','garden','pen','bench','shelter','store'].includes(k)")
# Extend existing interior plan lookup. Build furniture only from the paid kit; no fridge, free loot, stove or random appliances.
nf('expedition-interior.js','function lookup(map,seed,id,floor=0){','''function builtPlan(s,map,seed,id,floor){
 if(!s||floor!==0)return null;const b=root.Settlement?.remoteBuilding(s,id,map);if(!b)return null;
 const entry={x:b.x,z:b.z+b.d/2-.67},isCabin=b.customKind==='shelter',style={floor:'wood',wall:0xb4a28b,base:0x9b8062,accent:0x6f5843};
 const crate={id:'1:0',type:'crate',x:b.x+b.w/2-.66,z:b.z-b.d/2+.75,w:.78,d:.62,label:'Built storage crate',side:1,loot:true,searchId:'b:'+b.id};
 const props=[crate];if(isCabin)props.push({id:'-1:0',type:'bed',x:b.x-b.w/2+.64,z:b.z-.26,w:.76,d:1.58,label:'Built bed',side:-1,loot:false});
 const access={x:crate.x-crate.w/2-.53,z:crate.z},containers=[{id:crate.searchId,propId:crate.id,type:'crate',label:crate.label,access,primary:true,reach:REACH}];
 let high=-Infinity,low=Infinity;for(const x of [b.x-b.w/2,b.x,b.x+b.w/2])for(const z of [b.z-b.d/2,b.z,b.z+b.d/2]){const y=M.surface(map,seed,x,z);high=Math.max(high,y);low=Math.min(low,y);}
 return {building:b,style,variant:0,props,entry,stash:crate,access,floor:0,floors:[0],stairs:entry,ground:high+.052,foundation:Math.max(.18,high-low+.18),containers};
}
function lookup(map,seed,id,floor=0,s=null){
 if(typeof id==='string'&&/_p[0-9]+$/.test(id))return builtPlan(s,map,seed,id,floor);''')
nf('expedition-interior.js',"lookup(q.map,q.seed,a.id,a.floor??0)","lookup(q.map,q.seed,a.id,a.floor??0,s)")
nf('expedition-interior.js',"const p=lookup(q.map,q.seed,id);","const p=lookup(q.map,q.seed,id,0,s);")
nf('expedition-interior.js',"lookup(q.map,q.seed,a.id,floor);","lookup(q.map,q.seed,a.id,floor,s);")
nf('expedition-interior.js',"lookup(m.map,m.seed,p.building.id,p.floor);","lookup(m.map,m.seed,p.building.id,p.floor,s);")
# Support custom room edits and empty paid storage with identical validation and absolute food freshness.
p=r/'expedition-interior.js';s=p.read_text().replace(r'(?:_s[0-3]|_l0)?',r'(?:_s[0-3]|_l0|_p[0-9]{3,8})?').replace('lookup(Number(m[2]),s.world.seed|0,m[1],Number(m[3]))','lookup(Number(m[2]),s.world.seed|0,m[1],Number(m[3]),s)').replace('lookup(Number(m[3]),s.world.seed|0,m[2],Number(m[4]||0))','lookup(Number(m[3]),s.world.seed|0,m[2],Number(m[4]||0),s)');p.write_text(s)
# Player-created cabins have no scavenging rewards. Their already-empty paid crate is a real reusable storage container.
nf('expedition-content.js',"return entry.list.map(v=>{","return [...entry.list,...(root.Settlement?.remoteBuildings(s,q.map)||[]).map(b=>({id:'b:'+b.id,kind:'building',facility:'home',name:b.name,x:b.x,z:b.z,w:b.w,d:b.d,door:b.door,custom:true,cell:[Math.floor(b.x/W.SIZE),Math.floor(b.z/W.SIZE)]}))].map(v=>{")
nf('expedition-content.js',"const searched=Object.hasOwn(claimed,v.id);","const searched=!!v.custom||Object.hasOwn(claimed,v.id);")
nf('expedition-content.js',"const a=s?.world?.expeditionLoot;return typeof id==='string'","const m=typeof id==='string'&&/^b:(map([0-2])_-?\\d+_-?\\d+_p[0-9]+)$/.exec(id);if(m&&root.Settlement?.remoteBuilding(s,m[1],Number(m[2])))return true;const a=s?.world?.expeditionLoot;return typeof id==='string'")
nf('expedition-content.js',"p=interior()?.lookup(q.map,q.seed,id);","p=interior()?.lookup(q.map,q.seed,id,0,s);")
nf('world-overhaul.js',"alarm:hash(s.world.seed,q.key,'alarm')<.25","alarm:!q.b.custom&&hash(s.world.seed,q.key,'alarm')<.25")
# An infected who reaches an unsecure player-built structure can breach just like other cabins.
p=r/'expedition-threats.js';s=p.read_text().replace(r'(?:_s[0-3]|_l0)?',r'(?:_s[0-3]|_l0|_p[0-9]{3,8})?');p.write_text(s)
p=r/'world-escort.js';s=p.read_text().replace(r'[sl][0-9]+',r'[slp][0-9]+');p.write_text(s)
nf('expedition-content-ui.js',"c?(A.searched(s,c.id)?c.label+' · Searched'","c?(A.searched(s,c.id)?c.label+(p.building.custom?' · Storage':' · Searched')")
# Use the normal room renderer and make a distinct, weathered small cabin from authored geometry.
p=Path('project/tools/visual-runtime.mjs');s=p.read_text();anchor='status.remoteStructures=0;if(window.Settlement){for(const p of window.Settlement.parts(state))';assert anchor in s
replacement='''status.remoteStructures=0;status.builtCabins=0;if(window.WorldExpedition?.active(state)&&window.Settlement){for(const b of window.Settlement.remoteBuildings(state)){const o=new T.Group(),p=window.WorldExpeditionInterior.lookup(state.world.mapJourney.map,state.world.mapJourney.seed,b.id,0,state);if(!p)continue;o.position.y=p.ground;world.add(o);const style=window.WorldMapScenery.architecture(b);makeRegionalFacility(o,b,materials,{...style,wall:0x897258,roof:0x59534a,form:'shed'});box(o,materials.stone,b.x,-p.foundation*.5,b.z,b.w+.16,p.foundation,b.d+.16);for(const x of [-1,1])box(o,materials.trim,b.x+x*(b.w/2-.08),1.22,b.z+b.d/2+.02,.13,2.45,.13);status.builtCabins++;}}if(window.Settlement){for(const p of window.Settlement.parts(state))'''
s=s.replace(anchor,replacement,1);p.write_text(s)
shutil.copyfile(src/'rural-cabins.test.cjs',Path('project/tests/rural-cabins.test.cjs'))
nf('expedition-content.js',"v={id,kind:'building',facility:b.kind,landmark:!!b.landmark,name:b.name,cell:","if(b.custom)return {ok:false,text:'This is your own empty storage. Open it through Storage.'};v={id,kind:'building',facility:b.kind,landmark:!!b.landmark,name:b.name,cell:")
nf('expedition-interior.js',"furnitureRoom(base),JSON.stringify(edits)","furnitureRoom(base),base.building.x,base.building.z,base.building.customKind||'',JSON.stringify(edits)")
nf('world-playability.js',"const roads=[],period=M.roadPeriod(map);","for(const p of root.Settlement?.remoteBuildings(s,map)||[])if(Math.abs(p.x-x)<=range+p.w/2&&Math.abs(p.z-z)<=range+p.d/2)buildings.push({...p,searched:true,complete:true});\n const roads=[],period=M.roadPeriod(map);")
# Keep the two companion actions readily available once the physical companion is nearby.
nf('interface.js',"||c.id.startsWith('personal:')||c.id.startsWith('decision:'));","||c.id.startsWith('personal:')||c.id.startsWith('decision:')||s.world.genre==='apocalypse'&&window.WorldOverhaul?.companion(s,id)&&['talk','flirt','date'].includes(c.id));")
