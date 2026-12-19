from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
p=r/'presentation.js'
nf(p,"const steps={interior:[.10,420,105,.72],","const steps={interior:[.10,420,105,.72],tile:[.12,2200,140,.73],concrete:[.11,1150,108,.69],woodFloor:[.16,650,82,.76],desert:[.15,1280,75,.72],")
nf(p,"function stepSurface({indoors=false,swimming=false,theme='',x=0,z=0,road=null}={}){if(indoors)return 'interior';if(swimming||theme==='wetland'&&x>7)return 'wet';if(road===true||road===null&&(Math.abs(x)<2||Math.abs(z+4)<2))return 'road';if(theme==='snow')return 'snow';if(['forest','grove'].includes(theme))return 'forest';return 'soil';}","""function stepSurface({indoors=false,floor='',swimming=false,theme='',weather='',x=0,z=0,road=null}={}){
 if(swimming)return 'wet';if(indoors)return ({tile:'tile',concrete:'concrete',wood:'woodFloor'})[floor]||'interior';
 if(weather==='Snow'||theme==='snow')return 'snow';if(theme==='wetland'&&x>7)return 'wet';
 if(road===true||road===null&&(Math.abs(x)<2||Math.abs(z+4)<2))return 'road';
 if(['forest','grove'].includes(theme))return 'forest';if(['desert','dunes','badlands','scrub','mesa','scrubland','oasis'].includes(theme))return 'desert';return 'soil';
}
function surfaceAt(s){const q=s.world.mapJourney,exp=root.WorldExpedition?.active(s),room=root.WorldExpeditionInterior?.current(s),localRoom=root.Immersion?.room(s),sim=root.Simulation?.init(s.world),map=root.WorldMapScenery,chunks=root.WorldChunks;
 const theme=exp&&q&&map&&chunks?map.theme(q.map,Math.floor(s.x/chunks.SIZE),Math.floor(s.z/chunks.SIZE),q.seed):root.Immersion?.layout(s)?.theme||'';
 const road=exp&&q&&map?map.road(s.x,s.z,q.map,q.seed)<map.roadWidth(q.map):null;
 return {indoors:!!(room||localRoom),floor:room?.style?.floor||({home:'wood',hospital:'tile',military:'concrete',industrial:'concrete'})[localRoom?.kind]||'',swimming:!!sim?.swim?.active,theme,weather:sim?.weather,x:s.x,z:s.z,road};
}
function surfaceNoise(s){return ({interior:1,tile:1.12,concrete:1,woodFloor:1.24,desert:.89,road:1,forest:1.18,snow:.78,wet:1.16,soil:.92})[stepSurface(surfaceAt(s))]||1;}""")
nf(p,"case 'interior':v=.65*heel*Math.sin(p*94)+.24*r*toe;break;","""case 'interior':v=.65*heel*Math.sin(p*94)+.24*r*toe;break;
case 'tile':v=.42*heel*Math.sin(p*245)+.32*r*(heel+toe)+.13*Math.sin(p*362)*Math.exp(-7*p);break;
case 'concrete':v=.45*r*heel+.22*r*toe+.22*Math.sin(p*140)*heel;break;
case 'woodFloor':v=.48*Math.sin(p*78)*heel+.27*r*toe+.25*Math.sin(p*(56+k*9)+p*p*25)*pulse(.46,.23);break;
case 'desert':v=r*(.36*heel+.28*toe+.18*pulse(.38,.23))*(.78+.22*Math.sin(p*(90+k*8))**2);break;""")
nf(p,"function noiseSample(kind,t,random){","function noiseSample(kind,t,random,variant=0){")
nf(p,"if(kind==='foot'){","""if(kind==='infected'){const k=(variant%4+4)%4,env=Math.sin(Math.PI*p)**.65,breath=.6+.4*Math.sin(p*19+k)**2,phase=(80+k*11)*p+13*Math.sin(p*3.1+k*.6);const rasp=(.47*Math.sin(phase)+.20*Math.sin(phase*2.09)+.11*Math.sin(phase*3.1)+.22*r)*breath;return Math.max(-1,Math.min(1,rasp*env));}if(kind==='foot'){""")
nf(p,"const api={stepSurface,stepSample,","const api={stepSurface,surfaceAt,surfaceNoise,stepSample,")
p=r/'expedition-threats.js'
nf(p,"function restore(s){","""// Sound can be heard through a wall even when its source is not rendered. Never
// include a record from a different region, a corpse or a stale duplicate live actor.
function audible(s,range=10){if(!active(s)||!Number.isFinite(range)||range<=0)return [];const q=s.world.mapJourney,prefix='wt:'+q.map+':',seen=new Set((s.enemies||[]).map(e=>e.id)),r=Math.min(16,range),sources=[];
 for(const [id,e] of Object.entries(s.world.expeditionThreats?.records||{}))if(id.startsWith(prefix)&&!seen.has(id)&&e.hp>0&&!e.looted&&Math.abs(e.x-s.x)<r&&Math.abs(e.z-s.z)<r&&Math.hypot(e.x-s.x,e.z-s.z)<r)sources.push(actorRecord(id,e));
 return sources.sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z)).slice(0,8);
}
function restore(s){""")
nf(p,"const api={kindAt,birth,migrate,breach,","const api={kindAt,birth,migrate,breach,audible,")
p=r/'world-overhaul.js'
# Both the original and default-argument versions are valid earlier renderer snapshots.
if "function audioCue(s,f){" in p.read_text():nf(p,"function audioCue(s,f){","function audioCue(s,f={x:0,z:-1}){")
nf(p,"function audioCue(s,f={x:0,z:-1}){const e=(s.enemies||[]).filter(e=>e.hp>0&&canSee(s,e)&&Math.hypot(s.x-e.x,s.z-e.z)<14).sort((a,b)=>Math.hypot(s.x-a.x,s.z-a.z)-Math.hypot(s.x-b.x,s.z-b.z))[0];if(!e)return null;const dx=e.x-s.x,dz=e.z-s.z,d=Math.max(.01,Math.hypot(dx,dz)),l=Math.hypot(f?.x||0,f?.z||0)||1;return {pan:clamp((dx*-f.z+dz*f.x)/(d*l),-1,1),volume:clamp(1-d/14,0,1)};}","""function audioCue(s,f){
 const fx=Number.isFinite(f?.x)?f.x:0,fz=Number.isFinite(f?.z)?f.z:-1,l=Math.hypot(fx,fz)||1;let best=null;
 const candidates=[...(s.enemies||[]),...(root.WorldExpeditionThreats?.audible?.(s,10)||[])],floor=s.world.expeditionInterior?.floor??0;
 for(const e of candidates){if(!(e.hp>0)||e.looted)continue;const dx=e.x-s.x,dz=e.z-s.z,d=Math.max(.01,Math.hypot(dx,dz));if(d>=14)continue;
  // A blocked line of sight muffles audio rather than making nearby infected silent.
  const separated=!canSee(s,e),otherFloor=e.nfInside&&Math.abs((e.nfInsideFloor??0)-floor)>0,occluded=separated||root.CombatV2?.los(s,e)===false;
  const range=otherFloor?6:occluded?9:14,volume=clamp(1-d/range,0,1)*(otherFloor?.22:occluded?.39:1);
  if(volume<=0||best&&best.volume>=volume)continue;
  const variant=({shambler:1,runner:2,armored:3,infectedWorker:1})[e.nfKind]||0;
  best={pan:clamp((dx*-fz+dz*fx)/(d*l),-1,1),volume,occluded,filter:otherFloor?110:occluded?170:680,duration:variant===2?.40:.62,variant};
 }
 return best;
}""")
p=r/'presentation-ui.js'
nf(p,"P.noiseSample(kind,i/n,Math.random()*2-1)","P.noiseSample(kind,i/n,Math.random()*2-1,variant)")
nf(p,'if(cue)noise(.38,"effects",.13*cue.volume,315,"infected",0,cue.pan);','if(cue)noise(cue.duration,"effects",.20*cue.volume,cue.filter,"infected",cue.variant,cue.pan);')
a="const expedition=WorldExpedition.active(s),q=s.world.mapJourney,options={indoors:!!room,swimming:sim.swim?.active,theme:expedition?WorldMapScenery.theme(q.map,Math.floor(s.x/WorldChunks.SIZE),Math.floor(s.z/WorldChunks.SIZE),q.seed):Immersion.layout(s).theme,x:s.x,z:s.z,road:expedition?WorldMapScenery.road(s.x,s.z,q.map,q.seed)<WorldMapScenery.roadWidth(q.map):null},surface=P.stepSurface(options)"
nf(p,a,"const options=P.surfaceAt(s),surface=P.stepSurface(options)")
nf(p,"const a=P.ambientProfile(Immersion.layout(s).theme,!!Immersion.room(s));","const a=P.ambientProfile(P.surfaceAt(s).theme,!!room);")
nf(p,"indoors:!!Immersion.room(s),weather:Simulation.init(s.world).weather","indoors:!!room,weather:Simulation.init(s.world).weather")
nf(r/'movement.js',"*([\"walk\",\"sprint\",\"crouch\"\u005d.includes(kind)&&root.WorldOverhaul?.profile(s).trait===\"Quiet\"?.75:1),kind,until:","*([\"walk\",\"sprint\",\"crouch\"].includes(kind)&&root.WorldOverhaul?.profile(s).trait===\"Quiet\"?.75:1)*(['walk','sprint','crouch'].includes(kind)?root.WorldPresentation?.surfaceNoise?.(s)??1:1),kind,until:")
shutil.copyfile(src/'acoustic-world.test.cjs',Path('project/tests/acoustic-world.test.cjs'))
