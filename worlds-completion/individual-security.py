from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
p=r/'world-overhaul.js'
nf(p,"return {...q,p};}\nfunction secured(p)", """structure(p,q.b);return {...q,p};}
const wallSides=['north','east','south','west'];
function structure(p,b){if(!p||!b)return null;const count=Math.max(1,Math.min(12,Math.floor(b.w/3.5)));
 if(!p.structure)p.structure={walls:Object.fromEntries(wallSides.map(k=>[k,p.wall])),windows:Array.from({length:count},()=>({condition:p.window,boarded:!!p.boarded})),door:100,mirror:{wall:p.wall,window:p.window,boarded:!!p.boarded,door:p.door}};
 const a=p.structure,m=a.mirror;
 // Compatibility: older actions / older saves used building-wide condition.
 if(m.wall!==p.wall)for(const k of wallSides)a.walls[k]=p.wall;
 if(m.window!==p.window)for(const w of a.windows)w.condition=p.window;
 if(m.boarded!==!!p.boarded)for(const w of a.windows)w.boarded=!!p.boarded;
 if(m.door!==p.door)a.door=100;
 summarize(p,a);return a;
}
function summarize(p,a){p.wall=Math.min(...wallSides.map(k=>a.walls[k]));p.window=Math.min(...a.windows.map(w=>w.condition));p.boarded=a.windows.every(w=>w.boarded);a.mirror={wall:p.wall,window:p.window,boarded:p.boarded,door:p.door};}
function validStructure(a){return a===undefined||obj(a)&&obj(a.walls)&&Object.keys(a.walls).length===4&&wallSides.every(k=>num(a.walls[k]))&&Array.isArray(a.windows)&&a.windows.length>=1&&a.windows.length<=12&&a.windows.every(w=>obj(w)&&num(w.condition)&&typeof w.boarded==='boolean')&&num(a.door)&&obj(a.mirror)&&num(a.mirror.wall)&&num(a.mirror.window)&&typeof a.mirror.boarded==='boolean'&&['open','metal'].includes(a.mirror.door);}
function fixtures(s){const q=place(s);if(!q)return [];const b=q.b,a=structure(q.p,b);return [
 {kind:'door',id:'door',name:'Front door',x:b.x,z:b.z+b.d/2-.65,condition:a.door,locked:q.p.door==='metal'},
 ...a.windows.map((w,i)=>({kind:'window',id:'window:'+i,name:'Rear window '+(i+1),x:b.x-b.w/2+b.w*(i+.5)/a.windows.length,z:b.z-b.d/2+.65,...w})),
 ...wallSides.map(k=>({kind:'wall',id:'wall:'+k,name:k[0].toUpperCase()+k.slice(1)+' wall',x:b.x+(k==='east'?b.w/2-.65:k==='west'?-b.w/2+.65:0),z:b.z+(k==='south'?b.d/2-.65:k==='north'?-b.d/2+.65:0),condition:a.walls[k]}))];}
function fixtureAction(s,id,action){const q=place(s),f=q&&fixtures(s).find(v=>v.id===id);if(!f||s.dead||Math.hypot(s.x-f.x,s.z-f.z)>3||s.enemies.some(e=>e.hp>0&&canSee(s,e)&&Math.hypot(e.x-s.x,e.z-s.z)<4))return false;const p=q.p,a=structure(p,q.b),tool=k=>root.Catalog?.toolsAvailable(s,k,'shelter')!==false;
 if(f.kind==='door'){if(action==='unlock'&&p.door==='metal')p.door='open';else if(action==='lock'&&p.door!=='metal'&&tool('lock')&&consume(s,{iron:3,wood:1})){p.door='metal';a.door=100;}else return false;}
 else if(f.kind==='window'){const w=a.windows[Number(f.id.split(':')[1])];if(action==='board'&&(!w.boarded||w.condition<100)&&tool('board')&&consume(s,{wood:2})){w.condition=100;w.boarded=true;}else if(action==='unboard'&&w.boarded&&tool('board'))w.boarded=false;else return false;}
 else if(f.kind==='wall'&&action==='repair'&&f.condition<100&&tool('wall')&&consume(s,{wood:2,stone:1}))a.walls[f.id.split(':')[1]]=100;
 else return false;
 summarize(p,a);skill(s,'carpentry',2);return true;
}
function opening(p,b,e,openOnly=false,plan=null){const a=structure(p,b);if(!a||secured(p))return null;const res=[],push=(kind,id,x,z,ix,iz,condition)=>{let at={x:ix,z:iz};if(plan&&root.WorldExpeditionInterior?.solid(plan,ix,iz)){const vec={x:b.x-ix,z:b.z-iz},len=Math.hypot(vec.x,vec.z)||1;for(const d of [.4,.8,1.2,1.6]){const point={x:ix+vec.x/len*d,z:iz+vec.z/len*d};if(!root.WorldExpeditionInterior.solid(plan,point.x,point.z)){at=point;break;}}if(root.WorldExpeditionInterior.solid(plan,at.x,at.z))return;}res.push({kind,id,x,z,at,condition});};
 if(p.door!=='metal')push('door','door',b.door?.x??b.x,b.door?.z??b.z+b.d/2+.65,b.x,b.z+b.d/2-.72,0);
 for(const [i,w] of a.windows.entries()){if(openOnly?w.condition>0:w.boarded&&w.condition===100)continue;const x=b.x-b.w/2+b.w*(i+.5)/a.windows.length;push('window','window:'+i,x,b.z-b.d/2-.75,x,b.z-b.d/2+.72,w.condition);}
 for(const k of wallSides){const condition=a.walls[k];if(openOnly?condition>0:condition===100)continue;const dx=k==='east'?1:k==='west'?-1:0,dz=k==='south'?1:k==='north'?-1:0;push('wall','wall:'+k,b.x+dx*(b.w/2+.75),b.z+dz*(b.d/2+.75),b.x+dx*(b.w/2-.72),b.z+dz*(b.d/2-.72),condition);}
 return res.sort((u,v)=>Math.hypot(e.x-u.x,e.z-u.z)-Math.hypot(e.x-v.x,e.z-v.z))[0]||null;
}
function damageOpening(p,b,q,damage){const a=structure(p,b);if(!q||!a)return false;if(q.kind==='window'){const w=a.windows[Number(q.id.split(':')[1])];w.condition=Math.max(0,w.condition-damage);if(!w.condition)w.boarded=false;summarize(p,a);return w.condition===0;}if(q.kind==='wall'){const k=q.id.split(':')[1];a.walls[k]=Math.max(0,a.walls[k]-damage);summarize(p,a);return a.walls[k]===0;}return p.door!=='metal';}
function secured(p)""")
nf(p,"k.length<150&&obj(v)&&['open','metal'].includes(v.door)","k.length<150&&obj(v)&&validStructure(v.structure)&&['open','metal'].includes(v.door)")
nf(p,"[p.door,p.window,p.wall,!!p.boarded,!!p.curtains].join(\":\")","[p.door,p.window,p.wall,!!p.boarded,!!p.curtains,JSON.stringify(p.structure||null)].join(\":\")")
nf(p,"const api={flashlightOn,","const api={structure,fixtures,fixtureAction,opening,damageOpening,flashlightOn,")
p=r/'expedition-threats.js'
nf(p,"const b=plan.building,window=site.p.door==='metal',opening=window?{x:b.x,z:b.z-b.d/2-.75}:b.door;if(Math.hypot(e.x-opening.x,e.z-opening.z)>2.3)continue;","const b=plan.building,opening=root.WorldOverhaul?.opening(site.p,b,e,true,plan);if(!opening||Math.hypot(e.x-opening.x,e.z-opening.z)>2.3)continue;")
nf(p,"const at=window?{x:b.x,z:b.z-b.d/2+.72}:plan.entry;if(I.solid(plan,at.x,at.z))continue;","const at=opening.at;if(I.solid(plan,at.x,at.z))continue;")
nf(p,"const key='exp:'+a.map+':'+a.id,records=data(s).records,c=collision(a.map,s.world.seed|0),window=p.door==='metal',target=window?{x:b.x,z:b.z-b.d/2-.75}:b.door;for(const [id,e] of Object.entries(records)){if(!id.startsWith('wt:'+a.map+':')||e.hp<=0||e.looted||e.nfInside||!(root.WorldMovement?.breachInterest(s,e,target)??Math.hypot(e.x-target.x,e.z-target.z)<=2.2))continue;",
"""const key='exp:'+a.map+':'+a.id,records=data(s).records,c=collision(a.map,s.world.seed|0),plan=root.WorldExpeditionInterior?.current(s);for(const [id,e] of Object.entries(records)){if(!id.startsWith('wt:'+a.map+':')||e.hp<=0||e.looted||e.nfInside)continue;const target=root.WorldOverhaul?.opening(p,b,e,false,plan);if(!target||!(root.WorldMovement?.breachInterest(s,e,target)??Math.hypot(e.x-target.x,e.z-target.z)<=2.2))continue;""")
nf(p,"if(window&&p.window>0){p.window=Math.max(0,p.window-18);if(p.window>0)continue;}\n const at={x:b.x,z:window?b.z-b.d/2+.72:b.z+b.d/2-.72},inside={...e,...at,nfInside:key,nfInsideFloor:0,nfCrawl:window?1.5:0};", "if(!root.WorldOverhaul?.damageOpening(p,b,target,18))continue;\n const at=target.at,inside={...e,...at,nfInside:key,nfInsideFloor:0,nfCrawl:target.kind==='window'?1.5:0};")
p=r/'world-overhaul-ui.js'
nf(p,"const list=[['lock','Fit and lock metal door", """p.append(btn('Inspect individual doors, windows & walls',buildingSecurity));
const list=[['lock','Fit and lock metal door""")
nf(p,"for(const [k,t,show] of list)if(show&&O.utilityNearby(s,k))","for(const [k,t,show] of list)if(show&&(!WorldExpeditionInterior.active(s)||!['lock','unlock','board','wall'].includes(k))&&O.utilityNearby(s,k))")
nf(p,"function refrigerator(){","""function buildingSecurity(){const p=panel('Building security'),fs=O.fixtures(s);para(p,'Approach an opening or wall before repairing it. Every window and wall has its own condition.');
 for(const f of fs){const near=Math.hypot(f.x-s.x,f.z-s.z)<=3;sectionTitle(p,f.name);para(p,pct(f.condition)+(f.kind==='door'?(f.locked?' · Locked metal':' · Unsecured'):f.kind==='window'?(f.boarded?' · Boarded':' · Unboarded'):'')+(near?'':' · Too far away'));
 const options=f.kind==='door'?[f.locked?['unlock','Unlock door']:['lock','Fit and lock metal door · 3 iron, 1 wood']]:f.kind==='window'?(f.boarded&&f.condition===100?[['unboard','Remove boards']]:[['board','Repair and board · 2 wood']]):f.condition<100?[['repair','Repair wall · 2 wood, 1 stone']]:[];
 for(const [k,label] of options){const b=btn(label,()=>{if(O.fixtureAction(s,f.id,k)){persist();buildingSecurity();}else toast('Move closer or obtain the tools and materials.');});b.disabled=!near;p.append(b);}
 }p.append(btn('Shelter utilities',shelter),btn('Resume',closePanel));}
function refrigerator(){""")
p=Path('project/tools/visual-runtime.mjs')
nf(p,"const panes=Math.max(1,Math.floor(b.w/3.5));","const panes=Math.max(1,Math.floor(b.w/3.5)),structure=security&&window.WorldOverhaul?.structure(security,b);")
nf(p,"if(!security||security.window>0)B(mat(0x758c8e),x,1.36,-bd+.14,.88,.62,.045);if(security?.boarded&&security.window>0)", "const windowState=structure?.windows[k]||{condition:security?.window??100,boarded:security?.boarded};if(windowState.condition>0)B(mat(windowState.condition<50?0x485858:0x758c8e),x,1.36,-bd+.14,.88,.62,.045);if(windowState.boarded&&windowState.condition>0)")
nf(p,"// The same prop footprints are authoritative", """if(structure)for(const side of ['north','east','south','west']){const damage=100-structure.walls[side];if(damage<=0)continue;const east=side==='east',west=side==='west',sidewall=east||west,x=sidewall?(east?bw:-bw):0,z=sidewall?0:side==='north'?-bd:bd;for(let i=0;i<Math.min(8,Math.ceil(damage/13));i++)B(mat(0x625d54),x+(sidewall?0:(i-3)*.21),.20+(i%3)*.12,z+(sidewall?(i-3)*.21:0),sidewall?.19:.16,.10,sidewall?.16:.19);}
 // The same prop footprints are authoritative""")
shutil.copyfile(src/'individual-security.test.cjs',Path('project/tests/individual-security.test.cjs'))
