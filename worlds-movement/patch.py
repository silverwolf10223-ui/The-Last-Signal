from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text()
 assert a in s,(str(p),a[:180])
 p.write_text(s.replace(a,b,1))
p=r/'render.js'
# Touch-down is neutral. Only subsequent drag defines direction.
edit(p,"let pointer=null;function joystick(e){const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,rad=r.width*.34,len=Math.hypot(dx,dy),factor=Math.min(1,rad/Math.max(1,len));touch=[dx*factor/rad,dy*factor/rad];stick.style.transform=\x60translate(\x24{dx*factor}px,\x24{dy*factor}px)\x60;}","let pointer=null,padOrigin=null;function joystick(e){if(!padOrigin)return;const r=pad.getBoundingClientRect(),dx=e.clientX-padOrigin.x,dy=e.clientY-padOrigin.y,rad=r.width*.34,len=Math.hypot(dx,dy),dead=rad*.14,factor=Math.min(1,Math.max(0,len-dead)/Math.max(1,rad-dead));touch=len>dead?[dx/len*factor,dy/len*factor]:[0,0];stick.style.transform=\x60translate(\x24{touch[0]*rad}px,\x24{touch[1]*rad}px)\x60;}")
edit(p,"pointer=e.pointerId;pad.setPointerCapture(pointer);joystick(e)","pointer=e.pointerId;padOrigin={x:e.clientX,y:e.clientY};touch=[0,0];pad.setPointerCapture(pointer)")
edit(p,"pointer=null;touch=[0,0];stick.style.transform='';","pointer=null;padOrigin=null;touch=[0,0];motion=0;stick.style.transform='';")
# The same camera heading is used in all modes. Facing comes from accepted movement,
# not requested input (which can be blocked by world collision).
edit(p,"let angle=(sim.camera==='first-person'?0:Math.PI/4)+yaw","let angle=Math.PI/4+yaw")
edit(p,"const requested=Math.hypot(dx,dz);if(requested>.08){facing={x:dx/requested,z:dz/requested};motion=Math.min(1,motion+dt*9);dx=facing.x*Math.min(requested,motion);dz=facing.z*Math.min(requested,motion);}else{motion=0;dx=dz=0;}","const requested=Math.hypot(dx,dz),priorMotion=motion;if(requested>.08){const magnitude=Math.min(requested,1,priorMotion+dt*9);dx=dx/requested*magnitude;dz=dz/requested*magnitude;}else{dx=dz=0;}const ox=s.x,oz=s.z;")
edit(p,"stride+=dt*motion*11;Immersion.move(s,dx,dz,dt*Expansion.speed(s.world,s)*(sim.jail?0:sim.stealth.active?.5:sim.swim.active?.6:1)*(dodgeTime>0?2.8:window.NFOptions?.sprint()?1.45:1));","Immersion.move(s,dx,dz,dt*Expansion.speed(s.world,s)*(sim.jail?0:sim.stealth.active?.5:sim.swim.active?.6:1)*(dodgeTime>0?2.8:window.NFOptions?.sprint()?1.45:1));const ax=s.x-ox,az=s.z-oz,actual=Math.hypot(ax,az);motion=actual>1e-6?Math.min(1,actual/Math.max(.001,4*dt)):0;if(actual>1e-6)facing={x:ax/actual,z:az/actual};stride+=dt*motion*11;")
p=Path('project/tools/visual-runtime.mjs')
# Prevent cross-fading between different clip translation origins, including
# Rocketbox/Bip01 naming. Preserve vertical pelvis bob along world up.
edit(p,"function actor(id,model,allowLoad=true){","""function stationaryClip(clip,body){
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
 function actor(id,model,allowLoad=true){""")
edit(p,"window.NFQuality.inPlace(c.clone())","stationaryClip(c,body)")
# Movement and facing must agree on the first frame of a start or reversal.
edit(p,"player.root.rotation.y+=diff*Math.min(1,dt*18);","if(view.motion>.001&&(player.action===player.actions.idle||Math.abs(diff)>.45))player.root.rotation.y=dest;else player.root.rotation.y+=diff*Math.min(1,dt*18);")
edit(p,"view.motion>.05?(window.NFOptions?.sprint()&&player.actions.run?'run':'walk'):'idle'","view.motion>.001?(window.NFOptions?.sprint()&&player.actions.run?'run':'walk'):'idle'")
edit(p,"else camera.position.lerp(target,1-Math.exp(-dt*18));","else camera.position.copy(target);")
edit(p,"status.pixelRatio=renderer.getPixelRatio();","status.playerMotion={x:st.x,z:st.z,visualX:player.root.position.x,visualZ:player.root.position.z,heading:player.root.rotation.y,facingX:view.facing.x,facingZ:view.facing.z,motion:view.motion,animation:player.action?.getClip()?.name};status.pixelRatio=renderer.getPixelRatio();")
