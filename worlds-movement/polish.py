from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:140]);p.write_text(s.replace(a,b,1))
p=r/'combat-v2.js'
# Keep enemy HP and loot state in the existing region saves. Animation feedback is transient.
edit(p,"q.cd=1.15;","q.cd=1.85;")
edit(p,"else if(distance<8&&distance>1.3)","else if(distance<7&&distance>1.3)")
edit(p,"const api={data,status,guard,reload,attack,tick,los};","function visual(s,e,i){const t=live(s),q=I.data(s).combat[s.world.zone+':'+i]||{};return {wind:q.wind||0,recover:q.cd||0,stagger:Math.max(0,(t.stagger.get(e)||0)-t.clock),dead:e.hp<=0}}const api={data,status,guard,reload,attack,tick,los,visual};")
p=Path('project/tools/visual-runtime.mjs')
# Use preexisting licensed textured tree asset, with shared geometry/materials and batched transforms.
s=p.read_text()
a=s.index('for(const [x,z,h,y] of trees){cylinder(world,materials.timber')
z=s.index(' if(!L.urban)',a)
s=s[:a]+"""const treeGroup=new T.Group();world.add(treeGroup);treeGroup.userData.foliage=true;
 if(treeAsset){for(const [x,z,h,y] of trees){const o=treeAsset.scene.clone(true);o.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=true;n.userData.shared=true;}});const b=new T.Box3().setFromObject(o),height=b.max.y-b.min.y;if(!height)continue;o.scale.setScalar(h/height);o.position.set(x,-b.min.y*h/height,z);o.rotation.y=y;o.userData.tree={x,z,h};treeGroup.add(o);}}
 else {for(const [x,z,h,y] of trees){const o=new T.Group();treeGroup.add(o);o.position.set(x,0,z);o.userData.tree={x,z,h};cylinder(o,materials.timber,0,h*.30,0,.13+h*.012,h*.60,.13+h*.012);for(let j=0;j<7;j++){const a=y+j*2.4,yy=h*(.40+j*.077),w=h*(.19-j*.018);shape(o,leafGeo,j%2?materials.leafLight:materials.leafDark,Math.cos(a)*w*.43,yy,Math.sin(a)*w*.43,w*1.45,h*.17,w*1.18,a);}}if(!treeLoading&&ready){treeLoading=true;getAsset('pine').then(g=>{if(!dead){treeAsset=g;worldKey='';}}).catch(()=>{treeLoading=true;});}}
 """+s[z:]
# Subtle terrain height and color variation away from roads and structures, ground stays walkable.
s=s.replace("const ground=shape(world,new T.PlaneGeometry(46,46),materials.soil,0,0,0,1,1,1);ground.rotation.x=-Math.PI/2;","""const terrainGeo=new T.PlaneGeometry(46,46,36,36);terrainGeo.rotateX(-Math.PI/2);const gp=terrainGeo.attributes.position,gc=[];for(let i=0;i<gp.count;i++){const x=gp.getX(i),z=gp.getZ(i),road=Math.abs(x)<2.8||Math.abs(z+4)<2.8,building=L.buildings.some(b=>Math.abs(x-b.x)<b.w/2+1&&Math.abs(z-b.z)<b.d/2+1),flat=road||building||L.wet&&x>7;gp.setY(i,flat?-.008:-.055+.045*Math.sin(x*.74)*Math.cos(z*.69));const shade=flat?.98:.88+.12*Math.sin(x*.31+z*.47)*Math.cos(z*.21);gc.push(shade,shade,shade);}terrainGeo.setAttribute('color',new T.Float32BufferAttribute(gc,3));terrainGeo.computeVertexNormals();materials.soil.vertexColors=true;const ground=shape(world,terrainGeo,materials.soil,0,0,0,1,1,1);""",1)
assert 'const terrainGeo=' in s
# Prevent a canopy between player and camera from obscuring the view, without deleting nearby trees permanently.
anchor="camera.lookAt(st.x-Math.sin(a)*(fp?6:.35),fp?1.55:1.25,st.z-Math.cos(a)*(fp?6:.35));"
assert anchor in s
s=s.replace(anchor,anchor+"""const foliage=world.children.find(o=>o.userData.foliage);if(foliage){const dx=camera.position.x-st.x,dz=camera.position.z-st.z,len=dx*dx+dz*dz;for(const o of foliage.children){const t=o.userData.tree;if(!t)continue;const k=len>.01?((t.x-st.x)*dx+(t.z-st.z)*dz)/len:0;const d=Math.hypot(t.x-st.x-dx*k,t.z-st.z-dz*k);o.visible=!(k>.08&&k<1.15&&d<t.h*.24&&camera.position.y<t.h+.7)&&Math.hypot(t.x-st.x,t.z-st.z)<camera.far;}}""",1)
# Existing attack animations are used when present; otherwise use a bounded skeletal strike pose.
a=s.index(' function setMotion(a,name)')
s=s[:a]+""" function animatedStrike(a,phase,heavy=false){if(!a.body||phase<=0)return;const attack=Object.keys(a.actions).find(k=>/attack|punch|fight|slash|strike/.test(k));if(attack){setMotion(a,attack);return;}const t=Math.sin(Math.PI*Math.max(0,Math.min(1,phase)));a.body.traverse(o=>{if(!o.isBone)return;const n=o.name.toLowerCase().replace(/[^a-z0-9]/g,'');if(/rightarm$|rupperarm$|rightupperarm$/.test(n))o.rotateX(-t*(heavy?1.45:1.05));else if(/rightforearm$|rforearm$|rightlowerarm$/.test(n))o.rotateY(t*.85);else if(/spine1$|spine2$/.test(n))o.rotateY(t*.20);});}
 """+s[a:]
a=s.index('if(player.mixer){player.mixer.update(')
z=s.index('\n for(const npc',a)
s=s[:a]+"""if(player.mixer){player.mixer.update(view.paused?0:dt);if(view.swing>0)animatedStrike(player,Math.min(1,view.swing/(view.swing>.34?.54:.34)),view.swing>.34);}"""+s[z:]
# Dead enemies remain in the scene as actual character models and are removed only after looting.
a=s.index(" if(!open)st.enemies.forEach")
z=s.index(";for(const [id,a] of entities)",a)
s=s[:a]+""" if(!open)st.enemies.forEach((e,i)=>{if(e.hp<=0&&e.looted)return;const id='enemy:'+i,d=Math.hypot(st.x-e.x,st.z-e.z),a=actor(id,'andre',ready&&d<9);want.add(id);a.root.position.set(e.x,0,e.z);a.root.rotation.y=Math.atan2(st.x-e.x,st.z-e.z);const v=window.CombatV2?.visual(st,e,i)||{},far=d>Math.max(5,14/view.zoom);if(a.body)a.body.visible=d<Math.max(10,18/view.zoom);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=!a.body&&d<10;}if(e.hp<=0){if(a.body){a.fall=Math.min(1,(a.fall||0)+dt*3.4);setMotion(a,'idle');a.mixer?.update(0);a.body.rotation.x=-Math.PI*.5*a.fall;a.root.position.y=.12*a.fall;}return;}a.fall=0;if(a.body)a.body.rotation.x=0;setMotion(a,v.wind>0||v.stagger>0?'idle':d>1.55&&d<7?'walk':'idle');if(!far)a.mixer?.update(view.paused?0:dt);if(v.wind>0)animatedStrike(a,1-v.wind/.48);if(a.body&&v.stagger>0)a.body.rotation.z=Math.sin(Math.min(1,v.stagger/.7)*Math.PI*.5)*.19;else if(a.body)a.body.rotation.z=0;})"""+s[z:]
# Use loot marker only while a body is not yet loaded.
s=s.replace("for(const e of state.enemies)if(e.hp<=0&&!e.looted)box(resources,materials.timber,e.x,.2,e.z,.6,.35,.4);","")
# Indoor dressing retains usable floor and interactions.
s=s.replace("for(const i of [-1,1])for(const j of [-1,1])box(p,m.timber,x+1+i*.42,.32,z-.5+j*.32,.09,.64,.09);return;","for(const i of [-1,1])for(const j of [-1,1])box(p,m.timber,x+1+i*.42,.32,z-.5+j*.32,.09,.64,.09);box(p,m.timber,x+w/2-.32,.65,z-d/2+.48,.54,1.1,.9);for(let j=0;j<3;j++)box(p,m.trim,x+w/2-.61,.32+j*.33,z-d/2+.48,.045,.04,.68);box(p,m.cloth,x,.327,z+.4,1.1,.018,1.8);return;",1)
s=s.replace("status.pixelRatio=renderer.getPixelRatio();","status.treeAssetReady=!!treeAsset;status.deadBodies=[...entities.entries()].filter(([id,a])=>id.startsWith('enemy:')&&a.fall>0).length;status.pixelRatio=renderer.getPixelRatio();",1)
p.write_text(s)
