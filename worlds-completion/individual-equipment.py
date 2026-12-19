from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:120]);p.write_text(s.replace(a,b,1))
p=r/'catalog.js'
nf(p,"items[id]?.type==='Equipment'&&allowed", "['Equipment','Weapon'].includes(items[id]?.type)&&allowed")
start=p.read_text()
a=start.index('function spareOptions(');b=start.index('function grant(',a)
start=start[:a]+'''// A sparse record describes each non-default copy. Existing saves keep their
// old condition lists; unrecorded copies are pristine, dry and unloaded.
const pristine=()=>({condition:100,wet:0,rounds:0});
const weatherCopy=id=>['shirt','trousers','boots','coat','hoodie','leatherArmor','chainmail','crownArmor','hazmat','sentinelArmor','gloves','helmet','underwear'].includes(id);
function canonical(q){return {condition:q.condition??100,wet:q.wet??0,rounds:q.rounds??0};}
function copyRows(map,details,id){return (details?.[id]||map?.[id]?.map(condition=>({condition,wet:0,rounds:0}))||[]).map(canonical);}
function nondefault(q){return q.condition<100||q.wet>0||q.rounds>0;}
function writeCopies(map,details,id,rows){const kept=rows.filter(nondefault).map(canonical),wear=kept.filter(q=>q.condition<100).map(q=>q.condition);if(wear.length)map[id]=wear;else delete map[id];if(kept.some(q=>q.wet||q.rounds))details[id]=kept;else delete details[id];}
function recordCopy(map,details,id,q){const rows=copyRows(map,details,id);rows.push(canonical(q));writeCopies(map,details,id,rows);}
function takeCopy(map,details,id,total,best=false,index){const rows=copyRows(map,details,id);if(index===undefined){if(best&&total>rows.length)return pristine();index=rows.length?rows.reduce((a,q,i)=>best?q.condition>rows[a].condition?i:a:q.condition<rows[a].condition?i:a,0):-1;}if(index<0||index>=rows.length)return pristine();const [picked]=rows.splice(index,1);writeCopies(map,details,id,rows);return picked;}
function validCopy(s,id,q){return isWearable(s,id)&&q&&Number.isFinite(q.condition)&&q.condition>=0&&q.condition<=100&&Number.isFinite(q.wet)&&q.wet>=0&&q.wet<=100&&(weatherCopy(id)||q.wet===0)&&Number.isSafeInteger(q.rounds)&&q.rounds>=0&&q.rounds<=(items[id].capacity??0);}
function validDetails(s,details,map,counts,selected=0){return details===undefined||!!details&&typeof details==='object'&&!Array.isArray(details)&&Object.entries(details).every(([id,rows])=>isWearable(s,id)&&Array.isArray(rows)&&rows.length>0&&rows.length<=Math.min(10000,Math.max(0,(counts?.[id]||0)-selected))&&rows.every(q=>validCopy(s,id,q)&&nondefault(q))&&JSON.stringify(rows.filter(q=>q.condition<100).map(q=>q.condition))===JSON.stringify(map?.[id]||[]));}
function selectedCopy(s,id){return {condition:condition(s,id)??100,wet:weatherCopy(id)?(s.world.survival?.garmentWetness?.[id]??(Object.values(state(s).equipped).includes(id)?s.world.survival?.wetness??0:0)):0,rounds:items[id].ammoType?(s.world.combatV2?.loaded?.[id]||0):0};}
function setSelectedCopy(s,id,q){state(s).durability[id]=q.condition;if(weatherCopy(id)&&(q.wet||s.world.survival?.garmentWetness||s.world.survival?.wetness)){const v=s.world.survival??={schema:1,pack:{},lockers:{},camps:{},packLevel:0};(v.garmentWetness??={})[id]=q.wet;}if(items[id].ammoType&&(q.rounds||s.world.combatV2?.loaded)){const v=s.world.combatV2??={schema:1,loaded:{},stats:{light:0,heavy:0,parries:0,blocks:0,shots:0}};v.loaded[id]=q.rounds;}}
function copyChoices(s,id){if(!isWearable(s,id)||!has(s,id)||s.inventory[id]<2)return [];const c=state(s),rows=copyRows(c.spareWear,c.spareDetails,id),groups=new Map();for(const [i,q] of rows.entries()){const key=JSON.stringify(q),g=groups.get(key);if(g)g.count++;else groups.set(key,{...q,index:i,count:1});}const fresh=s.inventory[id]-1-rows.length;if(fresh>0)groups.set('new',{...pristine(),index:-1,count:fresh});return [...groups.values()].sort((a,b)=>b.condition-a.condition||a.wet-b.wet||b.rounds-a.rounds);}
function spareOptions(s,id){const groups=new Map();for(const q of copyChoices(s,id))groups.set(q.condition,(groups.get(q.condition)||0)+q.count);return [...groups].map(([condition,count])=>({condition,count}));}
function switchCopy(s,id,index){if(s.dead||!copyChoices(s,id).some(q=>q.index===index))return false;const c=state(s),map=c.spareWear??={},details=c.spareDetails??={},old=selectedCopy(s,id),next=takeCopy(map,details,id,s.inventory[id]-1,false,index);recordCopy(map,details,id,old);setSelectedCopy(s,id,next);return true;}
function selectCopy(s,id,value){const q=copyChoices(s,id).find(q=>q.condition===value);return !!q&&switchCopy(s,id,q.index);}
function receiveCopy(s,id,q){if(!validCopy(s,id,q))return false;const had=has(s,id),c=state(s);if(!grant(s,id))return false;if(had)recordCopy(c.spareWear??={},c.spareDetails??={},id,q);else setSelectedCopy(s,id,q);return true;}
function receiveWear(s,id,value){return receiveCopy(s,id,{...pristine(),condition:value});}
function drySpareCopies(s,id,amount){const c=state(s),map=c.spareWear??={},details=c.spareDetails??={};if(!details[id])return;writeCopies(map,details,id,copyRows(map,details,id).map(q=>({...q,wet:Math.max(0,q.wet-amount)})));}
'''+start[b:]
p.write_text(start)
nf(p,"function drop(s,id,n=1){","function drop(s,id,n=1,transfer=false){")
start=p.read_text();a=start.index("if(isWearable(s,id)){",start.index('function drop('));b=start.index("s.inventory[id]-=n;",a)
start=start[:a]+'''if(isWearable(s,id)){
 const c=state(s),map=c.spareWear??={},details=c.spareDetails??={};let removed=selectedCopy(s,id).rounds,remaining=s.inventory[id]-1;
 for(let i=1;i<n;i++,remaining--){removed+=takeCopy(map,details,id,remaining).rounds;}
 remaining=s.inventory[id]-n;if(remaining>0)setSelectedCopy(s,id,takeCopy(map,details,id,remaining,true));else{delete c.durability[id];delete map[id];delete details[id];if(s.world.survival?.garmentWetness)delete s.world.survival.garmentWetness[id];if(s.world.combatV2?.loaded&&items[id]?.ammoType)s.world.combatV2.loaded[id]=0;}
 if(!transfer&&items[id]?.ammoType)while(removed>0){const amount=Math.min(100,removed);if(!grant(s,items[id].ammoType,amount))break;removed-=amount;}
 }'''+start[b:];p.write_text(start)
nf(p,"isWearable,recordWear,takeWear,validWear,spareOptions,selectCopy,receiveWear,", "isWearable,recordWear,takeWear,validWear,validDetails,validCopy,copyChoices,selectedCopy,recordCopy,takeCopy,switchCopy,receiveCopy,drySpareCopies,spareOptions,selectCopy,receiveWear,")
p=r/'survival.js'
nf(p,"const map=batches._gear??={};\n  if(deposit){const condition=C.condition(s,id);if(!C.drop(s,id))return false;to[id]=count(to,id)+1;C.recordWear(map,id,condition);}\n  else{const condition=C.takeWear(map,id,count(from,id));if(!C.receiveWear(s,id,condition)){C.recordWear(map,id,condition);return false;}if(--from[id]===0)delete from[id];}\n  if(!Object.keys(map).length)delete batches._gear;",
"""const map=batches._gear??={},details=batches._gearDetails??={};
  if(deposit){const q=C.selectedCopy(s,id);if(!C.drop(s,id,1,true))return false;to[id]=count(to,id)+1;C.recordCopy(map,details,id,q);}
  else{const q=C.takeCopy(map,details,id,count(from,id));if(!C.receiveCopy(s,id,q)){C.recordCopy(map,details,id,q);return false;}if(--from[id]===0)delete from[id];}
  if(!Object.keys(map).length)delete batches._gear;if(!Object.keys(details).length)delete batches._gearDetails;""")
nf(p,"id==='_gear'?C.validWear(s,list,counts):","id==='_gearDetails'?C.validDetails(s,list,batches._gear,counts):id==='_gear'?C.validWear(s,list,counts):")
nf(p,"k==='_gear'?C.validWear(s,v,counts):","k==='_gearDetails'?C.validDetails(s,v,o._gear,counts):k==='_gear'?C.validWear(s,v,counts):")
nf(p,"a.garmentWetness[g.id]=clamp(g.wet+(exposure>0?exposure:-dry*(g.worn?1:.45)),0,100);","a.garmentWetness[g.id]=clamp(g.wet+(exposure>0?exposure:-dry*(g.worn?1:.45)),0,100);C.drySpareCopies(s,g.id,dry*.45);")
p=r/'npc-life.js'
a=p.read_text();i=a.index("const held=n.inventory[item]||0,map=a.spareWear");j=a.index(" }if(deposit){",i)
a=a[:i]+'''const held=n.inventory[item]||0,map=a.spareWear??={},details=a.spareDetails??={},equipped=Object.values(a.gear).includes(item),selected=a.gearState??={};
 if(deposit){if(!s.inventory[item]||!Number.isSafeInteger(held+1))return false;const q=C.selectedCopy(s,item);if(!C.drop(s,item,1,true))return false;n.inventory[item]=held+1;if(!held){a.condition[item]=q.condition;selected[item]={wet:q.wet,rounds:q.rounds};}else C.recordCopy(map,details,item,q);note(s,e,'Received '+it.name+'.');root.WorldSystems?.react(s,id,'gift');}
 else{if(!held||equipped&&held===1)return false;const q=equipped?C.takeCopy(map,details,item,held-1):{condition:a.condition[item]??100,wet:selected[item]?.wet??0,rounds:selected[item]?.rounds??0};if(!C.receiveCopy(s,item,q)){if(equipped)C.recordCopy(map,details,item,q);return false;}n.inventory[item]--;if(!equipped){if(held>1){const v=C.takeCopy(map,details,item,held-1,true);a.condition[item]=v.condition;selected[item]={wet:v.wet,rounds:v.rounds};}else{delete a.condition[item];delete selected[item];}}}
 if(!Object.keys(map).length)delete a.spareWear;if(!Object.keys(details).length)delete a.spareDetails;if(!Object.keys(selected).length)delete a.gearState;if(!deposit)note(s,e,'Returned '+it.name+'.');return true;
'''+a[j:];p.write_text(a)
nf(p,"&&a.gear&&C.validWear(s,a.spareWear,s.world.hidden.find(n=>n.id===id).inventory,1)","&&a.gear&&C.validDetails(s,a.spareDetails,a.spareWear,s.world.hidden.find(n=>n.id===id).inventory,1)&&(a.gearState===undefined||a.gearState&&typeof a.gearState==='object'&&!Array.isArray(a.gearState)&&Object.entries(a.gearState).every(([k,q])=>s.world.hidden.find(n=>n.id===id).inventory[k]>0&&C.validCopy(s,k,{condition:a.condition[k]??100,wet:q?.wet,rounds:q?.rounds})))&&C.validWear(s,a.spareWear,s.world.hidden.find(n=>n.id===id).inventory,1)")
p=r/'save-audit.js'
nf(p,"c.spareWear!==undefined&&!C?.validWear(s,c.spareWear,s.inventory,1)||","c.spareWear!==undefined&&!C?.validWear(s,c.spareWear,s.inventory,1)||!C?.validDetails(s,c.spareDetails,c.spareWear,s.inventory,1)||")
p=r/'pack-ui.js'
nf(p,"const copies=C.spareOptions(save,id);","const copies=C.copyChoices(save,id);")
nf(p,"o.value=String(copy.condition);o.textContent=Math.round(copy.condition)+'% condition · '+copy.count+' spare'+(copy.count===1?'':'s');","o.value=String(copy.index);o.textContent=Math.round(copy.condition)+'% condition'+(C.items[id].type==='Equipment'?' · '+Math.round(copy.wet)+'% wet':C.items[id].ammoType?' · '+copy.rounds+' loaded':'')+' · '+copy.count+' spare'+(copy.count===1?'':'s');")
nf(p,"C.selectCopy(save,id,Number(field.value))","C.switchCopy(save,id,Number(field.value))")
shutil.copyfile(src/'individual-equipment.test.cjs',Path('project/tests/individual-equipment.test.cjs'))
