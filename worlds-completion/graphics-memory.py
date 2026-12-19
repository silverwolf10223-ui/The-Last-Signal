from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
nf(r/'render-options.js',"function modelTextureLimit(mode){","""function effectiveModelTextureBudget(requested,session,pressure){const value=modelBudgets.includes(requested)?requested:'512';const cap=modelBudgets.includes(session)?session:pressure?'256':'original';const n=x=>x==='original'?Infinity:Number(x);return n(value)<=n(cap)?value:cap;}
function modelTextureLimit(mode){""")
nf(r/'render-options.js','setModelTextureBudget,modelTextureLimit};','setModelTextureBudget,effectiveModelTextureBudget,modelTextureLimit};')
p=Path('project/tools/visual-runtime.mjs')
s=p.read_text();a=s.index('let nfBudgetMode=null;');b=s.index("const models=['ethan'",a)
s=s[:a]+(src/'graphics-memory.inc.js').read_text()+'\n'+s[b:];p.write_text(s)
nf(p,'function start(api){const canvas=', 'function start(api){ensureAssetBudget();const canvas=')
a="const freed=new WeakSet(),release=o=>{if(o&&typeof o.dispose==='function'&&!freed.has(o)){freed.add(o);o.dispose();}};window.WorldPerformance.retireCache(assets,assetQueue,g=>{g?.scene?.traverse(o=>{if(o.isSkinnedMesh)release(o.skeleton);if(o.isMesh){release(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material])){for(const v of Object.values(m||{}))if(v?.isTexture)release(v);release(m);}}});}).catch(()=>{});"
# On a clean reconstruction the earlier recovery patch also inserts a stats reset.
# Retire that entire legacy disposal region rather than matching a local variant.
s=p.read_text();i=s.index("const freed=new WeakSet(),release=o=>");j=s.index(".catch(()=>{});",i)+len(".catch(()=>{});")
assert "window.WorldPerformance.retireCache(assets,assetQueue,g=>" in s[i:j]
p.write_text(s[:i]+"retireAssetGeneration();"+s[j:])
# Low pressure threshold at startup already triggers a session cap. Make the diagnostics label reflect the actual decoder mode.
nf(r/'admin-report.js',"modelTextureBudget:window.NFSessionTextureBudget||s.world.modelTextureBudget||'512',","modelTextureBudget:visual.modelTextureBudget?.mode||window.WorldRenderOptions?.effectiveModelTextureBudget(s.world.modelTextureBudget,window.NFSessionTextureBudget,window.NFPressureMode)||'512',")
shutil.copyfile(src/'graphics-memory.test.cjs',Path('project/tests/graphics-memory.test.cjs'))
