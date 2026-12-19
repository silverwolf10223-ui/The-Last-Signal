const storageCapacity={armory:22,locker:16,shelf:16,crate:12,cupboard:12,closet:18,fridge:12,display:10,pallet:20,sorting:16,parcel:8,toolrack:12,medcabinet:10};
function nearBed(s){const p=current(s);return !!p&&p.props.some(q=>['bed','bunk'].includes(q.type)&&boxDistance(q,s.x,s.z)<=1.25);}
function storageTarget(s){
 if(!active(s)||s.dead||s.enemies?.some(e=>e.hp>0&&Math.hypot(e.x-s.x,e.z-s.z)<3))return null;
 const p=current(s),c=nearContainer(s),q=p&&c&&p.props.find(q=>q.id===c.propId);
 return q&&storageCapacity[q.type]&&content()?.searched(s,c.id)?{id:c.id,label:q.label,capacity:storageCapacity[q.type]}:null;
}
function stored(s,id){return s.world.expeditionStorage?.[id]||{};}
function storageMove(s,id,item,deposit){
 const target=storageTarget(s),C=furnitureCatalog();if(!target||target.id!==id||!C.items[item]||!C.allowed(s,C.items[item]))return false;
 const all=s.world.expeditionStorage||{},counts=stored(s,id);
 if(deposit){if(!own(all,id)&&Object.keys(all).length>=600||Object.values(counts).reduce((n,v)=>n+v,0)>=target.capacity||!C.drop(s,item))return false;const dest=(s.world.expeditionStorage??={})[id]??={};dest[item]=(dest[item]||0)+1;}
 else{if(!(counts[item]>0)||!C.grant(s,item))return false;if(--counts[item]===0)delete counts[item];if(!Object.keys(counts).length)delete all[id];}
 return true;
}
function validStorage(s){
 const a=s.world.expeditionStorage;if(a===undefined)return true;if(s.world.genre!=='apocalypse'||!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).length>600)return false;const C=furnitureCatalog();
 for(const [id,counts] of Object.entries(a)){
  const m=/^(b|c):(map([0-2])_-?\d{1,3}_-?\d{1,3}(?:_s[0-3]|_l0)?)(?::f(-1|1|2))?(?::(-?1:[0-2]))?$/.exec(id);
  if(!m||!content()?.searched(s,id)||!counts||typeof counts!=='object'||Array.isArray(counts)||!Object.keys(counts).length)return false;
  const p=lookup(Number(m[3]),s.world.seed|0,m[2],Number(m[4]||0)),c=p?.containers.find(q=>q.id===id),q=c&&p.props.find(q=>q.id===c.propId),cap=q&&storageCapacity[q.type];
  if(!cap||s.world.expeditionFurniture?.[furnitureRoom(p)]?.[q.id]?.removed||Object.values(counts).reduce((n,v)=>n+v,0)>cap||!Object.entries(counts).every(([k,n])=>Object.hasOwn(C.items,k)&&C.allowed(s,C.items[k])&&Number.isSafeInteger(n)&&n>0&&n<=cap))return false;
 }
 return true;
}
