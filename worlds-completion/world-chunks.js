(function(root){'use strict';
const SIZE=24,HALF=48;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distances={short:38,medium:57,long:80};
function range(choice,preset='low'){return distances[choice]||({low:38,balanced:57,high:70,ultra:80}[preset]||38);}
function cell(x,z){return {i:Math.floor(x/SIZE),j:Math.floor(z/SIZE)};}
function key(i,j){return i+':'+j;}
function plan(x,z,distance){
 if(![x,z,distance].every(Number.isFinite))return [];
 const c=cell(x,z),r=clamp(Math.ceil((distance+8)/SIZE),1,4),out=[];
 for(let j=c.j-r;j<=c.j+r;j++)for(let i=c.i-r;i<=c.i+r;i++){
  const dx=Math.max(i*SIZE-x,0,x-(i+1)*SIZE),dz=Math.max(j*SIZE-z,0,z-(j+1)*SIZE);
  if(Math.hypot(dx,dz)>distance+8)continue;
  out.push({i,j,key:key(i,j),distance:Math.hypot(dx,dz)});
 }
 return out.sort((a,b)=>a.distance-b.distance||Math.hypot(a.i-c.i,a.j-c.j)-Math.hypot(b.i-c.i,b.j-c.j)||a.j-b.j||a.i-b.i);
}
function changes(active,wanted,budget=2){
 const keep=new Set(wanted.map(c=>c.key));return {add:wanted.filter(c=>!active.has(c.key)).slice(0,budget),remove:[...active.keys()].filter(k=>!keep.has(k))};
}
function hash(i,j,seed=0){let n=Math.imul(i+101,73856093)^Math.imul(j+103,19349663)^Math.imul(seed+1,83492791);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;}
function remoteSites(layout,genre,zone){
 const types=genre==='fantasy'?['Wayside cottage','Woodcutter hut','Stone storehouse','Travelers lodge','Herbalist shelter','Old watch post']:genre==='modern'?['Country residence','Maintenance garage','Roadside shop','Field office','Storage barn','Trail shelter']:['Abandoned residence','Roadside garage','Supply outbuilding','Old farmhouse','Field shelter','Service workshop'];
 const spots=[[-35,-32],[-34,23],[31,-30],[32,23],[-16,36],[17,-36]];
 return spots.map(([x,z],i)=>{const n=hash(i,zone,genre.length),w=3.8+n*1.6,d=3.5+n,h=2.4+n*.8;return {id:'b'+(90+i),x:x+(n-.5)*4,z:z+(.5-n)*4,w,d,h,kind:'search',remote:true,theme:layout.theme,name:types[(i+zone)%types.length]};}).filter(b=>!layout.wet||b.x+b.w/2<5).map(b=>({...b,door:{x:Math.round(b.x*2)/2,z:Math.ceil((b.z+b.d/2+.65)*2)/2}}));
}
function trees(layout,i,j,seed){
 const out=[];for(let a=0;a<12;a++){const u=hash(i*17+a,j,seed),v=hash(i,j*19+a,seed+7),x=i*SIZE+1+u*(SIZE-2),z=j*SIZE+1+v*(SIZE-2),edge=Math.max(Math.abs(x),Math.abs(z));
 if(edge<25||edge>HALF-1||Math.abs(x)<4||Math.abs(z+4)<4||layout.wet&&x>5||layout.buildings.some(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(z-b.z)<b.d/2+2)||out.some(t=>Math.hypot(t[0]-x,t[1]-z)<2.8))continue;
 out.push([x,z,2.7+hash(i+a,j-a,seed+13)*2.4,u*Math.PI*2]);}return out;
}
// Seeded micro-scenery in outer walkable districts, independent of streaming order.
// Keep all decorations away from paths, doors, water and existing structures.
function groundCover(layout,i,j,seed){
 const out=[],dense=['forest','grove','farm','village'].includes(layout.theme),snow=layout.theme==='snow';
 for(let a=0;a<(dense?48:32);a++){
  const u=hash(i*43+a,j*7,seed+101),v=hash(i*11,j*53+a,seed+103),x=i*SIZE+.5+u*(SIZE-1),z=j*SIZE+.5+v*(SIZE-1);
  const edge=Math.max(Math.abs(x),Math.abs(z));if(edge<24||edge>HALF-1||Math.abs(x)<3.6||Math.abs(z+4)<3.6||layout.wet&&x>5||layout.buildings.some(b=>Math.abs(x-b.x)<b.w/2+1.6&&Math.abs(z-b.z)<b.d/2+1.6))continue;
  const n=hash(i+a,j-a,seed+109),kind=snow||n>.86?'stone':n>.67?'brush':'grass',height=kind==='stone'?.08+n*.12:kind==='brush'?.24+n*.16:.13+n*.24;
  out.push({x,z,kind,height,width:height*(kind==='stone'?1.9:1.2),rotation:u*Math.PI*2,shade:Math.floor(v*3)});
 }
 return out;
}
const api={SIZE,HALF,range,cell,key,plan,changes,hash,remoteSites,trees,groundCover};if(typeof module!=='undefined')module.exports=api;else root.WorldChunks=api;
})(globalThis);
