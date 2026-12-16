// Original low-poly layered garments, fitted to a rig's pelvis. Base clothing stays intact.
function clearWardrobe(model){
 const old=model?.userData.nfWardrobeGroup;if(!old)return;
 old.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 old.removeFromParent();delete model.userData.nfWardrobeGroup;
}
function applyWardrobe(model,style,condition='clean'){
 if(!model)return false;
 const key=style+':'+condition;if(model.userData.nfWardrobeKey===key)return !!model.userData.nfWardrobeGroup;
 clearWardrobe(model);model.userData.nfWardrobeKey=key;
 if(!['utility-wrap','pleated-skirt','weathered-skirt'].includes(style))return false;
 let hip=null;model.traverse(o=>{if(o.isBone&&!hip&&/(?:hips|pelvis)$/i.test(o.name.replace(/[^a-z0-9]/gi,'')))hip=o;});
 if(!hip)return false;
 model.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(model),scale=model.getWorldScale(new T.Vector3()),h=(b.max.y-b.min.y)/Math.max(.00001,Math.abs(scale.y));if(!Number.isFinite(h)||h<=0)return false;
 const center=model.worldToLocal(hip.getWorldPosition(new T.Vector3())),matrix=new T.Matrix4().copy(hip.matrixWorld).invert().multiply(model.matrixWorld);
 const group=new T.Group();group.name='Wardrobe: '+style;hip.add(group);model.userData.nfWardrobeGroup=group;
 const f=window.WorldAppearance.conditionProfile(condition),material=new T.MeshStandardMaterial({color:new T.Color(style==='utility-wrap'?0x71604a:style==='pleated-skirt'?0x3e454b:0x565348).multiply(new T.Color(f.color)),roughness:Math.min(1,.84+f.roughness),side:T.DoubleSide,vertexColors:true});
 material.userData.nfOwnedMaterial=true;
 const N=48,R=8,vertices=[],colors=[],indices=[];
 for(let j=0;j<=R;j++){const t=j/R;for(let i=0;i<=N;i++){
  const a=i/N*Math.PI*2,pleat=(style==='pleated-skirt'?.009:.003)*Math.cos(a*12)*t,rag=style==='weathered-skirt'?.024*h*(.5+.5*Math.sin(a*7+1.1))*t*t*t:0;
  const rx=h*(.117+.045*t+pleat),rz=h*(.086+.030*t+pleat),y=center.y+h*(.068-t*(style==='utility-wrap'?.225:.29))+rag;
  const v=new T.Vector3(center.x+rx*Math.cos(a),y,center.z+rz*Math.sin(a)).applyMatrix4(matrix);vertices.push(v.x,v.y,v.z);
  const shade=.89+.09*Math.cos(a*12)*t+.025*Math.sin(i*2.3+j*1.4);colors.push(shade,shade,shade);
 }}
 for(let j=0;j<R;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();const skirt=new T.Mesh(geometry,material);skirt.userData.nfOwnedGeometry=true;skirt.castShadow=true;skirt.receiveShadow=true;skirt.frustumCulled=false;group.add(skirt);
 return true;
}
