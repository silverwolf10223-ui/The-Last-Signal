// Small bounded procedural fauna. No inventory items are scattered on room floors.
const nfWildModels=new Map(),nfWildGroup=new T.Group();nfWildGroup.name='Regional wildlife';scene.add(nfWildGroup);
function wildlifeModel(kind){
 const g=new T.Group(),legs=[],skin=kind==='deer'?0x84664a:kind==='rabbit'?0x8e8578:0xb1a18c,dark=kind==='deer'?0x4b4034:0x645e55,light=kind==='deer'?0xc2a47c:0xd6c7ad;
 function ell(parent,x,y,z,sx,sy,sz,color){const o=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color,roughness:.93}));o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);o.castShadow=true;return o;}
 function point(parent,x,y,z,r,h,color,rot=0){const o=new T.Mesh(new T.ConeGeometry(r,h,7),new T.MeshStandardMaterial({color,roughness:.95}));o.position.set(x,y,z);o.rotation.x=rot;parent.add(o);return o;}
 function leg(x,y,z,length,width,color){const pivot=new T.Group();pivot.position.set(x,y,z);g.add(pivot);ell(pivot,0,-length*.39,0,width,length*.5,width,color);ell(pivot,0,-length*.83,.035,width*1.1,length*.12,width*1.3,dark);legs.push(pivot);}
 if(kind==='deer'){ell(g,0,.84,0,.25,.31,.68,skin);ell(g,0,.89,.54,.18,.32,.17,skin);ell(g,0,1.15,.55,.13,.34,.13,skin);ell(g,0,1.38,.68,.15,.16,.22,skin);ell(g,0,1.32,.84,.095,.09,.13,light);ell(g,0,1.35,.91,.055,.05,.035,dark);for(const sign of [-1,1]){ell(g,sign*.14,1.5,.61,.10,.15,.048,skin).rotation.z=-sign*.35;ell(g,sign*.125,1.42,.76,.025,.026,.025,0x262821);for(const z of [-.42,.38])leg(sign*.16,.65,z,.65,.064,skin);}ell(g,0,.91,-.68,.11,.12,.15,light);}
 else if(kind==='rabbit'){ell(g,0,.19,0,.16,.17,.27,skin);ell(g,0,.27,.22,.115,.13,.14,skin);for(const sign of [-1,1]){ell(g,sign*.066,.45,.19,.043,.18,.052,skin).rotation.z=-sign*.13;ell(g,sign*.10,.29,.29,.021,.022,.02,0x292b27);leg(sign*.085,.13,.15,.125,.034,dark);leg(sign*.115,.13,-.12,.12,.058,skin);}ell(g,0,.20,-.27,.075,.076,.075,light);}
 else{ell(g,0,.26,0,.15,.18,.24,skin);ell(g,0,.4,.14,.075,.17,.09,skin);ell(g,0,.55,.20,.081,.084,.084,light);point(g,0,.54,.30,.039,.12,0xd3a54c,Math.PI/2);ell(g,0,.635,.19,.036,.05,.052,0x9e4b3f);for(const sign of [-1,1]){ell(g,sign*.11,.28,-.035,.055,.12,.18,light);ell(g,sign*.067,.57,.24,.017,.018,.017,dark);leg(sign*.055,.17,.02,.165,.024,0xb2955d);}ell(g,0,.32,-.22,.092,.15,.09,dark).rotation.x=-.6;}
 return {g,legs};
}
function wildlifeModels(st,open,time){
 const list=window.WorldWildlife?.visible(st)||[],keep=new Set();for(const q of list){let a=nfWildModels.get(q.id);if(!a){a=wildlifeModel(q.kind);nfWildModels.set(q.id,a);nfWildGroup.add(a.g);}keep.add(q.id);
 const y=window.WorldMapScenery.surface(st.world.mapJourney.map,st.world.mapJourney.seed,q.x,q.z);a.g.position.set(q.x,y+.018,q.z);a.g.rotation.y=q.heading;const f=Math.sin(time*(q.moving>.5?14:6)+q.homeX*3)*q.moving;for(const [i,p] of a.legs.entries())p.rotation.x=f*(i%2?-.42:.42);}
 for(const [id,a] of nfWildModels){if(keep.has(id))continue;a.g.removeFromParent();a.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});nfWildModels.delete(id);}
 status.wildlife={visible:list.length,kinds:[...new Set(list.map(q=>q.kind))]};
}
