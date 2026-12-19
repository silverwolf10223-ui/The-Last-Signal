'use strict';(()=>{
 const P=WorldPantry;
 function pantry(){const p=panel('Cooking & food preparation');const has=C=>s.inventory[C]>0;para(p,Survival.cooking(s)?'Cooking station ready. Use the listed cookware and ingredients.':'Approach a powered stove or working cooking fire to prepare meals.');
 for(const [id,out] of Object.entries(P.canned)){if(!has(id))continue;const b=btn('Open '+Catalog.items[id].name+' · '+s.inventory[id],()=>{const q=P.openCan(s,id);toast(q?'Opened '+Catalog.items[out].name+'.':'A can opener and unspoiled food are required.');if(q)persist();pantry();});b.disabled=!P.canOpen(s,id);p.append(b);}
 for(const [id,q] of Object.entries(P.recipes)){const line=q.name+' · '+Object.entries(q.ingredients).map(([k,n])=>n+' '+Catalog.items[k].name).join(' + ');para(p,line);const b=btn('Cook '+q.name+' · '+Catalog.items[q.tool].name,()=>{const ok=P.cook(s,id);toast(ok?'Prepared '+q.name+'.':'Missing fresh ingredients, cookware or heat.');if(ok)persist();pantry();});b.disabled=!P.canCook(s,id);p.append(b);}
 p.append(btn('Return to world',closePanel));
 }
 window.NFPantry=pantry;
})();
