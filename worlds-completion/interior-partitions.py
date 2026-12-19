from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:130]);p.write_text(s.replace(a,b,1))
p=r/'expedition-interior.js'
nf(p,"const key=[map,seed,M.version(seed),id,floor].join(':');","const divided=s?.world?.expeditionPartitions?.[id]===1;const key=[map,seed,M.version(seed),id,floor,divided?1:0].join(':');")
nf(p,"const plan={building:b,style:c,variant,props,entry,stash,access,floor,floors:floors(b),","""// Large public buildings have collision-authoritative room dividers along a
 // clear central corridor. The left-hand service bays preserve the accessible
 // legacy primary cabinet, while the right-hand rooms have deeper divisions.
 const partitions=[];
 if(divided&&b.w>=9&&b.d>=8){for(const side of [-1,1])for(let k=1;k<count;k++){
  const inner=side<0?b.w/2-1.95:1.50,outer=b.w/2-.20,w=outer-inner;
  if(w<.6)continue;const q={id:'partition:'+side+':'+k,x:b.x+side*(inner+outer)/2,z:b.z-b.d/2+.65+step*k,w,d:.16,side};
  if(!props.some(p=>Math.abs(p.x-q.x)<(p.w+q.w)/2+.06&&Math.abs(p.z-q.z)<(p.d+q.d)/2+.06))partitions.push(q);
 }}
 const plan={building:b,style:c,variant,props,partitions,entry,stash,access,floor,floors:floors(b),""")
nf(p,"return plan.props.some(p=>{const dx=Math.max(0,Math.abs(x-p.x)-p.w/2),dz=Math.max(0,Math.abs(z-p.z)-p.d/2);return dx*dx+dz*dz<r*r;});","""const blocks=p=>{const dx=Math.max(0,Math.abs(x-p.x)-p.w/2),dz=Math.max(0,Math.abs(z-p.z)-p.d/2);return dx*dx+dz*dz<r*r;};
 return plan.props.some(blocks)||(plan.partitions||[]).some(blocks);""")
nf(p,"function active(s){return !!s?.world?.expeditionInterior;}","""function active(s){return !!s?.world?.expeditionInterior;}
// Segment/rectangle clipping gives visibility and interaction the same wall
// geometry as walking, without treating low furniture as an opaque wall.
function wallCrosses(w,ax,az,bx,bz){let lo=0,hi=1;for(const [a,b,c,half] of [[ax,bx,w.x,w.w/2],[az,bz,w.z,w.d/2]]){const d=b-a;if(Math.abs(d)<1e-9){if(a<c-half||a>c+half)return false;continue;}let u=(c-half-a)/d,v=(c+half-a)/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)return false;}return hi>.0001&&lo<.9999;}
function partitionClear(s,x,z,ax=s.x,az=s.z){const p=current(s);return !p?.partitions?.some(w=>wallCrosses(w,ax,az,x,z));}
function validPartitions(s){const a=s.world.expeditionPartitions;return a===undefined||s.world.genre==='apocalypse'&&a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length<=2000&&Object.entries(a).every(([id,v])=>/^map[0-2]_-?\\d{1,3}_-?\\d{1,3}(?:_s[0-3]|_l0)?$/.test(id)&&v===1);}
function enablePartitions(s,b){if(s.world.genre!=='apocalypse'||b.custom||b.w<9||b.d<8||s.world.expeditionPartitions?.[b.id]===1)return;
 // Homes already rearranged with the older layout retain their exact furniture
 // footprints; an old indoor checkpoint remains valid until leaving/re-entering.
 if(Object.keys(s.world.expeditionFurniture||{}).some(k=>k.startsWith(b.id+':f')))return;
 const a=s.world.expeditionPartitions??={};if(Object.keys(a).length<2000)a[b.id]=1;
}""")
nf(p,"const plan={...base,props};\n if(solid(plan,base.entry.x","const plan={...base,props};\n if((base.partitions||[]).some(w=>props.some(q=>overlap(w,q))))return null;\n if(solid(plan,base.entry.x")
nf(p,"base.building.customKind||'',JSON.stringify(edits)","base.building.customKind||'',base.partitions?.length||0,JSON.stringify(edits)")
nf(p,"movable.has(q.type)&&boxDistance(q,s.x,s.z)<=1.0","movable.has(q.type)&&boxDistance(q,s.x,s.z)<=1.0&&partitionClear(s,q.x,q.z)")
nf(p,"['bed','bunk'].includes(q.type)&&boxDistance(q,s.x,s.z)<=1.25","['bed','bunk'].includes(q.type)&&boxDistance(q,s.x,s.z)<=1.25&&partitionClear(s,q.x,q.z)")
nf(p,"threats()?.pause(s);w.expeditionInterior={version:1,map:q.map,id,position:{...p.entry}};Object.assign(s,p.entry);threats()?.pause(s);globalThis.WorldOverhaul?.entry(s);","""threats()?.pause(s);enablePartitions(s,p.building);w.expeditionInterior={version:1,map:q.map,id,position:{...p.entry}};Object.assign(s,p.entry);threats()?.pause(s);
 const now=current(s);if(now?.partitions?.length){let changed=false;for(const e of s.enemies)if(e.nfInside&&e.hp>0&&now.partitions.some(w=>Math.abs(e.x-w.x)<w.w/2+.32&&Math.abs(e.z-w.z)<w.d/2+.32)){const free=[{x:e.x,z:e.z+.6},{x:e.x,z:e.z-.6},{x:now.building.x,z:e.z}].find(v=>!solid(now,v.x,v.z,.32)&&Math.hypot(v.x-s.x,v.z-s.z)>1);if(free){Object.assign(e,free);changed=true;}}if(changed)threats()?.capture(s,true);}
 globalThis.WorldOverhaul?.entry(s);""")

nf(p,"Math.hypot(s.x-p.access.x,s.z-p.access.z)<=REACH?p.stash","Math.hypot(s.x-p.access.x,s.z-p.access.z)<=REACH&&partitionClear(s,p.access.x,p.access.z)?p.stash")
nf(p,"if(d<=c.reach&&d<distance){","if(d<=c.reach&&d<distance&&partitionClear(s,c.access.x,c.access.z)){")
# API object is on one line in the original project.
nf(p,"const api={","const api={partitionClear,validPartitions,")
p=r/'save-audit.js'
nf(p,"function valid(s){const T=","function valid(s){const I=typeof module!=='undefined'?require('./expedition-interior.js'):root.WorldExpeditionInterior;if(s?.world?.expeditionPartitions!==undefined&&!I?.validPartitions?.(s))return false;const T=")
p=r/'combat-v2.js'
nf(p,"if(e?.expedition&&root.WorldExpedition?.active(s))return root.WorldExpeditionThreats?.los(s,e)!==false;","if(root.WorldExpeditionInterior?.active(s))return root.WorldExpeditionInterior.partitionClear?.(s,e.x,e.z)!==false;if(e?.expedition&&root.WorldExpedition?.active(s))return root.WorldExpeditionThreats?.los(s,e)!==false;")
p=r/'world-overhaul.js'
nf(p,"p.props.some(q=>q.type===kind&&Math.hypot(q.x-s.x,q.z-s.z)<2.2)","p.props.some(q=>q.type===kind&&Math.hypot(q.x-s.x,q.z-s.z)<2.2&&root.WorldExpeditionInterior?.partitionClear?.(s,q.x,q.z)!==false)")
nf(p,"if(d<=3.2)return true;if(d>fog(s).range)","if(root.WorldExpeditionInterior?.partitionClear?.(s,e.x,e.z)===false)return false;if(d<=3.2)return true;if(d>fog(s).range)")
nf(p,"return !!state(s).map.rooms[q.roomKey]?.[Math.floor((x-q.b.x)/2)+':'+Math.floor((z-q.b.z)/2)];","return root.WorldExpeditionInterior?.partitionClear?.(s,x,z)!==false&&!!state(s).map.rooms[q.roomKey]?.[Math.floor((x-q.b.x)/2)+':'+Math.floor((z-q.b.z)/2)];")
p=r/'movement.js'
nf(p,"if(e.nfInside&&root.WorldOverhaul?.canSee(s,e)){const x=e.x+Math.sin(h)*len,z=e.z+Math.cos(h)*len;if(!I.blocked(s,x,z)){e.x=x;e.z=z;return true;}return false;}","""if(e.nfInside&&root.WorldOverhaul?.canSee(s,e)){const inside=root.WorldExpeditionInterior?.active(s),blocked=(x,z)=>inside?root.WorldExpeditionInterior.blocked(s,x,z):I.blocked(s,x,z);
 const p=inside?root.WorldExpeditionInterior.current(s):null,headings=[h];if(p?.partitions?.length&&root.WorldExpeditionInterior.partitionClear(s,target.x,target.z,e.x,e.z)===false)headings.unshift(Math.atan2(p.building.x-e.x,0));
 for(const angle of headings)for(const off of [0,.45,-.45,.90,-.90,1.35,-1.35]){const x=e.x+Math.sin(angle+off)*len,z=e.z+Math.cos(angle+off)*len;if(!blocked(x,z)){e.x=x;e.z=z;return true;}}return false;}""")
p=Path('project/tools/visual-runtime.mjs')
nf(p," // Stripes, signage colors, and rugs are attached to the surface, not extra obstacles.",""" for(const q of p.partitions||[]){const x=q.x-b.x,z=q.z-b.z;B(wall,x,.48,z,q.w,.96,q.d);B(edge,x,.98,z,q.w+.03,.04,q.d+.035);B(accent,x,.105,z,q.w+.02,.10,q.d+.025);}
 // Stripes, signage colors, and rugs are attached to the surface, not extra obstacles.""")
nf(p,"style:c.floor,searchables:p.containers.length};","style:c.floor,searchables:p.containers.length,partitions:p.partitions?.length||0};")
shutil.copyfile(src/'interior-partitions.test.cjs',Path('project/tests/interior-partitions.test.cjs'))
