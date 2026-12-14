from pathlib import Path
import re
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a[:120]
 s=s.replace(a,b,1)
# Only one decode/parse job at any moment.
rep('function getAsset(id){','let assetQueue=Promise.resolve();function getAsset(id){')
rep('const promise=new Promise((resolve,reject)=>{','const promise=assetQueue.catch(()=>{}).then(()=>new Promise((resolve,reject)=>{')
rep('document.head.append(el)});assets.set(id,promise);','document.head.append(el)}));assetQueue=promise.catch(()=>{});assets.set(id,promise);')
# Constrain GPU and CPU workload at startup.
rep("powerPreference:'high-performance'","powerPreference:'low-power'")
rep('renderer.setPixelRatio(Math.min(1.35,devicePixelRatio||1));renderer.shadowMap.enabled=true;','renderer.setPixelRatio(Math.min(.85,devicePixelRatio||1));renderer.shadowMap.enabled=false;')
rep('t.anisotropy=4','t.anisotropy=1')
rep('i<1800','i<650')
rep('(L.urban?12:24)','(L.urban?6:10)')
rep('scene.add(resources);const status=',"scene.add(resources);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;api.onLoss?.()},{once:true});const status=")
rep("const root=new T.Group();scene.add(root);a={model,root,body:null,actions:{},action:null,loading:true};","const root=new T.Group();scene.add(root);const proxy=new T.Group();shape(proxy,sphereGeo,materials.cloth,0,1.58,0,.15,.20,.14);box(proxy,materials.blue,0,1.08,0,.34,.65,.24);for(const sign of [-1,1]){box(proxy,materials.dark,sign*.1,.39,0,.14,.72,.16);box(proxy,materials.cloth,sign*.25,1.03,0,.12,.54,.13);}root.add(proxy);a={model,root,proxy,body:null,actions:{},action:null,loading:true};")
rep('if(entities.get(id)!==a)return;','if(dead||entities.get(id)!==a)return;')
rep('root.add(body);a.body=body;','root.remove(a.proxy);root.add(body);a.body=body;')
# Shared NPC model on low-memory build; all ten are still selectable by player.
rep("models[([...npc.name].reduce((v,x)=>v+x.charCodeAt(0),0)%models.length)]","contactModels[st.world.genre]")
rep("if(e.hp<=0)return;const a=actor('enemy:'+i,'andre');","if(e.hp<=0)return;const a=actor('enemy:'+i,'andre');")
# Ensure only queued tree load follows actor loads, so player is prioritized.
rep("else if(!treeLoading){treeLoading=true;getAsset('pine').then(g=>{treeAsset=g;worldKey='';}).catch(e=>{status.error=e.message;treeLoading=true;});}","else if(!treeLoading&&ready){treeLoading=true;getAsset('pine').then(g=>{if(!dead){treeAsset=g;worldKey='';}}).catch(e=>{treeLoading=true;});}")
# Bound lifetime of inactive actors, skeletons, and the renderer.
rep('a.root.removeFromParent();entities.delete(id);','a.root.removeFromParent();a.mixer?.stopAllAction();a.mixer?.uncacheRoot(a.body);a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose()});entities.delete(id);')
rep('a.root.removeFromParent();a.mixer?.stopAllAction();entities.delete(id);','a.root.removeFromParent();a.mixer?.stopAllAction();a.mixer?.uncacheRoot(a.body);a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose()});entities.delete(id);')
# Dispose per-region materials for generated grass and terrain, not shared assets.
rep("mesh.receiveShadow=true;p.add(mesh);}","mesh.userData.localMaterial=true;mesh.receiveShadow=true;p.add(mesh);}")
rep("mesh.receiveShadow=true;p.add(mesh);}","mesh.userData.localMaterial=true;mesh.receiveShadow=true;p.add(mesh);}")
rep('o.geometry?.dispose()','{o.geometry?.dispose();if(o.userData.localMaterial)o.material?.dispose()}')
rep("dispose:()=>{renderer.dispose();canvas.remove()}","dispose:()=>{dead=true;for(const a of entities.values()){a.mixer?.stopAllAction();a.mixer?.uncacheRoot(a.body);a.body?.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose()});a.root.removeFromParent()}entities.clear();scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material])){for(const v of Object.values(m||{}))if(v?.isTexture)v.dispose();m?.dispose()}}});assets.clear();renderer.dispose();renderer.forceContextLoss();canvas.remove()}")
p.write_text(s)
root=Path('project/android/app/src/main/assets')
html=root/'index.html';s=html.read_text()
css="""
.nf-startup{position:fixed;inset:0;z-index:999;background:radial-gradient(ellipse at 50% 40%,#30433e,#0e171d 75%);display:grid;place-items:center;padding:20px;color:#eee7d7}.nf-startup[hidden]{display:none}.nf-start-card{width:min(480px,90vw);padding:25px;border:1px solid #d5b48066;background:#111b21e8;box-shadow:0 12px 44px #0008;border-radius:12px;text-align:center}.nf-brand{letter-spacing:4px;font:700 24px Georgia;color:#eee7d7}.nf-brand span{color:#d5b480}.nf-start-card h2{font:21px Georgia;margin:18px 0 8px}.nf-start-card p{font-size:13px;line-height:1.5}.nf-start-card progress{width:100%;height:11px;accent-color:#c6a66e}.nf-note{color:#a9bab6}.nf-start-card button{margin-top:8px}
"""
assert '</style>' in s
html.write_text(s.replace('</style>',css+'</style>',1))
(root/'visual/bootstrap.js').write_text(Path('worlds-stability/bootstrap.js').read_text())
