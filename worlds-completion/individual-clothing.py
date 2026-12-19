from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:110]);p.write_text(s.replace(a,b,1))
p=r/'catalog.js'
nf(p,"function grant(s,id,n=1){","""// Keep the selected copy in the established durability field so existing combat,
// apparel shading, protection and pack capacity read the actual selected garment.
function isWearable(s,id){return s.world.genre==='apocalypse'&&items[id]?.type==='Equipment'&&allowed(s,items[id]);}
function recordWear(map,id,value){if(Number.isFinite(value)&&value>=0&&value<100)(map[id]??=[]).push(value);}
function takeWear(map,id,total,best=false){const list=map?.[id]||[];if(!list.length||best&&total>list.length)return 100;list.sort((a,b)=>best?b-a:a-b);const value=list.shift();if(!list.length)delete map[id];return value;}
function validWear(s,map,counts,selected=0){return map===undefined||!!map&&typeof map==='object'&&!Array.isArray(map)&&Object.entries(map).every(([id,list])=>isWearable(s,id)&&Array.isArray(list)&&list.length>0&&list.length<=Math.min(10000,Math.max(0,(counts?.[id]||0)-selected))&&list.every(v=>Number.isFinite(v)&&v>=0&&v<100));}
function spareOptions(s,id){if(!isWearable(s,id)||!has(s,id)||s.inventory[id]<2)return [];const c=state(s),list=c.spareWear?.[id]||[],groups=new Map();for(const v of list)groups.set(v,(groups.get(v)||0)+1);const fresh=Math.max(0,s.inventory[id]-1-list.length);if(fresh)groups.set(100,fresh);return [...groups].map(([condition,count])=>({condition,count})).sort((a,b)=>b.condition-a.condition);}
function selectCopy(s,id,value){if(s.dead||!isWearable(s,id)||!spareOptions(s,id).some(v=>v.condition===value))return false;const c=state(s),old=condition(s,id),map=c.spareWear??={};if(value<100){const list=map[id],i=list.indexOf(value);list.splice(i,1);if(!list.length)delete map[id];}recordWear(map,id,old);c.durability[id]=value;return true;}
function receiveWear(s,id,value){if(!isWearable(s,id)||!Number.isFinite(value)||value<0||value>100)return false;const had=has(s,id),c=state(s);if(!grant(s,id))return false;if(had)recordWear(c.spareWear??={},id,value);else c.durability[id]=value;return true;}
function grant(s,id,n=1){""")
nf(p,"s.inventory[id]-=n;const a=items[id],loaded=s.world.combatV2?.loaded;","""if(isWearable(s,id)){
 const c=state(s),map=c.spareWear??={};let remaining=s.inventory[id]-1;
 // Discard or transfer the selected copy. When a spare remains, select the
 // healthiest one, keeping every other spare's own recorded wear.
 for(let i=1;i<n&&map[id]?.length;i++,remaining--)takeWear(map,id,remaining);
 remaining=s.inventory[id]-n;if(remaining>0)c.durability[id]=takeWear(map,id,remaining,true);else{delete c.durability[id];delete map[id];if(s.world.survival?.garmentWetness)delete s.world.survival.garmentWetness[id];}
 }s.inventory[id]-=n;const a=items[id],loaded=s.world.combatV2?.loaded;""")
nf(p,"const api={items,spells,recipes,","const api={items,spells,recipes,isWearable,recordWear,takeWear,validWear,spareOptions,selectCopy,receiveWear,")
p=r/'survival.js'
nf(p," reconcile(items,batches,h);\n if(deposit){",""" reconcile(items,batches,h);
 if(C.isWearable(s,id)){
  const map=batches._gear??={};
  if(deposit){const condition=C.condition(s,id);if(!C.drop(s,id))return false;to[id]=count(to,id)+1;C.recordWear(map,id,condition);}
  else{const condition=C.takeWear(map,id,count(from,id));if(!C.receiveWear(s,id,condition)){C.recordWear(map,id,condition);return false;}if(--from[id]===0)delete from[id];}
  if(!Object.keys(map).length)delete batches._gear;
  return true;
 }
 if(deposit){""")
nf(p,"Object.entries(batches).every(([id,list])=>Object.hasOwn(lifetime,id)&&","Object.entries(batches).every(([id,list])=>id==='_gear'?C.validWear(s,list,counts):Object.hasOwn(lifetime,id)&&")
nf(p,"if(deposit&&(Object.values(C.state(s).equipped).includes(id)&&count(from,id)===n||weight(box.items)+item.weight*n>box.capacity+.00001))return false;","""if(deposit&&(Object.values(C.state(s).equipped).includes(id)&&count(from,id)===n||weight(box.items)+item.weight*n>box.capacity+.00001))return false;
 if(C.isWearable(s,id)){for(let i=0;i<n;i++)if(!transferExternal(s,box.items,box.batches,id,deposit))return false;return true;}""")
nf(p,"batches=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>k in lifetime&&","batches=(o,counts)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>k==='_gear'?C.validWear(s,v,counts):k in lifetime&&")
nf(p,"&&batches(a.pack)&&","&&batches(a.pack,s.inventory)&&")
nf(p,"&&batches(b.batches))","&&batches(b.batches,b.items))")
p=r/'npc-life.js'
nf(p,"const {n,a}=e;if(deposit){if(!s.inventory[item]","""const {n,a}=e;if(C.isWearable(s,item)){
 const held=n.inventory[item]||0,map=a.spareWear??={},equipped=Object.values(a.gear).includes(item);
 if(deposit){if(!s.inventory[item]||!Number.isSafeInteger(held+1))return false;const quality=C.condition(s,item);if(!C.drop(s,item))return false;n.inventory[item]=held+1;if(!held)a.condition[item]=quality;else C.recordWear(map,item,quality);note(s,e,'Received '+it.name+'.');root.WorldSystems?.react(s,id,'gift');}
 else{if(!held||equipped&&held===1)return false;const quality=equipped?C.takeWear(map,item,held-1):a.condition[item]??100;if(!C.receiveWear(s,item,quality)){if(equipped)C.recordWear(map,item,quality);return false;}n.inventory[item]--;if(!equipped){if(held>1)a.condition[item]=C.takeWear(map,item,held-1,true);else delete a.condition[item];} }
 if(!Object.keys(map).length)delete a.spareWear;if(!deposit)note(s,e,'Returned '+it.name+'.');return true;
 }if(deposit){if(!s.inventory[item]""")
nf(p,"&&a.gear&&a.condition&&Object.values(a.condition)","&&a.gear&&C.validWear(s,a.spareWear,s.world.hidden.find(n=>n.id===id).inventory,1)&&a.condition&&Object.values(a.condition)")
p=r/'save-audit.js'
nf(p,"if(w.catalog){const c=w.catalog;if(!object(c)||","if(w.catalog){const c=w.catalog,C=typeof module!=='undefined'?require('./catalog.js'):root.Catalog;if(!object(c)||c.spareWear!==undefined&&!C?.validWear(s,c.spareWear,s.inventory,1)||")
p=r/'pack-ui.js'
nf(p,"function pack(){","""window.NFEquipmentCopyControls=function(parent,save,id,redraw){
 if(!C.isWearable(save,id)||save.inventory[id]<2)return;const copies=C.spareOptions(save,id);if(!copies.length)return;
 const field=document.createElement('select');field.setAttribute('aria-label','Choose spare '+C.items[id].name);
 for(const copy of copies){const o=document.createElement('option');o.value=String(copy.condition);o.textContent=Math.round(copy.condition)+'% condition · '+copy.count+' spare'+(copy.count===1?'':'s');field.append(o);}
 parent.append(field,btn('Switch '+C.items[id].name+' copy',()=>{if(C.selectCopy(save,id,Number(field.value))){persist();redraw();}}));
};
function pack(){""")
nf(p,"const cost=C.repairCost(s,a.id);","window.NFEquipmentCopyControls(card,s,a.id,draw);const cost=C.repairCost(s,a.id);")
p=r/'render.js'
nf(p,"const slot=a.type==='Weapon'?'weapon':a.slot;p.append(btn(c.equipped[slot]===k?","const slot=a.type==='Weapon'?'weapon':a.slot;if(Catalog.isWearable(s,k)){para(p,'Selected condition '+Math.round(Catalog.condition(s,k))+'%');window.NFEquipmentCopyControls?.(p,s,k,inventory);}p.append(btn(c.equipped[slot]===k?")
shutil.copyfile(src/'individual-clothing.test.cjs',Path('project/tests/individual-clothing.test.cjs'))
