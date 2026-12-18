# New-world versioned geography: sparse curved highways, real settlement spacing,
# persistent exploration, and visible aging. Existing saves retain their original generation.
from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(f,a,b):
 p=r/f;s=p.read_text();assert a in s,(f,a[:100]);p.write_text(s.replace(a,b,1))
nf('map-scenery.js','const roadPeriod=map=>','''const versions=new Map();let currentSeed=0,currentVersion=1;
function configure(seed,version=1){if(!Number.isInteger(seed)||![1,2].includes(version))return false;currentSeed=seed|0;currentVersion=version;if(versions.size>=40&&!versions.has(currentSeed))versions.delete(versions.keys().next().value);versions.set(currentSeed,version);return true;}
const version=seed=>seed===undefined?currentVersion:versions.get(seed|0)||1;
const roadPeriod=map=>''')
nf('map-scenery.js','function theme(map,i,j,seed){const a=themes[map]||themes[0],','''function urbanDensity(i,j){const centers=[[8,8,10],[-14,10,5],[28,-18,6],[10,41,4]];let n=0;for(const [x,z,r] of centers)n=Math.max(n,Math.max(0,1-Math.hypot(i-x,j-z)/r));return n;}
function theme(map,i,j,seed){const a=map===2&&version(seed)===2&&urbanDensity(i,j)<.18?themes[0]:themes[map]||themes[0],''')
nf('map-scenery.js','function road(x,z,map=0){const period=roadPeriod(map);const d=t=>Math.abs(t-Math.round(t/period)*period);return Math.min(d(x),d(z));}','''function roadLine(map,vertical,axis,seed){const p=roadPeriod(map),i=Math.round(axis/p);if(Math.abs(axis-i*p)>.001)return false;if(version(seed)===1)return true;if(map===2)return Math.abs(i)<=3||i%3===0;if(map===1)return i===1||i%3===0;return i===1||i%(vertical?2:3)===0;}
function roadCenter(map,vertical,axis,along,seed){if(version(seed)===1||map===2)return axis;const p=roadPeriod(map),segment=Math.floor(along/p),t=(along-segment*p)/p,i=Math.round(axis/p),n=seed===undefined?currentSeed:seed|0,sign=W.hash(i+vertical*137,segment,n+8411)>.5?1:-1;return axis+sign*(map===1?24:18)*Math.sin(Math.PI*t)**2;}
function road(x,z,map=0,seed){const p=roadPeriod(map);if(version(seed)===1){const d=t=>Math.abs(t-Math.round(t/p)*p);return Math.min(d(x),d(z));}
 const nearest=(v,along,vertical)=>{const i=Math.floor(v/p);let left=i,right=i+1;while(!roadLine(map,vertical,left*p,seed))left--;while(!roadLine(map,vertical,right*p,seed))right++;return Math.min(Math.abs(v-roadCenter(map,vertical,left*p,along,seed)),Math.abs(v-roadCenter(map,vertical,right*p,along,seed)));};
 return Math.min(nearest(x,z,true),nearest(z,x,false));}''')
# All generation, terrain and collision computations use the version registered for the save's seed.
p=r/'map-scenery.js';s=p.read_text()
for a,b in [('road(x,z,map)','road(x,z,map,seed)'),('road(cx,cz,map)','road(cx,cz,map,seed)')]:s=s.replace(a,b)
p.write_text(s)
nf('map-scenery.js','if(map===2&&!landmark){','''if(version(seed)===2&&map<2&&!landmark&&roadLine(map,true,x0,seed)&&roadLine(map,false,z0,seed)&&Math.max(Math.abs(cx),Math.abs(cz))>350&&h(i,j,902)>.49){
 const names=map===1?['Dry Creek Fuel','Sunset Service Stop','Mesa Junction Station']:['North Fork Fuel','Juniper Road Service','County Highway Station'];const variant=Math.floor(h(i,j,903)*3);place(cx,cz,7.2,6.2,3.2,variant,3,names[variant],'gas');
 }
 if(map===2&&!landmark&&version(seed)===2&&urbanDensity(i,j)<.24){if(h(i,j,104)>.94){const v=Math.floor(h(i,j,110)*3);place(cx,cz,5.4+h(i,j,120)*2,5.2+h(i,j,130)*1.5,2.8,v,-1,['Country house','Farm workshop','Rural cottage'][v],v===1?'industrial':'home');}}
 else if(map===2&&!landmark){''')
nf('map-scenery.js',"const populated=kind==='downtown'||kind==='industrial'?.94:.78;","const populated=(kind==='downtown'||kind==='industrial'?.94:.78)*(version(seed)===2?Math.min(1,.4+urbanDensity(i,j)*.8):1);")
nf('map-scenery.js','const settlement=(junction>.60||rx===192&&rz===192)&&Math.abs(cx-rx)<=36&&Math.abs(cz-rz)<=36;','const settlement=(junction>.60||rx===192&&rz===192)&&Math.abs(cx-rx)<=36&&Math.abs(cz-rz)<=36&&roadLine(map,true,rx,seed)&&roadLine(map,false,rz,seed);')
nf('map-scenery.js','if(h(i,j,920+k)<.34)continue;','if(h(i,j,920+k)<.34||buildings.some(b=>b.id==="map"+map+"_"+i+"_"+j+"_s"+k))continue;')
nf('map-scenery.js',"map===2?(kind==='residential'?4:2)","map===2?(version(seed)===2&&urbanDensity(i,j)<.18?kind==='forest'?12:5:kind==='residential'?4:2)")
nf('map-scenery.js','map===2?12:q.theme===\'farm\'?40:','map===2&&!(version(seed)===2&&urbanDensity(i,j)<.18)?12:q.theme===\'farm\'?40:')
nf('map-scenery.js','if(Math.abs(axis-Math.round(axis/period)*period)>.001)continue;','if(!roadLine(map,vertical,axis,seed))continue;')
nf('map-scenery.js','const worn=W.hash(i*13+k,j+(vertical?4:19),seed+169);','const worn=W.hash(i*13+k,j+(vertical?4:19),seed+169),center=roadCenter(map,vertical,axis,t,seed);')
nf('map-scenery.js','x:vertical?axis:t,z:vertical?t:axis,vertical,halfWidth:.038','x:vertical?center:t,z:vertical?t:center,vertical,halfWidth:.038')
nf('map-scenery.js','x:vertical?axis+side*edge:t,z:vertical?t:axis+side*edge','x:vertical?center+side*edge:t,z:vertical?t:center+side*edge')
nf('map-scenery.js','if(Math.abs(edge-Math.round(edge/period)*period)>.001)continue;','if(!roadLine(map,vertical,edge,seed))continue;')
nf('map-scenery.js','if(!inside(x,z,7)||Math.abs(x-Math.round(x/p)*p)>.001||Math.abs(z-Math.round(z/p)*p)>.001)return [];','if(!inside(x,z,7)||!roadLine(map,true,x,seed)||!roadLine(map,false,z,seed))return [];')
nf('map-scenery.js','const api={generate,','const api={configure,version,roadLine,roadCenter,urbanDensity,generate,')
nf('render.js','s.world.characterSetupComplete=false;s.world.sandbox=true;','s.world.characterSetupComplete=false;s.world.sandbox=true;s.world.mapRoadVersion=2;window.WorldMapScenery?.configure(s.world.seed,2);')
nf('expansion.js','const x=JSON.parse(raw);if(x&&x.hp===0','const x=JSON.parse(raw);if(x?.world&&Number.isInteger(x.world.seed)){if(x.world.mapRoadVersion!==undefined&&![1,2].includes(x.world.mapRoadVersion))throw Error("Unknown map generation version.");root.WorldMapScenery?.configure(x.world.seed,x.world.mapRoadVersion??1);}if(x&&x.hp===0')
nf('map-expedition.js','if(!s?.world||s.dead||s.world.genre','if(s?.world)M.configure?.(s.world.seed,s.world.mapRoadVersion??1);if(!s?.world||s.dead||s.world.genre')
nf('map-expedition.js','function prepare(s){\n if(!active(s))','function prepare(s){\n if(s?.world)M.configure?.(s.world.seed,s.world.mapRoadVersion??1);if(!active(s))')
# Discovered tiles reveal only what was actually observed. Radio remains local and offline.
nf('world-overhaul.js',"a.sites['exp:'+q.map+':'+site.id.slice(2)]=true;","{a.sites['exp:'+q.map+':'+site.id.slice(2)]=true;if(site.cell&&Object.keys(a.cells).length<20000)a.cells[q.map+':'+site.cell[0]+':'+site.cell[1]]=true;}")
nf('world-playability.js','for(let i=Math.ceil((x-range)/period);i<=Math.floor((x+range)/period);i++)roads.push({axis:\'x\',at:i*period});','for(let i=Math.ceil((x-range-25)/period);i<=Math.floor((x+range+25)/period);i++)if(!M.roadLine||M.roadLine(map,true,i*period,q.seed))roads.push({axis:"x",at:i*period,points:Array.from({length:25},(_,k)=>{const along=z-range+k*range/12;return {x:M.roadCenter?.(map,true,i*period,along,q.seed)??i*period,z:along};})});')
nf('world-playability.js','for(let i=Math.ceil((z-range)/period);i<=Math.floor((z+range)/period);i++)roads.push({axis:\'z\',at:i*period});','for(let i=Math.ceil((z-range-25)/period);i<=Math.floor((z+range+25)/period);i++)if(!M.roadLine||M.roadLine(map,false,i*period,q.seed))roads.push({axis:"z",at:i*period,points:Array.from({length:25},(_,k)=>{const along=x-range+k*range/12;return {x:along,z:M.roadCenter?.(map,false,i*period,along,q.seed)??i*period};})});')
nf('world-playability.js','return {mode:\'expedition\',map,x,z,range,player:{x,z},roads,','return {mode:\'expedition\',map,x,z,range,player:{x,z},roads,seen:root.WorldOverhaul?Object.keys(root.WorldOverhaul.state(s).map.cells).filter(k=>k.startsWith(map+":")):null,cellSize:step,')
nf('world-playability.js',"for(const r of radar.roads){ctx.beginPath();if(r.axis==='x')","for(const r of radar.roads){ctx.beginPath();if(r.points){for(const [i,p] of r.points.entries()){const [x,z]=point(p.x,p.z);if(i===0)ctx.moveTo(x,z);else ctx.lineTo(x,z);}}else if(r.axis==='x')")
nf('world-playability.js',"dot(radar.entry,'#ebcf91',3);","if(radar.seen){const cells=new Set(radar.seen),n=radar.cellSize;ctx.fillStyle='#16221e';for(let i=Math.floor((radar.x-radar.range)/n);i<=Math.floor((radar.x+radar.range)/n);i++)for(let j=Math.floor((radar.z-radar.range)/n);j<=Math.floor((radar.z+radar.range)/n);j++){if(!cells.has(radar.map+':'+i+':'+j)){const [x,z]=point(i*n,j*n);ctx.fillRect(x,z,n*scale,n*scale);}}}dot(radar.entry,'#ebcf91',3);")
# Footsteps now use actual wilderness road / terrain surfaces rather than town-grid coordinates.
nf('presentation.js',"function stepSurface({indoors=false,swimming=false,theme='',x=0,z=0}={})","function stepSurface({indoors=false,swimming=false,theme='',x=0,z=0,road=null}={})")
nf('presentation.js','if(Math.abs(x)<2||Math.abs(z+4)<2)return \'road\';','if(road===true||road===null&&(Math.abs(x)<2||Math.abs(z+4)<2))return \'road\';')
nf('presentation-ui.js','const options={indoors:!!room,swimming:sim.swim?.active,theme:Immersion.layout(s).theme,x:s.x,z:s.z},','const expedition=WorldExpedition.active(s),q=s.world.mapJourney,options={indoors:!!room,swimming:sim.swim?.active,theme:expedition?WorldMapScenery.theme(q.map,Math.floor(s.x/WorldChunks.SIZE),Math.floor(s.z/WorldChunks.SIZE),q.seed):Immersion.layout(s).theme,x:s.x,z:s.z,road:expedition?WorldMapScenery.road(s.x,s.z,q.map,q.seed)<WorldMapScenery.roadWidth(q.map):null},')
# Real curved road geometry, clustered terrain, and vegetation aging on neglected road edges.
p=Path('project/tools/visual-runtime.mjs')
def nfr(a,b):
 s=p.read_text();assert a in s,a[:100];p.write_text(s.replace(a,b,1))
nfr('const mapId=st.world.mapJourney.map;','const mapId=st.world.mapJourney.map,mapSeed=st.world.mapJourney.seed,age=Math.min(6,Math.floor((st.world.sim?.hour||0)/720));')
nfr('const ribbon=(vertical,axis,offset=0,halfWidth=1.6,material=pathColor,lift=.045)=>{axis+=offset;','const ribbon=(vertical,axis,offset=0,halfWidth=1.6,material=pathColor,lift=.045)=>{')
nfr('const x=vertical?axis+side*halfWidth:x0+t,z=vertical?z0+t:axis+side*halfWidth;','const center=mapArt.roadCenter(mapId,vertical,axis,vertical?z0+t:x0+t,mapSeed)+offset;const x=vertical?center+side*halfWidth:x0+t,z=vertical?z0+t:center+side*halfWidth;')
nfr('if(mapArt.road(vertical?edge:123.5,vertical?123.5:edge,mapId)<.001&&edge===start){','if(mapArt.roadLine(mapId,vertical,edge,mapSeed)&&edge===start){')
nfr('ribbon(vertical,edge,0,mapArt.roadWidth(mapId));','''ribbon(vertical,edge,0,mapArt.roadWidth(mapId));
   if(age>0&&mapId!==1){for(let n=0;n<Math.min(5,age+1);n++){const t=(vertical?c.j:c.i)*W.SIZE+3+n*4,center=mapArt.roadCenter(mapId,vertical,edge,t,mapSeed),side=n%2?1:-1,offset=side*(mapArt.roadWidth(mapId)-.32),x=vertical?center+offset:t,z=vertical?t:center+offset,y=groundHeight(x,z);for(let blade=0;blade<3;blade++){const q=shape(group,leafGeo,materials.grass,x+blade*.065,y+.09+age*.018,z,.06,.18+age*.035,.06);q.rotation.y=n*1.2+blade;}}}''')
nfr('const region=map===1?[.96,.65,.32]:map===2?[.50,.50,.49]:[.38,.54,.31];','const region=map===1?[.96,.65,.32]:map===2&&!["forest","farm","village","hill"].includes(kind)?[.50,.50,.49]:[.38,.54,.31];')
nfr('if(expedition&&st.world.mapJourney.map!==0){','if(expedition&&st.world.mapJourney.map!==0&&!(st.world.mapJourney.map===2&&window.WorldMapScenery.version(st.world.mapJourney.seed)===2&&window.WorldMapScenery.urbanDensity(c.i,c.j)<.18)){')
nfr('art.road(x,z,id)>3.5','art.road(x,z,id,seed)>3.5')
nfr("+(window.WorldOverhaul?.securityKey(st)||'');if(key!==worldKey)","+(window.WorldOverhaul?.securityKey(st)||'')+':age'+Math.floor((st.world.sim?.hour||0)/720);if(key!==worldKey)")
# Keep generation version attached to the active game even after other saves are inspected.
nfr('clock=n;const key=st.world.genre','clock=n;window.WorldMapScenery?.configure(st.world.seed,st.world.mapRoadVersion??1);const key=st.world.genre')
# A city map includes genuine rural countryside. Restrict unusual infected to the urban or military pockets.
nf('expedition-threats.js',"if(map===2&&r>.86)return 'runner';","if(map===2&&(M.version(seed)===1||['industrial','downtown','residential','commercial'].includes(t))&&r>.86)return 'runner';")
nf('expedition-threats.js',"density=map===2?(theme==='downtown'?.70:.52):map===1?.13:.29;","density=map===2?(M.version(seed)===2&&M.urbanDensity(i,j)<.18?.19:theme==='downtown'?.70:.52):map===1?.13:M.version(seed)===2&&theme==='forest'?.23:.29;")
nf('world-playability.js',"const key=[map,seed,a,b].join(':');","const key=[map,seed,M.version?.(seed)??1,a,b].join(':');")
shutil.copyfile(src/'world-geography.test.cjs',Path('project/tests/world-geography.test.cjs'))

nf('expedition-threats.js',"const key=map+':'+seed;if(!cache.has(key))","const key=map+':'+seed+':'+M.version(seed);if(!cache.has(key))")
nf('expedition-threats.js',"const key=[map,seed,i,j].join(':');","const key=[map,seed,M.version(seed),i,j].join(':');")
nf('expedition-interior.js',"const key=[map,seed,id,floor].join(':');","const key=[map,seed,M.version(seed),id,floor].join(':');")
