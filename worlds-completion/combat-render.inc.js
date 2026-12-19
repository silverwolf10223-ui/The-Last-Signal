function cachePose(a){const V=window.WorldVisualGear;if(a.poseBody!==a.body){a.poseBody=a.body;a.poseBones=[];a.body.traverse(o=>{if(o.isBone){const role=V.boneRole(o.name);if(role)a.poseBones.push({bone:o,role});}});}if(a.nfJointBody!==a.body){a.nfJointBody=a.body;a.nfSpine=null;a.nfHand=null;a.nfForearm=null;a.body.traverse(b=>{if(!b.isBone)return;const n=b.name.toLowerCase().replace(/[^a-z0-9]/g,'');if(!a.nfSpine&&/(spine1|spine2|chest)$/.test(n))a.nfSpine=b;if(/righthand$|bip01rhand$/.test(n))a.nfHand=b;if(/rightforearm$|rightlowerarm$|bip01rforearm$/.test(n))a.nfForearm=b;});}}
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
 function trackHeldWeapon(a,view){if(!a.heldWeapon||!a.body)return;cachePose(a);const p=a.nfHand,b=a.nfForearm;if(!p||!b){a.heldWeapon.visible=false;return;}a.heldWeapon.visible=true;
 const at=p.getWorldPosition(new T.Vector3()),elbow=b.getWorldPosition(new T.Vector3()),dir=at.clone().sub(elbow).normalize(),worldOrigin=a.root.worldToLocal(at.clone()),end=a.root.worldToLocal(at.clone().add(dir)).sub(worldOrigin).normalize();
 a.heldWeapon.position.copy(worldOrigin);a.heldWeapon.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),end);status.heldWeapon={id:a.heldId,parts:a.heldWeapon.children.length,hand:p.name};
 }
