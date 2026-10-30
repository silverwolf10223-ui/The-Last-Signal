/* NightFall experimental live avatar renderer.
 * Three.js r136 (MIT) is bundled locally. VRM sample meshes are downloaded
 * once, stored in IndexedDB, then loaded from local device storage.
 * No image-generation endpoint is used by this module.
 */
(()=>{'use strict';
const MODEL_URLS={
 female:'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sendagaya_Shino.vrm',
 male:'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sakurada_Fumiriya.vrm'
};
const COLORS={
 hair:{black:'#17141b','dark brown':'#49302d',auburn:'#914632',blond:'#d9b36e',silver:'#d7dbe3',red:'#9b3036',blue:'#345ca5'},
 eyes:{brown:'#754c31',blue:'#417cb6',green:'#438b63',hazel:'#8b8345',gray:'#8795a8',amber:'#b8792b',violet:'#8064ae'},
 skin:{fair:'#ffdfc7',light:'#efc3a7',medium:'#d9a586',tan:'#b67b5e',deep:'#87513d',dark:'#583526'},
 clothes:{'modern streetwear':'#334e6a','casual leggings':'#25333d','fitted officewear':'#404252','office trousers':'#383a45',
 'swimwear':'#366a8c','apocalypse survivor':'#526049','romance eveningwear':'#774460','fantasy adventurer':'#694c3d',
 'sci-fi explorer':'#3b567a','winter casual':'#645269','casual jacket':'#3b465c','hoodie and jeans':'#54647e',
 'school uniform':'#34415b','adventurer outfit':'#614b39','dark coat':'#292b40','fantasy robes':'#534973','streetwear':'#324b63'}
};
let host=null,canvas=null,status=null,renderer=null,scene=null,camera=null,root=null;
let pending=null,lastGender='',active=false,rotation=0,tilt=0,radius=2.55;
let down=null,pointers=new Map(),pinch=null,tick=0,viewSize={w:0,h:0},materialBase=new WeakMap(),meshBase=new WeakMap();
let desired={},serial=0,mountPromise=null,resizer=null;
const scripts=[
 '/nightfall-three-r136.min.js',
 '/nightfall-gltf-loader-r136.js'
];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function inform(message){if(status)status.textContent=message}
function loadScript(url){
 return new Promise((resolve,reject)=>{
  if(url.includes('three-r136')&&window.THREE){resolve();return}
  if(url.includes('gltf-loader')&&window.THREE?.GLTFLoader){resolve();return}
  const el=document.createElement('script');el.src=url;el.async=false;
  el.onload=resolve;el.onerror=()=>reject(Error('Missing bundled viewer resource: '+url));
  document.head.appendChild(el);
 });
}
function modelDatabase(){
 return new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(Error('Offline model storage unavailable'));return}
  const open=indexedDB.open('nightfall_live_avatar_cache',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('models');
  open.onsuccess=()=>resolve(open.result);
  open.onerror=()=>reject(open.error);
 });
}
async function storedModel(key){
 const db=await modelDatabase();
 try{return await new Promise((resolve,reject)=>{
  const req=db.transaction('models','readonly').objectStore('models').get(key);
  req.onsuccess=()=>resolve(req.result||null);
  req.onerror=()=>reject(req.error);
 })}finally{db.close()}
}
async function saveModel(key,buffer){
 const db=await modelDatabase();
 try{await new Promise((resolve,reject)=>{
  const tx=db.transaction('models','readwrite');
  tx.objectStore('models').put(buffer,key);
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
 })}finally{db.close()}
}
async function getModel(gender){
 const key='anime-vrm-'+gender+'-1',cached=await storedModel(key).catch(()=>null);
 if(cached){inform('Character model loaded from offline storage');return cached}
 if(navigator.onLine===false)throw Error('Connect once to download the 3D character model; subsequent edits work offline.');
 inform('Downloading the '+gender+' 3D model once. It will be cached for offline editing…');
 const response=await fetch(MODEL_URLS[gender],{mode:'cors',cache:'force-cache'});
 if(!response.ok)throw Error('Model download failed ('+response.status+').');
 const bytes=await response.arrayBuffer();
 if(bytes.byteLength<100000||bytes.byteLength>35000000)throw Error('Model file failed size validation.');
 await saveModel(key,bytes).catch(e=>console.warn('Avatar cache:',e));
 return bytes;
}
function setCamera(){
 if(!camera)return;
 camera.position.set(Math.sin(rotation)*radius,1.06+tilt,Math.cos(rotation)*radius);
 camera.lookAt(0,0.96,0);
}
function initScene(){
 const THREE=window.THREE;
 scene=new THREE.Scene();
 scene.background=new THREE.Color('#17172d');
 camera=new THREE.PerspectiveCamera(34,1,.05,70);
 renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.outputEncoding=THREE.sRGBEncoding;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.22;
 scene.add(new THREE.HemisphereLight(0xe3edff,0x4d3550,1.25));
 const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(-2.8,4.5,3.6);scene.add(key);
 const rim=new THREE.DirectionalLight(0xa8c8ff,1.35);rim.position.set(2.5,3,-3);scene.add(rim);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(.9,48),new THREE.MeshBasicMaterial({color:0x657492,transparent:true,opacity:.20}));
 floor.rotation.x=-Math.PI/2;floor.position.y=.01;scene.add(floor);
 setCamera();resize();animate();
}
function resize(){
 if(!canvas||!renderer)return;
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
 if(viewSize.w===w&&viewSize.h===h)return;
 viewSize={w,h};camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
function animate(time=0){
 if(!active)return;
 if(!tick||time-tick>30){tick=time;resize();renderer?.render(scene,camera)}
 requestAnimationFrame(animate);
}
function clearModel(){
 if(!root)return;
 scene.remove(root);
 root.traverse(node=>{
  if(node.geometry?.dispose)node.geometry.dispose();
  const mats=Array.isArray(node.material)?node.material:[node.material];
  mats.forEach(m=>m?.dispose?.());
 });
 root=null;meshBase=new WeakMap();materialBase=new WeakMap();
}
function isTintTarget(name,kind){
 const s=String(name||'').toLowerCase();
 if(kind==='hair')return /hair|bang|pony|ahoge|twintail/.test(s);
 if(kind==='eye')return /iris|pupil/.test(s);
 if(kind==='skin')return /skin|face|body|hand|leg/.test(s)&&!/suit|dress|uniform|clothes|coat/.test(s);
 if(kind==='outfit')return /cloth|shirt|jacket|hood|suit|dress|skirt|pants|trouser|wear|outfit|blazer/.test(s);
 return false;
}
function resetAndTint(mesh){
 const parts=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 parts.forEach(mat=>{
  if(!mat?.isMaterial)return;
  if(!materialBase.has(mat))materialBase.set(mat,{color:mat.color?.clone(),roughness:mat.roughness});
  const source=materialBase.get(mat);
  if(mat.color&&source.color)mat.color.copy(source.color);
  const n=(mat.name||'')+' '+(mesh.name||'');
  let hex=null;
  if(isTintTarget(n,'hair'))hex=COLORS.hair[desired.hairColor];
  else if(isTintTarget(n,'eye'))hex=COLORS.eyes[desired.eyeColor];
  else if(isTintTarget(n,'skin'))hex=COLORS.skin[desired.skin];
  else if(isTintTarget(n,'outfit'))hex=COLORS.clothes[desired.outfit];
  if(hex&&mat.color){
   const target=new window.THREE.Color(hex);
   // Retain the material's texture/detail and gently steer its base color.
   mat.color.lerp(target,.76);
   mat.needsUpdate=true;
  }
 });
}
function bell(x,center,width){
 const t=(x-center)/width;
 return Math.exp(-t*t*2.3);
}
function updateShape(mesh){
 const geom=mesh.geometry,position=geom?.attributes?.position;
 if(!position||!mesh.isSkinnedMesh)return;
 const name=(mesh.name||'').toLowerCase();
 if(/hair|face|eye|teeth|tongue|eyebrow|lash/.test(name))return;
 let original=meshBase.get(mesh);
 if(!original){original=new Float32Array(position.array);meshBase.set(mesh,original)}
 if(original.length!==position.array.length)return;
 const hips={slender:-.11,balanced:0,curvy:.08,full:.13}[desired.hips]||0;
 const thigh={slender:-.09,natural:0,athletic:.05,full:.11}[desired.thighs]||0;
 const bust=desired.gender==='female'?({small:-.06,medium:0,full:.09,large:.15}[desired.bust]||0):0;
 const build={slender:-.055,average:0,athletic:.04,broad:.07,petite:-.04,curvy:.045}[desired.build]||0;
 let changed=false;
 for(let i=0;i<original.length;i+=3){
  const x=original[i],y=original[i+1],z=original[i+2];
  if(!Number.isFinite(x+y+z))continue;
  const hip=bell(y,.92,.22),leg=bell(y,.67,.24),chest=bell(y,1.28,.17);
  const side=clamp(Math.abs(x)/.16,0,1);
  const widthScale=1+build*.6+hip*hips+leg*thigh*.6+chest*bust*.24;
  const depthScale=1+build*.3+hip*hips*.44+leg*thigh*.5+chest*bust*.46*side;
  position.array[i]=x*clamp(widthScale,.85,1.2);
  position.array[i+1]=y;
  position.array[i+2]=z*clamp(depthScale,.88,1.2);
  changed=true;
 }
 if(changed){position.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingSphere()}
}
function applyAppearance(p){
 desired={...p};
 if(!root)return;
 root.traverse(node=>{
  if(node.isMesh){resetAndTint(node);updateShape(node)}
 });
 const height={petite:.96,average:1,tall:1.045}[p.height]||1;
 root.scale.y=(root.userData.baseScale||1)*height;
 inform('Live model · drag to rotate · pinch or use + / − to zoom');
}
function parseVRM(buffer){
 return new Promise((resolve,reject)=>{
  const loader=new window.THREE.GLTFLoader();
  loader.parse(buffer,'',gltf=>resolve(gltf.scene),reject);
 });
}
async function changeModel(gender){
 const current=++serial;
 clearModel();
 lastGender=gender;
 inform('Preparing live 3D character…');
 try{
  const data=await getModel(gender);
  if(current!==serial||!active)return;
  const model=await parseVRM(data);
  if(current!==serial||!active)return;
  const THREE=window.THREE;
  const bounds=new THREE.Box3().setFromObject(model);
  const size=bounds.getSize(new THREE.Vector3()),scale=1.78/Math.max(size.y,.01);
  model.position.x=-(bounds.min.x+size.x/2)*scale;
  model.position.y=-bounds.min.y*scale;
  model.position.z=-(bounds.min.z+size.z/2)*scale;
  model.scale.setScalar(scale);
  model.userData.baseScale=scale;
  model.rotation.y=Math.PI;
  root=model;scene.add(root);
  applyAppearance(desired);
 }catch(err){if(current===serial)inform('3D model unavailable: '+String(err.message||err).slice(0,150))}
}
function pinchDistance(){
 const p=[...pointers.values()];
 return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
}
function onPointerDown(e){
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 canvas.setPointerCapture(e.pointerId);
 if(pointers.size>=2){pinch={distance:pinchDistance(),radius};down=null}
 else down={x:e.clientX,y:e.clientY,rot:rotation,tilt};
}
function onPointerMove(e){
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size>=2&&pinch){
  radius=clamp(pinch.radius*pinch.distance/Math.max(20,pinchDistance()),1.35,4.3);
 }else if(down){
  rotation=down.rot-(e.clientX-down.x)*.012;
  tilt=clamp(down.tilt+(e.clientY-down.y)*.006,-.45,.42);
 }
 setCamera();
}
function onPointerUp(e){
 pointers.delete(e.pointerId);pinch=null;down=null;
 if(pointers.size===1){
  const p=[...pointers.values()][0];
  down={x:p.x,y:p.y,rot:rotation,tilt};
 }
}
function touchControls(){
 canvas.addEventListener('pointerdown',onPointerDown);
 canvas.addEventListener('pointermove',onPointerMove);
 canvas.addEventListener('pointerup',onPointerUp);
 canvas.addEventListener('pointercancel',onPointerUp);
 canvas.addEventListener('wheel',e=>{e.preventDefault();radius=clamp(radius+Math.sign(e.deltaY)*.25,1.35,4.3);setCamera()},{passive:false});
}
async function mount(target,p){
 host=target;desired={...p};active=true;
 if(mountPromise){if(root&&lastGender===desired.gender)applyAppearance(desired);else mountPromise.then(()=>changeModel(desired.gender));return mountPromise}
 mountPromise=(async()=>{
  await loadScript(scripts[0]);await loadScript(scripts[1]);
  if(!host||!active)return;
  host.querySelectorAll('.nf-avatar-canvas,.nf-avatar-overlay').forEach(el=>el.remove());
  canvas=document.createElement('canvas');canvas.className='nf-avatar-canvas';canvas.setAttribute('aria-label','Rotatable three-dimensional character preview');
  canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';
  host.appendChild(canvas);
  status=document.createElement('div');status.className='nf-avatar-overlay';
  status.setAttribute('role','status');status.style.cssText='position:absolute;bottom:8px;left:8px;right:8px;padding:5px;border-radius:8px;background:#090e1cb8;color:#edf3ff;font-size:11px;text-align:center;pointer-events:none';
  host.appendChild(status);
  touchControls();initScene();
  resizer=new ResizeObserver(resize);resizer.observe(host);
  await changeModel(desired.gender||'female');
 })().catch(err=>{inform('3D viewer failed to start: '+String(err.message||err));mountPromise=null});
 return mountPromise;
}
function update(p){
 desired={...p};
 if(!active||!renderer)return;
 if(lastGender!==p.gender)changeModel(p.gender);
 else applyAppearance(p);
}
function zoom(delta){radius=clamp(radius+delta,1.35,4.3);setCamera()}
function reset(){rotation=0;tilt=0;radius=2.55;setCamera()}
function pause(){active=false;serial++;pointers.clear();pinch=null;down=null;if(resizer){resizer.disconnect();resizer=null}if(renderer){renderer.dispose();renderer=null}clearModel();mountPromise=null;canvas=null;status=null;host=null}
window.NightFallLiveAvatar={mount,update,zoom,reset,pause,isReady:()=>Boolean(renderer&&root)};
})();