from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
p=r/'expedition-interior.js'
nf(p,"const threats=()=>", "const transitions=new WeakMap();\nconst threats=()=>")
nf(p,"function nearLoot(s){",'''// A transition has no persisted in-between checkpoint. Interrupting the app
// leaves the last valid floor/entrance, and one interact completes the action.
function transition(s){const q=transitions.get(s);if(!q)return null;const progress=Math.min(1,q.elapsed/q.duration),v=q.kind==='stairs'?progress:Math.max(0,(progress-.27)/.73);return {...q,progress,doorAngle:q.kind==='stairs'?0:Math.min(1,progress/.38)*Math.PI*.48,visual:{x:q.from.x+(q.to.x-q.from.x)*v,z:q.from.z+(q.to.z-q.from.z)*v,y:q.kind==='stairs'?q.rise*Math.min(1,v):0}};}
function beginTransition(s,kind,target){
 if(s.dead||transitions.has(s))return false;const w=s.world,p=current(s);let b,at,rise=0,duration=1;
 if(kind==='enter'){if(!w.mapExpedition?.active||active(s)||root.WorldVehicles?.driver(s))return false;const q=lookup(w.mapJourney.map,w.mapJourney.seed,target,0,s);if(!q||Math.hypot(s.x-q.building.door.x,s.z-q.building.door.z)>2.4)return false;b=q.building;at={x:b.x,z:b.z+b.d/2+.36};}
 else if(kind==='leave'){if(!atExit(s))return false;b=p.building;at={x:b.x,z:b.z+b.d/2-.36};}
 else if(kind==='stairs'){if(!p||!nearStairs(s)||Math.abs(target-p.floor)!==1||!p.floors.includes(target))return false;b=p.building;at={x:p.stairs.x,z:p.stairs.z+Math.min(1.95,b.d-2.3)};rise=(target-p.floor)*2.7;duration=1.8;}
 else return false;
 const from={x:s.x,z:s.z};transitions.set(s,{kind,target,id:b.id,from,to:at,rise,duration,elapsed:0});return true;
}
function cancelTransition(s){return transitions.delete(s);}
function advanceTransition(s,dt){const q=transitions.get(s);if(!q)return null;if(s.dead){transitions.delete(s);return {done:true,ok:false};}q.elapsed+=Math.min(.15,Math.max(0,Number(dt)||0));if(q.elapsed<q.duration)return {done:false};transitions.delete(s);const ok=q.kind==='enter'?enter(s,q.target):q.kind==='leave'?leave(s):switchFloor(s,q.target);if(ok&&q.kind==='stairs'){const p=current(s);if(p&&!solid(p,q.to.x,q.to.z)){Object.assign(s,q.to);s.world.expeditionInterior.position={...q.to};}}return {done:true,ok};}
function nearLoot(s){''')
nf(p,"const api={partitionClear,","const api={transition,beginTransition,advanceTransition,cancelTransition,partitionClear,")
nf(r/'map-expedition.js',"if(!active(s))return false;\n if(interior()?.active(s))return interior().move", "if(!active(s))return false;\n if(interior()?.transition?.(s))return true;\n if(interior()?.active(s))return interior().move")
p=r/'expedition-content-ui.js'
nf(p,"function collect(id){","""function animate(kind,target,message){const owner=s;if(!I.beginTransition(owner,kind,target))return false;let last=performance.now();
  function tick(now){if(s!==owner){I.cancelTransition(owner);return;}const result=I.advanceTransition(owner,document.hidden?0:(now-last)/1000);last=now;if(!result)return;if(result.done){if(result.ok)saveMessage(message);else toast('Movement interrupted.');return;}requestAnimationFrame(tick);}
  requestAnimationFrame(tick);return true;
 }
 function collect(id){""")
nf(p,"if(paused||s.dead)return;","if(paused||s.dead||I.transition?.(s))return;")
nf(p,"if(I.atExit(s)){if(I.leave(s))saveMessage('Left '+p.building.name+'.');return;}","if(I.atExit(s)){animate('leave',null,'Left '+p.building.name+'.');return;}")
nf(p,"if(I.switchFloor(s,f)){saveMessage('Entered '+(f===-1?'basement':f===0?'ground floor':'floor '+f)+'.');closePanel();}","if(animate('stairs',f,'Entered '+(f===-1?'basement':f===0?'ground floor':'floor '+f)+'.'))closePanel();")
nf(p,"if(I.enter(s,site.id.slice(2)))saveMessage('Entered '+site.name+'.');","if(animate('enter',site.id.slice(2),'Entered '+site.name+'.')){}")
nf(r/'render.js',"return !paused&&!window.NFAssetGate&&!document.hidden&&WorldPlayability.readyForCombat(s);","return !paused&&!window.NFAssetGate&&!document.hidden&&!window.WorldExpeditionInterior?.transition(s)&&WorldPlayability.readyForCombat(s);")
p=Path('project/tools/visual-runtime.mjs')
nf(p,"function makeRegionalFacility(g,b,materials,profile){",'''function swingDoor(parent,id,x,z,width,height,m,local=false){
 const hinge=new T.Group();hinge.position.set(x-width/2,0,z);hinge.userData.nfDoor=id;parent.add(hinge);box(hinge,m,width/2,height/2,0,width,height,.09);box(hinge,materials.trim,width*.86,height*.46,.07,.055,.12,.08);return hinge;
}
function makeRegionalFacility(g,b,materials,profile){''')
# materials is scoped to renderer but helper defined outside start; use material argument not outer materials.
nf(p,"box(hinge,materials.trim,width*.86", "box(hinge,m,width*.86")
nf(p,"box(g,kind==='military'?materials.metal:glass,x,1.06,front+.080,doorW-.10,1.83,.05);","swingDoor(g,b.id,x,front+.080,doorW-.10,1.83,kind==='military'?materials.metal:glass);")
nf(p,"box(g,materials.trim,x,1.99,front+.06,1.00,.095,.10);","box(g,materials.dark,x,.99,front+.075,.91,1.85,.065);swingDoor(g,b.id,x,front+.13,.83,1.78,materials.timber);box(g,materials.trim,x,1.99,front+.06,1.00,.095,.10);")
nf(p,"if(security?.door===\"metal\")B(metal,0,.48,bd-.04,1.04,.88,.16);","if(p.floor===0)swingDoor(local,b.id,0,bd-.04,1.04,.88,security?.door==='metal'?metal:darkwood,true);")
nf(p,"if(p.floors?.length>1){const sz=p.stairs.z-b.z;for(let i=0;i<4;i++)B(darkwood,0,.07+i*.105,sz-.34+i*.14,.95,.14+i*.16,.20);for(const side of [-1,1]){B(metal,side*.48,.44,sz,.055,.86,.06);B(metal,side*.48,.75,sz-.18,.055,.055,.68);}}","""if(p.floors?.length>1){const sz=p.stairs.z-b.z,run=Math.min(1.95,b.d-2.3),up=p.floors.includes(p.floor+1),n=12;for(let i=0;i<n;i++){const y=(i+1)*2.7/n*(up?1:-1),z=sz+(i+.5)*run/n;B(darkwood,0,y-.045,z,.95,.09,run/n+.014);if(i%3===0)for(const side of [-1,1])B(metal,side*.48,y+.38,z,.055,.76,.055);}for(const side of [-1,1]){const rail=new T.Mesh(boxGeo,metal);rail.position.set(side*.48,(up?1:-1)*1.35+.76,sz+run*.5);rail.scale.set(.06,.06,Math.hypot(run,2.7));rail.rotation.x=Math.atan2(up?-2.7:2.7,run);rail.userData.shared=true;local.add(rail);}}""")
nf(p,"updateRoomSearch(st,view.facing);syncBlood", """const travel=window.WorldExpeditionInterior?.transition(st);if(travel||status.roomTransition){world.traverse(o=>{if(o.userData.nfDoor)o.rotation.y=travel&&o.userData.nfDoor===travel.id?travel.doorAngle:0;});status.roomTransition=travel?{kind:travel.kind,progress:travel.progress,angle:travel.doorAngle,elevation:travel.visual.y}:null;}if(travel){view.motion=.7;view.facing={x:0,z:travel.kind==='enter'?-1:1};}updateRoomSearch(st,view.facing);syncBlood""")
nf(p,"player.root.position.y+=terrainY;status.terrainHeight=terrainY;", "player.root.position.y+=terrainY;if(travel){player.root.position.x=travel.visual.x;player.root.position.z=travel.visual.z;player.root.position.y+=travel.visual.y;}status.terrainHeight=terrainY;")
nf(p,"iso.lookAt(st.x,.85+surfaceY,st.z);","if(travel){iso.position.x+=travel.visual.x-st.x;iso.position.y+=travel.visual.y;iso.position.z+=travel.visual.z-st.z;}iso.lookAt(travel?.visual.x??st.x,.85+surfaceY+(travel?.visual.y||0),travel?.visual.z??st.z);")
shutil.copyfile(src/'animated-interactions.test.cjs',Path('project/tests/animated-interactions.test.cjs'))
