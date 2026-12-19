// External containers use the same absolute expiry batches as carried food.
function transferExternal(s,items,batches,id,deposit){
 const a=sync(s),h=now(s),from=deposit?s.inventory:items,to=deposit?items:s.inventory,fromBatch=deposit?a.pack:batches,toBatch=deposit?batches:a.pack;
 if(!C.allowed(s,C.items[id])||count(from,id)<1||!Number.isSafeInteger(count(to,id)+1))return false;
 reconcile(items,batches,h);
 if(deposit){if(!C.drop(s,id))return false;to[id]=count(to,id)+1;}else{if(!C.grant(s,id))return false;if(--from[id]===0)delete from[id];}
 if(lifetime[id]){const moved=takeBatches(fromBatch[id]??=[],1);(toBatch[id]??=[]).push(...moved);}
 return true;
}
function expireExternal(s,h){
 let lost=0;const spoil=(items,batches)=>{reconcile(items,batches,h);const n=expire(items,batches,h);lost+=n;for(const id of Object.keys(items))if(!items[id])delete items[id];if(n&&C.allowed(s,C.items.spoiledFood))items.spoiledFood=(items.spoiledFood||0)+n;};
 for(const v of Object.values(s.world.survivalVehicles?.cars||{}))if(v?.cargo&&Object.keys(v.cargo).length)spoil(v.cargo,v.cargoBatches??={});
 const stores=s.world.expeditionStorage||{};for(const [id,items] of Object.entries(stores)){const batches=(s.world.expeditionStorageBatches??={})[id]??={};spoil(items,batches);if(!Object.keys(items).length){delete stores[id];delete s.world.expeditionStorageBatches[id];}}
 return lost;
}
function validExternal(s){
 const good=(counts,batches)=>batches===undefined||!!batches&&typeof batches==='object'&&!Array.isArray(batches)&&Object.entries(batches).every(([id,list])=>Object.hasOwn(lifetime,id)&&Array.isArray(list)&&list.every(b=>b&&Number.isSafeInteger(b.n)&&b.n>0&&Number.isFinite(b.expires)&&b.expires>=0&&b.expires<=now(s)+lifetime[id]+.001)&&list.reduce((n,b)=>n+b.n,0)<=count(counts,id));
 const all=s.world.expeditionStorageBatches;
 if(all!==undefined&&(!all||typeof all!=='object'||Array.isArray(all)||Object.keys(all).length>600||!Object.entries(all).every(([id,batches])=>s.world.expeditionStorage?.[id]&&good(s.world.expeditionStorage[id],batches))))return false;
 return Object.values(s.world.survivalVehicles?.cars||{}).every(v=>v&&v.cargo&&good(v.cargo,v.cargoBatches));
}
