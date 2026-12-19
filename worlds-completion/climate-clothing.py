from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
# One deterministic weather choice per game hour, but weather fronts persist for several hours.
nf('simulation.js',"m.weather=['Clear','Rain','Storm',m.season==='Winter'?'Snow':'Fog'][Math.floor(rand(m)*4)];","""const weatherRoll=rand(m);if(w.genre!=='apocalypse')m.weather=['Clear','Rain','Storm',m.season==='Winter'?'Snow':'Fog'][Math.floor(weatherRoll*4)];else if(m.hour===1||m.hour%3===0){const desert=w.mapJourney?.map===1,storm=desert?.05:.16,rain=desert?.08:.30,fog=desert?.04:.19;m.weather=weatherRoll<storm?'Storm':weatherRoll<storm+rain?(m.season==='Winter'&&!desert?'Snow':'Rain'):weatherRoll<storm+rain+fog?'Fog':'Clear';}""")
nf('survival.js','function protection(s){','''// Wetness is retained for each carried clothing type, including when it is unequipped.
const wetWeight={torso:3,legs:2,feet:1.4,hands:.6,head:.8,base:1};
function garments(s){const a=state(s),c=C.state(s);if(!a.garmentWetness){a.garmentWetness={};for(const id of Object.values(c.equipped))if(weatherGear[id])a.garmentWetness[id]=clamp(a.wetness??0,0,100);}
return Object.entries(weatherGear).filter(([id])=>count(s.inventory,id)>0).map(([id,g])=>({id,slot:C.items[id].slot,worn:Object.values(c.equipped).includes(id),wet:a.garmentWetness[id]||0,warmth:g[0],resistance:g[1],condition:(C.condition(s,id)??100)/100}));}
function climateHour(s,indoors,warm,rain){const a=state(s),m=S.init(s.world),gs=garments(s),desert=s.world.mapJourney?.map===1,daylight=s.clock>=9&&s.clock<18;
const coat=gs.find(g=>g.worn&&g.slot==='torso'),dry=warm?32:indoors?18:desert&&m.weather==='Clear'?18:7;
for(const g of gs){const shield=g.slot==='base'?(coat?.resistance||0)*.9:0,exposure=g.worn&&!indoors&&!warm?rain*(1-g.resistance*g.condition)*(1-shield):0;
a.garmentWetness[g.id]=clamp(g.wet+(exposure>0?exposure:-dry*(g.worn?1:.45)),0,100);}
for(const id of Object.keys(a.garmentWetness))if(!count(s.inventory,id))delete a.garmentWetness[id];
let weighted=0,w=0,insulation=0;for(const g of gs.filter(g=>g.worn)){const wet=a.garmentWetness[g.id]||0,q=wetWeight[g.slot]||1;w+=q;weighted+=wet*q;insulation+=g.warmth*g.condition*(1-wet*.007);}
const uncovered=Math.max(0,7.5-w);let skin=clamp((a.skinWetness??a.wetness??0)+(indoors||warm||!rain?-dry:rain*(uncovered/7.5+.10)),0,100);a.skinWetness=skin;
a.wetness=clamp((weighted+skin*Math.max(1,uncovered))/(w+Math.max(1,uncovered)),0,100);
const cold=(m.season==='Winter'?1.7:m.season==='Autumn'?.5:0)+(m.weather==='Snow'?2.6:m.weather==='Rain'?1.4:m.weather==='Storm'?1.8:0)+(!daylight?(desert?1.6:.6):0),heat=daylight&&m.weather==='Clear'?(desert?(m.season==='Summer'?2.4:m.season==='Winter'?.5:1.8):m.season==='Summer'?.8:0):0;
const target=indoors?37:warm?37.2:37-Math.max(0,cold-insulation+a.wetness/80)+heat*(.7+Math.min(insulation,2.8)*.35);
m.needs.temperature=clamp((Number.isFinite(m.needs.temperature)?m.needs.temperature:37)*.65+target*.35,32,40);
if(m.needs.temperature>38){s.thirst=clamp(s.thirst-(desert?3:2),0,100);m.needs.energy=clamp(m.needs.energy-2,0,100);if(m.needs.temperature>39){s.hp=clamp(s.hp-1,0,100);if(s.hp===0)s.dead=true;}}
}
function protection(s){''')
nf('survival.js',"a.wetness=clamp(gear.wetness+(indoors||warm? -35:rain?rain*(1-gear.rain):-12),0,100);","""if(s.world.genre==='apocalypse')climateHour(s,indoors,!!warm,rain);else{
 a.wetness=clamp(gear.wetness+(indoors||warm? -35:rain?rain*(1-gear.rain):-12),0,100);""")
nf('survival.js','m.needs.temperature=clamp(prev+(target-prev)*.35,32,39);','m.needs.temperature=clamp(prev+(target-prev)*.35,32,39);}')
nf('survival.js',"(a.wetness===undefined||Number.isFinite(a.wetness)&&a.wetness>=0&&a.wetness<=100)&&","""(a.wetness===undefined||Number.isFinite(a.wetness)&&a.wetness>=0&&a.wetness<=100)&&(a.skinWetness===undefined||Number.isFinite(a.skinWetness)&&a.skinWetness>=0&&a.skinWetness<=100)&&(a.garmentWetness===undefined||a.garmentWetness&&typeof a.garmentWetness==='object'&&!Array.isArray(a.garmentWetness)&&Object.entries(a.garmentWetness).every(([id,v])=>Object.hasOwn(weatherGear,id)&&Number.isFinite(v)&&v>=0&&v<=100))&&""")
nf('survival.js','insulation+=g[0]*condition;rain+=g[1]*condition;',"insulation+=g[0]*condition*(s.world.genre==='apocalypse'?1-(state(s).garmentWetness?.[id]??state(s).wetness??0)*.007:1);rain+=g[1]*condition;")
nf('survival.js','medicalEffect,protection,mode','medicalEffect,protection,garments,mode')
nf('world-overhaul-ui.js',"para(p,'Temperature '+m.needs.temperature.toFixed(1)+' °C · Awake '+Math.floor(b.awake)+' h · Fatigue '+pct(b.fatigue));","""para(p,'Temperature '+m.needs.temperature.toFixed(1)+' °C · Awake '+Math.floor(b.awake)+' h · Fatigue '+pct(b.fatigue));
const wet=Survival.protection(s).wetness;if(wet>0)para(p,'Overall wetness '+pct(wet));const clothing=Survival.garments(s).filter(g=>g.worn);if(clothing.length){const d=document.createElement('details'),title=document.createElement('summary');title.textContent='Clothing condition and wetness';d.append(title);for(const g of clothing)para(d,Catalog.items[g.id].name+' · Condition '+pct(g.condition*100)+' · Wetness '+pct(g.wet));p.append(d);}""")
shutil.copyfile(src/'climate-clothing.test.cjs',Path('project/tests/climate-clothing.test.cjs'))
