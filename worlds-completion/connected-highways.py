from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
p=r/'map-scenery.js'
nf(p,"return axis+sign*(map===1?24:18)*Math.sin(Math.PI*t)**2;","const seam=!vertical&&axis===0?Math.max(0,Math.min(1,(H-100-Math.abs(along))/180)):1;return axis+sign*(map===1?24:18)*Math.sin(Math.PI*t)**2*seam;")
nf(p,"return -.008+rolling*(.25+.75*blend);","const border=Math.max(0,Math.min(1,(H-Math.abs(x)-25)/150));return -.008+rolling*(.25+.75*blend)*border;")
# The border roads share the same width and clear traffic footprint.
nf(p,"function roadWidth", "function roadWidth") if False else None
# No roadside blocking geometry in the last leg of the shared highway.
nf(p,"if(!inside(x,z,2)||x-w/2<originX+.25","if(Math.abs(x)>H-60&&Math.abs(z)<7)return false;\n  if(!inside(x,z,2)||x-w/2<originX+.25")
nf(p,"if(!inside(x,z,4)||dist<4.2","if(Math.abs(x)>H-60&&Math.abs(z)<7)continue;\n  if(!inside(x,z,4)||dist<4.2")
p=r/'map-expedition.js'
nf(p,"function move(s,x,z,dt){",'''// The three streamed regions are adjoining world squares: desert -- country -- city.
 // Every crossing is a physical highway edge at z=0. No travel panel or fast-travel
 // action is needed; vehicle identities and explored records stay in their original files.
 const seam=4993;
 function highwayLinks(s){if(!active(s))return [];const map=s.world.mapJourney.map,order=[1,0,2],i=order.indexOf(map);return [-1,1].filter(dir=>order[i+dir]!==undefined).map(dir=>({map:order[i+dir],dir,x:dir*seam,z:0,distance:Math.hypot(dir*seam-s.x,s.z)}));}
 function roadDestination(s,x,z,dx){
 if(!active(s)||interior()?.active(s)||Math.abs(z)>2||!Number.isFinite(dx)||Math.abs(dx)<.01||Math.abs(s.z)>2.5)return null;
 const dir=Math.sign(dx),gate=highwayLinks(s).find(q=>q.dir===dir);
 if(!gate||x*dir<seam||s.x*dir<seam-2)return null;
 const point={x:-dir*(seam-4),z};return {map:gate.map,point,dir};
 }
 function crossRoad(s,d,carry){
 if(!d||interior()?.active(s)||!active(s)||root.WorldVehicles?.driver(s)&&!carry)return false;
 const gate=highwayLinks(s).find(q=>q.map===d.map&&q.dir===d.dir);if(!gate||Math.abs(s.x-gate.x)>2.1||Math.abs(s.z)>2.5)return false;
 const q=s.world.mapJourney,hit=M.collision(d.map,q.seed,16);if(hit.blocked(d.point,.40))return false;
 const c=control(s);threats()?.capture(s,true);if(!c.transfer(d.map,d.point))return false;
 threats()?.pause(s);s.world.mapJourney=c.snapshot();Object.assign(s,c.position());if(carry)carry(c.position(),d.map);threats()?.sync(s,true);root.WorldOverhaul?.discovery(s);return true;
 }
 function move(s,x,z,dt){''')
nf(p,"const c=control(s),before=c.snapshot(),prior=c.position(),q=c.advance", "const d=roadDestination(s,s.x+x*Math.min(.15,dt)*4,s.z+z*Math.min(.15,dt)*4,x);if(d&&crossRoad(s,d))return true;\n const c=control(s),before=c.snapshot(),prior=c.position(),q=c.advance")
nf(p,"const api={active,valid,","const api={highwayLinks,roadDestination,crossRoad,active,valid,")
p=r/'vehicles.js'
nf(p,"function drive(s,dx,dz,dt){",'''function crossHighway(s,a,v,tow,d){
 if(!d||!root.WorldExpedition)return false;
 const map=d.map,point=d.point,hit=M.collision(map,s.world.mapJourney.seed,16),yaw=v.yaw;
 const trailer=tow?{x:point.x-Math.sin(yaw)*3.85,z:point.z-Math.cos(yaw)*3.85,yaw}:null;
 const clearDestination=(p,car)=>{if(Math.max(Math.abs(p.x),Math.abs(p.z))>4997)return false;const w=car.type==='tank'?1.35:1.08,length=car.type==='tank'?2.15:1.86;for(const dx of [-w,0,w])for(const dz of [-length,0,length])if(hit.blocked({x:p.x+Math.cos(yaw)*dx+Math.sin(yaw)*dz,z:p.z-Math.sin(yaw)*dx+Math.cos(yaw)*dz},.2))return false;
 return !Object.values(state(s).cars).some(q=>q!==v&&q!==tow&&q.map===map&&Math.hypot(q.x-p.x,q.z-p.z)<3.4)&&!(s.world.settlement?.regions?.['e:'+map]?.parts||[]).some(q=>Math.abs(q.x-p.x)<q.w/2+2&&Math.abs(q.z-p.z)<q.d/2+2);};
 if(!clearDestination(point,v)||tow&&!clearDestination(trailer,tow))return false;
 a.crossing=true;try{return root.WorldExpedition.crossRoad(s,d,(p,region)=>{Object.assign(v,p,{map:region,crossedTo:region});if(tow)Object.assign(tow,trailer,{map:region,crossedTo:region});});}finally{a.crossing=false;}
}
function drive(s,dx,dz,dt){''')
nf(p,"const trailer=tow?towPosition(s,v,tow,x,z,v.yaw):null;if(a.speed>.02", "const border=expedition(s)?root.WorldExpedition?.roadDestination(s,x,z,x-v.x):null;if(border&&a.speed>.02&&crossHighway(s,a,v,tow,border)){v.fuel=clamp(v.fuel-dt*(.012+a.speed*.008)*(tow?1.5:1),0,types[v.type].tank);root.WorldMovement?.emitNoise(s,'engine');return true;}const trailer=tow?towPosition(s,v,tow,x,z,v.yaw):null;if(a.speed>.02")
nf(p,"&&Number(id.split(\":\")[1])===v.map)","&&(Number(id.split(\":\")[1])===v.map||v.crossedTo===v.map))")
nf(p,"Number(v.keySite[3])===v.map","Number(v.keySite[3])===Number(id.split(':')[1])")
p=r/'map-expedition-ui.js'
nf(p,"  for(let i=0;i<3;i++)p.append(btn(['Explore countryside','Explore desert','Explore city'][i],()=>{","""  if(WorldExpedition.active(s)){for(const link of WorldExpedition.highwayLinks(s)){const road=document.createElement('p');road.textContent=(link.dir<0?'West':'East')+' highway to '+WorldMapScenery.biome(link.map)+' · '+Math.round(link.distance/100)/10+' km · follow the road at Z 0';p.append(road);}}
  if(!WorldExpedition.active(s))for(let i=0;i<1;i++)p.append(btn(['Explore countryside','Explore desert','Explore city'][i],()=>{""")
shutil.copyfile(src/'connected-highways.test.cjs',Path('project/tests/connected-highways.test.cjs'))
