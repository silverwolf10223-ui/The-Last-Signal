from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('expedition-threats.js',"return Math.abs(v.x-(i+.5)*W.SIZE)<=W.SIZE/2+36&&Math.abs(v.z-(j+.5)*W.SIZE)<=W.SIZE/2+36&&Math.abs(v.x)<=W.DESIGN_HALF&&Math.abs(v.z)<=W.DESIGN_HALF;","""if(Math.max(Math.abs(v.x),Math.abs(v.z))>W.DESIGN_HALF)return false;
 // A migrated infected retains its immutable birth ID, but is anchored to a new real location.
 if(v.migrationDay!==undefined)return Number.isSafeInteger(v.migrationDay)&&v.migrationDay>=0&&v.migrationDay<=1000000&&finite(v.homeX)&&finite(v.homeZ)&&Math.max(Math.abs(v.homeX),Math.abs(v.homeZ))<=W.DESIGN_HALF&&Math.hypot(v.x-v.homeX,v.z-v.homeZ)<=52&&Object.hasOwn(typeStats,v.nfKind)&&v.maxHp===typeStats[v.nfKind]&&v.hp<=v.maxHp;
 return Math.abs(v.x-(i+.5)*W.SIZE)<=W.SIZE/2+36&&Math.abs(v.z-(j+.5)*W.SIZE)<=W.SIZE/2+36;""")
nf('expedition-threats.js',"if(e.nfInside){v.nfInside=e.nfInside;","if(e.migrationDay!==undefined)v.migrationDay=e.migrationDay;if(e.nfInside){v.nfInside=e.nfInside;")
start="function migrate(s,day){if(!s.world.expeditionThreats)return 0;";f=r/'expedition-threats.js';t=f.read_text();a=t.index(start);b=t.index('function breach(s,p,b)',a)
t=t[:a]+r'''// Known, unsecured buildings may be reoccupied by an existing infected that actually reaches an opening.
function vacancyIndex(s){const out=new Map();for(const [key,p] of Object.entries(s.world.overhaul?.places||{})){const m=/^exp:([0-2]):(map[0-2]_(-?\d+)_(-?\d+)(?:_s[0-3]|_l0|_p[0-9]{3,8})?)$/.exec(key);if(!m||!p||(p.door==='metal'&&p.window>0&&p.wall>0)||p.door==='metal'&&p.window===100&&p.wall===100&&p.boarded)continue;
 const k=m[1]+':'+m[3]+':'+m[4],list=out.get(k)||[];list.push({key,map:+m[1],id:m[2],p});out.set(k,list);}return out;}
function vacantEntry(s,records,id,e,map,day,index){const I=root.WorldExpeditionInterior;if(!I||!e.nfKind||!finite(e.maxHp))return false;const i=Math.floor(e.x/W.SIZE),j=Math.floor(e.z/W.SIZE);for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++)for(const site of index.get(map+':'+x+':'+z)||[]){
 if(s.world.expeditionInterior?.map===map&&s.world.expeditionInterior.id===site.id)continue;
 const plan=I.lookup(map,s.world.seed,site.id,0,s);if(!plan)continue;const b=plan.building,window=site.p.door==='metal',opening=window?{x:b.x,z:b.z-b.d/2-.75}:b.door;if(Math.hypot(e.x-opening.x,e.z-opening.z)>2.3)continue;
 if(Object.values(records).filter(q=>q.nfInside===site.key&&q.hp>0).length>=3)continue;
 const at=window?{x:b.x,z:b.z-b.d/2+.72}:plan.entry;if(I.solid(plan,at.x,at.z))continue;
 const q={...e,...at,homeX:at.x,homeZ:at.z,migrationDay:day,nfInside:site.key,nfInsideFloor:0,nfCrawl:0};if(!recordValid(id,q))continue;
 records[id]=q;return true;
 }return false;}
function migrate(s,day){
 if(!s.world.expeditionThreats||!Number.isSafeInteger(day)||day<0)return 0;
 capture(s);const records=data(s).records,ids=Object.keys(records),visible=new Set((s.enemies||[]).map(e=>e.id)),index=vacancyIndex(s);let moved=0,checks=0;
 // Rotate the scan and cap expensive path checks so long saves remain playable on low-memory phones.
 const start=ids.length?Math.floor(W.hash(day,ids.length,s.world.seed)*ids.length):0;
 for(let n=0;n<ids.length&&moved<64&&checks<96;n++){const id=ids[(start+n)%ids.length],e=records[id],m=KEY.exec(id);if(!m||e.hp<=0||e.looted||e.nfInside||visible.has(id)||e.migrationDay===day||!e.nfKind||!finite(e.maxHp))continue;
 const map=Number(m[1]),i=Math.floor(e.x/W.SIZE),j=Math.floor(e.z/W.SIZE),slot=Number(m[4]),activeMap=outdoor(s)||s.world.expeditionInterior?s.world.mapJourney?.map:null;
 if(map===activeMap&&Math.hypot(e.x-s.x,e.z-s.z)<48)continue;
 if(vacantEntry(s,records,id,e,map,day,index)){moved++;continue;}
 if(W.hash(i+day,j+slot,s.world.seed)<.60)continue;checks++;
 const a=W.hash(i,j+day,s.world.seed+1)*Math.PI*2,c=collision(map,s.world.seed),distance=36+W.hash(day+i,j+slot,s.world.seed+791)*36;
 let best=null;
 for(const offset of [0,.7,-.7,1.4,-1.4,2.1]){const dx=Math.cos(a+offset),dz=Math.sin(a+offset);let end=null;
   // Check the route in short segments, not just its destination.
   for(let d=2;d<=distance;d+=2){const p={x:e.x+dx*d,z:e.z+dz*d};if(Math.max(Math.abs(p.x),Math.abs(p.z))>W.DESIGN_HALF-2||c.blocked(p,.45)||map===activeMap&&root.Settlement?.blocked(s,p.x,p.z))break;end={...p,d};}
   if(end&&end.d>=12&&(!best||end.d>best.d))best=end;if(best?.d>=distance-2)break;
 }
 if(!best)continue;const q={...e,x:best.x,z:best.z,homeX:best.x,homeZ:best.z,migrationDay:day};
 if(!recordValid(id,q))continue;records[id]=q;moved++;vacantEntry(s,records,id,q,map,day,index);
 }return moved;
}
''' + t[b:];f.write_text(t)
# A long migration cannot re-materialize the original seeded actor at its birth point.
nf('expedition-threats.js',"if(col.blocked(e,.35)){if(!col.blocked(def,.35))e={...e,x:def.x,z:def.z};else continue;}","if(col.blocked(e,.35)){if(e.migrationDay===undefined&&!col.blocked(def,.35))e={...e,x:def.x,z:def.z};else continue;}")
nf('expedition-threats.js',"// Preserve pursuing enemies at the edge of the window instead of teleporting them away mid-combat.","""// Include migrated actors by their actual saved position even when their immutable birth cell is far away.
 const already=new Set(all.map(q=>q.e.id));for(const [id,rec] of Object.entries(d.records)){if(rec.migrationDay===undefined||rec.nfInside||rec.looted||already.has(id)||!id.startsWith('wt:'+map+':'))continue;
 const e=old.get(id)||actorRecord(id,rec),distance=Math.hypot(e.x-s.x,e.z-s.z);
 if(distance>RADIUS||!old.has(id)&&e.hp>0&&distance<MIN_NEW||col.blocked(e,.35))continue;all.push({e,distance});already.add(id);}
 // Preserve pursuing enemies at the edge of the window instead of teleporting them away mid-combat.""")
# Re-entering a building loads the saved population for that interior once its authoritative location is set.
nf('expedition-interior.js',"Object.assign(s,p.entry);globalThis.WorldOverhaul?.entry(s);","Object.assign(s,p.entry);threats()?.pause(s);globalThis.WorldOverhaul?.entry(s);")
shutil.copyfile(src/'roaming-population.test.cjs',Path('project/tests/roaming-population.test.cjs'))
