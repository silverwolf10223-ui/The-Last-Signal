// Existing furniture can be rearranged or reclaimed. The base plan remains immutable.
const movable=new Set(['bed','bunk','table','bench','sofa','crate','closet','shelf','cupboard','locker','display','pallet','medicalcart','reception','sorting','parcel','clothes','toolrack','workbench','armory','medcabinet']);
const overlayCache=new WeakMap(),validatedLayouts=new Map(),recordLimit=600;
const furnitureCatalog=()=>node?require('./catalog.js'):root.Catalog;
const content=()=>node?require('./expedition-content.js'):root.WorldExpeditionContent;
const furnitureRoom=p=>p.building.id+':f'+p.floor;
const boxDistance=(q,x,z)=>Math.hypot(Math.max(0,Math.abs(x-q.x)-q.w/2),Math.max(0,Math.abs(z-q.z)-q.d/2));
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+.06&&Math.abs(a.z-b.z)<(a.d+b.d)/2+.06;
const own=(a,k)=>Object.hasOwn(a||{},k);
function furnitureKey(s){const a=s.world.expeditionInterior;return a?JSON.stringify(s.world.expeditionFurniture?.[a.id+':f'+(a.floor??0)]||{}):'';}
function furnitureGeometry(base,edits){
 if(!base||!edits||typeof edits!=='object'||Array.isArray(edits)||Object.keys(edits).length>base.props.length)return null;
 const props=[],changed=new Set(),b=base.building;
 for(const [id,v] of Object.entries(edits)){
  const p=base.props.find(q=>q.id===id);
  if(!p||!movable.has(p.type)||!v||typeof v!=='object'||Array.isArray(v))return null;
  if(v.removed===true){if(Object.keys(v).length!==1)return null;}else if(Object.keys(v).length!==2||!Number.isFinite(v.x)||!Number.isFinite(v.z)||Math.abs(v.x-b.x)+p.w/2>b.w/2-.20||Math.abs(v.z-b.z)+p.d/2>b.d/2-.20)return null;
  changed.add(id);
 }
 for(const p of base.props){const q=edits[p.id];if(q?.removed)continue;props.push(q?{...p,x:q.x,z:q.z}:p);}
 for(let i=0;i<props.length;i++)for(let j=i+1;j<props.length;j++)if((changed.has(props[i].id)||changed.has(props[j].id))&&overlap(props[i],props[j]))return null;
 const plan={...base,props};
 if(solid(plan,base.entry.x,base.entry.z,.40)||base.floors.length>1&&solid(plan,base.stairs.x,base.stairs.z,.40))return null;
 return plan;
}
function connectedPlan(base,edits){
 const p=furnitureGeometry(base,edits);if(!p)return null;
 const step=.25,start=base.entry,queue=[{x:start.x,z:start.z,i:0,j:0}],seen=new Set(['0:0']);
 for(let i=0;i<queue.length;i++){const n=queue[i];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=n.i+di,b=n.j+dj,key=a+':'+b;if(seen.has(key))continue;seen.add(key);const x=start.x+a*step,z=start.z+b*step;if(!solid(p,x,z,.34))queue.push({x,z,i:a,j:b});}}
 if(base.floors.length>1&&!queue.some(n=>Math.hypot(n.x-base.stairs.x,n.z-base.stairs.z)<.4))return null;
 const containers=[];
 for(const c of base.containers){
  const q=p.props.find(v=>v.id===c.propId);if(!q)continue;
  const old=base.props.find(v=>v.id===c.propId),desired={x:c.access.x+q.x-old.x,z:c.access.z+q.z-old.z};
  // Use actual reachable positions next to the moved prop, not a stale loot marker.
  const access=queue.filter(n=>boxDistance(q,n.x,n.z)<=.68&&Math.hypot(n.x-base.entry.x,n.z-base.entry.z)>.89).sort((a,b)=>Math.hypot(a.x-desired.x,a.z-desired.z)-Math.hypot(b.x-desired.x,b.z-desired.z))[0];
  if(!access)return null;containers.push({...c,access:{x:access.x,z:access.z}});
 }
 const stash=p.props.find(q=>q.id===base.stash.id)||null,primary=containers.find(c=>c.propId===base.stash.id);
 return {...p,containers,stash,access:primary?.access||base.access};
}
function memoizedPlan(base,edits,seed){
 const key=[seed|0,M.version(seed),furnitureRoom(base),JSON.stringify(edits)].join('|');
 if(validatedLayouts.has(key))return validatedLayouts.get(key);
 const plan=connectedPlan(base,edits);if(validatedLayouts.size>=640)validatedLayouts.delete(validatedLayouts.keys().next().value);validatedLayouts.set(key,plan);return plan;
}
function furniturePlan(s,base){
 if(!base)return null;const edits=s.world.expeditionFurniture?.[furnitureRoom(base)];if(!edits)return base;
 const key=furnitureRoom(base),cached=overlayCache.get(s);
 if(cached?.key===key&&cached.base===base&&cached.edits===edits)return cached.plan;
 const plan=memoizedPlan(base,edits,s.world.seed);overlayCache.set(s,{key,base,edits,plan});return plan;
}
function nearFurniture(s){
 if(s.dead||!active(s)||s.enemies?.some(e=>e.hp>0&&Math.hypot(e.x-s.x,e.z-s.z)<3))return [];
 const p=current(s);if(!p)return [];
 return p.props.filter(q=>movable.has(q.type)&&boxDistance(q,s.x,s.z)<=1.0).sort((a,b)=>boxDistance(a,s.x,s.z)-boxDistance(b,s.x,s.z));
}
function candidate(s,id,change){
 const p=current(s),q=p&&nearFurniture(s).find(v=>v.id===id);if(!q)return null;
 const key=furnitureRoom(p),all=s.world.expeditionFurniture||{};
 if(!own(all,key)&&Object.keys(all).length>=recordLimit)return null;
 const m=s.world.mapJourney,base=lookup(m.map,m.seed,p.building.id,p.floor);
 const edits={...all[key],[id]:change(q)};
 const plan=connectedPlan(base,edits);
 if(!plan||solid(plan,s.x,s.z,.34)||s.enemies?.some(e=>e.hp>0&&solid(plan,e.x,e.z,.32)))return null;
 return {key,edits,q,plan};
}
function moveFurniture(s,id,direction){
 const d={north:[0,-.55],south:[0,.55],east:[.55,0],west:[-.55,0]}[direction];if(!d)return false;
 if((root.Immersion?.data(s)?.stamina??100)<6)return false;
 const result=candidate(s,id,q=>({x:Math.round((q.x+d[0])*1000)/1000,z:Math.round((q.z+d[1])*1000)/1000}));if(!result)return false;
 (s.world.expeditionFurniture??={})[result.key]=result.edits;
 if(root.Immersion)root.Immersion.data(s).stamina=Math.max(0,root.Immersion.data(s).stamina-6);root.WorldOverhaul?.skill(s,'carpentry',1);return true;
}
function dismantleFurniture(s,id){
 if(!(s.inventory.toolkit>0))return false;
 const result=candidate(s,id,()=>({removed:true}));if(!result)return false;
 const q=result.q;
 if(q.searchId&&!content()?.searched(s,q.searchId))return false;
 const material=['locker','armory','medicalcart','medcabinet','toolrack'].includes(q.type)?'iron':['bed','bunk','sofa','clothes'].includes(q.type)?'cloth':'wood',C=furnitureCatalog(),tmp={...s,inventory:{...s.inventory}};
 if(!C.grant(tmp,material,1))return false;
 s.inventory=tmp.inventory;(s.world.expeditionFurniture??={})[result.key]=result.edits;
 root.WorldOverhaul?.skill(s,'carpentry',3);return true;
}
function validFurniture(s){
 const all=s.world.expeditionFurniture;if(all===undefined)return true;if(s.world.genre!=='apocalypse'||!all||typeof all!=='object'||Array.isArray(all)||Object.keys(all).length>recordLimit)return false;
 M.configure(s.world.seed,s.world.mapRoadVersion??1);
 for(const [key,edits] of Object.entries(all)){
  const m=/^(map([0-2])_-?\d{1,3}_-?\d{1,3}(?:_s[0-3]|_l0)?):f(-1|0|1|2)$/.exec(key);if(!m)return false;
  const base=lookup(Number(m[2]),s.world.seed|0,m[1],Number(m[3])),plan=furnitureGeometry(base,edits);if(!plan||!memoizedPlan(base,edits,s.world.seed))return false;
  if(Object.entries(edits).some(([id,v])=>{const q=base.props.find(q=>q.id===id);return v.removed&&q.searchId&&!content()?.searched(s,q.searchId);}))return false;
 }
 return true;
}
