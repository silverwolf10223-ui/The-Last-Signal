from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:160]);p.write_text(s.replace(a,b,1))
p=r/'simulation.js'
edit(p,"root.Living?.urgentHour(s);","root.Living?.urgentHour(s);root.WorldSystems?.onHour(s);")
# Hidden-character romance uses persistent slow-burn rules instead of an instant menu toggle.
edit(p,"if(kind==='romance'){if(n.trust>=4", "if(kind==='romance'){if(root.WorldSystems){t=root.WorldSystems.social(s,key,'court')||'Speak with them nearby when safe.';}else if(n.trust>=4")
p=r/'render.js'
edit(p,"window.NPCLife?.tick(s,dt);","window.NPCLife?.tick(s,dt);window.WorldSystems?.rescueTick(s,dt);")
p=r/'npc-life.js'
edit(p,"note(s,e,'Received '+it.name+'.');","note(s,e,'Received '+it.name+'.');root.WorldSystems?.react(s,id,'gift');")
edit(p,"note(s,e,'Thank you for treating my injury.');","note(s,e,'Thank you for treating my injury.');root.WorldSystems?.react(s,id,'aid');")
edit(p,"d.d.facts.push({kind:'fulfilledPromise',text:p.text,hour:p.fulfilledHour});return true;","d.d.facts.push({kind:'fulfilledPromise',text:p.text,hour:p.fulfilledHour});root.WorldSystems?.react(s,id,'promise');return true;")
p=r/'expansion.js'
edit(p,"if(root.Market&&!root.Market.valid(x))throw Error('Invalid merchant data.');","if(root.Market&&!root.Market.valid(x))throw Error('Invalid merchant data.');if(root.WorldSystems&&!root.WorldSystems.valid(x))throw Error('Invalid integrated world data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="systems.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="systems-ui.js"></script></body>')
for n in ['systems.js','systems-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

p=r/'simulation.js'
edit(p,"root.WorldSystems?.onHour(s);","root.WorldSystems?.onHour(s);root.WorldAdventures?.hourly(s);")
p=r/'expansion.js'
edit(p,"if(root.WorldSystems&&!root.WorldSystems.valid(x))throw Error('Invalid integrated world data.');","if(root.WorldSystems&&!root.WorldSystems.valid(x))throw Error('Invalid integrated world data.');if(root.WorldAdventures&&!root.WorldAdventures.valid(x))throw Error('Invalid adventure data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="adventures.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="adventures-ui.js"></script></body>')
for n in ['adventures.js','adventures-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

p=r/'expansion.js'
edit(p,"if(root.WorldAdventures&&!root.WorldAdventures.valid(x))throw Error('Invalid adventure data.');","if(root.WorldAdventures&&!root.WorldAdventures.valid(x))throw Error('Invalid adventure data.');if(root.WorldPresentation&&!root.WorldPresentation.valid(x))throw Error('Invalid presentation settings.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="presentation.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="presentation-ui.js"></script></body>')
for n in ['presentation.js','presentation-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

p=r/'render.js'
edit(p,'Immersion.move(s,dx,dz,dt*Expansion.speed(s.world,s)',"if(window.WorldMovement?.movementAllowed(s)!==false)Immersion.move(s,dx,dz,dt*(window.WorldMovement?.terrain(s)??1)*Expansion.speed(s.world,s)")
edit(p,'window.WorldSystems?.rescueTick(s,dt);','window.WorldSystems?.rescueTick(s,dt);window.WorldMovement?.tick(s,dt);const locked=window.WorldMovement?.target(s);if(locked){const dx=locked.x-s.x,dz=locked.z-s.z,n=Math.hypot(dx,dz);if(n>.01)facing={x:dx/n,z:dz/n};}')
p=r/'combat-v2.js'
edit(p,'else if(distance<7&&distance>1.3){const nx=',"else if((root.WorldMovement?.detection(s,e)??distance<7)&&distance>1.3){if(root.WorldMovement){root.WorldMovement.pursue(s,e,dt);continue;}const nx=")
# Alert enemies after any direct hit; retain original attack costs and hit accounting.
edit(p,'const killed=hit(s,e,damage);','e.alerted=true;const killed=hit(s,e,damage);')
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="movement.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="movement-ui.js"></script></body>')
edit(p,'</style>','#nf-movement-controls{flex-wrap:wrap;gap:4px}#nf-movement-controls button{font-size:11px;min-height:30px;padding:4px 7px}</style>')
for n in ['movement.js','movement-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
# Use the same height for physics-driven climb, vault and swim presentation. Do not alter the world-space x/z coordinates.
import re
s,n=re.subn(r'player\.root\.position\.set\(st\.x,([^,]+),st\.z\)',r'player.root.position.set(st.x,(\1)+(window.WorldMovement?.height(st)||0),st.z)',s,count=1)
if not n:
 s,n=re.subn(r'(player\.root\.position\.set\([^;]+\);)',r'\1player.root.position.y+=(window.WorldMovement?.height(st)||0);',s,count=1)
assert n,'player position anchor'
# Render a recognizable lookout ladder at its physical interaction point.
anchor='batchStatic(world);'
assert anchor in s
s=s.replace(anchor,'''if(!open&&window.WorldMovement){const l=window.WorldMovement.ladderSite(state);if(l){for(const d of [-.28,.28])box(world,materials.timber,l.x+d,1.2,l.z,.09,2.4,.09);for(let i=1;i<9;i++)box(world,materials.timber,l.x,i*.27,l.z,.65,.075,.09);box(world,materials.timber,l.x,2.4,l.z,.9,.13,.9);}}'''+anchor,1)
p.write_text(s)

p=r/'survival.js'
edit(p,"return (root.Progression?.speed(s)??1)*weightFactor","return (root.Progression?.speed(s)??1)*(1-.22*(state(s).rehab||0)/24)*recovery(s).movement*weightFactor")

p=r/'index.html'
edit(p,'</style>','.nf-save-thumbnail{width:160px;height:100px;object-fit:contain;border:1px solid #708579;border-radius:8px;margin:6px 0}.nf-item-art{display:inline-grid;place-items:center;width:42px;height:42px;border:1px solid currentColor;border-radius:9px;background:#172529;font-size:25px;float:left;margin:3px 10px 8px 0}.nf-dialogue-portrait{width:70px;height:92px;object-fit:cover;border:1px solid #718178;border-radius:9px;flex:none}.hub .hero-menu{animation:nf-menu-in .25s ease-out}@keyframes nf-menu-in{from{opacity:.4;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.hub .hero-menu{animation:none}}</style>')

p=r/'immersion.js'
edit(p,'const base=baseLayout(s),extra=root.Settlement?.buildings(s)||[];','const raw=baseLayout(s),base=root.WorldLandmarks?.layout(s,raw)||raw,extra=root.Settlement?.buildings(s)||[];')
p=r/'expansion.js'
edit(p,"if(root.WorldPresentation&&!root.WorldPresentation.valid(x))throw Error('Invalid presentation settings.');","if(root.WorldPresentation&&!root.WorldPresentation.valid(x))throw Error('Invalid presentation settings.');if(root.WorldLandmarks&&!root.WorldLandmarks.valid(x))throw Error('Invalid landmark data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="landmarks.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="landmarks-ui.js"></script></body>')
for n in ['landmarks.js','landmarks-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

p=r/'expansion.js'
edit(p,"if(root.WorldLandmarks&&!root.WorldLandmarks.valid(x))throw Error('Invalid landmark data.');","if(root.WorldLandmarks&&!root.WorldLandmarks.valid(x))throw Error('Invalid landmark data.');if(root.WorldAppearance&&!root.WorldAppearance.valid(x))throw Error('Invalid character appearance.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="appearance.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="appearance-ui.js"></script></body>')
edit(p,'</style>','.nf-appearance-preview{display:block;height:175px;max-width:100%;object-fit:contain;margin:10px auto}.nf-appearance-swatches{display:flex;flex-wrap:wrap;gap:6px}.nf-appearance-swatches button{border-width:2px;font-size:11px}</style>')
for n in ['appearance.js','appearance-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor=' function animatedStrike(a,phase,heavy=false)'
assert anchor in s
s=s.replace(anchor,''' function applyAppearance(player,st){
 if(!player.body||!window.WorldAppearance)return;const A=window.WorldAppearance,p=A.get(st),key=JSON.stringify(p);
 if(player.appearanceKey===key&&player.appearanceBody===player.body)return;player.appearanceKey=key;player.appearanceBody=player.body;
 const caps={skin:0,hair:0,eyes:0,shoulders:0,waist:0,legs:0,muscle:0},surface={hair:0,clothing:0,eyes:0};player.appearanceBones=[];
 player.body.traverse(o=>{if(o.isMesh&&o.material){const arr=Array.isArray(o.material)?o.material:[o.material];let changed=false;const next=arr.map(m=>{const k=A.meshCategory(m.name)||A.meshCategory(o.name),profile=A.materialProfile(m.name,o.name);if(!k&&!profile||!m.color)return m;if(k)caps[k]++;let mat=m;if(!m.userData.nfAppearance){mat=m.clone();mat.userData.nfAppearance=true;mat.userData.nfBaseColor=m.color.getHex();changed=true;}mat.color.setHex(mat.userData.nfBaseColor);if(k)mat.color.multiply(new T.Color(p[k]));if(profile&&mat.isMeshStandardMaterial){mat.roughness=profile.roughness;mat.metalness=profile.metalness;surface[profile.kind]++;}return mat;});if(changed)o.material=Array.isArray(o.material)?next:next[0];}
 if(o.isBone){const k=A.boneCategory(o.name);if(k){caps[k]++;if(!o.userData.nfRestScale)o.userData.nfRestScale=o.scale.toArray();player.appearanceBones.push({bone:o,base:o.userData.nfRestScale,key:k});}}});status.appearanceCapabilities=caps;status.appearanceSurfaceMaterials=surface;
 }
 function applyAppearancePose(player,st){const p=st.world.appearance;if(!p)return;for(const q of player.appearanceBones||[])q.bone.scale.set(q.base[0]*p[q.key],q.base[1],q.base[2]*p[q.key]);}
'''+anchor,1)
anchor='if(player.mixer){player.mixer.update(view.paused?0:dt);'
assert anchor in s
s=s.replace(anchor,'applyAppearance(player,st);'+anchor+'applyAppearancePose(player,st);',1)
p.write_text(s)

p=r/'expansion.js'
edit(p,"if(root.WorldAppearance&&!root.WorldAppearance.valid(x))throw Error('Invalid character appearance.');","if(root.WorldAppearance&&!root.WorldAppearance.valid(x))throw Error('Invalid character appearance.');if(root.WorldEpilogue&&!root.WorldEpilogue.valid(x))throw Error('Invalid post-campaign data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="epilogue.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="epilogue-ui.js"></script></body>')
for n in ['epilogue.js','epilogue-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

# Texture filtering is a real rendering setting, not a change to source assets.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="const w=api.canvas.clientWidth,hp=api.canvas.clientHeight;"
assert anchor in s
s=s.replace(anchor,'''const tq=window.WorldRenderOptions?.texture(st)||'balanced';if(status.textureQuality!==tq||n-(status.lastTextureRefresh||0)>1000){status.textureQuality=tq;status.lastTextureRefresh=n;const anis=Math.min(renderer.capabilities.getMaxAnisotropy(),{low:1,balanced:2,high:4,ultra:8}[tq]||2);const maps=new Set();scene.traverse(o=>{if(o.isMesh){for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(m?.map)maps.add(m.map);if(m?.normalMap)maps.add(m.normalMap);if(m?.roughnessMap)maps.add(m.roughnessMap);}}});for(const map of maps){const filter=map.generateMipmaps===false?T.LinearFilter:tq==='low'?T.LinearMipmapNearestFilter:T.LinearMipmapLinearFilter;if(map.anisotropy!==anis||map.minFilter!==filter){map.anisotropy=anis;map.minFilter=filter;map.needsUpdate=true;}}}status.geometryCount=renderer.info.memory.geometries;status.textureCount=renderer.info.memory.textures;'''+anchor,1)
# Separate source resolution from texture sampling; show honest diagnostics.
p.write_text(s)
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="render-options.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="render-options-ui.js"></script></body>')
for n in ['render-options.js','render-options-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=r/'expansion.js'
edit(p,"if(root.WorldEpilogue&&!root.WorldEpilogue.valid(x))throw Error('Invalid post-campaign data.');","if(root.WorldEpilogue&&!root.WorldEpilogue.valid(x))throw Error('Invalid post-campaign data.');if(root.WorldRenderOptions&&!root.WorldRenderOptions.valid(x))throw Error('Invalid texture settings.');")

p=r/'combat-v2.js'
edit(p,"if(!e)return {performed:true,hit:false,text:isRanged?'Shot missed.':'Attack missed.'};","if(!e){const barrier=root.Settlement?.strikeBarrier(s,f,a?.range||1.9,damage);if(barrier)return {performed:true,hit:false,text:barrier.remaining>0?barrier.name+' damaged.':barrier.name+' destroyed.'};return {performed:true,hit:false,text:isRanged?'Shot missed.':'Attack missed.'};}")

p=r/'combat-v2.js'
# Apply boss-specific armor and attack behavior only to expedition guardians.
edit(p,'e.alerted=true;const killed=hit(s,e,damage);','e.alerted=true;const dealt=root.WorldBosses?.incoming(s,e,damage,heavy)??damage;const killed=hit(s,e,dealt);')
edit(p,"+damage+' HP'","+dealt+' HP'")
edit(p,'const distance=G.dist(s,e);','const distance=G.dist(s,e),boss=root.WorldBosses?.attack(s,e),reach=boss?.reach??1.8;')
edit(p,'q.cd=1.85;if(evading||distance>=1.8','q.cd=boss?.recovery??1.85;if(evading||distance>=reach')
edit(p,'damage={relaxed:5,normal:8,hard:11,hardcore:14}[diff]||8;','damage=({relaxed:5,normal:8,hard:11,hardcore:14}[diff]||8)*(boss?.damage??1);')
edit(p,'else if(distance<1.55&&q.cd===0&&los(s,e))q.wind=.48;','else if(distance<(boss?reach-.20:1.55)&&q.cd===0&&los(s,e))q.wind=boss?.wind??.48;')
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="bosses.js"></script><script src="render.js"></script>')
(r/'bosses.js').write_text((Path('worlds-completion')/'bosses.js').read_text())

p=r/'index.html'
s=p.read_text();anchor='<script src=';assert anchor in s;s=s.replace(anchor,'<script src="diagnostics.js"></script>'+anchor,1);p.write_text(s)
edit(p,'</body>','<script src="diagnostics-ui.js"></script></body>')
for n in ['diagnostics.js','diagnostics-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())

p=r/'combat-v2.js'
edit(p,"if(auto&&!e)return {performed:false,hit:false,text:'Move closer to a clear target.'};","if(auto&&!e&&!root.Settlement?.barrierTarget(s,f,a?.range||1.9))return {performed:false,hit:false,text:'Move closer to a clear target.'};")

# Drain stamina only when the player actually travels while sprinting, not while idle or blocked.
p=r/'render.js'
edit(p,'const ax=s.x-ox,az=s.z-oz,actual=Math.hypot(ax,az);','const ax=s.x-ox,az=s.z-oz,actual=Math.hypot(ax,az);if(dodgeTime<=0)window.WorldMovement?.sprintCost(s,dt,actual);')
# Expose applied render settings rather than merely echoing the selected menu.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text();anchor='status.geometryCount=renderer.info.memory.geometries;';assert anchor in s
s=s.replace(anchor,'status.appliedViewDistance=camera.far;status.shadowsActive=renderer.shadowMap.enabled;status.adaptiveLoadFactor=loadFactor;status.frameRateTarget=g.fps||30;'+anchor,1);p.write_text(s)

# Validate appearance presets after the progression patch has installed permanent backgrounds.
p=r/'visual/creator.js'
edit(p,"JSON.stringify(c));toast('Appearance preset saved')","JSON.stringify(WorldAppearance.characterPreset(c)));toast('Appearance preset saved')")
edit(p,"if(!a||!names.includes(a.avatar))throw Error();Object.assign(c,a);c.background=Progression.state(s).background||'Traveler';s.world.visualAvatar=c.avatar;","if(!WorldAppearance.applyCharacterPreset(s,a))throw Error();")
# Normalize persisted graphics once per settings object, without discarding other campaign data.
edit(p,"function selected(){const w=s.world;const g=w.settings.graphics??={preset:'low',fps:30,shadows:'off',range:'short',sensitivity:1};if(!w.graphicsV16){g.preset='low';g.fps=30;g.shadows='auto';g.range='auto';w.graphicsV16=true;}return g;}","const normalizedGraphics=new WeakSet();function selected(){const w=s.world,a=w.settings.graphics;if(!w.graphicsV16||!a||typeof a!=='object'||!normalizedGraphics.has(a)){const clean=window.WorldRenderOptions.recoverGraphics(w);normalizedGraphics.add(clean);}return w.settings.graphics;}")

# Render and move inside a real, separately bounded underground chamber, while preserving the surface region.
p=r/'immersion.js'
edit(p,'return extra.length?{...base,buildings:[...base.buildings,...extra]}:base;','const result=extra.length?{...base,buildings:[...base.buildings,...extra]}:base;return root.WorldDepths?.roomLayout(s,result)||result;')
edit(p,'function blocked(s,x,z){','function blocked(s,x,z){if(root.WorldDepths?.active(s))return root.WorldDepths.blocked(s,x,z);')
edit(p,'function move(s,x,z,dt){','function move(s,x,z,dt){if(root.WorldDepths?.active(s)){root.WorldDepths.move(s,x,z,dt);return;}')
edit(p,'function prepare(s){','function prepare(s){if(root.WorldDepths?.active(s)){if(root.WorldDepths.blocked(s,s.x,s.z))Object.assign(s,root.WorldDepths.exitPoint);return;}')
edit(p,'function leave(s){','function leave(s){if(root.WorldDepths?.active(s))return root.WorldDepths.leave(s);')
edit(p,'function roomAction(s){','function roomAction(s){if(root.WorldDepths?.active(s))return "Use the chamber mechanisms to progress.";')
p=r/'expansion.js'
edit(p,"if(root.WorldRenderOptions&&!root.WorldRenderOptions.valid(x))throw Error('Invalid texture settings.');","if(root.WorldRenderOptions&&!root.WorldRenderOptions.valid(x))throw Error('Invalid texture settings.');if(root.WorldDepths&&!root.WorldDepths.valid(x))throw Error('Invalid underground chamber data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="depths.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="depths-ui.js"></script></body>')
for n in ['depths.js','depths-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=Path('project/tools/visual-runtime.mjs')
edit(p,"(open?.id||'outside')+':'+(window.Settlement?.key(st)||0);if(key!==worldKey)","(open?.id||'outside')+':'+(window.Settlement?.key(st)||0)+':'+(window.WorldDepths?.key(st)||'surface');if(key!==worldKey)")
edit(p,'batchStatic(world);','''if(open?.depths&&window.WorldDepths){const d=window.WorldDepths;for(const b of d.barriers(state))box(world,b.gate?materials.timber:materials.stone,b.x,1.1,b.z,b.w,2.2,b.d);for(const [i,p] of d.stations.entries()){box(world,materials.stone,p.x,.35,p.z,.64,.7,.64);box(world,i<d.stage(state)?materials.grass:materials.trim,p.x,.76,p.z,.5,.12,.5);}const e=d.exitPoint;for(let i=0;i<3;i++)box(world,materials.stone,e.x,.12+i*.12,e.z+i*.18,1.2,.24+i*.24,.24);}batchStatic(world);''')

# Equipment visuals are owned by the player actor; dispose only their own resources on an equipment change.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor=' function animatedStrike(a,phase,heavy=false)'
assert anchor in s
s=s.replace(anchor,''' function updateGear(a,st){
 const V=window.WorldVisualGear;if(!V||!a.body)return;const q=V.equipment(st),key=V.signature(st);
 if(a.gearKey===key&&a.gearBody===a.body)return;a.gearKey=key;a.gearBody=a.body;
 if(a.gear){a.gear.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});a.root.remove(a.gear);}
 const g=new T.Group();g.name='Equipped gear';a.gear=g;a.root.add(g);
 function piece(w,h,d,x,y,z,color,metalness=0,rounded=false){const geom=rounded?new T.CapsuleGeometry(w/2,Math.max(0,h-w),4,8):new T.BoxGeometry(w,h,d);if(rounded)geom.scale(1,1,d/w);const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({color,metalness,roughness:metalness>.3?.42:.86}));mesh.position.set(x,y,z);mesh.castShadow=true;g.add(mesh);return mesh;}
 if(q.backpack){piece(.35,.43,.19,0,1.18,-.235,0x555b45,0,true);piece(.27,.22,.08,0,1.15,-.36,0x696d51,0,true);for(const x of [-.145,.145]){piece(.055,.38,.05,x,1.21,.14,0x4b493a);piece(.075,.10,.075,x,1.37,-.22,0x75664d);}piece(.22,.05,.07,0,1.43,-.25,0x34382d);}
 if(q.armor){const o=V.armor[q.armor];piece(.36,.27,.085,0,1.23,.17,o.color,o.metalness);piece(.36,.27,.065,0,1.23,-.15,o.color,o.metalness);for(const x of [-.235,.235])piece(.16,.13,.19,x,1.40,0,o.color,o.metalness,true);piece(.34,.065,.24,0,1.01,0,0x463f34,.1);if(o.style==='plate'){for(let i=0;i<3;i++)piece(.30,.022,.09,0,1.12+i*.07,.21,0x9b927e,.5);} }
 if(q.helmet){piece(.25,.21,.27,0,1.72,0,0x58605e,.36,true);piece(.29,.035,.30,0,1.65,.025,0x454e4d,.35);}
 status.visibleEquipment={...q,parts:g.children.length};
 }
 function restoreActionPose(a){for(const p of (a.actionPose||[]).slice().reverse())p.bone.quaternion.copy(p.base);a.actionPose=[];}
 function movementPose(a,st,phase){const V=window.WorldVisualGear;if(!V||!a.body)return;const pose=V.pose(st,phase);status.movementPose=pose?.mode||'normal';status.movementPoseBones=0;if(!pose)return;
 if(a.poseBody!==a.body){a.poseBody=a.body;a.poseBones=[];a.body.traverse(o=>{if(o.isBone){const role=V.boneRole(o.name);if(role)a.poseBones.push({bone:o,role});}});}
 for(const p of a.poseBones||[]){a.actionPose.push({bone:p.bone,base:p.bone.quaternion.clone()});p.bone.rotateX(V.poseAngle(pose,p.role));status.movementPoseBones++;}
 }
'''+anchor,1)
anchor='applyAppearance(player,st);if(player.mixer){player.mixer.update(view.paused?0:dt);applyAppearancePose(player,st);'
assert anchor in s
s=s.replace(anchor,'applyAppearance(player,st);updateGear(player,st);restoreActionPose(player);if(player.mixer){player.mixer.update(view.paused?0:dt);applyAppearancePose(player,st);movementPose(player,st,n*.001);',1)
p.write_text(s)
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="visual-gear.js"></script><script src="render.js"></script>')
(r/'visual-gear.js').write_text((Path('worlds-completion')/'visual-gear.js').read_text())

p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="atmosphere.js"></script><script src="render.js"></script>')
(r/'atmosphere.js').write_text((Path('worlds-completion')/'atmosphere.js').read_text())
p=Path('project/tools/visual-runtime.mjs')
edit(p,"sun.intensity=2.8*day;hemi.intensity=1.35+day*.85;ambient.intensity=.35+day*.45;for(const m of Object.values(materials))if(m.emissiveMap)m.emissiveIntensity=.24+.76*day;scene.background.setRGB(.42*day,.61*day,.79*day);","""const sky=window.WorldAtmosphere.lighting(st.clock,window.Simulation.init(st.world).weather,!!open);sun.intensity=sky.sunIntensity;sun.color.setRGB(...sky.sun);hemi.intensity=sky.hemi;ambient.intensity=sky.ambient;for(const m of Object.values(materials))if(m.emissiveMap)m.emissiveIntensity=.10+.20*sky.day;scene.background.setRGB(...sky.sky);if(!scene.fog||!scene.fog.isFogExp2)scene.fog=new T.FogExp2(scene.background.clone(),sky.fog);scene.fog.color.copy(scene.background);scene.fog.density=sky.fog;status.lighting={day:sky.day,twilight:sky.twilight,fog:sky.fog,sun:sky.sunIntensity};""")

# Give the existing landmark interiors a physical, theme-specific service station.
p=r/'immersion.js'
edit(p,'if(root.WorldDepths?.active(s))return root.WorldDepths.blocked(s,x,z);','if(root.WorldDepths?.active(s))return root.WorldDepths.blocked(s,x,z);if(root.WorldFacilities?.blocked(s,x,z))return true;')
p=r/'expansion.js'
edit(p,"if(root.WorldDepths&&!root.WorldDepths.valid(x))throw Error('Invalid underground chamber data.');","if(root.WorldDepths&&!root.WorldDepths.valid(x))throw Error('Invalid underground chamber data.');if(root.WorldFacilities&&!root.WorldFacilities.valid(x))throw Error('Invalid landmark facilities.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="facilities.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="facilities-ui.js"></script></body>')
for n in ['facilities.js','facilities-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=Path('project/tools/visual-runtime.mjs')
# This hook is outside-only; insert the interior furniture at the actual world rebuild's indoor branch instead.
s=p.read_text()
anchor='if(open?.depths&&window.WorldDepths)'
assert anchor in s
s=s.replace(anchor,'''if(open?.landmark&&window.WorldFacilities){const f=window.WorldFacilities.facility(state,open);if(f){const m=f.kind==='clinic'?materials.trim:f.kind==='workshop'?materials.metal:materials.timber;box(world,m,f.x,.73,f.z,.60,.12,.60);for(const x of [-.23,.23])for(const z of [-.23,.23])box(world,materials.timber,f.x+x,.35,f.z+z,.07,.70,.07);if(f.kind==='clinic'){box(world,materials.cloth,f.x,.84,f.z,.47,.10,.40);box(world,materials.trim,f.x,.91,f.z-.15,.24,.11,.15);}else if(f.kind==='workshop'){box(world,materials.metal,f.x,.87,f.z,.28,.14,.17);box(world,materials.dark,f.x+.16,.85,f.z-.12,.10,.12,.16);}else if(f.kind==='garden'){for(const x of [-.13,.13])box(world,materials.leafLight,f.x+x,.86,f.z,.17,.12,.24);}else if(f.kind==='archive'){box(world,materials.trim,f.x,.81,f.z,.34,.025,.27);box(world,materials.timber,f.x-.18,.86,f.z-.15,.10,.13,.16);}else{cylinder(world,materials.blue,f.x,.90,f.z,.13,.22,.13);}}}'''+anchor,1)
p.write_text(s)

# Camera clearance includes constructed barriers, and shadow map detail follows the actual device budget.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="const target=new T.Vector3(st.x+(cx-st.x)*t,1.35+(h-1.35)*t,st.z+(cz-st.z)*t);"
assert anchor in s
s=s.replace(anchor,"""const origin={x:st.x,y:1.35,z:st.z},desired=window.WorldScenery.gameplayCamera(origin,{x:cx,y:h,z:cz},fp);t=window.WorldRenderOptions.segmentFraction(origin,desired,window.WorldRenderOptions.cameraObstacles(st,L,open));status.cameraClearance=t;status.elevatedGameplay=!fp;const target=new T.Vector3(origin.x+(desired.x-origin.x)*t,origin.y+(desired.y-origin.y)*t,origin.z+(desired.z-origin.z)*t);""",1)
anchor='status.appliedViewDistance=camera.far;'
assert anchor in s
s=s.replace(anchor,"""if(status.lastShadowDetail===undefined||n-status.lastShadowDetail>500){status.lastShadowDetail=n;const size=window.WorldRenderOptions.shadowResolution(st,g.preset,loadFactor,renderer.capabilities.maxTextureSize);if(sun.shadow.mapSize.x!==size||sun.shadow.mapSize.y!==size){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);sun.shadow.needsUpdate=true;}status.shadowResolution=sun.shadow.mapSize.x;const soft=window.WorldAtmosphere.shadowProfile(window.Simulation.init(st.world).weather,g.preset,loadFactor);const filter=soft.quality==='low'?T.PCFSoftShadowMap:T.PCFShadowMap;if(renderer.shadowMap.type!==filter){renderer.shadowMap.type=filter;renderer.shadowMap.needsUpdate=true;scene.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)m.needsUpdate=true;});}sun.shadow.radius=soft.radius;sun.shadow.normalBias=soft.normalBias;sun.shadow.bias=soft.bias;status.shadowFilter={...soft};}"""+anchor,1)
# Dispose owned accessories and cloned material instances, not shared GLTF maps/geometry.
anchor='mat.userData.nfAppearance=true;'
assert anchor in s
s=s.replace(anchor,anchor+'mat.userData.nfOwnedMaterial=true;',1)
anchor='o.material=o.material.clone();o.material.color?.multiply'
assert anchor in s
s=s.replace(anchor,'o.material=o.material.clone();o.material.userData.nfOwnedMaterial=true;o.material.color?.multiply',1)
anchor="a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose()});"
assert anchor in s
s=s.replace(anchor,"""a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose();});window.WorldPerformance.disposeOwnedTree(a.body,m=>m.dispose());if(a.gear){a.gear.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});a.gear.removeFromParent();a.gear=null;}""")
p.write_text(s)

# Render one lightweight water plane with animated normals and sky-color reflection. No expensive scene reflection pass.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='batchStatic(world);'
assert anchor in s
s=s.replace(anchor,'''if(!open&&L.wet){const geom=new T.PlaneGeometry(12,38);const mat=new T.ShaderMaterial({uniforms:{phase:{value:0},amplitude:{value:.07},sky:{value:new T.Color(.42,.61,.79)},fogDensity:{value:.009}},vertexShader:"varying vec3 surface; void main(){vec4 p=modelMatrix*vec4(position,1.0);surface=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",fragmentShader:"uniform float phase; uniform float amplitude; uniform vec3 sky; uniform float fogDensity; varying vec3 surface; void main(){float p=surface.x*2.3+surface.z*.63+phase;float q=surface.z*1.84-surface.x*.36-phase*.8;vec3 normal=normalize(vec3(amplitude*cos(p),1.0,amplitude*cos(q)));vec3 v=normalize(cameraPosition-surface);float fresnel=.07+.80*pow(1.0-clamp(dot(v,normal),0.0,1.0),4.0);vec3 base=vec3(.035,.13,.15)+.025*sin(p+q);vec3 col=mix(base,sky*.85,fresnel);vec3 l=normalize(vec3(.48,1.0,.33));float shine=pow(max(0.0,dot(normal,normalize(l+v))),40.0)*.35*max(sky.r,sky.g);col+=vec3(shine);float fog=1.0-exp(-fogDensity*fogDensity*dot(cameraPosition-surface,cameraPosition-surface));gl_FragColor=vec4(mix(col,sky,clamp(fog,0.0,1.0)),1.0);}"});const water=new T.Mesh(geom,mat);water.name='NightFall animated water';water.rotation.x=-Math.PI/2;water.position.set(13,.065,0);water.userData.localMaterial=true;world.add(water);world.userData.nfWater=water;}batchStatic(world);''',1)
anchor='renderer.render(scene,camera);status.resolution='
assert anchor in s
s=s.replace(anchor,'''const water=world.userData.nfWater,wet=!open&&L.wet&&water?.parent===world;status.waterSurfaceActive=!!wet;if(wet){const profile=window.WorldAtmosphere.water(window.Simulation.init(st.world).weather),u=water.material.uniforms;u.phase.value=(n*.001*profile.speed)%4096;u.amplitude.value=profile.amplitude;u.sky.value.copy(scene.background);u.fogDensity.value=scene.fog?.density||0;status.waterWaveAmplitude=profile.amplitude;}else status.waterWaveAmplitude=0;renderer.render(scene,camera);status.resolution=''',1)
p.write_text(s)

# Reload pose timer is transient and never changes the existing ammunition or save contract.
p=r/'combat-v2.js'
edit(p,"d.loaded[a.id]=1;return 'Weapon loaded.'","d.loaded[a.id]=1;const t=live(s);t.reloadVisual={id:a.id,until:t.clock+.70};return 'Weapon loaded.'")
s=p.read_text()
anchor='const api={data,status,guard,reload,attack,tick,los,visual,target,damagePlayer};'
assert anchor in s
s=s.replace(anchor,"function reloadVisual(s){const t=live(s),q=t.reloadVisual;return q&&q.id===weapon(s)?.id&&q.until>t.clock?{id:q.id,phase:Math.min(1,(q.until-t.clock)/.70)}:null;}"+anchor.replace('damagePlayer','damagePlayer,reloadVisual'),1)
p.write_text(s)
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="terrain.js"></script><script src="render.js"></script>')
(r/'terrain.js').write_text((Path('worlds-completion')/'terrain.js').read_text())
p=Path('project/tools/visual-runtime.mjs')
edit(p,"gp.setY(i,edge>23?-.055+outer*(.055+.038*Math.sin(x*.15+z*.07))+(Math.sin(x*.1)*Math.cos(z*.15)+1.1)*Math.min(6,outer*.17):flat?-.008:-.055+.045*Math.sin(x*.74)*Math.cos(z*.69));","gp.setY(i,edge>23?-.055+outer*(.055+.038*Math.sin(x*.15+z*.07))+(Math.sin(x*.1)*Math.cos(z*.15)+1.1)*Math.min(6,outer*.17):window.WorldTerrain.height(L,x,z));")
s=p.read_text()
anchor='updateGear(player,st);restoreActionPose(player);'
assert anchor in s
s=s.replace(anchor,"""updateGear(player,st);const terrainY=window.WorldTerrain.surface(st,L,open,st.x,st.z);player.root.position.y+=terrainY;status.terrainHeight=terrainY;restoreActionPose(player);""",1)
# Preserve the original action clips when present for enemies. For the player use the distinct procedural poses.
a=s.index(' function animatedStrike(a,phase,heavy=false)')
b=s.index(' function setMotion(a,name)',a)
s=s[:a]+""" function applyWeaponPose(a,q){if(!q||!a.body)return;const V=window.WorldVisualGear;if(a.poseBody!==a.body){a.poseBody=a.body;a.poseBones=[];a.body.traverse(o=>{if(o.isBone){const role=V.boneRole(o.name);if(role)a.poseBones.push({bone:o,role});}});}a.actionPose??=[];for(const p of a.poseBones||[]){if(!['arm','forearm'].includes(p.role.part))continue;const angle=V.poseAngle(q,p.role);a.actionPose.push({bone:p.bone,base:p.bone.quaternion.clone()});p.bone.rotateX(angle);}status.weaponAnimation={mode:q.mode,family:q.family,bones:(a.poseBones||[]).filter(p=>['arm','forearm'].includes(p.role.part)).length};}
 function animatedStrike(a,phase,heavy=false){if(!a.body||phase<=0)return;const isPlayer=a===entities.get('player');if(isPlayer){const st=api.state(),id=window.Catalog.state(st).equipped.weapon;applyWeaponPose(a,window.WorldVisualGear.strikePose(id,phase,heavy));return;}const attack=Object.keys(a.actions).find(k=>/attack|punch|fight|slash|strike/.test(k));if(attack){setMotion(a,attack);return;}const t=Math.sin(Math.PI*Math.max(0,Math.min(1,phase)));a.body.traverse(o=>{if(!o.isBone)return;const n=o.name.toLowerCase().replace(/[^a-z0-9]/g,'');if(/rightarm$|rupperarm$|rightupperarm$/.test(n))o.rotateX(-t*(heavy?1.45:1.05));else if(/rightforearm$|rforearm$|rightlowerarm$/.test(n))o.rotateY(t*.85);});}
 """+s[b:]
# Avoid a dependence on the actor map identity by invoking the weapon pose directly in player update.
anchor='animatedStrike(player,Math.min(1,view.swing/Math.max(.01,player.attackLength)),player.attackLength>.55);'
assert anchor in s
s=s.replace(anchor,"applyWeaponPose(player,window.WorldVisualGear.strikePose(window.Catalog.state(st).equipped.weapon,Math.min(1,view.swing/Math.max(.01,player.attackLength)),player.attackLength>.55));",1)
anchor='movementPose(player,st,n*.001);'
assert anchor in s
s=s.replace(anchor,"""movementPose(player,st,n*.001);status.weaponAnimation=null;const reload=window.CombatV2?.reloadVisual(st);if(reload&&!view.swing&&!view.paused)applyWeaponPose(player,window.WorldVisualGear.reloadPose(reload.id,reload.phase));""",1)
# Sample the same height for actors on uneven ground; don't alter indoor floors or swim/climb heights.
s=s.replace('a.root.position.set(e.x,0,e.z);','a.root.position.set(e.x,window.WorldTerrain.surface(st,L,open,e.x,e.z),e.z);')
s=s.replace('a.root.position.set(npc.x,0,npc.z);','a.root.position.set(npc.x,window.WorldTerrain.surface(st,L,open,npc.x,npc.z),npc.z);')
p.write_text(s)

# Render the current appearance in an isolated, short-lived preview context; dispose clones but not shared model textures.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='preview:async(id,canvas)=>{'
assert anchor in s
s=s.replace(anchor,'preview:async(id,canvas,options={})=>{',1)
anchor='model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),h=b.max.y-b.min.y;model.scale.setScalar(1.75/h);model.position.y=-b.min.y*1.75/h;'
assert anchor in s
s=s.replace(anchor,"""const owned=[];const A=window.WorldAppearance;model.traverse(o=>{if(o.isMesh){const k=label(o),choice=options.outfit||'original';if(choice!=='original'&&outfitParts.has(k)){if(/shirt|tee/i.test(k))o.visible=k.toLowerCase().includes(choice);}const tint=A?.meshCategory(o.name)||A?.meshCategory(o.material?.name);const color=options.appearance?.[tint]||(/shirt|tee|trousers|outfit/i.test(k)?options.tint:null);if(typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)){const mats=Array.isArray(o.material)?o.material:[o.material],copies=mats.map(m=>{const c=m.clone();owned.push(c);c.color?.multiply(new T.Color(color));const profile=A?.materialProfile(m.name,o.name);if(profile&&c.isMeshStandardMaterial){c.roughness=profile.roughness;c.metalness=profile.metalness;}return c;});o.material=Array.isArray(o.material)?copies:copies[0];}}else if(o.isBone){const k=A?.boneCategory(o.name),v=options.appearance?.[k];if(Number.isFinite(v)&&v>=.85&&v<=1.15){o.scale.x*=v;o.scale.z*=v;}}});model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),h=Math.max(.1,b.max.y-b.min.y),scale=1.75/h,height=Math.min(1.15,Math.max(.85,options.height||1)),build=Math.min(1.15,Math.max(.85,options.build||1));model.scale.set(scale*build,scale*height,scale*build);model.position.y=-b.min.y*scale*height;model.rotation.y=Number.isFinite(options.angle)?options.angle:0;""",1)
anchor="const rr=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});rr.setSize(240,360,false);rr.render(sc,cam);const result=canvas.toDataURL('image/webp',.85);mixer.stopAllAction();rr.dispose();rr.forceContextLoss();assets.delete(id);return result"
assert anchor in s
s=s.replace(anchor,"""let rr;try{rr=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});rr.setSize(240,360,false);rr.render(sc,cam);return canvas.toDataURL('image/webp',.85);}finally{mixer.stopAllAction();mixer.uncacheRoot(model);model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose();});for(const m of owned)m.dispose();rr?.dispose();rr?.forceContextLoss();}""",1)
p.write_text(s)
p=r/'index.html'
edit(p,'</style>','.nf-preview-box{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:10px;border:1px solid #627a8066;border-radius:8px}.nf-preview-box img{width:160px;height:240px;object-fit:contain;display:block}.nf-preview-box img[hidden]{display:none}.nf-preview-box p{flex-basis:100%}</style>')

p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="item-art.js"></script><script src="render.js"></script>')
(r/'item-art.js').write_text((Path('worlds-completion')/'item-art.js').read_text())
edit(p,'</style>','img.nf-item-art{width:54px;height:54px;object-fit:contain;box-sizing:border-box;padding:4px;border-radius:8px;background:linear-gradient(145deg,#32464a,#172529)}</style>')

# Replace serial promise chain with measured serial queue; retain one cached promise per asset.
p=r/'index.html'
edit(p,'<script src="visual/runtime.js"></script>','<script src="performance.js"></script><script src="visual/runtime.js"></script>')
(r/'performance.js').write_text((Path('worlds-completion')/'performance.js').read_text())
p=Path('project/tools/visual-runtime.mjs')
edit(p,'let assetQueue=Promise.resolve();function getAsset(id){','const assetQueue=window.WorldPerformance.createQueue();function getAsset(id){')
edit(p,'const promise=assetQueue.catch(()=>{}).then(()=>new Promise((resolve,reject)=>{','const promise=assetQueue.request(id,()=>new Promise((resolve,reject)=>{')
edit(p,'document.head.append(el)}));assetQueue=promise.catch(()=>{});assets.set(id,promise);','document.head.append(el)}));assets.set(id,promise);')
edit(p,'if(status.renderFPS<targetFPS*.78)loadFactor=Math.max(.55,loadFactor-.1);else if(status.renderFPS>targetFPS*.93)loadFactor=Math.min(1,loadFactor+.05)','loadFactor=window.WorldPerformance.adaptive(loadFactor,status.renderFPS,targetFPS)')
edit(p,'status.geometryCount=renderer.info.memory.geometries;','status.assetQueue=assetQueue.snapshot();status.geometryCount=renderer.info.memory.geometries;')
# Record distinct texture allocations, not a claim of exact GPU memory usage.
edit(p,'for(const map of maps){const filter=','let estimated=0;for(const map of maps){const image=map.image;estimated+=window.WorldPerformance.estimateTextureBytes(image?.width,image?.height,map.generateMipmaps!==false);const filter=')
edit(p,'map.needsUpdate=true;}}}','map.needsUpdate=true;}}status.estimatedTextureBytes=estimated;}')
s=p.read_text()
# Both actor loops use the same distance tiers; keep player independent and preserve a marker for distant actors.
old="const d=Math.hypot(st.x-npc.x,st.z-npc.z),far=d>Math.max(5,14/view.zoom);if(a.body)a.body.visible=d<Math.max(11,20/view.zoom);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=!a.body&&d<12}if(!far)a.mixer?.update(view.paused?0:dt);"
assert old in s
s=s.replace(old,"const d=Math.hypot(st.x-npc.x,st.z-npc.z),tier=window.WorldPerformance.lod(d,view.zoom,loadFactor);a.lodTier=tier;if(a.body)a.body.visible=['animated','static'].includes(tier);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=tier==='marker'||!a.body&&tier!=='hidden'}if(tier==='animated')a.mixer?.update(view.paused?0:dt);",1)
old="far=d>Math.max(5,14/view.zoom);if(a.body)a.body.visible=d<Math.max(10,18/view.zoom);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=!a.body&&d<10;}"
assert old in s
s=s.replace(old,"tier=window.WorldPerformance.lod(d,view.zoom,loadFactor),far=tier!=='animated';a.lodTier=tier;if(a.body)a.body.visible=['animated','static'].includes(tier);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=tier==='marker'||!a.body&&tier!=='hidden';}",1)
anchor='status.assetQueue=assetQueue.snapshot();'
s=s.replace(anchor,anchor+"status.actorLOD={animated:0,static:0,marker:0,hidden:0};for(const [id,a] of entities)if(id!=='player'&&a.lodTier)status.actorLOD[a.lodTier]++;",1)
p.write_text(s)
p=r/'visual/bootstrap.js'
edit(p,"const count=st?.loaded||0;const text=count?'Character assets ready: '+count+' · finishing scene':'Loading character textures and animations one at a time';","const count=st?.loaded||0,progress=window.WorldPerformance.startup(st);const text=progress.detail;")
edit(p,"text,count?Math.min(90,55+count*12):35","text,progress.percent")

p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="menu.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="menu-ui.js"></script></body>')
for n in ['menu.js','menu-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
edit(p,'</style>','.nf-menu-banner{background:linear-gradient(125deg,#253f43,#142327);border:1px solid #78918b66;border-radius:12px;padding:14px 16px;margin:8px 0;color:#e5e5d9}.nf-menu-banner strong{font:700 18px Georgia;letter-spacing:2px}.nf-menu-banner p{font-size:12px;margin:7px 0}.nf-menu-banner progress{width:100%;height:7px;accent-color:#a8c497}.nf-menu-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.nf-menu-tabs button{flex:1;min-width:74px}.nf-menu-grid>[hidden]{display:none!important}.nf-menu-grid>*{border-radius:9px;transition:background-color .15s,border-color .15s}.nf-menu-grid>*:focus-visible,.nf-menu-tabs button:focus-visible{outline:2px solid #c5dcbe;outline-offset:2px}.nf-menu-banner{animation:nf-menu-in .25s ease-out}@media(prefers-reduced-motion:reduce){.nf-menu-banner{animation:none}.nf-menu-grid>*{transition:none}}</style>')

p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="field-routes.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="field-routes-ui.js"></script></body>')
for n in ['field-routes.js','field-routes-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=r/'expansion.js'
edit(p,"if(root.WorldFacilities&&!root.WorldFacilities.valid(x))throw Error('Invalid landmark facilities.');","if(root.WorldFacilities&&!root.WorldFacilities.valid(x))throw Error('Invalid landmark facilities.');if(root.WorldFieldRoutes&&!root.WorldFieldRoutes.valid(x))throw Error('Invalid field routes.');")

p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="difficulty.js"></script><script src="render.js"></script>')
(r/'difficulty.js').write_text((Path('worlds-completion')/'difficulty.js').read_text())
p=r/'combat-v2.js'
edit(p,'boss=root.WorldBosses?.attack(s,e),reach=boss?.reach??1.8;','boss=root.WorldBosses?.attack(s,e),ordinary=root.WorldDifficulty?.profile(s,e),reach=boss?.reach??ordinary?.range??1.8;')
edit(p,'q.cd=boss?.recovery??1.85;','q.cd=boss?.recovery??ordinary?.recovery??1.85;')
edit(p,'*(boss?.damage??1);','*(boss?.damage??ordinary?.damage??1);')
edit(p,'q.wind=boss?.wind??.48;','q.wind=boss?.wind??ordinary?.wind??.48;')

# Runtime replacement of shared GPU texture sources is disabled pending isolated memory testing.
# Keep the verified live filtering implementation and report the real source dimensions.
p=Path('project/tools/visual-runtime.mjs')
edit(p,'status.estimatedTextureBytes=estimated;','status.estimatedTextureBytes=estimated;status.textureDimensionLimit=null;status.textureResizeDeferred=true;status.textureResizeChanges=0;status.textureSamplingAnisotropy=anis;')

# Only expose face morph controls that actually exist on the selected model.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function applyAppearancePose(player,st){'
assert anchor in s
s=s.replace(anchor,'''function applyFacialMorphs(player,st){const A=window.WorldAppearance;if(!A||!player.body)return;const avatar=window.NFOptions.character().avatar,values=A.morphValues(st,avatar);if(player.morphBody!==player.body){player.morphBody=player.body;player.morphTargets=A.collectMorphs(player.body);player.morphKey='';}if(player.variantBody!==player.body){player.variantBody=player.body;player.variantMeshes=A.collectVariants(player.body);player.variantKey=null;}const selected=A.variants(st,avatar),variantKey=JSON.stringify(selected);if(player.variantKey!==variantKey){A.applyVariants(player.variantMeshes,selected);player.variantKey=variantKey;}const live=A.expressionWeights(player.morphTargets,values,performance.now()*.001,st.hp);A.applyMorphs(player.morphTargets,live);status.automaticFacialMorphs=Object.keys(live).filter(k=>!Object.hasOwn(values,k)&&live[k]>0).length;status.facialMorphTargets=player.morphTargets.size;status.activeFacialMorphs=[...player.morphTargets.keys()].filter(k=>Object.hasOwn(values,k)).length;if(!status.lastMorphSample||performance.now()-status.lastMorphSample>300){status.lastMorphSample=performance.now();status.facialMorphWeights=A.morphReport(player.morphTargets);}}
 '''+anchor,1)
anchor='applyAppearancePose(player,st);movementPose(player,st,n*.001);'
assert anchor in s
s=s.replace(anchor,'applyAppearancePose(player,st);applyFacialMorphs(player,st);movementPose(player,st,n*.001);',1)
anchor='window.NFRealistic={start,preview:async(id,canvas,options={})=>{'
assert anchor in s
s=s.replace(anchor,"window.NFRealistic={start,inspectMorphs:async id=>{const g=await getAsset(id);return [...window.WorldAppearance.collectMorphs(g.scene).keys()];},inspectVariants:async id=>{const g=await getAsset(id),A=window.WorldAppearance,f=A.collectVariants(g.scene);return {hair:A.variantOptions(f,'hair'),beard:A.variantOptions(f,'beard')};},preview:async(id,canvas,options={})=>{",1)
anchor='model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),h=Math.max(.1,b.max.y-b.min.y)'
assert anchor in s
s=s.replace(anchor,'A?.applyMorphs(A.collectMorphs(model),options.morphs||{});A?.applyVariants(A.collectVariants(model),options.variants||{});'+anchor,1)
p.write_text(s)

# World-space field-route marker follows the current objective; one shared group is reused.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='renderer.render(scene,camera);status.resolution='
assert anchor in s
s=s.replace(anchor,'''const field=window.WorldFieldRoutes?.target(st);let fieldMarker=scene.userData.nfFieldMarker;if(field&&!open&&!fieldMarker){fieldMarker=new T.Group();fieldMarker.name='Field survey marker';const ring=new T.Mesh(ringGeo,materials.poi);ring.rotation.x=-Math.PI/2;ring.scale.setScalar(3.5);ring.position.y=.055;fieldMarker.add(ring);box(fieldMarker,materials.timber,0,.43,0,.09,.86,.09);box(fieldMarker,materials.poi,0,.87,0,.48,.24,.09);scene.add(fieldMarker);scene.userData.nfFieldMarker=fieldMarker;}if(fieldMarker){fieldMarker.visible=!!field&&!open;if(fieldMarker.visible)fieldMarker.position.set(field.x,window.WorldTerrain.surface(st,L,null,field.x,field.z),field.z);}status.fieldRouteMarker=!!field&&!open;'''+anchor,1)
p.write_text(s)

# Keep actual graphics loss data and make startup diagnostics identify the exact stage.
p=r/'visual/bootstrap.js'
edit(p,"window.NFVisualStatus={state:'Recovery graphics active',error:reason};","window.NFVisualStatus={state:'Recovery graphics active',error:reason,previous:window.NFLastRendererLoss||null};")
edit(p,"onLoss:()=>recover('Graphics context lost')","onLoss:()=>recover('Graphics context lost')")
p=Path('project/tools/visual-runtime.mjs')
edit(p,"e.preventDefault();dead=true;api.onLoss?.()","e.preventDefault();if(dead)return;dead=true;const v=window.NFVisualStatus||{};window.NFLastRendererLoss={loaded:v.loaded??0,preset:v.preset??null,geometryCount:v.geometryCount??null,textureCount:v.textureCount??null,resolution:v.resolution??null,assetQueue:v.assetQueue??null,textureQuality:v.textureQuality??null,stage:v.state??null,message:e.statusMessage||''};api.onLoss?.()")

# Region-specific facade details and ground markings use existing materials and shared batched meshes.
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="scenery.js"></script><script src="render.js"></script>')
(r/'scenery.js').write_text((Path('worlds-completion')/'scenery.js').read_text())
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='if(!open&&L.wet){const geom=new T.PlaneGeometry(12,38);'
assert anchor in s
s=s.replace(anchor,'''if(!open&&window.WorldScenery){const roads=window.WorldScenery.roadDetails(L),facades=window.WorldScenery.facadeDetails(L),architecture=window.WorldScenery.architecture(L,api.state().world.genre),landmarkDetails=window.WorldScenery.landmarkDetails(L),pieces=[...window.WorldScenery.pieces(L),...roads,...facades,...architecture,...landmarkDetails];for(const q of pieces){const m=q.mat==='redSign'?materials.nfRedSign??=(new T.MeshStandardMaterial({color:0x9a4138,roughness:.85})):materials[q.mat]||materials.trim;if(q.shape==='box')box(world,m,q.x,q.y,q.z,q.w,q.h,q.d);else cylinder(world,m,q.x,q.y,q.z,q.w,q.h,q.d);}world.userData.nfScenery={theme:window.WorldScenery.theme(L),parts:pieces.length,roadDetails:roads.length,facadeDetails:facades.length,architecture:architecture.length,landmarkDetails:landmarkDetails.length,genre:api.state().world.genre};}else world.userData.nfScenery=null;'''+anchor,1)
anchor='status.fieldRouteMarker=!!field&&!open;'
assert anchor in s
s=s.replace(anchor,anchor+'status.regionalScenery=world.userData.nfScenery||null;',1)
p.write_text(s)

# Verify the actual actor scale, skin/hair material tint and skeletal proportions, rather than merely saved slider values.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='status.regionalScenery=world.userData.nfScenery||null;'
assert anchor in s
s=s.replace(anchor,anchor+"""if(!status.lastCharacterSample||n-status.lastCharacterSample>300){status.lastCharacterSample=n;status.characterPresentation={avatar:window.NFOptions.character().avatar,scale:player.root.scale.toArray(),bones:(player.appearanceBones||[]).map(q=>({key:q.key,ratio:q.bone.scale.x/q.base[0]})).filter(q=>Number.isFinite(q.ratio)),tints:{}};if(player.body)player.body.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m?.userData?.nfAppearance){const k=window.WorldAppearance.meshCategory(m.name)||window.WorldAppearance.meshCategory(o.name);if(k&&status.characterPresentation.tints[k]===undefined)status.characterPresentation.tints[k]=m.color.getHexString();}});}""",1)
p.write_text(s)

# A deliberate renderer disposal calls forceContextLoss; that event must not replace the original failure.
p=r/'visual/bootstrap.js'
edit(p,"function recover(reason){","function recover(reason){if(safe&&started&&actual===null&&window.NFVisualStatus?.state==='Recovery graphics active')return;const before=window.NFVisualStatus||{};const cause={reason:String(reason),state:before.state||null,loaded:before.loaded??0,error:before.error||null,textures:before.textures||null,queue:before.assetQueue||null};try{window.WorldDiagnostics?.record(localStorage,'Graphics recovery',JSON.stringify(cause));}catch{}")
edit(p,"previous:window.NFLastRendererLoss||null","previous:window.NFLastRendererLoss||null,cause")

# Optional texture budget at decode time only; never mutate uploaded textures in a live scene.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='window.NFAssetReceive=(id,b64)=>'
assert anchor in s
s=s.replace(anchor,'''let nfBudgetMode=null;const nfBudgetStats={mode:'original',resized:0,beforePixels:0,afterPixels:0,skipped:0,checked:0,maxSourceDimension:0,maxOutputDimension:0};const nfBudgetSeen=new WeakSet();
function prepareModelTextures(g){const mode=nfBudgetMode??=(window.NFModelTextureBudget?.()||'original');nfBudgetStats.mode=mode;const limit=window.WorldRenderOptions?.modelTextureLimit(mode)??Infinity;if(!Number.isFinite(limit))return g;g.scene.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material])){const map=m?.map;if(!map||nfBudgetSeen.has(map))continue;nfBudgetSeen.add(map);if(map.isDataTexture||map.isCompressedTexture||map.isVideoTexture||map.isCubeTexture){nfBudgetStats.skipped++;continue;}const im=map.image,d=im&&window.WorldRenderOptions.scaledDimensions(im.width,im.height,limit);if(!d){nfBudgetStats.skipped++;continue;}nfBudgetStats.checked++;nfBudgetStats.maxSourceDimension=Math.max(nfBudgetStats.maxSourceDimension,im.width,im.height);nfBudgetStats.beforePixels+=im.width*im.height;if(d.width===im.width&&d.height===im.height){nfBudgetStats.afterPixels+=im.width*im.height;nfBudgetStats.maxOutputDimension=Math.max(nfBudgetStats.maxOutputDimension,im.width,im.height);continue;}try{const c=document.createElement('canvas');c.width=d.width;c.height=d.height;const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.drawImage(im,0,0,d.width,d.height);map.source=new T.Source(c);map.needsUpdate=true;nfBudgetStats.resized++;nfBudgetStats.afterPixels+=d.width*d.height;nfBudgetStats.maxOutputDimension=Math.max(nfBudgetStats.maxOutputDimension,d.width,d.height);}catch{nfBudgetStats.skipped++;nfBudgetStats.afterPixels+=im.width*im.height;nfBudgetStats.maxOutputDimension=Math.max(nfBudgetStats.maxOutputDimension,im.width,im.height);}}});return g;}
'''+anchor,1)
anchor="loader.parse(buf.buffer,'',g=>task.resolve(g),task.reject)"
assert anchor in s
s=s.replace(anchor,"loader.parse(buf.buffer,'',g=>{try{task.resolve(prepareModelTextures(g));}catch(e){task.reject(e);}},task.reject)",1)
anchor='status.assetQueue=assetQueue.snapshot();'
assert anchor in s
s=s.replace(anchor,anchor+'status.modelTextureBudget={...nfBudgetStats};',1)
p.write_text(s)

# Apply the saved camera-sensitivity control to actual pointer rotation.
p=r/'render.js'
edit(p,"yaw+=(e.clientX-camX)*.006;","yaw+=(e.clientX-camX)*.006*(window.NFOptions?.graphics()?.sensitivity??1);")
# Actual renderer frame counter and avatar model identity for acceptance (not a synthetic FPS estimate).
p=Path('project/tools/visual-runtime.mjs')
edit(p,"renderer.render(scene,camera);status.resolution=","renderer.render(scene,camera);status.completedFrames=(status.completedFrames||0)+1;status.actualAvatar=player.body?player.model:null;status.resolution=")

# Deterministic low-poly ground vegetation uses one instanced draw per shade, not hundreds of actors.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="edge>23?-.055+outer*(.055+.038*Math.sin(x*.15+z*.07))+(Math.sin(x*.1)*Math.cos(z*.15)+1.1)*Math.min(6,outer*.17):window.WorldTerrain.height(L,x,z)"
assert anchor in s
s=s.replace(anchor,"edge>23?window.WorldScenery.distantElevation(L,x,z):window.WorldTerrain.height(L,x,z)",1)
anchor="batchStatic(world);"
assert anchor in s
s=s.replace(anchor,'''batchStatic(world);world.userData.nfVegetation=0;if(!open&&window.WorldScenery){const plants=window.WorldScenery.vegetation(L),palette=[0x566b37,0x78884b,0x3d5937];for(let shade=0;shade<palette.length;shade++){for(const kind of ['grass','fern']){const list=plants.filter(q=>q.shade===shade&&q.kind===kind);if(!list.length)continue;const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(window.WorldScenery.plantGeometry(kind),3));geometry.computeVertexNormals();const material=new T.MeshStandardMaterial({color:palette[shade],roughness:1,side:T.DoubleSide});const mesh=new T.InstancedMesh(geometry,material,list.length),dummy=new T.Object3D();mesh.userData.localMaterial=true;for(const [i,q] of list.entries()){dummy.position.set(q.x,window.WorldTerrain.sample(L,q.x,q.z),q.z);dummy.rotation.set(0,q.rotation,0);dummy.scale.set(q.width,q.height,q.width);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();world.add(mesh);}}world.userData.nfVegetation=plants.length;world.userData.nfPlantGeometry=true;}''',1)
anchor="status.regionalScenery=world.userData.nfScenery||null;"
assert anchor in s
s=s.replace(anchor,anchor+"status.vegetationInstances=world.userData.nfVegetation||0;status.detailedPlants=!!world.userData.nfPlantGeometry;",1)
p.write_text(s)

# Separate acceleration from collision-limited motion and identify actual animation capabilities.
p=r/'render.js'
edit(p,"const requested=Math.hypot(dx,dz),priorMotion=motion;if(requested>.08){const magnitude=Math.min(requested,1,priorMotion+dt*9);dx=dx/requested*magnitude;dz=dz/requested*magnitude;}else{dx=dz=0;}const ox=s.x,oz=s.z;","const command=window.WorldMovement.input(s,dx,dz,dt);dx=command.x;dz=command.z;const ox=s.x,oz=s.z;")
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="setMotion(player,view.swing>0?'idle':view.motion>.001?(window.NFOptions?.sprint()&&player.actions.run?'run':'walk'):'idle');"
assert anchor in s
s=s.replace(anchor,"const locomotion=window.WorldMovement.locomotionClip(player.actions,view.motion>.001&&!view.swing,window.NFOptions?.sprint());setMotion(player,locomotion.clip);player.action?.setEffectiveTimeScale(locomotion.rate);status.locomotion={clip:locomotion.clip,rate:locomotion.rate,nativeRun:locomotion.nativeRun,available:Object.keys(player.actions)};",1)
p.write_text(s)

# All creator entry points and internal refreshes must invoke the fully decorated creator.
# Run after earlier patches, which still rely on the original creator text anchors.
p=r/'visual/creator.js'
s=p.read_text()
for old,new in [("persist();creator()","persist();window.NFCreator()"),("cardButton('Character creator','Choose and customize your 3D avatar',creator)","cardButton('Character creator','Choose and customize your 3D avatar',()=>window.NFCreator())"),("btn('Character creator',creator)","btn('Character creator',()=>window.NFCreator())")]:
 assert old in s,old
 s=s.replace(old,new)
p.write_text(s)

# One identity for a resident in the 3D world and the dialogue portrait; shared clothing rules for preview and gameplay.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="contactModels[st.world.genre]"
assert anchor in s
s=s.replace(anchor,"window.WorldPresentation.residentAvatar(st,npc.id)",1)
anchor='const available=body.getObjectByName(style==="shirt"?"Top_shirt":"Top_tee");const chosen=style!=="original"&&available?new Set(style==="shirt"?["Top_shirt","Skin_shirt","Trousers","Shoes"]:["Top_tee","Skin_tee","Trousers","Shoes"]):showParts;'
assert anchor in s
s=s.replace(anchor,'const available=[];body.traverse(q=>{if(q.isMesh)available.push(label(q));});const chosen=window.WorldAppearance.outfitSelection(style,available,showParts);',1)
anchor="const owned=[];const A=window.WorldAppearance;model.traverse(o=>{if(o.isMesh){const k=label(o),choice=options.outfit||'original';if(choice!=='original'&&outfitParts.has(k)){if(/shirt|tee/i.test(k))o.visible=k.toLowerCase().includes(choice);}"
assert anchor in s
s=s.replace(anchor,"const owned=[];const A=window.WorldAppearance,available=[];model.traverse(q=>{if(q.isMesh)available.push(label(q));});const chosen=A.outfitSelection(options.outfit||'original',available,showParts);model.traverse(o=>{if(o.isMesh){const k=label(o);if(outfitParts.has(k))o.visible=chosen.has(k);",1)
p.write_text(s)

# Paint optional markings in bind-pose model space on actual skin surfaces. No new texture downloads.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='window.NFRealistic={start,inspectMorphs:'
assert anchor in s
s=s.replace(anchor,"function applySkinMarks(model,selected,previous,facial='original'){\n const A=window.WorldAppearance;\n // Restore only our own material callbacks, never change shared source textures or geometry.\n if(previous)for(const q of previous){q.mat.onBeforeCompile=q.before;q.mat.customProgramCacheKey=q.cache;q.mat.needsUpdate=true;}\n const entries=[],applied=[];if(facial==='original'&&!Object.values(selected||{}).some(Boolean))return {entries,applied};\n model.updateMatrixWorld(true);const inv=model.matrixWorld.clone().invert(),bounds=new T.Box3(),meshes=[];\n model.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry?.attributes?.position)return;const mats=Array.isArray(o.material)?o.material:[o.material];const skin=mats.map((m,i)=>({m,i})).filter(q=>q.m?.isMeshStandardMaterial&&(A.meshCategory(q.m.name)||A.meshCategory(o.name))==='skin');if(!skin.length)return;const matrix=inv.clone().multiply(o.matrixWorld),pos=o.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(matrix);bounds.expandByPoint(v);}const face=A.faceSurface(o)&&facial!=='original';let faceBounds=null;if(face){const fb=new T.Box3();for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(matrix);fb.expandByPoint(v);}if(!fb.isEmpty())faceBounds=fb;}meshes.push({o,skin,matrix,pos,faceBounds,centers:[new T.Vector3(),new T.Vector3(),new T.Vector3()],enabled:[0,0,0]});});\n if(bounds.isEmpty())return {entries,applied};const targets=A.markTargets(bounds);if(!targets)return {entries,applied};const h=targets.height;\n for(const [k,index] of A.markTypes.map((k,i)=>[k,i])){if(!selected[k])continue;let best=null,score=Infinity;for(const q of meshes){const v=new T.Vector3();for(let i=0;i<q.pos.count;i++){v.fromBufferAttribute(q.pos,i).applyMatrix4(q.matrix);const t=targets[k],d=(v.x-t.x)**2+(v.y-t.y)**2+.3*(v.z-t.z)**2;if(d<score){score=d;best={q,v:v.clone()};}}}if(best){best.q.centers[index].copy(best.v);best.q.enabled[index]=1;applied.push(k);}}\n for(const q of meshes){if(!q.enabled.some(Boolean)&&!q.faceBounds)continue;const old=Array.isArray(q.o.material)?q.o.material:[q.o.material],next=old.slice();\n for(const {m,i} of q.skin){let mat=m;if(!m.userData.nfOwnedMaterial){mat=m.clone();mat.userData.nfOwnedMaterial=true;next[i]=mat;}const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey;entries.push({mat,before,cache});\n mat.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);shader.uniforms.nfMarkMatrix={value:q.matrix};shader.uniforms.nfMarkCenters={value:q.centers};shader.uniforms.nfMarkEnabled={value:new T.Vector3(...q.enabled)};shader.uniforms.nfMarkHeight={value:h};shader.uniforms.nfBeardMin={value:q.faceBounds?.min||new T.Vector3()};shader.uniforms.nfBeardSize={value:q.faceBounds?.getSize(new T.Vector3())||new T.Vector3(1,1,1)};shader.uniforms.nfBeardMode={value:q.faceBounds?A.facialHairStyles.indexOf(facial):0};\n shader.vertexShader='varying vec3 vNFMarkPos; uniform mat4 nfMarkMatrix;\\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nvNFMarkPos=(nfMarkMatrix*vec4(position,1.0)).xyz;');\n shader.fragmentShader='varying vec3 vNFMarkPos; uniform vec3 nfMarkCenters[3]; uniform vec3 nfMarkEnabled; uniform float nfMarkHeight; uniform vec3 nfBeardMin; uniform vec3 nfBeardSize; uniform float nfBeardMode;\\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n vec3 ns=(vNFMarkPos-nfMarkCenters[0])/nfMarkHeight;\n float scarLine=abs(ns.x-0.32*ns.y);\n float scar=(1.0-smoothstep(0.0015,0.004,scarLine))*(1.0-smoothstep(0.012,0.027,abs(ns.y)))*(1.0-smoothstep(0.014,0.035,abs(ns.z)))*nfMarkEnabled.x;\n diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.69,0.49,0.48)+vec3(0.10,0.035,0.028),scar*0.72);\n vec3 nb=(vNFMarkPos-nfMarkCenters[1])/nfMarkHeight;\n float birth=(1.0-smoothstep(0.005,0.011,length(nb*vec3(1.0,1.3,0.75))))*nfMarkEnabled.y;\n diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.58,0.43,0.38),birth*0.7);\n vec3 nt=(vNFMarkPos-nfMarkCenters[2])/nfMarkHeight;\n float rr=length(nt.xy*vec2(1.0,1.25));\n float ring=(1.0-smoothstep(0.0013,0.0031,abs(rr-0.012)))*(1.0-smoothstep(0.013,0.031,abs(nt.z)));\n float diamond=(1.0-smoothstep(0.0012,0.0026,abs(abs(nt.x)+abs(nt.y)-0.007)))*(1.0-smoothstep(0.013,0.031,abs(nt.z)));\n diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.22,0.29,0.32),max(ring,diamond)*nfMarkEnabled.z*0.86);\n if(nfBeardMode>0.5){vec3 f=(vNFMarkPos-nfBeardMin)/max(nfBeardSize,vec3(0.0001));float x=abs(f.x-.5);float front=smoothstep(.53,.72,f.z);float lower=smoothstep(.15,.24,f.y)*(1.-smoothstep(.40,.53,f.y));float chin=(1.-smoothstep(.16,.24,x))*lower;float upper=smoothstep(.36,.41,f.y)*(1.-smoothstep(.48,.53,f.y))*(1.-smoothstep(.21,.29,x))*smoothstep(.025,.07,x);float mask=nfBeardMode<1.5?lower*(1.-smoothstep(.40,.49,x))*.46:nfBeardMode<2.5?max(chin,upper)*.76:upper*.83;float grain=fract(sin(dot(floor(f.xy*vec2(180.,220.)),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.25,.22,.20),mask*front*(.55+.45*grain));}`);};\n mat.customProgramCacheKey=()=>cache.call(mat)+'|nf-skin-marks-v1';mat.needsUpdate=true;\n }q.o.material=Array.isArray(q.o.material)?next:next[0];}return {entries,applied,facialHair:meshes.some(q=>q.faceBounds)?facial:'original'};\n}\n"+anchor,1)
anchor='const live=A.expressionWeights(player.morphTargets,values,performance.now()*.001,st.hp);'
assert anchor in s
s=s.replace(anchor,"const chosenMarks=A.marks(st,avatar),facial=A.facialHair(st,avatar),markKey=JSON.stringify([chosenMarks,facial]);if(player.markBody!==player.body||player.markKey!==markKey){const old=player.markBody===player.body?player.markEntries:null;const result=applySkinMarks(player.body,chosenMarks,old,facial);player.markEntries=result.entries;player.markBody=player.body;player.markKey=markKey;status.appliedSkinMarks=result.applied;status.facialHair=result.facialHair||'original';}"+anchor,1)
anchor='A?.applyVariants(A.collectVariants(model),options.variants||{});'
assert anchor in s
s=s.replace(anchor,anchor+"const skinResult=applySkinMarks(model,options.marks||{},null,options.facialHair||'original');for(const q of skinResult.entries)if(!owned.includes(q.mat))owned.push(q.mat);",1)
p.write_text(s)

# Walk directly through atlas-connected regional exits. Preserve the established travel rules and saves.
p=r/'render.js'
edit(p,'const ax=s.x-ox,az=s.z-oz,actual=Math.hypot(ax,az);',"const crossing=window.WorldMovement?.crossGate(s,dx,dz,dt,Atlas.adjacent(s.world.zone),travel,n=>Expansion.canTravel(s.world,Simulation.init(s.world),n),n=>Atlas.adjacent(n));if(crossing){persist();toast('Entered '+Worlds.genres[s.world.genre].towns[s.world.zone]);}const ax=crossing?0:s.x-ox,az=crossing?0:s.z-oz,actual=Math.hypot(ax,az);")
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='batchStatic(world);world.userData.nfVegetation=0;'
assert anchor in s
s=s.replace(anchor,"if(!open&&window.WorldMovement){const gates=window.NFRegionGates?.()||[];for(const g of gates){const x=g.x-g.dx*.35,z=g.z-g.dz*.35;for(const side of [-1,1]){const px=x+g.dz*side*1.35,pz=z-g.dx*side*1.35;box(world,materials.timber,px,.6,pz,.14,1.2,.14);box(world,materials.poi,px,1.14,pz,.25,.25,.25);}}world.userData.nfRegionGates=gates.length;}else world.userData.nfRegionGates=0;"+anchor,1)
p.write_text(s)
p=r/'index.html'
edit(p,'</style>','#nf-region-exit{position:absolute;bottom:22%;left:50%;transform:translateX(-50%);padding:7px 12px;background:#142a2ce8;border:1px solid #9aaf8c;color:#eff4dc;border-radius:9px;font-size:12px;z-index:20;pointer-events:none;text-align:center;max-width:62%}#nf-region-exit[hidden]{display:none}</style>')
edit(p,'</body>','<script src="region-crossing-ui.js"></script></body>')
(r/'region-crossing-ui.js').write_text("'use strict';(()=>{const hint=document.createElement('div');hint.id='nf-region-exit';hint.hidden=true;document.body.append(hint);window.NFRegionGates=()=>WorldMovement.edgeGates(s,Atlas.adjacent(s.world.zone));const old=updateHUD;updateHUD=function(now){old(now);const g=!paused&&!document.hidden?WorldMovement.nearGate(s,Atlas.adjacent(s.world.zone)):null;hint.hidden=!g;if(g){const open=Expansion.canTravel(s.world,Simulation.init(s.world),g.zone);hint.textContent=(open?'Walk through exit to ':'Route closed: ')+Worlds.genres[s.world.genre].towns[g.zone];}};})();")

# Dispose shared GLTF cache generations, including queued parses that finish after shutdown.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='assets.clear();renderer.dispose();renderer.forceContextLoss();canvas.remove()'
assert anchor in s
s=s.replace(anchor,"const freed=new WeakSet(),release=o=>{if(o&&typeof o.dispose==='function'&&!freed.has(o)){freed.add(o);o.dispose();}};window.WorldPerformance.retireCache(assets,assetQueue,g=>{g?.scene?.traverse(o=>{if(o.isSkinnedMesh)release(o.skeleton);if(o.isMesh){release(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material])){for(const v of Object.values(m||{}))if(v?.isTexture)release(v);release(m);}}});}).catch(()=>{});renderer.dispose();renderer.forceContextLoss();canvas.remove()",1)
p.write_text(s)

# Give walk-only rigs actual additional sprint limb articulation, plus a small damped turning lean.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
s=s.replace('function movementPose(a,st,phase){','function movementPose(a,st,phase,view){',1)
anchor="const pose=V.pose(st,phase);status.movementPose=pose?.mode||'normal';"
assert anchor in s
s=s.replace(anchor,"const pose=V.pose(st,phase)||(!view.paused&&view.motion>.01&&!view.swing&&window.NFOptions?.sprint()&&!a.actions.run?V.runPose(phase):null);status.movementPose=pose?.mode||'normal';",1)
# The body tilt is separate from the movement heading and does not change collision or position.
anchor='movementPose(player,st,n*.001);status.weaponAnimation=null;'
assert anchor in s
s=s.replace(anchor,"movementPose(player,st,n*.001,view);if(player.body){const heading=player.root.rotation.y,V=window.WorldVisualGear;const target=view.motion>.01&&!view.paused?V.turningLean(player.nfLastHeading??heading,heading,dt):0;player.nfLastHeading=heading;player.nfLean=(player.nfLean||0)+(target-(player.nfLean||0))*Math.min(1,dt*12);player.body.rotation.z=player.nfLean;status.turningLean=player.nfLean;}status.weaponAnimation=null;",1)
p.write_text(s)

# Style the existing current-reply dialogue screen and animated menu using local assets only.
p=r/'index.html'
edit(p,'</style>','.nf-story-dialogue .conversation-head{display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #9aa99855}.nf-story-dialogue .conversation-reply{font-size:16px;line-height:1.55;border-left:3px solid #a4ba96;padding:12px 14px;background:#1a2d30ed;border-radius:0 8px 8px 0;white-space:pre-wrap}.nf-story-dialogue .nf-dialogue-portrait{width:78px;height:106px;object-fit:cover;object-position:50% 18%}.nf-story-dialogue .nf-dialogue-audio{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.nf-menu-title-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:78px}.nf-menu-copy{min-width:0;flex:1}.nf-menu-avatar{width:65px;height:85px;object-fit:cover;object-position:center 18%;border-radius:8px;border:1px solid #aab7a966}.nf-main-banner{background:linear-gradient(125deg,#172829,#36514a,#172829);background-size:180% 180%;animation:nf-menu-in .28s ease-out,nf-banner-drift 15s ease-in-out infinite alternate}@keyframes nf-banner-drift{from{background-position:0% 50%}to{background-position:100% 50%}}@media(prefers-reduced-motion:reduce){.nf-main-banner{animation:none}}</style>')

# Reuse the existing textured tree meshes and canopy visibility handling for dense forest regions.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='const treeGroup=new T.Group();world.add(treeGroup);treeGroup.userData.foliage=true;'
assert anchor in s
s=s.replace(anchor,anchor+"const additionalTrees=window.WorldScenery.forestTrees(L,trees),regionalTrees=[...trees,...additionalTrees];world.userData.nfExtraTrees=additionalTrees.length;",1)
start=s.index('const additionalTrees=window.WorldScenery.forestTrees')
end=s.index("if(!treeLoading",start)
part=s[start:end]
assert part.count('of trees)')==2
s=s[:start]+part.replace('of trees)','of regionalTrees)')+s[end:]
anchor='status.vegetationInstances=world.userData.nfVegetation||0;'
assert anchor in s
s=s.replace(anchor,anchor+"status.extraForestTrees=world.userData.nfExtraTrees||0;",1)
p.write_text(s)

# Audit genuine packaged avatar capabilities.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='window.NFRealistic={start,inspectMorphs:'
assert anchor in s
s=s.replace(anchor,"window.NFRealistic={start,inspectCapabilities:async id=>{const g=await getAsset(id);return window.WorldAppearance.inspectModel(g.scene,label);},inspectMorphs:",1)
p.write_text(s)

# Device-feedback polish: textured organic canopy, genre-aware actor surface profiles, smaller touch menus.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="function applyAppearance(player,st){"
assert anchor in s
s=s.replace(anchor,"function dressActor(a,genre,role,id){if(!a.body)return;const A=window.WorldAppearance,style=A.actorLook(genre,role,id),key=JSON.stringify(style);if(a.lookBody===a.body&&a.lookKey===key)return;a.lookBody=a.body;a.lookKey=key;a.lookKind=style.kind;let count=0;a.body.traverse(o=>{if(!o.isMesh)return;const arr=Array.isArray(o.material)?o.material:[o.material];let changed=false;const next=arr.map(m=>{if(!m?.color)return m;const category=A.meshCategory(m.name)||A.meshCategory(o.name)||A.materialProfile(m.name,o.name)?.kind;if(!['skin','hair','clothing'].includes(category))return m;let copy=m;if(!m.userData.nfActorLook){copy=m.clone();copy.userData.nfOwnedMaterial=true;copy.userData.nfActorLook=true;copy.userData.nfOriginalLook=m.color.getHex();changed=true;}copy.color.setHex(copy.userData.nfOriginalLook).multiply(new T.Color(style[category]));if(copy.isMeshStandardMaterial)copy.roughness=style.roughness;count++;return copy;});if(changed)o.material=Array.isArray(o.material)?next:next[0];});a.lookMaterials=count;}\nfunction organicTrees(parent,trees,L){const P=window.WorldScenery;if(!P)return;const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');if(!ctx)return;let seed=19;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<950;i++){const a=random()*Math.PI*2,r=Math.sqrt(random())*110,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;ctx.fillStyle=['#30452b','#4e6636','#647b3e','#3c592f','#84924e'][Math.floor(random()*5)];ctx.save();ctx.translate(x,y);ctx.rotate(a+random());ctx.beginPath();ctx.ellipse(0,0,2+random()*5,1.2+random()*2.4,0,0,Math.PI*2);ctx.fill();ctx.restore();}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const leafMat=new T.MeshStandardMaterial({map:tex,alphaTest:.36,side:T.DoubleSide,roughness:1});const bark=new T.CylinderGeometry(.58,1,1,8),leaf=new T.PlaneGeometry(1,1),dummy=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3();for(const [x,z,h,y] of trees){const q=P.treeShape(h,y,['forest','grove','snow','ridge'].includes(L.theme));const g=new T.Group();g.position.set(x,window.WorldTerrain.sample(L,x,z),z);g.userData.tree={x,z,h};const trunks=new T.InstancedMesh(bark,materials.timber,q.stems.length);for(const [i,k] of q.stems.entries()){from.fromArray(k.from);to.fromArray(k.to);v.subVectors(to,from);dummy.position.copy(from).addScaledVector(v,.5);dummy.quaternion.setFromUnitVectors(up,v.clone().normalize());dummy.scale.set(k.r,v.length(),k.r);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);}trunks.instanceMatrix.needsUpdate=true;trunks.computeBoundingSphere();trunks.receiveShadow=true;trunks.castShadow=true;trunks.userData.shared=true;g.add(trunks);const foliage=new T.InstancedMesh(leaf,leafMat,q.leaves.length*3);let i=0;for(const k of q.leaves)for(let j=0;j<3;j++){dummy.position.set(k.x,k.y,k.z);dummy.rotation.set(j===2?Math.PI/3:0,k.angle+j*Math.PI/3,0);dummy.scale.set(k.w,k.height,1);dummy.updateMatrix();foliage.setMatrixAt(i++,dummy.matrix);}foliage.instanceMatrix.needsUpdate=true;foliage.computeBoundingSphere();foliage.receiveShadow=true;foliage.castShadow=true;foliage.userData.shared=true;g.add(foliage);parent.add(g);}parent.userData.nfTreeResources=[bark,leaf,leafMat,tex];}\n"+anchor,1)
a=s.index('if(treeAsset){for(const [x,z,h,y] of regionalTrees)')
b=s.index(' if(!L.urban)',a)
s=s[:a]+"organicTrees(treeGroup,regionalTrees,L);if(!treeLoading&&ready){treeLoading=true;getAsset('pine').then(g=>{if(!dead)treeAsset=g;}).catch(()=>{});}"+s[b:]
anchor="want.add(id);a.root.position.set(e.x,"
assert anchor in s
s=s.replace(anchor,"want.add(id);dressActor(a,st.world.genre,'enemy',id);a.root.position.set(e.x,",1)
anchor="const d=Math.hypot(st.x-npc.x,st.z-npc.z),tier="
assert anchor in s
s=s.replace(anchor,"dressActor(a,st.world.genre,'resident',npc.id);"+anchor,1)
anchor="status.actorLOD={animated:0,static:0,marker:0,hidden:0};"
assert anchor in s
s=s.replace(anchor,"status.actorLooks=[...entities.entries()].filter(([id,a])=>a.lookMaterials>0).map(([id,a])=>({id,kind:a.lookKind,materials:a.lookMaterials}));status.organicTrees=world.children.find(o=>o.userData.foliage)?.children.length||0;"+anchor,1)
# Dispose the shared per-rebuild tree resources exactly once, including instances.
anchor="const treeGroup=new T.Group();world.add(treeGroup);treeGroup.userData.foliage=true;"
assert anchor in s
s=s.replace(anchor,anchor+"treeGroup.addEventListener('removed',()=>{for(const o of treeGroup.children)o.traverse(n=>{if(n.isInstancedMesh)n.dispose();});for(const q of treeGroup.userData.nfTreeResources||[])q.dispose();});",1)
p.write_text(s)
p=r/'index.html'
edit(p,'</style>','.nf-compact-hub .nf-menu-title-row{min-height:42px}.nf-compact-hub .nf-menu-avatar{width:42px;height:52px}.nf-compact-hub .nf-menu-banner{padding:6px 10px;margin:4px 0}.nf-compact-hub .nf-menu-banner strong{font-size:13px;letter-spacing:.5px}.nf-compact-hub .nf-menu-banner p{margin:3px 0;font-size:11px}.nf-compact-hub .nf-menu-tabs{margin:5px 0;gap:4px}.nf-compact-hub .nf-menu-tabs button{min-height:30px;padding:4px 8px;font-size:11px}.nf-compact-hub .nf-menu-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.nf-compact-hub .nf-menu-grid>*{min-height:42px;padding:6px 8px}.nf-compact-hub .nf-menu-grid p{font-size:10px;margin:2px 0}.nf-story-dialogue .conversation-head{padding:4px 0;gap:8px}.nf-story-dialogue .nf-dialogue-portrait{width:48px;height:64px}.nf-story-dialogue .conversation-reply{padding:8px 10px;font-size:14px;line-height:1.4}.nf-story-dialogue .nf-dialogue-audio{margin:4px 0;gap:4px}.nf-story-dialogue .nf-dialogue-audio button{min-height:30px;padding:4px 8px;font-size:11px}@media(max-width:600px){.nf-compact-hub .nf-menu-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>')

# Project Zomboid-inspired auditory investigation and biome-specific ground tint; no external runtime services.
p=r/'render.js'
edit(p,'if(dodgeTime<=0)window.WorldMovement?.sprintCost(s,dt,actual);','window.WorldMovement?.movementNoise(s,actual);if(dodgeTime<=0)window.WorldMovement?.sprintCost(s,dt,actual);')
p=r/'combat-v2.js'
edit(p,"if(!e){const barrier=root.Settlement?.strikeBarrier(s,f,a?.range||1.9,damage);","root.WorldMovement?.emitNoise(s,isRanged?'ranged':'melee');if(!e){const barrier=root.Settlement?.strikeBarrier(s,f,a?.range||1.9,damage);")
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='gc.push(shade,shade,shade);'
assert anchor in s
s=s.replace(anchor,"gc.push(...window.WorldTerrain.groundColor(L,x,z,api.state().world.genre));",1)
p.write_text(s)

# Survival vehicles coexist with the existing scripted vehicle events. The local driver is transient; cars are saved.
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="vehicles.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="vehicles-ui.js"></script></body>')
edit(p,'</style>','#nf-vehicle-status{position:absolute;left:50%;bottom:26%;transform:translateX(-50%);background:#182526e8;color:#f0e5cf;border-radius:6px;padding:4px 9px;font-size:12px;pointer-events:none;z-index:18}#nf-vehicle-status[hidden]{display:none}</style>')
for n in ['vehicles.js','vehicles-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=r/'immersion.js'
edit(p,'function move(s,x,z,dt){','function move(s,x,z,dt){if(root.WorldVehicles?.drive(s,x,z,dt))return;')
p=r/'expansion.js'
edit(p,"if(root.WorldFieldRoutes&&!root.WorldFieldRoutes.valid(x))throw Error('Invalid field routes.');","if(root.WorldFieldRoutes&&!root.WorldFieldRoutes.valid(x))throw Error('Invalid field routes.');if(root.WorldVehicles&&!root.WorldVehicles.valid(x))throw Error('Invalid survival vehicles.');")
p=r/'render.js'
s=p.read_text()
# Do not accidentally transport a parked car using the walking travel menu.
assert 'function travel(i){' in s
s=s.replace('function travel(i){','function travel(i){if(window.WorldVehicles?.driver(s)&&!window.WorldVehicles.traveling(s)){toast("Use the vehicle controls at a regional exit.");return false;}',1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function applyAppearance(player,st){'
assert anchor in s
s=s.replace(anchor,"function survivalVehicleModels(st,open,L){const V=window.WorldVehicles;if(!V)return;let group=world.children.find(o=>o.userData.nfVehicles);if(!group&&!open&&V.enabled(st)){group=new T.Group();group.userData.nfVehicles=true;group.userData.models=new Map();world.add(group);group.addEventListener('removed',()=>{const freed=new Set();group.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(!freed.has(m)){freed.add(m);m.dispose();}}});});}if(!group)return;group.visible=!open;const list=open?[]:V.local(st),models=group.userData.models;for(const v of list){let g=models.get(v.id);if(!g){g=new T.Group();models.set(v.id,g);group.add(g);const P=window.WorldScenery,profile=P.vehicleProfile(v.type);const paint=new T.MeshStandardMaterial({color:profile.paint,roughness:.58,metalness:.20,side:T.DoubleSide}),glass=new T.MeshStandardMaterial({color:0x25383b,roughness:.20,metalness:.28,side:T.DoubleSide}),rubber=new T.MeshStandardMaterial({color:0x242727,roughness:.96}),steel=new T.MeshStandardMaterial({color:0x777a74,roughness:.68,metalness:.32}),trim=new T.MeshStandardMaterial({color:0x343a39,roughness:.83});const loft=(sections,cab)=>{const faces=P.loftRings(sections),buffers=[[],[]],geo=new T.BufferGeometry();for(const f of faces){const verts=f.vertices,pos=buffers[cab&&['side','end'].includes(f.panel)?1:0];for(const k of (verts.length===4?[0,2,1,0,3,2]:[0,2,1]))pos.push(...verts[k]);}const pos=buffers.flat();geo.addGroup(0,buffers[0].length/3,0);if(buffers[1].length)geo.addGroup(buffers[0].length/3,buffers[1].length/3,1);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();const mesh=new T.Mesh(geo,[paint,glass]);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);};loft(profile.body,false);loft(profile.cabin,true);const part=(w,h,d,x,y,z,m)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q);return q;};for(const side of [-1,1]){for(const z of [-.99,1]){const wheel=new T.Mesh(new T.CylinderGeometry(profile.wheelRadius,profile.wheelRadius,.23,20),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.71,profile.wheelRadius,z);wheel.castShadow=true;g.add(wheel);const rim=new T.Mesh(new T.CylinderGeometry(.18,.18,.035,12),steel);rim.rotation.z=Math.PI/2;rim.position.set(side*.835,profile.wheelRadius,z);g.add(rim);const hub=new T.Mesh(new T.CylinderGeometry(.065,.065,.04,10),trim);hub.rotation.z=Math.PI/2;hub.position.set(side*.855,profile.wheelRadius,z);g.add(hub);}part(.045,.035,.18,side*.757,.77,.15,steel);part(.045,.04,.16,side*.757,.77,-.52,steel);part(.17,.11,.13,side*.79,.95,.66,trim);part(.26,.12,.08,side*.43,.67,1.49,new T.MeshStandardMaterial({color:0xccc2a0,roughness:.32}));part(.22,.12,.06,side*.48,.69,-1.49,new T.MeshStandardMaterial({color:0x843832,roughness:.4}));if(profile.truck)part(.10,.34,1.00,side*.67,.90,-.80,paint);else part(.032,.24,.06,side*.625,1.02,-.10,paint);}part(1.40,.13,.12,0,.47,1.48,trim);part(1.40,.13,.12,0,.47,-1.48,trim);part(.61,.12,.04,0,.61,1.50,trim);for(let k=0;k<5;k++)part(.05,.09,.045,(k-2)*.10,.61,1.525,steel);part(.30,.11,.035,0,.52,-1.55,steel);g.userData.nfVehicleMesh='beveled';}g.position.set(v.x,window.WorldTerrain.sample(L,v.x,v.z),v.z);g.rotation.y=v.yaw;g.visible=true;}for(const [id,g] of models)if(!list.some(v=>v.id===id)){const freed=new Set();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(!freed.has(m)){freed.add(m);m.dispose();}}});g.removeFromParent();models.delete(id);}status.survivalVehicles=list.length;status.vehicleGeometry=[...models.values()].filter(g=>g.userData.nfVehicleMesh==='beveled').length;status.driving=!!V.driver(st);}\n"+anchor,1)
anchor='renderer.render(scene,camera);status.completedFrames='
assert anchor in s
s=s.replace(anchor,"survivalVehicleModels(st,open,L);if(player.body)player.body.visible=!window.WorldVehicles?.driver(st);renderer.render(scene,camera);status.completedFrames=",1)
p.write_text(s)

# Actual searchable storage cabinets in existing building interiors.
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="containers.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="containers-ui.js"></script></body>')
for n in ['containers.js','containers-ui.js']:(r/n).write_text((Path('worlds-completion')/n).read_text())
p=r/'expansion.js'
edit(p,"if(root.WorldVehicles&&!root.WorldVehicles.valid(x))throw Error('Invalid survival vehicles.');","if(root.WorldVehicles&&!root.WorldVehicles.valid(x))throw Error('Invalid survival vehicles.');if(root.WorldContainers&&!root.WorldContainers.valid(x))throw Error('Invalid room containers.');")
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='batchStatic(world);world.userData.nfVegetation=0;'
assert anchor in s
s=s.replace(anchor,"const decor=open?window.WorldScenery.interiorTrim(open,state.world.genre):[];for(const q of decor)box(world,materials[q.mat]||materials.trim,q.x,q.y,q.z,q.w,q.h,q.d);world.userData.nfInteriorTrim=decor.length;const cabinet=open&&window.WorldContainers?.location(state,open);if(cabinet){const q=cabinet;box(world,materials.timber,q.x,q.y,q.z,q.w,q.h,q.d);for(const side of [-1,1]){box(world,materials.trim,q.x+q.w*.53,q.y,q.z+side*q.d*.25,.035,q.h-.10,q.d*.44);box(world,materials.metal,q.x+q.w*.62,q.y,q.z+side*.07,.055,.035,.025);}world.userData.nfCabinet=true;}else world.userData.nfCabinet=false;"+anchor,1)
p.write_text(s)

# Expose actual interior furniture geometry for the acceptance test, not menu-only status.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='status.regionalScenery=world.userData.nfScenery||null;'
assert anchor in s
s=s.replace(anchor,anchor+"status.cabinetRendered=!!world.userData.nfCabinet;status.interiorTrim=world.userData.nfInteriorTrim||0;",1)
p.write_text(s)

# Nearby NPCs and infected use actual native facial morphs rather than fixed expressions.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="function dressActor(a,genre,role,id){"
assert anchor in s
s=s.replace(anchor,"function residentFace(a,id,mode,n){if(!a.body)return;if(a.nfFaceBody!==a.body){a.nfFaceBody=a.body;a.nfFaceTargets=window.WorldAppearance.collectMorphs(a.body);}if(a.nfFaceTargets.size){const values=window.WorldAppearance.residentExpression(a.nfFaceTargets,n*.001,id,mode);window.WorldAppearance.applyMorphs(a.nfFaceTargets,values);a.nfFaceMode=mode;a.nfFaceCount=a.nfFaceTargets.size;}}"+anchor,1)
anchor="if(tier==='animated')a.mixer?.update(view.paused?0:dt);"
assert anchor in s
s=s.replace(anchor,"if(tier==='animated'){a.mixer?.update(view.paused?0:dt);const life=window.NPCLife?.entry(st,npc.id),danger=st.enemies.some(e=>e.hp>0&&Math.hypot(e.x-npc.x,e.z-npc.z)<4);residentFace(a,npc.id,life?.a?.hp<45?'hurt':danger?'alert':'calm',n);}",1)
anchor="status.actorLooks=[...entities.entries()]"
assert anchor in s
s=s.replace(anchor,"status.residentExpressions=[...entities.entries()].filter(([id,a])=>a.nfFaceCount>0).map(([id,a])=>({id,mode:a.nfFaceMode,targets:a.nfFaceCount}));"+anchor,1)
p.write_text(s)

# Animate real finger joints during weapon handling; restore each original joint before the next animation frame.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function applyWeaponPose(a,q){'
assert anchor in s
s=s.replace(anchor,"function applyFingerGrip(a,mode){if(!a.body)return;const V=window.WorldVisualGear;if(a.nfGripBody!==a.body){a.nfGripBody=a.body;a.nfGripBones=[];a.body.traverse(b=>{if(!b.isBone)return;const role=V.fingerRole(b.name);if(role)a.nfGripBones.push({bone:b,role});});}a.actionPose??=[];for(const p of a.nfGripBones){const angle=V.gripAngle(p.role,mode);a.actionPose.push({bone:p.bone,base:p.bone.quaternion.clone()});p.bone.rotateZ(angle*p.role.side);}status.grip={mode,bones:a.nfGripBones.length};}"+anchor,1)
anchor='survivalVehicleModels(st,open,L);if(player.body)player.body.visible=!window.WorldVehicles?.driver(st);'
assert anchor in s
s=s.replace(anchor,"if(player.body&&!view.paused){const id=window.Catalog.state(st).equipped.weapon;applyFingerGrip(player,status.weaponAnimation?.mode==='reload'?'reload':view.swing>0?(id?'weapon':'fist'):id?'weapon':'relaxed');}"+anchor,1)
p.write_text(s)

# Render a bounded, periodically refreshed planar reflection of the actual world. Low presets retain sky-only water.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='fogDensity:{value:.009}},vertexShader:'
assert anchor in s
s=s.replace(anchor,'fogDensity:{value:.009},reflectionMap:{value:null},reflectionMatrix:{value:new T.Matrix4()},reflectionStrength:{value:0}},vertexShader:',1)
anchor='uniform float fogDensity; varying vec3 surface;'
assert anchor in s
s=s.replace(anchor,'uniform float fogDensity; uniform sampler2D reflectionMap; uniform mat4 reflectionMatrix; uniform float reflectionStrength; varying vec3 surface;',1)
anchor='vec3 col=mix(base,sky*.85,fresnel);'
assert anchor in s
s=s.replace(anchor,'vec3 reflected=sky*.85;if(reflectionStrength>0.0){vec4 clip=reflectionMatrix*vec4(surface,1.0);vec2 uv=clip.xy/max(.0001,clip.w)*.5+.5+normal.xz*.013;float inside=step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0)*step(.0001,clip.w);reflected=mix(reflected,texture2D(reflectionMap,clamp(uv,0.0,1.0)).rgb,reflectionStrength*inside);}vec3 col=mix(base,reflected,fresnel);',1)
anchor='world.userData.nfWater=water;'
assert anchor in s
s=s.replace(anchor,anchor+"water.addEventListener('removed',()=>{water.userData.nfReflection?.target.dispose();water.userData.nfReflection=null;});",1)
anchor='function survivalVehicleModels(st,open,L){'
assert anchor in s
s=s.replace(anchor,"function refreshReflection(water,n,preset,load){const u=water.material.uniforms,b=window.WorldAtmosphere.reflectionBudget(preset,load);status.reflectionResolution=0;if(!b.size){u.reflectionStrength.value=0;u.reflectionMap.value=null;water.userData.nfReflection?.target.dispose();water.userData.nfReflection=null;return;}let r=water.userData.nfReflection;if(!r||r.size!==b.size){r?.target.dispose();r={size:b.size,last:-Infinity,target:new T.WebGLRenderTarget(b.size,b.size,{depthBuffer:true,stencilBuffer:false}),camera:camera.clone()};water.userData.nfReflection=r;}status.reflectionResolution=b.size;if(n-r.last<b.interval){u.reflectionStrength.value=1;return;}const h=water.position.y,cam=r.camera,look=new T.Vector3();camera.getWorldDirection(look);cam.copy(camera,false);cam.position.copy(camera.position);cam.position.y=2*h-cam.position.y;look.y=-look.y;cam.up.set(0,-1,0);cam.lookAt(cam.position.clone().add(look));cam.updateMatrixWorld(true);u.reflectionMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const prev=renderer.getRenderTarget(),clip=renderer.clippingPlanes,visible=water.visible,shadow=renderer.shadowMap.autoUpdate;try{water.visible=false;renderer.shadowMap.autoUpdate=false;renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-h)];renderer.setRenderTarget(r.target);renderer.clear();renderer.render(scene,cam);u.reflectionMap.value=r.target.texture;u.reflectionStrength.value=1;r.last=n;status.reflectionFrames=(status.reflectionFrames||0)+1;}catch(e){u.reflectionStrength.value=0;status.reflectionError=String(e);}finally{water.visible=visible;renderer.clippingPlanes=clip;renderer.shadowMap.autoUpdate=shadow;renderer.setRenderTarget(prev);}}"+anchor,1)
anchor='status.waterWaveAmplitude=profile.amplitude;}else status.waterWaveAmplitude=0;'
assert anchor in s
s=s.replace(anchor,'status.waterWaveAmplitude=profile.amplitude;refreshReflection(water,n,g.preset,loadFactor);}else{status.waterWaveAmplitude=0;status.reflectionResolution=0;}',1)
p.write_text(s)

# Retain original fabric maps and add inexpensive fine woven detail using the garment's existing UV coordinates.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function applyAppearance(player,st){'
assert anchor in s
s=s.replace(anchor,"function fabricDetail(mat,mesh){const f=window.WorldAppearance.clothingSurface(mat.name,mesh.name);if(!f||!mat.isMeshStandardMaterial||!mat.map||!mesh.geometry?.attributes?.uv)return false;if(mat.userData.nfFabric===f.kind)return true;mat.userData.nfFabric=f.kind;const base=mat.onBeforeCompile,cache=mat.customProgramCacheKey;mat.onBeforeCompile=function(shader,renderer){base.call(this,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\\n#ifdef USE_MAP\\nfloat nfWeave=sin(vMapUv.x*'+(f.frequency*6.283).toFixed(2)+')*sin(vMapUv.y*'+(f.frequency*6.283).toFixed(2)+'); diffuseColor.rgb*=1.0+'+f.contrast.toFixed(3)+'*nfWeave;\\n#endif');};mat.customProgramCacheKey=function(){return cache.call(this)+'|fabric:'+f.kind;};mat.needsUpdate=true;return true;}"+anchor,1)
anchor='surface[profile.kind]++;}return mat;'
assert anchor in s
s=s.replace(anchor,'surface[profile.kind]++;if(profile.kind==="clothing")fabricDetail(mat,o);}return mat;',1)
anchor='status.appearanceCapabilities=caps;status.appearanceSurfaceMaterials=surface;'
assert anchor in s
s=s.replace(anchor,anchor+"status.fabricMaterials=0;player.body.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m?.userData?.nfFabric)status.fabricMaterials++;});",1)
anchor='status.characterPresentation={avatar:window.NFOptions.character().avatar,'
assert anchor in s
s=s.replace(anchor,'status.characterPresentation={outfit:window.NFOptions.character().outfit,visibleGarments:[],avatar:window.NFOptions.character().avatar,',1)
anchor='if(player.body)player.body.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m?.userData?.nfAppearance)'
assert anchor in s
s=s.replace(anchor,'if(player.body)player.body.traverse(o=>{if(o.isMesh&&o.visible&&outfitParts.has(label(o)))status.characterPresentation.visibleGarments.push(label(o));});'+anchor,1)
p.write_text(s)

# Compact visual treatment preserving existing control IDs and touch targets.
p=r/'index.html'
edit(p,'</style>','''#quick button,#actions button,#combat-controls button{background:rgba(19,27,28,.77);border-color:rgba(220,225,208,.32);color:#f0eee4;box-shadow:0 2px 5px #0004;font-weight:600;text-shadow:0 1px 2px #0009}#quick button{font-size:10px}#actions button:active,#combat-controls button:active,#quick button:active{background:#777d5f;border-color:#e1cc99}#objective{background:linear-gradient(90deg,#131d20dc,#131d2077,transparent);border-left:2px solid #d1ad68;padding:7px 9px;color:#ead8b0;font-weight:500;text-shadow:0 1px 2px #000a}#minimap{border:1px solid #c7ccb08a;box-shadow:0 3px 12px #0005}#nf-vehicle-status{background:#162124e8;border:1px solid #c0b08b66}#panel{background:linear-gradient(135deg,#1c2629f5,#11191cf7);border-color:#9ca58d50}#panel button{border-color:#8a95834d}#panel button.primary{background:#566647;color:#fff5db}</style>''')

# Distinct building finishes on actual exterior meshes, with shared materials and a small offline brick texture.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function survivalVehicleModels(st,open,L){'
assert anchor in s
s=s.replace(anchor,"function dressBuildingFinishes(L,genre){const P=window.WorldScenery;if(!materials.nfWallBrick){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#71675c';ctx.fillRect(0,0,256,256);for(let row=0;row<8;row++)for(let col=-1;col<5;col++){const x=col*64+(row%2)*32,y=row*32;ctx.fillStyle=['#9a6e59','#865e4e','#aa8067','#79584b'][(row*7+col+20)%4];ctx.fillRect(x+2,y+2,60,28);ctx.fillStyle='#ffffff12';ctx.fillRect(x+3,y+3,58,2);}const brick=new T.CanvasTexture(canvas);brick.colorSpace=T.SRGBColorSpace;brick.wrapS=brick.wrapT=T.RepeatWrapping;brick.repeat.set(2,2);const mk=(color,map)=>new T.MeshStandardMaterial({color,map,roughness:.92});materials.nfWallBrick=mk(0xb8a89a,brick);materials.nfWallPlaster=mk(0xb2afa0,null);materials.nfWallStone=mk(0x8e9082,materials.stone.map||null);materials.nfWallTimber=mk(0x99836d,materials.wall.map||null);}const result=new Set(),pos=new T.Vector3();world.updateMatrixWorld(true);world.traverse(o=>{if(!o.isMesh||o.material!==materials.wall)return;o.getWorldPosition(pos);const b=L.buildings.find(q=>Math.abs(pos.x-q.x)<=q.w/2+.25&&Math.abs(pos.z-q.z)<=q.d/2+.25&&pos.y>.1&&pos.y<=q.h+.2);if(!b)return;const f=P.buildingFinish(b,genre,L.theme),m={brick:materials.nfWallBrick,plaster:materials.nfWallPlaster,stone:materials.nfWallStone,timber:materials.nfWallTimber}[f.wall];if(m){o.material=m;result.add(f.wall);}});world.userData.nfBuildingFinishes=[...result];}"+anchor,1)
anchor='batchStatic(world);world.userData.nfVegetation=0;'
assert anchor in s
s=s.replace(anchor,"world.userData.nfBuildingFinishes=[];if(!open)dressBuildingFinishes(L,state.world.genre);world.userData.nfPlantGeometry=false;"+anchor,1)
anchor='status.detailedPlants=!!world.userData.nfPlantGeometry;'
assert anchor in s
s=s.replace(anchor,anchor+'status.buildingFinishes=world.userData.nfBuildingFinishes||[];',1)
p.write_text(s)

# Deform actual existing hair meshes, preserve skinning and isolate the borrowed source geometry.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function applySkinMarks(model,selected,previous,facial=\'original\'){'
assert anchor in s
s=s.replace(anchor,"function reshapeHair(model,style){const A=window.WorldAppearance;let count=0,changed=0;model.traverse(o=>{if(!o.isMesh||A.variantGroup(o.name)!=='hair'||!o.geometry?.attributes?.position)return;count++;const previous=o.userData.nfHairGeometry;if(previous){if(o.geometry!==previous)o.geometry.dispose();o.geometry=previous;delete o.userData.nfHairGeometry;delete o.userData.nfOwnedGeometry;}if(style==='original'||!A.hairShapes.includes(style))return;const base=o.geometry;const geo=base.clone();geo.computeBoundingBox();const p=geo.attributes.position;for(let i=0;i<p.count;i++){const v=A.hairVertex(p.getX(i),p.getY(i),p.getZ(i),geo.boundingBox,style);p.setXYZ(i,...v);}p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();o.userData.nfHairGeometry=base;o.userData.nfOwnedGeometry=true;o.geometry=geo;changed++;});return {style,count,changed};}"+anchor,1)
anchor='const selected=A.variants(st,avatar),variantKey=JSON.stringify(selected);'
assert anchor in s
s=s.replace(anchor,"const shape=A.hairShape(st,avatar);if(player.hairShapeBody!==player.body||player.hairShapeKey!==shape){player.hairShapeBody=player.body;player.hairShapeKey=shape;status.hairShape=reshapeHair(player.body,shape);}"+anchor,1)
anchor='A?.applyVariants(A.collectVariants(model),options.variants||{});'
assert anchor in s
s=s.replace(anchor,anchor+"reshapeHair(model,options.hairShape||'original');",1)
anchor='for(const m of owned)m.dispose();rr?.dispose();'
assert anchor in s
s=s.replace(anchor,"model.traverse(o=>{if(o.isMesh&&o.userData.nfOwnedGeometry)o.geometry.dispose();});"+anchor,1)
p.write_text(s)

# Nonblocking GPU frame timing where the platform exposes the timer query extension.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='renderer.render(scene,camera);status.completedFrames='
assert anchor in s
s=s.replace(anchor,"const gt=renderer.userDataNFTime??=(window.WorldDiagnostics.gpuTimer(renderer.getContext()));status.gpuTimerSupported=gt.supported;status.gpuFrameMs=gt.poll(n);gt.begin(n);try{renderer.render(scene,camera);}finally{gt.end();}status.completedFrames=",1)
anchor='renderer.dispose();renderer.forceContextLoss();canvas.remove()'
assert anchor in s
s=s.replace(anchor,'renderer.userDataNFTime?.dispose();'+anchor,1)
p.write_text(s)

# Larger local walking area: 48 by 48, preserving old exits and save coordinates.
p=r/'game.js'
edit(p,'clamp(s.x+x*4*dt,-19,19),z:clamp(s.z+z*4*dt,-19,19)','clamp(s.x+x*4*dt,-(s.world?24:19),s.world?24:19),z:clamp(s.z+z*4*dt,-(s.world?24:19),s.world?24:19)')
p=r/'world-access.js'
edit(p,'N=73,lo=-18,step=.5','N=97,lo=-24,step=.5')
edit(p,'Math.abs(p.x)<=18&&Math.abs(p.z)<=18','Math.abs(p.x)<=24&&Math.abs(p.z)<=24')
# Keep existing road gates and region entry coordinates compatible with older saves.
p=r/'render.js'
edit(p,'const q=(x,z)=>[60+x*2.8,60+z*2.8]','const q=(x,z)=>[60+x*2.3,60+z*2.3]')
edit(p,'x-b.w*1.4,z-b.d*1.4,b.w*2.8,b.d*2.8','x-b.w*1.15,z-b.d*1.15,b.w*2.3,b.d*2.3')
# Match additional minimap marker overlays to the expanded scale, not unrelated 2.8 m interaction ranges.
import re
for f in r.glob('*.js'):
 t=f.read_text()
 n=re.sub(r'(\b(?:5[56789]|60)\s*\+\s*[a-zA-Z_$][\w.$]*\.(?:x|z)\s*\*\s*)2\.8\b',r'\g<1>2.3',t)
 if n!=t:f.write_text(n)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='edge>23?window.WorldScenery.distantElevation(L,x,z):window.WorldTerrain.height(L,x,z)'
assert anchor in s
s=s.replace(anchor,'edge>26?window.WorldScenery.distantElevation(L,x,z):window.WorldTerrain.height(L,x,z)',1)
anchor='const x=r()*40-20,z=r()*40-20;'
assert anchor in s
s=s.replace(anchor,'const x=r()*48-24,z=r()*48-24;',1)
anchor='if(L.wet)box(world,materials.water,13,.034,0,12,.018,38)'
assert anchor in s
s=s.replace(anchor,'if(L.wet)box(world,materials.water,15.5,.034,0,17,.018,48)',1)
anchor='const geom=new T.PlaneGeometry(12,38);'
assert anchor in s
s=s.replace(anchor,'const geom=new T.PlaneGeometry(17,48);',1)
anchor='water.position.set(13,.065,0);'
assert anchor in s
s=s.replace(anchor,'water.position.set(15.5,.065,0);',1)
p.write_text(s)

# Region disposal explicitly releases nested owned resources rather than depending on descendant removed events.
p=Path('project/tools/visual-runtime.mjs')
edit(p,"function disposeScene(group){group.traverse(o=>{if(o.isMesh&&o.geometry!==boxGeo&&o.geometry!==sphereGeo&&o.geometry!==cylGeo&&o.geometry!==coneGeo&&o.geometry!==leafGeo&&o.geometry!==ringGeo&&o.geometry!==shadowGeo&&!o.userData.shared){o.geometry?.dispose();if(o.userData.localMaterial)o.material?.dispose()}});group.removeFromParent();}","function disposeScene(group){window.WorldPerformance.disposeWorld(group,[boxGeo,sphereGeo,cylGeo,coneGeo,leafGeo,ringGeo,shadowGeo]);group.removeFromParent();}")
s=p.read_text()
anchor='entities.clear();scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();'
assert anchor in s
s=s.replace(anchor,'entities.clear();if(world){disposeScene(world);world=null;}scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();',1)
p.write_text(s)
edit(p,'status.completedFrames=(status.completedFrames||0)+1;','status.renderedZone=st.world.zone;status.completedFrames=(status.completedFrames||0)+1;')

# Real resident diversity, LOD-aware preloading and retry only for failed current-generation assets.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='promise.catch(()=>assets.delete(id));'
assert anchor in s
s=s.replace(anchor,'promise.catch(()=>{if(assets.get(id)===promise){assets.delete(id);assetQueue.forget(id);}});',1)
anchor='a&&a.model===model&&(!allowLoad||a.body||a.loading||a.failed)'
assert anchor in s
s=s.replace(anchor,'a&&a.model===model&&(!allowLoad||a.body||a.loading||a.failed&&(id==="player"||performance.now()<(a.retryAt||0)))',1)
anchor='a.loading=false;a.failed=true;if(id===\'player\')status.error=e.message;'
assert anchor in s
s=s.replace(anchor,'a.loading=false;a.failed=true;a.retryAt=performance.now()+15000;if(id===\'player\')status.error=e.message;',1)
anchor="let model=npc.id==='contact'?window.WorldPresentation.residentAvatar(st,npc.id):contactModels[st.world.genre];const a=actor('npc:'+npc.id,model,ready&&Math.hypot(st.x-npc.x,st.z-npc.z)<9);"
assert anchor in s
s=s.replace(anchor,"let model=npc.id==='contact'?window.WorldPresentation.residentAvatar(st,npc.id):window.WorldAppearance.actorAvatar(st.world.genre,'resident',npc.id);const distance=Math.hypot(st.x-npc.x,st.z-npc.z),loadTier=window.WorldPerformance.lod(distance,view.zoom,loadFactor);const a=actor('npc:'+npc.id,model,ready&&(['animated','static'].includes(loadTier)||distance<9));",1)
anchor="a=actor(id,'andre',ready&&d<9)"
assert anchor in s
s=s.replace(anchor,"a=actor(id,window.WorldAppearance.actorAvatar(st.world.genre,'enemy',st.world.zone+':'+id),ready&&(d<9||['animated','static'].includes(window.WorldPerformance.lod(d,view.zoom,loadFactor))))",1)
anchor='status.actorLOD={animated:0,static:0,marker:0,hidden:0};'
assert anchor in s
s=s.replace(anchor,anchor+"status.actorModels=[...entities.entries()].filter(([id,a])=>id!=='player').map(([id,a])=>({id,model:a.model,ready:!!a.body,visible:!!a.body?.visible,tier:a.lodTier,failed:!!a.failed}));",1)
p.write_text(s)

# Recolor the audited eyeball UV island, not the entire face texture. Preserve original texture and pupil.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function applySkinMarks(model,selected,previous,facial='
assert anchor in s
s=s.replace(anchor,"const irisRecords=new WeakMap();function applyIrisColor(model,color,owned=[]){const A=window.WorldAppearance;let changed=0,pixels=0;model.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material],next=mats.slice();for(let i=0;i<mats.length;i++){let m=mats[i];if(!A.irisSupported(m))continue;let r=irisRecords.get(m);if(r?.color===color){pixels+=r.pixels||0;changed+=r.texture?1:0;continue;}if(r){m.map=r.base;r.texture?.dispose();irisRecords.delete(m);m.needsUpdate=true;}if(color==='#ffffff')continue;if(!m.userData.nfOwnedMaterial){m=m.clone();m.userData.nfOwnedMaterial=true;next[i]=m;owned.push(m);}const base=m.map,src=base.image,canvas=document.createElement('canvas');canvas.width=src.width;canvas.height=src.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});try{ctx.drawImage(src,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height),n=A.tintIris(data.data,canvas.width,canvas.height,color);if(!n)continue;ctx.putImageData(data,0,0);const tex=base.clone();tex.source=new T.Source(canvas);tex.userData={nfOwnedIris:true};tex.needsUpdate=true;m.map=tex;m.needsUpdate=true;irisRecords.set(m,{base,texture:tex,color,pixels:n});changed++;pixels+=n;}catch{}}o.material=Array.isArray(o.material)?next:next[0];});return {color,changed,pixels};}"+anchor,1)
anchor='status.appearanceCapabilities=caps;status.appearanceSurfaceMaterials=surface;'
assert anchor in s
s=s.replace(anchor,'status.irisColor=applyIrisColor(player.body,p.eyes);'+anchor,1)
anchor='const skinResult=applySkinMarks(model,options.marks||{},null,options.facialHair||\'original\');for(const q of skinResult.entries)if(!owned.includes(q.mat))owned.push(q.mat);'
assert anchor in s
s=s.replace(anchor,anchor+"applyIrisColor(model,options.appearance?.eyes||'#ffffff',owned);",1)
anchor='for(const m of owned)m.dispose();rr?.dispose();'
assert anchor in s
s=s.replace(anchor,"for(const m of owned){if(m.map?.userData?.nfOwnedIris)m.map.dispose();m.dispose();}rr?.dispose();",1)
p.write_text(s)

# Authored district sites use theme-specific loot and existing room persistence, not generic reused loot.
p=r/'immersion.js'
edit(p,'const b=room(s);if(!b)return null;const a=data(s),id=s.world.zone+\':\'+b.id;', 'const b=room(s);if(!b)return null;if(b.outskirts&&root.WorldLandmarks)return root.WorldLandmarks.searchOutskirts(s,b);const a=data(s),id=s.world.zone+\':\'+b.id;')

# Dedicated face skin material and close-up inspection of the actual model.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='const irisRecords=new WeakMap();'
assert anchor in s
s=s.replace(anchor,"// Fine face microcontrast is confined to the actual facial UV area, leaving eyes, hair and mouth atlas islands intact.\nfunction faceSurfaceDetail(mat){if(!window.WorldAppearance.irisSupported(mat)||!mat.isMeshStandardMaterial||mat.userData.nfFaceDetail)return false;mat.userData.nfFaceDetail=true;mat.roughness=.68;mat.metalness=0;const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey;mat.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\\n#ifdef USE_MAP\\nvec2 nfUV=vMapUv; float nfMask=(1.-smoothstep(.14,.20,abs(nfUV.x-.5)))*smoothstep(.10,.15,nfUV.y)*(1.-smoothstep(.43,.50,nfUV.y));float nfGrain=fract(sin(dot(floor(nfUV*vec2(1400.,1400.)),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb*=1.+(nfGrain-.5)*.045*nfMask;\\n#endif');};mat.customProgramCacheKey=()=>cache.call(mat)+'|nf-face-detail-v1';mat.needsUpdate=true;return true;}"+anchor,1)
anchor='surface[profile.kind]++;if(profile.kind==="clothing")fabricDetail(mat,o);'
assert anchor in s
s=s.replace(anchor,'surface[profile.kind]=(surface[profile.kind]||0)+1;if(profile.kind==="clothing")fabricDetail(mat,o);if(profile.kind==="face")faceSurfaceDetail(mat);',1)
anchor='copy.roughness=style.roughness;count++;'
assert anchor in s
s=s.replace(anchor,'copy.roughness=style.roughness;faceSurfaceDetail(copy);count++;',1)
anchor='c.roughness=profile.roughness;c.metalness=profile.metalness;'
assert anchor in s
s=s.replace(anchor,anchor+'if(profile.kind==="face")faceSurfaceDetail(c);',1)
anchor='cam.position.set(0,1.05,3.9);cam.lookAt(0,.88,0);'
assert anchor in s
s=s.replace(anchor,'if(options.framing==="face"){const top=1.75*height;cam.position.set(0,top-.14,.87);cam.lookAt(0,top-.18,0);}else{'+anchor+'}',1)
p.write_text(s)

# Distinct roof geometry and inexpensive contact shading on all quality presets.
p=Path('project/tools/visual-runtime.mjs')
edit(p,"function roofGeometry(w,d,h){const a=[-w/2,0,-d/2],b=[w/2,0,-d/2],c=[w/2,0,d/2],e=[-w/2,0,d/2],f=[0,h,-d/2],g=[0,h,d/2];const v=[],uv=[];function t(x,y,z){v.push(...x,...y,...z);uv.push(0,0,1,0,1,1)}t(a,e,g);t(a,g,f);t(b,f,g);t(b,g,c);t(a,f,b);t(e,c,g);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return geo;}","function roofGeometry(w,d,h,style='gable'){const v=[],uv=[];for(const t of window.WorldScenery.roofPanels(w,d,h,style))for(const q of t){v.push(...q);uv.push(q[0]/w+.5,q[2]/d+.5);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return geo;}")
s=p.read_text()
anchor='function makeHouse(p,b,m,open,genre){'
assert anchor in s
s=s.replace(anchor,"function contactShadow(parent,materials,x,z,w,d,y=.018){if(!materials.nfContactShadow){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');const g=ctx.createRadialGradient(32,32,0,32,32,31);g.addColorStop(0,'rgba(14,18,14,0.38)');g.addColorStop(.5,'rgba(14,18,14,0.23)');g.addColorStop(1,'rgba(14,18,14,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);const tex=new T.CanvasTexture(c);materials.nfContactShadow=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});}const q=new T.Mesh(shadowGeo,materials.nfContactShadow);q.rotation.x=-Math.PI/2;q.position.set(x,y,z);q.scale.set(w,d,1);q.renderOrder=1;q.userData.shared=true;parent.add(q);return q;}"+anchor,1)
anchor='const roof=new T.Mesh(roofGeometry(w+.5,d+.55,1.1),m.roof);'
assert anchor in s
s=s.replace(anchor,"const roofStyle=window.WorldScenery.roofProfile(b,genre);const roof=new T.Mesh(roofGeometry(w+.5,d+.55,1.1,roofStyle),m.roof);roof.userData.nfRoofStyle=roofStyle;",1)
anchor='for(const b of L.buildings)makeHouse(world,b,materials,open?.id===b.id,state.world.genre);'
assert anchor in s
s=s.replace(anchor,"for(const b of L.buildings){if(!open)contactShadow(world,materials,b.x,b.z,b.w*.68,b.d*.68);makeHouse(world,{...b,theme:L.theme},materials,open?.id===b.id,state.world.genre);}world.userData.nfRoofStyles=[...new Set(world.children.map(o=>o.userData.nfRoofStyle).filter(Boolean))];",1)
anchor='root.add(proxy);a={model,root,proxy,body:null,'
assert anchor in s
s=s.replace(anchor,'root.add(proxy);const shadow=contactShadow(root,materials,0,0,.47,.38,.012);a={model,root,proxy,shadow,body:null,',1)
anchor='status.actorModels=[...entities.entries()]'
assert anchor in s
s=s.replace(anchor,"for(const a of entities.values())if(a.shadow)a.shadow.visible=!!a.body?.visible&&(!a.lodTier||['animated','static'].includes(a.lodTier));status.roofStyles=world.userData.nfRoofStyles||[];status.contactShadows=[...entities.values()].filter(a=>a.shadow?.visible).length;"+anchor,1)
p.write_text(s)


# Startup-only campaign asset preparation; reuse the same decoded rigs and clips throughout gameplay.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="const assets=new Map(), pending=new Map(), loader=new GLTFLoader();"
assert anchor in s,anchor
s=s.replace(anchor,anchor+"const sharedStationaryClips=new WeakMap();",1)
anchor="a.actions=Object.fromEntries(g.animations.map(c=>[c.name.toLowerCase(),a.mixer.clipAction(stationaryClip(c,body))]));"
assert anchor in s,anchor
s=s.replace(anchor,"let clips=sharedStationaryClips.get(g);if(!clips){clips=g.animations.map(c=>[c.name.toLowerCase(),stationaryClip(c,body)]);sharedStationaryClips.set(g,clips);}a.actions=Object.fromEntries(clips.map(([name,clip])=>[name,a.mixer.clipAction(clip)]));",1)
# The old pine GLTF is unused: organicTrees uses generated shared geometry instead.
anchor="organicTrees(treeGroup,regionalTrees,L);if(!treeLoading&&ready){treeLoading=true;getAsset('pine').then(g=>{if(!dead)treeAsset=g;}).catch(()=>{});}"
assert anchor in s,anchor
s=s.replace(anchor,"organicTrees(treeGroup,regionalTrees,L);",1)
anchor="window.NFVisualStatus=status;"
assert anchor in s,anchor
s=s.replace(anchor,anchor+"""
 let preloadKey='',preloadGeneration=0;window.NFAssetGate=true;
 function prepareCampaign(st){
   const A=window.WorldAppearance,avatar=st.world.visualAvatar||'ethan',key=st.world.genre+':'+avatar;
   if(key===preloadKey)return;
   preloadKey=key;const generation=++preloadGeneration,ids=A.startupModels(st.world.genre,avatar);
   status.preload={total:ids.length,ready:0,failed:[],models:ids.slice()};status.preloadReady=false;window.NFAssetGate=true;
   // All campaign rigs are decoded sequentially by getAsset's existing single-flight queue.
   // No unnecessary tree GLTF and no per-actor duplicate animation clips.
   const tasks=ids.map(id=>getAsset(id).then(g=>{
     if(dead||generation!==preloadGeneration)return;
     status.preload.ready++;
     // Upload the actual shared visible avatar textures before play. Avoid alternate garment textures until chosen.
     const seen=new Set();
     g.scene.traverse(o=>{if(!o.isMesh||!o.visible||outfitParts.has(label(o))&&!showParts.has(label(o)))return;
       for(const m of (Array.isArray(o.material)?o.material:[o.material]))for(const v of Object.values(m||{}))if(v?.isTexture&&!seen.has(v)){seen.add(v);try{renderer.initTexture(v);}catch(e){status.preload.failed.push(id+': texture upload '+e.message);}}
     });
   }).catch(e=>{if(!dead&&generation===preloadGeneration)status.preload.failed.push(id+': '+e.message);}));
   Promise.allSettled(tasks).then(()=>{
     if(dead||generation!==preloadGeneration)return;
     status.preloadReady=status.preload.ready===ids.length&&status.preload.failed.length===0;
     if(!status.preloadReady)status.error='Campaign preload failed: '+status.preload.failed.join('; ');
   });
 }
 """,1)
anchor="const player=actor('player',st.world.visualAvatar||'ethan');"
assert anchor in s,anchor
s=s.replace(anchor,anchor+"prepareCampaign(st);",1)
# Wait for visible/nearby characters and textures before exposing the world.
anchor="status.textures={...surfaceState};"
assert anchor in s,anchor
s=s.replace(anchor,"status.textures={...surfaceState};status.preloadVisibleReady=player.body!=null&&[...entities.values()].every(a=>!a.loading||!a.root.visible||a.lodTier==='hidden'||a.lodTier==='marker');status.preloadComplete=status.preloadReady===true&&status.preloadVisibleReady&&Object.values(surfaceState).every(v=>v!=='loading');window.NFAssetGate=!status.preloadComplete;",1)
# Prevent model failures from silently switching into gameplay with the loading gate closed.
anchor="return {frame,canvas,dispose:()=>{dead=true;"
assert anchor in s,anchor
s=s.replace(anchor,"return {frame,canvas,dispose:()=>{dead=true;preloadGeneration++;window.NFAssetGate=false;",1)
# Do not silently use the wrong portrait model.
anchor="let model=npc.id==='contact'?window.WorldPresentation.residentAvatar(st,npc.id):window.WorldAppearance.actorAvatar(st.world.genre,'resident',npc.id);"
assert anchor in s,anchor
s=s.replace(anchor,"let model=window.WorldPresentation.residentAvatar(st,npc.id);",1)
# Medieval roads are packed earth, not tiled wood.
anchor="const roadMat=state.world.genre==='fantasy'?materials.timber:materials.road;"
assert anchor in s,anchor
s=s.replace(anchor,"const roadMat=state.world.genre==='fantasy'?(materials.nfDirtNS??=mat(0xa8997c,texture('soil',3,23))):materials.road;",1)
anchor="state.world.genre==='fantasy'?materials.timber:materials.roadEW"
assert anchor in s,anchor
s=s.replace(anchor,"state.world.genre==='fantasy'?(materials.nfDirtEW??=mat(0xa8997c,texture('soil',23,3))):materials.roadEW",1)
p.write_text(s)
p=r/'visual/bootstrap.js'
s=p.read_text()
anchor="ready&&count>=1&&(st?.nearbyReady!==false||now-startAt>18000)&&Object.values(st?.textures||{}).every(x=>x!=='loading')"
assert anchor in s,anchor
s=s.replace(anchor,"ready&&count>=1&&st?.preloadComplete===true",1)
anchor="function recover(reason){"
assert anchor in s,anchor
s=s.replace(anchor,anchor+"window.NFAssetGate=false;",1)
p.write_text(s)
p=r/'render.js'
s=p.read_text()
anchor="if(!paused&&!s.dead&&s.hp>0){"
assert anchor in s,anchor
s=s.replace(anchor,"if(!paused&&!window.NFAssetGate&&!s.dead&&s.hp>0){",1)
p.write_text(s)
# Region or character switch that needs a new roster is a blocking loading screen, never an interactive half-loaded scene.
p=r/'index.html'
edit(p,'</body>','<script src="startup-gate.js"></script></body>')
(r/'startup-gate.js').write_text((Path('worlds-completion')/'startup-gate.js').read_text())


# Android's low-memory warning must not silently downgrade the entire game to blocky fallback.
# First constrain the real renderer; reserve recovery for a genuine context failure or critically low RAM.
p=r/'visual/bootstrap.js'
s=p.read_text()
anchor="function low(){const m=nativeMemory();return m&&!m.error&&(m.deviceLowMemory||(Number.isFinite(m.deviceAvailableBytes)&&m.deviceAvailableBytes<Math.max(192*1048576,(m.deviceLowThresholdBytes||0)+48*1048576)));}"
assert anchor in s,anchor
s=s.replace(anchor,anchor+"""
 function criticalMemory(){const m=nativeMemory();return !!(m&&!m.error&&Number.isFinite(m.deviceAvailableBytes)&&m.deviceAvailableBytes<96*1048576);}
 function reduceGraphicsPressure(reason){
  if(window.NFPressureMode)return;
  window.NFPressureMode=true;
  const g=window.NFOptions?.graphics();if(g){g.preset='low';g.fps=30;g.shadows='off';g.range='short';}
  try{window.WorldDiagnostics?.record(localStorage,'Graphics pressure',reason+'; keeping realistic renderer with reduced GPU workload');}catch{}
  if(started&&!loading)toast('Memory pressure: optimizing realistic graphics');
 }
 """,1)
anchor="if(safe||low()){recover(recovery?'Previous graphics session did not close cleanly':safe?'Recovery mode selected':'Android reports low available memory');return;}"
assert anchor in s,anchor
s=s.replace(anchor,"if(safe||criticalMemory()){recover(recovery?'Previous graphics session did not close cleanly':safe?'Recovery mode selected':'Critically low Android RAM');return;}if(low())reduceGraphicsPressure('Android low-memory warning at startup');",1)
anchor="if(low()){recover('Android is running low on available RAM');return;}"
assert anchor in s,anchor
s=s.replace(anchor,"if(criticalMemory()){recover('Critically low Android RAM');return;}if(low())reduceGraphicsPressure('Android low-memory warning during gameplay');",1)
anchor="if(low())recover('Low memory on resume');"
assert anchor in s,anchor
s=s.replace(anchor,"if(criticalMemory())recover('Critically low RAM on resume');else if(low())reduceGraphicsPressure('Android low-memory warning on resume');",1)
anchor="else if(now-startAt>60000){recover('Graphics initialization timed out');}"
assert anchor in s,anchor
s=s.replace(anchor,"else if(st?.preload?.failed?.length&&st?.assetQueue?.active===0&&st?.assetQueue?.queued===0){recover(st.error||'Local campaign asset preparation failed');}else if(now-startAt>120000){recover('Graphics initialization timed out');}",1)
anchor="window.NFForceRecovery=recover;"
assert anchor in s,anchor
s=s.replace(anchor,anchor+"""
 window.NFRetryRealistic=()=>{
   try{const g=window.NFOptions?.graphics();if(g){g.preset='low';g.fps=30;g.shadows='off';g.range='short';}
     if(s.world.modelTextureBudget===undefined||s.world.modelTextureBudget==='original')s.world.modelTextureBudget='256';
     if(!persist())return false;write(modeKey,null);clean();try{NightFallNative.clearRecovery()}catch{}location.reload();return true;
   }catch{return false;}
 };
 window.NFNativeLowMemory=()=>{if(!safe)reduceGraphicsPressure('Native Android memory trim');};
 """,1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="const mode=nfBudgetMode??=(window.NFModelTextureBudget?.()||'original');"
assert anchor in s,anchor
s=s.replace(anchor,"const requested=window.NFModelTextureBudget?.()||'original';const mode=nfBudgetMode??=(window.NFPressureMode&&requested==='original'?'256':requested);",1)
anchor="status.preloadVisibleReady=player.body!=null&&[...entities.values()].every(a=>!a.loading||!a.root.visible||a.lodTier==='hidden'||a.lodTier==='marker');"
assert anchor in s,anchor
s=s.replace(anchor,"status.preloadVisibleReady=player.body!=null&&[...entities.values()].every(a=>a.body!=null||!a.root.visible||a.lodTier==='hidden'||a.lodTier==='marker');",1)
# During startup, do not draw full scenes until all necessary models are prepared.
anchor="const gt=renderer.userDataNFTime??=(window.WorldDiagnostics.gpuTimer(renderer.getContext()));"
assert anchor in s,anchor
s=s.replace(anchor,"if(!status.preloadComplete){renderStart=n;renderFrames=0;return ready;}"+anchor,1)
p.write_text(s)


# Large-world foundation: preserve town coordinates and saves; stream geometry in 24-unit cells.
p=r/'index.html'
edit(p,'<script src="landmarks.js"></script>','<script src="world-chunks.js"></script><script src="landmarks.js"></script>')
(r/'world-chunks.js').write_text((Path('worlds-completion')/'world-chunks.js').read_text())
p=r/'game.js'
edit(p,'-(s.world?24:19),s.world?24:19','-(s.world?48:19),s.world?48:19')
edit(p,'-(s.world?24:19),s.world?24:19','-(s.world?48:19),s.world?48:19')
p=r/'world-access.js'
edit(p,'N=97,lo=-24,step=.5','N=193,lo=-48,step=.5')
edit(p,'Math.abs(p.x)<=24&&Math.abs(p.z)<=24','Math.abs(p.x)<=48&&Math.abs(p.z)<=48')
p=r/'immersion.js'
edit(p,'if(b.outskirts&&root.WorldLandmarks)','if((b.outskirts||b.remote)&&root.WorldLandmarks)')
# All legacy room/mission IDs remain unchanged. New remote structures are normal searchable buildings.
p=r/'render.js'
edit(p,'const q=(x,z)=>[60+x*2.3,60+z*2.3]','const q=(x,z)=>[60+x*1.15,60+z*1.15]')
edit(p,'x-b.w*1.15,z-b.d*1.15,b.w*2.3,b.d*2.3','x-b.w*.575,z-b.d*.575,b.w*1.15,b.d*1.15')
edit(p,'Math.abs(v.x)>19||Math.abs(v.z)>19','Math.abs(v.x)>48||Math.abs(v.z)>48')
for f in r.glob('*.js'):
 t=f.read_text()
 n=re.sub(r'(\b(?:5[56789]|60)\s*\+\s*[a-zA-Z_$][\w.$]*\.(?:x|z)\s*\*\s*)2\.3\b',r'\g<1>1.15',t)
 if n!=t:f.write_text(n)
p=r/'atlas.js'
s=p.read_text()
s=s.replace('17.7','45.7')
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
# Replace one monolithic terrain mesh with per-cell textured meshes and an explicit loading budget.
anchor='function resetWorld(state,L,open){'
assert anchor in s,anchor
s=s.replace(anchor,"""
 function streamWorld(st,L,open,initial=false){
   if(!world)return;
   const W=window.WorldChunks,S=window.WorldTerrain,g=window.NFOptions?.graphics()||{},distance=W.range(g.range,g.preset);
   const cells=world.userData.nfChunks??=new Map(),plan=W.plan(st.x,st.z,distance);
   const diff=W.changes(cells,plan,initial?Infinity:2);
   // Retire distant tile buffers before building replacements; models and shared materials are retained.
   for(const k of diff.remove){const group=cells.get(k);disposeScene(group);cells.delete(k);}
   for(const c of diff.add){
     const group=new T.Group();group.userData.nfChunk=c.key;
     const geo=new T.PlaneGeometry(W.SIZE,W.SIZE,12,12);geo.rotateX(-Math.PI/2);
     const pos=geo.attributes.position,uv=geo.attributes.uv,colors=[];
     for(let i=0;i<pos.count;i++){
       const x=c.i*W.SIZE+W.SIZE/2+pos.getX(i),z=c.j*W.SIZE+W.SIZE/2+pos.getZ(i),edge=Math.max(Math.abs(x),Math.abs(z));
       const height=edge>W.HALF?S.height(L,x,z)+Math.min(1,(edge-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):S.height(L,x,z);
       pos.setXYZ(i,x,height,z);uv.setXY(i,x/150+.5,z/150+.5);colors.push(...S.groundColor(L,x,z,st.world.genre));
     }
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();
     const ground=new T.Mesh(geo,materials.soil);ground.receiveShadow=true;group.add(ground);
     if(!open){
       for(const b of L.buildings.filter(b=>b.remote&&W.cell(b.x,b.z).i===c.i&&W.cell(b.x,b.z).j===c.j)){contactShadow(group,materials,b.x,b.z,b.w*.75,b.d*.75);makeHouse(group,b,materials,false,st.world.genre);}
       const trees=W.trees(L,c.i,c.j,st.world.seed+st.world.zone);
       // Outer tree clusters use shared primitives and are instanced together per tile.
       for(const [x,z,h,y] of trees){const base=S.sample(L,x,z);cylinder(group,materials.timber,x,base+h*.32,z,.12+h*.012,h*.64,.12+h*.012);for(let k=0;k<3;k++){const a=y+k*2.09;shape(group,leafGeo,k%2?materials.leafLight:materials.leafDark,x+Math.sin(a)*h*.15,base+h*(.64+k*.09),z+Math.cos(a)*h*.15,h*.25,h*.21,h*.24,a);}}
       group.userData.nfOuterTrees=trees.length;batchStatic(group);
     }
     world.add(group);cells.set(c.key,group);
   }
   status.streamedChunks=cells.size;status.chunkTarget=plan.length;status.chunkDistance=distance;status.chunkKeys=[...cells.keys()];
   status.remoteTrees=[...cells.values()].reduce((n,q)=>n+(q.userData.nfOuterTrees||0),0);
   status.chunkBuilds=(status.chunkBuilds||0)+diff.add.length;status.chunkRetired=(status.chunkRetired||0)+diff.remove.length;
 }
 """+anchor,1)
a=s.index('const terrainGeo=new T.PlaneGeometry(150,150,90,90);',s.index(anchor))
b=s.index('const roadMat=',a)
old=s[a:b]
assert 'materials.soil.vertexColors=true;' in old and 'const ground=shape(world,terrainGeo' in old,old[:200]
m=old[old.index('materials.soil.vertexColors=true;'):old.index('const ground=shape(world,terrainGeo')]
s=s[:a]+m+'streamWorld(state,L,open,true);'+s[b:]
anchor='for(const b of L.buildings){if(!open)contactShadow(world,materials,b.x,b.z,b.w*.68,b.d*.68);makeHouse(world,{...b,theme:L.theme},materials,open?.id===b.id,state.world.genre);}'
assert anchor in s,anchor
s=s.replace(anchor,'for(const b of L.buildings){if(b.remote&&open?.id!==b.id)continue;if(!open)contactShadow(world,materials,b.x,b.z,b.w*.68,b.d*.68);makeHouse(world,{...b,theme:L.theme},materials,open?.id===b.id,state.world.genre);}',1)
anchor="resetWorld(st,L,open);resourceKey='';}syncResources(st);"
assert anchor in s,anchor
s=s.replace(anchor,"resetWorld(st,L,open);resourceKey='';}else streamWorld(st,L,open);syncResources(st);",1)
# Main road geometry now spans the entire expanded zone, connecting the outer gates.
s=s.replace('includes(L.theme)?1.7:3.1,.02,48)','includes(L.theme)?1.7:3.1,.02,96)',1)
s=s.replace('0,.018,-4,48,.02,','0,.018,-4,96,.02,',1)
s=s.replace('if(L.wet)box(world,materials.water,15.5,.034,0,17,.018,48)','if(L.wet)box(world,materials.water,27.5,.034,0,41,.018,96)',1)
s=s.replace('const geom=new T.PlaneGeometry(17,48);','const geom=new T.PlaneGeometry(41,96);',1)
s=s.replace('water.position.set(15.5,.065,0);','water.position.set(27.5,.065,0);',1)
p.write_text(s)


# Character studio: actual installed rig preview, independent material condition, tablet/phone layout.
p=r/'index.html'
edit(p,'</body>','<script src="character-studio.js"></script></body>')
(r/'character-studio.js').write_text((Path('worlds-completion')/'character-studio.js').read_text())
edit(p,'</style>',"""#panel.nf-studio{background:linear-gradient(130deg,#252b29,#111716 65%);border-color:#8c7460;color:#f2e6d5} .nf-studio-shell{display:grid;grid-template-columns:minmax(180px,1fr) minmax(220px,1.3fr);gap:10px;align-items:start}.nf-studio-stage{position:sticky;top:0;background:radial-gradient(ellipse at 50% 35%,#565a4a,#171c19 75%);border:1px solid #84705a;border-radius:7px;text-align:center;padding:7px}.nf-studio-stage>img{display:block;width:100%;height:clamp(155px,48vh,420px);object-fit:contain}.nf-studio-stage p{font-size:11px;margin:5px}.nf-studio-turn,.nf-studio-tabs,.nf-studio-conditions,.nf-studio-footer{display:flex;flex-wrap:wrap;gap:5px}.nf-studio-tabs{border-bottom:1px solid #927762;padding-bottom:7px;margin-bottom:9px}.nf-studio-tabs button,.nf-studio-turn button,.nf-studio-conditions button{flex:1;min-width:60px;font-size:12px;border-radius:4px}.nf-studio button[aria-pressed=true]{background:#753d2c;border-color:#e3bb8c;color:#fff4e5}.nf-studio-avatars{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.nf-studio-avatars button{padding:3px;min-width:0;overflow:hidden;font-size:11px}.nf-studio-avatars img{height:70px;width:100%;object-fit:contain}.nf-studio-footer{margin-top:12px;border-top:1px solid #87705b;padding-top:8px}.nf-studio-footer .primary{margin-left:auto;background:#8c392b;color:white}.nf-studio-controls .nf-setting{margin:6px 0}.nf-studio-controls input[type=range]{accent-color:#c9a27b}@media(max-width:600px) and (orientation:portrait){.nf-studio-shell{grid-template-columns:1fr}.nf-studio-stage{position:static}.nf-studio-stage>img{height:230px}} </style>""")
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="key=JSON.stringify(p);"
assert anchor in s,anchor
s=s.replace(anchor,"condition=A.condition(st),key=JSON.stringify([p,condition]);",1)
anchor="mat.roughness=profile.roughness;mat.metalness=profile.metalness;surface[profile.kind]=(surface[profile.kind]||0)+1;"
assert anchor in s,anchor
s=s.replace(anchor,"mat.roughness=profile.roughness;mat.metalness=profile.metalness;if(profile.kind==='clothing'){const f=A.conditionProfile(condition);mat.color.multiply(new T.Color(f.color));mat.roughness=Math.min(1,profile.roughness+f.roughness);}surface[profile.kind]=(surface[profile.kind]||0)+1;",1)
anchor="c.roughness=profile.roughness;c.metalness=profile.metalness;"
assert anchor in s,anchor
s=s.replace(anchor,"c.roughness=profile.roughness;c.metalness=profile.metalness;if(profile.kind==='clothing'){const f=A.conditionProfile(options.condition);c.color.multiply(new T.Color(f.color));c.roughness=Math.min(1,profile.roughness+f.roughness);}",1)
p.write_text(s)


# The two original boundary assertions must exercise the expanded boundary, not the old inner town.
for name,title in [('atlas.test.cjs','map edge entrances agree with the graph'),('immersion.test.cjs','regional exits respect world adjacency and direction')]:
 p=Path('project/tests')/name
 if not p.exists(): continue
 s=p.read_text()
 lines=s.splitlines(keepends=True)
 matches=[i for i,line in enumerate(lines) if title in line]
 if len(matches)==1:
  i=matches[0]
  lines[i]=re.sub(r'(?<![\w.])(-?)(18(?:\.[0-9]+)?|19(?:\.[0-9]+)?)(?![\w.])',lambda m:m[1]+str(float(m[2])+28).removesuffix('.0'),lines[i])
  p.write_text(''.join(lines))


# New original layered wardrobe geometry. Preserve existing base garments and animations.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function start(api){'
assert anchor in s
s=s.replace(anchor,(Path('worlds-completion')/'wardrobe-runtime.mjs').read_text()+'\n'+anchor,1)
anchor='applyAppearance(player,st);updateGear(player,st);'
assert anchor in s
s=s.replace(anchor,'applyAppearance(player,st);status.wardrobeLayer=window.WorldAppearance.wardrobe(st);status.wardrobeRendered=applyWardrobe(player.body,status.wardrobeLayer,window.WorldAppearance.condition(st),window.WorldAppearance.wardrobeColor(st));updateGear(player,st);',1)
anchor='model.rotation.y=Number.isFinite(options.angle)?options.angle:0;'
assert anchor in s
s=s.replace(anchor,anchor+'applyWardrobe(model,options.wardrobe||"none",options.condition||"clean",options.wardrobeColor||"original");',1)
anchor='mixer.stopAllAction();mixer.uncacheRoot(model);'
assert anchor in s
s=s.replace(anchor,'clearWardrobe(model);'+anchor,1)
p.write_text(s)


# Higher-detail studio preview, without increasing the live world resolution.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='sc.background=new T.Color(0x263b42);sc.add(model,new T.HemisphereLight(0xdce8ff,0x675743,2));const light=new T.DirectionalLight(0xffe5ca,2.5);light.position.set(3,4,5);sc.add(light);'
assert anchor in s,anchor
s=s.replace(anchor,'sc.background=new T.Color(0x252a27);sc.add(model,new T.HemisphereLight(0xdbe4eb,0x73634d,1.65));const light=new T.DirectionalLight(0xffe6cb,2.4);light.position.set(3,4,5);const rim=new T.DirectionalLight(0xc1d7ee,1.7);rim.position.set(-3,2,-4);sc.add(light,rim);',1)
anchor='rr.setSize(240,360,false);rr.render(sc,cam);'
assert anchor in s,anchor
s=s.replace(anchor,'rr.setSize(360,540,false);rr.toneMapping=T.ACESFilmicToneMapping;rr.toneMappingExposure=1.13;rr.render(sc,cam);',1)
p.write_text(s)


# A new campaign alone needs setup; existing saved campaigns without the flag stay complete.
p=r/'render.js'
edit(p,'s.world=Worlds.newWorld(genre,(Math.random()*4294967296)>>>0);','s.world=Worlds.newWorld(genre,(Math.random()*4294967296)>>>0);s.world.characterSetupComplete=false;')
# Catch callbacks bound before the character studio script initializes.
edit(p,'function closePanel(){','function closePanel(){if(window.NFCharacterSetupPending?.()&&!saveBlocked&&!s.dead){if(!$(\"panel\").classList.contains(\"nf-studio\"))window.NFCharacterStudio();return;}')


# Player appearance parity: the saved creator profile is authoritative, including old saves
# with a stale legacy visualAvatar. Do not silently substitute another model.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
for before,after in [
 ("const player=actor('player',st.world.visualAvatar||'ethan');","const player=actor('player',window.WorldAppearance.playerAvatar(st));"),
 ("const A=window.WorldAppearance,avatar=st.world.visualAvatar||'ethan',key=","const A=window.WorldAppearance,avatar=A.playerAvatar(st),key="),
 ("const avatar=window.NFOptions.character().avatar,values=A.morphValues(st,avatar);","const avatar=A.playerAvatar(st),values=A.morphValues(st,avatar);"),
 ("scale=1.75/h,height=","scale=1.79/h,height="),
 ("const top=1.75*height;","const top=1.79*height;")
]:
 assert before in s,before
 s=s.replace(before,after,1)
# Match material classification and garment tint precedence used on the actual actor.
before="const tint=A?.meshCategory(o.name)||A?.meshCategory(o.material?.name);const color=options.appearance?.[tint]||(/shirt|tee|trousers|outfit/i.test(k)?options.tint:null);if(typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)){"
after="if(o.material){"
assert before in s,before
s=s.replace(before,after,1)
before="const c=m.clone();owned.push(c);c.color?.multiply(new T.Color(color));const profile=A?.materialProfile(m.name,o.name);"
after="const c=m.clone();owned.push(c);const tint=A?.meshCategory(m.name)||A?.meshCategory(o.name);if(/^(Outfit|Top_|Trousers)/.test(k))c.color?.multiply(new T.Color(options.tint||'#ffffff'));if(tint)c.color?.multiply(new T.Color(options.appearance?.[tint]||'#ffffff'));const profile=A?.materialProfile(m.name,o.name);"
assert before in s,before
s=s.replace(before,after,1)
p.write_text(s)
p=r/'menu-ui.js'
edit(p,"(window.NFOptions?.character()?.avatar||'ethan')","window.WorldAppearance.playerAvatar(s)")


# Streamed wilderness surface dressing, batched with shared mesh primitives.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='group.userData.nfOuterTrees=trees.length;batchStatic(group);'
assert anchor in s,anchor
s=s.replace(anchor,"""group.userData.nfOuterTrees=trees.length;
       const cover=W.groundCover(L,c.i,c.j,st.world.seed+st.world.zone);
       for(const q of cover){
         const y=S.sample(L,q.x,q.z),m=q.shade===0?materials.grass:q.shade===1?materials.leafDark:materials.leafLight;
         if(q.kind==='stone')shape(group,sphereGeo,materials.stone,q.x,y+q.height*.25,q.z,q.width,q.height*.5,q.width*.72,q.rotation);
         else if(q.kind==='brush')for(let k=0;k<3;k++){const a=q.rotation+k*2.094;shape(group,leafGeo,m,q.x+Math.cos(a)*q.width*.18,y+q.height*.45,q.z+Math.sin(a)*q.width*.18,q.width*.65,q.height,q.width*.65,a);}
         else for(let k=0;k<2;k++){const a=q.rotation+k*1.571;shape(group,leafGeo,m,q.x,y+q.height*.43,q.z,q.width*.55,q.height,q.width*.55,a);}
       }
       group.userData.nfGroundCover=cover.length;batchStatic(group);""",1)
anchor='status.remoteTrees=[...cells.values()].reduce((n,q)=>n+(q.userData.nfOuterTrees||0),0);'
assert anchor in s,anchor
s=s.replace(anchor,anchor+'status.remoteGroundCover=[...cells.values()].reduce((n,q)=>n+(q.userData.nfGroundCover||0),0);',1)
p.write_text(s)


# Neutral sky bounce and warmer ground response improve material readability
# in the same live renderer without allocating another light or shadow map.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='hemi.intensity=sky.hemi;ambient.intensity=sky.ambient;'
assert anchor in s,anchor
s=s.replace(anchor,'const indirect=window.WorldAtmosphere.indirect(st.clock,window.Simulation.init(st.world).weather,!!open);hemi.color.setRGB(...indirect.sky);hemi.groundColor.setRGB(...indirect.ground);hemi.intensity=sky.hemi;ambient.intensity=sky.ambient+indirect.fill;status.indirectLighting=indirect;',1)
p.write_text(s)


# Isometric rebuild foundation: preserve simulation, character rigs, menus and native bridge.
# Change only the main world view, leaving studio previews, recovery and first person intact.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='try{renderer.render(scene,camera);}finally{gt.end();}'
assert s.count(anchor)==1, 'Main gameplay render hook changed'
s=s.replace(anchor,'''try{
  // Retain the existing yaw and zoom controls; orthographic projection keeps distant
  // structures and actors in a consistent scale rather than stretching the edges.
  const iso=renderer.userDataNFIsometric??=(new T.OrthographicCamera(-10,10,10,-10,.1,160));
  if(!fp){
    const aspect=Math.max(.1,api.canvas.clientWidth/Math.max(1,api.canvas.clientHeight));
    const zoom=Number.isFinite(view.zoom)?Math.max(.45,Math.min(3,view.zoom)):1;
    const halfHeight=(open?6.4:10.8)/zoom;
    const dx=cx-st.x,dz=cz-st.z,len=Math.hypot(dx,dz);
    const ux=len>.001?dx/len:Math.SQRT1_2,uz=len>.001?dz/len:Math.SQRT1_2;
    const reach=24;
    iso.position.set(st.x+ux*reach,1+reach*.98,st.z+uz*reach);
    iso.lookAt(st.x,.85,st.z);
    iso.left=-halfHeight*aspect;iso.right=halfHeight*aspect;
    iso.top=halfHeight;iso.bottom=-halfHeight;
    iso.near=.1;iso.far=Math.max(64,camera.far+reach);
    iso.updateProjectionMatrix();iso.updateMatrixWorld();
    renderer.render(scene,iso);
    status.projection='orthographic';status.isometricWorldHeight=halfHeight*2;
  }else{
    renderer.render(scene,camera);status.projection='perspective';
    status.isometricWorldHeight=null;
  }
}finally{gt.end();}''',1)
# Non-colliding road surface detail is attached to the existing road grid, not a new map.
# The existing road widths and crossing position are kept; fantasy tracks remain unmarked.
anchor="world.userData.nfRoofStyles=[...new Set(world.children.map(o=>o.userData.nfRoofStyle).filter(Boolean))];"
assert s.count(anchor)==1,'World decoration hook changed'
s=s.replace(anchor,anchor+'''
if(!open&&state.world.genre!=='fantasy'){
  const marking=materials.nfIsoRoadMark??=new T.MeshStandardMaterial({color:0xb1aa8e,roughness:1,polygonOffset:true,polygonOffsetFactor:-1});
  const edge=materials.nfIsoRoadEdge??=new T.MeshStandardMaterial({color:0x79796b,roughness:1,polygonOffset:true,polygonOffsetFactor:-1});
  // Thin surface paint; no additional collision geometry or save-state objects.
  for(let j=-44;j<=44;j+=4){
    if(Math.abs(j+4)>3)box(world,marking,0,.042,j,.045,.005,1.65);
    if(Math.abs(j)>3)box(world,marking,j,.042,-4,1.65,.005,.045);
  }
  for(const sign of [-1,1]){
    for(const z of [-26,19])box(world,edge,sign*1.48,.038,z,.045,.006,34);
    for(const x of [-25,25])box(world,edge,x,.038,-4+sign*1.42,43,.006,.045);
  }
  world.userData.nfIsometricRoads=true;
}
''',1)
p.write_text(s)


# Apocalypse sandbox defaults; preserve existing legacy campaign saves and their menus.
p=r/'render.js'
edit(p,"s.world=Worlds.newWorld(genre,(Math.random()*4294967296)>>>0);s.world.characterSetupComplete=false;","genre='apocalypse';s.world=Worlds.newWorld(genre,(Math.random()*4294967296)>>>0);s.world.characterSetupComplete=false;s.world.sandbox=true;")
p=r/'index.html'
edit(p,'</body>','<script src="sandbox-ui.js"></script></body>')
(r/'sandbox-ui.js').write_text("'use strict';\n(function(){\n  const originalTravel=Expansion.canTravel;\n  const isSandbox=w=>w?.genre==='apocalypse'&&w.sandbox===true;\n  // New sandboxes have no story chapter gate. Keep legacy campaign saves unchanged.\n  Expansion.canTravel=function(w,sim,zone,...rest){\n    if(!isSandbox(w))return originalTravel.call(this,w,sim,zone,...rest);\n    const towns=Worlds.genres.apocalypse.towns;\n    return Number.isInteger(zone)&&zone>=0&&zone<towns.length;\n  };\n  const oldHub=hub,oldJournal=questJournal;\n  const available=()=>[\n    ['Regional side missions',window.NFAdventures],\n    ['Relationships & personal stories',window.NFRelationships],\n    ['Faction disputes',window.NFFactions],\n    ['Survivor rescue',window.NFRescue],\n    ['Safehouse network',window.NFShelters],\n    ['Map markers & legend',window.NFMapNotes]\n  ].filter(([,fn])=>typeof fn==='function');\n  questJournal=function(){\n    if(!isSandbox(s.world))return oldJournal();\n    const p=panel('Survivor journal');\n    const note=document.createElement('p');\n    note.textContent='No mandatory campaign. Explore, build a home, meet survivors or accept optional missions.';\n    p.append(note);\n    for(const [label,fn] of available())p.append(btn(label,fn));\n    p.append(btn('Return to world',closePanel));\n  };\n  $('journal').onclick=()=>questJournal();\n  function hideCampaignCards(grid){\n    for(const item of grid.children){\n      const heading=item.querySelector('strong,h2,h3')?.textContent?.trim()||item.textContent.trim();\n      if(/^(campaign introduction|main campaign|main story|your continuing story|magic|spells)(?:\\\\b|$)/i.test(heading))item.remove();\n    }\n  }\n  hub=function(main=false){\n    oldHub(main);\n    if(!isSandbox(s.world))return;\n    const p=$('panel'),g=p.querySelector('.hub-grid');if(!g)return;\n    hideCampaignCards(g);\n    g.prepend(cardButton('Survivor journal','Optional missions, relationships and exploration',()=>questJournal()));\n  };\n  $('pauseMenu').onclick=()=>hub();\n  window.NFSandbox={active:()=>isSandbox(s.world)};\n  hub(true);\n})();\n")


# Art pass: original repeatable surface textures and a single batched road-weathering layer.
# All changes are cosmetic; collisions, simulation and persisted settings remain unchanged.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='function resetWorld(state,L,open){'
assert s.count(anchor)==1
s=s.replace(anchor,'''function nfWeatheredSurfaces(){
  if(materials.nfSurfaceArt)return;
  const make=(kind)=>{
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');let seed=kind==='roof'?8123:kind==='road'?3271:7439;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const data=g.createImageData(256,256);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4,grain=(rand()-.5)*(kind==='road'?44:23);
      const cloud=8*Math.sin(x*.049)*Math.cos(y*.073)+4*Math.sin((x+y)*.12);
      let v=kind==='roof'?178:kind==='road'?157:208;
      v=Math.max(0,Math.min(255,v+grain+cloud));
      data.data[i]=v;data.data[i+1]=v;data.data[i+2]=v;data.data[i+3]=255;
    }
    g.putImageData(data,0,0);
    if(kind==='roof'){
      for(let y=0;y<256;y+=16){
        g.fillStyle='rgba(24,22,20,.46)';g.fillRect(0,y,256,2);
        g.fillStyle='rgba(245,242,230,.22)';g.fillRect(0,y+2,256,1);
        for(let x=-32+(y%32?16:0);x<256;x+=32){g.fillStyle='rgba(20,20,20,.24)';g.fillRect(x,y,1,16);}
      }
    }else if(kind==='road'){
      for(let j=0;j<90;j++){const x=rand()*256,y=rand()*256;g.fillStyle=rand()<.5?'rgba(25,25,25,.19)':'rgba(244,241,220,.15)';g.fillRect(x,y,1+rand()*3,1+rand()*3);}
      g.strokeStyle='rgba(25,25,25,.28)';g.lineWidth=1;
      for(let j=0;j<7;j++){let x=rand()*256,y=rand()*256;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){x+=(rand()-.5)*16;y+=(rand()-.5)*16;g.lineTo(x,y);}g.stroke();}
    }else{
      for(let j=0;j<22;j++){const x=rand()*256,y=rand()*256;const stain=g.createRadialGradient(x,y,0,x,y,5+rand()*25);stain.addColorStop(0,'rgba(38,36,32,.18)');stain.addColorStop(1,'rgba(38,36,32,0)');g.fillStyle=stain;g.fillRect(0,0,256,256);}
    }
    const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;return map;
  };
  const roof=make('roof'),road=make('road'),plaster=make('plaster');
  roof.repeat.set(2,2);plaster.repeat.set(2,2);
  if(materials.roof){materials.roof.map=roof;materials.roof.roughness=.94;materials.roof.needsUpdate=true;}
  for(const [name,u,v] of [['road',1,14],['roadEW',14,1]]){
    if(!materials[name])continue;
    const tex=road.clone();tex.repeat.set(u,v);tex.needsUpdate=true;
    materials[name].map=tex;materials[name].roughness=.97;materials[name].needsUpdate=true;
  }
  materials.nfSurfaceArt={roof,road,plaster};
}
function nfRoadWear(world,materials,state){
  if(state.world.genre!=='apocalypse')return;
  if(!materials.nfRoadWear){
    const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d');const a=g.createRadialGradient(32,32,1,32,32,30);
    a.addColorStop(0,'rgba(31,28,23,.48)');a.addColorStop(.55,'rgba(40,38,32,.18)');a.addColorStop(1,'rgba(40,38,32,0)');
    g.fillStyle=a;g.fillRect(0,0,64,64);
    const tex=new T.CanvasTexture(c);
    materials.nfRoadWear=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  }
  const geom=new T.PlaneGeometry(1,1);geom.rotateX(-Math.PI/2);
  const mesh=new T.InstancedMesh(geom,materials.nfRoadWear,64),dummy=new T.Object3D();
  let n=state.world.seed>>>0;const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  for(let i=0;i<64;i++){
    const p=-43+rand()*86,q=(rand()-.5)*1.8;
    dummy.position.set(i%2?p:q,.049,i%2?-4+q:p);
    dummy.rotation.set(0,rand()*Math.PI,0);dummy.scale.set(.22+rand()*.55,1,.3+rand()*1.1);
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.renderOrder=2;
  mesh.name='Batched weathered asphalt';world.add(mesh);
  world.userData.nfRoadWearCount=64;
}
'''+anchor,1)
anchor='function resetWorld(state,L,open){'
s=s.replace(anchor,anchor+'nfWeatheredSurfaces();',1)
anchor="world.userData.nfBuildingFinishes=[];if(!open)dressBuildingFinishes(L,state.world.genre);"
assert s.count(anchor)==1
s=s.replace(anchor,anchor+"""
if(materials.nfWallPlaster&&!materials.nfWallPlaster.map){materials.nfWallPlaster.map=materials.nfSurfaceArt.plaster;materials.nfWallPlaster.needsUpdate=true;}
""",1)
# Add the decals after static batching so the mesh stays a single instanced draw.
anchor="world.userData.nfVegetation=0;"
assert s.count(anchor)==1
s=s.replace(anchor,"if(!open)nfRoadWear(world,materials,state);"+anchor,1)
anchor="status.buildingFinishes=world.userData.nfBuildingFinishes||[];"
assert s.count(anchor)==1
s=s.replace(anchor,anchor+"status.weatheredSurfaceArt=!!materials.nfSurfaceArt;status.roadWearInstances=world.userData.nfRoadWearCount||0;",1)
p.write_text(s)


# Graphics-first architectural pass. Details are attached to existing walls and do not
# add invisible barriers or change house IDs, interiors, loot or the save format.
p=r/'scenery.js'
s=p.read_text()
anchor='const api={roofProfile,roofPanels,'
assert s.count(anchor)==1
s=s.replace(anchor,'''function apocalypseFacade(layout,genre){
 if(genre!=='apocalypse')return [];
 const out=[];
 for(const b of layout.buildings.filter(q=>!q.remote&&!q.depths).slice(0,18)){
   const {x,z,w,d,h}=b;
   if(![x,z,w,d,h].every(Number.isFinite)||w<2||d<2||h<1.8)continue;
   const back=z-d*.5-.035,side=x+w*.5+.035;
   const add=(mat,x,y,z,w,h,d)=>out.push({shape:'box',mat,x,y,z,w,h,d});
   // Fascia, exterior foundation trim and rainwater drainage are flush to the walls.
   add('dark',x,h-.08,back,w,.12,.07);
   add('stone',x,.16,back,w,.22,.065);
   add('metal',x+w*.40,h*.5,back-.04,.075,h-.23,.075);
   add('metal',side,h*.5,z-d*.38,.075,h-.23,.075);
   for(let k=0;k<2;k++){
     const cx=x+(k?1:-1)*w*.24,cy=Math.min(1.45,h*.57),ww=Math.min(.62,w*.17);
     add('dark',cx,cy,back-.02,ww+.12,.64,.06);
     add('glass',cx,cy,back-.055,ww,.52,.025);
     add('trim',cx,cy-.34,back-.07,ww+.16,.075,.11);
     add('timber',cx,cy,back-.075,.045,.53,.03);
     // Deterministic partial boarding, leaving other windows intact.
     if((Math.floor(Math.abs(x*31+z*17))+k)%3===0){
       add('timber',cx,cy+.14,back-.095,ww+.15,.11,.04);
       add('timber',cx,cy-.14,back-.095,ww+.15,.11,.04);
     }
   }
 }
 return out;
}
'''+anchor.replace('roofProfile,','apocalypseFacade,roofProfile,'),1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='pieces=[...window.WorldScenery.pieces(L),...roads,...facades,...architecture,...landmarkDetails]'
assert s.count(anchor)==1
s=s.replace(anchor,'pieces=[...window.WorldScenery.pieces(L),...roads,...facades,...architecture,...landmarkDetails,...window.WorldScenery.apocalypseFacade(L,api.state().world.genre)]',1)
# Avoid adding street decals to fantasy/modern maps, wet regions or rooms.
s=s.replace("if(!open)nfRoadWear(world,materials,state);","if(!open&&!L.wet)nfRoadWear(world,materials,state);",1)
p.write_text(s)


# Interior art pass: details remain wall-mounted, clear of navigation and loot.
p=r/'scenery.js'
s=p.read_text()
anchor='const api={apocalypseFacade,roofProfile,roofPanels,'
assert s.count(anchor)==1
s=s.replace(anchor,'''function apocalypseInterior(b,genre){
 if(genre!=='apocalypse'||!b||b.depths||![b.x,b.z,b.w,b.d,b.h].every(Number.isFinite)||b.w<2.5||b.d<2.5||b.h<1.8)return [];
 const out=[],{x,z,w,d,h}=b;
 const wall=z-d/2+.15,top=Math.min(h-.25,2.15);
 const add=(mat,dx,y,dz,w,h,d)=>out.push({shape:'box',mat,x:x+dx,y,z:z+dz,w,h,d});
 // Door casing, electrical plates, dado trim and a wall-mounted clock or notice board.
 add('trim',0,top-.06,wall-z,w-.28,.065,.045);
 for(const sign of [-1,1]){
   add('timber',sign*(w/2-.12),.22,0,.06,.12,d-.22);
   add('trim',sign*(w/2-.10),1.0,d*.22,.03,.13,.09);
   add('dark',sign*(w/2-.08),1.0,d*.22,.014,.055,.035);
 }
 const cx=0,cy=Math.min(1.86,top-.2);
 if(b.kind==='home'){
   add('timber',cx,cy,wall-z+.035,.44,.34,.045);
   add('cloth',cx,cy,wall-z+.065,.35,.25,.014);
   add('dark',cx+.06,cy-.04,wall-z+.078,.12,.055,.008);
   add('metal',-w*.37,top-.20,wall-z+.09,.13,.24,.11);
   // Small curtain rods and folded fabric above the existing rear windows.
   for(const side of [-1,1]){
     const px=side*w*.24;
     add('metal',px,1.79,wall-z+.12,.78,.045,.045);
     add('cloth',px-side*.25,1.40,wall-z+.12,.15,.68,.06);
   }
 }else{
   add('timber',0,cy,wall-z+.04,.72,.48,.05);
   for(let i=0;i<3;i++)add('trim',(i-1)*.19,cy+(i%2)*.08-.05,wall-z+.07,.13,.18,.018);
   for(const side of [-1,1]){
     add('metal',side*w*.35,top-.25,wall-z+.09,.23,.14,.16);
     add('dark',side*w*.35,top-.25,wall-z+.18,.17,.06,.025);
   }
 }
 return out;
}
'''+anchor.replace('apocalypseFacade,','apocalypseInterior,apocalypseFacade,'),1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='const decor=open?window.WorldScenery.interiorTrim(open,state.world.genre):[];'
assert s.count(anchor)==1
s=s.replace(anchor,"const decor=open?[...window.WorldScenery.interiorTrim(open,state.world.genre),...window.WorldScenery.apocalypseInterior(open,state.world.genre)]:[];",1)
p.write_text(s)


# Graphics-first mobile presentation: sharper pixel budget without removing adaptive FPS.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='const target=window.NFQuality.target(g.preset,view.zoom,devicePixelRatio||1,loadFactor);'
assert s.count(anchor)==1
s=s.replace(anchor,'''const nominal=window.NFQuality.target(g.preset,view.zoom,devicePixelRatio||1,loadFactor);
const pixelBudget=({low:450000,balanced:800000,high:1200000,ultra:1600000}[g.preset]||800000);
const viewportPixels=Math.max(1,api.canvas.clientWidth*api.canvas.clientHeight);
const floor=({low:.66,balanced:.86,high:1,ultra:1.12}[g.preset]||.86)*(loadFactor<.66?.85:1);
const limit=Math.min(devicePixelRatio||1,Math.sqrt(pixelBudget/viewportPixels));
const target=window.NFPressureMode?nominal:Math.min(limit,Math.max(nominal,floor));
status.artResolutionTarget=target;status.artPixelBudget=pixelBudget;''',1)
p.write_text(s)
p=r/'index.html'
edit(p,'</style>',"\n/* A compact, unobtrusive touch HUD. Keep the original action handlers and IDs. */\n#quick button,#actions button,#combat-controls button{\n border-radius:12px;background:rgba(17,23,25,.80);border:1px solid #b9c2b34a;\n color:#f3f2ea;box-shadow:0 2px 6px #0005;text-shadow:none;font-weight:600;\n min-width:42px;min-height:42px;touch-action:manipulation;\n}\n#actions button:active,#combat-controls button:active,#quick button:active{background:#647263;border-color:#d0dcc8}\n#actions button[data-nf-primary]{background:rgba(113,65,36,.88);border-color:#d8b28d9c}\nbody:not(.nf-expanded-controls) [data-nf-extra]{display:none!important}\n#nf-more-controls{font-size:12px;letter-spacing:.2px}\n#nf-more-controls[aria-expanded=true]{background:#52644f}\n#objective{max-width:min(54vw,470px);font-size:11px;padding:5px 9px;border-radius:0 5px 5px 0}\n#pauseMenu{min-height:42px;border-radius:10px;background:#111b1ee0;border:1px solid #a3b2a34d}\n#minimap{opacity:.91}\nbody.nf-modal-open :is(#quick,#actions,#combat-controls,#pauseMenu,#objective,#minimap,[data-nf-joystick]){visibility:hidden!important;pointer-events:none!important}\n#panel{background:rgba(18,24,26,.94);border:1px solid #9eab9d55;border-radius:12px;box-shadow:0 12px 40px #0007}\n#panel button{border-radius:8px;min-height:40px;border:1px solid #9ca89450;box-shadow:none;text-shadow:none}\n#panel button.primary{background:#53694d;border-color:#91a887;color:#fff}\n#panel .nf-menu-tabs{gap:6px;position:relative}\n#panel .nf-menu-tabs button{min-height:38px}\n#panel .nf-menu-grid{gap:8px}\n#panel .nf-menu-grid>*{min-height:48px;background:#25312f;border-color:#899b864a}\n#panel .nf-menu-grid>*:active{background:#415644}\n#panel .nf-menu-banner{background:transparent;border:0;box-shadow:none;padding:8px 0}\n#panel .nf-menu-banner strong{font:700 17px system-ui,sans-serif;letter-spacing:.6px}\n#panel .nf-menu-grid p{color:#bfcac0;line-height:1.35}\n@media (max-height:380px){#quick button,#actions button,#combat-controls button{min-height:40px;min-width:40px}}\n</style>")
edit(p,'</body>','<script src="clean-hud.js"></script></body>')
(r/'clean-hud.js').write_text("'use strict';\n(()=>{\n const body=document.body,p=document.getElementById('panel'),a=document.getElementById('actions');\n if(!p||!a)return;\n const sections=['quick','actions','combat-controls'].map(id=>document.getElementById(id)).filter(Boolean);\n let expanded=false;\n const secondary=/^(?:cam|sprint|heavy|guard|sneak|jump|scout|dodge)(?:\\\\b|$)/i;\n const label=b=>String(b.getAttribute('aria-label')||b.getAttribute('title')||b.textContent||'').trim();\n const more=document.createElement('button');more.id='nf-more-controls';more.type='button';\n const sync=()=>{body.classList.toggle('nf-expanded-controls',expanded);more.textContent=expanded?'Less':'More';more.setAttribute('aria-expanded',String(expanded));more.setAttribute('aria-label',expanded?'Hide extra controls':'Show extra controls');};\n more.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();expanded=!expanded;sync();});\n for(const root of sections)for(const b of root.querySelectorAll('button')){\n   const t=label(b).replace(/^[^A-Za-z]+/,'');\n   if(secondary.test(t))b.dataset.nfExtra='1';\n   if(/^attack(?:\\\\b|$)/i.test(t))b.dataset.nfPrimary='1';\n }\n a.append(more);sync();\n for(const id of ['joystick','joy','stick','movePad','move-pad']){const n=document.getElementById(id);if(n)n.dataset.nfJoystick='1';}\n function panelState(){\n   const style=getComputedStyle(p);\n   const visible=!p.hidden&&style.display!=='none'&&style.visibility!=='hidden'&&p.getClientRects().length>0;\n   body.classList.toggle('nf-modal-open',visible);\n   if(visible&&expanded){expanded=false;sync();}\n }\n const observer=new MutationObserver(panelState);\n observer.observe(p,{attributes:true,attributeFilter:['class','style','hidden'],childList:true,subtree:false});\n panelState();\n window.NFCleanHUD={expanded:()=>expanded,extras:()=>document.querySelectorAll('[data-nf-extra]').length,modal:()=>body.classList.contains('nf-modal-open')};\n})();\n")

# Approved HUD revision: icon-only corners, centered live vitals, held melee attack and attractive pause panel.
p=r/'index.html'
edit(p,'</style>',"\n#nf-vitals{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:15;width:min(31vw,260px);display:grid;gap:6px;pointer-events:none}\n.nf-vital{display:grid;grid-template-columns:15px 1fr;align-items:center;gap:7px}\n.nf-vital svg{width:15px;height:15px;filter:drop-shadow(0 1px 2px #000)}\n.nf-vital-track{height:8px;border-radius:3px;background:#101719d9;border:1px solid #c2cbb65c;overflow:hidden;box-shadow:0 2px 5px #0007}\n.nf-vital-fill{height:100%;width:100%;transform-origin:left;transition:transform .16s linear;background:linear-gradient(90deg,#9e383a,#e57868)}\n.nf-vital.stamina .nf-vital-fill{background:linear-gradient(90deg,#728643,#c5df8f)}\n[data-nf-corner-text],#objective,[data-nf-old-heavy]{display:none!important}\n#pauseMenu{font-size:0!important;width:44px!important;min-height:44px!important;padding:0!important;display:grid;place-items:center;background:#1b2728e5;border:1px solid #9eaa8c88}\n#pauseMenu svg{width:22px;height:22px;pointer-events:none}\nbody.nf-modal-open :is(#nf-vitals,.actions,#actions,#quick,#combat-controls,#pauseMenu,#minimap,[data-nf-joystick]){visibility:hidden!important;pointer-events:none!important}\n#nf-more-controls{width:44px;height:44px;min-height:44px;min-width:44px;border-radius:12px;color:#eee8dc;background:#1b2629dc;border:1px solid #b9c2b34a;font-size:20px}\n#nf-more-controls svg{width:22px;height:22px;pointer-events:none}\n[data-nf-primary]{position:relative;isolation:isolate;touch-action:none!important;user-select:none!important;-webkit-user-select:none!important}\n[data-nf-primary]::before{content:'';position:absolute;inset:-4px;border-radius:inherit;background:conic-gradient(#ecc783 calc(var(--nf-charge,0)*1turn),transparent 0);z-index:-1;opacity:0;pointer-events:none;mask:radial-gradient(ellipse,transparent 58%,#000 65%)}\n[data-nf-primary].nf-charging::before{opacity:1}\n[data-nf-primary].nf-charge-ready{box-shadow:0 0 16px #efbe69!important}\n#panel.nf-compact-hub{background:linear-gradient(155deg,rgba(37,44,36,.97),rgba(12,18,20,.98));border:1px solid #b1a07775;box-shadow:0 18px 70px #000a}\n#panel.nf-compact-hub .nf-menu-banner{border-bottom:1px solid #b8a47955;border-radius:0;padding:10px 2px}\n#panel.nf-compact-hub .nf-menu-banner strong{font:800 clamp(17px,3vw,25px) system-ui,sans-serif;letter-spacing:3px;color:#e4d4ad}\n#panel.nf-compact-hub .nf-menu-avatar{width:50px;height:61px;border:1px solid #b5aa7b77;border-radius:6px}\n#panel.nf-compact-hub .nf-menu-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;color:#b9c4b8;border-radius:0}\n#panel.nf-compact-hub .nf-menu-tabs button[aria-pressed=true]{border-bottom-color:#c8ad71;color:#f2ddab;background:#b4a37514}\n#panel.nf-compact-hub .nf-menu-grid>*{border-radius:8px;background:linear-gradient(135deg,#354239,#24302e);border:1px solid #9dac9160;text-align:left;padding:10px 12px;min-height:54px}\n#panel.nf-compact-hub .nf-menu-grid>*:active{background:#596d51}\n#panel.nf-compact-hub .nf-menu-grid>*[data-nf-resume]{background:linear-gradient(135deg,#62734d,#45553d);border-color:#bdc68d}\n#panel.nf-compact-hub .nf-menu-grid>*[data-nf-system]{background:#222c2c}\n#panel.nf-compact-hub .nf-menu-grid p{font-size:11px;color:#c3c9b9}\n#panel.nf-compact-hub .nf-menu-grid{gap:7px}\n</style>")
(r/'clean-hud.js').write_text("'use strict';\n(()=>{\n const body=document.body,p=document.getElementById('panel'),a=document.getElementById('actions')||document.querySelector('.actions');\n if(!p||!a)return;\n // Keep a stable alias for the existing browser verification, without replacing the original node.\n if(!a.id)a.id='actions';\n const sections=[document.getElementById('quick')||document.querySelector('.quick'),a,document.getElementById('combat-controls')].filter(Boolean);\n const buttons=[...new Set(sections.flatMap(n=>[...n.querySelectorAll('button')]))];\n const label=b=>[b.id,b.getAttribute('aria-label'),b.getAttribute('title'),b.textContent].filter(Boolean).join(' ').toLowerCase();\n const has=(b,re)=>re.test(label(b));\n const attack=buttons.find(b=>has(b,/attack/)&&!has(b,/heavy/));\n const heavy=buttons.find(b=>has(b,/heavy/));\n if(heavy){heavy.dataset.nfOldHeavy='1';heavy.tabIndex=-1;heavy.setAttribute('aria-hidden','true');}\n if(attack){attack.dataset.nfPrimary='1';attack.setAttribute('aria-label','Attack. Hold 1.5 seconds for heavy attack');}\n const icon=(paths)=>'<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">'+paths+'</svg>';\n const menu=document.getElementById('pauseMenu');\n if(menu){menu.innerHTML=icon('<path d=\"M4 6h16M4 12h16M4 18h16\"/>');menu.setAttribute('aria-label','Open menu');}\n const vital=document.createElement('div');vital.id='nf-vitals';\n function bar(name,cls,colour,path){const row=document.createElement('div');row.className='nf-vital '+cls;row.setAttribute('role','progressbar');row.setAttribute('aria-label',name);row.setAttribute('aria-valuemin','0');row.setAttribute('aria-valuemax','100');row.style.color=colour;row.innerHTML=icon(path)+'<div class=\"nf-vital-track\"><div class=\"nf-vital-fill\"></div></div>';vital.append(row);return row;}\n const hp=bar('Health','health','#e37e73','<path d=\"M20.8 8.6c0 4.1-8.8 9.7-8.8 9.7S3.2 12.7 3.2 8.6a4.6 4.6 0 0 1 8.8-2 4.6 4.6 0 0 1 8.8 2z\"/>'),stam=bar('Stamina','stamina','#c1d98f','<path d=\"m13 2-8 12h6l-1 8 9-12h-7z\"/>');body.append(vital);\n function setBar(node,value){const n=Math.max(0,Math.min(100,Number(value)||0));node.querySelector('.nf-vital-fill').style.transform='scaleX('+n/100+')';node.setAttribute('aria-valuenow',String(Math.round(n)));}\n const oldHUD=updateHUD;updateHUD=function(now){oldHUD(now);setBar(hp,s.hp);setBar(stam,Immersion.data(s).stamina);};\n // Hide the old title/status text, not its containing interactive elements.\n const markCorner=()=>{\n  for(const id of ['title','game-title','gameTitle','hudTitle','stats','status','hudStats','objective']){\n   const n=document.getElementById(id);if(n&&!n.querySelector('button,canvas,input,select,textarea')&&!n.contains(vital)&&!p.contains(n))n.dataset.nfCornerText='1';\n  }\n  for(const n of document.querySelectorAll('header *,#hud *, .hud *,#topbar *, .topbar *')){\n   if(p.contains(n)||n===menu||n.contains(menu)||n.closest('button')||n.querySelector('button,canvas,input,select,textarea')||n.children.length>2)continue;\n   const t=n.textContent.trim();if(/^NIGHTFALL\\s*[:·]?\\s*WORLDS$/i.test(t)||/^HP\\s*\\d+.*(?:Food|Water)/i.test(t))n.dataset.nfCornerText='1';\n  }\n };\n markCorner();\n let expanded=false;\n const more=document.createElement('button');more.id='nf-more-controls';more.type='button';\n const sync=()=>{body.classList.toggle('nf-expanded-controls',expanded);more.innerHTML=icon(expanded?'<path d=\"M5 12h14\"/>':'<path d=\"M5 12h14M12 5v14\"/>');more.setAttribute('aria-expanded',String(expanded));more.setAttribute('aria-label',expanded?'Hide extra controls':'Show extra controls');};\n for(const b of buttons){if(b!==attack&&b!==heavy&&has(b,/\\b(cam|sprint|guard|sneak|jump|scout|dodge)\\b/))b.dataset.nfExtra='1';}\n more.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();expanded=!expanded;sync();});\n a.append(more);sync();\n for(const id of ['joystick','joy','stick','movePad','move-pad','move']){const n=document.getElementById(id);if(n)n.dataset.nfJoystick='1';}\n let press=null,raf=0,timer=0,ignoreClickUntil=0;\n function clear(){if(timer)clearTimeout(timer);if(raf)cancelAnimationFrame(raf);timer=raf=0;press=null;attack?.classList.remove('nf-charging','nf-charge-ready');attack?.style.removeProperty('--nf-charge');}\n function allowed(){return !paused&&!s.dead&&!Immersion.room(s)&&!document.hidden;}\n function animate(){if(!press)return;attack.style.setProperty('--nf-charge',String(Math.min(1,(performance.now()-press.start)/1500)));if(!press.fired)raf=requestAnimationFrame(animate);}\n if(attack){\n  const onAttack=e=>e.target instanceof Element&&e.target.closest('button')===attack;\n  document.addEventListener('pointerdown',e=>{if(!onAttack(e)||e.button!==0||!allowed())return;e.preventDefault();e.stopImmediatePropagation();if(press)return;press={id:e.pointerId,start:performance.now(),fired:false};try{attack.setPointerCapture(e.pointerId)}catch{}attack.classList.add('nf-charging');animate();timer=setTimeout(()=>{if(!press||!allowed()){clear();return;}press.fired=true;attack.classList.add('nf-charge-ready');attack.style.setProperty('--nf-charge','1');attackNow(!CombatV2.status(s).ranged);},1500);},true);\n  document.addEventListener('pointerup',e=>{if(!press||e.pointerId!==press.id)return;e.preventDefault();e.stopImmediatePropagation();const fire=!press.fired&&allowed(),charged=performance.now()-press.start>=1500;ignoreClickUntil=performance.now()+450;clear();if(fire)attackNow(charged&&!CombatV2.status(s).ranged);},true);\n  document.addEventListener('pointercancel',e=>{if(press&&e.pointerId===press.id){ignoreClickUntil=performance.now()+450;clear();}},true);\n  attack.addEventListener('lostpointercapture',()=>{if(press){ignoreClickUntil=performance.now()+450;clear();}});\n  document.addEventListener('click',e=>{if(!onAttack(e))return;e.preventDefault();e.stopImmediatePropagation();if(!press&&performance.now()>=ignoreClickUntil&&e.detail===0&&allowed())attackNow(false);},true);\n  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});\n }\n function panelState(){\n   const style=getComputedStyle(p),visible=!p.hidden&&style.display!=='none'&&style.visibility!=='hidden'&&p.getClientRects().length>0;\n   body.classList.toggle('nf-modal-open',visible);\n   if(visible){clear();if(expanded){expanded=false;sync();}const grid=p.querySelector('.hub-grid');if(grid){const title=p.querySelector('.nf-menu-banner strong');if(title)title.textContent='NIGHTFALL  /  WORLDS';for(const item of grid.children){const t=item.textContent.trim();if(/^(continue|resume)/i.test(t))item.dataset.nfResume='1';else if(/^(settings|admin|save|load|diagnostic|update)/i.test(t))item.dataset.nfSystem='1';}}}\n }\n const observer=new MutationObserver(panelState);observer.observe(p,{attributes:true,attributeFilter:['class','style','hidden'],childList:true,subtree:false});\n panelState();\n window.NFCleanHUD={expanded:()=>expanded,extras:()=>document.querySelectorAll('[data-nf-extra]').length,modal:()=>body.classList.contains('nf-modal-open'),attackReady:()=>!!attack,heavyRemoved:()=>!!heavy,health:()=>Number(hp.getAttribute('aria-valuenow')),stamina:()=>Number(stam.getAttribute('aria-valuenow'))};\n})();")


# Environment rebuild: varied detailed terrain and natural vegetation in existing streamed cells.
# Avoid expanding simulation bounds or introducing non-colliding solid obstacles.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="const geo=new T.PlaneGeometry(W.SIZE,W.SIZE,12,12);geo.rotateX(-Math.PI/2);"
assert s.count(anchor)==1
s=s.replace(anchor,"""const near=c.distance<18;
     const detail=near?24:c.distance<38?16:12;
     const geo=new T.PlaneGeometry(W.SIZE,W.SIZE,detail,detail);geo.rotateX(-Math.PI/2);""",1)
anchor="pos.setXYZ(i,x,height,z);uv.setXY(i,x/150+.5,z/150+.5);colors.push(...S.groundColor(L,x,z,st.world.genre));"
assert s.count(anchor)==1
s=s.replace(anchor,"""pos.setXYZ(i,x,height,z);uv.setXY(i,x/150+.5,z/150+.5);
       const rgb=S.groundColor(L,x,z,st.world.genre);
       const patch=.94+.06*Math.sin(x*.79+Math.sin(z*.43)*2)*Math.cos(z*.67)+.035*Math.sin(x*2.23+z*1.79);
       const t=st.world.genre==='apocalypse'?patch:1;
       colors.push(...rgb.map(k=>Math.max(0,Math.min(1,k*t))));""",1)
anchor="for(const [x,z,h,y] of trees){const base=S.sample(L,x,z);cylinder(group,materials.timber,x,base+h*.32,z,.12+h*.012,h*.64,.12+h*.012);for(let k=0;k<3;k++){const a=y+k*2.09;shape(group,leafGeo,k%2?materials.leafLight:materials.leafDark,x+Math.sin(a)*h*.15,base+h*(.64+k*.09),z+Math.cos(a)*h*.15,h*.25,h*.21,h*.24,a);}}"
assert s.count(anchor)==1
s=s.replace(anchor,"""for(const [x,z,h,y] of trees){
         const base=S.sample(L,x,z),fir=['forest','grove','snow','ridge'].includes(L.theme)&&Math.sin(y*7)>-.25;
         const tone=Math.sin(y*13+x*.47)>0?materials.leafLight:materials.leafDark;
         cylinder(group,materials.timber,x,base+h*.43,z,.12+h*.012,h*.86,.12+h*.012);
         const levels=fir?5:4;
         for(let k=0;k<levels;k++){
           const a=y+k*2.399963,scale=fir?1-k*.13:1-k*.07;
           shape(group,leafGeo,k%3===1?materials.leafLight:tone,x+Math.sin(a)*h*(fir?.045:.16),base+h*(.48+k*.10),z+Math.cos(a)*h*(fir?.045:.16),h*.33*scale,h*.24,h*.31*scale,a);
         }
         if(near&&!fir)for(let k=0;k<3;k++){const a=y+k*2.094;shape(group,leafGeo,tone,x+Math.sin(a)*h*.22,base+h*.72,z+Math.cos(a)*h*.22,h*.18,h*.19,h*.20,a);}
       }""",1)
anchor="else for(let k=0;k<2;k++){const a=q.rotation+k*1.571;shape(group,leafGeo,m,q.x,y+q.height*.43,q.z,q.width*.55,q.height,q.width*.55,a);}"
assert s.count(anchor)==1
s=s.replace(anchor,"""else{
           const blades=near?3:2;
           for(let k=0;k<blades;k++){const a=q.rotation+k*2.399963;shape(group,leafGeo,m,q.x+Math.cos(a)*q.width*.12,y+q.height*.40,q.z+Math.sin(a)*q.width*.12,q.width*.26,q.height*(.75+k*.14),q.width*.36,a);}
         }""",1)
p.write_text(s)

# Town surfaces: cracked sidewalks, grass growing through edges, curb cuts and street stains.
# Keep all additions below ankle height, except details mounted on existing building faces.
p=r/'scenery.js'
s=p.read_text()
anchor='const api={apocalypseInterior,apocalypseFacade,roofProfile,roofPanels,'
assert s.count(anchor)==1
s=s.replace(anchor,'''function apocalypseStreet(layout,genre){
 if(genre!=='apocalypse'||layout.wet)return [];
 const out=[],urban=!!layout.urban;
 const add=(mat,x,y,z,w,h,d)=>out.push({shape:'box',mat,x,y,z,w,h,d});
 const clear=(x,z)=>!layout.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.55&&Math.abs(z-b.z)<b.d/2+.55);
 if(urban){
  for(const side of [-1,1])for(let j=-18;j<=18;j+=2.4){
   if(Math.abs(j+4)>3.7&&clear(side*2.34,j)){
    add('stone',side*2.34,.048,j,1.08,.06,2.32);
    add('trim',side*1.83,.079,j,.095,.09,2.32);
    add('dark',side*2.34,.082,j+1.14,1.04,.008,.027);
   }
   if(Math.abs(j)>3.7&&clear(j,-4+side*2.34)){
    add('stone',j,.048,-4+side*2.34,2.32,.06,1.08);
    add('trim',j,.079,-4+side*1.83,2.32,.09,.095);
    add('dark',j+1.14,.082,-4+side*2.34,.027,.008,1.04);
   }
  }
 }
 for(let i=0;i<28;i++){
  const angle=i*2.399963,x=(i%2?1:-1)*(urban?3.15:2.35)+Math.sin(angle)*.22,z=-17+i*1.21;
  if(Math.abs(z+4)<3||!clear(x,z))continue;
  for(let k=0;k<2;k++)add(k?'leafLight':'grass',x+k*.08,.045,z+k*.07,.075,.075+k*.035,.12);
  if(i%4===0)add('dark',x*.78,.052,z,.18,.01,.36);
 }
 return out.slice(0,240);
}
'''+anchor.replace('apocalypseInterior,','apocalypseStreet,apocalypseInterior,'),1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='...window.WorldScenery.apocalypseFacade(L,api.state().world.genre)]'
assert s.count(anchor)==1
s=s.replace(anchor,'...window.WorldScenery.apocalypseFacade(L,api.state().world.genre),...window.WorldScenery.apocalypseStreet(L,api.state().world.genre)]',1)
p.write_text(s)


# Rebuild vehicle surfaces and silhouettes using shared authored profiles; keep driving physics unchanged.
p=r/'scenery.js'
s=p.read_text()
anchor="function vehicleProfile(type){"
assert s.count(anchor)==1
a=s.index(anchor);b=s.index("function loftRings",a)
s=s[:a]+'''function vehicleProfile(type){
 const truck=type==='truck',van=type==='van';
 const body=truck?[[-1.48,.63,.48,.69,.10],[-1.36,.76,.38,.82,.08],[-.73,.77,.36,.84,.08],[.64,.76,.36,.88,.08],[1.24,.73,.39,.77,.12],[1.48,.60,.45,.67,.10]]:
 van?[[-1.48,.66,.45,.77,.10],[-1.37,.76,.36,.89,.08],[-.70,.77,.36,.90,.08],[.62,.76,.36,.85,.09],[1.24,.71,.40,.74,.12],[1.48,.58,.46,.65,.12]]:
 [[-1.48,.54,.47,.65,.12],[-1.32,.70,.36,.77,.12],[-.72,.74,.34,.80,.10],[.68,.74,.34,.81,.10],[1.27,.69,.38,.74,.12],[1.48,.55,.46,.63,.13]];
 const cabin=van?[[-1.22,.65,.82,1.28,.11],[-1.06,.68,.82,1.48,.13],[.40,.68,.82,1.48,.13],[.73,.62,.82,1.38,.12],[1.03,.54,.81,1.13,.12]]:
 truck?[[-.39,.65,.81,1.01,.08],[-.17,.62,.81,1.36,.12],[.37,.62,.83,1.39,.12],[.61,.59,.83,1.24,.10],[1.04,.61,.81,.94,.10]]:
 [[-.96,.65,.79,.87,.10],[-.60,.62,.81,1.14,.12],[-.32,.58,.81,1.28,.12],[.30,.57,.82,1.28,.12],[.58,.59,.82,1.12,.10],[.95,.65,.81,.88,.09]];
 return {body,cabin,truck,van,wheelRadius:truck?.36:.33,paint:truck?0x52634b:van?0x9b9583:0x526b78};
}
'''+s[b:]
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="part(.30,.11,.035,0,.52,-1.55,steel);g.userData.nfVehicleMesh='beveled';"
assert s.count(anchor)==1
s=s.replace(anchor,"""part(.30,.11,.035,0,.52,-1.55,steel);
 // Hood seam, rocker trim, rear reflectors, wheel-arch strips and glass dividers.
 for(const side of [-1,1]){
   part(.025,.045,1.47,side*.749,.52,0,trim);
   part(.022,.015,.49,side*.43,.805,1.00,trim);
   part(.028,.25,.044,side*.637,1.07,.24,trim);
   part(.022,.10,.16,side*.62,.75,-1.42,steel);
   for(const wheelZ of [-.99,1]){
     for(let k=0;k<6;k++){const a=(k+.5)*Math.PI/6,r=profile.wheelRadius+.035;const q=part(.045,.065,.13,side*.746,profile.wheelRadius+Math.sin(a)*r,wheelZ+Math.cos(a)*r,trim);q.rotation.x=a-Math.PI/2;}
   }
 }
 part(.80,.016,.022,0,.816,.80,trim);
 if(profile.van){part(.022,.43,.025,0,1.05,-1.225,trim);}
 if(profile.truck){part(1.15,.038,.98,0,.837,-.80,trim);}
 // Different cars carry subtly different faded paint; no new external textures.
 let seed=0;for(const ch of String(v.id))seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
 const hues=[0xb3ac97,0x899a86,0xa28b7d,0x92a1aa,0xbdbdb1];
 paint.color.multiply(new T.Color(hues[seed%hues.length]));paint.roughness=.77;
 g.userData.nfVehicleMesh='beveled';""",1)
p.write_text(s)

# Architectural silhouettes: roof fascia, rain gutters and small rooftop ventilation.
p=r/'scenery.js'
s=p.read_text()
anchor='const api={apocalypseStreet,apocalypseInterior,apocalypseFacade,roofProfile,roofPanels,'
assert s.count(anchor)==1
s=s.replace(anchor,'''function apocalypseRoofline(layout,genre){
 if(genre!=='apocalypse')return [];
 const out=[];
 const add=(mat,x,y,z,w,h,d)=>out.push({shape:'box',mat,x,y,z,w,h,d});
 for(const b of layout.buildings.filter(b=>!b.remote&&!b.depths).slice(0,18)){
  const {x,z,w,d,h}=b;if(![x,z,w,d,h].every(Number.isFinite)||w<2||d<2||h<1.8)continue;
  const style=roofProfile({...b,theme:layout.theme},genre);
  for(const side of [-1,1]){
    add('timber',x+side*(w/2+.09),h+.015,z,.14,.13,d+.34);
    add('metal',x+side*(w/2+.16),h-.055,z,.08,.09,d+.32);
  }
  if(style==='flat'){
   for(const side of [-1,1])add('stone',x,h+.14,z+side*(d/2-.05),w,.20,.12);
   for(const side of [-1,1])add('stone',x+side*(w/2-.05),h+.14,z,.12,.20,d);
   if(w>3&&d>3){add('metal',x-w*.21,h+.22,z+d*.18,.42,.38,.48);add('dark',x-w*.21,h+.43,z+d*.18,.51,.06,.56);}
  }else{
   add('timber',x,h+.015,z-d/2-.08,w+.15,.11,.12);
   add('timber',x,h+.015,z+d/2+.08,w+.15,.11,.12);
   if(style==='gable'&&w>3&&d>3&&Math.floor(Math.abs(x+z))%3===0){
     add('stone',x+w*.22,h+.75,z-d*.22,.29,1.26,.30);
     add('dark',x+w*.22,h+1.41,z-d*.22,.37,.08,.38);
   }
  }
 }
 return out;
}
'''+anchor.replace('apocalypseStreet,','apocalypseRoofline,apocalypseStreet,'),1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="...window.WorldScenery.apocalypseStreet(L,api.state().world.genre)]"
assert s.count(anchor)==1
s=s.replace(anchor,"...window.WorldScenery.apocalypseStreet(L,api.state().world.genre),...window.WorldScenery.apocalypseRoofline(L,api.state().world.genre)]",1)
p.write_text(s)


# Indoor art pass: original tiled/wood floor textures, cabinet faces and daylight from windows.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor="const decor=open?[...window.WorldScenery.interiorTrim(open,state.world.genre),...window.WorldScenery.apocalypseInterior(open,state.world.genre)]:[];"
assert s.count(anchor)==1
s=s.replace(anchor,'''if(open&&state.world.genre==='apocalypse'&&!open.depths){
  const b=open,home=b.kind==='home';
  if(!materials.nfIndoorArt){
    function floorTexture(wood){
      const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
      let n=wood?829:917;const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
      g.fillStyle=wood?'#88745c':'#9d9c8b';g.fillRect(0,0,256,256);
      for(let y=0;y<256;y+=wood?32:64){
        for(let x=wood&&y%64?-64:0;x<256;x+=64){
          const v=Math.floor(rand()*22);g.fillStyle=wood?'rgb('+(112+v)+','+(91+v)+','+(66+v)+')':'rgb('+(137+v)+','+(139+v)+','+(128+v)+')';
          g.fillRect(x+1,y+1,62,wood?30:62);
        }
      }
      for(let i=0;i<2200;i++){
        g.fillStyle=rand()<.5?'rgba(20,18,15,.10)':'rgba(240,230,205,.09)';
        g.fillRect(rand()*256,rand()*256,wood?2+rand()*10:1+rand()*3,wood?1:1+rand()*3);
      }
      const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=2;return t;
    }
    const wood=new T.MeshStandardMaterial({map:floorTexture(true),roughness:.96,polygonOffset:true,polygonOffsetFactor:-1});
    const tile=new T.MeshStandardMaterial({map:floorTexture(false),roughness:.89,polygonOffset:true,polygonOffsetFactor:-1});
    materials.nfIndoorArt={wood,tile};
  }
  // An overlay below existing furniture, with no new collision or saved state.
  const floor=new T.Mesh(new T.PlaneGeometry(Math.max(.1,b.w-.23),Math.max(.1,b.d-.23)),home?materials.nfIndoorArt.wood:materials.nfIndoorArt.tile);
  floor.rotation.x=-Math.PI/2;floor.position.set(b.x,.017,b.z);floor.receiveShadow=true;world.add(floor);
  world.userData.nfDetailedFloor=home?'wood':'tile';
  if(!materials.nfWindowGlow){
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
    const a=g.createRadialGradient(32,32,2,32,32,31);a.addColorStop(0,'rgba(255,237,186,.35)');a.addColorStop(1,'rgba(255,237,186,0)');g.fillStyle=a;g.fillRect(0,0,64,64);
    materials.nfWindowGlow=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  }
  const sunlight=window.WorldAtmosphere.lighting(state.clock,window.Simulation.init(state.world).weather,true).day;
  if(sunlight>.28){
    for(const side of [-1,1]){
      const glow=new T.Mesh(new T.PlaneGeometry(Math.min(1.0,b.w*.30),Math.min(1.5,b.d*.44)),materials.nfWindowGlow);
      glow.rotation.x=-Math.PI/2;glow.position.set(b.x+side*b.w*.24,.021,b.z-b.d*.22);glow.renderOrder=2;world.add(glow);
    }
  }
}
'''+anchor,1)
anchor="world.userData.nfCabinet=true;"
assert s.count(anchor)==1
s=s.replace(anchor,"""for(const side of [-1,1]){
 box(world,materials.dark,q.x+q.w*.56,q.y-.18,q.z+side*q.d*.25,.018,.026,q.d*.39);
 box(world,materials.metal,q.x+q.w*.65,q.y+.08,q.z+side*q.d*.20,.04,.12,.035);
}
box(world,materials.trim,q.x,q.y+q.h*.5+.024,q.z,q.w+.045,.048,q.d+.035);
box(world,materials.dark,q.x,q.y-q.h*.5+.015,q.z,q.w+.028,.03,q.d+.02);
"""+anchor,1)
anchor="status.interiorTrim=world.userData.nfInteriorTrim||0;"
assert s.count(anchor)==1
s=s.replace(anchor,anchor+"status.detailedFloor=world.userData.nfDetailedFloor||null;",1)
p.write_text(s)


# Lighting pass: directional sunlight follows the in-game day, not a permanently fixed noon angle.
# Quantize shadow coverage to reduce shimmering, and use cheap baked ground contact shadows on all presets.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='status.indirectLighting=indirect;'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+"""
if(st.world.genre==='apocalypse'){
 const hour=Number.isFinite(st.clock)?((st.clock%24)+24)%24:12;
 const angle=(hour-6)*Math.PI/12;
 const elevation=Math.max(.18,Math.sin(angle));
 const cx=Math.round(st.x/2)*2,cz=Math.round(st.z/2)*2;
 const direction=new T.Vector3(Math.cos(angle)*.85,elevation,Math.sin(angle*.5)*.50+.30).normalize();
 if(!sun.target.parent)scene.add(sun.target);
 sun.target.position.set(cx,0,cz);
 if(open){
   sun.position.set(cx-5,9,cz-4);
 }else{
   sun.position.copy(sun.target.position).addScaledVector(direction,35);
 }
 sun.target.updateMatrixWorld(true);
 const shadowPreset=window.NFOptions?.graphics()?.preset||'balanced';
 const shadowCamera=sun.shadow.camera,span=shadowPreset==='ultra'?24:shadowPreset==='high'?20:16;
 if(shadowCamera.left!==-span){
   shadowCamera.left=shadowCamera.bottom=-span;shadowCamera.right=shadowCamera.top=span;
   shadowCamera.near=.5;shadowCamera.far=90;shadowCamera.updateProjectionMatrix();
   sun.shadow.needsUpdate=true;
 }
 // Lower fill slightly in bright weather for stronger three-dimensional surfaces,
 // retaining legibility at night and inside buildings.
 if(!open){
   const daylight=sky.day;
   hemi.intensity=sky.hemi*(1-.13*daylight);
   ambient.intensity=(sky.ambient+indirect.fill)*(1-.14*daylight);
 }
 status.sunDirection=direction.toArray();
 status.shadowCoverage=span*2;
}
""",1)
# Improve material surface lighting with subtle texture-derived relief. Reuse already-loaded textures.
anchor='materials.nfSurfaceArt={roof,road,plaster};'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+"""
 for(const [m,t,scale] of [[materials.roof,roof,.036],[materials.road,road,.012],[materials.roadEW,road,.012]]){
  if(m?.isMeshStandardMaterial){m.bumpMap=t;m.bumpScale=scale;m.roughness=.94;m.needsUpdate=true;}
 }
""",1)
# Shadow footprint remains visible even when GPU shadow maps are disabled.
anchor="world.userData.nfRoofStyles=[...new Set(world.children.map(o=>o.userData.nfRoofStyle).filter(Boolean))];"
assert s.count(anchor)==1
s=s.replace(anchor,anchor+"""
if(!open&&state.world.genre==='apocalypse'){
 const time=Number.isFinite(state.clock)?state.clock:12;
 const day=window.WorldAtmosphere.lighting(time,window.Simulation.init(state.world).weather).day;
 if(day>.25){
   const angle=(time-6)*Math.PI/12;
   for(const b of L.buildings.filter(q=>!q.remote&&!q.depths).slice(0,18)){
     const dx=-Math.cos(angle)*b.h*.25,dz=-(Math.sin(angle*.5)*.50+.30)*b.h*.25;
     contactShadow(world,materials,b.x+dx,b.z+dz,b.w*1.12,b.d*1.12,.019);
   }
 }
}
""",1)
p.write_text(s)


# Large-map groundwork: stream outer scenery deterministically, with strictly bounded residency.
# The walkable boundary remains unchanged until collision, travel and save migration are ready.
p=r/'world-chunks.js'
s=p.read_text()
anchor='const SIZE=24,HALF=48;'
assert s.count(anchor)==1
s=s.replace(anchor,'const SIZE=24,HALF=48,DESIGN_HALF=5000;',1)
anchor='const api={SIZE,HALF,range,cell,key,plan,changes,hash,remoteSites,trees,groundCover};'
assert s.count(anchor)==1
s=s.replace(anchor,'''// Stable map addresses; each map owns its own seed and coordinates.
// Do not allocate a 10,000 by 10,000 grid.
function mapCell(map,x,z){
 if(!Number.isInteger(map)||map<0||map>2||![x,z].every(Number.isFinite)||Math.abs(x)>DESIGN_HALF||Math.abs(z)>DESIGN_HALF)return null;
 const c=cell(x,z);return {...c,map,key:map+':'+key(c.i,c.j)};
}
function mapPlan(map,x,z,distance){
 if(!mapCell(map,x,z)||!Number.isFinite(distance))return [];
 return plan(x,z,clamp(distance,0,80)).filter(c=>c.i*SIZE<DESIGN_HALF&&(c.i+1)*SIZE>-DESIGN_HALF&&c.j*SIZE<DESIGN_HALF&&(c.j+1)*SIZE>-DESIGN_HALF).map(c=>({...c,map,key:map+':'+c.key}));
}
const api={SIZE,HALF,DESIGN_HALF,mapCell,mapPlan,range,cell,key,plan,changes,hash,remoteSites,trees,groundCover};''',1)
p.write_text(s)
# Test the addressing and memory bound separately from current local gameplay.
t=Path('project/tests/worlds-map-foundation.test.cjs')
t.write_text("""const {test}=require('node:test'),assert=require('node:assert/strict');
const W=require('../android/app/src/main/assets/world-chunks.js');
test('three large map namespaces use stable signed coordinates without a dense grid',()=>{
 assert.equal(W.DESIGN_HALF,5000);assert.equal(W.mapCell(0,-.1,0).i,-1);
 assert.notEqual(W.mapCell(0,1200,3600).key,W.mapCell(1,1200,3600).key);
 assert.equal(W.mapCell(3,0,0),null);assert.equal(W.mapCell(1,5001,0),null);
});
test('far-world chunk residency remains bounded and deterministic',()=>{
 for(const [x,z] of [[0,0],[1999,-2431],[-4999,4999],[5000,5000]]){
  const a=W.mapPlan(2,x,z,80),b=W.mapPlan(2,x,z,1e6);
  assert(a.length>0&&a.length<=81);assert.deepEqual(a,b);
  assert.equal(new Set(a.map(c=>c.key)).size,a.length);
 }
 const a=W.mapPlan(1,0,0,57),active=new Map(a.map(c=>[c.key,true]));
 const diff=W.changes(active,W.mapPlan(1,3000,3000,57),2);
 assert(diff.add.length<=2&&diff.remove.length===a.length);
});
""")


# Sparse collision/navigation foundation for the future expanded maps.
# Do not switch live movement to this index until the renderer and save migration share its coordinates.
p=r/'sparse-map.js'
p.write_text("""(function(root){'use strict';
const W=typeof module!=='undefined'?require('./world-chunks.js'):root.WorldChunks;
const SIZE=W.SIZE,HALF=W.DESIGN_HALF;
const finite=Number.isFinite;
function validPoint(p,r=0){return !!p&&finite(p.x)&&finite(p.z)&&finite(r)&&r>=0&&Math.abs(p.x)+r<=HALF&&Math.abs(p.z)+r<=HALF;}
function create(map,provider,maxCells=96){
 if(!Number.isInteger(map)||map<0||map>2||typeof provider!=='function')throw Error('Invalid sparse map');
 const cache=new Map(),limit=Math.max(9,Math.min(128,Math.floor(maxCells)||96));
 function chunk(i,j){
  const k=map+':'+i+':'+j;
  if(cache.has(k)){const v=cache.get(k);cache.delete(k);cache.set(k,v);return v;}
  const result=provider(map,i,j),raw=Array.isArray(result)?result:[];
  const value=raw.filter(b=>b&&[b.x,b.z,b.w,b.d].every(finite)&&b.w>0&&b.d>0).slice(0,256);
  cache.set(k,value);while(cache.size>limit)cache.delete(cache.keys().next().value);return value;
 }
 // Providers must return every obstacle intersecting their requested chunk, including border overlaps.
 function blocked(p,r=.3){
  if(!validPoint(p,r)||r>SIZE)return true;
  for(let j=Math.floor((p.z-r)/SIZE);j<=Math.floor((p.z+r)/SIZE);j++)
   for(let i=Math.floor((p.x-r)/SIZE);i<=Math.floor((p.x+r)/SIZE);i++)
    for(const b of chunk(i,j))if(Math.abs(p.x-b.x)<b.w/2+r&&Math.abs(p.z-b.z)<b.d/2+r)return true;
  return false;
 }
 function segment(a,b,r=.3){
  if(!validPoint(a,r)||!validPoint(b,r))return false;
  const distance=Math.hypot(b.x-a.x,b.z-a.z);if(distance>SIZE*2)return false;
  const count=Math.max(1,Math.ceil(distance/.2));
  for(let k=0;k<=count;k++){const t=k/count;if(blocked({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},r))return false;}
  return true;
 }
 function step(a,b,r=.3){
  if(segment(a,b,r))return {x:b.x,z:b.z};
  const x={x:b.x,z:a.z},z={x:a.x,z:b.z};
  if(segment(a,x,r))return x;if(segment(a,z,r))return z;return {x:a.x,z:a.z};
 }
 function retain(p,distance=57){const plan=W.mapPlan(map,p.x,p.z,distance),keep=new Set(plan.map(c=>c.key));for(const k of cache.keys())if(!keep.has(k))cache.delete(k);return cache.size;}
 return {blocked,segment,step,retain,stats:()=>({map,resident:cache.size,limit}),clear:()=>cache.clear()};
}
const api={validPoint,create};if(typeof module!=='undefined')module.exports=api;else root.WorldSparseMap=api;
})(globalThis);
""")
p=r/'index.html'
s=p.read_text()
anchor='<script src="world-chunks.js"></script>'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'<script src="sparse-map.js"></script>',1)
p.write_text(s)
Path('project/tests/worlds-sparse-map.test.cjs').write_text("""const {test}=require('node:test'),assert=require('node:assert/strict');
const M=require('../android/app/src/main/assets/sparse-map.js');
test('collision and wall sliding work across a distant chunk boundary',()=>{
 const wall={x:2400,z:-3600,w:1,d:8};
 const m=M.create(0,(map,i,j)=>Math.abs((i+.5)*24-wall.x)<13&&Math.abs((j+.5)*24-wall.z)<17?[wall]:[]);
 assert(m.blocked({x:2400,z:-3600}));
 assert(!m.segment({x:2398,z:-3600},{x:2402,z:-3600}));
 assert.deepEqual(m.step({x:2399,z:-3602},{x:2400,z:-3601}),{x:2399,z:-3601});
 assert(m.blocked({x:5000,z:0}));
 assert(!m.blocked({x:-4990,z:-4990}));
});
test('exploring distant points never allocates an entire map or mixes map IDs',()=>{
 const seen=[];const m=M.create(2,(map,i,j)=>{seen.push(map);return [];},16);
 for(let x=-4800;x<4800;x+=24)m.blocked({x,z:100});
 assert(m.stats().resident<=16);assert(seen.every(x=>x===2));
 assert.equal(m.retain({x:-4000,z:-4000}),0);
});
""")


# Shared deterministic large-map scenery generator. The same building footprints are
# consumed by rendering and the sparse collision provider, never a dense global grid.
p=r/'map-scenery.js'
p.write_text("""(function(root){'use strict';
const node=typeof module!=='undefined',W=node?require('./world-chunks.js'):root.WorldChunks,S=node?require('./sparse-map.js'):root.WorldSparseMap;
const SIZE=W.SIZE,H=W.DESIGN_HALF;
const themes=[['forest','farm','village','hill'],['ridge','forest','snow','grove'],['farm','village','forest','hill']];
function seedFor(map,seed){return (Math.imul(map+1,0x1f123bb5)^(seed|0))|0;}
function theme(map,i,j,seed){const a=themes[map]||themes[0],v=W.hash(Math.floor(i/8),Math.floor(j/8),seedFor(map,seed));return a[Math.floor(v*a.length)];}
function road(x,z){const period=192;const d=t=>Math.abs(t-Math.round(t/period)*period);return Math.min(d(x),d(z));}
function inside(x,z,pad=0){return Math.abs(x)+pad<=H&&Math.abs(z)+pad<=H;}
function generate(map,i,j,seed=0){
 if(!Number.isInteger(map)||map<0||map>2||!Number.isInteger(i)||!Number.isInteger(j))return {theme:'forest',buildings:[],trees:[]};
 const key=seedFor(map,seed),kind=theme(map,i,j,seed),buildings=[],trees=[];
 const x0=i*SIZE,z0=j*SIZE;
 const h=(a,b,k)=>W.hash(a,b,key+k);
 // Small roadside sites and isolated structures, deterministic across visits.
 const cx=x0+SIZE/2,cz=z0+SIZE/2;
 if(inside(cx,cz,8)&&Math.max(Math.abs(cx),Math.abs(cz))>60&&h(i,j,91)>(road(cx,cz)<25?.72:.94)){
   const w=4+h(i,j,92)*2,d=3.8+h(i,j,93)*2;
   if(road(cx,cz)>Math.max(w,d)/2+2.5){
    const style=kind==='village'?'Roadside home':kind==='farm'?'Abandoned farmhouse':'Wilderness shelter';
    buildings.push({id:'map'+map+'_'+i+'_'+j,x:cx,z:cz,w,d,h:2.6+h(i,j,94)*.7,kind:'home',name:style,theme:kind,remote:true,door:{x:cx,z:cz+d/2+.65}});
   }
 }
 const count=kind==='forest'||kind==='grove'?15:kind==='farm'?5:8;
 for(let k=0;k<count;k++){
  const u=h(i*31+k,j,17),v=h(i,j*37+k,29),x=x0+1+u*(SIZE-2),z=z0+1+v*(SIZE-2);
  if(!inside(x,z,1)||road(x,z)<3.4||buildings.some(b=>Math.abs(x-b.x)<b.w/2+1.4&&Math.abs(z-b.z)<b.d/2+1.4)||trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<2.2))continue;
  trees.push([x,z,2.7+h(i+k,j-k,43)*2.8,u*Math.PI*2]);
 }
 return {theme:kind,buildings,trees};
}
function collision(map,seed=0,maxCells=96){
 return S.create(map,(m,i,j)=>{
  const result=[];
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const c=generate(m,a,b,seed);
   for(const q of c.buildings)if(q.x+q.w/2>=i*SIZE&&q.x-q.w/2<=(i+1)*SIZE&&q.z+q.d/2>=j*SIZE&&q.z-q.d/2<=(j+1)*SIZE)result.push(q);
   for(const [x,z,height] of c.trees){const w=.24+height*.025;if(x+w/2>=i*SIZE&&x-w/2<=(i+1)*SIZE&&z+w/2>=j*SIZE&&z-w/2<=(j+1)*SIZE)result.push({x,z,w,d:w});}
  }
  return result;
 },maxCells);
}
const api={generate,theme,road,collision};if(node)module.exports=api;else root.WorldMapScenery=api;
})(globalThis);
""")
p=r/'index.html'
s=p.read_text()
anchor='<script src="sparse-map.js"></script>'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'<script src="map-scenery.js"></script>',1)
p.write_text(s)
# Show the future outer scenery beyond the existing walkable boundary in dry apocalypse regions.
# Preserve all existing local buildings, roads, water, travel gates and legacy saves.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='const trees=W.trees(L,c.i,c.j,st.world.seed+st.world.zone);'
assert s.count(anchor)==1
s=s.replace(anchor,'''const beyond=Math.abs(c.i*W.SIZE+W.SIZE/2)>W.HALF+W.SIZE/2||Math.abs(c.j*W.SIZE+W.SIZE/2)>W.HALF+W.SIZE/2;
       const extended=beyond&&!L.wet&&st.world.genre==='apocalypse'?window.WorldMapScenery.generate(0,c.i,c.j,st.world.seed+st.world.zone):null;
       const trees=extended?extended.trees:W.trees(L,c.i,c.j,st.world.seed+st.world.zone);
       if(extended){
         for(const b of extended.buildings){
           const g=new T.Group();g.position.y=S.height(L,b.x,b.z)+Math.min(1,(Math.max(Math.abs(b.x),Math.abs(b.z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,b.x,b.z);
           makeHouse(g,b,materials,false,st.world.genre);group.add(g);
         }
         group.userData.nfExtendedSites=extended.buildings.length;
       }''',1)
anchor='const base=S.sample(L,x,z),fir='
assert s.count(anchor)==1
s=s.replace(anchor,'const base=S.sample(L,x,z)+(extended?Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):0),fir=',1)
anchor='status.remoteGroundCover=[...cells.values()].reduce((n,q)=>n+(q.userData.nfGroundCover||0),0);'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'status.extendedSites=[...cells.values()].reduce((n,q)=>n+(q.userData.nfExtendedSites||0),0);',1)
p.write_text(s)
Path('project/tests/worlds-map-scenery.test.cjs').write_text("""const {test}=require('node:test'),assert=require('node:assert/strict');
const M=require('../android/app/src/main/assets/map-scenery.js');
test('deterministic map scenery differs by map and respects world bounds',()=>{
 const a=M.generate(0,70,-40,123);
 assert.deepEqual(a,M.generate(0,70,-40,123));
 assert.notDeepEqual(a,M.generate(1,70,-40,123));
 const edge=M.generate(2,208,208,123);
 for(const t of edge.trees)assert(Math.abs(t[0])<5000&&Math.abs(t[1])<5000);
});
test('generated buildings and tree trunks share the sparse collision layout',()=>{
 const C=M.collision(1,99,16);let sites=0,trees=0;
 for(let i=10;i<35;i++)for(let j=10;j<35;j++){
  const q=M.generate(1,i,j,99);
  for(const b of q.buildings){assert(C.blocked({x:b.x,z:b.z}));sites++;}
  for(const [x,z] of q.trees){assert(C.blocked({x,z}));trees++;}
 }
 assert(sites>0&&trees>0);assert(C.stats().resident<=16);
});
""")


# Save-safe three-map journey state. Kept separate from legacy region coordinates
# until the local movement, minimap, NPC and inventory travel adapters are migrated.
p=r/'map-journey.js'
p.write_text("""(function(root){'use strict';
const node=typeof module!=='undefined',W=node?require('./world-chunks.js'):root.WorldChunks,M=node?require('./map-scenery.js'):root.WorldMapScenery;
const VERSION=1,HALF=W.DESIGN_HALF,MAPS=3;
const validMap=m=>Number.isInteger(m)&&m>=0&&m<MAPS;
const point=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=HALF-.4&&Math.abs(p.z)<=HALF-.4;
const copy=p=>({x:p.x,z:p.z});
function fresh(seed=0){return {version:VERSION,seed:seed|0,map:0,positions:[{x:0,z:0},null,null],distance:0};}
function valid(q){return !!q&&q.version===VERSION&&Number.isInteger(q.seed)&&validMap(q.map)&&Array.isArray(q.positions)&&q.positions.length===MAPS&&q.positions.every(p=>p===null||point(p))&&point(q.positions[q.map])&&Number.isFinite(q.distance)&&q.distance>=0;}
function decode(raw,seed=0){if(raw==null)return fresh(seed);if(!valid(raw))return null;return {version:VERSION,seed:raw.seed,map:raw.map,positions:raw.positions.map(p=>p&&copy(p)),distance:raw.distance};}
function current(q){return valid(q)?copy(q.positions[q.map]):null;}
function arrival(map,seed,desired={x:0,z:0}){
 if(!validMap(map)||!point(desired))return null;
 const collision=M.collision(map,seed,16);
 for(let ring=0;ring<=12;ring++){
   const count=ring?16:1;
   for(let k=0;k<count;k++){
     const a=k*Math.PI*2/count,p={x:desired.x+ring*.75*Math.cos(a),z:desired.z+ring*.75*Math.sin(a)};
     if(point(p)&&!collision.blocked(p,.4))return p;
   }
 }
 return null;
}
function travel(q,map,destination){
 if(!valid(q)||!validMap(map)||map===q.map)return null;
 const target=arrival(map,q.seed,destination||q.positions[map]||{x:0,z:0});
 if(!target)return null;
 const next=decode(q);next.map=map;next.positions[map]=target;return next;
}
function controller(raw){
 let state=decode(raw);if(!state)throw Error('Invalid map checkpoint');
 let collision=M.collision(state.map,state.seed,64);
 function advance(dx,dz,dt,speed=2){
   if(![dx,dz,dt,speed].every(Number.isFinite)||dt<0||speed<0)return current(state);
   const from=current(state),len=Math.hypot(dx,dz),length=Math.min(1,len)*Math.min(.15,dt)*Math.min(speed,20);
   if(len<.001||!length)return from;
   const to={x:Math.max(-HALF+.4,Math.min(HALF-.4,from.x+dx/len*length)),z:Math.max(-HALF+.4,Math.min(HALF-.4,from.z+dz/len*length))};
   const next=collision.step(from,to,.35);
   state.positions[state.map]=next;state.distance+=Math.hypot(next.x-from.x,next.z-from.z);
   return copy(next);
 }
 function transfer(map,target){const next=travel(state,map,target);if(!next)return false;state=next;collision=M.collision(state.map,state.seed,64);return true;}
 return {advance,transfer,snapshot:()=>decode(state),position:()=>current(state),map:()=>state.map,stats:()=>collision.stats(),blocked:(p,r=.35)=>collision.blocked(p,r),chunks:(distance=57)=>{const p=current(state);collision.retain(p,distance);return W.mapPlan(state.map,p.x,p.z,distance);}};
}
const api={VERSION,MAPS,fresh,valid,decode,current,arrival,travel,controller};if(node)module.exports=api;else root.WorldMapJourney=api;
})(globalThis);
""")
p=r/'index.html'
s=p.read_text()
anchor='<script src="map-scenery.js"></script>'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'<script src="map-journey.js"></script>',1)
p.write_text(s)
# The preview renderer now understands the map ID rather than hardcoding map zero.
# A legacy save without a journey checkpoint keeps its old scenery exactly as before.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='window.WorldMapScenery.generate(0,c.i,c.j,st.world.seed+st.world.zone)'
assert s.count(anchor)==1
s=s.replace(anchor,"window.WorldMapScenery.generate(window.WorldMapJourney.valid(st.world.mapJourney)?st.world.mapJourney.map:0,c.i,c.j,st.world.seed+st.world.zone)",1)
p.write_text(s)
Path('project/tests/worlds-map-journey.test.cjs').write_text("""const {test}=require('node:test'),assert=require('node:assert/strict');
const J=require('../android/app/src/main/assets/map-journey.js');
test('legacy checkpoint migration is non-destructive and malformed input is rejected',()=>{
 const a=J.decode(undefined,17);assert(J.valid(a));assert.equal(a.seed,17);
 assert.equal(J.decode({...a,map:4}),null);
 assert.equal(J.decode({...a,positions:[{x:5001,z:0},null,null]}),null);
 const b=J.decode(a);b.positions[0].x=1;assert.equal(a.positions[0].x,0);
});
test('independent map checkpoints survive repeated transfers and serialization',()=>{
 const a=J.fresh(91);a.positions[0]={x:20,z:30};
 const b=J.travel(a,1,{x:1920,z:1920});assert(b);assert.equal(b.map,1);
 assert.deepEqual(a.positions[1],null);
 const c=J.travel(b,2,{x:-1920,z:1920});assert(c);
 const d=J.travel(JSON.parse(JSON.stringify(c)),0);assert(d);
 assert.deepEqual(d.positions[1],b.positions[1]);assert.deepEqual(d.positions[2],c.positions[2]);
 assert.equal(d.map,0);assert(J.valid(d));
});
test('extended movement crosses many chunk boundaries with a bounded collision cache',()=>{
 const a=J.fresh(42);const c=J.controller(a);
 assert(c.transfer(2,{x:1920,z:1920}));
 const before=c.position();
 for(let i=0;i<600;i++)c.advance(1,0,.1,4);
 assert(c.position().x>before.x+100);
 assert(c.stats().resident<=64);assert(c.chunks(80).length<=81);
 const q=c.snapshot();assert(q.distance>100);assert(J.valid(JSON.parse(JSON.stringify(q))));
 assert.equal(c.transfer(5),false);
});
""")


# Live wilderness expedition adapter. Keep the original region available as a safe return point.
# This is an explicit opt-in walking mode; full settlement, vehicle and NPC migration follows separately.
p=r/'map-expedition.js'
p.write_text("""(function(root){'use strict';
const node=typeof module!=='undefined',J=node?require('./map-journey.js'):root.WorldMapJourney,M=node?require('./map-scenery.js'):root.WorldMapScenery;
const runtime=new WeakMap();
const local=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=48&&Math.abs(p.z)<=48;
const outside=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))>=96;
function active(s){return s?.world?.mapExpedition?.active===true&&valid(s);}
function valid(s){
 const e=s?.world?.mapExpedition;
 if(e==null)return true;
 return e.active===true&&s.world.genre==='apocalypse'&&s.world.sandbox===true&&local(e.home)&&Number.isInteger(e.home.zone)&&e.home.zone===s.world.zone&&J.valid(s.world.mapJourney)&&outside(J.current(s.world.mapJourney));
}
function control(s){
 let c=runtime.get(s);
 if(!c){c=J.controller(s.world.mapJourney);runtime.set(s,c);}
 return c;
}
function begin(s,map){
 if(!s?.world||s.dead||s.world.genre!=='apocalypse'||s.world.sandbox!==true||!Number.isInteger(map)||map<0||map>2)return false;
 if(active(s)){
  const c=control(s);if(c.map()===map)return true;
  const old=c.snapshot(),target=old.positions[map]&&outside(old.positions[map])?old.positions[map]:{x:192,z:192};
  if(!c.transfer(map,target))return false;
  s.world.mapJourney=c.snapshot();Object.assign(s,c.position());return true;
 }
 if(!local(s))return false;
 let q=J.decode(s.world.mapJourney,s.world.seed);
 if(!q)q=J.fresh(s.world.seed);
 const target=J.arrival(map,q.seed,outside(q.positions[map])?q.positions[map]:{x:192,z:192});
 if(!target||!outside(target))return false;
 q.map=map;q.positions[map]=target;
 s.world.mapExpedition={active:true,home:{x:s.x,z:s.z,zone:s.world.zone}};
 s.world.mapJourney=q;runtime.delete(s);Object.assign(s,target);return true;
}
function back(s){
 if(!active(s))return false;
 s.world.mapJourney=control(s).snapshot();
 const home=s.world.mapExpedition.home;delete s.world.mapExpedition;runtime.delete(s);
 s.x=home.x;s.z=home.z;return true;
}
function move(s,x,z,dt){
 if(!active(s))return false;
 const c=control(s),before=c.snapshot(),prior=c.position(),q=c.advance(x,z,dt,4);
 if(!outside(q)){runtime.set(s,J.controller(before));Object.assign(s,prior);return true;}
 s.world.mapJourney=c.snapshot();Object.assign(s,q);return true;
}
function prepare(s){
 if(!active(s))return false;
 Object.assign(s,control(s).position());return true;
}
function blocked(s,x,z){if(!outside({x,z}))return true;const c=control(s);return c.blocked({x,z},.35);}
const api={active,valid,begin,back,move,prepare,blocked};if(node)module.exports=api;else root.WorldExpedition=api;
})(globalThis);
""")
# Route walking through the new collision controller only during an expedition.
p=r/'immersion.js'
s=p.read_text()
for a,b in [
 ('function move(s,x,z,dt){','function move(s,x,z,dt){if(root.WorldExpedition?.move(s,x,z,dt))return;'),
 ('function prepare(s){','function prepare(s){if(root.WorldExpedition?.prepare(s))return;'),
 ('function blocked(s,x,z){','function blocked(s,x,z){if(root.WorldExpedition?.active(s))return root.WorldExpedition.blocked(s,x,z);')]:
 assert s.count(a)==1,a
 s=s.replace(a,b,1)
p.write_text(s)
p=r/'render.js'
s=p.read_text()
a='Math.abs(v.x)>48||Math.abs(v.z)>48'
assert s.count(a)==1
s=s.replace(a,"(Math.abs(v.x)>48||Math.abs(v.z)>48)&&!window.WorldExpedition?.active(v)",1)
a='function travel(i){'
assert s.count(a)==1
s=s.replace(a,'function travel(i){if(window.WorldExpedition?.active(s)){toast("Return to your town first.");return false;}',1)
p.write_text(s)
p=r/'expansion.js'
s=p.read_text()
a="if(root.WorldVehicles&&!root.WorldVehicles.valid(x))throw Error('Invalid survival vehicles.');"
assert s.count(a)==1
s=s.replace(a,a+"if(root.WorldExpedition&&!root.WorldExpedition.valid(x))throw Error('Invalid wilderness checkpoint.');",1)
p.write_text(s)
p=r/'index.html'
s=p.read_text()
a='<script src="map-journey.js"></script>'
assert s.count(a)==1
s=s.replace(a,a+'<script src="map-expedition.js"></script>',1)
s=s.replace('</body>','<script src="map-expedition-ui.js"></script></body>',1)
p.write_text(s)
(r/'map-expedition-ui.js').write_text("""'use strict';(()=>{
 function expedition(){
  const p=panel('Wilderness expedition');
  const intro=document.createElement('p');intro.textContent='Experimental walking exploration. Your town checkpoint is preserved. Vehicles and new wilderness interiors are not yet supported.';p.append(intro);
  if(WorldExpedition.active(s)){
   const q=s.world.mapJourney;const line=document.createElement('p');line.textContent='Map '+(q.map+1)+' · '+Math.round(q.positions[q.map].x)+', '+Math.round(q.positions[q.map].z);p.append(line);
   p.append(btn('Return to town',()=>{if(WorldExpedition.back(s)){persist();closePanel();}}));
  }
  for(let i=0;i<3;i++)p.append(btn(['Explore rural forest','Explore northern hills','Explore farming districts'][i],()=>{
   if(s.dead||Immersion.room(s)||window.WorldVehicles?.driver(s)){toast('Leave the room or vehicle first.');return;}
   if(WorldExpedition.begin(s,i)){persist();closePanel();}else toast('Unable to enter wilderness.');
  }));
  p.append(btn('Close',closePanel));
 }
 const original=hub;
 hub=function(...args){original(...args);if(s.world.sandbox!==true||s.world.genre!=='apocalypse')return;const p=$('panel'),grid=p?.querySelector('.hub-grid');if(grid)grid.append(btn('Wilderness expedition',expedition));};
 const pause=$('pauseMenu');if(pause)pause.onclick=()=>hub();
 window.NFExpedition=expedition;
})();""")
# Keep streamed chunk layout, collision seed and world rebuild key synchronized.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='const cells=world.userData.nfChunks??=new Map(),plan=W.plan(st.x,st.z,distance);'
assert s.count(a)==1
s=s.replace(a,"const expedition=window.WorldExpedition?.active(st);const cells=world.userData.nfChunks??=new Map(),plan=expedition?W.mapPlan(st.world.mapJourney.map,st.x,st.z,distance):W.plan(st.x,st.z,distance);",1)
a="const extended=beyond&&!L.wet&&st.world.genre==='apocalypse'?window.WorldMapScenery.generate(window.WorldMapJourney.valid(st.world.mapJourney)?st.world.mapJourney.map:0,c.i,c.j,st.world.seed+st.world.zone):null;"
assert s.count(a)==1
s=s.replace(a,"const extended=(expedition||beyond&&!L.wet)&&st.world.genre==='apocalypse'?window.WorldMapScenery.generate(expedition?st.world.mapJourney.map:0,c.i,c.j,expedition?st.world.mapJourney.seed:st.world.seed+st.world.zone):null;",1)
a="(window.WorldDepths?.key(st)||'surface');if(key!==worldKey)"
assert s.count(a)==1
s=s.replace(a,"(window.WorldDepths?.key(st)||'surface')+':'+(window.WorldExpedition?.active(st)?'expedition-'+st.world.mapJourney.map:'town');if(key!==worldKey)",1)
a='const terrainY=window.WorldTerrain.surface(st,L,open,st.x,st.z);'
assert s.count(a)==1
s=s.replace(a,"const terrainY=window.WorldTerrain.surface(st,L,open,st.x,st.z)+(window.WorldExpedition?.active(st)?Math.min(1,(Math.max(Math.abs(st.x),Math.abs(st.z))-48)/12)*window.WorldScenery.distantElevation(L,st.x,st.z):0);",1)
p.write_text(s)
Path('project/tests/worlds-map-expedition.test.cjs').write_text("""const {test}=require('node:test'),assert=require('node:assert/strict');
const E=require('../android/app/src/main/assets/map-expedition.js');
test('live expedition adapter preserves town checkpoint and independent wilderness positions',()=>{
 const s={x:4,z:-3,world:{genre:'apocalypse',sandbox:true,zone:2,seed:42}};
 assert(E.begin(s,0));assert(E.active(s));assert(s.x>=96);
 for(let i=0;i<500;i++)E.move(s,1,0,.1);
 const p={x:s.x,z:s.z};assert(p.x>300);
 assert(E.begin(s,1));assert(E.begin(s,0));assert.deepEqual({x:s.x,z:s.z},p);
 const loaded=JSON.parse(JSON.stringify(s));assert(E.prepare(loaded));assert(E.back(loaded));
 assert.deepEqual({x:loaded.x,z:loaded.z},{x:4,z:-3});assert(!E.active(loaded));assert(E.valid(loaded));
});
""")


# Make wilderness road corridors visible in the same generated chunk layout used by collisions.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
anchor='const ground=new T.Mesh(geo,materials.soil);ground.receiveShadow=true;group.add(ground);'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+"""
     if(expedition){
       const mapArt=window.WorldMapScenery;
       const groundHeight=(x,z)=>S.height(L,x,z)+Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z);
       const pathColor=materials.nfExpeditionRoad??=new T.MeshStandardMaterial({color:0x827e70,roughness:.98,polygonOffset:true,polygonOffsetFactor:-1});
       // Tile a narrow road ribbon only where the deterministic road grid intersects the cell.
       const ribbon=(vertical,axis)=>{
         const x0=c.i*W.SIZE,z0=c.j*W.SIZE,v=[],indices=[];
         for(let k=0;k<=12;k++){
           const t=k*W.SIZE/12;
           for(const side of [-1,1]){
             const x=vertical?axis+side*1.6:x0+t,z=vertical?z0+t:axis+side*1.6;
             v.push(x,groundHeight(x,z)+.045,z);
           }
           if(k<12){const a=k*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
         }
         const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(v,3));r.setIndex(indices);r.computeVertexNormals();
         const m=new T.Mesh(r,pathColor);m.material.side=T.DoubleSide;m.receiveShadow=true;group.add(m);
       };
       for(const vertical of [true,false]){
         const start=(vertical?c.i:c.j)*W.SIZE;
         for(const edge of [start,start+W.SIZE]){
           if(mapArt.road(vertical?edge:123.5,vertical?123.5:edge)<.001&&edge===start)ribbon(vertical,edge);
         }
       }
     }
""",1)
p.write_text(s)


# Correct visually inspected expedition terrain: the old horizon-only elevation
# grows without bound at distant coordinates and can rise above the camera.
# Use a bounded continuous surface shared by ground, roads, props and actors.
p=r/'map-scenery.js'
s=p.read_text()
anchor='const api={generate,theme,road,collision};'
assert s.count(anchor)==1
s=s.replace(anchor,'''function elevation(map,seed,x,z){
 if(![x,z].every(Number.isFinite))return 0;
 const n=seedFor(map,seed),phase=(n>>>0)/4294967296*Math.PI*2;
 const a=map===1?1.65:map===2?.62:.95;
 const rolling=a*(.54*Math.sin(x*.037+phase)*Math.cos(z*.031-phase)+.30*Math.sin(x*.092+z*.071+phase)+.16*Math.cos(z*.153-x*.122));
 const blend=Math.min(1,Math.max(0,(road(x,z)-1.8)/6));
 return -.008+rolling*(.25+.75*blend);
}
// Match the triangulated ground surface at the base two-unit grid.
function surface(map,seed,x,z){
 const a=Math.floor(x/2)*2,b=Math.floor(z/2)*2,u=(x-a)/2,v=(z-b)/2;
 const h00=elevation(map,seed,a,b),h10=elevation(map,seed,a+2,b),h01=elevation(map,seed,a,b+2),h11=elevation(map,seed,a+2,b+2);
 return u+v<=1?h00+(h10-h00)*u+(h01-h00)*v:h11+(h01-h11)*(1-u)+(h10-h11)*(1-v);
}
const api={generate,theme,road,collision,elevation,surface};''',1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='const height=edge>W.HALF?S.height(L,x,z)+Math.min(1,(edge-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):S.height(L,x,z);'
assert s.count(a)==1
s=s.replace(a,"const height=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z):edge>W.HALF?S.height(L,x,z)+Math.min(1,(edge-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):S.height(L,x,z);",1)
a='const groundHeight=(x,z)=>S.height(L,x,z)+Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z);'
assert s.count(a)==1
s=s.replace(a,'const groundHeight=(x,z)=>mapArt.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z);',1)
a='g.position.y=S.height(L,b.x,b.z)+Math.min(1,(Math.max(Math.abs(b.x),Math.abs(b.z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,b.x,b.z);'
assert s.count(a)==1
s=s.replace(a,'g.position.y=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,b.x,b.z):S.height(L,b.x,b.z)+Math.min(1,(Math.max(Math.abs(b.x),Math.abs(b.z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,b.x,b.z);',1)
a='const base=S.sample(L,x,z)+(extended?Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):0),fir='
assert s.count(a)==1
s=s.replace(a,'const base=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z):S.sample(L,x,z)+(extended?Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):0),fir=',1)
a='const terrainY=window.WorldTerrain.surface(st,L,open,st.x,st.z)+(window.WorldExpedition?.active(st)?Math.min(1,(Math.max(Math.abs(st.x),Math.abs(st.z))-48)/12)*window.WorldScenery.distantElevation(L,st.x,st.z):0);'
assert s.count(a)==1
s=s.replace(a,'const terrainY=window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,st.x,st.z)+.008:window.WorldTerrain.surface(st,L,open,st.x,st.z);',1)
a='iso.position.set(st.x+ux*reach,1+reach*.98,st.z+uz*reach);'
assert s.count(a)==1
s=s.replace(a,"const surfaceY=window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,st.x,st.z):0;iso.position.set(st.x+ux*reach,1+reach*.98+surfaceY,st.z+uz*reach);",1)
a='iso.lookAt(st.x,.85,st.z);'
assert s.count(a)==1
s=s.replace(a,'iso.lookAt(st.x,.85+surfaceY,st.z);',1)
a='status.extendedSites=[...cells.values()].reduce((n,q)=>n+(q.userData.nfExtendedSites||0),0);'
assert s.count(a)==1
s=s.replace(a,a+"status.expeditionTerrain=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,st.x,st.z):null;",1)
p.write_text(s)

# Terrain tests across the entire world, not just at the starting junction.
with Path('project/tests/worlds-map-scenery.test.cjs').open('a') as out:
 out.write("""
test('expedition surface is bounded, continuous and independent of distance from town',()=>{
 for(let m=0;m<3;m++)for(let x=-4990;x<4990;x+=127)for(let z=-4990;z<4990;z+=199){
  const y=M.surface(m,42,x,z),next=M.surface(m,42,x+.1,z);
  assert(Number.isFinite(y)&&Math.abs(y)<1.7);
  assert(Math.abs(y-next)<.1);
  assert.equal(y,M.surface(m,42,x,z));
 }
 for(let x=-4800;x<=4800;x+=192)assert(Math.abs(M.surface(1,42,x,192))<.5);
});
""")

# Centered HUD is the sole health/stamina display. Hide the original bars by
# inspecting their actual visual position, rather than assuming an undocumented ID.
p=r/'clean-hud.js'
s=p.read_text()
a='markCorner();'
assert s.count(a)==1
s=s.replace(a,'''markCorner();
 function removeLegacyBars(){
   for(const el of document.querySelectorAll('progress,[role="progressbar"],.bar,.meter,[class*="bar"],[id*="bar"]')){
     if(el.closest('#nf-vitals,#panel,button')||el.contains(vital)||p.contains(el))continue;
     const b=el.getBoundingClientRect();
     if(b.width>=36&&b.width<=Math.min(innerWidth*.30,260)&&b.height>0&&b.height<=28&&b.top>=0&&b.top<45&&b.right<=innerWidth*.34){
       const style=getComputedStyle(el);
       if(style.position!=='fixed'&&style.position!=='absolute'&&el.children.length>3)continue;
       el.dataset.nfCornerText='1';
     }
   }
 }
 requestAnimationFrame(removeLegacyBars);
 window.addEventListener('resize',removeLegacyBars);''',1)
p.write_text(s)


# Wilderness art pass: different regional palettes, textured roads and layered
# foliage using one instanced leaf-card mesh per streamed chunk.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='const rgb=S.groundColor(L,x,z,st.world.genre);'
assert s.count(a)==1
s=s.replace(a,"""const rgb=expedition?(()=>{
 const map=st.world.mapJourney.map,seed=st.world.mapJourney.seed;
 const kind=window.WorldMapScenery.theme(map,Math.floor(x/W.SIZE),Math.floor(z/W.SIZE),seed);
 const palettes={forest:[.39,.56,.33],grove:[.47,.60,.37],ridge:[.57,.60,.51],snow:[.74,.79,.79],farm:[.65,.58,.37],village:[.54,.57,.40],hill:[.52,.59,.40]};
 const base=palettes[kind]||palettes.forest,blend=.90+.10*Math.sin(x*.12+z*.09)+.06*Math.cos(z*.23-x*.14);
 return base.map(v=>Math.max(0,Math.min(1,v*blend)));
})():S.groundColor(L,x,z,st.world.genre);""",1)
a="const pathColor=materials.nfExpeditionRoad??=new T.MeshStandardMaterial({color:0x827e70,roughness:.98,polygonOffset:true,polygonOffsetFactor:-1});"
assert s.count(a)==1
s=s.replace(a,"""if(!materials.nfExpeditionRoad){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#969084';ctx.fillRect(0,0,128,128);
 let seed=381;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let k=0;k<4200;k++){ctx.fillStyle=rnd()<.5?'rgba(42,41,38,.15)':'rgba(231,224,202,.12)';ctx.fillRect(rnd()*128,rnd()*128,1+rnd()*3,1+rnd()*2);}
 for(let k=0;k<9;k++){let x=rnd()*128,y=rnd()*128;ctx.strokeStyle='#4c4b4455';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y);for(let q=0;q<4;q++){x+=(rnd()-.5)*19;y+=(rnd()-.5)*19;ctx.lineTo(x,y);}ctx.stroke();}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 materials.nfExpeditionRoad=new T.MeshStandardMaterial({color:0xb0a99a,map:tex,roughness:.98,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide});
}
const pathColor=materials.nfExpeditionRoad;""",1)
a='const x0=c.i*W.SIZE,z0=c.j*W.SIZE,v=[],indices=[];'
assert s.count(a)==1
s=s.replace(a,'const x0=c.i*W.SIZE,z0=c.j*W.SIZE,v=[],roadUV=[],indices=[];',1)
a='v.push(x,groundHeight(x,z)+.045,z);'
assert s.count(a)==1
s=s.replace(a,a+'roadUV.push(x/3,z/3);',1)
a="r.setAttribute('position',new T.Float32BufferAttribute(v,3));r.setIndex(indices);"
assert s.count(a)==1
s=s.replace(a,"r.setAttribute('position',new T.Float32BufferAttribute(v,3));r.setAttribute('uv',new T.Float32BufferAttribute(roadUV,2));r.setIndex(indices);",1)
a='for(const [x,z,h,y] of trees){\n         const base=expedition?'
assert s.count(a)==1
s=s.replace(a,'const leafCards=[];\n       '+a,1)
a='const tone=Math.sin(y*13+x*.47)>0?materials.leafLight:materials.leafDark;'
assert s.count(a)==1
s=s.replace(a,a+"""
         if(expedition){
           const conifer=st.world.mapJourney.map===1||extended?.theme==='grove';
           const q=window.WorldScenery.treeShape(h,y,conifer);
           cylinder(group,materials.timber,x,base+h*.43,z,.12+h*.012,h*.86,.12+h*.012);
           for(const k of q.leaves)for(let j=0;j<(near?3:2);j++)leafCards.push({x:x+k.x,y:base+k.y,z:z+k.z,w:k.w,h:k.height,angle:k.angle+j*Math.PI/2,tilt:j===2?Math.PI/3:0});
           continue;
         }
""",1)
a='const cover=W.groundCover(L,c.i,c.j,st.world.seed+st.world.zone);'
assert s.count(a)==1
s=s.replace(a,"""const cover=expedition?window.WorldMapScenery.cover(st.world.mapJourney.map,c.i,c.j,st.world.mapJourney.seed):W.groundCover(L,c.i,c.j,st.world.seed+st.world.zone);""",1)
a='const y=S.sample(L,q.x,q.z),m=q.shade===0?materials.grass:q.shade===1?materials.leafDark:materials.leafLight;'
assert s.count(a)==1
s=s.replace(a,'const y=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,q.x,q.z):S.sample(L,q.x,q.z),m=q.shade===0?materials.grass:q.shade===1?materials.leafDark:materials.leafLight;',1)
a='group.userData.nfGroundCover=cover.length;batchStatic(group);'
assert s.count(a)==1
s=s.replace(a,a+"""
       if(leafCards.length){
         if(!materials.nfWildernessLeaves){
           const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');let seed=319;
           const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
           for(let k=0;k<620;k++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*53;ctx.fillStyle=['#34492d','#526737','#70824b','#415632','#82905b'][Math.floor(rnd()*5)];ctx.save();ctx.translate(64+Math.cos(a)*r,64+Math.sin(a)*r);ctx.rotate(a+rnd());ctx.beginPath();ctx.ellipse(0,0,1.7+rnd()*3.4,.8+rnd()*2.1,0,0,Math.PI*2);ctx.fill();ctx.restore();}
           const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
           materials.nfWildernessLeaves=new T.MeshStandardMaterial({map:tex,alphaTest:.35,side:T.DoubleSide,roughness:1});
         }
         const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),materials.nfWildernessLeaves,leafCards.length),d=new T.Object3D();
         for(const [i,q] of leafCards.entries()){d.position.set(q.x,q.y,q.z);d.rotation.set(q.tilt,q.angle,0);d.scale.set(q.w,q.h,1);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);}
         mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);
         group.userData.nfLeafCards=leafCards.length;
       }
""",1)
p.write_text(s)
p=r/'map-scenery.js'
s=p.read_text()
a='const api={generate,theme,road,collision,elevation,surface};'
assert s.count(a)==1
s=s.replace(a,'''function cover(map,i,j,seed){
 const q=generate(map,i,j,seed),key=seedFor(map,seed),out=[];
 const density=q.theme==='farm'?40:q.theme==='forest'||q.theme==='grove'?32:22;
 for(let k=0;k<density;k++){
  const u=W.hash(i*53+k,j*7,key+12),v=W.hash(i*11,j*37+k,key+15),x=i*SIZE+.5+u*(SIZE-1),z=j*SIZE+.5+v*(SIZE-1);
  if(!inside(x,z,1)||road(x,z)<2.25||q.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5))continue;
  const n=W.hash(i+k,j-k,key+19),kind=q.theme==='snow'||n>.88?'stone':n>.72?'brush':'grass';
  const height=kind==='stone'?.08+n*.11:kind==='brush'?.22+n*.18:.10+n*.19;
  out.push({x,z,kind,height,width:height*(kind==='stone'?1.8:1.3),rotation:u*Math.PI*2,shade:Math.floor(v*3)});
 }
 return out;
}
const api={generate,theme,road,collision,elevation,surface,cover};''',1)
p.write_text(s)
with Path('project/tests/worlds-map-scenery.test.cjs').open('a') as out:
 out.write("""
test('wilderness ground cover is repeatable, bounded and clear of roads',()=>{
 const a=M.cover(2,8,8,42);
 assert(a.length>0&&a.length<=40);assert.deepEqual(a,M.cover(2,8,8,42));
 for(const p of a)assert(M.road(p.x,p.z)>=2.25);
});
""")


# Distinct geographic art direction for each of the three maps.
# Decorative ground features stay below ankle height and never change saved collision footprints.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a="const base=palettes[kind]||palettes.forest,blend=.90+.10*Math.sin(x*.12+z*.09)+.06*Math.cos(z*.23-x*.14);"
assert s.count(a)==1
s=s.replace(a,"""const source=palettes[kind]||palettes.forest;
 const region=map===1?[.66,.71,.68]:map===2?[.73,.66,.42]:[.38,.54,.31];
 const base=source.map((v,i)=>v*.38+region[i]*.62);
 const blend=.90+.10*Math.sin(x*.12+z*.09)+.06*Math.cos(z*.23-x*.14);""",1)
a='const pathColor=materials.nfExpeditionRoad;'
assert s.count(a)==1
s=s.replace(a,"""const mapId=st.world.mapJourney.map;
 const roadMaterials=materials.nfExpeditionRoadVariants??=[
   materials.nfExpeditionRoad,
   materials.nfExpeditionRoad.clone(),
   materials.nfExpeditionRoad.clone()
 ];
 roadMaterials[0].color.setHex(0xa5a49d);roadMaterials[1].color.setHex(0xbbb5aa);roadMaterials[2].color.setHex(0xb69a72);
 const pathColor=roadMaterials[mapId];""",1)
# Add parallel worn tracks in the road material without a second texture.
a='roadUV.push(x/3,z/3);'
assert s.count(a)==1
# Keep UV mapping stable; new surfaces go on top in narrow strips.
a='const ribbon=(vertical,axis)=>{'
assert s.count(a)==1
s=s.replace(a,"const ribbon=(vertical,axis,offset=0,halfWidth=1.6,material=pathColor,lift=.045)=>{axis+=offset;",1)
a='const x=vertical?axis+side*1.6:x0+t,z=vertical?z0+t:axis+side*1.6;'
assert s.count(a)==1
s=s.replace(a,'const x=vertical?axis+side*halfWidth:x0+t,z=vertical?z0+t:axis+side*halfWidth;',1)
a='v.push(x,groundHeight(x,z)+.045,z);'
assert s.count(a)==1
s=s.replace(a,'v.push(x,groundHeight(x,z)+lift,z);',1)
a='const m=new T.Mesh(r,pathColor);'
assert s.count(a)==1
s=s.replace(a,'const m=new T.Mesh(r,material);',1)
a='if(mapArt.road(vertical?edge:123.5,vertical?123.5:edge)<.001&&edge===start)ribbon(vertical,edge);'
assert s.count(a)==1
s=s.replace(a,"""if(mapArt.road(vertical?edge:123.5,vertical?123.5:edge)<.001&&edge===start){
   ribbon(vertical,edge);
   if(mapId!==0){
     const rut=materials.nfExpeditionRut??=new T.MeshStandardMaterial({color:0x605c50,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
     for(const offset of [-.82,.82])ribbon(vertical,edge,offset,.17,rut,.058);
   }
 }""",1)
# Near farming areas receive patches of ploughed soil, stubble rows, and low stone
# fragments; the northern map gets weathered rock patches and pale grass.
a='const leafCards=[];'
assert s.count(a)==1
s=s.replace(a,"""if(expedition){
 const id=st.world.mapJourney.map,seed=st.world.mapJourney.seed,art=window.WorldMapScenery;
 const originX=c.i*W.SIZE,originZ=c.j*W.SIZE;
 const pieces=art.generate(id,c.i,c.j,seed);
 const free=(x,z)=>art.road(x,z)>3.5&&!pieces.buildings.some(b=>Math.abs(x-b.x)<b.w/2+1&&Math.abs(z-b.z)<b.d/2+1)&&!pieces.trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<1.2);
 const height=(x,z)=>art.surface(id,seed,x,z);
 if(id===2){
   const soil=materials.nfFarmFurrow??=new T.MeshStandardMaterial({color:0x62513b,roughness:1});
   const stubble=materials.nfFarmStubble??=new T.MeshStandardMaterial({color:0x9c9856,roughness:1});
   // Broken rows follow the actual terrain rather than floating across slopes.
   for(let j=0;j<8;j++)for(let k=0;k<6;k++){
    const x=originX+3+j*2.3,z=originZ+3+k*3.25;
    if(!free(x,z))continue;
    box(group,soil,x,height(x,z)+.018,z,.30,.035,2.15);
    if((j+k)%3===0)box(group,stubble,x,height(x,z)+.045,z,.12,.08,.55);
   }
 }else if(id===1){
   const stone=materials.nfNorthernStone??=new T.MeshStandardMaterial({color:0x888e88,roughness:1});
   for(let k=0;k<18;k++){
     const u=W.hash(c.i*29+k,c.j,seed+761),v=W.hash(c.i,c.j*31+k,seed+765),x=originX+1+u*22,z=originZ+1+v*22;
     if(!free(x,z))continue;
     const r=.17+u*.29;
     shape(group,sphereGeo,stone,x,height(x,z)+.04,z,r,.12+v*.09,r*.75,u*6.28);
   }
 }
}
const leafCards=[];""",1)
p.write_text(s)


# Architectural variety for real streamed wilderness structures, with stable footprints.
p=r/'map-scenery.js'
s=p.read_text()
a="const style=kind==='village'?'Roadside home':kind==='farm'?'Abandoned farmhouse':'Wilderness shelter';"
assert s.count(a)==1
s=s.replace(a,"""const variant=Math.floor(h(i,j,95)*3);
    const styles=map===0?['Forest cabin','Abandoned cottage','Roadside workshop']:map===1?['Stone lodge','Mountain shelter','Ranger outpost']:['Farmhouse','Equipment shed','Rural storehouse'];
    const style=styles[variant];""",1)
a="kind:'home',name:style,theme:kind,remote:true,door:"
assert s.count(a)==1
s=s.replace(a,"kind:'home',name:style,theme:kind,artMap:map,artVariant:variant,remote:true,door:",1)
a='const api={generate,theme,road,collision,elevation,surface,cover};'
assert s.count(a)==1
s=s.replace(a,'''function architecture(b){
 const map=b.artMap,variant=b.artVariant;
 if(!Number.isInteger(map)||map<0||map>2||!Number.isInteger(variant)||variant<0||variant>2)return null;
 const styles=[
  [{wall:0x806b50,roof:0x514c40,form:'gable'},{wall:0xb4ad99,roof:0x65504b,form:'hip'},{wall:0x7d8179,roof:0x555d59,form:'shed'}],
  [{wall:0x96968d,roof:0x5a6062,form:'gable'},{wall:0x85867f,roof:0x4a5356,form:'shed'},{wall:0xa7a99b,roof:0x555d65,form:'hip'}],
  [{wall:0xc0b299,roof:0x746454,form:'hip'},{wall:0x9b7665,roof:0x636c6b,form:'shed'},{wall:0x8e8171,roof:0x65564a,form:'gable'}]
 ];
 return {...styles[map][variant],map,variant};
}
const api={generate,theme,road,collision,elevation,surface,cover,architecture};''',1)
p.write_text(s)
p=r/'scenery.js'
s=p.read_text()
a="function roofProfile(b,genre){const t=b.theme||'',f=buildingFinish(b,genre,t);"
assert s.count(a)==1
s=s.replace(a,a+"if(genre==='apocalypse'&&['gable','hip','shed','flat'].includes(b.artRoof))return b.artRoof;",1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='makeHouse(g,b,materials,false,st.world.genre);group.add(g);'
assert s.count(a)==1
s=s.replace(a,"""const profile=window.WorldMapScenery.architecture(b);
           if(profile){
             const key=profile.map+':'+profile.variant;
             const cache=materials.nfRuralBuildings??=new Map();
             let m=cache.get(key);
             if(!m){
               const wall=materials.wall.clone(),roof=materials.roof.clone();
               wall.color.setHex(profile.wall);roof.color.setHex(profile.roof);
               wall.roughness=.94;roof.roughness=.91;
               if(profile.map===1&&materials.stone.map)wall.map=materials.stone.map;
               else if(profile.variant===1&&materials.nfSurfaceArt?.plaster)wall.map=materials.nfSurfaceArt.plaster;
               wall.needsUpdate=true;roof.needsUpdate=true;
               m={...materials,wall,roof};cache.set(key,m);
             }
             makeHouse(g,{...b,artRoof:profile.form},m,false,st.world.genre);
             // Trim remains attached to the building, not in the walkable paths.
             const {x,z,w,d,h}=b;
             for(const side of [-1,1]){
               box(g,materials.stone,x+side*(w/2-.035),.14,z,.13,.28,d);
               box(g,materials.trim,x+side*(w/2-.035),h-.11,z,.10,.13,d+.06);
               for(const end of [-1,1]){
                 box(g,materials.timber,x+side*(w/2-.045),h*.48,z+end*(d/2-.045),.12,h*.96,.12);
               }
               const xx=x+side*(w/2+.008),zz=z-d*.17,wy=Math.min(1.55,h*.55);
               box(g,materials.dark,xx,wy,zz,.04,.75,.83);
               box(g,materials.glass,xx+side*.025,wy,zz,.025,.61,.69);
               box(g,materials.trim,xx+side*.044,wy-.39,zz,.12,.075,.94);
               box(g,materials.trim,xx+side*.044,wy,zz,.04,.65,.055);
               if(profile.variant!==0){
                 box(g,materials.timber,xx+side*.067,wy+.10,zz,.055,.115,.94);
                 box(g,materials.timber,xx+side*.067,wy-.17,zz,.055,.115,.94);
               }
             }
             if(profile.form==='gable')box(g,materials.trim,x,h+1.10,z,.11,.085,d+.39);
             if(profile.form==='shed'){
               box(g,materials.metal,x+w/2+.015,h+.035,z,.095,.095,d+.31);
             }
             g.userData.nfArchitecture=key;
           }else makeHouse(g,b,materials,false,st.world.genre);
           group.add(g);""",1)
p.write_text(s)
with Path('project/tests/worlds-map-scenery.test.cjs').open('a') as out:
 out.write("""
test('wilderness architecture has nine authored material and roof combinations',()=>{
 const profiles=[];
 for(let map=0;map<3;map++)for(let variant=0;variant<3;variant++){
   const p=M.architecture({artMap:map,artVariant:variant});
   assert(Number.isInteger(p.wall)&&Number.isInteger(p.roof));
   assert(['gable','hip','shed'].includes(p.form));profiles.push(JSON.stringify(p));
 }
 assert.equal(new Set(profiles).size,9);assert.equal(M.architecture({}),null);
 const found=new Set();
 for(let i=8;i<22;i++)for(let j=8;j<22;j++)for(const b of M.generate(2,i,j,42).buildings){assert(M.architecture(b));found.add(b.artVariant);}
 assert(found.size>=2);
});
""")


# Environmental storytelling: deterministic roadside debris, weathered driveways,
# and details attached to existing furniture and building surfaces.
p=r/'map-scenery.js'
s=p.read_text()
a='const api={generate,theme,road,collision,elevation,surface,cover,architecture};'
assert s.count(a)==1
s=s.replace(a,'''function roadside(map,i,j,seed){
 const q=generate(map,i,j,seed),key=seedFor(map,seed),out=[];
 for(let k=0;k<24;k++){
   const u=W.hash(i*41+k,j,key+771),v=W.hash(i,j*47+k,key+773);
   const x=i*SIZE+.3+u*(SIZE-.6),z=j*SIZE+.3+v*(SIZE-.6),dist=road(x,z);
   if(!inside(x,z,1)||dist<1.8||dist>5.5||q.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.8&&Math.abs(z-b.z)<b.d/2+.8)||q.trees.some(t=>Math.hypot(x-t[0],z-t[1])<.65))continue;
   const n=W.hash(i+k,j-k,key+779);
   out.push({x,z,angle:u*6.283185,kind:n<.36?'paper':n<.60?'brick':n<.80?'board':'gravel',size:.10+n*.25});
 }
 return out;
}
const api={generate,theme,road,collision,elevation,surface,cover,architecture,roadside};''',1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='const leafCards=[];'
assert s.count(a)==1
s=s.replace(a,"""if(expedition){
 const id=st.world.mapJourney.map,seed=st.world.mapJourney.seed,art=window.WorldMapScenery;
 const debris=art.roadside(id,c.i,c.j,seed);
 const shades=materials.nfDebris??={
  paper:new T.MeshStandardMaterial({color:0xbdb9a4,roughness:1}),
  brick:new T.MeshStandardMaterial({color:0x855c4c,roughness:1}),
  board:new T.MeshStandardMaterial({color:0x6c604e,roughness:1}),
  gravel:new T.MeshStandardMaterial({color:0x73756f,roughness:1})
 };
 for(const q of debris){
  const y=art.surface(id,seed,q.x,q.z);
  if(q.kind==='gravel')shape(group,sphereGeo,shades.gravel,q.x,y+.035,q.z,q.size*.7,.065,q.size*.5,q.angle);
  else if(q.kind==='board')shape(group,boxGeo,shades.board,q.x,y+.036,q.z,q.size*1.7,.045,.095,q.angle);
  else if(q.kind==='brick')shape(group,boxGeo,shades.brick,q.x,y+.042,q.z,q.size,.07,q.size*.45,q.angle);
  else shape(group,boxGeo,shades.paper,q.x,y+.028,q.z,q.size,.018,q.size*.68,q.angle);
 }
 group.userData.nfRoadsideDebris=debris.length;
}
const leafCards=[];""",1)
# Add shallow front steps, foundation trim, and weathered porch surfaces to actual
# rural structures; no new solid collision volumes in doorways.
a='g.userData.nfArchitecture=key;'
assert s.count(a)==1
s=s.replace(a,"""const front=z+d/2;
 const concrete=materials.nfPorchConcrete??=new T.MeshStandardMaterial({color:0x969285,roughness:1});
 box(g,concrete,x,.045,front+.24,1.15,.09,.48);
 box(g,materials.stone,x,.025,front+.59,1.02,.05,.23);
 box(g,materials.trim,x,1.99,front+.06,1.00,.095,.10);
 for(const side of [-1,1]){
   box(g,materials.trim,x+side*.49,.99,front+.055,.075,1.98,.10);
   const xx=x+side*(w/2-.16);
   box(g,materials.metal,xx,h*.48,front+.035,.075,h*.96,.065);
 }
 if(profile.variant===1){
   box(g,materials.dark,x-w*.28,h-.37,front+.035,.42,.22,.04);
   for(let k=0;k<4;k++)box(g,materials.trim,x-w*.28,h-.45+k*.055,front+.06,.37,.018,.025);
 }
 g.userData.nfArchitecture=key;""",1)
a='status.extendedSites=[...cells.values()].reduce((n,q)=>n+(q.userData.nfExtendedSites||0),0);'
assert s.count(a)==1
s=s.replace(a,a+"status.roadsideDebris=[...cells.values()].reduce((n,q)=>n+(q.userData.nfRoadsideDebris||0),0);",1)
p.write_text(s)

# Interior art detail is attached to existing walls and existing storage furniture.
p=r/'scenery.js'
s=p.read_text()
a='const api={apocalypseRoofline,apocalypseStreet,apocalypseInterior,apocalypseFacade,roofProfile,roofPanels,'
assert s.count(a)==1
s=s.replace(a,'''function roomDetails(b,genre){
 if(genre!=='apocalypse'||!b||b.depths||b.w<2.5||b.d<2.5||b.h<1.8)return [];
 const out=[],{x,z,w,d,h}=b,back=z-d/2+.18;
 const add=(mat,x,y,z,w,h,d)=>out.push({shape:'box',mat,x,y,z,w,h,d});
 // Worn wall panels, exposed window casings, switches and shallow decorative shelving.
 for(const side of [-1,1]){
   const xx=x+side*w*.24;
   add('trim',xx,.91,back+.04,.79,.085,.15);
   for(const offset of [-.30,.30])add('timber',xx+offset,1.32,back+.035,.065,.77,.07);
   add('trim',xx,1.72,back+.04,.76,.07,.095);
   add('dark',x+side*(w/2-.11),.31,z+d*.16,.025,.085,.09);
 }
 if(b.kind==='home'){
   const xx=x+w*.40;
   add('timber',xx,1.48,back+.085,.35,.065,.17);
   add('cloth',xx-.09,1.59,back+.075,.08,.16,.09);
   add('dark',xx+.07,1.57,back+.075,.07,.12,.08);
   add('trim',xx+.14,1.56,back+.075,.045,.10,.07);
 }else{
   const xx=x-w*.38;
   add('metal',xx,1.64,back+.09,.35,.065,.19);
   add('dark',xx,1.77,back+.08,.24,.19,.12);
   add('trim',xx,1.77,back+.145,.18,.06,.02);
 }
 return out;
}
'''+a.replace('apocalypseRoofline,','roomDetails,apocalypseRoofline,'),1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='const decor=open?[...window.WorldScenery.interiorTrim(open,state.world.genre),...window.WorldScenery.apocalypseInterior(open,state.world.genre)]:[];'
assert s.count(a)==1
s=s.replace(a,a.replace('apocalypseInterior(open,state.world.genre)]','apocalypseInterior(open,state.world.genre),...window.WorldScenery.roomDetails(open,state.world.genre)]'),1)
a='world.userData.nfCabinet=true;'
assert s.count(a)==1
s=s.replace(a,"""// Raised cabinet frame and chipped corners on the existing cabinet silhouette.
 for(const side of [-1,1]){
   box(world,materials.trim,q.x+q.w*.55,q.y+side*(q.h*.5-.04),q.z,.027,.032,q.d-.08);
   box(world,materials.timber,q.x+q.w*.55,q.y,q.z+side*(q.d*.5-.04),.027,q.h-.09,.034);
 }
"""+a,1)
p.write_text(s)
with Path('project/tests/worlds-map-scenery.test.cjs').open('a') as out:
 out.write("""
test('roadside dressing remains deterministic, bounded and outside road lanes',()=>{
 let total=0;
 for(let i=8;i<17;i++)for(let j=8;j<17;j++){
  const q=M.roadside(0,i,j,42);assert(q.length<=24);assert.deepEqual(q,M.roadside(0,i,j,42));
  for(const p of q){assert(M.road(p.x,p.z)>=1.8&&M.road(p.x,p.z)<=5.5);total++;}
 }
 assert(total>0);
});
""")


# Abandoned vehicles in the wilderness. Their visible meshes and collision
# footprints share deterministic generation; keep the road lane open.
p=r/'map-scenery.js'
s=p.read_text()
a='const api={generate,theme,road,collision,elevation,surface,cover,architecture,roadside};'
assert s.count(a)==1
s=s.replace(a,'''function wrecks(map,i,j,seed){
 const q=generate(map,i,j,seed),key=seedFor(map,seed);
 if(W.hash(i,j,key+801)<.72)return [];
 const out=[],x0=i*SIZE,z0=j*SIZE;
 for(let k=0;k<8;k++){
  const u=W.hash(i*17+k,j,key+802),v=W.hash(i,j*19+k,key+803);
  const x=x0+3+u*(SIZE-6),z=z0+3+v*(SIZE-6),dist=road(x,z);
  if(!inside(x,z,4)||dist<4.2||dist>8||q.buildings.some(b=>Math.abs(x-b.x)<b.w/2+2.1&&Math.abs(z-b.z)<b.d/2+2.1)||q.trees.some(t=>Math.hypot(x-t[0],z-t[1])<2.2))continue;
  const vertical=Math.abs(x-Math.round(x/192)*192)<Math.abs(z-Math.round(z/192)*192);
  const yaw=vertical?0:Math.PI/2;
  out.push({x,z,yaw,w:vertical?1.65:3.15,d:vertical?3.15:1.65,type:map===2?'truck':'car',color:[0x5b686a,0x817b66,0x795b50][map]});
  break;
 }
 return out;
}
const api={generate,theme,road,collision,elevation,surface,cover,architecture,roadside,wrecks};''',1)
a='for(const q of c.buildings)if(q.x+q.w/2>=i*SIZE'
assert s.count(a)==1
s=s.replace(a,"for(const v of wrecks(m,a,b,seed))if(v.x+v.w/2>=i*SIZE&&v.x-v.w/2<=(i+1)*SIZE&&v.z+v.d/2>=j*SIZE&&v.z-v.d/2<=(j+1)*SIZE)result.push(v);\n   "+a,1)
p.write_text(s)
# Recover saved expedition positions if newly generated scenery obstructs them.
p=r/'map-journey.js'
s=p.read_text()
a='let collision=M.collision(state.map,state.seed,64);'
assert s.count(a)==1
s=s.replace(a,a+"""
 const start=current(state);
 if(collision.blocked(start,.35)){
   const safe=arrival(state.map,state.seed,start);
   if(safe)state.positions[state.map]=safe;
 }
""",1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='group.userData.nfRoadsideDebris=debris.length;'
assert s.count(a)==1
s=s.replace(a,a+"""
 const wrecks=art.wrecks(id,c.i,c.j,seed);
 const palette=materials.nfWreckMaterials??=new Map();
 for(const v of wrecks){
   const wreck=new T.Group();wreck.position.set(v.x,art.surface(id,seed,v.x,v.z),v.z);wreck.rotation.y=v.yaw;
   let paint=palette.get(v.color);
   if(!paint){paint=new T.MeshStandardMaterial({color:v.color,roughness:.99,metalness:.08,side:T.DoubleSide});palette.set(v.color,paint);}
   const rust=materials.nfWreckRust??=new T.MeshStandardMaterial({color:0x694a38,roughness:1});
   const rubber=materials.nfWreckRubber??=new T.MeshStandardMaterial({color:0x292b28,roughness:1});
   const glass=materials.nfWreckGlass??=new T.MeshStandardMaterial({color:0x394b4c,roughness:.85,side:T.DoubleSide});
   const profile=window.WorldScenery.vehicleProfile(v.type);
   const loft=(sections,cab)=>{
     const vertices=[[],[]],geo=new T.BufferGeometry();
     for(const face of window.WorldScenery.loftRings(sections)){
       const out=vertices[cab&&['side','end'].includes(face.panel)?1:0];
       for(const k of (face.vertices.length===4?[0,2,1,0,3,2]:[0,2,1]))out.push(...face.vertices[k]);
     }
     geo.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));geo.computeVertexNormals();
     geo.addGroup(0,vertices[0].length/3,0);geo.addGroup(vertices[0].length/3,vertices[1].length/3,1);
     const mesh=new T.Mesh(geo,[paint,glass]);mesh.castShadow=mesh.receiveShadow=true;wreck.add(mesh);
   };
   loft(profile.body,false);loft(profile.cabin,true);
   for(const side of [-1,1]){
     for(const z of [-.99,1]){
       const wheel=new T.Mesh(new T.CylinderGeometry(.30,.30,.20,12),rubber);
       wheel.rotation.z=Math.PI/2;wheel.position.set(side*.71,.27,z);wreck.add(wheel);
     }
     box(wreck,rust,side*.73,.58,-.43,.035,.20,.58);
     box(wreck,materials.dark,side*.73,.54,.65,.035,.16,.31);
   }
   box(wreck,rust,0,.49,1.49,1.32,.12,.11);
   box(wreck,materials.dark,0,.48,-1.49,1.31,.13,.10);
   box(wreck,materials.trim,.46,.68,-1.48,.20,.095,.065);
   box(wreck,rust,-.30,.81,1.07,.39,.015,.27);
   wreck.userData.nfWreck=true;group.add(wreck);
 }
 group.userData.nfWrecks=wrecks.length;
""",1)
a="status.roadsideDebris=[...cells.values()].reduce((n,q)=>n+(q.userData.nfRoadsideDebris||0),0);"
assert s.count(a)==1
s=s.replace(a,a+"status.abandonedVehicles=[...cells.values()].reduce((n,q)=>n+(q.userData.nfWrecks||0),0);",1)
# Refine the actual existing cloth-topped furniture by detecting its mesh bounds.
# No new furniture footprint is introduced or moved.
a='const decor=open?[...window.WorldScenery.interiorTrim(open,state.world.genre),...window.WorldScenery.apocalypseInterior(open,state.world.genre),...window.WorldScenery.roomDetails(open,state.world.genre)]:[];'
assert s.count(a)==1
s=s.replace(a,"""if(open&&state.world.genre==='apocalypse'&&!open.depths){
 const b=open,props=[];
 world.updateMatrixWorld(true);
 world.traverse(o=>{
   if(!o.isMesh||o.material!==materials.cloth)return;
   const bound=new T.Box3().setFromObject(o),size=bound.getSize(new T.Vector3()),center=bound.getCenter(new T.Vector3());
   if(size.x<.45||size.z<.45||size.y>.45||center.y<.22||center.y>1.1||Math.abs(center.x-b.x)>b.w/2-.05||Math.abs(center.z-b.z)>b.d/2-.05)return;
   props.push({center,size,top:bound.max.y});
 });
 const fabric=materials.nfFurnitureFabric??=new T.MeshStandardMaterial({color:0x8d8b7b,roughness:1});
 const seam=materials.nfFurnitureSeam??=new T.MeshStandardMaterial({color:0x6f6c60,roughness:1});
 for(const q of props.slice(0,6)){
   const {x,z}=q.center,w=q.size.x,d=q.size.z;
   for(const side of [-1,1]){
     box(world,seam,x+side*(w*.5-.035),q.top+.008,z,.025,.015,d-.06);
     box(world,seam,x,q.top+.008,z+side*(d*.5-.035),w-.06,.015,.025);
   }
   if(d>w*1.20){
     box(world,fabric,x,q.top+.035,z-d*.30,w*.70,.07,d*.23);
     box(world,materials.trim,x,q.top+.028,z+d*.18,w*.87,.055,d*.46);
     for(let k=0;k<3;k++)box(world,seam,x,q.top+.057,z+d*(.03+k*.12),w*.82,.01,.018);
   }else{
     box(world,fabric,x,q.top+.035,z,w*.72,.07,d*.68);
   }
 }
 world.userData.nfFurnitureDetails=props.length;
}
"""+a,1)
p.write_text(s)
with Path('project/tests/worlds-map-scenery.test.cjs').open('a') as out:
 out.write("""
test('abandoned vehicles have matching collision and leave the road clear',()=>{
 const c=M.collision(2,42,16);let count=0;
 for(let i=8;i<33;i++)for(let j=8;j<33;j++)for(const v of M.wrecks(2,i,j,42)){
  assert(M.road(v.x,v.z)>=4.2);assert(c.blocked({x:v.x,z:v.z}));
  assert.deepEqual(M.wrecks(2,i,j,42),M.wrecks(2,i,j,42));count++;
 }
 assert(count>0);
});
""")


# Weather graphics: bounded camera-local precipitation, wet surfaces, and weather-specific fog.
# All particles are visual only and use one draw call per active precipitation type.
p=r/'atmosphere.js'
s=p.read_text()
a='const api={lighting,indirect,water,shadowProfile,reflectionBudget};'
assert s.count(a)==1
s=s.replace(a,'''function precipitation(weather,preset,load=1,indoors=false){
 const snow=weather==='Snow',storm=weather==='Storm',rain=weather==='Rain'||storm;
 const budget=preset==='low'?72:preset==='balanced'?132:preset==='high'?200:256;
 const scale=Math.max(.35,Math.min(1,Number.isFinite(load)?load:1));
 if(indoors||!snow&&!rain)return {kind:'none',count:0,speed:0,wind:0,opacity:0,wet:0};
 return {kind:snow?'snow':'rain',count:Math.max(24,Math.floor(budget*scale*(storm?1:snow?.60:.78))),speed:snow?1.5:storm?15:11,wind:snow?.7:storm?4:1.7,opacity:snow?.68:storm?.43:.32,wet:rain?(storm?.85:.58):0};
}
const api={lighting,indirect,water,shadowProfile,reflectionBudget,precipitation};''',1)
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='function resetWorld(state,L,open){'
assert s.count(a)==1
s=s.replace(a,'''function updateWeatherArt(st,open,n,preset,load){
 const weather=window.Simulation.init(st.world).weather;
 const profile=window.WorldAtmosphere.precipitation(weather,preset,load,!!open);
 let fx=scene.userData.nfPrecipitation;
 if(!fx&&profile.count){
   const count=256, rainGeo=new T.BufferGeometry(),snowGeo=new T.BufferGeometry();
   const rainPositions=new Float32Array(count*6),snowPositions=new Float32Array(count*3);
   rainGeo.setAttribute('position',new T.BufferAttribute(rainPositions,3).setUsage(T.DynamicDrawUsage));
   snowGeo.setAttribute('position',new T.BufferAttribute(snowPositions,3).setUsage(T.DynamicDrawUsage));
   const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xb9c9d3,transparent:true,opacity:.32,depthWrite:false}));
   const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xf1f3ed,size:.065,transparent:true,opacity:.68,depthWrite:false,sizeAttenuation:true}));
   rain.frustumCulled=snow.frustumCulled=false;
   rain.visible=snow.visible=false;scene.add(rain,snow);
   const seeds=Array.from({length:count},(_,i)=>[window.WorldChunks.hash(i,1,812),window.WorldChunks.hash(i,2,813),window.WorldChunks.hash(i,3,814)]);
   fx={rain,snow,rainPositions,snowPositions,seeds};scene.userData.nfPrecipitation=fx;
 }
 if(fx){
   fx.rain.visible=profile.kind==='rain';fx.snow.visible=profile.kind==='snow';
   const snow=profile.kind==='snow',obj=snow?fx.snow:fx.rain,arr=snow?fx.snowPositions:fx.rainPositions;
   if(profile.count){
     const time=(n*.001)%3600,span=26,height=14;
     const mod=(x,m)=>((x%m)+m)%m;
     for(let i=0;i<profile.count;i++){
       const q=fx.seeds[i],x=mod(q[0]*span+time*profile.wind,span)-span/2,z=mod(q[1]*span+time*profile.wind*.22,span)-span/2,y=mod(q[2]*height-time*profile.speed,height);
       if(snow){arr[i*3]=x+Math.sin(time*2+q[2]*6)*.16;arr[i*3+1]=y;arr[i*3+2]=z;}
       else{const j=i*6;arr[j]=x;arr[j+1]=y;arr[j+2]=z;arr[j+3]=x-profile.wind*.04;arr[j+4]=y+.38;arr[j+5]=z-profile.wind*.009;}
     }
     obj.position.set(st.x,-.05,st.z);obj.geometry.attributes.position.needsUpdate=true;obj.geometry.setDrawRange(0,profile.count*(snow?1:2));obj.material.opacity=profile.opacity;
   }
 }
 // Update existing materials only on weather changes; restore their original roughness in dry weather.
 for(const m of [materials.road,materials.roadEW,materials.roof,...(materials.nfExpeditionRoadVariants||[])]){
   if(!m?.isMeshStandardMaterial)continue;
   m.userData.nfDryRoughness??=m.roughness;
   const wet=profile.wet;
   m.roughness=m.userData.nfDryRoughness*(1-wet*.42);
 }
 status.precipitation={kind:profile.kind,count:profile.count,wet:profile.wet};
}
'''+a,1)
a='const gt=renderer.userDataNFTime??=(window.WorldDiagnostics.gpuTimer(renderer.getContext()));'
assert s.count(a)==1
s=s.replace(a,"updateWeatherArt(st,open,n,window.NFOptions?.graphics()?.preset||'balanced',loadFactor);"+a,1)
p.write_text(s)
Path('project/tests/worlds-weather-art.test.cjs').write_text("""const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../android/app/src/main/assets/atmosphere.js');
test('weather particles use bounded quality budgets and disappear indoors',()=>{
 for(const p of ['low','balanced','high','ultra'])for(const w of ['Rain','Storm','Snow','Fog','Clear']){
  const a=A.precipitation(w,p,1),b=A.precipitation(w,p,.4);
  assert(a.count<=256&&b.count<=a.count);assert(A.precipitation(w,p,1,true).count===0);
  if(w==='Fog'||w==='Clear')assert(a.count===0);
  if(w==='Rain'||w==='Storm')assert(a.wet>0);
 }
 assert(A.precipitation('Snow','high').speed<A.precipitation('Rain','high').speed);
});
""")


# More substantial settlements along the deterministic road network.
# Preserve prior building IDs and footprints; additional buildings use distinct IDs.
p=r/'map-scenery.js'
s=p.read_text()
a="const count=kind==='forest'||kind==='grove'?15:kind==='farm'?5:8;"
assert s.count(a)==1
s=s.replace(a,"""// Every fourth road junction hosts a compact settlement, not a uniform grid of houses.
 const rx=Math.round(cx/192)*192,rz=Math.round(cz/192)*192;
 const junction=W.hash(Math.round(rx/192),Math.round(rz/192),key+911);
 const settlement=(junction>.60||rx===192&&rz===192)&&Math.abs(cx-rx)<=36&&Math.abs(cz-rz)<=36;
 if(settlement&&inside(cx,cz,9)&&Math.max(Math.abs(cx),Math.abs(cz))>96){
   const offsets=[[-6,0],[6,0],[0,-6],[0,6]];
   for(let k=0;k<offsets.length;k++){
     if(h(i,j,920+k)<.34)continue;
     const x=cx+offsets[k][0],z=cz+offsets[k][1],w=3.6+h(i,j,930+k)*1.5,d=3.7+h(i,j,940+k)*1.8;
     if(!inside(x,z,7)||road(x,z)<Math.max(w,d)/2+3.0||buildings.some(b=>Math.abs(x-b.x)<(w+b.w)/2+1.65&&Math.abs(z-b.z)<(d+b.d)/2+1.65))continue;
     const variant=(k+map)%3;
     const names=map===0?['Cabin','General store','Workshop']:map===1?['Ranger lodge','Stone storehouse','Mountain workshop']:['Farmhouse','Equipment shed','Grain store'];
     buildings.push({id:'map'+map+'_'+i+'_'+j+'_s'+k,x,z,w,d,h:2.55+h(i,j,950+k)*.8,kind:'home',name:names[variant],theme:kind,artMap:map,artVariant:variant,remote:true,door:{x,z:z+d/2+.65}});
     if(buildings.length>=3)break;
   }
 }
 const count=settlement?5:kind==='forest'||kind==='grove'?15:kind==='farm'?5:8;""",1)
p.write_text(s)
# Generate high-resolution, offline siding and stone textures once, and reuse
# them across the nine existing architecture profiles.
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
a='wall.roughness=.94;roof.roughness=.91;'
assert s.count(a)==1
s=s.replace(a,a+"""
 if(!materials.nfRuralSurfaceTextures){
   const create=(type)=>{
     const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
     let state=type==='stone'?721:519;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
     ctx.fillStyle=type==='stone'?'#92918a':'#b0a798';ctx.fillRect(0,0,256,256);
     if(type==='stone'){
       for(let j=0;j<8;j++)for(let k=-1;k<6;k++){
         const x=k*52+(j%2)*26,y=j*32,v=Math.floor(124+rnd()*48);
         ctx.fillStyle='rgb('+v+','+(v-3)+','+(v-7)+')';ctx.fillRect(x+1,y+1,50,30);
         ctx.fillStyle='rgba(255,255,255,.13)';ctx.fillRect(x+2,y+2,47,1);
         ctx.fillStyle='rgba(26,24,20,.24)';ctx.fillRect(x+2,y+29,47,1);
       }
     }else{
       for(let y=0;y<256;y+=16){
         const v=Math.floor(155+rnd()*38);
         ctx.fillStyle='rgb('+v+','+(v-5)+','+(v-12)+')';ctx.fillRect(0,y,256,15);
         ctx.fillStyle='#524b4166';ctx.fillRect(0,y+14,256,2);
         ctx.fillStyle='#ffffff24';ctx.fillRect(0,y+1,256,1);
       }
       for(let k=0;k<180;k++){ctx.fillStyle='#493f3224';ctx.fillRect(rnd()*256,rnd()*256,3+rnd()*27,.55);}
     }
     for(let k=0;k<900;k++){
       ctx.fillStyle=rnd()<.5?'#26231e16':'#ffffff15';ctx.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);
     }
     const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(2,2);texture.anisotropy=2;return texture;
   };
   materials.nfRuralSurfaceTextures={siding:create('siding'),stone:create('stone')};
 }
""",1)
a="if(profile.map===1&&materials.stone.map)wall.map=materials.stone.map;\n               else if(profile.variant===1&&materials.nfSurfaceArt?.plaster)wall.map=materials.nfSurfaceArt.plaster;"
assert s.count(a)==1
s=s.replace(a,"""if(profile.map===1)wall.map=materials.nfRuralSurfaceTextures.stone;
               else if(profile.variant===1&&materials.nfSurfaceArt?.plaster)wall.map=materials.nfSurfaceArt.plaster;
               else wall.map=materials.nfRuralSurfaceTextures.siding;
               if(wall.map){wall.bumpMap=wall.map;wall.bumpScale=.025;}""",1)
p.write_text(s)
with Path('project/tests/worlds-map-scenery.test.cjs').open('a') as out:
 out.write("""
test('settlements contain denser non-overlapping buildings and preserve clear roads',()=>{
 let dense=0;const ids=new Set(),c=M.collision(0,42,16);
 for(let i=6;i<=9;i++)for(let j=6;j<=9;j++){
  const q=M.generate(0,i,j,42);if(q.buildings.length>=2)dense++;
  for(const b of q.buildings){
   assert(!ids.has(b.id));ids.add(b.id);assert(c.blocked({x:b.x,z:b.z}));
   assert(M.road(b.x,b.z)>Math.max(b.w,b.d)/2+2.5);
   for(const other of q.buildings.filter(x=>x!==b))
    assert(Math.abs(b.x-other.x)>=(b.w+other.w)/2||Math.abs(b.z-other.z)>=(b.d+other.d)/2);
  }
 }
 assert(dense>0);
});
""")


# Gameplay: persistent wilderness scavenging and location-aware expedition minimap.
(r / 'expedition-content.js').write_text("(function(root){'use strict';\nconst node=typeof module!=='undefined',W=node?require('./world-chunks.js'):root.WorldChunks,M=node?require('./map-scenery.js'):root.WorldMapScenery,E=node?require('./map-expedition.js'):root.WorldExpedition,C=node?require('./catalog.js'):root.Catalog;\nconst LIMIT=16000,REACH=2.4,cache=new WeakMap();\nconst siteKey=/^(?:b:map[0-2]_-?\\d+_-?\\d+(?:_s[0-3])?|w:[0-2]:-?\\d+:-?\\d+)$/;\nfunction valid(s){\n const a=s?.world?.expeditionLoot;if(a===undefined)return true;\n if(!a||Array.isArray(a)||a.version!==1||!Number.isInteger(a.seed)||a.seed!==(s.world.seed|0)||!a.claimed||Array.isArray(a.claimed)||typeof a.claimed!=='object')return false;\n const keys=Object.keys(a.claimed);return keys.length<=LIMIT&&keys.every(k=>siteKey.test(k)&&a.claimed[k]===1);\n}\nfunction record(s){\n if(!valid(s))return null;\n return s.world.expeditionLoot??={version:1,seed:s.world.seed|0,claimed:{}};\n}\n// The scan cache is keyed by map, seed, chunk and radius. It is not part of saves.\nfunction sites(s,range=36){\n if(!E.active(s)||!Number.isFinite(range)||range<0)return [];\n const q=s.world.mapJourney,i=Math.floor(s.x/W.SIZE),j=Math.floor(s.z/W.SIZE),r=3,key=[q.map,q.seed,i,j,r].join(':');\n let entry=cache.get(s);\n if(!entry||entry.key!==key){\n  const list=[];\n  for(let x=i-r;x<=i+r;x++)for(let z=j-r;z<=j+r;z++){\n   const cell=M.generate(q.map,x,z,q.seed);\n   for(const b of cell.buildings)list.push({id:'b:'+b.id,kind:'building',name:b.name,x:b.x,z:b.z,w:b.w,d:b.d,door:b.door,cell:[x,z]});\n   for(const v of M.wrecks(q.map,x,z,q.seed))list.push({id:'w:'+q.map+':'+x+':'+z,kind:'wreck',name:'Abandoned '+v.type,x:v.x,z:v.z,w:v.w,d:v.d,cell:[x,z]});\n  }\n  entry={key,list};cache.set(s,entry);\n }\n const claimed=s.world.expeditionLoot?.claimed||{};\n return entry.list.map(v=>{\n  // House searches happen at the doorway; wrecks can be approached on any side.\n  const at=v.door||{x:Math.max(v.x-v.w/2,Math.min(v.x+v.w/2,s.x)),z:Math.max(v.z-v.d/2,Math.min(v.z+v.d/2,s.z))};\n  return {...v,at,distance:Math.hypot(s.x-at.x,s.z-at.z),searched:Object.hasOwn(claimed,v.id)};\n }).filter(v=>v.distance<=Math.min(range,64)).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));\n}\nfunction near(s){return sites(s,REACH)[0]||null;}\nfunction supplies(q,v){\n const [i,j]=v.cell,seed=q.seed^Math.imul(q.map+1,15731)^Math.imul(v.id.length+1,8191);\n const n=v.id.split('').reduce((a,b)=>(a*33+b.charCodeAt(0))|0,17);\n const type=v.kind==='wreck'?0:/workshop|shed|equipment/i.test(v.name)?1:/store/i.test(v.name)?2:3;\n const tables=[\n  [['iron',1],['cloth',1],['wire',1],['toolkit',1],['water',1]],\n  [['iron',2],['wood',1],['wire',1],['cloth',1],['toolkit',1]],\n  [['food',2],['water',2],['ration',1],['bandage',1],['seed',1]],\n  [['food',1],['water',1],['cloth',2],['bandage',1],['ration',1]]\n ];\n const table=tables[type],roll=W.hash(i,j,seed^n),a=Math.min(3,Math.floor(roll*4)),b=(a+1+Math.floor(W.hash(i+5,j-6,seed^n)*2))%4;\n const loot=[table[a],table[b]];if(W.hash(i-11,j+7,seed^n)>.88)loot.push(table[4]);\n return loot;\n}\nfunction scavenge(s,id){\n if(!E.active(s)||s.dead||!valid(s)||!s.inventory)return {ok:false,text:'Cannot search this location.'};\n const v=sites(s,REACH).find(q=>q.id===id);\n if(!v)return {ok:false,text:'Get closer to the entrance or vehicle.'};\n if(v.searched)return {ok:false,text:'Already searched. Nothing remains here.'};\n const old=s.world.expeditionLoot;\n if(old&&Object.keys(old.claimed).length>=LIMIT)return {ok:false,text:'Expedition record is full; your previous searches are preserved.'};\n const loot=supplies(s.world.mapJourney,v),next={...s.inventory};\n // Stage the entire grant in a detached inventory; no partial rewards on a failed grant.\n const tmp={...s,inventory:next};\n if(!loot.every(([k,n])=>C.grant(tmp,k,n)))return {ok:false,text:'Could not store these supplies.'};\n const a=record(s);if(!a)return {ok:false,text:'Invalid expedition record.'};\n Object.assign(s.inventory,next);a.claimed[v.id]=1;\n return {ok:true,site:v.id,loot:loot.map(([id,count])=>({id,count})),text:'Recovered '+loot.map(([k,n])=>n+' × '+C.items[k].name).join(', ')+'.'};\n}\nconst api={valid,sites,near,scavenge,REACH,LIMIT};if(node)module.exports=api;else root.WorldExpeditionContent=api;\n})(globalThis);\n")
(r / 'expedition-content-ui.js').write_text("'use strict';(()=>{\n const A=window.WorldExpeditionContent,E=window.WorldExpedition,interact=$('gather'),mini=$('minimap');\n if(!A||!E||!interact||!mini)return;\n const previous=interact.onclick,previousSearch=$('search')?.onclick;\n interact.onclick=function(...args){\n  if(!E.active(s))return previous?.apply(this,args);\n  if(paused||s.dead)return;\n  const site=A.near(s);\n  if(!site){toast('Approach an abandoned building entrance or wreck to search.');return;}\n  const result=A.scavenge(s,site.id);toast(result.text);\n  if(result.ok){Expansion.log(s.world,result.text);persist();}\n };\n if($('search'))$('search').onclick=function(...args){\n  if(!E.active(s))return previousSearch?.apply(this,args);\n  if(paused||s.dead)return;\n  const target=A.sites(s,64).find(q=>!q.searched);\n  toast(target?target.name+' · '+Math.round(target.distance)+' m away':'No unsearched sites nearby. Follow the roads.');\n };\n const hint=document.createElement('div');hint.id='nf-expedition-hint';hint.hidden=true;document.body.append(hint);\n let last=0,lastMap=null;\n const old=updateHUD;\n updateHUD=function(now){\n  const prev=lastHUD;old(now);\n  if(!E.active(s)||paused||s.dead){hint.hidden=true;lastMap=null;return;}\n  // Draw last, so no town marker remains on the wilderness map.\n  const map=s.world.mapJourney.map;if(lastMap===map&&prev===lastHUD&&now-last<125)return;last=now;lastMap=map;\n  const ctx=mini.getContext('2d'),w=mini.width,h=mini.height,cx=w/2,cz=h/2,range=32,scale=Math.min(w,h)/(range*2);\n  ctx.clearRect(0,0,w,h);ctx.fillStyle='#26382f';ctx.fillRect(0,0,w,h);\n  const q=(x,z)=>[cx+(x-s.x)*scale,cz+(z-s.z)*scale];\n  ctx.strokeStyle='#859184';ctx.lineWidth=5.7*scale;ctx.beginPath();\n  for(let x=Math.ceil((s.x-range)/192)*192;x<=s.x+range;x+=192){const u=q(x,s.z)[0];ctx.moveTo(u,0);ctx.lineTo(u,h);}\n  for(let z=Math.ceil((s.z-range)/192)*192;z<=s.z+range;z+=192){const v=q(s.x,z)[1];ctx.moveTo(0,v);ctx.lineTo(w,v);}\n  ctx.stroke();\n  for(const site of A.sites(s,range*1.45)){\n   const [x,z]=q(site.x,site.z);ctx.fillStyle=site.searched?'#737b73':site.kind==='wreck'?'#c3a06a':'#e7dabb';\n   if(site.kind==='building')ctx.fillRect(x-site.w*scale/2,z-site.d*scale/2,site.w*scale,site.d*scale);\n   else{ctx.fillRect(x-2,z-2,4,4);}\n  }\n  ctx.save();ctx.translate(cx,cz);ctx.rotate(Math.atan2(facing.x,-facing.z));ctx.fillStyle='#b9eab1';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(0,2);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();\n  ctx.fillStyle='#d8e4d6';ctx.font='9px system-ui';ctx.textAlign='center';ctx.fillText('N',cx,10);\n  const site=A.near(s),next=A.sites(s,40).find(q=>!q.searched);\n  hint.hidden=!site&&!next;\n  if(site)hint.textContent=site.searched?site.name+' · Searched':'Interact · Search '+site.name;\n  else if(next)hint.textContent=next.name+' · '+Math.round(next.distance)+' m';\n };\n})();\n")
Path('project/tests/expedition-content.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst E=require('../android/app/src/main/assets/map-expedition.js'),A=require('../android/app/src/main/assets/expedition-content.js'),M=require('../android/app/src/main/assets/map-scenery.js');\nconst fresh=()=>({x:4,z:-3,inventory:{},world:{genre:'apocalypse',sandbox:true,zone:2,seed:42}});\nfunction site(s,map=0){\n assert(E.begin(s,map));\n // Visit real generated sites around a populated crossroad, using safe approach coordinates.\n for(let i=6;i<=10;i++)for(let j=6;j<=10;j++){\n  const b=M.generate(map,i,j,s.world.mapJourney.seed).buildings[0];\n  if(b){Object.assign(s,b.door);s.world.mapJourney.positions[map]={...b.door};const a=A.near(s);if(a&&!a.searched)return a;}\n }\n throw Error('No generated building at fixture');\n}\ntest('real sites yield permanent supplies once, including after serialization',()=>{\n const s=fresh(),a=site(s);assert(A.valid(s));\n const r=A.scavenge(s,a.id);assert(r.ok);assert(r.loot.length>=2);const before={...s.inventory};\n assert(!A.scavenge(s,a.id).ok);assert.deepEqual(s.inventory,before);\n const loaded=JSON.parse(JSON.stringify(s));assert(A.valid(loaded));assert(A.near(loaded)?.searched);assert(!A.scavenge(loaded,a.id).ok);\n loaded.x+=10;assert(!A.scavenge(loaded,a.id).ok);assert.deepEqual(loaded.inventory,before);\n});\ntest('map identity, inactive and dead safeguards, no partial reward on invalid inventory',()=>{\n const s=fresh();assert.equal(A.sites(s).length,0);\n const a=site(s,0);s.dead=true;assert(!A.scavenge(s,a.id).ok);s.dead=false;\n const before={...s.inventory};for(const k of ['food','water','cloth','bandage','ration','seed','wood','iron','wire','toolkit'])s.inventory[k]=Number.MAX_SAFE_INTEGER;\n assert(!A.scavenge(s,a.id).ok);assert.equal(s.world.expeditionLoot,undefined);s.inventory=before;\n assert(A.scavenge(s,a.id).ok);const b=site(s,1);assert.notEqual(b.id,a.id);assert(A.scavenge(s,b.id).ok);assert(A.valid(s));\n assert.equal(Object.keys(s.world.expeditionLoot.claimed).length,2);\n});\ntest('rejects corrupt or tampered records and different seed, remains backward compatible',()=>{\n const s=fresh();assert(A.valid(s));s.world.expeditionLoot={version:1,seed:42,claimed:{'invalid':1}};assert(!A.valid(s));assert(!A.scavenge(s,'invalid').ok);\n s.world.expeditionLoot={version:1,seed:43,claimed:{}};assert(!A.valid(s));\n});\n")
from pathlib import Path
r=Path('project/android/app/src/main/assets')
# Append integration to the reconstructed application, not the legacy game.
p=r/'index.html'
edit(p,'<script src="map-expedition.js"></script>','<script src="map-expedition.js"></script><script src="expedition-content.js"></script>')
edit(p,'</body>','<script src="expedition-content-ui.js"></script></body>')
edit(p,'</style>','''
#nf-expedition-hint{position:fixed;z-index:14;bottom:18px;left:50%;transform:translateX(-50%);max-width:min(56vw,420px);padding:8px 12px;background:#17231eea;border:1px solid #b5c6ac77;border-radius:8px;font:600 12px system-ui;color:#e6eddf;text-align:center;pointer-events:none;box-shadow:0 2px 10px #0005}
#nf-expedition-hint[hidden],body.nf-modal-open #nf-expedition-hint{display:none!important}
#zoomIn,#zoomOut{font-family:system-ui,sans-serif;font-size:19px!important}
</style>''')
p=r/'expansion.js'
a="if(root.WorldExpedition&&!root.WorldExpedition.valid(x))throw Error('Invalid wilderness checkpoint.');"
edit(p,a,a+"if(root.WorldExpeditionContent&&!root.WorldExpeditionContent.valid(x))throw Error('Invalid wilderness search history.');")
# Replace misleading "walking-only" note and provide a short functional guide.
p=r/'map-expedition-ui.js'
edit(p,'Experimental walking exploration. Your town checkpoint is preserved. Vehicles and new wilderness interiors are not yet supported.','Follow roads and search abandoned buildings and wrecks for supplies. Your town checkpoint and searched sites persist. Wilderness vehicles and enterable interiors are not available yet.')
# Fix projection direction: the legacy zoom controls reduce the factor when zooming in.
# A closer normal gameplay framing exposes more detail without increasing the pixel budget.
p=Path('project/tools/visual-runtime.mjs')
edit(p,'const halfHeight=(open?6.4:10.8)/zoom;','const halfHeight=(open?5.9:8.3)*zoom;')
# Use a single mesh of weathered paint strips per road tile, not dozens of draw calls.
p=r/'map-scenery.js'
a='const api={generate,theme,road,collision,elevation,surface,cover,architecture,roadside,wrecks};'
edit(p,a,'''function roadPaint(map,i,j,seed){
 if(map!==0||!Number.isInteger(i)||!Number.isInteger(j))return [];
 const out=[],ox=i*SIZE,oz=j*SIZE;
 for(const vertical of [true,false]){
   const axis=vertical?ox:oz,start=vertical?oz:ox;
   if(Math.abs(axis-Math.round(axis/192)*192)>.001)continue;
   for(let k=0;k<SIZE;k+=4){
     const t=start+k+2;
     if(Math.abs(t-Math.round(t/192)*192)<4.5)continue;
     const worn=W.hash(i*13+k,j+(vertical?4:19),seed+169);
     if(worn>.12)out.push({x:vertical?axis:t,z:vertical?t:axis,vertical,halfWidth:.038,length:1.45+worn*.25,tone:'center',wear:worn});
     for(const side of [-1,1])if(worn>.28)out.push({x:vertical?axis+side*1.37:t,z:vertical?t:axis+side*1.37,vertical,halfWidth:.032,length:3.65,tone:'edge',wear:worn});
   }
 }
 return out;
}
const api={generate,theme,road,collision,elevation,surface,cover,architecture,roadside,wrecks,roadPaint};''')
p=Path('project/tools/visual-runtime.mjs')
edit(p,'roadMaterials[0].color.setHex(0xa5a49d);','roadMaterials[0].color.setHex(0x898b85);')
a='const pathColor=roadMaterials[mapId];'
edit(p,a,a+'''
 const markings=mapArt.roadPaint(mapId,c.i,c.j,st.world.mapJourney.seed);
 if(markings.length){
   const pos=[],colors=[],indices=[];
   for(const q of markings){
     const index=pos.length/3,shade=q.tone==='center'?[.73,.65,.38]:[.68,.70,.62];
     for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
       const x=q.x+(q.vertical?u*q.halfWidth:v*q.length/2),z=q.z+(q.vertical?v*q.length/2:u*q.halfWidth);
       pos.push(x,groundHeight(x,z)+.068,z);
       colors.push(...shade.map(t=>t*(.62+q.wear*.25)));
     }
     indices.push(index,index+2,index+1,index+1,index+2,index+3);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
   const paint=materials.nfWildernessPaint??=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});
   const mesh=new T.Mesh(g,paint);mesh.receiveShadow=true;group.add(mesh);group.userData.nfRoadPaint=markings.length;
 }
''')
a='status.abandonedVehicles=[...cells.values()].reduce((n,q)=>n+(q.userData.nfWrecks||0),0);'
edit(p,a,a+'status.wildernessRoadPaint=[...cells.values()].reduce((n,q)=>n+(q.userData.nfRoadPaint||0),0);')
# Zoom symbols use universally supported ASCII; labels and original controls remain unchanged.
p=r/'expedition-content-ui.js'
edit(p," const A=window.WorldExpeditionContent"," const zin=$('zoomIn'),zout=$('zoomOut');if(zin)zin.textContent='+';if(zout)zout.textContent='−';\n const A=window.WorldExpeditionContent")
with Path('project/tests/worlds-map-scenery.test.cjs').open('a') as out:
 out.write("""
test('weathered road paint follows asphalt lanes, never crosses the intersection',()=>{
 let count=0;
 for(let i=7;i<=10;i++)for(let j=7;j<=10;j++){
  const list=M.roadPaint(0,i,j,42);assert.deepEqual(list,M.roadPaint(0,i,j,42));assert(list.length<=36);
  for(const q of list){assert(M.road(q.x,q.z)<=1.4);const t=q.vertical?q.z:q.x;assert(Math.abs(t-Math.round(t/192)*192)>4);count++;}
  assert.equal(M.roadPaint(1,i,j,42).length,0);
 }
 assert(count>0);
});
""")


# Three original biomes and permanent, typed service landmarks with dedicated loot.
(r / 'map-scenery.js').write_text("(function(root){'use strict';\nconst node=typeof module!=='undefined',W=node?require('./world-chunks.js'):root.WorldChunks,S=node?require('./sparse-map.js'):root.WorldSparseMap;\nconst SIZE=W.SIZE,H=W.DESIGN_HALF;\nconst themes=[['forest','farm','village','hill'],['dunes','mesa','scrubland','oasis'],['downtown','industrial','residential','commercial']];\nconst biomes=['Countryside','Desert','City'];\nconst roadPeriod=map=>map===1?288:map===2?96:192;\nconst roadWidth=map=>map===2?2.8:map===1?1.45:1.6;\nconst biome=map=>biomes[map]||biomes[0];\nfunction seedFor(map,seed){return (Math.imul(map+1,0x1f123bb5)^(seed|0))|0;}\nfunction theme(map,i,j,seed){const a=themes[map]||themes[0],v=W.hash(Math.floor(i/8),Math.floor(j/8),seedFor(map,seed));return a[Math.floor(v*a.length)];}\nfunction road(x,z,map=0){const period=roadPeriod(map);const d=t=>Math.abs(t-Math.round(t/period)*period);return Math.min(d(x),d(z));}\nfunction inside(x,z,pad=0){return Math.abs(x)+pad<=H&&Math.abs(z)+pad<=H;}\n// Hand-placed service landmarks are rare, recognizable, and stable across every seed.\n// The two restricted compounds are the only generated government bases.\nconst landmarkDefs=[\n [[8,8,'gas','Pine County fuel stop',7,6,3.2],[7,8,'mail','County post office',6.8,6,3],[8,7,'hospital','Rural medical clinic',7.5,6.8,3.5],[9,8,'store','Feed and supply store',8,7,3.6]],\n [[12,12,'gas','Sunline gas station',8,6,3.2],[11,12,'hospital','Desert medical clinic',8,7,3.5],[12,11,'mail','Desert mail center',7,6,3.2],[13,12,'military','Desert government outpost',11,11,4.6]],\n [[8,8,'hospital','Central hospital',12,12,8.8],[9,8,'mall','Consumer shopping mall',13,11,5.2],[8,9,'mail','City mail distribution center',11,9,4.8],[7,8,'gas','Metro gas station',8,7,3.4],[7,7,'store','City supermarket',11,10,4.2],[9,7,'fire','Fire and rescue station',10,9,4.8],[10,8,'industrial','Industrial distribution depot',12,11,6.2],[23,23,'military','Government logistics base',12,12,5.5]]\n];\nfunction landmarks(map){return (landmarkDefs[map]||[]).map(([i,j,kind,name,w,d,h])=>{const x=i*SIZE+SIZE/2,z=j*SIZE+SIZE/2;return {id:'map'+map+'_'+i+'_'+j+'_l0',x,z,w,d,h,kind,name,landmark:true,artMap:map,artVariant:Math.floor(w)%3,remote:true,door:{x,z:z+d/2+.65},i,j};});}\nfunction generate(map,i,j,seed=0){\n if(!Number.isInteger(map)||map<0||map>2||!Number.isInteger(i)||!Number.isInteger(j))return {theme:'forest',buildings:[],trees:[]};\n const key=seedFor(map,seed),kind=theme(map,i,j,seed),buildings=[],trees=[];\n const x0=i*SIZE,z0=j*SIZE;\n const h=(a,b,k)=>W.hash(a,b,key+k);\n // Small roadside sites and isolated structures, deterministic across visits.\n const cx=x0+SIZE/2,cz=z0+SIZE/2;\n const landmark=landmarks(map).find(b=>b.i===i&&b.j===j);\n if(landmark)buildings.push({...landmark,theme:kind});\n const place=(x,z,w,d,height,variant,k,name,type='home')=>{\n   if(!inside(x,z,Math.max(w,d)/2+2)||road(x,z,map)<Math.max(w,d)/2+roadWidth(map)+1.15||buildings.some(b=>Math.abs(x-b.x)<(w+b.w)/2+1.45&&Math.abs(z-b.z)<(d+b.d)/2+1.45))return false;\n   buildings.push({id:'map'+map+'_'+i+'_'+j+(k<0?'':'_s'+k),x,z,w,d,h:height,kind:type,name,theme:kind,artMap:map,artVariant:variant,remote:true,door:{x,z:z+d/2+.65}});\n   return true;\n };\n if(map===2&&!landmark){\n   // Downtown and industrial blocks contain larger, differently shaped buildings;\n   // residential and commercial blocks use smaller shops and apartment buildings.\n   const types=kind==='industrial'?['Warehouse','Loading depot','Machine shop']:kind==='commercial'?['Retail store','Corner pharmacy','Office building']:kind==='downtown'?['Apartment tower','Office building','Market hall']:['Townhouse','Apartment block','Neighborhood shop'];\n   const slots=[[-5.5,-5.5],[5.5,-5.5],[-5.5,5.5],[5.5,5.5]];\n   const populated=kind==='downtown'||kind==='industrial'?.94:.78;\n   for(let k=0;k<4;k++){\n    if(h(i,j,104+k)>populated)continue;\n    const variant=Math.floor(h(i,j,110+k)*3),w=5.4+h(i,j,120+k)*3.0,d=5.2+h(i,j,130+k)*3.2;\n    const height=kind==='industrial'?4.3+h(i,j,140+k)*1.7:kind==='downtown'?5.8+h(i,j,140+k)*5.2:3.3+h(i,j,140+k)*4.1;\n    place(cx+slots[k][0],cz+slots[k][1],w,d,height,variant,k,types[variant],kind==='industrial'?'industrial':types[variant].includes('pharmacy')?'hospital':types[variant].includes('store')||types[variant].includes('shop')?'store':'home');\n   }\n }else if(map===1&&!landmark){\n   const variant=Math.floor(h(i,j,95)*3),names=['Adobe dwelling','Desert roadside shop','Sandstone workshop'];\n   if(Math.max(Math.abs(cx),Math.abs(cz))>60&&h(i,j,91)>(road(cx,cz,map)<30?.62:.93))place(cx,cz,4.1+h(i,j,92)*3,4+h(i,j,93)*2.3,2.6+h(i,j,94)*1.4,variant,-1,names[variant],variant===1?'store':variant===2?'industrial':'home');\n }\n if(map===0&&!landmark){\n if(inside(cx,cz,8)&&Math.max(Math.abs(cx),Math.abs(cz))>60&&h(i,j,91)>(road(cx,cz,map)<25?.72:.94)){\n   const w=4+h(i,j,92)*2,d=3.8+h(i,j,93)*2;\n   if(road(cx,cz,map)>Math.max(w,d)/2+2.5){\n    const variant=Math.floor(h(i,j,95)*3);\n    const styles=map===0?['Forest cabin','Abandoned cottage','Roadside workshop']:map===1?['Stone lodge','Mountain shelter','Ranger outpost']:['Farmhouse','Equipment shed','Rural storehouse'];\n    const style=styles[variant];\n    buildings.push({id:'map'+map+'_'+i+'_'+j,x:cx,z:cz,w,d,h:2.6+h(i,j,94)*.7,kind:'home',name:style,theme:kind,artMap:map,artVariant:variant,remote:true,door:{x:cx,z:cz+d/2+.65}});\n   }\n }\n // Every fourth road junction hosts a compact settlement, not a uniform grid of houses.\n const rx=Math.round(cx/192)*192,rz=Math.round(cz/192)*192;\n const junction=W.hash(Math.round(rx/192),Math.round(rz/192),key+911);\n const settlement=(junction>.60||rx===192&&rz===192)&&Math.abs(cx-rx)<=36&&Math.abs(cz-rz)<=36;\n if(settlement&&inside(cx,cz,9)&&Math.max(Math.abs(cx),Math.abs(cz))>96){\n   const offsets=[[-6,0],[6,0],[0,-6],[0,6]];\n   for(let k=0;k<offsets.length;k++){\n     if(h(i,j,920+k)<.34)continue;\n     const x=cx+offsets[k][0],z=cz+offsets[k][1],w=3.6+h(i,j,930+k)*1.5,d=3.7+h(i,j,940+k)*1.8;\n     if(!inside(x,z,7)||road(x,z,map)<Math.max(w,d)/2+3.0||buildings.some(b=>Math.abs(x-b.x)<(w+b.w)/2+1.65&&Math.abs(z-b.z)<(d+b.d)/2+1.65))continue;\n     const variant=(k+map)%3;\n     const names=map===0?['Cabin','General store','Workshop']:map===1?['Ranger lodge','Stone storehouse','Mountain workshop']:['Farmhouse','Equipment shed','Grain store'];\n     buildings.push({id:'map'+map+'_'+i+'_'+j+'_s'+k,x,z,w,d,h:2.55+h(i,j,950+k)*.8,kind:'home',name:names[variant],theme:kind,artMap:map,artVariant:variant,remote:true,door:{x,z:z+d/2+.65}});\n     if(buildings.length>=3)break;\n   }\n }\n  }\n const count=map===1?(kind==='oasis'?6:kind==='dunes'?2:4):map===2?(kind==='residential'?4:2):kind==='forest'||kind==='grove'?15:kind==='farm'?5:8;\n for(let k=0;k<count;k++){\n  const u=h(i*31+k,j,17),v=h(i,j*37+k,29),x=x0+1+u*(SIZE-2),z=z0+1+v*(SIZE-2);\n  if(!inside(x,z,1)||road(x,z,map)<3.4||buildings.some(b=>Math.abs(x-b.x)<b.w/2+1.4&&Math.abs(z-b.z)<b.d/2+1.4)||trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<2.2))continue;\n  trees.push([x,z,map===1?1.15+h(i+k,j-k,43)*1.7:map===2?2.5+h(i+k,j-k,43)*1.5:2.7+h(i+k,j-k,43)*2.8,u*Math.PI*2]);\n }\n return {theme:kind,buildings,trees};\n}\nfunction collision(map,seed=0,maxCells=96){\n return S.create(map,(m,i,j)=>{\n  const result=[];\n  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){\n   const c=generate(m,a,b,seed);\n   for(const v of wrecks(m,a,b,seed))if(v.x+v.w/2>=i*SIZE&&v.x-v.w/2<=(i+1)*SIZE&&v.z+v.d/2>=j*SIZE&&v.z-v.d/2<=(j+1)*SIZE)result.push(v);\n   for(const q of c.buildings)if(q.x+q.w/2>=i*SIZE&&q.x-q.w/2<=(i+1)*SIZE&&q.z+q.d/2>=j*SIZE&&q.z-q.d/2<=(j+1)*SIZE)result.push(q);\n   for(const [x,z,height] of c.trees){const w=.24+height*.025;if(x+w/2>=i*SIZE&&x-w/2<=(i+1)*SIZE&&z+w/2>=j*SIZE&&z-w/2<=(j+1)*SIZE)result.push({x,z,w,d:w});}\n  }\n  return result;\n },maxCells);\n}\nfunction elevation(map,seed,x,z){\n if(![x,z].every(Number.isFinite))return 0;\n const n=seedFor(map,seed),phase=(n>>>0)/4294967296*Math.PI*2;\n const a=map===1?1.55:map===2?.15:.95;\n const rolling=a*(.54*Math.sin(x*.037+phase)*Math.cos(z*.031-phase)+.30*Math.sin(x*.092+z*.071+phase)+.16*Math.cos(z*.153-x*.122));\n const blend=Math.min(1,Math.max(0,(road(x,z,map)-roadWidth(map))/6));\n return -.008+rolling*(.25+.75*blend);\n}\n// Match the triangulated ground surface at the base two-unit grid.\nfunction surface(map,seed,x,z){\n const a=Math.floor(x/2)*2,b=Math.floor(z/2)*2,u=(x-a)/2,v=(z-b)/2;\n const h00=elevation(map,seed,a,b),h10=elevation(map,seed,a+2,b),h01=elevation(map,seed,a,b+2),h11=elevation(map,seed,a+2,b+2);\n return u+v<=1?h00+(h10-h00)*u+(h01-h00)*v:h11+(h01-h11)*(1-u)+(h10-h11)*(1-v);\n}\nfunction cover(map,i,j,seed){\n const q=generate(map,i,j,seed),key=seedFor(map,seed),out=[];\n const density=map===1?14:map===2?12:q.theme==='farm'?40:q.theme==='forest'||q.theme==='grove'?32:22;\n for(let k=0;k<density;k++){\n  const u=W.hash(i*53+k,j*7,key+12),v=W.hash(i*11,j*37+k,key+15),x=i*SIZE+.5+u*(SIZE-1),z=j*SIZE+.5+v*(SIZE-1);\n  if(!inside(x,z,1)||road(x,z,map)<Math.max(2.25,roadWidth(map)+.35)||q.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5))continue;\n  const n=W.hash(i+k,j-k,key+19),kind=map===1?(n>.45?'stone':'brush'):map===2?(n>.42?'stone':'grass'):n>.88?'stone':n>.72?'brush':'grass';\n  const height=kind==='stone'?.08+n*.11:kind==='brush'?.22+n*.18:.10+n*.19;\n  out.push({x,z,kind,height,width:height*(kind==='stone'?1.8:1.3),rotation:u*Math.PI*2,shade:Math.floor(v*3)});\n }\n return out;\n}\nfunction architecture(b){\n const map=b.artMap,variant=b.artVariant;\n if(!Number.isInteger(map)||map<0||map>2||!Number.isInteger(variant)||variant<0||variant>2)return null;\n const styles=[\n  [{wall:0x806b50,roof:0x514c40,form:'gable'},{wall:0xb4ad99,roof:0x65504b,form:'hip'},{wall:0x7d8179,roof:0x555d59,form:'shed'}],\n  [{wall:0xcd9c6b,roof:0xa36f48,form:'flat'},{wall:0xe1bf91,roof:0xaf895c,form:'flat'},{wall:0xb87f54,roof:0x9b7555,form:'shed'}],\n  [{wall:0x8f9695,roof:0x4c5355,form:'flat'},{wall:0xb18f79,roof:0x575753,form:'flat'},{wall:0x7d8a8a,roof:0x4e5d61,form:'shed'}]\n ];\n const id=String(b.id||map+':'+variant),n=[...id].reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))|0,121);\n const palette=Math.abs(n%5),fin=(n>>>8)%4;\n return {...styles[map][variant],map,variant,palette,fin,windowRows:Math.max(1,Math.min(5,Math.floor((b.h||3)/2.3))),windowColumns:2+((n>>>3)%3),detail:(n>>>10)%7,facadeKey:id};\n}\nfunction roadside(map,i,j,seed){\n const q=generate(map,i,j,seed),key=seedFor(map,seed),out=[];\n for(let k=0;k<24;k++){\n   const u=W.hash(i*41+k,j,key+771),v=W.hash(i,j*47+k,key+773);\n   const x=i*SIZE+.3+u*(SIZE-.6),z=j*SIZE+.3+v*(SIZE-.6),dist=road(x,z,map);\n   if(!inside(x,z,1)||dist<Math.max(1.8,roadWidth(map)+.15)||dist>5.5||q.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.8&&Math.abs(z-b.z)<b.d/2+.8)||q.trees.some(t=>Math.hypot(x-t[0],z-t[1])<.65))continue;\n   const n=W.hash(i+k,j-k,key+779);\n   out.push({x,z,angle:u*6.283185,kind:n<.36?'paper':n<.60?'brick':n<.80?'board':'gravel',size:.10+n*.25});\n }\n return out;\n}\nfunction wrecks(map,i,j,seed){\n const q=generate(map,i,j,seed),key=seedFor(map,seed);\n if(W.hash(i,j,key+801)<.72)return [];\n const out=[],x0=i*SIZE,z0=j*SIZE;\n for(let k=0;k<8;k++){\n  const u=W.hash(i*17+k,j,key+802),v=W.hash(i,j*19+k,key+803);\n  const x=x0+3+u*(SIZE-6),z=z0+3+v*(SIZE-6),dist=road(x,z,map);\n  if(!inside(x,z,4)||dist<4.2||dist>8||q.buildings.some(b=>Math.abs(x-b.x)<b.w/2+2.1&&Math.abs(z-b.z)<b.d/2+2.1)||q.trees.some(t=>Math.hypot(x-t[0],z-t[1])<2.2))continue;\n  const period=roadPeriod(map),vertical=Math.abs(x-Math.round(x/period)*period)<Math.abs(z-Math.round(z/period)*period);\n  const yaw=vertical?0:Math.PI/2;\n  out.push({x,z,yaw,w:vertical?1.65:3.15,d:vertical?3.15:1.65,type:map===2?'truck':'car',color:[0x5b686a,0x817b66,0x795b50][map]});\n  break;\n }\n return out;\n}\nfunction roadPaint(map,i,j,seed){\n if(map===1||!Number.isInteger(i)||!Number.isInteger(j))return [];\n const out=[],ox=i*SIZE,oz=j*SIZE,period=roadPeriod(map),edge=roadWidth(map)-.22;\n for(const vertical of [true,false]){\n   const axis=vertical?ox:oz,start=vertical?oz:ox;\n   if(Math.abs(axis-Math.round(axis/period)*period)>.001)continue;\n   for(let k=0;k<SIZE;k+=4){\n     const t=start+k+2;\n     if(Math.abs(t-Math.round(t/period)*period)<4.5)continue;\n     const worn=W.hash(i*13+k,j+(vertical?4:19),seed+169);\n     if(worn>.12)out.push({x:vertical?axis:t,z:vertical?t:axis,vertical,halfWidth:.038,length:1.45+worn*.25,tone:'center',wear:worn});\n     for(const side of [-1,1])if(worn>.28)out.push({x:vertical?axis+side*edge:t,z:vertical?t:axis+side*edge,vertical,halfWidth:.032,length:3.65,tone:'edge',wear:worn});\n   }\n }\n return out;\n}\nconst api={generate,theme,road,collision,elevation,surface,cover,architecture,roadside,wrecks,roadPaint,biome,roadPeriod,roadWidth,landmarks};if(node)module.exports=api;else root.WorldMapScenery=api;\n})(globalThis);\n")
(r / 'expedition-content.js').write_text("(function(root){'use strict';\nconst node=typeof module!=='undefined',W=node?require('./world-chunks.js'):root.WorldChunks,M=node?require('./map-scenery.js'):root.WorldMapScenery,E=node?require('./map-expedition.js'):root.WorldExpedition,C=node?require('./catalog.js'):root.Catalog;\nconst LIMIT=16000,REACH=2.4,cache=new WeakMap();\nconst siteKey=/^(?:b:map[0-2]_-?\\d+_-?\\d+(?:_s[0-3]|_l0)?|w:[0-2]:-?\\d+:-?\\d+)$/;\nfunction valid(s){\n const a=s?.world?.expeditionLoot;if(a===undefined)return true;\n if(!a||Array.isArray(a)||a.version!==1||!Number.isInteger(a.seed)||a.seed!==(s.world.seed|0)||!a.claimed||Array.isArray(a.claimed)||typeof a.claimed!=='object')return false;\n const keys=Object.keys(a.claimed);return keys.length<=LIMIT&&keys.every(k=>siteKey.test(k)&&a.claimed[k]===1);\n}\nfunction record(s){\n if(!valid(s))return null;\n return s.world.expeditionLoot??={version:1,seed:s.world.seed|0,claimed:{}};\n}\n// The scan cache is keyed by map, seed, chunk and radius. It is not part of saves.\nfunction sites(s,range=36){\n if(!E.active(s)||!Number.isFinite(range)||range<0)return [];\n const q=s.world.mapJourney,i=Math.floor(s.x/W.SIZE),j=Math.floor(s.z/W.SIZE),r=3,key=[q.map,q.seed,i,j,r].join(':');\n let entry=cache.get(s);\n if(!entry||entry.key!==key){\n  const list=[];\n  for(let x=i-r;x<=i+r;x++)for(let z=j-r;z<=j+r;z++){\n   const cell=M.generate(q.map,x,z,q.seed);\n   for(const b of cell.buildings)list.push({id:'b:'+b.id,kind:'building',facility:b.kind,landmark:!!b.landmark,name:b.name,x:b.x,z:b.z,w:b.w,d:b.d,door:b.door,cell:[x,z]});\n   for(const v of M.wrecks(q.map,x,z,q.seed))list.push({id:'w:'+q.map+':'+x+':'+z,kind:'wreck',name:'Abandoned '+v.type,x:v.x,z:v.z,w:v.w,d:v.d,cell:[x,z]});\n  }\n  entry={key,list};cache.set(s,entry);\n }\n const claimed=s.world.expeditionLoot?.claimed||{};\n return entry.list.map(v=>{\n  // House searches happen at the doorway; wrecks can be approached on any side.\n  const at=v.door||{x:Math.max(v.x-v.w/2,Math.min(v.x+v.w/2,s.x)),z:Math.max(v.z-v.d/2,Math.min(v.z+v.d/2,s.z))};\n  return {...v,at,distance:Math.hypot(s.x-at.x,s.z-at.z),searched:Object.hasOwn(claimed,v.id)};\n }).filter(v=>v.distance<=Math.min(range,64)).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));\n}\nfunction near(s){return sites(s,REACH)[0]||null;}\nfunction supplies(q,v){\n const [i,j]=v.cell,seed=q.seed^Math.imul(q.map+1,15731)^Math.imul(v.id.length+1,8191);\n const n=v.id.split('').reduce((a,b)=>(a*33+b.charCodeAt(0))|0,17);\n const type=v.kind==='wreck'?0:/workshop|shed|equipment/i.test(v.name)?1:/store/i.test(v.name)?2:3;\n const tables=[\n  [['iron',1],['cloth',1],['wire',1],['toolkit',1],['water',1]],\n  [['iron',2],['wood',1],['wire',1],['cloth',1],['toolkit',1]],\n  [['food',2],['water',2],['ration',1],['bandage',1],['seed',1]],\n  [['food',1],['water',1],['cloth',2],['bandage',1],['ration',1]]\n ];\n // Facility-specific loot is real catalog inventory, not decorative names.\n const facilities={\n  hospital:{core:[['medkit',1],['bandage',2]],extras:[['water',1],['herb',2],['cloth',2],['food',1],['medkit',1]]},\n  military:{core:q.map===1?[['hazmat',1],['crossbow',1]]:[['sentinelArmor',1],['axe',1]],extras:[['helmet',1],['gloves',1],['ration',2],['bandage',2],['boots',1]]},\n  mail:{core:[['journal',1],['cloth',2]],extras:[['wire',1],['food',1],['water',1],['treasureMap',1],['iron',1]]},\n  mall:{core:[['food',3],['water',2]],extras:[['backpack',1],['coat',1],['boots',1],['ration',2],['bandage',2]]},\n  gas:{core:[['water',1],['toolkit',1]],extras:[['ration',1],['wire',2],['iron',1],['cloth',1],['food',2]]},\n  fire:{core:[['helmet',1],['medkit',1]],extras:[['axe',1],['bandage',2],['toolkit',1],['gloves',1],['water',2]]},\n  industrial:{core:[['iron',2],['wire',1]],extras:[['toolkit',1],['gloves',1],['cloth',2],['leather',1],['wood',2]]},\n  store:{core:[['food',1],['water',1]],extras:[['ration',1],['seed',2],['cloth',1],['bandage',1],['backpack',1]]}\n };\n const facility=v.kind==='building'?facilities[v.facility]:null;\n if(facility){\n  const r=Math.min(4,Math.floor(W.hash(i,j,seed^n)*5)),extra=facility.extras[r];\n  const extra2=facility.extras[(r+1+Math.floor(W.hash(i+5,j-6,seed^n)*3))%5];\n  return [...facility.core,extra,...(v.landmark?[extra2]:[])];\n }\n const table=tables[type],roll=W.hash(i,j,seed^n),a=Math.min(3,Math.floor(roll*4)),b=(a+1+Math.floor(W.hash(i+5,j-6,seed^n)*2))%4;\n const loot=[table[a],table[b]];if(W.hash(i-11,j+7,seed^n)>.88)loot.push(table[4]);\n return loot;\n}\nfunction scavenge(s,id){\n if(!E.active(s)||s.dead||!valid(s)||!s.inventory)return {ok:false,text:'Cannot search this location.'};\n const v=sites(s,REACH).find(q=>q.id===id);\n if(!v)return {ok:false,text:'Get closer to the entrance or vehicle.'};\n if(v.searched)return {ok:false,text:'Already searched. Nothing remains here.'};\n const old=s.world.expeditionLoot;\n if(old&&Object.keys(old.claimed).length>=LIMIT)return {ok:false,text:'Expedition record is full; your previous searches are preserved.'};\n const loot=supplies(s.world.mapJourney,v),next={...s.inventory};\n // Stage the entire grant in a detached inventory; no partial rewards on a failed grant.\n const tmp={...s,inventory:next};\n if(!loot.every(([k,n])=>C.grant(tmp,k,n)))return {ok:false,text:'Could not store these supplies.'};\n const a=record(s);if(!a)return {ok:false,text:'Invalid expedition record.'};\n Object.assign(s.inventory,next);a.claimed[v.id]=1;\n return {ok:true,site:v.id,loot:loot.map(([id,count])=>({id,count})),text:'Recovered '+loot.map(([k,n])=>n+' × '+C.items[k].name).join(', ')+'.'};\n}\nconst api={valid,sites,near,scavenge,REACH,LIMIT};if(node)module.exports=api;else root.WorldExpeditionContent=api;\n})(globalThis);\n")
(r / 'expedition-content-ui.js').write_text("'use strict';(()=>{\n const A=window.WorldExpeditionContent,E=window.WorldExpedition,interact=$('gather'),mini=$('minimap');\n const zin=$('zoomIn'),zout=$('zoomOut');if(zin){zin.textContent='+';zin.onclick=()=>{zoom=Math.max(.45,zoom-.15);};}if(zout){zout.textContent='−';zout.onclick=()=>{zoom=Math.min(1.65,zoom+.15);};}\n if(!A||!E||!interact||!mini)return;\n const previous=interact.onclick,previousSearch=$('search')?.onclick;\n interact.onclick=function(...args){\n  if(!E.active(s))return previous?.apply(this,args);\n  if(paused||s.dead)return;\n  const site=A.near(s);\n  if(!site){toast('Approach an abandoned building entrance or wreck to search.');return;}\n  const result=A.scavenge(s,site.id);toast(result.text);\n  if(result.ok){Expansion.log(s.world,result.text);persist();}\n };\n if($('search'))$('search').onclick=function(...args){\n  if(!E.active(s))return previousSearch?.apply(this,args);\n  if(paused||s.dead)return;\n  const target=A.sites(s,64).find(q=>!q.searched);\n  toast(target?target.name+' · '+Math.round(target.distance)+' m away':'No unsearched sites nearby. Follow the roads.');\n };\n const hint=document.createElement('div');hint.id='nf-expedition-hint';hint.hidden=true;document.body.append(hint);\n let last=0,lastMap=null;\n const old=updateHUD;\n updateHUD=function(now){\n  const prev=lastHUD;old(now);\n  if(!E.active(s)||paused||s.dead){hint.hidden=true;lastMap=null;return;}\n  // Draw last, so no town marker remains on the wilderness map.\n  const map=s.world.mapJourney.map;if(lastMap===map&&prev===lastHUD&&now-last<125)return;last=now;lastMap=map;\n  const ctx=mini.getContext('2d'),w=mini.width,h=mini.height,cx=w/2,cz=h/2,range=32,scale=Math.min(w,h)/(range*2);\n  ctx.clearRect(0,0,w,h);ctx.fillStyle='#26382f';ctx.fillRect(0,0,w,h);\n  const q=(x,z)=>[cx+(x-s.x)*scale,cz+(z-s.z)*scale];\n  ctx.strokeStyle='#859184';ctx.lineWidth=5.7*scale;ctx.beginPath();\n  const period=WorldMapScenery.roadPeriod(map);for(let x=Math.ceil((s.x-range)/period)*period;x<=s.x+range;x+=period){const u=q(x,s.z)[0];ctx.moveTo(u,0);ctx.lineTo(u,h);}\n  for(let z=Math.ceil((s.z-range)/period)*period;z<=s.z+range;z+=period){const v=q(s.x,z)[1];ctx.moveTo(0,v);ctx.lineTo(w,v);}\n  ctx.stroke();\n  for(const site of A.sites(s,range*1.45)){\n   const [x,z]=q(site.x,site.z);ctx.fillStyle=site.searched?'#737b73':site.kind==='wreck'?'#c3a06a':site.facility==='hospital'?'#db898c':site.facility==='military'?'#a9bd88':site.facility==='mall'?'#b7a3d7':site.landmark?'#e1bf75':'#e7dabb';\n   if(site.kind==='building')ctx.fillRect(x-site.w*scale/2,z-site.d*scale/2,site.w*scale,site.d*scale);\n   else{ctx.fillRect(x-2,z-2,4,4);}\n  }\n  ctx.save();ctx.translate(cx,cz);ctx.rotate(Math.atan2(facing.x,-facing.z));ctx.fillStyle='#b9eab1';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(0,2);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();\n  ctx.fillStyle='#d8e4d6';ctx.font='9px system-ui';ctx.textAlign='center';ctx.fillText('N',cx,10);\n  const site=A.near(s),next=A.sites(s,40).find(q=>!q.searched);\n  hint.hidden=!site&&!next;\n  if(site)hint.textContent=site.searched?site.name+' · Searched':'Interact · Search '+site.name;\n  else if(next)hint.textContent=next.name+' · '+Math.round(next.distance)+' m';\n };\n})();\n")
Path('project/tests/biome-landmarks.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst M=require('../android/app/src/main/assets/map-scenery.js'),E=require('../android/app/src/main/assets/map-expedition.js'),A=require('../android/app/src/main/assets/expedition-content.js');\ntest('maps use disjoint biome types, different road spacing and genuinely different architecture',()=>{\n const kinds=[new Set(),new Set(),new Set()];\n for(let m=0;m<3;m++)for(let i=0;i<45;i+=4)for(let j=0;j<45;j+=4)kinds[m].add(M.theme(m,i,j,42));\n for(let m=0;m<3;m++)for(let n=m+1;n<3;n++)assert([...kinds[m]].every(x=>!kinds[n].has(x)));\n assert.deepEqual([0,1,2].map(M.roadPeriod),[192,288,96]);\n let counts=[0,0,0];for(let m=0;m<3;m++)for(let i=6;i<18;i++)for(let j=6;j<18;j++)counts[m]+=M.generate(m,i,j,42).buildings.length;\n assert(counts[2]>counts[0]&&counts[2]>counts[1]);\n});\ntest('fixed facilities are unique, accessible, non-overlapping, and exactly two bases exist',()=>{\n const all=[0,1,2].flatMap(M.landmarks);assert.equal(all.filter(x=>x.kind==='military').length,2);\n for(const k of ['hospital','mall','mail','gas','fire','industrial'])assert(all.some(x=>x.kind===k));\n assert.equal(new Set(all.map(x=>x.id)).size,all.length);\n for(const b of all){const map=b.artMap,q=M.generate(map,b.i,b.j,42),c=M.collision(map,42,16);\n  assert(q.buildings.some(x=>x.id===b.id));assert(c.blocked({x:b.x,z:b.z}));assert(!c.blocked(b.door,.35),'door must be accessible '+b.name);\n  assert.deepEqual(M.landmarks(map),M.landmarks(map));\n }\n});\ntest('actual searches grant the correct facility resources, refuse duplicate loot, preserve independent sites',()=>{\n for(const b of [0,1,2].flatMap(M.landmarks)){\n  const map=b.artMap,s={x:4,z:-3,inventory:{},world:{genre:'apocalypse',sandbox:true,zone:2,seed:42}};\n  assert(E.begin(s,map));Object.assign(s,b.door);s.world.mapJourney.positions[map]={...b.door};\n  const r=A.scavenge(s,'b:'+b.id);assert(r.ok,b.name+': '+r.text);\n  if(b.kind==='hospital')assert(s.inventory.medkit&&s.inventory.bandage);\n  if(b.kind==='military')assert((s.inventory.hazmat||s.inventory.sentinelArmor)&&(s.inventory.crossbow||s.inventory.axe));\n  if(b.kind==='mail')assert(s.inventory.journal&&s.inventory.cloth);\n  if(b.kind==='mall')assert(s.inventory.food&&s.inventory.water);\n  if(b.kind==='gas')assert(s.inventory.toolkit&&s.inventory.water);\n  if(b.kind==='industrial')assert(s.inventory.iron&&s.inventory.wire);\n  const old={...s.inventory};assert(!A.scavenge(s,'b:'+b.id).ok);assert.deepEqual(s.inventory,old);assert(A.valid(JSON.parse(JSON.stringify(s))));\n }\n});\n")
from pathlib import Path
r=Path('project/android/app/src/main/assets')
p=r/'map-expedition.js'
# Default to an actual road junction in each region; existing checkpoints are not reset.
edit(p,'{x:192,z:192};\n  if(!c.transfer(map,target))','{x:map===1?288:192,z:map===1?288:192};\n  if(!c.transfer(map,target))')
edit(p,'q.positions[map]:{x:192,z:192});','q.positions[map]:{x:map===1?288:192,z:map===1?288:192});')
p=r/'map-expedition-ui.js'
edit(p,"['Explore rural forest','Explore northern hills','Explore farming districts']","['Explore countryside','Explore desert','Explore city']")
edit(p,"line.textContent='Map '+(q.map+1)+' · '","line.textContent=WorldMapScenery.biome(q.map)+' · '")
edit(p,"p.append(line);\n   p.append(btn('Return to town'","p.append(line);\n   const known=WorldMapScenery.landmarks(q.map).map(b=>b.name+' · '+Math.round(Math.hypot(b.x-s.x,b.z-s.z))+' m').join('  /  ');const facilities=document.createElement('p');facilities.textContent=known;p.append(facilities);\n   p.append(btn('Return to town'")
# Original renderer receives distinct regional surface textures and architecture.
p=Path('project/tools/visual-runtime.mjs')
edit(p,"const palettes={forest:[.39,.56,.33],grove:[.47,.60,.37],ridge:[.57,.60,.51],snow:[.74,.79,.79],farm:[.65,.58,.37],village:[.54,.57,.40],hill:[.52,.59,.40]};","const palettes={forest:[.39,.56,.33],farm:[.65,.58,.37],village:[.54,.57,.40],hill:[.52,.59,.40],dunes:[.87,.69,.44],mesa:[.71,.43,.27],scrubland:[.70,.55,.36],oasis:[.60,.60,.31],downtown:[.44,.46,.44],industrial:[.52,.48,.44],residential:[.49,.52,.43],commercial:[.54,.55,.52]};")
edit(p,"const region=map===1?[.66,.71,.68]:map===2?[.73,.66,.42]:[.38,.54,.31];","const region=map===1?[.82,.61,.38]:map===2?[.52,.53,.50]:[.38,.54,.31];")
edit(p,"const ground=new T.Mesh(geo,materials.soil);ground.receiveShadow=true;group.add(ground);","""let groundMat=materials.soil;
     if(expedition&&st.world.mapJourney.map!==0){
       const id=st.world.mapJourney.map,cache=materials.nfBiomeSurfaces??=new Map();
       if(!cache.has(id)){
         const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
         let seed=id*831;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
         ctx.fillStyle=id===1?'#d7bc91':'#9b9b91';ctx.fillRect(0,0,256,256);
         if(id===1){
           for(let i=0;i<170;i++){const x=rnd()*256,y=rnd()*256;ctx.strokeStyle=i%2?'#b58b5330':'#f0d6a530';ctx.lineWidth=.7+rnd()*1.3;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+10,y+5,x+24,y+3);ctx.stroke();}
         }else{
           ctx.strokeStyle='#4347434b';ctx.lineWidth=1.1;
           for(let i=0;i<8;i++){let x=rnd()*256,y=rnd()*256;ctx.beginPath();ctx.moveTo(x,y);for(let k=0;k<5;k++){x+=rnd()*23-12;y+=rnd()*20-5;ctx.lineTo(x,y);}ctx.stroke();}
           for(let n=0;n<4;n++){ctx.fillStyle='#44484121';ctx.fillRect(n*64,0,1,256);ctx.fillRect(0,n*64,256,1);}
         }
         for(let k=0;k<4000;k++){ctx.fillStyle=rnd()<.5?'#3d332a14':'#fff8e01c';ctx.fillRect(rnd()*256,rnd()*256,.7+rnd()*2,.7+rnd()*1.5);}
         const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(30,30);tex.anisotropy=2;
         const mat=materials.soil.clone();mat.map=tex;mat.vertexColors=true;mat.bumpMap=null;mat.roughness=1;mat.needsUpdate=true;cache.set(id,mat);
       }
       groundMat=cache.get(id);
     }
     const ground=new T.Mesh(geo,groundMat);ground.receiveShadow=true;group.add(ground);""")
edit(p,"roadMaterials[0].color.setHex(0x898b85);roadMaterials[1].color.setHex(0xbbb5aa);roadMaterials[2].color.setHex(0xb69a72);","roadMaterials[0].color.setHex(0x898b85);roadMaterials[1].color.setHex(0xc59e6c);roadMaterials[2].color.setHex(0x626765);")
edit(p,"if(mapArt.road(vertical?edge:123.5,vertical?123.5:edge)<.001&&edge===start){\n   ribbon(vertical,edge);\n   if(mapId!==0){","if(mapArt.road(vertical?edge:123.5,vertical?123.5:edge,mapId)<.001&&edge===start){\n   ribbon(vertical,edge,0,mapArt.roadWidth(mapId));\n   if(mapId===2){const pavement=materials.nfCityPavement??=new T.MeshStandardMaterial({color:0x9c9b90,roughness:1,side:T.DoubleSide});for(const side of [-1,1])ribbon(vertical,edge,side*3.48,.62,pavement,.052);}\n   if(mapId===1){")
edit(p,"const free=(x,z)=>art.road(x,z)>3.5","const free=(x,z)=>art.road(x,z,id)>3.5")
edit(p,"if(id===2){\n   const soil=materials.nfFarmFurrow","if(id===0&&pieces.theme==='farm'){\n   const soil=materials.nfFarmFurrow")
edit(p,"color:0x888e88,roughness:1","color:0xb58a59,roughness:1")
a="if(expedition){\n           const conifer=st.world.mapJourney.map===1||extended?.theme==='grove';"
edit(p,a,"""if(expedition){
           if(st.world.mapJourney.map===1){
             const cactus=materials.nfCactus??=new T.MeshStandardMaterial({color:0x61784b,roughness:1});
             const spine=materials.nfCactusSpine??=new T.MeshStandardMaterial({color:0xa1a875,roughness:1});
             const body=cylinder(group,cactus,x,base+h*.48,z,.16,h*.96,.16);body.rotation.y=y;
             shape(group,sphereGeo,cactus,x,base+h*.98,z,.16,.13,.16);
             for(const side of [-1,1]){const dx=Math.cos(y)*side*.35,dz=Math.sin(y)*side*.35,sy=base+h*(side>0?.49:.61);beam(group,cactus,[x,sy,z],[x+dx,sy,z+dz],.095);cylinder(group,cactus,x+dx,sy+h*.095,z+dz,.10,h*.19,.10);shape(group,sphereGeo,spine,x+dx,sy+h*.19,z+dz,.10,.07,.10);}
             continue;
           }
           const conifer=extended?.theme==='grove';""")
# Distinct facade construction: a region-specific silhouette, windows, overhangs,
# rooftop props and actual landmark sign; batched materials stay bounded per region.
a='function resetWorld(state,L,open){'
edit(p,a,'''function makeRegionalFacility(g,b,materials,profile){
 const {x,z,w,d,h}=b,front=z+d/2,back=z-d/2,map=profile.map;
 const palette=materials.nfRegionalFacadeMats??=new Map(),kind=b.kind;
 const colors={hospital:0xd4d7cd,military:0x72795e,mail:0x96a7ae,mall:0xb7ae9c,gas:0xc4b5a1,fire:0x98665b,industrial:0x8f9690,store:0xc1ae96};
 const col=b.landmark&&colors[kind]?colors[kind]:profile.wall;
 const cacheKey=[map,col,profile.palette].join(':');
 let wall=palette.get(cacheKey);
 if(!wall){const tint=new T.Color(col).multiplyScalar(.88+profile.palette*.055);wall=new T.MeshStandardMaterial({color:tint,roughness:.96});palette.set(cacheKey,wall);}
 const roof=materials.nfRegionalRoof??=new T.MeshStandardMaterial({color:0x62655c,roughness:1});
 const band=materials.nfFacilityBand??=new T.MeshStandardMaterial({color:0xbcc0b4,roughness:1});
 const cement=materials.nfFacilityCement??=new T.MeshStandardMaterial({color:0x9b9c91,roughness:1});
 const dark=materials.dark,glass=materials.glass,trim=materials.trim;
 box(g,cement,x,.10,z,w+.10,.20,d+.10);
 box(g,wall,x,h/2+.20,z,w,h,d);
 if(map===1){
  const shade=materials.nfAdobeRoof??=new T.MeshStandardMaterial({color:0xa57d54,roughness:1});
  box(g,shade,x,h+.25,z,w+.18,.18,d+.18);
  if(profile.form==='flat'){for(const side of [-1,1]){box(g,wall,x+side*(w/2-.05),h+.45,z,.17,.48,d);box(g,wall,x,h+.45,z+side*(d/2-.05),w,.48,.17);}}
  const posts=1+profile.fin;for(let i=0;i<posts;i++){const xx=x-w*.35+i*w*.7/Math.max(1,posts-1);box(g,materials.timber,xx,h+.18,front+.22,.13,.12,.60);}
 }else{
  box(g,roof,x,h+.28,z,w+.16,.20,d+.16);
  for(const side of [-1,1]){box(g,band,x+side*(w/2-.06),h+.31,z,.16,.25,d);box(g,band,x,h+.31,z+side*(d/2-.06),w,.25,.16);}
  const units=1+profile.detail%3;for(let i=0;i<units;i++){const xx=x-w*.30+i*w*.60/Math.max(1,units-1);box(g,materials.metal,xx,h+.50,z-d*.22,.64,.45,.72);box(g,dark,xx,h+.74,z-d*.22,.47,.045,.48);}
 }
 // Individually seeded window arrangements and facade bands.
 const rows=kind==='military'?1:profile.windowRows,cols=kind==='industrial'?2:profile.windowColumns;
 for(let row=0;row<rows;row++){
  const y=Math.min(h-.35,1.35+row*(h-1.65)/Math.max(1,rows));
  for(let k=0;k<cols;k++){
   const xx=x-w*.37+k*w*.74/Math.max(1,cols-1);
   if(row===0&&Math.abs(xx-x)<.9)continue;
   const ww=Math.min(w*.17,kind==='mall'?1.7:1.05),hh=map===1?.57:Math.min(.95,h/rows*.43);
   for(const zz of [front+.025,back-.025]){box(g,trim,xx,y,zz,ww+.12,hh+.12,.07);box(g,glass,xx,y,zz+(zz>z?.045:-.045),ww,hh,.045);if(profile.fin%2)box(g,trim,xx,y,zz+(zz>z?.075:-.075),.045,hh,.035);}
  }
  if(map!==1&&rows>1)box(g,band,x,y+.74,front+.028,w,.075,.05);
 }
 for(const side of [-1,1])for(let k=0;k<Math.max(1,cols-1);k++){
  const zz=z-d*.28+k*d*.56/Math.max(1,cols-2),yy=Math.min(h-.4,1.45+profile.fin*.12);
  box(g,trim,x+side*(w/2+.025),yy,zz,.06,.66,.84);box(g,glass,x+side*(w/2+.06),yy,zz,.04,.55,.70);
 }
 const doorW=kind==='mall'||kind==='hospital'?1.55:kind==='industrial'||kind==='fire'?2.0:1.0;
 box(g,dark,x,1.04,front+.035,doorW,1.94,.07);
 box(g,kind==='military'?materials.metal:glass,x,1.06,front+.080,doorW-.10,1.83,.05);
 box(g,trim,x,2.02,front+.10,doorW+.20,.10,.16);
 box(g,cement,x,.065,front+.29,doorW+.42,.13,.58);
 if(['hospital','mall','gas','mail','fire'].includes(kind)){
  const awning=materials.nfServiceAwning??=new T.MeshStandardMaterial({color:0x58777a,roughness:1});
  const width=kind==='gas'?w*.92:kind==='mall'?w*.75:Math.min(w*.72,3.6);
  box(g,awning,x,2.55,front+.35,width,.14,1.25);for(const side of [-1,1])box(g,band,x+side*(width/2-.12),1.31,front+.85,.09,2.48,.09);
 }
 if(kind==='gas'){
  for(const side of [-1,1]){const xx=x+side*w*.28;box(g,materials.metal,xx,.52,front+.18,.35,.91,.25);box(g,dark,xx,.75,front+.33,.27,.29,.045);box(g,band,xx,.96,front+.18,.40,.09,.30);}
 }else if(kind==='military'){
  // Reinforced front face and ventilation distinguish this rare facility.
  for(const side of [-1,1]){box(g,cement,x+side*w*.32,1.12,front+.09,w*.16,2.1,.18);for(let k=0;k<4;k++)box(g,dark,x+side*w*.32,1.6+k*.12,front+.20,w*.11,.035,.05);}
 }else if(kind==='hospital'){
  const red=materials.nfClinicRed??=new T.MeshStandardMaterial({color:0xa94242,roughness:.8});
  box(g,red,x-w*.34,Math.min(h-.5,3.2),front+.11,.55,.15,.06);box(g,red,x-w*.34,Math.min(h-.5,3.2),front+.12,.15,.55,.06);
 }else if(kind==='industrial'||kind==='fire'){
  for(let k=0;k<5;k++)box(g,trim,x,.32+k*.34,front+.11,doorW-.14,.045,.05);
 }
 if(b.landmark){
  const signs=materials.nfFacilitySigns??=new Map();let mat=signs.get(b.id);
  if(!mat){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#17282d';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#dbdacb';ctx.lineWidth=5;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#f3f0db';ctx.font='bold 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';const label=kind==='military'?'GOVERNMENT FACILITY':kind==='hospital'?'MEDICAL CENTER':kind==='mall'?'SHOPPING MALL':kind==='mail'?'MAIL CENTER':kind==='gas'?'FUEL & SUPPLIES':kind==='fire'?'FIRE & RESCUE':kind==='industrial'?'DISTRIBUTION DEPOT':'SUPPLY STORE';ctx.fillText(label,256,64,485);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});signs.set(b.id,mat);}
  const ww=Math.min(w*.80,5.3),sign=new T.Mesh(new T.PlaneGeometry(ww,ww*.25),mat);
  sign.position.set(x,Math.min(h-.35,3.15),front+.16);g.add(sign);
 }
 batchStatic(g);g.userData.nfArchitecture=map+':'+profile.variant;g.userData.nfFacility=kind;g.userData.nfLandmark=!!b.landmark;
}
'''+a)
a='const profile=window.WorldMapScenery.architecture(b);'
edit(p,a,a+'''\n           if(profile&&(profile.map!==0||b.landmark)){makeRegionalFacility(g,b,materials,profile);group.add(g);continue;}''')
# Rural houses pick one of five tint variants; width, depth, roof and trim vary by each site's stable ID.
edit(p,"const key=profile.map+':'+profile.variant;","const key=profile.map+':'+profile.variant+':'+profile.palette;")
edit(p,"wall.color.setHex(profile.wall);roof.color.setHex(profile.roof);","wall.color.setHex(profile.wall).multiplyScalar(.90+profile.palette*.05);roof.color.setHex(profile.roof).multiplyScalar(.92+profile.fin*.05);")
# Diagnostics expose the actual streamed biome, not a placeholder label.
a='status.extendedSites=[...cells.values()].reduce((n,q)=>n+(q.userData.nfExtendedSites||0),0);'
edit(p,a,a+"status.expeditionBiome=expedition?window.WorldMapScenery.biome(st.world.mapJourney.map):null;")
# Adjust prior tests to use each region's own road spacing and support flat roof forms.
p=Path('project/tests/worlds-map-scenery.test.cjs')
s=p.read_text().replace("['gable','hip','shed'].includes(p.form)","['gable','hip','shed','flat'].includes(p.form)").replace("M.road(v.x,v.z)>=4.2","M.road(v.x,v.z,2)>=4.2").replace("M.surface(1,42,x,192)","M.surface(1,42,x,M.roadPeriod(1))").replace("for(const p of a)assert(M.road(p.x,p.z)>=2.25)","for(const p of a)assert(M.road(p.x,p.z,2)>=2.25)")
p.write_text(s)

p=r/'map-expedition.js'
edit(p,'Object.assign(s,control(s).position());return true;','const c=control(s);s.world.mapJourney=c.snapshot();Object.assign(s,c.position());return true;')
from pathlib import Path
r=Path('project/android/app/src/main/assets')
p=Path('project/tools/visual-runtime.mjs')
# Use a fresh regional terrain material instead of inheriting the original
# green-tinted country soil's material properties.
edit(p,"const mat=materials.soil.clone();mat.map=tex;mat.vertexColors=true;mat.bumpMap=null;mat.roughness=1;mat.needsUpdate=true;cache.set(id,mat);","const mat=new T.MeshStandardMaterial({color:0xffffff,map:tex,vertexColors:true,roughness:1,metalness:0});cache.set(id,mat);")
edit(p,"dunes:[.87,.69,.44],mesa:[.71,.43,.27],scrubland:[.70,.55,.36],oasis:[.60,.60,.31],downtown:[.44,.46,.44],industrial:[.52,.48,.44],residential:[.49,.52,.43],commercial:[.54,.55,.52]","dunes:[.98,.68,.34],mesa:[.92,.49,.24],scrubland:[.89,.60,.30],oasis:[.77,.61,.35],downtown:[.47,.46,.45],industrial:[.52,.48,.45],residential:[.49,.49,.47],commercial:[.54,.54,.53]")
edit(p,"const region=map===1?[.82,.61,.38]:map===2?[.52,.53,.50]:[.38,.54,.31];","const region=map===1?[.96,.65,.32]:map===2?[.50,.50,.49]:[.38,.54,.31];")
edit(p,"ctx.fillStyle=id===1?'#d7bc91':'#9b9b91';","ctx.fillStyle=id===1?'#e9c28b':'#a2a19b';")
edit(p,"color:0x9c9b90,roughness:1,side:T.DoubleSide","color:0x777b78,map:materials.stone.map,roughness:1,side:T.DoubleSide")
# Regional facade palettes are deliberately different, even for equivalent
# facility categories. No all-white building template shared across biomes.
edit(p,"const col=b.landmark&&colors[kind]?colors[kind]:profile.wall;","""const ruralColors={hospital:0x9c937a,mail:0x916d52,store:0xa58d67,gas:0x746c5a};
 const desertColors={hospital:0xd09562,mail:0xc38650,gas:0xb9824f,military:0x98805a};
 const col=b.landmark?(map===0?ruralColors[kind]:map===1?desertColors[kind]:colors[kind])||profile.wall:profile.wall;""")
edit(p,"if(!wall){const tint=new T.Color(col).multiplyScalar(.88+profile.palette*.055);wall=new T.MeshStandardMaterial({color:tint,roughness:.96});palette.set(cacheKey,wall);}","""if(!wall){
   const textures=materials.nfFacilityTextures??=new Map();let tex=textures.get(map);
   if(!tex){
     const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#c8c4b9';ctx.fillRect(0,0,256,256);
     let seed=map*235+63;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
     if(map===0){for(let y=0;y<256;y+=16){ctx.fillStyle='#756e6060';ctx.fillRect(0,y,256,2);ctx.fillStyle='#eee7d725';ctx.fillRect(0,y+3,256,1);}}
     if(map===2){for(let y=0;y<256;y+=32)for(let x=-40;x<256;x+=80){ctx.strokeStyle='#4d4c4630';ctx.strokeRect(x+(y%64?40:0),y,80,32);}}
     for(let i=0;i<2200;i++){ctx.fillStyle=rand()<.5?'#403a2d14':'#ffffff16';ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2);}
     tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(map===1?1:2,map===0?3:2);tex.anisotropy=2;textures.set(map,tex);
   }
   const tint=new T.Color(col).multiplyScalar(.88+profile.palette*.055);wall=new T.MeshStandardMaterial({color:tint,map:tex,bumpMap:tex,bumpScale:.025,roughness:.96});palette.set(cacheKey,wall);
 }""")
edit(p,"if(map===1){\n  const shade=materials.nfAdobeRoof","""if(map===0&&kind!=='gas'){
  // Country facilities retain a pitched timber or metal roof, unlike city blocks.
  const rf=new T.Mesh(roofGeometry(w+.42,d+.42,kind==='store'?1.25:.84),materials.roof);
  rf.position.set(x,h+.20,z);rf.castShadow=rf.receiveShadow=true;g.add(rf);
  if(kind==='mail')box(g,materials.timber,x-w*.28,h+.66,z-d*.20,.26,.92,.28);
 }else if(map===1){
  const shade=materials.nfAdobeRoof""")
# Large landmark rooftops have instantly recognizable visual signatures.
a="if(b.landmark){\n  const signs=materials.nfFacilitySigns"
edit(p,a,"""if(b.landmark&&map===2){
   const rooftop=h+.395,marker=materials.nfRoofMark??=new T.MeshStandardMaterial({color:0xd1b965,roughness:1});
   if(kind==='hospital'){
     const pad=materials.nfHelipad??=new T.MeshStandardMaterial({color:0x454b46,roughness:1});
     const px=x+w*.18,pz=z+d*.13;
     box(g,pad,px,rooftop,pz,3.2,.065,3.2);
     for(const side of [-1,1])box(g,marker,px+side*.34,rooftop+.045,pz,.15,.025,1.6);
     box(g,marker,px,rooftop+.045,pz,.68,.025,.15);
   }else if(kind==='mall'){
     for(let k=0;k<3;k++){const xx=x-w*.30+k*w*.30;box(g,materials.glass,xx,rooftop+.11,z,w*.18,.22,d*.40);box(g,band,xx,rooftop+.25,z,w*.18,.055,.12);}
   }else if(kind==='mail'){
     const blue=materials.nfMailRoof??=new T.MeshStandardMaterial({color:0x526f80,roughness:1});
     box(g,blue,x,rooftop+.035,z,d*.45,.05,w*.55);for(let k=0;k<4;k++)box(g,band,x-w*.14+k*w*.09,rooftop+.07,z,.07,.02,d*.33);
   }else if(kind==='military'){
     for(const side of [-1,1]){box(g,materials.metal,x+side*w*.34,rooftop+.53,z-d*.30,.18,1.05,.18);box(g,materials.metal,x+side*w*.34,rooftop+1.05,z-d*.30,.68,.08,.68);}
   }else if(kind==='gas'){
     const red=materials.nfFuelRed??=new T.MeshStandardMaterial({color:0xa35d44,roughness:1});
     box(g,red,x,rooftop+.075,z+d*.35,w,.16,.26);
   }
 }
 if(b.landmark){
  const signs=materials.nfFacilitySigns""")
# Distinct arid ground dressing avoids visibly bright grass-like rocks.
edit(p,"const stone=materials.nfNorthernStone??=new T.MeshStandardMaterial({color:0xb58a59,roughness:1});","const stone=materials.nfNorthernStone??=new T.MeshStandardMaterial({color:0xb88c60,roughness:1});")
from pathlib import Path
r=Path('project/android/app/src/main/assets')
p=r/'save-audit.js'
a="function valid(s){const w=s.world;"
assert p.read_text().count(a)==1
edit(p,a,'''// Town saves retain the original strict bounds. Only verified expedition states
// can use the larger coordinate domain, and their live position must agree
// with the authoritative, seed-bound journey checkpoint.
function playerPosition(s){
 const w=s?.world;if(!w?.mapExpedition?.active)return number(s?.x,-48,48)&&number(s?.z,-48,48);
 const E=typeof module!=='undefined'?require('./map-expedition.js'):root.WorldExpedition;
 const J=typeof module!=='undefined'?require('./map-journey.js'):root.WorldMapJourney;
 const q=w.mapJourney;
 if(!E?.active(s)||!J?.valid(q)||q.seed!==(w.seed|0))return false;
 const p=J.current(q);
 return !!p&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&Math.abs(s.x-p.x)<.001&&Math.abs(s.z-p.z)<.001;
}
function valid(s){const w=s.world;''')
edit(p,'!number(s.x,-48,48)||!number(s.z,-48,48)','!playerPosition(s)')
# Return the full error to the regression if any other validation gate fails,
# rather than hiding the real reason behind a generic assertion.
Path('project/tests/worlds-expedition-save.test.cjs').write_text("""const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../android/app/src/main/assets/game.js'),W=require('../android/app/src/main/assets/worlds.js'),S=require('../android/app/src/main/assets/save-audit.js'),E=require('../android/app/src/main/assets/map-expedition.js'),A=require('../android/app/src/main/assets/expedition-content.js'),M=require('../android/app/src/main/assets/map-scenery.js');
const fresh=()=>{const s=G.initial();s.world=W.newWorld('apocalypse',42);s.world.sandbox=true;s.regions={};return s;};
test('save audit admits genuine exploration coordinates without weakening town bounds',()=>{
 const s=fresh();assert(S.valid(s));s.x=192;s.z=192;assert(!S.valid(s));s.x=0;s.z=0;
 assert(E.begin(s,2));assert(S.valid(s));const q=JSON.parse(JSON.stringify(s));assert(S.valid(q));
 q.x+=.25;assert(!S.valid(q));const raw=JSON.parse(JSON.stringify(s));raw.world.mapJourney.seed=43;assert(!S.valid(raw));
 const bad=JSON.parse(JSON.stringify(s));bad.world.mapExpedition.home.x=100;assert(!S.valid(bad));
 assert(E.back(s));assert(S.valid(s));assert.equal(s.x,0);
});
test('searching an actual medical facility survives full nested save audit and round trip',()=>{
 const s=fresh();assert(E.begin(s,2));const b=M.landmarks(2).find(q=>q.kind==='hospital');
 Object.assign(s,b.door);s.world.mapJourney.positions[2]={...b.door};
 const r=A.scavenge(s,'b:'+b.id);assert(r.ok);assert(s.inventory.medkit&&s.inventory.bandage);assert(S.valid(s));assert(A.valid(s));
 const loaded=JSON.parse(JSON.stringify(s));assert(S.valid(loaded));assert(A.valid(loaded));assert(E.prepare(loaded));
 assert(!A.scavenge(loaded,'b:'+b.id).ok);assert.equal(loaded.inventory.medkit,s.inventory.medkit);
});
""")
# Do not silently claim saved progress if local storage is unavailable.
p=r/'expedition-content-ui.js'
edit(p,"const result=A.scavenge(s,site.id);toast(result.text);\n  if(result.ok){Expansion.log(s.world,result.text);persist();}","const result=A.scavenge(s,site.id);\n  if(result.ok){Expansion.log(s.world,result.text);const saved=persist();toast(saved?result.text:result.text+' Local save failed. Use Save management before closing.');}else toast(result.text);")


# Visibility: foreground structures become translucent only while blocking the player.
(r/'map-view.js').write_text("(function(root){'use strict';\n// Segment/AABB intersection from player eye height to the actual camera.\nfunction blocksView(b,from,to,pad=.12){\n if(!b||!from||!to||![b.x,b.z,b.w,b.d,b.h,b.y,from.x,from.y,from.z,to.x,to.y,to.z,pad].every(Number.isFinite)||b.w<=0||b.d<=0||b.h<=0||pad<0)return false;\n let lo=0,hi=1;\n for(const [key,min,max] of [['x',b.x-b.w/2-pad,b.x+b.w/2+pad],['z',b.z-b.d/2-pad,b.z+b.d/2+pad],['y',b.y,b.y+b.h+pad]]){\n  const delta=to[key]-from[key],origin=from[key];\n  if(Math.abs(delta)<1e-8){if(origin<min||origin>max)return false;continue;}\n  const a=(min-origin)/delta,c=(max-origin)/delta;\n  lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;\n }\n return hi>.001&&lo<.999;\n}\nconst api={blocksView};if(typeof module!=='undefined')module.exports=api;else root.WorldMapView=api;\n})(globalThis);\n")
Path('project/tests/map-view.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('../android/app/src/main/assets/map-view.js');\nconst from={x:0,y:1.1,z:0},to={x:17,y:24,z:17};\ntest('a real foreground building fades only when it intersects the player-to-camera sight line',()=>{\n assert(A.blocksView({x:2,z:2,w:3,d:3,h:5,y:0},from,to));\n assert(!A.blocksView({x:2,z:-6,w:3,d:3,h:5,y:0},from,to));\n assert(!A.blocksView({x:12,z:12,w:3,d:3,h:5,y:0},from,to));\n assert(!A.blocksView({x:-2,z:-2,w:2,d:2,h:5,y:0},from,to));\n});\ntest('elevation, reversed camera direction and invalid coordinates are handled',()=>{\n assert(A.blocksView({x:-2,z:-2,w:2,d:2,h:8,y:.7},from,{x:-17,y:24,z:-17}));\n assert(!A.blocksView({x:2,z:2,w:3,d:3,h:5,y:-15},from,to));\n assert(!A.blocksView({x:NaN,z:2,w:3,d:3,h:5,y:0},from,to));\n});\n")
from pathlib import Path
r=Path('project/android/app/src/main/assets')
p=r/'index.html'
edit(p,'<script src="map-scenery.js"></script>','<script src="map-scenery.js"></script><script src="map-view.js"></script>')
p=Path('project/tools/visual-runtime.mjs')
a='const profile=window.WorldMapScenery.architecture(b);'
edit(p,a,a+'''
           // Individual solid building groups remain collision-authoritative.
           // Render-only cutaways use the actual footprint and elevation.
           g.userData.nfBuildingFootprint={x:b.x,z:b.z,w:b.w,d:b.d,y:g.position.y,h:b.h+(profile?.form==='flat'?.55:1.2)};
           (group.userData.nfOccluders??=[]).push(g);''')
a='function resetWorld(state,L,open){'
edit(p,a,'''const fadedRegional=new WeakMap();
function fadeRegional(g,fade){
 const current=fadedRegional.get(g);
 if(fade&&current||!fade&&!current)return;
 if(!fade){
  for(const q of current.meshes){q.mesh.material=q.original;if(q.owned===undefined)delete q.mesh.userData.localMaterial;else q.mesh.userData.localMaterial=q.owned;}
  for(const m of current.clones.values())m.dispose();
  fadedRegional.delete(g);return;
 }
 const clones=new Map(),meshes=[];
 g.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const original=o.material,owned=o.userData.localMaterial,arr=Array.isArray(original)?original:[original];
   const faded=arr.map(m=>{if(!m?.clone)return m;let c=clones.get(m);if(!c){c=m.clone();c.transparent=true;c.opacity=.24;c.depthWrite=false;clones.set(m,c);}return c;});
   meshes.push({mesh:o,original,owned});o.material=Array.isArray(original)?faded:faded[0];o.userData.localMaterial=true;
 });
 fadedRegional.set(g,{clones,meshes});
}
function updateRegionalCutaways(st,player,cam,n){
 const chunks=world?.userData.nfChunks;if(!chunks)return;
 const from={x:st.x,y:player.root.position.y+1.08,z:st.z};
 const to=cam?{x:cam.position.x,y:cam.position.y,z:cam.position.z}:null,old=world.userData.nfCutawaySample;
 if(old&&!!old.to===!!to&&n-old.n<160&&Math.hypot(from.x-old.from.x,from.z-old.from.z)<.12&&(!to||Math.hypot(to.x-old.to.x,to.z-old.to.z)<.16))return;
 world.userData.nfCutawaySample={n,from,to};let count=0;
 for(const group of chunks.values())for(const g of group.userData.nfOccluders||[]){
   const b=g.userData.nfBuildingFootprint;
   const fade=!!to&&Math.hypot(b.x-from.x,b.z-from.z)<24&&window.WorldMapView?.blocksView(b,from,to);
   fadeRegional(g,fade);if(fade)count++;
 }
 status.occludedBuildings=count;
}
'''+a)
# Restore all cutaways when switching to first-person/perspective.
edit(p,'renderer.render(scene,iso);','updateRegionalCutaways(st,player,iso,n);renderer.render(scene,iso);')
edit(p,"renderer.render(scene,camera);status.projection='perspective';","updateRegionalCutaways(st,player,null,n);renderer.render(scene,camera);status.projection='perspective';")

# Wrecks remain discoverable in the world, not on the HUD or minimap.
p=r/'expedition-content-ui.js'
edit(p,"  for(const site of A.sites(s,range*1.45)){\n   const [x,z]=q(site.x,site.z);","  for(const site of A.sites(s,range*1.45)){\n   if(site.kind==='wreck')continue;\n   const [x,z]=q(site.x,site.z);")
edit(p,"  const site=A.near(s),next=A.sites(s,40).find(q=>!q.searched);\n  hint.hidden=!site&&!next;\n  if(site)hint.textContent=site.searched?site.name+' · Searched':'Interact · Search '+site.name;\n  else if(next)hint.textContent=next.name+' · '+Math.round(next.distance)+' m';","  const site=A.near(s),next=A.sites(s,40).find(q=>!q.searched&&q.kind!=='wreck');\n  const visible=site?.kind!=='wreck'&&(!!site||!!next);\n  hint.hidden=!visible;\n  if(!visible)hint.textContent='';\n  else if(site)hint.textContent=site.searched?site.name+' · Searched':'Interact · Search '+site.name;\n  else if(next)hint.textContent=next.name+' · '+Math.round(next.distance)+' m';")

Path('project/tests/worlds-wreck-markers.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');\nconst ui=fs.readFileSync(path.join(__dirname,'../android/app/src/main/assets/expedition-content-ui.js'),'utf8');\ntest('wrecks are not automatically marked but remain searchable with Interact',()=>{\n const wreck={id:'w:0:8:8',kind:'wreck',name:'Abandoned truck',distance:10,x:6,z:8};\n const hospital={id:'b:map0_8_8',kind:'building',facility:'hospital',name:'Clinic',distance:14,x:14,z:0,w:6,d:6};\n const state={world:{mapJourney:{map:0}},x:0,z:0},rects=[],messages=[];\n let nearby=null,sites=[wreck],hint,claimed=null;\n const ctx=new Proxy({}, {get(obj,key){if(key==='fillRect')return (...args)=>rects.push(args);return obj[key]??(()=>{});}});\n const el={gather:{},minimap:{getContext:()=>ctx,width:100,height:100},search:{}};\n const A={near:()=>nearby,sites:()=>sites,scavenge:(s,id)=>{claimed=id;return {ok:true,text:'Recovered supplies'};}};\n const context={window:{WorldExpeditionContent:A,WorldExpedition:{active:()=>true}},document:{createElement:()=>({hidden:true,textContent:''}),body:{append:x=>hint=x}},$:id=>el[id],paused:false,s:state,toast:x=>messages.push(x),persist:()=>true,Expansion:{log(){}},updateHUD(){},lastHUD:0,WorldMapScenery:{roadPeriod:()=>192},facing:{x:0,z:1}};\n vm.createContext(context);vm.runInContext(ui,context);\n context.updateHUD(1000);\n assert.equal(hint.hidden,true);assert.equal(hint.textContent,'');assert.equal(rects.length,1,'only background, no wreck marker');\n nearby=wreck;wreck.distance=1;context.updateHUD(1200);\n assert.equal(hint.hidden,true);\n el.gather.onclick();assert.equal(claimed,wreck.id);assert.equal(messages.at(-1),'Recovered supplies');\n nearby=null;sites=[wreck,hospital];rects.length=0;context.updateHUD(1400);\n assert.equal(rects.length,2,'only background and hospital');assert.equal(hint.hidden,false);assert.match(hint.textContent,/Clinic/);assert.doesNotMatch(hint.textContent,/Abandoned/);\n});\n")

# Fully walkable expedition interiors; keep old town rooms and original Story app unchanged.
(r/'expedition-interior.js').write_text("(function(root){'use strict';\nconst node=typeof module!=='undefined',M=node?require('./map-scenery.js'):root.WorldMapScenery,J=node?require('./map-journey.js'):root.WorldMapJourney;\nconst cache=new Map(),CAP=96,R=.32,REACH=1.18;\nconst styles={\n hospital:{floor:'tile',wall:0xb9c7c2,base:0x9caeab,accent:0x7aabb0,left:['medcabinet','bed','bed'],right:['reception','medicalcart','bench']},\n military:{floor:'concrete',wall:0x8a9277,base:0x737c6c,accent:0x89905c,left:['armory','locker','crate'],right:['workbench','bunk','crate']},\n mail:{floor:'tile',wall:0xb6b3a4,base:0x969da2,accent:0x8b98aa,left:['sorting','shelf','parcel'],right:['counter','parcel','shelf']},\n mall:{floor:'tile',wall:0xcbb9a5,base:0xb9a99b,accent:0xa48172,left:['shelf','display','clothes'],right:['counter','display','shelf']},\n store:{floor:'tile',wall:0xbab9a6,base:0x94a092,accent:0x879969,left:['shelf','fridge','display'],right:['counter','shelf','crate']},\n gas:{floor:'tile',wall:0xd1c6ac,base:0xa8a498,accent:0xa36e4e,left:['fridge','shelf','toolrack'],right:['counter','display','bench']},\n fire:{floor:'concrete',wall:0xb8a29b,base:0x9e8b84,accent:0xa85d49,left:['locker','medcabinet','toolrack'],right:['bench','workbench','crate']},\n industrial:{floor:'concrete',wall:0xa8ad9e,base:0x80877c,accent:0x9b8f65,left:['toolrack','pallet','crate'],right:['workbench','shelf','pallet']},\n home:{floor:'wood',wall:0xc9bda8,base:0xa38e70,accent:0x8a7767,left:['cupboard','bed','closet'],right:['sofa','table','sink']}\n};\nconst labels={medcabinet:'Medical cabinet',armory:'Equipment locker',sorting:'Mail sorting shelves',shelf:'Stock shelves',fridge:'Refrigerated display',locker:'Supply locker',toolrack:'Tool rack',cupboard:'Kitchen cabinet',bed:'Bed',bench:'Bench',reception:'Reception desk',medicalcart:'Medical cart',crate:'Storage crate',bunk:'Bunk bed',workbench:'Workbench',parcel:'Mail parcels',counter:'Checkout counter',display:'Merchandise display',clothes:'Clothing rack',pallet:'Supply pallet',closet:'Wardrobe',sofa:'Sofa',table:'Table',sink:'Kitchen sink'};\nconst close=(a,b,t=.001)=>!!a&&!!b&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.abs(a.x-b.x)<t&&Math.abs(a.z-b.z)<t;\nfunction lookup(map,seed,id){\n const match=typeof id==='string'&&/^map([0-2])_(-?\\d+)_(-?\\d+)(?:_s[0-3]|_l0)?$/.exec(id);\n if(!match||Number(match[1])!==map)return null;\n const i=Number(match[2]),j=Number(match[3]);if(!Number.isSafeInteger(i)||!Number.isSafeInteger(j)||Math.abs(i)>220||Math.abs(j)>220)return null;\n const key=[map,seed,id].join(':');\n if(cache.has(key))return cache.get(key);\n const b=M.generate(map,i,j,seed).buildings.find(q=>q.id===id);\n if(!b)return null;\n const c=styles[b.kind]||styles.home,hash=id.split('').reduce((a,v)=>Math.imul(a,31)+v.charCodeAt(0)|0,seed|0),variant=(hash>>>0)%4;\n const sideWidth=Math.min(1.35,Math.max(.68,(b.w-2.02)/2-.18)),count=b.d>=8?3:b.d>=5.5?2:1;\n const usable=b.d-1.3,step=usable/count,depth=Math.min(1.78,Math.max(.60,step-.48)),props=[];\n for(const side of [-1,1]){\n   const list=side<0?c.left:c.right;\n   for(let k=0;k<count;k++){\n     const type=list[k===0?0:1+(k-1+variant)%Math.max(1,list.length-1)]||list[0];\n     const x=b.x+side*(b.w/2-.27-sideWidth/2),z=b.z-b.d/2+.65+step*(k+.5);\n     props.push({id:side+':'+k,type,x,z,w:sideWidth,d:depth,label:labels[type]||'Storage',side,loot:side===-1&&k===0});\n   }\n }\n const entry={x:b.x,z:b.z+b.d/2-.67},stash=props.find(p=>p.loot);\n const access={x:b.x-Math.min(.15,b.w*.025),z:stash.z};\n const plan={building:b,style:c,variant,props,entry,stash,access,ground:M.surface(map,seed,b.x,b.z)+.028};\n if(cache.size>=CAP)cache.delete(cache.keys().next().value);cache.set(key,plan);return plan;\n}\nfunction solid(plan,x,z,r=R){\n if(!plan||![x,z,r].every(Number.isFinite)||r<0)return true;\n const b=plan.building;\n if(Math.abs(x-b.x)>b.w/2-.18-r||Math.abs(z-b.z)>b.d/2-.18-r)return true;\n return plan.props.some(p=>{const dx=Math.max(0,Math.abs(x-p.x)-p.w/2),dz=Math.max(0,Math.abs(z-p.z)-p.d/2);return dx*dx+dz*dz<r*r;});\n}\nfunction active(s){return !!s?.world?.expeditionInterior;}\nfunction current(s){\n const w=s?.world,q=w?.mapJourney,a=w?.expeditionInterior;\n if(!a||!q||a.map!==q.map)return null;\n return lookup(q.map,q.seed,a.id);\n}\nfunction valid(s){\n const w=s?.world,a=w?.expeditionInterior;if(a===undefined)return true;\n if(!a||a.version!==1||!w.mapExpedition?.active||!J.valid(w.mapJourney)||w.mapJourney.seed!==(w.seed|0)||a.map!==w.mapJourney.map||!close(a.position,s))return false;\n const p=current(s),door=J.current(w.mapJourney);\n return !!p&&!!door&&Math.hypot(door.x-p.building.door.x,door.z-p.building.door.z)<=2.4&&!solid(p,a.position.x,a.position.z);\n}\nfunction enter(s,id){\n const w=s?.world,q=w?.mapJourney;\n if(!w?.mapExpedition?.active||active(s)||s.dead||!J.valid(q)||q.seed!==(w.seed|0)||!close(J.current(q),s))return false;\n const p=lookup(q.map,q.seed,id);if(!p||Math.hypot(s.x-p.building.door.x,s.z-p.building.door.z)>2.4||solid(p,p.entry.x,p.entry.z))return false;\n w.expeditionInterior={version:1,map:q.map,id,position:{...p.entry}};Object.assign(s,p.entry);return true;\n}\nfunction atExit(s){const p=current(s);return !!p&&Math.hypot(s.x-p.entry.x,s.z-p.entry.z)<.85;}\nfunction leave(s){\n if(!active(s)||!valid(s)||!atExit(s))return false;\n const q=J.current(s.world.mapJourney);delete s.world.expeditionInterior;Object.assign(s,q);return true;\n}\nfunction nearLoot(s){const p=current(s);return p&&Math.hypot(s.x-p.access.x,s.z-p.access.z)<=REACH?p.stash:null;}\nfunction blocked(s,x,z){return solid(current(s),x,z);}\nfunction move(s,x,z,dt){\n if(!active(s))return false;\n const p=current(s);if(!p||!valid(s)||![x,z,dt].every(Number.isFinite)||dt<=0)return true;\n const len=Math.hypot(x,z);if(len<.001)return true;\n const step=Math.min(.1,dt)*2.8*Math.min(1,len),nx=s.x+x/len*step,nz=s.z+z/len*step;\n let to={x:nx,z:nz};if(solid(p,nx,nz)){if(!solid(p,nx,s.z))to={x:nx,z:s.z};else if(!solid(p,s.x,nz))to={x:s.x,z:nz};else return true;}\n Object.assign(s,to);s.world.expeditionInterior.position={...to};return true;\n}\nfunction prepare(s){if(!active(s))return false;if(valid(s))Object.assign(s,s.world.expeditionInterior.position);return true;}\nconst api={lookup,solid,active,valid,current,enter,leave,atExit,nearLoot,blocked,move,prepare};\nif(node)module.exports=api;else root.WorldExpeditionInterior=api;\n})(globalThis);\n")
(r/'expedition-content-ui.js').write_text("'use strict';(()=>{\n const A=window.WorldExpeditionContent,E=window.WorldExpedition,I=window.WorldExpeditionInterior,interact=$('gather'),mini=$('minimap');\n const zin=$('zoomIn'),zout=$('zoomOut');if(zin){zin.textContent='+';zin.onclick=()=>{zoom=Math.max(.45,zoom-.15);};}if(zout){zout.textContent='−';zout.onclick=()=>{zoom=Math.min(1.65,zoom+.15);};}\n if(!A||!E||!I||!interact||!mini)return;\n const previous=interact.onclick,previousSearch=$('search')?.onclick;\n function saveMessage(text){const saved=persist();toast(saved?text:text+' Local save failed. Use Save management before closing.');}\n function collect(id){const result=A.scavenge(s,id);if(result.ok){Expansion.log(s.world,result.text);saveMessage(result.text);}else toast(result.text);}\n interact.onclick=function(...args){\n  if(!E.active(s))return previous?.apply(this,args);\n  if(paused||s.dead)return;\n  if(I.active(s)){\n   const p=I.current(s);if(!p)return toast('Unable to find this room.');\n   if(I.atExit(s)){if(I.leave(s))saveMessage('Left '+p.building.name+'.');return;}\n   if(I.nearLoot(s)){collect('b:'+p.building.id);return;}\n   toast('Approach the storage or the doorway.');return;\n  }\n  const site=A.near(s);\n  if(!site){toast('Approach a building entrance or a wreck.');return;}\n  if(site.kind==='building'){\n   if(I.enter(s,site.id.slice(2)))saveMessage('Entered '+site.name+'.');\n   else toast('Get closer to the entrance.');return;\n  }\n  collect(site.id);\n };\n if($('search'))$('search').onclick=function(...args){\n  if(!E.active(s))return previousSearch?.apply(this,args);\n  if(paused||s.dead)return;\n  if(I.active(s)){\n   const p=I.current(s);if(p&&I.nearLoot(s))collect('b:'+p.building.id);\n   else toast('Walk up to the storage before searching.');return;\n  }\n  const target=A.sites(s,64).find(q=>!q.searched);\n  toast(target?target.name+' · '+Math.round(target.distance)+' m away':'No unsearched sites nearby. Follow the roads.');\n };\n const hint=document.createElement('div');hint.id='nf-expedition-hint';hint.hidden=true;document.body.append(hint);\n let last=0,lastMap=null;\n const old=updateHUD;\n function indoorMap(ctx,w,h,p) {\n  const b=p.building,scale=Math.min((w-18)/b.w,(h-18)/b.d),q=(x,z)=>[w/2+(x-b.x)*scale,h/2+(z-b.z)*scale];\n  ctx.fillStyle='#1a231f';ctx.fillRect(0,0,w,h);\n  const [x,z]=q(b.x,b.z);ctx.fillStyle='#7c8374';ctx.fillRect(x-b.w*scale/2,z-b.d*scale/2,b.w*scale,b.d*scale);\n  for(const prop of p.props){const [px,pz]=q(prop.x,prop.z);ctx.fillStyle=prop.loot&&!s.world.expeditionLoot?.claimed?.['b:'+b.id]?'#dfc38c':'#43554d';ctx.fillRect(px-prop.w*scale/2,pz-prop.d*scale/2,prop.w*scale,prop.d*scale);}\n  const [ex,ez]=q(p.entry.x,p.entry.z);ctx.fillStyle='#c2c9b0';ctx.fillRect(ex-3,ez-1,6,2);\n  const [sx,sz]=q(s.x,s.z);ctx.save();ctx.translate(sx,sz);ctx.rotate(Math.atan2(facing.x,-facing.z));ctx.fillStyle='#b9eab1';ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(3,3);ctx.lineTo(-3,3);ctx.closePath();ctx.fill();ctx.restore();\n }\n updateHUD=function(now){\n  const prev=lastHUD;old(now);\n  if(!E.active(s)||paused||s.dead){hint.hidden=true;lastMap=null;return;}\n  const p=I.active(s)?I.current(s):null;\n  const map=p?'room:'+p.building.id:s.world.mapJourney.map;if(lastMap===map&&prev===lastHUD&&now-last<125)return;last=now;lastMap=map;\n  const ctx=mini.getContext('2d'),w=mini.width,h=mini.height,cx=w/2,cz=h/2,range=32,scale=Math.min(w,h)/(range*2);\n  ctx.clearRect(0,0,w,h);\n  if(p){\n   indoorMap(ctx,w,h,p);hint.hidden=false;\n   if(I.atExit(s))hint.textContent='Interact · Exit '+p.building.name;\n   else if(I.nearLoot(s))hint.textContent=s.world.expeditionLoot?.claimed?.['b:'+p.building.id]?p.stash.label+' · Searched':'Interact · Search '+p.stash.label;\n   else hint.textContent=p.building.name;\n   return;\n  }\n  ctx.fillStyle='#26382f';ctx.fillRect(0,0,w,h);\n  const q=(x,z)=>[cx+(x-s.x)*scale,cz+(z-s.z)*scale];\n  ctx.strokeStyle='#859184';ctx.lineWidth=5.7*scale;ctx.beginPath();\n  const period=WorldMapScenery.roadPeriod(map);for(let x=Math.ceil((s.x-range)/period)*period;x<=s.x+range;x+=period){const u=q(x,s.z)[0];ctx.moveTo(u,0);ctx.lineTo(u,h);}\n  for(let z=Math.ceil((s.z-range)/period)*period;z<=s.z+range;z+=period){const v=q(s.x,z)[1];ctx.moveTo(0,v);ctx.lineTo(w,v);}\n  ctx.stroke();\n  for(const site of A.sites(s,range*1.45)){\n   if(site.kind==='wreck')continue;\n   const [x,z]=q(site.x,site.z);ctx.fillStyle=site.searched?'#737b73':site.facility==='hospital'?'#db898c':site.facility==='military'?'#a9bd88':site.facility==='mall'?'#b7a3d7':site.landmark?'#e1bf75':'#e7dabb';\n   ctx.fillRect(x-site.w*scale/2,z-site.d*scale/2,site.w*scale,site.d*scale);\n  }\n  ctx.save();ctx.translate(cx,cz);ctx.rotate(Math.atan2(facing.x,-facing.z));ctx.fillStyle='#b9eab1';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(0,2);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();\n  ctx.fillStyle='#d8e4d6';ctx.font='9px system-ui';ctx.textAlign='center';ctx.fillText('N',cx,10);\n  const site=A.near(s),next=A.sites(s,40).find(q=>!q.searched&&q.kind!=='wreck');\n  const visible=site?.kind!=='wreck'&&(!!site||!!next);\n  hint.hidden=!visible;\n  if(!visible)hint.textContent='';\n  else if(site)hint.textContent='Interact · Enter '+site.name;\n  else if(next)hint.textContent=next.name+' · '+Math.round(next.distance)+' m';\n };\n})();\n")
# Enterable expedition buildings: preserve an exact outside checkpoint during interior exploration.
p=r/'map-expedition.js'
edit(p,"const runtime=new WeakMap();","const runtime=new WeakMap();\nconst interior=()=>node?require('./expedition-interior.js'):root.WorldExpeditionInterior;")
edit(p,"if(e==null)return true;","if(e==null)return !s?.world?.expeditionInterior;")
edit(p,"&&outside(J.current(s.world.mapJourney));","&&outside(J.current(s.world.mapJourney))&&(!interior()||interior().valid(s));")
edit(p,"if(active(s)){\n  const c=control(s);","if(active(s)){\n  if(interior()?.active(s))return false;\n  const c=control(s);")
edit(p,"function back(s){\n if(!active(s))return false;","function back(s){\n if(!active(s)||interior()?.active(s))return false;")
edit(p,"function move(s,x,z,dt){\n if(!active(s))return false;","function move(s,x,z,dt){\n if(!active(s))return false;\n if(interior()?.active(s))return interior().move(s,x,z,dt);")
edit(p,"function prepare(s){\n if(!active(s))return false;","function prepare(s){\n if(!active(s))return false;\n if(interior()?.active(s))return interior().prepare(s);")
edit(p,"function blocked(s,x,z){if(!outside({x,z}))","function blocked(s,x,z){if(interior()?.active(s))return interior().blocked(s,x,z);if(!outside({x,z}))")
p=r/'save-audit.js'
edit(p,"if(!w?.mapExpedition?.active)return number(s?.x,-48,48)&&number(s?.z,-48,48);","if(!w?.mapExpedition?.active)return !w?.expeditionInterior&&number(s?.x,-48,48)&&number(s?.z,-48,48);")
edit(p," const p=J.current(q);\n return !!p"," const I=typeof module!=='undefined'?require('./expedition-interior.js'):root.WorldExpeditionInterior;\n if(I?.active(s))return I.valid(s);\n const p=J.current(q);\n return !!p")
p=r/'expedition-content.js'
edit(p,"function near(s){return sites(s,REACH)[0]||null;}","const interior=()=>node?require('./expedition-interior.js'):root.WorldExpeditionInterior;\nfunction near(s){return interior()?.active(s)?null:sites(s,REACH)[0]||null;}")
edit(p," const v=sites(s,REACH).find(q=>q.id===id);"," const I=interior();let v;\n if(I?.active(s)){\n   const p=I.current(s),b=p?.building;\n   if(!I.valid(s)||!b||id!=='b:'+b.id||!I.nearLoot(s))return {ok:false,text:'Approach the storage inside this building.'};\n   v={id,kind:'building',facility:b.kind,landmark:!!b.landmark,name:b.name,cell:[Math.floor(b.x/W.SIZE),Math.floor(b.z/W.SIZE)],searched:!!s.world.expeditionLoot?.claimed?.[id]};\n }else v=sites(s,REACH).find(q=>q.id===id);")
p=r/'index.html'
edit(p,'<script src="map-expedition.js"></script>','<script src="map-expedition.js"></script><script src="expedition-interior.js"></script>')
p=r/'map-expedition-ui.js'
edit(p,"if(WorldExpedition.back(s)){persist();closePanel();}","if(WorldExpedition.back(s)){persist();closePanel();}else toast('Exit the building before returning to town.');")
edit(p,"if(WorldExpedition.begin(s,i)){persist();closePanel();}else toast('Unable to enter wilderness.');","if(WorldExpedition.begin(s,i)){persist();closePanel();}else toast('Exit the building before traveling.');")

INTERIOR_RENDERER="// The room is a true 3D model built at the actual facility footprint.\nfunction makeExpeditionInterior(st,p){\n const b=p.building,c=p.style,local=new T.Group();local.position.set(b.x,p.ground,b.z);world.add(local);\n const mats=materials.nfRoomPalette??=new Map();\n function mat(color,metal=0){const key=color+':'+metal;let m=mats.get(key);if(!m){m=new T.MeshStandardMaterial({color,roughness:metal?.56:.93,metalness:metal});mats.set(key,m);}return m;}\n const floor=mat(c.base),wall=mat(c.wall),accent=mat(c.accent),edge=mat(0x615c51),metal=mat(0x8b9897,.22),ivory=mat(0xd1cfc0),black=mat(0x343b37),wood=mat(0x897258),darkwood=mat(0x615440),paper=mat(0xbaaa8f),soft=mat(0x869a8f),red=mat(0xa2584e),green=mat(0x738d6b);\n const B=(m,x,y,z,w,h,d)=>box(local,m,x,y,z,w,h,d);\n // The dark foundation is visible beyond the cutaway; no scenery from the town leaks through.\n B(mat(0x303b37),0,-.29,0,b.w+2,.32,b.d+2);\n B(edge,0,-.10,0,b.w+.30,.20,b.d+.30);\n B(floor,0,-.012,0,b.w,.055,b.d);\n const tex=materials.nfRoomFloorMaps??=new Map(),floorKey=c.floor+':'+p.variant;\n let texture=tex.get(floorKey);\n if(!texture){\n  const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');\n  const rand=seeded((p.variant+1)*17213);\n  g.fillStyle=c.floor==='wood'?'#c3b090':c.floor==='concrete'?'#d6d5c8':'#ddd9cf';g.fillRect(0,0,128,128);\n  if(c.floor==='wood'){\n   for(let k=0;k<8;k++){g.fillStyle=k%2?'#c8b696':'#b6a587';g.fillRect(k*16,0,16,128);g.fillStyle='#827963';g.fillRect(k*16,0,1,128);g.fillRect(k*16,k%2?61:105,16,1);}\n   for(let k=0;k<140;k++){g.fillStyle='rgba(90,68,47,.15)';g.fillRect(rand()*128,rand()*128,.7,3+rand()*15);}\n  }else if(c.floor==='tile'){\n   for(let j=0;j<4;j++)for(let k=0;k<4;k++){g.fillStyle=(k+j+p.variant)%2?'#c9c9be':'#dddcd0';g.fillRect(k*32,j*32,32,32);g.strokeStyle='#969991';g.strokeRect(k*32+.5,j*32+.5,31,31);}\n  }else for(let k=0;k<1200;k++){g.fillStyle=k%2?'rgba(104,107,99,.12)':'rgba(244,244,228,.17)';g.fillRect(rand()*128,rand()*128,1+rand()*2,1+rand()*2);}\n  texture=new T.CanvasTexture(cv);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace;texture.repeat.set(3,3);tex.set(floorKey,texture);\n }\n const fkey='floor:'+floorKey+':'+c.base;let fm=mats.get(fkey);\n if(!fm){fm=new T.MeshStandardMaterial({map:texture,color:c.base,roughness:.96});mats.set(fkey,fm);}\n const plane=new T.Mesh(new T.PlaneGeometry(b.w-.12,b.d-.12),fm);plane.rotation.x=-Math.PI/2;plane.position.y=.021;plane.receiveShadow=true;local.add(plane);\n // A cutaway shell: rear walls show fixtures and doors, front walls remain below eye height.\n const wh=1.9,low=.32,bw=b.w/2,bd=b.d/2;\n B(wall,0,wh/2,-bd,b.w+.16,wh,.16);B(wall,-bw,wh/2,0,.16,wh,b.d);\n B(wall,bw,low/2,0,.16,low,b.d);\n for(const side of [-1,1]){const len=(b.w-1.15)/2;B(wall,side*(.575+len/2),low/2,bd,len,low,.16);}\n B(edge,0,.11,-bd+.10,b.w,.22,.065);B(edge,-bw+.10,.11,0,.065,.22,b.d);\n B(accent,0,.87,-bd+.09,b.w-.30,.17,.055);B(accent,-bw+.09,.87,0,.055,.17,b.d-.26);\n // Entry threshold and small, open jambs show the usable doorway rather than an on-screen marker.\n B(metal,0,.035,bd-.06,1.12,.055,.31);\n for(const side of [-1,1])B(darkwood,side*.61,.39,bd,.12,.78,.17);\n const panes=Math.max(1,Math.floor(b.w/3.5));\n for(let k=0;k<panes;k++){const x=-bw+b.w*(k+.5)/panes;B(darkwood,x,1.36,-bd+.09,1.04,.8,.075);B(mat(0x758c8e),x,1.36,-bd+.14,.88,.62,.045);B(ivory,x,1.36,-bd+.166,.035,.62,.025);B(ivory,x,1.36,-bd+.166,.88,.035,.025);}\n // The same prop footprints are authoritative collision, interaction and visual positions.\n const stackColors=[paper,accent,ivory,green,wood];\n for(let i=0;i<p.props.length;i++){\n  const q=p.props[i],x=q.x-b.x,z=q.z-b.z,w=q.w,d=q.d,S=q.side,front=x-S*w*.5;\n  if(['bed','bunk'].includes(q.type)){\n   const h=q.type==='bunk'?1.18:.53;\n   for(const side of [-1,1])for(const end of [-1,1])B(metal,x+side*w*.4,h*.5,z+end*d*.4,.08,h,.08);\n   B(metal,x,h-.13,z,w,.13,d);B(ivory,x,h,z,w*.94,.16,d*.93);B(soft,x,h+.095,z+d*.12,w*.9,.04,d*.65);B(ivory,x,h+.16,z-d*.36,w*.59,.12,d*.22);\n   if(q.type==='bunk'){B(metal,x,.37,z,w,.15,d);B(soft,x,.49,z,w*.92,.15,d*.9);for(let j=0;j<4;j++)B(metal,front,.24+j*.24,z+d*.39,.06,.05,d*.22);}\n  }else if(['medcabinet','armory','locker','fridge','closet','cupboard'].includes(q.type)){\n   const tall=q.type==='cupboard'?.95:q.type==='medcabinet'?1.34:1.55;\n   const body=q.type==='armory'||q.type==='locker'?accent:q.type==='cupboard'||q.type==='closet'?wood:ivory;\n   B(body,x,tall/2,z,w,tall,d);\n   const doors=Math.max(1,Math.round(d/.62));for(let j=0;j<doors;j++){\n    const zz=z-d/2+(j+.5)*d/doors;\n    B(q.type==='fridge'?mat(0x758985):body,front-S*.016,tall*.54,zz,.035,tall*.73,d/doors-.055);\n    B(black,front-S*.065,tall*.56,zz+d/doors*.31,.055,.16,.045);\n    if(q.type==='armory'||q.type==='locker')for(let k=0;k<3;k++)B(black,front-S*.038,tall*.82-k*.07,zz,.024,.025,d/doors*.45);\n    if(q.type==='medcabinet'){B(red,front-S*.041,tall*.81,zz,.024,.23,.055);B(red,front-S*.041,tall*.81,zz,.024,.055,.23);}\n   }\n   B(metal,x,.07,z,w*.84,.14,d*.85);\n  }else if(['shelf','sorting','toolrack','clothes','display'].includes(q.type)){\n   const h=q.type==='display'?.83:1.52,levels=q.type==='clothes'?2:3;\n   for(const s of [-1,1])for(const t of [-1,1])B(metal,x+s*w*.44,h/2,z+t*d*.45,.065,h,.065);\n   for(let k=0;k<levels;k++){\n    const y=.17+k*(h-.22)/levels;B(q.type==='sorting'?wood:metal,x,y,z,w,.075,d);\n    const n=Math.max(2,Math.floor(d/.3));\n    for(let j=0;j<n;j++){\n     const zz=z-d*.42+(j+.5)*d*.84/n,col=stackColors[(i+j+k+p.variant)%stackColors.length],height=.13+((i+2*j+k+p.variant)%4)*.045;\n     if(q.type==='clothes'){B(col,x,y+.32,zz,w*.57,.48,.10);continue;}\n     B(col,x+S*w*.10,y+height*.5+.045,zz,w*.61,height,d*.70/n);\n     if((j+k)%3===0)B(ivory,x-S*w*.21,y+height*.51+.045,zz,.018,.065,d*.33/n);\n    }\n   }\n   B(metal,x,h,z,w,.06,d);\n  }else if(['crate','parcel','pallet'].includes(q.type)){\n   B(darkwood,x,.06,z,w,.12,d);\n   for(let k=0;k<Math.max(2,Math.round(d/.47));k++){\n    const n=Math.max(2,Math.round(d/.47)),zz=z-d*.42+(k+.5)*d*.84/n,hh=.35+((i+k+p.variant)%3)*.15;\n    B(q.type==='parcel'?paper:wood,x,hh/2+.13,zz,w*.84,hh,d*.75/n);\n    B(q.type==='parcel'?ivory:darkwood,x,hh+.14,zz,w*.22,.035,d*.75/n);\n    B(darkwood,x-S*w*.43,hh*.67,zz,.035,.04,d*.37/n);\n   }\n  }else if(['sofa','bench'].includes(q.type)){\n   const cush=q.type==='sofa'?soft:wood;B(darkwood,x,.19,z,w*.86,.36,d*.94);B(cush,x,.43,z,w*.92,.17,d*.94);B(cush,x+S*w*.38,.72,z,w*.22,.54,d);\n   for(const side of [-1,1])B(cush,x,.56,z+side*d*.44,w*.87,.28,.14);\n  }else{\n   // Counter / desk / sink / workbench with tabletop, cupboard doors, tools or registers.\n   B(q.type==='medicalcart'?metal:wood,x,.39,z,w*.87,.78,d*.9);B(ivory,x,.83,z,w,.10,d);\n   const n=Math.max(1,Math.round(d/.68));\n   for(let j=0;j<n;j++){const zz=z-d/2+(j+.5)*d/n;B(q.type==='medicalcart'?metal:darkwood,front,.40,zz,.035,.61,d/n-.06);B(metal,front-S*.035,.59,zz,.04,.05,d/n*.32);}\n   if(['reception','counter'].includes(q.type)){B(black,x,.94,z-d*.28,w*.45,.16,.35);B(metal,x,1.11,z-d*.31,w*.37,.22,.14);B(paper,x,.91,z+d*.27,w*.42,.025,.24);}\n   else if(q.type==='sink'){B(metal,x,.89,z,w*.68,.045,d*.51);B(black,x,.918,z,w*.50,.018,d*.37);B(metal,x+S*w*.30,1.04,z,.065,.25,.065);}\n   else{B(red,x,.94,z-d*.21,w*.45,.13,d*.21);B(metal,x,.90,z+d*.29,w*.36,.05,.18);}\n  }\n }\n // Stripes, signage colors, and rugs are attached to the surface, not extra obstacles.\n if(c.floor==='wood'){B(accent,0,.045,0,Math.min(1.1,b.w*.25),.02,Math.min(2.1,b.d*.42));B(ivory,0,.055,-.96,Math.min(1.05,b.w*.23),.008,.035);}\n if(b.kind==='hospital'||b.kind==='military'||b.kind==='industrial'){for(const side of [-1,1])B(accent,side*.58,.043,0,.07,.012,b.d*.72);}\n local.userData.nfRoomFurniture=p.props.length;world.userData.nfInteriorTrim=p.props.length;\n world.userData.nfInteriorId=b.id;world.userData.nfCabinet=true;\n batchStatic(local);\n status.expeditionInterior={id:b.id,name:b.name,kind:b.kind,furniture:p.props.length,style:c.floor};\n status.streamedChunks=0;status.chunkKeys=[];status.chunkTarget=0;status.occludedBuildings=0;\n}\n"
p=Path('project/tools/visual-runtime.mjs')
# Add real geometry without modifying old town rooms.
a='function resetWorld(state,L,open){'
edit(p,a,INTERIOR_RENDERER+'\n'+a+'''
 const regionalRoom=window.WorldExpeditionInterior?.current(state);
 status.expeditionInterior=null;
 if(regionalRoom&&window.WorldExpeditionInterior.valid(state)){
   if(world)disposeScene(world);
   world=new T.Group();scene.add(world);
   makeExpeditionInterior(state,regionalRoom);return;
 }
''')
edit(p,"function streamWorld(st,L,open,initial=false){\n   if(!world)return;","function streamWorld(st,L,open,initial=false){\n   if(!world||window.WorldExpeditionInterior?.active(st))return;")
edit(p,"(window.WorldExpedition?.active(st)?'expedition-'+st.world.mapJourney.map:'town');if(key!==worldKey)","(window.WorldExpedition?.active(st)?'expedition-'+st.world.mapJourney.map:'town')+':'+(window.WorldExpeditionInterior?.current(st)?.building.id||'outdoors');if(key!==worldKey)")
edit(p,"const terrainY=window.WorldExpedition?.active(st)?","const terrainY=window.WorldExpeditionInterior?.active(st)?(window.WorldExpeditionInterior.current(st)?.ground||0)+.05:window.WorldExpedition?.active(st)?")
edit(p,"const surfaceY=window.WorldExpedition?.active(st)?","const surfaceY=window.WorldExpeditionInterior?.active(st)?window.WorldExpeditionInterior.current(st)?.ground||0:window.WorldExpedition?.active(st)?")
edit(p,"const halfHeight=(open?5.9:8.3)*zoom;","const halfHeight=(window.WorldExpeditionInterior?.active(st)?5.7:open?5.9:8.3)*zoom;")
edit(p,"updateWeatherArt(st,open,n,window.NFOptions?.graphics()?.preset||'balanced',loadFactor);","updateWeatherArt(st,open||window.WorldExpeditionInterior?.active(st),n,window.NFOptions?.graphics()?.preset||'balanced',loadFactor);")
edit(p,"const indirect=window.WorldAtmosphere.indirect(st.clock,window.Simulation.init(st.world).weather,!!open);","const indirect=window.WorldAtmosphere.indirect(st.clock,window.Simulation.init(st.world).weather,!!open||!!window.WorldExpeditionInterior?.active(st));")

Path('project/tests/worlds-expedition-interior.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst path='../android/app/src/main/assets/';\nconst G=require(path+'game.js'),W=require(path+'worlds.js'),S=require(path+'save-audit.js'),E=require(path+'map-expedition.js'),J=require(path+'map-journey.js'),A=require(path+'expedition-content.js'),I=require(path+'expedition-interior.js'),M=require(path+'map-scenery.js');\nfunction initial(map,b,seed=42){\n const s=G.initial();s.world=W.newWorld('apocalypse',seed);s.world.sandbox=true;s.regions={};assert(E.begin(s,map));\n const q=J.arrival(map,s.world.mapJourney.seed,b.door);assert(q);const loaded=JSON.parse(JSON.stringify(s));Object.assign(loaded,q);loaded.world.mapJourney.positions[map]={...q};assert(E.prepare(loaded));return loaded;\n}\nfunction walk(s,p){\n for(let j=0;j<300;j++){\n  const dx=p.x-s.x,dz=p.z-s.z;if(Math.hypot(dx,dz)<.12)return;\n  assert(E.move(s,dx,dz,.1));\n }throw Error('Room path blocked '+JSON.stringify([s.x,s.z,p]));\n}\ntest('every facility type has reachable door and storage with collision-authoritative furniture footprints',()=>{\n const types=new Set(),styles=new Set();\n for(let map=0;map<3;map++)for(const seed of [0,1,42,123456,2147483647])for(const b of M.landmarks(map)){\n  const p=I.lookup(map,seed,b.id);assert(p,b.id);types.add(b.kind);styles.add(p.style.floor);\n  assert(!I.solid(p,p.entry.x,p.entry.z));assert(!I.solid(p,p.access.x,p.access.z));\n  assert(p.props.length>=2);assert(p.stash.loot);for(const q of p.props)assert(I.solid(p,q.x,q.z),q.type);\n  for(let i=0;i<=50;i++){const t=i/50,x=p.entry.x+(p.access.x-p.entry.x)*t,z=p.entry.z+(p.access.z-p.entry.z)*t;assert(!I.solid(p,x,z),b.id);}\n }assert(types.size>=8);assert(styles.size>=2);\n // Real, generated houses and industrial sites also receive usable rooms.\n let n=0;for(let m=0;m<3;m++)for(let i=5;i<16;i++)for(let j=5;j<16;j++)for(const b of M.generate(m,i,j,42).buildings){const p=I.lookup(m,42,b.id);assert(p);assert(!I.solid(p,p.entry.x,p.entry.z));assert(!I.solid(p,p.access.x,p.access.z));for(let k=0;k<=16;k++){const t=k/16;assert(!I.solid(p,p.entry.x+(p.access.x-p.entry.x)*t,p.entry.z+(p.access.z-p.entry.z)*t),b.id);}n++;}assert(n>100);\n});\ntest('enter, walk, save, search, reopen, leave and return to town without duplicating facility supplies',()=>{\n const b=M.landmarks(2).find(q=>q.kind==='hospital'),s=initial(2,b),outside={x:s.x,z:s.z};\n assert(I.enter(s,b.id));assert(I.active(s));assert(I.valid(s));assert(S.valid(s));assert(!E.begin(s,1));assert(!E.back(s));\n assert(!A.scavenge(s,'b:'+b.id).ok,'Cannot search from doorway');\n let p=I.current(s);walk(s,p.access);assert(I.nearLoot(s));assert(S.valid(s));\n const got=A.scavenge(s,'b:'+b.id);assert(got.ok);assert(s.inventory.medkit&&s.inventory.bandage);assert(S.valid(s));\n const saved=JSON.parse(JSON.stringify(s));assert(I.valid(saved));assert(E.prepare(saved));assert(S.valid(saved));assert.equal(saved.x,s.x);assert.equal(saved.z,s.z);\n assert(!A.scavenge(saved,'b:'+b.id).ok);assert.equal(saved.inventory.medkit,s.inventory.medkit);\n assert(!I.leave(saved));walk(saved,p.entry);assert(I.atExit(saved));assert(I.leave(saved));assert.deepEqual({x:saved.x,z:saved.z},outside);assert(S.valid(saved));assert(E.back(saved));assert(S.valid(saved));\n});\ntest('reject forged interiors, incorrect checkpoints and movement through furniture or walls',()=>{\n const b=M.landmarks(1).find(q=>q.kind==='military'),s=initial(1,b);assert(I.enter(s,b.id));\n const p=I.current(s);const bad=JSON.parse(JSON.stringify(s));bad.world.expeditionInterior.id='map2_8_8_l0';assert(!I.valid(bad));assert(!S.valid(bad));\n const bad2=JSON.parse(JSON.stringify(s));bad2.world.mapJourney.positions[1]={x:500,z:500};assert(!S.valid(bad2));\n const bad3=JSON.parse(JSON.stringify(s));Object.assign(bad3,{x:p.stash.x,z:p.stash.z});bad3.world.expeditionInterior.position={x:bad3.x,z:bad3.z};assert(!S.valid(bad3));\n for(let k=0;k<100;k++)E.move(s,0,1,.1);assert(!I.blocked(s,s.x,s.z));assert(s.z<=b.z+b.d/2-.48);\n const stale=G.initial();stale.world=W.newWorld('apocalypse',42);stale.world.expeditionInterior={version:1};assert(!E.valid(stale));assert(!S.valid(stale));\n});\n")
Path('project/tests/worlds-wreck-markers.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');\nconst ui=fs.readFileSync(path.join(__dirname,'../android/app/src/main/assets/expedition-content-ui.js'),'utf8');\ntest('wrecks are not automatically marked but remain searchable with Interact',()=>{\n const wreck={id:'w:0:8:8',kind:'wreck',name:'Abandoned truck',distance:10,x:6,z:8};\n const hospital={id:'b:map0_8_8',kind:'building',facility:'hospital',name:'Clinic',distance:14,x:14,z:0,w:6,d:6};\n const state={world:{mapJourney:{map:0}},x:0,z:0},rects=[],messages=[];\n let nearby=null,sites=[wreck],hint,claimed=null;\n const ctx=new Proxy({}, {get(obj,key){if(key==='fillRect')return (...args)=>rects.push(args);return obj[key]??(()=>{});}});\n const el={gather:{},minimap:{getContext:()=>ctx,width:100,height:100},search:{}};\n const A={near:()=>nearby,sites:()=>sites,scavenge:(s,id)=>{claimed=id;return {ok:true,text:'Recovered supplies'};}};\n const context={window:{WorldExpeditionContent:A,WorldExpedition:{active:()=>true},WorldExpeditionInterior:{active:()=>false}},document:{createElement:()=>({hidden:true,textContent:''}),body:{append:x=>hint=x}},$:id=>el[id],paused:false,s:state,toast:x=>messages.push(x),persist:()=>true,Expansion:{log(){}},updateHUD(){},lastHUD:0,WorldMapScenery:{roadPeriod:()=>192},facing:{x:0,z:1}};\n vm.createContext(context);vm.runInContext(ui,context);\n context.updateHUD(1000);\n assert.equal(hint.hidden,true);assert.equal(hint.textContent,'');assert.equal(rects.length,1,'only background, no wreck marker');\n nearby=wreck;wreck.distance=1;context.updateHUD(1200);\n assert.equal(hint.hidden,true);\n el.gather.onclick();assert.equal(claimed,wreck.id);assert.equal(messages.at(-1),'Recovered supplies');\n nearby=null;sites=[wreck,hospital];rects.length=0;context.updateHUD(1400);\n assert.equal(rects.length,2,'only background and hospital');assert.equal(hint.hidden,false);assert.match(hint.textContent,/Clinic/);assert.doesNotMatch(hint.textContent,/Abandoned/);\n});\n")

# Different road furniture, landforms and physically solid props for each biome.
REGION_DETAILS="// Deterministic, collision-authoritative roadside furniture and landscape props.\nfunction details(map,i,j,seed,cell=generate(map,i,j,seed),cars=wrecks(map,i,j,seed)){\n if(![map,i,j,seed].every(Number.isFinite)||map<0||map>2)return [];\n const out=[],key=seedFor(map,seed),originX=i*SIZE,originZ=j*SIZE;\n const h=(k,s)=>W.hash(i*29+k,j*43-k,key+s);\n const add=(x,z,kind,w,d,yaw=0)=>{\n  if(!inside(x,z,2)||x-w/2<originX+.25||x+w/2>originX+SIZE-.25||z-d/2<originZ+.25||z+d/2>originZ+SIZE-.25)return false;\n  if(road(x,z,map)<roadWidth(map)+Math.max(w,d)/2+.24)return false;\n  if(cell.buildings.some(b=>Math.abs(x-b.x)<(w+b.w)/2+.6&&Math.abs(z-b.z)<(d+b.d)/2+.6||Math.abs(x-b.door.x)<w/2+1.45&&Math.abs(z-b.door.z)<d/2+2.25))return false;\n  if(cars.some(b=>Math.abs(x-b.x)<(w+b.w)/2+.55&&Math.abs(z-b.z)<(d+b.d)/2+.55)||cell.trees.some(t=>Math.hypot(x-t[0],z-t[1])<Math.max(w,d)*.65+.75)||out.some(b=>Math.abs(x-b.x)<(w+b.w)/2+.65&&Math.abs(z-b.z)<(d+b.d)/2+.65))return false;\n  out.push({x,z,kind,w,d,yaw});return true;\n };\n // Urban sidewalks: the tall lamp or sign is anchored outside the road, not on the navigation surface.\n if(map===2){\n  const period=roadPeriod(map);\n  for(const vertical of [true,false]){\n   const start=vertical?originX:originZ,along=vertical?originZ:originX;\n   for(const edge of [start,start+SIZE]){\n    if(Math.abs(edge-Math.round(edge/period)*period)>.001)continue;\n    const s=edge===start?1:-1,offset=roadWidth(map)+1.30;\n    for(let k=0;k<2;k++){\n     const t=along+6+k*11+h(k,847)*3;\n     if(Math.abs(t-Math.round(t/period)*period)<7)continue;\n     const x=vertical?edge+s*offset:t,z=vertical?t:edge+s*offset;\n     const kind=k===0?'streetlight':h(k+4,849)>.42?'newsbox':'bollard';\n     add(x,z,kind,.35,.35,vertical?0:Math.PI/2);\n    }\n   }\n  }\n }\n const count=map===2?6:map===0&&cell.theme==='farm'?5:3;\n for(let k=0;k<count*3&&out.length<count+(map===2?4:0);k++){\n  const x=originX+2+h(k,901)*(SIZE-4),z=originZ+2+h(k,903)*(SIZE-4),n=h(k,911),vertical=h(k,918)>.5;\n  const dist=road(x,z,map);\n  if(map===2&&dist>17&&!cell.buildings.length||map===0&&cell.theme!=='farm'&&dist>12||map===1&&dist<4.5)continue;\n  let kind,w,d;\n  if(map===2){\n   kind=n<.27?'dumpster':n<.52?'bench':n<.75?'planter':'utilitybox';\n   [w,d]=kind==='dumpster'?[1.25,.78]:kind==='bench'?[1.30,.42]:kind==='planter'?[.8,.8]:[.56,.48];\n  }else if(map===0){\n   kind=cell.theme==='farm'?(n<.65?'haybale':'woodpile'):n<.45?'woodpile':n<.70?'stonewall':'mailbox';\n   [w,d]=kind==='haybale'?[1.10,.85]:kind==='woodpile'?[1.20,.72]:kind==='stonewall'?[1.30,.45]:[.37,.37];\n  }else{\n   kind=n<.64?'boulder':n<.83?'drywood':'watertank';\n   [w,d]=kind==='boulder'?[.9+n*.8,.68+n*.7]:kind==='drywood'?[.95,.4]:[.94,.94];\n  }\n  add(x,z,kind,vertical?d:w,vertical?w:d,vertical?Math.PI/2:0);\n }\n return out;\n}\n// Road markings only at an actual urban intersection. Assign each junction to one owner tile.\nfunction junctionPaint(map,i,j,seed){\n if(map!==2)return [];\n const x=i*SIZE,z=j*SIZE,p=roadPeriod(map);\n if(!inside(x,z,7)||Math.abs(x-Math.round(x/p)*p)>.001||Math.abs(z-Math.round(z/p)*p)>.001)return [];\n const out=[];\n for(const s of [-1,1])for(let k=0;k<6;k++){\n  const t=-2.25+k*.90,wear=W.hash(i+k,j+s,seed+911);\n  if(wear<.08)continue;\n  out.push({x:x+t,z:z+s*3.75,w:.38,d:.92,wear});\n  out.push({x:x+s*3.75,z:z+t,w:.92,d:.38,wear});\n }\n return out;\n}\n"
p=r/'map-scenery.js'
a='const api={generate,theme,road,collision,elevation,surface,cover,architecture,roadside,wrecks,roadPaint,biome,roadPeriod,roadWidth,landmarks};'
edit(p,a,REGION_DETAILS+'\n'+a.replace('landmarks};','landmarks,details,junctionPaint};'))
# The same stable decoration is used by the broad phase and the renderer.
edit(p,"const c=generate(m,a,b,seed);\n   for(const v of wrecks(m,a,b,seed))","const c=generate(m,a,b,seed),cars=wrecks(m,a,b,seed);\n   for(const v of [...cars,...details(m,a,b,seed,c,cars)])")

REGION_ART="function dressExpeditionDetails(group,map,i,j,seed){\n const art=window.WorldMapScenery,items=art.details(map,i,j,seed),paint=art.junctionPaint(map,i,j,seed),m=materials.nfStreetDetails??=new Map();\n const mat=(col,metal=0)=>{const k=col+':'+metal;let q=m.get(k);if(!q){q=new T.MeshStandardMaterial({color:col,roughness:metal?.62:.97,metalness:metal});m.set(k,q);}return q;};\n const steel=mat(0x767f77,.20),dark=mat(0x434b45),concrete=mat(0x9b9c91),wood=mat(0x836e52),olive=mat(0x6d765c),rust=mat(0x896249),hay=mat(0xb2a06f),tan=mat(0x947750),cream=mat(0xb8b9b0),blue=mat(0x5c7986);\n for(const q of items){\n  const p=new T.Group();p.position.set(q.x,art.surface(map,seed,q.x,q.z),q.z);p.rotation.y=q.yaw;\n  const w=q.yaw?q.d:q.w,d=q.yaw?q.w:q.d,B=(ma,x,y,z,a,b,c)=>box(p,ma,x,y,z,a,b,c);\n  switch(q.kind){\n   case 'streetlight':\n    B(concrete,0,.08,0,.32,.16,.32);cylinder(p,steel,0,1.50,0,.065,2.84,.065);B(steel,.22,2.91,0,.48,.08,.09);B(dark,.47,2.88,0,.28,.13,.18);B(cream,.47,2.81,0,.23,.018,.13);break;\n   case 'newsbox':\n    B(blue,0,.48,0,.34,.87,.33);B(dark,0,.76,.178,.28,.20,.035);B(cream,0,.50,.180,.17,.10,.025);B(steel,0,.065,0,.34,.12,.33);break;\n   case 'bollard':\n    cylinder(p,steel,0,.45,0,.105,.9,.105);cylinder(p,cream,0,.72,0,.108,.10,.108);B(concrete,0,.045,0,.30,.09,.30);break;\n   case 'dumpster':\n    B(dark,0,.14,0,w*.82,.22,d*.87);B(olive,0,.48,0,w*.94,.61,d*.91);B(dark,0,.83,0,w,.12,d);for(const side of [-1,1]){B(steel,side*w*.36,.45,d*.465,.08,.49,.045);B(dark,side*w*.35,.10,-d*.34,.15,.19,.15);}B(steel,0,.56,d*.49,w*.64,.07,.04);break;\n   case 'bench':\n    for(const side of [-1,1]){B(steel,side*w*.37,.21,0,.09,.42,d*.87);B(steel,side*w*.37,.62,-d*.40,.07,.53,.065);}\n    for(let k=0;k<3;k++){B(wood,0,.44,(k-1)*d*.31,w,.075,d*.27);B(wood,0,.58+k*.11,-d*.43,w,.075,.07);}break;\n   case 'planter':\n    B(concrete,0,.20,0,w,.4,d);B(dark,0,.41,0,w*.82,.035,d*.82);for(let k=0;k<5;k++){const a=k*2.4;shape(p,leafGeo,k%2?materials.leafDark:materials.leafLight,Math.cos(a)*w*.23,.50,Math.sin(a)*d*.23,.25,.21,.26,a);}break;\n   case 'utilitybox':\n    B(concrete,0,.075,0,w,.15,d);B(olive,0,.45,0,w*.88,.72,d*.84);B(steel,0,.79,0,w,.08,d);B(cream,0,.56,d*.44,w*.41,.16,.026);B(dark,w*.31,.43,d*.45,.045,.10,.025);break;\n   case 'haybale':\n    // Round bales with visible binding lines instead of identical cuboid scenery.\n    {const b=cylinder(p,hay,0,w*.37,0,d*.48,w*.92,d*.48);b.rotation.z=Math.PI/2;\n     for(const side of [-1,1]){const ring=cylinder(p,tan,side*w*.32,w*.37,0,d*.487,.055,d*.487);ring.rotation.z=Math.PI/2;}}\n    break;\n   case 'woodpile':\n    for(let row=0;row<2;row++)for(let k=0;k<3-row;k++){const z=(k-(2-row)/2)*d*.26,log=cylinder(p,wood,0,.09+row*.16,z,d*.16,w*.91,d*.16);log.rotation.z=Math.PI/2;const end=cylinder(p,tan,w*.46,.09+row*.16,z,d*.145,.032,d*.145);end.rotation.z=Math.PI/2;}break;\n   case 'stonewall':\n    for(let row=0;row<2;row++)for(let k=0;k<3;k++)shape(p,boxGeo,k%2?concrete:steel,(k-1)*w*.30,.12+row*.22,0,w*.30,.22,d*.88,(row%2)*.06);break;\n   case 'mailbox':\n    B(wood,0,.41,0,.09,.82,.09);B(steel,0,.83,0,w*.88,.22,d*.92);B(dark,0,.94,0,w,.045,d);B(rust,w*.44,.90,0,.035,.22,.04);break;\n   case 'boulder':\n    shape(p,leafGeo,tan,0,.32,0,w*.55,.52,d*.56,.3);shape(p,sphereGeo,rust,w*.16,.22,-d*.20,w*.23,.27,d*.25,.1);break;\n   case 'drywood':\n    {const log=cylinder(p,wood,0,.11,0,d*.28,w*.96,d*.28);log.rotation.z=Math.PI/2;beam(p,wood,[-w*.17,.13,0],[w*.11,.42,d*.31],.055);}break;\n   case 'watertank':\n    cylinder(p,steel,0,.53,0,w*.47,1.06,d*.47);for(const yy of [.17,.83])cylinder(p,dark,0,yy,0,w*.478,.06,d*.478);B(steel,.12,1.08,0,.24,.09,.23);B(rust,0,.16,d*.47,.08,.13,.10);break;\n  }\n  group.add(p);\n }\n for(const q of paint){\n  const y=art.surface(map,seed,q.x,q.z);\n  box(group,mat(q.wear>.5?0xb9b6a9:0x898b80),q.x,y+.067,q.z,q.w,.009,q.d);\n }\n group.userData.nfStreetFurniture=items.length;group.userData.nfJunctionPaint=paint.length;\n}\nfunction regionalRoofMaterial(map,variant){\n const cache=materials.nfSurfaceRoof??=new Map(),key=map+':'+variant;\n if(cache.has(key))return cache.get(key);\n const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),rand=seeded(319+map*43+variant*23);\n g.fillStyle='#d5d1c8';g.fillRect(0,0,128,128);\n for(let k=0;k<2800;k++){g.fillStyle=k%2?'rgba(35,38,37,.14)':'rgba(255,255,255,.12)';g.fillRect(rand()*128,rand()*128,1+rand()*2,1+rand()*2);}\n for(let j=0;j<128;j+=32){g.strokeStyle='rgba(36,37,34,.36)';g.beginPath();g.moveTo(0,j+.5);g.lineTo(128,j+.5);g.stroke();for(let k=-16;k<128;k+=48){g.beginPath();g.moveTo(k+(j%64?16:0),j);g.lineTo(k+(j%64?16:0),j+32);g.stroke();}}\n for(let i=0;i<7;i++){const x=rand()*128,y=rand()*128,r=6+rand()*14,grad=g.createRadialGradient(x,y,1,x,y,r);grad.addColorStop(0,'rgba(54,61,52,.25)');grad.addColorStop(1,'rgba(54,61,52,0)');g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);}\n const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,3);tex.anisotropy=2;\n const pal=map===1?[0xb18c69,0xaa8061,0xb59b78]:[0x7e817a,0x686e70,0x79766b];\n const mat=new T.MeshStandardMaterial({color:pal[variant%3],map:tex,bumpMap:tex,bumpScale:.034,roughness:.96});cache.set(key,mat);return mat;\n}\n"
p=Path('project/tools/visual-runtime.mjs')
edit(p,'function resetWorld(state,L,open){',REGION_ART+'\nfunction resetWorld(state,L,open){')
edit(p,'const leafCards=[];',"""if(expedition)dressExpeditionDetails(group,st.world.mapJourney.map,c.i,c.j,st.world.mapJourney.seed);
const leafCards=[];""")
edit(p,"const roof=materials.nfRegionalRoof??=new T.MeshStandardMaterial({color:0x62655c,roughness:1});","const roof=regionalRoofMaterial(map,profile.variant);")
edit(p,"const shade=materials.nfAdobeRoof??=new T.MeshStandardMaterial({color:0xa57d54,roughness:1});","const shade=regionalRoofMaterial(map,profile.variant);")
edit(p,"status.roadsideDebris=[...cells.values()].reduce((n,q)=>n+(q.userData.nfRoadsideDebris||0),0);","status.roadsideDebris=[...cells.values()].reduce((n,q)=>n+(q.userData.nfRoadsideDebris||0),0);status.streetFurniture=[...cells.values()].reduce((n,q)=>n+(q.userData.nfStreetFurniture||0),0);status.junctionPaint=[...cells.values()].reduce((n,q)=>n+(q.userData.nfJunctionPaint||0),0);")

Path('project/tests/worlds-region-details.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst P='../android/app/src/main/assets/',M=require(P+'map-scenery.js'),W=require(P+'world-chunks.js'),J=require(P+'map-journey.js'),I=require(P+'expedition-interior.js');\ntest('large scenery is stable, regional, collision-authoritative and clear of roads and entrances',()=>{\n const kinds=[new Set(),new Set(),new Set()];let count=0;\n for(let map=0;map<3;map++)for(const seed of [42,103,4711])for(let i=6;i<15;i++)for(let j=6;j<15;j++){\n  const cell=M.generate(map,i,j,seed),list=M.details(map,i,j,seed);assert.deepEqual(list,M.details(map,i,j,seed));\n  assert(list.length<=10);\n  for(const d of list){\n   kinds[map].add(d.kind);count++;\n   assert(M.road(d.x,d.z,map)>=M.roadWidth(map)+Math.max(d.w,d.d)/2);\n   assert(!cell.buildings.some(b=>Math.abs(d.x-b.x)<(d.w+b.w)/2&&Math.abs(d.z-b.z)<(d.d+b.d)/2));\n   for(const b of cell.buildings)assert(!(Math.abs(d.x-b.door.x)<d.w/2+1.45&&Math.abs(d.z-b.door.z)<d.d/2+2.25));\n   if(count%12===0)assert(M.collision(map,seed,16).blocked({x:d.x,z:d.z},.35),'visible furnishing must stop movement');\n  }\n }\n assert(count>500);assert(kinds[0].has('haybale'));assert(kinds[1].has('boulder'));assert(kinds[2].has('streetlight'));assert(kinds[2].has('dumpster'));\n assert(!kinds[1].has('streetlight'));assert(!kinds[2].has('haybale'));\n for(let m=0;m<3;m++)for(const seed of [42,103,4711])for(const b of M.landmarks(m)){const p=J.arrival(m,seed,b.door);assert(p&&Math.hypot(p.x-b.door.x,p.z-b.door.z)<1.2,'facility entrance must remain open');}\n});\ntest('crosswalks are exclusive to genuine city intersections',()=>{\n let count=0;\n for(let m=0;m<3;m++)for(let i=4;i<17;i++)for(let j=4;j<17;j++){\n  const p=M.junctionPaint(m,i,j,42);assert.deepEqual(p,M.junctionPaint(m,i,j,42));\n  if(m!==2||i*W.SIZE%M.roadPeriod(m)||j*W.SIZE%M.roadPeriod(m))assert.equal(p.length,0);\n  else{assert(p.length>12);assert(p.length<=24);for(const q of p){assert(M.road(q.x,q.z,m)<=2.8);count++;}}\n }\n assert(count>100);\n});\n")

# Persistent roaming infected, actual fuel and ammunition, terrain-integrated rooms.
(r/'expedition-threats.js').write_text("(function(root){'use strict';\nconst node=typeof module!=='undefined',M=node?require('./map-scenery.js'):root.WorldMapScenery,W=node?require('./world-chunks.js'):root.WorldChunks;\nconst LIMIT=12000,MAX_ACTIVE=18,RADIUS=39,MIN_NEW=10,KEY=/^wt:([0-2]):(-?\\d+):(-?\\d+):([0-1])$/;\nconst cache=new Map(),definitions=new Map(),runtime=new WeakMap(),finite=Number.isFinite;\nconst outdoor=s=>!!s?.world?.mapExpedition?.active&&!s.world.expeditionInterior;\nconst active=s=>!!s?.world?.mapExpedition?.active;\nfunction collision(map,seed){\n const key=map+':'+seed;if(!cache.has(key)){if(cache.size>=6)cache.delete(cache.keys().next().value);cache.set(key,M.collision(map,seed,64));}return cache.get(key);\n}\nfunction defs(map,i,j,seed){\n if(![map,i,j,seed].every(Number.isFinite)||map<0||map>2)return [];\n const key=[map,seed,i,j].join(':');if(definitions.has(key))return definitions.get(key);\n const remember=out=>{if(definitions.size>=384)definitions.delete(definitions.keys().next().value);definitions.set(key,out);return out;};\n const theme=M.theme(map,i,j,seed),n=seed^Math.imul(map+1,127913),chance=W.hash(i,j,n+49111),density=map===2?(theme==='downtown'?.70:.52):map===1?.13:.29;\n if(chance>density)return remember([]);\n const count=map===2&&chance<.19?2:1,out=[],col=collision(map,seed),cell=M.generate(map,i,j,seed),sz=W.SIZE;\n for(let k=0;k<count;k++)for(let t=0;t<10;t++){\n  const u=W.hash(i*19+t+k*23,j,n+49127),v=W.hash(i,j*23+t+k*29,n+49131);\n  const x=i*sz+2+u*(sz-4),z=j*sz+2+v*(sz-4);\n  if(Math.max(Math.abs(x),Math.abs(z))<108||Math.abs(x)>W.DESIGN_HALF-2||Math.abs(z)>W.DESIGN_HALF-2||col.blocked({x,z},.45))continue;\n  if(cell.buildings.some(b=>Math.hypot(x-b.door.x,z-b.door.z)<5.5)||out.some(q=>Math.hypot(x-q.x,z-q.z)<3))continue;\n  const maxHp=map===2?64:map===1?48:54,id='wt:'+map+':'+i+':'+j+':'+k;\n  out.push({id,x,z,hp:maxHp,maxHp,kind:'infected',type:'infected',name:map===2?'Infected wanderer':map===1?'Stray infected':'Infected survivor',expedition:true,homeX:x,homeZ:z,looted:false,alerted:false});break;\n }\n return remember(out);\n}\nfunction recordValid(id,v){\n const m=KEY.exec(id);if(!m||!v||Array.isArray(v)||!finite(v.x)||!finite(v.z)||!finite(v.hp)||v.hp<0||v.hp>120||typeof v.looted!=='boolean')return false;\n const i=Number(m[2]),j=Number(m[3]);if(!Number.isSafeInteger(i)||!Number.isSafeInteger(j)||Math.abs(i)>220||Math.abs(j)>220)return false;\n return Math.abs(v.x-(i+.5)*W.SIZE)<=W.SIZE/2+36&&Math.abs(v.z-(j+.5)*W.SIZE)<=W.SIZE/2+36&&Math.abs(v.x)<=W.DESIGN_HALF&&Math.abs(v.z)<=W.DESIGN_HALF;\n}\nfunction valid(s){\n const w=s?.world,d=w?.expeditionThreats,e=w?.mapExpedition;\n if(d!==undefined){if(!d||d.version!==1||d.seed!==(w.seed|0)||!d.records||Array.isArray(d.records)||typeof d.records!=='object')return false;const pairs=Object.entries(d.records);if(pairs.length>LIMIT||!pairs.every(([id,value])=>recordValid(id,value)))return false;}\n if(e?.townEnemies!==undefined&&(!Array.isArray(e.townEnemies)||e.townEnemies.length>500||!e.townEnemies.every(q=>q&&finite(q.x)&&finite(q.z)&&finite(q.hp)&&q.hp>=0&&Math.abs(q.x)<=96&&Math.abs(q.z)<=96)))return false;\n if(e?.townEnemies!==undefined&&Array.isArray(s.enemies)&&!s.enemies.every(q=>q?.expedition===true&&recordValid(q.id,{x:q.x,z:q.z,hp:q.hp,looted:!!q.looted})))return false;\n return true;\n}\nfunction data(s){return s.world.expeditionThreats??={version:1,seed:s.world.seed|0,records:{}};}\nfunction capture(s){\n if(!active(s)||!Array.isArray(s.enemies)||s.world.mapExpedition.townEnemies===undefined)return;\n const d=data(s),records=d.records;let size=Object.keys(records).length;\n for(const e of s.enemies){\n  if(!e?.expedition)continue;\n  const v={x:e.x,z:e.z,hp:e.hp,looted:!!e.looted};\n  if(!recordValid(e.id,v))continue;\n  if(Object.hasOwn(records,e.id)){records[e.id]=v;continue;}\n  if(size<LIMIT&&(e.hp<e.maxHp||e.looted||Math.hypot(e.x-e.homeX,e.z-e.homeZ)>.25)){records[e.id]=v;size++;}\n }\n}\nfunction activate(s){\n if(!active(s))return false;\n const e=s.world.mapExpedition;\n if(e.townEnemies===undefined){e.townEnemies=(s.enemies||[]).filter(q=>!q?.expedition).map(q=>({...q}));s.enemies=[];}\n return true;\n}\nfunction pause(s){if(active(s)){activate(s);capture(s);s.enemies=[];runtime.delete(s);}}\nfunction restore(s){\n if(!active(s))return;activate(s);capture(s);s.enemies=s.world.mapExpedition.townEnemies.map(q=>({...q}));runtime.delete(s);\n}\nfunction sync(s,force=false){\n if(!active(s)||s.dead)return false;\n activate(s);\n if(!outdoor(s)){pause(s);return true;}\n const d=data(s),map=s.world.mapJourney.map,seed=s.world.mapJourney.seed,col=collision(map,seed);\n const r=runtime.get(s);\n if(!force&&r&&r.map===map&&Math.hypot(r.x-s.x,r.z-s.z)<5)return true;\n // Only a small, nearby population participates in the existing combat system.\n capture(s);\n const old=new Map((s.enemies||[]).filter(q=>q.expedition&&q.id.startsWith('wt:'+map+':')).map(q=>[q.id,q])),full=Object.keys(d.records).length>=LIMIT;\n const i=Math.floor(s.x/W.SIZE),j=Math.floor(s.z/W.SIZE),all=[];\n for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)for(const def of defs(map,a,b,seed)){\n  const rec=d.records[def.id],existing=old.get(def.id);\n  if(rec?.looted||existing?.looted)continue;\n  if(!rec&&!existing&&full)continue;\n  let e=existing||{...def,...rec};\n  if(!existing&&e.hp>0&&Math.hypot(e.x-s.x,e.z-s.z)<MIN_NEW)continue;\n  if(col.blocked(e,.35)){if(!col.blocked(def,.35))e={...e,x:def.x,z:def.z};else continue;}\n  const distance=Math.hypot(e.x-s.x,e.z-s.z);\n  if(distance<=RADIUS)all.push({e,distance});\n }\n // Preserve pursuing enemies at the edge of the window instead of teleporting them away mid-combat.\n for(const e of old.values())if(!all.some(q=>q.e.id===e.id)&&!e.looted&&Math.hypot(e.x-s.x,e.z-s.z)<=RADIUS)all.push({e,distance:Math.hypot(e.x-s.x,e.z-s.z)});\n all.sort((a,b)=>a.distance-b.distance||a.e.id.localeCompare(b.e.id));\n s.enemies=all.slice(0,MAX_ACTIVE).map(q=>q.e);\n runtime.set(s,{map,x:s.x,z:s.z});return true;\n}\nfunction tick(s,dt){\n if(!outdoor(s)||s.dead)return;\n const r=runtime.get(s);\n if(!r||outdoor(s)&&Math.hypot(r.x-s.x,r.z-s.z)>=5)sync(s);\n}\nfunction pursue(s,e,target,len,stop=1.2){\n if(!outdoor(s)||!e?.expedition||!target||!finite(len)||len<=0)return false;\n const c=collision(s.world.mapJourney.map,s.world.mapJourney.seed),dx=target.x-e.x,dz=target.z-e.z,d=Math.hypot(dx,dz);if(d<=stop+.1)return false;\n const h=Math.atan2(dx,dz),step=Math.min(.26,len,d-stop);\n for(const off of [0,.35,-.35,.75,-.75,1.15,-1.15,1.6,-1.6]){\n  const a=h+off,q={x:e.x+Math.sin(a)*step,z:e.z+Math.cos(a)*step};\n  if(Math.hypot(q.x-e.homeX,q.z-e.homeZ)>32||c.blocked(q,.35))continue;\n  Object.assign(e,q);return true;\n }\n return false;\n}\nfunction los(s,e){\n if(!outdoor(s)||!e?.expedition)return true;\n const c=collision(s.world.mapJourney.map,s.world.mapJourney.seed),d=Math.hypot(e.x-s.x,e.z-s.z),steps=Math.min(100,Math.ceil(d/.32));\n for(let i=1;i<steps;i++){const k=i/steps;if(c.blocked({x:s.x+(e.x-s.x)*k,z:s.z+(e.z-s.z)*k},.05))return false;}\n return true;\n}\nconst api={defs,valid,capture,activate,pause,restore,sync,tick,pursue,los,MAX_ACTIVE,LIMIT};if(node)module.exports=api;else root.WorldExpeditionThreats=api;\n})(globalThis);\n")
# Stream combat-ready wilderness inhabitants separately from the stored town population.
p=r/'index.html'
edit(p,'<script src="expedition-interior.js"></script>','<script src="expedition-interior.js"></script><script src="expedition-threats.js"></script>')
p=r/'map-expedition.js'
edit(p,"const interior=()=>node?require('./expedition-interior.js'):root.WorldExpeditionInterior;","const interior=()=>node?require('./expedition-interior.js'):root.WorldExpeditionInterior;\nconst threats=()=>node?require('./expedition-threats.js'):root.WorldExpeditionThreats;")
edit(p,"if(!c.transfer(map,target))return false;\n  s.world.mapJourney=c.snapshot();Object.assign(s,c.position());return true;","threats()?.capture(s);if(!c.transfer(map,target))return false;\n  threats()?.pause(s);s.world.mapJourney=c.snapshot();Object.assign(s,c.position());threats()?.sync(s,true);return true;")
edit(p,"s.world.mapJourney=q;runtime.delete(s);Object.assign(s,target);return true;","s.world.mapJourney=q;runtime.delete(s);Object.assign(s,target);threats()?.sync(s,true);return true;")
edit(p,"const home=s.world.mapExpedition.home;delete s.world.mapExpedition;","const home=s.world.mapExpedition.home;threats()?.restore(s);delete s.world.mapExpedition;")
edit(p,"if(interior()?.active(s))return interior().prepare(s);","if(interior()?.active(s)){threats()?.pause(s);return interior().prepare(s);}")
edit(p,"s.world.mapJourney=c.snapshot();Object.assign(s,c.position());return true;\n}\nfunction blocked","s.world.mapJourney=c.snapshot();Object.assign(s,c.position());threats()?.sync(s,true);return true;\n}\nfunction blocked")
p=r/'expedition-interior.js'
edit(p,"const cache=new Map(),CAP=96,R=.32,REACH=1.18;","const cache=new Map(),CAP=96,R=.32,REACH=1.18;\nconst threats=()=>node?require('./expedition-threats.js'):root.WorldExpeditionThreats;")
edit(p,"w.expeditionInterior={version:1,map:q.map,id,position:{...p.entry}};Object.assign(s,p.entry);return true;","threats()?.pause(s);w.expeditionInterior={version:1,map:q.map,id,position:{...p.entry}};Object.assign(s,p.entry);return true;")
edit(p,"delete s.world.expeditionInterior;Object.assign(s,q);return true;","delete s.world.expeditionInterior;Object.assign(s,q);threats()?.sync(s,true);return true;")
p=r/'save-audit.js'
edit(p,"function valid(s){const w=s.world;","function valid(s){const T=typeof module!=='undefined'?require('./expedition-threats.js'):root.WorldExpeditionThreats;if(T&&!T.valid(s))return false;const w=s.world;")
p=r/'expedition-content-ui.js'
edit(p,"  const site=A.near(s);\n  if(!site)","  const corpse=window.Immersion?.loot(s);if(corpse){saveMessage(corpse);return;}\n  const site=A.near(s);\n  if(!site)")
# Preserve the existing town simulation; the active expedition only changes its own enemy population.
p=r/'render.js'
edit(p,"if(saveBlocked)return false;window.Survival?.sync(s);","if(saveBlocked)return false;window.WorldExpeditionThreats?.capture(s);window.Survival?.sync(s);")
edit(p,"Game.step(s,dt,true);const strike=CombatV2.tick","Game.step(s,dt,true);window.WorldExpeditionThreats?.tick(s,dt);const strike=CombatV2.tick")
edit(p,"window.NPCLife?.tick(s,dt);window.WorldSystems?.rescueTick(s,dt);","if(!window.WorldExpedition?.active(s)){window.NPCLife?.tick(s,dt);window.WorldSystems?.rescueTick(s,dt);}")
# Keep stamina, actual weapon damage, armor, guard and ranged reloads in the shared CombatV2 engine.
p=r/'combat-v2.js'
edit(p,"function los(s,e){const d=G.dist(s,e),","function los(s,e){if(e?.expedition&&root.WorldExpedition?.active(s))return root.WorldExpeditionThreats?.los(s,e)!==false;const d=G.dist(s,e),")
edit(p,"function facing(s,e,f,arc){","function enemyCombat(s,e,i){if(e?.expedition){const t=live(s),a=t.expeditionCombat??=new WeakMap();if(!a.has(e))a.set(e,{wind:0,cd:0});return a.get(e);}return I.data(s).combat[s.world.zone+':'+i]??={wind:0,cd:0};}\nfunction facing(s,e,f,arc){")
edit(p,"q=st.combat[s.world.zone+':'+i];","q=enemyCombat(s,e,i);")
edit(p,"const key=s.world.zone+':'+i,q=a.combat[key]??={wind:0,cd:0};","const q=enemyCombat(s,e,i);")
edit(p,"const t=live(s),q=I.data(s).combat[s.world.zone+':'+i]||{};","const t=live(s),q=enemyCombat(s,e,i);")
# Wilderness movement is never routed through the town-only path graph or water detection.
p=r/'movement.js'
edit(p,"if(s.dead||I.room(s)){a.vault=null;","if(root.WorldExpedition?.active(s)){a.vault=null;a.ladder=null;m.swim.active=false;m.swim.depth=0;if(root.WorldExpeditionInterior?.active(s))a.lock=null;else target(s);return;}if(s.dead||I.room(s)){a.vault=null;")
edit(p,"function terrain(s){const l=I.layout(s);","function terrain(s){if(root.WorldExpedition?.active(s)){if(root.WorldExpeditionInterior?.active(s))return 1;const q=s.world.mapJourney;return root.WorldMapScenery.road(s.x,s.z,q.map)<=root.WorldMapScenery.roadWidth(q.map)?1:q.map===1?.91:q.map===0?.96:1;}const l=I.layout(s);")
edit(p,"if(root.WorldAccess?.stepToward){const moved=root.WorldAccess.stepToward(s,e,target,len,stop);","if(e?.expedition&&root.WorldExpedition?.active(s)){const moved=root.WorldExpeditionThreats?.pursue(s,e,target,len,stop);if(moved&&seen)e.alerted=true;return !!moved;}if(root.WorldAccess?.stepToward){const moved=root.WorldAccess.stepToward(s,e,target,len,stop);")
# Keep the original models and animation but use actual wilderness height and stable actor IDs.
p=Path('project/tools/visual-runtime.mjs')
edit(p,"const id='enemy:'+i,d=Math.hypot(st.x-e.x,st.z-e.z),","const id='enemy:'+(e.expedition?e.id:i),d=Math.hypot(st.x-e.x,st.z-e.z),")
edit(p,"a.root.position.set(e.x,window.WorldTerrain.surface(st,L,open,e.x,e.z),e.z);","const enemyY=e.expedition&&window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,e.x,e.z):window.WorldTerrain.surface(st,L,open,e.x,e.z);a.root.position.set(e.x,enemyY,e.z);")
edit(p,"a.root.position.y=.12*a.fall;","a.root.position.y=enemyY+.12*a.fall;")

p=Path('project/tools/visual-runtime.mjs')
# Keep the surrounding terrain and adjacent architecture visible; the player no longer floats in the sky.
edit(p,"if(!world||window.WorldExpeditionInterior?.active(st))return;","if(!world)return;")
edit(p,"for(const b of extended.buildings){","for(const b of extended.buildings){\n           if(window.WorldExpeditionInterior?.current(st)?.building.id===b.id)continue;")
edit(p,"makeExpeditionInterior(state,regionalRoom);return;","makeExpeditionInterior(state,regionalRoom);streamWorld(state,L,open,true);return;")
edit(p,"B(mat(0x303b37),0,-.29,0,b.w+2,.32,b.d+2);","B(mat(0x4a5049),0,-.13,0,b.w+.36,.22,b.d+.36);")
# Draw the far region through the same outdoor chunks rather than a floating backdrop.
edit(p,"status.streamedChunks=0;status.chunkKeys=[];status.chunkTarget=0;status.occludedBuildings=0;","status.occludedBuildings=0;")
# Align the room's walkable floor with the highest point of its actual footprint.
p=r/'expedition-interior.js'
edit(p,"const plan={building:b,style:c,variant,props,entry,stash,access,ground:M.surface(map,seed,b.x,b.z)+.028};","""let high=-Infinity,low=Infinity;
 for(let x=Math.floor((b.x-b.w/2)/2)*2;x<=b.x+b.w/2+2;x+=2)for(let z=Math.floor((b.z-b.d/2)/2)*2;z<=b.z+b.d/2+2;z+=2){const y=M.surface(map,seed,x,z);high=Math.max(high,y);low=Math.min(low,y);}
 const plan={building:b,style:c,variant,props,entry,stash,access,ground:high+.052,foundation:Math.max(.18,high-low+.18)};""")
p=Path('project/tools/visual-runtime.mjs')
edit(p,"B(mat(0x4a5049),0,-.13,0,b.w+.36,.22,b.d+.36);","B(mat(0x4a5049),0,-p.foundation/2,0,b.w+.30,p.foundation,b.d+.30);")
edit(p,"if(regionalRoom&&window.WorldExpeditionInterior.valid(state)){\n   if(world)disposeScene(world);","if(regionalRoom&&window.WorldExpeditionInterior.valid(state)){\n   nfWeatheredSurfaces();materials.soil.vertexColors=true;\n   if(world)disposeScene(world);")

p=r/'expedition-content.js'
# The actual ranged combat system consumes the existing boltAmmo resource.
edit(p,"q.map===1?[['hazmat',1],['crossbow',1]]:[['sentinelArmor',1],['axe',1]]","q.map===1?[['hazmat',1],['crossbow',1],['boltAmmo',8]]:[['sentinelArmor',1],['axe',1],['lastLight',1],['boltAmmo',12]]")
# Fuel stops refill the real stored survival fuel can, not a decorative inventory token.
edit(p,"Object.assign(s.inventory,next);a.claimed[v.id]=1;\n return {ok:true,site:v.id,loot:loot.map(([id,count])=>({id,count})),text:'Recovered '+loot.map(([k,n])=>n+' × '+C.items[k].name).join(', ')+'.'};","""Object.assign(s.inventory,next);a.claimed[v.id]=1;
 let fuel=0;
 if(v.facility==='gas'&&root.WorldVehicles?.enabled(s)){
   const tank=root.WorldVehicles.state(s);tank.canFound=true;
   fuel=Math.min(5,Math.max(0,12-tank.fuelCan));tank.fuelCan+=fuel;
 }
 return {ok:true,site:v.id,loot:loot.map(([id,count])=>({id,count})),fuel,text:'Recovered '+loot.map(([k,n])=>n+' × '+C.items[k].name).join(', ')+(fuel>0?', '+fuel.toFixed(1)+' fuel':'')+'.'};""")
p=r/'expedition-interior.js'
# A seed- and site-specific choice even for a small two-prop home.
edit(p,"const type=list[k===0?0:1+(k-1+variant)%Math.max(1,list.length-1)]||list[0];","const index=k===0?(side<0&&b.kind!=='home'?0:(variant+(side>0?1:0))%list.length):(1+(k-1+variant)%Math.max(1,list.length-1));\n     const type=list[index]||list[0];")

p=r/'combat-v2.js'
edit(p,"if(auto&&!e&&!root.Settlement?.barrierTarget(s,f,a?.range||1.9))return {performed:false,hit:false,text:'Move closer to a clear target.'};","if(auto&&!e&&!root.WorldExpedition?.active(s)&&!root.Settlement?.barrierTarget(s,f,a?.range||1.9))return {performed:false,hit:false,text:'Move closer to a clear target.'};")
edit(p,"return {performed:true,hit:false,text:isRanged?'Shot missed.':'Attack missed.'};","return {performed:true,hit:false,text:root.WorldExpedition?.active(s)?'':isRanged?'Shot missed.':'Attack missed.'};")

Path('project/tests/worlds-expedition-threats.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst P='../android/app/src/main/assets/',G=require(P+'game.js'),W=require(P+'worlds.js'),J=require(P+'map-journey.js'),M=require(P+'map-scenery.js'),T=require(P+'expedition-threats.js'),E=require(P+'map-expedition.js'),I=require(P+'expedition-interior.js'),S=require(P+'save-audit.js');\nfunction fresh(){const s=G.initial();s.world=W.newWorld('apocalypse',42);s.world.sandbox=true;s.regions={};return s;}\nfunction place(s,map,x,z){\n const q=J.arrival(map,s.world.mapJourney.seed,{x,z});assert(q);\n const n=JSON.parse(JSON.stringify(s));Object.assign(n,q);n.world.mapJourney.positions[map]={...q};assert(E.prepare(n));return n;\n}\ntest('world threats are deterministic, sparse outside cities, and never spawn in a solid footprint',()=>{\n const counts=[0,0,0];for(let m=0;m<3;m++)for(let i=6;i<16;i++)for(let j=6;j<16;j++){\n  const a=T.defs(m,i,j,42);assert.deepEqual(a,T.defs(m,i,j,42));assert(a.length<=2);\n  for(const q of a){counts[m]++;assert(!M.collision(m,42,12).blocked(q,.35));assert(q.hp>0&&q.expedition===true);}\n }\n assert(counts[2]>counts[0]&&counts[0]>counts[1]);\n});\ntest('expedition population is bounded, killed enemies do not respawn, and town enemies are restored',()=>{\n let s=fresh(),town=JSON.parse(JSON.stringify(s.enemies));assert(E.begin(s,2));assert(T.valid(s));assert(s.enemies.length<=T.MAX_ACTIVE);\n let e=s.enemies[0];if(!e){const d=T.defs(2,8,9,42)[0]||T.defs(2,9,9,42)[0];assert(d);s=place(s,2,d.x+12,d.z);e=s.enemies.find(q=>q.id===d.id)||s.enemies[0];}\n assert(e&&e.expedition);const id=e.id;e.hp=0;e.looted=true;T.capture(s);assert(T.valid(s));assert(S.valid(s));\n assert(E.begin(s,1));assert(s.enemies.every(q=>q.id.startsWith('wt:1:')));\n assert(E.begin(s,2));assert(!s.enemies.some(q=>q.id===id&&q.hp>0));assert(s.world.expeditionThreats.records[id].looted);\n const b=M.landmarks(2).find(b=>b.kind==='hospital');s=place(s,2,b.door.x,b.door.z);assert(I.enter(s,b.id));assert.equal(s.enemies.length,0);assert(S.valid(s));\n // Reloading inside keeps the town list and defeated wilderness inhabitant independent.\n s=JSON.parse(JSON.stringify(s));assert(E.prepare(s));assert(T.valid(s));assert(I.leave(s));assert(E.back(s));assert.deepEqual(s.enemies,town);assert(S.valid(s));assert(s.world.expeditionThreats.records[id].looted);\n});\ntest('enemy movement stays outside collision and has a finite leash',()=>{\n let s=fresh();assert(E.begin(s,2));let e=s.enemies[0];if(!e){const d=T.defs(2,9,9,42)[0];assert(d);s=place(s,2,d.x+12,d.z);e=s.enemies[0];}assert(e);\n const col=M.collision(2,42,16);for(let i=0;i<300;i++){T.pursue(s,e,{x:e.homeX+110,z:e.homeZ},.18,1.2);assert(!col.blocked(e,.35));assert(Math.hypot(e.x-e.homeX,e.z-e.homeZ)<=32.01);}\n const bad=JSON.parse(JSON.stringify(s));bad.world.expeditionThreats.records['wt:2:8:8:0']={x:1e9,z:0,hp:50,looted:false};assert(!T.valid(bad));assert(!S.valid(bad));\n});\ntest('the fuel stop replenishes the functional can and the base supplies working ranged ammunition',()=>{\n const A=require(P+'expedition-content.js');let s=fresh();assert(E.begin(s,0));const gas=M.landmarks(0).find(b=>b.kind==='gas');s=place(s,0,gas.door.x,gas.door.z);\n const old=globalThis.WorldVehicles;const tank={fuelCan:3,canFound:false};globalThis.WorldVehicles={enabled:()=>true,state:()=>tank};\n try{const r=A.scavenge(s,'b:'+gas.id);assert(r.ok);assert.equal(r.fuel,5);assert.equal(tank.fuelCan,8);assert(tank.canFound);assert(!A.scavenge(s,'b:'+gas.id).ok);assert.equal(tank.fuelCan,8);}finally{globalThis.WorldVehicles=old;}\n assert(E.begin(s,1));const base=M.landmarks(1).find(b=>b.kind==='military');s=place(s,1,base.door.x,base.door.z);assert(A.scavenge(s,'b:'+base.id).ok);assert(s.inventory.boltAmmo>=8);assert(s.inventory.crossbow&&s.inventory.hazmat);\n});\n")

# Permanent corpse loot and batched outdoor details
(r/'expedition-threats.js').write_text("(function(root){'use strict';\nconst node=typeof module!=='undefined',M=node?require('./map-scenery.js'):root.WorldMapScenery,W=node?require('./world-chunks.js'):root.WorldChunks,C=node?require('./catalog.js'):root.Catalog;\nconst LIMIT=12000,MAX_ACTIVE=18,RADIUS=39,MIN_NEW=10,KEY=/^wt:([0-2]):(-?\\d+):(-?\\d+):([0-1])$/;\nconst cache=new Map(),definitions=new Map(),runtime=new WeakMap(),finite=Number.isFinite;\nconst outdoor=s=>!!s?.world?.mapExpedition?.active&&!s.world.expeditionInterior;\nconst active=s=>!!s?.world?.mapExpedition?.active;\nfunction collision(map,seed){\n const key=map+':'+seed;if(!cache.has(key)){if(cache.size>=6)cache.delete(cache.keys().next().value);cache.set(key,M.collision(map,seed,64));}return cache.get(key);\n}\nfunction defs(map,i,j,seed){\n if(![map,i,j,seed].every(Number.isFinite)||map<0||map>2)return [];\n const key=[map,seed,i,j].join(':');if(definitions.has(key))return definitions.get(key);\n const remember=out=>{if(definitions.size>=384)definitions.delete(definitions.keys().next().value);definitions.set(key,out);return out;};\n const theme=M.theme(map,i,j,seed),n=seed^Math.imul(map+1,127913),chance=W.hash(i,j,n+49111),density=map===2?(theme==='downtown'?.70:.52):map===1?.13:.29;\n if(chance>density)return remember([]);\n const count=map===2&&chance<.19?2:1,out=[],col=collision(map,seed),cell=M.generate(map,i,j,seed),sz=W.SIZE;\n for(let k=0;k<count;k++)for(let t=0;t<10;t++){\n  const u=W.hash(i*19+t+k*23,j,n+49127),v=W.hash(i,j*23+t+k*29,n+49131);\n  const x=i*sz+2+u*(sz-4),z=j*sz+2+v*(sz-4);\n  if(Math.max(Math.abs(x),Math.abs(z))<108||Math.abs(x)>W.DESIGN_HALF-2||Math.abs(z)>W.DESIGN_HALF-2||col.blocked({x,z},.45))continue;\n  if(cell.buildings.some(b=>Math.hypot(x-b.door.x,z-b.door.z)<5.5)||out.some(q=>Math.hypot(x-q.x,z-q.z)<3))continue;\n  const maxHp=map===2?64:map===1?48:54,id='wt:'+map+':'+i+':'+j+':'+k;\n  out.push({id,x,z,hp:maxHp,maxHp,kind:'infected',type:'infected',name:map===2?'Infected wanderer':map===1?'Stray infected':'Infected survivor',expedition:true,homeX:x,homeZ:z,looted:false,alerted:false});break;\n }\n return remember(out);\n}\nfunction recordValid(id,v){\n const m=KEY.exec(id);if(!m||!v||Array.isArray(v)||!finite(v.x)||!finite(v.z)||!finite(v.hp)||v.hp<0||v.hp>120||typeof v.looted!=='boolean')return false;\n const i=Number(m[2]),j=Number(m[3]);if(!Number.isSafeInteger(i)||!Number.isSafeInteger(j)||Math.abs(i)>220||Math.abs(j)>220)return false;\n return Math.abs(v.x-(i+.5)*W.SIZE)<=W.SIZE/2+36&&Math.abs(v.z-(j+.5)*W.SIZE)<=W.SIZE/2+36&&Math.abs(v.x)<=W.DESIGN_HALF&&Math.abs(v.z)<=W.DESIGN_HALF;\n}\nfunction valid(s){\n const w=s?.world,d=w?.expeditionThreats,e=w?.mapExpedition;\n if(d!==undefined){if(!d||d.version!==1||d.seed!==(w.seed|0)||!d.records||Array.isArray(d.records)||typeof d.records!=='object')return false;const pairs=Object.entries(d.records);if(pairs.length>LIMIT||!pairs.every(([id,value])=>recordValid(id,value)))return false;}\n if(e?.townEnemies!==undefined&&(!Array.isArray(e.townEnemies)||e.townEnemies.length>500||!e.townEnemies.every(q=>q&&finite(q.x)&&finite(q.z)&&finite(q.hp)&&q.hp>=0&&Math.abs(q.x)<=96&&Math.abs(q.z)<=96)))return false;\n if(e?.townEnemies!==undefined&&Array.isArray(s.enemies)&&!s.enemies.every(q=>q?.expedition===true&&recordValid(q.id,{x:q.x,z:q.z,hp:q.hp,looted:!!q.looted})))return false;\n return true;\n}\nfunction data(s){return s.world.expeditionThreats??={version:1,seed:s.world.seed|0,records:{}};}\nfunction capture(s){\n if(!active(s)||!Array.isArray(s.enemies)||s.world.mapExpedition.townEnemies===undefined)return;\n const d=data(s),records=d.records;let size=Object.keys(records).length;\n for(const e of s.enemies){\n  if(!e?.expedition)continue;\n  const v={x:e.x,z:e.z,hp:e.hp,looted:!!e.looted};\n  if(!recordValid(e.id,v))continue;\n  if(Object.hasOwn(records,e.id)){records[e.id]=v;continue;}\n  if(size<LIMIT&&(e.hp<e.maxHp||e.looted||Math.hypot(e.x-e.homeX,e.z-e.homeZ)>.25)){records[e.id]=v;size++;}\n }\n}\nfunction activate(s){\n if(!active(s))return false;\n const e=s.world.mapExpedition;\n if(e.townEnemies===undefined){e.townEnemies=(s.enemies||[]).filter(q=>!q?.expedition).map(q=>({...q}));s.enemies=[];}\n return true;\n}\nfunction pause(s){if(active(s)){activate(s);capture(s);s.enemies=[];runtime.delete(s);}}\nfunction restore(s){\n if(!active(s))return;activate(s);capture(s);s.enemies=s.world.mapExpedition.townEnemies.map(q=>({...q}));runtime.delete(s);\n}\nfunction sync(s,force=false){\n if(!active(s)||s.dead)return false;\n activate(s);\n if(!outdoor(s)){pause(s);return true;}\n const d=data(s),map=s.world.mapJourney.map,seed=s.world.mapJourney.seed,col=collision(map,seed);\n const r=runtime.get(s);\n if(!force&&r&&r.map===map&&Math.hypot(r.x-s.x,r.z-s.z)<5)return true;\n // Only a small, nearby population participates in the existing combat system.\n capture(s);\n const old=new Map((s.enemies||[]).filter(q=>q.expedition&&q.id.startsWith('wt:'+map+':')).map(q=>[q.id,q])),full=Object.keys(d.records).length>=LIMIT;\n const i=Math.floor(s.x/W.SIZE),j=Math.floor(s.z/W.SIZE),all=[];\n for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)for(const def of defs(map,a,b,seed)){\n  const rec=d.records[def.id],existing=old.get(def.id);\n  if(rec?.looted||existing?.looted)continue;\n  if(!rec&&!existing&&full)continue;\n  let e=existing||{...def,...rec};\n  if(!existing&&e.hp>0&&Math.hypot(e.x-s.x,e.z-s.z)<MIN_NEW)continue;\n  if(col.blocked(e,.35)){if(!col.blocked(def,.35))e={...e,x:def.x,z:def.z};else continue;}\n  const distance=Math.hypot(e.x-s.x,e.z-s.z);\n  if(distance<=RADIUS)all.push({e,distance});\n }\n // Preserve pursuing enemies at the edge of the window instead of teleporting them away mid-combat.\n for(const e of old.values())if(!all.some(q=>q.e.id===e.id)&&!e.looted&&Math.hypot(e.x-s.x,e.z-s.z)<=RADIUS)all.push({e,distance:Math.hypot(e.x-s.x,e.z-s.z)});\n all.sort((a,b)=>a.distance-b.distance||a.e.id.localeCompare(b.e.id));\n s.enemies=all.slice(0,MAX_ACTIVE).map(q=>q.e);\n runtime.set(s,{map,x:s.x,z:s.z});return true;\n}\nfunction tick(s,dt){\n if(!outdoor(s)||s.dead)return;\n const r=runtime.get(s);\n if(!r||outdoor(s)&&Math.hypot(r.x-s.x,r.z-s.z)>=5)sync(s);\n}\nfunction pursue(s,e,target,len,stop=1.2){\n if(!outdoor(s)||!e?.expedition||!target||!finite(len)||len<=0)return false;\n const c=collision(s.world.mapJourney.map,s.world.mapJourney.seed),dx=target.x-e.x,dz=target.z-e.z,d=Math.hypot(dx,dz);if(d<=stop+.1)return false;\n const h=Math.atan2(dx,dz),step=Math.min(.26,len,d-stop);\n for(const off of [0,.35,-.35,.75,-.75,1.15,-1.15,1.6,-1.6]){\n  const a=h+off,q={x:e.x+Math.sin(a)*step,z:e.z+Math.cos(a)*step};\n  if(Math.hypot(q.x-e.homeX,q.z-e.homeZ)>32||c.blocked(q,.35))continue;\n  Object.assign(e,q);return true;\n }\n return false;\n}\nfunction los(s,e){\n if(!outdoor(s)||!e?.expedition)return true;\n const c=collision(s.world.mapJourney.map,s.world.mapJourney.seed),d=Math.hypot(e.x-s.x,e.z-s.z),steps=Math.min(100,Math.ceil(d/.32));\n for(let i=1;i<steps;i++){const k=i/steps;if(c.blocked({x:s.x+(e.x-s.x)*k,z:s.z+(e.z-s.z)*k},.05))return false;}\n return true;\n}\nconst CORPSE_REACH=2.5;\nfunction nearCorpse(s){\n if(!outdoor(s)||s.dead)return null;\n return (s.enemies||[]).filter(e=>e.expedition&&e.hp<=0&&!e.looted&&Math.hypot(e.x-s.x,e.z-s.z)<=CORPSE_REACH&&los(s,e)).sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z)||a.id.localeCompare(b.id))[0]||null;\n}\nfunction loot(s){\n const e=nearCorpse(s);if(!e)return null;\n capture(s);const records=data(s).records;if(!Object.hasOwn(records,e.id))return {ok:false,text:'The expedition record is full.'};\n if(records[e.id].looted)return {ok:false,text:'Already searched.'};\n const pick=[['cloth',1],['food',1]],inventory={...s.inventory},tmp={...s,inventory};\n if(!pick.every(([id,n])=>C.grant(tmp,id,n)))return {ok:false,text:'Could not store the recovered supplies.'};\n Object.assign(s.inventory,inventory);e.looted=true;records[e.id]={x:e.x,z:e.z,hp:0,looted:true};\n return {ok:true,id:e.id,text:'Recovered cloth and food.'};\n}\nconst api={defs,valid,capture,activate,pause,restore,sync,tick,pursue,los,nearCorpse,loot,CORPSE_REACH,MAX_ACTIVE,LIMIT};if(node)module.exports=api;else root.WorldExpeditionThreats=api;\n})(globalThis);\n")
Path('project/tests/worlds-expedition-threats.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst P='../android/app/src/main/assets/',G=require(P+'game.js'),W=require(P+'worlds.js'),J=require(P+'map-journey.js'),M=require(P+'map-scenery.js'),T=require(P+'expedition-threats.js'),E=require(P+'map-expedition.js'),I=require(P+'expedition-interior.js'),S=require(P+'save-audit.js');\nfunction fresh(){const s=G.initial();s.world=W.newWorld('apocalypse',42);s.world.sandbox=true;s.regions={};return s;}\nfunction place(s,map,x,z){\n const q=J.arrival(map,s.world.mapJourney.seed,{x,z});assert(q);\n const n=JSON.parse(JSON.stringify(s));Object.assign(n,q);n.world.mapJourney.positions[map]={...q};assert(E.prepare(n));return n;\n}\ntest('world threats are deterministic, sparse outside cities, and never spawn in a solid footprint',()=>{\n const counts=[0,0,0];for(let m=0;m<3;m++)for(let i=6;i<16;i++)for(let j=6;j<16;j++){\n  const a=T.defs(m,i,j,42);assert.deepEqual(a,T.defs(m,i,j,42));assert(a.length<=2);\n  for(const q of a){counts[m]++;assert(!M.collision(m,42,12).blocked(q,.35));assert(q.hp>0&&q.expedition===true);}\n }\n assert(counts[2]>counts[0]&&counts[0]>counts[1]);\n});\ntest('expedition population is bounded, killed enemies do not respawn, and town enemies are restored',()=>{\n let s=fresh(),town=JSON.parse(JSON.stringify(s.enemies));assert(E.begin(s,2));assert(T.valid(s));assert(s.enemies.length<=T.MAX_ACTIVE);\n let e=s.enemies[0];if(!e){const d=T.defs(2,8,9,42)[0]||T.defs(2,9,9,42)[0];assert(d);s=place(s,2,d.x+12,d.z);e=s.enemies.find(q=>q.id===d.id)||s.enemies[0];}\n assert(e&&e.expedition);const id=e.id;e.hp=0;e.looted=true;T.capture(s);assert(T.valid(s));assert(S.valid(s));\n assert(E.begin(s,1));assert(s.enemies.every(q=>q.id.startsWith('wt:1:')));\n assert(E.begin(s,2));assert(!s.enemies.some(q=>q.id===id&&q.hp>0));assert(s.world.expeditionThreats.records[id].looted);\n const b=M.landmarks(2).find(b=>b.kind==='hospital');s=place(s,2,b.door.x,b.door.z);assert(I.enter(s,b.id));assert.equal(s.enemies.length,0);assert(S.valid(s));\n // Reloading inside keeps the town list and defeated wilderness inhabitant independent.\n s=JSON.parse(JSON.stringify(s));assert(E.prepare(s));assert(T.valid(s));assert(I.leave(s));assert(E.back(s));assert.deepEqual(s.enemies,town);assert(S.valid(s));assert(s.world.expeditionThreats.records[id].looted);\n});\ntest('enemy movement stays outside collision and has a finite leash',()=>{\n let s=fresh();assert(E.begin(s,2));let e=s.enemies[0];if(!e){const d=T.defs(2,9,9,42)[0];assert(d);s=place(s,2,d.x+12,d.z);e=s.enemies[0];}assert(e);\n const col=M.collision(2,42,16);for(let i=0;i<300;i++){T.pursue(s,e,{x:e.homeX+110,z:e.homeZ},.18,1.2);assert(!col.blocked(e,.35));assert(Math.hypot(e.x-e.homeX,e.z-e.homeZ)<=32.01);}\n const bad=JSON.parse(JSON.stringify(s));bad.world.expeditionThreats.records['wt:2:8:8:0']={x:1e9,z:0,hp:50,looted:false};assert(!T.valid(bad));assert(!S.valid(bad));\n});\ntest('the fuel stop replenishes the functional can and the base supplies working ranged ammunition',()=>{\n const A=require(P+'expedition-content.js');let s=fresh();assert(E.begin(s,0));const gas=M.landmarks(0).find(b=>b.kind==='gas');s=place(s,0,gas.door.x,gas.door.z);\n const old=globalThis.WorldVehicles;const tank={fuelCan:3,canFound:false};globalThis.WorldVehicles={enabled:()=>true,state:()=>tank};\n try{const r=A.scavenge(s,'b:'+gas.id);assert(r.ok);assert.equal(r.fuel,5);assert.equal(tank.fuelCan,8);assert(tank.canFound);assert(!A.scavenge(s,'b:'+gas.id).ok);assert.equal(tank.fuelCan,8);}finally{globalThis.WorldVehicles=old;}\n assert(E.begin(s,1));const base=M.landmarks(1).find(b=>b.kind==='military');s=place(s,1,base.door.x,base.door.z);assert(A.scavenge(s,'b:'+base.id).ok);assert(s.inventory.boltAmmo>=8);assert(s.inventory.crossbow&&s.inventory.hazmat);\n});\ntest('a defeated infected can be searched exactly once at interaction range; the reward and record are atomic',()=>{\n let s=fresh();assert(E.begin(s,2));let e=s.enemies[0];if(!e){const d=T.defs(2,9,9,42)[0];assert(d);s=place(s,2,d.x+12,d.z);e=s.enemies[0];}assert(e);\n s.inventory.cloth=2;s.inventory.food=3;e.hp=0;let q;\n for(let k=0;k<12;k++){const a=k*Math.PI/6;const p={x:e.x+Math.cos(a)*1.85,z:e.z+Math.sin(a)*1.85};if(!M.collision(2,42,16).blocked(p,.35)){const old={x:s.x,z:s.z};Object.assign(s,p);if(T.los(s,e)){q=p;break;}Object.assign(s,old);}}\n assert(q);assert.equal(T.nearCorpse(s).id,e.id);const r=T.loot(s);assert(r.ok);assert.equal(s.inventory.cloth,3);assert.equal(s.inventory.food,4);assert.equal(s.world.expeditionThreats.records[e.id].hp,0);assert.equal(s.world.expeditionThreats.records[e.id].looted,true);assert.equal(T.loot(s),null);assert.equal(s.inventory.cloth,3);\n T.sync(s,true);assert(!s.enemies.some(x=>x.id===e.id));\n});\n")
edit(r/'expedition-content-ui.js',"const corpse=window.Immersion?.loot(s);if(corpse){saveMessage(corpse);return;}","const corpse=window.WorldExpeditionThreats?.loot(s);if(corpse){if(corpse.ok)saveMessage(corpse.text);else toast(corpse.text);return;}")
edit(r/'expedition-content-ui.js',"const visible=site?.kind!=='wreck'&&(!!site||!!next);","const corpse=window.WorldExpeditionThreats?.nearCorpse(s);\n  const visible=!!corpse||site?.kind!=='wreck'&&(!!site||!!next);")
edit(r/'expedition-content-ui.js',"else if(site)hint.textContent='Interact · Enter '+site.name;","else if(corpse)hint.textContent='Interact · Search defeated infected';\n  else if(site)hint.textContent='Interact · Enter '+site.name;")
edit(Path('project/tools/visual-runtime.mjs'),"  group.add(p);\n }\n for(const q of paint){","  p.updateMatrix();for(const o of [...p.children]){o.applyMatrix4(p.matrix);group.add(o);}\n }\n for(const q of paint){")
edit(r/'combat-v2.js',"root.Progression?.event(s,'kills');return true}return false}","root.Progression?.event(s,'kills');if(e.expedition)root.WorldExpeditionThreats?.capture(s);return true}return false}")


# Playability reliability, region-aware radar, and safe streamed-actor fallback.
(r/'world-playability.js').write_text("(function(root){'use strict';\nconst indoor=s=>!!s?.world?.expeditionInterior||!!root.Immersion?.room(s);\nconst readyForCombat=s=>!!s&&!s.dead&&s.hp>0&&!indoor(s);\nfunction combatContext(s){\n const w=s?.world||{};\n return [w.zone,w.mapExpedition?.active?w.mapJourney?.map:'town',w.expeditionInterior?.id||w.immersion?.interior||'outdoors'].join(':');\n}\n// One short buffered tap, never an automatic attack loop. Clear on a new save, transfer, menu, or death.\nfunction attackBuffer(maxWait=.24){\n let pending=null;\n function clear(){pending=null;}\n function offer(s,heavy,cooldown,allowed=true){\n  if(!allowed||!readyForCombat(s)){clear();return 'blocked';}\n  if(cooldown<=0){clear();return 'now';}\n  if(cooldown>maxWait)return 'ignored';\n  pending={owner:s,key:combatContext(s),heavy:heavy===true,remaining:maxWait+.03};return 'buffered';\n }\n function take(s,dt,cooldown,allowed=true){\n  if(!pending)return null;\n  if(!allowed||!readyForCombat(s)||pending.owner!==s||pending.key!==combatContext(s)){clear();return null;}\n  pending.remaining-=Math.max(0,Number(dt)||0);\n  if(pending.remaining<0){clear();return null;}\n  if(cooldown>0)return null;\n  const result={heavy:pending.heavy};clear();return result;\n }\n return {offer,take,clear};\n}\n// Streaming new inhabitants must never re-open the whole-game startup gate.\nfunction startupState({settled,playerReady,surfacesReady,failures=0}){\n const complete=!!settled&&!!playerReady&&!!surfacesReady;\n return {complete,degraded:complete&&failures>0};\n}\nconst radarCells=new Map();\nfunction radarCell(M,map,a,b,seed){\n const key=[map,seed,a,b].join(':');if(!radarCells.has(key)){if(radarCells.size>=128)radarCells.delete(radarCells.keys().next().value);radarCells.set(key,M.generate(map,a,b,seed).buildings);}\n return radarCells.get(key);\n}\nfunction radar(s,M,W,I,range=45){\n const w=s?.world,q=w?.mapJourney;\n if(!w?.mapExpedition?.active||!q||!M||!W)return null;\n const room=I?.current?.(s);\n if(room){\n  const b=room.building;\n  const searched=!!w.expeditionLoot?.claimed?.['b:'+b.id];\n  return {mode:'interior',x:b.x,z:b.z,range:Math.max(b.w,b.d)/2+1,player:{x:s.x,z:s.z},buildings:[b],props:(room.props||[]).map(p=>({...p,searched})),roads:[],enemies:[],entry:room.entry};\n }\n const x=s.x,z=s.z,map=q.map,step=W.SIZE,buildings=[];\n const minX=Math.floor((x-range)/step),maxX=Math.floor((x+range)/step),minZ=Math.floor((z-range)/step),maxZ=Math.floor((z+range)/step);\n for(let a=minX;a<=maxX;a++)for(let b=minZ;b<=maxZ;b++){\n  for(const p of radarCell(M,map,a,b,q.seed)){if(Math.abs(p.x-x)<=range+p.w/2&&Math.abs(p.z-z)<=range+p.d/2)buildings.push({...p,searched:!!w.expeditionLoot?.claimed?.['b:'+p.id]});}\n }\n const roads=[],period=M.roadPeriod(map);\n for(let i=Math.ceil((x-range)/period);i<=Math.floor((x+range)/period);i++)roads.push({axis:'x',at:i*period});\n for(let i=Math.ceil((z-range)/period);i<=Math.floor((z+range)/period);i++)roads.push({axis:'z',at:i*period});\n const enemies=(s.enemies||[]).filter(e=>e.expedition&&e.hp>0&&Math.hypot(e.x-x,e.z-z)<13&&root.WorldExpeditionThreats?.los(s,e)!==false);\n return {mode:'expedition',map,x,z,range,player:{x,z},roads,roadWidth:M.roadWidth(map),buildings,enemies};\n}\nfunction drawRadar(ctx,canvas,radar,facing){\n const w=canvas.width,h=canvas.height,scale=Math.min(w,h)/(radar.range*2),cx=w/2,cz=h/2;\n const point=(x,z)=>[cx+(x-radar.x)*scale,cz+(z-radar.z)*scale];\n const rect=(b,color)=>{const [x,z]=point(b.x,b.z);ctx.fillStyle=color;ctx.fillRect(x-b.w*scale/2,z-b.d*scale/2,b.w*scale,b.d*scale);};\n const dot=(p,color,r)=>{if(!p)return;const [x,z]=point(p.x,p.z);ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();};\n ctx.clearRect(0,0,w,h);\n ctx.fillStyle=radar.mode==='interior'?'#27302d':['#334234','#584d3a','#353d3e'][radar.map]||'#28352c';ctx.fillRect(0,0,w,h);\n ctx.strokeStyle='#89928a';ctx.lineWidth=Math.max(2,2*(radar.roadWidth||1)*scale);\n for(const r of radar.roads){ctx.beginPath();if(r.axis==='x'){const [x]=point(r.at,radar.z);ctx.moveTo(x,0);ctx.lineTo(x,h);}else{const [,z]=point(radar.x,r.at);ctx.moveTo(0,z);ctx.lineTo(w,z);}ctx.stroke();}\n for(const b of radar.buildings)rect(b,radar.mode==='interior'?'#7c8374':b.searched?'#737b73':b.kind==='hospital'?'#db898c':b.kind==='military'?'#a9bd88':b.kind==='mall'?'#b7a3d7':b.landmark?'#e1bf75':'#a4ad9d');\n for(const p of radar.props||[])if(Number.isFinite(p.w)&&Number.isFinite(p.d))rect(p,p.loot&&!p.searched?'#dfc38c':'#424b44');\n for(const b of radar.buildings)if(b.landmark&&radar.mode!=='interior')dot(b.door,'#d1b888',1.4);\n dot(radar.entry,'#ebcf91',3);\n for(const e of radar.enemies)dot(e,'#e16d5b',2.8);\n const [x,z]=point(radar.player.x,radar.player.z);\n ctx.strokeStyle='#f2f6e9';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+(facing?.x||0)*9,z+(facing?.z||0)*9);ctx.stroke();dot(radar.player,'#f2f6e9',3.1);\n if(radar.mode==='expedition'){ctx.fillStyle='#e0e8de';ctx.font='9px system-ui';ctx.textAlign='center';ctx.fillText('N',cx,10);}\n}\nconst api={readyForCombat,combatContext,attackBuffer,startupState,radar,drawRadar};\nif(typeof module!=='undefined')module.exports=api;else root.WorldPlayability=api;\n})(globalThis);\n")
Path('project/tests/worlds-playability.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst P='../android/app/src/main/assets/',U=require(P+'world-playability.js'),M=require(P+'map-scenery.js'),W=require(P+'world-chunks.js');\nconst state=()=>({hp:100,dead:false,x:192,z:194,enemies:[],world:{zone:1,mapExpedition:{active:true},mapJourney:{map:2,seed:81},immersion:{}}});\ntest('combat taps buffer only one short action, never repeat after consuming',()=>{\n const s=state(),b=U.attackBuffer();assert.equal(b.offer(s,false,0),'now');assert.equal(b.offer(s,false,.4),'ignored');\n assert.equal(b.offer(s,false,.12),'buffered');assert.equal(b.offer(s,true,.10),'buffered');\n assert.equal(b.take(s,.05,.05),null);assert.deepEqual(b.take(s,.05,0),{heavy:true});assert.equal(b.take(s,.05,0),null);\n});\ntest('buffer cancels on transfer, menus, other saves, death and interior entry',()=>{\n for(const change of [s=>s.world.mapJourney.map=1,s=>s.dead=true,s=>s.world.expeditionInterior={id:'house'},s=>s.hp=0]){\n  const s=state(),b=U.attackBuffer();b.offer(s,false,.12);change(s);assert.equal(b.take(s,.12,0),null);\n }\n const s=state(),b=U.attackBuffer();b.offer(s,false,.12);assert.equal(b.take(s,.12,0,false),null);\n b.offer(s,false,.12);assert.equal(b.take(state(),.12,0),null);\n b.offer(s,false,.12);assert.equal(b.take(s,.4,0),null);\n});\ntest('startup settles when essential player and surface assets are ready; model failures degrade safely',()=>{\n assert.deepEqual(U.startupState({settled:true,playerReady:true,surfacesReady:true,failures:2}),{complete:true,degraded:true});\n assert.equal(U.startupState({settled:false,playerReady:true,surfacesReady:true}).complete,false);\n assert.equal(U.startupState({settled:true,playerReady:false,surfacesReady:true}).complete,false);\n assert.equal(U.startupState({settled:true,playerReady:true,surfacesReady:false}).complete,false);\n});\ntest('expedition radar follows real map coordinates and generated landmarks instead of town coordinates',()=>{\n const s=state();s.enemies=[{expedition:true,hp:10,x:193,z:195},{expedition:true,hp:10,x:230,z:230},{expedition:false,hp:10,x:193,z:195}];\n const q=U.radar(s,M,W);assert.equal(q.map,2);assert.equal(q.x,192);assert.equal(q.z,194);\n assert.ok(q.buildings.some(b=>b.kind==='hospital'&&b.landmark));assert.ok(q.roads.some(r=>r.axis==='x'&&r.at===192));assert.equal(q.enemies.length,1);\n s.x+=60;assert.equal(U.radar(s,M,W).x,252);\n});\ntest('interior radar maps actual room, furniture and exit; combat is blocked',()=>{\n const s=state();s.world.expeditionInterior={id:'hospital'};\n const room={building:{x:204,z:204,w:12,d:12},entry:{x:204,z:209},props:[{x:205,z:205,w:1,d:2}]};\n const q=U.radar(s,M,W,{current:()=>room});assert.equal(q.mode,'interior');assert.deepEqual(q.entry,room.entry);assert.equal(q.props.length,1);assert.equal(U.readyForCombat(s),false);\n});\ntest('actual combat engine swings in open air, honors a locked target, and refuses an indoor attack',()=>{\n const G=require(P+'game.js'),Worlds=require(P+'worlds.js'),C=require(P+'catalog.js'),I=require(P+'immersion.js'),B=require(P+'combat-v2.js');\n const s=G.initial();s.world=Worlds.newWorld('apocalypse',81);\n s.enemies=[];s.walls=[];s.x=0;s.z=0;\n C.grant(s,'axe',1);C.equip(s,'axe');const before=I.data(s).stamina;\n const empty=B.attack(s,{x:0,z:-1},false,true);\n assert.equal(empty.performed,true);assert.equal(empty.hit,false);assert.equal(empty.text,'');assert.ok(I.data(s).stamina<before);\n const a={x:.1,z:-.5,hp:100},b={x:.1,z:-1,hp:100};s.enemies=[a,b];globalThis.WorldMovement={target:()=>b};\n try{assert.equal(B.target(s,{x:0,z:-1},false,true),b);}finally{delete globalThis.WorldMovement;}\n s.world.expeditionInterior={id:'test'};assert.equal(B.attack(s,{x:0,z:-1},false,true).performed,false);\n});\ntest('real radar drawing keeps searched stores muted, visible enemy positions marked, and a compass',()=>{\n const s=state(),hospital=M.landmarks(2).find(b=>b.kind==='hospital');\n s.x=hospital.x;s.z=hospital.z;s.world.expeditionLoot={claimed:{['b:'+hospital.id]:1}};\n s.enemies=[{expedition:true,hp:15,x:s.x+2,z:s.z+1}];\n const q=U.radar(s,M,W),calls=[],ctx={clearRect(){},fillRect(...a){calls.push(['rect',this.fillStyle,a])},beginPath(){},arc(...a){calls.push(['arc',this.fillStyle,a])},moveTo(){},lineTo(){},stroke(){},fill(){},fillText(t){calls.push(['text',t])}};\n U.drawRadar(ctx,{width:120,height:120},q,{x:0,z:1});\n assert.ok(q.buildings.some(b=>b.id===hospital.id&&b.searched));\n assert.ok(calls.some(a=>a[0]==='rect'&&a[1]==='#737b73'));\n assert.ok(calls.some(a=>a[0]==='arc'&&a[1]==='#e16d5b'));\n assert.ok(calls.some(a=>a[0]==='text'&&a[1]==='N'));\n});\ntest('pursuing expedition enemies maintain separation instead of occupying the same point',()=>{\n const T=require(P+'expedition-threats.js'),s=state();\n s.x=192;s.z=192;\n const e={expedition:true,hp:48,x:192,z:196,homeX:192,homeZ:196},other={expedition:true,hp:48,x:192,z:195.2,homeX:192,homeZ:195.2};\n s.enemies=[e,other];let moved=0;\n for(let k=0;k<30;k++){\n  const old=Math.hypot(e.x-other.x,e.z-other.z);\n  if(T.pursue(s,e,s,.18,1.2))moved++;\n  const distance=Math.hypot(e.x-other.x,e.z-other.z);\n  assert.ok(distance>=.679||distance>=old-.001,'Enemies must not move into a stacked position');\n }\n assert.ok(moved>0);\n});\ntest('regional terrain uses finite, normalized world-space surface normals across each chunk boundary',()=>{\n for(let map=0;map<3;map++)for(const x of [-96,-24,0,24,192,480]){\n  const a=M.surfaceNormal(map,81,x,192),b=M.surfaceNormal(map,81,x,192);\n  assert.deepEqual(a,b);assert.ok(a.every(Number.isFinite));assert.ok(a[1]>.8);assert.ok(Math.abs(Math.hypot(...a)-1)<1e-10);\n  const near=M.surfaceNormal(map,81,x+.001,192);\n  assert.ok(Math.hypot(...a.map((n,i)=>n-near[i]))<.002,'Normals must not break abruptly across chunk joins');\n }\n});\ntest('the previous town interior checkpoint cannot hide outdoor regional enemies or disable combat',()=>{\n const G=require(P+'game.js'),Worlds=require(P+'worlds.js'),I=require(P+'immersion.js');\n const s=G.initial();s.world=Worlds.newWorld('apocalypse',81);I.data(s).interior=I.layout(s).buildings[0].id;\n assert.ok(I.room(s));s.world.mapExpedition={active:true};assert.equal(I.room(s),null);\n delete s.world.mapExpedition;assert.ok(I.room(s),'Return to town retains its checkpoint');\n});\ntest('town access repair never clamps real expedition enemies, including after an interior save is restored',()=>{\n const G=require(P+'game.js'),Worlds=require(P+'worlds.js'),I=require(P+'immersion.js'),A=require(P+'world-access.js'),E=require(P+'map-expedition.js'),T=require(P+'expedition-threats.js');\n const s=G.initial();s.world=Worlds.newWorld('apocalypse',81);s.world.sandbox=true;s.regions={};s.x=0;s.z=0;\n const previous=[globalThis.WorldExpedition,globalThis.WorldAccess,globalThis.WorldExpeditionThreats];\n Object.assign(globalThis,{WorldExpedition:E,WorldAccess:A,WorldExpeditionThreats:T});\n try{\n  assert.ok(E.begin(s,2));assert.ok(E.active(s));T.sync(s,true);assert.ok(s.enemies.length>0,'The real region must contain infected');\n  const before=JSON.stringify(s.enemies);A.repair(s);assert.equal(JSON.stringify(s.enemies),before);\n  I.prepare(s);assert.ok(E.active(s));assert.ok(T.valid(s));\n  assert.ok(s.enemies.every(e=>e.expedition&&Math.max(Math.abs(e.x),Math.abs(e.z))>96),'Expedition actors remain in the region, not at the town boundary');\n  const restored=JSON.parse(JSON.stringify(s));I.prepare(restored);\n  assert.ok(E.active(restored)&&T.valid(restored));assert.ok(require(P+'save-audit.js').valid(restored),'Restored expedition must pass the full save audit');\n  assert.ok(restored.enemies.every(e=>Math.max(Math.abs(e.x),Math.abs(e.z))>96));\n }finally{['WorldExpedition','WorldAccess','WorldExpeditionThreats'].forEach((k,i)=>{if(previous[i]===undefined)delete globalThis[k];else globalThis[k]=previous[i];});}\n});\n")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="world-playability.js"></script><script src="render.js"></script>')
# Input buffer is loaded before simulation and used by actual Android touch and desktop controls.
p=r/'render.js'
edit(p,'function attackNow(heavy=false){heavy=heavy===true;if(paused||s.dead||attackCooldown>0||Immersion.room(s))return;',
     "const nfAttackBuffer=WorldPlayability.attackBuffer();\nfunction nfCanAttack(){return !paused&&!window.NFAssetGate&&!document.hidden&&WorldPlayability.readyForCombat(s);}\nfunction attackNow(heavy=false){heavy=heavy===true;const intent=nfAttackBuffer.offer(s,heavy,attackCooldown,nfCanAttack());if(intent!=='now')return intent;")
edit(p,'attackCooldown=Math.max(0,attackCooldown-dt);swing=',
     'attackCooldown=Math.max(0,attackCooldown-dt);const buffered=nfAttackBuffer.take(s,dt,attackCooldown,nfCanAttack());if(buffered)attackNow(buffered.heavy);swing=')
edit(p,'function panel(title){paused=true;',
     'function panel(title){paused=true;nfAttackBuffer.clear();')
edit(p,"const m=$('minimap'),ctx=m.getContext('2d');ctx.clearRect(0,0,120,120);",
     "const m=$('minimap'),ctx=m.getContext('2d');const radar=WorldPlayability.radar(s,window.WorldMapScenery,window.WorldChunks,window.WorldExpeditionInterior);if(radar){WorldPlayability.drawRadar(ctx,m,radar,facing);return;}ctx.clearRect(0,0,120,120);")
# Gate against interior attacks, but never leave the player with stale held input.
p=r/'clean-hud.js'
edit(p,"function allowed(){return !paused&&!s.dead&&!Immersion.room(s)&&!document.hidden;}",
     "function allowed(){return nfCanAttack();}")
edit(p,"window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});",
     "window.addEventListener('blur',()=>{clear();nfAttackBuffer.clear();});document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();nfAttackBuffer.clear();}});")
edit(p,"setBar(stam,Immersion.data(s).stamina);};",
     "setBar(stam,Immersion.data(s).stamina);if(attack){const unfit=!WorldPlayability.readyForCombat(s);attack.disabled=unfit;attack.setAttribute('aria-disabled',String(unfit));}};")
# Actual combat logic now handles regional interiors and never refuses to swing at empty air.
p=r/'combat-v2.js'
edit(p,"function valid(s){return !s.dead&&!I.room(s)}",
     "function valid(s){return !s.dead&&s.hp>0&&!s.world.expeditionInterior&&!I.room(s)}")
edit(p,"const reach=weapon(s)?.range||1.9;return s.enemies.filter(e=>e.hp>0&&G.dist(s,e)<=reach&&los(s,e)&&(auto||facing(s,e,f,heavy?.32:.12))).sort((a,b)=>G.dist(s,a)-G.dist(s,b))[0]||null;",
     "const reach=weapon(s)?.range||1.9,available=s.enemies.filter(e=>e.hp>0&&G.dist(s,e)<=reach&&los(s,e)&&(auto||facing(s,e,f,heavy?.32:.12))),locked=auto?root.WorldMovement?.target(s):null;return available.includes(locked)?locked:available.sort((a,b)=>G.dist(s,a)-G.dist(s,b))[0]||null;")
edit(p,"if(auto&&!e&&!root.WorldExpedition?.active(s)&&!root.Settlement?.barrierTarget(s,f,a?.range||1.9))return {performed:false,hit:false,text:'Move closer to a clear target.'};",
     "")
edit(p,"const barrier=root.Settlement?.strikeBarrier(s,f,a?.range||1.9,damage);",
     "const barrier=!root.WorldExpedition?.active(s)&&root.Settlement?.strikeBarrier(s,f,a?.range||1.9,damage);")
edit(p,"text:root.WorldExpedition?.active(s)?'':isRanged?'Shot missed.':'Attack missed.'",
     "text:isRanged?'Shot missed.':''")
edit(p,"if(!valid(s)){guard(s,false);return ''}",
     "if(!valid(s)){guard(s,false);a.stamina=clamp(a.stamina+dt*13*(root.Progression?.recovery(s)??1),0,100);return ''}")
# Prevent old town-bound movement actions and doors from affecting real regional interiors.
p=r/'movement.js'
edit(p,"function safe(s){return !s.dead&&!I.room(s)",
     "function safe(s){return !s.dead&&!s.world.expeditionInterior&&!I.room(s)")
edit(p,"function crossGate(s,dx,dz,dt,neighbors,travel,canTravel,arrival){if(root.WorldVehicles?.driver(s))return null;",
     "function crossGate(s,dx,dz,dt,neighbors,travel,canTravel,arrival){if(root.WorldExpedition?.active(s)||root.WorldVehicles?.driver(s))return null;")
# Keep loading all startup rigs, but optional failures and distant actors must never freeze a live game.
p=Path('project/tools/visual-runtime.mjs')
edit(p,"status.preloadReady=false;window.NFAssetGate=true;",
     "status.preloadReady=false;status.preloadSettled=false;window.NFAssetGate=true;")
edit(p,"status.preloadReady=status.preload.ready===ids.length&&status.preload.failed.length===0;\n     if(!status.preloadReady)status.error='Campaign preload failed: '+status.preload.failed.join('; ');",
     "status.preloadReady=status.preload.ready===ids.length&&status.preload.failed.length===0;status.preloadSettled=true;\n     if(!status.preloadReady)status.preloadWarning='Some optional models or textures were unavailable: '+status.preload.failed.join('; ');")
edit(p,"status.preloadComplete=status.preloadReady===true&&status.preloadVisibleReady&&Object.values(surfaceState).every(v=>v!=='loading');window.NFAssetGate=!status.preloadComplete;",
     "const readiness=window.WorldPlayability.startupState({settled:status.preloadSettled,playerReady:!!player.body,surfacesReady:Object.values(surfaceState).every(v=>v!=='loading'),failures:status.preload?.failed.length||0});status.preloadComplete=readiness.complete;status.preloadDegraded=readiness.degraded;window.NFAssetGate=!status.preloadComplete;")
# A nearby threat must remain legible even when loading a model on a low-end device.
edit(p,"const ring=new T.Mesh(ringGeo,materials.poi);ring.rotation.x=-Math.PI/2;ring.position.y=.065;proxy.add(ring);root.add(proxy);",
     """const threat=id.startsWith('enemy:'),im=threat?(materials.nfThreatProxy??=new T.MeshBasicMaterial({color:0x9b5748})):materials.poi;
const ring=new T.Mesh(ringGeo,im);ring.rotation.x=-Math.PI/2;ring.position.y=.065;ring.scale.setScalar(threat?1.65:1);proxy.add(ring);
if(threat){
 const coat=materials.nfThreatCoat??=new T.MeshStandardMaterial({color:0x584f43,roughness:.95}),skin=materials.nfThreatSkin??=new T.MeshStandardMaterial({color:0x8a8d73,roughness:.95});
 shape(proxy,sphereGeo,skin,0,1.49,0,.15,.19,.15);
 shape(proxy,boxGeo,coat,0,1.08,0,.36,.54,.23);
 for(const side of [-1,1]){
  const arm=shape(proxy,cylGeo,coat,side*.23,1.03,.14,.11,.48,.11);arm.rotation.x=-.65;
  shape(proxy,cylGeo,coat,side*.105,.48,0,.15,.65,.15);
 }
}
root.add(proxy);""")
# Force a close enemy to at least a static body at aggressive adaptive LOD.
edit(p,"const v=window.CombatV2?.visual(st,e,i)||{},tier=window.WorldPerformance.lod(d,view.zoom,loadFactor),far=tier!=='animated';",
     "const v=window.CombatV2?.visual(st,e,i)||{},baseTier=window.WorldPerformance.lod(d,view.zoom,loadFactor),tier=d<5&&['hidden','marker'].includes(baseTier)?'static':baseTier,far=tier!=='animated';")
# Do not display dead fallback actors standing upright or redirect input to an invisible enemy.
edit(p,"if(e.hp<=0){if(a.body){a.fall=",
     "if(e.hp<=0){if(a.proxy&&!a.body){a.proxy.rotation.x=-Math.PI/2;a.proxy.position.y=.18;}if(a.body){a.fall=")


# Route the regional HUD through the tested radar and keep pursuers separated.
# Exactly one draw pass: avoid drawing the legacy town panel underneath the regional view.
p=r/'render.js'
edit(p,"const radar=WorldPlayability.radar(s,window.WorldMapScenery,window.WorldChunks,window.WorldExpeditionInterior);if(radar){WorldPlayability.drawRadar(ctx,m,radar,facing);return;}",
     "if(window.WorldExpedition?.active(s))return;")
p=r/'expedition-content-ui.js'
edit(p,"  ctx.clearRect(0,0,w,h);\n  if(p){\n   indoorMap(ctx,w,h,p);hint.hidden=false;",
     """  const radar=window.WorldPlayability?.radar(s,window.WorldMapScenery,window.WorldChunks,I,range);
  if(radar)window.WorldPlayability.drawRadar(ctx,mini,radar,facing);
  else ctx.clearRect(0,0,w,h);
  if(p){
   if(!radar)indoorMap(ctx,w,h,p);hint.hidden=false;""")
edit(p,"  ctx.fillStyle='#26382f';ctx.fillRect(0,0,w,h);",
     "  if(!radar){ctx.fillStyle='#26382f';ctx.fillRect(0,0,w,h);")
edit(p,"ctx.fillText('N',cx,10);\n  const site=A.near(s)",
     "ctx.fillText('N',cx,10);}\n  const site=A.near(s)")
# Prevent several pursuers from walking into one visual and collision position.
p=r/'expedition-threats.js'
edit(p,"  if(Math.hypot(q.x-e.homeX,q.z-e.homeZ)>32||c.blocked(q,.35))continue;\n  Object.assign(e,q);return true;",
     """  if(Math.hypot(q.x-e.homeX,q.z-e.homeZ)>32||c.blocked(q,.35))continue;
  const crowded=s.enemies.some(other=>{
   if(other===e||!other.expedition||other.hp<=0)return false;
   const before=Math.hypot(e.x-other.x,e.z-other.z),after=Math.hypot(q.x-other.x,q.z-other.z);
   // Already-overlapping enemies can move apart, but cannot overlap further.
   return after<.68&&after<before-.001;
  });
  if(crowded)continue;
  Object.assign(e,q);return true;""")


# Smooth streamed ground lighting, keep remote proxies inexpensive, and expose real actor visibility.
p=r/'map-scenery.js'
edit(p,"function cover(map,i,j,seed){",
"""// A world-space normal field independent of chunk tessellation or view distance.
// Evaluate on the same two-metre surface used for actor and building placement.
function surfaceNormal(map,seed,x,z){
 const step=1;
 const nx=(surface(map,seed,x-step,z)-surface(map,seed,x+step,z))/(2*step);
 const nz=(surface(map,seed,x,z-step)-surface(map,seed,x,z+step))/(2*step);
 const n=Math.hypot(nx,1,nz);
 return [nx/n,1/n,nz/n];
}
function cover(map,i,j,seed){""")
edit(p,"collision,elevation,surface,cover,architecture","collision,elevation,surface,surfaceNormal,cover,architecture")
p=Path('project/tools/visual-runtime.mjs')
edit(p,"const detail=near?24:c.distance<38?16:12;","const detail=expedition?(near?24:12):near?24:c.distance<38?16:12;")
edit(p,"const pos=geo.attributes.position,uv=geo.attributes.uv,colors=[];","const pos=geo.attributes.position,uv=geo.attributes.uv,colors=[],normals=[];")
edit(p,"pos.setXYZ(i,x,height,z);uv.setXY(i,x/150+.5,z/150+.5);",
     "pos.setXYZ(i,x,height,z);uv.setXY(i,x/150+.5,z/150+.5);\n       if(expedition)normals.push(...window.WorldMapScenery.surfaceNormal(st.world.mapJourney.map,st.world.mapJourney.seed,x,z));")
edit(p,"geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();",
     "geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(expedition)geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else geo.computeVertexNormals();geo.computeBoundingSphere();")
# Keep proxy silhouettes limited to close actors; distant LOD markers stay cheap.
edit(p,"const coat=materials.nfThreatCoat??=new T.MeshStandardMaterial({color:0x584f43,roughness:.95}),skin=materials.nfThreatSkin??=new T.MeshStandardMaterial({color:0x8a8d73,roughness:.95});\n shape(proxy",
     "const silhouette=new T.Group();silhouette.name='nf-proxy-silhouette';proxy.add(silhouette);\n const coat=materials.nfThreatCoat??=new T.MeshStandardMaterial({color:0x584f43,roughness:.95}),skin=materials.nfThreatSkin??=new T.MeshStandardMaterial({color:0x8a8d73,roughness:.95});\n shape(silhouette")
edit(p,"shape(proxy,boxGeo,coat,0,1.08,0,.36,.54,.23);","shape(silhouette,boxGeo,coat,0,1.08,0,.36,.54,.23);")
edit(p,"const arm=shape(proxy,cylGeo,coat,side*.23,1.03,.14,.11,.48,.11);","const arm=shape(silhouette,cylGeo,coat,side*.23,1.03,.14,.11,.48,.11);")
edit(p,"shape(proxy,cylGeo,coat,side*.105,.48,0,.15,.65,.15);","shape(silhouette,cylGeo,coat,side*.105,.48,0,.15,.65,.15);")
edit(p,"a.proxy.visible=tier==='marker'||!a.body&&tier!=='hidden';}if(e.hp<=0)",
     "a.proxy.visible=tier==='marker'||!a.body&&tier!=='hidden';const model=a.proxy.getObjectByName('nf-proxy-silhouette');if(model)model.visible=!a.body&&d<9;}if(e.hp<=0)")
# A town interior checkpoint is not the active room during a regional expedition.
p=r/'immersion.js'
edit(p,"function room(s){const id=data(s).interior;return layout(s).buildings.find(b=>b.id===id)||null;}",
     "function room(s){if(s.world.mapExpedition?.active)return null;const id=data(s).interior;return layout(s).buildings.find(b=>b.id===id)||null;}")
# Make the real renderer report whether a fallback or a body is being displayed.
p=Path('project/tools/visual-runtime.mjs')
edit(p,"ready:!!a.body,visible:!!a.body?.visible,tier:a.lodTier,failed:!!a.failed",
     "ready:!!a.body,visible:!!a.body?.visible&&a.root.visible,proxyVisible:!!(a.proxy?.parent===a.root&&a.proxy.visible&&a.root.visible),position:a.root.position.toArray(),tier:a.lodTier,failed:!!a.failed")


# Town pathfinding must never clamp expedition actors or invalidate the real save checkpoint.
p=r/'world-access.js'
edit(p,"function repair(s){if(I.room(s))return;","function repair(s){if(s.world.mapExpedition?.active||I.room(s))return;")


from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text()
 assert s.count(a)==1,(p,a[:100],s.count(a))
 p.write_text(s.replace(a,b,1))
p=r/'expedition-interior.js'
edit(p,"if(cache.size>=CAP)",'''// Search points sit beside real furniture on the central aisle. Keep the legacy
 // stash position and all collision footprints identical for old indoor saves.
 const containers=[{id:'b:'+b.id,propId:stash.id,type:stash.type,label:stash.label,access,primary:true,reach:REACH}];
 stash.searchId=containers[0].id;
 for(const prop of props){
  if(prop.loot||['bed','bunk'].includes(prop.type)||(prop.type==='bench'&&b.kind!=='hospital'))continue;
  const at={x:prop.x-prop.side*(prop.w/2+.42),z:prop.z};
  if(solid(plan,at.x,at.z)||Math.hypot(at.x-entry.x,at.z-entry.z)<.95)continue;
  let reachable=true;for(let i=0;i<=12;i++)if(solid(plan,b.x+(at.x-b.x)*i/12,at.z)){reachable=false;break;}
  if(!reachable)continue;
  const label=prop.type==='bench'?'Waiting area belongings':prop.type==='sofa'?'Sofa cushions':prop.type==='sink'?'Sink cabinet':prop.label;
  const id='c:'+b.id+':'+prop.id;prop.searchId=id;
  containers.push({id,propId:prop.id,type:prop.type,label,access:at,primary:false,reach:.88});
 }
 plan.containers=containers;
 if(cache.size>=CAP)''')
edit(p,"function blocked(s,x,z)",'''function nearContainer(s){
 const p=current(s);if(!p||atExit(s))return null;
 let best=null,distance=Infinity;
 for(const c of p.containers){const d=Math.hypot(s.x-c.access.x,s.z-c.access.z);if(d<=c.reach&&d<distance){best=c;distance=d;}}
 return best;
}
function blocked(s,x,z)''')
edit(p,"atExit,nearLoot,blocked","atExit,nearLoot,nearContainer,blocked")
p=r/'expedition-content.js'
edit(p,"function valid(s){",r'''const containerKey=/^c:map[0-2]_-?\d{1,3}_-?\d{1,3}(?:_s[0-3]|_l0)?:-?1:[0-2]$/;
const claimedMap=a=>!!a&&!Array.isArray(a)&&typeof a==='object';
function valid(s){''')
edit(p,"const keys=Object.keys(a.claimed);return keys.length<=LIMIT&&keys.every(k=>siteKey.test(k)&&a.claimed[k]===1);",'''const keys=Object.keys(a.claimed),extra=a.containers;
 if(extra!==undefined&&!claimedMap(extra))return false;
 const secondary=Object.keys(extra||{});
 return keys.length+secondary.length<=LIMIT&&keys.every(k=>siteKey.test(k)&&a.claimed[k]===1)&&secondary.every(k=>containerKey.test(k)&&extra[k]===1);''')
edit(p,"return {...v,at,distance:Math.hypot(s.x-at.x,s.z-at.z),searched:Object.hasOwn(claimed,v.id)};",'''const searched=Object.hasOwn(claimed,v.id);
  return {...v,at,distance:Math.hypot(s.x-at.x,s.z-at.z),searched};''')
edit(p,"}).filter(v=>v.distance<=Math.min(range,64)).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));",''' }).filter(v=>v.distance<=Math.min(range,64)).map(v=>({...v,complete:v.kind==='wreck'?v.searched:buildingComplete(s,v.id.slice(2))})).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));''')
edit(p,"function near(s){",'''function searched(s,id){
 const a=s?.world?.expeditionLoot;return typeof id==='string'&&Object.hasOwn(id.startsWith('c:')?a?.containers||{}:a?.claimed||{},id);
}
function progress(s,p){
 const all=p?.containers||[];const done=all.filter(c=>searched(s,c.id)).length;
 return {total:all.length,done,remaining:all.length-done,complete:all.length>0&&done===all.length};
}
function buildingComplete(s,id){
 if(!searched(s,'b:'+id))return false;
 const q=s.world.mapJourney,p=interior()?.lookup(q.map,q.seed,id);
 return !!p&&progress(s,p).complete;
}
function near(s){''')
edit(p,"function scavenge(s,id){",'''// Secondary objects contain modest, contextual supplies. The old main reward
 // (including special armour, weapons and fuel) is still granted exactly once.
 const propLoot={
 medcabinet:[['bandage',1],['herb',2],['cloth',1]],medicalcart:[['bandage',1],['herb',1],['cloth',2]],reception:[['journal',1],['water',1],['cloth',1]],
 armory:[['boltAmmo',4],['gloves',1],['iron',1]],locker:[['gloves',1],['cloth',2],['boots',1]],sorting:[['cloth',1],['journal',1],['wire',1]],parcel:[['cloth',1],['leather',1],['journal',1],['ration',1]],
 shelf:[['food',1],['water',1],['cloth',1]],fridge:[['food',1],['water',1],['ration',1]],counter:[['cloth',1],['journal',1],['water',1]],display:[['food',1],['cloth',1],['ration',1]],clothes:[['shirt',1],['trousers',1],['cloth',2]],
 toolrack:[['wire',1],['iron',1],['gloves',1]],workbench:[['wire',1],['iron',1],['wood',1]],pallet:[['wood',1],['cloth',1],['iron',1]],crate:[['cloth',1],['iron',1],['ration',1]],
 cupboard:[['food',1],['water',1],['cloth',1]],closet:[['shirt',1],['trousers',1],['cloth',1]],sofa:[['cloth',1],['journal',1],['leather',1]],table:[['food',1],['journal',1],['water',1]],sink:[['cloth',1],['water',1],['herb',1]]
 };
 const specialized={
  hospital:{bench:[['bandage',1],['water',1],['cloth',1]],reception:[['bandage',1],['journal',1],['water',1]],shelf:[['bandage',1],['cloth',1],['herb',1]]},
  military:{crate:[['boltAmmo',4],['ration',1],['bandage',1]],workbench:[['wire',1],['boltAmmo',3],['iron',1]],locker:[['gloves',1],['helmet',1],['cloth',1]]},
  mall:{display:[['shirt',1],['cloth',1],['trousers',1]],shelf:[['food',1],['water',1],['cloth',1]]},
  mail:{shelf:[['journal',1],['cloth',1],['wire',1]],counter:[['journal',1],['cloth',1],['wire',1]]},
  industrial:{crate:[['iron',1],['wire',1],['gloves',1]],shelf:[['wire',1],['iron',1],['cloth',1]]},
  fire:{crate:[['bandage',1],['gloves',1],['iron',1]],locker:[['gloves',1],['bandage',1],['cloth',1]]}
 };
 function secondarySupplies(q,p,c){
  const list=specialized[p.building.kind]?.[c.type]||propLoot[c.type]||[['cloth',1],['water',1]];
  const h=c.id.split('').reduce((a,b)=>Math.imul(a,33)+b.charCodeAt(0)|0,q.seed|0);
  const n=(h>>>0)%list.length;
  return [list[n],...(p.building.landmark&&(h>>>8)%5===0?[list[(n+1)%list.length]]:[])];
 }
 function full(s){const a=s.world.expeditionLoot;return !!a&&Object.keys(a.claimed).length+Object.keys(a.containers||{}).length>=LIMIT;}
 function searchSecondary(s,id,I){
  const p=I?.current(s),c=I?.nearContainer(s);
  if(!I?.active(s)||!I.valid(s)||!p||!c||c.primary||c.id!==id)return {ok:false,text:'Approach that container inside the building.'};
  if(searched(s,id))return {ok:false,text:c.label+' has already been searched.'};
  if(full(s))return {ok:false,text:'Expedition record is full; your previous searches are preserved.'};
  const loot=secondarySupplies(s.world.mapJourney,p,c),next={...s.inventory},tmp={...s,inventory:next};
  if(!loot.every(([k,n])=>C.grant(tmp,k,n)))return {ok:false,text:'Could not store these supplies.'};
  const a=record(s);if(!a)return {ok:false,text:'Invalid expedition record.'};
  Object.assign(s.inventory,next);(a.containers??={})[id]=1;
  return {ok:true,site:id,loot:loot.map(([id,count])=>({id,count})),fuel:0,text:c.label+': recovered '+loot.map(([k,n])=>n+' × '+C.items[k].name).join(', ')+'.'};
 }
 function scavenge(s,id){''')
edit(p,"const I=interior();let v;","const I=interior();if(typeof id==='string'&&containerKey.test(id))return searchSecondary(s,id,I);let v;")
edit(p,"const old=s.world.expeditionLoot;\n if(old&&Object.keys(old.claimed).length>=LIMIT)","if(full(s))")
edit(p,"const api={valid,sites,near,scavenge,REACH,LIMIT}","const api={valid,sites,near,scavenge,searched,progress,buildingComplete,REACH,LIMIT}")
p=r/'expedition-content-ui.js'
edit(p,"if(I.nearLoot(s)){collect('b:'+p.building.id);return;}","const c=I.nearContainer(s);if(c){collect(c.id);return;}")
edit(p,"toast('Approach the storage or the doorway.');","toast('Approach highlighted furniture or the doorway.');")
edit(p,"const p=I.current(s);if(p&&I.nearLoot(s))collect('b:'+p.building.id);","const c=I.nearContainer(s);if(c)collect(c.id);")
edit(p,"else toast('Walk up to the storage before searching.');","else toast('Walk up to highlighted furniture before searching.');")
edit(p,".find(q=>!q.searched);",".find(q=>!(q.complete??q.searched));")
edit(p,"prop.loot&&!s.world.expeditionLoot?.claimed?.['b:'+b.id]","prop.searchId&&!A.searched(s,prop.searchId)")
edit(p,"else if(I.nearLoot(s))hint.textContent=s.world.expeditionLoot?.claimed?.['b:'+p.building.id]?p.stash.label+' · Searched':'Interact · Search '+p.stash.label;\n   else hint.textContent=p.building.name;",'''else {
    const c=I.nearContainer(s),progress=A.progress(s,p);
    hint.textContent=c?(A.searched(s,c.id)?c.label+' · Searched':'Interact · Search '+c.label):p.building.name+' · '+(progress.complete?'Fully searched':progress.remaining+' unsearched');
   }''')
edit(p,"site.searched?'#737b73'","(site.complete??site.searched)?'#737b73'")
edit(p,".find(q=>!q.searched&&q.kind!=='wreck')",".find(q=>!(q.complete??q.searched)&&q.kind!=='wreck')")
edit(p,"else if(site)hint.textContent='Interact · Enter '+site.name;","else if(site)hint.textContent='Interact · Enter '+site.name+((site.complete??site.searched)?' · Searched':'');")
p=r/'world-playability.js'
edit(p,"props:(room.props||[]).map(p=>({...p,searched}))","props:(room.props||[]).map(p=>({...p,searched:p.searchId?(p.searchId.startsWith('c:')?!!w.expeditionLoot?.containers?.[p.searchId]:searched):false}))")
edit(p,"buildings.push({...p,searched:!!w.expeditionLoot?.claimed?.['b:'+p.id]});","{const searched=!!w.expeditionLoot?.claimed?.['b:'+p.id],complete=searched&&(root.WorldExpeditionContent?.buildingComplete(s,p.id)??searched);buildings.push({...p,searched,complete});}")
edit(p,"b.searched?'#737b73'","(b.complete??b.searched)?'#737b73'")
edit(p,"p.loot&&!p.searched","(p.searchId||p.loot)&&!p.searched")
p=r/'save-audit.js'
edit(p,"if(T&&!T.valid(s))return false;const w=s.world;",'''if(T&&!T.valid(s))return false;const A=typeof module!=='undefined'?require('./expedition-content.js'):root.WorldExpeditionContent;if(A&&!A.valid(s))return false;const w=s.world;''')
p=Path('project/tools/visual-runtime.mjs')
edit(p,"if(q.type==='armory'||q.type==='locker')for",'''if(q.type==='fridge'){
     // Shelf dividers and stocked packages are visible in the glazed door inset.
     for(let k=0;k<3;k++){B(ivory,front-S*.042,tall*.27+k*.23,zz,.024,.028,d/doors*.76);for(let a=0;a<3;a++)B(stackColors[(i+j+k+a)%stackColors.length],front-S*.045,tall*.325+k*.23,zz+(a-1)*d/doors*.22,.025,.075,d/doors*.14);}
    }
    if(q.type==='armory'||q.type==='locker')for''')
edit(p,"if(q.type==='clothes'){B(col,x,y+.32,zz,w*.57,.48,.10);continue;}",'''if(q.type==='clothes'){
      B(metal,x,y+.57,zz,.09,.045,.10);B(col,x,y+.31,zz,w*.49,.38,.09);
      for(const arm of [-1,1])B(col,x+arm*w*.30,y+.37,zz,w*.17,.21,.09);
      continue;
     }
     if(q.type==='toolrack'&&k>0){B(metal,x-S*w*.22,y+.16,zz,.065,.24,.06);B(wood,x-S*w*.22,y+.06,zz,.08,.10,.08);continue;}''')
edit(p,"for(const side of [-1,1])B(cush,x,.56,z+side*d*.44,w*.87,.28,.14);",'''for(const side of [-1,1])B(cush,x,.56,z+side*d*.44,w*.87,.28,.14);
   if(q.type==='sofa'){for(const end of [-1,1])B(accent,x+S*w*.16,.56,z+end*d*.24,w*.34,.12,d*.25);}
   if(q.type==='bench'&&b.kind==='hospital'){B(paper,x,.59,z-d*.20,w*.34,.14,d*.23);B(darkwood,x,.68,z-d*.20,w*.17,.045,d*.13);}''')
edit(p,"else if(q.type==='sink'){",'''else if(q.type==='medicalcart'){
    for(const sx of [-1,1])for(const sz of [-1,1])B(black,x+sx*w*.34,.05,z+sz*d*.35,.12,.10,.12);
    B(metal,x,.93,z,w*.88,.06,d*.88);
    B(ivory,x,.99,z-d*.25,w*.48,.12,d*.28);B(red,x,.99,z+d*.17,w*.36,.12,d*.22);
    for(const end of [-1,1])B(metal,x,.99,z+end*d*.45,w*.85,.09,.035);
   }
   else if(q.type==='sink'){''')
edit(p,"status.expeditionInterior={id:b.id,name:b.name,kind:b.kind,furniture:p.props.length,style:c.floor};",'''// One subtle ground cue only for the reachable, unsearched object.
 const ring=new T.Mesh(ringGeo,materials.nfRoomSearchRing??=new T.MeshBasicMaterial({color:0xf1d497,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.visible=false;ring.userData.shared=true;local.add(ring);world.userData.nfRoomSearchRing=ring;
 status.expeditionInterior={id:b.id,name:b.name,kind:b.kind,furniture:p.props.length,style:c.floor,searchables:p.containers.length};''')
edit(p,"function dressExpeditionDetails(group,map,i,j,seed){",'''function updateRoomSearch(st){
 const marker=world?.userData.nfRoomSearchRing;if(!marker||!status.expeditionInterior)return;
 const I=window.WorldExpeditionInterior,A=window.WorldExpeditionContent,p=I?.current(st),c=p?I.nearContainer(st):null;
 marker.visible=!!c&&!A?.searched(st,c.id);
 if(c&&p)marker.position.set(c.access.x-p.building.x,.066,c.access.z-p.building.z);
 status.expeditionInterior.searchTarget=c?.id||null;
 status.expeditionInterior.remaining=p&&A?A.progress(st,p).remaining:0;
}
function dressExpeditionDetails(group,map,i,j,seed){''')
edit(p,"else streamWorld(st,L,open);syncResources(st);","else streamWorld(st,L,open);updateRoomSearch(st);syncResources(st);")

Path('project/tests/worlds-multi-container.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict');\nconst path='../android/app/src/main/assets/';\nconst G=require(path+'game.js'),W=require(path+'worlds.js'),S=require(path+'save-audit.js'),E=require(path+'map-expedition.js'),J=require(path+'map-journey.js'),A=require(path+'expedition-content.js'),I=require(path+'expedition-interior.js'),M=require(path+'map-scenery.js'),C=require(path+'catalog.js'),P=require(path+'world-playability.js'),Chunks=require(path+'world-chunks.js');\nfunction initial(map,b,seed=42){\n const s=G.initial();s.world=W.newWorld('apocalypse',seed);s.world.sandbox=true;s.regions={};assert(E.begin(s,map));const q=J.arrival(map,s.world.mapJourney.seed,b.door);assert(q);Object.assign(s,q);s.world.mapJourney.positions[map]={...q};assert(E.prepare(s));assert(I.enter(s,b.id));return s;\n}\nfunction walk(s,p){\n for(let j=0;j<300;j++){const dx=p.x-s.x,dz=p.z-s.z;if(Math.hypot(dx,dz)<.10)return;assert(E.move(s,dx,dz,.1));}throw Error('Blocked: '+JSON.stringify(p));\n}\ntest('real furniture search points remain reachable and distinct over thousands of generated interiors',()=>{\n let n=0,secondaries=0;const kinds=new Set();\n for(let map=0;map<3;map++)for(const seed of [0,42,999])for(let i=-8;i<20;i++)for(let j=-8;j<20;j++)for(const b of M.generate(map,i,j,seed).buildings){\n  const p=I.lookup(map,seed,b.id);assert(p);assert(p.containers.length>=2,b.id);kinds.add(b.kind);\n  assert.equal(new Set(p.containers.map(c=>c.id)).size,p.containers.length);\n  for(const c of p.containers){\n   assert(p.props.some(prop=>prop.id===c.propId&&prop.searchId===c.id));assert(!I.solid(p,c.access.x,c.access.z),c.id);\n   assert(Math.hypot(c.access.x-p.entry.x,c.access.z-p.entry.z)>.85,c.id);\n   for(let k=0;k<=8;k++){\n    assert(!I.solid(p,b.x,p.entry.z+(c.access.z-p.entry.z)*k/8),c.id);\n    assert(!I.solid(p,b.x+(c.access.x-b.x)*k/8,c.access.z),c.id);\n   }\n   const fake={world:{mapJourney:{map,seed},expeditionInterior:{id:b.id,map}},x:c.access.x,z:c.access.z};\n   assert.equal(I.nearContainer(fake)?.id,c.id);\n   if(!c.primary)secondaries++;\n  }n++;\n }\n assert(n>5000);assert(secondaries>9000);assert(kinds.size>=8);\n});\ntest('secondary searches are deterministic, contextual, persistent, and cannot duplicate the original stash',()=>{\n const allowed={hospital:['bandage','herb','water','cloth','journal'],military:['boltAmmo','gloves','iron','wire','ration','bandage','helmet','cloth'],mail:['cloth','journal','wire','leather','ration'],mall:['food','water','cloth','shirt','trousers','journal','ration'],gas:['food','water','cloth','ration','iron','wire','gloves','journal']};\n for(let map=0;map<3;map++)for(const b of M.landmarks(map)){\n  const s=initial(map,b),p=I.current(s);\n  const first=p.containers[1];assert(!A.scavenge(s,first.id).ok);assert(!A.scavenge(s,'c:'+b.id+':1:99').ok);\n  walk(s,p.access);const main=A.scavenge(s,'b:'+b.id);assert(main.ok,b.id);const mainInventory={...s.inventory};\n  assert(!A.progress(s,p).complete);assert.equal(A.progress(s,p).done,1);\n  assert(!A.buildingComplete(s,b.id));assert(S.valid(s));\n  const old=JSON.parse(JSON.stringify(s));assert.equal(old.world.expeditionLoot.containers,undefined);assert(E.prepare(old));assert(S.valid(old));assert(!A.scavenge(old,'b:'+b.id).ok);\n  for(const c of p.containers.slice(1)){\n   // Traverse the central aisle before moving alongside the actual object.\n   walk(s,{x:b.x,z:c.access.z});walk(s,c.access);assert.equal(I.nearContainer(s)?.id,c.id);\n   const dupe=JSON.parse(JSON.stringify(s));assert(E.prepare(dupe));\n   const got=A.scavenge(s,c.id);assert(got.ok,c.id+': '+got.text);assert.equal(got.fuel,0);\n   assert.deepEqual(A.scavenge(dupe,c.id).loot,got.loot);assert(S.valid(s));\n   for(const item of got.loot){assert(C.items[item.id]);assert.notEqual(C.items[item.id].rarity,'Legendary');if(allowed[b.kind])assert(allowed[b.kind].includes(item.id),b.kind+':'+item.id);}\n   const inventory={...s.inventory};assert(!A.scavenge(s,c.id).ok);assert.deepEqual(s.inventory,inventory);\n  }\n  assert(A.progress(s,p).complete);assert(A.buildingComplete(s,b.id));\n  const reload=JSON.parse(JSON.stringify(s));assert(E.prepare(reload));assert(S.valid(reload));assert(A.progress(reload,I.current(reload)).complete);assert.deepEqual(reload.inventory,s.inventory);\n  assert.deepEqual(Object.keys(reload.world.expeditionLoot.claimed),['b:'+b.id]);assert(Object.keys(reload.world.expeditionLoot.containers).length===p.containers.length-1);\n  assert(C.weight(reload)>=Object.entries(mainInventory).reduce((v,[k,n])=>v+n*C.items[k].weight,0));\n  walk(reload,{x:b.x,z:reload.z});walk(reload,p.entry);assert(I.leave(reload));assert(!A.scavenge(reload,first.id).ok);\n  assert(A.sites(reload,12).find(v=>v.id==='b:'+b.id)?.complete);\n }\n});\ntest('minimap identifies the exact searchable prop and keeps partly searched buildings visible',()=>{\n const b=M.landmarks(2).find(q=>q.kind==='hospital'),s=initial(2,b),p=I.current(s);\n global.WorldExpeditionContent=A;\n try{\n  walk(s,p.access);assert(A.scavenge(s,'b:'+b.id).ok);\n  const radar=P.radar(s,M,Chunks,I);assert(radar.props.find(v=>v.loot).searched);\n  assert(radar.props.some(v=>v.searchId&&!v.searched));\n  walk(s,p.entry);assert(I.leave(s));assert(!P.radar(s,M,Chunks,I).buildings.find(v=>v.id===b.id).complete);\n  assert(I.enter(s,b.id));\n  for(const c of p.containers.slice(1)){walk(s,{x:b.x,z:c.access.z});walk(s,c.access);assert(A.scavenge(s,c.id).ok);}\n  walk(s,{x:b.x,z:s.z});walk(s,p.entry);assert(I.leave(s));assert(P.radar(s,M,Chunks,I).buildings.find(v=>v.id===b.id).complete);\n }finally{delete global.WorldExpeditionContent;}\n});\ntest('malformed secondary records fail validation without altering old records',()=>{\n const b=M.landmarks(2).find(q=>q.kind==='hospital'),s=initial(2,b),p=I.current(s);\n walk(s,p.access);assert(A.scavenge(s,'b:'+b.id).ok);\n for(const bad of [null,[],{bad:1},{[p.containers[1].id]:2},{'c:map2_1_1:1:99':1}]){\n  const copy=JSON.parse(JSON.stringify(s));copy.world.expeditionLoot.containers=bad;assert(!A.valid(copy));assert(!S.valid(copy));assert(!A.scavenge(copy,'b:'+b.id).ok);\n }\n assert(A.valid(s));assert(S.valid(s));\n});\n")


from pathlib import Path
r=Path('project/android/app/src/main/assets')
p=r/'expedition-content-ui.js'
edit(p,"const prev=lastHUD;old(now);",'''const prev=lastHUD;old(now);
  // The reward toast has priority while it is visible; the interaction prompt
  // resumes once the feedback clears. Never cover the actual loot result.
  hint.classList?.toggle('nf-feedback-active',!!$('message')?.textContent?.trim());''')
p=r/'index.html'
edit(p,"#nf-expedition-hint[hidden],body.nf-modal-open #nf-expedition-hint{display:none!important}","#nf-expedition-hint[hidden],body.nf-modal-open #nf-expedition-hint{display:none!important}\n#nf-expedition-hint.nf-feedback-active{visibility:hidden!important}")

Path('project/tests/worlds-wreck-markers.test.cjs').write_text("const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');\nconst ui=fs.readFileSync(path.join(__dirname,'../android/app/src/main/assets/expedition-content-ui.js'),'utf8');\ntest('wrecks are not automatically marked but remain searchable with Interact',()=>{\n const wreck={id:'w:0:8:8',kind:'wreck',name:'Abandoned truck',distance:10,x:6,z:8};\n const hospital={id:'b:map0_8_8',kind:'building',facility:'hospital',name:'Clinic',distance:14,x:14,z:0,w:6,d:6};\n const state={world:{mapJourney:{map:0}},x:0,z:0},rects=[],messages=[];\n let nearby=null,sites=[wreck],hint,claimed=null;\n const ctx=new Proxy({}, {get(obj,key){if(key==='fillRect')return (...args)=>rects.push(args);return obj[key]??(()=>{});}});\n const message={textContent:''},classes=new Set();const el={message,gather:{},minimap:{getContext:()=>ctx,width:100,height:100},search:{}};\n const A={near:()=>nearby,sites:()=>sites,scavenge:(s,id)=>{claimed=id;return {ok:true,text:'Recovered supplies'};}};\n const context={window:{WorldExpeditionContent:A,WorldExpedition:{active:()=>true},WorldExpeditionInterior:{active:()=>false}},document:{createElement:()=>({hidden:true,textContent:'',classList:{toggle:(name,active)=>active?classes.add(name):classes.delete(name)}}),body:{append:x=>hint=x}},$:id=>el[id],paused:false,s:state,toast:x=>messages.push(x),persist:()=>true,Expansion:{log(){}},updateHUD(){},lastHUD:0,WorldMapScenery:{roadPeriod:()=>192},facing:{x:0,z:1}};\n vm.createContext(context);vm.runInContext(ui,context);\n context.updateHUD(1000);\n assert.equal(hint.hidden,true);assert.equal(hint.textContent,'');assert.equal(rects.length,1,'only background, no wreck marker');\n nearby=wreck;wreck.distance=1;context.updateHUD(1200);\n assert.equal(hint.hidden,true);\n el.gather.onclick();assert.equal(claimed,wreck.id);assert.equal(messages.at(-1),'Recovered supplies');\n nearby=null;sites=[wreck,hospital];rects.length=0;context.updateHUD(1400);\n assert.equal(rects.length,2,'only background and hospital');assert.equal(hint.hidden,false);assert.match(hint.textContent,/Clinic/);assert.doesNotMatch(hint.textContent,/Abandoned/);\n message.textContent='Recovered 1 × Bandage';context.updateHUD(1410);assert(classes.has('nf-feedback-active'));\n message.textContent='';context.updateHUD(1420);assert(!classes.has('nf-feedback-active'));\n});\n")

# Graphics-only hotfix: the asset renderer is the sole playable renderer.
# Keep the original view canvas for camera input and the independent minimap/HUD.
p=r/'render.js'
s=p.read_text()
begin=s.index('let draw;\nif(gl){')
end=s.index('let lastHUD=0;',begin)
assert 'draw=function' in s[begin:end] and "cv.getContext('2d')" in s[begin:end]
s=s[:begin]+"let draw=()=>{}; // installed by the single 3D bootstrap\n\n"+s[end:]
s=s.replace(",gl=window.NFRealistic?null:cv.getContext('webgl',{antialias:true,alpha:false})","",1)
assert "gl=window.NFRealistic" not in s
s=s.replace("(gl?'WebGL':'Isometric fallback')","(window.NFVisualStatus?.state||'3D renderer waiting')")
s=s.replace("renderer:gl?'WebGL':'Fallback'","renderer:window.NFVisualStatus?.state||'3D renderer waiting'")
s=s.replace("'Canvas: '+cv.width+' × '+cv.height","'Canvas: '+(document.getElementById('realistic-view')?.width||0)+' × '+(document.getElementById('realistic-view')?.height||0)")
p.write_text(s)
p=r/'visual/bootstrap.js'
p.write_text((Path('worlds-completion')/'graphics-bootstrap.js').read_text())
# The bootstrap handles both initial and recovery loading; no legacy warning/reload overlay.
p=r/'index.html'
edit(p,'<script src="startup-gate.js"></script>','')
(r/'startup-gate.js').unlink(missing_ok=True)
p=r/'visual/creator.js'
s=p.read_text()
s=s.replace("window.NFNativeLowMemory=()=>{try{window.NFForceRecovery?.('Android memory warning')}catch{}};","window.NFNativeLowMemory??=()=>{};")
s=s.replace("if(nativeSafe())try{localStorage.setItem('nightfall.worlds.graphics.safe.v14','1')}catch{}","")
p.write_text(s)
# Use bounded textures by default, even for the one-time character preview before world startup.
p=r/'render-options.js'
edit(p,"?s.world.modelTextureBudget:'original';","?s.world.modelTextureBudget:'512';")
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
# Reset decode budget when the previous renderer gives up its shared cache.
anchor="const requested=window.NFModelTextureBudget?.()||'original';const mode=nfBudgetMode??=(window.NFPressureMode&&requested==='original'?'256':requested);"
assert anchor in s
s=s.replace(anchor,"const requested=window.NFSessionTextureBudget||window.NFModelTextureBudget?.()||'512';const mode=nfBudgetMode??=requested;",1)
# Already-queued jobs from a retired renderer must not decode models before the new generation.
anchor="const promise=assetQueue.request(id,()=>new Promise((resolve,reject)=>{"
assert anchor in s
s=s.replace(anchor,"const promise=assetQueue.request(id,()=>new Promise((resolve,reject)=>{if(assets.get(id)!==promise){reject(Error('Retired asset request'));return;}",1)
anchor="window.WorldPerformance.retireCache(assets,assetQueue,g=>"
assert anchor in s
s=s.replace(anchor,"nfBudgetMode=null;Object.assign(nfBudgetStats,{mode:'512',resized:0,beforePixels:0,afterPixels:0,skipped:0,checked:0,maxSourceDimension:0,maxOutputDimension:0});window.WorldPerformance.retireCache(assets,assetQueue,g=>",1)
# Avoid eagerly uploading all campaign rigs to the GPU on a memory-recovery launch.
# The real player is required; other rigs stream through the existing asset queue.
anchor="const generation=++preloadGeneration,ids=A.startupModels(st.world.genre,avatar);"
assert anchor in s
s=s.replace(anchor,"const generation=++preloadGeneration,ids=window.NFPressureMode?[avatar]:A.startupModels(st.world.genre,avatar);",1)
p.write_text(s)
# Regression tests run with the existing gameplay test suite.
t=Path('project/tests/graphics-bootstrap.test.cjs')
t.write_text((Path('worlds-completion')/'graphics-bootstrap.test.cjs').read_text())

# One combined admin log, with explicit save errors and actual renderer details.
p=r/'render.js'
s=p.read_text()
a=s.index("row('Export diagnostic report',")
b=s.index("row('Reset entire game',",a)
s=s[:a]+"row('Copy all diagnostics','All error codes, crash reports, save failures and live performance in one report',()=>window.NFAdminReport());"+s[b:]
a=s.index('function persist(){')
b=s.index('let saveBlocked=false;',a)
assert 'Expansion.save' in s[a:b] and 'Save failed:' in s[a:b]
s=s[:a]+'''function persist(){const attempt={at:new Date().toISOString(),slot,ok:false};window.NFLastSaveAttempt=attempt;try{if(saveBlocked){attempt.error='Save blocked: existing save could not be validated or restored';return false;}window.WorldExpeditionThreats?.capture(s);window.Survival?.sync(s);attempt.ok=Expansion.save(localStorage,storage+slot,JSON.stringify(s),genreKeys[slot-1])===true;if(!attempt.ok)attempt.error='Save returned false';return attempt.ok;}catch(e){attempt.error=String(e.message||e);try{Expansion.log(s.world,"Save failed: "+attempt.error)}catch{}try{window.WorldDiagnostics?.record(localStorage,'Save failed',attempt.error)}catch{}return false}}
'''+s[b:]
p.write_text(s)
p=r/'index.html'
edit(p,'</body>','<script src="admin-report.js"></script></body>')
(r/'admin-report.js').write_text((Path('worlds-completion')/'admin-report.js').read_text())
p=Path('project/android/app/src/main/java/com/nightfall/survival/MainActivity.java')
s=p.read_text()
anchor='        @JavascriptInterface public String lastCrash(){'
assert anchor in s
s=s.replace(anchor,'''        @JavascriptInterface public boolean copyDiagnosticReport(String text){
            if(text==null || text.length()>200000)return false;
            try{
                android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                if(clipboard==null)return false;
                clipboard.setPrimaryClip(android.content.ClipData.newPlainText("NightFall Worlds diagnostics",text));
                return true;
            }catch(Exception e){return false;}
        }
'''+anchor,1)
# This is now a same-engine optimized 3D launch, never the legacy graphics option.
s=s.replace('Launch in recovery graphics','Launch optimized 3D graphics').replace('reload("Recovery graphics")','reload("Optimized 3D graphics")')
p.write_text(s)

# Approved survival overhaul.
exec(compile(Path("worlds-completion/overhaul-integration.py").read_text(), "worlds-completion/overhaul-integration.py", "exec"))

# Vertical interiors and survival detail pass.
exec(compile(Path("worlds-completion/survival-polish.py").read_text(), "worlds-completion/survival-polish.py", "exec"))

# Additional survival systems, occupations, vehicle towing and farm care.
exec(compile(Path("worlds-completion/survival-systems.py").read_text(), "worlds-completion/survival-systems.py", "exec"))

# Persistent world-wide infected and building breach behavior.
exec(compile(Path("worlds-completion/infected-world.py").read_text(), "worlds-completion/infected-world.py", "exec"))

# Versioned sparse curves, settlement clusters, discovered geography, and world aging.
exec(compile(Path("worlds-completion/world-geography.py").read_text(), "worlds-completion/world-geography.py", "exec"))

# Vehicles in the procedural wilderness and safe recovery from remote defeat.
exec(compile(Path("worlds-completion/expedition-vehicles.py").read_text(), "worlds-completion/expedition-vehicles.py", "exec"))

# Existing indoor furniture, physical search points, persistent room arrangements.
exec(compile(Path("worlds-completion/expedition-furniture.py").read_text(), "worlds-completion/expedition-furniture.py", "exec"))

# Remote base defenses, farming, physical beds and container storage with preserved food age.
exec(compile(Path("worlds-completion/remote-shelters.py").read_text(), "worlds-completion/remote-shelters.py", "exec"))

# Original firearms and matching ammunition, articulated combat and interior stealth.
exec(compile(Path("worlds-completion/combat-polish.py").read_text(), "worlds-completion/combat-polish.py", "exec"))

# Live wildlife in navigable countryside and persistent hunting/capture.
exec(compile(Path("worlds-completion/wilderness-wildlife.py").read_text(), "worlds-completion/wilderness-wildlife.py", "exec"))

# Physical companion following and reachable hidden relationship interactions.
exec(compile(Path("worlds-completion/companion-escort.py").read_text(), "worlds-completion/companion-escort.py", "exec"))

# Player-built, enterable wilderness cabins with physical beds and reusable empty storage.
exec(compile(Path("worlds-completion/rural-cabins.py").read_text(), "worlds-completion/rural-cabins.py", "exec"))

# Calendar-driven road vegetation and aging of untouched buildings.
exec(compile(Path("worlds-completion/world-aging.py").read_text(), "worlds-completion/world-aging.py", "exec"))

# Contextual ingredient loot, cooking tools and real recipe-specific perishable meals.
exec(compile(Path("worlds-completion/detailed-food.py").read_text(), "worlds-completion/detailed-food.py", "exec"))

# Sustained regional weather, garment wetness, indoor drying and desert heat.
exec(compile(Path("worlds-completion/climate-clothing.py").read_text(), "worlds-completion/climate-clothing.py", "exec"))

# Contextual hand tools are persistent supplies required by specialized crafting, repairs and construction.
exec(compile(Path("worlds-completion/work-tools.py").read_text(), "worlds-completion/work-tools.py", "exec"))

# Weather and damage alter actual player model garment materials.
exec(compile(Path("worlds-completion/clothing-visual.py").read_text(), "worlds-completion/clothing-visual.py", "exec"))

# Infected lose last-known pursuit trails and cannot magically track silent sheltered players.
exec(compile(Path("worlds-completion/hiding-pursuit.py").read_text(), "worlds-completion/hiding-pursuit.py", "exec"))

# Stable infected identities migrate across cells; visited unsecured rooms can be naturally reoccupied.
exec(compile(Path("worlds-completion/roaming-population.py").read_text(), "worlds-completion/roaming-population.py", "exec"))

# Functional mood consequences and per-item fridge storage, with real reading actions.
exec(compile(Path("worlds-completion/mood-refrigeration.py").read_text(), "worlds-completion/mood-refrigeration.py", "exec"))

# Reduce actual texture channels and isolate interrupted asset-loading generations during graphics recovery.
exec(compile(Path("worlds-completion/graphics-memory.py").read_text(), "worlds-completion/graphics-memory.py", "exec"))

# Contextual vehicle keys, secured trunks, repair bills and major restoration work.
exec(compile(Path("worlds-completion/vehicle-spares.py").read_text(), "worlds-completion/vehicle-spares.py", "exec"))

# Material-specific footfalls and the same world simulation drive muffled directional acoustics.
exec(compile(Path("worlds-completion/acoustic-world.py").read_text(), "worlds-completion/acoustic-world.py", "exec"))

# Practice and training produce visible, bounded survival benefits.
exec(compile(Path("worlds-completion/practical-skills.py").read_text(), "worlds-completion/practical-skills.py", "exec"))

# Duplicate clothing copies retain independent condition in the pack, stores and companion transfers.
exec(compile(Path("worlds-completion/individual-clothing.py").read_text(), "worlds-completion/individual-clothing.py", "exec"))

# Distinct seed varieties, seasonal growing periods, rainfall and contextual preservation supplies.
exec(compile(Path("worlds-completion/seasonal-produce.py").read_text(), "worlds-completion/seasonal-produce.py", "exec"))

# Larger facilities have persistent interior room dividers and shared collision/visibility.
exec(compile(Path("worlds-completion/interior-partitions.py").read_text(), "worlds-completion/interior-partitions.py", "exec"))

# Correct unpowered regional interior fill and provide a directional carried flashlight.
exec(compile(Path("worlds-completion/dark-interiors.py").read_text(), "worlds-completion/dark-interiors.py", "exec"))

# Independent weapon ammunition and garment wetness on each physical duplicate.
exec(compile(Path("worlds-completion/individual-equipment.py").read_text(), "worlds-completion/individual-equipment.py", "exec"))

# Actual surface loot is a collection of real furniture inventory items.
exec(compile(Path("worlds-completion/physical-loot.py").read_text(), "worlds-completion/physical-loot.py", "exec"))

# One-touch doors and physically animated stair journeys.
exec(compile(Path("worlds-completion/animated-interactions.py").read_text(), "worlds-completion/animated-interactions.py", "exec"))

exec(compile(Path("worlds-completion/connected-highways.py").read_text(), "worlds-completion/connected-highways.py", "exec"))

exec(compile(Path("worlds-completion/individual-security.py").read_text(), "worlds-completion/individual-security.py", "exec"))

exec(compile(Path("worlds-completion/modular-building.py").read_text(), "worlds-completion/modular-building.py", "exec"))

exec(compile(Path("worlds-completion/varied-interiors.py").read_text(), "worlds-completion/varied-interiors.py", "exec"))
exec(compile(Path("worlds-completion/final-integration.py").read_text(), "worlds-completion/final-integration.py", "exec"))
