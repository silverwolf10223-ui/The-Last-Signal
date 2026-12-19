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
