from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:120]);p.write_text(s.replace(a,b,1))
p=r/'world-overhaul.js'
nf(p,"function fog(s){if(indoor(s))return {indoor:true,range:body(s).light?10:6,clear:0,density:0};","""function flashlightOn(s){return isApoc(s)&&s.inventory.flashlight>0&&body(s).light===true;}
function lightProfile(s){const loc=location(s),torch=flashlightOn(s);if(!loc)return {dark:false,powered:false,torch,range:55,close:4.5};
 const powered=!isApoc(s)||power(s,state(s).places[loc.key]),dark=!powered;
 return {powered,dark,torch,range:dark?(torch?10:4.5):14,close:4.5};
}
function litAt(s,x,z,f){const q=lightProfile(s);if(!q.dark)return true;const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz);if(d<=q.close)return true;if(!q.torch||d>q.range)return false;if(!f)return true;const l=Math.hypot(f.x,f.z);return l>.01&&(dx*f.x+dz*f.z)/(d*l)>.45;}
function fog(s){if(indoor(s)){const light=lightProfile(s);return {indoor:true,range:light.range,clear:0,density:0,dark:light.dark,torch:light.torch};}""")
nf(p,"if(root.WorldExpeditionInterior?.partitionClear?.(s,e.x,e.z)===false)return false;if(d<=3.2)return true;","if(root.WorldExpeditionInterior?.partitionClear?.(s,e.x,e.z)===false||!litAt(s,e.x,e.z,f))return false;if(d<=3.2)return true;")
nf(p,"function audioCue(s,f){","function propVisible(s,x,z,f){return explored(s,x,z)&&litAt(s,x,z,f);}\nfunction audioCue(s,f){")
nf(p,"if(!s.inventory.flashlight)return false;const a=body(s);a.light=!a.light;return true;","if(s.dead||!s.inventory.flashlight)return false;const a=body(s);a.light=!a.light;return true;")
nf(p,"const api={securityKey,","const api={flashlightOn,lightProfile,propVisible,securityKey,")
nf(r/'catalog.js',"s.inventory[id]-=n;const a=items[id],loaded=", "s.inventory[id]-=n;if(id==='flashlight'&&!has(s,id)&&s.world.overhaul?.body)s.world.overhaul.body.light=false;const a=items[id],loaded=")
nf(r/'world-overhaul-ui.js',"b.light?'Turn flashlight off':'Turn flashlight on'","O.flashlightOn(s)?'Turn flashlight off':'Turn flashlight on'")
p=Path('project/tools/visual-runtime.mjs')
nf(p,"const flashlight=new T.PointLight(0xffe4ba,0,10,1.7);scene.add(sun,sun.target,hemi,ambient,flashlight);","const flashlight=new T.SpotLight(0xffe4ba,0,12,Math.PI/5,.45,1.3);scene.add(sun,sun.target,hemi,ambient,flashlight,flashlight.target);")
nf(p,"function updateRoomSearch(st){","function updateRoomSearch(st,facing){")
nf(p,"if(q)o.visible=window.WorldOverhaul.explored(st,q.x,q.z);","if(q)o.visible=window.WorldOverhaul.propVisible(st,q.x,q.z,facing);")
nf(p,"updateRoomSearch(st);syncBlood","updateRoomSearch(st,view.facing);syncBlood")
nf(p,"flashlight.intensity=window.WorldOverhaul?.body(st).light?18:0;flashlight.position.copy(player.root.position);flashlight.position.y+=1.3;","""const torch=window.WorldOverhaul?.flashlightOn(st)===true,face=Number.isFinite(view.facing?.x)&&Number.isFinite(view.facing?.z)?view.facing:{x:0,z:-1},fl=Math.hypot(face.x,face.z)||1;flashlight.intensity=torch?23:0;flashlight.position.copy(player.root.position);flashlight.position.y+=1.35;flashlight.target.position.set(st.x+face.x/fl*7,player.root.position.y+.35,st.z+face.z/fl*7);flashlight.target.updateMatrixWorld(true);""")
# Outdoor fill must never overwrite unpowered expedition interiors.
nf(p,"if(!open){\n   const daylight=sky.day;","if(!nfIndoor){\n   const daylight=sky.day;")
nf(p,"status.lighting={day:sky.day,twilight:sky.twilight,","status.lighting={dark,flashlight:torch,flashlightCone:torch?flashlight.angle:0,fill:hemi.intensity+ambient.intensity,day:sky.day,twilight:sky.twilight,")
shutil.copyfile(src/'dark-interiors.test.cjs',Path('project/tests/dark-interiors.test.cjs'))
