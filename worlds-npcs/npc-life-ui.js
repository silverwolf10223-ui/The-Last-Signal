'use strict';
(()=>{
const N=NPCLife;
function manage(id){const e=N.active(s,id);if(!e||!N.near(s,id)){toast('Move closer to this character.');return;}const {n,a,p:person}=e,p=panel(n.name+' · Companion & supplies');para(p,'Health '+Math.ceil(a.hp)+'% · '+person.task+' · '+a.affiliation);para(p,'Goal: '+person.goal+' · '+person.personality);
function act(ok,yes,no){toast(ok?yes:no);if(ok)persist();manage(id);}
if(n.trust>=3){sectionTitle(p,'Companion commands');for(const [mode,label] of [['follow','Follow me'],['guard','Guard this position'],['gather','Gather nearby supplies'],['rest','Rest here']])p.append(btn(label,()=>act(N.command(s,id,mode),'Assignment accepted.','Cannot accept this assignment.')));}
sectionTitle(p,'Their pack');for(const [k,count] of Object.entries(n.inventory)){if(count<=0||!Catalog.items[k])continue;const it=Catalog.items[k];para(p,it.name+' × '+count+(Object.values(a.gear).includes(k)?' · Equipped':''));p.append(btn('Request one '+it.name,()=>act(N.transfer(s,id,k,false),'Item returned.','Unavailable.')));if(['Weapon','Equipment'].includes(it.type)&&!['crossbow','longbow','lastLight'].includes(k))p.append(btn('Equip '+it.name,()=>act(N.equip(s,id,k),'Equipment updated.','Cannot equip.')));}
sectionTitle(p,'Give equipment or supplies');for(const [k,count] of Object.entries(s.inventory)){if(count<=0||!Catalog.items[k])continue;const it=Catalog.items[k];p.append(btn('Give '+it.name+' × 1',()=>act(N.transfer(s,id,k,true),'Item given.','Unavailable.')));if(a.hp<100&&['bandage','medkit','potion'].includes(k))p.append(btn('Treat with '+it.name,()=>act(N.treat(s,id,k),'Injury treated.','Treatment unavailable.')));}
const d=Dialogue.data(s,id);if(d?.d.promises.length){sectionTitle(p,'Remembered promises');for(const [i,v] of d.d.promises.entries()){para(p,v.text+' · '+(v.resolved?'Fulfilled':'Outstanding'));if(!v.resolved)for(const [k,count] of Object.entries(s.inventory)){const it=Catalog.items[k];if(count>0&&it&&(' '+v.text.toLowerCase().replace(/[^a-z0-9 ]/g,' ')+' ').includes(' '+it.name.toLowerCase()+' '))p.append(btn('Fulfill with '+it.name,()=>act(N.promise(s,id,i,k),'Promise fulfilled.','Promise cannot be fulfilled with that item.')));}}}
sectionTitle(p,'Recent activities');for(const record of a.records.slice(-6).reverse())para(p,record.text);p.append(btn('Return to conversation',()=>conversation(id)),btn('Return to world',closePanel));}
const old=conversation;conversation=function(id,...args){old(id,...args);if(id!=='contact'&&N.near(s,id))$('panel').append(btn('Companion, equipment & promises',()=>manage(id)));};
// The original startup menu captures handlers by reference. Build it again after all feature wrappers are installed.
hub(true);
})();
