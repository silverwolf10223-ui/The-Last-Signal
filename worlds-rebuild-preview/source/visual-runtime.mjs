import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
// Real-time asset renderer; game rules and saves continue to live in the existing offline simulation.
const assets=new Map(), pending=new Map(), loader=new GLTFLoader();const sharedStationaryClips=new WeakMap();
let assetGeneration=0,nfBudgetMode=null;
const freshBudget=()=>({mode:'512',resized:0,beforePixels:0,afterPixels:0,skipped:0,checked:0,maxSourceDimension:0,maxOutputDimension:0,uniqueSourcesResized:0});
const nfBudgetStats=freshBudget();let nfBudgetSeen=new WeakSet(),nfResizedSources=new WeakMap();
const assetQueue=window.WorldPerformance.createQueue();
function chosenAssetBudget(){return window.WorldRenderOptions.effectiveModelTextureBudget(window.NFModelTextureBudget?.(),window.NFSessionTextureBudget,window.NFPressureMode===true);}
function releaseDecoded(g){
 const seen=new Set(),images=new Set(),release=o=>{if(o&&typeof o.dispose==='function'&&!seen.has(o)){seen.add(o);o.dispose();}};
 g?.scene?.traverse(o=>{if(o.isSkinnedMesh)release(o.skeleton);if(!o.isMesh)return;release(o.geometry);
 for(const m of(Array.isArray(o.material)?o.material:[o.material])){for(const v of Object.values(m||{}))if(v?.isTexture){if(v.image&&typeof v.image.close==='function')images.add(v.image);release(v);}release(m);}});
 for(const img of images)try{img.close();}catch{}
}
function retireAssetGeneration(){
 assetGeneration++;
 for(const task of [...pending.values()])task.reject(Error('Graphics asset generation retired'));
 pending.clear();nfBudgetMode=null;Object.assign(nfBudgetStats,freshBudget());nfBudgetSeen=new WeakSet();nfResizedSources=new WeakMap();
 window.WorldPerformance.retireCache(assets,assetQueue,releaseDecoded).catch(()=>{});
}
function ensureAssetBudget(){const mode=chosenAssetBudget();if(nfBudgetMode!==null&&nfBudgetMode!==mode)retireAssetGeneration();nfBudgetMode=mode;nfBudgetStats.mode=mode;}
function prepareModelTextures(g){
 // Use one consistent budget per renderer generation; apply it to every texture channel.
 const mode=nfBudgetMode??=chosenAssetBudget(),limit=window.WorldRenderOptions.modelTextureLimit(mode);
 nfBudgetStats.mode=mode;if(!Number.isFinite(limit))return g;const retiredImages=new Set(),keptImages=new Set();
 g.scene.traverse(o=>{if(!o.isMesh)return;for(const m of(Array.isArray(o.material)?o.material:[o.material]))for(const map of Object.values(m||{})){
  if(!map?.isTexture||nfBudgetSeen.has(map))continue;nfBudgetSeen.add(map);
  if(map.isDataTexture||map.isCompressedTexture||map.isVideoTexture||map.isCubeTexture){nfBudgetStats.skipped++;continue;}
  const origin=map.source,im=map.image,d=im&&window.WorldRenderOptions.scaledDimensions(im.width,im.height,limit);if(!d){nfBudgetStats.skipped++;continue;}
  nfBudgetStats.checked++;nfBudgetStats.maxSourceDimension=Math.max(nfBudgetStats.maxSourceDimension,im.width,im.height);nfBudgetStats.beforePixels+=im.width*im.height;
  let width=im.width,height=im.height;
  if(d.width!==width||d.height!==height)try{
   let target=nfResizedSources.get(origin);if(!target){const c=document.createElement('canvas');c.width=d.width;c.height=d.height;const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.drawImage(im,0,0,c.width,c.height);target=new T.Source(c);nfResizedSources.set(origin,target);nfBudgetStats.uniqueSourcesResized++;}
   map.source=target;map.needsUpdate=true;nfBudgetStats.resized++;width=d.width;height=d.height;if(typeof im.close==='function')retiredImages.add(im);
  }catch{nfBudgetStats.skipped++;}
  if(map.image===im&&typeof im.close==='function')keptImages.add(im);
  nfBudgetStats.afterPixels+=width*height;nfBudgetStats.maxOutputDimension=Math.max(nfBudgetStats.maxOutputDimension,width,height);
 }});for(const im of retiredImages)if(!keptImages.has(im))try{im.close();}catch{}return g;
}
window.NFAssetReceive=(id,b64)=>{
 const task=pending.get(id);if(!task||task.generation!==assetGeneration||document.currentScript&&document.currentScript!==task.script)return;
 try{const raw=atob(b64),buf=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);
 loader.parse(buf.buffer,'',g=>{
  if(task.generation!==assetGeneration||pending.get(id)!==task){releaseDecoded(g);return;}
  try{prepareModelTextures(g);task.resolve({scene:g.scene,animations:g.animations});}catch(e){releaseDecoded(g);task.reject(e);}
 },e=>task.reject(e));}catch(e){task.reject(e);}
};
function getAsset(id){
 if(assets.has(id))return assets.get(id);const generation=assetGeneration;
 const promise=assetQueue.request(id,()=>new Promise((resolve,reject)=>{
  if(generation!==assetGeneration){reject(Error('Graphics asset generation retired'));return;}
  const el=document.createElement('script');el.src='visual/models/'+id+'.js';el.async=true;
  let settled=false,timeout,task;const cleanup=()=>{clearTimeout(timeout);if(pending.get(id)===task)pending.delete(id);el.remove();};
  task={generation,script:el,resolve:g=>{if(settled){releaseDecoded(g);return;}settled=true;cleanup();resolve(g);},reject:e=>{if(settled)return;settled=true;cleanup();reject(e);}};
  pending.set(id,task);timeout=setTimeout(()=>task.reject(Error('Asset timeout: '+id)),35000);el.onerror=()=>task.reject(Error('Missing local asset '+id));document.head.append(el);
 }));
 assets.set(id,promise);promise.catch(()=>{if(assets.get(id)===promise){assets.delete(id);assetQueue.forget(id);}});return promise;
}

const models=['ethan','emma','hannah','andre','carlos','mei','priya','leo','mia','noah'];
const contactModels={apocalypse:'emma',fantasy:'hannah',modern:'mia'};
const label=o=>o.name&&!/^mesh_\d|_\d+$/.test(o.name)?o.name:o.parent?.name||o.name;
const outfitParts=new Set(['Outfit_original','Skin_original','Outfit_formal','Skin_formal','Top_shirt','Skin_shirt','Top_tee','Skin_tee','Trousers','Shoes']);
const showParts=new Set(['Outfit_original','Skin_original']);
const textureLoader=new T.TextureLoader();const surfaceState={};textureLoader.setCrossOrigin(undefined);
function texture(name,x=1,y=1){const key=name+':'+x+':'+y;surfaceState[key]='loading';const t=new T.DataTexture(new Uint8Array([175,175,175,255]),1,1);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=1;t.needsUpdate=true;const uri=window.NFSurfaceImages?.[name];if(!uri){surfaceState[key]='fallback';return t;}textureLoader.load(uri,image=>{t.image=image.image;t.isDataTexture=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.flipY=true;t.needsUpdate=true;surfaceState[key]='ready';image.dispose()},undefined,()=>{surfaceState[key]='fallback'});return t;}
function mat(color,map=null,opts={}){return new T.MeshStandardMaterial({color,map,roughness:.88,...opts,...(map?{emissive:new T.Color(color).multiplyScalar(.52),emissiveMap:map,emissiveIntensity:1}: {})});}
function materialSet(){return {soil:mat(0xd1d0bc,texture('soil',25,25)),road:mat(0x969b96,texture('road',3,23)),roadEW:mat(0x969b96,texture('road',23,3)),wall:mat(0xe7c9a9,texture('wood',2,2)),roof:mat(0x969b9a,texture('roof',3,2)),timber:mat(0x896a50,texture('wood')),stone:mat(0xb8b4a7,texture('stone',2,2)),metal:mat(0x4e5150,null,{metalness:.45,roughness:.7}),glass:mat(0x364f57,null,{metalness:.25,roughness:.25}),dark:mat(0x332820),grass:mat(0x71834f,null,{side:T.DoubleSide,emissive:0x26331a,emissiveIntensity:.5}),water:mat(0x3f727b,null,{roughness:.21,metalness:.18}),gold:mat(0xecca7b,null,{emissive:0xbb8c2d,emissiveIntensity:.7}),food:mat(0xb69a5b),cloth:mat(0xb8ae8e),blue:mat(0x486982),leafDark:mat(0x354d30,null,{emissive:0x132412,emissiveIntensity:.6}),leafLight:mat(0x58734a,null,{emissive:0x1b2a16,emissiveIntensity:.6}),trim:mat(0xd9ceb0),roadEdge:mat(0x505747),shadow:new T.MeshBasicMaterial({color:0x172217,transparent:true,opacity:.16,depthWrite:false}),poi:new T.MeshBasicMaterial({color:0xc7b176}),rust:mat(0x7e3b28,texture('stone'))};}
const boxGeo=new T.BoxGeometry(1,1,1), sphereGeo=new T.SphereGeometry(1,14,10), cylGeo=new T.CylinderGeometry(1,1,1,12), coneGeo=new T.ConeGeometry(1,1,12),leafGeo=new T.IcosahedronGeometry(1,1),ringGeo=new T.RingGeometry(.16,.23,20),shadowGeo=new T.CircleGeometry(1,16);
function shape(parent,geo,m,x,y,z,w,h,d,ry=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=ry;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
const box=(p,m,x,y,z,w,h,d,ry)=>shape(p,boxGeo,m,x,y,z,w,h,d,ry);
const cylinder=(p,m,x,y,z,w,h,d)=>shape(p,cylGeo,m,x,y,z,w,h,d);
function beam(p,m,a,b,r){const d=new T.Vector3(...b).sub(new T.Vector3(...a));const o=new T.Mesh(cylGeo,m);o.position.copy(new T.Vector3(...a).addScaledVector(d,.5));o.scale.set(r,d.length(),r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
function seeded(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function batchStatic(group){const buckets=new Map();group.updateMatrixWorld(true);for(const o of [...group.children]){if(!o.isMesh||o.userData.localMaterial||o.userData.shared||o.material.transparent)continue;if(![boxGeo,sphereGeo,cylGeo,coneGeo,leafGeo].includes(o.geometry))continue;const key=o.geometry.uuid+':'+o.material.uuid;let a=buckets.get(key);if(!a)buckets.set(key,a=[]);a.push(o)}for(const a of buckets.values()){if(a.length<3)continue;const mesh=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);for(let i=0;i<a.length;i++){a[i].updateMatrix();mesh.setMatrixAt(i,a[i].matrix);a[i].removeFromParent()}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.shared=true;group.add(mesh)}}
function roofGeometry(w,d,h,style='gable'){const v=[],uv=[];for(const t of window.WorldScenery.roofPanels(w,d,h,style))for(const q of t){v.push(...q);uv.push(q[0]/w+.5,q[2]/d+.5);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return geo;}
function contactShadow(parent,materials,x,z,w,d,y=.018){if(!materials.nfContactShadow){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');const g=ctx.createRadialGradient(32,32,0,32,32,31);g.addColorStop(0,'rgba(14,18,14,0.38)');g.addColorStop(.5,'rgba(14,18,14,0.23)');g.addColorStop(1,'rgba(14,18,14,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);const tex=new T.CanvasTexture(c);materials.nfContactShadow=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});}const q=new T.Mesh(shadowGeo,materials.nfContactShadow);q.rotation.x=-Math.PI/2;q.position.set(x,y,z);q.scale.set(w,d,1);q.renderOrder=1;q.userData.shared=true;parent.add(q);return q;}function makeHouse(p,b,m,open,genre){const {x,z,w,d,h}=b;box(p,m.stone,x,.10,z,w+.24,.20,d+.24);const wall=m.wall;const win=m.glass;const dz=z+d/2;
 if(open){box(p,m.timber,x,.24,z,w,.15,d);box(p,wall,x-w/2,h*.22,z,.14,h*.44,d);box(p,wall,x+w/2,h*.22,z,.14,h*.44,d);box(p,wall,x,h*.22,z-d/2,w,h*.44,.14);box(p,m.timber,x-1,.53,z-.65,1.1,.7,1.35);box(p,m.cloth,x-1,.92,z-.65,1,.16,1.2);box(p,m.timber,x+1,.63,z-.5,1,.12,.8);for(const i of [-1,1])for(const j of [-1,1])box(p,m.timber,x+1+i*.42,.32,z-.5+j*.32,.09,.64,.09);box(p,m.timber,x+w/2-.32,.65,z-d/2+.48,.54,1.1,.9);for(let j=0;j<3;j++)box(p,m.trim,x+w/2-.61,.32+j*.33,z-d/2+.48,.045,.04,.68);box(p,m.cloth,x,.327,z+.4,1.1,.018,1.8);return;}
 box(p,wall,x,h/2+.2,z,w,h,d);for(const a of [-1,1])for(const c of [-1,1])box(p,m.timber,x+a*w/2,h/2+.22,z+c*d/2,.14,h+.05,.14);box(p,m.dark,x-.85,.99,dz+.03,.78,1.65,.07);box(p,m.timber,x-.85,1.02,dz+.08,.65,1.55,.055);shape(p,sphereGeo,m.metal,x-.61,1.03,dz+.12,.035,.035,.035);for(const xx of [x+.85]){box(p,m.timber,xx,1.65,dz+.04,.93,.92,.09);box(p,win,xx,1.65,dz+.11,.72,.72,.04);box(p,m.timber,xx,1.65,dz+.15,.045,.72,.045);box(p,m.timber,xx,1.65,dz+.15,.72,.045,.045);box(p,m.timber,xx,1.2,dz+.15,1,.07,.20);}const roofStyle=window.WorldScenery.roofProfile(b,genre);const roof=new T.Mesh(roofGeometry(w+.5,d+.55,1.1,roofStyle),m.roof);roof.userData.nfRoofStyle=roofStyle;roof.position.set(x,h+.2,z);roof.castShadow=roof.receiveShadow=true;p.add(roof);box(p,m.stone,x+.8,h+.9,z-.5,.32,1.25,.36);box(p,m.metal,x+.8,h+1.55,z-.5,.45,.10,.45);box(p,m.timber,x-.7,.11,dz+.47,1.5,.18,.87);
 for(const side of [-1,1]){const sx=x+side*(w/2+.035);for(const zz of [z-d*.23,z+d*.23]){box(p,m.trim,sx,1.58,zz,.09,.79,.82);box(p,m.glass,sx+side*.065,1.58,zz,.06,.62,.65);box(p,m.timber,sx+side*.10,1.58,zz,.04,.64,.05);box(p,m.timber,sx+side*.12,1.58,zz,.04,.05,.65);}box(p,m.timber,sx,h+.12,z,.12,.18,d+.2);}
 box(p,m.trim,x,h+.08,dz+.06,w+.12,.13,.12);box(p,m.timber,x,h+.08,z-d/2-.06,w+.12,.13,.12);
 box(p,m.timber,x-.85,.24,dz+.48,1.40,.12,.82);box(p,m.roof,x-.85,2.16,dz+.53,1.65,.12,1.05);for(const side of [-1,1])box(p,m.timber,x-.85+side*.7,1.13,dz+.9,.09,1.98,.09);
 }
function makeGrass(p,m,r,layout){const g=new T.BufferGeometry(),v=[],colors=[];for(let i=0;i<1150;i++){const x=r()*48-24,z=r()*48-24;if(Math.abs(x)<2||Math.abs(z+4)<2||layout.wet&&x>7||layout.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.35&&Math.abs(z-b.z)<b.d/2+.35))continue;const height=.11+r()*.38;for(let j=0;j<3;j++){const a=r()*Math.PI*2,w=.018+r()*.022;v.push(x+Math.cos(a)*w,0,z+Math.sin(a)*w,x-Math.cos(a)*w,0,z-Math.sin(a)*w,x+Math.cos(a+.3)*.08,height,z+Math.sin(a+.3)*.08);const c=new T.Color().setHSL(.22+r()*.11,.35+r()*.18,.18+r()*.13);for(let k=0;k<3;k++)colors.push(c.r,c.g,c.b)}}g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));mesh.userData.localMaterial=true;mesh.userData.grass=true;mesh.receiveShadow=true;p.add(mesh);}
function tower(p,m,x,z){for(const a of [-1,1])for(const b of [-1,1]){beam(p,m.timber,[x+a*.8,0,z+b*.8],[x+a*.65,4,z+b*.65],.08);beam(p,m.timber,[x+a*.8,.3,z+b*.8],[x-a*.65,3.8,z+b*.65],.047)}box(p,m.timber,x,4,z,1.9,.16,1.9);for(const a of [-1,1]){box(p,m.timber,x+a*.88,4.45,z,.08,.8,1.9);box(p,m.timber,x,4.45,z+a*.88,1.9,.8,.08);}box(p,m.roof,x,5.05,z,2.25,.14,2.25);for(let i=0;i<14;i++)box(p,m.timber,x+.95,.25+i*.27,z+.68,.55,.045,.07);}
function radio(p,m,x,z){for(const a of [-1,1])for(const b of [-1,1]){beam(p,m.metal,[x+a*.75,0,z+b*.75],[x+a*.12,8,z+b*.12],.035);for(let i=0;i<4;i++)beam(p,m.rust,[x+a*(.75-i*.15),i*2,z+b*(.75-i*.15)],[x-a*(.75-(i+1)*.15),(i+1)*2,z+b*(.75-(i+1)*.15)],.025);}box(p,m.metal,x,8,z,.3,.13,1.1);}
function distantTerrain(p,layout,genre){const g=new T.PlaneGeometry(150,150,64,64);g.rotateX(-Math.PI/2);const pos=g.attributes.position;const c=[];for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),radius=Math.max(Math.abs(x),Math.abs(z));let h=Math.max(0,radius-26)*(.08+.045*Math.sin(x*.15+z*.07))+(Math.sin(x*.1)*Math.cos(z*.15)+1.1)*Math.min(7,Math.max(0,radius-31)*.27);if(radius<26)h=-.3;pos.setY(i,h-.3);const col=new T.Color(layout.theme==='snow'&&h>4?0xc5d0d1:genre==='fantasy'?0x5a704a:0x56664f);col.multiplyScalar(.82+.15*Math.sin(x*.16+z*.18));c.push(col.r,col.g,col.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));mesh.receiveShadow=true;p.add(mesh);}
function disposeScene(group){window.WorldPerformance.disposeWorld(group,[boxGeo,sphereGeo,cylGeo,coneGeo,leafGeo,ringGeo,shadowGeo]);group.removeFromParent();}
// Original lightweight outer garments, attached to the existing animated pelvis.
// Base clothing is retained. The outer layer is not a replacement skinned clothing asset.
const nfWardrobeProfiles={
 'utility-wrap':{color:0x71604a,length:.225,flare:.044,pleat:.003,rag:0,asym:.018},
 'pleated-skirt':{color:0x3e454b,length:.27,flare:.066,pleat:.013,rag:0,asym:0},
 'weathered-skirt':{color:0x565348,length:.29,flare:.050,pleat:.005,rag:.028,asym:0},
 'field-skirt':{color:0x686c51,length:.255,flare:.035,pleat:.003,rag:0,asym:0},
 'long-skirt':{color:0x50433b,length:.385,flare:.100,pleat:.006,rag:0,asym:0},
 'asymmetric-skirt':{color:0x704b49,length:.29,flare:.069,pleat:.006,rag:0,asym:.060}
};
function clearWardrobe(model){
 const old=model?.userData.nfWardrobeGroup;if(!old)return;
 old.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 old.removeFromParent();delete model.userData.nfWardrobeGroup;
}
function applyWardrobe(model,style,condition='clean',color='original'){
 if(!model)return false;
 const key=[style,condition,color].join(':');if(model.userData.nfWardrobeKey===key)return !!model.userData.nfWardrobeGroup;
 clearWardrobe(model);model.userData.nfWardrobeKey=key;
 const profile=nfWardrobeProfiles[style];if(!profile)return false;
 let hip=null;model.traverse(o=>{if(o.isBone&&!hip&&/(?:hips|pelvis)$/i.test(o.name.replace(/[^a-z0-9]/gi,'')))hip=o;});
 if(!hip)return false;
 model.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(model),scale=model.getWorldScale(new T.Vector3()),h=(b.max.y-b.min.y)/Math.max(.00001,Math.abs(scale.y));if(!Number.isFinite(h)||h<=0)return false;
 const center=model.worldToLocal(hip.getWorldPosition(new T.Vector3())),matrix=new T.Matrix4().copy(hip.matrixWorld).invert().multiply(model.matrixWorld);
 const group=new T.Group();group.name='Wardrobe: '+style;hip.add(group);model.userData.nfWardrobeGroup=group;
 const f=window.WorldAppearance.conditionProfile(condition),base=new T.Color(color==='original'?profile.color:color).multiply(new T.Color(f.color));
 function cloth(dark=1){
  const m=new T.MeshStandardMaterial({color:base.clone().multiplyScalar(dark),roughness:Math.min(1,.84+f.roughness),side:T.DoubleSide,vertexColors:true});
  m.userData.nfOwnedMaterial=true;
  m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 nfClothUV;').replace('#include <uv_vertex>','#include <uv_vertex>\nnfClothUV=uv;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 nfClothUV;').replace('#include <color_fragment>','#include <color_fragment>\nfloat nfThread=sin(nfClothUV.x*1056.)*sin(nfClothUV.y*682.);diffuseColor.rgb*=1.+nfThread*.022;');};
  m.customProgramCacheKey=()=> 'nf-wardrobe-weave-v2';return m;
 }
 const N=72;
 function surface(start,end,offset,material,seam){
  const R=seam?2:16,vertices=[],colors=[],uvs=[],indices=[];
  for(let j=0;j<=R;j++){const t=start+(end-start)*j/R;for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,fold=profile.pleat*Math.cos(a*12)*t,rag=profile.rag*(.5+.5*Math.sin(a*7+1.1))*t*t*t;
   const rx=h*(.117+profile.flare*t+fold+offset),rz=h*(.086+profile.flare*.67*t+fold+offset),y=center.y+h*(.068-t*profile.length+rag+profile.asym*Math.sin(a+.5)*t*t);
   const v=new T.Vector3(center.x+rx*Math.cos(a),y,center.z+rz*Math.sin(a)).applyMatrix4(matrix);vertices.push(v.x,v.y,v.z);uvs.push(i/N,t);
   const wear=condition==='clean'?0:.04*Math.sin(a*8+t*12)*Math.sin(a*3-t*7),line=(i%18===0?.07:0),shade=Math.max(.65,.91+.07*Math.cos(a*12)*t+.018*Math.sin(i*2.3+j*1.4)+wear-line+(seam?.03:0));colors.push(shade,shade,shade);
  }}
  for(let j=0;j<R;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);mesh.userData.nfOwnedGeometry=true;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);
 }
 surface(0,1,0,cloth(),false);
 surface(0,.12,.003,cloth(.68),true);
 surface(.96,1,.002,cloth(.83),true);
 return true;
}

function start(api){ensureAssetBudget();const canvas=document.createElement('canvas');canvas.id='realistic-view';Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});api.canvas.after(canvas);let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'low-power',alpha:false})}catch(e){canvas.remove();throw e;}renderer.setPixelRatio(Math.min(.65,devicePixelRatio||1));renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;const scene=new T.Scene();scene.background=new T.Color(0x8aa4b8);scene.fog=new T.FogExp2(0x9aabb1,.014);const camera=new T.PerspectiveCamera(56,1,.09,160),sun=new T.DirectionalLight(0xffe6bd,2.3);sun.position.set(-13,25,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=sun.shadow.camera.bottom=-23;sun.shadow.camera.right=sun.shadow.camera.top=23;sun.shadow.camera.far=65;sun.shadow.bias=-.0002;const hemi=new T.HemisphereLight(0xe4efff,0x9b987b,2.0),ambient=new T.AmbientLight(0xffffff,.6);const flashlight=new T.SpotLight(0xffe4ba,0,12,Math.PI/5,.45,1.3);scene.add(sun,sun.target,hemi,ambient,flashlight,flashlight.target);const materials=materialSet(),entities=new Map();let world=null,worldKey='',resources=new T.Group(),treeAsset=null,treeLoading=false,clock=performance.now(),ready=false,dead=false;scene.add(resources);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(dead)return;dead=true;const v=window.NFVisualStatus||{};window.NFLastRendererLoss={loaded:v.loaded??0,preset:v.preset??null,geometryCount:v.geometryCount??null,textureCount:v.textureCount??null,resolution:v.resolution??null,assetQueue:v.assetQueue??null,textureQuality:v.textureQuality??null,stage:v.state??null,message:e.statusMessage||''};api.onLoss?.()},{once:true});const status={state:'Loading real-time 3D assets',loaded:0,modelCount:0,error:null};window.NFVisualStatus=status;
 let preloadKey='',preloadGeneration=0;window.NFAssetGate=true;
 function prepareCampaign(st){
   const A=window.WorldAppearance,avatar=A.playerAvatar(st),key=st.world.genre+':'+avatar;
   if(key===preloadKey)return;
   preloadKey=key;const generation=++preloadGeneration,ids=window.NFPressureMode?[avatar]:A.startupModels(st.world.genre,avatar);
   status.preload={total:ids.length,ready:0,failed:[],models:ids.slice()};status.preloadReady=false;status.preloadSettled=false;window.NFAssetGate=true;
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
     status.preloadReady=status.preload.ready===ids.length&&status.preload.failed.length===0;status.preloadSettled=true;
     if(!status.preloadReady)status.preloadWarning='Some optional models or textures were unavailable: '+status.preload.failed.join('; ');
   });
 }
 
 function stationaryClip(clip,body){
 const c=clip.clone();body.updateMatrixWorld(true);
 for(const t of c.tracks){if(!t.name.endsWith('.position')||t.getValueSize()!==3)continue;
 const binding=T.PropertyBinding.parseTrackName(t.name),node=T.PropertyBinding.findNode(body,binding.nodeName);
 if(!node)continue;
 const name=node.name.toLowerCase(),hips=/(hips|pelvis)/.test(name),root=node===body||!node.isBone||/(^|[ _:.])root($|[ _:.])|armature|^bip0?1$/.test(name);
 if(!hips&&!root)continue;
 const rest=node.position.clone(),up=new T.Vector3(0,1,0);
 if(node.parent)up.transformDirection(node.parent.matrixWorld.clone().invert());
 for(let i=0;i<t.values.length;i+=3){
 const v=new T.Vector3().fromArray(t.values,i).sub(rest);
 const vertical=hips?v.dot(up):0;
 v.copy(rest).addScaledVector(up,vertical).toArray(t.values,i);
 }
 }
 return c;
 }
 function actor(id,model,allowLoad=true){let a=entities.get(id);if(a&&a.model===model&&(!allowLoad||a.body||a.loading||a.failed&&(id==="player"||performance.now()<(a.retryAt||0))))return a;if(a){a.root.removeFromParent();a.mixer?.stopAllAction();a.mixer?.uncacheRoot(a.body);a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose();});window.WorldPerformance.disposeOwnedTree(a.body,m=>m.dispose());if(a.gear){a.gear.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});a.gear.removeFromParent();a.gear=null;}entities.delete(id);}const root=new T.Group();scene.add(root);const proxy=new T.Group();const threat=id.startsWith('enemy:'),im=threat?(materials.nfThreatProxy??=new T.MeshBasicMaterial({color:0x9b5748})):materials.poi;
const ring=new T.Mesh(ringGeo,im);ring.rotation.x=-Math.PI/2;ring.position.y=.065;ring.scale.setScalar(threat?1.65:1);proxy.add(ring);
if(threat){
 const silhouette=new T.Group();silhouette.name='nf-proxy-silhouette';proxy.add(silhouette);
 const coat=materials.nfThreatCoat??=new T.MeshStandardMaterial({color:0x584f43,roughness:.95}),skin=materials.nfThreatSkin??=new T.MeshStandardMaterial({color:0x8a8d73,roughness:.95});
 shape(silhouette,sphereGeo,skin,0,1.49,0,.15,.19,.15);
 shape(silhouette,boxGeo,coat,0,1.08,0,.36,.54,.23);
 for(const side of [-1,1]){
  const arm=shape(silhouette,cylGeo,coat,side*.23,1.03,.14,.11,.48,.11);arm.rotation.x=-.65;
  shape(silhouette,cylGeo,coat,side*.105,.48,0,.15,.65,.15);
 }
}
root.add(proxy);const shadow=contactShadow(root,materials,0,0,.47,.38,.012);a={model,root,proxy,shadow,body:null,actions:{},action:null,loading:true};entities.set(id,a);if(!allowLoad){a.loading=false;return a;}getAsset(model).then(g=>{if(dead||entities.get(id)!==a)return;const body=cloneSkinned(g.scene);body.traverse(o=>{if(o.isMesh){const n=label(o);if(outfitParts.has(n))o.visible=showParts.has(n);if(id==="player"){const char=window.NFOptions?.character();const style=char?.outfit||"original";const available=[];body.traverse(q=>{if(q.isMesh)available.push(label(q));});const chosen=window.WorldAppearance.outfitSelection(style,available,showParts);if(outfitParts.has(n))o.visible=chosen.has(n);if(/^(Outfit|Top_|Trousers)/.test(n)&&o.material){o.material=o.material.clone();o.material.userData.nfOwnedMaterial=true;o.material.color?.multiply(new T.Color(char?.tint||"#ffffff"));}}o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});body.updateMatrixWorld(true);const b=new T.Box3().setFromObject(body);const h=b.max.y-b.min.y;if(Number.isFinite(h)&&h>0){body.scale.setScalar(1.79/h);body.position.y=-b.min.y*1.79/h;}root.remove(a.proxy);root.add(body);a.body=body;a.mixer=new T.AnimationMixer(body);let clips=sharedStationaryClips.get(g);if(!clips){clips=g.animations.map(c=>[c.name.toLowerCase(),stationaryClip(c,body)]);sharedStationaryClips.set(g,clips);}a.actions=Object.fromEntries(clips.map(([name,clip])=>[name,a.mixer.clipAction(clip)]));a.loading=false;status.loaded++;if(id==='player'){status.state='Asset renderer active';ready=true;}setMotion(a,'idle');}).catch(e=>{a.loading=false;a.failed=true;a.retryAt=performance.now()+15000;if(id==='player')status.error=e.message;if(id==='player')dead=true;});return a;}
 function residentFace(a,id,mode,n){if(!a.body)return;if(a.nfFaceBody!==a.body){a.nfFaceBody=a.body;a.nfFaceTargets=window.WorldAppearance.collectMorphs(a.body);}if(a.nfFaceTargets.size){const values=window.WorldAppearance.residentExpression(a.nfFaceTargets,n*.001,id,mode);window.WorldAppearance.applyMorphs(a.nfFaceTargets,values);a.nfFaceMode=mode;a.nfFaceCount=a.nfFaceTargets.size;}}function dressActor(a,genre,role,id){if(!a.body)return;const A=window.WorldAppearance,style=A.actorLook(genre,role,id),key=JSON.stringify(style);if(a.lookBody===a.body&&a.lookKey===key)return;a.lookBody=a.body;a.lookKey=key;a.lookKind=style.kind;let count=0;a.body.traverse(o=>{if(!o.isMesh)return;const arr=Array.isArray(o.material)?o.material:[o.material];let changed=false;const next=arr.map(m=>{if(!m?.color)return m;const category=A.meshCategory(m.name)||A.meshCategory(o.name)||A.materialProfile(m.name,o.name)?.kind;if(!['skin','hair','clothing'].includes(category))return m;let copy=m;if(!m.userData.nfActorLook){copy=m.clone();copy.userData.nfOwnedMaterial=true;copy.userData.nfActorLook=true;copy.userData.nfOriginalLook=m.color.getHex();changed=true;}copy.color.setHex(copy.userData.nfOriginalLook).multiply(new T.Color(style[category]));if(copy.isMeshStandardMaterial)copy.roughness=style.roughness;faceSurfaceDetail(copy);count++;return copy;});if(changed)o.material=Array.isArray(o.material)?next:next[0];});a.lookMaterials=count;}
function organicTrees(parent,trees,L){const P=window.WorldScenery;if(!P)return;const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');if(!ctx)return;let seed=19;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<950;i++){const a=random()*Math.PI*2,r=Math.sqrt(random())*110,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;ctx.fillStyle=['#30452b','#4e6636','#647b3e','#3c592f','#84924e'][Math.floor(random()*5)];ctx.save();ctx.translate(x,y);ctx.rotate(a+random());ctx.beginPath();ctx.ellipse(0,0,2+random()*5,1.2+random()*2.4,0,0,Math.PI*2);ctx.fill();ctx.restore();}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const leafMat=new T.MeshStandardMaterial({map:tex,alphaTest:.36,side:T.DoubleSide,roughness:1});const bark=new T.CylinderGeometry(.58,1,1,8),leaf=new T.PlaneGeometry(1,1),dummy=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3();for(const [x,z,h,y] of trees){const q=P.treeShape(h,y,['forest','grove','snow','ridge'].includes(L.theme));const g=new T.Group();g.position.set(x,window.WorldTerrain.sample(L,x,z),z);g.userData.tree={x,z,h};const trunks=new T.InstancedMesh(bark,materials.timber,q.stems.length);for(const [i,k] of q.stems.entries()){from.fromArray(k.from);to.fromArray(k.to);v.subVectors(to,from);dummy.position.copy(from).addScaledVector(v,.5);dummy.quaternion.setFromUnitVectors(up,v.clone().normalize());dummy.scale.set(k.r,v.length(),k.r);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);}trunks.instanceMatrix.needsUpdate=true;trunks.computeBoundingSphere();trunks.receiveShadow=true;trunks.castShadow=true;trunks.userData.shared=true;g.add(trunks);const foliage=new T.InstancedMesh(leaf,leafMat,q.leaves.length*3);let i=0;for(const k of q.leaves)for(let j=0;j<3;j++){dummy.position.set(k.x,k.y,k.z);dummy.rotation.set(j===2?Math.PI/3:0,k.angle+j*Math.PI/3,0);dummy.scale.set(k.w,k.height,1);dummy.updateMatrix();foliage.setMatrixAt(i++,dummy.matrix);}foliage.instanceMatrix.needsUpdate=true;foliage.computeBoundingSphere();foliage.receiveShadow=true;foliage.castShadow=true;foliage.userData.shared=true;g.add(foliage);parent.add(g);}parent.userData.nfTreeResources=[bark,leaf,leafMat,tex];}
function refreshReflection(water,n,preset,load){const u=water.material.uniforms,b=window.WorldAtmosphere.reflectionBudget(preset,load);status.reflectionResolution=0;if(!b.size){u.reflectionStrength.value=0;u.reflectionMap.value=null;water.userData.nfReflection?.target.dispose();water.userData.nfReflection=null;return;}let r=water.userData.nfReflection;if(!r||r.size!==b.size){r?.target.dispose();r={size:b.size,last:-Infinity,target:new T.WebGLRenderTarget(b.size,b.size,{depthBuffer:true,stencilBuffer:false}),camera:camera.clone()};water.userData.nfReflection=r;}status.reflectionResolution=b.size;if(n-r.last<b.interval){u.reflectionStrength.value=1;return;}const h=water.position.y,cam=r.camera,look=new T.Vector3();camera.getWorldDirection(look);cam.copy(camera,false);cam.position.copy(camera.position);cam.position.y=2*h-cam.position.y;look.y=-look.y;cam.up.set(0,-1,0);cam.lookAt(cam.position.clone().add(look));cam.updateMatrixWorld(true);u.reflectionMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const prev=renderer.getRenderTarget(),clip=renderer.clippingPlanes,visible=water.visible,shadow=renderer.shadowMap.autoUpdate;try{water.visible=false;renderer.shadowMap.autoUpdate=false;renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-h)];renderer.setRenderTarget(r.target);renderer.clear();renderer.render(scene,cam);u.reflectionMap.value=r.target.texture;u.reflectionStrength.value=1;r.last=n;status.reflectionFrames=(status.reflectionFrames||0)+1;}catch(e){u.reflectionStrength.value=0;status.reflectionError=String(e);}finally{water.visible=visible;renderer.clippingPlanes=clip;renderer.shadowMap.autoUpdate=shadow;renderer.setRenderTarget(prev);}}function dressBuildingFinishes(L,genre){const P=window.WorldScenery;if(!materials.nfWallBrick){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#71675c';ctx.fillRect(0,0,256,256);for(let row=0;row<8;row++)for(let col=-1;col<5;col++){const x=col*64+(row%2)*32,y=row*32;ctx.fillStyle=['#9a6e59','#865e4e','#aa8067','#79584b'][(row*7+col+20)%4];ctx.fillRect(x+2,y+2,60,28);ctx.fillStyle='#ffffff12';ctx.fillRect(x+3,y+3,58,2);}const brick=new T.CanvasTexture(canvas);brick.colorSpace=T.SRGBColorSpace;brick.wrapS=brick.wrapT=T.RepeatWrapping;brick.repeat.set(2,2);const mk=(color,map)=>new T.MeshStandardMaterial({color,map,roughness:.92});materials.nfWallBrick=mk(0xb8a89a,brick);materials.nfWallPlaster=mk(0xb2afa0,null);materials.nfWallStone=mk(0x8e9082,materials.stone.map||null);materials.nfWallTimber=mk(0x99836d,materials.wall.map||null);}const result=new Set(),pos=new T.Vector3();world.updateMatrixWorld(true);world.traverse(o=>{if(!o.isMesh||o.material!==materials.wall)return;o.getWorldPosition(pos);const b=L.buildings.find(q=>Math.abs(pos.x-q.x)<=q.w/2+.25&&Math.abs(pos.z-q.z)<=q.d/2+.25&&pos.y>.1&&pos.y<=q.h+.2);if(!b)return;const f=P.buildingFinish(b,genre,L.theme),m={brick:materials.nfWallBrick,plaster:materials.nfWallPlaster,stone:materials.nfWallStone,timber:materials.nfWallTimber}[f.wall];if(m){o.material=m;result.add(f.wall);}});world.userData.nfBuildingFinishes=[...result];}function survivalVehicleModels(st,open,L){const V=window.WorldVehicles;if(!V)return;const surface=(x,z)=>window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z):window.WorldTerrain.sample(L,x,z);let group=world.children.find(o=>o.userData.nfVehicles);if(!group&&!open&&V.enabled(st)){group=new T.Group();group.userData.nfVehicles=true;group.userData.models=new Map();world.add(group);group.addEventListener('removed',()=>{const freed=new Set();group.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(!freed.has(m)){freed.add(m);m.dispose();}}});});}if(!group)return;group.visible=!open;const list=open?[]:V.local(st),models=group.userData.models;for(const v of list){let g=models.get(v.id);if(!g){g=new T.Group();models.set(v.id,g);group.add(g);const P=window.WorldScenery,profile=P.vehicleProfile(v.type);const paint=new T.MeshStandardMaterial({color:profile.paint,roughness:.58,metalness:.20,side:T.DoubleSide}),glass=new T.MeshStandardMaterial({color:0x25383b,roughness:.20,metalness:.28,side:T.DoubleSide}),rubber=new T.MeshStandardMaterial({color:0x242727,roughness:.96}),steel=new T.MeshStandardMaterial({color:0x777a74,roughness:.68,metalness:.32}),trim=new T.MeshStandardMaterial({color:0x343a39,roughness:.83});const loft=(sections,cab)=>{const faces=P.loftRings(sections),buffers=[[],[]],geo=new T.BufferGeometry();for(const f of faces){const verts=f.vertices,pos=buffers[cab&&['side','end'].includes(f.panel)?1:0];for(const k of (verts.length===4?[0,2,1,0,3,2]:[0,2,1]))pos.push(...verts[k]);}const pos=buffers.flat();geo.addGroup(0,buffers[0].length/3,0);if(buffers[1].length)geo.addGroup(buffers[0].length/3,buffers[1].length/3,1);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();const mesh=new T.Mesh(geo,[paint,glass]);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);};loft(profile.body,false);loft(profile.cabin,true);const part=(w,h,d,x,y,z,m)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q);return q;};for(const side of [-1,1]){for(const z of [-.99,1]){const wheel=new T.Mesh(new T.CylinderGeometry(profile.wheelRadius,profile.wheelRadius,.23,20),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.71,profile.wheelRadius,z);wheel.castShadow=true;g.add(wheel);const rim=new T.Mesh(new T.CylinderGeometry(.18,.18,.035,12),steel);rim.rotation.z=Math.PI/2;rim.position.set(side*.835,profile.wheelRadius,z);g.add(rim);const hub=new T.Mesh(new T.CylinderGeometry(.065,.065,.04,10),trim);hub.rotation.z=Math.PI/2;hub.position.set(side*.855,profile.wheelRadius,z);g.add(hub);}part(.045,.035,.18,side*.757,.77,.15,steel);part(.045,.04,.16,side*.757,.77,-.52,steel);part(.17,.11,.13,side*.79,.95,.66,trim);part(.26,.12,.08,side*.43,.67,1.49,new T.MeshStandardMaterial({color:0xccc2a0,roughness:.32}));part(.22,.12,.06,side*.48,.69,-1.49,new T.MeshStandardMaterial({color:0x843832,roughness:.4}));if(profile.truck)part(.10,.34,1.00,side*.67,.90,-.80,paint);else part(.032,.24,.06,side*.625,1.02,-.10,paint);}if(profile.special==="boxTruck"||profile.special==="militaryTruck"){part(1.48,1.06,1.6,0,1.25,-.64,paint);part(1.4,.05,1.50,0,1.80,-.64,steel);}if(profile.special==="tractor"){part(.66,.18,1.06,0,.98,.66,paint);part(.09,.65,.09,.32,1.26,.92,trim);}if(profile.special==="tank"){for(const side of [-1,1])part(.40,.49,2.92,side*.71,.40,0,rubber);part(1.24,.38,1.13,0,1.47,0,paint);part(.21,.18,.83,0,1.52,.80,steel);}part(1.40,.13,.12,0,.47,1.48,trim);part(1.40,.13,.12,0,.47,-1.48,trim);part(.61,.12,.04,0,.61,1.50,trim);for(let k=0;k<5;k++)part(.05,.09,.045,(k-2)*.10,.61,1.525,steel);part(.30,.11,.035,0,.52,-1.55,steel);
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
 g.userData.nfVehicleMesh='beveled';}g.position.set(v.x,surface(v.x,v.z),v.z);g.rotation.y=v.yaw;g.visible=true;}for(const [id,g] of models)if(!list.some(v=>v.id===id)){const freed=new Set();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(!freed.has(m)){freed.add(m);m.dispose();}}});g.removeFromParent();models.delete(id);}let cable=group.userData.nfTowCable;const link=list.find(v=>V.towed(st,v));if(link){const q=V.towed(st,link);if(!cable){cable=new T.Mesh(new T.CylinderGeometry(.022,.022,1,8),new T.MeshStandardMaterial({color:0x7c6445,roughness:1}));group.add(cable);group.userData.nfTowCable=cable;}const a=new T.Vector3(link.x-Math.sin(link.yaw)*1.45,surface(link.x,link.z)+.43,link.z-Math.cos(link.yaw)*1.45),b=new T.Vector3(q.x+Math.sin(q.yaw)*1.45,surface(q.x,q.z)+.43,q.z+Math.cos(q.yaw)*1.45);cable.position.copy(a).add(b).multiplyScalar(.5);const delta=b.clone().sub(a);cable.scale.y=delta.length();cable.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());cable.visible=true;}else if(cable)cable.visible=false;status.survivalVehicles=list.length;status.vehicleGeometry=[...models.values()].filter(g=>g.userData.nfVehicleMesh==='beveled').length;status.driving=!!V.driver(st);}
function fabricDetail(mat,mesh){const f=window.WorldAppearance.clothingSurface(mat.name,mesh.name);if(!f||!mat.isMeshStandardMaterial||!mat.map||!mesh.geometry?.attributes?.uv)return false;if(mat.userData.nfFabric===f.kind)return true;mat.userData.nfFabric=f.kind;const base=mat.onBeforeCompile,cache=mat.customProgramCacheKey;mat.onBeforeCompile=function(shader,renderer){base.call(this,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\nfloat nfWeave=sin(vMapUv.x*'+(f.frequency*6.283).toFixed(2)+')*sin(vMapUv.y*'+(f.frequency*6.283).toFixed(2)+'); diffuseColor.rgb*=1.0+'+f.contrast.toFixed(3)+'*nfWeave;\n#endif');};mat.customProgramCacheKey=function(){return cache.call(this)+'|fabric:'+f.kind;};mat.needsUpdate=true;return true;}function applyAppearance(player,st){
 if(!player.body||!window.WorldAppearance)return;const A=window.WorldAppearance,p=A.get(st),condition=A.condition(st),survival=A.survivalClothing(st),key=JSON.stringify([p,condition,survival]);
 if(player.appearanceKey===key&&player.appearanceBody===player.body)return;player.appearanceKey=key;player.appearanceBody=player.body;
 const caps={skin:0,hair:0,eyes:0,shoulders:0,waist:0,legs:0,muscle:0},surface={hair:0,clothing:0,eyes:0},finishStatus={state:survival,materials:0,wet:0,worn:0};player.appearanceBones=[];
 player.body.traverse(o=>{if(o.isMesh&&o.material){const arr=Array.isArray(o.material)?o.material:[o.material];let changed=false;const next=arr.map(m=>{const k=A.meshCategory(m.name)||A.meshCategory(o.name),profile=A.materialProfile(m.name,o.name);if(!k&&!profile||!m.color)return m;if(k)caps[k]++;let mat=m;if(!m.userData.nfAppearance){mat=m.clone();mat.userData.nfAppearance=true;mat.userData.nfOwnedMaterial=true;mat.userData.nfBaseColor=m.color.getHex();changed=true;}mat.color.setHex(mat.userData.nfBaseColor);if(k)mat.color.multiply(new T.Color(p[k]));if(profile&&mat.isMeshStandardMaterial){mat.roughness=profile.roughness;mat.metalness=profile.metalness;if(profile.kind==='clothing'){const f=A.conditionProfile(condition);mat.color.multiply(new T.Color(f.color));mat.roughness=Math.min(1,profile.roughness+f.roughness);const finish=A.clothingFinish(survival,mat.name,o.name);if(finish){mat.color.multiply(new T.Color().setRGB(...finish.tint));mat.roughness=Math.max(.25,Math.min(1,mat.roughness+finish.roughness));finishStatus.materials++;if(finish.wet>0)finishStatus.wet++;if(finish.condition<100)finishStatus.worn++;}}surface[profile.kind]=(surface[profile.kind]||0)+1;if(profile.kind==="clothing")fabricDetail(mat,o);if(profile.kind==="face")faceSurfaceDetail(mat);}return mat;});if(changed)o.material=Array.isArray(o.material)?next:next[0];}
 if(o.isBone){const k=A.boneCategory(o.name);if(k){caps[k]++;if(!o.userData.nfRestScale)o.userData.nfRestScale=o.scale.toArray();player.appearanceBones.push({bone:o,base:o.userData.nfRestScale,key:k});}}});status.irisColor=applyIrisColor(player.body,p.eyes);status.appearanceCapabilities=caps;status.appearanceSurfaceMaterials=surface;status.clothingFinish=finishStatus;status.fabricMaterials=0;player.body.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m?.userData?.nfFabric)status.fabricMaterials++;});
 }
 function applyFacialMorphs(player,st){const A=window.WorldAppearance;if(!A||!player.body)return;const avatar=A.playerAvatar(st),values=A.morphValues(st,avatar);if(player.morphBody!==player.body){player.morphBody=player.body;player.morphTargets=A.collectMorphs(player.body);player.morphKey='';}if(player.variantBody!==player.body){player.variantBody=player.body;player.variantMeshes=A.collectVariants(player.body);player.variantKey=null;}const shape=A.hairShape(st,avatar);if(player.hairShapeBody!==player.body||player.hairShapeKey!==shape){player.hairShapeBody=player.body;player.hairShapeKey=shape;status.hairShape=reshapeHair(player.body,shape);}const selected=A.variants(st,avatar),variantKey=JSON.stringify(selected);if(player.variantKey!==variantKey){A.applyVariants(player.variantMeshes,selected);player.variantKey=variantKey;}const chosenMarks=A.marks(st,avatar),facial=A.facialHair(st,avatar),markKey=JSON.stringify([chosenMarks,facial]);if(player.markBody!==player.body||player.markKey!==markKey){const old=player.markBody===player.body?player.markEntries:null;const result=applySkinMarks(player.body,chosenMarks,old,facial);player.markEntries=result.entries;player.markBody=player.body;player.markKey=markKey;status.appliedSkinMarks=result.applied;status.facialHair=result.facialHair||'original';}const live=A.expressionWeights(player.morphTargets,values,performance.now()*.001,st.hp);A.applyMorphs(player.morphTargets,live);status.automaticFacialMorphs=Object.keys(live).filter(k=>!Object.hasOwn(values,k)&&live[k]>0).length;status.facialMorphTargets=player.morphTargets.size;status.activeFacialMorphs=[...player.morphTargets.keys()].filter(k=>Object.hasOwn(values,k)).length;if(!status.lastMorphSample||performance.now()-status.lastMorphSample>300){status.lastMorphSample=performance.now();status.facialMorphWeights=A.morphReport(player.morphTargets);}}
 function applyAppearancePose(player,st){const p=st.world.appearance;if(!p)return;for(const q of player.appearanceBones||[])q.bone.scale.set(q.base[0]*p[q.key],q.base[1],q.base[2]*p[q.key]);}
 function updateGear(a,st){
 const V=window.WorldVisualGear;if(!V||!a.body)return;const q=V.equipment(st),id=window.Catalog.state(st).equipped.weapon,key=V.signature(st)+':'+(id||'');
 if(a.gearKey===key&&a.gearBody===a.body)return;a.gearKey=key;a.gearBody=a.body;
 if(a.gear){a.gear.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});a.root.remove(a.gear);}
 const g=new T.Group();g.name='Equipped gear';a.gear=g;a.root.add(g);
 function piece(w,h,d,x,y,z,color,metalness=0,rounded=false){const geom=rounded?new T.CapsuleGeometry(w/2,Math.max(0,h-w),4,8):new T.BoxGeometry(w,h,d);if(rounded)geom.scale(1,1,d/w);const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({color,metalness,roughness:metalness>.3?.42:.86}));mesh.position.set(x,y,z);mesh.castShadow=true;g.add(mesh);return mesh;}
 if(q.backpack){piece(.35,.43,.19,0,1.18,-.235,0x555b45,0,true);piece(.27,.22,.08,0,1.15,-.36,0x696d51,0,true);for(const x of [-.145,.145]){piece(.055,.38,.05,x,1.21,.14,0x4b493a);piece(.075,.10,.075,x,1.37,-.22,0x75664d);}piece(.22,.05,.07,0,1.43,-.25,0x34382d);}
 if(q.armor){const o=V.armor[q.armor];piece(.36,.27,.085,0,1.23,.17,o.color,o.metalness);piece(.36,.27,.065,0,1.23,-.15,o.color,o.metalness);for(const x of [-.235,.235])piece(.16,.13,.19,x,1.40,0,o.color,o.metalness,true);piece(.34,.065,.24,0,1.01,0,0x463f34,.1);if(o.style==='plate'){for(let i=0;i<3;i++)piece(.30,.022,.09,0,1.12+i*.07,.21,0x9b927e,.5);} }
 if(q.helmet){piece(.25,.21,.27,0,1.72,0,0x58605e,.36,true);piece(.29,.035,.30,0,1.65,.025,0x454e4d,.35);}
 a.heldWeapon=heldWeapon(g,id);a.heldId=id||null;status.visibleEquipment={...q,parts:g.children.length};
 }
 function restoreActionPose(a){for(const p of (a.actionPose||[]).slice().reverse())p.bone.quaternion.copy(p.base);a.actionPose=[];}
 function movementPose(a,st,phase,view){const V=window.WorldVisualGear;if(!V||!a.body)return;const pose=V.pose(st,phase)||(!view.paused&&view.motion>.01&&!view.swing&&window.NFOptions?.sprint()&&!a.actions.run?V.runPose(phase):null);status.movementPose=pose?.mode||'normal';status.movementPoseBones=0;if(!pose)return;
 if(a.poseBody!==a.body){a.poseBody=a.body;a.poseBones=[];a.body.traverse(o=>{if(o.isBone){const role=V.boneRole(o.name);if(role)a.poseBones.push({bone:o,role});}});}
 for(const p of a.poseBones||[]){a.actionPose.push({bone:p.bone,base:p.bone.quaternion.clone()});p.bone.rotateX(V.poseAngle(pose,p.role));status.movementPoseBones++;}
 }
 function applyFingerGrip(a,mode){if(!a.body)return;const V=window.WorldVisualGear;if(a.nfGripBody!==a.body){a.nfGripBody=a.body;a.nfGripBones=[];a.body.traverse(b=>{if(!b.isBone)return;const role=V.fingerRole(b.name);if(role)a.nfGripBones.push({bone:b,role});});}a.actionPose??=[];for(const p of a.nfGripBones){const angle=V.gripAngle(p.role,mode);a.actionPose.push({bone:p.bone,base:p.bone.quaternion.clone()});p.bone.rotateZ(angle*p.role.side);}status.grip={mode,bones:a.nfGripBones.length};}function cachePose(a){const V=window.WorldVisualGear;if(a.poseBody!==a.body){a.poseBody=a.body;a.poseBones=[];a.body.traverse(o=>{if(o.isBone){const role=V.boneRole(o.name);if(role)a.poseBones.push({bone:o,role});}});}if(a.nfJointBody!==a.body){a.nfJointBody=a.body;a.nfSpine=null;a.nfHand=null;a.nfForearm=null;a.body.traverse(b=>{if(!b.isBone)return;const n=b.name.toLowerCase().replace(/[^a-z0-9]/g,'');if(!a.nfSpine&&/(spine1|spine2|chest)$/.test(n))a.nfSpine=b;if(/righthand$|bip01rhand$/.test(n))a.nfHand=b;if(/rightforearm$|rightlowerarm$|bip01rforearm$/.test(n))a.nfForearm=b;});}}
 function aimLimb(a,p,d,w){
 const b=p.bone,child=b.children.find(o=>o.isBone&&((p.role.part==='arm'&&/forearm|lowerarm/i.test(o.name))||(p.role.part==='forearm'&&/hand/i.test(o.name))));if(!child||!d||w<=0)return false;
 const from=child.getWorldPosition(new T.Vector3()).sub(b.getWorldPosition(new T.Vector3())).normalize(),to=new T.Vector3(...d).normalize().applyQuaternion(a.root.getWorldQuaternion(new T.Quaternion()));if(from.lengthSq()<.1||to.lengthSq()<.1)return false;
 const turn=new T.Quaternion().setFromUnitVectors(from,to),world=b.getWorldQuaternion(new T.Quaternion()),parent=b.parent.getWorldQuaternion(new T.Quaternion()).invert(),target=parent.multiply(turn.multiply(world));a.actionPose.push({bone:b,base:b.quaternion.clone()});b.quaternion.slerp(target,w);b.updateMatrixWorld(true);return true;
 }
 function applyWeaponPose(a,q){
 if(!q||!a.body)return;const V=window.WorldVisualGear;cachePose(a);a.actionPose??=[];const isPlayer=a===entities.get('player');let aimed=0,legs=0;
 const spine=a.nfSpine;if(spine&&(q.twist||q.pitch)){a.actionPose.push({bone:spine,base:spine.quaternion.clone()});spine.rotateY(q.twist||0);spine.rotateX(q.pitch||0);}
 // Aim in facing coordinates rather than rotating every avatar around the same local x axis.
 const limbs=(a.poseBones||[]).filter(p=>['arm','forearm'].includes(p.role.part)).sort((x,y)=>(x.role.part==='arm'?0:1)-(y.role.part==='arm'?0:1));
 for(const p of limbs){const i=(p.role.side===1?2:0)+(p.role.part==='forearm'?1:0);if(q.dirs&&aimLimb(a,p,q.dirs[i],q.blend)){aimed++;continue;}if(!q.dirs){a.actionPose.push({bone:p.bone,base:p.bone.quaternion.clone()});p.bone.rotateX(V.poseAngle(q,p.role));aimed++;}}
 for(const p of a.poseBones||[]){if(!q.stance||!['thigh','shin'].includes(p.role.part))continue;a.actionPose.push({bone:p.bone,base:p.bone.quaternion.clone()});p.bone.rotateX(p.role.part==='thigh'?q.stance*p.role.side:-q.stance*.7);legs++;}
 if(isPlayer){a.nfWeaponPose=q;status.weaponAnimation={mode:q.mode,family:q.family,bones:aimed,legs,phase:q.phase??0,blend:q.blend??1};}
 }
 function animatedStrike(a,phase){if(!a.body)return;applyWeaponPose(a,window.WorldVisualGear.enemyPose(phase));}
 // All meshes are original, small geometry groups and share the player's gear lifecycle.
 function heldWeapon(group,id){
 if(!id)return null;const f=window.WorldVisualGear.family(id);if(f==='unarmed')return null;const g=new T.Group();g.name='nf-held-weapon';group.add(g);
 function part(w,h,d,x,y,z,color,metalness=0){const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:metalness?.4:.82,metalness}));o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;}
 if(f==='pistol'||f==='firearm'){const long=f==='firearm';part(.065,.08,long?.42:.21,0,.04,long?.15:.07,0x474c49,.5);part(.055,.052,long?.23:.08,0,.048,long?.46:.19,0x272d2b,.55);part(.058,.12,.085,0,-.055,-.03,0x302e2b);if(long){part(.08,.09,.23,0,.015,-.22,0x5c5142);part(.07,.08,.17,0,.005,.23,0x5c5142);part(.049,.13,.078,0,-.06,.1,0x303532,.35);}part(.025,.025,.025,0,.095,long?.32:.14,0x171e1b,.2);}
 else if(f==='impact'){const axe=/axe|warden/i.test(id);part(.055,.055,axe?.64:.49,0,0,.22,0x806648);if(axe)part(.23,.046,.17,.075,0,.5,0x87908a,.5);else part(.095,.1,.22,0,0,.39,0x826548);}
 else if(f==='thrust'){part(.045,.045,1.05,0,0,.33,0x8c7452);part(.10,.035,.16,0,0,.91,0x9ba9a8,.55);}
 else if(f==='slash'){const knife=/knife|dagger/i.test(id);part(.045,.045,.15,0,0,.015,0x453d2f);part(.075,.025,knife?.18:.58,0,0,knife?.17:.40,0xa6afad,.6);if(!knife)part(.14,.04,.04,0,0,.12,0x74614a,.25);}
 else if(f==='bow'||f==='crossbow'){part(.045,.05,f==='crossbow'?.42:.1,0,0,.14,0x8d744a);for(const sign of [-1,1]){const limb=part(.036,f==='bow'?.36:.25,.046,f==='bow'?0:sign*.14,f==='bow'?sign*.18:0,.19,0x8d744a);if(f==='crossbow')limb.rotation.z=Math.PI*.5;else limb.rotation.x=sign*.3;}part(.016,f==='bow'?.68:.02,f==='bow'?.015:.025,0,0,.12,0xb8b5a8);if(f==='crossbow')part(.37,.016,.016,0,0,.13,0xb8b5a8);}
 return g;
 }
 function trackHeldWeapon(a,view){if(!a.heldWeapon||!a.body){status.heldWeapon=null;return;}cachePose(a);const p=a.nfHand,b=a.nfForearm;if(!p||!b){a.heldWeapon.visible=false;return;}a.heldWeapon.visible=true;
 const at=p.getWorldPosition(new T.Vector3()),elbow=b.getWorldPosition(new T.Vector3()),dir=at.clone().sub(elbow).normalize(),worldOrigin=a.root.worldToLocal(at.clone()),end=a.root.worldToLocal(at.clone().add(dir)).sub(worldOrigin).normalize();
 a.heldWeapon.position.copy(worldOrigin);a.heldWeapon.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),end);status.heldWeapon={id:a.heldId,parts:a.heldWeapon.children.length,hand:p.name};
 }
  function setMotion(a,name){if(!a.mixer)return;const action=a.actions[name]||a.actions.idle||Object.values(a.actions)[0];if(action&&a.action!==action){const old=a.action;for(const other of Object.values(a.actions))if(other!==action&&other!==old)other.stop();action.reset().setEffectiveWeight(1).play();if(old)action.crossFadeFrom(old,.18,false);a.action=action;}}
 
 function streamWorld(st,L,open,initial=false){
   if(!world)return;
   const W=window.WorldChunks,S=window.WorldTerrain,g=window.NFOptions?.graphics()||{},distance=W.range(g.range,g.preset);
   const expedition=window.WorldExpedition?.active(st);const cells=world.userData.nfChunks??=new Map(),plan=expedition?W.mapPlan(st.world.mapJourney.map,st.x,st.z,distance):W.plan(st.x,st.z,distance);
   const diff=W.changes(cells,plan,initial?Infinity:2);
   // Retire distant tile buffers before building replacements; models and shared materials are retained.
   for(const k of diff.remove){const group=cells.get(k);disposeScene(group);cells.delete(k);}
   for(const c of diff.add){
     const group=new T.Group();group.userData.nfChunk=c.key;
     const near=c.distance<18;
     const detail=expedition?(near?24:12):near?24:c.distance<38?16:12;
     const geo=new T.PlaneGeometry(W.SIZE,W.SIZE,detail,detail);geo.rotateX(-Math.PI/2);
     const pos=geo.attributes.position,uv=geo.attributes.uv,colors=[],normals=[];
     for(let i=0;i<pos.count;i++){
       const x=c.i*W.SIZE+W.SIZE/2+pos.getX(i),z=c.j*W.SIZE+W.SIZE/2+pos.getZ(i),edge=Math.max(Math.abs(x),Math.abs(z));
       const height=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z):edge>W.HALF?S.height(L,x,z)+Math.min(1,(edge-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):S.height(L,x,z);
       pos.setXYZ(i,x,height,z);uv.setXY(i,x/150+.5,z/150+.5);
       if(expedition)normals.push(...window.WorldMapScenery.surfaceNormal(st.world.mapJourney.map,st.world.mapJourney.seed,x,z));
       const rgb=expedition?(()=>{
 const map=st.world.mapJourney.map,seed=st.world.mapJourney.seed;
 const kind=window.WorldMapScenery.theme(map,Math.floor(x/W.SIZE),Math.floor(z/W.SIZE),seed);
 const palettes={forest:[.39,.56,.33],farm:[.65,.58,.37],village:[.54,.57,.40],hill:[.52,.59,.40],dunes:[.98,.68,.34],mesa:[.92,.49,.24],scrubland:[.89,.60,.30],oasis:[.77,.61,.35],downtown:[.47,.46,.45],industrial:[.52,.48,.45],residential:[.49,.49,.47],commercial:[.54,.54,.53]};
 const source=palettes[kind]||palettes.forest;
 const region=map===1?[.96,.65,.32]:map===2&&!["forest","farm","village","hill"].includes(kind)?[.50,.50,.49]:[.38,.54,.31];
 const base=source.map((v,i)=>v*.38+region[i]*.62);
 const blend=.90+.10*Math.sin(x*.12+z*.09)+.06*Math.cos(z*.23-x*.14);
 return base.map(v=>Math.max(0,Math.min(1,v*blend)));
})():S.groundColor(L,x,z,st.world.genre);
       const patch=.94+.06*Math.sin(x*.79+Math.sin(z*.43)*2)*Math.cos(z*.67)+.035*Math.sin(x*2.23+z*1.79);
       const t=st.world.genre==='apocalypse'?patch:1;
       colors.push(...rgb.map(k=>Math.max(0,Math.min(1,k*t))));
     }
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(expedition)geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else geo.computeVertexNormals();geo.computeBoundingSphere();
     let groundMat=materials.soil;
     if(expedition&&st.world.mapJourney.map!==0&&!(st.world.mapJourney.map===2&&window.WorldMapScenery.version(st.world.mapJourney.seed)===2&&window.WorldMapScenery.urbanDensity(c.i,c.j)<.18)){
       const id=st.world.mapJourney.map,cache=materials.nfBiomeSurfaces??=new Map();
       if(!cache.has(id)){
         const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
         let seed=id*831;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
         ctx.fillStyle=id===1?'#e9c28b':'#a2a19b';ctx.fillRect(0,0,256,256);
         if(id===1){
           for(let i=0;i<170;i++){const x=rnd()*256,y=rnd()*256;ctx.strokeStyle=i%2?'#b58b5330':'#f0d6a530';ctx.lineWidth=.7+rnd()*1.3;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+10,y+5,x+24,y+3);ctx.stroke();}
         }else{
           ctx.strokeStyle='#4347434b';ctx.lineWidth=1.1;
           for(let i=0;i<8;i++){let x=rnd()*256,y=rnd()*256;ctx.beginPath();ctx.moveTo(x,y);for(let k=0;k<5;k++){x+=rnd()*23-12;y+=rnd()*20-5;ctx.lineTo(x,y);}ctx.stroke();}
           for(let n=0;n<4;n++){ctx.fillStyle='#44484121';ctx.fillRect(n*64,0,1,256);ctx.fillRect(0,n*64,256,1);}
         }
         for(let k=0;k<4000;k++){ctx.fillStyle=rnd()<.5?'#3d332a14':'#fff8e01c';ctx.fillRect(rnd()*256,rnd()*256,.7+rnd()*2,.7+rnd()*1.5);}
         const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(30,30);tex.anisotropy=2;
         const mat=new T.MeshStandardMaterial({color:0xffffff,map:tex,vertexColors:true,roughness:1,metalness:0});cache.set(id,mat);
       }
       groundMat=cache.get(id);
     }
     const ground=new T.Mesh(geo,groundMat);ground.receiveShadow=true;group.add(ground);
     if(expedition){
       const mapArt=window.WorldMapScenery;
       const groundHeight=(x,z)=>mapArt.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z);
       if(!materials.nfExpeditionRoad){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#969084';ctx.fillRect(0,0,128,128);
 let seed=381;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let k=0;k<4200;k++){ctx.fillStyle=rnd()<.5?'rgba(42,41,38,.15)':'rgba(231,224,202,.12)';ctx.fillRect(rnd()*128,rnd()*128,1+rnd()*3,1+rnd()*2);}
 for(let k=0;k<9;k++){let x=rnd()*128,y=rnd()*128;ctx.strokeStyle='#4c4b4455';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y);for(let q=0;q<4;q++){x+=(rnd()-.5)*19;y+=(rnd()-.5)*19;ctx.lineTo(x,y);}ctx.stroke();}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 materials.nfExpeditionRoad=new T.MeshStandardMaterial({color:0xb0a99a,map:tex,roughness:.98,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide});
}
const mapId=st.world.mapJourney.map,mapSeed=st.world.mapJourney.seed,age=Math.min(6,Math.floor((st.world.sim?.hour||0)/720));
 const roadMaterials=materials.nfExpeditionRoadVariants??=[
   materials.nfExpeditionRoad,
   materials.nfExpeditionRoad.clone(),
   materials.nfExpeditionRoad.clone()
 ];
 roadMaterials[0].color.setHex(0x898b85);roadMaterials[1].color.setHex(0xc59e6c);roadMaterials[2].color.setHex(0x626765);
 const pathColor=roadMaterials[mapId];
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

       // Tile a narrow road ribbon only where the deterministic road grid intersects the cell.
       const ribbon=(vertical,axis,offset=0,halfWidth=1.6,material=pathColor,lift=.045)=>{
         const x0=c.i*W.SIZE,z0=c.j*W.SIZE,v=[],roadUV=[],indices=[];
         for(let k=0;k<=12;k++){
           const t=k*W.SIZE/12;
           for(const side of [-1,1]){
             const center=mapArt.roadCenter(mapId,vertical,axis,vertical?z0+t:x0+t,mapSeed)+offset;const x=vertical?center+side*halfWidth:x0+t,z=vertical?z0+t:center+side*halfWidth;
             v.push(x,groundHeight(x,z)+lift,z);roadUV.push(x/3,z/3);
           }
           if(k<12){const a=k*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
         }
         const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(v,3));r.setAttribute('uv',new T.Float32BufferAttribute(roadUV,2));r.setIndex(indices);r.computeVertexNormals();
         const m=new T.Mesh(r,material);m.material.side=T.DoubleSide;m.receiveShadow=true;group.add(m);
       };
       for(const vertical of [true,false]){
         const start=(vertical?c.i:c.j)*W.SIZE;
         for(const edge of [start,start+W.SIZE]){
           if(mapArt.roadLine(mapId,vertical,edge,mapSeed)&&edge===start){
   ribbon(vertical,edge,0,mapArt.roadWidth(mapId));
   if(age>0&&mapId!==1){for(let n=0;n<Math.min(5,age+1);n++){const t=(vertical?c.j:c.i)*W.SIZE+3+n*4,center=mapArt.roadCenter(mapId,vertical,edge,t,mapSeed),side=n%2?1:-1,offset=side*(mapArt.roadWidth(mapId)-.32),x=vertical?center+offset:t,z=vertical?t:center+offset,y=groundHeight(x,z);for(let blade=0;blade<3;blade++){const q=shape(group,leafGeo,materials.grass,x+blade*.065,y+.09+age*.018,z,.06,.18+age*.035,.06);q.rotation.y=n*1.2+blade;}}}
   if(mapId===2){const pavement=materials.nfCityPavement??=new T.MeshStandardMaterial({color:0x777b78,map:materials.stone.map,roughness:1,side:T.DoubleSide});for(const side of [-1,1])ribbon(vertical,edge,side*3.48,.62,pavement,.052);}
   if(mapId===1){
     const rut=materials.nfExpeditionRut??=new T.MeshStandardMaterial({color:0x605c50,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
     for(const offset of [-.82,.82])ribbon(vertical,edge,offset,.17,rut,.058);
   }
 }
         }
       }
     }

     if(!open){
       for(const b of L.buildings.filter(b=>b.remote&&W.cell(b.x,b.z).i===c.i&&W.cell(b.x,b.z).j===c.j)){contactShadow(group,materials,b.x,b.z,b.w*.75,b.d*.75);makeHouse(group,b,materials,false,st.world.genre);}
       const beyond=Math.abs(c.i*W.SIZE+W.SIZE/2)>W.HALF+W.SIZE/2||Math.abs(c.j*W.SIZE+W.SIZE/2)>W.HALF+W.SIZE/2;
       const extended=(expedition||beyond&&!L.wet)&&st.world.genre==='apocalypse'?window.WorldMapScenery.generate(expedition?st.world.mapJourney.map:0,c.i,c.j,expedition?st.world.mapJourney.seed:st.world.seed+st.world.zone):null;
       const trees=extended?extended.trees:W.trees(L,c.i,c.j,st.world.seed+st.world.zone);
       if(extended){
         for(const b of extended.buildings){
           if(window.WorldExpeditionInterior?.current(st)?.building.id===b.id)continue;
           const g=new T.Group();g.position.y=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,b.x,b.z):S.height(L,b.x,b.z)+Math.min(1,(Math.max(Math.abs(b.x),Math.abs(b.z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,b.x,b.z);
           const profile=window.WorldMapScenery.architecture(b);
           // Individual solid building groups remain collision-authoritative.
           // Render-only cutaways use the actual footprint and elevation.
           g.userData.nfBuildingFootprint={x:b.x,z:b.z,w:b.w,d:b.d,y:g.position.y,h:b.h+(profile?.form==='flat'?.55:1.2)};
           (group.userData.nfOccluders??=[]).push(g);
           if(profile&&(profile.map!==0||b.landmark)){makeRegionalFacility(g,b,materials,profile);group.add(g);continue;}
           if(profile){
             const key=profile.map+':'+profile.variant+':'+profile.palette;
             const cache=materials.nfRuralBuildings??=new Map();
             let m=cache.get(key);
             if(!m){
               const wall=materials.wall.clone(),roof=materials.roof.clone();
               wall.color.setHex(profile.wall).multiplyScalar(.90+profile.palette*.05);roof.color.setHex(profile.roof).multiplyScalar(.92+profile.fin*.05);
               wall.roughness=.94;roof.roughness=.91;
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

               if(profile.map===1)wall.map=materials.nfRuralSurfaceTextures.stone;
               else if(profile.variant===1&&materials.nfSurfaceArt?.plaster)wall.map=materials.nfSurfaceArt.plaster;
               else wall.map=materials.nfRuralSurfaceTextures.siding;
               if(wall.map){wall.bumpMap=wall.map;wall.bumpScale=.025;}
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
             const front=z+d/2;
 const concrete=materials.nfPorchConcrete??=new T.MeshStandardMaterial({color:0x969285,roughness:1});
 box(g,concrete,x,.045,front+.24,1.15,.09,.48);
 box(g,materials.stone,x,.025,front+.59,1.02,.05,.23);
 box(g,materials.dark,x,.99,front+.075,.91,1.85,.065);swingDoor(g,b.id,x,front+.13,.83,1.78,materials.timber);box(g,materials.trim,x,1.99,front+.06,1.00,.095,.10);
 for(const side of [-1,1]){
   box(g,materials.trim,x+side*.49,.99,front+.055,.075,1.98,.10);
   const xx=x+side*(w/2-.16);
   box(g,materials.metal,xx,h*.48,front+.035,.075,h*.96,.065);
 }
 if(profile.variant===1){
   box(g,materials.dark,x-w*.28,h-.37,front+.035,.42,.22,.04);
   for(let k=0;k<4;k++)box(g,materials.trim,x-w*.28,h-.45+k*.055,front+.06,.37,.018,.025);
 }
 g.userData.nfArchitecture=key;
           }else makeHouse(g,b,materials,false,st.world.genre);
           group.add(g);
         }
         group.userData.nfExtendedSites=extended.buildings.length;
       }
       // Outer tree clusters use shared primitives and are instanced together per tile.
       if(expedition){
 const id=st.world.mapJourney.map,seed=st.world.mapJourney.seed,art=window.WorldMapScenery;
 const originX=c.i*W.SIZE,originZ=c.j*W.SIZE;
 const pieces=art.generate(id,c.i,c.j,seed);
 const free=(x,z)=>art.road(x,z,id,seed)>3.5&&!pieces.buildings.some(b=>Math.abs(x-b.x)<b.w/2+1&&Math.abs(z-b.z)<b.d/2+1)&&!pieces.trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<1.2);
 const height=(x,z)=>art.surface(id,seed,x,z);
 if(id===0&&pieces.theme==='farm'){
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
   const stone=materials.nfNorthernStone??=new T.MeshStandardMaterial({color:0xb88c60,roughness:1});
   for(let k=0;k<18;k++){
     const u=W.hash(c.i*29+k,c.j,seed+761),v=W.hash(c.i,c.j*31+k,seed+765),x=originX+1+u*22,z=originZ+1+v*22;
     if(!free(x,z))continue;
     const r=.17+u*.29;
     shape(group,sphereGeo,stone,x,height(x,z)+.04,z,r,.12+v*.09,r*.75,u*6.28);
   }
 }
}
if(expedition){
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

}
if(expedition)dressExpeditionDetails(group,st.world.mapJourney.map,c.i,c.j,st.world.mapJourney.seed);
const leafCards=[];
       for(const [x,z,h,y] of trees){
         const base=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,x,z):S.sample(L,x,z)+(extended?Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-W.HALF)/12)*window.WorldScenery.distantElevation(L,x,z):0),fir=['forest','grove','snow','ridge'].includes(L.theme)&&Math.sin(y*7)>-.25;
         const tone=Math.sin(y*13+x*.47)>0?materials.leafLight:materials.leafDark;
         if(expedition){
           if(st.world.mapJourney.map===1){
             const cactus=materials.nfCactus??=new T.MeshStandardMaterial({color:0x61784b,roughness:1});
             const spine=materials.nfCactusSpine??=new T.MeshStandardMaterial({color:0xa1a875,roughness:1});
             const body=cylinder(group,cactus,x,base+h*.48,z,.16,h*.96,.16);body.rotation.y=y;
             shape(group,sphereGeo,cactus,x,base+h*.98,z,.16,.13,.16);
             for(const side of [-1,1]){const dx=Math.cos(y)*side*.35,dz=Math.sin(y)*side*.35,sy=base+h*(side>0?.49:.61);beam(group,cactus,[x,sy,z],[x+dx,sy,z+dz],.095);cylinder(group,cactus,x+dx,sy+h*.095,z+dz,.10,h*.19,.10);shape(group,sphereGeo,spine,x+dx,sy+h*.19,z+dz,.10,.07,.10);}
             continue;
           }
           const conifer=extended?.theme==='grove';
           const q=window.WorldScenery.treeShape(h,y,conifer);
           cylinder(group,materials.timber,x,base+h*.43,z,.12+h*.012,h*.86,.12+h*.012);
           for(const k of q.leaves)for(let j=0;j<(near?3:2);j++)leafCards.push({x:x+k.x,y:base+k.y,z:z+k.z,w:k.w,h:k.height,angle:k.angle+j*Math.PI/2,tilt:j===2?Math.PI/3:0});
           continue;
         }

         cylinder(group,materials.timber,x,base+h*.43,z,.12+h*.012,h*.86,.12+h*.012);
         const levels=fir?5:4;
         for(let k=0;k<levels;k++){
           const a=y+k*2.399963,scale=fir?1-k*.13:1-k*.07;
           shape(group,leafGeo,k%3===1?materials.leafLight:tone,x+Math.sin(a)*h*(fir?.045:.16),base+h*(.48+k*.10),z+Math.cos(a)*h*(fir?.045:.16),h*.33*scale,h*.24,h*.31*scale,a);
         }
         if(near&&!fir)for(let k=0;k<3;k++){const a=y+k*2.094;shape(group,leafGeo,tone,x+Math.sin(a)*h*.22,base+h*.72,z+Math.cos(a)*h*.22,h*.18,h*.19,h*.20,a);}
       }
       group.userData.nfOuterTrees=trees.length;
       const cover=expedition?window.WorldMapScenery.cover(st.world.mapJourney.map,c.i,c.j,st.world.mapJourney.seed):W.groundCover(L,c.i,c.j,st.world.seed+st.world.zone);
       for(const q of cover){
         const y=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,q.x,q.z):S.sample(L,q.x,q.z),m=q.shade===0?materials.grass:q.shade===1?materials.leafDark:materials.leafLight;
         if(q.kind==='stone')shape(group,sphereGeo,materials.stone,q.x,y+q.height*.25,q.z,q.width,q.height*.5,q.width*.72,q.rotation);
         else if(q.kind==='brush')for(let k=0;k<3;k++){const a=q.rotation+k*2.094;shape(group,leafGeo,m,q.x+Math.cos(a)*q.width*.18,y+q.height*.45,q.z+Math.sin(a)*q.width*.18,q.width*.65,q.height,q.width*.65,a);}
         else{
           const blades=near?3:2;
           for(let k=0;k<blades;k++){const a=q.rotation+k*2.399963;shape(group,leafGeo,m,q.x+Math.cos(a)*q.width*.12,y+q.height*.40,q.z+Math.sin(a)*q.width*.12,q.width*.26,q.height*(.75+k*.14),q.width*.36,a);}
         }
       }
       group.userData.nfGroundCover=cover.length;batchStatic(group);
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

     }
     world.add(group);cells.set(c.key,group);
   }
   status.streamedChunks=cells.size;status.chunkTarget=plan.length;status.chunkDistance=distance;status.chunkKeys=[...cells.keys()];
   status.remoteTrees=[...cells.values()].reduce((n,q)=>n+(q.userData.nfOuterTrees||0),0);status.remoteGroundCover=[...cells.values()].reduce((n,q)=>n+(q.userData.nfGroundCover||0),0);status.extendedSites=[...cells.values()].reduce((n,q)=>n+(q.userData.nfExtendedSites||0),0);status.expeditionBiome=expedition?window.WorldMapScenery.biome(st.world.mapJourney.map):null;status.roadsideDebris=[...cells.values()].reduce((n,q)=>n+(q.userData.nfRoadsideDebris||0),0);status.streetFurniture=[...cells.values()].reduce((n,q)=>n+(q.userData.nfStreetFurniture||0),0);status.junctionPaint=[...cells.values()].reduce((n,q)=>n+(q.userData.nfJunctionPaint||0),0);status.abandonedVehicles=[...cells.values()].reduce((n,q)=>n+(q.userData.nfWrecks||0),0);status.wildernessRoadPaint=[...cells.values()].reduce((n,q)=>n+(q.userData.nfRoadPaint||0),0);status.expeditionTerrain=expedition?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,st.x,st.z):null;
   status.chunkBuilds=(status.chunkBuilds||0)+diff.add.length;status.chunkRetired=(status.chunkRetired||0)+diff.remove.length;
 }
 function nfWeatheredSurfaces(){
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
 for(const [m,t,scale] of [[materials.roof,roof,.036],[materials.road,road,.012],[materials.roadEW,road,.012]]){
  if(m?.isMeshStandardMaterial){m.bumpMap=t;m.bumpScale=scale;m.roughness=.94;m.needsUpdate=true;}
 }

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
function updateWeatherArt(st,open,n,preset,load){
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
function swingDoor(parent,id,x,z,width,height,m,local=false){
 const hinge=new T.Group();hinge.position.set(x-width/2,0,z);hinge.userData.nfDoor=id;parent.add(hinge);box(hinge,m,width/2,height/2,0,width,height,.09);box(hinge,m,width*.86,height*.46,.07,.055,.12,.08);return hinge;
}
function makeRegionalFacility(g,b,materials,profile){
 const {x,z,w,d,h}=b,front=z+d/2,back=z-d/2,map=profile.map;
 const palette=materials.nfRegionalFacadeMats??=new Map(),kind=b.kind;
 const colors={hospital:0xd4d7cd,military:0x72795e,mail:0x96a7ae,mall:0xb7ae9c,gas:0xc4b5a1,fire:0x98665b,industrial:0x8f9690,store:0xc1ae96};
 const ruralColors={hospital:0x9c937a,mail:0x916d52,store:0xa58d67,gas:0x746c5a};
 const desertColors={hospital:0xd09562,mail:0xc38650,gas:0xb9824f,military:0x98805a};
 const col=b.landmark?(map===0?ruralColors[kind]:map===1?desertColors[kind]:colors[kind])||profile.wall:profile.wall;
 const cacheKey=[map,col,profile.palette].join(':');
 let wall=palette.get(cacheKey);
 if(!wall){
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
 }
 const roof=regionalRoofMaterial(map,profile.variant);
 const band=materials.nfFacilityBand??=new T.MeshStandardMaterial({color:0xbcc0b4,roughness:1});
 const cement=materials.nfFacilityCement??=new T.MeshStandardMaterial({color:0x9b9c91,roughness:1});
 const dark=materials.dark,glass=materials.glass,trim=materials.trim;
 box(g,cement,x,.10,z,w+.10,.20,d+.10);
 box(g,wall,x,h/2+.20,z,w,h,d);
 if(map===0&&kind!=='gas'){
  // Country facilities retain a pitched timber or metal roof, unlike city blocks.
  const rf=new T.Mesh(roofGeometry(w+.42,d+.42,kind==='store'?1.25:.84),materials.roof);
  rf.position.set(x,h+.20,z);rf.castShadow=rf.receiveShadow=true;g.add(rf);
  if(kind==='mail')box(g,materials.timber,x-w*.28,h+.66,z-d*.20,.26,.92,.28);
 }else if(map===1){
  const shade=regionalRoofMaterial(map,profile.variant);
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
 swingDoor(g,b.id,x,front+.080,doorW-.10,1.83,kind==='military'?materials.metal:glass);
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
 if(b.landmark&&map===2){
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
  const signs=materials.nfFacilitySigns??=new Map();let mat=signs.get(b.id);
  if(!mat){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#17282d';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#dbdacb';ctx.lineWidth=5;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#f3f0db';ctx.font='bold 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';const label=kind==='military'?'GOVERNMENT FACILITY':kind==='hospital'?'MEDICAL CENTER':kind==='mall'?'SHOPPING MALL':kind==='mail'?'MAIL CENTER':kind==='gas'?'FUEL & SUPPLIES':kind==='fire'?'FIRE & RESCUE':kind==='industrial'?'DISTRIBUTION DEPOT':'SUPPLY STORE';ctx.fillText(label,256,64,485);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});signs.set(b.id,mat);}
  const ww=Math.min(w*.80,5.3),sign=new T.Mesh(new T.PlaneGeometry(ww,ww*.25),mat);
  sign.position.set(x,Math.min(h-.35,3.15),front+.16);g.add(sign);
 }
 batchStatic(g);g.userData.nfArchitecture=map+':'+profile.variant;g.userData.nfFacility=kind;g.userData.nfLandmark=!!b.landmark;
}
const fadedRegional=new WeakMap();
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
// The room is a true 3D model built at the actual facility footprint.
function makeExpeditionInterior(st,p){
 const b=p.building,c=p.style,security=window.WorldOverhaul?.place(st)?.p,local=new T.Group();local.position.set(b.x,p.ground,b.z);world.add(local);
 const mats=materials.nfRoomPalette??=new Map();
 function mat(color,metal=0){const key=color+':'+metal;let m=mats.get(key);if(!m){m=new T.MeshStandardMaterial({color,roughness:metal?.56:.93,metalness:metal});mats.set(key,m);}return m;}
 const floor=mat(c.base),wall=mat(c.wall),accent=mat(c.accent),edge=mat(0x615c51),metal=mat(0x8b9897,.22),ivory=mat(0xd1cfc0),black=mat(0x343b37),wood=mat(0x897258),darkwood=mat(0x615440),paper=mat(0xbaaa8f),soft=mat(0x869a8f),red=mat(0xa2584e),green=mat(0x738d6b);
 let nfPropGroup=null;const B=(m,x,y,z,w,h,d)=>box(nfPropGroup||local,m,x,y,z,w,h,d);
 // The dark foundation is visible beyond the cutaway; no scenery from the town leaks through.
 B(mat(0x4a5049),0,-p.foundation/2,0,b.w+.30,p.foundation,b.d+.30);
 B(edge,0,-.10,0,b.w+.30,.20,b.d+.30);
 B(floor,0,-.012,0,b.w,.055,b.d);
 const tex=materials.nfRoomFloorMaps??=new Map(),floorKey=c.floor+':'+p.variant;
 let texture=tex.get(floorKey);
 if(!texture){
  const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
  const rand=seeded((p.variant+1)*17213);
  g.fillStyle=c.floor==='wood'?'#c3b090':c.floor==='concrete'?'#d6d5c8':'#ddd9cf';g.fillRect(0,0,128,128);
  if(c.floor==='wood'){
   for(let k=0;k<8;k++){g.fillStyle=k%2?'#c8b696':'#b6a587';g.fillRect(k*16,0,16,128);g.fillStyle='#827963';g.fillRect(k*16,0,1,128);g.fillRect(k*16,k%2?61:105,16,1);}
   for(let k=0;k<140;k++){g.fillStyle='rgba(90,68,47,.15)';g.fillRect(rand()*128,rand()*128,.7,3+rand()*15);}
  }else if(c.floor==='tile'){
   for(let j=0;j<4;j++)for(let k=0;k<4;k++){g.fillStyle=(k+j+p.variant)%2?'#c9c9be':'#dddcd0';g.fillRect(k*32,j*32,32,32);g.strokeStyle='#969991';g.strokeRect(k*32+.5,j*32+.5,31,31);}
  }else for(let k=0;k<1200;k++){g.fillStyle=k%2?'rgba(104,107,99,.12)':'rgba(244,244,228,.17)';g.fillRect(rand()*128,rand()*128,1+rand()*2,1+rand()*2);}
  texture=new T.CanvasTexture(cv);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace;texture.repeat.set(3,3);tex.set(floorKey,texture);
 }
 const fkey='floor:'+floorKey+':'+c.base;let fm=mats.get(fkey);
 if(!fm){fm=new T.MeshStandardMaterial({map:texture,color:c.base,roughness:.96});mats.set(fkey,fm);}
 const plane=new T.Mesh(new T.PlaneGeometry(b.w-.12,b.d-.12),fm);plane.rotation.x=-Math.PI/2;plane.position.y=.021;plane.receiveShadow=true;local.add(plane);
 // A cutaway shell: rear walls show fixtures and doors, front walls remain below eye height.
 const wh=1.9,low=.32,bw=b.w/2,bd=b.d/2;
 B(wall,0,wh/2,-bd,b.w+.16,wh,.16);B(wall,-bw,wh/2,0,.16,wh,b.d);
 B(wall,bw,low/2,0,.16,low,b.d);
 for(const side of [-1,1]){const len=(b.w-1.15)/2;B(wall,side*(.575+len/2),low/2,bd,len,low,.16);}
 B(edge,0,.11,-bd+.10,b.w,.22,.065);B(edge,-bw+.10,.11,0,.065,.22,b.d);
 B(accent,0,.87,-bd+.09,b.w-.30,.17,.055);B(accent,-bw+.09,.87,0,.055,.17,b.d-.26);
 // Entry threshold and small, open jambs show the usable doorway rather than an on-screen marker.
 B(metal,0,.035,bd-.06,1.12,.055,.31);if(p.floor===0)swingDoor(local,b.id,0,bd-.04,1.04,.88,security?.door==='metal'?metal:darkwood,true);
 for(const side of [-1,1])B(darkwood,side*.61,.39,bd,.12,.78,.17);
 const panes=Math.max(1,Math.floor(b.w/3.5)),structure=security&&window.WorldOverhaul?.structure(security,b);
 for(let k=0;k<panes;k++){const x=-bw+b.w*(k+.5)/panes;B(darkwood,x,1.36,-bd+.09,1.04,.8,.075);const windowState=structure?.windows[k]||{condition:security?.window??100,boarded:security?.boarded};if(windowState.condition>0)B(mat(windowState.condition<50?0x485858:0x758c8e),x,1.36,-bd+.14,.88,.62,.045);if(windowState.boarded&&windowState.condition>0)for(let a=0;a<3;a++)B(wood,x,1.10+a*.24,-bd+.23,1.12,.17,.09);if(security?.curtains)B(soft,x,1.38,-bd+.24,1.04,.82,.07);B(ivory,x,1.36,-bd+.166,.035,.62,.025);B(ivory,x,1.36,-bd+.166,.88,.035,.025);}
 if(structure)for(const side of ['north','east','south','west']){const damage=100-structure.walls[side];if(damage<=0)continue;const east=side==='east',west=side==='west',sidewall=east||west,x=sidewall?(east?bw:-bw):0,z=sidewall?0:side==='north'?-bd:bd;for(let i=0;i<Math.min(8,Math.ceil(damage/13));i++)B(mat(0x625d54),x+(sidewall?0:(i-3)*.21),.20+(i%3)*.12,z+(sidewall?(i-3)*.21:0),sidewall?.19:.16,.10,sidewall?.16:.19);}
 // The same prop footprints are authoritative collision, interaction and visual positions.
 const stackColors=[paper,accent,ivory,green,wood];
 const lootApi=window.WorldExpeditionContent;
 function actualLoot(q,x,z,w,d){
  const c=p.containers.find(c=>c.propId===q.id),items=c&&lootApi?.surfaceLoot(st,p,c)||[];if(!items.length)return;
  const g=new T.Group();g.userData.nfLoot={id:c.id,items:items.map(a=>a.id)};nfPropGroup.add(g);
  const B=(m,x,y,z,w,h,d)=>box(g,m,x,y,z,w,h,d);
  const shelf=['shelf','sorting','toolrack','display'].includes(q.type),base=shelf?.23:q.type==='bench'?.54:q.type==='medicalcart'?1.00:.90;
  for(const [i,item] of items.slice(0,8).entries()){
   const id=item.id,row=shelf?Math.floor(i/3):0,col=i%3,xx=x+(col-1)*Math.min(.25,w*.25),zz=z+((i%3)-1)*Math.min(.28,d*.25),y=base+row*.40,details=window.Catalog.items[id];
   const color=mat((id==='water'||id==='milk')?0xa0c8d2:/medkit|bandage|medical/.test(id)?0xe1dbcc:/beans|tuna|peaches|ration|food|meat|bread|carrot|potato|corn|cabbage|egg|apple/.test(id)?0xbeb074:details?.type==='Weapon'?0x414940:details?.type==='Equipment'?0x69808b:0xb19b79);
   if(id==='water'||id==='rawWater'||id==='milk'){cylinder(g,color,xx,y+.10,zz,.058,.20,.058);cylinder(g,ivory,xx,y+.217,zz,.033,.033,.033);}
   else if(/canned|Beans|Tuna|Peaches/i.test(id)){cylinder(g,color,xx,y+.075,zz,.075,.15,.075);cylinder(g,metal,xx,y+.158,zz,.076,.015,.076);}
   else if(id==='medkit'){B(ivory,xx,y+.075,zz,.23,.15,.16);B(red,xx,y+.156,zz,.11,.012,.031);B(red,xx,y+.156,zz,.031,.012,.11);}
   else if(id==='bandage'){B(ivory,xx,y+.042,zz,.16,.084,.10);B(paper,xx,y+.087,zz,.035,.010,.10);}
   else if(details?.type==='Weapon'){B(darkwood,xx,y+.045,zz,.25,.09,.08);B(black,xx+.19,y+.072,zz,.23,.044,.042);}
   else if(details?.type==='Equipment'){B(color,xx,y+.055,zz,.22,.11,.16);B(darkwood,xx,y+.116,zz,.16,.014,.03);}
   else if(/journal|manual|book|magazine|map/i.test(id)){B(color,xx,y+.026,zz,.18,.052,.23);B(ivory,xx+.008,y+.02,zz+.008,.16,.025,.21);}
   else {B(color,xx,y+.055,zz,.14,.11,.16);B(ivory,xx,y+.115,zz,.11,.014,.09);}
  }
 }

 for(let i=0;i<p.props.length;i++){
  const q=p.props[i],x=q.x-b.x,z=q.z-b.z,w=q.w,d=q.d,S=q.side,front=x-S*w*.5;nfPropGroup=new T.Group();nfPropGroup.userData.nfInteriorProp={x:q.x,z:q.z};local.add(nfPropGroup);
  if(['bed','bunk'].includes(q.type)){
   const h=q.type==='bunk'?1.18:.53;
   for(const side of [-1,1])for(const end of [-1,1])B(metal,x+side*w*.4,h*.5,z+end*d*.4,.08,h,.08);
   B(metal,x,h-.13,z,w,.13,d);B(ivory,x,h,z,w*.94,.16,d*.93);B(soft,x,h+.095,z+d*.12,w*.9,.04,d*.65);B(ivory,x,h+.16,z-d*.36,w*.59,.12,d*.22);
   if(q.type==='bunk'){B(metal,x,.37,z,w,.15,d);B(soft,x,.49,z,w*.92,.15,d*.9);for(let j=0;j<4;j++)B(metal,front,.24+j*.24,z+d*.39,.06,.05,d*.22);}
  }else if(['medcabinet','armory','locker','fridge','closet','cupboard'].includes(q.type)){
   const tall=q.type==='cupboard'?.95:q.type==='medcabinet'?1.34:1.55;
   const body=q.type==='armory'||q.type==='locker'?accent:q.type==='cupboard'||q.type==='closet'?wood:ivory;
   B(body,x,tall/2,z,w,tall,d);
   const doors=Math.max(1,Math.round(d/.62));for(let j=0;j<doors;j++){
    const zz=z-d/2+(j+.5)*d/doors;
    B(q.type==='fridge'?mat(0x758985):body,front-S*.016,tall*.54,zz,.035,tall*.73,d/doors-.055);
    B(black,front-S*.065,tall*.56,zz+d/doors*.31,.055,.16,.045);
    if(q.type==='fridge'){
     // Shelf dividers and stocked packages are visible in the glazed door inset.
     for(let k=0;k<3;k++){B(ivory,front-S*.042,tall*.27+k*.23,zz,.024,.028,d/doors*.76);for(let a=0;a<3;a++)B(stackColors[(i+j+k+a)%stackColors.length],front-S*.045,tall*.325+k*.23,zz+(a-1)*d/doors*.22,.025,.075,d/doors*.14);}
    }
    if(q.type==='armory'||q.type==='locker')for(let k=0;k<3;k++)B(black,front-S*.038,tall*.82-k*.07,zz,.024,.025,d/doors*.45);
    if(q.type==='medcabinet'){B(red,front-S*.041,tall*.81,zz,.024,.23,.055);B(red,front-S*.041,tall*.81,zz,.024,.055,.23);}
   }
   B(metal,x,.07,z,w*.84,.14,d*.85);
  }else if(['shelf','sorting','toolrack','clothes','display'].includes(q.type)){
   const h=q.type==='display'?.83:1.52,levels=q.type==='clothes'?2:3;
   for(const s of [-1,1])for(const t of [-1,1])B(metal,x+s*w*.44,h/2,z+t*d*.45,.065,h,.065);
   for(let k=0;k<levels;k++){
    const y=.17+k*(h-.22)/levels;B(q.type==='sorting'?wood:metal,x,y,z,w,.075,d);
    const n=Math.max(2,Math.floor(d/.3));
    for(let j=0;j<n;j++){
     const zz=z-d*.42+(j+.5)*d*.84/n,col=stackColors[(i+j+k+p.variant)%stackColors.length],height=.13+((i+2*j+k+p.variant)%4)*.045;
     if(q.type==='clothes'){
      B(metal,x,y+.57,zz,.09,.045,.10);B(col,x,y+.31,zz,w*.49,.38,.09);
      for(const arm of [-1,1])B(col,x+arm*w*.30,y+.37,zz,w*.17,.21,.09);
      continue;
     }
     if(q.type==='toolrack'&&k>0){B(metal,x-S*w*.22,y+.16,zz,.065,.24,.06);B(wood,x-S*w*.22,y+.06,zz,.08,.10,.08);continue;}
     // Open shelves are stocked only with actual recoverable supplies.
    }
   }
   B(metal,x,h,z,w,.06,d);
  }else if(['crate','parcel','pallet'].includes(q.type)){
   B(darkwood,x,.06,z,w,.12,d);
   for(let k=0;k<Math.max(2,Math.round(d/.47));k++){
    const n=Math.max(2,Math.round(d/.47)),zz=z-d*.42+(k+.5)*d*.84/n,hh=.35+((i+k+p.variant)%3)*.15;
    B(q.type==='parcel'?paper:wood,x,hh/2+.13,zz,w*.84,hh,d*.75/n);
    B(q.type==='parcel'?ivory:darkwood,x,hh+.14,zz,w*.22,.035,d*.75/n);
    B(darkwood,x-S*w*.43,hh*.67,zz,.035,.04,d*.37/n);
   }
  }else if(['sofa','bench'].includes(q.type)){
   const cush=q.type==='sofa'?soft:wood;B(darkwood,x,.19,z,w*.86,.36,d*.94);B(cush,x,.43,z,w*.92,.17,d*.94);B(cush,x+S*w*.38,.72,z,w*.22,.54,d);
   for(const side of [-1,1])B(cush,x,.56,z+side*d*.44,w*.87,.28,.14);
   if(q.type==='sofa'){for(const end of [-1,1])B(accent,x+S*w*.16,.56,z+end*d*.24,w*.34,.12,d*.25);}
   if(q.type==='bench'&&b.kind==='hospital'){B(paper,x,.59,z-d*.20,w*.34,.14,d*.23);B(darkwood,x,.68,z-d*.20,w*.17,.045,d*.13);}
  }else{
   // Counter / desk / sink / workbench with tabletop, cupboard doors, tools or registers.
   B(q.type==='medicalcart'?metal:wood,x,.39,z,w*.87,.78,d*.9);B(ivory,x,.83,z,w,.10,d);
   const n=Math.max(1,Math.round(d/.68));
   for(let j=0;j<n;j++){const zz=z-d/2+(j+.5)*d/n;B(q.type==='medicalcart'?metal:darkwood,front,.40,zz,.035,.61,d/n-.06);B(metal,front-S*.035,.59,zz,.04,.05,d/n*.32);}
   if(['reception','counter'].includes(q.type)){B(black,x,.94,z-d*.28,w*.45,.16,.35);B(metal,x,1.11,z-d*.31,w*.37,.22,.14);B(paper,x,.91,z+d*.27,w*.42,.025,.24);}
   else if(q.type==='medicalcart'){
    for(const sx of [-1,1])for(const sz of [-1,1])B(black,x+sx*w*.34,.05,z+sz*d*.35,.12,.10,.12);
    B(metal,x,.93,z,w*.88,.06,d*.88);
    B(ivory,x,.99,z-d*.25,w*.48,.12,d*.28);B(red,x,.99,z+d*.17,w*.36,.12,d*.22);
    for(const end of [-1,1])B(metal,x,.99,z+end*d*.45,w*.85,.09,.035);
   }
   else if(q.type==='stove'){B(metal,x,.89,z,w*.92,.06,d*.95);for(const side of [-1,1])for(const end of [-1,1])B(black,x+side*w*.23,.935,z+end*d*.22,w*.32,.03,d*.28);B(black,front,.52,z,.03,.35,d*.58);B(metal,front,.72,z,.05,.04,d*.42);}else if(q.type==='sink'){B(metal,x,.89,z,w*.68,.045,d*.51);B(black,x,.918,z,w*.50,.018,d*.37);B(metal,x+S*w*.30,1.04,z,.065,.25,.065);}
   else{B(red,x,.94,z-d*.21,w*.45,.13,d*.21);B(metal,x,.90,z+d*.29,w*.36,.05,.18);}
  }
  actualLoot(q,x,z,w,d);
 }
 nfPropGroup=null;
 if(p.floors?.length>1){const sz=p.stairs.z-b.z,run=Math.min(1.95,b.d-2.3),up=p.floors.includes(p.floor+1),n=12;for(let i=0;i<n;i++){const y=(i+1)*2.7/n*(up?1:-1),z=sz+(i+.5)*run/n;B(darkwood,0,y-.045,z,.95,.09,run/n+.014);if(i%3===0)for(const side of [-1,1])B(metal,side*.48,y+.38,z,.055,.76,.055);}for(const side of [-1,1]){const rail=new T.Mesh(boxGeo,metal);rail.position.set(side*.48,(up?1:-1)*1.35+.76,sz+run*.5);rail.scale.set(.06,.06,Math.hypot(run,2.7));rail.rotation.x=Math.atan2(up?-2.7:2.7,run);rail.userData.shared=true;local.add(rail);}}
 for(const q of p.partitions||[]){const x=q.x-b.x,z=q.z-b.z;B(wall,x,.48,z,q.w,.96,q.d);B(edge,x,.98,z,q.w+.03,.04,q.d+.035);B(accent,x,.105,z,q.w+.02,.10,q.d+.025);}
 // Stripes, signage colors, and rugs are attached to the surface, not extra obstacles.
 if(c.floor==='wood'){B(accent,0,.045,0,Math.min(1.1,b.w*.25),.02,Math.min(2.1,b.d*.42));B(ivory,0,.055,-.96,Math.min(1.05,b.w*.23),.008,.035);}
 if(b.kind==='hospital'||b.kind==='military'||b.kind==='industrial'){for(const side of [-1,1])B(accent,side*.58,.043,0,.07,.012,b.d*.72);}
 local.userData.nfRoomFurniture=p.props.length;world.userData.nfInteriorTrim=p.props.length;
 world.userData.nfInteriorId=b.id;world.userData.nfCabinet=true;
 batchStatic(local);
 // One subtle ground cue only for the reachable, unsearched object.
 const ring=new T.Mesh(ringGeo,materials.nfRoomSearchRing??=new T.MeshBasicMaterial({color:0xf1d497,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.visible=false;ring.userData.shared=true;local.add(ring);world.userData.nfRoomSearchRing=ring;
 status.expeditionInterior={id:b.id,name:b.name,kind:b.kind,floor:p.floor,furniture:p.props.length,style:c.floor,searchables:p.containers.length,partitions:p.partitions?.length||0};
 status.occludedBuildings=0;
}

function syncBlood(st,L,open){
 if(!world||!window.WorldOverhaul||st.world.genre!=='apocalypse')return;
 const list=window.WorldOverhaul.stains(st),signature=list.length+':'+(list.at(-1)?.x||0)+':'+(list.at(-1)?.z||0)+':'+(list.at(-1)?.angle||0);
 if(world.userData.nfBloodSignature===signature)return;world.userData.nfBloodSignature=signature;
 let group=world.children.find(o=>o.userData.nfBlood);if(!group){group=new T.Group();group.userData.nfBlood=true;world.add(group);}group.clear();
 const m=materials.nfBlood??=new T.MeshBasicMaterial({color:0x541c1b,transparent:true,opacity:.67,depthWrite:false});
 const geo=materials.nfBloodGeometry??=new T.CircleGeometry(1,9);
 for(const q of list){const h=window.WorldExpeditionInterior?.active(st)?window.WorldExpeditionInterior.current(st).ground:window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,q.x,q.z):window.WorldTerrain.surface(st,L,open,q.x,q.z);const mesh=new T.Mesh(geo,m);mesh.userData.shared=true;mesh.position.set(q.x,h+.049,q.z);mesh.rotation.set(-Math.PI/2,0,q.angle);mesh.scale.set(q.size,q.size*.68,1);group.add(mesh);}
}
function updateRoomSearch(st,facing){
 if(world&&window.WorldOverhaul&&status.expeditionInterior){world.traverse(o=>{const q=o.userData.nfInteriorProp;if(q)o.visible=window.WorldOverhaul.propVisible(st,q.x,q.z,facing);const loot=o.userData.nfLoot;if(loot)o.visible=!window.WorldExpeditionContent.searched(st,loot.id);});}
 const marker=world?.userData.nfRoomSearchRing;if(!marker||!status.expeditionInterior)return;
 const I=window.WorldExpeditionInterior,A=window.WorldExpeditionContent,p=I?.current(st),c=p?I.nearContainer(st):null;
 marker.visible=!!c&&!A?.searched(st,c.id);
 if(c&&p)marker.position.set(c.access.x-p.building.x,.066,c.access.z-p.building.z);
 status.expeditionInterior.searchTarget=c?.id||null;const visibleLoot=[];world.traverseVisible(o=>{if(o.userData.nfLoot)visibleLoot.push(...o.userData.nfLoot.items);});status.expeditionInterior.visibleLoot=visibleLoot;
 status.expeditionInterior.remaining=p&&A?A.progress(st,p).remaining:0;
}
function dressExpeditionDetails(group,map,i,j,seed){
 const art=window.WorldMapScenery,items=art.details(map,i,j,seed),paint=art.junctionPaint(map,i,j,seed),m=materials.nfStreetDetails??=new Map();
 const mat=(col,metal=0)=>{const k=col+':'+metal;let q=m.get(k);if(!q){q=new T.MeshStandardMaterial({color:col,roughness:metal?.62:.97,metalness:metal});m.set(k,q);}return q;};
 const steel=mat(0x767f77,.20),dark=mat(0x434b45),concrete=mat(0x9b9c91),wood=mat(0x836e52),olive=mat(0x6d765c),rust=mat(0x896249),hay=mat(0xb2a06f),tan=mat(0x947750),cream=mat(0xb8b9b0),blue=mat(0x5c7986);
 for(const q of items){
  const p=new T.Group();p.position.set(q.x,art.surface(map,seed,q.x,q.z),q.z);p.rotation.y=q.yaw;
  const w=q.yaw?q.d:q.w,d=q.yaw?q.w:q.d,B=(ma,x,y,z,a,b,c)=>box(p,ma,x,y,z,a,b,c);
  switch(q.kind){
   case 'streetlight':
    B(concrete,0,.08,0,.32,.16,.32);cylinder(p,steel,0,1.50,0,.065,2.84,.065);B(steel,.22,2.91,0,.48,.08,.09);B(dark,.47,2.88,0,.28,.13,.18);B(cream,.47,2.81,0,.23,.018,.13);break;
   case 'newsbox':
    B(blue,0,.48,0,.34,.87,.33);B(dark,0,.76,.178,.28,.20,.035);B(cream,0,.50,.180,.17,.10,.025);B(steel,0,.065,0,.34,.12,.33);break;
   case 'bollard':
    cylinder(p,steel,0,.45,0,.105,.9,.105);cylinder(p,cream,0,.72,0,.108,.10,.108);B(concrete,0,.045,0,.30,.09,.30);break;
   case 'dumpster':
    B(dark,0,.14,0,w*.82,.22,d*.87);B(olive,0,.48,0,w*.94,.61,d*.91);B(dark,0,.83,0,w,.12,d);for(const side of [-1,1]){B(steel,side*w*.36,.45,d*.465,.08,.49,.045);B(dark,side*w*.35,.10,-d*.34,.15,.19,.15);}B(steel,0,.56,d*.49,w*.64,.07,.04);break;
   case 'bench':
    for(const side of [-1,1]){B(steel,side*w*.37,.21,0,.09,.42,d*.87);B(steel,side*w*.37,.62,-d*.40,.07,.53,.065);}
    for(let k=0;k<3;k++){B(wood,0,.44,(k-1)*d*.31,w,.075,d*.27);B(wood,0,.58+k*.11,-d*.43,w,.075,.07);}break;
   case 'planter':
    B(concrete,0,.20,0,w,.4,d);B(dark,0,.41,0,w*.82,.035,d*.82);for(let k=0;k<5;k++){const a=k*2.4;shape(p,leafGeo,k%2?materials.leafDark:materials.leafLight,Math.cos(a)*w*.23,.50,Math.sin(a)*d*.23,.25,.21,.26,a);}break;
   case 'utilitybox':
    B(concrete,0,.075,0,w,.15,d);B(olive,0,.45,0,w*.88,.72,d*.84);B(steel,0,.79,0,w,.08,d);B(cream,0,.56,d*.44,w*.41,.16,.026);B(dark,w*.31,.43,d*.45,.045,.10,.025);break;
   case 'haybale':
    // Round bales with visible binding lines instead of identical cuboid scenery.
    {const b=cylinder(p,hay,0,w*.37,0,d*.48,w*.92,d*.48);b.rotation.z=Math.PI/2;
     for(const side of [-1,1]){const ring=cylinder(p,tan,side*w*.32,w*.37,0,d*.487,.055,d*.487);ring.rotation.z=Math.PI/2;}}
    break;
   case 'woodpile':
    for(let row=0;row<2;row++)for(let k=0;k<3-row;k++){const z=(k-(2-row)/2)*d*.26,log=cylinder(p,wood,0,.09+row*.16,z,d*.16,w*.91,d*.16);log.rotation.z=Math.PI/2;const end=cylinder(p,tan,w*.46,.09+row*.16,z,d*.145,.032,d*.145);end.rotation.z=Math.PI/2;}break;
   case 'stonewall':
    for(let row=0;row<2;row++)for(let k=0;k<3;k++)shape(p,boxGeo,k%2?concrete:steel,(k-1)*w*.30,.12+row*.22,0,w*.30,.22,d*.88,(row%2)*.06);break;
   case 'mailbox':
    B(wood,0,.41,0,.09,.82,.09);B(steel,0,.83,0,w*.88,.22,d*.92);B(dark,0,.94,0,w,.045,d);B(rust,w*.44,.90,0,.035,.22,.04);break;
   case 'boulder':
    shape(p,leafGeo,tan,0,.32,0,w*.55,.52,d*.56,.3);shape(p,sphereGeo,rust,w*.16,.22,-d*.20,w*.23,.27,d*.25,.1);break;
   case 'drywood':
    {const log=cylinder(p,wood,0,.11,0,d*.28,w*.96,d*.28);log.rotation.z=Math.PI/2;beam(p,wood,[-w*.17,.13,0],[w*.11,.42,d*.31],.055);}break;
   case 'watertank':
    cylinder(p,steel,0,.53,0,w*.47,1.06,d*.47);for(const yy of [.17,.83])cylinder(p,dark,0,yy,0,w*.478,.06,d*.478);B(steel,.12,1.08,0,.24,.09,.23);B(rust,0,.16,d*.47,.08,.13,.10);break;
  }
  p.updateMatrix();for(const o of [...p.children]){o.applyMatrix4(p.matrix);group.add(o);}
 }
 for(const q of paint){
  const y=art.surface(map,seed,q.x,q.z);
  box(group,mat(q.wear>.5?0xb9b6a9:0x898b80),q.x,y+.067,q.z,q.w,.009,q.d);
 }
 group.userData.nfStreetFurniture=items.length;group.userData.nfJunctionPaint=paint.length;
}
function regionalRoofMaterial(map,variant){
 const cache=materials.nfSurfaceRoof??=new Map(),key=map+':'+variant;
 if(cache.has(key))return cache.get(key);
 const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),rand=seeded(319+map*43+variant*23);
 g.fillStyle='#d5d1c8';g.fillRect(0,0,128,128);
 for(let k=0;k<2800;k++){g.fillStyle=k%2?'rgba(35,38,37,.14)':'rgba(255,255,255,.12)';g.fillRect(rand()*128,rand()*128,1+rand()*2,1+rand()*2);}
 for(let j=0;j<128;j+=32){g.strokeStyle='rgba(36,37,34,.36)';g.beginPath();g.moveTo(0,j+.5);g.lineTo(128,j+.5);g.stroke();for(let k=-16;k<128;k+=48){g.beginPath();g.moveTo(k+(j%64?16:0),j);g.lineTo(k+(j%64?16:0),j+32);g.stroke();}}
 for(let i=0;i<7;i++){const x=rand()*128,y=rand()*128,r=6+rand()*14,grad=g.createRadialGradient(x,y,1,x,y,r);grad.addColorStop(0,'rgba(54,61,52,.25)');grad.addColorStop(1,'rgba(54,61,52,0)');g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);}
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,3);tex.anisotropy=2;
 const pal=map===1?[0xb18c69,0xaa8061,0xb59b78]:[0x7e817a,0x686e70,0x79766b];
 const mat=new T.MeshStandardMaterial({color:pal[variant%3],map:tex,bumpMap:tex,bumpScale:.034,roughness:.96});cache.set(key,mat);return mat;
}

function resetWorld(state,L,open){status.remoteStructures=0;
 const regionalRoom=window.WorldExpeditionInterior?.current(state);
 status.expeditionInterior=null;
 if(regionalRoom&&window.WorldExpeditionInterior.valid(state)){
   nfWeatheredSurfaces();materials.soil.vertexColors=true;
   if(world)disposeScene(world);
   world=new T.Group();scene.add(world);
   makeExpeditionInterior(state,regionalRoom);streamWorld(state,L,open,true);return;
 }
nfWeatheredSurfaces();if(world)disposeScene(world);world=new T.Group();scene.add(world);materials.soil.vertexColors=true;materials.soil.color.set(L.theme==="snow"?0xe1e5df:["forest","grove","wetland"].includes(L.theme)?0x87986c:["industrial","wrecks","bunker","downtown"].includes(L.theme)?0xa5a5a0:0xc0b9a3);materials.soil.emissive.copy(materials.soil.color).multiplyScalar(.52);streamWorld(state,L,open,true);const roadMat=state.world.genre==='fantasy'?(materials.nfDirtNS??=mat(0xa8997c,texture('soil',3,23))):materials.road;box(world,roadMat,0,.015,0,["forest","grove","ridge"].includes(L.theme)?1.7:3.1,.02,96);box(world,state.world.genre==='fantasy'?(materials.nfDirtEW??=mat(0xa8997c,texture('soil',23,3))):materials.roadEW,0,.018,-4,96,.02,["forest","grove","ridge"].includes(L.theme)?1.7:3.25);if(state.world.genre!=='fantasy')for(let i=-18;i<18;i+=4)box(world,materials.gold,i,.033,-4,1.4,.003,.055);if(L.wet)box(world,materials.water,27.5,.034,0,41,.018,96);for(const b of L.buildings){if(b.remote&&open?.id!==b.id)continue;if(!open)contactShadow(world,materials,b.x,b.z,b.w*.68,b.d*.68);makeHouse(world,{...b,theme:L.theme},materials,open?.id===b.id,state.world.genre);}world.userData.nfRoofStyles=[...new Set(world.children.map(o=>o.userData.nfRoofStyle).filter(Boolean))];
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
const r=seeded((state.world.seed^(state.world.zone+1)*4171)>>>0);makeGrass(world,materials,r,L);const trees=[];for(let i=0;i<75;i++){const x=r()*40-20,z=r()*40-20;if(Math.abs(x)<2.4||Math.abs(z+4)<2.4||Math.hypot(x,z)<4||L.wet&&x>7||L.buildings.some(b=>Math.abs(x-b.x)<b.w/2+1.1&&Math.abs(z-b.z)<b.d/2+1.1))continue;if(trees.length<(L.trees||24)){trees.push([x,z,3.5+r()*3,r()*6.28]);}else shape(world,sphereGeo,materials.stone,x,.13,z,.14+r()*.28,.15+r()*.12,.25+r()*.19);}
 const treeGroup=new T.Group();world.add(treeGroup);treeGroup.userData.foliage=true;treeGroup.addEventListener('removed',()=>{for(const o of treeGroup.children)o.traverse(n=>{if(n.isInstancedMesh)n.dispose();});for(const q of treeGroup.userData.nfTreeResources||[])q.dispose();});const additionalTrees=window.WorldScenery.forestTrees(L,trees),regionalTrees=[...trees,...additionalTrees];world.userData.nfExtraTrees=additionalTrees.length;
 organicTrees(treeGroup,regionalTrees,L); if(!L.urban)for(let i=-18;i<18;i+=2){if(Math.abs(i)<3)continue;box(world,materials.timber,i,.45,-6.6,.11,.9,.11);box(world,materials.timber,i+.85,.62,-6.6,1.7,.08,.10);box(world,materials.timber,i+.85,.29,-6.6,1.7,.08,.10);}if(['camp','safehouse','station','tower','fort','ridge'].includes(L.theme))tower(world,materials,14,-13);if(['tower','station'].includes(L.theme)&&state.world.genre!=='fantasy')radio(world,materials,-13,12);if(L.theme==='farm'){for(let i=0;i<8;i++){box(world,materials.dark,-12+i*.54,.025,11,.36,.025,7);for(let j=0;j<9;j++)shape(world,coneGeo,materials.grass,-12+i*.54,.26,8+j*.65,.14,.5,.14)}}if(L.theme==='dam')for(let i=0;i<8;i++)box(world,materials.stone,7+i*1.4,1.4,-13,1.4,2.8,.8);if(L.theme==='ruins')for(let i=0;i<6;i++)box(world,materials.stone,-12+i*.8,.4+(i%3)*.25,10,.75,.8+(i%3)*.5,.6);for(const b of L.buildings){cylinder(world,materials.rust,b.x+b.w/2+.4,.39,b.z+.9,.29,.78,.29);box(world,materials.timber,b.x+b.w/2+.8,.23,b.z+1.55,.55,.46,.55);}if(state.world.genre==='apocalypse'&&['camp','wrecks','town','industrial'].includes(L.theme)){box(world,materials.rust,12,.68,-7,1.5,.85,2.9);box(world,materials.metal,12,1.20,-7.2,1.4,.54,1.6);for(const a of [-1,1])for(const b of [-1,1]){const wheel=cylinder(world,materials.dark,12+a*.78,.38,-7+b*.96,.38,.23,.38);wheel.rotation.z=Math.PI/2;}}
 // Road shoulders and small roadside objects add detail without obstructing navigation.
 for(const side of [-1,1]){if(L.urban){box(world,materials.roadEdge,side*1.79,.012,0,.29,.015,39);if(!L.wet)box(world,materials.roadEdge,0,.014,-4+side*1.90,39,.015,.29);}else for(let k=-16;k<=16;k+=4){const w=.19+.12*(.5+.5*Math.sin(k*1.31+side));if(Math.abs(k+4)>3)box(world,materials.roadEdge,side*(1.81+w*.15),.012,k,w,.012,3.7);if(Math.abs(k)>3&&(!L.wet||k<3))box(world,materials.roadEdge,k,.014,-4+side*(1.88+w*.15),3.7,.012,w);}}
 for(const b of L.buildings){const x=b.x+b.w/2+.55,z=b.z-b.d/2-.42;for(let j=0;j<3;j++){const dx=x+j*.29;box(world,materials.timber,dx,.20,z,.30,.35,.55);box(world,materials.trim,dx,.39,z,.31,.04,.56);}if(!L.urban){cylinder(world,materials.metal,b.x-b.w/2-.45,.38,b.z-b.d/2,.23,.76,.23);box(world,materials.timber,b.x-b.w/2-.6,.09,b.z-b.d/2-.55,.9,.16,.52);}}
 if(window.Living){const sites=window.Living.region(state).sites;for(const [i,t] of sites.entries()){box(world,materials.stone,t.x,.10,t.z,1.05,.2,.9);box(world,materials.timber,t.x,.50,t.z,.76,.78,.64);box(world,materials.trim,t.x,.92,t.z,.8,.10,.68);if(i===0){box(world,materials.timber,t.x+.65,.80,t.z,.11,1.6,.11);box(world,materials.blue,t.x+.65,1.45,t.z,.72,.32,.08);}}}status.remoteStructures=0;status.builtCabins=0;if(window.WorldExpedition?.active(state)&&window.Settlement){for(const b of window.Settlement.remoteBuildings(state)){const o=new T.Group(),p=window.WorldExpeditionInterior.lookup(state.world.mapJourney.map,state.world.mapJourney.seed,b.id,0,state);if(!p)continue;o.position.y=p.ground;world.add(o);const style=window.WorldMapScenery.architecture(b);makeRegionalFacility(o,b,materials,{...style,wall:0x897258,roof:0x59534a,form:'shed'});box(o,materials.stone,b.x,-p.foundation*.5,b.z,b.w+.16,p.foundation,b.d+.16);for(const x of [-1,1])box(o,materials.trim,b.x+x*(b.w/2-.08),1.22,b.z+b.d/2+.02,.13,2.45,.13);status.builtCabins++;}}if(window.Settlement){for(const p of window.Settlement.parts(state)){if(p.room!==(open?.id||null)||["shelter","store"].includes(p.kind))continue;const x=p.x,z=p.z;const parent=window.WorldExpedition?.active(state)?new T.Group():world;if(parent!==world){parent.position.y=window.WorldMapScenery.surface(state.world.mapJourney.map,state.world.mapJourney.seed,x,z);world.add(parent);status.remoteStructures++;}
if(p.kind==='floor'){box(parent,materials.timber,x,.034,z,p.w,.06,p.d);}
else if(p.kind==='roof'){const g=new T.Group();g.userData.nfBuiltRoof={x,z,w:p.w,d:p.d};(world.userData.nfRoofs??=[]).push(g);parent.add(g);box(g,materials.roof,x,2.40,z,p.w,.15,p.d);}
else if(p.kind==='wall'||p.kind==='door'){const m=p.level===1?materials.timber:materials.stone,vertical=p.w<p.d;if(p.kind==='wall'){box(parent,m,x,1.15,z,p.w,2.30,p.d);}else{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=vertical?Math.PI/2:0;parent.add(g);for(const side of [-1,1])box(g,m,side*.90,1.15,0,.20,2.30,.20);box(g,m,0,2.22,0,2,.16,.20);const door=swingDoor(g,p.id,0,0,1.58,2.06,materials.timber);door.rotation.y=p.open?Math.PI*.48:0;delete door.userData.nfDoor;}}
else if(p.kind==="fence"||p.kind==="gate"){const m=p.level===1?materials.timber:materials.stone;if(p.kind==="gate"&&p.open){box(parent,m,x-p.w*.45,.75,z-p.d*.45,.22,1.5,.22);box(parent,m,x+p.w*.45,.75,z+p.d*.45,.22,1.5,.22);}else box(parent,m,x,.75,z,p.w,1.5,p.d);}
else if(p.kind==="pen"){box(parent,materials.dark,x,.035,z,p.w,.06,p.d);for(const side of [-1,1]){box(parent,materials.timber,x+side*p.w*.48,.42,z,.08,.82,p.d);box(parent,materials.timber,x,.42,z+side*p.d*.48,p.w,.82,.08);}if(p.animal?.health>0){shape(parent,sphereGeo,materials.cloth,x,.30,z,.31,.25,.20);shape(parent,sphereGeo,materials.cloth,x+.20,.48,z,.14,.15,.13);shape(parent,coneGeo,materials.gold,x+.34,.46,z,.09,.14,.08);for(const side of [-1,1])box(parent,materials.trim,x,.11,z+side*.08,.04,.18,.04);}}
else if(p.kind==="garden"){box(parent,materials.dark,x,.065,z,p.w,.13,p.d);if(p.crop){const growth=12*Math.min(1,p.crop.growth/window.Settlement.cropTarget(p.crop));for(let i=0;i<6;i++)shape(parent,leafGeo,materials.grass,x+(i%3-1)*.52,.18+growth*.018,z+(i<3?-.36:.36),.18,.20+growth*.04,.18);}}
else if(p.kind==="bench"){box(parent,materials.timber,x,.83,z,p.w,.14,p.d);for(const a of [-1,1])for(const b of [-1,1])box(parent,materials.timber,x+a*p.w*.40,.38,z+b*p.d*.35,.13,.76,.13);}
else if(p.kind==="chair"){box(parent,materials.timber,x,.45,z,.6,.12,.6);box(parent,materials.timber,x,.82,z-.25,.6,.68,.12);for(const a of [-1,1])for(const b of [-1,1])box(parent,materials.timber,x+a*.23,.20,z+b*.23,.09,.4,.09);}
else if(p.kind==="table"){box(parent,materials.timber,x,.76,z,p.w,.12,p.d);for(const a of [-1,1])for(const b of [-1,1])box(parent,materials.timber,x+a*.5,.35,z+b*.30,.12,.7,.12);}
else if(p.kind==="shelf"){for(let i=0;i<3;i++)box(parent,materials.timber,x,.2+i*.5,z,p.w,.08,p.d);for(const a of [-1,1])box(parent,materials.timber,x+a*.52,.7,z,.08,1.4,p.d);}
else if(p.kind==="bed"){box(parent,materials.timber,x,.25,z,p.w,.35,p.d);box(parent,materials.cloth,x,.47,z,p.w-.1,.18,p.d-.1);box(parent,materials.trim,x,.60,z-p.d*.33,p.w*.72,.12,.45);}
}}if(!open&&window.Foraging){for(const n of window.Foraging.nodes(state)){
 const x=n.x,z=n.z;
 if(n.id==='water'){box(world,materials.stone,x,.18,z,.95,.36,.95);box(world,materials.blue,x,.38,z,.70,.07,.70);}
 else if(n.id==='fish'){box(world,materials.timber,x,.09,z,1.15,.16,.90);box(world,materials.timber,x-.43,.56,z,.10,1.1,.10);box(world,materials.blue,x-.43,.97,z,.12,.22,.50);}
 else {for(let i=0;i<5;i++){const a=i*2.4;shape(world,leafGeo,n.id==='herbs'?materials.leafDark:materials.leafLight,x+Math.cos(a)*.35,.21,z+Math.sin(a)*.35,.20,.42,.20);}}
}}if(!open&&window.WorldMovement){const l=window.WorldMovement.ladderSite(state);if(l){for(const d of [-.28,.28])box(world,materials.timber,l.x+d,1.2,l.z,.09,2.4,.09);for(let i=1;i<9;i++)box(world,materials.timber,l.x,i*.27,l.z,.65,.075,.09);box(world,materials.timber,l.x,2.4,l.z,.9,.13,.9);}}if(open?.landmark&&window.WorldFacilities){const f=window.WorldFacilities.facility(state,open);if(f){const m=f.kind==='clinic'?materials.trim:f.kind==='workshop'?materials.metal:materials.timber;box(world,m,f.x,.73,f.z,.60,.12,.60);for(const x of [-.23,.23])for(const z of [-.23,.23])box(world,materials.timber,f.x+x,.35,f.z+z,.07,.70,.07);if(f.kind==='clinic'){box(world,materials.cloth,f.x,.84,f.z,.47,.10,.40);box(world,materials.trim,f.x,.91,f.z-.15,.24,.11,.15);}else if(f.kind==='workshop'){box(world,materials.metal,f.x,.87,f.z,.28,.14,.17);box(world,materials.dark,f.x+.16,.85,f.z-.12,.10,.12,.16);}else if(f.kind==='garden'){for(const x of [-.13,.13])box(world,materials.leafLight,f.x+x,.86,f.z,.17,.12,.24);}else if(f.kind==='archive'){box(world,materials.trim,f.x,.81,f.z,.34,.025,.27);box(world,materials.timber,f.x-.18,.86,f.z-.15,.10,.13,.16);}else{cylinder(world,materials.blue,f.x,.90,f.z,.13,.22,.13);}}}if(open?.depths&&window.WorldDepths){const d=window.WorldDepths;for(const b of d.barriers(state))box(world,b.gate?materials.timber:materials.stone,b.x,1.1,b.z,b.w,2.2,b.d);for(const [i,p] of d.stations.entries()){box(world,materials.stone,p.x,.35,p.z,.64,.7,.64);box(world,i<d.stage(state)?materials.grass:materials.trim,p.x,.76,p.z,.5,.12,.5);}const e=d.exitPoint;for(let i=0;i<3;i++)box(world,materials.stone,e.x,.12+i*.12,e.z+i*.18,1.2,.24+i*.24,.24);}if(!open&&window.WorldScenery){const roads=window.WorldScenery.roadDetails(L),facades=window.WorldScenery.facadeDetails(L),architecture=window.WorldScenery.architecture(L,api.state().world.genre),landmarkDetails=window.WorldScenery.landmarkDetails(L),pieces=[...window.WorldScenery.pieces(L),...roads,...facades,...architecture,...landmarkDetails,...window.WorldScenery.apocalypseFacade(L,api.state().world.genre),...window.WorldScenery.apocalypseStreet(L,api.state().world.genre),...window.WorldScenery.apocalypseRoofline(L,api.state().world.genre)];for(const q of pieces){const m=q.mat==='redSign'?materials.nfRedSign??=(new T.MeshStandardMaterial({color:0x9a4138,roughness:.85})):materials[q.mat]||materials.trim;if(q.shape==='box')box(world,m,q.x,q.y,q.z,q.w,q.h,q.d);else cylinder(world,m,q.x,q.y,q.z,q.w,q.h,q.d);}world.userData.nfScenery={theme:window.WorldScenery.theme(L),parts:pieces.length,roadDetails:roads.length,facadeDetails:facades.length,architecture:architecture.length,landmarkDetails:landmarkDetails.length,genre:api.state().world.genre};}else world.userData.nfScenery=null;if(!open&&L.wet){const geom=new T.PlaneGeometry(41,96);const mat=new T.ShaderMaterial({uniforms:{phase:{value:0},amplitude:{value:.07},sky:{value:new T.Color(.42,.61,.79)},fogDensity:{value:.009},reflectionMap:{value:null},reflectionMatrix:{value:new T.Matrix4()},reflectionStrength:{value:0}},vertexShader:"varying vec3 surface; void main(){vec4 p=modelMatrix*vec4(position,1.0);surface=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",fragmentShader:"uniform float phase; uniform float amplitude; uniform vec3 sky; uniform float fogDensity; uniform sampler2D reflectionMap; uniform mat4 reflectionMatrix; uniform float reflectionStrength; varying vec3 surface; void main(){float p=surface.x*2.3+surface.z*.63+phase;float q=surface.z*1.84-surface.x*.36-phase*.8;vec3 normal=normalize(vec3(amplitude*cos(p),1.0,amplitude*cos(q)));vec3 v=normalize(cameraPosition-surface);float fresnel=.07+.80*pow(1.0-clamp(dot(v,normal),0.0,1.0),4.0);vec3 base=vec3(.035,.13,.15)+.025*sin(p+q);vec3 reflected=sky*.85;if(reflectionStrength>0.0){vec4 clip=reflectionMatrix*vec4(surface,1.0);vec2 uv=clip.xy/max(.0001,clip.w)*.5+.5+normal.xz*.013;float inside=step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0)*step(.0001,clip.w);reflected=mix(reflected,texture2D(reflectionMap,clamp(uv,0.0,1.0)).rgb,reflectionStrength*inside);}vec3 col=mix(base,reflected,fresnel);vec3 l=normalize(vec3(.48,1.0,.33));float shine=pow(max(0.0,dot(normal,normalize(l+v))),40.0)*.35*max(sky.r,sky.g);col+=vec3(shine);float fog=1.0-exp(-fogDensity*fogDensity*dot(cameraPosition-surface,cameraPosition-surface));gl_FragColor=vec4(mix(col,sky,clamp(fog,0.0,1.0)),1.0);}"});const water=new T.Mesh(geom,mat);water.name='NightFall animated water';water.rotation.x=-Math.PI/2;water.position.set(27.5,.065,0);water.userData.localMaterial=true;world.add(water);world.userData.nfWater=water;water.addEventListener('removed',()=>{water.userData.nfReflection?.target.dispose();water.userData.nfReflection=null;});}if(!open&&window.WorldMovement){const gates=window.NFRegionGates?.()||[];for(const g of gates){const x=g.x-g.dx*.35,z=g.z-g.dz*.35;for(const side of [-1,1]){const px=x+g.dz*side*1.35,pz=z-g.dx*side*1.35;box(world,materials.timber,px,.6,pz,.14,1.2,.14);box(world,materials.poi,px,1.14,pz,.25,.25,.25);}}world.userData.nfRegionGates=gates.length;}else world.userData.nfRegionGates=0;if(open&&state.world.genre==='apocalypse'&&!open.depths){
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
if(open&&state.world.genre==='apocalypse'&&!open.depths){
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
const decor=open?[...window.WorldScenery.interiorTrim(open,state.world.genre),...window.WorldScenery.apocalypseInterior(open,state.world.genre),...window.WorldScenery.roomDetails(open,state.world.genre)]:[];for(const q of decor)box(world,materials[q.mat]||materials.trim,q.x,q.y,q.z,q.w,q.h,q.d);world.userData.nfInteriorTrim=decor.length;const cabinet=open&&window.WorldContainers?.location(state,open);if(cabinet){const q=cabinet;box(world,materials.timber,q.x,q.y,q.z,q.w,q.h,q.d);for(const side of [-1,1]){box(world,materials.trim,q.x+q.w*.53,q.y,q.z+side*q.d*.25,.035,q.h-.10,q.d*.44);box(world,materials.metal,q.x+q.w*.62,q.y,q.z+side*.07,.055,.035,.025);}for(const side of [-1,1]){
 box(world,materials.dark,q.x+q.w*.56,q.y-.18,q.z+side*q.d*.25,.018,.026,q.d*.39);
 box(world,materials.metal,q.x+q.w*.65,q.y+.08,q.z+side*q.d*.20,.04,.12,.035);
}
box(world,materials.trim,q.x,q.y+q.h*.5+.024,q.z,q.w+.045,.048,q.d+.035);
box(world,materials.dark,q.x,q.y-q.h*.5+.015,q.z,q.w+.028,.03,q.d+.02);
// Raised cabinet frame and chipped corners on the existing cabinet silhouette.
 for(const side of [-1,1]){
   box(world,materials.trim,q.x+q.w*.55,q.y+side*(q.h*.5-.04),q.z,.027,.032,q.d-.08);
   box(world,materials.timber,q.x+q.w*.55,q.y,q.z+side*(q.d*.5-.04),.027,q.h-.09,.034);
 }
world.userData.nfCabinet=true;}else world.userData.nfCabinet=false;world.userData.nfBuildingFinishes=[];if(!open)dressBuildingFinishes(L,state.world.genre);
if(materials.nfWallPlaster&&!materials.nfWallPlaster.map){materials.nfWallPlaster.map=materials.nfSurfaceArt.plaster;materials.nfWallPlaster.needsUpdate=true;}
world.userData.nfPlantGeometry=false;batchStatic(world);if(!open&&!L.wet)nfRoadWear(world,materials,state);world.userData.nfVegetation=0;if(!open&&window.WorldScenery){const plants=window.WorldScenery.vegetation(L),palette=[0x566b37,0x78884b,0x3d5937];for(let shade=0;shade<palette.length;shade++){for(const kind of ['grass','fern']){const list=plants.filter(q=>q.shade===shade&&q.kind===kind);if(!list.length)continue;const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(window.WorldScenery.plantGeometry(kind),3));geometry.computeVertexNormals();const material=new T.MeshStandardMaterial({color:palette[shade],roughness:1,side:T.DoubleSide});const mesh=new T.InstancedMesh(geometry,material,list.length),dummy=new T.Object3D();mesh.userData.localMaterial=true;for(const [i,q] of list.entries()){dummy.position.set(q.x,window.WorldTerrain.sample(L,q.x,q.z),q.z);dummy.rotation.set(0,q.rotation,0);dummy.scale.set(q.width,q.height,q.width);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();world.add(mesh);}}world.userData.nfVegetation=plants.length;world.userData.nfPlantGeometry=true;}
 }
 let renderFrames=0,renderStart=performance.now(),loadFactor=1,lastQuality=0,worldStarted=performance.now();let resourceKey='';function syncResources(state){const k=state.world.zone+':'+state.objects.map(o=>o.id).join(',')+':'+state.walls.length+':'+state.enemies.map(e=>e.hp<=0&&!e.looted?1:0).join('');if(k===resourceKey)return;resourceKey=k;resources.clear();for(const o of state.objects){const color={wood:materials.timber,stone:materials.stone,cloth:materials.cloth,food:materials.food,water:materials.blue}[o.kind]||materials.gold;shape(resources,o.kind==='stone'?sphereGeo:o.kind==='wood'?cylGeo:boxGeo,color,o.x,.2,o.z,.42,.35,.45);}for(const w of state.walls)box(resources,materials.timber,w.x,.85,w.z,.25,1.7,2);}
 const marker=new T.Mesh(new T.OctahedronGeometry(.17),materials.gold);scene.add(marker);
// Small bounded procedural fauna. No inventory items are scattered on room floors.
const nfWildModels=new Map(),nfWildGroup=new T.Group();nfWildGroup.name='Regional wildlife';scene.add(nfWildGroup);
function wildlifeModel(kind){
 const g=new T.Group(),legs=[],skin=kind==='deer'?0x84664a:kind==='rabbit'?0x8e8578:0xb1a18c,dark=kind==='deer'?0x4b4034:0x645e55,light=kind==='deer'?0xc2a47c:0xd6c7ad;
 function ell(parent,x,y,z,sx,sy,sz,color){const o=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color,roughness:.93}));o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);o.castShadow=true;return o;}
 function point(parent,x,y,z,r,h,color,rot=0){const o=new T.Mesh(new T.ConeGeometry(r,h,7),new T.MeshStandardMaterial({color,roughness:.95}));o.position.set(x,y,z);o.rotation.x=rot;parent.add(o);return o;}
 function leg(x,y,z,length,width,color){const pivot=new T.Group();pivot.position.set(x,y,z);g.add(pivot);ell(pivot,0,-length*.39,0,width,length*.5,width,color);ell(pivot,0,-length*.83,.035,width*1.1,length*.12,width*1.3,dark);legs.push(pivot);}
 if(kind==='deer'){ell(g,0,.84,0,.25,.31,.68,skin);ell(g,0,.89,.54,.18,.32,.17,skin);ell(g,0,1.15,.55,.13,.34,.13,skin);ell(g,0,1.38,.68,.15,.16,.22,skin);ell(g,0,1.32,.84,.095,.09,.13,light);ell(g,0,1.35,.91,.055,.05,.035,dark);for(const sign of [-1,1]){ell(g,sign*.14,1.5,.61,.10,.15,.048,skin).rotation.z=-sign*.35;ell(g,sign*.125,1.42,.76,.025,.026,.025,0x262821);for(const z of [-.42,.38])leg(sign*.16,.65,z,.65,.064,skin);}ell(g,0,.91,-.68,.11,.12,.15,light);}
 else if(kind==='rabbit'){ell(g,0,.19,0,.16,.17,.27,skin);ell(g,0,.27,.22,.115,.13,.14,skin);for(const sign of [-1,1]){ell(g,sign*.066,.45,.19,.043,.18,.052,skin).rotation.z=-sign*.13;ell(g,sign*.10,.29,.29,.021,.022,.02,0x292b27);leg(sign*.085,.13,.15,.125,.034,dark);leg(sign*.115,.13,-.12,.12,.058,skin);}ell(g,0,.20,-.27,.075,.076,.075,light);}
 else{ell(g,0,.26,0,.15,.18,.24,skin);ell(g,0,.4,.14,.075,.17,.09,skin);ell(g,0,.55,.20,.081,.084,.084,light);point(g,0,.54,.30,.039,.12,0xd3a54c,Math.PI/2);ell(g,0,.635,.19,.036,.05,.052,0x9e4b3f);for(const sign of [-1,1]){ell(g,sign*.11,.28,-.035,.055,.12,.18,light);ell(g,sign*.067,.57,.24,.017,.018,.017,dark);leg(sign*.055,.17,.02,.165,.024,0xb2955d);}ell(g,0,.32,-.22,.092,.15,.09,dark).rotation.x=-.6;}
 return {g,legs};
}
function wildlifeModels(st,open,time){
 const list=window.WorldWildlife?.visible(st)||[],keep=new Set();for(const q of list){let a=nfWildModels.get(q.id);if(!a){a=wildlifeModel(q.kind);nfWildModels.set(q.id,a);nfWildGroup.add(a.g);}keep.add(q.id);
 const y=window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,q.x,q.z);a.g.position.set(q.x,y+.018,q.z);a.g.rotation.y=q.heading;const f=Math.sin(time*(q.moving>.5?14:6)+q.homeX*3)*q.moving;for(const [i,p] of a.legs.entries())p.rotation.x=f*(i%2?-.42:.42);}
 for(const [id,a] of nfWildModels){if(keep.has(id))continue;a.g.removeFromParent();a.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});nfWildModels.delete(id);}
 status.wildlife={visible:list.length,kinds:[...new Set(list.map(q=>q.kind))]};
}

 let growthKey='',growthMesh=null;const growthGroup=new T.Group();scene.add(growthGroup);
 function roadGrowth(st,L,open){const D=window.WorldDecay,remote=window.WorldExpedition?.active(st),inside=!!open||!!window.WorldExpeditionInterior?.active(st),stage=D?.stage(st)||0,map=remote?st.world.mapJourney.map:-1,i=remote?Math.floor(st.x/24):0,j=remote?Math.floor(st.z/24):0,season=window.Simulation.init(st.world).season,k=[st.world.seed,st.world.zone,map,i,j,stage,season,inside,window.Settlement?.key(st)||0].join(':');
 if(k===growthKey)return;growthKey=k;for(const o of [...growthGroup.children]){o.geometry?.dispose();o.material?.dispose();o.removeFromParent();}status.roadOvergrowth={stage,count:0};if(!D||inside||!stage||st.world.genre!=='apocalypse')return;
 const list=[];for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)for(const q of D.samples(st,map,a,b)){if(window.Settlement?.blocked(st,q.x,q.z))continue;list.push(q);}if(!list.length)return;
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(window.WorldScenery.plantGeometry('grass'),3));geometry.computeVertexNormals();const material=new T.MeshStandardMaterial({color:0xffffff,roughness:1,side:T.DoubleSide}),mesh=new T.InstancedMesh(geometry,material,list.length),dummy=new T.Object3D(),winter=season==='Winter',color=new T.Color();mesh.receiveShadow=true;
 for(const [n,q] of list.entries()){const y=remote?window.WorldMapScenery.surface(map,st.world.mapJourney.seed,q.x,q.z):window.WorldTerrain.surface(st,L,null,q.x,q.z);dummy.position.set(q.x,y+.075,q.z);dummy.rotation.y=q.angle;dummy.scale.set(q.width,q.height,q.width);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);color.set(winter?0x9a9271:q.shade===2?0x908456:q.shade===1?0x707f44:0x59623a);mesh.setColorAt(n,color);}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();growthGroup.add(mesh);status.roadOvergrowth={stage,count:list.length};
 }

 function frame(){if(dead)return false;const st=api.state(),L=api.layout(st),open=api.room(st),view=api.view(),n=performance.now(),dt=Math.min(.1,(n-clock)/1000);clock=n;window.WorldMapScenery?.configure(st.world.seed,st.world.mapRoadVersion??1);const key=st.world.genre+':'+st.world.seed+':'+st.world.zone+':'+(open?.id||'outside')+':'+(window.Settlement?.key(st)||0)+':'+(window.WorldDepths?.key(st)||'surface')+':'+(window.WorldExpedition?.active(st)?'expedition-'+st.world.mapJourney.map:'town')+':'+((window.WorldExpeditionInterior?.current(st)?.building.id||'outdoors')+':'+(st.world.expeditionInterior?.floor??0))+':'+(window.WorldOverhaul?.securityKey(st)||'')+':furniture'+(window.WorldExpeditionInterior?.furnitureKey(st)||'')+':age'+Math.floor((st.world.sim?.hour||0)/720);if(key!==worldKey){worldKey=key;resetWorld(st,L,open);resourceKey='';}else streamWorld(st,L,open);const travel=window.WorldExpeditionInterior?.transition(st);if(travel||status.roomTransition){world.traverse(o=>{if(o.userData.nfDoor)o.rotation.y=travel&&o.userData.nfDoor===travel.id?travel.doorAngle:0;});status.roomTransition=travel?{kind:travel.kind,progress:travel.progress,angle:travel.doorAngle,elevation:travel.visual.y}:null;}if(travel){view.motion=.7;view.facing={x:0,z:travel.kind==='enter'?-1:1};}for(const o of world.userData.nfRoofs||[]){const q=o.userData.nfBuiltRoof;o.visible=Math.abs(st.x-q.x)>q.w/2+2||Math.abs(st.z-q.z)>q.d/2+2;}updateRoomSearch(st,view.facing);syncBlood(st,L,open);syncResources(st);const want=new Set(),people=api.people(st);const player=actor('player',window.WorldAppearance.playerAvatar(st));prepareCampaign(st);want.add('player');player.root.position.set(st.x,(0)+(window.WorldMovement?.height(st)||0),st.z);{const dest=Math.atan2(view.facing.x,view.facing.z),diff=Math.atan2(Math.sin(dest-player.root.rotation.y),Math.cos(dest-player.root.rotation.y));if(view.swing>0||view.motion>.001&&(player.action===player.actions.idle||Math.abs(diff)>.45))player.root.rotation.y=dest;else player.root.rotation.y+=diff*Math.min(1,dt*18);const char=window.NFOptions?.character();player.root.scale.set(char?.build||1,char?.height||1,char?.build||1);}player.root.visible=view.camera!=='first-person';const locomotion=window.WorldMovement.locomotionClip(player.actions,view.motion>.001&&!view.swing,window.NFOptions?.sprint());setMotion(player,locomotion.clip);player.action?.setEffectiveTimeScale(locomotion.rate);status.locomotion={clip:locomotion.clip,rate:locomotion.rate,nativeRun:locomotion.nativeRun,available:Object.keys(player.actions)};if(player.action)player.action.timeScale=view.motion>.05?(window.NFOptions?.sprint()?1.7:1.1):1;applyAppearance(player,st);status.wardrobeLayer=window.WorldAppearance.wardrobe(st);status.wardrobeRendered=applyWardrobe(player.body,status.wardrobeLayer,window.WorldAppearance.condition(st),window.WorldAppearance.wardrobeColor(st));updateGear(player,st);const terrainY=window.WorldExpeditionInterior?.active(st)?(window.WorldExpeditionInterior.current(st)?.ground||0)+.05:window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,st.x,st.z)+.008:window.WorldTerrain.surface(st,L,open,st.x,st.z);player.root.position.y+=terrainY;if(travel){player.root.position.x=travel.visual.x;player.root.position.z=travel.visual.z;player.root.position.y+=travel.visual.y;}status.terrainHeight=terrainY;restoreActionPose(player);if(player.mixer){player.mixer.update(view.paused?0:dt);applyAppearancePose(player,st);applyFacialMorphs(player,st);movementPose(player,st,n*.001,view);if(player.body){const heading=player.root.rotation.y,V=window.WorldVisualGear;const target=view.motion>.01&&!view.paused?V.turningLean(player.nfLastHeading??heading,heading,dt):0;player.nfLastHeading=heading;player.nfLean=(player.nfLean||0)+(target-(player.nfLean||0))*Math.min(1,dt*12);player.body.rotation.z=player.nfLean;status.turningLean=player.nfLean;}status.weaponAnimation=null;const reload=window.CombatV2?.reloadVisual(st);if(reload&&!view.swing&&!view.paused)applyWeaponPose(player,window.WorldVisualGear.reloadPose(reload.id,reload.phase));if(view.swing>0){if(!player.attackLength||view.swing>player.lastSwing+.04)player.attackLength=view.swing;applyWeaponPose(player,window.WorldVisualGear.strikePose(window.Catalog.state(st).equipped.weapon,Math.min(1,view.swing/Math.max(.01,player.attackLength)),player.attackLength>.55));player.lastSwing=view.swing;}else{player.lastSwing=0;player.attackLength=0;}trackHeldWeapon(player,view);}
 status.escort=null;for(const npc of people){let model=window.WorldPresentation.residentAvatar(st,npc.id);const distance=Math.hypot(st.x-npc.x,st.z-npc.z),loadTier=window.WorldPerformance.lod(distance,view.zoom,loadFactor);const a=actor('npc:'+npc.id,model,ready&&(['animated','static'].includes(loadTier)||distance<9));want.add('npc:'+npc.id);if(window.WorldEscort?.selected(st)?.id===npc.id)status.escort={id:npc.id,x:npc.x,z:npc.z,moving:!!npc.moving,modelReady:!!a.body};a.root.position.set(npc.x,window.WorldExpeditionInterior?.active(st)?(window.WorldExpeditionInterior.current(st)?.ground||0):window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,npc.x,npc.z):window.WorldTerrain.surface(st,L,open,npc.x,npc.z),npc.z);a.root.rotation.y=npc.moving?npc.heading:Math.atan2(st.x-npc.x,st.z-npc.z);setMotion(a,npc.moving?'walk':'idle');dressActor(a,st.world.genre,'resident',npc.id);const d=Math.hypot(st.x-npc.x,st.z-npc.z),tier=window.WorldPerformance.lod(d,view.zoom,loadFactor);a.lodTier=tier;if(a.body)a.body.visible=['animated','static'].includes(tier);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=tier==='marker'||!a.body&&tier!=='hidden'}if(tier==='animated'){a.mixer?.update(view.paused?0:dt);const life=window.NPCLife?.entry(st,npc.id),danger=st.enemies.some(e=>e.hp>0&&Math.hypot(e.x-npc.x,e.z-npc.z)<4);residentFace(a,npc.id,life?.a?.hp<45?'hurt':danger?'alert':'calm',n);}}
 st.enemies.forEach((e,i)=>{if(e.hp<=0&&e.looted||open&&!e.nfInside||window.WorldOverhaul?.visibleToPlayer(st,e,view.facing)===false)return;const id='enemy:'+(e.nfId||(e.expedition?e.id:i)),d=Math.hypot(st.x-e.x,st.z-e.z),a=actor(id,window.WorldAppearance.actorAvatar(st.world.genre,'enemy',st.world.zone+':'+id),ready&&(d<9||['animated','static'].includes(window.WorldPerformance.lod(d,view.zoom,loadFactor))));want.add(id);dressActor(a,st.world.genre,'enemy',id);const enemyY=e.nfInside&&window.WorldExpeditionInterior?.active(st)?window.WorldExpeditionInterior.current(st).ground:e.expedition&&window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,e.x,e.z):window.WorldTerrain.surface(st,L,open,e.x,e.z);a.root.position.set(e.x,enemyY,e.z);a.root.rotation.y=Math.atan2(st.x-e.x,st.z-e.z);const v=window.CombatV2?.visual(st,e,i)||{},baseTier=window.WorldPerformance.lod(d,view.zoom,loadFactor),tier=d<5&&['hidden','marker'].includes(baseTier)?'static':baseTier,far=tier!=='animated';a.lodTier=tier;if(a.body)a.body.visible=['animated','static'].includes(tier);if(a.proxy){if(!a.proxy.parent)a.root.add(a.proxy);a.proxy.visible=tier==='marker'||!a.body&&tier!=='hidden';const model=a.proxy.getObjectByName('nf-proxy-silhouette');if(model)model.visible=!a.body&&d<9;}restoreActionPose(a);if(e.hp<=0){if(a.proxy&&!a.body){a.proxy.rotation.x=-Math.PI/2;a.proxy.position.y=.18;}if(a.body){a.fall=Math.min(1,(a.fall||0)+dt*3.4);setMotion(a,'idle');a.mixer?.update(0);a.body.rotation.x=-Math.PI*.5*a.fall;a.root.position.y=enemyY+.12*a.fall;}return;}a.fall=0;a.root.scale.y=e.nfCrawl>0?.62:1;if(a.body)a.body.rotation.x=e.nfCrawl>0?.62:0;setMotion(a,v.wind>0||v.stagger>0?'idle':d>1.55&&d<7?'walk':'idle');if(!far)a.mixer?.update(view.paused?0:dt);if(!far){if(v.wind>0){a.nfWind=Math.max(a.nfWind||0,v.wind);a.nfTail=.23;animatedStrike(a,Math.max(0,1-v.wind/Math.max(.01,a.nfWind))*.62);}else if(v.stagger>0){a.nfTail=0;a.nfWind=0;}else if(a.nfTail>0){a.nfTail=Math.max(0,a.nfTail-(view.paused?0:dt));animatedStrike(a,.62+.38*(1-a.nfTail/.23));a.nfWind=0;}else if(e.nfCrawl>0)applyWeaponPose(a,window.WorldVisualGear.enemyPose(.62,true));}if(a.body&&v.stagger>0)a.body.rotation.z=Math.sin(Math.min(1,v.stagger/.7)*Math.PI*.5)*.19;else if(a.body)a.body.rotation.z=0;});for(const [id,a] of entities){if(!want.has(id)){a.root.removeFromParent();a.mixer?.stopAllAction();a.mixer?.uncacheRoot(a.body);a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose();});window.WorldPerformance.disposeOwnedTree(a.body,m=>m.dispose());if(a.gear){a.gear.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});a.gear.removeFromParent();a.gear=null;}entities.delete(id);}}
 status.nearbyReady=people.filter(p=>p.id==='contact'&&Math.hypot(st.x-p.x,st.z-p.z)<9).every(p=>{const e=entities.get('npc:'+p.id);return !!(e?.body||e?.failed)});status.textures={...surfaceState};status.preloadVisibleReady=player.body!=null&&[...entities.values()].every(a=>a.body!=null||!a.root.visible||a.lodTier==='hidden'||a.lodTier==='marker');const readiness=window.WorldPlayability.startupState({settled:status.preloadSettled,playerReady:!!player.body,surfacesReady:Object.values(surfaceState).every(v=>v!=='loading'),failures:status.preload?.failed.length||0});status.preloadComplete=readiness.complete;status.preloadDegraded=readiness.degraded;window.NFAssetGate=!status.preloadComplete;status.nearbyModelCount=[...entities.entries()].filter(([id,a])=>id!=='player'&&a.body&&a.body.visible).length;const expedition=window.Living?.target(st),q=expedition||api.objective(st);marker.material=expedition?materials.blue:materials.gold;marker.visible=!open&&!!q;if(q){marker.position.set(q.x,2.25+Math.sin(n*.003)*.12,q.z);marker.rotation.y=n*.001;}const a=Math.PI/4+view.yaw;const fp=view.camera==='first-person',iso=view.camera==='isometric';const dist=fp?0:iso?Math.max(2.3,10*view.zoom):Math.max(1.6,4.2*view.zoom),h=fp?1.65:iso?Math.max(2.25,7.2*view.zoom):1.55+1.05*view.zoom;const cx=st.x+Math.sin(a)*dist,cz=st.z+Math.cos(a)*dist;{let t=1;for(const b of L.buildings){if(open?.id===b.id)continue;for(let i=1;i<=20;i++){const k=i/20,x=st.x+(cx-st.x)*k,z=st.z+(cz-st.z)*k,y=1.35+(h-1.35)*k;if(Math.abs(x-b.x)<b.w/2+.20&&Math.abs(z-b.z)<b.d/2+.20&&y<b.h+1.25){t=Math.min(t,Math.max(.14,k-.10));break}}}const origin={x:st.x,y:1.35,z:st.z},desired=window.WorldScenery.gameplayCamera(origin,{x:cx,y:h,z:cz},fp);t=window.WorldRenderOptions.segmentFraction(origin,desired,window.WorldRenderOptions.cameraObstacles(st,L,open));status.cameraClearance=t;status.elevatedGameplay=!fp;const target=new T.Vector3(origin.x+(desired.x-origin.x)*t,origin.y+(desired.y-origin.y)*t,origin.z+(desired.z-origin.z)*t);if(!camera.userData.positioned||fp||t<.99||camera.position.distanceTo(target)>10){camera.position.copy(target);camera.userData.positioned=true;}else camera.position.copy(target);}camera.lookAt(st.x-Math.sin(a)*(fp?6:.35),fp?1.55:1.25,st.z-Math.cos(a)*(fp?6:.35));const foliage=world.children.find(o=>o.userData.foliage);if(foliage){const dx=camera.position.x-st.x,dz=camera.position.z-st.z,len=dx*dx+dz*dz;for(const o of foliage.children){const t=o.userData.tree;if(!t)continue;const k=len>.01?((t.x-st.x)*dx+(t.z-st.z)*dz)/len:0;const d=Math.hypot(t.x-st.x-dx*k,t.z-st.z-dz*k);o.visible=!(k>.08&&k<1.15&&d<t.h*.24&&camera.position.y<t.h+.7)&&Math.hypot(t.x-st.x,t.z-st.z)<camera.far;}}const day=.35+.65*Math.max(0,Math.sin((st.clock-6)*Math.PI/12));const nfIndoor=!!open||!!window.WorldExpeditionInterior?.active(st),nfFog=window.WorldOverhaul?.fog(st);const sky=window.WorldAtmosphere.lighting(st.clock,window.Simulation.init(st.world).weather,nfIndoor);sun.intensity=sky.sunIntensity;sun.color.setRGB(...sky.sun);const indirect=window.WorldAtmosphere.indirect(st.clock,window.Simulation.init(st.world).weather,!!open||!!window.WorldExpeditionInterior?.active(st));hemi.color.setRGB(...indirect.sky);hemi.groundColor.setRGB(...indirect.ground);hemi.intensity=sky.hemi;ambient.intensity=sky.ambient+indirect.fill;status.indirectLighting=indirect;const utilities=nfIndoor?window.WorldOverhaul?.place(st):null,dark=!!utilities&&!window.WorldOverhaul.power(st,utilities.p);if(dark){sun.intensity*=.12;hemi.intensity*=.19;ambient.intensity*=.21;}const torch=window.WorldOverhaul?.flashlightOn(st)===true,face=Number.isFinite(view.facing?.x)&&Number.isFinite(view.facing?.z)?view.facing:{x:0,z:-1},fl=Math.hypot(face.x,face.z)||1;flashlight.intensity=torch?23:0;flashlight.position.copy(player.root.position);flashlight.position.y+=1.35;flashlight.target.position.set(st.x+face.x/fl*7,player.root.position.y+.35,st.z+face.z/fl*7);flashlight.target.updateMatrixWorld(true);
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
 if(!nfIndoor){
   const daylight=sky.day;
   hemi.intensity=sky.hemi*(1-.13*daylight);
   ambient.intensity=(sky.ambient+indirect.fill)*(1-.14*daylight);
 }
 status.sunDirection=direction.toArray();
 status.shadowCoverage=span*2;
}
for(const m of Object.values(materials))if(m.emissiveMap)m.emissiveIntensity=.10+.20*sky.day;scene.background.setRGB(...sky.sky);if(nfIndoor){scene.fog=null;}else{const cameraDepth=camera.position.distanceTo(player.root.position),near=cameraDepth+(nfFog?.clear??18),far=cameraDepth+(nfFog?.range??50);if(!scene.fog||!scene.fog.isFog)scene.fog=new T.Fog(scene.background.clone(),near,far);scene.fog.color.copy(scene.background);scene.fog.near=near;scene.fog.far=far;}status.lighting={dark,flashlight:torch,flashlightCone:torch?flashlight.angle:0,fill:hemi.intensity+ambient.intensity,day:sky.day,twilight:sky.twilight,fog:nfIndoor?0:nfFog?.density??sky.fog,sun:sky.sunIntensity,fogClear:nfIndoor?0:nfFog?.clear,fogRange:nfIndoor?0:nfFog?.range};const g=window.NFOptions?.graphics()||{preset:'balanced',fps:30},qualityProfile=window.NFQuality.profile(g.preset);if(n-renderStart>4500||dt>=.1&&renderFrames===0){renderStart=n;renderFrames=0;}renderFrames++;if(n-renderStart>=1800){status.renderFPS=renderFrames*1000/(n-renderStart);renderFrames=0;renderStart=n;const targetFPS=g.fps||30;loadFactor=window.WorldPerformance.adaptive(loadFactor,status.renderFPS,targetFPS)}if(n-lastQuality>350){lastQuality=n;const nominal=window.NFQuality.target(g.preset,view.zoom,devicePixelRatio||1,loadFactor);
const pixelBudget=({low:450000,balanced:800000,high:1200000,ultra:1600000}[g.preset]||800000);
const viewportPixels=Math.max(1,api.canvas.clientWidth*api.canvas.clientHeight);
const floor=({low:.66,balanced:.86,high:1,ultra:1.12}[g.preset]||.86)*(loadFactor<.66?.85:1);
const limit=Math.min(devicePixelRatio||1,Math.sqrt(pixelBudget/viewportPixels));
const target=window.NFPressureMode?nominal:Math.min(limit,Math.max(nominal,floor));
status.artResolutionTarget=target;status.artPixelBudget=pixelBudget;if(Math.abs(renderer.getPixelRatio()-target)>.04)renderer.setPixelRatio(target);camera.far=({short:38,medium:57,long:80}[g.range]||qualityProfile.range);camera.updateProjectionMatrix();const shadows=(g.shadows==='on'||g.shadows==='auto'&&qualityProfile.shadow)&&view.zoom<.85&&loadFactor>.75;if(renderer.shadowMap.enabled!==shadows){renderer.shadowMap.enabled=shadows;scene.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)m.needsUpdate=true;});}for(const o of world.children){if(o.isMesh&&o.userData.grass)o.visible=view.zoom<1.85&&loadFactor>.60;}}status.playerMotion={x:st.x,z:st.z,visualX:player.root.position.x,visualZ:player.root.position.z,heading:player.root.rotation.y,facingX:view.facing.x,facingZ:view.facing.z,motion:view.motion,animation:player.action?.getClip()?.name};status.treeAssetReady=!!treeAsset;status.deadBodies=[...entities.entries()].filter(([id,a])=>id.startsWith('enemy:')&&a.fall>0).length;status.pixelRatio=renderer.getPixelRatio();status.cameraDistance=camera.position.distanceTo(new T.Vector3(st.x,1.25,st.z));status.preset=g.preset;const tq=window.WorldRenderOptions?.texture(st)||'balanced';if(status.textureQuality!==tq||n-(status.lastTextureRefresh||0)>1000){status.textureQuality=tq;status.lastTextureRefresh=n;const anis=Math.min(renderer.capabilities.getMaxAnisotropy(),{low:1,balanced:2,high:4,ultra:8}[tq]||2);const maps=new Set();scene.traverse(o=>{if(o.isMesh){for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(m?.map)maps.add(m.map);if(m?.normalMap)maps.add(m.normalMap);if(m?.roughnessMap)maps.add(m.roughnessMap);}}});let estimated=0;for(const map of maps){const image=map.image;estimated+=window.WorldPerformance.estimateTextureBytes(image?.width,image?.height,map.generateMipmaps!==false);const filter=map.generateMipmaps===false?T.LinearFilter:tq==='low'?T.LinearMipmapNearestFilter:T.LinearMipmapLinearFilter;if(map.anisotropy!==anis||map.minFilter!==filter){map.anisotropy=anis;map.minFilter=filter;map.needsUpdate=true;}}status.estimatedTextureBytes=estimated;status.textureDimensionLimit=null;status.textureResizeDeferred=true;status.textureResizeChanges=0;status.textureSamplingAnisotropy=anis;}if(status.lastShadowDetail===undefined||n-status.lastShadowDetail>500){status.lastShadowDetail=n;const size=window.WorldRenderOptions.shadowResolution(st,g.preset,loadFactor,renderer.capabilities.maxTextureSize);if(sun.shadow.mapSize.x!==size||sun.shadow.mapSize.y!==size){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);sun.shadow.needsUpdate=true;}status.shadowResolution=sun.shadow.mapSize.x;const soft=window.WorldAtmosphere.shadowProfile(window.Simulation.init(st.world).weather,g.preset,loadFactor);const filter=soft.quality==='low'?T.PCFSoftShadowMap:T.PCFShadowMap;if(renderer.shadowMap.type!==filter){renderer.shadowMap.type=filter;renderer.shadowMap.needsUpdate=true;scene.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)m.needsUpdate=true;});}sun.shadow.radius=soft.radius;sun.shadow.normalBias=soft.normalBias;sun.shadow.bias=soft.bias;status.shadowFilter={...soft};}status.appliedViewDistance=camera.far;status.shadowsActive=renderer.shadowMap.enabled;status.adaptiveLoadFactor=loadFactor;status.frameRateTarget=g.fps||30;status.assetQueue=assetQueue.snapshot();status.modelTextureBudget={...nfBudgetStats};status.residentExpressions=[...entities.entries()].filter(([id,a])=>a.nfFaceCount>0).map(([id,a])=>({id,mode:a.nfFaceMode,targets:a.nfFaceCount}));status.actorLooks=[...entities.entries()].filter(([id,a])=>a.lookMaterials>0).map(([id,a])=>({id,kind:a.lookKind,materials:a.lookMaterials}));status.organicTrees=world.children.find(o=>o.userData.foliage)?.children.length||0;status.actorLOD={animated:0,static:0,marker:0,hidden:0};for(const a of entities.values())if(a.shadow)a.shadow.visible=!!a.body?.visible&&(!a.lodTier||['animated','static'].includes(a.lodTier));status.roofStyles=world.userData.nfRoofStyles||[];status.contactShadows=[...entities.values()].filter(a=>a.shadow?.visible).length;status.actorModels=[...entities.entries()].filter(([id,a])=>id!=='player').map(([id,a])=>({id,model:a.model,ready:!!a.body,visible:!!a.body?.visible&&a.root.visible,proxyVisible:!!(a.proxy?.parent===a.root&&a.proxy.visible&&a.root.visible),position:a.root.position.toArray(),tier:a.lodTier,failed:!!a.failed}));for(const [id,a] of entities)if(id!=='player'&&a.lodTier)status.actorLOD[a.lodTier]++;status.geometryCount=renderer.info.memory.geometries;status.textureCount=renderer.info.memory.textures;const w=api.canvas.clientWidth,hp=api.canvas.clientHeight;if(w&&hp&&(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(hp*renderer.getPixelRatio()))){renderer.setSize(w,hp,false);camera.aspect=w/hp;camera.updateProjectionMatrix();}const water=world.userData.nfWater,wet=!open&&L.wet&&water?.parent===world;status.waterSurfaceActive=!!wet;if(wet){const profile=window.WorldAtmosphere.water(window.Simulation.init(st.world).weather),u=water.material.uniforms;u.phase.value=(n*.001*profile.speed)%4096;u.amplitude.value=profile.amplitude;u.sky.value.copy(scene.background);u.fogDensity.value=scene.fog?.density||0;status.waterWaveAmplitude=profile.amplitude;refreshReflection(water,n,g.preset,loadFactor);}else{status.waterWaveAmplitude=0;status.reflectionResolution=0;}const field=window.WorldFieldRoutes?.target(st);let fieldMarker=scene.userData.nfFieldMarker;if(field&&!open&&!fieldMarker){fieldMarker=new T.Group();fieldMarker.name='Field survey marker';const ring=new T.Mesh(ringGeo,materials.poi);ring.rotation.x=-Math.PI/2;ring.scale.setScalar(3.5);ring.position.y=.055;fieldMarker.add(ring);box(fieldMarker,materials.timber,0,.43,0,.09,.86,.09);box(fieldMarker,materials.poi,0,.87,0,.48,.24,.09);scene.add(fieldMarker);scene.userData.nfFieldMarker=fieldMarker;}if(fieldMarker){fieldMarker.visible=!!field&&!open;if(fieldMarker.visible)fieldMarker.position.set(field.x,window.WorldTerrain.surface(st,L,null,field.x,field.z),field.z);}status.fieldRouteMarker=!!field&&!open;status.regionalScenery=world.userData.nfScenery||null;status.cabinetRendered=!!world.userData.nfCabinet;status.interiorTrim=world.userData.nfInteriorTrim||0;status.detailedFloor=world.userData.nfDetailedFloor||null;status.vegetationInstances=world.userData.nfVegetation||0;status.extraForestTrees=world.userData.nfExtraTrees||0;status.detailedPlants=!!world.userData.nfPlantGeometry;status.buildingFinishes=world.userData.nfBuildingFinishes||[];status.weatheredSurfaceArt=!!materials.nfSurfaceArt;status.roadWearInstances=world.userData.nfRoadWearCount||0;if(!status.lastCharacterSample||n-status.lastCharacterSample>300){status.lastCharacterSample=n;status.characterPresentation={outfit:window.NFOptions.character().outfit,visibleGarments:[],avatar:window.NFOptions.character().avatar,scale:player.root.scale.toArray(),bones:(player.appearanceBones||[]).map(q=>({key:q.key,ratio:q.bone.scale.x/q.base[0]})).filter(q=>Number.isFinite(q.ratio)),tints:{}};if(player.body)player.body.traverse(o=>{if(o.isMesh&&o.visible&&outfitParts.has(label(o)))status.characterPresentation.visibleGarments.push(label(o));});if(player.body)player.body.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m?.userData?.nfAppearance){const k=window.WorldAppearance.meshCategory(m.name)||window.WorldAppearance.meshCategory(o.name);if(k&&status.characterPresentation.tints[k]===undefined)status.characterPresentation.tints[k]=m.color.getHexString();}});}if(player.body&&!view.paused){const id=window.Catalog.state(st).equipped.weapon;applyFingerGrip(player,status.weaponAnimation?.mode==='reload'?'reload':view.swing>0?(id?'weapon':'fist'):id?'weapon':'relaxed');}survivalVehicleModels(st,open,L);wildlifeModels(st,open,n*.001);roadGrowth(st,L,open);if(player.body)player.body.visible=!window.WorldVehicles?.driver(st);if(!status.preloadComplete){renderStart=n;renderFrames=0;return ready;}updateWeatherArt(st,open||window.WorldExpeditionInterior?.active(st),n,window.NFOptions?.graphics()?.preset||'balanced',loadFactor);const gt=renderer.userDataNFTime??=(window.WorldDiagnostics.gpuTimer(renderer.getContext()));status.gpuTimerSupported=gt.supported;status.gpuFrameMs=gt.poll(n);gt.begin(n);try{
  // Retain the existing yaw and zoom controls; orthographic projection keeps distant
  // structures and actors in a consistent scale rather than stretching the edges.
  const iso=renderer.userDataNFIsometric??=(new T.OrthographicCamera(-10,10,10,-10,.1,160));
  if(!fp){
    const aspect=Math.max(.1,api.canvas.clientWidth/Math.max(1,api.canvas.clientHeight));
    const zoom=Number.isFinite(view.zoom)?Math.max(.45,Math.min(3,view.zoom)):1;
    const halfHeight=(window.WorldExpeditionInterior?.active(st)?4.5:open?4.8:8.3)*zoom;
    const dx=cx-st.x,dz=cz-st.z,len=Math.hypot(dx,dz);
    const ux=len>.001?dx/len:Math.SQRT1_2,uz=len>.001?dz/len:Math.SQRT1_2;
    const reach=24;
    const surfaceY=window.WorldExpeditionInterior?.active(st)?window.WorldExpeditionInterior.current(st)?.ground||0:window.WorldExpedition?.active(st)?window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,st.x,st.z):0;iso.position.set(st.x+ux*reach,1+reach*.98+surfaceY,st.z+uz*reach);
    if(travel){iso.position.x+=travel.visual.x-st.x;iso.position.y+=travel.visual.y;iso.position.z+=travel.visual.z-st.z;}iso.lookAt(travel?.visual.x??st.x,.85+surfaceY+(travel?.visual.y||0),travel?.visual.z??st.z);
    iso.left=-halfHeight*aspect;iso.right=halfHeight*aspect;
    iso.top=halfHeight;iso.bottom=-halfHeight;
    iso.near=.1;iso.far=Math.max(64,camera.far+reach);
    iso.updateProjectionMatrix();iso.updateMatrixWorld();
    updateRegionalCutaways(st,player,iso,n);renderer.render(scene,iso);
    status.projection='orthographic';status.isometricWorldHeight=halfHeight*2;
  }else{
    updateRegionalCutaways(st,player,null,n);renderer.render(scene,camera);status.projection='perspective';
    status.isometricWorldHeight=null;
  }
}finally{gt.end();}status.renderedZone=st.world.zone;status.completedFrames=(status.completedFrames||0)+1;status.actualAvatar=player.body?player.model:null;status.resolution=canvas.width+' × '+canvas.height;status.drawCalls=renderer.info.render.calls;status.triangles=renderer.info.render.triangles;status.modelCount=entities.size;return ready;}
 return {frame,canvas,dispose:()=>{dead=true;preloadGeneration++;window.NFAssetGate=false;for(const a of entities.values()){a.mixer?.stopAllAction();a.mixer?.uncacheRoot(a.body);a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose();});window.WorldPerformance.disposeOwnedTree(a.body,m=>m.dispose());if(a.gear){a.gear.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});a.gear.removeFromParent();a.gear=null;}a.root.removeFromParent()}entities.clear();if(world){disposeScene(world);world=null;}scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material])){for(const v of Object.values(m||{}))if(v?.isTexture)v.dispose();m?.dispose()}}});retireAssetGeneration();renderer.userDataNFTime?.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()}};}
function reshapeHair(model,style){const A=window.WorldAppearance;let count=0,changed=0;model.traverse(o=>{if(!o.isMesh||A.variantGroup(o.name)!=='hair'||!o.geometry?.attributes?.position)return;count++;const previous=o.userData.nfHairGeometry;if(previous){if(o.geometry!==previous)o.geometry.dispose();o.geometry=previous;delete o.userData.nfHairGeometry;delete o.userData.nfOwnedGeometry;}if(style==='original'||!A.hairShapes.includes(style))return;const base=o.geometry;const geo=base.clone();geo.computeBoundingBox();const p=geo.attributes.position;for(let i=0;i<p.count;i++){const v=A.hairVertex(p.getX(i),p.getY(i),p.getZ(i),geo.boundingBox,style);p.setXYZ(i,...v);}p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();o.userData.nfHairGeometry=base;o.userData.nfOwnedGeometry=true;o.geometry=geo;changed++;});return {style,count,changed};}// Fine face microcontrast is confined to the actual facial UV area, leaving eyes, hair and mouth atlas islands intact.
function faceSurfaceDetail(mat){if(!window.WorldAppearance.irisSupported(mat)||!mat.isMeshStandardMaterial||mat.userData.nfFaceDetail)return false;mat.userData.nfFaceDetail=true;mat.roughness=.68;mat.metalness=0;const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey;mat.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\nvec2 nfUV=vMapUv; float nfMask=(1.-smoothstep(.14,.20,abs(nfUV.x-.5)))*smoothstep(.10,.15,nfUV.y)*(1.-smoothstep(.43,.50,nfUV.y));float nfGrain=fract(sin(dot(floor(nfUV*vec2(1400.,1400.)),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb*=1.+(nfGrain-.5)*.045*nfMask;\n#endif');};mat.customProgramCacheKey=()=>cache.call(mat)+'|nf-face-detail-v1';mat.needsUpdate=true;return true;}const irisRecords=new WeakMap();function applyIrisColor(model,color,owned=[]){const A=window.WorldAppearance;let changed=0,pixels=0;model.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material],next=mats.slice();for(let i=0;i<mats.length;i++){let m=mats[i];if(!A.irisSupported(m))continue;let r=irisRecords.get(m);if(r?.color===color){pixels+=r.pixels||0;changed+=r.texture?1:0;continue;}if(r){m.map=r.base;r.texture?.dispose();irisRecords.delete(m);m.needsUpdate=true;}if(color==='#ffffff')continue;if(!m.userData.nfOwnedMaterial){m=m.clone();m.userData.nfOwnedMaterial=true;next[i]=m;owned.push(m);}const base=m.map,src=base.image,canvas=document.createElement('canvas');canvas.width=src.width;canvas.height=src.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});try{ctx.drawImage(src,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height),n=A.tintIris(data.data,canvas.width,canvas.height,color);if(!n)continue;ctx.putImageData(data,0,0);const tex=base.clone();tex.source=new T.Source(canvas);tex.userData={nfOwnedIris:true};tex.needsUpdate=true;m.map=tex;m.needsUpdate=true;irisRecords.set(m,{base,texture:tex,color,pixels:n});changed++;pixels+=n;}catch{}}o.material=Array.isArray(o.material)?next:next[0];});return {color,changed,pixels};}function applySkinMarks(model,selected,previous,facial='original'){
 const A=window.WorldAppearance;
 // Restore only our own material callbacks, never change shared source textures or geometry.
 if(previous)for(const q of previous){q.mat.onBeforeCompile=q.before;q.mat.customProgramCacheKey=q.cache;q.mat.needsUpdate=true;}
 const entries=[],applied=[];if(facial==='original'&&!Object.values(selected||{}).some(Boolean))return {entries,applied};
 model.updateMatrixWorld(true);const inv=model.matrixWorld.clone().invert(),bounds=new T.Box3(),meshes=[];
 model.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry?.attributes?.position)return;const mats=Array.isArray(o.material)?o.material:[o.material];const skin=mats.map((m,i)=>({m,i})).filter(q=>q.m?.isMeshStandardMaterial&&(A.meshCategory(q.m.name)||A.meshCategory(o.name))==='skin');if(!skin.length)return;const matrix=inv.clone().multiply(o.matrixWorld),pos=o.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(matrix);bounds.expandByPoint(v);}const face=A.faceSurface(o)&&facial!=='original';let faceBounds=null;if(face){const fb=new T.Box3();for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(matrix);fb.expandByPoint(v);}if(!fb.isEmpty())faceBounds=fb;}meshes.push({o,skin,matrix,pos,faceBounds,centers:[new T.Vector3(),new T.Vector3(),new T.Vector3()],enabled:[0,0,0]});});
 if(bounds.isEmpty())return {entries,applied};const targets=A.markTargets(bounds);if(!targets)return {entries,applied};const h=targets.height;
 for(const [k,index] of A.markTypes.map((k,i)=>[k,i])){if(!selected[k])continue;let best=null,score=Infinity;for(const q of meshes){const v=new T.Vector3();for(let i=0;i<q.pos.count;i++){v.fromBufferAttribute(q.pos,i).applyMatrix4(q.matrix);const t=targets[k],d=(v.x-t.x)**2+(v.y-t.y)**2+.3*(v.z-t.z)**2;if(d<score){score=d;best={q,v:v.clone()};}}}if(best){best.q.centers[index].copy(best.v);best.q.enabled[index]=1;applied.push(k);}}
 for(const q of meshes){if(!q.enabled.some(Boolean)&&!q.faceBounds)continue;const old=Array.isArray(q.o.material)?q.o.material:[q.o.material],next=old.slice();
 for(const {m,i} of q.skin){let mat=m;if(!m.userData.nfOwnedMaterial){mat=m.clone();mat.userData.nfOwnedMaterial=true;next[i]=mat;}const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey;entries.push({mat,before,cache});
 mat.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);shader.uniforms.nfMarkMatrix={value:q.matrix};shader.uniforms.nfMarkCenters={value:q.centers};shader.uniforms.nfMarkEnabled={value:new T.Vector3(...q.enabled)};shader.uniforms.nfMarkHeight={value:h};shader.uniforms.nfBeardMin={value:q.faceBounds?.min||new T.Vector3()};shader.uniforms.nfBeardSize={value:q.faceBounds?.getSize(new T.Vector3())||new T.Vector3(1,1,1)};shader.uniforms.nfBeardMode={value:q.faceBounds?A.facialHairStyles.indexOf(facial):0};
 shader.vertexShader='varying vec3 vNFMarkPos; uniform mat4 nfMarkMatrix;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvNFMarkPos=(nfMarkMatrix*vec4(position,1.0)).xyz;');
 shader.fragmentShader='varying vec3 vNFMarkPos; uniform vec3 nfMarkCenters[3]; uniform vec3 nfMarkEnabled; uniform float nfMarkHeight; uniform vec3 nfBeardMin; uniform vec3 nfBeardSize; uniform float nfBeardMode;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 ns=(vNFMarkPos-nfMarkCenters[0])/nfMarkHeight;
 float scarLine=abs(ns.x-0.32*ns.y);
 float scar=(1.0-smoothstep(0.0015,0.004,scarLine))*(1.0-smoothstep(0.012,0.027,abs(ns.y)))*(1.0-smoothstep(0.014,0.035,abs(ns.z)))*nfMarkEnabled.x;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.69,0.49,0.48)+vec3(0.10,0.035,0.028),scar*0.72);
 vec3 nb=(vNFMarkPos-nfMarkCenters[1])/nfMarkHeight;
 float birth=(1.0-smoothstep(0.005,0.011,length(nb*vec3(1.0,1.3,0.75))))*nfMarkEnabled.y;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.58,0.43,0.38),birth*0.7);
 vec3 nt=(vNFMarkPos-nfMarkCenters[2])/nfMarkHeight;
 float rr=length(nt.xy*vec2(1.0,1.25));
 float ring=(1.0-smoothstep(0.0013,0.0031,abs(rr-0.012)))*(1.0-smoothstep(0.013,0.031,abs(nt.z)));
 float diamond=(1.0-smoothstep(0.0012,0.0026,abs(abs(nt.x)+abs(nt.y)-0.007)))*(1.0-smoothstep(0.013,0.031,abs(nt.z)));
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.22,0.29,0.32),max(ring,diamond)*nfMarkEnabled.z*0.86);
 if(nfBeardMode>0.5){vec3 f=(vNFMarkPos-nfBeardMin)/max(nfBeardSize,vec3(0.0001));float x=abs(f.x-.5);float front=smoothstep(.53,.72,f.z);float lower=smoothstep(.15,.24,f.y)*(1.-smoothstep(.40,.53,f.y));float chin=(1.-smoothstep(.16,.24,x))*lower;float upper=smoothstep(.36,.41,f.y)*(1.-smoothstep(.48,.53,f.y))*(1.-smoothstep(.21,.29,x))*smoothstep(.025,.07,x);float mask=nfBeardMode<1.5?lower*(1.-smoothstep(.40,.49,x))*.46:nfBeardMode<2.5?max(chin,upper)*.76:upper*.83;float grain=fract(sin(dot(floor(f.xy*vec2(180.,220.)),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.25,.22,.20),mask*front*(.55+.45*grain));}`);};
 mat.customProgramCacheKey=()=>cache.call(mat)+'|nf-skin-marks-v1';mat.needsUpdate=true;
 }q.o.material=Array.isArray(q.o.material)?next:next[0];}return {entries,applied,facialHair:meshes.some(q=>q.faceBounds)?facial:'original'};
}
window.NFRealistic={start,inspectCapabilities:async id=>{const g=await getAsset(id);return window.WorldAppearance.inspectModel(g.scene,label);},inspectMorphs:async id=>{const g=await getAsset(id);return [...window.WorldAppearance.collectMorphs(g.scene).keys()];},inspectVariants:async id=>{const g=await getAsset(id),A=window.WorldAppearance,f=A.collectVariants(g.scene);return {hair:A.variantOptions(f,'hair'),beard:A.variantOptions(f,'beard')};},preview:async(id,canvas,options={})=>{const g=await getAsset(id),model=cloneSkinned(g.scene);model.traverse(o=>{if(o.isMesh){const k=label(o);if(outfitParts.has(k))o.visible=showParts.has(k);o.frustumCulled=false;}});const mixer=new T.AnimationMixer(model),idle=g.animations.find(c=>c.name.toLowerCase()==='idle');if(idle){mixer.clipAction(idle).play();mixer.update(.3)}const owned=[];const A=window.WorldAppearance,available=[];model.traverse(q=>{if(q.isMesh)available.push(label(q));});const chosen=A.outfitSelection(options.outfit||'original',available,showParts);model.traverse(o=>{if(o.isMesh){const k=label(o);if(outfitParts.has(k))o.visible=chosen.has(k);if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material],copies=mats.map(m=>{const c=m.clone();owned.push(c);const tint=A?.meshCategory(m.name)||A?.meshCategory(o.name);if(/^(Outfit|Top_|Trousers)/.test(k))c.color?.multiply(new T.Color(options.tint||'#ffffff'));if(tint)c.color?.multiply(new T.Color(options.appearance?.[tint]||'#ffffff'));const profile=A?.materialProfile(m.name,o.name);if(profile&&c.isMeshStandardMaterial){c.roughness=profile.roughness;c.metalness=profile.metalness;if(profile.kind==='clothing'){const f=A.conditionProfile(options.condition);c.color.multiply(new T.Color(f.color));c.roughness=Math.min(1,profile.roughness+f.roughness);}if(profile.kind==="face")faceSurfaceDetail(c);}return c;});o.material=Array.isArray(o.material)?copies:copies[0];}}else if(o.isBone){const k=A?.boneCategory(o.name),v=options.appearance?.[k];if(Number.isFinite(v)&&v>=.85&&v<=1.15){o.scale.x*=v;o.scale.z*=v;}}});A?.applyMorphs(A.collectMorphs(model),options.morphs||{});A?.applyVariants(A.collectVariants(model),options.variants||{});reshapeHair(model,options.hairShape||'original');const skinResult=applySkinMarks(model,options.marks||{},null,options.facialHair||'original');for(const q of skinResult.entries)if(!owned.includes(q.mat))owned.push(q.mat);applyIrisColor(model,options.appearance?.eyes||'#ffffff',owned);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),h=Math.max(.1,b.max.y-b.min.y),scale=1.79/h,height=Math.min(1.15,Math.max(.85,options.height||1)),build=Math.min(1.15,Math.max(.85,options.build||1));model.scale.set(scale*build,scale*height,scale*build);model.position.y=-b.min.y*scale*height;model.rotation.y=Number.isFinite(options.angle)?options.angle:0;applyWardrobe(model,options.wardrobe||"none",options.condition||"clean",options.wardrobeColor||"original");const sc=new T.Scene();sc.background=new T.Color(0x252a27);sc.add(model,new T.HemisphereLight(0xdbe4eb,0x73634d,1.65));const light=new T.DirectionalLight(0xffe6cb,2.4);light.position.set(3,4,5);const rim=new T.DirectionalLight(0xc1d7ee,1.7);rim.position.set(-3,2,-4);sc.add(light,rim);const cam=new T.PerspectiveCamera(31,240/360,.1,20);if(options.framing==="face"){const top=1.79*height;cam.position.set(0,top-.14,.87);cam.lookAt(0,top-.18,0);}else{cam.position.set(0,1.05,3.9);cam.lookAt(0,.88,0);}let rr;try{rr=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});rr.setSize(360,540,false);rr.toneMapping=T.ACESFilmicToneMapping;rr.toneMappingExposure=1.13;rr.render(sc,cam);return canvas.toDataURL('image/webp',.85);}finally{clearWardrobe(model);mixer.stopAllAction();mixer.uncacheRoot(model);model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose();});model.traverse(o=>{if(o.isMesh&&o.userData.nfOwnedGeometry)o.geometry.dispose();});for(const m of owned){if(m.map?.userData?.nfOwnedIris)m.map.dispose();m.dispose();}rr?.dispose();rr?.forceContextLoss();}}};
