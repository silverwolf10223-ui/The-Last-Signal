# Persistent infected identities and security across wilderness as well as town.
from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('expedition-threats.js',r'(-?\d+):([0-1])$/',r'(-?\d+):([0-9]|1[0-9])$/')
nf('expedition-threats.js','function defs(map,i,j,seed){','''const typeStats={walker:52,shambler:60,runner:42,infectedWorker:70,armored:100};
function kindAt(map,i,j,seed,r){const t=M.theme(map,i,j,seed),military=M.landmarks(map).some(b=>b.kind==='military'&&Math.hypot(b.i-i,b.j-j)<3);if(military&&r<.20)return 'armored';if(map===2&&r>.86)return 'runner';if(map===2&&['industrial','downtown','commercial'].includes(t)&&r<.30)return 'infectedWorker';return r<.44?'shambler':'walker';}
function defs(map,i,j,seed){''')
nf('expedition-threats.js',"const maxHp=map===2?64:map===1?48:54,id='wt:'","const nfKind=kindAt(map,i,j,seed,W.hash(i*13+k,j,seed+7921)),maxHp=typeStats[nfKind],id='wt:'")
nf('expedition-threats.js',"out.push({id,x,z,hp:maxHp,maxHp,kind:","out.push({id,x,z,hp:maxHp,maxHp,nfKind,kind:")
nf('expedition-threats.js','const i=Number(m[2]),j=Number(m[3]);','const i=Number(m[2]),j=Number(m[3]),slot=Number(m[4]);if(slot>=2&&(!finite(v.homeX)||!finite(v.homeZ)||!Object.hasOwn(typeStats,v.nfKind)||v.maxHp!==typeStats[v.nfKind]||v.hp>v.maxHp))return false;if(v.nfInside!==undefined&&(typeof v.nfInside!=="string"||!/^exp:[0-2]:map[0-2]_-?\\d+_-?\\d+(?:_s[0-3]|_l0)?$/.test(v.nfInside)||v.nfInsideFloor!==0))return false;if(v.nfCrawl!==undefined&&(!finite(v.nfCrawl)||v.nfCrawl<0||v.nfCrawl>2))return false;')
nf('expedition-threats.js','recordValid(q.id,{x:q.x,z:q.z,hp:q.hp,looted:!!q.looted})','recordValid(q.id,{...q,looted:!!q.looted})')
nf('expedition-threats.js','function capture(s){','function capture(s,force=false){')
nf('expedition-threats.js','const v={x:e.x,z:e.z,hp:e.hp,looted:!!e.looted};','const v={x:e.x,z:e.z,hp:e.hp,looted:!!e.looted};if(e.nfKind){v.nfKind=e.nfKind;v.maxHp=e.maxHp;v.homeX=e.homeX;v.homeZ=e.homeZ;}if(e.nfInside){v.nfInside=e.nfInside;v.nfInsideFloor=e.nfInsideFloor??0;v.nfCrawl=e.nfCrawl||0;}')
nf('expedition-threats.js','if(size<LIMIT&&(e.hp<e.maxHp','if(size<LIMIT&&(force||e.hp<e.maxHp')
nf('expedition-threats.js','function pause(s){if(active(s)){activate(s);capture(s);s.enemies=[];runtime.delete(s);}}','''function actorRecord(id,r){return {id,kind:'infected',type:'infected',expedition:true,alerted:false,homeX:r.homeX??r.x,homeZ:r.homeZ??r.z,maxHp:r.maxHp??Math.max(52,r.hp),...r};}
function pause(s){if(active(s)){activate(s);capture(s,true);const a=s.world.expeditionInterior,key=a?'exp:'+a.map+':'+a.id:null;s.enemies=key&&(a.floor??0)===0?Object.entries(data(s).records).filter(([id,q])=>q.nfInside===key&&!q.looted).map(([id,q])=>actorRecord(id,q)):[];runtime.delete(s);}}
function localDefs(s,map,i,j,seed){const a=defs(map,i,j,seed).slice(),records=data(s).records;for(let k=2;k<20;k++){const id='wt:'+map+':'+i+':'+j+':'+k,r=records[id];if(r)a.push(actorRecord(id,r));}return a;}
function birth(s,h){const q=s.world.mapJourney;if(!q?.positions?.some(p=>p&&Math.max(Math.abs(p.x),Math.abs(p.z))>=96))return false;const d=data(s),r=d.records;if(Object.keys(r).length>=LIMIT)return false;const candidates=q.positions.map((p,i)=>p&&Math.max(Math.abs(p.x),Math.abs(p.z))>=96?i:-1).filter(i=>i>=0),map=candidates[Math.floor(W.hash(h,0,q.seed+3411)*candidates.length)],base=q.positions[map],c=collision(map,q.seed);
 for(let t=0;t<24;t++){const angle=W.hash(h,t,q.seed+5411)*Math.PI*2,dist=65+W.hash(t,h,q.seed+7721)*130,x=base.x+Math.sin(angle)*dist,z=base.z+Math.cos(angle)*dist;if(Math.max(Math.abs(x),Math.abs(z))<110||Math.abs(x)>W.DESIGN_HALF-5||Math.abs(z)>W.DESIGN_HALF-5||c.blocked({x,z},.45))continue;const i=Math.floor(x/W.SIZE),j=Math.floor(z/W.SIZE);if(Math.abs(i)>220||Math.abs(j)>220||M.generate(map,i,j,q.seed).buildings.some(b=>Math.hypot(x-b.door.x,z-b.door.z)<5.5))continue;for(let k=2;k<20;k++){const id='wt:'+map+':'+i+':'+j+':'+k;if(Object.hasOwn(r,id))continue;const nfKind=kindAt(map,i,j,q.seed,W.hash(h,k,q.seed+8122)),maxHp=typeStats[nfKind],e={x,z,hp:maxHp,maxHp,nfKind,homeX:x,homeZ:z,looted:false};if(!recordValid(id,e))break;r[id]=e;return true;}}
 return false;}
function migrate(s,day){if(!s.world.expeditionThreats)return 0;capture(s);const d=data(s),visible=new Set((s.enemies||[]).map(e=>e.id));let moved=0;for(const [id,e] of Object.entries(d.records)){if(e.hp<=0||e.looted||e.nfInside||visible.has(id))continue;const m=KEY.exec(id),map=Number(m[1]),i=Number(m[2]),j=Number(m[3]);if(W.hash(i+day,j+Number(m[4]),d.seed)<.60)continue;const hx=e.homeX??(i+.5)*W.SIZE,hz=e.homeZ??(j+.5)*W.SIZE,a=W.hash(i,j+day,d.seed+1)*Math.PI*2,c=collision(map,d.seed);for(const offset of [0,.7,-.7,1.4,-1.4]){const x=e.x+Math.cos(a+offset)*10,z=e.z+Math.sin(a+offset)*10;if(Math.hypot(x-hx,z-hz)>31||c.blocked({x,z},.4)||!recordValid(id,{...e,x,z}))continue;e.x=x;e.z=z;moved++;break;}}return moved;}
function breach(s,p,b){const a=s.world.expeditionInterior;if(!a||(a.floor??0)!==0||!p||p.door==='metal'&&p.window===100&&p.wall===100&&p.boarded)return false;const key='exp:'+a.map+':'+a.id,records=data(s).records,c=collision(a.map,s.world.seed|0),window=p.door==='metal',target=window?{x:b.x,z:b.z-b.d/2-.75}:b.door;for(const [id,e] of Object.entries(records)){if(!id.startsWith('wt:'+a.map+':')||e.hp<=0||e.looted||e.nfInside||Math.hypot(e.x-target.x,e.z-target.z)>18)continue;
 const d=Math.hypot(e.x-target.x,e.z-target.z);if(d>2){const angle=Math.atan2(target.x-e.x,target.z-e.z);for(const off of [0,.7,-.7,1.4,-1.4]){const q={x:e.x+Math.sin(angle+off)*.6,z:e.z+Math.cos(angle+off)*.6};if(!c.blocked(q,.35)&&recordValid(id,{...e,...q})){Object.assign(e,q);break;}}continue;}
 if(p.trap>0){p.trap=0;e.hp=Math.max(0,e.hp-35);continue;}if(window&&p.window>0){p.window=Math.max(0,p.window-18);if(p.window>0)continue;}
 const at={x:b.x,z:window?b.z-b.d/2+.72:b.z+b.d/2-.72},inside={...e,...at,nfInside:key,nfInsideFloor:0,nfCrawl:window?1.5:0};if(!recordValid(id,inside)||root.WorldExpeditionInterior?.blocked(s,at.x,at.z))continue;records[id]=inside;s.enemies.push(actorRecord(id,inside));return true;
 }return false;}''')
nf('expedition-threats.js',"q.expedition&&q.id.startsWith('wt:'+map+':')","q.expedition&&!q.nfInside&&q.id.startsWith('wt:'+map+':')")
nf('expedition-threats.js','for(const def of defs(map,a,b,seed)){','for(const def of localDefs(s,map,a,b,seed)){')
nf('expedition-threats.js','if(rec?.looted||existing?.looted)continue;','if(rec?.looted||rec?.nfInside||existing?.looted||existing?.nfInside)continue;')
nf('expedition-threats.js','records[e.id]={x:e.x,z:e.z,hp:0,looted:true};','records[e.id]={...records[e.id],x:e.x,z:e.z,hp:0,looted:true};')
nf('expedition-threats.js','const api={defs,','const api={kindAt,birth,migrate,breach,defs,')
# All new wilderness births consume the exact same ten-per-day budget used by towns.
nf('world-overhaul.js','if(a.count>=MAX_DAILY_SPAWNS)return false;const zone=','if(a.count>=MAX_DAILY_SPAWNS)return false;if(h%6===0&&root.WorldExpeditionThreats?.birth(s,h)){a.count++;return true;}const zone=')
nf('world-overhaul.js','a.migrationDay=d;let moved=0;','a.migrationDay=d;let moved=root.WorldExpeditionThreats?.migrate(s,d)||0;')
nf('world-overhaul.js','if(loc)return e.nfInside===loc.key;','if(loc)return e.nfInside===loc.key&&(e.nfInsideFloor??0)===(s.world.expeditionInterior?.floor??0);')
nf('world-overhaul.js','const p=loc.p??place(s)?.p;if(!p)return;','const p=loc.p??place(s)?.p;if(!p)return;if(root.WorldExpedition?.active(s)){if(root.WorldExpeditionThreats?.breach(s,p,loc.b))record(s,"An infected breached "+loc.b.name+".");return;}')
nf('world-overhaul.js','const door=loc.b.door||{x:loc.b.x,z:loc.b.z+loc.b.d/2};for(const e of list){','const door=loc.b.door||{x:loc.b.x,z:loc.b.z+loc.b.d/2},window=p.door==="metal",opening=window?{x:loc.b.x,z:loc.b.z-loc.b.d/2-.75}:door;for(const e of list){')
nf('world-overhaul.js','Math.hypot(e.x-door.x,e.z-door.z)>3.7)continue;','Math.hypot(e.x-opening.x,e.z-opening.z)>18)continue;if(Math.hypot(e.x-opening.x,e.z-opening.z)>2.2){root.WorldAccess?.stepToward(s,e,opening,.6,1.3);continue;}')
nf('world-overhaul.js','e.x=loc.b.x;e.z=loc.b.z+loc.b.d/2-.75;e.alerted=true;','e.x=loc.b.x;e.z=loc.b.z+(window?-loc.b.d/2+.72:loc.b.d/2-.75);e.nfInsideFloor=0;e.nfCrawl=window?1.5:0;e.alerted=true;')
nf('world-overhaul.js','function canSee(s,e){','function securityKey(s){const q=location(s),p=q&&state(s).places[q.key];return p?[p.door,p.window,p.wall,!!p.boarded,!!p.curtains].join(":"):"";}\nfunction canSee(s,e){')
nf('world-overhaul.js','const api={utilityNearby,','const api={securityKey,utilityNearby,')
nf('combat-v2.js','!s.world.expeditionInterior&&(!I.room(s)||s.enemies.some(e=>e.hp>0&&e.nfInside&&root.WorldOverhaul?.canSee(s,e)))','(!s.world.expeditionInterior&&!I.room(s)||s.enemies.some(e=>e.hp>0&&e.nfInside&&root.WorldOverhaul?.canSee(s,e)))')
nf('combat-v2.js',"if(e.hp<=0||root.WorldOverhaul?.canSee(s,e)===false)continue;const q=enemyCombat","if(e.hp<=0||root.WorldOverhaul?.canSee(s,e)===false)continue;if(e.nfCrawl>0){e.nfCrawl=Math.max(0,e.nfCrawl-dt);continue;}const q=enemyCombat")
nf('expedition-interior.js','a.floor=floor;a.position={...next.stairs};Object.assign(s,a.position);','threats()?.pause(s);a.floor=floor;a.position={...next.stairs};Object.assign(s,a.position);threats()?.pause(s);')
# Real visible secured windows and a reduced posture when infected pass through a broken window.
p=Path('project/tools/visual-runtime.mjs')
def nfr(a,b):
 s=p.read_text();assert a in s,a[:100];p.write_text(s.replace(a,b,1))
nfr("const b=p.building,c=p.style,local=new T.Group();","const b=p.building,c=p.style,security=window.WorldOverhaul?.place(st)?.p,local=new T.Group();")
nfr('B(mat(0x758c8e),x,1.36,-bd+.14,.88,.62,.045);','if(!security||security.window>0)B(mat(0x758c8e),x,1.36,-bd+.14,.88,.62,.045);if(security?.boarded&&security.window>0)for(let a=0;a<3;a++)B(wood,x,1.10+a*.24,-bd+.23,1.12,.17,.09);if(security?.curtains)B(soft,x,1.38,-bd+.24,1.04,.82,.07);')
nfr('B(metal,0,.035,bd-.06,1.12,.055,.31);','B(metal,0,.035,bd-.06,1.12,.055,.31);if(security?.door==="metal")B(metal,0,.48,bd-.04,1.04,.88,.16);')
nfr("+(st.world.expeditionInterior?.floor??0));if(key!==worldKey)","+(st.world.expeditionInterior?.floor??0))+':'+(window.WorldOverhaul?.securityKey(st)||'');if(key!==worldKey)")
nfr('const enemyY=e.expedition&&window.WorldExpedition?.active(st)?','const enemyY=e.nfInside&&window.WorldExpeditionInterior?.active(st)?window.WorldExpeditionInterior.current(st).ground:e.expedition&&window.WorldExpedition?.active(st)?')
nfr("a.fall=0;if(a.body)a.body.rotation.x=0;setMotion(a,v.wind>0","a.fall=0;a.root.scale.y=e.nfCrawl>0?.62:1;if(a.body)a.body.rotation.x=e.nfCrawl>0?.62:0;setMotion(a,v.wind>0")
nf('expedition-threats.js','if(!a||(a.floor??0)!==0||!p||','if(!a||(a.floor??0)!==0||s.enemies.filter(e=>e.hp>0).length>=MAX_ACTIVE||!p||')
nf('world-overhaul.js','if(root.WorldExpedition?.active(s))return;\n  for(const e of list){','if(root.WorldExpedition?.active(s)){for(const e of list){if(e.hp<=0||!e.expedition||root.WorldMovement?.detection(s,e))continue;e.alerted=false;const a=hash(s.world.seed,e.id,Math.floor(r.clock/7))*Math.PI*2;root.WorldExpeditionThreats?.pursue(s,e,{x:e.x+Math.sin(a)*2,z:e.z+Math.cos(a)*2},.20*speed(s,e),.1);}return;}\n  for(const e of list){')
shutil.copyfile(src/'infected-world.test.cjs',Path('project/tests/infected-world.test.cjs'))
