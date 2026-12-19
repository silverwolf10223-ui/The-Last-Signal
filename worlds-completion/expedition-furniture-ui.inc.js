function furniture(){
 const p=panel('Furniture'),I=WorldExpeditionInterior,items=I.nearFurniture(s);
 if(!items.length)para(p,'Stand beside movable furniture in a safe room.');
 for(const q of items){sectionTitle(p,q.label);para(p,q.searchId&&!WorldExpeditionContent.searched(s,q.searchId)?'Search the contents before dismantling.':'Move the furniture or reclaim material using a toolkit.');
  for(const [d,label] of [['north','Move north'],['south','Move south'],['west','Move west'],['east','Move east']])action(p,label,()=>I.moveFurniture(s,q.id,d),furniture);
  if(!q.searchId||WorldExpeditionContent.searched(s,q.searchId))action(p,'Dismantle · toolkit',()=>I.dismantleFurniture(s,q.id),furniture);
 }
 p.append(btn('Shelter utilities',shelter),btn('Resume',closePanel));
}
const furnitureButton=btn('Furniture',furniture);furnitureButton.id='nf-furniture';furnitureButton.hidden=true;$('quick').append(furnitureButton);
