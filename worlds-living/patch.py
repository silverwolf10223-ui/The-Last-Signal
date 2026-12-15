from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'immersion.js'
edit(p,'return cachedLayout={theme:t,urban,wet,buildings,trees:urban?12:32};','return cachedLayout=(root.Living?root.Living.design(s,{theme:t,urban,wet,buildings,trees:urban?12:32}):{theme:t,urban,wet,buildings,trees:urban?12:32});')
p=r/'polish.js'
edit(p,'i++;}return a;}','i++;}return root.Living?root.Living.people(s,a):a;}')
p=r/'render.js'
edit(p,'Simulation.tick(s.world,s,dt);','Simulation.tick(s.world,s,dt);window.Living?.tick(s,dt);')
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="living-content.js"></script><script src="living.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="living-ui.js"></script></body>')
edit(p,'</style>','.actions{gap:5px;right:12px;bottom:10px}.actions button{width:46px;height:46px;font-size:9px}.actions #attack{width:64px;height:64px}.actions #heal{width:40px;height:40px}.actions #combat-controls button{width:48px;height:48px}.nf-resident-form{display:flex;gap:6px}.nf-resident-form input{flex:1;min-width:0}#objective{max-width:48%;font-size:11px}</style>')
for n in ['living-content.js','living.js','living-ui.js']:(r/n).write_text((Path('worlds-living')/n).read_text())
p=Path('project/tools/visual-runtime.mjs')
edit(p,'new T.PlaneGeometry(46,46,36,36)','new T.PlaneGeometry(150,150,90,90)')
edit(p,'gp.setY(i,flat?-.008:-.055+.045*Math.sin(x*.74)*Math.cos(z*.69));','const edge=Math.max(Math.abs(x),Math.abs(z)),outer=Math.max(0,edge-23);gp.setY(i,edge>23?-.055+outer*(.055+.038*Math.sin(x*.15+z*.07))+(Math.sin(x*.1)*Math.cos(z*.15)+1.1)*Math.min(6,outer*.17):flat?-.008:-.055+.045*Math.sin(x*.74)*Math.cos(z*.69));')
edit(p,'distantTerrain(world,L,state.world.genre);','')
edit(p,'materials.soil.vertexColors=true;','materials.soil.vertexColors=true;materials.soil.color.set(L.theme==="snow"?0xe1e5df:["forest","grove","wetland"].includes(L.theme)?0x87986c:["industrial","wrecks","bunker","downtown"].includes(L.theme)?0xa5a5a0:0xc0b9a3);materials.soil.emissive.copy(materials.soil.color).multiplyScalar(.52);')
edit(p,'box(world,roadMat,0,.015,0,3.1,.02,40);box(world,state.world.genre===\'fantasy\'?materials.timber:materials.roadEW,0,.018,-4,40,.02,3.25);','box(world,roadMat,0,.015,0,["forest","grove","ridge"].includes(L.theme)?1.7:3.1,.02,48);box(world,state.world.genre===\'fantasy\'?materials.timber:materials.roadEW,0,.018,-4,48,.02,["forest","grove","ridge"].includes(L.theme)?1.7:3.25);')
edit(p,'(L.urban?12:24)','(L.trees||24)')
edit(p,'a.root.rotation.y=Math.atan2(st.x-npc.x,st.z-npc.z);setMotion(a,\'idle\');','a.root.rotation.y=npc.moving?npc.heading:Math.atan2(st.x-npc.x,st.z-npc.z);setMotion(a,npc.moving?\'walk\':\'idle\');')
edit(p,'batchStatic(world);','''if(window.Living){const sites=window.Living.region(state).sites;for(const [i,t] of sites.entries()){box(world,materials.stone,t.x,.10,t.z,1.05,.2,.9);box(world,materials.timber,t.x,.50,t.z,.76,.78,.64);box(world,materials.trim,t.x,.92,t.z,.8,.10,.68);if(i===0){box(world,materials.timber,t.x+.65,.80,t.z,.11,1.6,.11);box(world,materials.blue,t.x+.65,1.45,t.z,.72,.32,.08);}}}batchStatic(world);''')
edit(p,'const q=api.objective(st);marker.visible=!open&&!!q;','const expedition=window.Living?.target(st),q=expedition||api.objective(st);marker.material=expedition?materials.blue:materials.gold;marker.visible=!open&&!!q;')
