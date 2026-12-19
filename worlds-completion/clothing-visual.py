from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
nf(r/'appearance.js','function materialProfile(name,mesh){','''// Quantized survival surface state: render changes when meaningful, not on every animation frame.
function survivalClothing(s){if(s.world.genre!=='apocalypse')return {};const c=s.world.catalog||{},a=s.world.survival||{},out={};for(const slot of ['torso','legs','feet','hands','head','base']){const id=c.equipped?.[slot];if(!id||!(s.inventory[id]>0))continue;const q=v=>Math.max(0,Math.min(100,Math.round(v/10)*10));out[slot]={id,wet:q(a.garmentWetness?.[id]??a.wetness??0),condition:q(c.durability?.[id]??100)};}return out;}
function clothingFinish(snapshot,name,mesh){const n=(String(name)+' '+String(mesh)).toLowerCase();if(/skin|face|hair|eyelash|eyebrow/.test(n))return null;const slot=/shoe|boot/.test(n)?'feet':/trouser|pants|denim|jean/.test(n)?'legs':/glove/.test(n)?'hands':/hat|helmet/.test(n)?'head':/shirt|tee|outfit|cloth|jacket|top/.test(n)?'torso':null;if(!slot||!snapshot[slot])return null;const g=snapshot[slot],wet=g.wet/100,wear=1-g.condition/100;return {slot,wet:g.wet,condition:g.condition,tint:[1-wet*.27-wear*.13,1-wet*.30-wear*.15,1-wet*.32-wear*.20],roughness:wear*.10-wet*.21};}
function materialProfile(name,mesh){''')
nf(r/'appearance.js',"/shirt|tee|trousers|outfit|cloth|jacket|pants/.test(n)","/shirt|tee|trousers|outfit|cloth|jacket|pants|shoe|boot|glove/.test(n)")
nf(r/'appearance.js','conditionProfile,campaignModels','conditionProfile,survivalClothing,clothingFinish,campaignModels')
p=Path('project/tools/visual-runtime.mjs')
nf(p,"p=A.get(st),condition=A.condition(st),key=JSON.stringify([p,condition]);","p=A.get(st),condition=A.condition(st),survival=A.survivalClothing(st),key=JSON.stringify([p,condition,survival]);")
nf(p,"surface={hair:0,clothing:0,eyes:0};player.appearanceBones=[];","surface={hair:0,clothing:0,eyes:0},finishStatus={state:survival,materials:0,wet:0,worn:0};player.appearanceBones=[];")
nf(p,"mat.roughness=Math.min(1,profile.roughness+f.roughness);}","""mat.roughness=Math.min(1,profile.roughness+f.roughness);const finish=A.clothingFinish(survival,mat.name,o.name);if(finish){mat.color.multiply(new T.Color().setRGB(...finish.tint));mat.roughness=Math.max(.25,Math.min(1,mat.roughness+finish.roughness));finishStatus.materials++;if(finish.wet>0)finishStatus.wet++;if(finish.condition<100)finishStatus.worn++;}}""")
nf(p,"status.appearanceCapabilities=caps;status.appearanceSurfaceMaterials=surface;","status.appearanceCapabilities=caps;status.appearanceSurfaceMaterials=surface;status.clothingFinish=finishStatus;")
shutil.copyfile(src/'clothing-visual.test.cjs',Path('project/tests/clothing-visual.test.cjs'))
