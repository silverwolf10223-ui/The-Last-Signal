from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:200]);p.write_text(s.replace(a,b,1))
p=r/'immersion.js'
edit(p,'function layout(s){','function baseLayout(s){')
edit(p,'function room(s){','function layout(s){const base=baseLayout(s),extra=root.Settlement?.buildings(s)||[];return extra.length?{...base,buildings:[...base.buildings,...extra]}:base;}\nfunction room(s){')
edit(p,'if(r)return !inside(r,x,z,-.32);return layout(s).buildings.some(b=>inside(b,x,z,.30));','if(r)return !inside(r,x,z,-.32)||!!root.Settlement?.blocked(s,x,z);return layout(s).buildings.some(b=>inside(b,x,z,.30))||!!root.Settlement?.blocked(s,x,z);')
edit(p,'s.x=b.door.x;s.z=b.door.z+.5;}for(const o','if(b){s.x=b.door.x;s.z=b.door.z+.5;}else{for(let i=0;i<32;i++){const a=i*Math.PI/4,rad=.5+Math.floor(i/8)*.65,x=s.x+Math.cos(a)*rad,z=s.z+Math.sin(a)*rad;if(!blocked(s,x,z)){s.x=x;s.z=z;break;}}}}for(const o')
p=r/'simulation.js'
edit(p,'if(s.world===w)root.NPCLife?.hour(s);','if(s.world===w){root.NPCLife?.hour(s);root.Settlement?.hour(s);}')
p=r/'npc-life.js'
edit(p,"function command(s,id,mode){const e=active(s,id);","function command(s,id,mode){if(root.Settlement?.assigned(s,id))return false;const e=active(s,id);")
p=r/'expansion.js'
edit(p,"if(root.NPCLife&&!root.NPCLife.valid(x))throw Error('Invalid NPC save data.');","if(root.NPCLife&&!root.NPCLife.valid(x))throw Error('Invalid NPC save data.');if(root.Settlement&&!root.Settlement.valid(x))throw Error('Invalid settlement data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="settlement.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="settlement-ui.js"></script></body>')
for n in ['settlement.js','settlement-ui.js']:(r/n).write_text((Path('worlds-settlement')/n).read_text())
p=Path('project/tools/visual-runtime.mjs')
edit(p,"(open?.id||'outside');if(key!==worldKey)","(open?.id||'outside')+':'+(window.Settlement?.key(st)||0);if(key!==worldKey)")
edit(p,'batchStatic(world);','''if(window.Settlement){for(const p of window.Settlement.parts(state)){if(p.room!==(open?.id||null)||["shelter","store"].includes(p.kind))continue;const x=p.x,z=p.z;
if(p.kind==="fence"||p.kind==="gate"){const m=p.level===1?materials.timber:materials.stone;if(p.kind==="gate"&&p.open){box(world,m,x-p.w*.45,.75,z-p.d*.45,.22,1.5,.22);box(world,m,x+p.w*.45,.75,z+p.d*.45,.22,1.5,.22);}else box(world,m,x,.75,z,p.w,1.5,p.d);}
else if(p.kind==="garden"){box(world,materials.dark,x,.065,z,p.w,.13,p.d);if(p.crop)for(let i=0;i<6;i++)shape(world,leafGeo,materials.grass,x+(i%3-1)*.52,.18+p.crop.growth*.018,z+(i<3?-.36:.36),.18,.20+p.crop.growth*.04,.18);}
else if(p.kind==="bench"){box(world,materials.timber,x,.83,z,p.w,.14,p.d);for(const a of [-1,1])for(const b of [-1,1])box(world,materials.timber,x+a*p.w*.40,.38,z+b*p.d*.35,.13,.76,.13);}
else if(p.kind==="chair"){box(world,materials.timber,x,.45,z,.6,.12,.6);box(world,materials.timber,x,.82,z-.25,.6,.68,.12);for(const a of [-1,1])for(const b of [-1,1])box(world,materials.timber,x+a*.23,.20,z+b*.23,.09,.4,.09);}
else if(p.kind==="table"){box(world,materials.timber,x,.76,z,p.w,.12,p.d);for(const a of [-1,1])for(const b of [-1,1])box(world,materials.timber,x+a*.5,.35,z+b*.30,.12,.7,.12);}
else if(p.kind==="shelf"){for(let i=0;i<3;i++)box(world,materials.timber,x,.2+i*.5,z,p.w,.08,p.d);for(const a of [-1,1])box(world,materials.timber,x+a*.52,.7,z,.08,1.4,p.d);}
else if(p.kind==="bed"){box(world,materials.timber,x,.25,z,p.w,.35,p.d);box(world,materials.cloth,x,.47,z,p.w-.1,.18,p.d-.1);box(world,materials.trim,x,.60,z-p.d*.33,p.w*.72,.12,.45);}
}}batchStatic(world);''')

p=r/'expansion.js'
edit(p,'return a.map(([id,label])=>({id,label}));','return a.filter(([id])=>!root.Settlement||!["plant","waterCrop","harvest","worker","supplies"].includes(id)||(["waterCrop","harvest"].includes(id)&&r.crops)||id==="supplies"&&r.supplies>0).map(([id,label])=>({id,label}));')
