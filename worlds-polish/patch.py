from pathlib import Path
import json,base64,re
from PIL import Image,ImageEnhance,ImageStat,ImageFilter
import random
r=Path('project/android/app/src/main/assets')
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a[:160]
 s=s.replace(a,b,1)
# Android file:// image loading is not reliable for WebGL with anonymous CORS.
# Embedded image bytes follow the same offline data-URL path as the GLTF textures.
sources={}
for name in ['soil','road','wood','roof','stone']:
 f=r/'visual/textures'/f'{name}.jpg'
 im=Image.open(f).convert('RGB')
 im.thumbnail((1024,1024))
 mean=ImageStat.Stat(im.convert('L')).mean[0]
 if mean<100: im=ImageEnhance.Brightness(im).enhance(min(1.8,110/max(mean,1)))
 if name in ['soil','road']:
  # Small-scale grain instead of oversized leaf photographs.
  n=512; rng=random.Random(187 if name=='soil' else 521)
  grain=Image.new('L',(n,n));grain.putdata([rng.randrange(75,180) for _ in range(n*n)])
  coarse=Image.new('L',(32,32));coarse.putdata([rng.randrange(55,190) for _ in range(32*32)])
  coarse=coarse.resize((n,n),Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(2))
  detail=Image.blend(grain,coarse,.65)
  base=im.resize((n,n),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(1.8))
  rgb=Image.new('RGB',(n,n));tints=(.84,.88,.69) if name=='soil' else (.80,.81,.79)
  rgb.putdata([tuple(max(0,min(255,round(v*t+(34 if name=='soil' else 28)))) for t in tints) for v in detail.getdata()])
  im=Image.blend(base,rgb,.76 if name=='soil' else .84)
 im.save(f,quality=92)
 sources[name]='data:image/jpeg;base64,'+base64.b64encode(f.read_bytes()).decode()
(r/'visual/surfaces.js').write_text('window.NFSurfaceImages='+json.dumps(sources,separators=(',',':'))+';')
rep("const textureLoader=new T.TextureLoader();","const textureLoader=new T.TextureLoader();const surfaceState={};textureLoader.setCrossOrigin(undefined);")
rep("function texture(name,x=1,y=1){const t=textureLoader.load('visual/textures/'+name+'.jpg');t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=1;return t;}","""function texture(name,x=1,y=1){const key=name+':'+x+':'+y;surfaceState[key]='loading';const t=new T.DataTexture(new Uint8Array([175,175,175,255]),1,1);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=1;t.needsUpdate=true;const uri=window.NFSurfaceImages?.[name];if(!uri){surfaceState[key]='fallback';return t;}textureLoader.load(uri,image=>{t.image=image.image;t.isDataTexture=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.flipY=true;t.needsUpdate=true;surfaceState[key]='ready';image.dispose()},undefined,()=>{surfaceState[key]='fallback'});return t;}""")
# Use standard PBR with an independent diffuse illumination floor for every textured material.
# The fallback texture is never black, and emissive uses the same surface image.
rep("function mat(color,map=null,opts={}){return new T.MeshStandardMaterial({color,map,roughness:.91,...opts});}","function mat(color,map=null,opts={}){return new T.MeshStandardMaterial({color,map,roughness:.88,...opts,...(map?{emissive:new T.Color(color).multiplyScalar(.52),emissiveMap:map,emissiveIntensity:1}: {})});}")
rep("soil:mat(0xffffff,texture('soil',35,35))","soil:mat(0xd1d0bc,texture('soil',25,25))")
rep("road:mat(0xb1b2ab,texture('road',3,25)),roadEW:mat(0xb1b2ab,texture('road',25,3))","road:mat(0x969b96,texture('road',3,23)),roadEW:mat(0x969b96,texture('road',23,3))")
rep("wall:mat(0xd8b9a0,texture('wood',3,2)),roof:mat(0x626769,texture('roof',4,3))","wall:mat(0xe7c9a9,texture('wood',2,2)),roof:mat(0x969b9a,texture('roof',3,2))")
rep("grass:mat(0x627648,null,{side:T.DoubleSide})","grass:mat(0x71834f,null,{side:T.DoubleSide,emissive:0x26331a,emissiveIntensity:.5})")
rep("cloth:mat(0xb8ae8e),blue:mat(0x486982)","cloth:mat(0xb8ae8e),blue:mat(0x486982),leafDark:mat(0x354d30,null,{emissive:0x132412,emissiveIntensity:.6}),leafLight:mat(0x58734a,null,{emissive:0x1b2a16,emissiveIntensity:.6}),trim:mat(0xd9ceb0),roadEdge:mat(0x505747),shadow:new T.MeshBasicMaterial({color:0x172217,transparent:true,opacity:.16,depthWrite:false}),poi:new T.MeshBasicMaterial({color:0xc7b176})")
rep("renderer.toneMappingExposure=1.18","renderer.toneMappingExposure=1.12")
rep("scene.add(sun,sun.target,new T.HemisphereLight(0xbdd5ee,0x686248,1.7));","const hemi=new T.HemisphereLight(0xe4efff,0x9b987b,2.0),ambient=new T.AmbientLight(0xffffff,.6);scene.add(sun,sun.target,hemi,ambient);")
rep("sun.intensity=2.3*day;scene.background.setRGB(.48*day,.63*day,.76*day);","sun.intensity=2.8*day;hemi.intensity=1.35+day*.85;ambient.intensity=.35+day*.45;for(const m of Object.values(materials))if(m.emissiveMap)m.emissiveIntensity=.24+.76*day;scene.background.setRGB(.42*day,.61*day,.79*day);")
# Region dressing uses batched repeated geometry, not separate high-poly trees.
rep("coneGeo=new T.ConeGeometry(1,1,12);","coneGeo=new T.ConeGeometry(1,1,12),leafGeo=new T.IcosahedronGeometry(1,1),ringGeo=new T.RingGeometry(.16,.23,20),shadowGeo=new T.CircleGeometry(1,16);")
rep("function roofGeometry(w,d,h){","""function batchStatic(group){const buckets=new Map();group.updateMatrixWorld(true);for(const o of [...group.children]){if(!o.isMesh||o.userData.localMaterial||o.userData.shared||o.material.transparent)continue;if(![boxGeo,sphereGeo,cylGeo,coneGeo,leafGeo].includes(o.geometry))continue;const key=o.geometry.uuid+':'+o.material.uuid;let a=buckets.get(key);if(!a)buckets.set(key,a=[]);a.push(o)}for(const a of buckets.values()){if(a.length<3)continue;const mesh=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);for(let i=0;i<a.length;i++){a[i].updateMatrix();mesh.setMatrixAt(i,a[i].matrix);a[i].removeFromParent()}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.shared=true;group.add(mesh)}}
function roofGeometry(w,d,h){""")
rep("o.geometry!==coneGeo&&!o.userData.shared","o.geometry!==coneGeo&&o.geometry!==leafGeo&&o.geometry!==ringGeo&&o.geometry!==shadowGeo&&!o.userData.shared")
# Mark grass only; the mountains must not vanish when zoomed out.
rep("i<650","i<1150")
rep("mesh.userData.localMaterial=true;mesh.userData.localMaterial=true;mesh.receiveShadow=true;p.add(mesh);","mesh.userData.localMaterial=true;mesh.userData.grass=true;mesh.receiveShadow=true;p.add(mesh);")
rep("if(o.isMesh&&o.userData.localMaterial)o.visible=view.zoom<1.8&&loadFactor>.65","if(o.isMesh&&o.userData.grass)o.visible=view.zoom<1.85&&loadFactor>.60")
# Keep mountains in the distance at every preset.
rep("camera.far=({short:23,medium:34,long:50}[g.range]||qualityProfile.range)*(view.zoom>1.7?.8:1)","camera.far=({short:38,medium:57,long:80}[g.range]||qualityProfile.range)")
# Replace geometric mannequin placeholders with a low-cost ground location marker.
a=s.index('const proxy=new T.Group();')
z=s.index('root.add(proxy);',a)
s=s[:a]+"""const proxy=new T.Group();const ring=new T.Mesh(ringGeo,materials.poi);ring.rotation.x=-Math.PI/2;ring.position.y=.065;proxy.add(ring);"""+s[z:]
rep("ready&&n-worldStarted>4500&&Math.hypot(st.x-npc.x,st.z-npc.z)<7","ready&&Math.hypot(st.x-npc.x,st.z-npc.z)<9")
rep("const far=Math.hypot(st.x-npc.x,st.z-npc.z)>Math.max(5,12/view.zoom);if(a.body)a.body.visible=!far;if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=far||!a.body}if(!far)a.mixer?.update(view.paused?0:dt);","const d=Math.hypot(st.x-npc.x,st.z-npc.z),far=d>Math.max(5,14/view.zoom);if(a.body)a.body.visible=d<Math.max(11,20/view.zoom);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=!a.body&&d<12}if(!far)a.mixer?.update(view.paused?0:dt);")
rep("const far=Math.hypot(st.x-e.x,st.z-e.z)>Math.max(5,12/view.zoom);if(a.body)a.body.visible=!far;if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=far||!a.body}if(!far)a.mixer?.update(view.paused?0:dt)","const d=Math.hypot(st.x-e.x,st.z-e.z),far=d>Math.max(5,14/view.zoom);if(a.body)a.body.visible=d<Math.max(10,18/view.zoom);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=!a.body&&d<10}if(!far)a.mixer?.update(view.paused?0:dt)")
# A primary NPC near the player is loaded before opening the world if possible.
rep("const q=api.objective(st);","status.nearbyReady=people.filter(p=>p.id==='contact'&&Math.hypot(st.x-p.x,st.z-p.z)<9).every(p=>{const e=entities.get('npc:'+p.id);return !!(e?.body||e?.failed)});status.textures={...surfaceState};status.nearbyModelCount=[...entities.entries()].filter(([id,a])=>id!=='player'&&a.body&&a.body.visible).length;const q=api.objective(st);")
# Smooth camera and proper close-up eye height. Ray obstruction uses interpolated height.
rep("const dist=fp?0:iso?12*view.zoom:4.2*view.zoom,h=fp?1.65:iso?10*view.zoom:2.7*view.zoom;","const dist=fp?0:iso?Math.max(2.3,10*view.zoom):Math.max(1.6,4.2*view.zoom),h=fp?1.65:iso?Math.max(2.25,7.2*view.zoom):1.55+1.05*view.zoom;")
rep("{let t=1;for(const b of L.buildings){for(let i=1;i<=12;i++){const k=i/12,x=st.x+(cx-st.x)*k,z=st.z+(cz-st.z)*k;if(Math.abs(x-b.x)<b.w/2+.15&&Math.abs(z-b.z)<b.d/2+.15&&h<b.h+1){t=Math.min(t,Math.max(.22,k-.12));break}}}camera.position.set(st.x+(cx-st.x)*t,h,st.z+(cz-st.z)*t);}","{let t=1;for(const b of L.buildings){if(open?.id===b.id)continue;for(let i=1;i<=20;i++){const k=i/20,x=st.x+(cx-st.x)*k,z=st.z+(cz-st.z)*k,y=1.35+(h-1.35)*k;if(Math.abs(x-b.x)<b.w/2+.20&&Math.abs(z-b.z)<b.d/2+.20&&y<b.h+1.25){t=Math.min(t,Math.max(.14,k-.10));break}}}const target=new T.Vector3(st.x+(cx-st.x)*t,1.35+(h-1.35)*t,st.z+(cz-st.z)*t);if(!camera.userData.positioned||fp||t<.99||camera.position.distanceTo(target)>10){camera.position.copy(target);camera.userData.positioned=true;}else camera.position.lerp(target,1-Math.exp(-dt*18));}")
rep("camera.lookAt(st.x-Math.sin(a)*(fp?6:.85),fp?1.55:1.1,st.z-Math.cos(a)*(fp?6:.85))","camera.lookAt(st.x-Math.sin(a)*(fp?6:.35),fp?1.55:1.25,st.z-Math.cos(a)*(fp?6:.35))")
# Fix performance adaptation across pause/menu gaps, otherwise the FPS estimate collapses.
rep("renderFrames++;if(n-renderStart>=1800)","if(n-renderStart>4500||dt>=.1&&renderFrames===0){renderStart=n;renderFrames=0;}renderFrames++;if(n-renderStart>=1800)")
# Add timber siding, side windows, porches and practical environmental clutter.
rep("box(p,m.timber,x-.7,.11,dz+.47,1.5,.18,.87);}","""box(p,m.timber,x-.7,.11,dz+.47,1.5,.18,.87);
 for(const side of [-1,1]){const sx=x+side*(w/2+.035);for(const zz of [z-d*.23,z+d*.23]){box(p,m.trim,sx,1.58,zz,.09,.79,.82);box(p,m.glass,sx+side*.065,1.58,zz,.06,.62,.65);box(p,m.timber,sx+side*.10,1.58,zz,.04,.64,.05);box(p,m.timber,sx+side*.12,1.58,zz,.04,.05,.65);}box(p,m.timber,sx,h+.12,z,.12,.18,d+.2);}
 box(p,m.trim,x,h+.08,dz+.06,w+.12,.13,.12);box(p,m.timber,x,h+.08,z-d/2-.06,w+.12,.13,.12);
 box(p,m.timber,x-.85,.24,dz+.48,1.40,.12,.82);box(p,m.roof,x-.85,2.16,dz+.53,1.65,.12,1.05);for(const side of [-1,1])box(p,m.timber,x-.85+side*.7,1.13,dz+.9,.09,1.98,.09);
 }""")
# Avoid costly tree GLTF; multiple varied crowns/trunks drawn using instancing.
rep("(L.urban?6:10)","(L.urban?12:24)")
a=s.index('if(!treeAsset)for(const [x,z,h] of trees)')
z=s.index(" if(!L.urban)",a)
s=s[:a]+"""for(const [x,z,h,y] of trees){cylinder(world,materials.timber,x,h*.27,z,.14+h*.012,h*.54,.14+h*.012);for(let j=0;j<4;j++){const width=h*(.23-j*.035),yy=h*(.45+j*.135);shape(world,coneGeo,j%2?materials.leafLight:materials.leafDark,x+Math.sin(y+j)*.13,yy,z+Math.cos(y+j)*.13,width,h*.34,width,y+j*.4);}for(let j=0;j<2;j++)shape(world,leafGeo,materials.leafDark,x+Math.sin(y+j*2)*.65,.24,z+Math.cos(y+j*2)*.65,.32,.22,.28,y);}\n"""+s[z:]
rep("if(!L.urban)for(let i=-18;i<18;i+=2)","if(!L.urban)for(let i=-18;i<18;i+=2)")
rep("wheel.rotation.z=Math.PI/2;}}}","""wheel.rotation.z=Math.PI/2;}}
 // Road shoulders and small roadside objects add detail without obstructing navigation.
 for(const side of [-1,1]){if(L.urban){box(world,materials.roadEdge,side*1.79,.012,0,.29,.015,39);if(!L.wet)box(world,materials.roadEdge,0,.014,-4+side*1.90,39,.015,.29);}else for(let k=-16;k<=16;k+=4){const w=.19+.12*(.5+.5*Math.sin(k*1.31+side));if(Math.abs(k+4)>3)box(world,materials.roadEdge,side*(1.81+w*.15),.012,k,w,.012,3.7);if(Math.abs(k)>3&&(!L.wet||k<3))box(world,materials.roadEdge,k,.014,-4+side*(1.88+w*.15),3.7,.012,w);}}
 for(const b of L.buildings){const x=b.x+b.w/2+.55,z=b.z-b.d/2-.42;for(let j=0;j<3;j++){const dx=x+j*.29;box(world,materials.timber,dx,.20,z,.30,.35,.55);box(world,materials.trim,dx,.39,z,.31,.04,.56);}if(!L.urban){cylinder(world,materials.metal,b.x-b.w/2-.45,.38,b.z-b.d/2,.23,.76,.23);box(world,materials.timber,b.x-b.w/2-.6,.09,b.z-b.d/2-.55,.9,.16,.52);}}
 batchStatic(world);
 }""")
rep("const w=api.canvas.clientWidth,hp=api.canvas.clientHeight;","status.pixelRatio=renderer.getPixelRatio();status.cameraDistance=camera.position.distanceTo(new T.Vector3(st.x,1.25,st.z));status.preset=g.preset;const w=api.canvas.clientWidth,hp=api.canvas.clientHeight;")
p.write_text(s)
# Wait until the real player and primary contact are ready, but never indefinitely.
p=r/'visual/bootstrap.js';s=p.read_text()
rep("ready&&count>=1","ready&&count>=1&&(st?.nearbyReady!==false||now-startAt>18000)&&Object.values(st?.textures||{}).every(x=>x!=='loading')")
rep("count?Math.min(90,55+count*12):35","count?Math.min(90,55+count*12):35")
rep("loading=false;stage('Ready','World loaded',100);","loading=false;stage('Ready','World loaded',100);")
p.write_text(s)
p=r/'visual/quality.js';s=p.read_text()
rep("range:22","range:38");rep("range:34","range:57");rep("range:44","range:70");rep("range:52","range:80")
p.write_text(s)
p=r/'visual/creator.js';s=p.read_text()
rep("g.preset='low';g.fps=30;g.shadows='off';g.range='short';","g.preset='low';g.fps=30;g.shadows='auto';g.range='auto';")
p.write_text(s)
p=r/'index.html';s=p.read_text()
rep('<script src="visual/quality.js"></script>','<script src="visual/surfaces.js"></script><script src="visual/quality.js"></script>')
rep('</body>','<script src="visual/polished-settings.js"></script></body>')
rep('</style>','.nf-settings-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 12px}.nf-settings-section{margin:8px 0}.nf-setting{min-height:40px}.nf-settings-info{font-size:12px;color:#a9c3bc}.nf-graphics-summary{padding:8px 10px;background:#20363b;border:1px solid #42635d;border-radius:7px}#panel .nf-settings-tabs button{flex:1}</style>')
p.write_text(s)
(r/'visual/polished-settings.js').write_text(Path('worlds-polish/settings.js').read_text())
# Native content version increment, no user ZIP step.
p=Path('project/android/app/src/main/java/com/nightfall/survival/MainActivity.java')
s=p.read_text();rep('private static final int BUNDLED_CONTENT=16;','private static final int BUNDLED_CONTENT=17;')
p.write_text(s)
