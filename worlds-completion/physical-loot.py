from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
p=r/'expedition-content.js';s=p.read_text()
a=s.index("  let loot=secondarySupplies(");b=s.index("const next={...s.inventory}",a)
expr=s[a:b].strip()
s=s[:a]+"  const loot=containerSupplies(s,p,c);"+s[b:]
s=s.replace(" function full(s){", """ // Display and search use exactly the same deterministic reward calculation.
 function containerSupplies(s,p,c){
  if(!p||!c||p.building.custom)return [];
  if(c.primary){const b=p.building,v={id:c.id,kind:'building',facility:b.kind,landmark:!!b.landmark,name:b.name,cell:[Math.floor(b.x/W.SIZE),Math.floor(b.z/W.SIZE)]},base=supplies(s.world.mapJourney,v);return root.WorldPantry?.loot(s,v.id,v.facility,'primary',base)||base;}
  """+expr+"""
  return loot;
 }
 function surfaceLoot(s,p,c){if(!p||!c||searched(s,c.id)||!['table','counter','reception','shelf','display','medicalcart','workbench','sorting','toolrack','bench'].includes(c.type))return [];const counts=new Map();for(const [id,n] of containerSupplies(s,p,c))counts.set(id,(counts.get(id)||0)+n);return [...counts].map(([id,count])=>({id,count}));}
 function full(s){""",1)
s=s.replace("const api={valid,sites,near,scavenge,searched,progress,buildingComplete,REACH,LIMIT}","const api={valid,sites,near,scavenge,searched,progress,buildingComplete,containerSupplies,surfaceLoot,REACH,LIMIT}")
p.write_text(s)
p=Path('project/tools/visual-runtime.mjs')
# Surface items derived from actual reward, placed on furniture not the ground.
nf(p,"const stackColors=[paper,accent,ivory,green,wood];", """const stackColors=[paper,accent,ivory,green,wood];
 const lootApi=window.WorldExpeditionContent;
 function actualLoot(q,x,z,w,d){
  const c=p.containers.find(c=>c.propId===q.id),items=c&&lootApi?.surfaceLoot(st,p,c)||[];if(!items.length)return;
  const g=new T.Group();g.userData.nfLoot={id:c.id,items:items.map(a=>a.id)};nfPropGroup.add(g);
  const B=(m,x,y,z,w,h,d)=>box(g,m,x,y,z,w,h,d);
  const shelf=['shelf','sorting','toolrack','display'].includes(q.type),base=shelf?.23:q.type==='bench'?.54:q.type==='medicalcart'?1.00:.90;
  for(const [i,item] of items.slice(0,8).entries()){
   const id=item.id,row=shelf?Math.floor(i/3):0,col=i%3,xx=x+(col-1)*Math.min(.25,w*.25),zz=z+((i%3)-1)*Math.min(.28,d*.25),y=base+row*.40,details=window.Catalog.items[id];
   const color=mat((id==='water'||id==='milk')?0xa0c8d2:/medkit|bandage|medical/.test(id)?0xe1dbcc:/beans|tuna|peaches|ration|food|meat|bread|carrot|potato|corn|cabbage|egg|apple/.test(id)?0xbeb074:details?.type==='Weapon'?0x414940:details?.type==='Equipment'?0x69808b:0xb19b79);
   if(id==='water'||id==='rawWater'||id==='milk'){cylinder(g,color,xx,y+.10,zz,.058,.20,.058);cylinder(g,ivory,xx,y+.217,zz,.033,.033,.033);}
   else if(/canned|Beans|Tuna|Peaches/i.test(id)){cylinder(g,color,xx,y+.075,zz,.075,.15,.075);cylinder(g,metal,xx,y+.158,zz,.076,.015,.076);}
   else if(id==='medkit'){B(ivory,xx,y+.075,zz,.23,.15,.16);B(red,xx,y+.156,zz,.11,.012,.031);B(red,xx,y+.156,zz,.031,.012,.11);}
   else if(id==='bandage'){B(ivory,xx,y+.042,zz,.16,.084,.10);B(paper,xx,y+.087,zz,.035,.010,.10);}
   else if(details?.type==='Weapon'){B(darkwood,xx,y+.045,zz,.25,.09,.08);B(black,xx+.19,y+.072,zz,.23,.044,.042);}
   else if(details?.type==='Equipment'){B(color,xx,y+.055,zz,.22,.11,.16);B(darkwood,xx,y+.116,zz,.16,.014,.03);}
   else if(/journal|manual|book|magazine|map/i.test(id)){B(color,xx,y+.026,zz,.18,.052,.23);B(ivory,xx+.008,y+.02,zz+.008,.16,.025,.21);}
   else {B(color,xx,y+.055,zz,.14,.11,.16);B(ivory,xx,y+.115,zz,.11,.014,.09);}
  }
 }
""")
# Remove synthetic groceries from open shelves, retaining shelf structure. Actual items below replace them.
nf(p,"B(col,x+S*w*.10,y+height*.5+.045,zz,w*.61,height,d*.70/n);\n     if((j+k)%3===0)B(ivory,x-S*w*.21,y+height*.51+.045,zz,.018,.065,d*.33/n);","// Open shelves are stocked only with actual recoverable supplies.")
nf(p,"  }\n }\n nfPropGroup=null;","  }\n  actualLoot(q,x,z,w,d);\n }\n nfPropGroup=null;")
nf(p,"const q=o.userData.nfInteriorProp;if(q)o.visible=window.WorldOverhaul.propVisible(st,q.x,q.z,facing);","const q=o.userData.nfInteriorProp;if(q)o.visible=window.WorldOverhaul.propVisible(st,q.x,q.z,facing);const loot=o.userData.nfLoot;if(loot)o.visible=!window.WorldExpeditionContent.searched(st,loot.id);")
nf(p,"status.expeditionInterior.searchTarget=c?.id||null;","status.expeditionInterior.searchTarget=c?.id||null;const visibleLoot=[];world.traverseVisible(o=>{if(o.userData.nfLoot)visibleLoot.push(...o.userData.nfLoot.items);});status.expeditionInterior.visibleLoot=visibleLoot;")
shutil.copyfile(src/'physical-loot.test.cjs',Path('project/tests/physical-loot.test.cjs'))
