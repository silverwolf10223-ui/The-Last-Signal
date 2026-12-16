// Original lightweight outer garments, attached to the existing animated pelvis.
// Base clothing is retained. The outer layer is not a replacement skinned clothing asset.
const nfWardrobeProfiles={
 'utility-wrap':{color:0x71604a,length:.225,flare:.044,pleat:.003,rag:0,asym:.018},
 'pleated-skirt':{color:0x3e454b,length:.27,flare:.066,pleat:.013,rag:0,asym:0},
 'weathered-skirt':{color:0x565348,length:.29,flare:.050,pleat:.005,rag:.028,asym:0},
 'field-skirt':{color:0x686c51,length:.255,flare:.035,pleat:.003,rag:0,asym:0},
 'long-skirt':{color:0x50433b,length:.385,flare:.100,pleat:.006,rag:0,asym:0},
 'asymmetric-skirt':{color:0x704b49,length:.29,flare:.069,pleat:.006,rag:0,asym:.060}
};
function clearWardrobe(model){
 const old=model?.userData.nfWardrobeGroup;if(!old)return;
 old.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 old.removeFromParent();delete model.userData.nfWardrobeGroup;
}
function applyWardrobe(model,style,condition='clean',color='original'){
 if(!model)return false;
 const key=[style,condition,color].join(':');if(model.userData.nfWardrobeKey===key)return !!model.userData.nfWardrobeGroup;
 clearWardrobe(model);model.userData.nfWardrobeKey=key;
 const profile=nfWardrobeProfiles[style];if(!profile)return false;
 let hip=null;model.traverse(o=>{if(o.isBone&&!hip&&/(?:hips|pelvis)$/i.test(o.name.replace(/[^a-z0-9]/gi,'')))hip=o;});
 if(!hip)return false;
 model.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(model),scale=model.getWorldScale(new T.Vector3()),h=(b.max.y-b.min.y)/Math.max(.00001,Math.abs(scale.y));if(!Number.isFinite(h)||h<=0)return false;
 const center=model.worldToLocal(hip.getWorldPosition(new T.Vector3())),matrix=new T.Matrix4().copy(hip.matrixWorld).invert().multiply(model.matrixWorld);
 const group=new T.Group();group.name='Wardrobe: '+style;hip.add(group);model.userData.nfWardrobeGroup=group;
 const f=window.WorldAppearance.conditionProfile(condition),base=new T.Color(color==='original'?profile.color:color).multiply(new T.Color(f.color));
 function cloth(dark=1){
  const m=new T.MeshStandardMaterial({color:base.clone().multiplyScalar(dark),roughness:Math.min(1,.84+f.roughness),side:T.DoubleSide,vertexColors:true});
  m.userData.nfOwnedMaterial=true;
  m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 nfClothUV;').replace('#include <uv_vertex>','#include <uv_vertex>\nnfClothUV=uv;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 nfClothUV;').replace('#include <color_fragment>','#include <color_fragment>\nfloat nfThread=sin(nfClothUV.x*1056.)*sin(nfClothUV.y*682.);diffuseColor.rgb*=1.+nfThread*.022;');};
  m.customProgramCacheKey=()=> 'nf-wardrobe-weave-v2';return m;
 }
 const N=72;
 function surface(start,end,offset,material,seam){
  const R=seam?2:16,vertices=[],colors=[],uvs=[],indices=[];
  for(let j=0;j<=R;j++){const t=start+(end-start)*j/R;for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,fold=profile.pleat*Math.cos(a*12)*t,rag=profile.rag*(.5+.5*Math.sin(a*7+1.1))*t*t*t;
   const rx=h*(.117+profile.flare*t+fold+offset),rz=h*(.086+profile.flare*.67*t+fold+offset),y=center.y+h*(.068-t*profile.length+rag+profile.asym*Math.sin(a+.5)*t*t);
   const v=new T.Vector3(center.x+rx*Math.cos(a),y,center.z+rz*Math.sin(a)).applyMatrix4(matrix);vertices.push(v.x,v.y,v.z);uvs.push(i/N,t);
   const wear=condition==='clean'?0:.04*Math.sin(a*8+t*12)*Math.sin(a*3-t*7),line=(i%18===0?.07:0),shade=Math.max(.65,.91+.07*Math.cos(a*12)*t+.018*Math.sin(i*2.3+j*1.4)+wear-line+(seam?.03:0));colors.push(shade,shade,shade);
  }}
  for(let j=0;j<R;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);mesh.userData.nfOwnedGeometry=true;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);
 }
 surface(0,1,0,cloth(),false);
 surface(0,.12,.003,cloth(.68),true);
 surface(.96,1,.002,cloth(.83),true);
 return true;
}
